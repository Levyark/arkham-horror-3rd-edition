import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = process.cwd()
const PORT = 4217
const BASE = `http://127.0.0.1:${PORT}`
const PACK_ZIP = resolve(ROOT, 'artifacts/pacotes-artes/arkham-web-artes-essenciais.zip')
const SHOT_DIR = resolve(ROOT, 'artifacts/byoa-mp')

let srv, artDir, dbDir

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  artDir = mkdtempSync(join(tmpdir(), 'arkham-e2e-art-'))
  dbDir = mkdtempSync(join(tmpdir(), 'arkham-e2e-db-'))
  srv = spawn(process.execPath, [resolve(ROOT, 'server/main.js')], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(PORT),
      ARKHAM_DB: join(dbDir, 'e2e.sqlite'),
      AH_ART_ROOT: artDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('Servidor E2E não iniciou')), 10000)
    srv.stdout.on('data', d => { if (String(d).includes(String(PORT))) { clearTimeout(t); res() } })
    srv.on('exit', c => { clearTimeout(t); rej(new Error('Servidor E2E saiu: ' + c)) })
  })
})

test.afterAll(async () => {
  try { srv?.kill() } catch {}
  await new Promise(r => setTimeout(r, 300))
  try { rmSync(artDir, { recursive: true, force: true }) } catch {}
  try { rmSync(dbDir, { recursive: true, force: true }) } catch {}
})

async function waitDialogSettled(page) {
  await page.locator('dialog[open]').waitFor({ state: 'visible' })
  await page.evaluate(async () => {
    const d = document.querySelector('dialog[open]')
    if (!d) return
    const anims = d.getAnimations({ subtree: true })
    await Promise.allSettled(anims.map(a => a.finished))
  })
  await expect.poll(async () => page.evaluate(() => {
    const d = document.querySelector('dialog[open]')
    return d ? getComputedStyle(d).opacity : '0'
  })).toBe('1')
}

test('BYOA · Boot limpo sem artes, upload real do ZIP essencial e carregamento instantâneo', async ({ page }) => {
  test.setTimeout(180000)
  expect(existsSync(PACK_ZIP), 'Execute python -X utf8 tools/empacotar_artes.py antes deste teste').toBeTruthy()
  const { mkdirSync } = await import('node:fs')
  mkdirSync(SHOT_DIR, { recursive: true })

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(BASE)

  // 1. Confirma cartão de configuração com 0 artes
  await expect(page.locator('.homeHub')).toContainText('Nenhuma arte enviada ainda')
  await page.screenshot({ path: join(SHOT_DIR, '01-home-sem-artes.png'), fullPage: false })

  // 2. Abre Guia "Como começar"
  await page.getByRole('button', { name: /Como começar/i }).click()
  await expect(page.locator('dialog h2')).toContainText('Como começar')
  await waitDialogSettled(page)
  await page.screenshot({ path: join(SHOT_DIR, '02-guia-3-passos.png') })
  await page.getByRole('button', { name: /Ir para Gerenciar Artes/i }).click()

  // 3. Envia o ZIP REAL gerado com nossas artes locais do Arkham
  await expect(page.locator('dialog h2')).toContainText('Gerenciar Artes')
  await page.setInputFiles('#artZipInput', PACK_ZIP)
  await expect(page.locator('dialog .setupHero h3')).toContainText('100%', { timeout: 120000 })
  await waitDialogSettled(page)
  await page.screenshot({ path: join(SHOT_DIR, '03-artes-100pct.png') })

  // 4. Fecha e confere cobertura essencial 100% na Home e imagens carregadas sem reiniciar servidor
  await page.getByRole('button', { name: /Fechar/i }).click()
  await expect(page.locator('.homeHub')).toContainText('Prontas!')
  await page.screenshot({ path: join(SHOT_DIR, '04-home-com-artes.png') })

  // 5. Verifica que as fichas de cenário (frente e verso) e retratos carregam com naturalWidth > 0
  await page.getByRole('button', { name: 'Criar partida' }).click()
  await page.locator('#createScenarioPreview img').first().waitFor({ state: 'visible', timeout: 10000 })
  const imgsOk = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#createScenarioPreview img')]
    await Promise.all(imgs.map(im => im.complete ? null : new Promise(r => { im.onload = r; im.onerror = r })))
    return imgs.length >= 2 && imgs.every(im => im.naturalWidth > 0)
  })
  expect(imgsOk).toBeTruthy()
})

