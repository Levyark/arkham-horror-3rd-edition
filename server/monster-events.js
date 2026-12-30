import {world} from './library.js'
import {monsterOps} from './brain-web.js'
import {condition} from './effects.js'

// As instruções são recompostas a partir da carta no servidor. Só o ID da
// instância, evento e escolhas vão para a fila, inclusive ao salvar e retomar.
export function monsterEvents({cards,people,creatures,kit,powers,draw,put,doom,remove,check,locs}){
 const all=creatures.monsters
 function tasks(i,c,event,attack=false){
  const card=cards[c.key]
  if(!card.reserve&&!card.scenarioMonster)return []
  return world.monstros[card.tts]?.habilidades.filter(h=>h.gatilho===event&&(!h.apenas_ataque||attack))
   .map(h=>({type:'monsterEvent',key:c.key,id:c.id,i,event,kind:h.tipo,spot:c.spot}))||[]
 }
 function enqueue(g,i,c,event,attack){
  const batch=tasks(i,c,event,attack)
  if(event==='apos_ataque_monstro')(g.steps??=[]).unshift(...batch)
  else creatures.queue(g,...batch)
 }
 function enter(g,i,c,immediate=false){
  if(c.publicConcealed||!cards[c.key]?.reserve&&!cards[c.key]?.scenarioMonster||c.entered===i)return false
  const queue=tasks(i,c,'ao_engajar')
  if(cards[c.key].hidden&&c.damage>=creatures.info(g,c).hp)queue.unshift({type:'defeatOnReveal',id:c.id,i})
  if(!queue.length)return false
  c.entered=i
  if(immediate)(g.steps??=[]).unshift(...queue)
  else (g.afterEffects??=[]).push(queue)
  return true
 }
 function collect(before,g){
  const pending=[]
  for(const c of all(g)){
   if(c.publicConcealed||!cards[c.key]?.reserve&&!cards[c.key]?.scenarioMonster)continue
   const prior=before.table.find(x=>x.id===c.id)
   if(prior?.engaged!=null&&c.engaged!==prior.engaged&&c.interceptedFrom!==prior.engaged)pending.push(...tasks(prior.engaged,c,'ao_desengajar'))
   if(c.engaged!=null&&c.engaged!==prior?.engaged&&!g.steps?.some(x=>x.type==='onEngage'&&x.id===c.id))enter(g,c.engaged,c)
   if(c.exhausted&&!prior?.exhausted)pending.push(...tasks(prior?.engaged??g.turn,c,'ao_exaurir'))
  }
  if(pending.length)(g.afterEffects??=[]).push(pending)
 }
 function transfer(g,i,c){
  c.zone='Mão';c.owner=i;c.spot=null;c.engaged=null;c.exhausted=false;c.side='front';c.damage=0;c.converted=true
  powers.received(g,c)
 }
 function run(g,t,ask){
  const {i,kind,event,key}=t,p=g.players[i],card=cards[key],c=all(g).find(x=>x.id===t.id)
  if(!p||p.defeated||!card.reserve&&!card.scenarioMonster)return
  if(event==='ao_engajar'&&c?.engaged!==i)return
  if(event==='apos_ataque_investigador'&&c?.engaged!==i)return
  const spec=world.monstros[card.tts]
  const h=monsterOps(card.tts,event,c?.damage||0)?.find(x=>x.origem_tipo===kind)||spec.habilidades.find(x=>x.tipo===kind)
  if(!h)return
  const n=h.quantidade||1,spot=c?.spot||t.spot,title=card.name
  const options=[],option=(value,label,apply)=>options.push([String(value),label,apply])
  let collective=false
  const harm=(damage,horror)=>g.steps.unshift({type:'harm',i,damage,horror,source:title})
  const payFocus=(k,fn)=>{p.focus.splice(p.focus.indexOf(k),1);fn?.()}
  const defeat=()=>{if(c)powers.defeatMonster(g,i,c)}
  const spaces=(places,fn)=>{
   if(places.length===1)fn(places[0])
   else if(places.length>1){
    collective=true
    for(const dest of places)option(dest,dest,()=>fn(dest))
   }
  }
  const moveDoom=x=>{for(let j=0;j<n;j++)doom(g,x)}
  const unstable=creatures.unstable(g)
  const leave=()=>{if(c)creatures.setState(c)}
  const relocate=(dest,drag=false)=>{
   const leftBehind=[]
   for(const m of creatures.engaged(g,i))if(!creatures.info(g,m).locked&&(!drag||m!==c)){
    creatures.setState(m)
    if(m.spot!==dest)leftBehind.push(m)
   }
   creatures.relocate(g,i,dest)
   for(const m of leftBehind)creatures.queue(g,{type:'engage',id:m.id})
  }
  switch(kind){
  case 'converter_em_aliado':case 'converter_em_condicao':if(c)transfer(g,i,c);break
  case 'recompensa_carta':{
   if(h.tipo_carta==='aliado'||h.tipo_carta==='feitiço'){
    const d=h.tipo_carta==='aliado'?'aliados':'feiticos'
    if(g.piles[d].length)draw(g,d,i,'Mão')
   }else{
    const d=h.card_id?'especiais':'itens',pile=g.piles[d]
    const j=pile.findIndex(k=>h.card_id?cards[k].tts===h.card_id:kit.definition(k).curiosity)
    if(j>=0)powers.received(g,put(g,pile.splice(j,1)[0],'Mão',i))
   }
   break
  }
  case 'sofrer_dano':harm(n,0);break
  case 'sofrer_horror':harm(0,n);break
  case 'receber_condicao':condition(p,h.condicao||'Amaldiçoado');break
  case 'ficar_atrasado':p.stats.Atraso=1;break
  case 'auto_dano':if(c&&++c.damage>=creatures.info(g,c).hp)defeat();break
  case 'derrotar_monstro':defeat();break
  case 'mover_perdicao_para_cenario':{
   const token=g.tokens.find(x=>x.type==='Perdição'&&x.spot===spot)
   if(token){remove(g,token);g.track.Perdição++}
   break
  }
  case 'colocar_perdicao':if(h.espaco==='espaco_instavel')spaces(unstable,moveDoom);else moveDoom(spot);break
  case 'condicao_ou_dano':case 'condicao_ou_perdicao':
   if(p.mood!=='Fatigado')condition(p,'Fatigado')
   else if(kind==='condicao_ou_dano')harm(1,0)
   else doom(g,spot)
   break
  case 'pagar_perdicao_derrotar':
   if(c){
    for(const x of unstable)option(x,'Colocar 1 perdição em '+x+' e derrotar',()=>{doom(g,x);defeat()})
    option('skip','Passar',()=>{})
   }
   break
  case 'perdicao_ou_maldicao':
   option('doom','Colocar 2 perdições',()=>{doom(g,spot);doom(g,spot)})
   option('curse','Ficar Amaldiçoado',()=>condition(p,'Amaldiçoado'));break
  case 'dano_ou_perdicao':
   option('damage','Sofrer 2 danos',()=>harm(2,0))
   option('doom','Colocar 1 perdição',()=>doom(g,spot));break
  case 'maldicao_ou_espolio':
   if(p.stats.Espólios)option('loot','Gastar 1 espólio',()=>powers.spendLoot(g,i,1))
   option('curse','Ficar Amaldiçoado',()=>condition(p,'Amaldiçoado'));break
  case 'descartar_concentracao':case 'desengajar_salvo_concentracao':
   for(const k of new Set(p.focus))option(k,'Descartar '+k,()=>payFocus(k))
   if(kind==='desengajar_salvo_concentracao')option('leave','Desengajar',leave)
   break
  case 'pagar_concentracao_derrotar':
   if(c&&c.engaged===i&&p.focus.length>=2){
    p.focus.forEach((x,j)=>p.focus.slice(j+1).forEach(y=>option(options.length,'Descartar '+x+' e '+y+' para derrotar',()=>{payFocus(x);payFocus(y);defeat()})))
    option('skip','Passar',()=>{})
   }
   break
  case 'expulsar_para_instavel':spaces(unstable,x=>{relocate(x);p.stats.Atraso=1});break
  case 'arrastar_para_maior_perdicao':if(c)spaces(creatures.mostDoom(g),x=>relocate(x,true));break
  case 'desengajar_e_mover':case 'mover_para_instavel':
   if(c){
    const move=x=>{
     if(event==='apos_evadir'&&c.spot===x)return
     leave()
     if(h.passos)g.steps.unshift({type:'walk',id:c.id,dest:x,left:h.passos,exhausted:event==='apos_evadir'})
     else{c.spot=x;creatures.engage(g,c)}
    }
    if(h.alvo==='menos_dano'){
     const living=g.players.flatMap((q,j)=>q.defeated?[]:[{spot:q.spot,loss:kit.health(g,j)-q.stats.Vida}])
     const least=Math.min(...living.map(x=>x.loss))
     const targets=[...new Set(living.filter(x=>x.loss===least).map(x=>x.spot))]
     spaces(creatures.closestSpaces(c.spot,targets),move)
    }else spaces(unstable,move)
   }
   break
  case 'teste_engajar':case 'teste_maldicao':case 'teste_derrota_mito':
   if(kind==='teste_engajar'&&!c)return
   g.test={i,name:title,spot:p.spot,monsterEvent:kind,target:t.id}
   powers.roll(g,i,h.proficiencia,h.modificador||0,title)
   break
  }
  if(!options.length)return
  if(t.answer==null&&options.length>1)return ask(g,t,{seat:collective?g.leader:i,type:'pick',title,personal:!collective,options:options.map(([k,v])=>[k,v])})
  const selected=t.answer==null?options[0]:options.find(([v])=>v===t.answer)
  check(selected,'Decisão do monstro indisponível.')
  selected[2]()
 }
 function resolve(g,i,m){
  const {name,target,monsterEvent:kind}=g.test,hits=g.roll.hits
  if(!m.manual)powers.finishRoll(g,i)
  g.liveRoll=null;g.test=null
  if(m.manual)return name+' · resolução pela mesa'
  const c=all(g).find(x=>x.id===target)
  if(kind==='teste_engajar'){
   if(!hits)creatures.queue(g,{type:'harm',i,source:name,damage:1,horror:0})
   else if(c)powers.defeatMonster(g,i,c)
  }
  if(!hits&&kind==='teste_maldicao')condition(g.players[i],'Amaldiçoado')
  if(!hits&&kind==='teste_derrota_mito')creatures.queue(g,{type:'extraMyth',i},{type:'extraMyth',i})
  return name+' · '+hits+' sucesso(s)'
 }
 return {run,resolve,enqueue,collect,transfer,enter,defeat:powers.defeatMonster}
}
