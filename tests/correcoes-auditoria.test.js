// Correções da auditoria dos lotes 01 a 64. Cada teste traz um controle que já funcionava.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,catalog,join,lobby,preview,view} from '../server/engine.js'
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
 g=play(g,'card',{id:'enc-rib',op:'discard',abandon:true})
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

// Pontos estruturais dos lotes 57, 58 e 59 (§419.2 Atraso, O Que Puder Ser Feito, Exército de Um Homem Só)
test('§419.2 Atraso · atraso na 1ª ação pula a 2ª no mesmo turno e não dispara Obstinado na rodada 2',skip,()=>{
 let g=monster(mesa(['mark-harrigan','kate-winthrop'],{assets:[['Exército de Um Homem Só','Retrato de Sophie'],[]],spots:['Rua Arborizada 1',GAZ]}),COMUM,{engaged:null,spot:null})
 const dest=view(g,0).moves[0].spot
 at(g).spot=dest
 g=play(g,'guided',{name:'Mover',spot:dest})
 g=pick(g,/atacar/i)
 g=resolve(g,1,{},0)
 assert.equal(g.players[0].stats.Atraso,1)
 assert.deepEqual(g.players[0].used,['Mover'])
 assert.equal(view(g,0).actionLimit,2)
 // Ações comuns são bloqueadas enquanto atrasado
 assert.throws(()=>play(g,'guided',{name:'Concentrar',key:'Força'}),/atrasado/i)
 assert.throws(()=>play(g,'action',{name:'Coletar recursos'}),/atrasado/i)
 // Levantar consome a 2ª ação ainda no mesmo turno
 g=play(g,'standUp')
 assert.equal(g.players[0].stats.Atraso,0)
 assert.equal(view(g,0).actionLimit,1)
 assert.deepEqual(g.players[0].used,['Mover'])
 assert.throws(()=>play(g,'standUp'),/não está atrasado/i)
 // Avança até a rodada 2: Mark tem 2 ações cheias e Obstinado não dispara
 g=play(play(play(play(g,'phase'),'phase'),'phase'),'phase')
 assert.equal(g.round,2)
 assert.equal(g.players[0].stats.Atraso,0)
 assert.equal(view(g,0).actionLimit,2)
 assert.equal(g.question,null)

 // Contraste: atrasado na última ação mantém atraso até a rodada 2, dispara Obstinado (curando Retrato de Sophie) e pula a 1ª ação da rodada 2
 let g2=mesa(['mark-harrigan','kate-winthrop'],{assets:[['Retrato de Sophie'],[]]})
 g2.players[0].gear={'Retrato de Sophie':{horror:2}}
 g2=play(g2,'action',{name:'Coletar recursos'})
 g2=play(g2,'guided',{name:'Concentrar',key:'Força'})
 g2.players[0].stats.Atraso=1
 // Sem ações restantes neste turno, não pode levantar ainda
 assert.throws(()=>play(g2,'standUp'),/ações restantes/i)
 // Avança fases 1 → 2 → 3 → Rodada 2 (Fase 0): continua atrasado e Obstinado abre no começo do turno
 g2=play(play(play(play(g2,'phase'),'phase'),'phase'),'phase')
 assert.equal(g2.players[0].stats.Atraso,1)
 assert.equal(view(g2,0).actionLimit,2)
 assert.match(g2.question?.title||'',/Obstinado/)
 g2=pick(g2,/sanidade|Concentrar/i)
 assert.equal(g2.players[0].gear['Retrato de Sophie'].horror,1)
 // Ainda atrasado: ação comum bloqueada até levantar
 assert.throws(()=>play(g2,'action',{name:'Coletar recursos'}),/atrasado/i)
 g2=play(g2,'standUp')
 assert.equal(g2.players[0].stats.Atraso,0)
 assert.equal(view(g2,0).actionLimit,1)
 assert.deepEqual(g2.players[0].used,[])
 // Consegue fazer 1 ação real e volta com 2 na rodada 3
 g2=play(g2,'action',{name:'Coletar recursos'})
 assert.equal(g2.players[0].used.length,1)
 g2=play(play(play(play(g2,'phase'),'phase'),'phase'),'phase')
 assert.equal(view(g2,0).actionLimit,2)
 assert.equal(g2.players[0].stats.Atraso,0)
})

