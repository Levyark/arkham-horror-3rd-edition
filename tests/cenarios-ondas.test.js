import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { lobby, join, apply, view, catalog } from '../server/engine.js'
import { store as openStore } from '../server/store.js'
import { SCENARIO_SPECS } from '../server/scenarios-data.js'
import { scripts } from '../server/library.js'
import { expansionSection } from '../server/programs.js'
import { mapOf, districtOf, cityOf } from '../server/scenario.js'

const ALL_IDS = Object.keys(SCENARIO_SPECS)

function createRoom(scenario, heroes = ['stella-clark', 'silas-marsh']) {
  let g = lobby('ONDAS', scenario)
  for (let i = 0; i < heroes.length; i++) join(g, 'J' + (i + 1))
  g.players.forEach((p, i) => { p.hero = heroes[i] })
  g = apply(g, 0, { a: 'start', expanded: true })
  return drainQuestions(g)
}

function findCodex(g, n) {
  return view(g, 0).table.find(c => c.zone === 'Códice' && c.name === String(n))
}

function drainQuestions(g, pick = () => '0') {
  let guard = 0
  while (g.question && guard++ < 40) {
    const q = g.question
    const val = typeof pick === 'function' ? pick(q) : pick
    const opt = q.options?.find(([k]) => k === val)?.[0] ?? q.options?.[0]?.[0]
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, value: opt })
  }
  return g
}

test('Compilação limpa de todos os encontros de Terror (24) e Rotas de Viagem (8)', () => {
  let terrorCount = 0
  let travelCount = 0
  for (const [tts, c] of Object.entries(scripts)) {
    if (c.deck === 'Terror - Fartura Frenética' || c.deck === 'Terror - Cidade Congelada') {
      terrorCount++
      for (const amt of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const steps = expansionSection(Number(tts), 'Terror', amt)
        assert.ok(Array.isArray(steps) && steps.length > 0, `Terror ${tts} falhou na faixa ${amt}`)
      }
    }
    if (c.deck === 'Vizinhança - Rotas de Viagem') {
      travelCount++
      for (const label of ['Estrada Rural', 'Terminal de Balsas', 'Plataforma de Trem']) {
        const steps = expansionSection(Number(tts), label, 0)
        assert.ok(Array.isArray(steps) && steps.length > 0, `Rota ${tts} falhou em ${label}`)
      }
    }
  }
  assert.equal(terrorCount, 24)
  assert.equal(travelCount, 8)
})

test('Invariantes data-driven e persistência SQLite isolada dos 13 cenários', () => {
  assert.equal(ALL_IDS.length, 13)
  const dir = mkdtempSync(pathJoin(tmpdir(), 'arkham-ondas-'))
  const dbPath = pathJoin(dir, 'test.sqlite')
  const db = openStore(dbPath)
  try {
    for (const sid of ALL_IDS) {
      const { room, token } = db.enter({ a: 'create', name: 'Host', scenario: sid })
      const started = apply(room.game, 0, { a: 'start', expanded: true })
      db.save(room, started)
      const v = view(started, 0)
      assert.equal(v.scenario, sid)
      const m = mapOf(started, catalog)
      assert.ok(Object.keys(m.locs).length >= 4, `${sid} sem bairros`)
      assert.ok(m.tiles.length >= 6, `${sid} sem tiles`)
      if (SCENARIO_SPECS[sid].terrorDeck) {
        assert.equal(started.piles.terrores.length, 12, `${sid} deveria ter 12 cartas de terror`)
        assert.ok(started.bag.includes(8), `${sid} deveria ter ficha do Mito 8 (Espalhar Terror)`)
      }
      assert.ok(token)
    }
    const db2 = openStore(dbPath)
    assert.ok(db2)
    db2.close?.()
  } finally {
    db.close?.()
    try { rmSync(dir, { recursive: true, force: true }) } catch {}
  }
})

