import {condition} from './effects.js'
import {world,skills} from './library.js'

// Apenas o dono vê o teste e a escolha da consequência da face oculta.
// Os nomes das dívidas nunca são enviados no verso.
export function statuses({people,kit,cards,creatures,draw,useCard,powers,check}){
 function reveal(g,c,i){
  c.side='front'
  const tts=cards[c.key].tts
  const face=world.condicoes[tts].lados.Face
  if(face.monstro){
   c.conditionMonster=true;c.name=face.titulo
   c.zone='Mapa';c.owner=null;c.spot=g.players[i].spot;c.engaged=i;c.exhausted=false
  }
 }
 function discard(g,c){useCard(g,c.owner,{id:c.id,op:'discard'})}
 function start(g,i,c){
  const wanted=cards[c.key].deck==='procurados'
  if(!wanted)reveal(g,c,i)
  const name=wanted?'Procurado':'Maculado'
  g.test={i,statusCard:c.id,spot:g.players[i].spot,name}
  powers.roll(g,i,wanted?'Influência':'Determinação',0,name)
 }
 function choose(g,t,ask){
  const {i,id,kind}=t,p=g.players[i],c=g.table.find(x=>x.id===id&&x.owner===i)
  if(!c||p.defeated)return
  const options=[]
  if(kind==='scared')for(const k of Object.keys(people[p.hero].skills))options.push([k,k])
  if(kind==='other')g.players.forEach((q,j)=>{if(j!==i&&!q.defeated)options.push([String(j),q.name])})
  if(kind==='weapon'||kind==='talent')for(const r of kit.list(g,i)){
   const a=skills.cartas[r.tts]?.atributos
   if(kind==='talent'?r.type==='Talento':r.weapon&&!a?.tipo_impresso.includes('Curiosidade')&&r.tts!==993200)options.push([r.id,r.name])
  }
  if(t.answer==null&&options.length)return ask(g,t,{seat:i,personal:true,type:'pick',options,title:t.title})
  if(t.answer!=null){
   check(options.some(([key])=>t.answer===key))
   if(kind==='scared'){c.penalty=t.answer;c.revealed=g.round+'/'+g.phase;return}
   if(kind==='other')hurt(g,Number(t.answer),t.amount,t.title)
   else kit.discard(g,i,kit.list(g,i).find(r=>r.id===t.answer))
  }else if(kind==='talent')p.focus=[]
  discard(g,c)
 }
 function hurt(g,i,n,source,direct=false){creatures.queue(g,{type:'harm',i,source,damage:n,horror:n,direct})}
 function resolve(g,i,m){
  const t=g.test,p=g.players[i],hits=g.roll.hits
  const c=g.table.find(x=>x.id===t.statusCard&&x.owner===i)
  if(!m.manual)powers.finishRoll(g,i)
  g.test=null;g.liveRoll=null
  if(m.manual||!c)return 'Condição assumida pela mesa'
  const tts=cards[c.key].tts
  const decision=(kind,title,amount)=>creatures.queue(g,{type:'statusChoice',kind,title,amount,i,id:c.id})
  let keep=false
  if(t.name==='Procurado'){
   if(hits===1)keep=true
   if(!hits){
    reveal(g,c,i)
    if(tts===27500)creatures.queue(g,{type:'harm',i,damage:2,horror:0,source:t.name})
    if(tts===27600)p.stats.Atraso=1
    if(tts===27700){decision('weapon','Descarte uma arma que não seja curiosidade');keep=true}
    if(tts===27800){decision('scared','Assustado · escolha a proficiência com −1 dado');keep=true}
    if(tts===27900)p.stats.Dinheiro=0
    if(c.conditionMonster)keep=true
   }
  }else if(tts===62105){
   if(!hits){decision('talent','Descarte um talento ou, se não puder, as concentrações');keep=true}
   else if(hits<3)p.focus=[]
  }else if(hits<2){
   if(tts===62100){decision('other','Escolha outro investigador para sofrer dano e horror',2-hits);keep=true}
   if(tts===62101)condition(p,'Amaldiçoado',kit.has(g,i,'Benção Sombria'))
   if(tts===62102)hurt(g,i,2-hits,t.name)
   if(tts===62103&&g.piles.pactos.length&&!g.table.some(x=>x.owner===i&&cards[x.key].deck==='pactos'))draw(g,'pactos',i,'Mão')
   if(tts===62104&&g.piles.monstros.length){
    draw(g,'monstros',i,'Mapa',true,{spot:p.spot})
    const monster=g.table.at(-1)
    if(!hits&&monster?.zone==='Mapa')creatures.queue(g,{type:'immediateAttack',id:monster.id})
   }
  }
  if(!keep)discard(g,c)
  return t.name+' · '+hits+' sucesso(s)'
 }
 function debt(g,i,c){
  const tts=cards[c.key].tts
  if(tts===51800)reveal(g,c,i)
  if(tts===51900){
   hurt(g,i,1,'Praga Virulenta',true)
   g.players.forEach((p,j)=>{if(j!==i&&!p.defeated)hurt(g,j,2,'Praga Virulenta',true)})
   discard(g,c)
  }
 }
 return {start,resolve,choose,debt}
}
