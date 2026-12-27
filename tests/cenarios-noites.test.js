import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { lobby, join, apply, view, catalog } from '../server/engine.js'
import { store } from '../server/store.js'
import { mapOf } from '../server/scenario.js'
import { EPIC_TTS } from '../server/scenarios-data.js'

const startGame = (scenario, n = 2) => {
  let g = lobby('NOIT1', scenario)
  for (let i = 0; i < n; i++) join(g, 'P' + i)
  return apply(g, 0, { a: 'start' })
}

const codexNames = g => view(g, 0).table.filter(c => c.zone === 'Códice').map(c => c.name).sort((a, b) => Number(a) - Number(b))

function resolveDoomOrderIfNeeded(g) {
  while (g.question && g.question.type === 'pick' && /Ordem da perdição/i.test(g.question.title || '')) {
    g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: g.question.options[0][0] })
  }
  return g
}

test('Invariantes data-driven e persistência SQLite isolada dos 6 cenários', () => {
  const expected = {
    approach_of_azathoth: { tiles: 12, initial: 'Estação Ferroviária', codex: ['2', '3'], eventos: 20, anom: 12, monsters: 12, extraTokens: 0 },
    feast_for_umordhoth: { tiles: 11, initial: 'Armazém', codex: ['1', '10', '11'], eventos: 20, anom: 0, monsters: 13, extraTokens: 0 },
    veil_of_twilight: { tiles: 10, initial: 'Pensão da Ma', codex: ['2', '20', '21'], eventos: 20, anom: 12, monsters: 10, extraTokens: 1 },
    echoes_of_the_deep: { tiles: 11, initial: 'Observatório', codex: ['2', '29', '30'], eventos: 20, anom: 12, monsters: 14, extraTokens: 0 },
    shots_in_the_dark: { tiles: 11, initial: 'Delegacia de Polícia', codex: ['1', '41', '42', '43'], eventos: 20, anom: 0, monsters: 10, extraTokens: 2 },
    silence_of_tsathoggua: { tiles: 10, initial: 'Biblioteca Orne', codex: ['2', '53', '54'], eventos: 20, anom: 12, monsters: 13, extraTokens: 0 },
  }
  const dbPath = mkdtempSync(tmpdir() + '/arkham-noites-') + '/cenarios.sqlite'
  const db = store(dbPath)
  const sessions = []
  for (const [id, exp] of Object.entries(expected)) {
    const sc = catalog.scenarios[id]
    assert.ok(sc, `Cenário ausente: ${id}`)
    assert.equal(sc.map.tiles.length, exp.tiles, id + ' tiles')
    assert.equal(sc.initial, exp.initial, id + ' initial')
    const { room, token } = db.enter({ a: 'create', name: 'Host', scenario: id })
    const code = room.game.code
    const started = apply(room.game, 0, { a: 'start' })
    db.save(room, started)
    const v = view(started, 0)
    assert.equal(v.scenario, id)
    assert.equal(v.players[0].spot, exp.initial)
    assert.deepEqual(v.table.filter(c => c.zone === 'Códice').map(c => c.name).sort((a, b) => Number(a) - Number(b)), exp.codex)
    assert.equal(v.counts.eventos, exp.eventos, id + ' eventos')
    assert.equal(v.counts.anomalias, exp.anom, id + ' anomalias')
    assert.equal(v.counts.monstros, exp.monsters, id + ' monstros')
    assert.equal(v.remaining, 14, id + ' mito')
    assert.equal(v.tokens.filter(t => t.type === 'Pista').length, 3, id + ' pistas')
    const doomCnt = v.tokens.filter(t => t.type === 'Perdição').length
    assert.ok(doomCnt >= 6 && doomCnt <= 7, id + ' perdições (5 iniciais + evento de 1 ou 2)')
    if (id === 'shots_in_the_dark') {
      assert.equal(v.tokens.filter(t => t.stronghold === 'obannion' && t.spot === 'La Bella Luna' && t.type === 'Vermelho').length, 1)
      assert.equal(v.tokens.filter(t => t.stronghold === 'sheldon' && t.spot === 'Docas do Rio' && t.type === 'Azul').length, 1)
      assert.ok(v.special.includes('Aleijador'))
      assert.ok(v.special.includes('Limpador'))
      assert.equal(v.scenarioState.obannionLeft, 5)
      assert.equal(v.scenarioState.sheldonLeft, 5)
    } else {
      assert.equal(v.tokens.filter(t => t.scar || t.stronghold).length, exp.extraTokens)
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

test('Tiros na Escuridão · Surto (#1), Acerto da ficha, #41 frente/verso → #52 e derrota', () => {
  let g = startGame('shots_in_the_dark', 2)
  // Regra #1 Surto em Delegacia de Polícia (Zona Leste)
  g.tokens = g.tokens.filter(t => t.type !== 'Perdição')
  g.track.Perdição = 0
  for (let k = 0; k < 4; k++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Delegacia de Polícia' })
  assert.equal(g.track.Perdição, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Delegacia de Polícia').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Bar do Hibb').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Lanchonete da Velma').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Anomalia').length, 0)

  // Acerto de Contas com nenhuma gangue hostil -> cultista aparece
  const monstersBefore = g.table.filter(c => c.zone === 'Mapa').length
  g.bag = [5]
  g.phase = 3
  g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  // Se houver decisão de local de aparecimento, resolver
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, value: g.question.options[0][0] })
  }
  assert.ok(g.table.filter(c => c.zone === 'Mapa').length >= monstersBefore + 1, 'Cultista deveria aparecer')

  // #41 frente -> 3 fichas -> distribui dano/horror + adiciona #51 + vira #41
  g.phase = 0; g.turn = 0
  g.track.Pistas = 1
  g.track.Perdição = 2
  g = apply(g, 0, { a: 'chapter', step: 'shots41Flip' })
  for (let k = 0; k < 2; k++) {
    assert.equal(g.question?.type, 'pick')
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, value: '1' }) // 1 dano, 1 horror
  }
  // Alocar se abrir decisão de dano/horror em aliados/itens
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
  }
  assert.ok(codexNames(g).includes('51'))
  assert.equal(view(g, 0).table.find(c => c.zone === 'Códice' && c.name === '41').side, 'back')

  // #41 verso com 6 perdições -> adiciona #52, ficha de Explosão no Mito e remove #41
  const bagBefore = g.bag.length
  g.track.Perdição = 6
  g = apply(g, 0, { a: 'chapter', step: 'shots41Back' })
  assert.ok(codexNames(g).includes('52'))
  assert.ok(!codexNames(g).includes('41'))
  assert.equal(g.bag.length, bagBefore + 1)

  // Derrota em #52 com 12 perdições
  g.track.Perdição = 11
  g = apply(g, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g.status, 'Derrota')
  assert.match(g.ending, /carta 52/)
})

