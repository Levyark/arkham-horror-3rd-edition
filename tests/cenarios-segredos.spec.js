import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const PORT = 4200
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = 'artifacts/playwright-cenarios-segredos.sqlite'
const SHOT_DIR = resolve('artifacts/playwright-cenarios-segredos')
mkdirSync(SHOT_DIR, { recursive: true })

let server

test.beforeAll(async () => {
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

const SCENARIOS = [
  { id: 'bound_to_serve', name: 'Obrigados a Servir', tiles: 14, hero: 'agatha-crane', shot: '01-obrigados' },
  { id: 'dead_cry_out', name: 'O Lamento dos Mortos', tiles: 15, hero: 'calvin-wright', shot: '02-lamento' },
]

for (const sc of SCENARIOS) {
  test(`Segredos da Ordem · ${sc.name} carrega mapa 3D, tiles especiais e códice`, async ({ page }) => {
    const consoleErrors = []
    const pageErrors = []
    const badResponses = []
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    page.on('pageerror', err => pageErrors.push(err.message))
    page.on('response', res => {
      if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`${res.status()} ${res.url()}`)
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(BASE_URL + '?e2e=1')
    await page.locator('[data-cmd="open"][data-v="create"]').click()
    await page.fill('#name', 'MesaSotO')
    await page.selectOption('#scenario', sc.id)
    await page.locator('#connect button.primary').click()

    await expect(page.locator('.lobby h2').first()).toHaveText(sc.name)
    // Investigador seguro (nunca Bob Jenkins ou Nathaniel Cho)
    await page.locator(`[data-cmd="choose"][data-v="${sc.hero}"]`).click()
    await page.locator('[data-cmd="start"]').click()

    await expect(page.locator('#top .brand')).toContainText(sc.name)
    const canvas = page.locator('#world canvas')
    await expect(canvas).toHaveAttribute('data-tiles', String(sc.tiles), { timeout: 15000 })
    await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: resolve(SHOT_DIR, `${sc.shot}-mesa.png`) })

    await page.locator('[data-cmd="open"][data-v="codex"]').click()
    await expect(page.locator('#modal h2')).toContainText(sc.name)
    await page.waitForTimeout(600)
    await page.screenshot({ path: resolve(SHOT_DIR, `${sc.shot}-codice.png`) })

    expect(consoleErrors, 'Erros de console').toEqual([])
    expect(pageErrors, 'Erros de página').toEqual([])
    expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
  })
}

test('Segredos da Ordem · A Chave e o Portal inicia com 12 tiles e adiciona Submundo/Portal (#153)', async ({ page }) => {
  const consoleErrors = []
  const pageErrors = []
  const badResponses = []
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
  page.on('pageerror', err => pageErrors.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`${res.status()} ${res.url()}`)
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(BASE_URL + '?e2e=1')
  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await page.fill('#name', 'MesaChave')
  await page.selectOption('#scenario', 'key_and_the_gate')
  await page.locator('#connect button.primary').click()

  await expect(page.locator('.lobby h2').first()).toHaveText('A Chave e o Portal')
  await page.locator('[data-cmd="choose"][data-v="rex-murphy"]').click()
  await page.locator('[data-cmd="start"]').click()

  await expect(page.locator('#top .brand')).toContainText('A Chave e o Portal')
  const canvas = page.locator('#world canvas')
  await expect(canvas).toHaveAttribute('data-tiles', '12', { timeout: 15000 })
  await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: resolve(SHOT_DIR, '03-chave-mesa.png') })

  // Adicionar carta #153 via Baralhos -> Arquivo e acionar abertura do Mundo Subterrâneo
  await page.locator('[data-cmd="open"][data-v="decks"]').click()
  await page.selectOption('#deck', 'arquivo')
  await page.fill('#find', '153')
  await page.locator('[data-cmd="fetch"]').click()
  await page.locator('[data-cmd="close"]').click()

  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('[data-cmd="chapter"][data-v="key153Open"]')).toBeVisible()
  await page.locator('[data-cmd="chapter"][data-v="key153Open"]').click()
  await page.locator('[data-cmd="close"]').click()
  await expect(canvas).toHaveAttribute('data-tiles', '14', { timeout: 10000 })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: resolve(SHOT_DIR, '03-chave-submundo.png') })

  expect(consoleErrors, 'Erros de console').toEqual([])
  expect(pageErrors, 'Erros de página').toEqual([])
  expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
})
