import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LAB_DIR = path.resolve(__dirname, '..')
const PROJECT_ROOT = path.resolve(LAB_DIR, '..', '..')
const OUT_ART_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'otimizacao-stella-mark-diana')
const R2_UNITY_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'revisao-2', 'unity-source')
const SERVER_SCRIPT = path.join(LAB_DIR, 'viewer', 'server.mjs')
const SHEET_SCRIPT = path.join(LAB_DIR, 'make_sheet_opt_smd.py')
const TARGET_IDS = ['stella-clark', 'mark-harrigan', 'diana-stanley']
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])

const POSE_SPECS = {
  'stella-clark': [
    { name: 'idle', clip: 'Idle 1', t: 0.0, view: 'front' },
    { name: 'grito', clip: 'Grito', t: 1.4, view: 'front' },
    { name: 'delayed_sit', clip: 'Delayed', t: 3.0, view: 'front' },
  ],
  'mark-harrigan': [
    { name: 'idle', clip: 'idle', t: 0.0, view: 'front' },
    { name: 'trigger', clip: 'trigger', t: 1.2, view: 'front' },
    { name: 'insanity', clip: 'insanity', t: 1.0, view: 'front' },
  ],
  'diana-stanley': [
    { name: 'idle', clip: 'idle', t: 0.0, view: 'front' },
    { name: 'trigger', clip: 'trigger', t: 4.5, view: 'front' },
    { name: 'death', clip: 'death', t: 1.8, view: 'front' },
  ],
}

function parseArgs(argv) {
  const out = { mode: 'baseline', id: null, software: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) out.mode = argv[++i]
    else if (a === '--id' && argv[i + 1]) out.id = argv[++i]
    else if (a === '--software') out.software = true
  }
  return out
}

function median(arr) {
  if (!arr.length) return 0
  const s = arr.slice().sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function startViewerServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_SCRIPT, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    const timer = setTimeout(() => { child.kill(); reject(new Error(`Server start timeout: ${err}`)) }, 15000)
    child.stdout.on('data', chunk => {
      out += chunk.toString()
      const m = /VIEWER_URL=(http:\/\/127\.0\.0\.1:\d+)/.exec(out)
      if (m) { clearTimeout(timer); resolve({ child, url: m[1] }) }
    })
    child.stderr.on('data', chunk => { err += chunk.toString() })
    child.on('exit', code => { clearTimeout(timer); reject(new Error(`Server exited (${code}): ${err}`)) })
  })
}

async function benchLoad(page, id, url, runs = 3) {
  const loads = []
  let last = null
  for (let i = 0; i < runs; i++) {
    last = await page.evaluate(({ id, u }) => window.__VISUAL_LAB__.loadUrl(id, u), { id, u: url })
    if (!last.ok) return last
    loads.push(last.loadMs)
  }
  return {
    ok: true,
    url,
    median_load_ms: +median(loads).toFixed(2),
    load_runs_ms: loads.map(x => +x.toFixed(2)),
    triangles: last.meta.triCount,
    meshes: last.meta.meshCount,
    visible_meshes: last.state.visibleMeshCount,
    materials: last.meta.materialCount,
    textures: last.meta.textureCount,
    bones: last.meta.boneCount,
    height_m: last.state.heightM,
    bounds_min: last.state.boundsMin,
    bounds_max: last.state.boundsMax,
    has_non_finite: last.meta.hasNonFinite,
    memory: last.memory,
    render: last.render,
    clips: last.clips,
  }
}

function buildGenericTransitions(clips) {
  const names = clips.map(c => c.name)
  const find = re => names.find(n => re.test(n)) || null
  const idle = find(/^idle\s*1$/i) || find(/^idle$/i) || names[0]
  const act = find(/trigger|grito|angry|arm/i) || names.find(n => n !== idle && !/death|morte|delay/i.test(n))
  const ins = find(/insan/i)
  const del = find(/delay/i)
  const dth = find(/death|morte/i)
  const steps = []
  let prev = null
  const push = (to, mode = 'hard', loop = true) => { if (to) { steps.push({ from: prev, to, mode, loop, fadeSec: 0.25 }); prev = to } }
  push(idle, 'hard', true)
  if (act) { push(act, 'hard', false); push(idle, 'crossFade', true) }
  if (ins) { push(ins, 'crossFade', true); push(idle, 'hard', true) }
  if (del) { push(del, 'hard', /stella/i.test(idle) ? true : false); push(idle, 'crossFade', true) }
  if (dth) { push(dth, 'hard', false); push(idle, 'crossFade', true) }
  return steps
}

