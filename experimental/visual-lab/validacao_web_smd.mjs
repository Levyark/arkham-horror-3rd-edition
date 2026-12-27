import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..', '..')
const OUT_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'validacao-web-stella-mark-diana')
const DB_PATH = path.join(OUT_DIR, 'rooms-validation.sqlite')
const SHOTS_DIR = path.join(OUT_DIR, 'shots')
const SHEETS_DIR = path.join(OUT_DIR, 'sheets')
const REPORTS_DIR = path.join(OUT_DIR, 'reports')
const SPECS_DIR = path.join(OUT_DIR, 'sheet-specs')
const MANIFEST_PATH = path.join(PROJECT_ROOT, 'private', 'visual-lab', 'otimizacao-stella-mark-diana', 'manifest.json')
const SHEET_SCRIPT = path.join(__dirname, 'make_sheet_validacao_web.py')

const TARGET_IDS = ['stella-clark', 'mark-harrigan', 'diana-stanley']
const REF_IDS = ['agnes-baker', 'daniela-reyes', 'minh-thi-phan']
const HEROES = [...TARGET_IDS, ...REF_IDS]
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])
const VIEWPORT = { width: 1180, height: 760 }

const EXPECT_REF_ANIM_FILES = [
  'agnes-baker-anim.glb',
  'daniela-reyes-r2-eco-anim.glb',
  'minh-thi-phan-r2-eco-anim.glb',
]
const EXPECT_ALL_ANIM_FILES = [
  ...TARGET_IDS.map(id => `${id}-r2-eco-anim.glb`),
  ...EXPECT_REF_ANIM_FILES,
].sort()

function parseArgs(argv) {
  const out = { mode: 'abba', durationSec: 185, software: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) out.mode = argv[++i]
    else if (a === '--duration' && argv[i + 1]) out.durationSec = Number(argv[++i])
    else if (a === '--software') out.software = true
  }
  return out
}

function sha256Buf(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').toUpperCase()
}

function toRelPosix(p) {
  return path.relative(PROJECT_ROOT, p).replace(/\\/g, '/')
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

function loadAssetMap() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'))
  const map = { active_eco: {}, candidate_combined: {} }
  for (const id of TARGET_IDS) {
    if (EXCLUDED.has(id)) throw new Error(`Excluded id in targets: ${id}`)
    const refEcoStatic = manifest.models[id].reference.economic_r1_static
    const refEcoAnim = manifest.models[id].reference.economic_r1_anim
    const combStatic = manifest.models[id].variants.static_combined
    const combAnim = manifest.models[id].variants.anim_combined

    for (const [cond, kind, urlName, absPath, expectedSha, expectedBytes] of [
      ['active_eco', 'static', `${id}-r2-eco.glb`, path.join(PROJECT_ROOT, 'private', 'art', `${id}-r2-eco.glb`), refEcoStatic.sha256, refEcoStatic.bytes],
      ['active_eco', 'anim', `${id}-r2-eco-anim.glb`, path.join(PROJECT_ROOT, 'private', 'art', `${id}-r2-eco-anim.glb`), refEcoAnim.sha256, refEcoAnim.bytes],
      ['candidate_combined', 'static', `${id}-r2-eco.glb`, path.join(PROJECT_ROOT, combStatic.path), combStatic.sha256, combStatic.bytes],
      ['candidate_combined', 'anim', `${id}-r2-eco-anim.glb`, path.join(PROJECT_ROOT, combAnim.path), combAnim.sha256, combAnim.bytes],
    ]) {
      const buf = fs.readFileSync(absPath)
      const sha = sha256Buf(buf)
      if (sha !== expectedSha || buf.length !== expectedBytes) {
        throw new Error(`Hash/size mismatch for ${cond} ${id} ${kind}: got ${sha}/${buf.length}, expected ${expectedSha}/${expectedBytes}`)
      }
      map[cond][urlName] = {
        id,
        kind,
        urlName,
        relPath: toRelPosix(absPath),
        bytes: buf.length,
        sha256: sha,
        buf,
      }
    }
  }
  return map
}

function getRefSizes() {
  return EXPECT_REF_ANIM_FILES.map(name => {
    const abs = path.join(PROJECT_ROOT, 'private', 'art', name)
    const buf = fs.readFileSync(abs)
    return { name, relPath: toRelPosix(abs), bytes: buf.length, sha256: sha256Buf(buf) }
  })
}

function startWebServer() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server', 'main.js')], {
      cwd: PROJECT_ROOT,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: '0',
        ARKHAM_DB: DB_PATH,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error(`Arkham Web server timeout: ${err}`))
    }, 20000)
    child.stdout.on('data', chunk => {
      out += chunk.toString()
      const m = /(http:\/\/127\.0\.0\.1:\d+)/.exec(out)
      if (m) {
        clearTimeout(timer)
        resolve({ child, baseURL: m[1] })
      }
    })
    child.stderr.on('data', chunk => { err += chunk.toString() })
    child.on('exit', code => {
      clearTimeout(timer)
      reject(new Error(`Arkham Web server exited early (${code}): ${err}`))
    })
  })
}

const cmd = (page, c, v) => page.locator(`[data-cmd="${c}"]${v !== undefined ? `[data-v="${v}"]` : ''}`).first()
const click = async (page, c, v) => {
  await cmd(page, c, v).click()
}
async function resolveStartDecisions(pages) {
  const handled = []
  let quietSince = performance.now()
  const deadline = performance.now() + 25000
  while (performance.now() < deadline && performance.now() - quietSince < 1800) {
    let acted = false
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i]
      const isOpen = await p.evaluate(() => Boolean(document.getElementById('modal')?.open))
      if (!isOpen) {
        const pendingBtn = p.locator('#last [data-cmd="open"][data-v="decision"]')
        const cnt = await pendingBtn.count()
        const txt = cnt ? (await pendingBtn.first().textContent())?.trim() || '' : ''
        if (/Decisão pendente/i.test(txt)) {
          await pendingBtn.first().click()
          await sleep(200)
          acted = true
          quietSince = performance.now()
          handled.push({ seat: i + 1, title: 'reopened_pending', action: 'reopen', choice: txt })
        }
        continue
      }
      const title = await p.evaluate(() => document.querySelector('#modal h2')?.textContent?.trim() || '')
      const picks = p.locator('#modal [data-cmd="pick"]')
      const pickCount = await picks.count()
      if (pickCount > 0) {
        const estacao = picks.filter({ hasText: 'Estação Ferroviária' })
        const chosen = (await estacao.count()) > 0 ? estacao.first() : picks.first()
        const choice = (await chosen.textContent())?.trim() || ''
        await chosen.click()
        await sleep(350)
        acted = true
        quietSince = performance.now()
        handled.push({ seat: i + 1, title, action: 'pick', choice })
      } else {
        const alloc = p.locator('#modal [data-cmd="allocate"]')
        if ((await alloc.count()) > 0) {
          await alloc.first().click()
          await sleep(250)
          acted = true
          quietSince = performance.now()
          handled.push({ seat: i + 1, title, action: 'allocate', choice: '' })
        } else {
          const closeBtn = p.locator('#modal [data-cmd="close"]')
          if (await closeBtn.count()) await closeBtn.first().click()
          await sleep(150)
          acted = true
          quietSince = performance.now()
          handled.push({ seat: i + 1, title, action: 'close', choice: '' })
        }
      }
    }
    await sleep(acted ? 250 : 200)
  }
  const leftover = await Promise.all(pages.map(p => p.evaluate(() => document.querySelector('#last')?.textContent?.trim() || '')))
  if (leftover.some(t => /Decisão|Aguardando/i.test(t))) {
    console.log('LEFTOVER_DECISIONS=' + JSON.stringify(leftover))
  }
  return handled
}

