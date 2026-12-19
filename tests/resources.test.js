import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,catalog,image,join,lobby,view} from '../server/engine.js'
import {inventory} from '../server/resources.js'
const {cards,decks}=JSON.parse(readFileSync('private/game.json','utf8'))
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
function game(n=1){
 let g=lobby('test')
 for(let i=0;i<n;i++)join(g,'Jogador '+i)
 g=play(g,'start')
 for(const p of g.players)p.assets=[]
 return g
}
const get=(g,name,i=0)=>view(g,i).resources.find(r=>r.name===name)
function add(g,name,i=0){
 const key=Object.keys(cards).find(k=>cards[k].name===name)
 assert.ok(key,name)
 const deck=cards[key].deck
 const c=g.table.find(c=>c.key===key)
 if(c)return play(g,'card',{op:'give',id:c.id,player:i})
 if(deck==='especiais'){
  g=play(g,'fetch',{deck,name})
  return play(g,'card',{op:'give',id:g.table.at(-1).id,player:i})
 }
 const list=g.piles[deck]
 list.unshift(...list.splice(list.indexOf(key),1))
 if(i!==0)g.turn=i
 g=play(g,'draw',{deck,hand:true},i)
 g.turn=0
 return g
}
const use=(g,name,m={},i=0)=>play(g,'activate',{id:get(g,name,i).id,...m},i)
const answer=(g,m={},i=g.question.seat)=>play(g,'answer',{nonce:g.question.nonce,...m},i)
test('Catálogo cobre os bens e as cartas privadas do jogo base e os bônus não expõem a mão',()=>{
 const kit=inventory(catalog,cards,decks)
 const keys=[...Object.keys(catalog.assets),...['itens','aliados','feiticos','especiais'].flatMap(d=>decks[d])]
 assert.equal(keys.length,catalog.expansions?183:175)
 for(const k of keys)assert.ok(kit.definition(k)?.hint,k)
 let g=add(add(game(2),'Gabriel Carillo'),'Relógio de Bolso')
 assert.equal(view(g,0).actionLimit,4)
 assert.equal(view(g,1).resources.length,0)
 assert.ok(!JSON.stringify(view(g,1)).includes('Gabriel Carillo'))
})
test('Cigarreira escolhe um dado, recalcula o resultado e só volta na próxima rodada',()=>{
 let g=add(game(2),'Cigarreira da Sorte')
 const name='Cigarreira da Sorte'
 assert.equal(get(g,name).available,false)
 g=play(g,'roll',{skill:'Força',mod:1})
 g.roll.dice=[4,6,1]
 assert.equal(get(g,name).available,true)
 assert.throws(()=>use(g,name,{index:1}))
 assert.throws(()=>use(g,name,{indices:[0,2]}))
 g=use(g,name,{index:0})
 assert.deepEqual(g.roll.dice,[5,6,1]);assert.equal(g.roll.hits,2)
 assert.equal(get(g,name).spent,true)
 assert.throws(()=>use(g,name,{index:2}))
 g=play(g,'card',{id:get(g,name).id,op:'give',player:1})
 assert.equal(get(g,name,1).spent,true)
 for(let n=0;n<4;n++)g=play(g,'phase')
 assert.equal(get(g,name,1).spent,false)
})
test('Distribuição simultânea é pessoal e atômica. Horror ou dano no limite descarta o aliado',()=>{
 let g=add(game(2),'Grace Bechman',1)
 const id=get(g,'Grace Bechman',1).id,p=g.players[1]
 g=play(g,'injury',{player:1,damage:2,horror:2})
 assert.equal(g.question.type,'harm');assert.deepEqual(view(g,0).question,{type:'waiting',seat:1})
 assert.ok(!JSON.stringify(view(g,0)).includes(id))
 assert.throws(()=>answer(g,{},0));assert.throws(()=>play(g,'phase'))
 const row={id,damage:1,horror:2},nonce=g.question.nonce
 assert.throws(()=>answer(g,{rows:[row,row]}))
 assert.throws(()=>answer(g,{rows:[{...row,damage:3}]}))
 g=answer(JSON.parse(JSON.stringify(g)),{rows:[row]})
 assert.equal(g.players[1].stats.Vida,p.stats.Vida-1)
 assert.equal(g.players[1].stats.Sanidade,p.stats.Sanidade)
 assert.equal(get(g,'Grace Bechman',1).horror,2)
 assert.throws(()=>play(g,'answer',{nonce},1))
 g=play(g,'injury',{damage:0,horror:2},1)
 assert.throws(()=>answer(g,{rows:[{id,damage:0,horror:2}]}))
 g=answer(g,{rows:[{id,damage:0,horror:1}]})
 assert.ok(!get(g,'Grace Bechman',1))
 assert.equal(cards[g.piles.aliados.at(-1)].name,'Grace Bechman')
 assert.equal(g.players[1].stats.Sanidade,p.stats.Sanidade-1)
})
test('Prevenção, amuleto e perda direta respeitam capacidade e uso por rodada',()=>{
 let g=add(game(),'Colete à Prova de Balas')
 g.players[0].assets=['Amuleto da Mamãe']
 const life=g.players[0].stats.Vida,mind=g.players[0].stats.Sanidade
 const id=get(g,'Colete à Prova de Balas').id
 g=answer(play(g,'injury',{damage:2,horror:1}),{avoid:'horror',rows:[{id,damage:2,horror:0}]})
 assert.equal(get(g,'Colete à Prova de Balas').damage,1)
 assert.equal(g.players[0].stats.Sanidade,mind)
 g=play(g,'injury',{damage:2,horror:0})
 assert.throws(()=>answer(g,{avoid:'damage'}))
 g=answer(g,{rows:[{id,damage:2,horror:0}]})
 assert.equal(get(g,'Colete à Prova de Balas').damage,3)
 g=play(g,'injury',{damage:1,horror:1,direct:true})
 assert.equal(g.players[0].stats.Vida,life-1)
 assert.equal(g.players[0].stats.Sanidade,mind-1)
})
test('Cura entre investigadores mantém as escolhas de aliado no assento do dono',()=>{
 let g=add(add(game(2),'Kit de Primeiros Socorros'),'Grace Bechman',1)
 const id=get(g,'Grace Bechman',1).id
 g=play(g,'injury',{damage:1,horror:0},1)
 g=answer(g,{rows:[{id,damage:1,horror:0}]})
 g=use(g,'Kit de Primeiros Socorros',{player:1})
 assert.equal(g.question.seat,1)
 assert.equal(view(g,0).question.options,undefined)
 assert.throws(()=>answer(g,{value:id},0))
 g=answer(g,{value:id})
 assert.equal(get(g,'Grace Bechman',1).damage,0)
 assert.ok(!JSON.stringify(view(g,0)).includes(id))
})
test('Um ataque pausa a preparação dos monstros para alocar perdas e não repete dano na retomada',()=>{
 let g=add(game(),'Grace Bechman')
 const ally=get(g,'Grace Bechman').id
 const [enemy,other]=g.table.filter(c=>c.zone==='Mapa')
 enemy.engaged=0;enemy.spot=g.players[0].spot;other.exhausted=true
 const life=g.players[0].stats.Vida
 g.phase=1
 g=play(g,'monsters')
 assert.equal(g.question.type,'harm');assert.ok(g.question.attack)
 assert.equal(g.players[0].stats.Vida,life)
 assert.equal(g.table.find(c=>c.id===other.id).exhausted,true)
 g=answer(JSON.parse(JSON.stringify(g)),{rows:[{id:ally,damage:1,horror:0}]})
 assert.equal(get(g,'Grace Bechman').damage,1)
 assert.equal(g.players[0].stats.Vida,life)
 assert.equal(g.table.find(c=>c.id===other.id).exhausted,false)
 assert.throws(()=>play(g,'monsters'))
})
test('Aparecimento empatado e engajamento persistem sem repetir a compra ou aceitar decisão vencida',()=>{
 let g=game(2)
 const s='Estação Ferroviária'
 g.tokens=[s,'La Bella Luna'].map(spot=>({type:'Perdição',spot}))
 const list=g.piles.monstros
 list.unshift(...list.splice(list.findIndex(k=>cards[k].tts===952300),1))
 g.players[1].hero=g.players[0].hero
 g=play(g,'draw',{deck:'monstros'})
 const nonce=g.question.nonce
 assert.equal(g.question.options.length,2)
 assert.throws(()=>answer(g,{value:'Cemitério'}))
 assert.throws(()=>answer(g,{value:s},1))
 g=answer(g,{value:s})
 assert.match(g.question.title,/Engajar/)
 assert.throws(()=>play(g,'answer',{nonce,value:0}))
 g=answer(g,{value:1})
 assert.equal(g.table.at(-1).engaged,1)
 assert.equal(g.piles.monstros.length,list.length-1)
 assert.ok(!g.question)
})
test('Descarte público acompanha a perdição, some após explosão e volta ao espaço inicial',()=>{
 let g=game()
 const first=view(g,0).eventTop
 assert.equal(image(g,0,first),cards[g.discards.eventos.at(-1)].front)
 g=play(g,'event',{kind:'doom'})
 const v=view(g,0)
 assert.throws(()=>image(g,0,first))
 assert.deepEqual(v.unstable,cards[g.discards.eventos.at(-1)].doom)
 assert.equal(v.unstableArea,catalog.labels[v.eventTop.nb])
 g=play(g,'event',{kind:'burst'})
 if(g.steps?.[0]?.type==='doomOrder')g=answer(g,{value:0})
 assert.equal(g.burst.revision,g.revision)
 assert.equal(view(g,0).eventTop,null)
 assert.deepEqual(view(g,0).unstable,['Estação Ferroviária'])
 assert.throws(()=>image(g,0,v.eventTop))
})
test('Custo do feitiço antes da rolagem, Gato Preto, Agnes e resolução do efeito',()=>{
 let g=add(add(game(),'Gato Preto'),'Processo Alquímico')
 g.players[0].assets=['Herança de Hiperbórea']
 const gold=g.players[0].stats.Dinheiro
 g=use(g,'Processo Alquímico')
 assert.equal(g.question.type,'harm');assert.ok(!g.roll)
 g=answer(g,{rows:[{id:get(g,'Gato Preto').id,horror:1,damage:0}]})
 assert.equal(g.roll.extra,1)
 const hits=g.roll.hits
 g=play(g,'resolve')
 assert.equal(g.players[0].stats.Dinheiro,gold+hits)
 assert.ok(get(g,'Herança de Hiperbórea').available)
 g=use(g,'Herança de Hiperbórea',{key:'Força'})
 assert.ok(!get(g,'Herança de Hiperbórea').available)
 g=add(g,'Viagem Astral')
 g.players[0].stats.Espólios=1
 g=use(g,'Viagem Astral',{loot:1})
 assert.equal(g.roll.mod,2)
 assert.equal(g.players[0].stats.Espólios,0)
 g=play(g,'resolve')
 const dest=g.question.options.at(-1)[0]
 g=answer(g,{value:dest})
 assert.equal(g.players[0].spot,dest)
})
test('Proteção de Pele interrompe uma única vez e mantém o ataque original na fila',()=>{
 let g=add(game(2),'Proteção de Pele',1)
 const before=g.players[0].stats.Vida,san=g.players[1].stats.Sanidade
 g=play(g,'injury',{damage:1,horror:0})
 assert.equal(g.question.seat,1);assert.equal(g.question.type,'shield')
 g=answer(g,{accept:true})
 assert.ok(get(g,'Proteção de Pele',1).spent)
 assert.ok(!g.question)
 assert.equal(g.test.i,1)
 assert.equal(g.players[0].stats.Vida,before)
 g=play(g,'resolve',{},1)
 assert.equal(g.players[1].stats.Sanidade,san-1)
 assert.ok([before,before-1].includes(g.players[0].stats.Vida))
})
test('As ações mágicas usam alcance, engajamento, destinos e cura do cenário',()=>{
 let g=add(game(),'Aprisionar')
 const id=g.table.find(c=>c.zone==='Mapa').id
 g=use(g,'Aprisionar',{target:id});g.roll.hits=1
 g=play(g,'resolve')
 assert.equal(g.table.find(c=>c.id===id).exhausted,true)
 g=add(game(),'Secagem')
 const c=g.table.find(c=>c.zone==='Mapa')
 assert.throws(()=>use(g,'Secagem',{target:c.id}))
 g=play(g,'move',{id:'player',confirmRule:true,expected:g.revision,spot:c.spot})
 g=use(g,'Secagem',{target:c.id});g.roll.hits=5
 g=play(g,'resolve')
 assert.ok(!g.table.some(x=>x.id===c.id))
 g=use(add(game(),'Encontrar Portal'),'Encontrar Portal')
 g.roll.hits=1
 g=play(g,'resolve')
 const dest='Gazeta de Arkham'
 g=answer(g,{value:dest})
 assert.equal(g.players[0].spot,dest)
 g=add(g,'Palavras de Cura')
 g.players[0].stats.Vida=1
 g=use(g,'Palavras de Cura');g.roll.hits=2
 g=play(g,'resolve')
 assert.equal(g.players[0].stats.Vida,3)
})
test('Perda de Vigor soma sucessos ao ataque e Névoas permite evasão com Conhecimento',()=>{
 for(const name of ['Perda de Vigor',"Névoas de R'lyeh",'Tempestade de Espíritos']){
  let g=game()
  if(name==='Tempestade de Espíritos')g.players[0].assets=[name]
  else g=add(g,name)
  const c=g.table.find(c=>c.zone==='Mapa')
  g=play(g,'move',{id:'player',confirmRule:true,expected:g.revision,spot:c.spot})
  g=use(g,name,{target:c.id})
  assert.equal(g.roll.skill,'Conhecimento')
  if(name==='Perda de Vigor'){
   g.roll.hits=2;g=play(g,'resolve')
   assert.equal(g.roll.skill,'Força');assert.equal(g.roll.extra,2)
  }
  assert.equal(g.test.name,name.startsWith('Névoas')?'Evadir':'Atacar')
  g.roll.hits=1;g=play(g,'resolve')
  assert.equal(g.players[0].used.length,1)
 }
})
test('Horror letal encerra o lançamento sem abrir teste ou mover o investigador',()=>{
 let g=add(game(),'Encontrar Portal')
 g.players[0].stats.Sanidade=2
 g=use(g,'Encontrar Portal')
 assert.ok(g.players[0].defeated)
 assert.ok(!g.test&&!g.roll&&!g.question)
 assert.equal(g.track.Perdição,1)
})
test('Intervenção admite modificadores e restaura os dados e a ação originais',()=>{
 let g=add(add(game(2),'Intervenção',1),'Cigarreira da Sorte',1)
 g.players[0].stats.Pistas=1
 g=play(g,'guided',{name:'Analisar'})
 const orig=structuredClone(g.roll)
 g=use(g,'Intervenção',{},1)
 assert.equal(g.test.i,1)
 assert.ok(!Object.hasOwn(view(g,1),'suspended'))
 g.roll.dice=[4]
 g=use(g,'Cigarreira da Sorte',{index:0},1)
 g=play(JSON.parse(JSON.stringify(g)),'resolve',{},1)
 assert.equal(g.test.name,'Analisar')
 assert.deepEqual(g.roll.dice,orig.dice)
 assert.equal(g.roll.hits,orig.hits+1)
 g=play(g,'resolve')
 assert.equal(g.track.Pistas,1)
})
test('Pistas, vitrine, desconto e habilidade após coletar são condicionais',()=>{
 let g=add(add(add(game(),'Bico como Repórter'),'Coveiro'),'Henry Wan')
 const p=g.players[0]
 p.spot='Cemitério';p.stats.Dinheiro=10
 g=play(g,'stat',{key:'Pistas',delta:1})
 assert.equal(g.players[0].stats.Dinheiro,12)
 const shop=view(g,0).table.find(c=>c.price),discount=get(g,'Henry Wan').id
 g=play(g,'card',{id:shop.id,op:'buy',discount})
 assert.equal(g.players[0].stats.Dinheiro,12-Math.ceil(shop.price/2))
 assert.equal(view(g,0).table.filter(c=>c.price).length,5)
 assert.throws(()=>play(g,'card',{id:view(g,0).table.find(c=>c.price).id,op:'buy',discount}))
 g=play(g,'action',{name:'Coletar recursos'})
 assert.ok(get(g,'Coveiro').available)
 g=use(g,'Coveiro');g.roll.hits=1
 const cash=g.players[0].stats.Dinheiro
 g=play(g,'resolve')
 assert.equal(g.players[0].stats.Dinheiro,cash+2)
 assert.ok(!get(g,'Coveiro').available)
})
test('Soro restaura a ficha, Olhar oferece custo e a Bagagem não vaza o conteúdo',()=>{
 let g=add(add(add(game(),'Soro Misterioso'),'Olhar de Innsmouth'),'Bagagem Abandonada')
 assert.equal(g.table.at(-1).stored.length,2)
 assert.ok(!Object.hasOwn(view(g,0).table.at(-1),'stored'))
 const p=g.players[0]
 p.stats.Vida=1;p.stats.Sanidade=1;p.focus=['Força','Conhecimento']
 g=use(g,'Soro Misterioso',{key:'Influência'})
 assert.equal(g.players[0].stats.Vida,catalog.people[p.hero].health)
 assert.equal(g.players[0].focus.length,3)
 assert.ok(!get(g,'Soro Misterioso'))
 g.phase=3;g.bag=[5]
 g=play(g,'myth')
 assert.match(g.question.title,/Acerto de Contas/)
 g=answer(g,{value:'0'})
 assert.match(g.question.title,/Innsmouth/)
 g=answer(g,{value:'Força'})
 assert.equal(g.players[0].focus.length,2)
})
test('FAQ de perdição · comparar ordens da explosão, retomar e aplicar apenas uma',()=>{
 let g=game(2)
 const spots=['Caverna Negra','Caverna Negra','Cemitério']
 g.tokens=spots.map((spot,id)=>({id:'f'+id,type:'Perdição',spot,angle:0}))
 const key=decks.eventos.find(k=>cards[k].nb==='ribeira')
 g.piles.eventos=[key]
 g.discards.eventos=[decks.eventos.find(k=>cards[k].nb!=='ribeira')]
 g=play(g,'event',{kind:'burst'})
 assert.equal(g.tokens.length,3)
 assert.equal(g.question.options.length,4)
 assert.equal(view(g,1).question.type,'waiting')
 assert.equal(g.burst,undefined)
 assert.equal(g.discards.eventos.length,1)
 const nonce=g.question.nonce
 assert.throws(()=>answer(g,{value:100}))
 assert.throws(()=>answer(g,{value:0},1))
 const select=prefix=>g.question.options.find(([,label])=>label.startsWith(prefix))[0]
 const early=answer(g,{value:select('Caverna Negra')})
 assert.equal(early.track.Perdição,2)
 assert.equal(early.tokens.filter(t=>t.type==='Anomalia').length,1)
 assert.equal(early.tokens.filter(t=>t.type==='Perdição').length,4)
 assert.equal(early.piles.eventos.length,2)
 assert.equal(early.burst.revision,early.revision)
 assert.throws(()=>play(early,'answer',{nonce,value:0}))
 const later=answer(JSON.parse(JSON.stringify(g)),{value:select('Cemitério → Caverna Negra')})
 assert.equal(later.track.Perdição,1)
 assert.equal(later.tokens.filter(t=>t.type==='Perdição'&&t.spot==='Cemitério').length,2)
 assert.equal(later.tokens.filter(t=>t.type==='Perdição'&&t.spot==='Armazém').length,0)
 assert.equal(later.discards.eventos.length,0)
 assert.deepEqual(view(later,0).unstable,['Estação Ferroviária'])
 assert.ok(!later.question)
})
test('Explosão com resultado único não exige desempate, inclusive se já houver anomalia',()=>{
 for(const active of [false,true]){
  let g=game()
  const key=g.piles.eventos[0],spot=cards[key].nb
  g.tokens=active?[{type:'Anomalia',spot}]:[]
  g=play(g,'event',{kind:'burst'})
  assert.ok(!g.question)
  assert.equal(g.track.Perdição,active?3:0)
  assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,active?0:3)
 }
})
test('Explosão pelo mito · uma compra, um resultado e nenhum aviso de espera após a decisão',()=>{
 let g=game()
 g.phase=3;g.bag=[4]
 g.tokens=['Caverna Negra','Caverna Negra'].map((spot,id)=>({id:'d'+id,type:'Perdição',spot}))
 g.piles.eventos=[decks.eventos.find(k=>cards[k].nb==='ribeira')]
 g=play(g,'myth')
 assert.match(g.mythDetail,/aguardando ordem/)
 g=answer(g,{value:0})
 assert.doesNotMatch(g.mythDetail,/aguardando ordem/)
 assert.match(g.mythDetail,/para a ficha/)
 assert.equal(g.players[0].myth,1)
 assert.equal(g.bag.length,0)
 assert.deepEqual(g.drawn,[4])
})
