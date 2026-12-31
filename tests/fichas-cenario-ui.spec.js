import { test, expect } from 'playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const SHOT_DIR = resolve('artifacts/fichas-cenario')
mkdirSync(SHOT_DIR, { recursive: true })

async function waitLoadedSheets(scope, expectedCount = 2) {
  const imgs = scope.locator('.scenarioSheets img.scenarioSheetImg')
  await expect(imgs).toHaveCount(expectedCount)
  await expect.poll(async () => {
    const info = await imgs.evaluateAll(list => list.map(i => ({
      complete: i.complete,
      w: i.naturalWidth,
      h: i.naturalHeight,
      src: i.getAttribute('src') || '',
      alt: i.getAttribute('alt') || '',
    })))
    return info.length === expectedCount && info.every(i => i.complete && i.w > 500 && i.h > 400) ? info : null
  }).not.toBeNull()
  return imgs.evaluateAll(list => list.map(i => ({ src: i.getAttribute('src'), alt: i.getAttribute('alt'), w: i.naturalWidth, h: i.naturalHeight })))
}

test('Fichas de cenário (frente e verso) ao selecionar no Criar partida e no Lobby', async ({ browser, baseURL }) => {
  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctxA.newPage()
  const guest = await ctxB.newPage()

  const consoleErrors = []
  const pageErrors = []
  const badResponses = []
  for (const p of [page, guest]) {
    p.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    p.on('pageerror', e => pageErrors.push(e.message))
    p.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) badResponses.push(`${r.status()} ${r.url()}`) })
  }

  await page.goto(baseURL)

  // Modal "Entrar em partida" continua compacto (sem fichas)
  await page.locator('[data-cmd="open"][data-v="join"]').click()
  await expect(page.locator('#modal h2')).toHaveText('Entrar em partida')
  const joinBox = await page.locator('#modal').boundingBox()
  expect(joinBox.width).toBeLessThanOrEqual(460)
  await expect(page.locator('#modal .scenarioSheets')).toHaveCount(0)
  await page.locator('#modal [data-cmd="close"]').click()

  // Modal "Criar partida privada" mostra frente e verso do cenário padrão imediatamente
  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await expect(page.locator('#modal h2')).toHaveText('Criar partida privada')
  const azathoth = await waitLoadedSheets(page.locator('#modal'))
  expect(azathoth.map(i => i.src)).toEqual([
    expect.stringMatching(/tts-40403-Face\.webp$/),
    expect.stringMatching(/tts-40403-Back\.webp$/),
  ])
  expect(azathoth.map(i => i.alt)).toEqual([
    expect.stringContaining('Frente da ficha de cenário · Azathoth se Aproxima'),
    expect.stringContaining('Verso da ficha de cenário · Azathoth se Aproxima'),
  ])
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '01-create-azathoth.png') })

  // Digitar nome e trocar cenário atualiza frente e verso sem perder o nome
  await page.fill('#name', 'Host Teste')
  await page.selectOption('#scenario', 'feast_for_umordhoth')
  const banquet = await waitLoadedSheets(page.locator('#modal'))
  expect(banquet.map(i => i.src)).toEqual([
    expect.stringMatching(/tts-40401-Face\.png$/),
    expect.stringMatching(/tts-40401-Back\.png$/),
  ])
  await expect(page.locator('#name')).toHaveValue('Host Teste')

  await page.selectOption('#scenario', 'dreams_of_rlyeh')
  const rlyeh = await waitLoadedSheets(page.locator('#modal'))
  expect(rlyeh.map(i => i.src)).toEqual([
    expect.stringMatching(/tts-59200-Face\.png$/),
    expect.stringMatching(/tts-59200-Back\.png$/),
  ])

  // Clicar na frente amplia em #sheetZoom, alterna para verso e Esc fecha só a ampliação
  await page.locator('#modal [data-cmd="scenarioSheet"][data-v="dreams_of_rlyeh|front"]').click()
  const zoom = page.locator('#sheetZoom')
  await expect(zoom).toHaveAttribute('open', '')
  await expect(zoom.locator('h2')).toContainText("Sonhos de R'lyeh · Frente")
  await expect(zoom.locator('img')).toHaveAttribute('src', /tts-59200-Face\.png$/)
  await zoom.locator('[data-sheet-side="back"]').click()
  await expect(zoom.locator('h2')).toContainText("Sonhos de R'lyeh · Verso")
  await expect(zoom.locator('img')).toHaveAttribute('src', /tts-59200-Back\.png$/)
  await page.waitForTimeout(350)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-zoom-verso.png') })
  await page.keyboard.press('Escape')
  await expect(zoom).not.toHaveAttribute('open', '')
  await expect(page.locator('#modal')).toHaveAttribute('open', '')
  await expect(page.locator('#name')).toHaveValue('Host Teste')
  await expect(page.locator('#scenario')).toHaveValue('dreams_of_rlyeh')

  // Criar sala -> Lobby exibe frente e verso de Sonhos de R'lyeh
  await page.locator('#connect button.primary').click()
  await expect(page.locator('.lobby h2').first()).toHaveText("Sonhos de R'lyeh")
  const lobbyRlyeh = await waitLoadedSheets(page.locator('.lobby'))
  expect(lobbyRlyeh.map(i => i.src)).toEqual([
    expect.stringMatching(/tts-59200-Face\.png$/),
    expect.stringMatching(/tts-59200-Back\.png$/),
  ])

  // 2º jogador entra e vê frente e verso do cenário atual
  const code = (await page.locator('.lobby header').textContent()).match(/Sala ([A-Z0-9]+)/)[1]
  await guest.goto(`${baseURL}/#${code}`)
  await expect(guest.locator('#modal h2')).toHaveText('Entrar em partida')
  await guest.fill('#name', 'Convidado')
  await guest.locator('#connect button.primary').click()
  await expect(guest.locator('.lobby h2').first()).toHaveText("Sonhos de R'lyeh")
  const guestRlyeh = await waitLoadedSheets(guest.locator('.lobby'))
  expect(guestRlyeh.map(i => i.src)).toEqual(lobbyRlyeh.map(i => i.src))

  // Host troca cenário no lobby -> ambas as abas atualizam frente e verso
  await page.selectOption('#lobbyScenario', 'veil_of_twilight')
  await expect(page.locator('.lobby h2').first()).toHaveText('Véu do Crepúsculo')
  await expect(guest.locator('.lobby h2').first()).toHaveText('Véu do Crepúsculo')
  const hostVeil = await waitLoadedSheets(page.locator('.lobby'))
  const guestVeil = await waitLoadedSheets(guest.locator('.lobby'))
  expect(hostVeil.map(i => i.src)).toEqual([
    expect.stringMatching(/tts-40402-Face\.png$/),
    expect.stringMatching(/tts-40402-Back\.png$/),
  ])
  expect(guestVeil.map(i => i.src)).toEqual(hostVeil.map(i => i.src))
  await page.screenshot({ path: resolve(SHOT_DIR, '03-lobby-veil.png') })

  // Responsivo: 390x844 sem rolagem horizontal no Lobby e no Criar partida
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(150)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: resolve(SHOT_DIR, '04-lobby-mobile.png'), fullPage: true })

  await guest.setViewportSize({ width: 390, height: 844 })
  await guest.goto(baseURL + '?menu')
  await guest.locator('[data-cmd="open"][data-v="create"]').click()
  await waitLoadedSheets(guest.locator('#modal'))
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await guest.waitForTimeout(350)
  await guest.screenshot({ path: resolve(SHOT_DIR, '05-create-mobile.png') })

  // Iniciar partida e conferir que a ficha de cenário dentro do Códice continua abrindo normalmente
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('[data-cmd="start"]').click()
  await expect(page.locator('#top .brand')).toContainText('Véu do Crepúsculo')
  await page.locator('#top [data-v="codex"]').click()
  await page.locator('#modal button[data-cmd="card"]').filter({ hasText: 'Véu do Crepúsculo' }).click()
  await expect.poll(() => page.locator('#modal .reader img.read').evaluate(i => i.naturalWidth)).toBeGreaterThan(500)

  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
  expect(badResponses).toEqual([])

  await ctxA.close()
  await ctxB.close()
})