function initScriptSource() {
  return () => {
    localStorage.figures = 'eco'
    localStorage.quality = 'high'
    localStorage.motion = 'on'
    localStorage.animationScheduler = 'raf30'
    localStorage.arkhamSound = 'off'
    window.__valBench = {
      active: false,
      paused: false,
      frames: [],
      cpuMs: [],
      schedulingSamples: [],
      phaseLog: [],
    }
  }
}

async function attachProbe(page) {
  await page.evaluate(() => {
    if (!window.__arkhamTest) throw new Error('__arkhamTest missing')
    window.__arkhamTest.setRenderProbe((renderer, scene, camera, timing) => {
      const start = performance.now()
      renderer.render(scene, camera)
      const cpu = performance.now() - start
      if (window.__valBench && window.__valBench.active && !window.__valBench.paused) {
        window.__valBench.frames.push(timing?.frameStartedAt ?? start)
        window.__valBench.cpuMs.push(cpu)
        if (timing) {
          const { frameStartedAt, requestedAt, animation } = timing
          window.__valBench.schedulingSamples.push({
            rafWaitMs: requestedAt === null ? null : +(frameStartedAt - requestedAt).toFixed(3),
            animationToFrameMs: animation ? +(frameStartedAt - animation.finishedAt).toFixed(3) : null,
            animationMs: animation ? +(animation.finishedAt - animation.startedAt).toFixed(3) : null,
            timerWaitMs: animation?.timerWaitMs ?? null,
            updates: animation?.updates ?? 0,
          })
        }
      }
    }, true)
  })
}

async function collectProbe(page) {
  return page.evaluate(() => {
    const b = window.__valBench
    const frames = b.frames.slice()
    const intervals = frames.slice(1).map((t, i) => +(t - frames[i]).toFixed(3))
    const cpuMs = b.cpuMs.slice()
    const schedulingSamples = b.schedulingSamples.slice()
    const spanMs = frames.length > 1 ? +(frames.at(-1) - frames[0]).toFixed(1) : 0
    return {
      frames: frames.length,
      spanMs,
      intervals,
      cpuMs,
      schedulingCount: schedulingSamples.length,
      timerSamples: schedulingSamples.filter(s => s.timerWaitMs !== null).length,
      rafAnimLinked: schedulingSamples.filter(s => s.animationToFrameMs !== null).length,
      negAnimToFrame: schedulingSamples.filter(s => s.animationToFrameMs !== null && s.animationToFrameMs < 0).length,
      renderStats: window.__arkhamTest.renderStats(),
    }
  })
}

function summarizeProbe(raw) {
  const ints = raw.intervals || []
  const cpu = raw.cpuMs || []
  const avgFps = raw.spanMs > 0 ? +(((raw.frames - 1) / (raw.spanMs / 1000))).toFixed(2) : 0
  return {
    frames: raw.frames,
    spanMs: raw.spanMs,
    avgFps,
    medianIntervalMs: +percentile(ints, 0.5).toFixed(2),
    p95IntervalMs: +percentile(ints, 0.95).toFixed(2),
    maxIntervalMs: ints.length ? +Math.max(...ints).toFixed(2) : 0,
    over50ms: ints.filter(x => x > 50).length,
    over100ms: ints.filter(x => x > 100).length,
    medianCpuMs: +percentile(cpu, 0.5).toFixed(3),
    p95CpuMs: +percentile(cpu, 0.95).toFixed(3),
    meanCpuMs: +mean(cpu).toFixed(3),
    schedulingCount: raw.schedulingCount,
    timerSamples: raw.timerSamples,
    rafAnimLinked: raw.rafAnimLinked,
    negAnimToFrame: raw.negAnimToFrame,
    renderStats: raw.renderStats,
  }
}

async function installExactRoutes(context, baseURL, assetEntryMap, hitLog, seatLabel, abortAnim = false) {
  for (const [urlName, entry] of Object.entries(assetEntryMap)) {
    const exactUrl = `${baseURL}/art/${urlName}`
    await context.route(exactUrl, async route => {
      if (abortAnim && entry.kind === 'anim') {
        hitLog.push({
          seat: seatLabel,
          url: exactUrl,
          action: 'abort_404_forced_static',
          localPath: null,
          bytes: 0,
          sha256: null,
          atMs: +performance.now().toFixed(1),
        })
        await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Forced fallback to static GLB' })
        return
      }
      hitLog.push({
        seat: seatLabel,
        url: exactUrl,
        action: 'fulfilled_local',
        localPath: entry.relPath,
        bytes: entry.bytes,
        sha256: entry.sha256,
        atMs: +performance.now().toFixed(1),
      })
      await route.fulfill({
        status: 200,
        contentType: 'model/gltf-binary',
        headers: {
          'Cache-Control': 'private, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'X-Frame-Options': 'DENY',
        },
        body: entry.buf,
      })
    })
  }
}

async function getRendererInfo(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#world canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)
    return {
      vendor,
      renderer,
      isSoftware: /swiftshader|llvmpipe|software/i.test(String(renderer)),
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      cssWidth: canvas.clientWidth,
      cssHeight: canvas.clientHeight,
      dpr: window.devicePixelRatio,
    }
  })
}

