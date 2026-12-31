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
 assert.equal(publicArt.size,43)
 for(const file of publicArt.values())assert.ok(existsSync(file),file)
 assert.equal(Object.keys(catalog.scenarios).length,13)
 for(const sc of Object.values(catalog.scenarios)){
  assert.deepEqual(sc.faces.map(f=>f.side),['front','back'],sc.id)
  for(const f of sc.faces){
   assert.ok(publicArt.has('/art/'+f.image),sc.id+' '+f.image)
   assert.ok(existsSync(publicArt.get('/art/'+f.image)),sc.id+' '+f.image)
  }
 }
 for(const sid of Object.keys(catalog.scenarios)){
  const gl=lobby('SC',sid)
  join(gl,'Um')
  const gs=apply(gl,0,{a:'start',expanded:true})
  const sh=gs.table.find(c=>c.zone==='Cenário')
  assert.ok(sh,sid+' ficha em jogo')
  assert.ok(existsSync(cardFile(image(gs,0,sh))),sid+' imagem in-game')
 }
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
test('Nathaniel · acertos pares, luvas, $1 no 4 e virada nas falhas',{skip:!installed},()=>{
 let g=game('nathaniel-cho',1)
 assert.equal(view(g,0).focusLimit,2)
 const c=g.table.find(c=>c.zone==='Mapa')
 c.spot=g.players[0].spot;c.hpModifier=8
 const cashBefore=g.players[0].stats.Dinheiro
 g=play(g,'guided',{name:'Atacar',id:c.id})
 assert.deepEqual(g.roll.faces,[2,4,6])
 assert.equal(g.roll.hits,g.roll.dice.filter(n=>n%2===0).length)
 g.roll.dice=[2,4,6,5];g.roll.hits=3
 g=play(g,'resolve')
 assert.equal(g.table.find(x=>x.id===c.id).damage,3)
 assert.ok(!g.question)
 assert.equal(g.players[0].stats.Dinheiro,cashBefore+1)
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

import {monsterSpec} from '../server/monsters.js'
test('92 perfis · atributos do acervo preservados de um a seis jogadores',{skip:!installed},()=>{
 for(const m of Object.values(world.monstros))for(let count=1;count<=6;count++){
  const info=monsterSpec(m.tts,count)
  assert.equal(info.form,m.forma_face)
  if(info.form==='monstro')assert.equal(info.hp,m.vida_base+count*m.elite,m.nome)
  assert.equal(info.human,m.atributos_lista.includes('Humano'))
  assert.ok(info.spawn)
 }
})
const cast=(g,id,options={})=>play(g,'activate',{id:view(g,0).resources.find(r=>r.tts===id).id,...options})
const resolve=(g,hits)=>{g.roll.hits=hits;return play(g,'resolve')}
test('Clarividência · espiar é privado, eventos não descartáveis e nenhum vazamento depois',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),37100,'feiticos')
 g=resolve(cast(g,37100),2)
 const area=g.question.options[0][0]
 g=answer(g,area)
 const peek=g.question.peek[0]
 assert.ok(image(g,0,peek))
 assert.throws(()=>image(g,1,peek))
 g=answer(g,g.question.options[0][0])
 assert.equal(g.question.peek.length,2)
 g=answer(g,'done')
 assert.throws(()=>image(g,0,peek))
 assert.equal(g.players[0].used.length,0)
})
test('Coragem retoma a perda e Atrair retoma a ativação de monstros',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),45600,'feiticos')
 g=play(g,'injury',{horror:2,damage:0,player:1})
 assert.equal(g.question.type,'courage')
 g=play(g,'answer',{nonce:g.question.nonce,accept:true})
 assert.equal(g.test.ability.op,'courage')
 g=resolve(g,2)
 assert.equal(g.players[1].stats.Sanidade,catalog.people[g.players[1].hero].sanity)
 assert.equal(g.players[0].stats.Sanidade,5)
 g=equip(game('agnes-baker'),45500,'feiticos')
 g.phase=1;g.table.splice(g.table.findIndex(x=>x.zone==='Mapa'),1)
 g=play(g,'monsters')
 assert.equal(g.question.type,'lure')
 g=play(g,'answer',{nonce:g.question.nonce,accept:true})
 assert.equal(g.test.ability.op,'lure')
 g=resolve(g,1)
 assert.equal(g.suspended,null)
})
test('Projeção concede uma ação sem mover, liturgia cura e Fera Interior usa cinco dados',{skip:!installed},()=>{
 for(const t of [60000,91000,88700]){
  let g=equip(game('agnes-baker'),t,t===91000?'especiais':'feiticos')
  const enemy=g.table.find(c=>c.zone==='Mapa'),place=enemy.spot,origin=g.players[0].spot
  if(t===88700)enemy.spot=origin
  if(t===91000){g.players[1].spot=place;g.players[1].stats.Vida=2}
  g=resolve(cast(g,t,{place,target:enemy.id}),2)
  if(t===60000){
   assert.equal(g.astral.spot,place)
   assert.throws(()=>play(g,'guided',{name:'Mover',spot:origin}))
   g=play(g,'action',{name:'Coletar recursos'})
   assert.equal(g.players[0].spot,origin);assert.equal(g.astral,null)
   assert.equal(g.players[0].stats.Dinheiro,4)
  }
  if(t===91000){g=answer(g,'1');assert.equal(g.players[1].stats.Vida,4)}
  if(t===88700){assert.equal(g.test.name,'Atacar');assert.equal(g.roll.dice.length,5)}
 }
})
test('Intuição acompanha o monstro e a recompensa vai a quem o derrotar',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),60100,'feiticos')
 const enemy=g.table.find(c=>c.zone==='Mapa')
 g=resolve(cast(g,60100,{target:enemy.id}),1)
 assert.equal(g.table.find(c=>c.zone==='Associado').attached,enemy.id)
 g.players[1].spot=enemy.spot;g.turn=1;g.players[1].stats.Pistas=1
 g=play(g,'guided',{name:'Atacar',id:enemy.id},1)
 g.roll.hits=10;g=play(g,'resolve',{},1)
 assert.ok(view(g,1).resources.some(r=>r.tts===60100))
 assert.equal(g.track.Pistas,1)
})

