import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import net from 'node:net'
import { lobby, join, apply, catalog } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = process.cwd()
const AGENT_DIR = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular')
const DB_PATH = resolve(AGENT_DIR, 'db/touch-drag.sqlite')
const SHOT_DIR = resolve(AGENT_DIR, 'shots')
const REPORT_DIR = resolve(AGENT_DIR, 'report')
mkdirSync(SHOT_DIR, { recursive: true })
mkdirSync(REPORT_DIR, { recursive: true })

const HEROES_6 = ['agnes-baker', 'tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley', 'rex-murphy']
const NAMES_6 = ['Clara', 'Bruno', 'Helena', 'Lucas', 'Sofia', 'Mateus']

async function isPortFree(port, host = '127.0.0.1') {
  return new Promise(res => {
    const srv = net.createServer()
    srv.once('error', () => res(false))
    srv.once('listening', () => srv.close(() => res(true)))
    srv.listen(port, host)
  })
}

async function waitHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return true } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw new Error('Timeout HTTP ' + url)
}

function seed() {
  for (const sfx of ['', '-wal', '-shm']) rmSync(DB_PATH + sfx, { force: true })
  const s = store(DB_PATH)
  const sessions = {}
  const makeRoom = code => {
    let g = lobby(code, 'approach_of_azathoth')
    for (let i = 0; i < 6; i++) join(g, NAMES_6[i])
    g.players.forEach((p, idx) => { p.hero = HEROES_6[idx]; p.choice = 0 })
    g = apply(g, 0, { a: 'start', expanded: true })
    for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    while (g.question) { const q = g.question; g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) }) }
    g.players[0].stats.Dinheiro = 6
    const startSpot = g.players[0].spot
    const adj = (catalog.adjacent[startSpot] || [])[0] || 'Botica de Curiosidades'
    const token = randomBytes(32).toString('hex')
    const keys = [createHash('sha256').update(token).digest('hex')]
    for (let i = 1; i < 6; i++) keys.push(createHash('sha256').update(randomBytes(32)).digest('hex'))
    g.code = code
    s.save({ game: g, keys }, g)
    sessions[code] = { code, token, seat: 0, name: NAMES_6[0] }
    return { startSpot, adj }
  }
  try {
    const info = makeRoom('C000000001')
    makeRoom('C000000002')
    makeRoom('C000000003')
    return { sessions, ...info }
  } finally {
    s.close()
  }
}

async function runAttempt(page, touch, startSpot, adj, attemptLabel, holdMs) {
  await page.evaluate(() => window.scrollTo(0, 0))
  // Switch to top view via UI Vista drawer
  const vistaMenuBtn = page.locator('[data-cmd="menu"][data-v="view"]')
  await vistaMenuBtn.tap()
  await page.waitForTimeout(150)
  await page.locator('[data-cmd="view"][data-v="top"]').tap()
  await page.waitForTimeout(250)
  await page.evaluate(() => window.__arkhamTest?.settled?.())
  await page.waitForTimeout(450)

  const coords = await page.evaluate(({ targetSpot }) => {
    const t = window.__arkhamTest
    if (!t) return { error: 'sem __arkhamTest' }
    const origin = t.piece('p0')
    const finish = t.project(targetSpot)
    return { origin, finish }
  }, { targetSpot: adj })

  const beforeSpot = await page.locator('#side small').first().innerText().catch(() => '')
  const beforeShot = `shots/touch-${attemptLabel}-before.png`
  await page.screenshot({ path: resolve(AGENT_DIR, beforeShot) })

  if (!coords.origin || !coords.finish) {
    return { attemptLabel, holdMs, coords, error: 'Coordenadas nulas' }
  }

  // Send real touch sequence via CDP
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(coords.origin.x), y: Math.round(coords.origin.y), id: 1 }] })
  if (holdMs > 0) await page.waitForTimeout(holdMs)
  const noticeDuringHold = await page.locator('#notice').innerText().catch(() => '')
  // Interpolate move so pointermove fires reliably
  const steps = holdMs > 0 ? 6 : 2
  for (let i = 1; i <= steps; i++) {
    const x = Math.round(coords.origin.x + (coords.finish.x - coords.origin.x) * (i / steps))
    const y = Math.round(coords.origin.y + (coords.finish.y - coords.origin.y) * (i / steps))
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] })
    await page.waitForTimeout(holdMs > 0 ? 45 : 15)
  }
  const duringShot = `shots/touch-${attemptLabel}-during.png`
  await page.screenshot({ path: resolve(AGENT_DIR, duringShot) })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(450)

  const modalOpen = await page.locator('#modal[open]').count()
  const modalTitle = modalOpen ? await page.locator('#modal h2').innerText().catch(() => '') : ''
  let confirmedMove = false
  if (modalOpen && /Confirmar|fora das regras/i.test(modalTitle)) {
    const acceptBtn = page.locator('#modal [data-cmd="acceptRule"]')
    if (await acceptBtn.isVisible().catch(() => false)) {
      await acceptBtn.tap()
      await page.waitForTimeout(400)
      confirmedMove = true
    }
  }
  const afterSpot = await page.locator('#side small').first().innerText().catch(() => '')
  const afterShot = `shots/touch-${attemptLabel}-after.png`
  await page.screenshot({ path: resolve(AGENT_DIR, afterShot) })

  return {
    attemptLabel, holdMs, startSpot, targetSpot: adj,
    origin: { x: Math.round(coords.origin.x), y: Math.round(coords.origin.y) },
    finish: { x: Math.round(coords.finish.x), y: Math.round(coords.finish.y) },
    noticeDuringHold,
    beforeSpot, afterSpot,
    modalOpen: !!modalOpen, modalTitle, confirmedMove,
    movedToTarget: afterSpot.includes(adj),
    shots: { beforeShot, duringShot, afterShot },
  }
}

