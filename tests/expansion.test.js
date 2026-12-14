import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lobby,join,apply,preview,view,catalog} from '../server/engine.js'
import {grant,ready,mark} from '../server/effects.js'
import {vitality} from '../server/monsters.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
function game(hero='agnes-baker',choice=0,n=1){
 let g=lobby('TEST')
 join(g,'A');g=apply(g,0,{a:'hero',hero,choice})
 for(let i=1;i<n;i++)join(g,'B'+i)
 return apply(g,0,{a:'start'})
}
const play=(g,a,data={},i=0)=>apply(g,i,{a,...data})
const choose=(g,value)=>play(g,'answer',{nonce:g.question.nonce,value},g.question.seat)
test('32 fichas, variantes exclusivas e preparação de cada opção',()=>{
 assert.equal(Object.keys(catalog.people).length,32)
 for(const [hero,h] of Object.entries(catalog.people))for(const [choice,assets] of h.choices.entries()){
  const g=game(hero,choice),v=view(g,0)
  assert.deepEqual(g.players[0].assets,[...h.fixed,...assets])
  assert.equal(v.resources.filter(x=>x.id.startsWith('base:')).length,h.fixed.length+assets.length)
  assert.ok(Number.isInteger(v.focusLimit))
  if(hero==='padre-mateo')assert.equal(g.players[0].stats.Espólios,1)
  if(hero==='minh-thi-phan-re')assert.ok(v.resources.some(r=>r.type==='Aliado'))
  if(hero==='calvin-wright'&&choice)assert.ok(v.table.some(c=>c.deck==='pactos'))
 }
 let g=lobby('T');join(g,'1');join(g,'2')
 g=play(g,'hero',{hero:'dexter-drake-re'})
 assert.throws(()=>play(g,'hero',{hero:'dexter-drake'},1))
})
test('Prévia privada, duas mãos por ação, custo do feitiço e bônus condicional',()=>{
 const g=game('daniela-reyes',1),p=g.players[0]
 p.assets.push('Becky','Faca da Grand-mère')
 const c=g.table.find(c=>c.zone==='Mapa');p.spot=c.spot
 const cmd={a:'guided',name:'Atacar',id:c.id}
 const before=structuredClone(g)
 const plan=preview(g,0,cmd)
 assert.deepEqual(g,before)
 assert.equal(plan.hands,2)
 const selected=['base:Chave Inglesa']
 assert.equal(preview(g,0,{...cmd,selected}).bonus,3)
 assert.throws(()=>apply(g,0,{...cmd,selected:[...selected,'base:Becky']}),/mãos/)
 assert.equal(apply(g,0,{...cmd,selected}).liveRoll.hands,1)
 const h=game('dexter-drake')
 h.players[0].assets.push('Bengala de Mágico','Faca da Grand-mère')
 assert.throws(()=>preview(h,0,{a:'activate',id:'base:Viagem Astral',selected:['base:Bengala de Mágico','base:Faca da Grand-mère']}),/mãos/)
})
test('Gabriel, foco dobrado e Amuleto Roubado com substituição de horror direto',()=>{
 let g=game('daniela-reyes')
 assert.equal(view(g,0).moveLimit,3);g.players[0].assets=[]
 assert.equal(view(g,0).moveLimit,2)
 g=play(game('minh-thi-phan-re'),'guided',{name:'Concentrar',key:'Força'})
 assert.equal(view(g,0).skills.Força,catalog.people['minh-thi-phan-re'].skills.Força+2)
 g=play(game('diana-stanley',1),'activate',{id:'base:Amuleto Roubado'})
 assert.equal(view(g,0).actionLimit,3)
 const n=g.tokens.length
 g=choose(g,'1');assert.equal(g.tokens.length,n+1)
 assert.equal(g.players[0].stats.Sanidade,catalog.people['diana-stanley'].sanity)
 assert.throws(()=>play(g,'activate',{id:'base:Amuleto Roubado'}))
 g=play(g,'next');assert.equal(view(g,0).actionLimit,2)
})
test('Relógios de turno, fase e rodada independentes',()=>{
 let g=game('agnes-baker',0,2)
 for(const clock of ['turn','phase','round']){
  grant(g,0,clock,'actions',1,clock);mark(g,0,clock,clock)
 }
 assert.equal(view(g,0).actionLimit,5)
 g=play(g,'next');assert.equal(view(g,0).actionLimit,4)
 assert.ok(ready(g,0,'turn','turn')&&!ready(g,0,'phase','phase'))
 g=play(g,'next');assert.equal(view(g,0).actionLimit,3)
 assert.ok(ready(g,0,'phase','phase')&&!ready(g,0,'round','round'))
 for(let j=0;j<3;j++)g=play(g,'phase')
 assert.equal(view(g,0).actionLimit,2);assert.ok(ready(g,0,'round'))
})
test('Efeitos simultâneos, escolha de ordem e retomada',()=>{
 let g=game('kate-winthrop',1)
 g.players[0].stats.Pistas=2
 g=play(g,'guided',{name:'Analisar'});g.roll.hits=2
 g=play(g,'resolve')
 assert.match(g.question.title,/próximo efeito/)
 g=choose(JSON.parse(JSON.stringify(g)),'1')
 g=choose(g,'clueBoard')
 assert.equal(g.track.Pistas,3)
 g=choose(g,'Força');g=choose(g,'')
 assert.deepEqual(g.players[0].focus,['Força']);assert.equal(g.question,null)
})
test('Vida de elite por quantidade inicial, sem reduzir na derrota',()=>{
 for(const n of [1,2,4,6]){
  const g=game('agnes-baker',0,n)
  const c=g.table.find(x=>x.zone==='Mapa')
  c.key=decks.monstros.find(k=>cards[k].tts===952300);c.damage=1
  g.players[0].defeated=true
  const m=view(g,0).table.find(x=>x.id===c.id).monster
  assert.equal(m.hp,2+n);assert.equal(m.remaining,1+n)
  assert.equal(vitality(3,2,n,1).hp,4+2*n)
 }
})

