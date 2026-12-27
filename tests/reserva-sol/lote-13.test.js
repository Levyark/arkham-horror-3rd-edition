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
  let g = lobby('AZ-13')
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
const shop = 'Botica de Curiosidades'

function castStorm(game, target, face = 6) {
  game.players[0].assets = ['Chame a Tempestade']
  const spell = view(game, 0).resources.find(r => r.name === 'Chame a Tempestade')
  assert.ok(spell)
  const dice = [face, 2, 2].map(value => ({kind: 'int/1/7', value}))
  return playback(dice, () => play(game, 'activate', {id: spell.id, place: target}))
}

test('950900 · caçador segue quem tem mais dano mesmo quando está a dois passos', {skip: !installed}, () => {
  const game = readyAt(950900, street)
  game.players[1].spot = docks
  game.players[0].stats.Vida -= 2
  const result = attack(game)
  assert.equal(enemy(result, 950900).spot, here)
  assert.equal(enemy(result, 950900).engaged, 0)
  losses(game, result, 2, 1)
})

test('950900 · Implacável ignora dano remoto mas aceita o mesmo feitiço no próprio espaço', {skip: !installed}, () => {
  for (const target of [station, here]) {
    const game = readyAt(950900, target)
    enemy(game, 950900).damage = 1
    const pending = castStorm(game, target)
    assert.equal(pending.roll.hits, 1)
    const result = play(reload(pending), 'resolve')
    assert.equal(enemy(result, 950900).damage, target === here ? 2 : 1)
    assert.equal(enemy(result, 950900).spot, target)
    assert.deepEqual(doom(result), [target])
    assert.deepEqual(health(result), health(pending))
  }
})

test('950900 · a evasão libera uma ação e o Caçador reengaja sem ficar exausto', {skip: !installed}, () => {
  const game = setup(950900)
  const escaped = play(action(game, 950900, 'Evadir', 6), 'resolve')
  assert.deepEqual([enemy(escaped, 950900).engaged, enemy(escaped, 950900).exhausted], [null, false])
  assert.equal(view(escaped, 0).blocked, false)
  const result = play(escaped, 'action', {name: 'Coletar recursos'})
  assert.equal(enemy(result, 950900).engaged, 0)
  assert.equal(view(result, 0).blocked, true)
  losses(game, result, 0, 0)
})

test('951000 · Fera patrulha três passos até o instável e ataca os dois investigadores ali', {skip: !installed}, () => {
  const game = readyAt(951000, station)
  const key = 'eventos-0-e98ff0'
  const pile = Object.values(game.piles).find(cards => cards.includes(key))
  assert.ok(pile)
  game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  game.players.forEach(p => { p.spot = 'Praça da Independência' })
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 951000).spot, 'Praça da Independência')
  assert.deepEqual(health(result), health(game).map(([v, s]) => [v - 2, s - 1]))
})

test('951000 · Enorme ataca ambos, independentemente da Força', {skip: !installed}, () => {
  const game = readyAt(951000, here)
  game.players[1].spot = here
  const result = attack(game)
  assert.deepEqual(health(result), health(game).map(([v, s]) => [v - 2, s - 1]))
  assert.equal(enemy(result, 951000).exhausted, false)
})

for (const face of [2, 6]) {
  test(`951000 · Retaliar somente ao atacante que não causou dano — dado ${face}`, {skip: !installed}, () => {
    const game = readyAt(951000, here)
    game.players[1].spot = here
    const result = play(action(game, 951000, 'Atacar', face), 'resolve')
    assert.equal(enemy(result, 951000).damage, Number(face === 6))
    losses(game, result, face === 2 ? 2 : 0, face === 2 ? 1 : 0)
  })
}

test('951000 · Elite exige quatro danos e concede espólio só na derrota', {skip: !installed}, () => {
  for (const damage of [2, 3]) {
    const game = readyAt(951000, here)
    enemy(game, 951000).damage = damage
    const result = play(action(game, 951000, 'Atacar', 6), 'resolve')
    if (damage === 2) assert.equal(enemy(result, 951000).damage, 3)
    else assert.equal(enemy(result, 951000), undefined)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(damage === 3))
  }
})

