import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const OUT = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/verificacao-orquestrador');
const DB_PATH = path.join(OUT, 'db/aux-review.sqlite');
const SHOTS = path.join(OUT, 'shots');
const REPORT = path.join(OUT, 'report');
const SERVER_LOG = path.join(REPORT, 'server-review.log');
mkdirSync(path.dirname(DB_PATH), { recursive: true });
mkdirSync(SHOTS, { recursive: true });
mkdirSync(REPORT, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));

const PARTY = [
  ['Clara', 'agnes-baker'],
  ['Bruno', 'tommy-muldoon'],
  ['Helena', 'stella-clark'],
  ['Lucas', 'mark-harrigan'],
  ['Sofia', 'diana-stanley'],
  ['Mateus', 'rex-murphy'],
];
const FORBIDDEN = ['nathaniel-cho', 'bob-jenkins'];

function startServer(dbPath, append = false) {
  if (!append) writeFileSync(SERVER_LOG, '');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server/main.js')], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => reject(new Error('Server start timeout: ' + out + ' / ' + err)), 15000);
    child.stdout.on('data', (chunk) => {
      const s = chunk.toString();
      out += s;
      appendFileSync(SERVER_LOG, '[STDOUT] ' + s);
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/` });
      }
    });
    child.stderr.on('data', (chunk) => {
      const s = chunk.toString();
      err += s;
      appendFileSync(SERVER_LOG, '[STDERR] ' + s);
    });
    child.on('exit', (code) => {
      appendFileSync(SERVER_LOG, `[EXIT] code=${code}\n`);
      if (!out.match(/http:\/\/127\.0\.0\.1:(\d+)/)) {
        clearTimeout(timer);
        reject(new Error(`Server exited early (${code}): ${err}`));
      }
    });
  });
}

function isPortFree(port) {
  return new Promise((res) => {
    const s = net.createConnection({ host: '127.0.0.1', port });
    s.once('connect', () => { s.destroy(); res(false); });
    s.once('error', () => res(true));
  });
}

async function stopServer(srv) {
  if (srv?.child && !srv.child.killed) {
    const exited = new Promise((r) => srv.child.once('exit', r));
    srv.child.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 4000))]);
  }
  await new Promise((r) => setTimeout(r, 400));
  return { pid: srv?.child?.pid, port: srv?.port, portFree: await isPortFree(srv?.port) };
}

async function createStartedRoom(port) {
  const { default: WS } = await import('file:///C:/Users/levya/Documents/Arkham%20Experimental/node_modules/ws/index.js');
  const connect = () => new Promise((res, rej) => {
    const ws = new WS(`ws://127.0.0.1:${port}/mesa`, { origin: `http://127.0.0.1:${port}` });
    ws.on('open', () => res(ws));
    ws.on('error', rej);
  });
  const call = (ws, msg, waitFor) => new Promise((res, rej) => {
    const h = (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.error) { ws.off('message', h); rej(new Error(m.error)); return; }
      if (!waitFor || waitFor(m)) { ws.off('message', h); res(m); }
    };
    ws.on('message', h);
    ws.send(JSON.stringify(msg));
  });

  const sockets = [];
  const tokens = [];
  const ws0 = await connect();
  sockets.push(ws0);
  const created = await call(ws0, { a: 'create', name: PARTY[0][0], scenario: 'approach_of_azathoth', protocol: 1 }, (m) => m.welcome?.code);
  const code = created.welcome.code;
  tokens.push(created.welcome.token);
  await call(ws0, { a: 'hero', hero: PARTY[0][1] }, (m) => m.patch);

  for (let i = 1; i < PARTY.length; i++) {
    const ws = await connect();
    sockets.push(ws);
    const joined = await call(ws, { a: 'join', code, name: PARTY[i][0], protocol: 1 }, (m) => m.welcome?.token);
    tokens.push(joined.welcome.token);
    await call(ws, { a: 'hero', hero: PARTY[i][1] }, (m) => m.patch);
  }
  await call(ws0, { a: 'start', expanded: true }, (m) => m.patch?.status === 'game');
  for (const ws of sockets) ws.close();
  await new Promise((r) => setTimeout(r, 300));
  return { code, tokens };
}

async function waitBusyClear(page, timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const busy = await page.evaluate(() =>
      document.body.classList.contains('cenaMapa') || document.body.classList.contains('cenaCheia')
    );
    if (!busy) return Date.now() - t0;
    await page.waitForTimeout(150);
  }
  return Date.now() - t0;
}

