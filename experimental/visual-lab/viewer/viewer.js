import * as T from 'three'
import { GLTFLoader } from '/GLTFLoader.js'
import { OrbitControls } from '/OrbitControls.js'

const $ = id => document.getElementById(id)
const viewport = $('viewport')
const modelSelect = $('modelSelect')
const variantSelect = $('variantSelect')
const clipSelect = $('clipSelect')
const compareAgnesChk = $('compareAgnes')
const gridToggleChk = $('gridToggle')
const speedSlider = $('speedSlider')
const speedVal = $('speedVal')
const timeSlider = $('timeSlider')
const timeVal = $('timeVal')
const errorBox = $('errorBox')
const errorText = $('errorText')
const statsEl = $('stats')

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = T.SRGBColorSpace
viewport.appendChild(renderer.domElement)

const gl = renderer.getContext()
const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
const rendererVendor = debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)
const rendererName = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
const isSoftwareRenderer = /swiftshader|llvmpipe|software/i.test(String(rendererName))

const scene = new T.Scene()
scene.background = new T.Color(0x1b232c)

const camera = new T.PerspectiveCamera(34, 1, 0.05, 80)
camera.position.set(0, 1.35, 4.4)

const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = false
controls.target.set(0, 0.92, 0)
controls.minDistance = 0.35
controls.maxDistance = 16
controls.update()

// Studio lighting for honest visual inspection
const hemi = new T.HemisphereLight(0xf6f8fc, 0x3b444e, 1.2)
scene.add(hemi)
const keyLight = new T.DirectionalLight(0xfff4e2, 2.2)
keyLight.position.set(2.5, 4.5, 3.8)
keyLight.castShadow = true
keyLight.shadow.mapSize.set(2048, 2048)
keyLight.shadow.camera.near = 0.5
keyLight.shadow.camera.far = 18
keyLight.shadow.camera.left = -4.5
keyLight.shadow.camera.right = 4.5
keyLight.shadow.camera.top = 4.0
keyLight.shadow.camera.bottom = -2.0
keyLight.shadow.bias = -0.0005
keyLight.shadow.normalBias = 0.02
scene.add(keyLight)

const rimLight = new T.DirectionalLight(0xc2dcf7, 0.95)
rimLight.position.set(-3.0, 2.8, -3.5)
scene.add(rimLight)

const fillLight = new T.DirectionalLight(0xffe9cf, 0.5)
fillLight.position.set(-2.6, 1.4, 2.6)
scene.add(fillLight)

// Ground receiver + scale grid + height ruler + Agnes pedestal reference ring
const stageGroup = new T.Group()
scene.add(stageGroup)

const floor = new T.Mesh(
  new T.CircleGeometry(7, 64),
  new T.MeshStandardMaterial({ color: 0x202a34, roughness: 0.95, metalness: 0.0 })
)
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
stageGroup.add(floor)

const grid = new T.GridHelper(6, 12, 0x5c7288, 0x324150)
grid.position.y = 0.002
stageGroup.add(grid)

const pedestalRef = new T.Mesh(
  new T.RingGeometry(0.45, 0.50, 48),
  new T.MeshBasicMaterial({ color: 0xd9b66c, side: T.DoubleSide })
)
pedestalRef.rotation.x = -Math.PI / 2
pedestalRef.position.y = 0.004
stageGroup.add(pedestalRef)

// Vertical ruler at X = -1.2m with ticks every 0.5m
const rulerGroup = new T.Group()
rulerGroup.position.set(-1.35, 0, 0)
const pole = new T.Mesh(
  new T.BoxGeometry(0.015, 2.5, 0.015),
  new T.MeshBasicMaterial({ color: 0x6f879e })
)
pole.position.y = 1.25
rulerGroup.add(pole)
for (let h = 0.5; h <= 2.501; h += 0.5) {
  const tick = new T.Mesh(
    new T.BoxGeometry(0.14, 0.012, 0.012),
    new T.MeshBasicMaterial({ color: Math.abs(h - 1.84) < 0.2 ? 0xd9b66c : 0x8ea6be })
  )
  tick.position.set(0.06, h, 0)
  rulerGroup.add(tick)
}
// Agnes exact height marker (1.8395 m)
const agnesMark = new T.Mesh(
  new T.BoxGeometry(0.28, 0.012, 0.012),
  new T.MeshBasicMaterial({ color: 0xd9b66c })
)
agnesMark.position.set(0.13, 1.8395, 0)
rulerGroup.add(agnesMark)
stageGroup.add(rulerGroup)

gridToggleChk.onchange = () => {
  grid.visible = gridToggleChk.checked
  rulerGroup.visible = gridToggleChk.checked
  pedestalRef.visible = gridToggleChk.checked
  renderOnce()
}

const loader = new GLTFLoader()
let catalog = { items: [], referenceHeightM: 1.8395 }
let activeEntries = [] // [{ id, root, mixer, clips, action, restState, meta }]
let compareEntry = null
let loadSeq = 0
let playing = true
let speed = 1.0
let lastTick = performance.now()
let lastFrameMs = 0
let lastLoadMs = 0
let currentClipName = ''
let currentDuration = 0
let currentTime = 0
let scrubLock = false

function showError(msg) {
  if (!msg) {
    errorBox.hidden = true
    errorText.textContent = ''
    return
  }
  errorBox.hidden = false
  errorText.textContent = String(msg)
}

function disposeObject3D(obj) {
  if (!obj) return
  const geometries = new Set()
  const materials = new Set()
  const textures = new Set()
  obj.traverse(node => {
    if (node.geometry) geometries.add(node.geometry)
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material]
      for (const m of mats) {
        materials.add(m)
        for (const val of Object.values(m)) {
          if (val && val.isTexture) textures.add(val)
        }
      }
    }
    if (node.skeleton && typeof node.skeleton.dispose === 'function') {
      node.skeleton.dispose()
    }
  })
  for (const t of textures) t.dispose()
  for (const m of materials) m.dispose()
  for (const g of geometries) g.dispose()
}

function clearEntry(entry) {
  if (!entry) return
  if (entry.mixer) {
    entry.mixer.stopAllAction()
    entry.mixer.uncacheRoot(entry.root)
  }
  scene.remove(entry.holder)
  disposeObject3D(entry.root)
}

function clearAllEntries() {
  for (const e of activeEntries) clearEntry(e)
  activeEntries = []
  if (compareEntry) {
    clearEntry(compareEntry)
    compareEntry = null
  }
}

function saveRestState(root) {
  const saved = []
  root.traverse(obj => {
    saved.push({
      obj,
      pos: obj.position.clone(),
      quat: obj.quaternion.clone(),
      scale: obj.scale.clone(),
    })
  })
  return saved
}

function restoreRestState(entry) {
  if (!entry) return
  if (entry.mixer) entry.mixer.stopAllAction()
  entry.action = null
  for (const s of entry.restState) {
    s.obj.position.copy(s.pos)
    s.obj.quaternion.copy(s.quat)
    s.obj.scale.copy(s.scale)
  }
  entry.root.updateMatrixWorld(true)
}

