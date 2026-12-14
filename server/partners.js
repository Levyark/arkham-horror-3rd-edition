import {mark,ready} from './effects.js'

// A transferência move fichas existentes. Não cria um novo evento de dano.
export function partners({kit,people,creatures,check,spend}){
 const allies=(g,i)=>kit.list(g,i).filter(r=>r.type==='Aliado')
 function exchange(g,i,m){
  check(g.players[i].hero==='calvin-wright'&&Number.isInteger(m.player)&&g.players[m.player]&&!g.players[m.player].defeated)
  check(Number.isInteger(m.damage)&&Number.isInteger(m.horror)&&(m.damage||m.horror),'Informe a troca de fichas.')
  check(m.player!==i||m.ally,'Escolha outra ficha ou um aliado.')
  spend(g,i,'Amigo de Verdade')
  const task={type:'exchange',i,target:m.player,damage:m.damage,horror:m.horror}
  if(m.ally){
   check(allies(g,m.player).length,'Nenhum aliado compatível.')
   creatures.queue(g,task)
  }else transfer(g,task)
  return 'Amigo de Verdade · troca com '+g.players[m.player].name
 }
 function transfer(g,t,r){
  const p=g.players[t.i],q=g.players[t.target],state=r?kit.state(g,t.target,r):null
  for(const [k,stat,max,capacity] of [['damage','Vida','health','hp'],['horror','Sanidade','sanity','san']]){
   const n=t[k]
   if(!n)continue
   const own=p.stats[stat]-n,other=r?r[k]-n:q.stats[stat]+n
   check(own>=0&&own<=people[p.hero][max]&&other>=0&&other<=(r?r[capacity]:people[q.hero][max]),'Troca excede o limite ou as fichas disponíveis.')
   p.stats[stat]=own
   if(r)state[k]=other
   else q.stats[stat]=other
  }
  if(r&&(r.hp&&state.damage>=r.hp||r.san&&state.horror>=r.san))kit.discard(g,t.target,r)
 }
 function offer(g,i,action){
  if(!g.auto||g.phase!==0||!['Mover','Concentrar','Coletar recursos','Analisar','Defender','Atacar','Evadir'].includes(action))return
  const p=g.players[i]
  if(p.hero==='marie-lambeau'&&ready(g,i,'Veludo Esfumaçado'))creatures.queue(g,{type:'copy',i,action})
  g.players.forEach((q,j)=>{
   if(!q.defeated&&j!==i&&canCopy(g,j,action)&&
    (q.assets.includes('Como Desejar')&&q.focus.length&&ready(g,j,'Como Desejar')||q.assets.includes('O Que Puder Ser Feito')&&!q.stats.Atraso))
    creatures.queue(g,{type:'follow',i:j,action})
  })
 }
 function canCopy(g,i,name){
  const p=g.players[i]
  if(p.defeated||p.used.includes(name)&&!(kit.mod(g,i,'repeatAttack')&&name==='Atacar'))return false
  if(creatures.blocks(g,i)&&!['Concentrar','Evadir','Atacar'].includes(name))return false
  if(name==='Defender')return g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição')
  if(name==='Atacar')return creatures.monsters(g).some(c=>c.spot===p.spot)
  if(name==='Evadir')return creatures.engaged(g,i).length>0
  if(name==='Mover')return creatures.moves(g,i).length>0
  if(name==='Analisar')return p.stats.Pistas>0
  if(name==='Concentrar')return kit.focusLimit(g,i)>0
  return true
 }
 function step(g,t,ask){
  const {i,action,answer}=t,p=g.players[i]
  const prompt=(seat,title,options)=>{
   if(options.length)ask(g,t,{seat,type:'pick',title,personal:true,options:[...options,['','Passar']]})
  }
  if(p.defeated||answer==='')return
  if(t.type==='exchange'){
   const options=allies(g,t.target)
   if(answer===undefined)return prompt(t.target,'Amigo de Verdade · Calvin recebe '+t.damage+' dano e '+t.horror+' horror',options.map(r=>[r.id,r.name+' · '+r.damage+'/'+r.hp+' dano · '+r.horror+'/'+r.san+' horror']))
   const ally=options.find(r=>r.id===answer);check(ally);transfer(g,t,ally);return
  }
  if(t.type==='copy'){
   if(answer===undefined)return prompt(i,'Veludo Esfumaçado · '+action,g.players.flatMap((q,j)=>j!==i&&canCopy(g,j,action)?[[String(j),q.name]]:[]))
   mark(g,i,'Veludo Esfumaçado');g.bonusAction={seat:+answer,name:action,source:'Veludo Esfumaçado'};return
  }
  if(t.type==='follow'){
   const carson=p.assets.includes('Como Desejar'),source=carson?'Como Desejar':'O Que Puder Ser Feito'
   if(answer===undefined)return prompt(i,source+' · '+action,carson?p.focus.map(k=>[k,'Gastar '+k]):[['delay','Ficar atrasada']])
   if(carson){p.focus.splice(p.focus.indexOf(answer),1);mark(g,i,source)}
   else p.stats.Atraso=1
   g.bonusAction={seat:i,name:action,source};return
  }
  const c=creatures.monsters(g).find(c=>c.id===t.id)
  if(!c)return
  if(t.type==='intercept'){
   if(answer===undefined)return prompt(i,'Escudo do Mal · proteger '+g.players[t.target].name,[['yes','Engajar o monstro']])
   creatures.setState(c,i)
  }
  if(t.type==='prey'){
   if(answer===undefined)return prompt(i,'Sangue Maculado · substituir a presa',g.players.flatMap((q,j)=>q.defeated?[]:[[String(j),q.name]]))
   mark(g,i,'Sangue Maculado')
   g.steps[0].forced=+answer
   g.steps.splice(1,0,{type:'silas',i,id:t.id})
  }
  if(t.type==='silas'&&c.engaged===i&&p.stats.Sanidade<people[p.hero].sanity){
   if(answer===undefined)return prompt(i,'Sangue Maculado',[['yes','Recuperar até 2 de sanidade']])
   p.stats.Sanidade=Math.min(people[p.hero].sanity,p.stats.Sanidade+2)
  }
 }
 return {exchange,offer,step}
}
