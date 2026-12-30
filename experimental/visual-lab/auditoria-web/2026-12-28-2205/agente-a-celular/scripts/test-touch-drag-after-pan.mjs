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
const DB_PATH = resolve(AGENT_DIR, 'db/touch-drag2.sqlite')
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
    const info = makeRoom('D000000001')
    makeRoom('D000000002')
    return { sessions, ...info }
  } finally {
    s.close()
  }
}

async function main() {
  const PORT = 4415
  const HOST = '127.0.0.1'
  const BASE = `http://${HOST}:${PORT}`
  const { sessions, startSpot, adj } = seed()
  if (!(await isPortFree(PORT, HOST))) throw new Error(`Porta ${PORT} ocupada`)
  const env = { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }
  const proc = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env, stdio: 'pipe' })
  const out = { port: PORT, startSpot, adj, obstructionCheck: null, dragAfterPan: [], errors: [], cleanup: null }

  try {
    await waitHttp(BASE + '/')
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    page.on('console', m => { if (m.type() === 'error') out.errors.push('console: ' + m.text()) })
    page.on('pageerror', e => out.errors.push('page: ' + e.message))
    const touch = await ctx.newCDPSession(page)

    const openTop = async code => {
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
      await page.waitForTimeout(700)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.locator('[data-cmd="menu"][data-v="view"]').tap()
      await page.waitForTimeout(150)
      await page.locator('[data-cmd="view"][data-v="top"]').tap()
      await page.waitForTimeout(250)
      await page.evaluate(() => window.__arkhamTest?.settled?.())
      await page.waitForTimeout(400)
    }

    // 1) Confirm #unstable intercepts p0 in default top view
    await openTop('D000000001')
    out.obstructionCheck = await page.evaluate(target => {
      const p0 = window.__arkhamTest.piece('p0')
      const hit = document.elementFromPoint(p0.x, p0.y)
      const u = document.getElementById('unstable')?.getBoundingClientRect()
      const tabs = document.querySelector('#tray .tabs')
      const resBtn = tabs?.querySelector('[data-cmd="open"][data-v="resources"]')
      const rr = resBtn?.getBoundingClientRect()
      return {
        p0: { x: Math.round(p0.x), y: Math.round(p0.y) },
        hitTag: hit?.tagName,
        hitInsideUnstable: !!hit?.closest('#unstable'),
        unstableRect: u && { x: Math.round(u.left), y: Math.round(u.top), r: Math.round(u.right), b: Math.round(u.bottom) },
        targetSpot: target,
        resourcesBtnText: resBtn?.innerText?.trim(),
        resourcesBtnRight: rr && Math.round(rr.right),
        vw: window.innerWidth,
        resourcesBtnClipped: !!(rr && rr.right > window.innerWidth + 1),
      }
    }, adj)

    // 2) Pan camera right & down so p0 moves out from under #unstable, then test real touch long-press drag twice!
    for (const [label, code] of [['unobstructed-1', 'D000000001'], ['unobstructed-2', 'D000000002']]) {
      if (label === 'unobstructed-2') await openTop(code)
      // Pan camera using empty area at right (drag right-down so board shifts into open space)
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 460, id: 1 }] })
      for (let i = 1; i <= 6; i++) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 180 + i * 24, y: 460 + i * 16, id: 1 }] })
        await page.waitForTimeout(30)
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(450)
      await page.evaluate(() => window.__arkhamTest?.settled?.())
      await page.waitForTimeout(250)

      const pts = await page.evaluate(target => {
        const origin = window.__arkhamTest.piece('p0')
        const finish = window.__arkhamTest.project(target)
        const hitO = origin && document.elementFromPoint(origin.x, origin.y)
        const hitF = finish && document.elementFromPoint(finish.x, finish.y)
        return {
          origin: origin && { x: Math.round(origin.x), y: Math.round(origin.y) },
          finish: finish && { x: Math.round(finish.x), y: Math.round(finish.y) },
          originHitTag: hitO?.tagName,
          originIsCanvas: hitO?.tagName === 'CANVAS',
          finishHitTag: hitF?.tagName,
        }
      }, adj)

      const beforeSpot = await page.locator('#side small').first().innerText().catch(() => '')
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts.origin.x, y: pts.origin.y, id: 1 }] })
      await page.waitForTimeout(550)
      const noticeDuringHold = await page.locator('#notice').innerText().catch(() => '')
      for (let i = 1; i <= 6; i++) {
        const x = Math.round(pts.origin.x + (pts.finish.x - pts.origin.x) * (i / 6))
        const y = Math.round(pts.origin.y + (pts.finish.y - pts.origin.y) * (i / 6))
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] })
        await page.waitForTimeout(45)
      }
      const duringShot = `shots/touch-${label}-during.png`
      await page.screenshot({ path: resolve(AGENT_DIR, duringShot) })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(500)
      const modalOpen = await page.locator('#modal[open]').count()
      const modalTitle = modalOpen ? await page.locator('#modal h2').innerText().catch(() => '') : ''
      let accepted = false
      if (modalOpen && /Confirmar|fora das regras/i.test(modalTitle)) {
        await page.locator('#modal [data-cmd="acceptRule"]').tap().catch(() => {})
        await page.waitForTimeout(450)
        accepted = true
      }
      const afterSpot = await page.locator('#side small').first().innerText().catch(() => '')
      const afterShot = `shots/touch-${label}-after.png`
      await page.screenshot({ path: resolve(AGENT_DIR, afterShot) })
      out.dragAfterPan.push({
        label, pts, noticeDuringHold, beforeSpot, afterSpot,
        modalOpen: !!modalOpen, modalTitle, accepted,
        movedToTarget: afterSpot.includes(adj),
        shots: { duringShot, afterShot },
      })
    }

    await ctx.close()
    await browser.close()
  } finally {
    proc.kill('SIGTERM')
    await new Promise(r => setTimeout(r, 400))
    if (!proc.killed) proc.kill('SIGKILL')
    out.cleanup = { pid: proc.pid, port: PORT, portFreeAfterExit: await isPortFree(PORT, HOST) }
  }
  writeFileSync(resolve(REPORT_DIR, 'touch-drag2-results.json'), JSON.stringify(out, null, 2), 'utf8')
  console.log(JSON.stringify(out, null, 2))
}

main().catch(e => { console.error(e); process.exit(1) })