function getTrueWorldScale(node, target = new T.Vector3()) {
  // Three.js Matrix4.decompose() returns (1,1,1) when determinant === 0 (collapsed [0,0,0] scale).
  // Compute true world axis lengths directly from matrixWorld columns.
  node.updateWorldMatrix(true, false)
  const te = node.matrixWorld.elements
  return target.set(
    Math.hypot(te[0], te[1], te[2]),
    Math.hypot(te[4], te[5], te[6]),
    Math.hypot(te[8], te[9], te[10])
  )
}

function measureEntry(root) {
  root.updateMatrixWorld(true)
  let meshCount = 0
  let visibleMeshCount = 0
  let triCount = 0
  const boneSet = new Set()
  const matSet = new Set()
  const texSet = new Set()
  let hasNonFinite = false

  root.traverse(node => {
    if (node.isMesh) {
      meshCount++
      const worldScale = getTrueWorldScale(node, new T.Vector3())
      if (node.visible && worldScale.x > 1e-4 && worldScale.y > 1e-4 && worldScale.z > 1e-4) {
        visibleMeshCount++
      }
      const g = node.geometry
      if (g) {
        if (g.index) triCount += g.index.count / 3
        else if (g.attributes.position) triCount += g.attributes.position.count / 3
      }
      const mats = Array.isArray(node.material) ? node.material : [node.material]
      for (const m of mats) {
        if (!m) continue
        matSet.add(m)
        for (const val of Object.values(m)) {
          if (val && val.isTexture) texSet.add(val)
        }
      }
      if (node.isSkinnedMesh && node.skeleton) {
        for (const b of node.skeleton.bones) boneSet.add(b)
      }
    }
  })

  const box = computeVisibleSkinnedBox(root)
  for (const v of [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]) {
    if (!Number.isFinite(v)) hasNonFinite = true
  }
  const size = box.isEmpty() ? new T.Vector3() : box.getSize(new T.Vector3())
  return {
    meshCount,
    visibleMeshCount,
    triCount: Math.round(triCount),
    boneCount: boneSet.size,
    materialCount: matSet.size,
    textureCount: texSet.size,
    hasNonFinite,
    boundsMin: box.isEmpty() ? null : [box.min.x, box.min.y, box.min.z].map(n => +n.toFixed(4)),
    boundsMax: box.isEmpty() ? null : [box.max.x, box.max.y, box.max.z].map(n => +n.toFixed(4)),
    heightM: +size.y.toFixed(4),
  }
}

function computeVisibleSkinnedBox(root) {
  root.updateMatrixWorld(true)
  const box = new T.Box3()
  const v = new T.Vector3()
  root.traverse(node => {
    if (!node.isMesh || !node.visible) return
    const ws = getTrueWorldScale(node, new T.Vector3())
    if (ws.x < 1e-4 || ws.y < 1e-4 || ws.z < 1e-4) return
    const pos = node.geometry?.attributes?.position
    if (!pos) return
    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update()
      // Sample vertex positions with Three.js getVertexPosition (applies skinning)
      const step = pos.count > 4000 ? Math.ceil(pos.count / 2000) : 1
      for (let i = 0; i < pos.count; i += step) {
        node.getVertexPosition(i, v)
        v.applyMatrix4(node.matrixWorld)
        if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) box.expandByPoint(v)
      }
    } else {
      const step = pos.count > 2000 ? Math.ceil(pos.count / 1000) : 1
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld)
        if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) box.expandByPoint(v)
      }
    }
  })
  return box
}

async function loadModelURL(id, url, posX = 0, posZ = 0) {
  const t0 = performance.now()
  const gltf = await loader.loadAsync(url)
  const loadMs = performance.now() - t0
  const root = gltf.scene
  root.traverse(node => {
    if (node.isMesh) {
      node.castShadow = true
      node.receiveShadow = true
      node.frustumCulled = false
    }
  })
  const holder = new T.Group()
  holder.position.set(posX, 0, posZ)
  holder.add(root)
  scene.add(holder)

  const restState = saveRestState(root)
  const mixer = new T.AnimationMixer(root)
  const clips = gltf.animations || []
  const meta = measureEntry(root)
  return { id, url, holder, root, mixer, clips, action: null, restState, meta, loadMs }
}

function getItem(id) {
  return catalog.items.find(x => x.id === id) || null
}

function pickUrl(item, variant) {
  if (!item) return null
  if (variant === 'r2OptAnim' && item.r2Urls?.optAnim) return item.r2Urls.optAnim
  if (variant === 'r2OptStatic' && item.r2Urls?.optStatic) return item.r2Urls.optStatic
  if (variant === 'r2Anim' && item.r2Urls?.anim) return item.r2Urls.anim
  if (variant === 'r2Static' && item.r2Urls?.static) return item.r2Urls.static
  if (variant === 'r1OptAnim' && item.r1Urls?.optAnim) return item.r1Urls.optAnim
  if (variant === 'r1OptStatic' && item.r1Urls?.optStatic) return item.r1Urls.optStatic
  if (variant === 'r1Anim' && item.r1Urls?.anim) return item.r1Urls.anim
  if (variant === 'r1Static' && item.r1Urls?.static) return item.r1Urls.static
  if (variant === 'optAnim' && item.urls.optAnim) return item.urls.optAnim
  if (variant === 'optStatic' && item.urls.optStatic) return item.urls.optStatic
  if (variant === 'static' && item.urls.static) return item.urls.static
  if (variant === 'anim' && item.urls.anim) return item.urls.anim
  return item.urls.anim || item.urls.static || null
}

function populateClipSelect(entry, item) {
  clipSelect.innerHTML = ''
  const roleByName = new Map((item?.clips || []).map(c => [c.name, c.suggested_role]))
  const restOpt = new Option('— Pose de repouso —', '__rest__')
  clipSelect.add(restOpt)
  for (const clip of entry?.clips || []) {
    const role = roleByName.get(clip.name)
    const label = role ? `${clip.name} [${role}] (${clip.duration.toFixed(2)}s)` : `${clip.name} (${clip.duration.toFixed(2)}s)`
    clipSelect.add(new Option(label, clip.name))
  }
}

function selectClip(clipName, atTime = 0, loop = true) {
  const entry = activeEntries[0]
  if (!entry) return
  currentClipName = clipName
  if (clipName === '__rest__' || !clipName) {
    restoreRestState(entry)
    currentDuration = 0
    currentTime = 0
    clipSelect.value = '__rest__'
    updateTimeUI()
    renderOnce()
    return
  }
  const clip = entry.clips.find(c => c.name === clipName)
  if (!clip) {
    showError(`Clipe não encontrado: ${clipName}`)
    return
  }
  restoreRestState(entry)
  const action = entry.mixer.clipAction(clip)
  action.reset()
  action.setLoop(loop ? T.LoopRepeat : T.LoopOnce, loop ? Infinity : 1)
  action.clampWhenFinished = !loop
  action.play()
  entry.action = action
  currentDuration = Math.max(0.0001, clip.duration)
  currentTime = T.MathUtils.clamp(atTime, 0, currentDuration)
  action.time = currentTime
  entry.mixer.update(0)
  clipSelect.value = clipName
  updateTimeUI()
  renderOnce()
}

