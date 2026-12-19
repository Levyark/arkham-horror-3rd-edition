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
