// Leitor de vistas filtradas e simulador hipotético isolado para bots (M05).
// Nunca altera o estado autoritativo, nunca consome aleatoriedade real e
// nunca depende de pilhas, bolsa, mãos alheias ou faces encobertas.
import {apply,blindGameForSeat,check,project} from './engine.js'
import {actionLabel,skillLabel} from './i18n.js'
import {withHypotheses} from './random.js'

const HIDDEN_ONLY_COMMANDS=new Set(['draw','myth','event','encounter','shuffle','recover','reserve','retrieve','fetch'])
const ADMIN_OR_MANUAL_COMMANDS=new Set(['undo','mode','finish','leader','turn','addMyth','token','remove','rotate','move'])

/** Deriva opções legais estritamente da vista filtrada do assento. */
export function legalOptions(visible,seat){
 const lang=visible?.locale?.lang||'pt-BR'
 const options=[]
 if(!visible||visible.status!=='game')return options
 const p=visible.players?.[seat]
 if(!p||p.defeated)return options

 // 1. Decisão aberta: somente o proprietário recebe opções; outro assento recebe [].
 if(visible.question){
  const q=visible.question
  if(q.seat!==seat||q.type==='waiting')return options
  if(Array.isArray(q.options)&&q.options.length){
   for(const [idx,opt] of q.options.entries()){
    const value=Array.isArray(opt)?opt[0]:(typeof opt==='object'&&opt!==null?(opt.value??opt.id??idx):opt)
    const label=Array.isArray(opt)?String(opt[1]??opt[0]):(typeof opt==='object'&&opt!==null?(opt.label??opt.name??String(value)):String(opt))
    options.push({id:'answer:option:'+idx,kind:'answer',label,command:{a:'answer',nonce:q.nonce,value}})
   }
   return options
  }
  if(Array.isArray(q.destinations)&&q.destinations.length){
   for(const dest of q.destinations){
    options.push({id:'answer:dest:'+dest,kind:'answer',label:dest,command:{a:'answer',nonce:q.nonce,value:dest}})
   }
   return options
  }
  if(q.type==='harm'){
   options.push({id:'answer:harm:direct',kind:'answer',label:'Alocar perdas no investigador',command:{a:'answer',nonce:q.nonce,rows:[]}})
   return options
  }
  if(q.optional||q.canDecline){
   options.push({id:'answer:decline',kind:'answer',label:'Recusar',command:{a:'answer',nonce:q.nonce,accept:false}})
  }
  options.push({id:'answer:accept',kind:'answer',label:q.title||'Confirmar decisão',command:{a:'answer',nonce:q.nonce,accept:true}})
  return options
 }

 // 2. Encontro guiado aberto pelo próprio assento.
 if(visible.story){
  if(visible.story.i!==seat)return options
  for(const choice of visible.story.choices||[]){
   const value=choice.value??choice.id
   options.push({id:'story:'+value,kind:'storyChoice',label:choice.label||String(value),command:{a:'storyChoice',value}})
  }
  return options
 }

 // 3. Teste aberto pelo próprio assento (manipulação e confirmação).
 if(visible.test){
  if(visible.test.i!==seat)return options
  const roll=visible.roll
  if(visible.rolling&&roll&&roll.i===seat){
   for(const r of [...(visible.resources||[]),...(visible.talents||[])]){
    if(!r.available||r.when!=='dice')continue
    options.push({id:'activate:'+r.id,kind:'activate',label:r.displayName||r.name,command:{a:'activate',id:r.id}})
   }
   if(roll.dice?.length){
    for(const sk of [...new Set(p.focus||[])]){
     options.push({id:'reroll:focus:'+sk,kind:'reroll',label:`${actionLabel('Concentrar',lang)} (${skillLabel(sk,lang)})`,command:{a:'reroll',cost:sk,index:0}})
    }
    if(p.stats?.Pistas>0){
     options.push({id:'reroll:clue',kind:'reroll',label:visible.locale?.terms?.['token.clue']||'Pista',command:{a:'reroll',cost:'Pistas',index:0}})
    }
   }
  }
  options.push({id:'resolve:confirm',kind:'resolve',label:'Confirmar teste',command:{a:'resolve'}})
  return options
 }

 // 4. Fase de ação no turno do próprio assento.
 if(visible.phase===0&&visible.turn===seat){
  const r=visible.restrictions||{}
  if(!r.Mover?.length){
   const money=p.stats?.Dinheiro||0
   for(const m of visible.moves||[]){
    if((m.cost||0)>money)continue
    const cmd=m.cost>0
     ?{a:'guided',name:'Mover',spot:m.spot,confirmRule:true,expected:visible.revision}
     :{a:'guided',name:'Mover',spot:m.spot}
    options.push({id:'action:move:'+m.spot,kind:'action',label:`${actionLabel('Mover',lang)} · ${m.spot}`,cost:m.cost||0,command:cmd})
   }
  }
  if(!r['Coletar recursos']?.length){
   options.push({id:'action:gather',kind:'action',label:actionLabel('Coletar recursos',lang),command:{a:'action',name:'Coletar recursos'}})
  }
  if(!r.Concentrar?.length){
   const focusLimit=visible.focusLimit??2
   for(const sk of Object.keys(visible.skills||{})){
    if((p.focus||[]).includes(sk))continue
    if((p.focus||[]).length>=focusLimit&&p.focus?.length){
     options.push({id:'action:focus:'+sk,kind:'action',label:`${actionLabel('Concentrar',lang)} · ${skillLabel(sk,lang)}`,command:{a:'guided',name:'Concentrar',key:sk,drop:p.focus[0]}})
    }else{
     options.push({id:'action:focus:'+sk,kind:'action',label:`${actionLabel('Concentrar',lang)} · ${skillLabel(sk,lang)}`,command:{a:'guided',name:'Concentrar',key:sk}})
    }
   }
  }
  if(!r.Analisar?.length){
   options.push({id:'action:research',kind:'action',label:actionLabel('Analisar',lang),command:{a:'guided',name:'Analisar'}})
  }
  if(!r.Defender?.length){
   options.push({id:'action:ward',kind:'action',label:actionLabel('Defender',lang),command:{a:'guided',name:'Defender'}})
  }
  if(!r.Atacar?.length){
   const monstersHere=(visible.table||[]).filter(c=>c.zone==='Mapa'&&c.spot===p.spot&&c.monster)
   for(const m of monstersHere){
    options.push({id:'action:attack:'+m.id,kind:'action',label:`${actionLabel('Atacar',lang)} · ${m.name}`,command:{a:'guided',name:'Atacar',id:m.id}})
   }
   for(const vt of visible.scenarioState?.virtualTargets||[]){
    options.push({id:'action:attack:'+vt.id,kind:'action',label:`${actionLabel('Atacar',lang)} · ${vt.name}`,command:{a:'guided',name:'Atacar',id:vt.id}})
   }
  }
  if(!r.Evadir?.length){
   options.push({id:'action:evade',kind:'action',label:actionLabel('Evadir',lang),command:{a:'guided',name:'Evadir'}})
  }
  for(const res of [...(visible.resources||[]),...(visible.talents||[])]){
   if(!res.available||res.when==='dice')continue
   options.push({id:'activate:'+res.id,kind:'activate',label:res.displayName||res.name,command:{a:'activate',id:res.id}})
  }
  for(const opp of visible.opportunities||[]){
   if(!opp.available)continue
   options.push({id:'opportunity:'+opp.key,kind:'opportunity',label:opp.title||opp.name||opp.key,command:{a:'opportunity',key:opp.key}})
  }
  options.push({id:'turn:next',kind:'turn',label:'Encerrar turno',command:{a:'next'}})
 }
 return options
}

