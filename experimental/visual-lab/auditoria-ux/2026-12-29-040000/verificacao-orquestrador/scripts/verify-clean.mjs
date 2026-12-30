import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, appendFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { createRequire } from 'node:module';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const OUT = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/verificacao-orquestrador');
const DB_PATH = path.join(OUT, 'db/clean-repro.sqlite');
const SHOTS = path.join(OUT, 'shots');
const REPORT = path.join(OUT, 'report');
const SERVER_LOG = path.join(REPORT, 'server-clean.log');
mkdirSync(path.dirname(DB_PATH), { recursive: true });
mkdirSync(SHOTS, { recursive: true });
mkdirSync(REPORT, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));

const PARTY = [
  { name: 'Clara', hero: 'agnes-baker' },
  { name: 'Bruno', hero: 'tommy-muldoon' },
  { name: 'Helena', hero: 'stella-clark' },
  { name: 'Lucas', hero: 'mark-harrigan' },
  { name: 'Sofia', hero: 'diana-stanley' },
  { name: 'Mateus', hero: 'rex-murphy' },
];
const FORBIDDEN = ['nathaniel-cho', 'bob-jenkins'];

function parseRgb(str) {
  const m = String(str).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
}
function relLum({ r, g, b }) {
  const f = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(fg, bg) {
  const l1 = relLum(fg), l2 = relLum(bg);
  return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}
function parseHexOrRgb(s) {
  s = s.trim();
  const h = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (h) {
    const x = h[1].length === 3 ? h[1].split('').map((c) => c + c).join('') : h[1];
    return { r: parseInt(x.slice(0, 2), 16), g: parseInt(x.slice(2, 4), 16), b: parseInt(x.slice(4, 6), 16), a: 1 };
  }
  return parseRgb(s);
}
function intersectArea(a, b) {
  if (!a || !b) return 0;
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  if (x1 <= x0 || y1 <= y0) return 0;
  return Math.round((x1 - x0) * (y1 - y0));
}

function startServer(dbPath) {
  writeFileSync(SERVER_LOG, '');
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
        resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/`, stdout: () => out, stderr: () => err });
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

async function wsGuestJoin(port, code, name, hero) {
  const { default: WS } = await import('file:///C:/Users/levya/Documents/Arkham%20Experimental/node_modules/ws/index.js');
  return new Promise((resolve, reject) => {
    const ws = new WS(`ws://127.0.0.1:${port}/mesa`, { origin: `http://127.0.0.1:${port}` });
    let welcomed = false;
    let heroSent = false;
    let closed = false;
    const notices = [];
    const timer = setTimeout(() => reject(new Error(`WS guest timeout for ${name}`)), 10000);
    ws.on('open', () => {
      ws.send(JSON.stringify({ a: 'join', code, name, protocol: 1 }));
    });
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.error) notices.push(m.error);
      if (m.welcome && !welcomed) {
        welcomed = true;
      }
      if (welcomed && !heroSent && m.patch?.players) {
        heroSent = true;
        ws.send(JSON.stringify({ a: 'hero', hero }));
        clearTimeout(timer);
        resolve({
          name,
          hero,
          notices,
          close: () => { if (!closed) { closed = true; ws.close(); } },
        });
      }
    });
    ws.on('error', (err) => {
      if (!heroSent) { clearTimeout(timer); reject(err); }
    });
  });
}

async function waitBusyClear(page, timeoutMs = 25000) {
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

async function attachErrorTracking(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text().slice(0, 200));
  });
  page.on('pageerror', (err) => {
    bucket.pageErrors.push(String(err).slice(0, 200));
  });
  page.on('response', (res) => {
    if (res.status() >= 400) bucket.httpErrors.push({ status: res.status(), url: res.url().replace(/\?.*$/, '') });
  });
}

async function createRoomViaUi(page, url, playerName, scenario = 'approach_of_azathoth') {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Criar partida/i }).click();
  await page.locator('#name').fill(playerName);
  await page.locator('#scenario').selectOption(scenario);
  await page.getByRole('button', { name: /^Criar sala$/i }).click();
  await page.waitForSelector('.lobby');
  const code = await page.evaluate(() => {
    const m = document.body.innerText.match(/Sala\s+([A-Z0-9]{6,16})/i);
    return m ? m[1] : null;
  });
  if (!code) throw new Error('Room code not found in lobby');
  return code;
}

async function joinRoomViaUi(page, url, code, playerName, hero) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Entrar em partida/i }).click();
  await page.locator('#name').fill(playerName);
  await page.locator('#code').fill(code);
  await page.getByRole('button', { name: /^Entrar$/i }).click();
  await page.waitForSelector('.lobby');
  await page.locator(`button[data-cmd="choose"][data-v="${hero}"]`).click();
  await page.waitForTimeout(200);
}

async function selectHeroIfNeeded(page, hero) {
  const btn = page.locator(`button[data-cmd="choose"][data-v="${hero}"]`);
  if (await btn.count()) {
    const cls = await btn.getAttribute('class') || '';
    if (!cls.includes('active')) await btn.click();
  }
}

