// Carregador data-driven e capítulos dos 6 cenários suportados (Jogo Base + Noites em Arkham).
// Base: Azathoth (#2, #3–#9), Banquete (#1, #10–#19), Véu (#2, #20–#28), Ecos (#2, #29–#40).
// Noites em Arkham: Tiros na Escuridão (#1, #41–#52) e O Silêncio de Tsathoggua (#2, #53–#60).
import { readFileSync } from 'node:fs'
import { resourcePath } from './paths.js'
import { pieceID } from './random.js'
import {
  SCENARIO_SPECS,
  EPIC_TTS,
  EPIC_SET,
  BANQUET_CLUE_CARDS,
  ECHOES_LINKS,
  OBANNION_TTS,
  SHELDON_TTS,
  SERVITOR_TTS,
  ABERRATION_TTS,
  FORMLESS_TTS,
  SPIRIT_TTS,
  LODGE_TTS,
  HIDDEN_PATH_CORNERS,
  hiddenPathCorner,
  DEAD_PHYLACTERY_CARDS,
  KEY_ELDER_CARDS,
} from './scenarios-data.js'

let bookCache = null
const getBook = () => (bookCache ??= JSON.parse(readFileSync(resourcePath('private/biblioteca/biblioteca.json'), 'utf8')))

export const DEFAULT_SCENARIO = 'approach_of_azathoth'
export const scenarioId = g => (g?.scenario && SCENARIO_SPECS[g.scenario] ? g.scenario : DEFAULT_SCENARIO)
export const scenarioSpec = g => SCENARIO_SPECS[scenarioId(g)]

export function mapOf(g, catalog) {
  const id = scenarioId(g)
  const sc = catalog.scenarios?.[id]
  const base = sc?.map
    ? { ...sc.map, initial: sc.initial }
    : {
        tiles: catalog.tiles,
        spots: catalog.spots,
        locs: catalog.locs,
        adjacent: catalog.adjacent,
        initial: SCENARIO_SPECS[DEFAULT_SCENARIO].initial,
      }
  const hiddenTags = new Set(g?.scenarioState?.removedTiles || [])
  const branch = g?.scenarioState?.rlyehBranch || null
  const branchCity = branch === 117 || branch === 119 ? 'innsmouth' : branch === 118 || branch === 120 ? 'kingsport' : null
  for (const tile of base.tiles) {
    if (!tile.optional) continue
    if (tile.rlyehGroup) {
      const show = tile.rlyehGroup === branchCity || tile.rlyehGroup === String(branch)
      if (!show) hiddenTags.add(tile.tag)
    } else if (!g?.scenarioState?.underworldAdded) {
      hiddenTags.add(tile.tag)
    }
  }
  const needHiddenPathMove = id === 'dead_cry_out' && g?.scenarioState?.hiddenPathPos != null

  const buildTravel = (tiles, adjacent, travelMeta = {}) => {
    const activeTravelByType = { car: [], ferry: [], train: [] }
    for (const tile of tiles) {
      if (tile.travelType && activeTravelByType[tile.travelType]) {
        activeTravelByType[tile.travelType].push(tile.label)
      }
    }
    const monsterAdjacent = {}
    for (const [s, list] of Object.entries(adjacent)) monsterAdjacent[s] = [...list]
    for (const list of Object.values(activeTravelByType)) {
      if (list.length < 2) continue
      for (const a of list) {
        monsterAdjacent[a] ??= []
        for (const b of list) {
          if (a !== b && !monsterAdjacent[a].includes(b)) monsterAdjacent[a].push(b)
        }
      }
    }
    return { activeTravelByType, monsterAdjacent, travelMeta }
  }

  if (!hiddenTags.size && !needHiddenPathMove) {
    const extra = buildTravel(base.tiles, base.adjacent, base.travelMeta || {})
    return { ...base, ...extra, expandedParent: base.expandedParent || {} }
  }

  const removedSpaces = new Set()
  for (const tile of base.tiles) {
    if (!hiddenTags.has(tile.tag)) continue
    if (tile.model === 'road.obj' || tile.model === 'token') removedSpaces.add(tile.label)
    else {
      removedSpaces.add(tile.tag)
      for (const s of base.locs[tile.tag] || []) removedSpaces.add(s)
    }
    if (base.locs[tile.tag]) for (const s of base.locs[tile.tag]) removedSpaces.add(s)
  }
  const tiles = base.tiles.filter(t => !hiddenTags.has(t.tag)).map(t => ({ ...t }))
  const locs = Object.fromEntries(Object.entries(base.locs).filter(([tag]) => !hiddenTags.has(tag)))
  const spots = { ...base.spots }
  const adjacent = {}
  for (const [space, neighbors] of Object.entries(base.adjacent)) {
    if (removedSpaces.has(space)) continue
    adjacent[space] = neighbors.filter(n => !removedSpaces.has(n))
  }
  if (needHiddenPathMove) {
    const corner = hiddenPathCorner(g.scenarioState.hiddenPathPos, -11.15)
    const hpTile = tiles.find(t => t.tag === 'hidden_path')
    if (hpTile) {
      hpTile.x = corner.x
      hpTile.z = corner.z
      hpTile.angle = corner.angle
      spots['Caminho Oculto'] = [corner.x, corner.z, 'umbrais']
      spots.hidden_path = [corner.x, corner.z, 'umbrais']
      // Remove antigas conexões de Caminho Oculto
      for (const [sp, list] of Object.entries(adjacent)) {
        if (sp === 'Caminho Oculto') continue
        const idx = list.indexOf('Caminho Oculto')
        if (idx >= 0) list.splice(idx, 1)
      }
      const nextNeighbors = []
      for (const nb of corner.districts) {
        const candidates = locs[nb] || []
        if (!candidates.length) continue
        const sorted = [...candidates].sort((a, b) => {
          const pa = spots[a], pb = spots[b]
          return Math.hypot(pa[0] - corner.x, pa[1] - corner.z) - Math.hypot(pb[0] - corner.x, pb[1] - corner.z)
        })
        const pick = sorted[0]
        if (pick && adjacent[pick]) {
          nextNeighbors.push(pick)
          if (!adjacent[pick].includes('Caminho Oculto')) adjacent[pick].push('Caminho Oculto')
        }
      }
      adjacent['Caminho Oculto'] = nextNeighbors
    }
  }
  const travelMeta = Object.fromEntries(Object.entries(base.travelMeta || {}).filter(([label]) => !removedSpaces.has(label)))
  const extra = buildTravel(tiles, adjacent, travelMeta)
  return { ...base, tiles, locs, spots, adjacent, ...extra, expandedParent: base.expandedParent || {} }
}

export function districtOf(spot, map) {
  const raw = map?.spots?.[spot]?.[2]
  return map?.expandedParent?.[raw] || raw
}

// Nome da vizinhança de uma ficha que guarda a peça, e não o espaço.
export const parentNb = (nb, map) => map?.expandedParent?.[nb] || nb

// Dois espaços da mesma vizinhança, contando o mistério ligado a ela. Ruas e rotas não formam vizinhança.
export function sameNeighborhood(a, b, map) {
  const nb = districtOf(a, map)
  return nb !== 'futuro' && !!map?.locs?.[nb] && nb === districtOf(b, map)
}

export function cityOf(spot, map) {
  const meta = map?.travelMeta?.[spot]
  if (meta?.city) return meta.city
  const nb = districtOf(spot, map)
  if (['village', 'shore', 'devil_reef'].includes(nb)) return 'Innsmouth'
  if (['harbor', 'central', 'high_house'].includes(nb)) return 'Kingsport'
  if (nb === 'ruas') {
    const neigh = map?.adjacent?.[spot] || []
    for (const n of neigh) {
      const nnb = districtOf(n, map)
      if (['village', 'shore', 'devil_reef'].includes(nnb)) return 'Innsmouth'
      if (['harbor', 'central', 'high_house'].includes(nnb)) return 'Kingsport'
    }
  }
  return 'Arkham'
}

export function spreadTerror(g, rawNb, map, labels = {}) {
  const nb = map?.expandedParent?.[rawNb] || rawNb
  if (!nb || !map?.locs?.[nb]) return 'Vizinhança inválida para Terror.'
  if (!g.piles?.terrores?.length) {
    g.track.Perdição++
    return 'Baralho de terrores vazio · +1 perdição na ficha do cenário'
  }
  g.tokens.push({ id: pieceID(), type: 'Terror', spot: nb, angle: 0 })
  const cardKey = g.piles.terrores.shift()
  g.terrorAttached ??= {}
  ;(g.terrorAttached[nb] ??= []).push(cardKey)
  return 'Terror espalhado em ' + (labels[nb] || nb)
}

export const RLYEH_BRANCHES = {
  117: { city: 'innsmouth', doomSpot: 'Ponta do Falcão', monsterSpot: 'Cadeia de Innsmouth', temple: 'Ordem Esotérica de Dagon', ritual: 'Hospedaria Gilman', doomCard: 113 },
  118: { city: 'kingsport', doomSpot: 'Hospital Congregacional', monsterSpot: 'O Corda e Âncora', temple: 'Farol da Ponta Norte', ritual: 'Colégio Hall', doomCard: 114 },
  119: { city: 'innsmouth', doomSpot: 'Ordem Esotérica de Dagon', monsterSpot: 'Hospedaria Gilman', temple: 'Refinaria Marsh', ritual: 'Cadeia de Innsmouth', doomCard: 115 },
  120: { city: 'kingsport', doomSpot: 'Farol da Ponta Norte', monsterSpot: 'Colégio Hall', temple: 'Hospital Congregacional', ritual: 'Lar de São Erasmo', doomCard: 116 },
}

export function onRlyeh107Doom(g, cards, map) {
  if (scenarioId(g) !== 'dreams_of_rlyeh' || findCodex(g, cards, 107)?.side !== 'front') return
  const free = Object.keys(map.locs).filter(nb => !map.locs[nb].some(s => g.tokens.some(t => t.type === 'Branco' && t.rlyeh106 && t.spot === s)))
  if (!free.length) return
  const nb = free[0]
  const best = map.locs[nb].reduce((a, b) =>
    g.tokens.filter(t => t.type === 'Perdição' && t.spot === b).length > g.tokens.filter(t => t.type === 'Perdição' && t.spot === a).length ? b : a)
  g.tokens.push({ id: pieceID(), type: 'Branco', rlyeh106: true, spot: best, angle: 0 })
}

// Espaço da próxima rota, ou null quando a carta 64 não se aplica.
export function tyrants64Target(g, cards, creatures) {
  if (scenarioId(g) !== 'tyrants_of_ruin' || findCodex(g, cards, 64)?.side !== 'front') return null
  const map = creatures.map(g)
  // Um mistério faz parte da vizinhança à qual se conecta.
  const nbs = Object.keys(map.locs).filter(nb => parentNb(nb, map) === nb && !g.tokens.some(t => t.tyrantsRoute && districtOf(t.spot, map) === nb))
  if (!nbs.length) return null
  const doomCount = nb => g.tokens.filter(t => t.type === 'Perdição' && districtOf(t.spot, map) === nb).length
  nbs.sort((a, b) => doomCount(b) - doomCount(a))
  return map.locs[nbs[0]][0]
}

export function onTyrants64Analyse(g, cards, creatures) {
  const spot = tyrants64Target(g, cards, creatures)
  if (!spot) return null
  g.tokens.push({ id: pieceID(), type: 'Branco', tyrantsRoute: true, faceUp: true, spot, angle: 0 })
  return 'Carta 64 · rota colocada em ' + spot
}

export function onIthaqua94AfterEncounter(g, i, spot, cards) {
  if (scenarioId(g) !== 'ithaquas_children' || !findCodex(g, cards, 94)) return
  const tok = g.tokens.find(t => t.ithaquaColor === 'Azul' && t.faceDown && t.spot === spot)
  if (!tok) return
  tok.faceDown = false
  tok.type = 'Azul'
  const faceUp = g.tokens.filter(t => t.ithaquaColor === 'Azul' && !t.faceDown).length
  g.log?.push({ i, text: 'Carta 94 · marcador azul revelado em ' + spot + ' (' + faceUp + '/3)' })
}

export function onPale87AfterEncounter(g, i, spot, cards, creatures) {
  if (scenarioId(g) !== 'the_pale_lantern' || spot !== 'Insólita Casa Alta') return
  const c87 = findCodex(g, cards, 87)
  if (!c87) return
  g.scenarioState ??= {}
  if (c87.side === 'front' && (g.scenarioState.codex87Doom || 0) > 0) {
    g.scenarioState.codex87Doom--
    g.scenarioState.codex87Clues = (g.scenarioState.codex87Clues || 0) + 1
    g.log?.push({ i, text: 'Carta 87 · perdição trocada por pista (' + g.scenarioState.codex87Clues + ' pista(s), ' + g.scenarioState.codex87Doom + ' perdição)' })
  } else if (c87.side === 'back') {
    creatures.queue(g, { type: 'pale87Test', i })
  }
}

export function onPale90Defeated(g, i, cards, creatures) {
  if (scenarioId(g) !== 'the_pale_lantern') return
  const c90 = g.table.find(c => c.owner === i && cards[c.key]?.name === '90' && c.side === 'front')
  if (!c90) return
  g.scenarioState ??= {}
  const clues = g.scenarioState.clues90 || 0
  creatures.queue(g, { type: 'pale90Test', i, cardId: c90.id, clues })
}

function applyRlyehBranch(g, num, { cards, put, take, shuffle, creatures, draw }) {
  const cfg = RLYEH_BRANCHES[num]
  if (!cfg) return ''
  g.scenarioState ??= {}
  g.scenarioState.rlyehBranch = num
  g.scenarioState.rlyehBranchDoom ??= 0
  const cityEvents = g.scenarioState.rlyehEvents?.[cfg.city] || []
  if (cityEvents.length) {
    g.piles.eventos.push(...g.discards.eventos.splice(0), ...cityEvents.splice(0))
    shuffle(g.piles.eventos)
  }
  const whites = g.tokens.filter(t => t.type === 'Branco' && t.rlyeh106)
  g.tokens = g.tokens.filter(t => !(t.type === 'Branco' && t.rlyeh106))
  for (let n = 0; n < whites.length; n++) g.tokens.push({ id: pieceID(), type: 'Perdição', spot: cfg.doomSpot, angle: 0 })
  g.tokens.push({ id: pieceID(), type: 'Vermelho', rlyehTemple: true, spot: cfg.temple, angle: 0 })
  g.tokens.push({ id: pieceID(), type: 'Azul', rlyehRitual: true, spot: cfg.ritual, angle: 0 })
  if (g.piles.monstros.length && draw) draw(g, 'monstros', g.leader, 'Mapa', true, { spot: cfg.monsterSpot })
  const cBranch = addCodex(g, put, take, cards, num)
  if (cBranch) cBranch.side = 'back'
  addCodex(g, put, take, cards, 108)
  backCodex(g, cards, 106); backCodex(g, cards, 107)
  return 'Carta ' + num + ' · ' + cfg.city + ' adicionada · Templo: ' + cfg.temple + ' · Ritual: ' + cfg.ritual
}

export function tileTagForSpot(map, spot) {
  if (!spot) return null
  const nb = map.spots[spot]?.[2]
  if (nb && map.locs[nb]) return nb
  return map.tiles.find(t => t.model === 'road.obj' && t.label === spot)?.tag || null
}

function tileSpaces(map, tag) {
  if (!tag) return []
  if (map.locs[tag]) return [...map.locs[tag], tag]
  const road = map.tiles.find(t => t.tag === tag && t.model === 'road.obj')
  return road ? [road.label, tag] : []
}

export const openScars = g => (g.tokens || []).filter(t => t.scar && !t.healed)
export const healedScars = g => (g.tokens || []).filter(t => t.scar && t.healed)
export const scarDistricts = (g, spots) => new Set((g.tokens || []).filter(t => t.scar).map(t => spots[t.spot]?.[2]).filter(Boolean))
export function freeDistricts(g, map) {
  const used = scarDistricts(g, map.spots)
  return Object.keys(map.locs).filter(nb => !used.has(nb))
}

export const findCodex = (g, cards, n) => g.table.find(t => t.zone === 'Códice' && cards[t.key].name === String(n))

function takeArch(g, cards, n) {
  const idx = g.piles.arquivo.findIndex(k => cards[k].name === String(n))
  if (idx < 0) throw new Error('Carta de arquivo indisponível: #' + n)
  return g.piles.arquivo.splice(idx, 1)[0]
}

function addCodex(g, put, take, cards, n) {
  const found = findCodex(g, cards, n)
  if (found) return found
  const key = take ? take(g, 'arquivo', c => c.name === String(n)) : takeArch(g, cards, n)
  return put(g, key, 'Códice')
}

function backCodex(g, cards, n) {
  const c = findCodex(g, cards, n)
  if (c) {
    g.piles.arquivo.push(c.key)
    g.table.splice(g.table.indexOf(c), 1)
  }
}

export function spawnEpic(g, num, spot, { put, take, cards, creatures }) {
  const tts = EPIC_TTS[num]
  if (!tts) throw new Error('Monstro épico inválido: #' + num)
  const existing = g.table.find(c => c.zone === 'Mapa' && cards[c.key].tts === tts)
  if (existing) return existing
  const k = take ? take(g, 'arquivo', x => x.tts === tts) : takeArch(g, cards, num)
  const c = put(g, k, 'Mapa', null, spot)
  c.side = 'back'
  c.damage = 0
  if (g.auto && creatures) creatures.engage(g, c)
  return c
}

function swapMythToken(g, removeIdx, addIdx, shuffle) {
  let removed = false
  const bagPos = g.bag.indexOf(removeIdx)
  if (bagPos >= 0) {
    g.bag.splice(bagPos, 1)
    removed = true
  } else {
    const drawnPos = g.drawn.indexOf(removeIdx)
    if (drawnPos >= 0) {
      g.drawn.splice(drawnPos, 1)
      removed = true
    }
  }
  g.bag.push(addIdx)
  shuffle(g.bag)
  return removed
}

function drawMatchingMonster(g, predicate, shuffle) {
  const pile = g.piles.monstros
  const skipped = []
  let found = null
  while (pile.length) {
    const k = pile.pop()
    if (predicate(k)) {
      found = k
      break
    }
    skipped.push(k)
  }
  pile.unshift(...(shuffle ? shuffle(skipped) : skipped))
  return found
}

// === Helpers: Tiros na Escuridão (#41–#52) ===

export function gangStances(g, cards) {
  if (findCodex(g, cards, 48)?.side === 'front') return { obannion: 'amigavel', sheldon: 'hostil' }
  if (findCodex(g, cards, 49)?.side === 'front') return { obannion: 'hostil', sheldon: 'amigavel' }
  if (findCodex(g, cards, 47)) return { obannion: 'hostil', sheldon: 'hostil' }
  if (findCodex(g, cards, 46)) return { obannion: 'cautelosa', sheldon: 'cautelosa' }
  const c44 = findCodex(g, cards, 44)
  if (c44) {
    return c44.side === 'front'
      ? { sheldon: 'cautelosa', obannion: 'hostil' }
      : { obannion: 'cautelosa', sheldon: 'hostil' }
  }
  return { obannion: 'agressiva', sheldon: 'agressiva' }
}

export function shotsTokenTotal(g) {
  const st = g.scenarioState || {}
  return (g.track.Pistas || 0)
    + (g.track.Perdição || 0)
    + (st.gangDamage || 0)
    + (st.gangHorror || 0)
    + (st.victims || 0)
    + (st.whiteMarker46 ? 1 : 0)
}

function isGangMonster(card, gang) {
  if (!card) return false
  if (gang === 'obannion') return !!card.obannion || OBANNION_TTS.has(card.tts)
  if (gang === 'sheldon') return !!card.sheldon || SHELDON_TTS.has(card.tts)
  return false
}

function removeAllGangMonsters(g, gang, cards, shuffle) {
  g.table = g.table.filter(c => !(c.zone === 'Mapa' && isGangMonster(cards[c.key], gang)))
  g.piles.monstros = g.piles.monstros.filter(k => !isGangMonster(cards[k], gang))
  if (g.discards?.monstros) g.discards.monstros = g.discards.monstros.filter(k => !isGangMonster(cards[k], gang))
  if (g.scenarioState?.[gang]) g.scenarioState[gang] = []
  shuffle(g.piles.monstros)
}

function grantSpecialByTts(g, seat, tts, { put, cards }) {
  const idx = g.piles.especiais.findIndex(k => cards[k].tts === tts)
  if (idx < 0) return null
  const key = g.piles.especiais.splice(idx, 1)[0]
  const card = put(g, key, 'Mão', seat)
  card.side = 'front'
  return card
}

export function acceptShotsAlliance(g, gang, receiverSeat, { put, cards, shuffle }) {
  g.scenarioState ??= {}
  const rival = gang === 'sheldon' ? 'obannion' : 'sheldon'
  const pool = g.scenarioState[rival] || []
  if (pool.length) {
    g.piles.monstros.push(...pool.splice(0))
    shuffle(g.piles.monstros)
  }
  g.bag.push(gang === 'sheldon' ? 0 : 1)
  shuffle(g.bag)
  const specialTts = gang === 'sheldon' ? 43800 : 44600
  const granted = grantSpecialByTts(g, receiverSeat, specialTts, { put, cards })
  const c44 = addCodex(g, put, null, cards, 44)
  const c45 = addCodex(g, put, null, cards, 45)
  c44.side = gang === 'sheldon' ? 'front' : 'back'
  c45.side = gang === 'sheldon' ? 'front' : 'back'
  backCodex(g, cards, 42)
  backCodex(g, cards, 43)
  return 'Aliança ' + (gang === 'sheldon' ? 'Sheldon' : "O'Bannion")
    + (granted ? ' · ' + cards[granted.key].name + ' → ' + g.players[receiverSeat].name : '')
}

export function refuseShotsAlliance(g, killedGang, { shuffle }) {
  g.scenarioState ??= {}
  const pool = g.scenarioState[killedGang] || []
  let added = false
  if (pool.length) {
    shuffle(pool)
    g.piles.monstros.push(pool.pop())
    shuffle(g.piles.monstros)
    added = true
  }
  g.steps ??= []
  g.steps.push({ type: 'extraMyth', i: g.leader })
  return (added ? '1 monstro ' + (killedGang === 'sheldon' ? 'Sheldon' : "O'Bannion") + ' embaralhado · ' : '')
    + 'líder compra 1 ficha do Mito'
}

