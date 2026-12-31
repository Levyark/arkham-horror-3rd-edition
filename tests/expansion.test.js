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
test('Todas as fichas, variantes exclusivas e preparação de cada opção',()=>{
 assert.equal(Object.keys(catalog.people).length,catalog.expansions?36:32)
 assert.match(catalog.people['peter-chamine'].ability,/Pechincha/)
 assert.match(catalog.people['skids-otoole'].ability,/Não Voltarei/)
 assert.doesNotMatch(catalog.people['skids-otoole'].ability,/Limite de Concentração/)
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
 assert.equal(view(g,0).actionLimit,2,'a ação extra só vem depois do horror')
 const n=g.tokens.length
 g=choose(g,'1');assert.equal(view(g,0).actionLimit,3);assert.equal(g.tokens.length,n+1)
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
function reckon(g){
 g.phase=3;g.bag=[5];g.players[0].myth=0
 g=play(g,'myth')
 // Exercitar os mesmos percursos anteriores, com a ficha antes dos demais.
 if(g.steps?.[0]?.type==='reckonOrder'){
  assert.match(g.question.options[0][1],/Azathoth/)
  g=choose(g,'0')
 }
 return g
}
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
 g=reckon(g)
 if(g.steps?.[0]?.type==='doomOrder')g=choose(g,g.question.options[0][0])
 assert.equal(g.rumor,null);assert.equal(g.discards.eventos.length,0)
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
 g=play(game('charlie-kane',1),'resolve')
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

test('Calvin transfere fichas em direções opostas sem criar uma perda',()=>{
 let g=game('calvin-wright',0,2)
 g.players[1].stats.Vida-=2;g.players[0].stats.Sanidade--
 const before=g.players[1].stats.Vida
 g=play(g,'exchange',{player:1,damage:2,horror:-1})
 assert.equal(g.players[0].stats.Vida,4)
 assert.equal(g.players[1].stats.Vida,before+2)
 assert.equal(g.players[0].stats.Sanidade,6)
 assert.equal(g.players[0].used.length,1)
})
test('Marie dá uma ação fora do turno que não pode se repetir',()=>{
 let g=game('marie-lambeau',0,2)
 g=play(g,'action',{name:'Coletar recursos'})
 g=choose(g,'1')
 assert.throws(()=>play(g,'guided',{name:'Concentrar',key:'Força'},1))
 g=play(g,'action',{name:'Coletar recursos'},1)
 assert.equal(g.turn,0);assert.equal(g.bonusAction,null)
 g=play(g,'next')
 assert.equal(view(g,1).actionLimit-g.players[1].used.length,2)
 assert.throws(()=>play(g,'action',{name:'Coletar recursos'},1))
})
test('Veludo Esfumaçado respeita Melodia, engajamento e ações já feitas pelo destinatário',()=>{
 let g=game('marie-lambeau',0,2)
 g=play(g,'hero',{hero:'patrice-hathaway',player:1,choice:0})
 const p=g.players[1],c=g.table.find(c=>c.zone==='Mapa')
 c.key=decks.monstros.find(k=>cards[k].tts===952400)
 p.spot=c.spot='Gazeta de Arkham';c.engaged=1;c.exhausted=false;c.side='front'
 p.used=['Concentrar','Atacar']
 g.tokens=[{type:'Perdição',id:'local',spot:g.players[0].spot}]
 g=play(g,'guided',{name:'Defender'})
 const offer=x=>play(x,'resolve',{count:0})
 const noSong=structuredClone(g)
 noSong.players[1].assets=noSong.players[1].assets.filter(n=>n!=='Melodia Cativante')
 assert.ok(!offer(noSong).question)
 const repeat=structuredClone(g)
 repeat.players[1].used=['Defender']
 assert.ok(!offer(repeat).question)
 const exhausted=structuredClone(g)
 Object.assign(exhausted.table.find(x=>x.id===c.id),{exhausted:true,engaged:null})
 assert.ok(!offer(exhausted).question)
 g=offer(g)
 assert.equal(g.question?.title,'Veludo Esfumaçado · Defender')
 g=choose(g,'1')
 assert.deepEqual(view(g,1).restrictions.Defender,[])
 g=play(g,'guided',{name:'Defender'},1)
 g.roll.hits=1
 g=play(g,'resolve',{count:0,exhaust:[c.id]},1)
 assert.equal(g.table.find(x=>x.id===c.id).exhausted,true)
 assert.equal(g.turn,0)
 assert.equal(g.bonusAction,null)
 assert.equal(view(g,1).actionLimit,3)
 assert.equal(g.tokens.length,1)
})
test('Tommy pode interceptar e Silas pode redirecionar uma caça',()=>{
 let g=game('tommy-muldoon',0,2)
 const c=g.table.find(c=>c.zone==='Mapa')
 c.key=decks.monstros.find(k=>cards[k].tts===952500)
 c.spot=g.players[0].spot
 g.players[0].focus=['Determinação','Determinação','Determinação']
 g=play(g,'move',{id:'player',confirmRule:true,expected:g.revision,player:1,spot:c.spot})
 if(g.question.title.includes('Engajar'))g=choose(g,1)
 assert.match(g.question.title,/Escudo do Mal/)
 g=choose(g,'yes')
 assert.equal(g.table.find(x=>x.id===c.id).engaged,0)
 g=game('silas-marsh',0,2)
 const m=g.table.find(c=>c.zone==='Mapa')
 g.table=[m];m.key=decks.monstros.find(k=>cards[k].tts===952500)
 g.players[1].spot='Armazém';g.phase=1
 g=play(g,'monsters')
 assert.match(g.question.title,/Sangue Maculado/)
 g=choose(g,'1')
 assert.equal(g.table[0].spot,'Armazém')
})

test('Patrice embaralha O Observador, que exige rerrolagem e permite pagar uma pista',()=>{
 let g=game('patrice-hathaway',1)
 assert.ok(g.piles.monstros.includes('observador'))
 g.piles.monstros=['observador'];g.phase=3;g.bag=[1]
 g=play(g,'myth')
 assert.ok(g.players[0].assets.includes('O Observador'))
 g=play(g,'roll',{skill:'Conhecimento',mod:0})
 g.roll.dice=[1,6];g.roll.hits=1
 assert.throws(()=>play(g,'endRoll'),/Observador/)
 assert.throws(()=>play(g,'activate',{id:'base:O Observador',indices:[0]}),/sucesso/)
 g=play(g,'activate',{id:'base:O Observador',indices:[1]})
 g.roll.hits=1;g.players[0].stats.Pistas=1
 g=choose(play(g,'endRoll'),'watcher')
 assert.ok(!g.players[0].assets.includes('O Observador'));assert.equal(g.players[0].stats.Pistas,0)
})
test('Agatha vira o talento ao receber pista e pode analisar após defesa',()=>{
 let g=game('agatha-crane')
 const token=g.tokens.find(t=>t.type==='Pista'),district=token.spot
 const key=decks.eventos.find(k=>cards[k].nb===district)
 g.players[0].spot=catalog.locs[district][0]
 g.table.push({id:'pista',key,owner:0,zone:'Mão'})
 g=choose(play(g,'card',{op:'gain',id:'pista'}),'esoteric')
 assert.ok(g.players[0].assets.includes('Método Científico'))
 g=play(g,'guided',{name:'Defender'});g.roll.hits=2
 g=choose(play(g,'resolve'),'scientific')
 assert.equal(g.bonusAction.name,'Analisar')
 g=play(g,'guided',{name:'Analisar'})
 assert.equal(g.players[0].limit,3)
 assert.ok(g.players[0].assets.includes('Princípio Esotérico'))
})

test('Substituir proficiência preserva modificadores, paga horror e respeita uso',()=>{
 let g=game('dexter-drake-re',1)
 const cmd={a:'roll',skill:'Força',mod:-1,replaceSkill:'hero:dexter-drake-re'}
 const plan=preview(g,0,cmd)
 assert.equal(plan.skill,'Conhecimento')
 assert.equal(plan.count,catalog.people['dexter-drake-re'].skills.Conhecimento-1)
 g=apply(g,0,cmd)
 if(g.question)g=play(g,'answer',{nonce:g.question.nonce,rows:[]})
 assert.equal(g.players[0].stats.Sanidade,catalog.people['dexter-drake-re'].sanity-1)
 assert.throws(()=>apply(g,0,cmd),/substituição/)
 g=game('charlie-kane',0)
 g.players[0].focus=['Força']
 g=apply(g,0,{...cmd,replaceSkill:'base:Voz da Autoridade'})
 assert.equal(g.roll.skill,'Influência')
})
test('Prevenção de Carson e Rede de Pesca mantêm decisões e exaustão',()=>{
 let g=game('carson-sinclair',1,2)
 g.players[0].focus.push('Conhecimento')
 const hp=g.players[1].stats.Vida
 g=play(g,'injury',{player:1,damage:2,horror:1})
 assert.equal(g.question.seat,0);g=choose(g,'Conhecimento')
 assert.equal(g.players[1].stats.Vida,hp);assert.equal(g.players[0].focus.length,0)
 g=game('silas-marsh')
 const c=g.table.find(c=>c.zone==='Mapa');g.table=[c];c.spot=g.players[0].spot
 g=play(g,'activate',{id:'base:Rede de Pesca',target:c.id})
 g.phase=1;g=play(g,'monsters')
 assert.equal(g.table[0].exhausted,true)
 assert.equal(g.table[0].net,0)
})
test('Câmera substitui a retirada e Stella decide antes de conhecer a ficha do Mito',()=>{
 let g=game('agatha-crane',1)
 g.phase=3;g.players[0].stats.Espólios=2
 const k=g.piles.eventos[0],n=g.bag.length
 g=play(g,'activate',{id:'base:Câmera Espiritual'})
 assert.equal(g.piles[cards[k].nb][0],k)
 assert.equal(g.players[0].myth,1);assert.equal(g.bag.length,n)
 assert.equal(g.players[0].stats.Espólios,0)
 g=choose(game('stella-clark',1),'')
 g.phase=3;g.bag=[4]
 g=play(g,'myth')
 assert.equal(g.lastMyth,undefined)
 assert.deepEqual(g.bag,[4])
 assert.ok(!JSON.stringify(view(g,0).question).includes('Explosão'))
 let normal=choose(g,'normal')
 if(normal.steps?.[0]?.type==='doomOrder')normal=choose(normal,0)
 assert.ok(normal.burst);assert.equal(normal.bag.length,0)
 assert.equal(normal.players[0].myth,1)
 g=choose(g,'replace')
 assert.deepEqual(g.bag,[4]);assert.deepEqual(g.drawn,[])
 assert.equal(g.players[0].myth,1)
 assert.ok(!g.burst);assert.equal(g.players[0].stats.Sanidade,catalog.people['stella-clark'].sanity-1)
})
test('Anotações substituem uma rerrolagem paga e Siga as Pistas troca o espólio',()=>{
 let g=game('kate-winthrop')
 g.players[0].stats.Pistas=2
 g=play(g,'guided',{name:'Analisar'})
 g.roll.dice=[4];g.roll.hits=0
 g=play(g,'reroll',{index:0,cost:'Pistas',research:true})
 assert.equal(g.roll.hits,1);assert.equal(g.players[0].stats.Pistas,1)
 assert.throws(()=>play(g,'reroll',{index:0,cost:'Pistas',research:true}))
 g=game('roland-banks')
 const c=g.table.find(c=>c.zone==='Mapa')
 c.key=decks.monstros.find(k=>cards[k].tts===952500);c.spot=g.players[0].spot
 g=play(g,'guided',{name:'Atacar',id:c.id});g.roll.hits=5
 const n=g.piles.eventos.length
 g=choose(play(g,'resolve'),'spawnClue')
 assert.equal(g.piles.eventos.length,n-1);assert.equal(g.players[0].stats.Espólios,0)
})

test('F08 e F13 no Web: Anotações substituem Pé de Coelho e Conhecimento Obscuro exige contagem exata',()=>{
 // F08: Kate substitui rerrolagem vinda de carta (Pé de Coelho 565006) sem gastar pista nem sortear novo dado
 let g=game('kate-winthrop')
 g.players[0].stats.Pistas=2
 const rabbitKey=Object.keys(cards).find(k=>cards[k].tts===565006)
 const caseKey=Object.keys(cards).find(k=>cards[k].tts===565013)
 g.table.push({id:'mao-565006',key:rabbitKey,zone:'Mão',owner:0,side:'front'})
 g.table.push({id:'mao-565013',key:caseKey,zone:'Mão',owner:0,side:'front'})
 g=play(g,'guided',{name:'Analisar'})
 g.roll.dice=[4,2,2,2];g.roll.hits=0
 // Carta de +1 (Cigarreira) não é rerrolagem e não aceita research:true
 assert.throws(()=>play(g,'reroll',{resource:'mao-565013',index:0,research:true}),/Anotações indisponíveis/)
 g=play(g,'reroll',{resource:'mao-565006',index:0,research:true})
 assert.deepEqual(g.roll.dice,[5,2,2,2])
 assert.equal(g.roll.hits,1)
 assert.equal(g.players[0].stats.Pistas,2)
 assert.equal(view(g,0).resources.find(r=>r.id==='mao-565006').spent,true)
 assert.equal(view(g,0).resources.find(r=>r.name==='Anotações de Pesquisa').spent,true)
 assert.throws(()=>play(g,'reroll',{index:1,cost:'Pistas',research:true}),/Anotações indisponíveis/)

 // F13: Diana com 2 perdições no espaço e 4 dados elegíveis (< 6) exige exatamente 2 índices distintos
 let d=game('diana-stanley',0)
 d.players[0].assets=['Conhecimento Obscuro']
 d.tokens.push({id:'dm1',type:'Perdição',spot:d.players[0].spot},{id:'dm2',type:'Perdição',spot:d.players[0].spot})
 d=play(d,'guided',{name:'Defender'})
 d.roll.dice=[4,4,2,2];d.roll.hits=0
 const darkId=view(d,0).resources.find(r=>r.name==='Conhecimento Obscuro').id
 assert.throws(()=>play(d,'activate',{id:darkId,indices:[0]}),/quantidade de dados/)
 assert.throws(()=>play(d,'activate',{id:darkId,indices:[0,0]}),/Escolha os dados/)
 d=play(d,'activate',{id:darkId,indices:[0,1]})
 assert.deepEqual(d.roll.dice,[5,5,2,2])
 assert.equal(d.roll.hits,2)
})

test('Faces de condição, descarte por resultado, imunidade e contador de carta',()=>{
 let g=play(game(),'condition',{name:'Amaldiçoado'})
 g=play(g,'roll',{skill:'Força',mod:0});assert.equal(g.roll.threshold,6)
 g.roll.hits=1;g=play(g,'endRoll');assert.equal(g.players[0].condition,null)
 g=play(g,'condition',{name:'Abençoado'})
 g=play(g,'roll',{skill:'Força',mod:0});assert.equal(g.roll.threshold,4)
 g.roll.hits=0;g=play(g,'endRoll');assert.equal(g.players[0].condition,null)
 g=play(g,'counter',{key:'Herança de Hiperbórea',delta:1})
 assert.equal(g.players[0].counters['Herança de Hiperbórea'],1)
 assert.equal(play(game('rex-murphy'),'condition',{name:'Abençoado'}).players[0].condition,null)
})
test('Bonnie antecede a Voz da Autoridade sem consumir o uso na prévia',()=>{
 let g=game('charlie-kane',0)
 const cmd={a:'roll',skill:'Força',mod:-1,beforeFocus:'Força'}
 const before=JSON.stringify(g),plan=preview(g,0,cmd)
 assert.equal(plan.focusSource.name,'Bonnie Walsh')
 assert.equal(plan.count,catalog.people['charlie-kane'].skills.Força)
 assert.equal(plan.replacements[0].name,'Voz da Autoridade')
 assert.equal(JSON.stringify(g),before)
 assert.throws(()=>apply(g,0,{...cmd,beforeFocus:'Livre'}))
 g=apply(g,0,{...cmd,replaceSkill:plan.replacements[0].id})
 assert.equal(g.roll.skill,'Influência')
 assert.equal(g.roll.mod,-1)
 assert.deepEqual(g.players[0].focus,['Força'])
 assert.ok(view(g,0).resources.find(x=>x.name==='Bonnie Walsh').spent)
 g=play(g,'endRoll')
 assert.throws(()=>apply(g,0,{...cmd,beforeFocus:'Observação|Força'}))
 g.round++
 assert.throws(()=>apply(g,0,{...cmd,beforeFocus:'Observação'}))
 g=apply(g,0,{...cmd,beforeFocus:'Observação|Força'})
 assert.deepEqual(g.players[0].focus,['Observação'])
})
const collect=g=>play(g,'action',{name:'Coletar recursos'})
test('Violino escolhe uma única proficiência e aguarda cada investigador da vizinhança',()=>{
 let g=game('patrice-hathaway',0,4)
 g.players[1].spot='Botica de Curiosidades'
 g.players[2].spot='Caverna Negra'
 g.players[3].spot='Gazeta de Arkham'
 g.players[3].focus=['Força']
 g=collect(g)
 assert.equal(g.question.title,'Violino de Patrice')
 g=choose(g,'Força')
 assert.deepEqual(g.question.options.map(x=>x[0]),['Força',''])
 g=choose(g,'')
 assert.equal(g.question.seat,1)
 assert.equal(view(g,0).question.type,'waiting')
 assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,value:'Força'}))
 g=choose(JSON.parse(JSON.stringify(g)),'Força')
 assert.ok(!g.question)
 assert.deepEqual(g.players.map(p=>p.focus),[[],['Força'],[],['Força']])
 assert.deepEqual(g.players[1].used,[])
 g=game('patrice-hathaway',0,2)
 g.players[0].spot='Rua Residencial 1';g.players[1].spot='Rua Residencial 2'
 assert.ok(!collect(g).question)
})
test('Violão usa Influência atual, alvos distintos e decisões individuais, com a Pechincha na fila',()=>{
 let g=game('peter-chamine',0,4)
 g.players[0].focus=['Influência']
 g.players[0].gear.Duque={horror:2}
 const mind=g.players[0].stats.Sanidade--
 g.players[1].spot='Botica de Curiosidades'
 g.players[2].spot='Caverna Negra'
 const slot=g.table.find(c=>c.zone==='Vitrine')
 slot.key=decks.itens[0]
 g=collect(g)
 assert.equal(g.question.title,'Escolha o próximo efeito')
 g=choose(g,g.question.options.find(x=>x[1]==='Violão do Peter')[0])
 assert.match(g.question.title,/0\/2/)
 assert.throws(()=>choose(g,'2'))
 g=choose(g,'0')
 assert.throws(()=>choose(g,'0'))
 g=choose(g,'1')
 // A carta só vale para investigadores: Duque não entra na recuperação.
 assert.ok(!g.question.options.some(o=>o[0].startsWith('heal:')))
 g=choose(g,'mind')
 assert.equal(g.players[0].stats.Sanidade,mind)
 assert.equal(g.players[0].gear.Duque.horror,2)
 assert.equal(g.question.seat,1)
 g=choose(g,'Determinação')
 assert.deepEqual(g.players[1].focus,['Determinação'])
 assert.equal(g.question.title,'Pechincha')
 g=choose(g,slot.id)
 assert.equal(g.table.filter(c=>c.zone==='Vitrine').length,5)
 assert.ok(!g.question)
 assert.deepEqual(g.players[3].focus,[])
})
test('Greve fecha Pechincha e o violão permite recuperar uma sanidade',()=>{
 let g=game('peter-chamine',0,2)
 g.rumor={kind:'strike',exempt:{}}
 const max=g.players[1].stats.Sanidade
 g.players[1].stats.Sanidade--
 g=collect(g)
 assert.match(g.question.title,/Violão do Peter/)
 g=choose(choose(g,'1'),'mind')
 assert.equal(g.players[1].stats.Sanidade,max)
 assert.ok(!g.question)
})
test('Descarte de Bonnie ao pagar horror cancela a concentração e a substituição, mantendo o teste',()=>{
 let g=game('charlie-kane')
 g.players[0].gear['Bonnie Walsh']={horror:2}
 const before=g.players[0].stats.Sanidade
 const d=g.piles.feiticos
 d.unshift(...d.splice(d.findIndex(k=>cards[k].name==='Processo Alquímico'),1))
 g=play(g,'draw',{deck:'feiticos',hand:true})
 const cmd={a:'activate',id:g.table.at(-1).id,beforeFocus:'Conhecimento',replaceSkill:'base:Voz da Autoridade'}
 assert.equal(preview(g,0,cmd).skill,'Influência')
 g=apply(g,0,cmd)
 assert.equal(g.question.type,'harm')
 g=play(g,'answer',{nonce:g.question.nonce,rows:[{id:'base:Bonnie Walsh',horror:1,damage:0}]})
 assert.equal(g.players[0].stats.Sanidade,before-1)
 assert.equal(view(g,0).focusLimit,0)
 assert.deepEqual(g.players[0].focus,[])
 assert.equal(g.roll.skill,'Conhecimento')
 assert.ok(!view(g,0).resources.find(r=>r.name==='Voz da Autoridade').spent)
 assert.equal(play(g,'resolve').test,null)
})
test('Molly Maxwell mantém o custo privado e espera a escolha após revelar',()=>{
 let g=game('dexter-drake-re',0,2)
 const top=g.piles.feiticos.slice(0,2)
 assert.equal(view(g,1).question.type,'waiting')
 assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,value:''},1))
 assert.ok(choose(g,'').players[0].assets.includes('Luz Ofuscante'))
 g=choose(g,'base:Luz Ofuscante')
 assert.ok(!g.players[0].assets.includes('Luz Ofuscante'))
 assert.ok(!view(g,1).log.at(-1).text.includes('Luz Ofuscante'))
 assert.deepEqual(g.table.slice(-2).map(c=>c.key),top)
 const value=g.question.options[1][0]
 g=choose(JSON.parse(JSON.stringify(g)),value)
 assert.equal(g.piles.feiticos.at(-1),top[0])
 assert.equal(g.table.find(c=>c.id===value).owner,0)
 assert.equal(g.players[0].used.length,0)
 assert.ok(!game('dexter-drake-re',1).question)
})
test('Cobrando Favores renova o saldo e paga recrutamento sem trocas',()=>{
 let g=game('charlie-kane',1,2)
 assert.equal(g.roll.skill,'Influência')
 g.roll.hits=3
 g=play(g,'resolve')
 const value=g=>g.players[0].counters['Cobrando Favores']
 assert.equal(value(g),3)
 g.players[0].stats.Dinheiro=0
 assert.throws(()=>play(g,'trade',{player:1,key:'Dinheiro',amount:1}),/insuficiente/)
 g=play(g,'activate',{id:'hero:charlie-kane'})
 assert.equal(value(g),1)
 assert.equal(g.players[0].stats.Dinheiro,0)
 g.phase=3;g.turn=1;g.done=[0]
 g=play(g,'next',{},1)
 assert.equal(value(g),0)
 assert.equal(g.test.name,'Cobrando Favores')
})
