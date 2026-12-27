import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, lobby, join, apply, view, image } from '../server/engine.js'
import { scripts, world, scenarioPools } from '../server/library.js'
import { compileSection, expansionSection, expansionNews } from '../server/programs.js'

const enc = JSON.parse(readFileSync(new URL('../private/biblioteca/encontros.json', import.meta.url), 'utf8'))

function startGame(scenario = 'approach_of_azathoth', count = 2, expanded = true) {
  let g = lobby('TEST', scenario)
  const pool = Object.keys(catalog.people).filter(h => !['bob-jenkins', 'nathaniel-cho'].includes(h))
  for (let i = 0; i < count; i++) join(g, 'P' + (i + 1))
  g.players.forEach((p, i) => { p.hero = pool[i] })
  g = apply(g, 0, { a: 'start', expanded })
  // Desengajar monstros iniciais para testes de encontros limpos
  for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  return drain(g)
}

function forceStory(g, deck, tts, spot, { encounterDoom, encounterTerror, terrorNb, owner = 0, extra = {} } = {}) {
  g = structuredClone(g)
  g.phase = 2; g.turn = owner; g.story = null; g.test = null; g.question = null
  g.players[owner].spot = spot
  g.players[owner].encounter = false
  g.players[owner].terrorDone = false
  const key = Object.keys(g.piles).flatMap(d => g.piles[d]).find(k => k.includes(String(tts)))
    || Object.keys(g.discards || {}).flatMap(d => g.discards[d]).find(k => k.includes(String(tts)))
    || ('tts-' + tts)
  // Remover do deck ou descarte se presente para evitar duplicatas
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].indexOf(key)
    if (idx >= 0) g.piles[d].splice(idx, 1)
  }
  for (const d of Object.keys(g.discards || {})) {
    const idx = g.discards[d].indexOf(key)
    if (idx >= 0) g.discards[d].splice(idx, 1)
  }
  const id = 'enc-' + tts + '-' + Math.random().toString(36).slice(2, 7)
  const cardObj = {
    id, key, zone: 'Mão', owner, side: 'front', encounter: spot,
    ...(encounterDoom != null ? { encounterDoom } : {}),
    ...(encounterTerror != null ? { encounterTerror } : {}),
    ...(terrorNb ? { terrorNb } : {}),
    ...extra,
  }
  g.table.push(cardObj)
  return apply(g, owner, { a: 'story', id, expected: g.revision })
}

function drain(g, pick = () => null) {
  let guard = 0
  while (g.question && guard++ < 30) {
    const q = g.question
    const chosen = pick(q)
    if (q.type === 'harm') {
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, rows: [] })
    } else {
      const val = chosen ?? q.options?.[0]?.[0]
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, value: val })
    }
  }
  return g
}

test('696/696 cartas (2.088 seções) e 12 manchetes de expansão compilam sem erros', () => {
  let cardsOk = 0, secsOk = 0, escolhaOk = 0
  for (const [ttsStr, c] of Object.entries(enc.cartas)) {
    const tts = Number(ttsStr)
    for (const s of c.secoes) {
      const steps = compileSection(tts, s, c.secoes)
      assert.ok(Array.isArray(steps), `${tts}|${s.rotulo} deve retornar array`)
      secsOk++
    }
    if (c.modo === 'escolha') {
      const res = expansionSection(tts, c.secoes[0].rotulo, 0)
      assert.ok(Array.isArray(res) && res.length > 0, `escolha ${tts} falhou`)
      escolhaOk++
    }
    cardsOk++
  }
  assert.equal(cardsOk, 696)
  assert.equal(secsOk, 2088)
  assert.equal(escolhaOk, 36)
  const newsCount = Object.values(world.manchetes).filter(t => t.tts < 100000 && expansionNews(t.tts)).length
  assert.equal(newsCount, 12)
})