test('Códice #61 (Terror) · limiar de 6 perdições + Vizinhança Expandida + Mito 8 + encontro + ação', () => {
  let g = createRoom('tyrants_of_ruin')
  assert.ok(findCodex(g, 61))
  const m = mapOf(g, catalog)
  assert.equal(districtOf('Recife do Diabo', m), 'shore')
  assert.equal(cityOf('Recife do Diabo', m), 'Innsmouth')

  // Zera perdições iniciais de shore/devil_reef para testar exatamente o gatilho de 6 perdições
  g.tokens = g.tokens.filter(t => districtOf(t.spot, m) !== 'shore')
  const beforeDoom = g.track.Perdição
  const beforeTerrorDeck = g.piles.terrores.length
  // 5 perdições em Costa de Innsmouth + 1 em Recife do Diabo (Vizinhança Expandida) = 6!
  for (let i = 0; i < 3; i++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Hospedaria Gilman' })
  for (let i = 0; i < 2; i++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Ponta do Falcão' })
  assert.equal(g.tokens.filter(t => t.type === 'Terror' && t.spot === 'shore').length, 0)
  g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Recife do Diabo' })
  assert.ok(g.question, 'deve perguntar qual espaço de Costa de Innsmouth limpar')
  g = drainQuestions(g, () => 'Hospedaria Gilman')
  assert.equal(g.track.Perdição, beforeDoom + 1)
  assert.equal(g.tokens.filter(t => t.type === 'Terror' && t.spot === 'shore').length, 1)
  assert.equal(g.terrorAttached.shore.length, 1)
  assert.equal(g.piles.terrores.length, beforeTerrorDeck - 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Hospedaria Gilman').length, 0)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Recife do Diabo').length, 1)

  // Encontro de terror ocorre antes do encontro normal sem consumir p.encounter
  g.phase = 2; g.turn = 0; g.players[0].spot = 'Hospedaria Gilman'; g.players[0].encounter = false; g.players[0].terrorDone = false
  g.players[0].stats.Espólios = 1
  g = apply(g, 0, { a: 'encounter', hand: true })
  assert.ok(g.story?.terror, 'deve iniciar encontro de terror anexado')
  const terrorKeyBefore = g.story.id
  assert.ok(terrorKeyBefore)
  // Resolve manualmente para devolver ao fundo do baralho de terrores
  g = apply(g, 0, { a: 'storyManual' })
  assert.equal(g.story, null)
  // Encontro de terror via finish() normal devolve ao fundo e libera encontro normal:
  // Testa novamente com ficha do Mito 8 (Espalhar Terror)
  g.bag = [8]
  g.phase = 3; g.turn = 0; g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  assert.equal(g.lastMyth, 8)
  assert.equal(g.lastMythName, 'Espalhar Terror')

  // Baralho vazio -> +1 perdição na ficha do cenário
  const unstableNb = districtOf(view(g, 0).unstable[0], m)
  g.piles.terrores = []
  g.bag = [8]
  const doomBeforeEmpty = g.track.Perdição
  g = apply(g, 0, { a: 'myth' })
  assert.equal(g.track.Perdição, doomBeforeEmpty + 1)

  // Ação #61 · Organizar resistência (Influência)
  g.phase = 0; g.turn = 0; g.players[0].used = []; g.players[0].spot = 'Hospedaria Gilman'
  if (!g.tokens.some(t => t.type === 'Terror' && t.spot === 'shore')) {
    g.tokens.push({ id: 't61', type: 'Terror', spot: 'shore', angle: 0 })
  }
  g = apply(g, 0, { a: 'chapter', step: 'terrorResist', mod: 4 })
  assert.equal(g.test?.name, 'Carta 61')
  g.roll = { ...g.roll, dice: [6, 6, 5], hits: 3 }
  g = apply(g, 0, { a: 'resolve' })
  g = drainQuestions(g)
  assert.ok(g.tokens.filter(t => t.type === 'Terror' && t.spot === 'shore').length === 0)
  void unstableNb
})

test('Rotas de Viagem · salto $1/0 passos para investigador e 1 passo para monstro', () => {
  let g = createRoom('tyrants_of_ruin')
  const m = mapOf(g, catalog)
  assert.ok(m.activeTravelByType.car.length >= 2)
  assert.ok(m.activeTravelByType.ferry.length >= 2)
  const [ferryA, ferryB] = m.activeTravelByType.ferry
  // Monstro trata rotas do mesmo tipo como adjacentes (1 passo)
  assert.ok(m.monsterAdjacent[ferryA].includes(ferryB))
  assert.ok(!m.adjacent[ferryA].includes(ferryB))

  // Investigador na rota ferryA pode saltar para ferryB gastando $1 sem consumir passo
  g.players[0].spot = ferryA
  g.players[0].stats.Dinheiro = 5
  g.phase = 0; g.turn = 0; g.players[0].used = []
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  const moveOpt = view(g, 0).moves.find(x => x.spot === ferryB)
  assert.ok(moveOpt, 'ferryB deve ser alcançável a partir de ferryA')
  assert.equal(moveOpt.steps, 0)
  assert.equal(moveOpt.travelCost, 1)
  assert.equal(moveOpt.cost, 1)
  g = apply(g, 0, { a: 'guided', name: 'Mover', spot: ferryB, confirmRule: true, expected: g.revision })
  assert.equal(g.players[0].spot, ferryB)
  assert.equal(g.players[0].stats.Dinheiro, 4)

  // Encontro em rota de viagem usa baralho rotas_viagem
  g.phase = 2; g.turn = 0; g.players[0].encounter = false; g.players[0].terrorDone = true
  g = apply(g, 0, { a: 'encounter', hand: true })
  assert.ok(g.table.some(c => c.owner === 0 && c.deck !== 'shore' && c.encounter === ferryB))
})

test('Tiranos da Ruína · #63→#64 (rotas e relíquias), #65→#66/#67 vitória e #62→#73 derrota', () => {
  let g = createRoom('tyrants_of_ruin')
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'chapter', step: 'tyrants63Flip' })
  assert.ok(findCodex(g, 64))
  assert.equal(g.scenarioState.investigationDeck.length, 4)

  // Analisar pista converte em rota branca com #64 em jogo
  g.phase = 0; g.turn = 0; g.players[0].used = []; g.players[0].stats.Pistas = 1
  g = apply(g, 0, { a: 'guided', name: 'Analisar' })
  g.roll = { ...g.roll, dice: [6], hits: 1 }
  g = apply(g, 0, { a: 'resolve' })
  // Decisão de 30/12/2026: a rota é opcional, como no texto em inglês da #64
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: 'lead' })
  assert.equal(g.tokens.filter(t => t.tyrantsRoute && t.faceUp).length, 1)

  // Investigar 4 cartas (3 relíquias + 1 emboscada) revela #65 e vira #64
  for (let k = 0; k < 4; k++) {
    if (findCodex(g, 64)?.side !== 'front') break
    const rTok = g.tokens.find(t => t.tyrantsRoute && t.faceUp) || (() => {
      const sp = 'Hospedaria Gilman'
      g.tokens.push({ id: 'rt-' + k, type: 'Branco', tyrantsRoute: true, faceUp: true, spot: sp, angle: 0 })
      return g.tokens.at(-1)
    })()
    g.players[0].spot = rTok.spot
    g = apply(g, 0, { a: 'chapter', step: 'tyrants64Investigate' })
    g = drainQuestions(g)
  }
  assert.equal(g.scenarioState.relicsRevealed, 3)
  assert.ok(findCodex(g, 65))
  assert.equal(findCodex(g, 64).side, 'back')

  // #65 -> invoca Pai Dagon (#74) + #66 -> derrota Dagon -> #66 verso invoca Mãe Hidra (#75) -> vitória!
  g = apply(g, 0, { a: 'chapter', step: 'tyrants65Choose', epic: 74 })
  assert.ok(findCodex(g, 66))
  assert.ok(view(g, 0).table.some(c => c.zone === 'Mapa' && /74|Dagon/.test(c.name)))
  g.track.Pistas = 40
  g = apply(g, 0, { a: 'chapter', step: 'tyrantsDamageEpic', clues: 20 })
  assert.equal(g.scenarioState.dagonDefeated, true)

  // Acerto de #66 vira #66 e invoca Mãe Hidra (#75)
  g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  g = drainQuestions(g, q => q.options.find(([, l]) => /66/.test(l))?.[0] ?? q.options[0][0])
  assert.ok(findCodex(g, 66).side === 'back')
  assert.ok(view(g, 0).table.some(c => c.zone === 'Mapa' && /75|Hidra/.test(c.name)))
  g = apply(g, 0, { a: 'chapter', step: 'tyrantsDamageEpic', clues: 20 })
  assert.equal(g.status, 'Vitória')

  // Fluxo de derrota: #62 -> #73 -> 12 perdições
  let g2 = createRoom('tyrants_of_ruin')
  g2.track.Perdição = 8
  g2 = apply(g2, 0, { a: 'chapter', step: 'tyrants62Flip' })
  g2 = apply(g2, 0, { a: 'chapter', step: 'tyrants62Spawn73' })
  assert.ok(findCodex(g2, 72))
  assert.equal(findCodex(g2, 73).side, 'back')
  g2.track.Perdição = 11
  g2 = apply(g2, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g2.status, 'Derrota')
})

