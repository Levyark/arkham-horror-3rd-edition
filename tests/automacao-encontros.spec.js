import {press} from './menus.js'
import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { catalog, lobby, join, apply } from '../server/engine.js'
import { store } from '../server/store.js'

const PORT = 4203
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = resolve('artifacts/playwright-automacao-encontros.sqlite')
const SHOT_DIR = resolve('artifacts/playwright-automacao-encontros')
mkdirSync(SHOT_DIR, { recursive: true })

const TOKENS = {}
let server

function makeGame(scenario, heroes, expanded = true) {
  const disallowed = ['bob-jenkins', 'nathaniel-cho']
  for (const h of heroes) {
    if (disallowed.includes(h)) throw new Error('Investigador proibido no teste: ' + h)
  }
  let g = lobby('TMP', scenario)
  heroes.forEach((_, idx) => join(g, 'P' + (idx + 1)))
  g.players.forEach((p, idx) => { p.hero = heroes[idx] })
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

function pullKey(g, tts) {
  const needle = String(tts)
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].findIndex(k => k.includes(needle))
    if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
  }
  for (const d of Object.keys(g.discards || {})) {
    const idx = g.discards[d].findIndex(k => k.includes(needle))
    if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
  }
  return 'tts-' + tts
}

function seedRoom(s, code, game, name = 'MesaE2E') {
  const token = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(token).digest('hex')
  game.code = code
  const room = { game, keys: [digest] }
  s.save(room, game)
  TOKENS[code] = { code, token, name }
}

