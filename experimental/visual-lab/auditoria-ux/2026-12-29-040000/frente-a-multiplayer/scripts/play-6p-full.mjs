import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import readline from 'node:readline';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = join(ROOT, 'experimental', 'visual-lab', 'auditoria-ux', '2026-12-29-040000', 'frente-a-multiplayer');
const DB_PATH = join(BASE, 'db', 'partida-6p.sqlite');
const SHOTS = join(BASE, 'shots');
const VIDEOS = join(BASE, 'videos');
const REPORT = join(BASE, 'report');
for (const d of [join(BASE, 'db'), SHOTS, VIDEOS, REPORT]) mkdirSync(d, { recursive: true });

const PLAYERS = [
  { seat: 0, name: 'Clara', hero: 'agnes-baker', label: 'Agnes Baker' },
  { seat: 1, name: 'Bruno', hero: 'tommy-muldoon', label: 'Tommy Muldoon' },
  { seat: 2, name: 'Helena', hero: 'stella-clark', label: 'Stella Clark' },
  { seat: 3, name: 'Lucas', hero: 'mark-harrigan', label: 'Mark Harrigan' },
  { seat: 4, name: 'Sofia', hero: 'diana-stanley', label: 'Diana Stanley' },
  { seat: 5, name: 'Mateus', hero: 'rex-murphy', label: 'Rex Murphy' },
];
const FORBIDDEN = ['nathaniel-cho', 'bob-jenkins'];

function sanitize(obj) {
  // Strip any secret token or room key before persisting logs
  if (typeof obj === 'string') return obj.replace(/"token":"[^"]+"/g, '"token":"[REDACTED]"');
  return obj;
}