function advanceShots44(g, gang, { put, cards, shuffle, map }) {
  const st = (g.scenarioState ??= {})
  if (gang === 'sheldon') {
    st.gangDamage = (st.gangDamage || 0) + 1
    if (st.gangDamage >= 4) {
      st.gangDamage = 0
      addCodex(g, put, null, cards, 49)
      removeAllGangMonsters(g, 'sheldon', cards, shuffle)
      backCodex(g, cards, 44)
      backCodex(g, cards, 45)
      return "Carta 44 · 4 danos atingidos · Carta 49 (Acabe com Eles) adicionada · monstros Sheldon removidos"
    }
    return 'Carta 44 · dano ' + st.gangDamage + '/4 na ficha do cenário'
  }
  st.gangHorror = (st.gangHorror || 0) + 1
  if (st.gangHorror >= 4) {
    st.gangHorror = 0
    addCodex(g, put, null, cards, 48)
    removeAllGangMonsters(g, 'obannion', cards, shuffle)
    const roads = (map?.tiles || [])
      .filter(t => t.model === 'road.obj' && !t.tag.startsWith('scenic_'))
      .map(t => t.label)
    const targets = roads.length ? roads : ['Rua Residencial 1', 'Rua Residencial 2', 'Rua com Ponte 1', 'Rua com Ponte 2']
    for (const spot of targets) {
      if (!g.tokens.some(t => t.sheldonBase && t.spot === spot)) {
        g.tokens.push({ id: pieceID(), type: 'Branco', sheldonBase: true, damage: 0, spot, angle: 0 })
      }
    }
    backCodex(g, cards, 44)
    backCodex(g, cards, 45)
    return "Carta 44 · 4 horrores atingidos · Carta 48 (Acerte-os com Tudo) adicionada · Bases Sheldon colocadas"
  }
  return 'Carta 44 · horror ' + st.gangHorror + '/4 na ficha do cenário'
}

export function onVictimDefeated(g, cards) {
  if (scenarioId(g) !== 'shots_in_the_dark') return
  const c47 = findCodex(g, cards, 47)
  if (!c47 || c47.side !== 'front') return
  g.scenarioState ??= {}
  g.scenarioState.victims = (g.scenarioState.victims || 0) + 1
  if (g.scenarioState.victims >= 4 && g.status === 'game') {
    c47.side = 'back'
    g.status = 'Derrota'
    g.ending = 'O Faminto Cruel · verso da carta 47'
  }
}

export function virtualAttackTargets(g, spot, cards) {
  if (scenarioId(g) !== 'shots_in_the_dark') return []
  const count = g.initialCount ?? g.players.length
  const out = []
  if (findCodex(g, cards, 48)?.side === 'front') {
    for (const t of g.tokens || []) {
      if (t.sheldonBase && t.spot === spot) {
        out.push({
          id: 'token:' + t.id,
          name: 'Base Sheldon',
          hp: count,
          damage: t.damage || 0,
          attack: 0,
          tokenId: t.id,
        })
      }
    }
  }
  if (findCodex(g, cards, 49)?.side === 'front' && spot === 'La Bella Luna') {
    out.push({
      id: 'fortress:obannion',
      name: "Fortaleza O'Bannion",
      hp: 4 * count,
      damage: g.scenarioState?.fortressDamage || 0,
      attack: -1,
    })
  }
  return out
}

export function applyVirtualDamage(g, targetId, dmg, cards) {
  const count = g.initialCount ?? g.players.length
  if (targetId.startsWith('token:')) {
    const tid = targetId.slice(6)
    const tok = g.tokens.find(t => t.id === tid && t.sheldonBase)
    if (!tok) return 'Alvo já destruído.'
    tok.damage = (tok.damage || 0) + dmg
    if (tok.damage >= count) {
      g.tokens = g.tokens.filter(t => t !== tok)
      const left = g.tokens.filter(t => t.sheldonBase).length
      if (left === 0 && findCodex(g, cards, 48)?.side === 'front') {
        findCodex(g, cards, 48).side = 'back'
        g.status = 'Vitória'
        g.ending = "Domínio O'Bannion · verso da carta 48"
        return 'Base Sheldon destruída! Vitória · ' + g.ending
      }
      return 'Base Sheldon destruída · restam ' + left
    }
    return 'Base Sheldon · ' + tok.damage + '/' + count + ' dano'
  }
  if (targetId === 'fortress:obannion') {
    g.scenarioState ??= {}
    const hp = 4 * count
    g.scenarioState.fortressDamage = (g.scenarioState.fortressDamage || 0) + dmg
    if (g.scenarioState.fortressDamage >= hp) {
      const c49 = findCodex(g, cards, 49)
      if (c49) c49.side = 'back'
      g.status = 'Vitória'
      g.ending = 'Domínio Sheldon · verso da carta 49'
      return "Fortaleza O'Bannion derrotada! Vitória · " + g.ending
    }
    return "Fortaleza O'Bannion · " + g.scenarioState.fortressDamage + '/' + hp + ' dano'
  }
  return ''
}

function findOrDrawGangMonster(g, ttsOrPred, gang, cards, shuffle) {
  const matchKey = k => typeof ttsOrPred === 'number' ? cards[k].tts === ttsOrPred : ttsOrPred(cards[k])
  let idx = g.piles.monstros.findIndex(matchKey)
  if (idx >= 0) return g.piles.monstros.splice(idx, 1)[0]
  if (gang && g.scenarioState?.[gang]?.length) {
    idx = g.scenarioState[gang].findIndex(matchKey)
    if (idx >= 0) return g.scenarioState[gang].splice(idx, 1)[0]
  }
  if (g.discards?.monstros?.length) {
    idx = g.discards.monstros.findIndex(matchKey)
    if (idx >= 0) return g.discards.monstros.splice(idx, 1)[0]
  }
  if (shuffle && g.piles.monstros.length) {
    const k = drawMatchingMonster(g, matchKey, shuffle)
    if (k) return k
  }
  return null
}

function hasGangAffiliation(g, i, gang, kit, cards) {
  const regex = gang === 'obannion' ? /o['’]bannion/i : /sheldon/i
  if (kit) {
    for (const r of kit.list(g, i, false)) {
      if (regex.test(r.name || '') || regex.test((r.traits || []).join(' '))) return true
      const def = r.tts ? getBook().cards[r.tts] : null
      if (def && (regex.test(def.name || '') || regex.test((def.sides?.Face?.text || '').split('\n')[1] || ''))) return true
    }
  }
  const p = g.players[i]
  for (const name of p.assets || []) if (regex.test(name)) return true
  for (const c of g.table) {
    if (c.owner === i && regex.test(cards[c.key]?.name || '')) return true
  }
  return false
}

// === Helpers: O Silêncio de Tsathoggua (#53–#60) ===

export function applyTsathogguaTransition(g, tsath, oldSpot, newSpot, ctx) {
  const { cards, creatures, defeat } = ctx
  if (!tsath || !newSpot || oldSpot === newSpot) return ''
  const st = (g.scenarioState ??= {})
  const map = creatures.map(g)
  const oldTag = tileTagForSpot(map, oldSpot)
  const newTag = tileTagForSpot(map, newSpot)
  tsath.spot = newSpot
  const dragged = []
  for (let j = 0; j < g.players.length; j++) {
    const p = g.players[j]
    if (!p.defeated && p.spot === oldSpot) {
      p.spot = newSpot
      dragged.push(p.name)
    }
  }
  const notes = ['Tsathoggua moveu ' + oldSpot + ' → ' + newSpot]
  if (dragged.length) notes.push('arrastou ' + dragged.join(', '))
  if (oldTag && newTag && oldTag !== newTag) {
    st.removedTiles ??= []
    if (!st.removedTiles.includes(oldTag)) st.removedTiles.push(oldTag)
    const doomedSpaces = new Set(tileSpaces(map, oldTag))
    g.tokens = g.tokens.filter(t => !doomedSpaces.has(t.spot))
    const eatenMonsters = g.table.filter(c => c.zone === 'Mapa' && c !== tsath && doomedSpaces.has(c.spot))
    for (const m of eatenMonsters) {
      g.table.splice(g.table.indexOf(m), 1)
      if (!cards[m.key].epic && !cards[m.key].reserve) g.piles.monstros.unshift(m.key)
    }
    const eaten = []
    for (let j = 0; j < g.players.length; j++) {
      const p = g.players[j]
      if (!p.defeated && doomedSpaces.has(p.spot)) {
        defeat(g, j, false, true)
        eaten.push(p.name)
      }
    }
    notes.push('peça ' + oldTag + ' devorada' + (eaten.length ? ' (devorou ' + eaten.join(', ') + ')' : ''))
  }
  if (map.spots[newSpot]?.[2] === 'cidade_alta') {
    const c58 = findCodex(g, cards, 58)
    if (c58) c58.side = 'back'
    g.status = 'Derrota'
    g.ending = 'Arkham Devorada · verso da carta 58'
    notes.push('Derrota · Arkham Devorada')
  }
  return notes.join(' · ')
}

export function onTsathogguaDoom(g, ctx) {
  const { cards, creatures } = ctx
  const st = (g.scenarioState ??= {})
  if (st.markerPlacedTurn != null && st.markerPlacedTurn === g.turnId) {
    return 'Arkham Devastada (#58) · marcador colocado neste turno · perdição descartada'
  }
  const tsath = g.table.find(c => c.zone === 'Mapa' && cards[c.key].tts === EPIC_TTS[60])
  if (!tsath) return 'Arkham Devastada (#58) · Tsathoggua não está no mapa'
  const map = creatures.map(g)
  const paths = creatures.routes(tsath.spot, () => false, map.adjacent)
  const path = paths.get('Morro do Carrasco')
  if (!path || !path.length) return 'Arkham Devastada (#58) · Tsathoggua já alcançou o destino'
  return applyTsathogguaTransition(g, tsath, tsath.spot, path[0], ctx)
}

export function silenceDeviceAfterEncounter(g, i, spot, cards, creatures) {
  if (scenarioId(g) !== 'silence_of_tsathoggua') return
  if (g.track.Pistas < 2) return
  const nb = creatures.map(g).spots[spot]?.[2]
  if (nb === 'zona_norte' && findCodex(g, cards, 55)?.side === 'front') {
    creatures.queue(g, { type: 'silenceDevice', i, num: 55, skill: 'Observação' })
  } else if (nb === 'cidade_alta' && findCodex(g, cards, 56)?.side === 'front') {
    creatures.queue(g, { type: 'silenceDevice', i, num: 56, skill: 'Determinação' })
  }
}

export function onSilenceDeviceSuccess(g, num, { put, cards }) {
  if (g.track.Pistas < 2) return 'São necessárias 2 pistas no cenário.'
  const nb = num === 55 ? 'zona_norte' : 'cidade_alta'
  g.track.Pistas -= 2
  g.tokens = g.tokens.filter(t => t.deviceNb !== nb)
  g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
  g.scenarioState ??= {}
  g.scenarioState.markerPlacedTurn = g.turnId
  backCodex(g, cards, num)
  let extra = ''
  if (g.scenarioMarkers >= 2 && !findCodex(g, cards, 57)) {
    addCodex(g, put, null, cards, 57)
    extra = ' · Carta 57 (Ciência Alienígena) adicionada'
  }
  return 'Carta ' + num + ' desativada · marcador ' + g.scenarioMarkers + ' na ficha do cenário' + extra
}

// === Hooks compartilhados (Banquete, Véu, Ecos) ===

function applyBanquet10(g, ctx, spendClues) {
  const { put, take, shuffle, id, cards, creatures } = ctx
  if (!findCodex(g, cards, 10)) return ''
  if (spendClues) g.track.Pistas = 0
  const leader = g.leader
  const notes = []
  const litaIdx = g.piles.especiais.findIndex(k => cards[k].tts === 565608 || cards[k].name === 'Lita Chantler')
  if (litaIdx >= 0) {
    const litaKey = g.piles.especiais.splice(litaIdx, 1)[0]
    const litaCard = put(g, litaKey, 'Mão', leader)
    litaCard.side = 'front'
    notes.push('Lita Chantler → ' + g.players[leader].name)
  }
  const pool = g.scenarioState?.adoradores || []
  const hunterIdx = pool.findIndex(k => cards[k].tts === 953100)
  if (hunterIdx >= 0) {
    const hunterKey = pool.splice(hunterIdx, 1)[0]
    const spot = g.players[leader].spot
    const hunter = put(g, hunterKey, 'Mapa', null, spot)
    creatures.setState(hunter, leader)
    notes.push('Caçador Mascarado engajado a ' + g.players[leader].name)
  }
  for (const info of Object.values(BANQUET_CLUE_CARDS)) {
    const pile = g.piles[info.nb]
    const archIdx = g.piles.arquivo.findIndex(k => cards[k].name === String(info.number))
    if (pile && archIdx >= 0) {
      const cardKey = g.piles.arquivo.splice(archIdx, 1)[0]
      const top = [cardKey, ...pile.splice(0, 2)]
      pile.unshift(...shuffle(top))
    }
    if (!g.tokens.some(t => t.banquetNb === info.nb)) {
      g.tokens.push({ id: id(), type: 'Oculto', banquetNb: info.nb, spot: info.nb, angle: 0 })
    }
  }
  addCodex(g, put, take, cards, 12)
  backCodex(g, cards, 10)
  return 'Carta 10 resolvida · ' + (notes.join(' · ') || 'pistas embaralhadas nas 5 vizinhanças')
}

function resolveVeil26Back(g, ctx, sourceNum) {
  const { put, take, cards, creatures } = ctx
  spawnEpic(g, 28, 'Sociedade Histórica', { put, take, cards, creatures })
  addCodex(g, put, take, cards, 27)
  if (sourceNum) backCodex(g, cards, sourceNum)
  return 'Verso da carta 26 · Serviçal de Yog-Sothoth na Sociedade Histórica · carta 27 adicionada'
}

export function onAnomalyPlaced(g, nb, map, id) {
  if (scenarioId(g) !== 'veil_of_twilight') return
  if (!map.locs[nb]) return
  if (scarDistricts(g, map.spots).has(nb)) return
  const spaces = map.locs[nb]
  const counts = spaces.map(s => g.tokens.filter(t => t.type === 'Perdição' && t.spot === s).length)
  const max = Math.max(...counts)
  const tied = spaces.filter((_, idx) => counts[idx] === max)
  if (tied.length === 1) {
    g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: tied[0], angle: 0 })
    return tied[0]
  }
  g.steps ??= []
  g.steps.push({ type: 'veilScar', nb, spaces: tied })
  return null
}

// === Helpers: Segredos da Ordem (Obrigados, Lamento, Chave) ===

export function spawnBystander(g, spot, put) {
  if (!g.piles.aliados?.length) return null
  const key = g.piles.aliados.shift()
  const c = put(g, key, 'Mapa', null, spot)
  c.side = 'back'
  c.bystander = true
  return c
}

export function onBoundClueIntercept(g, cards, { put, shuffle } = {}) {
  if (scenarioId(g) !== 'bound_to_serve') return false
  const c121 = findCodex(g, cards, 121)
  if (!c121 || c121.side !== 'front') return false
  const st = (g.scenarioState ??= {})
  st.clues121 = (st.clues121 || 0) + 1
  if (st.loja?.length) {
    if (shuffle) shuffle(st.loja)
    g.piles.monstros.unshift(st.loja.pop())
  }
  if (st.clues121 >= 2) {
    st.clues121 = 0
    c121.side = 'back'
    if (put) addCodex(g, put, null, cards, 122)
    const pool = [131, 132, 133, 134]
    st.appeal122 = pool[Math.floor((shuffle ? shuffle(pool.slice())[0] : pool[0]) - 131)] ?? 131
    if (g.track.Perdição >= 3) backCodex(g, cards, 121)
  }
  return true
}

function applyBoundAllegiance(g, num, { put, cards, shuffle, creatures }) {
  const st = (g.scenarioState ??= {})
  const has125 = !!findCodex(g, cards, 125)
  if (num === 128) {
    const pool = st.loja || []
    shuffle(pool)
    for (let k = 0; k < 2 && pool.length; k++) {
      const m = put(g, pool.pop(), 'Mapa', null, null)
      creatures.spawn(g, m)
    }
    if (pool.length) { g.piles.monstros.push(...pool.splice(0)); shuffle(g.piles.monstros) }
    g.bag.push(1, 0); shuffle(g.bag)
    if (!has125) {
      for (const type of ['Vermelho', 'Azul', 'Verde']) {
        g.tokens.push({ id: pieceID(), type, boundDeal: true, spot: 'A Casa da Bruxa', angle: 0 })
      }
      addCodex(g, put, null, cards, 123).side = 'front'
    }
  } else if (num === 129) {
    const pool = st.loja || []
    shuffle(pool)
    for (let k = 0; k < 3 && pool.length; k++) g.piles.monstros.push(pool.pop())
    shuffle(g.piles.monstros)
    if (!has125) {
      for (const type of ['Vermelho', 'Azul', 'Verde']) {
        g.tokens.push({ id: pieceID(), type, boundDeal: true, spot: 'A Casa da Bruxa', angle: 0 })
      }
      addCodex(g, put, null, cards, 123).side = 'front'
    }
  } else if (num === 130) {
    g.table = g.table.filter(c => !(c.zone === 'Mapa' && (cards[c.key].lodge || LODGE_TTS.has(cards[c.key].tts))))
    g.piles.monstros = g.piles.monstros.filter(k => !(cards[k].lodge || LODGE_TTS.has(cards[k].tts)))
    st.loja = []
    creatures.queue(g, { type: 'bound130Steward' })
    if (!has125) {
      const spots = ['Praça da Independência', 'Ilha Não Visitada', 'Cemitério', 'Jardins de Bayfriar', 'Morro do Carrasco', 'Sociedade Histórica']
      const colors = shuffle(['Vermelho', 'Vermelho', 'Azul', 'Azul', 'Verde', 'Verde'])
      spots.forEach((spot, j) => g.tokens.push({ id: pieceID(), type: 'Oculto', secret: colors[j], chapter: 130, spot, angle: 0 }))
      addCodex(g, put, null, cards, 123).side = 'back'
    }
  }
}

export function resolveBound122Appeal(g, ctx) {
  const { put, cards, shuffle, creatures, event, draw } = ctx
  const st = (g.scenarioState ??= {})
  const appeal = st.appeal122 || 131
  const clues = g.track.Pistas || 0
  g.track.Pistas = 0
  let target = 128
  let spells = 0
  let extra25 = false
  if (appeal === 131) {
    if (clues === 0) { target = 128; if (event) event(g, 'burst') }
    else if (clues <= 2) { target = 129; if (event) event(g, 'burst'); g.track.Pistas += 1 }
    else if (clues === 3) { target = 129; g.track.Pistas += 1 }
    else { target = 130; g.track.Pistas += 2 }
  } else if (appeal === 132) {
    if (clues <= 2) target = 128
    else if (clues <= 4) { target = 129; g.track.Pistas += 1 }
    else if (clues === 5) { target = 130; g.track.Pistas += 2; spells = 1 }
    else { target = 130; g.track.Pistas += 3; spells = 2 }
  } else if (appeal === 133) {
    if (clues === 0) { target = 128; creatures.queue(g, { type: 'doom', spot: creatures.unstable(g)[0] }) }
    else if (clues <= 2) target = 128
    else if (clues === 3) { target = 129; g.track.Pistas += 1; if (event) event(g, 'doom') }
    else { target = 130; g.track.Pistas += 2 }
  } else {
    if (clues <= 1) target = 128
    else if (clues <= 4) { target = 129; g.track.Pistas += 1 }
    else if (clues === 5) { target = 130; g.track.Pistas += 2; extra25 = true }
    else { target = 130; g.track.Pistas += 3; extra25 = true }
  }
  addCodex(g, put, null, cards, target)
  applyBoundAllegiance(g, target, { put, cards, shuffle, creatures })
  if (extra25) addCodex(g, put, null, cards, 25)
  if (spells && draw) for (let s = 0; s < spells; s++) if (g.piles.feiticos.length) draw(g, 'feiticos', g.leader, 'Mão')
  backCodex(g, cards, 122)
  delete st.appeal122
  return 'Apelo #' + appeal + ' (' + clues + ' pistas) → Carta ' + target
}

export function onDeadPhylacteryCard(g, i, cardObj, { cards, creatures, put }) {
  if (scenarioId(g) !== 'dead_cry_out') return null
  const def = DEAD_PHYLACTERY_CARDS[cards[cardObj.key].tts]
  if (!def) return null
  if (cardObj.encounter === def.match) {
    g.tokens = g.tokens.filter(t => !(t.deadColor === 'Azul' && t.spot === 'underworld'))
    g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
    for (let j = 0; j < g.players.length; j++) {
      if (!g.players[j].defeated) creatures.queue(g, { type: 'dead142Toll', i: j })
    }
    const added144 = !findCodex(g, cards, 144)
    if (added144) addCodex(g, put, null, cards, 144)
    else spawnBystander(g, creatures.unstable(g)[0], put)
    backCodex(g, cards, 142)
    g.piles.arquivo.push(cardObj.key)
    const idx = g.table.indexOf(cardObj)
    if (idx >= 0) g.table.splice(idx, 1)
    return 'Filactério destruído em ' + def.match + '!' + (added144 ? ' Carta 144 adicionada' : ' Espectador no espaço instável')
  }
  // Não estava aqui -> topo do baralho do Mundo Subterrâneo
  g.piles.underworld.unshift(cardObj.key)
  const idx = g.table.indexOf(cardObj)
  if (idx >= 0) g.table.splice(idx, 1)
  return 'O filactério não estava em ' + cardObj.encounter + ' · carta devolvida ao topo do Mundo Subterrâneo'
}

export function onKeyElderCard(g, i, cardObj, { cards, put, shuffle }) {
  if (scenarioId(g) !== 'key_and_the_gate') return null
  const def = KEY_ELDER_CARDS[cards[cardObj.key].tts]
  if (!def) return null
  g.tokens = g.tokens.filter(t => t.elderNb !== def.nb)
  g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
  g.piles.arquivo.push(cardObj.key)
  const idx = g.table.indexOf(cardObj)
  if (idx >= 0) g.table.splice(idx, 1)
  const notes = ['Antigo encontrado (' + g.scenarioMarkers + '/5)']
  if (g.scenarioMarkers === 1 && !findCodex(g, cards, 157) && !findCodex(g, cards, 160)) {
    addCodex(g, put, null, cards, 157)
    const wNum = g.players.length <= 3 ? 158 : 159
    const wCard = addCodex(g, put, null, cards, wNum)
    wCard.whisperOwner = g.leader
    wCard.whisperDoom = 0
    notes.push('Cartas 157 e ' + wNum + ' adicionadas')
  }
  if (g.scenarioMarkers === 3 && !findCodex(g, cards, 153)) {
    addCodex(g, put, null, cards, 153).side = 'front'
    notes.push('Carta 153 adicionada')
  }
  if (g.scenarioMarkers >= 5 && findCodex(g, cards, 152)) {
    swapMythToken(g, 0, 6, shuffle)
    g.tokens = g.tokens.filter(t => !t.elderNb)
    backCodex(g, cards, 152)
    notes.push('Todos os Antigos reunidos · perdição trocada por ficha em branco no Mito')
  }
  return notes.join(' · ')
}

export function keyWhisperCheck(g, i, actionName, cards, creatures) {
  if (scenarioId(g) !== 'key_and_the_gate') return
  const c158 = findCodex(g, cards, 158)
  const c159 = findCodex(g, cards, 159)
  const card = c158 || c159
  if (!card || card.whisperOwner !== i) return
  const triggers = c158
    ? (c158.side === 'front' ? ['Analisar', 'Atacar'] : ['Concentrar', 'Defender'])
    : (c159.side === 'front' ? ['Defender', 'Concentrar', 'Componente'] : ['Analisar', 'Atacar', 'Coletar recursos'])
  if (triggers.includes(actionName)) {
    creatures.queue(g, { type: 'keyWhisperCost', i, num: c158 ? 158 : 159 })
  }
}