async function dismissModal(page) {
  const isOpen = await page.evaluate(() => Boolean(document.getElementById('modal')?.open))
  if (!isOpen) return null
  const title = await page.evaluate(() => document.querySelector('#modal h2')?.textContent?.trim() || '')
  const closeBtn = page.locator('#modal [data-cmd="close"]')
  const closed = (await closeBtn.count()) > 0
  if (closed) {
    await closeBtn.first().click()
    await sleep(120)
  }
  return { title, closed }
}

async function dragFrontCenter(page, dx = -85, dy = 0) {
  const box = await page.locator('#world canvas').boundingBox()
  // Start drag on open space (away from center miniature) so board.js orbits camera instead of picking up the piece
  const sx = box.x + box.width * 0.86
  const sy = box.y + box.height * 0.65
  await page.mouse.move(sx, sy)
  await page.mouse.down({ button: 'left' })
  await page.mouse.move(sx + dx, sy + dy, { steps: 10 })
  await page.mouse.up({ button: 'left' })
}

async function zoomWheel(page, deltaY = -1200) {
  const box = await page.locator('#world canvas').boundingBox()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.mouse.move(cx, cy)
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, deltaY / 6)
    await sleep(50)
  }
}

async function waitFrames(page, n = 4) {
  await page.evaluate(count => new Promise(resolve => {
    let i = 0
    const step = () => (++i >= count ? resolve() : requestAnimationFrame(step))
    requestAnimationFrame(step)
  }), n)
}

async function captureTargetViews(pages, tagPrefix, captureNormalPlay = true) {
  const saved = {}
  const targetNames = ['stella-clark', 'mark-harrigan', 'diana-stanley']
  const worldCanvas = idx => pages[idx].locator('#world canvas')

  if (captureNormalPlay) {
    // 1. Overview iso (all 6 investigators visible on real board)
    await click(pages[0], 'view', 'iso')
    await waitFrames(pages[0], 6)
    const pIso = path.join(SHOTS_DIR, `${tagPrefix}_overview_iso.png`)
    await worldCanvas(0).screenshot({ path: pIso })
    saved.overview_iso = toRelPosix(pIso)

    // 2. Normal gameplay zoom (center starting spot ~15.6 units)
    await click(pages[0], 'locate')
    await waitFrames(pages[0], 6)
    const pPlay = path.join(SHOTS_DIR, `${tagPrefix}_normal_play_zoom.png`)
    await worldCanvas(0).screenshot({ path: pPlay })
    saved.normal_play_zoom = toRelPosix(pPlay)
  }

  // 3. Per-target inspect (exact same camera preset) + front minDistance closeup (distance=5.0)
  for (let i = 0; i < 3; i++) {
    const id = targetNames[i]
    const page = pages[i]
    console.log(`CAPTURE_TARGET seat=${i + 1} id=${id}`)
    await dismissModal(page)
    await click(page, 'inspect')
    await waitFrames(page, 6)
    const pInspect = path.join(SHOTS_DIR, `${tagPrefix}_${id}_inspect.png`)
    await worldCanvas(i).screenshot({ path: pInspect })
    saved[`${id}_inspect`] = toRelPosix(pInspect)

    // Straight built-in inspect framing + zoom to minDistance=5.0 (all 3 targets are unobstructed dead-center)
    await zoomWheel(page, -1400)
    await waitFrames(page, 6)
    const pClose = path.join(SHOTS_DIR, `${tagPrefix}_${id}_closeup.png`)
    await worldCanvas(i).screenshot({ path: pClose })
    saved[`${id}_closeup`] = toRelPosix(pClose)
  }
  return saved
}

async function captureClipPoses(pages, tagPrefix) {
  const saved = {}
  const specs = [
    { seat: 0, id: 'stella-clark', clips: [['Idle 1', 'idle'], ['Grito', 'grito'], ['Delayed', 'delayed']] },
    { seat: 1, id: 'mark-harrigan', clips: [['idle', 'idle'], ['trigger', 'trigger'], ['insanity', 'insanity']] },
    { seat: 2, id: 'diana-stanley', clips: [['idle', 'idle'], ['trigger', 'trigger'], ['death', 'death']] },
  ]
  for (const sp of specs) {
    const page = pages[sp.seat]
    await click(page, 'inspect')
    await zoomWheel(page, -1400)
    await waitFrames(page, 4)
    for (const [clipName, shortTag] of sp.clips) {
      await page.selectOption('#motionClip', clipName)
      await sleep(shortTag === 'idle' ? 300 : shortTag === 'delayed' ? 3000 : shortTag === 'grito' ? 1300 : shortTag === 'death' ? 1800 : 1200)
      await waitFrames(page, 4)
      const pOut = path.join(SHOTS_DIR, `${tagPrefix}_${sp.id}_clip_${shortTag}.png`)
      await page.locator('#world canvas').screenshot({ path: pOut })
      saved[`${sp.id}_${shortTag}`] = toRelPosix(pOut)
    }
    // Restore idle
    await page.selectOption('#motionClip', sp.clips[0][0])
  }
  return saved
}

function runSheet(specObj) {
  fs.mkdirSync(SPECS_DIR, { recursive: true })
  const sp = path.join(SPECS_DIR, `${path.basename(specObj.out, '.png')}.json`)
  fs.writeFileSync(sp, JSON.stringify(specObj, null, 2), 'utf-8')
  const res = spawnSync('python', ['-X', 'utf8', SHEET_SCRIPT, '--spec', toRelPosix(sp)], { cwd: PROJECT_ROOT, encoding: 'utf-8' })
  return { ok: res.status === 0, stdout: res.stdout.trim(), stderr: res.stderr.trim() }
}

