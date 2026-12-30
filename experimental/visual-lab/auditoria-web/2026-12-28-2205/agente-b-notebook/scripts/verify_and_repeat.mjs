import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { store } from '../../../../../../server/store.js'
import { lobby, join, apply } from '../../../../../../server/engine.js'

const ROOT = 'C:/Users/levya/Documents/Arkham Experimental'
const AUDIT_DIR = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-b-notebook')
const DB_PATH = resolve(AUDIT_DIR, 'db/audit.sqlite')
const SHOT_DIR = resolve(AUDIT_DIR, 'shots')
const REPORT_DIR = resolve(AUDIT_DIR, 'report')
const PORT = 4412
const HOST = '127.0.0.1'
const BASE_URL = `http://${HOST}:${PORT}`
mkdirSync(SHOT_DIR, { recursive: true })
mkdirSync(REPORT_DIR, { recursive: true })

const HEROES = ['agnes-baker', 'tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley', 'rex-murphy']
const NAMES = ['Clara', 'Bruno', 'Helena', 'Lucas', 'Sofia', 'Mateus']
const TOKENS = {}

function makeGame6() {
  let g = lobby('TMP0000000', 'approach_of_azathoth')
  for (let i = 0; i < 6; i++) join(g, NAMES[i])
  g.players.forEach((p, idx) => { p.hero = HEROES[idx]; p.choice = 0 })
  g = apply(g, 0, { a: 'start', expanded: true })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  return g
}
function giveCard(g, key, owner = 0) {
  const deck = key.split('-')[0]
  const ix = g.piles[deck]?.indexOf(key)
  if (ix >= 0) g.piles[deck].splice(ix, 1)
  const card = { id: 'seed-' + key + '-' + Math.random().toString(36).slice(2, 6), key, zone: 'Mão', owner, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' }
  g.table.push(card)
  return card
}
function saveSeed(s, code, game) {
  const token = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(token).digest('hex')
  game.code = code
  s.save({ game, keys: [digest] }, game)
  TOKENS[code] = { code, seat: 0, token, name: 'Clara' }
}

function seedRepeatRooms() {
  const s = store(DB_PATH)
  try {
    for (const code of ['AC10000001', 'AC10000002', 'AC20000001', 'AC30000001']) {
      const g = makeGame6()
      g.track.Pistas = 3; g.track.Perdição = 5
      g.players[0].stats.Dinheiro = 6; g.players[0].stats.Pistas = 2
      g.players[0].stats.Vida = 3; g.players[0].stats.Sanidade = 3
      const a = giveCard(g, 'aliados-9-9053b8', 0); a.damage = 1; a.horror = 1
      const gr = giveCard(g, 'aliados-0-b0615c', 0); gr.damage = 1; gr.horror = 1
      giveCard(g, 'itens-5-89b936', 0)
      giveCard(g, 'feiticos-8-a8dd7c', 0)
      const ck = g.piles.monstros.find(k => /monstros-4-|monstros-5-|monstros-6-/.test(k)) || g.piles.monstros[0]
      if (ck) {
        const ix = g.piles.monstros.indexOf(ck); if (ix >= 0) g.piles.monstros.splice(ix, 1)
        g.table.push({ id: 'seed-cultist', key: ck, zone: 'Mapa', owner: null, spot: g.players[0].spot, angle: 0, damage: 0, side: 'front', engaged: 0, exhausted: false })
      }
      const ev = g.piles.eventos.shift(); if (ev) g.discards.eventos.push(ev)
      g.tokens.push({ id: 'tok-d1', type: 'Perdição', spot: g.players[0].spot })
      saveSeed(s, code, g)
    }
    // Harm allocation seed for 150%
    {
      let g = makeGame6()
      const a = giveCard(g, 'aliados-9-9053b8', 0); a.damage = 1
      giveCard(g, 'aliados-0-b0615c', 0)
      g.players[0].stats.Vida = 4; g.players[0].stats.Sanidade = 4
      g = apply(g, 0, { a: 'injury', damage: 2, horror: 2, direct: false })
      saveSeed(s, 'AC10000005', g)
    }
    // Long encounter seed for 150%
    {
      let g = makeGame6()
      g.players[0].spot = 'Ilha Não Visitada'; g.players[0].stats.Dinheiro = 8; g.phase = 2; g.turn = 0
      const key = 'distrito_comercial-7-17602e'
      const ix = g.piles.distrito_comercial.indexOf(key); if (ix >= 0) g.piles.distrito_comercial.splice(ix, 1)
      g.piles.distrito_comercial.unshift(key)
      const a1 = apply(g, 0, { a: 'encounter', hand: true })
      const card = a1.table.at(-1)
      g = a1.story?.op ? a1 : apply(a1, 0, { a: 'story', id: card.id, expected: a1.revision })
      saveSeed(s, 'AC10000003', g)
    }
  } finally { s.close() }
}

async function waitForServer(url, ms = 15000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(url); if (r.ok) return } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw new Error('Server timeout')
}