test('§419.2 e §419.5 · fora do turno, troca de rodada, Marie, Carson, Motivado, Método Científico e O Relógio Vermelho',skip,()=>{
 // 1) Winifred copia Kate na rodada 1 → pula a 1ª ação no próprio turno ainda na rodada 1
 let g=mesa(['kate-winthrop','winifred-habbamock'],{assets:[[],['O Que Puder Ser Feito']]})
 g=play(g,'action',{name:'Coletar recursos'},0)
 assert.match(g.question?.title||'',/O Que Puder Ser Feito/)
 g=pick(g,/^delay/)
 assert.equal(g.players[1].stats.Atraso,1)
 g=play(g,'action',{name:'Coletar recursos'},1)
 assert.equal(g.players[1].stats.Dinheiro,4)
 assert.equal(g.players[1].stats.Atraso,1)
 g=play(g,'next',{},0)
 assert.equal(g.turn,1)
 assert.throws(()=>play(g,'guided',{name:'Concentrar',key:'Força'},1),/atrasado/i)
 g=play(g,'standUp',{},1)
 assert.equal(g.players[1].stats.Atraso,0)
 assert.equal(view(g,1).actionLimit,2) // +1 da ação copiada − 1 da ação pulada, com 1 ação já em used
 assert.equal(view(g,1).actionLimit-g.players[1].used.length,1)
 g=play(g,'guided',{name:'Concentrar',key:'Força'},1)
 assert.equal(view(g,1).actionLimit-g.players[1].used.length,0)

 // 2) §419.5 na troca de rodada: Winifred atrasada na rodada 1 não pode pagar atraso na rodada 2 antes de levantar
 let g2=mesa(['kate-winthrop','winifred-habbamock'],{assets:[[],['O Que Puder Ser Feito']]})
 g2.players[1].stats.Atraso=1
 g2=play(play(play(play(g2,'phase'),'phase'),'phase'),'phase')
 assert.equal(g2.players[1].stats.Atraso,1)
 g2=play(g2,'action',{name:'Coletar recursos'},0)
 assert.equal(g2.question,null,'Winifred já atrasada não pode pagar novo atraso (§419.5)')

 // 3) Marie atrasada não age nem dispara Veludo Esfumaçado ao levantar
 let gM=mesa(['marie-lambeau','kate-winthrop'])
 gM.players[0].stats.Atraso=1
 assert.throws(()=>play(gM,'action',{name:'Coletar recursos'},0),/atrasado/i)
 gM=play(gM,'standUp',{},0)
 assert.equal(gM.players[0].stats.Atraso,0)
 assert.equal(gM.question,null)
 gM=play(gM,'action',{name:'Coletar recursos'},0)
 assert.match(gM.question?.title||'',/Veludo Esfumaçado/)

 // 4) Carson atrasado pagando Como Desejar levanta sem coletar $1 e preserva Coletar para o próprio turno
 let gC=mesa(['kate-winthrop','carson-sinclair'],{assets:[[],['Como Desejar']]})
 gC.players[1].stats.Atraso=1
 gC.players[1].focus=['Influência']
 gC=play(gC,'action',{name:'Coletar recursos'},0)
 assert.match(gC.question?.title||'',/Como Desejar/)
 gC=pick(gC,/Influência/)
 assert.ok(!gC.bonusAction)
 assert.equal(gC.players[1].stats.Atraso,0)
 assert.equal(gC.players[1].stats.Dinheiro,3)
 assert.deepEqual(gC.players[1].used,[])
 gC=play(gC,'next',{},0)
 gC=play(gC,'action',{name:'Coletar recursos'},1)
 assert.equal(gC.players[1].stats.Dinheiro,4)

 // 5) Motivado e atrasado no fim do turno: virar Motivado levanta o marcador e pula a ação extra
 let gMot=mesa(['kate-winthrop','michael-mcglen'])
 gMot.players[0].mood='Motivado'
 gMot=play(gMot,'action',{name:'Coletar recursos'},0)
 gMot=play(gMot,'guided',{name:'Concentrar',key:'Observação'},0)
 gMot.players[0].stats.Atraso=1
 const moodOpp=view(gMot,0).opportunities.find(o=>o.key==='mood')
 assert.ok(moodOpp)
 gMot=play(gMot,'opportunity',{key:'mood',value:'yes',expected:gMot.revision},0)
 assert.equal(gMot.players[0].mood,'Fatigado')
 assert.equal(gMot.players[0].stats.Atraso,0)
 assert.equal(view(gMot,0).actionLimit-gMot.players[0].used.length,0)
 gMot=play(play(play(play(gMot,'phase'),'phase'),'phase'),'phase')
 assert.equal(view(gMot,0).actionLimit,2)

 // 6) Método Científico atrasado: virar levanta o marcador em vez de abrir Analisar extra
 let gSci=doom(mesa(['agatha-crane','michael-mcglen'],{assets:[['Método Científico','Determinação Imprudente'],[]]}),EST,2)
 gSci.players[0].stats.Pistas=1
 gSci=play(gSci,'guided',{name:'Defender'},0)
 gSci=dice(gSci,2,6,6)
 gSci=play(gSci,'activate',{id:'base:Determinação Imprudente'},0)
 assert.equal(gSci.players[0].stats.Atraso,1)
 gSci=resolve(gSci,2,{count:2},0)
 assert.match(gSci.question?.title||'',/Método Científico/)
 gSci=pick(gSci,/scientific/)
 assert.equal(gSci.players[0].stats.Atraso,0)
 assert.ok(!gSci.bonusAction)
 assert.ok(gSci.players[0].assets.includes('Princípio Esotérico'))

 // 7) O Relógio Vermelho remove o atraso antes de precisar pular a 2ª ação
 let gClk=hand(mesa(['kate-winthrop','michael-mcglen'],{assets:[['Determinação Imprudente'],[]]}),90900,0)
 gClk.players[0].stats.Pistas=1
 gClk.players[0].spot=GAZ
 gClk=play(gClk,'guided',{name:'Analisar'},0)
 gClk=dice(gClk,2,2,2,2)
 gClk=play(gClk,'activate',{id:'base:Determinação Imprudente'},0)
 gClk=resolve(gClk,0,{},0)
 assert.match(gClk.question?.title||'',/Relógio Vermelho/)
 gClk=pick(gClk,/Remover atraso/)
 assert.equal(gClk.players[0].stats.Atraso,0)
 assert.equal(gClk.players[0].mood,'Motivado')
 assert.equal(view(gClk,0).actionLimit-gClk.players[0].used.length,1)
 gClk=play(gClk,'action',{name:'Coletar recursos'},0)
 assert.equal(gClk.players[0].stats.Dinheiro,4)
})

