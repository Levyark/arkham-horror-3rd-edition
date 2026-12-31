// Estatísticas completas da partida, temporização por fase/rodada/jogador e projeção sem vazamento.

const ZERO_FACES = () => [0, 0, 0, 0, 0, 0]
const ZERO_PHASES = () => [0, 0, 0, 0]

function makePlayerMetrics(p, seat) {
  return {
    seat,
    name: p?.name || `Jogador ${seat + 1}`,
    hero: p?.hero || null,
    heroesUsed: p?.hero ? [p.hero] : [],
    actions: {},
    spacesMoved: 0,
    spotsVisited: {},
    rolls: {
      total: 0, passed: 0, failed: 0, hits: 0,
      diceRolled: 0, faces: ZERO_FACES(), onesRolled: 0,
      rerolls: 0, rerolledDice: 0, savedByReroll: 0, extraHitsFromReroll: 0,
      blessed: 0, cursed: 0,
      currentPassStreak: 0, maxPassStreak: 0,
      currentFailStreak: 0, maxFailStreak: 0,
      bySkill: {},
    },
    combat: {
      monstersDefeated: 0, epicsDefeated: 0, monstersEvaded: 0,
      damageDealt: 0, monsterAttacks: 0,
      damageTaken: 0, horrorTaken: 0,
      damageAbsorbed: 0, horrorAbsorbed: 0,
      damagePrevented: 0, horrorPrevented: 0,
      damageHealed: 0, horrorHealed: 0,
      defeated: 0, retired: 0,
    },
    economy: {
      moneyGained: 0, moneySpent: 0,
      cluesGained: 0, cluesSpent: 0, cluesAnalysed: 0,
      lootGained: 0, lootSpent: 0,
      focusGained: 0, focusSpent: 0,
      itemsBought: 0, doomRemoved: 0,
      timesDelayed: 0, timesBlessed: 0, timesCursed: 0,
      encounters: 0, headlines: 0, mythDrawn: 0,
    },
    cards: {},
    abilities: {},
  }
}

export function createMetrics(g) {
  const players = (g?.players || []).map((p, seat) => makePlayerMetrics(p, seat))
  const spotsVisited = {}
  for (const pm of players) {
    const sp = g?.players?.[pm.seat]?.spot
    if (sp) {
      pm.spotsVisited[sp] = 1
      spotsVisited[sp] = (spotsVisited[sp] || 0) + 1
    }
  }
  return {
    version: 1,
    startedAt: null,
    endedAt: null,
    time: {
      byPhase: ZERO_PHASES(),
      byRound: {},
      byPlayer: {},
      pauseCount: 0,
      pausedMs: 0,
    },
    rolls: {
      total: 0, passed: 0, failed: 0, hits: 0,
      diceRolled: 0, faces: ZERO_FACES(), onesRolled: 0,
      rerolls: 0, rerolledDice: 0, savedByReroll: 0, extraHitsFromReroll: 0,
      blessed: 0, cursed: 0, blessLost: 0, curseCleared: 0,
      currentPassStreak: 0, maxPassStreak: 0,
      currentFailStreak: 0, maxFailStreak: 0,
      bestRoll: null,
      bySkill: {},
      byContext: {},
    },
    combat: {
      monstersSpawned: 0,
      monstersDefeated: 0,
      epicsDefeated: 0,
      monstersEvaded: 0,
      damageDealt: 0,
      biggestHit: null,
      monsterAttacks: 0,
      damageTaken: 0, horrorTaken: 0,
      damageAbsorbed: 0, horrorAbsorbed: 0,
      damagePrevented: 0, horrorPrevented: 0,
      damageHealed: 0, horrorHealed: 0,
      investigatorsDefeated: 0,
      investigatorsRetired: 0,
      byMonster: {},
    },
    board: {
      doomPlaced: 0, doomRemoved: 0, doomRemovedByWard: 0,
      scenarioDoom: 0,
      anomaliesOpened: 0, anomaliesClosed: 0,
      portalBursts: 0,
      terrorPlaced: 0,
      cluesSpawned: 0, cluesCollected: 0, cluesAnalysed: 0,
      reckonings: 0,
      codexAdded: 0, codexFlipped: 0,
      peakMapDoom: 0, peakMonsters: 0,
      spotsVisited,
    },
    myth: {
      total: 0,
      reshuffles: 0,
      byType: {},
    },
    encounters: {
      total: 0,
      headlines: 0,
      rumors: 0,
      manualContinuations: 0,
      byDeck: {},
    },
    actions: {},
    table: {
      commands: 0,
      undos: 0,
      manualExceptions: 0,
      chatMessages: 0,
      itemsBought: 0,
      moneySpentInShop: 0,
      trades: 0,
      turnYields: 0,
    },
    players,
  }
}

