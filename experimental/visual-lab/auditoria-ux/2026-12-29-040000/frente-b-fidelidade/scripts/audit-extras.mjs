import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade');
const DB = path.join(BASE, 'db/auxiliar-efeitos.sqlite');
const SHOTS = path.join(BASE, 'shots');
const REPORT = path.join(BASE, 'report/extras.json');
mkdirSync(SHOTS, { recursive: true });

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

function startServer(dbPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server/main.js')], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => reject(new Error('timeout')), 15000);
    child.stdout.on('data', (c) => {
      out += c.toString();
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) { clearTimeout(timer); resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/`, stderr: () => err }); }
    });
    child.stderr.on('data', (c) => { err += c.toString(); });
  });
}

async function createCleanRoom(port) {
  const { default: WebSocket } = await import('file:///C:/Users/levya/Documents/Arkham%20Experimental/node_modules/ws/index.js');
  const connect = () => new Promise((res, rej) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/mesa`, { origin: `http://127.0.0.1:${port}` });
    ws.on('open', () => res(ws)); ws.on('error', rej);
  });
  const call = (ws, msg, waitFor) => new Promise((res, rej) => {
    const h = (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.error) { ws.off('message', h); rej(new Error(m.error)); return; }
      if (waitFor(m)) { ws.off('message', h); res(m); }
    };
    ws.on('message', h); ws.send(JSON.stringify(msg));
  });
  const ws0 = await connect();
  const c = await call(ws0, { a: 'create', name: HEROES[0][0], scenario: 'approach_of_azathoth', protocol: 1 }, (m) => m.welcome?.code);
  const code = c.welcome.code, token = c.welcome.token;
  await call(ws0, { a: 'hero', hero: HEROES[0][1] }, (m) => m.patch);
  const others = [];
  for (let i = 1; i < HEROES.length; i++) {
    const ws = await connect(); others.push(ws);
    await call(ws, { a: 'join', code, name: HEROES[i][0], protocol: 1 }, (m) => m.welcome);
    await call(ws, { a: 'hero', hero: HEROES[i][1] }, (m) => m.patch);
  }
  await call(ws0, { a: 'start' }, (m) => m.patch?.status === 'game');
  for (const w of [ws0, ...others]) w.close();
  await new Promise((r) => setTimeout(r, 250));
  return { code, token };
}

const readRoom = (code) => { const db = new DatabaseSync(DB); const r = db.prepare('SELECT data FROM rooms WHERE code=?').get(code); db.close(); return JSON.parse(r.data); };
const writeRoom = (code, data) => { const db = new DatabaseSync(DB); db.prepare('UPDATE rooms SET data=?, updated=? WHERE code=?').run(JSON.stringify(data), Date.now(), code); db.close(); };

async function openSeat(page, url, code, token, name) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ code, token, name }) => {
    const v = JSON.parse(localStorage.getItem('rooms') || '{}');
    v[code] = { code, token, name };
    localStorage.setItem('rooms', JSON.stringify(v));
    localStorage.setItem('player', name);
  }, { code, token, name });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-cmd="open"][data-v="resume"]').click();
  await page.waitForSelector('dialog[open]');
  await page.locator(`dialog [data-cmd="resume"][data-v="${code}"]`).click();
  await page.waitForSelector('#world canvas', { timeout: 25000 });
  await page.waitForTimeout(3500);
}