test('Tiros na Escuridão · #42/#43 (recusa e aliança Sheldon → #44 → #49 → vitória)', () => {
  let g = startGame('shots_in_the_dark', 2)
  // Derrotar Agitador Ineficaz (O'Bannion, vida 1) na Estação Ferroviária
  const agitator = g.table.find(c => c.zone === 'Mapa' && c.key.includes('24100'))
  assert.ok(agitator)
  g.players[0].spot = agitator.spot
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: agitator.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(g.question && /Aliança com Sheldon/i.test(g.question.title))

  // Primeiro: testar recusa numa cópia
  let gRef = structuredClone(g)
  const monCountBefore = gRef.piles.monstros.length
  gRef = apply(gRef, 0, { a: 'answer', nonce: gRef.question.nonce, value: 'refuse' })
  while (gRef.question) {
    gRef = apply(gRef, gRef.question.seat, { a: 'answer', nonce: gRef.question.nonce, ...(gRef.question.type === 'harm' ? { rows: [] } : { value: gRef.question.options[0][0] }) })
  }
  assert.equal(gRef.scenarioState.obannion.length, 4)
  assert.ok(gRef.piles.monstros.length >= monCountBefore)

  // Aceitar aliança Sheldon e entregar Aleijador ao jogador 0
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: 'accept' })
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: '0' })
  assert.ok(codexNames(g).includes('44'))
  assert.ok(codexNames(g).includes('45'))
  assert.ok(!codexNames(g).includes('42'))
  assert.ok(!codexNames(g).includes('43'))
  assert.equal(g.scenarioState.obannion.length, 0)
  assert.ok(g.table.some(c => c.owner === 0 && c.key === 'tts-43800')) // Aleijador
  assert.equal(view(g, 0).scenarioState.stances.sheldon, 'cautelosa')
  assert.equal(view(g, 0).scenarioState.stances.obannion, 'hostil')

  // Derrotar 4 monstros O'Bannion -> avança para #49 e remove monstros Sheldon
  g.scenarioState.gangDamage = 3
  const obKey = g.piles.monstros.find(k => k.includes('24300') || k.includes('24400') || k.includes('24800') || k.includes('24100'))
  assert.ok(obKey)
  g.piles.monstros.splice(g.piles.monstros.indexOf(obKey), 1)
  const obMon = { id: 'test-ob', key: obKey, zone: 'Mapa', owner: null, spot: g.players[0].spot, angle: 0, damage: 10, side: 'back' }
  g.table.push(obMon)
  g.players[0].used = []
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: obMon.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  // Drenar eventual reação de Aleijador (43800) ao derrotar monstro O'Bannion
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, value: g.question.options[0][0] })
  }
  assert.ok(codexNames(g).includes('49'))
  assert.ok(!codexNames(g).includes('44'))
  assert.equal(view(g, 0).scenarioState.stances.sheldon, 'amigavel')
  assert.equal(g.scenarioState.sheldon.length, 0)

  // Atacar Fortaleza O'Bannion em La Bella Luna (HP = 4 * 2 = 8)
  g.players[0].spot = 'La Bella Luna'
  g.players[0].used = []
  const vt = view(g, 0).scenarioState.virtualTargets
  assert.equal(vt.length, 1)
  assert.equal(vt[0].id, 'fortress:obannion')
  assert.equal(vt[0].hp, 8)
  g.scenarioState.fortressDamage = 7
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: 'fortress:obannion' })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 49/)
})

