import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..', '..')
const OUT_DIR = path.join(PROJECT_ROOT, 'artifacts', 'playwright-sessao-longa-raf30')
const DB_PATH = path.join(PROJECT_ROOT, 'artifacts', 'playwright-sessao-longa-raf30.sqlite')
const PORT = '4197'

// Escalação de 6 investigadores (Lote 2 eco promovido incluído: winifred + peter)
// Estritamente excluídos: bob-jenkins e nathaniel-cho
const HEROES = ['daniela-reyes', 'winifred-habbamock', 'peter-chamine', 'patrice-hathaway', 'zoey-samaras', 'agatha-crane']
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])
const VIEWPORT = { width: 1180, height: 760 }
const PROFILE = { latencyMs: 60, downloadMbps: 25, uploadMbps: 5, cpuSlowdown: 4 }

const percentile = (values, p) => {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.max(0, Math.ceil(s.length * p) - 1)]
}
const mean = values => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0)

function poseDelta(a, b) {
  if (!a?.pose || !b?.pose || a.pose.length !== b.pose.length) return null
  let maxD = 0
  for (let i = 0; i < a.pose.length; i++) {
    const d = Math.abs(a.pose[i] - b.pose[i])
    if (d > maxD) maxD = d
  }
  return +maxD.toFixed(6)
}

function startWebServer() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  if (fs.existsSync(DB_PATH)) fs.rmSync(DB_PATH, { force: true })
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(DB_PATH + suffix)) fs.rmSync(DB_PATH + suffix, { force: true })
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server', 'main.js')], {
      cwd: PROJECT_ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT, ARKHAM_DB: DB_PATH },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    const timer = setTimeout(() => { child.kill(); reject(new Error(`Server timeout: ${err}`)) }, 20000)
    child.stdout.on('data', chunk => {
      out += chunk.toString()
      const m = /(http:\/\/127\.0\.0\.1:\d+)/.exec(out)
      if (m) { clearTimeout(timer); resolve({ child, baseURL: m[1] }) }
    })
    child.stderr.on('data', chunk => { err += chunk.toString() })
    child.on('exit', code => { clearTimeout(timer); reject(new Error(`Server exited (${code}): ${err}`)) })
  })
}

const cmd = (page, c, v) => page.locator(`[data-cmd="${c}"]${v !== undefined ? `[data-v="${v}"]` : ''}`).first()
const click = async (page, c, v) => cmd(page, c, v).click()

async function dismissModal(page) {
  const isOpen = await page.evaluate(() => Boolean(document.getElementById('modal')?.open))
  if (!isOpen) return
  const closeBtn = page.locator('#modal [data-cmd="close"]')
  if ((await closeBtn.count()) > 0) {
    await closeBtn.first().click()
    await sleep(120)
  }
}

async function resolvePendingDecisions(pages) {
  const deadline = performance.now() + 10000
  let quietSince = performance.now()
  while (performance.now() < deadline && performance.now() - quietSince < 1000) {
    let acted = false
    for (const p of pages) {
      const isOpen = await p.evaluate(() => Boolean(document.getElementById('modal')?.open))
      if (!isOpen) {
        const pendingBtn = p.locator('#last [data-cmd="open"][data-v="decision"]')
        if ((await pendingBtn.count()) > 0) {
          const txt = (await pendingBtn.first().textContent())?.trim() || ''
          if (/Decisão pendente/i.test(txt)) {
            await pendingBtn.first().click()
            await sleep(200)
            acted = true
            quietSince = performance.now()
          }
        }
        continue
      }
      const picks = p.locator('#modal [data-cmd="pick"]')
      if ((await picks.count()) > 0) {
        await picks.first().click()
        await sleep(250)
        acted = true
        quietSince = performance.now()
      } else {
        const alloc = p.locator('#modal [data-cmd="allocate"]')
        if ((await alloc.count()) > 0) {
          await alloc.first().click()
          await sleep(250)
          acted = true
          quietSince = performance.now()
        } else {
          await dismissModal(p)
        }
      }
    }
    await sleep(acted ? 250 : 200)
  }
}