test('O Que Puder Ser Feito (711300) · rola acervo do outro + 1, prévia, Trocar e Método Científico',skip,()=>{
 // Kate com 5 dados (Obs 4 + foco) → Winifred (Obs 3) rola 6 dados na prévia e na rolagem real
 const runAnalyse=(withFocus)=>{
  let g=mesa(['kate-winthrop','winifred-habbamock'],{assets:[[],['O Que Puder Ser Feito']]})
  g.players[0].stats.Pistas=1
  g.players[1].stats.Pistas=1
  if(withFocus)g.players[0].focus=['Observação']
  g=play(g,'guided',{name:'Analisar'},0)
  const kateDice=g.roll.dice.length
  g=resolve(g,1,{},0)
  while(g.question&&/Veja o Panorama/.test(g.question.title))g=pick(g,/Passar/)
  assert.match(g.question?.title||'',/O Que Puder Ser Feito/)
  g=pick(g,/^delay/)
  assert.equal(g.bonusAction?.dicePool,kateDice+1)
  const plan=preview(g,1,{a:'guided',name:'Analisar'})
  assert.equal(plan.count,kateDice+1)
  g=play(g,'guided',{name:'Analisar'},1)
  return {kateDice,winiDice:g.roll.dice.length}
 }
 const r5=runAnalyse(true)
 assert.deepEqual([r5.kateDice,r5.winiDice],[5,6])
 const r4=runAnalyse(false)
 assert.deepEqual([r4.kateDice,r4.winiDice],[4,5])

 // Trocar é oferecido tanto a O Que Puder Ser Feito quanto a Como Desejar
 let gTr=mesa(['kate-winthrop','winifred-habbamock','carson-sinclair'],{assets:[[],['O Que Puder Ser Feito'],['Como Desejar']],spots:[EST,EST,EST]})
 gTr.players[2].focus=['Influência']
 gTr=play(gTr,'trade',{player:1,key:'Dinheiro',amount:1},0)
 assert.match(gTr.question?.title||'',/O Que Puder Ser Feito · Trocar/)
 gTr=pick(gTr,/^delay/)
 gTr=play(gTr,'trade',{player:2,key:'Dinheiro',amount:1},1)
 assert.match(gTr.question?.title||'',/Como Desejar · Trocar/)
 gTr=pick(gTr,/Influência/)
 gTr=play(gTr,'trade',{player:0,key:'Dinheiro',amount:1},2)
 assert.equal(gTr.bonusAction,null)

 // Método Científico (ação extra não copiada) oferece cópia a Como Desejar
 let gMc=doom(mesa(['agatha-crane','carson-sinclair'],{assets:[['Método Científico'],['Como Desejar']]}),EST,2)
 gMc.players[0].stats.Pistas=1
 gMc.players[1].stats.Pistas=1
 gMc.players[1].focus=['Observação']
 gMc=play(gMc,'guided',{name:'Defender'},0)
 gMc=resolve(gMc,2,{count:2},0)
 gMc=pick(gMc,/scientific/)
 // Carson pode ter recebido oferta de Defender antes ou depois; pula se houver
 while(gMc.question&&/Como Desejar · Defender/.test(gMc.question.title))gMc=pick(gMc,/Passar/)
 assert.equal(gMc.bonusAction?.name,'Analisar')
 gMc=play(gMc,'guided',{name:'Analisar'},0)
 gMc=resolve(gMc,1,{},0)
 assert.match(gMc.question?.title||'',/Como Desejar · Analisar/)
})

test('Exército de Um Homem Só (710500) · reage antes do ataque na Fase 1 e libera cópia na Fase 1 (§401.3)',skip,()=>{
 let g=mesa(['mark-harrigan','winifred-habbamock'],{assets:[['Exército de Um Homem Só'],['O Que Puder Ser Feito']],spots:[EST,GAZ]})
 monster(g,952400,{id:'byak',spot:'Rua Arborizada 1',engaged:null})
 monster(g,COMUM,{id:'mWini',spot:GAZ,engaged:null})
 g.phase=1;g.monsterRound=0
 const markVida=g.players[0].stats.Vida,markSan=g.players[0].stats.Sanidade
 g=play(g,'monsters')
 // Se houver empate de ativação entre monstros, escolhe o Byakhee que vai até Mark
 while(g.question&&/Qual monstro ativar/.test(g.question.title))g=pick(g,/byak|Byakhee/)
 // Exército de Um Homem Só deve abrir ANTES de o Byakhee atacar Mark!
 assert.match(g.question?.title||'',/Exército de Um Homem Só/)
 assert.equal(g.players[0].stats.Vida,markVida)
 assert.equal(g.players[0].stats.Sanidade,markSan)
 g=pick(g,/atacar/i)
 assert.equal(g.test?.name,'Atacar')
 const markPool=g.roll.dice.length
 // Mark derrota o Byakhee antes da etapa de ataques → sofre 0 dano e 0 horror!
 g=resolve(g,5,{},0)
 while(g.question&&/Byakhee/.test(g.question.title))g=pick(g,/Passar/)
 assert.equal(at(g,'byak'),undefined)
 assert.equal(g.players[0].stats.Vida,markVida)
 assert.equal(g.players[0].stats.Sanidade,markSan)
 // Winifred recebe oferta de O Que Puder Ser Feito na Fase 1 (§401.3) com acervo markPool + 1
 assert.match(g.question?.title||'',/O Que Puder Ser Feito · Atacar/)
 g=pick(g,/^delay/)
 g=play(g,'guided',{name:'Atacar',id:'mWini'},1)
 assert.equal(g.roll.dice.length,markPool+1)
})

