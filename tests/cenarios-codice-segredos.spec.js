import { press } from './menus.js'
import { test, expect } from 'playwright/test'
import { readFileSync } from 'node:fs'
import { view } from '../server/engine.js'
import { EPIC_TTS, KEY_ELDER_CARDS } from '../server/scenarios-data.js'
import { button, card, chapter, finale, modal, openCodex, resume, rollChapter, saved, seed, step } from './cenarios-codice-fixtures.js'

const bound = 'bound_to_serve'
const dead = 'dead_cry_out'
const gate = 'key_and_the_gate'
const { cards } = JSON.parse(readFileSync('private/game.json', 'utf8'))
const mythCount = (game, id) => [...game.bag, ...game.drawn].filter(token => token === id).length
const byId = (game, id) => game.table.find(item => item.id === id)
const spiritSpots124 = ['Rua Residencial 1', 'Rua Residencial 2', 'Rua Residencial 3', 'Rua Arborizada 2']

function archive(game, number, side = 'front') {
  const active = card(game, number)
  if (active) {
    byId(game, active.id).side = side
    return
  }
  const pile = game.piles.arquivo
  const index = pile.findIndex(key => cards[key]?.name === String(number))
  expect(index, 'Carta ' + number + ' no arquivo').toBeGreaterThanOrEqual(0)
  const [key] = pile.splice(index, 1)
  game.table.push({ key, id: 'codice-' + number, zone: 'Códice', owner: null, side, angle: 0, damage: 0 })
}

function fixedRoll(game, dice) {
  game.roll.dice = dice
  game.roll.hits = dice.filter(face => face >= game.roll.threshold).length
  return game
}

async function choose(page, label) {
  await modal(page).locator('[data-cmd="pick"]').filter({ hasText: label }).click()
}

async function rolledTest(page, entry, heading, skill) {
  await expect(modal(page).locator('h2')).toHaveText('Teste · ' + heading)
  const rolled = saved(entry)
  expect(rolled.test).toMatchObject({ name: heading })
  expect(rolled.roll.skill).toBe(skill)
  return rolled
}

async function resolveRoll(page, entry) {
  await button(modal(page), 'resolve').click()
  await expect.poll(() => saved(entry).test).toBeNull()
}

async function stat(page, key, number = 1) {
  await press(button(page.locator('#top'), 'stat', 'board|' + key + '|' + number))
}

async function openPreparedRoll(page) {
  await button(modal(page), 'close').click()
  await button(page.locator('#actionBar'), 'open', 'actions').click()
}

async function allocateIfOpen(page) {
  const btn = button(modal(page), 'allocate')
  if (await btn.count()) await btn.click()
}

function addEpic(game, number, spot) {
  const tts = EPIC_TTS[number]
  const pool = game.piles.arquivo
  const index = pool.findIndex(key => cards[key]?.tts === tts)
  expect(index, 'Épico #' + number + ' no arquivo').toBeGreaterThanOrEqual(0)
  const [key] = pool.splice(index, 1)
  game.table.push({
    id: 'epic-' + number, key, zone: 'Mapa', owner: null, spot,
    damage: 0, angle: 0, side: 'front', engaged: null, exhausted: true,
  })
}

