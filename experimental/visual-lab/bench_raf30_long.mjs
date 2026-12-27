import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..', '..')
const OUT_DIR = path.join(PROJECT_ROOT, 'artifacts', 'playwright-raf30-long')
const DB_PATH = path.join(OUT_DIR, 'rooms-bench.sqlite')

const HEROES = ['daniela-reyes', 'winifred-habbamock', 'peter-chamine', 'patrice-hathaway', 'zoey-samaras', 'agatha-crane']
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])
const VIEWPORT = { width: 1180, height: 760 }
const PROFILE = { latencyMs: 60, downloadMbps: 25, uploadMbps: 5, cpuSlowdown: 4 }

function parseArgs(argv) {
  const out = { mode: 'both', phaseScale: 1 }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) out.mode = argv[++i]
    else if (a === '--phase-scale' && argv[i + 1]) out.phaseScale = Number(argv[++i])
  }
  return out
}

function percentile(values, p) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.max(0, Math.ceil(s.length * p) - 1)]
}

function mean(values) {
  if (!values.length) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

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
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server', 'main.js')], {
      cwd: PROJECT_ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ARKHAM_DB: DB_PATH },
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
  const deadline = performance.now() + 12000
  let quietSince = performance.now()
  while (performance.now() < deadline && performance.now() - quietSince < 1200) {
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
        await sleep(300)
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

async function attachProbe(page) {
  await page.evaluate(() => {
    window.__rafBench = { active: false, frames: [], cpuMs: [], timerSamples: 0, rafLinked: 0, negAnimToFrame: 0 }
    window.__arkhamTest.setRenderProbe((renderer, scene, camera, timing) => {
      const start = performance.now()
      renderer.render(scene, camera)
      const cpu = performance.now() - start
      const b = window.__rafBench
      if (b && b.active) {
        b.frames.push(timing?.frameStartedAt ?? start)
        b.cpuMs.push(cpu)
        if (timing?.animation) {
          if (timing.animation.timerWaitMs !== null && timing.animation.timerWaitMs !== undefined) b.timerSamples++
          const diff = (timing.frameStartedAt ?? start) - timing.animation.finishedAt
          b.rafLinked++
          if (diff < 0) b.negAnimToFrame++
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
    const frames = b?.frames?.slice() || []
    const cpuMs = b?.cpuMs?.slice() || []
    const gl = document.querySelector('#world canvas')?.getContext('webgl2')
    const mem = window.__arkhamTest?.renderStats() || {}
    return {
      frames,
      cpuMs,
      timerSamples: b?.timerSamples ?? 0,
      rafLinked: b?.rafLinked ?? 0,
      negAnimToFrame: b?.negAnimToFrame ?? 0,
      renderStats: mem,
      hasGl: Boolean(gl),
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

async function runMode(browser, baseURL, mode, phaseScale) {
  for (const h of HEROES) if (EXCLUDED.has(h)) throw new Error(`Excluded hero: ${h}`)
  const expectedFiles = HEROES.map(id => `${id}-r2${mode === 'eco' ? '-eco' : ''}-anim.glb`).sort()
  const assetBytes = expectedFiles.reduce((a, f) => a + fs.statSync(path.join(PROJECT_ROOT, 'private', 'art', f)).size, 0)

  const contexts = []
  const pages = []
  const consoleErrors = []
  const pageErrors = []

  const tActiveMs = Math.round(60000 * phaseScale)
  const tIdleIsoMs = Math.round(25000 * phaseScale)
  const tPauseMs = Math.round(12000 * phaseScale)
  const tPostMs = Math.round(45000 * phaseScale)

  try {
    console.log(`BENCH_START mode=${mode} phaseScale=${phaseScale}`)
    for (let i = 0; i < HEROES.length; i++) {
      const ctx = await browser.newContext({ baseURL, viewport: VIEWPORT, reducedMotion: 'no-preference' })
      contexts.push(ctx)
      await ctx.addInitScript(m => {
        localStorage.figures = m
        localStorage.quality = 'high'
        localStorage.motion = 'on'
        localStorage.animationScheduler = 'raf30'
        localStorage.arkhamSound = 'off'
      }, mode)
      const page = await ctx.newPage()
      const cdp = await ctx.newCDPSession(page)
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
    }

    // Lobby entry
    let roomCode
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await p.goto('/?e2e&shadows=on')
      await click(p, 'open', i ? 'join' : 'create')
      await p.fill('#name', `RAF30 ${i + 1}`)
      if (i) await p.fill('#code', roomCode)
      await p.locator('#connect button').click()
      await p.locator('.lobby').waitFor({ state: 'visible', timeout: 25000 })
      if (!i) roomCode = new URL(p.url()).hash.slice(1)
      await click(p, 'choose', HEROES[i])
      await p.locator(`[data-cmd="choose"][data-v="${HEROES[i]}"].active`).waitFor({ timeout: 15000 })
    }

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

    const maxReadyMs = Math.max(...loadResults.map(r => r.readyMs))
    const renderer = await pages[0].evaluate(() => {
      const gl = document.querySelector('#world canvas').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
    console.log(`LOADED mode=${mode} maxReadySec=${(maxReadyMs / 1000).toFixed(2)} renderer=${renderer}`)

    await resolvePendingDecisions(pages)
    await Promise.all(pages.map(dismissModal))
    await Promise.all(pages.map(p => click(p, 'inspect')))
    await sleep(3000)

    const renderConfigs = await Promise.all(pages.map(p => p.evaluate(() => window.__arkhamTest.renderStats())))
    for (const rc of renderConfigs) {
      if (!rc.shadows || rc.scheduler !== 'raf30') throw new Error(`Bad render config: ${JSON.stringify(rc)}`)
    }

    await Promise.all(pages.map(attachProbe))

    // Phase 1: active_inspect with 6 dice rolls (1 per seat)
    console.log(`PHASE mode=${mode} active_inspect (${Math.round(tActiveMs / 1000)}s)`)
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
      await sleep(Math.max(0, p1Start + (tActiveMs * (i + 1)) / HEROES.length - performance.now()))
    }
    const p1Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const p1 = aggregatePhase(p1Raw.map(r => summarizeSeat(r, performance.now() - p1Start)))

    // Phase 2: idle_iso (overview should stop drawing idle animation frames!)
    console.log(`PHASE mode=${mode} idle_iso (${Math.round(tIdleIsoMs / 1000)}s)`)
    await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'view', 'iso') }))
    await sleep(3000)
    const p2Start = performance.now()
    await Promise.all(pages.map(resetProbe))
    await sleep(tIdleIsoMs)
    const p2Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const p2 = {
      durationMs: +(performance.now() - p2Start).toFixed(1),
      framesPerSeat: p2Raw.map(r => r.frames.length),
      maxFrames: Math.max(...p2Raw.map(r => r.frames.length)),
      restedCleanly: Math.max(...p2Raw.map(r => r.frames.length)) <= 2,
    }

    // Phase 3: pause_motion_off on seat 1 (daniela-reyes)
    console.log(`PHASE mode=${mode} pause_motion_off (${Math.round(tPauseMs / 1000)}s)`)
    await Promise.all(pages.map(p => click(p, 'inspect')))
    await sleep(1500)
    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'off')
    await dismissModal(pages[0])
    await sleep(1200)
    const fp0 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await resetProbe(pages[0])
    await sleep(tPauseMs)
    const pauseRaw = await stopAndCollectProbe(pages[0])
    const fp1 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    const pauseBoneDelta = poseDelta(fp0, fp1)

    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'on')
    await dismissModal(pages[0])
    await sleep(800)
    const fr0 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await sleep(1800)
    const fr1 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    const resumeBoneDelta = poseDelta(fr0, fr1)
    const p3 = {
      pauseFramesSeat1: pauseRaw.frames.length,
      pauseBoneDelta,
      resumeBoneDelta,
      pausedCleanly: pauseBoneDelta !== null && pauseBoneDelta <= 0.0001 && pauseRaw.frames.length <= 2,
      resumedCleanly: resumeBoneDelta !== null && resumeBoneDelta > 0.0005,
    }

    // Phase 4: reconnect / reload seat 2 (winifred-habbamock)
    console.log(`PHASE mode=${mode} reconnect_seat2`)
    const reloadStart = performance.now()
    await pages[1].reload({ waitUntil: 'domcontentloaded' })
    await pages[1].waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 180000 })
    const reloadReadyMs = +(performance.now() - reloadStart).toFixed(1)
    await pages[1].locator('#top .avatar .live').nth(5).waitFor({ state: 'visible', timeout: 45000 })
    const reloadRoomCode = await pages[1].evaluate(() => location.hash.slice(1))
    const liveAtHost = await pages[0].locator('#top .avatar .live').count()
    await click(pages[1], 'inspect')
    await sleep(1000)
    const rr0 = await pages[1].evaluate(() => window.__arkhamTest.figure('p1'))
    await sleep(1800)
    const rr1 = await pages[1].evaluate(() => window.__arkhamTest.figure('p1'))
    const reconnectBoneDelta = poseDelta(rr0, rr1)
    await attachProbe(pages[1])
    const p4 = {
      seat: 2,
      hero: HEROES[1],
      reloadReadyMs,
      roomCodeMatches: reloadRoomCode === roomCode,
      liveAtHost,
      reconnectBoneDelta,
      resumedMoving: reconnectBoneDelta !== null && reconnectBoneDelta > 0.0005,
    }

    // Phase 5: post_reconnect_inspect with 6 more dice rolls (1 per seat)
    console.log(`PHASE mode=${mode} post_reconnect_inspect (${Math.round(tPostMs / 1000)}s)`)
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
      await sleep(Math.max(0, p5Start + (tPostMs * (i + 1)) / HEROES.length - performance.now()))
    }
    const p5Raw = await Promise.all(pages.map(stopAndCollectProbe))
    const p5 = aggregatePhase(p5Raw.map(r => summarizeSeat(r, performance.now() - p5Start)))

    const report = {
      mode,
      generated_at: new Date().toISOString(),
      roomCode,
      excluded: ['bob-jenkins', 'nathaniel-cho'],
      heroes: HEROES,
      expectedFiles,
      assetBytesPerClient: assetBytes,
      assetBytesTotal6: assetBytes * HEROES.length,
      profile: { ...PROFILE, cacheDisabled: true, viewport: `${VIEWPORT.width}x${VIEWPORT.height}`, shadows: true, scheduler: 'raf30', quality: 'high' },
      renderer,
      renderConfigs,
      load: { maxReadyMs, medianReadyMs: +percentile(loadResults.map(r => r.readyMs), 0.5).toFixed(1), perSeat: loadResults },
      phases: { active_inspect: p1, idle_iso: p2, pause_motion_off: p3, reconnect_seat2: p4, post_reconnect_inspect: p5 },
      consoleErrors,
      pageErrors,
      ok: consoleErrors.length === 0
        && pageErrors.length === 0
        && p1.totalTimerSamples === 0
        && p5.totalTimerSamples === 0
        && p2.restedCleanly
        && p3.pausedCleanly
        && p3.resumedCleanly
        && p4.roomCodeMatches
        && p4.liveAtHost === 6
        && p4.resumedMoving,
    }
    const outPath = path.join(OUT_DIR, `raf30-long-${mode}.json`)
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf-8')
    console.log('SUMMARY_' + mode.toUpperCase() + '=' + JSON.stringify({
      ok: report.ok,
      maxReadySec: +(maxReadyMs / 1000).toFixed(2),
      reloadReadySec: +(reloadReadyMs / 1000).toFixed(2),
      p1_fps: p1.meanFps,
      p1_p95: p1.meanP95IntMs,
      p1_over50Pct: p1.meanOver50Pct,
      p1_cpuMs: p1.meanMedianCpuMs,
      p1_renderMsPerSec: p1.meanRenderMsPerSec,
      idle_iso_maxFrames: p2.maxFrames,
      pause_ok: p3.pausedCleanly && p3.resumedCleanly,
      reconnect_ok: p4.roomCodeMatches && p4.resumedMoving,
      p5_fps: p5.meanFps,
      p5_p95: p5.meanP95IntMs,
      p5_over50Pct: p5.meanOver50Pct,
      p5_cpuMs: p5.meanMedianCpuMs,
      p5_renderMsPerSec: p5.meanRenderMsPerSec,
      consoleErr: consoleErrors.length,
      pageErr: pageErrors.length,
    }))
    return report
  } finally {
    await Promise.all(contexts.map(c => c.close().catch(() => {})))
  }
}

async function main() {
  const args = parseArgs(process.argv)
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const modes = args.mode === 'both' ? ['on', 'eco'] : [args.mode]
  const { child, baseURL } = await startWebServer()
  let browser = null
  try {
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    } catch {
      browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    }
    const results = []
    for (const m of modes) results.push(await runMode(browser, baseURL, m, args.phaseScale))
    const allOk = results.every(r => r.ok)
    fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify({ generated_at: new Date().toISOString(), allOk, results: results.map(r => ({ mode: r.mode, ok: r.ok, maxReadyMs: r.load.maxReadyMs, reloadReadyMs: r.phases.reconnect_seat2.reloadReadyMs, active: r.phases.active_inspect, idle_iso: r.phases.idle_iso, pause: r.phases.pause_motion_off, reconnect: r.phases.reconnect_seat2, post: r.phases.post_reconnect_inspect })) }, null, 2), 'utf-8')
    console.log('ALL_OK=' + allOk)
    if (!allOk) process.exitCode = 1
  } finally {
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