export function onKeyInvestigatorDefeated(g, heroId, cards, creatures, { put, shuffle }) {
  if (scenarioId(g) !== 'key_and_the_gate') return
  const c157 = findCodex(g, cards, 157)
  if (!c157) return
  const c160 = addCodex(g, put, null, cards, 160)
  c160.side = shuffle([0, 1])[0] ? 'front' : 'back'
  c160.waywardHero = heroId
  const spot = creatures.unstable(g)[0]
  g.tokens.push({ id: pieceID(), type: 'Branco', wayward: true, waywardHero: heroId, spot, angle: 0 })
  backCodex(g, cards, 157)
}

// === Acerto de Contas (retorna array de efeitos do cenário) ===

export function scenarioReckoning(g, cards, creatures) {
  const sid = scenarioId(g)
  if (sid === 'approach_of_azathoth') {
    return creatures.monsters(g).some(c => creatures.info(g, c).cultist)
      ? [{ kind: 'scenario', id: 'azathoth', title: 'Azathoth · cultistas' }]
      : []
  }
  if (sid === 'feast_for_umordhoth') {
    return [{ kind: 'scenario', id: 'banquet', title: 'Banquete · +1 perdição no cenário' }]
  }
  if (sid === 'veil_of_twilight') {
    const scars = openScars(g)
    return scars.length
      ? [{ kind: 'scenario', id: 'veil', title: 'Véu · cicatrizes (' + scars.length + ')' }]
      : []
  }
  if (sid === 'echoes_of_the_deep') {
    const affected = g.players.some(p => !p.defeated && g.tokens.some(t => t.type === 'Perdição' && t.spot === p.spot))
    return affected
      ? [{ kind: 'scenario', id: 'echoes', title: 'Ecos · horror por perdição' }]
      : []
  }
  if (sid === 'shots_in_the_dark') {
    const list = []
    const stances = gangStances(g, cards)
    if (stances.obannion !== 'hostil' && stances.sheldon !== 'hostil') {
      list.push({ kind: 'scenario', id: 'shots_sheet', title: 'Tiros · aparece 1 cultista' })
    }
    if (findCodex(g, cards, 41)?.side === 'back') {
      list.push({ kind: 'scenario', id: 'shots_41_back', title: 'Carta 41 · perdição em monstros humanos' })
    }
    if (findCodex(g, cards, 45)) {
      list.push({ kind: 'scenario', id: 'shots_45', title: 'Carta 45 · represália da gangue hostil' })
    }
    if (findCodex(g, cards, 46)?.side === 'front') {
      list.push({ kind: 'scenario', id: 'shots_46', title: 'Carta 46 · virar e resolver equilíbrio' })
    }
    if (findCodex(g, cards, 47)?.side === 'front') {
      list.push({ kind: 'scenario', id: 'shots_47', title: 'Carta 47 · topo dos aliados é derrotado' })
    }
    if (findCodex(g, cards, 48)?.side === 'front') {
      list.push({ kind: 'scenario', id: 'shots_48', title: 'Carta 48 · Corben Bouchard' })
    }
    if (findCodex(g, cards, 49)?.side === 'front') {
      list.push({ kind: 'scenario', id: 'shots_49', title: 'Carta 49 · Siobhan Riley' })
    }
    if (findCodex(g, cards, 52)?.side === 'front') {
      list.push({ kind: 'scenario', id: 'shots_52', title: 'Carta 52 · perdição e horror por humanos' })
    }
    return list
  }
  if (sid === 'silence_of_tsathoggua') {
    const map = creatures.map(g)
    const hasTwoClues = Object.keys(map.locs).some(nb => g.tokens.filter(t => t.type === 'Pista' && t.spot === nb).length >= 2)
    return hasTwoClues
      ? [{ kind: 'scenario', id: 'silence_sheet', title: 'Tsathoggua · +1 perdição (2+ pistas em bairro)' }]
      : []
  }
  if (sid === 'bound_to_serve') {
    const list = [{ kind: 'scenario', id: 'bound_sheet', title: 'Obrigados · espíritos' }]
    if (findCodex(g, cards, 122)?.side === 'front') list.push({ kind: 'scenario', id: 'bound_122', title: 'Carta 122 · perdição na carta' })
    if (findCodex(g, cards, 128)?.side === 'front') list.push({ kind: 'scenario', id: 'bound_128', title: 'Carta 128 · Loja hostil' })
    if (findCodex(g, cards, 129)?.side === 'front') list.push({ kind: 'scenario', id: 'bound_129', title: 'Carta 129 · Loja fechada' })
    if (findCodex(g, cards, 130)?.side === 'front') list.push({ kind: 'scenario', id: 'bound_130', title: 'Carta 130 · apoio da Loja' })
    return list
  }
  if (sid === 'dead_cry_out') {
    const list = [{ kind: 'scenario', id: 'dead_sheet', title: 'Lamento · espectador e monstro' }]
    if (findCodex(g, cards, 136)?.side === 'back') list.push({ kind: 'scenario', id: 'dead_136_back', title: 'Carta 136 · teste de aliados' })
    return list
  }
  if (sid === 'key_and_the_gate') {
    const list = [{ kind: 'scenario', id: 'key_sheet', title: 'Chave · mover ao instável ou 1 horror' }]
    if (findCodex(g, cards, 158) || findCodex(g, cards, 159)) list.push({ kind: 'scenario', id: 'key_whisper', title: 'Sussurro · perdições e troca de dono' })
    if (findCodex(g, cards, 160)) list.push({ kind: 'scenario', id: 'key_160', title: 'Carta 160 · desgarrado' })
    if (findCodex(g, cards, 155)?.side === 'front') list.push({ kind: 'scenario', id: 'key_155', title: 'Carta 155 · verificar 4 Pactos Obscuros' })
    return list
  }
  if (sid === 'tyrants_of_ruin') {
    const list = [{ kind: 'scenario', id: 'tyrants_sheet', title: 'Tiranos · espalhar terror em vizinhanças com Abissal' }]
    if (findCodex(g, cards, 62)?.side === 'back') list.push({ kind: 'scenario', id: 'tyrants_62', title: 'Carta 62 · perdição em vizinhanças sem rotas' })
    if (findCodex(g, cards, 64)?.side === 'back') list.push({ kind: 'scenario', id: 'tyrants_64', title: 'Carta 64 · remover 1 perdição' })
    if (findCodex(g, cards, 66)) list.push({ kind: 'scenario', id: 'tyrants_66', title: 'Carta 66 · Pai Dagon / Fúria de Hidra' })
    if (findCodex(g, cards, 67)) list.push({ kind: 'scenario', id: 'tyrants_67', title: 'Carta 67 · Mãe Hidra / Ira de Dagon' })
    if (findCodex(g, cards, 72)?.side === 'front') list.push({ kind: 'scenario', id: 'tyrants_72', title: 'Carta 72 · equalizar dano entre épicos' })
    if (findCodex(g, cards, 73)?.side === 'back') list.push({ kind: 'scenario', id: 'tyrants_73', title: 'Carta 73 · +1 perdição salvo 1 pista' })
    for (const artNum of [68, 69, 70]) {
      const held = g.table.find(c => c.owner != null && cards[c.key]?.name === String(artNum))
      if (held) list.push({ kind: 'scenario', id: 'tyrants_art_' + artNum, i: held.owner, title: 'Relíquia #' + artNum })
    }
    return list
  }
  if (sid === 'the_pale_lantern') {
    const list = [{ kind: 'scenario', id: 'pale_sheet', title: 'Lanterna · horror com perdição salvo concentração' }]
    if (findCodex(g, cards, 77)?.side === 'back') list.push({ kind: 'scenario', id: 'pale_77', title: 'Carta 77 · teste Determinação' })
    if (findCodex(g, cards, 78)?.side === 'back') list.push({ kind: 'scenario', id: 'pale_78', title: 'Carta 78 · teste Observação' })
    if (findCodex(g, cards, 79)) list.push({ kind: 'scenario', id: 'pale_79', title: 'Carta 79 · teste ou perdição' })
    if (findCodex(g, cards, 81)?.side === 'back') list.push({ kind: 'scenario', id: 'pale_81', title: 'Carta 81 · teste Conhecimento' })
    if (findCodex(g, cards, 83)?.side === 'back') list.push({ kind: 'scenario', id: 'pale_83', title: 'Carta 83 · retorno do Homem Exangue' })
    if (findCodex(g, cards, 86)?.side === 'front') list.push({ kind: 'scenario', id: 'pale_86', title: 'Carta 86 · fúria do Homem Exangue' })
    if (findCodex(g, cards, 87)?.side === 'front') list.push({ kind: 'scenario', id: 'pale_87', title: 'Carta 87 · remover perdição da carta' })
    if (findCodex(g, cards, 88)?.side === 'back') list.push({ kind: 'scenario', id: 'pale_88', title: 'Carta 88 · Ajuda de Nodens' })
    return list
  }
  if (sid === 'ithaquas_children') {
    return [{ kind: 'scenario', id: 'ithaqua_sheet', title: 'Ithaqua · perdição em Innsmouth e Kingsport' }]
  }
  if (sid === 'dreams_of_rlyeh') {
    const list = [{ kind: 'scenario', id: 'rlyeh_sheet', title: 'Sonhos · perdição no espaço salvo 1 horror' }]
    if (findCodex(g, cards, 112)?.side === 'front' && g.tokens.some(t => t.rlyehBomb)) list.push({ kind: 'scenario', id: 'rlyeh_112', title: 'Carta 112 · detonação da bomba!' })
    if (findCodex(g, cards, 114)?.side === 'front') list.push({ kind: 'scenario', id: 'rlyeh_114', title: 'Carta 114 · perdição no Ritual' })
    if (findCodex(g, cards, 115)?.side === 'front') list.push({ kind: 'scenario', id: 'rlyeh_115', title: 'Carta 115 · monstro no Templo' })
    return list
  }
  return []
}

export function executeScenarioReckoning(g, creatures, effect = {}, ctx = {}) {
  const { cards = {}, put, shuffle } = ctx
  const id = effect.id || scenarioId(g)
  if (id === 'approach_of_azathoth' || id === 'azathoth') return creatures.reckon(g)
  if (id === 'feast_for_umordhoth' || id === 'banquet') {
    g.track.Perdição++
    return 'Banquete para Umôrdhoth · +1 perdição no cenário'
  }
  if (id === 'veil_of_twilight' || id === 'veil') {
    const scars = openScars(g)
    for (const t of scars) creatures.queue(g, { type: 'doom', spot: t.spot })
    return 'Véu do Crepúsculo · ' + scars.length + ' cicatriz(es)'
  }
  if (id === 'echoes_of_the_deep' || id === 'echoes') {
    let total = 0
    for (let n = 0; n < g.players.length; n++) {
      const i = (g.leader + n) % g.players.length
      const p = g.players[i]
      if (p.defeated) continue
      const count = g.tokens.filter(t => t.type === 'Perdição' && t.spot === p.spot).length
      if (count > 0) {
        creatures.queue(g, { type: 'harm', i, damage: 0, horror: count, source: 'Ecos das Profundezas · Acerto de Contas' })
        total++
      }
    }
    return 'Ecos das Profundezas · ' + total + ' investigador(es) afetado(s)'
  }
  if (id === 'shots_sheet') {
    const k = drawMatchingMonster(g, key => creatures.info(g, { key }).cultist, shuffle)
    if (k && put) {
      const c = put(g, k, 'Mapa', null, null)
      creatures.spawn(g, c)
      return 'Tiros · apareceu ' + cards[k].name
    }
    return 'Tiros · nenhum cultista disponível'
  }
  if (id === 'shots_41_back') {
    const spots = [...new Set(creatures.monsters(g).filter(c => creatures.info(g, c).human && c.spot).map(c => c.spot))]
    for (const spot of spots) creatures.queue(g, { type: 'doom', spot })
    return 'Carta 41 · perdição em ' + spots.length + ' espaço(s) com humanos'
  }
  if (id === 'shots_45') {
    const c45 = findCodex(g, cards, 45)
    if (!c45) return ''
    const gang = c45.side === 'front' ? 'obannion' : 'sheldon'
    const spot = c45.side === 'front' ? 'La Bella Luna' : 'Docas do Rio'
    creatures.queue(g, { type: 'shots45Reckon', gang, spot })
    return 'Carta 45 · aguardando escolha da mesa'
  }
  if (id === 'shots_46') {
    const c46 = findCodex(g, cards, 46)
    if (c46?.side === 'front') c46.side = 'back'
    g.log?.push({ i: g.leader, text: 'Carta 46 virada! Um investigador pode resolver o teste de Influência do verso no Códice.' })
    return 'Carta 46 virada para o verso'
  }
  if (id === 'shots_47') {
    if (g.piles.aliados?.length) {
      const allyKey = g.piles.aliados.shift()
      g.discards.aliados.push(allyKey)
      onVictimDefeated(g, cards)
      return 'Carta 47 · ' + (cards[allyKey]?.name || 'Aliado') + ' derrotado (' + (g.scenarioState?.victims || 0) + '/4 vítimas)'
    }
    return 'Carta 47 · baralho de aliados vazio'
  }
  if (id === 'shots_48') {
    const corben = creatures.monsters(g).find(c => cards[c.key].tts === 23900)
    if (corben) {
      corben.damage = 0
      return 'Carta 48 · Corben Bouchard curou todo o dano'
    }
    const key = findOrDrawGangMonster(g, 23900, 'sheldon', cards, shuffle)
    if (key && put) {
      const c = put(g, key, 'Mapa', null, null)
      creatures.spawn(g, c)
      return 'Carta 48 · Corben Bouchard apareceu'
    }
    return 'Carta 48 · Corben Bouchard indisponível'
  }
  if (id === 'shots_49') {
    const siobhan = creatures.monsters(g).find(c => cards[c.key].tts === 24800)
    if (siobhan) {
      const victims = g.players.flatMap((p, j) => !p.defeated && p.spot === siobhan.spot ? [j] : [])
      if (victims.length === 1) creatures.queue(g, { type: 'harm', i: victims[0], damage: 1, horror: 1, source: 'Siobhan Riley (Carta 49)' })
      else if (victims.length > 1) creatures.queue(g, { type: 'shots49Harm', victims })
      return 'Carta 49 · Siobhan Riley atacou em ' + siobhan.spot
    }
    const key = findOrDrawGangMonster(g, 24800, 'obannion', cards, shuffle)
    if (key && put) {
      const c = put(g, key, 'Mapa', null, null)
      creatures.spawn(g, c)
      return 'Carta 49 · Siobhan Riley apareceu'
    }
    return 'Carta 49 · Siobhan Riley indisponível'
  }
  if (id === 'shots_52') {
    const map = creatures.map(g)
    const humans = creatures.monsters(g).filter(c => creatures.info(g, c).human && c.spot)
    for (const h of humans) {
      creatures.queue(g, { type: 'doom', spot: h.spot })
      const nb = map.spots[h.spot]?.[2]
      for (let j = 0; j < g.players.length; j++) {
        const p = g.players[j]
        if (p.defeated) continue
        const sameArea = p.spot === h.spot || (map.locs[nb] && map.spots[p.spot]?.[2] === nb)
        if (!sameArea) continue
        creatures.queue(g, { type: 'harm', i: j, damage: 0, horror: 1, source: 'Sombra da Morte (Carta 52)' })
        creatures.queue(g, { type: 'allyHarm', i: j, damage: 0, horror: 1, source: 'Sombra da Morte (Carta 52)' })
      }
    }
    return 'Carta 52 · perdição e horror por ' + humans.length + ' monstro(s) humano(s)'
  }
  if (id === 'silence_sheet') {
    g.track.Perdição++
    return 'O Silêncio de Tsathoggua · +1 perdição no cenário (2+ pistas em uma vizinhança)'
  }
  // === Obrigados a Servir ===
  if (id === 'bound_sheet') {
    const spirits = creatures.monsters(g).filter(c => (c.spot && (SPIRIT_TTS.has(cards[c.key].tts) || creatures.info(g, c).spirit)))
    if (spirits.length) {
      for (const s of spirits) creatures.queue(g, { type: 'doom', spot: s.spot })
      return 'Obrigados · perdição em ' + spirits.length + ' espírito(s)'
    }
    const k = drawMatchingMonster(g, key => SPIRIT_TTS.has(cards[key].tts), shuffle)
    if (k && put) { creatures.spawn(g, put(g, k, 'Mapa', null, null)); return 'Obrigados · apareceu ' + cards[k].name }
    return 'Obrigados · nenhum espírito disponível'
  }
  if (id === 'bound_122') {
    const st = (g.scenarioState ??= {})
    st.doom122 = (st.doom122 || 0) + 1
    if (st.doom122 >= 3) creatures.queue(g, { type: 'bound122Reckon' })
    return 'Carta 122 · perdição ' + st.doom122 + '/3 na carta'
  }
  if (id === 'bound_128') {
    const lodgeMons = creatures.monsters(g).filter(c => c.spot && (LODGE_TTS.has(cards[c.key].tts) || creatures.info(g, c).lodge))
    for (const m of lodgeMons) creatures.queue(g, { type: 'doom', spot: m.spot })
    const k = drawMatchingMonster(g, key => LODGE_TTS.has(cards[key].tts), shuffle)
    if (k && put) creatures.spawn(g, put(g, k, 'Mapa', null, null))
    return 'Carta 128 · perdição em ' + lodgeMons.length + ' monstro(s) da Loja'
  }
  if (id === 'bound_129') {
    creatures.queue(g, { type: 'bound129Reckon' })
    return 'Carta 129 · escolha da mesa'
  }
  if (id === 'bound_130') {
    creatures.queue(g, { type: 'bound130Reckon' })
    return 'Carta 130 · descartar 1 monstro ou 1 perdição'
  }
  // === O Lamento dos Mortos ===
  if (id === 'dead_sheet') {
    const inst = creatures.unstable(g)[0]
    const streets = creatures.closestStreets(inst, g)
    if (put && streets.length) spawnBystander(g, streets[0], put)
    if (put && g.piles.monstros.length) {
      const mk = g.piles.monstros.pop()
      const mon = put(g, mk, 'Mapa', null, inst)
      creatures.engage(g, mon)
    }
    return 'Lamento · espectador em ' + (streets[0] || inst) + ' e monstro em ' + inst
  }
  if (id === 'dead_136_back') {
    for (let j = 0; j < g.players.length; j++) {
      if (g.players[j].defeated) continue
      const allies = ctx.kit ? ctx.kit.list(g, j).filter(r => r.type === 'Aliado').length : 0
      if (!allies) continue
      const rollVal = shuffle([1, 2, 3, 4, 5, 6])[0]
      if (rollVal <= allies) creatures.queue(g, { type: 'dead136Reckon', i: j, rollVal })
    }
    return 'Carta 136 · teste de aliados concluído'
  }
  // === A Chave e o Portal ===
  if (id === 'key_sheet') {
    for (let j = 0; j < g.players.length; j++) {
      if (g.players[j].defeated || creatures.engaged(g, j).length) continue
      creatures.queue(g, { type: 'keySheetReckon', i: j })
    }
    return 'Chave e Portal · investigadores não engajados escolhem'
  }
  if (id === 'key_whisper') {
    const card = findCodex(g, cards, 158) || findCodex(g, cards, 159)
    if (!card) return ''
    const owner = card.whisperOwner ?? g.leader
    const doomCnt = card.whisperDoom || 0
    card.whisperDoom = 0
    for (let n = 0; n < doomCnt; n++) creatures.queue(g, { type: 'doom', spot: g.players[owner].spot })
    const inst = creatures.unstable(g)[0]
    const map = creatures.map(g)
    const dist = creatures.routes(inst, () => false, map.adjacent)
    const living = g.players.flatMap((p, j) => !p.defeated ? [{ j, d: dist.get(p.spot)?.length ?? 99 }] : [])
    living.sort((a, b) => a.d - b.d)
    if (living.length) card.whisperOwner = living[0].j
    card.side = card.side === 'front' ? 'back' : 'front'
    return 'Sussurro · ' + doomCnt + ' perdição(ões) movida(s) · transferido para ' + g.players[card.whisperOwner].name
  }
  if (id === 'key_160') {
    const c160 = findCodex(g, cards, 160)
    const tok = g.tokens.find(t => t.wayward)
    if (!c160 || !tok) return ''
    const die = shuffle([1, 2, 3, 4, 5, 6])[0]
    const isFront = c160.side === 'front'
    if (isFront ? die <= 3 : die === 1) {
      creatures.queue(g, { type: 'doom', spot: tok.spot }, { type: 'doom', spot: tok.spot })
    } else if (isFront ? die <= 5 : die <= 4) {
      const map = creatures.map(g), dist = creatures.routes(tok.spot, () => false, map.adjacent)
      const living = g.players.flatMap((p, j) => !p.defeated ? [{ j, d: dist.get(p.spot)?.length ?? 99 }] : []).sort((a, b) => a.d - b.d)
      if (living.length) creatures.queue(g, { type: 'harm', i: living[0].j, damage: 1, horror: 1, source: 'Desgarrado (Carta 160)' })
    } else {
      const map = creatures.map(g), dist = creatures.routes(tok.spot, () => false, map.adjacent)
      const living = g.players.flatMap((p, j) => !p.defeated ? [{ j, d: dist.get(p.spot)?.length ?? 99 }] : []).sort((a, b) => a.d - b.d)
      if (living.length) creatures.queue(g, { type: 'key160Lose', i: living[0].j })
    }
    tok.spot = creatures.unstable(g)[0]
    c160.side = isFront ? 'back' : 'front'
    return 'Carta 160 · dado ' + die + ' · desgarrado movido para ' + tok.spot
  }
  if (id === 'key_155') {
    const c155 = findCodex(g, cards, 155)
    if (!c155 || c155.side !== 'front') return ''
    const pacts = g.table.filter(c => c.owner != null && cards[c.key]?.deck === 'pactos').length
    if (pacts >= 4) {
      c155.side = 'back'
      g.status = 'Vitória'
      g.ending = 'Mestres do Portal · verso da carta 155'
      return 'Vitória · ' + g.ending
    }
    return 'Carta 155 · ' + pacts + '/4 Pactos Obscuros'
  }
  // === Lote 3: Sob Ondas Tenebrosas ===
  if (id === 'tyrants_sheet') {
    const map = creatures.map(g)
    const nbs = [...new Set(creatures.monsters(g).filter(c => creatures.info(g, c).deepOne).map(c => districtOf(c.spot, map)).filter(nb => map.locs[nb]))]
    for (const nb of nbs) creatures.queue(g, { type: 'spreadTerror', nb })
    return 'Tiranos da Ruína · terror em ' + (nbs.length || 0) + ' vizinhança(s) com Abissal'
  }
  if (id === 'tyrants_62') {
    const map = creatures.map(g)
    const nbs = Object.keys(map.locs).filter(nb => parentNb(nb, map) === nb && !g.tokens.some(t => t.tyrantsRoute && districtOf(t.spot, map) === nb))
    for (const nb of nbs) creatures.queue(g, { type: 'doom', spot: map.locs[nb][0] })
    return 'Carta 62 · perdição em ' + nbs.length + ' vizinhança(s) sem rota'
  }
  if (id === 'tyrants_64') {
    const tok = g.tokens.find(t => t.type === 'Perdição')
    if (tok && ctx.remove) ctx.remove(g, tok)
    return tok ? 'Carta 64 · removeu 1 perdição de ' + tok.spot : 'Carta 64 · sem perdição'
  }
  if (id === 'tyrants_66') {
    const c66 = findCodex(g, cards, 66)
    if (c66?.side === 'front' && g.scenarioState?.dagonDefeated) {
      c66.side = 'back'
      spawnEpic(g, 75, 'Recife do Diabo', { put: ctx.put, take: null, cards, creatures })
      return 'Carta 66 · Fúria de Hidra! Mãe Hidra apareceu no Recife do Diabo'
    }
    if (c66?.side === 'back') creatures.queue(g, { type: 'tyrants66Reckon' })
    return 'Carta 66 · Acerto resolvido'
  }
  if (id === 'tyrants_67') {
    const c67 = findCodex(g, cards, 67)
    if (c67?.side === 'front' && g.scenarioState?.hydraDefeated) {
      c67.side = 'back'
      spawnEpic(g, 74, 'Recife do Diabo', { put: ctx.put, take: null, cards, creatures })
      return 'Carta 67 · Ira de Dagon! Pai Dagon apareceu no Recife do Diabo'
    }
    if (c67?.side === 'back') creatures.queue(g, { type: 'tyrants67Reckon' })
    return 'Carta 67 · Acerto resolvido'
  }
  if (id === 'tyrants_72') {
    const dagon = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[74])
    const hydra = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[75])
    if (dagon && hydra) {
      const avg = Math.floor((dagon.damage + hydra.damage) / 2)
      const hi = dagon.damage >= hydra.damage ? dagon : hydra
      const lo = hi === dagon ? hydra : dagon
      while (hi.damage - lo.damage >= 2) { hi.damage--; lo.damage++ }
      return 'Carta 72 · dano equalizado (Dagon ' + dagon.damage + ', Hidra ' + hydra.damage + ')'
    }
    return 'Carta 72 · apenas um ou nenhum épico em jogo'
  }
  if (id === 'tyrants_73') {
    creatures.queue(g, { type: 'tyrants73Reckon' })
    return 'Carta 73 · +1 perdição salvo 1 pista'
  }
  if (id === 'tyrants_art_68') {
    const p = g.players[effect.i]
    if (p) p.focus = []
    return 'Diadema (#68) · concentrações descartadas'
  }
  if (id === 'tyrants_art_69') {
    creatures.queue(g, { type: 'tyrants69Reckon', i: effect.i })
    return 'Ídolo Desgastado (#69) · escolha'
  }
  if (id === 'tyrants_art_70') {
    creatures.queue(g, { type: 'harm', i: effect.i, damage: 1, horror: 1, direct: true, source: 'Manto Desperto (#70)' })
    return 'Manto Desperto (#70) · 1 dano direto e 1 horror direto'
  }
  if (id === 'pale_sheet') {
    for (let j = 0; j < g.players.length; j++) {
      const p = g.players[j]
      if (!p.defeated && g.tokens.some(t => t.type === 'Perdição' && t.spot === p.spot)) {
        creatures.queue(g, { type: 'paleSheetReckon', i: j })
      }
    }
    return 'A Lanterna Fria · Acerto da ficha'
  }
  if (id === 'pale_77' || id === 'pale_78' || id === 'pale_79' || id === 'pale_81') {
    const skill = id === 'pale_77' ? 'Determinação' : id === 'pale_78' ? 'Observação' : id === 'pale_81' ? 'Conhecimento' : (findCodex(g, cards, 79)?.side === 'front' ? 'Determinação' : 'Observação')
    const mod = id === 'pale_79' && findCodex(g, cards, 79)?.side === 'front' ? -1 : 0
    for (let j = 0; j < g.players.length; j++) {
      if (!g.players[j].defeated) creatures.queue(g, { type: 'paleCheckTest', i: j, skill, mod, num: id.slice(5) })
    }
    return 'Carta ' + id.slice(5) + ' · teste de ' + skill
  }
  if (id === 'pale_83') {
    const c83 = findCodex(g, cards, 83)
    if (c83?.side === 'back') {
      spawnEpic(g, 89, creatures.unstable(g)[0], { put: ctx.put, take: null, cards, creatures })
      g.track.Perdição++
      c83.side = 'front'
      return 'Carta 83 · O Homem Exangue retornou no espaço instável · +1 perdição'
    }
    return ''
  }
  if (id === 'pale_86') {
    const boss = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[89])
    if (boss) {
      const map = creatures.map(g), bossNb = districtOf(boss.spot, map)
      for (let j = 0; j < g.players.length; j++) {
        if (!g.players[j].defeated && districtOf(g.players[j].spot, map) === bossNb) {
          creatures.queue(g, { type: 'harm', i: j, damage: 1, horror: 1, source: 'O Homem Exangue (#86)' })
        }
      }
      creatures.queue(g, { type: 'pale86Move', id: boss.id })
    }
    return 'Carta 86 · Acerto do Homem Exangue'
  }
  if (id === 'pale_87') {
    const c87 = findCodex(g, cards, 87)
    g.scenarioState ??= {}
    if ((g.scenarioState.codex87Doom || 0) > 0) g.scenarioState.codex87Doom--
    if ((g.scenarioState.codex87Doom || 0) <= 0 && c87) {
      c87.side = 'front'
      c87.side = 'back'
      g.scenarioState.codex87Focus = Array.from({ length: Math.min(3, g.scenarioState.codex87Clues || 0) }, (_, idx) => ['Força', 'Determinação', 'Conhecimento'][idx])
      g.scenarioState.codex87Clues = 0
      return 'Carta 87 · virou para Farol no Rochedo!'
    }
    return 'Carta 87 · ' + (g.scenarioState.codex87Doom || 0) + ' perdição(ões) restante(s)'
  }
  if (id === 'pale_88') {
    creatures.queue(g, { type: 'pale88Reckon' })
    return 'Carta 88 · Ajuda de Nodens'
  }
  if (id === 'ithaqua_sheet') {
    const map = creatures.map(g)
    const inn = Object.values(map.locs).flat().filter(s => cityOf(s, map) === 'Innsmouth')
    const king = Object.values(map.locs).flat().filter(s => cityOf(s, map) === 'Kingsport')
    if (inn.length) creatures.queue(g, { type: 'doom', spot: inn[0] })
    if (king.length) creatures.queue(g, { type: 'doom', spot: king[0] })
    return 'Filhos de Ithaqua · perdição em Innsmouth e Kingsport'
  }
  if (id === 'rlyeh_sheet') {
    for (let j = 0; j < g.players.length; j++) {
      if (!g.players[j].defeated) creatures.queue(g, { type: 'rlyehSheetReckon', i: j })
    }
    return "Sonhos de R'lyeh · perdição ou horror"
  }
  if (id === 'rlyeh_112') {
    const bomb = g.tokens.find(t => t.rlyehBomb)
    const temple = g.tokens.find(t => t.rlyehTemple)
    if (bomb && temple && bomb.spot === temple.spot) {
      findCodex(g, cards, 112).side = 'back'
      g.status = 'Vitória'
      g.ending = 'O Templo Destruído · verso da carta 112'
      return 'Vitória · ' + g.ending
    }
    return 'Carta 112 · bomba fora do templo'
  }
  if (id === 'rlyeh_114') {
    const ritual = g.tokens.find(t => t.rlyehRitual)
    if (ritual) creatures.queue(g, { type: 'doom', spot: ritual.spot })
    return 'Carta 114 · perdição no Local do Ritual'
  }
  if (id === 'rlyeh_115') {
    const temple = g.tokens.find(t => t.rlyehTemple)
    if (temple && g.piles.monstros.length && ctx.draw) ctx.draw(g, 'monstros', g.leader, 'Mapa', true, { spot: temple.spot })
    return 'Carta 115 · monstro no Templo Cultista'
  }
}