test('Auditoria exaustiva: todo op emitido pelas 696 cartas (2.088 seções) e 12 manchetes existe em server/encounters.js', () => {
  const encSrc = readFileSync(new URL('../server/encounters.js', import.meta.url), 'utf8')
  const handled = new Set([...encSrc.matchAll(/(?:case\s+|op\s*===\s*)'([^']+)'/g)].map(m => m[1]))
  for (const m of encSrc.matchAll(/\[([^\]]+)\]\.includes\([se]\.op\)/g)) {
    for (const q of m[1].matchAll(/'([^']+)'/g)) handled.add(q[1])
  }
  const bad = []
  function walk(steps, meta) {
    for (const s of (steps || [])) {
      if (!s || typeof s.op !== 'string' || !s.op || !handled.has(s.op)) {
        bad.push({ ...meta, step: s })
        continue
      }
      if (s.steps) walk(s.steps, meta)
      if (s.pass) walk(s.pass, meta)
      if (s.fail) walk(s.fail, meta)
      if (s.then) walk(s.then, meta)
      if (s.else) walk(s.else, meta)
      if (s.after) walk(s.after, meta)
      if (s.afterPurchase) walk(s.afterPurchase, meta)
      if (s.options) for (const o of s.options) walk(o.steps, meta)
      if (s.tiers) for (const t of s.tiers) walk(Array.isArray(t) ? t : t.steps, meta)
      if (s.routes) for (const r of s.routes) walk(r[2], meta)
    }
  }
  for (const [ttsStr, c] of Object.entries(enc.cartas)) {
    const tts = Number(ttsStr)
    for (const sec of c.secoes) {
      walk(compileSection(tts, sec, c.secoes), { tts, rotulo: sec.rotulo })
    }
  }
  for (const h of Object.values(world.manchetes)) {
    if (h.tts < 100000) {
      const steps = expansionNews(h.tts)
      if (steps) walk(steps, { news: h.tts })
    }
  }
  assert.deepEqual(bad, [], `Encontrados ops indefinidos ou não tratados: ${JSON.stringify(bad)}`)
})

test('Zero execução duplicada em seções nenhuma (65900, 66200, 30800, 32500)', () => {
  assert.deepEqual(expansionSection(65900, '', 1), [{ op: 'harm', damage: 2, horror: 0, direct: false }, { op: 'cleanse', n: 1 }])
  assert.deepEqual(expansionSection(66200, '', 2), [{ op: 'harm', damage: 0, horror: 2, direct: false }, { op: 'cleanse', n: 2 }])
  assert.equal(expansionSection(30800, 'Bar do Hibb', 0).filter(x => x.op === 'harm').length, 1)
  const s32500 = expansionSection(32500, 'Biblioteca Orne', 0)
  assert.equal(s32500.filter(x => x.op === 'harm').length, 1)
  assert.equal(s32500.filter(x => x.op === 'deck' && x.name === 'feiticos').length, 2)
})

