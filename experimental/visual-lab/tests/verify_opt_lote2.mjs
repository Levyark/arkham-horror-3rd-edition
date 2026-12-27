import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LAB_DIR = path.resolve(__dirname, '..')
const PROJECT_ROOT = path.resolve(LAB_DIR, '..', '..')
const OUT_ART_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'otimizacao-lote2')
const R2_UNITY_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'revisao-2', 'unity-source')
const SERVER_SCRIPT = path.join(LAB_DIR, 'viewer', 'server.mjs')
const SHEET_SCRIPT = path.join(LAB_DIR, 'make_sheet_opt_lote2.py')
const TARGET_IDS = ['winifred-habbamock', 'calvin-wright', 'peter-chamine', 'silas-marsh']
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])

const POSE_SPECS = {
  'winifred-habbamock': [
    { name: 'idle', clip: 'Idle', t: 0.5, view: 'front' },
    { name: 'avioezinhos', clip: 'Aviõezinhos', t: 3.5, view: 'front' },
    { name: 'insanity', clip: 'Insanity', t: 3.0, view: 'front' },
  ],
  'calvin-wright': [
    { name: 'idle', clip: 'idle', t: 0.4, view: 'front' },
    { name: 'trigger', clip: 'trigger', t: 2.0, view: 'front' },
    { name: 'insanity', clip: 'insanity', t: 1.0, view: 'front' },
  ],
  'peter-chamine': [
    { name: 'idle1_duke', clip: 'idle1', t: 0.5, view: 'front' },
    { name: 'idle2_guitar', clip: 'idle2', t: 2.5, view: 'front' },
    { name: 'insanity', clip: 'insanity', t: 1.5, view: 'front' },
  ],
  'silas-marsh': [
    { name: 'idle', clip: 'idle', t: 0.4, view: 'front' },
    { name: 'trigger', clip: 'trigger', t: 4.0, view: 'front' },
    { name: 'insanity', clip: 'insanity', t: 1.2, view: 'front' },
  ],
}

