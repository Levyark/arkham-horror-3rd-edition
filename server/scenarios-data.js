// Definições data-driven dos 4 cenários do Jogo Base.
// Geometria extraída de setup_map (TTS Versão 1.1 v8), dados e cartas de private/biblioteca/biblioteca.json e mundo.json.
import { readFileSync } from 'node:fs'
import { resourcePath } from './paths.js'

const readJSON = rel => JSON.parse(readFileSync(resourcePath(rel), 'utf8'))

const DISTRICTS = {
  zona_norte: { guid: 'd98b57', kind: 'A', label: 'Zona Norte', spaces: ['Gazeta de Arkham', 'Estação Ferroviária', 'Botica de Curiosidades'] },
  centro: { guid: 'fc4fde', kind: 'A', label: 'Centro', spaces: ['Praça da Independência', 'La Bella Luna', 'Manicômio de Arkham'] },
  distrito_comercial: { guid: '1f5a84', kind: 'A', label: 'Distrito Comercial', spaces: ['Ilha Não Visitada', 'Clube do Tique-Taque', 'Docas do Rio'] },
  zona_sul: { guid: 'ef7fec', kind: 'A', label: 'Zona Sul', spaces: ['Pensão da Ma', 'Sociedade Histórica', 'Igreja Sul'] },
  universidade_do_miskatonic: { guid: 'aed416', kind: 'A', label: 'Universidade do Miskatonic', spaces: ['Observatório', 'Prédio de Ciências', 'Biblioteca Orne'] },
  zona_leste: { guid: '652417', kind: 'B', label: 'Zona Leste', spaces: ['Lanchonete da Velma', 'Bar do Hibb', 'Delegacia de Polícia'] },
  ribeira: { guid: '821fe8', kind: 'B', label: 'Ribeira', spaces: ['Caverna Negra', 'Cemitério', 'Armazém'] },
  cidade_alta: { guid: '9f75f7', kind: 'B', label: 'Cidade Alta', spaces: ['Morro do Carrasco', 'Hospital de Sta. Maria', 'A Vedra Botica de Magia'] },
  french_hill: { guid: 'd13271', kind: 'A', label: 'Monte French', spaces: ['Jardins de Bayfriar', 'Funerária Duterte', 'Loja do Crepúsculo Prateado'] },
  underworld: { guid: '40baaa', kind: 'B', label: 'O Mundo Subterrâneo', spaces: ['Cidade dos Gugs', 'Criptas de Zin', 'Vale de Pnath'] },
  village: { guid: 'a8bb6e', kind: 'A', label: 'Vila de Innsmouth', spaces: ['Ordem Esotérica de Dagon', 'Primeira Mercearia Nacional', 'Cadeia de Innsmouth'] },
  shore: { guid: 'c2632d', kind: 'B', label: 'Costa de Innsmouth', spaces: ['Refinaria Marsh', 'Ponta do Falcão', 'Hospedaria Gilman'] },
  harbor: { guid: 'abf9cb', kind: 'A', label: 'Porto de Kingsport', spaces: ['Farol da Ponta Norte', 'O Corda e Âncora', 'Lar de São Erasmo'] },
  central: { guid: '5e7bb5', kind: 'B', label: 'Kingsport Central', spaces: ['Hospital Congregacional', 'Botica de Curiosidades do Neil', 'Colégio Hall'] },
}

const ROAD_GUIDS = {
  scenic_1: 'e442c7',
  scenic_2: '88a16d',
  scenic_innsmouth: '88a16d',
  scenic_kingsport: '88a16d',
  bridge_1: '636a5b',
  bridge_2: '99cbce',
  residential_1: '343887',
  residential_2: 'a730c4',
  residential_3: '28df57',
}

const ROAD_LABELS = {
  bridge: 'Rua com Ponte',
  scenic: 'Rua Arborizada',
  residential: 'Rua Residencial',
}

const TRAVEL_LABELS = {
  car: 'Estrada Rural',
  ferry: 'Terminal de Balsas',
  train: 'Plataforma de Trem',
}

const round2 = n => Math.round(n * 100) / 100

