import { press } from './menus.js'
import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { lobby, join, apply, view, catalog } from '../server/engine.js'
import { store } from '../server/store.js'
import { mapOf } from '../server/scenario.js'

const PORT = 4204
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = resolve('artifacts/playwright-playtest-extensivo.sqlite')
const SHOT_DIR = resolve('artifacts/playwright-playtest-extensivo')
mkdirSync(SHOT_DIR, { recursive: true })

const HEROES_6 = ['agnes-baker', 'calvin-wright', 'daniela-reyes', 'rex-murphy', 'stella-clark', 'silas-marsh']
const DISALLOWED = new Set(['bob-jenkins', 'nathaniel-cho'])
for (const h of HEROES_6) {
  if (DISALLOWED.has(h)) throw new Error('Investigador proibido no teste: ' + h)
}

const TOKENS = {}
let server

function makeGame6(scenario, expanded = true) {
  let g = lobby('TMP', scenario)
  for (let i = 0; i < 6; i++) join(g, 'P' + (i + 1))
  g.players.forEach((p, idx) => { p.hero = HEROES_6[idx]; p.choice = 0 })
  g = apply(g, 0, { a: 'start', expanded })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) {
      c.engaged = null
      c.exhausted = true
    }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  return g
}

function addArchive(g, num) {
  const ix = g.piles.arquivo.findIndex((_, k) => {
    const probe = structuredClone(g)
    probe.table.push({ id: 'pa', key: g.piles.arquivo[k], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
    return view(probe, 0).table.find(x => x.id === 'pa')?.name === String(num)
  })
  if (ix < 0) throw new Error('Carta de arquivo não encontrada: #' + num)
  g.table.push({ id: 'arch-' + num + '-' + Math.random().toString(36).slice(2, 6), key: g.piles.arquivo.splice(ix, 1)[0], zone: 'Códice', owner: null, spot: null, angle: 0, damage: 0, side: 'front' })
}

function pullExactKey(g, tts) {
  const needle = String(tts)
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].findIndex(k => k === 'tts-' + needle || k.endsWith('-' + needle))
    if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
  }
  for (const d of Object.keys(g.discards || {})) {
    const idx = g.discards[d].findIndex(k => k === 'tts-' + needle || k.endsWith('-' + needle))
    if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
  }
  return 'tts-' + needle
}

function seedRoom(s, code, game, name = 'P1') {
  const token = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(token).digest('hex')
  game.code = code
  s.save({ game, keys: [digest] }, game)
  TOKENS[code] = { code, token, name }
}

async function openSeededRoom(page, code, { figures = 'off', motion = 'off', scheduler = 'timer' } = {}) {
  page.removeAllListeners('console')
  page.removeAllListeners('pageerror')
  page.removeAllListeners('response')
  const errors = { console: [], page: [], http: [] }
  page.on('console', msg => { if (msg.type() === 'error') errors.console.push(msg.text()) })
  page.on('pageerror', err => errors.page.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) errors.http.push(`${res.status()} ${res.url()}`)
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(({ allTokens, figures, motion, scheduler }) => {
    localStorage.setItem('player', 'P1')
    localStorage.setItem('rooms', JSON.stringify(allTokens))
    localStorage.setItem('figures', figures)
    localStorage.setItem('motion', motion)
    localStorage.setItem('animationScheduler', scheduler)
  }, { allTokens: TOKENS, figures, motion, scheduler })

  await page.goto(`${BASE_URL}/?e2e=1&r=${code}#${code}`)
  await expect(page.locator('#world canvas')).toBeVisible({ timeout: 20000 })
  return errors
}

function expectClean(errors) {
  expect(errors.console, 'Erros de console').toEqual([])
  expect(errors.page, 'Erros de página').toEqual([])
  expect(errors.http, 'Respostas HTTP >= 400').toEqual([])
}

