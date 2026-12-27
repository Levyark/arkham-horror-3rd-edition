import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LAB_DIR = path.resolve(__dirname, '..')
const PROJECT_ROOT = path.resolve(LAB_DIR, '..', '..')
const R2_ART_DIR = path.join(PROJECT_ROOT, 'artifacts', 'visual-lab', 'revisao-2')
const SERVER_SCRIPT = path.join(LAB_DIR, 'viewer', 'server.mjs')
const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])
const R2_CORRECTED_IDS = new Set(['daniela-reyes', 'minh-thi-phan', 'winifred-habbamock', 'peter-chamine'])

const TOLERANCES = {
  smoothLoopSeamPosM: 0.03,
  smoothLoopSeamRotDeg: 5.0,
  blendedLoopSourceSeamDeltaM: 0.035,
  cycle1vs2PosDiffM: 0.005,
  terminalHoldPosDiffM: 0.002,
  terminalHoldRotDiffDeg: 0.2,
  resetPosErrM: 0.005,
  resetRotErrDeg: 1.0,
  staticPoseMaxDispM: 0.02,
  winifredMinDeformedVertDispM: 0.025,
  winifredMinHeadRotDeg: 7.0,
  winifredMinMorphPeak: 0.85,
  stressMaxGeoDrift: 4,
  stressMaxTexDrift: 2,
}

function parseArgs(argv) {
  const out = { mode: 'all', ids: null, software: false, capturePriorityShots: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) out.mode = argv[++i]
    else if (a === '--ids' && argv[i + 1]) out.ids = argv[++i].split(',').map(s => s.trim()).filter(Boolean)
    else if (a === '--software') out.software = true
    else if (a === '--capture-priority-shots') out.capturePriorityShots = true
  }
  return out
}

function normName(s) {
  return String(s || '').toLowerCase().replace(/[\s:_.-]+/g, '')
}

function findAccVisible(accMap, name) {
  if (!accMap) return null
  const target = normName(name)
  for (const [k, v] of Object.entries(accMap)) {
    const nk = normName(k)
    if (nk === target || nk === `mr${target}` || nk === `smr${target}`) return Boolean(v)
  }
  return null
}

