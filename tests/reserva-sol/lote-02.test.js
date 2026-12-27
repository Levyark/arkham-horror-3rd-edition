import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply, join, lobby, view} from '../../server/engine.js'
import {installed} from '../../server/library.js'
import {playback} from '../../server/random.js'

const station = 'Estação Ferroviária'
const paper = 'Gazeta de Arkham'
const docks = 'Docas do Rio'
const shop = 'Botica de Curiosidades'
const enemy = 'reserva-lote-02'
const play = (g, a, fields = {}, seat = 0) => apply(g, seat, {a, ...fields})
const monster = g => g.table.find(c => c.id === enemy)
const reload = g => JSON.parse(JSON.stringify(g))
const health = g => g.players.map(p => [p.stats.Vida, p.stats.Sanidade])

function setup(tts, {spots = [station, paper], victim = 0, damage = 0} = {}) {
  let game = lobby('AZ-02')
  for (const name of ['Ana', 'Beto', 'Clara'].slice(0, spots.length)) join(game, name)
  game = play(game, 'hero', {hero: 'agnes-baker', choice: 0})
  game = play(game, 'start', {expanded: true})
  game.players.forEach((p, i) => {
    p.assets = []
    p.focus = []
    p.spot = spots[i]
  })
  game.table = game.table.filter(c => c.zone !== 'Mapa')
  game.table.push({
    id: enemy, key: 'reserve-' + tts, zone: 'Mapa', owner: null, angle: 0,
    spot: spots[victim], side: 'front', engaged: victim, exhausted: false, damage
  })
  return game
}

function attacks(game) {
  game.phase = 1
  return play(game, 'monsters')
}

function roll(game, name, faces) {
  const samples = faces.map(value => ({kind: 'int/1/7', value}))
  return playback(samples, () => play(game, 'guided', {name, id: enemy}))
}

function choose(game, value, seat) {
  return play(game, 'answer', {nonce: game.question.nonce, value}, seat)
}

test('23700 · a presa muda após o dano e o Perseguidor anda só um espaço', {skip: !installed}, () => {
  const game = setup(23700, {spots: [station, docks]})
  const expected = health(game)
  expected[0][0]--
  expected[0][1]--
  const result = attacks(game)
  assert.deepEqual(health(result), expected)
  assert.ok(!result.question)
  assert.equal(monster(result).engaged, null)
  assert.equal(monster(result).spot, 'Rua Arborizada 1')
})

test('23700 · entre os menos feridos, a única presa mais próxima dispensa desempate', {skip: !installed}, () => {
  const game = setup(23700, {spots: [station, paper, docks]})
  const result = attacks(game)
  assert.deepEqual(result.question?.options ?? [], [], 'Gazeta fica a um passo e Docas a dois')
  assert.equal(monster(result).spot, paper)
  assert.equal(monster(result).engaged, 1)
})

for (const victim of [0, 1]) {
  test(`23700 · líder resolve empate de distância após ataque ao assento ${victim}`, {skip: !installed}, () => {
    const spots = victim === 0 ? [station, paper, shop] : [paper, station, shop]
    const game = setup(23700, {spots, victim})
    const pending = attacks(game)
    const question = pending.question
    assert.equal(question.type, 'pick')
    assert.deepEqual(question.options.map(([value]) => value).sort(), [shop, paper].sort())
    assert.equal(question.seat, game.leader)
    const result = choose(reload(pending), shop, game.leader)
    assert.equal(monster(result).spot, shop)
    assert.equal(monster(result).engaged, 2)
    assert.deepEqual(health(result), health(pending))
  })
}

