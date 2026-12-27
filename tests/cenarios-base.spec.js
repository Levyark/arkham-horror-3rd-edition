import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const PORT = 4198
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = 'artifacts/playwright-cenarios-base.sqlite'
const SHOT_DIR = resolve('artifacts/playwright-cenarios-base')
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
  { id: 'feast_for_umordhoth', name: 'Banquete para Umôrdhoth', tiles: 11, hero: 'daniela-reyes', shot: '01-banquete' },
  { id: 'veil_of_twilight', name: 'Véu do Crepúsculo', tiles: 10, hero: 'agatha-crane', shot: '02-veu' },
  { id: 'echoes_of_the_deep', name: 'Ecos das Profundezas', tiles: 11, hero: 'patrice-hathaway', shot: '03-ecos' },
]

for (const sc of SCENARIOS) {
  test(`Cenário base · ${sc.name} carrega mapa 3D, códice e zero erros`, async ({ page }) => {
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
    await page.fill('#name', 'MesaBase')
    await page.selectOption('#scenario', sc.id)
    await page.locator('#connect button.primary').click()

    await expect(page.locator('.lobby h2').first()).toHaveText(sc.name)
    // Selecionar investigador seguro (nunca Bob Jenkins ou Nathaniel Cho)
    await page.locator(`[data-cmd="choose"][data-v="${sc.hero}"]`).click()
    await page.locator('[data-cmd="start"]').click()

    await expect(page.locator('#top .brand')).toContainText(sc.name)
    const canvas = page.locator('#world canvas')
    await expect(canvas).toHaveAttribute('data-tiles', String(sc.tiles), { timeout: 15000 })
    await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: resolve(SHOT_DIR, `${sc.shot}-mesa.png`) })

    // Abrir Códice e validar cartas carregadas
    await page.locator('[data-cmd="open"][data-v="codex"]').click()
    await expect(page.locator('#modal h2')).toContainText(sc.name)
    await page.waitForTimeout(600)
    await page.screenshot({ path: resolve(SHOT_DIR, `${sc.shot}-codice.png`) })

    expect(consoleErrors, 'Erros de console').toEqual([])
    expect(pageErrors, 'Erros de página').toEqual([])
    expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
  })
}
