import { press } from './menus.js'
import { test, expect } from 'playwright/test'
import { readFileSync } from 'node:fs'
import { apply, view } from '../server/engine.js'
import { button, card, chapter, finale, modal, openCodex, resume, rollChapter, saved, seed, step } from './cenarios-codice-fixtures.js'

const shots = 'shots_in_the_dark'
const silence = 'silence_of_tsathoggua'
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

function allyInFortress(game, side, spot) {
  archive(game, 44, side)
  archive(game, 45, side)
  game.players[0].spot = spot
  game.players[0].condition = 'Abençoado'
  return game
}

function rivalFromReserve(game, rival, tts, onlyRival = false) {
  const pool = game.scenarioState[rival]
  const index = pool.findIndex(key => key.endsWith('-' + tts))
  expect(index).toBeGreaterThanOrEqual(0)
  const [key] = pool.splice(index, 1)
  if (onlyRival) {
    const rivals = view(game, 0).table.filter(enemy => enemy.monster?.[rival])
    for (const enemy of rivals) pool.push(byId(game, enemy.id).key)
    game.table = game.table.filter(item => !rivals.some(enemy => enemy.id === item.id))
  }
  game.table.push({
    id: 'rival-escolhido', key, zone: 'Mapa', owner: null, spot: 'Armazém',
    damage: 0, angle: 0, side: 'front', engaged: null, exhausted: true,
  })
}

