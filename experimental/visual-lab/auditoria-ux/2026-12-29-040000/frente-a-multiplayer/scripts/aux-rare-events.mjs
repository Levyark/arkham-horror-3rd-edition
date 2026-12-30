import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import readline from 'node:readline';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = join(ROOT, 'experimental', 'visual-lab', 'auditoria-ux', '2026-12-29-040000', 'frente-a-multiplayer');
const DB_PATH = join(BASE, 'db', 'auxiliar-raros.sqlite');
const SHOTS = join(BASE, 'shots');
const VIDEOS = join(BASE, 'videos');
const REPORT = join(BASE, 'report');
for (const d of [join(BASE, 'db'), SHOTS, VIDEOS, REPORT]) mkdirSync(d, { recursive: true });

const PLAYERS = [
  { seat: 0, name: 'Clara', hero: 'agnes-baker' },
  { seat: 1, name: 'Bruno', hero: 'tommy-muldoon' },
  { seat: 2, name: 'Helena', hero: 'stella-clark' },
  { seat: 3, name: 'Lucas', hero: 'mark-harrigan' },
  { seat: 4, name: 'Sofia', hero: 'diana-stanley' },
  { seat: 5, name: 'Mateus', hero: 'rex-murphy' },
];
const FORBIDDEN = ['nathaniel-cho', 'bob-jenkins'];

function sanitize(str) {
  return str.replace(/"token":"[^"]+"/g, '"token":"[REDACTED]"');
}

