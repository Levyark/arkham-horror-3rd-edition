import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import net from 'node:net'
import { lobby, join, apply } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = process.cwd()
const AGENT_DIR = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular')
const DB_PATH = resolve(AGENT_DIR, 'db/reverify.sqlite')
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
  const save = (code, game) => {
    const token = randomBytes(32).toString('hex')
    const keys = [createHash('sha256').update(token).digest('hex')]
    for (let i = 1; i < game.players.length; i++) keys.push(createHash('sha256').update(randomBytes(32)).digest('hex'))
    game.code = code
    s.save({ game, keys }, game)
    sessions[code] = { code, token, seat: 0, name: NAMES_6[0] }
  }
  try {
    let g = lobby('R000000001', 'approach_of_azathoth')
    for (let i = 0; i < 6; i++) join(g, NAMES_6[i])
    g.players.forEach((p, idx) => { p.hero = HEROES_6[idx]; p.choice = 0 })
    g = apply(g, 0, { a: 'start', expanded: true })
    for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    while (g.question) { const q = g.question; g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) }) }
    g.players[0].stats.Dinheiro = 6
    g.players[0].stats.Pistas = 2
    g.players[0].stats.Vida = 4
    g.players[0].stats.Sanidade = 4
    g.players[0].assets.push('Amuleto da Mamãe', 'Patavinas')
    g.table.push(
      { id: 'ally-zora-1', key: 'aliados-7-f8af86', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
      { id: 'ally-grace-1', key: 'aliados-0-b0615c', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
      { id: 'item-grimm-1', key: 'itens-16-704d7f', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' }
    )
    save('B000000001', g)

    // Myth room for #notice toast overlap re-check
    let gm = lobby('R000000002', 'approach_of_azathoth')
    for (let i = 0; i < 6; i++) join(gm, NAMES_6[i])
    gm.players.forEach((p, idx) => { p.hero = HEROES_6[idx]; p.choice = 0 })
    gm = apply(gm, 0, { a: 'start', expanded: true })
    for (const c of gm.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    while (gm.question) { const q = gm.question; gm = apply(gm, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) }) }
    gm.phase = 3; gm.turn = 0; gm.players[0].myth = 0; gm.bag = [4, 0, 4, 0]
    save('B000000002', gm)
  } finally {
    s.close()
  }
  return sessions
}