test('Segredos da Ordem: A Casa da Bruxa, A Inominável e Os Umbrais (+ retorno ao fundo)', () => {
  // #94100 A Casa da Bruxa -> Analisar a Bagunça -> Motivado (não descartar)
  let g = startGame('bound_to_serve', 2)
  g = forceStory(g, 'witch_house', 94100, 'A Casa da Bruxa')
  assert.equal(view(g, 0).story.op, 'newsPick')
  g = apply(g, 0, { a: 'storyChoice', value: 'opt3', expected: g.revision })
  assert.equal(view(g, 0).story.op, 'test')
  g = apply(g, 0, { a: 'storyChoice', value: 'test', expected: g.revision })
  g.roll.dice = [6]; g.roll.hits = 1
  g = apply(g, 0, { a: 'resolve' })
  assert.equal(g.players[0].mood, 'Motivado')

  // #94400 A Casa da Bruxa -> Seguir o Bicho -> spellOffer com custo Pacto Obscuro
  let g944 = startGame('bound_to_serve', 2)
  const spBefore = g944.piles.feiticos.length
  g944 = forceStory(g944, 'witch_house', 94400, 'A Casa da Bruxa')
  g944 = apply(g944, 0, { a: 'storyChoice', value: 'opt2', expected: g944.revision })
  const st944 = view(g944, 0).story
  assert.equal(st944.revealedSpells.length, 3)
  assert.ok(image(g944, 0, { id: st944.revealedSpells[0].id }))
  assert.throws(() => image(g944, 1, { id: st944.revealedSpells[0].id }))
  g944 = apply(g944, 0, { a: 'storyChoice', value: st944.revealedSpells[0].key, expected: g944.revision })
  assert.equal(g944.piles.feiticos.length, spBefore - 1)
  assert.ok(view(g944, 0).table.some(c => c.owner === 0 && c.deck === 'pactos'))

  // #103600 evento escolha em A Casa da Bruxa (pista no espaço + escolha)
  let g1036 = startGame('bound_to_serve', 2)
  g1036.tokens.push({ id: 'cw-clue', type: 'Pista', spot: 'witch_house', angle: 0 })
  g1036 = forceStory(g1036, 'eventos', 103600, 'A Casa da Bruxa')
  assert.equal(view(g1036, 0).story.op, 'newsPick')

  // #93400 A Inominável -> init focus + Analisar o Texto (sem horror inicial espúrio)
  let g934 = startGame('key_and_the_gate', 2)
  g934 = forceStory(g934, 'unnamable', 93400, 'A Inominável')
  assert.equal(view(g934, 0).story.op, 'focus')
  g934 = apply(g934, 0, { a: 'storyChoice', value: 'Conhecimento', expected: g934.revision })
  assert.equal(view(g934, 0).story.op, 'newsPick')
  g934 = apply(g934, 0, { a: 'storyChoice', value: 'opt2', expected: g934.revision })
  const sanBefore = g934.players[0].stats.Sanidade
  g934 = apply(g934, 0, { a: 'storyChoice', value: 'pay', expected: g934.revision })
  assert.equal(g934.players[0].stats.Sanidade, sanBefore)

  // #93500 A Inominável -> Tocar a Tapeçaria -> moveAny + remove perdição
  let g935 = startGame('key_and_the_gate', 2)
  g935.tokens = g935.tokens.filter(t => !(t.type === 'Perdição' && t.spot === 'Loja do Crepúsculo Prateado'))
  g935.tokens.push({ id: 'd935', type: 'Perdição', spot: 'Loja do Crepúsculo Prateado', angle: 0 })
  g935 = forceStory(g935, 'unnamable', 93500, 'A Inominável')
  g935 = apply(g935, 0, { a: 'storyChoice', value: 'opt2', expected: g935.revision })
  g935 = apply(g935, 0, { a: 'storyChoice', value: 'test', expected: g935.revision })
  g935.roll.dice = [6]; g935.roll.hits = 1
  g935 = apply(g935, 0, { a: 'resolve' })
  assert.equal(view(g935, 0).story.op, 'moveAny')
  g935 = apply(g935, 0, { a: 'storyChoice', value: 'Loja do Crepúsculo Prateado', expected: g935.revision })
  assert.equal(g935.players[0].spot, 'Loja do Crepúsculo Prateado')
  assert.ok(!g935.tokens.some(t => t.id === 'd935'))

  // #94000, #102800, #102900
  const s1029 = expansionSection(102900, 'A Inominável', 0)
  assert.equal(s1029[0].op, 'deck')
  assert.equal(s1029[1].op, 'newsPick')
  assert.equal(s1029[1].routes[1][2][0].cost, 'Amaldiçoado')

  // Retorno ao fundo de g.piles.umbrais e Passagem Selvagem (95400 payOrOtherFatigue)
  let gUmb = startGame('dead_cry_out', 2)
  const umbLen = gUmb.piles.umbrais.length
  const umbKey = gUmb.piles.umbrais.shift()
  gUmb.table.push({ id: 'u1', key: umbKey, zone: 'Mão', owner: 0, side: 'front', encounter: 'Portal Decrépito' })
  gUmb = apply(gUmb, 0, { a: 'card', id: 'u1', op: 'discard' })
  assert.equal(gUmb.piles.umbrais.length, umbLen)
  assert.equal(gUmb.piles.umbrais.at(-1), umbKey)

  let g954 = startGame('dead_cry_out', 2)
  g954 = forceStory(g954, 'umbrais', 95400, 'Passagem Selvagem')
  assert.equal(view(g954, 0).story.op, 'payOrOtherFatigue')
  g954 = apply(g954, 0, { a: 'storyChoice', value: 'fat:1', expected: g954.revision })
  assert.equal(g954.players[1].mood, 'Fatigado')
  g954 = drain(g954)
})

