import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {apply,catalog,join,lobby,view,image} from '../server/engine.js'
import {installed,publicArt,cardFile} from '../server/library.js'
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
function game(hero='bob-jenkins',choice=0){
 let g=lobby('AZ')
 join(g,'Um');join(g,'Dois')
 g=play(g,'hero',{hero,choice})
 return play(g,'start',{expanded:true})
}
test('Expansões em Azathoth mantêm as pilhas do cenário e todas as imagens públicas existem',{skip:!installed},()=>{
 const g=game()
 for(const [deck,count] of Object.entries({aliados:20,feiticos:18,especiais:86,itens:34,ruas:16,anomalias:12,monstros:12,manchetes:13,eventos:20,pactos:8,procurados:6,maculados:6}))
  assert.equal(g.piles[deck].length,count,deck)
 for(const d of Object.keys(catalog.locs))assert.ok(g.piles[d].length>=20)
 assert.equal(publicArt.size,17)
 for(const file of publicArt.values())assert.ok(existsSync(file),file)
 assert.ok(Object.values(catalog.people).every(h=>h.tts))
 assert.ok(Object.values(catalog.assets).every(a=>a.tts))
})
test('Uma compra da expansão tem arte privada e atributos do acervo',{skip:!installed},()=>{
 let g=game()
 const idx=g.piles.aliados.indexOf('tts-36700')
 g.piles.aliados.unshift(...g.piles.aliados.splice(idx,1))
 g=play(g,'draw',{deck:'aliados',hand:true})
 const r=view(g,0).resources.find(x=>x.tts===36700)
 assert.deepEqual([r.hp,r.san],[3,2])
 assert.ok(existsSync(cardFile(image(g,0,r))))
 assert.throws(()=>image(g,1,r))
 assert.ok(!JSON.stringify(view(g,1)).includes(r.name))
})
import {scripts,world} from '../server/library.js'
import {expansionNews} from '../server/programs.js'
function encounter(g,d,k,spot){
 g=structuredClone(g)
 g.players[0].spot=spot;g.phase=2;g.tokens=[]
 g.piles[d].unshift(...g.piles[d].splice(g.piles[d].indexOf(k),1))
 g=play(g,'encounter',{hand:true})
 return play(g,'story',{id:g.table.at(-1).id})
}
const pick=(g,value)=>play(g,'storyChoice',{value,expected:g.revision})
test('204 seções novas abrem no mapa sem revelar escolhas a outro jogador',{skip:!installed},()=>{
 let count=0
 const start=game()
 for(const d of [...Object.keys(catalog.locs),'ruas'])for(const k of start.piles[d].filter(k=>k.startsWith('tts-'))){
  for(const {rotulo} of scripts[k.slice(4)].secoes){
   const spot=d==='ruas'?'Rua '+(rotulo==='Ponte'?'com ':'')+rotulo+' 1':rotulo
   const g=encounter(start,d,k,spot)
   if(g.story){
    const v=view(g,0).story
    assert.deepEqual(view(g,1).story,{i:0})
    if(v.op)assert.ok(v.op==='shop'||v.options.length,k+' '+spot+' '+v.op)
   }else assert.ok(view(g,0).receipt)
   count++
  }
 }
 assert.equal(count,204)
 assert.equal(Object.values(world.manchetes).filter(t=>t.tts<100000&&expansionNews(t.tts)).length,12)
})
test('Custo alternativo de pista ou espólio e pacto por dois feitiços',{skip:!installed},()=>{
 const initial=game()
 initial.players[0].stats.Pistas=1
 initial.players[0].stats.Espólios=1
 let g=encounter(initial,'zona_norte','tts-33400','Gazeta de Arkham')
 let paid=pick(g,'Pistas')
 assert.equal(paid.players[0].stats.Espólios,1)
 assert.equal(paid.players[0].stats.Pistas,0)
 assert.equal(paid.players[0].stats.Dinheiro,g.players[0].stats.Dinheiro+4)
 g=pick(encounter(initial,'ruas','tts-36300','Rua com Ponte 1'),'pay')
 assert.equal(g.piles.pactos.length,7)
 assert.equal(g.piles.feiticos.length,16)
})