export function ensureMetrics(g) {
  if (!g || g.status === 'lobby') return null
  if (!g.metrics) g.metrics = createMetrics(g)
  const m = g.metrics
  m.time ??= { byPhase: ZERO_PHASES(), byRound: {}, byPlayer: {}, pauseCount: 0, pausedMs: 0 }
  if (!Array.isArray(m.time.byPhase) || m.time.byPhase.length !== 4) m.time.byPhase = ZERO_PHASES()
  m.time.byRound ??= {}
  m.time.byPlayer ??= {}
  m.players ??= []
  for (let i = 0; i < (g.players?.length || 0); i++) {
    const p = g.players[i]
    if (!m.players[i]) m.players[i] = makePlayerMetrics(p, i)
    const pm = m.players[i]
    pm.name = p.name
    pm.hero = p.hero
    if (p.hero && !pm.heroesUsed.includes(p.hero)) pm.heroesUsed.push(p.hero)
  }
  return m
}

function playerOf(g, i) {
  const m = ensureMetrics(g)
  if (!m || !Number.isInteger(i) || i < 0 || i >= m.players.length) return null
  return m.players[i]
}

const bump = (obj, key, delta = 1) => {
  if (!key) return
  obj[key] = (obj[key] || 0) + delta
}

export function accrueTime(prevGame, targetGame, dt) {
  if (!dt || dt <= 0 || prevGame?.status !== 'game' || prevGame?.paused) return
  const m = ensureMetrics(targetGame)
  if (!m) return
  const phase = Number.isInteger(prevGame.phase) && prevGame.phase >= 0 && prevGame.phase < 4 ? prevGame.phase : 0
  const roundKey = String(prevGame.round || 1)
  m.time.byPhase[phase] = (m.time.byPhase[phase] || 0) + dt
  const r = m.time.byRound[roundKey] || (m.time.byRound[roundKey] = { total: 0, phases: ZERO_PHASES() })
  r.total += dt
  r.phases[phase] = (r.phases[phase] || 0) + dt
  if (phase !== 1 && Number.isInteger(prevGame.turn)) {
    const pk = String(prevGame.turn)
    const pt = m.time.byPlayer[pk] || (m.time.byPlayer[pk] = { total: 0, phases: ZERO_PHASES() })
    pt.total += dt
    pt.phases[phase] = (pt.phases[phase] || 0) + dt
  }
}

export function normalizeContext(context, test) {
  if (test?.story) return test.story === 'headline' ? 'Manchete' : 'Encontro'
  if (test?.rumor) return 'Rumor'
  if (test?.favors) return 'Cobrando Favores'
  if (test?.statusCard) return 'Condição'
  if (test?.monsterEvent) return 'Evento de Monstro'
  if (test?.ability || context === 'Feitiço') return 'Feitiço / Habilidade'
  if (typeof context === 'string' && /^Carta \d+/.test(context)) return 'Códice'
  if (['Atacar', 'Evadir', 'Defender', 'Analisar'].includes(context)) return context
  if (!context || context === 'Teste') return 'Teste avulso'
  return String(context)
}

