import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const BASE = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade');
const DB = path.join(BASE, 'db/clareza-ui.sqlite');
const SHOTS = path.join(BASE, 'shots');
const REPORT = path.join(BASE, 'report/clareza-ui.json');
mkdirSync(SHOTS, { recursive: true });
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

function startServer(dbPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server/main.js')], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => reject(new Error('Server start timeout: ' + out + ' / ' + err)), 15000);
    child.stdout.on('data', (chunk) => {
      out += chunk.toString();
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/`, stdout: () => out, stderr: () => err });
      }
    });
    child.stderr.on('data', (chunk) => { err += chunk.toString(); });
    child.on('exit', (code) => {
      if (!out.match(/http:\/\/127\.0\.0\.1:(\d+)/)) {
        clearTimeout(timer);
        reject(new Error(`Server exited early (${code}): ${err}`));
      }
    });
  });
}

// Luminance WCAG 2.1 helper
function parseRgb(str) {
  const m = String(str).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
}
function lum({ r, g, b }) {
  const f = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(fg, bg) {
  const l1 = lum(fg), l2 = lum(bg);
  return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}

async function waitNotBusy(page, timeout = 25000) {
  const t0 = Date.now();
  let blockedMs = 0;
  let wasBlocked = false;
  while (Date.now() - t0 < timeout) {
    const busy = await page.evaluate(() =>
      document.body.classList.contains('cenaMapa') || document.body.classList.contains('cenaCheia')
    );
    if (!busy) {
      if (wasBlocked) blockedMs = Date.now() - t0;
      return blockedMs;
    }
    wasBlocked = true;
    await page.waitForTimeout(250);
  }
  return Date.now() - t0;
}

async function measureImages(page, selector = 'img') {
  return page.evaluate((sel) => {
    return [...document.querySelectorAll(sel)]
      .map((img) => {
        const r = img.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return null;
        const src = img.currentSrc || img.src || '';
        return {
          alt: (img.alt || '').slice(0, 60),
          className: img.className || '',
          inModal: !!img.closest('dialog'),
          inTray: !!img.closest('#tray'),
          inUnstable: !!img.closest('#unstable'),
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
          renderW: Math.round(r.width),
          renderH: Math.round(r.height),
          scaleRatioX: img.naturalWidth ? +(r.width / img.naturalWidth).toFixed(2) : null,
          scaleRatioY: img.naturalHeight ? +(r.height / img.naturalHeight).toFixed(2) : null,
          aspectDrift: img.naturalWidth && img.naturalHeight && r.height
            ? +Math.abs((img.naturalWidth / img.naturalHeight) - (r.width / r.height)).toFixed(3)
            : null,
          isBlobOrData: src.startsWith('blob:') || src.startsWith('data:'),
          srcTag: src.startsWith('data:') ? 'data-url' : src.startsWith('blob:') ? 'blob-url' : src.split('/').pop()?.slice(0, 40),
        };
      })
      .filter(Boolean);
  }, selector);
}

async function auditAria(page) {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('button, [role="button"], select, input, textarea, a[href]')];
    const missing = [];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const text = (el.innerText || el.textContent || '').trim();
      const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '';
      const title = el.getAttribute('title') || '';
      const ph = el.getAttribute('placeholder') || '';
      const label = el.id ? document.querySelector(`label[for="${el.id}"]`)?.innerText?.trim() : el.closest('label')?.innerText?.trim();
      if (!text && !aria && !title && !ph && !label) {
        missing.push({
          tag: el.tagName,
          id: el.id || '',
          className: el.className || '',
          cmd: el.dataset.cmd || '',
          v: el.dataset.v || '',
          rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        });
      }
      // Also flag single-glyph buttons with no aria-label
      if (text && text.length <= 2 && /^[×✕☰?−+\-✦▲▼◄►↻↺]+$/.test(text) && !aria && !title) {
        missing.push({
          tag: el.tagName,
          glyphOnly: text,
          id: el.id || '',
          className: el.className || '',
          cmd: el.dataset.cmd || '',
          v: el.dataset.v || '',
          rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        });
      }
    }
    return missing;
  });
}

async function auditSkillContrast(page) {
  const data = await page.evaluate(() => {
    const btn = document.querySelector('.skillCtrl button:not([disabled])') || document.querySelector('.skillCtrl button');
    if (!btn) return null;
    const cs = getComputedStyle(btn);
    let bg = null, el = btn;
    while (el) {
      const b = getComputedStyle(el).backgroundColor;
      if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') { bg = b; break; }
      el = el.parentElement;
    }
    return { text: btn.textContent, color: cs.color, opacity: +cs.opacity, bg: bg || 'rgb(11, 20, 22)', disabled: btn.disabled };
  });
  if (!data) return null;
  const fg = parseRgb(data.color), bg = parseRgb(data.bg);
  if (!fg || !bg) return data;
  // Effective fg blended with bg by opacity
  const eff = {
    r: Math.round(fg.r * data.opacity + bg.r * (1 - data.opacity)),
    g: Math.round(fg.g * data.opacity + bg.g * (1 - data.opacity)),
    b: Math.round(fg.b * data.opacity + bg.b * (1 - data.opacity)),
  };
  return { ...data, effectiveFg: eff, contrastRest: contrastRatio(eff, bg) };
}

async function main() {
  // Start isolated server
  const srv = await startServer(DB);
  console.log(`Server started at ${srv.url}, DB exists: ${existsSync(DB)}`);

  const report = {
    generatedAt: new Date().toISOString(),
    dbPath: DB,
    dbExistedAfterStart: existsSync(DB),
    scenario: 'approach_of_azathoth',
    heroes: HEROES.map(([name, hero]) => ({ name, hero })),
    env: {},
    expansionsOptionDefault: null,
    errors: { console: [], page: [], http4xx5xx: [] },
    checks: {},
    images: {},
    cardZoomRepeats: [],
    ariaMissing: {},
    skillContrast: {},
    keyboard: {},
    vistaUnstableOverlap: {},
    dragTest: {},
    blockedDuringSetupMs: [],
  };

  let browser;
  try {
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        '--use-gl=angle',
      ],
    });

    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') report.errors.console.push(msg.text().slice(0, 300));
    });
    page.on('pageerror', (err) => report.errors.page.push(String(err).slice(0, 300)));
    page.on('response', (res) => {
      if (res.status() >= 400) report.errors.http4xx5xx.push({ url: res.url().replace(srv.url, '/'), status: res.status() });
    });

    await page.goto(srv.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Probe env + WebGL renderer
    report.env = await page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      let renderer = 'unavailable', vendor = 'unavailable', glVersion = 'none';
      if (gl) {
        glVersion = gl.getParameter(gl.VERSION);
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) {
          renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
          vendor = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL);
        }
      }
      return {
        userAgent: navigator.userAgent,
        chromeVersion: (navigator.userAgent.match(/Chrome\/([\d.]+)/) || [])[1] || 'unknown',
        devicePixelRatio: window.devicePixelRatio,
        viewport: [innerWidth, innerHeight],
        webglVersion: glVersion,
        webglVendor: vendor,
        webglRenderer: renderer,
      };
    });
    console.log('ENV:', JSON.stringify(report.env));

    // Create private room via UI (host = Clara / agnes-baker)
    await page.locator('[data-cmd="open"][data-v="create"]').click();
    await page.locator('#name').fill(HEROES[0][0]);
    await page.locator('#scenario').selectOption('approach_of_azathoth');
    await page.locator('#connect button.primary').click();
    await page.waitForSelector('.party', { timeout: 10000 });
    await page.waitForTimeout(600);

    // Check expansions default checkbox state
    const expState = await page.evaluate(() => {
      const cb = document.querySelector('#expanded');
      const startBtn = document.querySelector('[data-cmd="start"]');
      const r = startBtn?.getBoundingClientRect();
      return {
        exists: !!cb,
        checked: !!cb?.checked,
        labelText: cb?.closest('label')?.innerText?.trim() || '',
        startBtnRect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), text: startBtn.innerText.trim() } : null,
        inViewport1080: r ? r.bottom <= innerHeight && r.right <= innerWidth && r.width > 0 : false,
      };
    });
    report.expansionsOptionDefault = expState;
    console.log('EXP_STATE:', JSON.stringify(expState));

    // Extract room code ONLY in memory (never write to report)
    const roomCode = await page.evaluate(() => {
      const m = document.body.innerText.match(/\b([A-F0-9]{10})\b/);
      return m ? m[1] : null;
    });

    // Pick host hero Agnes Baker
    await page.locator(`[data-cmd="choose"][data-v="${HEROES[0][1]}"]`).click();
    await page.waitForTimeout(400);

    // Capture lobby with 6 seats via 5 extra headless-light contexts or solo-multi?
    // Wait: let's add 5 other players via real browser contexts so all 6 seats exist & see full 6p table!
    // (Close extra contexts right after joining? No, keep just host page after joining so GPU stays fast,
    // actually let's join via WS in node with the exact roomCode in memory — wait, that tests real seats with zero GPU overhead!)
    const { default: WebSocket } = await import('file:///C:/Users/levya/Documents/Arkham%20Experimental/node_modules/ws/index.js');
    const joiners = [];
    for (let i = 1; i < HEROES.length; i++) {
      const [name, hero] = HEROES[i];
      const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/mesa`, { origin: `http://127.0.0.1:${srv.port}` });
      await new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('WS join timeout for ' + name)), 8000);
        ws.on('open', () => { ws.send(JSON.stringify({ a: 'join', code: roomCode, name, protocol: 1 })); });
        ws.on('message', (raw) => {
          const msg = JSON.parse(raw.toString());
          if (msg.error) { clearTimeout(t); rej(new Error(msg.error)); return; }
          if (msg.welcome) {
            ws.send(JSON.stringify({ a: 'hero', hero }));
            clearTimeout(t);
            setTimeout(res, 250);
          }
        });
        ws.on('error', (e) => { clearTimeout(t); rej(e); });
      });
      console.log(`Joined seat ${i}: ${name} (${hero})`);
      joiners.push(ws);
    }
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS, '01-lobby-1920x1080.png') });

    // Measure lobby Iniciar partida button after 6 players joined
    report.checks.lobbyStartBtn1920 = await page.evaluate(() => {
      const btn = document.querySelector('[data-cmd="start"]');
      const cb = document.querySelector('#expanded');
      const br = btn?.getBoundingClientRect();
      const cr = cb?.closest('label')?.getBoundingClientRect();
      return {
        btnRect: br ? { x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height), bottom: Math.round(br.bottom) } : null,
        btnText: btn?.innerText?.trim(),
        labelWidth: cr ? Math.round(cr.width) : null,
        belowFold: br ? br.bottom > innerHeight : null,
      };
    });

    // Start game! (normal click)
    await page.locator('[data-cmd="start"]').scrollIntoViewIfNeeded();
    await page.locator('[data-cmd="start"]').click();
    await page.waitForSelector('#world canvas', { timeout: 25000 });
    await page.waitForTimeout(5000); // let 3D stage & models load
    await waitNotBusy(page);

    // 1. Main table 1920x1080
    await page.screenshot({ path: path.join(SHOTS, '02-mesa-geral-1920x1080.png') });
    report.images.mesa1920 = await measureImages(page);
    report.ariaMissing.mesa1920 = await auditAria(page);
    report.skillContrast.rest1920 = await auditSkillContrast(page);

    // Check hover contrast on .skillCtrl button
    const skillBtn = page.locator('.skillCtrl button:not([disabled])').first();
    if (await skillBtn.count()) {
      await skillBtn.hover();
      await page.waitForTimeout(250);
      report.skillContrast.hover1920 = await auditSkillContrast(page);
      await page.mouse.move(960, 540);
      await page.waitForTimeout(200);
    }

    // 2. Top-down camera view ("Superior")
    await page.locator('[data-cmd="menu"][data-v="view"]').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOTS, '04-vista-drawer-1920x1080.png') });

    // Measure Vista drawer overlap on #unstable
    report.vistaUnstableOverlap['1920x1080'] = await page.evaluate(() => {
      const dr = document.querySelector('#menu-view')?.getBoundingClientRect();
      const un = document.querySelector('#unstable')?.getBoundingClientRect();
      if (!dr || !un) return null;
      const x1 = Math.max(dr.left, un.left), y1 = Math.max(dr.top, un.top);
      const x2 = Math.min(dr.right, un.right), y2 = Math.min(dr.bottom, un.bottom);
      const overlapW = Math.max(0, x2 - x1), overlapH = Math.max(0, y2 - y1);
      const overlapArea = Math.round(overlapW * overlapH);
      const unArea = Math.round(un.width * un.height);
      return {
        drawer: { x: Math.round(dr.x), y: Math.round(dr.y), w: Math.round(dr.width), h: Math.round(dr.height) },
        unstable: { x: Math.round(un.x), y: Math.round(un.y), w: Math.round(un.width), h: Math.round(un.height) },
        overlapArea,
        unstableArea: unArea,
        coveredPct: unArea ? +((overlapArea / unArea) * 100).toFixed(1) : 0,
      };
    });

    // Click Superior view
    const supBtn = page.locator('#menu-view [data-cmd="view"][data-v="top"]');
    if (await supBtn.count()) {
      await supBtn.click();
      await page.waitForTimeout(900);
    }
    await page.screenshot({ path: path.join(SHOTS, '03-mesa-superior-1920x1080.png') });

    // Switch back to Isometric / default view
    const isoBtn = page.locator('[data-cmd="menu"][data-v="view"]');
    if (await page.locator('#menu-view[hidden]').count()) await isoBtn.click();
    await page.waitForTimeout(200);
    const defBtn = page.locator('#menu-view [data-cmd="view"][data-v="iso"]');
    if (await defBtn.count()) await defBtn.click();
    if (!(await page.locator('#menu-view[hidden]').count())) await isoBtn.click();
    await page.waitForTimeout(700);

    // 3. Unstable space modal
    await page.locator('#unstable button').click();
    await page.waitForSelector('dialog[open]', { timeout: 5000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, '09-espaco-instavel-1920x1080.png') });
    report.images.unstableModal = await measureImages(page, 'dialog img');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // 4. Scenario & Codex (front and flip back)
    await page.locator('[data-cmd="open"][data-v="scenario"]').click();
    await page.waitForSelector('dialog[open]', { timeout: 5000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, '07-codice-lista-1920x1080.png') });

    // Open first codex/scenario card
    const codexCards = page.locator('dialog [data-cmd="card"]');
    const codexCount = await codexCards.count();
    report.checks.codexCardsInScenario = codexCount;
    if (codexCount > 0) {
      await codexCards.first().click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SHOTS, '07b-codice-frente-1920x1080.png') });
      report.images.codexFront = await measureImages(page, 'dialog img');
      // Try Flip (Virar) if available
      const flipBtn = page.locator('dialog [data-cmd="use"][data-v="flip"]');
      report.checks.codexFlipBtnPresent = await flipBtn.count();
      if (await flipBtn.count()) {
        await flipBtn.click();
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(SHOTS, '08-codice-verso-1920x1080.png') });
        report.images.codexBack = await measureImages(page, 'dialog img');
        // Flip back to keep state clean
        await flipBtn.click();
        await page.waitForTimeout(300);
      }
      // If there's a second card (scenario sheet), capture it too
      await page.locator('[data-cmd="open"][data-v="scenario"]').click().catch(() => {});
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      await page.locator('[data-cmd="open"][data-v="scenario"]').click();
      await page.waitForTimeout(300);
      const scenCards = page.locator('dialog [data-cmd="card"]');
      if ((await scenCards.count()) >= 2) {
        await scenCards.nth(1).click();
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(SHOTS, '08b-ficha-cenario-1920x1080.png') });
        report.images.scenarioSheet = await measureImages(page, 'dialog img');
      }
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // 5. Hand cards, Vitrine, hover peek, and Zoom (.reader.zoomed) repeat 2/2!
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#tray .tabs button')].map((b) => ({ v: b.dataset.v, text: b.innerText.trim() })));
    report.checks.trayTabs = tabs;

    // Measure Vitrine if tab exists
    const vitrineTab = page.locator('#tray .tabs [data-cmd="tab"][data-v="Vitrine"]');
    if (await vitrineTab.count()) {
      await vitrineTab.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SHOTS, '09b-vitrine-1920x1080.png') });
      report.images.vitrine = await measureImages(page, '#tray img');
      // Open a Vitrine card and check shop button / cost clarity
      const vitCard = page.locator('#tray .strip > button').first();
      if (await vitCard.count()) {
        await vitCard.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(SHOTS, '09c-vitrine-carta-1920x1080.png') });
        report.images.vitrineCardModal = await measureImages(page, 'dialog img');
        report.checks.vitrineCardText = await page.locator('dialog').innerText();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
      }
    }

    // Switch to Minha mão / Habilidades e bens
    const handTab = page.locator('#tray .tabs [data-cmd="tab"]').first();
    await handTab.click();
    await page.waitForTimeout(600);
    report.images.trayHand = await measureImages(page, '#tray img');

    // Also try hover peek on first card
    const firstCard = page.locator('#tray .strip > button').first();
    if (await firstCard.count()) {
      await firstCard.hover();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SHOTS, '10a-hover-peek-1920x1080.png') });
      report.checks.peekVisible = await page.evaluate(() => !!document.querySelector('#peek.on'));
      report.images.hoverPeek = await measureImages(page, '#peek img');
      // Click card to open reader modal
      await firstCard.click();
      await page.waitForSelector('dialog[open]', { timeout: 5000 });
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(SHOTS, '10-carta-modal-1920x1080.png') });
      report.images.cardModal1920 = await measureImages(page, 'dialog img');

      // Repeat Zoom regression test 2x at 1920x1080
      for (let attempt = 1; attempt <= 2; attempt++) {
        const zoomBtn = page.locator('dialog [data-cmd="zoom"]');
        if (!(await zoomBtn.count())) break;
        const labelBefore = (await zoomBtn.innerText()).trim();
        await zoomBtn.click();
        await page.waitForTimeout(350);
        const meas = await page.evaluate(() => {
          const dlg = document.querySelector('dialog[open]');
          const img = dlg?.querySelector('img.read');
          const dr = dlg?.getBoundingClientRect();
          const ir = img?.getBoundingClientRect();
          const btns = [...(dlg?.querySelectorAll('button') || [])].map((b) => {
            const br = b.getBoundingClientRect();
            return { text: b.innerText.trim(), cmd: b.dataset.cmd || '', inModalView: br.top >= dr.top && br.bottom <= dr.bottom, y: Math.round(br.y), bottom: Math.round(br.bottom) };
          });
          const zb = dlg?.querySelector('[data-cmd="zoom"]');
          return {
            hasZoomedClass: !!dlg?.querySelector('.reader.zoomed'),
            zoomLabelAfter: zb?.innerText?.trim() || '',
            modalClientH: dlg?.clientHeight,
            modalScrollH: dlg?.scrollHeight,
            modalTop: Math.round(dr?.top || 0),
            modalBottom: Math.round(dr?.bottom || 0),
            imgRender: ir ? { w: Math.round(ir.width), h: Math.round(ir.height), bottom: Math.round(ir.bottom) } : null,
            imgNatural: img ? { w: img.naturalWidth, h: img.naturalHeight } : null,
            totalBtns: btns.length,
            btnsOutOfView: btns.filter((b) => !b.inModalView).length,
            btnsSample: btns,
          };
        });
        report.cardZoomRepeats.push({ res: '1920x1080', attempt, labelBefore, ...meas });
        if (attempt === 1) await page.screenshot({ path: path.join(SHOTS, '11-carta-ampliada-1920x1080.png') });
        // Toggle back
        await page.locator('dialog [data-cmd="zoom"]').evaluate((el) => el.click());
        await page.waitForTimeout(250);
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }

    // Also open a card from "Baralhos" -> "Revelar" (e.g., an asset or spell) to check zoomed class on non-base card too
    await page.locator('[data-cmd="menu"][data-v="tools"]').click();
    await page.waitForTimeout(300);
    await page.locator('#menu-tools [data-cmd="open"][data-v="decks"]').click();
    await page.waitForSelector('dialog[open]', { timeout: 5000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, '13-baralhos-1920x1080.png') });
    // Draw a monster card or check if we can draw an encounter? Keep it clean: draw 1 item/asset or reveal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // 6. Test keyboard: Tab in Ferramentas drawer + Esc on .actionPopover + Esc on modal
    await page.locator('[data-cmd="menu"][data-v="tools"]').click();
    await page.waitForTimeout(250);
    const tabSeq = [];
    for (let t = 0; t < 6; t++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        return { tag: el?.tagName, text: (el?.innerText || '').trim().slice(0, 30), cmd: el?.dataset?.cmd || '', v: el?.dataset?.v || '', inDrawer: !!el?.closest('#menu-tools') };
      });
      tabSeq.push(info);
    }
    report.keyboard.tabAfterTools = tabSeq;
    // Close Ferramentas
    if (!(await page.locator('#menu-tools[hidden]').count())) {
      await page.locator('[data-cmd="menu"][data-v="tools"]').click();
    }
    await page.waitForTimeout(250);

    // Open an .actionPopover and press Escape
    const qBtn = page.locator('#actionBar .actionChip button[data-cmd="togglePop"], #actionBar button:has-text("?")').first();
    const popInfo = { foundTrigger: await qBtn.count() };
    if (popInfo.foundTrigger) {
      await qBtn.click();
      await page.waitForTimeout(300);
      popInfo.openBeforeEsc = await page.locator('.actionPopover').count();
      await page.screenshot({ path: path.join(SHOTS, '13b-action-popover-1920x1080.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      popInfo.openAfterEsc = await page.locator('.actionPopover').count();
      // Repeat once if failed
      if (popInfo.openAfterEsc > 0) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        popInfo.openAfterSecondEsc = await page.locator('.actionPopover').count();
      }
      // Close popover normally
      const xBtn = page.locator('.actionPopover .popHead button');
      if (await xBtn.count()) await xBtn.click();
    }
    report.keyboard.actionPopoverEsc = popInfo;

    // 7. Test camera drag & return to table
    const canvasBox = await page.locator('#world canvas').first().boundingBox();
    if (canvasBox) {
      const beforeShot = await page.locator('#world canvas').first().screenshot();
      const cx = canvasBox.x + canvasBox.width * 0.5;
      const cy = canvasBox.y + canvasBox.height * 0.45;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 140, cy - 40, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(450);
      const afterShot = await page.locator('#world canvas').first().screenshot();
      report.dragTest.cameraChanged = !beforeShot.equals(afterShot);
      report.dragTest.canvasBox = canvasBox;
    }

    // 8. Check 1366x768 spot checks!
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS, '05-mesa-1366x768.png') });
    report.skillContrast.rest1366 = await auditSkillContrast(page);
    report.ariaMissing.mesa1366 = await auditAria(page);

    // Check #top .players overflow at 1366x768
    report.checks.topOverflow1366 = await page.evaluate(() => {
      const top = document.querySelector('#top');
      const pl = document.querySelector('#top .players');
      return {
        topScrollW: top?.scrollWidth, topClientW: top?.clientWidth,
        playersScrollW: pl?.scrollWidth, playersClientW: pl?.clientWidth,
        playersOverflow: pl ? pl.scrollWidth > pl.clientWidth : false,
      };
    });

    // Vista drawer over #unstable at 1366x768
    await page.locator('[data-cmd="menu"][data-v="view"]').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOTS, '06-vista-unstable-1366x768.png') });
    report.vistaUnstableOverlap['1366x768'] = await page.evaluate(() => {
      const dr = document.querySelector('#menu-view')?.getBoundingClientRect();
      const un = document.querySelector('#unstable')?.getBoundingClientRect();
      if (!dr || !un) return null;
      const x1 = Math.max(dr.left, un.left), y1 = Math.max(dr.top, un.top);
      const x2 = Math.min(dr.right, un.right), y2 = Math.min(dr.bottom, un.bottom);
      const overlapArea = Math.round(Math.max(0, x2 - x1) * Math.max(0, y2 - y1));
      const unArea = Math.round(un.width * un.height);
      return {
        overlapArea,
        unstableArea: unArea,
        coveredPct: unArea ? +((overlapArea / unArea) * 100).toFixed(1) : 0,
      };
    });
    await page.locator('[data-cmd="menu"][data-v="view"]').click();
    await page.waitForTimeout(250);

    // Zoom regression at 1366x768
    const handCard1366 = page.locator('#tray .strip > button').first();
    if (await handCard1366.count()) {
      await handCard1366.click();
      await page.waitForSelector('dialog[open]', { timeout: 5000 });
      await page.waitForTimeout(350);
      const zBtn = page.locator('dialog [data-cmd="zoom"]');
      if (await zBtn.count()) {
        const labelBefore = (await zBtn.innerText()).trim();
        await zBtn.click();
        await page.waitForTimeout(350);
        const meas = await page.evaluate(() => {
          const dlg = document.querySelector('dialog[open]');
          const img = dlg?.querySelector('img.read');
          const dr = dlg?.getBoundingClientRect();
          const ir = img?.getBoundingClientRect();
          const btns = [...(dlg?.querySelectorAll('button') || [])].map((b) => {
            const br = b.getBoundingClientRect();
            return { text: b.innerText.trim(), inModalView: br.top >= dr.top && br.bottom <= dr.bottom };
          });
          return {
            hasZoomedClass: !!dlg?.querySelector('.reader.zoomed'),
            zoomLabelAfter: dlg?.querySelector('[data-cmd="zoom"]')?.innerText?.trim() || '',
            modalClientH: dlg?.clientHeight,
            modalScrollH: dlg?.scrollHeight,
            imgRender: ir ? { w: Math.round(ir.width), h: Math.round(ir.height) } : null,
            totalBtns: btns.length,
            btnsOutOfView: btns.filter((b) => !b.inModalView).length,
          };
        });
        report.cardZoomRepeats.push({ res: '1366x768', attempt: 1, labelBefore, ...meas });
        await page.screenshot({ path: path.join(SHOTS, '12-carta-ampliada-1366x768.png') });
      }
      await page.keyboard.press('Escape');
    }

    // Close extra WS joiners
    for (const ws of joiners) ws.close();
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
  console.log('Zoom repeats:', JSON.stringify(report.cardZoomRepeats));
  console.log('Vista/Unstable overlap:', JSON.stringify(report.vistaUnstableOverlap));
  console.log('Skill contrast:', JSON.stringify(report.skillContrast));
  console.log('Keyboard:', JSON.stringify(report.keyboard));
  console.log('Aria missing count 1920:', (report.ariaMissing.mesa1920 || []).length);
}

main().catch((err) => { console.error(err); process.exit(1); });
