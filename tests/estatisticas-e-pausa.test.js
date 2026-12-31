import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply, join, lobby, view } from '../server/engine.js'
import { elapsed, tick } from '../server/history.js'
import { store } from '../server/store.js'

const play = (g, a, m = {}, i = 0, opts = {}) => apply(g, i, { a, ...m }, opts)

function startMatch(heroes = ['zoey-samaras', 'agnes-baker']) {
  let g = lobby('ST1', 'approach_of_azathoth')
  heroes.forEach((_, idx) => join(g, idx === 0 ? 'Ana' : 'Beto'))
  heroes.forEach((h, idx) => { g = play(g, 'hero', { hero: h, choice: 0 }, idx) })
  return play(g, 'start', { expanded: true }, 0)
}

test('Cronômetro pausável congela tempo total, fases, rodadas e sobrevive a undo e SQLite', () => {
  const g0 = startMatch()
  const room = { game: g0 }

  // 10s na Fase 0 (Ação), Rodada 1, Jogador 0
  tick(room, room.game, true, 1000)
  tick(room, room.game, true, 11000)
  assert.equal(elapsed(room, 11000), 10000)
  assert.equal(room.game.metrics.time.byPhase[0], 10000)
  assert.equal(room.game.metrics.time.byRound['1'].total, 10000)
  assert.equal(room.game.metrics.time.byPlayer['0'].total, 10000)

  // Pausar cronômetro no t=15000 (mais 4s ativos)
  const paused = play(room.game, 'pause', {}, 0)
  assert.equal(paused.paused, true)
  assert.equal(paused.metrics.time.pauseCount, 1)
  tick(room, paused, true, 15000)
  room.game = paused
  assert.equal(elapsed(room, 15000), 14000)
  // Passam 60s pausado -> tempo ativo NÃO avança!
  assert.equal(elapsed(room, 75000), 14000)

  // Retomar cronômetro no t=75000 -> registra 60s pausados e volta a contar
  const resumed = play(room.game, 'pause', {}, 1)
  assert.equal(resumed.paused, false)
  tick(room, resumed, true, 75000)
  room.game = resumed
  assert.equal(room.game.metrics.time.pausedMs, 60000)
  assert.equal(elapsed(room, 80000), 19000)

  // Avançar para Fase 1 (Monstros) em t=80000 e gastar 5s nela
  const phase1 = play(room.game, 'phase', {}, 0)
  tick(room, phase1, true, 80000)
  room.game = phase1
  tick(room, room.game, true, 85000)
  assert.equal(room.game.metrics.time.byPhase[0], 19000)
  assert.equal(room.game.metrics.time.byPhase[1], 5000)
  assert.equal(room.game.metrics.time.byPlayer['0'].total, 19000)

  // Pausar funciona durante decisão/teste pendente e não bloqueia bots fora do guard
  const withHarm = play(room.game, 'injury', { damage: 1, horror: 0, player: 0 }, 0)
  const pausedInQ = play(withHarm, 'pause', { paused: true }, 0)
  assert.equal(pausedInQ.paused, true)

  // Bot não pode pausar
  assert.throws(
    () => play(pausedInQ, 'pause', {}, 0, { isBot: true }),
    e => e.reasonCode === 'not_authorized'
  )

  // Undo preserva paused, elapsed, metrics.time e soma table.undos
  const beforeUndo = play(resumed, 'action', { name: 'Coletar recursos' }, 0)
  const pausedBeforeUndo = play(beforeUndo, 'pause', { paused: true }, 0)
  const undone = play(pausedBeforeUndo, 'undo', { expected: pausedBeforeUndo.revision, step: pausedBeforeUndo.history.at(-1).revision, confirm: true }, 0)
  assert.equal(undone.paused, true)
  assert.equal(undone.metrics.table.undos, 1)
  assert.equal(undone.metrics.time.pauseCount, pausedBeforeUndo.metrics.time.pauseCount)

  // Persistência SQLite mantém paused e tempo congelado após reconexão
  const db = store(':memory:')
  try {
    const s = db.enter({ a: 'create', name: 'Ana' })
    let gs = play(s.room.game, 'start', { expanded: true }, 0)
    db.save(s.room, gs)
    s.room.since = Date.now() - 4000
    gs = play(s.room.game, 'pause', { paused: true }, 0)
    db.save(s.room, gs)
    const frozen = s.room.game.elapsed
    assert.ok(frozen >= 4000)
    assert.equal(s.room.since, null)
    s.room.clients.clear()
    db.drop(s.room)
    const reopened = db.enter({ a: 'resume', code: gs.code, token: s.token })
    assert.equal(reopened.room.game.paused, true)
    assert.equal(reopened.room.game.elapsed, frozen)
    assert.equal(reopened.room.since, null)
  } finally {
    db.close()
  }
})

