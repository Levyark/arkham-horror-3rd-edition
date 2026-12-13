import {randomInt} from 'node:crypto'
const dice=n=>Array.from({length:Math.max(1,Math.min(60,n))},()=>randomInt(1,7))
const fits=(r,context)=>!r.during||r.during.split('|').includes(context)
export function abilities({kit,cards,people,spots,adjacent,check,creatures,spend,remove,draw,put,shuffle}){
 const list=kit.list
 const get=(g,i,id)=>list(g,i).find(r=>r.id===id)
 const use=(g,i,r)=>{if(r.once)kit.state(g,i,r).roundUsed=g.round}
 const trigger=(g,i,event,value=true)=>{
  g.triggers??={}
  const state=g.triggers[i]??={}
  state[event]={round:g.round,phase:g.phase,value}
 }
 function triggered(g,i,event){
  const e=g.triggers?.[i]?.[event]
  return e&&e.round===g.round&&e.phase===g.phase&&e.value
 }
 function received(g,c){
  if(!g.auto||c.owner==null||c.received)return
  c.received=true
  const i=c.owner,name=cards[c.key].name
  if(name==='Bagagem Abandonada'&&!c.stored)c.stored=g.piles.itens.splice(0,2)
  if(name==='Leland Williams'){
   const d=g.piles.itens,k=d.findIndex(x=>kit.definition(x).curiosity)
   if(k>=0){
    const other=d.splice(0,k)
    put(g,d.shift(),'Mão',i);d.push(...shuffle(other))
   }
  }
 }
 function clue(g,i){
  const p=g.players[i]
  for(const r of list(g,i)){
   if(r.name==='Souvenir Precioso')kit.state(g,i,r).horror=Math.max(0,r.horror-2)
   if(r.name==='Bico como Repórter')p.stats.Dinheiro+=2
   if(r.name==='Busca pela Verdade')p.stats.Dinheiro++
  }
  trigger(g,i,'clue')
 }
 function restore(g,i,what,n=1){
  const p=g.players[i],h=people[p.hero],max=what==='Vida'?h.health:h.sanity
  p.stats[what]=Math.max(p.stats[what],Math.min(max,p.stats[what]+n))
 }
 function focus(g,i,m,over=false){
  const p=g.players[i],key=m.key
  check(Object.hasOwn(people[p.hero].skills,key)&&p.focus.filter(k=>k===key).length<(kit.has(g,i,'Superar Todas as Adversidades')?2:1),'Proficiência já concentrada.')
  if(!over&&p.focus.length>=kit.focusLimit(g,i)){
   check(p.focus.includes(m.drop),'Escolha a concentração para substituir.')
   p.focus.splice(p.focus.indexOf(m.drop),1)
  }
  p.focus.push(key)
 }
 function heal(g,i,r,m,amount){
  const p=g.players[i],target=m.player??i,q=g.players[target]
  check(Number.isInteger(target)&&q&&!q.defeated&&q.spot===p.spot,'O alvo precisa estar no mesmo espaço.')
  const mind=r.op==='mind'
  if(m.ally){
   const ally=get(g,target,m.ally)
   check(target===i&&ally?.type==='Aliado'&&r.name!=='Contos de Fadas dos Irmãos Grimm','Aliado inválido.')
   const field=mind?'horror':'damage'
   kit.state(g,i,ally)[field]=Math.max(0,ally[field]-amount)
  }else if(target!==i&&r.name!=='Contos de Fadas dos Irmãos Grimm'&&list(g,target).some(a=>a.type==='Aliado'&&a[mind?'horror':'damage'])){
   creatures.queue(g,{type:'heal',i:target,mind,amount})
  }else restore(g,target,mind?'Sanidade':'Vida',amount)
 }
 const losses=(i,damage,horror,source,extra={})=>({type:'harm',i,damage,horror,source,...extra})
 function damageMonster(g,i,c,n,attack=false){
  if(n<=0)return false
  const info=creatures.info(g,c)
  if(g.players.some((p,j)=>p.spot===c.spot&&kit.has(g,j,'Lita Chantler')))n++
  c.damage+=n
  if(c.damage<info.hp){
   if(info.cultist)trigger(g,i,'human',c.id)
   if(c.engaged==null&&!c.exhausted&&!info.elusive&&c.spot===g.players[i].spot)creatures.setState(c,i)
   return false
  }
  g.table.splice(g.table.indexOf(c),1);g.piles.monstros.unshift(c.key)
  if(attack){
   g.players[i].stats.Espólios+=info.loot
   if(info.cultist&&info.hp===2&&g.piles.feiticos.length)draw(g,'feiticos',i,'Mão')
   trigger(g,i,'kill')
  }
  return true
 }
 function area(g,i){return spots[g.players[i].spot][2]}
 const countDoom=(g,i)=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===g.players[i].spot).length
 function value(g,i,r){
  const p=g.players[i]
  if(r.bonus==='clues'||r.name==='Alice Luxley')return p.stats.Pistas+kit.clues(g,i)
  if(r.op==='district')return kit.clues(g,i)
  if(r.op==='localDoom')return countDoom(g,i)
  return r.bonus||0
 }
 function canUse(g,i,r){
  const p=g.players[i],a=g.roll,local=g.liveRoll&&a?.i===i&&a.skill!=='Livre'
  if(!g.auto||g.status!=='game'||p.defeated||r.spent&&r.op!=='repeat')return false
  if(g.question)return g.question.seat===i&&r.when==='harm'
  if(r.when==='assist')return !g.suspended&&!!g.liveRoll&&a.i!==i&&a.skill!=='Livre'
  if(r.when==='dice'){
   if(!local||!fits(r,g.liveRoll.context))return false
   if(r.name==='Chave Prateada'&&!['Conhecimento','Observação'].includes(a.skill))return false
   if(['district','localDoom'].includes(r.op)&&!value(g,i,r))return false
   if(r.hands&&!g.liveRoll.selected.includes(r.id)&&g.liveRoll.hands+r.hands>2)return false
   if(r.bonus!==undefined&&!g.liveRoll.selected.includes(r.id))return false
   if(r.op==='plus'&&!a.dice.some(x=>x<6))return false
   return !g.liveRoll.used.includes(r.id)
  }
  if(r.when==='before')return value(g,i,r)>0
  if(g.test)return false
  if(!r.when||r.when==='harm'||r.when==='shop')return false
  if(r.when==='attack'||r.when==='evade'||r.when==='action'){
   const action=actionName(r)
   if(g.phase!==0||g.turn!==i||p.used.includes(action)||p.used.length>=kit.limit(g,i))return false
   if(creatures.blocks(g,i)&&!['Atacar','Evadir'].includes(action)&&r.op!=='wither')return false
   if(r.when==='attack')return creatures.monsters(g).some(c=>c.spot===p.spot)
   if(r.when==='evade')return creatures.engaged(g,i).length>0
   if(r.op==='repeat')return p.used.length>0
   if(r.op==='delphinia')return p.stats.Espólios>0
   if(r.op==='ezra')return p.stats.Espólios>=2
   if(r.op==='bind'||r.op==='wither')return targets(g,i,r).length>0
   return true
  }
  if(r.op==='club'&&p.stats.Dinheiro<2)return false
  if(g.triggers?.[i]?.[r.when]?.used?.includes(r.id)||!triggered(g,i,r.when))return false
  if(r.nb&&!r.nb.split('|').includes(area(g,i)))return false
  if(r.op==='ward'&&!countDoom(g,i)||['analyse','statue'].includes(r.op)&&!p.stats.Pistas)return false
  if(r.op==='car'&&!creatures.engaged(g,i).length)return false
  if(r.op==='cuffs'&&!creatures.monsters(g).some(c=>c.id===triggered(g,i,'human')))return false
  return true
 }
 function targets(g,i,r){
  const p=g.players[i]
  return creatures.monsters(g).filter(c=>r.op==='bind'||c.spot===p.spot||r.op==='wither'&&adjacent?.[p.spot]?.includes(c.spot))
 }
 function view(g,i){
  return list(g,i).map(r=>({...r,available:canUse(g,i,r),value:value(g,i,r),targetIDs:['bind','wither','storm','boost','car'].includes(r.op)?targets(g,i,r).filter(c=>r.op!=='car'||c.engaged===i).map(c=>c.id):undefined}))
 }
 function score(g){
  const r=g.roll,l=g.liveRoll
  const bump=l?.adjust??0
  r.hits=r.dice.reduce((n,x)=>n+Number(x+bump>=(r.threshold??5))+Number(!!l?.double&&x===6),r.extra||0)
 }
 function prepare(g,i,skill,context,m={},spell=null){
  const p=g.players[i],inventory=list(g,i)
  const selected=[],names=[]
  let hands=spell?.hands||0,bonus=0
  const candidates=inventory.filter(r=>r.bonus!==undefined&&fits(r,context)&&!(skill==='Conhecimento'&&context==='Atacar'))
  candidates.sort((a,b)=>value(g,i,b)-value(g,i,a))
  for(const r of candidates){
   if(r.hands&&(m.skip||[]).includes(r.id))continue
   if(r.hands+hands>2)continue
   hands+=r.hands
   selected.push(r.id);names.push(r.name);bonus+=value(g,i,r)
  }
  if(names.includes('Chave Inglesa')&&hands===1)bonus+=2
  if(['Conhecimento','Observação'].includes(skill)&&p.focus.length>=kit.focusLimit(g,i)&&kit.has(g,i,'Mente Analítica')){bonus++;names.push('Mente Analítica')}
  const alice=inventory.find(r=>r.name==='Alice Luxley'&&!r.spent)
  if(alice&&m.alice&&value(g,i,alice)>0){bonus+=value(g,i,alice);use(g,i,alice);names.push(alice.name)}
  const threshold=p.hero==='rex-murphy'?6:kit.has(g,i,'Benção Sombria')?4:5
  return {context,bonus,hands,selected,names,used:[],threshold,adjust:Number(context==='Analisar'&&kit.has(g,i,'Tudo Faz Sentido')),double:names.includes('Espingarda')}
 }
 function roll(g,i,skill,mod,context,m={},spell=null){
  const l=skill==='Livre'||!g.auto?{selected:[],hands:0,bonus:0,used:[],context,threshold:5}:prepare(g,i,skill,context,m,spell)
  const base=skill==='Livre'?0:kit.skill(g,i,skill)
  check(Number.isInteger(base)&&Number.isInteger(mod))
  g.liveRoll=l
  g.roll={i,skill,dice:dice(base+mod+l.bonus),mod:mod+l.bonus,threshold:l.threshold,extra:0,adjust:l.adjust||0}
  score(g)
 }
 function reroll(g,i,m){
  const a=g.roll,l=g.liveRoll,p=g.players[i],r=m.resource?get(g,i,m.resource):null
  check(a?.i===i&&l,'O teste já terminou.')
  const ids=m.indices??[m.index]
  check(Array.isArray(ids)&&ids.length&&ids.every(j=>Number.isInteger(j)&&j>=0&&j<a.dice.length)&&new Set(ids).size===ids.length,'Escolha os dados.')
  let max=1
  check(!m.resource||r)
  if(r){
   check(canUse(g,i,r)&&r.when==='dice'&&!['cat','blast'].includes(r.op))
   if(r.hands&&!l.selected.includes(r.id)){l.hands+=r.hands;l.selected.push(r.id)}
   if(['many','isabelle','pact'].includes(r.op))max=a.dice.length
   if(['district','localDoom'].includes(r.op))max=value(g,i,r)
   if(r.op==='all'&&ids.length===a.dice.length)max=a.dice.length
   if(r.op==='isabelle')creatures.queue(g,losses(i,1,1,'Custo de rerrolagem'))
   if(r.op==='pact'&&!g.table.some(c=>c.owner===i&&cards[c.key].deck==='pactos'))draw(g,'pactos',i,'Mão')
   use(g,i,r);l.used.push(r.id)
  }else if(g.test||m.cost){
   if(m.cost==='Pistas'){check(p.stats.Pistas>0,'Sem pistas.');p.stats.Pistas--}
   else if(m.cost!=='manual'){
    check(p.focus.includes(m.cost),'Escolha o custo da rerrolagem.')
    p.focus.splice(p.focus.indexOf(m.cost),1)
    if(kit.has(g,i,'Senso de Moda Impecável')||kit.has(g,i,'Ás de Paus'))max=a.dice.length
    else if(kit.has(g,i,'Olhar de Innsmouth'))max=Math.max(1,people[p.hero].sanity-p.stats.Sanidade)
    trigger(g,i,'focusSpent')
   }
  }
  check(ids.length<=max,'Escolha a quantidade de dados indicada na carta.')
  for(const j of ids){
   if(r?.op==='plus'){check(a.dice[j]<6,'Escolha um dado menor que seis.');a.dice[j]++}
   else a.dice[j]=randomInt(1,7)
  }
  score(g)
 }

 function actionName(r){
  if(r.when==='attack')return 'Atacar'
  if(r.when==='evade')return 'Evadir'
  if(r.op==='travel')return 'Mover'
  return r.name
 }
 function spendLoot(g,i,n){
  const p=g.players[i]
  check(Number.isInteger(n)&&n>=0&&p.stats.Espólios>=n,'Espólios insuficientes.')
  p.stats.Espólios-=n
  const witch=list(g,i).find(r=>r.op==='repeat'&&!r.spent)
  if(n&&witch){p.stats.Espólios++;kit.state(g,i,witch).roundUsed=g.round}
 }
 function cast(g,i,m,shield=false){
  const r=get(g,i,m.id),p=g.players[i]
  check(r?.cost&&((shield&&r.op==='shield'&&!r.spent)||(!shield&&r.op!=='shield'&&canUse(g,i,r))),'Feitiço indisponível.')
  const enemy=targets(g,i,r).find(c=>c.id===m.target)
  if(['bind','wither','storm','boost'].includes(r.op))check(enemy,'Escolha um alvo válido.')
  if(!shield&&r.op!=='assist')spend(g,i,actionName(r),r.op==='wither')
  const loot=m.loot??0
  check(loot<=r.cost)
  spendLoot(g,i,loot)
  const cost=r.cost-loot,agnes=p.hero==='agnes-baker',blood=agnes&&m.blood
  use(g,i,r)
  const task={type:'cast',i,id:r.id,op:r.op,target:enemy?.id,bonus:agnes&&(loot||blood)?2:0,alice:!!m.alice,skip:Array.isArray(m.skip)?m.skip:[]}
  ;(g.steps??=[]).unshift(losses(i,blood?cost:0,blood?0:cost,r.name,{noShield:true,spell:true}),task)
  return 'Lançamento de feitiço'
 }
 function continueCast(g,t){
  const {i,op}=t,p=g.players[i],r=get(g,i,t.id)
  if(!r)return
  const enemy=creatures.monsters(g).find(c=>c.id===t.target)
  let mod=t.bonus-Number(['wither','assist','boost','heal'].includes(op))
  if(op==='bind')mod+=creatures.info(g,enemy).evade
  if(op==='storm')mod+=creatures.info(g,enemy).attack
  if(op==='mist')mod+=Math.min(...creatures.engaged(g,i).map(c=>creatures.info(g,c).evade))
  trigger(g,i,'cast')
  const interrupt=['assist','shield','boost'].includes(op)
  if(interrupt){
   // Guarde a rolagem original e seus custos fora da vista dos clientes.
   g.suspended={roll:g.roll??null,liveRoll:g.liveRoll??null,test:g.test??null,steps:g.steps,skip:t.skip}
   g.steps=[]
  }
  roll(g,i,'Conhecimento',mod,'Feitiço',t,r)
  g.roll.extra=t.extra||0
  score(g)
  const name=interrupt?r.name:actionName(r)
  if(name==='Atacar'&&!enemy.exhausted)creatures.setState(enemy,i)
  g.test={i,name,spot:p.spot,id:enemy?.id}
  if(!['Atacar','Evadir'].includes(name))g.test.ability={op,resource:r.id}
 }
 function resumeTest(g,i,hits=0,cancel=false){
  const t=g.test,s=g.suspended
  const {op}=t.ability
  g.test=s.test;g.roll=s.roll;g.liveRoll=s.liveRoll;g.steps.push(...s.steps);g.suspended=null
  if(op==='assist'){
   g.roll.extra=(g.roll.extra||0)+hits;score(g)
  }else if(op==='shield'){
   const harm=s.steps[0]
   harm.damage=Math.max(0,harm.damage-hits)
  }else if(op==='boost'&&!cancel){
   const enemy=creatures.monsters(g).find(c=>c.id===t.id)
   check(enemy,'Alvo removido. Finalize manualmente.')
   if(!enemy.exhausted)creatures.setState(enemy,i)
   roll(g,i,'Força',creatures.info(g,enemy).attack,'Atacar',{skip:s.skip})
   g.roll.extra=hits;score(g)
   g.test={i,name:'Atacar',id:t.id,spot:t.spot}
  }
  return t.name+' · '+(cancel?'encerrado manualmente':hits+' sucesso(s)')
 }
 function resolveAbility(g,i,t,hits,m){
  const p=g.players[i],{op,resource}=t.ability,r=get(g,i,resource)
  const enemy=creatures.monsters(g).find(c=>c.id===t.id)
  check(r,'Recurso removido. Finalize manualmente.')
  if(op==='travel'||op==='portal'){
   const spaces=op==='travel'?creatures.moves(g,i,hits+2).map(x=>x.spot):hits?[...new Set(g.tokens.filter(x=>x.type==='Perdição').map(x=>x.spot))]:[]
   if(spaces.length)creatures.queue(g,{type:'pickMove',i,title:r.name+' · destino',spaces:[...new Set([p.spot,...spaces])]})
   if(op==='travel')trigger(g,i,'moved')
  }else if(hits){
   if(op==='bind'){check(enemy);creatures.setState(enemy,null,true)}
   if(op==='wither'){check(enemy);damageMonster(g,i,enemy,hits)}
   if(op==='heal')heal(g,i,r,m,hits)
   if(op==='gold')p.stats.Dinheiro+=hits
   if(op==='job')p.stats.Dinheiro+=2
   if(op==='bag'){
    const c=kit.state(g,i,r)
    for(const k of c.stored?.splice(0)||[])put(g,k,'Mão',i)
    kit.discard(g,i,r)
   }
  }
  return r.name+' · '+hits+' sucesso(s)'
 }
 function activate(g,i,m){
  const p=g.players[i],r=get(g,i,m.id)
  check(r&&canUse(g,i,r),'Esse efeito não está disponível agora.')
  if(r.cost)return cast(g,i,m)
  const {op,when}=r
  if(when==='dice'){
   if(op==='cat'||op==='blast'){
    if(op==='cat'){g.roll.extra+=2;score(g)}
    else{
     for(const c of creatures.engaged(g,i))damageMonster(g,i,c,5,true)
     if(g.test&&!creatures.monsters(g).some(c=>c.id===g.test.id)){g.test=null;g.liveRoll=null}
    }
    kit.discard(g,i,r)
   }else reroll(g,i,{...m,resource:r.id})
   return r.name+' · '+g.roll.hits+' sucesso(s)'
  }
  if(op==='repeat'){
   const index=p.used.indexOf(m.action)
   check(index>=0)
   p.used[index]=r.name
   return 'Repetição liberada · '+m.action
  }
  if(when==='action')spend(g,i,actionName(r))
  const state=kit.state(g,i,r)
  if(op==='life'||op==='mind')heal(g,i,r,m,1)
  else if(op==='delphinia'){spendLoot(g,i,1);focus(g,i,m,true)}
  else if(op==='serum'){
   restore(g,i,'Vida',99);restore(g,i,'Sanidade',99);focus(g,i,m,true)
   kit.discard(g,i,r)
  }else if(op==='ezra'){
   spendLoot(g,i,2);creatures.queue(g,losses(i,0,1,r.name,{direct:true}));draw(g,'aliados',i,'Mão')
  }else if(op==='job'||op==='bag'){
   g.test={i,name:r.name,spot:p.spot,ability:{op,resource:r.id}}
   roll(g,i,r.skill||'Observação',op==='bag'?-1:0,r.name,m)
  }else if(op==='whisky'||op==='car'){
   if(op==='whisky'){state.horror=r.horror+1;p.stats.Dinheiro+=2}
   else{
    const c=creatures.engaged(g,i).find(c=>c.id===m.target)
    check(c);damageMonster(g,i,c,2);state.damage=r.damage+2
   }
   if(r.san&&state.horror>=r.san||r.hp&&state.damage>=r.hp)kit.discard(g,i,r)
  }else if(op==='club'){
   check(p.stats.Dinheiro>=2,'Dinheiro insuficiente.')
   const n=dice(1)[0];p.stats.Dinheiro+=n-2
   g.log.push({i,text:'Clube Clover · −$2 · +$'+n})
  }else if(op==='ward')remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===p.spot))
  else if(op==='cuffs'){
   const c=creatures.monsters(g).find(c=>c.id===triggered(g,i,'human'))
   damageMonster(g,i,c,creatures.info(g,c).hp)
  }else if(op==='focus')focus(g,i,m)
  else if(op==='restore')restore(g,i,'Sanidade')
  else if(op==='analyse'||op==='statue'){
   if(op==='statue')creatures.queue(g,losses(i,0,1,r.name))
   p.stats.Pistas--;g.track.Pistas++
  }else check(false,'Use a opção no momento indicado.')
  use(g,i,r)
  const event=g.triggers?.[i]?.[when]
  if(event)(event.used??=[]).push(r.id)
  return r.name+' · efeito aplicado'
 }
 function buy(g,i,c,m){
  let price=kit.definition(c.key)?.price
  check(c.zone==='Vitrine'&&price&&g.auto,'Escolha um item da vitrine.')
  if(m.discount){
   const card=get(g,i,m.discount)
   check(card?.when==='shop'&&!card.spent)
   price=Math.ceil(price/2);use(g,i,card)
  }
  check(g.players[i].stats.Dinheiro>=price,'Dinheiro insuficiente.')
  g.players[i].stats.Dinheiro-=price
  return price
 }
 return {trigger,received,clue,focus,heal,damageMonster,view,roll,reroll,cast,continueCast,activate,resolveAbility,buy,spendLoot,resumeTest}
}
