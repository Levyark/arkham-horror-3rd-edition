import assert from 'node:assert/strict'
import {test} from 'node:test'
import {apply, catalog, image, join, lobby, preview, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const player = 0
const guest = 1
const place = 'Estação Ferroviária'
const otherPlace = 'Gazeta de Arkham'
const monsterId = 'monstro-do-lote'
const itemKey = 'itens-6-dc022c'
const rewardKey = 'tts-43300'

const play = (game, action, fields = {}, seat = player) => apply(game, seat, {a: action, ...fields})
const resource = (game, tts, seat = player) => view(game, seat).resources.find(card => card.tts === tts)
const piece = game => game.table.find(card => card.id === monsterId)
const doomAt = (game, spot = place) => game.tokens.filter(token => token.type === 'Perdição' && token.spot === spot).length

function specimen(tts, {engaged = false, damage = 0} = {}) {
  let game = lobby('AZ-RESERVA')
  join(game, 'Anfitriã')
  join(game, 'Convidada')
  game = play(game, 'hero', {hero: 'agnes-baker', choice: 0})
  game = play(game, 'start', {expanded: true})
  game.players.forEach((investigator, seat) => {
    investigator.assets = []
    investigator.spot = seat === player ? place : otherPlace
  })
  game.tokens = []
  game.table = game.table.filter(card => card.zone !== 'Mapa')
  game.table.push({
    key: 'reserve-' + tts, id: monsterId, spot: place, zone: 'Mapa',
    side: engaged ? 'front' : 'back', owner: null,
    engaged: engaged ? player : null, exhausted: false, damage, angle: 0
  })
  return game
}

function seedHand(game, deck, key) {
  const tableCard = game.table.find(card => card.key === key)
  if (tableCard) {
    Object.assign(tableCard, {owner: player, zone: 'Mão', side: 'front', spot: null})
    return
  }
  const index = game.piles[deck].indexOf(key)
  assert.ok(index >= 0, 'A carta de preparação deve existir na pilha ou na mesa')
  game.piles[deck].splice(index, 1)
  game.table.push({key, id: 'mao-' + key, owner: player, zone: 'Mão', side: 'front', spot: null, angle: 0})
}

function engage(game) {
  return play(game, 'monsterState', {id: monsterId, state: 'engaged', player})
}

function putDoom(game, spot = place) {
  return play(game, 'token', {type: 'Perdição', spot})
}

function answerHarm(game, rows, seat = player) {
  return play(game, 'answer', {nonce: game.question.nonce, rows}, seat)
}

function fungusAttack(game) {
  game.phase = 1
  const next = play(game, 'monsters')
  const question = view(next, player).question
  assert.deepEqual(
    [question.type, question.seat, question.damage, question.horror, question.attack],
    ['harm', player, 1, 1, true]
  )
  return next
}

function checkMonsterPiles(before, after, tts) {
  assert.deepEqual(after.piles.monstros, before.piles.monstros)
  assert.deepEqual(after.discards.monstros, before.discards.monstros)
  assert.ok(!Object.values(after.piles).some(pile => pile.includes('reserve-' + tts)))
  assert.ok(!Object.values(after.discards).some(pile => pile.includes('reserve-' + tts)))
}

test('91700 · o ataque revela o aliado encoberto apenas ao investigador que fica com ele', {skip: !installed}, () => {
  const game = specimen(91700)
  for (const seat of [player, guest]) {
    const monster = view(game, seat).table.find(card => card.id === monsterId)
    assert.deepEqual([monster.name, monster.side], ['Morto Assombroso', 'back'])
    assert.ok(!resource(game, 91700, seat))
  }

  const result = play(game, 'guided', {name: 'Atacar', id: monsterId})
  const ally = resource(result, 91700)
  assert.deepEqual([ally.id, ally.type, ally.san, ally.horror], [monsterId, 'Aliado', 2, 0])
  assert.deepEqual([piece(result).zone, piece(result).owner], ['Mão', player])
  assert.ok(!result.test)
  const guestView = view(result, guest)
  assert.ok(!guestView.resources.some(card => card.tts === 91700))
  assert.ok(!guestView.table.some(card => card.id === monsterId))
  assert.doesNotMatch(JSON.stringify(guestView), /Assombro Lamentador/)
  assert.ok(image(result, player, {id: monsterId}))
  assert.throws(() => image(result, guest, {id: monsterId}))
})

test('91700 · dois horrores alocados após retomar removem uma perdição local uma única vez', {skip: !installed}, () => {
  let game = engage(specimen(91700))
  game = putDoom(putDoom(putDoom(game), place), otherPlace)
  const pending = play(game, 'injury', {player, damage: 0, horror: 2})
  assert.deepEqual([pending.question.type, pending.question.seat, pending.question.horror], ['harm', player, 2])
  assert.deepEqual(view(pending, guest).question, {seat: player, type: 'waiting'})

  const loaded = JSON.parse(JSON.stringify(pending))
  const rows = [{id: monsterId, damage: 0, horror: 2}]
  assert.throws(() => answerHarm(loaded, rows, guest), /Aguarde a decisão/)
  const result = answerHarm(loaded, rows)
  assert.equal(doomAt(result), 1)
  assert.equal(doomAt(result, otherPlace), 1)
  assert.equal(result.players[player].stats.Sanidade, game.players[player].stats.Sanidade)
  assert.equal(resource(result, 91700), undefined, 'O aliado sai de jogo ao atingir sua sanidade')
  assert.throws(() => play(result, 'answer', {nonce: loaded.question.nonce, rows}), /Decisão já encerrada/)
  checkMonsterPiles(game, result, 91700)
})

test('91700 · horror que fica com o investigador não remove perdição', {skip: !installed}, () => {
  const game = putDoom(engage(specimen(91700)))
  const pending = play(game, 'injury', {player, damage: 0, horror: 1})
  const result = answerHarm(pending, [])
  assert.equal(doomAt(result), 1)
  assert.equal(resource(result, 91700).horror, 0)
  assert.equal(result.players[player].stats.Sanidade, game.players[player].stats.Sanidade - 1)
})

test('92300 · a condição só acrescenta perdição no fim do turno de seu dono', {skip: !installed}, () => {
  const game = engage(specimen(92300))
  assert.equal(resource(game, 92300).type, 'Condição')
  assert.equal(doomAt(game), 0)

  const afterOwner = play(game, 'next')
  assert.equal(afterOwner.turn, guest)
  assert.equal(doomAt(afterOwner), 1)
  assert.equal(resource(afterOwner, 92300).id, monsterId)

  const afterGuest = play(afterOwner, 'next', {}, guest)
  assert.equal(afterGuest.phase, 1)
  assert.equal(doomAt(afterGuest), 1)
  assert.equal(doomAt(afterGuest, otherPlace), 0)
})

test('92300 · descartar a condição gasta uma ação, coloca perdição e deixa Fatigado', {skip: !installed}, () => {
  const game = engage(specimen(92300))
  const discard = {id: monsterId}
  assert.throws(() => play(game, 'activate', discard, guest))
  const offTurn = play(game, 'turn', {player: guest})
  assert.throws(() => play(offTurn, 'activate', discard), /Vez de/)

  const result = play(game, 'activate', discard)
  assert.equal(result.players[player].used.length, game.players[player].used.length + 1)
  assert.equal(result.players[player].mood, 'Fatigado')
  assert.equal(doomAt(result), 1)
  assert.equal(resource(result, 92300), undefined)
  checkMonsterPiles(game, result, 92300)
  assert.throws(() => play(result, 'activate', discard))
  assert.equal(doomAt(play(result, 'next')), 1, 'A condição descartada não dispara no fim do turno')
})

test('24200 · o dano do ataque deve ir ao item capaz de recebê-lo', {skip: !installed}, () => {
  const game = specimen(24200, {engaged: true})
  seedHand(game, 'itens', itemKey)
  game.players[player].assets = ['Duque']
  const item = resource(game, 565004)
  const ally = resource(game, 705100)
  assert.deepEqual([item.type, item.hp, item.damage, ally.type], ['Item', 2, 0, 'Aliado'])

  const pending = fungusAttack(game)
  assert.throws(() => answerHarm(pending, []), /Fungo Ávido/)
  assert.throws(() => answerHarm(pending, [{id: ally.id, damage: 1, horror: 0}]), /Fungo Ávido/)
  assert.throws(() => answerHarm(pending, [{id: 'fora-da-mao', damage: 1, horror: 0}]), /Recurso indisponível/)
  const result = answerHarm(pending, [{id: item.id, damage: 1, horror: 0}])
  assert.equal(resource(result, 565004).damage, 1)
  assert.equal(resource(result, 705100).damage, 0)
  assert.equal(result.players[player].stats.Vida, game.players[player].stats.Vida)
  assert.equal(result.players[player].stats.Sanidade, game.players[player].stats.Sanidade - 1)
})

test('24200 · sem item com capacidade, o investigador pode receber o dano', {skip: !installed}, () => {
  const game = specimen(24200, {engaged: true})
  game.players[player].assets = ['Duque']
  const result = answerHarm(fungusAttack(game), [])
  assert.equal(result.players[player].stats.Vida, game.players[player].stats.Vida - 1)
  assert.equal(result.players[player].stats.Sanidade, game.players[player].stats.Sanidade - 1)
  assert.equal(resource(result, 705100).damage, 0)
})

test('954200 · o Noitibó reduz a proficiência só do assento engajado', {skip: !installed}, () => {
  const game = specimen(954200)
  const command = {a: 'roll', skill: 'Conhecimento', mod: 0}
  const prepared = preview(game, player, command)
  const engaged = engage(game)
  const penalized = preview(engaged, player, command)
  const base = catalog.people['agnes-baker'].skills.Conhecimento
  assert.equal(prepared.count, base)
  assert.equal(penalized.count, base - 1)
  assert.equal(apply(engaged, player, command).roll.dice.length, base - 1)
  assert.equal(preview(engaged, guest, command).count, preview(game, guest, command).count)
  assert.equal(preview(engaged, player, {a: 'roll', skill: 'Livre', mod: 4}).count, 4)

  const released = play(engaged, 'monsterState', {id: monsterId, state: 'ready'})
  assert.equal(preview(released, player, command).count, base)
})

test('23800 · derrotar com um ataque entrega o cilindro à mão do atacante', {skip: !installed}, () => {
  const game = specimen(23800, {engaged: true, damage: 3})
  assert.ok(game.piles.especiais.includes(rewardKey))
  const dice = [{kind: 'int/1/7', value: 6}]
  const attack = playback(dice, () => play(game, 'guided', {name: 'Atacar', id: monsterId}))
  assert.equal(attack.roll.hits, 1)
  assert.equal(resource(attack, 43300), undefined)
  assert.equal(piece(attack).damage, 3)
  const result = play(attack, 'resolve')

  assert.ok(!piece(result))
  assert.equal(result.table.filter(card => card.key === rewardKey && card.owner === player && card.zone === 'Mão').length, 1)
  assert.equal(resource(result, 43300).type, 'Item')
  assert.equal(resource(result, 43300, guest), undefined)
  assert.ok(!result.piles.especiais.includes(rewardKey))
  assert.match(result.log.at(-1).text, /recompensa na mão/i)
  assert.doesNotMatch(result.log.at(-1).text, /feitiços/i)
  checkMonsterPiles(game, result, 23800)
})

test('23800 · derrotar pela habilidade do Capanga não concede a recompensa de ataque', {skip: !installed}, () => {
  const game = specimen(23800, {damage: 3})
  seedHand(game, 'especiais', 'tts-44100')
  const offer = view(game, player).opportunities.find(option => option.key.startsWith('44100:'))
  assert.ok(offer?.options.some(([value]) => value === monsterId))
  const result = play(game, 'opportunity', {key: offer.key, value: monsterId, expected: game.revision})

  assert.equal(result.players[player].stats.Dinheiro, game.players[player].stats.Dinheiro - 1)
  assert.ok(!piece(result), 'A habilidade deve causar o último ponto de dano')
  assert.ok(!result.table.some(card => card.key === rewardKey))
  assert.deepEqual(result.piles.especiais, game.piles.especiais)
  checkMonsterPiles(game, result, 23800)
})
