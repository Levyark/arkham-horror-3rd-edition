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
  let g = lobby('AZ-16')
  join(g, 'Ana')
  join(g, 'Beto')
  g = play(g, 'hero', {hero: 'agnes-baker', choice: 0})
  g = play(g, 'hero', {hero: 'calvin-wright', choice: 0, player: 1}, 1)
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

const addDoom = (g, spot) => play(g, 'token', {type: 'Perdição', spot})
const shop = 'Botica de Curiosidades'

test('955000 · Rebento patrulha para a maior perdição e engaja a menor Influência no destino', {skip: !installed}, () => {
  let game = readyAt(955000, street)
  game.players.forEach(p => { p.spot = shop })
  const influence = game.players.map(p => catalog.people[p.hero].skills.Influência)
  assert.ok(influence[0] < influence[1])
  for (const spot of [docks, shop, shop]) game = addDoom(game, spot)
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 955000).spot, enemy(result, 955000).engaged], [shop, 0])
  assert.deepEqual(doom(result), doom(game))
  losses(game, result, 1, 1)
})

test('955000 · Rebento avança dois passos em direção ao máximo distante', {skip: !installed}, () => {
  const game = addDoom(readyAt(955000, docks), shop)
  game.players.forEach(p => { p.spot = shop })
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 955000).spot, enemy(result, 955000).engaged], [station, null])
  losses(game, result, 0, 0)
})

for (const [id, skill] of [[955200, 'Observação'], [955700, 'Força']]) {
  test(`${id} · caçador prefere maior ${skill} mesmo sendo a presa mais distante`, {skip: !installed}, () => {
    const game = readyAt(id, street)
    game.players[0].spot = docks
    game.players[1].spot = here
    const skillValues = game.players.map(p => catalog.people[p.hero].skills[skill])
    assert.ok(skillValues[1] > skillValues[0])
    const result = attack(game)
    assert.ok(!result.question)
    assert.deepEqual([enemy(result, id).spot, enemy(result, id).engaged], [here, 1])
    const expected = health(game)
    expected[1][0]--
    expected[1][1]--
    assert.deepEqual(health(result), expected)
  })

  test(`${id} · ao chegar a dois investigadores, engaja apenas a maior ${skill}`, {skip: !installed}, () => {
    const game = readyAt(id, station)
    game.players[1].spot = here
    const result = attack(game)
    assert.ok(!result.question)
    assert.deepEqual([enemy(result, id).spot, enemy(result, id).engaged], [here, 1])
    const expected = health(game)
    expected[1][0]--
    expected[1][1]--
    assert.deepEqual(health(result), expected)
  })
}

for (const face of [2, 6]) {
  test(`955200 · evasão aplica Observação +1 e só o sucesso exaure — dado ${face}`, {skip: !installed}, () => {
    const game = setup(955200)
    const pending = action(game, 955200, 'Evadir', 2, 2, face)
    assert.equal(pending.roll.skill, 'Observação')
    assert.deepEqual(pending.roll.dice, [2, 2, face])
    const result = play(pending, 'resolve')
    assert.equal(enemy(result, 955200).exhausted, face === 6)
    assert.equal(enemy(result, 955200).engaged, face === 6 ? null : 0)
    losses(game, result, 0, 0)
  })
}

test('955400 · Suplicante elusivo espreita e põe perdição no espaço ocupado sem atacar', {skip: !installed}, () => {
  const game = play(setup(), 'reserve', {name: 'Suplicante Crepuscular', spot: here})
  assert.equal(enemy(game, 955400).engaged ?? null, null)
  const result = attack(game)
  assert.equal(enemy(result, 955400).engaged ?? null, null)
  assert.equal(enemy(result, 955400).spot, here)
  assert.deepEqual(doom(result), [here])
  losses(game, result, 0, 0)
})

test('955400 · atacá-lo engaja e seu ataque posterior causa só horror, sem perdição', {skip: !installed}, () => {
  const game = readyAt(955400, here)
  const engaged = play(action(game, 955400, 'Atacar', 2, 2), 'resolve')
  assert.equal(enemy(engaged, 955400).engaged, 0)
  const result = attack(engaged)
  losses(game, result, 0, 2)
  assert.deepEqual(doom(result), [])
})

test('955500 · Serviçal segue o instável apesar de haver mais perdição em outro espaço', {skip: !installed}, () => {
  const game = addDoom(addDoom(readyAt(955500, street), docks), docks)
  game.players.forEach((p, i) => {
    p.spot = station
    p.stats.Pistas = i ? 2 : 0
  })
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 955500).spot, enemy(result, 955500).engaged], [station, 1])
  const expected = health(game)
  expected[1][0]--
  expected[1][1]--
  assert.deepEqual(health(result), expected)
  assert.deepEqual(doom(result), [docks, docks])
})

test('955500 · último evento define a rota e o Serviçal para após dois passos', {skip: !installed}, () => {
  const game = readyAt(955500, docks)
  const key = 'eventos-0-e98ff0'
  const pile = Object.values(game.piles).find(cards => cards.includes(key))
  assert.ok(pile)
  game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 955500).spot, enemy(result, 955500).engaged], ['Rua Residencial 1', null])
  assert.deepEqual(result.discards.eventos, [key])
  losses(game, result, 0, 0)
})

test('955700 · espólio é entregue só na derrota por ataque', {skip: !installed}, () => {
  for (const damage of [0, 1]) {
    const game = setup(955700)
    enemy(game, 955700).damage = damage
    const pending = action(game, 955700, 'Atacar', 6, 2)
    const result = play(reload(pending), 'resolve')
    if (damage) assert.equal(enemy(result, 955700), undefined)
    else assert.equal(enemy(result, 955700).damage, 1)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + damage)
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
    losses(game, result, 0, 0)
  }
})