function updateTimeUI() {
  timeVal.textContent = `${currentTime.toFixed(2)} / ${currentDuration.toFixed(2)} s`
  timeSlider.value = currentDuration > 0 ? String(T.MathUtils.clamp(currentTime / currentDuration, 0, 1)) : '0'
}

function updateStats() {
  const primary = activeEntries[0]
  const totalTris = activeEntries.reduce((s, e) => s + e.meta.triCount, 0) + (compareEntry ? compareEntry.meta.triCount : 0)
  const rows = [
    ['Renderer', rendererName.slice(0, 34)],
    ['Software?', isSoftwareRenderer ? 'Sim (CPU)' : 'Não (GPU)'],
    ['Resolução', `${renderer.domElement.width}×${renderer.domElement.height}`],
    ['Carga (ms)', lastLoadMs.toFixed(1)],
    ['Quadro (ms)', lastFrameMs.toFixed(2)],
    ['Triângulos', totalTris.toLocaleString('pt-BR')],
    ['Malhas (vis.)', primary ? `${primary.meta.meshCount} (${primary.meta.visibleMeshCount})` : '-'],
    ['Ossos', primary ? String(primary.meta.boneCount) : '-'],
    ['Materiais', primary ? String(primary.meta.materialCount) : '-'],
    ['Texturas', primary ? String(primary.meta.textureCount) : '-'],
    ['Altura (m)', primary ? `${primary.meta.heightM.toFixed(3)}` : '-'],
    ['GPU Geo', String(renderer.info.memory.geometries)],
    ['GPU Tex', String(renderer.info.memory.textures)],
    ['Draw Calls', String(renderer.info.render.calls)],
  ]
  statsEl.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')
}

function setCameraView(name) {
  const primary = activeEntries[0]
  const h = primary?.meta?.heightM || 1.84
  const cy = Math.max(0.5, h * 0.5)
  const dist = Math.max(2.6, h * 2.15)
  if (activeEntries.length > 1) {
    controls.target.set(0, 0.92, 0)
    camera.position.set(0, 2.2, 6.8)
  } else if (compareEntry) {
    controls.target.set(0, 0.92, 0)
    camera.position.set(0, 1.15, 4.6)
  } else if (name === 'front') {
    controls.target.set(0, cy, 0)
    camera.position.set(0, cy * 1.05, dist)
  } else if (name === 'back') {
    controls.target.set(0, cy, 0)
    camera.position.set(0, cy * 1.05, -dist)
  } else if (name === 'sideR') {
    controls.target.set(0, cy, 0)
    camera.position.set(dist, cy * 1.05, 0)
  } else if (name === 'sideL') {
    controls.target.set(0, cy, 0)
    camera.position.set(-dist, cy * 1.05, 0)
  } else if (name === 'face') {
    controls.target.set(0, h * 0.85, 0)
    camera.position.set(0.18, h * 0.88, h * 0.55)
  } else {
    controls.target.set(0, cy, 0)
    camera.position.set(dist * 0.55, h * 0.95, dist * 0.78)
  }
  controls.update()
  renderOnce()
}

function renderOnce() {
  const t0 = performance.now()
  renderer.render(scene, camera)
  lastFrameMs = performance.now() - t0
  updateStats()
}

async function syncCompareAgnes() {
  if (compareEntry) {
    clearEntry(compareEntry)
    compareEntry = null
  }
  if (!compareAgnesChk.checked || activeEntries.length !== 1) {
    if (activeEntries[0]) activeEntries[0].holder.position.set(0, 0, 0)
    renderOnce()
    return
  }
  const primary = activeEntries[0]
  primary.holder.position.set(-0.62, 0, 0)
  compareEntry = await loadModelURL('agnes-baker-ref', '/ref/agnes-baker-anim.glb', 0.62, 0)
  const idle = compareEntry.clips.find(c => c.name === 'idle')
  if (idle) {
    const a = compareEntry.mixer.clipAction(idle).reset()
    a.play()
    compareEntry.action = a
    compareEntry.mixer.update(0)
  }
  setCameraView('front')
}

async function loadInvestigator(id, variant = variantSelect.value) {
  const token = ++loadSeq
  showError('')
  const item = getItem(id)
  if (!item) {
    showError(`Investigador indisponível: ${id}`)
    return false
  }
  const url = pickUrl(item, variant)
  if (!url) {
    showError(`Sem arquivo GLB para ${id} (${variant})`)
    return false
  }
  clearAllEntries()
  try {
    const entry = await loadModelURL(id, url, 0, 0)
    if (token !== loadSeq) {
      clearEntry(entry)
      return false
    }
    activeEntries = [entry]
    lastLoadMs = entry.loadMs
    populateClipSelect(entry, item)
    const defaultClip = entry.clips.find(c => /^idle$/i.test(c.name))
      || entry.clips.find(c => /^idle\s*1?$/i.test(c.name))
      || entry.clips.find(c => /idle/i.test(c.name))
      || entry.clips[0]
    if (defaultClip) selectClip(defaultClip.name, 0, true)
    else selectClip('__rest__', 0, true)
    modelSelect.value = id
    if (compareAgnesChk.checked) await syncCompareAgnes()
    else setCameraView('front')
    return true
  } catch (err) {
    showError(`Falha ao carregar ${url}: ${err?.message || err}`)
    return false
  }
}

async function loadComposition6(ids = null) {
  showError('')
  compareAgnesChk.checked = false
  clearAllEntries()
  const pool = (ids && ids.length ? ids : catalog.items.map(x => x.id)).slice(0, 6)
  const t0 = performance.now()
  const count = pool.length
  const spacing = 1.08
  try {
    for (let i = 0; i < count; i++) {
      const id = pool[i]
      const item = getItem(id)
      const url = pickUrl(item, 'anim')
      if (!url) continue
      const x = (i - (count - 1) / 2) * spacing
      const z = -Math.abs(i - (count - 1) / 2) * 0.25
      const entry = await loadModelURL(id, url, x, z)
      const idle = entry.clips.find(c => /idle/i.test(c.name)) || entry.clips[0]
      if (idle) {
        const a = entry.mixer.clipAction(idle).reset()
        a.play()
        entry.action = a
        entry.mixer.update(0)
      }
      activeEntries.push(entry)
    }
    lastLoadMs = performance.now() - t0
    setCameraView('iso')
    return { ok: true, count: activeEntries.length, loadMs: +lastLoadMs.toFixed(1) }
  } catch (err) {
    showError(`Falha na composição 6P: ${err?.message || err}`)
    return { ok: false, error: String(err) }
  }
}

