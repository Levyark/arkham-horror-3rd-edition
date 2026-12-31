import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { lobby, join, apply, view, catalog } from '../server/engine.js'
import { store } from '../server/store.js'
import { openScars, healedScars } from '../server/scenario.js'
import { EPIC_TTS } from '../server/scenarios-data.js'

const startGame = (scenario, n = 2) => {
  let g = lobby('SCEN1', scenario)
  for (let i = 0; i < n; i++) join(g, 'P' + i)
  return apply(g, 0, { a: 'start' })
}

test('Invariantes data-driven dos 4 cenários base e persistência SQLite isolada', () => {
  const expected = {
    approach_of_azathoth: { tiles: 12, initial: 'Estação Ferroviária', codex: ['2', '3'], eventos: 20, anom: 12, monsters: 12, scars: 0 },
    feast_for_umordhoth: { tiles: 11, initial: 'Armazém', codex: ['1', '10', '11'], eventos: 20, anom: 0, monsters: 13, scars: 0 },
    veil_of_twilight: { tiles: 10, initial: 'Pensão da Ma', codex: ['2', '20', '21'], eventos: 20, anom: 12, monsters: 10, scars: 1 },
    echoes_of_the_deep: { tiles: 11, initial: 'Observatório', codex: ['2', '29', '30'], eventos: 20, anom: 12, monsters: 14, scars: 0 },
  }
  const dbPath = mkdtempSync(tmpdir() + '/arkham-scen-') + '/cenarios.sqlite'
  const db = store(dbPath)
  const sessions = []
  for (const [id, exp] of Object.entries(expected)) {
    const sc = catalog.scenarios[id]
    assert.ok(sc, `Cenário ausente no catálogo: ${id}`)
    assert.equal(sc.map.tiles.length, exp.tiles, id + ' tiles')
    assert.equal(sc.initial, exp.initial, id + ' initial')
    const { room, token } = db.enter({ a: 'create', name: 'Host', scenario: id })
    const code = room.game.code
    const started = apply(room.game, 0, { a: 'start' })
    db.save(room, started)
    const v = view(started, 0)
    assert.equal(v.scenario, id)
    assert.equal(v.players[0].spot, exp.initial)
    assert.deepEqual(v.table.filter(c => c.zone === 'Códice').map(c => c.name).sort((a, b) => Number(a) - Number(b)), exp.codex)
    assert.equal(v.counts.eventos, exp.eventos, id + ' eventos')
    assert.equal(v.counts.anomalias, exp.anom, id + ' anomalias')
    assert.equal(v.counts.monstros, exp.monsters, id + ' monstros')
    assert.equal(v.remaining, 14, id + ' mito')
    assert.equal(v.tokens.filter(t => t.scar).length, exp.scars, id + ' cicatrizes')
    assert.equal(v.tokens.filter(t => t.type === 'Pista').length, 3, id + ' pistas')
    const startDoom = v.tokens.filter(t => t.type === 'Perdição').length
    assert.ok(startDoom >= 6 && startDoom <= 7, id + ' perdições (5 iniciais + 1 evento de 1 ou 2)')
    sessions.push({ code, token, id })
  }
  db.close()
  const reopened = store(dbPath)
  for (const { code, token, id } of sessions) {
    const restored = reopened.enter({ a: 'resume', code, token })
    assert.equal(restored.room.game.scenario, id)
    assert.equal(restored.room.game.status, 'game')
  }
  reopened.close()
})

test('Troca de cenário no lobby funciona apenas para o anfitrião', () => {
  let g = lobby('LOBBY1')
  join(g, 'Host')
  join(g, 'Guest')
  assert.throws(() => apply(g, 1, { a: 'scenario', scenario: 'veil_of_twilight' }))
  g = apply(g, 0, { a: 'scenario', scenario: 'veil_of_twilight' })
  assert.equal(g.scenario, 'veil_of_twilight')
  g = apply(g, 0, { a: 'start' })
  assert.equal(g.players[0].spot, 'Pensão da Ma')
})

