import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {CONTENT_VERSION,apply,catalog,join,lobby,migrate,preview,view} from '../server/engine.js'
import {compileSection} from '../server/programs.js'
import {scripts} from '../server/library.js'

const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const play=(g,a,data={},i=0)=>apply(g,i,{a,...data})
// Encontro comum comprado pela via normal, com a carta pedida no topo do baralho do local.
function setup(tts,spot,{scenario='approach_of_azathoth',seats=2,stats={},draw=true}={}){
 let g=lobby('LOCAL',scenario)
 for(let j=0;j<seats;j++)join(g,'P'+j)
 g.players[0].hero='agnes-baker';if(g.players[1])g.players[1].hero='stella-clark'
 g=play(g,'start',{expanded:true})
 for(const c of g.table)if(c.zone==='Mapa'){c.engaged=null;c.exhausted=true}
 for(let n=0;g.question&&n<20;n++)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options?.[0]?.[0]},g.question.seat)
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 g.phase=2;g.turn=0
 for(const p of g.players){p.spot=spot;p.assets=[];p.focus=[];p.mood=null;p.condition=null;p.encounter=false}
 Object.assign(g.players[0].stats,{Dinheiro:5,Pistas:0,Espólios:0,Atraso:0},stats)
 g.tokens=g.tokens.filter(t=>t.type==='Pista'&&false)
 const re=new RegExp('(^|-)'+tts+'$'),nb=catalog.spots[spot]?.[2]||catalog.allSpots?.[spot]?.[2]
 let key
 for(const d in g.piles){const j=g.piles[d].findIndex(k=>cards[k]?.tts===tts||re.test(k));if(j>=0)[key]=g.piles[d].splice(j,1)}
 assert.ok(key,'carta '+tts);g.piles[nb].unshift(key)
 return draw?play(g,'encounter',{hand:true}):g
}
const mine=(g,name,i=0)=>view(g,i).table.some(c=>c.owner===i&&c.name===name)
const LEO=[31600,'Ilha Não Visitada']
const hits=(g,n)=>{g.roll.hits=n;return g}
const go=(g,value,i=0)=>play(g,'story',{id:view(g,i).guided.id,...(value==null?{}:{value}),expected:g.revision},i)

