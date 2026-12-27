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
  let g = lobby('AZ-14')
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

const addDoom = (g, spot) => play(g, 'token', {type: 'Perdição', spot})
const assign = (g, rows, seat = 0) => play(g, 'answer', {nonce: g.question.nonce, rows}, seat)

for (const local of [false, true]) {
  test(`951900 · Cantor transfere apenas uma perdição do próprio espaço — local ${local}`, {skip: !installed}, () => {
    let game = addDoom(readyAt(951900, docks), station)
    if (local) game = addDoom(addDoom(game, docks), docks)
    const result = attack(game)
    assert.deepEqual(doom(result), (local ? [station, docks] : [station]).sort())
    assert.equal(result.track.Perdição, game.track.Perdição + Number(local))
    assert.equal(enemy(result, 951900).spot, docks)
    assert.equal(enemy(result, 951900).engaged, null)
    losses(game, result, 0, 0)
  })
}

test('951900 · Cantor engajado causa dano e horror sem transferir perdição', {skip: !installed}, () => {
  const game = addDoom(setup(951900), here)
  const result = attack(game)
  losses(game, result, 1, 2)
  assert.deepEqual(doom(result), [here])
  assert.equal(result.track.Perdição, game.track.Perdição)
})

test('952100 · Titã patrulha dois passos até o instável e ataca ambos no destino', {skip: !installed}, () => {
  const game = addDoom(readyAt(952100, docks), here)
  game.players.forEach(p => { p.spot = station })
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 952100).spot, station)
  assert.deepEqual(health(result), health(game).map(([v, s]) => [v - 2, s - 2]))
  assert.deepEqual(doom(result), [here])
})

test('952100 · evasão libera apenas o autor sem exaurir e há reengajamento após a ação', {skip: !installed}, () => {
  const game = readyAt(952100, here)
  game.players[1].spot = here
  const result = play(action(game, 952100, 'Evadir', 6, 2), 'resolve')
  assert.equal(enemy(result, 952100).exhausted, false)
  assert.equal(view(result, 0).blocked, false)
  assert.equal(view(result, 1).blocked, true)
  const acted = play(result, 'action', {name: 'Coletar recursos'})
  assert.equal(view(acted, 0).blocked, true)
  losses(game, acted, 0, 0)
})

for (const [id, threshold] of [[952100, 4], [952700, 6]]) {
  test(`${id} · Elite exige ${threshold} danos e o espólio depende de derrota`, {skip: !installed}, () => {
    for (const lethal of [false, true]) {
      const game = readyAt(id, here)
      enemy(game, id).damage = threshold - (lethal ? 1 : 2)
      const result = play(action(game, id, 'Atacar', 6), 'resolve')
      if (lethal) assert.equal(enemy(result, id), undefined)
      else assert.equal(enemy(result, id).damage, threshold - 1)
      assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(lethal))
      assert.deepEqual(result.piles.monstros, game.piles.monstros)
    }
  })
}

test('952200 · Drew caça menor Força mesmo quando a presa está mais longe', {skip: !installed}, () => {
  const game = readyAt(952200, street)
  game.players[1].spot = docks
  assert.ok(catalog.people[game.players[0].hero].skills.Força < catalog.people[game.players[1].hero].skills.Força)
  const result = attack(game)
  assert.equal(enemy(result, 952200).spot, here)
  assert.equal(enemy(result, 952200).engaged, 0)
  losses(game, result, 2, 0)
})

for (const [id, horror] of [[952200, 0], [952800, 2]]) {
  test(`${id} · Alimentar-se soma o dano ao investigador e ao aliado após a alocação`, {skip: !installed}, () => {
    const game = setup(id)
    game.players[0].assets = ['Duque']
    enemy(game, id).damage = 2
    const pending = attack(game)
    assert.deepEqual([pending.question.type, pending.question.seat, pending.question.damage, pending.question.horror], ['harm', 0, 2, horror])
    assert.equal(enemy(pending, id).damage, 2)
    const ally = view(pending, 0).resources.find(r => r.name === 'Duque')
    assert.equal(ally.type, 'Aliado')
    const rows = [{id: ally.id, damage: 1, horror: 0}]
    assert.throws(() => assign(pending, rows, 1), /Aguarde a decisão/)
    const result = assign(reload(pending), rows)
    assert.equal(view(result, 0).resources.find(r => r.id === ally.id).damage, 1)
    assert.equal(enemy(result, id).damage, 0)
    losses(game, result, 1, horror)
    assert.throws(() => play(result, 'answer', {nonce: pending.question.nonce, rows}), /Decisão já encerrada/)
  })
}

test("952700 · Guardião avança um passo rumo à maior perdição e não ataca à distância", {skip: !installed}, () => {
  let game = readyAt(952700, docks)
  game.players.forEach(p => { p.spot = station })
  for (const spot of [docks, station, station]) game = addDoom(game, spot)
  const result = attack(game)
  assert.ok(!result.question)
  assert.equal(enemy(result, 952700).spot, street)
  assert.equal(enemy(result, 952700).exhausted, false)
  assert.deepEqual(doom(result), doom(game))
  losses(game, result, 0, 0)
})

test("952700 · Guardião ataca os dois que encontra ao patrulhar", {skip: !installed}, () => {
  const game = addDoom(readyAt(952700, street), station)
  game.players.forEach(p => { p.spot = station })
  const result = attack(game)
  assert.equal(enemy(result, 952700).spot, station)
  assert.deepEqual(health(result), health(game).map(([v, s]) => [v - 3, s - 2]))
})

test('952800 · Demônio caça a menor Determinação mesmo quando a presa está mais longe', {skip: !installed}, () => {
  const game = readyAt(952800, street)
  game.players[0].spot = docks
  game.players[1].spot = here
  assert.ok(catalog.people[game.players[1].hero].skills.Determinação < catalog.people[game.players[0].hero].skills.Determinação)
  const result = attack(game)
  assert.equal(enemy(result, 952800).spot, here)
  assert.equal(enemy(result, 952800).engaged, 1)
  const expected = health(game)
  expected[1][0] -= 2
  expected[1][1] -= 2
  assert.deepEqual(health(result), expected)
})

test('952800 · alimentar-se ignora dano atribuído a item e horror ao investigador', {skip: !installed}, () => {
  const game = setup(952800)
  enemy(game, 952800).damage = 3
  const key = 'itens-6-dc022c'
  const pile = game.piles.itens
  const index = pile.indexOf(key)
  if (index >= 0) {
    pile.splice(index, 1)
    game.table.push({id: 'analgesicos', key, zone: 'Mão', owner: 0, side: 'front', spot: null})
  } else {
    const card = game.table.find(c => c.key === key && c.zone === 'Vitrine')
    assert.ok(card)
    Object.assign(card, {zone: 'Mão', owner: 0})
  }
  const pending = attack(game)
  const item = view(pending, 0).resources.find(r => r.name === 'Analgésicos')
  assert.deepEqual([item.type, item.hp], ['Item', 2])
  const result = assign(pending, [{id: item.id, damage: 2, horror: 0}])
  assert.equal(enemy(result, 952800).damage, 3)
  assert.ok(!view(result, 0).resources.some(r => r.id === item.id))
  losses(game, result, 0, 2)
})

