import {isDeepStrictEqual as equal} from 'node:util'

const sum = xs=>xs.reduce((a,b)=>a+b,0)
const has = (list,card)=>list.some(h=>h.card===card)

function assessment(observed, scope='confere') {
  const errors = [], notes = []
  function check(field,expected,actual=observed[field]) {
    if (!equal(expected,actual)) errors.push({field,expected,actual:actual ?? null})
  }
  return {check,notes,finish:()=>({status:errors.length?'diverge':scope,errors,notes,observed})}
}

export function assessWeb(p,f,o,skill,action) {
  const {check,finish} = assessment(o)
  if (f?.select) {
    check('previewReject',f.reject)
    check('reject',f.reject)
    check('unchanged',f.unchanged)
    check('draws',0)
    return finish()
  }
  check('previewUnchanged',true)
  check('skill',skill)
  check('actualSkill',skill)
  check('actualAction',action)
  const quantity = f ? f.rolled.length : p.maximum
  for (const field of ['maximum','actualCount','draws']) check(field,quantity)
  check('tapeMatches',true)
  check('actualSelection',o.selected)
  check('capacity',2)
  check('legalHands',true,o.hands>=0 && o.hands<=2 && o.actualHands===o.hands)
  if (!f) return finish()
  check('threshold',f.threshold ?? 5)
  check('reject',f.reject ?? null)
  check('drawsAfterRoll',f.drawsAfterRoll ?? 0)
  if (f.reject) check('unchanged',f.unchanged)
  if (f.replaceWith && typeof f.rerollSource==='number') {
    check('controlReroll',{reject:null,draws:1,spent:true})
  }
  if (o.reject || f.reject || o.inputMismatch) return finish()
  for (const field of ['score','hasFailedDie','effective','after','cluesSpent']) {
    if (field in f) check(field,f[field])
  }
  if (f.score) check('hits',sum(f.score))
  check('afterHits',sum(f.after))
  if (f.activate) check('offered',true)
  if (f.activate===565013) check('caseUsed',true)
  if (f.replaceWith) check('replacementUsed',true)
  if (o.six) {
    check('six.offered',false,o.six.offered)
    check('six.refused',true,['invalid_target','unavailable'].includes(o.six.reject))
    check('six.unchanged',true,o.six.unchanged)
    check('six.draws',0,o.six.drawsAfterRoll)
  }
  return finish()
}

