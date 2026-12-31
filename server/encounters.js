import {funds,pay as spendCash} from './funds.js'
import {surcharge} from './rumors.js'
import {focusChoices,condition,ready,mark,emit} from './effects.js'
import {headlineResult,appliesAfterDefeat} from './headlines.js'
import {randomInt} from './random.js'
import {section,clue,bandFor} from './sections.js'
import {expansionSection,sectionText} from './programs.js'
import {encounterActions,portrait,outcome} from './encounter-actions.js'
import {scenarioSpec,districtOf,onBanquetAdoradorCard,isSanfordEncounter,triggerSanford,silenceDeviceAfterEncounter,onDeadPhylacteryCard,onKeyElderCard,onIthaqua94AfterEncounter,onPale87AfterEncounter,onEchoesAfterEncounter} from './scenario.js'
import {recordEncounter} from './metrics.js'
export {section}
const traits={common:'Comum',curiosity:'Curiosidade',tome:'Tomo'}
const costs={Atraso:'Ficar atrasado',Pistas:'Gastar 1 pista',Pacto:'Receber Pacto Obscuro','Pacto Obscuro':'Receber Pacto Obscuro',Maculado:'Ficar Maculado',Fatigado:'Ficar Fatigado',Horror:'Sofrer horror',Dano:'Sofrer dano','Atraso+Maculado':'Ficar atrasado e Maculado',Aceitar:'Aceitar'}
const hidden={Maculado:'maculados',Procurado:'procurados','Pacto Obscuro':'pactos'}
function describe(e){
 switch(e.op){
 case 'news':
  if(e.action==='doom')return e.n+' de perdição'
  if(e.action==='spawn')return e.place==='unstable'?'Monstro no espaço instável':e.place==='printed'?'Fazer aparecer um monstro':'Monstro no seu espaço'
  break
 case 'condition':case 'special':return (e.drop?'Descartar ':'')+e.name
 case 'clueChoice':return 'Fazer aparecer ou analisar uma pista'
 case 'shop':return 'Compra na vitrine'
 case 'remoteTrade':return 'Trocar à distância'
 case 'refresh':return 'Substituir itens da vitrine'
 case 'late':return 'Ficar atrasado'
 case 'exhaustedSpawn':return 'Aparece um monstro exausto no local'
 case 'ride':return e.title||'Carona · até três espaços'
 case 'gamble':return e.mode==='iguais'?'Apostar (3 dados)':e.mode==='impares'?'Apostar (4 dados)':e.mode==='descartar_e_rolar'?'Descartar $'+(e.cost??2)+' e rolar 1 dado':'Apostar (2 dados)'
 case 'ward':return e.any?'Remover uma perdição em qualquer espaço':e.other?'Remover uma perdição em outro espaço da vizinhança':'Remover uma perdição na vizinhança'
 case 'wardDistinct':return 'Remover 1 perdição de até '+(e.n||2)+' espaços distintos'
 case 'wardOneSpace':return 'Remover até '+(e.n||3)+' perdições de um único espaço'
 case 'horrorForDoom':return 'Sofrer até '+(e.max||2)+' horrores para remover igual perdição'
 case 'cleanse':return 'Remover até '+e.n+(e.n===1?' perdição':' perdições')+' no local'
 case 'focus':return 'Concentração'+(e.only?' · '+e.only:'')+(e.over?' acima do limite':'')
 case 'focusAll':return 'Concentrar em todas as proficiências'
 case 'spawnClue':return 'Aparecer uma pista'
 case 'boardClue':return '+1 pista na ficha do cenário'
 case 'analyseOptional':return 'Analisar 1 pista'
 case 'extraMyths':return 'Comprar '+(e.n||1)+' ficha(s) extra(s) do Mito'
 case 'drop':return 'Descartar uma concentração'
 case 'lose':return 'Descartar $'+e.n
 case 'harm':return [e.damage&&e.damage+(e.damage===1?' dano':' danos'),e.horror&&e.horror+(e.horror===1?' horror':' horrores')].filter(Boolean).join(' e ')
 case 'pay':return 'Opção de pagar por '+benefit(e.then)
 case 'payOrOtherFatigue':return 'Gastar 1 espólio ou fatigar outro investigador'
 case 'clue':return '1 pista'
 case 'money':return e.n==='hits'?'$1 por sucesso':'$'+e.n
 case 'heal':return [e.life&&e.life+' vida',e.mind&&e.mind+' sanidade'].filter(Boolean).join(' e ')
 case 'healAll':return (e.space?'Cada investigador e aliado no espaço recupera ':'Você e aliados recuperam ')+[e.life&&e.life+' vida',e.mind&&e.mind+' sanidade'].filter(Boolean).join(' e ')
 case 'deck':return e.name==='aliados'?'1 aliado':'1 feitiço'
 case 'item':return '1 item · '+traits[e.trait]+(e.min?' de $'+e.min+' ou mais':e.max?' de até $'+e.max:'')
 case 'spellOffer':return 'Revelar '+(e.count==='hits'?'feitiços por sucesso':e.count+' feitiço(s)')
 case 'spellTop':return 'Colocar 1 feitiço restante no topo do baralho'
 case 'moveAny':return 'Mover-se para qualquer espaço'+(e.cleanseAfter?' e remover 1 perdição':'')
 case 'moveAnyPlayer':return e.other?'Outro investigador pode mover 1 espaço':'Qualquer investigador pode mover 1 espaço'
 case 'exhaustAny':return 'Exaurir um monstro no mapa'
 case 'loot':return '1 espólio'
 case 'spendLoot':return 'Descartar 1 espólio'
 case 'discardTerror':return 'Descartar '+(e.n||1)+' terror(es)'
 case 'placeDoom':return 'Colocar 1 perdição no espaço'
 case 'spreadDoom':return 'Espalhar perdição'
 case 'shiftDoom':return 'Mover 1 perdição para o cenário'
 case 'spawnNonHuman':return 'Fazer aparecer um monstro não humano'
 case 'travelMove':return e.title||'Mover 1 espaço ou outra rota do mesmo tipo'
 case 'discardAsset':return 'Descartar 1 '+(e.category||'aliado')
 case 'horror':return '1 horror'
 }
}
const benefit=steps=>steps.map(describe).join(' + ')
const actions=encounterActions({describe})
// Quem comprou o encontro o resolve, mesmo que outra pessoa segure a carta para ler.
export const resolver=c=>c.encounterSeat??c.owner
export function encounters({cards,kit,powers,paper,check,draw,shuffle,put,useCard,gain,creatures,people,event,doom,remove,spots,retire}){
 const card=g=>g.table.find(c=>c.id===g.story.id)
 function amount(g,c){
  const deck=cards[c.key].deck
  if(deck==='terrores')return c.encounterTerror??g.tokens.filter(t=>t.type==='Terror'&&t.spot===c.terrorNb).length
  if(deck!=='anomalias')return
  return c.encounterDoom??g.tokens.filter(t=>t.type==='Perdição'&&t.spot===c.encounter).length
 }
 const heading=(g,c)=>{
  const meta=creatures.map(g).travelMeta?.[c.encounter]
  return meta?meta.title:c.encounter.replace(/^Rua (?:com )?(.+) \d+$/,'$1')
 }
 const program=(g,c)=>section(cards[c.key].tts,c.encounter,amount(g,c))??expansionSection(cards[c.key].tts,heading(g,c),amount(g,c))
 const text=(g,c)=>sectionText(cards[c.key].tts,heading(g,c),amount(g,c))
 const inPlace=(g,i,c)=>c.walkFrom?g.phase===2&&g.turn===i&&c.walkTurn===g.turnId&&c.walkFrom===g.players[i].spot:c.encounter===g.players[i].spot
 // Dados que o teste terá agora, já com ficha, condições e bens automáticos.
 function pool(g,i,skill,mod){
  try{powers.roll({...g,preview:true,test:null},i,skill,mod,'Encontro',{})}catch(e){if(e.plan)return e.plan.count}
 }
 const context=(g,i,rolled)=>{
  const p=g.players[i]
  return {rolled,pool:(skill,mod)=>pool(g,i,skill,mod),have:{money:funds(p),loot:p.stats.Espólios,focus:p.focus.length,late:!!p.stats.Atraso}}
 }
 // Um teste avulso feito com a carta aberta conta como o teste do encontro quando é o mesmo teste.
 function manualResult(g,i,c){
  const r=c.manualRoll
  return r&&g.roll?.i===i&&g.roll.sequence>=r.sequence?{skill:r.skill,mod:r.mod,hits:g.roll.hits}:null
 }
 const sameTest=(rolled,e)=>!!rolled&&!e.reputation&&!e.tiers&&!e.avoid&&rolled.skill===(e.skill||e.alternative)&&(rolled.mod||0)===(e.mod||0)
 // Encontro que este assento ainda precisa resolver, esteja a carta com quem estiver.
 function pending(g,i){
  if(!g.auto||g.phase!==2||g.turn!==i||g.players[i].defeated)return
  return g.table.find(c=>c.encounter&&resolver(c)===i&&inPlace(g,i,c)&&program(g,c))
 }
 function summary(g,i){
  const c=pending(g,i)
  if(!c)return null
  const base={id:c.id,spot:c.encounter,holder:c.owner,name:cards[c.key].name,event:cards[c.key].deck==='eventos'}
  if(isSanfordEncounter(g,c,c.encounter,cards))return {...base,title:c.encounter,text:text(g,c)?.text||'',notes:[],actions:[{label:'Resolver o encontro em '+c.encounter,main:true}]}
  const steps=structuredClone(c.resume?.steps||program(g,c)),rolled=c.resume?.rolled||manualResult(g,i,c)
  const story={i,id:c.id,spot:c.encounter,steps,notes:[],rolled}
  const options=steps.length?prompt({...g,story},true).options:[]
  const printed=text(g,c)
  const {success:gain,failure:loss}=trial(steps[0])
  return {...base,title:printed?.title||c.encounter,text:c.resume?.text||printed?.text||'',notes:c.resume?.notes||[],resumed:!!c.resume,
   first:steps[0]?.op||null,actions:actions.opening(steps,options,context(g,i,rolled)),...(gain?{gain,loss}:{})}
 }
 // O que o teste vale, para mostrar ao lado dos dados.
 const trial=e=>!e||e.op!=='test'&&!e.alternative||e.tiers||e.avoid?{}:{success:actions.sentence(e.pass||e.then||[])||'Nada acontece',failure:actions.sentence(e.fail||[])||'Nada acontece'}
 function start(g,i,id){
  const c=g.table.find(c=>c.id===id&&resolver(c)===i&&c.encounter)
  if(c&&isSanfordEncounter(g,c,c.encounter,cards)){
   return triggerSanford(g,i,c,{cards,creatures,useCard})
  }
  const steps=c&&program(g,c)
  check(g.auto&&!g.story&&!g.test&&(g.phase===2||c?.extraEncounter)&&g.turn===i&&steps&&inPlace(g,i,c),'Encontro indisponível neste local.')
  if(c.owner!==i){c.owner=i;c.zone='Mão'}
  if(c.manualRoll&&g.liveRoll&&g.roll?.i===i)powers.finishRoll(g,i)
  const rolled=manualResult(g,i,c),resume=c.resume
  delete c.manualRoll;delete c.manualTest;delete c.resume
  g.liveRoll=null
  const n=amount(g,c)
  const isTerror=cards[c.key].deck==='terrores'
  const deckName=isTerror?(scenarioSpec(g).terrorDeck||'Terror'):(scenarioSpec(g).anomalyDeck||'Anomalia')
  const notes=n==null?[]:[deckName+' · '+n+(isTerror?(n===1?' terror':' terrores')+' na vizinhança':(n===1?' perdição':' perdições')+' no espaço')]
  g.story={i,id,common:cards[c.key].deck!=='eventos',terror:isTerror,terrorNb:c.terrorNb||null,spot:c.encounter,steps:structuredClone(steps),notes,got:false,passedTest:false,text:text(g,c)?.text||'',before:portrait(g,i,cards,kit,c.id),...(rolled?{rolled}:{}),...(resume||{})}
  return (isTerror?'Terror · ':'Encontro · ')+c.encounter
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
  if(cost==='Atraso+Maculado')return !p.stats.Atraso&&canPay(g,i,'Maculado',1)
  if(cost.startsWith('Descartar:')){
   const cat=cost.slice(10).toLowerCase()
   return kit.list(g,i).some(r=>r.type.toLowerCase()===(cat==='aliado'?'aliado':cat))
  }
  if(cost==='Concentração')return p.focus.length>=n
  const deck=cost==='Pacto'?'pactos':hidden[cost]
  if(deck)return g.piles[deck]?.length&&!g.table.some(c=>c.owner===i&&cards[c.key].deck===deck)
  if(cost==='Fatigado')return p.mood!==cost
  if(cost==='Horror'||cost==='Dano'||cost==='Aceitar'||cost==='Amaldiçoado'||cost==='Maculado'||cost==='Abençoado')return true
  if(cost==='Atraso')return !p.stats.Atraso
  return cost==='Dinheiro'?funds(p)>=n:p.stats[cost]>=n
 }
 const label=(cost,n)=>cost==='Horror'?'Sofrer '+(n||1)+(n>1?' horrores':' horror'):cost==='Dano'?'Sofrer '+(n||1)+(n>1?' danos':' dano'):cost.startsWith('Descartar:')?'Descartar '+cost.slice(10):cost==='Concentração'?'Gastar '+n+' concentração':cost==='Dinheiro'?'Gastar $'+(n||1):cost==='Espólios'?'Gastar '+(n||1)+(n>1?' espólios':' espólio'):(costs[cost]||('Receber '+cost))
 const wardOptions=(g,spot)=>{const mctx=creatures.map(g),targetNb=districtOf(spot,mctx);return [...new Set(g.tokens.filter(t=>t.type==='Perdição'&&districtOf(t.spot,mctx)===targetNb).map(t=>t.spot))]}
 const payOptions=e=>Array.isArray(e.cost)?e.cost:[e.cost]
 const amountDue=(e,cost)=>Array.isArray(e.cost)&&cost!=='Dinheiro'?1:e.n||1
 const spellPrice=(k,half)=>{const p=kit.definition(k)?.price||0;return half==='floor'?Math.floor(p/2):half?Math.ceil(p/2):p}
 const spellPreview=(keys,half)=>keys.map(k=>({id:'spell:'+k,key:k,side:'front',name:cards[k].name,price:spellPrice(k,half),hint:kit.definition(k)?.hint||''}))
 function releaseSpells(g,s){
  for(const st of s?.steps||[]){
   if(['spellOffer','spellTop'].includes(st.op)&&st.keys?.length){
    g.piles.feiticos.push(...st.keys)
    delete st.keys
   }
  }
 }
 function prompt(g,bare=false){
  const {i,steps,spot,notes,rolled}=g.story,e=steps[0],p=g.players[i]
  if(!e&&g.story.waitForReader)return {i,spot,notes,id:g.story.id,text:g.story.text,op:'readEnd',changes:g.story.before?outcome(g.story.before,portrait(g,i,cards,kit,g.story.id)):[],options:[['readEnd','Leitura finalizada']]}
  const same=['test','pay'].includes(e.op)&&sameTest(rolled,e)
  const testing=()=>same?rolled.asked?[['passed','Passei'],['failed','Falhei']]:[['rolled','Usar o resultado']]:null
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
   view.title=benefit(e.then)||(e.fail?.length?'Evitar: '+benefit(e.fail):'Pagar a conta ou passar no teste')
   view.failure=benefit(e.fail||[])
   for(const cost of payOptions(e))if(canPay(g,i,cost,amountDue(e,cost)))view.options.push([Array.isArray(e.cost)?cost:'pay',label(cost,amountDue(e,cost))])
   view.options.push(...(e.alternative?testing()||[['test','Testar '+e.alternative]]:[['skip','Recusar']]))
  }
  if(e.op==='focus'){
   view.title=e.over?'Concentrar mesmo acima do limite':'Concentrar uma proficiência'
   view.options=focusChoices(g,i,kit,people,{only:e.only,over:e.over})
   if(e.optional)view.options.push(['skip','Passar'])
  }
  if(e.op==='analyseOptional'){
   view.title='Analisar uma pista?'
   view.options=[['yes','Analisar 1 pista'],['skip','Passar']]
  }
  if(e.op==='wardDistinct'){
   const used=new Set(e.used||[])
   view.title=describe(e)+' ('+used.size+'/'+(e.n||2)+')'
   view.options=[...new Set(g.tokens.filter(t=>t.type==='Perdição'&&!used.has(t.spot)).map(t=>t.spot))].map(k=>[k,k])
   view.options.push(['skip',used.size?'Concluir':'Passar'])
  }
  if(e.op==='wardOneSpace'){
   view.title=describe(e)
   view.options=[...new Set(g.tokens.filter(t=>t.type==='Perdição').map(t=>t.spot))].map(k=>[k,k+' ('+g.tokens.filter(t=>t.type==='Perdição'&&t.spot===k).length+')'])
  }
  if(e.op==='horrorForDoom'){
   const cap=Math.min(e.max||2,g.tokens.filter(t=>t.type==='Perdição'&&t.spot===spot).length)
   view.title='Sofrer horror para remover perdição em '+spot
   view.options=Array.from({length:cap+1},(_,n)=>[String(n),n?n+(n===1?' horror → remover 1 perdição':' horrores → remover '+n+' perdições'):'Não sofrer horror'])
  }
  if(e.op==='moveAny'){
   view.title=describe(e)
   const mctx=creatures.map(g),closed=creatures.closedSpot(g)
   view.options=Object.keys(mctx.spots).filter(sp=>creatures.isSpace(sp,g)&&sp!==closed&&mctx.spots[sp][2]!=='futuro').map(sp=>[sp,sp])
  }
  if(e.op==='moveAnyPlayer'){
   view.title=describe(e)
   view.options=g.players.flatMap((q,j)=>!q.defeated&&!(e.other&&j===i)?[[String(j),q.name+' · '+q.spot]]:[])
   view.options.push(['skip','Ninguém se move'])
  }
  if(e.op==='exhaustAny'){
   view.title=describe(e)
   view.options=creatures.monsters(g).filter(c=>c.spot&&creatures.exhaustible(c)).map(c=>[c.id,creatures.displayName(c)+' · '+c.spot])
  }
  if(e.op==='payOrOtherFatigue'){
   view.title='Gastar 1 espólio ou escolher outro investigador para ficar Fatigado'
   if(p.stats.Espólios>0)view.options.push(['loot','Gastar 1 espólio'])
   for(const [j,q] of g.players.entries())if(j!==i&&!q.defeated&&q.mood!=='Fatigado')view.options.push(['fat:'+j,q.name+' fica Fatigado'])
   view.options.push(['skip','Recusar'])
  }
  if(e.op==='spellOffer'){
   const keys=e.keys||[]
   view.revealedSpells=spellPreview(keys,e.half)
   if(e.mode==='buy'){
    view.op='spellShop'
    view.title='Feitiços revelados'+(e.half?' · metade do preço':'')
    view.single=!!e.single;view.cash=funds(p)
    view.altCost=e.altCost==='Fatigado'&&p.mood!=='Fatigado'?'Fatigado':null
    view.items=view.revealedSpells.map(sp=>({id:sp.key,cardId:sp.id,name:sp.name,price:sp.price,hint:sp.hint}))
   }else{
    const due=e.n||1
    const affordable=e.mode!=='cost'||canPay(g,i,e.cost,due)
    view.title=e.mode==='cost'?'Feitiços revelados · '+label(e.cost,due):'Escolha um feitiço revelado'
    if(affordable)for(const sp of view.revealedSpells)view.options.push([sp.key,'Receber '+sp.name])
    if(e.topOrBottomOnSkip)view.options.push(['skipTop','Recusar e devolver ao topo'],['skipBottom','Recusar e devolver ao fundo'])
    else view.options.push(['skip','Passar'])
   }
  }
  if(e.op==='spellTop'){
   view.revealedSpells=spellPreview(e.keys||[],false)
   view.title='Coloque 1 feitiço restante no topo (os demais vão ao fundo)'
   view.options=(e.keys||[]).map(k=>[k,'Topo · '+cards[k].name])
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
   if(e.optional&&view.options.length)view.options.push(['skip','Não remover'])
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
   view.options.push(...(testing()||[['test','Preparar teste']]))
  }
  if(e.op==='heal'){
   view.title='Recuperar '+describe(e)
   view.options.push(['self',people[p.hero].name])
   if(!e.self)for(const r of kit.list(g,i))if(r.type==='Aliado'&&(e.life&&r.damage||e.mind&&r.horror))view.options.push([r.id,r.name+' · '+r.damage+' dano / '+r.horror+' horror'])
   if(e.optional)view.options.push(['skip','Não recuperar'])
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
  if(bare)return view
  if(g.story.text)view.text=g.story.text
  view.actions=actions.buttons(e,view.options,context(g,i,rolled))
  if(!g.story.headline)Object.assign(view,trial(e).success?{gain:trial(e).success,loss:trial(e).failure}:{})
  if(rolled&&!same&&['test','pay'].includes(e.op)&&(e.skill||e.alternative))view.warning='O teste avulso de '+rolled.skill+(rolled.mod?' com modificador '+rolled.mod:'')+' não é o que este encontro pede.'
  return view
 }
 function finish(g,manual=false){
  const s=g.story,c=card(g)
  releaseSpells(g,s)
  if(c&&!manual)c._encRecorded=true
  recordEncounter(g,s.i,s.terror?'Baralho de Terrores':(c?cards[c.key]?.deck||s.spot:s.spot),{headline:!!s.headline,manual})
  let banquetNote=null
  if(c){
   if(manual&&!s.got){
    c.manualTest=true
    // Guarda o ponto exato: o encontro pode ser retomado sem repetir custo ou ganho.
    if(!s.headline)c.resume={steps:s.steps,notes:s.notes,passedTest:s.passedTest,before:s.before,text:s.text,...(s.hits!=null?{hits:s.hits}:{}),...(s.rolled?{rolled:s.rolled}:{})}
   }
   else if(s.terror){
    g.table.splice(g.table.indexOf(c),1)
    g.piles.terrores.push(c.key)
    g.players[s.i].terrorDone=true
    g.players[s.i].encounter=false
    banquetNote='Encontro de Terror resolvido · carta devolvida ao fundo do baralho de terrores (encontro normal liberado)'
   }else{
    banquetNote=onBanquetAdoradorCard(g,s.i,c,{cards,put,creatures})
     ||onDeadPhylacteryCard(g,s.i,c,{cards,creatures,put})
     ||onKeyElderCard(g,s.i,c,{cards,put,shuffle})
    if(!banquetNote){
     if(s.got)c.encounter=null
     useCard(g,s.i,{id:c.id,op:s.got||s.common?'discard':'retry'})
    }
   }
  }
  // O histórico público nunca revela a recompensa de uma mão privada.
  g.receipts??={}
  g.receipts[s.i]={id:s.id,headline:s.headline,spot:s.spot,round:g.round,notes:banquetNote?[...s.notes,banquetNote]:s.notes,manual,...(s.before?{changes:outcome(s.before,portrait(g,s.i,cards,kit,s.id))}:{})}
  g.story=null
  if(!s.headline&&!manual&&!s.terror){
   silenceDeviceAfterEncounter(g,s.i,s.spot,cards,creatures)
   onIthaqua94AfterEncounter(g,s.i,s.spot,cards)
   if(s.passedTest)onPale87AfterEncounter(g,s.i,s.spot,cards,creatures)
   onEchoesAfterEncounter(g,s.i,s.spot,cards,creatures.map(g))
  }
  g.log.push({i:s.i,text:banquetNote||(manual?'Continuação manual · efeitos já pagos mantidos':s.headline?'Manchete concluída · '+s.headline:s.common?'Encontro concluído · carta ao fundo':s.got?'Encontro concluído · pista recebida':'Sem pista · evento reinserido entre as três primeiras cartas')})
 }
 function advance(g){
  const s=g.story,p=g.players[s.i]
  if(!card(g)){g.story=null;return}
  if(p.defeated&&!s.headline){
   releaseSpells(g,s)
   g.story=null
   return
  }
  while(s.steps.length){
   const e=s.steps[0]
   if(p.defeated&&!appliesAfterDefeat(e)){
    s.steps.shift()
    if(e.op==='test'){
     s.notes.push('Investigador derrotado · sem teste, zero sucessos')
     const consequences=e.tiers||e.avoid?headlineResult(e,0):e.fail||[]
     s.steps.unshift(...consequences)
    }
    continue
   }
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
   case 'focus':case 'drop':case 'ward':case 'item':case 'wardOneSpace':case 'exhaustAny':
    if(prompt(g).options.length)return
    s.notes.push(describe(e)+' · nenhuma opção disponível')
    s.steps.shift();continue
   case 'wardDistinct':{
    const used=new Set(e.used||[])
    if((used.size<(e.n||2))&&g.tokens.some(t=>t.type==='Perdição'&&!used.has(t.spot)))return
    if(!used.size)s.notes.push(describe(e)+' · nenhuma perdição disponível')
    s.steps.shift();continue
   }
   case 'horrorForDoom':{
    const cap=Math.min(e.max||2,g.tokens.filter(t=>t.type==='Perdição'&&t.spot===s.spot).length)
    if(cap>0)return
    s.notes.push(describe(e)+' · nenhuma perdição neste espaço')
    s.steps.shift();continue
   }
   case 'analyseOptional':
    if(p.stats.Pistas>0)return
    s.notes.push('Analisar pista · sem pistas em posse')
    s.steps.shift();continue
   case 'moveAny':case 'moveAnyPlayer':case 'payOrOtherFatigue':
    return
   case 'spellOffer':{
    if(!e.keys){
     const n=e.count==='hits'?(s.hits||0):(e.count||1)
     if(n<=0||!g.piles.feiticos.length){
      s.notes.push(n<=0?'Nenhum feitiço revelado':'Baralho de feitiços vazio')
      s.steps.shift();continue
     }
     e.keys=g.piles.feiticos.splice(0,n)
    }
    return
   }
   case 'spellTop':{
    if((e.keys||[]).length>1)return
    if(e.keys?.length)g.piles.feiticos.push(...e.keys.splice(0))
    s.steps.shift();continue
   }
   case 'focusAll':{
    const max=1+Number(kit.has(g,s.i,'Superar Todas as Adversidades'))+Number(kit.has(g,s.i,'Miles Crown'))
    for(const skill of Object.keys(people[p.hero].skills)){
     while(p.focus.filter(k=>k===skill).length<max)p.focus.push(skill)
    }
    break
   }
   case 'healAll':{
    const targets=e.space?g.players.map((_,j)=>j).filter(j=>!g.players[j].defeated&&g.players[j].spot===s.spot):[s.i]
    for(const j of targets){
     if(e.life)powers.restore(g,j,'Vida',e.life)
     if(e.mind)powers.restore(g,j,'Sanidade',e.mind)
     for(const r of kit.list(g,j,false))if(r.type==='Aliado'){
      const st=kit.state(g,j,r)
      if(e.life&&r.damage)st.damage=Math.max(0,r.damage-e.life)
      if(e.mind&&r.horror)st.horror=Math.max(0,r.horror-e.mind)
     }
    }
    break
   }
   case 'boardClue':powers.sheetClue(g,s.i);break
   case 'cleanse':{
    s.notes.push('−'+powers.cleanse(g,s.i,s.spot,e.n)+' de perdição · '+s.spot)
    s.steps.shift();continue
   }
   case 'lose':
    e.n=Math.min(e.n,p.stats.Dinheiro);p.stats.Dinheiro-=e.n;break
   case 'late':p.stats.Atraso=1;break
   case 'harm':
    if(e.allyOnly){
     creatures.queue(g,{type:'allyTargetHarm',i:s.i,spot:s.spot,scope:e.allyOnly,source:s.headline||'Encontro · '+s.spot,damage:e.damage,horror:e.horror})
     break
    }
    creatures.queue(g,{type:'harm',i:s.i,source:s.headline||'Encontro · '+s.spot,damage:e.damage,horror:e.horror,direct:!!e.direct,...(e.mustAlly?{mustAlly:true}:{})})
    break
   case 'spendLoot':
    if(p.stats.Espólios>0)powers.spendLoot(g,s.i,1)
    break
   case 'discardTerror':{
    const mctx=creatures.map(g),nb=s.terrorNb||(mctx.expandedParent?.[mctx.spots[s.spot]?.[2]]||mctx.spots[s.spot]?.[2])
    let left=e.n||1
    while(left>0){
     const tok=g.tokens.find(t=>t.type==='Terror'&&t.spot===nb)
     if(tok){remove(g,tok);left--;continue}
     const att=g.terrorAttached?.[nb]
     if(att?.length){g.piles.terrores.push(att.pop());left--;continue}
     break
    }
    break
   }
   case 'placeDoom':
    if(e.spot==='space')doom(g,s.spot)
    else creatures.queue(g,{type:'doom',spot:s.spot})
    break
   case 'spreadDoom':{
    const empty=!g.piles.eventos.length
    s.notes.push(event(g,'doom'))
    if(empty){s.steps=[];continue}
    s.steps.shift();continue
   }
   case 'shiftDoom':{
    const tok=g.tokens.find(t=>t.type==='Perdição'&&t.spot===s.spot)
    if(tok){remove(g,tok);g.track.Perdição++}
    break
   }
   case 'spawnNonHuman':{
    const pile=g.piles.monstros,j=pile.findLastIndex(k=>k!=='observador'&&!creatures.info(g,{key:k}).human)
    if(j>=0){
     const revealed=pile.splice(j+1)
     const monKey=pile.pop()
     pile.unshift(...shuffle(revealed))
     const c=put(g,monKey,'Mapa',null,e.here?s.spot:null)
     if(e.here)creatures.engage(g,c)
     else creatures.spawn(g,c)
     s.notes.push('Apareceu '+cards[monKey].name)
    }else{
     shuffle(pile)
     s.notes.push('Nenhum monstro não humano disponível')
    }
    s.steps.shift()
    if(g.steps?.length)return
    continue
   }
   case 'travelMove':{
    const mctx=creatures.map(g),meta=mctx.travelMeta?.[s.spot]
    const adj=(mctx.adjacent[s.spot]||[]).filter(x=>x!==creatures.closedSpot(g))
    const sameType=meta?(mctx.activeTravelByType?.[meta.type]||[]).filter(x=>x!==s.spot):s.spot.startsWith('Passagem Selvagem')?Object.keys(mctx.spots).filter(x=>x!==s.spot&&x.startsWith('Passagem Selvagem')):[]
    const spaces=[...new Set([p.spot,...adj,...sameType])]
    if(!creatures.blocks(g,s.i)&&spaces.length>1)creatures.queue(g,{type:'pickMove',i:s.i,title:e.title||'Mover 1 espaço ou outra rota do mesmo tipo',spaces,...(e.onMove?{onMove:e.onMove}:{})})
    s.steps.shift();if(g.steps?.length)return
    continue
   }
   case 'discardAsset':{
    const cat=(e.category||'aliado').toLowerCase()
    const target=kit.list(g,s.i).find(r=>r.type.toLowerCase()===(cat==='aliado'?'aliado':cat))
    if(target)kit.discard(g,s.i,target)
    break
   }
   case 'if':{
    const mctx=creatures.map(g),nb=districtOf(s.spot,mctx)
    const yes=e.when==='se_vizinhanca_pistas'?kit.clues(g,s.i)>0:e.when==='se_monstros_vizinhanca'?creatures.monsters(g).some(c=>districtOf(c.spot,mctx)===nb):!g.tokens.some(t=>t.type==='Perdição'&&t.spot===s.spot)
    s.steps.shift();if(yes)s.steps.unshift(...e.then)
    continue
   }
   case 'loseClue':
    if(p.stats.Pistas>0)p.stats.Pistas--
    break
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
    condition(p,e.name,kit.has(g,s.i,'Benção Sombria'),kit.health(g,s.i));s.notes.push(['Motivado','Fatigado'].includes(e.name)?(p.mood||'Sem condição'):(p.condition||'Sem condição'))
    s.steps.shift();continue
   case 'spawnClue':{
    const empty=!g.piles.eventos.length
    s.notes.push(event(g,'clue'))
    if(empty){s.steps=[];continue}
    s.steps.shift();continue
   }
   case 'special':{
    const pile=g.piles.especiais,j=pile.findIndex(k=>e.tts?cards[k].tts===e.tts:cards[k].name===e.name)
    if(j===-1){s.notes.push(e.name+' · indisponível');s.steps.shift();continue}
    powers.received(g,put(g,pile.splice(j,1)[0],'Mão',s.i));break
   }
   case 'retire':
    if(s.waitForReader){s.retireAfterReading=true;s.steps=[];return}
    finish(g);g.log.push({i:s.i,text:retire(g,s.i)});return
   case 'exhaustedSpawn':
    s.notes.push(g.piles.monstros.length?draw(g,'monstros',s.i,'Mapa',true,{spot:s.spot,exhausted:true}):'Baralho de monstros vazio')
    s.steps.shift();continue
   case 'ride':{
    const range=e.range??3
    const route={origin:s.spot,ignoreMonsters:!!e.ignoreMonsters,disengage:!!e.disengage}
    const spaces=creatures.moves(g,s.i,range,route).map(m=>m.spot).filter(x=>x!==p.spot)
    if(spaces.length)creatures.queue(g,{type:'pickMove',i:s.i,range,route,disengage:!!e.disengage,title:describe(e)+' ou permaneça onde está',spaces:[p.spot,...spaces]})
    s.steps.shift();if(g.steps?.length)return
    continue
   }
   case 'gamble':{
    if(e.mode==='iguais'){
     const dice=Array.from({length:e.dice||3},()=>randomInt(1,7))
     const uniq=new Set(dice).size
     const gain=uniq===1?(e.triple??7):uniq===2?(e.pair??3):0
     p.stats.Dinheiro+=gain
     s.notes.push('Dados '+dice.join(', ')+' · +$'+gain)
     s.steps.shift();continue
    }
    if(e.mode==='impares'){
     const dice=Array.from({length:e.dice||4},()=>randomInt(1,7))
     const odds=dice.filter(n=>n%2===1).length
     const gain=odds*(e.perOdd??1)
     p.stats.Dinheiro+=gain
     s.notes.push('Dados '+dice.join(', ')+' · '+odds+' ímpar(es) · +$'+gain)
     s.steps.shift();continue
    }
    if(e.mode==='descartar_e_rolar'){
     const due=e.cost??2
     if(p.stats.Dinheiro<due){
      const lost=p.stats.Dinheiro
      p.stats.Dinheiro=0
      s.notes.push('Descartou $'+lost+' (insuficiente para rolar)')
      s.steps.shift();continue
     }
     p.stats.Dinheiro-=due
     const die=randomInt(1,7)
     p.stats.Dinheiro+=die
     s.notes.push('Descartou $'+due+' · dado '+die+' · +$'+die)
     s.steps.shift();continue
    }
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
     s.notes.push('Sem pista disponível na vizinhança')
     // Sem pista, os demais efeitos impressos continuam valendo.
     s.steps.shift();continue
    }
    gain(g,s.i,card(g));s.got=true;break
   default:return
   }
   s.steps.shift();s.notes.push(describe(e))
   if(g.steps?.length)return
  }
  if(!s.waitForReader||s.headline)finish(g)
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
  if(e.noPurchase&&!chosen.length)g.story.steps.unshift(...structuredClone(e.noPurchase))
  if(e.afterPurchase&&chosen.length)g.story.steps.unshift(...e.afterPurchase)
 }
 function choose(g,i,m){
  const s=g.story
  check(s?.i===i&&!g.test&&!g.question,'Aguarde a resolução do encontro.')
  if(s.waitForReader&&!s.steps.length){
   check(m.a==='storyChoice'&&m.value==='readEnd'&&m.expected===g.revision,'Confirme o fim da leitura.')
   finish(g)
   if(s.retireAfterReading)g.log.push({i:s.i,text:retire(g,s.i)})
   return 'Leitura finalizada'
  }
  if(m.a==='storyManual'){finish(g,true);return}
  const p=g.players[i],e=s.steps[0],key=m.value,context=s.headline?'Manchete':'Encontro'
  check(e&&m.expected===g.revision,'A mesa mudou. Confira as opções atualizadas.')
  if(e.op==='shop'){
   s.steps.shift();shop(g,i,e,m);return 'Encontro · oferta resolvida'
  }
  if(e.op==='spellOffer'&&e.mode==='buy'){
   const keys=e.keys||[]
   if(key==='skip'){
    s.steps.shift();e.keys=[]
    if(e.keepOneOnTop&&keys.length>1)s.steps.unshift({op:'spellTop',keys})
    else g.piles.feiticos.push(...keys)
    return 'Encontro · nenhum feitiço adquirido'
   }
   if(m.altKey){
    check(e.altCost==='Fatigado'&&p.mood!=='Fatigado'&&keys.includes(m.altKey),'Escolha de feitiço indisponível.')
    s.steps.shift();e.keys=[]
    condition(p,'Fatigado')
    const c=put(g,m.altKey,'Mão',i);powers.received(g,c)
    g.piles.feiticos.push(...keys.filter(k=>k!==m.altKey))
    s.notes.push(cards[m.altKey].name+' · ficou Fatigado')
    if(e.afterPurchase)s.steps.unshift(...e.afterPurchase)
    return 'Encontro · recebeu '+cards[m.altKey].name
   }
   const chosen=m.ids||[]
   check(Array.isArray(chosen)&&chosen.length<=(e.single?1:keys.length)&&new Set(chosen).size===chosen.length&&chosen.every(k=>keys.includes(k)),'Confira os feitiços selecionados.')
   const total=chosen.reduce((sum,k)=>sum+spellPrice(k,e.half),0)
   check(total<=funds(p),'Dinheiro insuficiente.')
   spendCash(p,total)
   s.steps.shift();e.keys=[]
   for(const k of chosen){const c=put(g,k,'Mão',i);powers.received(g,c);s.notes.push(cards[k].name+' · −$'+spellPrice(k,e.half))}
   const rest=keys.filter(k=>!chosen.includes(k))
   if(e.keepOneOnTop&&rest.length>1)s.steps.unshift({op:'spellTop',keys:rest})
   else g.piles.feiticos.push(...rest)
   if(chosen.length&&e.afterPurchase)s.steps.unshift(...e.afterPurchase)
   return 'Encontro · feitiços resolvidos'
  }
  check(prompt(g).options.some(([k])=>k===key),'Escolha indisponível.')
  if(['rolled','passed','failed'].includes(key)){
   const {skill,hits}=s.rolled
   return applyHits(g,key==='failed'?0:key==='passed'?Math.max(1,hits):hits,skill)
  }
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
   if(cost==='Atraso+Maculado'){
    p.stats.Atraso=1;draw(g,'maculados',i,'Mão')
   }else if(cost.startsWith('Descartar:')){
    const cat=cost.slice(10).toLowerCase()
    const r=kit.list(g,i).find(x=>x.type.toLowerCase()===(cat==='aliado'?'aliado':cat))
    if(r)kit.discard(g,i,r)
   }else if(cost==='Concentração'){
    for(let n=0;n<amountDue(e,cost);n++)if(p.focus.length)p.focus.pop()
   }else if(cost==='Amaldiçoado'||cost==='Abençoado'){
    condition(p,cost,kit.has(g,i,'Benção Sombria'))
   }else if(cost==='Atraso')p.stats.Atraso=1
   else if(cost==='Espólios')powers.spendLoot(g,i,amountDue(e,cost))
   else if(cost==='Horror')creatures.queue(g,{type:'harm',i,damage:0,horror:amountDue(e,cost),source:context})
   else if(cost==='Dano')creatures.queue(g,{type:'harm',i,damage:amountDue(e,cost),horror:0,source:context})
   else if(cost==='Fatigado')condition(p,cost)
   else if(hidden[cost])draw(g,hidden[cost],i,'Mão')
   else if(cost==='Dinheiro')spendCash(p,e.n||1)
   else if(cost==='Pistas')p.stats.Pistas--
   else if(cost==='Pacto')draw(g,'pactos',i,'Mão')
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
   if(key==='analyse')powers.analyse(g,i)
   else s.steps.unshift({op:'spawnClue'})
  }
  if(e.op==='fruit'&&key!=='skip'){
   powers.restore(g,i,'Vida',2)
   s.notes.push('Fruta · recuperar 2 de vida')
   if(key==='pay'){spendCash(p,1);s.notes.push('−$1')}
   else s.steps.unshift({op:'condition',name:'Amaldiçoado'})
  }
  if(e.op==='newsPick'){
   s.steps.unshift(...e.routes.find(([id])=>id===key)[2])
   const c=!s.headline&&card(g),read=c&&/^opt\d+$/.test(key)&&sectionText(cards[c.key].tts,heading(g,c),amount(g,c),Number(key.slice(3)))
   if(read)s.text=read.text
  }
  if(e.op==='either')s.steps.unshift(...e[key])
  if(e.op==='focus'&&key!=='skip'){
   const [skill,drop]=key.split('|')
   powers.focus(g,i,{key:skill,drop},e.over);s.notes.push('Concentração · '+skill)
  }
  if(e.op==='drop'){p.focus.splice(p.focus.indexOf(key),1);s.notes.push('Descartou '+key)}
  if(e.op==='ward'){
   if(key==='skip')s.notes.push('Remoção de perdição recusada')
   else{
    remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===key))
    s.notes.push('−1 perdição · '+key)
   }
  }
  if(e.op==='wardDistinct'&&key!=='skip'){
   remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===key))
   s.notes.push('−1 perdição · '+key)
   const used=[...(e.used||[]),key]
   if(used.length<(e.n||2)&&g.tokens.some(t=>t.type==='Perdição'&&!used.includes(t.spot))){
    s.steps.unshift({...e,used})
   }
  }
  if(e.op==='wardOneSpace'){
   s.notes.push('−'+powers.cleanse(g,i,key,e.n||3)+' perdição · '+key)
  }
  if(e.op==='horrorForDoom'){
   const n=Number(key)
   if(n>0){
    const removed=powers.cleanse(g,i,s.spot,n)
    creatures.queue(g,{type:'harm',i,damage:0,horror:removed,source:'Anomalia · '+s.spot})
    s.notes.push(removed+' horror → −'+removed+' perdição')
   }
  }
  if(e.op==='analyseOptional'&&key==='yes'){
   powers.analyse(g,i)
   s.notes.push('Analisou 1 pista')
  }
  if(e.op==='moveAny'){
   creatures.relocate(g,i,key)
   if(e.cleanseAfter){
    const tok=g.tokens.find(t=>t.type==='Perdição'&&t.spot===key)
    if(tok)remove(g,tok)
   }
   s.notes.push('Moveu para '+key)
  }
  if(e.op==='moveAnyPlayer'&&key!=='skip'){
   const j=Number(key),q=g.players[j],mctx=creatures.map(g)
   const adj=(mctx.adjacent[q.spot]||[]).filter(x=>x!==creatures.closedSpot(g))
   const spaces=[...new Set([q.spot,...adj])]
   if(spaces.length>1)creatures.queue(g,{type:'pickMove',i:j,spaces,title:'Farol da Ponta Norte · mover 1 espaço'})
   s.notes.push(q.name+' pode mover 1 espaço')
  }
  if(e.op==='exhaustAny'){
   const mon=creatures.monsters(g).find(c=>c.id===key)
   if(mon){creatures.setState(mon,null,true);s.notes.push('Exauriu '+creatures.displayName(mon))}
  }
  if(e.op==='payOrOtherFatigue'&&key!=='skip'){
   if(key==='loot'){powers.spendLoot(g,i,1);s.notes.push('Gastou 1 espólio')}
   else if(key.startsWith('fat:')){
    const j=Number(key.slice(4))
    condition(g.players[j],'Fatigado');s.notes.push(g.players[j].name+' ficou Fatigado')
   }
   s.steps.unshift(...(e.then||[]))
  }
  if(e.op==='spellOffer'&&e.mode!=='buy'){
   const keys=e.keys||[];e.keys=[]
   if(key==='skipTop'){g.piles.feiticos.unshift(...keys);s.notes.push('Devolveu feitiço ao topo')}
   else if(key==='skip'||key==='skipBottom'){g.piles.feiticos.push(...keys);s.notes.push('Passou feitiços')}
   else{
    if(e.mode==='cost'){
     if(e.cost==='Dinheiro')spendCash(p,e.n||1)
     else if(hidden[e.cost])draw(g,hidden[e.cost],i,'Mão')
     else condition(p,e.cost,kit.has(g,i,'Benção Sombria'))
    }
    const c=put(g,key,'Mão',i);powers.received(g,c)
    g.piles.feiticos.push(...keys.filter(k=>k!==key))
    s.notes.push('Recebeu '+cards[key].name)
   }
  }
  if(e.op==='spellTop'){
   const keys=e.keys||[];e.keys=[]
   g.piles.feiticos.unshift(key)
   g.piles.feiticos.push(...keys.filter(k=>k!==key))
   s.notes.push('Topo · '+cards[key].name)
  }
  if(e.op==='sell'){
   const n=Number(key)
   powers.spendLoot(g,i,n);p.stats.Dinheiro+=n*2;s.notes.push(n+' espólio(s) por $'+n*2)
  }
  if(e.op==='heal'){
   if(key==='skip'){
    s.notes.push('Cura recusada')
    return context+' · cura recusada'
   }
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
  if(m.manual){
   const e=s.steps[0]
   if(!s.headline&&!e.reputation)s.rolled={skill:e.skill||e.alternative,mod:e.mod||0,hits:g.roll.hits,asked:true}
   finish(g,true);return 'Teste assumido pela mesa'
  }
  const e=s.steps[0]
  if(e.reputation){
   s.steps.shift()
   s.steps[0].reputation=g.roll.hits
   s.notes.push('Bem Conceituado · '+g.roll.hits+' sucesso(s)')
   return s.notes.at(-1)
  }
  return applyHits(g,g.roll.hits,g.roll.skill)
 }
 function applyHits(g,hits,skill){
  const s=g.story,e=s.steps.shift()
  delete s.rolled
  s.hits=hits
  if(s.hits>0)s.passedTest=true
  const effects=e.tiers||e.avoid?headlineResult(e,s.hits):s.hits?e.pass||e.then:e.fail||[]
  s.steps.unshift(...effects)
  s.notes.push(skill+' · '+s.hits+' sucesso(s)')
  return (s.headline?'Manchete':'Encontro')+' · '+s.notes.at(-1)
 }
 const stakes=g=>{const t=trial(g.story.steps[0]);return {id:g.story.id,spot:g.story.spot,text:g.story.text||'',...(t.success?{gain:t.success,loss:t.failure}:{})}}
 return {start,advance,choose,resolve,prompt,program,pending,summary,stakes}
}