test('Tiros na Escuridão · aliança O\'Bannion → #48 (Bases Sheldon → vitória)', () => {
  let g = startGame('shots_in_the_dark', 2)
  const falastrao = g.table.find(c => c.zone === 'Mapa' && c.key.includes('24600'))
  assert.ok(falastrao)
  g.players[0].spot = falastrao.spot
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: falastrao.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: 'accept' })
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: '1' })
  assert.ok(g.table.some(c => c.owner === 1 && c.key === 'tts-44600')) // Limpador
  assert.equal(view(g, 0).table.find(c => c.zone === 'Códice' && c.name === '44').side, 'back')

  g.scenarioState.gangHorror = 3
  const shKey = g.piles.monstros.find(k => k.includes('23600') || k.includes('24700') || k.includes('23900') || k.includes('24600'))
  g.piles.monstros.splice(g.piles.monstros.indexOf(shKey), 1)
  const shMon = { id: 'test-sh', key: shKey, zone: 'Mapa', owner: null, spot: g.players[0].spot, angle: 0, damage: 10, side: 'back' }
  g.table.push(shMon)
  g.players[0].used = []
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: shMon.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(codexNames(g).includes('48'))
  const bases = g.tokens.filter(t => t.sheldonBase)
  assert.equal(bases.length, 4, '4 Bases Sheldon em ruas não-Arborizadas')
  // Remover 3 bases e derrotar a última via Atacar
  const lastBase = bases[0]
  g.tokens = g.tokens.filter(t => !t.sheldonBase || t.id === lastBase.id)
  lastBase.damage = 1 // HP = 2
  g.players[0].spot = lastBase.spot
  g.players[0].used = []
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: 'token:' + lastBase.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 48/)
})

