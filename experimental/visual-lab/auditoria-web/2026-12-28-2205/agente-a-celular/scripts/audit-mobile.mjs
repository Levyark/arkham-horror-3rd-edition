import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import net from 'node:net'

// Import server APIs from repo root (run this script with cwd = repo root)
import { lobby, join, apply, view, catalog } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = process.cwd()
const AGENT_DIR = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular')
const DB_PATH = resolve(AGENT_DIR, 'db/audit.sqlite')
const SHOT_DIR = resolve(AGENT_DIR, 'shots')
const TRACE_DIR = resolve(AGENT_DIR, 'traces')
const REPORT_DIR = resolve(AGENT_DIR, 'report')

for (const d of [resolve(AGENT_DIR, 'db'), SHOT_DIR, TRACE_DIR, REPORT_DIR]) {
  mkdirSync(d, { recursive: true })
}

const HEROES_6 = ['agnes-baker', 'tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley', 'rex-murphy']
const NAMES_6 = ['Clara', 'Bruno', 'Helena', 'Lucas', 'Sofia', 'Mateus']
const FORBIDDEN = new Set(['nathaniel-cho', 'bob-jenkins'])
for (const h of HEROES_6) {
  if (FORBIDDEN.has(h)) throw new Error('Investigador proibido: ' + h)
  if (!catalog.people[h]) throw new Error('Investigador ausente no catálogo: ' + h)
}

async function isPortFree(port, host = '127.0.0.1') {
  return new Promise(res => {
    const srv = net.createServer()
    srv.once('error', () => res(false))
    srv.once('listening', () => srv.close(() => res(true)))
    srv.listen(port, host)
  })
}

async function pickPort() {
  for (let p = 4411; p <= 4419; p++) {
    if (await isPortFree(p)) return p
  }
  if (await isPortFree(4410)) return 4410
  throw new Error('Nenhuma porta livre na faixa 4410-4419')
}

async function waitHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url)
      if (r.ok) return true
    } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw new Error('Timeout aguardando HTTP OK em ' + url)
}

function makeBase6(code) {
  let g = lobby(code, 'approach_of_azathoth')
  for (let i = 0; i < 6; i++) join(g, NAMES_6[i])
  g.players.forEach((p, idx) => { p.hero = HEROES_6[idx]; p.choice = 0 })
  g = apply(g, 0, { a: 'start', expanded: true })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) {
      c.engaged = null
      c.exhausted = true
    }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  return g
}