async function runConditionRound(browser, baseURL, assetMap, condition, roundName, durationSec, software, captureShots) {
  const contexts = []
  const pages = []
  const consoleErrors = []
  const pageErrors = []
  const routeHits = []
  const launchStarted = performance.now()

  try {
    for (let i = 0; i < HEROES.length; i++) {
      const context = await browser.newContext({ baseURL, viewport: VIEWPORT, reducedMotion: 'no-preference' })
      contexts.push(context)
      await context.addInitScript(initScriptSource())
      await installExactRoutes(context, baseURL, assetMap[condition], routeHits, `seat_${i + 1}`, false)

      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })

      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push({ seat: i + 1, text: msg.text() }) })
      page.on('pageerror', err => pageErrors.push({ seat: i + 1, text: err.message }))
      pages.push(page)
    }

    // Lobby entry (all 6 players)
    let roomCode
    for (let i = 0; i < HEROES.length; i++) {
      const page = pages[i]
      await page.goto('/?e2e&shadows=on')
      await click(page, 'open', i ? 'join' : 'create')
      await page.fill('#name', `ValWeb ${i + 1}`)
      if (i) await page.fill('#code', roomCode)
      await page.locator('#connect button').click()
      await page.locator('.lobby').waitFor({ state: 'visible', timeout: 15000 })
      if (!i) roomCode = new URL(page.url()).hash.slice(1)
      await click(page, 'choose', HEROES[i])
      await page.locator(`[data-cmd="choose"][data-v="${HEROES[i]}"].active`).waitFor({ timeout: 10000 })
    }

    // Start game & measure local read+decode+mount readiness across all 6 clients
    const startMs = performance.now()
    console.log(`ROUND_START=${roundName} cond=${condition} duration=${durationSec}s`)
    await click(pages[0], 'start')
    const loadResults = await Promise.all(pages.map(async (page, i) => {
      await page.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })
      const readyMs = +(performance.now() - startMs).toFixed(1)
      await page.locator('#top .avatar .live').nth(5).waitFor({ state: 'visible', timeout: 20000 })
      const resources = await page.evaluate(() => performance.getEntriesByType('resource')
        .filter(e => e.name.endsWith('.glb'))
        .map(e => ({
          name: new URL(e.name).pathname.split('/').at(-1),
          transferSize: e.transferSize,
          encodedBodySize: e.encodedBodySize,
          decodedBodySize: e.decodedBodySize,
          durationMs: +e.duration.toFixed(2),
        })))
      return { seat: i + 1, readyMs, resources }
    }))

    // Verify all 6 clients loaded EXACT expected animated GLBs (zero static fallbacks)
    const expectedSet = JSON.stringify(EXPECT_ALL_ANIM_FILES)
    for (const lr of loadResults) {
      const got = JSON.stringify(lr.resources.map(r => r.name).sort())
      if (got !== expectedSet) {
        throw new Error(`Seat ${lr.seat} loaded unexpected GLBs: got ${got}, expected ${expectedSet}`)
      }
    }

    const renderer = await getRendererInfo(pages[0])
    if (software && !renderer.isSoftware) throw new Error(`Expected SwiftShader, got ${renderer.renderer}`)
    if (!software && renderer.isSoftware) throw new Error(`Expected hardware GPU, got ${renderer.renderer}`)

    const renderConfigs = await Promise.all(pages.map(page => page.evaluate(() => window.__arkhamTest.renderStats())))
    for (const rc of renderConfigs) {
      if (!rc.shadows || rc.scheduler !== 'raf30') {
        throw new Error(`Unexpected render config: ${JSON.stringify(rc)}`)
      }
    }

    // Resolve any automatic start-of-game decisions (e.g. Stella "A Trabalho" -> keep at Estação Ferroviária)
    const startDialogs = await resolveStartDecisions(pages)
    if (startDialogs.length) console.log('START_DIALOGS=' + JSON.stringify(startDialogs))
    await sleep(300)
    await Promise.all(pages.map(dismissModal))

    // Optional clean comparison shots BEFORE timed sustained loop
    let shots = {}
    let clipShots = {}
    if (captureShots) {
      shots = await captureTargetViews(pages, roundName, true)
      clipShots = await captureClipPoses(pages, roundName)
    }

    // Attach render probe across all 6 clients for the >= 180s timed window
    await Promise.all(pages.map(dismissModal))
    await Promise.all(pages.map(page => click(page, 'inspect')))
    await sleep(800)
    await Promise.all(pages.map(attachProbe))
    await Promise.all(pages.map(page => page.evaluate(() => { window.__valBench.active = true })))

    const sustainedStart = performance.now()
    const phaseEvents = []
    const clipMovementChecks = {}

    // Helper: check bone delta while animating
    async function measurePoseChange(seatIdx, label, waitMs = 1500) {
      const f0 = await pages[seatIdx].evaluate(k => window.__arkhamTest.figure(k), `p${seatIdx}`)
      await sleep(waitMs)
      const f1 = await pages[seatIdx].evaluate(k => window.__arkhamTest.figure(k), `p${seatIdx}`)
      const delta = poseDelta(f0, f1)
      clipMovementChecks[label] = {
        hero: f1?.hero,
        clip0: f0?.clip,
        clip1: f1?.clip,
        time0: f0?.time != null ? +f0.time.toFixed(3) : null,
        time1: f1?.time != null ? +f1.time.toFixed(3) : null,
        maxBoneDelta: delta,
        moved: delta !== null && delta > 0.0005,
      }
      return clipMovementChecks[label]
    }

    // Phase 1 (t=0..25s): initial close-up idle movement verification on all 3 targets + refs
    phaseEvents.push({ phase: 'idle_initial', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    await measurePoseChange(0, 'stella_idle', 1600)
    await measurePoseChange(1, 'mark_idle', 1600)
    await measurePoseChange(2, 'diana_idle', 1600)
    await measurePoseChange(3, 'agnes_idle', 1200)
    await measurePoseChange(4, 'daniela_idle', 1200)
    await measurePoseChange(5, 'minh_idle', 1200)
    // Check Stella visibility meshes (Uniforme visible, Sentada hidden in Idle 1)
    const stellaMeshIdle = await pages[0].evaluate(() => ({
      uniforme: window.__arkhamTest.figure('p0', 'Uniforme'),
      sentada: window.__arkhamTest.figure('p0', 'Sentada'),
      expressao: window.__arkhamTest.figure('p0', 'Expressao'),
    }))

    // Phase 2 (t=~15..40s): alternate overview (iso) <-> close-up (inspect) across all 6 clients
    phaseEvents.push({ phase: 'view_alternation_1', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    for (let k = 0; k < 2; k++) {
      await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'view', 'iso') }))
      await sleep(3000)
      await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'inspect') }))
      await sleep(4000)
    }

    // Phase 3 (t=~40..80s): synchronized gameplay actions & events triggering REAL clips
    phaseEvents.push({ phase: 'synced_events', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    await resolveStartDecisions(pages)
    // Dice rolls on Stella, Mark, Diana (fires trigger/Grito!)
    const triggerChecks = {}
    for (const [seat, key] of [[0, 'stella'], [1, 'mark'], [2, 'diana']]) {
      const p = pages[seat]
      await resolveStartDecisions(pages)
      await dismissModal(p)
      await click(p, 'open', 'dice')
      await p.selectOption('#skill', 'Livre')
      await p.fill('#mod', '5')
      await click(p, 'roll')
      await cmd(p, 'endRoll').waitFor({ state: 'visible', timeout: 10000 })
      await click(p, 'endRoll')
      await cmd(p, 'endRoll').waitFor({ state: 'hidden', timeout: 10000 })
      await dismissModal(p)
      await sleep(450)
      triggerChecks[key] = await pages[seat].evaluate(k => {
        const f = window.__arkhamTest.figure(k)
        return { hero: f?.hero, clip: f?.clip, time: f?.time != null ? +f.time.toFixed(3) : null }
      }, `p${seat}`)
      await sleep(800)
    }
    // Sanity -1 on Stella, Mark, Diana via host player panel (fires insanity!)
    // Use pages[0] (host) and check each seat's own view; resolve any queued harm/decision between seats
    const insanityChecks = {}
    for (const [seat, key] of [[0, 'stella'], [1, 'mark'], [2, 'diana']]) {
      await resolveStartDecisions(pages)
      await dismissModal(pages[0])
      await click(pages[0], 'player', String(seat))
      await pages[0].locator(`#modal [data-cmd="stat"][data-v="${seat}|Sanidade|-1"]`).click()
      await dismissModal(pages[0])
      await sleep(750)
      insanityChecks[key] = await pages[seat].evaluate(k => {
        const f = window.__arkhamTest.figure(k)
        return { hero: f?.hero, clip: f?.clip, time: f?.time != null ? +f.time.toFixed(3) : null }
      }, `p${seat}`)
      await resolveStartDecisions(pages)
    }
    // Delay +1 then -1 on Stella (fires Delayed / Sentada!)
    await resolveStartDecisions(pages)
    await dismissModal(pages[0])
    await click(pages[0], 'player', '0')
    await pages[0].locator('#modal [data-cmd="stat"][data-v="0|Atraso|1"]').click()
    await dismissModal(pages[0])
    await sleep(1200)
    const stellaDelayedState = await pages[0].evaluate(() => ({
      fig: window.__arkhamTest.figure('p0'),
      uniforme: window.__arkhamTest.figure('p0', 'Uniforme'),
      sentada: window.__arkhamTest.figure('p0', 'Sentada'),
      expressao: window.__arkhamTest.figure('p0', 'Expressao'),
    }))
    await sleep(2500)
    const stellaDelayedMid = await pages[0].evaluate(() => ({
      fig: window.__arkhamTest.figure('p0'),
      uniforme: window.__arkhamTest.figure('p0', 'Uniforme'),
      sentada: window.__arkhamTest.figure('p0', 'Sentada'),
      expressao: window.__arkhamTest.figure('p0', 'Expressao'),
    }))
    await dismissModal(pages[0])
    await click(pages[0], 'player', '0')
    await pages[0].locator('#modal [data-cmd="stat"][data-v="0|Atraso|-1"]').click()
    await dismissModal(pages[0])
    await sleep(750)
    // Restore Sanity +1 so game state stays tidy
    for (const seat of [0, 1, 2]) {
      await resolveStartDecisions(pages)
      await dismissModal(pages[0])
      await click(pages[0], 'player', String(seat))
      await pages[0].locator(`#modal [data-cmd="stat"][data-v="${seat}|Sanidade|1"]`).click()
      await dismissModal(pages[0])
    }
    const afterRestoreClips = await Promise.all([0, 1, 2].map(seat => pages[seat].evaluate(k => window.__arkhamTest.figure(k)?.clip, `p${seat}`)))

    // Phase 4 (t=~55..95s): idle observation period (all 6 animating in close-up)
    phaseEvents.push({ phase: 'idle_sustained', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    const targetIdleEnd = Math.min(durationSec * 1000 * 0.56, Math.max((performance.now() - sustainedStart) + 15000, 95000))
    await sleep(Math.max(0, targetIdleEnd - (performance.now() - sustainedStart)))

    // Phase 5: pause test on seat 0 (UI Sala -> Config -> motion='off' -> verifies bone delta = 0, then restore 'on')
    phaseEvents.push({ phase: 'pause_test', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    await dismissModal(pages[0])
    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'off')
    await dismissModal(pages[0])
    await sleep(400)
    const fp0 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    await sleep(3000)
    const fp1 = await pages[0].evaluate(() => window.__arkhamTest.figure('p0'))
    const pauseBoneDelta = poseDelta(fp0, fp1)
    await click(pages[0], 'open', 'admin')
    await pages[0].locator('#modal [data-cmd="open"][data-v="config"]').click()
    await pages[0].selectOption('#motion', 'on')
    await dismissModal(pages[0])
    await sleep(400)
    const resumeCheck = await measurePoseChange(0, 'stella_after_pause_resume', 1500)

    // Phase 6: client reload & room resumption on seat 1 (Mark Harrigan client)
    phaseEvents.push({ phase: 'reload_seat2', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    const seat2PreReload = await collectProbe(pages[1])
    const hitsBeforeReload = routeHits.filter(h => h.seat === 'seat_2').length
    const reloadStart = performance.now()
    await pages[1].reload({ waitUntil: 'domcontentloaded' })
    await pages[1].waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })
    const reloadReadyMs = +(performance.now() - reloadStart).toFixed(1)
    await pages[1].locator('#top .avatar .live').nth(5).waitFor({ state: 'visible', timeout: 20000 })
    const hitsOnReload = routeHits.filter(h => h.seat === 'seat_2').slice(hitsBeforeReload)
    await Promise.all(pages.map(dismissModal))
    await click(pages[1], 'inspect')
    await sleep(400)
    const reloadPoseCheck = await measurePoseChange(1, 'mark_after_reload', 1500)
    await attachProbe(pages[1])
    await pages[1].evaluate(() => { window.__valBench.active = true })
    const reloadRoomCode = await pages[1].evaluate(() => location.hash.slice(1))
    const hostPlayersLive = await pages[0].locator('#top .avatar .live').count()

    // Phase 7: overview <-> close-up alternation + second dice cycle until full durationSec (>=180s)
    phaseEvents.push({ phase: 'final_sustained', tSec: +((performance.now() - sustainedStart) / 1000).toFixed(1) })
    let toggleIdx = 0
    while (performance.now() - sustainedStart < durationSec * 1000 - 4000) {
      if (toggleIdx % 2 === 0) {
        await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'view', 'iso') }))
        await sleep(Math.min(5000, Math.max(0, durationSec * 1000 - (performance.now() - sustainedStart) - 2000)))
      } else {
        await Promise.all(pages.map(async p => { await dismissModal(p); await click(p, 'inspect') }))
        // Trigger a dice roll on rotating seat
        const seat = toggleIdx % 6
        const p = pages[seat]
        await dismissModal(p)
        await click(p, 'open', 'dice')
        await p.selectOption('#skill', 'Livre')
        await p.fill('#mod', '4')
        await click(p, 'roll')
        await cmd(p, 'endRoll').waitFor({ state: 'visible', timeout: 10000 })
        await click(p, 'endRoll')
        await cmd(p, 'endRoll').waitFor({ state: 'hidden', timeout: 10000 })
        await dismissModal(p)
        await sleep(Math.min(9000, Math.max(0, durationSec * 1000 - (performance.now() - sustainedStart) - 2000)))
      }
      toggleIdx++
    }
    const remainingMs = durationSec * 1000 - (performance.now() - sustainedStart)
    if (remainingMs > 0) await sleep(remainingMs)

    const sustainedMs = +(performance.now() - sustainedStart).toFixed(1)
    const graphics = await Promise.all(pages.map(async (page, i) => {
      const liveCount = await page.locator('#top .avatar .live').count()
      const raw = await collectProbe(page)
      const summary = summarizeProbe(raw)
      if (i === 1) {
        return {
          seat: 2,
          hero: HEROES[1],
          liveCount,
          reloaded: true,
          preReload: summarizeProbe(seat2PreReload),
          postReload: summary,
          // Combined metric for comparability
          avgFps: summary.avgFps,
          p95IntervalMs: summary.p95IntervalMs,
          medianIntervalMs: summary.medianIntervalMs,
        }
      }
      return { seat: i + 1, hero: HEROES[i], liveCount, reloaded: false, ...summary }
    }))

    // Verify route hits summary & uniqueness
    const routeSummary = {}
    for (const h of routeHits) {
      const k = `${path.basename(h.url)}`
      if (!routeSummary[k]) {
        routeSummary[k] = { url: h.url, localPath: h.localPath, bytes: h.bytes, sha256: h.sha256, hits: 0 }
      }
      routeSummary[k].hits++
    }

    const report = {
      roundName,
      condition,
      roomCode,
      cachePolicy: 'CDP Network.setCacheDisabled(true); headers espelham private,max-age=86400; interceptação local (leitura+decodificação+montagem, não é tempo de download de rede)',
      durationRequestedSec: durationSec,
      sustainedMs,
      totalWallMs: +(performance.now() - launchStarted).toFixed(1),
      viewport: `${VIEWPORT.width}x${VIEWPORT.height}`,
      renderer,
      renderConfigs,
      assetBytesTargets: Object.values(assetMap[condition]).filter(x => x.kind === 'anim').reduce((a, x) => a + x.bytes, 0),
      assetBytesTotal6Anim: Object.values(assetMap[condition]).filter(x => x.kind === 'anim').reduce((a, x) => a + x.bytes, 0) + getRefSizes().reduce((a, x) => a + x.bytes, 0),
      load: {
        maxReadyMs: Math.max(...loadResults.map(r => r.readyMs)),
        medianReadyMs: +percentile(loadResults.map(r => r.readyMs), 0.5).toFixed(1),
        perSeat: loadResults.map(r => ({ seat: r.seat, readyMs: r.readyMs, loadedGlbs: r.resources.map(x => x.name).sort() })),
      },
      routeSummary,
      routeTotalHits: routeHits.length,
      graphics,
      phaseEvents,
      clipMovementChecks,
      triggerChecks,
      insanityChecks,
      stellaVisibility: {
        idle: stellaMeshIdle,
        delayedStart: {
          clip: stellaDelayedState.fig?.clip,
          uniforme: stellaDelayedState.uniforme,
          sentada: stellaDelayedState.sentada,
        },
        delayedMid: {
          clip: stellaDelayedMid.fig?.clip,
          uniforme: stellaDelayedMid.uniforme,
          sentada: stellaDelayedMid.sentada,
        },
      },
      afterRestoreClips,
      pauseTest: {
        pauseBoneDelta,
        pausedCleanly: pauseBoneDelta !== null && pauseBoneDelta <= 0.0001,
        resumedCleanly: resumeCheck.moved,
      },
      reloadTest: {
        seat: 2,
        reloadReadyMs,
        reloadRoomCodeMatches: reloadRoomCode === roomCode,
        hostPlayersLive,
        hitsOnReloadCount: hitsOnReload.length,
        hitsOnReloadFiles: hitsOnReload.map(h => path.basename(h.url)).sort(),
        markResumedMoving: reloadPoseCheck.moved,
      },
      shots,
      clipShots,
      consoleErrors,
      pageErrors,
      ok: consoleErrors.length === 0
        && pageErrors.length === 0
        && reloadRoomCode === roomCode
        && hostPlayersLive === 6
        && Object.values(clipMovementChecks).every(c => c.moved)
        && (pauseBoneDelta !== null && pauseBoneDelta <= 0.0001)
        && resumeCheck.moved
        && reloadPoseCheck.moved,
    }

    const outJson = path.join(REPORTS_DIR, `${roundName}.json`)
    fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf-8')
    console.log(JSON.stringify({
      roundName,
      condition,
      ok: report.ok,
      sustainedSec: +(sustainedMs / 1000).toFixed(1),
      maxReadyMs: report.load.maxReadyMs,
      reloadReadyMs,
      avgFpsMin: Math.min(...graphics.map(g => g.avgFps)),
      avgFpsMed: +percentile(graphics.map(g => g.avgFps), 0.5).toFixed(2),
      p95Max: Math.max(...graphics.map(g => g.p95IntervalMs ?? g.postReload?.p95IntervalMs ?? 0)),
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      pauseOk: report.pauseTest.pausedCleanly && report.pauseTest.resumedCleanly,
      reloadOk: report.reloadTest.reloadRoomCodeMatches && report.reloadTest.markResumedMoving,
    }))
    return report
  } finally {
    await Promise.all(contexts.map(c => c.close().catch(() => {})))
  }
}