test('Tiros na Escuridão · #45 → #46 (equilíbrio e falha 2x → #47 → derrota por vítimas)', () => {
  let g = startGame('shots_in_the_dark', 2)
  const agitator = g.table.find(c => c.zone === 'Mapa' && c.key.includes('24100'))
  g.players[0].spot = agitator.spot
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: agitator.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: 'accept' })
  g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: '0' })

  // #45 frente -> La Bella Luna -> #46
  g.players[0].spot = 'La Bella Luna'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'shots45DoubleCross' })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(codexNames(g).includes('46'))
  assert.equal(view(g, 0).scenarioState.stances.obannion, 'cautelosa')
  assert.equal(view(g, 0).scenarioState.stances.sheldon, 'cautelosa')

  // Virar #46 -> falha 1 coloca whiteMarker46 -> falha 2 adiciona #47
  g.table.find(c => c.zone === 'Códice' && c.key === g.table.find(x => x.zone === 'Códice' && view(g, 0).table.find(v => v.id === x.id)?.name === '46').key).side = 'back'
  g.scenarioState.gangDamage = 2
  g.scenarioState.gangHorror = 0
  g = apply(g, 0, { a: 'chapter', step: 'shots46BackTest' })
  g.roll.dice = [1]; g.roll.hits = 0
  g = apply(g, 0, { a: 'resolve' })
  while (g.question) g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, rows: [] })
  assert.equal(g.scenarioState.whiteMarker46, true)
  assert.ok(codexNames(g).includes('46'))

  // Falha 2 -> #47 Descoberto!
  const c46id = view(g, 0).table.find(c => c.zone === 'Códice' && c.name === '46').id
  g.table.find(c => c.id === c46id).side = 'back'
  g.scenarioState.gangDamage = 2
  g.scenarioState.gangHorror = 0
  g = apply(g, 0, { a: 'chapter', step: 'shots46BackTest' })
  g.roll.dice = [1]; g.roll.hits = 0
  g = apply(g, 0, { a: 'resolve' })
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
  }
  assert.ok(codexNames(g).includes('47'))

  // Acerto de Contas de #47 derrota topo dos aliados -> vítima++ -> 4 vítimas = Derrota
  g.scenarioState.victims = 3
  g.bag = [5]
  g.phase = 3
  g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
    if (g.status === 'Derrota') break
  }
  assert.equal(g.status, 'Derrota')
  assert.match(g.ending, /carta 47/)
})

test('Tiros na Escuridão · #51 → #50 (Quebrando Elos → vitória)', () => {
  let g = startGame('shots_in_the_dark', 2)
  g.track.Pistas = 4
  g = apply(g, 0, { a: 'chapter', step: 'shots41Flip' })
  while (g.question) g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: '0' }) })
  g.track.Pistas = 4
  g = apply(g, 0, { a: 'chapter', step: 'shots51Flip' })
  g.track.Pistas = 6
  g = apply(g, 0, { a: 'chapter', step: 'shots51Back' })
  assert.ok(codexNames(g).includes('50'))

  g.track.Pistas = 8
  g.players[0].spot = 'La Bella Luna'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'shots50Break' })
  g.roll.dice = [6, 6, 6, 6]; g.roll.hits = 4
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.scenarioState.strongholdClues.obannion, 4)

  g.players[0].spot = 'Docas do Rio'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'shots50Break' })
  g.roll.dice = [6, 6, 6, 6]; g.roll.hits = 4
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 50/)
})

