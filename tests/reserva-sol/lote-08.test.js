import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const here = 'Gazeta de Arkham'
const play = (g, a, fields = {}, seat = 0) => apply(g, seat, {a, ...fields})
const reload = g => JSON.parse(JSON.stringify(g))
const health = g => g.players.map(p => [p.stats.Vida, p.stats.Sanidade])
const enemy = (g, id) => g.table.find(c => c.key === 'reserve-' + id)

function setup(...ids) {
  let g = lobby('AZ-08')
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

const respond = (g, value, seat = 0) => play(g, 'answer', {nonce: g.question.nonce, value}, seat)

for (const defeatedEngaged of [true, false]) {
  test(`953800 · Billy é derrotado junto com o outro monstro ${defeatedEngaged ? 'engajado' : 'exausto'}`, {skip: !installed}, () => {
    const game = setup(953800, 954800)
    const target = enemy(game, 954800)
    target.damage = 1
    if (!defeatedEngaged) Object.assign(target, {engaged: null, exhausted: true})
    const result = play(action(game, 954800, 'Atacar', 6, 2), 'resolve')
    assert.equal(enemy(result, 954800), undefined)
    assert.equal(enemy(result, 953800), undefined)
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + 1)
  })
}

test('953800 · sem derrota do outro monstro, Billy permanece engajado', {skip: !installed}, () => {
  const game = setup(953800, 954800)
  const result = play(action(game, 954800, 'Atacar', 6, 2), 'resolve')
  assert.equal(enemy(result, 954800).damage, 1)
  assert.equal(enemy(result, 953800).engaged, 0)
  assert.equal(enemy(result, 953800).damage, 0)
})

test('953800 · Billy espreita e coloca perdição na delegacia', {skip: !installed}, () => {
  const result = attack(readyAt(953800, docks))
  assert.deepEqual(doom(result), ['Delegacia de Polícia'])
  assert.equal(enemy(result, 953800).spot, docks)
})

function blankMyth(game) {
  game.bag = [6, 6, 6]
  game.drawn = []
  return game
}

for (const face of [2, 6]) {
  test(`953900 · teste de Conhecimento após derrotar Alma tira duas fichas só na falha — dado ${face}`, {skip: !installed}, () => {
    const game = blankMyth(setup(953900))
    enemy(game, 953900).damage = 2
    const kill = action(game, 953900, 'Atacar', 6, 2)
    const dice = [2, 3, 4, face].map(value => ({kind: 'int/1/7', value}))
    const pending = playback(dice, () => play(kill, 'resolve'))
    assert.equal(enemy(pending, 953900), undefined)
    assert.equal(pending.test.i, 0)
    assert.equal(pending.roll.skill, 'Conhecimento')
    assert.deepEqual(pending.drawn, [])
    assert.throws(() => play(pending, 'resolve', {}, 1), /Aguarde/)
    const result = play(reload(pending), 'resolve')
    assert.deepEqual(result.drawn, face === 6 ? [] : [6, 6])
    assert.equal(result.bag.length, face === 6 ? 3 : 1)
    assert.equal(result.players[0].myth, game.players[0].myth)
    assert.ok(!result.test)
  })
}

test('953900 · Alma espreitando faz o líder resolver duas fichas sem engajar', {skip: !installed}, () => {
  const game = blankMyth(readyAt(953900, here))
  const result = attack(game)
  assert.deepEqual(result.drawn, [6, 6])
  assert.equal(result.bag.length, 1)
  assert.equal(enemy(result, 953900).engaged, null)
  losses(game, result, 0, 0)
})

for (const choice of ['loot', 'curse']) {
  test(`954400 · vítima escolhe entre gastar espólio e receber maldição — ${choice}`, {skip: !installed}, () => {
    const game = setup(954400)
    game.players[0].stats.Espólios = 1
    const pending = attack(game)
    losses(game, pending, 1, 1)
    assert.equal(pending.question.seat, 0)
    assert.deepEqual(view(pending, 1).question, {seat: 0, type: 'waiting'})
    assert.deepEqual(pending.question.options.map(([value]) => value).sort(), ['curse', 'loot'])
    assert.throws(() => respond(pending, choice, 1), /Aguarde a decisão/)
    const result = respond(reload(pending), choice)
    losses(game, result, 1, 1)
    assert.equal(result.players[0].stats.Espólios, choice === 'loot' ? 0 : 1)
    assert.equal(result.players[0].condition, choice === 'curse' ? 'Amaldiçoado' : game.players[0].condition)
    assert.throws(() => play(result, 'answer', {nonce: pending.question.nonce, value: choice}), /Decisão já encerrada/)
  })
}

test('954400 · sem espólio a maldição é automática', {skip: !installed}, () => {
  const game = setup(954400)
  const result = attack(game)
  assert.equal(result.players[0].condition, 'Amaldiçoado')
  assert.equal(result.players[0].stats.Espólios, 0)
  losses(game, result, 1, 1)
  assert.ok(!result.question)
})

for (const face of [2, 6]) {
  test(`954600 · evasão só cobra horror ao efetivamente desengajar — dado ${face}`, {skip: !installed}, () => {
    const game = setup(954600)
    const result = play(action(game, 954600, 'Evadir', face), 'resolve')
    losses(game, result, 0, face === 6 ? 1 : 0)
    assert.equal(enemy(result, 954600).engaged, face === 6 ? null : 0)
    assert.equal(enemy(result, 954600).exhausted, face === 6)
  })
}

test('954600 · derrotar o Executor remove a peça sem sofrer o horror de desengajamento', {skip: !installed}, () => {
  const game = setup(954600)
  const result = play(action(game, 954600, 'Atacar', 6, 2), 'resolve')
  losses(game, result, 0, 0)
  assert.equal(enemy(result, 954600), undefined)
})

for (const face of [2, 6]) {
  test(`954800 · Ghoul Acólito só avança um espaço após evasão bem-sucedida — dado ${face}`, {skip: !installed}, () => {
    const game = setup(954800)
    game.players[0].spot = docks
    enemy(game, 954800).spot = docks
    const result = play(action(game, 954800, 'Evadir', face), 'resolve')
    const card = enemy(result, 954800)
    assert.equal(card.spot, face === 6 ? 'Rua Arborizada 1' : docks)
    assert.equal(card.exhausted, face === 6)
    assert.equal(card.engaged, face === 6 ? null : 0)
    assert.equal(result.players[0].spot, docks)
    losses(game, result, 0, 0)
  })
}

test('954800 · já no instável, Ghoul Acólito permanece exausto após evasão', {skip: !installed}, () => {
  const game = setup(954800)
  game.players[0].spot = 'Estação Ferroviária'
  enemy(game, 954800).spot = game.players[0].spot
  const result = play(action(game, 954800, 'Evadir', 6), 'resolve')
  const card = enemy(result, 954800)
  assert.equal(card.spot, game.players[0].spot)
  assert.equal(card.engaged, null)
  assert.equal(card.exhausted, true)
})

test('954800 · preparado, Ghoul Acólito coloca perdição no instável sem mover', {skip: !installed}, () => {
  const result = attack(readyAt(954800, docks))
  assert.deepEqual(doom(result), ['Estação Ferroviária'])
  assert.equal(enemy(result, 954800).spot, docks)
})

const answer = (g, value, seat = 0) => play(g, 'answer', {nonce: g.question.nonce, value}, seat)

