// FAQ comum PT/EN. Mesas independentes e escolhas reais, sem persistência.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {consultarCodice} from '../../server/codex.js'
import {mesa,hand,monster,play,view,doom,pick,myth,keyOf,EST,GAZ,faces,cards,encounter,step,choose,codex} from './mesa.mjs'

const topics=new Set()
function caso(id,name,fn){
 topics.add(id)
 test(id+' · '+name,fn)
}
const BOT='Botica de Curiosidades'
const collect=(g,i=0)=>play(g,'action',{name:'Coletar recursos'},i)
const move=(g,spot)=>play(g,'guided',{name:'Mover',spot})
const enemy=g=>g.table.find(c=>c.id==='m1')
const finish=(g,success=true,i=0)=>play(faces(g,...g.roll.dice.map(()=>success?6:1)),'resolve',{},i)
const draw=g=>play(g,'myth')
const money=g=>g.players[1].stats.Dinheiro

caso('monster.path','Byakhee chega à presa distante pela Rua Arborizada 1',()=>{
 const g=monster(mesa(),952400,{engaged:null})
 g.players[0].defeated=true
 g.players[1].spot='Docas do Rio'
 g.phase=1
 const h=play(g,'monsters')
 assert.match(h.monsterReport,/→ Rua Arborizada 1 .*→ Docas do Rio/)
 assert.equal(enemy(h).spot,'Docas do Rio')
 assert.equal(enemy(h).engaged,1)
})
caso('monster.tie','presa empatada escolhe a mais próxima ou consulta o grupo',()=>{
 const g=monster(mesa('agnes-baker'),952400,{engaged:null,spot:BOT})
 g.phase=1
 g.players[1].focus=['Observação']
 assert.equal(view(g,0).skills.Observação,view(g,1).skills.Observação)
 const h=play(g,'monsters')
 assert.deepEqual(h.question.options.map(o=>o[0]).sort(),[EST,GAZ].sort())
 for(const [i,spot] of [EST,GAZ].entries())assert.equal(enemy(pick(h,new RegExp(spot))).engaged,i)
 g.players[1].spot='Docas do Rio'
 assert.equal(enemy(play(g,'monsters')).engaged,0)
})
caso('archive.attach','Ecos · vínculo exposto na mesa e interação após encontro na vizinhança',()=>{
 let g=mesa('jenny-barnes','echoes_of_the_deep')
 g.track.Pistas=3
 g=play(g,'chapter',{step:'echoes29'})
 g.players[0].spot='Observatório'
 g.track.Pistas=2
 g=play(g,'chapter',{step:'echoes31Attach'})
 const [number]=g.scenarioState.attachedLinks
 const spot={32:'Armazém',33:'La Bella Luna',34:EST,35:'Observatório'}[number]
 assert.ok(spot)
 for(const i of [0,1])assert.ok(view(g,i).table.some(c=>c.name===String(number)))
 g.players[0].spot=spot
 // Antes de resolver um encontro na vizinhança, a janela de corte não está aberta
 assert.throws(()=>play(g,'chapter',{step:'echoesLinkTest',number}),/encontro/)
 // Após resolver um encontro na vizinhança (Fase 2), o corte é liberado sem gastar ação
 g.phase=2;g.done=[]
 const encKey=g.piles[{32:'ribeira',33:'centro',34:'zona_norte',35:'universidade_do_miskatonic'}[number]][0]
 g.table.push({id:'enc-link',key:encKey,owner:0,zone:'Mão',side:'front',encounter:spot})
 g=play(g,'card',{id:'enc-link',op:'discard',abandon:true})
 g=finish(play(g,'chapter',{step:'echoesLinkTest',number}))
 assert.equal(g.scenarioMarkers,1)
 assert.ok(!g.scenarioState.attachedLinks.includes(number))
 assert.ok(!g.players[0].used.includes('Carta '+number))
})
for(const [field,topic] of [['damage','asset.damage'],['horror','asset.horror']]){
 caso(topic,'Grace · só uma vaga restante, recusar duas fichas e aceitar uma',()=>{
  const g=play(hand(mesa(),565707,0,{damage:1,horror:2}),'injury',{damage:2,horror:2})
  const assign=n=>play(g,'answer',{nonce:g.question.nonce,rows:[{id:'mao-565707',damage:0,horror:0,[field]:n}]})
  assert.throws(()=>assign(2),/suporta/)
  const h=assign(1)
  assert.ok(!h.table.some(c=>c.id==='mao-565707'))
  const stat=field==='damage'?'Vida':'Sanidade'
  assert.equal(h.players[0].stats[stat],g.players[0].stats[stat]-1)
 })
}
caso('event.burst','preservar topo e devolver descarte completo ao fundo',()=>{
 const g=mesa()
 const discarded=g.piles.eventos.splice(-4)
 g.discards.eventos=[...discarded]
 const [first,...kept]=g.piles.eventos
 const h=myth(g,4)
 assert.deepEqual(h.piles.eventos.slice(0,kept.length),kept)
 assert.deepEqual(h.piles.eventos.slice(kept.length).sort(),[first,...discarded].sort())
 assert.deepEqual(h.discards.eventos,[])
})
caso('move.stop','rota direta bloqueada, parada no monstro e controle exausto',()=>{
 const g=monster(mesa(),952400,{engaged:null,spot:'Rua Arborizada 1'})
 const route=x=>view(x,0).moves.find(m=>m.spot==='Ilha Não Visitada')
 assert.ok(!route(g)?.path.includes(enemy(g).spot))
 const h=move(g,enemy(g).spot)
 assert.equal(enemy(h).engaged,0)
 assert.equal(h.players[0].spot,enemy(g).spot)
 enemy(g).exhausted=true
 assert.ok(route(g).path.includes(enemy(g).spot))
 assert.equal(move(g,'Ilha Não Visitada').players[0].spot,'Ilha Não Visitada')
})
caso('trade.lock','bloquear o bônus usado antes da troca até a próxima fase de ação',()=>{
 let g=hand(mesa(),565700)
 g.players[1].spot=EST
 monster(g,952400)
 g=pick(finish(play(g,'guided',{name:'Atacar',id:'m1'})),/Passar/)
 g=play(play(g,'action',{name:'Trocar'}),'card',{op:'give',id:'mao-565700',player:1})
 const locked=x=>view(x,1).resources.find(r=>r.id==='mao-565700').tradeLocked
 assert.equal(locked(g),true)
 g.phase=3
 assert.equal(locked(g),true)
 g.round++;g.phase=0
 assert.equal(locked(g),false)
})
caso('archive.five','carta 5 exige pelo menos três pistas e nenhum marcador',()=>{
 for(const [pistas,marcadores,expected] of [[2,0,false],[3,0,true],[4,0,true],[3,1,false]]){
  const [result,err]=consultarCodice('approach_of_azathoth',{codice:[2,5],pistas,marcadores,perdicao:4})
  assert.ok(result,err)
  assert.equal(result.reacoes.some(r=>r.carta===5&&r.passos.some(p=>p.numero===4&&p.tipo==='acrescentar')),expected)
 }
})
caso('action.finish','concluir a reação de engajamento do movimento antes de concentrar',()=>{
 const g=monster(mesa('zoey-samaras'),952400,{engaged:null,spot:BOT})
 g.players[0].assets=['Crucifixo da Zoey']
 const h=move(g,BOT)
 assert.match(h.question.title,/Crucifixo/)
 const focus=x=>play(x,'guided',{name:'Concentrar',key:'Força'})
 assert.throws(()=>focus(h))
 assert.deepEqual(focus(pick(h,/Passar/)).players[0].used,['Mover','Concentrar'])
})
caso('doom.order','explosão na Ribeira · anomalia entre duas colocações',()=>{
 const g=mesa()
 g.tokens=['Caverna Negra','Caverna Negra','Cemitério'].map((spot,id)=>({id:String(id),type:'Perdição',spot,angle:0}))
 g.piles.eventos=[g.piles.eventos.find(k=>cards[k].nb==='ribeira')]
 const h=play(g,'event',{kind:'burst'})
 assert.equal(h.tokens.length,3)
 const a=pick(h,/Caverna Negra → Cemitério/),b=pick(h,/Cemitério → Caverna Negra/)
 assert.equal(a.track.Perdição,g.track.Perdição+2)
 assert.equal(b.track.Perdição,g.track.Perdição+1)
 assert.ok(b.tokens.some(t=>t.type==='Anomalia'&&t.spot==='ribeira'))
})
caso('ally.type','975500.2 · um investigador ferido não é um aliado',()=>{
 const g=mesa('jenny-barnes','dreams_of_rlyeh')
 g.players[1].spot='O Corda e Âncora'
 for(const p of g.players)p.stats.Sanidade--
 hand(g,565702,0,{horror:1})
 const h=choose(encounter(g,975500,g.players[1].spot),'pay')
 assert.deepEqual(step(h).options.map(o=>o[0]).sort(),['mao-565702','self'])
 assert.throws(()=>choose(h,'1'))
 assert.equal(choose(h,'mao-565702').players[1].stats.Sanidade,g.players[1].stats.Sanidade)
})
caso('anomaly.return','961000 · concluir encontro e devolver à última posição',()=>{
 let g=mesa()
 g.phase=2
 g.tokens.push({id:'a',type:'Anomalia',spot:'zona_norte'})
 const key=keyOf(961000)
 const rest=g.piles.anomalias.filter(k=>k!==key)
 g.piles.anomalias=[key,...rest]
 g=play(g,'encounter',{hand:true})
 assert.equal(g.table.at(-1).key,key)
 g=play(g,'story',{id:g.table.at(-1).id})
 g=finish(choose(g,'test'),false)
 assert.ok(!g.story)
 assert.deepEqual(g.piles.anomalias,[...rest,key])
})
caso('focus.reroll','gastar Força em Observação sem consumir pista',()=>{
 const g=mesa()
 g.players[0].stats.Pistas=1
 g.players[0].focus=['Força']
 const h=play(g,'guided',{name:'Analisar'})
 assert.equal(h.roll.skill,'Observação')
 const x=play(h,'reroll',{cost:'Força',index:0})
 assert.deepEqual(x.players[0].focus,[])
 assert.equal(x.players[0].stats.Pistas,1)
 assert.deepEqual(x.roll.changed,[0])
})
caso('headline.defeat','589919 · zero sucessos ainda faz aparecer monstro no espaço instável',()=>{
 const g=mesa()
 g.players[0].defeated=true
 g.piles.manchetes=g.piles.manchetes.filter(k=>k!==keyOf(589919))
 g.piles.manchetes.unshift(keyOf(589919))
 const h=myth(g,3)
 assert.ok(!h.test)
 assert.equal(h.players[0].stats.Espólios,0)
 assert.equal(h.piles.monstros.length,g.piles.monstros.length-1)
 assert.ok(h.table.some(c=>c.zone==='Mapa'&&c.spot===view(g,1).unstable[0]))
 assert.ok(!h.story)
})
caso('headline.defeat','ignorar espaço anterior, condição e perdas pessoais',()=>{
 for(const tts of [589927,589928,589930,589913,589904]){
  const g=mesa()
  g.players[0].defeated=true
  g.piles.manchetes=[keyOf(tts)]
  const h=myth(g,3)
  assert.ok(!h.test&&!h.story&&!h.question)
  assert.deepEqual(h.tokens,g.tokens)
  assert.deepEqual(h.piles.monstros,g.piles.monstros)
  assert.deepEqual(h.players[0].stats,g.players[0].stats)
  assert.equal(h.players[0].condition,null)
  assert.deepEqual(h.discards.manchetes,[keyOf(tts)])
 }
})
caso('headline.defeat','589921 · escolher outro investigador mesmo sem espaço próprio',()=>{
 const g=mesa()
 g.players[0].defeated=true
 g.piles.manchetes=[keyOf(589921)]
 g.piles.monstros=[keyOf(952400)]
 const h=myth(g,3)
 assert.deepEqual(step(h).options.map(([k])=>k),['1'])
 const x=choose(h,'1')
 assert.ok(x.table.some(c=>c.zone==='Mapa'&&c.spot===GAZ&&c.engaged===1))
 assert.ok(!x.story)
})
caso('mythos.order','Acerto pendente impede comprar a próxima ficha',()=>{
 const g=hand(mesa('agnes-baker'),565613)
 g.phase=3;g.bag=[5,5]
 g.players[0].focus=['Força']
 const h=draw(g)
 assert.ok(h.question)
 assert.throws(()=>draw(h))
 assert.equal(h.bag.length,1)
 assert.equal(draw(pick(h,/Gastar/)).bag.length,0)
})
caso('remnant.attack','952500 · espólio por atacar, nenhum por Secagem',()=>{
 const g=monster(hand(mesa(),564901),952500,{damage:2})
 const attack=finish(play(g,'guided',{name:'Atacar',id:'m1'}))
 const spell=finish(play(g,'activate',{id:'mao-564901',target:'m1'}))
 for(const h of [attack,spell])assert.ok(!enemy(h))
 assert.equal(attack.players[0].stats.Espólios,1)
 assert.equal(spell.players[0].stats.Espólios,0)
})
caso('die.face','Espingarda · 5 alterado para 6 dobra o sucesso mesmo com maldição',()=>{
 const g=monster(hand(hand(mesa(),565000),565013),952900)
 g.players[0].condition='Amaldiçoado'
 const h=play(g,'guided',{name:'Atacar',id:'m1'})
 const x=faces(h,...h.roll.dice.map((_,i)=>i?1:5))
 assert.equal(x.roll.hits,0)
 const y=play(x,'activate',{id:'mao-565013',indices:[0]})
 assert.equal(y.roll.hits,2)
})
caso('calvin.transfer','transferência bidirecional e depois só dano de aliado',()=>{
 const g=mesa('calvin-wright')
 g.players[1].stats.Vida-=2
 g.players[0].stats.Sanidade--
 const h=play(g,'exchange',{player:1,damage:2,horror:-1})
 assert.equal(h.players[1].stats.Vida,g.players[1].stats.Vida+2)
 assert.equal(h.players[1].stats.Sanidade,g.players[1].stats.Sanidade-1)
 assert.ok(!h.question)
 hand(g,565700,1,{damage:3})
 const x=pick(play(g,'exchange',{player:1,ally:true,damage:3,horror:0}),/565700/)
 assert.equal(x.players[0].stats.Vida,g.players[0].stats.Vida-3)
 assert.equal(x.table.find(c=>c.id==='mao-565700').damage,0)
 assert.ok(!x.question)
})
for(const [hero,name] of [['daniela-reyes','Gabriel'],['tommy-muldoon','Motocicleta']]){
 caso('move.replace',name+' substitui a mesma ação',()=>{
  const g=mesa(hero)
  g.players[0].assets=[name]
  assert.equal(view(g,0).moveLimit,3)
  const spot=view(g,0).moves.find(m=>m.steps===3&&m.cost===0).spot
  const h=move(g,spot)
  assert.deepEqual(h.players[0].used,['Mover'])
  assert.equal(h.players[0].stats.Dinheiro,3)
  assert.throws(()=>move(h,view(h,0).moves[0].spot),e=>e.review?.issues.some(x=>/repetida/.test(x)))
 })
}
caso('rex.focus','sem limite total, ação comum não duplica a proficiência',()=>{
 const g=mesa('rex-murphy')
 g.players[0].focus=['Força','Conhecimento','Determinação','Influência']
 const focus=key=>play(g,'guided',{name:'Concentrar',key})
 assert.equal(focus('Observação').players[0].focus.length,5)
 assert.throws(()=>focus('Força'))
})
caso('wendy.move','Atalho após evadir ainda permite Mover',()=>{
 const g=monster(mesa('wendy-adams'),952400)
 const h=pick(finish(play(g,'guided',{name:'Evadir'})),/Gazeta/)
 assert.equal(h.players[0].spot,GAZ)
 assert.deepEqual(h.players[0].used,['Evadir'])
 assert.deepEqual(move(h,BOT).players[0].used,['Evadir','Mover'])
})
const grant=g=>pick(collect(g),/^1 /)
caso('marie.grant','ação adicional, sem repetição na rodada',()=>{
 const g=mesa('marie-lambeau')
 const h=collect(grant(g),1)
 assert.equal(money(h),money(g)+1)
 const next=play(h,'next')
 assert.equal(view(next,1).actionLimit-next.players[1].used.length,2)
 assert.throws(()=>collect(next,1))
})
caso('marie.grant','atrasado levanta e conserva a ação para o próprio turno',()=>{
 let g=mesa('marie-lambeau')
 g.phase=3
 g.players[1].stats.Atraso=1
 g=play(g,'phase')
 assert.equal(g.players[1].wasDelayed,true)
 let h=grant(g)
 if(h.bonusAction)h=collect(h,1)
 assert.deepEqual([h.players[1].stats.Atraso,money(h),h.players[1].used,view(h,1).actionLimit],[0,3,[],2])
 assert.equal(money(collect(play(h,'next'),1)),4)
})
function witch(previous,g=mesa('marie-lambeau'),activated=previous.length>0){
 g.players[0].assets=['Sangue de Bruxa']
 g.players[1].used=previous
 g.players[1].activeThisRound=activated
 const h=play(g,'guided',{name:'Concentrar',key:'Conhecimento'})
 const skipped=h.question?pick(h,/Passar/):h
 const x=play(skipped,'activate',{id:'base:Sangue de Bruxa',action:'Concentrar'})
 return play(x,'guided',{name:'Concentrar',key:'Força'})
}
caso('marie.repeat','não oferecer a quem ainda não agiu',()=>{
 const h=witch([])
 assert.ok(!h.question?.options.some(([id])=>id==='1'))
})
caso('marie.repeat','destinatário pode repetir sua própria coleta',()=>{
 const h=witch(['Coletar recursos'])
 const x=h.bonusAction?h:pick(h,/^1 /)
 assert.equal(money(collect(x,1)),4)
})
caso('marie.repeat','o feitiço do destinatário respeita alvo e custo próprios',()=>{
 const g=hand(mesa('marie-lambeau'),564901,1)
 monster(g,952400,{engaged:null,spot:GAZ})
 const x=pick(witch(['Secagem'],g),/^1 /)
 assert.equal(x.bonusAction.name,'Secagem')
 assert.ok(view(x,1).resources.find(r=>r.id==='mao-564901').available)
 assert.throws(()=>collect(x,1))
 const h=play(x,'activate',{id:'mao-564901',target:'m1'},1)
 assert.equal(h.test.name,'Secagem')
 assert.equal(h.test.i,1)
 assert.ok(!h.bonusAction)
 assert.equal(h.players[1].stats.Sanidade,x.players[1].stats.Sanidade-1)
})
caso('marie.repeat','não transferir a ação repetida de Marie a quem só agiu fora do turno',()=>{
 const y=witch(['Coletar recursos'],mesa('marie-lambeau'),false)
 assert.ok(!y.question&&!y.bonusAction)
})
caso('marie.repeat','o destinatário escolhe entre suas ações, sem reabrir o turno',()=>{
 const h=pick(witch(['Coletar recursos','Concentrar']),/^1 /)
 assert.equal(h.question.seat,1)
 assert.deepEqual(h.question.options.map(o=>o[0]),['Coletar recursos','Concentrar',''])
 const x=pick(h,/^Coletar/)
 assert.throws(()=>play(x,'guided',{name:'Concentrar',key:'Força'},1))
 const y=collect(x,1)
 assert.equal(y.players[1].used.length,3)
 assert.equal(view(y,1).actionLimit,3)
 assert.equal(y.turn,0)
 assert.ok(!y.bonusAction)
 assert.ok(!pick(h,/Passar/).bonusAction)
})
caso('marie.repeat','aguardar o teste repetido antes de conceder a ação',()=>{
 const g=doom(mesa('marie-lambeau'),2)
 g.players[0].assets=['Sangue de Bruxa']
 g.players[1].used=['Coletar recursos']
 g.players[1].activeThisRound=true
 const ward=x=>play(x,'guided',{name:'Defender'})
 const h=finish(ward(g),false)
 const x=ward(play(h.question?pick(h,/Passar/):h,'activate',{id:'base:Sangue de Bruxa',action:'Defender'}))
 assert.ok(x.test&&!x.question)
 const y=pick(finish(x,false),/^1 /)
 assert.equal(y.bonusAction.name,'Coletar recursos')
 assert.equal(money(collect(y,1)),4)
})
caso('marie.grant','atraso adquirido nesta fase, sem encurtar o turno seguinte',()=>{
 const g=mesa('marie-lambeau')
 g.players[1].stats.Atraso=1
 const h=grant(g)
 assert.ok(!h.bonusAction)
 assert.equal(h.players[1].stats.Atraso,0)
 assert.equal(view(h,1).actionLimit,2)
 assert.deepEqual(h.players[1].used,[])
})
test('FAQ comum · os 24 tópicos possuem ensaio',()=>{
 const {regras}=JSON.parse(readFileSync('private/revisao/ahb-i18n.json'))
 const ids=Object.keys(regras).filter(id=>!regras[id].somente_faq_en)
 assert.equal(ids.length,24)
 assert.deepEqual(topics,new Set(ids))
})
