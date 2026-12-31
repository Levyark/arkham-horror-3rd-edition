import { test, expect } from 'playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { store } from '../server/store.js'
import { apply } from '../server/engine.js'
import { press } from './menus.js'

const { cards } = JSON.parse(readFileSync('private/game.json', 'utf8'))
const mundo = JSON.parse(readFileSync('private/biblioteca/mundo.json', 'utf8')).monstros
const keyOf = tts => Object.keys(cards).find(k => cards[k].tts === tts) || (mundo[tts] ? 'reserve-' : 'tts-') + tts

const SHOT_DIR = resolve('artifacts/playwright-bob-nat')
mkdirSync(SHOT_DIR, { recursive: true })

function dbPath() {
  return process.env.ARKHAM_E2E_DB || 'artifacts/playwright.sqlite'
}

function seededRoom(setup, heroConfigs) {
  const db = store(dbPath())
  try {
    const { room, seat, token } = db.enter({ a: 'create', name: 'BobNat-1' })
    const code = room.game.code
    const sessions = [{ code, seat, token }]
    for (let i = 1; i < heroConfigs.length; i++) {
      const joined = db.enter({ a: 'join', code, name: 'BobNat-' + (i + 1) })
      sessions.push({ code, seat: joined.seat, token: joined.token })
    }
    let g = room.game
    heroConfigs.forEach(([hero, choice = 0], i) => {
      g.players[i].hero = hero
      g.players[i].choice = choice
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
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
    }
    if (setup) g = setup(g)
    db.save(room, g)
    return { sessions, code }
  } finally {
    db.close()
  }
}

function readGame(code) {
  const db = new DatabaseSync(dbPath(), { readOnly: true })
  try {
    db.exec('PRAGMA busy_timeout = 3000')
    const row = db.prepare('SELECT data FROM rooms WHERE code = ?').get(code)
    return row ? JSON.parse(row.data).game : null
  } finally {
    db.close()
  }
}

function attachGuards(page) {
  const errors = []
  const badHttp = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) badHttp.push(`${r.status()} ${r.url()}`) })
  return { errors, badHttp }
}

async function openSession(page, session, initMode = 'eco') {
  await page.addInitScript(mode => {
    if (!localStorage.getItem('__bobnat_init')) {
      localStorage.setItem('__bobnat_init', '1')
      localStorage.figures = mode
      localStorage.quality = 'high'
      localStorage.motion = 'on'
      localStorage.animationScheduler = 'raf30'
    }
  }, initMode)
  await page.goto('/')
  await page.evaluate(s => { localStorage.rooms = JSON.stringify({ [s.code]: s }) }, session)
  await page.goto('/?e2e#' + session.code)
  await expect(page.locator('#side')).toBeVisible()
}

