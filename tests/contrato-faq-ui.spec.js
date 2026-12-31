import {press} from './menus.js'
import {test, expect} from 'playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {apply} from '../server/engine.js'
import {store} from '../server/store.js'

const DB = process.env.ARKHAM_E2E_DB || 'artifacts/playwright.sqlite'
const {cards} = JSON.parse(readFileSync('private/game.json', 'utf8'))
const modal = page => page.locator('#modal')
const btn = (scope, cmd, value) => scope.locator(`[data-cmd="${cmd}"]${value !== undefined ? `[data-v="${value}"]` : ''}`)

function saved(code) {
  const db = new DatabaseSync(DB, {readOnly: true})
  try {
    db.exec('PRAGMA busy_timeout = 200')
    return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code = ?').get(code).data).game
  } finally {
    db.close()
  }
}

function seed(heroes, prepare) {
  for (const h of heroes) if (['bob-jenkins', 'nathaniel-cho'].includes(h)) throw Error('Proibido: ' + h)
  const db = store(DB)
  try {
    const entries = []
    const {room, token} = db.enter({a: 'create', scenario: 'approach_of_azathoth', name: 'Ana'})
    entries.push({code: room.game.code, token, seat: 0, name: 'Ana'})
    room.game.players[0].hero = heroes[0]
    for (let i = 1; i < heroes.length; i++) {
      const joined = db.enter({a: 'join', code: room.game.code, name: 'Beto'})
      joined.room.game.players[i].hero = heroes[i]
      entries.push({code: room.game.code, token: joined.token, seat: i, name: 'Beto'})
    }
    let g = apply(room.game, 0, {a: 'start', expanded: true})
    g.table = g.table.filter(c => c.zone !== 'Mapa')
    while (g.question) {
      const q = g.question
      g = apply(g, q.seat, {a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? {rows: []} : {value: q.options[0][0]})})
    }
    g = prepare?.(g) ?? g
    db.save(room, g)
    return {code: g.code, entries}
  } finally {
    db.close()
  }
}

async function openRoom(page, entry) {
  const errors = {console: [], page: [], http: []}
  page.on('console', m => { if (m.type() === 'error') errors.console.push(m.text()) })
  page.on('pageerror', e => errors.page.push(e.message))
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) errors.http.push(r.status() + ' ' + r.url()) })
  await page.setViewportSize({width: 1440, height: 900})
  await page.addInitScript(s => {
    if (!localStorage.rooms) {
      localStorage.player = s.name
      localStorage.rooms = JSON.stringify({[s.code]: s})
      localStorage.figures = 'off'
      localStorage.motion = 'off'
    }
  }, entry)
  await page.goto('/?e2e=1#' + entry.code)
  await expect(page.locator('#world canvas')).toBeVisible({timeout: 15000})
  return errors
}

const expectClean = errs => {
  expect(errs.console, 'console').toEqual([])
  expect(errs.page, 'page').toEqual([])
  expect(errs.http, 'http').toEqual([])
}

