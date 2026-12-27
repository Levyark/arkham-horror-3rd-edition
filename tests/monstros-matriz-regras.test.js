import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {apply, catalog, image, join, lobby, preview, view} from '../server/engine.js'
import {installed, world} from '../server/library.js'
import {resourcePath} from '../server/paths.js'
import {playback} from '../server/random.js'

const play = (g, a, fields = {}, seat = 0) => apply(g, seat, {a, ...fields})
const doomAt = (g, spot) => g.tokens.filter(t => t.type === 'Perdição' && t.spot === spot).length
const findMonster = (g, id) => g.table.find(c => c.id === id)
const diceTape = vals => vals.map(value => ({kind: 'int/1/7', value}))

const gameData = JSON.parse(readFileSync(resourcePath('private/game.json'), 'utf8'))

function officialKey(tts) {
  return Object.entries(gameData.cards).find(([, c]) => c.tts === tts)?.[0]
}

function makeGame({heroes = ['agnes-baker', 'roland-banks'], spots = ['Estação Ferroviária', 'Gazeta de Arkham'], leader = 0, expanded = true} = {}) {
  let g = lobby('AZ-MATRIZ')
  heroes.forEach((_, idx) => join(g, 'Jogador ' + (idx + 1)))
  heroes.forEach((hero, idx) => { g = play(g, 'hero', {hero, choice: 0}, idx) })
  g = play(g, 'start', {expanded})
  g.leader = leader
  g.turn = leader
  g.players.forEach((p, idx) => {
    p.assets = []
    p.spot = spots[idx] ?? spots[0]
    p.focus = []
    p.stats.Espólios = 0
    p.stats.Pistas = 0
    p.stats.Atraso = 0
  })
  g.tokens = []
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  return g
}

function putMonster(g, key, {id = 'm1', spot = 'Estação Ferroviária', engaged = null, exhausted = false, damage = 0} = {}) {
  const c = {
    key, id, spot, zone: 'Mapa',
    side: engaged == null && !exhausted ? 'back' : 'front',
    owner: null, engaged, exhausted, damage, angle: 0,
  }
  g.table.push(c)
  return c
}

function seedCard(g, seat, deck, name) {
  const key = Object.entries(gameData.cards).find(([, c]) => c.deck === deck && c.name === name)?.[0]
  assert.ok(key, `Carta ${name} deve existir em ${deck}`)
  const existing = g.table.find(c => c.key === key)
  if (existing) {
    Object.assign(existing, {owner: seat, zone: 'Mão', side: 'front', spot: null})
    return existing.id
  }
  const idx = g.piles[deck].indexOf(key)
  if (idx >= 0) g.piles[deck].splice(idx, 1)
  const id = `mao-${seat}-${key}`
  g.table.push({key, id, owner: seat, zone: 'Mão', side: 'front', spot: null, angle: 0})
  return id
}

function setUnstable(g, spot) {
  const evKey = Object.entries(gameData.cards).find(([, c]) => c.deck === 'eventos' && c.doom?.includes(spot))?.[0]
  assert.ok(evKey, 'Evento com perdição em ' + spot)
  g.discards.eventos = [evKey]
}

// ============================================================================
// 1. MATRIZ DOS 10 MONSTROS OFICIAIS DE AZATHOTH
// ============================================================================

test('oficiais · 952300 Tíndalos Alfa (Elite 1, caçador direto +Observação) e 952500 Predador Voraz (-Determinação)', {skip: !installed}, () => {
  // 952300: maior Observação -> Wendy (4) > Roland (2)
  assert.ok(catalog.people['wendy-adams'].skills.Observação > catalog.people['roland-banks'].skills.Observação)
  let g = makeGame({heroes: ['roland-banks', 'wendy-adams'], spots: ['Gazeta de Arkham', 'Cemitério']})
  putMonster(g, officialKey(952300), {id: 'tind', spot: 'Estação Ferroviária'})
  assert.equal(view(g, 0).table.find(c => c.id === 'tind').monster.hp, 4, 'Elite 1 com 2 investigadores: 2 + 2 = 4')
  g.phase = 1
  g = play(g, 'monsters')
  assert.equal(findMonster(g, 'tind').spot, 'Cemitério')
  assert.equal(findMonster(g, 'tind').engaged, 1)

  // 952500: menor Determinação -> Norman (4) vs Dexter (2)
  assert.ok(catalog.people['norman-withers'].skills.Determinação > catalog.people['dexter-drake'].skills.Determinação)
  let g2 = makeGame({heroes: ['norman-withers', 'dexter-drake'], spots: ['Estação Ferroviária', 'Cemitério']})
  putMonster(g2, officialKey(952500), {id: 'pred', spot: 'Gazeta de Arkham'})
  g2.phase = 1
  g2 = play(g2, 'monsters')
  assert.equal(findMonster(g2, 'pred').spot, 'Cemitério')
  assert.equal(findMonster(g2, 'pred').engaged, 1)
})

