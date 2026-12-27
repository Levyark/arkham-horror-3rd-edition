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
  let g = lobby('AZ-07')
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

const answer = (g, value, seat = 0) => play(g, 'answer', {nonce: g.question.nonce, value}, seat)

test('952000 · Ruth elusiva permanece após ataque e é derrotada ao desengajar', {skip: !installed}, () => {
  const game = play(setup(), 'reserve', {name: 'Ruth Turner', spot: here})
  assert.equal(enemy(game, 952000).engaged ?? null, null)
  const engaged = play(action(game, 952000, 'Atacar', 2, 2), 'resolve')
  assert.equal(enemy(engaged, 952000).engaged, 0)
  const result = play(action(engaged, 952000, 'Evadir', 6), 'resolve')
  assert.equal(enemy(result, 952000), undefined)
  assert.deepEqual(result.piles.monstros, game.piles.monstros)
  assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios)
})

test('952000 · evasão sem sucesso mantém Ruth engajada', {skip: !installed}, () => {
  const game = setup(952000)
  const result = play(action(game, 952000, 'Evadir', 2), 'resolve')
  assert.equal(enemy(result, 952000).engaged, 0)
  assert.equal(enemy(result, 952000).damage, 0)
})

test('952000 · sem Morro do Carrasco em Azathoth, nenhuma perdição é desviada', {skip: !installed}, () => {
  const game = readyAt(952000, here)
  const result = attack(game)
  assert.deepEqual(doom(result), [])
  assert.equal(result.track.Perdição, game.track.Perdição)
  losses(game, result, 0, 0)
})

const wolf = g => view(g, 0).opportunities.find(o => o.key === 'wolf')

test('952600 · um espólio altera só o dado escolhido e viabiliza a evasão', {skip: !installed}, () => {
  const game = setup(952600)
  game.players[0].stats.Espólios = 2
  game.players[0].focus = ['Observação']
  const pending = playback([2, 4].map(value => ({kind: 'int/1/7', value})),
    () => play(game, 'guided', {name: 'Evadir', mod: 1}))
  assert.equal(pending.roll.hits, 0)
  assert.deepEqual(wolf(pending).options.map(([v]) => v), ['0', '1'])
  const command = {key: 'wolf', value: '1', expected: pending.revision}
  const paid = play(reload(pending), 'opportunity', command)
  assert.deepEqual(paid.roll.dice, [2, 5])
  assert.equal(paid.roll.hits, 1)
  assert.equal(paid.players[0].stats.Espólios, 1)
  assert.throws(() => play(paid, 'opportunity', command))
  assert.equal(enemy(play(paid, 'resolve'), 952600).exhausted, true)
})

test('952600 · sem espólio ou fora de evasão a opção fica indisponível', {skip: !installed}, () => {
  const game = setup(952600)
  game.players[0].stats.Espólios = 0
  const poor = action(game, 952600, 'Evadir', 4)
  assert.equal(wolf(poor), undefined)
  assert.throws(() => play(poor, 'opportunity', {key: 'wolf', value: '0', expected: poor.revision}))
  game.players[0].stats.Espólios = 1
  assert.equal(wolf(action(game, 952600, 'Atacar', 4, 2)), undefined)
  const declined = play(action(game, 952600, 'Evadir', 4), 'resolve')
  assert.equal(declined.players[0].stats.Espólios, 1)
  assert.equal(enemy(declined, 952600).engaged, 0)
})

for (const choice of ['damage', 'doom']) {
  test(`953200 · Os Mascarados exigem escolha após o horror — ${choice}`, {skip: !installed}, () => {
    const game = setup(953200)
    const pending = attack(game)
    losses(game, pending, 0, 1)
    assert.equal(pending.question.seat, 0)
    assert.deepEqual(pending.question.options.map(([v]) => v).sort(), ['damage', 'doom'])
    assert.throws(() => answer(pending, 'skip'), /opção disponível/)
    assert.throws(() => answer(pending, choice, 1), /Aguarde a decisão/)
    const result = answer(reload(pending), choice)
    losses(game, result, choice === 'damage' ? 2 : 0, 1)
    assert.deepEqual(doom(result), choice === 'doom' ? [here] : [])
    assert.ok(!result.question)
    assert.throws(() => play(result, 'answer', {nonce: pending.question.nonce, value: choice}), /Decisão já encerrada/)
  })
}

test('953200 · espreitador coloca uma perdição no próprio espaço', {skip: !installed}, () => {
  const game = readyAt(953200, docks)
  const result = attack(game)
  losses(game, result, 0, 0)
  assert.deepEqual(doom(result), [docks])
})

function ghoulReward() {
  const game = setup(953400)
  enemy(game, 953400).damage = 3
  const pile = game.piles.itens
  // Analgésicos (Comum) à frente de Casaco de Couro (Curiosidade Comum).
  const common = 'itens-6-dc022c'
  const curiosity = 'itens-9-774737'
  for (const key of [curiosity, common]) {
    const index = pile.indexOf(key)
    if (index >= 0) pile.splice(index, 1)
    else game.table.find(c => c.key === key && c.zone === 'Vitrine').key = pile.pop()
    pile.unshift(key)
  }
  return {game, pile, curiosity}
}

