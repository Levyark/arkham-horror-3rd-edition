import { press } from './menus.js'
import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const PORT = 4201
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = 'artifacts/playwright-cenarios-ondas.sqlite'
const SHOT_DIR = resolve('artifacts/playwright-cenarios-ondas')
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
  { id: 'tyrants_of_ruin', name: 'Tiranos da Ruína', tiles: 18, hero: 'silas-marsh', shot: '01-tiranos', addTerror: true },
  { id: 'the_pale_lantern', name: 'A Lanterna Fria', tiles: 14, hero: 'stella-clark', shot: '02-lanterna' },
  { id: 'ithaquas_children', name: 'Filhos de Ithaqua', tiles: 21, hero: 'daniela-reyes', shot: '03-ithaqua' },
]

for (const sc of SCENARIOS) {
  test(`Sob Ondas Tenebrosas · ${sc.name} carrega mapa 3D, rotas de viagem e códice`, async ({ page }) => {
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
    await page.fill('#name', 'MesaUDW')
    await page.selectOption('#scenario', sc.id)
    await page.locator('#connect button.primary').click()

    await expect(page.locator('.lobby h2').first()).toHaveText(sc.name)
    // Estritamente sem bob-jenkins e sem nathaniel-cho
    await page.locator(`[data-cmd="choose"][data-v="${sc.hero}"]`).click()
    await page.locator('[data-cmd="start"]').click()

    await expect(page.locator('#top .brand')).toContainText(sc.name)
    const canvas = page.locator('#world canvas')
    await expect(canvas).toHaveAttribute('data-tiles', String(sc.tiles), { timeout: 15000 })
    await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })

    // Resolver eventual decisão inicial de investigador (ex.: A Trabalho de Stella Clark)
    if (sc.hero === 'stella-clark') {
      await page.locator('#mapPrompt').getByRole('button', { name: 'Passar' }).click()
      await expect(page.locator('#mapPrompt')).toHaveCount(0)
    }
    for (let k = 0; k < 5; k++) {
      const modalOpen = await page.locator('#modal[open]').count()
      if (!modalOpen) break
      const choiceBtn = page.locator('#modal button[data-cmd="pick"], #modal button[data-cmd="answer"]').first()
      if (await choiceBtn.count()) {
        await choiceBtn.click()
        await page.waitForTimeout(250)
      } else break
    }

    if (sc.addTerror) {
      await page.locator('[data-cmd="open"][data-v="tokens"]').click()
      await page.selectOption('#type', 'Terror')
      await page.locator('[data-cmd="token"]').click()
      await page.locator('[data-cmd="close"]').click()
    }

    await page.waitForTimeout(1600)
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

test("Sob Ondas Tenebrosas · Sonhos de R'lyeh inicia com 11 tiles e expande para 15 (#107 → #117–#120)", async ({ page }) => {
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
  await page.fill('#name', 'MesaRlyeh')
  await page.selectOption('#scenario', 'dreams_of_rlyeh')
  await page.locator('#connect button.primary').click()

  await expect(page.locator('.lobby h2').first()).toHaveText("Sonhos de R'lyeh")
  await page.locator('[data-cmd="choose"][data-v="rex-murphy"]').click()
  await page.locator('[data-cmd="start"]').click()

  await expect(page.locator('#top .brand')).toContainText("Sonhos de R'lyeh")
  const canvas = page.locator('#world canvas')
  await expect(canvas).toHaveAttribute('data-tiles', '11', { timeout: 15000 })
  await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
  await page.waitForTimeout(1600)
  await page.screenshot({ path: resolve(SHOT_DIR, '04-rlyeh-mesa.png') })

  // Somar 4 perdições na ficha do cenário para habilitar #107
  for (let i = 0; i < 4; i++) {
    await press(page.locator('[data-cmd="stat"][data-v="board|Perdição|1"]'))
  }
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('[data-cmd="chapter"][data-v="rlyeh107Flip"]')).toBeVisible()
  await page.locator('[data-cmd="chapter"][data-v="rlyeh107Flip"]').click()
  await page.locator('[data-cmd="close"]').click()

  await expect(canvas).toHaveAttribute('data-tiles', '15', { timeout: 10000 })
  await page.waitForTimeout(1600)
  await page.screenshot({ path: resolve(SHOT_DIR, '04-rlyeh-expandido.png') })

  expect(consoleErrors, 'Erros de console').toEqual([])
  expect(pageErrors, 'Erros de página').toEqual([])
  expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
})