test.describe('Segredos da Ordem · Obrigados a Servir', () => {
  test('bound121Spawn124 · exige três perdições, adiciona #124 e espíritos em Monte French', async ({ page }) => {
    const entry = seed(bound, game => { game.track.Perdição = 2 })
    await resume(page, entry)
    await expect(step(page, 'bound121Spawn124')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await expect.poll(() => saved(entry).track.Perdição).toBe(3)
    await openCodex(page)
    await step(page, 'bound121Spawn124').click()
    await expect.poll(() => card(saved(entry), 124)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 121)?.side).toBe('front')
    const spots = game.tokens.filter(t => t.boundSpirit).map(t => t.spot)
    for (const sp of spiritSpots124) expect(spots).toContain(sp)
  })

  test('bound123Seal · clique real inicia Conhecimento, revela selo e oferece decisão pós-selo', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 123, 'back')
      archive(game, 130, 'front')
      game.track.Pistas = 2
      game.players[0].condition = 'Abençoado'
      game.tokens.push({ id: 'selo-azul', type: 'Oculto', secret: 'Azul', chapter: 130, spot: game.players[0].spot, angle: 0 })
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'bound123Seal:selo-azul', 123, 'Conhecimento', 0)
    const after = saved(entry)
    if (hits) {
      expect(after.scenarioState.seals123).toContain('Azul')
      expect(after.scenarioMarkers).toBe(1)
      expect(after.tokens.some(t => t.id === 'selo-azul')).toBe(false)
      await expect(modal(page).locator('h2')).toContainText('Carta 123 · após revelar selo')
      await choose(page, 'Gastar 1 pista do cenário')
      await expect.poll(() => saved(entry).track.Pistas).toBe(1)
    } else {
      expect(after.tokens.find(t => t.id === 'selo-azul')?.secret).toBe('Azul')
      expect(after.scenarioState?.seals123 || []).toHaveLength(0)
    }
  })

  test('bound123Seal · terceiro selo distinto conclui vitória em #130', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 123, 'back')
      archive(game, 130, 'front')
      game.scenarioState.seals123 = ['Vermelho', 'Verde']
      game.scenarioMarkers = 2
      game.tokens.push({ id: 'selo-final', type: 'Oculto', secret: 'Azul', chapter: 130, spot: game.players[0].spot, angle: 0 })
      return fixedRoll(chapter(game, 'bound123Seal', { id: 'selo-final' }), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 130, 'Pela Ordem')
    expect(new Set(saved(entry).scenarioState.seals123)).toEqual(new Set(['Vermelho', 'Verde', 'Azul']))
  })

  test('bound124Clear · remove marcador branco e abre teste de Determinação', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 124, 'front')
      game.players[0].spot = 'Rua Residencial 1'
      game.tokens.push({ id: 'esp-124', type: 'Branco', boundSpirit: true, spot: 'Rua Residencial 1', angle: 0 })
    })
    const beforeSan = saved(entry).players[0].stats.Sanidade
    await resume(page, entry)
    await step(page, 'bound124Clear').click()
    const rolled = await rolledTest(page, entry, 'Carta 124', 'Determinação')
    expect(rolled.tokens.some(t => t.id === 'esp-124')).toBe(false)
    await resolveRoll(page, entry)
    if (!rolled.roll.hits) {
      await allocateIfOpen(page)
      await expect.poll(() => saved(entry).players[0].stats.Sanidade).toBe(beforeSan - 1)
    } else {
      expect(saved(entry).players[0].stats.Sanidade).toBe(beforeSan)
    }
  })

  test('bound124Flip · seis perdições viram #124 e processam espíritos restantes', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 124, 'front')
      game.track.Perdição = 5
      game.tokens.push(
        { id: 'esp-a', type: 'Branco', boundSpirit: true, spot: 'Rua Residencial 1', angle: 0 },
        { id: 'esp-b', type: 'Branco', boundSpirit: true, spot: 'Rua Residencial 2', angle: 0 },
      )
    })
    const beforeSan = saved(entry).players[0].stats.Sanidade
    await resume(page, entry)
    await expect(step(page, 'bound124Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'bound124Flip').click()
    await expect(modal(page).locator('h2')).toContainText('Ameaça da Morte (#124)')
    await choose(page, 'Sofrer 2 horrores para remover')
    await allocateIfOpen(page)
    await expect(modal(page).locator('h2')).toContainText('Ameaça da Morte (#124)')
    await choose(page, 'Colocar perdição nos espaços adjacentes')
    await expect.poll(() => saved(entry).question ?? null).toBeNull()
    const game = saved(entry)
    expect(card(game, 124)?.side).toBe('back')
    expect(game.tokens.filter(t => t.boundSpirit)).toHaveLength(0)
    expect(game.players[0].stats.Sanidade).toBe(beforeSan - 2)
    expect(game.tokens.filter(t => t.type === 'Perdição').length).toBeGreaterThan(0)
  })

  test('bound124Spawn125 · nove perdições invocam Nyogtha (#125), #126, #127 e fichas brancas', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 122, 'front')
      archive(game, 123, 'front')
      archive(game, 130, 'front')
      archive(game, 124, 'back')
      game.scenarioMarkers = 2
      game.track.Pistas = 4
      game.track.Perdição = 8
    })
    const beforeWhite = mythCount(saved(entry), 7)
    await resume(page, entry)
    await expect(step(page, 'bound124Spawn125')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'bound124Spawn125').click()
    await expect.poll(() => card(saved(entry), 125)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 126)?.side).toBe('front')
    expect(card(game, 127)?.side).toBe('front')
    expect(card(game, 121)).toBeUndefined()
    expect(card(game, 122)).toBeUndefined()
    expect(card(game, 123)).toBeUndefined()
    expect(card(game, 124)).toBeUndefined()
    expect(game.scenarioState.clues126).toBe(2)
    expect(game.scenarioMarkers).toBe(0)
    expect(mythCount(game, 7)).toBe(beforeWhite + 5)
    await page.screenshot({ path: test.info().outputPath('nyogtha.png') })
  })

  test('bound124Spawn125 · sem #130 a carta #127 entra no verso (Sozinhos)', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 124, 'back')
      game.track.Perdição = 9
    })
    await resume(page, entry)
    await step(page, 'bound124Spawn125').click()
    await expect.poll(() => card(saved(entry), 127)?.side).toBe('back')
  })

  test('bound125 · décima terceira perdição abre derrota no verso da carta 125', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 125, 'front')
      game.track.Perdição = 12
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 125, 'Acorrentados a Nyogtha')
  })

  test('bound126Bind · clique real usa Conhecimento −1 e oferece mover pistas com custo', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 126, 'front')
      game.players[0].spot = 'A Casa da Bruxa'
      game.players[0].condition = 'Abençoado'
      game.track.Pistas = 3
    })
    const before = saved(entry).players[0].stats
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'bound126Bind', 126, 'Conhecimento', -1)
    if (hits) {
      await expect(modal(page).locator('h2')).toContainText('Vínculo Desesperado (#126)')
      await choose(page, '1 pista(s) (1 dano e 1 horror)')
      await allocateIfOpen(page)
      await expect.poll(() => saved(entry).scenarioState.clues126).toBe(1)
      const after = saved(entry)
      expect(after.track.Pistas).toBe(2)
      expect(after.players[0].stats.Vida).toBe(before.Vida - 1)
      expect(after.players[0].stats.Sanidade).toBe(before.Sanidade - 1)
    } else {
      expect(saved(entry).track.Pistas).toBe(3)
    }
  })

  test('bound126Bind · quinta pista conclui vitória no verso da carta 126', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 126, 'front')
      game.players[0].spot = 'A Casa da Bruxa'
      game.scenarioState.clues126 = 4
      game.track.Pistas = 2
      return fixedRoll(chapter(game, 'bound126Bind'), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await choose(page, '1 pista(s) (1 dano e 1 horror)')
    await allocateIfOpen(page)
    await finale(page, entry, 'Vitória', 126, 'Vínculo Desesperado')
    expect(saved(entry).players[0].defeated).toBe(true)
  })

  test('bound127Extra · gasta marcador branco para ação extra e bloqueia segundo uso na rodada', async ({ page }) => {
    const entry = seed(bound, game => {
      archive(game, 127, 'front')
      game.scenarioState.whiteTokens127 = { 0: 2 }
    })
    await resume(page, entry)
    await expect(modal(page).locator('.objective')).toContainText('Marcadores brancos (#127) na sua área · 2')
    await step(page, 'bound127Extra').click()
    await expect.poll(() => saved(entry).scenarioState.whiteTokens127[0]).toBe(1)
    expect(saved(entry).players[0].limit).toBe(3)
    await step(page, 'bound127Extra').click()
    await expect(page.locator('#notice')).toContainText('Já usou um marcador branco nesta rodada')
    expect(saved(entry).scenarioState.whiteTokens127[0]).toBe(1)
  })
})

