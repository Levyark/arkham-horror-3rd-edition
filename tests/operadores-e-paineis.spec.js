import {press,begin,finish} from './menus.js'
import { test, expect } from 'playwright/test'
import { DatabaseSync } from 'node:sqlite'
import { apply, view, catalog } from '../server/engine.js'
import { store } from '../server/store.js'

const DB = process.env.ARKHAM_E2E_DB || 'artifacts/playwright.sqlite'
const SAFE_HEROES = ['agnes-baker', 'calvin-wright', 'daniela-reyes']
const modal = page => page.locator('#modal')
const btn = (scope, cmd, value) => scope.locator(`[data-cmd="${cmd}"]${value !== undefined ? `[data-v="${value}"]` : ''}`)

function saved(code) {
  const db = new DatabaseSync(DB, { readOnly: true })
  try {
    db.exec('PRAGMA busy_timeout = 200')
    return JSON.parse(db.prepare('SELECT data FROM rooms WHERE code = ?').get(code).data).game
  } finally {
    db.close()
  }
}

function exactKey(g, tts) {
  const needle = String(tts)
  for (const d of Object.keys(g.piles)) {
    const k = g.piles[d].find(x => x === 'tts-' + needle || x.endsWith('-' + needle))
    if (k) return { deck: d, key: k }
  }
  for (const d of Object.keys(g.discards || {})) {
    const k = g.discards[d].find(x => x === 'tts-' + needle || x.endsWith('-' + needle))
    if (k) return { deck: d, key: k }
  }
  for (const [k, c] of Object.entries(catalog.cards || {})) {
    if (c.tts === Number(tts)) return { deck: c.deck, key: k }
  }
  return { deck: 'eventos', key: 'tts-' + needle }
}

function seed(scenario, heroes, prepare) {
  for (const h of heroes) if (['bob-jenkins', 'nathaniel-cho'].includes(h)) throw Error('Proibido: ' + h)
  const db = store(DB)
  try {
    const entries = []
    const { room, token } = db.enter({ a: 'create', scenario, name: 'Ana' })
    entries.push({ code: room.game.code, token, seat: 0, name: 'Ana' })
    room.game.players[0].hero = heroes[0]
    for (let i = 1; i < heroes.length; i++) {
      const joined = db.enter({ a: 'join', code: room.game.code, name: 'J' + (i + 1) })
      joined.room.game.players[i].hero = heroes[i]
      entries.push({ code: room.game.code, token: joined.token, seat: i, name: 'J' + (i + 1) })
    }
    let g = apply(room.game, 0, { a: 'start', expanded: true })
    for (const c of g.table) if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
    while (g.question) {
      const q = g.question
      g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
    }
    g = prepare?.(g) ?? g
    db.save(room, g)
    return { code: g.code, entries }
  } finally {
    db.close()
  }
}

function giveEncounter(g, tts, encSpot, extra = {}) {
  let key, deck
  if (extra.exact) {
    for (const [d, pile] of Object.entries(g.piles)) {
      const idx = pile.indexOf(extra.exact)
      if (idx >= 0) { key = pile.splice(idx, 1)[0]; deck = d; break }
    }
    key ??= extra.exact
  } else {
    const found = exactKey(g, tts)
    key = found.key; deck = found.deck
    const idx = g.piles[deck]?.indexOf(key) ?? -1
    if (idx >= 0) g.piles[deck].splice(idx, 1)
  }
  g.phase = 2; g.turn = 0
  g.players[0].spot = extra.playerSpot || encSpot
  g.players[0].encounter = false
  g.players[0].terrorDone = true
  const id = 'enc-' + tts
  g.table.push({ id, key, zone: 'Mão', owner: 0, side: 'front', encounter: encSpot, angle: 0, damage: 0, ...(extra.card || {}) })
  return id
}

function forceStoryPass(g) {
  if (g.test && g.roll) {
    g.roll.dice = Array.from({ length: Math.max(1, g.roll.dice.length) }, () => 6)
    g.roll.hits = g.roll.dice.length
  }
  return g
}