test('A Lanterna Fria · #76→#78→Declan→#82 (#90 instável)→#83 vitória e #85→#86 derrota', () => {
  let g = createRoom('the_pale_lantern')
  assert.equal(g.scenarioState.codex87Doom, 3)
  g.track.Pistas = 4
  g = apply(g, 0, { a: 'chapter', step: 'pale76Choose', branch: '78' })
  assert.ok(findCodex(g, 78))
  assert.equal(findCodex(g, 84).side, 'back')

  // Ramo #78 -> Declan Pearce aparece e é derrotado -> adiciona #79 (verso) e #82
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  g.players[0].spot = view(g, 0).unstable[0]
  g.phase = 0; g.turn = 0; g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'pale78Action' })
  g.roll = { ...g.roll, dice: [6], hits: 1 }
  g = apply(g, 0, { a: 'resolve' })
  g = drainQuestions(g)
  assert.ok(view(g, 0).table.some(c => c.zone === 'Mapa' && /Declan/.test(c.name)))

  // Novo jogo pelo ramo #77 -> roubar A Lanterna Fria (#90) no Colégio Hall
  g = createRoom('the_pale_lantern')
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  g.track.Pistas = 4; g.phase = 0; g.turn = 0
  g = apply(g, 0, { a: 'chapter', step: 'pale76Choose', branch: '77' })
  g.players[0].spot = 'Colégio Hall'; g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'pale77Action' })
  g.roll = { ...g.roll, dice: [6, 6, 6, 6, 6, 6], hits: 6 }
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(findCodex(g, 77).side, 'back')
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'pale77BackAction' })
  g = drainQuestions(g)
  assert.ok(findCodex(g, 79))
  assert.ok(findCodex(g, 82))

  // Roubar #90 -> O Homem Exangue (#89) aparece e fica em branco enquanto #83 frente estiver no códice
  g.phase = 0; g.turn = 0; g.players[0].used = []; g.players[0].spot = 'Colégio Hall'
  g = apply(g, 0, { a: 'chapter', step: 'pale82Steal' })
  g.roll = { ...g.roll, dice: [6, 6, 6, 6], hits: 4 }
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(findCodex(g, 83))
  assert.ok(view(g, 0).table.some(c => c.owner === 0 && c.name === '90'))
  // #90 move o espaço instável para a posição do portador!
  g.players[0].spot = 'Lar de São Erasmo'
  assert.deepEqual(view(g, 0).unstable, ['Lar de São Erasmo'])
  const boss = view(g, 0).table.find(c => c.zone === 'Mapa' && /89|Exangue/.test(c.name))
  assert.ok(boss?.monster?.blanked, 'Homem Exangue deveria ter texto em branco com #83 frente')

  // Purificar #90 3 vezes -> Vitória!
  g.track.Pistas = 3
  for (let k = 0; k < 3; k++) {
    g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'pale83Purify' })
    g.roll = { ...g.roll, dice: [6], hits: 1 }
    g = apply(g, 0, { a: 'resolve' })
  }
  assert.equal(g.status, 'Vitória')

  // Derrota via #84 -> #85 -> #86 (16 perdições)
  let g2 = createRoom('the_pale_lantern')
  g2.track.Perdição = 8
  g2 = apply(g2, 0, { a: 'chapter', step: 'pale76Doom' })
  g2 = apply(g2, 0, { a: 'chapter', step: 'pale84Spawn85' })
  g2.track.Perdição = 12
  g2 = apply(g2, 0, { a: 'chapter', step: 'pale85Flip' })
  assert.ok(findCodex(g2, 86))
  g2.track.Perdição = 15
  g2 = apply(g2, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g2.status, 'Derrota')
})

