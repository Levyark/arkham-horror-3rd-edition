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
function reveal(tts){
 let g=setup()
 const original=pact(g),k=g.piles.pactos.findIndex(k=>cards[k].tts===tts)
 if(k>=0)[original.key,g.piles.pactos[k]]=[g.piles.pactos[k],original.key]
 for(const p of g.players)p.assets=[]
 g.tokens=[]
 g=answer(play(g,'myth'),'roll')
 // Fixar o dado na preparação do percurso para testar o resultado 1 sem alterar o servidor.
 g.steps[0].dice[0]=1
 g=answer(g,'keep')
 assert.equal(pact(g).side,'front')
 assert.ok(!view(g,1).question.pact)
 return g
}
function closed(g){
 assert.equal(g.piles.pactos.length,6)
 assert.equal(new Set(g.piles.pactos).size,6)
 assert.ok(!pact(g)&&!g.question&&!g.afterEffects&&!g.steps?.length)
}
test('Ocaso põe três perdições em ordem e aceita alvos de rua',()=>{
 let g=reveal(589801)
 const spot=g.players[0].spot
 g.tokens=[{id:'A',type:'Perdição',spot},{id:'B',type:'Perdição',spot}]
 g=answer(g,'resolve')
 closed(g)
 assert.equal(g.track.Perdição,2)
 assert.equal(g.tokens.filter(t=>t.type==='Anomalia').length,1)
 g=reveal(589801);g.players[0].spot='Rua Residencial 1'
 g=answer(g,'resolve')
 for(let i=0;i<3;i++)g=answer(g,g.question.options[0][0])
 closed(g)
 assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,3)
})
test('Sacrifício não pode escolher o dono e o Preço Máximo ignora vida restante',()=>{
 let g=answer(reveal(589802),'resolve')
 assert.deepEqual(g.question.options.map(o=>o[0]),['1'])
 assert.throws(()=>answer(g,'0'))
 g=answer(g,'1')
 closed(g)
 assert.equal(g.track.Perdição,1)
 assert.ok(g.players[1].defeated&&!g.players[0].defeated)
 g=answer(reveal(589803),'resolve')
 closed(g)
 assert.equal(g.track.Perdição,1)
 assert.ok(g.players[0].defeated&&!g.players[1].defeated)
})
test('Conhecimento Proibido descarta até três pistas, com piso e escolha de origens',()=>{
 for(let n=0;n<=4;n++){
  let g=reveal(589806)
  g.players[0].stats.Pistas=n
  g=answer(g,'resolve')
  closed(g)
  assert.equal(g.players[0].stats.Pistas,Math.max(0,n-3))
  assert.equal(g.track.Perdição,Number(n<2))
 }
 let g=reveal(589806)
 g.track.Pistas=2;g.players[1].stats.Pistas=2;g.players[0].stats.Pistas=2
 g=answer(g,'resolve');g=answer(g,'board')
 g=answer(JSON.parse(JSON.stringify(g)),'1');g=answer(g,'0')
 closed(g)
 assert.equal(g.track.Pistas,1);assert.deepEqual(g.players.map(p=>p.stats.Pistas),[1,1])
})
test('Aliança faz aparecer no fundo, cura inclusive monstros antigos e aplica perdas sem ataque',()=>{
 let g=reveal(589804)
 const p=g.players[0],q=g.players[1]
 q.spot='Armazém'
 const key=decks.monstros.find(k=>cards[k].tts===952500)
 g.table.push({key,spot:q.spot,engaged:1,id:'old',zone:'Mapa',side:'front',damage:2})
 g.piles.monstros=decks.monstros.filter(k=>cards[k].tts===955100)
 const sanity=q.stats.Sanidade
 g=answer(g,'resolve')
 g=answer(g,p.spot)
 g=answer(g,g.question.options[0][0])
 closed(g)
 assert.equal(g.table.filter(c=>c.zone==='Mapa').length,4)
 assert.equal(g.table.find(c=>c.id==='old').damage,0)
 assert.equal(g.players[0].stats.Vida,p.stats.Vida-1)
 assert.equal(g.players[1].stats.Vida,q.stats.Vida-1)
 assert.equal(g.players[1].stats.Sanidade,sanity-1)
})
test('Destino Sombrio permite manchete no meio, recarga, acerto e seis retiradas extras',()=>{
 let g=reveal(589805)
 g.bag=[6,6,2,5,3,6]
 g.piles.manchetes=[decks.manchetes.find(k=>cards[k].tts===589905)]
 g=answer(g,'resolve')
 for(let j=1;j<=6;j++){
  assert.match(g.question.title,new RegExp('ficha '+j+' de 6'))
  g=answer(g,'draw')
  if(j===2){
   assert.equal(view(g,0).story.op,'read')
   assert.ok(!g.question&&!view(g,1).afterEffects)
   for(const value of ['read','right'])g=play(JSON.parse(JSON.stringify(g)),'storyChoice',{value,expected:g.revision})
   assert.equal(g.players[0].condition,'Amaldiçoado')
  }
  assert.equal(g.players[0].myth,1)
 }
 closed(g);assert.equal(g.bag.length,0);assert.equal(g.drawn.length,7)
})
test('Resolver um Pacto antes da ficha retoma o Acerto inclusive após recarga',()=>{
 let g=setup()
 const k=g.piles.monstros.find(k=>cards[k].tts===955100)
 g.table.push({key:k,id:'cult',zone:'Mapa',spot:'Armazém',side:'back',damage:0})
 g.tokens=[]
 g=play(g,'myth')
 assert.match(g.question.title,/Acerto de Contas/)
 g=answer(g,'1')
 assert.equal(g.tokens.length,0)
 g=answer(g,'roll');g.steps[0].dice[0]=3;g=answer(JSON.parse(JSON.stringify(g)),'keep')
 assert.equal(g.tokens.length,1)
 assert.equal(g.tokens[0].spot,'Armazém')
 assert.ok(!g.afterEffects&&!g.question)
})
function mateo(another=false){
 let g=lobby('MATEO')
 join(g,'A')
 g=play(g,'hero',{hero:'padre-mateo',choice:0})
 if(another){
  join(g,'C')
  g=apply(g,1,{a:'hero',hero:'calvin-wright',choice:1})
 }
 g=play(g,'start')
 g.tokens=[];g.phase=3;g.bag=[5,5]
 return play(g,'myth')
}
test('Manter a Escuridão Afastada · custo, mãos, sucesso até o fim do Mito e falha',()=>{
 for(const hits of [0,1]){
  let g=mateo()
  assert.equal(g.question.type,'holdDarkness')
  const p=g.players[0]
  assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,accept:true,loot:2}))
  g=play(g,'answer',{nonce:g.question.nonce,accept:true,loot:hits})
  assert.equal(g.test.ability.op,'holdDarkness')
  assert.equal(g.roll.skill,'Conhecimento')
  assert.equal(g.roll.mod,-1)
  assert.equal(g.liveRoll.hands,1)
  assert.equal(g.players[0].stats.Espólios,p.stats.Espólios-hits)
  assert.equal(g.players[0].stats.Sanidade,p.stats.Sanidade-1+hits)
  assert.deepEqual(g.players[0].used,[])
  g.roll.hits=hits
  g=play(JSON.parse(JSON.stringify(g)),'resolve')
  assert.ok(!g.test&&!g.question)
  assert.equal(g.tokens.length,hits?0:2)
  g=play(g,'myth')
  assert.equal(g.tokens.length,hits?0:4)
  assert.ok(!g.question)
  g=play(g,'phase')
  assert.ok(!g.blockedReckon)
 }
})
test('Padre Mateo deixa passar a ficha, impede a dívida de outro jogador e não expõe o verso',()=>{
 let g=mateo(true)
 assert.match(g.question.title,/qual efeito/)
 g=answer(g,'0')
 assert.match(g.question.target,/Azathoth/)
 g=play(g,'answer',{nonce:g.question.nonce,accept:false})
 assert.equal(g.tokens.length,2)
 assert.match(g.question.target,/Pacto/)
 assert.equal(view(g,1).question.type,'waiting')
 g=play(g,'answer',{nonce:g.question.nonce,accept:true,loot:1})
 g.roll.hits=1
 g=play(g,'resolve')
 assert.equal(pact(g).side,'back')
 assert.ok(!g.question)
 g=play(g,'myth')
 assert.ok(!g.question)
 assert.equal(g.tokens.length,4)
})
