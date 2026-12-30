import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, lobby, join, apply, view, image } from '../server/engine.js'
import { world, scripts, scenarioPools } from '../server/library.js'
import { expansionNews } from '../server/programs.js'
import { headlines } from '../server/headlines.js'
import { mapOf, districtOf, findCodex } from '../server/scenario.js'
import { SCENARIO_SPECS, EPIC_TTS, DEAD_PHYLACTERY_CARDS, KEY_ELDER_CARDS, BANQUET_CLUE_CARDS } from '../server/scenarios-data.js'

const enc = JSON.parse(readFileSync(new URL('../private/biblioteca/encontros.json', import.meta.url), 'utf8'))
const bib = JSON.parse(readFileSync(new URL('../private/biblioteca/biblioteca.json', import.meta.url), 'utf8'))
const gameData = JSON.parse(readFileSync(new URL('../private/game.json', import.meta.url), 'utf8'))
const baseKeyByTts = new Map()
for (const [k, c] of Object.entries(gameData.cards)) {
  if (c.tts != null) baseKeyByTts.set(Number(c.tts), k)
}

const HEROES_6 = ['agnes-baker', 'calvin-wright', 'daniela-reyes', 'rex-murphy', 'stella-clark', 'silas-marsh']
const DISALLOWED = new Set(['bob-jenkins', 'nathaniel-cho'])
for (const h of HEROES_6) assert.ok(!DISALLOWED.has(h), 'Investigador proibido: ' + h)

function start6(scenario = 'approach_of_azathoth', expanded = true, keepMonsters = false) {
  let g = lobby('P6T', scenario)
  for (let i = 0; i < 6; i++) join(g, 'J' + (i + 1))
  g.players.forEach((p, i) => { p.hero = HEROES_6[i]; p.choice = 0 })
  g = apply(g, 0, { a: 'start', expanded })
  if (!keepMonsters) {
    for (const c of g.table) {
      if (c.zone === 'Mapa' && c.engaged != null) {
        c.engaged = null
        c.exhausted = true
      }
    }
  }
  return drainQuestions(g)
}

function harmRows(g, q) {
  if (!q.mustAlly) return []
  let remD = q.damage || 0, remH = q.horror || 0
  const rows = []
  for (const r of view(g, q.seat).resources.filter(x => x.type === 'Aliado')) {
    const d = Math.min(remD, Math.max(0, (r.hp || 0) - (r.damage || 0)))
    const h = Math.min(remH, Math.max(0, (r.san || 0) - (r.horror || 0)))
    if (d || h) { rows.push({ id: r.id, damage: d, horror: h }); remD -= d; remH -= h }
  }
  return rows
}

function drainQuestions(g, pickFn = null, max = 80) {
  let guard = 0
  while ((g.question || g.test) && guard++ < max) {
    if (g.question) {
      const q = g.question
      if (q.type === 'harm') {
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, rows: harmRows(g, q) })
      } else if (['lure', 'courage', 'shield', 'holdDarkness'].includes(q.type)) {
        const accept = pickFn ? !!pickFn(q) : false
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, accept })
      } else {
        const chosen = pickFn ? pickFn(q) : null
        const opt = chosen != null && q.options?.some(([k]) => k === chosen) ? chosen : q.options?.[0]?.[0]
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, value: opt })
      }
    } else if (g.test) {
      const t = g.test
      g.roll = { ...g.roll, dice: [6, 6, 6, 6, 6, 6], hits: 6 }
      g = apply(g, t.i, { a: 'resolve' })
    }
  }
  assert.ok(guard < max, `Loop em drainQuestions: q=${g.question?.title} t=${g.test?.name}`)
  return g
}

function forceTestResult(g, pass = true) {
  const hits = pass ? 6 : 0
  const dice = pass ? [6, 6, 6, 6, 6, 6] : [1]
  g.roll = { ...g.roll, dice, hits }
  return apply(g, g.test.i, { a: 'resolve' })
}

function resolveStory(g, { passTests = true, branchIdx = 0, maxSteps = 90 } = {}) {
  let guard = 0
  while ((g.story || g.question || g.test) && guard++ < maxSteps) {
    if (g.question) {
      const q = g.question
      if (q.type === 'harm') {
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, rows: harmRows(g, q) })
      } else if (['lure', 'courage', 'shield', 'holdDarkness'].includes(q.type)) {
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, accept: false })
      } else {
        const idx = Math.min(branchIdx, Math.max(0, (q.options?.length || 1) - 1))
        g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, value: q.options[idx][0] })
      }
    } else if (g.test) {
      g = forceTestResult(g, passTests)
    } else if (g.story) {
      const seat = g.story.i
      const st = view(g, seat).story
      if (!st || !st.op) {
        g = apply(g, seat, { a: 'storyManual', expected: g.revision })
        continue
      }
      if (st.op === 'spellShop') {
        if (branchIdx === 0 && st.items?.length && g.players[seat].stats.Dinheiro >= st.items[0].price) {
          g = apply(g, seat, { a: 'storyChoice', ids: [st.items[0].id], expected: g.revision })
        } else {
          g = apply(g, seat, { a: 'storyChoice', value: 'skip', expected: g.revision })
        }
      } else if (st.op === 'shop') {
        if (branchIdx === 0 && st.items?.length && g.players[seat].stats.Dinheiro >= st.items[0].price) {
          g = apply(g, seat, { a: 'storyChoice', ids: [st.items[0].id], expected: g.revision })
        } else {
          g = apply(g, seat, { a: 'storyChoice', ids: [], expected: g.revision })
        }
      } else if (st.options?.length) {
        const idx = Math.min(branchIdx, st.options.length - 1)
        const val = st.options[idx][0]
        g = apply(g, seat, { a: 'storyChoice', value: val, expected: g.revision })
      } else {
        g = apply(g, seat, { a: 'storyManual', expected: g.revision })
      }
    }
  }
  assert.ok(guard < maxSteps, `Loop em resolveStory: story=${JSON.stringify(g.story?.steps?.[0])} q=${g.question?.title} t=${g.test?.name}`)
  assert.equal(g.story, null, 'g.story deve encerrar')
  assert.equal(g.question, null, 'g.question deve encerrar')
  assert.equal(g.test, null, 'g.test deve encerrar')
  return g
}