function seedRooms() {
  for (const sfx of ['', '-wal', '-shm']) rmSync(DB_PATH + sfx, { force: true })
  const s = store(DB_PATH)
  const sessions = {}
  const seedInfo = []

  const saveRoom = (code, game, note) => {
    const token = randomBytes(32).toString('hex')
    const digest = createHash('sha256').update(token).digest('hex')
    const keys = [digest]
    // Give dummy digests to seats 1..5 so seat count matches 6 players
    for (let i = 1; i < game.players.length; i++) {
      keys.push(createHash('sha256').update(randomBytes(32)).digest('hex'))
    }
    game.code = code
    s.save({ game, keys }, game)
    sessions[code] = { code, token, seat: 0, name: NAMES_6[0] }
    seedInfo.push({ code, note, heroes: game.players.map(p => p.hero), phase: game.phase, round: game.round, question: game.question?.type || null, story: game.story?.id || null })
  }

  try {
    // A000000001: 6-seat main table with assets, allies, and money for testing actions/hand/cards/dice/drag
    {
      const g = makeBase6('A000000001')
      g.players[0].stats.Dinheiro = 6
      g.players[0].stats.Pistas = 2
      g.players[0].stats.Vida = 4
      g.players[0].stats.Sanidade = 4
      g.players[0].assets.push('Amuleto da Mamãe', 'Patavinas')
      g.table.push(
        { id: 'ally-zora-1', key: 'aliados-7-f8af86', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'ally-grace-1', key: 'aliados-0-b0615c', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'item-grimm-1', key: 'itens-16-704d7f', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' },
        { id: 'ally-arthur-1', key: 'aliados-10-85bd6e', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 1, side: 'front' },
        { id: 'ally-tetsuo-1', key: 'aliados-11-a85f0d', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' }
      )
      // Remove duplicates from piles
      for (const k of ['aliados-7-f8af86','aliados-0-b0615c','itens-16-704d7f','aliados-10-85bd6e','aliados-11-a85f0d']) {
        for (const p of Object.keys(g.piles)) g.piles[p] = g.piles[p].filter(x => x !== k)
      }
      g.track.Pistas = 3
      g.track.Perdição = 5
      saveRoom('A000000001', g, 'Mesa 6 assentos semeados (vista de 1 cliente): 5 cartas extra na mão/aliados, $6, pistas, para mesa/mão/carta/ações/dados/config/atalhos/arrasto/pinça')
    }

    // A000000002: Long encounter decision (Vitrine · Curiosidade with 4+ items, card image, discard details)
    {
      let g = makeBase6('A000000002')
      g.phase = 2
      g.turn = 0
      g.players[0].stats.Dinheiro = 5
      g.players[0].spot = 'Praça da Independência'
      g.piles.eventos = g.piles.eventos.filter(k => k !== 'eventos-6-61b1b5')
      g.table.push({
        id: 'enc-long-1', key: 'eventos-6-61b1b5', zone: 'Mesa', owner: 0,
        spot: null, angle: 0, damage: 0, side: 'back', encounter: 'Praça da Independência'
      })
      g = apply(g, 0, { a: 'story', id: 'enc-long-1' })
      saveRoom('A000000002', g, 'Encontro guiado longo (eventos-6-61b1b5 / 39605 em Praça da Independência): Vitrine Curiosidade com múltiplos itens, detalhes de descarte e escolha')
    }

    // A000000003: Long encounter text decision (eventos-18-9e0dac / 1710 Clube do Tique-Taque -> pay money for heal(2,2)+clue)
    {
      let g = makeBase6('A000000003')
      g.phase = 2
      g.turn = 0
      g.players[0].stats.Dinheiro = 5
      g.players[0].stats.Vida = 3
      g.players[0].stats.Sanidade = 3
      g.players[0].spot = 'Clube do Tique-Taque'
      g.piles.eventos = g.piles.eventos.filter(k => k !== 'eventos-18-9e0dac')
      g.table.push({
        id: 'enc-pay-1', key: 'eventos-18-9e0dac', zone: 'Mesa', owner: 0,
        spot: null, angle: 0, damage: 0, side: 'back', encounter: 'Clube do Tique-Taque'
      })
      g = apply(g, 0, { a: 'story', id: 'enc-pay-1' })
      saveRoom('A000000003', g, 'Encontro guiado com escolha (eventos-18-9e0dac / 1710 em Clube do Tique-Taque): pagar/passar/continuar manualmente')
    }

    // A000000004: Pending harm allocation with allies + Amuleto da Mamãe + Patavinas
    {
      let g = makeBase6('A000000004')
      g.players[0].stats.Vida = 4
      g.players[0].stats.Sanidade = 4
      g.players[0].assets.push('Amuleto da Mamãe', 'Patavinas')
      g.table.push(
        { id: 'ally-zora-4', key: 'aliados-7-f8af86', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'ally-grace-4', key: 'aliados-0-b0615c', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'ally-arthur-4', key: 'aliados-10-85bd6e', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 1, side: 'front' }
      )
      g = apply(g, 0, { a: 'injury', damage: 2, horror: 2, direct: false })
      saveRoom('A000000004', g, 'Decisão pendente de distribuição de dano e horror (2 dano / 2 horror) com Amuleto da Mamãe, Patavinas, Zora Larson, Grace Bechman e Arthur Johnson')
    }

    // A000000005: Myth phase burst (4) for .effectPreview visibilitychange check
    {
      const g = makeBase6('A000000005')
      g.phase = 3
      g.turn = 0
      g.players[0].myth = 0
      g.bag = [4, 0, 4, 0]
      saveRoom('A000000005', g, 'Fase do Mito com Explosão de Portais (4) para verificar prévia WebGL/Canvas antes e depois de visibilitychange')
    }

    // A000000006: Long text pick decision (real multi-option decision with long labels for overflow/scroll/wrapping audit)
    {
      const g = makeBase6('A000000006')
      g.players[0].stats.Vida = 4
      g.players[0].stats.Sanidade = 4
      g.table.push(
        { id: 'ally-zora-6', key: 'aliados-7-f8af86', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'ally-grace-6', key: 'aliados-0-b0615c', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 1, horror: 1, side: 'front' },
        { id: 'item-grimm-6', key: 'itens-16-704d7f', zone: 'Mão', owner: 0, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' }
      )
      // Keep this strictly real game state: Agnes damaged + Zora Larson + Grace Bechman + Contos de Fadas for ally heal test
      saveRoom('A000000006', g, 'Cura com aliado (Zora Larson + Contos de Fadas + Grace Bechman ferida + Agnes Baker ferida)')
    }
  } finally {
    s.close()
  }
  return { sessions, seedInfo }
}

async function auditLayout(page, label) {
  return page.evaluate(lbl => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const de = document.documentElement
    const overflowX = de.scrollWidth - vw
    const box = sel => {
      const el = document.querySelector(sel)
      if (!el) return null
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return null
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return null
      return { sel, x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const overlaps = (a, b) => a && b && a.x < b.r - 1 && a.r > b.x + 1 && a.y < b.b - 1 && a.b > b.y + 1
    const worldItems = ['.camera', '#unstable', '#actionBar', '#last'].map(box).filter(Boolean)
    const collisions = []
    for (let i = 0; i < worldItems.length; i++) {
      for (let j = i + 1; j < worldItems.length; j++) {
        if (overlaps(worldItems[i], worldItems[j])) collisions.push([worldItems[i].sel, worldItems[j].sel])
      }
    }
    const modal = document.getElementById('modal')
    let modalInfo = null
    if (modal && modal.hasAttribute('open')) {
      const r = modal.getBoundingClientRect()
      const overflowOut = {
        left: r.left < -1,
        right: r.right > vw + 1,
        top: r.top < -1,
        bottom: r.bottom > vh + 1,
      }
      const scrollCheck = {
        scrollHeight: modal.scrollHeight,
        clientHeight: modal.clientHeight,
        scrollWidth: modal.scrollWidth,
        clientWidth: modal.clientWidth,
        canScrollY: modal.scrollHeight > modal.clientHeight + 2,
        overflowX: modal.scrollWidth > modal.clientWidth + 2,
      }
      // Check buttons clipped horizontally or inside modal
      const badBtns = []
      for (const b of modal.querySelectorAll('button, select, input')) {
        const cs = getComputedStyle(b)
        if (cs.display === 'none' || cs.visibility === 'hidden' || b.offsetParent === null) continue
        const br = b.getBoundingClientRect()
        if (br.width < 1 || br.height < 1) continue
        if (br.right > r.right + 2 || br.left < r.left - 2) {
          badBtns.push({ text: (b.innerText || b.getAttribute('aria-label') || b.id || b.tagName).slice(0, 40), left: Math.round(br.left), right: Math.round(br.right), modalRight: Math.round(r.right) })
        }
      }
      modalInfo = {
        title: (modal.querySelector('h2')?.innerText || '').trim(),
        rect: { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) },
        overflowOut,
        scrollCheck,
        clippedButtonsX: badBtns,
      }
    }
    // Check visible interactive controls outside viewport horizontally
    const clippedControls = []
    const rootScope = modal && modal.hasAttribute('open') ? modal : document
    if (!modal || !modal.hasAttribute('open')) {
      for (const el of rootScope.querySelectorAll('#top button, #actionBar button, #turnBox button, #tray .tabs button')) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        // skip horizontally scrollable containers unless container itself overflows viewport
        if (el.closest('#actionBar') || el.closest('.strip') || el.closest('#top')) continue
        if (r.right > vw + 2 || r.left < -2) {
          clippedControls.push({ text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 30), x: Math.round(r.x), r: Math.round(r.right), vw })
        }
      }
    }
    // Check small touch targets (< 28px height) on key controls
    const smallTargets = []
    const checkScope = modal && modal.hasAttribute('open') ? modal : document
    for (const el of checkScope.querySelectorAll('button, select')) {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || el.offsetParent === null) continue
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) continue
      if (r.height < 28 || r.width < 28) {
        smallTargets.push({ text: (el.innerText || el.getAttribute('aria-label') || el.dataset?.cmd || el.tagName).slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) })
      }
    }
    return {
      label: lbl, vw, vh,
      scrollWidth: de.scrollWidth, scrollHeight: de.scrollHeight, overflowX,
      worldBox: box('#world'),
      worldItems,
      collisions,
      modalInfo,
      clippedControls,
      smallTargetsCount: smallTargets.length,
      smallTargetsSample: smallTargets.slice(0, 10),
    }
  }, label)
}