test('Cérebro JS · janela acao é bloqueada quando estado.atrasado é verdadeiro (§419.2)',skip,()=>{
 const blocked=brain.compilarHabilidade('702300:repetir_acao_bruxa',{cartas:[702300],recursos:{acoes_restantes:2,acoes_realizadas:1},estado:{atrasado:true},evento:{janela:'acao',ator:'proprio'}})[0]
 assert.equal(blocked.ok,false)
 assert.ok(blocked.motivos.includes('investigador_atrasado'))
 const ok=brain.compilarHabilidade('702300:repetir_acao_bruxa',{cartas:[702300],recursos:{acoes_restantes:2,acoes_realizadas:1},estado:{atrasado:false},evento:{janela:'acao',ator:'proprio'}})[0]
 assert.equal(ok.ok,true)
})

// Ajustes finos finais dos lotes 59 a 64 (Canivete, analisar_pista, Diário Perdido e §004)
test('Canivete (709900) · Enorme, Implacável sem reengajar, Relógio Vermelho, Serviçal/Carniceiro e controle de derrota',skip,()=>{
 // 1) Evadir Enorme (Tumulto Violento 23500) dispara Canivete e causa 1 dano
 let gEn=monster(mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]]}),ENORME,{engaged:null})
 gEn=resolve(play(gEn,'guided',{name:'Evadir'}),1)
 assert.match(gEn.question?.title||'',/Canivete/)
 gEn=pick(gEn,/Causar 1 dano/)
 assert.equal(at(gEn).damage,1)
 assert.equal(view(gEn,0).blocked,false)

 // 2) Evadir Implacável (Caçador Frenético 950900) + Canivete causa 1 dano SEM reengajar antes da ação adicional
 let gImp=monster(mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]]}),IMPLACAVEL,{engaged:0})
 gImp=resolve(play(gImp,'guided',{name:'Evadir'}),1)
 assert.match(gImp.question?.title||'',/Canivete/)
 gImp=pick(gImp,/Causar 1 dano/)
 assert.equal(at(gImp).damage,1)
 assert.equal(at(gImp).engaged,null,'Dano do Canivete em Implacável evadido não pode reengajar antes da ação adicional')
 assert.equal(view(gImp,0).blocked,false)
 // Ação adicional: Mover sai livremente do espaço; em outra ramificação, ficar e coletar reengaja depois da ação
 const dest=view(gImp,0).moves[0].spot
 const gMoved=play(structuredClone(gImp),'guided',{name:'Mover',spot:dest})
 assert.equal(gMoved.players[0].spot,dest)
 assert.equal(at(gMoved).engaged,null)
 const gStayed=play(gImp,'action',{name:'Coletar recursos'})
 assert.equal(at(gStayed).engaged,0)

 // 3) O Relógio Vermelho (90900) desengajando e movendo dispara Canivete contra monstro (comum, Enorme ou Implacável) que ficou para trás
 for(const [tts,engaged] of [[COMUM,0],[ENORME,null],[IMPLACAVEL,0]]){
  let gClk=hand(mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]],spots:[GAZ,EST]}),90900,0)
  const startSpot=view(gClk,0).unstable[0]===GAZ?EST:GAZ
  gClk.players[0].spot=startSpot
  monster(gClk,tts,{engaged,spot:startSpot})
  gClk.players[0].stats.Atraso=0
  gClk=play(gClk,'stat',{key:'Atraso',delta:1})
  assert.match(gClk.question?.title||'',/Relógio Vermelho/)
  gClk=pick(gClk,/Remover atraso/)
  assert.notEqual(gClk.players[0].spot,startSpot)
  assert.match(gClk.question?.title||'',/Canivete/)
  gClk=pick(gClk,/Causar 1 dano/)
  assert.equal(at(gClk).damage,1)
  assert.equal(at(gClk).engaged,null)
 }

 // 4) Serviçal do Abismo (954100) arrastando ao falhar Evadir deixa outro monstro para trás → Canivete atinge quem ficou para trás
 let gAbyss=mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]],spots:[EST,GAZ]})
 const abyssStart=view(gAbyss,0).unstable[0]===EST?GAZ:EST
 gAbyss.players[0].spot=abyssStart
 monster(gAbyss,954100,{id:'abyss',spot:abyssStart,engaged:0})
 monster(gAbyss,952400,{id:'other',spot:abyssStart,engaged:0})
 gAbyss=resolve(play(gAbyss,'guided',{name:'Evadir'}),0)
 while(gAbyss.question&&/Serviçal do Abismo/.test(gAbyss.question.title))gAbyss=pick(gAbyss,/./)
 assert.notEqual(gAbyss.players[0].spot,abyssStart)
 assert.match(gAbyss.question?.title||'',/Canivete/)
 assert.match(gAbyss.question.options[0][1],/Byakhee/)
 gAbyss=pick(gAbyss,/Causar 1 dano/)
 assert.equal(at(gAbyss,'other').damage,1)
 assert.equal(at(gAbyss,'abyss').damage,0)

 // 5) Carniceiro Mergulhante (951500) arrastando para o espaço com maior perdição deixa outro monstro para trás → Canivete atinge quem ficou
 let gButch=doom(mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]],spots:[EST,GAZ]}),GAZ,2)
 monster(gButch,COMUM,{id:'butch',spot:EST,engaged:0})
 monster(gButch,952400,{id:'left',spot:EST,engaged:0})
 gButch.steps=[{type:'monsterEvent',key:at(gButch,'butch').key,id:'butch',i:0,event:'apos_ataque_monstro',kind:'arrastar_para_maior_perdicao',spot:EST}]
 gButch=play(gButch,'notes',{text:'arrastar'})
 assert.equal(gButch.players[0].spot,GAZ)
 assert.match(gButch.question?.title||'',/Canivete/)
 assert.match(gButch.question.options[0][1],/Byakhee/)
 gButch=pick(gButch,/Causar 1 dano/)
 assert.equal(at(gButch,'left').damage,1)
 assert.equal(at(gButch,'butch').damage,0)

 // 6) Controle: derrota por ataque não dispara Canivete
 let gKill=monster(mesa(['jenny-barnes','michael-mcglen'],{assets:[['Canivete'],[]]}),COMUM,{engaged:0,damage:99})
 gKill=resolve(play(gKill,'guided',{name:'Atacar',id:'m1'}),1)
 assert.equal(at(gKill),undefined)
 assert.equal(gKill.question,null)
})