test('Banquete para Umôrdhoth · Surto (#1), Acerto, #10, #11, vida dinâmica e vitória/derrota', () => {
  let g = startGame('feast_for_umordhoth', 2)
  // Regra #1 Surto: 4 perdições em Armazém -> remove 3, +1 nos outros 2 espaços da Ribeira e +1 no cenário
  g.tokens = g.tokens.filter(t => t.type !== 'Perdição')
  g.track.Perdição = 0
  for (let k = 0; k < 4; k++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Armazém' })
  assert.equal(g.track.Perdição, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Armazém').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Caverna Negra').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Cemitério').length, 1)
  assert.equal(g.tokens.filter(t => t.type === 'Anomalia').length, 0)

  // Carta 10 exige 3 pistas -> entrega Lita Chantler ao líder, Caçador Mascarado engajado, 5 marcadores ocultos e carta 12
  g.track.Pistas = 3
  g = apply(g, 0, { a: 'chapter', step: 'banquet10' })
  assert.equal(g.track.Pistas, 0)
  assert.ok(g.table.some(c => c.zone === 'Mão' && c.owner === 0 && c.key.includes('9478de')))
  assert.ok(g.table.some(c => c.zone === 'Mapa' && c.key.includes('953100')))
  assert.equal(g.tokens.filter(t => t.banquetNb).length, 5)
  assert.ok(g.table.some(c => c.zone === 'Códice' && c.key.includes('153') || view(g, 0).table.some(x => x.zone === 'Códice' && x.name === '12')))

  // Carta 11 desperta Umôrdhoth (#19) no Morro do Carrasco com vida = 8 + 4*2 - 2*markers
  g.track.Perdição = 8
  g.scenarioMarkers = 2
  g = apply(g, 0, { a: 'chapter', step: 'banquet11' })
  const v = view(g, 0)
  const umordhoth = v.table.find(c => c.zone === 'Mapa' && c.name === '19')
  assert.ok(umordhoth)
  assert.equal(umordhoth.spot, 'Morro do Carrasco')
  assert.equal(umordhoth.monster.hp, 8 + 4 * 2 - 2 * 2) // 12
  assert.ok(v.table.some(c => c.zone === 'Códice' && c.name === '18'))

  // Derrota por perdição >= 15
  let gLoss = structuredClone(g)
  gLoss.track.Perdição = 14
  gLoss = apply(gLoss, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(gLoss.status, 'Derrota')
  assert.match(gLoss.ending, /carta 18/)

  // Vitória derrotando Umôrdhoth com dano extra via pistas do cenário
  g.players[0].spot = 'Morro do Carrasco'
  g.table.find(c => c.id === umordhoth.id).damage = 10
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: umordhoth.id })
  g.roll.dice = [1]; g.roll.hits = 0
  g = apply(g, 0, { a: 'resolve', scenarioClues: 2 })
  assert.equal(g.track.Pistas, 0)
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 12/)
})

test('Banquete para Umôrdhoth · carta #13–#17 faz aparecer Adorador e remove marcador', () => {
  let g = startGame('feast_for_umordhoth', 1)
  g.track.Pistas = 3
  g = apply(g, 0, { a: 'chapter', step: 'banquet10' })
  // Encontrar carta #14 (Billy Cooper, zona_leste)
  const c14Key = g.piles.zona_leste.find(k => k.includes('980200') || g.table.some(() => false))
  assert.ok(g.piles.zona_leste.some(k => view({ ...g, table: [{ id: 'tmp', key: k, zone: 'Mão', owner: 0, side: 'front' }] }, 0).table[0].name === '14'))
  const idx = g.piles.zona_leste.findIndex(k => view({ ...g, table: [{ id: 'tmp', key: k, zone: 'Mão', owner: 0, side: 'front' }] }, 0).table[0].name === '14')
  const key = g.piles.zona_leste.splice(idx, 1)[0]
  g.table.push({ id: 'ev14', key, zone: 'Mão', owner: 0, side: 'front', angle: 0, damage: 0, encounter: 'Bar do Hibb' })
  g = apply(g, 0, { a: 'card', id: 'ev14', op: 'discard' })
  assert.ok(!g.tokens.some(t => t.banquetNb === 'zona_leste'))
  assert.ok(g.table.some(c => c.zone === 'Mapa' && c.spot === 'Delegacia de Polícia' && c.key.includes('953800')))
  assert.ok(g.piles.arquivo.includes(key))
})

