import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import readline from 'node:readline';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = join(ROOT, 'experimental', 'visual-lab', 'auditoria-ux', '2026-12-29-040000', 'frente-a-multiplayer');
const DB_PATH = join(BASE, 'db', 'partida-6p-completa.sqlite');
const SHOTS = join(BASE, 'shots');
const REPORT = join(BASE, 'report');
const SERVER_LOG_FILE = join(REPORT, 'server-completa.log');
for (const d of [join(BASE, 'db'), SHOTS, REPORT]) mkdirSync(d, { recursive: true });

writeFileSync(SERVER_LOG_FILE, `=== Server Log Start ${new Date().toISOString()} ===\n`, 'utf8');
const logSrv = (line) => appendFileSync(SERVER_LOG_FILE, `[${new Date().toISOString()}] ${line}\n`, 'utf8');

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
  return String(str).replace(/"token":"[^"]+"/g, '"token":"[REDACTED]"');
}

function startServer(dbPath) {
  return new Promise((res, rej) => {
    const child = spawn(process.execPath, ['server/main.js'], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    let started = false;
    const timeout = setTimeout(() => { child.kill(); rej(new Error('Server start timeout: ' + stderr)); }, 15000);
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      logSrv(`STDOUT ${line}`);
      const m = line.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m && !started) {
        started = true;
        clearTimeout(timeout);
        res({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}` });
      }
    });
    child.stderr.on('data', (d) => {
      const t = d.toString();
      stderr += t;
      logSrv(`STDERR ${t.trim()}`);
      console.error('[SERVER STDERR]', t.trim());
    });
    child.on('exit', (code, signal) => {
      logSrv(`EXIT code=${code} signal=${signal}`);
      console.log(`[SERVER EXIT] code=${code} signal=${signal}`);
      clearTimeout(timeout);
      if (!started) rej(new Error(`Server exited early with code ${code}: ${stderr}`));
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

async function main() {
  const results = {
    startedAt: new Date().toISOString(),
    dbPath: DB_PATH,
    dbExistsBeforeRoom: false,
    serverPort: null,
    browserVersion: null,
    webglInfo: null,
    devicePixelRatio: null,
    scenario: 'approach_of_azathoth',
    expansionsCheckboxDefault: null,
    expansionsUsed: null,
    players: PLAYERS,
    errors: { console: [], page: [], http: [], wsErrors: [] },
    dialogs: [],
    stageLocks: [],
    roundSummaries: [],
    codexEvents: [],
    defeatedEvents: [],
    syncChecks: [],
    privacyChecks: [],
    reconnectTests: [],
    turnMechanics: null,
    modalReopenTest: null,
    defC04Check: null,
    ending: null,
    roundsCompleted: 0,
    totalRevisions: 0,
  };

  const saveProgress = () => {
    writeFileSync(join(REPORT, 'partida-6p-completa-data.json'), sanitize(JSON.stringify(results, null, 2)), 'utf8');
  };

  let srv, browser;
  const contexts = [];
  const clients = [];

  try {
    srv = await startServer(DB_PATH);
    results.serverPort = srv.port;
    results.dbExistsBeforeRoom = existsSync(DB_PATH);
    console.log(`[SERVER] ${srv.url}, dbExists=${results.dbExistsBeforeRoom}`);
    if (!results.dbExistsBeforeRoom) throw new Error('DB not created before room creation!');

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
    results.browserVersion = browser.version();

    for (const p of PLAYERS) {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      contexts.push(ctx);
      const page = await ctx.newPage();
      const client = { ...p, ctx, page, state: {}, wsOpen: false, wsErrors: [], _allowConfirm: false };
      clients.push(client);
      page.on('console', m => {
        if (m.type() === 'error') results.errors.console.push({ ts: new Date().toISOString(), seat: p.seat, text: m.text().slice(0, 300) });
      });
      page.on('pageerror', e => results.errors.page.push({ ts: new Date().toISOString(), seat: p.seat, message: e.message.slice(0, 300) }));
      page.on('response', r => {
        if (r.status() >= 400) results.errors.http.push({ ts: new Date().toISOString(), seat: p.seat, status: r.status(), url: r.url().replace(srv.url, '') });
      });
      page.on('dialog', async d => {
        const info = { round: client.state.round, phase: client.state.phase, seat: p.seat, type: d.type(), message: d.message(), action: client._allowConfirm ? 'accept' : 'dismiss' };
        results.dialogs.push(info);
        if (client._allowConfirm) { client._allowConfirm = false; await d.accept(); }
        else await d.dismiss();
      });
      page.on('websocket', ws => {
        client.wsOpen = true;
        ws.on('framereceived', ev => {
          try {
            const msg = JSON.parse(String(ev.payload));
            if (msg.patch || msg.reset || msg.removed) client.state = applyPatch(client.state, msg);
            if (msg.error) {
              client.wsErrors.push(msg.error);
              results.errors.wsErrors.push({ round: client.state.round, phase: client.state.phase, seat: p.seat, error: msg.error });
            }
          } catch {}
        });
        ws.on('close', () => { client.wsOpen = false; });
      });
    }

    await Promise.all(clients.map(c => c.page.goto(srv.url + '/', { waitUntil: 'domcontentloaded' })));
    results.webglInfo = await clients[0].page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return { error: 'no-webgl' };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        version: gl.getParameter(gl.VERSION),
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        dpr: window.devicePixelRatio,
      };
    });
    results.devicePixelRatio = results.webglInfo.dpr;

    const host = clients[0];
    await host.page.locator('button[data-cmd="open"][data-v="create"]').click();
    await host.page.locator('#name').fill(host.name);
    await host.page.locator('#scenario').selectOption('approach_of_azathoth');
    await host.page.locator('#connect button.primary').click();
    await waitFor(() => host.state.status === 'lobby' && host.state.code, 15000, 80, 'host lobby');
    const code = host.state.code;

    for (let s = 1; s < 6; s++) {
      const c = clients[s];
      await c.page.locator('button[data-cmd="open"][data-v="join"]').click();
      await c.page.locator('#name').fill(c.name);
      await c.page.locator('#code').fill(code);
      await c.page.locator('#connect button.primary').click();
      await waitFor(() => c.state.status === 'lobby' && c.state.players?.length >= s + 1, 15000, 80, `join s${s}`);
    }
    await waitFor(() => clients.every(c => c.state.online?.length === 6), 15000, 80, '6 online lobby');

    for (const c of clients) {
      if (c.state.players[c.seat]?.hero !== c.hero) {
        await c.page.locator(`button[data-cmd="choose"][data-v="${c.hero}"]`).click();
        await waitFor(() => c.state.players[c.seat]?.hero === c.hero, 10000, 60, `hero ${c.hero}`);
      }
      if (FORBIDDEN.includes(c.state.players[c.seat]?.hero)) throw new Error('Forbidden hero!');
    }

    const expChecked = await host.page.evaluate(() => document.getElementById('expanded')?.checked ?? null);
    results.expansionsCheckboxDefault = expChecked;
    results.expansionsUsed = expChecked;

    const startBtn = host.page.locator('button[data-cmd="start"]');
    await startBtn.scrollIntoViewIfNeeded();
    await startBtn.click();
    await waitFor(() => clients.every(c => c.state.status === 'game' && c.state.online?.length === 6 && c.state.table?.length > 0), 30000, 150, 'all 6 game');
    await waitFor(async () => (await Promise.all(clients.map(c => c.page.evaluate(() => !!document.querySelector('#world canvas') && !!document.querySelector('#turnBox'))))).every(Boolean), 30000, 200, 'canvases');
    await delay(4000);
    console.log('[GAME] Stabilized 6 WebGL2 contexts. Starting play...');

    // Helpers
    async function waitStageUnlock(client, label = 'stage') {
      const t0 = Date.now();
      const locked = await client.page.evaluate(() => document.body.classList.contains('cenaMapa') || document.body.classList.contains('cenaCheia')).catch(() => false);
      if (!locked) return 0;
      await waitFor(() => client.page.evaluate(() => !document.body.classList.contains('cenaMapa') && !document.body.classList.contains('cenaCheia')), 45000, 150, `unlock ${label}`).catch(() => {});
      const dur = Date.now() - t0;
      results.stageLocks.push({ label, seat: client.seat, round: client.state.round, phase: client.state.phase, durationMs: dur });
      if (dur >= 3000) console.log(`[STAGE-LOCK] ${label} r${client.state.round}p${client.state.phase} s${client.seat}: ${dur}ms`);
      return dur;
    }

    async function closeModalIfOpen(client) {
      await waitStageUnlock(client, 'closeModal');
      const isOpen = await client.page.evaluate(() => document.getElementById('modal')?.open).catch(() => false);
      if (isOpen) {
        const closeBtn = client.page.locator('#modal button[data-cmd="close"]').first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click().catch(async () => {
            await waitStageUnlock(client, 'closeModal-retry');
            await client.page.keyboard.press('Escape');
          });
        } else {
          await client.page.keyboard.press('Escape');
        }
        await delay(80);
      }
    }

    async function syncAll(ms = 6000) {
      const maxRev = Math.max(...clients.map(c => c.state.revision || 0));
      await waitFor(() => clients.every(c => (c.state.revision || 0) >= maxRev), ms, 40, `syncAll ${maxRev}`).catch(() => {});
    }

    async function safeClick(client, selector, label, timeout = 20000) {
      await waitStageUnlock(client, label);
      const loc = client.page.locator(selector).first();
      await loc.waitFor({ state: 'visible', timeout });
      if (await loc.isDisabled().catch(() => false)) {
        return false;
      }
      await loc.click({ timeout });
      return true;
    }

    async function auditSyncAndPrivacy(label) {
      const t0 = Date.now();
      const targetRev = Math.max(...clients.map(c => c.state.revision || 0));
      let synced = false;
      try {
        await waitFor(() => clients.every(c => (c.state.revision || 0) >= targetRev), 10000, 40, `sync ${targetRev}`);
        synced = true;
      } catch {}
      const syncLatencyMs = Date.now() - t0;

      const revs = clients.map(c => c.state.revision);
      const phases = clients.map(c => c.state.phase);
      const rounds = clients.map(c => c.state.round);
      const turns = clients.map(c => c.state.turn);
      const tracks = clients.map(c => JSON.stringify(c.state.track));
      const monsters = clients.map(c => (c.state.table || []).filter(t => t.monster && t.spot).length);
      const tokens = clients.map(c => (c.state.tokens || []).length);
      const codex = clients.map(c => (c.state.table || []).filter(t => t.zone === 'Códice').map(t => t.name + ':' + t.side).sort().join(','));
      const logLens = clients.map(c => (c.state.log || []).length);
      const allEq = a => a.every(v => v === a[0]);
      const publicMatch = allEq(revs) && allEq(phases) && allEq(rounds) && allEq(turns) && allEq(tracks) && allEq(monsters) && allEq(tokens) && allEq(codex) && allEq(logLens);

      const leaks = [];
      for (const c of clients) {
        if ((c.state.table || []).some(t => t.owner != null && t.owner !== c.seat)) leaks.push({ seat: c.seat, type: 'foreignTableCard' });
        const q = c.state.question;
        if (q && q.seat !== c.seat && !(q.type === 'pick' && !q.personal && c.seat === 0) && (q.nonce || q.options || q.damage != null || q.horror != null || q.title)) {
          leaks.push({ seat: c.seat, type: 'questionLeak' });
        }
        const st = c.state.story;
        if (st && st.i !== c.seat && (st.op || st.options || st.steps || st.explanation || st.title)) leaks.push({ seat: c.seat, type: 'storyLeak' });
      }
      const rec = { label, rev: targetRev, round: host.state.round, phase: host.state.phase, status: host.state.status, synced, syncLatencyMs, publicMatch, leakCount: leaks.length, leaks };
      results.syncChecks.push(rec);
      results.privacyChecks.push({ label, round: rec.round, phase: rec.phase, leakCount: leaks.length });
      if (!publicMatch || leaks.length || !synced) console.log(`[SYNC WARN] ${label}`, JSON.stringify(rec));
      return rec;
    }

    async function handleDefeatedReplacements(round) {
      if (!host.state.players.some(q => q.defeated)) return;
      for (let j = 0; j < 6; j++) {
        if (!host.state.players[j].defeated) continue;
        if (!shotFlags.defeated) {
          shotFlags.defeated = true;
          await host.page.screenshot({ path: join(SHOTS, '12e-investigador-derrotado.png') });
        }
        const prevHero = host.state.players[j].hero;
        await closeModalIfOpen(host);
        await safeClick(host, `#top .players button[data-v="${j}"]`, `open-defeated-s${j}`);
        await delay(250);
        const succBtn = host.page.locator('#modal button[data-cmd="successor"]').first();
        if (await succBtn.isVisible().catch(() => false)) {
          const safeHero = await host.page.evaluate((bad) => {
            const sel = document.getElementById('replace');
            if (!sel) return null;
            const opt = [...sel.options].find(o => !bad.includes(o.value));
            return opt?.value || null;
          }, FORBIDDEN);
          if (safeHero) {
            await host.page.locator('#replace').selectOption(safeHero);
            const prevRev = host.state.revision;
            await succBtn.click();
            await waitFor(() => host.state.revision > prevRev, 8000, 60, 'successor replace');
            results.defeatedEvents.push({ round, seat: j, name: PLAYERS[j].name, prevHero, newHero: safeHero, rev: host.state.revision });
            console.log(`[REPLACE] R${round} seat ${j} (${PLAYERS[j].name}): ${prevHero} -> ${safeHero}`);
          }
        }
        await closeModalIfOpen(host);
      }
    }

    const shotFlags = { r2: false, c3: false, c5: false, anomaly: false, defeated: false };
    let reconnectDoneA = false, reconnectDoneB = false, turnMechDone = false, modalReopenDone = false;
    let stepGuard = 0;

    async function checkCodexProgression(client, round) {
      if (host.state.status !== 'game') return;
      const doom = host.state.track?.Perdição || 0;
      const hasC3 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '3' && c.side === 'front');
      const hasC5 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '5' && c.side === 'front');
      if (!((hasC3 && doom >= 3) || (hasC5 && doom >= 7))) return;

      await closeModalIfOpen(client);
      await waitStageUnlock(client, 'codex-open');
      await client.page.locator('#top button[data-cmd="open"][data-v="codex"]').click();
      await delay(500);
      const earlyBtn = client.page.locator('#modal button[data-cmd="chapter"][data-v="early"]').first();
      const futureBtn = client.page.locator('#modal button[data-cmd="chapter"][data-v="future"]').first();
      if (await earlyBtn.isVisible().catch(() => false) && !(await earlyBtn.isDisabled().catch(() => true))) {
        const prevRev = client.state.revision;
        await earlyBtn.click();
        await waitFor(() => client.state.revision > prevRev, 8000, 60, 'codex #3 early').catch(() => {});
        results.codexEvents.push({ round, event: 'Carta #3 (early)', doom, rev: host.state.revision });
        console.log(`[CODEX] Carta #3 triggered at R${round} doom=${doom} rev=${host.state.revision}`);
        if (!shotFlags.c3) {
          shotFlags.c3 = true;
          await delay(500);
          await waitStageUnlock(client, 'c3-shot');
          await client.page.screenshot({ path: join(SHOTS, '12b-codice-carta3.png') });
        }
      } else if (await futureBtn.isVisible().catch(() => false) && !(await futureBtn.isDisabled().catch(() => true))) {
        const prevRev = client.state.revision;
        await futureBtn.click();
        await waitFor(() => client.state.revision > prevRev, 8000, 60, 'codex #5 future').catch(() => {});
        results.codexEvents.push({ round, event: 'Carta #5 (future -> Cartas #8 e #9)', doom, rev: host.state.revision });
        console.log(`[CODEX] Carta #5 triggered at R${round} doom=${doom} rev=${host.state.revision}`);
        if (!shotFlags.c5) {
          shotFlags.c5 = true;
          await delay(500);
          await waitStageUnlock(client, 'c5-shot');
          await client.page.screenshot({ path: join(SHOTS, '12c-codice-carta5-futuro.png') });
        }
      }
      await closeModalIfOpen(client);
    }

    async function resolvePendingInterrupts(label) {
      while (host.state.status === 'game' && stepGuard < 3000) {
        if (!host.state.question && !host.state.test && !host.state.bonusAction && !host.state.story) break;
        await syncAll(4000);
        if (host.state.status !== 'game') break;
        const st = host.state;

        if (st.question) {
          stepGuard++;
          const qSeat = st.question.seat;
          const owner = clients[qSeat];
          await waitFor(() => owner.state.question?.nonce || host.state.status !== 'game' || !host.state.question, 6000, 50, 'owner question nonce').catch(() => {});
          if (host.state.status !== 'game' || !st.question || !owner.state.question?.nonce) continue;

          // Reconnect A & B once in Round 1
          if (!reconnectDoneA) {
            const beforeRev = owner.state.revision;
            const qNonce = owner.state.question.nonce;
            const statsBefore = JSON.stringify(owner.state.players.map(p => p.stats));
            await owner.page.reload({ waitUntil: 'domcontentloaded' });
            await waitFor(() => owner.state.status === 'game' && owner.state.question?.nonce && owner.state.online?.length === 6, 20000, 120, 'reconnect A');
            await delay(800);
            const autoOpened = await owner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
            results.reconnectTests.push({ kind: 'active_decision_owner', seat: qSeat, name: owner.name, round: owner.state.round, beforeRev, afterRev: owner.state.revision, sameNonce: owner.state.question.nonce === qNonce, autoOpened, statsUnchanged: statsBefore === JSON.stringify(owner.state.players.map(p => p.stats)) });
            reconnectDoneA = true;
          }
          if (reconnectDoneA && !reconnectDoneB) {
            const waiter = clients[(qSeat + 1) % 6];
            const beforeRev = waiter.state.revision;
            await waiter.page.reload({ waitUntil: 'domcontentloaded' });
            await waitFor(() => waiter.state.status === 'game' && waiter.state.online?.length === 6, 20000, 120, 'reconnect B');
            await delay(600);
            results.reconnectTests.push({ kind: 'waiting_player', seat: waiter.seat, name: waiter.name, round: waiter.state.round, beforeRev, afterRev: waiter.state.revision, ownerIntact: !!owner.state.question?.nonce });
            reconnectDoneB = true;
          }

          await waitStageUnlock(owner, `dec-${label}`);
          const isOpen = await owner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.getElementById('modal').dataset.nonce));
          if (!isOpen) {
            await closeModalIfOpen(owner);
            await safeClick(owner, 'button[data-cmd="open"][data-v="decision"]', `open-dec-${label}`);
            await delay(250);
          }

          const prevRev = owner.state.revision;
          const q = owner.state.question;
          if (!q) continue;
          if (q.type === 'harm' || (!q.options && q.damage != null)) {
            const alloc = owner.page.locator('#modal button[data-cmd="allocate"][data-v=""]').first();
            if (await alloc.isVisible().catch(() => false) && !(await alloc.isDisabled().catch(() => true))) {
              await alloc.click();
            } else {
              // Cancel attack if available, else check
              const cancel = owner.page.locator('#modal button[data-cmd="allocate"]').first();
              if (await cancel.isVisible().catch(() => false)) await cancel.click();
            }
          } else if (q.type === 'pick' && q.options?.length) {
            // For pacto/doom choice prefer option that accelerates or safe option
            const pactManual = owner.page.locator('#modal button[data-cmd="pick"]').filter({ hasText: 'Resolver manualmente' }).first();
            if (q.pact && await pactManual.isVisible().catch(() => false)) await pactManual.click();
            else await owner.page.locator('#modal button[data-cmd="pick"]').first().click();
          } else if (['shield', 'lure', 'courage'].includes(q.type)) {
            await owner.page.locator('#modal button[data-cmd="shield"][data-v="no"]').first().click();
          } else if (q.type === 'holdDarkness') {
            await owner.page.locator('#modal button[data-cmd="holdDarkness"][data-v="no"]').first().click();
          } else {
            const any = owner.page.locator('#modal button[data-cmd]:not([data-cmd="close"]):not([disabled])').first();
            if (await any.isVisible().catch(() => false)) await any.click();
          }
          await waitFor(() => owner.state.revision > prevRev || host.state.status !== 'game', 10000, 60, `answer-${q.type}`).catch(() => {});
          await delay(100);
          continue;
        }

        if (st.test) {
          stepGuard++;
          const owner = clients[st.test.i];
          const prevRev = owner.state.revision;
          await waitStageUnlock(owner, `test-${label}`);
          const testOpen = await owner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.querySelector('#modal button[data-cmd="resolve"]')));
          if (!testOpen) {
            await closeModalIfOpen(owner);
            await safeClick(owner, 'button[data-cmd="open"][data-v="actions"]', `open-test-${label}`);
            await delay(200);
          }
          const resBtn = owner.page.locator('#modal button[data-cmd="resolve"][data-v=""]').first();
          if (await resBtn.isVisible().catch(() => false) && !(await resBtn.isDisabled().catch(() => true))) await resBtn.click();
          else await owner.page.locator('#modal button[data-cmd="resolve"][data-v="manual"]').first().click();
          await waitFor(() => owner.state.revision > prevRev || host.state.status !== 'game', 10000, 60, 'resolve-test').catch(() => {});
          await delay(100);
          continue;
        }

        if (st.bonusAction) {
          stepGuard++;
          const owner = clients[st.bonusAction.seat];
          const prevRev = owner.state.revision;
          await safeClick(owner, 'button[data-cmd="passBonus"]', `passBonus-${label}`);
          await waitFor(() => owner.state.revision > prevRev || host.state.status !== 'game', 8000, 60, 'passBonus').catch(() => {});
          await delay(100);
          continue;
        }

        if (st.story) {
          stepGuard++;
          const owner = clients[st.story.i];
          const s = owner.state.story;
          if (!s?.op) break;
          await waitStageUnlock(owner, `story-${label}`);
          const sOpen = await owner.page.evaluate(() => !!(document.getElementById('modal')?.open && document.querySelector('#modal .storyReader')));
          if (!sOpen) {
            await closeModalIfOpen(owner);
            await safeClick(owner, 'button[data-cmd="open"][data-v="story"], button[data-cmd="encounter"]', `open-story-${label}`);
            await delay(400);
          }

          if (!modalReopenDone && !s.headline && st.phase === 2) {
            const t1 = await owner.page.locator('#modal .dialoghead h2').textContent().catch(() => '');
            await owner.page.locator('#modal button[data-cmd="close"]').first().click();
            await delay(200);
            const rBtn = owner.page.locator('#turnBox button[data-cmd="encounter"]').first();
            const vis = await rBtn.isVisible().catch(() => false);
            if (vis) await rBtn.click();
            await delay(400);
            const t2 = await owner.page.locator('#modal .dialoghead h2').textContent().catch(() => '');
            results.modalReopenTest = { round: st.round, seat: st.story.i, openTitle: t1?.trim(), reopenedTitle: t2?.trim(), success: vis && t1 === t2 };
            modalReopenDone = true;
          }

          const prevRev = owner.state.revision;
          if (['shop', 'spellShop'].includes(s.op)) {
            await owner.page.locator('#modal button[data-cmd="storyChoice"][data-v="skip"]').first().click();
          } else if (s.options?.length) {
            const testOpt = owner.page.locator('#modal button[data-cmd="storyChoice"][data-v="test"]').first();
            if (await testOpt.isVisible().catch(() => false)) {
              await testOpt.click();
              await delay(200);
              const throwBtn = owner.page.locator('#modal button[data-cmd="throw"]').first();
              if (await throwBtn.isVisible().catch(() => false)) await throwBtn.click();
            } else {
              // Pick first non-disabled choice (if headline asks doom vs harm, doom speeds game toward natural ending)
              const doomOpt = owner.page.locator('#modal button[data-cmd="storyChoice"]').filter({ hasText: /perdiç/i }).first();
              if (await doomOpt.isVisible().catch(() => false)) await doomOpt.click();
              else await owner.page.locator('#modal button[data-cmd="storyChoice"]:not([disabled])').first().click();
            }
          } else {
            await owner.page.locator('#modal button[data-cmd="storyManual"]').first().click();
          }
          await waitFor(() => owner.state.revision > prevRev || owner.state.test || owner.state.question || host.state.status !== 'game', 10000, 60, 'story-step').catch(() => {});
          await delay(100);
          continue;
        }
        break;
      }
    }

    // Check DEF-C04 once
    results.defC04Check = await Promise.all(clients.map(async c => ({
      seat: c.seat,
      name: c.name,
      isTurn: c.state.turn === c.seat,
      disabled: await c.page.locator('#turnBox button[data-cmd="next"]').isDisabled().catch(() => null),
    })));

    // Main loop until normal ending (Vitória or Derrota)
    const MAX_ROUNDS = 20;
    let lastLoggedRound = 0;

    while (host.state.status === 'game' && host.state.round <= MAX_ROUNDS) {
      await resolvePendingInterrupts(`r${host.state.round}-p${host.state.phase}`);
      if (host.state.status !== 'game') break;

      const r = host.state.round;
      const ph = host.state.phase;
      const turnSeat = host.state.turn;
      const active = clients[turnSeat];
      const p = active.state.players[turnSeat];

      if (r >= 2 && !shotFlags.r2 && ph === 0) {
        shotFlags.r2 = true;
        await host.page.screenshot({ path: join(SHOTS, '12a-r2-acao.png') });
      }
      if (!shotFlags.anomaly && (host.state.track?.Perdição >= 3 || (host.state.tokens || []).some(t => t.type === 'Anomalia'))) {
        shotFlags.anomaly = true;
        await host.page.screenshot({ path: join(SHOTS, '12d-r2-mito-ou-anomalia.png') });
      }

      if (ph === 0) {
        if (r === 1 && !turnMechDone && turnSeat === 0) {
          const bruno = clients[1];
          await bruno.page.locator('#turnBox button[data-cmd="requestTurn"]').click();
          await waitFor(() => host.state.turnRequest?.from === 1, 6000, 50, 'req1');
          await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="no"]').click();
          await waitFor(() => !host.state.turnRequest, 6000, 50, 'refuse1');
          await bruno.page.locator('#turnBox button[data-cmd="requestTurn"]').click();
          await waitFor(() => host.state.turnRequest?.from === 1, 6000, 50, 'req2');
          await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="yes"]').click();
          await waitFor(() => host.state.turn === 1, 6000, 50, 'accept2');
          await bruno.page.locator('#turnBox button[data-cmd="yieldTurn"]').click();
          await delay(150);
          if (await bruno.page.evaluate(() => document.getElementById('modal')?.open)) {
            await bruno.page.locator('#modal button[data-cmd="yieldTurn"][data-v="0"]').click();
          }
          await waitFor(() => host.state.turn === 0, 6000, 50, 'yield back');
          results.turnMechanics = { refuseKeptTurn: true, acceptTransferredTurn: true, yieldReturnedTurnTo: 0 };
          turnMechDone = true;
          continue;
        }

        await checkCodexProgression(active, r);
        if (host.state.status !== 'game') break;

        // Perform up to actionLimit valid, ENABLED actions (never clicking disabled buttons!)
        const limit = active.state.actionLimit || 2;
        if (!p.defeated) {
          let tries = 0;
          while (host.state.status === 'game' && host.state.phase === 0 && host.state.turn === turnSeat && (active.state.players[turnSeat].used.length < limit) && tries < 3) {
            tries++;
            await resolvePendingInterrupts(`r${r}-p0-s${turnSeat}`);
            if (host.state.status !== 'game' || host.state.phase !== 0 || host.state.turn !== turnSeat) break;

            const prevRev = active.state.revision;
            const collectOk = !(active.state.restrictions?.['Coletar recursos']?.length);
            const focusLoc = active.page.locator('#side button[data-cmd="skillFocus"][data-v$="|1"]:not([disabled])').first();
            const canFocus = !(active.state.restrictions?.Concentrar?.length) && active.state.focusLimit > 0 && await focusLoc.isVisible().catch(() => false);

            if (collectOk) {
              const clicked = await safeClick(active, '#actionBar button[data-cmd="quickAction"][data-v="Coletar recursos"]', `collect-r${r}-s${turnSeat}`);
              if (!clicked) break;
            } else if (canFocus) {
              await waitStageUnlock(active, `focus-r${r}-s${turnSeat}`);
              await focusLoc.click();
            } else {
              break;
            }
            await waitFor(() => active.state.revision > prevRev || host.state.question || host.state.test || host.state.status !== 'game', 8000, 60, `action-r${r}-s${turnSeat}`).catch(() => {});
            await resolvePendingInterrupts(`r${r}-p0-s${turnSeat}-post`);
          }
        }

        if (host.state.status === 'game' && host.state.phase === 0 && host.state.turn === turnSeat) {
          await closeModalIfOpen(active);
          const prevRev = active.state.revision;
          await safeClick(active, '#turnBox button[data-cmd="next"]', `end-acao-r${r}-s${turnSeat}`);
          await waitFor(() => active.state.revision > prevRev || host.state.status !== 'game', 8000, 60, `next-acao-s${turnSeat}`);
          if (turnSeat === 5 && host.state.status === 'game') {
            await auditSyncAndPrivacy(`r${r}-acao-fim`);
            console.log(`[R${r}-ACAO] Doom=${host.state.track?.Perdição} Clues=${host.state.track?.Pistas} Rev=${host.state.revision}`);
          }
        }
      } else if (ph === 1) {
        if (host.state.monsterRound !== r) {
          await closeModalIfOpen(active);
          const prevRev = active.state.revision;
          await safeClick(active, '#turnBox button[data-cmd="next"]', `open-monsters-r${r}`);
          await delay(300);
          const mBtn = active.page.locator('#modal button[data-cmd="monsters"]').first();
          if (await mBtn.isVisible().catch(() => false) && !(await mBtn.isDisabled().catch(() => true))) {
            await mBtn.click();
            await waitFor(() => active.state.revision > prevRev || host.state.question || host.state.status !== 'game', 8000, 60, `monsters-r${r}`).catch(() => {});
          }
          await resolvePendingInterrupts(`r${r}-p1`);
          if (host.state.status === 'game') await auditSyncAndPrivacy(`r${r}-monstros`);
        }
        if (host.state.status === 'game' && host.state.phase === 1) {
          await closeModalIfOpen(active);
          const prevRev = active.state.revision;
          await safeClick(active, '#turnBox button[data-cmd="next"]', `end-monsters-r${r}`);
          await waitFor(() => active.state.revision > prevRev || host.state.status !== 'game', 8000, 60, `next-monsters-r${r}`);
          console.log(`[R${r}-MONSTROS] Doom=${host.state.track?.Perdição} Monsters=${(host.state.table||[]).filter(t=>t.monster&&t.spot).length} Rev=${host.state.revision}`);
        }
      } else if (ph === 2) {
        if (!p.defeated && !p.encounter && !active.state.blocked) {
          await closeModalIfOpen(active);
          const encBtn = active.page.locator('#turnBox button[data-cmd="encounter"]').first();
          if (await encBtn.isVisible().catch(() => false) && !(await encBtn.isDisabled().catch(() => true))) {
            const prevRev = active.state.revision;
            await waitStageUnlock(active, `enc-draw-r${r}-s${turnSeat}`);
            await encBtn.click();
            await waitFor(() => active.state.revision > prevRev || host.state.story?.op || host.state.question || host.state.status !== 'game', 8000, 60, `enc-r${r}-s${turnSeat}`).catch(() => {});
            await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}`);
            const myEncCard = (active.state.table || []).find(c => c.encounter && c.owner === turnSeat);
            if (myEncCard && host.state.status === 'game') {
              await waitStageUnlock(active, `enc-open-r${r}-s${turnSeat}`);
              const alreadyOpen = await active.page.evaluate(() => !!document.getElementById('modal')?.open);
              if (!alreadyOpen) {
                await safeClick(active, '#turnBox button[data-cmd="encounter"]', `enc-resume-r${r}-s${turnSeat}`);
                await delay(250);
              }
              const guidedBtn = active.page.locator('#modal button[data-cmd="story"]').first();
              if (await guidedBtn.isVisible().catch(() => false)) {
                await guidedBtn.click();
                await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}-guided`);
              } else {
                const finBtn = active.page.locator('#modal button[data-cmd="use"][data-v="discard"]').first();
                if (await finBtn.isVisible().catch(() => false)) await finBtn.click();
              }
              await closeModalIfOpen(active);
            }
          }
        }
        await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}-end`);
        if (host.state.status === 'game' && host.state.phase === 2 && host.state.turn === turnSeat) {
          await closeModalIfOpen(active);
          const prevRev = active.state.revision;
          await safeClick(active, '#turnBox button[data-cmd="next"]', `end-enc-r${r}-s${turnSeat}`);
          await waitFor(() => active.state.revision > prevRev || host.state.status !== 'game', 8000, 60, `next-enc-s${turnSeat}`);
          if (turnSeat === 5 && host.state.status === 'game') {
            await auditSyncAndPrivacy(`r${r}-encontros-fim`);
            console.log(`[R${r}-ENCONTROS] Doom=${host.state.track?.Perdição} Rev=${host.state.revision}`);
          }
        }
      } else if (ph === 3) {
        await handleDefeatedReplacements(r);
        // Keep Mythos modal open between the 2 draws to halve close/reopen waits!
        while (host.state.status === 'game' && host.state.phase === 3 && host.state.turn === turnSeat && (active.state.players[turnSeat].myth || 0) < 2) {
          await resolvePendingInterrupts(`r${r}-p3-s${turnSeat}`);
          if (host.state.status !== 'game') break;
          await waitStageUnlock(active, `myth-r${r}-s${turnSeat}`);
          const mythOpen = await active.page.evaluate(() => !!(document.getElementById('modal')?.open && document.querySelector('#modal button[data-cmd="myth"]')));
          if (!mythOpen) {
            await closeModalIfOpen(active);
            await safeClick(active, '#top button[data-cmd="open"][data-v="myth"]', `open-myth-r${r}-s${turnSeat}`);
            await delay(200);
          }
          const prevRev = active.state.revision;
          await safeClick(active, '#modal button[data-cmd="myth"]', `draw-myth-r${r}-s${turnSeat}`);
          await waitFor(() => active.state.revision > prevRev || host.state.question || host.state.story?.op || host.state.status !== 'game', 10000, 60, `myth-r${r}-s${turnSeat}`).catch(() => {});
          await resolvePendingInterrupts(`r${r}-p3-s${turnSeat}-post`);
          await checkCodexProgression(active, r);
          if (host.state.status !== 'game') break;
        }
        await closeModalIfOpen(active);
        await handleDefeatedReplacements(r);
        await checkCodexProgression(active, r);
        if (host.state.status === 'game' && host.state.phase === 3 && host.state.turn === turnSeat) {
          const prevRev = active.state.revision;
          await safeClick(active, '#turnBox button[data-cmd="next"]', `end-myth-r${r}-s${turnSeat}`);
          await waitFor(() => active.state.revision > prevRev || host.state.status !== 'game', 8000, 60, `next-myth-s${turnSeat}`);
          if (turnSeat === 5 && lastLoggedRound !== r) {
            lastLoggedRound = r;
            const summary = {
              round: r,
              doom: host.state.track?.Perdição,
              clues: host.state.track?.Pistas,
              doomOnMap: (host.state.tokens || []).filter(t => t.type === 'Perdição').length,
              anomalies: (host.state.tokens || []).filter(t => t.type === 'Anomalia').length,
              monsters: (host.state.table || []).filter(t => t.monster && t.spot).length,
              codex: (host.state.table || []).filter(t => t.zone === 'Códice').map(t => `${t.name}:${t.side}`),
              status: host.state.status,
              rev: host.state.revision,
            };
            results.roundSummaries.push(summary);
            await auditSyncAndPrivacy(`r${r}-mito-fim`);
            saveProgress();
            console.log(`[ROUND ${r} COMPLETE]`, JSON.stringify(summary));
          }
        }
      }
    }

    await syncAll(5000);
    results.roundsCompleted = host.state.round;
    results.totalRevisions = host.state.revision;
    results.ending = {
      status: host.state.status,
      ending: host.state.ending || null,
      round: host.state.round,
      track: host.state.track,
      codex: (host.state.table || []).filter(c => c.zone === 'Códice').map(c => ({ name: c.name, side: c.side })),
      doomOnMap: (host.state.tokens || []).filter(t => t.type === 'Perdição').length,
      playersAlive: host.state.players.filter(p => !p.defeated).length,
    };
    console.log('[ENDING REACHED]', JSON.stringify(results.ending));

    await waitStageUnlock(host, 'ending-clara');
    await delay(800);
    await host.page.screenshot({ path: join(SHOTS, '13-desfecho-clara.png') });
    await waitStageUnlock(clients[1], 'ending-bruno');
    await clients[1].page.screenshot({ path: join(SHOTS, '14-desfecho-outro-cliente.png') });
    await auditSyncAndPrivacy('desfecho-final');

  } catch (err) {
    console.error('[FATAL]', err.message);
    results.fatalError = err.message;
    try { if (clients[0]) await clients[0].page.screenshot({ path: join(SHOTS, '99-completa-fatal.png') }); } catch {}
  } finally {
    results.finishedAt = new Date().toISOString();
    saveProgress();
    for (const ctx of contexts) await ctx.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (srv?.child && !srv.child.killed) {
      srv.child.kill('SIGTERM');
      await delay(500);
      if (!srv.child.killed) srv.child.kill('SIGKILL');
    }
    console.log('[DONE]');
  }
}

main();
