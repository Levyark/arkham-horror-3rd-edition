// Correções da auditoria dos lotes 01 a 64. Cada teste traz um controle que já funcionava.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,catalog,join,lobby,view} from '../server/engine.js'
import {consultarCodice} from '../server/codex.js'
import {installed} from '../server/library.js'
import {brain} from '../server/brain-web.js'
const skip={skip:!installed||!brain}
const {cards}=installed?JSON.parse(readFileSync('private/game.json','utf8')):{cards:{}}
const mundo=installed?JSON.parse(readFileSync('private/biblioteca/mundo.json','utf8')).monstros:{}
const EST='Estação Ferroviária',GAZ='Gazeta de Arkham'
const EPICO=590922,ENORME=23500,IMPLACAVEL=950900,ENCOBERTO=92300,COMUM=951500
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
 g.tokens=g.tokens.filter(t=>!['Perdição','Pista'].includes(t.type))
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
const dice=(g,...faces)=>{g=structuredClone(g);g.roll.dice=faces;g.roll.hits=faces.filter(n=>n+(g.roll.adjust||0)>=g.roll.threshold).length+(g.roll.extra||0);return g}
const resolve=(g,hits,m={},i=0)=>{g=structuredClone(g);g.roll.hits=hits;return play(g,'resolve',m,i)}
const at=(g,id='m1')=>g.table.find(c=>c.id===id)
const res=(g,re,i=0)=>view(g,i).resources.find(r=>re.test(r.name))
function encounter(g,tts,spot){
 const key=tts===53000?'scen-dreams_of_rlyeh-ev-53000':keyOf(tts)
 g.players[0].spot=spot;g.phase=2;g.done=[]
 for(const pile of Object.values(g.piles)){const j=pile.indexOf(key);if(j>=0)pile.splice(j,1)}
 g.table.push({key,id:'enc',owner:0,zone:'Mão',side:'back',spot:null,encounter:spot,angle:0})
 return play(g,'story',{id:'enc'})
}
const choose=(g,value)=>play(g,'storyChoice',{value,expected:g.revision})

// Decisões de Yuri de 27/12/2026
test('Tsathoggua #60 · depois do ataque, 1 horror extra evita o atraso',skip,()=>{
 const start=mesa()
 start.steps=[{type:'tsathogguaAfterAttack',i:0}]
 const open=play(start,'notes',{text:'x'})
 assert.match(open.question.options.find(o=>o[0]==='horror')[1],/1 horror extra/)
 const mind=open.players[0].stats.Sanidade
 assert.equal(pick(open,/^horror/).players[0].stats.Sanidade,mind-1)
 const late=pick(open,/^delay/)
 assert.equal(late.players[0].stats.Atraso,1)
 assert.equal(late.players[0].stats.Sanidade,mind)
})
test('53000 · Pensão da Ma recupera vida, e ficar Maculado continua opcional',skip,()=>{
 let g=mesa(['agnes-baker','michael-mcglen'],{sc:'dreams_of_rlyeh'})
 Object.assign(g.players[0].stats,{Vida:2,Sanidade:2})
 g.tokens.push({id:'pista',type:'Pista',spot:'zona_sul',angle:0})
 g=encounter(g,53000,'Pensão da Ma')
 const no=choose(g,'skip')
 assert.deepEqual([no.players[0].stats.Vida,no.players[0].stats.Sanidade],[2,2])
 g=choose(g,'pay')
 g=choose(g,view(g,0).story.options[0][0])
 assert.deepEqual([g.players[0].stats.Vida,g.players[0].stats.Sanidade],[4,2])
})
test('60600 · o ensopado recupera vida, e pagar $1 recupera sanidade',skip,()=>{
 let g=mesa(['agnes-baker','michael-mcglen'])
 Object.assign(g.players[0].stats,{Vida:2,Sanidade:2})
 g=encounter(g,60600,'Clube do Tique-Taque')
 g=choose(g,view(g,0).story.options[0][0])
 assert.deepEqual([g.players[0].stats.Vida,g.players[0].stats.Sanidade],[4,2])
 g=choose(g,'pay')
 g=choose(g,view(g,0).story.options[0][0])
 assert.deepEqual([g.players[0].stats.Vida,g.players[0].stats.Sanidade,g.players[0].stats.Dinheiro],[4,4,2])
})
test('Contos de Fadas dos Irmãos Grimm · recupera investigador ou aliado no espaço',skip,()=>{
 const start=()=>hand(mesa(['agnes-baker','peter-chamine'],{spots:[EST,EST],assets:[['Molly Maxwell'],['Duque']]}),565017)
 let g=start();g.players[0].gear={'Molly Maxwell':{horror:2}}
 g=play(g,'activate',{id:'mao-565017',player:0,ally:'base:Molly Maxwell'})
 assert.equal(g.players[0].gear['Molly Maxwell'].horror,1)
 g=start();g.players[1].gear={Duque:{horror:2}}
 g=play(g,'activate',{id:'mao-565017',player:1})
 assert.equal(g.question.seat,1)
 g=pick(g,/Duque/)
 assert.equal(g.players[1].gear.Duque.horror,1)
 g=start();g.players[1].stats.Sanidade=1
 g=play(g,'activate',{id:'mao-565017',player:1})
 assert.equal(g.players[1].stats.Sanidade,2)
})

