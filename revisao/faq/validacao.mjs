// Diagnóstico de conformidade. Asserções expressam a regra esperada.
// Fora da descoberta automática de testes para manter as divergências visíveis separadamente.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mesa,hand,monster,play,myth,view,image,cards,doom,keyOf,pick,preview,encounter,choose,EST,GAZ,codex,faces,step} from './mesa.mjs'

const indice=JSON.parse(readFileSync('private/revisao/ahb-i18n.json'))
const temas=new Set()
function caso(id,nome,fn){
  const regra=indice.regras[id]
  assert.ok(regra?.somente_faq_en,id)
  temas.add(id)
  test(id+' · '+nome,fn)
}
const TIR='tyrants_of_ruin', PORTO='dreams_of_rlyeh', CORDA='O Corda e Âncora', BOT='Botica de Curiosidades'
const mover=(g,spot)=>play(g,'guided',{name:'Mover',spot})
const atacar=(g,i=0)=>play(g,'guided',{name:'Atacar',id:'m1'},i)
const m1=g=>g.table.find(c=>c.id==='m1')
const vazio=g=>{g.discards.eventos=g.piles.eventos.splice(0);return g}
const curar=(id,vazioInicial=false)=>{
 let g=mesa('jenny-barnes',PORTO)
 assert.ok(g.piles.harbor.includes(keyOf(id)))
 g.players[1].spot=CORDA
 for(const p of g.players)p.stats.Sanidade--
 hand(g,565700,0,{horror:1});hand(g,565701,1,{horror:1})
 if(vazioInicial)vazio(g)
 return encounter(g,id,CORDA)
}
const pistas=g=>g.tokens.filter(t=>t.type==='Pista')
for(const [token,tipo] of [[0,'perdição'],[2,'pista'],[4,'explosão']]){
 caso('event.empty',tipo+' sem eventos',()=>{
   const g=vazio(mesa()),orig=[...g.discards.eventos].sort(),antes=g.track.Perdição
   assert.ok(orig.length)
   const h=myth(g,token)
   assert.equal(h.track.Perdição,antes+1)
   assert.deepEqual(h.piles.eventos.toSorted(),orig)
   assert.deepEqual(h.discards.eventos,[])
   assert.deepEqual(h.tokens,g.tokens)
   assert.equal(h.question,null)
 })
}
caso('event.empty','975500.2 · interromper o efeito composto após o esgotamento',()=>{
 const g=curar(975500,true),h=choose(g,'pay')
 assert.equal(h.track.Perdição,g.track.Perdição+1)
 assert.equal(pistas(h).length,0)
 assert.equal(h.piles.eventos.length,g.discards.eventos.length)
 assert.ok(!step(h)?.options?.some(([v])=>v==='self'),'O encontro ainda oferece a cura após falhar o surgimento da pista')
})
caso('monster.visibility','baralho fechado e duas faces públicas de 952400 em jogo',()=>{
 let g=mesa()
 assert.ok(g.piles.monstros.length)
 for(const i of [0,1]){
  assert.equal(view(g,i).piles,undefined)
  assert.throws(()=>image(g,i,{id:g.piles.monstros[0]}))
 }
 monster(g,952400,{engaged:null})
 const verso=image(g,1,{id:'m1'})
 assert.ok(verso)
 g=play(g,'card',{id:'m1',op:'flip'},1)
 assert.ok(image(g,0,{id:'m1'}))
 assert.notEqual(image(g,0,{id:'m1'}),verso)
 assert.equal(m1(g).engaged,null)
})
caso('monster.visibility','91500 Encoberto preparado e depois engajado',()=>{
 let g=monster(mesa(),91500,{engaged:null})
 const verso=image(g,1,{id:'m1'})
 assert.equal(view(g,1).table.at(-1).monster.attack,undefined)
 assert.throws(()=>play(g,'card',{op:'flip',id:'m1'}))
 g=play(g,'monsterState',{id:'m1',state:'engaged',player:0})
 assert.notEqual(image(g,1,{id:'m1'}),verso)
})
caso('monster.visibility','950400 em jogo · inspecionar a outra face pela ação flip',()=>{
 const g=monster(mesa(),950400,{engaged:null})
 assert.equal(view(g,0).table.at(-1).monster.concealed,false)
 const h=play(g,'card',{id:'m1',op:'flip'})
 assert.notEqual(image(g,1,{id:'m1'}),image(h,1,{id:'m1'}))
})
function acerto(){
 const g=hand(mesa('agnes-baker'),565613)
 g.players[0].focus=['Força']
 g.players[1].counters={Herança:1}
 return myth(g,5)
}
caso('reckoning.queue','ordem, pausa e Pacto adquirido durante a resolução',()=>{
 let g=acerto()
 assert.equal(g.question.options.length,2)
 g=pick(g,/Olhar/)
 assert.match(g.question.title,/Olhar/)
 assert.equal(g.players[1].stats.Dinheiro,3)
 // Injeção isolada durante a pausa, sem reconstruir a lista de efeitos.
 hand(g,589801,1,{side:'back'})
 g=pick(g,/Gastar/)
 assert.deepEqual(g.players[0].focus,[])
 assert.equal(g.players[1].stats.Dinheiro,5)
 assert.equal(g.question,null)
 assert.equal(g.table.find(c=>c.id==='mao-589801').side,'back')
 assert.ok(myth(g,5).question.options.some(o=>o[1].includes('Pacto')))
})
caso('reckoning.queue','Herança primeiro, depois Olhar de Innsmouth',()=>{
 const g=pick(acerto(),/Herança/)
 assert.equal(g.players[1].stats.Dinheiro,5)
 assert.match(g.question.title,/Olhar/)
 assert.equal(pick(g,/Gastar/).players[1].stats.Dinheiro,5)
})
caso('move.engaged','Mover bloqueado e Observador acompanha',()=>{
 const g=monster(mesa(),952400)
 assert.throws(()=>mover(g,GAZ),e=>e.review?.issues.some(x=>/engaj/i.test(x)))
 const h=mover(monster(mesa(),953600),GAZ)
 assert.equal(m1(h).spot,GAZ)
 assert.equal(m1(h).engaged,0)
})
caso('move.engaged','arrastar 952400 engajado sem confirmação',()=>{
 const g=monster(mesa(),952400)
 let h
 try{h=play(g,'move',{id:'m1',spot:GAZ})}catch(e){assert.match(e.message,/engaj/i);return}
 assert.equal(m1(h).spot,EST,'Monstro arrastado sem o investigador e sem aviso')
})
for(const elusivo of [false,true]){
 caso('engage.symmetric',elusivo?'Zoey ataca Elusivo · instante de início':'monstro engaja Zoey ao entrar no espaço',()=>{
  let g=monster(mesa('zoey-samaras'),elusivo?954500:952400,{engaged:null,spot:BOT})
  g.players[0].assets=['Crucifixo da Zoey']
  g=mover(g,BOT)
  if(elusivo){
    assert.equal(m1(g).engaged,null)
    assert.equal(g.question,null)
    g=atacar(g)
  }
  assert.equal(m1(g).engaged,0)
  assert.match(g.question?.title||'',/Crucifixo/,'O gatilho deve ser oferecido ao engajar antes da resolução do ataque')
  g=pick(g,/Passar/)
  assert.doesNotMatch(g.question?.title||'',/Crucifixo/)
 })
}
caso('engage.symmetric','controle · oferta adiada no ataque sem sucesso',()=>{
 let g=monster(mesa('zoey-samaras'),954500,{engaged:null})
 g.players[0].assets=['Crucifixo da Zoey']
 g=atacar(g)
 if(!g.question)g=play(faces(g,...g.roll.dice.map(()=>1)),'resolve')
 assert.match(g.question?.title||'',/Crucifixo/)
 g=pick(g,/Passar/)
 assert.doesNotMatch(g.question?.title||'',/Crucifixo/)
})
caso('engage.symmetric','Mãe Hidra #75 · entrar no Bar do Hibb',()=>{
 let g=codex(mesa('agnes-baker',TIR),75,'back')
 g.players[0].spot='Delegacia de Polícia'
 Object.assign(g.table.at(-1),{zone:'Mapa',spot:'Bar do Hibb',damage:0,exhausted:false,engaged:null})
 g=mover(g,'Bar do Hibb')
 assert.ok(view(g,0).table.find(c=>c.id==='cod75').monster.engagedHere)
 assert.ok(g.test||g.question||g.steps.length,'Engajamento sem o teste de Determinação')
})
caso('engage.symmetric','Byakhee alcança Zoey na fase dos monstros',()=>{
 let g=monster(mesa('zoey-samaras'),952400,{engaged:null,spot:BOT})
 g.players[0].assets=['Crucifixo da Zoey']
 g.phase=1;g.players[1].defeated=true
 g=play(g,'monsters')
 assert.equal(m1(g).engaged,0)
 assert.match(g.question?.title||'',/Crucifixo/,'O ataque não deve preceder a reação de engajamento')
})
caso('engage.symmetric','ataque letal ao Elusivo · não perder oferta do Crucifixo',()=>{
 let g=monster(mesa('zoey-samaras'),954500,{engaged:null})
 g.players[0].assets=['Crucifixo da Zoey']
 g=atacar(g)
 if(!g.question){
  g=play(faces(g,...g.roll.dice.map(()=>6)),'resolve')
  assert.ok(!m1(g))
  if(g.question?.title==='Graça de São Jorge')g=pick(g,/Passar/)
 }
 assert.match(g.question?.title||'',/Crucifixo/,'Oferta ausente durante todo o ataque letal')
})

