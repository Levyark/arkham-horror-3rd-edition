// Identificadores físicos da folha de manchetes. Números impressos 29–32.
import {recordRumor} from './metrics.js'
const profiles={
 42000:{kind:'sewers',name:'Algo Podre em Arkham',effect:'No acerto, aparece um monstro, a menos que alguém sofra 1 dano e 1 horror.'},
 42100:{kind:'market',name:'Ações Gaguejam e os Bancos Murmuram',effect:'Descarte o item de maior valor da vitrine. Ela comporta uma carta a menos.'},
 59900:{kind:'plague',name:'Varíola Paralisa Porto',effect:'A vida máxima de todos diminui em 1. No acerto, alguém pode sofrer 3 danos para descartar o rumor.'},
 589907:{kind:'strike',name:'Greve dos Caminhoneiros',effect:'Itens da vitrine valem $2 a mais. Antes da compra, teste Influência −1 para ignorar esse aumento até o fim da rodada.'},
 589906:{kind:'moon',name:'Lua Cheia',effect:'No acerto, todos testam Determinação. Quem falhar sofre dois horrores. Depois, alguém pode gastar uma pista para descartar o rumor.'},
 589911:{kind:'stars',name:'Astrônomos Frenéticos',effect:'No acerto, todos testam Determinação. Cada falha coloca uma perdição no próprio espaço. Depois, alguém pode gastar uma pista para descartar o rumor.'},
 589910:{kind:'comet',name:'Cometa Inesperado',effect:'No acerto, alguém pode gastar uma pista para descartar o rumor. Caso contrário, some uma perdição aqui. Com três, resolva uma explosão de portais e descarte.'}
}
export const surcharge=(g,i)=>g.rumor?.kind==='strike'&&g.rumor.exempt[i]!==g.round?2:0
export function rumors({cards,check,event,doom,roll,finishRoll,draw}){
 function discard(g){
  const c=g.table.find(c=>c.id===g.rumor?.id)
  if(c){g.table.splice(g.table.indexOf(c),1);g.discards.manchetes.push(c.key)}
  g.rumor=null
 }
 function reveal(g,c){
  const profile=profiles[cards[c.key].tts]
  if(!profile||!g.auto)return
  if(g.rumor?.id===c.id)return g.rumor.name
  discard(g)
  c.owner=null;c.zone='Códice';c.side='front'
  g.rumor={...profile,id:c.id,count:0,exempt:{},attempt:{}}
  recordRumor(g)
  return 'Rumor · '+profile.name
 }
 function reckon(g){
  const r=g.rumor
  if(!r||['strike','market'].includes(r.kind))return
  const seats=g.players.map((_,j)=>(g.leader+j)%g.players.length)
  if(['sewers','plague'].includes(r.kind)){
   g.steps.push({type:'payRumor',seats,id:r.id})
   return
  }
  if(r.kind!=='comet')for(const i of seats)g.steps.push({type:'rumor',i,id:r.id})
  g.steps.push({type:'payRumor',seats,id:r.id})
 }
 function step(g,t,ask){
  const r=g.rumor
  if(!r||t.id!==r.id)return
  if(['sewers','plague'].includes(r.kind)){
   const plague=r.kind==='plague'
   if(t.answer==='pay'){
    if(plague)discard(g)
    g.steps.unshift({type:'harm',i:t.i,source:r.name,damage:plague?3:1,horror:plague?0:1})
    return
   }
   const i=t.seats.find(j=>!g.players[j].defeated)
   if(i!=null){
    t.i=i;t.seats=t.seats.slice(t.seats.indexOf(i)+1);delete t.answer
    return ask(g,t,{seat:i,type:'pick',personal:true,title:r.name,options:[['pay',plague?'Sofrer 3 danos e descartar':'Sofrer 1 dano e 1 horror para cancelar'],['pass','Passar']]})
   }
   if(!plague&&g.piles.monstros.length)draw(g,'monstros',g.leader,'Mapa',true)
   return
  }
  if(t.type==='rumor'){
   if(g.players[t.i].defeated)return
   if(t.answer===undefined)return ask(g,t,{seat:t.i,type:'pick',personal:true,title:r.name+' · Determinação',options:[['roll','Lançar dados']]})
   test(g,t.i)
   return
  }
  if(t.answer==='pay'){
   check(g.players[t.i].stats.Pistas>0)
   g.players[t.i].stats.Pistas--;discard(g);return
  }
  t.i=t.seats.shift()
  while(t.i!=null&&(g.players[t.i].defeated||!g.players[t.i].stats.Pistas))t.i=t.seats.shift()
  if(t.i!=null){
   delete t.answer
   return ask(g,t,{seat:t.i,type:'pick',personal:true,title:r.name,options:[['pay','Gastar 1 pista e descartar o rumor'],['pass','Passar']]})
  }
  if(r.kind==='comet'&&++r.count>=3){
   const text=event(g,'burst');g.log.push({i:g.leader,text:r.name+' · '+text});discard(g)
  }
 }
 function test(g,i,command){
  const r=g.rumor,p=g.players[i],shop=!!command
  check(r&&!p.defeated&&!g.test&&g.auto,'Rumor indisponível.')
  if(shop){
   check(surcharge(g,i)&&!r.attempt[i]?.includes(g.revision),'Teste indisponível.')
   r.attempt[i]=[g.revision+1]
  }
  g.test={name:r.name,i,spot:p.spot,rumor:r.id}
  roll(g,i,shop?'Influência':'Determinação',shop?-1:0,'Rumor',command)
  return 'Rumor · '+r.name
 }
 function resolve(g,i,m){
  const r=g.rumor,hits=g.roll.hits
  check(g.test.rumor===r?.id&&g.test.i===i)
  if(!m.manual)finishRoll(g,i)
  g.liveRoll=null;g.test=null
  if(m.manual)return 'Rumor assumido pela mesa'
  if(r.kind==='strike'&&hits)r.exempt[i]=g.round
  if(!hits&&r.kind==='moon')g.steps.unshift({type:'harm',i,source:r.name,damage:0,horror:2})
  if(!hits&&r.kind==='stars')doom(g,g.players[i].spot)
  return r.name+' · '+hits+' sucesso(s)'
 }
 return {reveal,reckon,step,test,resolve}
}