test('Exposição · somente o item escolhido pode ser usado uma vez por outro jogador',{skip:!installed},()=>{
 let g=equip(game('bob-jenkins',1),51600,'itens')
 const c=g.table.find(c=>c.zone==='Mapa')
 c.spot=g.players[1].spot
 const r=view(g,0).resources.find(r=>r.tts===51600)
 g=ability(g,'992900',r.id)
 assert.throws(()=>image(g,1,r))
 assert.equal(view(g,1).resources.filter(r=>r.lender===0).length,1)
 g.turn=1
 g=ability(g,'51600',c.id,1)
 assert.ok(g.table.find(x=>x.id===c.id).exhausted)
 assert.equal(g.piles.itens.at(-1),'tts-51600')
 assert.ok(!view(g,0).opportunities.some(o=>o.key.startsWith('992900')))
 assert.ok(!view(g,1).resources.some(r=>r.tts===51600))
})
test('Cruzado · custo, ataque fora do turno e retomada sem gastar ação',{skip:!installed},()=>{
 let g=game('nathaniel-cho')
 const c=g.table.find(c=>c.zone==='Mapa')
 c.spot=g.players[0].spot;c.engaged=0;g.phase=1
 g.steps=[{type:'harm',i:0,id:c.id,attack:true,damage:1,horror:0,source:'Monstro'}]
 g=play(g,'save')
 assert.match(g.question.title,/Cruzado/)
 g=answer(g,'hit')
 assert.equal(g.test.name,'Atacar')
 assert.equal(g.players[0].stats.Vida,5)
 assert.equal(g.players[0].stats.Sanidade,4)
 assert.equal(g.players[0].used.length,0)
})
test('Byakhee e Serviçal usam recompensas impressas, sem ação de movimento',{skip:!installed},()=>{
 const {cards}=JSON.parse(readFileSync('private/game.json'))
 for(const tts of [952400,954100]){
  let g=game('agnes-baker')
  const c=g.table.find(c=>c.zone==='Mapa')
  c.key=Object.keys(cards).find(k=>cards[k].tts===tts)
  c.spot=g.players[0].spot;c.engaged=0
  const name=tts===952400?'Atacar':'Evadir'
  g=play(g,'guided',{name,id:c.id})
  g=resolve(g,tts===952400?7:0)
  if(tts===952400){
   g=answer(g,'flight')
   assert.ok(g.question.destinations.length>1)
   g=answer(g,g.question.destinations[1])
  }else{
   if(g.question)g=answer(g,g.question.destinations[0])
   assert.equal(g.players[0].spot,g.table.find(d=>d.id===c.id).spot)
  }
  assert.deepEqual(g.players[0].used,[name])
 }
})
import {readFileSync} from 'node:fs'
test('Tortas e espelho · cura encadeada respeita o dono e o limite da rodada',{skip:!installed},()=>{
 let g=game('agnes-baker')
 for(const id of [42300,43500,44000])g=equip(g,id,'especiais')
 const p=g.players[0]
 p.stats.Vida-=2;p.stats.Sanidade-=3
 g=play(g,'action',{name:'Coletar recursos'})
 assert.match(g.question.title,/Cereja/)
 assert.ok(!JSON.stringify(view(g,1)).includes('Torta de Cereja'))
 g=answer(g,'0')
 assert.equal(g.players[0].stats.Vida,p.stats.Vida+1)
 assert.match(g.question.title,/Maçã/)
 g=answer(g,'0')
 assert.match(g.question.title,/Espelho/)
 g=answer(g,'0')
 assert.equal(g.players[0].stats.Sanidade,p.stats.Sanidade+2)
 assert.ok(!g.question)
})
test('Amuleto · Perdição de outro jogador pode ser recusada ou ignorada uma vez',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets.push('Amuleto de Proteção')
 g.phase=3;g.turn=1;g.bag=[0,0]
 const n=g.discards.eventos.length
 const q=play(g,'myth',{},1)
 assert.equal(q.question.seat,0)
 assert.equal(answer(q,'skip').discards.eventos.length,n+1)
 g=answer(q,'yes')
 assert.equal(g.discards.eventos.length,n)
 assert.equal(g.players[1].myth,1)
 while(g.question)g=answer(g,g.question.options[0][0])
 g=play(g,'myth',{},1)
 assert.equal(g.discards.eventos.length,n+1)
})
test('Água Benta altera o modificador de ataque e exaure depois do dano',{skip:!installed},()=>{
 let g=game('agnes-baker')
 const c=g.table.find(x=>x.zone==='Mapa')
 const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
 const j=g.piles.monstros.findIndex(k=>cards[k].tts===952500)
 assert.ok(j>=0)
 ;[c.key,g.piles.monstros[j]]=[g.piles.monstros[j],c.key]
 c.spot=g.players[0].spot
 g.players[0].assets=['Água Benta']
 g=play(g,'guided',{name:'Atacar',id:c.id})
 assert.equal(g.roll.dice.length,catalog.people['agnes-baker'].skills.Força+1)
 g=resolve(g,1)
 assert.equal(g.table.find(x=>x.id===c.id).exhausted,true)
})
import {coverage,brain,monsterOps} from '../server/brain-web.js'
test('Cérebro v11 · contagem real das pilhas e recompensas sem duplicação',{skip:!brain},()=>{
 const r=coverage()
 assert.deepEqual([r.monstros,r.condicoes,r.manchetes,r.habilidades,r.encontros_cartas,r.janelas_conectadas],[92,22,47,377,696,64])
 for(const m of Object.values(world.monstros)){
  const ops=monsterOps(m.tts,'apos_derrotar',0)
  assert.equal(ops.filter(op=>op.op==='alterar_espolio'&&op.fonte==='regra_403_7').length,Number(m.espolio),m.nome)
 }
})
test('Livro das Sombras · evita o custo, reserva mão e cobra em dobro na falha',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),89500,'especiais')
 g.players[0].assets=['Luz Ofuscante']
 const c=g.table.find(x=>x.zone==='Mapa')
 c.spot=g.players[0].spot;c.engaged=0
 const start=g.players[0].stats.Sanidade
 const options={book:true,target:c.id,action:'Evadir'}
 assert.throws(()=>cast(g,711800,{...options,blood:true}),/Livro/)
 g=cast(g,711800,options)
 assert.equal(g.liveRoll.hands,1)
 assert.equal(g.players[0].stats.Sanidade,start)
 assert.equal(g.test.ability.op,'flash')
 const success=resolve(g,1)
 assert.equal(success.players[0].stats.Sanidade,start)
 assert.ok(!success.test)
 assert.equal(success.players[0].used.length,1)
 g=resolve(g,0)
 assert.equal(g.players[0].stats.Sanidade,start-2)
 assert.equal(g.test.name,'Evadir')
 assert.equal(g.players[0].used.length,1)
 assert.ok(view(g,0).resources.find(r=>r.tts===89500).spent)
})
test('Arma Enfeitiçada · associação à arma de um parceiro e rerrolagem privada',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Arma Enfeitiçada']
 g.players[1].assets=['Arpão']
 g=resolve(cast(g,708300),1)
 assert.match(g.question.title,/Arma Enfeitiçada/)
 g=answer(g,'0')
 g.turn=1
 const c=g.table.find(x=>x.zone==='Mapa')
 c.spot=g.players[1].spot
 g=play(g,'guided',{name:'Atacar',id:c.id},1)
 const spell=view(g,1).resources.find(r=>r.id.startsWith('enchantment:'))
 assert.ok(spell?.available)
 g=play(g,'activate',{id:spell.id,indices:[0]},1)
 assert.ok(!view(g,1).resources.find(r=>r.id===spell.id).available)
 assert.throws(()=>play(g,'activate',{id:spell.id,indices:[0]},1))
})
test('Olho Bom e Bem Conceituado · reposição única antes da compra e preço mínimo',{skip:!installed},()=>{
 let g=equip(equip(game('agnes-baker'),62302,'especiais'),44300,'especiais')
 const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
 const j=g.piles.itens.findIndex(k=>cards[k]?.tts&&/^itens-(0|1|3|4|7|9)-/.test(k))
 if(j>=0)g.piles.itens.unshift(...g.piles.itens.splice(j,1))
 g.players[0].stats.Dinheiro=10
 g=encounter(g,'zona_norte','tts-32700','Botica de Curiosidades')
 const first=view(g,0).story
 assert.match(first.title,/Olho Bom/)
 const discard=first.options[0][0]
 g=pick(g,discard)
 assert.ok(!g.table.some(c=>c.id===discard&&c.zone==='Vitrine'))
 assert.match(view(g,0).story.title,/Bem Conceituado/)
 g=resolve(pick(pick(g,'yes'),'test'),6)
 const sale=view(g,0).story
 assert.equal(sale.op,'shop')
 assert.equal(sale.reputation,6)
 assert.ok(sale.items.length)
 g=play(g,'storyChoice',{expected:g.revision,ids:[sale.items[0].id]})
 assert.equal(g.players[0].stats.Dinheiro,9)
 assert.ok(!g.story)
})
test('204 trechos extras de Azathoth · resolver até o recibo com e sem sucessos',{skip:!installed},()=>{
 const start=game('agnes-baker')
 const p=start.players[0]
 p.assets=[];p.stats.Dinheiro=10;p.stats.Pistas=1;p.stats.Espólios=2
 let count=0
 for(const d of [...Object.keys(catalog.locs),'ruas'])for(const k of start.piles[d].filter(k=>k.startsWith('tts-'))){
  for(const {rotulo} of scripts[k.slice(4)].secoes)for(const hits of [0,2]){
   const spot=d==='ruas'?'Rua '+(rotulo==='Ponte'?'com ':'')+rotulo+' 1':rotulo
   let g=encounter(start,d,k,spot)
   try{
    for(let n=0;n<35&&(g.story||g.test||g.question);n++){
     if(g.question){
      const q=g.question
      if(q.type==='pick')g=answer(g,q.options[0][0])
      else if(q.type==='harm')g=play(g,'answer',{nonce:q.nonce,rows:[]},q.seat)
      else throw Error('Escolha sem resposta · '+q.type)
     }else if(g.test)g=resolve(g,hits)
     else{
      const s=view(g,0).story
      if(s.op==='shop')g=play(g,'storyChoice',{expected:g.revision,ids:hits?s.items.slice(0,1).map(c=>c.id):[]})
      else{
       const options=s.options
       const action=s.op==='remoteTrade'?'skip':(!hits&&options.some(([x])=>x==='test'))?'test':!hits&&options.some(([x])=>x==='skip')?'skip':options[0][0]
       g=pick(g,action)
      }
     }
    }
    assert.ok(!g.question&&!g.test&&!g.story)
    assert.ok(g.receipts?.[0]&&!g.receipts[0].manual)
   }catch(err){throw Error([k,spot,hits,g.question?.type,g.story?.steps[0]?.op,err.message].join(' · '),{cause:err})}
   count++
  }
 }
 assert.equal(count,408)
})
test('Preparação · cada opção das 36 fichas alcança os bens iniciais do acervo',{skip:!installed},()=>{
 const investigators=new Set(),seen=new Set()
 for(const [hero,h] of Object.entries(catalog.people))for(let choice=0;choice<h.choices.length;choice++){
  let g=lobby('ZZ')
  join(g,'Um')
  g=play(play(g,'hero',{hero,choice}),'start',{expanded:true})
  const rs=view(g,0).resources
  investigators.add(h.tts)
  for(const n of [...h.fixed,...h.choices[choice]])assert.ok(rs.some(r=>r.name===n),hero+' · '+n)
  for(const r of rs)if(r.id.startsWith('base:'))seen.add(r.tts)
  if(g.piles.monstros.includes('observador'))seen.add(catalog.assets['O Observador'].tts)
 }
 assert.equal(investigators.size,36)
 assert.deepEqual([...seen].sort(),[...new Set(Object.values(catalog.assets).map(r=>r.tts))].sort())
})
test('Signum Crucis · substitui o encontro, aplica cada sucesso e mantém o baralho',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Signum Crucis'];g.phase=2
 g.players[1].stats.Vida-=2
 const life=g.players[1].stats.Vida
 g=resolve(ability(g,'706400'),2)
 g=answer(answer(g,'0'),'0')
 assert.equal(g.players[1].stats.Vida,life+2)
 assert.ok(g.players[0].encounter)
 assert.ok(!view(g,0).opportunities.some(o=>o.key.startsWith('706400')))
})
test('Dedos Leves · ficar Procurado antes do teste e devolver a condição só em sucesso',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Dedos Leves']
 g=ability(play(g,'action',{name:'Coletar recursos'}),'709800')
 assert.equal(g.piles.procurados.length,5)
 const id=g.test.target
 assert.equal(resolve(g,0).piles.procurados.length,5)
 g=resolve(g,8)
 assert.equal(g.piles.procurados.length,6)
 assert.equal(g.table.find(c=>c.id===id).owner,0)
 assert.equal(g.table.filter(c=>c.zone==='Vitrine').length,5)
})
test('Persiga o Furo · paga uma concentração sem consumir o encontro da fase',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Persiga o Furo'];g.players[0].focus=['Força']
 g=ability(g,'712600')
 assert.equal(g.players[0].focus.length,0)
 assert.equal(g.players[0].used.length,1)
 assert.ok(g.story||g.receipts?.[0])
 assert.ok(!g.players[0].encounter)
})
test('Bloco de Notas · recupera foco gasto pelo parceiro e transfere em uma ação',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Bloco de Notas'];g.players[1].focus=['Força']
 g=answer(play(g,'focus',{key:'Força',player:1}),'yes')
 g=ability(g,'712300','1')
 g=answer(g,'Força')
 assert.deepEqual(g.players[1].focus,['Força'])
 assert.equal(g.players[0].used.length,1)
 assert.ok(!g.question)
})
test('Caminhão · troca antes do movimento, carona pessoal e custo de uma só ação',{skip:!installed},()=>{
 let g=game('agnes-baker')
 g.players[0].assets=['Caminhão de Entrega']
 g.players[0].stats.Dinheiro=2
 g=ability(g,'707700','before')
 assert.equal(g.bonusAction.name,'Trocar')
 const cash=g.players[1].stats.Dinheiro
 g=play(g,'trade',{key:'Dinheiro',player:1,amount:1})
 assert.equal(g.players[1].stats.Dinheiro,cash+1)
 assert.match(g.question.title,/Caminhão/)
 const dest=g.question.destinations[1]
 g=answer(g,dest)
 assert.equal(g.question.seat,1)
 g=answer(g,'yes')
 assert.ok(g.players.every(p=>p.spot===dest))
 assert.equal(view(g,0).actionLimit-g.players[0].used.length,1)
})
test('Talentos regionais · os requisitos geográficos do cérebro não acionam na Estação',{skip:!brain},()=>{
 let g=game('agnes-baker')
 for(const id of [43600,62307,90400,62301])g=equip(g,id,'especiais')
 g.players[0].focus=['Conhecimento']
 const start=g.players[0].stats.Dinheiro
 g=play(g,'action',{name:'Coletar recursos'})
 assert.equal(g.players[0].stats.Dinheiro,start+1)
 assert.ok(!g.question)
})
test('Amigo de um Amigo · uma troca sem cobrar dinheiro após o encontro de rua',{skip:!installed},()=>{
 let g=equip(game('agnes-baker'),62304,'especiais')
 const slot=view(g,0).table.filter(c=>c.zone==='Vitrine').sort((a,b)=>b.price-a.price)[0]
 g=play(g,'card',{id:slot.id,op:'hand'})
 g=pick(encounter(g,'ruas','tts-36300','Rua com Ponte 1'),'skip')
 assert.match(g.question.title,/Amigo de um Amigo/)
 const cash=g.players[0].stats.Dinheiro
 g=answer(g,g.question.options[0][0])
 assert.ok(!g.table.some(c=>c.id===slot.id))
 assert.equal(g.table.filter(c=>c.zone==='Vitrine').length,5)
 assert.equal(g.players[0].stats.Dinheiro,cash)
})
import {skills,printedStats} from '../server/library.js'
test('270 recursos · valor, mãos, vida e sanidade correspondem ao acervo privado',{skip:!installed},()=>{
 const g=game('agnes-baker')
 g.players[0].assets=Object.keys(catalog.assets).filter(x=>x!=='Derrotado')
 for(const deck of ['itens','especiais','aliados','feiticos'])for(const key of g.piles[deck])g.table.push({key,id:key,owner:0,zone:'Mão',side:'front'})
 for(const c of g.table.filter(c=>c.zone==='Vitrine')){c.zone='Mão';c.owner=0}
 const rs=view(g,0).resources
 const ids=Object.values(skills.cartas).filter(x=>x.tipo_carta!=='investigador').map(x=>x.tts)
 assert.equal(ids.length,270)
 assert.deepEqual(new Set(rs.map(r=>r.tts)),new Set(ids))
 for(const r of rs){
  const printed=printedStats(r.tts)
  if(printed.cost)assert.equal(r.cost,printed.cost,r.name+' · horror')
  for(const k of ['price','hands','hp','san','common','curiosity'])assert.equal(r[k],printed[k],r.name+' · '+k)
 }
})
const reserve=Object.values(world.monstros).filter(m=>!Object.values(JSON.parse(readFileSync('private/game.json')).cards).some(c=>c.tts===m.tts))
function specimen(m,local=true){
 let g=game('agnes-baker')
 g.players[0].assets=[];g.players[0].focus=['Conhecimento','Força']
 g.players[1].spot='Gazeta de Arkham'
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 g.bag=[6,6,6,6]
 g.table.push({key:'reserve-'+m.tts,id:'enemy',spot:local?g.players[0].spot:'Caverna Negra',zone:'Mapa',side:'back',owner:null,damage:0,angle:0})
 return g
}
function settle(g,hits=1){
 for(let n=0;n<35;n++){
  const q=g.question
  if(q){
   if(q.type==='pick')g=answer(g,q.options[0][0])
   else if(q.type==='harm')g=play(g,'answer',{nonce:q.nonce,rows:[]},q.seat)
   else throw Error(q.type)
  }else if(g.test){
   g.roll.hits=hits;g=play(g,'resolve',{},g.test.i)
  }else return g
 }
 throw Error('Fila em ciclo')
}
test('Reserva · sigilo da face, autoridade do anfitrião e pilha de Azathoth preservada',{skip:!installed},()=>{
 let g=game('agnes-baker')
 const initial=[...g.piles.monstros]
 const args={name:'Morto Assombroso',spot:g.players[0].spot}
 assert.throws(()=>play(g,'reserve',args,1))
 for(let n=0;n<3;n++)g=play(g,'reserve',args)
 assert.throws(()=>play(g,'reserve',args))
 const hidden=view(g,0).table.filter(c=>c.monster?.concealed)
 assert.equal(hidden.length,3)
 for(const c of hidden){
  assert.equal(c.name,args.name)
  assert.equal(c.monster.hp,undefined)
  assert.throws(()=>play(g,'card',{id:c.id,op:'flip'}))
  assert.ok(existsSync(cardFile(image(g,0,c))))
  g=play(g,'card',{id:c.id,op:'discard'})
 }
 assert.deepEqual(g.piles.monstros,initial)
})
test('82 monstros de reserva · ativar, atacar, evadir, sofrer ataques e resolver a fila',{skip:!installed},()=>{
 assert.equal(reserve.length,82)
 for(const m of reserve){
  try{
   const initial=specimen(m,false)
   initial.phase=1
   const end=settle(play(initial,'monsters'))
   assert.ok(!end.steps?.length)
   const attack=play(specimen(m),'guided',{name:'Atacar',id:'enemy'})
   const killed=settle(structuredClone(attack),20)
   assert.ok(!killed.table.some(c=>c.id==='enemy'&&c.zone==='Mapa'),m.nome)
   assert.ok(!killed.piles.monstros.some(k=>k.startsWith('reserve-')))
   const failed=settle(attack,0)
   assert.ok(!failed.steps?.length)
   if(m.forma_face!=='monstro')continue
   const g=specimen(m)
   const c=g.table.at(-1);c.engaged=0;c.side='front'
   for(const hits of [0,1]){
    const evaded=settle(play(g,'guided',{name:'Evadir'}),hits)
    assert.ok(!evaded.steps?.length)
   }
   g.phase=1
   const after=settle(play(g,'monsters'))
   assert.ok(!after.steps?.length)
  }catch(err){throw Error(m.tts+' '+m.nome+' · '+err.message,{cause:err})}
 }
})

