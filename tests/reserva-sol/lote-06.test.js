import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const here = 'Gazeta de Arkham'
const station = 'Estação Ferroviária'
const play = (g, a, fields = {}, seat = 0) => apply(g, seat, {a, ...fields})
const reload = g => JSON.parse(JSON.stringify(g))
const health = g => g.players.map(p => [p.stats.Vida, p.stats.Sanidade])
const enemy = (g, id) => g.table.find(c => c.key === 'reserve-' + id)

function setup(...ids) {
  let g = lobby('AZ-06')
  join(g, 'Ana')
  join(g, 'Beto')
  g = play(g, 'hero', {hero: 'agnes-baker', choice: 0})
  g = play(g, 'start', {expanded: true})
  g.players.forEach((p, i) => {
    p.assets = []
    p.focus = []
    p.spot = i ? 'Botica de Curiosidades' : here
  })
  g.tokens = []
  g.piles.eventos.push(...g.discards.eventos.splice(0))
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  for (const id of ids) {
    g.table.push({
      key: 'reserve-' + id, id: 'enemy-' + id, zone: 'Mapa', owner: null,
      spot: here, side: 'front', engaged: 0, exhausted: false, damage: 0, angle: 0
    })
  }
  return g
}

function attack(g) {
  return play({...g, phase: 1}, 'monsters')
}

function action(game, id, name, ...faces) {
  const dice = faces.map(value => ({kind: 'int/1/7', value}))
  const pending = playback(dice, () => play(game, 'guided', {name, id: enemy(game, id).id}))
  assert.deepEqual(health(pending), health(game))
  return pending
}

function losses(before, after, damage, horror) {
  const expected = health(before)
  expected[0][0] -= damage
  expected[0][1] -= horror
  assert.deepEqual(health(after), expected)
}

const doom = g => g.tokens.filter(t => t.type === 'Perdição').map(t => t.spot).sort()
const addDoom = (g, spot) => play(g, 'token', {type: 'Perdição', spot})
const docks = 'Docas do Rio'

function readyAt(id, spot) {
  const game = setup(id)
  Object.assign(enemy(game, id), {engaged: null, side: 'back', spot})
  return game
}

test('950700 · o Híbrido transfere só uma perdição local após concluir a alocação', {skip: !installed}, () => {
  const game = addDoom(addDoom(addDoom(setup(950700), here), here), station)
  game.players[0].assets = ['Duque']
  const pending = attack(game)
  assert.equal(pending.question.type, 'harm')
  assert.equal(pending.question.seat, 0)
  assert.deepEqual(doom(pending), doom(game))
  assert.equal(pending.track.Perdição, game.track.Perdição)
  const answer = {nonce: pending.question.nonce, rows: []}
  const result = play(reload(pending), 'answer', answer)
  losses(game, result, 1, 1)
  assert.deepEqual(doom(result), [station, here].sort())
  assert.equal(result.track.Perdição, game.track.Perdição + 1)
  assert.throws(() => play(result, 'answer', answer), /Decisão já encerrada/)
})

test('950700 · sem perdição local o Híbrido não transfere a de outro espaço', {skip: !installed}, () => {
  const game = addDoom(setup(950700), station)
  const result = attack(game)
  losses(game, result, 1, 1)
  assert.deepEqual(doom(result), [station])
  assert.equal(result.track.Perdição, game.track.Perdição)
})

for (const id of [950700, 951300]) {
  test(`${id} · espreitador preparado coloca uma perdição no instável e fica no lugar`, {skip: !installed}, () => {
    const game = readyAt(id, docks)
    const result = attack(game)
    assert.deepEqual(doom(result), [station])
    assert.equal(result.track.Perdição, game.track.Perdição)
    assert.equal(enemy(result, id).spot, docks)
    losses(game, result, 0, 0)
  })
}

test('951200 · derrota em ataque entrega ao atacante exatamente o aliado do topo', {skip: !installed}, () => {
  const game = setup(951200)
  const pile = game.piles.aliados
  const index = pile.indexOf('tts-36700')
  assert.ok(index >= 0)
  pile.unshift(...pile.splice(index, 1))
  const pending = action(game, 951200, 'Atacar', 6, 6)
  assert.deepEqual(pending.piles.aliados, pile)
  const result = play(reload(pending), 'resolve')
  assert.equal(enemy(result, 951200), undefined)
  assert.deepEqual(result.piles.monstros, game.piles.monstros)
  assert.deepEqual(result.piles.aliados, pile.slice(1))
  assert.deepEqual(result.piles.feiticos, game.piles.feiticos)
  const cards = result.table.filter(c => c.key === pile[0])
  assert.deepEqual(cards.map(c => [c.owner, c.zone]), [[0, 'Mão']])
  assert.ok(view(result, 0).resources.some(r => r.tts === 36700 && r.type === 'Aliado'))
  assert.ok(!view(result, 1).table.some(c => c.id === cards[0].id))
})