test('Sob Ondas Tenebrosas: Insólita Casa Alta, Recife do Diabo, Rotas e Terrores', () => {
  // #976000 Insólita Casa Alta: 2 concentrações acima do limite
  let gHH = startGame('the_pale_lantern', 2)
  gHH = forceStory(gHH, 'high_house', 976000, 'Insólita Casa Alta')
  assert.equal(view(gHH, 0).story.op, 'focus')
  gHH = apply(gHH, 0, { a: 'storyChoice', value: 'Força', expected: gHH.revision })
  assert.equal(view(gHH, 0).story.op, 'focus')
  gHH = apply(gHH, 0, { a: 'storyChoice', value: 'Observação', expected: gHH.revision })
  assert.equal(view(gHH, 0).story.op, 'newsPick')

  // #976200 falha -> disengage (espaço instável)
  const hh9762 = expansionSection(976200, 'Insólita Casa Alta', 0)
  assert.equal(hh9762[1].routes[0][2][0].fail[0].action, 'disengage')

  // #972800 Recife do Diabo: Sinalizar por Ajuda -> Pacto por 2 curiosidades ou 1 horror
  const reef9728 = expansionSection(972800, 'Recife do Diabo', 0)
  assert.equal(reef9728[1].routes[1][2][0].then.length, 2)
  // #973100 Recife do Diabo: Acelerar até o Porto -> heal(0, 3) / harm(1, 1)
  const reef9731 = expansionSection(973100, 'Recife do Diabo', 0)
  assert.deepEqual(reef9731[1].routes[0][2][0].pass, [{ op: 'heal', life: 0, mind: 3 }])
  assert.deepEqual(reef9731[1].routes[0][2][0].fail, [{ op: 'harm', damage: 1, horror: 1 }])

  // Retorno ao fundo de rotas_viagem
  let gRt = startGame('tyrants_of_ruin', 2)
  const rtLen = gRt.piles.rotas_viagem.length
  const rtKey = gRt.piles.rotas_viagem.shift()
  gRt.table.push({ id: 'rt1', key: rtKey, zone: 'Mão', owner: 0, side: 'front', encounter: 'Estrada Rural (Zona Norte)' })
  gRt = apply(gRt, 0, { a: 'card', id: 'rt1', op: 'discard' })
  assert.equal(gRt.piles.rotas_viagem.length, rtLen)
  assert.equal(gRt.piles.rotas_viagem.at(-1), rtKey)

  // Terrores: 970100, 970400, 970600, 970700, 969300 descartam exatamente 2 terrores
  let gT = startGame('ithaquas_children', 2)
  gT.tokens.push(
    { id: 't1', type: 'Terror', spot: 'centro', angle: 0 },
    { id: 't2', type: 'Terror', spot: 'centro', angle: 0 },
    { id: 't3', type: 'Terror', spot: 'centro', angle: 0 },
  )
  const terBefore = gT.piles.terrores.length
  gT = forceStory(gT, 'terrores', 970400, 'Manicômio de Arkham', { encounterTerror: 5, terrorNb: 'centro' })
  assert.ok(view(gT, 0).story.options.some(([, lbl]) => /3 danos/.test(lbl)))
  gT = apply(gT, 0, { a: 'storyChoice', value: 'skip', expected: gT.revision })
  assert.equal(gT.players[0].stats.Atraso, 1)
  assert.equal(gT.tokens.filter(t => t.type === 'Terror' && t.spot === 'centro').length, 1, 'Deve descartar exatamente 2 terrores')
  assert.equal(gT.piles.terrores.length, terBefore, 'Carta de terror volta ao fundo do baralho (12/12)')

  // 969300: recusar Amaldiçoado -> ficha extra do Mito + descarta 2 terrores
  assert.equal(expansionSection(969300, 'Terror', 4).filter(x => x.op === 'discardTerror').length, 1)
  assert.equal(expansionSection(969300, 'Terror', 4)[0].fail[0].op, 'extraMyths')
  // 970100: sem aliado, aplica 2 danos diretos
  let gT1 = startGame('ithaquas_children', 2)
  gT1.players[0].assets = []
  gT1 = forceStory(gT1, 'terrores', 970100, 'Manicômio de Arkham', { encounterTerror: 4, terrorNb: 'centro' })
  assert.ok(!view(gT1, 0).story.options.some(([k]) => k === 'pay'))
  const hp0 = gT1.players[0].stats.Vida
  gT1 = apply(gT1, 0, { a: 'storyChoice', value: 'skip', expected: gT1.revision })
  assert.equal(gT1.players[0].stats.Vida, hp0 - 2)
  // 970600 2-4: Atraso+Maculado
  let gT6 = startGame('ithaquas_children', 2)
  gT6 = forceStory(gT6, 'terrores', 970600, 'Manicômio de Arkham', { encounterTerror: 2, terrorNb: 'centro' })
  assert.ok(view(gT6, 0).story.options.some(([, lbl]) => /atrasado e Maculado/i.test(lbl)))
  gT6 = apply(gT6, 0, { a: 'storyChoice', value: 'pay', expected: gT6.revision })
  assert.equal(gT6.players[0].stats.Atraso, 1)
  assert.ok(view(gT6, 0).table.some(c => c.owner === 0 && c.deck === 'maculados'))
})

