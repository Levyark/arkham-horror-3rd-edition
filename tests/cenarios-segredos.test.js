import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { lobby, join, apply, view, catalog } from '../server/engine.js'
import { store } from '../server/store.js'
import { mapOf, findCodex } from '../server/scenario.js'
import { EPIC_TTS } from '../server/scenarios-data.js'

const startGame = (scenario, n = 2) => {
  let g = lobby('SOTO1', scenario)
  for (let i = 0; i < n; i++) join(g, 'P' + i)
  return apply(g, 0, { a: 'start' })
}

const codexNames = g => view(g, 0).table.filter(c => c.zone === 'Códice').map(c => c.name).sort((a, b) => Number(a) - Number(b))

function drainQuestions(g, pickFn) {
  let guard = 0
  while (g.question && guard++ < 40) {
    const q = g.question
    if (q.type === 'harm') g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, rows: [] })
    else {
      const val = pickFn ? pickFn(q) : q.options[0][0]
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, value: val })
    }
  }
  return g
}

test('Invariantes data-driven e persistência SQLite isolada dos 9 cenários', () => {
  const expected = {
    approach_of_azathoth: { tiles: 12, initial: 'Estação Ferroviária', codex: ['2', '3'], eventos: 20, anom: 12, monsters: 12, mito: 14 },
    feast_for_umordhoth: { tiles: 11, initial: 'Armazém', codex: ['1', '10', '11'], eventos: 20, anom: 0, monsters: 13, mito: 14 },
    veil_of_twilight: { tiles: 10, initial: 'Pensão da Ma', codex: ['2', '20', '21'], eventos: 20, anom: 12, monsters: 10, mito: 14 },
    echoes_of_the_deep: { tiles: 11, initial: 'Observatório', codex: ['2', '29', '30'], eventos: 20, anom: 12, monsters: 14, mito: 14 },
    shots_in_the_dark: { tiles: 11, initial: 'Delegacia de Polícia', codex: ['1', '41', '42', '43'], eventos: 20, anom: 0, monsters: 10, mito: 14 },
    silence_of_tsathoggua: { tiles: 10, initial: 'Biblioteca Orne', codex: ['2', '53', '54'], eventos: 20, anom: 12, monsters: 13, mito: 14 },
    bound_to_serve: { tiles: 14, initial: 'A Casa da Bruxa', codex: ['2', '121'], eventos: 20, anom: 14, monsters: 13, mito: 14 },
    dead_cry_out: { tiles: 15, initial: 'Estação Ferroviária', codex: ['1', '135', '136', '137'], eventos: 24, anom: 0, monsters: 17, mito: 14 },
    key_and_the_gate: { tiles: 12, initial: 'Loja do Crepúsculo Prateado', codex: ['2', '150', '151'], eventos: 20, anom: 12, monsters: 20, mito: 14 },
  }
  const dbPath = mkdtempSync(tmpdir() + '/arkham-soto-') + '/cenarios.sqlite'
  const db = store(dbPath)
  const sessions = []
  for (const [id, exp] of Object.entries(expected)) {
    const { room, token } = db.enter({ a: 'create', name: 'Host', scenario: id })
    const code = room.game.code
    const started = apply(room.game, 0, { a: 'start' })
    db.save(room, started)
    const v = view(started, 0)
    assert.equal(v.scenario, id)
    assert.equal(mapOf(started, catalog).tiles.length, exp.tiles, id + ' tiles')
    assert.equal(v.players[0].spot, exp.initial, id + ' initial')
    assert.deepEqual(v.table.filter(c => c.zone === 'Códice').map(c => c.name).sort((a, b) => Number(a) - Number(b)), exp.codex, id + ' codex')
    assert.equal(v.counts.eventos, exp.eventos, id + ' eventos')
    assert.equal(v.counts.anomalias, exp.anom, id + ' anomalias')
    assert.equal(v.counts.monstros, exp.monsters, id + ' monstros')
    assert.equal(v.remaining, exp.mito, id + ' mito')
    if (id === 'bound_to_serve') {
      assert.ok(v.special.includes('Intendente da Ordem'))
      assert.ok(v.table.some(c => c.zone === 'Mapa' && c.monster?.concealed), 'Espírito inicial deve iniciar encoberto')
    }
    if (id === 'dead_cry_out') {
      assert.equal(v.scenarioState.bystandersCount, 3)
    }
    sessions.push({ code, token, id })
  }
  db.close()
  const reopened = store(dbPath)
  for (const { code, token, id } of sessions) {
    const restored = reopened.enter({ a: 'resume', code, token })
    assert.equal(restored.room.game.scenario, id)
    assert.equal(restored.room.game.status, 'game')
  }
  reopened.close()
})

