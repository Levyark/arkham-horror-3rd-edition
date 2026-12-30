import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { store } from '../../../../../../server/store.js'
import { lobby, join, apply } from '../../../../../../server/engine.js'
import { buildContrastAuditFn, buildUnlabeledAuditFn, buildLayoutAuditFn } from './audit_helpers.mjs'

const ROOT = 'C:/Users/levya/Documents/Arkham Experimental'
const AUDIT_DIR = resolve(ROOT, 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-b-notebook')
const DB_PATH = resolve(AUDIT_DIR, 'db/audit.sqlite')
const SHOT_DIR = resolve(AUDIT_DIR, 'shots')
const REPORT_DIR = resolve(AUDIT_DIR, 'report')
const PORT = 4412
const HOST = '127.0.0.1'
const BASE_URL = `http://${HOST}:${PORT}`

mkdirSync(resolve(AUDIT_DIR, 'db'), { recursive: true })
mkdirSync(SHOT_DIR, { recursive: true })
mkdirSync(REPORT_DIR, { recursive: true })

const HEROES = ['agnes-baker', 'tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley', 'rex-murphy']
const NAMES = ['Clara', 'Bruno', 'Helena', 'Lucas', 'Sofia', 'Mateus']
const DISALLOWED = new Set(['nathaniel-cho', 'bob-jenkins'])
for (const h of HEROES) if (DISALLOWED.has(h)) throw new Error('Proibido: ' + h)

const VIEWPORTS = [
  { id: '1366x768_100', width: 1366, height: 768, scale: 1, zoomLabel: '100% (1366×768 CSS)' },
  { id: '1280x720_100', width: 1280, height: 720, scale: 1, zoomLabel: '100% (1280×720 CSS)' },
  { id: '1366x768_125', width: 1093, height: 614, scale: 1.25, zoomLabel: '125% sobre 1366×768 (1093×614 CSS, dpr 1.25)' },
  { id: '1366x768_150', width: 911, height: 512, scale: 1.5, zoomLabel: '150% sobre 1366×768 (911×512 CSS, dpr 1.5)' },
]
const SECONDARY_VP = { id: '1280x720_150', width: 853, height: 480, scale: 1.5, zoomLabel: '150% sobre 1280×720 (853×480 CSS, dpr 1.5)' }

const TOKENS = {}
const SEEDS_META = []

function makeGame6(scenario = 'approach_of_azathoth', expanded = true) {
  let g = lobby('TMP0000000', scenario)
  for (let i = 0; i < 6; i++) join(g, NAMES[i])
  g.players.forEach((p, idx) => { p.hero = HEROES[idx]; p.choice = 0 })
  g = apply(g, 0, { a: 'start', expanded })
  for (const c of g.table) {
    if (c.zone === 'Mapa' && c.engaged != null) { c.engaged = null; c.exhausted = true }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  return g
}

function giveCard(g, key, owner = 0, zone = 'Mão') {
  const deck = key.split('-')[0]
  const ix = g.piles[deck]?.indexOf(key)
  if (ix >= 0) g.piles[deck].splice(ix, 1)
  const card = { id: 'seed-' + key + '-' + Math.random().toString(36).slice(2, 6), key, zone, owner, spot: null, angle: 0, damage: 0, horror: 0, side: 'front' }
  g.table.push(card)
  return card
}

function saveSeed(s, code, game, description) {
  const token = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(token).digest('hex')
  game.code = code
  s.save({ game, keys: [digest] }, game)
  TOKENS[code] = { code, seat: 0, token, name: 'Clara' }
  SEEDS_META.push({ code, description, heroes: HEROES, players: NAMES, scenario: game.scenario })
}

function seedGroup(s, prefix) {
  // 1. Main 6p board
  {
    const g = makeGame6()
    g.track.Pistas = 3
    g.track.Perdição = 5
    g.players[0].stats.Dinheiro = 6
    g.players[0].stats.Pistas = 2
    g.players[0].stats.Vida = 3
    g.players[0].stats.Sanidade = 3
    const alice = giveCard(g, 'aliados-9-9053b8', 0)
    alice.damage = 1; alice.horror = 1
    const grace = giveCard(g, 'aliados-0-b0615c', 0)
    grace.damage = 1; grace.horror = 1
    giveCard(g, 'itens-5-89b936', 0)
    giveCard(g, 'feiticos-8-a8dd7c', 0)
    const cultistKey = g.piles.monstros.find(k => /monstros-4-|monstros-5-|monstros-6-/.test(k)) || g.piles.monstros[0]
    if (cultistKey) {
      const ix = g.piles.monstros.indexOf(cultistKey)
      if (ix >= 0) g.piles.monstros.splice(ix, 1)
      g.table.push({ id: 'seed-cultist', key: cultistKey, zone: 'Mapa', owner: null, spot: g.players[0].spot, angle: 0, damage: 0, side: 'front', engaged: 0, exhausted: false })
    }
    const evKey = g.piles.eventos.shift()
    if (evKey) g.discards.eventos.push(evKey)
    g.tokens.push({ id: 'tok-doom-1', type: 'Perdição', spot: g.players[0].spot })
    g.tokens.push({ id: 'tok-doom-2', type: 'Perdição', spot: g.players[0].spot })
    g.tokens.push({ id: 'tok-clue-1', type: 'Pista', spot: g.players[0].spot })
    g.notes = 'Registro de auditoria: texto longo no diário da mesa para testar rolagem, quebra de linha e ausência de interferência de atalhos de teclado (WASD, R, B, M, C, F, E, T, N, X, I, H, V) enquanto o foco está dentro da textarea. '.repeat(4)
    g.chat = [
      { i: 1, text: 'Clara, podemos trocar recursos no próximo turno perto da Estação Ferroviária?' },
      { i: 2, text: 'Mensagem propositalmente longa de Helena para verificar quebra de linha dentro do feed estreito da barra lateral em resoluções de notebook 1366×768 e 1280×720 com zoom 125% e 150%.' },
      { i: 0, text: 'Combinado! Vou primeiro usar o Kit de Primeiros Socorros na Alice Luxley.' },
    ]
    saveSeed(s, prefix + '01', g, `Mesa 6p principal (${prefix}), engajada com cultista, Alice/Grace feridas, Kit + Palavras de Cura, tokens no local, evento no descarte, notas/chat longos`)
  }
  // 2. Main 6p clean
  {
    const g = makeGame6()
    g.track.Pistas = 3
    g.track.Perdição = 4
    g.players[0].stats.Dinheiro = 5
    g.players[0].stats.Pistas = 2
    g.players[0].stats.Vida = 4
    g.players[0].stats.Sanidade = 4
    const alice = giveCard(g, 'aliados-9-9053b8', 0)
    alice.damage = 2; alice.horror = 1
    giveCard(g, 'itens-5-89b936', 0)
    giveCard(g, 'feiticos-8-a8dd7c', 0)
    giveCard(g, 'itens-16-704d7f', 0)
    g.tokens.push({ id: 'tok-doom-a', type: 'Perdição', spot: g.players[0].spot })
    saveSeed(s, prefix + '02', g, `Mesa 6p sem engajamento (${prefix}) para ações normais (Preparar Defender -> Voltar / Lançar), cura com aliado e carta ampliada`)
  }
  // 3. Long encounter decision
  {
    let g = makeGame6()
    g.players[0].spot = 'Ilha Não Visitada'
    g.players[0].stats.Dinheiro = 8
    g.players[0].stats.Pistas = 2
    g.phase = 2
    g.turn = 0
    const key = 'distrito_comercial-7-17602e'
    const ix = g.piles.distrito_comercial.indexOf(key)
    if (ix >= 0) g.piles.distrito_comercial.splice(ix, 1)
    g.piles.distrito_comercial.unshift(key)
    const a1 = apply(g, 0, { a: 'encounter', hand: true })
    const card = a1.table.at(-1)
    g = a1.story?.op ? a1 : apply(a1, 0, { a: 'story', id: card.id, expected: a1.revision })
    saveSeed(s, prefix + '03', g, `Encontro com texto longo (${prefix}: distrito_comercial-7-17602e em Ilha Não Visitada)`)
  }
  // 4. Harm allocation decision
  {
    let g = makeGame6()
    const alice = giveCard(g, 'aliados-9-9053b8', 0)
    alice.damage = 1
    giveCard(g, 'aliados-0-b0615c', 0)
    g.players[0].stats.Vida = 4
    g.players[0].stats.Sanidade = 4
    g = apply(g, 0, { a: 'injury', damage: 2, horror: 2, direct: false })
    saveSeed(s, prefix + '05', g, `Decisão de distribuição de dano e horror (${prefix}: 2 dano / 2 horror) com Alice Luxley e Grace Bechman`)
  }
  // 5. Pending turn request
  {
    let g = makeGame6()
    g.turn = 0
    g.turnRequest = { from: 1, to: 0 }
    saveSeed(s, prefix + '06', g, `Pedido de vez pendente (${prefix}: Bruno -> Clara)`)
  }
  // 6. Encounter item choice (6 opções)
  {
    let g = makeGame6()
    g.players[0].spot = 'Ilha Não Visitada'
    g.phase = 2
    g.turn = 0
    const key = 'distrito_comercial-3-e104b9'
    const ix = g.piles.distrito_comercial.indexOf(key)
    if (ix >= 0) g.piles.distrito_comercial.splice(ix, 1)
    g.piles.distrito_comercial.unshift(key)
    const a1 = apply(g, 0, { a: 'encounter', hand: true })
    const card = a1.table.at(-1)
    g = a1.story?.op ? a1 : apply(a1, 0, { a: 'story', id: card.id, expected: a1.revision })
    saveSeed(s, prefix + '07', g, `Encontro com lista longa de 6 opções de item (${prefix}: distrito_comercial-3-e104b9)`)
  }
}

function seedAll() {
  for (const suf of ['', '-wal', '-shm']) rmSync(DB_PATH + suf, { force: true })
  const s = store(DB_PATH)
  try {
    for (const prefix of ['AB100000', 'AB200000', 'AB300000', 'AB400000', 'AB500000']) seedGroup(s, prefix)
  } finally {
    s.close()
  }
  console.log('DB criado e verificado:', DB_PATH, 'existe?', existsSync(DB_PATH), 'salas semeadas:', SEEDS_META.length)
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw new Error('Servidor não respondeu HTTP OK em ' + url)
}

async function openSeed(context, page, code, vp, { figures = 'on', motion = 'on' } = {}) {
  await page.setViewportSize({ width: vp.width, height: vp.height })
  await page.goto(`${BASE_URL}/?e2e=1&init=1`, { waitUntil: 'domcontentloaded' })
  await page.evaluate(({ tokens, figures, motion }) => {
    localStorage.setItem('player', 'Clara')
    localStorage.setItem('rooms', JSON.stringify(tokens))
    localStorage.setItem('figures', figures)
    localStorage.setItem('motion', motion)
  }, { tokens: TOKENS, figures, motion })
  await page.goto(`${BASE_URL}/?e2e=1&r=${code}#${code}`, { waitUntil: 'domcontentloaded' })
  await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 30000 })
  await page.waitForTimeout(1200)
}