function resize() {
  const w = viewport.clientWidth || 1280
  const h = viewport.clientHeight || 720
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h, false)
  renderOnce()
}

window.addEventListener('resize', resize)
controls.addEventListener('change', renderOnce)

modelSelect.onchange = () => loadInvestigator(modelSelect.value, variantSelect.value)
variantSelect.onchange = () => loadInvestigator(modelSelect.value, variantSelect.value)
clipSelect.onchange = () => selectClip(clipSelect.value, 0, true)
compareAgnesChk.onchange = () => syncCompareAgnes()
$('compose6Btn').onclick = () => loadComposition6()
$('playBtn').onclick = () => { playing = true; lastTick = performance.now() }
$('pauseBtn').onclick = () => { playing = false }
$('resetBtn').onclick = () => selectClip(currentClipName, 0, true)
$('restBtn').onclick = () => selectClip('__rest__', 0, true)
speedSlider.oninput = () => {
  speed = Number(speedSlider.value)
  speedVal.textContent = `${speed.toFixed(2)}×`
}
timeSlider.oninput = () => {
  if (!activeEntries[0] || !activeEntries[0].action || currentDuration <= 0) return
  scrubLock = true
  playing = false
  const t = Number(timeSlider.value) * currentDuration
  currentTime = t
  activeEntries[0].action.time = t
  activeEntries[0].mixer.update(0)
  updateTimeUI()
  renderOnce()
  scrubLock = false
}

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.onclick = () => setCameraView(btn.dataset.view)
})

function animate(now) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.1, (now - lastTick) / 1000)
  lastTick = now
  if (playing && !scrubLock && activeEntries.length > 0) {
    let any = false
    for (const e of activeEntries) {
      if (e.action) {
        e.mixer.update(dt * speed)
        any = true
      }
    }
    if (compareEntry?.action) {
      compareEntry.mixer.update(dt * speed)
      any = true
    }
    if (any) {
      const a = activeEntries[0]?.action
      if (a && currentDuration > 0) {
        currentTime = a.time % currentDuration
        updateTimeUI()
      }
      renderOnce()
    }
  }
}

async function init() {
  try {
    const rev = new URLSearchParams(location.search).get('rev')
    const catUrl = rev === '2' ? '/api/catalog-r2.json' : '/api/catalog.json'
    const resp = await fetch(catUrl)
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    catalog = await resp.json()
    modelSelect.innerHTML = ''
    for (const item of catalog.items) {
      modelSelect.add(new Option(`${item.name} (${item.id})`, item.id))
    }
    resize()
    const autoLoad = new URLSearchParams(location.search).get('autoload') !== '0'
    if (autoLoad && catalog.items.length) {
      await loadInvestigator(catalog.items[0].id, 'anim')
    }
  } catch (err) {
    showError(`Falha ao inicializar catálogo: ${err?.message || err}`)
  }
  requestAnimationFrame(animate)
}

function sampleRigPose(entry) {
  entry.root.updateMatrixWorld(true)
  const bonePositions = {}
  const boneSet = new Set()
  entry.root.traverse(node => {
    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update()
      for (const b of node.skeleton.bones) boneSet.add(b)
    }
  })
  const p = new T.Vector3()
  let idx = 0
  for (const b of boneSet) {
    b.getWorldPosition(p)
    bonePositions[`${b.name}#${idx++}`] = [p.x, p.y, p.z]
  }
  const box = computeVisibleSkinnedBox(entry.root)
  return {
    bonePositions,
    boundsMin: box.isEmpty() ? null : [box.min.x, box.min.y, box.min.z],
    boundsMax: box.isEmpty() ? null : [box.max.x, box.max.y, box.max.z],
  }
}

function inspectEntryState(entry) {
  entry.root.updateMatrixWorld(true)
  const visibleMeshes = []
  const hiddenMeshes = []
  const accessories = {}
  const morphTargets = {}
  const ws = new T.Vector3()
  entry.root.traverse(node => {
    if (!node.isMesh) return
    const nm = node.name || node.parent?.name || '(mesh)'
    const parentNm = node.parent?.name || ''
    getTrueWorldScale(node, ws)
    const isVis = Boolean(node.visible && ws.x > 1e-4 && ws.y > 1e-4 && ws.z > 1e-4)
    if (isVis) visibleMeshes.push(nm)
    else hiddenMeshes.push(nm)
    const rec = {
      visible: isVis,
      worldScale: [+ws.x.toFixed(4), +ws.y.toFixed(4), +ws.z.toFixed(4)],
      parentName: parentNm,
    }
    accessories[nm] = rec
    if (parentNm && !accessories[parentNm]) accessories[parentNm] = rec
    if (node.morphTargetInfluences && node.morphTargetInfluences.length > 0) {
      const dict = node.morphTargetDictionary || {}
      const names = Object.entries(dict).sort((a, b) => a[1] - b[1]).map(x => x[0])
      morphTargets[nm] = {
        names,
        weights: node.morphTargetInfluences.map(w => +Number(w).toFixed(5)),
      }
    }
  })
  const box = computeVisibleSkinnedBox(entry.root)
  let hasNonFinite = false
  if (!box.isEmpty()) {
    for (const v of [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]) {
      if (!Number.isFinite(v)) hasNonFinite = true
    }
  }
  const size = box.isEmpty() ? new T.Vector3() : box.getSize(new T.Vector3())
  return {
    visibleMeshes,
    hiddenMeshes,
    visibleMeshCount: visibleMeshes.length,
    accessories,
    morphTargets,
    boundsMin: box.isEmpty() ? null : [box.min.x, box.min.y, box.min.z].map(n => +n.toFixed(4)),
    boundsMax: box.isEmpty() ? null : [box.max.x, box.max.y, box.max.z].map(n => +n.toFixed(4)),
    heightM: +size.y.toFixed(4),
    hasNonFinite,
  }
}