function startServer(dbPath, serverLog) {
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
      serverLog.push({ ts: new Date().toISOString(), stream: 'stdout', line });
      const m = line.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m && !started) {
        started = true;
        clearTimeout(timeout);
        res({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}` });
      }
    });
    child.stderr.on('data', (d) => {
      const text = d.toString();
      stderr += text;
      serverLog.push({ ts: new Date().toISOString(), stream: 'stderr', line: text });
      console.error('[SERVER STDERR]', text.trim());
    });
    child.on('exit', (code, signal) => {
      serverLog.push({ ts: new Date().toISOString(), stream: 'exit', code, signal });
      console.log(`[SERVER EXIT] code=${code} signal=${signal}`);
      clearTimeout(timeout);
      if (!started) rej(new Error(`Server exited early with code ${code}: ${stderr}`));
    });
  });
}

function applyPatch(state, msg) {
  if (msg.reset) state = {};
  if (msg.patch) {
    for (const [k, v] of Object.entries(msg.patch)) state[k] = v;
  }
  if (msg.removed) {
    for (const k of msg.removed) delete state[k];
  }
  return state;
}

async function waitFor(fn, timeoutMs = 15000, stepMs = 80, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {}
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
    players: PLAYERS.map(({ seat, name, hero }) => ({ seat, name, hero })),
    errors: { console: [], page: [], http: [], wsErrors: [] },
    serverLog: [],
    dialogs: [],
    findingsRaw: [],
    timeline: [],
    syncChecks: [],
    privacyChecks: [],
    reconnectTests: [],
    turnMechanics: {},
    modalReopenTest: null,
    defC04Check: null,
    turnJsSkipCheck: null,
    ending: null,
    roundsCompleted: 0,
    totalRevisions: 0,
  };

  let srv, browser;
  const contexts = [];
  const clients = []; // { seat, name, hero, context, page, state, wsFrames, lastPatchAt, readyState }

  try {
    srv = await startServer(DB_PATH, results.serverLog);
    results.serverPort = srv.port;
    results.dbExistsBeforeRoom = existsSync(DB_PATH);
    console.log(`[SERVER] Listening on ${srv.url}, dbExists=${results.dbExistsBeforeRoom}`);
    if (!results.dbExistsBeforeRoom) throw new Error('SQLite DB was not created before room creation!');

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
    console.log(`[BROWSER] Chrome ${results.browserVersion}`);

    // Create 6 independent BrowserContexts (record short video only in separate targeted script or enable for seat 0 on demand)
    for (const p of PLAYERS) {
      const ctx = await browser.newContext({
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 1,
      });
      contexts.push(ctx);
      const page = await ctx.newPage();
      const client = {
        ...p,
        ctx,
        page,
        state: {},
        wsOpen: false,
        patchCount: 0,
        lastPatchAt: 0,
        wsErrors: [],
        privateSeen: [],
      };
      clients.push(client);

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          results.errors.console.push({ ts: new Date().toISOString(), seat: p.seat, text: msg.text().slice(0, 300) });
        }
      });
      page.on('pageerror', (err) => {
        results.errors.page.push({ seat: p.seat, message: err.message.slice(0, 300) });
      });
      page.on('response', (resp) => {
        if (resp.status() >= 400) {
          results.errors.http.push({ seat: p.seat, status: resp.status(), url: resp.url().replace(srv.url, '') });
        }
      });
      page.on('dialog', async (dlg) => {
        const info = { seat: p.seat, type: dlg.type(), message: dlg.message(), action: 'dismiss' };
        // Default: accept confirm only if marked intentionally, otherwise log and dismiss so we don't accidentally skip encounters/mythos
        if (client._allowConfirm) {
          info.action = 'accept';
          client._allowConfirm = false;
          results.dialogs.push(info);
          await dlg.accept();
        } else {
          results.dialogs.push(info);
          await dlg.dismiss();
        }
      });
      page.on('websocket', (ws) => {
        client.wsOpen = true;
        ws.on('framereceived', (ev) => {
          try {
            const msg = JSON.parse(String(ev.payload));
            if (msg.patch || msg.reset || msg.removed) {
              client.state = applyPatch(client.state, msg);
              client.patchCount++;
              client.lastPatchAt = Date.now();
            }
            if (msg.error) {
              client.wsErrors.push(msg.error);
              results.errors.wsErrors.push({ seat: p.seat, error: msg.error, round: client.state.round, phase: client.state.phase });
            }
          } catch {}
        });
        ws.on('close', () => { client.wsOpen = false; });
      });
    }

    // Load "/" (normal URL, NO /?e2e) on all 6 contexts
    console.log('[LOBBY] Opening / on 6 contexts...');
    await Promise.all(clients.map(c => c.page.goto(srv.url + '/', { waitUntil: 'domcontentloaded' })));

    // Capture WebGL info & DPR from seat 0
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
    console.log('[WEBGL]', JSON.stringify(results.webglInfo));

    // Seat 0 creates room via UI
    const host = clients[0];
    await host.page.locator('button[data-cmd="open"][data-v="create"]').click();
    await host.page.locator('#name').fill(host.name);
    await host.page.locator('#scenario').selectOption('approach_of_azathoth');
    await host.page.locator('#connect button.primary').click();
    await waitFor(() => host.state.status === 'lobby' && host.state.code, 15000, 100, 'host lobby');
    const roomCode = host.state.code;
    console.log(`[LOBBY] Room created (code length ${roomCode.length}, not logged in report)`);

    // Seats 1..5 join room via UI
    for (let s = 1; s < 6; s++) {
      const c = clients[s];
      await c.page.locator('button[data-cmd="open"][data-v="join"]').click();
      await c.page.locator('#name').fill(c.name);
      await c.page.locator('#code').fill(roomCode);
      await c.page.locator('#connect button.primary').click();
      await waitFor(() => c.state.status === 'lobby' && c.state.players?.length >= s + 1, 15000, 100, `seat ${s} join`);
    }

    // Wait for all 6 online
    await waitFor(() => clients.every(c => c.state.online?.length === 6), 15000, 100, 'all 6 online in lobby');

    // Each picks their official hero via UI
    for (const c of clients) {
      if (c.state.players[c.seat]?.hero !== c.hero) {
        const btn = c.page.locator(`button[data-cmd="choose"][data-v="${c.hero}"]`);
        await btn.click();
        await waitFor(() => c.state.players[c.seat]?.hero === c.hero, 10000, 80, `hero ${c.hero}`);
      }
      // Verify no forbidden heroes
      if (FORBIDDEN.includes(c.state.players[c.seat]?.hero)) throw new Error('Forbidden hero selected!');
    }

    // Check expansions checkbox default state
    const expState = await host.page.evaluate(() => {
      const cb = document.getElementById('expanded');
      const startBtn = document.querySelector('button[data-cmd="start"]');
      const sr = startBtn?.getBoundingClientRect();
      return {
        exists: !!cb,
        checked: cb?.checked ?? null,
        startBtnRect: sr ? { x: Math.round(sr.x), y: Math.round(sr.y), w: Math.round(sr.width), h: Math.round(sr.height), inViewport: sr.bottom <= window.innerHeight && sr.right <= window.innerWidth } : null,
      };
    });
    results.expansionsCheckboxDefault = expState.checked;
    results.expansionsUsed = expState.checked;
    console.log('[LOBBY] Expansions & StartBtn:', JSON.stringify(expState));

    await host.page.screenshot({ path: join(SHOTS, '01-lobby-host-6p.png'), fullPage: false });
    await clients[1].page.screenshot({ path: join(SHOTS, '02-lobby-guest-bruno.png'), fullPage: false });

    // Start game via real UI button (scroll into view first if below fold)
    const startBtn = host.page.locator('button[data-cmd="start"]');
    await startBtn.scrollIntoViewIfNeeded();
    await startBtn.click();

    // Wait for all 6 clients to reach game state & stabilize online=6 and #world loaded
    await waitFor(() => clients.every(c => c.state.status === 'game' && c.state.online?.length === 6 && c.state.table?.length > 0), 30000, 150, 'all 6 in game');
    console.log('[GAME] All 6 clients received game state. Waiting for WebGL cold-start to settle...');
    await waitFor(async () => {
      const ready = await Promise.all(clients.map(c => c.page.evaluate(() => !!document.querySelector('#world canvas') && !!document.querySelector('#turnBox'))));
      return ready.every(Boolean);
    }, 30000, 200, 'all 6 canvases mounted');
    // Allow initial cold-start texture/GLB decode to settle before timing sync
    await delay(5000);
    await waitFor(() => clients.every(c => c.state.online?.length === 6), 15000, 150, 'all 6 still online post-coldstart');

    await host.page.screenshot({ path: join(SHOTS, '03-r1-acao-clara-inicio.png') });
    await clients[1].page.screenshot({ path: join(SHOTS, '04-r1-acao-bruno-aguardando.png') });

    // Check DEF-C04 immediately on non-turn client (Bruno while Clara is active)
    results.defC04Check = await (async () => {
      const out = [];
      for (const c of clients) {
        const info = await c.page.evaluate(() => {
          const btn = document.querySelector('#turnBox button[data-cmd="next"]');
          const guide = document.querySelector('#tray .guide')?.textContent || '';
          const turnBoxSmall = document.querySelector('#turnBox > small')?.textContent || '';
          return {
            btnText: btn?.textContent?.trim() || null,
            btnDisabled: btn?.disabled ?? null,
            btnClass: btn?.className || null,
            guide: guide.slice(0, 120),
            turnBoxSmall,
          };
        });
        out.push({ seat: c.seat, name: c.name, isTurn: c.state.turn === c.seat, ...info });
      }
      return out;
    })();
    console.log('[DEF-C04]', JSON.stringify(results.defC04Check.map(x => ({ name: x.name, isTurn: x.isTurn, disabled: x.btnDisabled, text: x.btnText }))));

    // Helper: check public sync & private data leak across all 6 clients
    async function auditSyncAndPrivacy(label, triggerRev = null) {
      const t0 = Date.now();
      const targetRev = triggerRev ?? Math.max(...clients.map(c => c.state.revision || 0));
      let synced = false;
      try {
        await waitFor(() => clients.every(c => (c.state.revision || 0) >= targetRev), 10000, 40, `sync rev ${targetRev}`);
        synced = true;
      } catch {}
      const syncLatencyMs = Date.now() - t0;

      const revs = clients.map(c => c.state.revision);
      const phases = clients.map(c => c.state.phase);
      const rounds = clients.map(c => c.state.round);
      const turns = clients.map(c => c.state.turn);
      const tracks = clients.map(c => JSON.stringify(c.state.track));
      const monsterCounts = clients.map(c => (c.state.table || []).filter(t => t.monster && t.spot).length);
      const tokenCounts = clients.map(c => (c.state.tokens || []).length);
      const codexNames = clients.map(c => (c.state.table || []).filter(t => t.zone === 'Códice').map(t => t.name + ':' + t.side).sort().join(','));
      const logLens = clients.map(c => (c.state.log || []).length);

      const allSame = (arr) => arr.every(v => v === arr[0]);
      const publicMatch = allSame(revs) && allSame(phases) && allSame(rounds) && allSame(turns) &&
        allSame(tracks) && allSame(monsterCounts) && allSame(tokenCounts) && allSame(codexNames) && allSame(logLens);

      // Privacy audit: hand cards (owner != null && owner !== seat), private question options/nonce, private story steps
      const leaks = [];
      for (const c of clients) {
        const foreignCards = (c.state.table || []).filter(t => t.owner != null && t.owner !== c.seat);
        if (foreignCards.length) leaks.push({ seat: c.seat, type: 'foreignTableCard', count: foreignCards.length, owners: foreignCards.map(x => x.owner) });
        const q = c.state.question;
        if (q && q.seat !== c.seat) {
          const isPublicPick = q.type === 'pick' && !q.personal && c.seat === 0;
          if (!isPublicPick && (q.nonce || q.options || q.damage != null || q.horror != null || q.title)) {
            leaks.push({ seat: c.seat, type: 'questionLeak', qKeys: Object.keys(q) });
          }
        }
        const st = c.state.story;
        if (st && st.i !== c.seat && (st.op || st.options || st.steps || st.explanation || st.title)) {
          leaks.push({ seat: c.seat, type: 'storyLeak', stKeys: Object.keys(st) });
        }
        // DOM check for foreign hand card IDs (if any player has owned cards)
        for (const other of clients) {
          if (other.seat === c.seat) continue;
          const otherHandIds = (other.state.table || []).filter(t => t.owner === other.seat && t.zone === 'Mão' && !t.encounter).map(t => t.id);
          if (otherHandIds.length) {
            const leakedInDom = await c.page.evaluate((ids) => ids.filter(id => !!document.querySelector(`[data-card="${id}"]`)), otherHandIds);
            if (leakedInDom.length) leaks.push({ seat: c.seat, type: 'domHandLeak', fromSeat: other.seat, count: leakedInDom.length });
          }
        }
      }

      // Check DOM header round/phase consistency across all 6
      const domRounds = await Promise.all(clients.map(c => c.page.evaluate(() => document.querySelector('#top .round')?.textContent?.replace(/\s+/g, ' ').trim() || '')));

      const rec = {
        label,
        rev: targetRev,
        round: host.state.round,
        phase: host.state.phase,
        turn: host.state.turn,
        synced,
        syncLatencyMs,
        publicMatch,
        diffs: publicMatch ? null : { revs, phases, rounds, turns, tracks, monsterCounts, tokenCounts, codexNames, logLens },
        domRoundsSample: domRounds,
        leaks,
        online: host.state.online,
      };
      results.syncChecks.push(rec);
      results.privacyChecks.push({ label, round: rec.round, phase: rec.phase, leakCount: leaks.length, leaks });
      if (!publicMatch || leaks.length || !synced) {
        console.log(`[SYNC/PRIV WARN] ${label}: synced=${synced} publicMatch=${publicMatch} leaks=${leaks.length} lat=${syncLatencyMs}ms`);
      }
      return rec;
    }

    // Helper: click button safely (NO force:true!) and wait for revision advance
    async function clickAndWaitRev(client, selector, label = 'click', allowConfirm = false, waitMs = 8000) {
      const prevRev = client.state.revision || 0;
      if (allowConfirm) client._allowConfirm = true;
      const loc = client.page.locator(selector).first();
      await loc.waitFor({ state: 'visible', timeout: 8000 });
      await loc.click();
      await waitFor(() => (client.state.revision || 0) > prevRev || client.state.question || client.state.test || client.state.story?.op, waitMs, 50, `${label} rev>${prevRev}`);
      await delay(120);
      return client.state.revision;
    }

    // Helper: close modal if open (wait for .cenaMapa/.cenaCheia lock to clear naturally, recording lock duration!)
    async function waitStageUnlock(client, label = 'stage') {
      const t0 = Date.now();
      const locked = await client.page.evaluate(() => document.body.classList.contains('cenaMapa') || document.body.classList.contains('cenaCheia')).catch(() => false);
      if (!locked) return 0;
      await waitFor(() => client.page.evaluate(() => !document.body.classList.contains('cenaMapa') && !document.body.classList.contains('cenaCheia')), 45000, 150, `unlock ${label}`).catch(() => {});
      const dur = Date.now() - t0;
      results.stageLocks = results.stageLocks || [];
      results.stageLocks.push({ label, seat: client.seat, round: client.state.round, phase: client.state.phase, durationMs: dur });
      if (dur > 3000) console.log(`[STAGE-LOCK] ${label} seat=${client.seat} blocked UI for ${dur}ms`);
      return dur;
    }

    async function closeModalIfOpen(client) {
      await waitStageUnlock(client, 'closeModal');
      const isOpen = await client.page.evaluate(() => document.getElementById('modal')?.open);
      if (isOpen) {
        const closeBtn = client.page.locator('#modal button[data-cmd="close"]').first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click().catch(async () => {
            await waitStageUnlock(client, 'closeModal-retry');
            await client.page.keyboard.press('Escape');
          });
        } else await client.page.keyboard.press('Escape');
        await delay(100);
      }
    }

    // Helper: wait for a client to sync to current host revision
    async function syncAll(ms = 6000) {
      const maxRev = Math.max(...clients.map(c => c.state.revision || 0));
      await waitFor(() => clients.every(c => (c.state.revision || 0) >= maxRev), ms, 40, `syncAll ${maxRev}`).catch(() => {});
    }

    // Helper: resolve any pending question, test, bonusAction, or story on whichever client owns it
    let reconnectDoneDecision = false;
    let reconnectDoneWaiting = false;
    let modalReopenDone = false;
    let stepGuard = 0;

    // Also check stage unlock before opening actions modal in r1
    // Helper: click safely inside resolvePendingInterrupts
    async function resolvePendingInterrupts(contextLabel) {
      while (host.state.status === 'game' && stepGuard < 2000) {
        if (!host.state.question && !host.state.test && !host.state.bonusAction && !host.state.story) break;
        await syncAll(4000);
        const st = host.state;
        if (st.question) {
          stepGuard++;
          const qSeat = st.question.seat;
          const owner = clients[qSeat];
          const waitingClient = clients[(qSeat + 1) % 6];

          // Reconnect test (a): reload responsible player during active decision!
          if (!reconnectDoneDecision && owner.state.question?.nonce) {
            const beforeRev = owner.state.revision;
            const qTitleBefore = owner.state.question?.title || owner.state.question?.type;
            const qTypeBefore = owner.state.question?.type;
            const qNonceBefore = owner.state.question?.nonce;
            const beforeStats = JSON.stringify(owner.state.players.map(p => p.stats));
            console.log(`[RECONNECT-A] Reloading active decision owner ${owner.name} (seat ${qSeat}) during ${qTitleBefore} rev=${beforeRev}`);
            await owner.page.reload({ waitUntil: 'domcontentloaded' });
            await waitFor(() => owner.state.status === 'game' && owner.state.question?.nonce && owner.state.online?.length === 6, 20000, 150, 'owner reconnect with active question');
            await delay(1200);
            const afterStats = JSON.stringify(owner.state.players.map(p => p.stats));
            const stillSameQuestion = owner.state.question?.nonce === qNonceBefore && owner.state.question?.type === qTypeBefore;
            const autoOpened = await owner.page.evaluate(() => {
              const m = document.getElementById('modal');
              return !!(m?.open && m.dataset.nonce);
            });
            if (!autoOpened) {
              await owner.page.locator('button[data-cmd="open"][data-v="decision"]').first().click();
              await delay(300);
            }
            await owner.page.screenshot({ path: join(SHOTS, '08-reconnect-active-decision.png') });
            results.reconnectTests.push({
              kind: 'active_decision_owner',
              seat: qSeat,
              name: owner.name,
              round: owner.state.round,
              phase: owner.state.phase,
              questionType: owner.state.question?.type,
              questionTitle: owner.state.question?.title,
              beforeRev,
              afterRev: owner.state.revision,
              sameNonce: owner.state.question?.nonce === qNonceBefore,
              decisionAutoReopened: autoOpened,
              statsUnchangedBeforeAnswer: beforeStats === afterStats,
              decisionStillAccessible: stillSameQuestion,
            });
            reconnectDoneDecision = true;
          }

          // Reconnect test (b): reload a waiting player while another holds decision!
          if (!reconnectDoneWaiting && reconnectDoneDecision) {
            const beforeRev = waitingClient.state.revision;
            console.log(`[RECONNECT-B] Reloading waiting player ${waitingClient.name} (seat ${waitingClient.seat}) while ${owner.name} holds decision`);
            await waitingClient.page.reload({ waitUntil: 'domcontentloaded' });
            await waitFor(() => waitingClient.state.status === 'game' && waitingClient.state.online?.length === 6, 20000, 150, 'waiting player reconnect');
            await delay(1000);
            const waitText = await waitingClient.page.locator('#last').textContent().catch(() => '');
            await waitingClient.page.screenshot({ path: join(SHOTS, '09-reconnect-waiting-player.png') });
            results.reconnectTests.push({
              kind: 'waiting_player_during_decision',
              seat: waitingClient.seat,
              name: waitingClient.name,
              ownerName: owner.name,
              round: waitingClient.state.round,
              phase: waitingClient.state.phase,
              beforeRev,
              afterRev: waitingClient.state.revision,
              ownerQuestionIntact: !!owner.state.question?.nonce,
              waitingIndicatorText: waitText.trim(),
            });
            reconnectDoneWaiting = true;
          }

          // Ensure decision modal open on owner
          const isDecOpen = await owner.page.evaluate(() => {
            const m = document.getElementById('modal');
            return !!(m?.open && m.dataset.nonce);
          });
          if (!isDecOpen) {
            await closeModalIfOpen(owner);
            await owner.page.locator('#last button[data-cmd="open"][data-v="decision"], button[data-cmd="open"][data-v="decision"]').first().click();
            await delay(200);
          }
          // Check privacy during decision
          const waitBtnText = await waitingClient.page.locator('#last').textContent().catch(() => '');
          if (!waitBtnText.includes('Aguardando')) {
            console.log(`[UX NOTE] Waiting client ${waitingClient.name} #last text during decision: "${waitBtnText.trim()}"`);
          }
          await auditSyncAndPrivacy(`${contextLabel}-decision-${owner.state.question?.type}`, owner.state.revision);

          const prevRev = owner.state.revision;
          const q = owner.state.question;
          if (!q) continue;
          if (q.type === 'harm' || (!q.options && q.damage != null)) {
            const allocBtn = owner.page.locator('#modal button[data-cmd="allocate"][data-v=""]').first();
            await allocBtn.click();
          } else if (q.type === 'pick' && q.options?.length) {
            // Choose last safe option or first option
            const pickBtn = owner.page.locator('#modal button[data-cmd="pick"][data-v="0"]').first();
            await pickBtn.click();
          } else if (q.type === 'shield' || q.type === 'lure' || q.type === 'courage') {
            await owner.page.locator('#modal button[data-cmd="shield"][data-v="no"]').first().click();
          } else if (q.type === 'holdDarkness') {
            await owner.page.locator('#modal button[data-cmd="holdDarkness"][data-v="no"]').first().click();
          } else {
            // fallback click any primary button in modal
            const anyBtn = owner.page.locator('#modal button[data-cmd]:not([data-cmd="close"])').first();
            await anyBtn.click();
          }
          await waitFor(() => owner.state.revision > prevRev, 8000, 60, `answer decision ${q.type}`);
          await delay(150);
          // Verify applied once (no duplicate rev jump / no stuck same nonce)
          continue;
        }

        if (st.test) {
          stepGuard++;
          const tSeat = st.test.i;
          const owner = clients[tSeat];
          const prevRev = owner.state.revision;
          const testOpen = await owner.page.evaluate(() => {
            const m = document.getElementById('modal');
            return !!(m?.open && m.querySelector('button[data-cmd="resolve"]'));
          });
          if (!testOpen) {
            await closeModalIfOpen(owner);
            await owner.page.locator('button[data-cmd="open"][data-v="actions"]').first().click();
            await delay(200);
          }
          const resolveBtn = owner.page.locator('#modal button[data-cmd="resolve"][data-v=""]').first();
          if (await resolveBtn.isVisible().catch(() => false)) {
            await resolveBtn.click();
          } else {
            await owner.page.locator('#modal button[data-cmd="resolve"][data-v="manual"]').first().click();
          }
          await waitFor(() => owner.state.revision > prevRev, 8000, 60, 'resolve test');
          await delay(150);
          continue;
        }

        if (st.bonusAction) {
          stepGuard++;
          const bSeat = st.bonusAction.seat;
          const owner = clients[bSeat];
          const prevRev = owner.state.revision;
          await owner.page.locator('button[data-cmd="passBonus"]').first().click();
          await waitFor(() => owner.state.revision > prevRev, 8000, 60, 'passBonus');
          await delay(150);
          continue;
        }

        if (st.story) {
          stepGuard++;
          const sSeat = st.story.i;
          const owner = clients[sSeat];
          const s = owner.state.story;
          if (!s?.op) break;

          // Ensure we also capture solid modal (wait 600ms past fade-in) on r1 encounter reopen
          if (!modalReopenDone && !s.headline && st.phase === 2) {
            const alreadyStoryOpen = await owner.page.evaluate(() => {
              const m = document.getElementById('modal');
              return !!(m?.open && m.querySelector('.storyReader'));
            });
            if (!alreadyStoryOpen) {
              await closeModalIfOpen(owner);
              await owner.page.locator('button[data-cmd="open"][data-v="story"], button[data-cmd="encounter"]').first().click();
            }
            await delay(650);
            const openTitle = await owner.page.locator('#modal .dialoghead h2').textContent().catch(() => '');
            await owner.page.screenshot({ path: join(SHOTS, '06-r1-encontro-aberto.png') });
            // Check privacy of encounter modal on another client
            const other = clients[(sSeat + 1) % 6];
            await other.page.screenshot({ path: join(SHOTS, '07-r1-encontro-outro-cliente.png') });
            const privEnc = await auditSyncAndPrivacy('r1-encounter-private-check', owner.state.revision);
            // Close modal with real Fechar button
            await owner.page.locator('#modal button[data-cmd="close"]').first().click();
            await delay(250);
            const reopenBtn = owner.page.locator('#turnBox button[data-cmd="encounter"], #tray button[data-cmd="open"][data-v="story"]');
            const reopenVisible = await reopenBtn.first().isVisible().catch(() => false);
            const reopenText = reopenVisible ? await reopenBtn.first().textContent() : null;
            if (reopenVisible) await reopenBtn.first().click();
            await delay(250);
            const reopenedTitle = await owner.page.locator('#modal .dialoghead h2').textContent().catch(() => '');
            results.modalReopenTest = {
              round: st.round,
              phase: st.phase,
              seat: sSeat,
              name: owner.name,
              openTitle: openTitle?.trim(),
              reopenBtnVisible: reopenVisible,
              reopenBtnText: reopenText?.trim(),
              reopenedTitle: reopenedTitle?.trim(),
              success: reopenVisible && openTitle === reopenedTitle,
              privacyLeaks: privEnc.leaks.length,
            };
            console.log('[MODAL-REOPEN]', JSON.stringify(results.modalReopenTest));
            modalReopenDone = true;
          }

          // Ensure story modal open
          const storyOpen = await owner.page.evaluate(() => document.getElementById('modal')?.open && !!document.querySelector('#modal .storyReader'));
          await waitStageUnlock(owner, `story-${contextLabel}`);
          if (!storyOpen) {
            await closeModalIfOpen(owner);
            await owner.page.locator('button[data-cmd="open"][data-v="story"], button[data-cmd="encounter"]').first().click();
            await delay(250);
          }

          const prevRev = owner.state.revision;
          if (s.op === 'shop') {
            await owner.page.locator('#modal button[data-cmd="storyChoice"][data-v="skip"]').first().click();
          } else if (s.op === 'spellShop') {
            await owner.page.locator('#modal button[data-cmd="storyChoice"][data-v="skip"]').first().click();
          } else if (s.options?.length) {
            // Prefer 'test' or first option or 'skip'
            const testOpt = owner.page.locator('#modal button[data-cmd="storyChoice"][data-v="test"]');
            const nextOpt = owner.page.locator('#modal button[data-cmd="storyChoice"]').first();
            if (await testOpt.isVisible().catch(() => false)) {
              await testOpt.click();
              await delay(250);
              // If plan modal opens, click Rolar/throw!
              const throwBtn = owner.page.locator('#modal button[data-cmd="throw"]').first();
              if (await throwBtn.isVisible().catch(() => false)) await throwBtn.click();
            } else {
              await nextOpt.click();
            }
          } else {
            await owner.page.locator('#modal button[data-cmd="storyManual"]').first().click();
          }
          await waitFor(() => owner.state.revision > prevRev || owner.state.test || owner.state.question, 8000, 60, 'story step');
          await delay(150);
          continue;
        }

        break;
      }
    }

    // Play the full match round by round until Vitória or Derrota!
    const MAX_ROUNDS = 25;
    let round1TurnTestsDone = false;
    let round1ActionModalDone = false;
    let round1SkipTextChecked = false;

    while (host.state.status === 'game' && host.state.round <= MAX_ROUNDS) {
      await syncAll(5000);
      await resolvePendingInterrupts(`r${host.state.round}-p${host.state.phase}`);
      if (host.state.status !== 'game') break;

      const r = host.state.round;
      const ph = host.state.phase;
      const turnSeat = host.state.turn;
      const active = clients[turnSeat];
      const p = active.state.players[turnSeat];

      if (ph === 0) {
        // Test turn-passing mechanics ONCE in Round 1 on turn 0 (Clara -> Bruno -> back)
        if (r === 1 && !round1TurnTestsDone && turnSeat === 0) {
          console.log('[TURN-MECH] Testing Request Turn (Refuse + Accept) and Yield Turn in Round 1...');
          const bruno = clients[1];
          // 1) Bruno requests turn
          let prev = bruno.state.revision;
          await bruno.page.locator('#turnBox button[data-cmd="requestTurn"]').click();
          await waitFor(() => host.state.turnRequest?.from === 1, 6000, 50, 'turnRequest from Bruno');
          await syncAll(5000);
          const claraReqBox = await host.page.locator('#turnBox .turnReqBox').textContent().catch(() => '');
          await host.page.screenshot({ path: join(SHOTS, '05-r1-pedido-de-vez.png') });
          // Clara refuses
          await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="no"]').click();
          await waitFor(() => !host.state.turnRequest && host.state.turn === 0, 6000, 50, 'refuse turnRequest');
          const refusedTurn = host.state.turn;

          // 2) Bruno requests turn again, Clara accepts
          await bruno.page.locator('#turnBox button[data-cmd="requestTurn"]').click();
          await waitFor(() => host.state.turnRequest?.from === 1, 6000, 50, 'turnRequest 2');
          await host.page.locator('#turnBox button[data-cmd="answerTurnRequest"][data-v="yes"]').click();
          await waitFor(() => host.state.turn === 1 && !host.state.turnRequest, 6000, 50, 'accept turnRequest');
          const acceptedTurn = host.state.turn;

          // 3) Bruno yields turn back to Clara via yieldTurn modal
          const yieldBtn = bruno.page.locator('#turnBox button[data-cmd="yieldTurn"]');
          await yieldBtn.click();
          await delay(200);
          const yieldModalOpen = await bruno.page.evaluate(() => document.getElementById('modal')?.open);
          if (yieldModalOpen) {
            await bruno.page.locator('#modal button[data-cmd="yieldTurn"][data-v="0"]').click();
          }
          await waitFor(() => host.state.turn === 0, 6000, 50, 'yield back to Clara');
          results.turnMechanics = {
            requestBoxText: claraReqBox.trim(),
            refuseKeptTurn: refusedTurn === 0,
            acceptTransferredTurn: acceptedTurn === 1,
            yieldModalOpened: yieldModalOpen,
            yieldReturnedTurnTo: host.state.turn,
          };
          console.log('[TURN-MECH]', JSON.stringify(results.turnMechanics));
          await auditSyncAndPrivacy('r1-after-turn-mechanics', host.state.revision);
          round1TurnTestsDone = true;
          continue;
        }

        // Check Códice for Carta 3 (early) or Carta 5 (future) progression via real UI
        if (r >= 1 && (host.state.track?.Perdição >= 3)) {
          const hasC3 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '3' && c.side === 'front');
          const hasC5 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '5' && c.side === 'front');
          if ((hasC3 && host.state.track.Perdição >= 3) || (hasC5 && host.state.track.Perdição >= 7)) {
            await closeModalIfOpen(active);
            await active.page.locator('#top button[data-cmd="open"][data-v="codex"]').click();
            await delay(250);
            const earlyBtn = active.page.locator('#modal button[data-cmd="chapter"][data-v="early"]');
            const futureBtn = active.page.locator('#modal button[data-cmd="chapter"][data-v="future"]');
            if (await earlyBtn.isVisible().catch(() => false)) {
              const prevRev = active.state.revision;
              await earlyBtn.click();
              await waitFor(() => active.state.revision > prevRev, 6000, 50, 'codex #3 early').catch(() => {});
              console.log(`[CODEX] Triggered Carta #3 (early) at Round ${r}, Doom=${active.state.track?.Perdição}`);
              await active.page.screenshot({ path: join(SHOTS, '11b-codice-carta3.png') });
            } else if (await futureBtn.isVisible().catch(() => false)) {
              const prevRev = active.state.revision;
              await futureBtn.click();
              await waitFor(() => active.state.revision > prevRev, 6000, 50, 'codex #5 future').catch(() => {});
              console.log(`[CODEX] Triggered Carta #5 (future) at Round ${r}, Doom=${active.state.track?.Perdição}`);
              await active.page.screenshot({ path: join(SHOTS, '11c-codice-carta5-futuro.png') });
            }
            await closeModalIfOpen(active);
          }
        }

        // Perform real actions for the active player (up to actionLimit)
        const limit = active.state.actionLimit || 2;
        if (!p.defeated) {
          let acted = 0;
          while (active.state.status === 'game' && active.state.phase === 0 && active.state.turn === turnSeat && (active.state.players[turnSeat].used.length < limit) && acted < 3) {
            acted++;
            await resolvePendingInterrupts(`r${r}-p0-s${turnSeat}`);
            if (active.state.turn !== turnSeat || active.state.phase !== 0 || active.state.status !== 'game') break;

            const hereMonsters = (active.state.table || []).filter(c => c.monster && c.spot === active.state.players[turnSeat].spot);
            const doomHere = (active.state.tokens || []).filter(t => t.type === 'Perdição' && t.spot === active.state.players[turnSeat].spot).length;
            const prevRev = active.state.revision;
            let actionUsed = 'Coletar recursos';

            if (hereMonsters.length && !active.state.restrictions?.Atacar?.length && r === 1) {
              actionUsed = 'Atacar';
              await active.page.locator('#actionBar button[data-cmd="quickAction"][data-v="Atacar"]').click();
              await delay(200);
              const throwBtn = active.page.locator('#modal button[data-cmd="throw"]').first();
              if (await throwBtn.isVisible().catch(() => false)) await throwBtn.click();
              else if (await active.page.locator('#actionBar #floatTarget').isVisible().catch(() => false)) {
                await active.page.locator('#actionBar .actionPopover button[data-cmd="quickAction"][data-v="Atacar"]').click();
                await delay(200);
                if (await active.page.locator('#modal button[data-cmd="throw"]').isVisible().catch(() => false)) await active.page.locator('#modal button[data-cmd="throw"]').click();
              }
            } else if (doomHere > 0 && !active.state.restrictions?.Defender?.length && r === 1 && turnSeat === 0) {
              actionUsed = 'Defender';
              await active.page.locator('#actionBar button[data-cmd="quickAction"][data-v="Defender"]').click();
              await delay(200);
              const throwBtn = active.page.locator('#modal button[data-cmd="throw"]').first();
              if (await throwBtn.isVisible().catch(() => false)) await throwBtn.click();
            } else if (active.state.players[turnSeat].stats.Pistas > 0 && !active.state.restrictions?.Analisar?.length && r === 1) {
              actionUsed = 'Analisar';
              await active.page.locator('#actionBar button[data-cmd="quickAction"][data-v="Analisar"]').click();
              await delay(200);
              const throwBtn = active.page.locator('#modal button[data-cmd="throw"]').first();
              if (await throwBtn.isVisible().catch(() => false)) await throwBtn.click();
            } else if (!active.state.restrictions?.['Coletar recursos']?.length) {
              actionUsed = 'Coletar recursos';
              await active.page.locator('#actionBar button[data-cmd="quickAction"][data-v="Coletar recursos"]').click();
            } else if (!active.state.restrictions?.Concentrar?.length && active.state.focusLimit > 0) {
              actionUsed = 'Concentrar';
              await active.page.locator('#side button[data-cmd="skillFocus"][data-v="Conhecimento|1"]').click();
            } else {
              break;
            }
            await waitFor(() => active.state.revision > prevRev || active.state.test || active.state.question, 6000, 50, `action ${actionUsed}`).catch(() => {});
            await resolvePendingInterrupts(`r${r}-p0-s${turnSeat}-after-${actionUsed}`);
            if (r === 1 && !round1ActionModalDone && turnSeat === 0) {
              // Brief check: open Actions modal via count button, verify, close
              await active.page.locator('#actionBar button.actionCount').click().catch(() => {});
              await delay(500);
              await active.page.screenshot({ path: join(SHOTS, '04b-r1-modal-acoes-clara.png') });
              await closeModalIfOpen(active);
              round1ActionModalDone = true;
            }
          }
        }

        // End turn for active player
        await resolvePendingInterrupts(`r${r}-p0-s${turnSeat}-end`);
        if (active.state.status === 'game' && active.state.phase === 0 && active.state.turn === turnSeat) {
          const prevRev = active.state.revision;
          await closeModalIfOpen(active);
          await active.page.locator('#turnBox button[data-cmd="next"]').click();
          await waitFor(() => active.state.revision > prevRev, 6000, 50, `end action turn s${turnSeat}`);
          results.timeline.push({ round: r, phase: 'Ação', seat: turnSeat, name: active.name, used: active.state.players[turnSeat]?.used || [], rev: active.state.revision });
          if (turnSeat === 5) {
            await auditSyncAndPrivacy(`r${r}-end-acao`, active.state.revision);
            console.log(`[R${r}-ACAO] complete rev=${active.state.revision} doom=${host.state.track?.Perdição} clues=${host.state.track?.Pistas}`);
          }
        }
      } else if (ph === 1) {
        // Monster phase
        if (active.state.monsterRound !== r) {
          await closeModalIfOpen(active);
          await waitStageUnlock(active, `before-next-r${r}-p${ph}-s${turnSeat}`);
          const prevRev = active.state.revision;
          await active.page.locator('#turnBox button[data-cmd="next"]').click();
          await delay(300);
          const mBtn = active.page.locator('#modal button[data-cmd="monsters"]');
          if (await mBtn.isVisible().catch(() => false)) {
            await mBtn.click();
            await waitFor(() => active.state.revision > prevRev || active.state.question, 8000, 60, 'resolve monsters');
          }
          await resolvePendingInterrupts(`r${r}-p1-monsters`);
          if (r === 1) {
            await host.page.screenshot({ path: join(SHOTS, '10-r1-fase-monstros.png') });
          }
          await auditSyncAndPrivacy(`r${r}-monstros`, host.state.revision);
        }
        // Advance from monsters to encounters
        if (active.state.status === 'game' && active.state.phase === 1) {
          await closeModalIfOpen(active);
          await waitStageUnlock(active, `before-next-r${r}-p${ph}-s${turnSeat}`);
          const prevRev = active.state.revision;
          await active.page.locator('#turnBox button[data-cmd="next"]').click();
          await waitFor(() => active.state.revision > prevRev, 8000, 60, 'next from monsters');
          results.timeline.push({ round: r, phase: 'Monstros', report: host.state.monsterReport || '', rev: host.state.revision });
        }
      } else if (ph === 2) {
        // Encounter phase
        if (!p.defeated && !p.encounter && !active.state.blocked) {
          await closeModalIfOpen(active);
          const prevRev = active.state.revision;
          const encBtn = active.page.locator('#turnBox button[data-cmd="encounter"]');
          if (await encBtn.isVisible().catch(() => false)) {
            await encBtn.click();
            await waitFor(() => active.state.revision > prevRev || active.state.story?.op || active.state.question, 8000, 60, `draw encounter s${turnSeat}`);
            await delay(250);
            // If guidedEvent available on encounter card, click resolve encounter
            await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}`);
            // Check if there is still an open encounter card (non-automated or post-skip)
            const myEncCard = (active.state.table || []).find(c => c.encounter && c.owner === turnSeat);
            if (myEncCard) {
              // Check turn.js prompt text right after encounter/skip!
              if (!round1SkipTextChecked && r === 1) {
                const guideTxt = await active.page.locator('#tray .guide').textContent().catch(() => '');
                results.turnJsSkipCheck = { seat: turnSeat, name: active.name, pEncounter: active.state.players[turnSeat].encounter, guideText: guideTxt.trim(), hasActiveEncCard: true };
                round1SkipTextChecked = true;
              }
              await active.page.locator('#turnBox button[data-cmd="encounter"]').click().catch(() => {});
              await delay(250);
              const guidedBtn = active.page.locator('#modal button[data-cmd="story"]').first();
              if (await guidedBtn.isVisible().catch(() => false)) {
                await guidedBtn.click();
                await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}-guided`);
              } else {
                const finishBtn = active.page.locator('#modal button[data-cmd="use"][data-v="discard"]').first();
                if (await finishBtn.isVisible().catch(() => false)) await finishBtn.click();
              }
              await closeModalIfOpen(active);
            } else if (!round1SkipTextChecked && r === 1 && active.state.players[turnSeat].encounter) {
              const guideTxt = await active.page.locator('#tray .guide').textContent().catch(() => '');
              results.turnJsSkipCheck = { seat: turnSeat, name: active.name, pEncounter: active.state.players[turnSeat].encounter, guideText: guideTxt.trim(), hasActiveEncCard: false };
              console.log('[TURN-JS-SKIP]', JSON.stringify(results.turnJsSkipCheck));
              round1SkipTextChecked = true;
            }
          }
        }
        await resolvePendingInterrupts(`r${r}-p2-s${turnSeat}-end`);
        if (active.state.status === 'game' && active.state.phase === 2 && active.state.turn === turnSeat) {
          await closeModalIfOpen(active);
          await waitStageUnlock(active, `before-next-r${r}-p${ph}-s${turnSeat}`);
          const prevRev = active.state.revision;
          await active.page.locator('#turnBox button[data-cmd="next"]').click();
          await waitFor(() => active.state.revision > prevRev, 8000, 60, `end encounter turn s${turnSeat}`);
          results.timeline.push({ round: r, phase: 'Encontros', seat: turnSeat, name: active.name, encounter: p.encounter, blocked: !!active.state.blocked, rev: active.state.revision });
          if (turnSeat === 5) {
            await auditSyncAndPrivacy(`r${r}-encontros`, host.state.revision);
            console.log(`[R${r}-ENCONTROS] complete rev=${host.state.revision} doom=${host.state.track?.Perdição}`);
          }
        }
      } else if (ph === 3) {
        // Mythos phase: draw 2 tokens per player (handle replacement if defeated!)
        if (active.state.players.some(q => q.defeated)) {
          for (let j = 0; j < 6; j++) {
            if (!host.state.players[j].defeated) continue;
            await host.page.locator(`#top .players button[data-v="${j}"]`).click().catch(() => {});
            await delay(200);
            const succBtn = host.page.locator('#modal button[data-cmd="successor"]').first();
            if (await succBtn.isVisible().catch(() => false)) {
              const safeHero = await host.page.evaluate((bad) => {
                const sel = document.getElementById('replace');
                if (!sel) return null;
                const opt = [...sel.options].find(o => !bad.includes(o.value));
                return opt?.value || null;
              }, FORBIDDEN);
              if (safeHero) await host.page.locator('#replace').selectOption(safeHero);
              const prevRev = host.state.revision;
              await succBtn.click();
              await waitFor(() => host.state.revision > prevRev, 8000, 60, 'replace defeated investigator');
            }
            await closeModalIfOpen(host);
          }
        }
        while (active.state.status === 'game' && active.state.phase === 3 && active.state.turn === turnSeat && (active.state.players[turnSeat].myth || 0) < 2) {
          await resolvePendingInterrupts(`r${r}-p3-s${turnSeat}`);
          if (active.state.status !== 'game') break;
          await closeModalIfOpen(active);
          await waitStageUnlock(active, `before-myth-open-r${r}-s${turnSeat}`);
          await active.page.locator('#top button[data-cmd="open"][data-v="myth"]').click();
          await delay(200);
          const prevRev = active.state.revision;
          await active.page.locator('#modal button[data-cmd="myth"]').click();
          await waitFor(() => active.state.revision > prevRev || active.state.question || active.state.story?.op, 8000, 60, `mythos token s${turnSeat}`);
          await delay(150);
          if (r === 1 && turnSeat === 0 && (active.state.players[turnSeat].myth || 0) === 1) {
            await waitStageUnlock(active, 'r1-mito-shot');
            await active.page.screenshot({ path: join(SHOTS, '11-r1-fase-mito.png') });
          }
          await closeModalIfOpen(active);
          await resolvePendingInterrupts(`r${r}-p3-s${turnSeat}-after-myth`);
          if (active.state.status !== 'game') break;
        }
        // Check Códice for Carta 3 (early) / Carta 5 (future) right after Mythos too
        if (host.state.status === 'game' && (host.state.track?.Perdição >= 3)) {
          const hasC3 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '3' && c.side === 'front');
          const hasC5 = (host.state.table || []).some(c => c.zone === 'Códice' && c.name === '5' && c.side === 'front');
          if ((hasC3 && host.state.track.Perdição >= 3) || (hasC5 && host.state.track.Perdição >= 7)) {
            await closeModalIfOpen(active);
            await active.page.locator('#top button[data-cmd="open"][data-v="codex"]').click();
            await delay(300);
            const earlyBtn = active.page.locator('#modal button[data-cmd="chapter"][data-v="early"]');
            const futureBtn = active.page.locator('#modal button[data-cmd="chapter"][data-v="future"]');
            if (await earlyBtn.isVisible().catch(() => false)) {
              const prevRev = active.state.revision;
              await earlyBtn.click();
              await waitFor(() => active.state.revision > prevRev, 6000, 50, 'codex #3 early mito').catch(() => {});
              console.log(`[CODEX] Triggered Carta #3 (early) in Mythos R${r}, Doom=${active.state.track?.Perdição}`);
            } else if (await futureBtn.isVisible().catch(() => false)) {
              const prevRev = active.state.revision;
              await futureBtn.click();
              await waitFor(() => active.state.revision > prevRev, 6000, 50, 'codex #5 future mito').catch(() => {});
              console.log(`[CODEX] Triggered Carta #5 (future) in Mythos R${r}, Doom=${active.state.track?.Perdição}`);
            }
            await closeModalIfOpen(active);
          }
        }
        if (host.state.status === 'game' && host.state.phase === 3 && host.state.turn === turnSeat) {
          // If any player defeated at end of mythos phase, replace before ending last player's mythos turn
          if (active.state.players.some(q => q.defeated) && active.state.done.length === 5) {
            for (let j = 0; j < 6; j++) {
              if (!host.state.players[j].defeated) continue;
              await host.page.locator(`#top .players button[data-v="${j}"]`).click().catch(() => {});
              await delay(200);
              const succBtn = host.page.locator('#modal button[data-cmd="successor"]').first();
              if (await succBtn.isVisible().catch(() => false)) {
                const safeHero = await host.page.evaluate((bad) => {
                  const sel = document.getElementById('replace');
                  if (!sel) return null;
                  const opt = [...sel.options].find(o => !bad.includes(o.value));
                  return opt?.value || null;
                }, FORBIDDEN);
                if (safeHero) await host.page.locator('#replace').selectOption(safeHero);
                const prevRev = host.state.revision;
                await succBtn.click();
                await waitFor(() => host.state.revision > prevRev, 8000, 60, 'replace defeated end myth');
              }
              await closeModalIfOpen(host);
            }
          }
          await closeModalIfOpen(active);
          await waitStageUnlock(active, `before-next-r${r}-p${ph}-s${turnSeat}`);
          const prevRev = active.state.revision;
          await active.page.locator('#turnBox button[data-cmd="next"]').click();
          await waitFor(() => active.state.revision > prevRev, 8000, 60, `end mythos turn s${turnSeat}`);
          results.timeline.push({ round: r, phase: 'Mito', seat: turnSeat, name: active.name, doom: host.state.track?.Perdição, clues: host.state.track?.Pistas, rev: active.state.revision });
          if (turnSeat === 5) {
            await auditSyncAndPrivacy(`r${r}-mito-fim`, host.state.revision);
            console.log(`[ROUND ${r} COMPLETE] Doom=${host.state.track?.Perdição} Clues=${host.state.track?.Pistas} Status=${host.state.status} Rev=${host.state.revision} Monsters=${(host.state.table||[]).filter(t=>t.monster&&t.spot).length}`);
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
    };
    console.log('[ENDING]', JSON.stringify(results.ending));
    await host.page.screenshot({ path: join(SHOTS, '12-desfecho-final-clara.png') });
    await clients[1].page.screenshot({ path: join(SHOTS, '13-desfecho-final-bruno.png') });

    // Final sync check
    await auditSyncAndPrivacy('desfecho-final', host.state.revision);

  } catch (err) {
    console.error('[FATAL]', err.message);
    results.fatalError = err.message;
    try {
      if (clients[0]) await clients[0].page.screenshot({ path: join(SHOTS, '99-fatal-state.png') });
    } catch {}
  } finally {
    results.finishedAt = new Date().toISOString();
    writeFileSync(join(REPORT, 'partida-6p-data.json'), sanitize(JSON.stringify(results, null, 2)), 'utf8');
    console.log('[CLEANUP] Closing contexts, browser, and server...');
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