const bookToScenario = Object.fromEntries(Object.values(SCENARIO_SPECS).map(s => [s.bookId, s.id]))
const scenKeyByTts = new Map()
for (const [sid, pool] of Object.entries(scenarioPools)) {
  for (const k of [...(pool.eventos || []), ...(pool.setAsideEvents || []), ...(pool.anomalias || []), ...(pool.terrores || [])]) {
    const m = /-(\d+)$/.exec(k)
    if (m) scenKeyByTts.set(Number(m[1]), { key: k, sid })
  }
  for (const grp of Object.values(pool.setAsideEventGroups || {})) {
    for (const k of grp) {
      const m = /-(\d+)$/.exec(k)
      if (m) scenKeyByTts.set(Number(m[1]), { key: k, sid })
    }
  }
}

function pullOrSynthesize(g, tts, fallbackDeck = null) {
  const needle = String(tts)
  const baseKey = baseKeyByTts.get(Number(tts))
  if (baseKey) {
    for (const d of Object.keys(g.piles)) {
      const idx = g.piles[d].indexOf(baseKey)
      if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
    }
    for (const d of Object.keys(g.discards || {})) {
      const idx = g.discards[d].indexOf(baseKey)
      if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
    }
    return baseKey
  }
  const scenHit = scenKeyByTts.get(Number(tts))
  if (scenHit) {
    for (const d of Object.keys(g.piles)) {
      const idx = g.piles[d].indexOf(scenHit.key)
      if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
    }
    for (const d of Object.keys(g.discards || {})) {
      const idx = g.discards[d].indexOf(scenHit.key)
      if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
    }
    return scenHit.key
  }
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].findIndex(k => k === 'tts-' + needle || k.endsWith('-' + needle))
    if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
  }
  for (const d of Object.keys(g.discards || {})) {
    const idx = g.discards[d].findIndex(k => k === 'tts-' + needle || k.endsWith('-' + needle))
    if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
  }
  const cand = 'tts-' + tts
  if (fallbackDeck && !g.piles[fallbackDeck]?.includes(cand)) return cand
  return cand
}

