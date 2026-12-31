// Painel de estatísticas completas da partida e exportação de resumo em texto.

const PHASES = ['Ação', 'Monstros', 'Encontros', 'Mito']
const PHASE_COLORS = ['#e2bd78', '#e27a69', '#8fe3c4', '#98b4f0']
const TABS = [
  ['resumo', 'Resumo'],
  ['tempo', 'Tempo'],
  ['dados', 'Testes e Dados'],
  ['cartas', 'Cartas e Habilidades'],
  ['combate', 'Combate e Tabuleiro'],
  ['jogadores', 'Investigadores'],
]

export function fmtDuration(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`
  return `${sec}s`
}

export function fmtClock(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000))
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':')
}

const pct = (part, total) => total > 0 ? Math.round((part / total) * 100) + '%' : '—'
const avg = (num, den, dec = 1) => den > 0 ? (num / den).toFixed(dec).replace('.', ',') : '—'
const statusLabel = s => s === 'game' ? 'Em andamento' : (s || 'Partida')

function withLiveTime(m, g, liveMs) {
  const baseElapsed = (g.elapsed || 0) + (liveMs || 0)
  if (!m || m.legacy) return { totalElapsed: baseElapsed, byPhase: [0, 0, 0, 0], byRound: {}, byPlayer: {}, pauseCount: 0, pausedMs: 0 }
  const t = {
    totalElapsed: baseElapsed,
    byPhase: [...(m.time?.byPhase || [0, 0, 0, 0])],
    byRound: structuredClone(m.time?.byRound || {}),
    byPlayer: structuredClone(m.time?.byPlayer || {}),
    pauseCount: m.time?.pauseCount || 0,
    pausedMs: m.time?.pausedMs || 0,
  }
  if (liveMs > 0 && g.status === 'game' && !g.paused) {
    const ph = Number.isInteger(g.phase) && g.phase >= 0 && g.phase < 4 ? g.phase : 0
    const rk = String(g.round || 1)
    t.byPhase[ph] = (t.byPhase[ph] || 0) + liveMs
    const r = t.byRound[rk] || (t.byRound[rk] = { total: 0, phases: [0, 0, 0, 0] })
    r.total += liveMs
    r.phases[ph] = (r.phases[ph] || 0) + liveMs
    if (ph !== 1 && Number.isInteger(g.turn)) {
      const pk = String(g.turn)
      const pt = t.byPlayer[pk] || (t.byPlayer[pk] = { total: 0, phases: [0, 0, 0, 0] })
      pt.total += liveMs
      pt.phases[ph] = (pt.phases[ph] || 0) + liveMs
    }
  }
  return t
}

function buildAwards(m, time, C) {
  const awards = []
  const players = m.players || []
  const pickMax = (fn) => {
    let best = null, bestVal = 0
    for (const p of players) {
      const v = fn(p)
      if (v > bestVal) { bestVal = v; best = p }
    }
    return best ? { p: best, val: bestVal } : null
  }
  if (m.rolls.bestRoll && m.rolls.bestRoll.hits > 0) {
    const b = m.rolls.bestRoll
    awards.push({
      badge: '🎲',
      title: 'Melhor rolagem',
      winner: `${b.hits} sucesso(s) · ${b.name}`,
      detail: `${b.skill} (${b.context}) · Rodada ${b.round} · [${b.dice.join(', ')}]`,
    })
  }
  if (m.cards?.[0] && m.cards[0].count > 0) {
    const c = m.cards[0]
    const extra = (c.absorbedDamage || c.absorbedHorror) ? ` · absorveu ${c.absorbedDamage}D/${c.absorbedHorror}H` : ''
    awards.push({
      badge: '🃏',
      title: 'Carta mais usada',
      winner: c.name,
      detail: `${c.count}× (${c.kind})${extra}`,
    })
  }
  if (m.abilities?.[0] && m.abilities[0].count > 0) {
    const a = m.abilities[0]
    awards.push({
      badge: '✦',
      title: 'Habilidade mais acionada',
      winner: a.name,
      detail: `${a.count}× durante a partida`,
    })
  }
  const hunter = pickMax(p => p.combat.monstersDefeated * 100 + p.combat.damageDealt)
  if (hunter && (hunter.p.combat.monstersDefeated > 0 || hunter.p.combat.damageDealt > 0)) {
    awards.push({
      badge: '⚔',
      title: 'Caçador de monstros',
      winner: hunter.p.name,
      detail: `${hunter.p.combat.monstersDefeated} derrotado(s) · ${hunter.p.combat.damageDealt} dano causado`,
    })
  }
  const detective = pickMax(p => p.economy.cluesAnalysed * 10 + p.economy.cluesGained)
  if (detective && (detective.p.economy.cluesAnalysed > 0 || detective.p.economy.cluesGained > 0)) {
    awards.push({
      badge: '🔎',
      title: 'Detetive de Arkham',
      winner: detective.p.name,
      detail: `${detective.p.economy.cluesGained} coletada(s) · ${detective.p.economy.cluesAnalysed} analisada(s)`,
    })
  }
  const guardian = pickMax(p => p.economy.doomRemoved)
  if (guardian) {
    awards.push({
      badge: '🛡',
      title: 'Guardião dos portais',
      winner: guardian.p.name,
      detail: `${guardian.val} perdição(ões) removida(s) via Defender`,
    })
  }
  const walker = pickMax(p => p.spacesMoved)
  if (walker) {
    awards.push({
      badge: '👣',
      title: 'Andarilho de Arkham',
      winner: walker.p.name,
      detail: `${walker.val} espaço(s) percorrido(s)`,
    })
  }
  const tank = pickMax(p => p.combat.damageAbsorbed + p.combat.horrorAbsorbed + p.combat.damagePrevented + p.combat.horrorPrevented)
  if (tank) {
    const c = tank.p.combat
    awards.push({
      badge: '❤',
      title: 'Linha de frente',
      winner: tank.p.name,
      detail: `${c.damageAbsorbed + c.horrorAbsorbed} absorvido(s) · ${c.damagePrevented + c.horrorPrevented} prevenido(s)`,
    })
  }
  const lucky = players.filter(p => p.rolls.total >= 2).sort((a, b) => (b.rolls.passed / b.rolls.total) - (a.rolls.passed / a.rolls.total) || b.rolls.hits - a.rolls.hits)[0]
  if (lucky) {
    awards.push({
      badge: '🍀',
      title: 'Mão quente',
      winner: lucky.name,
      detail: `${pct(lucky.rolls.passed, lucky.rolls.total)} de sucesso (${lucky.rolls.passed}/${lucky.rolls.total} · ${lucky.rolls.faces[5]}× face 6)`,
    })
  }
  const unlucky = pickMax(p => p.rolls.onesRolled)
  if (unlucky) {
    awards.push({
      badge: '💀',
      title: 'Ímã de “1”',
      winner: unlucky.p.name,
      detail: `${unlucky.val} face(s) 1 · maior sequência de falhas: ${unlucky.p.rolls.maxFailStreak}`,
    })
  }
  const slow = pickMax(p => time.byPlayer[String(p.seat)]?.total || 0)
  if (slow && players.length > 1) {
    awards.push({
      badge: '⏱',
      title: 'Estrategista',
      winner: `${slow.p.name} (${C.people[slow.p.hero]?.name || ''})`,
      detail: `${fmtDuration(slow.val)} pensando nas jogadas`,
    })
  }
  return awards
}

const kpi = (label, value, sub = '') => `<div class="kpiCard"><small>${label}</small><strong>${value}</strong>${sub ? `<span>${sub}</span>` : ''}</div>`

function barList(rows, maxVal, esc) {
  if (!rows.length) return '<p class="statsEmpty">Sem registros ainda.</p>'
  const cap = Math.max(1, maxVal || Math.max(...rows.map(r => r.value)))
  return `<div class="barList">${rows.map(r => `<div class="barRow"><div class="barHead"><b>${esc(r.label)}</b><span>${esc(r.right)}</span></div><div class="barTrack"><i class="barFill" style="width:${Math.max(2, Math.min(100, Math.round((r.value / cap) * 100)))}%${r.color ? ';background:' + r.color : ''}"></i></div></div>`).join('')}</div>`
}

function renderLegacy(g, C, scen, { esc, btn, img, liveMs }) {
  const sc = scen()
  const totalMs = (g.elapsed || 0) + (liveMs || 0)
  const codexCards = (g.table || []).filter(c => c.zone === 'Códice')
  const mapMonsters = (g.table || []).filter(c => c.zone === 'Mapa' && c.monster)
  return ['Estatísticas da partida', `<div class="statsView">
   <section class="statsHero">
    <div><small>${esc(sc.name).toUpperCase()} · ${esc(statusLabel(g.status)).toUpperCase()}</small><h3>${esc(g.ending || statusLabel(g.status))}</h3></div>
    <div class="row">${btn('copyStats', 'Copiar resumo', '', 'primary')}${btn('open', 'Histórico', 'timeline')}</div>
   </section>
   <section class="rulePanel"><p>Esta partida foi iniciada antes do sistema de estatísticas detalhadas. Abaixo estão os dados disponíveis no estado salvo — partidas novas registram automaticamente tempo por fase/rodada, todos os testes, dados, cartas, habilidades, monstros e economia.</p></section>
   <div class="statGrid">
    ${kpi('Rodada', g.round || 1, statusLabel(g.status))}
    ${kpi('Tempo total', fmtDuration(totalMs), fmtClock(totalMs))}
    ${kpi('Perdição no cenário', g.track?.Perdição ?? 0, `Pistas: ${g.track?.Pistas ?? 0} · Terror: ${g.track?.Terror ?? 0}`)}
    ${kpi('Cartas no Códice', codexCards.length, `Monstros no mapa: ${mapMonsters.length}`)}
   </div>
   <h3>Investigadores</h3>
   <div class="playerStatsGrid">${(g.players || []).map(p => {
     const h = C.people[p.hero]
     return `<article class="playerStatCard"><div class="row">${h ? img(h.portrait, 'portrait') : ''}<div><b>${esc(p.name)}</b><small>${esc(h?.name || p.hero)} · ${p.retired ? 'Aposentado' : p.defeated ? 'Derrotado' : esc(p.spot)}</small></div></div>
     <p>Vida ${p.stats?.Vida ?? 0} · Sanidade ${p.stats?.Sanidade ?? 0} · $${p.stats?.Dinheiro ?? 0} · Pistas ${p.stats?.Pistas ?? 0} · Espólios ${p.stats?.Espólios ?? 0}</p>
     <small>Bens na ficha: ${esc((p.assets || []).join(', ') || 'nenhum')}</small></article>`
   }).join('')}</div>
  </div>`]
}

export function renderStats(g, C, scen, { esc, btn, img, tab = 'resumo', liveMs = 0 }) {
  const m = g.metrics
  if (!m || m.legacy) return renderLegacy(g, C, scen, { esc, btn, img, liveMs })
  const sc = scen()
  const time = withLiveTime(m, g, liveMs)
  const totalCardUses = (m.cards || []).reduce((s, c) => s + (c.count || 0), 0)
  const totalAbilUses = (m.abilities || []).reduce((s, a) => s + (a.count || 0), 0)
  const faceSum = m.rolls.faces.reduce((s, c, idx) => s + c * (idx + 1), 0)
  const faceTotal = m.rolls.faces.reduce((s, c) => s + c, 0)

  const nav = `<nav class="statsTabs" role="tablist">${TABS.map(([id, label]) =>
    `<button type="button" role="tab" aria-selected="${tab === id}" data-cmd="statsTab" data-v="${id}" class="${tab === id ? 'active' : ''}">${label}</button>`
  ).join('')}</nav>`

  const hero = `<section class="statsHero">
   <div>
    <small>${esc(sc.name).toUpperCase()} · ${esc(statusLabel(g.status)).toUpperCase()}${g.paused && g.status === 'game' ? ' · CRONÔMETRO PAUSADO' : ''}</small>
    <h3>${esc(g.ending || (g.status === 'game' ? `Rodada ${g.round} · ${PHASES[g.phase] || ''}` : statusLabel(g.status)))}</h3>
    <small>Rodada ${g.round} · Tempo ${fmtDuration(time.totalElapsed)}${time.pauseCount ? ` · ${time.pauseCount} pausa(s) (${fmtDuration(time.pausedMs)})` : ''}</small>
   </div>
   <div class="row">
    ${g.status === 'game' ? btn('pause', g.paused ? '▶ Retomar relógio' : '⏸ Pausar relógio', '', g.paused ? 'ready' : '') : ''}
    ${btn('copyStats', 'Copiar resumo', '', 'primary')}
   </div>
  </section>`

  let body = ''

  if (tab === 'resumo') {
    const awards = buildAwards(m, time, C)
    const actionsSorted = Object.entries(m.actions || {}).sort((a, b) => b[1] - a[1])
    body = `<div class="statGrid">
     ${kpi('Tempo total', fmtDuration(time.totalElapsed), `${g.round} rodada(s) · média ${fmtDuration(time.totalElapsed / Math.max(1, g.round))}/rodada`)}
     ${kpi('Testes', m.rolls.total, `${m.rolls.passed} ✓ · ${m.rolls.failed} ✗ (${pct(m.rolls.passed, m.rolls.total)})`)}
     ${kpi('Dados rolados', m.rolls.diceRolled, `média ${avg(faceSum, faceTotal, 2)} · ${m.rolls.hits} sucesso(s)`)}
     ${kpi('Monstros derrotados', m.combat.monstersDefeated, `${m.combat.monstersSpawned} surgido(s) · ${m.combat.monstersEvaded} evadido(s)${m.combat.epicsDefeated ? ` · ${m.combat.epicsDefeated} épico(s)` : ''}`)}
     ${kpi('Dano causado', m.combat.damageDealt, m.combat.biggestHit ? `maior golpe: ${m.combat.biggestHit.damage} (${m.combat.biggestHit.monster})` : 'sem ataques')}
     ${kpi('Perdas sofridas', `${m.combat.damageTaken}D / ${m.combat.horrorTaken}H`, `absorvido ${m.combat.damageAbsorbed}D/${m.combat.horrorAbsorbed}H · curado ${m.combat.damageHealed}D/${m.combat.horrorHealed}H`)}
     ${kpi('Pistas', m.board.cluesAnalysed + ' analisadas', `${m.board.cluesCollected} coletada(s) · ${m.board.cluesSpawned} gerada(s)`)}
     ${kpi('Perdição', m.board.doomRemoved + ' removidas', `${m.board.doomPlaced} no mapa · ${m.board.scenarioDoom} no cenário · pico ${m.board.peakMapDoom}`)}
     ${kpi('Encontros e Mito', `${m.encounters.total} enc. / ${m.myth.total} mito`, `${m.encounters.headlines} manchete(s) · ${m.encounters.rumors} rumor(es)`)}
     ${kpi('Cartas e Habilidades', totalCardUses + totalAbilUses, `${m.cards.length} carta(s) · ${m.abilities.length} habilidade(s) · ${m.table.itemsBought} compra(s)`)}
    </div>
    ${awards.length ? `<h3>Destaques da partida</h3><div class="awardGrid">${awards.map(a => `<article class="awardCard"><span class="awardIcon">${a.badge}</span><div><small>${esc(a.title)}</small><b>${esc(a.winner)}</b><p>${esc(a.detail)}</p></div></article>`).join('')}</div>` : ''}
    <h3>Ações realizadas na mesa</h3>
    ${barList(actionsSorted.map(([k, v]) => ({ label: k, value: v, right: `${v}×` })), 0, esc)}
    <div class="statsFootnote">Comandos: <b>${m.table.commands}</b> · Desfazer: <b>${m.table.undos}</b> · Trocas: <b>${m.table.trades}</b> · Cessões de vez: <b>${m.table.turnYields}</b> · Exceções manuais: <b>${m.table.manualExceptions}</b> · Chat: <b>${m.table.chatMessages}</b></div>`
  }

  if (tab === 'tempo') {
    const roundEntries = Object.entries(time.byRound).map(([r, v]) => ({ round: Number(r), ...v })).sort((a, b) => a.round - b.round)
    const phaseSum = time.byPhase.reduce((a, b) => a + b, 0)
    const fastest = roundEntries.length ? roundEntries.reduce((a, b) => a.total < b.total ? a : b) : null
    const slowest = roundEntries.length ? roundEntries.reduce((a, b) => a.total > b.total ? a : b) : null
    const playerTimeRows = m.players.map(pm => {
      const pt = time.byPlayer[String(pm.seat)] || { total: 0, phases: [0, 0, 0, 0] }
      return {
        label: `${pm.name} · ${C.people[pm.hero]?.name || pm.hero}`,
        value: pt.total,
        right: `${fmtDuration(pt.total)} (${pct(pt.total, phaseSum)}) · Ação ${fmtDuration(pt.phases[0])} · Enc. ${fmtDuration(pt.phases[2])} · Mito ${fmtDuration(pt.phases[3])}`,
      }
    }).sort((a, b) => b.value - a.value)

    body = `<div class="statGrid">
     ${kpi('Tempo ativo', fmtDuration(time.totalElapsed), fmtClock(time.totalElapsed))}
     ${kpi('Média por rodada', fmtDuration(time.totalElapsed / Math.max(1, g.round)), `${g.round} rodada(s)`)}
     ${kpi('Rodada mais rápida', fastest ? `R${fastest.round} · ${fmtDuration(fastest.total)}` : '—', slowest ? `mais longa: R${slowest.round} · ${fmtDuration(slowest.total)}` : '')}
     ${kpi('Pausas', time.pauseCount, time.pausedMs ? `total pausado: ${fmtDuration(time.pausedMs)}` : 'sem tempo pausado')}
    </div>
    <h3>Tempo por fase</h3>
    ${barList(PHASES.map((label, idx) => ({
      label: `Fase ${idx + 1} · ${label}`,
      value: time.byPhase[idx] || 0,
      color: PHASE_COLORS[idx],
      right: `${fmtDuration(time.byPhase[idx])} (${pct(time.byPhase[idx], phaseSum)}) · média ${fmtDuration((time.byPhase[idx] || 0) / Math.max(1, g.round))}/rodada`,
    })), Math.max(1, ...time.byPhase), esc)}
    <h3>Tempo por investigador (vez ativa)</h3>
    ${barList(playerTimeRows, 0, esc)}
    <h3>Duração por rodada</h3>
    ${roundEntries.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Rodada</th><th>Total</th><th>Ação</th><th>Monstros</th><th>Encontros</th><th>Mito</th></tr></thead><tbody>${roundEntries.map(r => `<tr><td><b>R${r.round}</b></td><td>${fmtDuration(r.total)}</td><td>${fmtDuration(r.phases[0])}</td><td>${fmtDuration(r.phases[1])}</td><td>${fmtDuration(r.phases[2])}</td><td>${fmtDuration(r.phases[3])}</td></tr>`).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhuma rodada medida ainda.</p>'}`
  }

  if (tab === 'dados') {
    const r = m.rolls
    const maxFace = Math.max(1, ...r.faces)
    const skillRows = Object.entries(r.bySkill || {}).sort((a, b) => b[1].total - a[1].total)
    const ctxRows = Object.entries(r.byContext || {}).sort((a, b) => b[1].total - a[1].total)
    body = `<div class="statGrid">
     ${kpi('Testes realizados', r.total, `${r.passed} passados · ${r.failed} falhados`)}
     ${kpi('Taxa de sucesso', pct(r.passed, r.total), `média ${avg(r.hits, r.total)} sucesso(s)/teste`)}
     ${kpi('Dados rolados', r.diceRolled, `média da face: ${avg(faceSum, faceTotal, 2)}`)}
     ${kpi('Rerrolagens', r.rerolls, `${r.rerolledDice} dado(s) · ${r.savedByReroll} teste(s) salvo(s) · +${r.extraHitsFromReroll} sucesso(s)`)}
     ${kpi('Sequências', `${r.maxPassStreak} ✓ / ${r.maxFailStreak} ✗`, 'máx. sucessos / falhas seguidos')}
     ${kpi('Bênção e Maldição', `${r.blessed} / ${r.cursed}`, `bênçãos perdidas: ${r.blessLost} · maldições limpas: ${r.curseCleared}`)}
    </div>
    <h3>Distribuição das faces dos dados (1 a 6)</h3>
    <div class="diceHist">${r.faces.map((cnt, idx) => `<div class="diceCol"><small>${pct(cnt, faceTotal)}</small><div class="diceBarWrap"><i class="diceBar ${idx >= 4 ? 'hit' : idx === 0 ? 'one' : ''}" style="height:${faceTotal ? Math.max(4, Math.round((cnt / maxFace) * 100)) : 4}%"></i></div><b>${idx + 1}</b><span>${cnt}</span></div>`).join('')}</div>
    <h3>Testes por proficiência</h3>
    ${skillRows.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Proficiência</th><th>Testes</th><th>Passados</th><th>Falhados</th><th>Taxa</th><th>Sucessos</th><th>Dados</th></tr></thead><tbody>${skillRows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${v.total}</td><td class="good">${v.passed}</td><td class="bad">${v.failed}</td><td>${pct(v.passed, v.total)}</td><td>${v.hits}</td><td>${v.dice}</td></tr>`).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhum teste registrado ainda.</p>'}
    <h3>Testes por tipo / contexto</h3>
    ${ctxRows.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Contexto</th><th>Testes</th><th>Passados</th><th>Falhados</th><th>Taxa</th><th>Sucessos</th></tr></thead><tbody>${ctxRows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${v.total}</td><td class="good">${v.passed}</td><td class="bad">${v.failed}</td><td>${pct(v.passed, v.total)}</td><td>${v.hits}</td></tr>`).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhum teste registrado ainda.</p>'}`
  }

  if (tab === 'cartas') {
    const notice = g.status === 'game' && g.players.length > 1 ? '<p class="statsNote">Durante a partida, cartas privadas na mão de outros jogadores ficam ocultas até o desfecho final.</p>' : ''
    const who = byPlayer => Object.entries(byPlayer || {}).map(([s, n]) => `${g.players[+s]?.name || 'J' + (+s + 1)} (${n}×)`).join(', ')
    body = `${notice}
    <div class="statGrid">
     ${kpi('Usos de cartas', totalCardUses, `${m.cards.length} carta(s) distintas`)}
     ${kpi('Usos de habilidades', totalAbilUses, `${m.abilities.length} habilidade(s) distintas`)}
     ${kpi('Compras na Vitrine', m.table.itemsBought, `total gasto: $${m.table.moneySpentInShop}`)}
     ${kpi('Absorvido por cartas', `${m.combat.damageAbsorbed}D / ${m.combat.horrorAbsorbed}H`, `prevenido: ${m.combat.damagePrevented}D / ${m.combat.horrorPrevented}H`)}
    </div>
    <h3>Cartas utilizadas na partida</h3>
    ${m.cards.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Carta</th><th>Tipo</th><th>Usos</th><th>Absorvido</th><th>Extra</th><th>Quem usou</th></tr></thead><tbody>${m.cards.map(c => {
      const abs = (c.absorbedDamage || c.absorbedHorror) ? `${c.absorbedDamage}D / ${c.absorbedHorror}H` : '—'
      const ex = [c.bought ? `comprada ${c.bought}×` : '', c.discarded ? `descartada ${c.discarded}×` : ''].filter(Boolean).join(' · ') || '—'
      return `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.kind)}</td><td><b>${c.count}×</b></td><td>${abs}</td><td>${esc(ex)}</td><td>${esc(who(c.byPlayer) || '—')}</td></tr>`
    }).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhuma carta foi utilizada ainda.</p>'}
    <h3>Habilidades e reações acionadas</h3>
    ${m.abilities.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Habilidade</th><th>Tipo</th><th>Usos</th><th>Quem usou</th></tr></thead><tbody>${m.abilities.map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${esc(a.kind)}</td><td><b>${a.count}×</b></td><td>${esc(who(a.byPlayer) || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhuma habilidade acionada ainda.</p>'}`
  }

  if (tab === 'combate') {
    const monRows = Object.entries(m.combat.byMonster || {}).sort((a, b) => (b[1].defeated * 10 + b[1].damageDealt + b[1].spawned) - (a[1].defeated * 10 + a[1].damageDealt + a[1].spawned))
    const mythRows = Object.entries(m.myth.byType || {}).sort((a, b) => b[1] - a[1])
    const encRows = Object.entries(m.encounters.byDeck || {}).sort((a, b) => b[1] - a[1])
    const spotRows = Object.entries(m.board.spotsVisited || {}).sort((a, b) => b[1] - a[1]).slice(0, 12)
    body = `<div class="statGrid">
     ${kpi('Monstros', `${m.combat.monstersDefeated} / ${m.combat.monstersSpawned}`, `derrotados / surgidos · ${m.combat.monstersEvaded} evadido(s) · pico ${m.board.peakMonsters}`)}
     ${kpi('Dano causado', m.combat.damageDealt, `${m.combat.monsterAttacks} ataque(s) de monstros sofridos`)}
     ${kpi('Dano total', `${m.combat.damageTaken} sofrido`, `${m.combat.damageAbsorbed} absorvido · ${m.combat.damagePrevented} prevenido · ${m.combat.damageHealed} curado`)}
     ${kpi('Horror total', `${m.combat.horrorTaken} sofrido`, `${m.combat.horrorAbsorbed} absorvido · ${m.combat.horrorPrevented} prevenido · ${m.combat.horrorHealed} curado`)}
     ${kpi('Perdição e Anomalias', `${m.board.doomPlaced} / ${m.board.doomRemoved}`, `${m.board.anomaliesOpened} anomalia(s) aberta(s) · ${m.board.anomaliesClosed} fechada(s) · ${m.board.portalBursts} explosão(ões)`)}
     ${kpi('Códice e Acerto', `${m.board.codexAdded} cartas / ${m.board.codexFlipped} viradas`, `${m.board.reckonings} acerto(s) · ${m.board.terrorPlaced} terror · ${m.combat.investigatorsDefeated} derrota(s) de inv.`)}
    </div>
    <h3>Monstros enfrentados</h3>
    ${monRows.length ? `<div class="tableWrap"><table class="statsTable"><thead><tr><th>Monstro</th><th>Surgidos</th><th>Derrotados</th><th>Evadidos</th><th>Dano causado</th><th>Ataques feitos</th></tr></thead><tbody>${monRows.map(([name, v]) => `<tr><td><b>${esc(name)}</b>${v.epic ? ' <span class="chip">Épico</span>' : ''}</td><td>${v.spawned}</td><td class="good">${v.defeated}</td><td>${v.evaded}</td><td>${v.damageDealt}</td><td class="bad">${v.attacks}</td></tr>`).join('')}</tbody></table></div>` : '<p class="statsEmpty">Nenhum monstro enfrentado ainda.</p>'}
    <h3>Fichas do Mito retiradas (${m.myth.total}${m.myth.reshuffles ? ` · ${m.myth.reshuffles} reabastecimento(s)` : ''})</h3>
    ${barList(mythRows.map(([k, v]) => ({ label: k, value: v, right: `${v}× (${pct(v, m.myth.total)})` })), 0, esc)}
    <h3>Encontros por baralho / local (${m.encounters.total} encontros · ${m.encounters.headlines} manchetes · ${m.encounters.rumors} rumores)</h3>
    ${barList(encRows.map(([k, v]) => ({ label: C.labels?.[k] || k, value: v, right: `${v}×` })), 0, esc)}
    <h3>Locais mais visitados</h3>
    ${barList(spotRows.map(([k, v]) => ({ label: k, value: v, right: `${v} visita(s)` })), 0, esc)}`
  }

  if (tab === 'jogadores') {
    body = `<div class="playerStatsGrid">${m.players.map(pm => {
      const h = C.people[pm.hero]
      const pt = time.byPlayer[String(pm.seat)] || { total: 0, phases: [0, 0, 0, 0] }
      const topCards = Object.entries(pm.cards || {}).sort((a, b) => b[1].count - a[1].count).slice(0, 6)
      const topAbil = Object.entries(pm.abilities || {}).sort((a, b) => b[1].count - a[1].count).slice(0, 5)
      const topActs = Object.entries(pm.actions || {}).sort((a, b) => b[1] - a[1]).slice(0, 6)
      const topSpot = Object.entries(pm.spotsVisited || {}).sort((a, b) => b[1] - a[1])[0]
      return `<article class="playerStatCard">
       <div class="row">${h ? img(h.portrait, 'portrait') : ''}<div><h3>${esc(pm.name)}</h3><small>${esc((pm.heroesUsed || [pm.hero]).map(k => C.people[k]?.name || k).join(' → '))} · Tempo na vez: <b>${fmtDuration(pt.total)}</b></small></div></div>
       <div class="playerMiniGrid">
        <div><small>Testes</small><b>${pm.rolls.passed}/${pm.rolls.total}</b><span>${pct(pm.rolls.passed, pm.rolls.total)} · ${pm.rolls.hits} suc. · ${pm.rolls.rerolls} rerrol.</span></div>
        <div><small>Combate</small><b>${pm.combat.monstersDefeated} derrot.</b><span>${pm.combat.damageDealt} dano · ${pm.combat.monstersEvaded} evad.</span></div>
        <div><small>Perdas</small><b>${pm.combat.damageTaken}D / ${pm.combat.horrorTaken}H</b><span>abs. ${pm.combat.damageAbsorbed}D/${pm.combat.horrorAbsorbed}H · cura ${pm.combat.damageHealed}D/${pm.combat.horrorHealed}H</span></div>
        <div><small>Economia</small><b>+$${pm.economy.moneyGained} / −$${pm.economy.moneySpent}</b><span>${pm.economy.cluesGained} pistas (${pm.economy.cluesAnalysed} anal.) · ${pm.economy.lootGained} espólios</span></div>
        <div><small>Movimento</small><b>${pm.spacesMoved} esp.</b><span>${topSpot ? `favorito: ${esc(topSpot[0])} (${topSpot[1]}×)` : 'sem deslocamentos'}</span></div>
        <div><small>Mesa</small><b>${pm.economy.encounters} enc.</b><span>${pm.economy.mythDrawn} mito · ${pm.economy.doomRemoved} perdição rem. · ${pm.economy.timesDelayed} atraso(s)</span></div>
       </div>
       ${topActs.length ? `<p class="playerLine"><b>Ações:</b> ${topActs.map(([k, v]) => `${esc(k)} (${v})`).join(' · ')}</p>` : ''}
       ${topCards.length ? `<p class="playerLine"><b>Cartas:</b> ${topCards.map(([k, v]) => `${esc(k)} (${v.count}×)`).join(' · ')}</p>` : ''}
       ${topAbil.length ? `<p class="playerLine"><b>Habilidades:</b> ${topAbil.map(([k, v]) => `${esc(k)} (${v.count}×)`).join(' · ')}</p>` : ''}
      </article>`
    }).join('')}</div>`
  }

  return ['Estatísticas da partida', `<div class="statsView">${hero}${nav}<div class="statsBody">${body}</div></div>`]
}