test('Leo de Luca · passar no teste de Conhecimento entrega o aliado e diz o que mudou',()=>{
 let g=setup(...LEO)
 const w=view(g,0).guided
 assert.equal(w.title,'Ilha Não Visitada')
 assert.match(w.text,/LEO DE LUCA/i)
 assert.deepEqual(w.actions.map(b=>[b.value,b.label]),[['test','Fazer o teste de Conhecimento (4 dados)']])
 assert.equal(w.gain,'Receber Leo de Luca');assert.equal(w.loss,'Nada acontece')
 const command={a:'story',id:w.id,value:'test',expected:g.revision}
 assert.equal(preview(g,0,command).count,4,'os dados do botão são os da prévia')
 g=play(hits(go(g,'test'),3),'resolve')
 assert.ok(mine(g,'Leo de Luca'))
 assert.ok(view(g,0).receipt.changes.some(c=>c.text==='Leo de Luca se juntou a você'&&c.good))
 assert.equal(view(g,1).receipt,null,'o resumo é privado')
})
test('Leo de Luca · o teste avulso feito com a carta aberta vale e não prende o encontro',()=>{
 let g=setup(...LEO)
 g=hits(play(g,'roll',{skill:'Conhecimento',mod:0}),3)
 assert.throws(()=>play(g,'card',{id:view(g,0).guided.id,op:'discard'}),e=>/ainda não foi resolvido/.test(e.message))
 const w=view(g,0).guided
 assert.deepEqual(w.actions.map(b=>b.value),['rolled'])
 assert.match(w.actions[0].label,/^Usar o resultado: 3 sucessos · receber Leo de Luca$/)
 g=go(g,'rolled')
 assert.ok(mine(g,'Leo de Luca'));assert.equal(g.story,null)
})
test('Teste avulso de outra proficiência não vale, e o encontro segue com o teste certo',()=>{
 let g=setup(...LEO)
 g=hits(play(g,'roll',{skill:'Força',mod:0}),3)
 assert.deepEqual(view(g,0).guided.actions.map(b=>b.value),['test'])
 g=go(g);assert.match(view(g,0).story.warning,/Força/)
 g=play(g,'storyChoice',{value:'test',expected:g.revision})
 g=play(hits(g,0),'resolve')
 assert.equal(mine(g,'Leo de Luca'),false)
 assert.equal(g.story,null)
})
test('Devolver a carta sem resolver exige confirmação e não entrega nada',()=>{
 let g=setup(...LEO)
 const id=view(g,0).guided.id
 for(const op of ['discard','top','bottom'])assert.throws(()=>play(g,'card',{id,op}),/ainda não foi resolvido/)
 g=play(g,'card',{id,op:'discard',abandon:true})
 assert.equal(view(g,0).guided,null)
 assert.equal(mine(g,'Leo de Luca'),false)
})
for(const [who,op,data] of [['a si','give',{player:0}],['a outro jogador','give',{player:1}],['à mesa','public',{}]])
 test('Carta de encontro entregue '+who+' continua resolvível por quem a comprou',()=>{
  let g=setup(...LEO)
  const id=view(g,0).guided.id
  g=play(g,'card',{id,op,...data})
  assert.equal(view(g,0).guided?.id,id)
  assert.equal(view(g,1).guided,null)
  assert.match(view(g,0).guided.text,/LEO DE LUCA/i,'o texto chega mesmo sem a carta na mão')
  assert.throws(()=>play(g,'story',{id,expected:g.revision},1))
  g=play(hits(go(g,'test'),1),'resolve')
  assert.ok(mine(g,'Leo de Luca'))
  assert.equal(g.table.some(c=>c.id===id),false,'a carta volta ao baralho')
 })