test('Multiplayer nativo · Jogar com Amigos, QR Code e reconexão 1-clique em partida ativa', async ({ browser }) => {
  test.setTimeout(60000)
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const friendCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const hostPage = await hostCtx.newPage()
  const friendPage = await friendCtx.newPage()

  try {
    // Anfitrião cria sala
    await hostPage.goto(BASE)
    await hostPage.getByRole('button', { name: 'Criar partida' }).click()
    await hostPage.fill('#name', 'HostE2E')
    await hostPage.getByRole('button', { name: 'Criar sala' }).click()
    await hostPage.waitForSelector('.lobby')
    const roomCode = (await hostPage.url()).split('#')[1]
    expect(roomCode).toMatch(/^[A-F0-9]{10}$/)

    // Amigo entra na sala
    await friendPage.goto(`${BASE}/#${roomCode}`)
    await friendPage.fill('#name', 'AmigoE2E')
    await friendPage.getByRole('button', { name: 'Entrar', exact: true }).click()
    await friendPage.waitForSelector('.lobby')
    await expect(hostPage.locator('.lobby')).toContainText('AmigoE2E')

    // Anfitrião abre modal Jogar com Amigos e verifica QR Code / LAN
    await hostPage.getByRole('button', { name: /Amigos/i }).click()
    await expect(hostPage.locator('dialog h2')).toContainText('Jogar com Amigos')
    await waitDialogSettled(hostPage)
    await hostPage.screenshot({ path: join(SHOT_DIR, '05-jogar-com-amigos.png') })
    await hostPage.getByRole('button', { name: /Fechar/i }).click()

    // Anfitrião inicia a partida
    await hostPage.getByRole('button', { name: 'Iniciar partida' }).click()
    await hostPage.waitForSelector('#world', { timeout: 15000 })
    await friendPage.waitForSelector('#world', { timeout: 15000 })

    // Simula amigo perdendo localStorage (como quando muda o link trycloudflare!)
    await friendPage.evaluate(() => localStorage.clear())
    await friendPage.goto(BASE)
    await friendPage.getByRole('button', { name: 'Continuar partida' }).click()
    await expect(friendPage.locator('dialog')).toContainText('Ainda não há salas neste navegador')

    // Anfitrião abre Sala -> Jogar com Amigos -> Reconectar Amigos -> Gera link
    await hostPage.getByRole('button', { name: 'Sala' }).click()
    await hostPage.getByRole('button', { name: /Jogar com Amigos/i }).click()
    await hostPage.getByRole('button', { name: /Reconectar Amigos/i }).click()
    const rejoinBtns = hostPage.locator('[data-setup="rejoin"]')
    await rejoinBtns.nth(1).click()
    const rejoinUrl = await hostPage.locator('.rejoinResult .linkBox code').textContent()
    expect(rejoinUrl).toContain(`#rejoin=${roomCode}:`)
    await expect(hostPage.locator('.rejoinResult svg.qrSvg')).toBeVisible()
    await hostPage.screenshot({ path: join(SHOT_DIR, '06-reconectar-amigos.png') })

    // Amigo abre o link de reconexão e cai direto na partida ativa!
    await friendPage.goto(rejoinUrl.trim())
    await friendPage.waitForSelector('#world', { timeout: 15000 })
    await expect(friendPage.locator('#top')).toContainText('AmigoE2E')
  } finally {
    await hostCtx.close()
    await friendCtx.close()
  }
})

test('Mobile (390×844) · Home Hub, Gerenciar Artes e Jogar com Amigos sem overflow horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(BASE)
  await page.waitForSelector('.homeHub')
  const ovHome = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(ovHome).toBeLessThanOrEqual(1)
  await page.screenshot({ path: join(SHOT_DIR, '07-mobile-home.png') })

  await page.getByRole('button', { name: /Gerenciar Artes/i }).click()
  await page.waitForSelector('.setupView')
  await waitDialogSettled(page)
  const ovAssets = await page.evaluate(() => {
    const d = document.querySelector('dialog')
    return d.scrollWidth - d.clientWidth
  })
  expect(ovAssets).toBeLessThanOrEqual(1)
  await page.screenshot({ path: join(SHOT_DIR, '08-mobile-artes.png') })
  await page.getByRole('button', { name: /Fechar/i }).click()

  await page.getByRole('button', { name: /Jogar com Amigos/i }).click()
  await page.waitForSelector('.setupView')
  await waitDialogSettled(page)
  const ovFriends = await page.evaluate(() => {
    const d = document.querySelector('dialog')
    return d.scrollWidth - d.clientWidth
  })
  expect(ovFriends).toBeLessThanOrEqual(1)
  await page.screenshot({ path: join(SHOT_DIR, '09-mobile-amigos.png') })
})
