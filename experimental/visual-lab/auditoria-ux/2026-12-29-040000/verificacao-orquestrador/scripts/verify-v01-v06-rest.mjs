import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { createRequire } from 'node:module';

const ROOT = 'C:\\Users\\levya\\Documents\\Arkham Experimental';
const OUT = path.join(ROOT, 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/verificacao-orquestrador');
const DB_PATH = path.join(OUT, 'db/clean-v01-v06.sqlite');
const SHOTS = path.join(OUT, 'shots');
const REPORT = path.join(OUT, 'report');
const SERVER_LOG = path.join(REPORT, 'server-v01-v06.log');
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

function startServer(dbPath) {
  writeFileSync(SERVER_LOG, '');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server/main.js')], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: dbPath },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const timer = setTimeout(() => reject(new Error('Server timeout: ' + out + err)), 15000);
    child.stdout.on('data', (c) => {
      const s = c.toString();
      out += s;
      appendFileSync(SERVER_LOG, '[STDOUT] ' + s);
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ child, port: Number(m[1]), url: `http://127.0.0.1:${m[1]}/` });
      }
    });
    child.stderr.on('data', (c) => { const s = c.toString(); err += s; appendFileSync(SERVER_LOG, '[STDERR] ' + s); });
    child.on('exit', (code) => appendFileSync(SERVER_LOG, `[EXIT] code=${code}\n`));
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
    let lastState = {};
    ws.on('open', () => ws.send(JSON.stringify({ a: 'join', code, name, protocol: 1 })));
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.patch) Object.assign(lastState, m.patch);
      if (m.removed) for (const k of m.removed) delete lastState[k];
      if (m.welcome && !welcomed) welcomed = true;
      if (welcomed && !heroSent && m.patch?.players) {
        heroSent = true;
        ws.send(JSON.stringify({ a: 'hero', hero }));
        resolve({
          name,
          hero,
          ws,
          getState: () => lastState,
          answerFirstIfOwner: () => {
            const q = lastState.question;
            if (q && q.nonce && Array.isArray(q.options) && q.options.length) {
              const firstKey = q.options[0][0];
              ws.send(JSON.stringify({ a: 'answer', nonce: q.nonce, value: firstKey }));
              return { answered: true, title: q.title, choice: firstKey };
            }
            return { answered: false };
          },
          close: () => { if (!closed) { closed = true; ws.close(); } },
        });
      }
    });
    ws.on('error', (err) => { if (!heroSent) reject(err); });
  });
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