async function openSeed(page, code, vp, figures = 'off') {
  const errs = []
  const onC = m => { if (m.type() === 'error') errs.push('console:' + m.text()) }
  const onP = e => errs.push('page:' + e.message)
  page.on('console', onC)
  page.on('pageerror', onP)
  try {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.goto(`${BASE_URL}/?e2e=1&init=1`, { waitUntil: 'domcontentloaded' })
    await page.evaluate(({ tokens, figures }) => {
      localStorage.setItem('player', 'Clara')
      localStorage.setItem('rooms', JSON.stringify(tokens))
      localStorage.setItem('figures', figures)
      localStorage.setItem('motion', 'off')
    }, { tokens: TOKENS, figures })
    await page.goto(`${BASE_URL}/?e2e=1&r=${code}#${code}`, { waitUntil: 'domcontentloaded' })
    await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 30000 })
    await page.waitForTimeout(1400)
  } catch (e) {
    const body = await page.evaluate(() => document.body.innerText.slice(0, 300)).catch(() => '')
    console.error('openSeed failed for', code, 'errs:', errs, 'body:', body)
    throw e
  } finally {
    page.off('console', onC)
    page.off('pageerror', onP)
  }
}

// Precision WCAG 2.1 contrast calculator:
// - Uses element's OWN background fill gradient (filtering out 1px decorative border lines)
// - Otherwise composites rgba background colors up the ancestor chain
function precisionContrastFn(contextLabel) {
  return (ctxLbl) => {
    const parseColor = (str) => {
      if (!str || str === 'transparent') return [0, 0, 0, 0]
      let m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i)
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]
      if (str.startsWith('#')) {
        const h = str.slice(1)
        if (h.length === 3) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16), 1]
        if (h.length === 4) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16), parseInt(h[3]+h[3],16)/255]
        if (h.length === 6) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), 1]
        if (h.length === 8) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), parseInt(h.slice(6,8),16)/255]
      }
      return null
    }
    const blend = (fg, bg) => {
      const a = fg[3] + bg[3] * (1 - fg[3])
      if (!a) return [0, 0, 0, 0]
      return [(fg[0]*fg[3]+bg[0]*bg[3]*(1-fg[3]))/a, (fg[1]*fg[3]+bg[1]*bg[3]*(1-fg[3]))/a, (fg[2]*fg[3]+bg[2]*bg[3]*(1-fg[3]))/a, a]
    }
    const lum = ([r, g, b]) => {
      const f = c => { const s = c/255; return s <= 0.03928 ? s/12.92 : Math.pow((s+0.055)/1.055, 2.4) }
      return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b)
    }
    const ratio = (c1, c2) => { const l1 = lum(c1), l2 = lum(c2); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05) }
    const hex = ([r, g, b]) => '#' + [r,g,b].map(v => Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('')

    const avgGradColor = (bgImg) => {
      if (!bgImg || bgImg === 'none') return null
      // Extract non-repeating fill gradients (skip decorative 1px/30px corner rules)
      const parts = bgImg.split(/,(?![^(]*\))/)
      for (const p of parts) {
        if (!/gradient\(/i.test(p)) continue
        const matches = p.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi) || []
        const cols = matches.map(parseColor).filter(Boolean)
        if (cols.length >= 2) {
          // Return both darkest and lightest stop (skip single-color decorative bars like linear-gradient(gold, gold))
          const distinct = new Set(cols.map(hex))
          if (distinct.size >= 2) return cols
        }
      }
      return null
    }

    const resolveEffectiveBg = (el) => {
      let cur = el
      let layers = []
      let note = 'solid'
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur)
        const stops = avgGradColor(cs.backgroundImage)
        if (stops) {
          const avg = stops.reduce((acc, c) => [acc[0]+c[0], acc[1]+c[1], acc[2]+c[2], acc[3]+c[3]], [0,0,0,0]).map(x => x / stops.length)
          layers.push({ col: avg, stops, tag: cur.tagName.toLowerCase(), id: cur.id })
          note = 'gradient-stops'
          if (avg[3] >= 0.95) break
        } else {
          const bc = parseColor(cs.backgroundColor)
          if (bc && bc[3] > 0) {
            layers.push({ col: bc, stops: null, tag: cur.tagName.toLowerCase(), id: cur.id })
            if (bc[3] >= 0.98) break
          }
        }
        cur = cur.parentElement
      }
      // Composite bottom-up from canvas base
      let base = [7, 13, 15, 1]
      for (let i = layers.length - 1; i >= 0; i--) {
        base = blend(layers[i].col, base)
      }
      // If top-most layer was a gradient, test against all its stops composited over parent base
      let worst = base, best = base
      if (layers[0]?.stops) {
        let parentBase = [7, 13, 15, 1]
        for (let i = layers.length - 1; i >= 1; i--) parentBase = blend(layers[i].col, parentBase)
        const cStops = layers[0].stops.map(s => blend(s, parentBase))
        return { bg: base, stops: cStops, note }
      }
      return { bg: base, stops: null, note }
    }

    const targets = [
      ['Primary Home', '.welcome .primary'],
      ['Primary Turn', '#turnBox .primary'],
      ['Primary Modal', '#modal .primary'],
      ['Primary Popover', '.actionPopover .primary'],
      ['Action Count', '.actionCount'],
      ['Action Normal', '.actionChip:not(.restricted) .chipMain'],
      ['Action Restricted', '.actionChip.restricted .chipMain'],
      ['Action Info ?', '.actionChip .chipInfo'],
      ['Skill +/- (unfocused)', '.skillCtrl button:not(:disabled)'],
      ['Skill Label', '.skillMeta span'],
      ['Stat Label', '#side .stat small'],
      ['Stat Value', '#side .stat b'],
      ['Guide Text', '.guide'],
      ['Undo Disabled', '#top .undoTop:disabled'],
      ['Feed Text', '#feed p'],
      ['Top Brand', '#top .brand'],
      ['Top Round', '#top .round'],
      ['Top Clock', '#top .round [data-clock]'],
      ['Modal Title', '#modal h2'],
      ['Modal Body p', '#modal p'],
      ['Modal Small', '#modal small'],
      ['Modal Option Restricted Btn', '#modal .option.restricted button'],
      ['Modal Option Restricted Small', '#modal .option.restricted small'],
      ['Modal RuleHelp', '#modal .ruleHelp'],
      ['Modal Remaining', '#remaining'],
      ['Modal Close', '#modal [data-cmd="close"]'],
      ['Hand Flag Lit', '.handFlag>span.lit'],
      ['Tab Inactive', '.tabs [data-cmd="tab"]:not(.active)'],
      ['Tab Active', '.tabs [data-cmd="tab"].active'],
      ['Lobby Taken', '.heroes .taken'],
      ['Home Link', '.welcome .links button'],
      ['Home Eyebrow', '.welcome .eyebrow'],
      ['Home Footer', '.home footer'],
    ]

    const out = []
    for (const [name, sel] of targets) {
      const el = document.querySelector(sel)
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const cs = getComputedStyle(el)
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)
      if (!text) continue
      let effOp = 1, c = el
      while (c && c.nodeType === 1) { effOp *= parseFloat(getComputedStyle(c).opacity || '1'); c = c.parentElement }
      const fgRaw = parseColor(cs.color)
      const fgEff = [fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * effOp]
      const { bg, stops, note } = resolveEffectiveBg(el)
      const fgComp = blend(fgEff, bg)
      const avgRatio = ratio(fgComp, bg)
      let minRatio = avgRatio, maxRatio = avgRatio, worstBg = bg
      if (stops) {
        minRatio = Infinity; maxRatio = 0
        for (const st of stops) {
          const rt = ratio(blend(fgEff, st), st)
          if (rt < minRatio) { minRatio = rt; worstBg = st }
          if (rt > maxRatio) maxRatio = rt
        }
      }
      const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400
      const isLarge = fs >= 24 || (fs >= 18.66 && fw >= 700)
      const thr = isLarge ? 3.0 : 4.5
      out.push({
        context: ctxLbl, name, sel, text,
        fg: hex(fgComp), bg: hex(worstBg), avgBg: hex(bg),
        effOpacity: +effOp.toFixed(2), fontSize: +fs.toFixed(1), fontWeight: fw, isLarge, threshold: thr,
        avgRatio: +avgRatio.toFixed(2), minRatio: +minRatio.toFixed(2), maxRatio: +maxRatio.toFixed(2),
        note, passMinAA: minRatio >= thr, passAvgAA: avgRatio >= thr,
        isDisabled: el.matches(':disabled') || el.hasAttribute('disabled'),
      })
    }
    return out
  }
}