export function buildMap({ districts, roads, specialTiles = [], travelRoutes = [], extraSpots = {}, shiftX = 0 }) {
  const tiles = []
  const spots = {}
  const locs = {}
  const adjacent = {}
  const travelMeta = {}
  const expandedParent = {}
  const districtCity = {
    village: 'Innsmouth',
    shore: 'Innsmouth',
    devil_reef: 'Innsmouth',
    harbor: 'Kingsport',
    central: 'Kingsport',
    high_house: 'Kingsport',
  }

  for (const entry of districts) {
    const [tag, ttsX, ttsZ, ttsAngle, opts] = entry
    const def = DISTRICTS[tag]
    if (!def) throw new Error(`Bairro desconhecido: ${tag}`)
    const x = round2(ttsX + shiftX)
    const z = round2(-ttsZ)
    const angle = 180 - ttsAngle
    locs[tag] = [...def.spaces]
    const baseAng = (def.kind === 'A' ? 30 : -30) - angle
    for (let i = 0; i < def.spaces.length; i++) {
      const a = (baseAng + 120 * i) * Math.PI / 180
      const name = def.spaces[i]
      spots[name] = [round2(x + 3.65 * Math.sin(a)), round2(z - 3.65 * Math.cos(a)), tag]
      adjacent[name] = def.spaces.filter(o => o !== name)
    }
    spots[tag] = [x, z, tag]
    tiles.push({ tag, guid: def.guid, label: def.label, model: 'district.obj', x, z, angle, ...(opts || {}) })
  }

  const distTiles = tiles.slice()
  for (const entry of roads) {
    const [tag, ttsX, ttsZ, ttsAngle, opts] = entry
    const guid = ROAD_GUIDS[tag]
    if (!guid) throw new Error(`Rua desconhecida: ${tag}`)
    const x = round2(ttsX + shiftX)
    const z = round2(-ttsZ)
    const angle = 180 - ttsAngle + 180
    const prefix = tag.split('_')[0]
    const suffix = tag.slice(prefix.length + 1)
    const label = opts?.label || `${ROAD_LABELS[prefix]} ${suffix}`
    spots[label] = [x, z, 'ruas']
    spots[tag] = [x, z, tag]
    adjacent[label] = []
    const pool = opts?.connectDistricts
      ? distTiles.filter(t => opts.connectDistricts.includes(t.tag))
      : distTiles.filter(t => !t.optional)
    const nearest = [...pool]
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      .slice(0, 2)
    for (const tile of nearest) {
      const dx = x - tile.x
      const dz = z - tile.z
      const dist = Math.hypot(dx, dz)
      for (const name of locs[tile.tag]) {
        const [px, pz] = spots[name]
        const cos = ((px - tile.x) * dx + (pz - tile.z) * dz) / (3.65 * dist)
        if (cos >= Math.cos(63 * Math.PI / 180)) {
          if (!adjacent[label].includes(name)) adjacent[label].push(name)
          if (!adjacent[name].includes(label)) adjacent[name].push(label)
        }
      }
    }
    const { connectDistricts: _cd, label: _lb, ...tileOpts } = opts || {}
    tiles.push({ tag, guid, label, model: 'road.obj', x, z, angle, ...tileOpts })
  }

  for (const st of specialTiles) {
    const x = round2(st.ttsX + shiftX)
    const z = round2(-st.ttsZ)
    const angle = 180 - (st.ttsAngle || 0)
    tiles.push({
      tag: st.tag,
      guid: st.guid,
      label: st.label,
      model: 'token',
      x,
      z,
      angle,
      w: st.w,
      h: st.h,
      ...(st.optional ? { optional: true } : {}),
      ...(st.rlyehGroup ? { rlyehGroup: st.rlyehGroup } : {}),
    })
    if (st.parentDistrict) expandedParent[st.tag] = st.parentDistrict
    if (st.space) {
      const nbTag = st.deck || st.tag
      spots[st.space] = [x, z, nbTag]
      spots[st.tag] = [x, z, nbTag]
      if (nbTag === st.tag) locs[st.tag] = [st.space]
      adjacent[st.space] = []
      for (const other of st.connectTo || []) {
        if (adjacent[other]) {
          if (!adjacent[st.space].includes(other)) adjacent[st.space].push(other)
          if (!adjacent[other].includes(st.space)) adjacent[other].push(st.space)
        }
      }
    }
  }

  for (const tr of travelRoutes) {
    const x = round2(tr.ttsX + shiftX)
    const z = round2(-tr.ttsZ)
    const angle = 180 - (tr.ttsAngle || 0)
    const label = tr.label || `${TRAVEL_LABELS[tr.type]} (${tr.tag})`
    tiles.push({
      tag: tr.tag,
      guid: 'travel_' + tr.type,
      label,
      model: 'token',
      travelType: tr.type,
      x,
      z,
      angle,
      w: tr.w || 4.8,
      h: tr.h || 4.03,
      ...(tr.optional ? { optional: true } : {}),
      ...(tr.rlyehGroup ? { rlyehGroup: tr.rlyehGroup } : {}),
    })
    spots[label] = [x, z, 'rotas_viagem']
    spots[tr.tag] = [x, z, 'rotas_viagem']
    travelMeta[label] = {
      tag: tr.tag,
      type: tr.type,
      title: TRAVEL_LABELS[tr.type],
      district: tr.district || null,
      city: districtCity[tr.district] || 'Arkham',
      ...(tr.optional ? { optional: true } : {}),
      ...(tr.rlyehGroup ? { rlyehGroup: tr.rlyehGroup } : {}),
    }
    adjacent[label] = []
    if (tr.connectTo?.length) {
      for (const other of tr.connectTo) {
        if (adjacent[other]) {
          if (!adjacent[label].includes(other)) adjacent[label].push(other)
          if (!adjacent[other].includes(label)) adjacent[other].push(label)
        }
      }
    } else if (tr.district && locs[tr.district]) {
      const tile = distTiles.find(t => t.tag === tr.district)
      if (tile) {
        const dx = x - tile.x, dz = z - tile.z, dist = Math.hypot(dx, dz) || 1
        for (const name of locs[tr.district]) {
          const [px, pz] = spots[name]
          const cos = ((px - tile.x) * dx + (pz - tile.z) * dz) / (3.65 * dist)
          if (cos >= Math.cos(63 * Math.PI / 180)) {
            adjacent[label].push(name)
            adjacent[name].push(label)
          }
        }
      }
    }
  }

  for (const [name, coords] of Object.entries(extraSpots)) {
    spots[name] = [...coords]
  }

  return { tiles, spots, locs, adjacent, travelMeta, expandedParent }
}

export const HIDDEN_PATH_CORNERS = [
  { ttsX: 11.09, ttsZ: 14.24, ttsAngle: 180, districts: ['zona_norte', 'zona_leste', 'underworld'] },
  { ttsX: 17.13, ttsZ: 10.78, ttsAngle: 240, districts: ['zona_leste', 'french_hill', 'underworld'] },
  { ttsX: 17.12, ttsZ: 3.90, ttsAngle: 300, districts: ['french_hill', 'zona_sul', 'underworld'] },
  { ttsX: 11.14, ttsZ: 0.40, ttsAngle: 0, districts: ['zona_sul', 'cidade_alta', 'underworld'] },
  { ttsX: 5.07, ttsZ: 3.91, ttsAngle: 60, districts: ['cidade_alta', 'universidade_do_miskatonic', 'underworld'] },
  { ttsX: 5.10, ttsZ: 10.72, ttsAngle: 120, districts: ['universidade_do_miskatonic', 'zona_norte', 'underworld'] },
]

export function hiddenPathCorner(pos, shiftX = -11.15) {
  const c = HIDDEN_PATH_CORNERS[((pos % 6) + 6) % 6]
  return {
    x: round2(c.ttsX + shiftX),
    z: round2(-c.ttsZ),
    angle: 180 - c.ttsAngle,
    districts: c.districts,
  }
}

