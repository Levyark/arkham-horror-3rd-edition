// Correções da auditoria, itens 5 a 7: pistas por fora do caminho comum,
// vizinhanças com mistério e bônus de arma com outra proficiência.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,catalog,join,lobby,preview,view} from '../server/engine.js'
import {installed} from '../server/library.js'
import {brain} from '../server/brain-web.js'
const skip={skip:!installed||!brain}
const {cards}=installed?JSON.parse(readFileSync('private/game.json','utf8')):{cards:{}}
const mundo=installed?JSON.parse(readFileSync('private/biblioteca/mundo.json','utf8')).monstros:{}
const EST='Estação Ferroviária',GAZ='Gazeta de Arkham'
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
const keyOf=tts=>Object.keys(cards).find(k=>cards[k].tts===tts)||(mundo[tts]?'reserve-':'tts-')+tts
function mesa(heroes=['jenny-barnes','michael-mcglen'],{sc='approach_of_azathoth',spots=[EST,GAZ],assets=[]}={}){
 let g=lobby('AUD')
 heroes.forEach((_,i)=>join(g,'J'+i))
 g=play(g,'scenario',{scenario:sc})
 for(let i=heroes.length-1;i>=0;i--)g=play(g,'hero',{hero:heroes[i],choice:0},i)
 g=play(g,'start',{expanded:true})
 Object.assign(g,{leader:0,turn:0,question:null,steps:[],test:null,story:null})
 g.players.forEach((p,i)=>{
  Object.assign(p,{assets:assets[i]||[],gear:{},focus:[],condition:null,mood:null,used:[],spot:spots[i]})
  Object.assign(p.stats,{Pistas:0,Espólios:0,Atraso:0,Dinheiro:3})
 })
 g.tokens=g.tokens.filter(t=>!['Perdição','Pista','Anomalia'].includes(t.type))
 g.table=g.table.filter(c=>!['Mapa','Mão','Vitrine'].includes(c.zone))
 return g
}
function hand(g,tts,owner=0,extra={}){
 const key=keyOf(tts)
 for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({key,id:'mao-'+tts,owner,zone:'Mão',side:'front',spot:null,angle:0,...extra})
 return g
}
function monster(g,tts,extra={}){
 const c={key:keyOf(tts),id:'m1',spot:g.players[0].spot,zone:'Mapa',owner:null,engaged:0,exhausted:false,damage:0,angle:0,...extra}
 c.side=c.engaged==null?'back':'front'
 g.table.push(c);return g
}
const doom=(g,spot,n=1)=>{for(let k=0;k<n;k++)g.tokens.push({id:'p'+spot+k,type:'Perdição',spot,angle:0});return g}
const option=(g,re)=>g.question?.options?.find(o=>re.test(o[0]+' '+o[1]))
const pick=(g,re)=>{const o=option(g,re);assert.ok(o,re+' em '+JSON.stringify(g.question));return play(g,'answer',{nonce:g.question.nonce,value:o[0]},g.question.seat)}
const resolve=(g,hits,m={},i=0)=>{g=structuredClone(g);g.roll.hits=hits;return play(g,'resolve',m,i)}
const res=(g,re,i=0)=>view(g,i).resources.find(r=>re.test(r.name))
const codex=(g,n,side='front')=>{
 const key=Object.keys(cards).find(k=>cards[k].deck==='arquivo'&&cards[k].name===String(n))
 assert.ok(key,'Carta '+n)
 g.piles.arquivo=g.piles.arquivo.filter(k=>k!==key)
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({key,id:'cod'+n,zone:'Códice',side,owner:null,spot:null,angle:0});return g
}
function encounter(g,tts,spot){
 const key=keyOf(tts)
 g.players[0].spot=spot;g.phase=2;g.done=[]
 for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
 g.table.push({key,id:'enc',owner:0,zone:'Mão',side:'back',spot:null,encounter:spot,angle:0})
 return play(g,'story',{id:'enc'})
}
const choose=(g,value)=>play(g,'storyChoice',{value,expected:g.revision})
const steps=(g,...s)=>{g=structuredClone(g);g.steps=s;return play(g,'notes',{text:'x'})}
const effects=(i,result,title,extra={})=>({type:'effects',i,batch:[{title,source:title,result,optional:true,frequency:'always',...extra}]})
const routes=g=>g.tokens.filter(t=>t.tyrantsRoute).length
const analyseAction=(g,hits)=>resolve(play(g,'guided',{name:'Analisar'}),hits)
const activate=(g,name,m={})=>play(g,'activate',{id:res(g,name).id,...m})
const TIR={sc:'tyrants_of_ruin',spots:['Hospedaria Gilman','Hospedaria Gilman']}
const RLY={sc:'dreams_of_rlyeh',spots:['Pensão da Ma','Pensão da Ma']}