export function assessBrain(p,f,o,skill) {
  // Só uma divergência observada reprova. Um plano sem executor jamais
  // prova alteração de faces, recusa, cobrança ou consumo de sorteios.
  const hasSelectionVal = Boolean(f?.select && o?.selectionValidation)
  const hasManip = Boolean(f && !f.select && o?.manipulation)
  const scope = !f ? 'confere' : ((hasSelectionVal || hasManip) ? 'parcial' : ((f.select || f.reject && !f.interpretation) ? 'nao_observado' : 'parcial'))
  const {check,notes,finish} = assessment(o,scope)
  check('skill',skill)
  if (!f) {
    check('maximum',p.maximum)
    if (o.handsMax !== undefined && o.handsSelected !== undefined) {
      check('legalHands',true,o.handsSelected>=0 && o.handsSelected<=o.handsMax)
    }
    return finish()
  }
  if (f.select) {
    if (hasSelectionVal) {
      const sv = o.selectionValidation
      check('selectionValid',false,sv.valida)
      check('selectionReject',f.reject,sv.recusa ?? null)
      check('selectionHandsExceeded',true,sv.maos_necessarias > sv.maos_max)
      notes.push('Recusa explícita na validação de seleção. Persistência de estado completo não executada no plano.')
      return finish()
    }
    notes.push('Sem validação da seleção. Máximo do inventário avaliado no caso P correspondente.')
    return finish()
  }
  if (o.maximum!==f.rolled.length) notes.push('Máximo anunciado difere da quantidade fixa de entrada. Avaliação F isolada da previsão.')
  if ('hasFailedDie' in f) check('hasFailedDie',f.hasFailedDie)
  const card = f.activate ?? f.replaceWith ?? f.automatic
  const trigger = (o.before ?? o.roll).find(h=>h.card===card)
  check('eventOffer',true,!!trigger)
  check('plan',true,o.plan?.ok ?? false)
  const op = trigger?.effects.find(x=>x.op==='alterar_dado')
  check('adjustment',1,op?.value ?? null)
  check('optional',!f.automatic,trigger?.optional ?? null)
  if (card!==708500) check('quantity',f.automatic?'todos':1,op?.amount ?? null)
  if (p.owned.includes(565000)) {
    check('shotgun',true,o.roll.some(h=>h.card===565000 &&
      h.effects.some(x=>x.type==='seis_vale_dois_sucessos')))
  }
  if (f.replaceWith) {
    check('replacement',true,op?.replace ?? false)
    check('sourceAvailable',true,f.rerollSource==='token.clue' ?
      o.rerollOptions.includes('pista') : has(o.roll,f.rerollSource))
    check('lateReplacement',false,has(o.late,card))
    if (!hasManip) notes.push('O alias posterior foi consultado separadamente. Não demonstra execução dupla.')
  } else if (f.automatic) {
    if (has(o.early,card) && has(o.roll,card)) notes.push('Ajuste em duas janelas. Deduplicação não observada.')
    if (o.post.some(h=>h.card===703700)) notes.push('Reação de falha exposta antes de executar o +1.')
  } else if (card===708500) {
    if (f.interpretation==='exact_when_sufficient') {
      check('quantityPolicy',f.doom,op?.amount==='igual_perdicao_espaco'?f.doom:op?.amount ?? null)
      if (!hasManip) notes.push('Divergência no plano pela interpretação de referência. Recusa real não observável.')
    } else if (f.reject) {
      if (!hasManip) notes.push('O compilador fornece uma habilidade. Não valida a unicidade de dieIds.')
    } else {
      check('quantityCompatible',true,[f.doom,'ate_perdicao_espaco','igual_perdicao_espaco'].includes(op?.amount))
    }
  } else {
    check('postOffer',true,has(o.post,card))
    if (o.six) {
      check('six.eventOffer',false,has(o.six.roll,card))
      check('six.postOffer',false,has(o.six.post,card))
    }
  }
  if (hasManip) {
    const m = o.manipulation
    if (f.reject) {
      check('manipOk',false,m.ok)
      check('manipReject',f.reject,m.reject ?? null)
      check('manipUnchanged',f.unchanged,m.unchanged)
      check('manipDrawsAfterRoll',0,m.drawsAfterRoll)
    } else {
      check('manipOk',true,m.ok)
      if ('score' in f) check('manipScore',f.score,m.score)
      if ('effective' in f) check('manipEffective',f.effective,m.effective)
      if ('after' in f) check('manipAfter',f.after,m.after)
      if ('cluesSpent' in f) check('manipCluesSpent',f.cluesSpent,m.cluesSpent)
      check('manipDrawsAfterRoll',f.drawsAfterRoll ?? 0,m.drawsAfterRoll)
      if (f.automatic) {
        check('prematureConfirmReject','mandatory_pending',m.prematureConfirmReject ?? null)
        const shouldPass = sum(f.after) > 0
        check('confirmedPassed',shouldPass,m.confirmedPassed ?? null)
        check('confirmedFailureReaction703700',!shouldPass,(m.confirmedFailureTriggers ?? []).includes(703700))
      }
    }
    if (o.six?.manipulation) {
      const sm = o.six.manipulation
      check('six.manipRefused',true,sm.ok===false && sm.reject==='invalid_target' && sm.unchanged===true && sm.drawsAfterRoll===0)
    }
    notes.push('Avaliação stateless da manipulação de faces conferida; persistência de partida e reconexão não executadas no cérebro.')
  }
  return finish()
}
