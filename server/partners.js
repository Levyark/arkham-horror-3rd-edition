import {mark,ready} from './effects.js'
import {recordAbilityUse} from './metrics.js'

// A transferência move fichas existentes. Não cria um novo evento de dano.
export function partners({kit,people,creatures,check,spend,restrictions,powers}){
 const allies=(g,i)=>kit.list(g,i,false).filter(r=>r.type==='Aliado')
 function exchange(g,i,m){
  check(g.players[i].hero==='calvin-wright'&&Number.isInteger(m.player)&&g.players[m.player]&&!g.players[m.player].defeated)
  check(Number.isInteger(m.damage)&&Number.isInteger(m.horror)&&(m.damage||m.horror),'Informe a troca de fichas.')
  check(m.player!==i||m.ally,'Escolha outra ficha ou um aliado.')
  spend(g,i,'Amigo de Verdade')
  recordAbilityUse(g,i,'Amigo de Verdade','Habilidade',{pub:true})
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
   const maxOwn=stat==='Vida'?kit.health(g,t.i):people[p.hero][max]
   const maxOther=r?r[capacity]:stat==='Vida'?kit.health(g,t.target):people[q.hero][max]
   check(own>=0&&own<=maxOwn&&other>=0&&other<=maxOther,'Troca excede o limite ou as fichas disponíveis.')
   p.stats[stat]=own
   if(r)state[k]=other
   else q.stats[stat]=other
  }
  if(r&&(r.hp&&state.damage>=r.hp||r.san&&state.horror>=r.san))kit.discard(g,t.target,r)
 }
 const basic=['Mover','Concentrar','Coletar recursos','Analisar','Defender','Atacar','Evadir','Trocar']
 function offer(g,i,action,repeat=false,pool=null){
  if(!g.auto||!repeat&&!basic.includes(action))return
  const p=g.players[i]
  if(p.hero==='marie-lambeau'&&ready(g,i,'Veludo Esfumaçado'))creatures.queue(g,{type:'copy',i,action,repeat})
  if(!basic.includes(action))return
  g.players.forEach((q,j)=>{
   if(!q.defeated&&j!==i&&canCopy(g,j,action)){
    if(q.assets.includes('Como Desejar')&&q.focus.length&&ready(g,j,'Como Desejar'))
     creatures.queue(g,{type:'follow',i:j,action,source:'Como Desejar'})
    if(q.assets.includes('O Que Puder Ser Feito')&&!q.stats.Atraso)
     creatures.queue(g,{type:'follow',i:j,action,source:'O Que Puder Ser Feito',...(Number.isInteger(pool)&&pool>0?{pool}:{})})
   }
  })
 }
 function canCopy(g,i,name,repeat=false){
  // A ação é adicional. Todas as demais restrições e exceções são do destinatário.
  if(g.players[i].defeated||restrictions(g,i,name,{additional:true,repeat}).length)return false
  return name!=='Mover'||creatures.moves(g,i).length>0
 }
 // FAQ p. 5 · o destinatário de Sangue de Bruxa escolhe entre as próprias ações.
 function repeats(g,i){
  const p=g.players[i]
  if(!p.activeThisRound||p.defeated)return []
  return [...new Set(p.used)].filter(name=>{
   if(!canCopy(g,i,name,true))return false
   if(basic.includes(name))return true
   const preview={...g,bonusAction:{seat:i,name,repeat:true}}
   return kit.list(g,i).some(r=>r.when==='action'&&r.op!=='repeat'&&powers.actionName(r)===name&&powers.canUse(preview,i,r))
  })
 }
 function step(g,t,ask){
  const {i,action,answer}=t,p=g.players[i]
  const prompt=(seat,title,options)=>{
   if(options.length)ask(g,t,{seat,type:'pick',title,personal:true,options:[...options,['','Passar']]})
  }
  if(p.defeated||answer==='')return
  if(t.type==='exchange'){
   if(g.players[t.target]?.defeated)return
   const options=allies(g,t.target)
   if(answer===undefined)return prompt(t.target,'Amigo de Verdade · Calvin recebe '+t.damage+' dano e '+t.horror+' horror',options.map(r=>[r.id,r.name+' · '+r.damage+'/'+r.hp+' dano · '+r.horror+'/'+r.san+' horror']))
   const ally=options.find(r=>r.id===answer);check(ally);transfer(g,t,ally);return
  }
  if(t.type==='copy'){
   const source='Veludo Esfumaçado'
   if(t.recipient!=null){
    const names=repeats(g,t.recipient)
    if(answer===undefined)return prompt(t.recipient,'Sangue de Bruxa · repetir uma ação',names.map(n=>[n,n]))
    check(names.includes(answer),'Escolha uma ação sua desta rodada.')
    g.bonusAction={seat:t.recipient,name:answer,source,repeat:true,copied:true}
    return
   }
   const eligible=j=>j!==i&&(t.repeat?repeats(g,j).length>0:canCopy(g,j,action))
   if(answer===undefined)return prompt(i,source+' · '+(t.repeat?'Sangue de Bruxa':action),g.players.flatMap((q,j)=>eligible(j)?[[String(j),q.name]]:[]))
   const seat=Number(answer),q=g.players[seat]
   check(q&&eligible(seat),'Destinatário indisponível.')
   mark(g,i,source)
   recordAbilityUse(g,i,source,'Habilidade',{pub:true})
   if(q.stats.Atraso){
    q.stats.Atraso=0;q.wasDelayed=false
    g.log.push({i:seat,text:source+' · levantou e pulou a ação adicional'})
    return
   }
   const names=t.repeat?repeats(g,seat):[action]
   if(names.length>1)return step(g,{type:'copy',i,recipient:seat},ask)
   g.bonusAction={seat,name:names[0],source,repeat:!!t.repeat,copied:true}
   return
  }
  if(t.type==='follow'){
   const source=t.source||(p.assets.includes('Como Desejar')?'Como Desejar':'O Que Puder Ser Feito')
   const carson=source==='Como Desejar'
   if(!canCopy(g,i,action))return
   if(carson&&(!p.focus.length||!ready(g,i,source)))return
   if(!carson&&p.stats.Atraso)return
   if(answer===undefined)return prompt(i,source+' · '+action,carson?p.focus.map(k=>[k,'Gastar '+k]):[['delay','Ficar atrasada']])
   if(carson){
    check(p.focus.includes(answer),'Escolha uma concentração.')
    p.focus.splice(p.focus.indexOf(answer),1);mark(g,i,source)
    recordAbilityUse(g,i,source,'Habilidade',{pub:true})
    if(p.stats.Atraso){
     p.stats.Atraso=0;p.wasDelayed=false
     g.log.push({i,text:source+' · levantou e pulou a ação adicional'})
     return
    }
    g.bonusAction={seat:i,name:action,source,copied:true};return
   }
   p.stats.Atraso=1
   recordAbilityUse(g,i,source,'Talento',{pub:true,ability:false})
   g.bonusAction={seat:i,name:action,source,copied:true,allowDelayed:true,...(Number.isInteger(t.pool)&&t.pool>0?{dicePool:t.pool+1}:{})}
   return
  }
  const c=creatures.monsters(g).find(c=>c.id===t.id)
  if(!c)return
  if(t.type==='intercept'){
   if(c.spot!==p.spot||c.engaged!==t.target)return
   if(answer===undefined)return prompt(i,'Escudo do Mal · proteger '+g.players[t.target].name,[['yes','Engajar o monstro']])
   recordAbilityUse(g,i,'Escudo do Mal','Habilidade',{pub:true})
   creatures.setState(c,i)
   c.interceptedFrom=t.target
  }
  if(t.type==='prey'){
   if(answer===undefined)return prompt(i,'Sangue Maculado · substituir a presa',g.players.flatMap((q,j)=>q.defeated?[]:[[String(j),q.name]]))
   mark(g,i,'Sangue Maculado')
   recordAbilityUse(g,i,'Sangue Maculado','Habilidade',{pub:true})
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