test('Obrigados a Servir · #121 desvia pistas → #122 apelo → #130 (Intendente + selos #123 → vitória)', () => {
  let g = startGame('bound_to_serve', 2)
  assert.equal(g.scenarioState.loja.length, 10)
  g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
  assert.equal(g.scenarioState.clues121, 1)
  assert.equal(g.scenarioState.loja.length, 9)
  g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
  assert.ok(codexNames(g).includes('122'))
  assert.ok([131, 132, 133, 134].includes(g.scenarioState.appeal122))

  // Forçar apelo #131 com 4 pistas -> #130 (Pela Ordem + Intendente da Ordem + 6 selos ocultos)
  g.scenarioState.appeal122 = 131
  g.track.Pistas = 4
  g.players[0].spot = 'Loja do Crepúsculo Prateado'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'bound122Present' })
  g = drainQuestions(g, q => q.options.find(([v]) => v === '1')?.[0] || q.options[0][0])
  assert.ok(codexNames(g).includes('130'))
  assert.ok(codexNames(g).includes('123'))
  assert.ok(g.table.some(c => c.owner === 1 && c.key === 'tts-90800')) // Intendente da Ordem
  assert.equal(g.tokens.filter(t => t.chapter === 130 && t.secret).length, 6)

  // Quebrar 1 selo de cada cor -> vitória em #130
  const seen = new Set()
  for (const tok of [...g.tokens.filter(t => t.chapter === 130 && t.secret)]) {
    if (seen.has(tok.secret)) continue
    seen.add(tok.secret)
    g.players[0].spot = tok.spot
    g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'bound123Seal', id: tok.id })
    g.roll.dice = [6]; g.roll.hits = 1
    g = apply(g, 0, { a: 'resolve' })
    g = drainQuestions(g)
  }
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 130/)
})

test('Obrigados a Servir · #124 → #125 (Nyogtha, Casa da Bruxa instável, #127 branco, #126 vitória e #125 derrota)', () => {
  let g = startGame('bound_to_serve', 2)
  g.track.Perdição = 3
  g = apply(g, 0, { a: 'chapter', step: 'bound121Spawn124' })
  assert.ok(codexNames(g).includes('124'))
  assert.ok(g.tokens.filter(t => t.boundSpirit).length >= 3)

  g.track.Perdição = 6
  g = apply(g, 0, { a: 'chapter', step: 'bound124Flip' })
  g = drainQuestions(g, q => q.options.find(([v]) => v === 'doom')?.[0] || q.options[0][0])
  assert.equal(view(g, 0).table.find(c => c.zone === 'Códice' && c.name === '124').side, 'back')

  g.track.Perdição = 9
  g = apply(g, 0, { a: 'chapter', step: 'bound124Spawn125' })
  assert.ok(codexNames(g).includes('125'))
  assert.ok(codexNames(g).includes('126'))
  assert.ok(codexNames(g).includes('127'))
  assert.deepEqual(view(g, 0).unstable, ['A Casa da Bruxa'])
  assert.ok(g.bag.includes(7), '5 fichas brancas (#127) no repositório')

  // Derrota em #125 com 13 perdições
  let gLoss = structuredClone(g)
  gLoss.track.Perdição = 12
  gLoss = apply(gLoss, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(gLoss.status, 'Derrota')
  assert.match(gLoss.ending, /carta 125/)

  // Vitória prendendo Nyogtha em #126 (5 pistas)
  g.scenarioState.clues126 = 4
  g.track.Pistas = 2
  g.players[0].spot = 'A Casa da Bruxa'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'bound126Bind' })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  g = drainQuestions(g, q => q.options.find(([v]) => v === '1')?.[0] || q.options[0][0])
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 126/)
})

