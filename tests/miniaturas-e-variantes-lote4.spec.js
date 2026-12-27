import { test, expect } from 'playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { store } from '../server/store.js'
import { apply } from '../server/engine.js'

const ECO_6 = [
  'mark-harrigan',
  'michael-mcglen',
  'preston-fairmont',
  'skids-otoole',
  'tommy-muldoon',
  'wendy-adams',
]

const VARIANTS_5 = [
  { id: 'agnes-baker', glb: 'agnes-baker-anim.glb' },
  { id: 'dexter-drake-re', glb: 'dexter-drake-r2-anim.glb' },
  { id: 'minh-thi-phan-re', glb: 'minh-thi-phan-r2-eco-anim.glb' },
  { id: 'rex-murphy-re', glb: 'rex-murphy-r2-anim.glb' },
  { id: 'wendy-adams-re', glb: 'wendy-adams-r2-eco-anim.glb' },
]

const EXCLUDED = new Set(['bob-jenkins', 'nathaniel-cho'])
for (const h of [...ECO_6, ...VARIANTS_5.map(v => v.id)]) {
  if (EXCLUDED.has(h)) throw new Error('Investigador proibido no teste: ' + h)
}

const SHOT_DIR = resolve('artifacts/playwright-lote4-eco')
mkdirSync(SHOT_DIR, { recursive: true })

function seededRoom(heroes, setup) {
  const db = store(process.env.ARKHAM_E2E_DB || 'artifacts/playwright-lote4-eco-4352.sqlite')
  try {
    const { room, seat, token } = db.enter({ a: 'create', name: 'Lote4-1' })
    const code = room.game.code
    const sessions = [{ code, seat, token }]
    for (let i = 1; i < heroes.length; i++) {
      const joined = db.enter({ a: 'join', code, name: 'Lote4-' + (i + 1) })
      sessions.push({ code, seat: joined.seat, token: joined.token })
    }
    let g = room.game
    heroes.forEach((hero, i) => {
      g.players[i].hero = hero
      g.players[i].choice = 0
    })
    g = apply(g, 0, { a: 'start', expanded: true })
    if (setup) g = setup(g)
    // Clear initial questions/engaged monsters so HUD is clean and inspectable.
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
    db.save(room, g)
    return sessions
  } finally {
    db.close()
  }
}

function attachGuards(page) {
  const errors = []
  const badHttp = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  page.on('response', r => { if (r.status() >= 400) badHttp.push(`${r.status()} ${r.url()}`) })
  return { errors, badHttp }
}

async function openSession(page, session, initMode = 'eco') {
  await page.addInitScript(mode => {
    if (!localStorage.getItem('__lote4_init')) {
      localStorage.setItem('__lote4_init', '1')
      localStorage.figures = mode
      localStorage.quality = 'high'
      localStorage.motion = 'on'
      localStorage.animationScheduler = 'raf30'
    }
  }, initMode)
  await page.goto('/')
  await page.evaluate(s => {
    localStorage.rooms = JSON.stringify({ [s.code]: s })
  }, session)
  await page.goto('/?e2e#' + session.code)
  await expect(page.locator('#side')).toBeVisible()
}

test('Lote 4 · 6 miniaturas eco restantes carregam em 3D sem erros', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const { errors, badHttp } = attachGuards(page)
  const sessions = seededRoom(ECO_6)
  await openSession(page, sessions[0], 'eco')

  await page.waitForFunction(ids => ids.every((id, i) => window.__arkhamTest?.figure('p' + i)?.hero === id), ECO_6, { timeout: 120000 })
  await expect(page.locator('#top .avatar')).toHaveCount(6, { timeout: 25000 })
  await expect(page.locator('#top .avatar .live')).toHaveCount(1)

  const expectedFiles = ECO_6.map(id => id + '-r2-eco-anim.glb').sort()
  const loadedGlbs = await page.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter(e => e.name.endsWith('.glb'))
      .map(e => new URL(e.name).pathname.split('/').at(-1))
  )
  expect([...new Set(loadedGlbs)].sort()).toEqual(expectedFiles)

  // Verify every portrait image loaded.
  const brokenAvatars = await page.evaluate(() =>
    [...document.querySelectorAll('#top .avatar img')].filter(img => !img.complete || img.naturalWidth === 0).length
  )
  expect(brokenAvatars).toBe(0)

  await page.screenshot({ path: resolve(SHOT_DIR, '01-6p-eco-restantes.png') })

  // Inspect each of the 6 heroes' 3D state and clip playback.
  const clipReport = []
  for (let i = 0; i < ECO_6.length; i++) {
    const hero = ECO_6[i]
    const state = await page.evaluate(k => window.__arkhamTest?.figure(k), 'p' + i)
    expect(state?.hero).toBe(hero)
    const nodes = await page.evaluate(k => window.__arkhamTest?.figure(k, ''), 'p' + i)
    expect(Array.isArray(nodes) && nodes.length > 0).toBe(true)
    clipReport.push({ seat: 'p' + i, hero, meshes: nodes.length })
  }

  // Click inspect for seat 0 (mark-harrigan) and confirm #motionClip advances.
  await page.locator('[data-cmd="inspect"]').first().click()
  await expect(page.locator('#motionClip')).toBeVisible()
  const clipOptions = await page.locator('#motionClip option').allTextContents()
  expect(clipOptions.length).toBeGreaterThan(0)
  await page.waitForFunction(() => Number(document.querySelector('#world canvas')?.dataset.clipTime) > 0.05)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-eco-inspect-mark.png') })

  // Also check Wendy Adams (last seat) avatar button + sheet opens cleanly.
  await page.locator('#top .avatar').nth(5).evaluate(el => el.click())
  await expect(page.locator('#modal')).toBeVisible()
  if (await page.locator('#modal [data-cmd="sheet"]').isVisible()) {
    await page.locator('#modal [data-cmd="sheet"]').first().click()
  }
  await expect(page.locator('#modal img.wide')).toHaveCount(2)
  await expect.poll(async () =>
    page.evaluate(() => [...document.querySelectorAll('#modal img.wide')].every(img => img.complete && img.naturalWidth > 200))
  ).toBe(true)

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
  console.log('ECO_6_REPORT', JSON.stringify({ loadedGlbs: [...new Set(loadedGlbs)].sort(), clipReport, clipOptions }))
})