test.describe('Segredos da Ordem · O Lamento dos Mortos', () => {
  test('dead137Flip · três perdições viram #137, adicionam Monstro/Branco e espectador', async ({ page }) => {
    const entry = seed(dead, game => { game.track.Perdição = 2 })
    const before = saved(entry)
    const bystanders = before.table.filter(c => c.zone === 'Mapa' && c.bystander).length
    const monsters = mythCount(before, 1)
    const blanks = mythCount(before, 6)
    await resume(page, entry)
    await expect(step(page, 'dead137Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'dead137Flip').click()
    await expect.poll(() => card(saved(entry), 137)?.side).toBe('back')
    const after = saved(entry)
    expect(mythCount(after, 1)).toBe(monsters + 1)
    expect(mythCount(after, 6)).toBe(blanks + 1)
    expect(after.table.filter(c => c.zone === 'Mapa' && c.bystander).length).toBe(bystanders + 1)
  })

  test('dead137Spawn138 · nove perdições invocam o Profeta de Mnar (#146) e ferem no Gug (#145)', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 137, 'back')
      addEpic(game, 145, game.players[0].spot)
      game.track.Perdição = 8
    })
    const beforeLife = saved(entry).players[0].stats.Vida
    await resume(page, entry)
    await expect(step(page, 'dead137Spawn138')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'dead137Spawn138').click()
    await allocateIfOpen(page)
    await expect.poll(() => card(saved(entry), 138)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 137)).toBeUndefined()
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[145])).toBe(false)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[146] && c.spot === 'Cidade dos Gugs')).toBe(true)
    expect(after.players[0].stats.Vida).toBe(beforeLife - 1)
    await page.screenshot({ path: test.info().outputPath('profeta.png') })
  })

  test('dead138 · décima terceira perdição abre derrota no verso da carta 138', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 138, 'front')
      game.track.Perdição = 12
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 138, 'O Retorno de Kadath')
  })

  test('dead139Flip · três pistas posicionam Gug (#145), espectador e seis marcadores ocultos (#140)', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 139, 'front')
      game.track.Pistas = 2
    })
    await resume(page, entry)
    await expect(step(page, 'dead139Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await openCodex(page)
    await step(page, 'dead139Flip').click()
    await expect.poll(() => card(saved(entry), 140)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 139)).toBeUndefined()
    const hidden = after.tokens.filter(t => t.chapter === 140)
    expect(hidden).toHaveLength(6)
    expect(view(after, 0).tokens.filter(t => t.chapter === 140).every(t => t.type === 'Oculto' && !t.secret)).toBe(true)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[145])).toBe(true)
  })

  test('dead140Reveal · primeiro marcador gasta duas pistas e mantém #140 aberta', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 139, 'front')
      game.track.Pistas = 5
      game = chapter(game, 'dead139Flip')
      for (const c of game.table) if (c.zone === 'Mapa' && !c.bystander) { c.engaged = null; c.exhausted = true; c.evaded = [0] }
      const tokens = game.tokens.filter(t => t.chapter === 140 && t.secret)
      game.players[0].spot = tokens[0].spot
      return game
    })
    const first = saved(entry).tokens.find(t => t.chapter === 140 && t.secret)
    await resume(page, entry)
    await step(page, 'dead140Reveal:' + first.id).click()
    await expect.poll(() => saved(entry).tokens.find(t => t.id === first.id)?.deadColor).toBe(first.secret)
    expect(saved(entry).track.Pistas).toBe(3)
    expect(card(saved(entry), 140)?.side).toBe('front')
  })

  test('dead140Reveal · segunda cor distinta descarta ocultos e ativa etapas', async ({ page }) => {
    const entry2 = seed(dead, game => {
      archive(game, 139, 'front')
      game.track.Pistas = 6
      game = chapter(game, 'dead139Flip')
      for (const c of game.table) if (c.zone === 'Mapa' && !c.bystander) { c.engaged = null; c.exhausted = true; c.evaded = [0] }
      const tokens = game.tokens.filter(t => t.chapter === 140 && t.secret)
      const t1 = tokens[0]
      game.players[0].spot = t1.spot
      game = chapter(game, 'dead140Reveal', { id: t1.id })
      game.players[0].used = []
      const t2 = game.tokens.find(t => t.chapter === 140 && t.secret && t.secret !== t1.secret)
      game.players[0].spot = t2.spot
      return game
    })
    const before2 = saved(entry2)
    const t2 = before2.tokens.find(t => t.chapter === 140 && t.secret && t.spot === before2.players[0].spot)
    await resume(page, entry2)
    await step(page, 'dead140Reveal:' + t2.id).click()
    await expect.poll(() => card(saved(entry2), 140) ?? null).toBeNull()
    const after2 = saved(entry2)
    expect(after2.tokens.filter(t => t.chapter === 140 && t.secret)).toHaveLength(0)
    expect(after2.track.Pistas).toBe(2)
    const distinct = new Set(after2.tokens.filter(t => t.chapter === 140).map(t => t.deadColor))
    const stageCards = [141, 142, 143].filter(n => card(after2, n))
    expect(stageCards.length).toBeGreaterThanOrEqual(1)
    if (distinct.has('Vermelho')) expect(card(after2, 141)?.side).toBe('front')
    if (distinct.has('Azul')) expect(card(after2, 142)?.side).toBe('front')
    if (after2.scenarioState?.green143 > 0) expect(card(after2, 143)?.side).toBe('front')
  })

  test('dead141Free · cobra uma pista com dois vermelhos e inicia teste de Observação', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 141, 'front')
      game.players[0].spot = 'Cidade dos Gugs'
      game.track.Pistas = 2
      game.tokens.push(
        { id: 'r1', type: 'Vermelho', deadColor: 'Vermelho', chapter: 140, spot: 'Cidade dos Gugs', angle: 0 },
        { id: 'r2', type: 'Vermelho', deadColor: 'Vermelho', chapter: 140, spot: 'Cidade dos Gugs', angle: 0 },
      )
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'dead141Free', 141, 'Observação', 0)
    const after = saved(entry)
    expect(after.track.Pistas).toBe(1)
    if (hits) {
      expect(after.tokens.filter(t => t.deadColor === 'Vermelho')).toHaveLength(0)
      expect(card(after, 144)?.side).toBe('front')
      expect(card(after, 141)).toBeUndefined()
    }
  })

  test('dead141Free · sucesso liberta receptáculos e adiciona #144', async ({ page }) => {
    const entry = seed(dead, game => {
      archive(game, 141, 'front')
      game.players[0].spot = 'Cidade dos Gugs'
      game.track.Pistas = 2
      game.tokens.push({ id: 'r1', type: 'Vermelho', deadColor: 'Vermelho', chapter: 140, spot: 'Cidade dos Gugs', angle: 0 })
      return fixedRoll(chapter(game, 'dead141Free'), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    const after = saved(entry)
    expect(after.track.Pistas).toBe(0)
    expect(after.tokens.filter(t => t.deadColor === 'Vermelho')).toHaveLength(0)
    expect(after.scenarioMarkers).toBe(1)
    expect(card(after, 144)?.side).toBe('front')
    expect(card(after, 141)).toBeUndefined()
  })

  test('dead144Sever · gasta duas pistas e enfileira dois Mitos', async ({ page }) => {
    const entryMid = seed(dead, game => {
      archive(game, 144, 'front')
      game.players[0].spot = 'Caminho Oculto'
      game.scenarioMarkers = 1
      game.track.Pistas = 3
      game.bag = [2, 2]
      game.drawn = []
    })
    await resume(page, entryMid)
    await step(page, 'dead144Sever').click()
    await expect.poll(() => saved(entryMid).scenarioMarkers).toBe(2)
    expect(saved(entryMid).track.Pistas).toBe(1)
    expect(saved(entryMid).drawn.length).toBeGreaterThanOrEqual(1)
  })

  test('dead144Sever · terceiro marcador conclui vitória em #144', async ({ page }) => {
    const entryWin = seed(dead, game => {
      archive(game, 144, 'front')
      game.players[0].spot = 'Caminho Oculto'
      game.scenarioMarkers = 2
      game.track.Pistas = 2
    })
    await resume(page, entryWin)
    await step(page, 'dead144Sever').click()
    await finale(page, entryWin, 'Vitória', 144, 'Fim do Lamento')
  })
})

test.describe('Segredos da Ordem · A Chave e o Portal', () => {
  test('key150Flip · quatro perdições viram #150 e testam Determinação', async ({ page }) => {
    const entry = seed(gate, game => { game.track.Perdição = 3 })
    await resume(page, entry)
    await expect(step(page, 'key150Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'key150Flip').click()
    const rolled = await rolledTest(page, entry, 'Carta 150 · Teste', 'Determinação')
    await resolveRoll(page, entry)
    if (!rolled.roll.hits) {
      await expect(modal(page).locator('h2')).toContainText('Carta 150 · falha')
      await choose(page, 'Ficar Fatigado')
      await expect.poll(() => saved(entry).players[0].mood).toBe('Fatigado')
    }
    expect(card(saved(entry), 150)?.side).toBe('back')
  })

  test('key150Spawn156 · oito perdições adicionam #156 e testam Determinação −1', async ({ page }) => {
    const entry = seed(gate, game => {
      archive(game, 150, 'back')
      game.track.Perdição = 7
    })
    await resume(page, entry)
    await expect(step(page, 'key150Spawn156')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'key150Spawn156').click()
    const rolled = await rolledTest(page, entry, 'Carta 156 · Teste', 'Determinação')
    expect(rolled.roll.mod).toBe(-1)
    await resolveRoll(page, entry)
    if (!rolled.roll.hits) {
      await expect(modal(page).locator('h2')).toContainText('Carta 156 · falha')
      await choose(page, 'Ficar Amaldiçoado')
      await expect.poll(() => saved(entry).players[0].condition).toBe('Amaldiçoado')
    }
    expect(card(saved(entry), 156)?.side).toBe('front')
  })

  test('key156 · décima terceira perdição abre derrota no verso da carta 156', async ({ page }) => {
    const entry = seed(gate, game => {
      archive(game, 156, 'front')
      game.track.Perdição = 12
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 156, 'Há Apenas Yog-Sothoth')
  })

  test('key151Find · clique em A Inominável aplica horror, adiciona #152 e coloca os cinco Antigos', async ({ page }) => {
    const entry = seed(gate, game => {
      game.players[0].spot = 'A Inominável'
      game.track.Pistas = 1
    })
    const beforeSan = saved(entry).players[0].stats.Sanidade
    await resume(page, entry)
    await step(page, 'key151Find').click()
    await allocateIfOpen(page)
    await expect.poll(() => card(saved(entry), 152)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 151)).toBeUndefined()
    expect(after.players[0].stats.Sanidade).toBe(beforeSan - 1)
    expect(after.tokens.filter(t => t.elderNb)).toHaveLength(5)
    for (const info of Object.values(KEY_ELDER_CARDS)) {
      expect(cards[after.piles[info.nb][0]]?.name).toBe(String(info.number))
    }
  })

  test('key153Reveal · oferece ambos os custos e revela Vermelho pagando 1 pista', async ({ page }) => {
    const entryRed = seed(gate, game => {
      archive(game, 153, 'front')
      game = chapter(game, 'key153Open')
      const red = game.tokens.find(t => t.chapter === 153 && t.secret === 'Vermelho')
      game.players[0].spot = red.spot
      game.track.Pistas = 2
      return game
    })
    const redTok = saved(entryRed).tokens.find(t => t.chapter === 153 && t.secret === 'Vermelho' && t.spot === saved(entryRed).players[0].spot)
    await resume(page, entryRed)
    await expect(step(page, 'key153Reveal:' + redTok.id + ':1')).toBeVisible()
    await expect(step(page, 'key153Reveal:' + redTok.id + ':0')).toBeVisible()
    await step(page, 'key153Reveal:' + redTok.id + ':1').click()
    await expect.poll(() => saved(entryRed).tokens.some(t => t.id === redTok.id)).toBe(false)
    const afterRed = saved(entryRed)
    expect(afterRed.track.Pistas).toBe(1)
    expect(card(afterRed, 153)?.side).toBe('back')
    expect(card(afterRed, 154)).toBeUndefined()
    expect(afterRed.tokens.filter(t => t.chapter === 153)).toHaveLength(2)
  })

  test('key153Reveal · oferece ambos os custos e revela Verde sofrendo 2 danos', async ({ page }) => {
    const entryGreen = seed(gate, game => {
      archive(game, 153, 'front')
      game = chapter(game, 'key153Open')
      const green = game.tokens.find(t => t.chapter === 153 && t.secret === 'Verde')
      game.players[0].spot = green.spot
      game.track.Pistas = 2
      return game
    })
    const greenTok = saved(entryGreen).tokens.find(t => t.chapter === 153 && t.secret === 'Verde')
    const beforeLife = saved(entryGreen).players[0].stats.Vida
    await resume(page, entryGreen)
    await expect(step(page, 'key153Reveal:' + greenTok.id + ':1')).toBeVisible()
    await expect(step(page, 'key153Reveal:' + greenTok.id + ':0')).toBeVisible()
    await step(page, 'key153Reveal:' + greenTok.id + ':0').click()
    await allocateIfOpen(page)
    await expect.poll(() => card(saved(entryGreen), 154)?.side).toBe('front')
    const afterGreen = saved(entryGreen)
    expect(afterGreen.track.Pistas).toBe(2)
    expect(afterGreen.players[0].stats.Vida).toBe(beforeLife - 2)
    expect(card(afterGreen, 155)?.side).toBe('front')
    expect(card(afterGreen, 153)).toBeUndefined()
    expect(afterGreen.tokens.filter(t => t.chapter === 153)).toHaveLength(0)
    await page.screenshot({ path: test.info().outputPath('chave-encontrada.png') })
  })

  test('key154Lock · clique real inicia Conhecimento −1 e aplica sucesso ou horror', async ({ page }) => {
    const entry = seed(gate, game => {
      archive(game, 154, 'front')
      game.players[0].spot = view(game, 0).unstable[0]
      game.players[0].condition = 'Abençoado'
      game.track.Pistas = 3
    })
    const beforeSan = saved(entry).players[0].stats.Sanidade
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'key154Lock', 154, 'Conhecimento', -1)
    if (hits) {
      expect(saved(entry).scenarioState.clues154).toBe(Math.min(hits, 3))
      expect(saved(entry).track.Pistas).toBe(3 - Math.min(hits, 3))
    } else {
      await allocateIfOpen(page)
      await expect.poll(() => saved(entry).players[0].stats.Sanidade).toBe(beforeSan - 2)
    }
  })

  test('key154Lock · quarta pista sela o portal e abre vitória em #154', async ({ page }) => {
    const entry = seed(gate, game => {
      archive(game, 154, 'front')
      game.players[0].spot = view(game, 0).unstable[0]
      game.scenarioState.clues154 = 3
      game.track.Pistas = 2
      return fixedRoll(chapter(game, 'key154Lock'), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 154, 'O Portal Selado')
    expect(saved(entry).scenarioState.clues154).toBe(4)
  })

  test('key155Pact · gasta uma pista e adiciona Pacto Obscuro na mão', async ({ page }) => {
    const entry = seed(gate, game => {
      archive(game, 155, 'front')
      game.track.Pistas = 2
    })
    const pactsBefore = saved(entry).table.filter(c => c.owner === 0 && cards[c.key]?.deck === 'pactos').length
    await resume(page, entry)
    await step(page, 'key155Pact').click()
    await expect.poll(() => saved(entry).track.Pistas).toBe(1)
    const pactsAfter = saved(entry).table.filter(c => c.owner === 0 && cards[c.key]?.deck === 'pactos').length
    expect(pactsAfter).toBe(pactsBefore + 1)
  })

  test('key155Pact · quarto Pacto Obscuro vence no Acerto de Contas', async ({ page }) => {
    const entryWin = seed(gate, game => {
      archive(game, 155, 'front')
      game.track.Pistas = 4
      for (let k = 0; k < 4; k++) {
        game.players[0].used = []
        game = chapter(game, 'key155Pact')
      }
      game.phase = 3
      game.players[0].myth = 0
      game.bag = [5]
      game.drawn = []
      return game
    })
    await resume(page, entryWin)
    await button(modal(page), 'close').click()
    await button(page.locator('#top'), 'open', 'myth').click()
    await button(modal(page), 'myth').click()
    for (let k = 0; k < 10; k++) {
      if (saved(entryWin).status === 'Vitória') break
      const pickBtn = modal(page).locator('[data-cmd="pick"]').filter({ hasText: /155|Mestres|Pacto/ }).first()
      if (await pickBtn.count()) { await pickBtn.click(); await page.waitForTimeout(150); continue }
      const anyPick = modal(page).locator('[data-cmd="pick"]').first()
      if (await anyPick.count()) { await anyPick.click(); await page.waitForTimeout(150); continue }
      await page.waitForTimeout(150)
    }
    await finale(page, entryWin, 'Vitória', 155, 'Mestres do Portal')
  })
})
