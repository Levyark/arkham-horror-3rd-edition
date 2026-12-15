import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lobby,join,apply,view,image,catalog} from '../server/engine.js'
import {store} from '../server/store.js'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const game=(n=1)=>{let g=lobby('sala');for(let j=0;j<n;j++)join(g,'p'+j);return apply(g,0,{a:'start'})}
test('Preparação, eventos, anomalias e códice',()=>{
 for(let i=0;i<50;i++){
  let g=game(6);const v=view(g,0);assert.equal(v.counts.eventos,20);assert.equal(v.counts.manchetes,13);assert.equal(v.counts.monstros,12);assert.equal(v.remaining,14);assert.deepEqual(v.table.filter(t=>t.deck==='arquivo').map(c=>c.name),['2','3']);assert.equal(v.tokens.filter(t=>t.type==='Pista').length,3);assert.ok(v.tokens.length>=9);assert.equal(g.players[0].assets.length,2)
  for(let j=0;j<4;j++)g=apply(g,0,{a:'token',type:'Perdição',spot:'Estação Ferroviária'});assert.ok(g.track.Perdição>0)
 }
})
test('Acesso privado e transições de cartas',()=>{
 let g=apply(game(2),0,{a:'draw',deck:'itens',hand:true}),c=view(g,0).table.at(-1);assert.ok(image(g,0,c));assert.throws(()=>image(g,1,c));assert.ok(!JSON.stringify(view(g,1)).includes(c.id));assert.ok(!('piles' in view(g,0)));assert.throws(()=>apply(g,1,{a:'card',op:'public',id:c.id}));g=apply(g,0,{a:'card',op:'public',id:c.id});assert.ok(image(g,1,c));assert.throws(()=>apply(g,1,{a:'phase'}))
})
test('Limite da sala, SQLite e reabertura',()=>{
 const path=mkdtempSync(tmpdir()+'/arkham-')+'/save.sqlite';let db=store(path);const {room,token}=db.enter({a:'create',name:'A'}),code=room.game.code;for(let j=1;j<6;j++)db.enter({a:'join',name:'B',code});assert.throws(()=>db.enter({a:'join',name:'C',code}));db.save(room,apply(room.game,0,{a:'start'}));db.close();db=store(path);const restored=db.enter({a:'resume',code,token});assert.deepEqual(restored.room.game,room.game);db.close()
})
test('Sequência de fases e resultados',()=>{
 let g=game(2);for(let j=0;j<7;j++)g=apply(g,g.turn,{a:'next'});assert.equal(g.round,2);assert.equal(apply(g,0,{a:'finish',result:'Vitória'}).status,'Vitória');assert.equal(apply(g,0,{a:'finish',result:'Derrota'}).status,'Derrota')
})

test('Numeracao do arquivo e marcadores ocultos da carta 4',()=>{
 let g=game(1),v=view(g,0);assert.deepEqual(v.table.filter(c=>c.name==='2'||c.name==='3').map(c=>c.name),['2','3'])
 assert.equal(v.counts.arquivo,163)
 for(let j=0;j<3;j++)g=apply(g,0,{a:'stat',board:true,key:'Pistas',delta:1})
 g=apply(g,0,{a:'chapter',step:'markers'});v=view(g,0);assert.equal(v.tokens.filter(t=>t.chapter===4).length,5);assert.ok(v.tokens.filter(t=>t.chapter===4).every(t=>t.type==='Oculto'&&!('secret' in t)))
 const colors=g.tokens.filter(t=>t.chapter===4).map(t=>t.secret).sort();assert.deepEqual(colors,['Azul','Branco','Branco','Branco','Vermelho'])
 const blue=g.tokens.find(t=>t.secret==='Azul'),red=g.tokens.find(t=>t.secret==='Vermelho');assert.throws(()=>apply(g,0,{a:'chapter',step:'reveal',id:blue.id}),/local do marcador/)
 // Retire os cultistas iniciais para isolar a resolução do códice.
 for(const c of v.table.filter(c=>c.deck==='monstros'))g=apply(g,0,{a:'card',id:c.id,op:'top'})
 g=apply(g,0,{a:'move',id:'player',confirmRule:true,expected:g.revision,spot:blue.spot})
 g=apply(g,0,{a:'chapter',step:'reveal',id:blue.id})
 assert.equal(view(g,0).table.filter(c=>c.monster&&c.spot===blue.spot).length,2)
 for(const c of view(g,0).table.filter(c=>c.monster))g=apply(g,0,{a:'card',id:c.id,op:'top'})
 g=apply(g,0,{a:'clear'})
 g=apply(g,0,{a:'move',id:'player',confirmRule:true,expected:g.revision,spot:red.spot})
 let c=view(g,0).table.find(c=>c.name==='6');assert.ok(c)
 g=apply(g,0,{a:'card',op:'flip',id:c.id});g=apply(g,0,{a:'chapter',step:'reveal',id:red.id});assert.equal(view(g,0).table.find(c=>c.name==='7').side,'back');assert.equal(view(g,0).table.some(c=>c.name==='4'),false);assert.equal(view(g,0).tokens.some(t=>t.secret),false)
})
