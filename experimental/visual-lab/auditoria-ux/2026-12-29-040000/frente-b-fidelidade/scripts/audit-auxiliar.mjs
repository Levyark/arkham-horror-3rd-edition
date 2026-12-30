import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade');
const DB = path.join(BASE, 'db/auxiliar-efeitos.sqlite');
const SHOTS = path.join(BASE, 'shots');
const VIDEOS = path.join(BASE, 'videos');
const REPORT = path.join(BASE, 'report/auxiliar-efeitos.json');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(VIDEOS, { recursive: true });
mkdirSync(path.dirname(DB), { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));

const HEROES = [
  ['Clara', 'agnes-baker'],
  ['Bruno', 'tommy-muldoon'],
  ['Helena', 'stella-clark'],
  ['Lucas', 'mark-harrigan'],
  ['Sofia', 'diana-stanley'],
  ['Mateus', 'rex-murphy'],
];

const digest = (s) => createHash('sha256').update(s).digest('hex');

function startServer(dbPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server/main.js')], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => reject(new Error('Server timeout: ' + out + err)), 15000);
    child.stdout.on('data', (chunk) => {
      out += chunk.toString();
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/`, stderr: () => err });
      }
    });
    child.stderr.on('data', (chunk) => { err += chunk.toString(); });
    child.on('exit', (code) => {
      if (!out.match(/http:\/\/127\.0\.0\.1:(\d+)/)) {
        clearTimeout(timer);
        reject(new Error(`Server exited (${code}): ${err}`));
      }
    });
  });
}

// Helper: create a room with 6 seats via WebSocket (real server/engine), return { code, tokens }
async function createStartedRoom(port, heroList = HEROES) {
  const { default: WebSocket } = await import('file:///C:/Users/levya/Documents/Arkham%20Experimental/node_modules/ws/index.js');
  const connect = () => new Promise((res, rej) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/mesa`, { origin: `http://127.0.0.1:${port}` });
    ws.on('open', () => res(ws));
    ws.on('error', rej);
  });
  const call = (ws, msg, waitFor) => new Promise((res, rej) => {
    const handler = (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.error) { ws.off('message', handler); rej(new Error(m.error)); return; }
      if (!waitFor || waitFor(m)) { ws.off('message', handler); res(m); }
    };
    ws.on('message', handler);
    ws.send(JSON.stringify(msg));
  });

  const sockets = [];
  const tokens = [];
  const ws0 = await connect();
  sockets.push(ws0);
  const created = await call(ws0, { a: 'create', name: heroList[0][0], scenario: 'approach_of_azathoth', protocol: 1 }, (m) => m.welcome?.code);
  const code = created.welcome.code;
  tokens.push(created.welcome.token);
  await call(ws0, { a: 'hero', hero: heroList[0][1] }, (m) => m.patch);

  for (let i = 1; i < heroList.length; i++) {
    const ws = await connect();
    sockets.push(ws);
    const joined = await call(ws, { a: 'join', code, name: heroList[i][0], protocol: 1 }, (m) => m.welcome?.token);
    tokens.push(joined.welcome.token);
    await call(ws, { a: 'hero', hero: heroList[i][1] }, (m) => m.patch);
  }
  // Start game
  await call(ws0, { a: 'start' }, (m) => m.patch?.status === 'game');
  for (const ws of sockets) ws.close();
  await new Promise((r) => setTimeout(r, 300));
  return { code, tokens };
}

// Read/mutate ONLY inside our isolated auxiliar SQLite (when server is stopped or before browser connects)
function readRoomState(dbPath, code) {
  const db = new DatabaseSync(dbPath);
  const row = db.prepare('SELECT data FROM rooms WHERE code=?').get(code);
  db.close();
  return row ? JSON.parse(row.data) : null;
}
function writeRoomState(dbPath, code, dataObj) {
  const db = new DatabaseSync(dbPath);
  db.prepare('UPDATE rooms SET data=?, updated=? WHERE code=?').run(JSON.stringify(dataObj), Date.now(), code);
  db.close();
}

async function openAsSeat(page, url, code, token, name) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ code, token, name }) => {
    const vault = JSON.parse(localStorage.getItem('rooms') || '{}');
    vault[code] = { code, token, name };
    localStorage.setItem('rooms', JSON.stringify(vault));
    localStorage.setItem('player', name);
  }, { code, token, name });
  await page.reload({ waitUntil: 'networkidle' });
  // Click Continuar partida -> room button
  await page.locator('[data-cmd="open"][data-v="resume"]').click();
  await page.waitForSelector('dialog[open]');
  await page.locator(`dialog [data-cmd="resume"][data-v="${code}"]`).click();
  await page.waitForSelector('#world canvas', { timeout: 25000 });
  await page.waitForTimeout(4000);
}