export function recordRoll(g, i, info) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  const dice = Array.isArray(info.dice) ? info.dice : []
  const hits = Number(info.hits || 0)
  const passed = hits > 0
  const skill = info.skill || 'Livre'
  const ctx = info.context || 'Teste avulso'
  const rerolls = Number(info.rerolls || 0)
  const rerolledDice = Number(info.rerolledDice || 0)
  const initialHits = info.initialHits != null ? Number(info.initialHits) : hits
  const savedByReroll = rerolls > 0 && initialHits === 0 && hits > 0
  const extraHits = rerolls > 0 && hits > initialHits ? hits - initialHits : 0
  const ones = dice.filter(d => d === 1).length

  const updateBucket = (r) => {
    r.total++
    if (passed) {
      r.passed++
      r.currentPassStreak++
      r.currentFailStreak = 0
      if (r.currentPassStreak > r.maxPassStreak) r.maxPassStreak = r.currentPassStreak
    } else {
      r.failed++
      r.currentFailStreak++
      r.currentPassStreak = 0
      if (r.currentFailStreak > r.maxFailStreak) r.maxFailStreak = r.currentFailStreak
    }
    r.hits += hits
    r.diceRolled += dice.length
    r.onesRolled += ones
    for (const d of dice) {
      if (d >= 1 && d <= 6) r.faces[d - 1]++
    }
    r.rerolls += rerolls
    r.rerolledDice += rerolledDice
    if (savedByReroll) r.savedByReroll++
    r.extraHitsFromReroll += extraHits
    if (info.blessed) r.blessed++
    if (info.cursed) r.cursed++
    const sk = r.bySkill[skill] || (r.bySkill[skill] = { total: 0, passed: 0, failed: 0, hits: 0, dice: 0 })
    sk.total++
    if (passed) sk.passed++; else sk.failed++
    sk.hits += hits
    sk.dice += dice.length
  }

  updateBucket(m.rolls)
  if (info.blessLost) m.rolls.blessLost++
  if (info.curseCleared) m.rolls.curseCleared++
  const cb = m.rolls.byContext[ctx] || (m.rolls.byContext[ctx] = { total: 0, passed: 0, failed: 0, hits: 0 })
  cb.total++
  if (passed) cb.passed++; else cb.failed++
  cb.hits += hits
  if (pm) updateBucket(pm.rolls)

  if (!m.rolls.bestRoll || hits > m.rolls.bestRoll.hits || (hits === m.rolls.bestRoll.hits && dice.length < m.rolls.bestRoll.dice.length)) {
    m.rolls.bestRoll = {
      seat: i,
      name: g.players[i]?.name || '',
      hero: g.players[i]?.hero || '',
      skill,
      context: ctx,
      hits,
      dice: [...dice],
      round: g.round || 1,
    }
  }
}

export function isPublicResource(g, i, r) {
  if (!r) return true
  if (typeof r.id === 'string' && r.id.startsWith('base:')) return true
  if (r.type === 'Habilidade') return true
  if (r.zone && r.zone !== 'Mão') return true
  const p = g?.players?.[i]
  if (p?.assets?.includes(r.name)) return true
  return false
}

export function recordCardUse(g, i, name, kind = 'Carta', opts = {}) {
  if (g?.preview || !name) return
  const pm = playerOf(g, i)
  if (!pm) return
  const isAbility = kind === 'Habilidade' || opts.ability
  const bucket = isAbility ? pm.abilities : pm.cards
  const entry = bucket[name] || (bucket[name] = {
    count: 0,
    kind,
    pub: !!opts.pub,
    ...(isAbility ? {} : { absorbedDamage: 0, absorbedHorror: 0, discarded: 0, bought: 0 }),
  })
  if (opts.count !== 0) entry.count += opts.count ?? 1
  if (opts.pub) entry.pub = true
  if (!isAbility) {
    if (opts.absorbedDamage) entry.absorbedDamage += opts.absorbedDamage
    if (opts.absorbedHorror) entry.absorbedHorror += opts.absorbedHorror
    if (opts.discarded) entry.discarded += opts.discarded
    if (opts.bought) entry.bought += opts.bought
  }
}

export function recordAbilityUse(g, i, name, kind = 'Habilidade', opts = {}) {
  return recordCardUse(g, i, name, kind, { ...opts, ability: true, pub: opts.pub ?? true })
}

