import { reveal } from './menus.js'
import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const PORT = 4199
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = 'artifacts/playwright-cenarios-noites.sqlite'
const SHOT_DIR = resolve('artifacts/playwright-cenarios-noites')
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

test('Noites em Arkham · Tiros na Escuridão carrega mapa 3D, fortalezas e códice', async ({ page }) => {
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
  await page.fill('#name', 'NoitesTiros')
  await page.selectOption('#scenario', 'shots_in_the_dark')
  await page.locator('#connect button.primary').click()

  await expect(page.locator('.lobby h2').first()).toHaveText('Tiros na Escuridão')
  // Investigador seguro (nunca Bob Jenkins ou Nathaniel Cho)
  await page.locator('[data-cmd="choose"][data-v="daniela-reyes"]').click()
  await page.locator('[data-cmd="start"]').click()

  await expect(page.locator('#top .brand')).toContainText('Tiros na Escuridão')
  const canvas = page.locator('#world canvas')
  await expect(canvas).toHaveAttribute('data-tiles', '11', { timeout: 15000 })
  await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-tiros-mesa.png') })

  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('#modal h2')).toContainText('Tiros na Escuridão')
  await expect(page.locator('#modal')).toContainText("O'Bannion: agressiva")
  await page.waitForTimeout(600)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-tiros-codice.png') })

  expect(consoleErrors, 'Erros de console').toEqual([])
  expect(pageErrors, 'Erros de página').toEqual([])
  expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
})

test('Noites em Arkham · O Silêncio de Tsathoggua carrega mapa 3D e remove Ponte Erwin (#59)', async ({ page }) => {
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
  await page.fill('#name', 'NoitesTsath')
  await page.selectOption('#scenario', 'silence_of_tsathoggua')
  await page.locator('#connect button.primary').click()

  await expect(page.locator('.lobby h2').first()).toHaveText('O Silêncio de Tsathoggua')
  // Investigador seguro (nunca Bob Jenkins ou Nathaniel Cho)
  await page.locator('[data-cmd="choose"][data-v="agnes-baker"]').click()
  await page.locator('[data-cmd="start"]').click()

  await expect(page.locator('#top .brand')).toContainText('O Silêncio de Tsathoggua')
  const canvas = page.locator('#world canvas')
  await expect(canvas).toHaveAttribute('data-tiles', '10', { timeout: 15000 })
  await expect(page.locator('#unstable img[src^="data:"]')).toHaveCount(1, { timeout: 10000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-tsathoggua-mesa.png') })

  // Aumentar Perdição para 5 via ficha do cenário e acionar #53 -> #59 (remove bridge_2)
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('#modal h2')).toContainText('O Silêncio de Tsathoggua')
  await page.locator('[data-cmd="close"]').click()
  const plusDoom = await reveal(page.locator('[data-cmd="stat"][data-v="board|Perdição|1"]'))
  await expect(plusDoom).toBeVisible()
  for (let k = 0; k < 5; k++) {
    await plusDoom.click()
    await page.waitForTimeout(100)
  }
  await page.locator('[data-cmd="open"][data-v="codex"]').click()
  await expect(page.locator('[data-cmd="chapter"][data-v="silence53Flip"]')).toBeVisible()
  await page.locator('[data-cmd="chapter"][data-v="silence53Flip"]').click()
  await expect(page.locator('[data-cmd="chapter"][data-v="silence53Spawn59"]')).toBeVisible()
  await page.locator('[data-cmd="chapter"][data-v="silence53Spawn59"]').click()
  await page.locator('[data-cmd="close"]').click()
  await expect(canvas).toHaveAttribute('data-tiles', '9', { timeout: 10000 })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-tsathoggua-ponte-removida.png') })

  expect(consoleErrors, 'Erros de console').toEqual([])
  expect(pageErrors, 'Erros de página').toEqual([])
  expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
})
