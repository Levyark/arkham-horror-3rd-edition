import {resourcePath} from './paths.js'
import {funds,favors} from './funds.js'
import {reckoning} from './reckoning.js'
import {newspapers} from './headlines.js'
import {encounters} from './encounters.js'
import {bandFor} from './sections.js'
import {partners} from './partners.js'
import {snapshot,record,undo,historyView} from './history.js'
import {createMetrics,diffMetrics,projectMetrics,recordEncounter,recordMonsterSpawn,recordMyth,recordPortalBurst,recordRoll,syncPeaks} from './metrics.js'
import {rumors,surcharge} from './rumors.js'
import {condition,emit,expire,eventQueue,stamp} from './effects.js'
import {inventory,validateVariantDef} from './resources.js'
import {abilities} from './abilities.js'
import {decisions} from './decisions.js'
import {creatures as createCreatures} from './monsters.js'
import {actions} from './actions.js'
import {windows} from './windows.js'
import {reactions} from './reactions.js'
import {monsterEvents} from './monster-events.js'
import {statuses} from './status.js'
import {chapter,ending,DEFAULT_SCENARIO,scenarioId,scenarioSpec,mapOf,districtOf,spreadTerror,onAnomalyPlaced,onBanquetAdoradorCard,onDeadPhylacteryCard,onKeyElderCard,findCodex,echoesLinkForDistrict,onEchoesAfterEncounter,gangStances,shotsTokenTotal,virtualAttackTargets,onVictimDefeated,onTsathogguaDoom,applyTsathogguaTransition,spawnBystander,spawnEpic,onKeyInvestigatorDefeated,onRlyeh107Doom,onPale90Defeated,checkRlyehFinalStand} from './scenario.js'
import {SCENARIO_SPECS,EPIC_TTS,hiddenPathCorner} from './scenarios-data.js'
import {createHash} from 'node:crypto'
import {canonicalDigest} from './canonical.js'
import {localizeView} from './i18n.js'
import {randomInt,pieceID as id} from './random.js'
import {readFileSync,existsSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(resourcePath(`private/${name}.json`),'utf8'))
export const catalog=read('catalog')
const {people,spots,locs,labels,myth,adjacent}=catalog
const mythInfo=i=>myth[i]||catalog.extraMyth?.[i]||{name:'Marcador branco'}
const gameData=read('game')
export const cards=gameData.cards
const decks=gameData.decks
// A mesa continua utilizável em uma instalação sem a biblioteca de estudo.
if(existsSync(resourcePath('private/manchetes.json'))){
 const titles=read('manchetes')
 for(const key of decks.manchetes)cards[key].name=titles[cards[key].tts]||cards[key].name
}
if(!adjacent)throw new Error('Atualize o catálogo local com python tools/importar.py')
const initial='Estação Ferroviária'
import {integrate,scenarioPools} from './library.js'
const expanded=integrate(catalog,cards,decks)
export const cardIndex=(()=>{
 const seen=new Set(),list=[]
 for(const [key,c] of Object.entries(cards)){
  if(c.deck==='cenario')continue
  const name=c.deck==='arquivo'?'Arquivo #'+c.name:c.name
  const id=c.deck+'|'+name
  if(seen.has(id))continue
  seen.add(id)
  list.push({kind:'card',key,name,deck:c.deck,label:labels[c.deck]||c.deck})
 }
 for(const cond of ['Abençoado','Amaldiçoado','Motivado','Fatigado']){
  list.push({kind:'condition',key:cond,name:cond,deck:'condicoes',label:'Condição'})
 }
 for(const name of Object.keys(catalog.assets)){
  list.push({kind:'asset',key:name,name,deck:'bens',label:'Bem / Talento'})
 }
 return list.sort((a,b)=>a.name.localeCompare(b.name,'pt'))
})()
const kit=inventory(catalog,cards,expanded)
const creatures=createCreatures(catalog,cards,doom,initial,kit)
const powers=abilities({event,doom,kit,cards,people,spots,adjacent,check,creatures,spend:(...args)=>spend(...args),remove,draw,put,shuffle})
const monsterRules=monsterEvents({cards,people,creatures,kit,powers,draw,put,doom,remove,check,locs})
creatures.events=monsterRules
const {spend,begin,resolve,restrictions}=actions({people,check,creatures,remove,kit,powers,cards,put,take,onAttackEngage:(g,i,c)=>responses.engage(g,i,c)})
const opportunities=windows({catalog,cards,kit,creatures,powers,spend,check,draw,put,remove,event,doom,shuffle,begin,useCard,extraEncounter})
function extraEncounter(g,i){
 const spot=g.players[i].spot,mctx=mapOf(g,catalog),rawNb=mctx.spots[spot][2],nb=districtOf(spot,mctx),deck=anomaly(g,nb)?'anomalias':rawNb
 draw(g,deck,i,'Mão')
 const c=g.table.at(-1);c.encounter=spot;c.extraEncounter=true
 if(deck==='anomalias')c.encounterDoom=count(g,nb,spot)
 story.start(g,i,c.id)
}
const handleEffects=eventQueue({event,doom,kit,people,creatures,remove,draw,check,cards,spots,locs,...powers})
const rumor=rumors({cards,check,event,doom,roll:powers.roll,finishRoll:powers.finishRoll,draw})
const paper=newspapers({cards,kit,creatures,locs,spots,adjacent,draw,doom,powers})
const story=encounters({cards,kit,powers,paper,check,draw,shuffle,put,useCard,gain,creatures,people,event,doom,remove,spots,retire:(g,i)=>defeat(g,i,true)})
const partner=partners({kit,people,creatures,check,spend,restrictions,powers})
const status=statuses({people,kit,cards,creatures,draw,useCard,powers,check})
const responses=reactions({kit,creatures,cards,people,spots,labels,remove,draw,put,shuffle,doom,event,powers,check,useCard})
const reckoner=reckoning({status,cards,kit,creatures,rumor,draw,useCard,defeat,mythos,spots,locs,put,shuffle,remove})
const flow=decisions({remove,responses,locs,labels,status,reckoner,draw,cards,useCard,resolveMyth,mythos,finishEvent,partner,rumor,handleEffects,doom,creatures,kit,check,defeat,people,put,shuffle,event,completeTurn,...powers})
const same=(a,b)=>people[a]?.identity===people[b]?.identity
const choice=m=>Number.isInteger(m.choice)&&people[m.hero].choices[m.choice]?m.choice:0
// Antes da correção do importador, o banco guardava a chave física da
// outra carta para #2 e #3. Preservamos a posição, o id e o lado em jogo.
export const saveSchema=2
export const CONTRACT_VERSION='0.1.0'
export const OFFICIAL_PROFILE='official'
export const CONTENT_VERSION=(()=>{
 const mf=resourcePath('private/biblioteca/manifesto.json')
 if(existsSync(mf))return 'ahb3-lib-'+createHash('sha256').update(readFileSync(mf,'utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,12)
 return 'ahb3-base-schema-'+saveSchema
})()
// Bases que mudaram só o resultado de encontros, sem mudar cartas nem o formato da partida.
// Partidas de uma abrem na outra. Qualquer outra diferença continua recusada.
const SAME_SAVES=new Set(['ahb3-lib-d6ab747624fc','ahb3-lib-133160671785'])
export const opensHere=v=>v===CONTENT_VERSION||SAME_SAVES.has(v)&&SAME_SAVES.has(CONTENT_VERSION)
export const isValidProfile=id=>id===OFFICIAL_PROFILE||(typeof id==='string'&&/^variant:[a-z0-9][a-z0-9._-]{0,48}$/i.test(id))
export function defineVariantAsset(g,def){
 check(g?.profileId?.startsWith('variant:'),'Cartas variantes exigem uma partida com perfil variante.','profile_mismatch')
 const clean=validateVariantDef(def,check)
 const next=structuredClone(g)
 next.variantDefs={...(next.variantDefs||{}),[clean.name]:clean}
 return next
}
export function migrate(g){
 check(g&&typeof g==='object','Arquivo de partida incompatível. O arquivo foi preservado.','incompatible_save')
 check(g.schema==null||Number.isInteger(g.schema)&&g.schema>=0&&g.schema<=saveSchema,'Versão de partida incompatível. O arquivo foi preservado.','incompatible_save')
 check(g.contractVersion==null||g.contractVersion===CONTRACT_VERSION,'Versão do contrato incompatível. O arquivo foi preservado.','version_mismatch')
 check(g.contentVersion==null||opensHere(g.contentVersion),'Versão de conteúdo incompatível. O arquivo foi preservado.','content_version_mismatch')
 check(g.profileId==null||isValidProfile(g.profileId),'Perfil de partida incompatível. O arquivo foi preservado.','profile_mismatch')
 check(g.scenario==null||Object.hasOwn(SCENARIO_SPECS,g.scenario),'Cenário não suportado neste motor. O arquivo foi preservado.','unsupported_rule')
 if(g.contentVersion!=null)g.contentVersion=CONTENT_VERSION
 if(g.variantDefs!=null){
  check(g.profileId?.startsWith('variant:')&&typeof g.variantDefs==='object'&&!Array.isArray(g.variantDefs),'Definições variantes incompatíveis com o perfil da partida.','profile_mismatch')
  for(const def of Object.values(g.variantDefs))validateVariantDef(def,check)
 }
 if(g.status==='game'){
  for(const p of g.players||[]){
   check(Object.hasOwn(people,p.hero),'Investigador desconhecido no arquivo salvo: '+p.hero,'unsupported_component')
   for(const asset of p.assets||[]){
    check(kit.definition(asset,g),'Componente desconhecido no arquivo salvo: '+asset,'unsupported_component')
   }
  }
  for(const c of g.table||[]){
   check(c.key&&Object.hasOwn(cards,c.key),'Carta desconhecida no arquivo salvo: '+c.key,'unsupported_component')
  }
 }
 if(g.schema===saveSchema)return g
 if(g.table){
  const [two,three]=['2','3'].map(n=>decks.arquivo.find(k=>cards[k].name===n))
  const swap=k=>k===two?three:k===three?two:k
  for(const c of g.table)c.key=swap(c.key)
  for(const pile of [g.piles.arquivo,g.discards.arquivo])for(let j=0;j<pile.length;j++)pile[j]=swap(pile[j])
  g.epicenter??=g.tokens.find(t=>t.chapter===4&&t.type==='Vermelho')?.spot??null
  g.retired=[];g.test=null;g.ending=null
 }
 g.schema=saveSchema
 return g
}
export function check(ok,message='Operação indisponível',reasonCode){if(!ok){const e=new Error(message);if(reasonCode)e.reasonCode=reasonCode;throw e}}
export function findReceipt(g,i,m){
 if(m?.commandId==null)return null
 check(typeof m.commandId==='string'&&m.commandId.trim().length>0&&m.commandId.length<=128,'Identificador de comando inválido.','invalid_command_id')
 const key=i+':'+m.commandId
 const prev=(g.commandReceipts||[]).find(r=>r.key===key)
 if(!prev)return null
 const hash=canonicalDigest(m)
 check(prev.hash===hash,'Chave de comando reutilizada com conteúdo diferente.','command_conflict')
 return {commandId:prev.commandId,revision:prev.revision,text:prev.text,seat:prev.seat,replayed:true}
}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const stats=['Vida','Sanidade','Dinheiro','Espólios','Pistas','Atraso']
export function lobby(code,scenario=DEFAULT_SCENARIO,opts={}){
 const scen=scenario==null?DEFAULT_SCENARIO:scenario
 check(Object.hasOwn(SCENARIO_SPECS,scen),'Cenário não suportado neste motor.','unsupported_rule')
 const profileId=opts?.profileId??OFFICIAL_PROFILE
 check(isValidProfile(profileId),'Perfil de regras não suportado: '+profileId,'profile_mismatch')
 let variantDefs
 if(opts?.variantDefs!=null){
  check(profileId.startsWith('variant:'),'Cartas variantes exigem um perfil variante explícito.','profile_mismatch')
  check(typeof opts.variantDefs==='object'&&!Array.isArray(opts.variantDefs),'Definições variantes inválidas.','unsupported_rule')
  variantDefs={}
  for(const def of Object.values(opts.variantDefs)){
   const clean=validateVariantDef(def,check)
   variantDefs[clean.name]=clean
  }
 }
 return {schema:saveSchema,contractVersion:CONTRACT_VERSION,contentVersion:CONTENT_VERSION,profileId,...(opts?.allowManualExceptions===false?{allowManualExceptions:false}:{}),...(opts?.requireExceptionReason===true?{requireExceptionReason:true}:{}),...(opts?.manualExceptionPolicy?{manualExceptionPolicy:opts.manualExceptionPolicy}:{}),...(variantDefs?{variantDefs}:{}),code,scenario:scen,status:'lobby',players:[],log:[],chat:[],auto:true,leader:0,turn:0,phase:0,round:1,revision:0}
}
export function join(g,name){
 check(g.status==='lobby'&&g.players.length<6,'Partida iniciada ou sala cheia')
 check(typeof name==='string'&&name.trim()&&name.length<=30,'Digite seu nome')
 const hero=Object.keys(people).find(h=>!g.players.some(p=>same(p.hero,h)))
 g.players.push({name:name.trim(),hero,choice:0});return g.players.length-1
}
export function leaveLobby(g,seat){
 check(g.status==='lobby'&&Number.isInteger(seat)&&seat>0&&seat<g.players.length,'Não é possível remover este investigador.')
 g.players.splice(seat,1)
 if(g.leader>=g.players.length)g.leader=0
 if(g.turn>=g.players.length)g.turn=0
 return g
}
function put(g,key,zone='Mesa',owner=null,spot=null){
 // Nos seis Pactos, Back é a condição e Face contém a dívida oculta.
 const c={id:id(),key,zone,owner,spot,angle:0,damage:0,side:['monstros','pactos','procurados','maculados'].includes(cards[key].deck)?'back':'front'}
 g.table.push(c);return c
}
function take(g,d,match){const list=g.piles[d],i=list.findIndex(k=>match(cards[k]));check(i>=0,'Carta indisponível');return list.splice(i,1)[0]}
function equip(g,i){
 const p=g.players[i]
 const h=people[p.hero];p.gear={};p.stats=Object.fromEntries(stats.map((n,i)=>[n,[h.health,h.sanity,h.money,0,0,0][i]]));p.focus=[];p.used=[];p.limit=2;p.defeated=false;p.retired=false;p.encounter=false;p.spot=mapOf(g,catalog).initial;p.angle=0;p.assets=[...h.fixed,...h.choices[p.choice]]
 delete p.witchRepeat
 p.usage={};p.effects=[];p.condition=null;p.distance=0;p.wasDelayed=false;p.started=false;p.counters={}
 if(p.hero==='padre-mateo')p.stats.Espólios++
 p.mood=p.assets.includes('Campeão')?'Motivado':null
 if(p.hero==='minh-thi-phan-re')draw(g,'aliados',i,'Mão')
 if(p.assets.includes('A Voz do Mensageiro'))draw(g,'pactos',i,'Mão')
 if(p.assets.includes('Herança de Família'))p.counters.Herança=0
 if(p.assets.includes('Sonhos Agourentos')){
  g.piles.monstros.push('observador');shuffle(g.piles.monstros)
 }
}
function marker(g,type,spot,extra={}){check((Object.hasOwn(catalog.allSpots||spots,spot)||Object.hasOwn(spots,spot))&&['Anomalia','Perdição','Terror','Pista','Vermelho','Azul','Verde','Branco'].includes(type));g.tokens.push({id:id(),type,spot,angle:0,...extra})}
function anomaly(g,nb){return g.tokens.find(t=>t.type==='Anomalia'&&t.spot===nb)}
function count(g,nb,spot){const m=mapOf(g,catalog);return g.tokens.filter(t=>t.type==='Perdição'&&(spot?t.spot===spot:districtOf(t.spot,m)===nb)).length}
function doom(g,spot){
 const m=mapOf(g,catalog),spec=scenarioSpec(g)
 check(Object.hasOwn(m.spots,spot),'Local inválido.')
 if(g.auto&&['ruas','rotas_viagem'].includes(m.spots[spot][2]))return creatures.queue(g,{type:'doom',spot})
 const nb=districtOf(spot,m)
 if(g.auto&&nb==='futuro'){g.track.Perdição++;return}
 if(g.auto&&spec.rule==='terror'){
  marker(g,'Perdição',spot)
  if(m.locs[nb]&&count(g,nb)>=6){
   const spaces=[...new Set(g.tokens.filter(t=>t.type==='Perdição'&&districtOf(t.spot,m)===nb).map(t=>t.spot))]
   if(spaces.length===1){
    for(const tok of g.tokens.filter(t=>t.type==='Perdição'&&t.spot===spaces[0]))g.tokens.splice(g.tokens.indexOf(tok),1)
    g.track.Perdição++
    spreadTerror(g,nb,m,labels)
   }else if(spaces.length>1){
    creatures.queue(g,{type:'terrorClearDoom',nb,spaces})
   }
  }
  return
 }
 if(g.auto&&spec.rule==='outbreak'){
  marker(g,'Perdição',spot)
  const queue=[spot];let guard=0
  while(queue.length&&guard++<24){
   const cur=queue.shift()
   const curNb=districtOf(cur,m)
   if(!m.locs[curNb])continue
   const here=g.tokens.filter(t=>t.type==='Perdição'&&t.spot===cur)
   if(here.length>=4){
    for(const tok of here.slice(0,3))g.tokens.splice(g.tokens.indexOf(tok),1)
    for(const other of m.locs[curNb])if(other!==cur){marker(g,'Perdição',other);queue.push(other)}
    g.track.Perdição++
   }
  }
  return
 }
 if(g.auto&&anomaly(g,nb)){g.track.Perdição++;return}
 marker(g,'Perdição',spot)
 if(g.auto&&m.locs[nb]&&(count(g,nb,spot)>=3||count(g,nb)>=5)){
  marker(g,'Anomalia',nb)
  if(spec.id==='veil_of_twilight'&&(!g.table||findCodex(g,cards,21)))onAnomalyPlaced(g,nb,m,id,creatures)
 }
}
function remove(g,t){
 g.tokens.splice(g.tokens.indexOf(t),1)
 const nb=districtOf(t.spot,mapOf(g,catalog)),a=anomaly(g,nb)
 if(g.auto&&t.type==='Perdição'&&a&&!count(g,nb))remove(g,a)
}
function mix(g,k){const d=g.piles[cards[k].nb];d.unshift(...shuffle([k,...d.splice(0,2)]))}
// FAQ · Perdição. A anomalia é conferida entre fichas. Simular só as
// posições públicas e conservar uma ordem por resultado distinto em Azathoth.
function doomOrders(g,nb,places){
 if(!g.auto||places.length<2||anomaly(g,nb)||new Set(places).size===1)return []
 const outcomes=new Map()
 function visit(order,left){
  if(left.length){
   for(const spot of new Set(left)){
    const rest=left.slice()
    rest.splice(rest.indexOf(spot),1)
    visit([...order,spot],rest)
   }
   return
  }
  const preview={auto:true,scenario:g.scenario,tokens:g.tokens.slice(),track:{Perdição:0}}
  for(const spot of order)doom(preview,spot)
  const placed=preview.tokens.slice(g.tokens.length).filter(t=>t.type==='Perdição').map(t=>t.spot)
  const diverted=preview.track.Perdição
  const key=JSON.stringify([placed.sort(),diverted])
  if(!outcomes.has(key))outcomes.set(key,{order,diverted})
 }
 visit([],places)
 return [...outcomes.values()]
}
function finishEvent(g,key,kind,order){
 for(const spot of order)doom(g,spot)
 if(kind==='burst'){
  recordPortalBurst(g)
  g.burst={nb:cards[key].nb,revision:g.revision+1}
  g.piles.eventos.push(...shuffle([key,...g.discards.eventos.splice(0)]))
 }
}
function event(g,kind){
 const d=g.piles.eventos
 if(!d.length){g.track.Perdição++;d.push(...shuffle(g.discards.eventos.splice(0)));return 'Eventos esgotados. +1 perdição no cenário.'}
 const k=kind==='doom'?d.pop():d.shift(),c=cards[k],nb=c.nb
 if(kind==='camera'){marker(g,'Pista',nb);g.piles[nb].unshift(k);return 'Pista no topo · '+labels[nb]}
 if(kind==='clue'){marker(g,'Pista',nb);mix(g,k);return `Pista em ${labels[nb]}`}
 const places=kind==='burst'?mapOf(g,catalog).locs[nb]:c.doom
 if(kind!=='burst')g.discards.eventos.push(k)
 const orders=doomOrders(g,nb,places)
 const text=kind==='burst'?'Explosão de portais em '+labels[nb]:'Perdição em '+places.join(', ')
 if(orders.length>1){
  g.steps??=[]
  g.steps.unshift({type:'doomOrder',key:k,kind,orders,area:labels[nb]})
  return text+' · aguardando ordem da mesa'
 }
 finishEvent(g,k,kind,places)
 return text
}
function setup(g){
 const sid=scenarioId(g),spec=scenarioSpec(g),pool=scenarioPools[sid]
 g.scenario=sid
 Object.assign(g,{status:'game',paused:false,turn:g.leader,track:{Perdição:0,Pistas:0,Terror:0},tokens:[],table:[],piles:structuredClone(g.expanded?expanded:decks),discards:{},bag:[],drawn:[],notes:'',done:[],retired:[],test:null,ending:null,monsterRound:0,scenarioMarkers:0,scenarioState:{},terrorAttached:{}})
 if(pool){
  const distSource=g.expanded?pool.districtsExpanded:pool.districts
  for(const [area,list] of Object.entries(distSource))g.piles[area]=[...list]
  g.piles.eventos=[...pool.eventos]
  g.piles.anomalias=[...pool.anomalias]
  g.piles.terrores=[...(pool.terrores||[])]
  g.piles.monstros=[...pool.monsters]
  if(pool.extraSpecials?.length){
   for(const key of pool.extraSpecials)if(!g.piles.especiais.includes(key))g.piles.especiais.push(key)
  }
  g.scenarioState=structuredClone(pool.setAside||{})
  if(pool.setAsideEvents?.length)g.scenarioState.underworldEvents=[...pool.setAsideEvents]
  if(pool.setAsideEventGroups)g.scenarioState.rlyehEvents=structuredClone(pool.setAsideEventGroups)
  if(sid==='dead_cry_out')g.scenarioState.hiddenPathPos=0
  if(sid==='the_pale_lantern'){g.scenarioState.codex87Doom=3;g.scenarioState.codex87Clues=0;g.scenarioState.codex87Focus=[]}
  if(sid==='dreams_of_rlyeh'){const inv=[117,118,119,120];shuffle(inv);g.scenarioState.investigationDeck=inv}
 }
 for(const [d,a] of Object.entries(g.piles)){g.discards[d]=[];if(!['arquivo','especiais','condicoes'].includes(d))shuffle(a)}
 g.piles.manchetes.length=13;g.initialCount=g.players.length;g.players.forEach((_,i)=>equip(g,i))
 g.metrics=createMetrics(g)
 for(const sm of spec.startingMonsters){
  const key=take(g,'monstros',c=>sm.guid?c.guid===sm.guid:c.tts===sm.tts)
  put(g,key,'Mapa',null,sm.spot)
  recordMonsterSpawn(g,cards[key].hidden?cards[key].backName:cards[key].name,!!cards[key].epic)
 }
 for(const bSpot of spec.startingBystanders||[])spawnBystander(g,bSpot,put)
 for(const tok of spec.startingTokens||[]){
  g.tokens.push({id:id(),angle:0,...tok})
 }
 for(let i=0;i<5;i++)put(g,g.piles.itens.shift(),'Vitrine')
 for(let i=0;i<3;i++)event(g,'clue')
 for(const name of spec.startingDoom)doom(g,name)
 const msg=event(g,'doom');put(g,spec.sheetKey,'Cenário')
 for(const n of spec.codex)put(g,take(g,'arquivo',c=>c.name===String(n)),'Códice')
 if(sid==='ithaquas_children'){
  const wSpot=creatures.unstable(g)[0]
  spawnEpic(g,104,wSpot,{put,take,cards,creatures})
  const c91=findCodex(g,cards,91);if(c91)c91.side='back'
  put(g,take(g,'arquivo',c=>c.name==='92'),'Códice')
 }
 for(const [j,p] of g.players.entries()){emit(g,j,'first');p.started=true}
 startTurn(g)
 const bagItems=spec.mythCounts.flatMap((cnt,i)=>Array(cnt).fill(i))
 if(spec.mythTerror)for(let t=0;t<spec.mythTerror;t++)bagItems.push(8)
 syncPeaks(g,cards)
 g.bag=shuffle(bagItems);return `Preparação concluída (${spec.name}). ${msg}`
}
const phases=['Ação','Monstros','Encontros','Mito']
function startTurn(g){
 g.turnId=(g.turnId||0)+1
 if(g.scenarioState?.echoesLinkWindow)delete g.scenarioState.echoesLinkWindow
 expire(g)
 if(!g.phase){
  const p=g.players[g.turn]
  if(!p.activeThisRound){
   const i=g.turn
   emit(g,i,'start');p.activeThisRound=true
   if(g.auto&&kit.has(g,i,'Molly Maxwell'))(g.steps??=[]).push({type:'molly',i})
   if(g.auto&&kit.has(g,i,favors)){
    ;(p.counters??={})[favors]=0
    g.test={i,favors:true,name:favors,spot:p.spot}
    powers.roll(g,i,'Influência',0,favors)
   }
  }
 }
}
function advance(g){
 g.liveRoll=null;g.triggers={};g.turnRequest=null
 delete g.blockedReckon
 g.phase=(g.phase+1)%4;g.done=[];g.turn=g.leader
 if(!g.phase){
  check(!g.auto||!g.players.some(p=>p.defeated),'Escolha o próximo investigador na ficha do jogador derrotado.')
  g.round++
  for(const p of g.players){
   delete p.witchRepeat;delete p.endTurnUsed
   p.distance=0;p.activeThisRound=false;p.wasDelayed=!!p.stats.Atraso;p.study=0;p.studyActive=0;p.skippedActions=0
   if(!p.started){emit(g,g.players.indexOf(p),'first');p.started=true}
   p.used=[];p.limit=2;p.encounter=false;p.terrorDone=false
  }
 }
 for(const p of g.players)p.myth=0
 startTurn(g)
 return `Rodada ${g.round} · ${phases[g.phase]}`
}
function completeTurn(g){
 const ended=g.turn
 if(!g.done.includes(ended))g.done.push(ended)
 if(g.auto&&g.table)creatures.reengage(g,ended)
 if(g.done.length===g.players.length)return advance(g)
 do{g.turn=(g.turn+1)%g.players.length}while(g.done.includes(g.turn));startTurn(g);return `Vez de ${g.players[g.turn].name}`
}
function draw(g,d,p,zone,bottom=false,options={}){
 check(Object.hasOwn(g.piles,d)&&!['arquivo','especiais'].includes(d));const pile=g.piles[d]
 if(!pile.length&&d==='manchetes'){g.track.Perdição++;return 'Manchetes esgotadas. +1 perdição no cenário.'}
 check(pile.length,'Baralho vazio');const k=bottom?pile.pop():pile.shift()
 const monster=d==='monstros'&&zone!=='Mão'
 const c=put(g,k,monster?'Mapa':zone,zone==='Mão'?p:null,monster?g.players[p].spot:null)
 if(d==='manchetes'&&zone!=='Mão'){
  if(cards[k].tts===EPIC_TTS[146]){
   c.zone='Mapa';c.spot=creatures.unstable(g)[0];c.side='back';c.damage=0
   return 'O Profeta de Mnar (#146) retornou em '+c.spot
  }
  const message=rumor.reveal(g,c)
  if(message)return message
  if(options.myth&&g.auto)paper.start(g,p,c)
 }
 if(monster&&g.auto&&k==='observador'){
  const target=g.players.find(x=>!x.defeated&&x.hero==='patrice-hathaway')
  g.table.pop()
  if(target&&!target.assets.includes('O Observador'))target.assets.push('O Observador')
  return 'O Observador · condição de Patrice'
 }
 if(monster&&g.auto&&options.spot){
  c.spot=options.spot;creatures.setState(c,null,!!options.exhausted)
  if(!options.exhausted)creatures.engage(g,c)
  recordMonsterSpawn(g,cards[k].hidden?cards[k].backName:cards[k].name,!!cards[k].epic)
  return (options.exhausted?'Monstro exausto':'Aparecimento')+' · '+cards[k].name+' em '+c.spot
 }
 if(monster&&g.auto){recordMonsterSpawn(g,cards[k].hidden?cards[k].backName:cards[k].name,!!cards[k].epic);creatures.spawn(g,c);return 'Aparecimento · '+cards[k].name}
 if(monster)recordMonsterSpawn(g,cards[k].hidden?cards[k].backName:cards[k].name,!!cards[k].epic)
 if(zone==='Mão')powers.received(g,c)
 return zone==='Mão'?`Compra privada · ${labels[d]}`:`${labels[d]} · ${cards[k].name}${monster?' · Ajuste o local de aparecimento':''}`
}
function mythos(g,p,extra=false){
 if(g.auto&&!extra)check(g.phase===3&&(g.players[p].myth||0)<2,'Retire duas fichas por investigador na fase do Mito.')
 if(g.auto&&g.players[p].assets.includes('Atraída pelas Brumas')){
  creatures.queue(g,{type:'mist',i:p,extra})
  return 'Atraída pelas Brumas · antes de comprar a ficha'
 }
 return resolveMyth(g,p,null,extra)
}
function resolveMyth(g,p,i,extra=false){
 // Salas antigas podem estar aguardando uma escolha com ficha já sorteada.
 if(i==null){
  let reshuffled=false
  if(!g.bag.length){
   const c127=findCodex(g,cards,127)
   if(c127?.side==='back'){
    g.tokens=g.tokens.filter(t=>!t.bound127)
    g.drawn=g.drawn.filter(x=>x!==7)
    g.piles.arquivo.push(c127.key);g.table.splice(g.table.indexOf(c127),1)
   }
   reshuffled=g.drawn.length>0
   g.bag=shuffle(g.drawn.splice(0))
  }
  i=g.bag.pop()
  if(i!==7||findCodex(g,cards,127)?.side!=='front')g.drawn.push(i)
  g.lastMyth=i;g.lastMythName=mythInfo(i).name
  if(!extra)g.players[p].myth=(g.players[p].myth||0)+1
  recordMyth(g,p,g.lastMythName,reshuffled)
 }
 let detail=''
 if(g.auto){
  if(i===7){
   const c127=findCodex(g,cards,127)
   if(c127?.side==='front'){
    g.scenarioState??={};g.scenarioState.whiteTokens127??={}
    g.scenarioState.whiteTokens127[p]=(g.scenarioState.whiteTokens127[p]||0)+1
    detail='Todos Juntos (#127) · marcador branco para '+g.players[p].name
   }else{
    const spot=g.players[p].spot
    g.tokens.push({id:id(),type:'Branco',bound127:true,spot,angle:0})
    const cnt=g.tokens.filter(t=>t.bound127&&t.spot===spot).length
    creatures.queue(g,{type:'harm',i:p,damage:cnt,horror:cnt,source:'Sozinhos (#127)'})
    detail='Sozinhos (#127) · '+cnt+' dano/horror em '+spot
   }
  }
  if(i===8){
   const mctx=mapOf(g,catalog),uSpot=creatures.unstable(g)[0]
   detail=spreadTerror(g,districtOf(uSpot,mctx),mctx,labels)
  }
  if(i===0&&responses.doomDraw(g,p))detail='Amuleto de Proteção · aguardando decisão'
  else if(i===0||i===2||i===4)detail=event(g,['doom','','clue','','burst'][i])
  if(i===1&&g.piles.monstros.length){detail=draw(g,'monstros',p,'Mapa',true);if(g.steps?.at(-1)?.type==='spawn')g.steps.at(-1).myth=true}
  if(i===3)detail=draw(g,'manchetes',p,'Mesa',false,{myth:true})
  if(i===5)detail=reckoner.begin(g)
  if(i===6&&scenarioId(g)==='dead_cry_out'&&findCodex(g,cards,135)){
   g.scenarioState??={}
   g.scenarioState.hiddenPathPos=((g.scenarioState.hiddenPathPos??0)+1)%6
   detail='Caminho Oculto moveu para canto '+(g.scenarioState.hiddenPathPos+1)+'/6'
  }
  if(i===6&&kit.has(g,p,'Sonhos Sombrios'))creatures.queue(g,{type:'response',i:p,id:705400})
  if((i===2||i===6)&&g.table.some(c=>c.owner===p&&cards[c.key].deck==='maculados'&&c.side==='back')){
   doom(g,g.players[p].spot);detail=[detail,'Maculado · perdição no local'].filter(Boolean).join(' · ')
  }
 }
 g.mythDetail=detail
 return [g.lastMythName,detail].filter(Boolean).join(' · ')
}
function walk(g,i){
 const p=g.players[i]
 if(!g.auto||g.phase!==2||g.turn!==i||p.encounter||p.defeated||creatures.blocks(g,i))return []
 if(!kit.list(g,i).some(r=>r.name==='Andarilho'&&!r.spent))return []
 const spot=g.players[i].spot,mctx=mapOf(g,catalog),nb=mctx.spots[spot][2],deck=anomaly(g,nb)?'anomalias':nb
 return (mctx.adjacent[spot]||[]).filter(s=>s!==creatures.closedSpot(g))
}
function gain(g,i,c){
 const {deck,nb}=cards[c.key]
 // A pista de um mistério só sai no próprio espaço, e a da vizinhança só fora dele (Segredos da Ordem, p. 5).
 check(deck==='eventos'&&mapOf(g,catalog).spots[c.walkFrom?c.encounter:g.players[i].spot]?.[2]===nb,'O investigador precisa estar nesta vizinhança.')
 const t=g.tokens.find(t=>t.type==='Pista'&&t.spot===nb)
 check(t,'Ajuste a pista manualmente')
 remove(g,t)
 if(powers.gainClue(g,i)&&g.auto)emit(g,i,'districtClue')
}
function tradeableAsset(g,i,name){
 const p=g.players[i]
 if(!p?.assets?.includes(name))return null
 const def=kit.definition(name)
 if(!def||[992700,993200].includes(def.tts))return null
 return ['Item','Feitiço','Aliado'].includes(def.type)?def:null
}
function transferStartingAsset(g,i,target,name){
 const p=g.players[i],q=g.players[target]
 check(tradeableAsset(g,i,name),'Este bem inicial não pode ser trocado.')
 check(!q.assets.includes(name),'O destinatário já possui este bem.')
 const idx=p.assets.indexOf(name)
 p.assets.splice(idx,1)
 q.assets.push(name)
 const gear=p.gear?.[name]
 if(gear){
  delete p.gear[name]
  ;(q.gear??={})[name]=gear
 }
 if(g.auto&&g.phase===0&&q.gear?.[name]?.usedPhase===stamp(g,'phase')){
  q.gear[name].tradeLockedRound=g.round
 }
 for(const owner of g.players){
  const link=owner.gear?.['Arma Enfeitiçada']
  if(link?.weapon==='base:'+name&&link.seat===i)link.seat=target
 }
}
function useCard(g,i,m){
 if(m.op==='give'&&typeof m.id==='string'&&m.id.startsWith('base:')){
  const target=m.player
  check(Number.isInteger(target)&&g.players[target]&&target!==i,'Destinatário inválido.')
  transferStartingAsset(g,i,target,m.id.slice(5))
  return `Carta para ${g.players[target].name}`
 }
 const c=g.table.find(t=>t.id===m.id);check(c&&(c.owner==null||c.owner===i),'Carta indisponível')
 const {deck:d,name,nb}=cards[c.key];const pile=g.piles[d];const price=m.op==='buy'?powers.buy(g,i,c,m):0,op=price?'hand':m.op
 if(c.id===g.rumor?.id&&op!=='flip')g.rumor=null
 if(cards[c.key].reserve&&g.auto&&!c.converted)check(['flip','discard','bottom','top','damage'].includes(op),'Use o estado do monstro ou devolva-o à reserva.')
 if(op==='flip'){
  check(!g.auto||!cards[c.key].hidden||c.engaged!=null||c.exhausted,'Um monstro encoberto preparado mantém a face oculta.')
  c.side=c.side==='front'?'back':'front';return c.owner===null?`Virou ${name}`:'Virou uma carta privada'
 }
 if(cards[c.key].reserve&&['discard','top','bottom'].includes(op)){
  g.table.splice(g.table.indexOf(c),1)
  return 'Monstro devolvido à reserva'
 }
 check(d!=='cenario')
 if(op==='hand'||op==='public'||op==='give'){
  const prevOwner=c.owner
  const owner=op==='public'?null:op==='give'?m.player:i;check(owner===null||Number.isInteger(owner)&&g.players[owner]);
  if(c.zone==='Vitrine'&&g.auto&&g.piles.itens.length)put(g,g.piles.itens.shift(),'Vitrine')
  // Mudar de mão não muda quem está no encontro.
  if(c.encounter&&prevOwner!=null)c.encounterSeat??=prevOwner
  c.owner=owner;c.zone=owner==null?'Mesa':'Mão';c.spot=null;c.engaged=null;c.exhausted=false
  if(prevOwner!=null&&owner!=null&&prevOwner!==owner&&g.auto&&g.phase===0&&c.usedPhase===stamp(g,'phase')){
   c.tradeLockedRound=g.round
  }
  if(owner===null&&d==='manchetes'){const msg=rumor.reveal(g,c);if(msg)return msg}
  if(owner!=null)powers.received(g,c)
  if(price)return 'Comprou '+name+' · −$'+price
  return owner==null?`Revelou ${name}`:`Carta para ${g.players[owner].name}`
 }
 if(op==='damage'){check(d==='monstros');c.damage=adjust(c.damage,m.delta);return `${creatures.displayName(c)} · dano ${c.damage}`}
 if(op==='map'){check(d==='monstros');c.zone='Mapa';c.spot=g.players[i].spot;c.owner=null;if(g.auto)creatures.engage(g,c);return `No mapa · ${name}`}
 if(op==='retry'){check(d==='eventos');mix(g,c.key)}
 else if(op==='gain'){
  gain(g,i,c);g.discards[d].push(c.key)
 }else if(op==='top')pile.unshift(c.key)
 else if(op==='bottom')pile.push(c.key)
 else if(op==='discard'){
  if(d==='arquivo'&&c.encounter){
   const note=onBanquetAdoradorCard(g,i,c,{cards,put,creatures})
    ||onDeadPhylacteryCard(g,i,c,{cards,creatures,put})
    ||onKeyElderCard(g,i,c,{cards,put,shuffle})
   if(note)return note
  }
  if(g.auto&&d==='monstros'){
   if(cards[c.key].adorador||cards[c.key].epic){}
   else pile.unshift(c.key)
  }
  else if(g.auto&&['pactos','procurados','maculados'].includes(d))pile.splice(randomInt(pile.length+1),0,c.key)
  else if(g.auto&&(Object.hasOwn(catalog.allSpots||locs,d)||locs[d]||['cidade_alta','zona_sul','universidade_do_miskatonic','ruas','umbrais','rotas_viagem','anomalias','terrores','itens','feiticos','aliados','condicoes','especiais','pactos','maculados','procurados','motivacao'].includes(d)))pile.push(c.key)
  else if(g.auto&&d==='eventos'&&c.encounter)mix(g,c.key)
  else g.discards[d].push(c.key)
 }
 else check(false,'Operação de carta não suportada.','unsupported_rule')
 if(c.stored)g.piles.itens.push(...c.stored)
 if(c.encounter&&g.roll?.i===i&&!g.test&&g.liveRoll){powers.finishRoll(g,i);g.liveRoll=null}
 if(c.encounter&&!c._encRecorded&&!g.story&&['discard','gain','retry'].includes(op)){
  recordEncounter(g,c.encounterSeat??i,labels[d]||d)
 }
 if(c.encounter&&!g.story&&['discard','gain','retry'].includes(op))onEchoesAfterEncounter(g,i,c.encounter,cards,mapOf(g,catalog))
 if(c.observed&&c.owner===i)emit(g,i,'observed')
 g.table.splice(g.table.indexOf(c),1);return `${labels[d]} · ${({retry:'evento reinserido',gain:'pista recebida',top:'ao topo',bottom:'ao fundo',discard:'descarte'})[op]}`
}
function adjust(x,n){check([1,-1].includes(n));return Math.min(999,Math.max(0,x+n))}
const actionList=['Mover','Coletar recursos','Concentrar','Defender','Atacar','Evadir','Analisar','Trocar','Componente']
// As exceções são por comando e por revisão. Nunca dispensam controle do assento,
// validação do alvo, propriedade de cartas ou decisões em curso.
function review(g,i,m,opts={}){
 if(!g.auto||g.status!=='game')return
 const q=g.question,t=g.steps?.[0]
 const special=m.a==='answer'&&q?.destinations&&q.seat===i&&m.nonce===q.nonce&&t?.type==='pickMove'
 if(!special&&(q||g.test||g.story))return
 let name,move,allowEngaged=false,issues=[]
 if(special&&!q.destinations.includes(m.value)){
  check(creatures.isSpace(m.value,g)||m.value==='O Futuro','Destino inválido.')
  name=q.title
  if(t.range){
   move=creatures.journey(g,i,m.value,t.range,t.route)
   issues.push(...move.issues)
  }else if(m.value===creatures.closedSpot(g))issues.push('A ficha vermelha está protegida pela barreira da carta 7.')
  else if(t.portal)issues.push('Encontrar Portal exige um espaço com perdição.')
  if(!issues.length)issues.push('O destino está fora das opções deste efeito.')
 }
 const p=g.players[i]
 if(['guided','action'].includes(m.a))name=m.name
 if(m.a==='trade'&&p.used.at(-1)!=='Trocar')name='Trocar'
 if(m.a==='exchange')name='Amigo de Verdade'
 if(m.a==='chapter'){
  const chapterActions={reveal:4,ritual:6,protect:7,enterFuture:8,transfer:9,veilHeal:21,veilProbe:25,echoes31Attach:31,echoes36Close:36,terrorResist:61}
  if(Object.hasOwn(chapterActions,m.step))name='Carta '+chapterActions[m.step]
 }
 if(m.a==='activate'){
  const r=[...kit.list(g,i),...kit.talent(g,i)].find(r=>r.id===m.id)
  if(['action','attack','evade'].includes(r?.when)){name=powers.actionName(r);allowEngaged=['wither','ruin'].includes(r.op)}
 }
 if(name&&!special){
  check(!p.defeated,'Substitua o investigador derrotado.')
  issues=restrictions(g,i,name,{allowEngaged})
  if(name==='Mover'&&m.a==='guided'){
   check((creatures.isSpace(m.spot,g)||m.spot==='O Futuro')&&m.spot!==p.spot,'Escolha outro espaço do mapa.')
   move=creatures.journey(g,i,m.spot)
   issues.push(...move.issues)
  }
 }
 if(m.a==='trade'&&g.players[m.player]&&g.players[m.player].spot!==p.spot&&!(kit.has(g,i,'Duque')&&kit.sameDistrict(g,i,m.player))){
  name='Trocar';issues.push('O destinatário está fora do alcance da troca.')
 }
 if(m.a==='move'&&m.id==='player'){
  check((m.player??i)===i||i===0,'Sem permissão')
  check(creatures.isSpace(m.spot,g)||m.spot==='O Futuro','Destino inválido.')
  name='Reposicionamento';issues.push('Ajuste manual de posição, sem gastar ação ou dinheiro.')
 }
 if(m.a==='move'&&m.id!=='player'){
  const t=g.table.find(c=>c.id===m.id&&c.spot&&c.owner===null)
  if(t&&(t.conditionMonster||cards[t.key].deck==='monstros'||cards[t.key].epic)&&t.engaged!=null&&m.spot!==t.spot){
   check(creatures.isSpace(m.spot,g),'Destino inválido.')
   name='Mover monstro engajado'
   issues.push('Este monstro está engajado a '+g.players[t.engaged].name+'. Monstros engajados não se movem separadamente sem um efeito específico ou desengajamento prévio.')
  }
 }
 if(m.a==='card'&&m.op==='flip'){
  const c=g.table.find(c=>c.id===m.id&&(c.owner==null||c.owner===i))
  if(c?.side==='back'&&cards[c.key].deck==='pactos'){
   name='Pacto Obscuro'
   issues.push('A dívida está oculta. Vire o Pacto somente quando o Acerto de Contas ou outro efeito mandar.')
  }
  if(c?.side==='back'&&['maculados','procurados'].includes(cards[c.key].deck)){
   name=cards[c.key].name;issues.push('A consequência está oculta até a resolução da condição.')
  }
 }
 if(m.a==='encounter'){
  name='Encontro'
  if(g.phase!==2)issues.push('Aguarde a fase de encontros.')
  if(g.turn!==i)issues.push('Ainda não é o seu turno.')
  if(p.encounter)issues.push('Encontro já realizado neste turno.')
  if(creatures.blocks(g,i))issues.push('Um monstro engajado impede o encontro.')
 }
 if(m.a==='action'&&issues.length&&['Atacar','Evadir','Trocar','Concentrar'].includes(name))issues.push('A ação será registrada. Resolva os efeitos sem alvo pela mesa.')
 if(!issues.length&&!move?.cost)return
 const isBot=!!(opts?.isBot||opts?.role==='bot')
 const isHost=isBot?false:(opts?.isHost??(i===0))
 if(issues.length&&isBot)check(false,'Um bot não pode autorizar exceções manuais de regra.','not_authorized')
 const cost=move?Math.min(move.cost,funds(p)):0
 const expected=m.expected??m.expectedRevision
 if(m.confirmRule!==true||expected!==g.revision){
  const e=Error(issues.join(' ')||'Confirme o pagamento do movimento.')
  e.review={issues,cost,name,spot:special?m.value:m.spot,path:move?.path,revision:g.revision}
  throw e
 }
 if(issues.length){
  check(g.allowManualExceptions!==false,'Este perfil não permite exceções manuais de regra.','not_authorized')
  if(g.manualExceptionPolicy==='hostOnly')check(isHost,'Apenas o anfitrião pode autorizar exceções manuais nesta mesa.','not_authorized')
  if(m.reason!==undefined)check(typeof m.reason==='string'&&m.reason.trim().length>0&&m.reason.trim().length<=300,'Informe um motivo válido para a exceção manual.','invalid_reason')
  if(g.requireExceptionReason===true&&m.reason===undefined)check(false,'Informe o motivo para registrar a exceção manual.','missing_reason')
  const explicitReason=typeof m.reason==='string'&&m.reason.trim()?m.reason.trim():null
  g.house=issues.join(' ')
  g._manualException={name:name||m.a,issues:[...issues],reason:explicitReason||issues.join(' '),reasonSource:explicitReason?'explicit':'review',command:m.a}
 }
}
// Só transições obrigatórias. Revelações, viagens e ações pagas continuam com o jogador.
function codexTrigger(g){
 if(!g.auto||g.status!=='game'||g.story||g.test||g.question||g.steps?.length||g.bonusAction||g.astral||g.suspended||g.afterEffects?.length)return
 const has=n=>findCodex(g,cards,n)
 const front=n=>has(n)?.side==='front',back=n=>has(n)?.side==='back'
 const {Perdição:d,Pistas:p}=g.track
 // As ações de chapter continuam responsáveis pela aplicação e validação de cada carta.
 switch(scenarioId(g)){
 case 'feast_for_umordhoth':
  if(has(11)&&(d>=8||g.scenarioMarkers>=5))return {step:'banquet11'}
  if(has(10)&&p>=3)return {step:'banquet10'}
  return
 case 'veil_of_twilight':
  if(has(20)&&p+d>=2)return {choice:'Quem aceita o pacto da Loja?'}
  if(has(22)&&d>=6||has(24)&&d>=6)return {choice:'Escolher cicatriz · #26'}
  if(has(23)&&d>=8||has(26)&&d>=9)return {step:'veilTrigger26'}
  return
 case 'echoes_of_the_deep':
  if(has(29)&&p>=3)return {step:'echoes29'}
  if(has(30)&&d>=4)return {step:'echoes30'}
  if(has(37)&&d>=9)return {step:'echoes37'}
  return
 case 'shots_in_the_dark':
  if(front(41)&&shotsTokenTotal(g)>=3)return {step:'shots41Flip'}
  if(back(41)&&d>=6)return {step:'shots41Back'}
  if(front(51)&&p>=4)return {step:'shots51Flip'}
  if(back(51)&&p>=6)return {step:'shots51Back'}
  return
 case 'silence_of_tsathoggua':
  if(front(53)&&d>=2)return {step:'silence53Flip'}
  if(back(53)&&!has(59)&&!has(58)&&d>=5)return {step:'silence53Spawn59'}
  if(front(54)&&p>=2)return {step:'silence54Flip'}
  if(front(59)&&d>=9)return {step:'silence59Flip'}
  return
 case 'bound_to_serve':
  if(has(121)&&!has(124)&&!has(125)&&d>=3)return {step:'bound121Spawn124'}
  if(front(124)&&d>=6)return {step:'bound124Flip'}
  if(back(124)&&d>=9&&!has(125))return {step:'bound124Spawn125'}
  return
 case 'dead_cry_out':
  if(front(137)&&d>=3)return {step:'dead137Flip'}
  if(back(137)&&d>=9)return {step:'dead137Spawn138'}
  if(front(139)&&p>=3)return {step:'dead139Flip'}
  return
 case 'key_and_the_gate':
  if(front(150)&&d>=4)return {step:'key150Flip'}
  if(back(150)&&d>=8&&!has(156))return {step:'key150Spawn156'}
  return
 case 'tyrants_of_ruin':
  if(front(62)&&d>=4)return {step:'tyrants62Flip'}
  if(back(62)&&d>=8)return {step:'tyrants62Spawn73'}
  if(front(63)&&p>=2)return {step:'tyrants63Flip'}
  return
 case 'the_pale_lantern':
  if(front(76)&&p>=2)return {choice:'Escolher caminho · #76'}
  if(front(76)&&d>=4)return {step:'pale76Doom'}
  if(front(84)&&p>=2)return {step:'pale84Flip'}
  if(has(84)&&!has(85)&&d>=8)return {step:'pale84Spawn85'}
  if(front(85)&&d>=12)return {step:'pale85Flip'}
  return
 case 'ithaquas_children':
  if(back(91)&&d>=4)return {step:'ithaqua91Spawn103'}
  if(front(103)&&d>=10)return {step:'ithaqua103Resolve'}
  return
 case 'dreams_of_rlyeh':
  if(front(106)&&p>=2)return {step:'rlyeh106Flip'}
  if(front(107)&&d>=4)return {step:'rlyeh107Flip'}
  if(front(108)&&p>=2)return {step:'rlyeh108Flip'}
  return
 case 'approach_of_azathoth':break
 default:return
 }
 if(has(3)&&g.track.Perdição>=3)return {step:'early',streets:creatures.closestStreets(g.players[g.leader].spot,g)}
 if(has(5)?.side==='front'&&g.track.Perdição>=7&&!has(8))return {step:'future'}
 if((has(3)||has(5))&&g.track.Pistas>=3&&!has(4)&&!has(6)&&!has(7)&&!g.tokens.some(t=>t.chapter===4))return {step:'markers'}
}
function act(g,i,m,opts={}){
 review(g,i,m,opts)
 const isBot=!!(opts?.isBot||opts?.role==='bot'),isHost=isBot?false:(opts?.isHost??(i===0)),mySeats=isBot?[i]:(opts?.mySeats||[i])
 const p=g.players[i],host=isHost,h=people[p.hero],a=m.a,target=m.player??i,q=g.players[target]
 const admin=()=>check(host,'Apenas o anfitrião');const control=()=>check(Number.isInteger(target)&&q&&(host||target===i),'Sem permissão');const turn=()=>check(g.house||host||g.turn===i||!g.auto,'Aguarde a sua vez')
 if(a==='save')return 'Salvou a partida'
 if(a==='chat'){check(typeof m.text==='string'&&m.text.trim());g.chat.push({i,text:m.text.trim().slice(0,450)});g.chat=g.chat.slice(-80);return}
 if(a==='pause'){
  check(g.status==='game','A partida não está ativa.')
  g.paused=typeof m.paused==='boolean'?m.paused:!g.paused
  return g.paused?'Pausou o cronômetro':'Retomou o cronômetro'
 }
 if(a==='answer')return flow.answer(g,i,m)
 if(g.question&&a!=='notes')check(false,'Aguarde a decisão em andamento.')
 if(g.astral&&!g.test&&a!=='notes'){
  check(g.astral.i===i,'Aguarde a resolução da Projeção Astral.')
  if(a==='passAstral'){p.limit--;p.spot=g.astral.origin;g.astral=null;return 'Projeção Astral encerrada'}
  check(['action','guided','activate','opportunity','trade','standUp'].includes(a)&&m.name!=='Mover','Projeção Astral não permite movimento. Escolha uma ação ou encerre a projeção.')
  if(a==='activate'){
   const r=kit.list(g,i).find(x=>x.id===m.id)
   check(r&&['action','attack','evade'].includes(r.when)&&!['travel','portal','astral'].includes(r.op),'Escolha uma ação sem movimento.')
  }
  if(a==='opportunity')check(!m.key?.startsWith('90200:'),'Rotas Ocultas exige movimento.')
 }
 if(g.story&&!['storyChoice','storyManual','resolve','activate','opportunity','reroll','strike','notes'].includes(a))check(false,g.story.headline?'Conclua a manchete antes de continuar.':'Conclua o encontro guiado antes de continuar.')
 if(g.bonusAction&&!g.test&&a!=='notes'){
  const b=g.bonusAction
  if(a==='passBonus'){check(host||b.seat===i);g.bonusAction=null;return 'Dispensou a ação adicional'}
  const component=b.repeat&&a==='activate'&&kit.list(g,i).some(r=>r.id===m.id&&r.when==='action'&&powers.actionName(r)===b.name)
  check(b.seat===i&&(component||a==='guided'&&m.name===b.name||a==='action'&&m.name==='Coletar recursos'&&b.name===m.name||b.name==='Trocar'&&(a==='trade'||a==='action'&&m.name==='Trocar')),'Aguardando a ação adicional.')
 }
 if(a==='scenario'){admin();check(g.status==='lobby'&&Object.hasOwn(SCENARIO_SPECS,m.scenario),'Cenário indisponível.');g.scenario=m.scenario;return 'Cenário · '+SCENARIO_SPECS[m.scenario].name}
 if(a==='mode'){admin();g.auto=!g.auto;return g.auto?'Automação parcial':'Resolução manual'}
 if(a==='leader'){admin();control();check(!g.test,'Conclua o teste antes de mudar o líder.');g.leader=target;g.turnRequest=null;if(g.turn!==target){g.turn=target;if(g.table)startTurn(g)}return `Líder · ${q.name}`}
 if(a==='replace'){
  control();check(q.defeated&&g.phase===3&&g.status==='game','Substitua um investigador derrotado no fim da rodada.')
  check(Object.hasOwn(people,m.hero)&&!g.retired.some(x=>same(x,m.hero))&&!g.players.some(x=>same(x.hero,m.hero)),'Investigador indisponível.')
  q.hero=m.hero;q.choice=choice(m);equip(g,target);creatures.relocate(g,target,mapOf(g,catalog).initial)
  return 'Novo investigador · '+people[q.hero].name
 }
 if(a==='hero'){
  control();if(g.status!=='lobby'){admin();check(!g.auto||(!q.defeated&&!g.retired.some(x=>same(x,m.hero))),'Use a substituição no fim da rodada.')}check(Object.hasOwn(people,m.hero)&&!g.players.some(x=>x!==q&&same(x.hero,m.hero)),'Investigador já escolhido');q.hero=m.hero;q.choice=choice(m)
  if(g.status!=='lobby'){equip(g,target);creatures.relocate(g,target,mapOf(g,catalog).initial)}return `Escolheu ${people[q.hero].name}`
 }
 if(a==='start'){admin();check(g.status==='lobby');g.expanded=!!catalog.expansions&&m.expanded===true;return setup(g)}
 if(a==='finish'){admin();check(g.status!=='lobby');g.ending=null;g.status=m.result==='Vitória'?'Vitória':m.result==='Derrota'?'Derrota':'game';return g.status==='game'?'Retomou a partida':g.status}
 check(g.status==='game','A partida não está ativa')
 if(g.suspended)check(['resolve','reroll','activate','notes'].includes(a),'Finalize o teste do feitiço em andamento.')
 if(g.test&&a==='myth')check(false,'Conclua o teste antes de comprar uma ficha.')
 if(g.test&&a==='move'&&m.id==='player')check(false,'Conclua o teste antes de mover.')
 if(g.test&&['next','phase','turn','yieldTurn','requestTurn','answerTurnRequest','leader','roll','action','guided','clear','retrieve','standUp'].includes(a))check(false,'Conclua o teste em Ações antes de continuar.')
 if(a==='next'||a==='turn'||a==='yieldTurn'){g.liveRoll=null;g.triggers={};g.turnRequest=null}
 switch(a){
 case 'opportunity':return opportunities.activate(g,i,m)
 case 'activate':return powers.activate(g,i,m)
 case 'injury':{
  control()
  check([m.damage,m.horror].every(n=>Number.isInteger(n)&&n>=0&&n<=99)&&m.damage+m.horror&&!q.defeated,'Confira as perdas.')
  if(g.auto)flow.harm(g,target,m.damage,m.horror,'Efeito de carta',{direct:!!m.direct})
  else{
   q.stats.Vida=Math.max(0,q.stats.Vida-m.damage)
   q.stats.Sanidade=Math.max(0,q.stats.Sanidade-m.horror)
  }
  return q.name+' · '+m.damage+' dano / '+m.horror+' horror'
 }
 case 'condition':{
  control();check(!g.test&&['Abençoado','Amaldiçoado',''].includes(m.name),'Conclua o teste antes de ajustar a condição.')
  if(m.name)condition(q,m.name,kit.has(g,target,'Benção Sombria'),kit.health(g,target));else q.condition=null
  return q.name+' · '+(q.condition||'Sem bênção ou maldição')
 }
 case 'counter':{
  control()
  check(q.assets.includes(m.key),'Escolha um bem inicial.')
  q.counters??={};q.counters[m.key]=adjust(q.counters[m.key]||0,m.delta)
  return m.key+' · '+q.counters[m.key]
 }
 case 'exchange':return partner.exchange(g,i,m)
 case 'trade':{
  const remoteDuke=q&&q.spot!==p.spot&&kit.has(g,i,'Duque')&&kit.sameDistrict(g,i,target)
  check(Number.isInteger(target)&&q&&q!==p&&!p.defeated&&!q.defeated&&(g.house||q.spot===p.spot||remoteDuke),'Escolha outro investigador no seu espaço.')
  const extra=g.bonusAction?.seat===i&&g.bonusAction.name==='Trocar'
  if(g.auto&&(extra||p.used.at(-1)!=='Trocar'))spend(g,i,'Trocar')
  if(g.auto)check(g.house||(extra||g.turn===i)&&g.phase===0&&p.used.at(-1)==='Trocar','A troca precisa ser a ação atual.')
  if(remoteDuke){
   const duke=kit.list(g,i,false).find(r=>r.name==='Duque'&&!r.tradeLocked)
   if(duke){const st=kit.state(g,i,duke);if(st)st.usedPhase=stamp(g,'phase')}
  }
  if(['Pistas','Dinheiro','Espólios'].includes(m.key)){
   check(Number.isInteger(m.amount)&&m.amount>0&&p.stats[m.key]>=m.amount,'Quantidade inválida ou insuficiente.')
   p.stats[m.key]-=m.amount;q.stats[m.key]+=m.amount
   return 'Entregou '+m.amount+' de '+m.key+' a '+q.name
  }
  const assetName=typeof m.key==='string'&&m.key.startsWith('base:')?m.key.slice(5):m.key
  check(tradeableAsset(g,i,assetName)&&(m.amount==null||m.amount===1),'Quantidade inválida ou insuficiente.')
  transferStartingAsset(g,i,target,assetName)
  return 'Entregou '+assetName+' a '+q.name
 }
 case 'guided':
  check(g.auto&&m.name!=='Carta 9')
  return begin(g,i,m)
 case 'story':{
  const text=story.start(g,i,m.id)
  // A janela já mostra a primeira decisão. O botão começa o encontro e decide num toque só.
  return m.value==null?text:story.choose(g,i,{...m,a:'storyChoice',expected:g.revision})
 }
 case 'storyChoice':case 'storyManual':return story.choose(g,i,m)
 case 'strike':
  if(g.story){
   check(i===g.story.i&&g.story.steps[0]?.op==='shop'&&!g.story.steps[0].tried)
   g.story.steps[0].tried=true
  }
  return rumor.test(g,i,m)
 case 'endRoll':
  check(!g.test&&g.liveRoll&&g.roll.i===i)
  if(g.roll.skill==='Livre'&&!g.liveRoll._recorded){
   g.liveRoll._recorded=true
   recordRoll(g,i,{skill:'Livre',context:'Dados livres',dice:g.roll.dice,hits:g.roll.hits,rerolls:g.liveRoll._meta?.rerolls||0,rerolledDice:g.liveRoll._meta?.rerolledDice||0,initialHits:g.liveRoll._meta?.initialHits})
  }
  powers.finishRoll(g,i);g.liveRoll=null;return 'Teste concluído'
 case 'resolve':
  check(i===g.test?.i||host&&m.manual,'Aguarde o jogador que iniciou o teste.')
  if(g.test.favors){
   const seat=g.test.i
   if(!m.manual){
    powers.finishRoll(g,seat)
    g.players[seat].counters[favors]=g.roll.hits
   }
   g.test=null;g.liveRoll=null
   return favors+(m.manual?' · ajuste manual':' · $'+g.roll.hits+' para gastar até o próximo turno')
  }
  if(g.test.rumor)return rumor.resolve(g,g.test.i,m)
  if(g.test.story)return story.resolve(g,g.test.i,m)
  if(g.test.library)return opportunities.resolve(g,g.test.i,m)
  if(g.test.monsterEvent)return monsterRules.resolve(g,g.test.i,m)
  if(g.test.statusCard)return status.resolve(g,g.test.i,m)
  return resolve(g,g.test.i,m)
 case 'monsters':{
  turn();check(g.phase===1&&g.monsterRound!==g.round,'Fase dos monstros indisponível ou já resolvida.')
  g.monsterRound=g.round
  return creatures.phase(g,m.assist===true,m.first)
 }
 case 'monsterState':{
  const c=creatures.monsters(g).find(x=>x.id===m.id);check(c)
  if(g.auto&&m.state==='exhausted')check(!creatures.info(g,c).concealed&&creatures.canExhaust(c),'Este monstro não pode ficar exausto.')
  if(g.auto&&c.net!=null)check(m.state==='exhausted','Monstro preso na Rede de Pesca.')
  if(m.state==='engaged'){check(Number.isInteger(target)&&q&&!q.defeated&&q.spot===c.spot,'Escolha um investigador no mesmo espaço.');creatures.setState(c,target)}
  else{check(['ready','exhausted'].includes(m.state));creatures.setState(c,null,m.state==='exhausted')}
  return (creatures.info(g,c).concealed?cards[c.key].backName:cards[c.key].name)+' · '+(c.exhausted?'exausto':c.engaged==null?'preparado':'engajado a '+q.name)
 }
 case 'turn':admin();control();if(g.auto&&g.phase===0)check(!g.done.includes(target),'O investigador já concluiu o turno.')
  if(target!==g.turn){g.turn=target;startTurn(g)}return `Vez de ${q.name}`
 case 'yieldTurn':{
  check(g.phase!==1,'Não há ordem individual na fase dos monstros.')
  check(g.turn===i||host||mySeats.includes(g.turn),'Apenas quem está na vez pode passar a vez.')
  check(Number.isInteger(target)&&q&&target!==g.turn&&!q.defeated&&!g.done.includes(target),'Escolha outro investigador que ainda não jogou nesta fase.')
  const from=g.players[g.turn]
  g.turn=target;startTurn(g)
  return `${from.name} passou a vez temporariamente para ${q.name}`
 }
 case 'requestTurn':{
  check(g.phase!==1,'Não há ordem individual na fase dos monstros.')
  check(i!==g.turn&&!p.defeated&&!g.done.includes(i),'Você já está na vez ou já concluiu seu turno nesta fase.')
  g.turnRequest={from:i,to:g.turn}
  return `${p.name} pediu a vez para ${g.players[g.turn].name}`
 }
 case 'answerTurnRequest':{
  const req=g.turnRequest
  check(req,'Não há pedido de vez pendente.')
  if(m.accept){
   check(req.to===i||host,'Apenas quem está na vez pode aceitar o pedido.')
   const dest=g.players[req.from]
   check(dest&&!dest.defeated&&!g.done.includes(req.from),'O solicitante não pode assumir a vez agora.')
   const fromName=g.players[req.to].name
   g.turnRequest=null;g.liveRoll=null;g.triggers={}
   g.turn=req.from;startTurn(g)
   return `${fromName} cedeu a vez temporariamente para ${dest.name}`
  }
  check(req.to===i||req.from===i||host,'Sem permissão para responder ao pedido.')
  g.turnRequest=null
  return `${p.name} ${req.from===i?'cancelou':'recusou'} o pedido de vez`
 }
 case 'retrieve':{
  check(typeof m.kind==='string'&&typeof m.key==='string','Selecione uma carta para buscar.')
  if(m.kind==='condition'){
   if(['Abençoado','Amaldiçoado'].includes(m.key)){p.condition=m.key}
   else if(['Motivado','Fatigado'].includes(m.key)){p.mood=m.key}
   else check(false,'Condição inválida.')
   return `Busca manual (fora das regras) · condição ${m.key}`
  }
  if(m.kind==='asset'){
   check(Object.hasOwn(catalog.assets,m.key),'Bem indisponível.')
   if(!p.assets.includes(m.key))p.assets.push(m.key)
   return `Busca manual (fora das regras) · bem ${m.key}`
  }
  check(m.kind==='card'&&Object.hasOwn(cards,m.key)&&cards[m.key].deck!=='cenario','Carta indisponível.')
  const card=cards[m.key],d=card.deck
  for(const list of [g.piles[d],g.discards[d]]){
   if(!list)continue
   const idx=list.indexOf(m.key)
   if(idx>=0){list.splice(idx,1);break}
  }
  const toTable=m.zone==='table'
  const zone=toTable?(d==='arquivo'?'Códice':d==='monstros'?'Mapa':'Mesa'):'Mão'
  const owner=zone==='Mão'?i:null
  const spot=zone==='Mapa'?p.spot:null
  const created=put(g,m.key,zone,owner,spot)
  if(zone==='Mão'&&!['pactos','procurados','maculados'].includes(d))created.side='front'
  if(zone==='Mão')powers.received(g,created)
  if(zone==='Mapa'&&g.auto)creatures.engage(g,created)
  return `Busca manual (fora das regras) · ${card.deck==='arquivo'?'Arquivo #'+card.name:card.name} (${labels[d]||d})`
 }
 case 'phase':admin();return advance(g)
 case 'next':{
  turn();if(g.phase===1)return advance(g)
  if(g.phase===0&&g.auto){
   const endTasks=responses.endTurnTasks(g,g.turn)
   if(endTasks.length){
    creatures.queue(g,...endTasks,{type:'finishTurn',i:g.turn})
    return 'Fim do turno de '+p.name
   }
  }
  return completeTurn(g)
 }
 case 'stat':{
  control();const vals=m.board?g.track:q.stats;check(Object.hasOwn(vals,m.key))
  if(g.auto&&!m.board){
   if(m.delta===-1&&['Vida','Sanidade'].includes(m.key)){
    flow.harm(g,target,Number(m.key==='Vida'),Number(m.key==='Sanidade'),'Ficha · '+m.key)
    return q.name+' · −1 '+m.key
   }
   if(m.delta===1&&m.key==='Pistas')powers.clue(g,target)
   if(m.delta===-1&&m.key==='Espólios'&&vals.Espólios){powers.spendLoot(g,target,1);return 'Gastou um espólio'}
  }
  vals[m.key]=adjust(vals[m.key],m.delta)
  if(!m.board&&m.key==='Atraso'&&!vals.Atraso)q.wasDelayed=false
  return `${m.board?'Cenário':q.name} · ${m.key} ${vals[m.key]}`
 }
 case 'standUp':{
  turn()
  check(g.phase===0&&!p.defeated&&!g.test&&!g.question&&!g.story&&!g.bonusAction,'Não é possível levantar agora.')
  check(p.stats.Atraso>0,'Você não está atrasado.')
  check(p.used.length<kit.limit(g,i),'Você não tem ações restantes neste turno para pular.')
  p.stats.Atraso=0;p.wasDelayed=false;p.limit=(p.limit??2)-1;p.skippedActions=(p.skippedActions||0)+1
  if(g.triggers)delete g.triggers[i]
  g.liveRoll=null
  if(p.witchRepeat)delete p.witchRepeat
  return 'Levantou o marcador (pulou uma ação · §419.2)'
 }
 case 'action':
  if(!g.bonusAction)turn();check(actionList.includes(m.name))
  if(g.auto){spend(g,i,m.name);if(m.name==='Coletar recursos'){p.stats.Dinheiro++;powers.trigger(g,i,'collect');if(p.counters?.Herança!=null)p.counters.Herança+=2;emit(g,i,'collect',1,1,responses.collectEffects(g,i))}}
  else p.used=[...p.used,m.name].slice(-10)
  return m.name
 case 'clear':control();q.used=[];q.skippedActions=0;if((q.limit??2)<2)q.limit=2;delete q.witchRepeat;delete q.endTurnUsed;return `Reiniciou ações de ${q.name}`
 case 'focus':{
  control();check(Object.hasOwn(people[q.hero].skills,m.key))
  if(m.delta===1){
   const max=1+Number(kit.has(g,target,'Superar Todas as Adversidades'))+Number(kit.has(g,target,'Miles Crown'))
   if(q.focus.filter(x=>x===m.key).length<max)q.focus.push(m.key)
  }else if(m.delta===-1){
   const idx=q.focus.indexOf(m.key)
   if(idx>=0)q.focus.splice(idx,1)
  }else{
   if(q.focus.includes(m.key))q.focus=q.focus.filter(x=>x!==m.key);else q.focus.push(m.key)
  }
  return `Concentração · ${m.key}`
 }
 case 'roll':case 'reroll':{
  if(a==='roll'){
   check(Number.isInteger(m.mod)&&Math.abs(m.mod)<=30&&(m.skill==='Livre'||Object.hasOwn(h.skills,m.skill)))
   powers.roll(g,i,m.skill,m.mod,'Teste',m)
   const card=story.pending(g,i)
   if(card&&m.skill!=='Livre')card.manualRoll={skill:m.skill,mod:m.mod,sequence:g.roll.sequence}
  }else powers.reroll(g,i,m)
  return `${g.roll.skill} · ${g.roll.dice.join(' ')} · ${g.roll.hits} sucesso(s)`
 }
 case 'chapter':{
  const mctx=mapOf(g,catalog)
  if(m.step==='terrorResist'){
   turn();check(findCodex(g,cards,61),'Carta 61 não está no códice.')
   const nb=districtOf(p.spot,mctx)
   const cnt=g.tokens.filter(t=>t.type==='Terror'&&t.spot===nb).length+(g.terrorAttached?.[nb]?.length||0)
   check(cnt>0,'Não há terror na sua vizinhança.')
   return begin(g,i,{name:'Carta 61',skill:'Influência',mod:m.mod||0})
  }
  turn();if(['cultists','early'].includes(m.step))check(Object.hasOwn(mctx.spots,m.spot));return chapter(g,{...m,player:i},{check,shuffle,id,put,take,cards,creatures,adjacent:mctx.adjacent,spend,begin,map:mctx,kit,powers,event,draw,remove})
 }
 case 'addMyth':admin();check(Number.isInteger(m.index)&&(myth[m.index]||catalog.extraMyth?.[m.index]));g.bag.push(m.index);shuffle(g.bag);return `Adicionou ao Mito · ${mythInfo(m.index).name}`
 case 'token':if(m.type==='Perdição')doom(g,m.spot);else marker(g,m.type,m.spot);return `${m.type} · ${m.spot}`
 case 'remove':{const t=g.tokens.find(t=>t.id===m.id);check(t);remove(g,t);return `Retirou ${t.type} · ${t.spot}`}
 case 'move':case 'rotate':{
  let t=g.tokens.find(t=>t.id===m.id)||g.table.find(t=>t.id===m.id&&t.spot&&t.owner===null)
  if(m.id==='player'){control();t=q}
  check(t);if(a==='rotate'){t.angle=(t.angle+45)%360;return 'Girou uma peça'}
  check(Object.hasOwn(mapOf(g,catalog).spots,m.spot));const old=t.spot
  if(t===q)creatures.relocate(g,target,m.spot)
  else{
   if(t.key&&cards[t.key]?.tts===EPIC_TTS[60]&&old!==m.spot&&g.auto&&scenarioId(g)==='silence_of_tsathoggua'&&findCodex(g,cards,58)?.side==='front'){
    const note=applyTsathogguaTransition(g,t,old,m.spot,{cards,creatures,defeat})
    creatures.setState(t,null,!!t.exhausted)
    if(g.status==='game')creatures.engage(g,t)
    return note
   }
   t.spot=m.spot
   if(t.key){creatures.setState(t,null,!!t.exhausted);if(g.auto)creatures.engage(g,t)}
   if(t.chapter===4&&t.type==='Vermelho')g.epicenter=t.spot
   if(t.chapter===4&&t.type==='Azul')g.ritualSpot=t.spot
  }
  return `${t.name||t.type||creatures.displayName(t)} · ${old} → ${t.spot}`
 }
 case 'reserve':{
  admin()
  check(g.expanded&&g.auto&&!g.test&&catalog.reserve?.includes(m.name),'Monstro indisponível na reserva.')
  const mctx=mapOf(g,catalog)
  check(mctx.adjacent[m.spot]&&Object.hasOwn(mctx.adjacent,m.spot)&&m.spot!==creatures.closedSpot(g),'Escolha um local aberto.')
  const available=Object.keys(cards).filter(k=>cards[k].reserve&&cards[k].backName===m.name&&!g.table.some(c=>c.key===k))
  check(available.length,'Todos os exemplares já estão na mesa.')
  const c=put(g,available[randomInt(available.length)],'Mapa',null,m.spot)
  creatures.engage(g,c)
  return 'Reserva · '+m.name+' em '+m.spot
 }
 case 'draw':{turn();return draw(g,m.deck,i,m.hand?'Mão':m.shop&&m.deck==='itens'?'Vitrine':'Mesa',!!m.bottom)}
 case 'encounter':{
  turn()
  if(g.auto)check(!p.defeated&&(g.house||g.phase===2&&g.turn===i&&!p.encounter&&!creatures.blocks(g,i)),'Encontro indisponível. Confira a fase, o turno e o engajamento.')
  const spot=m.spot??p.spot
  if(spot!==p.spot){
   check(m.hand&&walk(g,i).includes(spot),'Andarilho exige um espaço adjacente disponível e só pode ser usado uma vez por rodada.')
   kit.state(g,i,kit.list(g,i).find(r=>r.name==='Andarilho')).roundUsed=g.round
  }
  const mctx=mapOf(g,catalog),rawNb=mctx.spots[spot][2],nb=districtOf(spot,mctx)
  if(g.auto&&!p.terrorDone&&g.terrorAttached?.[nb]?.length){
   const list=g.terrorAttached[nb],pick=randomInt(list.length),k=list.splice(pick,1)[0]
   const c=put(g,k,m.hand?'Mão':'Mesa',i,null)
   c.encounter=spot;c.terrorEncounter=true;c.terrorNb=nb;c.side='front'
   c.encounterTerror=g.tokens.filter(t=>t.type==='Terror'&&t.spot===nb).length
   if(g.auto)story.start(g,i,c.id)
   return 'Encontro de Terror · '+cards[k].name
  }
  p.encounter=true
  if(rawNb==='futuro'){
   check(g.table.some(c=>c.zone==='Códice'&&cards[c.key].name==='9'),'Confira a carta 9.')
   recordEncounter(g,i,'O Futuro')
   flow.harm(g,i,0,2,'O Futuro');return 'O Futuro · sofreu dois horrores'
  }
  const d=rawNb==='rotas_viagem'?'rotas_viagem':anomaly(g,nb)?'anomalias':rawNb
  const result=draw(g,d,i,m.hand?'Mão':'Mesa')
  const c=g.table.at(-1);c.encounter=spot;c.encounterSeat=i
  if(d==='anomalias')c.encounterDoom=count(g,nb,spot)
  if(spot!==p.spot){c.walkFrom=p.spot;c.walkTurn=g.turnId}
  return result
 }
 case 'fetch':{turn();const d=m.deck;check(['arquivo','especiais'].includes(d));const key=take(g,d,c=>c.name===m.name);put(g,key,d==='arquivo'?'Códice':'Mesa');return `${labels[d]} · ${m.name}`}
 case 'shuffle':{turn();check(Object.hasOwn(g.piles,m.deck));shuffle(g.piles[m.deck]);return `Embaralhou ${labels[m.deck]}`}
 case 'recover':{turn();check(Object.hasOwn(g.piles,m.deck));const k=g.discards[m.deck].pop();check(k);put(g,k);return `Recuperou ${cards[k].name}`}
 case 'card':{
  const c=['discard','top','bottom','retry'].includes(m.op)&&g.table.find(c=>c.id===m.id)
  if(c&&!m.abandon&&!c.manualTest&&story.pending(g,i)===c)check(false,'Este encontro ainda não foi resolvido. Resolva-o, ou confirme que quer devolver a carta sem aplicar o resultado.','unresolved_encounter')
  return useCard(g,i,m)
 }
 case 'myth':turn();check(!g.auto||g.turn===i,'Aguarde seu turno do Mito.');return mythos(g,i)
 case 'event':turn();check(['clue','burst','doom'].includes(m.kind));return event(g,m.kind)
 case 'notes':check(typeof m.text==='string');g.notes=m.text.slice(0,3000);return 'Atualizou o diário'
 default:check(false,'Operação não suportada.','unsupported_rule')
 }
}
function defeat(g,i,retired=false,devoured=false){
 const p=g.players[i]
 if(p.defeated||!retired&&!devoured&&p.stats.Vida&&p.stats.Sanidade)return
 p.defeated=true;p.retired=retired;g.retired.push(p.hero);if(!retired){g.track.Perdição++;onVictimDefeated(g,cards);onKeyInvestigatorDefeated(g,p.hero,cards,creatures,{put,shuffle})}
 if(g.auto)onPale90Defeated(g,i,cards,creatures)
 if(g.auto&&scenarioId(g)==='the_pale_lantern'){
  const c90=g.table.find(c=>c.owner===i&&cards[c.key]?.name==='90'&&c.side==='front')
  if(c90){c90.zone='Códice';c90.owner=null}
 }
 if(g.test?.i===i&&g.suspended)powers.resumeTest(g,i,0,true)
 if(g.test?.i===i)g.test=null
 if(g.roll?.i===i)g.liveRoll=null
 for(const c of creatures.engaged(g,i))creatures.setState(c,null,true)
 for(const c of [...g.table])if(c.owner===i)useCard(g,i,{op:'discard',id:c.id})
 if(p.assets.includes('Sonhos Agourentos'))g.piles.monstros=g.piles.monstros.filter(k=>k!=='observador')
 p.assets=[];p.focus=[];p.used=[]
 for(const key of stats)p.stats[key]=0
 if(new Set(Object.values(people).map(x=>x.identity)).size-new Set(g.retired.map(k=>people[k].identity)).size<g.players.length){
  g.status='Derrota';g.ending='Sem investigadores disponíveis'
 }
 return people[p.hero].name+(retired?' aposentado · substitua no fim da rodada':' derrotado · +1 perdição no cenário')
}
// Prévia privada, sem sorteio, custo ou mutação da sala.
export function preview(g,i,command){
 check(['guided','roll','activate','chapter','strike','story','storyChoice'].includes(command?.a))
 if(command.a==='story')check(command.value==='test')
 if(command.a==='storyChoice')check(command.value==='test'&&['pay','test'].includes(g.story?.steps[0]?.op))
 if(command.a==='chapter')check(['transfer','veilProbe','echoesLinkTest','echoes36Close','shots44Action','shots45DoubleCross','shots46Pacify','shots50Break','silence57Test','terrorResist','pale77Action','pale78Action','pale82Steal','pale83Purify','ithaqua95Place','ithaquaFlipMarker','rlyeh110Call','rlyeh113To116Hold','bound123Seal','bound126Bind','dead141Free','key154Lock'].includes(command.step))
 if(command.a==='activate')check(kit.list(g,i).some(r=>r.id===command.id&&(r.cost||['job','bag'].includes(r.op))))
 check(!Object.hasOwn(command,'internalCarry'))
 const next=structuredClone(snapshot(g));next.preview=true
 try{act(next,i,command)}catch(e){if(e.plan)return e.plan;throw e}
 check(false,'Esta ação não requer um teste.')
}
export function apply(g,i,m,opts={}){
 check(g.players[i]&&!Object.hasOwn(m,'internalCarry'))
 if(m.profileId!=null)check(m.profileId===(g.profileId||OFFICIAL_PROFILE),'Perfil da partida divergente.','profile_mismatch')
 if(m.contractVersion!=null)check(m.contractVersion===(g.contractVersion||CONTRACT_VERSION),'Versão do contrato incompatível.','version_mismatch')
 if(m.contentVersion!=null)check(m.contentVersion===(g.contentVersion||CONTENT_VERSION),'Versão de conteúdo incompatível.','content_version_mismatch')
 const isBot=!!(opts?.isBot||opts?.role==='bot')
 if(isBot){
  const botBlocked=['undo','mode','finish','leader','turn','addMyth','reserve','retrieve','fetch','shuffle','recover','token','remove','rotate','move','pause']
  check(!botBlocked.includes(m.a),'Um bot não pode alterar controles administrativos ou corrigir a mesa.','not_authorized')
  check(!(m.a==='resolve'&&m.manual),'Um bot não pode encerrar testes manualmente.','not_authorized')
  check(!(m.player!=null&&m.player!==i&&['stat','injury','condition','focus','clear','replace','hero','counter'].includes(m.a)),'Um bot não pode decidir ou ajustar outro assento.','not_authorized')
  check(!(m.confirmRule===true&&!(m.a==='guided'&&m.name==='Mover')),'Um bot não pode autorizar exceções manuais de regra.','not_authorized')
 }
 const cached=findReceipt(g,i,m)
 if(cached)return g
 const expected=m.expected??m.expectedRevision
 if(expected!=null)check(g.revision===expected,'A mesa mudou. Confira a prévia novamente.','stale_revision')
 const isHost=isBot?false:(opts?.isHost??(i===0))
 if(m.a==='undo'){
  const restored=undo(g,i,m,check,isHost)
  if(m.commandId!=null){
   restored.commandReceipts=[...(restored.commandReceipts||[]).slice(-63),{key:i+':'+m.commandId,commandId:m.commandId,seat:i,hash:canonicalDigest(m),revision:restored.revision,text:restored.log?.at(-1)?.text||'undo'}]
  }
  return restored
 }
 const next=structuredClone({...snapshot(g),chat:g.chat,elapsed:g.elapsed||0,paused:!!g.paused,commandReceipts:g.commandReceipts||[]})
 next.history=g.history||[]
 let text=act(next,i,m,opts)
 if(g.table&&next.table&&next.auto&&(g.turn!==next.turn||g.phase!==next.phase||next.players[i].used.length>g.players[i].used.length||m.a==='standUp'))creatures.reengage(next,g.turn)
 if(g.bonusAction?.driveAfter&&!next.bonusAction){
  const seat=g.bonusAction.seat
  const spaces=creatures.moves(next,seat,2).map(m=>m.spot)
  if(spaces.length)creatures.queue(next,{type:'pickMove',i:seat,range:2,title:'Caminhão de Entrega · destino depois da troca',spaces:[next.players[seat].spot,...spaces]})
 }
 for(const loan of next.loans||[]){
  if(loan.used||loan.round!==next.round)continue
  const id='loan:'+loan.item
  if(i===loan.to&&(m.a==='activate'&&m.id===id||m.a==='reroll'&&m.resource===id)||
   g.roll?.i===loan.to&&g.liveRoll?.selected.includes(id)&&next.liveRoll!==undefined&&(!next.liveRoll||next.roll?.i!==loan.to))loan.used=true
 }
 if(g.astral&&next.astral&&(next.players[g.astral.i].used.length>g.players[g.astral.i].used.length||m.a==='standUp'))next.astral.acted=true
 if(next._manualException){
  const ex=next._manualException;delete next._manualException
  next.manualExceptions=[...(next.manualExceptions||[]),{revision:next.revision+1,seat:i,actor:next.players[i].name,actorType:'human',command:ex.command,name:ex.name,issues:ex.issues,reason:ex.reason,reasonSource:ex.reasonSource,trainingExcluded:true}]
  next.trainingExcluded=true
  if(next.house){
   text='Regra da mesa · '+text+(ex.reasonSource==='explicit'?' · Motivo: '+ex.reason:'')+' · '+next.house
   delete next.house
  }
 }else if(next.house){text='Regra da mesa · '+text+' · '+next.house;delete next.house}
 if(g.table&&next.auto&&!g.bonusAction?.copied){
  const previous=g.players[i].witchRepeat
  const action=next.players[i].used.length>g.players[i].used.length?next.players[i].used.at(-1):null
  const repeated=!!previous&&previous===action
  if(repeated&&next.test)next.test.witchRepeat=action
  if(!next.test){
   if(repeated||['action','guided','trade'].includes(m.a)&&action)partner.offer(next,i,action,repeated)
   if(m.a==='resolve'&&g.test&&!g.suspended&&!m.manual&&!g.test.copied&&!g.test.favors&&!g.test.story&&!g.test.rumor&&!g.test.library&&!g.test.monsterEvent&&!g.test.statusCard){
    const pool=g.roll?.initialCount??g.roll?.dice?.length??null
    partner.offer(next,i,g.test.witchRepeat||g.test.name,!!g.test.witchRepeat,pool)
   }
  }
 }
 if(g.bonusAction&&next.test&&!g.test){next.test.bonus=true;if(g.bonusAction.copied)next.test.copied=true}
 let notified=g.track?.Perdição
 function notifyDoom(){
  if(next.auto&&next.table&&scenarioId(next)==='silence_of_tsathoggua'&&findCodex(next,cards,58)?.side==='front'&&next.track?.Perdição>notified){
   const delta=next.track.Perdição-notified
   next.track.Perdição=notified
   const notes=[]
   for(let n=0;n<delta&&next.status==='game';n++){
    const note=onTsathogguaDoom(next,{cards,creatures,defeat})
    if(note)notes.push(note)
   }
   if(notes.length){
    text=[text,...notes].filter(Boolean).join(' · ')
    next.log=[...next.log,{i,text:notes.join(' · ')}].slice(-100)
   }
   notified=next.track?.Perdição
   return
  }
  if(next.auto&&next.table&&scenarioId(next)==='dreams_of_rlyeh'&&next.track?.Perdição>notified){
   const delta=next.track.Perdição-notified
   for(let n=0;n<delta;n++)onRlyeh107Doom(next,cards,mapOf(next,catalog))
  }
  if(next.auto&&next.table&&next.status==='game'&&scenarioId(next)==='dreams_of_rlyeh'&&next.track?.Perdição>=10){
   const standNote=checkRlyehFinalStand(next,cards,creatures)
   if(standNote){
    text=[text,standNote].filter(Boolean).join(' · ')
    next.log=[...next.log,{i,text:standNote}].slice(-100)
   }
  }
  for(let n=notified;n<next.track?.Perdição;n++)next.players.forEach((_,j)=>emit(next,j,'scenarioDoom'))
  notified=next.track?.Perdição
 }
 let capacity=g.table?kit.shopSize(g):5,plague=g.rumor?.kind==='plague'
 function syncTable(){
  if(!next.auto||!next.table)return
  const size=kit.shopSize(next),sick=next.rumor?.kind==='plague'
  if(size<capacity)creatures.queue(next,{type:'stock',i:next.leader})
  if(size>capacity)while(next.table.filter(c=>c.zone==='Vitrine').length<size&&next.piles.itens.length)draw(next,'itens',i,'Vitrine')
  capacity=size
  if(plague!==sick)for(const p of next.players)if(!p.defeated)p.stats.Vida=Math.max(0,p.stats.Vida+(sick?-1:1))
  plague=sick
 }
 notifyDoom()
 // Um acerto pode abrir outra compra, um teste ou uma manchete inteira.
 // Retomar a fila anterior só quando todas as decisões internas terminarem.
 let collected=false
 while(next.status==='game'){
  syncTable()
  if(next.steps?.length&&!next.question&&!next.test?.rumor&&!next.test?.statusCard){
   flow.advance(next)
   syncTable()
   notifyDoom()
  }
  if(next.question||next.test||next.bonusAction||next.status!=='game'){
   if(!collected)responses.collect(g,next,m,i)
   break
  }
  if(next.steps?.length)continue
  if(next.story){
   if(m.assist===true&&!next.story.headline)next.story.waitForReader=true
   story.advance(next)
   syncTable()
   notifyDoom()
   if(next.steps?.length)continue
   if(next.story){
    if(!collected)responses.collect(g,next,m,i)
    break
   }
  }
  if(!collected){collected=true;responses.collect(g,next,m,i)}
  if(!next.afterEffects?.length)break
  next.steps=next.afterEffects.pop()
  if(!next.afterEffects.length)delete next.afterEffects
 }
 if(next.status==='game'&&next.auto&&m.a!=='finish'){
  if(next.astral?.acted&&!next.test&&!next.question){
   next.players[next.astral.i].spot=next.astral.origin;next.astral=null
  }
  for(const c of next.table.filter(c=>c.conditionMonster&&(c.engaged==null||next.players[c.engaged].defeated)))useCard(next,i,{id:c.id,op:'discard'})
  const details=next.players.map((_,idx)=>defeat(next,idx))
  const checkEnd=next.track.Perdição!==g.track?.Perdição||next.futureClues!==g.futureClues||next.scenarioMarkers!==g.scenarioMarkers||next.tokens?.length!==g.tokens?.length||m.a==='mode'||m.a==='fetch'||m.a==='chapter'
  text=[text,...details,checkEnd&&ending(next,cards)].filter(Boolean).join(' · ')
 }
 if(m.assist===true&&next.table&&!['chat','pause','save','notes'].includes(m.a)){
  const applied=new Set()
  while(true){
   const trigger=codexTrigger(next)
   if(!trigger?.step||applied.has(trigger.step)||trigger.streets&&trigger.streets.length!==1)break
   applied.add(trigger.step)
   const result=act(next,next.turn,{a:'chapter',step:trigger.step,spot:trigger.streets?.[0]})
   text=[text,result].filter(Boolean).join(' · ')
   if(next.steps?.length)flow.advance(next)
   if(next.status==='game')text=[text,ending(next,cards)].filter(Boolean).join(' · ')
  }
 }
 if(next.auto&&next.table)kit.looseEnchantments(next)
 diffMetrics(g,next,i,m,cards)
 if(text)next.log=[...next.log,{i,text}].slice(-100);next.revision++;record(g,next,m,i,text)
 if(m.commandId!=null){
  next.commandReceipts=[...(next.commandReceipts||[]).slice(-63),{key:i+':'+m.commandId,commandId:m.commandId,seat:i,hash:canonicalDigest(m),revision:next.revision,text:text||m.a}]
 }
 return next
}
export function submit(g,i,m,opts={}){
 const cached=findReceipt(g,i,m)
 if(cached)return {game:g,receipt:cached}
 const next=apply(g,i,m,opts)
 const rec=m?.commandId!=null?next.commandReceipts?.at(-1):null
 return {game:next,receipt:rec?{commandId:rec.commandId,revision:rec.revision,text:rec.text,seat:rec.seat,replayed:false}:null}
}
// A vista nunca contém as pilhas, os resultados futuros, caminhos de arquivos ou as mãos de terceiros.
function eventTop(g){
 const key=g.discards.eventos.at(-1)
 if(!key)return null
 const {nb}=cards[key]
 return {id:'event-'+createHash('sha256').update(String(key)).digest('hex').slice(0,20),name:'Evento · '+labels[nb],nb,deck:'eventos',side:'front',zone:'Descarte'}
}
export function view(g,i,opts={}){
 const {history,metrics:_rawMetrics,story:encounter,receipts,commandReceipts,piles,discards,bag,drawn,table,steps,afterEffects,blockedReckon,triggers,liveRoll,suspended,loans,_manualException,...visible}=g
 visible.paused=!!g.paused
 visible.contractVersion=g.contractVersion||CONTRACT_VERSION
 visible.contentVersion=g.contentVersion||CONTENT_VERSION
 visible.profileId=g.profileId||OFFICIAL_PROFILE
 visible.trainingExcluded=Boolean(g.trainingExcluded||g.manualExceptions?.length)
 visible.manualExceptions=(g.manualExceptions||[]).map(e=>({...e}))
 if(!piles)return opts?.lang?localizeView(visible,opts.lang):visible
 visible.metrics=projectMetrics(g,i)
 visible.receipt=receipts?.[i]??null
 visible.story=encounter?(encounter.i===i&&!g.test&&!g.question?story.prompt(g):encounter.headline?{i:encounter.i,headline:encounter.headline}:{i:encounter.i}):null
 visible.walk=walk(g,i)
 // Durante o teste, o que ele vale continua à vista de quem o faz.
 if(encounter?.i===i&&!encounter.headline&&g.test?.story)visible.story={i,...story.stakes(g)}
 visible.guided=!encounter&&!g.test&&!g.question?story.summary(g,i):null
 visible.guidedEvent=!encounter&&!g.test?story.pending(g,i)?.id??null:null
 visible.bonusAction=g.bonusAction||null
 visible.undo=historyView(g,i,opts?.isHost??(i===0));visible.pending=steps?.length||0
 visible.players=g.players.map(({gear,usage,...p},j)=>({...p,actionLimit:kit.limit(g,j)}))
 visible.question=g.question??null
 const q=g.question
 if(q&&q.seat!==i&&!(q.type==='pick'&&!q.personal&&i===0))visible.question={seat:q.seat,type:'waiting',...(q.pays?.i===i?{pays:q.pays}:{})}
 else if(q?.pays&&q.pays.i!==i){const {pays:_,...rest}=q;visible.question=rest}
 visible.rumor=g.rumor?{id:g.rumor.id,name:g.rumor.name,kind:g.rumor.kind,count:g.rumor.count,effect:g.rumor.effect,surcharge:surcharge(g,i)}:null
 visible.resources=powers.view(g,i)
 visible.opportunities=opportunities.view(g,i)
 visible.talents=powers.talents(g,i)
 if(g.auto&&!g.test&&!g.question&&!g.story&&!g.bonusAction){
  for(const r of [...visible.resources,...visible.talents]){
   if(r.available||!['action','attack','evade'].includes(r.when))continue
   const reasons=restrictions(g,i,powers.actionName(r),{allowEngaged:['wither','ruin'].includes(r.op)})
   if(reasons.length&&powers.canUse({...g,house:true},i,r))r.review=reasons.join(' ')
  }
 }
 visible.skills=Object.fromEntries(Object.keys(people[g.players[i].hero].skills).map(k=>[k,kit.skill(g,i,k)]))
 visible.moveLimit=kit.mod(g,i,'move',2)
 visible.wardEngaged=!!kit.mod(g,i,'wardEngaged')
 visible.repeatAttack=!!kit.mod(g,i,'repeatAttack')
 visible.rolling=!!liveRoll
 visible.bonuses=g.roll?.i===i?liveRoll?.names||[]:[]
 visible.actionLimit=kit.limit(g,i)
 visible.focusLimit=kit.focusLimit(g,i)
 visible.eventTop=eventTop(g)
 visible.remaining=bag.length;visible.counts={};visible.discard={}
 for(const [d,p] of Object.entries(piles)){visible.counts[d]=p.length;visible.discard[d]=discards[d].length}
 const mctx=mapOf(g,catalog)
 visible.scenario=scenarioId(g)
 visible.mapSpaces=Object.keys(mctx.adjacent)
 visible.closedSpot=creatures.closedSpot(g)||null
 visible.scenarioMarkers=g.scenarioMarkers||0
 const count=g.initialCount??g.players.length
 const st=g.scenarioState||{}
 visible.scenarioState={
  lodgeAllied:st.lodgeAllied??null,
  setAsideLinksCount:st.setAsideLinks?.length||0,
  attachedLinks:st.attachedLinks||[],
  echoesLink:(()=>{const l=echoesLinkForDistrict(g,districtOf(g.players[i].spot,mctx),cards);const w=st.echoesLinkWindow;return l&&(!g.auto||(w&&w.seat===i&&w.number===l.number&&w.round===g.round))?l.number:null})(),
  stances:scenarioId(g)==='shots_in_the_dark'?gangStances(g,cards):null,
  tokenTotal:scenarioId(g)==='shots_in_the_dark'?shotsTokenTotal(g):0,
  gangDamage:st.gangDamage||0,
  gangHorror:st.gangHorror||0,
  whiteMarker46:!!st.whiteMarker46,
  victims:st.victims||0,
  strongholdClues:st.strongholdClues||{obannion:0,sheldon:0},
  fortressDamage:st.fortressDamage||0,
  fortressHp:4*count,
  obannionLeft:st.obannion?.length||0,
  sheldonLeft:st.sheldon?.length||0,
  removedTiles:st.removedTiles||[],
  revealed54:st.revealed54||[],
  markerPlacedTurn:st.markerPlacedTurn??null,
  virtualTargets:virtualAttackTargets(g,g.players[i].spot,cards),
  clues121:st.clues121||0,
  doom122:st.doom122||0,
  appeal122:st.appeal122??null,
  clues126:st.clues126||0,
  seals123:st.seals123||[],
  whiteTokens127:st.whiteTokens127||{},
  hiddenPathPos:st.hiddenPathPos??0,
  hiddenPathCoords:scenarioId(g)==='dead_cry_out'?hiddenPathCorner(st.hiddenPathPos??0,-11.15):null,
  bystandersCount:table.filter(c=>c.zone==='Mapa'&&c.bystander).length,
  green143:st.green143||0,
  underworldAdded:!!st.underworldAdded,
  clues154:st.clues154||0,
  whisperOwner:(findCodex(g,cards,158)||findCodex(g,cards,159))?.whisperOwner??null,
  whisperDoom:(findCodex(g,cards,158)||findCodex(g,cards,159))?.whisperDoom||0,
  relicsRevealed:st.relicsRevealed||0,
  relicsOwned:table.filter(c=>c.owner!=null&&!g.players[c.owner]?.defeated&&['68','69','70'].includes(cards[c.key]?.name)).length,
  tyrants65Chosen:st.tyrants65Chosen??null,
  investigationCount:st.investigationDeck?.length||0,
  codex87Doom:st.codex87Doom||0,
  codex87Clues:st.codex87Clues||0,
  codex87Focus:st.codex87Focus||[],
  clues90:st.clues90||0,
  ithaquaSheetMarkers:st.ithaquaSheetMarkers||{},
  rlyehBranch:st.rlyehBranch||null,
  rlyehBranchDoom:st.rlyehBranchDoom||0,
  dagonDefeated:!!st.dagonDefeated,
  hydraDefeated:!!st.hydraDefeated,
 }
 visible.terrorAttached=Object.fromEntries(Object.entries(g.terrorAttached||{}).map(([k,v])=>[k,v.length]))
 visible.activeTravelByType=mctx.activeTravelByType||{car:[],ferry:[],train:[]}
 visible.special=piles.especiais.map(k=>cards[k].name).sort();visible.unstable=creatures.unstable(g)
 visible.unstableArea=labels[visible.eventTop?.nb??mctx.spots[mctx.initial][2]]
 visible.moves=creatures.moves(g,i)
 visible.restrictions=Object.fromEntries(actionList.map(n=>[n,g.auto?restrictions(g,i,n):[]]))
 visible.leaderStreets=creatures.closestStreets(g.players[g.leader].spot,g)
 if(g.turn===i)visible.codexTrigger=codexTrigger(g)||null
 if(g.auto&&g.phase===1&&g.monsterRound!==g.round){
  visible.activationIds=creatures.activationIds(g)
  if(!visible.activationIds.length)visible.firstAttack=creatures.attackQueue(g)[0]||null
 }
 visible.blocked=creatures.blocks(g,i)
 visible.tokens=g.tokens.map(({secret,...t})=>t)
 visible.table=table.filter(t=>t.owner==null||t.owner===i).map(({key,stored,roundUsed,usedPhase,tradeLockedRound,publicConcealed,...c})=>{
  if(publicConcealed)return {...c,name:publicConcealed.name,deck:publicConcealed.deck,monster:{...publicConcealed.monster}}
  const card=cards[key],monster=!c.converted&&(c.conditionMonster||card.deck==='monstros'||card.epic)?creatures.info(g,{key,...c}):undefined
  if(monster?.keywords?.includes('enorme'))monster.engagedHere=creatures.engaged(g,i).some(x=>x.id===c.id)
  const hidden=monster?.concealed&&g.auto
  return {...c,price:c.zone==='Vitrine'?kit.definition(key,g)?.price+surcharge(g,i):undefined,
   name:hidden?card.backName:c.name||card.name,deck:c.conditionMonster?'monstros':card.deck,nb:card.nb,band:bandFor(card.tts,c.encounterTerror??c.encounterDoom),
   monster:hidden?{concealed:true,speed:monster.speed,elusive:monster.elusive,spawn:monster.spawn}:monster}
 })
 return opts?.lang?localizeView(visible,opts.lang):visible
}
export function project(g,i,opts={}){
 return localizeView(view(g,i,{...opts,lang:undefined}),opts?.lang)
}
export function blindGameForSeat(g,seat){
 check(g?.players?.[seat],'Assento inválido para simulação.')
 const blindState=g.scenarioState?structuredClone(g.scenarioState):{}
 for(const k of ['obannion','sheldon','setAsideLinks','underworldEvents','investigationDeck','declan']){
  if(Array.isArray(blindState[k]))blindState[k]=Array(blindState[k].length).fill('__hidden__')
 }
 if(blindState.rlyehEvents&&typeof blindState.rlyehEvents==='object'){
  for(const [k,list] of Object.entries(blindState.rlyehEvents))if(Array.isArray(list))blindState.rlyehEvents[k]=Array(list.length).fill('__hidden__')
 }
 const clone={
  schema:g.schema,
  contractVersion:g.contractVersion||CONTRACT_VERSION,
  contentVersion:g.contentVersion||CONTENT_VERSION,
  profileId:g.profileId||OFFICIAL_PROFILE,
  ...(g.variantDefs?{variantDefs:structuredClone(g.variantDefs)}:{}),
  ...(g.allowManualExceptions===false?{allowManualExceptions:false}:{}),
  code:g.code,scenario:g.scenario,status:g.status,auto:g.auto,
  leader:g.leader,turn:g.turn,phase:g.phase,round:g.round,revision:g.revision,
  expanded:g.expanded,initialCount:g.initialCount,monsterRound:g.monsterRound,
  turnId:g.turnId,epicenter:g.epicenter,ritualSpot:g.ritualSpot,
  futureClues:g.futureClues,scenarioMarkers:g.scenarioMarkers,
  lastMyth:g.lastMyth,lastMythName:g.lastMythName,mythDetail:g.mythDetail,
  burst:g.burst?structuredClone(g.burst):undefined,
  ending:g.ending,notes:'',chat:[],log:[],
  done:structuredClone(g.done||[]),
  retired:structuredClone(g.retired||[]),
  track:structuredClone(g.track||{Perdição:0,Pistas:0,Terror:0}),
  rumor:g.rumor?structuredClone(g.rumor):null,
  test:g.test?structuredClone(g.test):null,
  roll:g.roll?structuredClone(g.roll):null,
  liveRoll:g.liveRoll&&g.roll?.i===seat?structuredClone(g.liveRoll):null,
  question:g.question?(g.question.seat===seat?structuredClone(g.question):{seat:g.question.seat,type:'waiting'}):null,
  story:g.story&&g.story.i===seat?structuredClone(g.story):null,
  bonusAction:g.bonusAction?structuredClone(g.bonusAction):null,
  astral:g.astral?structuredClone(g.astral):null,
  triggers:g.triggers?.[seat]?{[seat]:structuredClone(g.triggers[seat])}:{},
  loans:(g.loans||[]).filter(l=>l.to===seat||l.from===seat).map(l=>structuredClone(l)),
  scenarioState:blindState,
  terrorAttached:Object.fromEntries(Object.entries(g.terrorAttached||{}).map(([k,v])=>[k,Array(v.length).fill('__hidden__')])),
  tokens:(g.tokens||[]).map(({secret,...t})=>structuredClone(t)),
  players:(g.players||[]).map((p,j)=>{
   if(j===seat)return structuredClone(p)
   const {gear,usage,...pub}=p
   return structuredClone({...pub,gear:{},usage:{}})
  }),
  piles:g.piles?Object.fromEntries(Object.entries(g.piles).map(([d,list])=>[d,d==='especiais'?[...list]:Array(list.length).fill('__hidden__')])):undefined,
  discards:g.discards?Object.fromEntries(Object.entries(g.discards).map(([d,list])=>[d,d==='eventos'&&list.length?[...Array(list.length-1).fill('__hidden__'),list.at(-1)]:Array(list.length).fill('__hidden__')])):undefined,
  bag:Array(g.bag?.length||0).fill(-1),
  drawn:[],
  table:(g.table||[]).filter(c=>c.owner==null||c.owner===seat).map(c=>{
   const card=cards[c.key]
   const isConcealed=!c.converted&&(c.conditionMonster||card?.deck==='monstros'||card?.epic)&&card?.hidden&&c.engaged==null&&!c.exhausted&&g.auto
   if(isConcealed){
    const info=creatures.info(g,c)
    const {key,stored,roundUsed,usedPhase,tradeLockedRound,...pub}=c
    return structuredClone({...pub,key:'__concealed__',publicConcealed:{name:card.backName,deck:'monstros',monster:{concealed:true,speed:info.speed,elusive:info.elusive,spawn:info.spawn}}})
   }
   const copy=structuredClone(c)
   if(copy.stored)copy.stored=Array(copy.stored.length).fill('__hidden__')
   return copy
  }),
 }
 if(g.test?.i===seat&&g.suspended)clone.suspended=structuredClone(g.suspended)
 if(g.steps?.length&&g.question?.seat===seat)clone.steps=structuredClone(g.steps)
 return clone
}
export function image(g,i,msg){
 if(g.story?.i===i&&typeof msg.id==='string'&&msg.id.startsWith('spell:')){
  const k=msg.id.slice(6),step=g.story.steps?.[0]
  if(['spellOffer','spellTop'].includes(step?.op)&&step.keys?.includes(k))return cards[k].front
 }
 if(g.question?.seat===i&&g.question.peek){
  const index=g.question.peek.findIndex(x=>x.id===msg.id)
  if(index>=0)return cards[g.piles[g.steps[0].seen[index]][0]].front
 }
 if(g.discards&&msg.id&&msg.id===eventTop(g)?.id)return cards[g.discards.eventos.at(-1)].front
 const c=g.table?.find(t=>t.id===msg.id&&(t.owner===null||t.owner===i));check(c);const card=cards[c.key];return g.auto&&card.hidden&&!c.converted&&c.engaged==null&&!c.exhausted?card.back:card[c.side]
}