export function recordMonsterSpawn(g, name, epic = false) {
  if (g?.preview || !name) return
  const m = ensureMetrics(g)
  if (!m) return
  m.combat.monstersSpawned++
  const b = m.combat.byMonster[name] || (m.combat.byMonster[name] = { spawned: 0, defeated: 0, evaded: 0, damageDealt: 0, attacks: 0, epic: !!epic })
  b.spawned++
  if (epic) b.epic = true
}

export function recordMonsterDamage(g, i, name, amount, defeated = false, epic = false) {
  if (g?.preview || !name) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  const dmg = Math.max(0, Number(amount || 0))
  const b = m.combat.byMonster[name] || (m.combat.byMonster[name] = { spawned: 0, defeated: 0, evaded: 0, damageDealt: 0, attacks: 0, epic: !!epic })
  if (epic) b.epic = true
  if (dmg > 0) {
    m.combat.damageDealt += dmg
    b.damageDealt += dmg
    if (pm) pm.combat.damageDealt += dmg
    if (!m.combat.biggestHit || dmg > m.combat.biggestHit.damage) {
      m.combat.biggestHit = { seat: i, name: g.players[i]?.name || '', monster: name, damage: dmg, round: g.round || 1 }
    }
  }
  if (defeated) {
    m.combat.monstersDefeated++
    b.defeated++
    if (epic) m.combat.epicsDefeated++
    if (pm) {
      pm.combat.monstersDefeated++
      if (epic) pm.combat.epicsDefeated++
    }
  }
}

export function recordMonsterEvade(g, i, name) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  m.combat.monstersEvaded++
  if (pm) pm.combat.monstersEvaded++
  if (name) {
    const b = m.combat.byMonster[name] || (m.combat.byMonster[name] = { spawned: 0, defeated: 0, evaded: 0, damageDealt: 0, attacks: 0, epic: false })
    b.evaded++
  }
}

export function recordMonsterAttack(g, i, name) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  m.combat.monsterAttacks++
  if (pm) pm.combat.monsterAttacks++
  if (name) {
    const b = m.combat.byMonster[name] || (m.combat.byMonster[name] = { spawned: 0, defeated: 0, evaded: 0, damageDealt: 0, attacks: 0, epic: false })
    b.attacks++
  }
}

export function recordHarmDetail(g, i, { absorbedDamage = 0, absorbedHorror = 0, preventedDamage = 0, preventedHorror = 0 }) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  m.combat.damageAbsorbed += absorbedDamage
  m.combat.horrorAbsorbed += absorbedHorror
  m.combat.damagePrevented += preventedDamage
  m.combat.horrorPrevented += preventedHorror
  if (pm) {
    pm.combat.damageAbsorbed += absorbedDamage
    pm.combat.horrorAbsorbed += absorbedHorror
    pm.combat.damagePrevented += preventedDamage
    pm.combat.horrorPrevented += preventedHorror
  }
}

export function recordMyth(g, i, mythName, reshuffled = false) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  m.myth.total++
  if (reshuffled) m.myth.reshuffles++
  if (mythName) bump(m.myth.byType, mythName)
  if (pm) pm.economy.mythDrawn++
}

export function recordEncounter(g, i, deckLabel, { headline = false, manual = false } = {}) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  if (headline) {
    m.encounters.headlines++
    if (pm) pm.economy.headlines++
  } else {
    m.encounters.total++
    if (deckLabel) bump(m.encounters.byDeck, deckLabel)
    if (pm) pm.economy.encounters++
  }
  if (manual) m.encounters.manualContinuations++
}

export function recordRumor(g) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (m) m.encounters.rumors++
}

export function recordReckoning(g) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (m) m.board.reckonings++
}

export function recordPortalBurst(g) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (m) m.board.portalBursts++
}

