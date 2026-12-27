import assert from 'node:assert/strict'
import {test} from 'node:test'
import {apply, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const id = 'espreitador-do-rio'
const station = 'Estação Ferroviária'
const docks = 'Docas do Rio'
const play = (game, a, fields = {}, seat = 0) => apply(game, seat, {a, ...fields})
const monster = game => game.table.find(card => card.id === id)
const health = game => game.players.map(p => [p.stats.Vida, p.stats.Sanidade])
const reload = game => JSON.parse(JSON.stringify(game))

function setup({spot = 'Rua Arborizada 1', engaged = null, damage = 0} = {}) {
  let game = lobby('AZ-17')
  join(game, 'Ana')
  join(game, 'Beto')
  game = play(game, 'hero', {hero: 'agnes-baker', choice: 0})
  game = play(game, 'start', {expanded: true})
  game.players.forEach((p, seat) => {
    p.assets = []
    p.focus = []
    p.spot = seat ? docks : station
  })
  game.table = game.table.filter(c => c.zone !== 'Mapa')
  game.table.push({
    key: 'reserve-955800', id, zone: 'Mapa', owner: null,
    spot, engaged, side: engaged === null ? 'back' : 'front',
    exhausted: false, damage, angle: 0
  })
  return game
}

const activateMonsters = game => play({...game, phase: 1}, 'monsters')
const assign = (game, rows, seat) => play(game, 'answer', {nonce: game.question.nonce, rows}, seat)

test('955800 · o aparecimento resolve o empate entre as ruas mais próximas do líder', {skip: !installed}, () => {
  const game = setup({spot: null})
  game.leader = 1
  game.players[0].spot = 'Gazeta de Arkham'
  game.players[1].spot = station
  game.steps = [{type: 'spawn', id}]
  const pending = play(game, 'save')
  assert.equal(pending.question.seat, 1)
  assert.deepEqual(pending.question.options.map(([v]) => v).sort(), ['Rua Arborizada 1', 'Rua Arborizada 2'])
  const nonce = pending.question.nonce
  assert.throws(() => play(pending, 'answer', {nonce, value: docks}, 1), /opção disponível/)
  const result = play(reload(pending), 'answer', {nonce, value: 'Rua Arborizada 1'}, 1)
  assert.equal(monster(result).spot, 'Rua Arborizada 1')
  assert.equal(monster(result).engaged, null)
  assert.deepEqual(health(result), health(game))
  assert.deepEqual(result.piles.monstros, game.piles.monstros)
})

test('955800 · ao espreitar, causa um horror a cada investigador em espaços distintos', {skip: !installed}, () => {
  const game = setup()
  const result = activateMonsters(game)
  assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida, sanidade - 1]))
  assert.equal(monster(result).spot, monster(game).spot)
  assert.equal(monster(result).engaged, null)
  assert.ok(!result.question)
})

test('955800 · decisões de horror são privadas, retomáveis e resolvidas uma vez por assento', {skip: !installed}, () => {
  const game = setup()
  game.players.forEach(p => { p.assets = ['Duque'] })
  const first = activateMonsters(game)
  assert.deepEqual([first.question.type, first.question.seat, first.question.damage, first.question.horror], ['harm', 0, 0, 1])
  assert.deepEqual(view(first, 1).question, {seat: 0, type: 'waiting'})
  assert.deepEqual(health(first), health(game))
  const ally = view(first, 0).resources.find(r => r.name === 'Duque')
  assert.ok(ally.san >= 1)
  const rows = [{id: ally.id, damage: 0, horror: 1}]
  assert.throws(() => assign(first, rows, 1), /Aguarde a decisão/)
  const second = assign(reload(first), rows, 0)
  assert.deepEqual([second.question.type, second.question.seat, second.question.horror], ['harm', 1, 1])
  assert.deepEqual(view(second, 0).question, {seat: 1, type: 'waiting'})
  const result = assign(reload(second), [], 1)
  const expected = health(game)
  expected[1][1]--
  assert.deepEqual(health(result), expected)
  assert.equal(view(result, 0).resources.find(r => r.id === ally.id).horror, 1)
  assert.equal(view(result, 1).resources.find(r => r.name === 'Duque').horror, 0)
  assert.ok(!result.question)
  assert.throws(() => play(result, 'answer', {nonce: second.question.nonce, rows: []}, 1), /Decisão já encerrada/)
})

test('955800 · engajado causa um dano e dois horrores somente à vítima', {skip: !installed}, () => {
  const game = setup({spot: station, engaged: 0})
  const result = activateMonsters(game)
  const expected = health(game)
  expected[0][0]--
  expected[0][1] -= 2
  assert.deepEqual(health(result), expected)
  assert.equal(monster(result).engaged, 0)
})

test('955800 · vida três e espólio após golpe fatal', {skip: !installed}, () => {
  for (const lethal of [false, true]) {
    const game = setup({spot: station, engaged: 0, damage: lethal ? 2 : 1})
    const dice = [6, 2].map(value => ({kind: 'int/1/7', value}))
    const pending = playback(dice, () => play(game, 'guided', {name: 'Atacar', id}))
    assert.equal(pending.roll.hits, 1)
    const result = play(pending, 'resolve')
    if (lethal) assert.equal(monster(result), undefined)
    else assert.equal(monster(result).damage, 2)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(lethal))
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
    assert.deepEqual(health(result), health(game))
  }
})