async function main() {
  const PORT = 4412
  const HOST = '127.0.0.1'
  const BASE = `http://${HOST}:${PORT}`
  const sessions = seed()
  const env = { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }
  if (!existsSync(DB_PATH)) throw new Error('DB não criado')

  const proc = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env, stdio: 'pipe' })
  const out = { reverify: {}, errors: { console: [], page: [], network: [] }, cleanup: null }

  try {
    await waitHttp(BASE + '/')
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })

    const open = async (page, code) => {
      if (!page.url().startsWith(BASE)) await page.goto(BASE + '/?e2e=1', { waitUntil: 'domcontentloaded' })
      await page.evaluate(s => {
        localStorage.setItem('player', 'Clara')
        localStorage.setItem('rooms', JSON.stringify(s))
        localStorage.setItem('figures', 'eco')
        localStorage.setItem('quality', 'low')
        localStorage.setItem('motion', 'on')
      }, sessions)
      await page.goto(`${BASE}/?e2e=1&r=${code}&t=${Date.now()}#${code}`, { waitUntil: 'domcontentloaded' })
      await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
      await page.waitForTimeout(900)
    }

    for (const [label, w, h] of [['360x800', 360, 800], ['390x844', 390, 844], ['844x390', 844, 390]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
      const page = await ctx.newPage()
      page.on('console', m => { if (m.type() === 'error') out.errors.console.push({ label, text: m.text() }) })
      page.on('pageerror', e => out.errors.page.push({ label, text: e.message }))
      page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) out.errors.network.push({ label, status: r.status(), url: r.url() }) })
      await open(page, 'B000000001')
      const entry = { viewport: `${w}x${h}` }

      // 1) Re-check #top & #tray .tabs at scrollY=0
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(200)
      entry.topTabs = await page.evaluate(() => {
        const vw = window.innerWidth
        const top = document.getElementById('top')
        const tabs = document.querySelector('#tray .tabs')
        const avatars = [...document.querySelectorAll('#top .players button, #top .players img')].map(el => {
          const r = el.getBoundingClientRect()
          return { x: Math.round(r.x), r: Math.round(r.right), inVp: r.right <= vw + 1 && r.left >= -1 }
        })
        const checkBtns = sel => [...document.querySelectorAll(sel)].filter(b => b.offsetParent !== null).map(b => {
          const r = b.getBoundingClientRect()
          return { text: (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24), x: Math.round(r.x), r: Math.round(r.right), y: Math.round(r.y), h: Math.round(r.height), clippedRight: r.right > vw + 1 }
        })
        return {
          vw,
          topScrollW: top.scrollWidth, topClientW: top.clientWidth, topOverflowX: getComputedStyle(top).overflowX,
          topButtonsClipped: checkBtns('#top > button, #top .scenario button').filter(x => x.clippedRight),
          avatarsTotal: document.querySelectorAll('#top .players button').length,
          avatarsClipped: avatars.filter(a => !a.inVp).length,
          tabsScrollW: tabs.scrollWidth, tabsClientW: tabs.clientWidth,
          tabsButtonsClipped: checkBtns('#tray .tabs button').filter(x => x.clippedRight),
          bodyOverflowX: document.documentElement.scrollWidth - vw,
        }
      })

      // 2) Re-verify #actionBar .actionPopover clipping (2nd reproduction)
      await page.locator('#actionBar [data-cmd="expandAction"][data-v="Defender"]').tap()
      await page.waitForTimeout(250)
      entry.popover = await page.evaluate(() => {
        const p = document.querySelector('#actionBar .actionPopover')
        const bar = document.getElementById('actionBar')
        if (!p || !bar) return null
        const pr = p.getBoundingClientRect(), br = bar.getBoundingClientRect(), cs = getComputedStyle(bar)
        return { popRect: { y: Math.round(pr.top), b: Math.round(pr.bottom), h: Math.round(pr.height) }, barRect: { y: Math.round(br.top), b: Math.round(br.bottom), h: Math.round(br.height) }, barOverflowX: cs.overflowX, barOverflowY: cs.overflowY, clippedVertically: pr.bottom > br.bottom + 1 || pr.top < br.top - 1 }
      })
      await page.evaluate(() => document.querySelector('#actionBar [data-cmd="expandAction"]')?.click())
      await page.waitForTimeout(150)

      // 3) Check #top Ferramentas/Dados, Sala/Configurações, Atalhos at scrollY = 0
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(150)
      if (label !== '844x390') {
        await page.locator('[data-cmd="menu"][data-v="tools"]').tap()
        await page.waitForTimeout(200)
        await page.screenshot({ path: resolve(SHOT_DIR, `reverify-${label}-ferramentas.png`) })
        await page.locator('#menu-tools [data-cmd="open"][data-v="dice"]').tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        await page.locator('#modal [data-cmd="roll"], #modal button.primary').first().tap()
        await page.waitForTimeout(450)
        await page.screenshot({ path: resolve(SHOT_DIR, `reverify-${label}-dados.png`) })
        entry.diceOk = await page.evaluate(() => {
          const m = document.getElementById('modal')
          const r = m.getBoundingClientRect()
          return { open: m.hasAttribute('open'), h2: m.querySelector('h2')?.innerText, overflowX: m.scrollWidth > m.clientWidth + 2, inVp: r.left >= -1 && r.right <= window.innerWidth + 1 }
        })
        await page.locator('#modal [data-cmd="close"]').tap()
        await page.waitForTimeout(150)

        await page.evaluate(() => window.scrollTo(0, 0))
        await page.locator('#top [data-cmd="open"][data-v="admin"]').tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        await page.locator('#modal [data-cmd="open"][data-v="config"]').tap()
        await page.waitForTimeout(250)
        entry.configOk = await page.evaluate(() => {
          const m = document.getElementById('modal')
          m.scrollTop = m.scrollHeight
          const s = document.getElementById('speed')
          const sr = s?.getBoundingClientRect()
          const mr = m.getBoundingClientRect()
          return { open: m.hasAttribute('open'), h2: m.querySelector('h2')?.innerText, overflowX: m.scrollWidth > m.clientWidth + 2, speedInModal: !!(sr && sr.bottom <= mr.bottom + 2 && sr.top >= mr.top - 2) }
        })
        await page.screenshot({ path: resolve(SHOT_DIR, `reverify-${label}-config.png`) })

        await page.evaluate(() => { document.getElementById('modal').scrollTop = 0 })
        await page.locator('#modal [data-cmd="open"][data-v="shortcuts"]').tap()
        await page.waitForTimeout(250)
        entry.shortcutsOk = await page.evaluate(() => {
          const m = document.getElementById('modal')
          return { open: m.hasAttribute('open'), h2: m.querySelector('h2')?.innerText, overflowX: m.scrollWidth > m.clientWidth + 2 }
        })
        await page.screenshot({ path: resolve(SHOT_DIR, `reverify-${label}-atalhos.png`) })
        await page.locator('#modal [data-cmd="close"]').tap()
        await page.waitForTimeout(150)
      } else {
        // Landscape 844x390: also test if #top can be scrolled horizontally to reach Ferramentas / Sala
        entry.landscapeTopScrollTest = await page.evaluate(() => {
          const top = document.getElementById('top')
          const before = top.scrollLeft
          top.scrollLeft = top.scrollWidth
          const after = top.scrollLeft
          const admin = top.querySelector('[data-cmd="open"][data-v="admin"]')
          const tools = top.querySelector('[data-cmd="menu"][data-v="tools"]')
          return { canScrollTop: after > before, adminRect: admin.getBoundingClientRect(), toolsRect: tools.getBoundingClientRect(), vw: window.innerWidth }
        })
        // Also test via programmatic scroll/keyboard? Just verify if user can even tap it normally
        entry.toolsTappableNormal = await page.locator('#top [data-cmd="menu"][data-v="tools"]').tap({ timeout: 2500 }).then(() => true).catch(() => false)
        entry.adminTappableNormal = await page.locator('#top [data-cmd="open"][data-v="admin"]').tap({ timeout: 2500 }).then(() => true).catch(() => false)
      }

      // 4) Re-check Card Ampliada (zoom button) on 390x844
      if (label === '390x844') {
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.locator('#tray .tabs [data-cmd="tab"][data-v="Minha mão"]').tap()
        await page.waitForTimeout(200)
        await page.locator('#tray .strip button[data-cmd="card"]').first().tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        await page.locator('#modal [data-cmd="zoom"]').tap()
        await page.waitForTimeout(300)
        entry.zoomCheck = await page.evaluate(() => {
          const m = document.getElementById('modal')
          const img = m?.querySelector('img')
          const ir = img?.getBoundingClientRect()
          return { modalClass: m?.className, bodyClass: document.body.className, imgClass: img?.className, imgRect: ir ? { w: Math.round(ir.width), h: Math.round(ir.height) } : null, hasZoomedEl: !!document.querySelector('.zoom, .lightbox, .viewer, dialog.zoom') }
        })
      }

      // 5) Re-check Myth #notice toast overlap on 390x844
      if (label === '390x844') {
        await open(page, 'B000000002')
        await page.locator('[data-cmd="open"][data-v="myth"]').tap()
        await page.locator('#modal [data-cmd="myth"]').tap()
        await page.waitForTimeout(250)
        entry.noticeOverlap = await page.evaluate(() => {
          const n = document.getElementById('notice')
          const h2 = document.querySelector('#modal h2')
          const close = document.querySelector('#modal [data-cmd="close"]')
          const nr = n?.getBoundingClientRect(), hr = h2?.getBoundingClientRect(), cr = close?.getBoundingClientRect()
          const ov = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
          return { noticeText: n?.innerText, overlapsH2: ov(nr, hr), overlapsClose: ov(nr, cr), noticeRect: nr && { y: Math.round(nr.top), b: Math.round(nr.bottom), x: Math.round(nr.left), r: Math.round(nr.right) }, closeRect: cr && { y: Math.round(cr.top), b: Math.round(cr.bottom), x: Math.round(cr.left), r: Math.round(cr.right) } }
        })
      }

      // 6) Verify confirm/back/throw flow from modal Ações (full cycle) on 360x800
      if (label === '360x800') {
        await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        const h2a = await page.locator('#modal h2').innerText()
        let acceptedRule = false
        if (/fora das regras/i.test(h2a)) {
          await page.locator('#modal [data-cmd="acceptRule"]').tap()
          await page.waitForTimeout(250)
          acceptedRule = true
        }
        const h2b = await page.locator('#modal h2').innerText()
        await page.locator('#modal [data-cmd="throw"]').tap()
        await page.waitForTimeout(400)
        const h2c = await page.locator('#modal h2').innerText()
        await page.screenshot({ path: resolve(SHOT_DIR, 'reverify-360x800-teste-defender.png') })
        await page.locator('#modal [data-cmd="resolve"]').first().tap()
        await page.waitForTimeout(300)
        entry.defenderConfirmFlow = { h2a, acceptedRule, h2b, h2c, modalAfterResolve: await page.locator('#modal[open]').count() }
      }

      out.reverify[label] = entry
      await ctx.close()
    }
    await browser.close()
  } finally {
    proc.kill('SIGTERM')
    await new Promise(r => setTimeout(r, 400))
    if (!proc.killed) proc.kill('SIGKILL')
    out.cleanup = { pid: proc.pid, port: PORT, portFreeAfterExit: await isPortFree(PORT, HOST) }
  }
  writeFileSync(resolve(REPORT_DIR, 'reverify-results.json'), JSON.stringify(out, null, 2), 'utf8')
  console.log(JSON.stringify(out, null, 2))
}

main().catch(e => { console.error(e); process.exit(1) })