async function openSeededRoom(page, code) {
  const errors = { console: [], page: [], http: [] }
  page.on('console', msg => { if (msg.type() === 'error') errors.console.push(msg.text()) })
  page.on('pageerror', err => errors.page.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) errors.http.push(`${res.status()} ${res.url()}`)
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(({ code, entry }) => {
    localStorage.setItem('player', entry.name)
    localStorage.setItem('rooms', JSON.stringify({ [code]: entry }))
    localStorage.setItem('figures', 'off')
    localStorage.setItem('motion', 'off')
  }, { code, entry: TOKENS[code] })

  await page.goto(`${BASE_URL}/?e2e=1#${code}`)
  await expect(page.locator('#world canvas')).toBeVisible({ timeout: 15000 })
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

  // 1. bound_to_serve · A Casa da Bruxa (modo: escolha, tts 94100)
  {
    const g = makeGame('bound_to_serve', ['agnes-baker', 'calvin-wright'])
    g.phase = 2; g.turn = 0; g.players[0].spot = 'A Casa da Bruxa'; g.players[0].encounter = false
    const key = pullKey(g, 94100)
    g.table.push({ id: 'pw-94100', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'A Casa da Bruxa' })
    seedRoom(s, 'AABB000001', g)
  }

  // 2. silence_of_tsathoggua · Anomalia Yuggoth Emergente (tts 28100)
  {
    const g = makeGame('silence_of_tsathoggua', ['calvin-wright', 'daniela-reyes'])
    g.phase = 2; g.turn = 0; g.players[0].spot = 'Biblioteca Orne'; g.players[0].encounter = false
    const key = pullKey(g, 28100)
    g.table.push({ id: 'pw-28100', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Biblioteca Orne', encounterDoom: 1 })
    seedRoom(s, 'AABB000002', g)
  }

  // 3. bound_to_serve · A Vedra Botica de Magia (tts 101100 spellShop com altCost Fatigado)
  {
    const g = makeGame('bound_to_serve', ['agnes-baker', 'calvin-wright'])
    g.phase = 2; g.turn = 0; g.players[0].spot = 'A Vedra Botica de Magia'; g.players[0].encounter = false
    g.players[0].stats.Dinheiro = 5
    const key = pullKey(g, 101100)
    g.table.push({ id: 'pw-101100', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'A Vedra Botica de Magia' })
    seedRoom(s, 'AABB000003', g)
  }

  // 4. dreams_of_rlyeh · #113 automático em 10 perdições
  {
    let g = makeGame('dreams_of_rlyeh', ['rex-murphy', 'daniela-reyes'])
    g.track.Perdição = 4
    g = apply(g, 0, { a: 'chapter', step: 'rlyeh107Flip', branch: 117 })
    g.track.Perdição = 7
    g = apply(g, 0, { a: 'chapter', step: 'rlyehSpawnDoomCard' })
    g.track.Perdição = 9
    seedRoom(s, 'AABB000004', g)
  }

  // 5. shots_in_the_dark · #52 allyHarm com Amuleto da Mamãe
  {
    let g = makeGame('shots_in_the_dark', ['daniela-reyes', 'calvin-wright'])
    g.track.Pistas = 3
    g = apply(g, 0, { a: 'chapter', step: 'shots41Flip' })
    while (g.question) {
      g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: '0' }) })
    }
    g.track.Perdição = 6
    g = apply(g, 0, { a: 'chapter', step: 'shots41Back' })
    const allyKey = g.piles.aliados.find(k => k.includes('aliados')) || g.piles.aliados[0]
    g.piles.aliados.splice(g.piles.aliados.indexOf(allyKey), 1)
    g.table.push({ id: 'pw-ally', key: allyKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
    g.players[0].assets = [...g.players[0].assets, 'Amuleto da Mamãe']
    g.table.filter(c => c.zone === 'Mapa').forEach(c => { c.spot = 'Cemitério' })
    const cult = g.piles.monstros.find(k => /23400|23500|23800|23900|24000|24100|24200|24300|24400|24500|24600|24700|24800/.test(String(k))) || g.piles.monstros[0]
    if (cult) {
      g.piles.monstros.splice(g.piles.monstros.indexOf(cult), 1)
      g.table.push({ id: 'pw-hum', key: cult, zone: 'Mapa', owner: null, side: 'front', spot: g.players[0].spot, damage: 0, engaged: null, exhausted: false })
    }
    g.bag = [5]; g.phase = 3; g.turn = 0; g.players[0].myth = 0
    seedRoom(s, 'AABB000005', g)
  }

  s.close()

  server = spawn(process.execPath, ['server/main.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: 'pipe',
  })
  await new Promise((resolveReady, reject) => {
    const timer = setTimeout(() => reject(new Error('Servidor não iniciou na porta ' + PORT)), 10000)
    server.stdout.on('data', chunk => {
      if (String(chunk).includes(String(PORT))) { clearTimeout(timer); resolveReady() }
    })
    server.on('exit', code => { clearTimeout(timer); reject(new Error('Servidor encerrou: ' + code)) })
  })
})

test.afterAll(() => {
  server?.kill()
})

test('1. bound_to_serve · A Casa da Bruxa (modo escolha) abre newsPick e resolve escolha', async ({ page }) => {
  const errors = await openSeededRoom(page, 'AABB000001')
  await page.locator('[data-cmd="encounter"]').click()
  await expect(page.locator('#modal [data-cmd="story"]')).toBeVisible()
  await page.locator('#modal [data-cmd="story"]').click()

  await expect(page.locator('#modal .storyReader')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('#modal .storyReader h3')).toContainText('Escolha uma opção')
  await expect(page.locator('#modal [data-cmd="storyChoice"][data-v="opt3"]')).toBeVisible()
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-casa-da-bruxa.png') })

  await page.locator('#modal [data-cmd="storyChoice"][data-v="opt3"]').click()
  await expect(page.locator('#modal [data-cmd="storyChoice"][data-v="test"]')).toBeVisible()
  expectClean(errors)
})

