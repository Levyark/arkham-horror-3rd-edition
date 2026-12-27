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
  let g = lobby('AZ-12')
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

const station = 'Estação Ferroviária'
const street = 'Rua Arborizada 1'
const shop = 'Botica de Curiosidades'

test('92500 · Aparição encoberta caça a menor Conhecimento e revela a face ao engajar', {skip: !installed}, () => {
  const game = readyAt(92500, street)
  game.players[0].spot = docks
  game.players[1].spot = here
  assert.ok(catalog.people[game.players[1].hero].skills.Conhecimento < catalog.people[game.players[0].hero].skills.Conhecimento)
  for (const seat of [0, 1]) {
    const card = view(game, seat).table.find(c => c.id === enemy(game, 92500).id)
    assert.deepEqual([card.name, card.side, card.monster.concealed], ['Aparição Obcecada', 'back', true])
  }
  const result = attack(game)
  const card = enemy(result, 92500)
  assert.deepEqual([card.spot, card.engaged, card.side], [here, 1, 'front'])
  assert.equal(view(result, 0).table.find(c => c.id === card.id).name, 'Aparição Vomitadora')
  const expected = health(game)
  expected[1][0]--
  expected[1][1] -= 2
  assert.deepEqual(health(result), expected)
})

for (const id of [92500, 950300]) {
  for (const face of [2, 6]) {
    test(`${id} · Retaliar depende de o ataque causar dano — dado ${face}`, {skip: !installed}, () => {
      const game = setup(id)
      const faces = id === 92500 ? [face, 2, 2] : [face]
      const result = play(action(game, id, 'Atacar', ...faces), 'resolve')
      assert.equal(enemy(result, id).damage, Number(face === 6))
      losses(game, result, face === 2 ? 1 : 0, face === 2 ? 2 : 0)
    })
  }
}

test("950200 · Orador espreita e líder resolve exatamente uma ficha do Mito", {skip: !installed}, () => {
  const game = readyAt(950200, docks)
  game.leader = 1
  game.bag = [6, 6]
  game.drawn = []
  const result = attack(game)
  assert.deepEqual(result.bag, [6])
  assert.deepEqual(result.drawn, [6])
  assert.equal(result.log.find(entry => /Em Branco/i.test(entry.text))?.i, 1)
  assert.equal(enemy(result, 950200).spot, docks)
  losses(game, result, 0, 0)
})

test('950200 · Enorme ataca os dois no espaço em vez de espreitar', {skip: !installed}, () => {
  const game = readyAt(950200, here)
  game.players[1].spot = here
  const result = attack(game)
  assert.deepEqual(health(result), health(game).map(([vida, sanidade]) => [vida - 2, sanidade - 2]))
  assert.deepEqual(result.bag, game.bag)
  assert.equal(enemy(result, 950200).exhausted, false)
})

test('950200 · Elite com dois investigadores exige seis pontos de dano', {skip: !installed}, () => {
  for (const damage of [4, 5]) {
    const game = readyAt(950200, here)
    enemy(game, 950200).damage = damage
    const result = play(action(game, 950200, 'Atacar', 6), 'resolve')
    if (damage === 4) assert.equal(enemy(result, 950200).damage, 5)
    else assert.equal(enemy(result, 950200), undefined)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(damage === 5))
  }
})

for (const local of [false, true]) {
  test(`950300 · Salivante espreita e transfere apenas perdição do próprio espaço — local ${local}`, {skip: !installed}, () => {
    let game = play(readyAt(950300, docks), 'token', {type: 'Perdição', spot: station})
    if (local) {
      for (let n = 0; n < 2; n++) game = play(game, 'token', {type: 'Perdição', spot: docks})
    }
    const result = attack(game)
    assert.deepEqual(doom(result), (local ? [docks, station] : [station]).sort())
    assert.equal(result.track.Perdição, game.track.Perdição + Number(local))
    assert.equal(enemy(result, 950300).spot, docks)
    losses(game, result, 0, 0)
  })
}

test('950500 · Sombra caça maior Conhecimento e para no espaço dessa presa', {skip: !installed}, () => {
  const game = readyAt(950500, street)
  game.players[1].spot = docks
  assert.ok(catalog.people[game.players[0].hero].skills.Conhecimento > catalog.people[game.players[1].hero].skills.Conhecimento)
  const result = attack(game)
  assert.equal(enemy(result, 950500).spot, here)
  losses(game, result, 1, 2)
})

test('950500 · dano remoto da tempestade dispara perseguição, sem ataque imediato', {skip: !installed}, () => {
  const game = readyAt(950500, station)
  game.players[0].assets = ['Chame a Tempestade']
  const spell = view(game, 0).resources.find(c => c.name === 'Chame a Tempestade')
  assert.ok(spell)
  const dice = [6, 2, 2].map(value => ({kind: 'int/1/7', value}))
  const pending = playback(dice, () => play(game, 'activate', {id: spell.id, place: station}))
  assert.equal(pending.roll.hits, 1)
  const result = play(reload(pending), 'resolve')
  const card = enemy(result, 950500)
  assert.equal(card.damage, 1)
  assert.equal(card.spot, here)
  assert.deepEqual(health(result), health(pending))
  assert.deepEqual(doom(result), [station])
})

test('950800 · Mestre caça o assento com mais aliados, mesmo quando está mais longe', {skip: !installed}, () => {
  const game = readyAt(950800, street)
  game.players[0].spot = docks
  game.players[1].spot = here
  game.players[1].assets = ['Duque']
  const pending = attack(game)
  assert.equal(enemy(pending, 950800).spot, here)
  assert.deepEqual([pending.question.seat, pending.question.damage, pending.question.horror], [1, 2, 2])
  const result = play(pending, 'answer', {nonce: pending.question.nonce, rows: []}, 1)
  const expected = health(game)
  expected[1][0] -= 2
  expected[1][1] -= 2
  assert.deepEqual(health(result), expected)
})

test('950800 · Alimentar-se recupera o dano ao aliado após a alocação', {skip: !installed}, () => {
  const game = setup(950800)
  enemy(game, 950800).damage = 3
  game.players[0].assets = ['Duque']
  const pending = attack(game)
  assert.equal(enemy(pending, 950800).damage, 3)
  const ally = view(pending, 0).resources.find(c => c.name === 'Duque')
  assert.deepEqual([ally.type, ally.hp, ally.damage], ['Aliado', 2, 0])
  const result = play(reload(pending), 'answer', {
    nonce: pending.question.nonce, rows: [{id: ally.id, damage: 2, horror: 0}]
  })
  assert.equal(enemy(result, 950800).damage, 1)
  assert.ok(!view(result, 0).resources.some(c => c.id === ally.id), 'Dano igual à vida descarta o aliado')
  losses(game, result, 0, 2)
})

test('950800 · Elite exige quatro pontos de dano com dois assentos', {skip: !installed}, () => {
  for (const damage of [2, 3]) {
    const game = setup(950800)
    enemy(game, 950800).damage = damage
    const result = play(action(game, 950800, 'Atacar', 6, 2, 2), 'resolve')
    if (damage === 2) assert.equal(enemy(result, 950800).damage, 3)
    else assert.equal(enemy(result, 950800), undefined)
    assert.equal(result.players[0].stats.Espólios, game.players[0].stats.Espólios + Number(damage === 3))
  }
})

