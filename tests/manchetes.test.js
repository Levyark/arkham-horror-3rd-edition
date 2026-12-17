import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,lobby,join,view,catalog} from '../server/engine.js'
import {headlines} from '../server/headlines.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const station='Estação Ferroviária',street='Rua Residencial 1',other='Praça da Independência'
const cmd=(g,a,m={},i=0)=>apply(g,i,{a,...m})
const pick=(g,value,i)=>cmd(g,'storyChoice',{value,expected:g.revision},i)
const answer=(g,data={})=>cmd(g,'answer',{nonce:g.question.nonce,...data},g.question.seat)
const read=g=>pick(g,'read')
function setup(tts,extra=()=>{},count=1){
 let g=lobby('NEWS')
 for(let i=0;i<count;i++)join(g,'J'+i)
 g=cmd(g,'start')
 const p=g.players[0]
 p.spot=station;p.assets=[];p.stats.Vida=6;p.stats.Sanidade=6;p.stats.Pistas=0
 g.tokens=[];g.phase=3;g.bag=[3];g.discards.eventos=[]
 g.piles.manchetes=[decks.manchetes.find(k=>cards[k].tts===tts)]
 extra(g)
 return cmd(g,'myth')
}
function result(g,hits){
 g=pick(g,'test')
 assert.equal(g.test.name,'Manchete')
 g.roll.hits=hits
 return cmd(g,'resolve')
}
function putInHand(g,deck,name){
 const k=g.piles[deck].findIndex(k=>!name||cards[k].name===name)
 assert.notEqual(k,-1)
 const key=g.piles[deck].splice(k,1)[0]
 g.table.push({key,id:key,owner:0,zone:'Mão',damage:0,side:'front'})
 return key
}
test('Baralho de 32 manchetes · 4 rumores e 28 notícias, três faixas e duas escolhas',()=>{
 assert.equal(Object.keys(headlines).length,28)
 for(const k of decks.manchetes){
  const id=cards[k].tts
  for(const hits of [0,1,3]){
   let g=setup(id)
   assert.equal(g.players[0].myth,1)
   if(!headlines[id]){
    assert.ok(g.rumor&&!g.story)
    continue
   }
   assert.equal(view(g,0).story.op,'read')
   assert.throws(()=>cmd(g,'myth'))
   for(let n=0;g.story||g.question;n++){
    assert.ok(n<12,String(id))
    if(g.question){g=answer(g,{value:g.question.options?.[0]?.[0]});continue}
    const s=view(g,0).story
    assert.ok(s.options.length,id+' '+s.op)
    g=s.op==='test'?result(g,hits):pick(g,s.options.at(hits===1?-1:0)[0])
   }
   assert.deepEqual(g.discards.manchetes,[k])
   assert.ok(!g.table.some(c=>c.key===k)&&!g.test)
   assert.equal(g.players[0].myth,1)
  }
 }
})
test('Pacto tem custo exclusivo, duas perdições na mesma rua adjacente, anomalia entre fichas',()=>{
 let g=pick(read(setup(589902)),'pact')
 assert.equal(g.piles.pactos.length,5)
 assert.equal(g.tokens.length,0)
 g=read(setup(589902,g=>{
  putInHand(g,'pactos')
  g.players[0].spot=street
  g.tokens=[1,2].map(id=>({type:'Perdição',spot:catalog.adjacent[street][0],id}))
 }))
 const choices=view(g,0).story.options
 assert.deepEqual(choices.map(o=>o[0]),catalog.adjacent[street])
 assert.throws(()=>pick(g,'pact'))
 g=pick(g,choices[0][0])
 assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,3)
 assert.equal(g.tokens.filter(t=>t.type==='Anomalia').length,1)
 assert.equal(g.track.Perdição,1)
})
test('Aparição do fundo respeita o espaço indicado e preserva o elusivo',()=>{
 for(const [id,engaged] of [[954500,null],[952300,0]]){
  let key
  const g=pick(read(setup(589922,g=>{
   key=g.piles.monstros.find(k=>cards[k].tts===id)
   g.piles.monstros=[...g.piles.monstros.filter(k=>k!==key),key]
  })),'right')
  const c=g.table.find(c=>c.key===key)
  assert.equal(c.spot,station)
  assert.equal(c.engaged,engaged)
  assert.equal(c.exhausted,false)
 }
 const g=pick(read(setup(589921,g=>{g.players[1].spot=other},2)),'1')
 assert.equal(g.table.at(-1).spot,other)
})
test('O mágico desengaja sem esgotar e o monstro engaja o outro investigador',()=>{
 let id
 const g=read(setup(589900,g=>{
  const c=g.table.find(c=>c.zone==='Mapa'&&cards[c.key].tts!==954500)
  id=c.id
  c.engaged=0;c.spot=other;c.side='front'
  for(const p of g.players)p.spot=other
 },2))
 const c=g.table.find(t=>t.id===id)
 assert.equal(c.spot,other);assert.equal(c.engaged,1);assert.equal(c.exhausted,false)
 assert.equal(g.players[0].spot,station)
})
test('Elite normal, vida restante e dano antes da derrota sem espólio de ataque',()=>{
 let id,ally
 let g=read(setup(589914,g=>{
  ally=putInHand(g,'aliados','Grace Bechman')
  const key=g.piles.monstros.find(k=>cards[k].tts===952300)
  id=key
  g.table.push({id,key,zone:'Mapa',spot:station,engaged:0,damage:1,side:'front'})
  g.piles.monstros=g.piles.monstros.filter(k=>k!==key)
 }))
 const loot=g.players[0].stats.Espólios
 const hp=view(g,0).table.find(c=>c.id===id).monster.remaining
 g=pick(g,id)
 assert.equal(g.question.damage,hp)
 assert.ok(g.table.some(c=>c.id===id))
 g=answer(g,{rows:[{id:ally,damage:1,horror:0}]})
 assert.equal(g.players[0].stats.Vida,7-hp)
 assert.equal(g.players[0].stats.Espólios,loot)
 assert.equal(g.piles.monstros[0],id)
 assert.ok(!g.table.some(c=>c.id===id))
})
test('Dado avulso não é teste, divisão persiste e não admite valor inventado',()=>{
 let g=read(setup(589908))
 const n=view(g,0).story.options.length-1
 assert.ok(n>=1&&n<=6&&!g.test&&!g.liveRoll)
 assert.throws(()=>pick(g,String(n+1)))
 g=pick(JSON.parse(JSON.stringify(g)),'1')
 assert.equal(g.players[0].stats.Vida,5)
 assert.equal(g.players[0].stats.Sanidade,7-n)
})
test('Pistas do jogador, da vizinhança e monstros de outras ruas não se confundem',()=>{
 const prepare=g=>{
  g.players[0].stats.Pistas=3
  g.tokens=[{type:'Pista',spot:catalog.spots[station][2]},{type:'Perdição',spot:station}]
 }
 assert.equal(read(setup(589901,prepare)).players[0].condition,'Amaldiçoado')
 const g=pick(read(setup(589925,prepare)),'2')
 assert.equal(g.players[0].stats.Sanidade,5)
 assert.equal(g.players[0].stats.Pistas,1)
 assert.equal(view(read(setup(589915,prepare)),0).story.options.length,2)
 assert.equal(read(setup(589917,prepare)).players[0].stats.Vida,5)
 assert.equal(read(setup(589916,prepare)).players[0].stats.Sanidade,5)
 assert.equal(read(setup(589918,g=>{
  g.players[0].spot=street
  g.table.find(c=>c.zone==='Mapa').spot='Rua com Ponte 1'
 })).players[0].stats.Sanidade,6)
})
test('Cada bem oferece uma escolha só ao dono e a recarga conserva os custos',()=>{
 for(const [n,deck,stat] of [[589924,'itens','Vida'],[589909,'feiticos','Sanidade']]){
  let first,second
  let g=read(setup(n,g=>{first=putInHand(g,deck);second=putInHand(g,deck)},2))
  assert.ok(!view(g,1).story.options)
  assert.throws(()=>pick(g,'discard',1))
  const old=g.revision
  g=pick(g,'discard')
  assert.throws(()=>cmd(g,'storyChoice',{value:'discard',expected:old}))
  g=pick(JSON.parse(JSON.stringify(g)),'keep')
  if(g.question)g=answer(g)
  assert.equal(g.players[0].stats[stat],5)
  assert.ok(g.table.some(c=>c.key===second)&&!g.table.some(c=>c.key===first))
  assert.equal(g.piles[deck].at(-1),first)
  assert.ok(!view(g,1).receipt)
 }
})
test('Testes graduados incluem efeitos cumulativos apenas na faixa intermediária',()=>{
 for(const n of [0,1,2,3,5]){
  let g=result(read(setup(589931)),n)
  assert.equal(g.players[0].stats.Dinheiro,3+(n?3:0))
  assert.equal(g.players[0].condition==='Amaldiçoado',n<3)
  g=result(read(setup(589919)),n)
  assert.equal(g.players[0].stats.Espólios,n?1:0)
  assert.equal(g.table.filter(c=>c.zone==='Mapa').length,n<3?3:2)
  g=result(read(setup(589913)),n)
  assert.equal(g.players[0].stats.Sanidade,6-Math.max(0,3-n))
  g=result(read(setup(589926)),n)
  assert.equal(g.players[0].stats.Vida,6-Math.max(0,3-n))
 }
})
test('Continuação manual preserva a face, o baralho vazio acrescenta uma perdição',()=>{
 let g=cmd(setup(589903),'storyManual')
 assert.equal(g.discards.manchetes.length,0)
 assert.ok(g.table.at(-1).manualTest)
 g.bag=[3]
 g=cmd(g,'myth')
 assert.equal(g.track.Perdição,1)
 assert.equal(g.players[0].myth,2)
})