test('Anomalias: Yuggoth Emergente, Almas Perdidas, Realidade Fragmentada e Visões da Lua', () => {
  // #28100 0-1: sem compra de item espúria
  const s28100 = expansionSection(28100, '', 0)
  assert.deepEqual(s28100, [{ op: 'pay', cost: 'Dinheiro', then: [{ op: 'ward' }], fail: [], n: 2 }])

  // alvo: 'espaco' gera cleanse (não ward na vizinhança)
  const s28200 = expansionSection(28200, '', 1)
  assert.equal(s28200[0].pass[0].op, 'cleanse')

  // #66700 1-2: horrorForDoom
  let g667 = startGame('bound_to_serve', 2)
  g667.tokens = [{ id: 'd1', type: 'Perdição', spot: 'Manicômio de Arkham', angle: 0 }, { id: 'd2', type: 'Perdição', spot: 'Manicômio de Arkham', angle: 0 }]
  g667 = forceStory(g667, 'anomalias', 66700, 'Manicômio de Arkham', { encounterDoom: 1 })
  assert.equal(view(g667, 0).story.op, 'horrorForDoom')
  const san0 = g667.players[0].stats.Sanidade
  g667 = apply(g667, 0, { a: 'storyChoice', value: '2', expected: g667.revision })
  g667 = drain(g667)
  assert.equal(g667.tokens.filter(t => t.type === 'Perdição').length, 0)
  assert.equal(g667.players[0].stats.Sanidade, san0 - 2)

  // #991700 0: custo OU (Atraso ou Horror)
  const s9917 = expansionSection(991700, '', 0)
  assert.deepEqual(s9917[0].cost, ['Atraso', 'Horror'])
  // #991800 3: Fatigado opcional
  assert.equal(expansionSection(991800, '', 3)[0].cost, 'Fatigado')
  // #977600 3: Pacto Obscuro sem aleatoria
  assert.equal(expansionSection(977600, '', 3)[0].then.every(x => x.op !== 'condition'), true)
  // #970900 2: custo Dano n=2
  let g9709 = startGame('the_pale_lantern', 2)
  g9709.tokens = [{ id: 'd1', type: 'Perdição', spot: 'Docas do Rio', angle: 0 }, { id: 'd2', type: 'Perdição', spot: 'Docas do Rio', angle: 0 }]
  const hp0 = g9709.players[0].stats.Vida
  g9709 = forceStory(g9709, 'anomalias', 970900, 'Docas do Rio', { encounterDoom: 2 })
  g9709 = apply(g9709, 0, { a: 'storyChoice', value: 'pay', expected: g9709.revision })
  g9709 = drain(g9709)
  assert.equal(g9709.players[0].stats.Vida, hp0 - 2)
  assert.equal(g9709.tokens.filter(t => t.type === 'Perdição').length, 0)
  assert.equal(g9709.players[0].stats.Espólios, 1)
})

