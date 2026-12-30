import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { lobby, join, apply, view, catalog } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = resolve('C:/Users/levya/Documents/Arkham Experimental')
const OUT = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-c-mesa-ampla')
const DB_PATH = resolve(OUT, 'db/audit.sqlite')
const SHOT_DIR = resolve(OUT, 'shots')
const TRACE_DIR = resolve(OUT, 'traces')
const REPORT_DIR = resolve(OUT, 'report')
for (const d of [resolve(OUT, 'db'), SHOT_DIR, TRACE_DIR, REPORT_DIR]) mkdirSync(d, { recursive: true })

const HOST = '127.0.0.1'
const PORT = Number(process.env.AUDIT_PORT || 4413)
const BASE_URL = `http://${HOST}:${PORT}`

const PLAYERS = [
  { name: 'Clara', hero: 'agnes-baker' },
  { name: 'Bruno', hero: 'tommy-muldoon' },
  { name: 'Helena', hero: 'stella-clark' },
  { name: 'Lucas', hero: 'mark-harrigan' },
  { name: 'Sofia', hero: 'diana-stanley' },
  { name: 'Mateus', hero: 'rex-murphy' },
]

const digest = s => createHash('sha256').update(s).digest('hex')
const wait = ms => new Promise(r => setTimeout(r, ms))

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try { const res = await fetch(url); if (res.ok) return true } catch {}
    await wait(250)
  }
  throw new Error('Servidor nao respondeu HTTP OK em ' + url)
}

function readRoomFromDb(code) {
  const db = new DatabaseSync(DB_PATH, { readOnly: true })
  try {
    const row = db.prepare('SELECT data FROM rooms WHERE code=?').get(code)
    return row ? JSON.parse(row.data).game : null
  } finally { db.close() }
}

function pullExactKey(g, targetKey) {
  for (const d of Object.keys(g.piles)) {
    const idx = g.piles[d].indexOf(targetKey)
    if (idx >= 0) return g.piles[d].splice(idx, 1)[0]
  }
  for (const d of Object.keys(g.discards || {})) {
    const idx = g.discards[d].indexOf(targetKey)
    if (idx >= 0) return g.discards[d].splice(idx, 1)[0]
  }
  return targetKey
}

function makeBaseGame(code, prepare) {
  let g = lobby(code, 'approach_of_azathoth')
  PLAYERS.forEach((p, i) => {
    join(g, p.name)
    g.players[i].hero = p.hero
    g.players[i].choice = 0
  })
  g = apply(g, 0, { a: 'start', expanded: true })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  if (prepare) g = prepare(g) || g
  return g
}

function seed6(s, code, prepare) {
  const game = makeBaseGame(code, prepare)
  const entries = PLAYERS.map((p, seat) => {
    const token = randomBytes(32).toString('hex')
    return { code, token, name: p.name, seat, digest: digest(token) }
  })
  s.save({ game, keys: entries.map(e => e.digest) }, game)
  return entries.map(({ code, token, name, seat }) => ({ code, token, name, seat }))
}

function attachCollectors(page, bucket) {
  page.on('console', msg => { if (msg.type() === 'error') bucket.console.push(msg.text()) })
  page.on('pageerror', err => bucket.page.push(err.message))
  page.on('response', res => { if (res.status() >= 400 && !res.url().includes('favicon')) bucket.http.push(`${res.status()} ${new URL(res.url()).pathname}`) })
}

async function openClient(browser, viewport, entry, errors) {
  const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  attachCollectors(page, errors)
  await page.addInitScript(({ entry }) => {
    localStorage.setItem('player', entry.name)
    localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
    localStorage.setItem('figures', 'eco')
    localStorage.setItem('quality', 'high')
    localStorage.setItem('motion', 'on')
    localStorage.setItem('animationScheduler', 'raf30')
  }, { entry })
  await page.goto(`${BASE_URL}/?e2e=1&r=${entry.code}#${entry.code}`)
  await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
  return { ctx, page, seat: entry.seat, name: entry.name }
}

async function waitFigures(page, count = 6, timeout = 25000) {
  const keys = Array.from({ length: count }, (_, i) => 'p' + i)
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const ok = await page.evaluate(ks => ks.every(k => !!window.__arkhamTest?.figure?.(k)), keys).catch(() => false)
    if (ok) return true
    await wait(250)
  }
  return false
}