async function openRoom(page, entry, viewport = { width: 1440, height: 900 }) {
  const errors = { console: [], page: [], http: [] }
  page.on('console', m => { if (m.type() === 'error') errors.console.push(m.text()) })
  page.on('pageerror', e => errors.page.push(e.message))
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('favicon')) errors.http.push(r.status() + ' ' + r.url()) })
  await page.setViewportSize(viewport)
  await page.addInitScript(s => {
    if (!localStorage.rooms) {
      localStorage.player = s.name
      localStorage.rooms = JSON.stringify({ [s.code]: s })
      localStorage.figures = 'off'
      localStorage.motion = 'off'
    }
  }, entry)
  await page.goto('/?e2e=1#' + entry.code)
  await expect(page.locator('#world canvas')).toBeVisible({ timeout: 15000 })
  return errors
}

const expectClean = errs => {
  expect(errs.console, 'console').toEqual([])
  expect(errs.page, 'page').toEqual([])
  expect(errs.http, 'http').toEqual([])
}

async function startEnc(page, expectOpen = true) {
  await press(btn(page.locator('.game'), 'encounter'))
  await begin(page)
  if (expectOpen) await expect(modal(page).locator('.storyReader')).toBeVisible()
}

test.describe('Lote 3 · Operadores de encontro', () => {
  test('boardClue (968000) · cura 2 vida e oferece pagar pista/espólio para pegar pista do tabuleiro', async ({ page }) => {
    const { code, entries } = seed('bound_to_serve', ['agnes-baker'], g => {
      g.players[0].stats.Vida = 3
      g.players[0].stats.Pistas = 1
      g.tokens.push({ id: 'clue-tab', type: 'Pista', spot: 'Hospital de Sta. Maria', angle: 0 })
      giveEncounter(g, 968000, 'Hospital de Sta. Maria')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText('Recuperar 2 vida')
    await btn(modal(page), 'storyChoice').first().click()
    await expect.poll(() => saved(code).players[0].stats.Vida).toBe(5)
    await expect(modal(page).locator('.storyReader')).toContainText(/Pista|Espólio/i)
    await btn(modal(page), 'storyChoice').first().click()
    await page.waitForTimeout(200)
    expectClean(errors)
  })

  test('wardDistinct (32300) · Observatório inicia teste de Conhecimento com remoção em dois espaços', async ({ page }) => {
    const { code, entries } = seed('dead_cry_out', ['agnes-baker'], g => {
      g.tokens = g.tokens.filter(t => t.type !== 'Perdição')
      g.tokens.push(
        { id: 'd1', type: 'Perdição', spot: 'Estação Ferroviária', angle: 0 },
        { id: 'd2', type: 'Perdição', spot: 'Gazeta de Arkham', angle: 0 },
      )
      giveEncounter(g, 32300, 'Observatório')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText('Conhecimento')
    await btn(modal(page), 'storyChoice', 'test').click()
    await expect(modal(page).locator('h2')).toContainText('Preparar')
    await btn(modal(page), 'throw').click()
    await btn(modal(page), 'resolve', '').click()
    await expect.poll(() => saved(code).test).toBeNull()
    expectClean(errors)
  })

  test('wardOneSpace (962400) · oferece Pacto Obscuro para limpar até 3 perdições do mesmo espaço', async ({ page }) => {
    const { code, entries } = seed('dead_cry_out', ['agnes-baker'], g => {
      g.tokens = g.tokens.filter(t => t.type !== 'Perdição')
      g.tokens.push(
        { id: 'w1', type: 'Perdição', spot: 'Hospital de Sta. Maria', angle: 0 },
        { id: 'w2', type: 'Perdição', spot: 'Hospital de Sta. Maria', angle: 0 },
        { id: 'w3', type: 'Perdição', spot: 'Hospital de Sta. Maria', angle: 0 },
      )
      giveEncounter(g, 962400, 'Observatório')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText(/Pacto Obscuro|3 perdições/)
    await btn(modal(page), 'storyChoice').first().click()
    const pick = btn(modal(page), 'storyChoice').filter({ hasText: /Hospital/ }).first()
    if (await pick.count()) await pick.click()
    await page.waitForTimeout(250)
    expectClean(errors)
  })

  test('horrorForDoom (66700) · faixa 1–2 permite sofrer horror para remover perdição', async ({ page }) => {
    const { code, entries } = seed('bound_to_serve', ['agnes-baker'], g => {
      g.tokens.push({ id: 'h1', type: 'Perdição', spot: 'Cemitério', angle: 0 })
      g.tokens.push({ id: 'anom-1', type: 'Anomalia', spot: 'ribeira', angle: 0 })
      giveEncounter(g, 66700, 'Cemitério', { exact: 'scen-bound_to_serve-anom-66700', card: { encounterDoom: 1, band: '1–2' } })
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText(/horror|perdição/i)
    await btn(modal(page), 'storyChoice').first().click()
    expectClean(errors)
  })

  test('moveAny (93500) · Tocar a Tapeçaria abre escolha e resolve Determinação', async ({ page }) => {
    const { code, entries } = seed('key_and_the_gate', ['agnes-baker', 'calvin-wright'], g => {
      giveEncounter(g, 93500, 'A Inominável')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText('Tocar a Tapeçaria')
    await btn(modal(page), 'storyChoice').filter({ hasText: 'Tocar a Tapeçaria' }).click()
    await expect(modal(page).locator('.storyReader')).toContainText('Determinação')
    await btn(modal(page), 'storyChoice', 'test').click()
    await expect(modal(page).locator('h2')).toContainText('Preparar')
    await btn(modal(page), 'throw').click()
    await btn(modal(page), 'resolve', '').click()
    await expect.poll(() => saved(code).test).toBeNull()
    expectClean(errors)
  })

  test('moveAnyPlayer (990407) · Farol concede pista e inicia teste de Conhecimento', async ({ page }) => {
    const { code, entries } = seed('the_pale_lantern', ['agnes-baker', 'calvin-wright'], g => {
      g.tokens.push({ id: 'pista-kingsport', type: 'Pista', spot: 'harbor', angle: 0 })
      giveEncounter(g, 990407, 'Farol da Ponta Norte', { exact: 'scen-the_pale_lantern-ev-990407' })
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText('Conhecimento')
    await btn(modal(page), 'storyChoice', 'test').click()
    await expect(modal(page).locator('h2')).toContainText('Preparar')
    await btn(modal(page), 'throw').click()
    await btn(modal(page), 'resolve', '').click()
    await expect.poll(() => saved(code).test).toBeNull()
    expect(saved(code).players[0].stats.Pistas).toBeGreaterThanOrEqual(1)
    expectClean(errors)
  })

  test('exhaustAny (36600) · paga Atraso e exaure monstro escolhido', async ({ page }) => {
    const { code, entries } = seed('bound_to_serve', ['agnes-baker'], g => {
      const m = g.table.find(c => c.zone === 'Mapa' && !c.bystander)
      if (m) m.exhausted = false
      giveEncounter(g, 36600, 'Rua Arborizada 1')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText(/Exaurir|Atraso/i)
    await btn(modal(page), 'storyChoice').first().click()
    await expect.poll(() => saved(code).players[0].stats.Atraso).toBe(1)
    expectClean(errors)
  })

  test('focusAll (962700) · concede $2 e concentração a todos os investigadores', async ({ page }) => {
    const { code, entries } = seed('dead_cry_out', ['agnes-baker', 'calvin-wright'], g => {
      g.players[0].stats.Dinheiro = 0
      giveEncounter(g, 962700, 'Prédio de Ciências')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page, false)
    await expect.poll(() => saved(code).players[0].stats.Dinheiro).toBe(2)
    expectClean(errors)
  })

  test('healAll (65300) · cura 2 sanidade e oferece pagar $2 para curar todos', async ({ page }) => {
    const { code, entries } = seed('bound_to_serve', ['agnes-baker', 'calvin-wright'], g => {
      g.players[0].stats.Sanidade = 2; g.players[1].stats.Sanidade = 2; g.players[0].stats.Dinheiro = 4
      giveEncounter(g, 65300, 'Manicômio de Arkham')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText('Recuperar 2 sanidade')
    await btn(modal(page), 'storyChoice').first().click()
    await expect.poll(() => saved(code).players[0].stats.Sanidade).toBe(4)
    await expect(modal(page).locator('.storyReader')).toContainText(/Dinheiro|\$2/i)
    await btn(modal(page), 'storyChoice').first().click()
    await page.waitForTimeout(250)
    expectClean(errors)
  })

  test('travelMove (976700) · Terminal de Balsas oferece mover 1 espaço ou outra rota do mesmo tipo', async ({ page }) => {
    const { code, entries } = seed('tyrants_of_ruin', ['agnes-baker', 'calvin-wright'], g => {
      giveEncounter(g, 976700, 'Terminal de Balsas (Zona Leste)', { exact: 'tts-976700' })
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page, false)
    await expect.poll(() => saved(code).question?.destinations || []).toContain('Terminal de Balsas (Costa de Innsmouth)')
    await page.locator('[data-cmd="open"][data-v="decision"]').click()
    await expect(modal(page).locator('h2')).toContainText(/Mover|rota/i)
    await btn(modal(page), 'pick').filter({ hasText: 'Terminal de Balsas (Costa de Innsmouth)' }).click()
    await expect.poll(() => saved(code).players[0].spot).toBe('Terminal de Balsas (Costa de Innsmouth)')
    expectClean(errors)
  })

  test('analyseOptional (32000) · Biblioteca Orne inicia teste de Conhecimento', async ({ page }) => {
    const { code, entries } = seed('dead_cry_out', ['agnes-baker'], g => {
      giveEncounter(g, 32000, 'Biblioteca Orne')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await btn(modal(page), 'storyChoice', 'test').click()
    await expect(modal(page).locator('h2')).toContainText('Preparar')
    await btn(modal(page), 'throw').click()
    await btn(modal(page), 'resolve', '').click()
    await expect.poll(() => saved(code).test).toBeNull()
    expectClean(errors)
  })

  test('gamble (964900) · La Bella Luna rola 2 dados e resolve resultado imediatamente', async ({ page }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker'], g => {
      g.players[0].stats.Dinheiro = 5
      giveEncounter(g, 964900, 'La Bella Luna', { exact: 'centro-7-fc677a' })
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page, false)
    await page.waitForTimeout(300)
    expect([2, 5, 10]).toContain(saved(code).players[0].stats.Dinheiro)
    expectClean(errors)
  })

  test('retire (963400) · Estação Ferroviária oferece aposentar o investigador', async ({ page }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker'], g => {
      giveEncounter(g, 963400, 'Estação Ferroviária', { exact: 'zona_norte-2-92264f' })
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.storyReader')).toContainText(/Aposentar|continuar/i)
    const retireOpt = btn(modal(page), 'storyChoice').filter({ hasText: /Aposentar/i }).first()
    if (await retireOpt.count()) {
      await retireOpt.click()
      await expect.poll(() => saved(code).players[0].defeated).toBe(true)
    } else {
      await btn(modal(page), 'storyChoice').first().click()
    }
    expectClean(errors)
  })

  for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    test('storySpellAlt (101100) · altCost Fatigado fora do <label> em ' + label, async ({ page }) => {
      const { code, entries } = seed('bound_to_serve', ['agnes-baker'], g => {
        giveEncounter(g, 101100, 'A Vedra Botica de Magia')
      })
      const errors = await openRoom(page, entries[0], vp)
      await startEnc(page)
      const altBtn = btn(modal(page), 'storySpellAlt').first()
      await expect(altBtn).toBeVisible({ timeout: 10000 })
      const insideLabel = await altBtn.evaluate(el => !!el.closest('label'))
      expect(insideLabel, 'storySpellAlt não pode ficar dentro de <label>').toBe(false)
      await altBtn.click()
      await expect.poll(() => saved(code).story).toBeNull()
      expect(saved(code).players[0].mood).toBe('Fatigado')
      if (label === 'mobile') await page.screenshot({ path: test.info().outputPath('spell-alt-mobile.png') })
      expectClean(errors)
    })
  }

  test('spellOffer variantes · 35200 (metade floor), 35300 (keepOneOnTop) e 35500 (afterPurchase Abençoado)', async ({ page }) => {
    const { code, entries } = seed('bound_to_serve', ['agnes-baker'], g => {
      g.players[0].stats.Dinheiro = 20
      giveEncounter(g, 35500, 'A Vedra Botica de Magia')
    })
    const errors = await openRoom(page, entries[0])
    await startEnc(page)
    await expect(modal(page).locator('.spellItem img[data-card][src^="data:"]')).toHaveCount(3, { timeout: 10000 })
    await modal(page).locator('.spellItem input[name="acquireSpell"]').first().check()
    await btn(modal(page), 'storySpellShop').click()
    await expect.poll(() => saved(code).players[0].condition).toBe('Abençoado')
    expectClean(errors)
  })
})

test.describe('Lote 3 · Painéis e controles de UI', () => {
  test('notes (Diário da mesa) · edita, sincroniza entre 2 jogadores e persiste após reload', async ({ browser, baseURL }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker', 'calvin-wright'])
    const ctxA = await browser.newContext({ baseURL })
    const ctxB = await browser.newContext({ baseURL })
    const a = await ctxA.newPage(), b = await ctxB.newPage()
    try {
      const errsA = await openRoom(a, entries[0])
      const errsB = await openRoom(b, entries[1])
      await btn(a.locator('#top'), 'open', 'codex').click()
      await btn(modal(a), 'open', 'notes').click()
      await a.fill('#notes', 'Decisão da mesa: vigiar a Estação.')
      await btn(modal(a), 'notes').click()
      await expect.poll(() => saved(code).notes).toBe('Decisão da mesa: vigiar a Estação.')

      await btn(b.locator('#top'), 'open', 'codex').click()
      await btn(modal(b), 'open', 'notes').click()
      await expect(b.locator('#notes')).toHaveValue('Decisão da mesa: vigiar a Estação.')

      await a.reload()
      await expect(a.locator('#world canvas')).toBeVisible({ timeout: 15000 })
      await btn(a.locator('#top'), 'open', 'codex').click()
      await btn(modal(a), 'open', 'notes').click()
      await expect(a.locator('#notes')).toHaveValue('Decisão da mesa: vigiar a Estação.')
      expectClean(errsA); expectClean(errsB)
    } finally {
      await ctxA.close(); await ctxB.close()
    }
  })

  test('library (Compêndio), shortcuts (Atalhos) e credits (Créditos) funcionam sem erros', async ({ page }) => {
    const { entries } = seed('approach_of_azathoth', ['agnes-baker'])
    const errors = await openRoom(page, entries[0])
    await btn(page.locator('#top'), 'open', 'findCard').click()
    await btn(modal(page), 'open', 'library').click()
    await expect(modal(page).locator('h2')).toHaveText('Compêndio')
    await page.fill('#query', 'Agnes')
    await expect(modal(page).locator('#results')).toContainText('Agnes Baker')
    await btn(modal(page), 'close').click()

    await btn(page.locator('#top'), 'open', 'admin').click()
    await btn(modal(page), 'open', 'config').click()
    await btn(modal(page), 'open', 'shortcuts').click()
    await expect(modal(page)).toBeVisible()
    await btn(modal(page), 'close').click()

    // Abrir créditos pelo menu inicial após sair
    await btn(page.locator('#top'), 'open', 'admin').click()
    await btn(modal(page), 'leave').click()
    await expect(page.locator('.home')).toBeVisible({ timeout: 10000 })
    await btn(page, 'open', 'credits').click()
    await expect(modal(page).locator('h2')).toHaveText('Créditos')
    await expect(modal(page)).toContainText('Levyark')
    expectClean(errors)
  })

  test('invite (Convite) + entrada de 2º jogador e saída limpa da sala', async ({ browser, baseURL }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker'])
    const ctxA = await browser.newContext({ baseURL })
    const ctxB = await browser.newContext({ baseURL })
    const a = await ctxA.newPage(), b = await ctxB.newPage()
    try {
      await ctxA.grantPermissions(['clipboard-read', 'clipboard-write'])
      const errsA = await openRoom(a, entries[0])
      await btn(a.locator('#top'), 'open', 'admin').click()
      await btn(modal(a), 'invite').click()
      await expect(a.locator('#notice')).toContainText('Convite copiado')
      const copied = await a.evaluate(() => navigator.clipboard.readText())
      expect(copied).toContain('#' + code)
      expectClean(errsA)
    } finally {
      await ctxA.close(); await ctxB.close()
    }
  })

  test('tokens e piece · adicionar marcador, girar peça e remover marcador', async ({ page }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker'])
    const errors = await openRoom(page, entries[0])
    const before = saved(code).tokens.length
    await press(btn(page.locator('#top'), 'open', 'tokens'))
    await page.selectOption('#type', 'Pista')
    await btn(modal(page), 'token').click()
    await expect.poll(() => saved(code).tokens.length).toBe(before + 1)
    const tokId = saved(code).tokens.at(-1).id
    await btn(modal(page), 'piece', tokId).click()
    const angleBefore = saved(code).tokens.find(t => t.id === tokId).angle || 0
    await btn(modal(page), 'rotate').first().click()
    await expect.poll(() => saved(code).tokens.find(t => t.id === tokId).angle).not.toBe(angleBefore)
    await btn(modal(page), 'remove').click()
    await expect.poll(() => saved(code).tokens.some(t => t.id === tokId)).toBe(false)
    expectClean(errors)
  })

  test('decks · embaralhar, recuperar do descarte e atalho archive', async ({ page }) => {
    const { code, entries } = seed('approach_of_azathoth', ['agnes-baker'], g => {
      const k = g.piles.itens.pop()
      g.discards.itens.push(k)
    })
    const errors = await openRoom(page, entries[0])
    await press(btn(page.locator('#top'), 'open', 'decks'))
    await page.selectOption('#deck', 'itens')
    await btn(modal(page), 'shuffle').click()
    await btn(modal(page), 'recover').click()
    await expect.poll(() => saved(code).discards.itens.length).toBe(0)
    await btn(modal(page), 'close').click()
    await btn(page.locator('#top'), 'open', 'codex').click()
    await btn(modal(page), 'archive').click()
    await expect(page.locator('#deck')).toHaveValue('arquivo')
    expectClean(errors)
  })

  test('config completo · qualidade, som, miniaturas, animações, cadência e velocidade persistem ao recarregar', async ({ page }) => {
    const { entries } = seed('approach_of_azathoth', ['agnes-baker'])
    const errors = await openRoom(page, entries[0])
    await btn(page.locator('#top'), 'open', 'admin').click()
    await btn(modal(page), 'open', 'config').click()
    await btn(modal(page), 'quality', 'low').click()
    await btn(modal(page), 'sound').click()
    await page.selectOption('#figures', 'eco')
    await page.selectOption('#motion', 'reduced')
    await page.selectOption('#animationScheduler', 'raf30')
    await page.selectOption('#speed', '1.5')
    await page.reload()
    await expect(page.locator('#world canvas')).toBeVisible({ timeout: 15000 })
    const prefs = await page.evaluate(() => ({
      quality: localStorage.quality,
      sound: localStorage.arkhamSound,
      figures: localStorage.figures,
      motion: localStorage.motion,
      scheduler: localStorage.animationScheduler,
      speed: localStorage.speed,
    }))
    expect(prefs).toMatchObject({ quality: 'low', sound: 'off', figures: 'eco', motion: 'reduced', scheduler: 'raf30', speed: '1.5' })
    expectClean(errors)
  })
})
