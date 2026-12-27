import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..')
const VIEWER_DIR = __dirname
const THREE_ROOT = path.join(PROJECT_ROOT, 'node_modules', 'three')
const PRIV_LAB = path.join(PROJECT_ROOT, 'private', 'visual-lab')
const CAND_DIR = path.join(PRIV_LAB, 'candidates')
const CAND_OPT_DIR = path.join(PRIV_LAB, 'candidates-opt')
const R2_CAND_DIR = path.join(PRIV_LAB, 'revisao-2', 'candidates')
const R2_CAND_OPT_DIR = path.join(PRIV_LAB, 'revisao-2', 'candidates-opt')
const OPT_SMD_CAND_DIR = path.join(PRIV_LAB, 'otimizacao-stella-mark-diana', 'candidates')
const OPT_SMD_ABL_DIR = path.join(PRIV_LAB, 'otimizacao-stella-mark-diana', 'ablation')
const OPT_LOTE2_CAND_DIR = path.join(PRIV_LAB, 'otimizacao-lote2', 'candidates')
const REF_ART_DIR = path.join(PROJECT_ROOT, 'private', 'art')
const EXCLUDED_R2 = new Set(['bob-jenkins', 'nathaniel-cho'])
const OPT_GLB_NAME_RE = /^[a-z0-9-]+(-anim)?(-geom|-tex|-comb)?\.glb$/
const ART_R2_NAME_RE = /^[a-z0-9-]+-r2(-eco)?(-anim)?\.glb$/

const STATIC_ALLOW = new Map([
  ['/', [path.join(VIEWER_DIR, 'index.html'), 'text/html; charset=utf-8']],
  ['/index.html', [path.join(VIEWER_DIR, 'index.html'), 'text/html; charset=utf-8']],
  ['/viewer.js', [path.join(VIEWER_DIR, 'viewer.js'), 'text/javascript; charset=utf-8']],
  ['/styles.css', [path.join(VIEWER_DIR, 'styles.css'), 'text/css; charset=utf-8']],
  ['/three.module.js', [path.join(THREE_ROOT, 'build', 'three.module.js'), 'text/javascript; charset=utf-8']],
  ['/three.core.js', [path.join(THREE_ROOT, 'build', 'three.core.js'), 'text/javascript; charset=utf-8']],
  ['/OrbitControls.js', [path.join(THREE_ROOT, 'examples', 'jsm', 'controls', 'OrbitControls.js'), 'text/javascript; charset=utf-8']],
  ['/GLTFLoader.js', [path.join(THREE_ROOT, 'examples', 'jsm', 'loaders', 'GLTFLoader.js'), 'text/javascript; charset=utf-8']],
  ['/utils/BufferGeometryUtils.js', [path.join(THREE_ROOT, 'examples', 'jsm', 'utils', 'BufferGeometryUtils.js'), 'text/javascript; charset=utf-8']],
  ['/utils/SkeletonUtils.js', [path.join(THREE_ROOT, 'examples', 'jsm', 'utils', 'SkeletonUtils.js'), 'text/javascript; charset=utf-8']],
  ['/ref/agnes-baker.glb', [path.join(REF_ART_DIR, 'agnes-baker.glb'), 'model/gltf-binary']],
  ['/ref/agnes-baker-anim.glb', [path.join(REF_ART_DIR, 'agnes-baker-anim.glb'), 'model/gltf-binary']],
])

const GLB_NAME_RE = /^[a-z0-9-]+(-anim)?\.glb$/

