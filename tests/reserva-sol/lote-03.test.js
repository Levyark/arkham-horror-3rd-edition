import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const here = 'Gazeta de Arkham'
const station = 'Estação Ferroviária'
const enemy = 'reserva-03'
const play = (game, a, data = {}, seat = 0) => apply(game, seat, {a, ...data})
const monster = game => game.table.find(c => c.id === enemy)
const doom = game => game.tokens.filter(t => t.type === 'Perdição').map(t => t.spot)
const health = game => game.players.map(p => [p.stats.Vida, p.stats.Sanidade])
const reload = game => JSON.parse(JSON.stringify(game))

function setup(tts, damage = 0) {
  let game = lobby('AZ-03')
  join(game, 'Ana')
  join(game, 'Beto')
  game = play(game, 'hero', {hero: 'agnes-baker', choice: 0})
  game = play(game, 'start', {expanded: true})
  game.players.forEach((p, i) => {
    p.assets = []
    p.focus = []
    p.spot = i ? station : here
  })
  game.tokens = []
  game.piles.eventos.push(...game.discards.eventos.splice(0))
  game.table = game.table.filter(c => c.zone !== 'Mapa')
  const prepared = [91400, 91500, 91600].includes(tts)
  game.table.push({
    key: 'reserve-' + tts, id: enemy, zone: 'Mapa', owner: null,
    spot: here, side: prepared ? 'back' : 'front', engaged: prepared ? null : 0,
    damage, exhausted: false, angle: 0
  })
  return game
}

function resolveDie(game, name, face) {
  const pending = playback([{kind: 'int/1/7', value: face}],
    () => play(game, 'guided', {name, id: enemy}))
  assert.deepEqual(health(pending), health(game))
  assert.deepEqual(doom(pending), [])
  assert.equal(pending.roll.hits, Number(face === 6))
  return play(pending, 'resolve')
}

function reveal(tts) {
  const game = setup(tts)
  const hidden = view(game, 1).table.find(c => c.id === enemy)
  assert.equal(hidden.name, 'Morto Assombroso')
  const pending = play(game, 'guided', {name: 'Atacar', id: enemy})
  assert.equal(pending.question.type, 'pick')
  assert.equal(pending.question.seat, 0)
  assert.deepEqual(view(pending, 1).question, {seat: 0, type: 'waiting'})
  assert.equal(monster(pending).engaged, 0)
  assert.deepEqual(doom(pending), [])
  assert.ok(!pending.test)
  return reload(pending)
}

function answer(game, value, seat = 0) {
  return play(game, 'answer', {nonce: game.question.nonce, value}, seat)
}

for (const damage of [0, 3]) {
  test(`91400 · Glutão Gigante causa um horror após dano ${damage ? 'letal' : 'não letal'}`, {skip: !installed}, () => {
    const game = setup(91400, damage)
    const expected = health(game)
    expected[0][1]--
    const result = resolveDie(game, 'Atacar', 6)
    assert.deepEqual(health(result), expected)
    if (damage) assert.equal(monster(result), undefined)
    else assert.equal(monster(result).damage, 1)
  })
}

test('91400 · ataque sem dano não causa horror', {skip: !installed}, () => {
  const game = setup(91400)
  const result = resolveDie(game, 'Atacar', 2)
  assert.deepEqual(health(result), health(game))
  assert.equal(monster(result).damage, 0)
})

test('91500 · pagar uma perdição no instável derrota o Assombro antes da rolagem', {skip: !installed}, () => {
  const pending = reveal(91500)
  assert.deepEqual(pending.question.options.map(([key]) => key), [station, 'skip'])
  assert.throws(() => answer(pending, station, 1), /Aguarde a decisão/)
  assert.throws(() => answer(pending, here), /opção disponível/)
  const result = answer(pending, station)
  assert.deepEqual(doom(result), [station])
  assert.equal(monster(result), undefined)
  assert.deepEqual(result.piles.monstros, pending.piles.monstros)
  assert.ok(!result.test && !result.question && !result.liveRoll)
  assert.throws(() => play(result, 'answer', {nonce: pending.question.nonce, value: station}), /Decisão já encerrada/)
})

test('91500 · recusar o pagamento conserva o Assombro e inicia o ataque', {skip: !installed}, () => {
  const result = answer(reveal(91500), 'skip')
  assert.deepEqual(doom(result), [])
  assert.equal(monster(result).engaged, 0)
  assert.equal(result.test.id, enemy)
  assert.equal(result.roll.skill, 'Determinação')
})

for (const choice of ['doom', 'curse']) {
  test(`91600 · Assombro Berrante exige uma única opção de engajamento — ${choice}`, {skip: !installed}, () => {
    const pending = reveal(91600)
    assert.deepEqual(pending.question.options.map(([key]) => key).sort(), ['curse', 'doom'])
    assert.throws(() => answer(pending, 'skip'), /opção disponível/)
    const result = answer(pending, choice)
    assert.deepEqual(doom(result), choice === 'doom' ? [here, here] : [])
    assert.equal(result.players[0].condition, choice === 'curse' ? 'Amaldiçoado' : pending.players[0].condition)
    assert.equal(result.players[1].condition, pending.players[1].condition)
    assert.equal(result.test.id, enemy)
    assert.equal(result.roll.skill, 'Influência')
    assert.ok(!result.question)
  })
}

for (const face of [2, 6]) {
  test(`91800 · Guardião da Loja ${face === 2 ? 'retalia o ataque sem dano' : 'não retalia ao sofrer dano'}`, {skip: !installed}, () => {
    const game = setup(91800)
    const expected = health(game)
    if (face === 2) {
      expected[0][0]--
      expected[0][1]--
    }
    const result = resolveDie(game, 'Atacar', face)
    assert.deepEqual(health(result), expected)
    assert.equal(monster(result).damage, Number(face === 6))
    assert.equal(result.players[0].condition, game.players[0].condition)
  })
}

for (const tts of [91800, 91900]) {
  for (const face of [2, 6]) {
    const escaped = face === 6
    test(`${tts} · ${escaped ? 'desengajar dispara o efeito uma vez' : 'evadir sem sucesso não dispara o efeito'}`, {skip: !installed}, () => {
      const game = setup(tts)
      const result = resolveDie(game, 'Evadir', face)
      assert.equal(monster(result).engaged, escaped ? null : 0)
      assert.equal(monster(result).exhausted, escaped)
      assert.equal(result.players[0].condition, escaped && tts === 91800 ? 'Amaldiçoado' : game.players[0].condition)
      assert.equal(result.players[1].condition, game.players[1].condition)
      assert.deepEqual(doom(result), escaped && tts === 91900 ? [station, station] : [])
      assert.deepEqual(health(result), health(game))
    })
  }
}

test('91900 · Profeta usa o último evento descartado para localizar a perdição', {skip: !installed}, () => {
  const game = setup(91900)
  for (const key of ['eventos-1-2a9b35', 'eventos-0-e98ff0']) {
    // A preparação distribui parte dos eventos pelas pilhas de vizinhança.
    const pile = Object.values(game.piles).find(cards => cards.includes(key))
    assert.ok(pile, key)
    game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  }
  const result = resolveDie(game, 'Evadir', 6)
  assert.deepEqual(doom(result), ['Praça da Independência', 'Praça da Independência'])
  assert.deepEqual(result.discards.eventos, game.discards.eventos)
})