async function main() {
  const out = { errors: { console: [], page: [], http: [] }, buscarClean: {}, zoom1366: null, move3d: {}, encounterDecision: {} };
  let srv = await startServer(DB);
  const { code, token } = await createCleanRoom(srv.port);
  srv.child.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 500));

  // Clear opening setup decision so tests run cleanly without Helena's setup question blocking
  const d = readRoom(code);
  d.game.steps = [];
  d.game.question = null;
  // Also place a real clue + clear monster for testing encounter & movement cleanly
  writeRoom(code, d);

  srv = await startServer(DB);
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-gl=angle'],
  });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') out.errors.console.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.errors.page.push(String(e).slice(0, 200)));
    await openSeat(page, srv.url, code, token, HEROES[0][0]);

    // 1. Clean "Buscar" cancel vs proceed consciously!
    const g0 = readRoom(code).game;
    await page.locator('[data-cmd="open"][data-v="findCard"]').click();
    await page.waitForSelector('#cardQuery');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    const gCancel = readRoom(code).game;
    await page.locator('[data-cmd="open"][data-v="findCard"]').click();
    await page.waitForSelector('#cardQuery');
    await page.locator('#cardQuery').fill('Abençoado');
    await page.waitForTimeout(350);
    await page.locator('dialog [data-cmd="retrieve"]').first().click();
    await page.waitForTimeout(700);
    const gProceed = readRoom(code).game;
    out.buscarClean = {
      logBefore: g0.log.length,
      logAfterCancel: gCancel.log.length,
      tableBefore: g0.table.length,
      tableAfterCancel: gCancel.table.length,
      logAfterProceed: gProceed.log.length,
      tableAfterProceed: gProceed.table.length,
      newLogEntries: gProceed.log.slice(0, 2).map((l) => l.text || l),
    };

    // 2. Encounter draw with choice/refusal!
    if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const encBtn = page.locator('[data-cmd="encounter"], button:has-text("Encontro")').first();
    out.encounterDecision.btnFound = await encBtn.count();
    await page.locator('[data-cmd="menu"][data-v="tools"]').click();
    await page.locator('#menu-tools [data-cmd="open"][data-v="decks"]').click();
    await page.waitForSelector('#deck');
    // Draw a Zona Norte encounter card and inspect it
    const znOpt = await page.locator('#deck option').allTextContents();
    out.encounterDecision.decksAvailable = znOpt.slice(0, 10);
    await page.keyboard.press('Escape');

    // 3. Movement animation (piece modal -> select destination -> click Mover -> capture during/after)
    await page.locator('[data-cmd="menu"][data-v="tools"]').click();
    await page.locator('#menu-tools [data-cmd="open"][data-v="tokens"]').click();
    await page.waitForSelector('dialog[open]');
    await page.locator('dialog [data-cmd="piece"][data-v="p0"]').click();
    await page.waitForTimeout(300);
    const pieceBtns = await page.locator('dialog button').allTextContents();
    const spotSelect = page.locator('dialog select').first();
    if (await spotSelect.count()) {
      const opts = await spotSelect.locator('option').allTextContents();
      out.move3d.from = readRoom(code).game.players[0].spot;
      const dest = opts.find((o) => o !== out.move3d.from) || opts[1];
      if (dest) {
        await spotSelect.selectOption({ label: dest });
        const moveBtn = page.locator('dialog button', { hasText: /Mover|Posicionar/i }).first();
        if (await moveBtn.count()) {
          await page.screenshot({ path: path.join(SHOTS, '34a-movimento-antes.png') });
          await moveBtn.click();
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(SHOTS, '34b-movimento-durante.png') });
          await page.waitForTimeout(1800);
          await page.screenshot({ path: path.join(SHOTS, '34c-movimento-depois.png') });
          out.move3d.to = readRoom(code).game.players[0].spot;
        }
      }
    }
    if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');

    // 4. 1366x768 .reader.zoomed regression on real Vitrine card
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(500);
    const vitTab = page.locator('#tray .tabs [data-cmd="tab"][data-v="Vitrine"]');
    if (await vitTab.count()) {
      await vitTab.click();
      await page.waitForTimeout(400);
      await page.locator('#tray .strip > button').first().click();
      await page.waitForSelector('dialog[open]');
      await page.waitForTimeout(300);
      const zBtn = page.locator('dialog [data-cmd="zoom"]');
      if (await zBtn.count()) {
        await zBtn.click();
        await page.waitForTimeout(350);
        out.zoom1366 = await page.evaluate(() => {
          const dlg = document.querySelector('dialog[open]');
          const img = dlg?.querySelector('img.read');
          const dr = dlg?.getBoundingClientRect();
          const ir = img?.getBoundingClientRect();
          const btns = [...(dlg?.querySelectorAll('button') || [])].map((b) => {
            const br = b.getBoundingClientRect();
            return { text: b.innerText.trim(), inView: br.top >= dr.top && br.bottom <= dr.bottom };
          });
          return {
            modalClientH: dlg?.clientHeight,
            modalScrollH: dlg?.scrollHeight,
            imgRender: ir ? [Math.round(ir.width), Math.round(ir.height)] : null,
            imgNatural: img ? [img.naturalWidth, img.naturalHeight] : null,
            zoomLabelAfter: dlg?.querySelector('[data-cmd="zoom"]')?.innerText?.trim(),
            totalBtns: btns.length,
            btnsOutOfView: btns.filter((b) => !b.inView).length,
          };
        });
        await page.screenshot({ path: path.join(SHOTS, '12-carta-ampliada-1366x768.png') });
      }
      await page.keyboard.press('Escape');
    }
    await ctx.close();
  } finally {
    await browser.close();
    srv.child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 600));
  }

  writeFileSync(REPORT, JSON.stringify(out, null, 2), 'utf8');
  console.log(JSON.stringify(out, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