async function runStaticFallbackTest(browser, baseURL, assetMap, condition) {
  const contexts = []
  const pages = []
  const consoleErrors = []
  const pageErrors = []
  const routeHits = []
  try {
    for (let i = 0; i < HEROES.length; i++) {
      const context = await browser.newContext({ baseURL, viewport: VIEWPORT, reducedMotion: 'no-preference' })
      contexts.push(context)
      await context.addInitScript(initScriptSource())
      await installExactRoutes(context, baseURL, assetMap[condition], routeHits, `seat_${i + 1}`, true)
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push({ seat: i + 1, text: msg.text() }) })
      page.on('pageerror', err => pageErrors.push({ seat: i + 1, text: err.message }))
      pages.push(page)
    }

    let roomCode
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await p.goto('/?e2e&shadows=on')
      await click(p, 'open', i ? 'join' : 'create')
      await p.fill('#name', `Static ${i + 1}`)
      if (i) await p.fill('#code', roomCode)
      await p.locator('#connect button').click()
      await p.locator('.lobby').waitFor({ state: 'visible', timeout: 15000 })
      if (!i) roomCode = new URL(p.url()).hash.slice(1)
      await click(p, 'choose', HEROES[i])
      await p.locator(`[data-cmd="choose"][data-v="${HEROES[i]}"].active`).waitFor({ timeout: 10000 })
    }

    const startMs = performance.now()
    console.log(`STATIC_START=static_${condition} cond=${condition}`)
    await click(pages[0], 'start')
    const loadResults = await Promise.all(pages.map(async (p, i) => {
      await p.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })
      const readyMs = +(performance.now() - startMs).toFixed(1)
      const states = await p.evaluate(() => ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'].map(k => {
        const f = window.__arkhamTest.figure(k)
        return { key: k, hero: f?.hero, clip: f?.clip ?? null, bones: f?.pose ? f.pose.length / 7 : 0 }
      }))
      const glbHits = routeHits.filter(h => h.seat === `seat_${i + 1}` && h.action === 'fulfilled_local').map(h => path.basename(h.url)).sort()
      return { seat: i + 1, readyMs, glbHits, targetStates: states.slice(0, 3) }
    }))

    const expectedStatic = TARGET_IDS.map(id => `${id}-r2-eco.glb`).sort()
    const allStaticOk = loadResults.every(r =>
      JSON.stringify(r.glbHits) === JSON.stringify(expectedStatic) &&
      r.targetStates.every(s => s.clip === null && s.bones > 0)
    )
    await resolveStartDecisions(pages)
    await Promise.all(pages.map(dismissModal))
    const shots = await captureTargetViews(pages, `static_${condition}`, false)
    const unexpectedConsoleErrors = consoleErrors.filter(e => !/404|Failed to load resource/i.test(e.text))
    const report = {
      condition,
      mode: 'forced_static_fallback',
      roomCode,
      allStaticOk,
      maxReadyMs: Math.max(...loadResults.map(r => r.readyMs)),
      expectedStatic,
      loadResults,
      shots,
      expected404ConsoleCount: consoleErrors.length - unexpectedConsoleErrors.length,
      unexpectedConsoleErrors,
      pageErrors,
      ok: allStaticOk && unexpectedConsoleErrors.length === 0 && pageErrors.length === 0,
    }
    fs.writeFileSync(path.join(REPORTS_DIR, `static-${condition}.json`), JSON.stringify(report, null, 2), 'utf-8')
    console.log(JSON.stringify({ staticCondition: condition, ok: report.ok, allStaticOk, maxReadyMs: report.maxReadyMs, expected404: report.expected404ConsoleCount, unexpectedErr: unexpectedConsoleErrors.length, pageErr: pageErrors.length }))
    return report
  } finally {
    await Promise.all(contexts.map(c => c.close().catch(() => {})))
  }
}