test('O Silêncio de Tsathoggua · Acerto, #53 (Aberração branca), #54→#55/#56→#57→vitória', () => {
  let g = startGame('silence_of_tsathoggua', 2)
  // Acerto de contas com 2 pistas em um bairro -> +1 perdição
  g.tokens.push({ id: 'clue-a', type: 'Pista', spot: 'ribeira', angle: 0 })
  g.tokens.push({ id: 'clue-b', type: 'Pista', spot: 'ribeira', angle: 0 })
  const doomBefore = g.track.Perdição
  g.bag = [5]; g.phase = 3; g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  assert.equal(g.track.Perdição, doomBefore + 1)

  // #53 frente -> verso -> Aberração com marcador branco (Elite +1) na Caverna Negra
  g.phase = 0; g.turn = 0; g.track.Perdição = 2
  g = apply(g, 0, { a: 'chapter', step: 'silence53Flip' })
  const whiteMon = view(g, 0).table.find(c => c.zone === 'Mapa' && c.spot === 'Caverna Negra' && c.monster?.whiteMarker)
  assert.ok(whiteMon, 'Aberração com marcador branco deveria estar na Caverna Negra')
  assert.equal(whiteMon.monster.hp, whiteMon.monster.base + (whiteMon.monster.elite + 1) * 2)
  assert.equal(whiteMon.monster.whiteMarker, true)

  // Derrotar no espaço -> marcador 1 na ficha do cenário
  g.players[0].spot = 'Caverna Negra'
  g.table.find(c => c.id === whiteMon.id).damage = 99
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: whiteMon.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.scenarioMarkers, 1)

  // #54 frente -> 3 ocultos -> revelar até achar Verde e Azul (#55 e #56) -> #54 arquivada
  g.track.Pistas = 6
  g = apply(g, 0, { a: 'chapter', step: 'silence54Flip' })
  const hiddens = g.tokens.filter(t => t.chapter === 54 && t.secret)
  assert.equal(hiddens.length, 3)
  for (const tok of hiddens) {
    if (!g.tokens.some(x => x.id === tok.id && x.secret)) continue
    g.players[0].spot = tok.spot
    g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'silence54Reveal', id: tok.id })
  }
  assert.ok(codexNames(g).includes('55'))
  assert.ok(codexNames(g).includes('56'))
  assert.ok(!codexNames(g).includes('54'))

  // Desativar #55 na Zona Norte -> marcador 2 -> adiciona #57
  g.players[0].spot = 'Gazeta de Arkham'
  g.track.Pistas = 4
  g = apply(g, 0, { a: 'chapter', step: 'silenceDeviceTest', number: 55 })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.scenarioMarkers, 2)
  assert.ok(codexNames(g).includes('57'))
  assert.ok(!codexNames(g).includes('55'))

  // #57 no Prédio de Ciências -> 5 marcadores -> Vitória
  g.scenarioMarkers = 4
  g.track.Pistas = 3
  g.players[0].spot = 'Prédio de Ciências'
  g.players[0].used = []
  g = apply(g, 0, { a: 'chapter', step: 'silence57Test', clues: 3 })
  assert.equal(g.roll.dice.length, 3)
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 57/)
})

