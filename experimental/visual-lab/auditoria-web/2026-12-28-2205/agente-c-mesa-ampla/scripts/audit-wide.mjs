import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, rmSync, existsSync, writeFileSync } from 'node:fs'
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
const DISALLOWED = new Set(['nathaniel-cho', 'bob-jenkins'])
for (const p of PLAYERS) {
  if (DISALLOWED.has(p.hero)) throw new Error('Heroi proibido: ' + p.hero)
  if (!catalog.people[p.hero]) throw new Error('Heroi invalido: ' + p.hero)
}

const VIEWPORTS = [
  { label: '1920x1080', width: 1920, height: 1080 },
  { label: '2560x1080', width: 2560, height: 1080 },
]

const digest = s => createHash('sha256').update(s).digest('hex')
const wait = ms => new Promise(r => setTimeout(r, ms))

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {}
    await wait(250)
  }
  throw new Error('Servidor nao respondeu HTTP OK em ' + url)
}

function readRoomFromDb(code) {
  const db = new DatabaseSync(DB_PATH, { readOnly: true })
  try {
    const row = db.prepare('SELECT data FROM rooms WHERE code=?').get(code)
    return row ? JSON.parse(row.data).game : null
  } finally {
    db.close()
  }
}

function pullKeyByFilter(g, deck, pred) {
  const pile = g.piles[deck]
  if (!pile) return null
  const idx = pile.findIndex((k, pos) => pred(k, pos))
  if (idx >= 0) return pile.splice(idx, 1)[0]
  return null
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
    if (c.zone === 'Mapa' && c.engaged != null) {
      c.engaged = null
      c.exhausted = true
    }
  }
  while (g.question) {
    const q = g.question
    g = apply(g, q.seat, { a: 'answer', nonce: q.nonce, ...(q.type === 'harm' ? { rows: [] } : { value: q.options[0][0] }) })
  }
  if (prepare) g = prepare(g) || g
  return g
}

function seed6ClientRoom(s, code, prepare) {
  const game = makeBaseGame(code, prepare)
  // Keep tokens in memory ONLY — never write to reports or logs
  const entries = PLAYERS.map((p, seat) => {
    const token = randomBytes(32).toString('hex')
    return { code, token, name: p.name, seat, digest: digest(token) }
  })
  s.save({ game, keys: entries.map(e => e.digest) }, game)
  return entries.map(({ code, token, name, seat }) => ({ code, token, name, seat }))
}