export function recordShopBuy(g, i, itemName, price) {
  if (g?.preview) return
  const m = ensureMetrics(g)
  if (!m) return
  const pm = playerOf(g, i)
  m.table.itemsBought++
  m.table.moneySpentInShop += Number(price || 0)
  if (pm) pm.economy.itemsBought++
  if (itemName) recordCardUse(g, i, itemName, 'Item', { pub: true, count: 0, bought: 1 })
}

export function recordMoveSteps(g, i, steps) {
  if (g?.preview || !steps || steps <= 0) return
  const pm = playerOf(g, i)
  if (pm) {
    pm.spacesMoved += steps
    pm._movedThisCmd = true
  }
}

export function recordWardDoom(g, i, removed) {
  if (g?.preview || !removed || removed <= 0) return
  const m = ensureMetrics(g)
  if (!m) return
  m.board.doomRemovedByWard += removed
  const pm = playerOf(g, i)
  if (pm) pm.economy.doomRemoved += removed
}

export function recordAnalyseClues(g, i, count) {
  if (g?.preview || !count || count <= 0) return
  const m = ensureMetrics(g)
  if (!m) return
  m.board.cluesAnalysed += count
  const pm = playerOf(g, i)
  if (pm) pm.economy.cluesAnalysed += count
}

export function syncPeaks(g, cards) {
  const m = ensureMetrics(g)
  if (!m || !g.table) return
  const mapDoom = (g.tokens || []).filter(t => t.type === 'Perdição').length
  if (mapDoom > m.board.peakMapDoom) m.board.peakMapDoom = mapDoom
  const mons = (g.table || []).filter(c => c.spot && !c.converted && (c.conditionMonster || cards?.[c.key]?.deck === 'monstros' || cards?.[c.key]?.epic)).length
  if (mons > m.board.peakMonsters) m.board.peakMonsters = mons
}