function toRelPosix(p) {
  return path.relative(PROJECT_ROOT, p).replace(/\\/g, '/')
}

function runSheet(specObj) {
  const specDir = path.join(OUT_ART_DIR, 'sheet-specs')
  fs.mkdirSync(specDir, { recursive: true })
  const relSpec = {
    ...specObj,
    out: toRelPosix(specObj.out),
    panels: (specObj.panels || []).map(p => ({ ...p, path: toRelPosix(p.path) })),
  }
  const sp = path.join(specDir, `${path.basename(specObj.out, '.png')}.json`)
  fs.writeFileSync(sp, JSON.stringify(relSpec, null, 2), 'utf-8')
  const res = spawnSync('python', ['-X', 'utf8', SHEET_SCRIPT, '--spec', sp], { cwd: PROJECT_ROOT, encoding: 'utf-8' })
  return { ok: res.status === 0, stdout: res.stdout.trim(), stderr: res.stderr.trim() }
}

async function main() {
  const args = parseArgs(process.argv)
  fs.mkdirSync(path.join(OUT_ART_DIR, 'reports'), { recursive: true })
  fs.mkdirSync(path.join(OUT_ART_DIR, 'shots'), { recursive: true })
  fs.mkdirSync(path.join(OUT_ART_DIR, 'sheets'), { recursive: true })

  if (args.id && (EXCLUDED.has(args.id) || !TARGET_IDS.includes(args.id))) {
    throw new Error(`Invalid target id: ${args.id}`)
  }

  const clsPath = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'revisao-2', 'clip-classification.json')
  const clsData = fs.existsSync(clsPath) ? JSON.parse(fs.readFileSync(clsPath, 'utf-8')) : { models: {} }

  const { child, url } = await startViewerServer()
  let browser = null
  const consoleErrors = []
  const pageErrors = []

  try {
    const launchArgs = args.software
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader']
      : ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader']
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: launchArgs })
    } catch {
      browser = await chromium.launch({ headless: true, args: launchArgs })
    }
    const context = await browser.newContext({ viewport: { width: 1280, height: 760 } })
    const page = await context.newPage()
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    page.on('pageerror', err => pageErrors.push(err.message))

    await page.goto(`${url}/?rev=2&autoload=0`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => Boolean(window.__VISUAL_LAB__ && window.__VISUAL_LAB__.getCatalog().items.length > 0), { timeout: 20000 })
    const rendererInfo = await page.evaluate(() => window.__VISUAL_LAB__.getRendererInfo())
    const canvas = page.locator('#viewport canvas')

    if (args.mode === 'baseline') {
      const results = {}
      for (const id of TARGET_IDS) {
        results[id] = {
          faithful_static: await benchLoad(page, id, `/candidates/${id}.glb`, 3),
          faithful_anim: await benchLoad(page, id, `/candidates/${id}-anim.glb`, 3),
          economic_r1_static: await benchLoad(page, id, `/candidates-opt/${id}.glb`, 3),
          economic_r1_anim: await benchLoad(page, id, `/candidates-opt/${id}-anim.glb`, 3),
        }
        console.log(JSON.stringify({
          id,
          faithful_anim_ms: results[id].faithful_anim.median_load_ms,
          eco_r1_anim_ms: results[id].economic_r1_anim.median_load_ms,
          anim_tris: results[id].faithful_anim.triangles,
        }))
      }
      const rep = { generated_at: new Date().toISOString(), renderer: rendererInfo, console_errors: consoleErrors, page_errors: pageErrors, results }
      const rp = path.join(OUT_ART_DIR, 'reports', 'baseline-metrics.json')
      fs.writeFileSync(rp, JSON.stringify(rep, null, 2), 'utf-8')
      console.log(`REPORT=${rp}`)
      if (consoleErrors.length || pageErrors.length) process.exitCode = 1
      return
    }

    if (args.mode === 'investigator') {
      const id = args.id
      if (!id) throw new Error('--id required for --mode investigator')
      const variantUrls = {
        faithful: { static: `/candidates/${id}.glb`, anim: `/candidates/${id}-anim.glb`, tag: 'faithful', label: 'Fiel R1' },
        eco_r1: { static: `/candidates-opt/${id}.glb`, anim: `/candidates-opt/${id}-anim.glb`, tag: 'eco_r1', label: 'Eco R1' },
        geom_only: { static: `/opt-smd/ablation/${id}/${id}-geom.glb`, anim: `/opt-smd/ablation/${id}/${id}-anim-geom.glb`, tag: 'geom', label: 'Só Geom' },
        tex_only: { static: `/opt-smd/ablation/${id}/${id}-tex.glb`, anim: `/opt-smd/ablation/${id}/${id}-anim-tex.glb`, tag: 'tex', label: 'Só Tex' },
        combined: { static: `/opt-smd/candidates/${id}.glb`, anim: `/opt-smd/candidates/${id}-anim.glb`, tag: 'combined', label: 'Combinado' },
      }

      const bench = {}
      for (const [vk, info] of Object.entries(variantUrls)) {
        bench[`${vk}_static`] = await benchLoad(page, id, info.static, 3)
        bench[`${vk}_anim`] = await benchLoad(page, id, info.anim, 3)
      }

      // Full clip/transition/accessory/reset validation on combined animated GLB
      const cStart = consoleErrors.length
      const pStart = pageErrors.length
      const loadComb = await page.evaluate(({ id, u }) => window.__VISUAL_LAB__.loadUrl(id, u), { id, u: variantUrls.combined.anim })
      const clsModel = clsData.models?.[id]?.clips || {}
      const clipChecks = []
      let allClipsOk = true
      for (const c of loadComb.clips || []) {
        const ci = clsModel[c.name] || {}
        const cr = await page.evaluate(({ name, opts }) => window.__VISUAL_LAB__.verifyClipRealTime(name, opts), {
          name: c.name,
          opts: {
            looping: ci.loop !== undefined ? Boolean(ci.loop) : !/death|morte|delay/i.test(c.name),
            terminal: Boolean(ci.terminal),
            sampleSteps: 36,
            measureDeformedVerts: true,
            maxVerts: 1400,
          },
        })
        const okC = cr.ok && !cr.hasNonFinite && cr.resetPosErrM <= 0.005 && cr.resetRotErrDeg <= 1.0 && cr.resetAccOk
        if (!okC) allClipsOk = false
        clipChecks.push({ ...cr, pass_smd: okC })
      }
      const transSteps = buildGenericTransitions(loadComb.clips || [])
      const transRes = await page.evaluate(s => window.__VISUAL_LAB__.verifyTransitions({ steps: s }), transSteps)

      // Parity vs faithful reference
      const fRef = bench.faithful_anim
      const cRef = bench.combined_anim
      const clipNamesMatch = JSON.stringify((fRef.clips || []).map(x => x.name).sort()) === JSON.stringify((cRef.clips || []).map(x => x.name).sort())
      const durDiffMax = Math.max(0, ...(fRef.clips || []).map(fc => {
        const cc = (cRef.clips || []).find(x => x.name === fc.name)
        return cc ? Math.abs(cc.duration - fc.duration) : 999
      }))
      const heightDiffM = Math.abs((cRef.height_m || 0) - (fRef.height_m || 0))
      const footDiffM = (cRef.bounds_min && fRef.bounds_min) ? Math.abs(cRef.bounds_min[1] - fRef.bounds_min[1]) : 0

      // Capture side-by-side PNGs across all 5 variants
      const shotDir = path.join(OUT_ART_DIR, 'shots', id)
      fs.mkdirSync(shotDir, { recursive: true })
      const poses = POSE_SPECS[id]
      for (const [vk, info] of Object.entries(variantUrls)) {
        await page.evaluate(({ id, u }) => window.__VISUAL_LAB__.loadUrl(id, u), { id, u: info.anim })
        for (const ps of poses) {
          await page.evaluate(({ c, t }) => window.__VISUAL_LAB__.seekClipExact(c, t, true), { c: ps.clip, t: ps.t })
          await page.evaluate(v => window.__VISUAL_LAB__.setView(v), ps.view)
          await canvas.screenshot({ path: path.join(shotDir, `${vk}_${ps.name}.png`) })
        }
        // Closeup face & back from primary idle pose
        await page.evaluate(({ c, t }) => window.__VISUAL_LAB__.seekClipExact(c, t, true), { c: poses[0].clip, t: 0.0 })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('face'))
        await canvas.screenshot({ path: path.join(shotDir, `${vk}_face.png`) })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('back'))
        await canvas.screenshot({ path: path.join(shotDir, `${vk}_back.png`) })
      }

      // Build 2 labeled comparison sheets per investigator
      const posePanels = []
      for (const ps of poses) {
        for (const [vk, info] of Object.entries(variantUrls)) {
          posePanels.push({ path: path.join(shotDir, `${vk}_${ps.name}.png`), label: `${info.label} · ${ps.name}`, tag: info.tag })
        }
      }
      const s1 = runSheet({
        title: `${id} — Comparação Lado a Lado (Fiel vs Eco R1 vs Ablação vs Combinado)`,
        subtitle: `Poses equivalentes: ${poses.map(p => `${p.clip}@${p.t}s`).join(', ')} | core glTF 2.0`,
        cols: 5,
        out: path.join(OUT_ART_DIR, 'sheets', `${id}_compare_poses.png`),
        panels: posePanels,
      })

      const closePanels = []
      for (const [vw, lbl] of [['face', 'Rosto'], ['back', 'Costas']]) {
        for (const [vk, info] of Object.entries(variantUrls)) {
          closePanels.push({ path: path.join(shotDir, `${vk}_${vw}.png`), label: `${info.label} · ${lbl}`, tag: info.tag })
        }
      }
      // Append Unity source idle reference panel + note
      const unityIdleP = path.join(R2_UNITY_DIR, id, 'idle_front.png')
      if (fs.existsSync(unityIdleP)) {
        closePanels.push({ path: unityIdleP, label: 'Unity Fonte · idle', tag: 'unity' })
      }
      const s2 = runSheet({
        title: `${id} — Rosto, Costas e Fonte Unity`,
        subtitle: `Inspeção de silhueta, mãos, rosto, cabelo/acessórios e normal maps`,
        cols: 5,
        out: path.join(OUT_ART_DIR, 'sheets', `${id}_compare_closeup.png`),
        panels: closePanels,
      })

      const idCons = consoleErrors.slice(cStart)
      const idPage = pageErrors.slice(pStart)
      const parityOk = clipNamesMatch && durDiffMax <= 0.002 && heightDiffM <= 0.015 && footDiffM <= 0.015
      const ok = Boolean(loadComb.ok) && allClipsOk && Boolean(transRes.ok) && parityOk && !cRef.has_non_finite && idCons.length === 0 && idPage.length === 0

      const rep = {
        generated_at: new Date().toISOString(),
        id,
        ok,
        renderer: rendererInfo,
        bench,
        parity: { clipNamesMatch, durDiffMax: +durDiffMax.toFixed(5), heightDiffM: +heightDiffM.toFixed(4), footDiffM: +footDiffM.toFixed(4), parityOk },
        clips_all_ok: allClipsOk,
        clips: clipChecks,
        transitions_ok: Boolean(transRes.ok),
        controls: transRes.controls,
        sheets: { poses: s1, closeup: s2 },
        console_errors: idCons,
        page_errors: idPage,
      }
      const rp = path.join(OUT_ART_DIR, 'reports', `playwright-opt-${id}.json`)
      fs.writeFileSync(rp, JSON.stringify(rep, null, 2), 'utf-8')
      console.log(JSON.stringify({
        id,
        ok,
        parityOk,
        clips_ok: `${clipChecks.filter(c => c.pass_smd).length}/${clipChecks.length}`,
        trans_ok: Boolean(transRes.ok),
        tris_before: fRef.triangles,
        tris_after: cRef.triangles,
        load_ms_faithful: fRef.median_load_ms,
        load_ms_eco_r1: bench.economic_r1_anim?.median_load_ms ?? bench.eco_r1_anim?.median_load_ms,
        load_ms_combined: cRef.median_load_ms,
        console_errors: idCons.length,
        page_errors: idPage.length,
      }))
      if (!ok) process.exitCode = 1
      return
    }

    if (args.mode === 'stress') {
      const sets = [
        {
          key: 'before_faithful',
          label: 'Antes · Fiéis R1/R2',
          tag: 'faithful',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'daniela-reyes', url: '/revisao-2/candidates/daniela-reyes-anim.glb' },
            { id: 'minh-thi-phan', url: '/revisao-2/candidates/minh-thi-phan-anim.glb' },
            { id: 'stella-clark', url: '/candidates/stella-clark-anim.glb' },
            { id: 'mark-harrigan', url: '/candidates/mark-harrigan-anim.glb' },
            { id: 'diana-stanley', url: '/candidates/diana-stanley-anim.glb' },
          ],
        },
        {
          key: 'before_economic_r1',
          label: 'Antes · Eco R1',
          tag: 'eco_r1',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'daniela-reyes', url: '/revisao-2/candidates/daniela-reyes-anim.glb' },
            { id: 'minh-thi-phan', url: '/revisao-2/candidates/minh-thi-phan-anim.glb' },
            { id: 'stella-clark', url: '/candidates-opt/stella-clark-anim.glb' },
            { id: 'mark-harrigan', url: '/candidates-opt/mark-harrigan-anim.glb' },
            { id: 'diana-stanley', url: '/candidates-opt/diana-stanley-anim.glb' },
          ],
        },
        {
          key: 'after_optimized',
          label: 'Depois · Otimizados',
          tag: 'combined',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'daniela-reyes', url: '/revisao-2/candidates/daniela-reyes-anim.glb' },
            { id: 'minh-thi-phan', url: '/revisao-2/candidates/minh-thi-phan-anim.glb' },
            { id: 'stella-clark', url: '/opt-smd/candidates/stella-clark-anim.glb' },
            { id: 'mark-harrigan', url: '/opt-smd/candidates/mark-harrigan-anim.glb' },
            { id: 'diana-stanley', url: '/opt-smd/candidates/diana-stanley-anim.glb' },
          ],
        },
      ]

      const suffix = args.software ? 'software' : 'gpu'
      const results = {}
      const panels = []
      for (const st of sets) {
        for (const it of st.items) {
          if (EXCLUDED.has(it.id)) throw new Error(`EXCLUSION VIOLATION: ${it.id}`)
        }
        const cStart = consoleErrors.length
        const pStart = pageErrors.length
        const cr = await page.evaluate(its => window.__VISUAL_LAB__.loadCompositionUrls(its), st.items)
        const fr = await page.evaluate(() => window.__VISUAL_LAB__.measureAnimatedFrames(20, 1 / 30))
        const pngP = path.join(OUT_ART_DIR, 'shots', `_comp6_${st.key}_${suffix}.png`)
        await canvas.screenshot({ path: pngP })
        panels.push({ path: pngP, label: `${st.label} (${fr.avgFrameMs}ms, ${cr.totalTris} tris)`, tag: st.tag })
        results[st.key] = {
          ok: Boolean(cr.ok) && consoleErrors.slice(cStart).length === 0 && pageErrors.slice(pStart).length === 0,
          composition: cr,
          animated_frames: fr,
          screenshot: path.relative(PROJECT_ROOT, pngP).replace(/\\/g, '/'),
          console_errors: consoleErrors.slice(cStart),
          page_errors: pageErrors.slice(pStart),
        }
        console.log(`STRESS_${suffix.toUpperCase()}_${st.key}:`, JSON.stringify({
          ok: results[st.key].ok,
          loadMs: cr.loadMs,
          tris: cr.totalTris,
          avgFrameMs: fr.avgFrameMs,
          maxFrameMs: fr.maxFrameMs,
          geo: fr.memory.geometries,
          tex: fr.memory.textures,
          calls: fr.render.calls,
        }))
      }

      const sheetRes = runSheet({
        title: `Composição 6P (${args.software ? 'SwiftShader' : 'GPU'}) — Antes (Fiel / Eco R1) vs Depois (Otimizado)`,
        subtitle: 'Mesma cena: Agnes (ref) + Daniela (R2) + Minh (R2) + Stella + Mark + Diana (sem Bob/Nathaniel)',
        cols: 3,
        cell_w: 480,
        cell_h: 360,
        out: path.join(OUT_ART_DIR, 'sheets', `_comp6_compare_${suffix}.png`),
        panels,
      })

      const overallOk = Object.values(results).every(r => r.ok) && consoleErrors.length === 0 && pageErrors.length === 0
      const rep = {
        generated_at: new Date().toISOString(),
        renderer: rendererInfo,
        isSoftware: rendererInfo.isSoftware,
        resolution: [rendererInfo.width, rendererInfo.height],
        ok: overallOk,
        results,
        sheet: sheetRes,
        console_errors: consoleErrors,
        page_errors: pageErrors,
      }
      const rp = path.join(OUT_ART_DIR, 'reports', `playwright-stress-${suffix}.json`)
      fs.writeFileSync(rp, JSON.stringify(rep, null, 2), 'utf-8')
      console.log(`REPORT=${rp}`)
      if (!overallOk) process.exitCode = 1
      return
    }
  } finally {
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
