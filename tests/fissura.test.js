import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lobby,join,apply,view,preview} from '../server/engine.js'
import {bandFor,section} from '../server/sections.js'

const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const spot='Estação Ferroviária',other='Gazeta de Arkham',area='zona_norte'
const action=(g,a,m={})=>apply(g,0,{a,...m})
const choose=(g,value)=>action(g,'storyChoice',{expected:g.revision,value})
const settle=(g,hits)=>{g.roll.hits=hits;return action(g,'resolve')}
const tokens=(g,place)=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===place).length
function anomaly(n,doom,{walk=false,extra=1,assets=[],cash=4}={}){
 let g=lobby('TEMP')
 join(g,'A');join(g,'B')
 if(walk)g=action(g,'hero',{hero:'peter-chamine',choice:1})
 g=action(g,'start')
 g.phase=2
 const p=g.players[0]
 if(!walk)p.assets=assets
 p.spot=walk?'Rua Arborizada 2':spot
 Object.assign(p.stats,{Dinheiro:cash,Espólios:1})
 const key=decks.anomalias.find(k=>cards[k].tts===n)
 g.piles.anomalias=[key,...g.piles.anomalias.filter(k=>k!==key)]
 g.tokens=[{type:'Anomalia',id:'a',spot:area}]
 for(const [where,count] of [[spot,doom],[other,extra]]){
  for(let j=0;j<count;j++)g.tokens.push({type:'Perdição',id:where+j,spot:where})
 }
 g=action(g,'encounter',{spot,hand:true})
 const id=g.table.at(-1).id
 assert.equal(view(g,0).guidedEvent,id)
 assert.equal(view(g,1).guidedEvent,null)
 assert.equal(g.table.at(-1).encounterDoom,doom)
 return action(g,'story',{id})
}

