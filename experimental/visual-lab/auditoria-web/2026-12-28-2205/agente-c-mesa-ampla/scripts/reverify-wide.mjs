import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { lobby, join, apply, catalog } from '../../../../../../server/engine.js'
import { store } from '../../../../../../server/store.js'

const ROOT = resolve('C:/Users/levya/Documents/Arkham Experimental')
const OUT = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-c-mesa-ampla')
const DB_PATH = resolve(OUT, 'db/audit.sqlite')
const REPORT_DIR = resolve(OUT, 'report')
const HOST = '127.0.0.1', PORT = 4413, BASE_URL = `http://${HOST}:${PORT}`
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
async function waitForHttp(url) {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(url)).ok) return } catch {} await wait(250) }
  throw new Error('HTTP fail')
}
function readDb(code) {
  const db = new DatabaseSync(DB_PATH, { readOnly: true })
  try { return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(code).data).game } finally { db.close() }
}
function pullExactKey(g, k) {
  for (const d of Object.keys(g.piles)) { const idx = g.piles[d].indexOf(k); if (idx >= 0) return g.piles[d].splice(idx, 1)[0] }
  return k
}
function seed6(s, code, prepare) {
  let g = lobby(code, 'approach_of_azathoth')
  PLAYERS.forEach((p, i) => { join(g, p.name); g.players[i].hero = p.hero; g.players[i].choice = 0 })
  g = apply(g, 0, { a: 'start', expanded: true })
  for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  while (g.question) g = apply(g, g.question.seat, { a: 'answer', nonce: g.question.nonce, ...(g.question.type === 'harm' ? { rows: [] } : { value: g.question.options[0][0] }) })
  if (prepare) g = prepare(g) || g
  const entries = PLAYERS.map((p, seat) => { const token = randomBytes(32).toString('hex'); return { code, token, name: p.name, seat, digest: digest(token) } })
  s.save({ game: g, keys: entries.map(e => e.digest) }, g)
  return entries.map(({ code, token, name, seat }) => ({ code, token, name, seat }))
}
async function openClient(browser, entry) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.addInitScript(({ entry }) => {
    localStorage.setItem('player', entry.name)
    localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
    localStorage.setItem('figures', 'eco'); localStorage.setItem('quality', 'high'); localStorage.setItem('motion', 'on'); localStorage.setItem('animationScheduler', 'raf30')
  }, { entry })
  await page.goto(`${BASE_URL}/?e2e=1&r=${entry.code}#${entry.code}`)
  await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
  return { ctx, page, seat: entry.seat, name: entry.name }
}

async function main() {
  const s = store(DB_PATH)
  const encSeed = seed6(s, 'AE00000001', g => {
    g.phase = 2; g.turn = 0; g.players[0].spot = 'Ilha Não Visitada'; g.players[0].encounter = false; g.players[0].stats.Dinheiro = 6
    const key = pullExactKey(g, 'distrito_comercial-7-17602e')
    g.table.push({ id: 'enc-rv', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Ilha Não Visitada' })
    return g
  })
  const harmSeed = seed6(s, 'AE00000002', g => {
    g.players[0].stats.Vida = 5; g.players[0].stats.Sanidade = 6
    g.table.push({ id: 'rv-alice', key: pullExactKey(g, 'aliados-9-9053b8'), zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
    g.steps = [{ type: 'harm', i: 0, damage: 2, horror: 1, source: 'Encontro em Arkham' }]
    g.question = { type: 'harm', seat: 0, nonce: 'harm-rv-01', title: 'Encontro em Arkham', damage: 2, horror: 1, attack: false }
    return g
  })
  s.close()

  const server = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env: { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }, stdio: 'pipe' })
  let browser
  const report = { enc: {}, harm: {}, peerEndTurnBtn: null }
  try {
    await waitForHttp(`${BASE_URL}/`)
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })

    // A) Encounter re-verify (wait 2s, inspect seat 5 and seat 0!)
    {
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, encSeed[i]))
        await wait(800)
        await clients[0].page.locator('#turnBox [data-cmd="encounter"]').click()
        await clients[0].page.locator('#modal [data-cmd="story"]').click()
        await wait(2000)
        report.enc.before = await Promise.all(clients.map(async c => ({
          seat: c.seat, name: c.name,
          guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
          modalOpen: await c.page.locator('#modal[open]').count(),
        })))
        await clients[0].page.locator('#modal [data-cmd="storyChoice"][data-v="skip"]').click()
        await wait(2000)
        report.enc.after = await Promise.all(clients.map(async c => ({
          seat: c.seat, name: c.name,
          guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
          turnBtn: await c.page.locator('#turnBox button').allInnerTexts().catch(() => []),
        })))
        const db = readDb('AE00000001')
        report.enc.dbEncounterSeat0 = db.players[0].encounter
        report.enc.dbStory = db.story || null
      } finally { for (const c of clients) await c.ctx.close() }
    }

    // B) Harm reconnect re-verify (wait 2s after confirm AND check peer End Turn button state!)
    {
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, harmSeed[i]))
        await wait(800)
        report.peerEndTurnBtn = await clients[1].page.evaluate(() => {
          const b = document.querySelector('#turnBox [data-cmd="next"]')
          return b ? { text: b.textContent.trim(), disabled: b.disabled, cls: b.className } : null
        })
        await clients[0].page.reload({ waitUntil: 'domcontentloaded' })
        await clients[1].page.reload({ waitUntil: 'domcontentloaded' })
        await clients[0].page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await clients[1].page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await wait(1200)
        await clients[0].page.locator('.allocation[data-id="rv-alice"] input[data-field="damage"]').fill('1')
        await clients[0].page.locator('#modal [data-cmd="allocate"][data-v=""]').click()
        await wait(2000)
        report.harm.after2s = await Promise.all(clients.map(async c => ({
          seat: c.seat, name: c.name,
          lastText: await c.page.locator('#last').innerText().catch(() => ''),
          guide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
        })))
        // Now reload again on seat 1? No, check immediately if peer updated after 2s vs stuck!
        const db = readDb('AE00000002')
        report.harm.db = { vida: db.players[0].stats.Vida, san: db.players[0].stats.Sanidade, aliceDmg: db.table.find(x => x.id === 'rv-alice')?.damage, q: db.question || null }
      } finally { for (const c of clients) await c.ctx.close() }
    }
  } finally {
    await browser?.close()
    try { server.kill('SIGTERM') } catch {}
    await wait(500)
    writeFileSync(resolve(REPORT_DIR, 'reverify.json'), JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report, null, 2))
  }
}
main().catch(e => { console.error(e); process.exit(1) })