// Item 1 · passar a vez não encerra o turno
test('Passar a vez não aciona o fim do turno de David, Guerra e Espectro Dominador',skip,()=>{
 const start=()=>{
  const g=mesa(['mark-harrigan','michael-mcglen'],{assets:[['Guerra de Desgaste']]})
  hand(g,90000,0,{horror:2});hand(g,92300)
  return monster(g,954100)
 }
 let g=play(start(),'yieldTurn',{player:1,target:1})
 assert.equal(g.turn,1);assert.ok(!g.question)
 assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,0)
 g=play(g,'yieldTurn',{player:0,target:0},1)
 g=play(g,'next')
 const seen=[]
 while(g.question){seen.push(g.question.title);g=pick(g,/Passar/)}
 assert.deepEqual(seen.sort(),['David Renfield','Guerra de Desgaste'])
 assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,1)
 g=play(start(),'requestTurn',{},1)
 g=play(g,'answerTurnRequest',{accept:true})
 assert.equal(g.turn,1);assert.ok(!g.question)
 // Controle: o último a jogar encerra a fase.
 g=start();g.done=[1]
 assert.ok(play(g,'next').question)
})

// Item 2 · alvos que não podem ficar exaustos
test('Reforço Armado só oferece monstro não épico que possa ficar exausto',skip,()=>{
 const start=(tts,extra)=>{const g=monster(hand(mesa(),44900),tts,extra);g.phase=1;g.done=[];return play(g,'next')}
 for(const [tts,extra] of [[EPICO],[ENORME,{engaged:null}],[IMPLACAVEL],[ENCOBERTO,{engaged:null}],[92200,{engaged:null}]]){
  const g=start(tts,extra)
  assert.ok(!option(g,/exaurir/i),'oferta indevida '+tts)
  assert.equal(g.players[0].stats.Dinheiro,3)
 }
 for(const engaged of [0,null]){
  const g=pick(start(COMUM,{engaged}),/exaurir/i)
  assert.ok(at(g).exhausted);assert.equal(at(g).engaged,null)
  assert.equal(g.players[0].stats.Dinheiro,2)
 }
})
test('Fogos de artifício só listam monstro que possa ficar exausto',skip,()=>{
 let g=mesa()
 monster(g,COMUM,{id:'ok',engaged:null,spot:GAZ})
 for(const [k,tts] of [ENORME,IMPLACAVEL,ENCOBERTO].entries())monster(g,tts,{id:'x'+k,engaged:null,spot:GAZ})
 g=choose(encounter(g,36600,'Rua Arborizada 1'),'pay')
 assert.deepEqual(view(g,0).story.options.map(o=>o[0]),['ok'])
 g=choose(g,'ok')
 assert.ok(at(g,'ok').exhausted)
})