test('951200 · dano não letal e derrota posterior pelo Capanga não dão aliado', {skip: !installed}, () => {
  const game = setup(951200)
  const wounded = play(action(game, 951200, 'Atacar', 6, 2), 'resolve')
  assert.equal(enemy(wounded, 951200).damage, 1)
  assert.deepEqual(wounded.piles.aliados, game.piles.aliados)
  const fetched = play(wounded, 'fetch', {deck: 'especiais', name: 'Capanga'})
  const card = fetched.table.find(c => c.key === 'tts-44100')
  const equipped = play(fetched, 'card', {id: card.id, op: 'hand'})
  const offer = view(equipped, 0).opportunities.find(o => o.key.startsWith('44100:'))
  const result = play(equipped, 'opportunity', {
    key: offer.key, value: enemy(equipped, 951200).id, expected: equipped.revision
  })
  assert.equal(enemy(result, 951200), undefined)
  assert.deepEqual(result.piles.aliados, game.piles.aliados)
})

test('951200 · espreitador causa um dano a cada investigador em espaços distintos', {skip: !installed}, () => {
  const game = readyAt(951200, docks)
  const expected = health(game)
  for (const stats of expected) stats[0]--
  assert.deepEqual(health(attack(game)), expected)
})

test('951300 · Lorde elusivo só engaja ao ser atacado e coloca perdição após seu próprio ataque', {skip: !installed}, () => {
  const game = play(setup(), 'reserve', {name: 'Lorde Pálido', spot: here})
  assert.equal(enemy(game, 951300).engaged ?? null, null)
  const engaged = play(action(game, 951300, 'Atacar', 2), 'resolve')
  assert.equal(enemy(engaged, 951300).engaged, 0)
  assert.deepEqual(doom(engaged), [])
  const result = attack(engaged)
  losses(game, result, 1, 1)
  assert.deepEqual(doom(result), [here])
})

test('951400 · Capturador atrasa apenas a vítima após alocar o dano', {skip: !installed}, () => {
  const game = setup(951400)
  game.players[0].assets = ['Duque']
  const pending = attack(game)
  assert.equal(pending.question.seat, 0)
  assert.equal(pending.question.type, 'harm')
  assert.equal(pending.players[0].stats.Atraso, 0)
  const result = play(reload(pending), 'answer', {nonce: pending.question.nonce, rows: []})
  losses(game, result, 1, 0)
  assert.deepEqual(result.players.map(p => p.stats.Atraso), [1, 0])
})

test('951400 · evasão permite agir sem exaurir o Capturador e ele reengaja depois', {skip: !installed}, () => {
  const game = setup(951400)
  const evaded = play(action(game, 951400, 'Evadir', 6), 'resolve')
  assert.equal(enemy(evaded, 951400).exhausted, false)
  assert.equal(enemy(evaded, 951400).engaged, null)
  assert.equal(evaded.players[0].stats.Atraso, 0)
  const result = play(evaded, 'action', {name: 'Coletar recursos'})
  assert.equal(enemy(result, 951400).engaged, 0)
  assert.equal(result.players[0].stats.Atraso, 0)
})

test('951400 · derrota por ataque local impede o atraso', {skip: !installed}, () => {
  const game = setup(951400)
  const result = play(action(game, 951400, 'Atacar', 6), 'resolve')
  assert.equal(enemy(result, 951400), undefined)
  assert.equal(result.players[0].stats.Atraso, 0)
  losses(game, result, 0, 0)
})

test('951500 · Carniceiro arrasta só a vítima e deixa o outro inimigo antes do ataque seguinte', {skip: !installed}, () => {
  const game = addDoom(addDoom(addDoom(setup(951500, 950700), docks), docks), station)
  const result = attack(game)
  losses(game, result, 1, 1)
  assert.equal(result.players[0].spot, docks)
  assert.equal(result.players[1].spot, game.players[1].spot)
  assert.equal(enemy(result, 951500).spot, docks)
  assert.equal(enemy(result, 951500).engaged, 0)
  assert.equal(enemy(result, 950700).spot, here)
  assert.equal(enemy(result, 950700).engaged, null)
  assert.deepEqual(doom(result), doom(game))
})

test('951500 · empate entre dois máximos exige escolha e a retomada não repete o ataque', {skip: !installed}, () => {
  const game = addDoom(addDoom(setup(951500), docks), station)
  const pending = attack(game)
  losses(game, pending, 1, 1)
  assert.equal(pending.question.type, 'pick')
  assert.equal(pending.question.seat, game.leader)
  assert.deepEqual(pending.question.options.map(([v]) => v).sort(), [station, docks].sort())
  const nonce = pending.question.nonce
  assert.throws(() => play(pending, 'answer', {nonce, value: here}), /opção disponível/)
  const result = play(reload(pending), 'answer', {nonce, value: docks})
  assert.equal(result.players[0].spot, docks)
  assert.equal(enemy(result, 951500).spot, docks)
  assert.deepEqual(health(result), health(pending))
})

test('951500 · vítima diferente do líder não assume o desempate coletivo', {skip: !installed}, () => {
  const game = addDoom(addDoom(setup(951500), docks), station)
  const card = enemy(game, 951500)
  card.engaged = 1
  card.spot = game.players[1].spot
  const pending = attack(game)
  assert.equal(pending.question.seat, game.leader)
  const result = play(pending, 'answer', {nonce: pending.question.nonce, value: docks}, game.leader)
  assert.equal(result.players[1].spot, docks)
  assert.equal(result.players[0].spot, here)
})

