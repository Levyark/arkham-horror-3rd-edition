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
const enemy = (g, id) => g.table.find(c => c.key === 'reserve-' + id)

function setup(...ids) {
  let g = lobby('AZ-05')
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

test('92700 · Ferino aguarda alocação antes de ir sozinho para a estação', {skip: !installed}, () => {
  const game = setup(92700)
  game.players[0].assets = ['Duque']
  const pending = attack(game)
  assert.equal(pending.question.seat, 0)
  assert.equal(pending.question.type, 'harm')
  assert.equal(enemy(pending, 92700).engaged, 0)
  assert.equal(enemy(pending, 92700).spot, here)
  const answer = {nonce: pending.question.nonce, rows: []}
  const result = play(reload(pending), 'answer', answer)
  losses(game, result, 2, 1)
  assert.equal(result.players[0].spot, here)
  assert.equal(enemy(result, 92700).spot, station)
  assert.equal(enemy(result, 92700).engaged, null)
  assert.throws(() => play(result, 'answer', answer), /Decisão já encerrada/)
})

test('92700 · destino do evento permite novo engajamento sem segundo ataque', {skip: !installed}, () => {
  const game = setup(92700)
  const key = 'eventos-0-e98ff0'
  const pile = Object.values(game.piles).find(cards => cards.includes(key))
  assert.ok(pile)
  game.discards.eventos.push(...pile.splice(pile.indexOf(key), 1))
  game.players[1].spot = 'Praça da Independência'
  const result = attack(game)
  losses(game, result, 2, 1)
  assert.equal(enemy(result, 92700).spot, 'Praça da Independência')
  assert.equal(enemy(result, 92700).engaged, 1)
})

test('92700 · exausto, o Ferino se prepara sem disparar o movimento pós-ataque', {skip: !installed}, () => {
  const game = setup(92700)
  const exhausted = play(game, 'monsterState', {id: enemy(game, 92700).id, state: 'exhausted'})
  const result = attack(exhausted)
  losses(game, result, 0, 0)
  assert.equal(enemy(result, 92700).spot, here)
  assert.equal(enemy(result, 92700).engaged, 0)
})

for (const face of [2, 6]) {
  test(`92800 · Sentinela cobra horror só ao desengajar — dado ${face}`, {skip: !installed}, () => {
    const game = setup(92800)
    const result = play(action(game, 92800, 'Evadir', face), 'resolve')
    losses(game, result, 0, Number(face === 6))
    assert.equal(enemy(result, 92800).engaged, face === 6 ? null : 0)
    assert.equal(enemy(result, 92800).exhausted, face === 6)
  })
}

test('92800 · Sentinela elusivo aparece sem engajar e só cobra horror na saída', {skip: !installed}, () => {
  const game = setup()
  const ready = play(game, 'reserve', {name: 'Sentinela do Crepúsculo', spot: here})
  const id = enemy(ready, 92800).id
  assert.equal(enemy(ready, 92800).engaged ?? null, null)
  const engaged = action(ready, 92800, 'Atacar', 2, 2, 2)
  assert.equal(enemy(engaged, 92800).engaged, 0)
  const missed = play(engaged, 'resolve')
  losses(game, missed, 0, 0)
  losses(game, play(missed, 'monsterState', {id, state: 'ready'}), 0, 1)
})

for (const face of [2, 6]) {
  test(`950100 · derrota abre Determinação e só a falha amaldiçoa — dado ${face}`, {skip: !installed}, () => {
    const game = setup(950100)
    const hit = action(game, 950100, 'Atacar', 6, 6)
    const dice = [2, 3, face].map(value => ({kind: 'int/1/7', value}))
    const pending = playback(dice, () => play(hit, 'resolve'))
    assert.equal(enemy(pending, 950100), undefined)
    assert.equal(pending.roll.skill, 'Determinação')
    assert.equal(pending.test.i, 0)
    assert.equal(pending.players[0].condition, game.players[0].condition)
    const result = play(reload(pending), 'resolve')
    assert.equal(result.players[0].condition, face === 6 ? game.players[0].condition : 'Amaldiçoado')
    assert.equal(result.players[1].condition, game.players[1].condition)
    assert.ok(!result.test)
    losses(game, result, 0, 0)
  })
}

for (const id of [950100, 950600]) {
  test(`${id} · ferir sem derrotar não dispara a consequência`, {skip: !installed}, () => {
    const game = setup(id)
    const faces = id === 950100 ? [6, 2] : [6]
    const result = play(action(game, id, 'Atacar', ...faces), 'resolve')
    assert.equal(enemy(result, id).damage, 1)
    assert.ok(!result.test)
    losses(game, result, 0, 0)
  })

  test(`${id} · derrota pelo Capanga dispensa o efeito exclusivo de ataque`, {skip: !installed}, () => {
    const game = setup(id)
    enemy(game, id).damage = 1
    const fetched = play(game, 'fetch', {deck: 'especiais', name: 'Capanga'})
    const card = fetched.table.find(c => c.key === 'tts-44100')
    const equipped = play(fetched, 'card', {id: card.id, op: 'hand'})
    const offer = view(equipped, 0).opportunities.find(o => o.key.startsWith('44100:'))
    const result = play(equipped, 'opportunity', {key: offer.key, value: enemy(game, id).id, expected: equipped.revision})
    assert.equal(enemy(result, id), undefined)
    assert.ok(!result.test)
    assert.equal(result.players[0].condition, game.players[0].condition)
    losses(game, result, 0, 0)
  })
}

test('950600 · golpe fatal contra o Sonhador Furioso cobra um horror do atacante', {skip: !installed}, () => {
  const game = setup(950600)
  enemy(game, 950600).damage = 1
  const result = play(action(game, 950600, 'Atacar', 6), 'resolve')
  assert.equal(enemy(result, 950600), undefined)
  losses(game, result, 0, 1)
  assert.deepEqual(result.piles.monstros, game.piles.monstros)
})

// Face de Declan e REGRAS_BOT.md, seção da Lanterna Pálida, linha 456.
test('950400 · Declan se desengaja após a ação de ataque sem concentração disponível', {skip: !installed}, () => {
  const game = setup()
  const ready = play(game, 'reserve', {name: 'Declan Pearce', spot: here})
  assert.equal(enemy(ready, 950400).engaged ?? null, null)
  const pending = action(ready, 950400, 'Atacar', 6)
  assert.equal(enemy(pending, 950400).engaged, 0)
  const result = play(pending, 'resolve')
  assert.equal(enemy(result, 950400).damage, 1)
  assert.equal(enemy(result, 950400).engaged, null)
})

for (const pay of [true, false]) {
  test(`950400 · após atacar Declan, escolher ${pay ? 'gastar concentração' : 'desengajar'}`, {skip: !installed}, () => {
    const game = setup(950400)
    game.players[0].focus = ['Conhecimento']
    const pending = play(action(game, 950400, 'Atacar', 2), 'resolve')
    assert.equal(pending.question?.type, 'pick', 'Deve oferecer a escolha após o ataque do investigador')
    assert.equal(pending.question.seat, 0)
    const options = pending.question.options
    assert.equal(options.length, 2)
    const spend = options.find(([, label]) => label.includes('Conhecimento'))
    const leave = options.find(([, label]) => /desengajar/i.test(label))
    assert.ok(spend && leave)
    const result = play(reload(pending), 'answer', {nonce: pending.question.nonce, value: (pay ? spend : leave)[0]})
    assert.deepEqual(result.players[0].focus, pay ? [] : ['Conhecimento'])
    assert.equal(enemy(result, 950400).engaged, pay ? 0 : null)
  })
}

test('950400 · o ataque do próprio Declan não é uma ação de atacar do investigador', {skip: !installed}, () => {
  const game = setup(950400)
  const result = attack(game)
  losses(game, result, 1, 1)
  assert.equal(enemy(result, 950400).engaged, 0)
})

test('950400 · Declan não pode ficar exausto após evasão', {skip: !installed}, () => {
  const game = setup(950400)
  assert.throws(
    () => play(game, 'monsterState', {id: enemy(game, 950400).id, state: 'exhausted'}),
    /não pode ficar exausto/
  )
  const result = play(action(game, 950400, 'Evadir', 6, 2, 2), 'resolve')
  assert.equal(enemy(result, 950400).exhausted, false)
})

test('950400 · a ação de atacar outro monstro também provoca desengajamento', {skip: !installed}, () => {
  const game = setup(950400, 950600)
  const result = play(action(game, 950600, 'Atacar', 6), 'resolve')
  assert.equal(enemy(result, 950600).damage, 1)
  assert.equal(enemy(result, 950400).engaged, null)
})