function safeReadCatalog() {
  const manifestPath = path.join(PRIV_LAB, 'manifest.json')
  const items = []

  // Always expose Agnes Baker read-only reference
  items.push({
    id: 'agnes-baker-ref',
    name: 'Agnes Baker (Referência)',
    expansion: 'Referência original',
    batch: 'reference',
    isReference: true,
    hasStatic: fs.existsSync(path.join(REF_ART_DIR, 'agnes-baker.glb')),
    hasAnim: fs.existsSync(path.join(REF_ART_DIR, 'agnes-baker-anim.glb')),
    hasOptStatic: false,
    hasOptAnim: false,
    urls: {
      static: '/ref/agnes-baker.glb',
      anim: '/ref/agnes-baker-anim.glb',
    },
    clips: [
      { name: 'idle', suggested_role: 'idle', duration_s: 11.6 },
      { name: 'trigger', suggested_role: 'trigger', duration_s: 3.167 },
      { name: 'insanity', suggested_role: 'insanity', duration_s: 17.2 },
      { name: 'delayed', suggested_role: 'delayed', duration_s: 0.033 },
      { name: 'death', suggested_role: 'death', duration_s: 3.433 },
      { name: 'Respiracao_local', suggested_role: 'idle_alt', duration_s: 4.0 },
    ],
  })

  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    const invs = manifest.investigators || {}
    for (const id of Object.keys(invs).sort()) {
      if (id === 'agnes-baker') continue
      const rec = invs[id]
      const hasStatic = fs.existsSync(path.join(CAND_DIR, `${id}.glb`))
      const hasAnim = fs.existsSync(path.join(CAND_DIR, `${id}-anim.glb`))
      const hasOptStatic = fs.existsSync(path.join(CAND_OPT_DIR, `${id}.glb`))
      const hasOptAnim = fs.existsSync(path.join(CAND_OPT_DIR, `${id}-anim.glb`))
      if (!hasStatic && !hasAnim) continue
      const clips = (rec.bundle_inspection?.clips || []).map(c => ({
        name: c.name,
        suggested_role: c.suggested_role,
        duration_s: c.duration_s,
      }))
      items.push({
        id,
        name: rec.name || id,
        expansion: rec.expansion || '',
        batch: rec.batch || '',
        isReference: false,
        ttsScale: rec.tts_scale?.x ?? null,
        hasStatic,
        hasAnim,
        hasOptStatic,
        hasOptAnim,
        urls: {
          static: hasStatic ? `/candidates/${id}.glb` : null,
          anim: hasAnim ? `/candidates/${id}-anim.glb` : null,
          optStatic: hasOptStatic ? `/candidates-opt/${id}.glb` : null,
          optAnim: hasOptAnim ? `/candidates-opt/${id}-anim.glb` : null,
        },
        clips,
        flags: rec.bundle_inspection?.flags || [],
        pipelineStatus: rec.pipeline_status || 'pending',
      })
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    referenceHeightM: 1.8395,
    items,
  }
}

function safeReadCatalogR2() {
  const base = safeReadCatalog()
  const items = []
  for (const it of base.items) {
    const baseId = it.id === 'agnes-baker-ref' ? 'agnes-baker' : it.id
    if (EXCLUDED_R2.has(baseId) || EXCLUDED_R2.has(it.id)) continue
    if (it.isReference) {
      items.push({
        ...it,
        r1Urls: { ...it.urls },
        r2Urls: { static: null, anim: null, optStatic: null, optAnim: null },
        hasR2Static: false,
        hasR2Anim: false,
        hasR2OptStatic: false,
        hasR2OptAnim: false,
      })
      continue
    }
    const id = it.id
    const hasR2Static = fs.existsSync(path.join(R2_CAND_DIR, `${id}.glb`))
    const hasR2Anim = fs.existsSync(path.join(R2_CAND_DIR, `${id}-anim.glb`))
    const hasR2OptStatic = fs.existsSync(path.join(R2_CAND_OPT_DIR, `${id}.glb`))
    const hasR2OptAnim = fs.existsSync(path.join(R2_CAND_OPT_DIR, `${id}-anim.glb`))
    const r2Urls = {
      static: hasR2Static ? `/revisao-2/candidates/${id}.glb` : null,
      anim: hasR2Anim ? `/revisao-2/candidates/${id}-anim.glb` : null,
      optStatic: hasR2OptStatic ? `/revisao-2/candidates-opt/${id}.glb` : null,
      optAnim: hasR2OptAnim ? `/revisao-2/candidates-opt/${id}-anim.glb` : null,
    }
    const r1Urls = { ...it.urls }
    items.push({
      ...it,
      hasR2Static,
      hasR2Anim,
      hasR2OptStatic,
      hasR2OptAnim,
      r1Urls,
      r2Urls,
      urls: {
        static: r2Urls.static || r1Urls.static || null,
        anim: r2Urls.anim || r1Urls.anim || null,
        optStatic: r2Urls.optStatic || (hasR2Static ? null : r1Urls.optStatic) || null,
        optAnim: r2Urls.optAnim || (hasR2Anim ? null : r1Urls.optAnim) || null,
      },
    })
  }
  return {
    generatedAt: new Date().toISOString(),
    revision: 2,
    excludedByAuthorDecision: [...EXCLUDED_R2].sort(),
    referenceHeightM: 1.8395,
    items,
  }
}

function sendHeaders(res, status, contentType) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
  })
}