async function main() {
  const PORT = 4415
  const HOST = '127.0.0.1'
  const BASE = `http://${HOST}:${PORT}`
  const { sessions, startSpot, adj } = seed()
  if (!(await isPortFree(PORT, HOST))) throw new Error(`Porta ${PORT} ocupada`)
  const env = { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }
  if (!existsSync(DB_PATH)) throw new Error('DB não criado')

  const proc = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env, stdio: 'pipe' })
  const out = { port: PORT, startSpot, adj, attempts: [], panOutside: null, errors: { console: [], page: [], network: [] }, cleanup: null }

  try {
    await waitHttp(BASE + '/')
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    page.on('console', m => { if (m.type() === 'error') out.errors.console.push(m.text()) })
    page.on('pageerror', e => out.errors.page.push(e.message))
    page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) out.errors.network.push(`${r.status()} ${r.url()}`) })

    const openRoom = async (code = 'C000000001') => {
      if (!page.url().startsWith(BASE)) await page.goto(BASE + '/?e2e', { waitUntil: 'domcontentloaded' })
      await page.evaluate(s => {
        localStorage.setItem('player', 'Clara')
        localStorage.setItem('rooms', JSON.stringify(s))
        localStorage.setItem('figures', 'eco')
        localStorage.setItem('quality', 'low')
        localStorage.setItem('motion', 'on')
      }, sessions)
      await page.goto(`${BASE}/?e2e&r=${code}&t=${Date.now()}#${code}`, { waitUntil: 'domcontentloaded' })
      await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
      await page.waitForFunction(() => Number(document.querySelector('canvas')?.dataset.loaded || 0) >= 12, { timeout: 25000 })
      await page.waitForTimeout(800)
    }

    const touch = await ctx.newCDPSession(page)

    // Attempt 1: Quick touch swipe on p0 (<380ms) — documents whether instant drag triggers pan or pawn move
    await openRoom('C000000001')
    out.attempts.push(await runAttempt(page, touch, startSpot, adj, 'quick-swipe', 0))

    // Attempt 2: Long-press (>=500ms) drag on p0 to adjacent spot — real mobile drag interaction
    await openRoom('C000000001')
    out.attempts.push(await runAttempt(page, touch, startSpot, adj, 'longpress-1', 520))

    // Attempt 3: Long-press reproduction / second attempt (fresh room C000000002)
    await openRoom('C000000002')
    out.attempts.push(await runAttempt(page, touch, startSpot, adj, 'longpress-2', 520))

    // Attempt 4: Pan camera outside miniature (empty space far from p0) on fresh room C000000003
    await openRoom('C000000003')
    await page.locator('[data-cmd="menu"][data-v="view"]').tap()
    await page.waitForTimeout(150)
    await page.locator('[data-cmd="view"][data-v="top"]').tap()
    await page.waitForTimeout(250)
    await page.evaluate(() => window.__arkhamTest?.settled?.())
    await page.waitForTimeout(450)
    const infoPan = await page.evaluate(() => {
      const c = document.querySelector('#world canvas').getBoundingClientRect()
      const p0 = window.__arkhamTest.piece('p0')
      // Choose an empty corner area inside #world well away from p0
      const startX = Math.round(c.left + c.width * 0.85)
      const startY = Math.round(c.top + c.height * 0.78)
      return { p0: { x: Math.round(p0.x), y: Math.round(p0.y) }, startX, startY, distFromP0: Math.round(Math.hypot(startX - p0.x, startY - p0.y)), canvasClip: { x: Math.round(c.x), y: Math.round(c.y), width: Math.round(c.width), height: Math.round(c.height) } }
    })
    const panBeforeSpot = await page.locator('#side small').first().innerText().catch(() => '')
    const panBeforePng = await page.screenshot({ clip: infoPan.canvasClip })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: infoPan.startX, y: infoPan.startY, id: 1 }] })
    for (let i = 1; i <= 6; i++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: infoPan.startX - i * 18, y: infoPan.startY - i * 10, id: 1 }] })
      await page.waitForTimeout(35)
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(450)
    const panAfterPng = await page.screenshot({ clip: infoPan.canvasClip })
    const panAfterSpot = await page.locator('#side small').first().innerText().catch(() => '')
    const panModalOpen = await page.locator('#modal[open]').count()
    const panShot = 'shots/touch-pan-outside-after.png'
    await page.screenshot({ path: resolve(AGENT_DIR, panShot) })
    out.panOutside = {
      ...infoPan,
      cameraMoved: Buffer.compare(panBeforePng, panAfterPng) !== 0,
      beforeSpot: panBeforeSpot,
      afterSpot: panAfterSpot,
      pawnStayed: panBeforeSpot === panAfterSpot,
      modalOpened: !!panModalOpen,
      shot: panShot,
    }

    await ctx.close()
    await browser.close()
  } finally {
    proc.kill('SIGTERM')
    await new Promise(r => setTimeout(r, 400))
    if (!proc.killed) proc.kill('SIGKILL')
    out.cleanup = { pid: proc.pid, port: PORT, portFreeAfterExit: await isPortFree(PORT, HOST) }
  }
  writeFileSync(resolve(REPORT_DIR, 'touch-drag-results.json'), JSON.stringify(out, null, 2), 'utf8')
  console.log(JSON.stringify(out, null, 2))
}

main().catch(e => { console.error(e); process.exit(1) })
