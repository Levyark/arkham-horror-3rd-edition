import {press} from './menus.js'
import { test, expect } from 'playwright/test'
import { apply, view } from '../server/engine.js'
import { button, card, chapter, finale, modal, openCodex, resume, rollChapter, saved, seed, step } from './cenarios-codice-fixtures.js'

const azathoth = 'approach_of_azathoth'
const banquet = 'feast_for_umordhoth'
const veil = 'veil_of_twilight'
const echoes = 'echoes_of_the_deep'

function azathothAfterEarly(game) {
  game.track.Perdição = 3
  return chapter(game, 'early', { spot: view(game, 0).leaderStreets[0] })
}

function azathothRevealed(game, clues) {
  game.track.Pistas = clues
  game = chapter(game, 'markers')
  for (const color of ['Azul', 'Vermelho']) {
    const token = game.tokens.find(item => item.secret === color)
    game.players[0].spot = token.spot
    game.players[0].used = []
    game = chapter(game, 'reveal', { id: token.id })
    if (game.question) {
      game = apply(game, 0, { a: 'answer', nonce: game.question.nonce, value: game.question.destinations[0] })
    }
    for (const item of game.table.filter(item => item.engaged === 0)) {
      item.engaged = null
      item.exhausted = true
    }
  }
  game.players[0].spot = game.ritualSpot
  game.players[0].used = []
  return game
}

test.describe('Jogo base · Azathoth', () => {
  test('early · a terceira perdição oferece rua, cultista e carta 5', async ({ page }) => {
    const entry = seed(azathoth, game => { game.track.Perdição = 2 })
    const streets = view(saved(entry), 0).leaderStreets
    expect(streets.length).toBeGreaterThan(0)
    const before = saved(entry).table.filter(item => item.zone === 'Mapa').map(item => item.id)
    await resume(page, entry)
    await expect(step(page, 'early')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await press(button(page.locator('#top'), 'stat', 'board|Perdição|1'))
    await openCodex(page)
    await modal(page).locator('#street').selectOption(streets.at(-1))
    await step(page, 'early').click()
    await expect.poll(() => card(saved(entry), 5)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 3)).toBeUndefined()
    const cultist = view(game, 0).table.find(item => item.zone === 'Mapa' && !before.includes(item.id))
    expect(cultist).toMatchObject({ name: expect.stringMatching(/cultista/i), spot: streets.at(-1) })
  })

  test('ritual · gasta cinco pistas, vira as cartas 6 e 7 e retira o marcador azul', async ({ page }) => {
    const entry = seed(azathoth, game => azathothRevealed(game, 5))
    await resume(page, entry)
    await step(page, 'ritual').click()
    await expect.poll(() => saved(entry).track.Pistas).toBe(0)
    const game = saved(entry)
    expect(game.players[0].used).toContain('Carta 6')
    expect(card(game, 6)?.side).toBe('back')
    expect(card(game, 7)?.side).toBe('back')
    expect(game.tokens.some(token => token.chapter === 4 && token.type === 'Azul')).toBe(false)
  })

  test('protect · gasta três pistas no epicentro e abre a vitória na carta 5', async ({ page }) => {
    const entry = seed(azathoth, game => {
      game = chapter(azathothRevealed(azathothAfterEarly(game), 8), 'ritual')
      game.players[0].spot = game.epicenter
      game.players[0].used = []
      return game
    })
    await resume(page, entry)
    await step(page, 'protect').click()
    await finale(page, entry, 'Vitória', 5, 'Proteção sobre Arkham')
    expect(saved(entry).track.Pistas).toBe(0)
  })

  test('future → enterFuture → transfer · transições e teste da carta 9 no navegador', async ({ page }) => {
    const entry = seed(azathoth, game => {
      game = azathothAfterEarly(game)
      game.track.Pistas = 3
      game = chapter(game, 'markers')
      const red = game.tokens.find(token => token.secret === 'Vermelho')
      game.players[0].spot = red.spot
      game.track.Perdição = 7
      return game
    })
    const before = saved(entry)
    await resume(page, entry)
    await step(page, 'future').click()
    await expect.poll(() => card(saved(entry), 8)?.side).toBe('back')
    const future = saved(entry)
    expect(card(future, 9)?.side).toBe('front')
    expect(future.epicenter).toBe(before.players[0].spot)
    expect(future.tokens.filter(token => token.chapter === 4)).toEqual([
      expect.objectContaining({ type: 'Vermelho', spot: future.epicenter }),
    ])
    for (const myth of [0, 4]) {
      expect(future.bag.filter(piece => piece === myth)).toHaveLength(before.bag.filter(piece => piece === myth).length + 1)
    }
    await step(page, 'enterFuture').click()
    await expect.poll(() => saved(entry).players[0].spot).toBe('O Futuro')
    await expect(page.locator('#side')).toContainText('O Futuro')
    const hits = await rollChapter(page, entry, 'transfer', 9, 'Conhecimento', -2)
    expect(saved(entry)).toMatchObject({ futureClues: Number(hits > 0), track: { Pistas: 3 - Number(hits > 0) } })
  })
})