test('A transformação de Poltergeist antecede os ataques e permanece privada',{skip:!installed},()=>{
 const g=specimen(world.monstros[92300])
 g.phase=1
 const result=play(g,'monsters')
 assert.ok(view(result,0).resources.some(r=>r.tts===92300&&r.type==='Condição'))
 assert.ok(!view(result,1).table.some(c=>c.id==='enemy'))
 assert.deepEqual(result.players[0].stats,g.players[0].stats)
 assert.ok(!result.monsterReport?.includes('Espectro Dominador'))
})
test('Andarilho Aterrorizado · resolve o teste de engajamento antes dos ataques',{skip:!installed},()=>{
 const g=specimen(world.monstros[951600])
 g.phase=1
 const pending=play(g,'monsters')
 assert.equal(pending.test.monsterEvent,'teste_engajar')
 assert.deepEqual(pending.players[0].stats,g.players[0].stats)
 const result=resolve(JSON.parse(JSON.stringify(pending)),1)
 assert.ok(!result.table.some(c=>c.id==='enemy'))
 assert.equal(result.players[0].stats.Vida,g.players[0].stats.Vida)
 assert.ok(!result.steps.length&&!result.question)
})
test('Encoberto mantém nome do verso em opções, dano, histórico e ao mover',{skip:!installed},()=>{
 let g=specimen(world.monstros[91500])
 g.players[0].assets=['Arpão']
 g=play(g,'card',{id:'enemy',op:'damage',delta:1})
 g=play(g,'move',{id:'enemy',spot:catalog.adjacent[g.players[0].spot][0]})
 for(const seat of [0,1]){
  const visible=view(g,seat)
  assert.equal(visible.table.find(c=>c.id==='enemy').name,'Morto Assombroso')
  assert.ok(!JSON.stringify(visible).includes(world.monstros[91500].nome))
 }
})
test('Evadir um Enorme ou Implacável libera o investigador até a próxima ação',{skip:!installed},()=>{
 for(const tts of [23600,950900]){
  let g=specimen(world.monstros[tts])
  if(tts===950900)g.table.at(-1).engaged=0
  assert.ok(view(g,0).blocked)
  g=resolve(play(g,'guided',{name:'Evadir'}),1)
  assert.ok(!view(g,0).blocked)
  assert.ok(!g.table.find(c=>c.id==='enemy').exhausted)
  g=play(g,'action',{name:'Coletar recursos'})
  assert.ok(view(g,0).blocked)
 }
})