test('Véu do Crepúsculo · cicatrizes, anomalia, ramo Loja (#20→#24/#25→#26) e ramo contra Loja (#22→#23)', () => {
  // Ramo A: contra a Loja (#20 sem joiners -> #22 -> cura -> #23 -> 3 curas vitória)
  let g = startGame('veil_of_twilight', 2)
  assert.equal(openScars(g).length, 1)
  assert.equal(openScars(g)[0].spot, 'Caverna Negra')
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'chapter', step: 'veil20', joiners: [] })
  assert.equal(g.scenarioState.lodgeAllied, false)
  assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '22'))
  assert.equal(g.bag.length, 16) // 14 + monstro + explosão

  // Curar cicatriz em Caverna Negra
  g.players[0].spot = 'Caverna Negra'
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'chapter', step: 'veilHeal' })
  assert.equal(healedScars(g).length, 1)
  assert.equal(openScars(g).length, 0)

  // #22 Eureka! -> +2 cicatrizes e #23
  g = apply(g, 0, { a: 'chapter', step: 'veil22Eureka', spots: ['Gazeta de Arkham', 'Pensão da Ma'] })
  assert.equal(openScars(g).length, 2)
  assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '23'))

  // Curar mais 2 cicatrizes -> Vitória #23
  g.phase = 0; g.players[0].used = []; g.track.Pistas = 4; g.players[0].spot = 'Gazeta de Arkham'
  g = apply(g, 0, { a: 'chapter', step: 'veilHeal' })
  g.players[0].used = []; g.players[0].spot = 'Pensão da Ma'
  g = apply(g, 0, { a: 'chapter', step: 'veilHeal' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 23/)

  // Ramo B: aliança com a Loja (#20 com joiner -> Pacto + #24/#25 -> traição -> #27/#28 -> vitória/derrota)
  let g2 = startGame('veil_of_twilight', 2)
  g2.track.Perdição = 2
  g2 = apply(g2, 0, { a: 'chapter', step: 'veil20', joiners: [0] })
  assert.equal(g2.scenarioState.lodgeAllied, true)
  assert.ok(view(g2, 0).table.some(c => c.zone === 'Códice' && c.name === '24'))
  assert.ok(view(g2, 0).table.some(c => c.zone === 'Códice' && c.name === '25'))
  assert.ok(view(g2, 0).table.some(c => c.zone === 'Mão' && c.deck === 'pactos'))
  // Curar e trair -> spawna #28 na Sociedade Histórica
  g2.players[0].spot = 'Caverna Negra'; g2.track.Pistas = 2
  g2 = apply(g2, 0, { a: 'chapter', step: 'veilHeal' })
  g2 = apply(g2, 0, { a: 'chapter', step: 'veil24Choice', choice: 'betray' })
  const serv = view(g2, 0).table.find(c => c.zone === 'Mapa' && c.name === '28')
  assert.ok(serv)
  assert.equal(serv.spot, 'Sociedade Histórica')
  assert.equal(serv.monster.hp, 2 + 2 * 2 + 3 * 0) // 6 (0 cicatrizes abertas)
  // Derrota em #27 com perdição >= 13
  let g2Loss = structuredClone(g2)
  g2Loss.track.Perdição = 12
  g2Loss = apply(g2Loss, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(g2Loss.status, 'Derrota')
  assert.match(g2Loss.ending, /carta 27/)

  // Verifica desengajar de #28 coloca perdição no espaço
  g2.table.find(c => c.id === serv.id).engaged = 0
  g2.players[0].spot = 'Sociedade Histórica'
  const doomBefore = g2.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Sociedade Histórica').length
  g2.players[0].used = []
  g2 = apply(g2, 0, { a: 'guided', name: 'Evadir' })
  g2.roll.dice = [6]; g2.roll.hits = 1
  g2 = apply(g2, 0, { a: 'resolve' })
  assert.equal(g2.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Sociedade Histórica').length, doomBefore + 1)
  void EPIC_TTS
})

test('Ecos das Profundezas · #29→#31→#32–#35→#36 e #30→#39→#37→#40 Cthulhu', () => {
  let g = startGame('echoes_of_the_deep', 2)
  g.track.Pistas = 3
  g = apply(g, 0, { a: 'chapter', step: 'echoes29' })
  assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '31'))
  assert.equal(g.scenarioState.setAsideLinks.length, 4)

  // Anexar vínculo no Observatório
  g.track.Pistas = 2
  g.players[0].spot = 'Observatório'
  g = apply(g, 0, { a: 'chapter', step: 'echoes31Attach' })
  assert.equal(g.track.Pistas, 0)
  assert.equal(g.scenarioState.attachedLinks.length, 1)
  const linkNum = g.scenarioState.attachedLinks[0]
  const nbMap = { 32: 'ribeira', 33: 'centro', 34: 'zona_norte', 35: 'universidade_do_miskatonic' }
  const spotMap = { ribeira: 'Armazém', centro: 'La Bella Luna', zona_norte: 'Estação Ferroviária', universidade_do_miskatonic: 'Observatório' }
  // Simular corte dos 3 primeiros vínculos e testar o 4º após resolver encontro na vizinhança para abrir #36
  g.scenarioMarkers = 3
  g.players[0].used = []
  g.players[0].spot = spotMap[nbMap[linkNum]]
  assert.throws(() => apply(g, 0, { a: 'chapter', step: 'echoesLinkTest', number: linkNum }), /encontro/)
  g.phase = 2
  g.table.push({ id: 'enc-ec1', key: g.piles[nbMap[linkNum]][0], owner: 0, zone: 'Mão', side: 'front', encounter: g.players[0].spot })
  g = apply(g, 0, { a: 'card', id: 'enc-ec1', op: 'discard', abandon: true })
  assert.equal(view(g, 0).scenarioState.echoesLink, linkNum)
  g = apply(g, 0, { a: 'chapter', step: 'echoesLinkTest', number: linkNum })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.scenarioMarkers, 4)
  assert.ok(!g.players[0].used.includes('Carta ' + linkNum))
  assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '36'))
  g.phase = 0

  // #30 -> #39 Serviçal de R'lyeh na Ilha Não Visitada
  g.track.Perdição = 4
  g = apply(g, 0, { a: 'chapter', step: 'echoes30' })
  const serv = view(g, 0).table.find(c => c.zone === 'Mapa' && c.name === '39')
  assert.ok(serv)
  assert.equal(serv.spot, 'Ilha Não Visitada')
  assert.equal(serv.monster.hp, 4 + 2 * 2) // 8

  // #37 -> arquiva #36, spawna #40 Cthulhu nas Docas do Rio com vida = 8 + 4*2 - 3*4 = 4
  g.track.Perdição = 9
  g = apply(g, 0, { a: 'chapter', step: 'echoes37' })
  assert.ok(!view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '36'))
  const cthulhu = view(g, 0).table.find(c => c.zone === 'Mapa' && c.name === '40')
  assert.ok(cthulhu)
  assert.equal(cthulhu.spot, 'Docas do Rio')
  assert.equal(cthulhu.monster.hp, 8 + 4 * 2 - 3 * 4) // 4

  // Derrota em #38 com perdição >= 13
  let gLoss = structuredClone(g)
  gLoss.track.Perdição = 12
  gLoss = apply(gLoss, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
  assert.equal(gLoss.status, 'Derrota')
  assert.match(gLoss.ending, /carta 38/)

  // Vitória derrotando Cthulhu
  g.players[0].spot = 'Docas do Rio'; g.players[0].used = []; g.phase = 0
  g.table.find(c => c.id === cthulhu.id).damage = 3
  g = apply(g, 0, { a: 'guided', name: 'Atacar', id: cthulhu.id })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 38/)
})