const wear=(g,name,i=0)=>{g.players[i].assets.push(name);return g}
const window=(g,event,i=0,value=true)=>{((g.triggers??={})[i]??={})[event]={round:g.round,phase:g.phase,value};return g}

// Item 5
// Cada caminho parte de uma pista em posse e a leva a uma análise fora da ação.
const paths={
 'O Rei de Amarelo':g=>activate(window(wear(g,'O Rei de Amarelo'),'horror'),/^O Rei/),
 'Tetsuo Mori':g=>activate(window(hand(g,565701),'kill'),/^Tetsuo/),
 'Estátua Grotesca':g=>activate(window(hand(g,565518),'analysed'),/^Estátua/),
 Madrugar:g=>pick(steps(g,effects(0,'early','Madrugar')),/^analyse/),
 'Nas Estrelas':g=>pick(steps(g,effects(0,'analyse','Nas Estrelas')),/^analyse/),
 Câmera:g=>{
  g=hand(g,45300);g.test={i:0,name:'Câmera',spot:g.players[0].spot,library:45300}
  g.roll={i:0,skill:'Observação',dice:[6],hits:1,threshold:5};return play(g,'resolve')
 },
 'Intuição de Caçador':g=>{
  monster(hand(g,60100,null,{zone:'Mapa',attached:'m1'}),951500,{damage:0})
  g=play(g,'guided',{name:'Atacar',id:'m1'});return resolve(g,5)
 },
 'Sonhos Agourentos':g=>{
  wear(g,'Sonhos Agourentos');g=structuredClone(play(g,'guided',{name:'Defender'}))
  Object.assign(g.roll,{dice:[6],hits:1});return activate(g,/^Sonhos/,{index:0,action:'analyse'})
 }
}
const start=o=>{const g=mesa(['norman-withers','michael-mcglen'],o);g.players[0].stats.Pistas=1;return doom(g,g.players[0].spot)}
const cthulhu=g=>monster(codex(g,109),590934,{id:'cth',engaged:null,spot:catalog.scenarios.dreams_of_rlyeh.map.adjacent[g.players[0].spot][0]})
const wounds=g=>g.table.find(c=>c.id==='cth').damage
for(const [name,run] of Object.entries(paths)){
 test('Pista analisada fora da ação · '+name,skip,()=>{
  const common=run(start())
  assert.equal(common.track.Pistas,1);assert.equal(common.players[0].stats.Pistas,0)
  assert.ok(common.triggers?.[0]?.analysisSuccess,'Turan precisa ver a análise')
  let open=run(codex(start(TIR),64))
  assert.match(open.question?.title||'',/Carta 64/)
  assert.equal(open.players[0].stats.Pistas,0);assert.equal(open.track.Pistas,0);assert.equal(routes(open),0)
  const lead=pick(open,/^lead/);assert.equal(routes(lead),1);assert.equal(lead.track.Pistas,0)
  const sheet=pick(open,/^sheet/);assert.equal(routes(sheet),0);assert.equal(sheet.track.Pistas,1)
  const hurt=run(cthulhu(start(RLY)))
  assert.equal(wounds(hurt),4);assert.equal(hurt.track.Pistas,0)
 })
}
test('Carta 64 · a ação de Analisar pergunta por pista, e a 109 continua obrigatória',skip,()=>{
 let g=codex(start(TIR),64);g.players[0].stats.Pistas=2
 g=analyseAction(g,2)
 g=pick(g,/^lead/);assert.equal(routes(g),1);assert.match(g.question.title,/Carta 64/)
 g=pick(g,/^sheet/);assert.equal(routes(g),1);assert.equal(g.track.Pistas,1);assert.ok(!g.question)
 const hurt=analyseAction(cthulhu(start(RLY)),1)
 assert.equal(wounds(hurt),4);assert.ok(!hurt.question)
 const back=analyseAction(codex(start(TIR),64,'back'),1)
 assert.equal(back.track.Pistas,1);assert.ok(!back.question)
})
test('Carta 64 · sem vizinhança livre a pista vai para a ficha, e o mistério não conta à parte',skip,()=>{
 let g=codex(start(TIR),64)
 const map=catalog.scenarios.tyrants_of_ruin.map
 for(const nb in map.locs)if(!map.expandedParent[nb])g.tokens.push({id:'r'+nb,type:'Branco',tyrantsRoute:true,faceUp:true,spot:map.locs[nb][0],angle:0})
 const before=routes(g)
 g=analyseAction(g,1)
 assert.ok(!g.question);assert.equal(g.track.Pistas,1);assert.equal(routes(g),before)
})
test('Carta 64 · derrotado antes de escolher, a pista já analisada fica na ficha',skip,()=>{
 const g=start(TIR);codex(g,64);g.players[0].defeated=true;g.turn=1;g.leader=1
 g.steps=[{type:'effects',i:0,batch:[{title:'Carta 64',result:'lead',frequency:'always'}]}]
 const out=play(g,'notes',{text:'x'},1)
 assert.equal(out.track.Pistas,1);assert.ok(!out.question)
})
test('Biblioteca Orne · analisar no encontro não vale como ação de analisar',skip,()=>{
 const run=(hero,asset,card)=>{
  let g=mesa([hero,'michael-mcglen'],{sc:'veil_of_twilight'})
  if(asset)wear(g,asset)
  if(card)hand(g,card)
  g.players[0].stats.Pistas=1;doom(g,'Biblioteca Orne')
  g=steps(g);g.story={id:'enc',i:0,spot:'Biblioteca Orne',common:true,notes:[],steps:[{op:'analyseOptional'}]}
  g.players[0].spot='Biblioteca Orne';g.phase=2
  hand(g,32000,0,{id:'enc',encounter:'Biblioteca Orne'})
  g=play(g,'notes',{text:'y'})
  return choose(g,'yes')
 }
 for(const g of [run('jenny-barnes','Madrugar'),run('kate-winthrop')]){assert.equal(g.track.Pistas,1);assert.ok(!g.question)}
 assert.ok(run('jenny-barnes').triggers[0].analysisSuccess)
 // Controle: a ação continua acionando Madrugar.
 const act=analyseAction(wear(start(),'Madrugar'),1)
 assert.match(act.question.title,/Madrugar/)
})
test('Pista extra de Princípio Esotérico e Cavar Fundo também é uma pista recebida',skip,()=>{
 for(const [hero,result] of [['agatha-crane','esoteric'],['rex-murphy-re','dig']]){
  const run=(asset,prep=()=>{})=>{
   const g=mesa([hero,'michael-mcglen'],{assets:[[...(result==='esoteric'?['Princípio Esotérico']:[]),...(asset?[asset]:[])]]})
   g.players[0].stats.Dinheiro=0;prep(g);window(g,'clue')
   return pick(steps(g,effects(0,result,'Pista extra')),new RegExp('^'+result))
  }
  const plain=run();assert.equal(plain.players[0].stats.Pistas,1);assert.equal(plain.players[0].stats.Dinheiro,0)
  const quest=run('Busca pela Verdade');assert.equal(quest.players[0].stats.Dinheiro,1)
  // Uma chance por pista recebida, sem perder a primeira.
  const focus=(g,key)=>activate(g,/^Busca|^Foto/,{key})
  const twice=focus(focus(quest,'Força'),'Observação')
  assert.equal(twice.players[0].focus.length,2)
  assert.ok(!res(twice,/^Busca/).available)
  assert.ok(res(run('Foto Misteriosa'),/^Foto/).available)
  assert.equal(run('Souvenir Precioso',g=>{g.players[0].gear['Souvenir Precioso']={horror:2}}).players[0].gear['Souvenir Precioso'].horror,0)
  const kept=run('Prevenida',g=>{g.players[0].gear.Prevenida={damage:1,horror:1}}).players[0].gear.Prevenida
  assert.deepEqual([kept.damage,kept.horror],[0,0])
 }
 const g=hand(mesa(['rex-murphy-re','michael-mcglen']),565606);g.players[0].stats.Dinheiro=0
 assert.equal(pick(steps(g,effects(0,'dig','Cavar Fundo')),/^dig/).players[0].stats.Dinheiro,2)
})
test('Carta 121 · a pista extra também fica com a carta',skip,()=>{
 const g=codex(mesa(['agatha-crane','michael-mcglen'],{sc:'bound_to_serve',spots:['Cemitério','Cemitério'],assets:[['Princípio Esotérico']]}),121)
 const out=pick(steps(g,effects(0,'esoteric','Princípio Esotérico')),/^esoteric/)
 assert.equal(out.players[0].stats.Pistas,0);assert.equal(out.scenarioState.clues121,1)
})
test('Nas Estrelas · duas perdições removidas do próprio espaço por qualquer efeito',skip,()=>{
 const run=(n,story,extra=()=>{})=>{
  const g=start({sc:'veil_of_twilight',spots:['Biblioteca Orne',GAZ]});g.tokens=[];doom(g,'Biblioteca Orne',n);extra(g);g.phase=2
  hand(g,32000,0,{id:'enc',encounter:'Biblioteca Orne'})
  g.story={id:'enc',i:0,spot:'Biblioteca Orne',common:true,notes:[],steps:[story]}
  return play(g,'notes',{text:'x'})
 }
 const open=run(2,{op:'cleanse',n:2})
 assert.match(open.question.title,/Nas Estrelas/)
 const done=pick(open,/^analyse/);assert.equal(done.track.Pistas,1)
 assert.equal(done.players[0].stats.Sanidade,open.players[0].stats.Sanidade-1)
 assert.ok(!run(1,{op:'cleanse',n:2}).question)
 assert.ok(!run(3,{op:'cleanse',n:2},g=>{g.players[0].stats.Pistas=0}).question)
 // Contrato de um Estranho limpa o espaço inteiro.
 const deal=hand(start(),62312);deal.tokens=[];doom(deal,EST,3);deal.piles.pactos.length||assert.fail()
 const offer=view(deal,0).opportunities.find(o=>/^62312|Contrato/.test(o.key+o.name))
 const after=play(deal,'opportunity',{key:offer.key,value:offer.options[0][0],expected:deal.revision})
 assert.match(JSON.stringify(after.question),/Nas Estrelas/)
})