test('Lote 4 · 4 variantes -re e agnes-baker (fallback GLB, retratos e fichas)', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const { errors, badHttp } = attachGuards(page)
  const ids = VARIANTS_5.map(v => v.id)
  const sessions = seededRoom(ids)
  await openSession(page, sessions[0], 'eco')

  await page.waitForFunction(list => list.every((id, i) => window.__arkhamTest?.figure('p' + i)?.hero === id), ids, { timeout: 120000 })
  await expect(page.locator('#top .avatar')).toHaveCount(5, { timeout: 25000 })
  await expect(page.locator('#top .avatar .live')).toHaveCount(1)

  const expectedGlbs = VARIANTS_5.map(v => v.glb).sort()
  const loadedGlbs = await page.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter(e => e.name.endsWith('.glb'))
      .map(e => new URL(e.name).pathname.split('/').at(-1))
  )
  expect([...new Set(loadedGlbs)].sort()).toEqual(expectedGlbs)

  const brokenAvatars = await page.evaluate(() =>
    [...document.querySelectorAll('#top .avatar img')].filter(img => !img.complete || img.naturalWidth === 0).length
  )
  expect(brokenAvatars).toBe(0)

  await page.screenshot({ path: resolve(SHOT_DIR, '03-variantes-re-e-agnes.png') })

  // Verify both front and back sheet images load for all 5 investigators.
  for (let i = 0; i < ids.length; i++) {
    const hero = ids[i]
    await page.locator('#top .avatar').nth(i).evaluate(el => el.click())
    await expect(page.locator('#modal')).toBeVisible()
    const sheetBtn = page.locator(`#modal [data-cmd="sheet"][data-v="${hero}"]`).first()
    if (await sheetBtn.isVisible()) await sheetBtn.click()
    await expect(page.locator('#modal img.wide')).toHaveCount(2)
    await expect.poll(async () =>
      page.evaluate(() => [...document.querySelectorAll('#modal img.wide')].every(img => img.complete && img.naturalWidth > 200))
    ).toBe(true)
    if (hero === 'wendy-adams-re') {
      await page.screenshot({ path: resolve(SHOT_DIR, '04-ficha-wendy-re.png') })
    }
    await page.locator('[data-cmd="close"]').first().click()
    await expect(page.locator('#modal')).toBeHidden()
  }

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
  console.log('VARIANTS_5_REPORT', JSON.stringify({ loadedGlbs: [...new Set(loadedGlbs)].sort() }))
})

test('Lote 4 · #unstable não sobrepõe nem intercepta cliques em .skillPanel', async ({ page }) => {
  test.setTimeout(90000)
  const { errors, badHttp } = attachGuards(page)
  const sessions = seededRoom(['mark-harrigan', 'wendy-adams'])
  await openSession(page, sessions[0], 'eco')
  await page.waitForFunction(() => window.__arkhamTest?.figure('p0')?.hero === 'mark-harrigan', null, { timeout: 60000 })

  for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 760 }]) {
    await page.setViewportSize(vp)
    await page.waitForTimeout(200)
    const overlap = await page.evaluate(() => {
      const u = document.querySelector('#unstable')?.getBoundingClientRect()
      const s = document.querySelector('.skillPanel')?.getBoundingClientRect()
      if (!u || !s) return { found: false, u: !!u, s: !!s }
      const ix = Math.max(0, Math.min(u.right, s.right) - Math.max(u.left, s.left))
      const iy = Math.max(0, Math.min(u.bottom, s.bottom) - Math.max(u.top, s.top))
      return { found: true, area: ix * iy, u: { l: u.left, t: u.top, r: u.right, b: u.bottom }, s: { l: s.left, t: s.top, r: s.right, b: s.bottom } }
    })
    expect(overlap.found).toBe(true)
    expect(overlap.area).toBe(0)
    // Verify enabled skill focus button in .skillPanel is clickable without interception.
    const firstSkillBtn = page.locator('.skillPanel button:not([disabled])').first()
    await expect(firstSkillBtn).toBeVisible()
    await firstSkillBtn.click({ trial: true })
  }

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})
