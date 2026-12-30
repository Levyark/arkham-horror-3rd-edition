import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import net from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { lobby, join, apply, catalog } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = resolve('C:/Users/levya/Documents/Arkham Experimental')
const OUT = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/verificador-bloqueios')
const DB_DIR = resolve(OUT, 'db')
const REPORT_DIR = resolve(OUT, 'report')
mkdirSync(DB_DIR, { recursive: true })
mkdirSync(REPORT_DIR, { recursive: true })

const DB_PATH = resolve(DB_DIR, 'verify.sqlite')
const HOST = '127.0.0.1'
const PORT = 4419
const BASE_URL = `http://${HOST}:${PORT}`

const PLAYERS = [
  { name: 'Clara', hero: 'agnes-baker' },
  { name: 'Bruno', hero: 'tommy-muldoon' },
  { name: 'Helena', hero: 'stella-clark' },
  { name: 'Lucas', hero: 'mark-harrigan' },
  { name: 'Sofia', hero: 'diana-stanley' },
  { name: 'Mateus', hero: 'rex-murphy' },
]
const EXCLUDED = ['nathaniel-cho', 'bob-jenkins']

const digest = s => createHash('sha256').update(s).digest('hex')
const wait = ms => new Promise(r => setTimeout(r, ms))

async function isPortFree(port, host = HOST) {
  return new Promise(res => {
    const s = net.createServer()
    s.once('error', () => res(false))
    s.once('listening', () => s.close(() => res(true)))
    s.listen(port, host)
  })
}

async function waitForHttp(url, timeoutMs = 15000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    try { if ((await fetch(url)).ok) return } catch {}
    await wait(200)
  }
  throw new Error('Timeout waiting for HTTP ' + url)
}

function readDb(code) {
  const db = new DatabaseSync(DB_PATH, { readOnly: true })
  try {
    return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(code).data).game
  } finally {
    db.close()
  }
}

function pullExactKey(g, k) {
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].indexOf(k)
    if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
  }
  throw new Error(`Key ${k} not found in piles`)
}

function seed6(s, code, prepare) {
  let g = lobby(code, 'approach_of_azathoth')
  PLAYERS.forEach((p, i) => {
    if (EXCLUDED.includes(p.hero)) throw new Error('Excluded hero!')
    join(g, p.name)
    g.players[i].hero = p.hero
    g.players[i].choice = 0
  })
  g = apply(g, 0, { a: 'start', expanded: true })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) {
      c.engaged = null
      c.exhausted = true
    }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, {
      a: 'answer',
      nonce: q.nonce,
      ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }),
    })
  }
  if (prepare) g = prepare(g) || g
  const entries = PLAYERS.map((p, seat) => {
    const token = randomBytes(32).toString('hex')
    return { code, token, name: p.name, seat, digest: digest(token) }
  })
  s.save({ game: g, keys: entries.map(e => e.digest) }, g)
  return entries.map(({ code, token, name, seat }) => ({ code, token, name, seat }))
}

function seedLobby(s, code) {
  const g = lobby(code, 'approach_of_azathoth')
  join(g, PLAYERS[0].name)
  g.players[0].hero = PLAYERS[0].hero
  g.players[0].choice = 0
  const token = randomBytes(32).toString('hex')
  s.save({ game: g, keys: [digest(token)] }, g)
  return { code, token, name: PLAYERS[0].name, seat: 0 }
}

function summarizePatch(msg) {
  const out = { t: Date.now(), keys: Object.keys(msg) }
  if (msg.welcome) out.welcome = { code: msg.welcome.code, seat: msg.welcome.seat }
  if (msg.reset) out.reset = true
  if (msg.removed) out.removed = msg.removed
  if (msg.error) out.error = msg.error
  if (msg.review) out.review = true
  if (msg.switched != null) out.switched = msg.switched
  if (msg.patch) {
    const p = msg.patch
    out.patchKeys = Object.keys(p)
    if ('revision' in p) out.revision = p.revision
    if ('phase' in p) out.phase = p.phase
    if ('turn' in p) out.turn = p.turn
    if ('online' in p) out.online = p.online
    if ('story' in p) out.story = p.story ? { id: p.story.id, card: p.story.card, spot: p.story.spot, seat: p.story.seat, title: p.story.title, op: p.story.op, options: p.story.options } : null
    if ('guidedEvent' in p) out.guidedEvent = p.guidedEvent
    if ('players' in p) out.p0Encounter = p.players?.[0]?.encounter
    if ('question' in p) out.question = p.question ? { type: p.question.type, seat: p.question.seat } : null
    if ('last' in p) out.last = p.last
  }
  return out
}