test('953400 · derrota em ataque entrega uma curiosidade e preserva o item comum do topo', {skip: !installed}, () => {
  const {game, pile, curiosity} = ghoulReward()
  const pending = action(game, 953400, 'Atacar', 6)
  assert.deepEqual(pending.piles.itens, pile)
  const result = play(pending, 'resolve')
  assert.equal(enemy(result, 953400), undefined)
  assert.deepEqual(result.piles.itens, pile.filter(key => key !== curiosity))
  const gained = result.table.filter(c => c.key === curiosity)
  assert.deepEqual(gained.map(c => [c.owner, c.zone]), [[0, 'Mão']])
  assert.ok(!view(result, 1).table.some(c => c.id === gained[0].id))
  assert.deepEqual(result.piles.feiticos, game.piles.feiticos)
})

test('953400 · o registro da recompensa de item não direciona o jogador aos feitiços', {skip: !installed}, () => {
  const {game} = ghoulReward()
  const result = play(action(game, 953400, 'Atacar', 6), 'resolve')
  assert.equal(result.piles.itens.length, game.piles.itens.length - 1)
  assert.doesNotMatch(result.log.at(-1).text, /feitiços/i)
})

test('953400 · golpe não letal e derrota pelo Capanga dispensam a recompensa', {skip: !installed}, () => {
  const game = setup(953400)
  enemy(game, 953400).damage = 2
  const wounded = play(action(game, 953400, 'Atacar', 6), 'resolve')
  assert.equal(enemy(wounded, 953400).damage, 3)
  assert.deepEqual(wounded.piles.itens, game.piles.itens)
  const fetched = play(wounded, 'fetch', {deck: 'especiais', name: 'Capanga'})
  const card = fetched.table.find(c => c.key === 'tts-44100')
  const equipped = play(fetched, 'card', {id: card.id, op: 'hand'})
  const offer = view(equipped, 0).opportunities.find(o => o.key.startsWith('44100:'))
  const result = play(equipped, 'opportunity', {
    key: offer.key, value: enemy(equipped, 953400).id, expected: equipped.revision
  })
  assert.equal(enemy(result, 953400), undefined)
  assert.deepEqual(result.piles.itens, game.piles.itens)
})

test('953400 · espreitador causa um dano a cada investigador', {skip: !installed}, () => {
  const game = readyAt(953400, docks)
  const expected = health(game)
  for (const p of expected) p[0]--
  assert.deepEqual(health(attack(game)), expected)
})

for (const pay of [true, false]) {
  test(`953500 · após concentrar, ${pay ? 'gastar duas fichas derrota Herman' : 'recusar preserva as fichas e Herman'}`, {skip: !installed}, () => {
    const game = setup(953500)
    game.players[0].focus = ['Força']
    const pending = play(game, 'guided', {name: 'Concentrar', key: 'Conhecimento'})
    assert.equal(pending.question.seat, 0)
    assert.deepEqual(pending.players[0].focus, ['Força', 'Conhecimento'])
    const options = pending.question.options
    assert.equal(options.length, 2)
    const spend = options.find(([value]) => value !== 'skip')
    assert.match(spend[1], /Força.*Conhecimento/)
    const result = answer(reload(pending), pay ? spend[0] : 'skip')
    assert.deepEqual(result.players[0].focus, pay ? [] : ['Força', 'Conhecimento'])
    assert.deepEqual(result.players[0].used, ['Concentrar'])
    if (pay) assert.equal(enemy(result, 953500), undefined)
    else assert.equal(enemy(result, 953500).engaged, 0)
  })
}

test('953500 · uma única concentração não permite derrotar Herman', {skip: !installed}, () => {
  const result = play(setup(953500), 'guided', {name: 'Concentrar', key: 'Força'})
  assert.ok(!result.question)
  assert.deepEqual(result.players[0].focus, ['Força'])
  assert.equal(enemy(result, 953500).engaged, 0)
})

test('953500 · cada investigador descarta uma concentração em decisão privada', {skip: !installed}, () => {
  const game = readyAt(953500, docks)
  game.players[0].focus = ['Força', 'Observação']
  game.players[1].focus = ['Conhecimento']
  const first = attack(game)
  assert.equal(first.question.seat, 0)
  assert.deepEqual(first.question.options.map(([v]) => v), game.players[0].focus)
  const second = answer(first, 'Observação')
  assert.equal(second.question.seat, 1)
  assert.deepEqual(view(second, 0).question, {type: 'waiting', seat: 1})
  assert.throws(() => answer(second, 'Conhecimento', 0), /Aguarde a decisão/)
  const result = answer(reload(second), 'Conhecimento', 1)
  assert.deepEqual(result.players.map(p => p.focus), [['Força'], []])
  assert.ok(!result.question)
})