// Listas de monstros base (cópias exatas dos decks do save TTS Versão 1.1 v8)
export const SCENARIO_SPECS = {
  approach_of_azathoth: {
    id: 'approach_of_azathoth',
    bookId: 'azatoth-se-aproxima',
    name: 'Azathoth se Aproxima',
    expansion: 'Jogo Base',
    sheetTts: 40403,
    sheetKey: 'cenario',
    initial: 'Estação Ferroviária',
    codex: [2, 3],
    rule: 'anomaly',
    anomalyDeck: 'Fissura Temporal',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'Gazeta de Arkham',
      'Praça da Independência',
      'Lanchonete da Velma',
      'Ilha Não Visitada',
      'Caverna Negra',
    ],
    startingMonsters: [
      { guid: '4c30d7', spot: 'Praça da Independência' },
      { guid: 'ac826e', spot: 'Caverna Negra' },
    ],
    startingTokens: [],
    useBaseGameDecks: true,
    extraSpots: { 'O Futuro': [18, 5, 'futuro'] },
  },
  feast_for_umordhoth: {
    id: 'feast_for_umordhoth',
    bookId: 'banquete-para-umordhoth',
    name: 'Banquete para Umôrdhoth',
    expansion: 'Jogo Base',
    sheetTts: 40401,
    sheetKey: 'cenario-feast_for_umordhoth',
    initial: 'Armazém',
    codex: [1, 10, 11],
    rule: 'outbreak',
    anomalyDeck: null,
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'La Bella Luna',
      'Delegacia de Polícia',
      'Cemitério',
      'Morro do Carrasco',
      'Sociedade Histórica',
    ],
    startingMonsters: [
      { tts: 954300, spot: 'A Vedra Botica de Magia' },
      { tts: 954700, spot: 'Caverna Negra' },
    ],
    startingTokens: [],
    monsterDeck: [952800, 953400, 954300, 954800, 954300, 954800, 955700, 954000, 955700, 953200, 954700, 954700, 953600, 954100, 953300],
    setAsideMonsters: {
      adoradores: [953100, 953500, 953800, 952200, 952000, 953900],
    },
    mapDef: {
      shiftX: -9.2,
      districts: [
        ['zona_leste', -3.99, 11.44, 90],
        ['ribeira', 9.17, 3.81, 90],
        ['centro', -4.02, -3.78, 90],
        ['zona_sul', 22.44, 11.35, 90],
        ['cidade_alta', 22.38, -3.87, 90],
      ],
      roads: [
        ['bridge_1', 2.61, 7.57, 210],
        ['bridge_2', 2.59, 0.01, 330],
        ['scenic_1', 15.80, -0.01, 30],
        ['scenic_2', 22.38, 3.74, 90],
        ['residential_1', -3.97, 3.82, 90],
        ['residential_2', 15.81, 7.55, 150],
      ],
    },
  },
  veil_of_twilight: {
    id: 'veil_of_twilight',
    bookId: 'veu-do-crepusculo',
    name: 'Véu do Crepúsculo',
    expansion: 'Jogo Base',
    sheetTts: 40402,
    sheetKey: 'cenario-veil_of_twilight',
    initial: 'Pensão da Ma',
    codex: [2, 20, 21],
    rule: 'anomaly',
    anomalyDeck: 'Realidade Fragmentada',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'Estação Ferroviária',
      'Prédio de Ciências',
      'Cemitério',
      'Morro do Carrasco',
      'Pensão da Ma',
    ],
    startingMonsters: [
      { tts: 954400, spot: 'Armazém' },
      { tts: 955300, spot: 'A Vedra Botica de Magia' },
    ],
    startingTokens: [
      { type: 'Branco', scar: true, healed: false, spot: 'Caverna Negra' },
    ],
    monsterDeck: [954400, 955300, 955500, 952600, 955500, 953700, 954400, 955300, 954200, 954200, 955600, 955600],
    setAsideMonsters: {
      loja: [955400, 955900, 955400, 955900, 951700, 954600, 954600],
    },
    mapDef: {
      shiftX: 0,
      districts: [
        ['zona_norte', -15.23, 10.03, 120],
        ['ribeira', 0.06, 10.03, 120],
        ['zona_sul', 15.32, 10.04, 120],
        ['universidade_do_miskatonic', -7.66, -3.19, 120],
        ['cidade_alta', 7.63, -3.24, 120],
      ],
      roads: [
        ['bridge_1', -7.58, 10.04, 180],
        ['scenic_1', -3.79, 3.43, 120],
        ['scenic_2', -0.02, -3.21, 180],
        ['residential_1', 7.70, 10.02, 180],
        ['residential_2', 11.47, 3.39, 120],
      ],
    },
  },
  echoes_of_the_deep: {
    id: 'echoes_of_the_deep',
    bookId: 'ecos-das-profundezas',
    name: 'Ecos das Profundezas',
    expansion: 'Jogo Base',
    sheetTts: 40400,
    sheetKey: 'cenario-echoes_of_the_deep',
    initial: 'Observatório',
    codex: [2, 29, 30],
    rule: 'anomaly',
    anomalyDeck: 'Invasão de Pesadelos',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'Estação Ferroviária',
      'La Bella Luna',
      'Ilha Não Visitada',
      'Docas do Rio',
      'Cemitério',
    ],
    startingMonsters: [
      { tts: 955800, spot: 'Clube do Tique-Taque' },
      { tts: 954900, spot: 'Caverna Negra' },
    ],
    startingTokens: [],
    monsterDeck: [955800, 955200, 951900, 952100, 955000, 955000, 954900, 954900, 951800, 955200, 955800, 952700, 954500, 954500, 954700, 954700],
    setAsideMonsters: {},
    mapDef: {
      shiftX: 0,
      districts: [
        ['centro', -7.58, 10.45, 120],
        ['ribeira', 7.63, 10.39, 120],
        ['zona_norte', -15.31, -2.64, 120],
        ['distrito_comercial', -0.05, -2.65, 120],
        ['universidade_do_miskatonic', 15.15, -2.73, 120],
      ],
      roads: [
        ['bridge_1', 0.03, 10.42, 180],
        ['residential_1', -11.39, 3.90, 120],
        ['residential_2', -7.63, -2.65, 180],
        ['residential_3', 3.80, 3.87, 120],
        ['scenic_1', 7.54, -2.73, 180],
        ['scenic_2', 11.38, 3.83, 240],
      ],
    },
  },
  shots_in_the_dark: {
    id: 'shots_in_the_dark',
    bookId: 'tiros-na-escuridao',
    name: 'Tiros na Escuridão',
    expansion: 'Noites em Arkham',
    sheetTts: 27300,
    sheetKey: 'cenario-shots_in_the_dark',
    initial: 'Delegacia de Polícia',
    codex: [1, 41, 42, 43],
    rule: 'outbreak',
    anomalyDeck: null,
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'La Bella Luna',
      'Bar do Hibb',
      'Cemitério',
      'Botica de Curiosidades',
      'Docas do Rio',
    ],
    startingMonsters: [
      { tts: 24100, spot: 'Estação Ferroviária' },
      { tts: 24600, spot: 'Caverna Negra' },
    ],
    startingTokens: [
      { type: 'Vermelho', stronghold: 'obannion', spot: 'La Bella Luna' },
      { type: 'Azul', stronghold: 'sheldon', spot: 'Docas do Rio' },
    ],
    monsterDeck: [23500, 24100, 954800, 954800, 24600, 954500, 954500, 954300, 954300, 953600, 954100, 23700],
    setAsideMonsters: {
      obannion: [24300, 24400, 24300, 24400, 24800],
      sheldon: [23600, 23600, 24700, 24700, 23900],
    },
    extraSpecials: [43800, 44600],
    mapDef: {
      shiftX: 0,
      districts: [
        ['centro', -15.02, 10.30, 120],
        ['zona_leste', 0.19, 10.28, 120],
        ['ribeira', 15.41, 10.24, 120],
        ['zona_norte', -7.46, -2.87, 120],
        ['distrito_comercial', 7.78, -3.00, 120],
      ],
      roads: [
        ['scenic_1', -11.23, 3.69, 240],
        ['scenic_2', 11.60, 3.61, 300],
        ['residential_1', -7.41, 10.28, 180],
        ['residential_2', -3.64, 3.71, 120],
        ['bridge_1', 4.00, 3.68, 240],
        ['bridge_2', 7.78, 10.28, 180],
      ],
    },
  },
  silence_of_tsathoggua: {
    id: 'silence_of_tsathoggua',
    bookId: 'o-silencio-de-tsathoggua',
    name: 'O Silêncio de Tsathoggua',
    expansion: 'Noites em Arkham',
    sheetTts: 27400,
    sheetKey: 'cenario-silence_of_tsathoggua',
    initial: 'Biblioteca Orne',
    codex: [2, 53, 54],
    rule: 'anomaly',
    anomalyDeck: 'Yuggoth Emergente',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'Botica de Curiosidades',
      'Caverna Negra',
      'Ilha Não Visitada',
      'Prédio de Ciências',
      'Morro do Carrasco',
    ],
    startingMonsters: [
      { tts: 24200, spot: 'Ilha Não Visitada' },
      { tts: 954500, spot: 'Caverna Negra' },
    ],
    startingTokens: [],
    monsterDeck: [24900, 24500, 24900, 24000, 24000, 955600, 955600, 953300, 954500, 954500, 24200, 24200, 953600, 23800, 23700],
    setAsideMonsters: {},
    mapDef: {
      shiftX: -3.9,
      districts: [
        ['zona_norte', -14.30, 2.60, 110],
        ['distrito_comercial', -0.56, 4.97, 110],
        ['ribeira', 4.25, 18.06, 110],
        ['universidade_do_miskatonic', 13.19, 7.34, 110],
        ['cidade_alta', 22.16, -3.39, 110],
      ],
      roads: [
        ['scenic_1', 17.68, 1.96, 230],
        ['bridge_1', -7.42, 3.80, 170],
        ['bridge_2', 6.34, 6.14, 170],
        ['residential_1', 1.86, 11.51, 290],
        ['residential_2', 8.71, 12.72, 230],
      ],
    },
  },
  bound_to_serve: {
    id: 'bound_to_serve',
    bookId: 'obrigados-a-servir',
    name: 'Obrigados a Servir',
    expansion: 'Segredos da Ordem',
    sheetTts: 93200,
    sheetKey: 'cenario-bound_to_serve',
    initial: 'A Casa da Bruxa',
    codex: [2, 121],
    rule: 'anomaly',
    anomalyDeck: 'Almas Perdidas',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'Praça da Independência',
      'Caverna Negra',
      'Funerária Duterte',
      'Sociedade Histórica',
      'Ilha Não Visitada',
      'Morro do Carrasco',
    ],
    startingMonsters: [
      { tts: 92200, spot: 'Praça da Independência' },
      { tts: 91700, spot: 'Morro do Carrasco' },
    ],
    startingTokens: [],
    monsterDeck: [91500, 91600, 91700, 92100, 92200, 92300, 92400, 92500, 955700, 955700, 92600, 92600, 952900, 952600, 952300],
    setAsideMonsters: {
      loja: [955900, 955900, 954600, 954600, 955400, 955400, 951700, 92800, 91900, 91800],
    },
    extraSpecials: [90800],
    mapDef: {
      shiftX: 0.6,
      districts: [
        ['centro', -20.43, 3.86, 90],
        ['ribeira', -7.16, 11.41, 90],
        ['distrito_comercial', -7.22, -3.81, 90],
        ['french_hill', 6.04, 3.77, 90],
        ['zona_sul', 19.26, 11.36, 90],
        ['cidade_alta', 19.20, -3.99, 90],
      ],
      roads: [
        ['residential_1', -0.55, 7.57, 210],
        ['residential_2', -0.59, 0.01, 150],
        ['residential_3', 12.64, 7.55, 150],
        ['scenic_1', 19.20, 3.71, 270],
        ['scenic_2', 12.63, -0.09, 210],
        ['bridge_1', -13.78, 7.63, 150],
        ['bridge_2', -13.82, 0.02, 210],
      ],
      specialTiles: [
        {
          tag: 'witch_house',
          guid: '780269',
          label: 'A Casa da Bruxa',
          space: 'A Casa da Bruxa',
          deck: 'witch_house',
          parentDistrict: 'french_hill',
          ttsX: 6.04,
          ttsZ: 10.87,
          ttsAngle: 180,
          w: 6.2,
          h: 5.14,
          connectTo: ['Jardins de Bayfriar', 'Funerária Duterte'],
        },
      ],
    },
  },
  dead_cry_out: {
    id: 'dead_cry_out',
    bookId: 'o-lamento-dos-mortos',
    name: 'O Lamento dos Mortos',
    expansion: 'Segredos da Ordem',
    sheetTts: 560000,
    sheetKey: 'cenario-dead_cry_out',
    initial: 'Estação Ferroviária',
    codex: [1, 135, 136, 137],
    rule: 'outbreak',
    anomalyDeck: null,
    mythCounts: [4, 2, 2, 2, 1, 1, 2],
    startingDoom: [
      'Estação Ferroviária',
      'Delegacia de Polícia',
      'Funerária Duterte',
      'Sociedade Histórica',
      'A Vedra Botica de Magia',
      'Biblioteca Orne',
      'Vale de Pnath',
    ],
    startingMonsters: [
      { tts: 954300, spot: 'Igreja Sul' },
      { tts: 92600, spot: 'Jardins de Bayfriar' },
    ],
    startingBystanders: [
      'Biblioteca Orne',
      'Hospital de Sta. Maria',
      'Loja do Crepúsculo Prateado',
    ],
    startingTokens: [],
    monsterDeck: [92600, 92600, 91200, 91400, 92000, 92000, 91100, 954300, 954300, 92700, 952400, 952800, 91500, 91600, 91700, 955700, 955700, 91300, 954100],
    setAsideMonsters: {},
    mapDef: {
      shiftX: -11.15,
      districts: [
        ['zona_norte', 4.80, 18.21, 180],
        ['zona_leste', 17.44, 18.21, 180],
        ['universidade_do_miskatonic', -1.55, 7.36, 180],
        ['french_hill', 23.76, 7.36, 180],
        ['cidade_alta', 4.68, -3.64, 180],
        ['zona_sul', 17.35, -3.64, 180],
        ['underworld', 11.15, 7.36, 180],
      ],
      roads: [
        ['bridge_1', 20.62, 12.77, 240],
        ['bridge_2', 1.61, 12.77, 120],
        ['residential_1', 11.15, 18.22, 180],
        ['residential_2', 11.00, -3.62, 180],
        ['scenic_1', 1.57, 1.88, 240],
        ['scenic_2', 20.54, 1.87, 120],
      ],
      specialTiles: [
        {
          tag: 'hidden_path',
          guid: '7b6a3a',
          label: 'Caminho Oculto',
          space: 'Caminho Oculto',
          deck: 'umbrais',
          ttsX: 11.09,
          ttsZ: 14.24,
          ttsAngle: 180,
          w: 3.9,
          h: 5.58,
          connectTo: ['Estação Ferroviária', 'Delegacia de Polícia', 'Cidade dos Gugs'],
        },
        {
          tag: 'portal',
          guid: '41028f',
          label: 'Portal Decrépito',
          space: 'Portal Decrépito',
          deck: 'umbrais',
          ttsX: 7.85,
          ttsZ: 1.69,
          ttsAngle: 210,
          w: 4.1,
          h: 4.46,
          connectTo: ['A Vedra Botica de Magia', 'Morro do Carrasco', 'Vale de Pnath'],
        },
      ],
    },
  },
  key_and_the_gate: {
    id: 'key_and_the_gate',
    bookId: 'a-chave-e-o-portal',
    name: 'A Chave e o Portal',
    expansion: 'Segredos da Ordem',
    sheetTts: 991400,
    sheetKey: 'cenario-key_and_the_gate',
    initial: 'Loja do Crepúsculo Prateado',
    codex: [2, 150, 151],
    rule: 'anomaly',
    anomalyDeck: 'Realidade Fragmentada',
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    startingDoom: [
      'A Inominável',
      'Docas do Rio',
      'Cemitério',
      'Morro do Carrasco',
      'Jardins de Bayfriar',
      'Bar do Hibb',
    ],
    startingMonsters: [
      { tts: 954200, spot: 'Morro do Carrasco' },
      { tts: 92700, spot: 'Cemitério' },
    ],
    startingTokens: [],
    monsterDeck: [954400, 954400, 952600, 953700, 955500, 955500, 955300, 955300, 954200, 954200, 92700, 92400, 92500, 92100, 92200, 92300, 953000, 91400, 91200, 91300, 953300, 91100],
    setAsideMonsters: {},
    setAsideEvents: [102500, 98300, 98400, 98500],
    mapDef: {
      shiftX: -17.8,
      districts: [
        ['distrito_comercial', 11.59, 15.19, 240],
        ['ribeira', 24.19, 15.19, 240],
        ['cidade_alta', 5.24, 4.33, 240],
        ['french_hill', 17.83, 4.33, 240],
        ['zona_leste', 30.46, 4.28, 240],
        ['underworld', 23.80, -6.08, 240],
      ],
      roads: [
        ['residential_1', 8.43, 9.76, 120],
        ['residential_2', 21.01, 9.75, 120],
        ['bridge_1', 24.14, 4.33, 180],
        ['bridge_2', 27.32, 9.72, 240],
        ['scenic_1', 11.54, 4.34, 180],
        ['scenic_2', 17.91, 15.21, 180],
      ],
      specialTiles: [
        {
          tag: 'unnamable',
          guid: '465f70',
          label: 'A Inominável',
          space: 'A Inominável',
          deck: 'unnamable',
          parentDistrict: 'distrito_comercial',
          ttsX: 8.58,
          ttsZ: 20.54,
          ttsAngle: 150,
          w: 6.1,
          h: 5.03,
          connectTo: ['Docas do Rio'],
        },
        {
          tag: 'portal',
          guid: '41028f',
          label: 'Portal Decrépito',
          space: 'Portal Decrépito',
          deck: 'umbrais',
          ttsX: 20.67,
          ttsZ: -0.73,
          ttsAngle: 330,
          w: 4.1,
          h: 4.46,
          connectTo: ['Loja do Crepúsculo Prateado', 'Funerária Duterte', 'Cidade dos Gugs'],
          optional: true,
        },
      ],
    },
  },
  tyrants_of_ruin: {
    id: 'tyrants_of_ruin',
    bookId: 'tiranos-da-ruina',
    name: 'Tiranos da Ruína',
    expansion: 'Sob Ondas Tenebrosas',
    sheetTts: 59500,
    sheetKey: 'cenario-tyrants_of_ruin',
    initial: 'Hospedaria Gilman',
    codex: [61, 62, 63],
    rule: 'terror',
    anomalyDeck: null,
    terrorDeck: 'Fartura Frenética',
    mythCounts: [3, 2, 2, 2, 1, 1, 2],
    mythTerror: 1,
    startingDoom: [
      'Botica de Curiosidades',
      'Bar do Hibb',
      'Ordem Esotérica de Dagon',
      'Ponta do Falcão',
      'Biblioteca Orne',
      'Igreja Sul',
    ],
    startingMonsters: [
      { tts: 951400, spot: 'Bar do Hibb' },
      { tts: 950700, spot: 'Recife do Diabo' },
    ],
    startingTokens: [],
    monsterDeck: [951800, 955800, 954900, 954900, 955000, 955000, 952100, 955800, 951900, 955200, 955200, 950900, 950700, 950700, 951400, 951400, 954400, 954400, 955600, 955600],
    setAsideMonsters: {},
    mapDef: {
      shiftX: -10,
      districts: [
        ['zona_norte', -14.95, 9.61, 180],
        ['zona_leste', -0.82, 9.62, 180],
        ['universidade_do_miskatonic', -7.93, -2.56, 180],
        ['zona_sul', 6.12, -2.58, 180],
        ['village', 19.44, 7.07, 180],
        ['shore', 35.35, 7.10, 180],
      ],
      roads: [
        ['bridge_1', -11.48, 3.51, 60],
        ['bridge_2', -4.40, 3.55, 120],
        ['residential_1', -0.87, -2.57, 180],
        ['residential_2', -7.88, 9.59, 180],
        ['scenic_1', 2.64, 3.55, 240],
        ['scenic_2', 27.39, 7.10, 180, { connectDistricts: ['village', 'shore'] }],
      ],
      specialTiles: [
        {
          tag: 'devil_reef',
          guid: '1861ac',
          label: 'Recife do Diabo',
          space: 'Recife do Diabo',
          deck: 'devil_reef',
          parentDistrict: 'shore',
          ttsX: 39.05,
          ttsZ: 13.59,
          ttsAngle: 210,
          w: 6.2,
          h: 5.05,
          connectTo: ['Refinaria Marsh', 'Ponta do Falcão'],
        },
      ],
      travelRoutes: [
        { tag: 'car_1', type: 'car', label: 'Estrada Rural (Zona Norte)', district: 'zona_norte', ttsX: -18.20, ttsZ: 15.31, ttsAngle: 150, connectTo: ['Gazeta de Arkham', 'Botica de Curiosidades'] },
        { tag: 'car_2', type: 'car', label: 'Estrada Rural (Zona Sul)', district: 'zona_sul', ttsX: 9.37, ttsZ: -8.23, ttsAngle: 330, connectTo: ['Sociedade Histórica'] },
        { tag: 'car_3', type: 'car', label: 'Estrada Rural (Innsmouth)', district: 'village', ttsX: 15.65, ttsZ: 0.59, ttsAngle: 30, connectTo: ['Cadeia de Innsmouth', 'Primeira Mercearia Nacional'] },
        { tag: 'ferry_1', type: 'ferry', label: 'Terminal de Balsas (Zona Leste)', district: 'zona_leste', ttsX: 2.45, ttsZ: 15.29, ttsAngle: 210, connectTo: ['Lanchonete da Velma', 'Bar do Hibb'] },
        { tag: 'ferry_2', type: 'ferry', label: 'Terminal de Balsas (Costa de Innsmouth)', district: 'shore', ttsX: 39.03, ttsZ: 0.57, ttsAngle: 330, connectTo: ['Hospedaria Gilman', 'Ponta do Falcão'] },
      ],
    },
  },
  the_pale_lantern: {
    id: 'the_pale_lantern',
    bookId: 'a-lanterna-fria',
    name: 'A Lanterna Fria',
    expansion: 'Sob Ondas Tenebrosas',
    sheetTts: 59400,
    sheetKey: 'cenario-the_pale_lantern',
    initial: 'Docas do Rio',
    codex: [2, 76, 87],
    rule: 'anomaly',
    anomalyDeck: 'Visões da Lua',
    terrorDeck: null,
    mythCounts: [3, 2, 2, 2, 1, 1, 3],
    mythTerror: 0,
    startingDoom: [
      'Praça da Independência',
      'Ilha Não Visitada',
      'Morro do Carrasco',
      'Colégio Hall',
      'Lar de São Erasmo',
    ],
    startingMonsters: [
      { tts: 951500, spot: 'Praça da Independência' },
      { tts: 951400, spot: 'Farol da Ponta Norte' },
    ],
    startingTokens: [],
    monsterDeck: [950300, 955300, 950800, 951400, 955100, 955100, 955100, 951600, 951500, 955300, 951400, 951300, 951600, 952400, 951000, 951100],
    setAsideMonsters: { declan: [950400] },
    mapDef: {
      shiftX: -2,
      districts: [
        ['centro', -20.02, 7.01, 90],
        ['distrito_comercial', -6.82, -0.66, 90],
        ['cidade_alta', 6.41, 6.87, 90],
        ['central', 23.21, -4.37, 90],
        ['harbor', 23.35, 10.81, 90],
      ],
      roads: [
        ['bridge_1', -13.41, 3.15, 210],
        ['residential_1', -0.22, 3.11, 150],
        ['scenic_1', 23.28, 3.20, 90, { connectDistricts: ['central', 'harbor'] }],
      ],
      specialTiles: [
        {
          tag: 'high_house',
          guid: '62269f',
          label: 'Insólita Casa Alta',
          space: 'Insólita Casa Alta',
          deck: 'high_house',
          // Exemplo de Sob Ondas Tenebrosas, p. 5, embora a peça encoste no Porto de Kingsport.
          parentDistrict: 'central',
          ttsX: 17.11,
          ttsZ: 14.40,
          ttsAngle: 120,
          w: 6.2,
          h: 5.23,
          connectTo: ['Farol da Ponta Norte'],
        },
      ],
      travelRoutes: [
        { tag: 'car_1', type: 'car', label: 'Estrada Rural (Centro)', district: 'centro', ttsX: -20.06, ttsZ: -0.19, ttsAngle: 0, connectTo: ['Manicômio de Arkham'] },
        { tag: 'car_2', type: 'car', label: 'Estrada Rural (Cidade Alta)', district: 'cidade_alta', ttsX: 6.41, ttsZ: -0.32, ttsAngle: 0, connectTo: ['A Vedra Botica de Magia', 'Morro do Carrasco'] },
        { tag: 'car_3', type: 'car', label: 'Estrada Rural (Kingsport)', district: 'harbor', ttsX: 29.55, ttsZ: 7.21, ttsAngle: 300, connectTo: ['Lar de São Erasmo', 'O Corda e Âncora'] },
        { tag: 'train_1', type: 'train', label: 'Plataforma de Trem (Distrito Comercial)', district: 'distrito_comercial', ttsX: -6.83, ttsZ: 6.44, ttsAngle: 180, connectTo: ['Ilha Não Visitada', 'Clube do Tique-Taque'] },
        { tag: 'train_2', type: 'train', label: 'Plataforma de Trem (Kingsport)', district: 'central', ttsX: 16.99, ttsZ: -0.79, ttsAngle: 120, connectTo: ['Hospital Congregacional', 'Botica de Curiosidades do Neil'] },
      ],
    },
  },
  ithaquas_children: {
    id: 'ithaquas_children',
    bookId: 'filhos-de-ithaqua',
    name: 'Filhos de Ithaqua',
    expansion: 'Sob Ondas Tenebrosas',
    sheetTts: 59300,
    sheetKey: 'cenario-ithaquas_children',
    initial: 'Lanchonete da Velma',
    codex: [61, 91],
    rule: 'terror',
    anomalyDeck: null,
    terrorDeck: 'Cidade Congelada',
    mythCounts: [3, 2, 2, 2, 1, 1, 2],
    mythTerror: 1,
    startingDoom: [
      'Refinaria Marsh',
      'Hospital Congregacional',
      'Colégio Hall',
      'Manicômio de Arkham',
      'Caverna Negra',
      'Bar do Hibb',
      'Estação Ferroviária',
      'Igreja Sul',
    ],
    startingMonsters: [
      { tts: 952900, spot: 'Hospedaria Gilman' },
    ],
    startingTokens: [],
    monsterDeck: [953700, 950500, 951000, 955500, 955500, 950100, 951600, 952900, 951200, 952600, 950100, 954400, 951600, 951200, 954400, 952500],
    setAsideMonsters: {},
    extraSpecials: [62308],
    mapDef: {
      shiftX: 0,
      districts: [
        ['shore', -18.21, 9.36, 150],
        ['central', -22.29, -3.48, 150],
        ['centro', -1.63, 9.22, 150],
        ['ribeira', 10.32, 2.17, 150],
        ['zona_leste', 22.34, 9.06, 150],
        ['zona_norte', -1.71, -4.60, 150],
        ['zona_sul', 22.28, -4.87, 150],
      ],
      roads: [
        ['residential_1', 16.35, 5.62, 150],
        ['residential_2', 16.31, -1.33, 210],
        ['bridge_1', 4.33, 5.68, 210],
        ['bridge_2', 4.30, -1.23, 150],
        ['scenic_1', -1.68, 2.29, 270],
        ['scenic_2', 22.32, 2.10, 270],
      ],
      travelRoutes: [
        { tag: 'car_1', type: 'car', label: 'Estrada Rural (Innsmouth)', district: 'shore', ttsX: -24.46, ttsZ: 5.80, ttsAngle: 60, connectTo: ['Refinaria Marsh', 'Hospedaria Gilman'] },
        { tag: 'car_2', type: 'car', label: 'Estrada Rural (Kingsport)', district: 'central', ttsX: -16.06, ttsZ: 0.15, ttsAngle: 240, connectTo: ['Botica de Curiosidades do Neil'] },
        { tag: 'car_3', type: 'car', label: 'Estrada Rural (Centro)', district: 'centro', ttsX: -1.55, ttsZ: 15.78, ttsAngle: 180, connectTo: ['Praça da Independência'] },
        { tag: 'car_4', type: 'car', label: 'Estrada Rural (Zona Sul)', district: 'zona_sul', ttsX: 27.95, ttsZ: -8.20, ttsAngle: 300, connectTo: ['Sociedade Histórica'] },
        { tag: 'train_1', type: 'train', label: 'Plataforma de Trem (Kingsport)', district: 'central', ttsX: -28.51, ttsZ: -6.97, ttsAngle: 60, connectTo: ['Hospital Congregacional', 'Colégio Hall'] },
        { tag: 'train_2', type: 'train', label: 'Plataforma de Trem (Zona Norte)', district: 'zona_norte', ttsX: 3.90, ttsZ: -7.89, ttsAngle: 300, connectTo: ['Estação Ferroviária'] },
        { tag: 'ferry_1', type: 'ferry', label: 'Terminal de Balsas (Innsmouth)', district: 'shore', ttsX: -12.04, ttsZ: 12.98, ttsAngle: 240, connectTo: ['Ponta do Falcão'] },
        { tag: 'ferry_2', type: 'ferry', label: 'Terminal de Balsas (Zona Leste)', district: 'zona_leste', ttsX: 27.98, ttsZ: 12.37, ttsAngle: 240, connectTo: ['Bar do Hibb'] },
      ],
    },
  },
  dreams_of_rlyeh: {
    id: 'dreams_of_rlyeh',
    bookId: 'sonhos-de-r-lyeh',
    name: "Sonhos de R'lyeh",
    expansion: 'Sob Ondas Tenebrosas',
    sheetTts: 59200,
    sheetKey: 'cenario-dreams_of_rlyeh',
    initial: 'Hospital de Sta. Maria',
    codex: [1, 106, 107],
    rule: 'outbreak',
    anomalyDeck: null,
    terrorDeck: null,
    mythCounts: [3, 2, 2, 2, 1, 1, 1],
    mythTerror: 0,
    startingDoom: [
      'Caverna Negra',
      'Biblioteca Orne',
      'Morro do Carrasco',
      'Sociedade Histórica',
    ],
    startingMonsters: [
      { tts: 950600, spot: 'A Vedra Botica de Magia' },
      { tts: 950100, spot: 'Cemitério' },
    ],
    startingTokens: [],
    monsterDeck: [951600, 951600, 950700, 950700, 950600, 950600, 950100, 950100, 950200, 952700, 951800, 955200, 955200, 951900, 954500, 954500, 952900],
    setAsideMonsters: {},
    setAsideEvents: [990700, 990701, 990702, 990703, 990812, 990813, 990814, 990815, 990904, 990905, 990906, 990907, 991008, 991009, 991010, 991011],
    innsmouthEvents: [990904, 990905, 990906, 990907, 991008, 991009, 991010, 991011],
    kingsportEvents: [990700, 990701, 990702, 990703, 990812, 990813, 990814, 990815],
    mapDef: {
      shiftX: -6,
      districts: [
        ['universidade_do_miskatonic', -3.21, 11.21, 180],
        ['ribeira', 11.39, 11.21, 180],
        ['cidade_alta', 4.10, -1.42, 180],
        ['zona_sul', 18.66, -1.44, 180],
        ['village', -25.23, -1.11, 180, { optional: true, rlyehGroup: 'innsmouth' }],
        ['shore', -9.89, -1.22, 180, { optional: true, rlyehGroup: 'innsmouth' }],
        ['central', 26.60, 10.48, 180, { optional: true, rlyehGroup: 'kingsport' }],
        ['harbor', 34.21, -2.88, 180, { optional: true, rlyehGroup: 'kingsport' }],
      ],
      roads: [
        ['residential_1', 4.09, 11.21, 180],
        ['residential_2', 0.44, 4.86, 240],
        ['residential_3', 15.00, 4.89, 240],
        ['scenic_1', 11.39, -1.42, 180],
        ['scenic_innsmouth', -17.56, -1.18, 180, { optional: true, rlyehGroup: 'innsmouth', label: 'Rua Arborizada (Innsmouth)', connectDistricts: ['village', 'shore'] }],
        ['scenic_kingsport', 30.38, 3.73, 240, { optional: true, rlyehGroup: 'kingsport', label: 'Rua Arborizada (Kingsport)', connectDistricts: ['central', 'harbor'] }],
      ],
      travelRoutes: [
        { tag: 'ferry_1', type: 'ferry', label: 'Terminal de Balsas (Zona Sul)', district: 'zona_sul', ttsX: 22.10, ttsZ: -7.38, ttsAngle: 330, connectTo: ['Sociedade Histórica'] },
        { tag: 'car_1', type: 'car', label: 'Estrada Rural (Universidade)', district: 'universidade_do_miskatonic', ttsX: -10.07, ttsZ: 11.22, ttsAngle: 90, connectTo: ['Biblioteca Orne'] },
        { tag: 'train_1', type: 'train', label: 'Plataforma de Trem (Cidade Alta)', district: 'cidade_alta', ttsX: 0.67, ttsZ: -7.36, ttsAngle: 30, connectTo: ['A Vedra Botica de Magia'] },
        { tag: 'car_117', type: 'car', label: 'Estrada Rural (Innsmouth)', district: 'village', ttsX: -28.90, ttsZ: -7.27, ttsAngle: 30, connectTo: ['Cadeia de Innsmouth', 'Primeira Mercearia Nacional'], optional: true, rlyehGroup: '117' },
        { tag: 'ferry_119', type: 'ferry', label: 'Terminal de Balsas (Innsmouth)', district: 'shore', ttsX: -6.33, ttsZ: -7.45, ttsAngle: 330, connectTo: ['Hospedaria Gilman', 'Ponta do Falcão'], optional: true, rlyehGroup: '119' },
        { tag: 'train_118', type: 'train', label: 'Plataforma de Trem (Kingsport)', district: 'central', ttsX: 30.21, ttsZ: 16.66, ttsAngle: 210, connectTo: ['Botica de Curiosidades do Neil', 'Hospital Congregacional'], optional: true, rlyehGroup: '118' },
        { tag: 'ferry_120', type: 'ferry', label: 'Terminal de Balsas (Kingsport)', district: 'harbor', ttsX: 41.39, ttsZ: -2.88, ttsAngle: 270, connectTo: ['Farol da Ponta Norte', 'O Corda e Âncora'], optional: true, rlyehGroup: '120' },
      ],
    },
  },
}