function createSeeds() {
  for (const suf of ['', '-wal', '-shm']) rmSync(DB_PATH + suf, { force: true })
  const s = store(DB_PATH)
  const seeds = {}
  const seedDocs = {}

  try {
    // Seed 1: Mesa base 6p em approach_of_azathoth (turno 0 Clara, fase 0)
    seeds.BASE = seed6ClientRoom(s, 'AC00000001', g => {
      g.track.Pistas = 2
      g.track.Perdição = 2
      g.players[0].stats.Dinheiro = 5
      g.players[0].stats.Pistas = 2
      return g
    })
    seedDocs.BASE = {
      code: 'AC00000001',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Mesa inicial rodada 1 fase 0 com 6 investigadores validos, Clara na vez, 2 pistas e 2 perdicoes no cenario.',
      heroes: PLAYERS,
    }

    // Seed 2: Encontro longo com escolha Confirmar/Recusar (distrito_comercial-7-17602e em Ilha Nao Visitada)
    seeds.ENC_LONG = seed6ClientRoom(s, 'AC00000002', g => {
      g.phase = 2
      g.turn = 0
      g.players[0].spot = 'Ilha Não Visitada'
      g.players[0].encounter = false
      g.players[0].stats.Dinheiro = 6
      const key = pullExactKey(g, 'distrito_comercial-7-17602e')
      g.table.push({ id: 'enc-long-1', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Ilha Não Visitada' })
      // Add a discarded event so #unstable is populated and visible too
      g.discards.eventos.push(g.piles.eventos.shift())
      return g
    })
    seedDocs.ENC_LONG = {
      code: 'AC00000002',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Fase 2 (Encontro), Clara em Ilha Nao Visitada com distrito_comercial-7-17602e (op:pay com titulo longo e botoes Confirmar/Recusar) + 1 evento descartado.',
    }

    // Seed 3: Cura com aliado (heal question + aliados danificados)
    seeds.HEAL_ALLY = seed6ClientRoom(s, 'AC00000003', g => {
      g.players[0].stats.Vida = 2
      g.players[0].stats.Sanidade = 3
      const graceKey = pullExactKey(g, 'aliados-0-b0615c') // Grace Bechman
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8') // Alice Luxley
      g.table.push({ id: 'ally-grace', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 1 })
      g.table.push({ id: 'ally-alice', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 0 })
      const nonce = 'heal-nonce-01'
      const graceName = view(g, 0).table.find(c => c.id === 'ally-grace')?.name || 'Grace Bechman'
      const aliceName = view(g, 0).table.find(c => c.id === 'ally-alice')?.name || 'Alice Luxley'
      g.steps = [{ type: 'heal', i: 0, amount: 2, mind: false, answer: undefined }]
      g.question = {
        type: 'pick',
        seat: 0,
        personal: true,
        nonce,
        title: 'Recuperar 2 de vida',
        options: [
          ['', catalog.people['agnes-baker'].name],
          ['ally-grace', `${graceName} · 1 dano`],
          ['ally-alice', `${aliceName} · 1 dano`],
        ],
      }
      return g
    })
    seedDocs.HEAL_ALLY = {
      code: 'AC00000003',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Decisao pendente de cura (2 vida) com aliados Grace Bechman (1 dano, 1 horror) e Alice Luxley (1 dano) e Agnes Baker (2 vida).',
    }

    // Seed 4: Distribuicao de dano e horror com aliados absorventes + reconexao
    seeds.HARM = seed6ClientRoom(s, 'AC00000004', g => {
      g.players[0].stats.Vida = 5
      g.players[0].stats.Sanidade = 6
      const aliceKey = pullExactKey(g, 'aliados-9-9053b8') // Alice Luxley
      const tetsuoKey = pullExactKey(g, 'aliados-11-a85f0d') // Tetsuo Mori
      const graceKey = pullExactKey(g, 'aliados-0-b0615c') // Grace Bechman
      g.table.push({ id: 'harm-alice', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.table.push({ id: 'harm-tetsuo', key: tetsuoKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.table.push({ id: 'harm-grace', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
      g.discards.eventos.push(g.piles.eventos.shift())
      g.steps = [{ type: 'harm', i: 0, damage: 2, horror: 1, source: 'Encontro em Arkham' }]
      g.question = {
        type: 'harm',
        seat: 0,
        nonce: 'harm-nonce-01',
        title: 'Encontro em Arkham',
        damage: 2,
        horror: 1,
        attack: false,
      }
      return g
    })
    seedDocs.HARM = {
      code: 'AC00000004',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Decisao pendente harm (2 dano / 1 horror) com Alice Luxley, Tetsuo Mori e Grace Bechman na mao de Clara, usada para testar distribuicao + reconexao + efeito unico.',
    }

    // Seed 5: Decisao compartilhada (nao pessoal) + mesa 2560x1080
    seeds.SHARED = seed6ClientRoom(s, 'AC00000005', g => {
      g.steps = [{ type: 'veilScar', spaces: ['Estação Ferroviária', 'Praça da Independência'] }]
      g.question = {
        type: 'pick',
        seat: 0,
        personal: false,
        nonce: 'shared-nonce-01',
        title: 'Cicatriz no Véu · escolha o espaço em empate',
        options: [
          ['Estação Ferroviária', 'Estação Ferroviária'],
          ['Praça da Independência', 'Praça da Independência'],
        ],
      }
      return g
    })
    seedDocs.SHARED = {
      code: 'AC00000005',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Decisao compartilhada da mesa (lider Clara, personal:false) com 2 opcoes de espaco, comparando lider vs 5 demais clientes.',
    }

    // Seed 6: Sync turno / descarte de eventos / espaco instavel
    seeds.TURN_EVENTS = seed6ClientRoom(s, 'AC00000006', g => {
      g.phase = 0
      g.turn = 0
      g.players[0].stats.Dinheiro = 5
      g.players[0].stats.Pistas = 2
      g.players[0].used = []
      g.track.Pistas = 2
      g.track.Perdição = 2
      // Put a couple items in Clara's hand to check card scale & hand layout
      const it1 = g.piles.itens.shift()
      const sp1 = g.piles.feiticos.shift()
      const al1 = pullExactKey(g, 'aliados-9-9053b8')
      if (it1) g.table.push({ id: 'hand-it1', key: it1, zone: 'Mão', owner: 0, side: 'front' })
      if (sp1) g.table.push({ id: 'hand-sp1', key: sp1, zone: 'Mão', owner: 0, side: 'front' })
      if (al1) g.table.push({ id: 'hand-al1', key: al1, zone: 'Mão', owner: 0, side: 'front' })
      return g
    })
    seedDocs.TURN_EVENTS = {
      code: 'AC00000006',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Mesa rodada 1 fase 0 com cartas na mao de Clara (item, feitico, Alice Luxley) para testar descarte de eventos, #unstable, passagem de turno, pedir/recusar vez e carta ampliada.',
    }

    // Seed 7: Encontro shop longo (centro-2-b8cd3a em Praca da Independencia) para checar rolagem e layout largo
    seeds.ENC_SHOP = seed6ClientRoom(s, 'AC00000007', g => {
      g.phase = 2
      g.turn = 0
      g.players[0].spot = 'Praça da Independência'
      g.players[0].encounter = false
      g.players[0].stats.Dinheiro = 8
      const key = pullExactKey(g, 'centro-2-b8cd3a')
      g.table.push({ id: 'enc-shop-1', key, zone: 'Mão', owner: 0, side: 'front', encounter: 'Praça da Independência' })
      return g
    })
    seedDocs.ENC_SHOP = {
      code: 'AC00000007',
      scenario: 'approach_of_azathoth',
      mode: '6 clientes independentes',
      description: 'Fase 2 (Encontro) em Praca da Independencia com centro-2-b8cd3a (op:shop com vitrine e imagens hidratadas).',
    }
  } finally {
    s.close()
  }

  if (!existsSync(DB_PATH)) throw new Error('audit.sqlite nao foi criado!')
  return { seeds, seedDocs }
}

function attachCollectors(page, bucket) {
  page.on('console', msg => {
    if (msg.type() === 'error') bucket.console.push(msg.text())
  })
  page.on('pageerror', err => bucket.page.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      bucket.http.push(`${res.status()} ${new URL(res.url()).pathname}`)
    }
  })
}

async function openClient(browser, viewport, entry, errors, { figures = 'eco', quality = 'high', motion = 'on', scheduler = 'raf30' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  attachCollectors(page, errors)
  await page.addInitScript(({ entry, figures, quality, motion, scheduler }) => {
    localStorage.setItem('player', entry.name)
    localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
    localStorage.setItem('figures', figures)
    localStorage.setItem('quality', quality)
    localStorage.setItem('motion', motion)
    localStorage.setItem('animationScheduler', scheduler)
  }, { entry, figures, quality, motion, scheduler })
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

async function collectEnvInfo(page) {
  return page.evaluate(() => {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    let vendor = 'n/a', renderer = 'n/a'
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)
      renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    }
    return {
      userAgent: navigator.userAgent,
      dpr: window.devicePixelRatio,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      figures: localStorage.getItem('figures'),
      quality: localStorage.getItem('quality'),
      motion: localStorage.getItem('motion'),
      animationScheduler: localStorage.getItem('animationScheduler'),
      webglVendor: vendor,
      webglRenderer: renderer,
      renderStats: window.__arkhamTest?.renderStats?.() || null,
    }
  })
}

async function measureLayout(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight
    const rectOf = sel => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return {
        x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
        right: Math.round(r.right), bottom: Math.round(r.bottom),
        scrollW: el.scrollWidth, clientW: el.clientWidth,
        scrollH: el.scrollHeight, clientH: el.clientHeight,
        overflowX: el.scrollWidth - el.clientWidth,
        overflowY: el.scrollHeight - el.clientHeight,
        hidden: el.hidden || cs.display === 'none' || cs.visibility === 'hidden',
        position: cs.position,
      }
    }
    const overlapArea = (a, b) => {
      if (!a || !b || a.hidden || b.hidden) return 0
      const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x))
      const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
      return Math.round(ox * oy)
    }
    const top = rectOf('#top')
    const world = rectOf('#world')
    const canvas = rectOf('#world canvas')
    const dock = rectOf('#dock')
    const side = rectOf('#side')
    const journal = rectOf('#journal')
    const turnBox = rectOf('#turnBox')
    const tray = rectOf('#tray')
    const unstable = rectOf('#unstable')
    const actionBar = rectOf('#actionBar')
    const last = rectOf('#last')

    const playersBox = document.querySelector('#top .players')
    const pRect = playersBox?.getBoundingClientRect()
    const avatars = [...document.querySelectorAll('#top .avatar')].map(el => {
      const r = el.getBoundingClientRect()
      return {
        text: el.textContent.trim(),
        x: Math.round(r.x), w: Math.round(r.width), right: Math.round(r.right),
        clippedByPlayers: pRect ? r.right > pRect.right + 1 || r.left < pRect.left - 1 : false,
        clippedByViewport: r.right > vw + 1 || r.left < -1,
      }
    })

    const topButtons = [...document.querySelectorAll('#top > button, #top .scenario button')].map(el => {
      const r = el.getBoundingClientRect()
      return {
        text: el.textContent.trim().slice(0, 28),
        cmd: el.dataset.cmd,
        v: el.dataset.v,
        x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width),
        clippedViewport: r.right > vw + 1 || r.left < -1,
        clippedTop: top ? r.right > top.right + 1 : false,
      }
    })

    const stripCards = [...document.querySelectorAll('#tray .strip button')].map(el => {
      const r = el.getBoundingClientRect()
      return { text: el.textContent.trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), right: Math.round(r.right) }
    })

    const trayTabs = [...document.querySelectorAll('#tray .tabs button')].map(el => {
      const r = el.getBoundingClientRect()
      return { text: el.textContent.trim(), x: Math.round(r.x), right: Math.round(r.right), clipped: tray ? r.right > tray.right + 1 : false }
    })

    const actionChips = [...document.querySelectorAll('#actionBar .actionChip')].map(el => {
      const r = el.getBoundingClientRect()
      return { text: el.textContent.trim().slice(0, 24), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) }
    })

    // Check p0 projection vs #unstable
    let p0 = null, p0HitTag = null, p0CoveredByUnstable = false
    if (window.__arkhamTest?.piece) {
      p0 = window.__arkhamTest.piece('p0')
      if (p0) {
        const hit = document.elementFromPoint(p0.x, p0.y)
        p0HitTag = hit ? `${hit.tagName}${hit.id ? '#' + hit.id : ''}${hit.closest('#unstable') ? ' (inside #unstable)' : ''}` : null
        p0CoveredByUnstable = !!hit?.closest('#unstable')
      }
    }

    // Empty-zone & proportion metrics
    const viewportArea = vw * vh
    const canvasArea = canvas ? canvas.w * canvas.h : 0
    const worldArea = world ? world.w * world.h : 0
    const sideArea = side ? side.w * side.h : 0
    const journalArea = journal ? journal.w * journal.h : 0
    const trayArea = tray ? tray.w * tray.h : 0
    const stripEl = document.querySelector('#tray .strip')
    const stripUsedW = stripCards.reduce((acc, c) => Math.max(acc, c.right), 0) - (stripEl?.getBoundingClientRect().left || 0)
    const trayEmptyRatio = stripEl && stripEl.clientWidth > 0 ? +(Math.max(0, 1 - Math.max(0, stripUsedW) / stripEl.clientWidth)).toFixed(3) : null

    // Doc overflow
    const docOverflowX = document.documentElement.scrollWidth - vw
    const docOverflowY = document.documentElement.scrollHeight - vh

    // Clickability check on key controls
    const clickChecks = {}
    for (const [k, sel] of [
      ['brand', '#top .brand'],
      ['tools', '[data-cmd="menu"][data-v="tools"]'],
      ['view', '[data-cmd="menu"][data-v="view"]'],
      ['admin', '[data-cmd="open"][data-v="admin"]'],
      ['findCard', '[data-cmd="open"][data-v="findCard"]'],
      ['unstable', '#unstable button'],
      ['next', '#turnBox [data-cmd="next"]'],
      ['resources', '#tray [data-cmd="open"][data-v="resources"]'],
    ]) {
      const el = document.querySelector(sel)
      if (!el) { clickChecks[k] = { present: false }; continue }
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const inVp = cx >= 0 && cx <= vw && cy >= 0 && cy <= vh && r.width > 0 && r.height > 0
      const hit = inVp ? document.elementFromPoint(cx, cy) : null
      clickChecks[k] = {
        present: true,
        inVp,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        hitOk: !!(hit && (hit === el || el.contains(hit))),
        hitBy: hit ? `${hit.tagName}${hit.id ? '#' + hit.id : hit.className ? '.' + String(hit.className).split(' ')[0] : ''}` : null,
      }
    }

    return {
      vw, vh, docOverflowX, docOverflowY,
      rects: { top, world, canvas, dock, side, journal, turnBox, tray, unstable, actionBar, last },
      ratios: {
        canvasToViewport: +(canvasArea / viewportArea).toFixed(3),
        worldToViewport: +(worldArea / viewportArea).toFixed(3),
        sideToViewport: +(sideArea / viewportArea).toFixed(3),
        journalToViewport: +(journalArea / viewportArea).toFixed(3),
        trayToViewport: +(trayArea / viewportArea).toFixed(3),
        trayEmptyRatio,
      },
      overlaps: {
        unstableVsActionBar: overlapArea(unstable, actionBar),
        unstableVsTop: overlapArea(unstable, top),
        actionBarVsTray: overlapArea(actionBar, tray),
        unstableVsDock: overlapArea(unstable, dock),
        lastVsActionBar: overlapArea(last, actionBar),
        lastVsTray: overlapArea(last, tray),
        cameraVsUnstable: overlapArea(rectOf('#world .camera'), unstable),
      },
      avatars,
      topPlayersOverflow: playersBox ? playersBox.scrollWidth - playersBox.clientWidth : 0,
      topButtons,
      trayTabs,
      stripCardsCount: stripCards.length,
      stripCardSample: stripCards.slice(0, 3),
      actionChipsCount: actionChips.length,
      p0, p0HitTag, p0CoveredByUnstable,
      clickChecks,
    }
  })
}