test('oficiais · 952400 Byakhee Ágil · recompensa de movimento desengaja, reengaja no local anterior e aceita recusa', {skip: !installed}, () => {
  let g = makeGame({heroes: ['roland-banks', 'agnes-baker'], spots: ['Estação Ferroviária', 'Estação Ferroviária']})
  putMonster(g, officialKey(952400), {id: 'byak', spot: 'Estação Ferroviária', engaged: 0, damage: 2})
  putMonster(g, officialKey(954700), {id: 'outro', spot: 'Estação Ferroviária', engaged: 0})
  const count = preview(g, 0, {a: 'guided', name: 'Atacar', id: 'byak'}).count
  g = playback(diceTape(Array(count).fill(6)), () => play(g, 'guided', {name: 'Atacar', id: 'byak'}))
  g = play(g, 'resolve')
  assert.equal(findMonster(g, 'byak'), undefined)
  assert.equal(g.question?.type, 'pick')

  // Recusa preserva posição e engajamento do outro monstro
  const skipOpt = g.question.options.find(([v]) => v !== 'flight')
  assert.ok(skipOpt, 'Byakhee deve oferecer opção de recusar movimento')
  const declined = play(JSON.parse(JSON.stringify(g)), 'answer', {nonce: g.question.nonce, value: skipOpt[0]})
  assert.equal(declined.players[0].spot, 'Estação Ferroviária')
  assert.equal(findMonster(declined, 'outro').engaged, 0)

  // Aceitação ('flight') desengaja 'outro', move Roland e 'outro' reengaja Agnes no local anterior
  let accepted = play(g, 'answer', {nonce: g.question.nonce, value: 'flight'})
  assert.equal(accepted.question?.type, 'pick')
  accepted = play(accepted, 'answer', {nonce: accepted.question.nonce, value: 'Gazeta de Arkham'})
  assert.equal(accepted.players[0].spot, 'Gazeta de Arkham')
  assert.equal(findMonster(accepted, 'outro').spot, 'Estação Ferroviária')
  assert.equal(findMonster(accepted, 'outro').engaged, 1, 'Monstro deixado para trás engaja o outro investigador')
})