export function diffMetrics(before, after, actor, msg, cards) {
  if (!after || after.status === 'lobby' || !after.table) return
  const m = ensureMetrics(after)
  if (!m) return

  if (msg?.a === 'chat') {
    m.table.chatMessages++
    return
  }
  if (msg?.a === 'pause') {
    if (after.paused && !before.paused) m.time.pauseCount++
    return
  }
  if (msg?.a === 'save') return

  m.table.commands++
  if (msg?.a === 'trade') m.table.trades++
  if (msg?.a === 'yieldTurn' || (msg?.a === 'answerTurnRequest' && msg?.accept)) m.table.turnYields++
  if (msg?.a === 'standUp') {
    bump(m.actions, 'Levantar atraso')
    const pm = playerOf(after, actor)
    if (pm) bump(pm.actions, 'Levantar atraso')
  }

  // Reabertura de partida limpa endedAt
  if (before.status !== 'game' && after.status === 'game') {
    m.endedAt = null
  }

  // Exceções manuais
  const prevEx = before.manualExceptions?.length || 0
  const nextEx = after.manualExceptions?.length || 0
  if (nextEx > prevEx) m.table.manualExceptions += nextEx - prevEx

  if (!before.table) {
    // Acabou de sair do lobby via setup()
    syncPeaks(after, cards)
    return
  }

  // Mudanças de fichas no tabuleiro
  const countTok = (list, type) => (list || []).filter(t => t.type === type).length
  const prevDoom = countTok(before.tokens, 'Perdição'), nextDoom = countTok(after.tokens, 'Perdição')
  if (nextDoom > prevDoom) m.board.doomPlaced += nextDoom - prevDoom
  if (nextDoom < prevDoom) m.board.doomRemoved += prevDoom - nextDoom

  const prevAnom = countTok(before.tokens, 'Anomalia'), nextAnom = countTok(after.tokens, 'Anomalia')
  if (nextAnom > prevAnom) m.board.anomaliesOpened += nextAnom - prevAnom
  if (nextAnom < prevAnom) m.board.anomaliesClosed += prevAnom - nextAnom

  const prevTer = countTok(before.tokens, 'Terror'), nextTer = countTok(after.tokens, 'Terror')
  if (nextTer > prevTer) m.board.terrorPlaced += nextTer - prevTer

  const prevClues = countTok(before.tokens, 'Pista'), nextClues = countTok(after.tokens, 'Pista')
  if (nextClues > prevClues) m.board.cluesSpawned += nextClues - prevClues

  const prevScenDoom = before.track?.Perdição || 0, nextScenDoom = after.track?.Perdição || 0
  if (nextScenDoom > prevScenDoom) m.board.scenarioDoom += nextScenDoom - prevScenDoom

  // Cartas do códice adicionadas/viradas
  const beforeCodex = new Map((before.table || []).filter(c => c.zone === 'Códice').map(c => [c.id, c.side]))
  for (const c of after.table || []) {
    if (c.zone !== 'Códice') continue
    if (!beforeCodex.has(c.id)) m.board.codexAdded++
    else if (beforeCodex.get(c.id) !== c.side) m.board.codexFlipped++
  }

  // Por jogador: ações, deslocamento, economia, dano/horror, condições e derrota
  const sameRound = before.round === after.round && before.phase === after.phase
  for (let j = 0; j < after.players.length; j++) {
    const bp = before.players[j], ap = after.players[j], pm = playerOf(after, j)
    if (!bp || !ap || !pm) continue

    // Substituição de investigador não deve contar como dano/economia
    const replaced = bp.hero !== ap.hero
    if (!replaced) {
      // Ações adicionadas a p.used
      if (sameRound && ap.used.length > bp.used.length) {
        for (let k = bp.used.length; k < ap.used.length; k++) {
          const actName = ap.used[k]
          bump(m.actions, actName)
          bump(pm.actions, actName)
        }
      }

      // Movimento
      if (ap.spot && ap.spot !== bp.spot) {
        bump(pm.spotsVisited, ap.spot)
        bump(m.board.spotsVisited, ap.spot)
        if (!pm._movedThisCmd) pm.spacesMoved++
      }

      // Derrota / aposentadoria
      if (!bp.defeated && ap.defeated) {
        if (ap.retired) {
          m.combat.investigatorsRetired++
          pm.combat.retired++
        } else {
          m.combat.investigatorsDefeated++
          pm.combat.defeated++
        }
      } else if (!ap.defeated) {
        // Deltas de atributos (apenas enquanto vivo; derrota zera stats)
        const dLife = (ap.stats?.Vida ?? 0) - (bp.stats?.Vida ?? 0)
        if (dLife < 0) { m.combat.damageTaken += -dLife; pm.combat.damageTaken += -dLife }
        else if (dLife > 0) { m.combat.damageHealed += dLife; pm.combat.damageHealed += dLife }

        const dSan = (ap.stats?.Sanidade ?? 0) - (bp.stats?.Sanidade ?? 0)
        if (dSan < 0) { m.combat.horrorTaken += -dSan; pm.combat.horrorTaken += -dSan }
        else if (dSan > 0) { m.combat.horrorHealed += dSan; pm.combat.horrorHealed += dSan }

        const dMoney = (ap.stats?.Dinheiro ?? 0) - (bp.stats?.Dinheiro ?? 0)
        if (dMoney > 0) pm.economy.moneyGained += dMoney
        else if (dMoney < 0) pm.economy.moneySpent += -dMoney

        const dClues = (ap.stats?.Pistas ?? 0) - (bp.stats?.Pistas ?? 0)
        if (dClues > 0) { pm.economy.cluesGained += dClues; m.board.cluesCollected += dClues }
        else if (dClues < 0) pm.economy.cluesSpent += -dClues

        const dLoot = (ap.stats?.Espólios ?? 0) - (bp.stats?.Espólios ?? 0)
        if (dLoot > 0) pm.economy.lootGained += dLoot
        else if (dLoot < 0) pm.economy.lootSpent += -dLoot

        const dDelay = (ap.stats?.Atraso ?? 0) - (bp.stats?.Atraso ?? 0)
        if (dDelay > 0) pm.economy.timesDelayed++

        const dFocus = (ap.focus?.length ?? 0) - (bp.focus?.length ?? 0)
        if (dFocus > 0) pm.economy.focusGained += dFocus
        else if (dFocus < 0) pm.economy.focusSpent += -dFocus

        if (ap.condition === 'Abençoado' && bp.condition !== 'Abençoado') pm.economy.timesBlessed++
        if (ap.condition === 'Amaldiçoado' && bp.condition !== 'Amaldiçoado') pm.economy.timesCursed++
      }
    }
    delete pm._movedThisCmd
  }

  syncPeaks(after, cards)
}