test('Filhos de Ithaqua · Wendigo no setup, #92→Inuksuk, #101 vitória e #103→#102 derrota', () => {
  let g = createRoom('ithaquas_children')
  // Setup executa entrada de #91 automaticamente: Wendigo (#104) no instável + #91 verso + #92
  assert.equal(findCodex(g, 91).side, 'back')
  assert.ok(findCodex(g, 92))
  assert.ok(view(g, 0).table.some(c => c.zone === 'Mapa' && /104|Wendigo/.test(c.name)))

  // #92 gasta pistas para causar 2*N dano em Wendigo e derrotá-lo -> concede Inuksuk + sorteia 2 de #93-#95
  g.track.Pistas = 10; g.phase = 0; g.turn = 0; g.players[0].used = []
  // O instável sorteado pode ser o espaço inicial. Engajado, a ação de #92 é proibida (Guia 401.5)
  const wendigo = g.table.find(c => c.zone === 'Mapa' && view(g, 0).table.find(v => v.id === c.id)?.name === '104')
  wendigo.spot = g.players[0].spot; wendigo.engaged = 0; wendigo.exhausted = false
  assert.throws(() => apply(g, 0, { a: 'chapter', step: 'ithaqua92Strike', clues: 5 }), /Engajado com um monstro/)
  wendigo.engaged = null; wendigo.exhausted = true
  g = apply(g, 0, { a: 'chapter', step: 'ithaqua92Strike', clues: 5 })
  assert.ok(view(g, 0).table.some(c => c.owner === 0 && /Inuksuk/.test(c.name)))
  const pathCards = [93, 94, 95].filter(n => findCodex(g, n))
  assert.equal(pathCards.length, 2)

  // #103 -> falha (< 5 pistas+marcadores) = Derrota!
  let g2 = createRoom('ithaquas_children')
  g2.track.Perdição = 4
  g2 = apply(g2, 0, { a: 'chapter', step: 'ithaqua91Spawn103' })
  assert.ok(findCodex(g2, 103))
  assert.ok(g2.bag.includes(8) && g2.bag.includes(4))
  g2.track.Perdição = 10; g2.track.Pistas = 1
  g2 = apply(g2, 0, { a: 'chapter', step: 'ithaqua103Resolve' })
  assert.equal(g2.status, 'Derrota')

  // #103 -> >= 5 pistas = #102 (A Última Defesa) -> derrota em 15 perdições
  let g3 = createRoom('ithaquas_children')
  g3.track.Perdição = 4
  g3 = apply(g3, 0, { a: 'chapter', step: 'ithaqua91Spawn103' })
  g3.track.Perdição = 10; g3.track.Pistas = 5
  g3 = apply(g3, 0, { a: 'chapter', step: 'ithaqua103Resolve' })
  assert.ok(findCodex(g3, 102))
  assert.ok(view(g3, 0).table.some(c => c.zone === 'Mapa' && /105|Ithaqua/.test(c.name)))
  g3.track.Perdição = 14
  g3 = apply(g3, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g3.status, 'Derrota')
})

