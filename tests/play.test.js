import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,view,catalog,image,lobby,join,migrate} from '../server/engine.js'

const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
function game(n=1){
 const g=lobby('play')
 for(let j=0;j<n;j++)join(g,'p'+j)
 return apply(g,0,{a:'start'})
}
const play=(g,a,data={},i=0)=>apply(g,i,{a,...data})
const chapter=(g,step,data={})=>play(g,'chapter',{step,...data})
const guided=(g,name,data={})=>play(g,'guided',{name,...data})
const move=(g,spot)=>play(g,'move',{id:'player',confirmRule:true,expected:g.revision,spot})
const monsters=g=>view(g,0).table.filter(c=>c.monster)
const archive=(g,n)=>view(g,0).table.find(c=>c.deck==='arquivo'&&c.name===String(n))
// Injeta somente o resultado da rolagem na cópia de teste do estado.
function resolve(g,hits){
 g.roll.hits=hits
 return play(g,'resolve')
}
function clearMonsters(g){
 for(const c of monsters(g))g=play(g,'card',{id:c.id,op:'top'})
 return g
}
test('O arquivo usa as faces conferidas, inclusive nas salas antigas',()=>{
 const g=game()
 const c2=archive(g,2),c3=archive(g,3)
 assert.match(image(g,0,c2),/-9-4-1\.webp$/)
 assert.match(image(g,0,c3),/-9-4-2\.webp$/)
 const old=structuredClone(g)
 delete old.schema
 const a=old.table.find(c=>c.id===c2.id),b=old.table.find(c=>c.id===c3.id)
 ;[a.key,b.key]=[b.key,a.key]
 migrate(old);migrate(old)
 assert.equal(image(old,0,c2),image(g,0,c2))
 assert.equal(image(old,0,c3),image(g,0,c3))
})
test('22 espaços conectados, sem centros ou Futuro, e custos do trajeto',()=>{
 const adj=catalog.adjacent
 assert.equal(Object.keys(adj).length,22)
 assert.ok(!adj.centro&&!adj['O Futuro'])
 for(const [from,ns] of Object.entries(adj))for(const to of ns)assert.ok(adj[to].includes(from))
 let g=game()
 const route=view(g,0).moves.find(m=>m.spot==='La Bella Luna')
 assert.equal(route.cost,1)
 const cash=g.players[0].stats.Dinheiro
 assert.throws(()=>guided(g,'Mover',{spot:'O Futuro'}))
 g=guided(g,'Mover',{spot:route.spot,confirmRule:true,expected:g.revision})
 assert.equal(g.players[0].stats.Dinheiro,cash-1)
 assert.throws(()=>guided(g,'Mover',{spot:'Praça da Independência'}))
})
test('Análise, concentração, custo de rerrolagem e isolamento do teste',()=>{
 let g=game(2)
 g.players[0].stats.Pistas=3
 g=guided(g,'Concentrar',{key:'Observação'})
 g=guided(g,'Analisar')
 assert.equal(g.roll.dice.length,catalog.people[g.players[0].hero].skills.Observação+1)
 assert.throws(()=>play(g,'resolve',{},1))
 assert.throws(()=>play(g,'next'))
 assert.throws(()=>play(g,'roll',{skill:'Livre',mod:3},1))
 g=play(g,'reroll',{cost:'Observação',index:0})
 assert.deepEqual(g.players[0].focus,[])
 assert.throws(()=>play(g,'reroll',{cost:'Observação',index:0}))
 g=resolve(g,2)
 assert.equal(g.track.Pistas,2);assert.equal(g.players[0].stats.Pistas,1)
 assert.throws(()=>play(g,'resolve'))
})
test('Defesa remove a anomalia ao limpar a vizinhança e rende espólio',()=>{
 let g=game()
 const spot=g.players[0].spot
 g.tokens=g.tokens.filter(t=>t.type!=='Perdição')
 for(let j=0;j<3;j++)g=play(g,'token',{type:'Perdição',spot})
 assert.ok(g.tokens.some(t=>t.type==='Anomalia'))
 g=resolve(guided(g,'Defender'),3)
 assert.ok(!g.tokens.some(t=>t.type==='Anomalia'))
 assert.equal(g.players[0].stats.Espólios,1)
})
test('Ataque, engajamento, evasão e preparação sem segundo ataque',()=>{
 let g=move(game(),'Caverna Negra')
 const c=monsters(g).find(c=>c.engaged===0)
 assert.ok(view(g,0).blocked)
 assert.throws(()=>play(g,'action',{name:'Coletar recursos'}))
 const hit=resolve(guided(g,'Atacar',{id:c.id}),1)
 assert.equal(hit.piles.monstros[0],g.table.find(x=>x.id===c.id).key)
 assert.equal(hit.players[0].stats.Espólios,0)
 assert.ok(!view(hit,0).blocked)
 g=play(g,'card',{op:'top',id:monsters(g).find(x=>x.id!==c.id).id})
 g=resolve(guided(g,'Evadir'),1)
 assert.equal(g.players[0].limit,3)
 assert.ok(monsters(g)[0].exhausted)
 const before=g.players[0].stats.Vida
 g=play(play(g,'next'),'monsters')
 assert.equal(g.players[0].stats.Vida,before)
 assert.ok(view(g,0).blocked)
 assert.throws(()=>play(g,'monsters'))
 assert.throws(()=>play(play(g,'next'),'encounter',{hand:true}))
})
test('Patrulha até o espaço instável e dano após engajar',()=>{
 let g=game()
 g=move(g,'Manicômio de Arkham')
 g.discards.eventos=[Object.keys(cards).find(k=>cards[k].doom?.includes('La Bella Luna'))]
 g=move(g,'La Bella Luna')
 const health=g.players[0].stats.Vida
 g=play(play(g,'next'),'monsters')
 assert.match(g.question.title,/ativar/)
 while(g.question)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options?.[0][0]})
 assert.ok(monsters(g).some(c=>c.engaged===0&&c.spot==='La Bella Luna'))
 assert.ok(g.players[0].stats.Vida<health)
})
test('Atacar um exausto não o engaja mesmo quando o ataque falha',()=>{
 let g=game()
 const c=monsters(g)[0]
 g=play(g,'monsterState',{state:'exhausted',id:c.id})
 g=move(g,c.spot)
 g=resolve(guided(g,'Atacar',{id:c.id}),0)
 assert.ok(!view(g,0).blocked)
 assert.equal(monsters(g).find(m=>m.id===c.id).exhausted,true)
})
test('Troca presencial registra uma única ação e não cria recursos',()=>{
 let g=game(2)
 g.players[0].stats.Pistas=2
 const trade={player:1,key:'Pistas',amount:1}
 assert.throws(()=>play(g,'trade',{...trade,amount:-1}))
 assert.throws(()=>play(move(g,'Bar do Hibb'),'trade',trade))
 g=play(play(g,'trade',trade),'trade',trade)
 assert.deepEqual(g.players[0].used,['Trocar'])
 assert.deepEqual(g.players.map(p=>p.stats.Pistas),[0,2])
 assert.throws(()=>play(g,'trade',trade))
})
test('Derrota descarta a mão, soma perdição, preserva o Mito e exige novo investigador',()=>{
 let g=play(game(),'draw',{deck:'itens',hand:true})
 const old=g.players[0].hero
 g.players[0].stats.Vida=1
 g=play(g,'stat',{key:'Vida',delta:-1})
 if(g.question){assert.equal(g.question.type,'harm');g=play(g,'answer',{nonce:g.question.nonce,rows:[]})}
 assert.equal(g.track.Perdição,1);assert.ok(g.players[0].defeated)
 assert.ok(!g.table.some(c=>c.owner===0))
 for(let j=0;j<3;j++)g=play(g,'next')
 for(let j=0;j<2;j++){
  g=play(g,'myth')
  while(g.question){
   assert.equal(g.question.type,'pick')
   g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options[0][0]})
  }
 }
 assert.equal(g.players[0].myth,2)
 assert.throws(()=>play(g,'myth'))
 assert.throws(()=>play(g,'next'))
 assert.throws(()=>play(g,'replace',{hero:old}))
 g=play(g,'replace',{hero:'jenny-barnes',choice:1})
 g=play(g,'next')
 assert.equal(g.round,2);assert.equal(g.players[0].hero,'jenny-barnes')
 assert.equal(g.players[0].spot,'Estação Ferroviária')
})
test('Encontro privado, reinserção do evento e recebimento da pista',()=>{
 let g=game(2)
 const nb=g.tokens.find(t=>t.type==='Pista').spot
 const spot=catalog.locs[nb].at(-1)
 g=move(g,spot);g.phase=2
 const top=()=>g.piles[nb].sort((a,b)=>Number(cards[b].deck==='eventos')-Number(cards[a].deck==='eventos'))
 const k=top()[0]
 g=play(g,'encounter',{hand:true})
 const id=g.table.at(-1).id
 assert.ok(!view(g,1).table.some(c=>c.id===id))
 assert.throws(()=>play(g,'encounter',{hand:true}))
 g=play(g,'card',{op:'discard',id,abandon:true})
 assert.ok(g.piles[nb].slice(0,3).includes(k))
 top();g.players[0].encounter=false
 g=play(g,'encounter',{hand:true})
 g=play(g,'card',{op:'gain',id:g.table.at(-1).id})
 assert.equal(g.players[0].stats.Pistas,1)
 assert.equal(g.discards.eventos.length,2)
})
test('Acerto de contas, monstros na rua e reabastecimento do Mito',()=>{
 let g=game()
 g=play(g,'move',{id:monsters(g)[0].id,spot:'Rua Arborizada 1'})
 g.phase=3;g.bag=[5];g.drawn=[6]
 const count=g.tokens.length
 g=play(g,'myth')
 assert.match(g.question.title,/Perdição adjacente/)
 const chosen=g.question.options.at(-1)[0]
 g=play(g,'answer',{nonce:g.question.nonce,value:chosen})
 assert.ok(g.tokens.some(t=>t.spot===chosen&&t.type==='Perdição'))
 assert.ok(g.tokens.length>=count+2)
 assert.ok(!g.tokens.some(t=>t.type==='Perdição'&&t.spot==='Rua Arborizada 1'))
 g=play(g,'myth');assert.equal(g.bag.length,1)
})
test('Cartas 3 → 5 → 4, recuo, barreira, ritual e vitória pelo epicentro',()=>{
 let g=game();g.track.Perdição=3;g.track.Pistas=8
 g=chapter(g,'early',{spot:view(g,0).leaderStreets[0]})
 assert.ok(!archive(g,3)&&archive(g,5))
 g=clearMonsters(chapter(g,'markers'))
 const red=g.tokens.find(t=>t.secret==='Vermelho'),blue=g.tokens.find(t=>t.secret==='Azul')
 g=chapter(move(g,red.spot),'reveal',{id:red.id})
 assert.match(g.question.title,/Barreira da carta 7/)
 g=play(g,'answer',{nonce:g.question.nonce,value:g.question.destinations[0]})
 assert.notEqual(g.players[0].spot,red.spot)
 assert.ok(!view(g,0).moves.some(m=>m.spot===red.spot))
 assert.throws(()=>chapter(g,'enterFuture'))
 g=play(g,'clear')
 g=chapter(move(g,blue.spot),'reveal',{id:blue.id})
 assert.ok(!archive(g,4)&&archive(g,6))
 g=chapter(clearMonsters(g),'ritual')
 assert.equal(g.track.Pistas,3);assert.equal(archive(g,7).side,'back')
 g=chapter(move(play(g,'clear'),red.spot),'protect')
 assert.equal(g.status,'Vitória');assert.equal(archive(g,5).side,'back')
})
test('Barreira · cada pessoa recua em sua própria vez, sem ação ou custo de movimento',()=>{
 let g=clearMonsters(game(3))
 g.track.Pistas=3
 g=chapter(g,'markers')
 const red=g.tokens.find(t=>t.secret==='Vermelho')
 for(const p of g.players)p.spot=red.spot
 const cash=g.players.map(p=>p.stats.Dinheiro)
 const [a,b]=catalog.adjacent[red.spot]
 g=chapter(g,'reveal',{id:red.id})
 assert.equal(g.question.seat,0)
 assert.equal(view(g,1).question.type,'waiting')
 assert.deepEqual(g.question.destinations,catalog.adjacent[red.spot])
 const nonce=g.question.nonce
 assert.throws(()=>play(g,'answer',{nonce,value:b},1),/Aguarde/)
 g=play(g,'answer',{nonce,value:a})
 assert.equal(g.question.seat,1)
 assert.equal(view(g,0).question.type,'waiting')
 assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,value:b},0),/Aguarde/)
 g=play(JSON.parse(JSON.stringify(g)),'answer',{nonce:g.question.nonce,value:b},1)
 assert.equal(g.question.seat,2)
 g=play(g,'answer',{nonce:g.question.nonce,value:a},2)
 assert.ok(!g.question)
 assert.deepEqual(g.players.map(p=>p.spot),[a,b,a])
 assert.deepEqual(g.players.map(p=>p.used),[['Carta 4'],[],[]])
 assert.deepEqual(g.players.map(p=>p.stats.Dinheiro),cash)
})
test('Cartas 8 e 9, epicentro oculto ou inicial, ritual no Futuro e Caos Cego',()=>{
 for(const withMarkers of [true,false]){
  let g=game()
  g.track.Pistas=5;g.track.Perdição=7
  if(withMarkers)g=chapter(g,'markers')
  const red=g.tokens.find(t=>t.secret==='Vermelho')
  g=chapter(g,'early',{spot:view(g,0).leaderStreets[0]})
  g=chapter(g,'future')
  assert.equal(g.epicenter,red?.spot??'Estação Ferroviária')
  assert.equal(g.bag.length,16);assert.equal(g.bag.filter(x=>x===4).length,2)
  assert.equal(g.bag.filter(x=>x===0).length,4)
  assert.ok(!archive(g,5)&&!archive(g,4)&&archive(g,8)&&archive(g,9))
  assert.throws(()=>chapter(g,'future'))
  g=chapter(move(clearMonsters(g),g.epicenter),'enterFuture')
  assert.deepEqual(view(g,0).moves,[])
  let loss=structuredClone(g);loss.track.Perdição=12
  loss=play(loss,'token',{type:'Perdição',spot:'O Futuro'})
  assert.equal(loss.status,'Derrota');assert.equal(loss.ending,'Caos Cego')
  assert.equal(archive(loss,9).side,'back')
  g=chapter(g,'transfer');assert.equal(g.roll.mod,-2)
  g=resolve(g,0);assert.equal(g.track.Pistas,5)
  const sanity=g.players[0].stats.Sanidade
  g=play(play(play(g,'next'),'next'),'encounter')
  assert.equal(g.players[0].stats.Sanidade,sanity-2)
  g=play(play(g,'next'),'next')
  for(let j=0;j<5;j++){
   g=resolve(chapter(g,'transfer'),1)
   if(j<4)for(let p=0;p<4;p++)g=play(g,'next')
  }
  assert.equal(g.status,'Vitória');assert.equal(g.ending,'Perdido no Tempo')
  assert.equal(g.track.Pistas,0);assert.equal(archive(g,9).side,'back')
 }
})
