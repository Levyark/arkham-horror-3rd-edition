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
  if(g.story)return ['Encontro de '+esc(g.players[g.story.i].name),g.story.i===i?esc(g.story.spot):'Aguardando resolução',g.story.i===i?open('story','Continuar o evento'):'']
  if(g.phase===1)return ['Fase dos monstros',g.monsterRound===g.round?'Efeitos aplicados. Confira o histórico.':'Ative os monstros, resolva os ataques e prepare os exaustos.',open('monsters','Ver monstros')]
  if(g.phase===3&&g.players.some(q=>q.defeated)){
   const n=g.players.findIndex(q=>q.defeated)
   if(i===0||p.defeated)return ['Investigador derrotado','Retire as fichas do Mito normalmente. Escolha o sucessor antes da próxima rodada.',btn('player','Substituir',p.defeated?i:n)]
  }
  if(!turn)return ['Vez de '+esc(g.players[g.turn].name),objective(g),open('codex','Ver códice')]
  if(p.defeated&&g.phase!==3)return ['Investigador derrotado','Encerre o turno. Escolha um substituto no fim da rodada.',btn('next','Passar a vez')]
  if(g.phase===3)return ['Fase do Mito',(p.myth||0)+'/2 fichas retiradas · '+g.remaining+' no repositório',open('myth','Abrir repositório')]
  if(g.phase===2){
   const done=p.encounter||g.blocked
   return ['Encontro · '+esc(p.spot),g.blocked?'Engajado · sem encontro.':p.encounter?'Conclua o texto e devolva a carta.':p.spot==='O Futuro'?'Sofra dois horrores.':'Leia o trecho correspondente ao seu local.',done?btn('next','Encerrar turno'):btn('encounter','Resolver encontro','','primary')]
  }
  const limit=g.actionLimit
  return ['Ações · '+p.used.length+'/'+limit,g.blocked?'Engajado · ataque, evada ou concentre-se.':objective(g),
   p.used.length>=limit?btn('next','Encerrar turno','','primary'):open('actions','Escolher ação')]
 }
 function tray(g,i){
  const [title,detail,control]=prompt(g,i)
  return `<section class="guide"><h3>${title}</h3><div>${detail}</div>${control}</section>`
 }
 function test(g,i){
  const t=g.test,p=g.players[i],r=g.roll
  const dice=renderDice(r,t.i===i)
  const engaged=enemies(g).filter(c=>c.engaged===i)
  const optionsForCost=[...p.focus.map(k=>[k,'Concentração · '+k]),...(p.stats.Pistas?[['Pistas','Uma pista']]:[]),['manual','Efeito de carta ou custo manual']]
  const mayChoose=t.name==='Defender'||t.name==='Analisar'
  const max=Math.min(r.hits,t.name==='Defender'?g.tokens.filter(x=>x.spot===p.spot&&x.type==='Perdição').length:p.stats.Pistas)
  const choices=t.name==='Evadir'&&r.hits&&r.hits<engaged.length?'<p>Escolha '+r.hits+' monstro(s) para deixar exausto(s).</p>'+engaged.map(c=>'<label class="evade"><input type="checkbox" name="evade" value="'+c.id+'">'+enemyName(c)+'</label>').join(''):''
  return ['Teste · '+t.name,`<h3>${esc(g.players[t.i].name)} · ${r.skill} ${r.mod||''}</h3>
   <div class="row dice">${dice}</div><h3>${r.hits} sucesso(s)</h3>
   ${fx.inline(g,i)}
   ${i===t.i?`<label>Para rerrolar, escolha o custo e clique no dado<select id="cost">${options(optionsForCost)}</select></label>
   ${g.resources.some(r=>r.op==='research'&&!r.spent)?'<label><input id="research" type="checkbox"> Anotações de Pesquisa · +1 em vez de rerrolar</label>':''}
   ${mayChoose?`<label>${t.name==='Defender'?'Perdições a remover':'Pistas para o cenário'}<select id="amount">${opts(Array.from({length:max+1},(_,j)=>j),max)}</select></label>`:''}
   ${choices}${btn('resolve','Aplicar resultado','','primary')}`:'Aguardando o investigador.'}
   ${i===0||i===t.i?btn('resolve','Resolver manualmente','manual'):''}`]
 }
 function actions(g,i){
  if(g.test)return test(g,i)
  const p=g.players[i],h=C.people[p.hero],here=local(g,i),limit=g.actionLimit
  const record=['Mover','Coletar recursos','Concentrar','Defender','Atacar','Evadir','Analisar','Trocar','Componente']
  const act=(n,label=n)=>btn('guided',label,n)
  const b=g.bonusAction,allowed=n=>!b||b.seat===i&&b.name===n
  const active=g.auto&&g.phase===0&&!p.defeated&&(b?b.seat===i:g.turn===i&&p.used.length<limit)
  const moves=g.moves.map(x=>[x.spot,x.spot+' · '+x.path.length+' espaço(s)'+(x.cost?' · $'+x.cost:'')])
  const move=active&&allowed('Mover')&&!p.used.includes('Mover')&&moves.length?`<h3>Movimento · ${g.moveLimit} espaços grátis</h3><div class="row"><select id="route">${options(moves)}</select>${act('Mover')}</div><small id="path">${esc(g.moves[0].path.join(' → '))}</small>`:''
  const skills=Object.entries(h.skills).map(([key,v])=>[key,key+' · '+g.skills[key]])
  const focus=skills.filter(([k])=>p.focus.filter(n=>n===k).length<(g.resources.some(r=>r.name==='Superar Todas as Adversidades')?2:1))
  const abilities=skills.map(([key,label])=>btn('focus',badge(key)+label,key,p.focus.includes(key)?'active':'')).join('')
  const others=g.players.flatMap((q,j)=>j!==i&&!q.defeated&&(q.spot===p.spot||g.resources.some(r=>r.name==='Duque')&&C.spots[p.spot][2]!=='ruas'&&C.spots[p.spot][2]===C.spots[q.spot][2])?[[j,q.name]]:[])
  const trade=!b&&others.length&&(!g.auto||g.turn===i&&g.phase===0&&!g.blocked&&(active||p.used.at(-1)==='Trocar'))?`
   <details><summary>Trocar recursos neste espaço</summary>
    <p>O primeiro envio registra Trocar. Envie os outros recursos antes da próxima ação. Entregue cartas pelo leitor.</p>
    <div class="row"><select id="recipient">${options(others)}</select><select id="currency">${opts(['Dinheiro','Pistas','Espólios'])}</select>
    <input id="quantity" type="number" min="1" value="1">${btn('trade','Entregar')}</div>
   </details>`:''
  const actions=[]
  if(g.blocked&&g.wardEngaged&&!p.used.includes('Defender')&&g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição'))actions.push(act('Defender','Defender · Melodia'))
  if(!g.blocked){
   if(allowed('Coletar recursos')&&!p.used.includes('Coletar recursos'))actions.push(btn('action','Coletar $1','Coletar recursos'))
   if(allowed('Defender')&&!p.used.includes('Defender')&&g.tokens.some(t=>t.type==='Perdição'&&t.spot===p.spot))actions.push(act('Defender','Defender · Conhecimento'))
   if(allowed('Analisar')&&!p.used.includes('Analisar')&&p.stats.Pistas)actions.push(act('Analisar','Analisar · Observação'))
  }
  if(allowed('Evadir')&&here.some(c=>c.engaged===i)&&!p.used.includes('Evadir'))actions.push(act('Evadir','Evadir · Observação'))
  return ['Ações · '+p.used.length+'/'+limit,`
   <div class="row skills">${skills.map(([k,label])=>'<span>'+badge(k)+label+'</span>').join('')}</div>
   <p>${esc(p.spot)} · ${p.used.join(' · ')||'Nenhuma ação registrada'}</p>
   ${fx.inline(g,i)}${fx.before(g)}
   ${active?`
   ${g.blocked?'<p>Você está engajado. Evada, ataque ou concentre-se.</p>':''}
   ${b?`<div class="rumor">${b.source} · ${b.name} ${btn('passBonus','Passar')}</div>`:''}
   ${p.hero==='calvin-wright'&&!b&&!g.blocked&&!p.used.includes('Amigo de Verdade')?`<details><summary>Amigo de Verdade · trocar fichas</summary>
    <p>Valor positivo transfere para Calvin. Valor negativo transfere para o alvo. O dono seleciona o aliado.</p>
    <select id="partner">${options(g.players.flatMap((q,j)=>q.defeated?[]:[...(j===i?[]:[[String(j),q.name]]),['a'+j,'Aliado de '+q.name]]))}</select>
    <div class="row"><label>Dano<input type="number" value="0" id="transferD"></label><label>Horror<input type="number" value="0" id="transferH"></label>${btn('exchange','Trocar')}</div></details>`:''}
   ${move}
   ${allowed('Concentrar')&&focus.length&&!p.used.includes('Concentrar')?`<div class="row"><select id="focusKey">${options(focus)}</select>
    ${p.focus.length>=g.focusLimit?'<select id="drop">'+options(p.focus.map(k=>[k,'Substituir '+k]))+'</select>':''}${act('Concentrar')}</div>`:''}
   <div class="row"><label>Modificador de cartas<input id="bonus" type="number" value="0" min="-30" max="30"></label>${actions.join('')}</div>
   ${allowed('Atacar')&&here.length&&(!p.used.includes('Atacar')||g.repeatAttack)?`<div class="row"><select id="target">${options(here.map(c=>[c.id,c.name.split(' - ')[0]+' · '+(c.monster.hp-c.damage)+' vida · Força '+c.monster.attack]))}</select>${act('Atacar','Atacar · Força')}</div>`:''}
   `:g.auto?'<p>As ações guiadas ficam disponíveis na sua vez, na fase de ação.</p>':''}
   ${trade}
   <div class="row">${open('codex','Códice')}${btn('open','Teste livre','dice')}${btn('piece','Meu marcador','p'+i)}${btn('action','Componente','Componente')}</div>
   <details ${g.auto?'':'open'}><summary>Ajustes manuais de ações e concentração</summary>
   <p>Registre a ação e resolva os efeitos na mesa. Coletar recursos soma $1 na automação parcial.</p>
   <div class="row">${record.map(n=>btn('action',n,n)).join('')}</div>
   <small>Limite de concentração · ${esc(g.focusLimit)}</small><div class="row">${abilities}</div>${btn('clear','Limpar ações')}</details>`]
 }
 function monsters(g,i){
  const turn=i===0||i===g.turn
  const done=g.monsterRound===g.round
  const control=g.phase===1&&turn?(done?btn('next','Prosseguir para encontros','','primary'):btn('monsters','Resolver fase dos monstros','','primary')):''
  return ['Monstros · '+enemies(g).length,`
   <div class="row">${control}${g.phase===1&&turn&&!done?btn('next','Já resolvi manualmente'):''}${btn('spawn','Comprar do fundo')}</div>
   <p>Espaço instável · ${esc(g.unstable.join(' e '))}</p>
   ${g.phase===1?(done?'<p>'+esc(g.monsterReport)+'</p>':'<p>O líder escolhe a ordem e resolve empates. Cada investigador distribui as próprias perdas antes do ataque seguinte.</p>'):''}
   <div class="monsterList">${enemies(g).map(c=>`<div>${cardButton(c)}<section><h3>${enemyName(c)}</h3>${esc(c.spot)} · ${state(g,c)}
    <p>Vida ${c.monster.remaining}/${c.monster.hp} · Base ${c.monster.base}${c.monster.elite?' + Elite '+c.monster.elite+' × '+c.monster.count:''}${c.monster.other?' + '+c.monster.other:''} · Sofreu ${c.damage}</p><p>Dano ${c.monster.damage} · Horror ${c.monster.horror}</p>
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
  if(here)s.push('<label>Recuar em caso de barreira<select id="retreat">'+opts(C.adjacent[p.spot])+'</select></label>'+btn('reveal','Revelar em '+esc(here.spot),here.id,'primary'))
  return `<div class="objective"><h3>${objective(g)}</h3>
   ${has(8)||has(7)?'<p>Epicentro · '+esc(g.epicenter)+'</p>':''}
   ${hidden.length?'<p>Marcadores ocultos · '+hidden.map(t=>esc(t.spot)).join(', ')+'</p>':''}
   ${g.status==='game'&&s.length?'<div class="row">'+s.join('')+'</div>':''}</div>`
 }
 return {badge,tray,actions,monsters,state,codex,objective}
}