// Item 3 · cartas nunca oferecidas
test('Turan Gharabaghi remove uma perdição do espaço depois de analisar',skip,()=>{
 const start=(n=1)=>{const g=hand(mesa(),51300);g.players[0].stats.Pistas=1;return doom(g,EST,n)}
 const offer=g=>view(g,0).opportunities?.find(o=>/Turan/.test(o.name))
 let g=resolve(play(start(),'guided',{name:'Analisar'}),1)
 assert.ok(offer(g))
 g=play(g,'opportunity',{key:offer(g).key,value:offer(g).options[0][0],expected:g.revision})
 assert.equal(g.tokens.filter(t=>t.type==='Perdição').length,0)
 assert.ok(!offer(g))
 assert.ok(!offer(resolve(play(start(0),'guided',{name:'Analisar'}),1)))
 assert.ok(!offer(resolve(play(start(),'guided',{name:'Analisar'}),0)))
})
test('Diário de Eben Hall reage à coleta em toda Kingsport e só nela',skip,()=>{
 const collect=(sc,spot)=>play(hand(mesa(undefined,{sc,spots:[spot,GAZ]}),62301),'action',{name:'Coletar recursos'})
 for(const [sc,spot] of [['the_pale_lantern','Colégio Hall'],['the_pale_lantern','Lar de São Erasmo'],['ithaquas_children','Hospital Congregacional']])
  assert.match(collect(sc,spot).question?.title||'',/Eben Hall/,spot)
 assert.ok(!collect('approach_of_azathoth',EST).question)
 let g=collect('the_pale_lantern','Colégio Hall')
 g=pick(g,/^yes/)
 assert.equal(g.roll.skill,'Conhecimento')
})