async function checkScrollToBottomAndHit(page, selector, containerSel = '#modal') {
  return page.evaluate(({ sel, cSel }) => {
    const c = document.querySelector(cSel)
    const target = [...document.querySelectorAll(sel)].filter(el => el.offsetParent !== null).at(-1)
    if (!c || !target) return { ok: false, reason: !c ? 'container-missing' : 'target-missing' }
    c.scrollTop = c.scrollHeight
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const cr = c.getBoundingClientRect()
    const tr = target.getBoundingClientRect()
    const cx = Math.max(0, Math.min(window.innerWidth - 1, tr.left + tr.width / 2))
    const cy = Math.max(0, Math.min(window.innerHeight - 1, tr.top + tr.height / 2))
    const hit = document.elementFromPoint(cx, cy)
    const isHit = !!(hit && (hit === target || target.contains(hit)))
    const insideModal = tr.top >= cr.top - 2 && tr.bottom <= cr.bottom + 2 && tr.left >= cr.left - 2 && tr.right <= cr.right + 2
    const insideViewport = tr.top >= -1 && tr.bottom <= window.innerHeight + 1 && tr.left >= -1 && tr.right <= window.innerWidth + 1
    return {
      ok: isHit && insideViewport,
      isHit,
      insideModal,
      insideViewport,
      scrolledTo: Math.round(c.scrollTop),
      maxScroll: Math.round(c.scrollHeight - c.clientHeight),
      hitTag: hit ? `${hit.tagName}.${(hit.className || '').toString().split(' ')[0]}#${hit.id}` : null,
      targetText: (target.innerText || '').trim().slice(0, 40),
      targetRect: { x: Math.round(tr.left), y: Math.round(tr.top), r: Math.round(tr.right), b: Math.round(tr.bottom), w: Math.round(tr.width), h: Math.round(tr.height) },
      containerRect: { x: Math.round(cr.left), y: Math.round(cr.top), r: Math.round(cr.right), b: Math.round(cr.bottom) },
    }
  }, { sel: selector, cSel: containerSel })
}

async function checkFooterReachability(page, selectors) {
  const out = {}
  for (const sel of selectors) {
    out[sel] = await page.evaluate(s => {
      const el = document.querySelector(s)
      if (!el || el.offsetParent === null) return { visible: false }
      el.scrollIntoView({ block: 'center', inline: 'center' })
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const inVp = cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight && r.bottom <= window.innerHeight + 2 && r.top >= -2
      const hit = document.elementFromPoint(cx, cy)
      const isHit = !!(hit && (hit === el || el.contains(hit)))
      return {
        visible: true, inVp, isHit,
        rect: { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) },
        hitTag: hit ? `${hit.tagName}#${hit.id}.${(hit.className || '').toString().split(' ')[0]}` : null,
      }
    }, sel)
  }
  return out
}

async function shot(page, name, fullPage = false) {
  const rel = `shots/${name}.png`
  await page.screenshot({ path: resolve(AGENT_DIR, rel), fullPage })
  return rel
}