test('Entregar a si depois do teste avulso também não prende',()=>{
 let g=setup(...LEO)
 const id=view(g,0).guided.id
 g=hits(play(g,'roll',{skill:'Conhecimento',mod:0}),2)
 g=play(g,'card',{id,op:'give',player:0})
 g=go(g,'rolled')
 assert.ok(mine(g,'Leo de Luca'))
})
test('Continuar manualmente guarda o ponto: retomar não repete custo nem ganho',()=>{
 let g=setup(...LEO)
 g=go(g,'test')
 g=play(hits(g,2),'resolve',{manual:true})
 assert.equal(g.story,null)
 assert.deepEqual(view(g,0).guided.actions.map(b=>b.value),['passed','failed'])
 const lost=go(g,'failed'),won=go(g,'passed')
 assert.equal(mine(lost,'Leo de Luca'),false);assert.ok(mine(won,'Leo de Luca'))
})
test('Sem comprar nada na vitrine, a consequência impressa acontece (33000, Estação Ferroviária)',()=>{
 let g=setup(33000,'Estação Ferroviária')
 const before=view(g,0).table.filter(c=>c.owner===0&&c.deck==='aliados').length
 g=go(g)
 for(let n=0;g.story&&n<5;n++){
  const s=view(g,0).story
  g=play(g,'storyChoice',{...(s.op==='shop'?{ids:[]}:{value:'skip'}),expected:g.revision})
 }
 assert.equal(view(g,0).table.filter(c=>c.owner===0&&c.deck==='aliados').length,before+1)
 g=setup(33000,'Estação Ferroviária')
 g=go(g)
 while(view(g,0).story.op!=='shop')g=play(g,'storyChoice',{value:'skip',expected:g.revision})
 const item=view(g,0).story.items.find(x=>x.price<=5)
 if(item){
  g=play(g,'storyChoice',{ids:[item.id],expected:g.revision})
  assert.equal(view(g,0).table.filter(c=>c.owner===0&&c.deck==='aliados').length,before)
 }
})
test('Sem pista na vizinhança, os outros efeitos do encontro continuam',()=>{
 // 1915: "receba uma pista" e, em seguida, um teste de Influência por um aliado.
 let g=setup(1915,'Estação Ferroviária')
 g=go(g)
 assert.equal(g.players[0].stats.Pistas,0)
 assert.equal(view(g,0).story?.op,'test')
})
test('Custo que falta aparece bloqueado com o motivo, e recusar diz a consequência',()=>{
 const found=[]
 for(const [t,c] of Object.entries(scripts))if(c.modo==='espaço')for(const s of c.secoes){
  if(!catalog.spots[s.rotulo])continue
  const p=compileSection(+t,s,c.secoes)[0]
  if(p?.op==='pay'&&p.cost==='Dinheiro'&&!p.alternative&&(!found.length||p.fail.length&&found.length<2))found.push([+t,s.rotulo,p])
 }
 assert.ok(found.length)
 for(const [t,spot,p] of found){
  let g
  try{g=setup(t,spot,{stats:{Dinheiro:0}})}catch{continue}
  const w=view(g,0).guided
  if(w.first!=='pay')continue
  assert.equal(w.actions[0].disabled,true)
  assert.match(w.actions[0].label,/^Gastar \$\d+ /)
  assert.match(w.actions[0].reason,/Você tem \$0\. Faltam \$/)
  assert.match(w.actions.at(-1).label,/^Não gastar/)
  if(p.fail.length)assert.match(w.actions.at(-1).label,/ · /)
  assert.throws(()=>go(g,'pay'),/indisponível/)
 }
})
test('A janela não altera a mesa ao calcular botões e dados',()=>{
 const g=setup(...LEO),before=JSON.stringify(g)
 view(g,0);view(g,1)
 assert.equal(JSON.stringify(g),before)
})
test('Todo trecho gera botões, sem texto vazio nem marca técnica',()=>{
 // Todos os trechos impressos, num processo por vez. O estado é o mesmo, só a carta muda.
 const base=setup(...LEO)
 const card=base.table.find(c=>c.encounter)
 let n=0
 for(const [t,c] of Object.entries(scripts))for(const s of c.secoes){
  if(c.modo==='escolha'&&s!==c.secoes[0])continue
  const steps=compileSection(+t,s,c.secoes)
  if(!steps.length)continue
  const g={...base,table:base.table.map(x=>x===card?{...x,resume:{steps:structuredClone(steps),notes:[]}}:x)}
  const w=view(g,0).guided
  assert.ok(w.actions.length,t+' '+s.rotulo)
  for(const b of w.actions){
   assert.ok(b.label.length>5&&!/undefined|null|NaN|\[object|_|  /.test(b.label),t+' '+s.rotulo+' · '+b.label)
   if(b.disabled)assert.ok(b.reason,t)
  }
  assert.ok(w.actions.some(b=>b.main))
  n++
 }
 assert.ok(n>1900,'trechos conferidos: '+n)
})

test('carta de encontro tirada antes desta versão também volta a quem está no encontro',()=>{
 let g=setup(...LEO);const c=g.table.find(c=>c.encounter);delete c.encounterSeat
 g=play(g,'card',{id:c.id,op:'give',player:1})
 assert.equal(view(g,0).guided?.holder,1);assert.equal(view(g,1).guided,null)
 g=play(hits(go(g,'test'),1),'resolve')
 assert.ok(mine(g,'Leo de Luca'))
})

// Decisão de Yuri, 31/12/2026: inspecionar é opcional.
test('Cidade dos Gugs · o espólio vem sempre; o dano e a pista, só para quem inspeciona',()=>{
 const open=()=>{
  let g=lobby('LOCAL','dead_cry_out');join(g,'P0')
  g.players[0].hero='agnes-baker'
  g=play(g,'start',{expanded:true})
  for(let n=0;g.question&&n<20;n++)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options?.[0]?.[0]},g.question.seat)
  const key='scen-dead_cry_out-ev-97500'
  for(const d in g.piles)g.piles[d]=g.piles[d].filter(k=>k!==key)
  g.table=g.table.filter(c=>c.zone!=='Mapa'&&c.key!==key)
  g.phase=2;g.turn=0;g.players[0].spot='Cidade dos Gugs';g.players[0].encounter=true
  Object.assign(g.players[0].stats,{Pistas:0,Espólios:0})
  g.tokens=g.tokens.filter(t=>t.type!=='Pista')
  g.tokens.push({id:'pista',type:'Pista',spot:'underworld'})
  g.table.push({key,id:'gug',zone:'Mão',owner:0,side:'front',spot:null,angle:0,damage:0,engaged:null,exhausted:false,encounter:'Cidade dos Gugs'})
  return g
 }
 let g=go(open())
 const w=view(g,0).guided||view(g,0).story,labels=(w.actions||w.buttons||[]).map(b=>[b.value,b.label])
 assert.deepEqual(labels,[['pay','Sofrer 1 dano para receber 1 pista'],['skip','Não inspecionar']])
 assert.equal(g.players[0].stats.Espólios,1)
 const no=play(g,'storyChoice',{value:'skip',expected:g.revision})
 assert.equal(no.story,null);assert.equal(no.question??null,null);assert.equal(no.tokens.filter(t=>t.type==='Pista').length,1)
 assert.deepEqual(no.players[0].stats,g.players[0].stats)
 // Sem aliado para dividir, o dano vai direto para a investigadora.
 const yes=play(g,'storyChoice',{value:'pay',expected:g.revision})
 assert.equal(yes.question??null,null)
 assert.equal(yes.story,null)
 assert.deepEqual(yes.players[0].stats,{...g.players[0].stats,Vida:g.players[0].stats.Vida-1,Pistas:1})
})