test("Sonhos de R'lyeh · expansão dinâmica #117 (Innsmouth + Estrada Rural), #108→#111 vitória e #113 derrota", () => {
  let g = createRoom('dreams_of_rlyeh')
  assert.equal(g.piles.eventos.length, 12)
  assert.equal(g.scenarioState.rlyehEvents.innsmouth.length, 8)
  assert.equal(g.scenarioState.rlyehEvents.kingsport.length, 8)
  assert.equal(g.scenarioState.investigationDeck.length, 4)

  // Antes da expansão: apenas 4 distritos + 4 ruas + 3 rotas
  const mBefore = mapOf(g, catalog)
  assert.equal(Object.keys(mBefore.locs).length, 4)
  assert.equal(mBefore.activeTravelByType.car.length, 1)

  // Força ramo #117 (Vila + Costa de Innsmouth + Estrada Rural!)
  g.track.Perdição = 4
  g = apply(g, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 117 })
  assert.equal(g.scenarioState.rlyehBranch, 117)
  const mAfter = mapOf(g, catalog)
  assert.equal(Object.keys(mAfter.locs).length, 6)
  assert.ok(mAfter.locs.village && mAfter.locs.shore)
  assert.equal(mAfter.activeTravelByType.car.length, 2, '#117 deve adicionar Estrada Rural (Innsmouth)')
  assert.ok(g.piles.eventos.length >= 20, 'deve mesclar os 8 eventos reservados de Innsmouth')
  assert.ok(g.tokens.some(t => t.rlyehTemple && t.spot === 'Ordem Esotérica de Dagon'))
  assert.ok(g.tokens.some(t => t.rlyehRitual && t.spot === 'Hospedaria Gilman'))
  assert.ok(findCodex(g, 108))

  // #108 -> #111 (Música sem Fim) -> protege toda a vizinhança do Local do Ritual (Costa de Innsmouth) -> Vitória!
  g.track.Pistas = 5
  g = apply(g, 0, { a: 'chapter', step: 'rlyeh108Flip', target: 111 })
  assert.ok(findCodex(g, 111))
  for (const sp of mAfter.locs.shore) {
    g.tokens = g.tokens.filter(t => !(t.type === 'Perdição' && t.spot === sp))
    g.players[0].spot = sp
    g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'rlyeh111Ward' })
  }
  assert.equal(g.status, 'Vitória')

  // Derrota via #113 em 10 perdições agora abre rlyehFinalStand automaticamente
  let g2 = createRoom('dreams_of_rlyeh')
  g2.track.Perdição = 4
  g2 = apply(g2, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 117 })
  g2.track.Perdição = 7
  g2 = apply(g2, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
  assert.ok(findCodex(g2, 113))
  g2.track.Perdição = 9
  g2 = apply(g2, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g2.status, 'game')
  assert.ok(g2.question && /Carta 113/.test(g2.question.title))
  // Passar no teste contém o fim (10 -> 9 perdições e rlyehBranchDoom = 1)
  let g2Pass = structuredClone(g2)
  g2Pass = apply(g2Pass, g2Pass.question.seat, { a: 'answer', nonce: g2Pass.question.nonce, value: '0' })
  assert.ok(g2Pass.test && g2Pass.test.name === 'Carta 113')
  g2Pass.roll.dice = [6]; g2Pass.roll.hits = 1
  g2Pass = apply(g2Pass, g2Pass.test.i, { a: 'resolve' })
  assert.equal(g2Pass.status, 'game')
  assert.equal(g2Pass.track.Perdição, 9)
  assert.equal(g2Pass.scenarioState.rlyehBranchDoom, 1)
  // Desistir no teste final resulta em Derrota
  g2 = apply(g2, g2.question.seat, { a: 'answer', nonce: g2.question.nonce, value: 'surrender' })
  assert.equal(g2.status, 'Derrota')
  assert.match(g2.ending, /carta 113/)

  // #114: face (remover 2+ perdições oferece descartar concentração) e verso (custo de concentração)
  let g3 = createRoom('dreams_of_rlyeh')
  g3.track.Perdição = 4
  g3 = apply(g3, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 118 })
  g3.track.Perdição = 7
  g3 = apply(g3, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
  assert.ok(findCodex(g3, 114))
  g3.players[0].focus = ['Determinação']
  g3.players[0].used = []
  g3.tokens.push({ id: 'd1', type: 'Perdição', spot: g3.players[0].spot, angle: 0 }, { id: 'd2', type: 'Perdição', spot: g3.players[0].spot, angle: 0 })
  g3 = apply(g3, 0, { a: 'guided', name: 'Defender' })
  g3.roll.dice = [6, 6]; g3.roll.hits = 2
  g3 = apply(g3, 0, { a: 'resolve' })
  assert.ok(g3.question && /114/.test(g3.question.title))
  g3 = apply(g3, 0, { a: 'answer', nonce: g3.question.nonce, value: 'focus:Determinação' })
  assert.equal(g3.players[0].focus.length, 0)
  // Atingir 10 perdições em #114 sem concentração -> derrota automática; com concentração -> oferece escolha
  g3.players[0].focus = ['Conhecimento']
  g3.track.Perdição = 9
  g3 = apply(g3, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.ok(g3.question && g3.question.options.some(([k]) => k === '0:Conhecimento'))
  g3 = apply(g3, g3.question.seat, { a: 'answer', nonce: g3.question.nonce, value: '0:Conhecimento' })
  assert.equal(g3.players[0].focus.length, 0)
  assert.equal(g3.test.name, 'Carta 114')
  g3.roll.dice = [1]; g3.roll.hits = 0
  g3 = apply(g3, g3.test.i, { a: 'resolve' })
  assert.equal(g3.status, 'Derrota')
  assert.match(g3.ending, /carta 114/)

  // rlyehSpawnDoomCard com Perdição === 10 já abre rlyehFinalStand imediatamente
  let g4 = createRoom('dreams_of_rlyeh')
  g4.track.Perdição = 4
  g4 = apply(g4, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 117 })
  g4.track.Perdição = 10
  g4 = apply(g4, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
  assert.ok(findCodex(g4, 113))
  assert.equal(g4.status, 'game')
  assert.ok(g4.question && /Carta 113/.test(g4.question.title), 'Deve abrir rlyehFinalStand ao revelar com 10 perdições')

  // Sucesso no teste final com Perdição === 11 reduz para 10 e reabre rlyehFinalStand
  let g5 = createRoom('dreams_of_rlyeh')
  g5.track.Perdição = 4
  g5 = apply(g5, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 117 })
  g5.track.Perdição = 11
  g5 = apply(g5, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
  assert.ok(g5.question && /Carta 113/.test(g5.question.title))
  g5 = apply(g5, g5.question.seat, { a: 'answer', nonce: g5.question.nonce, value: '0' })
  g5.roll.dice = [6]; g5.roll.hits = 1
  g5 = apply(g5, g5.test.i, { a: 'resolve' })
  assert.equal(g5.track.Perdição, 10)
  assert.equal(g5.scenarioState.rlyehBranchDoom, 1)
  assert.ok(g5.question && /Carta 113/.test(g5.question.title), 'Com 10 perdições restantes, deve reabrir rlyehFinalStand')
})