function samplePoseDetail(entry, maxVerts = 1800) {
  entry.root.updateMatrixWorld(true)
  const bonePositions = {}
  const boneLocalQuats = {}
  const boneSet = new Set()
  const visibleMeshes = []
  entry.root.traverse(node => {
    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update()
      for (const b of node.skeleton.bones) boneSet.add(b)
    }
    if (node.isMesh) {
      const ws = getTrueWorldScale(node, new T.Vector3())
      if (node.visible && ws.x > 1e-4 && ws.y > 1e-4 && ws.z > 1e-4) {
        visibleMeshes.push(node.name || node.parent?.name || '(mesh)')
      }
    }
  })
  const p = new T.Vector3()
  let idx = 0
  let hasNonFinite = false
  for (const b of boneSet) {
    b.getWorldPosition(p)
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) hasNonFinite = true
    const key = `${b.name}#${idx++}`
    bonePositions[key] = [p.x, p.y, p.z]
    const q = b.quaternion
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y) || !Number.isFinite(q.z) || !Number.isFinite(q.w)) hasNonFinite = true
    boneLocalQuats[key] = [q.x, q.y, q.z, q.w]
  }
  const verts = []
  if (maxVerts > 0) {
    const v = new T.Vector3()
    const ws = new T.Vector3()
    entry.root.traverse(node => {
      if (!node.isSkinnedMesh || !node.visible || !node.skeleton) return
      getTrueWorldScale(node, ws)
      if (ws.x < 1e-4 || ws.y < 1e-4 || ws.z < 1e-4) return
      const pos = node.geometry?.attributes?.position
      if (!pos || pos.count === 0) return
      const stride = Math.max(1, Math.ceil(pos.count / maxVerts))
      for (let i = 0; i < pos.count; i += stride) {
        node.getVertexPosition(i, v)
        v.applyMatrix4(node.matrixWorld)
        if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) hasNonFinite = true
        verts.push(v.x, v.y, v.z)
      }
    })
  }
  const box = computeVisibleSkinnedBox(entry.root)
  if (!box.isEmpty()) {
    for (const c of [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]) {
      if (!Number.isFinite(c)) hasNonFinite = true
    }
  }
  return {
    bonePositions,
    boneLocalQuats,
    verts,
    visibleMeshes,
    boundsMin: box.isEmpty() ? null : [box.min.x, box.min.y, box.min.z],
    boundsMax: box.isEmpty() ? null : [box.max.x, box.max.y, box.max.z],
    hasNonFinite,
  }
}

function diffPoses(a, b) {
  let maxPosM = 0
  let maxRotDeg = 0
  for (const [k, pa] of Object.entries(a.bonePositions)) {
    const pb = b.bonePositions[k]
    if (!pb) continue
    const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2])
    if (d > maxPosM) maxPosM = d
  }
  for (const [k, qa] of Object.entries(a.boneLocalQuats)) {
    const qb = b.boneLocalQuats[k]
    if (!qb) continue
    const dot = Math.min(1, Math.max(-1, Math.abs(qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3])))
    const deg = 2 * Math.acos(dot) * (180 / Math.PI)
    if (deg > maxRotDeg) maxRotDeg = deg
  }
  let maxVertM = 0
  if (a.verts && b.verts && a.verts.length === b.verts.length) {
    for (let i = 0; i < a.verts.length; i += 3) {
      const d = Math.hypot(a.verts[i] - b.verts[i], a.verts[i + 1] - b.verts[i + 1], a.verts[i + 2] - b.verts[i + 2])
      if (d > maxVertM) maxVertM = d
    }
  }
  return { maxPosM, maxRotDeg, maxVertM }
}

