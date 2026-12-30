// Controles complementares dos lotes. Sem substituir a referência por resultados do motor.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scenarioPools} from '../../server/library.js'
import {catalog} from '../../server/engine.js'
import {compileSection} from '../../server/programs.js'
import {section} from '../../server/sections.js'
import {withHypotheses} from '../../server/random.js'
import {mesa,hand,monster,play,view,doom,pick,keyOf,EST,GAZ,faces,step,choose,codex,encounter,cards} from './mesa.mjs'

const read=path=>readFileSync(path,'utf8')
const {cartas}=JSON.parse(read('private/biblioteca/encontros.json'))
const {regras}=JSON.parse(read('private/revisao/ahb-i18n.json'))
const rows=read('revisao/faq/lotes.tsv').trim().split(/\r?\n/).slice(1).map(line=>line.split('\t'))
const refs=new Map()
for(const [id,,,a] of rows){
 if(!/^\d+\.\d$/.test(a))continue
 const [n,i]=a.split('.').map(Number),card=cartas[n],s=card.secoes[i-1]
 refs.set(+id,{n,s,steps:compileSection(n,s,card.secoes)})
}
test('Índice · 64 lotes, 41 regras e todas as âncoras numéricas de seção',()=>{
 assert.deepEqual(rows.map(r=>+r[0]),Array.from({length:64},(_,i)=>i+1))
 assert.equal(Object.keys(regras).length,41)
 assert.equal(refs.size,33)
 assert.deepEqual(['direto','controle','sem'].map(k=>rows.filter(r=>r[1]===k).length),[42,20,2])
 for(const [id,kind,keys,a,note] of rows){
  assert.ok(a && note)
  if(kind==='sem'){assert.ok(['44','45'].includes(id));assert.equal(keys,'-');continue}
  for(const key of keys.split(' '))assert.ok(regras[key],id+' '+key)
  if(refs.has(+id))assert.ok(refs.get(+id).steps.length,a)
 }
})
const finish=(g,pass=true)=>play(faces(g,...g.roll.dice.map(()=>pass?6:1)),'resolve')
function open(id,sc,spot){
 const {n,s}=refs.get(id)
 const pair=Object.entries(scenarioPools).flatMap(([sid,p])=>
  [...p.eventos??[],...p.setAsideEvents??[],...Object.values(p.setAsideEventGroups??{}).flat()]
    .filter(k=>k.endsWith('-'+n)).map(key=>({sid,key})))[0]
 const key=pair?.key??keyOf(n)
 spot??=s.rotulo
 sc??=pair?.sid??Object.keys(catalog.scenarios).find(k=>catalog.scenarios[k].map.spots[spot])
 const g=hand(hand(mesa(undefined,sc),565707,0,{damage:1,horror:1}),565702,1,{damage:1,horror:1})
 g.players[0].stats.Vida--;g.players[0].stats.Sanidade--
 for(const p of g.players)p.spot=spot
 const nb=catalog.scenarios[sc].map.spots[spot]?.[2]
 if(nb)g.tokens.push({id:'clue',type:'Pista',spot:nb})
 g.phase=2
 for(const pile of Object.values(g.piles)){
  const j=pile.indexOf(key)
  if(j>=0)pile.splice(j,1)
 }
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({id:'enc',key,owner:0,zone:'Mão',side:'front',encounter:spot})
 if(id===13){g.piles.monstros=[keyOf(952400)];g.players[1].spot=GAZ}
 return play(g,'story',{id:'enc'})
}
function healing(id,pass=true){
 let g=open(id)
 for(let j=0;j<4;j++){
  const op=step(g)?.op
  if(op==='heal')return g
  if(op==='pay')g=choose(g,'pay')
  else if(op==='test')g=finish(choose(g,'test'),pass)
  else throw Error('Janela anterior à cura: '+JSON.stringify(step(g)))
 }
 throw Error('Cura não alcançada')
}
const offers=g=>step(g).options.map(o=>o[0])
for(const id of [1,2,3,5,6,7,18,19,20,21,22,23,24,25,26,27,29,30,31,42]){
 test('Lote '+id+' · cura do aliado controlado e proteção do parceiro',()=>{
  const g=healing(id)
  assert.ok(offers(g).includes('mao-565707'),JSON.stringify(offers(g)))
  assert.ok(!offers(g).includes('mao-565702'))
  assert.throws(()=>choose(g,'mao-565702'))
  const h=choose(g,'mao-565707')
  const ally=h.table.find(c=>c.id==='mao-565707')
  assert.ok(ally.damage===0||ally.horror===0)
  if(id===1)assert.deepEqual([ally.damage,ally.horror],[0,1])
  if(id===7)assert.ok(offers(healing(id,false)).includes('mao-565707'))
 })
 if(/pode recuperar/i.test(refs.get(id).s.texto_integral)){
  test('Lote '+id+' · recusar cura opcional com ambos os alvos feridos',()=>{
   const g=healing(id)
   const skip=step(g).options.find(([key,label])=>key==='skip'||/recusar|passar|não recuperar/i.test(label))
   assert.ok(skip,'Só há alvos: '+offers(g))
   const h=choose(g,skip[0])
   assert.deepEqual(h.players[0].stats,g.players[0].stats)
   const ally=x=>x.table.find(c=>c.id==='mao-565707')
   assert.deepEqual(ally(h),ally(g))
   assert.notEqual(step(h)?.op,'heal')
   assert.throws(()=>play(h,'storyChoice',{value:skip[0],expected:g.revision}))
  })
 }
}
test('Curas opcionais · recusa não cancela a etapa seguinte nem devolve dinheiro',()=>{
 for(const id of [6,24,26,27,31]){
  const h=choose(healing(id),'skip')
  assert.equal(step(h).op,'pay')
  if(id===26||id===31){
   const x=choose(h,'pay')
   assert.equal(x.players[0].stats.Dinheiro,h.players[0].stats.Dinheiro-1)
   assert.equal(step(x).op,'heal')
   assert.ok(!offers(x).includes('skip'))
   assert.throws(()=>choose(x,'skip'),/Escolha indisponível/)
   const y=choose(x,'mao-565707')
   assert.equal(y.table.find(c=>c.id==='mao-565707')[id===26?'damage':'horror'],0)
  }
 }
 for(const id of [20,23,25])assert.equal(step(choose(healing(id),'skip')).op,'test')
 for(const id of [18,21,22]){
  const g=healing(id)
  assert.equal(g.players[0].stats.Dinheiro,2)
  assert.equal(choose(g,'skip').players[0].stats.Dinheiro,2)
 }
})
test('Curas opcionais · depois de uma falha ou apenas se passar',()=>{
 assert.ok(offers(healing(7,false)).includes('skip'))
 for(const id of [19,30])assert.ok(!finish(choose(open(id),'test'),false).story)
})
test('Curas opcionais · a cura obrigatória de 968000.2 continua sem recusa',()=>{
 const g=healing(3)
 assert.ok(!offers(g).includes('skip'))
 assert.throws(()=>choose(g,'skip'),/Escolha indisponível/)
})
test('Lote 02 · analgésicos facultativos antes de testar',()=>{
 const g=open(2)
 assert.equal(g.players[0].stats.Dinheiro,3)
 assert.equal(step(g).op,'pay')
 assert.equal(step(choose(g,'skip')).op,'test')
 const poorOpened=open(2)
 poorOpened.players[0].stats.Dinheiro=0
 assert.ok(!offers(poorOpened).includes('pay'))
 assert.throws(()=>choose(poorOpened,'pay'),/Escolha indisponível/)
 const passed=finish(choose(choose(poorOpened,'skip'),'test'),true)
 assert.equal(passed.players[0].stats.Pistas,1)
 assert.equal(passed.players[0].stats.Dinheiro,0)
})
test('Lote 02 · pagamentos opcionais com teste (1806.3, 50300.2) e compra do livro (50300.3)',()=>{
 // 1806.3: 1 espólio opcional por $3 antes de Observação
 const openCard=(tts,sc,spot,setupFn)=>{
  const g=mesa(undefined,sc)
  g.players[0].spot=spot
  g.phase=2
  const nb=catalog.scenarios[sc].map.spots[spot]?.[2]
  if(nb)g.tokens.push({id:'clue',type:'Pista',spot:nb})
  const key=Object.keys(cards).find(k=>cards[k].tts===tts)||'scen-'+sc+'-ev-'+tts
  const realKey=Object.values(scenarioPools[sc]).flat().find(k=>typeof k==='string'&&k.endsWith('-'+tts))||key
  for(const pile of Object.values(g.piles)){const j=pile.indexOf(realKey);if(j>=0)pile.splice(j,1)}
  g.table.push({id:'enc',key:realKey,owner:0,zone:'Mão',side:'front',encounter:spot})
  if(setupFn)setupFn(g)
  return play(g,'story',{id:'enc'})
 }
 const g1806Poor=openCard(1806,'veil_of_twilight','Prédio de Ciências',g=>{g.players[0].stats.Dinheiro=0;g.players[0].stats.Espólios=0})
 assert.equal(step(g1806Poor).op,'pay')
 assert.equal(g1806Poor.players[0].stats.Dinheiro,0)
 assert.ok(!offers(g1806Poor).includes('pay'))
 assert.throws(()=>choose(g1806Poor,'pay'),/Escolha indisponível/)
 const g1806Skip=finish(choose(choose(g1806Poor,'skip'),'test'),true)
 assert.equal(g1806Skip.players[0].stats.Dinheiro,0)
 assert.equal(g1806Skip.players[0].stats.Pistas,1)
 const g1806Rich=openCard(1806,'veil_of_twilight','Prédio de Ciências',g=>{g.players[0].stats.Dinheiro=0;g.players[0].stats.Espólios=1})
 const g1806Paid=choose(g1806Rich,'pay')
 assert.equal(g1806Paid.players[0].stats.Espólios,0)
 assert.equal(g1806Paid.players[0].stats.Dinheiro,3)
 assert.equal(step(g1806Paid).op,'test')

 // 50300.2: $2 opcionais por 2 de vida antes de Observação
 const g50300Poor=openCard(50300,'silence_of_tsathoggua','Hospital de Sta. Maria',g=>{g.players[0].stats.Dinheiro=1;g.players[0].stats.Vida-=2})
 assert.equal(step(g50300Poor).op,'pay')
 assert.equal(g50300Poor.players[0].stats.Dinheiro,1)
 assert.ok(!offers(g50300Poor).includes('pay'))
 assert.throws(()=>choose(g50300Poor,'pay'),/Escolha indisponível/)
 assert.equal(step(choose(g50300Poor,'skip')).op,'test')

 // 50300.3: 1 feitiço inicial e depois $2 opcionais pela pista (nunca soma $2)
 let topSpell
 const g50300Book=openCard(50300,'silence_of_tsathoggua','A Vedra Botica de Magia',g=>{g.players[0].stats.Dinheiro=3;topSpell=g.piles.feiticos[0]})
 assert.equal(g50300Book.players[0].stats.Dinheiro,3)
 assert.ok(topSpell&&g50300Book.table.some(c=>c.owner===0&&c.key===topSpell))
 assert.equal(step(g50300Book).op,'pay')
 const bookSkipped=choose(g50300Book,'skip')
 assert.equal(bookSkipped.players[0].stats.Dinheiro,3)
 assert.equal(bookSkipped.players[0].stats.Pistas,0)
 const bookPaid=choose(g50300Book,'pay')
 assert.equal(bookPaid.players[0].stats.Dinheiro,1)
 assert.equal(bookPaid.players[0].stats.Pistas,1)
})
test('Lote 03 · uma pista OU um espólio, sem fazer surgir pista',()=>{
 for(const cost of ['Pistas','Espólios']){
  const g=healing(3)
  g.players[0].stats[cost]=1
  const h=choose(g,'self')
  assert.deepEqual(offers(h),[cost,'skip'])
  const x=choose(h,cost)
  assert.equal(x.players[0].stats[cost],0)
  assert.equal(x.track.Pistas,g.track.Pistas+1)
  assert.deepEqual(x.piles.eventos,g.piles.eventos)
  assert.equal(choose(h,'skip').track.Pistas,g.track.Pistas)
 }
})
test('Lote 09 · 969000.3, falha deve atrair um não humano conforme a face EN',()=>{
 // Face EN 50706 ("spawn one non-human monster", sem "in your space"):
 // busca não humano do fundo (devolve humano ao topo) e usa aparecimento impresso (467.5-6).
 const openTerror=(tts,n)=>{
  let g=mesa(undefined,'tyrants_of_ruin')
  g.discards.eventos=[] // instável determinístico em Tiranos: Hospedaria Gilman (inicial)
  g.phase=2
  const key=g.piles.terrores.find(k=>k.endsWith('-'+tts))
  assert.ok(key)
  g.piles.terrores=g.piles.terrores.filter(k=>k!==key)
  g.table.push({id:'T',owner:0,key,zone:'Mão',encounter:EST,terrorNb:'zona_norte',encounterTerror:n,side:'back'})
  for(let i=0;i<n;i++)g.tokens.push({id:'t'+i,type:'Terror',spot:'zona_norte'})
  return g
 }
 let g=openTerror(969000,5)
 const [a,b,hum]=[952400,953600,954900].map(keyOf)
 g.piles.monstros=[a,b,hum]
 g=finish(choose(play(g,'story',{id:'T'}),'test'),false)
 assert.equal(g.tokens.filter(t=>t.type==='Terror').length,3)
 assert.deepEqual(g.piles.monstros,[hum,a])
 const mon=g.table.find(c=>c.zone==='Mapa'&&c.key===b)
 assert.ok(mon,'953600 deveria aparecer')
 assert.equal(mon.spot,'Hospedaria Gilman')
 assert.equal(mon.engaged??null,null)

 // Passando em 969000.3: descarta 2 terrores e não faz aparecer monstro
 let gp=openTerror(969000,5)
 gp.piles.monstros=[a,b,hum]
 gp=finish(choose(play(gp,'story',{id:'T'}),'test'),true)
 assert.equal(gp.tokens.filter(t=>t.type==='Terror').length,3)
 assert.equal(gp.table.filter(c=>c.zone==='Mapa').length,0)

 // Controle 467.6: 969500.3 especifica "no seu espaço", sobrepondo o aparecimento impresso
 let gHere=openTerror(969500,4)
 gHere.piles.monstros=[a,b,hum]
 gHere=finish(choose(play(gHere,'story',{id:'T'}),'test'),false)
 assert.equal(gHere.tokens.filter(t=>t.type==='Terror').length,2)
 assert.deepEqual(gHere.piles.monstros,[hum,a])
 assert.ok(gHere.table.some(c=>c.zone==='Mapa'&&c.key===b&&c.spot===EST))

 // Controle 467.5 (Lote 11): surgimento genérico sem espaço (968900.1) não filtra humano e usa destino impresso
 let gGen=openTerror(968900,0)
 gGen.piles.monstros=[a,hum]
 gGen=finish(choose(play(gGen,'story',{id:'T'}),'test'),false)
 const spawnedHum=gGen.table.find(c=>c.zone==='Mapa'&&c.key===hum)
 assert.ok(spawnedHum,'954900 humano deve aparecer no surgimento genérico')
 assert.equal(spawnedHum.spot,'Hospedaria Gilman')
 assert.equal(spawnedHum.engaged??null,null)
})
test('Lote 13 · sucesso precisa permitir desengajar e fugir',()=>{
 const spot='Rua Arborizada 1'
 const g=open(13,'approach_of_azathoth',spot)
 const enemy=x=>x.table.find(c=>c.zone==='Mapa'&&c.key===keyOf(952400))
 assert.equal(enemy(g).engaged,0)
 const h=finish(choose(g,'test'))
 assert.ok(h.question?.destinations?.includes(EST),'Sem opção de fugir para a estação após o sucesso')
 const x=play(h,'answer',{nonce:h.question.nonce,value:EST})
 assert.equal(x.players[0].spot,EST)
 assert.equal(enemy(x).spot,spot)
 assert.equal(enemy(x).engaged,null)
 assert.equal(enemy(x).exhausted,false)
})
test('Lote 13 · 36100.3 desengaja sem ignorar monstros na rota e libera também o Observador',()=>{
 const spot='Rua Arborizada 1'
 // Monstro na origem (engajado) + outro preparado em EST: pode ir a EST (parando lá), mas NÃO atravessar para GAZ
 let g=open(13,'approach_of_azathoth',spot)
 monster(g,952500,{id:'mid',spot:EST,engaged:null})
 const h=finish(choose(g,'test'))
 assert.ok(h.question?.destinations?.includes(EST))
 assert.ok(!h.question?.destinations?.includes(GAZ),'Desengajar na origem não autoriza atravessar monstro preparado na rota')
 // Permanecer na origem mantém o engajamento
 const stayed=play(h,'answer',{nonce:h.question.nonce,value:spot})
 assert.equal(stayed.players[0].spot,spot)
 assert.equal(stayed.table.find(c=>c.zone==='Mapa'&&c.key===keyOf(952400)).engaged,0)
 // Observador (953600) na origem: desengajar antes de mover o deixa na origem sem acompanhar
 let gObs=mesa(undefined,'approach_of_azathoth')
 gObs.phase=2;gObs.players[0].spot=spot;gObs.players[1].spot=GAZ
 gObs.piles.monstros=[keyOf(953600)]
 gObs.table.push({id:'enc',key:keyOf(36100),owner:0,zone:'Mão',side:'front',encounter:spot})
 gObs=play(gObs,'story',{id:'enc'})
 const obs=x=>x.table.find(c=>c.zone==='Mapa'&&c.key===keyOf(953600))
 assert.equal(obs(gObs).engaged,0)
 const hObs=finish(choose(gObs,'test'))
 const xObs=play(hObs,'answer',{nonce:hObs.question.nonce,value:EST})
 assert.equal(xObs.players[0].spot,EST)
 assert.equal(obs(xObs).spot,spot)
 assert.equal(obs(xObs).engaged,null)
})
test('Lote 15 · permanecer na plataforma não inicia teste',()=>{
 const spot='Plataforma de Trem (Kingsport)'
 let g=open(15,'the_pale_lantern',spot)
 assert.ok(g.question.destinations.includes(spot))
 g=play(g,'answer',{nonce:g.question.nonce,value:spot})
 assert.notEqual(step(g)?.op,'test')
 assert.ok(!g.test)
})
test('Lote 15 · 977200.3, 977300.3, 977000.3 e plataforma bloqueada',()=>{
 const spot='Plataforma de Trem (Kingsport)'
 const openPlat=(tts,setupFn)=>{
  const g=mesa(undefined,'the_pale_lantern')
  g.phase=2;g.players[0].spot=spot;g.players[1].spot=GAZ
  const key=keyOf(tts)
  for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
  g.table.push({id:'enc',key,owner:0,zone:'Mão',side:'front',encounter:spot})
  if(setupFn)setupFn(g)
  return play(g,'story',{id:'enc'})
 }
 // 977200.3 ao mover para outro espaço: inicia teste de Influência e concede 1 aliado no sucesso
 let topAlly
 let gMov=openPlat(977200,g=>{topAlly=g.piles.aliados[0]})
 const dest=gMov.question.destinations.find(d=>d!==spot)
 assert.ok(dest)
 gMov=play(gMov,'answer',{nonce:gMov.question.nonce,value:dest})
 assert.equal(step(gMov)?.op,'test')
 const gAlly=finish(choose(gMov,'test'),true)
 assert.ok(topAlly&&gAlly.table.some(c=>c.owner===0&&c.key===topAlly))

 // 977300.3: permanecer encerra sem teste de Força; mover testa Força (sucesso -> 1 espólio, falha -> 1 dano)
 let g73Stay=openPlat(977300)
 g73Stay=play(g73Stay,'answer',{nonce:g73Stay.question.nonce,value:spot})
 assert.equal(g73Stay.story,null)
 assert.equal(g73Stay.players[0].stats.Espólios,0)
 let g73Mov=openPlat(977300)
 g73Mov=play(g73Mov,'answer',{nonce:g73Mov.question.nonce,value:g73Mov.question.destinations.find(d=>d!==spot)})
 assert.equal(step(g73Mov)?.op,'test')
 assert.equal(finish(choose(g73Mov,'test'),true).players[0].stats.Espólios,1)
 assert.equal(finish(choose(g73Mov,'test'),false).players[0].stats.Vida,g73Mov.players[0].stats.Vida-1)

 // Plataforma bloqueada por monstro engajado (952400): sem movimento e sem teste em 977200.3
 const gBlocked=openPlat(977200,g=>{monster(g,952400,{spot,engaged:0})})
 assert.equal(gBlocked.question,null)
 assert.equal(gBlocked.story,null)

 // 977000.3: cura opcional após sucesso em Conhecimento
 let g70=openPlat(977000,g=>{g.players[0].stats.Vida--;hand(g,565707,0,{damage:1})})
 g70=play(g70,'answer',{nonce:g70.question.nonce,value:spot})
 g70=finish(choose(g70,'test'),true)
 assert.equal(step(g70)?.op,'heal')
 assert.ok(offers(g70).includes('skip'))
 const g70Skip=choose(g70,'skip')
 assert.equal(g70Skip.players[0].stats.Vida,g70.players[0].stats.Vida)
 assert.equal(g70Skip.table.find(c=>c.id==='mao-565707').damage,1)
})
test('Lote 30 · mesma Grace sob controle do parceiro fica indisponível',()=>{
 const g=open(30)
 g.table.find(c=>c.id==='mao-565707').owner=1
 const h=finish(choose(g,'test'))
 assert.ok(!offers(h).includes('mao-565707'))
 assert.throws(()=>choose(h,'mao-565707'))
})
test('Lote 32 · pagar pelo livro não abre compra adicional',()=>{
 const g=choose(open(32),'pay')
 assert.notEqual(step(g)?.op,'shop')
 assert.equal(g.players[0].stats.Espólios,1)
})
test('Lote 32 · 990700.3, 990703.3 e 40317.3 · sem vitrine indevida e oferta do 1º feitiço',()=>{
 // 990700.3: pagar $2 dá 1 espólio + 1 pista e encerra; recusar preserva $3
 const gBook=open(32)
 const skipped=choose(gBook,'skip')
 assert.equal(skipped.players[0].stats.Dinheiro,3)
 assert.equal(skipped.players[0].stats.Espólios,0)
 assert.equal(skipped.players[0].stats.Pistas,0)
 const paid=choose(gBook,'pay')
 assert.equal(paid.story,null)
 assert.equal(paid.players[0].stats.Dinheiro,1)
 assert.equal(paid.players[0].stats.Espólios,1)
 assert.equal(paid.players[0].stats.Pistas,1)

 // 990703.3: concede 1 espólio sem abrir vitrine, depois oferece Maculado por 1 pista
 const openScenCard=(tts,sc,spot,setupFn)=>{
  const g=mesa(undefined,sc)
  g.phase=2;g.players[0].spot=spot
  const nb=catalog.scenarios[sc].map.spots[spot]?.[2]
  if(nb)g.tokens.push({id:'clue',type:'Pista',spot:nb})
  const poolList=[...(scenarioPools[sc].eventos||[]),...(scenarioPools[sc].setAsideEvents||[]),...Object.values(scenarioPools[sc].setAsideEventGroups||{}).flat()]
  const realKey=poolList.find(k=>k.endsWith('-'+tts))||keyOf(tts)
  for(const pile of Object.values(g.piles)){const j=pile.indexOf(realKey);if(j>=0)pile.splice(j,1)}
  g.table.push({id:'enc',key:realKey,owner:0,zone:'Mão',side:'front',encounter:spot})
  if(setupFn)setupFn(g)
  return play(g,'story',{id:'enc'})
 }
 let topMac
 const gPhotos=openScenCard(990703,'dreams_of_rlyeh','Botica de Curiosidades do Neil',g=>{topMac=g.piles.maculados[0]})
 assert.equal(gPhotos.players[0].stats.Espólios,1)
 assert.equal(step(gPhotos)?.op,'pay')
 assert.notEqual(step(gPhotos)?.op,'shop')
 const gPhotosSkip=choose(gPhotos,'skip')
 assert.equal(gPhotosSkip.players[0].stats.Espólios,1)
 assert.equal(gPhotosSkip.players[0].stats.Pistas,0)
 assert.ok(!gPhotosSkip.table.some(c=>c.owner===0&&c.key===topMac))
 const gPhotosPay=choose(gPhotos,'pay')
 assert.equal(gPhotosPay.players[0].stats.Pistas,1)
 assert.ok(topMac&&gPhotosPay.table.some(c=>c.owner===0&&c.key===topMac))

 // 40317.3: revela 1º feitiço do baralho (spellOffer), não vitrine de curiosidades; adquirir dá a pista, recusar devolve ao fundo
 let topSpell
 const gSpell=openScenCard(40317,'veil_of_twilight','A Vedra Botica de Magia',g=>{
  g.players[0].stats.Dinheiro=10
  topSpell=g.piles.feiticos[0]
 })
 assert.equal(step(gSpell)?.op,'spellShop')
 assert.equal(step(gSpell).items.length,1)
 assert.equal(step(gSpell).items[0].id,topSpell)
 const gSpellSkip=choose(gSpell,'skip')
 assert.equal(gSpellSkip.players[0].stats.Pistas,0)
 assert.equal(gSpellSkip.piles.feiticos.at(-1),topSpell)
 const gSpellBuy=play(gSpell,'storyChoice',{ids:[topSpell],expected:gSpell.revision})
 assert.equal(gSpellBuy.players[0].stats.Pistas,1)
 assert.ok(gSpellBuy.table.some(c=>c.owner===0&&c.key===topSpell))
})
test('Lote 33 · aposta de três dados não soma os dois prêmios',()=>{
 const g=open(33)
 assert.equal(choose(g,'skip').players[0].stats.Dinheiro,3)
 const h=choose(g,'pay')
 assert.ok([2,5,9].includes(h.players[0].stats.Dinheiro),'Saldo obtido '+h.players[0].stats.Dinheiro)
})
test('Lote 33 · 65200.3, 99700.3 e 64600.3 · resultados determinísticos sem virar teste',()=>{
 // 65200.3: $3 iniciais - $1 aposta -> distintos ($2), par ($5), trinca ($9); sem virar teste
 for(const [dice,expected] of [[[1,2,3],2],[[4,4,2],5],[[5,5,5],9]]){
  const g=open(33)
  const {result,used}=withHypotheses({dice},()=>choose(g,'pay'))
  assert.equal(result.players[0].stats.Dinheiro,expected)
  assert.equal(result.test,null)
  assert.deepEqual(used.dice,dice)
 }
 const gPoor=open(33);gPoor.players[0].stats.Dinheiro=0
 assert.ok(!offers(gPoor).includes('pay'))
 assert.throws(()=>choose(gPoor,'pay'),/Escolha indisponível/)

 // 99700.3: $3 iniciais - $1 aposta + $1 por dado ímpar em 4 dados
 const prepBella=(tts,cash)=>{
  const g=mesa(undefined,'approach_of_azathoth')
  g.phase=2;g.players[0].spot='La Bella Luna';g.players[0].stats.Dinheiro=cash
  const key=keyOf(tts)
  for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
  g.table.push({id:'enc',key,owner:0,zone:'Mão',side:'front',encounter:'La Bella Luna'})
  return g
 }
 const openBella=(tts,cash)=>play(prepBella(tts,cash),'story',{id:'enc'})
 for(const [dice,expected] of [[[1,1,2,5],5],[[2,4,6,2],2],[[1,3,5,3],6]]){
  const g997=openBella(99700,3)
  const {result,used}=withHypotheses({dice},()=>choose(g997,'pay'))
  assert.equal(result.players[0].stats.Dinheiro,expected)
  assert.deepEqual(used.dice,dice)
 }
 assert.equal(choose(openBella(99700,3),'skip').players[0].stats.Dinheiro,3)

 // 64600.3: descarte obrigatório de $2 -> se integral, rola 1 dado e ganha $d; se parcial ($1), zera e não rola
 const g646Ok=prepBella(64600,3)
 const {result:r646Ok,used:u646Ok}=withHypotheses({dice:[5]},()=>play(g646Ok,'story',{id:'enc'}))
 assert.equal(r646Ok.players[0].stats.Dinheiro,6)
 assert.deepEqual(u646Ok.dice,[5])
 const g646Short=prepBella(64600,1)
 const {result:r646Short,used:u646Short}=withHypotheses({dice:[]},()=>play(g646Short,'story',{id:'enc'}))
 assert.equal(r646Short.players[0].stats.Dinheiro,0)
 assert.deepEqual(u646Short.dice,[])
})
for(const id of [35,36])test('Lote '+id+' · revelar feitiços sem busca por traço',()=>{
 const [o]=refs.get(id).steps
 assert.equal(o.op,'spellOffer')
 assert.equal(o.count,id===35?1:3)
})
function partner(fatigued){
 const g=mesa('minh-thi-phan')
 g.turn=1;g.players[1].spot=EST;g.players[1].stats.Pistas=1
 g.players[1].focus=['Força']
 if(fatigued)g.players[1].mood='Fatigado'
 g.tokens.push({id:'c',type:'Pista',spot:'zona_norte'})
 return play(g,'guided',{name:'Analisar'},1)
}
const minh=g=>play(g,'activate',{id:'hero:minh-thi-phan',indices:[0]})
test('Lote 57 · Minh não cobra concentração de outro investigador',()=>{
 const g=partner(false)
 const h=minh(g)
 assert.deepEqual(h.roll.changed,[0])
 assert.deepEqual(h.players[1].focus,['Força'])
 assert.throws(()=>minh(h))
})
test('Lote 57 · Fatigado com um único dado não pode pagar a remoção',()=>{
 const g=partner(true)
 assert.equal(g.roll.dice.length,1)
 assert.equal(view(g,0).talents.find(t=>t.id==='hero:minh-thi-phan').available,false)
 assert.throws(()=>minh(g))
})
test('Lote 57 · Minh, Carson, Fatigado de quem testa e +1 da Faca de Chefe de Cozinha',()=>{
 // Parceiro Fatigado com 4 dados e 2 pistas na vizinhança: exige drops distinto de indices e reduz para 3 dados
 const g4=partner(true)
 g4.tokens.push({id:'c2',type:'Pista',spot:'zona_norte'})
 g4.roll.dice=[1,2,3,4]
 assert.equal(view(g4,0).talents.find(t=>t.id==='hero:minh-thi-phan').available,true)
 assert.throws(()=>play(g4,'activate',{id:'hero:minh-thi-phan',indices:[0,1]}),/remover/)
 assert.throws(()=>play(g4,'activate',{id:'hero:minh-thi-phan',indices:[0,1],drops:[1]}),/remover/)
 const {result:r4,used:u4}=withHypotheses({dice:[6,5]},()=>play(g4,'activate',{id:'hero:minh-thi-phan',indices:[0,1],drops:[3]}))
 assert.deepEqual(r4.roll.dice,[6,5,3])
 assert.deepEqual(r4.roll.changed,[0,1])
 assert.deepEqual(u4.dice,[6,5])

 // Só Minh Fatigada, parceiro não Fatigado (1 dado): nenhum dado removido
 const gMinhFat=partner(false)
 gMinhFat.players[0].mood='Fatigado'
 assert.equal(gMinhFat.roll.dice.length,1)
 assert.equal(view(gMinhFat,0).talents.find(t=>t.id==='hero:minh-thi-phan').available,true)
 const {result:rMF}=withHypotheses({dice:[6]},()=>minh(gMinhFat))
 assert.deepEqual(rMF.roll.dice,[6])

 // Minh Fatigada no próprio teste: 1 dado bloqueado; 3 dados exige drops e deixa 2 dados
 let gSelf=mesa('minh-thi-phan')
 gSelf.players[0].mood='Fatigado'
 gSelf.players[0].stats.Pistas=1
 gSelf.tokens.push({id:'c1',type:'Pista',spot:'zona_norte'})
 gSelf=play(gSelf,'guided',{name:'Analisar'})
 gSelf.roll.dice=[2]
 assert.equal(view(gSelf,0).talents.find(t=>t.id==='hero:minh-thi-phan').available,false)
 assert.throws(()=>minh(gSelf))
 gSelf.roll.dice=[2,3,4]
 assert.throws(()=>play(gSelf,'activate',{id:'hero:minh-thi-phan',indices:[0]}),/remover/)
 const {result:rSelf}=withHypotheses({dice:[5]},()=>play(gSelf,'activate',{id:'hero:minh-thi-phan',indices:[0],drops:[2]}))
 assert.deepEqual(rSelf.roll.dice,[5,3])

 // Zoey ataca com Faca de Chefe de Cozinha: rerrolagem via Minh soma +1 (4 -> 5 sucesso)
 let gKnife=mesa('minh-thi-phan')
 gKnife.players[1].hero='zoey-samaras'
 gKnife.players[1].assets=['Faca de Chefe de Cozinha']
 gKnife.players[1].spot=EST
 gKnife.turn=1
 gKnife.tokens.push({id:'ck',type:'Pista',spot:'zona_norte'})
 monster(gKnife,952400,{spot:EST,engaged:1})
 gKnife=play(gKnife,'guided',{name:'Atacar',id:'m1'},1)
 assert.ok(gKnife.liveRoll.selected.includes('base:Faca de Chefe de Cozinha'))
 gKnife.roll.dice=[1,1,1]
 const {result:rKnife}=withHypotheses({dice:[4]},()=>play(gKnife,'activate',{id:'hero:minh-thi-phan',indices:[0]}))
 assert.equal(rKnife.roll.dice[0],5)
 assert.equal(rKnife.roll.hits,1)

 // Carson ajudando parceiro Fatigado: 1 dado bloqueado; 2 dados remove 1 e recupera 1 de sanidade
 let gCar=mesa('carson-sinclair')
 gCar.players[0].focus=['Força']
 gCar.players[0].stats.Sanidade--
 gCar.turn=1;gCar.players[1].stats.Pistas=1;gCar.players[1].mood='Fatigado'
 gCar=play(gCar,'guided',{name:'Analisar'},1)
 assert.equal(gCar.roll.dice.length,1)
 assert.equal(view(gCar,0).talents.find(t=>t.id==='hero:carson-sinclair').available,false)
 assert.throws(()=>play(gCar,'activate',{id:'hero:carson-sinclair',cost:'Força',indices:[0]}))
 gCar.roll.dice=[2,3]
 assert.throws(()=>play(gCar,'activate',{id:'hero:carson-sinclair',cost:'Força',indices:[0]}),/remover/)
 const {result:rCar}=withHypotheses({dice:[6]},()=>play(gCar,'activate',{id:'hero:carson-sinclair',cost:'Força',indices:[0],drops:[1]}))
 assert.deepEqual(rCar.roll.dice,[6])
 assert.deepEqual(rCar.players[0].focus,[])
 assert.equal(rCar.players[0].stats.Sanidade,gCar.players[0].stats.Sanidade+1)
})
const analyse=g=>finish(play(g,'guided',{name:'Analisar'}))
for(const id of [64,109])test('Lote 60 · analisar com #'+id+' não faz surgir pista',()=>{
 const sc=id===64?'tyrants_of_ruin':'dreams_of_rlyeh'
 const g=codex(mesa(undefined,sc),id)
 const spot=id===64?'Hospedaria Gilman':'Pensão da Ma'
 g.players[0].spot=spot;g.players[0].stats.Pistas=1
 if(id===109)monster(g,590934,{engaged:null,spot:catalog.scenarios[sc].map.adjacent[spot][0]})
 const h=analyse(g)
 assert.deepEqual(h.piles.eventos,g.piles.eventos)
 assert.equal(h.players[0].stats.Pistas,0)
 assert.equal(h.track.Pistas,0)
 if(id===64)assert.equal(pick(h,/^sheet/).track.Pistas,1)
 else assert.equal(h.table.find(c=>c.id==='m1').damage,4)
})
test('Lote 61 · Turan após análise de ação e de efeito fora de ação',()=>{
 for(const action of [true,false]){
  const g=doom(hand(mesa(),51300))
  g.players[0].stats.Pistas=1
  if(!action)g.steps=[{type:'effects',i:0,batch:[{title:'Madrugar',source:'Madrugar',result:'early',optional:true,frequency:'always'}]}]
  const h=action?analyse(g):pick(play(g,'notes',{text:'Ensaio'}),/^analyse/)
  assert.equal(h.track.Pistas,1)
  assert.deepEqual(h.piles.eventos,g.piles.eventos)
  const offer=view(h,0).opportunities.find(o=>/Turan/.test(o.name))
  assert.ok(offer)
  const x=play(h,'opportunity',{key:offer.key,value:offer.options[0][0],expected:h.revision})
  assert.equal(x.tokens.filter(t=>t.type==='Perdição').length,0)
 }
})
test('Lote 62 · Daniela reage à coleta concedida, não a dinheiro avulso',()=>{
 const g=mesa('marie-lambeau')
 g.players[1].hero='daniela-reyes'
 const h=play(g,'stat',{player:1,key:'Dinheiro',delta:1})
 assert.ok(!h.question)
 const collect=(x,i)=>play(x,'action',{name:'Coletar recursos'},i)
 const x=collect(pick(collect(g,0),/^1 /),1)
 assert.equal(x.question.seat,1)
 assert.match(x.question.title,/Amor pelo Trabalho/)
 assert.deepEqual(pick(x,/Força/).players[1].focus,['Força'])
})
test('Lote 63 · quarta perdição deve ser desviada após a terceira',()=>{
 let g=hand(mesa('diana-stanley','bound_to_serve'),90400)
 g.players[0].spot='A Casa da Bruxa';g.players[1].spot='Cemitério'
 g.tokens=['Armazém','Armazém','A Casa da Bruxa','A Casa da Bruxa'].map((spot,i)=>({id:'d'+i,type:'Perdição',spot}))
 const before=g.track.Perdição
 g=pick(pick(play(g,'action',{name:'Coletar recursos'}),/Armazém/),/^A Casa da Bruxa/)
 assert.equal(g.tokens.filter(t=>t.type==='Anomalia'&&t.spot==='french_hill').length,1)
 assert.equal(g.track.Perdição,before+1)
})
test('Lote 64 · David cria anomalia e recupera horror, sem alocação',()=>{
 const g=doom(hand(mesa(),90000,0,{horror:2}),2)
 const h=play(g,'next')
 assert.match(h.question.title,/Renfield/)
 const yes=pick(h,/Colocar/)
 assert.ok(yes.tokens.some(t=>t.type==='Anomalia'))
 assert.equal(yes.table.find(c=>c.id==='mao-90000').horror,0)
 const no=pick(h,/Passar/)
 assert.equal(no.table.find(c=>c.id==='mao-90000').horror,2)
 assert.equal(no.tokens.length,2)
})
test('Lote 08 · Delilah é aliada para a cura do próprio controlador',()=>{
 const g=hand(mesa(),36900,0,{horror:1})
 g.phase=2;g.players[0].spot='Manicômio de Arkham'
 hand(g,60300,0,{encounter:g.players[0].spot})
 const h=play(g,'story',{id:'mao-60300'})
 assert.ok(offers(h).includes('mao-36900'))
 assert.equal(choose(h,'mao-36900').table.find(c=>c.id==='mao-36900').horror,0)
})
for(const n of [970100,970300]){
 test('Lote 11 · '+n+'.1 não permite ignorar a aliada elegível',()=>{
  let g=hand(mesa(undefined,'ithaquas_children'),565707)
  const key=g.piles.terrores.find(k=>k.endsWith('-'+n))
  assert.ok(key)
  g.piles.terrores=g.piles.terrores.filter(k=>k!==key)
  g.phase=2
  g.table.push({id:'T',owner:0,key,zone:'Mão',encounter:EST,terrorNb:'zona_norte',encounterTerror:0,side:'back'})
  g=play(g,'story',{id:'T'})
  if(n===970100)g=finish(choose(g,'test'),false)
  if(g.question?.type==='harm')assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,rows:[]}))
  else assert.ok(g.question||!g.table.some(c=>c.id==='mao-565707'))
 })
}
test('Lote 11 · 970100.1, 970300.1 e 970500.2 · capacidade, escopo e alocação obrigatória em aliados',()=>{
 const openFrozen=(tts,n,setupFn)=>{
  let g=mesa(undefined,'ithaquas_children')
  const key=g.piles.terrores.find(k=>k.endsWith('-'+tts))
  assert.ok(key)
  g.piles.terrores=g.piles.terrores.filter(k=>k!==key)
  g.phase=2
  g.table.push({id:'T',owner:0,key,zone:'Mão',encounter:EST,terrorNb:'zona_norte',encounterTerror:n,side:'back'})
  if(setupFn)setupFn(g)
  return play(g,'story',{id:'T'})
 }
 // 970100.1 sem aliado próprio (mesmo com aliado do parceiro no mesmo espaço): ignora sem ferir o investigador nem o parceiro
 let gNoAlly=openFrozen(970100,0,g=>{
  g.players[1].spot=EST
  hand(g,565702,1)
 })
 const hpBefore=gNoAlly.players[0].stats.Vida
 gNoAlly=finish(choose(gNoAlly,'test'),false)
 assert.equal(gNoAlly.players[0].stats.Vida,hpBefore)
 assert.equal(gNoAlly.table.find(c=>c.id==='mao-565702').damage||0,0)

 // 970100.1 com dois aliados próprios (Grace + Delilah): exige escolher entre os próprios, sem pular
 let gTwo=openFrozen(970100,0,g=>{hand(g,565707,0);hand(g,36900,0)})
 gTwo=finish(choose(gTwo,'test'),false)
 assert.equal(gTwo.question?.type,'pick')
 assert.deepEqual(gTwo.question.options.map(o=>o[0]).sort(),['0:mao-36900','0:mao-565707'])
 assert.throws(()=>play(gTwo,'answer',{nonce:gTwo.question.nonce,value:'skip'}))
 const gPicked=play(gTwo,'answer',{nonce:gTwo.question.nonce,value:'0:mao-36900'})
 assert.equal(gPicked.table.find(c=>c.id==='mao-36900')?.damage,2)
 assert.ok(gPicked.table.some(c=>c.id==='mao-565707'&&(c.damage||0)===0))
 assert.equal(gPicked.players[0].stats.Vida,gTwo.players[0].stats.Vida)
 const gPickedGrace=play(gTwo,'answer',{nonce:gTwo.question.nonce,value:'0:mao-565707'})
 assert.ok(!gPickedGrace.table.some(c=>c.id==='mao-565707'))
 assert.equal(gPickedGrace.table.find(c=>c.id==='mao-36900')?.damage||0,0)

 // 970300.1 com Grace (2/2) + Casaco de Couro: exige dano E horror em aliado conforme face EN 50800
 let g9703=openFrozen(970300,0,g=>{hand(g,565707,0);g.players[0].assets.push('Casaco de Couro')})
 assert.equal(g9703.question?.type,'harm')
 assert.equal(g9703.question.mustAlly,true)
 assert.throws(()=>play(g9703,'answer',{nonce:g9703.question.nonce,rows:[]}))
 assert.throws(()=>play(g9703,'answer',{nonce:g9703.question.nonce,rows:[{id:'mao-565707',damage:1,horror:0}]}))
 assert.throws(()=>play(g9703,'answer',{nonce:g9703.question.nonce,rows:[{id:'mao-565707',damage:0,horror:1}]}))
 assert.throws(()=>play(g9703,'answer',{nonce:g9703.question.nonce,rows:[{id:'base:Casaco de Couro',damage:1,horror:0},{id:'mao-565707',damage:0,horror:1}]}))
 const g9703Ok=play(g9703,'answer',{nonce:g9703.question.nonce,rows:[{id:'mao-565707',damage:1,horror:1}]})
 assert.equal(g9703Ok.players[0].stats.Vida,g9703.players[0].stats.Vida)
 assert.equal(g9703Ok.players[0].stats.Sanidade,g9703.players[0].stats.Sanidade)
 assert.equal(g9703Ok.table.find(c=>c.id==='mao-565707').damage,1)
 assert.equal(g9703Ok.table.find(c=>c.id==='mao-565707').horror,1)

 // 970300.1 com capacidade parcial (aliado sem vida, só sanidade 91700): exige horror no aliado e permite dano no investigador
 const gPart=openFrozen(970300,0,g=>{hand(g,91700,0)})
 assert.equal(gPart.question?.type,'harm')
 assert.throws(()=>play(gPart,'answer',{nonce:gPart.question.nonce,rows:[]}))
 const gPartOk=play(gPart,'answer',{nonce:gPart.question.nonce,rows:[{id:'mao-91700',damage:0,horror:1}]})
 assert.equal(gPartOk.players[0].stats.Vida,gPart.players[0].stats.Vida-1)
 assert.equal(gPartOk.players[0].stats.Sanidade,gPart.players[0].stats.Sanidade)
 assert.equal(gPartOk.table.find(c=>c.id==='mao-91700').horror,1)

 // 970300.1 sem aliado: investigador sofre 1 dano e 1 horror normalmente
 const g9703Empty=openFrozen(970300,0)
 assert.equal(g9703Empty.players[0].stats.Vida,mesa(undefined,'ithaquas_children').players[0].stats.Vida-1)
 assert.equal(g9703Empty.players[0].stats.Sanidade,mesa(undefined,'ithaquas_children').players[0].stats.Sanidade-1)

 // 970500.2 ("Um aliado no seu espaço sofre dois danos"): inclui aliado de parceiro no mesmo espaço, exclui de outro espaço
 const gSpace=openFrozen(970500,3,g=>{g.players[1].spot=EST;hand(g,565702,1)})
 assert.ok(!gSpace.table.some(c=>c.id==='mao-565702'))
 assert.equal(gSpace.players[0].stats.Vida,mesa(undefined,'ithaquas_children').players[0].stats.Vida)
 const gFar=openFrozen(970500,3,g=>{g.players[1].spot=GAZ;hand(g,565702,1)})
 assert.equal(gFar.table.find(c=>c.id==='mao-565702')?.damage||0,0)
 assert.equal(gFar.players[0].stats.Vida,mesa(undefined,'ithaquas_children').players[0].stats.Vida)
})
test('Lote 14 · Passagem Selvagem primeiro, depois Conhecimento e cura',()=>{
 const [move,test]=refs.get(14).steps
 assert.equal(move.op,'travelMove')
 assert.equal(test.skill,'Conhecimento')
 assert.deepEqual(test.pass,[{op:'heal',life:1,mind:1}])
})
test('Lote 16 · recusar atraso na estrada conserva o surgimento',()=>{
 const [move,pay]=refs.get(16).steps
 assert.equal(move.op,'travelMove')
 assert.equal(pay.cost,'Atraso')
 assert.equal(pay.fail[0].action,'spawn')
})
test('Lote 17 · balsa antes da escolha, cura em ambos os caminhos',()=>{
 const [move,pay]=refs.get(17).steps
 assert.equal(move.op,'travelMove')
 assert.equal(pay.alternative,'Influência')
 assert.equal(pay.cost,'Dinheiro')
 assert.deepEqual(pay.pass,pay.then)
 assert.equal(pay.pass[0].mind,2)
})
test('Lote 28 · 54 trechos, contagens e compilação das curas',()=>{
 for(const [titulo,total] of [['Ribeira',4],['Zona Sul',33],['Cidade Alta',17]]){
  const list=Object.values(cartas).filter(c=>c.tipo==='encontro'&&c.titulo===titulo)
   .flatMap(c=>c.secoes.filter(s=>/recuper/i.test(s.texto_integral)).map(s=>compileSection(c.tts,s,c.secoes)))
  assert.equal(list.length,total)
  for(const plan of list)assert.match(JSON.stringify(plan),/"op":"heal(All)?"/)
 }
})
test('Lote 34 · recusar ou aceitar o atraso antes de exaurir',()=>{
 const [p]=refs.get(34).steps
 assert.equal(p.cost,'Atraso')
 assert.equal(p.then[0].op,'exhaustAny')
 assert.deepEqual(p.fail,[])
})
test('Lote 37 · filactério 78300 deve preservar a busca local de curiosidade',()=>{
 const g=mesa(undefined,'dead_cry_out')
 assert.ok(g.piles.arquivo.includes(keyOf(78300)))
 const h=encounter(g,78300,'Cidade dos Gugs')
 assert.equal(step(h).op,'test')
 assert.match(step(h).title,/Determinação/)
 assert.match(step(finish(choose(h,'test'))).title,/curiosidade/i)
})
test('Lote 37 · os 13 encontros do Arquivo (39 seções), filactério, Antigos e Banquete',()=>{
 const archiveSections=[
  [78300,['Cidade dos Gugs','Vale de Pnath','Criptas de Zin']],
  [78400,['Cidade dos Gugs','Vale de Pnath','Criptas de Zin']],
  [78500,['Cidade dos Gugs','Vale de Pnath','Criptas de Zin']],
  [567100,['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma']],
  [101800,['Jardins de Bayfriar','Funerária Duterte','Loja do Crepúsculo Prateado']],
  [567000,['Docas do Rio','Clube do Tique-Taque','Ilha Não Visitada']],
  [566900,['Caverna Negra','Armazém','Cemitério']],
  [566800,['Morro do Carrasco','Hospital de Sta. Maria','A Vedra Botica de Magia']],
  [980300,['Manicômio de Arkham','Praça da Independência','La Bella Luna']],
  [980200,['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma']],
  [980100,['Caverna Negra','Armazém','Cemitério']],
  [980000,['Morro do Carrasco','Hospital de Sta. Maria','A Vedra Botica de Magia']],
  [979900,['Sociedade Histórica','Pensão da Ma','Igreja Sul']]
 ]
 for(const [tts,spots] of archiveSections)for(const sp of spots)assert.ok(section(tts,sp)?.length,tts+' '+sp)

 // 78300 na Cidade dos Gugs: passar entrega curiosidade do baralho e conclui destruição do filactério uma única vez
 let gHit=encounter(mesa(undefined,'dead_cry_out'),78300,'Cidade dos Gugs')
 gHit=finish(choose(gHit,'test'),true)
 assert.equal(step(gHit).op,'item')
 gHit=choose(gHit,'deck')
 assert.equal(gHit.story,null)
 assert.equal(gHit.scenarioMarkers,1)
 assert.ok(gHit.piles.arquivo.includes(keyOf(78300)))
 assert.ok(gHit.table.some(c=>c.zone==='Códice'&&cards[c.key]?.name==='144'))

 // 78300 na Cidade dos Gugs falhando: ainda destrói o filactério ("Passando ou não")
 const gFail=finish(choose(encounter(mesa(undefined,'dead_cry_out'),78300,'Cidade dos Gugs'),'test'),false)
 assert.equal(gFail.story,null)
 assert.equal(gFail.scenarioMarkers,1)
 assert.ok(gFail.piles.arquivo.includes(keyOf(78300)))

 // 78300 no Vale de Pnath: 2 horrores opcionais por $2; recusar preserva e devolve ao topo do Mundo Subterrâneo
 const gMiss=encounter(mesa(undefined,'dead_cry_out'),78300,'Vale de Pnath')
 assert.equal(step(gMiss).op,'pay')
 const gMissSkip=choose(gMiss,'skip')
 assert.equal(gMissSkip.story,null)
 assert.equal(gMissSkip.scenarioMarkers||0,0)
 assert.equal(gMissSkip.piles.underworld[0],keyOf(78300))

 // 567100 (#161): Delegacia testa somente Influência (face EN/PT); Bar do Hibb tem cura opcional
 const g161Pol=encounter(mesa(undefined,'key_and_the_gate'),567100,'Delegacia de Polícia')
 assert.equal(step(g161Pol).op,'test')
 assert.match(step(g161Pol).title,/Influência/)
 const g161BarBase=mesa(undefined,'key_and_the_gate')
 g161BarBase.players[0].stats.Sanidade--
 const g161Bar=encounter(g161BarBase,567100,'Bar do Hibb')
 assert.equal(step(g161Bar).op,'heal')
 assert.ok(offers(g161Bar).includes('skip'))
 const g161BarAfterSkip=choose(g161Bar,'skip')
 assert.equal(step(g161BarAfterSkip).op,'test')
 assert.match(step(g161BarAfterSkip).title,/Determinação/)

 // 101800 (#162) Funerária Duterte: gastar 1 espólio e poder recusar remover perdição; depois arquiva e conta Antigo
 const g162Base=mesa(undefined,'key_and_the_gate')
 g162Base.players[0].stats.Espólios=1
 g162Base.tokens.push({id:'d162',type:'Perdição',spot:EST})
 let g162=encounter(g162Base,101800,'Funerária Duterte')
 g162=choose(g162,'pay')
 assert.equal(step(g162).op,'ward')
 assert.ok(offers(g162).includes('skip'))
 const g162Skip=choose(g162,'skip')
 assert.equal(g162Skip.tokens.filter(t=>t.type==='Perdição').length,1)
 assert.equal(g162Skip.scenarioMarkers,1)
 assert.ok(g162Skip.piles.arquivo.includes(keyOf(101800)))

 // 980000 (#16) A Vedra Botica de Magia: oferta de 3 feitiços por $3 ANTES de fazer aparecer Ruth Turner
 const g16Base=mesa(undefined,'feast_for_umordhoth')
 const top3=g16Base.piles.feiticos.slice(0,3)
 const g16=encounter(g16Base,980000,'A Vedra Botica de Magia')
 assert.equal(step(g16).op,'spellOffer')
 assert.equal(step(g16).revealedSpells.length,3)
 assert.ok(!view(g16,0).table.some(c=>c.zone==='Mapa'&&/Ruth/.test(c.name||'')))
 const g16Buy=choose(g16,top3[0])
 assert.equal(g16Buy.players[0].stats.Dinheiro,0)
 assert.ok(g16Buy.table.some(c=>c.owner===0&&c.key===top3[0]))
 assert.deepEqual(g16Buy.piles.feiticos.slice(-2),top3.slice(1))
 assert.ok(view(g16Buy,0).table.some(c=>c.zone==='Mapa'&&c.spot==='Hospital de Sta. Maria'&&/Ruth/.test(c.name||'')))
 assert.ok(g16Buy.piles.arquivo.includes(keyOf(980000)))
 // Recusar a oferta em 980000.3 devolve os 3 feitiços ao fundo e ainda faz aparecer Ruth Turner
 const g16Skip=choose(g16,'skip')
 assert.equal(g16Skip.players[0].stats.Dinheiro,3)
 assert.deepEqual(g16Skip.piles.feiticos.slice(-3),top3)
 assert.ok(view(g16Skip,0).table.some(c=>c.zone==='Mapa'&&c.spot==='Hospital de Sta. Maria'&&/Ruth/.test(c.name||'')))
 assert.ok(g16Skip.piles.arquivo.includes(keyOf(980000)))
})
function relics(){
 const g=codex(mesa(undefined,'tyrants_of_ruin'),65)
 for(const id of [68,69]){
  codex(g,id)
  Object.assign(g.table.at(-1),{owner:0,zone:'Mão'})
 }
 g.scenarioState.relicsRevealed=2
 return g
}
const summon=(g,epic)=>play(g,'chapter',{step:'tyrants65Choose',epic,player:0})
const inCodex=(g,n)=>g.table.some(c=>c.zone==='Códice'&&cards[c.key].name===String(n))
test('Lote 38 · #65 não permite invocar ambos na mesma resolução',()=>{
 const h=summon(relics(),74)
 assert.ok(inCodex(h,66))
 assert.throws(()=>summon(h,75))
})
test('Lote 38 · #65 bloqueia devolução após escolha, usa relíquias coletivas e aceita relíquia de qualquer investigador',()=>{
 // Após escolher #74 ou #75, nem segunda invocação nem devolução são permitidas
 const h74=summon(relics(),74)
 assert.equal(view(h74,0).scenarioState.tyrants65Chosen,74)
 assert.throws(()=>play(h74,'chapter',{step:'tyrants65Return'}))
 const h75=summon(relics(),75)
 assert.ok(inCodex(h75,67))
 assert.throws(()=>summon(h75,74))
 assert.throws(()=>play(h75,'chapter',{step:'tyrants65Return'}))

 // Devolução consulta posse coletiva (< 3), não o contador histórico relicsRevealed
 const g3=relics()
 codex(g3,70);Object.assign(g3.table.at(-1),{owner:1,zone:'Mão'})
 g3.scenarioState.relicsRevealed=3
 assert.equal(view(g3,0).scenarioState.relicsOwned,3)
 assert.throws(()=>play(g3,'chapter',{step:'tyrants65Return'}))
 // Descartando #68, restam 2 em posse mesmo com relicsRevealed=3 -> devolução permitida
 g3.table=g3.table.filter(c=>cards[c.key]?.name!=='68')
 assert.equal(view(g3,0).scenarioState.relicsOwned,2)
 const gRet=play(g3,'chapter',{step:'tyrants65Return'})
 assert.ok(!inCodex(gRet,65))

 // Qualquer investigador pode descartar uma relíquia (só assento 1 possui #69 na vez do assento 0)
 const gOther=codex(mesa(undefined,'tyrants_of_ruin'),65)
 codex(gOther,69);Object.assign(gOther.table.at(-1),{owner:1,zone:'Mão'})
 const gSummoned=play(gOther,'chapter',{step:'tyrants65Choose',epic:74,relic:'69'})
 assert.ok(inCodex(gSummoned,66))
 assert.ok(!gSummoned.table.some(c=>c.owner===1&&cards[c.key]?.name==='69'))
 assert.ok(gSummoned.piles.arquivo.some(k=>cards[k]?.name==='69'))
})
for(const [n,epic,other] of [[66,74,75],[67,75,74]]){
 test('Lote 38 · Acerto vira #'+n+' e invoca o outro épico apenas uma vez',()=>{
  let g=summon(relics(),epic)
  assert.ok(inCodex(g,n))
  g.track.Pistas=20
  g=play(g,'chapter',{step:'tyrantsDamageEpic',clues:20})
  g.bag=[5];g.phase=3
  g=play(g,'myth')
  if(g.question)g=pick(g,new RegExp(String(n)))
  assert.equal(g.table.find(c=>c.zone==='Códice'&&cards[c.key].name===String(n)).side,'back')
  assert.equal(g.table.filter(c=>c.zone==='Mapa'&&cards[c.key].name===String(other)).length,1)
 })
}
test('Lote 40 · Benção Sombria modifica o Pacto do mesmo controlador',()=>{
 const g=hand(hand(mesa(),565616),589801,0,{side:'back'})
 g.phase=3;g.bag=[5]
 const h=play(g,'myth')
 assert.match(h.question.title,/Pacto/)
 assert.match(h.question.options[0][1],/2 dados/)
})
test('Lote 41 · surgir pista é diferente de recebê-la',()=>{
 const first=k=>compileSection(k,cartas[k].secoes[1],cartas[k].secoes)[0].op
 assert.equal(first(35100),'spawnClue')
 assert.equal(first(50500),'clue')
})
for(const [id,n,engaged] of [[46,955100,null],[47,952300,0]]){
 test('Lote '+id+' · Discreta, '+n,()=>{
  const g=monster(mesa('wendy-adams'),n,{engaged:null,spot:GAZ})
  g.players[0].assets=['Discreta']
  const h=play(g,'guided',{name:'Mover',spot:GAZ})
  assert.equal(h.table.find(c=>c.id==='m1').engaged,engaged)
 })
}
test('Lote 48 · Algemas após dano ao humano, sem segundo ataque',()=>{
 const g=monster(mesa(),952900)
 g.players[0].assets=['Algemas']
 const hit=play(faces(play(g,'guided',{name:'Atacar',id:'m1'}),6,1),'resolve')
 assert.equal(hit.table.find(c=>c.id==='m1').damage,1)
 const h=play(hit,'activate',{id:'base:Algemas'})
 assert.ok(!h.table.some(c=>c.id==='m1'))
 assert.deepEqual(h.players[0].used,['Atacar'])
})
test('Lote 51 · Crucifixo de Zoey mata fora do ataque sem espólio',()=>{
 const g=monster(mesa('zoey-samaras'),952500,{damage:2,spot:GAZ,engaged:null})
 g.players[1].spot=EST
 g.players[0].assets=['Crucifixo da Zoey']
 const h=play(g,'guided',{name:'Mover',spot:GAZ})
 const x=finish(pick(h,/^yes /))
 assert.ok(!x.table.some(c=>c.id==='m1'))
 assert.equal(x.players[0].stats.Espólios,0)
})
test('Lote 54 · Diana, controle com duas e três perdições e escassez de faces',()=>{
 for(const count of [2,3]){
  const g=doom(mesa('diana-stanley'),count)
  g.players[0].assets=['Conhecimento Obscuro']
  const roll=play(g,'guided',{name:'Defender'})
  const id=view(roll,0).resources.find(r=>r.name==='Conhecimento Obscuro').id
  const activate=(dice,indices)=>play(faces(roll,...dice),'activate',{id,indices})
  const target=Array.from({length:count},(_,i)=>i)
  assert.throws(()=>activate([4,4,2,2],target.slice(1)),/quantidade de dados/)
  assert.throws(()=>activate([4,6,6,6],target),/Menos dados elegíveis/)
  assert.deepEqual(activate([4,4,2,2],target).roll.dice,[5,5,count===3?3:2,2])
 }
})
test('Lote 55 · Ás de Espadas após gastar foco, sem disparar por pista',()=>{
 for(const cost of ['Pistas','Força']){
  const g=mesa()
  const p=g.players[0]
  p.assets=['Ás de Espadas'];p.stats.Pistas=1;p.stats.Sanidade--;p.focus=['Força']
  const h=play(play(g,'guided',{name:'Analisar'}),'reroll',{cost,index:0})
  const x=finish(h,false)
  const ace=view(x,0).resources.find(r=>r.name==='Ás de Espadas')
  assert.equal(ace.available,cost==='Força')
  if(ace.available)assert.equal(play(x,'activate',{id:ace.id}).players[0].stats.Sanidade,p.stats.Sanidade+1)
 }
})
test('Lote 56 · Olhar de Innsmouth após o saque fica para o próximo Acerto',()=>{
 const g=hand(mesa(),589801,0,{side:'back'})
 g.phase=3;g.bag=[5,5]
 const h=play(g,'myth')
 assert.match(h.question.title,/Pacto/)
 hand(h,565613)
 const x=pick(h,/manual/)
 assert.ok(!x.question)
 assert.ok(play(x,'myth').question.options.some(o=>/Olhar/.test(o[1])))
})