test('2. silence_of_tsathoggua · Anomalia Yuggoth Emergente exibe faixa impressa e fluxo guiado', async ({ page }) => {
  const errors = await openSeededRoom(page, 'AABB000002')
  await expect(page.locator('#turnBox [data-cmd="encounter"]')).toBeVisible({ timeout: 15000 })
  await page.locator('[data-cmd="encounter"]').click()
  const band = page.locator('#modal .anomalyBand')
  await expect(band).toBeVisible()
  await expect(band).toContainText('0–1')
  await expect(band).not.toContainText('Fora das faixas impressas')
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-yuggoth-anomalia.png') })

  await page.locator('#modal [data-cmd="story"]').click()
  await expect(page.locator('#modal .storyReader')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('#modal [data-cmd="storyChoice"][data-v="pay"]')).toContainText('$2')
  expectClean(errors)
})

test('3. A Vedra Botica de Magia · spellShop exibe imagens, preços e altCost fora do <label>', async ({ page }) => {
  const errors = await openSeededRoom(page, 'AABB000003')
  await page.locator('[data-cmd="encounter"]').click()
  await page.locator('#modal [data-cmd="story"]').click()

  const items = page.locator('#modal .spellItem')
  await expect(items).toHaveCount(3)
  await expect(page.locator('#modal .spellItem img[data-card][src^="data:"]')).toHaveCount(3, { timeout: 10000 })

  const imgCheck = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('#modal .spellItem img[data-card]')]
    const nested = [...document.querySelectorAll('#modal label.spellPick [data-cmd="storySpellAlt"]')].length
    return {
      allLoaded: imgs.every(el => el.complete && el.naturalWidth > 0),
      nestedAltButtons: nested,
      altButtons: document.querySelectorAll('#modal .spellItem [data-cmd="storySpellAlt"]').length,
    }
  })
  expect(imgCheck.allLoaded, 'Todas as miniaturas de feitiços devem carregar').toBe(true)
  expect(imgCheck.nestedAltButtons, 'storySpellAlt não deve ficar dentro de <label>').toBe(0)
  expect(imgCheck.altButtons).toBe(3)

  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '03-vedra-botica-feiticos.png') })

  await page.locator('#modal .spellItem [data-cmd="storySpellAlt"]').first().click()
  await page.waitForTimeout(300)
  await expect(page.locator('#modal .storyReader')).toHaveCount(0)
  expectClean(errors)
})

test("4. dreams_of_rlyeh · alerta proativo >= 8 perdições e rlyehFinalStand automático em 10", async ({ page }) => {
  const errors = await openSeededRoom(page, 'AABB000004')
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('#modal .cautionText')).toContainText('Perigo iminente')
  await page.locator('[data-cmd="close"]').click()

  await press(page.locator('[data-cmd="stat"][data-v="board|Perdição|1"]'))
  await expect(page.locator('#modal')).toContainText('Carta 113 · 10 perdições!', { timeout: 10000 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '04-rlyeh-final-stand.png') })
  expectClean(errors)
})

test('5. shots_in_the_dark · #52 abre modal allyHarm com opção Amuleto da Mamãe', async ({ page }) => {
  const errors = await openSeededRoom(page, 'AABB000005')
  await page.locator('[data-cmd="open"][data-v="myth"]').click()
  await page.locator('[data-cmd="myth"]').click()

  let sawModal = false
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(350)
    const modalText = await page.locator('#modal').textContent()
    if (modalText && /perdas nos aliados/.test(modalText)) {
      sawModal = true
      break
    }
    const allocBtn = page.locator('#modal [data-cmd="allocate"]:not([data-v="cancel"])').first()
    const pickBtn = page.locator('#modal [data-cmd="pick"]').first()
    if (await allocBtn.count()) {
      await allocBtn.click()
    } else if (await pickBtn.count()) {
      await pickBtn.click()
    } else {
      const decBtn = page.locator('[data-cmd="open"][data-v="decision"]')
      if (await decBtn.count()) await decBtn.click()
    }
  }
  expect(sawModal, 'Modal allyHarm (#52) deve abrir').toBe(true)
  await expect(page.locator('#modal')).toContainText('Amuleto da Mamãe')
  await page.screenshot({ path: resolve(SHOT_DIR, '05-shots-ally-harm.png') })
  expectClean(errors)
})
