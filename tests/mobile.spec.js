import { test, expect } from 'playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { store } from '../server/store.js'
import { apply } from '../server/engine.js'

const PORT = 4202
const BASE_URL = `http://127.0.0.1:${PORT}`
const DB_PATH = 'artifacts/playwright-mobile.sqlite'
const SHOT_DIR = resolve('artifacts/playwright-mobile')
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

async function auditLayout(page, label) {
  return page.evaluate((lbl) => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const overflowX = document.documentElement.scrollWidth - vw
    const world = document.getElementById('world')
    const box = sel => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return null
      return { sel, x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const overlaps = (a, b) => a && b && a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y
    const wItems = ['.camera', '#unstable', '#actionBar', '#last'].map(box).filter(Boolean)
    const collisions = []
    for (let i = 0; i < wItems.length; i++) {
      for (let j = i + 1; j < wItems.length; j++) {
        if (overlaps(wItems[i], wItems[j])) collisions.push([wItems[i].sel, wItems[j].sel])
      }
    }
    return { label: lbl, vw, vh, scrollWidth: document.documentElement.scrollWidth, overflowX, worldBox: world ? box('#world') : null, worldItems: wItems, collisions }
  }, label)
}

test('Auditoria móvel · 390x844 retrato, solo multi-investigador e 844x390 paisagem', async ({ page }) => {
  const consoleErrors = []
  const pageErrors = []
  const badResponses = []
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
  page.on('pageerror', err => pageErrors.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`${res.status()} ${res.url()}`)
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(BASE_URL + '?e2e=1')
  await page.waitForTimeout(300)
  const report = []
  report.push(await auditLayout(page, 'home-390'))
  await page.screenshot({ path: resolve(SHOT_DIR, '01-home-390.png') })

  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await page.fill('#name', 'Celular')
  await page.selectOption('#scenario', 'approach_of_azathoth')
  await page.locator('#connect button.primary').click()
  await expect(page.locator('.lobby h2').first()).toHaveText('Azathoth se Aproxima')
  // Estritamente sem bob-jenkins e sem nathaniel-cho
  await page.locator('[data-cmd="choose"][data-v="jenny-barnes"]').click()
  // Adicionar 2º investigador solo (Agnes Baker)
  await page.locator('[data-cmd="addSeat"]').click()
  await expect(page.locator('.multiSeatBar')).toContainText('2/5')
  await page.locator('[data-cmd="choose"][data-v="agnes-baker"]').click()
  await page.waitForTimeout(250)
  report.push(await auditLayout(page, 'lobby-390'))
  await page.screenshot({ path: resolve(SHOT_DIR, '02-lobby-390.png'), fullPage: true })

  await page.locator('[data-cmd="start"]').click()
  await expect(page.locator('#top .brand')).toContainText('Azathoth')
  const canvas = page.locator('#world canvas')
  await expect(canvas).toHaveAttribute('data-tiles', '12', { timeout: 15000 })
  await page.waitForTimeout(1000)

  // Garantir assento 0 (Jenny Barnes) antes de testar barra flutuante
  await page.locator('[data-cmd="switchSeat"][data-v="0"]').first().click()
  await page.waitForTimeout(300)
  report.push(await auditLayout(page, 'game-top-390'))
  await page.screenshot({ path: resolve(SHOT_DIR, '03-game-top-390.png') })

  // 1) Bug "Voltar" e "Lançar dados" a partir da barra flutuante #actionBar
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').click()
  if (await page.locator('#modal h2').textContent().then(t => /fora das regras/i.test(t || ''))) {
    await page.locator('#modal [data-cmd="acceptRule"]').click()
  }
  await expect(page.locator('#modal h2')).toContainText('Preparar · Defender')
  await page.locator('#modal [data-cmd="cancelPlan"]').click()
  await expect(page.locator('#modal')).not.toHaveAttribute('open', '')

  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').click()
  if (await page.locator('#modal h2').textContent().then(t => /fora das regras/i.test(t || ''))) {
    await page.locator('#modal [data-cmd="acceptRule"]').click()
  }
  await expect(page.locator('#modal h2')).toContainText('Preparar · Defender')
  await page.locator('#modal [data-cmd="throw"]').click()
  await expect(page.locator('#modal h2')).toContainText('Teste · Defender')
  await page.locator('#modal [data-cmd="resolve"]').first().click()
  await page.waitForTimeout(300)
  if (await page.locator('#modal[open]').count()) await page.locator('[data-cmd="close"]').click()

  // 2) Bug Desfazer cinza no 2º investigador solo + "Assumir a vez agora"
  await page.locator('#top [data-cmd="switchSeat"][data-v="1"]').click()
  await page.waitForTimeout(300)
  const undoBtn = page.locator('#top [data-cmd="undoTop"]')
  await expect(undoBtn).toBeEnabled()
  const assumeBtn = page.locator('#turnBox [data-cmd="yieldTurn"]')
  await expect(assumeBtn).toContainText('Assumir a vez agora')
  await page.screenshot({ path: resolve(SHOT_DIR, '09-multi-undo-390.png') })
  await assumeBtn.click()
  await page.waitForTimeout(300)
  await expect(page.locator('#turnBox')).toContainText('Vez de Celular · 2')

  // 3) Encerrar turno de Agnes (assento 1) deve alternar automaticamente para Jenny (assento 0)
  await page.locator('#turnBox [data-cmd="next"]').click()
  await page.waitForTimeout(400)
  await expect(page.locator('#side h3').first()).toHaveText('Jenny Barnes')

  // 4) Seed determinístico na fase do Mito (Explosão de Portais = 4) para validar .effectPreview antes/depois de visibilitychange
  const db = store(DB_PATH)
  let mythSession
  try {
    const { room, seat, token } = db.enter({ a: 'create', name: 'MitoPreview' })
    let g = room.game
    g.players[0].hero = 'jenny-barnes'
    g.players[0].choice = 0
    g = apply(g, 0, { a: 'start', expanded: false })
    for (const c of g.table) {
      if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    }
    while (g.question) {
      const q = g.question
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
    }
    g.phase = 3
    g.players[0].myth = 0
    g.bag = [4, 0, 4, 0]
    db.save(room, g)
    mythSession = { code: room.game.code, seat, token }
  } finally {
    db.close()
  }
  await page.evaluate(s => { localStorage.rooms = JSON.stringify({ [s.code]: s }) }, mythSession)
  await page.goto(BASE_URL + '/?e2e=1#' + mythSession.code)
  await page.reload()
  await expect(page.locator('#top .round')).toContainText('Mito')

  const canvasHasPixels = async () => page.evaluate(() => {
    const c = document.querySelector('#modal canvas.effectPreview[data-spot]')
    if (!c) return { exists: false, nonZero: 0 }
    const ctx = c.getContext('2d')
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    let nonZero = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] + data[i + 1] + data[i + 2] > 20 && data[i + 3] > 0) nonZero++
    }
    return { exists: true, nonZero }
  })

  await page.locator('[data-cmd="open"][data-v="myth"]').click()
  await expect(page.locator('#modal h2')).toContainText('Repositório do Mito')
  await page.locator('#modal [data-cmd="myth"]').click()
  await expect(page.locator('#modal canvas.effectPreview[data-spot]')).toHaveCount(1)
  const beforeVis = await canvasHasPixels()
  expect(beforeVis.exists, 'Prévia deve existir antes de minimizar').toBe(true)
  expect(beforeVis.nonZero, 'Prévia deve ter pixels renderizados antes de minimizar').toBeGreaterThan(200)

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(450)
  await expect(page.locator('#modal canvas.effectPreview[data-spot]')).toHaveCount(1)
  const afterVis = await canvasHasPixels()
  expect(afterVis.exists, 'Prévia deve existir após voltar do segundo plano').toBe(true)
  expect(afterVis.nonZero, 'Prévia deve ter pixels renderizados após voltar do segundo plano').toBeGreaterThan(200)

  await page.screenshot({ path: resolve(SHOT_DIR, '10-myth-preview-390.png') })
  if (await page.locator('#modal[open]').count()) await page.locator('[data-cmd="close"]').click()

  // 5) Paisagem (844x390)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(700)
  report.push(await auditLayout(page, 'game-844x390'))
  await page.screenshot({ path: resolve(SHOT_DIR, '08-game-844x390.png') })

  console.log('MOBILE_AUDIT=' + JSON.stringify(report, null, 2))
  for (const r of report) {
    expect(r.overflowX, `Overflow horizontal em ${r.label}`).toBeLessThanOrEqual(0)
    expect(r.collisions, `Colisões em ${r.label}`).toEqual([])
  }
  expect(consoleErrors, 'Erros de console').toEqual([])
  expect(pageErrors, 'Erros de página').toEqual([])
  expect(badResponses, 'Respostas HTTP >= 400').toEqual([])
})
