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
const doom = g => g.tokens.filter(t => t.type === 'Perdição').map(t => t.spot)
const enemy = (g, id) => g.table.find(c => c.key === 'reserve-' + id)

function setup(...ids) {
  let g = lobby('AZ-04')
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

function checkLoss(before, after, damage, horror) {
  const expected = health(before)
  expected[0][0] -= damage
  expected[0][1] -= horror
  assert.deepEqual(health(after), expected)
}

for (const id of [92000, 92400]) {
  test(`${id} · a primeira aplicação de Fatigado não cobra a penalidade alternativa`, {skip: !installed}, () => {
    const game = setup(id)
    const result = attack(game)
    checkLoss(game, result, 1, 1)
    assert.equal(result.players[0].mood, 'Fatigado')
    assert.equal(result.players[1].mood, game.players[1].mood)
    assert.deepEqual(doom(result), [])
  })

  test(`${id} · vítima já fatigada recebe ${id === 92000 ? 'um dano adicional' : 'uma perdição local'}`, {skip: !installed}, () => {
    const game = setup(id)
    game.players[0].mood = 'Fatigado'
    const result = attack(game)
    checkLoss(game, result, id === 92000 ? 2 : 1, 1)
    assert.deepEqual(doom(result), id === 92400 ? [here] : [])
    assert.equal(result.players[0].mood, 'Fatigado')
  })

  test(`${id} · o efeito aguarda a alocação do ataque e ocorre uma vez após recarga`, {skip: !installed}, () => {
    const game = setup(id)
    game.players[0].assets = ['Duque']
    const pending = attack(game)
    assert.equal(pending.question.type, 'harm')
    assert.equal(pending.question.seat, 0)
    assert.equal(pending.players[0].mood, game.players[0].mood)
    assert.deepEqual(view(pending, 1).question, {type: 'waiting', seat: 0})
    const answer = {nonce: pending.question.nonce, rows: []}
    assert.throws(() => play(pending, 'answer', answer, 1), /Aguarde a decisão/)
    const result = play(reload(pending), 'answer', answer)
    checkLoss(game, result, 1, 1)
    assert.equal(result.players[0].mood, 'Fatigado')
    assert.deepEqual(doom(result), [])
    assert.throws(() => play(result, 'answer', answer), /Decisão já encerrada/)
  })
}

test('92100 · o Espectro Destruidor se fere depois de atacar, mesmo quando o dano o derrota', {skip: !installed}, () => {
  for (const damage of [0, 1, 2]) {
    const game = setup(92100)
    enemy(game, 92100).damage = damage
    const result = attack(game)
    checkLoss(game, result, 1, 2)
    // Vida 1 + Elite 1 por investigador, com dois assentos.
    if (damage < 2) assert.equal(enemy(result, 92100).damage, damage + 1)
    else {
      assert.equal(enemy(result, 92100), undefined)
      assert.deepEqual(result.piles.monstros, game.piles.monstros)
    }
  }
})

for (const face of [2, 6]) {
  test(`92100 · evasão ${face === 6 ? 'exaure e causa um dano' : 'falha e preserva a vida do monstro'}`, {skip: !installed}, () => {
    const game = setup(92100)
    const dice = [2, face].map(value => ({kind: 'int/1/7', value}))
    const pending = playback(dice, () => play(game, 'guided', {name: 'Evadir'}))
    assert.equal(enemy(pending, 92100).damage, 0)
    const result = play(pending, 'resolve')
    const specter = enemy(result, 92100)
    assert.equal(specter.exhausted, face === 6)
    assert.equal(specter.damage, Number(face === 6))
    checkLoss(game, result, 0, 0)
  })
}

test('92200 · expulsão libera todos os monstros antes do segundo ataque e atrasa só a vítima', {skip: !installed}, () => {
  const game = setup(92200, 92000)
  const result = attack(game)
  checkLoss(game, result, 0, 1)
  assert.equal(result.players[0].spot, station)
  assert.equal(result.players[0].stats.Atraso, 1)
  assert.equal(result.players[0].mood, game.players[0].mood)
  assert.deepEqual(result.players[1].stats, game.players[1].stats)
  assert.equal(result.players[1].spot, game.players[1].spot)
  for (const id of [92200, 92000]) {
    const card = enemy(result, id)
    assert.deepEqual([card.spot, card.engaged, card.exhausted], [here, null, false])
  }
})

test('92200 · o descarte de evento muda o destino da expulsão', {skip: !installed}, () => {
  const game = setup(92200)
  const key = 'eventos-0-e98ff0'
  const pile = Object.values(game.piles).find(cards => cards.includes(key))
  assert.ok(pile)
  game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  const result = attack(game)
  assert.equal(result.players[0].spot, 'Praça da Independência')
  assert.equal(result.players[0].stats.Atraso, 1)
  assert.equal(enemy(result, 92200).spot, here)
  assert.deepEqual(result.discards.eventos, [key])
})

test('92200 · exausto não ataca e o preparo não expulsa o investigador', {skip: !installed}, () => {
  const game = setup(92200)
  const exhausted = play(game, 'monsterState', {id: enemy(game, 92200).id, state: 'exhausted'})
  const result = attack(exhausted)
  checkLoss(game, result, 0, 0)
  assert.equal(result.players[0].spot, here)
  assert.equal(result.players[0].stats.Atraso, 0)
  assert.equal(enemy(result, 92200).engaged, 0)
})

test('92600 · o aparecimento sobre a vítima causa horror apenas ao engajar', {skip: !installed}, () => {
  const game = setup()
  const result = play(game, 'reserve', {name: 'Canibal com Garras', spot: here})
  const canibal = enemy(result, 92600)
  assert.equal(canibal.engaged, 0)
  checkLoss(game, result, 0, 1)
  const attackResult = attack(result)
  checkLoss(result, attackResult, 1, 1)
})

test('92600 · longe da vítima não há horror e cada novo engajamento cobra uma vez', {skip: !installed}, () => {
  const game = setup()
  const remote = play(game, 'reserve', {name: 'Canibal com Garras', spot: station})
  checkLoss(game, remote, 0, 0)
  const id = enemy(remote, 92600).id
  const first = play(remote, 'move', {id, spot: here})
  assert.equal(enemy(first, 92600).engaged, 0)
  checkLoss(remote, first, 0, 1)
  const ready = play(first, 'monsterState', {id, state: 'ready'})
  checkLoss(first, ready, 0, 0)
  const second = play(ready, 'monsterState', {id, state: 'engaged', player: 0})
  checkLoss(ready, second, 0, 1)
})