caso('attack.target','Byakhee e Declan engajados · apenas o alvo modifica a parada',()=>{
 const g=monster(mesa(),952400)
 const dados=id=>preview(g,0,{a:'guided',name:'Atacar',id}).count
 const base=dados('m1')
 assert.equal(base,3)
 monster(g,950400,{id:'m2'})
 assert.equal(dados('m1'),base)
 assert.equal(dados('m2'),base-2)
})
for(const i of [0,1]){
 caso('codex.action','ritual #6 pelo assento '+i,()=>{
  let g=codex(mesa(),6)
  g.turn=i;g.ritualSpot=g.players[i].spot;g.track.Pistas=4
  assert.throws(()=>play(g,'chapter',{step:'ritual'},i),/cinco pistas/)
  g.track.Pistas=5
  g=play(g,'chapter',{step:'ritual'},i)
  assert.equal(g.track.Pistas,0)
  assert.deepEqual(g.players[i].used,['Carta 6'])
  assert.equal(g.table.find(c=>c.id==='cod6').side,'back')
 })
}
caso('rumor.scope','59900 afeta ambos e o segundo pode descartar',()=>{
 let g=mesa()
 g.piles.manchetes.unshift('tts-59900')
 g=play(g,'draw',{deck:'manchetes'})
 assert.equal(g.rumor.kind,'plague')
 assert.deepEqual(g.players.map(p=>p.stats.Vida),[6,7])
 g=myth(g,5);assert.equal(g.question.seat,0)
 g=pick(g,/Passar/);assert.equal(g.question.seat,1)
 g=pick(g,/Sofrer/)
 assert.equal(g.rumor,null)
 assert.deepEqual(g.players.map(p=>p.stats.Vida),[7,5])
})
caso('trait.search','34700.1 · topo de itens, duas curiosidades e retorno ao fundo',()=>{
 let g=mesa('jenny-barnes','feast_for_umordhoth')
 assert.ok(g.piles.zona_sul.includes(keyOf(34700)))
 const [a,b,c,d,e]=[2,6,0,1,7].map(i=>Object.keys(cards).find(k=>k.startsWith('itens-'+i+'-')))
 assert.ok(a&&b&&c&&d&&e)
 g.piles.itens=[a,b,c,d,e]
 g=choose(encounter(g,34700,'Sociedade Histórica'),'pay')
 g=choose(g,'deck')
 assert.deepEqual(g.piles.itens.slice(0,2),[d,e])
 assert.deepEqual(g.piles.itens.slice(2).sort(),[a,b].sort())
 g=choose(g,'deck')
 assert.ok([c,d].every(k=>g.table.some(t=>t.key===k&&t.owner===0)))
 assert.equal(g.piles.itens[0],e)
})
caso('trait.search','968600.2 · procurar não humano do fundo e devolver humano ao topo',()=>{
 let g=mesa('jenny-barnes',TIR)
 const k=g.piles.terrores.findIndex(k=>k.endsWith('-968600'))
 assert.ok(k>=0)
 g.phase=2
 g.table.push({id:'T',owner:0,key:g.piles.terrores.splice(k,1)[0],zone:'Mão',encounter:EST,terrorNb:'zona_norte',encounterTerror:3,side:'back'})
 g.tokens.push(...[1,2,3].map(i=>({type:'Terror',spot:'zona_norte',id:'t'+i})))
 const [a,b,c]=[952400,953600,954500].map(keyOf)
 g.piles.monstros=[a,b,c]
 g=choose(play(g,'story',{id:'T'}),'test')
 g=play(faces(g,...g.roll.dice.map(()=>1)),'resolve')
 assert.deepEqual(g.piles.monstros,[c,a])
 assert.ok(g.table.some(x=>x.key===b&&x.spot===EST))
})
caso('watcher.encounter','953600 sozinho libera encontro, com 952400 bloqueia',()=>{
 const g=monster(mesa(),953600)
 g.phase=2
 assert.equal(play(g,'encounter').players[0].encounter,true)
 monster(g,952400,{id:'m2'})
 assert.throws(()=>play(g,'encounter'),/engajado/)
})
caso('tyrants.start','início real dos dois investigadores',()=>{
 const g=mesa('jenny-barnes',TIR,false)
 assert.deepEqual(g.players.map(p=>p.spot),['Hospedaria Gilman','Hospedaria Gilman'])
})
caso('asset.scope','975500.2 · sem local explícito, excluir o aliado do parceiro',()=>{
 let g=choose(curar(975500),'pay')
 const ids=step(g).options.map(o=>o[0])
 assert.deepEqual(ids.sort(),['mao-565700','self'])
 assert.throws(()=>choose(g,'mao-565701'))
 g=choose(g,'mao-565700')
 assert.equal(g.table.find(c=>c.id==='mao-565700').horror,0)
 assert.equal(g.table.find(c=>c.id==='mao-565701').horror,1)
})
caso('asset.scope','975800.2 · recuperar todos no espaço, incluindo aliados de terceiros',()=>{
 let g=choose(curar(975800),'pay')
 if(step(g)?.options?.some(([v])=>v==='self'))g=choose(g,'self')
 assert.deepEqual([...g.players.map(p=>p.stats.Sanidade),...['mao-565700','mao-565701'].map(id=>g.table.find(c=>c.id===id).horror)],[5,4,0,0])
})
caso('clue.spawn','975500.2 e ficha de Mitos · mesmo evento, centro e três primeiras',()=>{
 const g=curar(975500)
 const k=g.piles.eventos[0],antes=g.piles.eventos.length
 const h=choose(g,'pay')
 const ctrl=mesa('jenny-barnes',PORTO)
 ctrl.piles.eventos=[...g.piles.eventos]
 const m=myth(ctrl,2)
 assert.equal(pistas(h).length,1)
 const nb=pistas(h)[0].spot
 assert.equal(nb,pistas(m)[0].spot)
 for(const x of [m,h]){
   assert.equal(x.piles.eventos.length,antes-1)
   assert.ok(x.piles[nb].slice(0,3).includes(k))
   assert.equal(x.players[0].stats.Pistas,0)
 }
})
caso('focus.prey','952400 · Observação menor e empate após concentração',()=>{
 const g=monster(mesa('agnes-baker'),952400,{spot:BOT,engaged:null})
 g.phase=1
 assert.deepEqual([0,1].map(i=>view(g,i).skills.Observação),[2,1])
 assert.equal(m1(play(g,'monsters')).engaged,1)
 g.players[1].focus=['Observação']
 assert.equal(view(g,1).skills.Observação,2)
 const h=play(g,'monsters')
 assert.deepEqual(h.question.options.map(o=>o[0]).sort(),[EST,GAZ].sort())
 assert.equal(m1(pick(h,/Estação/)).engaged,0)
})
for(const [hero,nome,tipo] of [['zoey-samaras','Faca de Chefe de Cozinha','Item'],['agnes-baker','Tempestade de Espíritos','Feitiço'],['peter-chamine','Duque','Aliado']]){
 caso('trade.starting',tipo+' inicial · '+nome,()=>{
  const inicio=mesa(hero,undefined,false)
  const r=view(inicio,0).resources.find(r=>r.name===nome)
  assert.equal(r.type,tipo)
  let g=mesa(hero)
  g.players[0].assets=[...inicio.players[0].assets];g.players[1].spot=EST
  assert.equal(play(g,'trade',{player:1,key:'Dinheiro',amount:1}).players[1].stats.Dinheiro,4)
  // Testar as duas rotas reais. Bens iniciais são recursos base, sem objeto na mesa.
  try{g=play(g,'trade',{player:1,key:nome,amount:1})}
  catch(e){
   assert.match(e.message,/Quantidade inválida/)
   g=play(g,'action',{name:'Trocar'})
   g=play(g,'card',{op:'give',id:r.id,player:1})
  }
  assert.ok(view(g,1).resources.some(r=>r.name===nome))
  assert.ok(!view(g,0).resources.some(r=>r.name===nome))
 })
}
for(const usado of [false,true]){
 caso('trade.use','Sachiko Higa · '+(usado?'bônus já aplicado':'somente em posse'),()=>{
  let g=hand(mesa(),565700)
  g.players[1].spot=EST
  if(usado){
   monster(g,952400)
   g=atacar(g)
   assert.deepEqual(g.liveRoll.selected,['mao-565700'])
   assert.equal(g.roll.dice.length,5)
   g=pick(play(faces(g,6,6,6,6,6),'resolve'),/Passar/)
   assert.ok(!m1(g))
  }
  g=play(g,'action',{name:'Trocar'})
  g=play(g,'card',{op:'give',id:'mao-565700',player:1})
  g=play(g,'next')
  assert.equal(g.turn,1);assert.equal(g.phase,0)
  monster(g,952400,{engaged:1})
  const h=atacar(g,1)
  assert.equal(h.roll.dice.length,usado?4:6)
 })
}
for(const indices of [[0,1],[0,0],[0]]){
 caso('diana.dice','duas perdições e três dados elegíveis · índices '+indices.join(','),()=>{
  let g=doom(mesa('diana-stanley'),2)
  g.players[0].assets=['Conhecimento Obscuro']
  g=faces(play(g,'guided',{name:'Defender'}),4,4,2)
  const id=view(g,0).resources.find(r=>r.name==='Conhecimento Obscuro').id
  const ativar=()=>play(g,'activate',{id,indices})
  if(indices.length===1||indices[0]===indices[1])assert.throws(ativar)
  else assert.deepEqual(ativar().roll.dice,[5,5,2])
 })
}
test('Cobertura documental · todos os tópicos exclusivos da FAQ EN têm ensaio',()=>{
 assert.deepEqual(temas,new Set(Object.keys(indice.regras).filter(k=>indice.regras[k].somente_faq_en)))
})