function headline(g,tts){
 const k=decks.manchetes.find(x=>cards[x].tts===tts)
 g.piles.manchetes=[k]
 return play(g,'draw',{deck:'manchetes'})
}
function reckon(g){g.phase=3;g.bag=[5];g.players[0].myth=0;return play(g,'myth')}
test('Rumores 29 e 32 · vitrine, troca, contador, explosão e pagamento',()=>{
 let g=game()
 const price=view(g,0).table.find(c=>c.zone==='Vitrine').price
 g=headline(g,589907)
 assert.equal(view(g,0).table.find(c=>c.zone==='Vitrine').price,price+2)
 g=play(g,'strike');g.roll.hits=1;g=play(g,'resolve')
 assert.equal(view(g,0).table.find(c=>c.zone==='Vitrine').price,price)
 g=headline(g,589910)
 assert.equal(g.discards.manchetes.length,1)
 g=reckon(reckon(g));assert.equal(g.rumor.count,2)
 g=reckon(g);assert.equal(g.rumor,null);assert.equal(g.discards.eventos.length,0)
 g=headline(g,589910);g.players[0].stats.Pistas=1
 g=choose(reckon(g),'pay');assert.equal(g.rumor,null);assert.equal(g.players[0].stats.Pistas,0)
})
test('Rumores 30 e 31 · falha, sucesso, pagamento após todos, privacidade',()=>{
 for(const tts of [589906,589911]){
  let g=headline(game('agnes-baker',0,2),tts)
  g.players[1].stats.Pistas=1
  g.table=g.table.filter(c=>c.zone!=='Mapa');g.tokens=[]
  const sanity=g.players[0].stats.Sanidade,n=g.tokens.length
  g=reckon(g)
  assert.equal(view(g,1).question.type,'waiting')
  g=choose(g,'roll');assert.equal(g.roll.skill,'Determinação')
  g.roll.hits=0;g=play(g,'resolve')
  if(tts===589906)assert.equal(g.players[0].stats.Sanidade,sanity-2)
  else assert.equal(g.tokens.length,n+1)
  g=choose(g,'roll');g.roll.hits=1;g=play(g,'resolve',{},1)
  assert.equal(g.question.seat,1);g=choose(g,'pay');assert.equal(g.rumor,null)
 }
})
test('Contador pessoal de Herança e limite de Charlie após compra',()=>{
 let g=play(choose(game('preston-fairmont'),''),'action',{name:'Coletar recursos'})
 assert.equal(g.players[0].counters.Herança,2)
 const money=g.players[0].stats.Dinheiro
 g=reckon(g);assert.equal(g.players[0].stats.Dinheiro,money+3)
 g=game('charlie-kane',1)
 assert.equal(view(g,0).focusLimit,0)
 g=play(g,'activate',{id:'hero:charlie-kane'});assert.equal(view(g,0).focusLimit,1)
})

test('Desfazer privado e limitado, custo manual, rolagem e confirmação excepcional',()=>{
 let g=game('agnes-baker',0,2)
 const n=g.players[0].stats.Dinheiro
 g=play(g,'action',{name:'Coletar recursos'})
 assert.equal(g.players[0].stats.Dinheiro,n+1)
 const undo=(g,confirm=false,i=0)=>play(g,'undo',{expected:g.revision,step:g.history.at(-1).revision,confirm},i)
 assert.throws(()=>undo(g,true,1))
 g=undo(g)
 assert.equal(g.players[0].stats.Dinheiro,n);assert.equal(g.players[0].used.length,0)
 for(let j=0;j<14;j++)g=play(g,'stat',{key:'Dinheiro',delta:1})
 assert.equal(g.history.length,12)
 assert.ok(!g.history[0].before.history)
 g=play(g,'roll',{skill:'Força',mod:0})
 assert.throws(()=>undo(g))
 assert.equal(view(g,1).history,undefined);assert.equal(view(g,1).undo,null)
 assert.throws(()=>play(g,'undo',{confirm:true,expected:g.revision-1,step:g.revision}))
 const after=undo(JSON.parse(JSON.stringify(g)),true)
 assert.ok(!after.roll);assert.ok(after.revision>g.revision)
})
test('Relógio não soma o período fechado e a retomada preserva decisão e histórico',async()=>{
 const {tick,elapsed}=await import('../server/history.js')
 const {store}=await import('../server/store.js')
 const room={game:game()}
 tick(room,room.game,true,0)
 tick(room,room.game,false,1500)
 assert.equal(elapsed(room,9000),1500)
 tick(room,room.game,true,9500)
 assert.equal(elapsed(room,10000),2000)
 const db=store(':memory:')
 try{
  const s=db.enter({a:'create',name:'Um'})
  const {code}=s.room.game
  const g=play(game('diana-stanley',1),'activate',{id:'base:Amuleto Roubado'})
  g.code=code;g.elapsed=1500;s.room.game=g
  db.drop(s.room)
  const restored=db.enter({a:'resume',code,token:s.token}).room.game
  assert.equal(restored.elapsed,1500);assert.equal(restored.question.nonce,g.question.nonce)
  assert.equal(restored.history.length,g.history.length)
  assert.equal(choose(restored,'0').players[0].stats.Sanidade,catalog.people['diana-stanley'].sanity-1)
 }finally{db.close()}
})
