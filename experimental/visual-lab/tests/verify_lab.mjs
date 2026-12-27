import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LAB_DIR = path.resolve(__dirname, '..')
const PROJECT_ROOT = path.resolve(LAB_DIR, '..', '..')
const ARTIFACTS_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab')
const SERVER_SCRIPT = path.join(LAB_DIR, 'viewer', 'server.mjs')
const SHEET_SCRIPT = path.join(LAB_DIR, 'make_sheet.py')

function parseArgs(argv) {
  const out = { ids: null, all: false, stress: false, software: false, compareOpt: false, skipSheets: false, viewport: [960, 720] }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--ids' && argv[i + 1]) out.ids = argv[++i].split(',').map(s => s.trim()).filter(Boolean)
    else if (a === '--all') out.all = true
    else if (a === '--stress') out.stress = true
    else if (a === '--software') out.software = true
    else if (a === '--compare-opt') out.compareOpt = true
    else if (a === '--skip-sheets') out.skipSheets = true
  }
  return out
}

function slug(s) {
  return String(s || 'clip').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'clip'
}

function startViewerServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_SCRIPT, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error(`Viewer server start timeout: ${err}`))
    }, 15000)
    child.stdout.on('data', chunk => {
      out += chunk.toString()
      const m = /VIEWER_URL=(http:\/\/127\.0\.0\.1:\d+)/.exec(out)
      if (m) {
        clearTimeout(timer)
        resolve({ child, url: m[1] })
      }
    })
    child.stderr.on('data', chunk => { err += chunk.toString() })
    child.on('exit', code => {
      clearTimeout(timer)
      reject(new Error(`Viewer server exited early (${code}): ${err}`))
    })
  })
}

async function waitForViewerReady(page) {
  await page.waitForFunction(() => Boolean(window.__VISUAL_LAB__ && window.__VISUAL_LAB__.getCatalog().items.length > 0), { timeout: 20000 })
}

function pickRepresentativeClips(clips) {
  const chosen = []
  const used = new Set()
  const patterns = [/idle(?!.*wave)/i, /trigger|shoot|combat|angry|avio/i, /insan|agony|grito/i, /death|morte/i]
  for (const re of patterns) {
    const hit = clips.find(c => !used.has(c.name) && re.test(c.name) && c.duration > 0.1)
    if (hit) {
      chosen.push(hit)
      used.add(hit.name)
    }
  }
  if (chosen.length < 3) {
    for (const c of clips) {
      if (!used.has(c.name) && c.duration > 0.1) {
        chosen.push(c)
        used.add(c.name)
      }
      if (chosen.length >= 3) break
    }
  }
  return chosen.slice(0, 4)
}