export const ADORADOR_TTS = new Set([953100, 953500, 953800, 952200, 952000, 953900])
export const LODGE_TTS = new Set([955400, 955900, 951700, 954600, 91800, 91900, 92800])
export const SPIRIT_TTS = new Set([91500, 91600, 91700, 92100, 92200, 92300, 92400, 92500])
export const DEEP_ONE_TTS = new Set([951800, 955800, 954900, 955000, 952100, 951900, 955200, 950900, 950700])
export const MOON_BEAST_TTS = new Set([950300, 950800, 951300])
export const THRALL_TTS = new Set([954400, 955300, 951000, 953700, 950500, 955500, 951200, 952600])
export const OBANNION_TTS = new Set([24100, 24300, 24400, 24800])
export const SHELDON_TTS = new Set([24600, 23600, 24700, 23900])
export const SERVITOR_TTS = new Set([23900, 24800])
export const ABERRATION_TTS = new Set([24000, 953300, 955600])
export const FORMLESS_TTS = new Set([24500, 24900])
export const EPIC_TTS = {
  19: 590913,
  28: 590922,
  39: 590933,
  40: 590934,
  60: 27100,
  74: 51013,
  75: 51014,
  89: 51028,
  104: 51043,
  105: 51044,
  145: 78000,
  146: 78200,
}
export const EPIC_SET = new Set(Object.values(EPIC_TTS))
export const BANQUET_CLUE_CARDS = {
  980300: { number: 13, nb: 'centro', monsterTts: 952200, name: 'Drew, O Homem-Lobo', spot: null, engage: true },
  980200: { number: 14, nb: 'zona_leste', monsterTts: 953800, name: 'Billy Cooper', spot: 'Delegacia de Polícia', engage: false },
  980100: { number: 15, nb: 'ribeira', monsterTts: 953500, name: 'Herman Collins', spot: 'Cemitério', engage: false },
  980000: { number: 16, nb: 'cidade_alta', monsterTts: 952000, name: 'Ruth Turner', spot: 'Hospital de Sta. Maria', engage: false },
  979900: { number: 17, nb: 'zona_sul', monsterTts: 953900, name: 'Alma Hill', spot: 'Sociedade Histórica', engage: false },
}
export const ECHOES_LINKS = {
  32: { tts: 590926, nb: 'ribeira', skill: 'Força', mod: -2 },
  33: { tts: 590927, nb: 'centro', skill: 'Observação', mod: -2 },
  34: { tts: 590928, nb: 'zona_norte', skill: 'Influência', mod: -2 },
  35: { tts: 590929, nb: 'universidade_do_miskatonic', skill: 'Determinação', mod: -2 },
}