// Deterministic automation hook for isolated Playwright verification
window.__VISUAL_LAB__ = {
  getCatalog: () => catalog,
  getRendererInfo: () => ({
    vendor: rendererVendor,
    renderer: rendererName,
    isSoftware: isSoftwareRenderer,
    width: renderer.domElement.width,
    height: renderer.domElement.height,
    memory: { ...renderer.info.memory },
    render: { ...renderer.info.render },
    lastLoadMs: +lastLoadMs.toFixed(2),
    lastFrameMs: +lastFrameMs.toFixed(2),
  }),
  setPlaying: v => { playing = Boolean(v) },
  setCompareAgnes: async v => {
    compareAgnesChk.checked = Boolean(v)
    await syncCompareAgnes()
    renderOnce()
  },
  setView: v => {
    setCameraView(v)
    renderOnce()
  },
  load: async (id, variant = 'anim') => {
    playing = false
    const ok = await loadInvestigator(id, variant)
    renderOnce()
    const e = activeEntries[0]
    return {
      ok,
      id,
      variant,
      error: errorBox.hidden ? null : errorText.textContent,
      meta: e ? e.meta : null,
      clips: e ? e.clips.map(c => ({ name: c.name, duration: +c.duration.toFixed(4), tracks: c.tracks.length })) : [],
      loadMs: e ? +e.loadMs.toFixed(2) : 0,
      memory: { ...renderer.info.memory },
      render: { ...renderer.info.render },
    }
  },
  loadComposition6: async ids => {
    playing = false
    const res = await loadComposition6(ids)
    renderOnce()
    return {
      ...res,
      memory: { ...renderer.info.memory },
      render: { ...renderer.info.render },
      lastFrameMs: +lastFrameMs.toFixed(2),
      totalTris: activeEntries.reduce((s, e) => s + e.meta.triCount, 0),
    }
  },
  loadCompositionUrls: async items => {
    playing = false
    showError('')
    compareAgnesChk.checked = false
    clearAllEntries()
    const list = (items || []).slice(0, 6)
    const count = list.length
    const spacing = 1.08
    const t0 = performance.now()
    try {
      for (let i = 0; i < count; i++) {
        const { id, url } = list[i]
        const x = (i - (count - 1) / 2) * spacing
        const z = -Math.abs(i - (count - 1) / 2) * 0.25
        const entry = await loadModelURL(id, url, x, z)
        const idle = entry.clips.find(c => /^idle(?!.*wave)/i.test(c.name)) || entry.clips.find(c => /idle/i.test(c.name)) || entry.clips[0]
        if (idle) {
          const a = entry.mixer.clipAction(idle).reset()
          a.play()
          entry.action = a
          entry.mixer.update(0)
        }
        activeEntries.push(entry)
      }
      lastLoadMs = performance.now() - t0
      setCameraView('iso')
      renderOnce()
      return {
        ok: true,
        count: activeEntries.length,
        loadMs: +lastLoadMs.toFixed(2),
        memory: { ...renderer.info.memory },
        render: { ...renderer.info.render },
        lastFrameMs: +lastFrameMs.toFixed(2),
        totalTris: activeEntries.reduce((s, e) => s + e.meta.triCount, 0),
      }
    } catch (err) {
      showError(`Falha na composição URL: ${err?.message || err}`)
      return { ok: false, error: String(err) }
    }
  },
  sampleClip: (clipName, fractions = [0, 0.25, 0.5, 0.75, 1.0]) => {
    const e = activeEntries[0]
    if (!e) return { ok: false, error: 'no_model' }
    const clip = e.clips.find(c => c.name === clipName)
    if (!clip) return { ok: false, error: `missing_clip:${clipName}` }
    playing = false
    const dur = Math.max(0.0001, clip.duration)
    selectClip(clipName, 0, true)
    const poses = []
    for (const frac of fractions) {
      const t = T.MathUtils.clamp(frac * dur, 0, dur)
      if (e.action) {
        e.action.time = t
        e.mixer.update(0)
      }
      renderOnce()
      const pose = sampleRigPose(e)
      const vis = measureEntry(e.root).visibleMeshCount
      poses.push({ frac, time: +t.toFixed(4), visibleMeshCount: vis, ...pose })
    }
    // Compare pose displacements relative to frame 0
    const p0 = poses[0]
    let maxBoneDisp = 0
    let baseXZDrift = 0
    let minYAll = Infinity
    let visChanged = false
    for (const p of poses) {
      if (p.visibleMeshCount !== p0.visibleMeshCount) visChanged = true
      if (p.boundsMin) minYAll = Math.min(minYAll, p.boundsMin[1])
      for (const [k, pos] of Object.entries(p.bonePositions)) {
        const ref = p0.bonePositions[k]
        if (!ref) continue
        const d = Math.hypot(pos[0] - ref[0], pos[1] - ref[1], pos[2] - ref[2])
        if (d > maxBoneDisp) maxBoneDisp = d
      }
      if (p.boundsMin && p.boundsMax && p0.boundsMin && p0.boundsMax) {
        const cx0 = 0.5 * (p0.boundsMin[0] + p0.boundsMax[0])
        const cz0 = 0.5 * (p0.boundsMin[2] + p0.boundsMax[2])
        const cx = 0.5 * (p.boundsMin[0] + p.boundsMax[0])
        const cz = 0.5 * (p.boundsMin[2] + p.boundsMax[2])
        baseXZDrift = Math.max(baseXZDrift, Math.hypot(cx - cx0, cz - cz0))
      }
    }
    // Verify loop wrap and restart to t=0
    let loopOk = true
    if (e.action && clip.duration > 0.05) {
      e.action.time = dur * 0.5
      e.mixer.update(0)
      const midPose = sampleRigPose(e)
      e.action.reset().play()
      e.action.time = 0
      e.mixer.update(0)
      const resetPose = sampleRigPose(e)
      let resetErr = 0
      for (const [k, pos] of Object.entries(resetPose.bonePositions)) {
        const ref = p0.bonePositions[k]
        if (ref) resetErr = Math.max(resetErr, Math.hypot(pos[0] - ref[0], pos[1] - ref[1], pos[2] - ref[2]))
      }
      loopOk = resetErr < 0.005
    }
    return {
      ok: true,
      name: clipName,
      duration_s: +clip.duration.toFixed(4),
      maxBoneDisplacement: +maxBoneDisp.toFixed(5),
      baseXZDrift: +baseXZDrift.toFixed(5),
      footMinY: Number.isFinite(minYAll) ? +minYAll.toFixed(4) : null,
      visibleMeshCounts: poses.map(x => x.visibleMeshCount),
      visChanged,
      loopResetOk: loopOk,
      status: (maxBoneDisp > 0.005 || visChanged) ? 'animated_verified' : 'source_static_pose',
    }
  },
  seekClip: (clipName, frac) => {
    const e = activeEntries[0]
    if (!e) return false
    const clip = e.clips.find(c => c.name === clipName)
    if (!clip) return false
    playing = false
    selectClip(clipName, Math.max(0, Math.min(1, frac)) * clip.duration, true)
    renderOnce()
    return true
  },
  restoreRest: () => {
    selectClip('__rest__', 0, true)
    renderOnce()
    return activeEntries[0] ? inspectEntryState(activeEntries[0]) : null
  },
  setCameraCustom: (pos, target) => {
    camera.position.set(pos[0], pos[1], pos[2])
    controls.target.set(target[0], target[1], target[2])
    controls.update()
    renderOnce()
  },
  seekClipExact: (clipName, timeSec, loop = true) => {
    const e = activeEntries[0]
    if (!e) return false
    const clip = e.clips.find(c => c.name === clipName)
    if (!clip) return false
    playing = false
    selectClip(clipName, Math.max(0, Math.min(clip.duration, timeSec)), loop)
    renderOnce()
    return inspectEntryState(e)
  },
  loadUrl: async (id, url) => {
    playing = false
    const token = ++loadSeq
    showError('')
    clearAllEntries()
    try {
      const entry = await loadModelURL(id, url, 0, 0)
      if (token !== loadSeq) {
        clearEntry(entry)
        return { ok: false, error: 'superseded' }
      }
      activeEntries = [entry]
      lastLoadMs = entry.loadMs
      populateClipSelect(entry, getItem(id))
      setCameraView('front')
      renderOnce()
      const st = inspectEntryState(entry)
      return {
        ok: true,
        id,
        url,
        error: errorBox.hidden ? null : errorText.textContent,
        meta: { ...entry.meta, hasNonFinite: st.hasNonFinite },
        state: st,
        clips: entry.clips.map(c => ({ name: c.name, duration: +c.duration.toFixed(4), tracks: c.tracks.length })),
        loadMs: +entry.loadMs.toFixed(2),
        memory: { ...renderer.info.memory },
        render: { ...renderer.info.render },
      }
    } catch (err) {
      return { ok: false, id, url, error: String(err?.message || err) }
    }
  },
  inspectState: () => {
    const e = activeEntries[0]
    if (!e) return null
    return {
      ...inspectEntryState(e),
      memory: { ...renderer.info.memory },
      render: { ...renderer.info.render },
    }
  },
  verifyClipRealTime: (clipName, opts = {}) => {
    const e = activeEntries[0]
    if (!e) return { ok: false, error: 'no_model' }
    const clip = e.clips.find(c => c.name === clipName)
    if (!clip) return { ok: false, error: `missing_clip:${clipName}` }
    playing = false
    const looping = opts.looping !== undefined ? Boolean(opts.looping) : !opts.terminal
    const terminal = Boolean(opts.terminal)
    const dur = Math.max(0.0001, clip.duration)
    const stepsPerCycle = Math.max(12, Number(opts.sampleSteps || 36))
    const measureVerts = opts.measureDeformedVerts !== false
    const maxVerts = measureVerts ? Number(opts.maxVerts || 1800) : 0

    // Start clip cleanly from t=0 and advance AnimationMixer using real dt steps
    restoreRestState(e)
    const action = e.mixer.clipAction(clip)
    action.reset()
    action.setLoop(looping ? T.LoopRepeat : T.LoopOnce, looping ? Infinity : 1)
    action.clampWhenFinished = !looping
    action.play()
    e.action = action
    e.mixer.update(0)

    const p0 = samplePoseDetail(e, maxVerts)
    const st0 = inspectEntryState(e)
    const morphRanges = {}
    const recordMorphs = st => {
      for (const [nm, info] of Object.entries(st.morphTargets || {})) {
        if (!morphRanges[nm]) morphRanges[nm] = info.names.map(() => [Infinity, -Infinity])
        info.weights.forEach((w, k) => {
          if (morphRanges[nm][k]) {
            morphRanges[nm][k][0] = Math.min(morphRanges[nm][k][0], w)
            morphRanges[nm][k][1] = Math.max(morphRanges[nm][k][1], w)
          }
        })
      }
    }
    recordMorphs(st0)

    let hasNonFinite = p0.hasNonFinite || st0.hasNonFinite
    let maxBoneDispM = 0
    let maxLocalRotDeg = 0
    let maxDeformedVertDispM = 0
    let baseXZDriftM = 0
    let footMinYM = p0.boundsMin ? p0.boundsMin[1] : Infinity
    const visCounts = new Set([st0.visibleMeshCount])
    const visSets = new Set([st0.visibleMeshes.slice().sort().join('|')])
    const accHistory = {}
    const recordAcc = (tLabel, st) => {
      for (const [nm, rec] of Object.entries(st.accessories || {})) {
        if (!accHistory[nm]) accHistory[nm] = { visTrue: 0, visFalse: 0 }
        if (rec.visible) accHistory[nm].visTrue++
        else accHistory[nm].visFalse++
      }
    }
    recordAcc('0', st0)

    const checkPose = pose => {
      if (pose.hasNonFinite) hasNonFinite = true
      const d = diffPoses(p0, pose)
      maxBoneDispM = Math.max(maxBoneDispM, d.maxPosM)
      maxLocalRotDeg = Math.max(maxLocalRotDeg, d.maxRotDeg)
      maxDeformedVertDispM = Math.max(maxDeformedVertDispM, d.maxVertM)
      if (pose.boundsMin) footMinYM = Math.min(footMinYM, pose.boundsMin[1])
      if (pose.boundsMin && pose.boundsMax && p0.boundsMin && p0.boundsMax) {
        const cx0 = 0.5 * (p0.boundsMin[0] + p0.boundsMax[0])
        const cz0 = 0.5 * (p0.boundsMin[2] + p0.boundsMax[2])
        const cx = 0.5 * (pose.boundsMin[0] + pose.boundsMax[0])
        const cz = 0.5 * (pose.boundsMin[2] + pose.boundsMax[2])
        baseXZDriftM = Math.max(baseXZDriftM, Math.hypot(cx - cx0, cz - cz0))
      }
    }

    let seam1PosJumpM = null
    let seam1RotJumpDeg = null
    let seam2PosJumpM = null
    let seam2RotJumpDeg = null
    let cycle1vs2PosDiffM = null
    let terminalHoldPosDiffM = null
    let terminalHoldRotDiffDeg = null

    let curT = 0
    const advanceTo = targetT => {
      const dt = Math.max(0, targetT - curT)
      curT = targetT
      e.mixer.update(dt)
      const pose = samplePoseDetail(e, maxVerts)
      const st = inspectEntryState(e)
      if (st.hasNonFinite) hasNonFinite = true
      recordMorphs(st)
      recordAcc(curT.toFixed(3), st)
      visCounts.add(st.visibleMeshCount)
      visSets.add(st.visibleMeshes.slice().sort().join('|'))
      checkPose(pose)
      return pose
    }

    if (looping && dur > 0.05) {
      const eps = Math.min(0.002, dur * 0.01)
      let poseC1Mid = null
      let poseC2Mid = null
      // Cycle 1
      for (let i = 1; i <= stepsPerCycle; i++) {
        const t = (dur * i) / stepsPerCycle
        if (i === stepsPerCycle) break
        const p = advanceTo(t)
        if (i === Math.floor(stepsPerCycle / 2)) poseC1Mid = p
      }
      const pre1 = advanceTo(dur - eps)
      const post1 = advanceTo(dur + eps)
      const d1 = diffPoses(pre1, post1)
      seam1PosJumpM = d1.maxPosM
      seam1RotJumpDeg = d1.maxRotDeg
      // Cycle 2
      for (let i = 1; i < stepsPerCycle; i++) {
        const t = dur + (dur * i) / stepsPerCycle
        const p = advanceTo(t)
        if (i === Math.floor(stepsPerCycle / 2)) poseC2Mid = p
      }
      const pre2 = advanceTo(2 * dur - eps)
      const post2 = advanceTo(2 * dur + eps)
      const d2 = diffPoses(pre2, post2)
      seam2PosJumpM = d2.maxPosM
      seam2RotJumpDeg = d2.maxRotDeg
      if (poseC1Mid && poseC2Mid) {
        cycle1vs2PosDiffM = diffPoses(poseC1Mid, poseC2Mid).maxPosM
      }
      // Advance slightly into cycle 3
      advanceTo(2.15 * dur)
    } else {
      const steps = Math.max(4, Math.min(stepsPerCycle, Math.ceil(dur * 30) + 2))
      for (let i = 1; i <= steps; i++) {
        advanceTo((dur * i) / steps)
      }
      const atEnd = samplePoseDetail(e, maxVerts)
      const afterHold = advanceTo(dur * 1.25 + 0.05)
      const dHold = diffPoses(atEnd, afterHold)
      terminalHoldPosDiffM = dHold.maxPosM
      terminalHoldRotDiffDeg = dHold.maxRotDeg
    }

    // Separate Reset test (from current end/mid state back to t=0)
    action.reset().play()
    action.time = 0
    e.mixer.update(0)
    const pReset = samplePoseDetail(e, maxVerts)
    const stReset = inspectEntryState(e)
    const dReset = diffPoses(p0, pReset)
    const resetAccOk = stReset.visibleMeshes.slice().sort().join('|') === st0.visibleMeshes.slice().sort().join('|')

    // Separate RestoreRest test
    restoreRestState(e)
    const stRestAfter = inspectEntryState(e)

    const formattedMorphRanges = {}
    for (const [nm, arr] of Object.entries(morphRanges)) {
      const infoNames = st0.morphTargets[nm]?.names || []
      formattedMorphRanges[nm] = {}
      arr.forEach(([mn, mx], k) => {
        formattedMorphRanges[nm][infoNames[k] || String(k)] = [+mn.toFixed(4), +mx.toFixed(4)]
      })
    }

    return {
      ok: !hasNonFinite && !stReset.hasNonFinite && !stRestAfter.hasNonFinite,
      name: clipName,
      duration_s: +clip.duration.toFixed(4),
      looping,
      terminal,
      elapsed_tested_s: +curT.toFixed(4),
      maxBoneDispM: +maxBoneDispM.toFixed(5),
      maxLocalRotDeg: +maxLocalRotDeg.toFixed(3),
      maxDeformedVertDispM: +maxDeformedVertDispM.toFixed(5),
      baseXZDriftM: +baseXZDriftM.toFixed(5),
      footMinYM: Number.isFinite(footMinYM) ? +footMinYM.toFixed(4) : null,
      seam1PosJumpM: seam1PosJumpM !== null ? +seam1PosJumpM.toFixed(5) : null,
      seam1RotJumpDeg: seam1RotJumpDeg !== null ? +seam1RotJumpDeg.toFixed(3) : null,
      seam2PosJumpM: seam2PosJumpM !== null ? +seam2PosJumpM.toFixed(5) : null,
      seam2RotJumpDeg: seam2RotJumpDeg !== null ? +seam2RotJumpDeg.toFixed(3) : null,
      cycle1vs2PosDiffM: cycle1vs2PosDiffM !== null ? +cycle1vs2PosDiffM.toFixed(5) : null,
      terminalHoldPosDiffM: terminalHoldPosDiffM !== null ? +terminalHoldPosDiffM.toFixed(5) : null,
      terminalHoldRotDiffDeg: terminalHoldRotDiffDeg !== null ? +terminalHoldRotDiffDeg.toFixed(3) : null,
      visibleMeshCounts: [...visCounts],
      visibilityVariantCount: visSets.size,
      accessories: accHistory,
      morphWeightRanges: formattedMorphRanges,
      resetPosErrM: +dReset.maxPosM.toFixed(5),
      resetRotErrDeg: +dReset.maxRotDeg.toFixed(3),
      resetAccOk,
      hasNonFinite,
    }
  },
  verifyTransitions: (spec = {}) => {
    const e = activeEntries[0]
    if (!e) return { ok: false, error: 'no_model' }
    playing = false
    const byName = new Map(e.clips.map(c => [c.name, c]))
    const log = []
    let currentAction = null
    let currentClipName = null

    const snap = () => {
      const st = inspectEntryState(e)
      const acc = {}
      for (const [k, v] of Object.entries(st.accessories)) acc[k] = v.visible
      return {
        visibleMeshCount: st.visibleMeshCount,
        visibleMeshes: st.visibleMeshes,
        accessories: acc,
        heightM: st.heightM,
        boundsMin: st.boundsMin,
        boundsMax: st.boundsMax,
        hasNonFinite: st.hasNonFinite,
        morphTargets: st.morphTargets,
      }
    }

    const steps = spec.steps || []
    for (const step of steps) {
      const clip = byName.get(step.to)
      if (!clip) {
        log.push({ step, ok: false, error: `missing_clip:${step.to}` })
        continue
      }
      const mode = step.mode || 'hard'
      const fadeSec = Number(step.fadeSec || 0.25)
      const holdSec = Number(step.holdSec !== undefined ? step.holdSec : Math.min(0.4, clip.duration * 0.45))
      const before = snap()
      let during = null

      if (mode === 'crossFade' && currentAction) {
        const nextAction = e.mixer.clipAction(clip)
        nextAction.reset()
        nextAction.setLoop(step.loop === false ? T.LoopOnce : T.LoopRepeat, step.loop === false ? 1 : Infinity)
        nextAction.clampWhenFinished = step.loop === false
        nextAction.enabled = true
        nextAction.setEffectiveTimeScale(1)
        nextAction.setEffectiveWeight(1)
        nextAction.play()
        currentAction.crossFadeTo(nextAction, fadeSec, false)
        const halfTicks = 4
        for (let i = 0; i < halfTicks; i++) e.mixer.update(fadeSec * 0.5 / halfTicks)
        during = snap()
        for (let i = 0; i < halfTicks; i++) e.mixer.update(fadeSec * 0.5 / halfTicks)
        e.mixer.update(0.05)
        e.mixer.update(holdSec)
        currentAction.stop()
        currentAction = nextAction
      } else {
        e.mixer.stopAllAction()
        const nextAction = e.mixer.clipAction(clip)
        nextAction.reset()
        nextAction.setLoop(step.loop === false ? T.LoopOnce : T.LoopRepeat, step.loop === false ? 1 : Infinity)
        nextAction.clampWhenFinished = step.loop === false
        nextAction.play()
        e.mixer.update(0)
        during = snap()
        if (holdSec > 0) e.mixer.update(holdSec)
        currentAction = nextAction
      }
      currentClipName = step.to
      e.action = currentAction
      const after = snap()
      log.push({
        from: step.from || null,
        to: step.to,
        mode,
        fadeSec: mode === 'crossFade' ? fadeSec : 0,
        before,
        during,
        after,
        ok: !before.hasNonFinite && !during.hasNonFinite && !after.hasNonFinite,
      })
    }

    // Pause, scrub & speed checks on current active action (or first clip)
    const testClip = (currentClipName && byName.get(currentClipName)) || e.clips[0]
    let controlsCheck = { ok: true }
    if (testClip && testClip.duration > 0.1) {
      e.mixer.stopAllAction()
      const a = e.mixer.clipAction(testClip)
      a.reset().setLoop(T.LoopRepeat, Infinity).play()
      e.mixer.update(0)
      // Pause (dt=0)
      a.time = testClip.duration * 0.2
      e.mixer.update(0)
      const pPauseA = samplePoseDetail(e, 0)
      e.mixer.update(0)
      const pPauseB = samplePoseDetail(e, 0)
      const pauseDelta = diffPoses(pPauseA, pPauseB).maxPosM
      // Scrub
      const scrubTimes = [0.0, 0.37, 0.82, 0.15].map(f => f * testClip.duration)
      let scrubFinite = true
      for (const st of scrubTimes) {
        a.time = st
        e.mixer.update(0)
        if (samplePoseDetail(e, 0).hasNonFinite) scrubFinite = false
      }
      // Speeds (0.5x, 1.0x, 2.0x)
      const speedAdv = {}
      for (const sp of [0.5, 1.0, 2.0]) {
        a.reset().play()
        a.time = 0
        a.setEffectiveTimeScale(sp)
        e.mixer.update(0.1)
        speedAdv[String(sp)] = +a.time.toFixed(5)
      }
      a.setEffectiveTimeScale(1.0)
      const speedRatioOk = Math.abs(speedAdv['2'] - 2 * speedAdv['1']) < 0.01 && Math.abs(speedAdv['1'] - 2 * speedAdv['0.5']) < 0.01
      controlsCheck = {
        ok: pauseDelta < 1e-6 && scrubFinite && speedRatioOk,
        pauseDeltaM: +pauseDelta.toFixed(6),
        scrubFinite,
        speedAdv,
        speedRatioOk,
      }
    }

    // Separate reset to rest pose
    restoreRestState(e)
    const restAfter = snap()
    return {
      ok: log.every(x => x.ok) && controlsCheck.ok && !restAfter.hasNonFinite,
      transitions: log,
      controls: controlsCheck,
      restAfter,
    }
  },
  measureAnimatedFrames: (nFrames = 12, dt = 1 / 30) => {
    const times = []
    for (let i = 0; i < nFrames; i++) {
      for (const e of activeEntries) {
        if (e.action) e.mixer.update(dt)
      }
      const t0 = performance.now()
      renderer.render(scene, camera)
      times.push(performance.now() - t0)
    }
    const avg = times.reduce((s, x) => s + x, 0) / Math.max(1, times.length)
    const mx = Math.max(...times)
    return {
      frames: nFrames,
      avgFrameMs: +avg.toFixed(3),
      maxFrameMs: +mx.toFixed(3),
      memory: { ...renderer.info.memory },
      render: { ...renderer.info.render },
      totalTris: activeEntries.reduce((s, e) => s + e.meta.triCount, 0),
    }
  },
  getError: () => errorBox.hidden ? null : errorText.textContent,
}

init()
