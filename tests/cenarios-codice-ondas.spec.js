import { press } from './menus.js'
import { test, expect } from 'playwright/test'
import { readFileSync } from 'node:fs'
import { view } from '../server/engine.js'
import { mapOf } from '../server/scenario.js'
import { catalog } from '../server/engine.js'
import { EPIC_TTS } from '../server/scenarios-data.js'
import { button, card, chapter, finale, modal, openCodex, resume, rollChapter, saved, seed, step } from './cenarios-codice-fixtures.js'

const tyrants = 'tyrants_of_ruin'
const pale = 'the_pale_lantern'
const ithaqua = 'ithaquas_children'
const rlyeh = 'dreams_of_rlyeh'
const { cards } = JSON.parse(readFileSync('private/game.json', 'utf8'))
const mythCount = (game, id) => [...game.bag, ...game.drawn].filter(token => token === id).length
const byId = (game, id) => game.table.find(item => item.id === id)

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

function addHandArchive(game, number) {
  const pile = game.piles.arquivo
  const index = pile.findIndex(key => cards[key]?.name === String(number))
  expect(index, 'Carta ' + number + ' no arquivo').toBeGreaterThanOrEqual(0)
  const [key] = pile.splice(index, 1)
  game.table.push({ key, id: 'hand-' + number, zone: 'Mão', owner: 0, side: 'front', angle: 0, damage: 0 })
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

function fixedRoll(game, dice) {
  game.roll.dice = dice
  game.roll.hits = dice.filter(face => face >= game.roll.threshold).length
  return game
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

test.describe('Ondas Tenebrosas · Tiranos da Ruína', () => {
  test('tyrants62Flip · quatro perdições viram #62 para Canto da Sereia', async ({ page }) => {
    const entry = seed(tyrants, game => { game.track.Perdição = 3 })
    await resume(page, entry)
    await expect(step(page, 'tyrants62Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'tyrants62Flip').click()
    await expect.poll(() => card(saved(entry), 62)?.side).toBe('back')
  })

  test('tyrants62Spawn73 · oito perdições invocam Dagon e Hidra no Recife e #72/#73', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 62, 'back')
      game.track.Perdição = 7
    })
    await resume(page, entry)
    await expect(step(page, 'tyrants62Spawn73')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'tyrants62Spawn73').click()
    await expect.poll(() => card(saved(entry), 72)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 73)?.side).toBe('back')
    expect(card(after, 62)).toBeUndefined()
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[74] && c.spot === 'Recife do Diabo')).toBe(true)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[75] && c.spot === 'Recife do Diabo')).toBe(true)
    await page.screenshot({ path: test.info().outputPath('dagon-hidra.png') })
  })

  test('tyrants72 · décima segunda perdição abre derrota no verso da carta 72', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 72, 'front')
      archive(game, 73, 'back')
      game.track.Perdição = 11
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 72, 'Eles se Alimentam; Eles se Erguem')
  })

  test('tyrants64Investigate · entrega relíquia (#68–#70), adiciona #65 e vira #64 na terceira', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 64, 'front')
      game.scenarioState.investigationDeck = [68]
      game.scenarioState.relicsRevealed = 2
      game.players[0].spot = 'Hospedaria Gilman'
      game.tokens.push({ id: 'rt-1', type: 'Branco', tyrantsRoute: true, faceUp: true, spot: 'Hospedaria Gilman', angle: 0 })
    })
    const beforeBlank = mythCount(saved(entry), 6)
    await resume(page, entry)
    await step(page, 'tyrants64Investigate').click()
    await expect.poll(() => saved(entry).scenarioState.relicsRevealed).toBe(3)
    const after = saved(entry)
    expect(card(after, 65)?.side).toBe('front')
    expect(card(after, 64)?.side).toBe('back')
    expect(after.table.some(c => c.owner === 0 && cards[c.key]?.name === '68')).toBe(true)
    expect(after.tokens.filter(t => t.tyrantsRoute)).toHaveLength(0)
    expect(mythCount(after, 6)).toBe(beforeBlank + 1)
  })

  test('tyrants65Choose · descarta relíquia e invoca Pai Dagon (#74) com carta #66', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 65, 'front')
      addHandArchive(game, 68)
    })
    await resume(page, entry)
    await step(page, 'tyrants65Choose:74').click()
    await expect.poll(() => card(saved(entry), 66)?.side).toBe('front')
    const after = saved(entry)
    expect(after.table.some(c => c.owner === 0 && cards[c.key]?.name === '68')).toBe(false)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[74] && c.spot === 'Recife do Diabo')).toBe(true)
  })

  test('tyrants65Return · devolve #65 ao arquivo quando há menos de três relíquias', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 65, 'front')
      game.scenarioState.relicsRevealed = 1
    })
    await resume(page, entry)
    await step(page, 'tyrants65Return').click()
    await expect.poll(() => card(saved(entry), 65) ?? null).toBeNull()
  })

  test('tyrantsDamageEpic · botão do Códice aparece para Pai Dagon (#74) e gasta uma pista', async ({ page }) => {
    const entry = seed(tyrants, game => {
      archive(game, 66, 'front')
      addEpic(game, 74, 'Recife do Diabo')
      game.track.Pistas = 3
    })
    await resume(page, entry)
    await expect(step(page, 'tyrantsDamageEpic')).toBeVisible({ timeout: 2000 })
    await step(page, 'tyrantsDamageEpic').click()
    await expect.poll(() => saved(entry).track.Pistas).toBe(2)
    expect(byId(saved(entry), 'epic-74').damage).toBe(1)
  })
})