export function createLabServer() {
  return http.createServer((req, res) => {
    const rawUrl = req.url || '/'
    let pathname = '/'
    try {
      pathname = decodeURIComponent(rawUrl.split('?')[0])
    } catch {
      res.writeHead(400).end()
      return
    }

    if (pathname === '/favicon.ico') {
      res.writeHead(204).end()
      return
    }

    if (pathname === '/api/catalog.json') {
      const payload = JSON.stringify(safeReadCatalog())
      sendHeaders(res, 200, 'application/json; charset=utf-8')
      res.end(payload)
      return
    }

    if (pathname === '/api/catalog-r2.json') {
      const payload = JSON.stringify(safeReadCatalogR2())
      sendHeaders(res, 200, 'application/json; charset=utf-8')
      res.end(payload)
      return
    }

    if (STATIC_ALLOW.has(pathname)) {
      const [filePath, mime] = STATIC_ALLOW.get(pathname)
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, mime)
        res.end(data)
      })
      return
    }

    const optLote2Match = /^\/opt-lote2\/candidates\/([^/]+)$/.exec(pathname)
    if (optLote2Match) {
      const fname = optLote2Match[1]
      if (!OPT_GLB_NAME_RE.test(fname)) {
        res.writeHead(404).end()
        return
      }
      const idBase = fname.replace(/(-anim)?(-geom|-tex|-comb)?\.glb$/, '')
      if (EXCLUDED_R2.has(idBase)) {
        res.writeHead(403).end()
        return
      }
      const resolved = path.resolve(OPT_LOTE2_CAND_DIR, fname)
      if (!resolved.startsWith(path.resolve(OPT_LOTE2_CAND_DIR) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    const artR2Match = /^\/art-r2\/([^/]+)$/.exec(pathname)
    if (artR2Match) {
      const fname = artR2Match[1]
      if (!ART_R2_NAME_RE.test(fname)) {
        res.writeHead(404).end()
        return
      }
      const idBase = fname.replace(/-r2(-eco)?(-anim)?\.glb$/, '')
      if (EXCLUDED_R2.has(idBase)) {
        res.writeHead(403).end()
        return
      }
      const resolved = path.resolve(REF_ART_DIR, fname)
      if (!resolved.startsWith(path.resolve(REF_ART_DIR) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    const optSmdCandMatch = /^\/opt-smd\/candidates\/([^/]+)$/.exec(pathname)
    if (optSmdCandMatch) {
      const fname = optSmdCandMatch[1]
      if (!OPT_GLB_NAME_RE.test(fname)) {
        res.writeHead(404).end()
        return
      }
      const idBase = fname.replace(/(-anim)?(-geom|-tex|-comb)?\.glb$/, '')
      if (EXCLUDED_R2.has(idBase)) {
        res.writeHead(403).end()
        return
      }
      const resolved = path.resolve(OPT_SMD_CAND_DIR, fname)
      if (!resolved.startsWith(path.resolve(OPT_SMD_CAND_DIR) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    const optSmdAblMatch = /^\/opt-smd\/ablation\/([a-z0-9-]+)\/([^/]+)$/.exec(pathname)
    if (optSmdAblMatch) {
      const idDir = optSmdAblMatch[1]
      const fname = optSmdAblMatch[2]
      if (EXCLUDED_R2.has(idDir) || !OPT_GLB_NAME_RE.test(fname)) {
        res.writeHead(403).end()
        return
      }
      const resolved = path.resolve(OPT_SMD_ABL_DIR, idDir, fname)
      if (!resolved.startsWith(path.resolve(OPT_SMD_ABL_DIR) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    const r2Match = /^\/revisao-2\/(candidates|candidates-opt)\/([^/]+)$/.exec(pathname)
    if (r2Match) {
      const bucket = r2Match[1]
      const fname = r2Match[2]
      if (!GLB_NAME_RE.test(fname)) {
        res.writeHead(404).end()
        return
      }
      const idBase = fname.replace(/(-anim)?\.glb$/, '')
      if (EXCLUDED_R2.has(idBase)) {
        res.writeHead(403).end()
        return
      }
      const baseDir = bucket === 'candidates' ? R2_CAND_DIR : R2_CAND_OPT_DIR
      const resolved = path.resolve(baseDir, fname)
      if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    const candMatch = /^\/(candidates|candidates-opt)\/([^/]+)$/.exec(pathname)
    if (candMatch) {
      const bucket = candMatch[1]
      const fname = candMatch[2]
      if (!GLB_NAME_RE.test(fname)) {
        res.writeHead(404).end()
        return
      }
      const baseDir = bucket === 'candidates' ? CAND_DIR : CAND_OPT_DIR
      const resolved = path.resolve(baseDir, fname)
      if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) {
        res.writeHead(403).end()
        return
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404).end()
          return
        }
        sendHeaders(res, 200, 'model/gltf-binary')
        res.end(data)
      })
      return
    }

    // Deny everything else (no directory listings, no project root exposure)
    res.writeHead(404).end()
  })
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  let port = 0
  const portIdx = process.argv.indexOf('--port')
  if (portIdx >= 0 && process.argv[portIdx + 1]) {
    port = Number(process.argv[portIdx + 1])
    if (!Number.isFinite(port) || port < 0) port = 0
  }
  const server = createLabServer()
  server.listen(port, '127.0.0.1', () => {
    const addr = server.address()
    console.log(`VIEWER_URL=http://127.0.0.1:${addr.port}`)
  })
  const shutdown = () => server.close(() => process.exit(0))
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