// Item 6
const mysteries=[['bound_to_serve','A Casa da Bruxa','french_hill','Jardins de Bayfriar'],['key_and_the_gate','A Inominável','distrito_comercial','Docas do Rio'],
 ['tyrants_of_ruin','Recife do Diabo','shore','Refinaria Marsh'],['the_pale_lantern','Insólita Casa Alta','central','Hospital Congregacional']]
for(const [sc,mystery,nb,place] of mysteries){
 test('Vizinhança com mistério · '+mystery,skip,()=>{
  const map=catalog.scenarios[sc].map
  for(const spots of [[mystery,place],[place,mystery]]){
   const g=mesa(['patrice-hathaway','michael-mcglen'],{sc,spots})
   // Violino alcança os dois, nas duas direções.
   let v=steps(g,effects(0,'violin','Violino de Patrice',{optional:false}))
   v=pick(v,/^Força/);v=pick(v,/^Força/);v=pick(v,/^Força/)
   assert.deepEqual(v.players.map(p=>p.focus),[['Força'],['Força']])
   const w=steps(g,effects(0,'guitar','Violão do Peter'))
   assert.ok(option(w,/^1 /),'Violão alcança o parceiro')
   // Duque troca com quem está no mistério.
   const d=wear(structuredClone(g),'Duque');d.players[1].stats.Dinheiro=1
   assert.doesNotThrow(()=>play(play(d,'action',{name:'Trocar'}),'trade',{player:1,key:'Dinheiro',amount:1}))
  }
  // Cinco perdições somadas ao mistério criam a anomalia na vizinhança.
  let g=mesa(undefined,{sc,spots:[place,place]})
  for(const spot of [mystery,mystery,map.locs[nb][0],map.locs[nb][1]])g=play(g,'token',{type:'Perdição',spot})
  if(sc!=='tyrants_of_ruin')assert.ok(!g.tokens.some(t=>t.type==='Anomalia'))
  g=play(g,'token',{type:'Perdição',spot:map.locs[nb][2]})
  if(sc!=='tyrants_of_ruin')assert.deepEqual(g.tokens.filter(t=>t.type==='Anomalia').map(t=>t.spot),[nb])
 })
}
test('Rua, rota e vizinhanças diferentes continuam sem alcance',skip,()=>{
 const map=catalog.scenarios.the_pale_lantern.map
 const travel=Object.keys(map.spots).filter(s=>map.spots[s][2]==='rotas_viagem')
 const roads=Object.keys(map.spots).filter(s=>map.spots[s][2]==='ruas')
 for(const spots of [travel.slice(0,2),roads.slice(0,2),['Insólita Casa Alta','Farol da Ponta Norte'],['Insólita Casa Alta','La Bella Luna']]){
  const g=mesa(['jenny-barnes','michael-mcglen'],{sc:'the_pale_lantern',spots})
  assert.ok(!option(steps(g,effects(0,'guitar','Violão do Peter')),/^1 /),spots.join(' e '))
  assert.throws(()=>play(wear(g,'Duque'),'trade',{player:1,key:'Dinheiro',amount:1}),spots.join(' e '))
 }
})
test('Santuário Secreto · coletar em A Casa da Bruxa conta como Monte French',skip,()=>{
 const run=spot=>{
  const g=hand(mesa(['diana-stanley','michael-mcglen'],{sc:'bound_to_serve',spots:[spot,'Cemitério']}),90400)
  doom(g,'Cemitério',2);return play(g,'action',{name:'Coletar recursos'})
 }
 for(const spot of ['A Casa da Bruxa','Jardins de Bayfriar'])assert.ok(option(run(spot),/Retirar de Cemitério/),spot)
 assert.ok(!run('Armazém').question)
})
test('Santuário Secreto · levar três perdições ao mistério cria a anomalia em Monte French',skip,()=>{
 let g=hand(mesa(['diana-stanley','michael-mcglen'],{sc:'bound_to_serve',spots:['A Casa da Bruxa','Cemitério']}),90400)
 doom(g,'Armazém',2);doom(g,'Armazém',1);g.tokens.at(-1).id='p3'
 g=play(g,'action',{name:'Coletar recursos'});g=pick(g,/Armazém/);g=pick(g,/^A Casa da Bruxa/)
 assert.deepEqual(g.tokens.filter(t=>t.type==='Anomalia').map(t=>t.spot),['french_hill'])
})
test('Pistas e bicos na vizinhança contam o mistério',skip,()=>{
 const g=mesa(['minh-thi-phan','michael-mcglen'],{sc:'key_and_the_gate',spots:['A Inominável','Docas do Rio']})
 g.tokens.push({id:'c1',type:'Pista',spot:'distrito_comercial',angle:0},{id:'c2',type:'Pista',spot:'unnamable',angle:0})
 hand(g,565711)
 g.players[0].stats.Pistas=1
 const plan=preview(g,0,{a:'guided',name:'Analisar',alice:true})
 assert.equal(plan.options.find(o=>o.name==='Alice Luxley').amount,3)
})