test('Diário Perdido (90500) · reage ao espólio devolvido por Sangue de Bruxa (702300), inclusive em Ecos das Profundezas',skip,()=>{
 let g=hand(mesa(['marie-lambeau','michael-mcglen'],{assets:[['Sangue de Bruxa'],[]]}),90500,0,{horror:2})
 g.players[0].stats.Espólios=1
 // 1º gasto na rodada: Sangue de Bruxa devolve 1 (saldo 1 → 1) e Diário Perdido cura 1 horror (2 → 1)
 g=play(g,'stat',{key:'Espólios',delta:-1})
 assert.equal(g.players[0].stats.Espólios,1)
 assert.match(g.question?.title||'',/Diário Perdido/)
 g=pick(g,/^yes/)
 assert.equal(g.table.find(c=>c.id==='mao-90500').horror,1)

 // 2º gasto na mesma rodada: Sangue de Bruxa já usado → saldo 1 → 0, Diário não reage
 g=play(g,'stat',{key:'Espólios',delta:-1})
 assert.equal(g.players[0].stats.Espólios,0)
 assert.equal(g.question,null)

 // Ecos das Profundezas (echoesLinkTest): gastar espólio com Sangue de Bruxa devolve e aciona Diário Perdido
 let gEco=hand(mesa(['marie-lambeau','michael-mcglen'],{sc:'echoes_of_the_deep',spots:['Armazém','Observatório'],assets:[['Sangue de Bruxa'],[]]}),90500,0,{horror:1})
 gEco.track.Pistas=3
 gEco=play(gEco,'chapter',{step:'echoes29'})
 gEco.track.Pistas=2
 gEco.scenarioState.setAsideLinks=[32]
 gEco.players[0].spot='Observatório'
 gEco=play(gEco,'chapter',{step:'echoes31Attach'})
 gEco.players[0].spot='Armazém'
 gEco.scenarioState.echoesLinkWindow={seat:0,number:32,round:gEco.round}
 gEco.players[0].stats.Espólios=1
 gEco=play(gEco,'chapter',{step:'echoesLinkTest',number:32,loot:1})
 assert.equal(gEco.players[0].stats.Espólios,1)
 gEco=resolve(gEco,1,{},0)
 assert.match(gEco.question?.title||'',/Diário Perdido/)
 gEco=pick(gEco,/^yes/)
 assert.equal(gEco.table.find(c=>c.id==='mao-90500').horror,0)
})

