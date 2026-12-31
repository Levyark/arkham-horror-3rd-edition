// Os gatilhos são calculados no servidor a partir das mudanças desta jogada.
// As tarefas serializáveis aguardam a conclusão de um teste ou encontro em curso.
import {mark,ready,condition,focusChoices,stamp} from './effects.js'
import {funds,pay} from './funds.js'
import {skills} from './library.js'
import {cityOf,districtOf,sameNeighborhood} from './scenario.js'
import {dispatch,oncePerRound} from './brain-web.js'
import {isPublicResource,recordCardUse} from './metrics.js'
export function reactions({kit,creatures,cards,people,spots,labels,remove,draw,put,shuffle,doom,event,powers,check,useCard}){
 const group=(g,a,b)=>a===b||sameNeighborhood(a,b,creatures.map(g))
 const step=(i,id,extra={})=>({type:'response',i,id,...extra})
 const resource=(g,i,id)=>kit.list(g,i,false).find(r=>r.tts===id)
 const limited=id=>oncePerRound(id)
 const can=(g,i,id)=>{const r=resource(g,i,id);return r&&!r.tradeLocked&&(!limited(id)||ready(g,i,'response'+id))}
 function engage(g,i,c){
  if(!g.auto||!c||g.players[i]?.defeated)return null
  if(!creatures.engaged(g,i).some(x=>x.id===c.id))return null
  if(c.engageReacted===i||Array.isArray(c.engageReacted)&&c.engageReacted.includes(i))return null
  if(!can(g,i,708200))return null
  if(c.engaged===i)c.engageReacted=i
  else c.engageReacted=Array.isArray(c.engageReacted)?[...c.engageReacted,i]:[i]
  return step(i,708200,{monster:c.id})
 }
 const title=id=>skills.cartas[id].nome
 const harm=(i,source,damage,horror)=>({type:'harm',i,source,damage,horror,direct:true})
 function doomDraw(g,actor){
  const owners=g.players.flatMap((p,i)=>{
   if(p.defeated||!can(g,i,713000))return []
   const plans=dispatch(i,p,people[p.hero],kit.list(g,i,false),{tipo:'ao_comprar_mito',ator:i===actor?'proprio':'outro',ficha_mito:'perdicao'})
   return !plans||plans.some(h=>h.tts===713000)?[i]:[]
  })
  if(!owners.length)return false
  creatures.queue(g,step(owners.shift(),713000,{owners}))
  return true
 }
 function collectEffects(g,i){
  const p=g.players[i]
  if(!g.auto||!p||p.defeated)return []
  const inv=new Set(kit.list(g,i,false).map(r=>r.tts))
  const list=[]
  const push=(id,extra)=>{if(inv.has(id)&&can(g,i,id))list.push({trigger:'collect',title:title(id),result:'reaction',optional:true,frequency:'always',step:step(i,id,extra)})}
  const plans=dispatch(i,p,people[p.hero],kit.list(g,i,false),{tipo:'apos_coletar_recursos',ator:'proprio'},
   {vizinhanca:labels[districtOf(p.spot,creatures.map(g))],cidade:cityOf(p.spot,creatures.map(g)),mapa_perdicao:g.tokens.some(t=>t.type==='Perdição')})
  if(plans){
   for(const plan of plans){
    if(plan.tts===62307&&inv.has(62307)&&can(g,i,62307))list.push({trigger:'collect',title:title(62307),result:'bellhop',optional:false,frequency:'always',id:62307})
    if(plan.tts===62301&&g.piles.feiticos.length)push(62301)
    if(plan.tts===90400&&g.tokens.some(x=>x.type==='Perdição'))push(90400)
    if(plan.tts===43600&&inv.has(43600)&&can(g,i,43600)){
     const hasAny=g.players.some((q,j)=>!q.defeated&&group(g,p.spot,q.spot)&&focusChoices(g,j,kit,people,{only:'Conhecimento'}).length)
     if(hasAny)list.push({trigger:'collect',title:title(43600),result:'docent',optional:true,frequency:'always',id:43600,owner:i})
    }
   }
  }
  if(districtOf(p.spot,creatures.map(g))==='zona_sul'&&p.stats.Espólios&&focusChoices(g,i,kit,people).length)push(42400)
  return list
 }
 function endTurnTasks(g,i){
  const p=g.players[i]
  if(!g.auto||!p||p.defeated)return []
  const inv=new Set(kit.list(g,i,false).map(r=>r.tts))
  const done=new Set(p.endTurnUsed||[])
  const tasks=[]
  const markEnd=id=>{p.endTurnUsed=[...(p.endTurnUsed||[]),id]}
  if(!done.has(90000)&&inv.has(90000)&&can(g,i,90000)&&resource(g,i,90000)?.horror){markEnd(90000);tasks.push(step(i,90000))}
  if(!done.has(710700)&&inv.has(710700)&&can(g,i,710700)&&creatures.engaged(g,i).length&&p.stats.Vida>=2){markEnd(710700);tasks.push(step(i,710700))}
  if(!done.has(92300)&&inv.has(92300)){markEnd(92300);tasks.push({type:'doom',spot:p.spot})}
  return tasks
 }
 function collect(before,g,m,actor){
  if(!g.auto||!before.table||g.status!=='game'||!before.auto)return
  creatures.events.collect(before,g)
  const tasks=[]
  const changed=g.table.filter(c=>c.zone==='Códice'&&!before.table.some(x=>x.id===c.id&&x.zone===c.zone&&x.side===c.side))
  const newDoom=g.tokens.filter(c=>c.type==='Perdição'&&!before.tokens.some(x=>x.id===c.id))
  const removed=before.tokens.filter(c=>c.type==='Perdição'&&!g.tokens.some(x=>x.id===c.id))
  const spawned=creatures.monsters(g).filter(c=>c.spot&&!before.table.some(x=>x.id===c.id&&x.spot))
  const removedFocus=before.players.flatMap((p,j)=>{
   if(p.hero!==g.players[j]?.hero||g.players[j].defeated)return []
   const rest=[...g.players[j].focus]
   return p.focus.filter(k=>{const n=rest.indexOf(k);if(n<0)return true;rest.splice(n,1);return false})
  })
  const healed=[]
  for(const [j,q] of g.players.entries()){
   if(q.hero!==before.players[j]?.hero||q.defeated)continue
   const old=before.players[j]
   for(const key of ['Vida','Sanidade'])if(q.stats[key]>old.stats[key])healed.push({j,key})
   for(const r of kit.list(g,j,false).filter(r=>r.type==='Aliado')){
    const previous=kit.list(before,j,false).find(x=>x.id===r.id)
    if(!previous)continue
    if(previous.damage>r.damage)healed.push({j,key:'Vida',ally:r.id})
    if(previous.horror>r.horror)healed.push({j,key:'Sanidade',ally:r.id})
   }
  }
  for(const [i,p] of g.players.entries()){
   const old=before.players[i]
   if(!old||p.hero!==old.hero||p.defeated)continue
   const inv=new Set(kit.list(g,i,false).map(r=>r.tts))
   const here=creatures.monsters(g).filter(c=>c.spot===p.spot)
   const add=(id,extra)=>{if(inv.has(id)&&can(g,i,id))tasks.push(step(i,id,extra))}
   if(i===actor&&m.a==='action'&&m.name==='Coletar recursos'){
    const plans=dispatch(i,p,people[p.hero],kit.list(g,i,false),{tipo:'apos_coletar_recursos',ator:'proprio'},
     {vizinhanca:labels[districtOf(p.spot,creatures.map(g))],cidade:cityOf(p.spot,creatures.map(g)),mapa_perdicao:g.tokens.some(t=>t.type==='Perdição')})
    if(plans){
     for(const plan of plans)if([42300,43500].includes(plan.tts))add(plan.tts,{cost:plan.custos_ops[0],heal:plan.efeitos_ops[0]})
    }else{add(42300);add(43500)}
   }
   if(i===actor&&m.a==='guided'&&m.name==='Mover'){
    if(p.distance-old.distance>2)add(42600)
    if(old.stats.Dinheiro>p.stats.Dinheiro||(old.counters?.['Cobrando Favores']||0)>(p.counters?.['Cobrando Favores']||0))add(89600)
   }
   if(p.spot!==old.spot&&inv.has(707700)&&!g.astral&&!before.astral){
    for(const [j,q] of g.players.entries())if(q.spot===old.spot&&j!==i&&!q.defeated&&!creatures.engaged(g,j).length)
     tasks.push(step(j,707700,{owner:i,dest:p.spot}))
   }
   if(changed.length)add(62300)
   const receipt=g.receipts?.[i]
   if(receipt&&!receipt.manual&&!receipt.headline&&receipt.id!==before.receipts?.[i]?.id&&creatures.map(g).spots[receipt.spot]?.[2]==='ruas')add(62304)
   if(receipt&&!receipt.manual&&!receipt.headline&&receipt.id!==before.receipts?.[i]?.id&&districtOf(receipt.spot,creatures.map(g))==='universidade_do_miskatonic')add(565604)
   if(g.bag.length>before.bag.length)add(42700)
   if(!old.stats.Atraso&&p.stats.Atraso)add(90900)
   if(removed.some(t=>t.spot===p.spot)&&!g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição'))add(90300)
   if(inv.has(709000)){
    const map=creatures.map(g)
    for(const t of newDoom)if(group(g,t.spot,p.spot))add(709000,{token:t.id,newAnomaly:!before.tokens.some(x=>x.type==='Anomalia'&&x.spot===districtOf(t.spot,map))})
    for(const c of spawned)if(group(g,c.spot,p.spot))add(709000,{monster:c.id})
   }
   for(const c of spawned)if(!creatures.info(g,c).human)add(89800)
   for(const c of here){
    const prior=before.table.find(x=>x.id===c.id)
    const reacted=c.engageReacted===i||Array.isArray(c.engageReacted)&&c.engageReacted.includes(i)
    if(c.engaged===i&&prior?.engaged!==i&&!reacted){c.engageReacted=i;add(708200,{monster:c.id})}
   }
   const prevEngaged=creatures.engaged(before,i)
   const nowEngagedIds=new Set(creatures.engaged(g,i).map(c=>c.id))
   for(const prior of prevEngaged){
    const c=creatures.monsters(g).find(x=>x.id===prior.id)
    if(c&&!nowEngagedIds.has(c.id)&&c.interceptedFrom!==i)add(709900,{monster:c.id})
   }
   if(here.length&&!g.astral&&!before.astral&&(old.spot!==p.spot||here.some(c=>!c.armyReacted&&before.table.find(x=>x.id===c.id)?.spot!==p.spot)))add(710500)
   if(p.stats.Espólios>old.stats.Espólios||p._lootGained){add(62309);add(90500)}
   if(before.test?.i===i&&before.liveRoll?.context==='Feitiço'&&m.a==='resolve'&&!m.manual)add(90800)
   if(before.phase===1&&g.phase===2)add(44900)
   if(before.phase===0&&before.turn===i&&(g.phase!==0||g.done.includes(i)&&!before.done.includes(i))){
    const doneEnd=new Set(p.endTurnUsed||[])
    if(!doneEnd.has(90000))add(90000)
    if(!doneEnd.has(710700))add(710700)
    if(!doneEnd.has(92300)&&inv.has(92300))tasks.push({type:'doom',spot:p.spot})
   }
   for(const change of healed)if(g.players[change.j].spot===p.spot){
    if(change.key==='Sanidade')add(44000,change)
    add(712200,change)
   }
   for(const skill of removedFocus)add(712300,{skill})
   if(!inv.has(62313)&&resource(before,i,62313)&&!g.table.some(c=>cards[c.key].tts===62313&&c.owner!=null)){
    tasks.push({type:'extraMyth',i},{type:'extraMyth',i})
   }
  }
  for(const c of creatures.monsters(g)){delete c.interceptedFrom;delete c.armyReacted}
  for(const p of g.players)delete p._lootGained
  if(tasks.length)(g.afterEffects??=[]).push(tasks)
 }
 function run(g,t,ask){
  const {id,i}=t,p=g.players[i],source=title(id),owner=t.owner??i
  if(p.defeated||!can(g,owner,id))return
  const r=resource(g,owner,id),s=p.stats
  const options=[]
  const option=(value,text,fn)=>options.push([String(value),text,fn])
  const yes=(text,fn)=>option('yes',text,fn)
  if(id===43800){
   if(s.Vida<kit.health(g,i))option('life','Recuperar 1 vida',()=>powers.restore(g,i,'Vida'))
   option('money','Receber $1',()=>s.Dinheiro++)
  }
  if(id===44600||id===43600){
   if(id===44600&&s.Sanidade<people[p.hero].sanity)option('mind','Recuperar 1 sanidade',()=>powers.restore(g,i,'Sanidade'))
   for(const [k,label] of focusChoices(g,i,kit,people,{only:id===43600?'Conhecimento':null}))option(k,label,()=>{
    const [key,drop]=k.split('|');powers.focus(g,i,{key,drop})
   })
  }
  if(id===62301&&g.piles.feiticos.length)yes('Testar Conhecimento −1 para receber um feitiço',()=>{
   g.test={i,name:source,spot:p.spot,library:id}
   powers.roll(g,i,'Conhecimento',-1,source)
  })
  if(id===90400){
   const tokens=g.tokens.filter(x=>x.type==='Perdição')
   if(!t.origin)for(const origin of new Set(tokens.map(x=>x.spot)))option(origin,'Retirar de '+origin,()=>g.steps.unshift(step(i,id,{origin})))
   else for(const dest of Object.keys(creatures.map(g).adjacent))if(dest!==t.origin)option(dest,'Colocar em '+dest,()=>{
    const batch=tokens.filter(x=>x.spot===t.origin)
    for(const token of batch)remove(g,token)
    for(const token of batch)doom(g,dest)
   })
  }
  if(id===708300)for(const {label,seat,weapon} of powers.weapons(g,i)){
   option(options.length,'Associar a '+label,()=>Object.assign(kit.state(g,i,r),{seat,weapon}))
  }
  if(id===713000){
   if(t.answer==='skip'){
    if(t.owners.length)g.steps.unshift(step(t.owners.shift(),id,{owners:t.owners}))
    else g.mythDetail=event(g,'doom')
    return
   }
   yes('Ignorar a ficha e atrair os monstros preparados por 1 espaço',()=>{
    g.mythDetail=source+' · ficha ignorada'
    for(const c of creatures.monsters(g))if(c.spot&&!c.exhausted&&c.engaged==null&&!creatures.info(g,c).keywords?.includes('épico'))
     creatures.queue(g,{type:'walk',id:c.id,dest:p.spot,left:1})
   })
  }
  if(id===565604){
   const hasDeckTome=g.piles.itens.some(k=>kit.definition(k)?.tome)
   if(hasDeckTome){
    const receiveTome=()=>{
     const pile=g.piles.itens,j=pile.findIndex(k=>kit.definition(k)?.tome)
     if(j<0)return
     const skipped=pile.splice(0,j),c=put(g,pile.shift(),'Mão',i)
     pile.push(...shuffle(skipped))
     powers.received(g,c)
    }
    const ownedTomes=kit.list(g,i,false).filter(x=>x.tome&&x.tts!==993200)
    if(ownedTomes.length){
     for(const tome of ownedTomes)option(tome.id,'Descartar '+tome.name+' e receber 1 tomo',()=>{
      kit.discard(g,i,tome)
      receiveTome()
     })
    }else{
     yes('Receber 1 tomo',receiveTome)
    }
   }
  }
  if(id===62304)for(const item of kit.list(g,i,false).filter(x=>x.type==='Item'&&x.price&&x.tts!==993200)){
   for(const c of g.table.filter(c=>c.zone==='Vitrine')){
    if(!(kit.definition(c.key)?.price<=item.price))continue
    option(options.length,item.name+' → '+creatures.displayName(c),()=>{
     kit.discard(g,i,item)
     c.zone='Mão';c.owner=i;powers.received(g,c)
     if(g.piles.itens.length)draw(g,'itens',i,'Vitrine')
    })
   }
  }
  const local=creatures.monsters(g).filter(c=>c.spot===p.spot)
  const enemy=local.find(c=>c.id===t.monster)
  const token=g.tokens.find(x=>x.type==='Perdição'&&x.spot===p.spot)
  const restore=(j,ally,key,n=1)=>{
   if(!ally)powers.restore(g,j,key,n)
   else{
    const state=kit.state(g,j,ally),k=key==='Vida'?'damage':'horror'
    state[k]=Math.max(0,ally[k]-n)
   }
  }
  const damageCard=(key,n=1)=>{
   const state=kit.state(g,i,r)
   state[key]=r[key]+n
   if(state[key]>=(key==='damage'?r.hp:r.san))kit.discard(g,i,r)
  }
  if([42300,43500,44000,712200,42700,90300].includes(id)){
   for(const [j,q] of g.players.entries()){
    if(q.defeated||q.spot!==p.spot||[42700,90300].includes(id)&&j!==i)continue
    if(id===44000&&t.j!==j)continue
    const allies=kit.list(g,j,false).filter(r=>r.type==='Aliado')
    for(const a of [null,...allies]){
     if(id===712200&&j===t.j&&a?.id===t.ally||id===44000&&a?.id!==t.ally||id===42700&&a)continue
     for(const key of ['Vida','Sanidade']){
      const life=key==='Vida'
      if(life&&[43500,44000,90300].includes(id)||!life&&id===42300)continue
      if(a?!a[life?'damage':'horror']:q.stats[key]>=(life?kit.health(g,j):people[q.hero].sanity))continue
      option(options.length,(a?j===i?a.name:'Aliado de '+q.name:q.name)+' · recuperar 1 de '+key,()=>{
       if(id===42300||id===43500)damageCard(life?'damage':'horror',t.cost?.quantidade)
       restore(j,a,key,t.heal?.quantidade)
      })
     }
    }
   }
  }
  if([42600,42400,89800,705400].includes(id)&&(![42400,89800].includes(id)||s.Espólios)){
   for(const [k,label] of focusChoices(g,i,kit,people))option(k,label,()=>{
    if(id===705400){creatures.queue(g,harm(i,source,0,1));event(g,'clue')}
    else if(id!==42600)powers.spendLoot(g,i,1)
    const [key,drop]=k.split('|');powers.focus(g,i,{key,drop})
   })
  }
  if(id===709000){
   const c=creatures.monsters(g).find(c=>c.id===t.monster)
   const tok=g.tokens.find(x=>x.id===t.token)
   if(c)yes('Descartar '+creatures.displayName(c),()=>useCard(g,i,{id:c.id,op:'discard'}))
   if(tok)yes('Cancelar perdição · '+tok.spot,()=>{
    remove(g,tok)
    const map=creatures.map(g),nb=districtOf(tok.spot,map),anomaly=g.tokens.find(x=>x.type==='Anomalia'&&x.spot===nb)
    const rest=g.tokens.filter(x=>x.type==='Perdição'&&districtOf(x.spot,map)===nb)
    if(t.newAnomaly&&anomaly&&rest.length<5&&!rest.some(x=>rest.filter(y=>x.spot===y.spot).length>=3))remove(g,anomaly)
   })
  }
  if(id===62300){
   for(const x of g.tokens.filter(x=>x.type==='Perdição'))option(x.id,'Remover perdição · '+x.spot,()=>remove(g,x))
   yes('Fazer aparecer uma pista',()=>event(g,'clue'))
  }
  if(id===89600)for(const x of creatures.moves(g,i,1))option(x.spot,x.spot,()=>creatures.relocate(g,i,x.spot))
  if(id===90000&&r.horror)yes('Colocar 1 perdição e curar até 2 horrores',()=>{doom(g,p.spot);restore(i,r,'Sanidade',2)})
  if(id===90500&&r.horror)yes('Recuperar 1 de sanidade',()=>restore(i,r,'Sanidade'))
  if(id===90800&&s.Espólios&&token)yes('Gastar 1 espólio e remover 1 perdição',()=>{powers.spendLoot(g,i,1);remove(g,token)})
  if(id===62309&&token&&s.Espólios)for(const a of [null,...kit.list(g,i).filter(x=>x.type==='Aliado'&&x.horror)])
   option(a?.id||'self','Trocar o espólio por remoção e cura · '+(a?.name||p.name),()=>{s.Espólios--;kit.discard(g,i,r);remove(g,token);restore(i,a,'Sanidade',2)})
  if(id===707700&&!creatures.engaged(g,i).length)yes('Acompanhar até '+t.dest,()=>creatures.relocate(g,i,t.dest))
  if(id===712300&&t.deliver==null)yes('Guardar '+t.skill,()=>{(kit.state(g,i,r).notes??=[]).push(t.skill)})
  if(id===712300&&t.deliver!=null){
   const q=g.players[t.deliver],state=kit.state(g,i,r)
   if(q.spot===p.spot&&q.focus.length<kit.focusLimit(g,t.deliver))for(const k of new Set(state.notes)){
    if(!q.focus.includes(k))option(k,'Entregar '+k+' a '+q.name,()=>{
     q.focus.push(k);state.notes.splice(state.notes.indexOf(k),1)
     g.steps.unshift({...t,answer:null})
    })
   }
  }
  if(id===706400)for(const [j,q] of g.players.entries()){
   if(q.defeated)continue
   const add=(label,fn)=>option(options.length,q.name+' · '+label,()=>{
    fn()
    if(t.left>1)g.steps.unshift({...t,left:t.left-1,answer:null})
   })
   if(q.stats.Vida<kit.health(g,j))add('Recuperar 1 vida',()=>powers.restore(g,j,'Vida'))
   if(q.stats.Sanidade<people[q.hero].sanity)add('Recuperar 1 sanidade',()=>powers.restore(g,j,'Sanidade'))
   if(q.condition)add('Descartar '+q.condition,()=>{q.condition=null})
   if(q.mood)add('Descartar '+q.mood,()=>{q.mood=null})
   for(const c of g.table.filter(c=>c.owner===j&&['maculados','procurados','pactos'].includes(cards[c.key].deck)))
    add('Descartar condição',()=>useCard(g,j,{id:c.id,op:'discard'}))
  }
  const switchEnemy=id===709900?creatures.monsters(g).find(c=>c.id===t.monster):null
  if(id===709900&&switchEnemy)yes('Causar 1 dano a '+creatures.displayName(switchEnemy),()=>powers.damageMonster(g,i,switchEnemy,1,false,{disengage:true}))
  if(id===44900&&funds(p))for(const c of local.filter(x=>creatures.exhaustible(x)&&!creatures.info(g,x).epic&&!creatures.info(g,x).locked))
   option(c.id,'Gastar $1 e exaurir '+creatures.displayName(c),()=>{pay(p,1);creatures.setState(c,null,true)})
  if(id===710700&&creatures.engaged(g,i).length)for(let n=2;n<=s.Vida;n++)option(n,'Sofrer '+n+' danos diretos e causar '+(n-1)+' a cada monstro',()=>{
   creatures.queue(g,harm(i,source,n,0))
   for(const c of creatures.engaged(g,i))powers.damageMonster(g,i,c,n-1)
  })
  if(id===710500&&!s.Atraso)for(const c of local)option(c.id,'Ficar atrasado e atacar '+creatures.displayName(c),()=>{
   s.Atraso=1;if(!c.exhausted)creatures.setState(c,i)
   g.steps.unshift({type:'counterTest',i,id:c.id,skill:creatures.info(g,c).attackSkill})
  })
  if(id===708200&&enemy)yes('Causar 1 dano ao crucifixo para testar Determinação',()=>{
   damageCard('damage')
   g.test={i,name:source,spot:p.spot,library:id,target:enemy.id}
   powers.roll(g,i,'Determinação',0,source,{},r)
  })
  if(id===90900&&s.Atraso)for(const spot of creatures.unstable(g).filter(x=>x!==creatures.closedSpot(g)))option(spot,'Remover atraso e ir para '+spot,()=>{
   for(const c of creatures.engaged(g,i))creatures.setState(c)
   creatures.relocate(g,i,spot);condition(p,'Motivado');s.Atraso=0;p.wasDelayed=false
  })
  // Passar no teste da Arma Enfeitiçada obriga a associar.
  const forced=id===708300
  if(!options.length||t.answer==='skip'&&!forced)return
  if(t.answer==null)return ask(g,t,{type:'pick',seat:i,personal:true,title:source,options:[...options.map(([k,label])=>[k,label]),...(forced?[]:[['skip','Passar']])]})
  const selected=options.find(([k])=>k===t.answer)
  check(selected,'Opção de reação encerrada.')
  if(limited(id))mark(g,i,'response'+id)
  if(r){const st=kit.state(g,owner,r);if(st)st.usedPhase=stamp(g,'phase')}
  recordCardUse(g,owner,source,r?.type||'Habilidade',{pub:isPublicResource(g,owner,r),ability:!r||r.type==='Habilidade'})
  selected[2]()
 }
 return {collect,collectEffects,endTurnTasks,run,doomDraw,engage}
}