test('spellOffer: compra múltipla, metade floor/ceil, keepOneOnTop, afterPurchase, por_sucesso, altCost, skipTop e storyManual', () => {
  // #35200: focus Conhecimento opcional + buy single half floor
  let g = startGame('bound_to_serve', 2)
  g.players[0].stats.Dinheiro = 20
  const deckBefore = g.piles.feiticos.length
  g = forceStory(g, 'cidade_alta', 35200, 'A Vedra Botica de Magia')
  assert.equal(view(g, 0).story.op, 'focus')
  g = apply(g, 0, { a: 'storyChoice', value: 'skip', expected: g.revision })
  const st = view(g, 0).story
  assert.equal(st.op, 'spellShop')
  assert.equal(st.single, true)
  assert.equal(st.items.length, 3)
  g = apply(g, 0, { a: 'storyChoice', ids: [st.items[0].id], expected: g.revision })
  assert.equal(g.players[0].stats.Dinheiro, 20 - st.items[0].price)
  assert.equal(g.piles.feiticos.length, deckBefore - 1)

  // #35300: keepOneOnTop
  let g353 = startGame('bound_to_serve', 2)
  g353.players[0].stats.Dinheiro = 20
  g353 = forceStory(g353, 'cidade_alta', 35300, 'A Vedra Botica de Magia')
  const st353 = view(g353, 0).story
  g353 = apply(g353, 0, { a: 'storyChoice', ids: [st353.items[0].id], expected: g353.revision })
  assert.equal(view(g353, 0).story.op, 'spellTop')
  const chosenTop = st353.items[1].id
  g353 = apply(g353, 0, { a: 'storyChoice', value: chosenTop, expected: g353.revision })
  assert.equal(g353.piles.feiticos[0], chosenTop)

  // #35500: afterPurchase Abençoado
  let g355 = startGame('bound_to_serve', 2)
  g355.players[0].stats.Dinheiro = 20
  g355 = forceStory(g355, 'cidade_alta', 35500, 'A Vedra Botica de Magia')
  const st355 = view(g355, 0).story
  g355 = apply(g355, 0, { a: 'storyChoice', ids: [st355.items[0].id], expected: g355.revision })
  assert.equal(g355.players[0].condition, 'Abençoado')

  // #101100: altCost Fatigado
  let g1011 = startGame('bound_to_serve', 2)
  g1011.players[0].stats.Dinheiro = 0
  g1011 = forceStory(g1011, 'cidade_alta', 101100, 'A Vedra Botica de Magia')
  const st1011 = view(g1011, 0).story
  assert.equal(st1011.altCost, 'Fatigado')
  g1011 = apply(g1011, 0, { a: 'storyChoice', altKey: st1011.items[0].id, expected: g1011.revision })
  assert.equal(g1011.players[0].mood, 'Fatigado')
  assert.ok(g1011.table.some(c => c.owner === 0 && c.key === st1011.items[0].id))

  // #61600: skipTop devolve ao topo
  let g616 = startGame('bound_to_serve', 2)
  const topKey = g616.piles.feiticos[0]
  g616 = forceStory(g616, 'cidade_alta', 61600, 'A Vedra Botica de Magia')
  g616 = apply(g616, 0, { a: 'storyChoice', value: 'skipTop', expected: g616.revision })
  assert.equal(g616.piles.feiticos[0], topKey)

  // #32300: por_sucesso + storyManual devolve feitiços revelados ao fundo
  let g323 = startGame('bound_to_serve', 2)
  const count323 = g323.piles.feiticos.length
  g323 = forceStory(g323, 'universidade_do_miskatonic', 32300, 'Biblioteca Orne')
  g323 = apply(g323, 0, { a: 'storyChoice', value: 'test', expected: g323.revision })
  g323.roll.dice = [6, 6]; g323.roll.hits = 2
  g323 = apply(g323, 0, { a: 'resolve' })
  assert.equal(view(g323, 0).story.revealedSpells.length, 2)
  g323 = apply(g323, 0, { a: 'storyManual', expected: g323.revision })
  assert.equal(g323.piles.feiticos.length, count323, 'storyManual não pode perder cartas reveladas')

  // #50200 (O Silêncio de Tsathoggua): clue + spellOffer(3, buy single)
  let g502 = startGame('silence_of_tsathoggua', 2)
  g502.players[0].stats.Dinheiro = 20
  g502.tokens.push({ id: 'c502', type: 'Pista', spot: 'cidade_alta', angle: 0 })
  g502 = forceStory(g502, 'eventos', 50200, 'A Vedra Botica de Magia')
  assert.equal(view(g502, 0).story.op, 'spellShop')
  assert.equal(view(g502, 0).story.items.length, 3)
  assert.equal(view(g502, 0).story.single, true)

  // #53400 (Sonhos de R'lyeh): spellOffer(4, buy single half ceil, afterPurchase clue)
  let g534 = startGame('dreams_of_rlyeh', 2)
  g534.players[0].stats.Dinheiro = 20
  g534.tokens.push({ id: 'c534', type: 'Pista', spot: 'cidade_alta', angle: 0 })
  const clueBefore534 = g534.players[0].stats.Pistas
  g534 = forceStory(g534, 'cidade_alta', 53400, 'A Vedra Botica de Magia')
  const st534 = view(g534, 0).story
  assert.equal(st534.op, 'spellShop')
  assert.equal(st534.items.length, 4)
  assert.equal(st534.single, true)
  g534 = apply(g534, 0, { a: 'storyChoice', ids: [st534.items[0].id], expected: g534.revision })
  assert.equal(g534.players[0].stats.Dinheiro, 20 - st534.items[0].price)
  assert.equal(g534.players[0].stats.Pistas, clueBefore534 + 1)

  // #56800 (A Lanterna Pálida): clue + spellOffer(4, buy multi)
  let g568 = startGame('the_pale_lantern', 2)
  g568.players[0].stats.Dinheiro = 20
  g568.tokens.push({ id: 'c568', type: 'Pista', spot: 'cidade_alta', angle: 0 })
  g568 = forceStory(g568, 'eventos', 56800, 'A Vedra Botica de Magia')
  const st568 = view(g568, 0).story
  assert.equal(st568.op, 'spellShop')
  assert.equal(st568.items.length, 4)
  assert.equal(st568.single, false)

  // #61700: spellOffer(4, buy single half ceil) + harm(0, 1) comprando ou passando
  let g617Skip = startGame('bound_to_serve', 2)
  const san617Skip = g617Skip.players[0].stats.Sanidade
  g617Skip = forceStory(g617Skip, 'cidade_alta', 61700, 'A Vedra Botica de Magia')
  assert.equal(view(g617Skip, 0).story.items.length, 4)
  g617Skip = apply(g617Skip, 0, { a: 'storyChoice', value: 'skip', expected: g617Skip.revision })
  g617Skip = drain(g617Skip)
  assert.equal(g617Skip.players[0].stats.Sanidade, san617Skip - 1)

  let g617Buy = startGame('bound_to_serve', 2)
  g617Buy.players[0].stats.Dinheiro = 20
  const san617Buy = g617Buy.players[0].stats.Sanidade
  g617Buy = forceStory(g617Buy, 'cidade_alta', 61700, 'A Vedra Botica de Magia')
  const st617 = view(g617Buy, 0).story
  g617Buy = apply(g617Buy, 0, { a: 'storyChoice', ids: [st617.items[0].id], expected: g617Buy.revision })
  g617Buy = drain(g617Buy)
  assert.equal(g617Buy.players[0].stats.Sanidade, san617Buy - 1)
})