async function findClickableSpaceViaHint(page, avoidSpot, preferredSpots) {
  const box = await page.locator('#world canvas').first().boundingBox();
  if (!box) return null;
  const xStart = box.x + box.width * 0.16;
  const xEnd = box.x + box.width * 0.84;
  const yStart = box.y + box.height * 0.16;
  const yEnd = box.y + box.height * 0.72;
  const cols = 18, rows = 12;
  let fallback = null;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(xStart + ((xEnd - xStart) * c) / cols);
      const y = Math.round(yStart + ((yEnd - yStart) * r) / rows);
      await page.mouse.move(x, y);
      const hint = await page.evaluate(() => (document.querySelector('#world .hint')?.textContent || '').trim());
      if (!hint) continue;
      const clean = hint.replace(/\s*·.*$/, '').trim();
      if (!clean || clean === avoidSpot) continue;
      if (preferredSpots.includes(clean)) {
        return { x, y, hint, spot: clean, matchedPreferred: true };
      }
      if (!fallback && /^[A-ZÀ-Úa-zà-ú0-9\s.'-]+$/.test(clean) && !/monstro|perdição|pista|anomalia|cultista|ghoul|cria/i.test(clean)) {
        fallback = { x, y, hint, spot: clean, matchedPreferred: false };
      }
    }
  }
  return fallback;
}