test('Faixas físicas das 98 cartas · sem lacunas e com limite aberto no terror',()=>{
 const bands=JSON.parse(readFileSync('server/faixas.json'))
 const seen=new Set()
 for(const {kind,labels,cards} of bands)for(const n of cards){
  assert.ok(!seen.has(n));seen.add(n)
  for(let i=0;i<=(kind==='terror'?25:3);i++)assert.ok(labels.includes(bandFor(n,i)))
  if(kind==='anomalia')assert.equal(bandFor(n,4),undefined)
  assert.equal(bandFor(n,-1),undefined)
 }
 assert.equal(seen.size,98)
 assert.equal(bandFor(960100,1),'0–1')
 assert.equal(bandFor(960800,1),'1–2')
 assert.equal(bandFor(970000,5),'3–5')
 assert.equal(bandFor(970000,6),'6+')
})
test('Fissura Temporal · todas as quantidades de 0 a 3, sucesso, falha, aceitar e recusar',()=>{
 const completed=new Set()
 for(const key of decks.anomalias)for(const n of [0,1,2,3])for(const success of [true,false]){
  const tts=cards[key].tts,band=bandFor(tts,n)
  const steps=section(tts,spot,n)
  assert.ok(steps,tts+' '+n)
  let g=anomaly(tts,n)
  for(let j=0;g.story;j++){
   assert.ok(j<6,tts+' '+n)
   if(g.question){g=action(g,'answer',{nonce:g.question.nonce,rows:[]});continue}
   if(g.test){g=settle(g,success?1:0);continue}
   assert.deepEqual(view(g,1).story,{i:0})
   const v=view(g,0).story
   if(v.op==='test')g=choose(g,'test')
   else if(v.op==='ward')g=choose(g,other)
   else if(v.op==='pay')g=choose(g,success?'pay':'skip')
   else assert.fail('Etapa inesperada '+v.op)
  }
  assert.equal(g.piles.anomalias.at(-1),key)
  assert.equal(g.piles.anomalias.length,12)
  assert.equal(g.players[0].stats.Pistas,0)
  assert.equal(g.players[0].used.length,0)
  assert.ok(!g.test&&!g.question)
  completed.add(tts+' '+band)
 }
 assert.equal(completed.size,36)
})
test('A remoção de Fissura respeita o limite local, o espólio impresso e a anomalia',()=>{
 let g=anomaly(960100,2,{extra:0})
 assert.equal(view(g,0).story.title,'Teste de Conhecimento −1')
 g=settle(choose(g,'test'),1)
 assert.deepEqual(g.tokens,[])
 assert.equal(g.players[0].stats.Espólios,2)
 g=settle(choose(anomaly(960100,3),'test'),2)
 assert.equal(tokens(g,spot),1)
 assert.equal(tokens(g,other),1)
 assert.equal(g.players[0].stats.Espólios,2)
 g=settle(choose(anomaly(960300,2),'test'),1)
 assert.equal(tokens(g,spot),1)
 assert.equal(g.players[0].stats.Espólios,1)
})
test('Fissura · custos opcionais, espaço diferente e proteção contra repetição',()=>{
 let g=anomaly(960500,1,{cash:1})
 assert.throws(()=>choose(g,'pay'))
 g=choose(g,'skip')
 assert.equal(tokens(g,spot),1)
 assert.equal(g.players[0].stats.Dinheiro,1)
 g=choose(anomaly(960500,1),'pay')
 assert.equal(g.players[0].stats.Dinheiro,2)
 assert.equal(view(g,0).story.options.length,2)
 g=choose(g,other)
 assert.equal(tokens(g,spot),1)
 g=choose(anomaly(960900,1),'pay')
 assert.equal(g.players[0].stats.Espólios,0)
 assert.deepEqual(view(g,0).story.options,[[other,other]])
 assert.throws(()=>choose(g,spot))
 g=choose(g,other)
 assert.equal(g.tokens.length,0)
 g=choose(anomaly(960400,3),'pay')
 assert.ok(g.table.some(c=>c.owner===0&&cards[c.key].deck==='pactos'))
 assert.equal(tokens(g,spot),0)
 g=choose(anomaly(960700,2),'pay')
 assert.equal(g.players[0].stats.Atraso,1)
 assert.equal(tokens(g,spot),0)
})
test('Andarilho usa a faixa do espaço visitado e acumula a penalidade impressa',()=>{
 let g=anomaly(961000,3,{walk:true})
 const cmd={a:'storyChoice',expected:g.revision,value:'test'}
 assert.equal(preview(g,0,cmd).mod,-3)
 g=apply(g,0,cmd)
 assert.equal(g.roll.mod,-3)
 g=settle(g,1)
 assert.equal(tokens(g,spot),0)
 assert.equal(g.players[0].spot,'Rua Arborizada 2')
})
test('Dano e horror antes da recompensa, com alocação retomável em aliado',()=>{
 for(const [n,d,h] of [[960800,0,2],[961200,2,0]]){
  let g=anomaly(n,2,{assets:['Duque']})
  assert.equal(g.question.type,'harm')
  assert.equal(tokens(g,spot),2)
  assert.equal(g.players[0].stats.Espólios,1)
  g=action(JSON.parse(JSON.stringify(g)),'answer',{nonce:g.question.nonce,rows:[{id:'base:Duque',damage:d/2,horror:h/2}]})
  assert.equal(tokens(g,spot),0)
  assert.equal(g.players[0].stats.Espólios,2)
  assert.equal(g.players[0].gear.Duque.horror,h/2)
  assert.equal(g.players[0].gear.Duque.damage,d/2)
 }
})
test('Uma falha pode amaldiçoar, atrasar ou aplicar dano e horror simultâneos',()=>{
 const fail=(tts,n)=>settle(choose(anomaly(tts,n),'test'),0)
 assert.equal(fail(960200,2).players[0].condition,'Amaldiçoado')
 assert.equal(fail(960400,2).players[0].stats.Atraso,1)
 const p=fail(960900,3).players[0]
 assert.equal(p.stats.Vida,5)
 assert.equal(p.stats.Sanidade,5)
})