async function measureModal(page) {
  return page.evaluate(() => {
    const m = document.querySelector('#modal')
    if (!m || !m.open) return { open: false }
    const r = m.getBoundingClientRect()
    const vw = window.innerWidth, vh = window.innerHeight
    const imgs = [...m.querySelectorAll('img')].map(img => {
      const ir = img.getBoundingClientRect()
      return { alt: img.alt?.slice(0, 30), w: Math.round(ir.width), h: Math.round(ir.height), natW: img.naturalWidth, natH: img.naturalHeight, complete: img.complete }
    })
    const btns = [...m.querySelectorAll('button')].map(b => {
      const br = b.getBoundingClientRect()
      return { text: b.textContent.trim().slice(0, 30), cmd: b.dataset.cmd, w: Math.round(br.width), h: Math.round(br.height), x: Math.round(br.x), y: Math.round(br.y), bottom: Math.round(br.bottom), right: Math.round(br.right), inVp: br.top >= 0 && br.bottom <= vh && br.left >= 0 && br.right <= vw, disabled: b.disabled }
    })
    return {
      open: true,
      title: m.querySelector('h2')?.textContent?.trim() || '',
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) },
      scrollH: m.scrollHeight, clientH: m.clientHeight,
      scrollW: m.scrollWidth, clientW: m.clientWidth,
      canScrollY: m.scrollHeight > m.clientHeight + 2,
      imgs,
      btnCount: btns.length,
      clippedBtns: btns.filter(b => b.right > r.right + 2 || b.w === 0),
      btnsSample: btns.slice(0, 10),
      outOfModalVpBtns: btns.filter(b => !b.inVp).map(b => ({ text: b.text, y: b.y, bottom: b.bottom })),
    }
  })
}