test.describe('Noites · Tiros na Escuridão', () => {
  for (const alliance of [
    { side: 'front', spot: 'Docas do Rio', rival: 'obannion', tts: 24300 },
    { side: 'back', spot: 'La Bella Luna', rival: 'sheldon', tts: 23600 },
  ]) {
    test('shots44Action · contato e alvo rival em ' + alliance.spot, async ({ page }) => {
      const entry = seed(shots, game => {
        allyInFortress(game, alliance.side, alliance.spot)
        rivalFromReserve(game, alliance.rival, alliance.tts, true)
      })
      const before = saved(entry)
      await resume(page, entry)
      await modal(page).locator('#shotsTarget').selectOption('rival-escolhido')
      const hits = await rollChapter(page, entry, 'shots44Action', 44, 'Influência', 0)
      const after = saved(entry)
      expect(byId(after, 'rival-escolhido').damage).toBe(hits ? 2 : 0)
      expect(after.players[0].stats.Dinheiro).toBe(before.players[0].stats.Dinheiro + Number(hits > 0 && alliance.side === 'front'))
      if (hits && alliance.side === 'back') {
        await choose(page, 'Concentrar Observação')
        await expect.poll(() => saved(entry).players[0].focus).toContain('Observação')
      }
    })
  }

  test('shots44Action · conserva a escolha quando há dois alvos elegíveis', async ({ page }) => {
    const entry = seed(shots, game => {
      allyInFortress(game, 'front', 'Docas do Rio')
      rivalFromReserve(game, 'obannion', 24300)
    })
    await resume(page, entry)
    const target = modal(page).locator('#shotsTarget')
    await expect(target.locator('option')).toHaveCount(2)
    await target.selectOption('rival-escolhido')
    await step(page, 'shots44Action').click()
    await expect(modal(page).locator('h2')).toHaveText('Preparar · Carta 44')
    await button(modal(page), 'throw').click()
    const rolled = await rolledTest(page, entry, 'Carta 44', 'Influência')
    expect(rolled.test.id).toBe('rival-escolhido')
  })

  test('shots45DoubleCross · a proposta usa Influência −1 e pode abrir a #46', async ({ page }) => {
    const entry = seed(shots, game => allyInFortress(game, 'front', 'La Bella Luna'))
    const before = saved(entry)
    const reserve = [...before.scenarioState.obannion, ...before.scenarioState.sheldon]
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'shots45DoubleCross', 45, 'Influência', -1)
    const after = saved(entry)
    if (hits) {
      expect(card(after, 46)?.side).toBe('front')
      expect(card(after, 44)).toBeUndefined()
      expect(card(after, 45)).toBeUndefined()
      expect(after.piles.monstros).toEqual(expect.arrayContaining(reserve))
      expect(after.scenarioState).toMatchObject({ obannion: [], sheldon: [] })
    } else {
      expect(card(after, 46)).toBeUndefined()
      expect(card(after, 45)?.side).toBe('front')
      expect(after.scenarioState.obannion).toEqual(before.scenarioState.obannion)
      expect(after.scenarioState.sheldon).toEqual(before.scenarioState.sheldon)
    }
  })

  test('shots46Pacify · descarta apenas perdição ou humanos do espaço', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 46)
      game.tokens = game.tokens.filter(token => token.type !== 'Perdição')
      game.tokens.push({ id: 'perdicao-46', type: 'Perdição', spot: 'Estação Ferroviária', angle: 0 })
      game.tokens.push({ id: 'perdicao-fora', type: 'Perdição', spot: 'Caverna Negra', angle: 0 })
      game.players[0].spot = 'Estação Ferroviária'
      game.players[0].condition = 'Abençoado'
      for (const enemy of game.table.filter(item => item.zone === 'Mapa')) enemy.exhausted = true
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'shots46Pacify', 46, 'Influência', 0)
    if (hits) {
      const question = saved(entry).question
      expect(question.options.map(([id]) => id)).toEqual([
        'tok:perdicao-46', expect.stringMatching(/^mon:/), 'done',
      ])
      await choose(page, /Perdição em Estação Ferroviária/)
      await expect.poll(() => saved(entry).tokens.some(token => token.id === 'perdicao-46')).toBe(false)
      if (hits > 1) {
        const [option, selected] = question.options.find(([id]) => id.startsWith('mon:'))
        const monsterId = option.slice(4)
        const enemy = byId(saved(entry), monsterId)
        await choose(page, selected)
        await expect.poll(() => byId(saved(entry), monsterId) ?? null).toBeNull()
        expect(saved(entry).piles.monstros).toContain(enemy.key)
      }
    } else expect(saved(entry).tokens.some(token => token.id === 'perdicao-46')).toBe(true)
    expect(saved(entry).tokens.some(token => token.id === 'perdicao-fora')).toBe(true)
    expect(saved(entry).question ?? null).toBeNull()
  })

  test('Carta 46 · dois sucessos permitem retirar perdição e um humano sem derrotá-lo', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 46)
      game.tokens = game.tokens.filter(token => token.type !== 'Perdição')
      game.tokens.push({ id: 'perdicao-dupla', type: 'Perdição', spot: 'Estação Ferroviária', angle: 0 })
      game.players[0].spot = 'Estação Ferroviária'
      for (const enemy of game.table.filter(item => item.zone === 'Mapa')) enemy.exhausted = true
      return fixedRoll(chapter(game, 'shots46Pacify'), [6, 6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await choose(page, 'Perdição em Estação Ferroviária')
    await expect.poll(() => saved(entry).tokens.some(token => token.id === 'perdicao-dupla')).toBe(false)
    const [key, label] = saved(entry).question.options.find(([option]) => option.startsWith('mon:'))
    const enemy = byId(saved(entry), key.slice(4))
    await choose(page, label)
    await expect.poll(() => byId(saved(entry), enemy.id) ?? null).toBeNull()
    expect(saved(entry).piles.monstros).toContain(enemy.key)
    expect(saved(entry).players[0].stats.Espólios).toBe(0)
  })

  test('shots46BackTest · a mesa aplica o equilíbrio ou sofre as perdas', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 46, 'back')
      game.scenarioState.gangDamage = 1
      game.scenarioState.gangHorror = 0
    })
    const before = saved(entry).players[0].stats
    await resume(page, entry)
    await step(page, 'shots46BackTest').click()
    const rolled = await rolledTest(page, entry, 'Carta 46 · Verso', 'Influência')
    await resolveRoll(page, entry)
    if (!rolled.roll.hits) {
      const allocation = button(modal(page), 'allocate')
      if (saved(entry).question?.type === 'harm') await allocation.click()
      await expect.poll(() => saved(entry).players[0].stats.Sanidade).toBe(before.Sanidade - 1)
      expect(saved(entry).players[0].stats.Vida).toBe(before.Vida - 1)
    }
    const game = saved(entry)
    expect(game.scenarioState.gangDamage).toBe(0)
    expect(game.scenarioState.gangHorror).toBe(0)
    expect(Boolean(game.scenarioState.whiteMarker46)).toBe(!rolled.roll.hits)
    expect(card(game, 46)?.side).toBe('front')
  })

  test('shots51Flip → shots51Back · limiares de quatro e seis pistas', async ({ page }) => {
    const entry = seed(shots, game => {
      game.track.Pistas = 3
      game = chapter(game, 'shots41Flip')
      return game
    })
    await resume(page, entry)
    await expect(step(page, 'shots51Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await openCodex(page)
    const blanks = mythCount(saved(entry), 6)
    await step(page, 'shots51Flip').click()
    await expect.poll(() => card(saved(entry), 51)?.side).toBe('back')
    expect(mythCount(saved(entry), 6)).toBe(blanks + 1)
    await expect(step(page, 'shots51Back')).toHaveCount(0)
    await button(modal(page), 'close').click()
    for (const count of [5, 6]) {
      await stat(page, 'Pistas')
      await expect.poll(() => saved(entry).track.Pistas).toBe(count)
    }
    await openCodex(page)
    await step(page, 'shots51Back').click()
    await expect.poll(() => card(saved(entry), 50)?.side).toBe('front')
    expect(card(saved(entry), 51)).toBeUndefined()
    expect(saved(entry).track.Pistas).toBe(6)
  })

  test('shots50Break · bônus da aliança e aplicação do resultado em uma fortaleza', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 50)
      archive(game, 46)
      game.players[0].spot = 'Docas do Rio'
      game.track.Pistas = 5
    })
    await resume(page, entry)
    const hits = await rollChapter(page, entry, 'shots50Break', 50, 'Determinação', 0)
    expect(saved(entry).track.Pistas).toBe(5 - hits)
    expect(saved(entry).scenarioState.strongholdClues?.sheldon || 0).toBe(hits)
  })

  test('shots50Break · aplicar dois sucessos completa a paz nas duas fortalezas', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 50)
      game.players[0].spot = 'La Bella Luna'
      game.track.Pistas = 5
      game.scenarioState.strongholdClues = { obannion: 3, sheldon: 4 }
      return fixedRoll(chapter(game, 'shots50Break'), [6, 6])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await expect(modal(page).locator('h2')).toHaveText('Teste · Carta 50')
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 50, 'Paz entre as Gangues')
    expect(saved(entry).scenarioState.strongholdClues).toEqual({ obannion: 5, sheldon: 4 })
    expect(saved(entry).track.Pistas).toBe(3)
  })

  test('a última perdição abre a derrota no verso da carta 52', async ({ page }) => {
    const entry = seed(shots, game => {
      archive(game, 52)
      game.track.Perdição = 11
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await finale(page, entry, 'Derrota', 52, 'O Faminto Cruel')
  })
})