export const DEAD_PHYLACTERY_CARDS = {
  78300: { number: 147, match: 'Cidade dos Gugs' },
  78400: { number: 148, match: 'Criptas de Zin' },
  78500: { number: 149, match: 'Vale de Pnath' },
}
export const KEY_ELDER_CARDS = {
  567100: { number: 161, nb: 'zona_leste' },
  101800: { number: 162, nb: 'french_hill' },
  567000: { number: 163, nb: 'distrito_comercial' },
  566900: { number: 164, nb: 'ribeira' },
  566800: { number: 165, nb: 'cidade_alta' },
}

export const BASE_DISTRICT_LABELS = {
  ...Object.fromEntries(Object.entries(DISTRICTS).map(([tag, d]) => [tag, d.label])),
  witch_house: 'A Casa da Bruxa',
  unnamable: 'A Inominável',
  umbrais: 'Os Umbrais',
  high_house: 'Insólita Casa Alta',
  devil_reef: 'Recife do Diabo',
  rotas_viagem: 'Rotas de Viagem',
  terrores: 'Baralho de Terrores',
}

export function loadScenarioCatalog(baseCatalog) {
  const book = readJSON('private/biblioteca/biblioteca.json')
  const scenarios = {}
  const allSpots = {}

  for (const [id, spec] of Object.entries(SCENARIO_SPECS)) {
    const bookScen = book.scenarios[spec.bookId]
    const map = spec.useBaseGameDecks
      ? {
          tiles: structuredClone(baseCatalog.tiles),
          spots: structuredClone(baseCatalog.spots),
          locs: structuredClone(baseCatalog.locs),
          adjacent: structuredClone(baseCatalog.adjacent),
          travelMeta: {},
          expandedParent: {},
        }
      : buildMap(spec.mapDef)

    // Marcar underworld como opcional em key_and_the_gate até #153
    if (id === 'key_and_the_gate') {
      const uw = map.tiles.find(t => t.tag === 'underworld')
      if (uw) uw.optional = true
    }

    for (const [s, coords] of Object.entries(map.spots)) {
      allSpots[s] ??= coords
    }

    scenarios[id] = {
      id,
      name: spec.name,
      expansion: spec.expansion || 'Jogo Base',
      story: bookScen?.setup?.story || '',
      initial: spec.initial,
      codex: [...spec.codex],
      rule: spec.rule,
      anomalyDeck: spec.anomalyDeck,
      terrorDeck: spec.terrorDeck || null,
      mythTerror: spec.mythTerror || 0,
      reckoningText: bookScen?.setup?.reckoning_text || '',
      setupNotes: bookScen?.setup?.setup_notes || '',
      districts: map.tiles.filter(t => t.model === 'district.obj').map(t => t.label),
      map,
    }
  }

  return { scenarios, allSpots }
}
