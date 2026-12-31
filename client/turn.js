// Os botões usam somente a vista pública e as cartas autorizadas para este jogador.
import {dice as renderDice} from './presentation.js'
export function guide(C,{btn,esc,options,opts,img,cardButton,fx}){
 const badge=key=>C.icons[key]?img(C.icons[key],'badge'):''
 const open=(panel,label)=>btn('open',label,panel,'primary')
 const byNumber=(g,n)=>g.table.find(c=>c.zone==='Códice'&&c.name===String(n))
 const enemies=g=>g.table.filter(c=>c.monster&&c.spot)
 const local=(g,i)=>enemies(g).filter(c=>c.spot===g.players[i].spot)
 const enemyName=c=>esc(c.name.split(' - ')[0])
 function state(g,c){
  return c.engaged!=null?'Engajado a '+esc(g.players[c.engaged].name):c.exhausted?'Exausto':'Preparado'
 }
 const mapOf=g=>C.scenarios?.[g.scenario]?.map||{tiles:C.tiles,spots:C.spots,locs:C.locs,adjacent:C.adjacent}
 function objective(g){
  const has=n=>byNumber(g,n),clues=g.track.Pistas,doom=g.track.Perdição,sid=g.scenario||'approach_of_azathoth'
  if(g.status!=='game')return esc(g.ending||g.status)
  if(sid==='feast_for_umordhoth'){
   if(has(18))return 'Umôrdhoth · '+(g.scenarioMarkers||0)+' marcador(es) · '+doom+'/15 perdições'
   if(has(11)&&(doom>=8||(g.scenarioMarkers||0)>=5))return 'Carta 11 · desperte Umôrdhoth no Morro do Carrasco'
   if(has(10)&&clues>=3)return 'Carta 10 · revele os adoradores'
   if(has(12))return 'Adoradores derrotados · '+(g.scenarioMarkers||0)+'/5 · '+doom+'/8 perdições'
   return 'Analise pistas · '+clues+'/3 · '+doom+'/8 perdições'
  }
  if(sid==='veil_of_twilight'){
   const healed=(g.tokens||[]).filter(t=>t.scar&&t.healed).length
   const open=(g.tokens||[]).filter(t=>t.scar&&!t.healed).length
   if(has(27))return 'Serviçal de Yog-Sothoth · '+open+' cicatriz(es) aberta(s) · '+doom+'/13 perdições'
   if(has(20)&&clues+doom>=2)return 'Carta 20 · escolha aliança com a Loja'
   if(has(20))return 'Junte pistas ou perdição · '+(clues+doom)+'/2 no cenário'
   if(has(26))return 'Sanford Desmascarado · '+healed+'/3 curadas · '+doom+'/9 perdições'
   if(has(23))return 'Cure as cicatrizes · '+healed+'/3 curadas · '+doom+'/8 perdições'
   if(has(22)||has(24))return (has(24)?'Encontros no Crepúsculo':'Nada de Alianças')+' · '+healed+' curada(s) · '+doom+'/6 perdições'
   return 'Cicatrizes abertas · '+open+' · curadas · '+healed
  }
  if(sid==='echoes_of_the_deep'){
   const m=g.scenarioMarkers||0
   if(has(38))return 'Cthulhu · '+m+'/4 vínculos cortados · '+doom+'/13 perdições'
   if(has(37)&&doom>=9)return 'Carta 37 · Cthulhu emerge nas Docas do Rio'
   if(has(36))return 'Feche o portal nas Docas do Rio'
   if(has(30)&&doom>=4)return 'Carta 30 · Serviçal de R\'lyeh na Ilha Não Visitada'
   if(has(29)&&clues>=3)return 'Carta 29 · separe os vínculos de R\'lyeh'
   return 'Vínculos · '+m+'/4 · '+clues+'/3 pistas · '+doom+' perdições'
  }
  if(sid==='shots_in_the_dark'){
   const st=g.scenarioState||{},sc=st.strongholdClues||{obannion:0,sheldon:0}
   if(has(52))return 'Sombra da Morte · '+doom+'/12 perdições'
   if(has(50))return 'Quebrando Elos · O\'Bannion '+sc.obannion+'/4 · Sheldon '+sc.sheldon+'/4'
   if(has(48))return 'Acerte-os com Tudo · Bases Sheldon: '+(g.tokens||[]).filter(t=>t.sheldonBase).length
   if(has(49))return 'Acabe com Eles · Fortaleza O\'Bannion '+(st.fortressDamage||0)+'/'+(st.fortressHp||4)
   if(has(47))return 'Descoberto! · Vítimas '+(st.victims||0)+'/4'
   if(has(46))return 'Ponto de Vista · Dano '+(st.gangDamage||0)+' · Horror '+(st.gangHorror||0)
   if(has(44))return 'Aliança · '+(has(44).side==='front'?'Sheldon '+(st.gangDamage||0):'O\'Bannion '+(st.gangHorror||0))+'/4'
   if(has(41)?.side==='back')return 'O Gume da Faca · '+doom+'/6 perdições'
   return 'Tiros na Escuridão · '+(st.tokenTotal||0)+'/3 fichas · '+clues+' pista(s) · '+doom+' perdição(ões)'
  }
  if(sid==='silence_of_tsathoggua'){
   const m=g.scenarioMarkers||0,st=g.scenarioState||{}
   if(has(58))return 'Arkham Devastada · Tsathoggua ativo · '+m+' marcador(es) · '+(st.removedTiles?.length||0)+' peça(s) removida(s)'
   if(has(59))return 'A Primeira Mordida · '+doom+'/9 perdições · '+m+' marcador(es)'
   if(has(57))return 'Ciência Alienígena · '+m+'/5 marcadores · '+doom+' perdição(ões)'
   if(has(53)?.side==='back'&&doom>=5)return 'Carta 53 · A Primeira Mordida (#59)!'
   return 'Tsathoggua · '+m+' marcador(es) · '+clues+'/2 pistas · '+doom+'/2 perdições'
  }
  if(sid==='bound_to_serve'){
   const st=g.scenarioState||{}
   if(has(125))return 'Nyogtha Desperta! · '+(st.clues126||0)+'/5 pistas no vínculo · '+doom+'/13 perdições'
   if(has(123))return (has(123).side==='front'?'Um Novo Acordo':'Destrua os Selos')+' · '+(g.scenarioMarkers||0)+'/3 marcadores'
   if(has(122))return 'Reunindo Evidências · '+clues+' pista(s) · perdição na carta '+(st.doom122||0)+'/3'
   return 'Obrigados a Servir · '+(st.clues121||0)+'/2 pistas (#121) · '+doom+'/3 perdições'
  }
  if(sid==='dead_cry_out'){
   const st=g.scenarioState||{}
   if(has(144))return 'Enfim · '+(g.scenarioMarkers||0)+'/3 marcadores · '+doom+' perdição(ões)'
   if(has(138))return 'Um Herdeiro Sombrio · Profeta de Mnar · '+doom+'/13 perdições'
   if(has(140))return 'Um Rito Sombrio · revele 2 cores diferentes'
   if(has(139))return 'Um Panteão Estranho · '+clues+'/3 pistas'
   return 'Lamento · '+(st.bystandersCount||0)+' espectador(es) · '+doom+' perdição(ões)'
  }
  if(sid==='key_and_the_gate'){
   const st=g.scenarioState||{}
   if(has(156))return 'Bem no Limiar · '+doom+'/13 perdições'
   if(has(154))return 'Tranquem o Portal · '+(st.clues154||0)+'/4 pistas'
   if(has(153))return has(153).side==='front'?'Carta 153 · abrir Mundo Subterrâneo':'Encontrem a Chave de Zagan'
   if(has(152))return 'Antigos · '+(g.scenarioMarkers||0)+'/5 · '+doom+' perdição(ões)'
   return 'A Chave e o Portal · '+clues+' pista(s) · '+doom+'/4 perdições'
  }
  if(sid==='tyrants_of_ruin'){
   const st=g.scenarioState||{}
   if(has(73)?.side==='back')return 'Devastação · '+doom+'/12 perdições'
   if(has(65))return 'Contra as Profundezas · '+(st.relicsRevealed||0)+'/3 relíquias'
   if(has(64))return 'Rotas e relíquias · '+(st.relicsRevealed||0)+'/3 · baralho '+(st.investigationCount||0)
   return 'Tiranos da Ruína · '+clues+'/2 pistas · '+doom+'/4 perdições'
  }
  if(sid==='the_pale_lantern'){
   const st=g.scenarioState||{}
   if(has(86))return 'Esperança em Declínio · '+doom+'/16 perdições'
   if(has(85))return 'Ameaça Crescente · '+doom+'/12 perdições'
   if(has(83))return 'A Lanterna Fria · '+(st.clues90||0)+'/3 pistas'
   if(has(82))return 'Roube a Lanterna Fria no Colégio Hall'
   return 'A Lanterna Fria · '+clues+'/2 pistas · '+doom+'/4 perdições'
  }
  if(sid==='ithaquas_children'){
   if(has(102))return 'A Última Defesa · Ithaqua · '+doom+'/15 perdições'
   if(has(103))return 'Inverno sem Fim · '+doom+'/10 perdições'
   if(has(92))return 'Derrote Wendigo (#104) · '+doom+'/4 perdições'
   return 'Filhos de Ithaqua · '+clues+' pista(s) · '+doom+' perdição(ões)'
  }
  if(sid==='dreams_of_rlyeh'){
   const st=g.scenarioState||{}
   if(st.rlyehBranch)return 'Ramo #'+st.rlyehBranch+' · '+clues+' pista(s) · '+doom+' perdição(ões)'
   return "Sonhos de R'lyeh · investigações "+(st.investigationCount||0)+' · '+clues+'/2 pistas · '+doom+'/4 perdições'
  }
  if(has(8))return 'Ritual no Futuro · '+(g.futureClues||0)+'/5 pistas · '+doom+'/13 perdições'
  if(has(5)&&doom>=7)return 'Carta 5 · prepare O Futuro'
  if(has(3)&&doom>=3)return 'Carta 3 · resolva o aparecimento do cultista'
  if(has(6)?.side==='front')return 'Ritual · '+esc(g.ritualSpot)+' · '+clues+'/5 pistas'
  if(has(7)?.side==='back')return 'Proteja Arkham · '+esc(g.epicenter)+' · '+clues+'/3 pistas'
  if(has(4))return 'Procure os marcadores ocultos nos locais indicados.'
  if(clues>=3)return 'Distribua os marcadores da carta 4.'
  return 'Analise pistas para avançar · '+clues+'/3 no cenário'
 }
 function prompt(g,i){
  const p=g.players[i],turn=g.turn===i
  if(g.status!=='game')return [g.status,objective(g),open('codex','Ler desfecho')]
  if(g.question)return ['Decisão · '+esc(g.players[g.question.seat].name),esc(g.question.title||'Aguarde a escolha do investigador.'),open('decision','Ver decisão')]
  if(g.test)return ['Teste de '+esc(g.players[g.test.i].name),g.test.name,open('actions','Ver teste')]
  if(g.bonusAction){
   const b=g.bonusAction
   return [b.source,esc(g.players[b.seat].name)+' · '+b.name,b.seat===i?open('actions','Realizar ação extra'):i===0?btn('passBonus','Dispensar'):'Aguardando']
  }
  if(g.story)return [(g.story.headline?'Manchete de ':'Encontro de ')+esc(g.players[g.story.i].name),g.story.i===i?esc(g.story.headline||g.story.spot):'Aguardando resolução',g.story.i===i?open('story',g.story.headline?'Continuar a manchete':'Continuar o encontro'):'']
  if(g.phase===1)return ['Fase dos monstros',g.monsterRound===g.round?'Efeitos aplicados. Confira o histórico.':'Ative os monstros, resolva os ataques e prepare os exaustos.',open('monsters','Ver monstros')]
  if(g.phase===3&&g.players.some(q=>q.defeated)){
   const n=g.players.findIndex(q=>q.defeated)
   if(i===0||p.defeated)return [g.players[p.defeated?i:n].retired?'Investigador aposentado':'Investigador derrotado','Retire as fichas do Mito normalmente. Escolha o sucessor antes da próxima rodada.',btn('player','Substituir',p.defeated?i:n)]
  }
  if(!turn)return ['Vez de '+esc(g.players[g.turn].name),objective(g),open('codex','Ver códice')]
  if(p.defeated&&g.phase!==3)return [p.retired?'Investigador aposentado':'Investigador derrotado','Encerre o turno. Escolha um substituto no fim da rodada.',btn('next','Passar a vez')]
  if(g.phase===3)return ['Fase do Mito',(p.myth||0)+'/2 fichas retiradas · '+g.remaining+' no repositório',open('myth','Abrir repositório')]
  if(g.phase===2){
   const done=p.encounter||g.blocked
   return ['Encontro · '+esc(p.spot),g.blocked?'Engajado · sem encontro.':p.encounter?'Conclua o texto e devolva a carta.':p.spot==='O Futuro'?'Sofra dois horrores.':'Leia o trecho correspondente ao seu local.',done?btn('next','Encerrar turno'):btn('encounter','Resolver encontro','','primary')]
  }
  const limit=g.actionLimit
  if(p.stats.Atraso&&p.used.length<limit)return ['Atrasado · '+p.used.length+'/'+limit,'Pule uma ação para levantar o marcador (§419.2).',btn('standUp','Levantar (pular 1 ação)','','primary')]
  return ['Ações · '+p.used.length+'/'+limit,g.blocked?(g.wardEngaged?'Engajado · pode também defender com Melodia.':'Engajado · ataque, evada ou concentre-se.'):objective(g),
   p.used.length>=limit?btn('next','Encerrar turno','','primary'):open('actions','Escolher ação')]
 }
 function tray(g,i){
  const [title,detail]=prompt(g,i)
  return `<span class="guide" title="${esc(detail)}"><b>${title}</b> · <span>${detail}</span></span>`
 }
 const actionHelp={
  Mover:g=>`Move até ${g.moveLimit} espaço(s) grátis (+2 por $1 cada). Arraste sua miniatura ou clique em um destino iluminado.`,
  'Coletar recursos':()=>'Recebe $1 do estoque e ativa efeitos ligados à coleta (como Pechincha ou Violino).',
  Defender:g=>g.wardEngaged?'Testa Conhecimento para remover perdições ou esgotar monstros no espaço (Melodia Cativante).':'Testa Conhecimento para remover perdições do seu espaço (2+ perdições concedem 1 espólio).',
  Analisar:()=>'Testa Observação para enviar pistas da sua ficha para a ficha do cenário.',
  Atacar:()=>'Testa Força para causar dano a um monstro no seu espaço.',
  Evadir:()=>'Testa Observação para exaurir monstros engajados com você (evadir todos concede +1 ação).',
  Trocar:()=>'Entrega Dinheiro, Pistas ou Espólios para outro investigador no mesmo espaço.',
  Componente:()=>'Registra a ação de uma carta ou componente da mesa (as habilidades guiadas ficam em Habilidades e bens).',
 }
 function floatingActions(g,i,expanded=''){
  if(g.status!=='game')return ''
  const b=g.bonusAction
  if(b&&b.seat!==i)return ''
  if(g.phase!==0&&g.auto&&!b)return ''
  const p=g.players[i],here=local(g,i),vTargets=g.scenarioState?.virtualTargets||[],restrictions=g.restrictions||{}
  const others=g.players.flatMap((q,j)=>j!==i&&!q.defeated?[[j,q.name+(q.spot===p.spot?'':' · '+q.spot)]]:[])
  const list=[
   ['Mover','Mover'],
   ['Coletar recursos','Coletar $1'],
   ['Defender',g.wardEngaged?'Defender · Melodia':'Defender'],
   ['Analisar','Analisar'],
   ['Atacar','Atacar'],
   ['Evadir','Evadir'],
   ['Trocar','Trocar'],
   ['Componente','Componente'],
  ].filter(([name])=>!b||b.name===name)
  const items=list.map(([name,short])=>{
   const reasons=restrictions[name]||[],blocked=reasons.length>0,isOpen=expanded===name
   let popover=''
   if(isOpen){
    let extra=''
    if(name==='Atacar'&&(here.length||vTargets.length)){
     const optsList=[
      ...here.map(c=>[c.id,c.name.split(' - ')[0]+' · '+(c.monster.concealed?'Encoberto':(c.monster.hp-c.damage)+' vida')]),
      ...vTargets.map(vt=>[vt.id,vt.name+' · '+(vt.hp-vt.damage)+' vida']),
     ]
     extra=`<select id="floatTarget" aria-label="Alvo">${options(optsList)}</select>`
    }
    if(name==='Trocar'&&others.length){
     const tradeOpts=[...['Dinheiro','Pistas','Espólios'].map(x=>[x,x]),...(g.resources||[]).filter(r=>r.id.startsWith('base:')&&['Item','Feitiço','Aliado'].includes(r.type)).map(r=>[r.name,r.name+' ('+r.type+')'])]
     extra=`<div class="swap"><select id="floatRecipient" aria-label="Destinatário">${options(others)}</select><select id="floatCurrency" aria-label="Recurso">${options(tradeOpts)}</select><input id="floatQuantity" aria-label="Quantidade" type="number" value="1" min="1"></div>`
    }
    if(['Defender','Analisar','Atacar','Evadir'].includes(name)){
     extra+=`<label class="floatMod">Modificador <input id="floatBonus" type="number" value="0" min="-30" max="30"></label>`
    }
    popover=`<div class="actionPopover">
     <div class="popHead"><strong>${esc(name)}</strong>${btn('expandAction','×','')}</div>
     <p>${esc(actionHelp[name](g))}</p>
     ${blocked?'<small class="popWarn">⚠ '+esc(reasons.join(' '))+'</small>':''}
     ${extra}
     <div class="row">${btn('quickAction','Executar '+short,name,'primary grow')}</div>
    </div>`
   }
   return `<div class="actionChip ${blocked?'restricted':''} ${isOpen?'open':''}">${popover}<button class="chipMain" data-cmd="quickAction" data-v="${esc(name)}" title="${esc(blocked?reasons.join(' '):actionHelp[name](g))}">${esc(short)}</button><button class="chipInfo" data-cmd="expandAction" data-v="${esc(isOpen?'':name)}" aria-label="Explicar ${esc(name)}" title="Expandir e explicar ${esc(name)}">${isOpen?'▾':'?'}</button></div>`
  }).join('')
  const standChip=!b&&g.turn===i&&p.stats.Atraso&&p.used.length<g.actionLimit?`<div class="actionChip">${btn('standUp','Levantar (pular 1 ação)','','primary')}</div>`:''
  const counter=b?`<div class="actionChip bonusTag"><span>✦ ${esc(b.source)}</span>${btn('passBonus','Passar')}</div>`:`<button class="actionCount" data-cmd="open" data-v="actions" title="Abrir menu completo de ações">Ações ${g.actionLimit>6?p.used.length+'/'+g.actionLimit:`<span class="pips" role="img" aria-label="${p.used.length} de ${g.actionLimit} usadas">${Array.from({length:g.actionLimit},(_,k)=>`<i class="${k<p.used.length?'':'free'}"></i>`).join('')}</span>`}</button>`
  return `${counter}${standChip}${items}`
 }
 function skillTray(g,i){
  const p=g.players[i],h=C.people[p.hero]
  const maxPerSkill=1+g.resources.filter(r=>['Superar Todas as Adversidades','Miles Crown'].includes(r.name)).length
  const canFocusAction=g.auto&&g.status==='game'&&g.phase===0&&g.turn===i&&!g.test&&!g.question&&!g.story&&!(g.restrictions?.Concentrar?.length)&&g.focusLimit>0
  const rows=Object.keys(h.skills).map(k=>{
   const val=g.skills[k],count=p.focus.filter(x=>x===k).length
   const short={Conhecimento:'Conh.',Influência:'Infl.',Observação:'Obs.',Força:'Força',Determinação:'Det.'}[k]||k
   const canPlus=count<maxPerSkill
   const canMinus=count>0
   return `<div class="skillBox ${count?'focused':''}" title="${esc(k+' · base '+h.skills[k]+' · atual '+val+(count?' ('+count+' concentração)':'')+(canFocusAction?' · clique + para Concentrar':''))}">
    <div class="skillMeta">${badge(k)}<span>${esc(short)}</span></div>
    <div class="skillCtrl">
     <button data-cmd="skillFocus" data-v="${esc(k)}|-1" ${canMinus?'':'disabled'} aria-label="Diminuir ${esc(k)}">−</button>
     <b>${val}</b>
     <button data-cmd="skillFocus" data-v="${esc(k)}|1" ${canPlus?'':'disabled'} aria-label="Aumentar ${esc(k)}">+</button>
    </div>
   </div>`
  }).join('')
  return `<section class="skillPanel" aria-label="Proficiências e concentração">
   <div class="skillPanelHead"><small>Proficiências · Foco ${p.focus.length}/${g.focusLimit===99?'∞':g.focusLimit}</small>${canFocusAction?'<small class="focusReady">Concentrar ativo</small>':''}</div>
   <div class="skillGrid">${rows}</div>
  </section>`
 }
 function test(g,i){
  const t=g.test,p=g.players[i],r=g.roll,story=t.story&&g.story?.gain?g.story:null
  const dice=renderDice(r,t.i===i)
  const engaged=enemies(g).filter(c=>(c.engaged===i||c.monster.engagedHere)&&!c.monster.locked)
  const optionsForCost=[...p.focus.map(k=>[k,'Concentração · '+k]),...(p.stats.Pistas?[['Pistas','Uma pista']]:[]),['manual','Efeito de carta ou custo manual']]
  const mayChoose=t.name==='Defender'||t.name==='Analisar'
  const max=Math.min(r.hits,t.name==='Defender'?g.tokens.filter(x=>x.spot===p.spot&&x.type==='Perdição').length:p.stats.Pistas)
  const choices=t.name==='Evadir'&&r.hits&&r.hits<engaged.length?'<p>Escolha '+r.hits+' monstro(s) para deixar exausto(s).</p>'+engaged.map(c=>'<label class="evade"><input type="checkbox" name="evade" value="'+c.id+'">'+enemyName(c)+'</label>').join(''):''
   const attackTarget=t.name==='Atacar'&&g.table.find(c=>c.id===t.id)
   const umordhothClues=attackTarget&&attackTarget.name.includes('Umôrdhoth')&&g.track.Pistas>0
   const rlyeh110Clues=t.name==='Carta 110'&&g.track.Pistas>0
   const manual=i===0||i===t.i?btn('resolve','Resolver manualmente','manual'):''
   return [story?esc(story.spot):'Teste · '+t.name,`<h3>${esc(g.players[t.i].name)} · ${r.skill} ${r.mod||''}</h3>
   <div class="row dice">${dice}</div><h3>${r.hits} sucesso(s)</h3>
   ${story?`<ul class="stakes"><li class="gain ${r.hits?'now':''}"><b>Passou</b>${esc(story.gain)}</li><li class="loss ${r.hits?'':'now'}"><b>Falhou</b>${esc(story.loss)}</li></ul>`:''}
   ${t.favors?'<p>Cada sucesso coloca $1 nesta carta. Gaste antes do próximo turno. Esse dinheiro não pode ser trocado.</p>':''}
   ${fx.inline(g,i)}
   ${i===t.i?`<label>Para rerrolar, escolha o custo e clique no dado<select id="cost">${options(optionsForCost)}</select></label>
   ${g.resources.some(r=>r.op==='research'&&!r.spent)?'<label><input id="research" type="checkbox"> Anotações de Pesquisa · +1 em vez de rerrolar</label>':''}
   ${mayChoose?`<label>${t.name==='Defender'?'Perdições a remover':'Pistas para o cenário'}<select id="amount">${opts(Array.from({length:max+1},(_,j)=>j),max)}</select></label>`:''}
   ${umordhothClues?`<label>Umôrdhoth · gastar pistas do cenário (+1 dano cada)<input id="scenarioClues" type="number" min="0" max="${g.track.Pistas}" value="0"></label>`:''}
   ${rlyeh110Clues?`<label>Carta 110 · gastar pistas do cenário (+1 sucesso cada)<input id="scenarioClues" type="number" min="0" max="${g.track.Pistas}" value="0"></label>`:''}
   ${t.name==='Defender'&&g.wardEngaged&&r.hits?local(g,i).filter(c=>!c.exhausted).map(c=>`<label class="melody"><input type="checkbox" value="${c.id}"> Usar um sucesso para esgotar ${enemyName(c)}</label>`).join(''):''}
   ${choices}${story?`<div class="encounterActions">${btn('resolve','Aplicar: '+esc(r.hits?story.gain:story.loss).replace(/^./,c=>c.toLowerCase()),'','primary wide')}</div>`:btn('resolve','Aplicar resultado','','primary')}`:'Aguardando o investigador.'}
   ${story?`<details class="encounterOptions"><summary>Opções</summary>${manual}</details>`:manual}`]
 }
 function actions(g,i){
  if(g.test)return test(g,i)
  const p=g.players[i],h=C.people[p.hero],here=local(g,i),vTargets=g.scenarioState?.virtualTargets||[],limit=g.actionLimit
  const b=g.bonusAction,restrictions=g.restrictions||{}
  if(b&&b.seat!==i)return ['Ação extra · '+esc(b.source),`
   <p>Aguardando ${esc(g.players[b.seat].name)} decidir se quer realizar a ação ${esc(b.name)}.</p>
   ${i===0?btn('passBonus','Dispensar como anfitrião'):''}`]
  const skills=Object.keys(h.skills).map(k=>[k,k+' · '+g.skills[k]])
  const focus=skills.filter(([k])=>p.focus.filter(n=>n===k).length<(1+g.resources.filter(r=>['Superar Todas as Adversidades','Miles Crown'].includes(r.name)).length))
  const others=g.players.flatMap((q,j)=>j!==i&&!q.defeated?[[j,q.name+(q.spot===p.spot?'':' · '+q.spot)]]:[])
  const state=(name,label,cmd='guided',v=name,fields='')=>{
   const reasons=restrictions[name]||[]
   const blocked=reasons.length>0
   if(b&&b.name!==name)return ''
   return `<section class="option ${blocked?'restricted':''}">${btn(g.auto?cmd:'action',label,g.auto?v:name,'wide')}${fields}
   ${blocked?'<small>⚠ '+esc(reasons.join(' '))+'</small>':''}</section>`
  }
  const select=(id,list)=>`<select aria-label="${id}" id="${id}">${options(list)}</select>`
  const tradeOpts=[...['Dinheiro','Pistas','Espólios'].map(x=>[x,x]),...(g.resources||[]).filter(r=>r.id.startsWith('base:')&&['Item','Feitiço','Aliado'].includes(r.type)).map(r=>[r.name,r.name+' ('+r.type+')'])]
  const trade=others.length?`<div class="swap">${select('recipient',others)}${select('currency',tradeOpts)}<input aria-label="Quantidade" id="quantity" type="number" value="1" min="1"></div>`:''
  const actions=`${g.astral?.i===i?'<p>Projeção Astral · escolha uma ação em '+esc(g.astral.spot)+' sem deslocar sua peça.</p>'+btn('passAstral','Encerrar projeção'):''}<div class="actionGrid">
   ${state('Mover','Mover · arraste no mapa','showMoves','',`<small>${g.moveLimit} grátis · até +2 por $1 cada</small>`)}
   ${state('Coletar recursos','Coletar $1','action')}
   ${state('Concentrar','Concentrar',focus.length&&g.focusLimit?'guided':'action','Concentrar',select('focusKey',focus)+(p.focus.length>=g.focusLimit&&p.focus.length?select('drop',p.focus.map(k=>[k,'Trocar '+k])):''))}
   ${state('Defender',g.wardEngaged?'Defender · Melodia':'Defender · Conhecimento')}
   ${state('Analisar','Analisar · Observação')}
   ${state('Evadir','Evadir · Observação',here.some(c=>c.engaged===i||c.monster.engagedHere)?'guided':'action')}
   ${state('Atacar','Atacar · Força',(here.length||vTargets.length)?'guided':'action','Atacar',(here.length||vTargets.length)?select('target',[...here.map(c=>[c.id,c.name.split(' - ')[0]+' · '+(c.monster.concealed?'Encoberto':(c.monster.hp-c.damage)+' vida')]),...vTargets.map(vt=>[vt.id,vt.name+' · '+(vt.hp-vt.damage)+' vida'])]):'')}
   ${state('Trocar',others.length?'Trocar · entregar':'Trocar',others.length?'trade':'action','Trocar',trade)}
   ${state('Componente','Componente','action')}
  </div>`
  const modifier='<label>Modificador <input id="bonus" type="number" value="0" min="-30" max="30"></label>'
  if(b){
   const melody=b.name==='Defender'&&g.wardEngaged
   const component=b.repeat?g.resources.find(r=>r.when==='action'&&r.name===b.name&&r.available):null
   const skill={Atacar:'Força',Analisar:'Observação',Defender:'Conhecimento',Evadir:'Observação'}[b.name]
   return ['Ação extra · '+esc(b.source),`
    <div class="actionInfo"><span>${esc(p.spot)}${skill?' · '+badge(skill)+skill+' '+g.skills[skill]:''}</span>${skill?modifier:''}</div>
    <p>Você pode ${esc(b.name.toLowerCase())} sem gastar uma das ações do seu turno.</p>
    ${b.dicePool?`<p><b>${esc(b.source)}</b> · este teste rolará ${b.dicePool} dado(s) em vez do acervo normal.</p>`:''}
    ${melody?'<p class="rumor"><b>Melodia Cativante</b> permite defender em combate. Cada sucesso pode esgotar um monstro no seu espaço em vez de remover uma perdição.</p>':''}
    <div class="bonusChoice">${component?fx.entry(g,i,component):actions}${btn('passBonus','Passar')}</div>`]
  }
  return ['Ações · '+p.used.length+'/'+limit,`
   <div class="row skills">${skills.map(([k,label])=>'<span>'+badge(k)+label+'</span>').join('')}</div>
   <div class="actionInfo"><span>${esc(p.spot)} · ${esc(p.used.join(' · ')||'Nenhuma ação registrada')}</span>${modifier}</div>
   ${p.stats.Atraso&&p.used.length<limit&&g.turn===i?`<p class="ruleHelp">Atrasado (§419.2) · pule uma ação para levantar o marcador. ${btn('standUp','Levantar (pular 1 ação)','','primary')}</p>`:''}
   ${g.blocked?'<p class="ruleHelp">Engajado · ações marcadas pedem confirmação.</p>':here.some(c=>c.engaged===i&&c.monster.observer)?'<p>Observador Sem Olhos · não restringe suas ações.</p>':''}
   ${here.some(c=>c.monster.elusive&&c.engaged==null&&!c.exhausted)?'<p>Elusivo · só se engaja quando você o ataca.</p>':''}
   ${actions}
   ${fx.inline(g,i)}
   ${p.hero==='calvin-wright'?`<h3>Amigo de Verdade</h3>
    <select id="partner">${options(g.players.flatMap((q,j)=>q.defeated?[]:[...(j===i?[]:[[String(j),q.name]]),['a'+j,'Aliado de '+q.name]]))}</select>
    <div class="row"><label>Dano<input type="number" value="0" id="transferD"></label><label>Horror<input type="number" value="0" id="transferH"></label>${btn('exchange','Trocar fichas')}</div>`:''}
   <div class="row">${open('resources','Recursos')}${open('codex','Códice')}${btn('open','Teste livre','dice')}${btn('clear','Limpar ações')}</div>
   <small>Ajustar concentrações · limite ${esc(g.focusLimit)}</small><div class="row">${skills.map(([k])=>btn('focus',badge(k)+k,k,p.focus.includes(k)?'active':'')).join('')}</div>`]
 }
 function monsters(g,i,onMap=false){
  const turn=i===0||i===g.turn
  const done=g.monsterRound===g.round
  const control=g.phase===1&&turn?(done?btn('next','Prosseguir para encontros','','primary'):btn('monsters','Resolver fase dos monstros','','primary')):''
  return ['Monstros · '+enemies(g).length,`
   <div class="row">${control}${g.phase===1&&turn&&!done?btn('next','Já resolvi manualmente'):''}${btn('spawn','Comprar do fundo')}</div>
   <p>Espaço instável · ${esc(g.unstable.join(' e '))}</p>
   ${i===0&&g.auto&&g.expanded&&C.reserve?.length?`<details><summary>Reserva das expansões · regra da mesa</summary>
    <p>Coloque um monstro avulso. O baralho de Azathoth fica intacto. Para encobertos, o servidor sorteia uma das faces disponíveis.</p>
    <label>Monstro<select id="reserveName">${opts(C.reserve)}</select></label>
    ${onMap?'':`<label>Espaço<select id="reserveSpot">${options(Object.keys(mapOf(g).adjacent).map(k=>[k,k]),g.players[i].spot)}</select></label>`}
    ${btn('reserve','Colocar no mapa')}</details>`:''}
   ${g.phase===1?(done?'<p>'+esc(g.monsterReport)+'</p>':'<p>O líder escolhe a ordem e resolve empates. Cada investigador distribui as próprias perdas antes do ataque seguinte.</p>'):''}
   <div class="monsterList">${enemies(g).map(c=>`<div>${cardButton(c)}<section><h3>${enemyName(c)}</h3>${esc(c.spot)} · ${state(g,c)}${c.monster.elusive?' · Elusivo':c.monster.observer?' · Sem restrição de ações':''}
    ${c.monster.concealed?'<p>Encoberto · atributos ocultos até engajar</p>':`<p>Vida ${c.monster.remaining}/${c.monster.hp} · Base ${c.monster.base}${c.monster.elite?' + Elite '+c.monster.elite+' × '+c.monster.count:''}${c.monster.other?' + '+c.monster.other:''} · Sofreu ${c.damage}</p><p>Dano ${c.monster.damage} · Horror ${c.monster.horror}</p>`}
    ${(c.monster.effects||[]).map(text=>'<p>'+esc(text)+'</p>').join('')}
    ${g.table.filter(card=>card.attached===c.id).map(card=>btn('card','Associado · '+esc(card.name),card.id)).join('')}
    ${btn('piece','Posicionar',c.id)}</section></div>`).join('')}</div>`]
 }
 function scarSpaces(g){
  const m=mapOf(g)
  const used=new Set(g.tokens.filter(t=>t.scar).map(t=>m.spots[t.spot]?.[2]))
  if(!byNumber(g,22)&&!byNumber(g,24))return []
  return Object.entries(m.locs).filter(([nb])=>!used.has(nb)).flatMap(([,list])=>list)
 }
 function codex(g,i,onMap=false){
  const has=n=>byNumber(g,n),p=g.players[i],sid=g.scenario||'approach_of_azathoth',m=mapOf(g)
  const action=(v,label)=>btn('chapter',label,v)
  const s=[]
  if(sid==='feast_for_umordhoth'){
   if(has(10)&&(g.track.Pistas>=3||!g.auto))s.push(action('banquet10','#10 · Revelar Lita e adoradores'))
   if(has(11)&&(g.track.Perdição>=8||(g.scenarioMarkers||0)>=5||!g.auto))s.push(action('banquet11','#11 · Despertar Umôrdhoth'))
   return `<div class="objective"><h3>${objective(g)}</h3><p>Marcadores de adoradores derrotados · ${g.scenarioMarkers||0}</p>${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  if(sid==='veil_of_twilight'){
   const open=(g.tokens||[]).filter(t=>t.scar&&!t.healed)
   const healed=(g.tokens||[]).filter(t=>t.scar&&t.healed)
   const freeSpaces=onMap?[]:scarSpaces(g)
   if(has(20)&&(g.track.Pistas+g.track.Perdição>=2||!g.auto)){
    s.push(`<fieldset class="lodgePick"><legend>Quem aceita Pacto Obscuro e se une à Loja?</legend>${g.players.map((q,j)=>q.defeated?'':`<label><input type="checkbox" name="lodgeJoin" value="${j}">${esc(q.name)}</label>`).join('')}</fieldset>`+action('veil20','#20 · Resolver proposta de Carl Sanford'))
   }
   if(has(21)?.side==='back'&&open.some(t=>t.spot===p.spot)&&g.track.Pistas>=2)s.push(action('veilHeal','#21 · Curar cicatriz (2 pistas)'))
   if(has(22)&&healed.length>=1)s.push((freeSpaces.length?`<select id="scarSpot1">${opts(freeSpaces)}</select><select id="scarSpot2">${opts(freeSpaces)}</select>`:'')+action('veil22Eureka','#22 · Eureka! (+2 cicatrizes e #23)'))
   if(has(24)&&healed.length>=1)s.push((freeSpaces.length?`<select id="scarSpot1">${opts(freeSpaces)}</select><select id="scarSpot2">${opts(freeSpaces)}</select>`:'')+action('veil24Stay','#24 · Permanecer na Loja (#26)')+action('veil24Betray','#24 · Trair Sanford (#27/#28)'))
   const nb=m.spots[p.spot]?.[2]
   if(has(25)&&g.tokens.some(t=>t.type==='Anomalia'&&t.spot===nb))s.push(action('veilProbe','#25 · Sondar o Vazio (Conh. −1)'))
   const activeLimit=has(22)&&6||has(24)&&6||has(23)&&8||has(26)&&9
   if(activeLimit&&(g.track.Perdição>=activeLimit||!g.auto))s.push((freeSpaces.length&&(has(22)||has(24))?`<select id="scarSpot26">${opts(freeSpaces)}</select>`:'')+action('veilTrigger26','Verso da carta 26 · Invocar #28'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   ${open.length?'<p>Cicatrizes abertas · '+open.map(t=>esc(t.spot)).join(', ')+'</p>':''}
   ${healed.length?'<p>Cicatrizes curadas · '+healed.map(t=>esc(t.spot)).join(', ')+'</p>':''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='echoes_of_the_deep'){
   const linkNum=g.scenarioState?.echoesLink
   if(has(29)&&(g.track.Pistas>=3||!g.auto))s.push(action('echoes29','#29 · Separar vínculos #32–#35'))
   if(has(30)&&(g.track.Perdição>=4||!g.auto))s.push(action('echoes30','#30 · Serviçal de R\'lyeh (#39)'))
   if(has(31)&&p.spot==='Observatório'&&g.track.Pistas>=2&&g.scenarioState?.setAsideLinksCount>0)s.push(action('echoes31Attach','#31 · Anexar vínculo (2 pistas)'))
   if(linkNum)s.push(`<label>Espólios extras<input id="chapterLoot" type="number" min="0" max="${p.stats.Espólios}" value="0"></label>`+action('echoesLinkTest:'+linkNum,'#'+linkNum+' · Cortar vínculo'))
   if(has(36)&&p.spot==='Docas do Rio')s.push(`<label>Espólios extras<input id="chapterLoot" type="number" min="0" max="${p.stats.Espólios}" value="0"></label>`+action('echoes36Close','#36 · Fechar portal (Conh. −2)'))
   if(has(37)&&(g.track.Perdição>=9||!g.auto))s.push(action('echoes37','#37 · Despertar Cthulhu (#40)'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>Vínculos cortados · ${g.scenarioMarkers||0}/4 · Na reserva · ${g.scenarioState?.setAsideLinksCount||0}</p>
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='shots_in_the_dark'){
   const st=g.scenarioState||{},stances=st.stances||{obannion:'agressiva',sheldon:'agressiva'},sc=st.strongholdClues||{obannion:0,sheldon:0}
   const c41=has(41),c44=has(44),c45=has(45),c46=has(46),c50=has(50),c51=has(51)
   if(c41?.side==='front'&&((st.tokenTotal||0)>=3||!g.auto))s.push(action('shots41Flip','#41 · Virar (3+ fichas)'))
   if(c41?.side==='back'&&(g.track.Perdição>=6||!g.auto))s.push(action('shots41Back','#41 · Avançar para #52'))
   if(c44){
    const gangSpot=c44.side==='front'?'Docas do Rio':'La Bella Luna'
    const rivalKey=c44.side==='front'?'obannion':'sheldon'
    const rivalMonsters=enemies(g).filter(c=>c.monster?.[rivalKey])
    if(p.spot===gangSpot)s.push((rivalMonsters.length?`<select id="shotsTarget">${options(rivalMonsters.map(c=>[c.id,c.name.split(' - ')[0]+' · '+c.spot]))}</select>`:'')+action('shots44Action','#44 · Ação na fortaleza (Infl.)'))
   }
   if(c45){
    const otherSpot=c45.side==='front'?'La Bella Luna':'Docas do Rio'
    if(p.spot===otherSpot)s.push(action('shots45DoubleCross','#45 · Jogar para os dois lados (Infl. −1)'))
   }
   if(c46?.side==='front')s.push(action('shots46Pacify','#46 · Pacificar espaço (Infl.)'))
   if(c46?.side==='back')s.push(action('shots46BackTest','#46 · Testar equilíbrio (Infl.)'))
   if(c51?.side==='front'&&(g.track.Pistas>=4||!g.auto))s.push(action('shots51Flip','#51 · Virar (4+ pistas)'))
   if(c51?.side==='back'&&(g.track.Pistas>=6||!g.auto))s.push(action('shots51Back','#51 · Adicionar #50 (6+ pistas)'))
   if(c50?.side==='front'&&(p.spot==='La Bella Luna'||p.spot==='Docas do Rio'))s.push(action('shots50Break','#50 · Quebrar elo (Det. −1)'))
   const stancesTxt="O'Bannion: "+stances.obannion+' (res. '+(st.obannionLeft||0)+') · Sheldon: '+stances.sheldon+' (res. '+(st.sheldonLeft||0)+')'
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>${esc(stancesTxt)}</p>
   ${(st.gangDamage||st.gangHorror||c44||c46)?`<p>Dano na ficha · ${st.gangDamage||0} · Horror na ficha · ${st.gangHorror||0}${st.whiteMarker46?' · Marcador branco':''}</p>`:''}
   ${has(50)?`<p>Pistas nas fortalezas · O'Bannion ${sc.obannion||0}/4 · Sheldon ${sc.sheldon||0}/4</p>`:''}
   ${has(47)?`<p>Vítimas · ${st.victims||0}/4</p>`:''}
   ${has(49)?`<p>Fortaleza O'Bannion · ${st.fortressDamage||0}/${st.fortressHp||4} dano</p>`:''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='silence_of_tsathoggua'){
   const st=g.scenarioState||{},hidden54=(g.tokens||[]).filter(t=>t.chapter===54&&t.type==='Oculto'),here54=hidden54.find(t=>t.spot===p.spot)
   const nb=m.spots[p.spot]?.[2]
   if(has(53)?.side==='front'&&(g.track.Perdição>=2||!g.auto))s.push(action('silence53Flip','#53 · Virar (Aberração na Caverna Negra)'))
   if(has(53)?.side==='back'&&!has(59)&&!has(58)&&(g.track.Perdição>=5||!g.auto))s.push(action('silence53Spawn59','#53 · Adicionar #59 (remove Ponte Erwin)'))
   if(has(54)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(action('silence54Flip','#54 · Posicionar marcadores ocultos'))
   if(has(54)?.side==='back'&&here54)s.push(btn('chapter','#54 · Revelar marcador em '+esc(here54.spot),'silence54Reveal:'+here54.id))
   if(!g.auto&&has(55)?.side==='front'&&nb==='zona_norte'&&g.track.Pistas>=2)s.push(action('silenceDevice:55','#55 · Desativar dispositivo (Obs., 2 pistas)'))
   if(!g.auto&&has(56)?.side==='front'&&nb==='cidade_alta'&&g.track.Pistas>=2)s.push(action('silenceDevice:56','#56 · Desativar dispositivo (Det., 2 pistas)'))
   if(has(57)?.side==='front'&&p.spot==='Prédio de Ciências'&&g.track.Pistas>=1)s.push(`<label>Pistas<input id="silenceClues" type="number" min="1" max="${g.track.Pistas}" value="1"></label>`+action('silence57Test','#57 · Ativar Ciência Alienígena'))
   if(has(59)?.side==='front'&&(g.track.Perdição>=9||!g.auto))s.push(action('silence59Flip','#59 · Despertar Tsathoggua (#60)'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>Marcadores Mi-Go · ${g.scenarioMarkers||0}${(st.removedTiles?.length?' · Peças removidas: '+esc(st.removedTiles.join(', ')):'')}</p>
   ${hidden54.length?'<p>Marcadores ocultos (#54) · '+hidden54.map(t=>esc(t.spot)).join(', ')+'</p>':''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='bound_to_serve'){
   const st=g.scenarioState||{},c121=has(121),c122=has(122),c123=has(123),c124=has(124),c126=has(126),c127=has(127)
   const spirits=(g.tokens||[]).filter(t=>t.boundSpirit&&t.spot===p.spot)
   const seals=(g.tokens||[]).filter(t=>t.chapter===130&&t.type==='Oculto')
   const hereSeal=seals.find(t=>t.spot===p.spot)
   if(c121&&!c124&&(g.track.Perdição>=3||!g.auto))s.push(action('bound121Spawn124','#121 · Adicionar #124 (3+ perdições)'))
   if(c122?.side==='front'&&p.spot==='Loja do Crepúsculo Prateado')s.push(action('bound122Present','#122 · Apresentar evidências a Sanford'))
   if(c123?.side==='front'&&p.spot==='A Casa da Bruxa'&&g.track.Pistas>=1){
    for(const col of ['Azul','Vermelho','Verde'])if((g.tokens||[]).some(t=>t.boundDeal&&t.type===col))s.push(btn('chapter','#123 · Mover '+col,'bound123Deal:'+col))
   }
   if(c123?.side==='back'&&hereSeal)s.push(btn('chapter','#123 · Quebrar selo (Conh.)','bound123Seal:'+hereSeal.id))
   if(c124?.side==='front'&&spirits.length)s.push(action('bound124Clear','#124 · Dissipar espírito (Det.)'))
   if(c124?.side==='front'&&(g.track.Perdição>=6||!g.auto))s.push(action('bound124Flip','#124 · Virar (6+ perdições)'))
   if(c124?.side==='back'&&(g.track.Perdição>=9||!g.auto))s.push(action('bound124Spawn125','#124 · Nyogtha Desperta! (#125)'))
   if(c126?.side==='front'&&p.spot==='A Casa da Bruxa')s.push(action('bound126Bind','#126 · Prender Nyogtha (Conh. −1)'))
   if(c127?.side==='front'&&(st.whiteTokens127?.[i]||0)>0)s.push(action('bound127Extra','#127 · Gastar marcador branco (+1 ação)'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>Marcadores · ${g.scenarioMarkers||0} · Pistas #121 · ${st.clues121||0}/2${c122?' · Perdição #122 · '+(st.doom122||0)+'/3':''}${c126?' · Pistas #126 · '+(st.clues126||0)+'/5':''}</p>
   ${(st.whiteTokens127?.[i]||0)>0?`<p>Marcadores brancos (#127) na sua área · ${st.whiteTokens127[i]}</p>`:''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='dead_cry_out'){
   const st=g.scenarioState||{},hasByst=g.table.some(c=>c.zone==='Mapa'&&c.bystander&&c.spot===p.spot)
   const h140=(g.tokens||[]).filter(t=>t.chapter===140&&t.type==='Oculto'),here140=h140.find(t=>t.spot===p.spot)
   if(has(136)&&hasByst)s.push(action('dead136Rescue','#136 · Resgatar espectador'))
   if(has(137)?.side==='front'&&(g.track.Perdição>=3||!g.auto))s.push(action('dead137Flip','#137 · Virar (3+ perdições)'))
   if(has(137)?.side==='back'&&(g.track.Perdição>=9||!g.auto))s.push(action('dead137Spawn138','#137 · Profeta de Mnar (#138)'))
   if(has(139)?.side==='front'&&(g.track.Pistas>=3||!g.auto))s.push(action('dead139Flip','#139 · Virar (3+ pistas)'))
   if(has(140)?.side==='front'&&here140&&g.track.Pistas>=2)s.push(btn('chapter','#140 · Revelar marcador (2 pistas)','dead140Reveal:'+here140.id))
   if(has(141)?.side==='front'&&p.spot==='Cidade dos Gugs')s.push(action('dead141Free','#141 · Libertar receptáculos (Obs.)'))
   if(has(144)?.side==='front'&&p.spot==='Caminho Oculto'&&g.track.Pistas>=2)s.push(action('dead144Sever','#144 · Romper conexão (2 pistas + 2 Mito)'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>Espectadores · ${st.bystandersCount||0} · Caminho Oculto · canto ${(st.hiddenPathPos||0)+1}/6 · Marcadores · ${g.scenarioMarkers||0}${has(143)?' · Selo verde: '+(st.green143||0)+'/3':''}</p>
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }

  if(sid==='key_and_the_gate'){
   const st=g.scenarioState||{},h153=(g.tokens||[]).filter(t=>t.chapter===153&&t.type==='Oculto'),here153=h153.find(t=>t.spot===p.spot)
   if(has(150)?.side==='front'&&(g.track.Perdição>=4||!g.auto))s.push(action('key150Flip','#150 · Virar (4+ perdições)'))
   if(has(150)?.side==='back'&&!has(156)&&(g.track.Perdição>=8||!g.auto))s.push(action('key150Spawn156','#150 · Bem no Limiar (#156)'))
   if(has(151)?.side==='front'&&p.spot==='A Inominável')s.push(action('key151Find','#151 · Encontrar Sanford'))
   if(has(153)?.side==='front')s.push(action('key153Open','#153 · Abrir Mundo Subterrâneo'))
   if(has(153)?.side==='back'&&here153)s.push(btn('chapter','#153 · Revelar (1 pista)','key153Reveal:'+here153.id+':1'),btn('chapter','#153 · Revelar (2 danos)','key153Reveal:'+here153.id+':0'))
   if(has(154)?.side==='front')s.push(action('key154Lock','#154 · Trancar portal (Conh. −1)'))
   if(has(155)?.side==='front'&&g.track.Pistas>=1)s.push(action('key155Pact','#155 · Receber Pacto Obscuro (1 pista)'))
   return `<div class="objective"><h3>${objective(g)}</h3>
   <p>Antigos · ${g.scenarioMarkers||0}/5${st.underworldAdded?' · Mundo Subterrâneo ativo':''}${has(154)?' · Pistas #154 · '+(st.clues154||0)+'/4':''}${st.whisperDoom?' · Perdição Sussurro · '+st.whisperDoom:''}</p>
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  const districtOf=sp=>{const raw=m.spots[sp]?.[2];return m.expandedParent?.[raw]||raw}
  const terrorButton=()=>{
   const nb=districtOf(p.spot),cnt=(g.tokens||[]).filter(t=>t.type==='Terror'&&t.spot===nb).length+(g.terrorAttached?.[nb]||0)
   return has(61)&&cnt>0?action('terrorResist','#61 · Organizar resistência (Infl.)'):''
  }
  const terrorSummary=()=>{
   const toks=(g.tokens||[]).filter(t=>t.type==='Terror').length
   const att=Object.values(g.terrorAttached||{}).reduce((a,b)=>a+b,0)
   return (toks||att)?`<p>Terror no mapa · ${toks} ficha(s) · ${att} carta(s) anexada(s)</p>`:''
  }
  if(sid==='tyrants_of_ruin'){
   const st=g.scenarioState||{},tb=terrorButton()
   if(tb)s.push(tb)
   if(has(62)?.side==='front'&&(g.track.Perdição>=4||!g.auto))s.push(action('tyrants62Flip','#62 · Virar (4+ perdições)'))
   if(has(62)?.side==='back'&&(g.track.Perdição>=8||!g.auto))s.push(action('tyrants62Spawn73','#62 · Invocar #73 (Dagon e Hidra)'))
   if(has(63)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(action('tyrants63Flip','#63 · Criar baralho (#68–#71)'))
   if(has(64)?.side==='front'&&(g.tokens||[]).some(t=>t.tyrantsRoute&&t.faceUp&&districtOf(t.spot)===districtOf(p.spot)))s.push(action('tyrants64Investigate','#64 · Investigar rota'))
   if(has(65)?.side==='front'&&!has(66)&&!has(67)&&!st.tyrants65Chosen){
    s.push(btn('chapter','#65 · Atrair Pai Dagon','tyrants65Choose:74'),btn('chapter','#65 · Atrair Mãe Hidra','tyrants65Choose:75'))
    if((st.relicsOwned??0)<3)s.push(action('tyrants65Return','#65 · Devolver ao arquivo'))
   }
   if(g.track.Pistas>=1&&enemies(g).some(c=>[51013,51014].includes(c.monster?.tts)||(c.monster?.epic&&['74','75'].includes(c.name))||/Dagon|Hidra/.test(c.name)))s.push(action('tyrantsDamageEpic','#66/#67 · Gastar 1 pista (+1 dano)'))
   return `<div class="objective"><h3>${objective(g)}</h3>${terrorSummary()}<p>Relíquias reveladas · ${st.relicsRevealed||0}/3 · Baralho de investigações · ${st.investigationCount||0}</p>${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  if(sid==='the_pale_lantern'){
   const st=g.scenarioState||{},h81=(g.tokens||[]).filter(t=>t.chapter===81&&t.spot===p.spot)
   if(has(76)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(btn('chapter','#76 · Infiltração (#77)','pale76Choose:77'),btn('chapter','#76 · Interrogatório (#78)','pale76Choose:78'))
   if(has(76)?.side==='front'&&(g.track.Perdição>=4||!g.auto))s.push(action('pale76Doom','#76 · 4+ perdições (#84)'))
   if(has(77)?.side==='front'&&p.spot==='Colégio Hall')s.push(action('pale77Action','#77 · Conseguir convite (Infl.)'))
   if(has(77)?.side==='back'&&g.track.Pistas>=2)s.push(action('pale77BackAction','#77 · Gastar 2 pistas + Explosão'))
   if(has(78)?.side==='front'&&g.unstable.includes(p.spot))s.push(action('pale78Action','#78 · Rastrear Declan (Obs. −1)'))
   if(has(84)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(action('pale84Flip','#84 · Adicionar #80'))
   if(has(84)&&(g.track.Perdição>=8||!g.auto))s.push(action('pale84Spawn85','#84 · Adicionar #85 (+2 perdição no Mito)'))
   if(has(80)?.side==='front'&&g.unstable.includes(p.spot)&&g.track.Pistas>=4)s.push(action('pale80Setup','#80 · Distribuir marcadores (4 pistas)'))
   for(const tok of h81)s.push(btn('chapter','#81 · Revelar marcador','pale81Reveal:'+tok.id))
   if(has(82)?.side==='front'&&p.spot==='Colégio Hall')s.push(action('pale82Steal','#82 · Roubar A Lanterna Fria (Obs. −1)'))
   if(has(83)&&g.track.Pistas>=1)s.push(action('pale83Purify','#83 · Purificar Lanterna Fria (Conh.)'))
   if(has(85)?.side==='front'&&(g.track.Perdição>=12||!g.auto))s.push(action('pale85Flip','#85 · Virar (12+ perdições)'))
   if(has(88)?.side==='front')s.push(btn('chapter','#88 · Aposentar no Navio Branco','pale88Choose:retire'),btn('chapter','#88 · Ajuda de Nodens','pale88Choose:nodens'))
   return `<div class="objective"><h3>${objective(g)}</h3><p>Carta #87 · Perdição ${st.codex87Doom||0} · Pistas ${st.codex87Clues||0} · Conc. ${(st.codex87Focus||[]).length}/3${has(83)?' · Lanterna #90: '+(st.clues90||0)+'/3':''}</p>${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  if(sid==='ithaquas_children'){
   const tb=terrorButton();if(tb)s.push(tb)
   const faceUpBy=col=>(g.tokens||[]).filter(t=>t.ithaquaColor===col&&!t.faceDown)
   const hasColor=col=>(g.tokens||[]).some(t=>t.ithaquaColor===col)||(g.scenarioState?.ithaquaSheetMarkers?.[col]||0)>0
   if(has(91)?.side==='back'&&(g.track.Perdição>=4||!g.auto))s.push(action('ithaqua91Spawn103','#91 · Inverno sem Fim (#103)'))
   if(has(92)?.side==='front'&&g.track.Pistas>=1)s.push(action('ithaqua92Strike','#92 · Usar pista contra Wendigo'))
   if(has(93)?.side==='front'&&(faceUpBy('Verde').length>=3||!g.auto)){
    s.push(btn('chapter','#93 → #99 Derrotar Ithaqua','ithaquaChoosePath:93:99'))
    if(hasColor('Azul'))s.push(btn('chapter','#93 → #96 Purgar Vítimas','ithaquaChoosePath:93:96'))
    if(hasColor('Branco'))s.push(btn('chapter','#93 → #98 Selar Ithaqua','ithaquaChoosePath:93:98'))
   }
   if(has(94)?.side==='front'&&g.track.Pistas>=1)s.push((onMap?'':`<select id="ithaquaSpot">${options(Object.values(m.locs).flat().map(x=>[x,x]))}</select>`)+action('ithaqua94Place','#94 · Pôr marcador azul'))
   if(has(94)?.side==='front'&&(faceUpBy('Azul').length>=3||!g.auto)){
    s.push(btn('chapter','#94 → #100 Estilhaçar a Pedra','ithaquaChoosePath:94:100'))
    if(hasColor('Verde'))s.push(btn('chapter','#94 → #96 Purgar Vítimas','ithaquaChoosePath:94:96'))
    if(hasColor('Branco'))s.push(btn('chapter','#94 → #97 Banir Ithaqua','ithaquaChoosePath:94:97'))
   }
   if(has(95)?.side==='front'&&g.track.Pistas>=1)s.push(action('ithaqua95Place','#95 · Anular magia (Conh. −1)'))
   if(has(95)?.side==='front'){
    const whiteNbs=new Set(faceUpBy('Branco').map(t=>districtOf(t.spot)))
    const hasInn=['village','shore','devil_reef'].some(nb=>whiteNbs.has(nb))
    const hasKing=['harbor','central','high_house'].some(nb=>whiteNbs.has(nb))
    const hasArk=[...whiteNbs].some(nb=>!['village','shore','devil_reef','harbor','central','high_house'].includes(nb))
    if((hasInn&&hasKing&&hasArk)||!g.auto){
     s.push(btn('chapter','#95 → #101 Proteger o Vale','ithaquaChoosePath:95:101'))
     if(hasColor('Azul'))s.push(btn('chapter','#95 → #97 Banir Ithaqua','ithaquaChoosePath:95:97'))
     if(hasColor('Verde'))s.push(btn('chapter','#95 → #98 Selar Ithaqua','ithaquaChoosePath:95:98'))
    }
   }
   if(has(99)?.side==='front')s.push(action('ithaqua99Spawn','#99 · Invocar Ithaqua (#105)'))
   if(has(101)?.side==='front')s.push(action('ithaqua101Place','#101 · Proteger espaço'))
   if(has(103)?.side==='front'&&(g.track.Perdição>=10||!g.auto))s.push(action('ithaqua103Resolve','#103 · Descartar pistas/marcadores (#102)'))
   if((has(96)||has(97)||has(98)||has(100))&&(g.tokens||[]).some(t=>t.ithaquaColor&&!t.faceDown&&t.spot===p.spot))s.push(action('ithaquaFlipMarker','Virar marcador no espaço'))
   return `<div class="objective"><h3>${objective(g)}</h3>${terrorSummary()}${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  if(sid==='dreams_of_rlyeh'){
   const st=g.scenarioState||{}
   if(has(106)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(action('rlyeh106Flip','#106 · Agentes da Loucura (2+ pistas)'))
   if(has(106)?.side==='back'&&(g.tokens||[]).some(t=>t.rlyeh106&&t.spot===p.spot))s.push(action('rlyeh106Investigate','#106 · Descartar marcador branco'))
   if(has(107)?.side==='front'&&(g.track.Perdição>=4||!g.auto))s.push(action('rlyeh107Flip','#107 · Revelar cidade (#117–#120)'))
   if(has(108)?.side==='front'&&(g.track.Pistas>=2||!g.auto))s.push(action('rlyeh108Flip','#108 · Sortear final (#109–#112)'))
   if(has(109)?.side==='front')s.push(action('rlyeh109Spawn','#109 · Invocar Cthulhu (#40)'))
   if(has(110)?.side==='front')s.push(action('rlyeh110Call','#110 · Chamar Polícia Federal (Infl. −2)'))
   if(has(111)?.side==='front'&&g.track.Pistas>=1)s.push(action('rlyeh111Ward','#111 · Colocar proteção (1 pista)'))
   if(has(112)?.side==='front'&&g.track.Pistas>=2)s.push(action('rlyeh112Plant','#112 · Plantar bomba (2 pistas)'))
   if(st.rlyehBranch&&(g.track.Perdição>=7||!g.auto)&&![113,114,115,116].some(n=>has(n)))s.push(action('rlyehSpawnDoomCard','Revelar carta de desfecho (7+ perdições)'))
   const finalCard=[113,114,115,116].find(n=>has(n))
   if(st.rlyehBranch&&finalCard)s.push(btn('chapter','Tentar deter o derradeiro fim (#'+finalCard+')','rlyeh113To116Hold',g.track.Perdição>=8?'primary':''))
   const finalMeta={113:['Conhecimento','2 horrores diretos'],114:['Determinação','1 concentração'],115:['Força','2 danos diretos'],116:['Determinação','1 dano e 1 horror diretos']}[finalCard]
   const finalAlert=finalCard?`<p class="${g.track.Perdição>=8?'cautionText':''}">${g.track.Perdição>=8?'⚠ Perigo iminente (10 perdições abre o teste final automático): ':'Carta final #'+finalCard+': '}custo <b>${finalMeta[1]}</b> · teste de <b>${finalMeta[0]}</b> (&gt; ${st.rlyehBranchDoom||0} sucesso(s)).</p>`:''
   return `<div class="objective"><h3>${objective(g)}</h3><p>Investigações · ${st.investigationCount||0}${st.rlyehBranch?' · Ramo ativo: #'+st.rlyehBranch+' · Perdição no ramo: '+(st.rlyehBranchDoom||0):''}</p>${finalAlert}${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
  }
  const hidden=g.tokens.filter(t=>t.type==='Oculto'),here=hidden.find(t=>t.spot===p.spot)
  if(!has(6)&&!has(7)&&!hidden.length&&(has(3)||has(5))&&(g.track.Pistas>=3||!g.auto))s.push(action('markers','#4 · Distribuir marcadores'))
  if(has(3)&&g.track.Perdição>=3)s.push((onMap?'':'<select id="street">'+opts(g.leaderStreets)+'</select>')+action('early','#3 · Cultista e carta 5'))
  if(has(5)&&g.track.Perdição>=7)s.push(action('future','#5 · Preparar O Futuro'))
  if(has(6)?.side==='front')s.push(action('ritual','#6 · Interromper ritual (5 pistas)'))
  if(has(7)?.side==='back')s.push(action('protect','#7 · Proteger Arkham (3 pistas)'))
  if(has(8)&&p.spot===g.epicenter)s.push(action('enterFuture','#8 · Entrar no Futuro'))
  if(has(9)&&p.spot==='O Futuro')s.push('<label>Modificador extra<input type="number" value="0" id="bonus" min="-30" max="30"></label>'+action('transfer','#9 · Testar Conhecimento −2'))
  if(here)s.push(btn('reveal','Revelar em '+esc(here.spot),here.id,'primary'))
  return `<div class="objective"><h3>${objective(g)}</h3>
   ${has(8)||has(7)?'<p>Epicentro · '+esc(g.epicenter)+'</p>':''}
   ${hidden.length?'<p>Marcadores ocultos · '+hidden.map(t=>esc(t.spot)).join(', ')+'</p>':''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
 }
 return {badge,tray,floatingActions,skillTray,actions,monsters,state,codex,scarSpaces,objective}
}
