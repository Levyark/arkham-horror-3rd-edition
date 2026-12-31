import {condition} from './effects.js'
import {recordReckoning} from './metrics.js'
import {scenarioReckoning,executeScenarioReckoning} from './scenario.js'
// Guia 204.12c. A lista contém somente os efeitos presentes ao retirar
// a ficha. A fila em pausa aguarda todas as decisões do efeito escolhido.
export const debts={
 589801:'doom',589802:'sacrifice',589803:'devoured',
 589804:'alliance',589805:'destiny',589806:'clues'
}
export function reckoning({status,cards,kit,creatures,rumor,draw,useCard,defeat,mythos,spots,locs,put,shuffle,remove}){
 const available=(g,i)=>g.players[i]&&!g.players[i].defeated
 function begin(g){
  recordReckoning(g)
  const effects=[]
  for(const e of scenarioReckoning(g,cards,creatures))effects.push(e)
  if(g.rumor&&!['strike','market'].includes(g.rumor.kind))effects.push({kind:'rumor',id:g.rumor.id,title:g.rumor.name})
  for(let n=0;n<g.players.length;n++){
   const i=(g.leader+n)%g.players.length,p=g.players[i]
   if(p.defeated)continue
   const add=(kind,label,id)=>effects.push({kind,i,id,title:p.name+' · '+label})
   if(kit.has(g,i,'Olhar de Innsmouth'))add('reckonFocus','Olhar de Innsmouth')
   for(const c of g.table)if(c.owner===i&&cards[c.key].deck==='pactos'&&c.side==='back')add('pact','Pacto Obscuro',c.id)
   if(p.assets.includes('Maldição Imortal'))add('curse','Maldição Imortal')
   if(p.assets.includes('Moedas Amaldiçoadas'))add('coins','Moedas Amaldiçoadas')
   for(const c of g.table)if(c.owner===i){
    const {deck,name}=cards[c.key]
    if(['procurados','maculados'].includes(deck)&&c.side==='back')add('status',name,c.id)
    if(c.penalty&&c.revealed!==g.round+'/'+g.phase)add('fear','Assustado',c.id)
   }
   if(p.counters?.Herança!=null)add('money','Herança de Família')
   const s=p.gear?.['Até o Fim dos Tempos']
   if(s&&(s.damage||s.horror))add('heal','Até o Fim dos Tempos')
  }
  for(const e of effects)e.source=e.kind+'|'+(e.id??e.i??'')
  const active=effects.filter(e=>!g.blockedReckon?.includes(e.source))
  if(active.length)creatures.queue(g,{type:'reckonOrder',effects:active})
  return active.length?active.length+' efeito(s) de Acerto de Contas':'Sem efeito pendente'
 }
 function suspend(g,...later){
  if(later.length||g.steps.length)(g.afterEffects??=[]).push([...later,...g.steps.splice(0)])
 }
 function order(g,t,ask){
  const choices=t.effects.filter(e=>(e.i==null||available(g,e.i))&&
   (e.kind!=='rumor'||e.id===g.rumor?.id)&&
   (e.kind!=='pact'||g.table.some(c=>c.id===e.id&&c.owner===e.i&&c.side==='back')))
  if(!choices.length)return
  if(choices.length>1&&t.answer==null){
   t.effects=choices
   return ask(g,t,{type:'pick',title:'Acerto de Contas · qual efeito resolver primeiro?',seat:g.leader,
    options:choices.map((e,j)=>[String(j),e.title])})
  }
  const [effect]=choices.splice(Number(t.answer||0),1)
  if(choices.length)suspend(g,{type:'reckonOrder',effects:choices})
  g.steps.unshift({type:'reckonEffect',effect})
 }
 function execute(g,t,ask){
  const {kind,i,id,source,title}=t.effect,p=g.players[i]
  if(g.blockedReckon?.includes(source)||i!=null&&p.defeated)return
  if(!t.checked){
   const seat=g.players.findIndex((q,j)=>!q.defeated&&kit.list(g,j).some(r=>r.op==='holdDarkness'&&!r.spent))
   if(seat>=0)return ask(g,t,{type:'holdDarkness',seat,personal:true,title:'Manter a Escuridão Afastada',target:title})
  }
  switch(kind){
  case 'status':case 'fear':{
   const c=g.table.find(c=>c.owner===i&&c.id===id)
   if(c&&kind==='fear')useCard(g,i,{id,op:'discard'})
   else if(c&&c.side==='back')status.start(g,i,c)
   break
  }
  case 'scenario':executeScenarioReckoning(g,creatures,t.effect,{cards,kit,draw,useCard,defeat,spots,locs,put,shuffle,remove});break
  case 'rumor':rumor.reckon(g);break
  case 'pact':case 'reckonFocus':g.steps.unshift({type:kind,i,id});break
  case 'coins':p.stats.Dinheiro+=3;condition(p,'Amaldiçoado',kit.has(g,i,'Benção Sombria'));break
  case 'curse':condition(p,'Amaldiçoado',kit.has(g,i,'Benção Sombria'));break
  case 'money':p.stats.Dinheiro+=1+p.counters.Herança;p.counters.Herança=0;break
  case 'heal':{
   const s=p.gear?.['Até o Fim dos Tempos']
   if(s){s.damage=Math.max(0,(s.damage||0)-1);s.horror=Math.max(0,(s.horror||0)-1)}
   break
  }
  }
 }
 function debt(g,t,ask){
  const {i,id}=t,p=g.players[i],c=g.table.find(c=>c.id===id&&c.owner===i)
  const key=t.answer
  delete t.answer
  const prompt=(title,options)=>ask(g,t,{title,options,seat:i,type:'pick',personal:true,...(c?{pact:{id,dice:[],resolving:true}}:{})})
  const log=text=>g.log.push({i,text})
  function discard(){
   if(g.table.some(c=>c.id===id&&c.owner===i))useCard(g,i,{id,op:'discard'})
  }
  function devour(j){
   const message=defeat(g,j,false,true)
   if(message)log('Devorado · '+message)
  }
  // Uma vez iniciados, os efeitos continuam mesmo que o dono seja
  // derrotado no meio de uma sequência (Guia 204.4).
  switch(t.kind){
  case 'doom':
   for(let j=0;j<3;j++)creatures.queue(g,{type:'doom',spot:p.spot})
   creatures.queue(g,{...t,kind:'discard'})
   return
  case 'sacrifice':{
   const others=g.players.flatMap((q,j)=>i!==j&&!q.defeated?[[String(j),q.name]]:[])
   if(others.length&&key==null)return prompt('Escolha outro investigador para o sacrifício',others)
   if(others.length)devour(Number(key))
   else log('Pacto de Sacrifício · nenhum outro investigador ativo')
   break
  }
  case 'devoured':devour(i);return
  case 'clues':{
   const sources=g.players.flatMap((q,j)=>!q.defeated&&q.stats.Pistas?[[String(j),q.name,q.stats.Pistas]]:[])
   if(g.track.Pistas)sources.push(['board','Ficha do cenário',g.track.Pistas])
   const count=t.count||0
   if(count<3&&sources.length){
    if(sources.length>1&&key==null)return prompt('Descartar pistas · '+count+' de 3',
     sources.map(([k,label,n])=>[k,label+' · '+n]))
    const target=key??sources[0][0]
    if(target==='board')g.track.Pistas--
    else g.players[Number(target)].stats.Pistas--
    g.steps.unshift({...t,count:count+1})
    return
   }
   if(count<2)g.track.Perdição++
   log('Conhecimento Proibido · '+count+' pista(s) descartada(s)'+(count<2?' · +1 perdição no cenário':''))
   break
  }
  case 'alliance':{
   const m=creatures.map(g)
   const spaces=t.spaces??[...(m.locs[m.spots[p.spot]?.[2]]||[])]
   if(spaces.length&&g.piles.monstros.length){
    if(spaces.length>1&&key==null)return prompt('Aparecimento · escolha o próximo espaço',spaces.map(s=>[s,s]))
    const place=key??spaces[0]
    suspend(g,{...t,spaces:spaces.filter(s=>s!==place)})
    log(draw(g,'monstros',i,'Mapa',true,{spot:place}))
    return
   }
   if(spaces.length)log('Baralho de monstros vazio · confira os aparecimentos restantes')
   // O texto diz cada monstro. Inclui os que já estavam no tabuleiro.
   for(const monster of creatures.monsters(g)){
    monster.damage=0
    if(monster.engaged!=null)creatures.queue(g,{type:'pactHarm',id:monster.id,i:monster.engaged})
   }
   creatures.queue(g,{...t,kind:'discard'})
   return
  }
  case 'destiny':{
   const count=t.count||0
   if(count===6)break
   if(key==null)return prompt('Destino Sombrio · ficha '+(count+1)+' de 6',[['draw','Retirar e resolver a ficha']])
   suspend(g,{...t,count:count+1})
   log('Destino Sombrio · '+(count+1)+'/6 · '+mythos(g,i,true))
   return
  }
  case 'discard':break
  default:throw Error('Dívida desconhecida.')
  }
  discard()
 }
 function harm(g,t){
  const c=creatures.monsters(g).find(c=>c.id===t.id)
  if(!c||c.engaged!==t.i||!available(g,t.i))return
  const {damage,horror}=creatures.info(g,c)
  // Não é a etapa de ataque. Não acionar Patavinas por este efeito.
  g.steps.unshift({type:'harm',id:c.id,i:t.i,source:cards[c.key].name,damage,horror})
 }
 return {begin,order,execute,debt,harm}
}