async function inspectTopAndScroll(page, label) {
  return page.evaluate((lbl) => {
    const vw = window.innerWidth, vh = window.innerHeight
    const game = document.querySelector('.game')
    const top = document.getElementById('top')
    const dock = document.getElementById('dock')
    const tray = document.getElementById('tray')
    const world = document.getElementById('world')
    const turnBox = document.getElementById('turnBox')
    const players = document.querySelector('#top .players')
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } }
    const checkBtn = sel => {
      const el = document.querySelector(sel)
      const r = rect(el)
      return r ? { ...r, clippedX: r.r > vw + 1 || r.x < -1, clippedY: r.b > vh + 1 || r.y < -1, text: el.textContent.trim().slice(0, 24) } : null
    }
    // Try scrolling vertically
    const preY = window.scrollY
    window.scrollTo(0, 9999)
    const postY = window.scrollY
    window.scrollTo(0, preY)
    // Check game overflow style
    const gameCs = game ? getComputedStyle(game) : null
    return {
      label: lbl, vw, vh, dpr: window.devicePixelRatio,
      docScrollW: document.documentElement.scrollWidth, docScrollH: document.documentElement.scrollHeight,
      windowCanScrollY: postY > 0, maxScrollY: postY,
      gameOverflow: gameCs ? { overflow: gameCs.overflow, overflowX: gameCs.overflowX, overflowY: gameCs.overflowY, height: gameCs.height } : null,
      gameRect: rect(game), topRect: rect(top), worldRect: rect(world), trayRect: rect(tray), dockRect: rect(dock), turnBoxRect: rect(turnBox),
      buttons: {
        findCard: checkBtn('#top [data-v="findCard"]'),
        tools: checkBtn('#top [data-v="tools"]'),
        admin: checkBtn('#top [data-v="admin"]'),
        nextTurn: checkBtn('#turnBox [data-cmd="next"]'),
      },
      playersOverflow: players ? { scrollW: players.scrollWidth, clientW: players.clientWidth, overflow: players.scrollWidth - players.clientWidth, avatarCount: players.querySelectorAll('.avatar').length } : null,
      actionBarClipped: (() => {
        const ab = document.getElementById('actionBar')
        if (!ab) return null
        return { ...rect(ab), scrollW: ab.scrollWidth, clientW: ab.clientWidth, overflowX: ab.scrollWidth - ab.clientWidth }
      })(),
      cardStrip: (() => {
        const st = document.querySelector('#tray .strip')
        return st ? { ...rect(st), scrollW: st.scrollWidth, clientW: st.clientWidth } : null
      })(),
      skillUnfocusedOpacity: (() => {
        const b = document.querySelector('.skillCtrl button:not(:disabled)')
        return b ? getComputedStyle(b).opacity : null
      })(),
    }
  }, label)
}