// Item 4 · erros isolados
test('Senso de Moda Impecável soma $2 ao Fundo Fiduciário',skip,()=>{
 const fund=(assets,cash)=>{const g=mesa(undefined,{assets:[assets]});g.players[0].stats.Dinheiro=cash;return play(g,'activate',{id:'hero:jenny-barnes'}).players[0].stats.Dinheiro}
 assert.equal(fund([],0),3);assert.equal(fund([],2),5)
 assert.equal(fund(['Senso de Moda Impecável'],0),5);assert.equal(fund(['Senso de Moda Impecável'],2),7)
})
test('Coragem de Veterano · dois −1 e uma rerrolagem adicional por teste',skip,()=>{
 const start=assets=>{const g=mesa(['dexter-drake-re','michael-mcglen'],{assets:[assets]});g.players[0].stats.Pistas=2;return g}
 const skill=(g,k)=>view(g,0).skills?.[k]
 const plain=play(start([]),'guided',{name:'Analisar'}),brave=play(start(['Coragem de Veterano']),'guided',{name:'Analisar'})
 assert.equal(brave.roll.dice.length,plain.roll.dice.length-1)
 const grit=g=>res(g,/Coragem de Veterano/)
 let g=start(['Coragem de Veterano']);g.players[0].focus=['Observação','Força']
 g=play(g,'guided',{name:'Analisar'})
 assert.ok(!grit(g).available)
 g=play(g,'reroll',{index:0,cost:'Força'})
 assert.ok(grit(g).available)
 g=play(g,'activate',{id:grit(g).id,indices:[1]})
 assert.ok(!grit(g).available)
 assert.throws(()=>play(g,'activate',{id:grit(g).id,indices:[0]}))
 g=play(g,'reroll',{index:0,cost:'Pistas'})
 assert.ok(!grit(g).available)
})
test('Determinação Imprudente conta as falhas na mesa, não os sucessos somados',skip,()=>{
 const start=(faces,extra)=>{
  let g=mesa(undefined,{assets:[['Determinação Imprudente']]});g.players[0].stats.Pistas=1
  g=dice(play(g,'guided',{name:'Analisar'}),...faces);g.roll.extra=extra;g.roll.hits+=extra;return g
 }
 let g=start([2,2],2)
 assert.ok(res(g,/Determinação Imprudente/).available)
 g=play(g,'activate',{id:'base:Determinação Imprudente'})
 assert.equal(g.roll.dice.length,4);assert.equal(g.players[0].stats.Atraso,1)
 assert.ok(!res(start([5,6],0),/Determinação Imprudente/).available)
 assert.ok(res(start([5,2],0),/Determinação Imprudente/).available)
})
test('Exército de Um Homem Só ataca com a proficiência pedida pelo monstro',skip,()=>{
 const start=tts=>{
  let g=monster(mesa(['mark-harrigan','michael-mcglen'],{assets:[['Exército de Um Homem Só']],spots:['Rua Arborizada 1',GAZ]}),tts,{engaged:null,spot:null})
  const to=view(g,0).moves?.[0]?.spot
  at(g).spot=to
  g=play(g,'guided',{name:'Mover',spot:to})
  while(g.question&&!/Exército/.test(g.question.title))g=pick(g,/skip|Passar/)
  return pick(g,/atacar/i)
 }
 assert.equal(start(92500).roll.skill,'Determinação')
 assert.equal(start(COMUM).roll.skill,'Força')
})
test('Kate se concentra pelo resultado do teste, e Descobertas conta pistas colocadas',skip,()=>{
 const start=(clues,hits,assets=[])=>{
  const g=mesa(['kate-winthrop','michael-mcglen'],{assets:[assets]});g.players[0].stats.Pistas=clues
  return resolve(play(g,'guided',{name:'Analisar'}),hits)
 }
 const focus=g=>{let n=0;while(/Panorama/.test(g.question?.title||'')){g=pick(g,/Concentrar|→/);n++}return n}
 assert.equal(focus(start(1,3)),3)
 assert.equal(focus(start(2,2)),2)
 const two=start(1,3,['Descobertas Replicáveis'])
 assert.ok(!two.question.options.some(o=>/Descobertas/.test(o[1])))
 assert.ok(start(2,2,['Descobertas Replicáveis']).question.options.some(o=>/Descobertas/.test(o[1])))
})