test('oficiais · 952900 Sumo Sacerdote · espreitador local, desvio em rua e recompensa de feitiço só em ataque', {skip: !installed}, () => {
  // Espreitador em rua pede espaço adjacente ao líder
  let g = makeGame({spots: ['Gazeta de Arkham', 'Cemitério']})
  putMonster(g, officialKey(952900), {id: 'sumo', spot: 'Rua com Ponte 2'})
  g.phase = 1
  g = play(g, 'monsters')
  assert.equal(g.question?.type, 'pick')
  assert.deepEqual(g.question.options.map(o => o[0]).sort(), ['Caverna Negra', 'La Bella Luna'])
  g = play(g, 'answer', {nonce: g.question.nonce, value: 'Caverna Negra'})
  assert.equal(doomAt(g, 'Caverna Negra'), 1)
  assert.equal(doomAt(g, 'Rua com Ponte 2'), 0)

  // Recompensa de feitiço ao derrotar em ataque
  let g2 = makeGame({heroes: ['roland-banks', 'agnes-baker'], spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
  putMonster(g2, officialKey(952900), {id: 'sumo2', spot: 'Estação Ferroviária', engaged: 0, damage: 1})
  const spellsBefore = g2.piles.feiticos.length
  const handBefore = g2.table.filter(c => c.owner === 0 && c.zone === 'Mão').length
  const c2 = preview(g2, 0, {a: 'guided', name: 'Atacar', id: 'sumo2'}).count
  g2 = playback(diceTape(Array(c2).fill(6)), () => play(g2, 'guided', {name: 'Atacar', id: 'sumo2'}))
  g2 = play(g2, 'resolve')
  assert.equal(g2.piles.feiticos.length, spellsBefore - 1)
  assert.equal(g2.table.filter(c => c.owner === 0 && c.zone === 'Mão').length, handBefore + 1)

  // Com baralho de feitiços vazio, derrota encerra sem erro
  let g3 = makeGame({heroes: ['roland-banks', 'agnes-baker'], spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
  g3.piles.feiticos = []
  putMonster(g3, officialKey(952900), {id: 'sumo3', spot: 'Estação Ferroviária', engaged: 0, damage: 1})
  const c3 = preview(g3, 0, {a: 'guided', name: 'Atacar', id: 'sumo3'}).count
  g3 = playback(diceTape(Array(c3).fill(6)), () => play(g3, 'guided', {name: 'Atacar', id: 'sumo3'}))
  g3 = play(g3, 'resolve')
  assert.equal(findMonster(g3, 'sumo3'), undefined)
})

test('oficiais · 953000 Cão Uivador (+Espólios com desempate), 954700 Perseguidor (-Força), 955100 Indivíduo de Túnica (Patrulheiro +Influência)', {skip: !installed}, () => {
  // 953000: empate em Espólios em espaços equidistantes (Rua Arborizada 1 e 2, ambos a 1 passo da Estação) -> líder decide
  let g = makeGame({spots: ['Rua Arborizada 1', 'Rua Arborizada 2']})
  g.players[0].stats.Espólios = 2
  g.players[1].stats.Espólios = 2
  putMonster(g, officialKey(953000), {id: 'cao', spot: 'Estação Ferroviária'})
  g.phase = 1
  g = play(g, 'monsters')
  assert.equal(g.question?.type, 'pick')
  assert.equal(g.question?.seat, 0)
  g = play(g, 'answer', {nonce: g.question.nonce, value: 'Rua Arborizada 2'})
  assert.equal(findMonster(g, 'cao').spot, 'Rua Arborizada 2')
  assert.equal(findMonster(g, 'cao').engaged, 1)

  // 954700: menor Força -> Agnes (2) < Roland (3)
  let g2 = makeGame({heroes: ['roland-banks', 'agnes-baker'], spots: ['Estação Ferroviária', 'Estação Ferroviária']})
  putMonster(g2, officialKey(954700), {id: 'enc', spot: 'Rua Arborizada 1'})
  g2.phase = 1
  g2 = play(g2, 'monsters')
  assert.equal(findMonster(g2, 'enc').engaged, 1)

  // 955100: patrulha até o instável e engaja maior Influência -> Charlie (4) > Roland (2)
  assert.ok(catalog.people['charlie-kane'].skills.Influência > catalog.people['roland-banks'].skills.Influência)
  let g3 = makeGame({heroes: ['roland-banks', 'charlie-kane'], spots: ['Gazeta de Arkham', 'Gazeta de Arkham']})
  setUnstable(g3, 'Gazeta de Arkham')
  putMonster(g3, officialKey(955100), {id: 'tun', spot: 'Estação Ferroviária'})
  g3.phase = 1
  g3 = play(g3, 'monsters')
  assert.equal(findMonster(g3, 'tun').spot, 'Gazeta de Arkham')
  assert.equal(findMonster(g3, 'tun').engaged, 1)
})

test('oficiais · 953600 Observador Sem Olhos (não bloqueia ações e move junto) e 954500 Ritualista do Oculto (Elusivo + perdição adjacente)', {skip: !installed}, () => {
  let g = makeGame({heroes: ['agnes-baker', 'roland-banks'], spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
  putMonster(g, officialKey(953600), {id: 'obs', spot: 'Estação Ferroviária', engaged: 0})
  g = play(g, 'guided', {name: 'Mover', spot: 'Rua Arborizada 1'})
  assert.equal(g.players[0].spot, 'Rua Arborizada 1')
  assert.equal(findMonster(g, 'obs').spot, 'Rua Arborizada 1')
  assert.equal(findMonster(g, 'obs').engaged, 0)

  let g2 = makeGame({spots: ['Estação Ferroviária', 'Cemitério']})
  putMonster(g2, officialKey(954500), {id: 'rit', spot: 'Estação Ferroviária'})
  g2.phase = 1
  g2 = play(g2, 'monsters')
  assert.equal(findMonster(g2, 'rit').engaged, null)
  assert.equal(g2.question?.type, 'pick')
  g2 = play(g2, 'answer', {nonce: g2.question.nonce, value: 'Rua Arborizada 1'})
  assert.equal(g2.question?.type, 'pick')
  assert.ok(!g2.question.options.some(([s]) => s.startsWith('Rua ')))
  g2 = play(g2, 'answer', {nonce: g2.question.nonce, value: 'Docas do Rio'})
  assert.equal(doomAt(g2, 'Docas do Rio'), 1)
})

test('oficiais · 954100 Serviçal do Abismo · falha ao evadir arrasta ao instável, desengaja e dispara ao_desengajar', {skip: !installed}, () => {
  let g = makeGame({heroes: ['agnes-baker', 'roland-banks'], spots: ['Estação Ferroviária', 'Estação Ferroviária']})
  setUnstable(g, 'Ilha Não Visitada')
  putMonster(g, officialKey(954100), {id: 'serv', spot: 'Estação Ferroviária', engaged: 0})
  putMonster(g, 'reserve-954600', {id: 'exec', spot: 'Estação Ferroviária', engaged: 0}) // Executor da Loja: ao_desengajar -> 1 horror
  const sanBefore = g.players[0].stats.Sanidade
  const cEv = preview(g, 0, {a: 'guided', name: 'Evadir'}).count
  g = playback(diceTape(Array(cEv).fill(1)), () => play(g, 'guided', {name: 'Evadir'}))
  g = play(g, 'resolve')
  assert.equal(g.players[0].spot, 'Rua Arborizada 1')
  assert.equal(findMonster(g, 'serv').spot, 'Rua Arborizada 1')
  assert.equal(findMonster(g, 'serv').engaged, 0)
  assert.equal(findMonster(g, 'exec').spot, 'Estação Ferroviária')
  assert.equal(findMonster(g, 'exec').engaged, 1, 'Monstro desengajado na Estação deve engajar Roland')
  assert.equal(g.players[0].stats.Sanidade, sanBefore - 1, 'Executor da Loja aplicou 1 horror ao desengajar')
})

// ============================================================================
// 2. MATRIZ COMPLETA DOS 8 PERFIS ENCOBERTO
// ============================================================================

test('encoberto · sigilo completo, bloqueio de flip/preview/exaustão e defeatOnReveal antes de ao_engajar nos 8 perfis', {skip: !installed}, () => {
  const concealed = Object.values(world.monstros).filter(m => m.palavras_chave.includes('encoberto')).sort((a, b) => a.tts - b.tts)
  assert.deepEqual(concealed.map(m => m.tts), [91500, 91600, 91700, 92100, 92200, 92300, 92400, 92500])

  for (const m of concealed) {
    let g = makeGame({spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
    putMonster(g, 'reserve-' + m.tts, {id: 'enc-' + m.tts, spot: 'Estação Ferroviária'})
    const pub0 = view(g, 0).table.find(c => c.id === 'enc-' + m.tts)
    const pub1 = view(g, 1).table.find(c => c.id === 'enc-' + m.tts)
    assert.equal(pub0.monster.concealed, true, `TTS ${m.tts} deve estar encoberto`)
    assert.equal(pub0.name, pub1.name)
    assert.notEqual(pub0.name, m.nome, `TTS ${m.tts} não pode vazar nome da frente`)
    assert.equal(pub0.monster.hp, undefined, `TTS ${m.tts} não pode vazar vida`)
    assert.match(image(g, 0, {id: 'enc-' + m.tts}), /Back\.png$/)
    assert.throws(() => play(g, 'card', {id: 'enc-' + m.tts, op: 'flip'}), /estado do monstro|face oculta/)
    assert.throws(() => preview(g, 0, {a: 'guided', name: 'Atacar', id: 'enc-' + m.tts}), /encoberta/)
    assert.throws(() => play(g, 'monsterState', {id: 'enc-' + m.tts, state: 'exhausted'}), /não pode ficar exausto/)
  }

  for (const tts of [91500, 91600]) {
    let g = makeGame({spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
    putMonster(g, 'reserve-' + tts, {id: 'm-' + tts, spot: 'Estação Ferroviária', damage: 5})
    assert.ok(findMonster(g, 'm-' + tts), 'Permanece no mapa enquanto encoberto')
    const after = play(g, 'guided', {name: 'Atacar', id: 'm-' + tts})
    assert.equal(findMonster(after, 'm-' + tts), undefined, `TTS ${tts} é derrotado na revelação`)
    assert.equal(after.question, undefined, `TTS ${tts} não dispara ao_engajar se derrotado ao revelar`)
    assert.equal(after.test, null)
  }
})

// ============================================================================
// 3. ESCOLHAS MÚLTIPLAS, EMPATES, ORDEM DO LÍDER, CADA INVESTIGADOR E DESENGAJAMENTO
// ============================================================================

test('cada_investigador e vizinhanca_dano · ordem a partir do líder, retomada privada e isolamento de rua', {skip: !installed}, () => {
  // 3 jogadores com líder = assento 1 e item atribuível em cada mão -> ordem de alocação privada: 1, 2, 0
  let g = makeGame({
    heroes: ['agnes-baker', 'roland-banks', 'wendy-adams'],
    spots: ['Estação Ferroviária', 'Gazeta de Arkham', 'Cemitério'],
    leader: 1,
  })
  // Dá um aliado com vida/sanidade a cada assento para pausar em decisão privada de alocação
  g.players[0].assets = ['Duque']
  g.players[1].assets = ['Duque']
  g.players[2].assets = ['Duque']
  putMonster(g, 'reserve-951200', {id: 'gelo', spot: 'Docas do Rio'}) // cada_investigador_dano (1)
  g.phase = 1
  g = play(g, 'monsters')
  assert.deepEqual([g.question?.type, g.question?.seat, g.question?.damage], ['harm', 1, 1])
  assert.deepEqual(view(g, 0).question, {seat: 1, type: 'waiting'})
  g = play(JSON.parse(JSON.stringify(g)), 'answer', {nonce: g.question.nonce, rows: []}, 1)
  assert.deepEqual([g.question?.type, g.question?.seat, g.question?.damage], ['harm', 2, 1])
  g = play(g, 'answer', {nonce: g.question.nonce, rows: []}, 2)
  assert.deepEqual([g.question?.type, g.question?.seat, g.question?.damage], ['harm', 0, 1])
  g = play(g, 'answer', {nonce: g.question.nonce, rows: []}, 0)
  assert.equal(g.question ?? null, null)

  // 92700 Ferino Escavador · vizinhanca_dano: em zona_norte atinge só zona_norte em ordem a partir do líder
  let gNb = makeGame({
    heroes: ['agnes-baker', 'roland-banks', 'wendy-adams'],
    spots: ['Gazeta de Arkham', 'Botica de Curiosidades', 'Cemitério'],
    leader: 1,
  })
  gNb.players.forEach(p => { p.assets = ['Duque'] })
  putMonster(gNb, 'reserve-92700', {id: 'ferino', spot: 'Estação Ferroviária'})
  gNb.phase = 1
  gNb = play(gNb, 'monsters')
  assert.deepEqual([gNb.question?.type, gNb.question?.seat, gNb.question?.damage], ['harm', 1, 2])
  gNb = play(gNb, 'answer', {nonce: gNb.question.nonce, rows: []}, 1)
  assert.deepEqual([gNb.question?.type, gNb.question?.seat, gNb.question?.damage], ['harm', 0, 2])
  gNb = play(gNb, 'answer', {nonce: gNb.question.nonce, rows: []}, 0)
  assert.equal(gNb.question ?? null, null)

  // Em rua, vizinhanca_dano não vaza para outras ruas
  let gSt = makeGame({
    heroes: ['agnes-baker', 'roland-banks'],
    spots: ['Rua Arborizada 1', 'Rua Arborizada 2'],
    leader: 0,
  })
  const hpBefore = gSt.players.map(p => p.stats.Vida)
  putMonster(gSt, 'reserve-92700', {id: 'ferino2', spot: 'Rua com Ponte 2'})
  gSt.phase = 1
  gSt = play(gSt, 'monsters')
  assert.deepEqual(gSt.players.map(p => p.stats.Vida), hpBefore, 'Em rua, vizinhanca_dano não atinge outras ruas')
})

test('mais_proximo · empates de 92000 Ameaça Corpulenta e 92800 Sentinela do Crepúsculo resolvidos pelo líder com retomada', {skip: !installed}, () => {
  for (const [tts, expectDelay] of [[92000, false], [92800, true]]) {
    let g = makeGame({
      heroes: ['agnes-baker', 'roland-banks', 'wendy-adams'],
      spots: ['Cemitério', 'Rua Arborizada 1', 'Rua Arborizada 2'],
      leader: 0,
    })
    const sanBefore2 = g.players[2].stats.Sanidade
    putMonster(g, 'reserve-' + tts, {id: 'm-' + tts, spot: 'Estação Ferroviária'})
    g.phase = 1
    g = play(g, 'monsters')
    assert.equal(g.question?.type, 'pick')
    assert.equal(g.question?.seat, 0)
    assert.deepEqual(g.question.options.map(o => o[0]).sort((a, b) => a - b), [1, 2])
    const loaded = JSON.parse(JSON.stringify(g))
    assert.throws(() => play(loaded, 'answer', {nonce: loaded.question.nonce, value: 1}, 1), /Aguarde a decisão/)
    assert.throws(() => play(loaded, 'answer', {nonce: loaded.question.nonce, value: 0}, 0), /opção disponível/)
    const done = play(loaded, 'answer', {nonce: loaded.question.nonce, value: 2}, 0)
    if (expectDelay) {
      assert.equal(done.players[2].stats.Atraso, 1)
      assert.equal(done.players[1].stats.Atraso, 0)
    } else {
      assert.equal(done.players[2].stats.Sanidade, sanBefore2 - 1)
      assert.equal(done.players[1].stats.Sanidade, g.players[1].stats.Sanidade)
    }
  }
})

test('92200 Espectro da Confusão e 951500 Carniceiro Mergulhante · monstros deixados para trás reengajam outro investigador na origem', {skip: !installed}, () => {
  // 92200 expulsa assento 0 para o espaço instável; assento 1 na Estação engaja 92200 deixado para trás
  let g = makeGame({spots: ['Estação Ferroviária', 'Estação Ferroviária']})
  setUnstable(g, 'Cemitério')
  putMonster(g, 'reserve-92200', {id: 'esp', spot: 'Estação Ferroviária', engaged: 0})
  g.phase = 1
  g = play(g, 'monsters')
  assert.equal(g.players[0].spot, 'Cemitério')
  assert.equal(g.players[0].stats.Atraso, 1)
  assert.equal(findMonster(g, 'esp').spot, 'Estação Ferroviária')
  assert.equal(findMonster(g, 'esp').engaged, 1, 'Espectro deixado na Estação deve engajar o outro investigador')

  // 951500 arrasta assento 0 para maior perdição; outro monstro deixado para trás engaja assento 1
  let g2 = makeGame({spots: ['Estação Ferroviária', 'Estação Ferroviária']})
  g2 = play(g2, 'token', {type: 'Perdição', spot: 'Cemitério'})
  putMonster(g2, 'reserve-951500', {id: 'carn', spot: 'Estação Ferroviária', engaged: 0})
  putMonster(g2, officialKey(954700), {id: 'extra', spot: 'Estação Ferroviária', engaged: 0})
  g2.phase = 1
  g2 = play(g2, 'monsters')
  assert.equal(g2.players[0].spot, 'Cemitério')
  assert.equal(findMonster(g2, 'carn').spot, 'Cemitério')
  assert.equal(findMonster(g2, 'carn').engaged, 0)
  assert.equal(findMonster(g2, 'extra').spot, 'Estação Ferroviária')
  assert.equal(findMonster(g2, 'extra').engaged, 1, 'Monstro deixado na origem deve engajar o assento 1')
})

// ============================================================================
// 4. ALOCAÇÃO DE PERDAS (24200) E MODIFICADORES PASSIVOS (954200) COMBINADOS
// ============================================================================

test('24200 Fungo Ávido · Colete à Prova de Balas, Amuleto da Mamãe e item sem vida sem poluir p.gear', {skip: !installed}, () => {
  let g = makeGame({spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
  const coatId = seedCard(g, 0, 'itens', 'Colete à Prova de Balas')
  g.players[0].assets = ['Amuleto da Mamãe', 'Chave Inglesa'] // Amuleto evita 1 perda; Chave tem hp=0
  putMonster(g, 'reserve-24200', {id: 'fungo', spot: 'Estação Ferroviária', engaged: 0})
  g.phase = 1
  g = play(g, 'monsters')
  assert.deepEqual([g.question?.type, g.question?.damage, g.question?.horror], ['harm', 1, 1])

  // Recusar alocar no Colete enquanto ele tem capacidade falha
  assert.throws(() => play(g, 'answer', {nonce: g.question.nonce, rows: []}), /Fungo Ávido/)

  // Evitar 1 dano com Amuleto da Mamãe zera o dano restante e permite não ferir o Colete
  const withAmulet = play(JSON.parse(JSON.stringify(g)), 'answer', {nonce: g.question.nonce, avoid: 'damage', rows: []})
  assert.equal(withAmulet.players[0].stats.Vida, g.players[0].stats.Vida)
  assert.equal(withAmulet.players[0].gear['Chave Inglesa'], undefined, 'Item sem vida não deve poluir p.gear')

  // Alocar o dano no Colete funciona e não polui p.gear de item sem vida
  const withCoat = play(g, 'answer', {nonce: g.question.nonce, rows: [{id: coatId, damage: 1, horror: 0}]})
  assert.equal(withCoat.table.find(c => c.id === coatId).damage, 1)
  assert.equal(withCoat.players[0].gear['Chave Inglesa'], undefined)
})

test('954200 Noitibó · combina penalidade_dados com arma (+2), piso mínimo de 1 dado e preserva teste Livre', {skip: !installed}, () => {
  let g = makeGame({heroes: ['roland-banks', 'agnes-baker'], spots: ['Estação Ferroviária', 'Gazeta de Arkham']})
  g.players[0].assets = ['Faca de Chefe de Cozinha'] // +2 Força ao atacar
  putMonster(g, 'reserve-954200', {id: 'noit', spot: 'Estação Ferroviária', exhausted: true})
  const planWithout = preview(g, 0, {a: 'guided', name: 'Atacar', id: 'noit'})

  findMonster(g, 'noit').exhausted = false
  findMonster(g, 'noit').engaged = 0
  findMonster(g, 'noit').side = 'front'
  const planWith = preview(g, 0, {a: 'guided', name: 'Atacar', id: 'noit'})
  assert.equal(planWith.count, planWithout.count - 1, 'Noitibó reduz exatamente 1 dado mesmo com arma +2')
  assert.ok(planWith.names.some(n => n.includes('Noitibó')))

  // Piso mínimo de 1 dado mesmo com penalidade alta
  const planLow = preview(g, 0, {a: 'roll', skill: 'Conhecimento', mod: -5})
  assert.equal(planLow.count, 1)

  // Teste Livre não sofre penalidade
  const gFree = play(g, 'roll', {skill: 'Livre', mod: 3})
  assert.equal(gFree.roll.dice.length, 3)
})

// ============================================================================
// 5. AUDITORIA FORMAL DOS 37 PERFIS SEM HABILIDADES ESTRUTURADAS
// ============================================================================

test('auditoria · os 37 perfis de reserva sem habilidades estruturadas não possuem texto mecânico não modelado', {skip: !installed}, () => {
  const bib = JSON.parse(readFileSync(resourcePath('private/biblioteca/biblioteca.json'), 'utf8')).cards
  const official = new Set(Object.values(gameData.cards).map(c => c.tts))

  const withoutHabs = Object.values(world.monstros)
    .filter(m => !official.has(m.tts) && !m.habilidades?.length)
    .sort((a, b) => a.tts - b.tts)

  assert.equal(withoutHabs.length, 37)

  const keywordPattern = /\b(elite\s*\d+|enorme|elusivo|alimentar-se|retaliar|retaliador|encoberto|perseguidor|implacável|incansável|observador)\b/gi
  for (const m of withoutHabs) {
    const info = bib[m.tts]?.monster || {}
    const frontAb = (info.front_abilities || '').trim()
    const backAb = (info.back_abilities || '').trim()
    assert.equal(frontAb, '', `TTS ${m.tts} (${m.nome}) tem front_abilities inesperado: ${frontAb}`)
    if (backAb) {
      const noParens = backAb.replace(/\([^)]*\)/g, '').trim()
      const leftover = noParens.replace(keywordPattern, '').replace(/[.\s,;—-]+/g, '')
      assert.equal(leftover, '', `TTS ${m.tts} (${m.nome}) tem texto residual não modelado no verso: ${backAb}`)
    }
  }
})