export function onMonsterDefeated(g, i, c, cards, ctx = {}) {
  const tts = cards[c.key].tts
  const sid = scenarioId(g)

  // Banquete: adoradores removidos e colocam marcador na ficha de cenário
  if (cards[c.key].adorador && sid === 'feast_for_umordhoth') {
    g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
    g.log?.push({ i, text: cards[c.key].name + ' derrotado · marcador ' + g.scenarioMarkers + ' na ficha do cenário' })
    return { removeFromPlay: true }
  }

  // O Silêncio de Tsathoggua: monstro com marcador branco Mi-Go
  if (c.whiteMarker && sid === 'silence_of_tsathoggua' && g.players[i]?.spot === c.spot) {
    g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
    g.scenarioState ??= {}
    g.scenarioState.markerPlacedTurn = g.turnId
    let msg = cards[c.key].name + ' (marcador branco) derrotado · marcador ' + g.scenarioMarkers + ' na ficha do cenário'
    if (g.scenarioMarkers >= 2 && !findCodex(g, cards, 57) && ctx.put) {
      addCodex(g, ctx.put, null, cards, 57)
      msg += ' · Carta 57 (Ciência Alienígena) adicionada'
    }
    g.log?.push({ i, text: msg })
  }

  // Tiros na Escuridão: derrota de monstros O'Bannion / Sheldon
  if (sid === 'shots_in_the_dark' && ctx.put && ctx.shuffle) {
    const isOb = isGangMonster(cards[c.key], 'obannion')
    const isSh = isGangMonster(cards[c.key], 'sheldon')
    if (isOb && findCodex(g, cards, 42)) {
      (g.steps ??= []).push({ type: 'shotsGangOffer', i, gang: 'sheldon', killedGang: 'obannion' })
    } else if (isSh && findCodex(g, cards, 43)) {
      (g.steps ??= []).push({ type: 'shotsGangOffer', i, gang: 'obannion', killedGang: 'sheldon' })
    } else if (isOb && findCodex(g, cards, 44)?.side === 'front') {
      g.log?.push({ i, text: advanceShots44(g, 'sheldon', { put: ctx.put, cards, shuffle: ctx.shuffle, map: ctx.creatures?.map(g) }) })
    } else if (isSh && findCodex(g, cards, 44)?.side === 'back') {
      g.log?.push({ i, text: advanceShots44(g, 'obannion', { put: ctx.put, cards, shuffle: ctx.shuffle, map: ctx.creatures?.map(g) }) })
    } else if (findCodex(g, cards, 46)) {
      g.scenarioState ??= {}
      if (isSh) g.scenarioState.gangHorror = (g.scenarioState.gangHorror || 0) + 1
      if (isOb) g.scenarioState.gangDamage = (g.scenarioState.gangDamage || 0) + 1
    }
  }

  if (EPIC_SET.has(tts)) {
    if (tts === EPIC_TTS[19] && findCodex(g, cards, 12)) {
      findCodex(g, cards, 12).side = 'back'
      g.status = 'Vitória'
      g.ending = 'Umôrdhoth Derrotado · verso da carta 12'
    } else if (tts === EPIC_TTS[28] && findCodex(g, cards, 27)) {
      findCodex(g, cards, 27).side = 'back'
      g.status = 'Vitória'
      g.ending = 'Arkham Estigmatizada · verso da carta 27'
    } else if (tts === EPIC_TTS[40] && findCodex(g, cards, 38)) {
      findCodex(g, cards, 38).side = 'back'
      g.status = 'Vitória'
      g.ending = 'Não Está Morto Aquilo Que Pode Eternamente Jazer · verso da carta 38'
    } else if (tts === EPIC_TTS[60] && findCodex(g, cards, 58)) {
      findCodex(g, cards, 58).side = 'back'
      g.status = 'Vitória'
      g.ending = 'Arkham Recuperada · verso da carta 58'
    } else if (tts === EPIC_TTS[146] && findCodex(g, cards, 138)) {
      const top = [c.key, ...g.piles.manchetes.splice(0, 2)]
      if (ctx.shuffle) ctx.shuffle(top)
      g.piles.manchetes.unshift(...top)
      g.log?.push({ i, text: 'O Profeta de Mnar derrotado e embaralhado entre as 2 primeiras manchetes!' })
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[74]) {
      g.scenarioState ??= {}
      g.scenarioState.dagonDefeated = true
      if (findCodex(g, cards, 67)?.side === 'back' || (findCodex(g, cards, 72) && g.scenarioState.hydraDefeated)) {
        const winCard = findCodex(g, cards, 72) || findCodex(g, cards, 65)
        if (winCard) winCard.side = 'back'
        g.status = 'Vitória'
        g.ending = findCodex(g, cards, 72) ? 'Vitória Sangrenta · verso da carta 72' : 'Contra as Profundezas · verso da carta 65'
      }
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[75]) {
      g.scenarioState ??= {}
      g.scenarioState.hydraDefeated = true
      if (findCodex(g, cards, 66)?.side === 'back' || (findCodex(g, cards, 72) && g.scenarioState.dagonDefeated)) {
        const winCard = findCodex(g, cards, 72) || findCodex(g, cards, 65)
        if (winCard) winCard.side = 'back'
        g.status = 'Vitória'
        g.ending = findCodex(g, cards, 72) ? 'Vitória Sangrenta · verso da carta 72' : 'Contra as Profundezas · verso da carta 65'
      }
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[89]) {
      const c83 = findCodex(g, cards, 83)
      if (c83?.side === 'front') c83.side = 'back'
      const c86 = findCodex(g, cards, 86)
      if (c86?.side === 'front') {
        c86.side = 'back'
        g.status = 'Vitória'
        g.ending = 'Muitas Almas Perdidas · verso da carta 86'
      }
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[104] && sid === 'ithaquas_children') {
      const c92 = findCodex(g, cards, 92)
      if (c92) {
        c92.side = 'back'
        if (ctx.put) {
          const spIdx = g.piles.especiais.findIndex(k => cards[k]?.tts === 62308)
          if (spIdx >= 0) ctx.put(g, g.piles.especiais.splice(spIdx, 1)[0], 'Mão', i)
        }
        const opts = [93, 94, 95]
        if (ctx.shuffle) ctx.shuffle(opts)
        for (const n of opts.slice(0, 2)) addCodex(g, ctx.put, null, cards, n)
        backCodex(g, cards, 92)
        g.log?.push({ i, text: 'Wendigo derrotado! Inuksuk recebido e cartas ' + opts.slice(0, 2).join(', ') + ' adicionadas ao códice.' })
      }
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[105] && sid === 'ithaquas_children') {
      const c99 = findCodex(g, cards, 99), c102 = findCodex(g, cards, 102)
      if (c99) { c99.side = 'back'; g.status = 'Vitória'; g.ending = 'Derrotando Ithaqua · verso da carta 99' }
      else if (c102) { c102.side = 'back'; g.status = 'Vitória'; g.ending = 'Único Jeito · verso da carta 102' }
      return { removeFromPlay: true }
    } else if (tts === EPIC_TTS[40] && sid === 'dreams_of_rlyeh' && findCodex(g, cards, 109)) {
      findCodex(g, cards, 109).side = 'back'
      g.status = 'Vitória'
      g.ending = 'Cortando o Mal pela Raiz · verso da carta 109'
      return { removeFromPlay: true }
    }
    return { removeFromPlay: true }
  }
  // Declan Pearce (#78) em A Lanterna Fria
  if (sid === 'the_pale_lantern' && tts === 950400 && findCodex(g, cards, 78)?.side === 'back' && ctx.put) {
    const c79 = addCodex(g, ctx.put, null, cards, 79)
    if (c79) c79.side = 'back'
    addCodex(g, ctx.put, null, cards, 82)
    backCodex(g, cards, 78)
    g.log?.push({ i, text: 'Declan Pearce derrotado · Cartas 79 (verso) e 82 adicionadas!' })
    return { removeFromPlay: true }
  }
  // Filhos de Ithaqua (#93): Servo derrotado em local sem marcador
  if (sid === 'ithaquas_children' && findCodex(g, cards, 93)?.side === 'front' && g.track.Pistas >= 1) {
    const map = ctx.creatures?.map(g)
    const isStreet = map && ['ruas', 'rotas_viagem'].includes(map.spots[c.spot]?.[2])
    const hasMarker = g.tokens.some(t => t.ithaquaColor && t.spot === c.spot)
    const isThrall = cards[c.key]?.thrall || ctx.creatures?.info(g, c)?.thrall
    if (isThrall && !isStreet && !hasMarker) {
      g.track.Pistas--
      g.tokens.push({ id: pieceID(), type: 'Verde', ithaquaColor: 'Verde', faceDown: false, spot: c.spot, angle: 0 })
      g.log?.push({ i, text: 'Carta 93 · gastou 1 pista e colocou marcador verde em ' + c.spot })
    }
  }
  return { removeFromPlay: false }
}

export function onBanquetAdoradorCard(g, i, cardObj, { cards, put, creatures }) {
  if (scenarioId(g) !== 'feast_for_umordhoth') return null
  const info = BANQUET_CLUE_CARDS[cards[cardObj.key].tts]
  if (!info) return null
  g.tokens = g.tokens.filter(t => t.banquetNb !== info.nb)
  const pool = g.scenarioState?.adoradores || []
  const idx = pool.findIndex(k => cards[k].tts === info.monsterTts)
  let spawned = ''
  if (idx >= 0) {
    const k = pool.splice(idx, 1)[0]
    const dest = info.engage ? g.players[i].spot : info.spot
    const m = put(g, k, 'Mapa', null, dest)
    if (info.engage) creatures.setState(m, i)
    else if (g.auto) creatures.engage(g, m)
    spawned = info.name + ' em ' + dest
  }
  g.piles.arquivo.push(cardObj.key)
  const tableIdx = g.table.indexOf(cardObj)
  if (tableIdx >= 0) g.table.splice(tableIdx, 1)
  return 'Carta ' + info.number + ' · ' + (spawned || info.name) + ' · devolvida ao arquivo'
}

export function isSanfordEncounter(g, cardObj, spot, cards) {
  if (scenarioId(g) !== 'veil_of_twilight') return false
  if (!findCodex(g, cards, 27)) return false
  if (!g.table.some(c => c.zone === 'Mapa' && cards[c.key].tts === EPIC_TTS[28])) return false
  const tts = cards[cardObj.key].tts
  const entry = getBook().cards[tts]
  if (!entry) return false
  const section = entry.sections?.find(s => s.label && spot && spot.includes(s.label))
  const text = section ? section.text : entry.sides?.Face?.text || ''
  return /Carl Sanford/i.test(text)
}

export function triggerSanford(g, i, cardObj, { cards, creatures, useCard }) {
  const epic = g.table.find(c => c.zone === 'Mapa' && cards[c.key].tts === EPIC_TTS[28])
  if (!epic) return null
  const p = g.players[i]
  epic.spot = p.spot
  creatures.setState(epic, i)
  creatures.queue(g, {
    type: 'harm',
    i,
    id: epic.id,
    source: 'Serviçal de Yog-Sothoth (Carta 27 · Carl Sanford)',
    damage: 2,
    horror: 2,
  })
  useCard(g, i, { id: cardObj.id, op: 'discard' })
  return 'Carta 27 · Carl Sanford interrompeu o encontro! Serviçal de Yog-Sothoth atacou ' + p.name
}

export function echoesLinkForDistrict(g, nb, cards) {
  if (scenarioId(g) !== 'echoes_of_the_deep') return null
  const attached = g.scenarioState?.attachedLinks || []
  for (const num of attached) {
    const def = ECHOES_LINKS[num]
    if (def?.nb === nb) {
      const card = findCodex(g, cards, num)
      if (card) return { number: num, card, ...def }
    }
  }
  return null
}

export function onEchoesAfterEncounter(g, i, spot, cards, map) {
  if (scenarioId(g) !== 'echoes_of_the_deep' || g.players[i]?.defeated) return null
  const link = echoesLinkForDistrict(g, districtOf(spot, map), cards)
  if (!link) return null
  g.scenarioState ??= {}
  g.scenarioState.echoesLinkWindow = { seat: i, number: link.number, round: g.round, spot }
  return link.number
}

export function onEchoesLinkSuccess(g, num, { put, take, cards }) {
  g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
  if (g.scenarioState?.attachedLinks) {
    g.scenarioState.attachedLinks = g.scenarioState.attachedLinks.filter(n => n !== num)
  }
  backCodex(g, cards, num)
  if (g.scenarioMarkers >= 4 && findCodex(g, cards, 31)) {
    const has38 = !!findCodex(g, cards, 38)
    backCodex(g, cards, 31)
    if (!has38) addCodex(g, put, take, cards, 36)
    return 'Vínculo #' + num + ' cortado (' + g.scenarioMarkers + '/4) · ' + (has38 ? 'Antes Tarde do que Nunca' : 'Carta 36 adicionada · Para as Docas do Rio!')
  }
  return 'Vínculo #' + num + ' cortado (' + g.scenarioMarkers + '/4)'
}

