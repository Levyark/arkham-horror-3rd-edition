import {debts} from './reckoning.js'
import {emit,mark,ready} from './effects.js'
import {randomUUID,randomInt} from './random.js'

// A fila é privada. A vista pública só informa quem deve decidir e as escolhas
// do passo atual. As alocações e os IDs de recursos são exclusivos do dono.
export function decisions({remove,responses,locs,labels,status,reckoner,draw,cards,useCard,resolveMyth,mythos,finishEvent,partner,rumor,handleEffects,doom,creatures,kit,check,defeat,trigger,cast,continueCast,damageMonster,people,heal,roll}){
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
  if(answer.cancelAttack){
   const pat=items.find(r=>r.name==='Patavinas')
   check(t.attack&&pat,'Esta carta não pode evitar o ataque.')
   kit.discard(g,i,pat)
   for(const c of creatures.engaged(g,i))creatures.setState(c,null,true)
   creatures.report(g,p.name+' evitou os ataques')
   return
  }
  if(answer.avoid){
   const amulet=items.find(r=>r.name==='Amuleto da Mamãe'&&!r.spent)
   check(amulet&&!t.direct,'Prevenção indisponível.')
   if(answer.avoid==='damage'&&damage)damage--
   else if(answer.avoid==='horror'&&horror)horror--
   else check(false,'Não há perda desse tipo.')
   kit.state(g,i,amulet).roundUsed=g.round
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
   damage-=d;horror-=h
   state.damage=r.damage+actualD;state.horror=r.horror+actualH
   if(actualH&&r.name==='Gato Preto'&&t.spell)blackCat++
   if(actualD&&r.name==='Cão de Rua')dogHit=true
   applied.push({r,state,actualH,actualD})
  }
  const attacker=t.attack&&creatures.monsters(g).find(x=>x.id===t.id)
  if(attacker&&creatures.info(g,attacker).rewards?.includes('alocar_dano_itens')){
   const left=items.filter(r=>r.type==='Item').some(r=>r.hp>(kit.state(g,i,r)?.damage||0))
   check(!left||!damage&&!applied.some(x=>x.actualD&&x.r.type!=='Item'),'Fungo Ávido · atribua o dano a itens enquanto houver capacidade.')
  }
  p.stats.Vida=Math.max(0,p.stats.Vida-damage)
  p.stats.Sanidade=Math.max(0,p.stats.Sanidade-horror)
  for(const {r,state,actualH} of applied){
   if(actualH&&r.tts===91700){
    const token=g.tokens.find(x=>x.type==='Perdição'&&x.spot===p.spot)
    if(token)remove(g,token)
   }
   if(r.name!=='Até o Fim dos Tempos'&&(r.hp&&state.damage>=r.hp||r.san&&state.horror>=r.san))kit.discard(g,i,r)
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
  g.question={nonce:randomUUID(),...d}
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
   g.steps.unshift({type:'harm',i,source:'A Voz do Mensageiro',damage:0,horror:1},t)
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
    if(c?.engaged!=null)creatures.events.enter(g,c.engaged,c,!g.test)
    continue
   }
   if(t.type==='afterEngageAttack'||t.type==='defeatOnReveal'){
    const enemy=creatures.engaged(g,t.i).find(c=>c.id===t.id)
    if(!enemy||g.players[t.i].defeated)continue
    if(t.type==='defeatOnReveal'){creatures.events.defeat(g,t.i,enemy);continue}
    g.test={i:t.i,name:'Atacar',spot:enemy.spot,id:t.id}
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
     roll(g,i,'Força',creatures.info(g,c).attack,'Atacar')
     break
    }
    if(!t.answer){
     ask(g,t,{seat:i,type:'pick',personal:true,title:'Cruzado · contra-atacar '+cards[c.key].name+'?',options:[['hit','Sofrer 1 dano e 1 horror direto e atacar'],['skip','Passar']]})
     break
    }
    mark(g,i,'Cruzado')
    g.steps.unshift({type:'harm',i,source:'Cruzado',damage:1,horror:0},{type:'harm',i,source:'Cruzado',direct:true,damage:0,horror:1},{type:'counterTest',i,id})
    continue
   }
   if(t.type==='prudence'||t.type==='aquinnah'){
    const {i}=t,p=g.players[i],a=t.type==='aquinnah'
    const targets=creatures.monsters(g).filter(c=>c.spot===p.spot||!a&&creatures.adjacent[p.spot]?.includes(c.spot))
    if(p.defeated||!targets.length||t.answer==='skip')continue
    if(!t.answer){
     ask(g,t,{seat:i,type:'pick',personal:true,title:a?'Aquinnah · alocar 1 horror à aliada e evitar o ataque':'Prudence Douglas · causar 1 dano',options:[...targets.map(c=>[c.id,creatures.displayName(c)+' · '+c.spot]),['skip','Passar']]})
     break
    }
    if(a){
     const r=kit.list(g,i).find(r=>r.tts===89300)
     kit.state(g,i,r).horror=r.horror+1
     if(r.horror+1>=r.san)kit.discard(g,i,r)
     g.steps.shift()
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
    const decks=Object.keys(locs).filter(d=>g.piles[d].length&&!t.seen.includes(d))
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
   if(t.type==='extraMyth'){g.log.push({i:t.i,text:mythos(g,t.i,true)});continue}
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
    if(!t.revealed){
     const cost=kit.list(g,i).filter(r=>['Item','Feitiço'].includes(r.type))
     if(!cost.length||g.piles.feiticos.length<2||t.answer==='')continue
     if(t.answer===undefined){
      ask(g,t,{...choice,title:'Molly Maxwell · revelar dois feitiços?',options:[...cost.map(r=>[r.id,'Descartar '+r.name]),['','Passar']]})
      break
     }
     kit.discard(g,i,cost.find(r=>r.id===t.answer))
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
     ask(g,t,{type:'harm',seat:t.i,title:t.source,damage:t.damage,horror:t.horror,attack:!!t.attack})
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
   if(t.type==='pickMove'){
    if(g.players[t.i].defeated)continue
    ask(g,t,{type:'pick',title:t.title,seat:t.i,destinations:t.spaces,options:t.spaces.map(s=>[s,s]),personal:true})
    break
   }
   try{
    creatures.step(g,t,(title,values)=>{
     if(values.length===0)return
     const options=values.map(x=>Array.isArray(x)?x:[x,x])
     if(options.length===1)return options[0][0]
     if(t.answer!==undefined){
      check(options.some(([v])=>v===t.answer),'Opção inválida.')
      return t.answer
     }
     ask(g,t,{type:'pick',title,options,seat:g.leader})
     throw waiting
    })
   }catch(e){if(e!==waiting)throw e}
  }
 }
 function answer(g,i,m){
  const q=g.question,t=g.steps?.[0]
  check(q&&t&&q.nonce===m.nonce,'Decisão já encerrada.')
  check(i===q.seat||i===0&&q.type==='pick'&&!q.personal,'Aguarde a decisão do jogador.')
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
   if(['response','monsterEvent','dropFocus'].includes(t.type)){t.answer=m.value;return 'Reação · decisão privada'}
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
    if(option[0]!==g.players[i].spot)creatures.relocate(g,i,option[0])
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