async function readPerfMetrics(cdp, page) {
  const { metrics } = await cdp.send('Performance.getMetrics')
  const map = Object.fromEntries(metrics.map(m => [m.name, m.value]))
  const renderStats = await page.evaluate(() => window.__arkhamTest?.renderStats() || null)
  return {
    jsHeapUsedMiB: +(map.JSHeapUsedSize / 1048576).toFixed(2),
    jsHeapTotalMiB: +(map.JSHeapTotalSize / 1048576).toFixed(2),
    domNodes: Math.round(map.Nodes || 0),
    eventListeners: Math.round(map.JSEventListeners || 0),
    calls: renderStats?.calls ?? null,
    scheduler: renderStats?.scheduler ?? null,
  }
}

async function attachProbe(page) {
  await page.evaluate(() => {
    window.__rafBench = { active: false, frames: [], cpuMs: [], timerSamples: 0, rafLinked: 0, negAnimToFrame: 0, lastAt: performance.now() }
    window.__arkhamTest.setRenderProbe((renderer, scene, camera, timing) => {
      const start = performance.now()
      renderer.render(scene, camera)
      const cpu = performance.now() - start
      const b = window.__rafBench
      if (b) {
        b.lastAt = performance.now()
        if (b.active) {
          b.frames.push(timing?.frameStartedAt ?? start)
          b.cpuMs.push(cpu)
          if (timing?.animation) {
            if (timing.animation.timerWaitMs !== null && timing.animation.timerWaitMs !== undefined) b.timerSamples++
            const diff = (timing.frameStartedAt ?? start) - timing.animation.finishedAt
            b.rafLinked++
            if (diff < 0) b.negAnimToFrame++
          }
        }
      }
    }, true)
  })
}

async function resetProbe(page) {
  await page.evaluate(() => {
    const b = window.__rafBench
    if (!b) return
    b.frames = []
    b.cpuMs = []
    b.timerSamples = 0
    b.rafLinked = 0
    b.negAnimToFrame = 0
    b.active = true
  })
}

async function stopAndCollectProbe(page) {
  return page.evaluate(() => {
    const b = window.__rafBench
    if (b) b.active = false
    return {
      frames: b?.frames?.slice() || [],
      cpuMs: b?.cpuMs?.slice() || [],
      timerSamples: b?.timerSamples ?? 0,
      rafLinked: b?.rafLinked ?? 0,
      negAnimToFrame: b?.negAnimToFrame ?? 0,
      renderStats: window.__arkhamTest?.renderStats() || {},
    }
  })
}

function summarizeSeat(raw, windowMs) {
  const ints = raw.frames.slice(1).map((t, i) => +(t - raw.frames[i]).toFixed(3))
  const spanMs = raw.frames.length > 1 ? +(raw.frames.at(-1) - raw.frames[0]).toFixed(1) : 0
  const fps = spanMs > 0 ? +(((raw.frames.length - 1) / (spanMs / 1000))).toFixed(2) : 0
  const totalCpuMs = +raw.cpuMs.reduce((a, b) => a + b, 0).toFixed(1)
  const effectiveSec = (spanMs > 0 ? spanMs : windowMs) / 1000
  return {
    frames: raw.frames.length,
    spanMs,
    fps,
    medianIntervalMs: +percentile(ints, 0.5).toFixed(2),
    p95IntervalMs: +percentile(ints, 0.95).toFixed(2),
    over50ms: ints.filter(x => x > 50).length,
    over50Pct: ints.length ? +((ints.filter(x => x > 50).length / ints.length) * 100).toFixed(2) : 0,
    medianCpuMs: +percentile(raw.cpuMs, 0.5).toFixed(2),
    p95CpuMs: +percentile(raw.cpuMs, 0.95).toFixed(2),
    renderMsPerSec: effectiveSec > 0 ? +(totalCpuMs / effectiveSec).toFixed(1) : 0,
    timerSamples: raw.timerSamples,
    rafLinked: raw.rafLinked,
    negAnimToFrame: raw.negAnimToFrame,
    calls: raw.renderStats?.calls ?? null,
    scheduler: raw.renderStats?.scheduler ?? null,
  }
}