export function chapter(g, m, ctx) {
  const { check, shuffle, id, put, take, cards, creatures, adjacent, spend, begin, map, kit, powers } = ctx
  const find = n => findCodex(g, cards, n)
  const add = n => addCodex(g, put, take, cards, n)
  const back = n => backCodex(g, cards, n)
  const current = () => g.tokens.filter(t => t.chapter === 4)
  const p = g.players[m.player]
  const sid = scenarioId(g)
  const spawn = (n, spot) => {
    const pile = g.piles.monstros, other = [], arrivals = []
    while (pile.length && arrivals.length < n) {
      const k = pile.pop()
      if (/cultista/i.test(cards[k].name)) {
        const c = put(g, k, 'Mapa', null, spot)
        if (g.auto) creatures.engage(g, c)
        arrivals.push(cards[k].name)
      } else other.push(k)
    }
    pile.unshift(...shuffle(other))
    return arrivals
  }

  switch (m.step) {
    // === Azathoth se Aproxima (#3–#9) ===
    case 'markers': {
      check(sid === 'approach_of_azathoth', 'Passo exclusivo de Azathoth.')
      check(find('3') || find('5'), 'É preciso ter a carta 3 ou 5.')
      check(!current().length && !find('6') && !find('7'), 'Marcadores já distribuídos.')
      check(!g.auto || g.track.Pistas >= 3, 'São necessárias três pistas no cenário.')
      const spots = ['Gazeta de Arkham', 'Caverna Negra', 'Praça da Independência', 'Ilha Não Visitada', 'Lanchonete da Velma']
      const colors = shuffle(['Azul', 'Vermelho', 'Branco', 'Branco', 'Branco'])
      spots.forEach((spot, j) => g.tokens.push({ id: id(), type: 'Oculto', secret: colors[j], chapter: 4, spot, angle: 0 }))
      add('4').side = 'back'
      return 'Carta 4 · cinco marcadores distribuídos de face para baixo'
    }
    case 'reveal': {
      const t = current().find(t => t.id === m.id && t.secret)
      check(t, 'Marcador indisponível.')
      if (g.auto) {
        check(find('4') && p.spot === t.spot, 'Vá ao local do marcador para revelá-lo.')
        spend(g, m.player, 'Carta 4')
      }
      t.type = t.secret; delete t.secret
      let result = 'Revelou ' + t.type + ' em ' + t.spot
      if (t.type === 'Azul') {
        g.ritualSpot = t.spot
        if (g.auto) { add('6'); result += ' · Carta 6 · ' + (spawn(2, t.spot).join(', ') || 'nenhum cultista disponível') }
      }
      if (t.type === 'Vermelho') {
        g.epicenter = t.spot
        if (g.auto) {
          const blocked = find('6')?.side !== 'back'
          add('7').side = blocked ? 'front' : 'back'
          if (blocked) {
            const spaces = adjacent[t.spot]
            const affected = g.players.map((_, j) => (m.player + j) % g.players.length)
              .filter(i => g.players[i].spot === t.spot && !g.players[i].defeated)
            for (const i of affected) {
              if (i === m.player && spaces.includes(m.retreat)) {
                creatures.relocate(g, i, m.retreat); result += ' · ' + g.players[i].name + ' recuou para ' + m.retreat
              } else creatures.queue(g, { type: 'pickMove', i, range: 1, spaces, title: 'Barreira da carta 7 · recue um espaço de ' + t.spot })
            }
          }
        }
      }
      if (g.auto && t.type === 'Branco') g.tokens = g.tokens.filter(x => x !== t)
      if (g.auto && find('6') && find('7')) {
        g.tokens = g.tokens.filter(x => x.chapter !== 4 || !x.secret); back('4')
      }
      return result
    }
    case 'cultists': return 'Cultistas em ' + m.spot + ' · ' + (spawn(m.number === 2 ? 2 : 1, m.spot).join(', ') || 'nenhum disponível')
    case 'early': {
      check(find('3') && g.track.Perdição >= 3, 'Confira a carta 3 e o limite de três perdições.')
      const choices = creatures.closestStreets(g.players[g.leader].spot)
      check(!g.auto || choices.includes(m.spot), 'Escolha uma das ruas mais próximas do líder.')
      const a = spawn(1, m.spot); add('5'); back('3')
      return 'Carta 3 · ' + (a[0] || 'nenhum cultista') + ' em ' + m.spot + ' · carta 5 adicionada ao códice'
    }
    case 'ritual': {
      check(find('6')?.side === 'front' && g.track.Pistas >= 5 && p.spot === g.ritualSpot, 'Vá ao ritual com cinco pistas no cenário.')
      if (g.auto) spend(g, m.player, 'Carta 6')
      g.track.Pistas -= 5; find('6').side = 'back'
      if (find('7')) find('7').side = 'back'
      g.tokens = g.tokens.filter(t => !(t.chapter === 4 && t.type === 'Azul'))
      return 'Carta 6 · barreira destruída'
    }
    case 'protect': {
      check(find('7')?.side === 'back' && g.track.Pistas >= 3 && p.spot === g.epicenter, 'Vá ao epicentro com a barreira destruída e três pistas no cenário.')
      if (g.auto) spend(g, m.player, 'Carta 7')
      g.track.Pistas -= 3; add('5').side = 'back'
      if (g.auto) { g.status = 'Vitória'; g.ending = 'Proteção sobre Arkham · verso da carta 5' }
      return 'Proteção sobre Arkham · leia o verso da carta 5'
    }
    case 'future': {
      check(find('5')?.side === 'front' && g.track.Perdição >= 7 && !find('8'), 'Confira a carta 5 e o limite de sete perdições.')
      const red = current().find(t => t.secret === 'Vermelho' || t.type === 'Vermelho')
      g.tokens = g.tokens.filter(t => t.chapter !== 4)
      g.epicenter = red?.spot || 'Estação Ferroviária'
      g.tokens.push({ id: red?.id || id(), type: 'Vermelho', spot: g.epicenter, angle: 0, chapter: 4 })
      for (const n of ['4', '5', '6', '7']) back(n)
      add('8').side = 'back'; add('9').side = 'front'; g.futureClues = 0
      g.bag.push(0, 4); shuffle(g.bag)
      return 'Cartas 8 e 9 · epicentro em ' + g.epicenter + ' · perdição e explosão adicionadas ao Mito'
    }
    case 'enterFuture': {
      check(find('8')?.side === 'back' && find('9') && p.spot === g.epicenter, 'A entrada no Futuro exige a carta 8 e presença no epicentro.')
      if (g.auto) spend(g, m.player, 'Carta 8')
      creatures.relocate(g, m.player, 'O Futuro'); return 'Carta 8 · viajou para O Futuro'
    }
    case 'transfer': {
      check(find('8') && find('9') && p.spot === 'O Futuro' && g.track.Pistas > 0, 'Vá ao Futuro com ao menos uma pista no cenário.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 9' })
      g.track.Pistas--; g.futureClues = (g.futureClues || 0) + 1; return 'Carta 8 · ' + g.futureClues + ' pista(s)'
    }

    // === Banquete para Umôrdhoth (#10–#19) ===
    case 'banquet10': {
      check(sid === 'feast_for_umordhoth' && find('10'), 'Carta 10 indisponível.')
      check(!g.auto || g.track.Pistas >= 3, 'São necessárias três pistas no cenário.')
      return applyBanquet10(g, ctx, true)
    }
    case 'banquet11': {
      check(sid === 'feast_for_umordhoth' && find('11'), 'Carta 11 indisponível.')
      check(!g.auto || g.track.Perdição >= 8 || (g.scenarioMarkers || 0) >= 5, 'Exige 8 perdições ou 5 adoradores derrotados.')
      const msg10 = find('10') ? applyBanquet10(g, ctx, false) : ''
      spawnEpic(g, 19, 'Morro do Carrasco', { put, take, cards, creatures })
      add('18'); back('11')
      return [msg10, 'Carta 11 · Umôrdhoth (#19) apareceu no Morro do Carrasco · carta 18 adicionada'].filter(Boolean).join(' · ')
    }

    // === Véu do Crepúsculo (#20–#28) ===
    case 'veil20': {
      check(sid === 'veil_of_twilight' && find('20'), 'Carta 20 indisponível.')
      check(!g.auto || g.track.Pistas + g.track.Perdição >= 2, 'São necessárias 2 fichas (pistas + perdição) no cenário.')
      const c21 = find('21')
      if (c21) c21.side = 'back'
      const joiners = Array.isArray(m.joiners) ? [...new Set(m.joiners.filter(j => Number.isInteger(j) && g.players[j] && !g.players[j].defeated))] : []
      g.scenarioState ??= {}
      if (joiners.length > 0) {
        for (const j of joiners) {
          if (g.piles.pactos.length && !g.table.some(c => c.owner === j && cards[c.key].deck === 'pactos')) {
            put(g, g.piles.pactos.shift(), 'Mão', j)
          }
        }
        add('24'); add('25')
        g.scenarioState.lodgeAllied = true
        back('20')
        return 'Carta 20 · ' + joiners.length + ' investigador(es) uniram-se à Loja · cartas 24 e 25 adicionadas'
      }
      const lodgePool = g.scenarioState.loja || []
      g.piles.monstros.push(...lodgePool.splice(0))
      shuffle(g.piles.monstros)
      g.bag.push(1, 4); shuffle(g.bag)
      add('22')
      g.scenarioState.lodgeAllied = false
      back('20')
      return 'Carta 20 · inimigos da Loja · monstros da Loja embaralhados · fichas de Monstro e Explosão no Mito · carta 22 adicionada'
    }
    case 'veilHeal': {
      check(sid === 'veil_of_twilight' && find('21')?.side === 'back', 'Cicatrizes ainda não podem ser curadas.')
      const scar = openScars(g).find(t => t.spot === p.spot)
      check(scar, 'Não há cicatriz aberta neste espaço.')
      check(g.track.Pistas >= 2, 'São necessárias duas pistas no cenário.')
      if (g.auto) spend(g, m.player, 'Carta 21')
      g.track.Pistas -= 2
      scar.healed = true
      scar.type = 'Oculto'
      return 'Carta 21 · cicatriz curada em ' + p.spot + ' (' + healedScars(g).length + '/3)'
    }
    case 'veil22Eureka': {
      check(sid === 'veil_of_twilight' && find('22') && healedScars(g).length >= 1, 'Exige carta 22 e ao menos 1 cicatriz curada.')
      const free = freeDistricts(g, map)
      const chosen = Array.isArray(m.spots) ? m.spots.filter(s => s && map.spots[s] && map.locs[map.spots[s][2]]) : []
      const placed = []
      const usedNbs = new Set()
      for (const sp of chosen) {
        const nb = map.spots[sp][2]
        if (free.includes(nb) && !usedNbs.has(nb) && placed.length < 2) {
          g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: sp, angle: 0 })
          usedNbs.add(nb); placed.push(sp)
        }
      }
      if (g.auto && placed.length < Math.min(2, free.length)) {
        for (const nb of free) {
          if (placed.length >= 2) break
          if (usedNbs.has(nb)) continue
          const sp = map.locs[nb][0]
          g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: sp, angle: 0 })
          usedNbs.add(nb); placed.push(sp)
        }
      }
      add('23'); back('22')
      return 'Carta 22 (Eureka!) · cicatrizes em ' + (placed.join(', ') || 'nenhuma vizinhança livre') + ' · carta 23 adicionada'
    }
    case 'veil24Choice': {
      check(sid === 'veil_of_twilight' && find('24') && healedScars(g).length >= 1, 'Exige carta 24 e ao menos 1 cicatriz curada.')
      check(['stay', 'betray'].includes(m.choice), 'Escolha permanecer ou trair a Loja.')
      if (m.choice === 'stay') {
        const free = freeDistricts(g, map)
        const chosen = Array.isArray(m.spots) ? m.spots.filter(s => s && map.spots[s] && map.locs[map.spots[s][2]]) : []
        const placed = []
        const usedNbs = new Set()
        for (const sp of chosen) {
          const nb = map.spots[sp][2]
          if (free.includes(nb) && !usedNbs.has(nb) && placed.length < 2) {
            g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: sp, angle: 0 })
            usedNbs.add(nb); placed.push(sp)
          }
        }
        if (g.auto && placed.length < Math.min(2, free.length)) {
          for (const nb of free) {
            if (placed.length >= 2) break
            if (usedNbs.has(nb)) continue
            const sp = map.locs[nb][0]
            g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: sp, angle: 0 })
            usedNbs.add(nb); placed.push(sp)
          }
        }
        add('26'); back('24')
        return 'Carta 24 · permaneceu na Loja · cicatrizes em ' + (placed.join(', ') || 'nenhuma vizinhança livre') + ' · carta 26 adicionada'
      }
      return resolveVeil26Back(g, ctx, 24)
    }
    case 'veilProbe': {
      check(sid === 'veil_of_twilight' && find('25'), 'Carta 25 indisponível.')
      const nb = map.spots[p.spot]?.[2]
      check(g.tokens.some(t => t.type === 'Anomalia' && t.spot === nb), 'Esteja em uma vizinhança com anomalia.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 25' })
      return 'Carta 25 · Sondando o Vazio'
    }
    case 'veilTrigger26': {
      check(sid === 'veil_of_twilight', 'Passo exclusivo de Véu do Crepúsculo.')
      const active = [22, 23, 24, 26].find(n => find(n))
      check(active, 'Nenhuma etapa compatível com o verso da carta 26.')
      const limit = { 22: 6, 23: 8, 24: 6, 26: 9 }[active]
      check(!g.auto || g.track.Perdição >= limit, 'São necessárias ' + limit + ' perdições no cenário.')
      let extra = ''
      if (active === 22 || active === 24) {
        const free = freeDistricts(g, map)
        if (free.length) {
          const sp = m.spot && map.spots[m.spot] && free.includes(map.spots[m.spot][2]) ? m.spot : map.locs[free[0]][0]
          g.tokens.push({ id: id(), type: 'Branco', scar: true, healed: false, spot: sp, angle: 0 })
          extra = 'Cicatriz em ' + sp + ' · '
        }
      }
      return extra + resolveVeil26Back(g, ctx, active)
    }

    // === Ecos das Profundezas (#29–#40) ===
    case 'echoes29': {
      check(sid === 'echoes_of_the_deep' && find('29'), 'Carta 29 indisponível.')
      check(!g.auto || g.track.Pistas >= 3, 'São necessárias três pistas no cenário.')
      g.scenarioState ??= {}
      g.scenarioState.setAsideLinks = [32, 33, 34, 35]
      g.scenarioState.attachedLinks = []
      add('31'); back('29')
      return 'Carta 29 · carta 31 adicionada · vínculos #32–#35 postos de lado'
    }
    case 'echoes30': {
      check(sid === 'echoes_of_the_deep' && find('30'), 'Carta 30 indisponível.')
      check(!g.auto || g.track.Perdição >= 4, 'São necessárias quatro perdições no cenário.')
      spawnEpic(g, 39, 'Ilha Não Visitada', { put, take, cards, creatures })
      add('37'); back('30')
      return "Carta 30 · Serviçal de R'lyeh (#39) na Ilha Não Visitada · carta 37 adicionada"
    }
    case 'echoes31Attach': {
      check(sid === 'echoes_of_the_deep' && find('31'), 'Carta 31 indisponível.')
      check(p.spot === 'Observatório', 'Vá ao Observatório para anexar um vínculo.')
      check(g.track.Pistas >= 2, 'São necessárias duas pistas no cenário.')
      const pool = g.scenarioState?.setAsideLinks || []
      check(pool.length > 0, 'Todos os vínculos já foram revelados.')
      if (g.auto) spend(g, m.player, 'Carta 31')
      g.track.Pistas -= 2
      shuffle(pool)
      const num = pool.pop()
      g.scenarioState.attachedLinks ??= []
      g.scenarioState.attachedLinks.push(num)
      const linkCard = add(num)
      linkCard.attachedDistrict = ECHOES_LINKS[num].nb
      return 'Carta 31 · vínculo #' + num + ' anexado a ' + linkCard.attachedDistrict
    }
    case 'echoesLinkTest': {
      check(sid === 'echoes_of_the_deep', 'Passo exclusivo de Ecos das Profundezas.')
      const num = Number(m.number)
      const def = ECHOES_LINKS[num]
      check(def && g.scenarioState?.attachedLinks?.includes(num) && find(num), 'Vínculo indisponível.')
      check(districtOf(p.spot, map) === def.nb, 'Esteja na vizinhança do vínculo para testá-lo.')
      const win = g.scenarioState?.echoesLinkWindow
      check(!g.auto || (win && win.seat === m.player && win.number === num && win.round === g.round), 'Corte o vínculo somente após resolver um encontro nesta vizinhança.')
      const loot = Math.max(0, Math.min(p.stats.Espólios, Number.isInteger(m.loot) ? m.loot : 0))
      if (!g.preview && g.scenarioState?.echoesLinkWindow) delete g.scenarioState.echoesLinkWindow
      if (g.auto) {
        if (loot) {
          if (powers?.spendLoot) powers.spendLoot(g, m.player, loot)
          else p.stats.Espólios -= loot
        }
        return begin(g, m.player, { ...m, noAction: true, name: 'Carta ' + num, loot, skill: def.skill, mod: def.mod + loot + (m.mod || 0) })
      }
      return onEchoesLinkSuccess(g, num, { put, take, cards })
    }
    case 'echoes36Close': {
      check(sid === 'echoes_of_the_deep' && find('36'), 'Carta 36 indisponível.')
      check(p.spot === 'Docas do Rio', 'Vá às Docas do Rio para fechar o portal.')
      const loot = Math.max(0, Math.min(p.stats.Espólios, Number.isInteger(m.loot) ? m.loot : 0))
      if (g.auto) {
        if (loot) {
          if (powers?.spendLoot) powers.spendLoot(g, m.player, loot)
          else p.stats.Espólios -= loot
        }
        return begin(g, m.player, { ...m, name: 'Carta 36', loot, skill: 'Conhecimento', mod: -2 + loot + (m.mod || 0) })
      }
      find('36').side = 'back'; g.status = 'Vitória'; g.ending = 'Dentro da Fenda · verso da carta 36'
      return g.ending
    }
    case 'echoes37': {
      check(sid === 'echoes_of_the_deep' && find('37'), 'Carta 37 indisponível.')
      check(!g.auto || g.track.Perdição >= 9, 'São necessárias nove perdições no cenário.')
      back('36')
      spawnEpic(g, 40, 'Docas do Rio', { put, take, cards, creatures })
      add('38'); back('37')
      return 'Carta 37 · Cthulhu (#40) emergiu nas Docas do Rio · carta 38 adicionada'
    }

    // === Tiros na Escuridão (#41–#52) ===
    case 'shots41Flip': {
      const c41 = find('41')
      check(sid === 'shots_in_the_dark' && c41?.side === 'front', 'Carta 41 indisponível.')
      check(!g.auto || shotsTokenTotal(g) >= 3, 'São necessárias 3 fichas ou mais na ficha do cenário.')
      const doomCount = g.track.Perdição || 0
      if (doomCount > 0) {
        for (let n = 0; n < g.players.length; n++) {
          const j = (g.leader + n) % g.players.length
          if (!g.players[j].defeated) creatures.queue(g, { type: 'shots41Harm', i: j, count: doomCount })
        }
      }
      add('51')
      c41.side = 'back'
      return 'Carta 41 virada · ' + doomCount + ' dano/horror distribuído por investigador · Carta 51 adicionada'
    }
    case 'shots41Back': {
      const c41 = find('41')
      check(sid === 'shots_in_the_dark' && c41?.side === 'back', 'Verso da carta 41 indisponível.')
      check(!g.auto || g.track.Perdição >= 6, 'São necessárias 6 perdições no cenário.')
      add('52')
      g.bag.push(4); shuffle(g.bag)
      back('41')
      return 'Carta 52 (Sombra da Morte) adicionada · ficha de Explosão no Mito · Carta 41 arquivada'
    }
    case 'shots44Action': {
      const c44 = find('44')
      check(sid === 'shots_in_the_dark' && c44, 'Carta 44 indisponível.')
      const gang = c44.side === 'front' ? 'sheldon' : 'obannion'
      const rival = gang === 'sheldon' ? 'obannion' : 'sheldon'
      const requiredSpot = gang === 'sheldon' ? 'Docas do Rio' : 'La Bella Luna'
      check(p.spot === requiredSpot, 'Vá para ' + requiredSpot + ' para executar esta ação.')
      if (g.auto) {
        return begin(g, m.player, { ...m, name: 'Carta 44', skill: 'Influência', mod: m.mod || 0, gang, rival, id: m.targetMonsterId || null })
      }
      return 'Carta 44 · ação ' + gang
    }
    case 'shots45DoubleCross': {
      const c45 = find('45')
      check(sid === 'shots_in_the_dark' && c45, 'Carta 45 indisponível.')
      const requiredSpot = c45.side === 'front' ? 'La Bella Luna' : 'Docas do Rio'
      check(p.spot === requiredSpot, 'Vá para ' + requiredSpot + ' para negociar com a outra gangue.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 45', skill: 'Influência', mod: -1 + (m.mod || 0) })
      add('46').side = 'front'
      for (const gang of ['obannion', 'sheldon']) {
        const pool = g.scenarioState?.[gang] || []
        if (pool.length) g.piles.monstros.push(...pool.splice(0))
      }
      shuffle(g.piles.monstros)
      back('44'); back('45')
      return 'Carta 46 (Ponto de Vista) adicionada · monstros separados embaralhados'
    }
    case 'shots46Pacify': {
      const c46 = find('46')
      check(sid === 'shots_in_the_dark' && c46?.side === 'front', 'Carta 46 frente indisponível.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 46', skill: 'Influência', mod: m.mod || 0 })
      return 'Carta 46 · pacificação'
    }
    case 'shots46BackTest': {
      const c46 = find('46')
      check(sid === 'shots_in_the_dark' && c46?.side === 'back', 'Carta 46 verso indisponível.')
      check(!g.test, 'Resolva o teste atual primeiro.')
      g.test = { i: m.player, name: 'Carta 46 · Verso', spot: p.spot }
      powers.roll(g, m.player, 'Influência', m.mod || 0, 'Carta 46 · Verso')
      return 'Carta 46 · Verso · teste de Influência'
    }
    case 'shots51Flip': {
      const c51 = find('51')
      check(sid === 'shots_in_the_dark' && c51?.side === 'front', 'Carta 51 frente indisponível.')
      check(!g.auto || g.track.Pistas >= 4, 'São necessárias 4 pistas no cenário.')
      c51.side = 'back'
      g.bag.push(6); shuffle(g.bag)
      return 'Carta 51 virada (Um Novo Poder) · ficha em branco no Mito'
    }
    case 'shots51Back': {
      const c51 = find('51')
      check(sid === 'shots_in_the_dark' && c51?.side === 'back', 'Verso da carta 51 indisponível.')
      check(!g.auto || g.track.Pistas >= 6, 'São necessárias 6 pistas no cenário.')
      add('50')
      back('51')
      return 'Carta 50 (Quebrando Elos) adicionada · Carta 51 arquivada'
    }
    case 'shots50Break': {
      check(sid === 'shots_in_the_dark' && find('50')?.side === 'front', 'Carta 50 indisponível.')
      const gang = p.spot === 'La Bella Luna' ? 'obannion' : p.spot === 'Docas do Rio' ? 'sheldon' : null
      check(gang, "Vá para a Fortaleza O'Bannion (La Bella Luna) ou Sheldon (Docas do Rio).")
      const stance = gangStances(g, cards)[gang]
      const bonusDice = stance === 'amigavel' ? 2 : (stance === 'cautelosa' || hasGangAffiliation(g, m.player, gang, kit, cards) ? 1 : 0)
      if (g.auto) {
        return begin(g, m.player, { ...m, name: 'Carta 50', skill: 'Determinação', mod: -1 + bonusDice + (m.mod || 0), gang })
      }
      g.scenarioState ??= {}
      g.scenarioState.strongholdClues ??= { obannion: 0, sheldon: 0 }
      g.scenarioState.strongholdClues[gang]++
      return 'Carta 50 · pista em ' + gang
    }

    // === O Silêncio de Tsathoggua (#53–#60) ===
    case 'silence53Flip': {
      const c53 = find('53')
      check(sid === 'silence_of_tsathoggua' && c53?.side === 'front', 'Carta 53 frente indisponível.')
      check(!g.auto || g.track.Perdição >= 2, 'São necessárias 2 perdições no cenário.')
      c53.side = 'back'
      const k = drawMatchingMonster(g, key => ABERRATION_TTS.has(cards[key].tts), shuffle)
      let spawned = ''
      if (k) {
        const mon = put(g, k, 'Mapa', null, 'Caverna Negra')
        mon.whiteMarker = true
        if (g.auto) creatures.engage(g, mon)
        spawned = cards[k].name + ' (marcador branco) na Caverna Negra'
      }
      return 'Carta 53 virada (A Boca Abre) · ' + (spawned || 'nenhuma aberração disponível')
    }
    case 'silence53Spawn59': {
      check(sid === 'silence_of_tsathoggua' && find('53')?.side === 'back' && !find('59') && !find('58'), 'Carta 59 indisponível agora.')
      check(!g.auto || g.track.Perdição >= 5, 'São necessárias 5 perdições no cenário.')
      add('59')
      g.scenarioState ??= {}
      g.scenarioState.removedTiles ??= []
      if (!g.scenarioState.removedTiles.includes('bridge_2')) g.scenarioState.removedTiles.push('bridge_2')
      const bridgeSpot = 'Rua com Ponte 2'
      const escapeSpaces = ['Observatório', 'Biblioteca Orne', 'Clube do Tique-Taque'].filter(s => map.adjacent[s] && s !== bridgeSpot)
      g.tokens = g.tokens.filter(t => t.spot !== bridgeSpot)
      for (let j = 0; j < g.players.length; j++) {
        const q = g.players[j]
        if (!q.defeated && q.spot === bridgeSpot) {
          creatures.queue(g, { type: 'harm', i: j, damage: 2, horror: 0, source: 'A Primeira Mordida (#59)' })
          if (escapeSpaces.length) {
            creatures.queue(g, { type: 'pickMove', i: j, spaces: escapeSpaces, title: 'Ponte Erwin destruída · mova para um espaço adjacente' })
          }
        }
      }
      const bridgeMonsters = creatures.monsters(g).filter(c => c.spot === bridgeSpot)
      for (const mon of bridgeMonsters) {
        const info = creatures.info(g, mon)
        mon.damage += 2
        if (mon.damage >= info.hp) {
          g.table.splice(g.table.indexOf(mon), 1)
          if (!cards[mon.key].epic && !cards[mon.key].reserve) g.piles.monstros.unshift(mon.key)
        } else if (escapeSpaces.length) {
          mon.spot = escapeSpaces[0]
          creatures.setState(mon, null, !!mon.exhausted)
        }
      }
      swapMythToken(g, 6, 4, shuffle)
      return 'Carta 59 (A Primeira Mordida) · Ponte Erwin removida · ficha branca trocada por Explosão'
    }
    case 'silence54Flip': {
      const c54 = find('54')
      check(sid === 'silence_of_tsathoggua' && c54?.side === 'front', 'Carta 54 frente indisponível.')
      check(!g.auto || g.track.Pistas >= 2, 'São necessárias 2 pistas no cenário.')
      c54.side = 'back'
      const spots = ['Caverna Negra', 'Prédio de Ciências', 'Ilha Não Visitada']
      const colors = shuffle(['Verde', 'Azul', 'Vermelho'])
      spots.forEach((spot, j) => {
        g.tokens.push({ id: id(), type: 'Oculto', secret: colors[j], chapter: 54, spot, angle: 0 })
      })
      g.scenarioState ??= {}
      g.scenarioState.revealed54 = []
      return 'Carta 54 virada (Encontrando a Fonte) · 3 marcadores ocultos posicionados'
    }
    case 'silence54Reveal': {
      const c54 = find('54')
      check(sid === 'silence_of_tsathoggua' && c54?.side === 'back', 'Carta 54 verso indisponível.')
      const tok = g.tokens.find(t => t.chapter === 54 && t.secret && t.id === m.id)
        || g.tokens.find(t => t.chapter === 54 && t.secret && t.spot === p.spot)
      check(tok, 'Marcador oculto indisponível neste local.')
      if (g.auto) {
        check(p.spot === tok.spot, 'Vá ao local do marcador para revelá-lo.')
        spend(g, m.player, 'Carta 54')
      }
      const color = tok.secret
      delete tok.secret
      g.scenarioState ??= {}
      g.scenarioState.revealed54 ??= []
      if (!g.scenarioState.revealed54.includes(color)) g.scenarioState.revealed54.push(color)
      let msg = 'Carta 54 · revelou ' + color + ' em ' + tok.spot
      if (color === 'Vermelho') {
        g.tokens = g.tokens.filter(t => t !== tok)
        msg += ' · descartado'
      } else if (color === 'Verde') {
        tok.type = 'Verde'; tok.spot = 'zona_norte'; tok.deviceNb = 'zona_norte'
        add('55')
        msg += ' · movido para Zona Norte · Carta 55 adicionada'
      } else if (color === 'Azul') {
        tok.type = 'Azul'; tok.spot = 'cidade_alta'; tok.deviceNb = 'cidade_alta'
        add('56')
        msg += ' · movido para Cidade Alta · Carta 56 adicionada'
      }
      if (g.scenarioState.revealed54.includes('Verde') && g.scenarioState.revealed54.includes('Azul')) {
        g.tokens = g.tokens.filter(t => !(t.chapter === 54 && t.secret))
        back('54')
        msg += ' · Carta 54 arquivada'
      }
      return msg
    }
    case 'silenceDeviceTest': {
      check(sid === 'silence_of_tsathoggua', 'Passo exclusivo de O Silêncio de Tsathoggua.')
      const num = Number(m.number)
      check([55, 56].includes(num) && find(num)?.side === 'front', 'Carta de dispositivo indisponível.')
      const expectedNb = num === 55 ? 'zona_norte' : 'cidade_alta'
      check(map.spots[p.spot]?.[2] === expectedNb, 'Esteja na vizinhança do dispositivo para testá-lo.')
      check(g.track.Pistas >= 2, 'São necessárias 2 pistas no cenário.')
      check(!g.test, 'Resolva o teste atual primeiro.')
      const skill = num === 55 ? 'Observação' : 'Determinação'
      g.test = { i: m.player, name: 'Carta ' + num, spot: p.spot }
      powers.roll(g, m.player, skill, m.mod || 0, 'Carta ' + num)
      return 'Carta ' + num + ' · teste de ' + skill
    }
    case 'silence57Test': {
      check(sid === 'silence_of_tsathoggua' && find('57')?.side === 'front', 'Carta 57 indisponível.')
      check(p.spot === 'Prédio de Ciências', 'Vá ao Prédio de Ciências para operar o dispositivo.')
      const clues = Number(m.clues)
      check(Number.isInteger(clues) && clues >= 1 && clues <= g.track.Pistas, 'Escolha de 1 até ' + g.track.Pistas + ' pista(s) do cenário.')
      if (g.auto) {
        g.track.Pistas -= clues
        return begin(g, m.player, { ...m, name: 'Carta 57', skill: 'Livre', mod: clues, clues })
      }
      g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
      return 'Carta 57 · marcador ' + g.scenarioMarkers + '/5'
    }
    case 'silence59Flip': {
      const c59 = find('59')
      check(sid === 'silence_of_tsathoggua' && c59?.side === 'front', 'Carta 59 frente indisponível.')
      check(!g.auto || g.track.Perdição >= 9, 'São necessárias 9 perdições no cenário.')
      const tsath = spawnEpic(g, 60, 'Botica de Curiosidades', { put, take, cards, creatures })
      tsath.damage = 2 * (g.scenarioMarkers || 0)
      const k = drawMatchingMonster(g, key => FORMLESS_TTS.has(cards[key].tts), shuffle)
      let spawnMsg = ''
      if (k) {
        const mon = put(g, k, 'Mapa', null, 'Morro do Carrasco')
        mon.whiteMarker = true
        if (g.auto) creatures.engage(g, mon)
        spawnMsg = ' · ' + cards[k].name + ' (marcador branco) no Morro do Carrasco'
      }
      swapMythToken(g, 6, 0, shuffle)
      g.track.Perdição = 0
      add('58'); back('59')
      return 'Carta 59 virada · Tsathoggua (#60) na Botica de Curiosidades (' + tsath.damage + ' dano inicial)' + spawnMsg + ' · Carta 58 adicionada'
    }

    // === Obrigados a Servir (#121–#134) ===
    case 'bound121Clue': {
      check(sid === 'bound_to_serve' && find('121')?.side === 'front', 'Carta 121 frente indisponível.')
      onBoundClueIntercept(g, cards, { put, shuffle })
      return 'Carta 121 · pista desviada (' + (g.scenarioState?.clues121 || 0) + '/2)'
    }
    case 'bound121Spawn124': {
      const c121 = find('121')
      check(sid === 'bound_to_serve' && c121 && !find('124'), 'Carta 124 indisponível.')
      check(!g.auto || g.track.Perdição >= 3, 'São necessárias 3 perdições no cenário.')
      add('124').side = 'front'
      for (const spot of ['Rua Residencial 1', 'Rua Residencial 2', 'Rua Residencial 3', 'Rua Arborizada 2']) {
        if (map.adjacent[spot] && !g.tokens.some(t => t.boundSpirit && t.spot === spot)) {
          g.tokens.push({ id: id(), type: 'Branco', boundSpirit: true, spot, angle: 0 })
        }
      }
      if (c121.side === 'back') back('121')
      return 'Carta 124 (Pavor Crescente) adicionada · espíritos nas ruas de Monte French'
    }
    case 'bound122Present': {
      check(sid === 'bound_to_serve' && find('122')?.side === 'front', 'Carta 122 indisponível.')
      check(p.spot === 'Loja do Crepúsculo Prateado', 'Vá à Loja do Crepúsculo Prateado.')
      if (g.auto) spend(g, m.player, 'Carta 122')
      return resolveBound122Appeal(g, { put, cards, shuffle, creatures, event: ctx.event, draw: ctx.draw })
    }
    case 'bound123Deal': {
      check(sid === 'bound_to_serve' && find('123')?.side === 'front', 'Carta 123 frente indisponível.')
      check(p.spot === 'A Casa da Bruxa', 'Vá para A Casa da Bruxa.')
      check(g.track.Pistas >= 1, 'É necessária 1 pista no cenário.')
      const color = m.color
      check(['Azul', 'Vermelho', 'Verde'].includes(color), 'Escolha uma cor de marcador.')
      const tok = g.tokens.find(t => t.boundDeal && t.type === color)
      check(tok, 'Marcador ' + color + ' indisponível.')
      if (color === 'Vermelho' && g.auto) {
        const talents = kit.list(g, m.player).filter(r => r.type === 'Talento' && r.tts !== 993200)
        const spells = kit.list(g, m.player).filter(r => r.type === 'Feitiço' && r.tts !== 993200)
        check(talents.length >= 1 || spells.length >= 2, 'Precisa de 1 talento ou 2 feitiços.')
        const ambiguous = talents.length > 1 || (talents.length === 1 && spells.length >= 2) || (talents.length === 0 && spells.length > 2)
        if (ambiguous && !m.costKind) {
          spend(g, m.player, 'Carta 123')
          g.track.Pistas--
          creatures.queue(g, { type: 'bound123Discard', i: m.player, color, tokId: tok.id, picked: [], paid: 0 })
          return 'Carta 123 · escolha 1 talento ou 2 feitiços para descartar'
        }
        spend(g, m.player, 'Carta 123')
        g.track.Pistas--
        if (m.costKind === 'spells' && spells.length >= 2) {
          kit.discard(g, m.player, spells[0]); kit.discard(g, m.player, spells[1])
        } else if (talents.length >= 1) {
          kit.discard(g, m.player, talents[0])
        } else {
          kit.discard(g, m.player, spells[0]); kit.discard(g, m.player, spells[1])
        }
      } else if (color === 'Verde' && g.auto) {
        const items = kit.list(g, m.player).filter(r => r.type === 'Item' && r.tts !== 993200 && (r.price || 0) >= 0)
        const total = items.reduce((sum, it) => sum + (it.price || 0), 0)
        check(total >= 5, 'Precisa de itens totalizando $5 ou mais.')
        if (total > 5) {
          spend(g, m.player, 'Carta 123')
          g.track.Pistas--
          creatures.queue(g, { type: 'bound123Discard', i: m.player, color, tokId: tok.id, picked: [], paid: 0 })
          return 'Carta 123 · escolha itens somando $5 ou mais para descartar'
        }
        spend(g, m.player, 'Carta 123')
        g.track.Pistas--
        for (const it of items) kit.discard(g, m.player, it)
      } else {
        if (g.auto) spend(g, m.player, 'Carta 123')
        g.track.Pistas--
        if (color === 'Azul') {
          creatures.queue(g, { type: 'harm', i: m.player, damage: 4, horror: 4, source: 'Um Novo Acordo (Carta 123)' })
        }
      }
      g.tokens = g.tokens.filter(t => t !== tok)
      g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
      if (g.scenarioMarkers >= 3) {
        const winCard = find('128') || find('129')
        if (winCard) {
          winCard.side = 'back'
          g.status = 'Vitória'
          g.ending = 'Dívida Quita · verso da carta ' + cards[winCard.key].name
          return 'Vitória · ' + g.ending
        }
      }
      return 'Carta 123 · marcador ' + color + ' movido (' + g.scenarioMarkers + '/3)'
    }
    case 'bound123Seal': {
      check(sid === 'bound_to_serve' && find('123')?.side === 'back', 'Carta 123 verso indisponível.')
      const tok = g.tokens.find(t => t.chapter === 130 && t.secret && (t.id === m.id || t.spot === p.spot))
      check(tok, 'Selo oculto indisponível neste local.')
      check(p.spot === tok.spot, 'Vá ao local do selo.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 123', skill: 'Conhecimento', mod: m.mod || 0, sealId: tok.id })
      const color = tok.secret; delete tok.secret; tok.type = color
      g.scenarioState.seals123 ??= []
      if (!g.scenarioState.seals123.includes(color)) g.scenarioState.seals123.push(color)
      g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
      return 'Selo ' + color + ' revelado'
    }
    case 'bound124Clear': {
      check(sid === 'bound_to_serve' && find('124')?.side === 'front', 'Carta 124 frente indisponível.')
      const tok = g.tokens.find(t => t.boundSpirit && t.spot === p.spot)
      check(tok, 'Não há marcador branco neste espaço.')
      g.tokens = g.tokens.filter(t => t !== tok)
      g.test = { i: m.player, name: 'Carta 124', spot: p.spot }
      powers.roll(g, m.player, 'Determinação', m.mod || 0, 'Carta 124')
      return 'Carta 124 · teste de Determinação contra espírito'
    }
    case 'bound124Flip': {
      const c124 = find('124')
      check(sid === 'bound_to_serve' && c124?.side === 'front', 'Carta 124 frente indisponível.')
      check(!g.auto || g.track.Perdição >= 6, 'São necessárias 6 perdições no cenário.')
      c124.side = 'back'
      const spirits = g.tokens.filter(t => t.boundSpirit)
      for (const tok of spirits) creatures.queue(g, { type: 'bound124Spirit', spot: tok.spot })
      g.tokens = g.tokens.filter(t => !t.boundSpirit)
      return 'Carta 124 virada (Ameaça da Morte) · ' + spirits.length + ' espírito(s) processado(s)'
    }
    case 'bound124Spawn125': {
      check(sid === 'bound_to_serve' && find('124')?.side === 'back', 'Carta 124 verso indisponível.')
      check(!g.auto || g.track.Perdição >= 9, 'São necessárias 9 perdições no cenário.')
      add('125').side = 'front'
      back('124')
      if (find('121')) {
        g.track.Perdição += 2
        const pool = g.scenarioState?.loja || []
        if (pool.length) { g.piles.monstros.push(...pool.splice(0)); shuffle(g.piles.monstros) }
      }
      if (find('122')) {
        g.track.Pistas = Math.floor(g.track.Pistas / 2)
        resolveBound122Appeal(g, { put, cards, shuffle, creatures, event: ctx.event, draw: ctx.draw })
      }
      const c127 = add('127')
      c127.side = find('130') ? 'front' : 'back'
      g.bag.push(...g.drawn.splice(0), 7, 7, 7, 7, 7)
      shuffle(g.bag)
      back('121'); back('122'); back('123')
      const c126 = add('126')
      c126.side = 'front'
      g.scenarioState.clues126 = g.scenarioMarkers || 0
      g.scenarioMarkers = 0
      return 'Carta 125 (Nyogtha Desperta!) e 126/127 adicionadas · 5 fichas brancas no Mito'
    }
    case 'bound126Bind': {
      check(sid === 'bound_to_serve' && find('126')?.side === 'front', 'Carta 126 indisponível.')
      check(p.spot === 'A Casa da Bruxa', 'Vá para A Casa da Bruxa.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 126', skill: 'Conhecimento', mod: -1 + (m.mod || 0) })
      g.scenarioState.clues126 = (g.scenarioState.clues126 || 0) + 1
      return 'Carta 126 · ' + g.scenarioState.clues126 + '/5 pistas'
    }
    case 'bound127Extra': {
      check(sid === 'bound_to_serve' && find('127')?.side === 'front', 'Carta 127 frente indisponível.')
      const st = (g.scenarioState ??= {})
      st.whiteTokens127 ??= {}
      check((st.whiteTokens127[m.player] || 0) >= 1, 'Sem marcador branco na sua área.')
      check(st.whiteUsedRound !== g.round + ':' + m.player, 'Já usou um marcador branco nesta rodada.')
      st.whiteTokens127[m.player]--
      st.whiteUsedRound = g.round + ':' + m.player
      p.limit = (p.limit ?? 2) + 1
      return 'Carta 127 · marcador branco gasto · +1 ação extra'
    }

    // === O Lamento dos Mortos (#135–#149) ===
    case 'dead136Rescue': {
      check(sid === 'dead_cry_out' && find('136'), 'Carta 136 indisponível.')
      const b = g.table.find(c => c.zone === 'Mapa' && c.bystander && c.spot === p.spot)
      check(b, 'Não há espectador neste espaço.')
      if (g.auto) spend(g, m.player, 'Carta 136')
      delete b.bystander; b.zone = 'Mão'; b.owner = m.player; b.spot = null; b.side = 'front'
      powers.received(g, b)
      const c136 = find('136')
      let msg = 'Espectador resgatado · ' + cards[b.key].name
      if (c136.side === 'front') { g.track.Pistas++; msg += ' · +1 pista no cenário' }
      if (c136.side === 'front' && !g.table.some(c => c.zone === 'Mapa' && c.bystander)) {
        add('139'); c136.side = 'back'
        msg += ' · Carta 139 adicionada'
      }
      return msg
    }
    case 'dead137Flip': {
      const c137 = find('137')
      check(sid === 'dead_cry_out' && c137?.side === 'front', 'Carta 137 frente indisponível.')
      check(!g.auto || g.track.Perdição >= 3, 'São necessárias 3 perdições no cenário.')
      c137.side = 'back'
      g.bag.push(1, 6); shuffle(g.bag)
      spawnBystander(g, creatures.unstable(g)[0], put)
      return 'Carta 137 virada · Monstro e Branco no Mito · espectador no espaço instável'
    }
    case 'dead137Spawn138': {
      check(sid === 'dead_cry_out' && find('137')?.side === 'back', 'Carta 137 verso indisponível.')
      check(!g.auto || g.track.Perdição >= 9, 'São necessárias 9 perdições no cenário.')
      add('138'); back('137')
      spawnBystander(g, creatures.unstable(g)[0], put)
      const gug = g.table.find(c => c.zone === 'Mapa' && cards[c.key].tts === EPIC_TTS[145])
      if (gug) {
        for (let j = 0; j < g.players.length; j++) {
          if (!g.players[j].defeated && g.players[j].spot === gug.spot) {
            creatures.queue(g, { type: 'harm', i: j, damage: 1, horror: 0, source: 'Gug Mumificado (Carta 138)' })
          }
        }
        g.table.splice(g.table.indexOf(gug), 1)
      }
      spawnEpic(g, 146, 'Cidade dos Gugs', { put, take, cards, creatures })
      return 'Carta 138 · O Profeta de Mnar (#146) na Cidade dos Gugs'
    }
    case 'dead139Flip': {
      check(sid === 'dead_cry_out' && find('139')?.side === 'front', 'Carta 139 indisponível.')
      check(!g.auto || g.track.Pistas >= 3, 'São necessárias 3 pistas no cenário.')
      if (!g.table.some(c => c.zone === 'Mapa' && cards[c.key].tts === EPIC_TTS[146])) {
        spawnEpic(g, 145, creatures.unstable(g)[0], { put, take, cards, creatures })
      }
      spawnBystander(g, creatures.mostDoom(g)[0], put)
      const colors = shuffle(['Verde', 'Verde', 'Azul', 'Azul', 'Vermelho', 'Vermelho'])
      const arkNbs = ['zona_norte', 'zona_leste', 'universidade_do_miskatonic', 'french_hill', 'cidade_alta', 'zona_sul']
      arkNbs.forEach((nb, j) => {
        const sp = creatures.mostDoom(g, map.locs[nb] || [nb])[0]
        g.tokens.push({ id: id(), type: 'Oculto', secret: colors[j], chapter: 140, spot: sp, angle: 0 })
      })
      add('140'); back('139')
      return 'Carta 140 (Um Rito Sombrio) adicionada · 6 marcadores ocultos posicionados'
    }
    case 'dead140Reveal': {
      check(sid === 'dead_cry_out' && find('140')?.side === 'front', 'Carta 140 indisponível.')
      const tok = g.tokens.find(t => t.chapter === 140 && t.secret && (t.id === m.id || t.spot === p.spot))
      check(tok, 'Marcador oculto indisponível neste local.')
      check(g.track.Pistas >= 2, 'São necessárias 2 pistas no cenário.')
      if (g.auto) spend(g, m.player, 'Carta 140')
      g.track.Pistas -= 2
      const color = tok.secret; delete tok.secret; tok.type = color; tok.deadColor = color
      const revealed = g.tokens.filter(t => t.chapter === 140 && !t.secret)
      const distinct = new Set(revealed.map(t => t.deadColor))
      let msg = 'Carta 140 · revelou ' + color
      if (distinct.size >= 2) {
        g.tokens = g.tokens.filter(t => !(t.chapter === 140 && t.secret))
        if (distinct.has('Vermelho')) {
          for (const r of g.tokens.filter(t => t.deadColor === 'Vermelho')) r.spot = 'Cidade dos Gugs'
          add('141')
        }
        if (distinct.has('Azul')) {
          const blues = g.tokens.filter(t => t.deadColor === 'Azul')
          for (const b of blues) b.spot = 'underworld'
          const pickTts = shuffle([78300, 78400, 78500])[0]
          const k = g.piles.arquivo.splice(g.piles.arquivo.findIndex(x => cards[x].tts === pickTts), 1)[0]
          if (blues.length >= 2) {
            g.tokens.splice(g.tokens.indexOf(blues[1]), 1)
            g.piles.underworld.unshift(k)
          } else {
            const top = [k, ...g.piles.underworld.splice(0, 2)]
            g.piles.underworld.unshift(...shuffle(top))
          }
          add('142')
        }
        if (distinct.has('Verde')) {
          const greens = g.tokens.filter(t => t.deadColor === 'Verde')
          g.scenarioState.green143 = greens.length
          g.tokens = g.tokens.filter(t => t.deadColor !== 'Verde')
          add('143')
        }
        back('140')
        msg += ' · etapas reveladas: ' + [...distinct].join(', ')
      }
      return msg
    }
    case 'dead141Free': {
      check(sid === 'dead_cry_out' && find('141')?.side === 'front', 'Carta 141 indisponível.')
      check(p.spot === 'Cidade dos Gugs', 'Vá à Cidade dos Gugs.')
      const reds = g.tokens.filter(t => t.deadColor === 'Vermelho' && t.spot === 'Cidade dos Gugs')
      const cost = reds.length >= 2 ? 1 : 2
      check(g.track.Pistas >= cost, 'São necessárias ' + cost + ' pista(s) no cenário.')
      g.track.Pistas -= cost
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 141', skill: 'Observação', mod: m.mod || 0 })
      g.tokens = g.tokens.filter(t => t.deadColor !== 'Vermelho')
      g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
      if (!find('144')) add('144')
      back('141')
      return 'Carta 141 · receptáculos libertados'
    }
    case 'dead144Sever': {
      check(sid === 'dead_cry_out' && find('144')?.side === 'front', 'Carta 144 indisponível.')
      check(p.spot === 'Caminho Oculto', 'Vá ao espaço do Caminho Oculto.')
      check(g.track.Pistas >= 2, 'São necessárias 2 pistas no cenário.')
      if (g.auto) spend(g, m.player, 'Carta 144')
      g.track.Pistas -= 2
      creatures.queue(g, { type: 'extraMyth', i: m.player }, { type: 'extraMyth', i: m.player })
      g.scenarioMarkers = (g.scenarioMarkers || 0) + 1
      if (g.scenarioMarkers >= 3) {
        find('144').side = 'back'
        g.status = 'Vitória'; g.ending = 'Fim do Lamento · verso da carta 144'
        return 'Vitória · ' + g.ending
      }
      return 'Carta 144 · marcador ' + g.scenarioMarkers + '/3'
    }

    // === A Chave e o Portal (#150–#165) ===
    case 'key150Flip': {
      const c150 = find('150')
      check(sid === 'key_and_the_gate' && c150?.side === 'front', 'Carta 150 frente indisponível.')
      check(!g.auto || g.track.Perdição >= 4, 'São necessárias 4 perdições no cenário.')
      c150.side = 'back'
      for (let j = 0; j < g.players.length; j++) {
        if (!g.players[j].defeated) creatures.queue(g, { type: 'key150Test', i: j })
      }
      return 'Carta 150 virada (Aquele do Além) · cada investigador testa Determinação'
    }
    case 'key150Spawn156': {
      check(sid === 'key_and_the_gate' && find('150')?.side === 'back' && !find('156'), 'Carta 156 indisponível.')
      check(!g.auto || g.track.Perdição >= 8, 'São necessárias 8 perdições no cenário.')
      add('156').side = 'front'
      for (let j = 0; j < g.players.length; j++) {
        if (!g.players[j].defeated) creatures.queue(g, { type: 'key156Test', i: j })
      }
      return 'Carta 156 (Bem no Limiar) adicionada · cada investigador testa Determinação −1'
    }
    case 'key151Find': {
      check(sid === 'key_and_the_gate' && find('151')?.side === 'front', 'Carta 151 indisponível.')
      check(p.spot === 'A Inominável', "Vá para A Inominável.")
      if (g.auto) spend(g, m.player, 'Carta 151')
      const horror = Math.max(0, 2 - (g.track.Pistas || 0))
      if (horror) creatures.queue(g, { type: 'harm', i: m.player, damage: 0, horror, source: 'Possessão (Carta 151)' })
      for (const info of Object.values(KEY_ELDER_CARDS)) {
        const idx = g.piles.arquivo.findIndex(k => cards[k].name === String(info.number))
        if (idx >= 0 && g.piles[info.nb]) g.piles[info.nb].unshift(g.piles.arquivo.splice(idx, 1)[0])
        if (!g.tokens.some(t => t.elderNb === info.nb)) {
          g.tokens.push({ id: id(), type: 'Branco', elderNb: info.nb, spot: info.nb, angle: 0 })
        }
      }
      add('152'); back('151')
      return 'Carta 152 adicionada · Antigos (#161–#165) colocados no topo de 5 bairros'
    }
    case 'key153Open': {
      const c153 = find('153')
      check(sid === 'key_and_the_gate' && c153?.side === 'front', 'Carta 153 frente indisponível.')
      g.scenarioState ??= {}
      g.scenarioState.underworldAdded = true
      for (const sp of ['Cidade dos Gugs', 'Criptas de Zin', 'Vale de Pnath']) {
        g.tokens.push({ id: id(), type: 'Perdição', spot: sp, angle: 0 })
      }
      if (g.piles.monstros.length) {
        const mk = g.piles.monstros.pop()
        const mon = put(g, mk, 'Mapa', null, 'Cidade dos Gugs')
        if (g.auto) creatures.engage(g, mon)
      }
      g.discards.eventos.push(...g.piles.eventos.splice(0, 4))
      const uwEvents = g.scenarioState.underworldEvents || []
      shuffle(uwEvents)
      g.piles.eventos.push(...uwEvents.splice(0, 2))
      shuffle(g.piles.eventos)
      g.discards.eventos.push(...uwEvents.splice(0))
      c153.side = 'back'
      const colors = shuffle(['Vermelho', 'Vermelho', 'Verde'])
      ;['Cidade dos Gugs', 'Criptas de Zin', 'Vale de Pnath'].forEach((spot, j) => {
        g.tokens.push({ id: id(), type: 'Oculto', secret: colors[j], chapter: 153, spot, angle: 0 })
      })
      return 'Carta 153 virada · O Mundo Subterrâneo e Portal Decrépito adicionados!'
    }
    case 'key153Reveal': {
      check(sid === 'key_and_the_gate' && find('153')?.side === 'back', 'Carta 153 verso indisponível.')
      const tok = g.tokens.find(t => t.chapter === 153 && t.secret && (t.id === m.id || t.spot === p.spot))
      check(tok, 'Marcador oculto indisponível neste local.')
      check(p.spot === tok.spot, 'Vá ao local do marcador.')
      if (g.auto) spend(g, m.player, 'Carta 153')
      if (m.spendClue && g.track.Pistas >= 1) g.track.Pistas--
      else creatures.queue(g, { type: 'harm', i: m.player, damage: 2, horror: 0, source: 'Encontrem a Chave (Carta 153)' })
      const color = tok.secret; delete tok.secret
      if (color === 'Vermelho') {
        g.tokens = g.tokens.filter(t => t !== tok)
        return 'Carta 153 · revelou vermelho · nada encontrado'
      }
      g.tokens = g.tokens.filter(t => t.chapter !== 153)
      add('154'); add('155'); back('153')
      return 'Carta 153 · encontrou a Chave de Zagan! Cartas 154 e 155 adicionadas'
    }
    case 'key154Lock': {
      check(sid === 'key_and_the_gate' && find('154')?.side === 'front', 'Carta 154 indisponível.')
      check(creatures.unstable(g).includes(p.spot), 'Vá ao espaço instável.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 154', skill: 'Conhecimento', mod: -1 + (m.mod || 0) })
      g.scenarioState.clues154 = (g.scenarioState.clues154 || 0) + 1
      return 'Carta 154 · ' + g.scenarioState.clues154 + '/4 pistas'
    }
    case 'key155Pact': {
      check(sid === 'key_and_the_gate' && find('155')?.side === 'front', 'Carta 155 indisponível.')
      check(g.track.Pistas >= 1, 'É necessária 1 pista no cenário.')
      check(g.piles.pactos.length >= 1, 'Baralho de Pactos Obscuros vazio.')
      if (g.auto) spend(g, m.player, 'Carta 155')
      g.track.Pistas--
      put(g, g.piles.pactos.shift(), 'Mão', m.player)
      return 'Carta 155 · recebeu um Pacto Obscuro'
    }

    // === Sob Ondas Tenebrosas: Tiranos da Ruína (#61, #62–#75) ===
    case 'tyrants62Flip': {
      check(sid === 'tyrants_of_ruin' && find('62')?.side === 'front', 'Carta 62 indisponível.')
      check(g.track.Perdição >= 4 || !g.auto, 'São necessárias 4 perdições na ficha.')
      find('62').side = 'back'
      return 'Carta 62 · virou para Canto da Sereia'
    }
    case 'tyrants62Spawn73': {
      check(sid === 'tyrants_of_ruin' && find('62')?.side === 'back', 'Carta 62 (verso) indisponível.')
      check(g.track.Perdição >= 8 || !g.auto, 'São necessárias 8 perdições na ficha.')
      for (const ep of [74, 75]) {
        const existing = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[ep])
        if (existing) existing.damage = Math.max(0, existing.damage - (g.initialCount ?? g.players.length))
        else spawnEpic(g, ep, 'Recife do Diabo', { put, take, cards, creatures })
      }
      for (const c of [...g.table]) {
        if (c.zone === 'Códice' && !['61', '72', '73'].includes(cards[c.key].name)) back(Number(cards[c.key].name))
      }
      add('72'); const c73 = add('73'); if (c73) c73.side = 'back'
      return 'Carta 73 · Pai Dagon e Mãe Hidra no Recife do Diabo! Carta 72 adicionada.'
    }
    case 'tyrants63Flip': {
      check(sid === 'tyrants_of_ruin' && find('63')?.side === 'front', 'Carta 63 indisponível.')
      check(g.track.Pistas >= 2 || !g.auto, 'São necessárias 2 pistas na ficha.')
      const deck = [68, 69, 70, 71]; shuffle(deck)
      g.scenarioState.investigationDeck = deck
      g.scenarioState.relicsRevealed = 0
      add('64'); back('63')
      return 'Carta 63 · baralho de investigações (#68–#71) criado · Carta 64 adicionada'
    }
    case 'tyrants64Investigate': {
      check(sid === 'tyrants_of_ruin' && find('64')?.side === 'front', 'Carta 64 indisponível.')
      const nb = districtOf(p.spot, map)
      const tok = g.tokens.find(t => t.tyrantsRoute && t.faceUp && districtOf(t.spot, map) === nb)
      check(tok, 'Nenhuma rota com a face para cima nesta vizinhança.')
      tok.faceUp = false
      const inv = g.scenarioState.investigationDeck || []
      check(inv.length, 'Baralho de investigações vazio.')
      const num = inv.pop()
      let msg = ''
      if (num === 71) {
        const ab = findOrDrawGangMonster(g, c => c.deepOne, 'deepOne', cards, shuffle)
        if (ab) creatures.spawn(g, put(g, ab, 'Mapa', null, p.spot))
        onTyrants64Analyse(g, cards, creatures)
        msg = 'Carta 71 · emboscada! Apareceu um Abissal em ' + p.spot
      } else {
        const k = take ? take(g, 'arquivo', c => c.name === String(num)) : takeArch(g, cards, num)
        put(g, k, 'Mão', m.player)
        g.scenarioState.relicsRevealed = (g.scenarioState.relicsRevealed || 0) + 1
        if (!find('65')) add('65')
        msg = 'Carta ' + num + ' · Relíquia Abissal recebida (' + g.scenarioState.relicsRevealed + '/3)'
        if (g.scenarioState.relicsRevealed >= 3) {
          find('64').side = 'back'
          g.tokens = g.tokens.filter(t => !t.tyrantsRoute)
          g.scenarioState.investigationDeck = []
          swapMythToken(g, 1, 6, shuffle)
          msg += ' · Carta 64 virou (1 Monstro → 1 Em Branco no Mito)'
        }
      }
      return msg
    }
    case 'tyrants65Choose': {
      check(sid === 'tyrants_of_ruin' && find('65')?.side === 'front', 'Carta 65 indisponível.')
      check(!find('66') && !find('67') && !g.scenarioState?.tyrants65Chosen, 'Carta 65 já foi resolvida.')
      const epicNum = m.epic === 75 ? 75 : 74
      const isRelic = c => c.owner != null && !g.players[c.owner]?.defeated && ['68', '69', '70'].includes(cards[c.key]?.name)
      let rel = null
      if (m.relic != null) {
        const want = String(m.relic)
        rel = g.table.find(c => isRelic(c) && (c.id === want || cards[c.key]?.name === want) && (m.holder == null || c.owner === m.holder))
        check(rel, 'Relíquia Abissal escolhida indisponível.')
      } else {
        rel = g.table.find(c => isRelic(c) && c.owner === m.player) || g.table.find(isRelic)
      }
      check(rel, 'É necessário que algum investigador descarte uma Relíquia Abissal (#68–#70).')
      g.table.splice(g.table.indexOf(rel), 1); g.piles.arquivo.push(rel.key)
      spawnEpic(g, epicNum, 'Recife do Diabo', { put, take, cards, creatures })
      add(epicNum === 74 ? '66' : '67')
      g.scenarioState ??= {}
      g.scenarioState.tyrants65Chosen = epicNum
      return 'Carta 65 · descartou #' + cards[rel.key].name + ' · invocou #' + epicNum + ' no Recife do Diabo'
    }
    case 'tyrants65Return': {
      check(sid === 'tyrants_of_ruin' && find('65')?.side === 'front', 'Carta 65 indisponível.')
      check(!find('66') && !find('67') && !g.scenarioState?.tyrants65Chosen, 'Carta 65 já foi resolvida.')
      const ownedRelics = g.table.filter(c => c.owner != null && !g.players[c.owner]?.defeated && ['68', '69', '70'].includes(cards[c.key]?.name)).length
      check(ownedRelics < 3, 'Os investigadores possuem 3 relíquias abissais.')
      back('65'); return 'Carta 65 devolvida ao arquivo.'
    }
    case 'tyrantsDamageEpic': {
      const ep = creatures.monsters(g).find(c => [EPIC_TTS[74], EPIC_TTS[75]].includes(cards[c.key]?.tts))
      check(ep && g.track.Pistas >= 1, 'Sem épico ou pistas na ficha.')
      const spendN = Math.min(g.track.Pistas, Number(m.clues || 1))
      g.track.Pistas -= spendN
      ep.damage += spendN
      const info = creatures.info(g, ep)
      if (ep.damage >= info.hp) {
        g.table.splice(g.table.indexOf(ep), 1)
        onMonsterDefeated(g, m.player, ep, cards, { put, shuffle, creatures })
      }
      return 'Gastou ' + spendN + ' pista(s) · causou ' + spendN + ' dano em ' + cards[ep.key].name
    }

    // === Sob Ondas Tenebrosas: A Lanterna Fria (#2, #76–#90) ===
    case 'pale76Choose': {
      check(sid === 'the_pale_lantern' && find('76')?.side === 'front', 'Carta 76 indisponível.')
      check(g.track.Pistas >= 2 || !g.auto, 'São necessárias 2 pistas.')
      const pick = m.branch === '78' ? '78' : '77'
      add(pick)
      const c84 = add('84'); if (c84) c84.side = 'back'
      back('76')
      return 'Carta 76 · escolheu #' + pick + ' · Carta 84 (verso) adicionada'
    }
    case 'pale76Doom': {
      check(sid === 'the_pale_lantern' && find('76')?.side === 'front', 'Carta 76 indisponível.')
      check(g.track.Perdição >= 4 || !g.auto, 'São necessárias 4 perdições.')
      add('84'); back('76')
      return 'Carta 76 · Carta 84 (A Perdida) adicionada'
    }
    case 'pale77Action': {
      check(sid === 'the_pale_lantern' && find('77')?.side === 'front', 'Carta 77 indisponível.')
      check(p.spot === 'Colégio Hall', 'Vá ao Colégio Hall.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 77', skill: 'Influência', mod: m.mod || 0 })
      find('77').side = 'back'; return 'Carta 77 virou para Regalias de Membro'
    }
    case 'pale77BackAction': {
      check(sid === 'the_pale_lantern' && find('77')?.side === 'back', 'Carta 77 (verso) indisponível.')
      check(g.track.Pistas >= 2, 'São necessárias 2 pistas.')
      if (g.auto) spend(g, m.player, 'Carta 77')
      g.track.Pistas -= 2
      if (ctx.event) ctx.event(g, 'burst')
      add('79'); add('82'); back('77')
      return 'Carta 77 · explosão de portais · Cartas 79 e 82 adicionadas'
    }
    case 'pale78Action': {
      check(sid === 'the_pale_lantern' && find('78')?.side === 'front', 'Carta 78 indisponível.')
      check(creatures.unstable(g).includes(p.spot), 'Vá ao espaço instável.')
      if (ctx.event) ctx.event(g, 'doom')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 78', skill: 'Observação', mod: -1 + (m.mod || 0) })
      find('78').side = 'back'; return 'Carta 78 virou'
    }
    case 'pale84Flip': {
      check(sid === 'the_pale_lantern' && find('84')?.side === 'front', 'Carta 84 indisponível.')
      check(g.track.Pistas >= 2 || !g.auto, 'São necessárias 2 pistas.')
      find('84').side = 'back'; add('80')
      return 'Carta 84 · virou e adicionou Carta 80'
    }
    case 'pale84Spawn85': {
      check(sid === 'the_pale_lantern' && find('84'), 'Carta 84 indisponível.')
      check(g.track.Perdição >= 8 || !g.auto, 'São necessárias 8 perdições.')
      add('85'); g.bag.push(0, 0); shuffle(g.bag)
      if (find('84').side === 'back') back('84')
      return 'Carta 85 · +2 fichas de Perdição no Mito'
    }
    case 'pale80Setup': {
      check(sid === 'the_pale_lantern' && find('80')?.side === 'front', 'Carta 80 indisponível.')
      check(creatures.unstable(g).includes(p.spot) && g.track.Pistas >= 4, 'Vá ao espaço instável com 4+ pistas na ficha.')
      if (g.auto) spend(g, m.player, 'Carta 80')
      g.track.Pistas -= 4
      const colors = ['Azul', 'Verde', 'Branco', 'Branco', 'Branco']; shuffle(colors)
      for (const nb of Object.keys(map.locs).filter(nb => parentNb(nb, map) === nb)) {
        const c = colors.pop()
        if (!c) break
        const best = Object.values(map.locs).flat().filter(s => districtOf(s, map) === nb).reduce((a, b) =>
          g.tokens.filter(t => t.type === 'Perdição' && t.spot === b).length > g.tokens.filter(t => t.type === 'Perdição' && t.spot === a).length ? b : a)
        g.tokens.push({ id: pieceID(), type: 'Oculto', chapter: 81, secret: c, spot: best, angle: 0 })
      }
      add('81'); back('80')
      return 'Carta 80 · 5 marcadores ocultos distribuídos · Carta 81 adicionada'
    }
    case 'pale81Reveal': {
      check(sid === 'the_pale_lantern' && find('81')?.side === 'front', 'Carta 81 indisponível.')
      const tok = g.tokens.find(t => t.id === m.tokenId && t.chapter === 81 && t.spot === p.spot)
      check(tok, 'Marcador oculto indisponível aqui.')
      const color = tok.secret; g.tokens.splice(g.tokens.indexOf(tok), 1)
      if (color === 'Azul') {
        g.tokens = g.tokens.filter(t => t.chapter !== 81)
        find('81').side = 'back'
        const mb = findOrDrawGangMonster(g, c => c.moonBeast, 'moonBeast', cards, shuffle)
        if (mb) creatures.spawn(g, put(g, mb, 'Mapa', null, p.spot))
        add('82')
        return 'Carta 81 · Azul! Fera-Lunar apareceu · Carta 82 adicionada'
      }
      if (color === 'Verde' && ctx.event) {
        const drawnN = Math.min(2, g.bag.length)
        for (let k = 0; k < drawnN; k++) ctx.event(g, 'clue')
        return 'Carta 81 · Verde! ' + drawnN + ' pista(s) revelada(s)'
      }
      return 'Carta 81 · Branco · nada conclusivo'
    }
    case 'pale82Steal': {
      check(sid === 'the_pale_lantern' && find('82')?.side === 'front', 'Carta 82 indisponível.')
      check(p.spot === 'Colégio Hall', 'Vá ao Colégio Hall.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 82', skill: 'Observação', mod: -1 + (m.mod || 0) })
      const k90 = take(g, 'arquivo', c => c.name === '90'); put(g, k90, 'Mão', m.player)
      spawnEpic(g, 89, 'Colégio Hall', { put, take, cards, creatures })
      add('83'); back('82')
      return 'Carta 82 · roubou A Lanterna Fria (#90) · O Homem Exangue apareceu!'
    }
    case 'pale83Purify': {
      check(sid === 'the_pale_lantern' && find('83'), 'Carta 83 indisponível.')
      const lantern = g.table.find(c => c.zone === 'Mão' && cards[c.key]?.name === '90')
      check(lantern && g.players[lantern.owner]?.spot === p.spot, 'Esteja no espaço com A Lanterna Fria.')
      check(g.track.Pistas >= 1, 'Sem pistas na ficha do cenário.')
      const mod = find('83').side === 'front' ? -2 : 0
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 83', skill: 'Conhecimento', mod: mod + (m.mod || 0) })
      g.track.Pistas--; g.scenarioState.clues90 = (g.scenarioState.clues90 || 0) + 1
      if (g.scenarioState.clues90 >= 3) {
        lantern.side = 'back'; g.status = 'Vitória'; g.ending = 'A Máscara Quebrada · verso da carta 90'
        return 'Vitória · ' + g.ending
      }
      return 'Carta 83 · ' + g.scenarioState.clues90 + '/3 pistas na Lanterna Fria'
    }
    case 'pale85Flip': {
      check(sid === 'the_pale_lantern' && find('85')?.side === 'front', 'Carta 85 indisponível.')
      check(g.track.Perdição >= 12 || !g.auto, 'São necessárias 12 perdições.')
      const boss = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[89])
      const lantern = g.table.find(c => cards[c.key]?.name === '90')
      if (boss) {
        if (lantern?.owner != null) boss.spot = g.players[lantern.owner].spot
      } else {
        spawnEpic(g, 89, 'Colégio Hall', { put, take, cards, creatures })
      }
      for (const n of [77, 78, 79, 80, 81, 82, 83, 84]) back(n)
      for (const c of [...creatures.monsters(g)]) {
        if (!cards[c.key].epic) { g.table.splice(g.table.indexOf(c), 1); if (!cards[c.key].reserve) g.piles.monstros.unshift(c.key) }
      }
      const bossNow = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[89])
      if (bossNow) bossNow.damage += 4 * (g.scenarioState.clues90 || 0)
      if (lantern) { g.table.splice(g.table.indexOf(lantern), 1); g.piles.arquivo.push(lantern.key) }
      add('86'); back('85')
      return 'Carta 85 · Ameaça completa! Carta 86 adicionada.'
    }
    case 'pale88Choose': {
      check(sid === 'the_pale_lantern' && find('88')?.side === 'front', 'Carta 88 indisponível.')
      if (m.mode === 'retire') {
        p.retired = true; p.defeated = true; back('88')
        return 'Carta 88 · investigador aposentado no Navio Branco'
      }
      find('88').side = 'back'; return 'Carta 88 · Ajuda de Nodens ativa'
    }

    // === Sob Ondas Tenebrosas: Filhos de Ithaqua (#61, #91–#105) ===
    case 'ithaqua91Spawn103': {
      check(sid === 'ithaquas_children' && find('91')?.side === 'back', 'Carta 91 (verso) indisponível.')
      check(g.track.Perdição >= 4 || !g.auto, 'São necessárias 4 perdições.')
      add('103'); g.bag.push(4, 8); shuffle(g.bag); back('91')
      return 'Carta 103 · Inverno sem Fim (+1 Explosão e +1 Terror no Mito)'
    }
    case 'ithaqua92Strike': {
      check(sid === 'ithaquas_children' && find('92')?.side === 'front', 'Carta 92 indisponível.')
      const wendigo = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[104])
      check(wendigo && g.track.Pistas >= 1, 'Sem Wendigo ou pistas na ficha.')
      const n = Math.min(g.track.Pistas, Math.max(1, Number(m.clues || 1)))
      if (g.auto) spend(g, m.player, 'Carta 92')
      g.track.Pistas -= n; p.stats.Pistas += n
      wendigo.damage += 2 * n
      if (wendigo.damage >= creatures.info(g, wendigo).hp) {
        g.table.splice(g.table.indexOf(wendigo), 1)
        onMonsterDefeated(g, m.player, wendigo, cards, { put, shuffle, creatures })
      }
      return 'Carta 92 · pegou ' + n + ' pista(s) · ' + (2 * n) + ' dano em Wendigo'
    }
    case 'ithaquaChoosePath': {
      check(sid === 'ithaquas_children', 'Cenário inválido.')
      const from = Number(m.from), target = Number(m.target)
      check([93, 94, 95].includes(from) && find(from)?.side === 'front', 'Carta de trilha indisponível.')
      check([96, 97, 98, 99, 100, 101].includes(target), 'Caminho final inválido.')
      const keepColor = from === 93 ? 'Verde' : from === 94 ? 'Azul' : 'Branco'
      let moved = 0
      for (const tok of [...g.tokens]) {
        if (tok.ithaquaColor && tok.ithaquaColor !== keepColor) {
          g.tokens.splice(g.tokens.indexOf(tok), 1)
          g.scenarioState.ithaquaSheetMarkers ??= {}
          g.scenarioState.ithaquaSheetMarkers[tok.ithaquaColor] = (g.scenarioState.ithaquaSheetMarkers[tok.ithaquaColor] || 0) + 1
          g.bag.push(6); moved++
        }
      }
      shuffle(g.bag)
      for (const n of [93, 94, 95]) back(n)
      add(String(target))
      if (target === 100) {
        const best = Object.values(map.locs).flat().reduce((a, b) =>
          g.tokens.filter(t => t.type === 'Perdição' && t.spot === b).length > g.tokens.filter(t => t.type === 'Perdição' && t.spot === a).length ? b : a)
        for (const tok of g.tokens) if (tok.ithaquaColor) tok.spot = best
      }
      return 'Carta ' + from + ' · moveu ' + moved + ' marcador(es) (+' + moved + ' Em Branco) · Carta ' + target + ' adicionada'
    }
    case 'ithaqua94Place': {
      check(sid === 'ithaquas_children' && find('94')?.side === 'front', 'Carta 94 indisponível.')
      check(g.track.Pistas >= 1, 'É necessária 1 pista na ficha.')
      const targetSpot = m.spot
      const nb = districtOf(targetSpot, map)
      check(map.locs[nb]?.includes(targetSpot), 'Escolha um local válido.')
      check(!g.players.some(pl => !pl.defeated && districtOf(pl.spot, map) === nb), 'A vizinhança não pode conter investigador.')
      check(!g.tokens.some(t => t.ithaquaColor && districtOf(t.spot, map) === nb), 'A vizinhança já tem marcador.')
      if (g.auto) spend(g, m.player, 'Carta 94')
      g.track.Pistas--
      g.tokens.push({ id: pieceID(), type: 'Oculto', ithaquaColor: 'Azul', faceDown: true, spot: targetSpot, angle: 0 })
      return 'Carta 94 · marcador azul oculto colocado em ' + targetSpot
    }
    case 'ithaqua95Place': {
      check(sid === 'ithaquas_children' && find('95')?.side === 'front', 'Carta 95 indisponível.')
      check(g.track.Pistas >= 1, 'É necessária 1 pista na ficha.')
      const nb = districtOf(p.spot, map)
      check(!g.tokens.some(t => t.ithaquaColor === 'Branco' && districtOf(t.spot, map) === nb), 'Esta vizinhança já tem marcador branco.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 95', skill: 'Conhecimento', mod: -1 + (m.mod || 0) })
      g.track.Pistas--
      g.tokens.push({ id: pieceID(), type: 'Branco', ithaquaColor: 'Branco', faceDown: false, spot: p.spot, angle: 0 })
      return 'Carta 95 · marcador branco em ' + p.spot
    }
    case 'ithaqua99Spawn': {
      check(sid === 'ithaquas_children' && find('99')?.side === 'front', 'Carta 99 indisponível.')
      if (g.auto) spend(g, m.player, 'Carta 99')
      spawnEpic(g, 105, p.spot, { put, take, cards, creatures })
      return 'Carta 99 · Ithaqua apareceu em ' + p.spot
    }
    case 'ithaqua101Place': {
      check(sid === 'ithaquas_children' && find('101')?.side === 'front', 'Carta 101 indisponível.')
      check(!g.tokens.some(t => t.ithaquaColor && t.spot === p.spot), 'Já há marcador neste espaço.')
      if (g.auto) spend(g, m.player, 'Carta 101')
      if (g.track.Pistas >= 1 && m.mode !== 'spell') g.track.Pistas--
      else {
        const spell = kit.list(g, m.player).find(r => r.type === 'Feitiço')
        check(spell, 'Sem pista ou feitiço para descartar.')
        kit.discard(g, m.player, spell)
      }
      g.tokens.push({ id: pieceID(), type: 'Branco', ithaquaColor: 'Branco', faceDown: false, spot: p.spot, angle: 0 })
      const covered = new Set(g.tokens.filter(t => t.ithaquaColor === 'Branco').map(t => districtOf(t.spot, map)))
      if (Object.keys(map.locs).every(nb => covered.has(nb))) {
        find('101').side = 'back'; g.status = 'Vitória'; g.ending = 'Protegendo o Vale · verso da carta 101'
        return 'Vitória · ' + g.ending
      }
      return 'Carta 101 · marcador branco em ' + p.spot
    }
    case 'ithaqua103Resolve': {
      check(sid === 'ithaquas_children' && find('103')?.side === 'front', 'Carta 103 indisponível.')
      check(g.track.Perdição >= 10 || !g.auto, 'São necessárias 10 perdições.')
      const markers = g.tokens.filter(t => t.ithaquaColor).length
      const pClues = g.players.reduce((s, pl) => s + (pl.stats.Pistas || 0), 0)
      const total = markers + g.track.Pistas + pClues
      g.tokens = g.tokens.filter(t => !t.ithaquaColor)
      g.track.Pistas = 0; for (const pl of g.players) pl.stats.Pistas = 0
      if (total >= 5) {
        const existing = creatures.monsters(g).find(c => cards[c.key]?.tts === EPIC_TTS[105])
        if (existing) existing.damage = Math.max(0, existing.damage - 2 * (g.initialCount ?? g.players.length))
        else spawnEpic(g, 105, creatures.unstable(g)[0], { put, take, cards, creatures })
        for (const n of [93, 94, 95, 96, 97, 98, 99, 100, 101]) back(n)
        add('102'); back('103')
        return 'Carta 103 · descartou ' + total + ' pista(s)/marcador(es) · Carta 102 (A Última Defesa)!'
      }
      find('103').side = 'back'; g.status = 'Derrota'; g.ending = 'Inverno sem Fim · verso da carta 103'
      return 'Derrota · ' + g.ending
    }
    case 'ithaquaFlipMarker': {
      const cWin = find('96') || find('97') || find('98') || find('100')
      check(sid === 'ithaquas_children' && cWin?.side === 'front', 'Carta final indisponível.')
      const tok = g.tokens.find(t => t.ithaquaColor && !t.faceDown && t.spot === p.spot)
      check(tok, 'Nenhum marcador virado para cima neste espaço.')
      const num = Number(cards[cWin.key].name)
      if (g.auto && [96, 97].includes(num)) return begin(g, m.player, { ...m, name: 'Carta ' + num, skill: num === 96 ? 'Conhecimento' : 'Determinação', mod: (num === 96 ? 1 - g.tokens.filter(t => t.type === 'Terror' && t.spot === districtOf(p.spot, map)).length : -1) + (m.mod || 0) })
      tok.faceDown = true
      if (!g.tokens.some(t => t.ithaquaColor && !t.faceDown)) {
        cWin.side = 'back'; g.status = 'Vitória'; g.ending = 'Vitória · verso da carta ' + num
        return 'Vitória · ' + g.ending
      }
      return 'Carta ' + num + ' · marcador virado para baixo em ' + p.spot
    }

    // === Sob Ondas Tenebrosas: Sonhos de R'lyeh (#1, #106–#120) ===
    case 'rlyeh106Flip': {
      check(sid === 'dreams_of_rlyeh' && find('106')?.side === 'front', 'Carta 106 indisponível.')
      check(g.track.Pistas >= 2 || !g.auto, 'São necessárias 2 pistas.')
      find('106').side = 'back'
      for (const nb of Object.keys(map.locs)) {
        if (g.tokens.some(t => t.rlyeh106 && districtOf(t.spot, map) === nb)) continue
        const best = map.locs[nb].reduce((a, b) =>
          g.tokens.filter(t => t.type === 'Perdição' && t.spot === b).length > g.tokens.filter(t => t.type === 'Perdição' && t.spot === a).length ? b : a)
        g.tokens.push({ id: pieceID(), type: 'Branco', rlyeh106: true, spot: best, angle: 0 })
      }
      return 'Carta 106 · virou para Agentes da Loucura · marcadores brancos distribuídos'
    }
    case 'rlyeh106Investigate': {
      check(sid === 'dreams_of_rlyeh' && find('106')?.side === 'back', 'Carta 106 (verso) indisponível.')
      const tok = g.tokens.find(t => t.rlyeh106 && t.spot === p.spot)
      check(tok, 'Nenhum marcador branco neste espaço.')
      if (g.auto) spend(g, m.player, 'Carta 106')
      g.tokens.splice(g.tokens.indexOf(tok), 1)
      const inv = g.scenarioState.investigationDeck || []
      if (inv.length > 1) {
        const discarded = inv.pop()
        if (m.spendClue && g.track.Pistas >= 1) { g.track.Pistas--; g.bag.push(6); shuffle(g.bag) }
        if (inv.length === 1) return 'Descartou #' + discarded + ' · ' + applyRlyehBranch(g, inv.pop(), { cards, put, take, shuffle, creatures, draw: ctx.draw })
        return 'Carta 106 · descartou pista falsa #' + discarded + ' (' + inv.length + ' restantes)'
      }
      if (inv.length === 1) return applyRlyehBranch(g, inv.pop(), { cards, put, take, shuffle, creatures, draw: ctx.draw })
      return 'Baralho de investigações vazio.'
    }
    case 'rlyeh107Flip': {
      check(sid === 'dreams_of_rlyeh' && find('107')?.side === 'front', 'Carta 107 indisponível.')
      check(g.track.Perdição >= 4 || !g.auto, 'São necessárias 4 perdições.')
      const inv = g.scenarioState.investigationDeck || [117, 118, 119, 120]
      const chosen = m.branch && inv.includes(Number(m.branch)) ? Number(m.branch) : inv.pop()
      g.scenarioState.investigationDeck = []
      g.track.Pistas = Math.max(0, g.track.Pistas - 2)
      return applyRlyehBranch(g, chosen, { cards, put, take, shuffle, creatures, draw: ctx.draw })
    }
    case 'rlyeh108Flip': {
      check(sid === 'dreams_of_rlyeh' && find('108')?.side === 'front', 'Carta 108 indisponível.')
      check(g.track.Pistas >= 2 || !g.auto, 'São necessárias 2 pistas.')
      g.track.Pistas = Math.max(0, g.track.Pistas - 2)
      const opts = [109, 110, 111, 112]; shuffle(opts)
      const chosen = m.target && opts.includes(Number(m.target)) ? Number(m.target) : opts[0]
      add(String(chosen)); back('108')
      return 'Carta 108 · Carta ' + chosen + ' adicionada ao códice'
    }
    case 'rlyeh109Spawn': {
      check(sid === 'dreams_of_rlyeh' && find('109')?.side === 'front', 'Carta 109 indisponível.')
      const ritual = g.tokens.find(t => t.rlyehRitual)
      check(!ritual || p.spot === ritual.spot, 'Vá ao Local do Ritual.')
      if (g.auto) spend(g, m.player, 'Carta 109')
      spawnEpic(g, 40, p.spot, { put, take, cards, creatures })
      return 'Carta 109 · Cthulhu (#40) invocado em ' + p.spot
    }
    case 'rlyeh110Call': {
      check(sid === 'dreams_of_rlyeh' && find('110')?.side === 'front', 'Carta 110 indisponível.')
      const temple = g.tokens.find(t => t.rlyehTemple)
      check(!temple || p.spot === temple.spot, 'Vá ao Templo Cultista.')
      if (g.auto) return begin(g, m.player, { ...m, name: 'Carta 110', skill: 'Influência', mod: -2 + (m.mod || 0) })
      find('110').side = 'back'; g.status = 'Vitória'; g.ending = 'Pedindo Ajuda · verso da carta 110'
      return 'Vitória · ' + g.ending
    }
    case 'rlyeh111Ward': {
      check(sid === 'dreams_of_rlyeh' && find('111')?.side === 'front', 'Carta 111 indisponível.')
      check(g.track.Pistas >= 1 && !g.tokens.some(t => t.type === 'Perdição' && t.spot === p.spot), 'Requer 1 pista na ficha e espaço sem perdição.')
      if (g.auto) spend(g, m.player, 'Carta 111')
      g.track.Pistas--
      g.tokens.push({ id: pieceID(), type: 'Branco', rlyeh111: true, spot: p.spot, angle: 0 })
      const ritual = g.tokens.find(t => t.rlyehRitual)
      const nb = ritual ? districtOf(ritual.spot, map) : null
      if (nb && map.locs[nb]?.every(s => g.tokens.some(t => t.rlyeh111 && t.spot === s))) {
        find('111').side = 'back'; g.status = 'Vitória'; g.ending = 'Música sem Fim · verso da carta 111'
        return 'Vitória · ' + g.ending
      }
      return 'Carta 111 · proteção colocada em ' + p.spot
    }
    case 'rlyeh112Plant': {
      check(sid === 'dreams_of_rlyeh' && find('112')?.side === 'front', 'Carta 112 indisponível.')
      const temple = g.tokens.find(t => t.rlyehTemple)
      check(!temple || p.spot === temple.spot, 'Vá ao Templo Cultista.')
      check(g.track.Pistas >= 2, 'São necessárias 2 pistas.')
      if (g.auto) spend(g, m.player, 'Carta 112')
      g.track.Pistas -= 2
      g.bag.push(...g.drawn.splice(0)); shuffle(g.bag)
      g.tokens.push({ id: pieceID(), type: 'Oculto', rlyehBomb: true, spot: p.spot, angle: 0 })
      return 'Carta 112 · bomba plantada em ' + p.spot
    }
    case 'rlyehSpawnDoomCard': {
      check(sid === 'dreams_of_rlyeh' && g.scenarioState.rlyehBranch, 'Ramo ainda não revelado.')
      check(g.track.Perdição >= 7 || !g.auto, 'São necessárias 7 perdições.')
      const cfg = RLYEH_BRANCHES[g.scenarioState.rlyehBranch]
      if (!cfg || find(cfg.doomCard)) return 'Carta de desfecho já presente.'
      add(String(cfg.doomCard))
      if (cfg.doomCard === 113) spawnEpic(g, 39, 'Ponta do Falcão', { put, take, cards, creatures })
      if (cfg.doomCard === 115) swapMythToken(g, 6, 1, shuffle)
      if (cfg.doomCard === 116) spawnEpic(g, 75, 'Farol da Ponta Norte', { put, take, cards, creatures })
      return 'Carta ' + cfg.doomCard + ' adicionada ao códice!'
    }
    case 'rlyeh113To116Hold': {
      const cfg = RLYEH_BRANCHES[g.scenarioState.rlyehBranch]
      check(sid === 'dreams_of_rlyeh' && cfg && find(cfg.doomCard), 'Carta final indisponível.')
      check(!g.test, 'Resolva o teste atual primeiro.')
      const dCard = find(cfg.doomCard)
      dCard.side = 'back'
      if (g.auto) {
        if (cfg.doomCard === 114) {
          check(p.focus.length > 0, 'É necessária 1 ficha de concentração para tentar deter #114.')
          const idx = m.focusKey ? p.focus.indexOf(m.focusKey) : p.focus.length - 1
          p.focus.splice(idx >= 0 ? idx : p.focus.length - 1, 1)
          creatures.queue(g, { type: 'rlyehRollFinal', i: m.player, doomCard: cfg.doomCard })
          return 'Carta 114 · gastou 1 concentração para tentar deter o fim'
        }
        if (cfg.doomCard === 113) creatures.queue(g, { type: 'harm', i: m.player, damage: 0, horror: 2, direct: true, source: 'Carta 113' })
        if (cfg.doomCard === 115) creatures.queue(g, { type: 'harm', i: m.player, damage: 2, horror: 0, direct: true, source: 'Carta 115' })
        if (cfg.doomCard === 116) creatures.queue(g, { type: 'harm', i: m.player, damage: 1, horror: 1, direct: true, source: 'Carta 116' })
        creatures.queue(g, { type: 'rlyehRollFinal', i: m.player, doomCard: cfg.doomCard })
        return 'Carta ' + cfg.doomCard + ' · tentando deter o derradeiro fim'
      }
      g.status = 'Derrota'; g.ending = 'O Despertar de Cthulhu · verso da carta ' + cfg.doomCard
      return 'Derrota · ' + g.ending
    }

    default: check(false)
  }
}