async function getWebGLInfo(page) {
  return page.evaluate(() => {
    const out = { userAgent: navigator.userAgent, platform: navigator.platform, languages: navigator.languages, dpr: window.devicePixelRatio, innerW: window.innerWidth, innerH: window.innerHeight }
    try {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        out.webgl = {
          version: gl.getParameter(gl.VERSION),
          vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        }
      }
    } catch (e) { out.webglError = e.message }
    return out
  })
}

async function focusStyleOf(page) {
  return page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return null
    const cs = getComputedStyle(el)
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      cmd: el.dataset?.cmd || null,
      v: el.dataset?.v || null,
      text: (el.innerText || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40),
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      outlineColor: cs.outlineColor,
      boxShadow: cs.boxShadow,
      borderColor: cs.borderColor,
      matchesFocusVisible: (() => { try { return el.matches(':focus-visible') } catch { return null } })(),
    }
  })
}

async function runKeyboardAudit(page, vp, prefix) {
  const results = { vp: vp.id, tabHome: [], tabGame: [], drawers: {}, modals: {}, shortcutsInInputs: {} }

  // 1) Home Tab / Shift+Tab / Enter / Esc
  await page.goto(BASE_URL + '/?e2e=1&menu', { waitUntil: 'domcontentloaded' })
  await page.locator('.welcome nav button').first().waitFor({ state: 'visible' })
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    results.tabHome.push(await focusStyleOf(page))
  }
  await page.keyboard.press('Shift+Tab')
  results.shiftTabHome = await focusStyleOf(page)

  // Open config with Enter on Config button and test Esc focus restoration
  const cfgBtn = page.locator('.links [data-cmd="open"][data-v="config"]')
  await cfgBtn.focus()
  await page.keyboard.press('Enter')
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await page.waitForTimeout(150)
  const focusInModal = await focusStyleOf(page)
  await page.keyboard.press('Tab')
  const tabInModal = await focusStyleOf(page)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  const modalClosedByEsc = !(await page.locator('#modal[open]').count())
  const focusAfterEsc = await focusStyleOf(page)
  results.modals.homeConfig = { focusInModal, tabInModal, modalClosedByEsc, focusAfterEsc }

  // Open shortcuts modal via button click, close via Fechar ×
  const scBtn = page.locator('.links [data-cmd="open"][data-v="config"]')
  await scBtn.click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await page.locator('#modal [data-cmd="close"]').click()
  await page.waitForTimeout(150)
  results.modals.homeConfigCloseBtn = { focusAfterClose: await focusStyleOf(page) }

  // 2) Lobby #name shortcut/WASD interference
  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await page.locator('#name').waitFor({ state: 'visible' })
  await page.locator('#name').fill('')
  await page.locator('#name').type('wasd rbmcfetnxihv?12 ')
  const nameVal = await page.locator('#name').inputValue()
  const modalStillCreate = await page.locator('#modal h2').textContent()
  results.shortcutsInInputs.lobbyName = { expected: 'wasd rbmcfetnxihv?12 ', actual: nameVal, modalTitle: modalStillCreate, ok: nameVal === 'wasd rbmcfetnxihv?12 ' && /Criar partida/i.test(modalStillCreate || '') }
  await page.keyboard.press('Escape')

  // 3) In-game checks on clean seed (no engaged monster)
  await openSeed(null, page, prefix + '02', vp, { figures: 'off', motion: 'off' })
  // Drawers: Ferramentas & Vista
  for (const menuId of ['tools', 'view']) {
    const trigger = page.locator(`[data-cmd="menu"][data-v="${menuId}"]`)
    await trigger.focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(150)
    const opened = await page.locator(`#menu-${menuId}:not([hidden])`).count() > 0
    await page.keyboard.press('Tab')
    const focusInDrawer = await focusStyleOf(page)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(150)
    const closed = await page.locator(`#menu-${menuId}[hidden]`).count() > 0
    const focusAfterEscDrawer = await focusStyleOf(page)
    results.drawers[menuId] = { opened, focusInDrawer, closed, focusAfterEscDrawer }
  }

  // Test Modal focus restoration inside game (Ferramentas -> Configurações? No, open via button admin -> config, and via 'h' shortcut!)
  await page.locator('[data-cmd="open"][data-v="admin"]').focus()
  await page.keyboard.press('Enter')
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await page.waitForTimeout(150)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  results.modals.gameAdminEsc = { focusAfterEsc: await focusStyleOf(page) }

  // Open via keyboard shortcut 'h' (Atalhos)
  await page.keyboard.press('h')
  await page.waitForTimeout(150)
  results.modals.shortcutH = { opened: await page.locator('#modal[open] h2').textContent().catch(() => null) }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)

  // Test Tab sequence inside mesa (20 steps to sample focus visibility across topbar, camera, actionBar, tray, dock)
  await page.locator('#top .brand').focus()
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press('Tab')
    results.tabGame.push(await focusStyleOf(page))
  }

  // 4) Shortcuts & WASD interference in game text inputs
  const projBefore = await page.evaluate(() => window.__arkhamTest?.project?.('Estação Ferroviária') || null)
  const sampleStr = 'wasd rbmcfetnxihv?12 '

  // Chat #message
  await page.locator('#journal [data-cmd="feed"][data-v="chat"]').click()
  await page.locator('#message').waitFor({ state: 'visible' })
  await page.locator('#message').click()
  await page.locator('#message').type(sampleStr, { delay: 15 })
  const chatVal = await page.locator('#message').inputValue()
  const chatModalOpened = await page.locator('#modal[open]').count() > 0
  await page.waitForTimeout(250)
  const projAfterChat = await page.evaluate(() => window.__arkhamTest?.project?.('Estação Ferroviária') || null)
  results.shortcutsInInputs.chatMessage = {
    expected: sampleStr, actual: chatVal, modalOpened: chatModalOpened,
    cameraDelta: projBefore && projAfterChat ? { dx: +(projAfterChat.x - projBefore.x).toFixed(2), dy: +(projAfterChat.y - projBefore.y).toFixed(2) } : null,
    ok: chatVal === sampleStr && !chatModalOpened,
  }
  await page.locator('#message').fill('')

  // Compêndio #query
  await page.locator('#top [data-cmd="open"][data-v="findCard"]').click()
  await page.locator('#modal [data-cmd="open"][data-v="library"]').click()
  await page.locator('#query').waitFor({ state: 'visible' })
  await page.locator('#query').fill('')
  await page.locator('#query').type('wasd rbmcfetnxihv?12 ')
  const queryVal = await page.locator('#query').inputValue()
  const queryTitle = await page.locator('#modal h2').textContent()
  results.shortcutsInInputs.compendiumQuery = { expected: sampleStr, actual: queryVal, modalTitle: queryTitle, ok: queryVal === sampleStr && /Compêndio/i.test(queryTitle || '') }
  await page.keyboard.press('Escape')

  // Diário #notes
  await page.locator('#journal [data-cmd="open"][data-v="notes"]').click()
  await page.locator('#notes').waitFor({ state: 'visible' })
  await page.locator('#notes').fill('')
  await page.locator('#notes').type('wasd rbmcfetnxihv?12 ')
  const notesVal = await page.locator('#notes').inputValue()
  const notesTitle = await page.locator('#modal h2').textContent()
  results.shortcutsInInputs.journalNotes = { expected: sampleStr, actual: notesVal, modalTitle: notesTitle, ok: notesVal === sampleStr && /Diário/i.test(notesTitle || '') }
  await page.keyboard.press('Escape')

  // Buscar carta #cardQuery
  await page.locator('#top [data-cmd="open"][data-v="findCard"]').click()
  await page.locator('#cardQuery').waitFor({ state: 'visible' })
  await page.locator('#cardQuery').fill('')
  await page.locator('#cardQuery').type('wasd rbmcfetnxihv?12 ')
  const cardQVal = await page.locator('#cardQuery').inputValue()
  const cardQTitle = await page.locator('#modal h2').textContent()
  results.shortcutsInInputs.findCardQuery = { expected: sampleStr, actual: cardQVal, modalTitle: cardQTitle, ok: cardQVal === sampleStr && /Buscar carta/i.test(cardQTitle || '') }
  await page.keyboard.press('Escape')

  // Verify real WASD DOES move camera when NOT in an input
  if (await page.locator('#modal[open]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(150) }
  const projPreWasd = await page.evaluate(() => window.__arkhamTest?.project?.('Estação Ferroviária') || null)
  await page.locator('#top .round').blur().catch(() => {})
  await page.evaluate(() => { document.activeElement?.blur?.() })
  await page.keyboard.down('d')
  await page.waitForTimeout(450)
  await page.keyboard.up('d')
  await page.waitForTimeout(150)
  const projPostWasd = await page.evaluate(() => window.__arkhamTest?.project?.('Estação Ferroviária') || null)
  results.wasdOutsideInput = {
    before: projPreWasd, after: projPostWasd,
    moved: projPreWasd && projPostWasd ? (Math.abs(projPostWasd.x - projPreWasd.x) > 2 || Math.abs(projPostWasd.y - projPreWasd.y) > 2) : null,
  }
  if (await page.locator('#modal[open]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(150) }

  // Test focus trap inside modal when pressing Tab many times (does focus escape to page behind modal?)
  await page.locator('[data-cmd="open"][data-v="admin"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  const escapedFocus = []
  for (let i = 0; i < 18; i++) {
    await page.keyboard.press('Tab')
    const inModal = await page.evaluate(() => document.getElementById('modal')?.contains(document.activeElement))
    if (!inModal) escapedFocus.push({ step: i, el: await focusStyleOf(page) })
  }
  results.modalFocusTrapAdmin = { escapedCount: escapedFocus.length, firstEscape: escapedFocus[0] || null }
  await page.keyboard.press('Escape')

  // Test Tab order in #actionBar after clicking ? (popover) + Escape
  await page.locator('#actionBar [data-cmd="expandAction"][data-v="Defender"]').click()
  await page.waitForTimeout(150)
  const popOpenBefore = await page.locator('.actionPopover').count() > 0
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  const popOpenAfterEsc = await page.locator('.actionPopover').count() > 0
  results.actionPopoverEsc = { popOpenBefore, popOpenAfterEsc }

  return results
}

async function runMultiSeatSoloFlow(page, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height })
  await page.goto(BASE_URL + '/?e2e=1&menu', { waitUntil: 'domcontentloaded' })
  await page.locator('[data-cmd="open"][data-v="create"]').click()
  await page.fill('#name', 'Clara')
  await page.selectOption('#scenario', 'approach_of_azathoth')
  await page.locator('#connect button.primary').click()
  await page.locator('.lobby h2').first().waitFor({ state: 'visible' })
  await page.locator('[data-cmd="choose"][data-v="agnes-baker"]').click()
  const addHeroes = ['tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley']
  for (const h of addHeroes) {
    await page.locator('[data-cmd="addSeat"]').click()
    await page.waitForTimeout(150)
    await page.locator(`[data-cmd="choose"][data-v="${h}"]`).click()
    await page.waitForTimeout(120)
  }
  const barText = await page.locator('.multiSeatBar').textContent()
  const canAdd6th = await page.locator('[data-cmd="addSeat"]').count()
  await page.waitForTimeout(250)
  await page.screenshot({ path: resolve(SHOT_DIR, `lobby-solo5-${vp.id}.png`), fullPage: true })
  const lobbyLayout = await page.evaluate(buildLayoutAuditFn(), `lobby-solo5-${vp.id}`)
  const lobbyUnlabeled = await page.evaluate(buildUnlabeledAuditFn(), `lobby-solo5-${vp.id}`)
  return { barText: barText?.replace(/\s+/g, ' ').trim(), canAdd6th, lobbyLayout, lobbyUnlabeled }
}

async function auditViewport(browser, vp, prefix, fullAudit = false) {
  console.log(`\n=== AUDITANDO ${vp.id} (${vp.zoomLabel}) ===`)
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.scale,
    ignoreHTTPSErrors: true,
  })
  const page = await context.newPage()
  const errors = { console: [], page: [], http: [] }
  page.on('console', msg => { if (msg.type() === 'error') errors.console.push(msg.text()) })
  page.on('pageerror', err => errors.page.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) errors.http.push(`${res.status()} ${res.url()}`)
  })

  const data = { vp, layouts: [], unlabeled: [], contrasts: [], flows: {}, errors }
  const take = async (name, opts = {}) => {
    await page.waitForTimeout(250)
    await page.screenshot({ path: resolve(SHOT_DIR, `${vp.id}-${name}.png`), ...opts })
    data.layouts.push(await page.evaluate(buildLayoutAuditFn(), `${vp.id}-${name}`))
  }

  // 1. Home
  await page.goto(BASE_URL + '/?e2e=1&menu', { waitUntil: 'domcontentloaded' })
  await page.locator('.welcome nav button').first().waitFor({ state: 'visible' })
  await take('01-home')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'home'))
    data.unlabeled.push(await page.evaluate(buildUnlabeledAuditFn(), 'home'))
  }

  // 2. Lobby (solo multi-investigador up to 5/5 cap)
  if (vp.id === '1366x768_100' || vp.id === '1280x720_100' || vp.id === '1366x768_150') {
    data.flows.soloMultiLobby = await runMultiSeatSoloFlow(page, vp)
  }

  // 3. Main 6p mesa (engaged cultist, tokens, allies, healing items, discarded event)
  await openSeed(context, page, prefix + '01', vp, { figures: 'on', motion: 'off' })
  data.webgl = await getWebGLInfo(page)
  await take('02-mesa-6p')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'mesa-6p'))
    data.unlabeled.push(await page.evaluate(buildUnlabeledAuditFn(), 'mesa-6p'))
  }

  // Check horizontal scroll / reach of "Minha mão" + card peek
  await page.locator('#tray [data-cmd="tab"][data-v="Minha mão"]').click()
  await page.waitForTimeout(250)
  const firstHandBtn = page.locator('#tray .strip button').first()
  await firstHandBtn.focus()
  await page.waitForTimeout(250)
  await take('03-mao-focus')

  // Open zoomed card modal (use a real card [data-cmd="card"], since base assets [data-cmd="asset"] do not expose zoom button)
  const firstCardBtn = page.locator('#tray .strip button[data-cmd="card"]').first()
  const hasCardBtn = await firstCardBtn.count() > 0
  if (hasCardBtn) {
    await firstCardBtn.click()
    await page.locator('#modal[open]').waitFor({ state: 'visible' })
    await page.waitForTimeout(350)
    await take('04-carta')
    if (await page.locator('#modal [data-cmd="zoom"]').count()) {
      await page.locator('#modal [data-cmd="zoom"]').click()
      await page.waitForTimeout(250)
      await take('04b-carta-ampliada')
    }
    await page.keyboard.press('Escape')
    await page.waitForTimeout(150)
  } else {
    await firstHandBtn.click()
    await page.locator('#modal[open]').waitFor({ state: 'visible' })
    await take('04-carta')
    await page.keyboard.press('Escape')
  }

  // Open floating action bar popover (Atacar - restricted/engaged)
  await page.locator('#actionBar [data-cmd="expandAction"][data-v="Atacar"]').click()
  await page.waitForTimeout(200)
  await take('05-acao-popover')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'action-popover'))
  }
  await page.locator('#actionBar .actionPopover [data-cmd="expandAction"]').first().click()

  // Open Actions modal (full menu)
  await page.locator('#actionBar [data-cmd="open"][data-v="actions"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await take('06-acoes-modal')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'acoes-modal'))
    data.unlabeled.push(await page.evaluate(buildUnlabeledAuditFn(), 'acoes-modal'))
  }
  await page.keyboard.press('Escape')

  // Open Ferramentas drawer + Vista drawer
  await page.locator('[data-cmd="menu"][data-v="tools"]').click()
  await take('07-gaveta-ferramentas')
  await page.locator('[data-cmd="menu"][data-v="view"]').click()
  await take('07b-gaveta-vista')
  await page.keyboard.press('Escape')

  // Open Config & Shortcuts
  await page.locator('[data-cmd="open"][data-v="admin"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await page.locator('#modal [data-cmd="open"][data-v="config"]').click()
  await take('08-config')
  await page.locator('#modal [data-cmd="open"][data-v="shortcuts"]').click()
  await take('08b-atalhos')
  await page.keyboard.press('Escape')

  // Scroll #side to end and check reachability of Ficha e habilidades
  const sideEndCheck = await page.evaluate(() => {
    const s = document.getElementById('side')
    if (!s) return null
    s.scrollTop = s.scrollHeight
    const det = document.getElementById('profile')
    const r = det?.getBoundingClientRect()
    const sr = s.getBoundingClientRect()
    return { scrollTop: s.scrollTop, scrollH: s.scrollHeight, clientH: s.clientHeight, profileBottom: r ? Math.round(r.bottom) : null, sideBottom: Math.round(sr.bottom), reachable: r ? r.bottom <= sr.bottom + 2 : false }
  })
  data.flows.sideEndCheck = sideEndCheck

  // 4. Healing with ally (Recursos modal -> Kit de Primeiros Socorros + Palavras de Cura)
  await page.locator('#tray [data-cmd="open"][data-v="resources"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await take('09-cura-aliado')
  const patientOpts = await page.locator('#modal [data-field="patient"] option').allTextContents().catch(() => [])
  data.flows.healAllyOptions = patientOpts
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'resources-heal'))
  }
  await page.keyboard.press('Escape')

  // 5. Confirmar / Voltar / Recusar via clean seed (Preparar Defender -> Voltar -> Lançar dados)
  await openSeed(context, page, prefix + '02', vp, { figures: 'off', motion: 'off' })
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  const planTitle1 = await page.locator('#modal h2').textContent()
  await take('10-preparar-defender')
  await page.locator('#modal [data-cmd="cancelPlan"]').click()
  await page.waitForTimeout(200)
  const closedOnBack = !(await page.locator('#modal[open]').count())
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').click()
  await page.locator('#modal [data-cmd="throw"]').waitFor({ state: 'visible' })
  await page.locator('#modal [data-cmd="throw"]').click()
  await page.locator('#modal h2').waitFor({ state: 'visible' })
  const diceTitle = await page.locator('#modal h2').textContent()
  await take('10b-dados-teste')
  data.flows.planBackThrow = { planTitle1, closedOnBack, diceTitle }
  await page.locator('#modal [data-cmd="resolve"]').first().click()
  await page.waitForTimeout(200)

  // Check review ("Jogada fora das regras"): Cancelar vs Executar mesmo assim on engaged seed
  await openSeed(context, page, prefix + '01', vp, { figures: 'off', motion: 'off' })
  await page.locator('#actionBar [data-cmd="quickAction"][data-v="Defender"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  const reviewTitle = await page.locator('#modal h2').textContent()
  const isReview = /fora das regras/i.test(reviewTitle || '')
  let reviewFlow = { reviewTitle, isReview }
  if (isReview) {
    if (fullAudit) {
      data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'review-caution'))
    }
    await take('11-review-regras')
    await page.locator('#modal [data-cmd="rejectRule"]').click()
    await page.waitForTimeout(150)
    reviewFlow.closedOnReject = !(await page.locator('#modal[open]').count())
  }
  data.flows.reviewRule = reviewFlow

  // 6. Dice modal (free dice roll tool)
  await page.locator('[data-cmd="menu"][data-v="tools"]').click()
  await page.locator('#menu-tools [data-cmd="open"][data-v="dice"]').click()
  await page.locator('#modal[open]').waitFor({ state: 'visible' })
  await page.locator('#modal [data-cmd="roll"]').click()
  await page.waitForTimeout(300)
  // If preview opens, throw
  if (await page.locator('#modal [data-cmd="throw"]').count()) {
    await page.locator('#modal [data-cmd="throw"]').click()
    await page.waitForTimeout(350)
  }
  await take('12-dados-modal')
  await page.keyboard.press('Escape')

  // 7. Long encounter decisions
  await openSeed(context, page, prefix + '03', vp, { figures: 'off', motion: 'off' })
  if (!(await page.locator('#modal[open]').count())) {
    await page.locator('#turnBox [data-cmd="encounter"]').click({ timeout: 5000 }).catch(() => {})
    await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  }
  await page.waitForTimeout(350)
  await take('13-encontro-longo')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'encontro-longo'))
    data.unlabeled.push(await page.evaluate(buildUnlabeledAuditFn(), 'encontro-longo'))
  }
  await page.keyboard.press('Escape')

  await openSeed(context, page, prefix + '07', vp, { figures: 'off', motion: 'off' })
  if (!(await page.locator('#modal[open]').count())) {
    await page.locator('#turnBox [data-cmd="encounter"]').click({ timeout: 5000 }).catch(() => {})
    await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  }
  await page.waitForTimeout(350)
  await take('13b-encontro-opcoes')
  // Test scroll-to-end inside encounter modal + Passar button reachability
  const encScrollCheck = await page.evaluate(() => {
    const m = document.querySelector('#modal[open]')
    if (!m) return null
    m.scrollTop = m.scrollHeight
    const skip = m.querySelector('[data-cmd="storyChoice"][data-v="skip"]')
    const sr = skip?.getBoundingClientRect()
    const mr = m.getBoundingClientRect()
    return {
      title: m.querySelector('h2')?.textContent?.trim(),
      scrollH: m.scrollHeight, clientH: m.clientHeight,
      overflowX: m.scrollWidth - m.clientWidth,
      skipFound: !!skip,
      skipReachable: sr ? sr.bottom <= mr.bottom + 2 && sr.top >= mr.top - 2 : null,
    }
  })
  data.flows.encounterScroll = encScrollCheck
  await page.keyboard.press('Escape')

  // 8. Harm allocation
  await openSeed(context, page, prefix + '05', vp, { figures: 'off', motion: 'off' })
  if (!(await page.locator('#modal[open]').count())) {
    await page.locator('#last [data-cmd="open"][data-v="decision"]').click({ timeout: 5000 }).catch(() => {})
    await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  }
  await page.waitForTimeout(300)
  await take('14-dano-horror')
  if (fullAudit) {
    data.contrasts.push(...await page.evaluate(buildContrastAuditFn(), 'harm-allocation'))
    data.unlabeled.push(await page.evaluate(buildUnlabeledAuditFn(), 'harm-allocation'))
  }
  // Test invalid allocation disables Confirmar
  const firstAllocInput = page.locator('#modal .allocation input:not(:disabled)').first()
  if (await firstAllocInput.count()) {
    await firstAllocInput.fill('9')
    await page.waitForTimeout(100)
    const disabledOnInvalid = await page.locator('#modal [data-cmd="allocate"][data-v=""]').isDisabled()
    const remText = await page.locator('#remaining').textContent()
    data.flows.harmValidation = { disabledOnInvalid, remText }
    await firstAllocInput.fill('1')
    await page.waitForTimeout(100)
  }

  // 9. Turn request pending
  await openSeed(context, page, prefix + '06', vp, { figures: 'off', motion: 'off' })
  await take('15-pedido-vez')
  const declineBtn = page.locator('#turnBox [data-cmd="answerTurnRequest"][data-v="no"]')
  data.flows.turnRequest = { declineVisible: await declineBtn.isVisible().catch(() => false) }

  // 10. Full keyboard & shortcut audit on primary viewports
  if (fullAudit) {
    data.keyboard = await runKeyboardAudit(page, vp, prefix)
  }

  await context.close()
  return data
}