test('Estatísticas registram testes, faces dos dados, rerrolagens salvadoras, cartas, habilidades, combate, Mito e privacidade', () => {
  let g = startMatch(['zoey-samaras', 'agnes-baker'])
  // Dar recursos e garantir monstro no local de Zoey
  g.players[0].stats.Pistas = 2
  g.players[0].stats.Dinheiro = 6
  g.players[0].focus.push('Força')
  const monster = g.table.find(c => c.zone === 'Mapa' && c.spot)
  monster.spot = g.players[0].spot
  monster.engaged = 0

  // 1) Ataque com Faca de Chefe de Cozinha (começa falhando, rerrolagem salva e derrota!)
  const knifeId = 'base:Faca de Chefe de Cozinha'
  g = play(g, 'guided', { name: 'Atacar', id: monster.id, selected: [knifeId] }, 0)
  // Forçar falha inicial e marcar initialHits = 0
  g.roll.dice = [1, 2, 2]
  g.roll.hits = 0
  if (g.liveRoll?._meta) g.liveRoll._meta.initialHits = 0
  // Rerrolar com foco e forçar 6, 6 para derrotar!
  g = play(g, 'reroll', { index: 0, cost: 'Força' }, 0)
  g.roll.dice = [6, 6, 2]
  g.roll.hits = 2
  g = play(g, 'resolve', {}, 0)
  while (g.question?.nonce) {
    const q = g.question
    g = play(g, 'answer', { nonce: q.nonce, value: q.options?.[0]?.[0] ?? '' }, q.seat)
  }
  // Se o monstro tinha mais de 2 vida, aplicar mais 1 ataque simples
  if (g.table.includes(monster)) {
    g.players[0].used = []
    g = play(g, 'guided', { name: 'Atacar', id: monster.id, selected: [knifeId] }, 0)
    g.roll.dice = [6, 6, 6]
    g.roll.hits = 3
    g = play(g, 'resolve', {}, 0)
    while (g.question?.nonce) {
      const q = g.question
      g = play(g, 'answer', { nonce: q.nonce, value: q.options?.[0]?.[0] ?? '' }, q.seat)
    }
  }

  // 2) Teste falhado (Analisar com 0 sucessos)
  g.players[0].used = []
  g = play(g, 'guided', { name: 'Analisar' }, 0)
  g.roll.dice = [1, 1]
  g.roll.hits = 0
  g = play(g, 'resolve', {}, 0)

  // 3) Teste passado (Analisar com 1 sucesso)
  g.players[0].used = []
  g = play(g, 'guided', { name: 'Analisar' }, 0)
  g.roll.dice = [5, 3]
  g.roll.hits = 1
  g = play(g, 'resolve', {}, 0)

  // 4) Movimento e Coleta
  g.players[0].used = []
  const dest = view(g, 0).moves.find(m => m.steps === 1).spot
  g = play(g, 'guided', { name: 'Mover', spot: dest }, 0)
  g = play(g, 'action', { name: 'Coletar recursos' }, 0)

  // 5) Compra privada de aliado na mão do jogador 0 -> não vaza para jogador 1 antes do fim
  const idxAlly = g.piles.aliados.indexOf('tts-36700')
  let privateAllyName = ''
  if (idxAlly >= 0) {
    g.piles.aliados.unshift(...g.piles.aliados.splice(idxAlly, 1))
    g = play(g, 'draw', { deck: 'aliados', hand: true }, 0)
    const allyCard = g.table.find(c => c.owner === 0 && c.key === 'tts-36700')
    privateAllyName = view(g, 0).table.find(c => c.id === allyCard.id).name
    // Jogador 0 sofre 1 dano e aloca no aliado privado
    g = play(g, 'injury', { damage: 1, horror: 0, player: 0 }, 0)
    if (g.question?.nonce) {
      g = play(g, 'answer', { nonce: g.question.nonce, rows: [{ id: allyCard.id, damage: 1, horror: 0 }] }, 0)
    }
    const v0During = view(g, 0)
    const v1During = view(g, 1)
    assert.ok(v0During.metrics.cards.some(c => c.name === privateAllyName && c.absorbedDamage === 1), 'Dono deve ver absorção da própria carta')
    assert.ok(!JSON.stringify(v1During).includes(privateAllyName), 'Carta privada da mão não pode vazar nas métricas durante a partida')
  }

  // 6) Retirar ficha do Mito
  g = play(g, 'phase', {}, 0) // Monstros
  g = play(g, 'phase', {}, 0) // Encontros
  g = play(g, 'phase', {}, 0) // Mito
  // Este ensaio mede a retirada e a privacidade ao finalizar. Uma manchete
  // aleatória abriria uma resolução obrigatória antes de "finish".
  g.bag = [6] // Em Branco
  g = play(g, 'myth', {}, 0)
  assert.equal(g.lastMyth, 6)

  // Conferir métricas durante a partida
  const v0 = view(g, 0)
  const m = v0.metrics
  assert.ok(m && !m.legacy)
  assert.ok(m.rolls.total >= 3)
  assert.ok(m.rolls.passed >= 2)
  assert.ok(m.rolls.failed >= 1)
  assert.ok(m.rolls.rerolls >= 1)
  assert.ok(m.rolls.savedByReroll >= 1)
  assert.equal(m.rolls.faces.reduce((a, b) => a + b, 0), m.rolls.diceRolled)
  assert.ok(m.combat.monstersDefeated >= 1)
  assert.ok(m.combat.damageDealt >= 2)
  assert.ok(m.board.cluesAnalysed >= 1)
  assert.ok(m.players[0].spacesMoved >= 1)
  assert.ok(m.myth.total >= 1)
  assert.ok(m.cards.some(c => c.name === 'Faca de Chefe de Cozinha' && c.count >= 1))
  assert.ok(m.actions['Mover'] >= 1 && m.actions['Coletar recursos'] >= 1 && m.actions['Atacar'] >= 1)

  // Ao finalizar (Vitória), jogador 1 passa a ver todas as cartas usadas na partida
  const finished = play(g, 'finish', { result: 'Vitória' }, 0)
  const v1End = view(finished, 1)
  assert.equal(v1End.status, 'Vitória')
  assert.ok(v1End.metrics.cards.length >= m.cards.length)
  if (privateAllyName) {
    assert.ok(v1End.metrics.cards.some(c => c.name === privateAllyName && c.absorbedDamage === 1), 'Ao final da partida, todas as cartas usadas aparecem no relatório completo')
  }
})

test('Partida antiga sem metrics retorna projeção legacy sem quebrar', () => {
  const g = startMatch(['jenny-barnes'])
  delete g.metrics
  const v = view(g, 0)
  assert.equal(v.metrics.legacy, true)
  assert.equal(v.metrics.round, 1)
  assert.equal(v.metrics.players.length, 1)
})
