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
  let g = lobby('AZ-15')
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

for (const [id, reaches] of [[953100, false], [953700, true]]) {
  test(`${id} · caça quem tem mais pistas e respeita o limite de movimento`, {skip: !installed}, () => {
    const game = readyAt(id, docks)
    game.players[0].spot = 'Ilha Não Visitada'
    game.players[0].stats.Pistas = 0
    game.players[1].stats.Pistas = 2
    assert.equal(game.players[1].spot, shop)
    const result = attack(game)
    assert.ok(!result.question)
    const card = enemy(result, id)
    assert.equal(card.spot, reaches ? shop : station)
    assert.equal(card.engaged, reaches ? 1 : null)
    const expected = health(game)
    if (reaches) {
      expected[1][0]--
      expected[1][1] -= 2
    }
    assert.deepEqual(health(result), expected)
  })

  test(`${id} · ao chegar a dois investigadores, engaja apenas quem tem mais pistas`, {skip: !installed}, () => {
    const game = readyAt(id, station)
    game.players[0].spot = shop
    game.players[0].stats.Pistas = 0
    game.players[1].stats.Pistas = 2
    const result = attack(game)
    assert.ok(!result.question)
    assert.deepEqual([enemy(result, id).spot, enemy(result, id).engaged], [shop, 1])
    const expected = health(game)
    expected[1][0] -= id === 953100 ? 2 : 1
    expected[1][1] -= id === 953100 ? 1 : 2
    assert.deepEqual(health(result), expected)
  })
}

for (const [id, loot] of [[953100, 0], [953300, 1]]) {
  test(`${id} · Elite 1 exige quatro danos e respeita o espólio impresso`, {skip: !installed}, () => {
    for (const lethal of [false, true]) {
      const game = setup(id)
      enemy(game, id).damage = lethal ? 3 : 2
      const result = play(action(game, id, 'Atacar', 6), 'resolve')
      if (lethal) assert.equal(enemy(result, id), undefined)
      else assert.equal(enemy(result, id).damage, 3)
      assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + (lethal ? loot : 0))
      assert.deepEqual(result.piles.monstros, game.piles.monstros)
    }
  })
}

for (const local of [true, false]) {
  test(`953300 · espreitador transfere uma perdição do próprio espaço quando há ficha — ${local}`, {skip: !installed}, () => {
    let game = addDoom(readyAt(953300, docks), station)
    if (local) game = addDoom(addDoom(game, docks), docks)
    const result = attack(game)
    assert.equal(enemy(result, 953300).spot, docks)
    assert.equal(result.track.Perdição, game.track.Perdição + Number(local))
    assert.deepEqual(doom(result), (local ? [station, docks] : [station]).sort())
    losses(game, result, 0, 0)
  })
}

test('953300 · já engajado causa dois danos e dois horrores sem espreitar', {skip: !installed}, () => {
  const game = addDoom(setup(953300), here)
  const result = attack(game)
  losses(game, result, 2, 2)
  assert.deepEqual(doom(result), [here])
  assert.equal(result.track.Perdição, game.track.Perdição)
})

test('954000 · patrulha até o instável e engaja maior Conhecimento mesmo com perdição em outro espaço', {skip: !installed}, () => {
  const game = addDoom(addDoom(readyAt(954000, street), docks), docks)
  game.players.forEach(p => { p.spot = station })
  assert.ok(catalog.people[game.players[0].hero].skills.Conhecimento > catalog.people[game.players[1].hero].skills.Conhecimento)
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 954000).spot, enemy(result, 954000).engaged], [station, 0])
  losses(game, result, 2, 1)
  assert.deepEqual(doom(result), [docks, docks])
})

test('954000 · descarte muda o rumo e a patrulha para após dois passos', {skip: !installed}, () => {
  const game = readyAt(954000, docks)
  const key = 'eventos-0-e98ff0'
  const pile = Object.values(game.piles).find(cards => cards.includes(key))
  assert.ok(pile)
  game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 954000).spot, 'Rua Residencial 1')
  assert.equal(enemy(result, 954000).engaged, null)
  assert.deepEqual(result.discards.eventos, [key])
  losses(game, result, 0, 0)
})

test('954300 · chega à maior perdição em dois passos e ataca menor Determinação', {skip: !installed}, () => {
  let game = readyAt(954300, street)
  game.players[0].spot = shop
  const determination = game.players.map(p => catalog.people[p.hero].skills.Determinação)
  assert.ok(determination[1] < determination[0])
  for (const spot of [docks, shop, shop]) game = addDoom(game, spot)
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual([enemy(result, 954300).spot, enemy(result, 954300).engaged], [shop, 1])
  const expected = health(game)
  expected[1][0]--
  expected[1][1]--
  assert.deepEqual(health(result), expected)
  assert.deepEqual(doom(result), doom(game))
})

test('954300 · empate entre máximos equidistantes é decidido pelo líder após recarga', {skip: !installed}, () => {
  const game = addDoom(addDoom(readyAt(954300, station), here), shop)
  game.leader = 1
  const pending = attack(game)
  assert.equal(pending.question.seat, 1)
  assert.deepEqual(pending.question.options.map(([spot]) => spot).sort(), [here, shop].sort())
  assert.deepEqual(health(pending), health(game))
  const nonce = pending.question.nonce
  assert.throws(() => play(pending, 'answer', {nonce, value: docks}, 1), /opção disponível/)
  const result = play(reload(pending), 'answer', {nonce, value: here}, 1)
  assert.deepEqual([enemy(result, 954300).spot, enemy(result, 954300).engaged], [here, 0])
  assert.deepEqual(doom(result), doom(game))
  losses(game, result, 1, 1)
  assert.throws(() => play(result, 'answer', {nonce, value: here}, 1), /Decisão já encerrada/)
})