test.describe('UI · F08 Anotações de Pesquisa, trade.starting e move.engaged', () => {
  test('F08 UI · checkbox de Anotações de Pesquisa em Pé de Coelho incrementa +1 sem gastar pista', async ({page}) => {
    const rabbitKey = Object.keys(cards).find(k => cards[k].tts === 565006)
    const {code, entries} = seed(['kate-winthrop', 'michael-mcglen'], g => {
      g.players[0].assets = ['Anotações de Pesquisa']
      g.players[0].stats.Pistas = 2
      g.table.push({id: 'mao-565006', key: rabbitKey, owner: 0, zone: 'Mão', side: 'front', spot: null, angle: 0})
      g = apply(g, 0, {a: 'guided', name: 'Analisar'})
      g.roll.dice = [4, 2, 2, 2]
      g.roll.hits = 0
      return g
    })

    const errors = await openRoom(page, entries[0])
    await expect(modal(page)).toBeVisible()
    const cardBox = modal(page).locator('.activation[data-id="mao-565006"]')
    await expect(cardBox).toBeVisible()
    const researchToggle = cardBox.locator('input[data-field="research"]')
    await expect(researchToggle).toBeVisible()
    await researchToggle.check()
    await cardBox.locator('.pickDice label').first().click()
    await cardBox.locator('[data-cmd="activate"][data-v="mao-565006"]').click()

    await expect.poll(() => saved(code).roll.dice).toEqual([5, 2, 2, 2])
    const after = saved(code)
    expect(after.roll.hits).toBe(1)
    expect(after.players[0].stats.Pistas).toBe(2)
    expectClean(errors)
  })

  test('trade.starting UI · Faca de Chefe de Cozinha aparece no seletor de Trocar e transfere ao parceiro', async ({page}) => {
    const {code, entries} = seed(['zoey-samaras', 'michael-mcglen'], g => {
      g.players[0].assets = ['Faca de Chefe de Cozinha']
      g.players[1].spot = g.players[0].spot
      return g
    })

    const errors = await openRoom(page, entries[0])
    await press(btn(page.locator('.game'), 'open', 'actions').first())
    await expect(modal(page)).toBeVisible()
    const currency = modal(page).locator('#currency')
    await expect(currency).toBeVisible()
    await expect(currency.locator('option[value="Faca de Chefe de Cozinha"]')).toHaveCount(1)
    await currency.selectOption('Faca de Chefe de Cozinha')
    await btn(modal(page), 'trade', 'Trocar').click()

    await expect.poll(() => saved(code).players[1].assets).toContain('Faca de Chefe de Cozinha')
    expect(saved(code).players[0].assets).not.toContain('Faca de Chefe de Cozinha')
    expectClean(errors)
  })

  test('move.engaged UI · mover monstro engajado abre aviso de regra e só move após confirmação', async ({page}) => {
    const byakheeKey = Object.keys(cards).find(k => cards[k].tts === 952400)
    const {code, entries} = seed(['jenny-barnes', 'michael-mcglen'], g => {
      const spot = g.players[0].spot
      g.table.push({id: 'm1', key: byakheeKey, zone: 'Mapa', spot, owner: null, engaged: 0, exhausted: false, damage: 0, angle: 0, side: 'front'})
      return g
    })

    const errors = await openRoom(page, entries[0])
    await press(btn(page.locator('.game'), 'open', 'monsters').first())
    await expect(modal(page)).toBeVisible()
    await modal(page).locator('[data-cmd="piece"][data-v="m1"]').click()
    await expect(modal(page).locator('#place')).toBeVisible()
    await modal(page).locator('#place').selectOption('Gazeta de Arkham')
    await modal(page).locator('[data-cmd="move"][data-v="m1"]').click()

    // Aviso de regra aparece e monstro permanece no local original
    await expect(modal(page)).toContainText(/engajado/i)
    expect(saved(code).table.find(c => c.id === 'm1').spot).toBe('Estação Ferroviária')

    // Confirmar ajuste manual move o monstro com registro de regra da mesa
    await btn(modal(page), 'acceptRule').click()
    await expect.poll(() => saved(code).table.find(c => c.id === 'm1').spot).toBe('Gazeta de Arkham')
    expect(saved(code).log.at(-1).text).toMatch(/Regra da mesa/)
    expectClean(errors)
  })

  test('§419.2 UI · investigador atrasado exibe botão Levantar e pula 1 ação no mesmo turno', async ({page}) => {
    const {code, entries} = seed(['kate-winthrop', 'michael-mcglen'], g => {
      g.players[0].stats.Atraso = 1
      return g
    })
    const cashBefore = saved(code).players[0].stats.Dinheiro

    const errors = await openRoom(page, entries[0])
    const standBtn = btn(page.locator('.game'), 'standUp').first()
    await expect(standBtn).toBeVisible()
    await standBtn.click()

    await expect.poll(() => saved(code).players[0].stats.Atraso).toBe(0)
    expect(saved(code).players[0].limit).toBe(1)
    expect(saved(code).players[0].used).toEqual([])
    // Após levantar, a 2ª ação (Coletar recursos) é liberada normalmente
    await btn(page.locator('.game'), 'quickAction', 'Coletar recursos').click()
    await expect.poll(() => saved(code).players[0].stats.Dinheiro).toBe(cashBefore + 1)
    expectClean(errors)
  })

  test('O Que Puder Ser Feito UI · Winifred copia Analisar de Kate (5 dados) e rola 6 dados na prévia e no teste', async ({page}) => {
    const {code, entries} = seed(['kate-winthrop', 'winifred-habbamock'], g => {
      g.players[0].stats.Pistas = 1
      g.players[0].focus = ['Observação']
      g.players[1].assets = ['O Que Puder Ser Feito']
      g.players[1].stats.Pistas = 1
      g = apply(g, 0, {a: 'guided', name: 'Analisar'})
      g = apply(g, 0, {a: 'resolve'})
      while (g.question && g.question.seat === 0) {
        g = apply(g, 0, {a: 'answer', nonce: g.question.nonce, value: ''})
      }
      return g
    })

    const errors = await openRoom(page, entries[1])
    if (!(await modal(page).isVisible())) {
      await btn(page.locator('.game'), 'open', 'decision').first().click()
    }
    await expect(modal(page)).toContainText(/O Que Puder Ser Feito/)
    await btn(modal(page), 'pick', '0').click()
    await expect.poll(() => saved(code).bonusAction?.dicePool).toBe(6)

    // O modal "Ação extra · O Que Puder Ser Feito" abre automaticamente com o aviso de 6 dados
    await expect(modal(page)).toContainText(/este teste rolará 6 dado\(s\)/)
    await btn(modal(page), 'guided', 'Analisar').click()
    await expect(modal(page)).toContainText(/O Que Puder Ser Feito · 6 dado\(s\)/)
    await btn(modal(page), 'throw').click()

    await expect.poll(() => saved(code).roll?.dice?.length).toBe(6)
    expect(saved(code).players[1].stats.Atraso).toBe(1)
    expectClean(errors)
  })
})
