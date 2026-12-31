import {debts} from './reckoning.js'
import {emit,mark,ready,stamp,condition} from './effects.js'
import {randomUUID,randomInt} from './random.js'
import {pieceID} from './random.js'

// A fila é privada. A vista pública só informa quem deve decidir e as escolhas
// do passo atual. As alocações e os IDs de recursos são exclusivos do dono.
import {onVictimDefeated,acceptShotsAlliance,refuseShotsAlliance,findOrDrawGangMonster,resolveBound122Appeal,spawnBystander,findCodex,addCodex,backCodex,spreadTerror} from './scenario.js'
import {EPIC_TTS,SPIRIT_TTS,LODGE_TTS} from './scenarios-data.js'
import {isPublicResource,recordCardUse,recordHarmDetail,recordMonsterAttack} from './metrics.js'
export function decisions({remove,responses,locs,labels,status,reckoner,draw,cards,useCard,resolveMyth,mythos,finishEvent,partner,rumor,handleEffects,doom,creatures,kit,check,defeat,trigger,cast,continueCast,paid,damageMonster,people,heal,roll,put,shuffle,event,completeTurn}){
 const social=['exchange','copy','follow','intercept','prey','silas']
 const waiting=Symbol('aguardar')
 const assignable=r=>r.hp>r.damage||r.san>r.horror
 const prevent=r=>!r.spent&&r.when==='harm'
 function harm(g,i,damage,horror,source,extra={}){
  creatures.queue(g,{type:'harm',i,damage,horror,source,...extra})
 }
 function allocate(g,t,answer){
  const i=t.i,p=g.players[i],items=kit.list(g,i)
  const rows=answer.rows??[],used=new Set()
  check(Array.isArray(rows)&&rows.length<=items.length,'Alocação inválida.')
  let damage=t.damage,horror=t.horror,blackCat=0,dogHit=false
  let absorbedDamage=0,absorbedHorror=0,preventedDamage=0,preventedHorror=0
  const attackerInit=t.attack&&creatures.monsters(g).find(x=>x.id===t.id)
  if(t.attack)recordMonsterAttack(g,i,attackerInit?creatures.displayName(attackerInit):'Monstro')
  if(answer.cancelAttack){
   const pat=items.find(r=>r.name==='Patavinas')
   check(t.attack&&pat,'Esta carta não pode evitar o ataque.')
   recordCardUse(g,i,pat.name,pat.type||'Item',{pub:true,discarded:1})
   recordHarmDetail(g,i,{preventedDamage:t.damage,preventedHorror:t.horror})
   kit.discard(g,i,pat)
   for(const c of creatures.engaged(g,i))creatures.setState(c,null,true)
   creatures.report(g,p.name+' evitou os ataques')
   return
  }
  if(answer.avoid){
   const amulet=items.find(r=>r.name==='Amuleto da Mamãe'&&!r.spent)
   check(amulet&&!t.direct,'Prevenção indisponível.')
   if(answer.avoid==='damage'&&damage){damage--;preventedDamage++}
   else if(answer.avoid==='horror'&&horror){horror--;preventedHorror++}
   else check(false,'Não há perda desse tipo.')
   recordCardUse(g,i,amulet.name,amulet.type||'Item',{pub:isPublicResource(g,i,amulet)})
   const st=kit.state(g,i,amulet);st.roundUsed=g.round;st.usedPhase=stamp(g,'phase')
  }
  const applied=[]
  for(const row of rows){
   const r=items.find(x=>x.id===row.id),d=row.damage,h=row.horror
   check(r&&!used.has(r.id)&&assignable(r)&&!t.direct,'Recurso indisponível.')
   used.add(r.id)
   check(Number.isInteger(d)&&d>=0&&d<=damage&&Number.isInteger(h)&&h>=0&&h<=horror,'Revise a quantidade distribuída.')
   const state=kit.state(g,i,r)
   const coat=d>=2&&r.name==='Colete à Prova de Balas'&&!r.spent
   const elder=h>=2&&r.name==='Amuleto do Símbolo Ancestral'&&!r.spent
   const actualD=d-Number(coat),actualH=h-Number(elder)
   check(d+r.damage<=r.hp&&h+r.horror<=r.san,'O recurso não suporta essa quantidade.')
   if(!d&&!h)continue
   if(coat||elder)state.roundUsed=g.round
   state.usedPhase=stamp(g,'phase')
   damage-=d;horror-=h
   absorbedDamage+=actualD;absorbedHorror+=actualH
   if(coat)preventedDamage++
   if(elder)preventedHorror++
   state.damage=r.damage+actualD;state.horror=r.horror+actualH
   if(actualH&&r.name==='Gato Preto'&&t.spell)blackCat++
   if(actualD&&r.name==='Cão de Rua')dogHit=true
   applied.push({r,state,actualH,actualD,d,h})
  }
  const attacker=t.attack&&creatures.monsters(g).find(x=>x.id===t.id)
  if(attacker&&creatures.info(g,attacker).rewards?.includes('alocar_dano_itens')){
   const left=items.filter(r=>r.type==='Item'&&r.hp>0).some(r=>r.hp>(kit.state(g,i,r)?.damage||0))
   check(!left||!damage&&!applied.some(x=>x.actualD&&x.r.type!=='Item'),'Fungo Ávido · atribua o dano a itens enquanto houver capacidade.')
  }
  if(t.mustAlly){
   const usedMap=new Map(applied.map(x=>[x.r.id,x]))
   const allies=items.filter(r=>r.type==='Aliado')
   const freeD=allies.some(r=>r.hp>(usedMap.get(r.id)?.state.damage??r.damage))
   const freeH=allies.some(r=>r.san>(usedMap.get(r.id)?.state.horror??r.horror))
   check(!freeD||!damage&&!applied.some(x=>x.d&&x.r.type!=='Aliado'),'Aloque o dano a um aliado enquanto houver capacidade.')
   check(!freeH||!horror&&!applied.some(x=>x.h&&x.r.type!=='Aliado'),'Aloque o horror a um aliado enquanto houver capacidade.')
  }
  p.stats.Vida=Math.max(0,p.stats.Vida-damage)
  p.stats.Sanidade=Math.max(0,p.stats.Sanidade-horror)
  if(absorbedDamage||absorbedHorror||preventedDamage||preventedHorror){
   recordHarmDetail(g,i,{absorbedDamage,absorbedHorror,preventedDamage,preventedHorror})
  }
  for(const {r,state,actualH,d,h} of applied){
   if(actualH&&r.tts===91700){
    const token=g.tokens.find(x=>x.type==='Perdição'&&x.spot===p.spot)
    if(token)remove(g,token)
   }
   const disc=r.name!=='Até o Fim dos Tempos'&&(r.hp&&state.damage>=r.hp||r.san&&state.horror>=r.san)
   recordCardUse(g,i,r.name,r.type||'Carta',{pub:disc||isPublicResource(g,i,r),count:1,absorbedDamage:d,absorbedHorror:h,discarded:disc?1:0})
   if(disc){
    kit.discard(g,i,r)
    if(r.type==='Aliado')onVictimDefeated(g,cards)
   }
   if(actualH&&r.name==='Amuleto de Fé'&&p.stats.Sanidade)p.stats.Sanidade=Math.min(people[p.hero].sanity,p.stats.Sanidade+1)
   if(actualH&&r.tts===42200)creatures.queue(g,{type:'effects',i,batch:[{title:r.name,result:'over',optional:true,frequency:'always'}]})
   if(actualH&&t.spell&&r.tts===64200)creatures.queue(g,{type:'prudence',i})
  }
  if(horror){trigger(g,i,'horror');emit(g,i,'horror')}
  if(damage)emit(g,i,'damage')
  if(t.attack){
   creatures.report(g,p.name+' · '+damage+' dano / '+horror+' horror · '+applied.length+' recurso(s)')
   const enemy=creatures.monsters(g).find(x=>x.id===t.id)
   if(enemy){
    if(creatures.info(g,enemy).keywords?.includes('alimentar_se')){
     const ally=applied.filter(x=>x.r.type==='Aliado').reduce((n,x)=>n+x.actualD,0)
     enemy.damage=Math.max(0,enemy.damage-damage-ally)
    }
    creatures.events.enqueue(g,i,enemy,'apos_ataque_monstro')
    if(cards[enemy.key].tts===EPIC_TTS[60]&&!p.defeated)creatures.queue(g,{type:'tsathogguaAfterAttack',i})
   }
   if(enemy&&damage&&creatures.info(g,enemy).cultist)trigger(g,i,'human',t.id)
   if(enemy&&damage&&kit.has(g,i,'Cruzado')&&ready(g,i,'Cruzado'))g.steps.unshift({type:'counterpunch',i,id:t.id})
   if(enemy&&(damage||dogHit)&&items.some(r=>r.name==='Cão de Rua'))damageMonster(g,i,enemy,1)
  }
  if(blackCat&&g.steps[0]?.type==='cast')g.steps[0].extra=(g.steps[0].extra||0)+blackCat
  if(!p.stats.Vida||!p.stats.Sanidade){
   const text=defeat(g,i)
   if(text)g.log.push({i,text})
  }
 }
 function ask(g,t,d){
  g.steps.unshift(t)
  g.question={nonce:randomUUID(),...d,...(t.pays?{pays:t.pays}:{})}
 }
 // Guia 432.7. Manter a dívida secreta enquanto houver uma janela de
 // rerrolagem. Dados avulsos não podem ser alterados como um teste.
 function pact(g,t){
  const i=t.i,c=g.table.find(c=>c.id===t.id&&c.owner===i&&cards[c.key].deck==='pactos')
  if(!c||g.players[i].defeated||t.answer==='manual'||t.answer==='done')return
  const choice=t.answer
  delete t.answer
  const count=kit.has(g,i,'Benção Sombria')?2:1
  const prompt=(title,options)=>ask(g,t,{seat:i,type:'pick',personal:true,title,options,pact:{id:c.id,dice:t.dice||[]}})
  if(choice==='resolve'){
   if([51800,51900].includes(cards[c.key].tts)&&c.side==='front'&&t.dice?.includes(1))return status.debt(g,i,c)
   const kind=debts[cards[c.key].tts]
   check(kind&&c.side==='front'&&t.dice?.includes(1),'A dívida continua oculta.')
   g.steps.unshift({type:'debt',kind,i,id:c.id})
   return
  }
  if(choice==='roll')t.dice=Array.from({length:count},()=>randomInt(1,7))
  if(!t.dice)return prompt('Pacto Obscuro · Acerto de Contas',[
   ['roll',count===2?'Benção Sombria · rolar 2 dados':'Rolar 1 dado'],['manual','Resolver manualmente']])
  if(choice?.startsWith('voice')){
   check(!t.used&&kit.has(g,i,'A Voz do Mensageiro'))
   t.used=true;t.repeat=choice.slice(5)
   g.steps.unshift({type:'harm',i,source:'A Voz do Mensageiro',damage:0,horror:1,pays:{i,id:'base:A Voz do Mensageiro',name:'A Voz do Mensageiro',code:'reroll'}},t)
   return
  }
  if(t.repeat){
   for(const pos of t.repeat)t.dice[Number(pos)]=randomInt(1,7)
   delete t.repeat
  }
  if(choice==='keep'){
   if(!t.dice.includes(1))return
   c.side='front'
   return prompt('Dívida revelada',[['resolve','Resolver a dívida'],['done','Continuar manualmente']])
  }
  const options=[['keep',t.dice.includes(1)?'Aceitar o resultado e revelar a dívida':'Manter o Pacto oculto']]
  if(!t.used&&kit.has(g,i,'A Voz do Mensageiro')){
   const cost='A Voz · sofrer 1 horror e rerrolar '
   t.dice.forEach((n,j)=>options.push(['voice'+j,cost+'o dado '+(j+1)]))
   if(t.dice.length===2)options.push(['voice01',cost+'os dois dados'])
  }
  prompt('Pacto Obscuro · confira a rolagem',options)
 }
 function advance(g){
  while(g.status==='game'&&!g.question&&g.steps?.length){
   if(g.bonusAction||g.test?.bonus)break
   const t=g.steps.shift()
   if(t.type==='onEngage'){
    const c=creatures.monsters(g).find(x=>x.id===t.id)
    const seat=t.hugeSeat??c?.engaged
    if(c&&seat!=null){
     const react=responses.engage(g,seat,c)
     if(react)g.steps.unshift(react)
     if(c.engaged!=null)creatures.events.enter(g,c.engaged,c,!g.test)
    }
    continue
   }
   if(t.type==='hydra75Engage'){
    const c=creatures.monsters(g).find(x=>x.id===t.id)
    if(!c||g.players[t.i]?.defeated||!creatures.engaged(g,t.i).includes(c))continue
    if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
    g.test={i:t.i,name:'Mãe Hidra (#75)',spot:g.players[t.i].spot,id:c.id}
    roll(g,t.i,'Determinação',0,'Mãe Hidra (#75)')
    break
   }
   if(t.type==='afterEngageAttack'||t.type==='defeatOnReveal'){
    const enemy=creatures.engaged(g,t.i).find(c=>c.id===t.id)
    if(!enemy||g.players[t.i].defeated){
     if(t.type==='afterEngageAttack'&&!g.players[t.i].defeated)(g.log??=[]).push({i:t.i,text:'Atacar · alvo não está mais disponível após reação; ataque pai encerrado'})
     continue
    }
    if(t.type==='defeatOnReveal'){creatures.events.defeat(g,t.i,enemy);continue}
    g.test={i:t.i,name:'Atacar',spot:enemy.spot,id:t.id,...(t.extra||{})}
    roll(g,t.i,t.skill,t.mod,'Atacar',t.options)
    break
   }
   if(t.type==='shiftDoom'){
    const doomHere=g.tokens.find(x=>x.type==='Perdição'&&x.spot===t.spot)
    if(doomHere){remove(g,doomHere);g.track.Perdição++}
    continue
   }
   if(t.type==='dropFocus'){
    const focus=g.players[t.i].focus
    if(!focus.length)continue
    if(!t.answer){
     ask(g,t,{type:'pick',seat:t.i,title:t.title,personal:true,options:[...new Set(focus)].map(k=>[k,'Descartar '+k])})
     break
    }
    focus.splice(focus.indexOf(t.answer),1)
    continue
   }
   if(t.type==='response'||t.type==='monsterEvent'){
    if(t.type==='monsterEvent')creatures.events.run(g,t,ask)
    else responses.run(g,t,ask)
    if(g.test?.library||g.test?.monsterEvent){
     if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
     break
    }
    continue
   }
   if(t.type==='counterpunch'||t.type==='counterTest'){
    const {i,id}=t,p=g.players[i],c=creatures.monsters(g).find(c=>c.id===id)
    if(!c||p.defeated||p.spot!==c.spot||t.answer==='skip')continue
    if(t.type==='counterTest'){
     if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
     g.test={i,name:'Atacar',spot:p.spot,id,counter:true}
     roll(g,i,t.skill||'Força',creatures.info(g,c).attack,'Atacar')
     break
    }
    if(!t.answer){
     ask(g,t,{seat:i,type:'pick',personal:true,title:'Cruzado · contra-atacar '+cards[c.key].name+'?',options:[['hit','Sofrer 1 dano direto e 1 horror direto e atacar'],['skip','Passar']]})
     break
    }
    mark(g,i,'Cruzado')
    recordCardUse(g,i,'Cruzado','Talento',{pub:true})
    g.steps.unshift({type:'harm',i,source:'Cruzado',direct:true,damage:1,horror:1},{type:'counterTest',i,id,skill:creatures.info(g,c).attackSkill})
    continue
   }
   if(t.type==='prudence'||t.type==='aquinnah'){
    const {i}=t,p=g.players[i],a=t.type==='aquinnah'
    const targets=creatures.monsters(g).filter(c=>c.spot===p.spot||!a&&creatures.map(g).adjacent[p.spot]?.includes(c.spot))
    if(p.defeated||!targets.length||t.answer==='skip')continue
    if(!t.answer){
     ask(g,t,{seat:i,type:'pick',personal:true,title:a?'Aquinnah · alocar 1 horror à aliada e evitar o ataque':'Prudence Douglas · causar 1 dano',options:[...targets.map(c=>[c.id,creatures.displayName(c)+' · '+c.spot]),['skip','Passar']]})
     break
    }
    if(a){
     const r=kit.list(g,i).find(r=>r.tts===89300)
     const disc=r.horror+1>=r.san
     recordCardUse(g,i,r.name,r.type||'Aliado',{pub:disc||isPublicResource(g,i,r),absorbedHorror:1,discarded:disc?1:0})
     kit.state(g,i,r).horror=r.horror+1
     if(disc)kit.discard(g,i,r)
     g.steps.shift()
    }else{
     const pru=kit.list(g,i).find(r=>r.tts===64200)
     recordCardUse(g,i,pru?.name||'Prudence Douglas','Aliado',{pub:isPublicResource(g,i,pru)})
    }
    damageMonster(g,i,targets.find(c=>c.id===t.answer),1)
    continue
   }
   if(t.type==='scry'){
    if(t.answer==='done')continue
    if(t.answer?.startsWith('drop:')){
     const d=t.answer.slice(5),pile=g.piles[d]
     check(t.seen.includes(d)&&pile.length&&cards[pile[0]].deck!=='eventos')
     pile.push(pile.shift());continue
    }
    if(t.answer){t.seen.push(t.answer);t.left--;delete t.answer}
    const decks=Object.keys(creatures.map(g).locs).filter(d=>g.piles[d]?.length&&!t.seen.includes(d))
    const picking=t.left>0&&decks.length
    const options=picking?decks.map(d=>[d,labels[d]]):t.seen.filter(d=>cards[g.piles[d][0]].deck!=='eventos').map(d=>['drop:'+d,'Descartar · '+labels[d]])
    if(!picking)options.push(['done','Manter todas'])
    ask(g,t,{seat:t.i,type:'pick',personal:true,title:'Clarividência · '+(picking?'escolha outra vizinhança':'descarte até uma carta'),options,
     peek:t.seen.map(d=>({id:'peek-'+t.serial+'-'+d,side:'front',name:labels[d]}))})
    break
   }
   if(t.type==='activate'&&!g.suspended&&t.lure==null){
    const c=creatures.monsters(g).find(x=>x.id===t.id)
    const seat=g.players.findIndex((p,j)=>!p.defeated&&!t.lurePassed?.includes(j)&&kit.list(g,j).some(r=>r.op==='lure'&&!r.spent))
    if(c&&seat>=0&&!c.exhausted&&c.engaged==null&&c.bribed!==g.round){
     ask(g,t,{type:'lure',seat,personal:true,title:'Atrair Monstro',label:creatures.displayName(c)})
     break
    }
   }
   if(t.type==='stock'){
    const stock=g.table.filter(c=>c.zone==='Vitrine')
    if(stock.length<=kit.shopSize(g))continue
    const max=Math.max(...stock.map(c=>kit.definition(c.key).price))
    const choices=stock.filter(c=>kit.definition(c.key).price===max)
    if(choices.length>1&&!t.answer){
     ask(g,t,{seat:t.i,type:'pick',title:'Descarte o item de maior valor · $'+max,options:choices.map(c=>[c.id,cards[c.key].name])})
     break
    }
    const c=t.answer?choices.find(c=>c.id===t.answer):choices[0]
    check(c);useCard(g,t.i,{op:'discard',id:c.id});continue
   }
   if(t.type==='extraMyth'){
    if(g.story||g.test){(g.afterEffects??=[]).push([t,...g.steps.splice(0)]);break}
    g.log.push({i:t.i,text:mythos(g,t.i,true)})
    if(g.story||g.test){
     if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
     break
    }
    continue
   }
   if(t.type==='reckonOrder'){reckoner.order(g,t,ask);continue}
   if(t.type==='reckonEffect'){reckoner.execute(g,t,ask);if(g.test?.statusCard)break;continue}
   if(t.type==='statusChoice'){status.choose(g,t,ask);continue}
   if(t.type==='immediateAttack'){
    const c=creatures.monsters(g).find(c=>c.id===t.id)
    if(c?.engaged!=null)g.steps.unshift({type:'attack',id:c.id,i:c.engaged})
    continue
   }
   if(t.type==='debt'){reckoner.debt(g,t,ask);continue}
   if(t.type==='pactHarm'){reckoner.harm(g,t);continue}
   if(t.type==='pact'){pact(g,t);continue}
   if(t.type==='doomOrder'){
    const options=t.orders.map(({order,diverted},j)=>[j,order.join(' → ')+' · '+diverted+' para a ficha do cenário'])
    ask(g,t,{type:'pick',seat:g.leader,options,title:'Ordem da perdição em '+t.area+' · a anomalia desvia as fichas seguintes'})
    break
   }
   if(t.type==='molly'){
    const i=t.i,choice={seat:i,personal:true,type:'pick'}
    if(g.players[i]?.defeated)continue
    if(!t.revealed){
     const cost=kit.list(g,i,false).filter(r=>['Item','Feitiço'].includes(r.type)&&r.tts!==993200)
     if(!cost.length||g.piles.feiticos.length<2||t.answer==='')continue
     if(t.answer===undefined){
      ask(g,t,{...choice,title:'Molly Maxwell · revelar dois feitiços?',options:[...cost.map(r=>[r.id,'Descartar '+r.name]),['','Passar']]})
      break
     }
     const chosen=cost.find(r=>r.id===t.answer)
     check(chosen,'Carta de custo indisponível.')
     recordCardUse(g,i,'Molly Maxwell','Aliado',{pub:true})
     kit.discard(g,i,chosen)
     t.revealed=Array.from({length:2},()=>{draw(g,'feiticos',i,'Mesa');return g.table.at(-1).id})
     const options=t.revealed.map(id=>[id,cards[g.table.find(c=>c.id===id).key].name])
     delete t.answer
     ask(g,t,{...choice,title:'Molly Maxwell · escolha um feitiço e descarte o outro',showCards:true,options})
     break
    }
    for(const id of t.revealed)useCard(g,i,{id,op:id===t.answer?'hand':'discard'})
    continue
   }
   if(t.type==='mist'){
    if(t.answer===undefined){ask(g,t,{seat:t.i,personal:true,type:'pick',title:t.token==null?'Atraída pelas Brumas · antes da compra':'Atraída pelas Brumas · '+g.lastMythName,
     options:[['replace','Sofrer 1 horror direto e colocar 1 perdição'],['normal',t.token==null?'Comprar e resolver a ficha':'Resolver a ficha']]});break}
    if(t.answer==='normal')g.log.push({i:t.i,text:resolveMyth(g,t.i,t.token,t.extra)})
    else{
     const p=g.players[t.i]
     if(t.token==null&&!t.extra)p.myth=(p.myth||0)+1
     else g.mythDetail='Efeito substituído'
     recordCardUse(g,t.i,'Atraída pelas Brumas','Talento',{pub:true})
     doom(g,p.spot);harm(g,t.i,0,1,'Atraída pelas Brumas',{direct:true})
    }
    continue
   }
   if(social.includes(t.type)){partner.step(g,t,ask);continue}
   if(['rumor','payRumor'].includes(t.type)){rumor.step(g,t,ask);if(g.test?.rumor)break;continue}
   if(t.type==='effects'){handleEffects(g,t,ask);continue}
   if(t.type==='cast'){
    if(!g.players[t.i].defeated)continueCast(g,t)
    continue
   }
   if(t.type==='paid'){paid(g,t);continue}
   if(t.type==='harm'){
    if(g.players[t.i].defeated||!(t.damage||t.horror))continue
    if(t.horror&&g.players[t.i].hero==='diana-stanley'&&!t.replaced){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Práticas Proibidas · '+t.source,
      options:Array.from({length:Math.min(2,t.horror)+1},(_,n)=>[String(n),n?'Colocar '+n+' perdição e evitar '+n+' horror':'Sofrer o horror'])})
     break
    }
    const items=kit.list(g,t.i)
    if(t.attack&&!t.aquinnah&&!t.direct&&items.some(r=>r.tts===89300&&r.san>r.horror)){
     t.aquinnah=true;g.steps.unshift({type:'aquinnah',i:t.i},t);continue
    }
    if(t.horror&&!t.direct&&!t.noShield&&!g.suspended){
     const seat=g.players.findIndex((p,j)=>!p.defeated&&!t.couragePassed?.includes(j)&&kit.list(g,j).some(r=>r.op==='courage'&&!r.spent))
     if(seat>=0){
      ask(g,t,{type:'courage',seat,personal:true,title:'Induzir Coragem',label:g.players[t.i].name+' · '+t.horror+' horror'})
      break
     }
    }
    const carson=g.players.findIndex((p,j)=>!p.defeated&&!t.direct&&!t.passed&&p.focus.length&&kit.list(g,j).some(r=>r.op==='prepared'&&!r.spent))
    if(carson>=0){
     ask(g,t,{type:'pick',effect:'prepared',seat:carson,personal:true,title:'Preparado para Qualquer Coisa · '+g.players[t.i].name+' · '+t.damage+' dano / '+t.horror+' horror',
      options:[...g.players[carson].focus.map(k=>[k,'Gastar '+k+' para evitar']),['','Passar']]})
     break
    }
    const guard=g.players.findIndex((p,j)=>!p.defeated&&t.damage&&!t.noShield&&!t.declined?.includes(j)&&kit.list(g,j).some(r=>r.op==='shield'&&!r.spent))
    if(!g.suspended&&!t.direct&&guard>=0){
     ask(g,t,{type:'shield',seat:guard,target:t.i,damage:t.damage,title:'Proteção de Pele · '+t.source})
     break
    }
    const possible=items.some(r=>r.hp>r.damage&&t.damage||r.san>r.horror&&t.horror||
      prevent(r)&&(r.name==='Amuleto da Mamãe'||t.attack&&r.name==='Patavinas'))
    if(!t.direct&&possible){
     ask(g,t,{type:'harm',seat:t.i,title:t.source,damage:t.damage,horror:t.horror,attack:!!t.attack,...(t.mustAlly?{mustAlly:true}:{})})
     break
    }
    allocate(g,t,{})
    continue
   }
   if(t.type==='heal'){
    const key=t.mind?'horror':'damage',who=people[g.players[t.i].hero].name
    const options=[['',who],...kit.list(g,t.i).filter(r=>r.type==='Aliado'&&r[key]).map(r=>[r.id,r.name+' · '+r[key]+(t.mind?' horror':' dano')])]
    ask(g,t,{type:'pick',title:'Recuperar '+t.amount+' de '+(t.mind?'sanidade':'vida'),options,seat:t.i,personal:true})
    break
   }
   if(t.type==='reckonFocus'){
    const p=g.players[t.i]
    if(p.defeated||!kit.has(g,t.i,'Olhar de Innsmouth'))continue
    if(!p.focus.length){g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:'Olhar de Innsmouth'});continue}
    ask(g,t,{type:'pick',title:'Acerto de Contas · Olhar de Innsmouth',seat:t.i,personal:true,
     options:[...new Set(p.focus)].map(s=>[s,'Gastar concentração · '+s]).concat([['','Sofrer 1 horror']])})
    break
   }
   if(t.type==='veilScar'){
    if(!t.answer){
     ask(g,t,{type:'pick',seat:g.leader,title:'Cicatriz no Véu · escolha o espaço em empate',options:t.spaces.map(s=>[s,s])})
     break
    }
    g.tokens.push({id:pieceID(),type:'Branco',scar:true,healed:false,spot:t.answer,angle:0})
    continue
   }
   if(t.type==='shots41Harm'){
    if(g.players[t.i].defeated||!t.count)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Mais uma Faísca (#41) · distribua '+t.count+' perda(s)',
      options:Array.from({length:t.count+1},(_,d)=>[String(d),d+' dano / '+(t.count-d)+' horror'])})
     break
    }
    const d=Number(t.answer)
    g.steps.unshift({type:'harm',i:t.i,damage:d,horror:t.count-d,source:'Mais uma Faísca (Carta 41)'})
    continue
   }
   if(t.type==='shotsGangOffer'){
    const gLabel=t.gang==='sheldon'?'Sheldon':"O'Bannion"
    const rLabel=t.killedGang==='sheldon'?'Sheldon':"O'Bannion"
    if(!t.accepted){
     if(t.answer==null){
      ask(g,t,{type:'pick',seat:g.leader,title:'Aliança com '+gLabel+'?',
       options:[['accept','Aceitar aliança com '+gLabel],['refuse','Recusar (embaralhar 1 '+rLabel+' + 1 Mito)']]})
      break
     }
     if(t.answer==='refuse'){
      g.log.push({i:t.i,text:refuseShotsAlliance(g,t.killedGang,{shuffle})})
      continue
     }
     t.accepted=true;delete t.answer
    }
    const living=g.players.flatMap((p,j)=>!p.defeated?[[String(j),p.name]]:[])
    if(!living.length)continue
    if(living.length>1&&t.answer==null){
     const spec=t.gang==='sheldon'?'Aleijador':'Limpador'
     ask(g,t,{type:'pick',seat:g.leader,title:'Quem recebe '+spec+'?',options:living})
     break
    }
    const seat=living.length===1?Number(living[0][0]):Number(t.answer)
    g.log.push({i:seat,text:acceptShotsAlliance(g,t.gang,seat,{put,cards,shuffle})})
    continue
   }
   if(t.type==='shots45Reckon'){
    const gLabel=t.gang==='obannion'?"O'Bannion":'Sheldon'
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 45 · Acerto de Contas ('+gLabel+')',
      options:[['doom','Colocar 1 perdição em '+t.spot],['spawn','Fazer aparecer 1 monstro '+gLabel]]})
     break
    }
    if(t.answer==='doom')doom(g,t.spot)
    else{
     const k=findOrDrawGangMonster(g,c=>t.gang==='obannion'?c.obannion:c.sheldon,t.gang,cards,shuffle)
     if(k)creatures.spawn(g,put(g,k,'Mapa',null,null))
     else g.log.push({i:g.leader,text:'Carta 45 · nenhum monstro '+gLabel+' disponível'})
    }
    continue
   }
   if(t.type==='shots49Harm'){
    const opts=t.victims.filter(j=>!g.players[j]?.defeated).map(j=>[String(j),g.players[j].name])
    if(!opts.length)continue
    if(opts.length>1&&t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Siobhan Riley (#49) · quem sofre 1 dano e 1 horror?',options:opts})
     break
    }
    const seat=opts.length===1?Number(opts[0][0]):Number(t.answer)
    g.steps.unshift({type:'harm',i:seat,damage:1,horror:1,source:'Siobhan Riley (Carta 49)'})
    continue
   }
   if(t.type==='shotsFocus'){
    const p=g.players[t.i]
    if(!p||p.defeated)continue
    const max=1+Number(kit.has(g,t.i,'Superar Todas as Adversidades'))+Number(kit.has(g,t.i,'Miles Crown'))
    const limit=kit.focusLimit(g,t.i)
    if(!limit)continue
    const skills=Object.keys(people[p.hero].skills).filter(k=>p.focus.filter(x=>x===k).length<max)
    if(!skills.length)continue
    if(t.answer==null){
     const opts=p.focus.length<limit
      ?skills.map(k=>[k,'Concentrar '+k])
      :skills.flatMap(k=>[...new Set(p.focus)].map(d=>[k+'|'+d,'Concentrar '+k+' (trocar '+d+')']))
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 44 · escolha uma concentração',options:[...opts,['','Passar']]})
     break
    }
    if(t.answer){
     const [skill,drop]=t.answer.split('|')
     if(drop)p.focus.splice(p.focus.indexOf(drop),1)
     p.focus.push(skill)
    }
    continue
   }
   if(t.type==='shots46Discard'){
    if(!t.left||g.players[t.i]?.defeated)continue
    const doomToks=g.tokens.filter(x=>x.type==='Perdição'&&x.spot===t.spot)
    const humans=creatures.monsters(g).filter(c=>c.spot===t.spot&&creatures.info(g,c).human)
    const opts=[
     ...doomToks.map(x=>['tok:'+x.id,'Perdição em '+t.spot]),
     ...humans.map(c=>['mon:'+c.id,'Monstro · '+creatures.displayName(c)]),
    ]
    if(!opts.length)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 46 · descartar ('+t.left+' restante(s))',options:[...opts,['done','Encerrar']]})
     break
    }
    if(t.answer==='done')continue
    if(t.answer.startsWith('tok:')){
     const tok=doomToks.find(x=>'tok:'+x.id===t.answer)
     if(tok)remove(g,tok)
    }else if(t.answer.startsWith('mon:')){
     const mon=humans.find(c=>'mon:'+c.id===t.answer)
     if(mon){
      g.table.splice(g.table.indexOf(mon),1)
      if(!cards[mon.key].reserve)g.piles.monstros.unshift(mon.key)
     }
    }
    if(t.left>1)g.steps.unshift({...t,left:t.left-1,answer:null})
    continue
   }
   if(t.type==='silenceDevice'){
    if(g.players[t.i]?.defeated||g.track.Pistas<2)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta '+t.num+' · testar '+t.skill+' para desativar (2 pistas)?',
      options:[['test','Testar '+t.skill],['skip','Passar']]})
     break
    }
    if(t.answer==='test'){
     if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
     g.test={i:t.i,name:'Carta '+t.num,spot:g.players[t.i].spot}
     roll(g,t.i,t.skill,0,'Carta '+t.num)
     break
    }
    continue
   }
   if(t.type==='tsathogguaAfterAttack'){
    if(g.players[t.i]?.defeated)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Tsathoggua (#60) · após o ataque',
      options:[['delay','Ficar atrasado'],['horror','Sofrer 1 horror extra']]})
     break
    }
    if(t.answer==='delay')g.players[t.i].stats.Atraso=1
    else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:'Tsathoggua (Carta 60)'})
    continue
   }
   // === Segredos da Ordem ===
   if(t.type==='bound122Reckon'){
    if(t.answer==null){
     const opts=[['burst','Resolver uma Explosão de portais']]
     if(g.track.Pistas>=1)opts.unshift(['flip','Descartar 1 pista e virar a carta 122'])
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 122 · 3 perdições acumuladas',options:opts})
     break
    }
    if(t.answer==='flip'){g.track.Pistas--;g.log.push({i:g.leader,text:resolveBound122Appeal(g,{put,cards,shuffle,creatures,event,draw})})}
    else if(event)g.log.push({i:g.leader,text:event(g,'burst')})
    continue
   }
   if(t.type==='bound129Reckon'){
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 129 · Portas Fechadas',
      options:[['doom','Colocar 1 perdição no espaço instável'],['spawn','Fazer aparecer 1 monstro da Loja']]})
     break
    }
    if(t.answer==='doom')doom(g,creatures.unstable(g)[0])
    else if(g.scenarioState?.loja?.length){shuffle(g.scenarioState.loja);creatures.spawn(g,put(g,g.scenarioState.loja.pop(),'Mapa',null,null))}
    continue
   }
   if(t.type==='bound130Reckon'){
    const doomToks=g.tokens.filter(x=>x.type==='Perdição')
    const mons=creatures.monsters(g).filter(c=>c.spot)
    const opts=[
     ...doomToks.map(x=>['tok:'+x.id,'Perdição em '+x.spot]),
     ...mons.map(c=>['mon:'+c.id,'Monstro · '+creatures.displayName(c)+' ('+c.spot+')']),
    ]
    if(!opts.length)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 130 · descartar 1 monstro ou 1 perdição',options:opts})
     break
    }
    if(t.answer.startsWith('tok:')){const x=doomToks.find(z=>'tok:'+z.id===t.answer);if(x)remove(g,x)}
    else{const c=mons.find(z=>'mon:'+z.id===t.answer);if(c){g.table.splice(g.table.indexOf(c),1);if(!cards[c.key].reserve)g.piles.monstros.unshift(c.key)}}
    continue
   }
   if(t.type==='bound130Steward'){
    const living=g.players.flatMap((p,j)=>!p.defeated?[[String(j),p.name]]:[])
    if(!living.length)continue
    if(living.length>1&&t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 130 · quem recebe Intendente da Ordem?',options:living})
     break
    }
    const seat=living.length===1?Number(living[0][0]):Number(t.answer)
    const idx=g.piles.especiais.findIndex(k=>cards[k].tts===90800)
    if(idx>=0){put(g,g.piles.especiais.splice(idx,1)[0],'Mão',seat).side='front'}
    continue
   }
   if(t.type==='bound123Post'){
    if(t.answer==null){
     const opts=[['spirit','Fazer aparecer 1 Espírito em '+t.spot]]
     if(g.track.Pistas>=1)opts.unshift(['clue','Gastar 1 pista do cenário'])
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 123 · após revelar selo',options:opts})
     break
    }
    if(t.answer==='clue')g.track.Pistas--
    else{
     const idx=g.piles.monstros.findLastIndex(k=>SPIRIT_TTS.has(cards[k].tts))
     if(idx>=0){const m=put(g,g.piles.monstros.splice(idx,1)[0],'Mapa',null,t.spot);creatures.engage(g,m)}
    }
    continue
   }
   if(t.type==='bound124Spirit'){
    const map=creatures.map(g),dist=creatures.routes(t.spot,()=>false,map.adjacent)
    const living=g.players.flatMap((p,j)=>!p.defeated?[{j,d:dist.get(p.spot)?.length??99}]:[]).sort((a,b)=>a.d-b.d)
    if(!living.length)continue
    const seat=living[0].j
    if(t.answer==null){
     ask(g,t,{type:'pick',seat,personal:true,title:'Ameaça da Morte (#124) · '+t.spot,
      options:[['horror','Sofrer 2 horrores para remover'],['doom','Colocar perdição nos espaços adjacentes']]})
     break
    }
    if(t.answer==='horror')g.steps.unshift({type:'harm',i:seat,damage:0,horror:2,source:'Ameaça da Morte (Carta 124)'})
    else for(const adj of map.adjacent[t.spot]||[])creatures.queue(g,{type:'doom',spot:adj})
    continue
   }
   if(t.type==='bound126Move'){
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Vínculo Desesperado (#126) · pistas a mover',
      options:Array.from({length:t.max+1},(_,n)=>[String(n),n?n+' pista(s) ('+n+' dano e '+n+' horror)':'Nenhuma'])})
     break
    }
    const n=Number(t.answer)
    if(n>0){
     g.track.Pistas-=n
     g.scenarioState??={}
     g.scenarioState.clues126=(g.scenarioState.clues126||0)+n
     g.steps.unshift({type:'harm',i:t.i,damage:n,horror:n,source:'Vínculo Desesperado (Carta 126)'})
     if(g.scenarioState.clues126>=5&&findCodex(g,cards,126)){
      findCodex(g,cards,126).side='back'
      g.status='Vitória';g.ending='Vínculo Desesperado · verso da carta 126'
      for(let j=0;j<g.players.length;j++)if(!g.players[j].defeated&&g.players[j].spot==='A Casa da Bruxa')defeat(g,j,false,true)
     }
    }
    continue
   }
   if(t.type==='dead136Reckon'){
    const allies=kit.list(g,t.i).filter(r=>r.type==='Aliado')
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 136 · dado '+t.rollVal+' ≤ '+allies.length+' aliado(s)',
      options:[...allies.map(r=>['ally:'+r.id,'Descartar '+r.name]),['doom','Colocar 1 perdição no espaço instável']]})
     break
    }
    if(t.answer==='doom')doom(g,creatures.unstable(g)[0])
    else{const r=allies.find(x=>'ally:'+x.id===t.answer);if(r)kit.discard(g,t.i,r)}
    continue
   }
   if(t.type==='dead142Toll'){
    if(g.players[t.i]?.defeated)continue
    if(t.answer==null){
     const opts=[['harm','Sofrer 1 dano e 1 horror']]
     if(g.track.Pistas>=1)opts.unshift(['clue','Gastar 1 pista do cenário'])
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'O Filactério (#142) destruído',options:opts})
     break
    }
    if(t.answer==='clue')g.track.Pistas--
    else g.steps.unshift({type:'harm',i:t.i,damage:1,horror:1,source:'O Filactério (Carta 142)'})
    continue
   }
   if(t.type==='dead143Seal'){
    if(!findCodex(g,cards,143)||g.track.Pistas<1)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Reforcem o Selo (#143) · gastar 1 pista?',
      options:[['spend','Gastar 1 pista (+1 marcador verde)'],['skip','Passar']]})
     break
    }
    if(t.answer==='spend'){
     g.track.Pistas--
     g.scenarioState??={}
     g.scenarioState.green143=(g.scenarioState.green143||0)+1
     if(g.scenarioState.green143>=3){
      g.scenarioState.green143=0
      g.scenarioMarkers=(g.scenarioMarkers||0)+1
      if(!findCodex(g,cards,144))addCodex(g,put,null,cards,144)
      else spawnBystander(g,creatures.unstable(g)[0],put)
      backCodex(g,cards,143)
     }
    }
    continue
   }
   if(t.type==='keySheetReckon'){
    if(g.players[t.i]?.defeated)continue
    const inst=creatures.unstable(g)[0],map=creatures.map(g)
    const path=creatures.routes(g.players[t.i].spot,()=>false,map.adjacent).get(inst)
    if(t.answer==null){
     const opts=[['horror','Sofrer 1 horror']]
     if(path?.length)opts.unshift(['move','Mover 1 espaço para '+path[0]])
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'A Chave e o Portal · Acerto de Contas',options:opts})
     break
    }
    if(t.answer==='move'&&path?.length)creatures.relocate(g,t.i,path[0])
    else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:'A Chave e o Portal'})
    continue
   }
   if(t.type==='keyWhisperCost'){
    if(g.players[t.i]?.defeated)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta '+t.num+' · voz d\'Aquele que Espreita',
      options:[['doom','Colocar 1 perdição na carta'],['horror','Sofrer 1 horror direto']]})
     break
    }
    if(t.answer==='doom'){
     const c=findCodex(g,cards,t.num)
     if(c)c.whisperDoom=(c.whisperDoom||0)+1
    }else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,direct:true,source:'Carta '+t.num})
    continue
   }
   if(t.type==='key160Lose'){
    const p=g.players[t.i]
    if(!p||p.defeated)continue
    const opts=[
     ...[...new Set(p.focus)].map(k=>['focus:'+k,'Descartar concentração · '+k]),
     ...(p.stats.Pistas?[['clue','Descartar 1 pista']]:[]),
     ...kit.list(g,t.i).filter(r=>r.type==='Item'&&r.tts!==993200).map(r=>['item:'+r.id,'Descartar item · '+r.name]),
    ]
    if(!opts.length)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Desgarrado (#160) · escolha uma perda',options:opts})
     break
    }
    if(t.answer==='clue')p.stats.Pistas--
    else if(t.answer.startsWith('focus:'))p.focus.splice(p.focus.indexOf(t.answer.slice(6)),1)
    else if(t.answer.startsWith('item:')){const r=kit.list(g,t.i).find(x=>'item:'+x.id===t.answer);if(r)kit.discard(g,t.i,r)}
    continue
   }
   if(t.type==='key150Test'||t.type==='key156Test'){
    if(g.players[t.i]?.defeated)continue
    const is156=t.type==='key156Test'
    if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
    g.test={i:t.i,name:is156?'Carta 156 · Teste':'Carta 150 · Teste',spot:g.players[t.i].spot}
    roll(g,t.i,'Determinação',is156?-1:0,g.test.name)
    break
   }
   if(t.type==='key150Penalty'||t.type==='key156Penalty'){
    const p=g.players[t.i]
    if(!p||p.defeated)continue
    const is156=t.type==='key156Penalty'
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:is156?'Carta 156 · falha':'Carta 150 · falha',
      options:is156?[['curse','Ficar Amaldiçoado'],['doom','Colocar 2 perdições no espaço']]:[['fatigued','Ficar Fatigado'],['doom','Colocar 1 perdição no espaço']]})
     break
    }
    if(t.answer==='curse')p.condition='Amaldiçoado'
    else if(t.answer==='fatigued')p.mood='Fatigado'
    else for(let n=0;n<(is156?2:1);n++)doom(g,p.spot)
    continue
   }
   if(t.type==='terrorClearDoom'){
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Terror (#61) · 6+ perdições — escolha qual espaço limpar',options:t.spaces.map(s=>[s,s])})
     break
    }
    for(const tok of g.tokens.filter(x=>x.type==='Perdição'&&x.spot===t.answer))g.tokens.splice(g.tokens.indexOf(tok),1)
    g.track.Perdição++
    spreadTerror(g,t.nb,creatures.map(g))
    continue
   }
   if(t.type==='spreadTerror'){
    spreadTerror(g,t.nb,creatures.map(g))
    continue
   }
   if(t.type==='terror61Discard'){
    if(!t.left||g.players[t.i]?.defeated)continue
    const toks=g.tokens.filter(x=>x.type==='Terror'&&x.spot===t.nb)
    const att=g.terrorAttached?.[t.nb]||[]
    const opts=[
     ...toks.map(x=>['tok:'+x.id,'Ficha de Terror em '+t.nb]),
     ...att.map((_,idx)=>['card:'+idx,'Carta de Terror anexada #'+(idx+1)]),
    ]
    if(!opts.length)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 61 · descartar terror ('+t.left+' restante(s))',options:[...opts,['done','Encerrar']]})
     break
    }
    if(t.answer==='done')continue
    if(t.answer.startsWith('tok:')){
     const tok=toks.find(x=>'tok:'+x.id===t.answer)
     if(tok)remove(g,tok)
    }else if(t.answer.startsWith('card:')){
     const idx=Number(t.answer.slice(5))
     if(att[idx]!=null)g.piles.terrores.push(att.splice(idx,1)[0])
    }
    if(t.left>1)g.steps.unshift({...t,left:t.left-1,answer:null})
    continue
   }
   if(t.type==='dagonSpawn'){
    if(g.piles.monstros.length)draw(g,'monstros',g.leader,'Mapa',true,{spot:t.spot})
    continue
   }
   if(t.type==='tyrants66Reckon'||t.type==='tyrants67Reckon'){
    const is66=t.type==='tyrants66Reckon'
    if(t.answer==null){
     const opts=[['penalty',is66?'Cada investigador sofre 1 dano e 1 horror':'Fazer aparecer Abissal']]
     if(g.track.Pistas>=1)opts.unshift(['clue','Gastar 1 pista da ficha'])
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta '+(is66?'66':'67')+' · Acerto de Contas',options:opts})
     break
    }
    if(t.answer==='clue')g.track.Pistas--
    else if(is66){for(let j=0;j<g.players.length;j++)if(!g.players[j].defeated)g.steps.unshift({type:'harm',i:j,damage:1,horror:1,source:'Mãe Hidra (#66)'})}
    else if(g.piles.monstros.length)draw(g,'monstros',g.leader,'Mapa',true)
    continue
   }
   if(t.type==='tyrants73Reckon'){
    if(t.answer==null){
     const opts=[['doom','Colocar 1 perdição na ficha']]
     if(g.track.Pistas>=1)opts.unshift(['clue','Gastar 1 pista da ficha'])
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta 73 · Acerto de Contas',options:opts})
     break
    }
    if(t.answer==='clue')g.track.Pistas--
    else g.track.Perdição++
    continue
   }
   if(t.type==='tyrants69Reckon'){
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Ídolo Desgastado (#69) · escolha',options:[['dmg','1 dano direto e +2 sanidade'],['hor','1 horror direto e +2 vida']]})
     break
    }
    const p=g.players[t.i],h=people[p.hero]
    if(t.answer==='dmg'){p.stats.Sanidade=Math.min(h.sanity,p.stats.Sanidade+2);g.steps.unshift({type:'harm',i:t.i,damage:1,horror:0,direct:true,source:'Ídolo Desgastado'})}
    else{p.stats.Vida=Math.min(h.health,p.stats.Vida+2);g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,direct:true,source:'Ídolo Desgastado'})}
    continue
   }
   if(t.type==='paleSheetReckon'){
    const p=g.players[t.i];if(!p||p.defeated)continue
    if(t.answer==null){
     const opts=[['horror','Sofrer 1 horror']]
     if(p.focus.length)opts.unshift(['focus','Descartar 1 concentração'])
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'A Lanterna Fria · Acerto de Contas',options:opts})
     break
    }
    if(t.answer==='focus')p.focus.pop()
    else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:'A Lanterna Fria'})
    continue
   }
   if(t.type==='paleCheckTest'){
    if(g.players[t.i]?.defeated)continue
    if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
    g.test={i:t.i,name:'Carta '+t.num+' · Acerto',spot:g.players[t.i].spot}
    roll(g,t.i,t.skill,t.mod||0,g.test.name)
    break
   }
   if(t.type==='pale86Move'){
    const boss=creatures.monsters(g).find(c=>c.id===t.id)
    if(boss&&g.track.Pistas<1){creatures.setState(boss);boss.spot=creatures.unstable(g)[0]}
    else if(g.track.Pistas>=1)g.track.Pistas--
    continue
   }
   if(t.type==='pale87Test'){
    const p=g.players[t.i];if(!p||p.defeated)continue
    const opts=Object.keys(people[p.hero].skills).filter(k=>!(g.scenarioState?.codex87Focus||[]).includes(k))
    if(!opts.length)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 87 (verso) · adicionar concentração',options:[...opts.map(k=>[k,k]),['','Passar']]})
     break
    }
    if(t.answer){
     g.scenarioState??={};g.scenarioState.codex87Focus??=[]
     if(!g.scenarioState.codex87Focus.includes(t.answer))g.scenarioState.codex87Focus.push(t.answer)
     if(g.scenarioState.codex87Focus.length>=3){
      addCodex(g,put,null,cards,88);g.track.Pistas+=2;backCodex(g,cards,87)
     }
    }
    continue
   }
   if(t.type==='pale88Reckon'){
    if(t.answer==null&&!t.pickSpot){
     ask(g,t,{type:'pick',seat:g.leader,title:'Ajuda de Nodens (#88)',options:[['use','Sofrer horror para limpar perdições de um espaço e devolver em branco'],['skip','Passar']]})
     break
    }
    if(t.answer==='skip')continue
    const doomSpots=[...new Set(g.tokens.filter(x=>x.type==='Perdição').map(x=>x.spot))]
    let spotToClear=null
    if(t.pickSpot){
     spotToClear=doomSpots.includes(t.answer)?t.answer:null
    }else if(doomSpots.length>1){
     t.pickSpot=true;delete t.answer
     ask(g,t,{type:'pick',seat:g.leader,title:'Ajuda de Nodens (#88) · escolha o espaço para remover toda a perdição',options:doomSpots.map(s=>[s,s])})
     break
    }else if(doomSpots.length===1){
     spotToClear=doomSpots[0]
    }
    const h=g.scenarioState?.codex88Horror||0
    g.scenarioState??={};g.scenarioState.codex88Horror=h+1
    if(spotToClear){
     for(const tok of g.tokens.filter(x=>x.type==='Perdição'&&x.spot===spotToClear))remove(g,tok)
    }
    const blanks=g.drawn.filter(x=>x===6)
    if(blanks.length){
     g.bag.push(...blanks);g.drawn=g.drawn.filter(x=>x!==6)
     shuffle(g.bag)
    }
    if(h)g.steps.unshift({type:'harm',i:g.leader,damage:0,horror:h,source:'Ajuda de Nodens (#88)'})
    continue
   }
   if(t.type==='pale90Test'){
    const p=g.players[t.i];if(!p)continue
    if(g.steps.length)(g.afterEffects??=[]).push(g.steps.splice(0))
    g.test={i:t.i,name:'Carta 90 · Luz Moribunda',spot:p.spot,cardId:t.cardId}
    roll(g,t.i,'Determinação',t.clues||0,g.test.name)
    break
   }
   if(t.type==='allyTargetHarm'){
    if(g.players[t.i]?.defeated||!(t.damage||t.horror))continue
    const seats=t.scope==='space'
     ?Array.from({length:g.players.length},(_,k)=>(t.i+k)%g.players.length).filter(j=>!g.players[j].defeated&&g.players[j].spot===t.spot)
     :[t.i]
    const candidates=[]
    for(const seat of seats){
     for(const r of kit.list(g,seat)){
      if(r.type==='Aliado'&&((t.damage>0&&r.hp>0)||(t.horror>0&&r.san>0))){
       candidates.push({seat,r,key:seat+':'+r.id})
      }
     }
    }
    if(!candidates.length)continue
    const amuletOf=seat=>kit.list(g,seat).find(x=>!x.spent&&x.name==='Amuleto da Mamãe')
    const opts=[]
    for(const {seat,r,key} of candidates){
     const nd=(r.damage||0)+(r.hp>0?t.damage:0),nh=(r.horror||0)+(r.san>0?t.horror:0)
     const dead=r.name!=='Até o Fim dos Tempos'&&(r.hp&&nd>=r.hp||r.san&&nh>=r.san)
     const ownerTag=t.scope==='space'&&seat!==t.i?g.players[seat].name+' · ':''
     opts.push([key,ownerTag+r.name+(dead?' (derrotado)':'')])
     if(seat===t.i&&amuletOf(seat)){
      if(t.damage>0&&r.hp>0)opts.push(['amuletD:'+key,'Amuleto da Mamãe · evitar 1 dano em '+r.name])
      if(t.horror>0&&r.san>0)opts.push(['amuletH:'+key,'Amuleto da Mamãe · evitar 1 horror em '+r.name])
     }
    }
    let choice=t.answer
    if(choice==null){
     if(opts.length>1){
      ask(g,t,{type:'pick',seat:t.i,personal:true,title:t.source+' · escolha o aliado ('+t.damage+' dano / '+t.horror+' horror)',options:opts})
      break
     }
     choice=opts[0][0]
    }
    let saveKind=null,targetKey=choice
    if(choice.startsWith('amuletD:')){saveKind='d';targetKey=choice.slice(8)}
    else if(choice.startsWith('amuletH:')){saveKind='h';targetKey=choice.slice(8)}
    const chosen=candidates.find(x=>x.key===targetKey)
    check(chosen,'Aliado indisponível.')
    if(saveKind){
     const am=amuletOf(chosen.seat)
     if(am){const ast=kit.state(g,chosen.seat,am);ast.roundUsed=g.round;ast.usedPhase=stamp(g,'phase')}
    }
    const d=chosen.r.hp>0?Math.max(0,t.damage-(saveKind==='d'?1:0)):0
    const h=chosen.r.san>0?Math.max(0,t.horror-(saveKind==='h'?1:0)):0
    const st=kit.state(g,chosen.seat,chosen.r)
    st.damage=(chosen.r.damage||0)+d;st.horror=(chosen.r.horror||0)+h
    if(h&&chosen.r.tts===91700){
     const token=g.tokens.find(x=>x.type==='Perdição'&&x.spot===g.players[chosen.seat].spot)
     if(token)remove(g,token)
    }
    if(chosen.r.name!=='Até o Fim dos Tempos'&&(chosen.r.hp&&st.damage>=chosen.r.hp||chosen.r.san&&st.horror>=chosen.r.san)){
     kit.discard(g,chosen.seat,chosen.r)
     onVictimDefeated(g,cards)
    }
    if(h&&chosen.r.tts===42200)creatures.queue(g,{type:'effects',i:chosen.seat,batch:[{title:chosen.r.name,result:'over',optional:true,frequency:'always'}]})
    continue
   }
   if(t.type==='allyHarm'){
    if(g.players[t.i]?.defeated||!(t.damage||t.horror))continue
    const allies=kit.list(g,t.i).filter(r=>r.type==='Aliado')
    if(!allies.length)continue
    const amulet=kit.list(g,t.i).find(r=>!r.spent&&r.name==='Amuleto da Mamãe')
    if(t.answer==null){
     const summary=allies.map(r=>{
      const nd=(r.damage||0)+t.damage,nh=(r.horror||0)+t.horror
      const dead=r.name!=='Até o Fim dos Tempos'&&(r.hp&&nd>=r.hp||r.san&&nh>=r.san)
      return r.name+(dead?' (derrotado)':'')
     }).join(', ')
     const opts=[['apply','Aplicar a todos os '+allies.length+' aliado(s): '+summary]]
     if(amulet){
      for(const r of allies){
       if(t.damage>0)opts.push(['amuletD:'+r.id,'Amuleto da Mamãe · evitar 1 dano em '+r.name])
       if(t.horror>0)opts.push(['amuletH:'+r.id,'Amuleto da Mamãe · evitar 1 horror em '+r.name])
      }
     }
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:t.source+' · perdas nos aliados ('+t.damage+' dano / '+t.horror+' horror cada)',options:opts})
     break
    }
    let saveId=null,saveKind=null
    if(t.answer.startsWith('amuletD:')){saveId=t.answer.slice(8);saveKind='d'}
    else if(t.answer.startsWith('amuletH:')){saveId=t.answer.slice(8);saveKind='h'}
    if(saveId&&amulet)kit.state(g,t.i,amulet).roundUsed=g.round
    for(const r of allies){
     const d=Math.max(0,t.damage-(saveId===r.id&&saveKind==='d'?1:0))
     const h=Math.max(0,t.horror-(saveId===r.id&&saveKind==='h'?1:0))
     const st=kit.state(g,t.i,r)
     st.damage=(r.damage||0)+d;st.horror=(r.horror||0)+h
     if(r.name!=='Até o Fim dos Tempos'&&(r.hp&&st.damage>=r.hp||r.san&&st.horror>=r.san)){
      kit.discard(g,t.i,r)
      onVictimDefeated(g,cards)
     }
    }
    continue
   }
   if(t.type==='bound123Discard'){
    const p=g.players[t.i]
    if(!p||p.defeated)continue
    if(t.color==='Vermelho'){
     const picked=t.picked||[]
     const talents=kit.list(g,t.i).filter(r=>r.type==='Talento'&&r.tts!==993200)
     const spells=kit.list(g,t.i).filter(r=>r.type==='Feitiço'&&r.tts!==993200&&!picked.includes(r.id))
     if(t.answer==null){
      const opts=picked.length===0
       ?[...talents.map(r=>['tal:'+r.id,'Talento · '+r.name]),...(spells.length>=2?spells.map(r=>['spl:'+r.id,'Feitiço (1/2) · '+r.name]):[])]
       :spells.map(r=>['spl:'+r.id,'Feitiço (2/2) · '+r.name])
      if(!opts.length)continue
      ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 123 (Vermelho) · escolha '+(picked.length?'o 2º feitiço':'1 talento ou 2 feitiços'),options:opts})
      break
     }
     if(t.answer.startsWith('tal:')){
      const r=talents.find(x=>'tal:'+x.id===t.answer)
      if(r)kit.discard(g,t.i,r)
     }else if(t.answer.startsWith('spl:')){
      const r=spells.find(x=>'spl:'+x.id===t.answer)
      if(r){
       const nextPicked=[...picked,r.id]
       if(nextPicked.length<2){g.steps.unshift({...t,picked:nextPicked,answer:null});continue}
       for(const id of nextPicked){
        const sp=kit.list(g,t.i).find(x=>x.id===id)
        if(sp)kit.discard(g,t.i,sp)
       }
      }
     }
    }else if(t.color==='Verde'){
     const picked=t.picked||[]
     const items=kit.list(g,t.i).filter(r=>r.type==='Item'&&r.tts!==993200&&(r.price||0)>=0&&!picked.includes(r.id))
     if(t.answer==null){
      if(!items.length)continue
      ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Carta 123 (Verde) · descartar itens ($'+(t.paid||0)+'/$5)',options:items.map(r=>['itm:'+r.id,r.name+' ($'+(r.price||0)+')'])})
      break
     }
     const r=items.find(x=>'itm:'+x.id===t.answer)
     if(r){
      const nextPicked=[...picked,r.id],nextPaid=(t.paid||0)+(r.price||0)
      if(nextPaid<5){g.steps.unshift({...t,picked:nextPicked,paid:nextPaid,answer:null});continue}
      for(const id of nextPicked){
       const it=kit.list(g,t.i).find(x=>x.id===id)
       if(it)kit.discard(g,t.i,it)
      }
     }
    }
    const tok=g.tokens.find(x=>x.id===t.tokId)
    if(tok)g.tokens=g.tokens.filter(x=>x!==tok)
    g.scenarioMarkers=(g.scenarioMarkers||0)+1
    if(g.scenarioMarkers>=3){
     const winCard=findCodex(g,cards,128)||findCodex(g,cards,129)
     if(winCard){winCard.side='back';g.status='Vitória';g.ending='Dívida Quita · verso da carta '+cards[winCard.key].name}
    }
    continue
   }
   if(t.type==='rlyeh114Ward'){
    const p=g.players[t.i]
    if(!p||p.defeated)continue
    if(t.answer==null){
     const opts=[...[...new Set(p.focus)].map(k=>['focus:'+k,'Descartar concentração · '+k]),['horror','Sofrer 1 horror']]
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Visões Devastadoras (#114) · removeu 2+ perdições',options:opts})
     break
    }
    if(t.answer.startsWith('focus:'))p.focus.splice(p.focus.indexOf(t.answer.slice(6)),1)
    else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:'Visões Devastadoras (Carta 114)'})
    continue
   }
   if(t.type==='rlyehRollFinal'){
    const p=g.players[t.i]
    if(!p||p.defeated){
     g.status='Derrota';g.ending='O Despertar de Cthulhu · verso da carta '+t.doomCard
     continue
    }
    const skill=t.doomCard===113?'Conhecimento':t.doomCard===115?'Força':'Determinação'
    g.test={i:t.i,name:'Carta '+t.doomCard,spot:p.spot}
    roll(g,t.i,skill,0,'Carta '+t.doomCard)
    break
   }
   if(t.type==='rlyehFinalStand'){
    const num=t.doomCard
    const skill=num===113?'Conhecimento':num===115?'Força':'Determinação'
    const costLabel=num===113?'2 horrores diretos':num===114?'1 concentração':num===115?'2 danos diretos':'1 dano direto e 1 horror direto'
    const needed=g.scenarioState?.rlyehBranchDoom||0
    const eligible=g.players.flatMap((p,j)=>{
     if(p.defeated)return []
     if(num===114){
      if(!p.focus.length)return []
      return [...new Set(p.focus)].map(fk=>[j+':'+fk,p.name+' · gastar '+fk+' e testar '+skill])
     }
     return [[String(j),p.name+' · sofrer '+costLabel+' e testar '+skill]]
    })
    if(!eligible.length||t.answer==='surrender'){
     g.status='Derrota';g.ending='O Despertar de Cthulhu · verso da carta '+num
     continue
    }
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:g.leader,title:'Carta '+num+' · 10 perdições! Deter o despertar (> '+needed+' sucesso(s))',
      options:[...eligible,['surrender','Não tentar · aceitar a derrota (Cthulhu desperta)']]})
     break
    }
    const [seatStr,fk]=t.answer.split(':'),seat=Number(seatStr),p=g.players[seat]
    if(!p||p.defeated){g.status='Derrota';g.ending='O Despertar de Cthulhu · verso da carta '+num;continue}
    if(num===114){
     const idx=p.focus.indexOf(fk)
     p.focus.splice(idx>=0?idx:p.focus.length-1,1)
     g.steps.unshift({type:'rlyehRollFinal',i:seat,doomCard:num})
    }else{
     const damage=num===115?2:num===116?1:0
     const horror=num===113?2:num===116?1:0
     g.steps.unshift({type:'harm',i:seat,damage,horror,direct:true,source:'Carta '+num},{type:'rlyehRollFinal',i:seat,doomCard:num})
    }
    continue
   }
   if(t.type==='rlyehSheetReckon'){
    const p=g.players[t.i];if(!p||p.defeated)continue
    if(t.answer==null){
     ask(g,t,{type:'pick',seat:t.i,personal:true,title:"Sonhos de R'lyeh · Acerto de Contas",options:[['doom','Colocar 1 perdição em '+p.spot],['horror','Sofrer 1 horror']]})
     break
    }
    if(t.answer==='doom')doom(g,p.spot)
    else g.steps.unshift({type:'harm',i:t.i,damage:0,horror:1,source:"Sonhos de R'lyeh"})
    continue
   }
   if(t.type==='finishTurn'){
    const p=g.players[t.i]
    if(g.phase===0&&g.turn===t.i&&p&&!p.defeated&&p.mood==='Motivado'&&p.used.length>=kit.limit(g,t.i)){
     if(t.answer==null){
      const delayed=p.stats.Atraso>0
      ask(g,t,{type:'pick',seat:t.i,personal:true,title:'Motivado · fim do turno',options:[
       ['yes',delayed?'Virar para Fatigado, levantar e pular a ação extra':'Virar para Fatigado e realizar uma ação extra'],
       ['skip','Encerrar turno']
      ]})
      break
     }
     if(t.answer==='yes'){
      condition(p,'Fatigado')
      if(p.stats.Atraso){p.stats.Atraso=0;p.wasDelayed=false;g.log.push({i:t.i,text:'Motivado · levantou e pulou a ação extra'})}
      else{p.limit=(p.limit??2)+1;g.log.push({i:t.i,text:'Motivado · ação extra'})}
      continue
     }
    }
    if(g.phase===0&&g.turn===t.i&&completeTurn){
     const note=completeTurn(g)
     if(note)g.log.push({i:t.i,text:note})
    }
    continue
   }
   if(t.type==='pickMove'){
    if(g.players[t.i].defeated)continue
    ask(g,t,{type:'pick',title:t.title,seat:t.i,destinations:t.spaces,options:t.spaces.map(s=>[s,s]),personal:true})
    break
   }
   try{
    creatures.step(g,t,(title,values)=>{
     if(values.length===0)return
     const options=values.map(x=>Array.isArray(x)?x:[x,x])
     if(options.length===1&&(!t.board||t.type==='activate'&&Array.isArray(values[0])))return options[0][0]
     if(t.answer!==undefined){
      check(options.some(([v])=>v===t.answer),'Opção inválida.')
      return t.answer
     }
     const monsterStep=t.board&&['order','attack'].includes(t.type)?t.type:null
     ask(g,t,{type:'pick',title,options,seat:g.leader,...(monsterStep?{monsterStep}:{})})
     throw waiting
    })
   }catch(e){if(e!==waiting)throw e}
  }
 }
 function answer(g,i,m){
  const q=g.question,t=g.steps?.[0]
  check(q&&t&&q.nonce===m.nonce,'Decisão já encerrada.')
  if(!(i===q.seat||i===0&&q.type==='pick'&&!q.personal)){
   const e=Error('Aguarde a decisão do jogador.');e.reasonCode='not_decider';throw e
  }
  g.question=null
  if(q.type==='pick'){
   const option=q.options.find(([v])=>v===m.value)||(g.house&&t.type==='pickMove'?[m.value,m.value]:null)
   check(option,'Selecione uma opção disponível.')
   if(t.type==='doomOrder'){
    g.steps.shift()
    finishEvent(g,t.key,t.kind,t.orders[option[0]].order)
    if(g.mythDetail?.endsWith(' · aguardando ordem da mesa')){
     g.mythDetail=g.mythDetail.replace('aguardando ordem da mesa',option[1])
    }
    return q.title+' · '+option[1]
   }
   if(['response','monsterEvent','finishTurn','dropFocus','veilScar','shots41Harm','shotsGangOffer','shots45Reckon','shots49Harm','shotsFocus','shots46Discard','allyHarm','allyTargetHarm','silenceDevice','tsathogguaAfterAttack','bound122Reckon','bound129Reckon','bound130Reckon','bound130Steward','bound123Post','bound123Discard','bound124Spirit','bound126Move','dead136Reckon','dead142Toll','dead143Seal','keySheetReckon','keyWhisperCost','key160Lose','key150Penalty','key156Penalty','terrorClearDoom','terror61Discard','tyrants66Reckon','tyrants67Reckon','tyrants73Reckon','tyrants69Reckon','paleSheetReckon','pale87Test','pale88Reckon','rlyehSheetReckon','rlyeh114Ward','rlyehFinalStand'].includes(t.type)){t.answer=m.value;return t.type==='veilScar'?'Cicatriz · '+m.value:'Reação · decisão privada'}
   if(t.type==='scry'){t.answer=m.value;return 'Clarividência · escolha privada'}
   if([...social,'prudence','aquinnah','counterpunch','statusChoice','molly','mist','effects','rumor','payRumor','pact','reckonOrder','debt'].includes(t.type))t.answer=m.value
   else if(t.type==='harm'&&q.effect==='prepared'){
    t.passed=true
    if(m.value){
     const p=g.players[i],r=kit.list(g,i).find(r=>r.op==='prepared')
     p.focus.splice(p.focus.indexOf(m.value),1);kit.state(g,i,r).roundUsed=g.round;t.damage=t.horror=0
    }
   }else if(t.type==='harm'){
    t.replaced=true;t.horror-=Number(m.value)
    for(let n=0;n<Number(m.value);n++)doom(g,g.players[i].spot)
   }else if(t.type==='heal'){
    g.steps.shift()
    heal(g,i,{op:t.mind?'mind':'life'},{ally:option[0]},t.amount)
    return 'Recuperação aplicada'
   }else if(t.type==='reckonFocus'){
    g.steps.shift()
    const focus=g.players[i].focus
    if(option[0])focus.splice(focus.indexOf(option[0]),1)
    else g.steps.unshift({type:'harm',i,damage:0,horror:1,source:'Olhar de Innsmouth'})
   }else if(q.personal){
    g.steps.shift()
    if(option[0]!==g.players[i].spot){
     if(t.disengage)for(const c of creatures.engaged(g,i))creatures.setState(c)
     creatures.relocate(g,i,option[0])
     if(t.onMove?.length&&g.story?.i===i)g.story.steps.unshift(...t.onMove)
    }
   }
   else t.answer=m.value
   if(t.type==='molly')return 'Molly Maxwell · '+(t.revealed?'recebeu um feitiço':m.value?'revelou dois feitiços':'passou')
   return q.title+' · '+option[1]
  }
  if(q.type==='lure'||q.type==='courage'){
   ;(t[q.type+'Passed']??=[]).push(i)
   if(m.accept)cast(g,i,{...m,id:kit.list(g,i).find(r=>r.op===q.type&&!r.spent)?.id,target:t.id},q.type)
   return q.title+(m.accept?' · conjurar':' · passar')
  }
  if(q.type==='shield'){
   t.declined=[...(t.declined||[]),i]
   if(m.accept)cast(g,i,{...m,id:kit.list(g,i).find(r=>r.op==='shield'&&!r.spent)?.id},'shield')
   return m.accept?'Teste de proteção':'Proteção dispensada'
  }
  if(q.type==='holdDarkness'){
   t.checked=true
   if(m.accept)cast(g,i,{...m,id:kit.list(g,i).find(r=>r.op==='holdDarkness'&&!r.spent)?.id},'holdDarkness')
   return q.title+' · '+(m.accept?'conjurar contra ':'passou em ')+q.target
  }
  g.steps.shift()
  allocate(g,t,m)
  return 'Alocação concluída · '+t.source
 }
 return {advance,answer,harm}
}