export function projectMetrics(g, viewerSeat, { liveDelta = 0 } = {}) {
  if (!g || g.status === 'lobby') return null
  if (!g.metrics) {
    return {
      legacy: true,
      elapsed: (g.elapsed || 0) + liveDelta,
      round: g.round || 1,
      status: g.status,
      ending: g.ending || null,
      players: (g.players || []).map((p, seat) => ({
        seat,
        name: p.name,
        hero: p.hero,
        defeated: !!p.defeated,
        retired: !!p.retired,
        assets: [...(p.assets || [])],
      })),
    }
  }

  const ended = g.status !== 'game'
  const out = structuredClone(g.metrics)

  // Aplicar delta em tempo real do slice atual na cópia projetada
  if (liveDelta > 0 && g.status === 'game' && !g.paused) {
    const phase = Number.isInteger(g.phase) && g.phase >= 0 && g.phase < 4 ? g.phase : 0
    const rk = String(g.round || 1)
    out.time.byPhase[phase] = (out.time.byPhase[phase] || 0) + liveDelta
    const r = out.time.byRound[rk] || (out.time.byRound[rk] = { total: 0, phases: ZERO_PHASES() })
    r.total += liveDelta
    r.phases[phase] = (r.phases[phase] || 0) + liveDelta
    if (phase !== 1 && Number.isInteger(g.turn)) {
      const pk = String(g.turn)
      const pt = out.time.byPlayer[pk] || (out.time.byPlayer[pk] = { total: 0, phases: ZERO_PHASES() })
      pt.total += liveDelta
      pt.phases[phase] = (pt.phases[phase] || 0) + liveDelta
    }
  }

  // Filtrar cartas privadas da mão de outros jogadores enquanto a partida está em andamento
  const globalCards = {}
  const globalAbilities = {}
  for (const pm of out.players) {
    delete pm._movedThisCmd
    const allowPrivate = ended || pm.seat === viewerSeat
    const cleanCards = {}
    for (const [name, entry] of Object.entries(pm.cards || {})) {
      if (!allowPrivate && !entry.pub) continue
      cleanCards[name] = entry
      const agg = globalCards[name] || (globalCards[name] = {
        name, kind: entry.kind, count: 0, absorbedDamage: 0, absorbedHorror: 0, discarded: 0, bought: 0, byPlayer: {},
      })
      agg.count += entry.count || 0
      agg.absorbedDamage += entry.absorbedDamage || 0
      agg.absorbedHorror += entry.absorbedHorror || 0
      agg.discarded += entry.discarded || 0
      agg.bought += entry.bought || 0
      agg.byPlayer[pm.seat] = (agg.byPlayer[pm.seat] || 0) + (entry.count || 0)
    }
    pm.cards = cleanCards

    const cleanAbilities = {}
    for (const [name, entry] of Object.entries(pm.abilities || {})) {
      if (!allowPrivate && !entry.pub) continue
      cleanAbilities[name] = entry
      const agg = globalAbilities[name] || (globalAbilities[name] = {
        name, kind: entry.kind, count: 0, byPlayer: {},
      })
      agg.count += entry.count || 0
      agg.byPlayer[pm.seat] = (agg.byPlayer[pm.seat] || 0) + (entry.count || 0)
    }
    pm.abilities = cleanAbilities
  }

  out.cards = Object.values(globalCards).sort((a, b) =>
    (b.count + b.absorbedDamage + b.absorbedHorror) - (a.count + a.absorbedDamage + a.absorbedHorror) || a.name.localeCompare(b.name, 'pt')
  )
  out.abilities = Object.values(globalAbilities).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt'))
  return out
}