async function ensureDecisionModalOpen(page) {
  const openCount = await page.locator('#modal[open]').count()
  if (openCount > 0) return { autoOpened: true }
  const btn = page.locator('#last [data-cmd="open"][data-v="decision"]')
  await btn.waitFor({ state: 'visible', timeout: 8000 })
  await btn.click()
  await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
  return { autoOpened: false }
}

async function measureModal(page) {
  return page.evaluate(() => {
    const m = document.querySelector('#modal')
    if (!m || !m.open) return { open: false }
    const r = m.getBoundingClientRect()
    const vw = window.innerWidth, vh = window.innerHeight
    const imgs = [...m.querySelectorAll('img')].map(img => ({ alt: img.alt?.slice(0, 30), w: Math.round(img.getBoundingClientRect().width), h: Math.round(img.getBoundingClientRect().height), natW: img.naturalWidth, complete: img.complete }))
    const btns = [...m.querySelectorAll('button')].map(b => {
      const br = b.getBoundingClientRect()
      return { text: b.textContent.trim().slice(0, 30), cmd: b.dataset.cmd, w: Math.round(br.width), h: Math.round(br.height), y: Math.round(br.y), bottom: Math.round(br.bottom), inVp: br.top >= 0 && br.bottom <= vh && br.left >= 0 && br.right <= vw, disabled: b.disabled }
    })
    return {
      open: true,
      title: m.querySelector('h2')?.textContent?.trim() || '',
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      scrollH: m.scrollHeight, clientH: m.clientHeight,
      canScrollY: m.scrollHeight > m.clientHeight + 2,
      imgs,
      btnCount: btns.length,
      clippedBtns: btns.filter(b => b.w === 0),
      outOfModalVpBtns: btns.filter(b => !b.inVp).map(b => ({ text: b.text, y: b.y, bottom: b.bottom })),
    }
  })
}