const ability=(g,source,value,seat=0)=>{
 const option=view(g,seat).opportunities.find(o=>o.key.startsWith(source))
 assert.ok(option,source)
 return play(g,'opportunity',{key:option.key,value:value??option.options[0][0],expected:g.revision},seat)
}
const answer=(g,value)=>play(g,'answer',{nonce:g.question.nonce,value},g.question.seat)
function equip(g,tts,deck){
 const key='tts-'+tts,pile=g.piles[deck],j=pile.indexOf(key)
 if(j<0){
  const c=g.table.find(c=>c.key===key)
  assert.ok(c,key);return play(g,'card',{id:c.id,op:'hand'})
 }
 pile.unshift(...pile.splice(j,1))
 if(deck==='especiais'){
  pile.shift()
  g.table.push({key,id:'test'+tts,zone:'Mão',owner:0,side:'front'})
  return g
 }
 return play(g,'draw',{deck,hand:true})
}
test('Bob · limite por itens, bênção, empreendedor, validação de oferta e compra',{skip:!installed},()=>{
 let g=game()
 assert.equal(view(g,0).focusLimit,1)
 g=play(g,'condition',{name:'Abençoado'})
 assert.equal(g.players[0].stats.Dinheiro,8)
 assert.equal(g.players[0].condition,null)
 const o=view(g,0).opportunities.find(o=>o.key.startsWith('992600'))
 const cmd={key:o.key,value:'ok',expected:g.revision}
 assert.throws(()=>play(g,'opportunity',cmd,1))
 assert.throws(()=>play(g,'opportunity',{...cmd,value:'fora'}))
 g=ability(g,'992600')
 assert.equal(g.roll.skill,'Influência')
 assert.equal(g.players[0].used.length,1)
 g.roll.hits=1
 g=play(g,'resolve')
 const id=g.question.options[0][0],price=view(g,0).table.find(c=>c.id===id).price
 assert.equal(view(g,1).question.type,'waiting')
 g=answer(g,id)
 assert.equal(g.players[0].stats.Dinheiro,8-price)
 assert.equal(view(g,0).focusLimit,2)
 assert.throws(()=>play(g,'opportunity',cmd))
})
test('Nathaniel · acertos pares, luvas, cura de 4 e virada nas falhas',{skip:!installed},()=>{
 let g=game('nathaniel-cho',1)
 assert.equal(view(g,0).focusLimit,2)
 const c=g.table.find(c=>c.zone==='Mapa')
 c.spot=g.players[0].spot;c.hpModifier=8
 g.players[0].stats.Vida=5
 g=play(g,'guided',{name:'Atacar',id:c.id})
 assert.deepEqual(g.roll.faces,[2,4,6])
 assert.equal(g.roll.hits,g.roll.dice.filter(n=>n%2===0).length)
 g.roll.dice=[2,4,6,5];g.roll.hits=3
 g=play(g,'resolve')
 assert.equal(g.table.find(x=>x.id===c.id).damage,3)
 g=answer(g,'life')
 assert.equal(g.players[0].stats.Vida,6)
 g=play(g,'roll',{skill:'Força',mod:0});g.roll.hits=0
 g=play(g,'endRoll')
 assert.equal(g.players[0].mood,'Fatigado')
 assert.ok(g.players[0].assets.includes('Derrotado'))
 g=play(g,'roll',{skill:'Força',mod:0})
 assert.deepEqual(g.roll.faces,[2,6])
 g.roll.hits=1;g=play(g,'endRoll')
 assert.ok(g.players[0].assets.includes('Campeão'))
})
test('Pimenta e Elixir validam o alvo e vão ao fundo. Suborno não cobra uma ação',{skip:!installed},()=>{
 let g=equip(equip(game(),51600,'itens'),51700,'itens')
 const c=g.table.find(x=>x.zone==='Mapa')
 c.spot=g.players[0].spot;c.engaged=0
 g=ability(g,'51600')
 assert.equal(g.piles.itens.at(-1),'tts-51600')
 assert.equal(g.players[0].used.length,0)
 g.players[1].stats.Vida=1
 g=ability(g,'51700','1')
 assert.equal(g.players[1].stats.Vida,catalog.people[g.players[1].hero].health)
 assert.equal(g.piles.itens.at(-1),'tts-51700')
 assert.equal(g.players[0].used.length,1)
 const human=g.table.find(x=>x.zone==='Mapa'&&view(g,0).table.find(y=>y.id===x.id)?.monster?.human)
 assert.ok(human)
 human.spot=g.players[0].spot;human.engaged=0;human.exhausted=false
 g=ability(g,'992800')
 assert.equal(g.players[0].stats.Dinheiro,2)
 assert.equal(g.players[0].used.length,1)
 assert.ok(!view(g,0).opportunities.some(o=>o.key.startsWith('992800')))
})