// Arma Enfeitiçada
const FACA='base:Faca de Chefe de Cozinha'
const enchanted=(assets,weapon)=>{
 const g=monster(mesa(['zoey-samaras','michael-mcglen'],{assets:[['Arma Enfeitiçada',...assets]]}),COMUM)
 g.players[0].gear={'Arma Enfeitiçada':{seat:0,weapon}}
 return g
}
const enchant=(g,i=0)=>view(g,i).resources.find(r=>r.id.startsWith('enchantment:'))
test('Arma Enfeitiçada · passar no teste obriga a associar',skip,()=>{
 let g=mesa(['zoey-samaras','michael-mcglen'],{assets:[['Arma Enfeitiçada','Faca de Chefe de Cozinha']]})
 g=play(g,'activate',{id:'base:Arma Enfeitiçada'})
 while(g.question)g=play(g,'answer',{nonce:g.question.nonce,rows:[]})
 g=resolve(g,1)
 assert.match(g.question.title,/Arma Enfeitiçada/)
 assert.ok(!option(g,/Passar/))
 assert.throws(()=>play(g,'answer',{nonce:g.question.nonce,value:'skip'}))
 g=pick(g,/Faca/)
 assert.equal(g.players[0].gear['Arma Enfeitiçada'].weapon,FACA)
})
test('Arma Enfeitiçada · a rerrolagem exige usar a arma associada',skip,()=>{
 const start=selected=>play(hand(enchanted(['Faca de Chefe de Cozinha'],FACA),565000),'guided',{name:'Atacar',id:'m1',selected})
 assert.ok(!enchant(start(['mao-565000']))?.available)
 assert.ok(!enchant(start([]))?.available)
 const g=start([FACA])
 assert.ok(enchant(g).available)
 assert.ok(!enchant(play(g,'activate',{id:enchant(g).id,indices:[0]})).available)
})
test('Arma Enfeitiçada · o feitiço é descartado com a arma',skip,()=>{
 let g=hand(enchanted([],'mao-565000'),565000)
 g=play(g,'notes',{text:'controle'})
 assert.ok(g.players[0].assets.includes('Arma Enfeitiçada'))
 const kept=play(g,'card',{id:'mao-565000',op:'give',player:1})
 assert.ok(kept.players[0].assets.includes('Arma Enfeitiçada'))
 g=play(g,'card',{id:'mao-565000',op:'discard'})
 assert.ok(!g.players[0].assets.includes('Arma Enfeitiçada'))
 assert.ok(!g.players[0].gear['Arma Enfeitiçada'])
})
test('Base e Web concordam nas decisões e no Diário',skip,()=>{
 const read=f=>JSON.parse(readFileSync('private/biblioteca/'+f+'.json','utf8'))
 const enc=read('encontros').cartas,hab=read('habilidades').habilidades
 const ma=enc[53000].secoes[1],club=enc[60600].secoes[1]
 assert.equal(ma.abertura.interacao.tipo,'custo_opcional')
 assert.deepEqual(ma.desfechos.se_pagar.find(x=>x.tipo==='recuperar').vida,2)
 assert.deepEqual(club.abertura.passos_iniciais[0].vida,2)
 assert.deepEqual(club.desfechos.se_pagar.find(x=>x.tipo==='recuperar').sanidade,2)
 assert.equal(hab['565017:curar_sanidade_grimm'].efeitos[0].alvo,'investigador_ou_aliado_espaco')
 assert.equal(hab['62301:coleta_diario_eben'].prerequisitos.cidade,'Kingsport')
 assert.match(read('codice').regras[60].epico.habilidade,/1 horror/)
})

