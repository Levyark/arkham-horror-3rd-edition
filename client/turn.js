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
 function objective(g){
  const has=n=>byNumber(g,n),clues=g.track.Pistas,doom=g.track.Perdição
  if(g.status!=='game')return esc(g.ending||g.status)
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
  return ['Ações · '+p.used.length+'/'+limit,g.blocked?(g.wardEngaged?'Engajado · pode também defender com Melodia.':'Engajado · ataque, evada ou concentre-se.'):objective(g),
   p.used.length>=limit?btn('next','Encerrar turno','','primary'):open('actions','Escolher ação')]
 }
 function tray(g,i){
  const [title,detail,control]=prompt(g,i)
  return `<section class="guide"><h3>${title}</h3><div>${detail}</div>${control}</section>`
 }
 function test(g,i){
  const t=g.test,p=g.players[i],r=g.roll
  const dice=renderDice(r,t.i===i)
  const engaged=enemies(g).filter(c=>(c.engaged===i||c.monster.engagedHere)&&!c.monster.locked)
  const optionsForCost=[...p.focus.map(k=>[k,'Concentração · '+k]),...(p.stats.Pistas?[['Pistas','Uma pista']]:[]),['manual','Efeito de carta ou custo manual']]
  const mayChoose=t.name==='Defender'||t.name==='Analisar'
  const max=Math.min(r.hits,t.name==='Defender'?g.tokens.filter(x=>x.spot===p.spot&&x.type==='Perdição').length:p.stats.Pistas)
  const choices=t.name==='Evadir'&&r.hits&&r.hits<engaged.length?'<p>Escolha '+r.hits+' monstro(s) para deixar exausto(s).</p>'+engaged.map(c=>'<label class="evade"><input type="checkbox" name="evade" value="'+c.id+'">'+enemyName(c)+'</label>').join(''):''
  return ['Teste · '+t.name,`<h3>${esc(g.players[t.i].name)} · ${r.skill} ${r.mod||''}</h3>
   <div class="row dice">${dice}</div><h3>${r.hits} sucesso(s)</h3>
   ${t.favors?'<p>Cada sucesso coloca $1 nesta carta. Gaste antes do próximo turno. Esse dinheiro não pode ser trocado.</p>':''}
   ${fx.inline(g,i)}
   ${i===t.i?`<label>Para rerrolar, escolha o custo e clique no dado<select id="cost">${options(optionsForCost)}</select></label>
   ${g.resources.some(r=>r.op==='research'&&!r.spent)?'<label><input id="research" type="checkbox"> Anotações de Pesquisa · +1 em vez de rerrolar</label>':''}
   ${mayChoose?`<label>${t.name==='Defender'?'Perdições a remover':'Pistas para o cenário'}<select id="amount">${opts(Array.from({length:max+1},(_,j)=>j),max)}</select></label>`:''}
   ${t.name==='Defender'&&g.wardEngaged&&r.hits?local(g,i).filter(c=>!c.exhausted).map(c=>`<label class="melody"><input type="checkbox" value="${c.id}"> Usar um sucesso para esgotar ${enemyName(c)}</label>`).join(''):''}
   ${choices}${btn('resolve','Aplicar resultado','','primary')}`:'Aguardando o investigador.'}
   ${i===0||i===t.i?btn('resolve','Resolver manualmente','manual'):''}`]
 }
 function actions(g,i){
  if(g.test)return test(g,i)
  const p=g.players[i],h=C.people[p.hero],here=local(g,i),limit=g.actionLimit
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
  const trade=others.length?`<div class="swap">${select('recipient',others)}${select('currency',['Dinheiro','Pistas','Espólios'].map(x=>[x,x]))}<input aria-label="Quantidade" id="quantity" type="number" value="1" min="1"></div>`:''
  const actions=`${g.astral?.i===i?'<p>Projeção Astral · escolha uma ação em '+esc(g.astral.spot)+' sem deslocar sua peça.</p>'+btn('passAstral','Encerrar projeção'):''}<div class="actionGrid">
   ${state('Mover','Mover · arraste no mapa','showMoves','',`<small>${g.moveLimit} grátis · até +2 por $1 cada</small>`)}
   ${state('Coletar recursos','Coletar $1','action')}
   ${state('Concentrar','Concentrar',focus.length&&g.focusLimit?'guided':'action','Concentrar',select('focusKey',focus)+(p.focus.length>=g.focusLimit&&p.focus.length?select('drop',p.focus.map(k=>[k,'Trocar '+k])):''))}
   ${state('Defender',g.wardEngaged?'Defender · Melodia':'Defender · Conhecimento')}
   ${state('Analisar','Analisar · Observação')}
   ${state('Evadir','Evadir · Observação',here.some(c=>c.engaged===i||c.monster.engagedHere)?'guided':'action')}
   ${state('Atacar','Atacar · Força',here.length?'guided':'action','Atacar',here.length?select('target',here.map(c=>[c.id,c.name.split(' - ')[0]+' · '+(c.monster.concealed?'Encoberto':(c.monster.hp-c.damage)+' vida')])):'')}
   ${state('Trocar',others.length?'Trocar · entregar':'Trocar',others.length?'trade':'action','Trocar',trade)}
   ${state('Componente','Componente','action')}
  </div>`
  const modifier='<label>Modificador <input id="bonus" type="number" value="0" min="-30" max="30"></label>'
  if(b){
   const melody=b.name==='Defender'&&g.wardEngaged
   const skill={Atacar:'Força',Analisar:'Observação',Defender:'Conhecimento',Evadir:'Observação'}[b.name]
   return ['Ação extra · '+esc(b.source),`
    <div class="actionInfo"><span>${esc(p.spot)}${skill?' · '+badge(skill)+skill+' '+g.skills[skill]:''}</span>${skill?modifier:''}</div>
    <p>Você pode ${esc(b.name.toLowerCase())} sem gastar uma das ações do seu turno.</p>
    ${melody?'<p class="rumor"><b>Melodia Cativante</b> permite defender em combate. Cada sucesso pode esgotar um monstro no seu espaço em vez de remover uma perdição.</p>':''}
    <div class="bonusChoice">${actions}${btn('passBonus','Passar')}</div>`]
  }
  return ['Ações · '+p.used.length+'/'+limit,`
   <div class="row skills">${skills.map(([k,label])=>'<span>'+badge(k)+label+'</span>').join('')}</div>
   <div class="actionInfo"><span>${esc(p.spot)} · ${esc(p.used.join(' · ')||'Nenhuma ação registrada')}</span>${modifier}</div>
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
 function monsters(g,i){
  const turn=i===0||i===g.turn
  const done=g.monsterRound===g.round
  const control=g.phase===1&&turn?(done?btn('next','Prosseguir para encontros','','primary'):btn('monsters','Resolver fase dos monstros','','primary')):''
  return ['Monstros · '+enemies(g).length,`
   <div class="row">${control}${g.phase===1&&turn&&!done?btn('next','Já resolvi manualmente'):''}${btn('spawn','Comprar do fundo')}</div>
   <p>Espaço instável · ${esc(g.unstable.join(' e '))}</p>
   ${i===0&&g.auto&&g.expanded&&C.reserve?.length?`<details><summary>Reserva das expansões · regra da mesa</summary>
    <p>Coloque um monstro avulso. O baralho de Azathoth fica intacto. Para encobertos, o servidor sorteia uma das faces disponíveis.</p>
    <label>Monstro<select id="reserveName">${opts(C.reserve)}</select></label>
    <label>Espaço<select id="reserveSpot">${options(Object.keys(C.adjacent).map(k=>[k,k]),g.players[i].spot)}</select></label>
    ${btn('reserve','Colocar no mapa')}</details>`:''}
   ${g.phase===1?(done?'<p>'+esc(g.monsterReport)+'</p>':'<p>O líder escolhe a ordem e resolve empates. Cada investigador distribui as próprias perdas antes do ataque seguinte.</p>'):''}
   <div class="monsterList">${enemies(g).map(c=>`<div>${cardButton(c)}<section><h3>${enemyName(c)}</h3>${esc(c.spot)} · ${state(g,c)}${c.monster.elusive?' · Elusivo':c.monster.observer?' · Sem restrição de ações':''}
    ${c.monster.concealed?'<p>Encoberto · atributos ocultos até engajar</p>':`<p>Vida ${c.monster.remaining}/${c.monster.hp} · Base ${c.monster.base}${c.monster.elite?' + Elite '+c.monster.elite+' × '+c.monster.count:''}${c.monster.other?' + '+c.monster.other:''} · Sofreu ${c.damage}</p><p>Dano ${c.monster.damage} · Horror ${c.monster.horror}</p>`}
    ${(c.monster.effects||[]).map(text=>'<p>'+esc(text)+'</p>').join('')}
    ${g.table.filter(card=>card.attached===c.id).map(card=>btn('card','Associado · '+esc(card.name),card.id)).join('')}
    ${btn('piece','Posicionar',c.id)}</section></div>`).join('')}</div>`]
 }
 function codex(g,i){
  const has=n=>byNumber(g,n),p=g.players[i]
  const action=(v,label)=>btn('chapter',label,v)
  const hidden=g.tokens.filter(t=>t.type==='Oculto'),here=hidden.find(t=>t.spot===p.spot)
  const s=[]
  if(!has(6)&&!has(7)&&!hidden.length&&(has(3)||has(5))&&(g.track.Pistas>=3||!g.auto))s.push(action('markers','#4 · Distribuir marcadores'))
  if(has(3)&&g.track.Perdição>=3)s.push('<select id="street">'+opts(g.leaderStreets)+'</select>'+action('early','#3 · Cultista e carta 5'))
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
 return {badge,tray,actions,monsters,state,codex,objective}
}