test('Acerto de Contas dos 3 novos cenários base (Banquete, Véu e Ecos)', () => {
  // Banquete: sempre +1 perdição na ficha do cenário ao resolver Acerto (ficha 5)
  let gb = startGame('feast_for_umordhoth', 1)
  gb.phase = 3; gb.bag = [5]; gb.drawn = []; gb.players[0].myth = 0
  const doomB0 = gb.track.Perdição
  gb = apply(gb, 0, { a: 'myth' })
  assert.equal(gb.track.Perdição, doomB0 + 1)

  // Véu: +1 perdição por cicatriz aberta; 0 em cicatriz curada
  let gv = startGame('veil_of_twilight', 1)
  gv.tokens = gv.tokens.filter(t => t.type !== 'Perdição')
  gv.tokens.push({ id: 'scar-curada', type: 'Oculto', scar: true, healed: true, spot: 'Pensão da Ma', angle: 0 })
  gv.phase = 3; gv.bag = [5]; gv.drawn = []; gv.players[0].myth = 0
  gv = apply(gv, 0, { a: 'myth' })
  assert.equal(gv.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Caverna Negra').length, 1)
  assert.equal(gv.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Pensão da Ma').length, 0)

  // Ecos: horror igual à quantidade de perdição no espaço do investigador
  let ge = startGame('echoes_of_the_deep', 1)
  ge.tokens = ge.tokens.filter(t => t.type !== 'Perdição')
  ge.tokens.push({ id: 'd1', type: 'Perdição', spot: 'Observatório', angle: 0 })
  ge.tokens.push({ id: 'd2', type: 'Perdição', spot: 'Observatório', angle: 0 })
  const san0 = ge.players[0].stats.Sanidade
  ge.phase = 3; ge.bag = [5]; ge.drawn = []; ge.players[0].myth = 0
  ge = apply(ge, 0, { a: 'myth' })
  assert.equal(ge.players[0].stats.Sanidade, san0 - 2)
})

test('Véu #21 · anomalia em bairro livre cria cicatriz automática no espaço de maior perdição', () => {
  let g = startGame('veil_of_twilight', 1)
  g.tokens = g.tokens.filter(t => t.type !== 'Perdição' && t.type !== 'Anomalia')
  for (let k = 0; k < 3; k++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Gazeta de Arkham' })
  assert.ok(g.tokens.some(t => t.type === 'Anomalia' && t.spot === 'zona_norte'))
  assert.ok(openScars(g).some(t => t.spot === 'Gazeta de Arkham'))
})

test('Véu #25 (Sondando o Vazio · sucesso e falha) e #27 (interrupção Carl Sanford)', () => {
  let g = startGame('veil_of_twilight', 1)
  g.track.Pistas = 2
  g = apply(g, 0, { a: 'chapter', step: 'veil20', joiners: [0] })
  // Colocar anomalia na Zona Sul e em Zona Norte
  g.tokens.push({ id: 'anom-sul', type: 'Anomalia', spot: 'zona_sul', angle: 0 })
  g.tokens.push({ id: 'anom-norte', type: 'Anomalia', spot: 'zona_norte', angle: 0 })

  // Sucesso em #25 oferece pickMove em vizinhanças com anomalia
  let gOk = structuredClone(g)
  gOk = apply(gOk, 0, { a: 'chapter', step: 'veilProbe' })
  gOk.roll.dice = [6]; gOk.roll.hits = 1
  gOk = apply(gOk, 0, { a: 'resolve' })
  assert.ok(gOk.question?.destinations?.includes('Gazeta de Arkham'))
  assert.ok(gOk.question?.destinations?.includes('Pensão da Ma'))

  // Falha em #25 move para espaço instável + 1 horror
  let gFail = structuredClone(g)
  const san0 = gFail.players[0].stats.Sanidade
  gFail = apply(gFail, 0, { a: 'chapter', step: 'veilProbe' })
  gFail.roll.dice = [1]; gFail.roll.hits = 0
  gFail = apply(gFail, 0, { a: 'resolve' })
  assert.equal(gFail.players[0].stats.Sanidade, san0 - 1)
  assert.ok(view(gFail, 0).unstable.includes(gFail.players[0].spot))

  // #27 Carl Sanford interrompe encontro, move #28, engaja e aplica 2 dano / 2 horror
  let gSan = structuredClone(g)
  gSan.players[0].spot = 'Caverna Negra'; gSan.track.Pistas = 2
  gSan = apply(gSan, 0, { a: 'chapter', step: 'veilHeal' })
  gSan = apply(gSan, 0, { a: 'chapter', step: 'veil24Choice', choice: 'betray' })
  const sanfordKey = 'scen-veil_of_twilight-ev-40316'
  gSan.players[0].spot = 'A Vedra Botica de Magia'
  gSan.players[0].used = []
  gSan.phase = 2
  gSan.table.push({ id: 'ev-sanford', key: sanfordKey, zone: 'Mão', owner: 0, side: 'front', angle: 0, damage: 0, encounter: 'A Vedra Botica de Magia' })
  const hp0 = gSan.players[0].stats.Vida, m0 = gSan.players[0].stats.Sanidade
  gSan = apply(gSan, 0, { a: 'story', id: 'ev-sanford' })
  const serv = gSan.table.find(c => c.zone === 'Mapa' && view(gSan, 0).table.find(x => x.id === c.id)?.name === '28')
  assert.equal(serv.spot, 'A Vedra Botica de Magia')
  assert.equal(serv.engaged, 0)
  assert.equal(gSan.players[0].stats.Vida, hp0 - 2)
  assert.equal(gSan.players[0].stats.Sanidade, m0 - 2)
  assert.ok(!gSan.table.some(c => c.id === 'ev-sanford'))
})

test('Ecos #36 · vitória nas Docas do Rio com gasto de espólios extras', () => {
  let g = startGame('echoes_of_the_deep', 1)
  g.track.Pistas = 3
  g = apply(g, 0, { a: 'chapter', step: 'echoes29' })
  g.track.Pistas = 2
  g.players[0].spot = 'Observatório'
  g = apply(g, 0, { a: 'chapter', step: 'echoes31Attach' })
  const linkNum = g.scenarioState.attachedLinks[0]
  const spotMap = { 32: 'Armazém', 33: 'La Bella Luna', 34: 'Estação Ferroviária', 35: 'Observatório' }
  g.scenarioMarkers = 3
  g.players[0].used = []
  g.players[0].spot = spotMap[linkNum]
  const nbOfLink = { 32: 'ribeira', 33: 'centro', 34: 'zona_norte', 35: 'universidade_do_miskatonic' }[linkNum]
  g.phase = 2
  g.table.push({ id: 'enc-ec2', key: g.piles[nbOfLink][0], owner: 0, zone: 'Mão', side: 'front', encounter: g.players[0].spot })
  g = apply(g, 0, { a: 'card', id: 'enc-ec2', op: 'discard', abandon: true })
  g = apply(g, 0, { a: 'chapter', step: 'echoesLinkTest', number: linkNum })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '36'))

  // Fechar portal nas Docas do Rio gastando 2 espólios extras (+2 dados)
  g.phase = 0
  g.players[0].spot = 'Docas do Rio'
  g.players[0].used = []
  g.players[0].stats.Espólios = 2
  g = apply(g, 0, { a: 'chapter', step: 'echoes36Close', loot: 2 })
  assert.equal(g.players[0].stats.Espólios, 0)
  assert.equal(g.roll.mod, 0) // -2 base + 2 espólios
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.status, 'Vitória')
  assert.match(g.ending, /carta 36/)
})
