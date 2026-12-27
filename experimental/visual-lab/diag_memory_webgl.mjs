import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..', '..')
const OUT_DIR = path.join(PROJECT_ROOT, 'artifacts', 'playwright-memory-diag')
const DB_PATH = path.join(PROJECT_ROOT, 'artifacts', 'playwright-memory-diag.sqlite')
const PORT = '4197'
const HEROES = ['daniela-reyes', 'winifred-habbamock', 'peter-chamine', 'patrice-hathaway', 'zoey-samaras', 'agatha-crane']

function startWebServer() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(DB_PATH + suffix)) fs.rmSync(DB_PATH + suffix, { force: true })
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server', 'main.js')], {
      cwd: PROJECT_ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT, ARKHAM_DB: DB_PATH },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = '', err = ''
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

const cmd = (p, c, v) => p.locator(`[data-cmd="${c}"]${v !== undefined ? `[data-v="${v}"]` : ''}`).first()
const click = async (p, c, v) => cmd(p, c, v).click()

async function dismissModal(p) {
  if (await p.evaluate(() => Boolean(document.getElementById('modal')?.open))) {
    const closeBtn = p.locator('#modal [data-cmd="close"]')
    if ((await closeBtn.count()) > 0) { await closeBtn.first().click(); await sleep(120) }
  }
}

async function attachMemoryProbe(page) {
  await page.evaluate(() => {
    window.__memInfo = null
    window.__arkhamTest.setRenderProbe((renderer, scene, camera) => {
      renderer.render(scene, camera)
      window.__memInfo = {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        programs: renderer.info.programs?.length ?? null,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      }
    })
  })
}

async function measure(cdp, page, label, forceGc = true) {
  if (forceGc) {
    await cdp.send('HeapProfiler.collectGarbage')
    await sleep(150)
    await cdp.send('HeapProfiler.collectGarbage')
    await sleep(150)
  }
  // Force one render to refresh window.__memInfo
  await page.evaluate(() => window.__arkhamTest?.setShadows?.(window.__arkhamTest.renderStats().shadows))
  await sleep(120)
  const { metrics } = await cdp.send('Performance.getMetrics')
  const map = Object.fromEntries(metrics.map(m => [m.name, m.value]))
  const webgl = await page.evaluate(() => window.__memInfo)
  const row = {
    label,
    gc: forceGc,
    jsHeapUsedMiB: +(map.JSHeapUsedSize / 1048576).toFixed(2),
    jsHeapTotalMiB: +(map.JSHeapTotalSize / 1048576).toFixed(2),
    domNodes: Math.round(map.Nodes || 0),
    eventListeners: Math.round(map.JSEventListeners || 0),
    webgl,
  }
  console.log('METRIC', JSON.stringify(row))
  return row
}

async function takeTopRetainers(cdp, label) {
  let chunks = []
  const handler = ({ chunk }) => chunks.push(chunk)
  cdp.on('HeapProfiler.addHeapSnapshotChunk', handler)
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false })
  cdp.off('HeapProfiler.addHeapSnapshotChunk', handler)
  const raw = chunks.join('')
  chunks = null
  const snap = JSON.parse(raw)
  const meta = snap.snapshot.meta
  const nf = meta.node_fields
  const nLen = nf.length
  const typeIdx = nf.indexOf('type')
  const nameIdx = nf.indexOf('name')
  const sizeIdx = nf.indexOf('self_size')
  const types = meta.node_types[typeIdx]
  const strings = snap.strings
  const nodes = snap.nodes
  const byClass = new Map()
  for (let i = 0; i < nodes.length; i += nLen) {
    const t = types[nodes[i + typeIdx]]
    const name = strings[nodes[i + nameIdx]] || t
    const sz = nodes[i + sizeIdx]
    const key = t === 'object' ? name : `${t}:${name.slice(0, 32)}`
    const cur = byClass.get(key) || { count: 0, size: 0 }
    cur.count++
    cur.size += sz
    byClass.set(key, cur)
  }
  const top = [...byClass.entries()]
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 15)
    .map(([k, v]) => ({ name: k, count: v.count, selfMiB: +(v.size / 1048576).toFixed(2) }))
  console.log('TOP_SELF_' + label, JSON.stringify(top))
  return top
}