test('951100 · como espreitador, Planador permanece e coloca perdição local', {skip: !installed}, () => {
  const game = readyAt(951100, docks)
  const result = attack(game)
  assert.equal(enemy(result, 951100).spot, docks)
  assert.deepEqual(result.question?.options ?? [], [], 'Espreitador não escolhe destino de caça')
  assert.deepEqual(doom(result), [docks])
  losses(game, result, 0, 0)
})

for (const face of [2, 6]) {
  test(`951100 · aproxima-se do autor remoto apenas quando sofre dano — dado ${face}`, {skip: !installed}, () => {
    const game = readyAt(951100, station)
    const pending = castStorm(game, station, face)
    assert.equal(pending.roll.hits, Number(face === 6))
    const result = play(reload(pending), 'resolve')
    const card = enemy(result, 951100)
    assert.equal(card.damage, Number(face === 6))
    assert.equal(card.spot, face === 6 ? here : station)
    assert.equal(card.engaged, face === 6 ? 0 : null)
    assert.deepEqual(health(result), health(pending))
  })
}

const putDoom = (game, spot) => play(game, 'token', {type: 'Perdição', spot})

test('951700 · Simon espreita no melhor adjacente, mesmo com mais perdição fora do alcance', {skip: !installed}, () => {
  const game = putDoom(putDoom(putDoom(readyAt(951700, shop), docks), docks), here)
  game.players[1].spot = docks
  const result = attack(game)
  assert.ok(!result.question)
  assert.deepEqual(doom(result), [docks, docks, here, here].sort())
  assert.equal(enemy(result, 951700).spot, shop)
  losses(game, result, 0, 0)
})

test('951700 · empate de perdição adjacente cabe ao líder e retoma sem colocação dupla', {skip: !installed}, () => {
  const game = putDoom(putDoom(readyAt(951700, shop), here), station)
  game.players[1].spot = docks
  game.leader = 1
  const pending = attack(game)
  assert.equal(pending.question.seat, 1)
  assert.deepEqual(pending.question.options.map(([spot]) => spot).sort(), [here, station].sort())
  assert.deepEqual(doom(pending), doom(game))
  const nonce = pending.question.nonce
  assert.throws(() => play(pending, 'answer', {nonce, value: docks}, 1), /opção disponível/)
  const result = play(reload(pending), 'answer', {nonce, value: station}, 1)
  assert.deepEqual(doom(result), [here, station, station].sort())
  assert.throws(() => play(result, 'answer', {nonce, value: station}, 1), /Decisão já encerrada/)
})

test('951700 · Elite mantém Simon em jogo após o terceiro dano', {skip: !installed}, () => {
  const game = setup(951700)
  enemy(game, 951700).damage = 2
  const result = play(action(game, 951700, 'Atacar', 6), 'resolve')
  assert.equal(enemy(result, 951700).damage, 3)
  losses(game, result, 0, 0)
})

test('951800 · Brutamontes caça a maior Determinação, mesmo quando está mais longe', {skip: !installed}, () => {
  const game = readyAt(951800, street)
  game.players[1].spot = docks
  const determination = game.players.map(p => catalog.people[p.hero].skills.Determinação)
  assert.ok(determination[0] > determination[1])
  const result = attack(game)
  assert.equal(enemy(result, 951800).engaged, 0)
  assert.equal(enemy(result, 951800).spot, here)
  losses(game, result, 2, 1)
})

test('951800 · ao chegar a dois investigadores, Brutamontes engaja só a maior Determinação', {skip: !installed}, () => {
  const game = readyAt(951800, station)
  game.players[1].spot = here
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 951800).engaged, 0)
  assert.equal(enemy(result, 951800).spot, here)
  losses(game, result, 2, 1)
})