// Itens residuais dos lotes 38, 39, 57 e 58
test('#43 e #42 (Tiros na Escuridão) · recusa sorteia monstro separado em vez de pop determinístico',skip,()=>{
 const picks=new Set()
 for(let trial=0;trial<40;trial++){
  let g=mesa(['agnes-baker','tommy-muldoon'],{sc:'shots_in_the_dark',spots:['Docas do Rio','Docas do Rio']})
  const shPool=[...g.scenarioState.sheldon]
  assert.equal(shPool.length,5)
  const target=monster(g,24600,{id:'sh1',spot:'Docas do Rio',engaged:1,damage:99})
  void target
  g.turn=1;g.phase=0
  g.bag=[6]
  g=play(g,'guided',{name:'Atacar',id:'sh1'},1)
  g=resolve(g,1,{},1)
  assert.match(g.question.title,/O'Bannion/)
  g=pick(g,/Recusar/)
  assert.equal(g.scenarioState.sheldon.length,4)
  const missing=shPool.find(k=>!g.scenarioState.sheldon.includes(k))
  assert.ok(missing&&g.piles.monstros.includes(missing))
  picks.add(missing)
 }
 assert.ok(picks.size>=2,'Sorteio deveria variar entre os Sheldons separados, não escolher sempre o último: '+[...picks])
})

test('Alma Hill (953900) · duas fichas extras do Mito aguardam a conclusão da manchete antes da segunda ficha',skip,()=>{
 // 1) Espreitador (fase dos monstros): g.bag=[2,3] -> pop() saca 3 (Manchete) primeiro e 2 (Pista) depois
 let g=mesa(['agnes-baker','tommy-muldoon'],{sc:'feast_for_umordhoth',spots:['Sociedade Histórica','Sociedade Histórica']})
 monster(g,953900,{id:'alma',spot:'Sociedade Histórica',engaged:null})
 g.bag=[2,3]
 g.drawn=[]
 g.piles.manchetes=[keyOf(589924),...g.piles.manchetes.filter(k=>k!==keyOf(589924))]
 g.phase=1
 g=play(g,'monsters')
 assert.deepEqual(g.drawn,[3],'Segunda ficha (Pista) não pode ser sacada enquanto a manchete aguarda leitura')
 assert.equal(view(g,0).story?.op,'read')
 assert.equal(g.tokens.filter(t=>t.type==='Pista').length,0)
 // Concluir a manchete (ler -> passar/resolver teste) dispara então a segunda ficha (Pista)
 g=play(g,'storyChoice',{value:'read',expected:g.revision})
 if(view(g,0).story?.op==='test')g=play(g,'storyChoice',{value:'test',expected:g.revision})
 if(g.test)g=resolve(g,2,{},0)
 while(g.question)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options[0][0]},g.question.seat)
 assert.equal(g.story,null)
 assert.deepEqual(g.drawn,[3,2],'Após encerrar a manchete, a segunda ficha do Mito deve ser comprada e resolvida')
 assert.equal(g.tokens.filter(t=>t.type==='Pista').length,1)

 // 2) Derrota de Alma Hill com falha em Conhecimento (para quem derrotou = assento 1)
 let g2=mesa(['agnes-baker','tommy-muldoon'],{sc:'feast_for_umordhoth',spots:['Sociedade Histórica','Sociedade Histórica']})
 monster(g2,953900,{id:'alma2',spot:'Sociedade Histórica',engaged:1,damage:99})
 g2.bag=[2,3]
 g2.drawn=[]
 g2.piles.manchetes=[keyOf(589924),...g2.piles.manchetes.filter(k=>k!==keyOf(589924))]
 g2.turn=1;g2.phase=0
 g2=resolve(play(g2,'guided',{name:'Atacar',id:'alma2'},1),1,{},1)
 assert.equal(g2.test?.monsterEvent,'teste_derrota_mito')
 g2=resolve(g2,0,{},1)
 assert.deepEqual(g2.drawn,[3])
 assert.equal(view(g2,1).story?.op,'read')
 g2=play(g2,'storyChoice',{value:'read',expected:g2.revision},1)
 if(view(g2,1).story?.op==='test')g2=play(g2,'storyChoice',{value:'test',expected:g2.revision},1)
 if(g2.test)g2=resolve(g2,2,{},1)
 while(g2.question)g2=play(g2,'answer',{nonce:g2.question.nonce,value:g2.question.options[0][0]},g2.question.seat)
 assert.equal(g2.story,null)
 assert.deepEqual(g2.drawn,[3,2])
})