test('Bob & Nathaniel · miniaturas 3D (fallback eco → base), clipes, retratos e fichas', async ({ page }) => {
  test.setTimeout(120000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const { errors, badHttp } = attachGuards(page)
  const { sessions } = seededRoom(null, [['bob-jenkins', 0], ['nathaniel-cho', 1]])
  await openSession(page, sessions[0], 'eco')

  await page.waitForFunction(
    () => window.__arkhamTest?.figure('p0')?.hero === 'bob-jenkins' && window.__arkhamTest?.figure('p1')?.hero === 'nathaniel-cho',
    null,
    { timeout: 60000 }
  )

  const loadedGlbs = await page.evaluate(() =>
    [...new Set(performance.getEntriesByType('resource').filter(e => e.name.endsWith('.glb')).map(e => new URL(e.name).pathname.split('/').at(-1)))].sort()
  )
  expect(loadedGlbs).toEqual(['bob-jenkins-anim.glb', 'nathaniel-cho-anim.glb'])

  const brokenAvatars = await page.evaluate(() =>
    [...document.querySelectorAll('#top .avatar img')].filter(img => !img.complete || img.naturalWidth === 0).length
  )
  expect(brokenAvatars).toBe(0)

  await page.screenshot({ path: resolve(SHOT_DIR, '01-bob-nat-mesa.png') })

  // Inspect Bob
  await press(page.locator('[data-cmd="inspect"]').first())
  await expect(page.locator('#motionClip')).toBeVisible()
  const bobClips = await page.locator('#motionClip option').allTextContents()
  expect(bobClips.length).toBeGreaterThan(0)
  await page.waitForFunction(() => Number(document.querySelector('#world canvas')?.dataset.clipTime) > 0.05)
  await page.screenshot({ path: resolve(SHOT_DIR, '02-bob-inspect.png') })

  // Open both sheets and verify front/back images
  for (const [idx, hero, shotName] of [[0, 'bob-jenkins', '03-ficha-bob.png'], [1, 'nathaniel-cho', '04-ficha-nathaniel.png']]) {
    await page.locator('#top .avatar').nth(idx).evaluate(el => el.click())
    await expect(page.locator('#modal')).toBeVisible()
    const sheetBtn = page.locator(`#modal [data-cmd="sheet"][data-v="${hero}"]`).first()
    if (await sheetBtn.isVisible()) await sheetBtn.click()
    await expect(page.locator('#modal img.wide')).toHaveCount(2)
    await expect.poll(() =>
      page.evaluate(() => [...document.querySelectorAll('#modal img.wide')].every(img => img.complete && img.naturalWidth > 200))
    ).toBe(true)
    await page.screenshot({ path: resolve(SHOT_DIR, shotName) })
    await page.locator('[data-cmd="close"]').first().click()
    await expect(page.locator('#modal')).toBeHidden()
  }

  // Also inspect Nathaniel from his own seat
  await openSession(page, sessions[1], 'eco')
  await page.waitForFunction(() => window.__arkhamTest?.figure('p1')?.hero === 'nathaniel-cho', null, { timeout: 60000 })
  await press(page.locator('[data-cmd="inspect"]').first())
  await expect(page.locator('#motionClip')).toBeVisible()
  const natClips = await page.locator('#motionClip option').allTextContents()
  expect(natClips.length).toBeGreaterThan(0)
  await page.screenshot({ path: resolve(SHOT_DIR, '05-nathaniel-inspect.png') })

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
  console.log('BOB_NAT_3D', JSON.stringify({ loadedGlbs, bobClips, natClips }))
})

test('Bob Jenkins · Empreendedor (Testar Influência) gasta 1 ação e mantém estado após recarga', async ({ page }) => {
  const { errors, badHttp } = attachGuards(page)
  const { sessions, code } = seededRoom(null, [['bob-jenkins', 0]])
  await openSession(page, sessions[0], 'eco')

  await page.locator('#tray [data-v="resources"]').click()
  const opp = page.locator('[data-cmd="opportunity"][data-v^="992600:"]')
  await expect(opp).toHaveCount(1)
  await opp.click()
  await expect(page.locator('#turnBox')).toContainText('1 de 2')
  await expect(page.locator('#modal')).toContainText('Influência')
  await page.reload()
  await expect(page.locator('#side')).toContainText('Bob Jenkins')
  await expect(page.locator('#modal')).toContainText('Influência')
  await page.locator('[data-cmd="resolve"]').first().click()
  await expect(page.locator('#turnBox')).toContainText('1 de 2')
  const g = readGame(code)
  expect(g.players[0].hero).toBe('bob-jenkins')
  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})


test('Nathaniel Cho · Luvas de Boxe (2→1 dano, 4→+$1, 6→2 danos, 5→0) e Mano a Mano', async ({ page }) => {
  const { errors, badHttp } = attachGuards(page)
  let monsterId
  let cashBefore
  const { sessions, code } = seededRoom(g => {
    const m = g.table.find(c => c.zone === 'Mapa')
    m.spot = g.players[0].spot
    m.engaged = 0
    m.exhausted = false
    m.hpModifier = 10
    monsterId = m.id
    cashBefore = g.players[0].stats.Dinheiro
    // Prepara rolagem determinística [2, 4, 4, 6, 5] ao atacar com Luvas de Boxe
    g = apply(g, 0, { a: 'guided', name: 'Atacar', id: m.id })
    g.roll.dice = [2, 4, 4, 6, 5]
    g.roll.hits = 2
    return g
  }, [['nathaniel-cho', 1]])

  await openSession(page, sessions[0], 'eco')
  await expect(page.locator('#modal')).toContainText('Atacar')
  await page.locator('#modal [data-cmd="resolve"]').first().click()
  await expect.poll(() => {
    const g = readGame(code)
    return {
      damage: g.table.find(c => c.id === monsterId)?.damage,
      cash: g.players[0].stats.Dinheiro,
    }
  }).toEqual({ damage: 3, cash: cashBefore + 2 })

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})


test('Nathaniel Cho · Cruzado abre modal de contra-ataque e aplica 1 dano direto + 1 horror direto', async ({ page }) => {
  const { errors, badHttp } = attachGuards(page)
  let hpBefore
  let sanBefore
  const { sessions, code } = seededRoom(g => {
    let m = g.table.find(c => c.zone === 'Mapa')
    m.spot = g.players[0].spot
    m.engaged = 0
    m.exhausted = false
    g.phase = 1
    hpBefore = g.players[0].stats.Vida
    sanBefore = g.players[0].stats.Sanidade
    g.steps = [{ type: 'harm', i: 0, id: m.id, attack: true, damage: 1, horror: 0, source: 'Monstro' }]
    return apply(g, 0, { a: 'save' })
  }, [['nathaniel-cho', 0]])

  await openSession(page, sessions[0], 'eco')
  await expect(page.locator('#modal')).toContainText('Cruzado')
  await expect(page.locator('#modal')).toContainText('1 dano direto e 1 horror direto')
  await page.screenshot({ path: resolve(SHOT_DIR, '06-cruzado-modal.png') })
  await page.locator('#modal button').filter({ hasText: 'Sofrer 1 dano direto e 1 horror direto e atacar' }).click()
  await expect(page.locator('#modal')).toContainText('Atacar')
  await expect(page.locator('#modal')).toContainText('Força')

  const g = readGame(code)
  expect(g.players[0].stats.Vida).toBe(hpBefore - 2) // 1 do monstro + 1 direto do Cruzado
  expect(g.players[0].stats.Sanidade).toBe(sanBefore - 1) // 1 direto do Cruzado
  expect(g.test?.name).toBe('Atacar')

  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})


test('Bob Jenkins · Suborno desengaja Tumulto Violento (Enorme) mesmo atrasado e bloqueia Fase 1', async ({ page }) => {
  const { errors, badHttp } = attachGuards(page)
  const { sessions, code } = seededRoom(g => {
    const spot = g.players[0].spot
    g.players[0].assets = ['Suborno']
    g.players[0].stats.Dinheiro = 1
    g.players[0].stats.Atraso = 1
    g.table = g.table.filter(c => c.zone !== 'Mapa')
    g.table.push({ id: 'm-huge', key: keyOf(23500), zone: 'Mapa', spot, owner: null, engaged: null, exhausted: false, damage: 0, angle: 0, side: 'back' })
    return g
  }, [['bob-jenkins', 0], ['kate-winthrop', 0]])

  await openSession(page, sessions[0], 'eco')
  await page.locator('#tray [data-v="resources"]').click()
  const opp = page.locator('[data-cmd="opportunity"][data-v^="992800:"]')
  await expect(opp).toHaveCount(1)
  await opp.click()

  await expect.poll(() => readGame(code).table.find(c => c.id === 'm-huge')?.bribed).toBe(1)
  expect(readGame(code).players[0].stats.Dinheiro).toBe(0)
  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})

test('Nathaniel Cho · Cruzado contra monstro de Determinação (92500) abre teste de Determinação', async ({ page }) => {
  const { errors, badHttp } = attachGuards(page)
  const { sessions, code } = seededRoom(g => {
    const spot = g.players[0].spot
    g.players[0].assets = ['Cruzado']
    g.players[0].stats.Atraso = 1
    g.table = g.table.filter(c => c.zone !== 'Mapa')
    g.table.push({ id: 'm-det', key: keyOf(92500), zone: 'Mapa', spot, owner: null, engaged: 0, exhausted: false, damage: 0, angle: 0, side: 'front' })
    g.phase = 1
    g.steps = [{ type: 'harm', i: 0, id: 'm-det', attack: true, damage: 1, horror: 0, source: 'Monstro' }]
    return apply(g, 0, { a: 'save' })
  }, [['nathaniel-cho', 0]])

  await openSession(page, sessions[0], 'eco')
  await expect(page.locator('#modal')).toContainText('Cruzado')
  await page.locator('#modal button').filter({ hasText: 'Sofrer 1 dano direto e 1 horror direto e atacar' }).click()
  await expect(page.locator('#modal')).toContainText('Atacar')
  await expect(page.locator('#modal')).toContainText('Determinação')
  expect(readGame(code).roll?.skill).toBe('Determinação')
  expect(badHttp).toEqual([])
  expect(errors).toEqual([])
})