test('O Lamento dos Mortos · #135 gira Caminho Oculto, #136 resgata espectadores, #138/#146 e #144 vitória', () => {
  let g = startGame('dead_cry_out', 2)
  assert.equal(g.scenarioState.hiddenPathPos, 0)
  // Ficha em branco (6) gira Caminho Oculto no sentido horário
  g.bag = [6]; g.phase = 3; g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  assert.equal(g.scenarioState.hiddenPathPos, 1)
  const m1 = mapOf(g, catalog)
  assert.ok(m1.adjacent['Caminho Oculto'].includes('Cidade dos Gugs') || m1.adjacent['Caminho Oculto'].includes('Criptas de Zin') || m1.adjacent['Caminho Oculto'].includes('Vale de Pnath'))

  // Resgatar os 3 espectadores -> adiciona #139 e vira #136
  g.phase = 0; g.turn = 0
  for (const b of [...g.table.filter(c => c.zone === 'Mapa' && c.bystander)]) {
    g.players[0].spot = b.spot
    g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'dead136Rescue' })
  }
  assert.ok(codexNames(g).includes('139'))
  assert.equal(g.track.Pistas, 3)

  // #139 -> #140 -> revelar 2 cores -> #141/#142/#143
  g = apply(g, 0, { a: 'chapter', step: 'dead139Flip' })
  assert.ok(codexNames(g).includes('140'))
  for (const c of g.table) {
    if (c.zone === 'Mapa' && !c.bystander) { c.engaged = null; c.exhausted = true; c.evaded = [0] }
  }
  const hiddens = g.tokens.filter(t => t.chapter === 140 && t.secret)
  assert.equal(hiddens.length, 6)
  g.track.Pistas = 6
  const colors = new Set()
  for (const tok of hiddens) {
    if (colors.size >= 2) break
    colors.add(tok.secret)
    g.players[0].spot = tok.spot
    g.players[0].used = []
    // Um monstro enorme volta a engajar após a ação extra (Guia 446.5): evadir antes de cada revelação
    for (const c of g.table) if (c.zone === 'Mapa' && !c.bystander) c.evaded = [0]
    g = apply(g, 0, { a: 'chapter', step: 'dead140Reveal', id: tok.id })
  }
  assert.ok(!codexNames(g).includes('140'))

  // #137 -> #138 -> Profeta de Mnar (#146) derrotado vai para topo de manchetes
  g.track.Perdição = 3
  g = apply(g, 0, { a: 'chapter', step: 'dead137Flip' })
  g.track.Perdição = 9
  g = apply(g, 0, { a: 'chapter', step: 'dead137Spawn138' })
  // O Gug (#145) que sai causa perdas a quem está no espaço dele, e o dono distribui
  g = drainQuestions(g)
  assert.ok(codexNames(g).includes('138'))
  const prophet = g.table.find(c => c.zone === 'Mapa' && view(g, 0).table.find(v => v.id === c.id)?.name === '146')
  assert.ok(prophet)
  g.players[0].spot = prophet.spot
  g.players[0].used = []
  prophet.damage = 99
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: prophet.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(g.piles.manchetes.slice(0, 3).some(k => k.includes('05397c') || k.includes('d41f2e') || k === prophet.key))

  // #144 vitória no Caminho Oculto com 3 marcadores
  const k144 = g.piles.arquivo.findIndex(k => k.includes('77900') || view(g, 0).table.some(x => x.id === k))
  if (!codexNames(g).includes('144')) {
    const idx144 = g.piles.arquivo.findIndex(k => k === 'arquivo-21-00d15f' || g.piles.arquivo.indexOf(k) >= 0)
    // Usar chapter de #141 se disponível, senão colocar #144 para testar a condição de vitória
    const realIdx = g.piles.arquivo.findIndex((_, ix) => {
      const probe = structuredClone(g)
      probe.table.push({ id: 'p144', key: g.piles.arquivo[ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
      return view(probe, 0).table.find(x => x.id === 'p144')?.name === '144'
    })
    assert.ok(realIdx >= 0)
    g.table.push({ id: 'c144', key: g.piles.arquivo.splice(realIdx, 1)[0], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
    void k144; void idx144
  }
  g.scenarioMarkers = 2
  g.track.Pistas = 2
  g.players[0].spot = 'Caminho Oculto'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'dead144Sever' })
  g = drainQuestions(g)
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 144/)
})