export function ending(g, cards) {
  if (!g.auto || g.status !== 'game') return
  const has = n => findCodex(g, cards, n)
  const sid = scenarioId(g)

  if (sid === 'approach_of_azathoth') {
    const nine = has(9)
    if (!has(8) || !nine) return
    if (g.track.Perdição >= 13) { g.status = 'Derrota'; g.ending = 'Caos Cego' }
    else if (g.futureClues >= 5) { g.status = 'Vitória'; g.ending = 'Perdido no Tempo' }
    else return
    nine.side = 'back'
    return g.status + ' · ' + g.ending + ' · leia o verso da carta 9'
  }

  if (sid === 'feast_for_umordhoth') {
    const eighteen = has(18)
    if (eighteen && g.track.Perdição >= 15) {
      eighteen.side = 'back'
      g.status = 'Derrota'
      g.ending = 'O Banquete dos Ghouls · verso da carta 18'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'veil_of_twilight') {
    const healed = healedScars(g).length
    const c23 = has(23)
    if (c23 && healed >= 3) {
      c23.side = 'back'
      g.status = 'Vitória'
      g.ending = 'A Passagem está Fechada · verso da carta 23'
      return g.status + ' · ' + g.ending
    }
    const c26 = has(26), c25 = has(25)
    if (c26 && c25 && healed >= 3) {
      c25.side = 'back'
      g.status = 'Vitória'
      g.ending = 'A Loja do Crepúsculo Prateado Venceu · verso da carta 25'
      return g.status + ' · ' + g.ending
    }
    const c27 = has(27)
    if (c27 && g.track.Perdição >= 13) {
      c27.side = 'back'
      g.status = 'Derrota'
      g.ending = 'A Chave e o Portal · verso da carta 27'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'echoes_of_the_deep') {
    const c38 = has(38)
    if (c38 && g.track.Perdição >= 13) {
      c38.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Éons Estranhos Chegaram · verso da carta 38'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'shots_in_the_dark') {
    const c47 = has(47)
    if (c47?.side === 'front' && (g.scenarioState?.victims || 0) >= 4) {
      c47.side = 'back'
      g.status = 'Derrota'
      g.ending = 'O Faminto Cruel · verso da carta 47'
      return g.status + ' · ' + g.ending
    }
    const c52 = has(52)
    if (c52?.side === 'front' && g.track.Perdição >= 12) {
      c52.side = 'back'
      g.status = 'Derrota'
      g.ending = 'O Faminto Cruel · verso da carta 52'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'bound_to_serve') {
    const c125 = has(125)
    if (c125?.side === 'front' && g.track.Perdição >= 13) {
      c125.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Acorrentados a Nyogtha · verso da carta 125'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'dead_cry_out') {
    const c138 = has(138)
    if (c138?.side === 'front' && g.track.Perdição >= 13) {
      c138.side = 'back'
      g.status = 'Derrota'
      g.ending = 'O Retorno de Kadath · verso da carta 138'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'key_and_the_gate') {
    const c156 = has(156)
    if (c156?.side === 'front' && g.track.Perdição >= 13) {
      c156.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Há Apenas Yog-Sothoth · verso da carta 156'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'tyrants_of_ruin') {
    const c73 = has(73)
    if (c73?.side === 'back' && g.track.Perdição >= 12) {
      const c72 = has(72)
      if (c72) c72.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Eles se Alimentam; Eles se Erguem · verso da carta 72'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'the_pale_lantern') {
    const c86 = has(86)
    if (c86?.side === 'front' && g.track.Perdição >= 16) {
      c86.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Levados · verso da carta 86'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'ithaquas_children') {
    const c102 = has(102)
    if (c102?.side === 'front' && g.track.Perdição >= 15) {
      c102.side = 'back'
      g.status = 'Derrota'
      g.ending = 'Demais para Suportar · verso da carta 102'
      return g.status + ' · ' + g.ending
    }
    return
  }

  if (sid === 'dreams_of_rlyeh') {
    return
  }
}

export function checkRlyehFinalStand(g, cards, creatures) {
  if (!g.auto || g.status !== 'game' || scenarioId(g) !== 'dreams_of_rlyeh' || g.track.Perdição < 10) return null
  const cfg = RLYEH_BRANCHES[g.scenarioState?.rlyehBranch]
  if (!cfg) return null
  const dCard = findCodex(g, cards, cfg.doomCard)
  if (!dCard || dCard.side !== 'front') return null
  const name = 'Carta ' + cfg.doomCard
  if (g.test?.name === name || g.steps?.some(s => (s.type === 'rlyehFinalStand' || s.type === 'rlyehRollFinal') && s.doomCard === cfg.doomCard)) return null
  dCard.side = 'back'
  creatures.queue(g, { type: 'rlyehFinalStand', doomCard: cfg.doomCard, branchCard: g.scenarioState.rlyehBranch })
  return 'Carta ' + cfg.doomCard + ' virada! Teste final para deter o despertar de Cthulhu'
}

export { findOrDrawGangMonster, addCodex, backCodex }
