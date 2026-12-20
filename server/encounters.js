import {funds,pay as spendCash} from './funds.js'
import {surcharge} from './rumors.js'
import {focusChoices,condition,ready,mark} from './effects.js'
import {headlineResult} from './headlines.js'
import {randomInt} from 'node:crypto'
import {section,clue,bandFor} from './sections.js'
import {expansionSection} from './programs.js'
export {section}
const traits={common:'Comum',curiosity:'Curiosidade'}
const costs={Atraso:'Ficar atrasado',Pistas:'Gastar 1 pista',Pacto:'Receber Pacto Obscuro','Pacto Obscuro':'Receber Pacto Obscuro',Maculado:'Ficar Maculado',Fatigado:'Ficar Fatigado',Horror:'Sofrer 1 horror',Aceitar:'Aceitar'}
const hidden={Maculado:'maculados',Procurado:'procurados','Pacto Obscuro':'pactos'}
function describe(e){
 switch(e.op){
 case 'news':
  if(e.action==='doom')return e.n+' de perdição'
  if(e.action==='spawn')return e.place==='unstable'?'Monstro no espaço instável':'Monstro no seu espaço'
  break
 case 'condition':case 'special':return (e.drop?'Descartar ':'')+e.name
 case 'clueChoice':return 'Fazer aparecer ou analisar uma pista'
 case 'shop':return 'Compra na vitrine'
 case 'remoteTrade':return 'Trocar à distância'
 case 'refresh':return 'Substituir itens da vitrine'
 case 'late':return 'Ficar atrasado'
 case 'exhaustedSpawn':return 'Aparece um monstro exausto no local'
 case 'ride':return e.title||'Carona · até três espaços'
 case 'ward':return e.any?'Remover uma perdição em qualquer espaço':e.other?'Remover uma perdição em outro espaço da vizinhança':'Remover uma perdição na vizinhança'
 case 'cleanse':return 'Remover até '+e.n+(e.n===1?' perdição':' perdições')+' no local'
 case 'focus':return 'Concentração'+(e.over?' acima do limite':'')
 case 'spawnClue':return 'Aparecer uma pista'
 case 'drop':return 'Descartar uma concentração'
 case 'lose':return 'Descartar $'+e.n
 case 'harm':return [e.damage&&e.damage+(e.damage===1?' dano':' danos'),e.horror&&e.horror+(e.horror===1?' horror':' horrores')].filter(Boolean).join(' e ')
 case 'pay':return 'Opção de pagar por '+benefit(e.then)
 case 'clue':return '1 pista'
 case 'money':return e.n==='hits'?'$1 por sucesso':'$'+e.n
 case 'heal':return [e.life&&e.life+' vida',e.mind&&e.mind+' sanidade'].filter(Boolean).join(' e ')
 case 'deck':return e.name==='aliados'?'1 aliado':'1 feitiço'
 case 'item':return '1 item · '+traits[e.trait]+(e.min?' de $'+e.min+' ou mais':e.max?' de até $'+e.max:'')
 case 'loot':return '1 espólio'
 case 'horror':return '1 horror'
 }
}
const benefit=steps=>steps.map(describe).join(' + ')
export function encounters({cards,kit,powers,paper,check,draw,shuffle,put,useCard,gain,creatures,people,event,remove,spots,retire}){
 const card=g=>g.table.find(c=>c.id===g.story.id)
 function amount(g,c){
  if(cards[c.key].deck!=='anomalias')return
  return c.encounterDoom??g.tokens.filter(t=>t.type==='Perdição'&&t.spot===c.encounter).length
 }
 const program=(g,c)=>section(cards[c.key].tts,c.encounter,amount(g,c))??(cards[c.key].extra?expansionSection(cards[c.key].tts,c.encounter.replace(/^Rua (?:com )?(.+) \d+$/,'$1')):undefined)
 function start(g,i,id){
  const c=g.table.find(c=>c.id===id&&c.owner===i&&c.encounter)
  const steps=c&&program(g,c)
  check(g.auto&&!g.story&&!g.test&&(g.phase===2||c?.extraEncounter)&&g.turn===i&&steps&&(c.walkFrom?kit.walking(g,i)===c:c.encounter===g.players[i].spot),'Encontro indisponível neste local.')
  check(!c.manualTest,'Um teste manual já foi iniciado nesta carta.')
  g.liveRoll=null
  const n=amount(g,c)
  const notes=n==null?[]:['Fissura Temporal · '+n+(n===1?' perdição':' perdições')+' no espaço · faixa '+bandFor(cards[c.key].tts,n)]
  g.story={i,id,common:cards[c.key].deck!=='eventos',spot:c.encounter,steps:structuredClone(steps),notes,got:false}
  return 'Encontro · '+c.encounter
 }
 function eligible(k,e){
  const d=kit.definition(k)
  return d?.[e.trait]&&(!e.min||d.price>=e.min)&&(!e.max||d.price<=e.max)
 }
 function items(g,e){
  return g.table.filter(c=>c.zone==='Vitrine'&&eligible(c.key,e))
 }
 function canPay(g,i,cost,n){
  const p=g.players[i]
  const deck=cost==='Pacto'?'pactos':hidden[cost]
  if(deck)return g.piles[deck]?.length&&!g.table.some(c=>c.owner===i&&cards[c.key].deck===deck)
  if(cost==='Fatigado')return p.mood!==cost
  if(cost==='Horror'||cost==='Aceitar')return true
  if(cost==='Atraso')return !p.stats.Atraso
  return cost==='Dinheiro'?funds(p)>=n:p.stats[cost]>=n
 }
 const label=(cost,n)=>cost==='Dinheiro'?'Gastar $'+(n||1):cost==='Espólios'?'Gastar '+(n||1)+(n>1?' espólios':' espólio'):costs[cost]
 const wardOptions=(g,spot)=>[...new Set(g.tokens.filter(t=>t.type==='Perdição'&&spots[t.spot]?.[2]===spots[spot][2]).map(t=>t.spot))]
 const payOptions=e=>Array.isArray(e.cost)?e.cost:[e.cost]
 const amountDue=(e,cost)=>Array.isArray(e.cost)&&cost!=='Dinheiro'?1:e.n||1
 function prompt(g){
  const {i,steps,spot,notes}=g.story,e=steps[0],p=g.players[i]
  const view={i,spot,notes,op:e.op,id:g.story.id,options:[]}
  if(g.story.headline)view.headline=g.story.headline
  if(e.op==='read'){
   view.title=g.story.headline
   view.options=[['read','Resolver manchete']]
  }
  if(e.op==='newsPick'){
   view.title=e.title
   view.options=e.routes.map(([key,label])=>[key,label])
  }
  if(e.op==='pay'){
   view.title=benefit(e.then)||'Pagar a conta ou passar no teste'
   view.failure=benefit(e.fail||[])
   for(const cost of payOptions(e))if(canPay(g,i,cost,amountDue(e,cost)))view.options.push([Array.isArray(e.cost)?cost:'pay',label(cost,amountDue(e,cost))])
   view.options.push(e.alternative?['test','Testar '+e.alternative]:['skip','Recusar'])
  }
  if(e.op==='focus'){
   view.title=e.over?'Concentrar mesmo acima do limite':'Concentrar uma proficiência'
   view.options=focusChoices(g,i,kit,people,{over:e.over})
   if(e.optional)view.options.push(['skip','Passar'])
  }
  if(e.op==='avoid'){
   view.title=e.spell?'Descarte um feitiço ou fique Maculado':'Descarte uma concentração ou faça aparecer um monstro não humano'
   view.options=e.spell?kit.list(g,i).filter(r=>r.type==='Feitiço').map(r=>[r.id,r.name]):[...new Set(p.focus)].map(k=>[k,k])
   view.options.push(['skip',e.spell?'Ficar Maculado':'Fazer aparecer o monstro'])
  }
  if(e.op==='refresh'){
   view.title=(e.eye?'Olho Bom · ':'')+'Substituir até '+e.n+' item(ns) da vitrine'
   view.options=g.table.filter(c=>c.zone==='Vitrine'&&!e.added?.includes(c.id)).map(c=>[c.id,cards[c.key].name])
   view.options.push(['skip','Concluir'])
  }
  if(e.op==='remoteTrade'){
   view.title='Troca à distância · escolha quem receberá o recurso'
   for(const [j,q] of g.players.entries())if(i!==j&&!q.defeated&&(e.target==null||j===e.target)){
    for(const k of ['Dinheiro','Pistas','Espólios'])if(p.stats[k])view.options.push([j+'|'+k,q.name+' · enviar 1 de '+k])
    for(const c of g.table)if(c.owner===i&&['itens','feiticos'].includes(cards[c.key].deck))view.options.push([j+'|'+c.id,q.name+' · enviar '+cards[c.key].name])
   }
   view.options.push(['skip','Encerrar troca'])
  }
  if(e.op==='clueChoice'){
   view.title=describe(e);view.options=[['spawn','Fazer aparecer uma pista']]
   if(p.stats.Pistas)view.options.push(['analyse','Analisar uma pista'])
  }
  if(e.op==='drop'){
   view.title='Descartar uma concentração'
   view.options=[...new Set(p.focus)].map(k=>[k,k])
  }
  if(e.op==='ward'){
   view.title=describe(e);view.options=wardOptions(g,spot).filter(k=>!e.other||k!==spot).map(k=>[k,k])
   if(e.any)view.options=[...new Set(g.tokens.filter(t=>t.type==='Perdição').map(t=>t.spot))].map(k=>[k,k])
  }
  if(e.op==='fruit'){
   view.title='Cesta de frutas · recuperar 2 de vida'
   if(funds(p)>=1)view.options.push(['pay','Comer e pagar $1'])
   view.options.push(['free','Comer sem pagar e ficar amaldiçoado'],['skip','Não comer'])
  }
  if(e.op==='either'){
   view.title='Escolha como continuar';view.options=[['left',e.a],['right',e.b]]
  }
  if(e.op==='sell'){
   view.title='Venda espólios por $2 cada'
   view.options=Array.from({length:p.stats.Espólios+1},(_,n)=>[String(n),n?n+' por $'+2*n:'Passar'])
  }
  if(e.op==='test'){
   view.title='Teste de '+e.skill+(e.mod?(e.mod<0?' −':' +')+Math.abs(e.mod):'')
   view.success=benefit(e.pass)
   view.failure=benefit(e.fail)
   if(e.tiers)view.outcomes=e.tiers.map(benefit)
   if(e.avoid)view.explanation='Sofra '+(e.avoid==='damage'?'3 danos':'3 horrores')+'. Evite 1 por sucesso.'
   view.options.push(['test','Preparar teste'])
  }
  if(e.op==='heal'){
   view.title='Recuperar '+describe(e)
   view.options.push(['self',people[p.hero].name])
   if(!e.self)for(const r of kit.list(g,i))if(r.type==='Aliado'&&(e.life&&r.damage||e.mind&&r.horror))view.options.push([r.id,r.name+' · '+r.damage+' dano / '+r.horror+' horror'])
  }
  if(e.op==='item'){
   view.title='Receber '+describe(e)
   if(g.piles.itens.some(k=>eligible(k,e)))view.options.push(['deck','Procurar no baralho'])
   for(const c of items(g,e))view.options.push([c.id,cards[c.key].name+' · vitrine'])
  }
  if(e.op==='shop'){
   view.title='Vitrine · '+traits[e.trait]+(e.half?' · metade do preço':'')
   view.reputation=e.reputation||0
   view.single=e.single;view.onBuy=e.onBuy;view.cash=funds(p)
   view.strike=!!surcharge(g,i)&&!e.tried
   view.discounts=e.half?[]:kit.list(g,i).filter(r=>r.when==='shop'&&!r.spent).map(r=>[r.id,r.name])
   view.items=items(g,e).map(c=>{
    const price=kit.definition(c.key).price+surcharge(g,i)
    return {id:c.id,name:cards[c.key].name,price:e.half==='floor'?Math.floor(price/2):e.half?Math.ceil(price/2):price}
   })
  }
  return view
 }
 function finish(g,manual=false){
  const s=g.story,c=card(g)
  if(c){
   if(manual&&!s.got)c.manualTest=true
   else{
    if(s.got)c.encounter=null
    useCard(g,s.i,{id:c.id,op:s.got||s.common?'discard':'retry'})
   }
  }
  // O histórico público nunca revela a recompensa de uma mão privada.
  g.receipts??={}
  g.receipts[s.i]={id:s.id,headline:s.headline,spot:s.spot,round:g.round,notes:s.notes,manual}
  g.story=null
  g.log.push({i:s.i,text:manual?'Continuação manual · efeitos já pagos mantidos':s.headline?'Manchete concluída · '+s.headline:s.common?'Encontro concluído · carta ao fundo':s.got?'Encontro concluído · pista recebida':'Sem pista · evento reinserido entre as três primeiras cartas'})
 }
 function advance(g){
  const s=g.story,p=g.players[s.i]
  if(!card(g)){g.story=null;return}
  if(p.defeated){
   if(s.headline){
    if(s.steps[0]?.action==='defeat')paper.step(g,s.steps.shift())
    finish(g)
   }else g.story=null
   return
  }
  while(s.steps.length){
   const e=s.steps[0]
   if(['shop','item'].includes(e.op)&&!e.offered){
    e.offered=true
    const owned=kit.list(g,s.i,false)
    if(e.op==='shop'&&ready(g,s.i,'reputation')&&owned.some(r=>r.tts===44300)){
     s.steps.unshift({op:'newsPick',title:'Bem Conceituado · reduzir o preço de um item?',routes:[
      ['yes','Testar Influência',[{op:'test',skill:'Influência',mod:0,reputation:true,pass:[],fail:[]}]],['skip','Passar',[]]]})
    }
    if(e.trait==='curiosity'&&owned.some(r=>r.tts===62302)&&g.piles.itens.length)s.steps.unshift({op:'refresh',n:1,eye:true})
    if(s.steps[0]!==e)continue
   }
   switch(e.op){
   case 'news':
    s.steps.shift();paper.step(g,e)
    if(g.steps?.length)return
    continue
   case 'focus':case 'drop':case 'ward':case 'item':
    if(prompt(g).options.length)return
    s.notes.push(describe(e)+' · nenhuma opção disponível')
    s.steps.shift();continue
   case 'cleanse':{
    const tokens=g.tokens.filter(t=>t.type==='Perdição'&&t.spot===s.spot).slice(0,e.n)
    for(const token of tokens)remove(g,token)
    s.notes.push('−'+tokens.length+' de perdição · '+s.spot)
    s.steps.shift();continue
   }
   case 'lose':
    e.n=Math.min(e.n,p.stats.Dinheiro);p.stats.Dinheiro-=e.n;break
   case 'late':p.stats.Atraso=1;break
   case 'harm':
    creatures.queue(g,{type:'harm',i:s.i,source:s.headline||'Encontro · '+s.spot,damage:e.damage,horror:e.horror})
    break
   case 'if':{
    const nb=spots[s.spot][2]
    const yes=e.when==='se_vizinhanca_pistas'?kit.clues(g,s.i)>0:e.when==='se_monstros_vizinhanca'?creatures.monsters(g).some(c=>spots[c.spot]?.[2]===nb):!g.tokens.some(t=>t.type==='Perdição'&&t.spot===s.spot)
    s.steps.shift();if(yes)s.steps.unshift(...e.then)
    continue
   }
   case 'extraMyths':
    for(let j=0;j<e.n;j++)(g.afterEffects??=[]).push([{type:'extraMyth',i:s.i}])
    s.steps.shift();continue
   case 'condition':
    if(hidden[e.name]){
     const d=hidden[e.name],held=g.table.find(c=>c.owner===s.i&&cards[c.key].deck===d)
     if(e.drop&&held)useCard(g,s.i,{id:held.id,op:'discard'})
     else if(!e.drop&&!held&&g.piles[d]?.length)draw(g,d,s.i,'Mão')
     else s.notes.push(e.name+' · sem mudança')
     break
    }
    condition(p,e.name,kit.has(g,s.i,'Benção Sombria'));s.notes.push(p.condition||'Sem condição')
    s.steps.shift();continue
   case 'spawnClue':
    s.notes.push(event(g,'clue'));s.steps.shift();continue
   case 'special':{
    const pile=g.piles.especiais,j=pile.findIndex(k=>e.tts?cards[k].tts===e.tts:cards[k].name===e.name)
    if(j===-1){s.notes.push(e.name+' · indisponível');s.steps.shift();continue}
    powers.received(g,put(g,pile.splice(j,1)[0],'Mão',s.i));break
   }
   case 'retire':
    finish(g);g.log.push({i:s.i,text:retire(g,s.i)});return
   case 'exhaustedSpawn':
    s.notes.push(g.piles.monstros.length?draw(g,'monstros',s.i,'Mapa',true,{spot:s.spot,exhausted:true}):'Baralho de monstros vazio')
    s.steps.shift();continue
   case 'ride':{
    const range=e.range??3
    const route={origin:s.spot,ignoreMonsters:!!e.ignoreMonsters}
    const spaces=creatures.moves(g,s.i,range,route).map(m=>m.spot).filter(x=>x!==p.spot)
    if(spaces.length)creatures.queue(g,{type:'pickMove',i:s.i,range,route,title:describe(e)+' ou permaneça onde está',spaces:[p.spot,...spaces]})
    s.steps.shift();if(g.steps?.length)return
    continue
   }
   case 'gamble':{
    const dice=[randomInt(1,7),randomInt(1,7)],total=dice[0]+dice[1]
    const change=[7,11].includes(total)?5:[2,3,12].includes(total)?-Math.min(3,p.stats.Dinheiro):0
    p.stats.Dinheiro+=change
    s.notes.push(dice.join(' + ')+' = '+total+' · '+(change<0?'−':'+')+'$'+Math.abs(change))
    s.steps.shift();continue
   }
   case 'money':if(e.n==='hits')e.n=s.hits;p.stats.Dinheiro+=e.n;break
   case 'loot':p.stats.Espólios++;break
   case 'deck':
    if(!g.piles[e.name].length){
     s.notes.push('Baralho vazio · confira a recompensa manualmente')
     s.steps.shift();continue
    }
    s.notes.push(cards[g.piles[e.name][0]].name)
    draw(g,e.name,s.i,'Mão')
    s.steps.shift();continue
   case 'horror':creatures.queue(g,{type:'harm',i:s.i,source:'Encontro · '+s.spot,damage:0,horror:1});break
   case 'clue':
    if(!g.tokens.some(t=>t.type==='Pista'&&t.spot===cards[card(g).key].nb)){
     s.notes.push('Sem pista disponível na vizinhança · confira a mesa')
     s.steps=[];finish(g,true);return
    }
    gain(g,s.i,card(g));s.got=true;break
   default:return
   }
   s.steps.shift();s.notes.push(describe(e))
   if(g.steps?.length)return
  }
  finish(g)
 }
 function receive(g,i,c){
  c.zone='Mão';c.owner=i;powers.received(g,c)
 }
 function refill(g){
  while(g.table.filter(c=>c.zone==='Vitrine').length<kit.shopSize(g)&&g.piles.itens.length)draw(g,'itens',g.turn,'Vitrine')
 }
 function shop(g,i,e,m){
  const chosen=m.ids||[],discard=m.discard||[]
  check(Array.isArray(chosen)&&Array.isArray(discard)&&chosen.length<=(e.single?1:5)&&new Set(chosen).size===chosen.length,'Confira a seleção da vitrine.')
  check(!m.discount||!e.half&&chosen.includes(m.discountItem),'Descontos pela metade não se acumulam.')
  check(!chosen.length||!e.reputation||!m.preferred||chosen.includes(m.preferred),'Escolha um dos itens comprados para o desconto de Bem Conceituado.')
  check(!discard.length||!chosen.length&&discard.length<=2&&new Set(discard).size===discard.length,'Descarte até dois itens apenas se não comprar.')
  const stock=items(g,e)
  for(const id of chosen){
   const c=stock.find(c=>c.id===id)
   check(c,'Item de outro tipo ou fora da oferta.')
   const price=powers.buy(g,i,c,{discount:id===m.discountItem?m.discount:null},e.half,id===(m.preferred||chosen[0])?e.reputation:0)
   receive(g,i,c);g.story.notes.push(cards[c.key].name+' · −$'+price)
  }
  for(const id of discard){
   const c=g.table.find(x=>x.id===id&&x.zone==='Vitrine')
   check(c,'Escolha somente itens da vitrine.')
   useCard(g,i,{id,op:'discard'})
  }
  refill(g)
  if(e.onBuy&&chosen.length)g.story.steps.unshift(clue)
  if(e.afterPurchase&&chosen.length)g.story.steps.unshift(...e.afterPurchase)
 }
 function choose(g,i,m){
  const s=g.story
  check(s?.i===i&&!g.test&&!g.question,'Aguarde a resolução do encontro.')
  if(m.a==='storyManual'){finish(g,true);return}
  const p=g.players[i],e=s.steps[0],key=m.value,context=s.headline?'Manchete':'Encontro'
  check(e&&m.expected===g.revision,'A mesa mudou. Confira as opções atualizadas.')
  if(e.op==='shop'){
   s.steps.shift();shop(g,i,e,m);return 'Encontro · oferta resolvida'
  }
  check(prompt(g).options.some(([k])=>k===key),'Escolha indisponível.')
  if(key==='test'){
   const skill=e.skill||e.alternative
   if(e.reputation)mark(g,i,'reputation')
   g.test={i,story:true,name:context,spot:s.spot}
   powers.roll(g,i,skill,e.mod||0,context,m)
   return context+' · teste de '+skill
  }
  s.steps.shift()
  if(e.op==='pay'&&key!=='skip'){
   const cost=Array.isArray(e.cost)?key:e.cost
   if(cost==='Atraso')p.stats.Atraso=1
   if(cost==='Espólios')powers.spendLoot(g,i,amountDue(e,cost))
   if(cost==='Horror')creatures.queue(g,{type:'harm',i,damage:0,horror:1,source:context})
   if(cost==='Fatigado')condition(p,cost)
   if(hidden[cost])draw(g,hidden[cost],i,'Mão')
   if(cost==='Dinheiro')spendCash(p,e.n||1)
   if(cost==='Pistas')p.stats.Pistas--
   if(cost==='Pacto')draw(g,'pactos',i,'Mão')
   s.notes.push(label(cost,amountDue(e,cost)));s.steps.unshift(...e.then)
  }
  if(e.op==='pay'&&key==='skip')s.steps.unshift(...(e.fail||[]))
  if(e.op==='avoid'){
   if(key==='skip'&&e.spell)s.steps.unshift({op:'condition',name:'Maculado'})
   else if(key==='skip'){
    const pile=g.piles.monstros,j=pile.findLastIndex(k=>!creatures.info(g,{key:k}).human)
    if(j>=0){pile.push(...pile.splice(j,1));draw(g,'monstros',i,'Mapa',true)}
    else s.notes.push('Nenhum monstro não humano disponível')
   }else if(e.spell)kit.discard(g,i,kit.list(g,i).find(r=>r.id===key))
   else p.focus.splice(p.focus.indexOf(key),1)
  }
  if(e.op==='refresh'&&key!=='skip'){
   useCard(g,i,{id:key,op:'discard'});refill(g)
   if(--e.n)s.steps.unshift({...e,added:[...(e.added||[]),g.table.at(-1)?.id]})
  }
  if(e.op==='remoteTrade'&&key!=='skip'){
   const [target,k]=key.split('|'),j=Number(target)
   if(Object.hasOwn(p.stats,k)){p.stats[k]--;g.players[j].stats[k]++}
   else useCard(g,i,{id:k,op:'give',player:j})
   s.steps.unshift({...e,target:j})
  }
  if(e.op==='clueChoice'){
   if(key==='analyse'){p.stats.Pistas--;g.track.Pistas++}
   else s.steps.unshift({op:'spawnClue'})
  }
  if(e.op==='fruit'&&key!=='skip'){
   powers.restore(g,i,'Vida',2)
   s.notes.push('Fruta · recuperar 2 de vida')
   if(key==='pay'){spendCash(p,1);s.notes.push('−$1')}
   else s.steps.unshift({op:'condition',name:'Amaldiçoado'})
  }
  if(e.op==='newsPick')s.steps.unshift(...e.routes.find(([id])=>id===key)[2])
  if(e.op==='either')s.steps.unshift(...e[key])
  if(e.op==='focus'&&key!=='skip'){
   const [skill,drop]=key.split('|')
   powers.focus(g,i,{key:skill,drop},e.over);s.notes.push('Concentração · '+skill)
  }
  if(e.op==='drop'){p.focus.splice(p.focus.indexOf(key),1);s.notes.push('Descartou '+key)}
  if(e.op==='ward'){
   remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===key))
   s.notes.push('−1 perdição · '+key)
  }
  if(e.op==='sell'){
   const n=Number(key)
   powers.spendLoot(g,i,n);p.stats.Dinheiro+=n*2;s.notes.push(n+' espólio(s) por $'+n*2)
  }
  if(e.op==='heal'){
   if(key==='self'){
    if(e.life)powers.restore(g,i,'Vida',e.life)
    if(e.mind)powers.restore(g,i,'Sanidade',e.mind)
   }else{
    const r=kit.list(g,i).find(r=>r.id===key),state=kit.state(g,i,r)
    state.damage=Math.max(0,r.damage-e.life);state.horror=Math.max(0,r.horror-e.mind)
   }
   s.notes.push(describe(e))
  }
  if(e.op==='item'){
   if(key==='deck'){
    const pile=g.piles.itens,j=pile.findIndex(k=>eligible(k,e))
    check(j>=0,'Sem item do tipo pedido no baralho. Confira a vitrine ou resolva manualmente.')
    const rest=pile.splice(0,j)
    const item=put(g,pile.shift(),'Mão',i)
    receive(g,i,item);pile.push(...shuffle(rest));s.notes.push(cards[item.key].name)
   }else{
    const item=items(g,e).find(c=>c.id===key)
    receive(g,i,item);refill(g);s.notes.push(cards[item.key].name)
   }
  }
  return context+' · decisão confirmada'
 }
 function resolve(g,i,m){
  const s=g.story
  check(s?.i===i&&g.test?.story&&g.roll?.i===i)
  if(!m.manual)powers.finishRoll(g,i)
  g.test=null;g.liveRoll=null
  if(m.manual){finish(g,true);return 'Teste assumido pela mesa'}
  const e=s.steps.shift()
  if(e.reputation){
   s.steps[0].reputation=g.roll.hits
   s.notes.push('Bem Conceituado · '+g.roll.hits+' sucesso(s)')
   return s.notes.at(-1)
  }
  s.hits=g.roll.hits
  const effects=e.tiers||e.avoid?headlineResult(e,s.hits):s.hits?e.pass||e.then:e.fail||[]
  s.steps.unshift(...effects)
  s.notes.push(g.roll.skill+' · '+s.hits+' sucesso(s)')
  return (s.headline?'Manchete':'Encontro')+' · '+s.notes.at(-1)
 }
 return {start,advance,choose,resolve,prompt,program}
}