test('A Vedra Botica de Magia #71700 · falhar descarta duas concentrações',()=>{
 let g=lobby('LOCAL','key_and_the_gate');join(g,'P0');g.players[0].hero='agnes-baker'
 g=play(g,'start',{expanded:true})
 for(let n=0;g.question&&n<20;n++)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options?.[0]?.[0]},g.question.seat)
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 g.phase=2;g.turn=0;Object.assign(g.players[0],{spot:'A Vedra Botica de Magia',encounter:true,focus:['Força','Influência','Conhecimento']})
 g.table.push({key:'scen-key_and_the_gate-ev-71700',id:'gato',zone:'Mão',owner:0,side:'front',spot:null,angle:0,damage:0,engaged:null,exhausted:false,encounter:'A Vedra Botica de Magia'})
 g=play(hits(go(g,'test'),0),'resolve')
 for(let n=0;n<4&&(g.question||g.story);n++)g=g.question?play(g,'answer',{nonce:g.question.nonce,value:g.question.options[0][0]}):play(g,'storyChoice',{value:(view(g,0).story.actions||view(g,0).story.buttons)[0].value,expected:g.revision})
 assert.equal(g.players[0].focus.length,1);assert.equal(g.story,null)
})

test('Partida salva antes da troca da base de 31/12/2026 abre e continua; versão desconhecida é recusada',()=>{
 const g=setup(...LEO);g.contentVersion='ahb3-lib-d6ab747624fc'
 const old=migrate(structuredClone(g));assert.equal(old.contentVersion,CONTENT_VERSION)
 assert.ok(mine(play(hits(go(old,'test'),2),'resolve'),'Leo de Luca'))
 assert.throws(()=>migrate({...structuredClone(g),contentVersion:'ahb3-lib-000000000000'}),e=>e.reasonCode==='content_version_mismatch')
})
test('Sessão guardada antes da troca da base ainda retoma a sala; versão desconhecida continua recusada',async()=>{
 const {store}=await import('../server/store.js'),db=store(':memory:')
 try{
  const a=db.enter({a:'create',name:'Aurora'}),e={a:'resume',code:a.room.game.code,token:a.token}
  assert.equal(db.enter({...e,contentVersion:'ahb3-lib-d6ab747624fc'}).seat,0)
  assert.throws(()=>db.enter({...e,contentVersion:'ahb3-lib-000000000000'}),e=>e.reasonCode==='content_version_mismatch')
 }finally{db.close()}
})