test('§004 Coleta simultânea · Daniela/Violino + Carregador do Hotel e Doador Estimado + Violão do Peter',skip,()=>{
 // 1) Daniela + Carregador do Hotel (Costa de Innsmouth): escolher Daniela antes rende +$2 no total; ordem inversa rende +$1
 const startDan=()=>{
  const g=hand(mesa(['daniela-reyes','michael-mcglen'],{sc:'tyrants_of_ruin',spots:['Refinaria Marsh','Gazeta de Arkham']}),62307,0)
  g.players[0].stats.Dinheiro=0
  return g
 }
 let g1=play(startDan(),'action',{name:'Coletar recursos'})
 assert.equal(g1.question?.title,'Escolha o próximo efeito')
 g1=pick(g1,/Amor pelo Trabalho/)
 g1=pick(g1,/Força/)
 assert.equal(g1.question,null)
 assert.equal(g1.players[0].stats.Dinheiro,2)
 assert.deepEqual(g1.players[0].focus,['Força'])

 let g2=play(startDan(),'action',{name:'Coletar recursos'})
 g2=pick(g2,/Carregador do Hotel/)
 assert.match(g2.question?.title||'',/Amor pelo Trabalho/)
 g2=pick(g2,/Força/)
 assert.equal(g2.players[0].stats.Dinheiro,1)

 // 2) Violino de Patrice + Carregador do Hotel: escolher Violino antes rende +$1 extra ao dono
 let gVio=hand(mesa(['patrice-hathaway','michael-mcglen'],{sc:'tyrants_of_ruin',spots:['Refinaria Marsh','Ponta do Falcão'],assets:[['Violino de Patrice'],[]]}),62307,0)
 gVio.players[0].stats.Dinheiro=0
 gVio=play(gVio,'action',{name:'Coletar recursos'})
 assert.equal(gVio.question?.title,'Escolha o próximo efeito')
 gVio=pick(gVio,/Violino/)
 gVio=pick(gVio,/Conhecimento/)
 gVio=pick(gVio,/Conhecimento/) // Patrice aceita focar Conhecimento
 gVio=pick(gVio,/Passar/) // parceiro passa
 assert.equal(gVio.question,null)
 assert.equal(gVio.players[0].stats.Dinheiro,2)

 // 3) Doador Estimado (42400) + Violão do Peter (705200) na Zona Sul: focar Influência primeiro libera 0/2 escolhidos
 let gPet=hand(mesa(['peter-chamine','michael-mcglen'],{sc:'tyrants_of_ruin',spots:['Pensão da Ma','Igreja Sul'],assets:[['Violão do Peter'],[]]}),42400,0)
 gPet.players[0].stats.Espólios=1
 gPet=play(gPet,'action',{name:'Coletar recursos'})
 assert.equal(gPet.question?.title,'Escolha o próximo efeito')
 gPet=pick(gPet,/Doador Estimado/)
 gPet=pick(gPet,/Influência/)
 assert.match(gPet.question?.title||'',/Violão do Peter · 0\/2 escolhidos/)
 gPet=pick(gPet,/J0/)
 gPet=pick(gPet,/J1/)
 assert.match(gPet.question?.title||'',/Violão do Peter/)

 // 4) Controles: Carregador sozinho paga sem pergunta; Doador sem espólio não entra no seletor de ordem
 let gSolo=hand(mesa(['michael-mcglen','kate-winthrop'],{sc:'tyrants_of_ruin',spots:['Refinaria Marsh','Gazeta de Arkham']}),62307,0)
 gSolo.players[0].focus=['Força']
 gSolo.players[0].stats.Dinheiro=0
 gSolo=play(gSolo,'action',{name:'Coletar recursos'})
 assert.equal(gSolo.question,null)
 assert.equal(gSolo.players[0].stats.Dinheiro,2)

 let gNoLoot=hand(mesa(['peter-chamine','michael-mcglen'],{sc:'tyrants_of_ruin',spots:['Pensão da Ma','Igreja Sul'],assets:[['Violão do Peter'],[]]}),42400,0)
 gNoLoot.players[0].stats.Espólios=0
 gNoLoot=play(gNoLoot,'action',{name:'Coletar recursos'})
 assert.match(gNoLoot.question?.title||'',/Violão do Peter · 0\/1 escolhidos/)
})

test('§004 Fim de turno · Guerra de Desgaste antes de Motivado libera ação extra sem engajamento e precede próximo turno',skip,()=>{
 // 1) Guerra de Desgaste antes de Motivado: derrota o monstro engajado (Vida 2), vira Motivado e move na ação extra
 let g=monster(mesa(['mark-harrigan','jenny-barnes'],{assets:[['Guerra de Desgaste'],['Cobrando Favores']]}),COMUM,{engaged:0,damage:1}) // resta 2 de vida (Carniceiro hp 3)
 g.players[0].mood='Motivado'
 g.players[0].used=['Coletar recursos','Concentrar']
 g=play(g,'next')
 // Guerra de Desgaste abre ANTES de passar o turno e ANTES de Cobrando Favores de Jenny!
 assert.equal(g.turn,0)
 assert.equal(g.test,null)
 assert.match(g.question?.title||'',/Guerra de Desgaste/)
 g=pick(g,/Sofrer 3 danos diretos/)
 assert.equal(at(g),undefined,'Monstro derrotado por Guerra de Desgaste')
 assert.match(g.question?.title||'',/Motivado/)
 g=pick(g,/^yes/)
 assert.equal(g.turn,0)
 assert.equal(g.players[0].mood,'Fatigado')
 assert.equal(view(g,0).blocked,false)
 assert.equal(view(g,0).actionLimit-g.players[0].used.length,1)
 const dest=view(g,0).moves[0].spot
 g=play(g,'guided',{name:'Mover',spot:dest})
 assert.equal(g.players[0].spot,dest)
 // Ao encerrar de vez, Guerra de Desgaste NÃO reabre no mesmo turno e passa para Jenny (abrindo Cobrando Favores)
 monster(g,COMUM,{id:'m2',spot:dest,engaged:0})
 g=play(g,'next')
 assert.equal(g.turn,1)
 assert.equal(g.test?.name,'Cobrando Favores')

 // 2) Ordem inversa: Motivado pela oportunidade antes de next continua abrindo Guerra no fim real
 let gInv=monster(mesa(['mark-harrigan','michael-mcglen'],{assets:[['Guerra de Desgaste'],[]]}),COMUM,{engaged:0})
 gInv.players[0].mood='Motivado'
 gInv.players[0].used=['Coletar recursos','Trocar']
 const opp=view(gInv,0).opportunities.find(o=>o.key==='mood')
 gInv=play(gInv,'opportunity',{key:opp.key,value:'yes',expected:gInv.revision})
 gInv=play(gInv,'guided',{name:'Concentrar',key:'Força'})
 gInv=play(gInv,'next')
 assert.match(gInv.question?.title||'',/Guerra de Desgaste/)
})

