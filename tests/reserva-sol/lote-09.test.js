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
  let g = lobby('AZ-09')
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

function finishCapanga(game, id) {
  const fetched = play(game, 'fetch', {deck: 'especiais', name: 'Capanga'})
  const card = fetched.table.find(c => c.key === 'tts-44100')
  const equipped = play(fetched, 'card', {id: card.id, op: 'hand'})
  const offer = view(equipped, 0).opportunities.find(o => o.key.startsWith('44100:'))
  assert.ok(offer?.options.some(([value]) => value === enemy(equipped, id).id))
  return play(equipped, 'opportunity', {
    key: offer.key, value: enemy(equipped, id).id, expected: equipped.revision
  })
}

test('954900 · derrota em ataque abre alocação de um horror para o atacante', {skip: !installed}, () => {
  const game = setup(954900)
  game.players[0].assets = ['Duque']
  const pending = play(action(game, 954900, 'Atacar', 6, 2, 2), 'resolve')
  assert.equal(enemy(pending, 954900), undefined)
  assert.deepEqual(health(pending), health(game))
  assert.deepEqual([pending.question.type, pending.question.seat, pending.question.damage, pending.question.horror], ['harm', 0, 0, 1])
  const answer = {nonce: pending.question.nonce, rows: []}
  assert.throws(() => play(pending, 'answer', answer, 1), /Aguarde a decisão/)
  const result = play(reload(pending), 'answer', answer)
  losses(game, result, 0, 1)
  assert.throws(() => play(result, 'answer', answer), /Decisão já encerrada/)
})

test('954900 · derrota causada pela habilidade do Capanga dispensa horror', {skip: !installed}, () => {
  const game = setup(954900)
  const result = finishCapanga(game, 954900)
  assert.equal(enemy(result, 954900), undefined)
  losses(game, result, 0, 0)
  assert.ok(!result.question)
})

test('955300 · derrota em ataque entrega exatamente o feitiço do topo em sigilo', {skip: !installed}, () => {
  const game = setup(955300)
  const pile = [...game.piles.feiticos]
  const result = play(action(game, 955300, 'Atacar', 6, 6), 'resolve')
  assert.equal(enemy(result, 955300), undefined)
  assert.deepEqual(result.piles.feiticos, pile.slice(1))
  assert.deepEqual(result.piles.monstros, game.piles.monstros)
  const gained = result.table.filter(c => c.key === pile[0])
  assert.deepEqual(gained.map(c => [c.owner, c.zone]), [[0, 'Mão']])
  assert.ok(!view(result, 1).table.some(c => c.id === gained[0].id))
})

test('955300 · ferimento não letal e derrota pelo Capanga preservam a pilha de feitiços', {skip: !installed}, () => {
  const game = setup(955300)
  const wounded = play(action(game, 955300, 'Atacar', 6, 2), 'resolve')
  assert.equal(enemy(wounded, 955300).damage, 1)
  assert.deepEqual(wounded.piles.feiticos, game.piles.feiticos)
  const result = finishCapanga(wounded, 955300)
  assert.equal(enemy(result, 955300), undefined)
  assert.deepEqual(result.piles.feiticos, game.piles.feiticos)
})

test('955300 · espreitador causa um horror em ambos os espaços', {skip: !installed}, () => {
  const game = readyAt(955300, docks)
  const result = attack(game)
  assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida, sanidade - 1]))
  assert.equal(enemy(result, 955300).spot, docks)
})

test('955600 · Fera exige descarte privado só depois da alocação do ataque', {skip: !installed}, () => {
  const game = setup(955600)
  game.players[0].assets = ['Duque']
  game.players[0].focus = ['Força', 'Observação']
  game.players[1].focus = ['Conhecimento']
  const allocation = attack(game)
  assert.equal(allocation.question.type, 'harm')
  assert.deepEqual(allocation.players[0].focus, game.players[0].focus)
  const pending = play(allocation, 'answer', {nonce: allocation.question.nonce, rows: []})
  losses(game, pending, 1, 1)
  assert.deepEqual(view(pending, 1).question, {seat: 0, type: 'waiting'})
  assert.deepEqual(pending.question.options.map(([value]) => value), game.players[0].focus)
  const answer = {nonce: pending.question.nonce, value: 'Observação'}
  assert.throws(() => play(pending, 'answer', answer, 1), /Aguarde a decisão/)
  const result = play(reload(pending), 'answer', answer)
  assert.deepEqual(result.players.map(p => p.focus), [['Força'], ['Conhecimento']])
  losses(game, result, 1, 1)
  assert.throws(() => play(result, 'answer', answer), /Decisão já encerrada/)
})

test('955600 · sem concentração na vítima, o ataque não cobra ficha do convidado', {skip: !installed}, () => {
  const game = setup(955600)
  game.players[1].focus = ['Conhecimento']
  const result = attack(game)
  losses(game, result, 1, 1)
  assert.deepEqual(result.players.map(p => p.focus), [[], ['Conhecimento']])
  assert.ok(!result.question)
})

for (const face of [2, 6]) {
  test(`955900 · Lealista põe perdição somente quando a evasão desengaja — dado ${face}`, {skip: !installed}, () => {
    const game = setup(955900)
    const result = play(action(game, 955900, 'Evadir', 2, face), 'resolve')
    assert.equal(enemy(result, 955900).engaged, face === 6 ? null : 0)
    assert.deepEqual(doom(result), face === 6 ? [here] : [])
    assert.equal(result.track.Perdição, game.track.Perdição)
    losses(game, result, 0, 0)
  })
}

test('955900 · derrotar o Lealista por ataque não põe perdição', {skip: !installed}, () => {
  const game = setup(955900)
  const result = play(action(game, 955900, 'Atacar', 6), 'resolve')
  assert.equal(enemy(result, 955900), undefined)
  assert.deepEqual(doom(result), [])
})

test('23500 · Elite 1 soma dois pontos à vida com dois investigadores', {skip: !installed}, () => {
  for (const damage of [2, 3]) {
    const game = readyAt(23500, here)
    enemy(game, 23500).damage = damage
    const result = play(action(game, 23500, 'Atacar', 6), 'resolve')
    if (damage === 2) assert.equal(enemy(result, 23500).damage, 3)
    else assert.equal(enemy(result, 23500), undefined)
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
  }
})

test('23500 · Enorme ataca os dois investigadores no próprio espaço', {skip: !installed}, () => {
  const game = readyAt(23500, here)
  game.players[1].spot = here
  const result = attack(game)
  assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida - 1, sanidade - 1]))
  assert.deepEqual(doom(result), [])
  assert.equal(enemy(result, 23500).exhausted, false)
})

test('23500 · evasão abre uma ação sem exaurir a turba nem liberar o outro assento', {skip: !installed}, () => {
  const game = readyAt(23500, here)
  game.players[1].spot = here
  const escaped = play(action(game, 23500, 'Evadir', 6, 2, 2), 'resolve')
  assert.equal(enemy(escaped, 23500).exhausted, false)
  assert.equal(view(escaped, 0).blocked, false)
  assert.equal(view(escaped, 1).blocked, true)
  const result = play(escaped, 'action', {name: 'Coletar recursos'})
  assert.equal(view(result, 0).blocked, true)
  losses(game, result, 0, 0)
})

test('23500 · sem investigador no espaço, espreitador coloca perdição local', {skip: !installed}, () => {
  const game = readyAt(23500, docks)
  const result = attack(game)
  assert.deepEqual(doom(result), [docks])
  losses(game, result, 0, 0)
})