async function main() {
  console.log('=== AGENTE C · PARTE 2 (Cura aliado, Harm+Reconexão, Decisão compartilhada, Re-verificação) ===')
  const s = store(DB_PATH)
  const seeds = {}
  try {
    seeds.HEAL_1920 = seed6(s, 'AD00000001', g => {
      g.players[0].stats.Vida = 2; g.players[0].stats.Sanidade = 3
      const graceKey = pullExactKey(g, 'aliados-0-b0615c')
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
      g.table.push({ id: 'ally-grace-1', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 1 })
      g.table.push({ id: 'ally-alice-1', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 0 })
      g.steps = [{ type: 'heal', i: 0, amount: 2, mind: false }]
      g.question = {
        type: 'pick', seat: 0, personal: true, nonce: 'heal-p2-1920',
        title: 'Recuperar 2 de vida',
        options: [['', catalog.people['agnes-baker'].name], ['ally-grace-1', 'Grace Bechman · 1 dano'], ['ally-alice-1', 'Alice Luxley · 1 dano']],
      }
      return g
    })
    seeds.HEAL_2560 = seed6(s, 'AD00000002', g => {
      g.players[0].stats.Vida = 2; g.players[0].stats.Sanidade = 3
      const graceKey = pullExactKey(g, 'aliados-0-b0615c')
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
      g.table.push({ id: 'ally-grace-2', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 1 })
      g.table.push({ id: 'ally-alice-2', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 0 })
      g.steps = [{ type: 'heal', i: 0, amount: 2, mind: false }]
      g.question = {
        type: 'pick', seat: 0, personal: true, nonce: 'heal-p2-2560',
        title: 'Recuperar 2 de vida',
        options: [['', catalog.people['agnes-baker'].name], ['ally-grace-2', 'Grace Bechman · 1 dano'], ['ally-alice-2', 'Alice Luxley · 1 dano']],
      }
      return g
    })
    seeds.HARM_1920 = seed6(s, 'AD00000003', g => {
      g.players[0].stats.Vida = 5; g.players[0].stats.Sanidade = 6
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
      const tetsuoKey = pullExactKey(g, 'aliados-11-a85f0d')
      const graceKey = pullExactKey(g, 'aliados-0-b0615c')
      g.table.push({ id: 'harm-alice', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.table.push({ id: 'harm-tetsuo', key: tetsuoKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.table.push({ id: 'harm-grace', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.discards.eventos.push(g.piles.eventos.shift())
      g.steps = [{ type: 'harm', i: 0, damage: 2, horror: 1, source: 'Encontro em Arkham' }]
      g.question = { type: 'harm', seat: 0, nonce: 'harm-p2-1920', title: 'Encontro em Arkham', damage: 2, horror: 1, attack: false }
      return g
    })
    seeds.HARM_2560 = seed6(s, 'AD00000004', g => {
      g.players[0].stats.Vida = 5; g.players[0].stats.Sanidade = 6
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
      const graceKey = pullExactKey(g, 'aliados-0-b0615c')
      g.table.push({ id: 'harm-alice-2', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.table.push({ id: 'harm-grace-2', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.discards.eventos.push(g.piles.eventos.shift())
      g.steps = [{ type: 'harm', i: 0, damage: 2, horror: 1, source: 'Encontro em Arkham' }]
      g.question = { type: 'harm', seat: 0, nonce: 'harm-p2-2560', title: 'Encontro em Arkham', damage: 2, horror: 1, attack: false }
      return g
    })
    seeds.SHARED_2560 = seed6(s, 'AD00000005', g => {
      g.steps = [{ type: 'veilScar', spaces: ['Estação Ferroviária', 'Praça da Independência'] }]
      g.question = {
        type: 'pick', seat: 0, personal: false, nonce: 'shared-p2-2560',
        title: 'Cicatriz no Véu · escolha o espaço em empate',
        options: [['Estação Ferroviária', 'Estação Ferroviária'], ['Praça da Independência', 'Praça da Independência']],
      }
      return g
    })
    seeds.ENC_RECHECK = seed6(s, 'AD00000006', g => {
      g.phase = 2; g.turn = 0; g.players[0].spot = 'Ilha Não Visitada'; g.players[0].encounter = false; g.players[0].stats.Dinheiro = 6
      const key = pullExactKey(g, 'distrito_comercial-7-17602e')
      g.table.push({ id: 'enc-long-re', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Ilha Não Visitada' })
      g.discards.eventos.push(g.piles.eventos.shift())
      return g
    })
  } finally { s.close() }

  const server = spawn(process.execPath, ['server/main.js'], {
    cwd: ROOT,
    env: { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: 'pipe',
  })
  const serverPid = server.pid
  const out = {
    meta: { startedAt: new Date().toISOString(), port: PORT, serverPid, dbPath: DB_PATH },
    seeds: Object.fromEntries(Object.entries(seeds).map(([k, arr]) => [k, arr[0].code])),
    errors: { console: [], page: [], http: [] },
    heal: {}, harmReconnect: {}, harm2560: {}, shared2560: {}, encounterRecheck: {},
  }

  let browser
  try {
    await waitForHttp(`${BASE_URL}/`)
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
    out.meta.browserVersion = browser.version()

    // 1. Cura com aliado (1920 e 2560)
    for (const [label, width, seed] of [['1920x1080', 1920, seeds.HEAL_1920], ['2560x1080', 2560, seeds.HEAL_2560]]) {
      console.log(`--- Cura com aliado @ ${label} ---`)
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, { width, height: 1080 }, seed[i], out.errors))
        const host = clients[0].page, peer = clients[1].page
        await waitFigures(host, 6)
        await wait(450)
        const opened = await ensureDecisionModalOpen(host)
        const modalInfo = await measureModal(host)
        const peerBeforeGuide = await peer.locator('#tray .guide').innerText().catch(() => '')
        const peerBeforeModal = await peer.locator('#modal[open]').count()
        await host.screenshot({ path: resolve(SHOT_DIR, `cura-aliado-${label}.png`) })
        if (label === '1920x1080') await peer.screenshot({ path: resolve(SHOT_DIR, `cura-aliado-${label}-peer.png`) })
        await host.locator('#modal [data-cmd="pick"][data-v="1"]').click()
        await wait(600)
        const dbAfter = readRoomFromDb(seed[0].code)
        const graceAfter = dbAfter.table.find(c => c.id.startsWith('ally-grace'))
        out.heal[label] = {
          opened, modalInfo, peerBeforeGuide, peerBeforeModal,
          graceDamageAfter: graceAfter?.damage ?? null,
          questionAfter: dbAfter.question || null,
          claraModalAfter: await host.locator('#modal[open]').count(),
          peerAfterGuide: await peer.locator('#tray .guide').innerText().catch(() => ''),
        }
      } finally { for (const c of clients) await c.ctx.close() }
    }

    // 2. Harm + Reconexão durante decisão pendente (6 clientes @ 1920x1080 + trace!)
    {
      console.log('--- Harm + Reconexão @ 1920x1080 (6 clientes) ---')
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, { width: 1920, height: 1080 }, seeds.HARM_1920[i], out.errors))
        const host = clients[0].page, peer = clients[1].page
        await clients[0].ctx.tracing.start({ screenshots: true, snapshots: true })
        await waitFigures(host, 6)
        await wait(450)
        const openedBefore = await ensureDecisionModalOpen(host)
        const modalBefore = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, 'sync-harm-before-decider-1920.png') })
        await peer.screenshot({ path: resolve(SHOT_DIR, 'sync-harm-before-peer-1920.png') })
        const peerBeforeLast = await peer.locator('#last').innerText().catch(() => '')
        const peerBeforeGuide = await peer.locator('#tray .guide').innerText().catch(() => '')
        const dbBefore = readRoomFromDb(seeds.HARM_1920[0].code)
        const logLenBefore = dbBefore.log.length

        // Reload decider (Clara) AND peer (Bruno) during pending harm decision!
        await host.reload({ waitUntil: 'domcontentloaded' })
        await host.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await waitFigures(host, 6)
        await wait(500)
        await peer.reload({ waitUntil: 'domcontentloaded' })
        await peer.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await wait(500)

        const openedAfterReload = await ensureDecisionModalOpen(host)
        const nonceAfterReload = await host.locator('#modal').getAttribute('data-nonce')
        await host.screenshot({ path: resolve(SHOT_DIR, 'sync-harm-reconnected-decider-1920.png') })
        const peerAfterReloadLast = await peer.locator('#last').innerText().catch(() => '')

        // Allocate 1 damage on Alice Luxley and confirm ONCE
        await host.locator('.allocation[data-id="harm-alice"] input[data-field="damage"]').fill('1')
        await wait(200)
        const remainingText = await host.locator('#remaining').innerText().catch(() => '')
        await host.locator('#modal [data-cmd="allocate"][data-v=""]').click()
        await wait(700)

        const dbAfter = readRoomFromDb(seeds.HARM_1920[0].code)
        const aliceAfter = dbAfter.table.find(c => c.id === 'harm-alice')
        const logDelta = dbAfter.log.slice(logLenBefore)
        const clientsAfter = []
        for (const c of clients) {
          clientsAfter.push({
            seat: c.seat, name: c.name,
            modalOpen: await c.page.locator('#modal[open]').count(),
            lastText: await c.page.locator('#last').innerText().catch(() => ''),
            guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
            claraHp: c.seat === 0 ? await c.page.locator('[data-stat="Vida"] b').innerText().catch(() => '') : null,
            claraSan: c.seat === 0 ? await c.page.locator('[data-stat="Sanidade"] b').innerText().catch(() => '') : null,
          })
        }
        await host.screenshot({ path: resolve(SHOT_DIR, 'sync-harm-after-decider-1920.png') })
        await peer.screenshot({ path: resolve(SHOT_DIR, 'sync-harm-after-peer-1920.png') })
        await clients[0].ctx.tracing.stop({ path: resolve(TRACE_DIR, 'trace-1920-sync.zip') })

        out.harmReconnect = {
          openedBefore, modalBefore, peerBeforeLast, peerBeforeGuide,
          openedAfterReload, nonceAfterReload, peerAfterReloadLast,
          remainingText,
          revBefore: dbBefore.revision, revAfter: dbAfter.revision,
          claraVidaBefore: dbBefore.players[0].stats.Vida, claraVidaAfter: dbAfter.players[0].stats.Vida,
          claraSanBefore: dbBefore.players[0].stats.Sanidade, claraSanAfter: dbAfter.players[0].stats.Sanidade,
          aliceDamageAfter: aliceAfter?.damage ?? null,
          questionAfter: dbAfter.question || null,
          appliedOnce: (dbBefore.players[0].stats.Vida - dbAfter.players[0].stats.Vida) === 1 && (dbBefore.players[0].stats.Sanidade - dbAfter.players[0].stats.Sanidade) === 1 && aliceAfter?.damage === 1,
          logDelta, clientsAfter,
        }
      } finally { for (const c of clients) await c.ctx.close() }
    }

    // 3. Harm @ 2560x1080
    {
      console.log('--- Harm @ 2560x1080 ---')
      const c = await openClient(browser, { width: 2560, height: 1080 }, seeds.HARM_2560[0], out.errors)
      try {
        await waitFigures(c.page, 6)
        await wait(450)
        await ensureDecisionModalOpen(c.page)
        out.harm2560 = await measureModal(c.page)
        await c.page.screenshot({ path: resolve(SHOT_DIR, 'dano-horror-2560x1080.png') })
      } finally { await c.ctx.close() }
    }

    // 4. Decisão compartilhada @ 2560x1080 (6 clientes)
    {
      console.log('--- Decisão compartilhada @ 2560x1080 (6 clientes) ---')
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, { width: 2560, height: 1080 }, seeds.SHARED_2560[i], out.errors))
        const host = clients[0].page, peer = clients[1].page
        await waitFigures(host, 6)
        await wait(450)
        await ensureDecisionModalOpen(host)
        await host.screenshot({ path: resolve(SHOT_DIR, 'sync-shared-before-decider-2560.png') })
        await peer.screenshot({ path: resolve(SHOT_DIR, 'sync-shared-before-peer-2560.png') })
        const peersBefore = []
        for (let i = 1; i < 6; i++) peersBefore.push({ seat: i, last: await clients[i].page.locator('#last').innerText().catch(() => ''), guide: await clients[i].page.locator('#tray .guide').innerText().catch(() => ''), modalOpen: await clients[i].page.locator('#modal[open]').count() })
        await host.locator('#modal [data-cmd="pick"][data-v="0"]').click()
        await wait(700)
        const dbAfter = readRoomFromDb(seeds.SHARED_2560[0].code)
        const peersAfter = []
        for (const c of clients) peersAfter.push({ seat: c.seat, last: await c.page.locator('#last').innerText().catch(() => ''), guide: await c.page.locator('#tray .guide').innerText().catch(() => ''), modalOpen: await c.page.locator('#modal[open]').count() })
        await host.screenshot({ path: resolve(SHOT_DIR, 'sync-shared-after-decider-2560.png') })
        out.shared2560 = { peersBefore, peersAfter, questionAfter: dbAfter.question || null, scarTokens: dbAfter.tokens.filter(t => t.scar).map(t => ({ spot: t.spot, healed: t.healed })) }
      } finally { for (const c of clients) await c.ctx.close() }
    }

    // 5. Re-check encontro longo (repetindo a observação de seat 0 guide e seat 5 antes de resolver)
    {
      console.log('--- Re-check Encontro Longo @ 1920x1080 (6 clientes) ---')
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, { width: 1920, height: 1080 }, seeds.ENC_RECHECK[i], out.errors))
        const host = clients[0].page
        await waitFigures(host, 6)
        await wait(450)
        await host.locator('#turnBox [data-cmd="encounter"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await host.locator('#modal [data-cmd="story"]').click()
        await wait(1000) // extra wait to distinguish transient vs persistent on seat 5!
        const beforeAll = []
        for (const c of clients) beforeAll.push({ seat: c.seat, modalOpen: await c.page.locator('#modal[open]').count(), guide: await c.page.locator('#tray .guide').innerText().catch(() => '') })
        await host.locator('#modal [data-cmd="storyChoice"][data-v="skip"]').click()
        await wait(800)
        const afterAll = []
        for (const c of clients) afterAll.push({ seat: c.seat, modalOpen: await c.page.locator('#modal[open]').count(), guide: await c.page.locator('#tray .guide').innerText().catch(() => ''), turnBoxSmall: await c.page.locator('#turnBox small').first().innerText().catch(() => '') })
        const dbAfter = readRoomFromDb(seeds.ENC_RECHECK[0].code)
        out.encounterRecheck = {
          beforeAll, afterAll,
          dbEncounterFlagSeat0: dbAfter.players[0].encounter,
          dbStoryAfter: dbAfter.story || null,
          dbPhaseAfter: dbAfter.phase,
          dbTurnAfter: dbAfter.turn,
        }
      } finally { for (const c of clients) await c.ctx.close() }
    }

  } finally {
    out.meta.finishedAt = new Date().toISOString()
    await browser?.close()
    if (serverPid) {
      try { server.kill('SIGTERM') } catch {}
      await wait(500)
      if (!server.killed) { try { server.kill('SIGKILL') } catch {} }
    }
    writeFileSync(resolve(REPORT_DIR, 'raw-audit-part2.json'), JSON.stringify(out, null, 2))
    console.log('Part 2 salvo em report/raw-audit-part2.json')
    console.log('Erros:', JSON.stringify(out.errors))
  }
}

main().catch(err => { console.error(err); process.exit(1) })
