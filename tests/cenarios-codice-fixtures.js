import { test, expect } from 'playwright/test'
import { DatabaseSync } from 'node:sqlite'
import { apply, view } from '../server/engine.js'
import { store } from '../server/store.js'

const database = process.env.ARKHAM_E2E_DB || 'artifacts/playwright.sqlite'
const investigator = 'agnes-baker'
const modal = page => page.locator('#modal')
const button = (scope, cmd, value = '') => scope.locator(`[data-cmd="${cmd}"][data-v="${value}"]`)
const chapter = (game, step, options = {}) => apply(game, 0, { a: 'chapter', step, ...options })

function seed(scenario, prepare) {
  const db = store(database)
  try {
    const name = 'Aurora'
    const { room, token } = db.enter({ a: 'create', scenario, name })
    room.game.players[0].hero = investigator
    const game = apply(room.game, 0, { a: 'start', expanded: true })
    const staged = prepare(game) ?? game
    expect(staged).toMatchObject({ status: 'game', auto: true })
    expect(staged.question).toBeFalsy()
    db.save(room, staged)
    return { code: game.code, token, seat: 0, name }
  } finally {
    db.close()
  }
}

function saved({ code }) {
  const db = new DatabaseSync(database, { readOnly: true })
  try {
    db.exec('PRAGMA busy_timeout = 200')
    return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code = ?').get(code).data).game
  } finally {
    db.close()
  }
}

function card(game, number, zone = 'Códice') {
  return view(game, 0).table.find(item => item.name === String(number) && item.zone === zone)
}

async function openCodex(page) {
  if (await modal(page).isVisible()) await button(modal(page), 'close').click()
  await button(page.locator('#side'), 'open', 'codex').click()
  await expect(modal(page).locator('.objective')).toBeVisible()
}

async function resume(page, entry) {
  await page.addInitScript(session => {
    localStorage.player = session.name
    localStorage.rooms = JSON.stringify({ [session.code]: session })
    localStorage.motion = 'off'
    localStorage.figures = 'off'
  }, entry)
  await page.goto('/?e2e#' + entry.code)
  await expect(page.locator('#world canvas')).toBeVisible()
  await openCodex(page)
}

function step(page, name) {
  return button(modal(page), 'chapter', name)
}

async function rollChapter(page, entry, stepName, number, skill, modifier) {
  await step(page, stepName).click()
  await expect(modal(page).locator('h2')).toHaveText('Preparar · Carta ' + number)
  await expect(modal(page).locator('.pool')).toContainText(skill)
  await expect(modal(page).locator('.pool')).toContainText('Modificador ' + modifier)
  await expect.poll(() => saved(entry).test).toBeNull()
  await button(modal(page), 'throw').click()
  await expect(modal(page).locator('h2')).toHaveText('Teste · Carta ' + number)
  const rolled = saved(entry)
  expect(rolled.test).toMatchObject({ name: 'Carta ' + number })
  expect(rolled.roll.skill).toBe(skill)
  expect(rolled.roll.dice.length).toBeGreaterThan(0)
  await button(modal(page), 'resolve').click()
  await expect.poll(() => saved(entry).test).toBeNull()
  return rolled.roll.hits
}

async function finale(page, entry, outcome, number, title) {
  await expect.poll(() => saved(entry).status).toBe(outcome)
  await expect(page.locator('#top .round')).toContainText(outcome)
  await openCodex(page)
  await modal(page).locator('[data-cmd="card"]').filter({ hasText: 'Arquivo #' + number }).click()
  await expect(modal(page).locator('.finale h3')).toHaveText(title)
  await expect(modal(page).locator('.finale')).toContainText('verso da carta ' + number)
  await expect(modal(page).locator('[data-cmd="use"]')).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath('desfecho.png') })
}

export { button, card, chapter, finale, modal, openCodex, resume, rollChapter, saved, seed, step }
