import {
  existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync,
  statSync, copyFileSync, rmSync, unlinkSync, renameSync,
} from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { resourcePath } from './paths.js'
import { extractZip, normalizeEntryName } from './zip.js'

const IMAGE_EXTS = ['.webp', '.png', '.jpg', '.jpeg']
const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.obj': 'text/plain',
  '.glb': 'model/gltf-binary',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
}

const stripExt = name => name.replace(/\.[^.]+$/, '')
const safeBase = name => {
  if (!name || typeof name !== 'string' || name.includes('\0')) return null
  if (name.includes('/') || name.includes('\\') || name === '.' || name === '..' || name.includes('..')) return null
  return name
}

const firstWithExt = (dir, stem, exts = IMAGE_EXTS) => {
  for (const ext of exts) {
    const p = join(dir, stem + ext)
    if (existsSync(p)) return { path: p, mime: MIME_BY_EXT[ext] || 'application/octet-stream', ext }
  }
  return null
}

const resolveFileOrStem = (dir, name) => {
  const exact = join(dir, name)
  if (existsSync(exact)) {
    const ext = extname(name).toLowerCase()
    return { path: exact, mime: MIME_BY_EXT[ext] || 'application/octet-stream', ext }
  }
  const ext = extname(name).toLowerCase()
  if (IMAGE_EXTS.includes(ext)) {
    return firstWithExt(dir, stripExt(name))
  }
  return null
}