function scenarioTemplateCache() {
  const cache = new Map()
  return (sid, opts = {}) => {
    const key = sid + ':' + JSON.stringify(opts)
    if (!cache.has(key)) {
      let g = start6(sid, true, false)
      if (sid === 'key_and_the_gate' && opts.underworld) {
        g.scenarioState.underworldAdded = true
      }
      if (sid === 'dreams_of_rlyeh' && opts.branch) {
        g.track.Perdição = 4
        g = apply(g, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: opts.branch })
        g = drainQuestions(g)
      }
      // Recursos generosos para cobrir todas as ramificações de custo/desconto/troca/cura
      g.phase = 2
      g.turn = 0
      g.players[0].stats.Dinheiro = 25
      g.players[0].stats.Pistas = 3
      g.players[0].stats.Espólios = 3
      g.players[0].stats.Vida = 6
      g.players[0].stats.Sanidade = 6
      g.players[0].stats.Atraso = 0
      g.players[0].focus = ['Conhecimento', 'Observação']
      g.players[0].encounter = false
      g.players[0].terrorDone = false
      g.players[1].stats.Vida = 5
      g.players[1].stats.Sanidade = 5
      // 1 item, 1 feitiço e 1 aliado na mão de P0
      if (g.piles.itens.length) {
        const ik = g.piles.itens.shift()
        g.table.push({ id: 'tpl-it', key: ik, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      }
      if (g.piles.feiticos.length) {
        const sk = g.piles.feiticos.shift()
        g.table.push({ id: 'tpl-sp', key: sk, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      }
      if (g.piles.aliados.length) {
        const ak = g.piles.aliados.shift()
        g.table.push({ id: 'tpl-al', key: ak, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      }
      cache.set(key, g)
    }
    return structuredClone(cache.get(key))
  }
}

function parseBandAmount(label) {
  const s = String(label || '').trim()
  if (s.endsWith('+')) return Number(s.slice(0, -1))
  const m = /^(\d+)/.exec(s)
  return m ? Number(m[1]) : 0
}

function resolveCardContext(tts, sec, cardMeta) {
  const deck = bib.cards[tts]?.deck || cardMeta.baralho || ''
  const rot = sec.rotulo || ''
  if (deck.includes('A Casa da Bruxa')) return { sid: 'bound_to_serve', opts: {}, spot: 'A Casa da Bruxa' }
  if (deck.includes('Monte French')) return { sid: 'bound_to_serve', opts: {}, spot: rot }
  if (deck.includes('A Inominável')) return { sid: 'key_and_the_gate', opts: { underworld: true }, spot: 'A Inominável' }
  if (deck.includes('O Mundo Subterrâneo')) return { sid: 'key_and_the_gate', opts: { underworld: true }, spot: rot }
  if (deck.includes('Os Umbrais')) return { sid: 'dead_cry_out', opts: {}, spot: rot, skipMapCheck: rot === 'Passagem Selvagem' }
  if (deck.includes('Insólita Casa Alta')) return { sid: 'the_pale_lantern', opts: {}, spot: 'Insólita Casa Alta' }
  if (deck.includes('Recife do Diabo')) return { sid: 'tyrants_of_ruin', opts: {}, spot: 'Recife do Diabo' }
  if (deck.includes('Costa de Innsmouth') || deck.includes('Vila de Innsmouth')) return { sid: 'tyrants_of_ruin', opts: {}, spot: rot }
  if (deck.includes('Porto de Kingsport') || deck.includes('Kingsport Central')) return { sid: 'the_pale_lantern', opts: {}, spot: rot }
  if (deck.includes('Rotas de Viagem')) {
    if (rot === 'Plataforma de Trem') return { sid: 'the_pale_lantern', opts: {}, spot: 'Plataforma de Trem (Kingsport)' }
    if (rot === 'Terminal de Balsas') return { sid: 'tyrants_of_ruin', opts: {}, spot: 'Terminal de Balsas (Zona Leste)' }
    return { sid: 'tyrants_of_ruin', opts: {}, spot: 'Estrada Rural (Zona Norte)' }
  }
  if (deck.includes('As Ruas')) {
    if (rot === 'Ponte') return { sid: 'approach_of_azathoth', opts: {}, spot: 'Rua com Ponte 1' }
    if (rot === 'Arborizada') return { sid: 'approach_of_azathoth', opts: {}, spot: 'Rua Arborizada 1' }
    return { sid: 'approach_of_azathoth', opts: {}, spot: 'Rua Residencial 1' }
  }
  if (deck === 'Terror - Fartura Frenética') return { sid: 'tyrants_of_ruin', opts: {}, spot: 'Hospedaria Gilman', terror: parseBandAmount(rot), terrorNb: 'shore' }
  if (deck === 'Terror - Cidade Congelada') return { sid: 'ithaquas_children', opts: {}, spot: 'Manicômio de Arkham', terror: parseBandAmount(rot), terrorNb: 'centro' }
  if (deck === 'Anomalias - Yuggoth Emergente') return { sid: 'silence_of_tsathoggua', opts: {}, spot: 'Biblioteca Orne', doom: parseBandAmount(rot) }
  if (deck === 'Anomalias - Almas Perdidas') return { sid: 'bound_to_serve', opts: {}, spot: 'Morro do Carrasco', doom: parseBandAmount(rot) }
  if (deck === 'Anomalias - Realidade Fragmentada') return { sid: 'veil_of_twilight', opts: {}, spot: 'Observatório', doom: parseBandAmount(rot) }
  if (deck === 'Anomalias - Invasão de Pesadelos') return { sid: 'echoes_of_the_deep', opts: {}, spot: 'Observatório', doom: parseBandAmount(rot) }
  if (deck === 'Anomalias - Visões da Lua') return { sid: 'the_pale_lantern', opts: {}, spot: 'Docas do Rio', doom: parseBandAmount(rot) }
  if (deck === 'Anomalias - Fissura Temporal') return { sid: 'approach_of_azathoth', opts: {}, spot: 'Estação Ferroviária', doom: parseBandAmount(rot) }
  if (deck.includes("Sonhos de R'lyeh (Innsmouth)")) return { sid: 'dreams_of_rlyeh', opts: { branch: 117 }, spot: rot }
  if (deck.includes("Sonhos de R'lyeh (Kingsport)")) return { sid: 'dreams_of_rlyeh', opts: { branch: 118 }, spot: rot }
  if (deck.includes('Obrigados a Servir') && cardMeta.modo === 'escolha') {
    const area = bib.cards[tts]?.event?.area
    const spot = area === 'witch_house' ? 'A Casa da Bruxa' : 'Jardins de Bayfriar'
    return { sid: 'bound_to_serve', opts: {}, spot }
  }
  if (deck.includes('A Chave e o Portal') && cardMeta.modo === 'escolha') {
    const area = bib.cards[tts]?.event?.area
    const spot = area === 'unnamable' ? 'A Inominável' : 'Loja do Crepúsculo Prateado'
    return { sid: 'key_and_the_gate', opts: { underworld: true }, spot }
  }
  const scenBook = bib.cards[tts]?.scenario
  const mappedSid = scenBook ? bookToScenario[scenBook] : null
  if (mappedSid) {
    const m = catalog.scenarios[mappedSid]?.map
    const opts = mappedSid === 'key_and_the_gate' ? { underworld: true } : mappedSid === 'dreams_of_rlyeh' ? { branch: 117 } : {}
    if (m?.spots?.[rot]) return { sid: mappedSid, opts, spot: rot }
    if (mappedSid === 'dreams_of_rlyeh') {
      return { sid: mappedSid, opts: { branch: 118 }, spot: rot }
    }
  }
  // Encontros base / eventos: garantir um cenário que contenha `rot`
  for (const sid of ['approach_of_azathoth', 'bound_to_serve', 'veil_of_twilight', 'key_and_the_gate']) {
    const m = catalog.scenarios[sid]?.map
    if (m?.spots?.[rot]) return { sid, opts: sid === 'key_and_the_gate' ? { underworld: true } : {}, spot: rot }
  }
  return { sid: 'approach_of_azathoth', opts: {}, spot: 'Estação Ferroviária' }
}

function addLocalContext(g, spot, { doom = null, terror = null, terrorNb = null } = {}) {
  const m = mapOf(g, catalog)
  const nb = districtOf(spot, m)
  // Pista e perdição no espaço e na vizinhança para testar branches condicionais e ward
  g.tokens.push({ id: 'ctx-clue', type: 'Pista', spot: nb, angle: 0 })
  if (doom != null) {
    g.tokens = g.tokens.filter(t => !(t.type === 'Perdição' && t.spot === spot))
    for (let k = 0; k < Math.max(doom, 1); k++) g.tokens.push({ id: 'ctx-d-' + k, type: 'Perdição', spot, angle: 0 })
  } else {
    g.tokens.push({ id: 'ctx-d0', type: 'Perdição', spot, angle: 0 })
  }
  if (terror != null && terrorNb) {
    g.tokens = g.tokens.filter(t => !(t.type === 'Terror' && t.spot === terrorNb))
    for (let k = 0; k < Math.max(terror, 1); k++) g.tokens.push({ id: 'ctx-t-' + k, type: 'Terror', spot: terrorNb, angle: 0 })
  }
}

// === BLOCO A: TODAS as 696 cartas (2.088 seções) de encontros.json + seções base em mesa 6p ===

test('Bloco A · Execução dinâmica de TODAS as 696 cartas (2.088 seções) de encontros.json em mesa 6p', () => {
  const getTpl = scenarioTemplateCache()
  let cardsRun = 0
  let sectionsRun = 0
  const failures = []
  let spellPrivacyChecked = false

  for (const [ttsStr, meta] of Object.entries(enc.cartas)) {
    const tts = Number(ttsStr)
    const secCount = meta.secoes.length
    for (let secIdx = 0; secIdx < secCount; secIdx++) {
      const sec = meta.secoes[secIdx]
      const ctx = resolveCardContext(tts, meta.modo === 'escolha' ? meta.secoes[0] : sec, meta)
      const branchIdx = meta.modo === 'escolha' ? secIdx : 0
      for (const passTests of [true, false]) {
        let g = getTpl(ctx.sid, ctx.opts)
        const m = mapOf(g, catalog)
        if (!ctx.skipMapCheck) assert.ok(m.spots[ctx.spot], `Espaço ausente: ${ctx.spot} em ${ctx.sid} (tts=${tts})`)
        g.players[0].spot = ctx.spot
        addLocalContext(g, ctx.spot, { doom: ctx.doom, terror: ctx.terror, terrorNb: ctx.terrorNb })
        const key = pullOrSynthesize(g, tts)
        const id = `run-${tts}-${sectionsRun}-${passTests ? 1 : 0}`
        g.table.push({
          id, key, zone: 'Mão', owner: 0, side: 'front', encounter: ctx.spot,
          ...(ctx.doom != null ? { encounterDoom: ctx.doom } : {}),
          ...(ctx.terror != null ? { encounterTerror: ctx.terror, terrorNb: ctx.terrorNb } : {}),
        })
        const spellBefore = g.piles.feiticos.length
        const terBefore = g.piles.terrores?.length ?? 0
        const umbBefore = g.piles.umbrais?.length ?? 0
        const rtBefore = g.piles.rotas_viagem?.length ?? 0
        try {
          g = apply(g, 0, { a: 'story', id, expected: g.revision })
          if (!spellPrivacyChecked) {
            const s0 = view(g, 0).story
            if (s0?.revealedSpells?.length) {
              assert.equal(view(g, 1).story?.revealedSpells, undefined, 'Vazamento de feitiços revelados para P1')
              assert.throws(() => image(g, 1, { id: s0.revealedSpells[0].id }))
              spellPrivacyChecked = true
            }
          }
          g = resolveStory(g, { passTests, branchIdx })
          // Nenhum feitiço revelado deve se perder ao encerrar
          const spellsOwnedDelta = g.table.filter(c => c.owner === 0 && (c.key.includes('feiticos') || bib.cards[Number(String(c.key).replace(/\D+/g, ''))]?.kind === 'feitiço')).length - 1
          assert.ok(g.piles.feiticos.length + Math.max(0, spellsOwnedDelta) >= spellBefore - 2, `Possível perda de feitiços em ${tts}`)
          if (g.piles.terrores) assert.ok(g.piles.terrores.length >= terBefore - 1, `Possível perda de terrores em ${tts}`)
          if (g.piles.umbrais) assert.ok(g.piles.umbrais.length >= umbBefore, `Perda de umbrais em ${tts}`)
          if (g.piles.rotas_viagem) assert.ok(g.piles.rotas_viagem.length >= rtBefore, `Perda de rotas_viagem em ${tts}`)
        } catch (err) {
          failures.push({ tts, rotulo: sec.rotulo, sid: ctx.sid, spot: ctx.spot, passTests, error: err.message })
        }
      }
      sectionsRun++
    }
    cardsRun++
  }

  assert.equal(cardsRun, 696, 'Devem ser testadas todas as 696 cartas')
  assert.equal(sectionsRun, 2088, 'Devem ser executadas todas as 2.088 seções (incluindo todas as opções de modo=escolha)')
  assert.deepEqual(failures, [], `Falhas em ${failures.length} execução(ões) de encontros: ${JSON.stringify(failures.slice(0, 10), null, 2)}`)
})

// === BLOCO B: TODAS as manchetes (base + 12 expansão), 7 rumores, 9 fichas do Mito e eventos 6p ===

test('Bloco B · Manchetes (base + 12 expansão), 7 rumores, 9 fichas do Mito e eventos em mesa 6p', () => {
  const baseNews = Object.keys(headlines).map(Number)
  const expNews = Object.values(bib.cards).filter(c => c.kind === 'manchete' && c.tts < 100000 && expansionNews(c.tts)).map(c => c.tts)
  assert.equal(expNews.length, 12)

  for (const tts of [...baseNews, ...expNews]) {
    for (const passTests of [true, false]) {
      let g = start6('approach_of_azathoth', true, false)
      g.phase = 3; g.turn = 0
      g.players[0].stats.Pistas = 2
      g.players[0].stats.Dinheiro = 5
      // Colocar 1 monstro não épico e 1 item/feitiço/aliado para exercitar every news branch
      const mKey = g.piles.monstros.pop()
      g.table.push({ id: 'hm-mon', key: mKey, zone: 'Mapa', owner: null, side: 'front', spot: 'Estação Ferroviária', damage: 0, engaged: null, exhausted: false })
      g.tokens.push({ id: 'hm-d', type: 'Perdição', spot: 'Estação Ferroviária', angle: 0 })
      g.tokens.push({ id: 'hm-c', type: 'Pista', spot: 'zona_norte', angle: 0 })
      // Inserir a manchete exata no topo
      const key = baseKeyByTts.get(tts) || ('tts-' + tts)
      for (const d of Object.keys(g.piles)) {
        const idx = g.piles[d].indexOf(key)
        if (idx >= 0) g.piles[d].splice(idx, 1)
      }
      g.piles.manchetes.unshift(key)
      g.bag = [3]; g.players[0].myth = 0
      g = apply(g, 0, { a: 'myth' })
      if (g.story) g = resolveStory(g, { passTests, branchIdx: 0 })
      else g = drainQuestions(g)
      assert.equal(g.story, null, `Manchete ${tts} não encerrou`)
    }
  }

  // Todos os 7 rumores
  const rumorTts = [42000, 42100, 59900, 589907, 589906, 589911, 589910]
  for (const tts of rumorTts) {
    let g = start6('approach_of_azathoth', true, false)
    const key = baseKeyByTts.get(tts) || ('tts-' + tts)
    const idx = g.piles.manchetes.indexOf(key)
    if (idx >= 0) g.piles.manchetes.splice(idx, 1)
    g.piles.manchetes.unshift(key)
    g.bag = [3]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g.players.forEach(p => { p.stats.Pistas = 1 })
    g = apply(g, 0, { a: 'myth' })
    assert.ok(g.rumor, `Rumor ${tts} deve ativar`)
    g = drainQuestions(g)
    // Acerto de Contas do rumor com 6 jogadores
    g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    g = drainQuestions(g)
  }

  // Todas as 9 fichas do Mito (0..8) em tyrants_of_ruin + bound_to_serve (7)
  for (const tokIdx of [0, 1, 2, 3, 4, 5, 6, 8]) {
    let g = start6('tyrants_of_ruin', true, false)
    g.bag = [tokIdx]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    if (g.story) g = resolveStory(g, { passTests: true })
    else g = drainQuestions(g)
    assert.equal(g.lastMyth, tokIdx)
  }
  // Ficha 7 em bound_to_serve (frente e verso)
  {
    let g = start6('bound_to_serve', true, false)
    g.track.Perdição = 9
    g = apply(g, 0, { a: 'chapter', step: 'bound121Spawn124' })
    g.track.Perdição = 6
    g = apply(g, 0, { a: 'chapter', step: 'bound124Flip' }); g = drainQuestions(g)
    g.track.Perdição = 9
    g = apply(g, 0, { a: 'chapter', step: 'bound124Spawn125' })
    const c127 = g.table.find(c => c.zone === 'Códice' && view(g, 0).table.some(v => v.id === c.id && v.name === '127'))
    c127.side = 'front'
    g.bag = [7]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    assert.equal(g.scenarioState.whiteTokens127[0], 1)
    g = apply(g, 0, { a: 'chapter', step: 'bound127Extra' })
    assert.equal(g.scenarioState.whiteTokens127[0], 0)
    // Verso de #127
    c127.side = 'back'
    g.bag = [7]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    g = drainQuestions(g)
  }

  // Anomalia em Insólita Casa Alta (high_house -> central, pelo exemplo de Sob Ondas Tenebrosas p. 5) e limpeza automática
  {
    let g = start6('the_pale_lantern', true, false)
    g.tokens = g.tokens.filter(t => districtOf(t.spot, mapOf(g, catalog)) !== 'central')
    for (let k = 0; k < 3; k++) g = apply(g, 0, { a: 'token', type: 'Perdição', spot: 'Insólita Casa Alta' })
    assert.ok(g.tokens.some(t => t.type === 'Anomalia' && t.spot === 'central'), 'Anomalia deve nascer em central')
    for (const tok of g.tokens.filter(t => t.type === 'Perdição' && t.spot === 'Insólita Casa Alta')) {
      g = apply(g, 0, { a: 'remove', id: tok.id })
    }
    assert.ok(!g.tokens.some(t => t.type === 'Anomalia' && t.spot === 'central'), 'Anomalia em central deve ser removida ao zerar perdições de high_house')
  }
})

// === BLOCO C: Playtest completo 6p dos 13 cenários (4 fases + escala + todos os passos de códice + vitórias/derrotas) ===

test('Bloco C.1 · Todos os 13 cenários rodam 1 rodada completa 6p (yield/request/undo/retrieve/4 fases/12 fichas Mito)', () => {
  for (const sid of Object.keys(SCENARIO_SPECS)) {
    let g = start6(sid, true, false)
    assert.equal(g.initialCount, 6, sid + ' initialCount')
    assert.equal(g.players.length, 6, sid + ' players.length')
    // Testar yieldTurn e requestTurn/answerTurnRequest
    g = apply(g, 0, { a: 'yieldTurn', player: 2 })
    assert.equal(g.turn, 2)
    g = apply(g, 4, { a: 'requestTurn' })
    g = apply(g, 2, { a: 'answerTurnRequest', accept: true })
    assert.equal(g.turn, 4)
    // Testar retrieve + undo
    g = apply(g, 0, { a: 'retrieve', kind: 'condition', key: 'Abençoado', zone: 'hand' })
    assert.equal(g.players[0].condition, 'Abençoado')
    const u = view(g, 0).undo
    g = apply(g, 0, { a: 'undo', expected: g.revision, step: u.revision, confirm: true })
    assert.equal(g.players[0].condition, null)
    // Encerrar ações de todos os 6 jogadores -> Fase dos Monstros
    for (let k = 0; k < 6; k++) {
      g = apply(g, g.turn, { a: 'next' })
      g = drainQuestions(g)
    }
    assert.equal(g.phase, 1, sid + ' deve ir para Monstros')
    g = apply(g, 0, { a: 'monsters' }); g = drainQuestions(g)
    g = apply(g, 0, { a: 'next' }); g = drainQuestions(g)
    assert.equal(g.phase, 2, sid + ' deve ir para Encontros')
    for (let k = 0; k < 6; k++) {
      g = apply(g, g.turn, { a: 'next' }); g = drainQuestions(g)
    }
    assert.equal(g.phase, 3, sid + ' deve ir para Mito')
    for (const p of g.players) {
      p.stats.Vida = Math.max(p.stats.Vida, 20)
      p.stats.Sanidade = Math.max(p.stats.Sanidade, 20)
    }
    for (let k = 0; k < 6; k++) {
      const seat = g.turn
      for (let d = 0; d < 2; d++) {
        g = apply(g, seat, { a: 'myth' })
        if (g.story) g = resolveStory(g, { passTests: true })
        else g = drainQuestions(g)
        if (g.status !== 'game') break
      }
      if (g.status !== 'game') break
      g = apply(g, seat, { a: 'next' }); g = drainQuestions(g)
      if (g.status !== 'game') break
    }
    assert.ok(g.round >= 2 || g.status !== 'game', sid + ' deve avançar para Rodada 2 ou finalizar')
  }
})

test('Bloco C.2 · Cenários Base 6p (Azathoth, Banquete, Véu, Ecos) · códice, escala 6p, Acerto, vitórias e derrotas', () => {
  // Azathoth
  {
    let g = start6('approach_of_azathoth', true, false)
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'markers' })
    g.track.Perdição = 3
    g = apply(g, 0, { a: 'chapter', step: 'early', spot: view(g, 0).leaderStreets[0] })
    const blue = g.tokens.find(t => t.chapter === 4 && t.secret === 'Azul')
    const red = g.tokens.find(t => t.chapter === 4 && t.secret === 'Vermelho')
    g.players[0].spot = blue.spot
    g = apply(g, 0, { a: 'chapter', step: 'reveal', id: blue.id })
    // Os cultistas de #6 podem empatar entre investigadores do mesmo espaço e pedir a escolha de quem engajam
    g = drainQuestions(g)
    for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    // Múltiplos jogadores no epicentro ao revelar vermelho -> recuo individual
    g.players[0].spot = red.spot; g.players[1].spot = red.spot; g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'reveal', id: red.id })
    g = drainQuestions(g)
    // Vitória #6 -> #7
    g.track.Pistas = 5; g.players[0].spot = g.ritualSpot; g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'ritual' })
    g.track.Pistas = 3; g.players[0].spot = g.epicenter; g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'protect' })
    assert.equal(g.status, 'Vitória')
    // Futuro (#5 -> #8/#9): derrota Caos Cego
    let gf = start6('approach_of_azathoth', true, false)
    gf.track.Perdição = 7
    gf = apply(gf, 0, { a: 'chapter', step: 'early', spot: view(gf, 0).leaderStreets[0] })
    gf = apply(gf, 0, { a: 'chapter', step: 'future' })
    gf.track.Perdição = 12
    gf = apply(gf, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
    assert.equal(gf.status, 'Derrota')
    assert.match(gf.ending, /Caos Cego/)
  }

  // Banquete para Umôrdhoth (HP 6p = 8 + 4*6 = 32)
  {
    let g = start6('feast_for_umordhoth', true, false)
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'banquet10' })
    g.track.Perdição = 8
    g = apply(g, 0, { a: 'chapter', step: 'banquet11' })
    const um = view(g, 0).table.find(c => c.zone === 'Mapa' && /Umôrdhoth|19/.test(c.name))
    assert.equal(um.monster.hp, 32, 'Umôrdhoth deve ter 32 de vida para 6p')
    g.track.Perdição = 14
    g = apply(g, 0, { a: 'stat', board: true, key: 'Perdição', delta: 1 })
    assert.equal(g.status, 'Derrota')
  }

  // Véu do Crepúsculo (6 jogadores na Loja + traição + Carl Sanford)
  {
    let g = start6('veil_of_twilight', true, false)
    g.track.Pistas = 2
    g = apply(g, 0, { a: 'chapter', step: 'veil20', joiners: [0, 1, 2] })
    assert.equal(g.scenarioState.lodgeAllied, true)
    assert.equal(g.table.filter(c => c.zone === 'Mão' && view(g, c.owner).table.some(x => x.id === c.id && x.deck === 'pactos')).length >= 3, true)
    g.tokens.find(t => t.scar).healed = true
    g = apply(g, 0, { a: 'chapter', step: 'veil24Choice', choice: 'betray' })
    const serv = view(g, 0).table.find(c => c.zone === 'Mapa' && /28|Yog-Sothoth/.test(c.name))
    assert.ok(serv)
    assert.equal(serv.monster.hp, 2 + 2 * 6, 'Serviçal base 2 + 2*6 = 14 (sem cicatrizes abertas)')
  }

  // Ecos das Profundezas (Cthulhu HP 6p = 8 + 4*6 = 32)
  {
    let g = start6('echoes_of_the_deep', true, false)
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'echoes29' })
    g.track.Perdição = 4
    g = apply(g, 0, { a: 'chapter', step: 'echoes30' })
    g.track.Perdição = 9
    g = apply(g, 0, { a: 'chapter', step: 'echoes37' })
    const cth = view(g, 0).table.find(c => c.zone === 'Mapa' && /Cthulhu|40/.test(c.name))
    assert.equal(cth.monster.hp, 32, 'Cthulhu deve ter 32 de vida para 6p')
  }
})