async function waitClearCena(page, maxMs = 28000) {
  const t0 = Date.now();
  let seen = false;
  let firstSeen = null;
  while (Date.now() - t0 < maxMs) {
    const active = await page.evaluate(() => ({
      cenaMapa: document.body.classList.contains('cenaMapa'),
      cenaCheia: document.body.classList.contains('cenaCheia'),
    }));
    if (active.cenaMapa || active.cenaCheia) {
      if (!seen) { seen = true; firstSeen = Date.now(); }
    } else if (seen) {
      return { seen: true, durationMs: Date.now() - firstSeen };
    } else if (Date.now() - t0 > 2000) {
      return { seen: false, durationMs: 0 };
    }
    await page.waitForTimeout(120);
  }
  return { seen, durationMs: seen ? Date.now() - firstSeen : 0, timedOut: true };
}

async function main() {
  const report = {
    generatedAt: new Date().toISOString(),
    dbPath: DB,
    scenario: 'approach_of_azathoth',
    heroes: HEROES.map(([name, hero]) => ({ name, hero })),
    errors: { console: [], page: [], http4xx5xx: [] },
    clarezaDecisoes: {},
    invalidMoves: {},
    costActions: {},
    dynamicFeedback: {},
    modalObstruction: {},
    videos: [],
  };

  let srv = await startServer(DB);
  console.log(`Aux server started at ${srv.url}, DB exists: ${existsSync(DB)}`);
  const roomA = await createStartedRoom(srv.port);
  const roomB = await createStartedRoom(srv.port);
  // Stop server briefly to seed clean controlled edge states into Room A only (never touch game files)
  srv.child.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 700));

  // Inspect & seed Room A for: repeated action, zero money, engaged monster, focus limit, ally + harm queue, spell
  const dataA = readRoomState(DB, roomA.code);
  const gA = dataA.game;
  // Save snapshot info (no secrets)
  report.clarezaDecisoes.initialSpotP0 = gA.players[0].spot;
  report.clarezaDecisoes.initialMoneyP0 = gA.players[0].stats.Dinheiro;
  report.clarezaDecisoes.initialUsedP0 = gA.players[0].used;
  report.clarezaDecisoes.initialFocusLimit = gA.focusLimit;
  // Seed Room A: give Clara an engaged monster? Wait — let's FIRST test normal (no target) + repeated action + out-of-turn + invalid Buscar + cancel/proceed!
  // We'll seed Room A2 for engaged monster / harm queue / focus swap separately so we test cleanly via UI!
  const roomA2Data = structuredClone(dataA);
  const newCodeA2 = 'A2' + randomBytes(4).toString('hex').toUpperCase();
  roomA2Data.game.code = newCodeA2;
  const g2 = roomA2Data.game;
  // Set Clara: 0 money, 0 clues, used=['Coletar recursos'], focus at limit (['Conhecimento','Observação']), engaged monster on her spot
  g2.players[0].stats.Dinheiro = 0;
  g2.players[0].stats.Pistas = 0;
  g2.players[0].used = ['Coletar recursos'];
  g2.players[0].focus = ['Conhecimento', 'Observação'].slice(0, g2.focusLimit || 2);
  // Spawn a REAL monster from the scenario pile engaged to Clara (seat 0)
  const realMonsterKey = g2.piles.monstros.shift();
  g2.table.push({
    id: 'aux-monster-1',
    key: realMonsterKey,
    zone: 'Mapa',
    owner: null,
    spot: g2.players[0].spot,
    engaged: 0,
    exhausted: false,
    angle: 0,
    damage: 0,
    side: 'front',
  });
  // Put a REAL Ally in Clara's hand
  const realAllyKey = g2.piles.aliados.shift();
  g2.table.push({
    id: 'aux-ally-1',
    key: realAllyKey,
    zone: 'Mão',
    owner: 0,
    spot: null,
    angle: 0,
    damage: 0,
    horror: 0,
    side: 'front',
  });
  // Put a REAL Spell in Clara's hand
  const realSpellKey = g2.piles.feiticos.shift();
  g2.table.push({
    id: 'aux-spell-1',
    key: realSpellKey,
    zone: 'Mão',
    owner: 0,
    spot: null,
    angle: 0,
    damage: 0,
    side: 'front',
  });
  // Also clear any pending opening decision on Room A2 so Clara can act immediately
  g2.steps = [];
  g2.question = null;
  report.clarezaDecisoes.seededA2 = { realMonsterKey, realAllyKey, realSpellKey, spot: g2.players[0].spot };
  // Set a pending harm queue on Clara? Actually better to trigger harm via UI/actions after checking popovers, or check if engine supports `injury` modal!
  // Clear pending opening decision on Room B so dynamic effects (clue/doom/burst) run cleanly as host Clara
  const dataB = readRoomState(DB, roomB.code);
  dataB.game.steps = [];
  dataB.game.question = null;
  writeRoomState(DB, roomB.code, dataB);

  const dbSync = new DatabaseSync(DB);
  dbSync.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)').run(newCodeA2, JSON.stringify(roomA2Data), Date.now());
  dbSync.close();

  // Restart isolated server on same DB
  srv = await startServer(DB);
  console.log(`Aux server restarted at ${srv.url}`);

  let browser;
  try {
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-gl=angle'],
    });

    // =========================================================================
    // PART 1: Room A (normal fresh state) — Restricted actions, out-of-turn, Buscar cancel/proceed, Vitrine buy
    // =========================================================================
    const ctxA = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pageA = await ctxA.newPage();
    pageA.on('console', (m) => { if (m.type() === 'error') report.errors.console.push('[A] ' + m.text().slice(0, 250)); });
    pageA.on('pageerror', (e) => report.errors.page.push('[A] ' + String(e).slice(0, 250)));
    pageA.on('response', (r) => { if (r.status() >= 400) report.errors.http4xx5xx.push({ ctx: 'A', url: r.url().replace(srv.url, '/'), status: r.status() }); });

    await openAsSeat(pageA, srv.url, roomA.code, roomA.tokens[0], HEROES[0][0]);

    // Check out-of-turn player (Bruno = seat 1) seeing Clara's turn
    const ctxOut = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pageOut = await ctxOut.newPage();
    await openAsSeat(pageOut, srv.url, roomA.code, roomA.tokens[1], HEROES[1][0]);
    report.clarezaDecisoes.outOfTurn = await pageOut.evaluate(() => {
      const endBtn = document.querySelector('[data-cmd="next"]');
      const chips = [...document.querySelectorAll('#actionBar .actionChip')].map((c) => ({
        text: c.innerText.replace(/\s+/g, ' ').trim().slice(0, 40),
        restricted: c.classList.contains('restricted'),
      }));
      return {
        guide: document.querySelector('.guide')?.innerText?.trim() || '',
        endTurnPresent: !!endBtn,
        endTurnText: endBtn?.innerText?.trim() || '',
        endTurnDisabled: !!endBtn?.disabled,
        endTurnClass: endBtn?.className || '',
        chipsCount: chips.length,
        chipsSample: chips.slice(0, 6),
      };
    });
    await pageOut.screenshot({ path: path.join(SHOTS, '20-fora-da-vez-bruno-1920x1080.png') });
    await ctxOut.close();

    // Active player Clara: inspect #actionBar chips & popovers (no target: Atacar/Esquivar, Defender, etc.)
    const chipsA = await pageA.evaluate(() =>
      [...document.querySelectorAll('#actionBar .actionChip')].map((c) => ({
        label: c.querySelector('button')?.innerText?.trim() || '',
        restricted: c.classList.contains('restricted'),
        hasPopBtn: !!c.querySelector('button[data-cmd="togglePop"], button:nth-of-type(2)'),
      }))
    );
    report.clarezaDecisoes.normalActionBar = chipsA;

    // Open restricted action popover (e.g. Atacar with no monster target)
    const restrictedChip = pageA.locator('#actionBar .actionChip.restricted').first();
    if (await restrictedChip.count()) {
      const q = restrictedChip.locator('button').last();
      await q.click();
      await pageA.waitForTimeout(350);
      report.clarezaDecisoes.restrictedNoTargetPopover = await pageA.evaluate(() => {
        const pop = document.querySelector('.actionPopover');
        if (!pop) return null;
        const btn = pop.querySelector('.row button');
        const cs = btn ? getComputedStyle(btn) : null;
        return {
          text: pop.innerText.replace(/\s+/g, ' ').trim(),
          hasWarn: !!pop.querySelector('.popWarn'),
          execDisabled: !!btn?.disabled,
          btnStyle: cs ? { color: cs.color, bg: cs.backgroundColor, bgImage: cs.backgroundImage, opacity: cs.opacity } : null,
        };
      });
      await pageA.screenshot({ path: path.join(SHOTS, '21-acao-restrita-sem-alvo-1920x1080.png') });
      const closeX = pageA.locator('.actionPopover .popHead button');
      if (await closeX.count()) await closeX.click();
    }

    // Test "Buscar carta" (manual outside-rules move): Cancel vs Proceed consciously!
    const beforeBuscar = await pageA.evaluate(() => ({
      logCount: document.querySelectorAll('#log li').length,
      trayText: document.querySelector('#tray')?.innerText?.slice(0, 120),
    }));
    // Open Buscar via #top button or menu
    const buscarBtn = pageA.locator('[data-cmd="open"][data-v="findCard"]');
    if (await buscarBtn.count()) await buscarBtn.click();
    else {
      await pageA.locator('[data-cmd="menu"][data-v="tools"]').click();
      await pageA.locator('#menu-tools [data-cmd="open"][data-v="findCard"]').click();
    }
    await pageA.waitForSelector('dialog[open]');
    await pageA.waitForTimeout(500);
    await pageA.screenshot({ path: path.join(SHOTS, '22-buscar-aviso-1920x1080.png') });
    const warnText = await pageA.locator('dialog .rulePanel').innerText();
    // Cancel!
    await pageA.keyboard.press('Escape');
    await pageA.waitForTimeout(400);
    const dbAfterCancel = readRoomState(DB, roomA.code);
    // Proceed consciously: search "Abençoado" and apply
    if (await buscarBtn.count()) await buscarBtn.click();
    else {
      await pageA.locator('[data-cmd="menu"][data-v="tools"]').click();
      await pageA.locator('#menu-tools [data-cmd="open"][data-v="findCard"]').click();
    }
    await pageA.waitForSelector('#cardQuery');
    await pageA.locator('#cardQuery').fill('Abençoado');
    await pageA.waitForTimeout(450);
    await pageA.screenshot({ path: path.join(SHOTS, '22b-buscar-resultado-1920x1080.png') });
    const retrieveBtn = pageA.locator('dialog [data-cmd="retrieve"]').first();
    const hadRetrieve = await retrieveBtn.count();
    if (hadRetrieve) {
      await retrieveBtn.click();
      await pageA.waitForTimeout(600);
    }
    const dbAfterProceed = readRoomState(DB, roomA.code);
    report.invalidMoves.buscarManual = {
      warningShownBeforeConfirm: /fora das regras/i.test(warnText),
      warningExcerpt: warnText.slice(0, 220),
      cancelUnchanged: {
        tableLenBefore: dataA.game.table.length,
        tableLenAfterCancel: dbAfterCancel.game.table.length,
        logLenBefore: dataA.game.log.length,
        logLenAfterCancel: dbAfterCancel.game.log.length,
      },
      proceedAppliedAndLogged: hadRetrieve ? {
        tableLenAfterProceed: dbAfterProceed.game.table.length,
        logLenAfterProceed: dbAfterProceed.game.log.length,
        lastLogEntry: dbAfterProceed.game.log[0]?.text || dbAfterProceed.game.log.at(-1)?.text || '',
      } : null,
    };

    // Test Vitrine card purchase (cost shown before confirm)
    await pageA.keyboard.press('Escape').catch(() => {});
    await pageA.waitForTimeout(250);
    const vitTab = pageA.locator('#tray .tabs [data-cmd="tab"][data-v="Vitrine"]');
    if (await vitTab.count()) {
      await vitTab.click();
      await pageA.waitForTimeout(400);
      const vitCard = pageA.locator('#tray .strip > button').first();
      if (await vitCard.count()) {
        await vitCard.click();
        await pageA.waitForSelector('dialog[open]');
        await pageA.waitForTimeout(400);
        const txt = await pageA.locator('dialog').innerText();
        await pageA.screenshot({ path: path.join(SHOTS, '23-vitrine-compra-antes-1920x1080.png') });
        const buyBtn = pageA.locator('dialog [data-cmd="buy"]');
        report.costActions.vitrine = {
          textExcerpt: txt.replace(/\s+/g, ' ').slice(0, 280),
          buyBtnCount: await buyBtn.count(),
          costMentioned: /\$\s*\d+|custo|dinheiro|recurso/i.test(txt),
        };
        // Regression test: .reader.zoomed (2x at 1920x1080) on a real deck card with Ampliar button!
        report.costActions.zoomRegression = [];
        for (let attempt = 1; attempt <= 2; attempt++) {
          const zBtn = pageA.locator('dialog [data-cmd="zoom"]');
          if (!(await zBtn.count())) break;
          const labelBefore = (await zBtn.innerText()).trim();
          await zBtn.click();
          await pageA.waitForTimeout(350);
          const zm = await pageA.evaluate(() => {
            const dlg = document.querySelector('dialog[open]');
            const img = dlg?.querySelector('img.read');
            const dr = dlg?.getBoundingClientRect();
            const ir = img?.getBoundingClientRect();
            const btns = [...(dlg?.querySelectorAll('button') || [])].map((b) => {
              const br = b.getBoundingClientRect();
              return { text: b.innerText.trim(), inModalView: br.top >= dr.top && br.bottom <= dr.bottom, y: Math.round(br.y), bottom: Math.round(br.bottom) };
            });
            return {
              hasZoomedClass: !!dlg?.querySelector('.reader.zoomed'),
              zoomLabelAfter: dlg?.querySelector('[data-cmd="zoom"]')?.innerText?.trim() || '',
              modalClientH: dlg?.clientHeight,
              modalScrollH: dlg?.scrollHeight,
              modalTop: Math.round(dr?.top || 0),
              modalBottom: Math.round(dr?.bottom || 0),
              imgNatural: img ? { w: img.naturalWidth, h: img.naturalHeight } : null,
              imgRender: ir ? { w: Math.round(ir.width), h: Math.round(ir.height), bottom: Math.round(ir.bottom) } : null,
              totalBtns: btns.length,
              btnsOutOfView: btns.filter((b) => !b.inModalView).length,
            };
          });
          report.costActions.zoomRegression.push({ res: '1920x1080', attempt, labelBefore, ...zm });
          if (attempt === 1) await pageA.screenshot({ path: path.join(SHOTS, '11-carta-ampliada-1920x1080.png') });
          await zBtn.evaluate((el) => el.click());
          await pageA.waitForTimeout(250);
        }
        await pageA.keyboard.press('Escape');
      }
    }

    // Test "Ações" modal (full action sheet showing costs, alternatives, restrictions)
    await pageA.locator('[data-cmd="open"][data-v="actions"]').click();
    await pageA.waitForSelector('dialog[open]');
    await pageA.waitForTimeout(450);
    await pageA.screenshot({ path: path.join(SHOTS, '24-modal-acoes-1920x1080.png') });
    report.clarezaDecisoes.actionsModalText = (await pageA.locator('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 800);
    await pageA.keyboard.press('Escape');
    await ctxA.close();

    // =========================================================================
    // PART 2: Room A2 (engaged monster, 0 money, 0 clues, repeated action, focus at limit, invalid move review!)
    // =========================================================================
    const ctxA2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pageA2 = await ctxA2.newPage();
    pageA2.on('console', (m) => { if (m.type() === 'error') report.errors.console.push('[A2] ' + m.text().slice(0, 250)); });
    pageA2.on('pageerror', (e) => report.errors.page.push('[A2] ' + String(e).slice(0, 250)));
    await openAsSeat(pageA2, srv.url, newCodeA2, roomA.tokens[0], HEROES[0][0]);
    await waitClearCena(pageA2, 10000);

    await pageA2.screenshot({ path: path.join(SHOTS, '25-engajada-sem-dinheiro-1920x1080.png') });
    report.clarezaDecisoes.engagedActionBar = await pageA2.evaluate(() =>
      [...document.querySelectorAll('#actionBar .actionChip')].map((c) => ({
        text: c.querySelector('button')?.innerText?.trim() || '',
        restricted: c.classList.contains('restricted'),
      }))
    );

    // Try opening Mover popover while engaged!
    const moverChip = pageA2.locator('#actionBar .actionChip', { hasText: 'Mover' });
    if (await moverChip.count()) {
      await moverChip.locator('button').last().click();
      await pageA2.waitForTimeout(350);
      await pageA2.screenshot({ path: path.join(SHOTS, '26-mover-engajado-popover-1920x1080.png') });
      report.clarezaDecisoes.moverEngajadoPop = await pageA2.evaluate(() => {
        const pop = document.querySelector('.actionPopover');
        return pop ? pop.innerText.replace(/\s+/g, ' ').trim() : null;
      });
      // Test executing move while engaged -> should trigger review modal ("Jogada fora das regras")!
      const execBtn = pageA2.locator('.actionPopover button:has-text("Executar"), .actionPopover .row button.primary').first();
      if (await execBtn.count() && !(await execBtn.isDisabled())) {
        const spotBefore = readRoomState(DB, newCodeA2).game.players[0].spot;
        await execBtn.click();
        await pageA2.waitForTimeout(600);
        const hasReview = await pageA2.locator('dialog[open] .rulePanel').count();
        if (hasReview) {
          const revTitle = await pageA2.locator('dialog header, dialog h2, dialog h3').first().innerText();
          const revBody = await pageA2.locator('dialog').innerText();
          await pageA2.screenshot({ path: path.join(SHOTS, '27-jogada-fora-regras-1920x1080.png') });
          // CANCEL first!
          await pageA2.locator('dialog [data-cmd="rejectRule"]').click();
          await pageA2.waitForTimeout(400);
          const spotAfterCancel = readRoomState(DB, newCodeA2).game.players[0].spot;
          // Repeat and PROCEED consciously!
          await moverChip.locator('button').last().click();
          await pageA2.waitForTimeout(250);
          await pageA2.locator('.actionPopover button:has-text("Executar"), .actionPopover .row button.primary').first().click();
          await pageA2.waitForTimeout(500);
          await pageA2.locator('dialog [data-cmd="acceptRule"]').click();
          await pageA2.waitForTimeout(800);
          const afterProceed = readRoomState(DB, newCodeA2).game;
          report.invalidMoves.engagedMoveReview = {
            reviewShown: true,
            title: revTitle,
            bodyExcerpt: revBody.replace(/\s+/g, ' ').slice(0, 350),
            spotBefore,
            spotAfterCancel,
            cancelUnchanged: spotBefore === spotAfterCancel,
            spotAfterProceed: afterProceed.players[0].spot,
            lastLog: afterProceed.log[0]?.text || afterProceed.log.at(-1)?.text || '',
          };
        } else {
          report.invalidMoves.engagedMoveReview = { reviewShown: false, modalText: await pageA2.locator('dialog').innerText().catch(() => '(no dialog)') };
        }
      }
      const xBtn = pageA2.locator('.actionPopover .popHead button');
      if (await xBtn.count()) await xBtn.click().catch(() => {});
    }

    // Try repeated action popover (Coletar recursos already in used[])
    const coletarChip = pageA2.locator('#actionBar .actionChip', { hasText: 'Coletar' });
    if (await coletarChip.count()) {
      await coletarChip.locator('button').last().click();
      await pageA2.waitForTimeout(300);
      report.clarezaDecisoes.repeatedActionPop = await pageA2.evaluate(() => {
        const pop = document.querySelector('.actionPopover');
        return pop ? pop.innerText.replace(/\s+/g, ' ').trim() : null;
      });
      await pageA2.screenshot({ path: path.join(SHOTS, '28-acao-repetida-popover-1920x1080.png') });
      const xBtn = pageA2.locator('.actionPopover .popHead button');
      if (await xBtn.count()) await xBtn.click().catch(() => {});
    }

    // Focus swap modal at limit (click + on a skill not yet in focus, e.g., Força or Determinação)
    const skillPlusBtns = pageA2.locator('.skillBox:not(.focused) .skillCtrl button[data-v$="|1"]:not([disabled])');
    if (await skillPlusBtns.count()) {
      await skillPlusBtns.first().hover();
      await skillPlusBtns.first().click();
      await pageA2.waitForTimeout(450);
      if (await pageA2.locator('dialog[open]').count()) {
        report.costActions.focusSwapModal = (await pageA2.locator('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 300);
        await pageA2.screenshot({ path: path.join(SHOTS, '29-trocar-concentracao-1920x1080.png') });
        await pageA2.keyboard.press('Escape');
      }
    }

    // Check Hand cards (Ally + Spell with horror/damage cost)
    const handTab2 = pageA2.locator('#tray .tabs [data-cmd="tab"][data-v="Minha mão"]');
    if (await handTab2.count()) {
      await handTab2.click();
      await pageA2.waitForTimeout(400);
      const isabelleBtn = pageA2.locator('#tray .strip > button', { hasText: 'Isabelle' });
      if (await isabelleBtn.count()) {
        await isabelleBtn.click();
        await pageA2.waitForTimeout(400);
        await pageA2.screenshot({ path: path.join(SHOTS, '29b-carta-custo-horror-1920x1080.png') });
        await pageA2.keyboard.press('Escape');
      }
    }
    await ctxA2.close();

    // =========================================================================
    // PART 3: Room B — Dynamic Feedback (BEFORE / DURING / AFTER + WebM Videos!)
    //   1. Pista (spawn clue)
    //   2. Perdição (spread doom + rises on scenario track)
    //   3. Anomalia (spawn anomaly)
    //   4. Explosão de portais (updates #unstable + last event discard!)
    //   5. Modal obstruction by .cenaMapa (repeat 2/2!)
    //   6. Investigator movement & monster animation
    // =========================================================================
    const ctxB = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: { dir: VIDEOS, size: { width: 1280, height: 720 } },
    });
    const pageB = await ctxB.newPage();
    pageB.on('console', (m) => { if (m.type() === 'error') report.errors.console.push('[B] ' + m.text().slice(0, 250)); });
    pageB.on('pageerror', (e) => report.errors.page.push('[B] ' + String(e).slice(0, 250)));
    pageB.on('response', (r) => { if (r.status() >= 400) report.errors.http4xx5xx.push({ ctx: 'B', url: r.url().replace(srv.url, '/'), status: r.status() }); });

    await openAsSeat(pageB, srv.url, roomB.code, roomB.tokens[0], HEROES[0][0]);
    await waitClearCena(pageB, 10000);

    // Helper: open Baralhos -> Eventos
    const openEventosTools = async () => {
      await pageB.locator('[data-cmd="menu"][data-v="tools"]').click();
      await pageB.waitForTimeout(200);
      await pageB.locator('#menu-tools [data-cmd="open"][data-v="decks"]').click();
      await pageB.waitForSelector('dialog[open]');
      await pageB.locator('#deck').selectOption('eventos');
      await pageB.waitForTimeout(250);
    };

    // --- 3.1 PISTA (before, during, after) ---
    await pageB.screenshot({ path: path.join(SHOTS, '30a-pista-antes.png') });
    await openEventosTools();
    await pageB.locator('dialog [data-cmd="event"][data-v="clue"]').click();
    await pageB.waitForTimeout(350);
    const clueObst = await pageB.evaluate(() => ({
      cenaMapa: document.body.classList.contains('cenaMapa'),
      modalOpen: !!document.querySelector('dialog[open]'),
      modalOpacity: getComputedStyle(document.querySelector('dialog')).opacity,
      modalPointerEvents: getComputedStyle(document.querySelector('dialog')).pointerEvents,
    }));
    await pageB.waitForTimeout(1600);
    await pageB.screenshot({ path: path.join(SHOTS, '30b-pista-durante.png') });
    const clueCena = await waitClearCena(pageB, 25000);
    await pageB.waitForTimeout(500);
    await pageB.screenshot({ path: path.join(SHOTS, '30c-pista-depois.png') });
    report.dynamicFeedback.pista = { obstructionCheck: clueObst, cenaTiming: clueCena };
    // Close modal if still open
    if (await pageB.locator('dialog[open]').count()) await pageB.keyboard.press('Escape');
    await pageB.waitForTimeout(300);

    // --- 3.2 PERDIÇÃO (before, during, after) ---
    const unstableBeforeDoom = await pageB.locator('#unstable').innerText();
    await pageB.screenshot({ path: path.join(SHOTS, '31a-perdicao-antes.png') });
    await openEventosTools();
    await pageB.locator('dialog [data-cmd="event"][data-v="doom"]').click();
    await pageB.waitForTimeout(350);
    const doomObst = await pageB.evaluate(() => ({
      cenaMapa: document.body.classList.contains('cenaMapa'),
      modalOpen: !!document.querySelector('dialog[open]'),
      modalOpacity: getComputedStyle(document.querySelector('dialog')).opacity,
      modalPointerEvents: getComputedStyle(document.querySelector('dialog')).pointerEvents,
    }));
    await pageB.waitForTimeout(1600);
    await pageB.screenshot({ path: path.join(SHOTS, '31b-perdicao-durante.png') });
    const doomCena = await waitClearCena(pageB, 25000);
    await pageB.waitForTimeout(500);
    if (await pageB.locator('dialog[open]').count()) await pageB.keyboard.press('Escape');
    await pageB.waitForTimeout(300);
    const unstableAfterDoom = await pageB.locator('#unstable').innerText();
    await pageB.screenshot({ path: path.join(SHOTS, '31c-perdicao-depois.png') });
    report.dynamicFeedback.perdicao = { obstructionCheck: doomObst, cenaTiming: doomCena, unstableBeforeDoom, unstableAfterDoom };
    report.modalObstruction.repeat1_clue = clueObst;
    report.modalObstruction.repeat2_doom = doomObst;

    // --- 3.3 ANOMALIA (before, during, after via Peças e marcadores) ---
    await pageB.screenshot({ path: path.join(SHOTS, '32a-anomalia-antes.png') });
    await pageB.locator('[data-cmd="menu"][data-v="tools"]').click();
    await pageB.waitForTimeout(200);
    await pageB.locator('#menu-tools [data-cmd="open"][data-v="tokens"]').click();
    await pageB.waitForSelector('dialog[open]');
    await pageB.locator('#type').selectOption('Anomalia');
    await pageB.locator('dialog [data-cmd="token"]').click();
    await pageB.waitForTimeout(350);
    const anomObst = await pageB.evaluate(() => ({
      cenaMapa: document.body.classList.contains('cenaMapa'),
      modalOpen: !!document.querySelector('dialog[open]'),
      modalOpacity: getComputedStyle(document.querySelector('dialog')).opacity,
    }));
    await pageB.waitForTimeout(1600);
    await pageB.screenshot({ path: path.join(SHOTS, '32b-anomalia-durante.png') });
    const anomCena = await waitClearCena(pageB, 25000);
    await pageB.waitForTimeout(500);
    if (await pageB.locator('dialog[open]').count()) await pageB.keyboard.press('Escape');
    await pageB.waitForTimeout(300);
    await pageB.screenshot({ path: path.join(SHOTS, '32c-anomalia-depois.png') });
    report.dynamicFeedback.anomalia = { obstructionCheck: anomObst, cenaTiming: anomCena };
    report.modalObstruction.repeat3_anomaly = anomObst;

    // --- 3.4 EXPLOSÃO DE PORTAIS (before, during, after + check #unstable & last event discard!) ---
    const unstableBeforeBurst = await pageB.locator('#unstable').innerText();
    await pageB.screenshot({ path: path.join(SHOTS, '33a-explosao-antes.png') });
    await openEventosTools();
    await pageB.locator('dialog [data-cmd="event"][data-v="burst"]').click();
    await pageB.waitForTimeout(1800);
    await pageB.screenshot({ path: path.join(SHOTS, '33b-explosao-durante.png') });
    const burstCena = await waitClearCena(pageB, 28000);
    await pageB.waitForTimeout(600);
    if (await pageB.locator('dialog[open]').count()) await pageB.keyboard.press('Escape');
    await pageB.waitForTimeout(400);
    const unstableAfterBurst = await pageB.locator('#unstable').innerText();
    await pageB.screenshot({ path: path.join(SHOTS, '33c-explosao-depois.png') });
    // Open #unstable modal after burst to inspect exact state of last event discard!
    await pageB.locator('#unstable button').click();
    await pageB.waitForSelector('dialog[open]');
    await pageB.waitForTimeout(400);
    const unstableModalAfterBurst = (await pageB.locator('dialog').innerText()).replace(/\s+/g, ' ').trim();
    await pageB.screenshot({ path: path.join(SHOTS, '33d-unstable-modal-pos-explosao.png') });
    await pageB.keyboard.press('Escape');
    await pageB.waitForTimeout(300);
    report.dynamicFeedback.explosaoPortais = {
      cenaTiming: burstCena,
      unstableBeforeBurst,
      unstableAfterBurst,
      unstableModalAfterBurst,
    };

    // --- 3.5 MOVIMENTO & MONSTRO 3D ---
    // Move Clara to an adjacent space via piece modal
    await pageB.screenshot({ path: path.join(SHOTS, '34a-movimento-antes.png') });
    await pageB.locator('[data-cmd="menu"][data-v="tools"]').click();
    await pageB.locator('#menu-tools [data-cmd="open"][data-v="tokens"]').click();
    await pageB.waitForSelector('dialog[open]');
    await pageB.locator('dialog [data-cmd="piece"][data-v="p0"]').click();
    await pageB.waitForTimeout(300);
    const moveSpotOpts = await pageB.locator('dialog select option').allTextContents();
    if (moveSpotOpts.length > 1) {
      await pageB.locator('dialog select').first().selectOption({ index: 1 });
      await pageB.locator('dialog button.primary').first().click();
      await pageB.waitForTimeout(800);
      await pageB.screenshot({ path: path.join(SHOTS, '34b-movimento-durante.png') });
      await pageB.waitForTimeout(1600);
      await pageB.screenshot({ path: path.join(SHOTS, '34c-movimento-depois.png') });
    }
    if (await pageB.locator('dialog[open]').count()) await pageB.keyboard.press('Escape');

    // Finalize video recording for Room B
    const videoPathObj = await pageB.video().path();
    await ctxB.close();
    const targetVideo = path.join(VIDEOS, 'efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm');
    try {
      renameSync(videoPathObj, targetVideo);
      report.videos.push('videos/efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm');
    } catch {
      report.videos.push(path.basename(videoPathObj));
    }

  } finally {
    if (browser) await browser.close();
    srv.child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 800));
    report.serverStopped = srv.child.exitCode !== null || srv.child.killed;
    report.serverStderr = srv.stderr().slice(0, 1000);
  }

  writeFileSync(REPORT, JSON.stringify(report, null, 2), 'utf8');
  console.log('Wrote report:', REPORT);
  console.log('Errors:', JSON.stringify(report.errors));
  console.log('Modal obstruction:', JSON.stringify(report.modalObstruction));
  console.log('Dynamic feedback:', JSON.stringify(report.dynamicFeedback));
  console.log('Invalid moves:', JSON.stringify(report.invalidMoves));
  console.log('Videos:', JSON.stringify(report.videos));
}

main().catch((err) => { console.error(err); process.exit(1); });