test.describe('Ondas Tenebrosas · A Lanterna Fria', () => {
  test('pale76Doom · quatro perdições adicionam #84 e arquivam #76', async ({ page }) => {
    const entry = seed(pale, game => { game.track.Perdição = 3 })
    await resume(page, entry)
    await expect(step(page, 'pale76Doom')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'pale76Doom').click()
    await expect.poll(() => card(saved(entry), 84)?.side).toBe('front')
    expect(card(saved(entry), 76)).toBeUndefined()
  })

  test('pale77Action · clique real no Colégio Hall inicia Influência e seis sucessos viram #77', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 77, 'front')
      game.players[0].spot = 'Colégio Hall'
      game.players[0].condition = 'Abençoado'
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'pale77Action', 77, 'Influência', 0)
    expect(card(saved(entry), 77)?.side).toBe(hits >= 6 ? 'back' : 'front')
  })

  test('pale77Action · seis sucessos viram #77 para Regalias de Membro', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 77, 'front')
      game.players[0].spot = 'Colégio Hall'
      return fixedRoll(chapter(game, 'pale77Action'), [6, 6, 6, 6, 6, 6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    expect(card(saved(entry), 77)?.side).toBe('back')
  })

  test('pale77BackAction · gasta duas pistas, dispara explosão e adiciona #79 e #82', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 77, 'back')
      game.track.Pistas = 2
    })
    await resume(page, entry)
    await step(page, 'pale77BackAction').click()
    await expect.poll(() => card(saved(entry), 79)?.side).toBe('front')
    expect(card(saved(entry), 82)?.side).toBe('front')
    expect(card(saved(entry), 77)).toBeUndefined()
    expect(saved(entry).track.Pistas).toBe(0)
  })

  test('pale78Action · clique real no espaço instável inicia Observação −1', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 78, 'front')
      game.players[0].spot = view(game, 0).unstable[0]
      game.track.Pistas = 3
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'pale78Action', 78, 'Observação', -1)
    if (hits) expect(card(saved(entry), 78)?.side).toBe('back')
  })

  test('pale84Flip → pale84Spawn85 · limiares de duas pistas e oito perdições', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 84, 'front')
      game.track.Pistas = 1
      game.track.Perdição = 7
    })
    const beforeDoomBag = mythCount(saved(entry), 0)
    await resume(page, entry)
    await expect(step(page, 'pale84Flip')).toHaveCount(0)
    await expect(step(page, 'pale84Spawn85')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'pale84Flip').click()
    await expect.poll(() => card(saved(entry), 80)?.side).toBe('front')
    expect(card(saved(entry), 84)?.side).toBe('back')
    await step(page, 'pale84Spawn85').click()
    await expect.poll(() => card(saved(entry), 85)?.side).toBe('front')
    expect(card(saved(entry), 84)).toBeUndefined()
    expect(mythCount(saved(entry), 0)).toBe(beforeDoomBag + 2)
  })

  test('pale80Setup · quatro pistas no instável distribuem cinco marcadores ocultos (#81)', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 80, 'front')
      game.players[0].spot = view(game, 0).unstable[0]
      game.track.Pistas = 4
    })
    await resume(page, entry)
    await step(page, 'pale80Setup').click()
    await expect.poll(() => card(saved(entry), 81)?.side).toBe('front')
    const after = saved(entry)
    expect(after.track.Pistas).toBe(0)
    expect(card(after, 80)).toBeUndefined()
    expect(after.tokens.filter(t => t.chapter === 81)).toHaveLength(5)
    expect(view(after, 0).tokens.filter(t => t.chapter === 81).every(t => t.type === 'Oculto' && !t.secret)).toBe(true)
  })

  test('pale81Reveal · marcador Azul invoca Fera-Lunar, descarta demais e adiciona #82', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 81, 'front')
      game.tokens.push(
        { id: 'p81-blue', type: 'Oculto', chapter: 81, secret: 'Azul', spot: game.players[0].spot, angle: 0 },
        { id: 'p81-white', type: 'Oculto', chapter: 81, secret: 'Branco', spot: 'Colégio Hall', angle: 0 },
      )
    })
    await resume(page, entry)
    await step(page, 'pale81Reveal:p81-blue').click()
    await expect.poll(() => card(saved(entry), 82)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 81)?.side).toBe('back')
    expect(after.tokens.filter(t => t.chapter === 81)).toHaveLength(0)
  })

  test('pale82Steal · quatro sucessos roubam #90, invocam O Homem Exangue e adicionam #83', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 82, 'front')
      game.players[0].spot = 'Colégio Hall'
      return fixedRoll(chapter(game, 'pale82Steal'), [6, 6, 6, 6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    const after = saved(entry)
    expect(card(after, 83)?.side).toBe('front')
    expect(card(after, 82)).toBeUndefined()
    expect(after.table.some(c => c.owner === 0 && cards[c.key]?.name === '90')).toBe(true)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[89])).toBe(true)
  })

  test('pale82Steal · clique real inicia Observação −1 no Colégio Hall', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 82, 'front')
      game.players[0].spot = 'Colégio Hall'
    })
    await resume(page, entry)
    await rollChapter(page, entry, 'pale82Steal', 82, 'Observação', -1)
  })

  test('pale83Purify · terceira pista purifica A Lanterna Fria (#90) e abre vitória', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 83, 'front')
      addHandArchive(game, 90)
      game.scenarioState.clues90 = 2
      game.track.Pistas = 1
      return fixedRoll(chapter(game, 'pale83Purify'), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await expect.poll(() => saved(entry).status).toBe('Vitória')
    await expect(page.locator('#top .round')).toContainText('Vitória')
    const after = saved(entry)
    expect(after.ending).toBe('A Máscara Quebrada · verso da carta 90')
    expect(after.table.find(c => c.owner === 0 && cards[c.key]?.name === '90')?.side).toBe('back')
    await page.screenshot({ path: test.info().outputPath('desfecho.png') })
  })

  test('pale85Flip · doze perdições adicionam #86 e décima sexta abre derrota', async ({ page }) => {
    const entry = seed(pale, game => {
      archive(game, 85, 'front')
      archive(game, 83, 'front')
      game.scenarioState.clues90 = 1
      game.track.Perdição = 11
    })
    await resume(page, entry)
    await expect(step(page, 'pale85Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'pale85Flip').click()
    await expect.poll(() => card(saved(entry), 86)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 85)).toBeUndefined()
    expect(card(after, 83)).toBeUndefined()
    const boss = after.table.find(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[89])
    expect(boss?.damage).toBe(4)
    await button(modal(page), 'close').click()
    for (let n = 13; n <= 16; n++) await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 86, 'Levados')
  })

  test('pale88Choose · aposentar no Navio Branco derrota e arquiva #88', async ({ page }) => {
    const entry = seed(pale, game => { archive(game, 88, 'front') })
    await resume(page, entry)
    await step(page, 'pale88Choose:retire').click()
    await expect.poll(() => saved(entry).players[0].retired).toBe(true)
    expect(saved(entry).players[0].defeated).toBe(true)
    expect(card(saved(entry), 88)).toBeUndefined()
  })

  test('pale88Choose · Ajuda de Nodens vira #88 para o verso', async ({ page }) => {
    const entry = seed(pale, game => { archive(game, 88, 'front') })
    await resume(page, entry)
    await step(page, 'pale88Choose:nodens').click()
    await expect.poll(() => card(saved(entry), 88)?.side).toBe('back')
  })
})