const sites54 = ['Caverna Negra', 'Prédio de Ciências', 'Ilha Não Visitada']
const colors54 = ['Verde', 'Azul', 'Vermelho']
const tokens54 = game => game.tokens.filter(token => token.chapter === 54)

function hiddenMarkers(game) {
  game.track.Pistas = 4
  return chapter(game, 'silence54Flip')
}

function startDevice(game, number) {
  archive(game, number)
  game.players[0].spot = number === 55 ? 'Gazeta de Arkham' : 'A Vedra Botica de Magia'
  const district = number === 55 ? 'zona_norte' : 'cidade_alta'
  game.tokens.push({ id: 'dispositivo', type: number === 55 ? 'Verde' : 'Azul', deviceNb: district, spot: district, angle: 0 })
  game.track.Pistas = 4
  game.scenarioMarkers = 1
  return game
}

test.describe('Noites · O Silêncio de Tsathoggua', () => {
  test('silence54Flip · duas pistas colocam três marcadores sem revelar as cores', async ({ page }) => {
    const entry = seed(silence, game => { game.track.Pistas = 1 })
    await resume(page, entry)
    await expect(step(page, 'silence54Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Pistas')
    await openCodex(page)
    await step(page, 'silence54Flip').click()
    await expect.poll(() => card(saved(entry), 54)?.side).toBe('back')
    const game = saved(entry)
    expect(tokens54(game).map(token => token.spot)).toEqual(sites54)
    expect(tokens54(game).map(token => token.secret)).toEqual(expect.arrayContaining(colors54))
    expect(tokens54(view(game, 0)).every(token => token.type === 'Oculto' && !token.secret)).toBe(true)
    expect(game.track.Pistas).toBe(2)
    await expect(modal(page).locator('.objective')).toContainText('Marcadores ocultos (#54)')
  })

  for (const color of colors54) {
    test('silence54Reveal · marcador ' + color, async ({ page }) => {
      const entry = seed(silence, game => {
        game = hiddenMarkers(game)
        if (color === 'Azul') {
          const green = tokens54(game).find(token => token.secret === 'Verde')
          game.players[0].spot = green.spot
          game = chapter(game, 'silence54Reveal', { id: green.id })
          game.players[0].used = []
        }
        game.players[0].spot = tokens54(game).find(token => token.secret === color).spot
        return game
      })
      const token = tokens54(saved(entry)).find(marker => marker.secret === color)
      await resume(page, entry)
      await step(page, 'silence54Reveal:' + token.id).click()
      await expect.poll(() => saved(entry).scenarioState.revealed54).toContain(color)
      const game = saved(entry)
      expect(game.players[0].used).toContain('Carta 54')
      if (color === 'Vermelho') {
        expect(tokens54(game).some(marker => marker.id === token.id)).toBe(false)
        expect(card(game, 54)?.side).toBe('back')
      } else {
        const number = color === 'Verde' ? 55 : 56
        const district = color === 'Verde' ? 'zona_norte' : 'cidade_alta'
        expect(tokens54(game).find(marker => marker.id === token.id)).toMatchObject({ type: color, spot: district, deviceNb: district })
        expect(card(game, number)?.side).toBe('front')
        if (color === 'Azul') {
          expect(card(game, 54)).toBeUndefined()
          expect(tokens54(game).some(marker => marker.type === 'Oculto')).toBe(false)
        }
      }
    })
  }

  for (const [number, skill, deck, tts] of [[55, 'Observação', 'zona_norte', 963500], [56, 'Determinação', 'cidade_alta', 101100]]) {
    test('silenceDeviceTest · ' + number + ' usa ' + skill + ' pós-encontro e custa duas pistas no sucesso', async ({ page }) => {
      const entry = seed(silence, game => {
        startDevice(game, number)
        game.phase = 2
        game.players[0].encounter = true
        const pile = game.piles[deck]
        const index = pile.findIndex(key => cards[key]?.tts === tts || key.endsWith('-' + tts))
        expect(index).toBeGreaterThanOrEqual(0)
        const [key] = pile.splice(index, 1)
        game.table.push({
          id: 'encontro-' + number, key, zone: 'Mão', owner: 0, side: 'front',
          encounter: game.players[0].spot, angle: 0, damage: 0,
        })
      })
      await resume(page, entry)
      await button(modal(page), 'close').click()
      await press(button(page.locator('.game'), 'encounter'))
      await button(modal(page), 'story', 'encontro-' + number).click()
      await button(modal(page), 'storyChoice', 'skip').click()
      await expect(modal(page).locator('h2')).toContainText('Carta ' + number + ' · testar ' + skill)
      await choose(page, 'Testar ' + skill)
      const rolled = await rolledTest(page, entry, 'Carta ' + number, skill)
      expect(rolled.track.Pistas).toBe(4)
      await resolveRoll(page, entry)
      const game = saved(entry)
      expect(game.track.Pistas).toBe(rolled.roll.hits ? 2 : 4)
      expect(game.scenarioMarkers).toBe(rolled.roll.hits ? 2 : 1)
      expect(game.tokens.some(token => token.id === 'dispositivo')).toBe(!rolled.roll.hits)
      expect(card(game, 57)?.side ?? null).toBe(rolled.roll.hits ? 'front' : null)
      expect(card(game, number)?.side ?? null).toBe(rolled.roll.hits ? null : 'front')
    })
  }

  test('o dispositivo #55 exige o fim do encontro indicado pelo cérebro do jogo', async ({ page }) => {
    const entry = seed(silence, game => startDevice(game, 55))
    expect(saved(entry).phase).toBe(0)
    expect(saved(entry).players[0].encounter).toBe(false)
    await resume(page, entry)
    await expect(step(page, 'silenceDevice:55')).toHaveCount(0, { timeout: 1000 })
  })

  test('o encontro guiado na Cidade Alta oferece o teste da carta 56 no fim', async ({ page }) => {
    const entry = seed(silence, game => {
      startDevice(game, 56)
      game.phase = 2
      game.players[0].encounter = true
      const pile = game.piles.cidade_alta
      const index = pile.findIndex(key => cards[key]?.tts === 101100 || key.endsWith('-101100'))
      expect(index).toBeGreaterThanOrEqual(0)
      const [key] = pile.splice(index, 1)
      game.table.push({
        id: 'encontro-cidade-alta', key, zone: 'Mão', owner: 0, side: 'front',
        encounter: game.players[0].spot, angle: 0, damage: 0,
      })
    })
    await resume(page, entry)
    await button(modal(page), 'close').click()
    await press(button(page.locator('.game'), 'encounter'))
    await button(modal(page), 'story', 'encontro-cidade-alta').click()
    await expect(modal(page).locator('.spellItem')).toHaveCount(3)
    await button(modal(page), 'storyChoice', 'skip').click()
    await expect(modal(page).locator('h2')).toContainText('Carta 56 · testar Determinação')
    expect(saved(entry).receipts[0].spot).toBe('A Vedra Botica de Magia')
    await choose(page, 'Testar Determinação')
    const rolled = await rolledTest(page, entry, 'Carta 56', 'Determinação')
    await resolveRoll(page, entry)
    expect(saved(entry).track.Pistas).toBe(rolled.roll.hits ? 2 : 4)
  })

  test('silence57Test · rejeita custo zero e rola um dado por pista gasta', async ({ page }) => {
    const entry = seed(silence, game => {
      archive(game, 57)
      game.players[0].spot = 'Prédio de Ciências'
      game.scenarioMarkers = 3
      game.track.Pistas = 4
    })
    await resume(page, entry)
    const clues = modal(page).locator('#silenceClues')
    await clues.fill('0')
    await step(page, 'silence57Test').click()
    await expect(page.locator('#notice')).toContainText('Escolha de 1 até 4 pista(s)')
    expect(saved(entry).track.Pistas).toBe(4)
    expect(saved(entry).test).toBeNull()
    await clues.fill('3')
    await step(page, 'silence57Test').click()
    const rolled = await rolledTest(page, entry, 'Carta 57', 'Livre')
    expect(rolled.roll.dice).toHaveLength(3)
    expect(rolled.track.Pistas).toBe(1)
    await resolveRoll(page, entry)
    expect(saved(entry).scenarioMarkers).toBe(rolled.roll.hits ? 4 : 3)
  })

  test('a ciência alienígena encerra a partida com o quinto marcador', async ({ page }) => {
    const entry = seed(silence, game => {
      archive(game, 57)
      game.players[0].spot = 'Prédio de Ciências'
      game.scenarioMarkers = 4
      game.track.Pistas = 3
      return fixedRoll(chapter(game, 'silence57Test', { clues: 2 }), [6, 1])
    })
    await resume(page, entry)
    await openPreparedRoll(page)
    await resolveRoll(page, entry)
    await finale(page, entry, 'Vitória', 57, 'O Amanhecer sobre Arkham')
    expect(saved(entry).scenarioMarkers).toBe(5)
  })

  test('silence59Flip · desperta Tsathoggua, troca o Mito e reinicia a perdição', async ({ page }) => {
    const entry = seed(silence, game => {
      game.track.Perdição = 2
      game = chapter(game, 'silence53Flip')
      game.track.Perdição = 5
      game = chapter(game, 'silence53Spawn59')
      game.track.Perdição = 8
      game.scenarioMarkers = 2
      return game
    })
    const before = saved(entry)
    await resume(page, entry)
    await expect(page.locator('#world canvas')).toHaveAttribute('data-tiles', '9')
    await expect(step(page, 'silence59Flip')).toHaveCount(0)
    await button(modal(page), 'close').click()
    await stat(page, 'Perdição')
    await openCodex(page)
    await step(page, 'silence59Flip').click()
    await expect.poll(() => card(saved(entry), 58)?.side).toBe('front')
    const game = saved(entry)
    expect(card(game, 59)).toBeUndefined()
    expect(card(game, 60, 'Mapa')).toMatchObject({
      spot: 'Botica de Curiosidades', damage: 4, monster: { hp: 12, remaining: 8 },
    })
    expect(game.table.some(item => item.spot === 'Morro do Carrasco' && item.whiteMarker && /24500|24900/.test(item.key))).toBe(true)
    expect(game.track.Perdição).toBe(0)
    expect(mythCount(game, 6)).toBe(mythCount(before, 6) - 1)
    expect(mythCount(game, 0)).toBe(mythCount(before, 0) + 1)
    await expect(modal(page).locator('.objective')).toContainText('bridge_2')
    await page.screenshot({ path: test.info().outputPath('despertar.png') })
  })
})