async function openClient(browser, entry, { viewport, dpr = 1, hasTouch = false, isMobile = false, urlPath = '/?e2e=1', motion = 'on', quality = 'high', figures = 'eco', trackWs = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, hasTouch, isMobile })
  const page = await ctx.newPage()
  const wsLog = { openCount: 0, closed: false, closeCode: null, errors: [], sent: [], recv: [], latestOnline: null, latestStory: undefined, latestRevision: null, latestP0Encounter: null, latestGuidedEvent: null, latestReadyState: null }
  const errors = []
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  page.on('pageerror', e => errors.push('page: ' + e.message))

  if (trackWs) {
    await page.addInitScript(() => {
      window.__wsInstances = []
      const OrigWS = window.WebSocket
      window.WebSocket = function (...args) {
        const ws = new OrigWS(...args)
        window.__wsInstances.push(ws)
        return ws
      }
      window.WebSocket.prototype = OrigWS.prototype
      Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 })
    })
    page.on('websocket', ws => {
      wsLog.openCount++
      ws.on('framesent', f => {
        try {
          const m = JSON.parse(f.payload)
          if (m.a === 'image') return
          wsLog.sent.push({ t: Date.now(), msg: m })
        } catch {}
      })
      ws.on('framereceived', f => {
        try {
          const m = JSON.parse(f.payload)
          if (m.picture) return
          const sum = summarizePatch(m)
          if (sum.online != null) wsLog.latestOnline = sum.online
          if ('story' in sum) wsLog.latestStory = sum.story
          if (sum.removed?.includes('story')) wsLog.latestStory = null
          if (sum.revision != null) wsLog.latestRevision = sum.revision
          if (sum.p0Encounter != null) wsLog.latestP0Encounter = sum.p0Encounter
          if ('guidedEvent' in sum) wsLog.latestGuidedEvent = sum.guidedEvent
          if (sum.removed?.includes('guidedEvent')) wsLog.latestGuidedEvent = null
          wsLog.recv.push(sum)
        } catch {}
      })
      ws.on('close', () => { wsLog.closed = true })
      ws.on('socketerror', err => wsLog.errors.push(String(err)))
    })
  }

  await page.addInitScript(({ entry, motion, quality, figures }) => {
    localStorage.setItem('player', entry.name)
    localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
    localStorage.setItem('figures', figures)
    localStorage.setItem('quality', quality)
    localStorage.setItem('motion', motion)
    localStorage.setItem('stage', 'on')
    localStorage.setItem('arkhamSound', 'off')
    localStorage.setItem('animationScheduler', 'raf30')
  }, { entry, motion, quality, figures })

  const sep = urlPath.includes('?') ? '&' : '?'
  const targetUrl = urlPath.startsWith('/?e2e')
    ? `${BASE_URL}${urlPath}${sep}r=${entry.code}#${entry.code}`
    : `${BASE_URL}${urlPath}`
  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' })
  if (!urlPath.startsWith('/?e2e')) {
    await page.locator('[data-cmd="open"][data-v="resume"]').click()
    await page.locator('[data-cmd="resume"]').first().click()
  }
  await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
  return { ctx, page, seat: entry.seat, name: entry.name, wsLog, errors }
}

async function getWsReadyStates(page) {
  return page.evaluate(() => (window.__wsInstances || []).map(w => ({ url: w.url, readyState: w.readyState })))
}