async function main() {
  const results = {
    meta: {
      script: 'verify-clean.mjs',
      generatedAt: new Date().toISOString(),
      mode: 'clean-room diagnostic-only',
      urlMode: '/',
      party: PARTY,
      excludedHeroes: FORBIDDEN,
      scenario: 'approach_of_azathoth',
    },
    env: {},
    errors: { consoleErrors: [], pageErrors: [], httpErrors: [] },
    V01: null,
    V02: null,
    V03: null,
    V04: null,
    V05: null,
    V06: null,
    V07_peek: null,
    cleanup: {},
  };

  let srv;
  let browser;
  const wsGuests = [];
  let ctxClara, ctxBruno, ctxHelena, ctxV05;

  try {
    srv = await startServer(DB_PATH);
    await new Promise((r) => setTimeout(r, 300));
    const dbExists = existsSync(DB_PATH);
    results.meta.dbCreatedBeforeRoom = dbExists;
    results.meta.dbPath = 'db/clean-repro.sqlite';
    results.meta.port = srv.port;
    if (!dbExists) throw new Error('SQLite file was not created before creating room!');

    const wsUrl = srv.url.replace('http://', 'ws://');

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
    });

    const mkCtx = async (vp = { width: 1920, height: 1080 }) => {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await attachErrorTracking(page, results.errors);
      return { ctx, page };
    };

    const c0 = await mkCtx({ width: 1920, height: 1080 });
    ctxClara = c0.ctx;
    const clara = c0.page;

    const c1 = await mkCtx({ width: 1920, height: 1080 });
    ctxBruno = c1.ctx;
    const bruno = c1.page;

    const c2 = await mkCtx({ width: 1920, height: 1080 });
    ctxHelena = c2.ctx;
    const helena = c2.page;

    // Create room with Clara (agnes-baker)
    const code = await createRoomViaUi(clara, srv.url, PARTY[0].name, 'approach_of_azathoth');
    await selectHeroIfNeeded(clara, PARTY[0].hero);

    // Collect environment info
    results.env = await clara.evaluate(() => {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      return {
        nodeVersion: null,
        userAgent: navigator.userAgent,
        devicePixelRatio: window.devicePixelRatio,
        webglVersion: gl ? gl.getParameter(gl.VERSION) : 'none',
        webglVendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : 'unknown',
        webglRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
      };
    });
    results.env.nodeVersion = process.version;
    results.env.browserVersion = browser.version();

    // Join Bruno and Helena via real browser UI
    await joinRoomViaUi(bruno, srv.url, code, PARTY[1].name, PARTY[1].hero);
    await joinRoomViaUi(helena, srv.url, code, PARTY[2].name, PARTY[2].hero);

    // Join Lucas, Sofia, Mateus via native WS to fill all 6 seats without burning 6 GPU contexts
    for (const member of PARTY.slice(3)) {
      const g = await wsGuestJoin(srv.port, code, member.name, member.hero);
      wsGuests.push(g);
    }
    await clara.waitForTimeout(500);

    // Verify all 6 seats in lobby
    const lobbyParty = await clara.evaluate(() => {
      const t = document.querySelector('.multiSeatBar')?.innerText || '';
      const avatars = [...document.querySelectorAll('.lobby .avatar, .lobby [data-cmd="player"]')].map((e) => e.innerText.trim());
      return { multiBar: t.slice(0, 120), avatars };
    });
    results.meta.lobbyParty = lobbyParty;
    results.meta.expansionsDefaultChecked = await clara.locator('#expanded').isChecked();

    // ========================
    // V-04: Lobby Iniciar partida in 1366x768, 1920x1080, 2560x1440
    // ========================
    const v04 = {};
    for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440]]) {
      await clara.setViewportSize({ width: w, height: h });
      await clara.waitForTimeout(250);
      const info = await clara.evaluate(() => {
        const btn = document.querySelector('button[data-cmd="start"]');
        const cb = document.querySelector('#expanded')?.closest('label') || document.querySelector('#expanded');
        const row = btn?.parentElement;
        const r = btn?.getBoundingClientRect();
        const cr = cb?.getBoundingClientRect();
        const rr = row?.getBoundingClientRect();
        return {
          viewport: { w: window.innerWidth, h: window.innerHeight },
          startBtn: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), text: btn.innerText.trim() } : null,
          checkboxLabel: cr ? { x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height) } : null,
          row: rr ? { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) } : null,
          fullyBelowFold: r ? r.y >= window.innerHeight : null,
          partiallyBelowFold: r ? r.bottom > window.innerHeight : null,
          docScrollH: document.documentElement.scrollHeight,
          clientH: document.documentElement.clientHeight,
        };
      });
      v04[`${w}x${h}`] = info;
      await clara.screenshot({ path: path.join(SHOTS, `v04-lobby-${w}.png`), fullPage: false });
    }
    results.V04 = v04;
    await clara.setViewportSize({ width: 1920, height: 1080 });
    await clara.waitForTimeout(200);

    // Start the game (normal click after scrolling into view)
    await clara.locator('button[data-cmd="start"]').scrollIntoViewIfNeeded();
    await clara.locator('button[data-cmd="start"]').click();
    await Promise.all([
      clara.waitForSelector('#tray', { timeout: 20000 }),
      bruno.waitForSelector('#tray', { timeout: 20000 }),
      helena.waitForSelector('#tray', { timeout: 20000 }),
    ]);
    await clara.waitForTimeout(2200);
    await waitBusyClear(clara);
    await waitBusyClear(bruno);
    await waitBusyClear(helena);

    // Check if Helena has initial setup decision ("A Trabalho") — perfect moment to measure V-07 #peek WITH "Aguardando Helena" pill visible!
    const resolveWaitPeek = async () => {
      const measurePeek = async (page, who, w, h) => {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(300);
        await waitBusyClear(page);
        // Ensure any open waiting modal is closed via Esc so we hover hand card normally
        if (await page.locator('#modal[open]').count()) {
          await page.keyboard.press('Escape');
          await page.waitForTimeout(200);
        }
        const handCard = page.locator('#tray .strip>button').first();
        if (!(await handCard.count())) return { who, viewport: `${w}x${h}`, handCardFound: false };
        await handCard.hover();
        await page.waitForTimeout(600);
        const data = await page.evaluate(() => {
          const rectOf = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return null;
            return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
          };
          const peek = document.querySelector('#peek');
          const peekOn = peek?.classList.contains('on') || false;
          const unstable = document.querySelector('#unstable');
          const vistaBtn = [...document.querySelectorAll('button')].find((b) => /^Vista/i.test((b.innerText || '').trim()));
          const meuLocalBtn = [...document.querySelectorAll('button')].find((b) => /Meu local/i.test((b.innerText || '').trim()));
          const waitingEl = [...document.querySelectorAll('button, .wait, .pill, #last *, span, p, div')].find((el) =>
            el.children.length === 0 && /Aguardando\s+\S+/i.test((el.textContent || '').trim()) &&
            el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
          );
          const waitingBtn = waitingEl?.closest('button, .wait, .pill, .status, .badge, .rumor') || waitingEl;
          return {
            peekOn,
            peekRect: rectOf(peek),
            unstableRect: rectOf(unstable),
            vistaRect: rectOf(vistaBtn),
            meuLocalRect: rectOf(meuLocalBtn),
            waitingText: waitingEl?.textContent?.trim() || null,
            waitingRect: rectOf(waitingEl),
            waitingBoxRect: rectOf(waitingBtn),
          };
        });
        const calc = (target) => {
          if (!data.peekRect || !target) return { overlapPx2: 0, targetAreaPx2: 0, pctOfTarget: 0 };
          const ov = intersectArea(data.peekRect, target);
          const area = target.w * target.h;
          return { overlapPx2: ov, targetAreaPx2: area, pctOfTarget: area ? +((ov / area) * 100).toFixed(1) : 0 };
        };
        data.intersections = {
          unstable: calc(data.unstableRect),
          vista: calc(data.vistaRect),
          meuLocal: calc(data.meuLocalRect),
          waitingText: calc(data.waitingRect),
          waitingBox: calc(data.waitingBoxRect),
        };
        return { who, viewport: `${w}x${h}`, handCardFound: true, ...data };
      };

      const peekResults = {};
      for (const [w, h] of [[1920, 1080], [1366, 768]]) {
        const pBruno = await measurePeek(bruno, 'Bruno', w, h);
        await bruno.screenshot({ path: path.join(SHOTS, `v07-peek-${w}.png`), fullPage: false });
        await bruno.mouse.move(10, 10);
        await bruno.waitForTimeout(200);
        const pClara = await measurePeek(clara, 'Clara', w, h);
        await clara.mouse.move(10, 10);
        await clara.waitForTimeout(200);
        peekResults[`${w}x${h}`] = { bruno: pBruno, clara: pClara };
      }
      await clara.setViewportSize({ width: 1920, height: 1080 });
      await bruno.setViewportSize({ width: 1920, height: 1080 });
      return peekResults;
    };

    // Wait briefly if waiting pill is shown during Helena's "A Trabalho"
    const initialQuestionMeta = await helena.evaluate(() => ({
      modalOpen: !!document.querySelector('#modal[open]'),
      modalTitle: document.querySelector('#modal h2, #modal header')?.innerText?.trim() || '',
    }));
    results.meta.initialHelenaQuestion = initialQuestionMeta;

    // Measure V-07 #peek NOW while "Aguardando Helena" pill is active!
    results.V07_peek = await resolveWaitPeek();

    // Now resolve any initial setup question (e.g., Helena "A Trabalho") via normal UI clicks
    const resolvePendingDecisions = async () => {
      for (let round = 0; round < 4; round++) {
        let resolvedAny = false;
        for (const p of [clara, bruno, helena]) {
          const isOpen = await p.locator('#modal[open]').count();
          if (!isOpen) continue;
          const answerBtn = p.locator('#modal button[data-cmd="pick"], #modal button[data-cmd="answer"]').first();
          if (await answerBtn.count()) {
            await answerBtn.click();
            await p.waitForTimeout(400);
            resolvedAny = true;
          } else {
            await p.keyboard.press('Escape');
            await p.waitForTimeout(200);
          }
        }
        if (!resolvedAny) break;
      }
    };
    await resolvePendingDecisions();
    await waitBusyClear(clara);
    await waitBusyClear(bruno);
    await waitBusyClear(helena);

    // ========================
    // V-06: Multiplayer DEF-C04 + mixed label + simultaneous Pedir a vez
    // ========================
    const readTurnUi = async (page, label) => page.evaluate((who) => {
      const endBtn = [...document.querySelectorAll('button')].find((b) => /Encerrar turno/i.test(b.innerText || ''));
      const turnText = document.querySelector('#turnBanner, .turnBanner, #actionBar, .turnPill, #last')?.innerText || '';
      const allBanner = [...document.querySelectorAll('header, #top, #dock, #tray, #actionBar, .turnState, .turnBar, #turn')]
        .map((e) => (e.innerText || '').trim())
        .join(' | ');
      const matchMixed = allBanner.match(/Vez de [^\n|·]+ · \d+ de \d+ ações? livres?/i)?.[0] ||
        allBanner.match(/Vez de [^\n|]+/i)?.[0] || null;
      const reqBtn = document.querySelector('button[data-cmd="requestTurn"]');
      const waitingPill = [...document.querySelectorAll('*')].find((el) =>
        el.children.length === 0 && /^Aguardando\s+\S+/i.test((el.textContent || '').trim())
      );
      return {
        who,
        endBtn: endBtn ? {
          text: endBtn.innerText.trim(),
          disabled: endBtn.disabled,
          className: endBtn.className,
          visible: endBtn.getBoundingClientRect().width > 0 && endBtn.getBoundingClientRect().height > 0,
        } : null,
        mixedTurnLabel: matchMixed,
        actionCountText: document.querySelector('.actionCount')?.innerText?.trim() || null,
        requestTurnBtn: reqBtn ? { text: reqBtn.innerText.trim(), disabled: reqBtn.disabled } : null,
        waitingPillText: waitingPill ? waitingPill.textContent.trim() : null,
        noticeText: document.querySelector('#notice')?.innerText?.trim() || '',
      };
    }, label);

    const v06Before = {
      clara: await readTurnUi(clara, 'Clara'),
      bruno: await readTurnUi(bruno, 'Bruno'),
      helena: await readTurnUi(helena, 'Helena'),
    };

    // Click Encerrar turno on Bruno (non-turn) and Helena (non-turn)
    const clickEndTurnNonOwner = async (page, who) => {
      const btn = page.locator('button', { hasText: /Encerrar turno/i }).first();
      if (!(await btn.count())) return { who, found: false };
      const disabled = await btn.isDisabled();
      if (disabled) return { who, found: true, disabled: true, clicked: false };
      await btn.click();
      await page.waitForTimeout(350);
      const notice = (await page.locator('#notice').innerText().catch(() => '')).trim();
      return { who, found: true, disabled: false, clicked: true, notice };
    };
    const endClickBruno = await clickEndTurnNonOwner(bruno, 'Bruno');
    const endClickHelena = await clickEndTurnNonOwner(helena, 'Helena');

    // Simultaneous Pedir a vez (Bruno + Helena)
    const brunoReqBtn = bruno.locator('button[data-cmd="requestTurn"]').first();
    const helenaReqBtn = helena.locator('button[data-cmd="requestTurn"]').first();
    const canSimultaneous = (await brunoReqBtn.count()) > 0 && (await helenaReqBtn.count()) > 0;
    let simultaneousReq = { executed: false };
    if (canSimultaneous) {
      await Promise.all([brunoReqBtn.click(), helenaReqBtn.click()]);
      await clara.waitForTimeout(600);
      const readAfter = async (page) => page.evaluate(() => ({
        notice: document.querySelector('#notice')?.innerText?.trim() || '',
        bodyMatch: (document.body.innerText.match(/[^\n]*(pediu a vez|Pedir a vez|Ceder|Recusar)[^\n]*/gi) || []).slice(0, 12),
      }));
      const claraAfter = await readAfter(clara);
      const brunoAfter = await readAfter(bruno);
      const helenaAfter = await readAfter(helena);
      // Open timeline on Clara to inspect log duplicate name
      await clara.locator('button[data-cmd="open"][data-v="timeline"]').first().click().catch(async () => {
        await clara.locator('button[data-cmd="open"][data-v="admin"]').click();
        await clara.waitForTimeout(150);
        await clara.locator('button[data-cmd="open"][data-v="timeline"]').click();
      });
      await clara.waitForTimeout(300);
      const logLines = await clara.evaluate(() => {
        return [...document.querySelectorAll('#modal li, #modal .logEntry, #modal p, #modal div')]
          .map((e) => (e.innerText || '').trim())
          .filter((t) => t.length < 120 && /pediu a vez/i.test(t))
          .slice(0, 10);
      });
      await clara.keyboard.press('Escape');
      await clara.waitForTimeout(200);
      simultaneousReq = {
        executed: true,
        claraAfter,
        brunoAfter,
        helenaAfter,
        claraTimelinePediuAVez: [...new Set(logLines)],
      };
      // Refuse the active request cleanly so game returns to normal state
      const refuseBtn = clara.locator('button[data-cmd="answerTurnRequest"][data-v="no"]').first();
      if (await refuseBtn.count()) {
        await refuseBtn.click();
        await clara.waitForTimeout(300);
      }
    }
    results.V06 = {
      before: v06Before,
      endTurnClickBruno: endClickBruno,
      endTurnClickHelena: endClickHelena,
      simultaneousTurnRequest: simultaneousReq,
    };

    // ========================
    // V-02: Contrast in restricted .actionPopover (Defender without doom)
    // ========================
    await waitBusyClear(clara);
    let poppedAction = null;
    for (const act of ['Defender', 'Analisar', 'Evadir', 'Trocar']) {
      const chip = clara.locator(`.actionChip.restricted button[data-cmd="expandAction"][data-v="${act}"]`);
      if (await chip.count()) {
        await chip.click();
        poppedAction = act;
        break;
      }
    }
    if (!poppedAction) {
      const anyRestricted = clara.locator('.actionChip.restricted button[data-cmd="expandAction"]').first();
      if (await anyRestricted.count()) {
        poppedAction = await anyRestricted.getAttribute('data-v');
        await anyRestricted.click();
      }
    }
    await clara.waitForTimeout(350);
    const v02 = await clara.evaluate(() => {
      const pop = document.querySelector('.actionPopover');
      if (!pop) return { found: false };
      const execBtn = pop.querySelector('button[data-cmd="quickAction"]');
      if (!execBtn) return { found: true, execFound: false };
      const cs = getComputedStyle(execBtn);
      const warnEl = pop.querySelector('.popWarn');
      return {
        found: true,
        execFound: true,
        popoverText: pop.innerText.trim(),
        warningText: warnEl?.innerText?.trim() || '',
        execText: execBtn.innerText.trim(),
        execDisabled: execBtn.disabled,
        execClassName: execBtn.className,
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        backgroundImage: cs.backgroundImage,
        borderColor: cs.borderColor,
        opacity: cs.opacity,
        rect: execBtn.getBoundingClientRect().toJSON(),
      };
    });
    if (v02.execFound) {
      const fg = parseRgb(v02.color);
      const bgStops = [...(v02.backgroundImage || '').matchAll(/rgba?\([^)]+\)|#[0-9a-f]{3,6}/gi)].map((m) => parseHexOrRgb(m[0])).filter(Boolean);
      const stopContrasts = bgStops.map((bg) => ({ bg, ratio: contrastRatio(fg, bg) }));
      const avgBg = bgStops.length
        ? {
            r: Math.round(bgStops.reduce((s, c) => s + c.r, 0) / bgStops.length),
            g: Math.round(bgStops.reduce((s, c) => s + c.g, 0) / bgStops.length),
            b: Math.round(bgStops.reduce((s, c) => s + c.b, 0) / bgStops.length),
          }
        : parseRgb(v02.backgroundColor);
      v02.computedContrast = {
        action: poppedAction,
        fgParsed: fg,
        bgStops: bgStops,
        stopRatios: stopContrasts.map((x) => x.ratio),
        minRatio: stopContrasts.length ? Math.min(...stopContrasts.map((x) => x.ratio)) : null,
        maxRatio: stopContrasts.length ? Math.max(...stopContrasts.map((x) => x.ratio)) : null,
        avgBgContrast: avgBg && fg ? contrastRatio(fg, avgBg) : null,
        midBgColorContrast: parseRgb(v02.backgroundColor)?.a > 0 && fg ? contrastRatio(fg, parseRgb(v02.backgroundColor)) : null,
      };
    }
    await clara.screenshot({ path: path.join(SHOTS, 'v02-popover-contraste.png'), fullPage: false });
    results.V02 = v02;
    // Close popover
    const closePop = clara.locator('.actionPopover .popHead button').first();
    if (await closePop.count()) await closePop.click();
    await clara.waitForTimeout(150);

    // ========================
    // V-03: Zoomed card (.reader.zoomed img.read) in 1366x768, 1920x1080, 2560x1440
    // ========================
    await waitBusyClear(clara);
    // Open Baralhos -> Vitrine card (or Unstable event card)
    const openZoomableCard = async (page) => {
      // Switch to Vitrine tab in #tray and click the first card (962x1492 with Ampliar button)
      await page.locator('#tray button[data-cmd="tab"][data-v="Vitrine"]').click();
      await page.waitForTimeout(300);
      const cardBtn = page.locator('#tray .strip>button[data-cmd="card"]').first();
      if (await cardBtn.count()) {
        await cardBtn.click();
        await page.waitForTimeout(600);
      }
      let zoomBtn = page.locator('#modal button[data-cmd="zoom"]');
      if (!(await zoomBtn.count())) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        await page.locator('#unstable button[data-cmd="open"][data-v="unstable"]').click();
        await page.waitForTimeout(500);
        zoomBtn = page.locator('#modal button[data-cmd="zoom"]');
      }
      return (await zoomBtn.count()) > 0;
    };

    const hasZoomCard = await openZoomableCard(clara);
    const v03 = { hasZoomCard, viewports: {} };
    if (hasZoomCard) {
      await clara.locator('#modal button[data-cmd="zoom"]').click();
      await clara.waitForTimeout(400);
      for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440]]) {
        await clara.setViewportSize({ width: w, height: h });
        await clara.waitForTimeout(300);
        const m = await clara.evaluate(() => {
          const modal = document.querySelector('#modal');
          const img = modal?.querySelector('.reader.zoomed img.read, img.read');
          const mr = modal.getBoundingClientRect();
          const ir = img?.getBoundingClientRect();
          const zoomBtn = modal.querySelector('button[data-cmd="zoom"]');
          const allBtns = [...modal.querySelectorAll('button')].filter((b) => {
            const s = getComputedStyle(b);
            return s.display !== 'none' && s.visibility !== 'hidden';
          });
          const btnDetails = allBtns.map((b) => {
            const br = b.getBoundingClientRect();
            const inView = br.bottom <= mr.bottom + 1 && br.top >= mr.top - 1;
            const completelyBelow = br.top >= mr.bottom - 1;
            return {
              text: (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40),
              cmd: b.dataset.cmd || '',
              y: Math.round(br.y),
              bottom: Math.round(br.bottom),
              inView,
              completelyBelow,
              outsideFold: !inView,
            };
          });
          return {
            isZoomedClass: !!modal.querySelector('.reader.zoomed'),
            zoomBtnTextAfterClick: zoomBtn?.innerText?.trim() || null,
            modalRect: { x: Math.round(mr.x), y: Math.round(mr.y), w: Math.round(mr.width), h: Math.round(mr.height), bottom: Math.round(mr.bottom) },
            modalClientH: modal.clientHeight,
            modalScrollH: modal.scrollHeight,
            imgNatural: img ? `${img.naturalWidth}x${img.naturalHeight}` : null,
            imgRect: ir ? { x: Math.round(ir.x), y: Math.round(ir.y), w: Math.round(ir.width), h: Math.round(ir.height), bottom: Math.round(ir.bottom) } : null,
            totalButtons: btnDetails.length,
            outsideFoldCount: btnDetails.filter((b) => b.outsideFold).length,
            completelyBelowCount: btnDetails.filter((b) => b.completelyBelow).length,
            buttons: btnDetails,
          };
        });
        v03.viewports[`${w}x${h}`] = m;
        await clara.screenshot({ path: path.join(SHOTS, `v03-zoom-${w}.png`), fullPage: false });
      }
      await clara.setViewportSize({ width: 1920, height: 1080 });
      await clara.keyboard.press('Escape');
      await clara.waitForTimeout(250);
    }
    results.V03 = v03;

    // Note: V-07 #peek was already measured while "Aguardando Helena" pill was active.
    await clara.setViewportSize({ width: 1920, height: 1080 });
    await bruno.setViewportSize({ width: 1920, height: 1080 });

    // ========================
    // V-01: .cenaMapa blocking open modal (Baralhos/Mito) during doom/burst event
    // ========================
    await waitBusyClear(clara);
    // Open Peças e marcadores? Wait: if we open Mito or Baralhos on Clara, we can trigger doom on Bruno? No, Clara is host!
    // Even better: open Baralhos/Mito on BRUNO (real viewer!) while Clara adds a Doom token via Peças e marcadores,
    // OR open Mito on Clara and use WS guest/host action? No, we want real UI action by host!
    // On Bruno open Baralhos (or Mito); on Clara (host) open Ferramentas -> Peças e marcadores -> add Perdição!
    // Let's also check if Clara's own modal blocks when host advances or adds doom.
    const openModalDecksOrMyth = async (page, which = 'myth') => {
      if (which === 'myth') {
        await page.locator('#top button[data-cmd="open"][data-v="myth"]').click();
      } else {
        await page.locator('#top button[data-cmd="menu"][data-v="tools"]').click();
        await page.waitForTimeout(150);
        await page.locator('#menu-tools button[data-cmd="open"][data-v="decks"]').click();
      }
      await page.waitForSelector('#modal[open]', { timeout: 5000 });
    };

    // Start observer on Bruno (1920x1080)
    await openModalDecksOrMyth(bruno, 'myth');
    await bruno.waitForTimeout(400);
    await bruno.evaluate(() => {
      window.__v01 = {
        samples: [],
        t0: performance.now(),
        stop: false,
      };
      const tick = () => {
        if (window.__v01.stop) return;
        const modal = document.querySelector('#modal');
        const cs = modal ? getComputedStyle(modal) : null;
        window.__v01.samples.push({
          t: Math.round(performance.now() - window.__v01.t0),
          cenaMapa: document.body.classList.contains('cenaMapa'),
          cenaCheia: document.body.classList.contains('cenaCheia'),
          modalOpen: !!modal?.open,
          opacity: cs?.opacity || null,
          pointerEvents: cs?.pointerEvents || null,
        });
        setTimeout(tick, 30);
      };
      tick();
    });

    // Clara (host) opens Ferramentas -> Peças e marcadores and adds a Perdição token
    await clara.locator('button[data-cmd="menu"][data-v="tools"]').click();
    await clara.waitForTimeout(150);
    await clara.locator('button[data-cmd="open"][data-v="tokens"]').click();
    await clara.waitForSelector('#modal[open]', { timeout: 5000 });
    await clara.locator('#type').selectOption('Perdição');
    await clara.locator('button[data-cmd="token"]').click();

    // Wait for cenaMapa to appear on Bruno (up to 4s)
    let cenaMapaAppeared = false;
    const waitStart = Date.now();
    while (Date.now() - waitStart < 4500) {
      cenaMapaAppeared = await bruno.evaluate(() => document.body.classList.contains('cenaMapa'));
      if (cenaMapaAppeared) break;
      await bruno.waitForTimeout(40);
    }

    let normalClickResult = null;
    if (cenaMapaAppeared) {
      await bruno.waitForTimeout(250);
      await bruno.screenshot({ path: path.join(SHOTS, 'v01-cenamapa-modal.png'), fullPage: false });
      const midState = await bruno.evaluate(() => {
        const m = document.querySelector('#modal');
        const cs = getComputedStyle(m);
        return {
          cenaMapa: document.body.classList.contains('cenaMapa'),
          cenaCheia: document.body.classList.contains('cenaCheia'),
          modalOpen: m.open,
          opacity: cs.opacity,
          pointerEvents: cs.pointerEvents,
        };
      });
      // Attempt a NORMAL click (no force: true) on a button inside #modal
      const innerBtn = bruno.locator('#modal button').first();
      const tClick0 = Date.now();
      let clickError = null;
      let clickSucceeded = false;
      try {
        await innerBtn.click({ timeout: 1200 });
        clickSucceeded = true;
      } catch (e) {
        clickError = String(e.message || e).split('\n').slice(0, 4).join(' | ');
      }
      normalClickResult = { midState, clickSucceeded, clickElapsedMs: Date.now() - tClick0, clickError };
    }

    // Wait until animation finishes completely + 800ms margin
    await waitBusyClear(bruno, 20000);
    await bruno.waitForTimeout(800);
    const v01Samples = await bruno.evaluate(() => {
      window.__v01.stop = true;
      return window.__v01.samples;
    });
    const mapaOn = v01Samples.filter((s) => s.cenaMapa);
    const cheiaOn = v01Samples.filter((s) => s.cenaCheia);
    const mapaDurMs = mapaOn.length ? mapaOn.at(-1).t - mapaOn[0].t : 0;
    const cheiaDurMs = cheiaOn.length ? cheiaOn.at(-1).t - cheiaOn[0].t : 0;
    const minOpacity = mapaOn.length ? Math.min(...mapaOn.map((s) => parseFloat(s.opacity ?? '1'))) : null;
    const hadPointerEventsNone = mapaOn.some((s) => s.pointerEvents === 'none');
    results.V01 = {
      trigger: 'host Clara adds Perdição token via Peças e marcadores while Bruno has Mito modal open',
      cenaMapaAppeared,
      cenaMapaDurationMs: mapaDurMs,
      cenaCheiaDurationMs: cheiaDurMs,
      tailExtraMs: mapaOn.length && cheiaOn.length ? mapaDurMs - cheiaDurMs : null,
      minModalOpacityDuringCenaMapa: minOpacity,
      modalPointerEventsNoneDuringCenaMapa: hadPointerEventsNone,
      normalClickDuringCenaMapa: normalClickResult,
      sampleCount: v01Samples.length,
    };

    // Close modals and close Bruno/Helena contexts so V-05 runs on a clean isolated single GPU context
    await clara.keyboard.press('Escape');
    await bruno.keyboard.press('Escape');
    await helena.keyboard.press('Escape');
    await ctxBruno.close(); ctxBruno = null;
    await ctxHelena.close(); ctxHelena = null;
    for (const g of wsGuests) g.close();
    wsGuests.length = 0;

    // ========================
    // V-05: motion='off' (gl.clear in 3.5s idle + active CSS animations) & figures='eco' with quality='high'
    // ========================
    // Extract Clara's session localStorage so we can open a fresh isolated context with normal URL / and passive observers from t=0
    const claraStorage = await clara.evaluate(() => {
      const out = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        out[k] = localStorage.getItem(k);
      }
      return out;
    });
    await ctxClara.close(); ctxClara = null;

    // Create fresh isolated context for V-05 with CDP cache disabled so all .glb requests are logged
    ctxV05 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const v05Page = await ctxV05.newPage();
    await attachErrorTracking(v05Page, results.errors);
    const cdp = await ctxV05.newCDPSession(v05Page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

    const glbRequests = [];
    v05Page.on('request', (req) => {
      const u = req.url();
      if (/\.glb(\?|$)/i.test(u)) {
        glbRequests.push(new URL(u).pathname);
      }
    });

    // Passive WebGL clear counter injected before app scripts run (read-only instrumentation)
    await v05Page.addInitScript(() => {
      window.__v05 = { active: false, glClears: 0, glDraws: 0 };
      for (const Proto of [globalThis.WebGL2RenderingContext?.prototype, globalThis.WebGLRenderingContext?.prototype]) {
        if (!Proto) continue;
        const origClear = Proto.clear;
        if (origClear) {
          Proto.clear = function (...args) {
            if (window.__v05.active) window.__v05.glClears++;
            return origClear.apply(this, args);
          };
        }
        const origDrawEl = Proto.drawElements;
        if (origDrawEl) {
          Proto.drawElements = function (...args) {
            if (window.__v05.active) window.__v05.glDraws++;
            return origDrawEl.apply(this, args);
          };
        }
      }
    });

    // Navigate to origin first to set localStorage with saved room + settings (figures='eco', quality='high', motion='off')
    await v05Page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    await v05Page.evaluate((saved) => {
      for (const [k, v] of Object.entries(saved)) {
        localStorage.setItem(k, v);
      }
      localStorage.setItem('quality', 'high');
      localStorage.setItem('figures', 'eco');
      localStorage.setItem('motion', 'off');
    }, claraStorage);

    // Reload clean normal URL /
    glbRequests.length = 0;
    await v05Page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    // Resume room via UI if landed on home screen
    const onHome = await v05Page.locator('button[data-cmd="open"][data-v="resume"]').count();
    if (onHome) {
      await v05Page.locator('button[data-cmd="open"][data-v="resume"]').click();
      await v05Page.locator('#modal button[data-cmd="resume"]').first().click();
    }
    await v05Page.waitForSelector('#tray', { timeout: 20000 });
    // Confirm settings values directly via Configurações modal UI too
    await v05Page.waitForTimeout(3000);
    await waitBusyClear(v05Page);

    // Check actual UI values inside Configurações (inside Sala / admin modal)
    await v05Page.locator('#top button[data-cmd="open"][data-v="admin"]').click();
    await v05Page.waitForSelector('#modal[open]', { timeout: 5000 });
    await v05Page.locator('#modal button[data-cmd="open"][data-v="config"]').click();
    await v05Page.waitForSelector('#figures', { timeout: 5000 });
    const configUi = await v05Page.evaluate(() => ({
      figures: document.querySelector('#figures')?.value || null,
      motion: document.querySelector('#motion')?.value || null,
      stage: document.querySelector('#stage')?.value || null,
      cardFx: document.querySelector('#cardFx')?.value || null,
      scheduler: document.querySelector('#animationScheduler')?.value || null,
    }));
    // Set via real UI controls if needed
    if (configUi.figures !== 'eco') await v05Page.locator('#figures').selectOption('eco');
    if (configUi.motion !== 'off') await v05Page.locator('#motion').selectOption('off');
    await v05Page.locator('button[data-cmd="quality"][data-v="high"]').click().catch(() => {});
    const configUiAfter = await v05Page.evaluate(() => ({
      figures: document.querySelector('#figures')?.value || null,
      motion: document.querySelector('#motion')?.value || null,
    }));
    await v05Page.keyboard.press('Escape');
    await v05Page.waitForTimeout(600);

    // Measure gl.clear over 3.5 seconds idle with motion='off'
    await v05Page.evaluate(() => {
      window.__v05.glClears = 0;
      window.__v05.glDraws = 0;
      window.__v05.active = true;
    });
    await v05Page.waitForTimeout(3500);
    const idleMotionOff = await v05Page.evaluate(() => {
      window.__v05.active = false;
      return { glClears3500ms: window.__v05.glClears, glDraws3500ms: window.__v05.glDraws };
    });

    // Open Códice modal and inspect active CSS animations right after opening
    await v05Page.locator('button[data-cmd="open"][data-v="codex"]').first().click();
    await v05Page.waitForTimeout(60);
    const cssAnims = await v05Page.evaluate(() => {
      const anims = document.getAnimations({ subtree: true }).map((a) => ({
        name: a.animationName || a.transitionProperty || a.constructor?.name,
        target: a.effect?.target?.id || a.effect?.target?.tagName || '',
        playState: a.playState,
        duration: a.effect?.getComputedTiming?.().duration,
      }));
      const modal = document.querySelector('#modal');
      const mcs = modal ? getComputedStyle(modal) : null;
      return {
        activeAnims: anims,
        modalAnimationName: mcs?.animationName || null,
        modalTransition: mcs?.transition || null,
      };
    });
    await v05Page.keyboard.press('Escape');

    // Also wait 1.5s to ensure any late .glb loads are captured
    await v05Page.waitForTimeout(1500);
    const uniqueGlbs = [...new Set(glbRequests)];
    const palcoAgnesFaithful = uniqueGlbs.filter((p) => /investigadores\/.*agnes/i.test(p));
    const ecoGlbs = uniqueGlbs.filter((p) => /-eco/i.test(p));
    const nonEcoArtGlbs = uniqueGlbs.filter((p) => /^\/art\/.*\.glb$/i.test(p) && !/-eco/i.test(p));

    results.V05 = {
      configUiBefore: configUi,
      configUiAfter,
      idleMotionOff,
      cssAnimationsWhenOpeningModalWithMotionOff: cssAnims,
      glbRequestsTotal: glbRequests.length,
      uniqueGlbs,
      palcoAgnesFaithful,
      ecoGlbs,
      nonEcoArtGlbs,
      confirmedPalcoIgnoresFiguresEco: palcoAgnesFaithful.length > 0 && !palcoAgnesFaithful.some((p) => /eco/i.test(p)),
    };

    await ctxV05.close(); ctxV05 = null;
  } finally {
    for (const g of wsGuests) { try { g.close(); } catch {} }
    if (ctxClara) await ctxClara.close().catch(() => {});
    if (ctxBruno) await ctxBruno.close().catch(() => {});
    if (ctxHelena) await ctxHelena.close().catch(() => {});
    if (ctxV05) await ctxV05.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    results.cleanup.server = await stopServer(srv);
    // Verify 0 forbidden hero names in SQLite
    if (existsSync(DB_PATH)) {
      const buf = readFileSync(DB_PATH).toString('latin1');
      results.cleanup.forbiddenHeroMatchesInDb = Object.fromEntries(
        FORBIDDEN.map((h) => [h, (buf.match(new RegExp(h, 'g')) || []).length])
      );
    }
    writeFileSync(path.join(REPORT, 'v01-v06-peek.json'), JSON.stringify(results, null, 2));
    console.log('DONE verify-clean.mjs ->', path.join(REPORT, 'v01-v06-peek.json'));
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
