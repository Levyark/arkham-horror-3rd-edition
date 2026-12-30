import {writeFileSync,rmSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {store} from '../../../../../../server/store.js'
import {apply,catalog} from '../../../../../../server/engine.js'

const here=dirname(fileURLToPath(import.meta.url))
const dbPath=resolve(here,'../db/audit.sqlite')
const seedsPath=resolve(here,'../db/seeds.json')
mkdirSync(dirname(dbPath),{recursive:true})
if(existsSync(dbPath))rmSync(dbPath)
if(existsSync(dbPath+'-wal'))rmSync(dbPath+'-wal')
if(existsSync(dbPath+'-shm'))rmSync(dbPath+'-shm')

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

const db=store(dbPath)

function buildRoom(label,customize){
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
 g=apply(g,0,{a:'start'})
 const initialQuestion=g.question?.title??null
 if(customize)g=customize(g)||g
 db.save(first.room,g)
 return {
  label,
  code,
  scenario:g.scenario,
  round:g.round,
  phase:g.phase,
  initialQuestion,
  pendingQuestion:g.question?.title??null,
  seat0Token:seatTokens[0],
  players:g.players.map((p,i)=>({seat:i,name:p.name,hero:p.hero,spot:p.spot})),
  tokens:g.tokens.map(t=>({type:t.type,spot:t.spot})),
  bagTop:g.bag?.at(-1)??null,
  unstable:g.unstable??null,
 }
}

const ref6=buildRoom('ref6',g=>{
 g.steps=[];g.question=null
 return g
})

const events6=buildRoom('events6',g=>{
 // Limpar eventual pergunta inicial (ex.: ordem de perdição) antes de preparar o seed controlado
 g.steps=[];g.question=null
 // Remover fichas iniciais de perdição em zona_norte se houver, e deixar exatamente 2 em Gazeta de Arkham
 g.tokens=g.tokens.filter(t=>!(t.type==='Perdição'&&t.spot==='Gazeta de Arkham'))
 g=apply(g,0,{a:'token',type:'Perdição',spot:'Gazeta de Arkham'})
 g=apply(g,0,{a:'token',type:'Perdição',spot:'Gazeta de Arkham'})
 // Colocar uma carta de item na mão de Clara para testar descarte/uso
 g=apply(g,0,{a:'draw',deck:'itens',hand:true})
 g.steps=[];g.question=null
 return g
})

const myth6=buildRoom('myth6',g=>{
 // Avançar até a fase 3 (Mito) e colocar ficha 4 (Explosão de portais) no topo da bolsa
 g.phase=3
 g.players.forEach(p=>{p.myth=0})
 g.bag=[0,2,1,4] // pop() retira 4 primeiro
 g.steps=[];g.question=null
 return g
})

// Sala extra só para benchmarks limpos sem efeitos de movimento anteriores
const bench6=buildRoom('bench6',g=>{
 // Espalhar levemente os 6 investigadores pelos bairros centrais para melhor inspeção visual da cena 6p
 const spots=['Estação Ferroviária','Praça da Independência','Lanchonete da Velma','Docas do Rio','Cemitério','Gazeta de Arkham']
 g.players.forEach((p,i)=>{p.spot=spots[i]})
 g.steps=[];g.question=null
 return g
})

db.close()

const summary={
 generatedAt:new Date().toISOString(),
 dbPath,
 scenario:'approach_of_azathoth',
 party:PARTY,
 note:'6 assentos semeados vistos de 1 cliente (assento 0 = Clara/host); não é solo multi-investigador nem 6 clientes simultâneos.',
 rooms:{ref6,events6,myth6,bench6},
}
writeFileSync(seedsPath,JSON.stringify(summary,null,2))

// Imprimir somente metadados públicos (sem tokens)
const safe={...summary,rooms:Object.fromEntries(Object.entries(summary.rooms).map(([k,v])=>{
 const {seat0Token,...rest}=v;return [k,rest]
}))}
console.log(JSON.stringify(safe,null,2))