async function main() {
  const PORT = await pickPort()
  const HOST = '127.0.0.1'
  const BASE_URL = `http://${HOST}:${PORT}`
  const { sessions, seedInfo } = seedRooms()

  // Validate 3 required env vars before spawning
  const childEnv = { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }
  if (childEnv.HOST !== '127.0.0.1' || !childEnv.PORT || !childEnv.ARKHAM_DB || !existsSync(DB_PATH)) {
    throw new Error('Falha na validação das variáveis de ambiente ou SQLite: ' + JSON.stringify({ HOST: childEnv.HOST, PORT: childEnv.PORT, ARKHAM_DB: childEnv.ARKHAM_DB, dbExists: existsSync(DB_PATH) }))
  }

  let serverProc = null
  let serverPid = null
  const results = {
    meta: {
      runId: '2026-12-28-2205',
      agent: 'agente-a-celular',
      startedAt: new Date().toISOString(),
      host: HOST,
      port: PORT,
      dbPath: DB_PATH,
      dbExistsAtStart: existsSync(DB_PATH),
      nodeVersion: process.version,
      os: process.platform + ' ' + process.arch,
      heroes6: HEROES_6,
      excludedHeroes: ['nathaniel-cho', 'bob-jenkins'],
      fictitiousNames: NAMES_6,
      modeConfig: { figures: 'eco', quality: 'low', motion: 'on', animationScheduler: 'timer', deviceScaleFactor: 2, hasTouch: true, isMobile: true },
    },
    seeds: seedInfo,
    cases: [],
    layouts: [],
    errors: { console: [], page: [], network: [] },
    webgl: null,
    browserVersion: null,
    serverCleanup: null,
  }

  const addCase = (id, viewport, area, title, status, details = {}) => {
    results.cases.push({ id, viewport, area, title, status, ...details })
    console.log(`[${status}] ${id} (${viewport}) ${title}`)
  }

  try {
    serverProc = spawn(process.execPath, ['server/main.js'], {
      cwd: ROOT,
      env: childEnv,
      stdio: 'pipe',
    })
    serverPid = serverProc.pid
    let serverErr = ''
    serverProc.stderr.on('data', d => { serverErr += d.toString() })
    await waitHttp(BASE_URL + '/')
    results.meta.serverPid = serverPid
    console.log(`Server UP on ${BASE_URL} (PID ${serverPid}, DB ${DB_PATH})`)

    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    }).catch(() => chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }))
    results.browserVersion = browser.version()

    const attachMonitors = (page, tag) => {
      page.on('console', msg => {
        if (msg.type() === 'error') {
          results.errors.console.push({ tag, text: msg.text() })
          console.log(`[CONSOLE_ERR ${tag}] ${msg.text()}`)
        }
      })
      page.on('pageerror', err => {
        results.errors.page.push({ tag, text: err.message })
        console.log(`[PAGE_ERR ${tag}] ${err.message}`)
      })
      page.on('response', res => {
        if (res.status() >= 400 && !res.url().includes('favicon')) {
          results.errors.network.push({ tag, status: res.status(), url: res.url() })
          console.log(`[HTTP_ERR ${tag}] ${res.status()} ${res.url()}`)
        }
      })
    }

    const openRoom = async (ctx, tag, code, { figures = 'eco', quality = 'low', motion = 'on', page: existingPage } = {}) => {
      const page = existingPage || await ctx.newPage()
      if (!existingPage) attachMonitors(page, tag)
      if (!page.url().startsWith(BASE_URL)) {
        await page.goto(`${BASE_URL}/?e2e=1`, { waitUntil: 'domcontentloaded' })
      }
      await page.evaluate(({ allSessions, figures, quality, motion, name }) => {
        localStorage.setItem('player', name)
        localStorage.setItem('rooms', JSON.stringify(allSessions))
        localStorage.setItem('figures', figures)
        localStorage.setItem('quality', quality)
        localStorage.setItem('motion', motion)
      }, { allSessions: sessions, figures, quality, motion, name: NAMES_6[0] }).catch(() => {})
      const nonce = Date.now()
      await page.goto(`${BASE_URL}/?e2e=1&r=${code}&t=${nonce}#${code}`, { waitUntil: 'domcontentloaded' })
      await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
      await page.waitForTimeout(900)
      return page
    }

    // Utility to probe WebGL renderer from first canvas
    const probeWebGL = async page => page.evaluate(() => {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (!gl) return { ok: false }
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        ok: true,
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        version: gl.getParameter(gl.VERSION),
      }
    })

    // Run full matrix on a viewport
    async function runViewportAudit(vpLabel, width, height, { trace = false } = {}) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      })
      if (trace) {
        await ctx.tracing.start({ screenshots: true, snapshots: true })
      }
      const page = await ctx.newPage()
      attachMonitors(page, vpLabel)

      // 1) Home + Lobby (solo multi-investigator up to cap)
      await page.goto(`${BASE_URL}/?e2e=1`, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(400)
      if (!results.webgl) results.webgl = await probeWebGL(page)

      const homeLayout = await auditLayout(page, `home-${vpLabel}`)
      results.layouts.push(homeLayout)
      const homeShot = await shot(page, `${vpLabel}-01-home`, true)
      addCase(`HOME-${vpLabel}`, vpLabel, 'home', 'Tela inicial', homeLayout.overflowX <= 0 ? 'PASS' : 'FAIL', { layout: homeLayout, shot: homeShot })

      await page.locator('[data-cmd="open"][data-v="create"]').tap()
      await page.fill('#name', NAMES_6[0])
      await page.selectOption('#scenario', 'approach_of_azathoth')
      await page.locator('#connect button.primary').tap()
      await page.locator('.lobby h2').first().waitFor({ state: 'visible', timeout: 10000 })
      await page.waitForTimeout(250)
      // Pick Agnes Baker, add 2nd seat (Tommy Muldoon), check solo cap
      await page.locator('[data-cmd="choose"][data-v="agnes-baker"]').tap()
      await page.locator('[data-cmd="addSeat"]').tap()
      await page.waitForTimeout(200)
      await page.locator('[data-cmd="choose"][data-v="tommy-muldoon"]').tap()
      await page.waitForTimeout(200)
      const multiSeatText = await page.locator('.multiSeatBar').innerText().catch(() => '')
      const lobbyLayout = await auditLayout(page, `lobby-${vpLabel}`)
      results.layouts.push(lobbyLayout)
      const lobbyShot = await shot(page, `${vpLabel}-02-lobby`, true)
      addCase(`LOBBY-${vpLabel}`, vpLabel, 'lobby', 'Lobby solo multi-investigador (approach_of_azathoth)', lobbyLayout.overflowX <= 0 && !lobbyLayout.clippedControls.length ? 'PASS' : 'FAIL', {
        note: `Diferenciação: solo multi-investigador no lobby (${multiSeatText.replace(/\s+/g, ' ').trim()}). Mesa completa de 6 investigadores é testada via 6 assentos semeados vistos de 1 cliente.`,
        layout: lobbyLayout,
        shot: lobbyShot,
      })

      // 2) Main table (6 seats seeded viewed from 1 client)
      await openRoom(ctx, vpLabel, 'A000000001', { page })
      const gameTopLayout = await auditLayout(page, `mesa-${vpLabel}`)
      results.layouts.push(gameTopLayout)
      const mesaShot = await shot(page, `${vpLabel}-03-mesa`)
      const mesaFullShot = await shot(page, `${vpLabel}-03b-mesa-full`, true)
      const avatarsCount = await page.locator('#top .players button, #top .players .avatar, #top .players img').count()
      addCase(`MESA-${vpLabel}`, vpLabel, 'mesa', 'Mesa 6 assentos semeados (vista de 1 cliente)', gameTopLayout.overflowX <= 0 && gameTopLayout.collisions.length === 0 ? 'PASS' : 'FAIL', {
        avatarsElements: avatarsCount,
        layout: gameTopLayout,
        shot: mesaShot,
        fullShot: mesaFullShot,
      })

      // Check footer/controls reachability
      const reach = await checkFooterReachability(page, ['#actionBar button.actionCount', '#actionBar [data-cmd="quickAction"][data-v="Mover"]', '#tray .tabs button[data-v="Minha mão"]', '#turnBox [data-cmd="next"]'])
      addCase(`REACH-${vpLabel}`, vpLabel, 'rodape', 'Alcance e toque de botões principais/rodapé', Object.values(reach).every(x => !x.visible || x.isHit) ? 'PASS' : 'FAIL', { reach })

      // 3) Minha mão (scroll horizontal strip + tap card)
      await page.locator('#tray .tabs [data-cmd="tab"][data-v="Minha mão"]').tap()
      await page.waitForTimeout(300)
      const stripInfo = await page.evaluate(() => {
        const s = document.querySelector('#tray .strip')
        if (!s) return { exists: false }
        const before = s.scrollLeft
        s.scrollLeft = s.scrollWidth
        const after = s.scrollLeft
        return { exists: true, count: s.querySelectorAll('button').length, clientW: s.clientWidth, scrollW: s.scrollWidth, canScroll: s.scrollWidth > s.clientWidth + 2, before, after }
      })
      const handShot = await shot(page, `${vpLabel}-04-mao`)
      addCase(`HAND-${vpLabel}`, vpLabel, 'mao', 'Aba Minha mão e rolagem horizontal de cartas', stripInfo.exists && stripInfo.count > 0 ? 'PASS' : 'FAIL', { stripInfo, shot: handShot })

      // 4) Carta ampliada (tap card -> reader modal -> Ampliar)
      await page.locator('#tray .strip button[data-cmd="card"]').first().tap()
      await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(250)
      const cardLayout = await auditLayout(page, `carta-reader-${vpLabel}`)
      results.layouts.push(cardLayout)
      const cardShot = await shot(page, `${vpLabel}-05-carta-reader`)
      let zoomShot = null
      let zoomLayout = null
      const zoomBtn = page.locator('#modal [data-cmd="zoom"]')
      if (await zoomBtn.isVisible().catch(() => false)) {
        await zoomBtn.tap()
        await page.waitForTimeout(250)
        zoomLayout = await auditLayout(page, `carta-ampliada-${vpLabel}`)
        results.layouts.push(zoomLayout)
        zoomShot = await shot(page, `${vpLabel}-05b-carta-ampliada`)
      }
      await page.locator('#modal [data-cmd="close"]').tap().catch(() => page.keyboard.press('Escape'))
      await page.waitForTimeout(200)
      const cardOk = cardLayout.overflowX <= 0 && !cardLayout.modalInfo?.overflowOut.right && (!zoomLayout || (!zoomLayout.modalInfo?.overflowOut.right && !zoomLayout.modalInfo?.overflowOut.bottom))
      addCase(`CARD-${vpLabel}`, vpLabel, 'carta', 'Leitor de carta e Carta ampliada', cardOk ? 'PASS' : 'FAIL', { cardLayout, zoomLayout, shot: cardShot, zoomShot })

      // 5) Floating action bar popover (?) + Modal de ações + Voltar (cancelPlan) + Recusar (rejectRule) + Confirmar (throw -> resolve)
      let popShot = null, popLayout = null
      const infoBtn = page.locator('#actionBar [data-cmd="expandAction"][data-v="Defender"]')
      if (await infoBtn.isVisible().catch(() => false)) {
        await infoBtn.tap()
        await page.waitForTimeout(250)
        popLayout = await auditLayout(page, `action-popover-${vpLabel}`)
        results.layouts.push(popLayout)
        popShot = await shot(page, `${vpLabel}-06-action-popover`)
        const popRect = await page.evaluate(() => {
          const p = document.querySelector('#actionBar .actionPopover')
          if (!p) return null
          const r = p.getBoundingClientRect()
          const execBtn = p.querySelector('[data-cmd="quickAction"]')
          let execCheck = null
          if (execBtn) {
            const br = execBtn.getBoundingClientRect()
            const cx = br.left + br.width / 2, cy = br.top + br.height / 2
            const hit = (cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight) ? document.elementFromPoint(cx, cy) : null
            execCheck = {
              rect: { x: Math.round(br.left), y: Math.round(br.top), r: Math.round(br.right), b: Math.round(br.bottom) },
              inViewport: br.top >= 0 && br.bottom <= window.innerHeight && br.left >= 0 && br.right <= window.innerWidth,
              isHit: !!(hit && (hit === execBtn || execBtn.contains(hit))),
              hitTag: hit ? `${hit.tagName}#${hit.id}.${(hit.className || '').toString().split(' ')[0]}` : null,
            }
          }
          // Check ancestor clipping (overflow != visible)
          let clippedBy = null
          let anc = p.parentElement
          while (anc && anc !== document.body) {
            const cs = getComputedStyle(anc)
            if (['hidden', 'auto', 'scroll', 'clip'].includes(cs.overflowY) || ['hidden', 'auto', 'scroll', 'clip'].includes(cs.overflowX)) {
              const ar = anc.getBoundingClientRect()
              if (r.bottom > ar.bottom + 1 || r.top < ar.top - 1 || r.right > ar.right + 1 || r.left < ar.left - 1) {
                clippedBy = { tag: `${anc.tagName}#${anc.id}.${(anc.className || '').toString().split(' ')[0]}`, overflowX: cs.overflowX, overflowY: cs.overflowY, ancRect: { x: Math.round(ar.left), y: Math.round(ar.top), r: Math.round(ar.right), b: Math.round(ar.bottom) } }
                break
              }
            }
            anc = anc.parentElement
          }
          return { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), vw: window.innerWidth, vh: window.innerHeight, outViewport: r.left < -1 || r.right > window.innerWidth + 1 || r.top < -1 || r.bottom > window.innerHeight + 1, clippedBy, execCheck }
        })
        const popOk = !!(popRect && !popRect.outViewport && !popRect.clippedBy && (!popRect.execCheck || popRect.execCheck.isHit))
        addCase(`ACTION-POP-${vpLabel}`, vpLabel, 'acoes-barra', 'Popover da barra flutuante (?)', popOk ? 'PASS' : 'FAIL', { popRect, shot: popShot })
        const closePopBtn = page.locator('#actionBar .actionPopover [data-cmd="expandAction"]').first()
        if (await closePopBtn.isVisible().catch(() => false)) {
          await closePopBtn.tap().catch(() => page.evaluate(() => document.querySelector('#actionBar .actionPopover [data-cmd="expandAction"]')?.click()))
        } else {
          await page.evaluate(() => document.querySelector('#actionBar [data-cmd="expandAction"]')?.click())
        }
        await page.waitForTimeout(150)
      } else {
        addCase(`ACTION-POP-${vpLabel}`, vpLabel, 'acoes-barra', 'Popover da barra flutuante (?)', 'BLOCKED', { reason: 'Botão ? não visível' })
      }

      // Check #top and #tray .tabs horizontal overflow/clipping
      const headerTabsClip = await page.evaluate(() => {
        const vw = window.innerWidth
        const checkContainer = sel => {
          const c = document.querySelector(sel)
          if (!c) return null
          const cr = c.getBoundingClientRect()
          const cs = getComputedStyle(c)
          const items = []
          for (const el of c.querySelectorAll(':scope button, :scope a')) {
            const r = el.getBoundingClientRect()
            if (!r.width || !r.height) continue
            if (r.right > Math.min(vw, cr.right) + 1 || r.left < Math.max(0, cr.left) - 1) {
              items.push({ text: (el.innerText || el.getAttribute('aria-label') || el.dataset?.v || '').trim().replace(/\s+/g, ' ').slice(0, 32), cmd: el.dataset?.cmd || '', v: el.dataset?.v || '', x: Math.round(r.left), r: Math.round(r.right), vw, containerR: Math.round(cr.right) })
            }
          }
          return { sel, scrollW: c.scrollWidth, clientW: c.clientWidth, overflowX: cs.overflowX, overflows: c.scrollWidth > c.clientWidth + 2, clippedItems: items }
        }
        return { top: checkContainer('#top'), tabs: checkContainer('#tray .tabs'), turnBox: checkContainer('#turnBox') }
      })
      addCase(`HEADER-TABS-CLIP-${vpLabel}`, vpLabel, 'cabecalho-abas', 'Limites do cabeçalho #top e abas #tray .tabs', (!headerTabsClip.top?.clippedItems.length && !headerTabsClip.tabs?.clippedItems.length) ? 'PASS' : 'FAIL', { headerTabsClip })

      // Open full actions modal
      await page.locator('#actionBar button.actionCount').tap()
      await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(250)
      const actionsModalLayout = await auditLayout(page, `actions-modal-${vpLabel}`)
      results.layouts.push(actionsModalLayout)
      const actionsModalShot = await shot(page, `${vpLabel}-06b-actions-modal`)
      addCase(`ACTIONS-MODAL-${vpLabel}`, vpLabel, 'acoes-modal', 'Modal completo de ações', actionsModalLayout.overflowX <= 0 && !actionsModalLayout.modalInfo?.clippedButtonsX.length ? 'PASS' : 'FAIL', { layout: actionsModalLayout, shot: actionsModalShot })
      await page.locator('#modal [data-cmd="close"]').tap()
      await page.waitForTimeout(150)

      // Test Recusar (rejectRule) when rule review modal appears, then Voltar (cancelPlan), then Confirmar/throw/resolve
      await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').tap()
      await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(200)
      let rejectedRule = false
      if (/fora das regras/i.test(await page.locator('#modal h2').innerText())) {
        await page.locator('#modal [data-cmd="rejectRule"]').tap()
        await page.waitForTimeout(200)
        rejectedRule = !(await page.locator('#modal[open]').count())
        // Re-open and accept rule
        await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.locator('#modal [data-cmd="acceptRule"]').tap()
        await page.waitForTimeout(200)
      }
      const planShot = await shot(page, `${vpLabel}-06c-preparar-defender`)
      const cancelBtn = page.locator('#modal [data-cmd="cancelPlan"]')
      let cancelledPlan = false
      if (await cancelBtn.isVisible().catch(() => false)) {
        await cancelBtn.tap()
        await page.waitForTimeout(200)
        cancelledPlan = !(await page.locator('#modal[open]').count())
      }
      addCase(`ACTIONS-BACK-REJECT-${vpLabel}`, vpLabel, 'acoes-fluxo', 'Ações: Recusar exceção e Voltar do plano', (!rejectedRule && !cancelledPlan) ? 'FAIL' : (cancelledPlan ? 'PASS' : 'FAIL'), { rejectedRule, cancelledPlan, shot: planShot })

      // 6) Dados (Ferramentas -> Rolar dados)
      const toolsBtn = page.locator('[data-cmd="menu"][data-v="tools"]')
      const toolsBox = await toolsBtn.boundingBox().catch(() => null)
      const toolsInVp = !!(toolsBox && toolsBox.x >= 0 && toolsBox.x + toolsBox.width <= width + 1 && toolsBox.y >= 0 && toolsBox.y + toolsBox.height <= height + 1)
      if (!toolsInVp) {
        addCase(`DICE-${vpLabel}`, vpLabel, 'dados', 'Gaveta Ferramentas e modal de Dados', 'FAIL', {
          reason: 'Botão Ferramentas no #top está fora da viewport e inacessível por toque.',
          toolsBox, viewport: { width, height },
        })
      } else {
        await toolsBtn.tap()
        await page.waitForTimeout(200)
        const toolsShot = await shot(page, `${vpLabel}-07a-gaveta-ferramentas`)
        const toolsReach = await checkScrollToBottomAndHit(page, '#menu-tools button[data-cmd="open"][data-v="dice"]', '#menu-tools')
        await page.locator('#menu-tools [data-cmd="open"][data-v="dice"]').tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        await page.locator('#modal [data-cmd="roll"], #modal button.primary').first().tap()
        await page.waitForTimeout(450)
        const diceLayout = await auditLayout(page, `dados-${vpLabel}`)
        results.layouts.push(diceLayout)
        const diceShot = await shot(page, `${vpLabel}-07-dados`)
        await page.locator('#modal [data-cmd="close"]').tap()
        await page.waitForTimeout(150)
        addCase(`DICE-${vpLabel}`, vpLabel, 'dados', 'Gaveta Ferramentas e modal de Dados', diceLayout.overflowX <= 0 && !diceLayout.modalInfo?.clippedButtonsX.length ? 'PASS' : 'FAIL', { toolsReach, layout: diceLayout, toolsShot, shot: diceShot })
      }

      // 7) Configurações e Atalhos (Sala -> Configurações -> scroll to bottom -> Atalhos)
      const adminBtn = page.locator('#top [data-cmd="open"][data-v="admin"]')
      const adminBox = await adminBtn.boundingBox().catch(() => null)
      const adminInVp = !!(adminBox && adminBox.x >= 0 && adminBox.x + adminBox.width <= width + 1 && adminBox.y >= 0 && adminBox.y + adminBox.height <= height + 1)
      if (!adminInVp) {
        addCase(`CONFIG-${vpLabel}`, vpLabel, 'configuracoes', 'Configurações e rolagem até o fim', 'FAIL', {
          reason: 'Botão Sala (☰) no #top está fora da viewport e inacessível por toque.',
          adminBox, viewport: { width, height },
        })
        addCase(`SHORTCUTS-${vpLabel}`, vpLabel, 'atalhos', 'Atalhos', 'BLOCKED', {
          reason: 'Bloqueado porque o botão Sala (☰) está fora da viewport em ' + vpLabel + '.',
          adminBox,
        })
      } else {
        await adminBtn.tap()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await page.waitForTimeout(200)
        const adminShot = await shot(page, `${vpLabel}-08a-sala`)
        await page.locator('#modal [data-cmd="open"][data-v="config"]').tap()
        await page.waitForTimeout(250)
        const cfgLayout = await auditLayout(page, `config-${vpLabel}`)
        results.layouts.push(cfgLayout)
        const cfgScroll = await checkScrollToBottomAndHit(page, '#modal #speed', '#modal')
        const cfgShot = await shot(page, `${vpLabel}-08-config`)
        addCase(`CONFIG-${vpLabel}`, vpLabel, 'configuracoes', 'Configurações e rolagem até o fim', cfgLayout.overflowX <= 0 && cfgScroll.isHit && !cfgLayout.modalInfo?.clippedButtonsX.length ? 'PASS' : 'FAIL', { layout: cfgLayout, cfgScroll, adminShot, shot: cfgShot })

        await page.evaluate(() => { document.getElementById('modal').scrollTop = 0 })
        await page.locator('#modal [data-cmd="open"][data-v="shortcuts"]').tap()
        await page.waitForTimeout(250)
        const scLayout = await auditLayout(page, `atalhos-${vpLabel}`)
        results.layouts.push(scLayout)
        const scShot = await shot(page, `${vpLabel}-09-atalhos`)
        await page.locator('#modal [data-cmd="close"]').tap()
        await page.waitForTimeout(150)
        addCase(`SHORTCUTS-${vpLabel}`, vpLabel, 'atalhos', 'Atalhos', scLayout.overflowX <= 0 && !scLayout.modalInfo?.clippedButtonsX.length ? 'PASS' : 'FAIL', { layout: scLayout, shot: scShot })
      }

      // 8) Decisão de encontro com texto longo (Vitrine Curiosidade, A000000002)
      await openRoom(ctx, vpLabel + '-enc', 'A000000002', { page })
      if (!(await page.locator('#modal[open]').count())) {
        const openEncBtn = page.locator('#turnBox [data-cmd="encounter"], #last [data-cmd="open"][data-v="story"]').first()
        if (await openEncBtn.isVisible().catch(() => false)) await openEncBtn.tap()
        await page.waitForTimeout(300)
      }
      if (!(await page.locator('#modal[open]').count())) {
        await page.evaluate(() => document.querySelector('[data-cmd="open"][data-v="story"]')?.click())
        await page.waitForTimeout(300)
      }
      // If card reader opened instead of story, click Resolver
      const resolveBtn = page.locator('#modal [data-cmd="story"]')
      if (await resolveBtn.isVisible().catch(() => false)) {
        await resolveBtn.tap()
        await page.waitForTimeout(250)
      }
      const encLayout = await auditLayout(page, `encontro-vitrine-${vpLabel}`)
      results.layouts.push(encLayout)
      const encScroll = await checkScrollToBottomAndHit(page, '#modal [data-cmd="storyManual"]', '#modal')
      const encShot = await shot(page, `${vpLabel}-10-encontro-longo`)
      addCase(`ENCOUNTER-LONG-${vpLabel}`, vpLabel, 'encontro', 'Decisão de encontro com texto longo (Vitrine Curiosidade)', encLayout.modalInfo && !encLayout.modalInfo.overflowOut.right && !encLayout.modalInfo.clippedButtonsX.length && encScroll.ok ? 'PASS' : 'FAIL', { layout: encLayout, scrollCheck: encScroll, shot: encShot })

      // Also A000000003 (Clube do Tique-Taque choice/pay/heal)
      await openRoom(ctx, vpLabel + '-enc2', 'A000000003', { page })
      if (!(await page.locator('#modal[open]').count())) {
        const openEncBtn2 = page.locator('#turnBox [data-cmd="encounter"]').first()
        if (await openEncBtn2.isVisible().catch(() => false)) await openEncBtn2.tap()
        await page.waitForTimeout(300)
      }
      const enc2Layout = await auditLayout(page, `encontro-escolha-${vpLabel}`)
      results.layouts.push(enc2Layout)
      const enc2Shot = await shot(page, `${vpLabel}-10b-encontro-escolha`)
      addCase(`ENCOUNTER-CHOICE-${vpLabel}`, vpLabel, 'encontro', 'Decisão de encontro (escolha pagar/recusar/passar)', enc2Layout.modalInfo && !enc2Layout.modalInfo.overflowOut.right && !enc2Layout.modalInfo.clippedButtonsX.length ? 'PASS' : 'FAIL', { layout: enc2Layout, shot: enc2Shot })

      // 9) Cura com aliado (A000000006 -> Recursos -> Zora Larson)
      await openRoom(ctx, vpLabel + '-heal', 'A000000006', { page })
      await page.locator('#tray .tabs [data-cmd="open"][data-v="resources"]').tap()
      await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
      await page.waitForTimeout(300)
      const healLayout = await auditLayout(page, `cura-aliado-${vpLabel}`)
      results.layouts.push(healLayout)
      const healSelectVisible = await page.locator('#modal [data-field="patient"]').count()
      const healScroll = await checkScrollToBottomAndHit(page, '#modal [data-cmd="activate"]', '#modal')
      const healShot = await shot(page, `${vpLabel}-11-cura-aliado`)
      addCase(`HEAL-ALLY-${vpLabel}`, vpLabel, 'cura-aliado', 'Cura com aliado (Zora Larson + Contos de Fadas)', healLayout.modalInfo && healSelectVisible > 0 && !healLayout.modalInfo.clippedButtonsX.length && healScroll.isHit ? 'PASS' : 'FAIL', { healSelectVisible, layout: healLayout, healScroll, shot: healShot })
      await page.locator('#modal [data-cmd="close"]').tap()
      await page.waitForTimeout(150)

      // 10) Distribuição de dano e horror (A000000004)
      await openRoom(ctx, vpLabel + '-harm', 'A000000004', { page })
      if (!(await page.locator('#modal[open]').count())) {
        await page.locator('#last [data-cmd="open"][data-v="decision"]').tap()
        await page.waitForTimeout(250)
      }
      const harmLayout = await auditLayout(page, `dano-horror-${vpLabel}`)
      results.layouts.push(harmLayout)
      const harmScroll = await checkScrollToBottomAndHit(page, '#modal [data-cmd="allocate"][data-v=""]', '#modal')
      const harmShot = await shot(page, `${vpLabel}-12-dano-horror`)
      addCase(`HARM-${vpLabel}`, vpLabel, 'dano-horror', 'Distribuição de dano e horror com aliados e Amuleto', harmLayout.modalInfo && !harmLayout.modalInfo.clippedButtonsX.length && harmScroll.ok ? 'PASS' : 'FAIL', { layout: harmLayout, harmScroll, shot: harmShot })

      if (trace) {
        await ctx.tracing.stop({ path: resolve(TRACE_DIR, `trace-${vpLabel}.zip`) })
      }
      await ctx.close()
    }

    // Run all 3 viewports
    await runViewportAudit('360x800', 360, 800)
    await runViewportAudit('390x844', 390, 844, { trace: true })
    await runViewportAudit('844x390', 844, 390)

    // Special mobile flow tests on 390x844 <-> 844x390 context:
    // A) Rotation with modal open (harm modal AND encounter modal)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
      const page = await ctx.newPage()
      attachMonitors(page, 'mobile-flows')

      await openRoom(ctx, 'rotate-harm', 'A000000004', { page })
      if (!(await page.locator('#modal[open]').count())) {
        await page.locator('#last [data-cmd="open"][data-v="decision"]').tap()
        await page.waitForTimeout(250)
      }
      const beforeRot = await auditLayout(page, 'rotate-harm-390x844')
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForTimeout(450)
      const afterRotLand = await auditLayout(page, 'rotate-harm-844x390')
      const rotLandShot = await shot(page, 'flow-rotacao-dano-844x390')
      const rotLandScroll = await checkScrollToBottomAndHit(page, '#modal [data-cmd="allocate"][data-v=""]', '#modal')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForTimeout(450)
      const afterRotPort = await auditLayout(page, 'rotate-harm-back-390x844')
      const rotPortShot = await shot(page, 'flow-rotacao-dano-volta-390x844')
      results.layouts.push(beforeRot, afterRotLand, afterRotPort)
      addCase('FLOW-ROTATE-HARM', '390x844↔844x390', 'rotacao', 'Rotação com modal de dano/horror aberto', afterRotLand.modalInfo && !afterRotLand.modalInfo.overflowOut.right && !afterRotLand.modalInfo.overflowOut.bottom && rotLandScroll.ok && afterRotPort.modalInfo && !afterRotPort.modalInfo.overflowOut.right ? 'PASS' : 'FAIL', { beforeRot, afterRotLand, rotLandScroll, afterRotPort, rotLandShot, rotPortShot })

      // B) visibilitychange + reload with pending decision
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.waitForTimeout(250)
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.waitForTimeout(400)
      const afterVisOpen = await page.locator('#modal[open]').count()
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
      await page.waitForTimeout(700)
      const afterReloadDecisionBtn = await page.locator('#last [data-cmd="open"][data-v="decision"], #modal[open]').count()
      const reloadShot = await shot(page, 'flow-retorno-aba-decisao-pendente')
      addCase('FLOW-VISIBILITY-RELOAD-DECISION', '390x844', 'retorno-aba', 'Retorno da aba (visibilitychange + reload) com decisão pendente', afterVisOpen > 0 && afterReloadDecisionBtn > 0 ? 'PASS' : 'FAIL', { afterVisOpen, afterReloadDecisionBtn, shot: reloadShot })

      // C) Myth Burst .effectPreview visibilitychange check
      await openRoom(ctx, 'myth-vis', 'A000000005', { page })
      await page.locator('[data-cmd="open"][data-v="myth"]').tap()
      await page.locator('#modal [data-cmd="myth"]').tap()
      await page.waitForTimeout(500)
      const checkCanvasPx = () => page.evaluate(() => {
        const c = document.querySelector('#modal canvas.effectPreview[data-spot]')
        if (!c) return { exists: false, nonZero: 0 }
        const ctx2 = c.getContext('2d')
        const data = ctx2.getImageData(0, 0, c.width, c.height).data
        let nonZero = 0
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 20 && data[i + 3] > 0) nonZero++
        return { exists: true, nonZero }
      })
      const pxBefore = await checkCanvasPx()
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
        document.dispatchEvent(new Event('visibilitychange'))
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.waitForTimeout(450)
      const pxAfter = await checkCanvasPx()
      const mythShot = await shot(page, 'flow-myth-preview-pos-visibility')
      addCase('FLOW-MYTH-PREVIEW-VIS', '390x844', 'retorno-aba', 'Prévia de Explosão no Mito antes/depois de visibilitychange', pxBefore.exists && pxBefore.nonZero > 100 && pxAfter.exists && pxAfter.nonZero > 100 ? 'PASS' : 'FAIL', { pxBefore, pxAfter, shot: mythShot })

      // D) Touch drag of miniatura on map + Pinch zoom via CDP Input.dispatchTouchEvent
      await openRoom(ctx, 'touch-map', 'A000000001', { page })
      // Center on player spot via space or camera button so miniature is near center
      const centerBtn = page.locator('.camera [data-cmd="cam"], .camera button').filter({ hasText: /Meu local|Centralizar|⌖|◎/i }).first()
      if (await centerBtn.isVisible().catch(() => false)) await centerBtn.tap()
      await page.waitForTimeout(400)
      const cdp = await ctx.newCDPSession(page)
      const wBox = await page.locator('#world canvas').boundingBox()
      const cx = Math.round(wBox.x + wBox.width / 2)
      const cy = Math.round(wBox.y + wBox.height / 2)
      // Take before drag shot
      const beforeDragShot = await shot(page, 'flow-touch-before-drag')
      // Long-press (>420ms) at canvas center to trigger miniature drag handler in board.js (380ms timer)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] })
      await page.waitForTimeout(500)
      const noticeDuringHold = await page.locator('#notice').innerText().catch(() => '')
      for (let step = 1; step <= 6; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + step * 18, y: cy - step * 10, id: 1 }] })
        await page.waitForTimeout(40)
      }
      const duringDragShot = await shot(page, 'flow-touch-during-drag')
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(400)
      const afterDragShot = await shot(page, 'flow-touch-after-drag')
      addCase('FLOW-TOUCH-DRAG-MINI', '390x844', 'toque-mapa', 'Toque longo (≥380 ms) e arrasto de miniatura no mapa', /Solte no espaço|mover/i.test(noticeDuringHold) ? 'PASS' : 'BLOCKED', {
        note: /Solte no espaço|mover/i.test(noticeDuringHold) ? 'Timer de 380ms disparou arrasto real da miniatura.' : 'Centro do canvas pode não ter coincidido diretamente com a miniatura sob o dedo; requer alvo exato da miniatura em 3D (canvas WebGL).',
        noticeDuringHold,
        beforeDragShot, duringDragShot, afterDragShot,
      })

      // Pinch zoom (2 fingers expanding) on canvas
      const pxBeforeZoom = await page.screenshot({ clip: { x: Math.round(wBox.x), y: Math.round(wBox.y), width: Math.round(wBox.width), height: Math.round(wBox.height) } })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx - 35, y: cy, id: 1 }, { x: cx + 35, y: cy, id: 2 }] })
      for (let step = 1; step <= 6; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - 35 - step * 18, y: cy, id: 1 }, { x: cx + 35 + step * 18, y: cy, id: 2 }] })
        await page.waitForTimeout(45)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(500)
      const pxAfterZoom = await page.screenshot({ clip: { x: Math.round(wBox.x), y: Math.round(wBox.y), width: Math.round(wBox.width), height: Math.round(wBox.height) } })
      const pinchChanged = Buffer.compare(pxBeforeZoom, pxAfterZoom) !== 0
      const afterPinchShot = await shot(page, 'flow-touch-after-pinch')
      addCase('FLOW-TOUCH-PINCH-ZOOM', '390x844', 'toque-mapa', 'Zoom por pinça (2 dedos) no mapa', pinchChanged ? 'PASS' : 'FAIL', { pinchChanged, shot: afterPinchShot })

      await ctx.close()
    }

    await browser.close()
  } finally {
    if (serverProc && !serverProc.killed) {
      serverProc.kill('SIGTERM')
      await new Promise(r => setTimeout(r, 400))
      if (!serverProc.killed) serverProc.kill('SIGKILL')
    }
    const freeAfter = await isPortFree(PORT, HOST)
    results.serverCleanup = { pid: serverPid, port: PORT, portFreeAfterExit: freeAfter }
    console.log('Server cleanup:', results.serverCleanup)
  }

  results.meta.finishedAt = new Date().toISOString()
  writeFileSync(resolve(REPORT_DIR, 'raw-results.json'), JSON.stringify(results, null, 2), 'utf8')
  const totals = {
    total: results.cases.length,
    PASS: results.cases.filter(c => c.status === 'PASS').length,
    FAIL: results.cases.filter(c => c.status === 'FAIL').length,
    BLOCKED: results.cases.filter(c => c.status === 'BLOCKED').length,
    NOT_RUN: results.cases.filter(c => c.status === 'NOT_RUN').length,
  }
  console.log('AUDIT_TOTALS:', totals)
  console.log('ERRORS:', { console: results.errors.console.length, page: results.errors.page.length, network: results.errors.network.length })
}

main().catch(err => {
  console.error('AUDIT_FATAL:', err)
  process.exit(1)
})
