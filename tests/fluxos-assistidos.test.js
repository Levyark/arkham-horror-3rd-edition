import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,view} from '../server/engine.js'
import {mesa,monster,hand,cards} from '../revisao/faq/mesa.mjs'

const play=(g,a,data={})=>apply(g,0,{a,assist:true,...data})
const count=(g,n)=>g.table.filter(c=>c.zone==='Códice'&&cards[c.key].name===String(n)).length
for(const [scenario,key,n,number,face] of [
 ['approach_of_azathoth','Pistas',3,4,'back'],
 ['feast_for_umordhoth','Perdição',8,18],
 ['echoes_of_the_deep','Perdição',4,37],
 ['shots_in_the_dark','Pistas',3,51],
 ['silence_of_tsathoggua','Perdição',2,53,'back'],
 ['bound_to_serve','Perdição',3,124],
 ['dead_cry_out','Perdição',3,137,'back'],
 ['key_and_the_gate','Perdição',4,150,'back'],
 ['tyrants_of_ruin','Perdição',4,62,'back'],
 ['the_pale_lantern','Perdição',4,84],
 ['ithaquas_children','Perdição',4,103],
 ['dreams_of_rlyeh','Pistas',2,106,'back']
]){
 test('Códice automático · '+scenario,()=>{
  const before=mesa('jenny-barnes',scenario)
  before.track[key]=n-1
  const g=play(before,'stat',{board:true,key,delta:1})
  assert.equal(count(g,number),1)
  if(face)assert.equal(g.table.find(c=>c.zone==='Códice'&&cards[c.key].name===String(number)).side,face)
  if(number===4){
   const again=play(g,'stat',{board:true,key,delta:1})
   assert.equal(again.tokens.filter(t=>t.chapter===4).length,5)
  }
 })
}
test('Véu preserva a escolha dos integrantes da Loja',()=>{
 const g=mesa('jenny-barnes','veil_of_twilight')
 g.track.Pistas=1
 const next=play(g,'stat',{board:true,key:'Pistas',delta:1})
 assert.match(view(next,0).codexTrigger.choice,/Loja/)
 assert.equal(count(next,20),1)
})
test('Ataques no tabuleiro respeitam o alvo e não reaproveitam a confirmação',()=>{
 const before=mesa()
 before.phase=1
 monster(before,952400)
 monster(before,950400,{id:'m2'})
 const first=view(before,0).firstAttack
 assert.equal(first.id,'m1')
 const g=play(before,'monsters',{first:first.id})
 assert.equal(g.players[0].stats.Vida,before.players[0].stats.Vida-1)
 assert.equal(g.players[0].stats.Sanidade,before.players[0].stats.Sanidade-1)
 assert.equal(g.question.monsterStep,'attack')
 assert.equal(g.question.options[0][0],'m2')
 assert.equal(g.steps.filter(t=>t.type==='attack').length,1)
 assert.throws(()=>play(g,'next'))
})
test('Leitura final bloqueia repetição, descarte alheio e confirmação obsoleta',()=>{
 const before=mesa()
 before.phase=2
 before.players[0].spot='Manicômio de Arkham'
 hand(before,964600,0,{side:'back',encounter:before.players[0].spot})
 const g=play(before,'story',{id:'mao-964600',value:'skip'})
 assert.equal(view(g,0).story.op,'readEnd')
 assert.equal(view(g,1).story.text,undefined)
 const choice={value:'readEnd',expected:g.revision}
 assert.throws(()=>apply(g,1,{a:'storyChoice',...choice}))
 assert.throws(()=>play(g,'storyChoice',{...choice,value:'pay'}))
 assert.throws(()=>play(g,'storyChoice',{...choice,expected:g.revision-1}))
 const next=play(g,'storyChoice',choice)
 assert.throws(()=>play(next,'storyChoice',choice))
})
test('A aposentadoria da Estação aguarda a leitura, sem perder a carta',()=>{
 const before=mesa()
 before.phase=2
 hand(before,963400,0,{side:'back',encounter:before.players[0].spot})
 const g=play(before,'story',{id:'mao-963400',value:'right'})
 assert.equal(view(g,0).story.op,'readEnd')
 assert.ok(g.table.some(c=>c.id==='mao-963400'))
 assert.ok(!g.players[0].defeated)
 const result=play(g,'storyChoice',{value:'readEnd',expected:g.revision})
 assert.ok(result.players[0].defeated)
 assert.equal(result.track.Perdição,g.track.Perdição)
})