// Elite 1 com dois investigadores acrescenta dois pontos à vida base de dois.
for (const {tts, name, faces, loss} of [
  {tts: 23900, name: 'Corben Bouchard', faces: [6], loss: [1, 0]},
  {tts: 24800, name: 'Siobhan Riley', faces: [6, 2], loss: [0, 1]}
]) {
  test(`${tts} · derrotar ${name} em ataque aplica a perda ao atacante uma vez`, {skip: !installed}, () => {
    const game = setup(tts, {damage: 3})
    const pending = roll(game, 'Atacar', faces)
    assert.equal(pending.roll.hits, 1)
    assert.deepEqual(health(pending), health(game))
    const result = play(reload(pending), 'resolve')
    const expected = health(game)
    expected[0][0] -= loss[0]
    expected[0][1] -= loss[1]
    assert.equal(monster(result), undefined)
    assert.deepEqual(health(result), expected)
    assert.deepEqual(result.piles.monstros, game.piles.monstros)
    assert.throws(() => play(result, 'resolve'))
  })

  test(`${tts} · ataque que deixa ${name} com uma vida não dispara a perda`, {skip: !installed}, () => {
    const game = setup(tts, {damage: 2})
    const result = play(roll(game, 'Atacar', faces), 'resolve')
    assert.equal(monster(result).damage, 3)
    assert.deepEqual(health(result), health(game))
  })

  test(`${tts} · derrota de ${name} pelo Capanga não dispara a perda de ataque`, {skip: !installed}, () => {
    const game = setup(tts, {damage: 3})
    const fetched = play(game, 'fetch', {deck: 'especiais', name: 'Capanga'})
    const capanga = fetched.table.find(card => card.key === 'tts-44100')
    assert.ok(capanga)
    const equipped = play(fetched, 'card', {id: capanga.id, op: 'hand'})
    const offer = view(equipped, 0).opportunities.find(o => o.key.startsWith('44100:'))
    assert.ok(offer?.options.some(([id]) => id === enemy), 'Capanga deve oferecer o monstro como alvo')
    const result = play(equipped, 'opportunity', {key: offer.key, value: enemy, expected: equipped.revision})
    assert.equal(monster(result), undefined)
    assert.equal(result.players[0].stats.Dinheiro, equipped.players[0].stats.Dinheiro - 1)
    assert.deepEqual(health(result), health(equipped))
  })
}

test('24000 · falha ao evadir o Rastejante custa um horror na resolução', {skip: !installed}, () => {
  const game = setup(24000)
  const pending = roll(game, 'Evadir', [2, 3, 4])
  assert.equal(pending.roll.hits, 0)
  assert.deepEqual(health(pending), health(game))
  const result = play(pending, 'resolve')
  const expected = health(game)
  expected[0][1]--
  assert.deepEqual(health(result), expected)
  assert.equal(monster(result).engaged, 0)
  assert.equal(monster(result).exhausted, false)
})

test('24000 · evasão bem-sucedida exaure o Rastejante sem horror', {skip: !installed}, () => {
  const game = setup(24000)
  const pending = roll(game, 'Evadir', [2, 3, 6])
  assert.equal(pending.roll.hits, 1)
  const result = play(pending, 'resolve', {ids: [enemy]})
  assert.deepEqual(health(result), health(game))
  assert.equal(monster(result).engaged, null)
  assert.equal(monster(result).exhausted, true)
})

test('24900 · a vítima escolhe uma concentração após o ataque e pode retomar a escolha', {skip: !installed}, () => {
  const game = setup(24900, {victim: 1})
  game.players[0].focus = ['Observação']
  game.players[1].focus = ['Força', 'Conhecimento']
  const pending = attacks(game)
  const expected = health(game)
  expected[1][0]--
  expected[1][1] -= 2
  assert.deepEqual(health(pending), expected)
  assert.equal(pending.question.seat, 1)
  assert.equal(pending.question.type, 'pick')
  assert.deepEqual(pending.question.options.map(([, label]) => label).sort(), ['Descartar Conhecimento', 'Descartar Força'])
  assert.deepEqual(view(pending, 0).question, {seat: 1, type: 'waiting'})
  const loaded = reload(pending)
  const [value] = loaded.question.options.find(([, label]) => label === 'Descartar Força')
  assert.throws(() => choose(loaded, value, 0), /Aguarde a decisão/)
  assert.throws(() => choose(loaded, 'passar', 1), /opção disponível/)
  const result = choose(loaded, value, 1)
  assert.deepEqual(result.players.map(p => p.focus), [['Observação'], ['Conhecimento']])
  assert.deepEqual(health(result), expected)
  assert.ok(!result.question)
  assert.throws(() => play(result, 'answer', {nonce: loaded.question.nonce, value}, 1), /Decisão já encerrada/)
})

test('24900 · sem concentração da vítima, o ataque termina sem cobrar de outro assento', {skip: !installed}, () => {
  const game = setup(24900)
  game.players[1].focus = ['Força']
  const result = attacks(game)
  const expected = health(game)
  expected[0][0]--
  expected[0][1] -= 2
  assert.deepEqual(health(result), expected)
  assert.deepEqual(result.players.map(p => p.focus), [[], ['Força']])
  assert.ok(!result.question)
  assert.equal(result.steps.length, 0)
})
