import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,lobby,join,view,catalog} from '../server/engine.js'
import {section} from '../server/sections.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const house='Rua Residencial 1',bridge='Rua com Ponte 1',tree='Rua Arborizada 2'
const doIt=(g,a,opts={})=>apply(g,0,{a,...opts})
const pick=(g,value,data={})=>doIt(g,'storyChoice',{expected:g.revision,value,...data})
const move=(g,value)=>doIt(g,'answer',{nonce:g.question.nonce,value})
const result=(g,n)=>{g=pick(g,'test');g.roll.hits=n;return doIt(g,'resolve')}
function street(id,spot,options={}){
 let g=lobby('RUAS')
 join(g,'A')
 if(options.origin)g=doIt(g,'hero',{hero:'peter-chamine',choice:1})
 g=doIt(g,'start')
 const key=decks.ruas.find(k=>cards[k].tts===id)
 g.phase=2
 const p=g.players[0]
 p.spot=options.origin||spot
 p.stats.Dinheiro=options.cash??5;p.stats.Vida=2;p.stats.Sanidade=2
 g.tokens=[]
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 g.piles.ruas=[key,...g.piles.ruas.filter(k=>k!==key)]
 if(options.prepare)options.prepare(g)
 g=doIt(g,'encounter',{hand:true,spot})
 const c=g.table.at(-1)
 assert.equal(c.key,key)
 assert.equal(view(g,0).guidedEvent,c.id)
 return doIt(g,'story',{id:c.id})
}
test('As oito cartas reconhecem as sete ruas e resolvem os 24 trechos com aceitação e recusa',()=>{
 const types=Object.keys(catalog.spots).filter(x=>catalog.spots[x][2]==='ruas')
 for(const key of decks.ruas){
  const {tts}=cards[key]
  for(const spot of types)assert.ok(section(tts,spot),tts+' '+spot)
  for(const s of [house,bridge,tree])for(const yes of [false,true]){
   let g=street(tts,s)
   for(let i=0;g.story;i++){
    assert.ok(i<10,tts+' '+s)
    if(g.question){g=move(g,g.question.destinations.at(yes?-1:0));continue}
    const v=view(g,0).story
    if(v.op==='test')g=result(g,yes?1:0)
    else if(v.op==='shop')g=pick(g,'',{ids:yes&&v.items.length?[v.items[0].id]:[]})
    else g=pick(g,v.options.at(yes?0:-1)[0])
   }
   assert.equal(g.piles.ruas.at(-1),key)
   assert.equal(g.players[0].used.length,0)
   assert.equal(g.players[0].stats.Pistas,0)
   assert.ok(!g.question&&!g.test)
  }
 }
})
test('Atalho permite atravessar um monstro, respeita a barreira e engaja no destino',()=>{
 const through='Ilha Não Visitada',end='Docas do Rio',blocked='Clube do Tique-Taque'
 const g=result(street(964100,house,{prepare:g=>{
  for(const place of [through,end]){
   const key=decks.monstros.find(k=>[952300,952500].includes(cards[k].tts)&&!g.table.some(c=>c.key===k))
   g.table.push({id:'m'+place,key,zone:'Mapa',spot:place,side:'back',damage:0,engaged:null})
  }
  g.epicenter=blocked
  g.table.push({id:'barreira',key:decks.arquivo.find(k=>cards[k].name==='7'),side:'front',zone:'Códice'})
 }}),1)
 assert.ok(g.question.destinations.includes(end))
 assert.ok(!g.question.destinations.includes(blocked))
 assert.throws(()=>move(g,blocked))
 const after=move(g,end)
 assert.equal(after.players[0].spot,end)
 assert.equal(after.players[0].stats.Dinheiro,5)
 assert.equal(after.table.find(c=>c.spot===through).engaged,null)
 assert.equal(after.table.find(c=>c.spot===end).engaged,0)
})
test('Falha no atalho coloca o monstro exausto na rua, sem resolver o destino habitual',()=>{
 const g=result(street(964100,house),0)
 const c=g.table.find(t=>t.zone==='Mapa')
 assert.equal(c.spot,house)
 assert.ok(c.exhausted)
 assert.equal(c.engaged,null)
 assert.equal(c.side,'front')
 assert.ok(!g.question)
})
test('Andarilho calcula distância pelo espaço visitado e não desloca quem recusa',()=>{
 const origin='Estação Ferroviária'
 const g=street(964200,tree,{origin})
 assert.ok(g.question.destinations.includes('Manicômio de Arkham'))
 assert.ok(!g.question.destinations.includes('Botica de Curiosidades'))
 assert.equal(move(g,origin).players[0].spot,origin)
 assert.equal(move(g,'Manicômio de Arkham').players[0].spot,'Manicômio de Arkham')
 const after=result(street(964100,house,{origin:'La Bella Luna'}),0)
 assert.equal(after.table.find(t=>t.zone==='Mapa').spot,house)
 assert.equal(after.players[0].spot,'La Bella Luna')
})
test('Fruta · pagar, recusar ou sofrer a maldição sem duplicar o custo',()=>{
 const g=street(964400,tree)
 const p=pick(g,'pay').players[0]
 assert.equal(p.stats.Vida,4)
 assert.equal(p.stats.Dinheiro,4)
 assert.ok(!p.condition)
 const poor=street(964400,tree,{cash:0})
 assert.throws(()=>pick(poor,'pay'))
 assert.equal(pick(poor,'skip').players[0].stats.Vida,2)
 const free=pick(poor,'free').players[0]
 assert.equal(free.stats.Vida,4)
 assert.equal(free.condition,'Amaldiçoado')
})
test('Ponte · uma pista aparece no mapa e a mercadoria admite devolução ou item',()=>{
 let g=result(street(964100,bridge),1)
 assert.equal(g.tokens.filter(t=>t.type==='Pista').length,1)
 assert.equal(g.players[0].stats.Pistas,0)
 g=street(964300,bridge)
 const back=pick(pick(g,'left'),'self').players[0]
 assert.equal(back.stats.Dinheiro,6)
 assert.equal(back.stats.Vida,3)
 assert.equal(back.stats.Sanidade,3)
 const keep=pick(pick(g,'right'),'deck')
 assert.equal(keep.players[0].stats.Dinheiro,5)
 assert.ok(keep.table.some(t=>t.owner===0&&cards[t.key].deck==='itens'))
})
