import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,lobby,join,apply,preview,view} from '../server/engine.js'
import {section} from '../server/encounters.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json'))
const play=(g,a,data={},i=0)=>apply(g,i,{a,...data})
function setup(tts,spot,hero,origin){
 const nb=catalog.spots[spot][2],key=[...decks.eventos,...decks[nb]].find(k=>cards[k].tts===tts)
 let g=lobby('LOCAL')
 join(g,'Um');join(g,'Dois')
 if(hero)g=play(g,'hero',{hero,choice:origin?1:0})
 g=play(g,'start')
 g.phase=2;g.players[0].spot=origin||spot
 Object.assign(g.players[0].stats,{Dinheiro:12,Espólios:1})
 g.tokens=[{type:'Pista',spot:nb,id:'pista'}]
 for(const piles of [g.piles,g.discards])for(const d in piles)piles[d]=piles[d].filter(k=>k!==key)
 g.piles[nb].unshift(key)
 if(origin){
  assert.ok(view(g,0).walk.includes(spot))
  assert.throws(()=>play(g,'encounter',{hand:true,spot:'Cemitério'}),/adjacente/)
 }
 g=play(g,'encounter',{hand:true,spot})
 const c=g.table.at(-1)
 assert.equal(c.key,key)
 assert.equal(view(g,0).guidedEvent,c.id)
 assert.equal(view(g,1).guidedEvent,null)
 assert.throws(()=>play(g,'story',{id:c.id},1))
 return play(g,'story',{id:c.id})
}
const pick=(g,value,extra={})=>play(g,'storyChoice',{value,expected:g.revision,...extra})
const resolve=(g,hits)=>{g.roll.hits=hits;return play(g,'resolve')}
test('Cada um dos 72 trechos reais chega ao fim e preserva a carta, nas duas rotas',()=>{
 let n=0
 for(const key of decks.eventos){
  const {tts,nb}=cards[key]
  for(const spot of catalog.locs[nb]){
   assert.ok(section(tts,spot),tts+' '+spot)
   for(const accept of [true,false]){
    let g=setup(tts,spot),rounds=0
    while(g.story){
     assert.ok(++rounds<=10,'Ciclo · '+tts+' '+spot)
     const v=view(g,0).story
     assert.deepEqual(view(g,1).story,{i:0})
     if(g.test){g=resolve(g,accept?2:0);continue}
     assert.ok(v.op,tts+' '+spot)
     if(v.op==='shop')g=pick(g,'',{ids:accept&&v.items.length?[v.items[0].id]:[]})
     else if(v.op==='pay')g=pick(g,(accept?v.options[0]:v.options.at(-1))[0])
     else if(v.op==='test'){
      const cmd={a:'storyChoice',value:'test',expected:g.revision}
      const before=JSON.stringify(g),plan=preview(g,0,cmd)
      assert.equal(JSON.stringify(g),before)
      g=apply(g,0,cmd)
      assert.equal(g.roll.dice.length,plan.count)
     }else g=pick(g,v.options[0][0])
    }
    const got=g.players[0].stats.Pistas===1
    assert.equal(g.discards.eventos.includes(key),got)
    assert.equal(g.piles[nb].slice(0,3).includes(key),!got)
    assert.equal(g.tokens.some(t=>t.id==='pista'),!got)
    assert.equal(g.table.some(c=>c.key===key),false)
    assert.equal(g.players[0].used.length,0)
    assert.ok(!g.test)
    n++
   }
  }
 }
 assert.equal(n,144)
})
test('Pagamento alternativo, retomada, teste de Influência e proteção da mão',()=>{
 let g=setup(1708,'Clube do Tique-Taque')
 assert.deepEqual(view(g,0).story.options.map(([v])=>v),['pay','test'])
 assert.throws(()=>play(g,'storyChoice',{value:'pay',expected:g.revision},1))
 assert.throws(()=>play(g,'next'))
 assert.throws(()=>play(g,'storyChoice',{value:'pay',expected:g.revision-1}))
 g=pick(JSON.parse(JSON.stringify(g)),'test')
 assert.equal(g.roll.skill,'Influência')
 assert.throws(()=>pick(g,'pay'))
 g=resolve(g,1);g=pick(g,'self')
 assert.equal(g.players[0].stats.Dinheiro,12);assert.equal(g.players[0].stats.Pistas,1)
})
test('Armazém, Botica e vitrine simultânea distinguem itens com dois atributos',()=>{
 let g=setup(1915,'Botica de Curiosidades')
 const slot=g.table.find(c=>c.zone==='Vitrine')
 slot.key=decks.itens[0]
 assert.equal(view(g,0).story.items.find(c=>c.id===slot.id).price,1)
 assert.throws(()=>pick(g,'',{ids:[slot.id,slot.id]}))
 g=pick(g,'',{ids:[slot.id]})
 assert.equal(g.players[0].stats.Pistas,1)
 assert.equal(g.table.filter(c=>c.zone==='Vitrine').length,5)
 assert.ok(view(g,0).resources.some(r=>r.name==='Lupa'))
 assert.deepEqual(view(g,0).receipt.notes,['Lupa · −$1','1 pista'])
 assert.equal(view(g,1).receipt,null)
 assert.equal(view(g,1).receipts,undefined)
 assert.ok(!view(g,1).table.some(c=>c.id===slot.id))
 g=setup(39922,'Armazém')
 const stock=g.table.filter(c=>c.zone==='Vitrine')
 stock[0].key=decks.itens[0];stock[1].key=decks.itens[10]
 assert.ok(view(g,0).story.items.some(x=>x.id===stock[0].id))
 assert.throws(()=>pick(g,'',{ids:[stock[1].id]}))
 assert.throws(()=>pick(g,'',{ids:[stock[0].id],discard:[stock[1].id]}))
 g=pick(g,'',{discard:stock.slice(0,2).map(c=>c.id)})
 assert.equal(g.players[0].stats.Pistas,0)
 assert.equal(g.table.filter(c=>c.zone==='Vitrine').length,5)
})
test('O efeito anterior ao teste permanece mesmo na falha. Receber não é comprar',()=>{
 let g=setup(1910,'Estação Ferroviária')
 assert.ok(view(g,0).resources.some(r=>r.type==='Aliado'))
 g=resolve(pick(g,'test'),0)
 assert.equal(g.players[0].stats.Pistas,0)
 g=setup(1706,'Docas do Rio')
 g=pick(g,'deck')
 assert.equal(g.players[0].stats.Dinheiro,12)
 assert.equal(g.roll,undefined)
 assert.equal(view(g,0).story.title,'Teste de Observação')
})
test('O horror da Ilha entra na fila, a cura respeita o aliado escolhido e os custos persistem',()=>{
 let g=setup(1707,'Ilha Não Visitada')
 g.players[0].assets.push('Duque')
 g=resolve(pick(g,'test'),0)
 assert.equal(g.question.type,'harm')
 assert.ok(g.story)
 g=play(g,'answer',{nonce:g.question.nonce,rows:[{id:'base:Duque',damage:0,horror:1}]})
 assert.equal(g.story,null)
 assert.equal(g.players[0].gear.Duque.horror,1)
 g=setup(39606,'Manicômio de Arkham')
 g.players[0].assets.push('Duque');g.players[0].gear.Duque={horror:2}
 g=pick(g,'pay');g=pick(g,'base:Duque')
 assert.equal(g.players[0].stats.Dinheiro,11)
 assert.equal(g.players[0].gear.Duque.horror,0)
 assert.equal(g.players[0].stats.Pistas,1)
})
test('Lanchonete 7/24 · pista antes da compra de $5, inclusive sem dinheiro',()=>{
 const place='Lanchonete da Velma'
 let g=setup(39715,place)
 assert.equal(g.players[0].stats.Pistas,1)
 assert.deepEqual(view(g,0).story.options[0],['pay','Gastar $5'])
 g.players[0].stats.Dinheiro=4
 assert.deepEqual(view(g,0).story.options,[['skip','Recusar']])
 assert.throws(()=>pick(g,'pay'),/indisponível/)
 assert.equal(pick(g,'skip').players[0].stats.Pistas,1)
 g.players[0].stats.Dinheiro=5
 g=pick(pick(g,'pay'),'self')
 assert.equal(g.players[0].stats.Dinheiro,0)
 assert.equal(g.players[0].stats.Pistas,1)
})
test('Manicômio 23/24 · apenas o investigador que aceitou o tratamento recupera sanidade',()=>{
 let g=setup(39610,'Manicômio de Arkham')
 const p=g.players[0]
 p.assets.push('Duque');p.gear.Duque={horror:2}
 const initial=p.stats.Sanidade
 p.stats.Sanidade-=3
 g=pick(g,'pay')
 assert.throws(()=>pick(g,'base:Duque'),/indisponível/)
 g=pick(g,'self')
 assert.equal(g.players[0].gear.Duque.horror,2)
 assert.equal(g.players[0].stats.Sanidade,initial-1)
 assert.equal(g.players[0].stats.Pistas,1)
})
test('Wendy RE só se move depois de receber o item e a pista na Delegacia',()=>{
 let g=setup(39715,'Delegacia de Polícia','wendy-adams-re')
 g=resolve(pick(g,'test'),1)
 assert.equal(view(g,0).story.op,'item')
 assert.ok(!g.question)
 g=pick(g,'deck')
 assert.equal(g.story,null)
 assert.equal(g.players[0].stats.Pistas,1)
 assert.equal(g.question.title,'Esperteza das Ruas')
 assert.equal(g.question.seat,0)
})
test('Greve volta à oferta sem permitir outro teste e sem duplicar a compra',()=>{
 let g=setup(1915,'Botica de Curiosidades')
 g.rumor={kind:'strike',name:'Greve dos Caminhoneiros',id:'greve',exempt:{},attempt:{}}
 const slot=g.table.find(c=>c.zone==='Vitrine')
 slot.key=decks.itens[0]
 assert.equal(view(g,0).story.items.find(c=>c.id===slot.id).price,2)
 g=resolve(play(g,'strike'),1)
 assert.equal(view(g,0).story.items.find(c=>c.id===slot.id).price,1)
 assert.throws(()=>play(g,'strike'))
 g=pick(g,'',{ids:[slot.id]})
 assert.equal(g.players[0].stats.Dinheiro,11)
 assert.equal(g.players[0].stats.Pistas,1)
})
test('Andarilho testa no local visitado e recebe a pista sem deslocar o peão',()=>{
 const from='Rua Arborizada 2',dest='Estação Ferroviária'
 let g=setup(1914,dest,'peter-chamine',from)
 const cmd={a:'storyChoice',value:'test',expected:g.revision}
 assert.equal(preview(g,0,cmd).mod,-1)
 g=apply(g,0,cmd)
 assert.equal(g.roll.mod,-1)
 g=resolve(structuredClone(g),1)
 assert.equal(g.players[0].spot,from)
 assert.equal(g.players[0].stats.Pistas,1)
 assert.equal(g.tokens.length,0)
 assert.equal(preview(g,0,{a:'roll',skill:'Influência',mod:0}).mod,0)
 g.players[0].encounter=false
 assert.deepEqual(view(g,0).walk,[])
})
test('120 trechos comuns terminam sem duplicação em três rotas de pagamento e teste',()=>{
 let n=0
 for(const [nb,locations] of Object.entries(catalog.locs))for(const key of decks[nb])for(const spot of locations){
  const {tts}=cards[key]
  assert.ok(section(tts,spot),tts+' · '+spot)
  for(const mode of ['pagar','passar','falhar']){
   let g=setup(tts,spot,'agnes-baker'),steps=0
   while(g.story||g.question){
    assert.ok(++steps<16,'Ciclo em '+tts+' · '+spot)
    const v=view(g,0).story,q=g.question
    if(q){
     g=play(g,'answer',{nonce:q.nonce,value:q.options?.[0][0],rows:[]},q.seat)
    }else if(g.test)g=resolve(g,mode==='falhar'?0:2)
    else if(v.op==='shop')g=pick(g,'',{ids:mode==='pagar'&&v.items.length?[v.items[0].id]:[]})
    else{
     assert.ok(v.options.length,tts+' · '+spot+' · '+v.op)
     const option=v.options.at(mode==='pagar'?0:-1)
     g=pick(g,option[0])
    }
   }
   assert.equal(g.piles[nb].at(-1),key,tts+' · '+spot)
   assert.equal(g.piles[nb].filter(k=>k===key).length,1)
   assert.equal(g.table.some(c=>c.key===key),false)
   assert.equal(g.players[0].used.length,0)
   assert.ok(!g.test&&!g.receipts[0].manual)
   assert.equal(view(g,1).receipt,null)
   n++
  }
 }
 assert.equal(n,360)
})
test('Faixa de preço, pagamento à escolha e aposentadoria sem perdição',()=>{
 let g=setup(965700,'Delegacia de Polícia')
 g=resolve(pick(g,'test'),1)
 assert.equal(view(g,0).story.op,'item')
 for(const [id] of view(g,0).story.options)if(id!=='deck')assert.ok(view(g,0).table.find(c=>c.id===id).price>=4)
 g=setup(961700,'Docas do Rio')
 assert.equal(pick(g,'Dinheiro').players[0].stats.Dinheiro,9)
 assert.equal(pick(g,'Espólios').players[0].stats.Espólios,0)
 g=setup(963400,'Estação Ferroviária')
 const doom=g.track.Perdição
 g=pick(g,'right')
 assert.equal(g.track.Perdição,doom)
 assert.equal(g.players[0].defeated,true)
 assert.ok(g.retired.includes(g.players[0].hero))
})
test('A carona oferece até três espaços sem cobrar nem gastar ação',()=>{
 let g=pick(setup(966200,'Armazém'),'skip')
 const q=g.question
 assert.ok(q.destinations.includes('Armazém'))
 const far='Estação Ferroviária'
 const cmd={a:'answer',nonce:q.nonce,value:far}
 assert.throws(()=>apply(g,0,cmd),e=>e.review.issues.some(s=>s.includes('alcance')))
 assert.throws(()=>apply(g,1,{...cmd,expected:g.revision,confirmRule:true}),/decisão/)
 const override=apply(g,0,{...cmd,expected:g.revision,confirmRule:true})
 assert.equal(override.players[0].spot,far)
 assert.match(override.log.at(-1).text,/Regra da mesa/)
 g=play(g,'answer',{nonce:q.nonce,value:q.destinations[1]})
 assert.equal(g.players[0].spot,q.destinations[1])
 assert.equal(g.players[0].stats.Dinheiro,12)
 assert.equal(g.story,null)
})