test('Jogo base · Banquete · banquet11 desperta Umôrdhoth, revela a #18 e liga a derrota', async ({ page }) => {
  const entry = seed(banquet, game => {
    game.track.Perdição = 14
    game.scenarioMarkers = 2
  })
  await resume(page, entry)
  await step(page, 'banquet11').click()
  await expect.poll(() => card(saved(entry), 18)?.side).toBe('front')
  let game = saved(entry)
  expect(card(game, 19, 'Mapa')).toMatchObject({ spot: 'Morro do Carrasco', monster: { hp: 8 } })
  expect(card(game, 11)).toBeUndefined()
  expect(card(game, 12)?.side).toBe('front')
  await button(modal(page), 'close').click()
  await press(button(page.locator('#top'), 'stat', 'board|Perdição|1'))
  await finale(page, entry, 'Derrota', 18, 'O Banquete dos Ghouls')
  game = saved(entry)
  expect(game.track.Perdição).toBe(15)
  expect(card(game, 18)?.side).toBe('back')
})

const places = ['Gazeta de Arkham', 'Pensão da Ma']
const scars = game => game.tokens.filter(token => token.scar)
const healed = game => scars(game).filter(token => token.healed)

function veilBranch(game, allied, clues = 2) {
  game.track.Pistas = clues
  game = chapter(game, 'veil20', { joiners: allied ? [0] : [] })
  game.players[0].spot = 'Caverna Negra'
  return game
}

function veilProbeStart(game) {
  game = veilBranch(game, true)
  game.tokens = game.tokens.filter(token => token.type !== 'Perdição' && token.type !== 'Anomalia')
  game.players[0].spot = 'Pensão da Ma'
  game.tokens.push({ id: 'sul', type: 'Anomalia', spot: 'zona_sul', angle: 0 })
  game.tokens.push({ id: 'norte', type: 'Anomalia', spot: 'zona_norte', angle: 0 })
  game.discards.eventos = []
  return game
}

async function chooseProbeDestination(page, entry) {
  await expect.poll(() => saved(entry).question?.destinations).toEqual(expect.arrayContaining(places))
  expect(saved(entry).question.destinations).not.toContain('Caverna Negra')
  await button(page.locator('#last'), 'open', 'decision').click()
  await modal(page).getByRole('button', { name: places[0], exact: true }).click()
  await expect.poll(() => saved(entry).players[0].spot).toBe(places[0])
}

async function pickScars(page) {
  await modal(page).locator('#scarSpot1').selectOption(places[0])
  await modal(page).locator('#scarSpot2').selectOption(places[1])
}