test('A Chave e o Portal · #150→#156 derrota, #151→#152→#153 (expande mapa 12→14)→#154/#155 vitória', () => {
  let g = startGame('key_and_the_gate', 2)
  assert.equal(mapOf(g, catalog).tiles.length, 12)
  assert.equal(g.scenarioState.underworldEvents.length, 4)

  // #151 -> #152 + #161–#165 no topo dos baralhos
  g.players[0].spot = 'A Inominável'
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'chapter', step: 'key151Find' })
  assert.ok(codexNames(g).includes('152'))
  assert.equal(g.tokens.filter(t => t.elderNb).length, 5)

  // #153 abre Mundo Subterrâneo e Portal Decrépito (12 -> 14 tiles!) e troca eventos
  const k153 = g.piles.arquivo.findIndex((_, ix) => {
    const probe = structuredClone(g)
    probe.table.push({ id: 'p153', key: g.piles.arquivo[ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
    return view(probe, 0).table.find(x => x.id === 'p153')?.name === '153'
  })
  g.table.push({ id: 'c153', key: g.piles.arquivo.splice(k153, 1)[0], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
  g = apply(g, 0, { a: 'chapter', step: 'key153Open' })
  assert.equal(mapOf(g, catalog).tiles.length, 14, 'Mundo Subterrâneo e Portal Decrépito devem entrar no mapa!')
  assert.equal(g.tokens.filter(t => t.chapter === 153 && t.secret).length, 3)
  assert.equal(g.scenarioState.underworldEvents.length, 0)

  // Revelar marcador verde -> #154 e #155
  const green = g.tokens.find(t => t.chapter === 153 && t.secret === 'Verde')
  // Isolar a ação do Códice. Um monstro enorme pode restringir o espaço
  // mesmo com engaged nulo, dependendo do sorteio na Cidade dos Gugs.
  const enemyIds = new Set(view(g, 0).table.filter(c => c.monster && c.spot === green.spot).map(c => c.id))
  for (const c of g.table.filter(c => enemyIds.has(c.id))) c.spot = 'A Inominável'
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  }
  g.players[0].spot = green.spot
  g.players[0].used = []
  g.track.Pistas = 5
  g = apply(g, 0, { a: 'chapter', step: 'key153Reveal', id: green.id, spendClue: true })
  assert.ok(codexNames(g).includes('154'))
  assert.ok(codexNames(g).includes('155'))

  // Vitória em #154 (4 pistas no espaço instável)
  let gLock = structuredClone(g)
  gLock.scenarioState.clues154 = 3
  gLock.track.Pistas = 2
  gLock.players[0].spot = view(gLock, 0).unstable[0]
  gLock.players[0].used = []
  gLock = apply(gLock, 0, { a: 'chapter', step: 'key154Lock' })
  gLock.roll.dice = [6]; gLock.roll.hits = 1
  gLock = apply(gLock, 0, { a: 'resolve' })
  assert.equal(gLock.status, 'Vitória')
  assert.match(gLock.ending, /carta 154/)

  // Vitória em #155 (4 Pactos Obscuros no Acerto de Contas)
  let gPact = structuredClone(g)
  gPact.track.Pistas = 4
  for (let k = 0; k < 4; k++) {
    gPact.players[0].used = []
    gPact = apply(gPact, 0, { a: 'chapter', step: 'key155Pact' })
  }
  gPact.bag = [5]; gPact.phase = 3; gPact.players[0].myth = 0
  gPact = apply(gPact, 0, { a: 'myth' })
  gPact = drainQuestions(gPact)
  assert.equal(gPact.status, 'Vitória')
  assert.match(gPact.ending, /carta 155/)

  // Derrota em #156 com 13 perdições
  g.track.Perdição = 4
  g = apply(g, 0, { a: 'chapter', step: 'key150Flip' })
  g = drainQuestions(g)
  g.track.Perdição = 8
  g = apply(g, 0, { a: 'chapter', step: 'key150Spawn156' })
  g = drainQuestions(g)
  assert.ok(codexNames(g).includes('156'))
  g.track.Perdição = 12
  g = apply(g, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g.status, 'Derrota')
  assert.match(g.ending, /carta 156/)
})
