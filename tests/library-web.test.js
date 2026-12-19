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