function parseArgs(argv) {
  const out = { mode: 'investigator', id: null, software: false }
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
  const idle2 = find(/^idle\s*2$/i)
  const act = find(/trigger|avi[oõ]ezinhos|grito|angry|arm/i) || names.find(n => n !== idle && n !== idle2 && !/death|morte|delay|insan/i.test(n))
  const ins = find(/insan/i)
  const del = find(/delay/i)
  const dth = find(/death|morte/i)
  const steps = []
  let prev = null
  const push = (to, mode = 'hard', loop = true) => { if (to) { steps.push({ from: prev, to, mode, loop, fadeSec: 0.25 }); prev = to } }
  push(idle, 'hard', true)
  if (idle2) { push(idle2, 'crossFade', true); push(idle, 'crossFade', true) }
  if (act) { push(act, 'hard', false); push(idle, 'crossFade', true) }
  if (ins) { push(ins, 'crossFade', true); push(idle, 'hard', true) }
  if (del) { push(del, 'hard', false); push(idle, 'crossFade', true) }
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

    if (args.mode === 'investigator') {
      const id = args.id
      if (!id) throw new Error('--id required for --mode investigator')
      const variantUrls = {
        faithful: { static: `/art-r2/${id}-r2.glb`, anim: `/art-r2/${id}-r2-anim.glb`, tag: 'faithful', label: 'Fiel R2' },
        eco_atual: { static: `/art-r2/${id}-r2-eco.glb`, anim: `/art-r2/${id}-r2-eco-anim.glb`, tag: 'eco_atual', label: 'Eco Atual' },
        combined: { static: `/opt-lote2/candidates/${id}.glb`, anim: `/opt-lote2/candidates/${id}-anim.glb`, tag: 'combined', label: 'Novo Eco' },
      }

      const bench = {}
      for (const [vk, info] of Object.entries(variantUrls)) {
        bench[`${vk}_static`] = await benchLoad(page, id, info.static, 3)
        bench[`${vk}_anim`] = await benchLoad(page, id, info.anim, 3)
      }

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
        clipChecks.push({ ...cr, pass_lote2: okC })
      }
      const transSteps = buildGenericTransitions(loadComb.clips || [])
      const transRes = await page.evaluate(s => window.__VISUAL_LAB__.verifyTransitions({ steps: s }), transSteps)

      // Special integrity checks for Winifred (morph targets) and Peter (Duke/guitar STEP tracks)
      const specialCheck = await page.evaluate(targetId => {
        const lab = window.__VISUAL_LAB__
        if (targetId === 'winifred-habbamock') {
          const st = lab.seekClipExact('Idle', 0.0, true)
          return { type: 'winifred_morphs', ok: Boolean(st && st.visibleMeshCount > 0), visibleMeshCount: st?.visibleMeshCount ?? 0 }
        }
        if (targetId === 'peter-chamine') {
          const s1 = lab.seekClipExact('idle1', 0.5, true)
          const s2 = lab.seekClipExact('idle2', 2.5, true)
          return {
            type: 'peter_duke_guitar',
            ok: Boolean(s1 && s2 && s1.visibleMeshCount > 0 && s2.visibleMeshCount > s1.visibleMeshCount),
            idle1Visible: s1?.visibleMeshCount ?? 0,
            idle2Visible: s2?.visibleMeshCount ?? 0,
          }
        }
        return { type: 'standard', ok: true }
      }, id)

      const fRef = bench.faithful_anim
      const cRef = bench.combined_anim
      const clipNamesMatch = JSON.stringify((fRef.clips || []).map(x => x.name).sort()) === JSON.stringify((cRef.clips || []).map(x => x.name).sort())
      const durDiffMax = Math.max(0, ...(fRef.clips || []).map(fc => {
        const cc = (cRef.clips || []).find(x => x.name === fc.name)
        return cc ? Math.abs(cc.duration - fc.duration) : 999
      }))
      const heightDiffM = Math.abs((cRef.height_m || 0) - (fRef.height_m || 0))
      const footDiffM = (cRef.bounds_min && fRef.bounds_min) ? Math.abs(cRef.bounds_min[1] - fRef.bounds_min[1]) : 0

      // Capture side-by-side PNGs across 3 variants (Fiel R2, Eco Atual, Novo Eco)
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
        await page.evaluate(({ c, t }) => window.__VISUAL_LAB__.seekClipExact(c, t, true), { c: poses[0].clip, t: poses[0].t })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('face'))
        await canvas.screenshot({ path: path.join(shotDir, `${vk}_face.png`) })
        await page.evaluate(() => window.__VISUAL_LAB__.setView('back'))
        await canvas.screenshot({ path: path.join(shotDir, `${vk}_back.png`) })
      }

      const posePanels = []
      for (const ps of poses) {
        for (const [vk, info] of Object.entries(variantUrls)) {
          posePanels.push({ path: path.join(shotDir, `${vk}_${ps.name}.png`), label: `${info.label} · ${ps.name}`, tag: info.tag })
        }
      }
      const s1 = runSheet({
        title: `${id} — Fiel R2 vs Eco Atual vs Novo Eco (Lote 2)`,
        subtitle: `Poses: ${poses.map(p => `${p.clip}@${p.t}s`).join(', ')} | core glTF 2.0`,
        cols: 3,
        cell_w: 440,
        cell_h: 340,
        out: path.join(OUT_ART_DIR, 'sheets', `${id}_compare_poses.png`),
        panels: posePanels,
      })

      const closePanels = []
      for (const [vw, lbl] of [['face', 'Rosto'], ['back', 'Costas']]) {
        for (const [vk, info] of Object.entries(variantUrls)) {
          closePanels.push({ path: path.join(shotDir, `${vk}_${vw}.png`), label: `${info.label} · ${lbl}`, tag: info.tag })
        }
      }
      const unityIdleP = path.join(R2_UNITY_DIR, id, 'idle_front.png')
      if (fs.existsSync(unityIdleP)) {
        closePanels.push({ path: unityIdleP, label: 'Unity Fonte · idle', tag: 'unity' })
      }
      const s2 = runSheet({
        title: `${id} — Rosto, Costas e Fonte Unity`,
        subtitle: 'Inspeção de detalhes faciais, cabelo, acessórios e normal maps',
        cols: 3,
        cell_w: 440,
        cell_h: 340,
        out: path.join(OUT_ART_DIR, 'sheets', `${id}_compare_closeup.png`),
        panels: closePanels,
      })

      const idCons = consoleErrors.slice(cStart)
      const idPage = pageErrors.slice(pStart)
      const parityOk = clipNamesMatch && durDiffMax <= 0.002 && heightDiffM <= 0.015 && footDiffM <= 0.015
      const ok = Boolean(loadComb.ok) && allClipsOk && Boolean(transRes.ok) && Boolean(specialCheck.ok) && parityOk && !cRef.has_non_finite && idCons.length === 0 && idPage.length === 0

      const rep = {
        generated_at: new Date().toISOString(),
        id,
        ok,
        renderer: rendererInfo,
        bench,
        parity: { clipNamesMatch, durDiffMax: +durDiffMax.toFixed(5), heightDiffM: +heightDiffM.toFixed(4), footDiffM: +footDiffM.toFixed(4), parityOk },
        special_check: specialCheck,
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
        clips_ok: `${clipChecks.filter(c => c.pass_lote2).length}/${clipChecks.length}`,
        trans_ok: Boolean(transRes.ok),
        tris_before: fRef.triangles,
        tris_after: cRef.triangles,
        load_ms_faithful: fRef.median_load_ms,
        load_ms_eco_atual: bench.eco_atual_anim.median_load_ms,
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
          label: 'Antes · Fiéis R2',
          tag: 'faithful',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'mark-harrigan', url: '/art-r2/mark-harrigan-r2-anim.glb' },
            { id: 'winifred-habbamock', url: '/art-r2/winifred-habbamock-r2-anim.glb' },
            { id: 'calvin-wright', url: '/art-r2/calvin-wright-r2-anim.glb' },
            { id: 'peter-chamine', url: '/art-r2/peter-chamine-r2-anim.glb' },
            { id: 'silas-marsh', url: '/art-r2/silas-marsh-r2-anim.glb' },
          ],
        },
        {
          key: 'before_eco_atual',
          label: 'Antes · Eco Atual',
          tag: 'eco_atual',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'mark-harrigan', url: '/art-r2/mark-harrigan-r2-eco-anim.glb' },
            { id: 'winifred-habbamock', url: '/art-r2/winifred-habbamock-r2-eco-anim.glb' },
            { id: 'calvin-wright', url: '/art-r2/calvin-wright-r2-eco-anim.glb' },
            { id: 'peter-chamine', url: '/art-r2/peter-chamine-r2-eco-anim.glb' },
            { id: 'silas-marsh', url: '/art-r2/silas-marsh-r2-eco-anim.glb' },
          ],
        },
        {
          key: 'after_optimized',
          label: 'Depois · Novo Eco Lote 2',
          tag: 'combined',
          items: [
            { id: 'agnes-baker-ref', url: '/ref/agnes-baker-anim.glb' },
            { id: 'mark-harrigan', url: '/art-r2/mark-harrigan-r2-eco-anim.glb' },
            { id: 'winifred-habbamock', url: '/opt-lote2/candidates/winifred-habbamock-anim.glb' },
            { id: 'calvin-wright', url: '/opt-lote2/candidates/calvin-wright-anim.glb' },
            { id: 'peter-chamine', url: '/opt-lote2/candidates/peter-chamine-anim.glb' },
            { id: 'silas-marsh', url: '/opt-lote2/candidates/silas-marsh-anim.glb' },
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
          screenshot: toRelPosix(pngP),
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
        title: `Composição 6P Lote 2 (${args.software ? 'SwiftShader' : 'GPU'}) — Fiel vs Eco Atual vs Novo Eco`,
        subtitle: 'Agnes (ref) + Mark (Eco) + Winifred + Calvin + Peter + Silas (sem Bob/Nathaniel)',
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