test.beforeAll(async () => {
  for (const suffix of ['', '-wal', '-shm']) rmSync(DB_PATH + suffix, { force: true })
  const s = store(DB_PATH)

  // === T1: approach_of_azathoth 6p eco + raf30 ===
  {
    const g = makeGame6('approach_of_azathoth')
    g.track.Pistas = 3
    g.track.Perdição = 7
    seedRoom(s, 'EE00000001', g)
  }

  // === T2a: feast_for_umordhoth 6p ===
  {
    const g = makeGame6('feast_for_umordhoth')
    g.track.Pistas = 3
    seedRoom(s, 'EE00000002', g)
  }
  // === T2b: veil_of_twilight 6p ===
  {
    const g = makeGame6('veil_of_twilight')
    g.track.Pistas = 2
    seedRoom(s, 'EE00000003', g)
  }
  // === T2c: echoes_of_the_deep 6p ===
  {
    const g = makeGame6('echoes_of_the_deep')
    g.track.Pistas = 3
    seedRoom(s, 'EE00000004', g)
  }
  // === T2d: shots_in_the_dark 6p com Base Sheldon (virtual target) ===
  {
    const g = makeGame6('shots_in_the_dark')
    g.track.Pistas = 1
    g.track.Perdição = 2
    addArchive(g, 48)
    g.table = g.table.filter(c => !(c.zone === 'Mapa' && c.spot === g.players[0].spot))
    g.tokens.push({ id: 'base-sh-1', type: 'Branco', sheldonBase: true, damage: 0, spot: g.players[0].spot, angle: 0 })
    seedRoom(s, 'EE00000005', g)
  }
  // === T2e: silence_of_tsathoggua 6p ===
  {
    const g = makeGame6('silence_of_tsathoggua')
    g.track.Perdição = 5
    seedRoom(s, 'EE00000006', g)
  }

  // === T3a: bound_to_serve 6p (#123 Vermelho -> bound123Discard) ===
  {
    let g = makeGame6('bound_to_serve')
    g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
    g = apply(g, 0, { a: 'chapter', step: 'bound121Clue' })
    g.scenarioState.appeal122 = 131
    g.track.Pistas = 0
    g.players[0].spot = 'Loja do Crepúsculo Prateado'
    g = apply(g, 0, { a: 'chapter', step: 'bound122Present' })
    while (g.question) {
      g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
    }
    g.players[0].spot = 'A Casa da Bruxa'
    g.players[0].used = []
    g.players[0].assets = ['Sangue de Bruxa', 'Mente Analítica']
    g.track.Pistas = 3
    g.phase = 0; g.turn = 0
    const sp1 = g.piles.feiticos.shift(), sp2 = g.piles.feiticos.shift()
    g.table.push({ id: 'b-sp1', key: sp1, zone: 'Mão', owner: 0, side: 'front' })
    g.table.push({ id: 'b-sp2', key: sp2, zone: 'Mão', owner: 0, side: 'front' })
    seedRoom(s, 'EE00000007', g)
  }
  // === T3b: dead_cry_out 6p (#136 resgate + #140 revelar) ===
  {
    const g = makeGame6('dead_cry_out')
    const b = g.table.find(c => c.zone === 'Mapa' && c.bystander)
    if (b) g.players[0].spot = b.spot
    g.track.Pistas = 4
    seedRoom(s, 'EE00000008', g)
  }
  // === T3c: key_and_the_gate 6p (#153 abre Mundo Subterrâneo 12 -> 14 tiles) ===
  {
    const g = makeGame6('key_and_the_gate')
    addArchive(g, 153)
    seedRoom(s, 'EE00000009', g)
  }

  // === T4a: tyrants_of_ruin 6p (#63 + #61 terrorResist) ===
  {
    const g = makeGame6('tyrants_of_ruin')
    g.track.Pistas = 2
    g.players[0].spot = 'Hospedaria Gilman'
    g.tokens.push({ id: 'tr-1', type: 'Terror', spot: 'shore', angle: 0 })
    seedRoom(s, 'EE00000010', g)
  }
  // === T4b: the_pale_lantern 6p (#77 Back Acerto de Contas Determinação) ===
  {
    let g = makeGame6('the_pale_lantern')
    g.track.Pistas = 4
    g = apply(g, 0, { a: 'chapter', step: 'pale76Choose', branch: '77' })
    const c77 = g.table.find(c => c.zone === 'Códice' && view(g, 0).table.some(v => v.id === c.id && v.name === '77'))
    c77.side = 'back'
    g.tokens = []
    g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    seedRoom(s, 'EE00000011', g)
  }
  // === T4c: ithaquas_children 6p (#94 -> #100 botão UI + ithaquaFlipMarker sem preview) ===
  {
    const g = makeGame6('ithaquas_children')
    addArchive(g, 94)
    g.tokens.push(
      { id: 'ib-d1', type: 'Perdição', spot: g.players[0].spot, angle: 0 },
      { id: 'ib-d2', type: 'Perdição', spot: g.players[0].spot, angle: 0 },
      { id: 'ib-d3', type: 'Perdição', spot: g.players[0].spot, angle: 0 },
      { id: 'ib1', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: g.players[0].spot, angle: 0 },
      { id: 'ib2', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: 'Praça da Independência', angle: 0 },
      { id: 'ib3', type: 'Azul', ithaquaColor: 'Azul', faceDown: false, spot: 'Cemitério', angle: 0 },
      { id: 'ig1', type: 'Verde', ithaquaColor: 'Verde', faceDown: false, spot: 'Estação Ferroviária', angle: 0 },
    )
    seedRoom(s, 'EE00000012', g)
  }
  // === T4d: dreams_of_rlyeh 6p (#107 11->15 tiles + #113–#116 em 10 perdições) ===
  {
    const g = makeGame6('dreams_of_rlyeh')
    g.track.Perdição = 4
    g.players[0].focus = ['Determinação']
    seedRoom(s, 'EE00000013', g)
  }

  // === T5a: A Casa da Bruxa (modo escolha, 94100) ===
  {
    const g = makeGame6('bound_to_serve')
    g.phase = 2; g.turn = 0; g.players[0].spot = 'A Casa da Bruxa'; g.players[0].encounter = false
    const key = pullExactKey(g, 94100)
    g.table.push({ id: 'e6-94100', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'A Casa da Bruxa' })
    seedRoom(s, 'EE00000014', g)
  }
  // === T5b: spellShop + spellTop (35300 em A Vedra Botica de Magia) ===
  {
    const g = makeGame6('bound_to_serve')
    g.phase = 2; g.turn = 0; g.players[0].spot = 'A Vedra Botica de Magia'; g.players[0].encounter = false
    g.players[0].stats.Dinheiro = 25
    const key = pullExactKey(g, 35300)
    g.table.push({ id: 'e6-35300', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'A Vedra Botica de Magia' })
    seedRoom(s, 'EE00000015', g)
  }
  // === T5c: Anomalia Yuggoth Emergente (28100 com imagem hidratada!) ===
  {
    const g = makeGame6('silence_of_tsathoggua')
    g.phase = 2; g.turn = 0; g.players[0].spot = 'Biblioteca Orne'; g.players[0].encounter = false
    const key = pullExactKey(g, 28100)
    g.table.push({ id: 'e6-28100', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Biblioteca Orne', encounterDoom: 1 })
    seedRoom(s, 'EE00000016', g)
  }
  // === T5d: Terror (970400) e Manchete ===
  {
    const g = makeGame6('ithaquas_children')
    g.phase = 2; g.turn = 0; g.players[0].spot = 'Manicômio de Arkham'; g.players[0].encounter = false
    g.tokens.push({ id: 't6-1', type: 'Terror', spot: 'centro', angle: 0 })
    const key = pullExactKey(g, 970400)
    g.table.push({ id: 'e6-970400', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Manicômio de Arkham', encounterTerror: 5, terrorNb: 'centro' })
    seedRoom(s, 'EE00000017', g)
  }

  s.close()

  server = spawn(process.execPath, ['server/main.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: 'pipe',
  })
  await new Promise((resolveReady, reject) => {
    const timer = setTimeout(() => reject(new Error('Servidor não iniciou na porta ' + PORT)), 12000)
    server.stdout.on('data', chunk => {
      if (String(chunk).includes(String(PORT))) { clearTimeout(timer); resolveReady() }
    })
    server.on('exit', code => { clearTimeout(timer); reject(new Error('Servidor encerrou: ' + code)) })
  })
})

test.afterAll(() => {
  server?.kill()
})

test('1. 6p eco + raf30 · Azathoth (#4/#5->#8), barra de ações, proficiências, yield/undo/findCard', async ({ page }) => {
  const errors = await openSeededRoom(page, 'EE00000001', { figures: 'eco', motion: 'on', scheduler: 'raf30' })
  await expect(page.locator('#top .avatar')).toHaveCount(6)
  await expect(page.locator('#actionBar .actionChip')).toHaveCount(8)
  await expect(page.locator('.skillPanel .skillBox')).toHaveCount(5)
  // Aguardar todas as 6 miniaturas 3D eco carregarem
  await expect.poll(
    () => page.evaluate(() => ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'].every(k => !!window.__arkhamTest?.figure?.(k))),
    { timeout: 15000 }
  ).toBe(true)
  // Testar Buscar carta
  await page.locator('[data-cmd="open"][data-v="findCard"]').click()
  await page.fill('#cardQuery', 'Abençoado')
  await page.locator('#modal [data-cmd="retrieve"]').first().click()
  // Botão Desfazer fica pronto
  await expect(page.locator('.undoTop.ready')).toBeVisible()
  // Passar a vez abre seletor e transfere turno
  await page.locator('[data-cmd="yieldTurn"][data-v="pick"]').click()
  await page.locator('#modal [data-cmd="yieldTurn"]').first().click()
  await expect(page.locator('#modal[open]')).toHaveCount(0)
  // Abrir Códice e preparar O Futuro (#5 -> #8)
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="markers"]').click()
  await page.locator('[data-cmd="close"]').click()
  await page.waitForTimeout(1000)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-6p-eco-azathoth.png') })
  expectClean(errors)
})

test('2. Cenários Base + Noites em Arkham 6p · Banquete, Véu, Ecos, Tiros (virtual target!) e Tsathoggua', async ({ page }) => {
  // Banquete
  let errors = await openSeededRoom(page, 'EE00000002')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="banquet10"]').click()
  await expect(page.locator('#modal')).toContainText('Umôrdhoth')
  expectClean(errors)

  // Véu (6 checkboxes lodgeJoin)
  errors = await openSeededRoom(page, 'EE00000003')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('#modal [name="lodgeJoin"]')).toHaveCount(6)
  await page.locator('#modal [name="lodgeJoin"]').first().check()
  await page.locator('[data-cmd="chapter"][data-v="veil20"]').click()
  await expect(page.locator('#modal')).toContainText('24')
  expectClean(errors)

  // Ecos
  errors = await openSeededRoom(page, 'EE00000004')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="echoes29"]').click()
  await expect(page.locator('#modal')).toContainText('Na reserva · 4')
  expectClean(errors)

  // Tiros: shots41Flip + chip flutuante Atacar contra alvo virtual Base Sheldon!
  errors = await openSeededRoom(page, 'EE00000005')
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Atacar"]').click()
  await expect(page.locator('#modal')).toContainText('Preparar · Atacar', { timeout: 10000 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-shots-virtual-attack-6p.png') })
  await page.locator('[data-cmd="cancelPlan"]').click()
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="shots41Flip"]').click()
  await expect(page.locator('#modal')).toContainText('Mais uma Faísca')
  expectClean(errors)

  // Tsathoggua: silence53Flip -> silence53Spawn59 (10 -> 9 tiles)
  errors = await openSeededRoom(page, 'EE00000006')
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '10')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="silence53Flip"]').click()
  await page.locator('[data-cmd="chapter"][data-v="silence53Spawn59"]').click()
  await page.locator('[data-cmd="close"]').click()
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '9', { timeout: 10000 })
  expectClean(errors)
})