async function runBlkSync(browser, label, code, seedEntries) {
  const clients = []
  const out = { label, code, errors: [], dbBeforeEncounter: null, encounterCardClicked: null, afterStory2s: null, afterSkip1_5s: null }
  try {
    const db0 = readDb(code)
    out.dbBeforeEncounter = {
      phase: db0.phase,
      turn: db0.turn,
      spot0: db0.players[0].spot,
      encounter0: db0.players[0].encounter,
      topPileKey: db0.piles.distrito_comercial[0],
      tableEncCards: db0.table.filter(c => c.encounter).map(c => ({ id: c.id, key: c.key, zone: c.zone, owner: c.owner, encounter: c.encounter })),
    }

    for (let i = 0; i < 6; i++) {
      clients.push(await openClient(browser, seedEntries[i], {
        viewport: { width: 1920, height: 1080 }, dpr: 1, trackWs: true,
      }))
    }
    await wait(1200)

    const wsInitial = await Promise.all(clients.map(async c => ({
      seat: c.seat, name: c.name,
      wsStates: await getWsReadyStates(c.page),
      openCount: c.wsLog.openCount,
      closed: c.wsLog.closed,
      latestOnline: c.wsLog.latestOnline,
      latestRevision: c.wsLog.latestRevision,
    })))

    // Step 1: Click Encontro on seat 0
    const revBeforeEnc = clients.map(c => c.wsLog.recv.length)
    await clients[0].page.locator('#turnBox [data-cmd="encounter"]').click()
    await clients[0].page.locator('#modal [data-cmd="story"]').waitFor({ state: 'visible', timeout: 10000 })
    const storyBtnAttr = await clients[0].page.locator('#modal [data-cmd="story"]').first().evaluate(el => ({
      cmd: el.dataset.cmd, v: el.dataset.v, text: el.textContent.trim(),
    }))
    out.encounterCardClicked = storyBtnAttr

    const dbAfterDraw = readDb(code)
    out.dbAfterEncounterClick = {
      encounter0: dbAfterDraw.players[0].encounter,
      revision: dbAfterDraw.revision,
      tableEncCards: dbAfterDraw.table.filter(c => c.encounter).map(c => ({ id: c.id, key: c.key, zone: c.zone, owner: c.owner, encounter: c.encounter })),
    }

    // Step 2: Click Resolver o encontro ([data-cmd="story"])
    const revBeforeStory = clients.map(c => c.wsLog.recv.length)
    await clients[0].page.locator('#modal [data-cmd="story"]').first().click()
    await wait(2000)

    const dbAfterStory = readDb(code)
    out.afterStory2s = {
      wsInitial,
      db: {
        revision: dbAfterStory.revision,
        encounter0: dbAfterStory.players[0].encounter,
        story: dbAfterStory.story ? { id: dbAfterStory.story.id, card: dbAfterStory.story.card, spot: dbAfterStory.story.spot, seat: dbAfterStory.story.seat, title: dbAfterStory.story.title, op: dbAfterStory.story.op, options: dbAfterStory.story.options } : null,
      },
      clients: await Promise.all(clients.map(async (c, idx) => ({
        seat: c.seat,
        name: c.name,
        wsStates: await getWsReadyStates(c.page),
        closed: c.wsLog.closed,
        wsErrors: c.wsLog.errors,
        latestOnline: c.wsLog.latestOnline,
        latestRevision: c.wsLog.latestRevision,
        latestStory: c.wsLog.latestStory,
        guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
        modalOpen: await c.page.locator('#modal[open]').count(),
        modalTitle: await c.page.locator('#modal h2').innerText().catch(() => ''),
        recvSinceEnc: c.wsLog.recv.slice(revBeforeEnc[idx]),
        recvSinceStory: c.wsLog.recv.slice(revBeforeStory[idx]),
      }))),
    }

    // Step 3: Click Recusar (storyChoice:skip)
    const revBeforeSkip = clients.map(c => c.wsLog.recv.length)
    const skipBtn = clients[0].page.locator('#modal [data-cmd="storyChoice"][data-v="skip"]')
    const skipVisible = await skipBtn.isVisible().catch(() => false)
    if (skipVisible) {
      await skipBtn.click()
      await wait(1500)
    }
    const dbAfterSkip = readDb(code)
    out.afterSkip1_5s = {
      skipVisible,
      skipSentFrames: clients[0].wsLog.sent.filter(s => s.msg.a === 'storyChoice' || s.msg.a === 'story' || s.msg.a === 'encounter'),
      db: {
        revision: dbAfterSkip.revision,
        encounter0: dbAfterSkip.players[0].encounter,
        story: dbAfterSkip.story || null,
        last: dbAfterSkip.last || null,
        tableEncCards: dbAfterSkip.table.filter(c => c.encounter).map(c => ({ id: c.id, key: c.key, zone: c.zone, owner: c.owner, encounter: c.encounter })),
      },
      clients: await Promise.all(clients.map(async (c, idx) => ({
        seat: c.seat,
        name: c.name,
        wsStates: await getWsReadyStates(c.page),
        closed: c.wsLog.closed,
        latestOnline: c.wsLog.latestOnline,
        latestRevision: c.wsLog.latestRevision,
        latestStory: c.wsLog.latestStory,
        latestP0Encounter: c.wsLog.latestP0Encounter,
        guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
        modalOpen: await c.page.locator('#modal[open]').count(),
        turnButtons: await c.page.locator('#turnBox button').allInnerTexts().catch(() => []),
        recvSinceSkip: c.wsLog.recv.slice(revBeforeSkip[idx]),
      }))),
    }

    for (const c of clients) if (c.errors.length) out.errors.push({ seat: c.seat, errors: c.errors })
  } finally {
    for (const c of clients) await c.ctx.close().catch(() => {})
  }
  return out
}

