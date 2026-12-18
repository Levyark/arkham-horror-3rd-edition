import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,image,join,lobby,view} from '../server/engine.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const play=(g,a,data={})=>apply(g,0,{a,...data})
const answer=(g,value)=>play(g,'answer',{nonce:g.question.nonce,value})
function setup(){
 let g=lobby('PACT')
 join(g,'C');join(g,'J')
 g=play(g,'hero',{hero:'calvin-wright',choice:1})
 g=play(g,'start')
 g.phase=3;g.bag=[5,5];g.table=g.table.filter(c=>c.zone!=='Mapa')
 return g
}
const pact=g=>g.table.find(c=>cards[c.key].deck==='pactos')
test('Pacto entra pela face de condição e a dívida exige instrução ou exceção explícita',()=>{
 const g=setup(),c=pact(g)
 assert.equal(c.side,'back')
 assert.equal(image(g,0,{id:c.id,side:'front'}),cards[c.key].back)
 assert.throws(()=>image(g,1,{id:c.id}))
 assert.ok(!view(g,1).table.some(t=>t.id===c.id))
 assert.throws(()=>play(g,'card',{id:c.id,op:'flip'}),e=>e.review?.issues[0].includes('dívida'))
 const next=play(g,'card',{id:c.id,op:'flip',confirmRule:true,expected:g.revision})
 assert.equal(image(next,0,{id:c.id}),cards[c.key].front)
 assert.ok(!play(next,'myth').question)
})
test('Acerto mantém o resultado privado até a confirmação. Só um resultado 1 vira a carta',()=>{
 for(const n of [1,2,6]){
  let g=play(setup(),'myth')
  assert.equal(g.question.pact.dice.length,0)
  g=answer(g,'roll')
  assert.equal(g.question.pact.dice.length,1)
  assert.equal(pact(g).side,'back')
  assert.ok(!g.test&&!g.liveRoll)
  assert.deepEqual(view(g,1).question,{type:'waiting',seat:0})
  assert.throws(()=>apply(g,1,{a:'answer',nonce:g.question.nonce,value:'keep'}))
  assert.throws(()=>answer(g,'voice01'))
  g.steps[0].dice[0]=n
  g=answer(JSON.parse(JSON.stringify(g)),'keep')
  if(n===1){
   assert.equal(pact(g).side,'front')
   assert.deepEqual(g.question.pact.dice,[1])
   g=answer(g,'done')
  }else assert.equal(pact(g).side,'back')
  assert.ok(!g.question)
  assert.equal(g.players[0].myth,1)
 }
})
test('A Voz cobra um horror uma vez na rolagem, mesmo com dois dados de Benção Sombria',()=>{
 let g=setup()
 const key=decks.especiais.find(k=>cards[k].name==='Benção Sombria')
 g.table.push({key,id:key,owner:0,zone:'Mão',side:'front',damage:0})
 g=play(g,'condition',{name:'Amaldiçoado'})
 assert.equal(g.players[0].condition,null)
 const mind=g.players[0].stats.Sanidade
 g=answer(play(g,'myth'),'roll')
 assert.equal(g.question.pact.dice.length,2)
 g=answer(g,'voice01')
 if(g.question.type==='harm')g=play(g,'answer',{nonce:g.question.nonce,rows:[]})
 assert.equal(g.players[0].stats.Sanidade,mind-1)
 assert.equal(g.question.pact.dice.length,2)
 assert.deepEqual(g.question.options.map(o=>o[0]),['keep'])
 assert.throws(()=>answer(g,'voice0'))
})
test('Pacto recebido sem a Voz admite a resolução manual e não oferece rerrolagem de teste',()=>{
 let g=setup()
 g.players[0].assets=[]
 g=answer(play(g,'myth'),'manual')
 assert.ok(!g.question)
 assert.equal(pact(g).side,'back')
 g=answer(play(g,'myth'),'roll')
 assert.deepEqual(g.question.options.map(o=>o[0]),['keep'])
})
