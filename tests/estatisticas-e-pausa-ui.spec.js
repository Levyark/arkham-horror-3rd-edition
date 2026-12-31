import { test, expect } from 'playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const SHOT_DIR = resolve('artifacts/estatisticas')
mkdirSync(SHOT_DIR, { recursive: true })

test('Cronômetro pausável e painel completo de estatísticas no desktop e celular', async ({ page, baseURL }) => {
  const consoleErrors = []
  const pageErrors = []
  const badResponses = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  page.on('pageerror', e => pageErrors.push(e.message))
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) badResponses.push(`${r.status()} ${r.url()}`) })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(baseURL + '?e2e=1')

  // Criar sala e iniciar partida
  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await page.fill('#name', 'Investigador')
  await page.selectOption('#scenario', 'approach_of_azathoth')
  await page.locator('#connect button.primary').click()
  await expect(page.locator('.lobby h2').first()).toHaveText('Azathoth se Aproxima')
  await page.locator('[data-cmd="choose"][data-v="jenny-barnes"]').click()
  await page.locator('[data-cmd="start"]').click()
  await expect(page.locator('#top .round')).toBeVisible()

  // Esperar relógio andar ao menos 1s
  await expect.poll(() => page.locator('#top .round [data-clock]').textContent()).not.toBe('00:00:00')

  // Pausar pelo botão ⏸ no topo
  const pauseBtn = page.locator('#top .clockPause')
  await expect(pauseBtn).toBeVisible()
  await pauseBtn.click()
  await expect(pauseBtn).toHaveClass(/paused/)
  await expect(page.locator('#top .round')).toContainText('PAUSADO')
  const frozenAt = await page.locator('#top .round [data-clock]').textContent()
  await page.waitForTimeout(2200)
  expect(await page.locator('#top .round [data-clock]').textContent()).toBe(frozenAt)

  // Retomar pelo atalho P
  await page.keyboard.press('p')
  await expect(pauseBtn).not.toHaveClass(/paused/)
  await expect.poll(() => page.locator('#top .round [data-clock]').textContent()).not.toBe(frozenAt)

  // Executar algumas ações reais (Coletar recursos + Rolar dados) para popular estatísticas
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Coletar recursos"]').click()
  await page.waitForTimeout(300)
  await page.keyboard.press('r')
  await page.locator('#modal [data-cmd="roll"]').click()
  await page.locator('#modal [data-cmd="throw"]').click()
  await expect(page.locator('#modal .die').first()).toBeVisible()
  await page.locator('#modal [data-cmd="endRoll"]').click()
  await page.locator('#modal [data-cmd="close"]').click()

  // Abrir Estatísticas pelo atalho G e navegar pelas 6 abas
  await page.keyboard.press('g')
  const modal = page.locator('#modal')
  await expect(modal.locator('h2')).toHaveText('Estatísticas da partida')
  await expect(modal).toContainText(/Azathoth se Aproxima/i)
  await expect(modal).toContainText(/EM ANDAMENTO/i)
  await expect(modal).toContainText('Coletar recursos')
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-stats-resumo.png') })

  await modal.locator('[data-cmd="statsTab"][data-v="tempo"]').click()
  await expect(modal).toContainText('Tempo por fase')
  await expect(modal).toContainText('Pausas')
  await page.screenshot({ path: resolve(SHOT_DIR, '02-stats-tempo.png') })

  await modal.locator('[data-cmd="statsTab"][data-v="dados"]').click()
  await expect(modal).toContainText('Distribuição das faces dos dados')
  await page.screenshot({ path: resolve(SHOT_DIR, '03-stats-dados.png') })

  await modal.locator('[data-cmd="statsTab"][data-v="cartas"]').click()
  await expect(modal).toContainText('Cartas utilizadas na partida')

  await modal.locator('[data-cmd="statsTab"][data-v="combate"]').click()
  await expect(modal).toContainText('Monstros enfrentados')
  await expect(modal).toContainText('Locais mais visitados')

  await modal.locator('[data-cmd="statsTab"][data-v="jogadores"]').click()
  await expect(modal).toContainText('Jenny Barnes')
  await page.screenshot({ path: resolve(SHOT_DIR, '04-stats-jogadores.png') })

  // Conferir mobile 390x844 (painel e barra superior sem overflow)
  await page.setViewportSize({ width: 390, height: 844 })
  await modal.locator('[data-cmd="statsTab"][data-v="resumo"]').click()
  await page.waitForTimeout(200)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: resolve(SHOT_DIR, '05-stats-mobile.png') })

  await modal.locator('[data-cmd="close"]').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  // Encerrar com Vitória pelo painel Sala e confirmar botão Estatísticas no Códice pós-partida
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('#top [data-cmd="open"][data-v="admin"]').click()
  page.once('dialog', d => d.accept())
  await modal.locator('[data-cmd="finish"][data-v="Vitória"]').click()
  await expect(modal.locator('h2')).toContainText('Vitória')
  await expect(modal.locator('[data-cmd="open"][data-v="stats"]')).toBeVisible()
  await expect(page.locator('#top .clockPause')).toHaveCount(0)

  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
  expect(badResponses).toEqual([])
})