export function formatStatsSummary(g, C, scen, liveMs = 0) {
  const sc = scen()
  const m = g.metrics
  const totalMs = (g.elapsed || 0) + (liveMs || 0)
  const lines = [
    `✦ Arkham Horror 3ª Edição · ${sc.name}`,
    `Resultado: ${statusLabel(g.status)}${g.ending ? ' — ' + g.ending : ''}`,
    `Rodadas: ${g.round} | Tempo: ${fmtDuration(totalMs)} (${fmtClock(totalMs)})`,
  ]
  if (!m || m.legacy) {
    lines.push(`Investigadores: ${(g.players || []).map(p => `${p.name} (${C.people[p.hero]?.name || p.hero})`).join(', ')}`)
    lines.push(`Perdição: ${g.track?.Perdição ?? 0} | Pistas: ${g.track?.Pistas ?? 0} | Terror: ${g.track?.Terror ?? 0}`)
    return lines.join('\n')
  }
  const time = withLiveTime(m, g, liveMs)
  if (time.pauseCount) lines.push(`Pausas: ${time.pauseCount} (${fmtDuration(time.pausedMs)})`)
  lines.push(`Fases: ${PHASES.map((ph, i) => `${ph} ${fmtDuration(time.byPhase[i])}`).join(' · ')}`)
  lines.push(`Testes: ${m.rolls.total} (${m.rolls.passed} passados, ${m.rolls.failed} falhados · ${pct(m.rolls.passed, m.rolls.total)}) | Dados: ${m.rolls.diceRolled} (${m.rolls.hits} sucessos, ${m.rolls.rerolls} rerrolagens, ${m.rolls.savedByReroll} salvos)`)
  lines.push(`Combate: ${m.combat.monstersDefeated}/${m.combat.monstersSpawned} monstros derrotados (${m.combat.damageDealt} dano causado, ${m.combat.monstersEvaded} evadidos)`)
  lines.push(`Perdas: ${m.combat.damageTaken} dano / ${m.combat.horrorTaken} horror (absorvido ${m.combat.damageAbsorbed}D/${m.combat.horrorAbsorbed}H · curado ${m.combat.damageHealed}D/${m.combat.horrorHealed}H)`)
  lines.push(`Tabuleiro: ${m.board.cluesCollected} pistas (${m.board.cluesAnalysed} analisadas) | Perdição ${m.board.doomPlaced} colocada / ${m.board.doomRemoved} removida | ${m.board.anomaliesOpened} anomalias | ${m.board.portalBursts} explosões`)
  lines.push(`Encontros: ${m.encounters.total} | Manchetes: ${m.encounters.headlines} | Rumores: ${m.encounters.rumors} | Fichas do Mito: ${m.myth.total}`)
  if (m.cards?.length) lines.push(`Top cartas: ${m.cards.slice(0, 5).map(c => `${c.name} (${c.count}×)`).join(', ')}`)
  if (m.abilities?.length) lines.push(`Top habilidades: ${m.abilities.slice(0, 5).map(a => `${a.name} (${a.count}×)`).join(', ')}`)
  lines.push(`Investigadores: ${m.players.map(p => `${p.name} [${C.people[p.hero]?.name || p.hero}]: ${p.rolls.passed}/${p.rolls.total} testes, ${p.combat.monstersDefeated} monstros, ${p.economy.cluesAnalysed} pistas anal.`).join(' | ')}`)
  return lines.join('\n')
}