test('3. Segredos da Ordem 6p · Obrigados (#123 modal), Lamento (#136) e Chave (#153 12->14 tiles)', async ({ page }) => {
  // Obrigados
  let errors = await openSeededRoom(page, 'EE00000007')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="bound123Deal:Vermelho"]').click()
  await expect(page.locator('#modal')).toContainText('Carta 123 (Vermelho)', { timeout: 10000 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '03-bound-123-6p.png') })
  expectClean(errors)

  // Lamento
  errors = await openSeededRoom(page, 'EE00000008')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="dead136Rescue"]').click()
  await expect(page.locator('#modal')).toContainText('Espectadores · 2')
  expectClean(errors)

  // Chave (12 -> 14 tiles)
  errors = await openSeededRoom(page, 'EE00000009')
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '12')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="key153Open"]').click()
  await page.locator('[data-cmd="close"]').click()
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '14', { timeout: 10000 })
  await page.waitForTimeout(800)
  await page.screenshot({ path: resolve(SHOT_DIR, '04-key-153-underworld-6p.png') })
  expectClean(errors)
})

test("4. Sob Ondas Tenebrosas 6p · Tiranos (#61/#63), Lanterna (#77 Determinação), Ithaqua (#94->#100!) e R'lyeh", async ({ page }) => {
  // Tiranos
  let errors = await openSeededRoom(page, 'EE00000010')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="tyrants63Flip"]').click()
  await expect(page.locator('#modal')).toContainText('Baralho de investigações · 4')
  await expect(page.locator('[data-cmd="chapter"][data-v="terrorResist"]')).toBeVisible()
  expectClean(errors)

  // Lanterna Fria: #77 Back Acerto de Contas -> Determinação
  errors = await openSeededRoom(page, 'EE00000011')
  await page.locator('[data-cmd="open"][data-v="myth"]').click()
  await page.locator('[data-cmd="myth"]').click()
  for (let k = 0; k < 5; k++) {
    await page.waitForTimeout(250)
    const txt = (await page.locator('#modal').textContent()) || ''
    if (/qual efeito resolver primeiro/.test(txt)) {
      const opt77 = page.locator('#modal [data-cmd="pick"]', { hasText: '77' }).first()
      if (await opt77.count()) { await opt77.click(); continue }
    }
    if (/Carta 77 · Acerto/.test(txt) && /Determinação/.test(txt)) break
  }
  await expect(page.locator('#modal')).toContainText('Carta 77 · Acerto')
  await expect(page.locator('#modal')).toContainText('Determinação')
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '06-pale-lantern-reckoning-6p.png') })
  await page.locator('#modal [data-cmd="resolve"]').first().click()
  expectClean(errors)

  // Ithaqua: clicar novo botão ithaquaChoosePath:94:100 e depois ithaquaFlipMarker sem erro de preview()!
  errors = await openSeededRoom(page, 'EE00000012')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  const chooseBtn = page.locator('[data-cmd="chapter"][data-v="ithaquaChoosePath:94:100"]')
  await expect(chooseBtn).toBeVisible()
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '05-ithaqua-choose-path-6p.png') })
  await chooseBtn.click()
  await expect(page.locator('#modal [data-cmd="chapter"][data-v="ithaquaFlipMarker"]')).toBeVisible({ timeout: 10000 })
  await page.locator('#modal [data-cmd="chapter"][data-v="ithaquaFlipMarker"]').click()
  expectClean(errors)

  // R'lyeh: #107 11->15 tiles + #113 em 10 perdições
  errors = await openSeededRoom(page, 'EE00000013')
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '11')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="rlyeh107Flip"]').click()
  await page.locator('[data-cmd="close"]').click()
  await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '15', { timeout: 10000 })
  for (let k = 0; k < 6; k++) await press(page.locator('[data-cmd="stat"][data-v="board|Perdição|1"]'))
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await page.locator('[data-cmd="chapter"][data-v="rlyehSpawnDoomCard"]').click()
  await expect(page.locator('#modal')).toContainText('10 perdições!', { timeout: 10000 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '07-rlyeh-final-6p.png') })
  expectClean(errors)
})