test.describe('Jogo base · Véu', () => {
  test('veilHeal → veil22Eureka · cura e cria cicatrizes nos dois locais escolhidos', async ({ page }) => {
    const entry = seed(veil, game => veilBranch(game, false))
    await resume(page, entry)
    await step(page, 'veilHeal').click()
    await expect.poll(() => healed(saved(entry)).map(token => token.spot)).toEqual(['Caverna Negra'])
    expect(saved(entry).track.Pistas).toBe(0)
    await pickScars(page)
    await step(page, 'veil22Eureka').click()
    await expect.poll(() => card(saved(entry), 23)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 22)).toBeUndefined()
    expect(scars(game).filter(token => !token.healed).map(token => token.spot)).toEqual(places)
  })

  test('veilHeal · a terceira cura abre a vitória no verso da carta 23', async ({ page }) => {
    const entry = seed(veil, game => {
      game = chapter(veilBranch(game, false, 6), 'veilHeal')
      game = chapter(game, 'veil22Eureka', { spots: places })
      game.players[0].spot = places[0]
      game.players[0].used = []
      game = chapter(game, 'veilHeal')
      game.players[0].spot = places[1]
      game.players[0].used = []
      return game
    })
    await resume(page, entry)
    await step(page, 'veilHeal').click()
    await finale(page, entry, 'Vitória', 23, 'A Passagem está Fechada')
    expect(healed(saved(entry))).toHaveLength(3)
    expect(saved(entry).track.Pistas).toBe(0)
  })

  for (const [choice, stepName] of [['permanecer', 'veil24Stay'], ['trair', 'veil24Betray']]) {
    test('veil24Choice · ' + choice + ' na Loja tem consequências distintas', async ({ page }) => {
      const entry = seed(veil, game => chapter(veilBranch(game, true), 'veilHeal'))
      await resume(page, entry)
      if (choice === 'permanecer') await pickScars(page)
      await step(page, stepName).click()
      await expect.poll(() => card(saved(entry), choice === 'permanecer' ? 26 : 27)?.side).toBe('front')
      const game = saved(entry)
      expect(card(game, 24)).toBeUndefined()
      if (choice === 'permanecer') {
        expect(scars(game).filter(token => !token.healed).map(token => token.spot)).toEqual(places)
        expect(card(game, 28, 'Mapa')).toBeUndefined()
      } else {
        expect(card(game, 28, 'Mapa')).toMatchObject({ spot: 'Sociedade Histórica', monster: { hp: 4 } })
      }
    })
  }

  test('veilProbe · a #25 usa Conhecimento −1 e aplica o resultado do teste', async ({ page }) => {
    const entry = seed(veil, veilProbeStart)
    await resume(page, entry)
    const before = saved(entry)
    const hits = await rollChapter(page, entry, 'veilProbe', 25, 'Conhecimento', -1)
    if (hits) {
      await chooseProbeDestination(page, entry)
      expect(saved(entry).players[0].stats.Sanidade).toBe(before.players[0].stats.Sanidade)
    } else {
      await expect.poll(() => saved(entry).players[0].stats.Sanidade).toBe(before.players[0].stats.Sanidade - 1)
      expect(saved(entry).players[0].spot).toBe(view(before, 0).unstable[0])
    }
  })

  test('veilProbe · sucesso oferece apenas destinos em vizinhanças com anomalia', async ({ page }) => {
    const entry = seed(veil, game => {
      game = chapter(veilProbeStart(game), 'veilProbe')
      game.roll.dice = [6]
      game.roll.hits = 1
      return game
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await button(page.locator('#actionBar'), 'open', 'actions').click()
    await button(modal(page), 'resolve').click()
    await chooseProbeDestination(page, entry)
    expect(saved(entry).question).toBeNull()
  })

  test('veilTrigger26 · aos seis de perdição cria cicatriz e invoca o serviçal', async ({ page }) => {
    const entry = seed(veil, game => {
      game = veilBranch(game, true)
      game.track.Perdição = 6
      return game
    })
    await resume(page, entry)
    await modal(page).locator('#scarSpot26').selectOption(places[0])
    await step(page, 'veilTrigger26').click()
    await expect.poll(() => card(saved(entry), 27)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 28, 'Mapa')).toMatchObject({ spot: 'Sociedade Histórica', monster: { hp: 10 } })
    expect(scars(game).map(token => token.spot)).toContain(places[0])
  })

  test('veilTrigger26 · usa o local escolhido para a invocação mesmo com Eureka disponível', async ({ page }) => {
    const entry = seed(veil, game => {
      game = chapter(veilBranch(game, false), 'veilHeal')
      game.track.Perdição = 6
      return game
    })
    await resume(page, entry)
    await expect(step(page, 'veil22Eureka')).toBeVisible()
    const triggerSelector = step(page, 'veilTrigger26').locator('xpath=preceding-sibling::select[1]')
    await triggerSelector.selectOption(places[1])
    await expect(triggerSelector).toHaveValue(places[1])
    await step(page, 'veilTrigger26').click()
    await expect.poll(() => card(saved(entry), 27)?.side).toBe('front')
    expect(scars(saved(entry)).filter(token => !token.healed).map(token => token.spot)).toEqual([places[1]])
  })
})