test('O Silêncio de Tsathoggua · #59 (remove Ponte Erwin) → #60 Tsathoggua → #58 devora peça / derrota / vitória', () => {
  let g = startGame('silence_of_tsathoggua', 2)
  g.track.Perdição = 2
  g = apply(g, 0, { a: 'chapter', step: 'silence53Flip' })
  g.track.Perdição = 5
  g.players[1].spot = 'Rua com Ponte 2'
  g = apply(g, 0, { a: 'chapter', step: 'silence53Spawn59' })
  assert.ok(codexNames(g).includes('59'))
  assert.ok(g.scenarioState.removedTiles.includes('bridge_2'))
  const mAfter = mapOf(g, catalog)
  assert.ok(!mAfter.tiles.some(t => t.tag === 'bridge_2'))
  assert.equal(mAfter.adjacent['Rua com Ponte 2'], undefined)
  while (g.question) {
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
  }
  assert.notEqual(g.players[1].spot, 'Rua com Ponte 2')

  // #59 -> #60 Tsathoggua em Botica de Curiosidades com dano = 2 * markers
  g.scenarioMarkers = 2
  g.track.Perdição = 9
  g = apply(g, 0, { a: 'chapter', step: 'silence59Flip' })
  const tsath = view(g, 0).table.find(c => c.zone === 'Mapa' && c.name === '60')
  assert.ok(tsath)
  assert.equal(tsath.spot, 'Botica de Curiosidades')
  assert.equal(tsath.damage, 4)
  assert.equal(tsath.monster.hp, 8 + 4 * 2) // 16
  assert.equal(g.track.Perdição, 0)
  assert.ok(codexNames(g).includes('58'))

  // Interceptador #58: marcador colocado neste turno cancela movimento
  let gCancel = structuredClone(g)
  gCancel.scenarioState.markerPlacedTurn = gCancel.turnId
  gCancel.tokens.push({ id: 'c1', type: 'Pista', spot: 'ribeira', angle: 0 }, { id: 'c2', type: 'Pista', spot: 'ribeira', angle: 0 })
  gCancel.bag = [5]; gCancel.phase = 3; gCancel.players[0].myth = 0
  gCancel = apply(gCancel, 0, { a: 'myth' })
  assert.equal(gCancel.table.find(c => c.id === tsath.id).spot, 'Botica de Curiosidades')
  assert.equal(gCancel.track.Perdição, 0)

  // Vitória derrotando Tsathoggua (#60)
  let gWin = structuredClone(g)
  gWin.players[0].spot = 'Botica de Curiosidades'
  gWin.table.find(c => c.id === tsath.id).damage = 15
  gWin = apply(gWin, 0, { a: 'guided', name: 'Atacar', id: tsath.id })
  gWin.roll.dice = [6]; gWin.roll.hits = 1
  gWin = apply(gWin, 0, { a: 'resolve' })
  assert.equal(gWin.status, 'Vitória')
  assert.match(gWin.ending, /carta 58/)

  // #58 move Tsathoggua ao colocar perdição no cenário e devora peça deixada (e investigador nela)
  let gDev = structuredClone(g)
  gDev.players[1].spot = 'Observatório'
  gDev.table.find(c => c.id === tsath.id).spot = 'Rua Arborizada 1' // adjacente a Prédio de Ciências (cidade_alta)
  gDev.tokens.push({ id: 'c1', type: 'Pista', spot: 'ribeira', angle: 0 }, { id: 'c2', type: 'Pista', spot: 'ribeira', angle: 0 })
  gDev.bag = [5]; gDev.phase = 3; gDev.players[0].myth = 0
  gDev = apply(gDev, 0, { a: 'myth' })
  // Mover de Rua Arborizada 1 -> Morro do Carrasco ou Prédio de Ciências (vamos checar caminho para Morro do Carrasco)
  assert.notEqual(gDev.table.find(c => c.id === tsath.id).spot, 'Rua Arborizada 1')
  assert.ok(gDev.scenarioState.removedTiles.includes('scenic_1'))
  assert.equal(gDev.status, 'Derrota')
  assert.match(gDev.ending, /carta 58/)

  // Ajuste manual (+1 Perdição na ficha do cenário) também ativa #58
  let gStat = structuredClone(g)
  gStat.track.Perdição = 0
  gStat = apply(gStat, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(gStat.track.Perdição, 0)
  assert.equal(gStat.table.find(c => c.id === tsath.id).spot, 'Estação Ferroviária')
  gStat = apply(gStat, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(gStat.table.find(c => c.id === tsath.id).spot, 'Rua com Ponte 1')
  assert.ok(gStat.scenarioState.removedTiles.includes('zona_norte'))

  // Movimento manual de Tsathoggua devora peça deixada, arrasta investigador engajado e encerra em Cidade Alta
  let gDrag = structuredClone(g)
  gDrag.players[0].spot = 'Botica de Curiosidades'
  gDrag.players[1].spot = 'Gazeta de Arkham'
  gDrag = apply(gDrag, 0, { a: 'move', id: tsath.id, spot: 'Rua com Ponte 1' })
  assert.ok(gDrag.scenarioState.removedTiles.includes('zona_norte'))
  assert.equal(gDrag.players[1].defeated, true)
  // Derrota/devoração de P2 soma +1 perdição, que #58 converte em +1 passo (Rua com Ponte 1 → Ilha Não Visitada)
  assert.equal(gDrag.players[0].spot, 'Ilha Não Visitada')
  assert.ok(gDrag.scenarioState.removedTiles.includes('bridge_1'))
  gDrag = apply(gDrag, 0, { a: 'move', id: tsath.id, spot: 'Morro do Carrasco' })
  assert.ok(gDrag.scenarioState.removedTiles.includes('distrito_comercial'))
  assert.equal(gDrag.status, 'Derrota')
  assert.match(gDrag.ending, /carta 58/)
})

test('Tiros na Escuridão · #52 e #46 Verso abrem modal allyHarm com Amuleto da Mamãe', () => {
  let g = startGame('shots_in_the_dark', 2)
  g.track.Pistas = 3
  g = apply(g, 0, { a: 'chapter', step: 'shots41Flip' })
  while (g.question) g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: '0' }) })
  g.track.Perdição = 6
  g = apply(g, 0, { a: 'chapter', step: 'shots41Back' })
  assert.ok(codexNames(g).includes('52'))

  // Dar 1 aliado e Amuleto da Mamãe ao jogador 0
  const allyKey = g.piles.aliados.find(k => k.includes('aliados'))
  g.piles.aliados.splice(g.piles.aliados.indexOf(allyKey), 1)
  g.table.push({ id: 'ally-test', key: allyKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
  g.players[0].assets = [...g.players[0].assets, 'Amuleto da Mamãe']
  // Garantir monstro humano no espaço do jogador 0
  g.table.filter(c => c.zone === 'Mapa').forEach(c => { c.spot = 'Cemitério' })
  const cult = g.piles.monstros.find(k => /23400|23500|23800|23900|24000|24100|24200|24300|24400|24500|24600|24700|24800/.test(String(k))) || g.piles.monstros[0]
  if (cult) {
    g.piles.monstros.splice(g.piles.monstros.indexOf(cult), 1)
    g.table.push({ id: 'hum-52', key: cult, zone: 'Mapa', owner: null, side: 'front', spot: g.players[0].spot, damage: 0, engaged: null, exhausted: false })
  }

  g.bag = [5]; g.phase = 3; g.players[0].myth = 0
  g = apply(g, 0, { a: 'myth' })
  let sawAllyHarm = false
  let safety = 0
  while (g.question && safety++ < 20) {
    if (g.question.title && /perdas nos aliados/.test(g.question.title)) {
      sawAllyHarm = true
      const amuletOpt = g.question.options.find(([k]) => k.startsWith('amuletH:'))
      assert.ok(amuletOpt, 'Deve oferecer Amuleto da Mamãe para proteger aliado')
      g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, value: amuletOpt[0] })
      continue
    }
    g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
  }
  assert.equal(sawAllyHarm, true, '#52 deve abrir modal allyHarm para aliados')
  assert.ok(g.table.find(c => c.id === 'ally-test'), 'Aliado protegido pelo Amuleto da Mamãe deve sobreviver sem horror')
  assert.equal(g.table.find(c => c.id === 'ally-test').horror, 0)

  // Também validar #46 Verso abrindo allyHarm e aplicando dano/horror ao aliado
  let g46 = startGame('shots_in_the_dark', 2)
  const agitator = g46.table.find(c => c.zone === 'Mapa' && c.key.includes('24100'))
  g46.players[0].spot = agitator.spot
  g46 = apply(g46, 0, { a: 'guided', name: 'Atacar', id: agitator.id })
  g46.roll.dice = [6]; g46.roll.hits = 1
  g46 = apply(g46, 0, { a: 'resolve' })
  g46 = apply(g46, 0, { a: 'answer', nonce: g46.question.nonce, value: 'accept' })
  g46 = apply(g46, 0, { a: 'answer', nonce: g46.question.nonce, value: '0' })
  g46.players[0].spot = 'La Bella Luna'
  g46.players[0].used = []
  g46 = apply(g46, 0, { a: 'chapter', step: 'shots45DoubleCross' })
  g46.roll.dice = [6]; g46.roll.hits = 1
  g46 = apply(g46, 0, { a: 'resolve' })
  const a46 = g46.piles.aliados.shift()
  g46.table.push({ id: 'ally-46', key: a46, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
  const c46id = view(g46, 0).table.find(c => c.zone === 'Códice' && c.name === '46').id
  g46.table.find(c => c.id === c46id).side = 'back'
  g46.scenarioState.gangDamage = 2; g46.scenarioState.gangHorror = 0
  g46 = apply(g46, 0, { a: 'chapter', step: 'shots46BackTest' })
  g46.roll.dice = [1]; g46.roll.hits = 0
  g46 = apply(g46, 0, { a: 'resolve' })
  let saw46Ally = false
  let guard = 0
  while (g46.question && guard++ < 20) {
    if (g46.question.title && /perdas nos aliados/.test(g46.question.title)) {
      saw46Ally = true
      g46 = apply(g46, g46.question.seat, { a: 'answer', nonce: g46.question.nonce, value: 'apply' })
      continue
    }
    g46 = apply(g46, g46.question.seat, { a: 'answer', nonce: g46.question.nonce, ...(g46.question.type === 'harm' ? { rows: [] } : { value: g46.question.options[0][0] }) })
  }
  assert.equal(saw46Ally, true, '#46 Verso deve abrir modal allyHarm para aliados')
})
