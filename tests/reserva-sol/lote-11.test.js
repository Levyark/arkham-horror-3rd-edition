import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply, catalog, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const here = 'Gazeta de Arkham'
const play = (g, a, fields = {}, seat = 0) => apply(g, seat, {a, ...fields})
const reload = g => JSON.parse(JSON.stringify(g))
const health = g => g.players.map(p => [p.stats.Vida, p.stats.Sanidade])
const enemy = (g, id) => g.table.find(c => c.key === 'reserve-' + id)

function setup(...ids) {
  let g = lobby('AZ-11')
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
const docks = 'Docas do Rio'

function readyAt(id, spot) {
  const game = setup(id)
  Object.assign(enemy(game, id), {engaged: null, side: 'back', spot})
  return game
}

const station = 'Estação Ferroviária'
const street = 'Rua Arborizada 1'
const shop = 'Botica de Curiosidades'

test('24600 · Falastrão elusivo coloca perdição local sem atacar quem está ali', {skip: !installed}, () => {
  const game = play(setup(), 'reserve', {name: 'Falastrão', spot: here})
  assert.equal(enemy(game, 24600).engaged ?? null, null)
  const result = attack(game)
  assert.equal(enemy(result, 24600).spot, here)
  assert.equal(enemy(result, 24600).engaged ?? null, null)
  assert.deepEqual(doom(result), [here])
  losses(game, result, 0, 0)
})

test('24600 · ao ser atacado, engaja e causa dano em sua fase sem espreitar', {skip: !installed}, () => {
  const game = readyAt(24600, here)
  const engaged = play(action(game, 24600, 'Atacar', 2, 2), 'resolve')
  assert.equal(enemy(engaged, 24600).engaged, 0)
  const result = attack(engaged)
  losses(game, result, 1, 0)
  assert.deepEqual(doom(result), [])
})

test('24700 · patrulha para a maior perdição e escolhe a menor Força no destino', {skip: !installed}, () => {
  let game = readyAt(24700, street)
  game.players.forEach(p => { p.spot = shop })
  for (const spot of [docks, shop, shop]) game = play(game, 'token', {type: 'Perdição', spot})
  const strength = game.players.map(p => catalog.people[p.hero].skills.Força)
  assert.notEqual(strength[0], strength[1])
  const prey = strength[0] < strength[1] ? 0 : 1
  const result = attack(game)
  assert.equal(enemy(result, 24700).spot, shop)
  assert.equal(enemy(result, 24700).engaged, prey)
  const expected = health(game)
  expected[prey][0]--
  assert.deepEqual(health(result), expected)
  assert.deepEqual(doom(result), doom(game))
})

test('24700 · empate de perdição e distância vai ao líder e sobrevive à recarga', {skip: !installed}, () => {
  let game = readyAt(24700, station)
  for (const spot of [here, shop]) game = play(game, 'token', {type: 'Perdição', spot})
  const pending = attack(game)
  assert.equal(pending.question.seat, game.leader)
  assert.deepEqual(pending.question.options.map(([spot]) => spot).sort(), [here, shop].sort())
  assert.deepEqual(health(pending), health(game))
  const result = play(reload(pending), 'answer', {nonce: pending.question.nonce, value: shop})
  assert.equal(enemy(result, 24700).spot, shop)
  assert.equal(enemy(result, 24700).engaged, 1)
  assert.deepEqual(health(result), [health(game)[0], [health(game)[1][0] - 1, health(game)[1][1]]])
})

test('91100 · Titã caça a menor Observação mesmo quando está mais longe', {skip: !installed}, () => {
  const game = readyAt(91100, street)
  game.players[0].spot = docks
  game.players[1].spot = here
  const observation = game.players.map(p => catalog.people[p.hero].skills.Observação)
  assert.ok(observation[1] < observation[0])
  const result = attack(game)
  assert.equal(enemy(result, 91100).spot, here)
  const expected = health(game)
  expected[1][0] -= 2
  expected[1][1]--
  assert.deepEqual(health(result), expected)
})

test('91100 · Enorme ataca ambos no mesmo espaço e a evasão libera apenas o autor', {skip: !installed}, () => {
  const game = readyAt(91100, here)
  game.players[1].spot = here
  const attacked = attack(game)
  assert.deepEqual(health(attacked), health(game).map(([vida, sanidade]) => [vida - 2, sanidade - 1]))
  const escaped = play(action(game, 91100, 'Evadir', 6), 'resolve')
  assert.equal(enemy(escaped, 91100).exhausted, false)
  assert.equal(view(escaped, 0).blocked, false)
  assert.equal(view(escaped, 1).blocked, true)
})

function seedItem(game, key) {
  const pile = game.piles.itens
  const index = pile.indexOf(key)
  if (index >= 0) {
    pile.splice(index, 1)
    game.table.push({id: 'item-para-alocar', key, zone: 'Mão', owner: 0, side: 'front', spot: null})
  } else {
    const card = game.table.find(c => c.key === key && c.zone === 'Vitrine')
    assert.ok(card)
    Object.assign(card, {zone: 'Mão', owner: 0})
  }
}

for (const recipient of ['investigador', 'aliado', 'item']) {
  test(`91200 · Alimentar-se contabiliza o dano efetivo ao ${recipient}`, {skip: !installed}, () => {
    const game = setup(91200)
    enemy(game, 91200).damage = 2
    game.players[0].assets = ['Duque']
    seedItem(game, 'itens-6-dc022c')
    const pending = attack(game)
    assert.deepEqual([pending.question.seat, pending.question.damage, pending.question.horror], [0, 2, 1])
    assert.equal(enemy(pending, 91200).damage, 2)
    const receiver = view(pending, 0).resources.find(c => c.name === (recipient === 'aliado' ? 'Duque' : 'Analgésicos'))
    assert.ok(receiver)
    const rows = recipient === 'investigador' ? [] : [{id: receiver.id, damage: 1, horror: 0}]
    const result = play(reload(pending), 'answer', {nonce: pending.question.nonce, rows})
    losses(game, result, recipient === 'investigador' ? 2 : 1, 1)
    assert.equal(enemy(result, 91200).damage, recipient === 'item' ? 1 : 0)
    if (rows.length) assert.equal(view(result, 0).resources.find(c => c.id === receiver.id).damage, 1)
  })
}

test('91200 · alimentar-se não recupera além da vida máxima', {skip: !installed}, () => {
  const game = setup(91200)
  enemy(game, 91200).damage = 1
  const result = attack(game)
  losses(game, result, 2, 1)
  assert.equal(enemy(result, 91200).damage, 0)
})

test('91300 · persegue diretamente a maior Força entre espaços distantes', {skip: !installed}, () => {
  const game = readyAt(91300, docks)
  const strength = game.players.map(p => catalog.people[p.hero].skills.Força)
  assert.ok(strength[1] > strength[0])
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 91300).spot, shop)
  assert.equal(enemy(result, 91300).engaged, 1)
  const expected = health(game)
  expected[1][0]--
  expected[1][1] -= 2
  assert.deepEqual(health(result), expected)
})

for (const face of [2, 6]) {
  test(`91300 · retalia somente o ataque sem dano contra ele — dado ${face}`, {skip: !installed}, () => {
    const game = setup(91300)
    const result = play(action(game, 91300, 'Atacar', face), 'resolve')
    assert.equal(enemy(result, 91300).damage, Number(face === 6))
    losses(game, result, face === 2 ? 1 : 0, face === 2 ? 2 : 0)
  })
}

test('91300 · retalia mesmo se o ataque acertar outro monstro engajado', {skip: !installed}, () => {
  const game = setup(91300, 24700)
  const result = play(action(game, 24700, 'Atacar', 6, 2), 'resolve')
  assert.equal(enemy(result, 24700).damage, 1)
  assert.equal(enemy(result, 91300).damage, 0)
  losses(game, result, 1, 2)
})