async function main() {
  const out = {
    meta: {
      script: 'verify-v01-v06-rest.mjs',
      generatedAt: new Date().toISOString(),
      mode: 'clean-room diagnostic-only',
      dbPath: 'db/clean-v01-v06.sqlite',
      party: PARTY.map(([name, hero]) => ({ name, hero })),
      excludedHeroes: FORBIDDEN,
    },
    errors: { consoleErrors: [], pageErrors: [], httpErrors: [] },
    questionsResolvedAtStart: [],
    V06: null,
    V01: null,
    cleanup: {},
  };

  let srv, browser, ctxC, ctxB, ctxH;
  const guests = [];
  try {
    srv = await startServer(DB_PATH);
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
    });
    const mk = async () => {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on('console', (m) => { if (m.type() === 'error') out.errors.consoleErrors.push(m.text().slice(0, 200)); });
      page.on('pageerror', (e) => out.errors.pageErrors.push(String(e).slice(0, 200)));
      page.on('response', (r) => { if (r.status() >= 400) out.errors.httpErrors.push({ status: r.status(), url: r.url().replace(/\?.*$/, '') }); });
      return { ctx, page };
    };
    ({ ctx: ctxC, page: globalThis.__clara } = await mk());
    ({ ctx: ctxB, page: globalThis.__bruno } = await mk());
    ({ ctx: ctxH, page: globalThis.__helena } = await mk());
    const clara = globalThis.__clara;
    const bruno = globalThis.__bruno;
    const helena = globalThis.__helena;

    // Clara creates room
    await clara.goto(srv.url, { waitUntil: 'domcontentloaded' });
    await clara.getByRole('button', { name: /Criar partida/i }).click();
    await clara.locator('#name').fill(PARTY[0][0]);
    await clara.locator('#scenario').selectOption('approach_of_azathoth');
    await clara.getByRole('button', { name: /^Criar sala$/i }).click();
    await clara.waitForSelector('.lobby');
    const code = await clara.evaluate(() => document.body.innerText.match(/Sala\s+([A-Z0-9]{6,16})/i)?.[1] || null);
    await clara.locator(`button[data-cmd="choose"][data-v="${PARTY[0][1]}"]`).click();

    // Bruno & Helena join via real UI
    for (const [page, [name, hero]] of [[bruno, PARTY[1]], [helena, PARTY[2]]]) {
      await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /Entrar em partida/i }).click();
      await page.locator('#name').fill(name);
      await page.locator('#code').fill(code);
      await page.getByRole('button', { name: /^Entrar$/i }).click();
      await page.waitForSelector('.lobby');
      await page.locator(`button[data-cmd="choose"][data-v="${hero}"]`).click();
    }
    // Lucas, Sofia, Mateus join via WS
    for (const [name, hero] of PARTY.slice(3)) {
      guests.push(await wsGuestJoin(srv.port, code, name, hero));
    }
    await clara.waitForTimeout(400);
    await clara.locator('button[data-cmd="start"]').scrollIntoViewIfNeeded();
    await clara.locator('button[data-cmd="start"]').click();
    await Promise.all([
      clara.waitForSelector('#tray', { timeout: 20000 }),
      bruno.waitForSelector('#tray', { timeout: 20000 }),
      helena.waitForSelector('#tray', { timeout: 20000 }),
    ]);
    await clara.waitTimeout?.(2000);
    await clara.waitForTimeout(2000);

    // Resolve ALL initial setup questions (UI clients + WS guests, e.g. Helena A Trabalho, Lucas, etc.)
    for (let round = 0; round < 10; round++) {
      let didSomething = false;
      for (const [name, p] of [['Clara', clara], ['Bruno', bruno], ['Helena', helena]]) {
        const pickBtn = p.locator('#modal[open] button[data-cmd="pick"], #modal[open] button[data-cmd="answer"]').first();
        if (await pickBtn.count()) {
          const title = await p.locator('#modal h2, #modal header').first().innerText().catch(() => '');
          await pickBtn.click();
          out.questionsResolvedAtStart.push({ who: name, title: title.trim() });
          await p.waitForTimeout(500);
          didSomething = true;
        }
      }
      for (const g of guests) {
        const res = g.answerFirstIfOwner();
        if (res.answered) {
          out.questionsResolvedAtStart.push({ who: g.name, ...res });
          await clara.waitForTimeout(500);
          didSomething = true;
        }
      }
      if (!didSomething) {
        const stillWaiting = await clara.evaluate(() => /Aguardando\s+/i.test(document.querySelector('#last')?.innerText || ''));
        if (!stillWaiting) break;
        await clara.waitForTimeout(400);
      }
    }
    // Close any lingering waiting modal
    for (const p of [clara, bruno, helena]) {
      if (await p.locator('#modal[open]').count()) {
        await p.keyboard.press('Escape');
        await p.waitForTimeout(200);
      }
    }
    await waitBusyClear(clara);
    await waitBusyClear(bruno);
    await waitBusyClear(helena);

    // === V-06: DEF-C04 + mixed label + simultaneous Pedir a vez ===
    const readUi = async (page, who) => page.evaluate((w) => {
      const endBtn = document.querySelector('button[data-cmd="next"]');
      const reqBtn = document.querySelector('button[data-cmd="requestTurn"]');
      const turnSmall = document.querySelector('#turnBox > small')?.innerText?.trim() || null;
      return {
        who: w,
        endBtn: endBtn ? { text: endBtn.innerText.trim(), disabled: endBtn.disabled, className: endBtn.className } : null,
        turnLabel: turnSmall,
        requestTurnVisible: !!reqBtn,
        requestTurnDisabled: reqBtn?.disabled ?? null,
        lastText: document.querySelector('#last')?.innerText?.trim() || '',
      };
    }, who);

    const v06Before = {
      clara: await readUi(clara, 'Clara'),
      bruno: await readUi(bruno, 'Bruno'),
      helena: await readUi(helena, 'Helena'),
    };

    // Click Encerrar turno on Bruno and Helena (non-turn players!)
    const clickEnd = async (page) => {
      await page.locator('button[data-cmd="next"]').click();
      await page.waitForTimeout(400);
      return (await page.locator('#notice').innerText().catch(() => '')).trim();
    };
    const endNoticeBruno = await clickEnd(bruno);
    const endNoticeHelena = await clickEnd(helena);

    // Simultaneous Pedir a vez from Bruno and Helena!
    const brunoReq = bruno.locator('button[data-cmd="requestTurn"]');
    const helenaReq = helena.locator('button[data-cmd="requestTurn"]');
    let simReq = { executed: false, reason: 'requestTurn button missing' };
    if ((await brunoReq.count()) && (await helenaReq.count())) {
      await Promise.all([brunoReq.click(), helenaReq.click()]);
      await clara.waitForTimeout(800);
      const snapshot = async (page) => page.evaluate(() => ({
        turnReqBox: document.querySelector('.turnReqBox')?.innerText?.trim() || null,
        turnOrderRow: document.querySelector('.turnOrderRow')?.innerText?.trim() || null,
        lastText: document.querySelector('#last')?.innerText?.trim() || '',
        notice: document.querySelector('#notice')?.innerText?.trim() || '',
      }));
      const claraAfter = await snapshot(clara);
      const brunoAfter = await snapshot(bruno);
      const helenaAfter = await snapshot(helena);

      // Open timeline on Clara to verify both log lines (and duplicated author name!)
      await clara.locator('#top button[data-cmd="open"][data-v="timeline"]').click();
      await clara.waitForTimeout(400);
      const logPediu = await clara.evaluate(() => {
        return [...document.querySelectorAll('#modal p, #modal li, #modal div')]
          .map((e) => (e.innerText || '').trim())
          .filter((t) => t.length < 140 && /pediu a vez/i.test(t) && !t.includes('\n'));
      });
      await clara.keyboard.press('Escape');
      await clara.waitForTimeout(200);

      simReq = {
        executed: true,
        claraAfter,
        brunoAfter,
        helenaAfter,
        timelinePediuLines: [...new Set(logPediu)],
        winnerShownToClara: claraAfter.turnReqBox,
        loserHasCancelBtn: {
          bruno: /Cancelar pedido/i.test(brunoAfter.turnOrderRow || ''),
          helena: /Cancelar pedido/i.test(helenaAfter.turnOrderRow || ''),
        },
        loserGotNotice: {
          bruno: brunoAfter.notice || null,
          helena: helenaAfter.notice || null,
        },
      };
      // Refuse request cleanly
      const refuse = clara.locator('button[data-cmd="answerTurnRequest"][data-v="no"]').first();
      if (await refuse.count()) await refuse.click();
      await clara.waitForTimeout(300);
    }

    out.V06 = {
      before: v06Before,
      endNoticeBruno,
      endNoticeHelena,
      simultaneousTurnRequest: simReq,
    };

    // === V-01: .cenaMapa blocking open modal (Baralhos/Mito) ===
    // Open Mito modal on BRUNO (1920x1080)
    await bruno.locator('#top button[data-cmd="open"][data-v="myth"]').click();
    await bruno.waitForSelector('#modal[open]', { timeout: 5000 });
    await bruno.waitForTimeout(400);

    // Start high-frequency sampler on Bruno
    await bruno.evaluate(() => {
      window.__v01 = { samples: [], t0: performance.now(), stop: false };
      const tick = () => {
        if (window.__v01.stop) return;
        const m = document.querySelector('#modal');
        const cs = m ? getComputedStyle(m) : null;
        window.__v01.samples.push({
          t: Math.round(performance.now() - window.__v01.t0),
          cenaMapa: document.body.classList.contains('cenaMapa'),
          cenaCheia: document.body.classList.contains('cenaCheia'),
          modalOpen: !!m?.open,
          opacity: cs ? parseFloat(cs.opacity) : null,
          pointerEvents: cs?.pointerEvents || null,
        });
        setTimeout(tick, 25);
      };
      tick();
    });

    // Clara (host) triggers a REAL Perdição token via Peças e marcadores
    await clara.locator('#top button[data-cmd="menu"][data-v="tools"]').click();
    await clara.waitForTimeout(150);
    await clara.locator('#menu-tools button[data-cmd="open"][data-v="tokens"]').click();
    await clara.waitForSelector('#modal[open]', { timeout: 5000 });
    await clara.locator('#type').selectOption('Perdição');
    await clara.locator('#modal button[data-cmd="token"]').click();

    // Poll until cenaMapa turns true on Bruno (up to 4s)
    let appeared = false;
    const tPoll = Date.now();
    while (Date.now() - tPoll < 4000) {
      appeared = await bruno.evaluate(() => document.body.classList.contains('cenaMapa'));
      if (appeared) break;
      await bruno.waitForTimeout(40);
    }

    let clickDuring = null;
    if (appeared) {
      await bruno.waitForTimeout(450); // wait past 0.35s opacity transition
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
      const targetBtn = bruno.locator('#modal button').first();
      const t0 = Date.now();
      let clickOk = false, errMsg = null;
      try {
        await targetBtn.click({ timeout: 1200 });
        clickOk = true;
      } catch (e) {
        errMsg = String(e.message || e).split('\n').slice(0, 5).join(' | ');
      }
      clickDuring = { midState, clickOk, elapsedMs: Date.now() - t0, errMsg };
    }

    await waitBusyClear(bruno, 20000);
    await bruno.waitForTimeout(600);
    const samples = await bruno.evaluate(() => {
      window.__v01.stop = true;
      return window.__v01.samples;
    });
    const mOn = samples.filter((s) => s.cenaMapa);
    const cOn = samples.filter((s) => s.cenaCheia);
    const mDur = mOn.length ? mOn.at(-1).t - mOn[0].t : 0;
    const cDur = cOn.length ? cOn.at(-1).t - cOn[0].t : 0;
    out.V01 = {
      trigger: 'Clara adds Perdição via Ferramentas > Peças while Bruno has Mito modal open (no pending question)',
      cenaMapaAppeared: appeared,
      cenaMapaDurationMs: mDur,
      cenaCheiaDurationMs: cDur,
      tailExtraMs: mOn.length && cOn.length ? mDur - cDur : null,
      minModalOpacityDuringCenaMapa: mOn.length ? Math.min(...mOn.map((s) => s.opacity ?? 1)) : null,
      modalPointerEventsNoneDuringCenaMapa: mOn.some((s) => s.pointerEvents === 'none'),
      normalClickDuringCenaMapa: clickDuring,
      sampleCount: samples.length,
    };

    // Also try a second trigger via Mythos draw if V-01 didn't appear via manual token
    if (!appeared) {
      await clara.keyboard.press('Escape');
      await clara.waitForTimeout(200);
      await clara.locator('#top button[data-cmd="open"][data-v="myth"]').click();
      await clara.waitForSelector('#modal[open]', { timeout: 5000 });
      const drawMythBtn = clara.locator('#modal button[data-cmd="myth"]').first();
      out.V01.fallbackMythBtnCount = await drawMythBtn.count();
      if (await drawMythBtn.count()) {
        await bruno.evaluate(() => {
          window.__v01b = { samples: [], t0: performance.now(), stop: false };
          const tick = () => {
            if (window.__v01b.stop) return;
            const m = document.querySelector('#modal');
            const cs = m ? getComputedStyle(m) : null;
            window.__v01b.samples.push({
              t: Math.round(performance.now() - window.__v01b.t0),
              cenaMapa: document.body.classList.contains('cenaMapa'),
              cenaCheia: document.body.classList.contains('cenaCheia'),
              modalOpen: !!m?.open,
              opacity: cs ? parseFloat(cs.opacity) : null,
              pointerEvents: cs?.pointerEvents || null,
            });
            setTimeout(tick, 25);
          };
          tick();
        });
        await drawMythBtn.click();
        const t2 = Date.now();
        let app2 = false;
        while (Date.now() - t2 < 4000) {
          app2 = await bruno.evaluate(() => document.body.classList.contains('cenaMapa'));
          if (app2) break;
          await bruno.waitForTimeout(40);
        }
        let click2 = null;
        if (app2) {
          await bruno.waitForTimeout(450);
          await bruno.screenshot({ path: path.join(SHOTS, 'v01-cenamapa-modal.png'), fullPage: false });
          const mid2 = await bruno.evaluate(() => {
            const m = document.querySelector('#modal');
            const cs = getComputedStyle(m);
            return { cenaMapa: document.body.classList.contains('cenaMapa'), cenaCheia: document.body.classList.contains('cenaCheia'), modalOpen: m.open, opacity: cs.opacity, pointerEvents: cs.pointerEvents };
          });
          const tb = bruno.locator('#modal button').first();
          const t0 = Date.now();
          let ok = false, err = null;
          try { await tb.click({ timeout: 1200 }); ok = true; } catch (e) { err = String(e.message || e).split('\n').slice(0, 5).join(' | '); }
          click2 = { midState: mid2, clickOk: ok, elapsedMs: Date.now() - t0, errMsg: err };
        }
        await waitBusyClear(bruno, 25000);
        await bruno.waitForTimeout(600);
        const s2 = await bruno.evaluate(() => { window.__v01b.stop = true; return window.__v01b.samples; });
        const m2 = s2.filter((s) => s.cenaMapa);
        const c2 = s2.filter((s) => s.cenaCheia);
        const md2 = m2.length ? m2.at(-1).t - m2[0].t : 0;
        const cd2 = c2.length ? c2.at(-1).t - c2[0].t : 0;
        out.V01.fallbackMythDraw = {
          cenaMapaAppeared: app2,
          cenaMapaDurationMs: md2,
          cenaCheiaDurationMs: cd2,
          tailExtraMs: m2.length && c2.length ? md2 - cd2 : null,
          minModalOpacityDuringCenaMapa: m2.length ? Math.min(...m2.map((s) => s.opacity ?? 1)) : null,
          modalPointerEventsNoneDuringCenaMapa: m2.some((s) => s.pointerEvents === 'none'),
          normalClickDuringCenaMapa: click2,
        };
      }
    }

  } finally {
    for (const g of guests) { try { g.close(); } catch {} }
    if (ctxC) await ctxC.close().catch(() => {});
    if (ctxB) await ctxB.close().catch(() => {});
    if (ctxH) await ctxH.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (srv) out.cleanup.server = await stopServer(srv);
    if (existsSync(DB_PATH)) {
      const buf = readFileSync(DB_PATH).toString('latin1');
      out.cleanup.forbiddenHeroMatchesInDb = Object.fromEntries(
        FORBIDDEN.map((h) => [h, (buf.match(new RegExp(h, 'g')) || []).length])
      );
    }
    writeFileSync(path.join(REPORT, 'v01-v06-rest.json'), JSON.stringify(out, null, 2));
    console.log('DONE verify-v01-v06-rest.mjs ->', path.join(REPORT, 'v01-v06-rest.json'));
  }
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