test.describe('Ondas Tenebrosas · Filhos de Ithaqua', () => {
  test('ithaqua91Spawn103 · quatro perdições adicionam #103, Explosão e Terror no Mito', async ({ page }) => {
    const entry = seed(ithaqua, game => { game.track.Perdição = 3 })
    const beforeBurst = mythCount(saved(entry), 4)
    const beforeTerror = mythCount(saved(entry), 8)
    await resume(page, entry)
    await expect(step(page, 'ithaqua91Spawn103')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'ithaqua91Spawn103').click()
    await expect.poll(() => card(saved(entry), 103)?.side).toBe('front')
    expect(card(saved(entry), 91)).toBeUndefined()
    expect(mythCount(saved(entry), 4)).toBe(beforeBurst + 1)
    expect(mythCount(saved(entry), 8)).toBe(beforeTerror + 1)
  })

  test('ithaqua92Strike · gasta pista para causar dois danos em Wendigo (#104)', async ({ page }) => {
    const entry = seed(ithaqua, game => { game.track.Pistas = 3 })
    const wendigo = saved(entry).table.find(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[104])
    expect(wendigo).toBeTruthy()
    await resume(page, entry)
    await step(page, 'ithaqua92Strike').click()
    await expect.poll(() => saved(entry).track.Pistas).toBe(2)
    expect(byId(saved(entry), wendigo.id).damage).toBe(wendigo.damage + 2)
    expect(saved(entry).players[0].stats.Pistas).toBe(1)
  })

  test('ithaqua94Place · coloca marcador azul oculto em espaço selecionado sem investigador', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 94, 'front')
      game.track.Pistas = 2
    })
    const m = mapOf(saved(entry), catalog)
    const playerNb = m.spots[saved(entry).players[0].spot][2]
    const target = Object.keys(m.spots).find(sp => m.spots[sp][2] !== playerNb && m.locs[m.spots[sp][2]])
    await resume(page, entry)
    await step(page, 'ithaqua94Place').click()
    await page.locator('.mapLabels').getByRole('button',{name:target,exact:true}).click()
    await expect.poll(() => saved(entry).tokens.some(t => t.ithaquaColor === 'Azul' && t.spot === target)).toBe(true)
    expect(saved(entry).track.Pistas).toBe(1)
  })

  test('ithaqua95Place · clique real inicia Conhecimento −1 e sucesso põe marcador branco', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 95, 'front')
      game.track.Pistas = 2
      return fixedRoll(chapter(game, 'ithaqua95Place'), [6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    expect(saved(entry).track.Pistas).toBe(1)
    expect(saved(entry).tokens.some(t => t.ithaquaColor === 'Branco' && t.spot === saved(entry).players[0].spot)).toBe(true)
  })

  test('ithaqua95Place · clique real abre Preparar · Carta 95', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 95, 'front')
      game.track.Pistas = 2
    })
    await resume(page, entry)
    await rollChapter(page, entry, 'ithaqua95Place', 95, 'Conhecimento', -1)
  })

  test('ithaqua99Spawn · invoca Ithaqua (#105) no espaço do investigador', async ({ page }) => {
    const entry = seed(ithaqua, game => { archive(game, 99, 'front') })
    const spot = saved(entry).players[0].spot
    await resume(page, entry)
    await step(page, 'ithaqua99Spawn').click()
    await expect.poll(() => saved(entry).table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[105] && c.spot === spot)).toBe(true)
  })

  test('ithaqua101Place · cobre última vizinhança e vence em Protegendo o Vale (#101)', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 101, 'front')
      game.track.Pistas = 2
      const m = mapOf(game, catalog)
      const myNb = m.spots[game.players[0].spot][2]
      for (const nb of Object.keys(m.locs)) {
        if (nb === myNb) continue
        game.tokens.push({ id: 'w-' + nb, type: 'Branco', ithaquaColor: 'Branco', faceDown: false, spot: m.locs[nb][0], angle: 0 })
      }
    })
    await resume(page, entry)
    await step(page, 'ithaqua101Place').click()
    await finale(page, entry, 'Vitória', 101, 'Protegendo o Vale')
  })

  test('ithaqua103Resolve · menos de cinco recursos leva à derrota em #103', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 103, 'front')
      game.track.Perdição = 9
      game.track.Pistas = 1
    })
    await resume(page, entry)
    await expect(step(page, 'ithaqua103Resolve')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'ithaqua103Resolve').click()
    await finale(page, entry, 'Derrota', 103, 'Inverno sem Fim')
  })

  test('ithaqua103Resolve · cinco ou mais recursos abrem #102 (A Última Defesa) com Ithaqua', async ({ page }) => {
    const entry = seed(ithaqua, game => {
      archive(game, 103, 'front')
      game.track.Perdição = 10
      game.track.Pistas = 5
    })
    await resume(page, entry)
    await step(page, 'ithaqua103Resolve').click()
    await expect.poll(() => card(saved(entry), 102)?.side).toBe('front')
    const after = saved(entry)
    expect(card(after, 103)).toBeUndefined()
    expect(after.track.Pistas).toBe(0)
    expect(after.table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[105])).toBe(true)
    await page.screenshot({ path: test.info().outputPath('ithaqua-102.png') })
  })
})