function buildComparisonSheets(ecoRound, combRound) {
  const results = []
  // 1. Overview & normal gameplay zoom
  results.push(runSheet({
    title: 'Arkham Web 6P — Vista Geral e Zoom Normal da Partida',
    subtitle: 'active_eco (R1) vs candidate_combined | 1180×760, sombras ON, raf30',
    cols: 2,
    cell_w: 580,
    cell_h: 374,
    out: toRelPosix(path.join(SHEETS_DIR, 'compare_overview_and_zoom.png')),
    panels: [
      { path: ecoRound.shots.overview_iso, label: 'Eco ativo (R1) · Vista geral (iso)', tag: 'active_eco' },
      { path: combRound.shots.overview_iso, label: 'Combinado (R3) · Vista geral (iso)', tag: 'candidate_combined' },
      { path: ecoRound.shots.normal_play_zoom, label: 'Eco ativo (R1) · Zoom normal (locate)', tag: 'active_eco' },
      { path: combRound.shots.normal_play_zoom, label: 'Combinado (R3) · Zoom normal (locate)', tag: 'candidate_combined' },
    ],
  }))

  // 2. Per-investigator inspect + minDistance closeup + clips
  for (const [id, title] of [
    ['stella-clark', 'Stella Clark — Botões, Fivela e Clipes (Web Real)'],
    ['mark-harrigan', 'Mark Harrigan — Casaco, Rosto e Clipes (Web Real)'],
    ['diana-stanley', 'Diana Stanley — Adaga, Silhueta, Materiais e Clipes (Web Real)'],
  ]) {
    const panels = [
      { path: ecoRound.shots[`${id}_inspect`], label: 'Eco ativo · Inspect (6.1 u)', tag: 'active_eco' },
      { path: combRound.shots[`${id}_inspect`], label: 'Combinado · Inspect (6.1 u)', tag: 'candidate_combined' },
      { path: ecoRound.shots[`${id}_closeup`], label: 'Eco ativo · Perto (minDistance 5.0 u)', tag: 'active_eco' },
      { path: combRound.shots[`${id}_closeup`], label: 'Combinado · Perto (minDistance 5.0 u)', tag: 'candidate_combined' },
    ]
    // Add zoomed crop of chest/torso/dagger/coat for close inspection
    const cropBox = id === 'stella-clark'
      ? [0.34, 0.14, 0.66, 0.72]
      : id === 'mark-harrigan'
        ? [0.30, 0.14, 0.70, 0.88]
        : [0.25, 0.14, 0.75, 0.88]
    panels.push({ path: ecoRound.shots[`${id}_closeup`], label: 'Eco ativo · Recorte ampliado', tag: 'active_eco', crop: cropBox })
    panels.push({ path: combRound.shots[`${id}_closeup`], label: 'Combinado · Recorte ampliado', tag: 'candidate_combined', crop: cropBox })

    results.push(runSheet({
      title,
      subtitle: 'Mesma sala, câmera, sombras e iluminação do Arkham Web',
      cols: 2,
      cell_w: 560,
      cell_h: 360,
      out: toRelPosix(path.join(SHEETS_DIR, `compare_${id}_views.png`)),
      panels,
    }))

    const clipKeys = Object.keys(ecoRound.clipShots || {}).filter(k => k.startsWith(`${id}_`))
    const clipPanels = []
    for (const ck of clipKeys) {
      const labelTail = ck.replace(`${id}_`, '')
      clipPanels.push({ path: ecoRound.clipShots[ck], label: `Eco ativo · ${labelTail}`, tag: 'active_eco' })
      clipPanels.push({ path: combRound.clipShots[ck], label: `Combinado · ${labelTail}`, tag: 'candidate_combined' })
    }
    if (clipPanels.length) {
      results.push(runSheet({
        title: `${title} — Poses de Clipes`,
        subtitle: 'Clipes acionados pelo seletor #motionClip nas mesmas câmeras',
        cols: 2,
        cell_w: 560,
        cell_h: 360,
        out: toRelPosix(path.join(SHEETS_DIR, `compare_${id}_clips.png`)),
        panels: clipPanels,
      }))
    }
  }
  return results
}