test('Operadores auxiliares: wardDistinct, wardOneSpace, exhaustAny, healAll, focusAll, analyseOptional, boardClue e tomo', () => {
  // #1808 Observatório: wardDistinct
  let g18 = startGame('veil_of_twilight', 2)
  g18.tokens = [
    { id: 'w1', type: 'Perdição', spot: 'Observatório', angle: 0 },
    { id: 'w2', type: 'Perdição', spot: 'Biblioteca Orne', angle: 0 },
  ]
  g18 = forceStory(g18, 'eventos', 1808, 'Observatório')
  assert.equal(view(g18, 0).story.op, 'wardDistinct')
  g18 = apply(g18, 0, { a: 'storyChoice', value: 'Observatório', expected: g18.revision })
  assert.equal(view(g18, 0).story.op, 'wardDistinct')
  assert.ok(!view(g18, 0).story.options.some(([k]) => k === 'Observatório'))
  g18 = apply(g18, 0, { a: 'storyChoice', value: 'Biblioteca Orne', expected: g18.revision })
  assert.equal(g18.tokens.filter(t => t.type === 'Perdição').length, 0)

  // #962400: wardOneSpace (remove 3 de um único espaço)
  let g9624 = startGame('veil_of_twilight', 2)
  g9624.tokens = [
    { id: 'a1', type: 'Perdição', spot: 'Observatório', angle: 0 },
    { id: 'a2', type: 'Perdição', spot: 'Observatório', angle: 0 },
    { id: 'a3', type: 'Perdição', spot: 'Observatório', angle: 0 },
    { id: 'b1', type: 'Perdição', spot: 'Biblioteca Orne', angle: 0 },
  ]
  g9624 = forceStory(g9624, 'universidade_do_miskatonic', 962400, 'Observatório')
  g9624 = apply(g9624, 0, { a: 'storyChoice', value: 'pay', expected: g9624.revision })
  g9624 = apply(g9624, 0, { a: 'storyChoice', value: 'Observatório', expected: g9624.revision })
  assert.equal(g9624.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Observatório').length, 0)
  assert.equal(g9624.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Biblioteca Orne').length, 1)

  // #36600: exhaustAny
  let g366 = startGame('approach_of_azathoth', 2)
  const mon = g366.table.find(c => c.zone === 'Mapa')
  mon.exhausted = false
  g366 = forceStory(g366, 'ruas', 36600, 'Rua Arborizada 1')
  g366 = apply(g366, 0, { a: 'storyChoice', value: 'pay', expected: g366.revision })
  g366 = apply(g366, 0, { a: 'storyChoice', value: mon.id, expected: g366.revision })
  assert.equal(g366.table.find(c => c.id === mon.id).exhausted, true)

  // #962700: focusAll
  let g9627 = startGame('veil_of_twilight', 2)
  g9627 = forceStory(g9627, 'universidade_do_miskatonic', 962700, 'Prédio de Ciências')
  assert.equal(g9627.players[0].focus.length, 5)

  // #968000: boardClue
  let g9680 = startGame('veil_of_twilight', 2)
  g9680.players[0].stats.Pistas = 1
  const bc0 = g9680.track.Pistas
  g9680 = forceStory(g9680, 'cidade_alta', 968000, 'Hospital de Sta. Maria')
  g9680 = apply(g9680, 0, { a: 'storyChoice', value: 'self', expected: g9680.revision })
  g9680 = apply(g9680, 0, { a: 'storyChoice', value: 'Pistas', expected: g9680.revision })
  assert.equal(g9680.track.Pistas, bc0 + 1)

  // #32000: analyseOptional + item tome
  let g320 = startGame('veil_of_twilight', 2)
  g320.players[0].stats.Pistas = 1
  const c0 = g320.track.Pistas
  g320 = forceStory(g320, 'universidade_do_miskatonic', 32000, 'Biblioteca Orne')
  g320 = apply(g320, 0, { a: 'storyChoice', value: 'test', expected: g320.revision })
  g320.roll.dice = [6]; g320.roll.hits = 1
  g320 = apply(g320, 0, { a: 'resolve' })
  g320 = apply(g320, 0, { a: 'storyChoice', value: 'yes', expected: g320.revision })
  assert.equal(g320.track.Pistas, c0 + 1)
  assert.equal(view(g320, 0).story.op, 'item')
  assert.ok(/Tomo/.test(view(g320, 0).story.title))

  // #968300: Abençoado (não descartar)
  let g9683 = startGame('veil_of_twilight', 2)
  g9683.players[0].stats.Dinheiro = 5
  g9683 = forceStory(g9683, 'cidade_alta', 968300, 'A Vedra Botica de Magia')
  g9683 = apply(g9683, 0, { a: 'storyChoice', value: 'pay', expected: g9683.revision })
  assert.equal(g9683.players[0].condition, 'Abençoado')
})

test('bound123Discard: escolha de talento/feitiços (Vermelho) e itens >= $5 (Verde)', () => {
  // #121 -> #122 -> #128 (#123 frente com marcadores Azul, Vermelho e Verde)
  let gDeal = startGame('bound_to_serve', 2)
  gDeal = apply(gDeal, 0, { a: 'chapter', step: 'bound121Clue' })
  gDeal = apply(gDeal, 0, { a: 'chapter', step: 'bound121Clue' })
  gDeal.scenarioState.appeal122 = 131
  gDeal.track.Pistas = 0
  gDeal.players[0].spot = 'Loja do Crepúsculo Prateado'
  gDeal = apply(gDeal, 0, { a: 'chapter', step: 'bound122Present' })
  gDeal = drain(gDeal)
  gDeal.players[0].spot = 'A Casa da Bruxa'
  gDeal.players[0].used = []
  gDeal.track.Pistas = 3
  // Dar 3 feitiços para forçar escolha no Vermelho (ambiguous = true)
  gDeal.phase = 0; gDeal.turn = 0
  const sp1 = gDeal.piles.feiticos.shift(), sp2 = gDeal.piles.feiticos.shift(), sp3 = gDeal.piles.feiticos.shift()
  gDeal.table.push({ id: 'sp-1', key: sp1, zone: 'Mão', owner: 0, side: 'front' })
  gDeal.table.push({ id: 'sp-2', key: sp2, zone: 'Mão', owner: 0, side: 'front' })
  gDeal.table.push({ id: 'sp-3', key: sp3, zone: 'Mão', owner: 0, side: 'front' })
  gDeal = apply(gDeal, 0, { a: 'chapter', step: 'bound123Deal', color: 'Vermelho' })
  assert.ok(gDeal.question && /Carta 123 \(Vermelho\)/.test(gDeal.question.title))
  gDeal = apply(gDeal, 0, { a: 'answer', nonce: gDeal.question.nonce, value: 'spl:sp-1' })
  assert.ok(gDeal.question && /2º feitiço/.test(gDeal.question.title))
  gDeal = apply(gDeal, 0, { a: 'answer', nonce: gDeal.question.nonce, value: 'spl:sp-2' })
  assert.equal(gDeal.scenarioMarkers, 1)
  assert.ok(!gDeal.table.some(c => c.id === 'sp-1' || c.id === 'sp-2'))

  // Dar itens somando > $5 (ex.: Mágica Verdadeira $6 + 1 item) para forçar escolha no Verde
  gDeal.players[0].used = []
  const magKey = 'tts-45100'
  const magIdx = gDeal.piles.itens.indexOf(magKey)
  if (magIdx >= 0) gDeal.piles.itens.splice(magIdx, 1)
  gDeal.table.push({ id: 'cost-mag', key: magKey, zone: 'Mão', owner: 0, side: 'front' })
  const extraIt = gDeal.piles.itens.find(k => k.startsWith('itens-'))
  gDeal.piles.itens.splice(gDeal.piles.itens.indexOf(extraIt), 1)
  gDeal.table.push({ id: 'cost-ext', key: extraIt, zone: 'Mão', owner: 0, side: 'front' })
  gDeal = apply(gDeal, 0, { a: 'chapter', step: 'bound123Deal', color: 'Verde' })
  assert.ok(gDeal.question && /Carta 123 \(Verde\)/.test(gDeal.question.title))
  gDeal = drain(gDeal)
  assert.equal(gDeal.scenarioMarkers, 2)
  assert.ok(!gDeal.question)
})

test('bound123Discard (Vermelho): com 2 talentos e apenas 1 feitiço, oferece somente os talentos (nunca spl:)', () => {
  let g = startGame('bound_to_serve', 2)
  g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
  g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
  g.scenarioState.appeal122 = 131
  g.track.Pistas = 0
  g.players[0].spot = 'Loja do Crepúsculo Prateado'
  g = apply(g, 0, { a: 'chapter', step: 'bound122Present' })
  g = drain(g)
  g.players[0].spot = 'A Casa da Bruxa'
  g.players[0].used = []
  g.players[0].assets = ['Sangue de Bruxa', 'Mente Analítica']
  g.table = g.table.filter(c => c.owner !== 0)
  g.track.Pistas = 2
  g.phase = 0; g.turn = 0
  const spKey = g.piles.feiticos.shift()
  g.table.push({ id: 'sp-only', key: spKey, zone: 'Mão', owner: 0, side: 'front' })
  g = apply(g, 0, { a: 'chapter', step: 'bound123Deal', color: 'Vermelho' })
  assert.ok(g.question && /Carta 123 \(Vermelho\)/.test(g.question.title))
  assert.equal(g.question.options.filter(([k]) => k.startsWith('tal:')).length, 2)
  assert.ok(!g.question.options.some(([k]) => k.startsWith('spl:')), 'Não deve oferecer feitiço quando há menos de 2')
})