test('Bloco C.3 · Noites em Arkham 6p (Tiros e Tsathoggua) · virtual targets, allyHarm, Ponte Erwin, escala 6p', () => {
  // Tiros: #44 -> #48 (Base Sheldon HP 6) e #49 (Fortaleza HP 24)
  {
    let g = start6('shots_in_the_dark', true, false)
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'shots41Flip' })
    g = drainQuestions(g)
    // Aliança O'Bannion -> #48 Bases Sheldon HP = initialCount (6)
    g.scenarioState.gangHorror = 0
    const sheldon = g.table.find(c => c.zone === 'Mapa' && /24600|23600|24700/.test(String(c.key)))
    assert.ok(sheldon)
    // Usar acceptShotsAlliance indiretamente derrotando monstro Sheldon com #43 em jogo
    sheldon.damage = 99
    g.players[0].spot = sheldon.spot; g.players[0].used = []; g.phase = 0; g.turn = 0
    g = apply(g, 0, { a: 'guided', name: 'Atacar', id: sheldon.id })
    g = forceTestResult(g, true)
    g = drainQuestions(g, q => q.options.find(([k]) => k === 'accept' || k === '0')?.[0] ?? q.options[0][0])
    assert.equal(g.scenarioState.fortressHp ?? (4 * g.initialCount), 24)
    assert.equal(view(g, 0).scenarioState.fortressHp, 24)
  }

  // Tsathoggua: #53 -> #59 (remove bridge_2) -> #60 (HP 32)
  {
    let g = start6('silence_of_tsathoggua', true, false)
    g.track.Perdição = 2
    g = apply(g, 0, { a: 'chapter', step: 'silence53Flip' })
    g.track.Perdição = 5
    g = apply(g, 0, { a: 'chapter', step: 'silence53Spawn59' })
    assert.ok(g.scenarioState.removedTiles.includes('bridge_2'))
    g.track.Perdição = 9
    g = apply(g, 0, { a: 'chapter', step: 'silence59Flip' })
    const ts = view(g, 0).table.find(c => c.zone === 'Mapa' && /Tsathoggua|60/.test(c.name))
    assert.equal(ts.monster.hp, 32, 'Tsathoggua deve ter 32 de vida para 6p')
  }
})