function hidden(tts){
 const g=game('agnes-baker')
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 const deck=tts<30000?'procurados':tts>60000?'maculados':'pactos'
 g.piles[deck].unshift(...g.piles[deck].splice(g.piles[deck].indexOf('tts-'+tts),1))
 g.phase=3;g.bag=[5]
 return play(g,'draw',{deck,hand:true})
}
test('Procurado · seis consequências e sigilo antes do teste de Influência',{skip:!installed},()=>{
 for(let t=27500;t<=28000;t+=100){
  let g=hidden(t),id=g.table.at(-1).id
  assert.equal(g.table.at(-1).side,'back')
  assert.ok(!view(g,1).table.some(c=>c.id===id))
  g=play(g,'myth')
  assert.equal(g.roll.skill,'Influência')
  const pass=structuredClone(g);pass.roll.hits=2
  assert.equal(play(pass,'resolve').piles.procurados.length,6)
  g.roll.hits=0;g=play(g,'resolve')
  if(t===27500)assert.equal(g.players[0].stats.Vida,4)
  if(t===27600)assert.equal(g.players[0].stats.Atraso,1)
  if(t===27800){
   g=answer(g,'Força')
   assert.equal(g.table.find(c=>c.id===id).penalty,'Força')
  }
  if(t===27900)assert.equal(g.players[0].stats.Dinheiro,0)
  if(t===28000)assert.equal(view(g,1).table.find(c=>c.id===id).monster.hp,3)
 }
})
test('Maculado · ficha em branco, acerto, seis consequências e retorno à pilha',{skip:!installed},()=>{
 for(let t=62100;t<=62105;t++){
  let g=hidden(t)
  const n=g.tokens.length
  g.bag.push(6)
  g=play(g,'myth')
  assert.ok(g.tokens.length>n)
  g=play(g,'myth')
  assert.equal(g.roll.skill,'Determinação')
  g.roll.hits=0;g=play(g,'resolve')
  if(t===62100){g=answer(g,'1');assert.equal(g.players[1].stats.Vida,catalog.people[g.players[1].hero].health-2)}
  if(t===62101)assert.equal(g.players[0].condition,'Amaldiçoado')
  if(t===62102)assert.equal(g.players[0].stats.Vida,4)
  if(t===62103)assert.equal(g.piles.pactos.length,7)
  if(t===62104)assert.ok(g.table.some(c=>c.zone==='Mapa'))
  assert.equal(g.piles.maculados.length,6)
 }
})
test('Dívidas adicionais · Espectro é exclusivo e Praga afeta os dois jogadores',{skip:!installed},()=>{
 for(const t of [51800,51900]){
  let g=play(hidden(t),'myth')
  g=answer(g,'roll');g.steps[0].dice=[1]
  g=answer(g,'keep');g=answer(g,'resolve')
  if(t===51900){
   assert.equal(g.players[0].stats.Vida,5)
   assert.equal(g.players[1].stats.Vida,catalog.people[g.players[1].hero].health-2)
  }else{
   const c=view(g,0).table.find(x=>x.zone==='Mapa')
   assert.equal(c.monster.hp,4);assert.equal(c.monster.locked,true);assert.equal(c.engaged,0)
   assert.equal(view(g,0).blocked,false)
   assert.ok(view(g,0).restrictions.Evadir.length)
  }
 }
})

test('Rumores · estoque, empate, vida máxima e cancelamento no acerto',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 const show=(x,n)=>{x.piles.manchetes.unshift('tts-'+n);return play(x,'draw',{deck:'manchetes'})}
 const stock=x=>x.table.filter(c=>c.zone==='Vitrine')
 g=show(g,42100)
 if(g.question)g=answer(g,g.question.options[0][0])
 assert.equal(stock(g).length,4)
 g=show(g,59900)
 assert.equal(stock(g).length,5)
 assert.equal(g.players[0].stats.Vida,5)
 g.phase=3;g.bag=[5]
 const paid=answer(play(g,'myth'),'pay')
 assert.equal(paid.rumor,null)
 assert.equal(paid.players[0].stats.Vida,3)
 g=show(g,42000)
 assert.equal(g.players[0].stats.Vida,6)
 g=answer(play(g,'myth'),'pay')
 assert.equal(g.players[0].stats.Sanidade,5)
 assert.ok(g.rumor)
})
test('Fatigado e Amuleto da Sorte somam custos de remoção antes da rerrolagem',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),88600,'itens')
 g.players[0].mood='Fatigado'
 g=play(g,'roll',{skill:'Conhecimento',mod:0})
 const id=view(g,0).resources.find(r=>r.tts===88600).id
 assert.throws(()=>play(g,'activate',{id,indices:[0],drops:[0,1]}),/remover/)
 g=play(g,'activate',{id,indices:[0,1],drops:[2,3]})
 assert.equal(g.roll.dice.length,2)
 assert.ok(view(g,0).resources.find(r=>r.id===id).spent)
 g=play(g,'endRoll')
 g=play(g,'guided',{name:'Concentrar',key:'Força'})
 assert.equal(g.players[0].mood,null)
})