async function main() {
  const out = {
    meta: {
      script: 'verify-review-engajado.mjs',
      generatedAt: new Date().toISOString(),
      mode: 'clean-room auxiliary seed diagnostic-only',
      dbPath: 'db/aux-review.sqlite',
      scenario: 'approach_of_azathoth',
      party: PARTY.map(([name, hero]) => ({ name, hero })),
      excludedHeroes: FORBIDDEN,
    },
    seedDetails: null,
    errors: { consoleErrors: [], pageErrors: [], httpErrors: [] },
    result: null,
    cleanup: {},
  };

  let srv;
  let browser;
  try {
    // 1. Start server to initialize fresh SQLite and create started room via real WS
    srv = await startServer(DB_PATH, false);
    const { code, tokens } = await createStartedRoom(srv.port);
    await stopServer(srv);
    srv = null;

    // 2. Seed one real monster from monsters deck engaged to Clara (seat 0) in our isolated aux SQLite
    const gameData = JSON.parse(readFileSync(path.join(ROOT, 'private/game.json'), 'utf8'));
    const db = new DatabaseSync(DB_PATH);
    const row = db.prepare('SELECT data FROM rooms WHERE code=?').get(code);
    const room = JSON.parse(row.data);
    const g = room.game;
    const p0 = g.players[0];

    // Pick first standard (non-elusivo) monster key from pile
    let monsterKey = null;
    let monsterInfo = null;
    for (const k of g.piles.monstros) {
      const c = gameData.cards[k];
      if (c && c.monster && !c.monster.elusive && !c.monster.concealed) {
        monsterKey = k;
        monsterInfo = c;
        break;
      }
    }
    if (!monsterKey) {
      monsterKey = g.piles.monstros[0];
      monsterInfo = gameData.cards[monsterKey];
    }
    g.piles.monstros = g.piles.monstros.filter((k) => k !== monsterKey);
    const mId = 'm-aux-review-1';
    g.table.push({
      id: mId,
      key: monsterKey,
      zone: 'Mapa',
      owner: null,
      spot: p0.spot,
      angle: 0,
      damage: 0,
      side: 'front',
      engaged: 0,
      exhausted: false,
    });
    // Guarantee Clara is active player in action phase (0) with 0 used actions and no blocking setup question
    g.phase = 0;
    g.turn = 0;
    g.done = [];
    p0.used = [];
    delete g.question;
    g.revision = (g.revision || 0) + 1;

    db.prepare('UPDATE rooms SET data=?, updated=? WHERE code=?').run(JSON.stringify(room), Date.now(), code);
    db.close();

    // Also compute adjacent spaces from map data for preferring a 1-step valid destination
    const catalog = JSON.parse(readFileSync(path.join(ROOT, 'private/catalog.json'), 'utf8'));
    const mapAdj = catalog.scenarios?.approach_of_azathoth?.map?.adjacent || catalog.adjacent || {};
    const adjSpots = mapAdj[p0.spot] || [];

    out.seedDetails = {
      initialClaraSpot: p0.spot,
      adjacentSpots: adjSpots,
      monsterKey,
      monsterName: monsterInfo?.name || String(monsterKey),
      monsterEngagedToSeat: 0,
      phase: g.phase,
      turn: g.turn,
      revisionAfterSeed: g.revision,
    };

    // 3. Restart server on seeded aux DB
    srv = await startServer(DB_PATH, true);

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
    });
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') out.errors.consoleErrors.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.errors.pageErrors.push(String(e).slice(0, 200)));
    page.on('response', (r) => { if (r.status() >= 400) out.errors.httpErrors.push({ status: r.status(), url: r.url().replace(/\?.*$/, '') }); });

    // Inject Clara's room entry in localStorage (kept in memory only, never logged)
    await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(({ code, name, token }) => {
      localStorage.setItem('player', name);
      localStorage.setItem('rooms', JSON.stringify({ [code]: { code, seat: 0, token, name } }));
    }, { code, name: PARTY[0][0], token: tokens[0] });

    await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    const resumeBtn = page.locator('button[data-cmd="open"][data-v="resume"]');
    if (await resumeBtn.count()) {
      await resumeBtn.click();
      await page.locator('#modal button[data-cmd="resume"]').first().click();
    }
    await page.waitForSelector('#tray', { timeout: 20000 });
    await page.waitForTimeout(2500);
    await waitBusyClear(page);

    const readBefore = await page.evaluate(() => ({
      sideText: (document.querySelector('#side')?.innerText || '').trim(),
      actionCount: (document.querySelector('.actionCount')?.innerText || '').trim(),
      moverClass: document.querySelector('.actionChip button[data-cmd="quickAction"][data-v="Mover"]')?.parentElement?.className || '',
      moverTitle: document.querySelector('.actionChip button[data-cmd="quickAction"][data-v="Mover"]')?.getAttribute('title') || '',
      lastText: (document.querySelector('#last')?.innerText || '').trim(),
    }));

    // 4. Trigger Mover via UI button (highlights destinations via showMoves)
    await page.locator('.actionChip button[data-cmd="quickAction"][data-v="Mover"]').click();
    await page.waitForTimeout(450);

    // Check if clicking the restricted Mover chip opened review directly or activated showMoves
    let noticeAfterMover = (await page.locator('#notice').innerText().catch(() => '')).trim();
    let target = null;
    let reviewOpen = await page.evaluate(() => {
      const m = document.querySelector('#modal');
      if (!m?.open) return null;
      return {
        title: (m.querySelector('h2, header')?.innerText || '').trim(),
        bodyText: (m.innerText || '').trim(),
        buttons: [...m.querySelectorAll('button')].map((b) => ({ text: b.innerText.trim(), cmd: b.dataset.cmd || '' })),
      };
    });

    // Check how many destinations showMoves highlighted while engaged
    const destinationsWhileEngaged = await page.evaluate(() => document.querySelector('#world')?.dataset?.destinations ?? null);

    // Find Clara's miniature ("Agnes Baker") via real mouse.move + .hint sweep
    const findPieceViaHint = async (labelPattern) => {
      const box = await page.locator('#world canvas').first().boundingBox();
      if (!box) return null;
      const xStart = box.x + box.width * 0.25, xEnd = box.x + box.width * 0.75;
      const yStart = box.y + box.height * 0.20, yEnd = box.y + box.height * 0.65;
      const cols = 30, rows = 20;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const x = Math.round(xStart + ((xEnd - xStart) * c) / cols);
          const y = Math.round(yStart + ((yEnd - yStart) * r) / rows);
          await page.mouse.move(x, y);
          const hint = await page.evaluate(() => (document.querySelector('#world .hint')?.textContent || '').trim());
          if (labelPattern.test(hint)) return { x, y, hint };
        }
      }
      return null;
    };

    let piecePos = await findPieceViaHint(/^Agnes Baker$/i);
    if (!piecePos) {
      // Slightly zoom in/center on own spot first using real "Meu local" button
      const meuLocal = page.locator('button', { hasText: /Meu local/i }).first();
      if (await meuLocal.count()) {
        await meuLocal.click();
        await page.waitForTimeout(700);
      }
      piecePos = await findPieceViaHint(/^Agnes Baker$/i);
    }

    // Find a valid adjacent/map destination using real mouse.move + .hint tooltip
    target = await findClickableSpaceViaHint(page, p0.spot, adjSpots);
    if (!target) throw new Error('Could not locate a clickable destination space via .hint sweep');

    const performDragToDest = async (from, to) => {
      await page.mouse.move(from.x, from.y);
      await page.waitForTimeout(100);
      await page.mouse.down();
      await page.waitForTimeout(100);
      await page.mouse.move(to.x, to.y, { steps: 15 });
      await page.waitForTimeout(150);
      const dragHint = await page.evaluate(() => (document.querySelector('#world .hint')?.textContent || '').trim());
      await page.mouse.up();
      await page.waitForTimeout(800);
      return dragHint;
    };

    let dragHintSeen = null;
    // First try plain click on destination (to prove click-to-move does not open review when engaged & destinations=0)
    await page.mouse.click(target.x, target.y);
    await page.waitForTimeout(400);
    const clickOnlyOpenedReview = await page.evaluate(() => /Jogada fora das regras/i.test(document.querySelector('#modal')?.innerText || ''));

    // Now perform REAL drag of Clara's miniature to the destination space!
    if (!clickOnlyOpenedReview && piecePos) {
      dragHintSeen = await performDragToDest(piecePos, target);
    }

    reviewOpen = await page.evaluate(() => {
      const m = document.querySelector('#modal');
      if (!m?.open) return null;
      return {
        title: (m.querySelector('h2, header')?.innerText || '').trim(),
        bodyText: (m.innerText || '').trim(),
        buttons: [...m.querySelectorAll('button')].map((b) => ({ text: b.innerText.trim(), cmd: b.dataset.cmd || '' })),
      };
    });

    let cancelCheck = null;
    let proceedCheck = null;
    if (reviewOpen && /Jogada fora das regras/i.test(reviewOpen.bodyText)) {
      await page.screenshot({ path: path.join(SHOTS, 'v07-review-engajado.png'), fullPage: false });

      // Test CANCEL (rejectRule)
      await page.locator('#modal button[data-cmd="rejectRule"]').click();
      await page.waitForTimeout(400);
      const afterCancelDb = (() => {
        const d = new DatabaseSync(DB_PATH, { readOnly: true });
        const r = JSON.parse(d.prepare('SELECT data FROM rooms WHERE code=?').get(code).data);
        d.close();
        return { spot: r.game.players[0].spot, used: r.game.players[0].used, logTail: r.game.log.slice(-3) };
      })();
      cancelCheck = {
        modalClosed: await page.evaluate(() => !document.querySelector('#modal')?.open),
        spotUnchanged: afterCancelDb.spot === p0.spot,
        usedUnchanged: afterCancelDb.used.length === 0,
        spotAfterCancel: afterCancelDb.spot,
        usedAfterCancel: afterCancelDb.used,
      };

      // Repeat drag -> destination -> PROCEED (acceptRule)
      if (piecePos) {
        await performDragToDest(piecePos, target);
      } else {
        await page.locator('.actionChip button[data-cmd="quickAction"][data-v="Mover"]').click();
        await page.waitForTimeout(400);
        await page.mouse.click(target.x, target.y);
        await page.waitForTimeout(600);
      }
      const reopened = await page.locator('#modal button[data-cmd="acceptRule"]').count();
      if (reopened) {
        await page.locator('#modal button[data-cmd="acceptRule"]').click();
        await page.waitForTimeout(900);
        await waitBusyClear(page);
      }
      const afterProceedDb = (() => {
        const d = new DatabaseSync(DB_PATH, { readOnly: true });
        const r = JSON.parse(d.prepare('SELECT data FROM rooms WHERE code=?').get(code).data);
        d.close();
        return { spot: r.game.players[0].spot, used: r.game.players[0].used, house: r.game.house, logTail: r.game.log.slice(-5) };
      })();
      const uiNotice = (await page.locator('#notice').innerText().catch(() => '')).trim();
      const timelineCheck = await (async () => {
        await page.locator('button[data-cmd="menu"][data-v="tools"]').click();
        await page.waitForTimeout(150);
        await page.locator('button[data-cmd="open"][data-v="timeline"]').click();
        await page.waitForTimeout(300);
        const text = await page.evaluate(() => (document.querySelector('#modal')?.innerText || '').trim().slice(0, 1200));
        await page.keyboard.press('Escape');
        return text;
      })();
      proceedCheck = {
        reopenedReview: reopened > 0,
        spotChanged: afterProceedDb.spot !== p0.spot,
        spotAfterProceed: afterProceedDb.spot,
        usedAfterProceed: afterProceedDb.used,
        houseFlag: afterProceedDb.house || null,
        logTail: afterProceedDb.logTail,
        uiNotice,
        timelineHasException: /fora das regras|exceção|Engajado|Moveu/i.test(timelineCheck),
        timelineSnippet: timelineCheck.split('\n').filter((l) => /Moveu|exceç|fora|Engajado|monstro|regra/i.test(l)).slice(0, 8),
      };
    }

    out.result = {
      readBefore,
      noticeAfterMover,
      destinationsWhileEngaged,
      pieceFoundViaHint: piecePos,
      clickOnlyOpenedReview,
      dragHintSeen,
      clickedTarget: target,
      reviewModal: reviewOpen,
      cancelCheck,
      proceedCheck,
    };

    await ctx.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (srv) out.cleanup.server = await stopServer(srv);
    if (existsSync(DB_PATH)) {
      const buf = readFileSync(DB_PATH).toString('latin1');
      out.cleanup.forbiddenHeroMatchesInDb = Object.fromEntries(
        FORBIDDEN.map((h) => [h, (buf.match(new RegExp(h, 'g')) || []).length])
      );
    }
    writeFileSync(path.join(REPORT, 'v07-review-engajado.json'), JSON.stringify(out, null, 2));
    console.log('DONE verify-review-engajado.mjs ->', path.join(REPORT, 'v07-review-engajado.json'));
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