test.describe('Jogo base · Ecos', () => {
  test('echoes30 → echoes37 · coloca os épicos, revela a #38 e liga a derrota', async ({ page }) => {
    const entry = seed(echoes, game => {
      game.track.Perdição = 12
      game.scenarioMarkers = 2
    })
    await resume(page, entry)
    await step(page, 'echoes30').click()
    await expect.poll(() => card(saved(entry), 37)?.side).toBe('front')
    expect(card(saved(entry), 39, 'Mapa')).toMatchObject({ spot: 'Ilha Não Visitada', monster: { hp: 6 } })
    await step(page, 'echoes37').click()
    await expect.poll(() => card(saved(entry), 38)?.side).toBe('front')
    expect(card(saved(entry), 40, 'Mapa')).toMatchObject({ spot: 'Docas do Rio', monster: { hp: 6 } })
    await button(modal(page), 'close').click()
    await press(button(page.locator('#top'), 'stat', 'board|Perdição|1'))
    await finale(page, entry, 'Derrota', 38, 'Éons Estranhos Chegaram')
  })

  test('echoes31Attach · anexa a #35 sem expor o corte de vínculo antes de um encontro', async ({ page }) => {
    const entry = seed(echoes, game => {
      game.track.Pistas = 3
      game = chapter(game, 'echoes29')
      game.track.Pistas = 2
      game.players[0].stats.Espólios = 1
      game.scenarioMarkers = 3
      game.scenarioState.setAsideLinks = [35]
      return game
    })
    await resume(page, entry)
    await step(page, 'echoes31Attach').click()
    await expect.poll(() => saved(entry).scenarioState.attachedLinks).toEqual([35])
    expect(saved(entry).track.Pistas).toBe(0)
    await expect(step(page, 'echoesLinkTest:35')).toHaveCount(0)
  })

  test('echoesLinkTest · após resolver encontro na Universidade, testa o vínculo #35 com espólio sem gastar ação', async ({ page }) => {
    const entry = seed(echoes, game => {
      game.track.Pistas = 3
      game = chapter(game, 'echoes29')
      game.track.Pistas = 2
      game.players[0].stats.Espólios = 1
      game.scenarioMarkers = 3
      game.scenarioState.setAsideLinks = [35]
      game = chapter(game, 'echoes31Attach')
      game.phase = 2
      game.table.push({ id: 'enc-35', key: game.piles.universidade_do_miskatonic[0], owner: 0, zone: 'Mão', side: 'front', encounter: 'Observatório' })
      game = apply(game, 0, { a: 'card', id: 'enc-35', op: 'discard', abandon: true })
      return game
    })
    await resume(page, entry)
    await modal(page).locator('#chapterLoot').fill('1')
    const hits = await rollChapter(page, entry, 'echoesLinkTest:35', 35, 'Determinação', -1)
    const game = saved(entry)
    expect(game.players[0].stats.Espólios).toBe(0)
    expect(game.players[0].used).not.toContain('Carta 35')
    expect(game.scenarioMarkers).toBe(hits ? 4 : 3)
    expect(game.scenarioState.attachedLinks).toEqual(hits ? [] : [35])
    expect(card(game, 36)?.side ?? null).toBe(hits ? 'front' : null)
  })

  test('echoes36Close · a #36 testa o fechamento do portal nas Docas', async ({ page }) => {
    const entry = seed(echoes, game => {
      game.track.Pistas = 3
      game = chapter(game, 'echoes29')
      game.scenarioState.setAsideLinks = [35]
      game = chapter(game, 'echoes31Attach')
      game.scenarioMarkers = 3
      game.phase = 2
      game.table.push({ id: 'enc-35b', key: game.piles.universidade_do_miskatonic[0], owner: 0, zone: 'Mão', side: 'front', encounter: 'Observatório' })
      game = apply(game, 0, { a: 'card', id: 'enc-35b', op: 'discard', abandon: true })
      game = chapter(game, 'echoesLinkTest', { number: 35 })
      game.roll.dice = [6]
      game.roll.hits = 1
      game = apply(game, 0, { a: 'resolve' })
      game.phase = 0
      game.players[0].spot = 'Docas do Rio'
      game.players[0].used = []
      return game
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'echoes36Close', 36, 'Conhecimento', -2)
    if (hits) await finale(page, entry, 'Vitória', 36, 'Dentro da Fenda')
    else {
      expect(saved(entry).status).toBe('game')
      expect(card(saved(entry), 36)?.side).toBe('front')
      await expect(page.locator('#notice')).toContainText('não conseguiu fechar o portal')
    }
  })
})