/** Projeção completa para um bot leitor (vista filtrada + opções legais derivadas exclusivamente dela). */
export function botView(g,seat,opts={}){
 const visible=project(g,seat,{isHost:false,lang:opts.lang})
 return {
  ...visible,
  seat,
  role:'bot',
  legalOptions:legalOptions(visible,seat),
 }
}

/**
 * Simula uma intenção legal sobre uma cópia cega da vista do assento com hipóteses declaradas.
 * - Zero mutação do estado autoritativo `g`.
 * - Zero consumo do gerador real de aleatoriedade.
 * - Invariante a pilhas ocultas, ordem da bolsa, mãos alheias e faces encobertas.
 */
export function simulate(g,seat,command,hypotheses={},opts={}){
 check(g&&g.players?.[seat],'Assento inválido para simulação.')
 check(command&&typeof command==='object'&&typeof command.a==='string','Comando de simulação inválido.')
 check(!ADMIN_OR_MANUAL_COMMANDS.has(command.a),'Um bot não pode simular comandos administrativos ou de correção manual.','not_authorized')
 check(!HIDDEN_ONLY_COMMANDS.has(command.a),'Não é possível simular operações que dependem da ordem oculta de pilhas ou bolsa.','hidden_information')
 check(!(command.a==='resolve'&&command.manual),'Um bot não pode simular encerramento manual de teste.','not_authorized')

 const sandbox=blindGameForSeat(g,seat)
 if(command.id){
  const target=sandbox.table?.find(c=>c.id===command.id)
  check(!target?.publicConcealed,'Não é possível simular interação com monstro encoberto antes de revelar sua face.','hidden_information')
 }

 const input=structuredClone(command)
 const {result:next,used}=withHypotheses(hypotheses,()=>{
  try{
   return apply(sandbox,seat,input,{isHost:false,isBot:true})
  }catch(e){
   if(e?.reasonCode||e?.review)throw e
   if(String(e?.message||'').includes('__hidden__')||String(e?.message||'').includes('__concealed__')||e instanceof TypeError){
    const hiddenErr=new Error('Simulação interrompida: o caminho depende de informação oculta inacessível.')
    hiddenErr.reasonCode='hidden_information'
    throw hiddenErr
   }
   throw e
  }
 })

 const projectedView=project(next,seat,{isHost:false,lang:opts.lang})
 return {
  revision:g.revision,
  projectedRevision:next.revision,
  hypotheses:used,
  view:projectedView,
  legalOptions:legalOptions(projectedView,seat),
  log:next.log.slice(sandbox.log.length),
 }
}