function buildStaticSheet(stEco, stComb) {
  const panels = []
  for (const id of TARGET_IDS) {
    panels.push({ path: stEco.shots[`${id}_closeup`], label: `Estático Eco · ${id}`, tag: 'static_eco' })
    panels.push({ path: stComb.shots[`${id}_closeup`], label: `Estático Combinado · ${id}`, tag: 'static_combined' })
  }
  return runSheet({
    title: 'Fallback Estático Forçado (404 em *-anim.glb)',
    subtitle: 'Confirmação de carregamento de *-r2-eco.glb nos 3 investigadores',
    cols: 2,
    cell_w: 560,
    cell_h: 360,
    out: toRelPosix(path.join(SHEETS_DIR, 'compare_static_fallback.png')),
    panels,
  })
}

async function main() {
  const args = parseArgs(process.argv)
  for (const d of [OUT_DIR, SHOTS_DIR, SHEETS_DIR, REPORTS_DIR, SPECS_DIR]) fs.mkdirSync(d, { recursive: true })
  const assetMap = loadAssetMap()
  const { child, baseURL } = await startWebServer()
  let browser = null

  try {
    const launchArgs = args.software
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader']
      : ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader']
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: launchArgs })
    } catch {
      browser = await chromium.launch({ headless: true, args: launchArgs })
    }

    if (args.mode === 'pilot') {
      const r = await runConditionRound(browser, baseURL, assetMap, 'candidate_combined', 'pilot_combined', args.durationSec, args.software, true)
      console.log('PILOT_OK=' + r.ok)
      if (!r.ok) process.exitCode = 1
      return
    }

    if (args.mode === 'abba') {
      const r1 = await runConditionRound(browser, baseURL, assetMap, 'active_eco', 'round1_eco', args.durationSec, args.software, true)
      const r2 = await runConditionRound(browser, baseURL, assetMap, 'candidate_combined', 'round2_combined', args.durationSec, args.software, true)
      const r3 = await runConditionRound(browser, baseURL, assetMap, 'candidate_combined', 'round3_combined_rev', args.durationSec, args.software, false)
      const r4 = await runConditionRound(browser, baseURL, assetMap, 'active_eco', 'round4_eco_rev', args.durationSec, args.software, false)
      const sheets = buildComparisonSheets(r1, r2)
      const summary = {
        generated_at: new Date().toISOString(),
        excluded: ['bob-jenkins', 'nathaniel-cho'],
        heroes: HEROES,
        durationRequestedSec: args.durationSec,
        order: ['round1_eco', 'round2_combined', 'round3_combined_rev', 'round4_eco_rev'],
        refs: getRefSizes(),
        rounds: [r1, r2, r3, r4].map(r => ({
          roundName: r.roundName,
          condition: r.condition,
          ok: r.ok,
          sustainedMs: r.sustainedMs,
          renderer: r.renderer,
          maxReadyMs: r.load.maxReadyMs,
          medianReadyMs: r.load.medianReadyMs,
          reloadReadyMs: r.reloadTest.reloadReadyMs,
          assetBytesTargets: r.assetBytesTargets,
          assetBytesTotal6Anim: r.assetBytesTotal6Anim,
          avgFpsAllSeats: r.graphics.map(g => g.avgFps),
          p95AllSeats: r.graphics.map(g => g.reloaded ? g.postReload.p95IntervalMs : g.p95IntervalMs),
          medianIntAllSeats: r.graphics.map(g => g.reloaded ? g.postReload.medianIntervalMs : g.medianIntervalMs),
          over50AllSeats: r.graphics.map(g => g.reloaded ? g.postReload.over50ms : g.over50ms),
          pauseTest: r.pauseTest,
          reloadTest: r.reloadTest,
          consoleErrors: r.consoleErrors.length,
          pageErrors: r.pageErrors.length,
        })),
        sheets,
        ok: [r1, r2, r3, r4].every(r => r.ok) && sheets.every(s => s.ok),
      }
      fs.writeFileSync(path.join(REPORTS_DIR, 'abba-summary.json'), JSON.stringify(summary, null, 2), 'utf-8')
      console.log('ABBA_OK=' + summary.ok)
      if (!summary.ok) process.exitCode = 1
      return
    }

    if (args.mode === 'static') {
      const sEco = await runStaticFallbackTest(browser, baseURL, assetMap, 'active_eco')
      const sComb = await runStaticFallbackTest(browser, baseURL, assetMap, 'candidate_combined')
      const sheet = buildStaticSheet(sEco, sComb)
      const summary = { generated_at: new Date().toISOString(), sEco, sComb, sheet, ok: sEco.ok && sComb.ok && sheet.ok }
      fs.writeFileSync(path.join(REPORTS_DIR, 'static-fallback-summary.json'), JSON.stringify(summary, null, 2), 'utf-8')
      console.log('STATIC_OK=' + summary.ok)
      if (!summary.ok) process.exitCode = 1
      return
    }

    throw new Error(`Unknown mode: ${args.mode}`)
  } finally {
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