async function main() {
  seedRepeatRooms()
  const server = spawn(process.execPath, ['server/main.js'], {
    cwd: ROOT,
    env: { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let browser
  const out = { meta: { at: new Date().toISOString(), port: PORT, dbPath: DB_PATH }, precisionContrast: [], zoomChecks: {}, repeats: {}, checkboxGap: null, cardLoadCheck: null, drawerTabOrder: null }
  try {
    await waitForServer(BASE_URL)
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
    out.meta.browserVersion = browser.version()

    // A) Precision contrast on 1366x768
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 })
      const p = await ctx.newPage()
      await p.goto(`${BASE_URL}/?e2e=1&menu`, { waitUntil: 'domcontentloaded' })
      await p.locator('.welcome nav button').first().waitFor({ state: 'visible' })
      out.precisionContrast.push(...await p.evaluate(precisionContrastFn(), 'home'))

      await openSeed(p, 'AC10000001', { width: 1366, height: 768 }, 'off')
      out.precisionContrast.push(...await p.evaluate(precisionContrastFn(), 'mesa-6p'))

      // Check card image loading over 5s (transient vs persistent card-backs)
      const imgCount = async () => p.evaluate(() => {
        const imgs = [...document.querySelectorAll('#tray .strip img[data-card]')]
        return { total: imgs.length, withSrc: imgs.filter(i => i.getAttribute('src')).length }
      })
      const t0 = await imgCount()
      await p.waitForTimeout(3000)
      const t3 = await imgCount()
      out.cardLoadCheck = { at1400ms: t0, at4400ms: t3 }

      // Measure Magia de Sangue checkbox gap in Recursos modal
      await p.locator('#tray [data-cmd="open"][data-v="resources"]').click()
      await p.locator('#modal[open]').waitFor({ state: 'visible' })
      out.checkboxGap = await p.evaluate(() => {
        const lbl = [...document.querySelectorAll('#modal .check')].find(l => /Magia de Sangue/i.test(l.textContent))
        if (!lbl) return null
        const inp = lbl.querySelector('input')
        const lr = lbl.getBoundingClientRect(), ir = inp.getBoundingClientRect()
        const range = document.createRange()
        const textNode = [...lbl.childNodes].find(n => n.nodeType === 3 && n.textContent.trim())
        range.selectNodeContents(textNode)
        const tr = range.getBoundingClientRect()
        return { labelWidth: Math.round(lr.width), inputRight: Math.round(ir.right), textLeft: Math.round(tr.left), gapPx: Math.round(tr.left - ir.right), display: getComputedStyle(lbl).display }
      })
      await p.keyboard.press('Escape')

      // Check action modal contrast
      await p.locator('#actionBar [data-cmd="open"][data-v="actions"]').click()
      await p.locator('#modal[open]').waitFor({ state: 'visible' })
      out.precisionContrast.push(...await p.evaluate(precisionContrastFn(), 'acoes-modal'))
      await p.keyboard.press('Escape')

      // Check popover contrast + Escape repeat
      await p.locator('#actionBar [data-cmd="expandAction"][data-v="Atacar"]').click()
      await p.waitForTimeout(150)
      out.precisionContrast.push(...await p.evaluate(precisionContrastFn(), 'action-popover'))
      await p.keyboard.press('Escape')
      await p.waitForTimeout(150)
      out.repeats.popoverEscStaysOpen_r2 = await p.locator('.actionPopover').count() > 0
      await p.locator('#actionBar .actionPopover [data-cmd="expandAction"]').first().click()

      // Check Ferramentas Tab order repeat
      await p.locator('[data-cmd="menu"][data-v="tools"]').focus()
      await p.keyboard.press('Enter')
      await p.waitForTimeout(150)
      await p.keyboard.press('Tab')
      out.drawerTabOrder = await p.evaluate(() => ({
        tag: document.activeElement?.tagName,
        cmd: document.activeElement?.dataset?.cmd,
        v: document.activeElement?.dataset?.v,
        text: document.activeElement?.textContent?.trim(),
        inDrawer: !!document.activeElement?.closest('#menu-tools'),
      }))
      await p.keyboard.press('Escape')

      // Check Vista drawer overlapping #unstable repeat
      await p.locator('[data-cmd="menu"][data-v="view"]').click()
      await p.waitForTimeout(150)
      out.repeats.vistaOverlapsUnstable_r2 = await p.evaluate(() => {
        const a = document.getElementById('unstable')?.getBoundingClientRect()
        const b = document.getElementById('menu-view')?.getBoundingClientRect()
        if (!a || !b) return null
        return { area: Math.round(Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left)) * Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))) }
      })
      await p.keyboard.press('Escape')

      // Check card zoom button visibility (is Reduzir / Virar reachable without scrolling?)
      const firstCard = p.locator('#tray .strip button[data-cmd="card"]').first()
      await firstCard.click()
      await p.locator('#modal[open]').waitFor({ state: 'visible' })
      await p.locator('#modal [data-cmd="zoom"]').click()
      await p.waitForTimeout(200)
      out.repeats.cardZoomButtonsCutOff = await p.evaluate(() => {
        const m = document.getElementById('modal')
        const mr = m.getBoundingClientRect()
        const z = m.querySelector('[data-cmd="zoom"]')
        const zr = z?.getBoundingClientRect()
        return { modalScrollH: m.scrollHeight, modalClientH: m.clientHeight, zoomBtnBottom: zr ? Math.round(zr.bottom) : null, modalBottom: Math.round(mr.bottom), visibleWithoutScroll: zr ? zr.bottom <= mr.bottom : false }
      })
      await p.keyboard.press('Escape')

      await ctx.close()
    }

    // B) 125% (1093x614 @ 1.25x) repeat + top clipping test
    {
      const vp = { width: 1093, height: 614, scale: 1.25 }
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale })
      const p = await ctx.newPage()
      await openSeed(p, 'AC20000001', vp, 'off')
      out.zoomChecks['125_1366x768'] = await inspectTopAndScroll(p, '125_1366x768')
      // Try clicking admin (☰) directly to confirm unreachability via mouse
      let adminClickErr = null
      try { await p.locator('#top [data-v="admin"]').click({ timeout: 3000 }) } catch (e) { adminClickErr = e.message.split('\n')[0] }
      out.zoomChecks['125_1366x768'].adminClickError = adminClickErr
      await ctx.close()
    }

    // C) 150% (911x512 @ 1.5x) complete inspection + screenshots
    {
      const vp = { width: 911, height: 512, scale: 1.5 }
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale })
      const p = await ctx.newPage()
      await openSeed(p, 'AC10000002', vp, 'on')
      await p.waitForTimeout(300)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-02-mesa-6p-v2.png') })
      out.zoomChecks['150_1366x768'] = await inspectTopAndScroll(p, '150_1366x768')
      let toolsErr = null, adminErr = null
      try { await p.locator('#top [data-v="tools"]').click({ timeout: 2500 }) } catch (e) { toolsErr = e.message.split('\n')[0] }
      try { await p.locator('#top [data-v="admin"]').click({ timeout: 2500 }) } catch (e) { adminErr = e.message.split('\n')[0] }
      out.zoomChecks['150_1366x768'].toolsClickError = toolsErr
      out.zoomChecks['150_1366x768'].adminClickError = adminErr

      // Action modal at 150%
      await p.locator('#actionBar [data-cmd="open"][data-v="actions"]').click()
      await p.locator('#modal[open]').waitFor({ state: 'visible' })
      await p.waitForTimeout(250)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-06-acoes-modal.png') })
      await p.keyboard.press('Escape')

      // Action popover at 150%
      await p.locator('#actionBar [data-cmd="expandAction"][data-v="Atacar"]').click()
      await p.waitForTimeout(200)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-05-acao-popover.png') })
      await p.keyboard.press('Escape')

      // Long encounter at 150%
      await openSeed(p, 'AC10000003', vp, 'off')
      await p.waitForTimeout(350)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-13-encontro-longo.png') })
      out.zoomChecks['150_1366x768_encounter'] = await p.evaluate(() => {
        const m = document.querySelector('#modal[open]')
        return m ? { scrollH: m.scrollHeight, clientH: m.clientHeight, overflowX: m.scrollWidth - m.clientWidth } : null
      })

      // Harm allocation at 150%
      await openSeed(p, 'AC10000005', vp, 'off')
      await p.waitForTimeout(350)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-14-dano-horror.png') })
      out.zoomChecks['150_1366x768_harm'] = await p.evaluate(() => {
        const m = document.querySelector('#modal[open]')
        return m ? { scrollH: m.scrollHeight, clientH: m.clientHeight, overflowX: m.scrollWidth - m.clientWidth } : null
      })

      // Open Config via keyboard? No, open via menu or home link
      await p.goto(`${BASE_URL}/?e2e=1&menu`, { waitUntil: 'domcontentloaded' })
      await p.locator('.links [data-v="config"]').click()
      await p.locator('#modal[open]').waitFor({ state: 'visible' })
      await p.waitForTimeout(200)
      await p.screenshot({ path: resolve(SHOT_DIR, '1366x768_150-08-config.png') })
      await p.keyboard.press('Escape')
      await ctx.close()
    }

    // D) 1280x720 @ 150% (853x480 @ 1.5x)
    {
      const vp = { width: 853, height: 480, scale: 1.5 }
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale })
      const p = await ctx.newPage()
      await openSeed(p, 'AC30000001', vp, 'off')
      await p.waitForTimeout(300)
      await p.screenshot({ path: resolve(SHOT_DIR, '1280x720_150-mesa-6p.png') })
      out.zoomChecks['150_1280x720'] = await inspectTopAndScroll(p, '150_1280x720')
      let toolsErr = null, adminErr = null
      try { await p.locator('#top [data-v="tools"]').click({ timeout: 2500 }) } catch (e) { toolsErr = e.message.split('\n')[0] }
      try { await p.locator('#top [data-v="admin"]').click({ timeout: 2500 }) } catch (e) { adminErr = e.message.split('\n')[0] }
      out.zoomChecks['150_1280x720'].toolsClickError = toolsErr
      out.zoomChecks['150_1280x720'].adminClickError = adminErr
      await ctx.close()
    }

    // E) 1280x720 @ 125% (1024x576 @ 1.25x) quick check
    {
      const vp = { width: 1024, height: 576, scale: 1.25 }
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale })
      const p = await ctx.newPage()
      await openSeed(p, 'AC30000001', vp, 'off')
      await p.waitForTimeout(300)
      await p.screenshot({ path: resolve(SHOT_DIR, '1280x720_125-mesa-6p.png') })
      out.zoomChecks['125_1280x720'] = await inspectTopAndScroll(p, '125_1280x720')
      await ctx.close()
    }

    // F) Repeat Lobby "Iniciar partida" clipping & checkbox gap across 1366x768 & 1280x720
    out.lobbyAsideChecks = []
    for (const vp of [{ width: 1366, height: 768, scale: 1 }, { width: 1280, height: 720, scale: 1 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale })
      const p = await ctx.newPage()
      await p.goto(`${BASE_URL}/?e2e=1&menu`, { waitUntil: 'domcontentloaded' })
      await p.locator('[data-cmd="open"][data-v="create"]').click()
      await p.fill('#name', 'Clara')
      await p.selectOption('#scenario', 'approach_of_azathoth')
      await p.locator('#connect button.primary').click()
      await p.locator('.lobby h2').first().waitFor({ state: 'visible' })
      await p.locator('[data-cmd="choose"][data-v="diana-stanley"]').click()
      await p.waitForTimeout(200)
      const chk = await p.evaluate(() => {
        const aside = document.querySelector('.party aside')
        const btn = aside?.querySelector('[data-cmd="start"]')
        const lbl = aside?.querySelector('label:has(#expanded)')
        const inp = lbl?.querySelector('input')
        const ar = aside?.getBoundingClientRect(), br = btn?.getBoundingClientRect(), ir = inp?.getBoundingClientRect()
        const txt = lbl ? [...lbl.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()) : null
        const rg = document.createRange(); if (txt) rg.selectNodeContents(txt)
        const tr = txt ? rg.getBoundingClientRect() : null
        return {
          asideRight: ar ? Math.round(ar.right) : null,
          startBtnW: br ? Math.round(br.width) : null,
          startBtnRight: br ? Math.round(br.right) : null,
          startBtnOverflow: br && ar ? Math.round(br.right - ar.right) : null,
          startBtnScrollW: btn ? btn.scrollWidth : null,
          startBtnClientW: btn ? btn.clientWidth : null,
          checkboxGapPx: tr && ir ? Math.round(tr.left - ir.right) : null,
        }
      })
      out.lobbyAsideChecks.push({ vp: `${vp.width}x${vp.height}`, ...chk })
      if (vp.width === 1280) {
        await p.locator('.party aside').screenshot({ path: resolve(SHOT_DIR, 'lobby-aside-1280x720.png') })
      }
      await ctx.close()
    }

  } finally {
    await browser?.close()
    if (server.exitCode === null) {
      server.kill()
      await new Promise(r => { const t = setTimeout(r, 1500); server.once('exit', () => { clearTimeout(t); r() }) })
    }
    writeFileSync(resolve(REPORT_DIR, 'zoom_repeat.json'), JSON.stringify(out, null, 2), 'utf8')
    console.log('zoom_repeat.json gravado; server exitCode:', server.exitCode)
  }
}
main().catch(e => { console.error(e); process.exit(1) })