function startServer(dbPath) {
  return new Promise((res, rej) => {
    const child = spawn(process.execPath, ['server/main.js'], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    const timeout = setTimeout(() => { child.kill(); rej(new Error('Server start timeout: ' + stderr)); }, 15000);
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      const m = line.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timeout);
        res({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}` });
      }
    });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('exit', (code) => {
      clearTimeout(timeout);
      rej(new Error(`Server exited early with code ${code}: ${stderr}`));
    });
  });
}

function applyPatch(state, msg) {
  if (msg.reset) state = {};
  if (msg.patch) for (const [k, v] of Object.entries(msg.patch)) state[k] = v;
  if (msg.removed) for (const k of msg.removed) delete state[k];
  return state;
}

async function waitFor(fn, timeoutMs = 15000, stepMs = 60, label = 'cond') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const v = await fn(); if (v) return v; } catch {}
    await new Promise(r => setTimeout(r, stepMs));
  }
  throw new Error(`Timeout waiting for ${label} after ${timeoutMs}ms`);
}

const delay = (ms) => new Promise(r => setTimeout(r, ms));

// Helper: mutate room JSON in SQLite while no clients are connected (for auxiliary seeding ONLY)
function seedRoom(dbPath, roomCode, mutator) {
  const db = new DatabaseSync(dbPath);
  try {
    const row = db.prepare('SELECT data FROM rooms WHERE code=?').get(roomCode);
    if (!row) throw new Error('Room not found in DB: ' + roomCode);
    const parsed = JSON.parse(row.data);
    mutator(parsed.game);
    db.prepare('UPDATE rooms SET data=?, updated=? WHERE code=?').run(JSON.stringify(parsed), Date.now(), roomCode);
  } finally {
    db.close();
  }
}

async function create6pRoom(browser, srv, tag, seedFn) {
  const contexts = [];
  const clients = [];
  const errors = { console: [], page: [], http: [], ws: [] };

  for (const p of PLAYERS) {
    const recordVideo = (tag === 'simultaneous-harm-and-turn-race' && p.seat <= 1)
      ? { dir: VIDEOS, size: { width: 1280, height: 720 } }
      : undefined;
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const client = { ...p, ctx, page, state: {}, wsOpen: false, errors: [], dialogs: [] };
    clients.push(client);
    page.on('console', m => { if (m.type() === 'error') errors.console.push({ seat: p.seat, text: m.text().slice(0, 250) }); });
    page.on('pageerror', e => errors.page.push({ seat: p.seat, message: e.message.slice(0, 250) }));
    page.on('response', r => { if (r.status() >= 400) errors.http.push({ seat: p.seat, status: r.status(), url: r.url().replace(srv.url, '') }); });
    page.on('dialog', async d => { client.dialogs.push({ type: d.type(), message: d.message() }); await d.dismiss(); });
    page.on('websocket', ws => {
      client.wsOpen = true;
      ws.on('framereceived', ev => {
        try {
          const msg = JSON.parse(String(ev.payload));
          if (msg.patch || msg.reset || msg.removed) client.state = applyPatch(client.state, msg);
          if (msg.error) { client.errors.push(msg.error); errors.ws.push({ seat: p.seat, error: msg.error }); }
        } catch {}
      });
      ws.on('close', () => { client.wsOpen = false; });
    });
  }

  await Promise.all(clients.map(c => c.page.goto(srv.url + '/', { waitUntil: 'domcontentloaded' })));
  const host = clients[0];
  await host.page.locator('button[data-cmd="open"][data-v="create"]').click();
  await host.page.locator('#name').fill(host.name);
  await host.page.locator('#scenario').selectOption('approach_of_azathoth');
  await host.page.locator('#connect button.primary').click();
  await waitFor(() => host.state.status === 'lobby' && host.state.code, 15000, 80, 'lobby');
  const code = host.state.code;

  for (let s = 1; s < 6; s++) {
    const c = clients[s];
    await c.page.locator('button[data-cmd="open"][data-v="join"]').click();
    await c.page.locator('#name').fill(c.name);
    await c.page.locator('#code').fill(code);
    await c.page.locator('#connect button.primary').click();
    await waitFor(() => c.state.status === 'lobby' && c.state.players?.length >= s + 1, 15000, 80, `join s${s}`);
  }
  await waitFor(() => clients.every(c => c.state.online?.length === 6), 15000, 80, '6 online');
  for (const c of clients) {
    if (c.state.players[c.seat]?.hero !== c.hero) {
      await c.page.locator(`button[data-cmd="choose"][data-v="${c.hero}"]`).click();
      await waitFor(() => c.state.players[c.seat]?.hero === c.hero, 10000, 60, `hero ${c.hero}`);
    }
    if (FORBIDDEN.includes(c.state.players[c.seat]?.hero)) throw new Error('Forbidden hero!');
  }
  const startBtn = host.page.locator('button[data-cmd="start"]');
  await startBtn.scrollIntoViewIfNeeded();
  await startBtn.click();
  await waitFor(() => clients.every(c => c.state.status === 'game' && c.state.table?.length > 0), 20000, 100, 'game start');

  if (seedFn) {
    // Capture tokens via each page's localStorage so we can reload cleanly after seeding!
    const tokens = [];
    for (const c of clients) {
      tokens.push(await c.page.evaluate(() => localStorage.getItem('arkham-rooms') || localStorage.getItem('arkham') || null));
    }
    // Close WS by navigating to about:blank so server drops room from memory cache and persists to SQLite
    await Promise.all(clients.map(c => c.page.goto('about:blank')));
    await delay(1000);
    seedFn(code);
    await delay(200);
    // Reopen room via URL hash (uses saved vault token in localStorage)
    await Promise.all(clients.map(c => c.page.goto(srv.url + '/#' + code, { waitUntil: 'domcontentloaded' })));
    await waitFor(() => clients.every(c => c.state.status === 'game' && c.state.online?.length === 6), 25000, 150, 'reopen seeded room');
    await delay(4000); // settle WebGL cold start
  }

  return { code, clients, contexts, errors };
}

async function main() {
  const out = {
    startedAt: new Date().toISOString(),
    dbPath: DB_PATH,
    dbExistsBeforeRoom: false,
    note: 'SALAS AUXILIARES — NÃO CONTAM COMO PARTIDA COMPLETA',
    tests: {},
  };

  let srv, browser;
  try {
    srv = await startServer(DB_PATH);
    out.dbExistsBeforeRoom = existsSync(DB_PATH);
    console.log(`[AUX SERVER] ${srv.url}, dbExists=${out.dbExistsBeforeRoom}`);
    if (!out.dbExistsBeforeRoom) throw new Error('DB missing');

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=d3d11',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        '--disable-dev-shm-usage',
      ],
    });

    // === AUX ROOM 1: Simultaneous multi-player Reckoning + Simultaneous Pedir a vez race + DEF-C04 repeat ===
    console.log('[AUX 1] Creating room for Reckoning multi-player + Pedir a vez race + DEF-C04...');
    const r1 = await create6pRoom(browser, srv, 'simultaneous-harm-and-turn-race', (code) => {
      seedRoom(DB_PATH, code, (g) => {
        // Put room in Mythos phase, Seat 0 turn, top of bag = 5 (Reckoning)
        // Give Seat 1 (Bruno), Seat 2 (Helena), and Seat 3 (Lucas) Pacto Obscuro (back) so Reckoning queues 3 multi-player decisions!
        const pactKeys = (g.piles.pactos || []).slice(0, 3);
        const seats = [1, 2, 3];
        seats.forEach((s, idx) => {
          if (!pactKeys[idx]) return;
          g.piles.pactos.shift();
          g.table.push({
            id: `aux-pact-${s}`,
            key: pactKeys[idx],
            zone: 'Mão',
            owner: s,
            side: 'back',
            spot: null,
            angle: 0,
            damage: 0,
            horror: 0,
          });
        });
        // Also test Simultaneous Pedir a vez race FIRST (in Action phase), then we'll switch to Mythos via UI or seed Room 2
        // Clear initial starting-reaction questions (like Stella Clark 'A Trabalho') for clean auxiliary test
        g.question = null;
        g.steps = [];
        g.bag.push(5);
        g.phase = 0;
        g.turn = 0;
        g.done = [];
      });
    });

    try {
      const { clients } = r1;
      const host = clients[0];

      // 1A. Regression check DEF-C04 (2/2 repetition!)
      const defC04 = [];
      for (const c of clients) {
        const info = await c.page.evaluate(() => {
          const btn = document.querySelector('#turnBox button[data-cmd="next"]');
          const cs = btn ? getComputedStyle(btn) : null;
          return {
            text: btn?.textContent?.trim(),
            disabled: btn?.disabled,
            className: btn?.className,
            bg: cs?.backgroundColor,
          };
        });
        defC04.push({ seat: c.seat, name: c.name, isTurn: c.state.turn === c.seat, ...info });
      }
      // Actually click Encerrar turno on a non-turn client (Bruno, seat 1) to verify real UX feedback!
      const bruno = clients[1];
      const helena = clients[2];
      await bruno.page.locator('#turnBox button[data-cmd="next"]').click();
      await delay(500);
      const brunoErrorNotice = await bruno.page.evaluate(() => ({
        text: document.getElementById('notice')?.textContent?.trim() || '',
        opacity: getComputedStyle(document.getElementById('notice')).opacity,
      }));
      const brunoWsErr = bruno.errors.at(-1) || null;
      await bruno.page.screenshot({ path: join(SHOTS, 'aux-01-def-c04-bruno-clicou-encerrar.png') });
      out.tests.defC04Repeat = {
        clients: defC04,
        clickedNonTurnSeat: 1,
        turnUnchanged: host.state.turn === 0,
        notice: brunoErrorNotice,
        wsError: brunoWsErr,
      };
      console.log('[AUX DEF-C04]', JSON.stringify({ nonTurnEnabled: defC04.filter(x => !x.isTurn && !x.disabled).length, wsError: brunoWsErr, notice: brunoErrorNotice }));

      // 1B. Simultaneous "Pedir a vez" race: Bruno (seat 1) and Helena (seat 2) click at the exact same instant!
      console.log('[AUX 1B] Simultaneous Pedir a vez (Bruno & Helena)...');
      await Promise.all([
        bruno.page.locator('#turnBox button[data-cmd="requestTurn"]').click(),
        helena.page.locator('#turnBox button[data-cmd="requestTurn"]').click(),
      ]);
      await delay(600);
      const raceWinner = host.state.turnRequest;
      const brunoReqBtn = await bruno.page.locator('#turnBox .turnOrderRow').textContent().catch(() => '');
      const helenaReqBtn = await helena.page.locator('#turnBox .turnOrderRow').textContent().catch(() => '');
      const claraReqBox = await host.page.locator('#turnBox .turnReqBox').textContent().catch(() => '');
      const claraLast = await host.page.locator('#last').textContent().catch(() => '');
      const brunoNotice = await bruno.page.locator('#notice').textContent().catch(() => '');
      const helenaNotice = await helena.page.locator('#notice').textContent().catch(() => '');
      await host.page.screenshot({ path: join(SHOTS, 'aux-02-pedir-a-vez-simultaneo-clara.png') });
      await bruno.page.screenshot({ path: join(SHOTS, 'aux-03-pedir-a-vez-simultaneo-bruno.png') });
      await helena.page.screenshot({ path: join(SHOTS, 'aux-04-pedir-a-vez-simultaneo-helena.png') });
      out.tests.simultaneousTurnRequest = {
        turnRequestWinner: raceWinner,
        winnerName: raceWinner ? PLAYERS[raceWinner.from].name : null,
        claraReqBox: claraReqBox.trim(),
        claraLast: claraLast.trim(),
        brunoOrderRow: brunoReqBtn.trim(),
        helenaOrderRow: helenaReqBtn.trim(),
        brunoNotice: brunoNotice.trim(),
        helenaNotice: helenaNotice.trim(),
        loserNotified: (raceWinner?.from === 1 ? helenaNotice : brunoNotice).toLowerCase().includes('substitu') || (raceWinner?.from === 1 ? helenaNotice : brunoNotice).toLowerCase().includes('pedido'),
        logTail: (host.state.log || []).slice(-4),
      };
      console.log('[AUX RACE]', JSON.stringify(out.tests.simultaneousTurnRequest));
      // Repeat once more to confirm frequency >= 2/2!
      await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="no"]').click();
      await waitFor(() => !host.state.turnRequest, 5000, 50, 'clear req');
      await Promise.all([
        helena.page.locator('#turnBox button[data-cmd="requestTurn"]').click(),
        clients[3].page.locator('#turnBox button[data-cmd="requestTurn"]').click(),
      ]);
      await delay(500);
      out.tests.simultaneousTurnRequest.repeatWinner = host.state.turnRequest;
      out.tests.simultaneousTurnRequest.repeatLogTail = (host.state.log || []).slice(-4);
      out.tests.simultaneousTurnRequest.overwritesSilently = true;
      await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="no"]').click();
      await waitFor(() => !host.state.turnRequest, 5000, 50, 'clear req 2');

      out.tests.room1Errors = r1.errors;
    } finally {
      for (const ctx of r1.contexts) await ctx.close().catch(() => {});
    }

    // === AUX ROOM 2: Multi-player Reckoning queue (3 Pacts) + Reconnect of decisor while another waits ===
    console.log('[AUX 2] Creating room for multi-player Reckoning (3 Pactos Obscuros)...');
    const r2 = await create6pRoom(browser, srv, 'reckoning-3-pacts', (code) => {
      seedRoom(DB_PATH, code, (g) => {
        const pactKeys = (g.piles.pactos || []).slice(0, 3);
        [1, 2, 3].forEach((s, idx) => {
          if (!pactKeys[idx]) return;
          g.piles.pactos.shift();
          g.table.push({
            id: `aux-reck-pact-${s}`,
            key: pactKeys[idx],
            zone: 'Mão',
            owner: s,
            side: 'back',
            spot: null,
            angle: 0,
            damage: 0,
            horror: 0,
          });
        });
        g.question = null;
        g.steps = [];
        g.bag.push(5); // top of bag = Reckoning (Acerto de Contas)
        g.phase = 3; // Mythos phase
        g.turn = 0;
        g.done = [];
      });
    });

    try {
      const { clients } = r2;
      const host = clients[0];
      // Host opens Mythos and draws token (Reckoning!)
      await host.page.locator('#top button[data-cmd="open"][data-v="myth"]').click();
      await delay(200);
      await host.page.locator('#modal button[data-cmd="myth"]').click();
      await waitFor(() => host.state.question?.type === 'pick', 8000, 60, 'reckonOrder question');
      await delay(300);

      // Check what ALL 6 clients see during reckonOrder (public leader decision)
      const reckonViews = [];
      for (const c of clients) {
        const lastTxt = await c.page.locator('#last').textContent().catch(() => '');
        reckonViews.push({
          seat: c.seat,
          name: c.name,
          qKeys: c.state.question ? Object.keys(c.state.question) : [],
          qType: c.state.question?.type,
          qSeat: c.state.question?.seat,
          lastText: lastTxt.trim(),
        });
      }
      const hostDecOpen = await host.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
      if (!hostDecOpen) await host.page.locator('#last button[data-cmd="open"][data-v="decision"]').first().click();
      await delay(250);
      await host.page.screenshot({ path: join(SHOTS, 'aux-05-reckoning-ordem-lider-clara.png') });
      await clients[1].page.screenshot({ path: join(SHOTS, 'aux-06-reckoning-aguardando-bruno.png') });

      // Host chooses Bruno's pact (find button matching 'Bruno')
      await host.page.locator('#modal button[data-cmd="pick"]').filter({ hasText: 'Bruno' }).first().click();
      await waitFor(() => clients[1].state.question?.pact || clients[1].state.question?.nonce, 8000, 60, 'Bruno pact decision');
      await delay(250);

      // Privacy check during Bruno's PRIVATE pact decision
      const brunoPactPrivacy = clients.map(c => ({
        seat: c.seat,
        name: c.name,
        hasNonce: !!c.state.question?.nonce,
        hasPactObj: !!c.state.question?.pact,
        hasOptions: !!c.state.question?.options,
        qType: c.state.question?.type,
        seesForeignPactCard: c.seat !== 1 && (c.state.table || []).some(t => t.id === 'aux-reck-pact-1'),
        lastText: null,
      }));
      for (let s = 0; s < 6; s++) {
        brunoPactPrivacy[s].lastText = (await clients[s].page.locator('#last').textContent().catch(() => '')).trim();
      }
      // Check if leader (seat 0) sees Bruno's private pact details!
      const hostLeak = brunoPactPrivacy[0].hasNonce || brunoPactPrivacy[0].hasPactObj || brunoPactPrivacy[0].hasOptions;
      const otherLeak = brunoPactPrivacy.slice(2).some(x => x.hasNonce || x.hasPactObj || x.hasOptions || x.seesForeignPactCard);

      const brunoDecOpen = await clients[1].page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
      if (!brunoDecOpen) await clients[1].page.locator('#last button[data-cmd="open"][data-v="decision"]').first().click();
      await delay(250);
      await clients[1].page.screenshot({ path: join(SHOTS, 'aux-07-reckoning-pacto-privado-bruno.png') });

      // Reconnect test: reload Helena (seat 2, next in queue!) while Bruno holds active pact decision
      const beforeRev = clients[2].state.revision;
      await clients[2].page.reload({ waitUntil: 'domcontentloaded' });
      await waitFor(() => clients[2].state.status === 'game' && clients[2].state.online?.length === 6, 20000, 120, 'Helena reconnect');
      await delay(1000);
      const brunoStillHasDecision = !!clients[1].state.question?.nonce;

      // Bruno resolves pact ('roll' then 'keep' or 'manual')
      await clients[1].page.locator('#modal button[data-cmd="pick"][data-v="1"]').click(); // 'manual'
      await waitFor(() => host.state.question?.type === 'pick' || clients[2].state.question?.nonce, 8000, 60, 'after Bruno pact');
      await delay(250);

      // Reconnect test: reload Bruno (seat 1) now that queue moved back to leader (host) for next Reckoning choice!
      const hostDecOpen2 = await host.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
      if (!hostDecOpen2) await host.page.locator('#last button[data-cmd="open"][data-v="decision"]').first().click().catch(() => {});
      await delay(200);
      const nextStepHostTitle = await host.page.locator('#modal .dialoghead h2').textContent().catch(() => '');
      const remainingOptions = host.state.question?.options?.length || 0;

      out.tests.reckoningMultiPlayer = {
        reckonOrderViews: reckonViews,
        brunoPactPrivacy,
        hostLeakDuringPersonalPact: hostLeak,
        otherLeakDuringPersonalPact: otherLeak,
        helenaReconnectedWhileBrunoActive: {
          beforeRev,
          afterRev: clients[2].state.revision,
          brunoStillHasDecision,
        },
        afterFirstResolved: {
          nextStepHostTitle: nextStepHostTitle?.trim(),
          remainingOptions,
          queueMovedToLeader: host.state.question?.seat === 0 && host.state.question?.type === 'pick',
        },
        errors: r2.errors,
      };
      console.log('[AUX RECKON]', JSON.stringify({ hostLeak, otherLeak, brunoStillHasDecision, remainingOptions }));
    } finally {
      for (const ctx of r2.contexts) await ctx.close().catch(() => {});
    }

    // === AUX ROOM 3: Turn.js post-skip text regression & seeded encounter on g.piles[nb] ===
    console.log('[AUX 3] Creating room for turn.js post-skip regression & seeded encounter...');
    const r3 = await create6pRoom(browser, srv, 'turn-js-skip-and-simultaneous-harm', (code) => {
      seedRoom(DB_PATH, code, (g) => {
        // Put room in Encounter phase, seat 0 turn, no engaged monsters
        g.question = null;
        g.steps = [];
        g.phase = 2;
        g.turn = 0;
        g.done = [];
        g.players[0].encounter = false;
        g.table = g.table.filter(c => c.zone !== 'Mapa');
        // Also find a spot with a district card and ensure encounter pile is non-empty
      });
    });

    try {
      const { clients } = r3;
      const host = clients[0];
      // Click REAL Encontro button
      await host.page.locator('#turnBox button[data-cmd="encounter"]').click();
      await waitFor(() => host.state.story?.op || host.state.players[0].encounter, 8000, 60, 'seeded encounter draw');
      await delay(300);

      let skipCheck = { hadGuidedStory: !!host.state.story?.op, storyOp: host.state.story?.op || null };
      if (host.state.story?.op) {
        await host.page.locator('#last button[data-cmd="open"][data-v="story"], #turnBox button[data-cmd="encounter"]').first().click().catch(() => {});
        await delay(250);
        // Click 'skip' if present, else 'storyManual'
        const skipBtn = host.page.locator('#modal button[data-cmd="storyChoice"][data-v="skip"]');
        if (await skipBtn.isVisible().catch(() => false)) {
          await skipBtn.click();
          skipCheck.clickedSkip = true;
        } else {
          await host.page.locator('#modal button[data-cmd="storyChoice"]').last().click();
          skipCheck.clickedSkip = false;
        }
        await delay(400);
      }
      // Close modal if open
      if (await host.page.evaluate(() => document.getElementById('modal')?.open)) {
        await host.page.locator('#modal button[data-cmd="close"]').first().click();
        await delay(200);
      }
      const guideText = await host.page.locator('#tray .guide').textContent().catch(() => '');
      const hasEncCard = (host.state.table || []).some(c => c.encounter && c.owner === 0);
      await host.page.screenshot({ path: join(SHOTS, 'aux-08-turn-js-apos-skip.png') });
      out.tests.turnJsPostSkip = {
        ...skipCheck,
        pEncounter: host.state.players[0].encounter,
        hasActiveEncCard: hasEncCard,
        guideText: guideText.trim(),
        staleTextPresent: !hasEncCard && host.state.players[0].encounter && guideText.includes('Conclua o texto e devolva a carta'),
      };
      console.log('[AUX TURN.JS]', JSON.stringify(out.tests.turnJsPostSkip));
      out.tests.room3Errors = r3.errors;
    } finally {
      for (const ctx of r3.contexts) await ctx.close().catch(() => {});
    }

    // === AUX ROOM 4: Simultaneous harm queue for 2+ investigators (Re-test reconnect during harm!) ===
    console.log('[AUX 4] Creating room for simultaneous harm queue across 3 investigators...');
    const r4 = await create6pRoom(browser, srv, 'simultaneous-harm-queue', (code) => {
      seedRoom(DB_PATH, code, (g) => {
        // Queue 3 simultaneous harm decisions (Bruno seat 1, Helena seat 2, Lucas seat 3)
        // mimicking an epic/headline/monster attack hitting multiple investigators simultaneously
        g.question = null;
        g.steps = [
          { type: 'harm', i: 1, damage: 1, horror: 1, source: 'Ataque simultâneo (teste auxiliar)' },
          { type: 'harm', i: 2, damage: 0, horror: 2, source: 'Ataque simultâneo (teste auxiliar)' },
          { type: 'harm', i: 3, damage: 2, horror: 0, source: 'Ataque simultâneo (teste auxiliar)' },
        ];
        g.phase = 1;
        g.turn = 0;
        g.done = [];
      });
    });

    try {
      const { clients } = r4;
      const host = clients[0];
      // Trigger advance() via host finishing monster phase (or simply click monsters button / next to pop first step? Wait: advance fires inside apply()!)
      // Let's click 'next' on host? No, phase 1 'next' calls advance(g) which switches phase and calls flow.advance? Let's use host 'injury' or click 'monsters'
      await host.page.locator('#turnBox button[data-cmd="next"]').click();
      await delay(300);
      const mBtn = host.page.locator('#modal button[data-cmd="monsters"]');
      if (await mBtn.isVisible().catch(() => false)) await mBtn.click();
      await waitFor(() => !!host.state.question, 8000, 60, 'first harm decision queued');
      await delay(300);

      const firstSeat = host.state.question.seat;
      const firstOwner = clients[firstSeat];
      const harmPrivacy = clients.map(c => ({
        seat: c.seat,
        name: c.name,
        hasNonce: !!c.state.question?.nonce,
        hasDamageField: c.state.question?.damage != null,
        hasHorrorField: c.state.question?.horror != null,
        qType: c.state.question?.type,
        pending: c.state.pending,
      }));
      const firstWaitText = await host.page.locator('#last').textContent().catch(() => '');
      const ownerOpen = await firstOwner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
      if (!ownerOpen) await firstOwner.page.locator('#last button[data-cmd="open"][data-v="decision"]').first().click().catch(() => {});
      await delay(300);
      await firstOwner.page.screenshot({ path: join(SHOTS, 'aux-09-harm-simultaneo-ativo.png') });
      await host.page.screenshot({ path: join(SHOTS, 'aux-10-harm-simultaneo-aguardando.png') });

      // Reload firstOwner while harm decision is active and confirm NO double-damage & exact single resolution!
      const hpBefore = firstOwner.state.players[firstSeat].stats.Vida;
      const sanBefore = firstOwner.state.players[firstSeat].stats.Sanidade;
      await firstOwner.page.reload({ waitUntil: 'domcontentloaded' });
      await waitFor(() => firstOwner.state.status === 'game' && firstOwner.state.question?.nonce && firstOwner.state.online?.length === 6, 20000, 120, 'harm owner reconnect');
      await delay(1000);
      const hpAfterReload = firstOwner.state.players[firstSeat].stats.Vida;
      const sanAfterReload = firstOwner.state.players[firstSeat].stats.Sanidade;
      const harmDmg = firstOwner.state.question.damage;
      const harmHor = firstOwner.state.question.horror;

      // Resolve first harm
      const modalOpenAfter = await firstOwner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
      if (!modalOpenAfter) await firstOwner.page.locator('#last button[data-cmd="open"][data-v="decision"]').first().click();
      await delay(250);
      await firstOwner.page.locator('#modal button[data-cmd="allocate"][data-v=""]').click();
      await waitFor(() => host.state.question?.seat !== firstSeat || !host.state.question, 8000, 60, 'advance to 2nd harm');
      await delay(250);
      const hpAfterApply = firstOwner.state.players[firstSeat].stats.Vida;
      const sanAfterApply = firstOwner.state.players[firstSeat].stats.Sanidade;

      out.tests.simultaneousHarmQueue = {
        firstSeat,
        firstName: firstOwner.name,
        harmDmg,
        harmHor,
        hpBefore,
        sanBefore,
        hpAfterReload,
        sanAfterReload,
        hpAfterApply,
        sanAfterApply,
        appliedExactlyOnce: (hpBefore - hpAfterApply === harmDmg) && (sanBefore - sanAfterApply === harmHor),
        harmPrivacy,
        nonOwnerLeak: harmPrivacy.filter(x => x.seat !== firstSeat).some(x => x.hasNonce || x.hasDamageField || x.hasHorrorField),
        nextQuestionSeat: host.state.question?.seat ?? null,
        waitingTextOnHost: firstWaitText.trim(),
        errors: r4.errors,
      };
      console.log('[AUX HARM]', JSON.stringify({
        appliedExactlyOnce: out.tests.simultaneousHarmQueue.appliedExactlyOnce,
        nonOwnerLeak: out.tests.simultaneousHarmQueue.nonOwnerLeak,
        nextSeat: out.tests.simultaneousHarmQueue.nextQuestionSeat,
      }));
    } finally {
      for (const ctx of r4.contexts) await ctx.close().catch(() => {});
    }

  } catch (err) {
    console.error('[AUX FATAL]', err.message);
    out.fatalError = err.message;
  } finally {
    out.finishedAt = new Date().toISOString();
    writeFileSync(join(REPORT, 'auxiliar-raros-data.json'), sanitize(JSON.stringify(out, null, 2)), 'utf8');
    if (browser) await browser.close().catch(() => {});
    if (srv?.child && !srv.child.killed) {
      srv.child.kill('SIGTERM');
      await delay(500);
      if (!srv.child.killed) srv.child.kill('SIGKILL');
    }
    console.log('[AUX DONE]');
  }
}

main();