async function run() {
  const { child, baseURL } = await startWebServer()
  let browser = null
  const contexts = []
  const pages = []
  const cdps = []
  try {
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    } catch {
      browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'] })
    }

    for (let i = 0; i < HEROES.length; i++) {
      const ctx = await browser.newContext({ baseURL, viewport: { width: 1180, height: 760 }, reducedMotion: 'no-preference' })
      contexts.push(ctx)
      await ctx.addInitScript(() => {
        localStorage.figures = 'eco'
        localStorage.quality = 'high'
        localStorage.motion = 'on'
        localStorage.animationScheduler = 'raf30'
        localStorage.arkhamSound = 'off'
      })
      const p = await ctx.newPage()
      const cdp = await ctx.newCDPSession(p)
      await cdp.send('Performance.enable')
      await cdp.send('HeapProfiler.enable')
      pages.push(p)
      cdps.push(cdp)
    }

    let roomCode
    for (let i = 0; i < HEROES.length; i++) {
      const p = pages[i]
      await p.goto('/?e2e&shadows=on')
      await click(p, 'open', i ? 'join' : 'create')
      await p.fill('#name', `Diag ${i + 1}`)
      if (i) await p.fill('#code', roomCode)
      await p.locator('#connect button').click()
      await p.locator('.lobby').waitFor({ state: 'visible', timeout: 25000 })
      if (!i) roomCode = new URL(p.url()).hash.slice(1)
      await click(p, 'choose', HEROES[i])
      await p.locator(`[data-cmd="choose"][data-v="${HEROES[i]}"].active`).waitFor({ timeout: 15000 })
    }
    await click(pages[0], 'start')
    await Promise.all(pages.map(p => p.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })))
    await sleep(1000)

    const p0 = pages[0], cdp0 = cdps[0]
    const p1 = pages[1], cdp1 = cdps[1]
    await attachMemoryProbe(p0)
    await attachMemoryProbe(p1)

    const metrics = []
    metrics.push(await measure(cdp1, p1, 'seat2_baseline_noGC', false))
    metrics.push(await measure(cdp1, p1, 'seat2_baseline_afterGC', true))
    const snapBefore = await takeTopRetainers(cdp1, 'BEFORE_RELOAD')

    // Scenario 1: Reload seat 2
    await p1.reload({ waitUntil: 'domcontentloaded' })
    await p1.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })
    await sleep(500)
    await attachMemoryProbe(p1)
    metrics.push(await measure(cdp1, p1, 'seat2_afterReload_noGC', false))
    metrics.push(await measure(cdp1, p1, 'seat2_afterReload_afterGC', true))
    const snapAfter = await takeTopRetainers(cdp1, 'AFTER_RELOAD')

    // Scenario 2: Mode switching on seat 1 (eco -> on -> eco -> off -> eco)
    metrics.push(await measure(cdp0, p0, 'seat1_eco_initial', true))
    const setFigures = async val => {
      await click(p0, 'open', 'admin')
      await p0.locator('#modal [data-cmd="open"][data-v="config"]').click()
      await p0.selectOption('#figures', val)
      await dismissModal(p0)
      if (val !== 'off') {
        await p0.waitForFunction(ids => ids.every((id, j) => window.__arkhamTest?.figure('p' + j)?.hero === id), HEROES, { timeout: 120000 })
      }
      await sleep(800)
    }
    await setFigures('on')
    metrics.push(await measure(cdp0, p0, 'seat1_afterSwitch_on', true))
    await setFigures('eco')
    metrics.push(await measure(cdp0, p0, 'seat1_afterSwitch_back_eco', true))
    await setFigures('off')
    metrics.push(await measure(cdp0, p0, 'seat1_afterSwitch_off', true))
    await setFigures('eco')
    metrics.push(await measure(cdp0, p0, 'seat1_afterSwitch_final_eco', true))

    // Scenario 3: 10 dice rolls + card draws on seat 1 to check DOM/listener/texture growth
    for (let r = 0; r < 10; r++) {
      await click(p0, 'open', 'dice')
      await p0.selectOption('#skill', 'Livre')
      await p0.fill('#mod', '4')
      await click(p0, 'roll')
      await cmd(p0, 'endRoll').waitFor({ state: 'visible', timeout: 15000 })
      await click(p0, 'endRoll')
      await cmd(p0, 'endRoll').waitFor({ state: 'hidden', timeout: 15000 })
      await dismissModal(p0)
    }
    metrics.push(await measure(cdp0, p0, 'seat1_after10Rolls_noGC', false))
    metrics.push(await measure(cdp0, p0, 'seat1_after10Rolls_afterGC', true))

    // Scenario 4: Defeat seat 6 (agatha-crane) and verify GLB disposal after death clip
    await click(pages[5], 'open', 'injury')
    await pages[5].fill('#damage', '99')
    await pages[5].locator('[data-field="direct"]').check({ timeout: 10000 })
    await click(pages[5], 'injury')
    await p0.waitForFunction(() => window.__arkhamTest?.figure('p5') === null, null, { timeout: 20000 })
    await sleep(600)
    metrics.push(await measure(cdp0, p0, 'seat1_afterDefeatSeat6_afterGC', true))

    fs.writeFileSync(path.join(OUT_DIR, 'diag-after.json'), JSON.stringify({ metrics, snapBefore, snapAfter }, null, 2))
  } finally {
    await Promise.all(contexts.map(c => c.close().catch(() => {})))
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

run().catch(err => { console.error(err); process.exit(1) })