test('Ecos das Profundezas (#32) · janela somente após encontro na vizinhança e sem consumir ação',skip,()=>{
 let g=mesa(['agnes-baker','tommy-muldoon'],{sc:'echoes_of_the_deep',spots:['Observatório','Armazém']})
 g.track.Pistas=3
 g=play(g,'chapter',{step:'echoes29'})
 g.track.Pistas=2
 g.scenarioState.setAsideLinks=[32]
 g=play(g,'chapter',{step:'echoes31Attach'})
 assert.deepEqual(g.scenarioState.attachedLinks,[32])
 // Fase de ações na Ribeira sem encontro prévio: botão oculto e comando recusado
 g.players[0].spot='Armazém';g.players[0].used=[]
 assert.equal(view(g,0).scenarioState.echoesLink,null)
 assert.throws(()=>play(g,'chapter',{step:'echoesLinkTest',number:32}),/encontro/)
 // Fase de encontros: resolver um encontro guiado na Ribeira (33700) abre a janela de #32
 g.phase=2;g.done=[];g.turn=0
 const encKey=g.piles.ribeira[0]
 g.table.push({id:'enc-rib',key:encKey,owner:0,zone:'Mão',side:'front',encounter:'Armazém'})
 g=play(g,'card',{id:'enc-rib',op:'discard'})
 assert.equal(view(g,0).scenarioState.echoesLink,32)
 g.players[0].stats.Espólios=1
 g=play(g,'chapter',{step:'echoesLinkTest',number:32,loot:1})
 assert.equal(g.players[0].stats.Espólios,0)
 assert.equal(g.roll.skill,'Força')
 assert.deepEqual(g.players[0].used,[])
 // Falhar mantém #32 anexado, mas fecha a janela até outro encontro
 const gFail=resolve(structuredClone(g),0,{},0)
 assert.equal(gFail.scenarioMarkers||0,0)
 assert.equal(view(gFail,0).scenarioState.echoesLink,null)
 assert.throws(()=>play(gFail,'chapter',{step:'echoesLinkTest',number:32}),/encontro/)
 // Passar corta #32 e soma marcador sem gastar ação
 const gOk=resolve(g,1,{},0)
 assert.equal(gOk.scenarioMarkers,1)
 assert.deepEqual(gOk.scenarioState.attachedLinks,[])
 assert.deepEqual(gOk.players[0].used,[])
})

test('Sonhos de R\'lyeh (#110) · converter pistas da ficha do cenário em sucessos adicionais + Códice',skip,()=>{
 let g=mesa(['agnes-baker','tommy-muldoon'],{sc:'dreams_of_rlyeh',spots:['Hospital Congregacional','Hospital Congregacional']})
 g.track.Perdição=4
 g=play(g,'chapter',{step:'rlyeh107Flip',branch:117})
 const k110=g.piles.arquivo.find(k=>cards[k]?.name==='110')
 assert.ok(k110)
 g.piles.arquivo=g.piles.arquivo.filter(k=>k!==k110)
 g.table.push({id:'cod110',key:k110,zone:'Códice',side:'front',owner:null,spot:null,angle:0})
 g.players[0].spot=g.tokens.find(t=>t.rlyehTemple).spot
 g.track.Pistas=3
 g=play(g,'chapter',{step:'rlyeh110Call'})
 g=dice(g,6,6,6,6,1) // 4 sucessos
 // 0 pistas -> 4/5, mantém frente e 3 pistas
 const g0=play(structuredClone(g),'resolve',{scenarioClues:0})
 assert.equal(g0.status,'game')
 assert.equal(g0.track.Pistas,3)
 // Mais pistas do que há na ficha -> recusa
 assert.throws(()=>play(structuredClone(g),'resolve',{scenarioClues:4}),/pistas/)
 // 1 pista -> 4+1=5 -> vitória e 2 pistas restantes
 const gWin=play(g,'resolve',{scenarioClues:1})
 assert.equal(gWin.status,'Vitória')
 assert.equal(gWin.track.Pistas,2)
 assert.equal(gWin.table.find(c=>c.id==='cod110').side,'back')
 // Códice JS informa a conversão de pistas
 const [cod,codErr]=consultarCodice('dreams_of_rlyeh',{codice:[110],espaco:'templo',pistas:3,perdicao:0})
 assert.equal(codErr,null)
 assert.equal(cod.acoes.find(a=>a.carta===110)?.pistas_por_sucesso,1)
})

test('Orquestrador · POOL_CONDICOES_TTS usa Face para Motivado e Back para Fatigado',skip,()=>{
 const orq=JSON.parse(readFileSync('private/biblioteca/orquestrador.json','utf8'))
 assert.equal(orq.pool_condicoes.Motivado.lado_inicial,'Face')
 assert.equal(orq.pool_condicoes.Fatigado.lado_inicial,'Back')
})