test('Bloco C.4 · Segredos da Ordem 6p (Obrigados, Lamento, Chave) · #147–#149, #161–#165, #159 whisper, #160', () => {
  // O Lamento dos Mortos: #147–#149 (onDeadPhylacteryCard via useCard discard!)
  {
    let g = start6('dead_cry_out', true, false)
    const tts = 78300 // Cidade dos Gugs
    const k = g.piles.arquivo.splice(g.piles.arquivo.findIndex(x => x.includes(String(tts)) || true), 0)[0]
    void k
    const realIdx = g.piles.arquivo.findIndex((_, ix) => {
      const probe = structuredClone(g)
      probe.table.push({ id: 'pf', key: g.piles.arquivo[ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
      return view(probe, 0).table.find(x => x.id === 'pf')?.name === String(DEAD_PHYLACTERY_CARDS[tts].number)
    })
    assert.ok(realIdx >= 0, 'Deve encontrar carta #147 no arquivo')
    const pfKey = g.piles.arquivo.splice(realIdx, 1)[0]
    // Caso 1: local errado -> devolve ao topo de underworld
    g.table.push({ id: 'pf-miss', key: pfKey, zone: 'Mão', owner: 0, side: 'front', encounter: 'Vale de Pnath' })
    g = apply(g, 0, { a: 'card', id: 'pf-miss', op: 'discard' })
    assert.equal(g.piles.underworld[0], pfKey, 'Filactério errado deve voltar ao topo do Mundo Subterrâneo')
    // Caso 2: local certo -> destrói filactério, dispara dead142Toll 6p e adiciona #144
    g.piles.underworld.shift()
    g.track.Pistas = 6
    g.table.push({ id: 'pf-hit', key: pfKey, zone: 'Mão', owner: 0, side: 'front', encounter: 'Cidade dos Gugs' })
    g = apply(g, 0, { a: 'card', id: 'pf-hit', op: 'discard' })
    g = drainQuestions(g, q => q.options.find(([v]) => v === 'clue')?.[0] ?? q.options[0][0])
    assert.equal(g.scenarioMarkers, 1)
    assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '144'), 'Deve adicionar #144 ao destruir filactério')
  }

  // A Chave e o Portal: #151 -> #152 + #161–#165 via useCard discard (6p adiciona #159!)
  {
    let g = start6('key_and_the_gate', true, false)
    g.players[0].spot = 'A Inominável'
    g.track.Pistas = 2
    g = apply(g, 0, { a: 'chapter', step: 'key151Find' })
    assert.equal(g.tokens.filter(t => t.elderNb).length, 5)
    // Simular encontro e descarte das 5 cartas #161–#165
    for (const [ttsStr, info] of Object.entries(KEY_ELDER_CARDS)) {
      const idx = g.piles[info.nb].findIndex((_, ix) => {
        const probe = structuredClone(g)
        probe.table.push({ id: 'ek', key: g.piles[info.nb][ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
        return view(probe, 0).table.find(x => x.id === 'ek')?.name === String(info.number)
      })
      assert.ok(idx >= 0, `Carta #${info.number} deve estar em ${info.nb}`)
      const ek = g.piles[info.nb].splice(idx, 1)[0]
      g.table.push({ id: 'ek-' + info.number, key: ek, zone: 'Mão', owner: 0, side: 'front', encounter: info.nb })
      g = apply(g, 0, { a: 'card', id: 'ek-' + info.number, op: 'discard' })
    }
    assert.equal(g.scenarioMarkers, 5)
    assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '157'), '1º Antigo adiciona #157')
    assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '159'), '6p adiciona #159 (não #158)')
    assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '153'), '3º Antigo adiciona #153')
    assert.ok(!view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '152'), '5º Antigo devolve #152')

    // keyWhisperCheck em #159 no dono (assento 0)
    g.phase = 0; g.turn = 0; g.players[0].used = []
    g = apply(g, 0, { a: 'action', name: 'Defender' })
    assert.ok(g.question && /Carta 159/.test(g.question.title))
    g = apply(g, 0, { a: 'answer', nonce: g.question.nonce, value: 'doom' })
    assert.equal(view(g, 0).scenarioState.whisperDoom, 1)
  }

  // Banquete #13–#17 via useCard discard também coberto em 6p
  {
    let g = start6('feast_for_umordhoth', true, false)
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'banquet10' })
    const info = Object.values(BANQUET_CLUE_CARDS)[0]
    const idx = g.piles[info.nb].findIndex((_, ix) => {
      const probe = structuredClone(g)
      probe.table.push({ id: 'bq', key: g.piles[info.nb][ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
      return view(probe, 0).table.find(x => x.id === 'bq')?.name === String(info.number)
    })
    assert.ok(idx >= 0)
    const bq = g.piles[info.nb].splice(idx, 1)[0]
    g.table.push({ id: 'bq-13', key: bq, zone: 'Mão', owner: 0, side: 'front', encounter: info.spot || 'Praça da Independência' })
    g = apply(g, 0, { a: 'card', id: 'bq-13', op: 'discard' })
    assert.ok(!g.tokens.some(t => t.banquetNb === info.nb))
  }
})