function findAccPresent(state, name) {
  if (!state) return false
  const target = normName(name)
  const all = [...(state.visibleMeshes || []), ...(state.hiddenMeshes || [])]
  return all.some(k => {
    const nk = normName(k)
    return nk === target || nk === `mr${target}` || nk === `smr${target}`
  })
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

function buildGenericTransitionSpec(clips) {
  const names = clips.map(c => c.name)
  const find = re => names.find(n => re.test(n)) || null
  const idle = find(/^idle(?!.*wave)/i) || find(/idle/i) || names[0]
  const actionA = find(/trigger|shoot|combat|angry|arm|avio/i) || names.find(n => n !== idle && !/death|morte|delay/i.test(n))
  const actionB = find(/insan|agony|grito|special|sitting|idle2|playing/i) || names.find(n => n !== idle && n !== actionA && !/death|morte/i.test(n))
  const delayed = find(/delay/i)
  const death = find(/death|morte/i)
  const steps = []
  let prev = null
  const push = (to, mode = 'hard', loop = true, fadeSec = 0.25) => {
    if (!to) return
    steps.push({ from: prev, to, mode, loop, fadeSec })
    prev = to
  }
  push(idle, 'hard', true)
  if (actionA) {
    push(actionA, 'hard', false)
    push(idle, 'crossFade', true, 0.25)
  }
  if (actionA && actionB) {
    push(actionA, 'hard', false)
    push(actionB, 'crossFade', true, 0.2)
  }
  if (delayed) {
    push(delayed, 'hard', false)
    push(idle, 'crossFade', true, 0.2)
  }
  if (death) {
    push(death, 'hard', false)
    push(idle, 'hard', true)
    push(death, 'crossFade', false, 0.2)
    push(idle, 'crossFade', true, 0.25)
  }
  return { steps }
}

function buildPriorityTransitionSpec(id) {
  if (id === 'daniela-reyes') {
    return {
      steps: [
        { from: null, to: 'Idle', mode: 'hard', loop: true },
        { from: 'Idle', to: 'Sitting', mode: 'hard', loop: true },
        { from: 'Sitting', to: 'Idle', mode: 'hard', loop: true },
        { from: 'Idle', to: 'Sitting', mode: 'crossFade', loop: true, fadeSec: 0.25 },
        { from: 'Sitting', to: 'Death', mode: 'crossFade', loop: false, fadeSec: 0.25 },
        { from: 'Death', to: 'Sitting', mode: 'hard', loop: true },
        { from: 'Sitting', to: 'Agony', mode: 'hard', loop: true },
        { from: 'Agony', to: 'Sitting', mode: 'crossFade', loop: true, fadeSec: 0.2 },
        { from: 'Sitting', to: 'Angry', mode: 'hard', loop: false },
        { from: 'Angry', to: 'Arm', mode: 'crossFade', loop: false, fadeSec: 0.2 },
        { from: 'Arm', to: 'Sitting', mode: 'hard', loop: true },
        { from: 'Sitting', to: 'Idle', mode: 'crossFade', loop: true, fadeSec: 0.25 },
      ],
      expectAfter: clipName => [{ name: 'Box Wood', visible: clipName === 'Sitting' }],
      expectRest: [{ name: 'Box Wood', visible: false }],
    }
  }
  if (id === 'minh-thi-phan') {
    return {
      steps: [
        { from: null, to: 'idle', mode: 'hard', loop: true },
        { from: 'idle', to: 'trigger', mode: 'crossFade', loop: false, fadeSec: 0.2 },
        { from: 'trigger', to: 'insanity', mode: 'crossFade', loop: true, fadeSec: 0.2 },
        { from: 'insanity', to: 'idle', mode: 'hard', loop: true },
        { from: 'idle', to: 'delayed', mode: 'hard', loop: false },
        { from: 'delayed', to: 'idle', mode: 'crossFade', loop: true, fadeSec: 0.2 },
        { from: 'idle', to: 'death', mode: 'hard', loop: false },
        { from: 'death', to: 'idle', mode: 'hard', loop: true },
        { from: 'idle', to: 'death', mode: 'crossFade', loop: false, fadeSec: 0.2 },
        { from: 'death', to: 'trigger', mode: 'crossFade', loop: false, fadeSec: 0.2 },
      ],
      expectAfter: clipName => [{ name: 'Poems', visible: clipName === 'idle' || clipName === 'trigger' }],
      expectRest: [{ name: 'Poems', visible: true }],
    }
  }
  if (id === 'peter-chamine') {
    const dukeProps = ['neck_cloth', 'RaiderDog_Mesh:0.001', 'DogRaider_eyes:0.001']
    return {
      steps: [
        { from: null, to: 'idle2', mode: 'hard', loop: true },
        { from: 'idle2', to: 'idle1', mode: 'hard', loop: true },
        { from: 'idle1', to: 'idle2', mode: 'crossFade', loop: true, fadeSec: 0.25 },
        { from: 'idle2', to: 'insanity', mode: 'hard', loop: true },
        { from: 'insanity', to: 'idle2', mode: 'hard', loop: true },
        { from: 'idle2', to: 'delayed', mode: 'crossFade', loop: true, fadeSec: 0.2 },
        { from: 'delayed', to: 'death', mode: 'hard', loop: false },
        { from: 'death', to: 'idle1', mode: 'crossFade', loop: true, fadeSec: 0.25 },
        { from: 'idle1', to: 'idle2', mode: 'hard', loop: true },
      ],
      expectAfter: clipName => [
        { name: 'guitar', visible: clipName === 'idle2' },
        ...dukeProps.map(p => ({ name: p, visible: clipName === 'idle2' || clipName === 'idle1' })),
      ],
      expectRest: [
        { name: 'guitar', visible: true },
        ...dukeProps.map(p => ({ name: p, visible: true })),
      ],
    }
  }
  return null
}

function evaluateClipMetrics(cr, clsInfo) {
  const kind = clsInfo?.kind || (cr.terminal ? 'terminal' : (cr.looping ? 'smooth_loop' : 'one_shot'))
  const issues = []
  if (!cr.ok || cr.hasNonFinite) issues.push('non_finite_or_error')
  if (cr.resetPosErrM > TOLERANCES.resetPosErrM) issues.push(`reset_pos_err:${cr.resetPosErrM}>${TOLERANCES.resetPosErrM}`)
  if (cr.resetRotErrDeg > TOLERANCES.resetRotErrDeg) issues.push(`reset_rot_err:${cr.resetRotErrDeg}>${TOLERANCES.resetRotErrDeg}`)
  if (!cr.resetAccOk) issues.push('reset_accessory_mismatch')

  if (kind === 'source_static_pose') {
    if (cr.maxBoneDispM > TOLERANCES.staticPoseMaxDispM) issues.push(`unexpected_disp:${cr.maxBoneDispM}`)
  } else if (kind === 'terminal') {
    if (cr.terminalHoldPosDiffM !== null && cr.terminalHoldPosDiffM > TOLERANCES.terminalHoldPosDiffM) {
      issues.push(`terminal_hold_pos:${cr.terminalHoldPosDiffM}`)
    }
    if (cr.terminalHoldRotDiffDeg !== null && cr.terminalHoldRotDiffDeg > TOLERANCES.terminalHoldRotDiffDeg) {
      issues.push(`terminal_hold_rot:${cr.terminalHoldRotDiffDeg}`)
    }
  } else if (kind === 'smooth_loop') {
    if (cr.seam1PosJumpM !== null && cr.seam1PosJumpM > TOLERANCES.smoothLoopSeamPosM) {
      issues.push(`seam1_pos:${cr.seam1PosJumpM}>${TOLERANCES.smoothLoopSeamPosM}`)
    }
    if (cr.seam2PosJumpM !== null && cr.seam2PosJumpM > TOLERANCES.smoothLoopSeamPosM) {
      issues.push(`seam2_pos:${cr.seam2PosJumpM}>${TOLERANCES.smoothLoopSeamPosM}`)
    }
    if (cr.seam1RotJumpDeg !== null && cr.seam1RotJumpDeg > TOLERANCES.smoothLoopSeamRotDeg) {
      issues.push(`seam1_rot:${cr.seam1RotJumpDeg}>${TOLERANCES.smoothLoopSeamRotDeg}`)
    }
    if (cr.cycle1vs2PosDiffM !== null && cr.cycle1vs2PosDiffM > TOLERANCES.cycle1vs2PosDiffM) {
      issues.push(`cycle_drift:${cr.cycle1vs2PosDiffM}>${TOLERANCES.cycle1vs2PosDiffM}`)
    }
  } else if (kind === 'source_blended_loop') {
    const srcSeam = clsInfo?.source_seam_pos_m
    if (typeof srcSeam === 'number' && cr.seam1PosJumpM !== null) {
      if (Math.abs(cr.seam1PosJumpM - srcSeam) > TOLERANCES.blendedLoopSourceSeamDeltaM) {
        issues.push(`seam_vs_source:${cr.seam1PosJumpM}_vs_${srcSeam}`)
      }
    }
    if (cr.cycle1vs2PosDiffM !== null && cr.cycle1vs2PosDiffM > TOLERANCES.cycle1vs2PosDiffM) {
      issues.push(`cycle_drift:${cr.cycle1vs2PosDiffM}>${TOLERANCES.cycle1vs2PosDiffM}`)
    }
  }
  return {
    passed: issues.length === 0,
    kind,
    role: clsInfo?.role || 'clip',
    source_seam_pos_m: clsInfo?.source_seam_pos_m ?? null,
    issues,
  }
}

async function run() {
  const args = parseArgs(process.argv)
  fs.mkdirSync(path.join(R2_ART_DIR, 'reports'), { recursive: true })
  fs.mkdirSync(path.join(R2_ART_DIR, 'shots'), { recursive: true })

  const clsPath = path.join(R2_ART_DIR, 'clip-classification.json')
  const classification = fs.existsSync(clsPath) ? JSON.parse(fs.readFileSync(clsPath, 'utf-8')) : { models: {} }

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
    const catalog = await page.evaluate(() => window.__VISUAL_LAB__.getCatalog())

    // Hard exclusion assertion
    for (const it of catalog.items) {
      if (EXCLUDED.has(it.id)) {
        throw new Error(`EXCLUSION VIOLATION: ${it.id} appeared in /api/catalog-r2.json`)
      }
    }
    const byId = new Map(catalog.items.map(i => [i.id, i]))
    const canvasLocator = page.locator('#viewport canvas')

    const report = {
      generated_at: new Date().toISOString(),
      mode: args.mode,
      excluded_by_author_decision: [...EXCLUDED].sort(),
      in_scope_catalog_count: catalog.items.length,
      tolerances: TOLERANCES,
      renderer: rendererInfo,
      variants_tested: {},
      priority_captures: [],
      stress: null,
      console_errors: [],
      page_errors: [],
      ok: true,
    }

    async function testSingleVariant(item, variantKey, fileUrl, isR2Strict, isKnownR1Defective) {
      const baseId = item.isReference ? 'agnes-baker' : item.id
      const clsModel = classification.models?.[baseId] || { clips: {} }
      const cStart = consoleErrors.length
      const pStart = pageErrors.length

      const loadRes = await page.evaluate(({ id, u }) => window.__VISUAL_LAB__.loadUrl(id, u), { id: item.id, u: fileUrl })
      if (!loadRes.ok || loadRes.meta?.hasNonFinite) {
        return {
          id: item.id, variant: variantKey, url: fileUrl, ok: false,
          error: loadRes.error || 'non_finite_load',
          console_errors: consoleErrors.slice(cStart),
          page_errors: pageErrors.slice(pStart),
        }
      }

      const isStatic = variantKey.toLowerCase().includes('static')
      const accIssues = []
      if (isStatic && isR2Strict && baseId === 'daniela-reyes') {
        if (findAccPresent(loadRes.state, 'Box Wood')) accIssues.push('daniela_static_contains_box_wood')
      }

      const clipReports = []
      let transReport = null
      if (!isStatic) {
        for (const c of loadRes.clips || []) {
          const ci = clsModel.clips?.[c.name] || {}
          const cr = await page.evaluate(
            ({ name, opts }) => window.__VISUAL_LAB__.verifyClipRealTime(name, opts),
            {
              name: c.name,
              opts: {
                looping: ci.loop !== undefined ? Boolean(ci.loop) : !/death|morte|delay/i.test(c.name),
                terminal: Boolean(ci.terminal),
                sampleSteps: baseId === 'winifred-habbamock' && c.name === 'Idle' ? Math.max(36, Math.min(180, Math.ceil(c.duration * 30))) : 36,
                measureDeformedVerts: true,
                maxVerts: baseId === 'winifred-habbamock' ? 4000 : 1200,
              },
            }
          )
          const ev = evaluateClipMetrics(cr, ci)
          // Priority strict accessory / morph checks for R2 corrected models
          if (isR2Strict) {
            if (baseId === 'daniela-reyes') {
              const bw = cr.accessories['mr_Box Wood'] || cr.accessories['Box Wood'] || cr.accessories['mr_Box_Wood']
              if (!bw) ev.issues.push('missing_box_wood_node')
              else if (c.name === 'Sitting' && !(bw.visTrue > 0 && bw.visFalse === 0)) ev.issues.push(`box_wood_not_always_visible_in_Sitting:${JSON.stringify(bw)}`)
              else if (c.name !== 'Sitting' && !(bw.visFalse > 0 && bw.visTrue === 0)) ev.issues.push(`box_wood_visible_in_${c.name}:${JSON.stringify(bw)}`)
            } else if (baseId === 'minh-thi-phan') {
              const pm = cr.accessories['mr_Poems'] || cr.accessories['Poems']
              if (!pm) ev.issues.push('missing_poems_node')
              else if ((c.name === 'idle' || c.name === 'trigger') && !(pm.visTrue > 0 && pm.visFalse === 0)) ev.issues.push(`poems_hidden_in_${c.name}:${JSON.stringify(pm)}`)
              else if (['death', 'delayed', 'insanity'].includes(c.name) && !(pm.visFalse > 0 && pm.visTrue === 0)) ev.issues.push(`poems_visible_in_${c.name}:${JSON.stringify(pm)}`)
            } else if (baseId === 'peter-chamine') {
              for (const prop of ['guitar', 'neck_cloth', 'RaiderDog_Mesh:0.001', 'DogRaider_eyes:0.001']) {
                const matchKey = Object.keys(cr.accessories).find(k => {
                  const nk = normName(k)
                  const np = normName(prop)
                  return nk === np || nk === `mr${np}` || nk === `smr${np}`
                })
                const rec = matchKey ? cr.accessories[matchKey] : null
                const shouldBeVisible = prop === 'guitar' ? (c.name === 'idle2') : (c.name === 'idle2' || c.name === 'idle1')
                if (!rec) ev.issues.push(`missing_prop_${prop}`)
                else if (shouldBeVisible && !(rec.visTrue > 0 && rec.visFalse === 0)) ev.issues.push(`${prop}_not_visible_in_${c.name}`)
                else if (!shouldBeVisible && !(rec.visFalse > 0 && rec.visTrue === 0)) ev.issues.push(`${prop}_visible_in_${c.name}`)
              }
            } else if (baseId === 'winifred-habbamock' && c.name === 'Idle') {
              if (cr.maxDeformedVertDispM < TOLERANCES.winifredMinDeformedVertDispM) {
                ev.issues.push(`winifred_idle_vert_disp_low:${cr.maxDeformedVertDispM}`)
              }
              const mrAll = Object.values(cr.morphWeightRanges || {})[0] || {}
              const pMax = mrAll.Piscar ? mrAll.Piscar[1] : 0
              const eMax = mrAll.Expressao ? mrAll.Expressao[1] : 0
              if (pMax < TOLERANCES.winifredMinMorphPeak) ev.issues.push(`winifred_piscar_peak_low:${pMax}`)
              if (eMax < TOLERANCES.winifredMinMorphPeak) ev.issues.push(`winifred_expressao_peak_low:${eMax}`)
            }
            ev.passed = ev.issues.length === 0
          }
          clipReports.push({ ...cr, eval: ev })
        }

        // Transitions & controls
        const prioSpec = isR2Strict ? buildPriorityTransitionSpec(baseId) : null
        const transSpec = prioSpec || buildGenericTransitionSpec(loadRes.clips || [])
        transReport = await page.evaluate(s => window.__VISUAL_LAB__.verifyTransitions({ steps: s }), transSpec.steps)
        if (prioSpec && transReport.ok) {
          for (const tr of transReport.transitions) {
            const expectedList = prioSpec.expectAfter(tr.to)
            for (const exp of expectedList) {
              const got = findAccVisible(tr.after.accessories, exp.name)
              if (got !== exp.visible) {
                accIssues.push(`transition_${tr.from}->${tr.to}_${tr.mode}:${exp.name}_got=${got}_exp=${exp.visible}`)
              }
            }
          }
          for (const exp of prioSpec.expectRest) {
            const got = findAccVisible(transReport.restAfter.accessories, exp.name)
            if (got !== exp.visible) {
              accIssues.push(`rest_after:${exp.name}_got=${got}_exp=${exp.visible}`)
            }
          }
        }
      }

      const idCons = consoleErrors.slice(cStart)
      const idPage = pageErrors.slice(pStart)
      const clipsAllPass = clipReports.every(c => c.eval.passed)
      const transPass = !transReport || transReport.ok
      const strictOk = loadRes.ok && clipsAllPass && transPass && accIssues.length === 0 && idCons.length === 0 && idPage.length === 0
      const ok = isKnownR1Defective ? (loadRes.ok && idCons.length === 0 && idPage.length === 0) : strictOk

      return {
        id: item.id,
        variant: variantKey,
        url: fileUrl,
        ok,
        strict_ok: strictOk,
        is_r2_strict: isR2Strict,
        baseline_defect_confirmed: isKnownR1Defective && !strictOk,
        load_ms: loadRes.loadMs,
        triangles: loadRes.meta.triCount,
        bones: loadRes.meta.boneCount,
        meshes: loadRes.meta.meshCount,
        visible_meshes_rest: loadRes.state.visibleMeshes,
        hidden_meshes_rest: loadRes.state.hiddenMeshes,
        morph_targets_rest: loadRes.state.morphTargets,
        height_m: loadRes.state.heightM,
        bounds_min: loadRes.state.boundsMin,
        bounds_max: loadRes.state.boundsMax,
        accessory_issues: accIssues,
        clips: clipReports,
        transitions_ok: transPass,
        controls: transReport?.controls || null,
        transition_count: transReport?.transitions?.length || 0,
        console_errors: idCons,
        page_errors: idPage,
      }
    }

    // Determine target items and variants
    const itemsToRun = args.ids
      ? args.ids.map(id => {
          if (EXCLUDED.has(id)) throw new Error(`EXCLUSION VIOLATION in --ids: ${id}`)
          return byId.get(id === 'agnes-baker' ? 'agnes-baker-ref' : id)
        }).filter(Boolean)
      : catalog.items

    if (args.mode === 'priority' || args.mode === 'all' || args.mode === 'baseline' || args.mode === 'opt') {
      for (const item of itemsToRun) {
        const baseId = item.isReference ? 'agnes-baker' : item.id
        const isCorrected = R2_CORRECTED_IDS.has(baseId)
        const jobs = []
        if (args.mode === 'priority') {
          if (!isCorrected) continue
          if (item.r1Urls?.static) jobs.push(['r1_static', item.r1Urls.static, false, true])
          if (item.r1Urls?.anim) jobs.push(['r1_anim', item.r1Urls.anim, false, true])
          if (item.r2Urls?.static) jobs.push(['r2_static', item.r2Urls.static, true, false])
          if (item.r2Urls?.anim) jobs.push(['r2_anim', item.r2Urls.anim, true, false])
          if (item.r2Urls?.optStatic) jobs.push(['r2_opt_static', item.r2Urls.optStatic, true, false])
          if (item.r2Urls?.optAnim) jobs.push(['r2_opt_anim', item.r2Urls.optAnim, true, false])
        } else if (args.mode === 'baseline') {
          if (item.r1Urls?.static) jobs.push(['r1_static', item.r1Urls.static, false, isCorrected])
          if (item.r1Urls?.anim) jobs.push(['r1_anim', item.r1Urls.anim, false, isCorrected])
        } else if (args.mode === 'opt') {
          if (item.r1Urls?.optStatic) jobs.push(['r1_opt_static', item.r1Urls.optStatic, false, isCorrected])
          if (item.r1Urls?.optAnim) jobs.push(['r1_opt_anim', item.r1Urls.optAnim, false, isCorrected])
          if (item.r2Urls?.optStatic) jobs.push(['r2_opt_static', item.r2Urls.optStatic, true, false])
          if (item.r2Urls?.optAnim) jobs.push(['r2_opt_anim', item.r2Urls.optAnim, true, false])
        } else {
          // mode === 'all'
          if (item.r1Urls?.static) jobs.push(['r1_static', item.r1Urls.static, false, isCorrected])
          if (item.r1Urls?.anim) jobs.push(['r1_anim', item.r1Urls.anim, false, isCorrected])
          if (item.r1Urls?.optStatic) jobs.push(['r1_opt_static', item.r1Urls.optStatic, false, isCorrected])
          if (item.r1Urls?.optAnim) jobs.push(['r1_opt_anim', item.r1Urls.optAnim, false, isCorrected])
          if (item.r2Urls?.static) jobs.push(['r2_static', item.r2Urls.static, true, false])
          if (item.r2Urls?.anim) jobs.push(['r2_anim', item.r2Urls.anim, true, false])
          if (item.r2Urls?.optStatic) jobs.push(['r2_opt_static', item.r2Urls.optStatic, true, false])
          if (item.r2Urls?.optAnim) jobs.push(['r2_opt_anim', item.r2Urls.optAnim, true, false])
        }

        const bucket = {}
        for (const [vKey, vUrl, strict, knownDef] of jobs) {
          const res = await testSingleVariant(item, vKey, vUrl, strict, knownDef)
          bucket[vKey] = res
          if (!res.ok) report.ok = false
          console.log(JSON.stringify({
            id: item.id,
            variant: vKey,
            ok: res.ok,
            strict_ok: res.strict_ok,
            clips_pass: `${(res.clips || []).filter(c => c.eval.passed).length}/${(res.clips || []).length}`,
            trans_ok: res.transitions_ok,
            acc_issues: res.accessory_issues,
          }))
        }
        report.variants_tested[item.id] = bucket
      }
    }

    // Priority Before/After & Unity-vs-GLB matched captures
    if (args.capturePriorityShots) {
      const shotPlans = [
        { id: 'daniela-reyes', rev: 'r1', clip: 'Idle', t: 1.0, view: 'front', file: 'before_idle.png' },
        { id: 'daniela-reyes', rev: 'r1', clip: null, t: 0, view: 'front', file: 'before_static.png', isStatic: true },
        { id: 'daniela-reyes', rev: 'r1', clip: 'Sitting', t: 3.15, view: 'front', file: 'before_sitting.png' },
        { id: 'daniela-reyes', rev: 'r2', clip: 'Idle', t: 1.0, view: 'front', file: 'after_idle.png' },
        { id: 'daniela-reyes', rev: 'r2', clip: null, t: 0, view: 'front', file: 'after_static.png', isStatic: true },
        { id: 'daniela-reyes', rev: 'r2', clip: 'Sitting', t: 3.15, view: 'front', file: 'after_sitting.png' },
        { id: 'daniela-reyes', rev: 'r2', clip: 'Death', t: 1.65, view: 'front', file: 'after_death.png' },

        { id: 'minh-thi-phan', rev: 'r1', clip: 'idle', t: 1.0, view: 'front', file: 'before_idle.png' },
        { id: 'minh-thi-phan', rev: 'r1', clip: 'death', t: 1.55, view: 'front', file: 'before_death.png' },
        { id: 'minh-thi-phan', rev: 'r1', clip: 'insanity', t: 1.5, view: 'front', file: 'before_insanity.png' },
        { id: 'minh-thi-phan', rev: 'r2', clip: 'idle', t: 1.0, view: 'front', file: 'after_idle.png' },
        { id: 'minh-thi-phan', rev: 'r2', clip: 'trigger', t: 1.35, view: 'front', file: 'after_trigger.png' },
        { id: 'minh-thi-phan', rev: 'r2', clip: 'death', t: 1.55, view: 'front', file: 'after_death.png' },
        { id: 'minh-thi-phan', rev: 'r2', clip: 'insanity', t: 1.5, view: 'front', file: 'after_insanity.png' },
        { id: 'minh-thi-phan', rev: 'r2', clip: 'delayed', t: 0.0, view: 'front', file: 'after_delayed.png' },

        { id: 'winifred-habbamock', rev: 'r1', clip: 'Idle', t: 0.0, view: 'face', file: 'before_idle_t0.png' },
        { id: 'winifred-habbamock', rev: 'r1', clip: 'Idle', t: 0.9, view: 'face', file: 'before_idle_peak.png' },
        { id: 'winifred-habbamock', rev: 'r2', clip: 'Idle', t: 0.0, view: 'face', file: 'after_idle_t0.png' },
        { id: 'winifred-habbamock', rev: 'r2', clip: 'Idle', t: 0.9, view: 'face', file: 'after_idle_peak.png' },
        { id: 'winifred-habbamock', rev: 'r2', clip: 'Idle', t: 2.0, view: 'face', file: 'after_idle_mid.png' },
        { id: 'winifred-habbamock', rev: 'r2', clip: 'Morte', t: 1.05, view: 'front', file: 'after_morte.png' },

        { id: 'peter-chamine', rev: 'r1', clip: 'idle2', t: 2.0, view: 'front', file: 'before_idle2.png' },
        { id: 'peter-chamine', rev: 'r1', clip: 'idle1', t: 1.0, view: 'front', file: 'before_idle1.png' },
        { id: 'peter-chamine', rev: 'r1', clip: 'death', t: 1.75, view: 'front', file: 'before_death.png' },
        { id: 'peter-chamine', rev: 'r2', clip: 'idle2', t: 2.0, view: 'front', file: 'after_idle2.png' },
        { id: 'peter-chamine', rev: 'r2', clip: 'idle1', t: 1.0, view: 'front', file: 'after_idle1.png' },
        { id: 'peter-chamine', rev: 'r2', clip: 'death', t: 1.75, view: 'front', file: 'after_death.png' },
        { id: 'peter-chamine', rev: 'r2', clip: 'insanity', t: 2.0, view: 'front', file: 'after_insanity.png' },
      ]

      // Load all 24 non-priority standing shots from unity-sample-list.json if present
      const sampleListPath = path.join(R2_ART_DIR, 'unity-sample-list.json')
      if (fs.existsSync(sampleListPath)) {
        const sampleList = JSON.parse(fs.readFileSync(sampleListPath, 'utf-8'))
        for (const s of sampleList) {
          if (EXCLUDED.has(s.id)) continue
          shotPlans.push({
            id: s.id === 'agnes-baker' ? 'agnes-baker-ref' : s.id,
            rev: 'r1',
            clip: s.clipName,
            t: s.timeSec || 0.0,
            view: s.view || 'front',
            file: 'glb_idle_front.png',
          })
        }
      } else {
        for (const [sid, clip] of [['agnes-baker-ref', 'idle'], ['jenny-barnes', 'idle'], ['stella-clark', 'Idle 1'], ['calvin-wright', 'idle'], ['mark-harrigan', 'idle'], ['silas-marsh', 'idle']]) {
          shotPlans.push({ id: sid, rev: 'r1', clip, t: 0.0, view: 'front', file: 'glb_idle_front.png' })
        }
      }

      for (const sp of shotPlans) {
        const it = byId.get(sp.id)
        if (!it) continue
        const u = sp.rev === 'r2'
          ? (sp.isStatic ? it.r2Urls?.static : it.r2Urls?.anim)
          : (sp.isStatic ? it.r1Urls?.static : it.r1Urls?.anim)
        if (!u) continue
        await page.evaluate(({ id, url }) => window.__VISUAL_LAB__.loadUrl(id, url), { id: sp.id, url: u })
        if (sp.clip) {
          await page.evaluate(({ c, t }) => window.__VISUAL_LAB__.seekClipExact(c, t, true), { c: sp.clip, t: sp.t })
        }
        await page.evaluate(v => window.__VISUAL_LAB__.setView(v), sp.view)
        const ddir = path.join(R2_ART_DIR, 'shots', sp.id === 'agnes-baker-ref' ? 'agnes-baker' : sp.id)
        fs.mkdirSync(ddir, { recursive: true })
        const outP = path.join(ddir, sp.file)
        await canvasLocator.screenshot({ path: outP })
        report.priority_captures.push({ ...sp, path: path.relative(PROJECT_ROOT, outP).replace(/\\/g, '/') })
      }

      // Also capture exact Winifred blink frame by scanning Idle for max Piscar weight
      const wf = byId.get('winifred-habbamock')
      if (wf?.r2Urls?.anim) {
        await page.evaluate(({ id, url }) => window.__VISUAL_LAB__.loadUrl(id, url), { id: wf.id, url: wf.r2Urls.anim })
        const bestBlink = await page.evaluate(() => {
          let bestT = 0
          let bestW = -1
          for (let t = 0; t <= 5.0; t += 0.05) {
            const st = window.__VISUAL_LAB__.seekClipExact('Idle', t, true)
            const mt = Object.values(st?.morphTargets || {})[0]
            if (mt) {
              const pi = mt.names.indexOf('Piscar')
              if (pi >= 0 && mt.weights[pi] > bestW) {
                bestW = mt.weights[pi]
                bestT = t
              }
            }
          }
          return { bestT: +bestT.toFixed(3), bestW: +bestW.toFixed(4) }
        })
        await page.evaluate(t => window.__VISUAL_LAB__.seekClipExact('Idle', t, true), bestBlink.bestT)
        await page.evaluate(() => window.__VISUAL_LAB__.setView('face'))
        const blinkP = path.join(R2_ART_DIR, 'shots', 'winifred-habbamock', 'after_idle_blink_max.png')
        await canvasLocator.screenshot({ path: blinkP })
        report.priority_captures.push({ id: 'winifred-habbamock', rev: 'r2', clip: 'Idle', t: bestBlink.bestT, piscar: bestBlink.bestW, file: 'after_idle_blink_max.png' })
      }
    }

    // Stress test (strictly excluding Bob & Nathaniel!)
    if (args.mode === 'stress') {
      const swapPool = catalog.items.filter(x => !EXCLUDED.has(x.id) && (x.urls.anim || x.r1Urls?.anim))
      const rounds = 12
      const memSamples = []
      for (let i = 0; i < rounds; i++) {
        const it = swapPool[i % swapPool.length]
        const u = it.urls.anim || it.r1Urls.anim
        const sr = await page.evaluate(({ id, url }) => window.__VISUAL_LAB__.loadUrl(id, url), { id: it.id, url: u })
        memSamples.push({ id: it.id, url: u, geometries: sr.memory.geometries, textures: sr.memory.textures, loadMs: sr.loadMs })
      }
      const firstIt = swapPool[0]
      const finalReturn = await page.evaluate(({ id, url }) => window.__VISUAL_LAB__.loadUrl(id, url), { id: firstIt.id, url: firstIt.urls.anim || firstIt.r1Urls.anim })

      const compIds = ['agnes-baker-ref', 'daniela-reyes', 'minh-thi-phan', 'winifred-habbamock', 'peter-chamine', 'stella-clark']
      for (const cid of compIds) {
        if (EXCLUDED.has(cid)) throw new Error(`EXCLUSION VIOLATION in 6P comp: ${cid}`)
      }
      const compRes = await page.evaluate(ids => window.__VISUAL_LAB__.loadComposition6(ids), compIds)
      const frameStats = await page.evaluate(() => window.__VISUAL_LAB__.measureAnimatedFrames(12, 1 / 30))
      const compPng = path.join(R2_ART_DIR, 'shots', args.software ? '_composition_6p_software.png' : '_composition_6p_gpu.png')
      await canvasLocator.screenshot({ path: compPng })

      const geoDrift = finalReturn.memory.geometries - memSamples[0].geometries
      const texDrift = finalReturn.memory.textures - memSamples[0].textures
      const stressOk = Boolean(compRes.ok) && Math.abs(geoDrift) <= TOLERANCES.stressMaxGeoDrift && Math.abs(texDrift) <= TOLERANCES.stressMaxTexDrift && consoleErrors.length === 0 && pageErrors.length === 0
      if (!stressOk) report.ok = false

      report.stress = {
        ok: stressOk,
        renderer: rendererInfo.renderer,
        isSoftware: rendererInfo.isSoftware,
        resolution: [rendererInfo.width, rendererInfo.height],
        swap_rounds: rounds,
        first_model_mem_before: memSamples[0],
        first_model_mem_after: { id: firstIt.id, geometries: finalReturn.memory.geometries, textures: finalReturn.memory.textures },
        geo_drift: geoDrift,
        tex_drift: texDrift,
        mem_samples: memSamples,
        composition_6p: {
          ids: compIds,
          ...compRes,
          animated_frames: frameStats,
          screenshot: path.relative(PROJECT_ROOT, compPng).replace(/\\/g, '/'),
        },
      }
      console.log('STRESS_R2:', JSON.stringify({
        ok: stressOk,
        isSoftware: rendererInfo.isSoftware,
        geoDrift,
        texDrift,
        loadMs: compRes.loadMs,
        avgFrameMs: frameStats.avgFrameMs,
        maxFrameMs: frameStats.maxFrameMs,
        calls: frameStats.render.calls,
      }))
    }

    report.console_errors = consoleErrors
    report.page_errors = pageErrors
    if (pageErrors.length > 0 || consoleErrors.length > 0) report.ok = false

    const repName = args.mode === 'stress'
      ? (args.software ? 'playwright-r2-stress-software.json' : 'playwright-r2-stress-gpu.json')
      : `playwright-r2-${args.mode}${args.software ? '-software' : ''}.json`
    const repPath = path.join(R2_ART_DIR, 'reports', repName)
    fs.writeFileSync(repPath, JSON.stringify(report, null, 2), 'utf-8')
    console.log(`REPORT=${repPath}`)
    console.log(`OVERALL_OK=${report.ok}`)

    await context.close()
    await browser.close()
    browser = null
    if (!report.ok) process.exitCode = 1
  } finally {
    if (browser) await browser.close().catch(() => {})
    child.kill()
  }
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
