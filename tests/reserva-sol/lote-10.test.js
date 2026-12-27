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
  let g = lobby('AZ-10')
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

for (const [id, criterion] of [[23600, 'Dinheiro'], [24300, 'Pistas']]) {
  for (const prey of [0, 1]) {
    test(`${id} · caçador persegue o maior valor de ${criterion} no assento ${prey}`, {skip: !installed}, () => {
      const game = readyAt(id, street)
      game.players[1].spot = docks
      game.players.forEach((p, i) => { p.stats[criterion] = i === prey ? 3 : 0 })
      const result = attack(game)
      assert.ok(!result.question)
      assert.equal(enemy(result, id).spot, game.players[prey].spot)
      const expected = health(game)
      expected[prey][0]--
      assert.deepEqual(health(result), expected)
    })
  }

  test(`${id} · Enorme ataca ambos no espaço mesmo com valores diferentes de ${criterion}`, {skip: !installed}, () => {
    const game = readyAt(id, here)
    game.players[1].spot = here
    game.players[0].stats[criterion] = 3
    game.players[1].stats[criterion] = 0
    const result = attack(game)
    assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida - 1, sanidade]))
    assert.equal(enemy(result, id).spot, here)
    assert.equal(enemy(result, id).exhausted, false)
  })
}

test('24100 · Agitador elusivo espreita no próprio espaço sem engajar', {skip: !installed}, () => {
  const game = play(setup(), 'reserve', {name: 'Agitador Ineficaz', spot: here})
  assert.equal(enemy(game, 24100).engaged ?? null, null)
  const result = attack(game)
  assert.equal(enemy(result, 24100).engaged ?? null, null)
  assert.equal(enemy(result, 24100).spot, here)
  assert.deepEqual(doom(result), [here])
  losses(game, result, 0, 0)
})

test('24100 · atacar o Agitador engaja, e o ataque dele substitui a ativação de espreitador', {skip: !installed}, () => {
  const game = readyAt(24100, here)
  const engaged = play(action(game, 24100, 'Atacar', 2, 2), 'resolve')
  assert.equal(enemy(engaged, 24100).engaged, 0)
  const result = attack(engaged)
  losses(game, result, 1, 0)
  assert.deepEqual(doom(result), [])
})

test('24400 · Executor patrulha para a maior perdição e engaja a menor Observação no destino', {skip: !installed}, () => {
  let game = readyAt(24400, street)
  game.players[0].spot = shop
  game.players[1].spot = shop
  const observation = game.players.map(p => catalog.people[p.hero].skills.Observação)
  assert.notEqual(observation[0], observation[1])
  const prey = observation[0] < observation[1] ? 0 : 1
  for (const spot of [shop, shop, docks]) game = play(game, 'token', {type: 'Perdição', spot})
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 24400).spot, shop)
  assert.equal(enemy(result, 24400).engaged, prey)
  const expected = health(game)
  expected[prey][0]--
  assert.deepEqual(health(result), expected)
  assert.deepEqual(doom(result), [shop, shop, docks].sort())
})

test('24400 · a patrulha percorre no máximo dois espaços e não ataca à distância', {skip: !installed}, () => {
  let game = readyAt(24400, docks)
  game.players.forEach(p => { p.spot = shop })
  game = play(game, 'token', {type: 'Perdição', spot: shop})
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 24400).spot, station)
  assert.equal(enemy(result, 24400).engaged, null)
  losses(game, result, 0, 0)
})

test('24500 · o líder escolhe apenas entre espaços adjacentes ao Terror Mórfico', {skip: !installed}, () => {
  const game = readyAt(24500, shop)
  game.players[1].spot = docks
  game.leader = 1
  const pending = attack(game)
  assert.equal(pending.question.seat, 1)
  assert.deepEqual(pending.question.options.map(([spot]) => spot).sort(), [station, here].sort())
  assert.deepEqual(doom(pending), [])
  const nonce = pending.question.nonce
  assert.throws(() => play(pending, 'answer', {nonce, value: shop}, 1), /opção disponível/)
  const result = play(reload(pending), 'answer', {nonce, value: station}, 1)
  assert.deepEqual(doom(result), [station])
  assert.equal(enemy(result, 24500).spot, shop)
  assert.deepEqual(health(result), health(game))
  assert.throws(() => play(result, 'answer', {nonce, value: station}, 1), /Decisão já encerrada/)
})

test('24500 · no espaço dos investigadores, Terror Mórfico ataca os dois e não espreita', {skip: !installed}, () => {
  const game = readyAt(24500, here)
  game.players[1].spot = here
  const result = attack(game)
  assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida - 2, sanidade - 2]))
  assert.deepEqual(doom(result), [])
})

test('24500 · Elite exige quatro danos com dois investigadores e só a derrota concede espólio', {skip: !installed}, () => {
  for (const damage of [2, 3]) {
    const game = readyAt(24500, here)
    enemy(game, 24500).damage = damage
    const result = play(action(game, 24500, 'Atacar', 6), 'resolve')
    if (damage === 2) assert.equal(enemy(result, 24500).damage, 3)
    else assert.equal(enemy(result, 24500), undefined)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(damage === 3))
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
  }
})