test('Bloco C.5 · Sob Ondas Tenebrosas 6p · correções #77 Acerto Determinação, #79 +$1, #88, #90 Luz Moribunda, Ithaqua #93–#101, R\'lyeh #113–#120', () => {
  // A Lanterna Fria: Acerto #77 (Determinação!), Acerto #79 (Determinação -1 + $1), #88 escolha espaço, #90 Luz Moribunda
  {
    let g = start6('the_pale_lantern', true, false)
    g.track.Pistas = 4
    g = apply(g, 0, { a: 'chapter', step: 'pale76Choose', branch: '77' })
    g.players[0].spot = 'Colégio Hall'; g.players[0].used = []
    g = apply(g, 0, { a: 'chapter', step: 'pale77Action' })
    g = forceTestResult(g, true)
    assert.equal(view(g, 0).table.find(c => c.zone === 'Códice' && c.name === '77').side, 'back')

    // Disparar Acerto de #77 verso -> deve pedir Determinação e aplicar perdição ao falhar
    g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    g = drainQuestions(g, q => q.options.find(([, l]) => /77/.test(l))?.[0] ?? q.options[0][0])
    const doomBefore77 = g.tokens.filter(t => t.type === 'Perdição').length
    // Refazer passo direto com falha para checar skill Determinação e perdição aplicada
    let g77 = start6('the_pale_lantern', true, false)
    g77.track.Pistas = 4
    g77 = apply(g77, 0, { a: 'chapter', step: 'pale76Choose', branch: '77' })
    g77.players[0].spot = 'Colégio Hall'; g77.players[0].used = []
    g77 = apply(g77, 0, { a: 'chapter', step: 'pale77Action' })
    g77 = forceTestResult(g77, true)
    g77.tokens = []
    g77.bag = [5]; g77.phase = 3; g77.turn = 0; g77.players[0].myth = 0
    g77 = apply(g77, 0, { a: 'myth' })
    // Selecionar Carta 77 no reckonOrder
    if (g77.question && /qual efeito resolver primeiro/.test(g77.question.title)) {
      const opt77 = g77.question.options.find(([, l]) => /77/.test(l))[0]
      g77 = apply(g77, g77.question.seat, { a: 'answer', nonce: g77.question.nonce, value: opt77 })
    }
    assert.equal(g77.test?.name, 'Carta 77 · Acerto')
    assert.equal(g77.roll.skill, 'Determinação', 'Acerto de #77 verso deve testar Determinação')
    g77 = forceTestResult(g77, false)
    g77 = drainQuestions(g77)
    assert.ok(g77.tokens.some(t => t.type === 'Perdição'), 'Falha em #77 Acerto deve colocar perdição')
    void doomBefore77

    // #77 Back -> #79 Frente e #82 -> Acerto #79 Frente concede +$1 e perdição ao falhar
    g.phase = 0; g.turn = 0; g.players[0].used = []; g.track.Pistas = 4
    g = apply(g, 0, { a: 'chapter', step: 'pale77BackAction' })
    g = drainQuestions(g)
    const cashBefore = g.players[0].stats.Dinheiro
    g.tokens = []
    g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    g = apply(g, 0, { a: 'myth' })
    if (g.question && /qual efeito resolver primeiro/.test(g.question.title)) {
      const opt79 = g.question.options.find(([, l]) => /79/.test(l))[0]
      g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, value: opt79 })
    }
    assert.equal(g.test?.name, 'Carta 79 · Acerto')
    assert.equal(g.roll.skill, 'Determinação')
    assert.equal(g.roll.mod, -1)
    g = forceTestResult(g, false)
    assert.equal(g.players[0].stats.Dinheiro, cashBefore + 1, 'Falha em #79 Frente Acerto deve dar +$1')
    assert.ok(g.tokens.some(t => t.type === 'Perdição'), 'Falha em #79 Frente Acerto deve pôr perdição')

    // #82 -> #90 (Luz Moribunda): sucesso transfere para investigador mais próximo; falha eleva Perdição para 8 e arquiva #90
    let g90 = start6('the_pale_lantern', true, false)
    g90.track.Pistas = 4
    g90 = apply(g90, 0, { a: 'chapter', step: 'pale76Choose', branch: '77' })
    g90.players[0].spot = 'Colégio Hall'; g90.players[0].used = []
    g90 = apply(g90, 0, { a: 'chapter', step: 'pale77Action' }); g90 = forceTestResult(g90, true)
    g90.players[0].used = []; g90 = apply(g90, 0, { a: 'chapter', step: 'pale77BackAction' }); g90 = drainQuestions(g90)
    g90.players[0].spot = 'Colégio Hall'; g90.players[0].used = []
    g90 = apply(g90, 0, { a: 'chapter', step: 'pale82Steal' }); g90 = forceTestResult(g90, true)
    // Derrotar portador (0) -> abre Carta 90 · Luz Moribunda
    g90.players[0].stats.Vida = 1
    g90 = apply(g90, 0, { a: 'stat', player: 0, key: 'Vida', delta: -1 })
    assert.equal(g90.test?.name, 'Carta 90 · Luz Moribunda')
    let g90Pass = structuredClone(g90)
    g90Pass = forceTestResult(g90Pass, true)
    assert.ok(view(g90Pass, 1).table.some(c => c.owner != null && c.name === '90') || g90Pass.table.some(c => c.owner != null && view(g90Pass, c.owner).table.some(x => x.id === c.id && x.name === '90')), 'Sucesso em Luz Moribunda transfere #90')
    let g90Fail = structuredClone(g90)
    g90Fail = forceTestResult(g90Fail, false)
    assert.ok(g90Fail.track.Perdição >= 8, 'Falha em Luz Moribunda eleva perdição para >= 8')
    assert.ok(!g90Fail.table.some(c => c.zone === 'Mão' && c.side === 'front' && view(g90Fail, c.owner ?? 0).table.some(x => x.id === c.id && x.name === '90')), 'Falha devolve #90 ao arquivo')

    // #88 Ajuda de Nodens: escolha de espaço + remove() limpa anomalia + devolve ficha em branco
    let g88 = start6('the_pale_lantern', true, false)
    const idx88 = g88.piles.arquivo.findIndex((_, ix) => {
      const probe = structuredClone(g88)
      probe.table.push({ id: 'p88', key: g88.piles.arquivo[ix], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
      return view(probe, 0).table.find(x => x.id === 'p88')?.name === '88'
    })
    g88.table.push({ id: 'c88', key: g88.piles.arquivo.splice(idx88, 1)[0], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
    g88 = apply(g88, 0, { a: 'chapter', step: 'pale88Choose', mode: 'nodens' })
    g88.drawn = [6, 6]
    g88.tokens = [{ id: 'd-a', type: 'Perdição', spot: 'Colégio Hall', angle: 0 }, { id: 'd-b', type: 'Perdição', spot: 'Docas do Rio', angle: 0 }]
    g88.bag = [5]; g88.phase = 3; g88.turn = 0; g88.players[0].myth = 0
    g88 = apply(g88, 0, { a: 'myth' })
    if (g88.question && /qual efeito resolver primeiro/.test(g88.question.title)) {
      const opt88 = g88.question.options.find(([, l]) => /88/.test(l))[0]
      g88 = apply(g88, g88.question.seat, { a: 'answer', nonce: g88.question.nonce, value: opt88 })
    }
    assert.ok(g88.question && /88/.test(g88.question.title))
    g88 = apply(g88, g88.question.seat, { a: 'answer', nonce: g88.question.nonce, value: 'use' })
    assert.ok(g88.question && /espaço/.test(g88.question.title), 'Com 2 espaços com perdição, #88 deve perguntar qual limpar')
    g88 = apply(g88, g88.question.seat, { a: 'answer', nonce: g88.question.nonce, value: 'Colégio Hall' })
    assert.ok(!g88.tokens.some(t => t.type === 'Perdição' && t.spot === 'Colégio Hall'))
    assert.ok(g88.tokens.some(t => t.type === 'Perdição' && t.spot === 'Docas do Rio'))
    assert.equal(g88.drawn.filter(x => x === 6).length, 0, 'Fichas em branco devem voltar ao repositório')
  }

  // Filhos de Ithaqua: Wendigo HP 6p = 4+2*6=16, #93/#94/#95 -> ithaquaChoosePath -> #100 -> vitória sem erro
  {
    let g = start6('ithaquas_children', true, false)
    const w = view(g, 0).table.find(c => c.zone === 'Mapa' && /104|Wendigo/.test(c.name))
    assert.equal(w.monster.hp, 16, 'Wendigo deve ter 16 de vida para 6p')
    // Colocar #94 no códice + 3 marcadores azuis virados para cima + 1 verde -> #94 → #100
    const addArch = (state, num) => {
      const ix = state.piles.arquivo.findIndex((_, k) => {
        const probe = structuredClone(state)
        probe.table.push({ id: 'pa', key: state.piles.arquivo[k], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
        return view(probe, 0).table.find(x => x.id === 'pa')?.name === String(num)
      })
      if (ix >= 0) state.table.push({ id: 'ca-' + num, key: state.piles.arquivo.splice(ix, 1)[0], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
    }
    addArch(g, 94)
    g.tokens.push(
      { id: 'ib1', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: 'Bar do Hibb', angle: 0 },
      { id: 'ib2', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: 'Praça da Independência', angle: 0 },
      { id: 'ib3', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: 'Cemitério', angle: 0 },
      { id: 'ig1', type: 'Verde', ithaquaColor: 'Verde', faceDown: false, spot: 'Estação Ferroviária', angle: 0 },
    )
    g = apply(g, 0, { a: 'chapter', step: 'ithaquaChoosePath', from: 94, target: 100 })
    assert.ok(view(g, 0).scenarioState.ithaquaSheetMarkers.Verde === 1, 'ithaquaSheetMarkers deve ser exposto em view()')
    assert.ok(view(g, 0).table.some(c => c.zone === 'Códice' && c.name === '100'))
    for (const tok of g.tokens.filter(t => t.ithaquaColor && !t.faceDown)) {
      g.players[0].spot = tok.spot; g.players[0].used = []; g.phase = 0; g.turn = 0
      g = apply(g, 0, { a: 'chapter', step: 'ithaquaFlipMarker' })
    }
    assert.equal(g.status, 'Vitória')
  }

  // Sonhos de R'lyeh: testar os 4 ramos (#117–#120) expandindo para 15 tiles
  for (const branch of [117, 118, 119, 120]) {
    let g = start6('dreams_of_rlyeh', true, false)
    assert.equal(mapOf(g, catalog).tiles.length, 11)
    g.track.Perdição = 4
    g = apply(g, 0, { a: 'chapter', step: 'rlyeh107Flip', branch })
    assert.equal(mapOf(g, catalog).tiles.length, 15, `Ramo #${branch} deve expandir para 15 tiles`)
    if (branch === 118) {
      let gNoFocus = structuredClone(g)
      gNoFocus.track.Perdição = 10
      gNoFocus = apply(gNoFocus, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
      assert.equal(gNoFocus.status, 'Derrota', 'Ramo #118 sem concentração deve resultar em Derrota automática')
      g.players[0].focus = ['Conhecimento']
    }
    g.track.Perdição = 10
    g = apply(g, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
    assert.ok(g.question && /10 perdições/.test(g.question.title), `Ramo #${branch} deve abrir rlyehFinalStand em 10 perdições`)
  }
})