test.describe("Ondas Tenebrosas · Sonhos de R'lyeh", () => {
  test('rlyeh106Flip · duas pistas viram #106 e distribuem marcadores brancos', async ({ page }) => {
    const entry = seed(rlyeh, game => { game.track.Pistas = 1 })
    await resume(page, entry)
    await expect(step(page, 'rlyeh106Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await openCodex(page)
    await step(page, 'rlyeh106Flip').click()
    await expect.poll(() => card(saved(entry), 106)?.side).toBe('back')
    expect(saved(entry).tokens.filter(t => t.rlyeh106).length).toBeGreaterThanOrEqual(4)
  })

  test('rlyeh106Investigate · descarta marcador branco e reduz baralho de investigações', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      archive(game, 106, 'back')
      game.scenarioState.investigationDeck = [117, 118, 119]
      game.tokens.push({ id: 'r106-tok', type: 'Branco', rlyeh106: true, spot: game.players[0].spot, angle: 0 })
    })
    await resume(page, entry)
    await step(page, 'rlyeh106Investigate').click()
    await expect.poll(() => saved(entry).tokens.some(t => t.id === 'r106-tok')).toBe(false)
    expect(saved(entry).scenarioState.investigationDeck).toHaveLength(2)
  })

  test('rlyeh108Flip · duas pistas sorteiam carta final (#109–#112) e arquivam #108', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      archive(game, 108, 'front')
      game.track.Pistas = 1
    })
    await resume(page, entry)
    await expect(step(page, 'rlyeh108Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await openCodex(page)
    await step(page, 'rlyeh108Flip').click()
    await expect.poll(() => card(saved(entry), 108) ?? null).toBeNull()
    const added = [109, 110, 111, 112].filter(n => card(saved(entry), n)?.side === 'front')
    expect(added).toHaveLength(1)
    expect(saved(entry).track.Pistas).toBe(0)
  })

  test('rlyeh109Spawn · invoca Cthulhu (#40) no Local do Ritual', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 109, 'front')
      game.players[0].spot = game.tokens.find(t => t.rlyehRitual).spot
      return game
    })
    await resume(page, entry)
    await step(page, 'rlyeh109Spawn').click()
    await expect.poll(() => saved(entry).table.some(c => c.zone === 'Mapa' && cards[c.key]?.tts === EPIC_TTS[40])).toBe(true)
    await page.screenshot({ path: test.info().outputPath('cthulhu.png') })
  })

  test('rlyeh110Call · clique real inicia Influência −2 e cinco sucessos vencem em #110', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 110, 'front')
      game.players[0].spot = game.tokens.find(t => t.rlyehTemple).spot
      return game
    })
    await resume(page, entry)
    await rollChapter(page, entry, 'rlyeh110Call', 110, 'Influência', -2)
  })

  test('rlyeh110Call · cinco sucessos concluem vitória em Pedindo Ajuda (#110)', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 110, 'front')
      game.players[0].spot = game.tokens.find(t => t.rlyehTemple).spot
      return fixedRoll(chapter(game, 'rlyeh110Call'), [6, 6, 6, 6, 6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 110, 'Pedindo Ajuda')
  })

  test('rlyeh110Call · gastar pistas da ficha do cenário soma sucessos e vence com 4+1', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 110, 'front')
      game.players[0].spot = game.tokens.find(t => t.rlyehTemple).spot
      game.track.Pistas = 3
      return fixedRoll(chapter(game, 'rlyeh110Call'), [6, 6, 6, 6, 1])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await modal(page).locator('#scenarioClues').fill('1')
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 110, 'Pedindo Ajuda')
    expect(saved(entry).track.Pistas).toBe(2)
  })

  test('rlyeh111Ward · protege último espaço da vizinhança do ritual e vence em #111', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 111, 'front')
      game.track.Pistas = 1
      const m = mapOf(game, catalog)
      const rit = game.tokens.find(t => t.rlyehRitual).spot
      const nb = m.spots[rit][2]
      const spots = m.locs[nb]
      game.players[0].spot = spots[0]
      game.tokens = game.tokens.filter(t => !(t.type === 'Perdição' && t.spot === spots[0]))
      for (const sp of spots.slice(1)) game.tokens.push({ id: 'w111-' + sp, type: 'Branco', rlyeh111: true, spot: sp, angle: 0 })
      return game
    })
    await resume(page, entry)
    await step(page, 'rlyeh111Ward').click()
    await finale(page, entry, 'Vitória', 111, 'Música sem Fim')
  })

  test('rlyeh112Plant · gasta duas pistas no Templo Cultista e planta bomba oculta', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      archive(game, 112, 'front')
      game.players[0].spot = game.tokens.find(t => t.rlyehTemple).spot
      game.track.Pistas = 2
      return game
    })
    await resume(page, entry)
    await step(page, 'rlyeh112Plant').click()
    await expect.poll(() => saved(entry).tokens.some(t => t.rlyehBomb)).toBe(true)
    expect(saved(entry).track.Pistas).toBe(0)
  })

  test('rlyeh113To116Hold · clique real aplica custo direto, abre teste final e contém ou derrota', async ({ page }) => {
    const entry = seed(rlyeh, game => {
      game.track.Perdição = 4
      game = chapter(game, 'rlyeh107Flip', { branch: 117 })
      game.track.Perdição = 7
      game = chapter(game, 'rlyehSpawnDoomCard')
      return game
    })
    const beforeSan = saved(entry).players[0].stats.Sanidade
    await resume(page, entry)
    await step(page, 'rlyeh113To116Hold').click()
    await allocateIfOpen(page)
    const rolled = await rolledTest(page, entry, 'Carta 113', 'Conhecimento')
    expect(rolled.players[0].stats.Sanidade).toBe(beforeSan - 2)
    await resolveRoll(page, entry)
    if (rolled.roll.hits > 0) {
      expect(saved(entry).scenarioState.rlyehBranchDoom).toBe(1)
      expect(saved(entry).track.Perdição).toBe(6)
    } else {
      await finale(page, entry, 'Derrota', 113, 'O Despertar de Cthulhu')
    }
  })
})