function aggregatePhase(seats) {
  const active = seats.filter(s => s.frames > 1)
  return {
    seatCount: seats.length,
    meanFps: +mean(active.map(s => s.fps)).toFixed(2),
    minFps: active.length ? Math.min(...active.map(s => s.fps)) : 0,
    maxFps: active.length ? Math.max(...active.map(s => s.fps)) : 0,
    meanMedianIntMs: +mean(active.map(s => s.medianIntervalMs)).toFixed(2),
    meanP95IntMs: +mean(active.map(s => s.p95IntervalMs)).toFixed(2),
    maxP95IntMs: active.length ? Math.max(...active.map(s => s.p95IntervalMs)) : 0,
    meanOver50Pct: +mean(active.map(s => s.over50Pct)).toFixed(2),
    meanMedianCpuMs: +mean(active.map(s => s.medianCpuMs)).toFixed(2),
    meanRenderMsPerSec: +mean(active.map(s => s.renderMsPerSec)).toFixed(1),
    totalTimerSamples: seats.reduce((a, s) => a + s.timerSamples, 0),
    totalNegAnimToFrame: seats.reduce((a, s) => a + s.negAnimToFrame, 0),
    seats,
  }
}

async function run() {
  for (const h of HEROES) if (EXCLUDED.has(h)) throw new Error(`Excluded hero: ${h}`)
  const expectedFiles = HEROES.map(id => `${id}-r2-eco-anim.glb`).sort()
  const assetSizes = Object.fromEntries(expectedFiles.map(f => [f, fs.statSync(path.join(PROJECT_ROOT, 'private', 'art', f)).size]))
  const assetBytesPerClient = Object.values(assetSizes).reduce((a, b) => a + b, 0)

  fs.mkdirSync(OUT_DIR, { recursive: true })
  const { child, baseURL } = await startWebServer()
  let browser = null
  const contexts = []
  const pages = []
  const cdps = []
  const consoleErrors = []
  const pageErrors = []

  try {
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    } catch {
      browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    }

    for (let i = 0; i < HEROES.length; i++) {
      const ctx = await browser.newContext({ baseURL, viewport: VIEWPORT, reducedMotion: 'no-preference' })
      contexts.push(ctx)
      await ctx.addInitScript(() => {
        localStorage.figures = 'eco'
        localStorage.quality = 'high'
        localStorage.motion = 'on'
        localStorage.animationScheduler = 'raf30'
        localStorage.arkhamSound = 'off'
      })
      const page = await ctx.newPage()
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Performance.enable')
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditionsByRule', {
        matchedNetworkConditions: [{
          urlPattern: '',
          latency: PROFILE.latencyMs,
          downloadThroughput: PROFILE.downloadMbps * 125000,
          uploadThroughput: PROFILE.uploadMbps * 125000,
        }],
      })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: PROFILE.cpuSlowdown })
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push({ seat: i + 1, text: msg.text() }) })
      page.on('pageerror', err => pageErrors.push({ seat: i + 1, text: err.message }))
      pages.push(page)
      cdps.push(cdp)
    }

    console.log('STEP 1: Lobby 6 jogadores (eco + raf30)')
    let roomCode
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await p.goto('/?e2e&shadows=on')
      await click(p, 'open', i ? 'join' : 'create')
      await p.fill('#name', `Eco30 ${i + 1}`)
      if (i) await p.fill('#code', roomCode)
      await p.locator('#connect button').click()
      await p.locator('.lobby').waitFor({ state: 'visible', timeout: 25000 })
      if (!i) roomCode = new URL(p.url()).hash.slice(1)
      await click(p, 'choose', HEROES[i])
      await p.locator(`[data-cmd="choose"][data-v="${HEROES[i]}"].active`).waitFor({ timeout: 15000 })
    }
    await pages[0].screenshot({ path: path.join(OUT_DIR, '01-lobby-6p.png') })

    const startAt = performance.now()
    await click(pages[0], 'start')
    const loadResults = await Promise.all(pages.map(async (p, i) => {
      await p.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 180000 })
      const readyMs = +(performance.now() - startAt).toFixed(1)
      await p.locator('#top .avatar .live').nth(5).waitFor({ state: 'visible', timeout: 45000 })
      const glbs = await p.evaluate(() => performance.getEntriesByType('resource')
        .filter(e => e.name.endsWith('.glb'))
        .map(e => ({ name: new URL(e.name).pathname.split('/').at(-1), bytes: e.transferSize, durationMs: +e.duration.toFixed(1) })))
      const gotNames = glbs.map(x => x.name).sort()
      if (JSON.stringify(gotNames) !== JSON.stringify(expectedFiles)) {
        throw new Error(`Seat ${i + 1} unexpected GLBs: ${JSON.stringify(gotNames)} vs ${JSON.stringify(expectedFiles)}`)
      }
      return { seat: i + 1, readyMs, totalTransferBytes: glbs.reduce((a, x) => a + x.bytes, 0), glbs }
    }))

    const renderer = await pages[0].evaluate(() => {
      const gl = document.querySelector('#world canvas').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
    console.log(`LOADED maxReadySec=${(Math.max(...loadResults.map(r => r.readyMs)) / 1000).toFixed(2)} renderer=${renderer}`)

    await resolvePendingDecisions(pages)
    await Promise.all(pages.map(dismissModal))
    await pages[0].screenshot({ path: path.join(OUT_DIR, '02-mesa-eco-raf30-iso.png') })

    const memBaseline = await Promise.all(pages.map((p, i) => readPerfMetrics(cdps[i], p)))

    // Attach render probes
    await Promise.all(pages.map(attachProbe))

    // STEP 2: Camera & cadence switches (iso -> inspect -> locate -> iso; raf30 -> timer -> raf30 + reload persistence)
    console.log('STEP 2: Trocas de câmera/foco e cadência (raf30 <-> timer)')
    await click(pages[0], 'inspect')
    await sleep(1500)
    await pages[0].screenshot({ path: path.join(OUT_DIR, '03-inspecao-eco-raf30.png') })

    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].screenshot({ path: path.join(OUT_DIR, '04-config-raf30-eco.png') })
    await pages[0].selectOption('#animationScheduler', 'timer')
    await dismissModal(pages[0])
    await sleep(600)
    const schedAfterToggleTimer = await Promise.all(pages.map(p => p.evaluate(() => window.__arkhamTest.renderStats().scheduler)))

    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#animationScheduler', 'raf30')
    await dismissModal(pages[0])
    await sleep(600)
    const schedAfterToggleRaf = await Promise.all(pages.map(p => p.evaluate(() => window.__arkhamTest.renderStats().scheduler)))

    // Verifica troca de câmera locate e retorna para inspect
    await click(pages[0], 'locate')
    await sleep(800)
    const toggleCheck = {
      onlyHostSwitchedToTimer: schedAfterToggleTimer[0] === 'timer' && schedAfterToggleTimer.slice(1).every(s => s === 'raf30'),
      allBackToRaf30: schedAfterToggleRaf.every(s => s === 'raf30'),
    }

    // STEP 3: Active inspect phase (60s, 6 dice rolls)
    console.log('STEP 3: Fase ativa active_inspect (60s, 6 rolagens)')
    await Promise.all(pages.map(p => click(p, 'inspect')))
    await sleep(2000)
    const p1Start = performance.now()
    await Promise.all(pages.map(resetProbe))
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await resolvePendingDecisions(pages)
      await dismissModal(p)
      await click(p, 'open', 'dice')
      await p.selectOption('#skill', 'Livre')
      await p.fill('#mod', '5')
      await click(p, 'roll')
      await cmd(p, 'endRoll').waitFor({ state: 'visible', timeout: 20000 })
      await click(p, 'endRoll')
      await cmd(p, 'endRoll').waitFor({ state: 'hidden', timeout: 20000 })
      await dismissModal(p)
      await sleep(Math.max(0, p1Start + (60000 * (i + 1)) / HEROES.length - performance.now()))
    }
    const p1Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const p1 = aggregatePhase(p1Raw.map(r => summarizeSeat(r, performance.now() - p1Start)))
    const memAfterActive = await Promise.all(pages.map((p, i) => readPerfMetrics(cdps[i], p)))

    // STEP 4: Idle periods (iso at rest, motion off, post-roll idle)
    console.log('STEP 4: Períodos de ociosidade (iso 20s + motion off 10s + pós-rolagem)')
    await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'view', 'iso') }))
    await sleep(2500)
    const p2Start = performance.now()
    await Promise.all(pages.map(resetProbe))
    await sleep(20000)
    const p2Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const idleIso = {
      durationMs: +(performance.now() - p2Start).toFixed(1),
      framesPerSeat: p2Raw.map(r => r.frames.length),
      maxFrames: Math.max(...p2Raw.map(r => r.frames.length)),
      restedCleanly: Math.max(...p2Raw.map(r => r.frames.length)) <= 2,
    }

    // Motion off on seat 1
    await click(pages[0], 'inspect')
    await sleep(1200)
    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'off')
    await dismissModal(pages[0])
    await sleep(1000)
    const fp0 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await resetProbe(pages[0])
    await sleep(10000)
    const pauseRaw = await stopAndCollectProbe(pages[0])
    const fp1 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'on')
    await dismissModal(pages[0])
    await sleep(800)
    const fr0 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await sleep(1600)
    const fr1 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    const pauseMotionOff = {
      pauseFramesSeat1: pauseRaw.frames.length,
      pauseBoneDelta: poseDelta(fp0, fp1),
      resumeBoneDelta: poseDelta(fr0, fr1),
      pausedCleanly: poseDelta(fp0, fp1) <= 0.0001 && pauseRaw.frames.length <= 2,
      resumedCleanly: poseDelta(fr0, fr1) > 0.0005,
    }

    // Post-roll idle check on host (returns to iso after roll ends)
    await click(pages[0], 'view', 'iso')
    await sleep(1000)
    await click(pages[0], 'open', 'dice')
    await pages[0].selectOption('#skill', 'Livre')
    await pages[0].fill('#mod', '3')
    await click(pages[0], 'roll')
    await cmd(pages[0], 'endRoll').waitFor({ state: 'visible', timeout: 20000 })
    await click(pages[0], 'endRoll')
    await dismissModal(pages[0])
    await sleep(2200)
    await resetProbe(pages[0])
    await sleep(4000)
    const postRollRaw = await stopAndCollectProbe(pages[0])
    const postRollIdle = {
      framesAfterRollEnd: postRollRaw.frames.length,
      clipHost: await pages[0].evaluate(() => window.__arkhamTest.figure('p0')?.clip),
      settledCleanly: postRollRaw.frames.length <= 2,
    }

    // STEP 5: Reconnect / reload seat 2 (winifred-habbamock) & seat 3 (peter-chamine) — newly promoted Lot 2 eco GLBs!
    console.log('STEP 5: Reconexões / recargas assentos 2 (Winifred) e 3 (Peter) + persistência raf30')
    const memBeforeReload = await Promise.all([1, 2].map(idx => readPerfMetrics(cdps[idx], pages[idx])))
    const reconnects = []
    for (const idx of [1, 2]) {
      const reloadStart = performance.now()
      await pages[idx].reload({ waitUntil: 'domcontentloaded' })
      await pages[idx].waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 180000 })
      const reloadReadyMs = +(performance.now() - reloadStart).toFixed(1)
      await pages[idx].locator('#top .avatar .live').nth(5).waitFor({ state: 'visible', timeout: 45000 })
      const persistedScheduler = await pages[idx].evaluate(() => window.__arkhamTest.renderStats().scheduler)
      const persistedRoom = await pages[idx].evaluate(() => location.hash.slice(1))
      const liveAtHost = await pages[0].locator('#top .avatar .live').count()
      await click(pages[idx], 'inspect')
      await sleep(800)
      const rr0 = await pages[idx].evaluate(j => window.__arkhamTest.figure('p' + j), idx)
      await sleep(1400)
      const rr1 = await pages[idx].evaluate(j => window.__arkhamTest.figure('p' + j), idx)
      await attachProbe(pages[idx])
      reconnects.push({
        seat: idx + 1,
        hero: HEROES[idx],
        reloadReadyMs,
        persistedScheduler,
        roomCodeMatches: persistedRoom === roomCode,
        liveAtHost,
        reconnectBoneDelta: poseDelta(rr0, rr1),
        ok: persistedScheduler === 'raf30' && persistedRoom === roomCode && liveAtHost === 6 && poseDelta(rr0, rr1) > 0.0005,
      })
    }
    const memAfterReload = await Promise.all([1, 2].map(idx => readPerfMetrics(cdps[idx], pages[idx])))
    await pages[1].screenshot({ path: path.join(OUT_DIR, '05-pos-reconexao.png') })

    // STEP 6: Post-reconnect active phase (45s, 6 more dice rolls)
    console.log('STEP 6: Fase ativa pós-reconexão (45s, 6 rolagens)')
    await Promise.all(pages.map(p => click(p, 'inspect')))
    await sleep(1500)
    const p5Start = performance.now()
    await Promise.all(pages.map(resetProbe))
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await resolvePendingDecisions(pages)
      await dismissModal(p)
      await click(p, 'open', 'dice')
      await p.selectOption('#skill', 'Livre')
      await p.fill('#mod', '4')
      await click(p, 'roll')
      await cmd(p, 'endRoll').waitFor({ state: 'visible', timeout: 20000 })
      await click(p, 'endRoll')
      await cmd(p, 'endRoll').waitFor({ state: 'hidden', timeout: 20000 })
      await dismissModal(p)
      await sleep(Math.max(0, p5Start + (45000 * (i + 1)) / HEROES.length - performance.now()))
    }
    const p5Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const p5 = aggregatePhase(p5Raw.map(r => summarizeSeat(r, performance.now() - p5Start)))
    const memFinal = await Promise.all(pages.map((p, i) => readPerfMetrics(cdps[i], p)))

    const report = {
      generated_at: new Date().toISOString(),
      roomCode,
      port: Number(PORT),
      dbPath: DB_PATH,
      excluded: [...EXCLUDED],
      heroes: HEROES,
      assetSizes,
      assetBytesPerClient,
      assetMiBPerClient: +(assetBytesPerClient / 1048576).toFixed(2),
      assetMiBTotal6: +((assetBytesPerClient * 6) / 1048576).toFixed(2),
      profile: { ...PROFILE, cacheDisabled: true, viewport: `${VIEWPORT.width}x${VIEWPORT.height}`, shadows: true, scheduler: 'raf30', figures: 'eco', quality: 'high' },
      renderer,
      load: { maxReadyMs: Math.max(...loadResults.map(r => r.readyMs)), medianReadyMs: +percentile(loadResults.map(r => r.readyMs), 0.5).toFixed(1), perSeat: loadResults },
      toggleCheck,
      phases: { active_inspect: p1, idle_iso: idleIso, pause_motion_off: pauseMotionOff, post_roll_idle: postRollIdle, reconnects, post_reconnect_inspect: p5 },
      memory: { baseline: memBaseline, afterActive: memAfterActive, beforeReload: memBeforeReload, afterReload: memAfterReload, final: memFinal },
      consoleErrors,
      pageErrors,
      ok: consoleErrors.length === 0
        && pageErrors.length === 0
        && toggleCheck.onlyHostSwitchedToTimer
        && toggleCheck.allBackToRaf30
        && p1.totalTimerSamples === 0
        && p5.totalTimerSamples === 0
        && p1.totalNegAnimToFrame === 0
        && p5.totalNegAnimToFrame === 0
        && idleIso.restedCleanly
        && pauseMotionOff.pausedCleanly
        && pauseMotionOff.resumedCleanly
        && postRollIdle.settledCleanly
        && reconnects.every(r => r.ok),
    }

    fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2), 'utf-8')
    console.log('FINAL_SUMMARY=' + JSON.stringify({
      ok: report.ok,
      assetMiBPerClient: report.assetMiBPerClient,
      assetMiBTotal6: report.assetMiBTotal6,
      maxReadySec: +(report.load.maxReadyMs / 1000).toFixed(2),
      medianReadySec: +(report.load.medianReadyMs / 1000).toFixed(2),
      toggleCheck,
      p1_fps: p1.meanFps,
      p1_p95: p1.meanP95IntMs,
      p1_over50Pct: p1.meanOver50Pct,
      p1_cpuMs: p1.meanMedianCpuMs,
      p1_renderMsPerSec: p1.meanRenderMsPerSec,
      idle_iso_frames: idleIso.framesPerSeat,
      pause_ok: pauseMotionOff.pausedCleanly && pauseMotionOff.resumedCleanly,
      post_roll_idle: postRollIdle,
      reconnects: reconnects.map(r => ({ seat: r.seat, hero: r.hero, sec: +(r.reloadReadyMs / 1000).toFixed(2), ok: r.ok })),
      p5_fps: p5.meanFps,
      p5_p95: p5.meanP95IntMs,
      p5_over50Pct: p5.meanOver50Pct,
      p5_cpuMs: p5.meanMedianCpuMs,
      p5_renderMsPerSec: p5.meanRenderMsPerSec,
      memBaselineMeanMiB: +mean(memBaseline.map(m => m.jsHeapUsedMiB)).toFixed(2),
      memAfterActiveMeanMiB: +mean(memAfterActive.map(m => m.jsHeapUsedMiB)).toFixed(2),
      memFinalMeanMiB: +mean(memFinal.map(m => m.jsHeapUsedMiB)).toFixed(2),
      listenersBaselineMean: Math.round(mean(memBaseline.map(m => m.eventListeners))),
      listenersFinalMean: Math.round(mean(memFinal.map(m => m.eventListeners))),
      consoleErr: consoleErrors.length,
      pageErr: pageErrors.length,
    }))
    if (!report.ok) process.exitCode = 1
  } finally {
    await Promise.all(contexts.map(c => c.close().catch(() => {})))
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