async function main() {
  console.log('=== AGENTE C · MESA AMPLA (1920x1080 & 2560x1080 · 6 clientes independentes) ===')
  console.log(`ENV check: HOST=${HOST}, PORT=${PORT}, ARKHAM_DB=${DB_PATH}`)
  const { seeds, seedDocs } = createSeeds()
  console.log('SQLite criado:', DB_PATH, existsSync(DB_PATH))

  const server = spawn(process.execPath, ['server/main.js'], {
    cwd: ROOT,
    env: { ...process.env, HOST, PORT: String(PORT), ARKHAM_DB: DB_PATH },
    stdio: 'pipe',
  })
  const serverPid = server.pid
  let serverLog = ''
  server.stdout.on('data', d => { serverLog += d.toString() })
  server.stderr.on('data', d => { serverLog += d.toString() })

  const results = {
    meta: {
      startedAt: new Date().toISOString(),
      host: HOST,
      port: PORT,
      dbPath: DB_PATH,
      serverPid,
      viewports: VIEWPORTS,
      heroes: PLAYERS,
      sessionType: '6 clientes independentes (6 BrowserContexts separados conectados à mesma sala)',
    },
    seeds: seedDocs,
    env: null,
    errors: { console: [], page: [], http: [] },
    lobby: {},
    viewports: {},
    sync: {},
    serverLog: '',
  }

  let browser
  try {
    await waitForHttp(`${BASE_URL}/`)
    console.log('Servidor HTTP OK em', BASE_URL, 'PID:', serverPid)

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    })
    results.meta.browserVersion = browser.version()
    console.log('Chrome version:', results.meta.browserVersion)

    // =========================================================================
    // PART 1: LOBBY COM 6 CLIENTES INDEPENDENTES (1920x1080 e 2560x1080)
    // =========================================================================
    for (const vp of VIEWPORTS) {
      console.log(`\n--- Lobby 6 clientes independentes @ ${vp.label} ---`)
      const ctxs = []
      try {
        for (let i = 0; i < 6; i++) {
          const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 })
          const page = await ctx.newPage()
          attachCollectors(page, results.errors)
          await page.goto(`${BASE_URL}/`)
          ctxs.push({ ctx, page, ...PLAYERS[i] })
        }
        // Host creates room
        const host = ctxs[0].page
        await host.locator('[data-cmd="open"][data-v="create"]').click()
        await host.fill('#name', PLAYERS[0].name)
        await host.selectOption('#scenario', 'approach_of_azathoth')
        await host.locator('#connect button.primary').click()
        await host.locator('main.lobby').waitFor({ state: 'visible', timeout: 15000 })
        const roomCode = (await host.locator('main.lobby header').innerText()).match(/[A-F0-9]{10}/)?.[0]
        if (!roomCode) throw new Error('Codigo de sala nao encontrado no lobby')
        console.log(`Lobby criado (${vp.label}): ${roomCode}`)

        // Peers 1..5 join via real UI
        for (let i = 1; i < 6; i++) {
          const p = ctxs[i].page
          await p.locator('[data-cmd="open"][data-v="join"]').click()
          await p.fill('#name', PLAYERS[i].name)
          await p.fill('#code', roomCode)
          await p.locator('#connect button.primary').click()
          await p.locator('main.lobby').waitFor({ state: 'visible', timeout: 15000 })
        }

        // Wait until host sees 6 players in lobby
        await host.waitForFunction(() => document.querySelectorAll('main.lobby .avatar').length === 6, null, { timeout: 10000 })

        // Each client selects their assigned valid hero via real UI
        for (let i = 0; i < 6; i++) {
          const p = ctxs[i].page
          const btn = p.locator(`.heroes button[data-cmd="choose"][data-v="${PLAYERS[i].hero}"]`)
          if (await btn.count()) await btn.click()
          await wait(120)
        }
        await wait(400)

        const lobbyMetrics = await host.evaluate(() => {
          const vw = window.innerWidth, vh = window.innerHeight
          const main = document.querySelector('main.lobby')
          const startBtn = document.querySelector('[data-cmd="start"]')
          const sr = startBtn?.getBoundingClientRect()
          const avatars = [...document.querySelectorAll('main.lobby .avatar')].map(el => ({ text: el.textContent.trim(), right: Math.round(el.getBoundingClientRect().right), clipped: el.getBoundingClientRect().right > vw + 1 }))
          const party = document.querySelector('.party')?.getBoundingClientRect()
          const heroes = [...document.querySelectorAll('.heroes button')].map(el => el.getBoundingClientRect())
          return {
            vw, vh,
            docOverflowX: document.documentElement.scrollWidth - vw,
            docOverflowY: document.documentElement.scrollHeight - vh,
            mainScrollH: main?.scrollHeight || 0,
            avatarCount: avatars.length,
            avatarsClipped: avatars.filter(a => a.clipped).length,
            startBtnText: startBtn?.textContent?.trim(),
            startBtnRect: sr ? { x: Math.round(sr.x), y: Math.round(sr.y), w: Math.round(sr.width), h: Math.round(sr.height), inVp: sr.bottom <= vh && sr.right <= vw } : null,
            partyW: party ? Math.round(party.width) : 0,
            heroesCount: heroes.length,
            sideEmptySpace: party ? Math.round(vw - party.width) : 0,
          }
        })
        await host.screenshot({ path: resolve(SHOT_DIR, `lobby-${vp.label}-host.png`) })
        if (vp.label === '1920x1080') await ctxs[1].page.screenshot({ path: resolve(SHOT_DIR, `lobby-${vp.label}-peer.png`) })

        // Host starts game via UI
        await host.locator('[data-cmd="start"]').click()
        await host.locator('#world canvas').waitFor({ state: 'visible', timeout: 20000 })
        let allEntered = true
        for (let i = 1; i < 6; i++) {
          const ok = await ctxs[i].page.locator('#world canvas').waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false)
          if (!ok) allEntered = false
        }
        lobbyMetrics.all6EnteredGame = allEntered
        lobbyMetrics.roomCode = roomCode
        results.lobby[vp.label] = lobbyMetrics
        console.log(`Lobby ${vp.label} metrics:`, JSON.stringify(lobbyMetrics))
      } finally {
        for (const c of ctxs) await c.ctx.close()
      }
    }

    // =========================================================================
    // PART 2: PERCURSO COMPLETO E MÉTRICAS EM 1920x1080 E 2560x1080 (6 CLIENTES)
    // =========================================================================
    for (const vp of VIEWPORTS) {
      console.log(`\n=== Percurso completo @ ${vp.label} (6 clientes independentes) ===`)
      const vpRes = { layout: {}, panels: {}, checks: {} }
      const clients = []
      try {
        for (let i = 0; i < 6; i++) {
          clients.push(await openClient(browser, vp, seeds.TURN_EVENTS[i], results.errors))
        }
        const host = clients[0].page
        const peer = clients[1].page
        const figsOk = await waitFigures(host, 6)
        vpRes.checks.all6FiguresLoaded = figsOk
        await wait(600)

        if (!results.env) results.env = await collectEnvInfo(host)
        vpRes.env = await collectEnvInfo(host)

        // 2.1 Mesa 6p base
        vpRes.layout.mesa = await measureLayout(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `mesa-${vp.label}-host.png`) })
        if (vp.label === '1920x1080') await peer.screenshot({ path: resolve(SHOT_DIR, `mesa-${vp.label}-peer.png`) })

        // 2.2 Tabs: Minha mão, Mesa, Vitrine
        for (const tab of ['Minha mão', 'Mesa', 'Vitrine']) {
          await host.locator(`#tray [data-cmd="tab"][data-v="${tab}"]`).click()
          await wait(200)
          const info = await host.evaluate(() => {
            const strip = document.querySelector('#tray .strip')
            const imgs = [...document.querySelectorAll('#tray .strip img')].map(img => ({ w: Math.round(img.getBoundingClientRect().width), h: Math.round(img.getBoundingClientRect().height), natW: img.naturalWidth }))
            return { cards: document.querySelectorAll('#tray .strip button').length, overflowX: strip ? strip.scrollWidth - strip.clientWidth : 0, imgs: imgs.slice(0, 4) }
          })
          vpRes.panels[`tab_${tab}`] = info
        }
        await host.locator('#tray [data-cmd="tab"][data-v="Minha mão"]').click()
        await wait(200)
        await host.screenshot({ path: resolve(SHOT_DIR, `mao-${vp.label}.png`) })

        // 2.3 Carta ampliada (abrir carta da mao -> Ampliar)
        const handCardBtn = host.locator('#tray .strip button[data-cmd="card"]').first()
        if (await handCardBtn.count()) {
          await handCardBtn.click()
          await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 10000 })
          await wait(500)
          vpRes.panels.cardModal = await measureModal(host)
          const zoomBtn = host.locator('#modal [data-cmd="zoom"]')
          if (await zoomBtn.count()) {
            await zoomBtn.click()
            await wait(500)
            vpRes.panels.cardZoom = await measureModal(host)
            await host.screenshot({ path: resolve(SHOT_DIR, `carta-ampliada-${vp.label}.png`) })
            // Test Voltar if available, else close
            const backBtn = host.locator('#modal [data-cmd="card"], #modal [data-cmd="unzoom"]')
            vpRes.checks.cardZoomHasBack = (await backBtn.count()) > 0
          }
          await host.locator('#modal [data-cmd="close"]').click()
          await wait(200)
        }

        // 2.4 Menu de acoes (barra flutuante + popover ? + modal Escolher acao)
        const helpBtn = host.locator('#actionBar button.chipInfo[data-cmd="expandAction"][data-v="Defender"], #actionBar button.chipInfo[data-cmd="expandAction"]').first()
        const helpCount = await helpBtn.count()
        if (helpCount) {
          await helpBtn.click()
          await wait(250)
          const pop = await host.evaluate(() => {
            const p = document.querySelector('#actionBar .actionPopover')
            const bar = document.querySelector('#actionBar')
            if (!p || !bar) return { present: false }
            const pr = p.getBoundingClientRect(), br = bar.getBoundingClientRect()
            const cs = getComputedStyle(bar)
            const hit = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2)
            return {
              present: true,
              popoverRect: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height), bottom: Math.round(pr.bottom) },
              barRect: { x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height), bottom: Math.round(br.bottom) },
              barOverflowY: cs.overflowY,
              clipped: pr.bottom > br.bottom + 2 || pr.top < 0,
              hitInsidePopover: !!(hit && (hit === p || p.contains(hit))),
            }
          })
          vpRes.panels.actionPopover = pop
          await host.screenshot({ path: resolve(SHOT_DIR, `acao-popover-${vp.label}.png`) })
          // Test Esc closes popover
          await host.keyboard.press('Escape')
          await wait(200)
          vpRes.checks.escClosesActionPopover = (await host.locator('#actionBar .actionPopover').count()) === 0
          if (!vpRes.checks.escClosesActionPopover) {
            await host.locator('#actionBar .popHead button[data-cmd="expandAction"]').click().catch(() => helpBtn.click())
            await wait(150)
          }
        }
        // Floating chip Mover (check toast/hint without crashing if no modal)
        await host.locator('#actionBar [data-cmd="quickAction"][data-v="Mover"]').click()
        await wait(300)
        vpRes.panels.actionMoverClick = {
          openedModal: (await host.locator('#modal[open]').count()) > 0,
          noticeText: await host.locator('#notice').innerText().catch(() => ''),
          hintText: await host.locator('#world .hint').innerText().catch(() => ''),
        }
        if (vpRes.panels.actionMoverClick.openedModal) await host.locator('#modal [data-cmd="close"]').click()
        await wait(150)

        // Open full Actions modal via .actionCount button
        await host.locator('#actionBar .actionCount[data-cmd="open"][data-v="actions"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(300)
        vpRes.panels.actionMoverModal = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `acao-modal-${vp.label}.png`) })
        // Also test picking Defender -> Voltar/cancelPlan inside modal if offered
        const cancelPlan = host.locator('#modal [data-cmd="cancelPlan"]')
        if (await cancelPlan.count()) {
          await cancelPlan.click()
          vpRes.checks.actionCancelPlanWorked = !(await host.locator('#modal[open]').count())
        } else {
          await host.locator('#modal [data-cmd="close"]').click()
        }
        await wait(200)

        // 2.5 Gavetas Vista e Ferramentas + focus restoration
        await host.locator('[data-cmd="menu"][data-v="view"]').focus()
        await host.locator('[data-cmd="menu"][data-v="view"]').click()
        await wait(200)
        vpRes.panels.drawerView = await host.evaluate(() => {
          const d = document.querySelector('#menu-view')
          const u = document.querySelector('#unstable')
          const dr = d?.getBoundingClientRect(), ur = u?.getBoundingClientRect()
          const ox = dr && ur ? Math.max(0, Math.min(dr.right, ur.right) - Math.max(dr.left, ur.left)) : 0
          const oy = dr && ur ? Math.max(0, Math.min(dr.bottom, ur.bottom) - Math.max(dr.top, ur.top)) : 0
          return { open: d && !d.hidden, rect: dr ? { x: Math.round(dr.x), y: Math.round(dr.y), w: Math.round(dr.width), h: Math.round(dr.height) } : null, overlapsUnstablePx2: Math.round(ox * oy) }
        })
        await host.screenshot({ path: resolve(SHOT_DIR, `gaveta-vista-${vp.label}.png`) })
        await host.keyboard.press('Escape')
        await wait(150)
        vpRes.checks.focusRestoredAfterViewDrawer = await host.evaluate(() => document.activeElement?.dataset?.cmd === 'menu' && document.activeElement?.dataset?.v === 'view')

        // 2.6 Dados (via Ferramentas)
        await host.locator('[data-cmd="menu"][data-v="tools"]').click()
        await host.locator('#menu-tools [data-cmd="open"][data-v="dice"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await host.locator('#modal [data-cmd="roll"]').click()
        await wait(500)
        vpRes.panels.dice = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `dados-${vp.label}.png`) })
        const endRoll = host.locator('#modal [data-cmd="endRoll"]')
        if (await endRoll.count()) await endRoll.click()
        if (await host.locator('#modal[open]').count()) await host.locator('#modal [data-cmd="close"]').click()
        await wait(200)

        // 2.7 Configuracoes e Atalhos (via Sala) + scroll & focus restoration
        const adminBtn = host.locator('[data-cmd="open"][data-v="admin"]')
        await adminBtn.focus()
        await adminBtn.click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await host.locator('#modal [data-cmd="open"][data-v="config"]').click()
        await wait(300)
        vpRes.panels.config = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `config-${vp.label}.png`) })
        await host.locator('#modal [data-cmd="open"][data-v="shortcuts"]').click()
        await wait(250)
        vpRes.panels.shortcuts = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `atalhos-${vp.label}.png`) })
        await host.keyboard.press('Escape')
        await wait(200)
        vpRes.checks.focusRestoredAfterModal = await host.evaluate(() => document.activeElement?.dataset?.v === 'admin')

        // 2.8 Scroll ate o fim no Compendio
        await host.keyboard.press('c')
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(400)
        vpRes.panels.libraryScroll = await host.evaluate(() => {
          const m = document.querySelector('#modal')
          const before = m.scrollTop
          m.scrollTop = m.scrollHeight
          return { scrollH: m.scrollHeight, clientH: m.clientHeight, before, after: m.scrollTop, reachedEnd: Math.abs(m.scrollHeight - m.clientHeight - m.scrollTop) < 3 }
        })
        await host.keyboard.press('Escape')
        await wait(200)

        // 2.9 Descarte de eventos + #unstable + passagem de turno (ONLY in TURN_EVENTS!)
        if (vp.label === '1920x1080') {
          // Discard an event via UI: Ferramentas -> Baralhos -> Eventos -> Revelar -> Descartar
          await host.locator('[data-cmd="menu"][data-v="tools"]').click()
          await host.locator('#menu-tools [data-cmd="open"][data-v="decks"]').click()
          await host.locator('#deck').selectOption('eventos')
          await wait(250)
          await host.locator('#modal [data-cmd="draw"][data-v="top"]').click()
          await wait(400)
          const revealedCardBtn = host.locator('#modal button[data-cmd="card"]').first()
          if (await revealedCardBtn.count()) {
            await revealedCardBtn.click()
            await wait(300)
            const discardBtn = host.locator('#modal [data-cmd="use"][data-v="discard"]')
            if (await discardBtn.count()) await discardBtn.click()
          }
          await wait(500)
          if (await host.locator('#modal[open]').count()) await host.locator('#modal [data-cmd="close"]').click()
          await wait(400)

          const unstableSync = []
          for (const c of clients) {
            const info = await c.page.evaluate(() => ({
              unstableText: document.querySelector('#unstable')?.innerText?.replace(/\s+/g, ' ').trim(),
              hasEventImg: !!document.querySelector('#unstable img'),
            }))
            unstableSync.push({ seat: c.seat, name: c.name, ...info })
          }
          results.sync.eventDiscardUnstable = {
            dbDiscardCount: readRoomFromDb(seeds.TURN_EVENTS[0].code)?.discards?.eventos?.length || 0,
            clients: unstableSync,
          }
          await host.locator('#unstable button').click()
          await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
          await wait(500)
          results.sync.unstableModal = await measureModal(host)
          await host.screenshot({ path: resolve(SHOT_DIR, `sync-unstable-modal-1920.png`) })
          await host.locator('#modal [data-cmd="close"]').click()
          await wait(250)
          await peer.screenshot({ path: resolve(SHOT_DIR, `sync-unstable-peer-1920.png`) })

          // Turn pass & Pedir/Recusar a vez
          await peer.locator('[data-cmd="requestTurn"]').click()
          await wait(400)
          const reqSeenByHost = await host.locator('.turnReqBox').isVisible().catch(() => false)
          await host.screenshot({ path: resolve(SHOT_DIR, `sync-turn-request-host-1920.png`) })
          if (reqSeenByHost) {
            await host.locator('.turnReqBox [data-cmd="answerTurnRequest"][data-v="no"]').click()
            await wait(350)
          }
          const reqCleared = !(await host.locator('.turnReqBox').count())

          // End Clara's turn -> Bruno
          await host.locator('#turnBox [data-cmd="next"]').click()
          await wait(500)
          const turnSync = []
          for (const c of clients) {
            const txt = await c.page.locator('#turnBox small').first().innerText().catch(() => '')
            turnSync.push({ seat: c.seat, name: c.name, turnText: txt.replace(/\s+/g, ' ').trim() })
          }
          results.sync.turnPass = {
            requestSeenByHost: reqSeenByHost,
            requestDeclinedCleared: reqCleared,
            dbTurn: readRoomFromDb(seeds.TURN_EVENTS[0].code)?.turn,
            clients: turnSync,
          }
          await host.screenshot({ path: resolve(SHOT_DIR, `sync-turn-after-host-1920.png`) })
          await peer.screenshot({ path: resolve(SHOT_DIR, `sync-turn-after-peer-1920.png`) })
        }

        // Also check encounter long modal in both resolutions
        results.viewports[vp.label] = vpRes
      } finally {
        for (const c of clients) await c.ctx.close()
      }
    }

    // =========================================================================
    // PART 3: ENCONTRO LONGO (AMBAS RESOLUÇÕES + SYNC 6 CLIENTES)
    // =========================================================================
    for (const vp of VIEWPORTS) {
      const codeSet = vp.label === '1920x1080' ? seeds.ENC_LONG : seeds.ENC_SHOP
      console.log(`\n--- Encontro longo @ ${vp.label} (${codeSet[0].code}) ---`)
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, vp, codeSet[i], results.errors))
        const host = clients[0].page, peer = clients[1].page
        await waitFigures(host, 6)
        await wait(400)
        // Open encounter via UI button
        await host.locator('#turnBox [data-cmd="encounter"], #menu-tools [data-cmd="encounter"]').first().click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 10000 })
        await wait(500)
        const storyBtn = host.locator('#modal [data-cmd="story"]')
        if (await storyBtn.count()) {
          await storyBtn.click()
          await wait(600)
        }
        const encModal = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `encontro-longo-${vp.label}-decider.png`) })
        if (vp.label === '1920x1080') {
          await peer.screenshot({ path: resolve(SHOT_DIR, `encontro-longo-${vp.label}-before-peer.png`) })
          const beforePeers = []
          for (let i = 1; i < 6; i++) {
            beforePeers.push({
              seat: i,
              modalOpen: await clients[i].page.locator('#modal[open]').count(),
              trayGuide: await clients[i].page.locator('#tray .guide').innerText().catch(() => ''),
            })
          }
          // Click Recusar on pay encounter
          const refuseBtn = host.locator('#modal [data-cmd="storyChoice"][data-v="skip"]')
          const hasRefuse = (await refuseBtn.count()) > 0
          if (hasRefuse) await refuseBtn.click()
          await wait(600)
          const afterClients = []
          for (const c of clients) {
            afterClients.push({
              seat: c.seat,
              modalOpen: await c.page.locator('#modal[open]').count(),
              trayGuide: await c.page.locator('#tray .guide').innerText().catch(() => ''),
              lastNotice: await c.page.locator('#notice').innerText().catch(() => ''),
            })
          }
          await host.screenshot({ path: resolve(SHOT_DIR, `encontro-longo-${vp.label}-after-decider.png`) })
          await peer.screenshot({ path: resolve(SHOT_DIR, `encontro-longo-${vp.label}-after-peer.png`) })
          results.sync.encounterLong = { hasRefuse, encModal, beforePeers, afterClients, dbStoryAfter: readRoomFromDb(codeSet[0].code)?.story || null }
        } else {
          results.viewports[vp.label].panels.encounterShopLong = encModal
        }
      } finally {
        for (const c of clients) await c.ctx.close()
      }
    }

    // =========================================================================
    // PART 4: CURA COM ALIADO (AMBAS RESOLUÇÕES)
    // =========================================================================
    for (const vp of VIEWPORTS) {
      console.log(`\n--- Cura com aliado @ ${vp.label} ---`)
      const clients = []
      try {
        // Use separate heal room? Wait: if 1920 consumes HEAL_ALLY, re-seed for 2560!
        if (vp.label === '2560x1080') {
          const s = store(DB_PATH)
          const g = makeBaseGame('AC00000008', g => {
            g.players[0].stats.Vida = 2; g.players[0].stats.Sanidade = 3
            const graceKey = pullExactKey(g, 'aliados-0-b0615c')
            const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
            g.table.push({ id: 'ally-grace2', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 1 })
            g.table.push({ id: 'ally-alice2', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 1, horror: 0 })
            g.steps = [{ type: 'heal', i: 0, amount: 2, mind: false, answer: undefined }]
            g.question = {
              type: 'pick', seat: 0, personal: true, nonce: 'heal-nonce-02',
              title: 'Recuperar 2 de vida',
              options: [['', catalog.people['agnes-baker'].name], ['ally-grace2', 'Grace Bechman · 1 dano'], ['ally-alice2', 'Alice Luxley · 1 dano']],
            }
            return g
          })
          const entries = PLAYERS.map((p, seat) => { const token = randomBytes(32).toString('hex'); return { code: 'AC00000008', token, name: p.name, seat, digest: digest(token) } })
          s.save({ game: g, keys: entries.map(e => e.digest) }, g)
          s.close()
          seeds.HEAL_ALLY_2560 = entries.map(({ code, token, name, seat }) => ({ code, token, name, seat }))
        }
        const useSeed = vp.label === '1920x1080' ? seeds.HEAL_ALLY : seeds.HEAL_ALLY_2560
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, vp, useSeed[i], results.errors))
        const host = clients[0].page
        await waitFigures(host, 6)
        await wait(400)
        // Open pending decision via #last button
        await host.locator('#last [data-cmd="open"][data-v="decision"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(350)
        const healModal = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `cura-aliado-${vp.label}.png`) })
        // Choose Grace Bechman (option 1)
        const pickAlly = host.locator('#modal [data-cmd="pick"][data-v="1"]')
        await pickAlly.click()
        await wait(500)
        const dbAfter = readRoomFromDb(useSeed[0].code)
        const graceAfter = dbAfter.table.find(c => c.id.startsWith('ally-grace'))
        results.viewports[vp.label].panels.healAlly = { modal: healModal, graceDamageAfter: graceAfter?.damage ?? null, questionAfter: dbAfter.question || null }
      } finally {
        for (const c of clients) await c.ctx.close()
      }
    }

    // =========================================================================
    // PART 5: DISTRIBUIÇÃO DE DANO/HORROR + RECONEXÃO DURANTE DECISÃO (TRACE!)
    // =========================================================================
    {
      console.log('\n--- Harm + Reconexão durante decisão pendente (6 clientes @ 1920x1080) ---')
      const vp = VIEWPORTS[0]
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, vp, seeds.HARM[i], results.errors))
        const host = clients[0].page, peer = clients[1].page
        await clients[0].ctx.tracing.start({ screenshots: true, snapshots: true })
        await waitFigures(host, 6)
        await wait(500)

        // Open pending harm modal on decider
        await host.locator('#last [data-cmd="open"][data-v="decision"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(400)
        const harmModalBefore = await measureModal(host)
        await host.screenshot({ path: resolve(SHOT_DIR, `sync-harm-before-decider-1920.png`) })
        await peer.screenshot({ path: resolve(SHOT_DIR, `sync-harm-before-peer-1920.png`) })

        const peerBeforeText = await peer.locator('#last').innerText().catch(() => '')
        const dbBefore = readRoomFromDb(seeds.HARM[0].code)
        const revBefore = dbBefore.revision
        const logLenBefore = dbBefore.log.length

        // Allocate 1 damage on Alice (first allocation row) BEFORE reload? Test reload during pending decision!
        await host.reload({ waitUntil: 'domcontentloaded' })
        await host.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await waitFigures(host, 6)
        await wait(500)
        // Reconnect peer too
        await peer.reload({ waitUntil: 'domcontentloaded' })
        await peer.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await wait(500)

        // Verify decider can reopen / sees exact pending harm decision
        const deciderBtnAfterReload = await host.locator('#last [data-cmd="open"][data-v="decision"]').innerText().catch(() => '')
        await host.locator('#last [data-cmd="open"][data-v="decision"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(350)
        await host.screenshot({ path: resolve(SHOT_DIR, `sync-harm-reconnected-decider-1920.png`) })

        // Allocate 1 damage on Alice Luxley
        const aliceInput = host.locator('.allocation[data-id="harm-alice"] input[data-field="damage"]')
        await aliceInput.fill('1')
        await wait(200)
        const remainingText = await host.locator('#remaining').innerText().catch(() => '')
        await host.locator('#modal [data-cmd="allocate"][data-v=""]').click()
        await wait(700)

        const dbAfter = readRoomFromDb(seeds.HARM[0].code)
        const aliceAfter = dbAfter.table.find(c => c.id === 'harm-alice')
        const logDelta = dbAfter.log.slice(logLenBefore)
        const harmAfterClients = []
        for (const c of clients) {
          harmAfterClients.push({
            seat: c.seat,
            name: c.name,
            modalOpen: await c.page.locator('#modal[open]').count(),
            lastText: await c.page.locator('#last').innerText().catch(() => ''),
            claraHp: c.seat === 0 ? await c.page.locator('[data-stat="Vida"] b').innerText().catch(() => '') : null,
          })
        }
        await host.screenshot({ path: resolve(SHOT_DIR, `sync-harm-after-decider-1920.png`) })
        await peer.screenshot({ path: resolve(SHOT_DIR, `sync-harm-after-peer-1920.png`) })

        await clients[0].ctx.tracing.stop({ path: resolve(TRACE_DIR, 'trace-1920-sync.zip') })
        results.sync.harmReconnect = {
          harmModalBefore,
          peerBeforeText,
          deciderBtnAfterReload,
          remainingText,
          revBefore,
          revAfter: dbAfter.revision,
          claraVidaBefore: dbBefore.players[0].stats.Vida,
          claraVidaAfter: dbAfter.players[0].stats.Vida,
          claraSanBefore: dbBefore.players[0].stats.Sanidade,
          claraSanAfter: dbAfter.players[0].stats.Sanidade,
          aliceDamageAfter: aliceAfter?.damage ?? null,
          questionAfter: dbAfter.question || null,
          appliedOnceCheck: (dbBefore.players[0].stats.Vida - dbAfter.players[0].stats.Vida) === 1 && (dbBefore.players[0].stats.Sanidade - dbAfter.players[0].stats.Sanidade) === 1 && (aliceAfter?.damage === 1),
          logDelta,
          clientsAfter: harmAfterClients,
        }
      } finally {
        for (const c of clients) await c.ctx.close()
      }
    }

    // =========================================================================
    // PART 6: DECISÃO COMPARTILHADA + HARM @ 2560x1080
    // =========================================================================
    {
      console.log('\n--- Decisão compartilhada @ 2560x1080 ---')
      const vp = VIEWPORTS[1]
      const clients = []
      try {
        for (let i = 0; i < 6; i++) clients.push(await openClient(browser, vp, seeds.SHARED[i], results.errors))
        const host = clients[0].page, peer = clients[1].page
        await waitFigures(host, 6)
        await wait(400)
        await host.locator('#last [data-cmd="open"][data-v="decision"]').click()
        await host.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(350)
        await host.screenshot({ path: resolve(SHOT_DIR, `sync-shared-before-decider-2560.png`) })
        await peer.screenshot({ path: resolve(SHOT_DIR, `sync-shared-before-peer-2560.png`) })
        const peerBefore = await peer.locator('#last').innerText().catch(() => '')
        await host.locator('#modal [data-cmd="pick"][data-v="0"]').click()
        await wait(600)
        const dbAfter = readRoomFromDb(seeds.SHARED[0].code)
        results.sync.sharedDecision2560 = {
          peerBefore,
          questionAfter: dbAfter.question || null,
          scarTokens: dbAfter.tokens.filter(t => t.scar).map(t => ({ spot: t.spot, healed: t.healed })),
          peerAfterLast: await peer.locator('#last').innerText().catch(() => ''),
          peerModalOpen: await peer.locator('#modal[open]').count(),
        }
        await host.screenshot({ path: resolve(SHOT_DIR, `sync-shared-after-decider-2560.png`) })
      } finally {
        for (const c of clients) await c.ctx.close()
      }
    }

    // Re-seed harm room for 2560x1080 screenshot
    {
      const s = store(DB_PATH)
      const g = makeBaseGame('AC00000009', g => {
        g.players[0].stats.Vida = 5; g.players[0].stats.Sanidade = 6
        const aliceKey = pullExactKey(g, 'aliados-9-9053b8')
        const graceKey = pullExactKey(g, 'aliados-0-b0615c')
        g.table.push({ id: 'harm-alice-2', key: aliceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
        g.table.push({ id: 'harm-grace-2', key: graceKey, zone: 'Mão', owner: 0, side: 'front', damage: 0, horror: 0 })
        g.steps = [{ type: 'harm', i: 0, damage: 2, horror: 1, source: 'Encontro em Arkham' }]
        g.question = { type: 'harm', seat: 0, nonce: 'harm-nonce-02', title: 'Encontro em Arkham', damage: 2, horror: 1, attack: false }
        return g
      })
      const entries = PLAYERS.map((p, seat) => { const token = randomBytes(32).toString('hex'); return { code: 'AC00000009', token, name: p.name, seat, digest: digest(token) } })
      s.save({ game: g, keys: entries.map(e => e.digest) }, g)
      s.close()
      const ctx = await browser.newContext({ viewport: { width: 2560, height: 1080 }, deviceScaleFactor: 1 })
      try {
        const page = await ctx.newPage()
        attachCollectors(page, results.errors)
        await page.addInitScript(({ entry }) => {
          localStorage.setItem('player', entry.name)
          localStorage.setItem('rooms', JSON.stringify({ [entry.code]: { code: entry.code, token: entry.token, name: entry.name } }))
          localStorage.setItem('figures', 'eco'); localStorage.setItem('quality', 'high'); localStorage.setItem('motion', 'on'); localStorage.setItem('animationScheduler', 'raf30')
        }, { entry: entries[0] })
        await page.goto(`${BASE_URL}/?e2e=1&r=${entries[0].code}#${entries[0].code}`)
        await page.locator('#world canvas').waitFor({ state: 'visible', timeout: 25000 })
        await waitFigures(page, 6)
        await page.locator('#last [data-cmd="open"][data-v="decision"]').click()
        await page.locator('#modal[open]').waitFor({ state: 'visible', timeout: 8000 })
        await wait(350)
        results.viewports['2560x1080'].panels.harmModal = await measureModal(page)
        await page.screenshot({ path: resolve(SHOT_DIR, `dano-horror-2560x1080.png`) })
      } finally {
        await ctx.close()
      }
    }

  } finally {
    results.serverLog = serverLog.slice(0, 1200)
    results.meta.finishedAt = new Date().toISOString()
    await browser?.close()
    if (serverPid) {
      try { server.kill('SIGTERM') } catch {}
      await wait(500)
      if (!server.killed) { try { server.kill('SIGKILL') } catch {} }
    }
    writeFileSync(resolve(REPORT_DIR, 'raw-audit.json'), JSON.stringify(results, null, 2))
    console.log('\nRaw audit salvo em report/raw-audit.json')
    console.log('Erros:', JSON.stringify(results.errors))
  }
}

main().catch(err => { console.error(err); process.exit(1) })
