import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lobby,join,apply,view,catalog} from '../server/engine.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const start=(hero='agnes-baker')=>{
 let g=lobby('local');join(g,'A')
 g=apply(g,0,{a:'hero',hero,choice:0})
 join(g,'B')
 g=apply(g,0,{a:'start'})
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 return g
}
function monster(g,tts,engaged=0){
 g.table.push({id:'m'+tts,key:decks.monstros.find(k=>cards[k].tts===tts),zone:'Mapa',spot:g.players[0].spot,engaged})
}
const drag=spot=>({a:'guided',name:'Mover',spot})
const approve=(g,m)=>apply(g,0,{...m,expected:g.revision,confirmRule:true})
test('Movimento pago, alcance especial, cobrança única e revisão vencida',()=>{
 for(const [hero,n] of [['agnes-baker',2],['daniela-reyes',3],['tommy-muldoon',3]]){
  const g=start(hero),p=g.players[0]
  if(hero==='tommy-muldoon'&&!p.assets.includes('Motocicleta'))p.assets.push('Motocicleta')
  p.stats.Dinheiro=5
  const choice=view(g,0).moves.find(m=>m.path.length===n+2)
  assert.ok(choice);assert.equal(choice.cost,2)
  const cmd=drag(choice.spot)
  assert.throws(()=>apply(g,0,cmd),e=>e.review.cost===2&&!e.review.issues.length)
  assert.equal(p.stats.Dinheiro,5)
  const done=approve(g,cmd)
  assert.equal(done.players[0].stats.Dinheiro,3)
  assert.deepEqual(done.players[0].used,['Mover'])
  assert.throws(()=>apply(done,0,{...cmd,expected:g.revision,confirmRule:true}))
 }
})
test('Barreira, limite, falta de dinheiro e repetição exigem decisão, permissões permanecem',()=>{
 const g=start(),spot=catalog.adjacent[g.players[0].spot][0]
 g.epicenter=spot;g.table.push({zone:'Códice',side:'front',id:'7',key:decks.arquivo.find(k=>cards[k].name==='7')})
 assert.throws(()=>apply(g,0,drag(spot)),/barreira/)
 assert.equal(approve(g,drag(spot)).players[0].spot,spot)
 g.players[0].used=['Mover','Concentrar'];g.players[0].stats.Dinheiro=0
 assert.throws(()=>apply(g,0,drag('La Bella Luna')),e=>e.review.issues.length>=3)
 assert.throws(()=>apply(g,1,{a:'move',id:'player',player:0,spot,expected:g.revision,confirmRule:true}),/permissão/)
 const act={a:'action',name:'Coletar recursos'}
 assert.throws(()=>apply(g,0,act),/todas as ações/)
 assert.match(approve(g,act).log.at(-1).text,/Regra da mesa/)
})
test('O Observador permite ações, o Ritualista só engaja no ataque e Melodia divide sucessos',()=>{
 let g=start()
 monster(g,953600)
 assert.ok(!view(g,0).blocked)
 assert.equal(apply(g,0,drag('Gazeta de Arkham')).table.at(-1).spot,'Gazeta de Arkham')
 g=start();monster(g,954500,null);g.table.at(-1).spot='Gazeta de Arkham'
 g=apply(g,0,drag('Gazeta de Arkham'))
 assert.equal(g.table.at(-1).engaged,null)
 assert.equal(apply(g,0,{a:'guided',name:'Atacar',id:'m954500'}).table.at(-1).engaged,0)
 g=start('patrice-hathaway');monster(g,952400)
 const r=view(g,0).restrictions
 assert.ok(r.Mover.length&&r.Analisar.length&&r['Coletar recursos'].length)
 assert.ok(!r.Defender.length&&!r.Concentrar.length&&!r.Atacar.length)
 g.tokens=[{id:'d',type:'Perdição',spot:g.players[0].spot}]
 g=apply(g,0,{a:'guided',name:'Defender'})
 g.roll.hits=2
 assert.throws(()=>apply(g,0,{a:'resolve',count:2,exhaust:['m952400']}))
 g=apply(g,0,{a:'resolve',count:1,exhaust:['m952400']})
 assert.equal(g.tokens.length,0);assert.equal(g.table.at(-1).exhausted,true)
})