async function main() {
  seedAll()
  const env = { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH }
  console.log('Iniciando servidor isolado:', { HOST: env.HOST, PORT: env.PORT, ARKHAM_DB: env.ARKHAM_DB })
  const server = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
  let serverLog = ''
  server.stdout.on('data', d => { serverLog += d.toString() })
  server.stderr.on('data', d => { serverLog += d.toString() })
  let browser
  const report = {
    meta: {
      auditId: '2026-12-28-2205',
      agent: 'agente-b-notebook',
      startedAt: new Date().toISOString(),
      node: process.version,
      port: PORT,
      host: HOST,
      dbPath: DB_PATH,
      zoomMethod: 'Emulação fiel de zoom de navegador via viewport CSS dividido pelo fator de zoom + deviceScaleFactor equivalente (125%: 1093×614 @ 1.25x; 150%: 911×512 @ 1.5x; 1280@150%: 853×480 @ 1.5x), sem injeção de CSS.',
      contrastMethod: 'WCAG 2.1 relative luminance ratio calculado via getComputedStyle efetivo (composição alfa linear de rgba sobre ancestrais opacos até html; paradas de gradiente CSS verificadas separadamente; imagens de fundo sinalizadas em hasImage).',
      heroes6: HEROES,
      names6: NAMES,
      excludedHeroes: ['nathaniel-cho', 'bob-jenkins'],
      seeds: SEEDS_META,
    },
    viewports: {},
    secondary: null,
  }
  try {
    await waitForServer(BASE_URL)
    console.log('Servidor OK em', BASE_URL, 'PID:', server.pid)
    report.meta.serverPid = server.pid
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    })
    report.meta.browserVersion = browser.version()
    console.log('Chrome version:', report.meta.browserVersion)

    const prefixes = ['AB100000', 'AB200000', 'AB300000', 'AB400000']
    for (let i = 0; i < VIEWPORTS.length; i++) {
      const vp = VIEWPORTS[i]
      report.viewports[vp.id] = await auditViewport(browser, vp, prefixes[i], vp.id === '1366x768_100' || vp.id === '1280x720_100')
    }

    // Secondary breakpoint check: 1280x720 @ 150% (853x480 @ 1.5x)
    const ctx2 = await browser.newContext({
      viewport: { width: SECONDARY_VP.width, height: SECONDARY_VP.height },
      deviceScaleFactor: SECONDARY_VP.scale,
    })
    const p2 = await ctx2.newPage()
    const errs2 = { console: [], page: [], http: [] }
    p2.on('console', m => { if (m.type() === 'error') errs2.console.push(m.text()) })
    p2.on('pageerror', e => errs2.page.push(e.message))
    await openSeed(ctx2, p2, 'AB50000001', SECONDARY_VP, { figures: 'off', motion: 'off' })
    await p2.waitForTimeout(300)
    await p2.screenshot({ path: resolve(SHOT_DIR, `${SECONDARY_VP.id}-mesa-6p.png`) })
    const layout2 = await p2.evaluate(buildLayoutAuditFn(), `${SECONDARY_VP.id}-mesa-6p`)
    await p2.locator('#actionBar [data-cmd="open"][data-v="actions"]').click()
    await p2.locator('#modal[open]').waitFor({ state: 'visible' })
    await p2.waitForTimeout(250)
    await p2.screenshot({ path: resolve(SHOT_DIR, `${SECONDARY_VP.id}-acoes-modal.png`) })
    const layout2Modal = await p2.evaluate(buildLayoutAuditFn(), `${SECONDARY_VP.id}-acoes-modal`)
    report.secondary = { vp: SECONDARY_VP, layouts: [layout2, layout2Modal], errors: errs2 }
    await ctx2.close()
  } finally {
    await browser?.close()
    if (server.exitCode === null) {
      server.kill()
      await new Promise(r => {
        const t = setTimeout(r, 1500)
        server.once('exit', () => { clearTimeout(t); r() })
      })
    }
    report.meta.finishedAt = new Date().toISOString()
    report.meta.serverLog = serverLog.trim()
    writeFileSync(resolve(REPORT_DIR, 'raw_audit.json'), JSON.stringify(report, null, 2), 'utf8')
    console.log('Auditoria gravada em report/raw_audit.json; servidor encerrado (exitCode:', server.exitCode, ')')
  }
}

main().catch(err => { console.error(err); process.exit(1) })