async function run() {
  const args = parseArgs(process.argv)
  fs.mkdirSync(path.join(ARTIFACTS_DIR, 'reports'), { recursive: true })
  fs.mkdirSync(path.join(ARTIFACTS_DIR, 'shots'), { recursive: true })
  fs.mkdirSync(path.join(ARTIFACTS_DIR, 'sheets'), { recursive: true })

  const { child, url } = await startViewerServer()
  let browser = null
  const consoleErrors = []
  const pageErrors = []

  try {
    // Launch isolated browser context; use GPU hardware by default or SwiftShader when --software is passed
    const launchArgs = args.software
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader']
      : ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader']
    try {
      browser = await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: launchArgs,
      })
    } catch {
      browser = await chromium.launch({
        headless: true,
        args: launchArgs,
      })
    }

    const context = await browser.newContext({ viewport: { width: 1280, height: 760 } })
    const page = await context.newPage()
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    page.on('pageerror', err => pageErrors.push(err.message))

    await page.goto(`${url}/?autoload=0`, { waitUntil: 'domcontentloaded' })
    await waitForViewerReady(page)

    const rendererInfo = await page.evaluate(() => window.__VISUAL_LAB__.getRendererInfo())
    const catalog = await page.evaluate(() => window.__VISUAL_LAB__.getCatalog())
    const byId = new Map(catalog.items.map(i => [i.id, i]))

    const targetIds = args.all
      ? catalog.items.map(i => i.id)
      : (args.ids && args.ids.length ? args.ids : [])

    const results = {}
    const canvasLocator = page.locator('#viewport canvas')

    for (const id of targetIds) {
      const item = byId.get(id)
      if (!item) {
        results[id] = { ok: false, error: 'not_in_viewer_catalog' }
        continue
      }
      const idConsoleStart = consoleErrors.length
      const idPageStart = pageErrors.length
      const shotDir = path.join(ARTIFACTS_DIR, 'shots', id)
      fs.mkdirSync(shotDir, { recursive: true })

      // 1. Validate static GLB if available
      let staticRes = null
      if (item.hasStatic) {
        staticRes = await page.evaluate(({ id }) => window.__VISUAL_LAB__.load(id, 'static'), { id })
      }

      // 2. Load animated GLB (or static if no animated)
      const mainVariant = item.hasAnim ? 'anim' : 'static'
      const loadRes = await page.evaluate(({ id, v }) => window.__VISUAL_LAB__.load(id, v), { id, v: mainVariant })
      if (!loadRes.ok || loadRes.meta?.hasNonFinite) {
        results[id] = { ok: false, static: staticRes, anim: loadRes, error: loadRes.error || 'non_finite_bounds' }
        continue
      }

      // 3. Test every clip via AnimationMixer
      const clipResults = []
      for (const c of loadRes.clips || []) {
        const cr = await page.evaluate(({ name }) => window.__VISUAL_LAB__.sampleClip(name), { name: c.name })
        clipResults.push(cr)
      }

      // Reset to rest pose for geometry/texture captures (or idle frame 0 if idle exists)
      const idleClip = (loadRes.clips || []).find(c => /^idle(?!.*wave)/i.test(c.name)) || (loadRes.clips || [])[0]
      if (idleClip) {
        await page.evaluate(({ name }) => window.__VISUAL_LAB__.seekClip(name, 0.0), { name: idleClip.name })
      } else {
        await page.evaluate(() => window.__VISUAL_LAB__.restoreRest())
      }

      await page.evaluate(() => window.__VISUAL_LAB__.setCompareAgnes(false))
      for (const [viewName, fname] of [['front', 'front.png'], ['sideR', 'side.png'], ['back', 'back.png'], ['face', 'face.png']]) {
        await page.evaluate(v => window.__VISUAL_LAB__.setView(v), viewName)
        await canvasLocator.screenshot({ path: path.join(shotDir, fname) })
      }

      if (id !== 'agnes-baker-ref') {
        await page.evaluate(() => window.__VISUAL_LAB__.setCompareAgnes(true))
        await canvasLocator.screenshot({ path: path.join(shotDir, 'compare_agnes.png') })
        await page.evaluate(() => window.__VISUAL_LAB__.setCompareAgnes(false))
      }

      // Capture representative animated poses at mid-clip (0.5)
      const repClips = pickRepresentativeClips(loadRes.clips || [])
      for (const rc of repClips) {
        await page.evaluate(({ name }) => window.__VISUAL_LAB__.seekClip(name, 0.45), { name: rc.name })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('front'))
        await canvasLocator.screenshot({ path: path.join(shotDir, `clip_${slug(rc.name)}.png`) })
      }

      // Restore rest check
      const restCheck = await page.evaluate(() => window.__VISUAL_LAB__.restoreRest())

      // Build contact sheet
      let sheetOk = false
      if (!args.skipSheets) {
        const sres = spawnSync('python', ['-X', 'utf8', SHEET_SCRIPT, '--id', id, '--title', `${item.name} (${id})`], {
          cwd: PROJECT_ROOT,
          encoding: 'utf-8',
        })
        sheetOk = sres.status === 0
      }

      const idConsoleErrs = consoleErrors.slice(idConsoleStart)
      const idPageErrs = pageErrors.slice(idPageStart)

      results[id] = {
        ok: loadRes.ok && (!staticRes || staticRes.ok) && idConsoleErrs.length === 0 && idPageErrs.length === 0,
        variant: mainVariant,
        static_ok: staticRes ? staticRes.ok : null,
        static_tris: staticRes?.meta?.triCount ?? null,
        static_height_m: staticRes?.meta?.heightM ?? null,
        anim_tris: loadRes.meta?.triCount ?? null,
        anim_height_m: loadRes.meta?.heightM ?? null,
        bones: loadRes.meta?.boneCount ?? 0,
        meshes: loadRes.meta?.meshCount ?? 0,
        visible_meshes: loadRes.meta?.visibleMeshCount ?? 0,
        materials: loadRes.meta?.materialCount ?? 0,
        textures: loadRes.meta?.textureCount ?? 0,
        load_ms: loadRes.loadMs,
        bounds_min: loadRes.meta?.boundsMin ?? null,
        bounds_max: loadRes.meta?.boundsMax ?? null,
        rest_visible_meshes: restCheck?.visibleMeshCount ?? null,
        clips: clipResults,
        sheet_ok: sheetOk,
        console_errors: idConsoleErrs,
        page_errors: idPageErrs,
      }
      console.log(JSON.stringify({
        id,
        ok: results[id].ok,
        h_m: results[id].static_height_m ?? results[id].anim_height_m,
        tris: results[id].static_tris ?? results[id].anim_tris,
        bones: results[id].bones,
        clips_ok: clipResults.filter(c => c.ok).length + '/' + clipResults.length,
        clips_anim: clipResults.filter(c => c.status === 'animated_verified').length,
        sheet: sheetOk,
      }))
    }

    // Compare faithful vs economic variants
    let optResults = null
    if (args.compareOpt) {
      optResults = {}
      for (const item of catalog.items) {
        if (!item.hasOptAnim && !item.hasOptStatic) continue
        const cmpDir = path.join(ARTIFACTS_DIR, 'shots', '_opt_compare')
        fs.mkdirSync(cmpDir, { recursive: true })
        const faithfulVar = item.hasOptAnim ? 'anim' : 'static'
        const optVar = item.hasOptAnim ? 'optAnim' : 'optStatic'
        const rF = await page.evaluate(({ id, v }) => window.__VISUAL_LAB__.load(id, v), { id: item.id, v: faithfulVar })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('front'))
        await canvasLocator.screenshot({ path: path.join(cmpDir, `${item.id}_faithful.png`) })
        const rO = await page.evaluate(({ id, v }) => window.__VISUAL_LAB__.load(id, v), { id: item.id, v: optVar })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('front'))
        await canvasLocator.screenshot({ path: path.join(cmpDir, `${item.id}_opt.png`) })
        optResults[item.id] = { faithful_ok: rF.ok, opt_ok: rO.ok, faithful_load_ms: rF.loadMs, opt_load_ms: rO.loadMs }
      }
    }

    // Stress test: 10 repeated model swaps (GPU leak check) + 6-investigator composition
    let stressResult = null
    if (args.stress) {
      const swapPool = catalog.items.filter(x => x.hasAnim).map(x => x.id)
      const memSamples = []
      const before = await page.evaluate(() => window.__VISUAL_LAB__.getRendererInfo())
      const rounds = Math.min(10, Math.max(6, swapPool.length))
      for (let i = 0; i < rounds; i++) {
        const sid = swapPool[i % swapPool.length]
        const sr = await page.evaluate(({ id }) => window.__VISUAL_LAB__.load(id, 'anim'), { id: sid })
        memSamples.push({ id: sid, geometries: sr.memory.geometries, textures: sr.memory.textures, loadMs: sr.loadMs })
      }
      // Return to first model and measure
      const finalSwap = await page.evaluate(({ id }) => window.__VISUAL_LAB__.load(id, 'anim'), { id: swapPool[0] })
      const compIds = swapPool.slice(0, 6)
      const compRes = await page.evaluate(ids => window.__VISUAL_LAB__.loadComposition6(ids), compIds)
      await canvasLocator.screenshot({ path: path.join(ARTIFACTS_DIR, 'shots', '_composition_6p.png') })
      stressResult = {
        renderer: before.renderer,
        isSoftware: before.isSoftware,
        resolution: [before.width, before.height],
        swap_rounds: rounds,
        first_model_mem_before: memSamples[0],
        first_model_mem_after: { geometries: finalSwap.memory.geometries, textures: finalSwap.memory.textures },
        mem_samples: memSamples,
        composition_6p: {
          ids: compIds,
          ...compRes,
        },
      }
      console.log('STRESS:', JSON.stringify(stressResult.composition_6p))
    }

    const reportName = args.stress
      ? (args.software ? 'playwright-stress-software.json' : 'playwright-stress.json')
      : args.compareOpt
        ? 'playwright-opt-compare.json'
        : (args.all ? 'playwright-all.json' : `playwright-${slug(targetIds.join('-')).slice(0, 60)}.json`)
    const reportPath = path.join(ARTIFACTS_DIR, 'reports', reportName)
    fs.writeFileSync(reportPath, JSON.stringify({
      generated_at: new Date().toISOString(),
      renderer: rendererInfo,
      console_errors: consoleErrors,
      page_errors: pageErrors,
      results,
      opt_compare: optResults,
      stress: stressResult,
    }, null, 2), 'utf-8')
    console.log(`REPORT=${reportPath}`)

    await context.close()
    await browser.close()
    browser = null

    const anyFail = Object.values(results).some(r => !r.ok)
    if (anyFail || pageErrors.length > 0) process.exitCode = 1
  } finally {
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