async function main() {
  for (const sfx of ['', '-wal', '-shm']) rmSync(DB_PATH + sfx, { force: true })
  if (!(await isPortFree(PORT))) throw new Error(`Port ${PORT} is already in use`)

  const s = store(DB_PATH)
  const mainSeed = seed6(s, 'FB00000010', g => {
    g.players[0].stats.Dinheiro = 6
    g = apply(g, 0, { a: 'draw', deck: 'itens', hand: true })
    return g
  })
  const syncRealSeed = seed6(s, 'FB00000001', g => {
    g.phase = 2
    g.turn = 0
    g.players[0].spot = 'Ilha Não Visitada'
    g.players[0].encounter = false
    g.players[0].stats.Dinheiro = 6
    const key = pullExactKey(g, 'distrito_comercial-7-17602e')
    g.piles.distrito_comercial.unshift(key)
    return g
  })
  const syncReverifySeed = seed6(s, 'FB00000002', g => {
    g.phase = 2
    g.turn = 0
    g.players[0].spot = 'Ilha Não Visitada'
    g.players[0].encounter = false
    g.players[0].stats.Dinheiro = 6
    const key = pullExactKey(g, 'distrito_comercial-7-17602e')
    g.table.push({ id: 'enc-rv', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Ilha Não Visitada' })
    return g
  })
  const lobbyEntry = seedLobby(s, 'FB00000020')
  const stageSeed = seed6(s, 'FB00000030', g => g)
  s.close()

  const server = spawn(process.execPath, ['server/main.js'], {
    cwd: ROOT,
    env: { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  server.stdout.on('data', d => console.log('[srv]', d.toString().trim()))
  server.stderr.on('data', d => console.error('[srv-err]', d.toString().trim()))
  let browser
  const results = {
    generatedAt: new Date().toISOString(),
    port: PORT,
    dbPath: DB_PATH,
    scenario: 'approach_of_azathoth',
    heroes: PLAYERS,
    excludedHeroes: EXCLUDED,
    checks: {},
    cleanup: null,
  }

  try {
    await waitForHttp(`${BASE_URL}/`)
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })

    // 1. BLK-TOP (DEF-A02 + B-01)
    console.log('Running 1. BLK-TOP...')
    results.checks.BLK_TOP = {}
    for (const [label, opts] of [
      ['844x390_mobile_landscape', { viewport: { width: 844, height: 390 }, dpr: 2, hasTouch: true, isMobile: true, quality: 'low' }],
      ['1366x768_150pct', { viewport: { width: 911, height: 512 }, dpr: 1.5, hasTouch: false, isMobile: false, quality: 'high' }],
    ]) {
      const c = await openClient(browser, mainSeed[0], opts)
      try {
        await wait(1200)
        results.checks.BLK_TOP[label] = await c.page.evaluate(() => {
          const top = document.getElementById('top')
          const tr = top.getBoundingClientRect()
          const ts = getComputedStyle(top)
          const btnRect = sel => {
            const el = document.querySelector(sel)
            if (!el) return null
            const r = el.getBoundingClientRect()
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2
            const inVp = r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight
            const hit = inVp ? document.elementFromPoint(cx, cy) : null
            return {
              text: el.innerText.trim().slice(0, 30),
              x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right),
              inViewport: inVp,
              tappable: !!(hit && (hit === el || el.contains(hit))),
            }
          }
          const dock = document.getElementById('dock')
          const dr = dock?.getBoundingClientRect()
          const players = top.querySelector('.players')
          const pr = players?.getBoundingClientRect()
          return {
            vw: window.innerWidth, vh: window.innerHeight, dpr: window.devicePixelRatio,
            top: {
              scrollWidth: top.scrollWidth, clientWidth: top.clientWidth,
              overflowX: ts.overflowX, flexWrap: ts.flexWrap,
              overflowsViewport: top.scrollWidth > window.innerWidth + 1,
              canScrollTop: ts.overflowX === 'auto' || ts.overflowX === 'scroll',
              rect: { x: Math.round(tr.left), y: Math.round(tr.top), r: Math.round(tr.right), h: Math.round(tr.height) },
            },
            players: players && { scrollWidth: players.scrollWidth, clientWidth: players.clientWidth, overflow: players.scrollWidth > players.clientWidth + 1, rect: { r: Math.round(pr.right) } },
            toolsBtn: btnRect('#top [data-cmd="menu"][data-v="tools"]'),
            adminBtn: btnRect('#top [data-cmd="open"][data-v="admin"]'),
            searchBtn: btnRect('#top [data-cmd="open"][data-v="search"]'),
            undoBtn: btnRect('#top [data-cmd="undo"]'),
            dock: dr && {
              top: Math.round(dr.top), bottom: Math.round(dr.bottom), height: Math.round(dr.height),
              belowFold: dr.top >= window.innerHeight,
              turnBoxTop: Math.round(document.getElementById('turnBox')?.getBoundingClientRect().top ?? -1),
              docScrollHeight: document.documentElement.scrollHeight,
            },
          }
        })
        results.checks.BLK_TOP[label].errors = c.errors
      } finally { await c.ctx.close() }
    }

    // 2. BLK-POPOVER (DEF-A01)
    console.log('Running 2. BLK-POPOVER...')
    results.checks.BLK_POPOVER = {}
    for (const [label, vp] of [['390x844', { width: 390, height: 844 }], ['844x390', { width: 844, height: 390 }]]) {
      const c = await openClient(browser, mainSeed[0], { viewport: vp, dpr: 2, hasTouch: true, isMobile: true, quality: 'low' })
      try {
        await wait(1200)
        const infoBtn = c.page.locator('#actionBar .chipInfo').first()
        const infoExists = await infoBtn.count()
        if (infoExists) {
          await infoBtn.tap()
          await wait(300)
        }
        results.checks.BLK_POPOVER[label] = await c.page.evaluate(() => {
          const bar = document.getElementById('actionBar')
          const bs = bar && getComputedStyle(bar)
          const br = bar?.getBoundingClientRect()
          const pop = document.querySelector('.actionPopover')
          const pr = pop?.getBoundingClientRect()
          const ps = pop && getComputedStyle(pop)
          const execBtn = pop?.querySelector('button.primary, button[data-cmd]')
          const er = execBtn?.getBoundingClientRect()
          let clipped = false, visibleFraction = 0, execHit = false
          if (pr && br) {
            const ix0 = Math.max(pr.left, br.left, 0), iy0 = Math.max(pr.top, br.top, 0)
            const ix1 = Math.min(pr.right, br.right, window.innerWidth), iy1 = Math.min(pr.bottom, br.bottom, window.innerHeight)
            const iArea = Math.max(0, ix1 - ix0) * Math.max(0, iy1 - iy0)
            const pArea = Math.max(1, pr.width * pr.height)
            visibleFraction = Math.round((iArea / pArea) * 1000) / 1000
            clipped = pr.top < br.top - 1 || pr.bottom > br.bottom + 1 || pr.left < br.left - 1 || pr.right > br.right + 1
          }
          if (er && er.width > 0 && er.height > 0) {
            const cx = er.left + er.width / 2, cy = er.top + er.height / 2
            const hit = (cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight) ? document.elementFromPoint(cx, cy) : null
            execHit = !!(hit && (hit === execBtn || execBtn.contains(hit)))
          }
          const popCenterHit = pr ? (() => {
            const cx = pr.left + pr.width / 2, cy = pr.top + pr.height / 2
            const hit = (cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight) ? document.elementFromPoint(cx, cy) : null
            return hit ? `${hit.tagName}#${hit.id}.${hit.className}` : null
          })() : null
          return {
            foundPopover: !!pop,
            actionBar: bar && {
              overflowX: bs.overflowX, overflowY: bs.overflowY,
              backdropFilter: bs.backdropFilter,
              rect: { x: Math.round(br.left), y: Math.round(br.top), w: Math.round(br.width), h: Math.round(br.height), r: Math.round(br.right), b: Math.round(br.bottom) },
            },
            popover: pop && {
              position: ps.position,
              rect: { x: Math.round(pr.left), y: Math.round(pr.top), w: Math.round(pr.width), h: Math.round(pr.height), r: Math.round(pr.right), b: Math.round(pr.bottom) },
              clippedByActionBar: clipped,
              visibleFractionWithinBar: visibleFraction,
              centerHit: popCenterHit,
              execBtnHit: execHit,
              insideActionBar: !!bar?.contains(pop),
            },
          }
        })
        results.checks.BLK_POPOVER[label].errors = c.errors
      } finally { await c.ctx.close() }
    }

    // 3. BLK-UNSTABLE-P0 (DEF-A06)
    console.log('Running 3. BLK-UNSTABLE-P0...')
    {
      const c = await openClient(browser, mainSeed[0], { viewport: { width: 390, height: 844 }, dpr: 2, hasTouch: true, isMobile: true, quality: 'low' })
      try {
        await c.page.waitForFunction(() => Number(document.querySelector('canvas')?.dataset.loaded || 0) >= 12, { timeout: 25000 })
        await wait(600)
        await c.page.evaluate(() => window.scrollTo(0, 0))
        await c.page.locator('[data-cmd="menu"][data-v="view"]').tap()
        await wait(150)
        await c.page.locator('[data-cmd="view"][data-v="top"]').tap()
        await wait(250)
        await c.page.evaluate(() => window.__arkhamTest?.settled?.())
        await wait(400)
        results.checks.BLK_UNSTABLE_P0 = await c.page.evaluate(() => {
          const p0 = window.__arkhamTest?.piece?.('p0')
          const hit = p0 ? document.elementFromPoint(p0.x, p0.y) : null
          const u = document.getElementById('unstable')?.getBoundingClientRect()
          return {
            p0: p0 && { x: Math.round(p0.x), y: Math.round(p0.y) },
            hitTag: hit?.tagName || null,
            hitClass: hit?.className || null,
            hitText: hit?.textContent?.trim()?.slice(0, 40) || null,
            hitInsideUnstable: !!hit?.closest('#unstable'),
            unstableRect: u && { x: Math.round(u.left), y: Math.round(u.top), r: Math.round(u.right), b: Math.round(u.bottom), w: Math.round(u.width), h: Math.round(u.height) },
          }
        })
        results.checks.BLK_UNSTABLE_P0.errors = c.errors
      } finally { await c.ctx.close() }
    }

    // 4. BLK-SYNC-C01-C02 (6 independent BrowserContexts, 2 rooms)
    console.log('Running 4A. BLK-SYNC (Room 1: real server draw from pile top)...')
    const syncRoom1 = await runBlkSync(browser, 'room1_real_server_draw', 'FB00000001', syncRealSeed)
    console.log('Running 4B. BLK-SYNC (Room 2: pre-seeded enc-rv like reverify-wide.mjs)...')
    const syncRoom2 = await runBlkSync(browser, 'room2_preseeded_enc_rv', 'FB00000002', syncReverifySeed)
    results.checks.BLK_SYNC_C01_C02 = { room1_real_draw: syncRoom1, room2_preseeded_enc_rv: syncRoom2 }

    // 5. BLK-LOBBY-ZOOM (DEF-C05/B-03 + DEF-C06/B-09)
    console.log('Running 5. BLK-LOBBY-ZOOM...')
    results.checks.BLK_LOBBY_ZOOM = { lobby: {}, cardZoom1920: null }
    for (const [label, vp] of [['1366x768', { width: 1366, height: 768 }], ['1920x1080', { width: 1920, height: 1080 }]]) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 })
      const page = await ctx.newPage()
      await page.addInitScript(({ entry }) => {
        localStorage.setItem('player', entry.name)
        localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
        localStorage.setItem('figures', 'eco')
        localStorage.setItem('quality', 'high')
        localStorage.setItem('motion', 'on')
      }, { entry: lobbyEntry })
      try {
        await page.goto(`${BASE_URL}/?e2e=1&r=${lobbyEntry.code}#${lobbyEntry.code}`, { waitUntil: 'domcontentloaded' })
        await page.locator('[data-cmd="start"]').waitFor({ state: 'visible', timeout: 20000 })
        await wait(500)
        results.checks.BLK_LOBBY_ZOOM.lobby[label] = await page.evaluate(() => {
          const btn = document.querySelector('[data-cmd="start"]')
          const r = btn?.getBoundingClientRect()
          const row = btn?.closest('.row')
          const rr = row?.getBoundingClientRect()
          const lbl = row?.querySelector('label')
          const lr = lbl?.getBoundingClientRect()
          return {
            vw: window.innerWidth, vh: window.innerHeight,
            docScrollHeight: document.documentElement.scrollHeight,
            startBtn: r && {
              text: btn.textContent.trim(),
              x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
              inViewportY: r.top >= 0 && r.bottom <= window.innerHeight,
              inViewportX: r.left >= 0 && r.right <= window.innerWidth,
              scrollWidth: btn.scrollWidth, clientWidth: btn.clientWidth,
              textClipped: btn.scrollWidth > btn.clientWidth + 1,
            },
            rowRect: rr && { w: Math.round(rr.width), h: Math.round(rr.height) },
            checkboxLabel: lbl && {
              text: lbl.textContent.trim(),
              w: Math.round(lr.width),
              computedWidth: getComputedStyle(lbl).width,
            },
          }
        })
      } finally { await ctx.close() }
    }
    // Card Zoom in 1920x1080
    {
      const c = await openClient(browser, mainSeed[0], { viewport: { width: 1920, height: 1080 }, dpr: 1 })
      try {
        await wait(1200)
        await c.page.locator('#tray .strip > button[data-cmd="card"]').first().click()
        await c.page.locator('#modal[open] [data-cmd="zoom"]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(500)
        const before = await c.page.evaluate(() => {
          const m = document.getElementById('modal')
          const img = m?.querySelector('img.read')
          const ir = img?.getBoundingClientRect()
          return {
            img: ir && { w: Math.round(ir.width), h: Math.round(ir.height) },
            modal: m && { clientH: m.clientHeight, scrollH: m.scrollHeight },
          }
        })
        await c.page.locator('#modal[open] [data-cmd="zoom"]').click()
        await wait(300)
        const after = await c.page.evaluate(() => {
          const m = document.getElementById('modal')
          const mr = m?.getBoundingClientRect()
          const img = m?.querySelector('img.read')
          const ir = img?.getBoundingClientRect()
          const btns = [...(m?.querySelectorAll('button') || [])].map(b => {
            const r = b.getBoundingClientRect()
            return { text: b.textContent.trim(), y: Math.round(r.top), b: Math.round(r.bottom), inVp: r.top >= 0 && r.bottom <= window.innerHeight, inModalVp: r.top >= mr.top && r.bottom <= mr.bottom }
          })
          return {
            readerZoomedClass: !!m?.querySelector('.reader.zoomed'),
            img: ir && { w: Math.round(ir.width), h: Math.round(ir.height), naturalW: img.naturalWidth, naturalH: img.naturalHeight },
            modal: m && { clientH: m.clientHeight, scrollH: m.scrollHeight, rectBottom: Math.round(mr.bottom) },
            totalBtns: btns.length,
            outOfVpBtns: btns.filter(b => !b.inVp).length,
            outOfModalVpBtns: btns.filter(b => !b.inModalVp).length,
            btns,
          }
        })
        results.checks.BLK_LOBBY_ZOOM.cardZoom1920 = { before, after, errors: c.errors }
      } finally { await c.ctx.close() }
    }

    // 6. BLK-STAGE-IDLE (D-01): Normal URL '/' (NO ?e2e), motion='off', figures='eco', 3s idle iso
    console.log('Running 6. BLK-STAGE-IDLE...')
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
      await ctx.addInitScript(({ entry }) => {
        localStorage.setItem('player', entry.name)
        localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
        localStorage.setItem('figures', 'eco')
        localStorage.setItem('quality', 'high')
        localStorage.setItem('motion', 'off')
        localStorage.setItem('stage', 'on')
        localStorage.setItem('arkhamSound', 'off')
        window.__glProbe = { active: false, clears: 0, frames: [] }
        let lastT
        const origClear = WebGL2RenderingContext.prototype.clear
        WebGL2RenderingContext.prototype.clear = function (mask) {
          if (window.__glProbe.active && this.canvas?.parentElement?.id === 'world') {
            window.__glProbe.clears++
            const t = document.timeline.currentTime
            if (t !== lastT) { lastT = t; window.__glProbe.frames.push(performance.now()) }
          }
          return origClear.call(this, mask)
        }
      }, { entry: stageSeed[0] })
      const page = await ctx.newPage()
      const errs = []
      page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
      page.on('pageerror', e => errs.push('page: ' + e.message))
      try {
        await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' })
        await page.locator('[data-cmd="open"][data-v="resume"]').click()
        await page.locator('[data-cmd="resume"]').first().click()
        await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        // Wait for palco-jogo.js to mount and draw
        await page.waitForFunction(() => document.getElementById('world')?.classList.contains('comPalco'), null, { timeout: 30000 }).catch(() => {})
        await wait(2000)
        results.checks.BLK_STAGE_IDLE = await page.evaluate(async () => {
          window.__glProbe.active = true
          window.__glProbe.clears = 0
          window.__glProbe.frames = []
          const t0 = performance.now()
          await new Promise(r => setTimeout(r, 3000))
          window.__glProbe.active = false
          const dur = performance.now() - t0
          const fs = window.__glProbe.frames
          const ints = fs.slice(1).map((t, i) => t - fs[i]).sort((a, b) => a - b)
          return {
            url: location.href,
            motionSetting: localStorage.getItem('motion'),
            figuresSetting: localStorage.getItem('figures'),
            stageSetting: localStorage.getItem('stage'),
            stageMounted: document.getElementById('world')?.classList.contains('comPalco') || false,
            durationMs: Math.round(dur),
            webglClears: window.__glProbe.clears,
            webglFrames: fs.length,
            approxFps: Math.round((fs.length / (dur / 1000)) * 100) / 100,
            medianFrameMs: ints.length ? Math.round(ints[Math.floor(ints.length / 2)] * 100) / 100 : null,
          }
        })
        results.checks.BLK_STAGE_IDLE.errors = errs
      } finally { await ctx.close() }
    }
  } finally {
    await browser?.close()
    try { server.kill('SIGTERM') } catch {}
    await wait(600)
    if (!server.killed) { try { server.kill('SIGKILL') } catch {} }
    await wait(300)
    results.cleanup = { serverPid: server.pid, port: PORT, portFreeAfterExit: await isPortFree(PORT) }
    writeFileSync(resolve(REPORT_DIR, 'verificacao.json'), JSON.stringify(results, null, 2), 'utf8')
    console.log('DONE! Port free:', results.cleanup.portFreeAfterExit)
  }
}

main().catch(e => { console.error(e); process.exit(1) })
