import {funds,pay as spendCash} from './funds.js'
// Os números são IDs físicos do save. O local é o título impresso da seção,
// sem depender da ordem dos espaços do mapa ou da ordem das cartas na pilha.
import {surcharge} from './rumors.js'
const clue={op:'clue'},loot={op:'loot'},horror={op:'horror'}
const money=n=>({op:'money',n})
const deck=name=>({op:'deck',name})
const ally=deck('aliados'),spell=deck('feiticos')
const common={op:'item',trait:'common'},curiosity={op:'item',trait:'curiosity'}
const shop=(item,single=false,half=false,onBuy=false)=>({op:'shop',trait:item.trait,single,half,onBuy})
const heal=(life,mind)=>({op:'heal',life,mind})
const test=(skill,pass,fail=[])=>({op:'test',skill,pass,fail})
const pay=(cost,then,alternative=null)=>({op:'pay',cost,then,alternative})
const cash=(...then)=>pay('Dinheiro',then)
const spoils=(...then)=>pay('Espólios',then)
const delay=(...then)=>pay('Atraso',then)
const lore='Conhecimento',will='Determinação',eye='Observação',talk='Influência',strength='Força'
const payment=[money(3),clue]
const shopClue=item=>shop(item,false,false,true)
const paths=new Map()
function district(locations,entries){
 for(const [id,programs] of Object.entries(entries)){
  paths.set(Number(id),new Map(locations.map((spot,j)=>[spot,programs[j]])))
 }
}
district(['Manicômio de Arkham','Praça da Independência','La Bella Luna'],{
 39610:[[cash(heal(0,2),clue)],[cash(curiosity,clue)],[clue,test(eye,[money(3)])]],
 39608:[[heal(0,2),test(eye,[clue])],[clue,test(will,[curiosity])],[test(talk,payment)]],
 39605:[[clue,cash(heal(0,3))],[shop(curiosity),test(eye,[clue])],[test(eye,payment)]],
 39606:[[cash(heal(0,3),clue)],[clue,shop(common,true)],[money(2),test(eye,[clue])]]
})
district(['Caverna Negra','Armazém','Cemitério'],{
 39918:[[spell,test(will,[clue])],[clue,shop(common)],[money(2),test(will,[clue])]],
 39922:[[clue,test(lore,[spell])],[shopClue(common)],[pay('Atraso',payment,strength)]],
 39923:[[test(lore,[spell,clue])],[clue,shop(common)],[test(strength,payment)]],
 39921:[[test(will,[clue]),delay(spell)],[shopClue(common)],[clue,test(strength,[money('hits')])]]
})
district(['Gazeta de Arkham','Botica de Curiosidades','Estação Ferroviária'],{
 1915:[[spoils(...payment)],[shop(curiosity,true,true,true)],[clue,test(talk,[ally])]],
 1914:[[clue,spoils(money(3))],[shopClue(curiosity)],[test(talk,[ally,clue])]],
 1911:[[clue,spoils(money(3))],[shop(curiosity),test(lore,[clue])],[test(talk,[ally,clue])]],
 1913:[[delay(...payment)],[clue,shop(curiosity)],[test(talk,[ally,clue])]],
 1910:[[money(2),test(eye,[clue])],[clue,shop(curiosity)],[ally,test(talk,[clue])]],
 1912:[[spoils(...payment)],[shop(curiosity),test(eye,[clue])],[clue,test(talk,[ally])]]
})
district(['Docas do Rio','Clube do Tique-Taque','Ilha Não Visitada'],{
 1706:[[common,test(eye,[clue])],[heal(1,1),test(lore,[clue])],[clue,test(will,[curiosity])]],
 1708:[[clue,spoils(money(3))],[pay('Dinheiro',[heal(0,3),clue],talk)],[delay(clue,loot)]],
 1709:[[spoils(...payment)],[clue,cash(heal(0,3))],[test(will,[curiosity,clue])]],
 1707:[[clue,spoils(money(3))],[cash(heal(3,0)),test(eye,[clue])],[test(lore,[curiosity,clue],[horror])]],
 1710:[[spoils(common,clue)],[cash(heal(2,2),clue)],[clue,test(will,[curiosity])]],
 1711:[[pay('Espólios',payment,lore)],[clue,cash(heal(3,0))],[curiosity,test(lore,[clue])]]
})
district(['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma'],{
 39713:[[cash(heal(0,3),clue)],[pay('Espólios',[common,clue],talk)],[clue,cash(heal(3,0))]],
 39715:[[cash(heal(0,3)),test(eye,[clue])],[test(eye,[common,clue])],[clue,cash(heal(3,0))]],
 39712:[[heal(0,2),test(eye,[clue])],[test(eye,[clue])],[heal(2,0),cash(heal(2,0),clue)]],
 39716:[[clue,cash(heal(0,3))],[clue,pay('Espólios',[common],talk)],[cash(heal(3,0)),test(eye,[clue])]]
})
export const section=(tts,spot)=>paths.get(tts)?.get(spot)
const traits={common:'Comum',curiosity:'Curiosidade'}
const costs={Atraso:'Ficar atrasado',Dinheiro:'Gastar $1',Espólios:'Gastar 1 espólio'}
function describe(e){
 switch(e.op){
 case 'clue':return '1 pista'
 case 'money':return e.n==='hits'?'$1 por sucesso':'$'+e.n
 case 'heal':return [e.life&&e.life+' vida',e.mind&&e.mind+' sanidade'].filter(Boolean).join(' e ')
 case 'deck':return e.name==='aliados'?'1 aliado':'1 feitiço'
 case 'item':return '1 item · '+traits[e.trait]
 case 'loot':return '1 espólio'
 case 'horror':return '1 horror'
 }
}
const benefit=steps=>steps.map(describe).join(' + ')
export function encounters({cards,kit,powers,check,draw,shuffle,put,useCard,gain,creatures,people}){
 const card=g=>g.table.find(c=>c.id===g.story.id)
 function start(g,i,id){
  const c=g.table.find(c=>c.id===id&&c.owner===i&&c.encounter)
  const steps=c&&cards[c.key].deck==='eventos'&&section(cards[c.key].tts,c.encounter)
  check(g.auto&&!g.story&&!g.test&&g.phase===2&&g.turn===i&&steps&&(c.walkFrom?kit.walking(g,i)===c:c.encounter===g.players[i].spot),'Evento indisponível neste local.')
  check(!c.manualTest,'Um teste manual já foi iniciado nesta carta.')
  g.liveRoll=null
  g.story={i,id,spot:c.encounter,steps:structuredClone(steps),notes:[],got:false}
  return 'Encontro de evento · '+c.encounter
 }
 function items(g,e){
  return g.table.filter(c=>c.zone==='Vitrine'&&kit.definition(c.key)?.[e.trait])
 }
 function canPay(p,cost){return cost==='Atraso'?!p.stats.Atraso:cost==='Dinheiro'?funds(p)>0:p.stats[cost]>0}
 function prompt(g){
  const {i,steps,spot,notes}=g.story,e=steps[0],p=g.players[i]
  const view={i,spot,notes,op:e.op,id:g.story.id,options:[]}
  if(e.op==='pay'){
   view.title=benefit(e.then)
   if(canPay(p,e.cost))view.options.push(['pay',costs[e.cost]])
   view.options.push(e.alternative?['test','Testar '+e.alternative]:['skip','Recusar'])
  }
  if(e.op==='test'){
   view.title='Teste de '+e.skill
   view.success=benefit(e.pass)
   view.failure=benefit(e.fail)
   view.options.push(['test','Preparar teste'])
  }
  if(e.op==='heal'){
   view.title='Recuperar '+describe(e)
   view.options.push(['self',people[p.hero].name])
   for(const r of kit.list(g,i))if(r.type==='Aliado'&&(e.life&&r.damage||e.mind&&r.horror))view.options.push([r.id,r.name+' · '+r.damage+' dano / '+r.horror+' horror'])
  }
  if(e.op==='item'){
   view.title='Receber um item · '+traits[e.trait]
   view.options.push(['deck','Procurar no baralho'])
   for(const c of items(g,e))view.options.push([c.id,cards[c.key].name+' · vitrine'])
  }
  if(e.op==='shop'){
   view.title='Vitrine · '+traits[e.trait]+(e.half?' · metade do preço':'')
   view.single=e.single;view.onBuy=e.onBuy;view.cash=funds(p)
   view.strike=!!surcharge(g,i)&&!e.tried
   view.discounts=e.half?[]:kit.list(g,i).filter(r=>r.when==='shop'&&!r.spent).map(r=>[r.id,r.name])
   view.items=items(g,e).map(c=>{
    const price=kit.definition(c.key).price+surcharge(g,i)
    return {id:c.id,name:cards[c.key].name,price:e.half?Math.ceil(price/2):price}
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
    useCard(g,s.i,{id:c.id,op:s.got?'discard':'retry'})
   }
  }
  // O histórico público nunca revela a recompensa de uma mão privada.
  g.receipts??={}
  g.receipts[s.i]={spot:s.spot,round:g.round,notes:s.notes,manual}
  g.story=null
  g.log.push({i:s.i,text:manual?'Continuação manual · efeitos já pagos mantidos':s.got?'Encontro concluído · pista recebida':'Sem pista · evento reinserido entre as três primeiras cartas'})
 }
 function advance(g){
  const s=g.story,p=g.players[s.i]
  if(p.defeated||!card(g)){g.story=null;return}
  while(s.steps.length){
   const e=s.steps[0]
   switch(e.op){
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
  while(g.table.filter(c=>c.zone==='Vitrine').length<5&&g.piles.itens.length)draw(g,'itens',g.turn,'Vitrine')
 }
 function shop(g,i,e,m){
  const chosen=m.ids||[],discard=m.discard||[]
  check(Array.isArray(chosen)&&Array.isArray(discard)&&chosen.length<=(e.single?1:5)&&new Set(chosen).size===chosen.length,'Confira a seleção da vitrine.')
  check(!m.discount||!e.half&&chosen.includes(m.discountItem),'Descontos pela metade não se acumulam.')
  check(!discard.length||!chosen.length&&discard.length<=2&&new Set(discard).size===discard.length,'Descarte até dois itens apenas se não comprar.')
  const stock=items(g,e)
  for(const id of chosen){
   const c=stock.find(c=>c.id===id)
   check(c,'Item de outro tipo ou fora da oferta.')
   const price=powers.buy(g,i,c,{discount:id===m.discountItem?m.discount:null},e.half)
   receive(g,i,c);g.story.notes.push(cards[c.key].name+' · −$'+price)
  }
  for(const id of discard){
   const c=g.table.find(x=>x.id===id&&x.zone==='Vitrine')
   check(c,'Escolha somente itens da vitrine.')
   useCard(g,i,{id,op:'discard'})
  }
  refill(g)
  if(e.onBuy&&chosen.length)g.story.steps.unshift(clue)
 }
 function choose(g,i,m){
  const s=g.story
  check(s?.i===i&&!g.test&&!g.question,'Aguarde a resolução do encontro.')
  if(m.a==='storyManual'){finish(g,true);return}
  const p=g.players[i],e=s.steps[0],key=m.value
  check(e&&m.expected===g.revision,'A mesa mudou. Confira as opções atualizadas.')
  if(e.op==='shop'){
   s.steps.shift();shop(g,i,e,m);return 'Encontro · oferta resolvida'
  }
  check(prompt(g).options.some(([k])=>k===key),'Escolha indisponível.')
  if(key==='test'){
   const skill=e.skill||e.alternative
   g.test={i,story:true,name:'Encontro',spot:s.spot}
   powers.roll(g,i,skill,0,'Encontro',m)
   return 'Encontro · teste de '+skill
  }
  s.steps.shift()
  if(e.op==='pay'&&key==='pay'){
   if(e.cost==='Atraso')p.stats.Atraso=1
   if(e.cost==='Espólios')powers.spendLoot(g,i,1)
   if(e.cost==='Dinheiro')spendCash(p,1)
   s.notes.push(costs[e.cost]);s.steps.unshift(...e.then)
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
    const pile=g.piles.itens,j=pile.findIndex(k=>kit.definition(k)[e.trait])
    check(j>=0,'Sem item do tipo pedido no baralho. Confira a vitrine ou resolva manualmente.')
    const rest=pile.splice(0,j)
    const item=put(g,pile.shift(),'Mão',i)
    receive(g,i,item);pile.push(...shuffle(rest));s.notes.push(cards[item.key].name)
   }else{
    const item=items(g,e).find(c=>c.id===key)
    receive(g,i,item);refill(g);s.notes.push(cards[item.key].name)
   }
  }
  return 'Encontro · decisão confirmada'
 }
 function resolve(g,i,m){
  const s=g.story
  check(s?.i===i&&g.test?.story&&g.roll?.i===i)
  if(!m.manual)powers.finishRoll(g,i)
  g.test=null;g.liveRoll=null
  if(m.manual){finish(g,true);return 'Teste assumido pela mesa'}
  const e=s.steps.shift()
  s.hits=g.roll.hits
  s.steps.unshift(...(s.hits?e.pass||e.then:e.fail||[]))
  s.notes.push(g.roll.skill+' · '+s.hits+' sucesso(s)')
  return 'Encontro · '+s.notes.at(-1)
 }
 return {start,advance,choose,resolve,prompt}
}
