// Apenas mesas voláteis do próprio motor, sem HTTP, persistência ou troca de Math.random.
import {isDeepStrictEqual as equal} from 'node:util'
import {capture, playback} from '../../server/random.js'
import {mesa, hand, monster, play, view, doom, preview, pick} from '../faq/mesa.mjs'

const heroes = {701700:'jenny-barnes',702500:'michael-mcglen',708400:'diana-stanley',
  708800:'kate-winthrop',703700:'rex-murphy'}
const assets = {702000:'Gêmeas .45 da Jenny',702600:'Datilógrafa de Chicago',
  708500:'Conhecimento Obscuro',708900:'Anotações de Pesquisa',704000:'Tudo Faz Sentido'}
const key = id => assets[id] ? 'base:'+assets[id] : 'mao-'+id
const draws = samples => samples.filter(s => s.kind === 'int/1/7').length

// Mede inclusive a ausência de sorteio em uma recusa.
function attempt(g, run) {
  const snapshot = structuredClone(g)
  const {samples,result} = capture(() => {
    try { return {next:run()} }
    catch (e) {
      const reason = new Map([
        ['Limite de mãos excedido.', 'hands_exceeded'],
        ['Escolha os dados.', 'invalid_target'],
        ['Escolha a quantidade de dados indicada na carta.', 'invalid_target'],
        ['Anotações indisponíveis.', 'unavailable'],
        ['Esse efeito não está disponível agora.', 'unavailable'],
        ['Escolha um dado menor que seis.', 'invalid_target']
      ]).get(e.message)
      if (!reason) throw e
      return {reason, message:e.message}
    }
  })
  return {...result, unchanged:equal(snapshot,result.next ?? g), draws:draws(samples)}
}

function bestPlan(g, op) {
  // Não pressupõe que a sugestão automática maximize o número de dados.
  const before = structuredClone(g)
  const run = selected => preview(g,0,{a:'guided',...op,selected})
  const initial = run(undefined)
  const ids = initial.options.filter(o=>o.optional && !o.reason).map(o=>o.id)
  let best = initial
  for (let mask=0; mask<2**ids.length; mask++) {
    let plan
    try { plan = run(ids.filter((id,i)=>mask & (1<<i))) }
    catch (e) {
      if (e.message === 'Limite de mãos excedido.') continue
      throw e
    }
    if (plan.count > best.count) best = plan
  }
  return {best, previewUnchanged:equal(before,g)}
}

export function measureWeb(input) {
  const {actor,action,target,owned,doom:count,select,rolled,activate,dieIds,rerollSource,replaceWith,automatic} = input
  const g = doom(mesa(heroes[actor]),count)
  g.players[0].stats.Pistas = 2
  for (const id of owned) {
    if (assets[id]) g.players[0].assets.push(assets[id])
    else hand(g,id)
  }
  if (target) monster(g,target)
  const op = {name:action,...(target ? {id:'m1'} : {})}
  if (select) {
    const selected = select.map(key)
    const pre = attempt(g,()=>preview(g,0,{a:'guided',...op,selected}))
    const real = attempt(g,()=>play(g,'guided',{...op,selected}))
    return {selected, previewReject:pre.reason ?? null, reject:real.reason ?? null,
      message:real.message, unchanged:pre.unchanged && real.unchanged, draws:pre.draws+real.draws}
  }
  const {best,previewUnchanged} = bestPlan(g,op)
  const start = () => {
    const h = play(g,'guided',{...op,selected:best.selected})
    if (target===91500) return pick(h,/^skip /)
    if (target===91600) return pick(h,/^doom /)
    return h
  }
  const {samples} = capture(start)
  const roll = values => {
    let j=0
    const tape = samples.map(s => s.kind==='int/1/7' ? {...s,value:values[j++]} : s)
    return playback(tape,start)
  }
  const base = {skill:best.skill, maximum:best.count, selected:best.selected,
    hands:best.hands, capacity:best.capacity, previewUnchanged, draws:draws(samples)}
  if (rolled && rolled.length!==base.draws) return {...base, inputMismatch:true}
  const values = rolled ?? Array(base.draws).fill(2)
  const h = roll(values)
  Object.assign(base,{actualSkill:h.roll.skill, actualCount:h.roll.dice.length,
    actualSelection:h.liveRoll.selected, actualHands:h.liveRoll.hands,
    actualAction:h.test.name, tapeMatches:equal(h.roll.dice,values)})
  if (!rolled) return base

  const indices = (dieIds ?? []).map(d=>Number(d.slice(1))-1)
  const change = state => {
    if (automatic) return state
    if (rerollSource) {
      const payment = rerollSource==='token.clue' ? {cost:'Pistas'} : {resource:key(rerollSource)}
      return play(state,'reroll',{...payment,index:indices[0],research:true})
    }
    return play(state,'activate',{id:key(activate),indices})
  }
  const res = attempt(h,()=>change(h))
  const out = {...base, reject:res.reason ?? null, message:res.message, unchanged:res.unchanged,
    threshold:h.roll.threshold, hits:h.roll.hits, drawsAfterRoll:res.draws}
  if (replaceWith && typeof rerollSource==='number') {
    // Controle isolado com a mesma origem, sem pedir substituição.
    const normal = attempt(h,()=>play(h,'reroll',{resource:key(rerollSource),index:indices[0]}))
    out.controlReroll = {reject:normal.reason ?? null, draws:normal.draws,
      spent:!!normal.next && view(normal.next,0).resources.some(r=>r.id===key(rerollSource) && r.spent)}
  }
  if (activate) out.offered = view(h,0).resources.some(r=>r.id===key(activate) && r.available)
  if (!res.next) return out
  const end = res.next
  Object.assign(out,{effective:end.roll.dice.map(n=>n+end.roll.adjust), afterHits:end.roll.hits,
    cluesSpent:h.players[0].stats.Pistas-end.players[0].stats.Pistas,
    spent:view(end,0).resources.filter(r=>r.spent).map(r=>r.id)})
  if (replaceWith) out.replacementUsed = end.liveRoll.used.includes(key(replaceWith)) || out.spent.includes(key(replaceWith))
  if (activate===565013) out.caseUsed = out.spent.includes(key(activate))
  // O Web publica só o total. Mede contribuição marginal repetindo o fluxo
  // em cópias independentes, trocando uma única face por 1 (vale zero aqui).
  const probes = values.map((_,i)=>{
    const probe = roll(values.with(i,1))
    return [h.roll.hits-probe.roll.hits,end.roll.hits-change(probe).roll.hits]
  })
  out.score = probes.map(x=>x[0])
  out.after = probes.map(x=>x[1])
  out.hasFailedDie = out.score.includes(0)
  return out
}