test('Cérebro JS · analisar_pista usa op dedicada (apos_analisar) sem encadear receber_pista (lotes 59–61)',skip,()=>{
 const checks=[
  ['703300:nas_estrelas',{cartas:[703300],recursos:{pistas:1},evento:{janela:'apos_remover_perdicao',ator:'proprio',quantidade:2}}],
  ['703000:analisar_por_horror',{cartas:[703000],recursos:{pistas:1},evento:{janela:'apos_sofrer_horror',ator:'proprio',horror:1}}],
  ['565518:analisar_extra_estatua',{cartas:[565518],recursos:{pistas:1},evento:{janela:'apos_analisar',ator:'proprio'}}],
  ['565701:analisar_tetsuo',{cartas:[565701],recursos:{pistas:1},evento:{janela:'apos_derrotar_monstro',ator:'proprio',tipo_acao:'atacar'}}],
  ['709100:pista_extra_analise',{cartas:[709100],evento:{janela:'apos_analisar',ator:'proprio',sucessos:2}}],
 ]
 for(const [id,ctx] of checks){
  const [res,err]=brain.compilarHabilidade(id,ctx)
  assert.equal(err,null,id)
  assert.equal(res.ok,true,id+': '+JSON.stringify(res.motivos))
  assert.ok(res.efeitos_ops.some(o=>o.op==='analisar_pista'&&o.origem_tipo==='analisar_pista'),id)
  assert.ok(res.eventos_em_cadeia.includes('apos_analisar'),id)
  assert.ok(!res.eventos_em_cadeia.includes('receber_pista'),id+' não pode encadear receber_pista')
 }
 // Controle: Princípio Esotérico ganha pista real -> continua em alterar_pista + receber_pista
 const [esot,eErr]=brain.compilarHabilidade('710100:principio_esoterico',{cartas:[710100],estado:{lado_ativo:'Face'},evento:{janela:'apos_receber_pista',ator:'proprio'}})
 assert.equal(eErr,null)
 assert.equal(esot.ok,true)
 assert.ok(esot.efeitos_ops.some(o=>o.op==='alterar_pista'&&o.origem_tipo==='ganhar_pista'))
 assert.ok(esot.eventos_em_cadeia.includes('receber_pista'))
})

// Revisão autorizada de Bob Jenkins (992600–992900) e Nathaniel Cho (993000–993400)
test('Bob Jenkins (992600–992900) · papéis, bloqueio de troca, Negociador, Suborno em Enorme/Implacável, Exposição e §419.2',skip,()=>{
 assert.deepEqual(catalog.people['bob-jenkins'].roles,['Guardião','Rebelde'])
 assert.deepEqual(catalog.people['nathaniel-cho'].roles,['Guardião','Rebelde'])

 // 1) Moedas Amaldiçoadas e Luvas de Boxe não podem ser trocadas nem vendidas com Negociador (nem itens emprestados)
 let gTr=mesa(['bob-jenkins','nathaniel-cho'],{spots:[EST,EST],assets:[['Moedas Amaldiçoadas'],['Luvas de Boxe']]})
 assert.throws(()=>play(gTr,'trade',{player:1,key:'Moedas Amaldiçoadas',amount:1},0),/Quantidade inválida|não pode ser trocado/)
 gTr.turn=1
 assert.throws(()=>play(gTr,'trade',{player:0,key:'Luvas de Boxe',amount:1},1),/Quantidade inválida|não pode ser trocado/)
 gTr.turn=0
 assert.throws(()=>play(gTr,'card',{id:'base:Moedas Amaldiçoadas',op:'give',player:1},0),/não pode ser trocado/)
 gTr.turn=1
 assert.throws(()=>play(gTr,'card',{id:'base:Luvas de Boxe',op:'give',player:0},1),/não pode ser trocado/)

 // Negociador não oferece Moedas Amaldiçoadas nem item emprestado por Exposição
 let gNeg=mesa(['bob-jenkins','kate-winthrop'],{spots:[EST,EST],assets:[['Moedas Amaldiçoadas','Exposição'],[]]})
 gNeg=hand(gNeg,51500,0) // item próprio ($3? -> +$4)
 gNeg=hand(gNeg,51600,1) // item de Kate emprestado a Bob
 gNeg.loans=[{from:1,to:0,item:'mao-51600',round:gNeg.round,used:false}]
 gNeg.steps=[{type:'effects',i:0,batch:[{title:'Negociador',source:'bob-jenkins',result:'sellItem',optional:true,frequency:'always'}]}]
 gNeg=play(gNeg,'notes',{text:'abrir negociador'})
 assert.match(gNeg.question?.title||'',/Negociador/)
 const sellOpts=gNeg.question.options.map(o=>o[1])
 assert.ok(sellOpts.some(t=>/Enciclopédia/.test(t)))
 assert.ok(sellOpts.every(t=>!/Moedas Amaldiçoadas/.test(t)&&!/51600/.test(t)))

 // 2) Suborno (992800) funciona em Enorme humano (23500) e Implacável humano (951400), desengaja, bloqueia Fase 1 e funciona estando Atrasado
 for(const [tts,engaged] of [[ENORME,null],[951400,0]]){
  let gBr=monster(mesa(['bob-jenkins','kate-winthrop'],{spots:[EST,EST],assets:[['Suborno'],[]]}),tts,{engaged})
  gBr.players[0].stats.Atraso=1 // Suborno não é ação (§419.2)
  gBr.players[0].stats.Dinheiro=1
  const briber=view(gBr,0).opportunities.find(o=>o.key.startsWith('992800:'))
  assert.ok(briber,'Suborno deve estar disponível para '+tts)
  gBr=play(gBr,'opportunity',{key:briber.key,value:briber.options[0][0],expected:gBr.revision})
  assert.equal(gBr.players[0].stats.Dinheiro,0)
  assert.equal(view(gBr,0).blocked,false,'Suborno deve desengajar '+tts)
  assert.equal(view(gBr,1).blocked,false,'Suborno deve desengajar todos os investigadores em '+tts)
  const bobHp=gBr.players[0].stats.Vida,bobSan=gBr.players[0].stats.Sanidade
  gBr.phase=1;gBr.monsterRound=0
  gBr=play(gBr,'monsters')
  assert.equal(gBr.players[0].stats.Vida,bobHp,'Subornado não pode atacar na Fase 1: '+tts)
  assert.equal(gBr.players[0].stats.Sanidade,bobSan)
  // Na rodada seguinte volta a engajar/ativar normalmente
  gBr.round++
  if(tts===ENORME)assert.equal(view(gBr,0).blocked,true)
 }

 // 3) Exposição (992900) exclui Moedas Amaldiçoadas e Luvas de Boxe e impede reuso do mesmo item em 3º jogador
 let gExp=mesa(['bob-jenkins','kate-winthrop','mark-harrigan'],{spots:[EST,EST,EST],assets:[['Moedas Amaldiçoadas','Luvas de Boxe','Exposição'],[],[]]})
 gExp=hand(gExp,51500,0)
 const shareKate=view(gExp,0).opportunities.find(o=>o.key==='992900:share@1')
 assert.ok(shareKate)
 assert.deepEqual(shareKate.options.map(o=>o[0]),['mao-51500'])
 gExp=play(gExp,'opportunity',{key:shareKate.key,value:'mao-51500',expected:gExp.revision})
 assert.equal(view(gExp,0).opportunities.find(o=>o.key==='992900:share@2'),undefined,'Item já emprestado não pode ser reemprestado na mesma rodada')

 // 4) Empreendedor (992600) é bloqueado quando Bob está Atrasado (§419.2)
 let gEmp=mesa(['bob-jenkins','kate-winthrop'])
 gEmp.players[0].stats.Atraso=1
 assert.equal(view(gEmp,0).opportunities.find(o=>o.key.startsWith('992600:')),undefined)
 gEmp=play(gEmp,'standUp')
 assert.ok(view(gEmp,0).opportunities.find(o=>o.key.startsWith('992600:')))
})