// Item 7
const PROFETA=91900,FORCA=952900
const attack=(g,m={})=>preview(g,0,{a:'guided',name:'Atacar',id:'m1',...m})
const arm=(name,g)=>typeof name==='number'?hand(g,name):wear(g,name)
const targets={91500:'Determinação',91600:'Influência',91900:'Conhecimento',92100:'Determinação',92200:'Determinação',92400:'Conhecimento',92500:'Determinação',92800:'Determinação'}
const arena=(hero,tts,...items)=>{const g=monster(mesa([hero,'rex-murphy']),tts);for(const n of items)arm(n,g);return g}
// Face fixa para qualquer dado da rolagem.
const faces=(g,...dice)=>{g=structuredClone(g);g.roll.dice=dice;g.roll.hits=dice.filter(n=>n>=g.roll.threshold).length;return g}
test('Bônus de Força só entra em ataque de Força, nos oito monstros',skip,()=>{
 for(const [hero,item,bonus] of [['zoey-samaras','Faca de Chefe de Cozinha',2],['jenny-barnes','Gêmeas .45 da Jenny',3],['michael-mcglen','Datilógrafa de Chicago',4],['jenny-barnes',565000,5],['jenny-barnes',565026,0],['jenny-barnes',565024,2],['tommy-muldoon','Becky',4]]){
  for(const [tts,skill] of Object.entries(targets)){
   const bare=attack(arena(hero,+tts)),armed=attack(arena(hero,+tts,item))
   assert.equal(armed.skill,skill)
   assert.equal(armed.count,bare.count,item+' contra '+tts)
  }
  const plain=attack(arena(hero,FORCA)),armed=attack(arena(hero,FORCA,item))
  assert.equal(armed.bonus,bonus);assert.equal(armed.skill,plain.skill)
 }
})
test('O efeito que não depende da proficiência continua valendo no ataque de Conhecimento',skip,()=>{
 for(const item of ['Gêmeas .45 da Jenny',565026]){
  let g=play(arena('jenny-barnes',PROFETA,item),'guided',{name:'Atacar',id:'m1'})
  g=faces(g,4);assert.equal(g.roll.hits,0)
  g=activate(g,/Gêmeas|Derringer/,{index:0})
  assert.deepEqual(g.roll.dice,[5]);assert.equal(g.roll.hits,1)
 }
 // Espingarda: cada 6 vale dois, mesmo quando a Cigarreira o produz.
 let g=play(arena('jenny-barnes',PROFETA,565000,565013),'guided',{name:'Atacar',id:'m1'})
 g=activate(faces(g,5),/Cigarreira/,{index:0});assert.equal(g.roll.hits,2)
 g=play(g,'resolve');assert.ok(!g.table.some(c=>c.id==='m1'),'dois danos derrotam a Profeta')
 // Controle: sem a arma, um 6 vale um sucesso.
 let bare=play(arena('jenny-barnes',PROFETA,565013),'guided',{name:'Atacar',id:'m1'})
 assert.equal(activate(faces(bare,5),/Cigarreira/,{index:0}).roll.hits,1)
})
test('Duas armas de duas mãos continuam incompatíveis, e a escolha automática respeita o limite',skip,()=>{
 const g=arena('jenny-barnes',PROFETA,565000,'Gêmeas .45 da Jenny'),plan=attack(g)
 assert.equal(plan.hands,2);assert.equal(plan.options.filter(o=>o.chosen).length,1)
 assert.throws(()=>attack(g,{selected:plan.options.map(o=>o.id)}),/mãos/)
 // Arma sem outro efeito fica livre para ser escolhida, mas não ocupa as mãos sozinha.
 const idle=attack(arena('jenny-barnes',PROFETA,565024));assert.equal(idle.hands,0)
})
test('Faca de Chefe · +1 na rerrolagem de qualquer teste, só quando escolhida',skip,()=>{
 const start=mesa(['zoey-samaras','michael-mcglen'],{assets:[['Faca de Chefe de Cozinha']]});start.players[0].stats.Pistas=1
 const id='base:Faca de Chefe de Cozinha'
 for(const skill of ['Determinação','Observação']){
  const plan=preview(start,0,{a:'roll',skill,mod:0})
  assert.equal(plan.hands,0);assert.equal(plan.bonus,0)
  const chosen=preview(start,0,{a:'roll',skill,mod:0,selected:[id]})
  assert.equal(chosen.hands,1);assert.equal(chosen.bonus,0);assert.equal(chosen.count,plan.count)
 }
 for(let k=0;k<20;k++){
  let g=arena('zoey-samaras',PROFETA,'Faca de Chefe de Cozinha');g.players[0].stats.Pistas=1
  g=play(g,'guided',{name:'Atacar',id:'m1'})
  assert.ok(play(g,'reroll',{index:0,cost:'Pistas'}).roll.dice[0]>=2)
 }
})
test('Proficiência trocada por Dexter segue a mesma regra',skip,()=>{
 // Dexter RE testa Conhecimento: a Lupa e o Casaco deixam de somar.
 const g=mesa(['dexter-drake-re','michael-mcglen']);g.players[0].stats.Pistas=1;hand(g,565015)
 const own=preview(g,0,{a:'guided',name:'Analisar'});assert.equal(own.bonus,1)
 const smoke=preview(g,0,{a:'guided',name:'Analisar',replaceSkill:own.replacements[0].id})
 assert.equal(smoke.skill,'Conhecimento');assert.equal(smoke.bonus,0)
 // No ataque, a Espingarda perde os dados e mantém o 6 duplo.
 const h=arena('dexter-drake-re',FORCA,565000),force=attack(h)
 assert.equal(force.bonus,5)
 const swap=attack(h,{replaceSkill:force.replacements[0].id})
 assert.equal(swap.bonus,0);assert.equal(swap.double,true)
 // Controles: cada bônus na proficiência impressa.
 const w=mesa(['agnes-baker','michael-mcglen'],{assets:[['Punhal Espiritual']]});doom(w,EST)
 assert.equal(preview(w,0,{a:'guided',name:'Defender'}).bonus,2)
 assert.equal(attack(monster(w,FORCA)).bonus,2)
})
test('Tempestade de Espíritos continua sendo um ataque para a Derringer',skip,()=>{
 let g=arena('agnes-baker',FORCA,'Tempestade de Espíritos',565026,565024)
 g=play(g,'activate',{id:'base:Tempestade de Espíritos',target:'m1',selected:['mao-565026']})
 while(g.question)g=play(g,'answer',{nonce:g.question.nonce,...(g.question.options?{value:g.question.options[0][0]}:{index:0})},g.question.seat)
 assert.equal(g.roll.skill,'Conhecimento')
 const n=g.roll.dice.length
 g=faces(g,...Array(n).fill(2).with(0,4))
 g=activate(g,/Derringer/,{index:0});assert.equal(g.roll.dice[0],5)
})
test('Perda de Vigor · o ataque usa a proficiência pedida pelo monstro',skip,()=>{
 for(const [tts,skill] of [[PROFETA,'Conhecimento'],[FORCA,'Força']]){
  let g=arena('jenny-barnes',tts,564902,565024)
  g=play(g,'activate',{id:res(g,/^Perda/).id,target:'m1'})
  while(g.question)g=play(g,'answer',{nonce:g.question.nonce,...(g.question.options?{value:g.question.options[0][0]}:{index:0})},g.question.seat)
  g=resolve(g,1);assert.equal(g.roll.skill,skill);assert.equal(g.roll.extra,1)
 }
})