test('5. Encontros & Manchetes 6p · modo escolha, spellShop/spellTop e Anomalia hidratada', async ({ page }) => {
  // modo: escolha (A Casa da Bruxa)
  let errors = await openSeededRoom(page, 'EE00000014')
  await press(page.locator('[data-cmd="encounter"]'))
  await page.locator('#modal [data-cmd="story"]').click()
  await expect(page.locator('#modal .storyReader h3')).toContainText('Escolha uma opção')
  await expect(page.locator('#modal [data-cmd="storyChoice"][data-v="opt3"]')).toBeVisible()
  expectClean(errors)

  // spellShop + spellTop
  errors = await openSeededRoom(page, 'EE00000015')
  await press(page.locator('[data-cmd="encounter"]'))
  await page.locator('#modal [data-cmd="story"]').click()
  await expect(page.locator('#modal .spellItem img[data-card][src^="data:"]')).toHaveCount(3, { timeout: 10000 })
  await page.locator('#modal .spellItem input[name="acquireSpell"]').first().check()
  await page.locator('#modal [data-cmd="storySpellShop"]').click()
  await expect(page.locator('#modal .storyReader')).toContainText('topo')
  await page.locator('#modal [data-cmd="storyChoice"]').first().click()
  expectClean(errors)

  // Anomalia Yuggoth Emergente com imagem hidratada ANTES do screenshot
  errors = await openSeededRoom(page, 'EE00000016')
  await press(page.locator('[data-cmd="encounter"]'))
  await page.locator('#modal [data-cmd="story"]').click()
  await expect(page.locator('#modal .storyReader img[data-card][src^="data:"]')).toHaveCount(1, { timeout: 10000 })
  const imgOk = await page.evaluate(() => {
    const img = document.querySelector('#modal .storyReader img[data-card]')
    return !!img && img.complete && img.naturalWidth > 0
  })
  expect(imgOk, 'Imagem da anomalia deve estar carregada antes da captura').toBe(true)
  await page.screenshot({ path: resolve(SHOT_DIR, '08-encounters-6p-ui.png') })
  expectClean(errors)

  // Terror 970400
  errors = await openSeededRoom(page, 'EE00000017')
  await press(page.locator('[data-cmd="encounter"]'))
  await page.locator('#modal [data-cmd="story"]').click()
  await expect(page.locator('#modal .storyReader')).toBeVisible()
  await expect(page.locator('#modal .storyReader')).toContainText('3 danos')
  expectClean(errors)
})