test('Nathaniel Cho (993000–993400) · Cruzado usa attackSkill do monstro e ignora atraso, Campeão respeita Praga, e Jab',skip,()=>{
 // 1) Cruzado usa attackSkill do monstro (92500 -> Determinação, 951500 -> Força) e funciona mesmo atrasado
 const runCounter=tts=>{
  let g=monster(mesa(['nathaniel-cho','kate-winthrop'],{assets:[['Cruzado'],[]]}),tts,{engaged:0})
  g.players[0].stats.Atraso=1
  g.steps=[{type:'harm',i:0,id:'m1',attack:true,damage:1,horror:0,source:'Monstro'}]
  g=play(g,'notes',{text:'ataque'})
  assert.match(g.question?.title||'',/Cruzado/)
  g=pick(g,/^hit/)
  return g.roll.skill
 }
 assert.equal(runCounter(92500),'Determinação')
 assert.equal(runCounter(COMUM),'Força')

 // 2) Campeão + Abençoado com rumor de Praga limita Vida máxima em 6 (não 7)
 let gPr=mesa(['nathaniel-cho','kate-winthrop'],{assets:[['Campeão'],[]]})
 gPr.rumor={id:'r-plague',name:'Praga',kind:'plague',count:0}
 gPr.players[0].stats.Vida=4
 gPr.players[0].stats.Sanidade=2
 gPr=play(gPr,'condition',{name:'Abençoado'})
 assert.equal(gPr.players[0].stats.Vida,6)
 assert.equal(gPr.players[0].stats.Sanidade,5)
 assert.equal(gPr.players[0].condition,null)
 // Amaldiçoado vira Campeão → Derrotado (Fatigado) sem guardar condição
 gPr=play(gPr,'condition',{name:'Amaldiçoado'})
 assert.ok(gPr.players[0].assets.includes('Derrotado'))
 assert.equal(gPr.players[0].mood,'Fatigado')
 assert.equal(gPr.players[0].condition,null)

 // 3) Jab (993400) oferece substituir Observação por Força ao evadir e soma +2 contra humano
 let gJab=monster(mesa(['nathaniel-cho','kate-winthrop'],{assets:[['Jab','Luvas de Boxe'],[]]}),951400,{engaged:0})
 const evPlan=preview(gJab,0,{a:'guided',name:'Evadir'})
 assert.ok(evPlan.replacements.some(r=>r.name==='Jab'&&r.skill==='Força'))
 const atPlan=preview(gJab,0,{a:'guided',name:'Atacar',id:'m1'})
 assert.ok(atPlan.names.includes('Jab'))
 assert.ok(atPlan.names.includes('Luvas de Boxe'))
})
