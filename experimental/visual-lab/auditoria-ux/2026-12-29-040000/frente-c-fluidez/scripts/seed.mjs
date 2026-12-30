import {writeFileSync,readFileSync,rmSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {store} from '../../../../../../server/store.js'
import {apply,catalog,view} from '../../../../../../server/engine.js'

const here=dirname(fileURLToPath(import.meta.url))
const dbDir=resolve(here,'../db')
const respDbPath=resolve(dbDir,'responsividade.sqlite')
const benchDbPath=resolve(dbDir,'fluidez-bench.sqlite')
const seedsPath=resolve(dbDir,'seeds.json')
mkdirSync(dbDir,{recursive:true})

for(const p of [respDbPath,benchDbPath]){
 for(const ext of ['','-wal','-shm']){
  if(existsSync(p+ext))rmSync(p+ext)
 }
}

const PARTY=[
 {name:'Clara',hero:'agnes-baker'},
 {name:'Bruno',hero:'tommy-muldoon'},
 {name:'Helena',hero:'stella-clark'},
 {name:'Lucas',hero:'mark-harrigan'},
 {name:'Sofia',hero:'diana-stanley'},
 {name:'Mateus',hero:'rex-murphy'},
]

const FORBIDDEN=new Set(['nathaniel-cho','bob-jenkins'])
for(const p of PARTY){
 if(FORBIDDEN.has(p.hero)||!catalog.people[p.hero])throw Error('Herói inválido: '+p.hero)
}

function buildRoom(db,label,customize,{start=true,expanded=true}={}){
 const first=db.enter({a:'create',name:PARTY[0].name,scenario:'approach_of_azathoth'})
 const code=first.room.game.code
 const seatTokens=[first.token]
 for(let i=1;i<PARTY.length;i++){
  const joined=db.enter({a:'join',code,name:PARTY[i].name})
  seatTokens.push(joined.token)
 }
 let g=first.room.game
 for(let i=0;i<PARTY.length;i++){
  g=apply(g,i,{a:'hero',hero:PARTY[i].hero})
 }
 if(start){
  g=apply(g,0,{a:'start',expanded})
 }
 const initialQuestion=g.question?.title??null
 const initialQuestionSeat=g.question?.seat??null
 const initialQuestionOptions=g.question?.options?.length??0
 if(customize)g=customize(g)||g
 db.save(first.room,g)
 const v=g.status==='game'?view(g,0):null
 return {
  label,
  code,
  scenario:g.scenario,
  expanded:!!g.expanded,
  status:g.status,
  round:g.round,
  phase:g.phase,
  initialQuestion,
  initialQuestionSeat,
  initialQuestionOptions,
  pendingQuestion:g.question?.title??null,
  pendingQuestionSeat:g.question?.seat??null,
  pendingQuestionOptions:g.question?.options?.length??0,
  seatTokens,
  players:g.players.map((p,i)=>({seat:i,name:p.name,hero:p.hero,spot:p.spot})),
  tokens:(g.tokens||[]).map(t=>({type:t.type,spot:t.spot})),
  monsters:(v?.table||[]).filter(c=>c.deck==='monstros'&&c.spot).map(c=>({id:c.id,name:c.name,spot:c.spot,engaged:c.engaged,zone:c.zone})),
  codexCards:(v?.table||[]).filter(c=>c.zone==='Códice').map(c=>({id:c.id,name:c.name,deck:c.deck})),
  hand0:(v?.table||[]).filter(c=>c.zone==='Mão'&&c.owner===0).map(c=>({id:c.id,name:c.name,deck:c.deck})),
  bagTop:g.bag?.at(-1)??null,
  unstable:g.unstable??null,
  eventDiscard:v?.discard?.eventos??0,
 }
}

// ---------- DB 1: responsividade.sqlite ----------
const respDb=store(respDbPath)
const SPOTS=['Estação Ferroviária','Praça da Independência','Lanchonete da Velma','Docas do Rio','Cemitério','Gazeta de Arkham']

const lobby6=buildRoom(respDb,'lobby6',null,{start:false,expanded:true})

// Decisão longa: mantém a pergunta inicial "A Trabalho" (Helena / seat 2) aberta!
const decisao6=buildRoom(respDb,'decisao6',null,{start:true,expanded:true})

// Mesa 6p + Carta ampliada + Códice + Config
const mesa6=buildRoom(respDb,'mesa6',g=>{
 g.steps=[];g.question=null
 g.players.forEach((p,i)=>{p.spot=SPOTS[i]})
 // Garantir uma carta de item na mão de Clara para testar Ampliar / Reduzir
 g=apply(g,0,{a:'draw',deck:'itens',hand:true})
 g.steps=[];g.question=null
 // Garantir ao menos 1 evento no descarte para inspecionar #unstable com carta
 if(!(g.discard?.eventos?.length)){
  g=apply(g,0,{a:'draw',deck:'eventos',hand:false})
  const ev=view(g,0).table.find(c=>c.deck==='eventos'&&c.zone==='Mesa')
  if(ev){g.steps=[];g.question=null;try{g=apply(g,0,{a:'use',id:ev.id,op:'discard'})}catch{}}
 }
 g.steps=[];g.question=null
 return g
},{start:true,expanded:true})

// Combate: 1 sala fresca por resolução para que rolagem/ataque não contamine as demais resoluções
function makeCombatCustomizer(g){
 g.steps=[];g.question=null
 g.players.forEach((p,i)=>{p.spot=SPOTS[i]})
 g=apply(g,0,{a:'draw',deck:'monstros',zone:'Mapa'})
 g.steps=[];g.question=null
 const mv=view(g,0).table.find(c=>c.deck==='monstros')
 const mon=mv&&g.table.find(c=>c.id===mv.id)
 if(mon){
  mon.spot=g.players[0].spot
  mon.zone='Mapa'
  mon.side=0
  mon.exhausted=false
  mon.engaged=0
  mon.damage=0
  mon.owner=null
 }
 g=apply(g,0,{a:'draw',deck:'itens',hand:true})
 g.turn=0;g.phase=0
 g.steps=[];g.question=null
 return g
}
const combat6=buildRoom(respDb,'combat6_1366x768',makeCombatCustomizer,{start:true,expanded:true})
const combat6_1920=buildRoom(respDb,'combat6_1920x1080',makeCombatCustomizer,{start:true,expanded:true})
const combat6_2560=buildRoom(respDb,'combat6_2560x1440',makeCombatCustomizer,{start:true,expanded:true})

// Códice: Arquivos reais no Códice
const codex6=buildRoom(respDb,'codex6',g=>{
 g.steps=[];g.question=null
 g.players.forEach((p,i)=>{p.spot=SPOTS[i]})
 const avail=(g.piles?.arquivo||[]).slice(0,2)
 for(const k of avail){
  const num=String(k).match(/\d+/)?.[0]
  if(num)try{g=apply(g,0,{a:'fetch',deck:'arquivo',value:String(num)})}catch{}
 }
 g.steps=[];g.question=null
 return g
},{start:true,expanded:true})

respDb.close()

// ---------- DB 2: fluidez-bench.sqlite ----------
const benchDb=store(benchDbPath)

function benchCustomizer(g){
 g.steps=[];g.question=null
 g.players.forEach((p,i)=>{p.spot=SPOTS[i]})
 // 2 perdições em Gazeta de Arkham para que adicionar +1 dispare Anomalia facilmente
 g.tokens=g.tokens.filter(t=>!(t.type==='Perdição'&&t.spot==='Gazeta de Arkham'))
 g=apply(g,0,{a:'token',type:'Perdição',spot:'Gazeta de Arkham'})
 g=apply(g,0,{a:'token',type:'Perdição',spot:'Gazeta de Arkham'})
 // 1 item na mão de Clara para descarte/compra
 g=apply(g,0,{a:'draw',deck:'itens',hand:true})
 // Bolsa com ficha 4 (Explosão de portais) próxima do topo
 g.bag=[0,2,1,4]
 g.turn=0;g.phase=0
 g.steps=[];g.question=null
 return g
}

// 4 salas limpas para as 4 execuções alternadas on -> eco -> eco -> on + extras
const benchRooms={
 run1_on:buildRoom(benchDb,'run1_on',benchCustomizer,{start:true,expanded:true}),
 run2_eco:buildRoom(benchDb,'run2_eco',benchCustomizer,{start:true,expanded:true}),
 run3_eco:buildRoom(benchDb,'run3_eco',benchCustomizer,{start:true,expanded:true}),
 run4_on:buildRoom(benchDb,'run4_on',benchCustomizer,{start:true,expanded:true}),
 motion_off:buildRoom(benchDb,'motion_off',benchCustomizer,{start:true,expanded:true}),
 res_2560_on:buildRoom(benchDb,'res_2560_on',benchCustomizer,{start:true,expanded:true}),
 res_2560_eco:buildRoom(benchDb,'res_2560_eco',benchCustomizer,{start:true,expanded:true}),
 e2e_stats:buildRoom(benchDb,'e2e_stats',benchCustomizer,{start:true,expanded:true}),
 anims:buildRoom(benchDb,'anims',g=>{
  g=benchCustomizer(g)
  // Também garantir um monstro engajado/pronto se necessário e 1 carta extra na mão
  g=apply(g,0,{a:'draw',deck:'itens',hand:true})
  g.steps=[];g.question=null
  return g
 },{start:true,expanded:true}),
 video_fx:buildRoom(benchDb,'video_fx',benchCustomizer,{start:true,expanded:true}),
 video_move_on:buildRoom(benchDb,'video_move_on',benchCustomizer,{start:true,expanded:true}),
 video_move_eco:buildRoom(benchDb,'video_move_eco',benchCustomizer,{start:true,expanded:true}),
}

benchDb.close()

// Verificar ausência estrita de nathaniel-cho e bob-jenkins nos dois bancos
const forbiddenCounts={}
for(const [label,p] of [['responsividade.sqlite',respDbPath],['fluidez-bench.sqlite',benchDbPath]]){
 const raw=readFileSync(p).toString('latin1')
 forbiddenCounts[label]={
  'nathaniel-cho':(raw.match(/nathaniel-cho/g)||[]).length,
  'bob-jenkins':(raw.match(/bob-jenkins/g)||[]).length,
 }
 if(forbiddenCounts[label]['nathaniel-cho']||forbiddenCounts[label]['bob-jenkins']){
  throw Error('Herói proibido encontrado em '+label)
 }
}

const fullSeeds={
 generatedAt:new Date().toISOString(),
 respDbPath,
 benchDbPath,
 scenario:'approach_of_azathoth',
 expandedDefault:true,
 party:PARTY,
 excludedHeroes:[...FORBIDDEN],
 forbiddenCounts,
 resp:{lobby6,decisao6,mesa6,combat6,combat6ByRes:{'1366x768':combat6,'1920x1080':combat6_1920,'2560x1440':combat6_2560},codex6},
 bench:benchRooms,
}
writeFileSync(seedsPath,JSON.stringify(fullSeeds,null,2))

// Imprimir apenas resumo público sem tokens
function stripTokens(obj){
 if(!obj||typeof obj!=='object')return obj
 const out={}
 for(const [k,v] of Object.entries(obj)){
  if(k==='seatTokens')out[k]='[REDACTED:'+v.length+']'
  else out[k]=typeof v==='object'&&!Array.isArray(v)?stripTokens(v):v
 }
 return out
}
console.log(JSON.stringify(stripTokens(fullSeeds),null,2))