export function createAssetManager({
  catalog,
  cards,
  rules,
  bibCards = {},
  cardArtStems = new Map(),
  publicArt = new Map(),
  rootDir,
}) {
  const artRoot = resolve(rootDir || (process.env.AH_ART_ROOT ? resolve(process.env.AH_ART_ROOT) : resourcePath('private')))
  const packRoot = join(artRoot, 'art-pack')
  const packArt = join(packRoot, 'art')
  const packCards = join(packRoot, 'cards')
  const packDocs = join(packRoot, 'docs')
  const packModelsInv = join(packRoot, 'models', 'investigadores')
  const packModelsMon = join(packRoot, 'models', 'monstros')
  const legacyArt = join(artRoot, 'art')
  const legacyCards = join(artRoot, 'cards')
  const legacyFaces = join(artRoot, 'biblioteca', 'faces')
  const legacyModelsInv = join(artRoot, 'art', 'investigadores')
  const legacyModelsMon = join(artRoot, 'art', 'monstros')

  const ensurePackDirs = () => {
    for (const d of [packRoot, packArt, packCards, packDocs, packModelsInv, packModelsMon]) {
      mkdirSync(d, { recursive: true })
    }
  }

  let artVersion = 1
  const jobs = new Map()
  const manifest = []
  const byId = new Map()
  const aliasToCardStem = new Map()
  const publicAliasToStem = new Map()
  const artBasenames = new Map()
  const cardStems = new Set()
  const docBasenames = new Set()

  const addItem = (item) => {
    if (byId.has(item.id)) return
    byId.set(item.id, item)
    manifest.push(item)
  }

  // Índice de aliases TTS -> stem real (tanto para cartas quanto para fichas/variantes)
  for (const [alias, stem] of cardArtStems.entries()) {
    const clean = stripExt(alias)
    aliasToCardStem.set(clean.toLowerCase(), stem)
    publicAliasToStem.set(clean.toLowerCase(), stem)
  }
  for (const [tts, entry] of Object.entries(bibCards || {})) {
    for (const side of ['Face', 'Back']) {
      const stem = entry?.sides?.[side]?.image
      if (!stem || !/^[a-z0-9_-]+$/i.test(stem)) continue
      aliasToCardStem.set(`tts-${tts}-${side}`.toLowerCase(), stem)
      aliasToCardStem.set(`${tts}-${side}`.toLowerCase(), stem)
      publicAliasToStem.set(`tts-${tts}-${side}`.toLowerCase(), stem)
    }
  }

  // 1. Tabuleiro & locais
  const boardFiles = new Set(['city.webp', 'cultistas.webp', 'district.obj', 'road.obj'])
  const collectTiles = (tiles = []) => {
    for (const t of tiles) {
      if (t?.guid) boardFiles.add(t.guid + '.webp')
      if (t?.model && /\.(obj|glb)$/i.test(t.model)) boardFiles.add(t.model)
    }
  }
  collectTiles(catalog?.tiles)
  for (const sc of Object.values(catalog?.scenarios || {})) {
    collectTiles(sc?.map?.tiles)
  }
  for (const name of [...boardFiles].sort()) {
    const ext = extname(name).toLowerCase()
    const item = {
      id: 'art:' + name,
      category: 'tabuleiro',
      label: name,
      filename: name,
      stem: stripExt(name),
      kind: ext === '.obj' ? 'model' : 'image',
      targetDir: 'art',
      optional: false,
      aliases: [],
    }
    addItem(item)
    artBasenames.set(name.toLowerCase(), item)
    if (IMAGE_EXTS.includes(ext)) artBasenames.set(stripExt(name).toLowerCase(), item)
  }

  // 2. Investigadores
  const heroSeen = new Set()
  for (const p of Object.values(catalog?.people || {})) {
    const labelBase = p.name || p.id
    const addHeroFile = (filename, desc) => {
      if (!filename || heroSeen.has(filename)) return
      heroSeen.add(filename)
      const aliases = []
      const m = filename.match(/^tts-(\d+)-(Face|Back)\./i)
      if (m) {
        aliases.push(`tts-${m[1]}-${m[2]}`, `${m[1]}-${m[2]}`)
      }
      const item = {
        id: 'art:' + filename,
        category: 'investigadores',
        label: `${labelBase} (${desc})`,
        filename,
        stem: stripExt(filename),
        kind: 'image',
        targetDir: m ? 'cards' : 'art',
        optional: false,
        aliases,
        cardStem: m ? aliasToCardStem.get(`tts-${m[1]}-${m[2]}`.toLowerCase()) : null,
      }
      addItem(item)
      artBasenames.set(filename.toLowerCase(), item)
      artBasenames.set(stripExt(filename).toLowerCase(), item)
      for (const a of aliases) artBasenames.set(a.toLowerCase(), item)
    }
    addHeroFile(p.portrait, 'Retrato')
    for (const f of p.faces || []) addHeroFile(f.image, f.label || f.side)
    if (p.id && !p.tts?.toString().startsWith('99')) {
      addHeroFile(`${p.id}-stand.webp`, 'Peão')
    }
  }
  // Verso promo e standees restantes das variantes
  for (const extra of ['peter-chamine-back-promo.webp']) {
    if (!heroSeen.has(extra)) {
      const item = {
        id: 'art:' + extra,
        category: 'investigadores',
        label: 'Peter Chaminé (Verso promo)',
        filename: extra,
        stem: stripExt(extra),
        kind: 'image',
        targetDir: 'art',
        optional: true,
        aliases: [],
      }
      addItem(item)
      artBasenames.set(extra.toLowerCase(), item)
      artBasenames.set(stripExt(extra).toLowerCase(), item)
    }
  }

  // 3. Bens iniciais (inclui erratas e bens das variantes)
  const assetSeen = new Set()
  for (const [assetName, a] of Object.entries(catalog?.assets || {})) {
    const addAssetFile = (filename, suffix) => {
      if (!filename || assetSeen.has(filename)) return
      assetSeen.add(filename)
      const m = filename.match(/^tts-(\d+)-(Face|Back)\./i)
      const item = {
        id: 'art:' + filename,
        category: 'bens',
        label: `${assetName}${suffix}`,
        filename,
        stem: stripExt(filename),
        kind: 'image',
        targetDir: m ? 'cards' : 'art',
        optional: false,
        aliases: m ? [`${m[1]}-${m[2]}`] : [],
        cardStem: m ? aliasToCardStem.get(`tts-${m[1]}-${m[2]}`.toLowerCase()) : null,
      }
      addItem(item)
      artBasenames.set(filename.toLowerCase(), item)
      artBasenames.set(stripExt(filename).toLowerCase(), item)
    }
    addAssetFile(a.image, '')
    if (a.reverse?.image) addAssetFile(a.reverse.image, ' (Verso)')
  }

  // 4. Ícones & Mito
  const iconFiles = new Set()
  for (const v of Object.values(catalog?.icons || {})) if (v) iconFiles.add(v)
  for (const m of catalog?.myth || []) if (m?.image) iconFiles.add(m.image)
  iconFiles.add('mito-8.webp')
  for (const name of [...iconFiles].sort()) {
    const item = {
      id: 'art:' + name,
      category: 'icones',
      label: stripExt(name),
      filename: name,
      stem: stripExt(name),
      kind: 'image',
      targetDir: 'art',
      optional: false,
      aliases: [],
    }
    addItem(item)
    artBasenames.set(name.toLowerCase(), item)
    artBasenames.set(stripExt(name).toLowerCase(), item)
  }

  // 5. Cartas & 13 Cenários (deduplicadas por stem)
  const cardLabelByStem = new Map()
  const cardAliasesByStem = new Map()
  const registerCardStem = (stem, label, ttsAlias) => {
    if (!stem) return
    const clean = stripExt(stem)
    cardStems.add(clean)
    if (!cardLabelByStem.has(clean) && label) cardLabelByStem.set(clean, label)
    if (ttsAlias) {
      if (!cardAliasesByStem.has(clean)) cardAliasesByStem.set(clean, new Set())
      cardAliasesByStem.get(clean).add(ttsAlias)
    }
  }
  for (const c of Object.values(cards || {})) {
    for (const [field, side] of [['front', 'Face'], ['back', 'Back']]) {
      const f = c?.[field]
      if (!f) continue
      const mapped = aliasToCardStem.get(stripExt(f).toLowerCase())
      const stem = mapped || stripExt(f)
      const label = c.name ? `${c.name} (${side === 'Face' ? 'Frente' : 'Verso'})` : stem
      registerCardStem(stem, label, c.tts ? `tts-${c.tts}-${side}` : null)
    }
  }
  for (const [tts, entry] of Object.entries(bibCards || {})) {
    for (const side of ['Face', 'Back']) {
      const stem = entry?.sides?.[side]?.image
      if (!stem || !/^[a-z0-9_-]+$/i.test(stem)) continue
      const label = entry.name ? `${entry.name} (${side === 'Face' ? 'Frente' : 'Verso'})` : `tts-${tts}-${side}`
      registerCardStem(stem, label, `tts-${tts}-${side}`)
    }
  }
  for (const sc of Object.values(catalog?.scenarios || {})) {
    for (const f of sc?.faces || []) {
      if (!f?.image) continue
      const stem = aliasToCardStem.get(stripExt(f.image).toLowerCase()) || stripExt(f.image)
      const item = artBasenames.get(f.image.toLowerCase())
      if (!item) {
        registerCardStem(stem, `Cenário ${sc.name} (${f.label})`, f.image.startsWith('tts-') ? stripExt(f.image) : null)
      }
    }
  }
  for (const stem of [...cardStems].sort()) {
    const aliases = [...(cardAliasesByStem.get(stem) || [])]
    addItem({
      id: 'card:' + stem,
      category: 'cartas',
      label: cardLabelByStem.get(stem) || stem,
      filename: stem + '.webp',
      stem,
      kind: 'image',
      targetDir: 'cards',
      optional: false,
      aliases,
      cardStem: stem,
    })
  }

  // 6. Manuais PDF (opcionais)
  const pdfSet = new Set(['faq-en-2020-09-18.pdf'])
  for (const p of rules?.pages || []) if (p?.pdf) pdfSet.add(p.pdf + '.pdf')
  for (const pdf of [...pdfSet].sort()) {
    docBasenames.add(pdf.toLowerCase())
    addItem({
      id: 'doc:' + pdf,
      category: 'manuais',
      label: pdf,
      filename: pdf,
      stem: stripExt(pdf),
      kind: 'pdf',
      targetDir: 'docs',
      optional: true,
      aliases: [],
    })
  }

  // --- Resolução em tempo real (sem reiniciar o servidor) ---
  function resolveCardImage(file) {
    if (!file || typeof file !== 'string') return null
    const base = safeBase(basename(file.replaceAll('\\', '/')))
    if (!base) return null
    const lowerNoExt = stripExt(base).toLowerCase()
    const mappedStem = aliasToCardStem.get(lowerNoExt)
    const candidates = []
    if (mappedStem) candidates.push(mappedStem)
    candidates.push(stripExt(base))
    const dirs = [packCards, legacyCards, legacyFaces]
    for (const stem of candidates) {
      for (const dir of dirs) {
        const hit = firstWithExt(dir, stem)
        if (hit) return hit
      }
    }
    return null
  }

  function resolvePublicArt(name) {
    const clean = safeBase(name)
    if (!clean) return null
    const ext = extname(clean).toLowerCase()

    if (ext === '.pdf') {
      for (const dir of [packDocs, packArt, legacyArt]) {
        const p = join(dir, clean)
        if (existsSync(p)) return { path: p, mime: 'application/pdf' }
      }
      return null
    }

    if (ext === '.glb' || ext === '.obj') {
      for (const dir of [packArt, legacyArt]) {
        const p = join(dir, clean)
        if (existsSync(p)) return { path: p, mime: MIME_BY_EXT[ext] }
      }
      return null
    }

    // 1. Pacote do usuário (art-pack/art)
    const inPack = resolveFileOrStem(packArt, clean)
    if (inPack) return inPack

    // 2. Alias TTS / ficha de cenário / variante -> cards (art-pack -> cards -> faces)
    const lowerStem = stripExt(clean).toLowerCase()
    if (publicAliasToStem.has(lowerStem)) {
      const hit = resolveCardImage(publicAliasToStem.get(lowerStem))
      if (hit) return hit
    }

    // 3. Pasta legada private/art
    const inLegacy = resolveFileOrStem(legacyArt, clean)
    if (inLegacy) return inLegacy

    // 4. Mapa explícito de fichas/variantes da biblioteca
    const mapped = publicArt.get('/art/' + clean)
    if (mapped) {
      if (existsSync(mapped)) {
        const mExt = extname(mapped).toLowerCase()
        return { path: mapped, mime: MIME_BY_EXT[mExt] || 'application/octet-stream' }
      }
      const dir = resolve(mapped, '..')
      const alt = firstWithExt(dir, stripExt(basename(mapped)))
      if (alt) return alt
      // Também tentar pelo stem do arquivo em packCards/legacyCards/legacyFaces
      const cardHit = resolveCardImage(basename(mapped))
      if (cardHit) return cardHit
    }

    // 5. Fallback por stem para fichas de cenário com extensão alternativa (ex.: tts-40403-Face.png vs .webp)
    const matchScenario = clean.match(/^tts-(\d+)-(Face|Back)\./i)
    if (matchScenario) {
      const cardHit = resolveCardImage(`tts-${matchScenario[1]}-${matchScenario[2]}`)
      if (cardHit) return cardHit
    }
    return null
  }

  function resolveModel(kind, name) {
    if (!['investigadores', 'monstros'].includes(kind)) return null
    const clean = safeBase(name)
    if (!clean || !/^[a-z0-9-]+\.glb$/.test(clean)) return null
    const dirs = kind === 'investigadores'
      ? [packModelsInv, legacyModelsInv]
      : [packModelsMon, legacyModelsMon]
    for (const dir of dirs) {
      const p = join(dir, clean)
      if (existsSync(p)) return { path: p, mime: 'model/gltf-binary' }
    }
    return null
  }

  function listDirNames(dir, pattern) {
    if (!existsSync(dir)) return []
    try {
      return readdirSync(dir).filter(n => pattern.test(n))
    } catch {
      return []
    }
  }

  function listFigures() {
    const names = new Set()
    for (const dir of [packArt, legacyArt]) {
      for (const n of listDirNames(dir, /^[a-z0-9-]+\.glb$/)) {
        names.add(n.slice(0, -4))
      }
    }
    return [...names].sort()
  }

  function countModels() {
    const rootGlb = new Set([
      ...listDirNames(packArt, /\.glb$/i),
      ...listDirNames(legacyArt, /\.glb$/i),
    ])
    const invGlb = new Set([
      ...listDirNames(packModelsInv, /\.glb$/i),
      ...listDirNames(legacyModelsInv, /\.glb$/i),
    ])
    const monGlb = new Set([
      ...listDirNames(packModelsMon, /\.glb$/i),
      ...listDirNames(legacyModelsMon, /\.glb$/i),
    ])
    return {
      total: rootGlb.size + invGlb.size + monGlb.size,
      root: rootGlb.size,
      investigadores: invGlb.size,
      monstros: monGlb.size,
    }
  }

  function checkItemPresent(item) {
    if (item.category === 'cartas') return Boolean(resolveCardImage(item.stem))
    if (item.category === 'manuais') return Boolean(resolvePublicArt(item.filename))
    if (item.cardStem && resolveCardImage(item.cardStem)) return true
    return Boolean(resolvePublicArt(item.filename))
  }

  // --- Cache de cobertura ---
  let cachedSummary = null
  const computeSummary = () => {
    const categories = {
      tabuleiro: { id: 'tabuleiro', label: 'Tabuleiro & Locais', optional: false, present: 0, total: 0 },
      investigadores: { id: 'investigadores', label: 'Investigadores', optional: false, present: 0, total: 0 },
      bens: { id: 'bens', label: 'Bens Iniciais', optional: false, present: 0, total: 0 },
      cartas: { id: 'cartas', label: 'Cartas & 13 Cenários', optional: false, present: 0, total: 0 },
      icones: { id: 'icones', label: 'Ícones & Mito', optional: false, present: 0, total: 0 },
      manuais: { id: 'manuais', label: 'Manuais PDF', optional: true, present: 0, total: 0 },
    }
    for (const item of manifest) {
      const cat = categories[item.category]
      if (!cat) continue
      cat.total++
      if (checkItemPresent(item)) cat.present++
    }
    const models = countModels()
    categories.miniaturas = {
      id: 'miniaturas',
      label: 'Miniaturas 3D',
      optional: true,
      present: models.total,
      total: models.total,
    }
    let reqPresent = 0, reqTotal = 0
    for (const c of Object.values(categories)) {
      if (!c.optional) {
        reqPresent += c.present
        reqTotal += c.total
      }
    }
    const percent = reqTotal ? Math.round((reqPresent / reqTotal) * 100) : 100
    const ready = reqPresent > 0 && reqPresent === reqTotal
    const hasCoreBoard = Boolean(resolvePublicArt('district.obj') && resolvePublicArt('road.obj'))
    cachedSummary = {
      artVersion,
      ready,
      percent,
      present: reqPresent,
      total: reqTotal,
      missing: Math.max(0, reqTotal - reqPresent),
      hasCoreBoard,
      categories: Object.values(categories),
    }
    return cachedSummary
  }

  const getStatus = () => cachedSummary || computeSummary()

  const bumpVersion = () => {
    artVersion++
    computeSummary()
    return artVersion
  }

  // --- Mapeamento de arquivos enviados ---
  function matchIncomingFile(relPath, targetId = null) {
    if (!relPath && !targetId) return null
    const cleanRel = relPath ? normalizeEntryName(relPath) : null
    if (relPath && !cleanRel) return null
    const ext = cleanRel ? extname(cleanRel).toLowerCase() : '.webp'

    if (targetId) {
      const item = byId.get(targetId)
      if (!item) return null
      if (item.category === 'cartas' || (item.cardStem && item.targetDir === 'cards')) {
        if (!IMAGE_EXTS.includes(ext)) return null
        return { path: join(packCards, (item.cardStem || item.stem) + ext), category: item.category }
      }
      if (item.category === 'manuais') {
        if (ext !== '.pdf') return null
        return { path: join(packDocs, item.filename), category: 'manuais' }
      }
      if (item.kind === 'model') {
        if (!['.obj', '.glb'].includes(ext)) return null
        return { path: join(packArt, item.filename), category: item.category }
      }
      if (!IMAGE_EXTS.includes(ext)) return null
      return { path: join(packArt, item.stem + ext), category: item.category }
    }

    const parts = cleanRel.split('/')
    const base = parts.at(-1)
    const lowerBase = base.toLowerCase()
    const baseStem = stripExt(base).toLowerCase()

    if (lowerBase === 'manifest.json') {
      return { path: join(packRoot, 'manifest.json'), category: 'manifest' }
    }

    // 1. Estrutura explícita (também aceita pasta wrapper no topo, ex.: pacote/art/city.webp)
    const findSeg = (seg) => parts.findIndex((p, i) => i < parts.length - 1 && p.toLowerCase() === seg)
    const mIdx = findSeg('models')
    if (mIdx !== -1 && mIdx + 2 === parts.length - 1) {
      const kind = parts[mIdx + 1].toLowerCase()
      if (kind === 'investigadores' && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
        return { path: join(packModelsInv, lowerBase), category: 'miniaturas' }
      }
      if (kind === 'monstros' && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
        return { path: join(packModelsMon, lowerBase), category: 'miniaturas' }
      }
    }
    const invIdx = findSeg('investigadores')
    if (invIdx !== -1 && invIdx === parts.length - 2 && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
      return { path: join(packModelsInv, lowerBase), category: 'miniaturas' }
    }
    const monIdx = findSeg('monstros')
    if (monIdx !== -1 && monIdx === parts.length - 2 && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
      return { path: join(packModelsMon, lowerBase), category: 'miniaturas' }
    }
    const dIdx = findSeg('docs')
    if (dIdx !== -1 && dIdx === parts.length - 2 && ext === '.pdf') {
      return { path: join(packDocs, base), category: 'manuais' }
    }
    const cIdx = findSeg('cards')
    if ((cIdx !== -1 && cIdx === parts.length - 2) || (findSeg('faces') !== -1 && parts.length - 2 === findSeg('faces'))) {
      if (!IMAGE_EXTS.includes(ext)) return null
      const mapped = aliasToCardStem.get(baseStem)
      if (mapped) return { path: join(packCards, mapped + ext), category: 'cartas' }
      return { path: join(packCards, stripExt(base) + ext), category: 'cartas' }
    }
    const aIdx = findSeg('art')
    if (aIdx !== -1 && aIdx === parts.length - 2) {
      if (ext === '.glb' && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
        return { path: join(packArt, lowerBase), category: 'miniaturas' }
      }
      if (ext === '.pdf') return { path: join(packDocs, base), category: 'manuais' }
      if (ext === '.obj' && (lowerBase === 'district.obj' || lowerBase === 'road.obj')) {
        return { path: join(packArt, lowerBase), category: 'tabuleiro' }
      }
      if (IMAGE_EXTS.includes(ext)) {
        const known = artBasenames.get(lowerBase) || artBasenames.get(baseStem)
        if (known?.cardStem && known.targetDir === 'cards') {
          return { path: join(packCards, known.cardStem + ext), category: known.category }
        }
        const mapped = aliasToCardStem.get(baseStem)
        if (!known && mapped) return { path: join(packCards, mapped + ext), category: 'cartas' }
        return { path: join(packArt, known ? known.stem + ext : base), category: known?.category || 'tabuleiro' }
      }
      return null
    }

    // 2. Arquivos soltos na raiz ou subpasta arbitrária
    if (ext === '.pdf' && docBasenames.has(lowerBase)) {
      return { path: join(packDocs, base), category: 'manuais' }
    }
    if (ext === '.glb' && /^[a-z0-9-]+\.glb$/.test(lowerBase)) {
      return { path: join(packArt, lowerBase), category: 'miniaturas' }
    }
    if (ext === '.obj' && (lowerBase === 'district.obj' || lowerBase === 'road.obj')) {
      return { path: join(packArt, lowerBase), category: 'tabuleiro' }
    }
    if (IMAGE_EXTS.includes(ext)) {
      const known = artBasenames.get(lowerBase) || artBasenames.get(baseStem)
      if (known) {
        if (known.cardStem && known.targetDir === 'cards') {
          return { path: join(packCards, known.cardStem + ext), category: known.category }
        }
        return { path: join(packArt, known.stem + ext), category: known.category }
      }
      const mapped = aliasToCardStem.get(baseStem)
      if (mapped) return { path: join(packCards, mapped + ext), category: 'cartas' }
      if (cardStems.has(stripExt(base))) {
        return { path: join(packCards, stripExt(base) + ext), category: 'cartas' }
      }
      // Também aceitar stem com case diferente (ex. hash em minúsculas)
      const upperStem = stripExt(base).toUpperCase()
      if (cardStems.has(upperStem)) {
        return { path: join(packCards, upperStem + ext), category: 'cartas' }
      }
    }
    return null
  }

  // --- Jobs assíncronos (upload-zip e import-folder) ---
  function createJob(kind) {
    const id = randomBytes(8).toString('hex')
    const job = {
      id,
      kind,
      state: 'running',
      processed: 0,
      total: 0,
      installed: 0,
      skipped: 0,
      ignored: 0,
      rejected: 0,
      current: '',
      error: null,
      artVersion,
      summary: null,
      startedAt: Date.now(),
      finishedAt: null,
    }
    jobs.set(id, job)
    // Manter histórico curto dos jobs
    if (jobs.size > 20) {
      const oldest = jobs.keys().next().value
      jobs.delete(oldest)
    }
    return job
  }

  function startZipJob(zipTempPath, { overwrite = true } = {}) {
    ensurePackDirs()
    const job = createJob('zip')
    setImmediate(async () => {
      try {
        const stats = await extractZip(
          zipTempPath,
          (entryName) => {
            const match = matchIncomingFile(entryName)
            if (!match) return null
            if (!overwrite && existsSync(match.path)) return { skip: true }
            return match.path
          },
          {
            overwrite,
            onProgress(st, current) {
              Object.assign(job, st, { current })
            },
          },
        )
        Object.assign(job, stats)
        job.artVersion = bumpVersion()
        job.summary = getStatus()
        job.state = 'done'
        job.finishedAt = Date.now()
      } catch (err) {
        job.state = 'error'
        job.error = err?.message || 'Falha ao extrair o arquivo ZIP.'
        job.finishedAt = Date.now()
      } finally {
        try { unlinkSync(zipTempPath) } catch {}
      }
    })
    return job
  }

  function walkFiles(dir, prefix = '', out = []) {
    const entries = readdirSync(dir, { withFileTypes: true })
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue
      const full = join(dir, ent.name)
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name
      if (ent.isDirectory()) walkFiles(full, rel, out)
      else if (ent.isFile()) out.push({ full, rel })
    }
    return out
  }

  function startFolderJob(folderPath, { overwrite = true } = {}) {
    const target = resolve(String(folderPath || ''))
    if (!existsSync(target) || !statSync(target).isDirectory()) {
      throw new Error('Pasta não encontrada ou inválida.')
    }
    ensurePackDirs()
    const job = createJob('folder')
    setImmediate(() => {
      try {
        const list = walkFiles(target)
        job.total = list.length
        for (const { full, rel } of list) {
          job.processed++
          job.current = rel
          const match = matchIncomingFile(rel)
          if (!match) {
            job.ignored++
            continue
          }
          if (!overwrite && existsSync(match.path)) {
            job.skipped++
            continue
          }
          mkdirSync(resolve(match.path, '..'), { recursive: true })
          const tmp = match.path + '.part'
          copyFileSync(full, tmp)
          renameSync(tmp, match.path)
          job.installed++
        }
        job.artVersion = bumpVersion()
        job.summary = getStatus()
        job.state = 'done'
        job.finishedAt = Date.now()
      } catch (err) {
        job.state = 'error'
        job.error = err?.message || 'Falha ao importar a pasta.'
        job.finishedAt = Date.now()
      }
    })
    return job
  }

  function installBatch(files = [], { overwrite = true } = {}) {
    ensurePackDirs()
    let installed = 0, skipped = 0, ignored = 0, rejected = 0
    for (const f of files) {
      if (!f || typeof f.dataBase64 !== 'string') {
        rejected++
        continue
      }
      const match = matchIncomingFile(f.name || '', f.targetId || null)
      if (!match) {
        ignored++
        continue
      }
      if (!overwrite && !f.targetId && existsSync(match.path)) {
        skipped++
        continue
      }
      const buf = Buffer.from(f.dataBase64, 'base64')
      if (!buf.length || buf.length > 64 * 1024 * 1024) {
        rejected++
        continue
      }
      mkdirSync(resolve(match.path, '..'), { recursive: true })
      const tmp = match.path + '.part'
      writeFileSync(tmp, buf)
      renameSync(tmp, match.path)
      installed++
    }
    const v = installed > 0 ? bumpVersion() : artVersion
    return { installed, skipped, ignored, rejected, artVersion: v, summary: getStatus() }
  }

  function clearPack(category = null) {
    if (!existsSync(packRoot)) return { cleared: true, artVersion: bumpVersion(), summary: getStatus() }
    const dirsByCat = {
      cards: [packCards],
      cartas: [packCards],
      docs: [packDocs],
      manuais: [packDocs],
      models: [packModelsInv, packModelsMon],
      miniaturas: [packModelsInv, packModelsMon],
      art: [packArt],
    }
    const targets = category && dirsByCat[category] ? dirsByCat[category] : [packRoot]
    for (const t of targets) {
      try { rmSync(t, { recursive: true, force: true }) } catch {}
    }
    return { cleared: true, artVersion: bumpVersion(), summary: getStatus() }
  }

  function getManifest({ category = '', query = '', missingOnly = false, limit = 150, offset = 0 } = {}) {
    const q = String(query || '').trim().toLowerCase()
    const filtered = []
    for (const item of manifest) {
      if (category && item.category !== category) continue
      const present = checkItemPresent(item)
      if (missingOnly && present) continue
      if (q) {
        const hay = `${item.label} ${item.filename} ${item.stem} ${(item.aliases || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) continue
      }
      filtered.push({
        id: item.id,
        category: item.category,
        label: item.label,
        filename: item.filename,
        kind: item.kind,
        optional: item.optional,
        present,
        aliases: item.aliases,
      })
    }
    const start = Math.max(0, Number(offset) || 0)
    const size = Math.max(1, Math.min(500, Number(limit) || 150))
    return {
      summary: getStatus(),
      total: filtered.length,
      offset: start,
      limit: size,
      items: filtered.slice(start, start + size),
    }
  }

  function getGuideJson() {
    return {
      generatedAt: new Date().toISOString(),
      structure: {
        art: 'Tiles do mapa, district.obj, road.obj, retratos, fichas, bens iniciais, ícones e fichas do Mito.',
        cards: 'Faces únicas de cartas (WebP, PNG ou JPG). Também aceita aliases tts-<CardID>-Face/Back.',
        docs: 'Manuais PDF opcionais do Compêndio.',
        models: 'Miniaturas 3D GLB opcionais (models/investigadores e models/monstros).',
      },
      summary: getStatus(),
      items: manifest.map(i => ({
        id: i.id,
        category: i.category,
        filename: i.filename,
        label: i.label,
        optional: i.optional,
        aliases: i.aliases,
        present: checkItemPresent(i),
      })),
    }
  }

  function getGuideText() {
    const s = getStatus()
    const lines = [
      'ARKHAM HORROR WEB — GUIA DE NOMES DE ARTES',
      '==========================================',
      `Cobertura atual: ${s.present}/${s.total} artes essenciais (${s.percent}%)`,
      '',
      'ESTRUTURA RECOMENDADA NO .ZIP OU PASTA:',
      '  art/                     -> Tabuleiro, retratos, fichas, bens, ícones, Mito, district.obj e road.obj',
      '  cards/                   -> Faces de cartas (aceita .webp, .png, .jpg ou alias tts-<ID>-Face/Back)',
      '  docs/                    -> Manuais PDF opcionais do Compêndio',
      '  models/investigadores/   -> Miniaturas 3D GLB opcionais de investigadores',
      '  models/monstros/         -> Miniaturas 3D GLB opcionais de monstros',
      '',
      'Você também pode selecionar imagens soltas ou usar o botão "Trocar arte" dentro do jogo.',
      '',
    ]
    for (const cat of s.categories) {
      if (cat.id === 'miniaturas') continue
      lines.push(`--- ${cat.label.toUpperCase()} (${cat.present}/${cat.total}) ---`)
      for (const item of manifest.filter(i => i.category === cat.id)) {
        const mark = checkItemPresent(item) ? '[OK]' : '[  ]'
        const aliasTxt = item.aliases?.length ? `  (alias: ${item.aliases.slice(0, 3).join(', ')})` : ''
        lines.push(`${mark} ${item.targetDir}/${item.filename}  —  ${item.label}${aliasTxt}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }

  function getPackTempZipPath() {
    ensurePackDirs()
    return join(packRoot, `.upload-${randomBytes(6).toString('hex')}.zip`)
  }

  computeSummary()

  return {
    artRoot,
    packRoot,
    resolvePublicArt,
    resolveModel,
    resolveCardImage,
    listFigures,
    matchIncomingFile,
    getStatus,
    getManifest,
    getJob: (id) => jobs.get(id) || null,
    startZipJob,
    startFolderJob,
    installBatch,
    clearPack,
    rescan: () => ({ artVersion: bumpVersion(), summary: getStatus() }),
    getGuideText,
    getGuideJson,
    getPackTempZipPath,
    getArtVersion: () => artVersion,
  }
}
