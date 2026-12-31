import {settings,sessions as vault,remember,artURL,isArtURL,loadData,loadImage,insist,retryNow,invitation,setArtVersion} from './platform.js'
import {changes,dice,deal,rollAnimation,speed} from './presentation.js'
import {effects,keys,shortcuts,sound,soundOn} from './effects.js'
import {guide} from './turn.js'
import {board,colors,connectTable} from './efeitos/jogo/ponte.js'
import {hand} from './hand.js'
import {spatialOptions} from './map-choice.js'
import {renderStats,formatStatsSummary} from './stats.js'
import {createSetup} from './setup.js'
const $=id=>document.getElementById(id),app=$('app'),modal=$('modal')
const C=await loadData('catalog'),heroes=Object.keys(C.people),phases=['Ação','Monstros','Encontros','Mito']
C.assets['Método Científico']=C.assets['Princípio Esotérico'].reverse
C.assets['O Observador']={...C.assets['O Observador'].reverse,reverse:C.assets['O Observador']}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(cmd,label,v='',cl='')=>`<button class="${cl}" data-cmd="${cmd}" data-v="${esc(v)}">${label}</button>`
const options=(entries,value)=>entries.map(([k,label])=>`<option value="${esc(k)}" ${k==value?'selected':''}>${esc(label)}</option>`).join('')
const opts=(list,v)=>options(list.map(x=>[x,x]),v)
const img=(file,cl='')=>`<img class="${cl}" loading="lazy" src="${artURL(file)}" alt="">`
const own=()=>g.players[me],host=()=>mySeats.includes(0)||me===0,hero=()=>C.people[own().hero]
const scenList=()=>Object.values(C.scenarios||{approach_of_azathoth:{id:'approach_of_azathoth',name:'Azathoth se Aproxima',initial:'Estação Ferroviária',story:'',districts:C.tiles.slice(0,5).map(t=>t.label),rule:'anomaly',anomalyDeck:'Fissura Temporal',map:{tiles:C.tiles,spots:C.spots,locs:C.locs,adjacent:C.adjacent}}})
const scen=()=>C.scenarios?.[g.scenario||'approach_of_azathoth']||scenList()[0]
const activeMap=()=>scen().map||{tiles:C.tiles,spots:C.spots,locs:C.locs,adjacent:C.adjacent}
const title='<div class="wordmark">ARKHAM <span>HORROR</span></div>'
let channel,retry,g={},me,mySeats=[],session,scene,sceneScenario='',noticeTimer,roomTab='log',statsTab='resumo',panel='',arg='',tab='Minha mão',deck='itens',spot,skill='Força',mod=0,rules,cardCatalog,cardQuery='',cardDeck='Tudo',expandedAction='',menu='',swapTargetSkill='',filter='Tudo',query='',editPlayer,tokenKind='Perdição'
let clockBase=0
const liveClockMs=()=>g.status==='game'&&!g.paused&&channel?.connected?Math.max(0,performance.now()-clockBase):0
function showTime(){
 const t=Math.floor(((g.elapsed||0)+liveClockMs())/1000)
 const value=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')
 document.querySelectorAll('[data-clock]').forEach(el=>el.textContent=value)
}
setInterval(showTime,1000)
function timeline(){
 const rows=g.players.map((p,j)=>`<section class="seat ${j===g.turn?'now':''}">${img(C.people[p.hero].portrait)}<div><b>${esc(p.name)} · ${esc(C.people[p.hero].name)}</b>
 <small>${p.retired?'Aposentado':p.defeated?'Derrotado':g.done.includes(j)?'Concluiu':g.turn===j?'Vez atual':'Aguarda'} · ${g.online.includes(j)?'online':'ausente'}</small></div><b>${g.phase===0?Math.max(0,(p.actionLimit??p.limit)-p.used.length)+' ações':g.phase===3?(p.myth||0)+'/2 fichas':''}</b></section>`).join('')
 const undo=g.undo?`<section class="rumor"><small>ÚLTIMA AÇÃO · ${g.undo.count}/12</small><p>${esc(g.undo.label)}</p>${g.undo.sensitive?'<p>Já houve uma revelação ou decisão sensível. Desfazer não apaga o que os jogadores viram.</p>':''}${btn('undo','Desfazer última ação')}</section>`:''
 return ['Partida · '+phases[g.phase],`<div class="pool"><div>Rodada ${g.round}${g.paused&&g.status==='game'?' <span class="pauseTag">PAUSADO</span>':''}</div><strong data-clock></strong></div><div class="row">${g.status==='game'?btn('pause',g.paused?'▶ Retomar cronômetro':'⏸ Pausar cronômetro','',g.paused?'ready':''):''}${btn('open','Estatísticas da partida','stats','primary')}</div><div class="${g.players.length>3?'fullParty':'partyRows'}">${rows}</div>
 <p>${g.pending+(g.story?1:0)} passo(s) pendente(s) · ${g.test?'Teste de '+esc(g.players[g.test.i].name):g.question?'Decisão de '+esc(g.players[g.question.seat].name):g.story?(g.story.headline?'Manchete de ':'Encontro de ')+esc(g.players[g.story.i].name):'Sem decisão pendente'}</p>
 ${g.receipt?`<section class="rumor"><small>${g.receipt.headline?'SUA ÚLTIMA MANCHETE':'SEU ÚLTIMO ENCONTRO'} · RODADA ${g.receipt.round}</small><h3>${esc(g.receipt.headline||g.receipt.spot)}</h3><p>${esc(g.receipt.notes.join(' · ')||'Sem ganhos ou custos')}${g.receipt.manual?' · Continuação manual':''}</p></section>`:''}
 ${g.question?btn('open','Ver decisão','decision'):''}${undo}${rumorPanel()}<h3>Linha do tempo</h3><div class="timeline">${events(g.log)}</div>`]
}
function dashboard(p,h){
 return `${[p.condition,...Object.entries(p.counters||{}).map(([k,v])=>k+' · '+v),...(p.effects||[]).map(e=>e.source)].filter(Boolean).map(x=>'<span class="chip">'+esc(x)+'</span>').join('')}
 <details id="profile" ${settings.profile==='open'?'open':''}><summary>Ficha e habilidades</summary>
 <small>${h.health-p.stats.Vida} dano · ${h.sanity-p.stats.Sanidade} horror · ${g.moveLimit} espaços grátis</small>
 <p>${esc(h.ability)}</p>${btn('sheet','Ver a ficha',p.hero)}</details>`
}
let draft,review,request=0
function prepare(a,data){
 if(!g.auto||data.skill==='Livre')return send(a,data)
 const command={a,...data}
 draft={command,from:[panel,arg]}
 send('preview',{command,request:++request})
}
function planPanel(){
 const {plan:l,revision}=draft
 const stale=g.revision!==revision
 const items=l.options.map(r=>{
  const lock=r.reason||(!r.chosen&&l.hands+r.hands>l.capacity?'Limite de mãos excedido':'')
  const asset=g.resources.find(x=>x.id===r.id),card=g.table.find(c=>c.id===r.id)
  const art=card?cardImage(card):asset&&C.assets[r.name]?img(C.assets[r.name].image):''
  return `<button data-cmd="selectBonus" data-v="${esc(r.id)}" class="benefit ${lock?'locked':r.chosen?'selected':'lit'}">
   ${art}<span><b>${esc(r.name)}</b><small>${lock||((r.optional?'Opcional':'Automático')+' · '+r.hands+' mão(s)')}</small></span><strong>${r.chosen?'✓ ':''}+${r.amount}</strong></button>`
 }).join('')
 return ['Preparar · '+l.context,`<div class="pool">${ui.badge(l.skill)}<div><h3>${l.skill} · ${l.base} de base</h3>
 <small>Ficha ${l.effective} &nbsp; • &nbsp; Modificador ${l.mod} &nbsp; • &nbsp; Bônus +${l.bonus}</small></div><strong>${l.count} dados</strong></div>
 <p>${l.spell?esc(l.spell)+' · '+l.spellHands+' mão(s) reservada(s) · ':''}Mãos utilizadas <b>${l.hands}/${l.capacity}</b> · Sucesso em ${l.faces?l.faces.join(', '):l.threshold+'+'}${l.adjust?' · +1 por dado':''}</p>
 ${l.focusSource?.options.length?`<label>${esc(l.focusSource.name)} · uma vez por rodada<select id="beforeFocus">${options([['','Guardar para outro teste'],...l.focusSource.options],draft.command.beforeFocus)}</select></label>`:''}
 ${l.replacements.map(r=>btn('replaceSkill',esc(r.name)+' · '+esc(r.skill)+' · '+esc(r.cost),r.id,draft.command.replaceSkill===r.id?'active':'')).join('')}
 <div class="benefits">${items}</div>
 <p>${esc(l.names.join(' · '))||'Sem bônus adicionais.'}</p>
 <div class="row">${btn('cancelPlan','Voltar')}${btn(stale?'replan':'throw',stale?'Atualizar prévia':'Lançar '+l.count+' dado(s)','','primary grow')}</div>`]
}
let back,mythPreview=null
function mountPreview(){
 if(!mythPreview||mythPreview.panel!==panel||!modal.open||!scene)return
 modal.querySelectorAll('.effectPreview').forEach(el=>el.remove())
 const anchor=modal.querySelector('[data-cmd="myth"],[data-cmd="token"]')
 if(!anchor)return
 const canvas=document.createElement('canvas')
 canvas.width=580;canvas.height=178;canvas.className='effectPreview'
 canvas.dataset.spot=mythPreview.spot
 canvas.setAttribute('aria-label',mythPreview.label)
 if(anchor.parentElement===modal)anchor.after(canvas);else anchor.parentElement.after(canvas)
 scene.preview(canvas,mythPreview.spot)
}
const fx=effects(C,{btn,esc,options,opts,img,cardImage:(...args)=>cardImage(...args)})
const ui=guide(C,{btn,esc,options,opts,img,cardButton,fx})
const pending=new Map(),pics=new Map()
const hands=hand({sound,hint:id=>g.resources?.find(r=>r.id===id)?.hint||'',source:c=>c.id.startsWith('base:')?C.assets[c.id.slice(5)]&&artURL(C.assets[c.id.slice(5)].image):picture(c)})
function warn(t){(modal.open?modal:document.body).append($('notice'));$('notice').textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',4600)}
function send(a,data={}){if(!channel?.send({a,...data,assist:true}))warn('Sem conexão com a mesa')}
let picking=null
function clearChoice(){
 if(!picking)return
 picking=null
 scene?.setChoice(null)
 $('world')?.classList.remove('choosing')
 $('world')?.classList.remove('hunting')
 $('mapPrompt')?.remove()
}
function chooseMap(title,options,submit,source='',hint='Selecione um espaço iluminado',monsters=false){
 const choices=spatialOptions(options,activeMap(),monsters?g.table.filter(c=>c.monster):g.tokens)
 if(!scene||!choices)return false
 const previous=[panel,arg],seat=me,revision=g.revision
 close()
 setMenu('')
 const bar=$('mapPrompt')||document.createElement('div')
 bar.id='mapPrompt'
 bar.setAttribute('aria-live','polite')
 $('world').append(bar)
 $('world').classList.add('choosing')
 $('world').classList.toggle('hunting',monsters)
 const accept=value=>{
  if(picking!==task||me!==seat||revision!==g.revision)return
  if(!source)clearChoice()
  submit(value)
 }
 const show=(label,items,more=false)=>{
  bar.innerHTML='<div><strong>'+esc(title)+'</strong><small>'+esc(label)+'</small></div>'
  const append=(name,fn)=>{
   const button=document.createElement('button')
   button.type='button';button.textContent=name;button.onclick=fn
   bar.append(button)
  }
  for(const [key,name] of items)append(name,()=>accept(key))
  if(more)append('Voltar',()=>show(hint,choices.other))
  else if(!source)append('Cancelar',()=>{clearChoice();if(previous[0])open(...previous)})
 }
 const labels=monsters?Object.fromEntries([...choices.groups].map(([spot,items])=>[spot,items.length>1?items.length+' monstros':g.table.find(c=>c.id===items[0][0])?.name.split(' - ')[0]||spot])):null
 const task={source,labels,revision,seat,dragOrigin:g.question?.destinations?own().spot:null,spots:[...choices.groups.keys()],choose(spot){
  const items=choices.groups.get(spot)
  if(!items)return warn('Escolha um dos espaços iluminados.')
  if(!monsters&&items.length===1&&!String(items[0][0]).includes('|'))accept(items[0][0])
  else show(spot,items,true)
 }}
 picking=task
 show(hint,choices.other)
 scene.setChoice(task)
 return true
}
function choosePlaces(title,spots,submit,hint){
 const names=[...new Set(spots)]
 if(!names.length)return warn('Nenhum espaço disponível para este efeito.')
 if(!chooseMap(title,names.map(s=>[s,s]),submit,'',hint))warn('Mapa indisponível.')
}
function chooseScars(title,list,count,submit){
 const spots=activeMap().spots
 if(!list.length)return submit([])
 choosePlaces(title,list,first=>{
  const others=list.filter(s=>spots[s][2]!==spots[first][2])
  if(count===1||!others.length)return submit([first])
  choosePlaces(title,others,second=>submit([first,second]),'Segunda cicatriz · escolha outra vizinhança')
 },count===1?'Escolha onde colocar a cicatriz':'Primeira cicatriz · escolha um espaço')
}
function syncChoice(){
 const q=g.question,s=g.story
 const idle=g.status==='game'&&!q&&!s&&!g.test&&!g.bonusAction&&g.turn===me
 const start=idle&&g.phase===1&&(g.activationIds?.length||g.firstAttack)
 const street=idle&&g.codexTrigger?.streets?.length
 const source=q?.nonce&&q.type==='pick'?q.nonce:!q&&s?.i===me&&s.op&&!g.test?'story:'+s.id+':'+s.op:street?'codexStreet':start?'hunt':null
 if(picking&&picking.seat===me&&picking.revision===g.revision&&(picking.source||null)===source)return
 clearChoice()
 if(!source)return
 if(street)return chooseMap('Códice · Carta 3',g.codexTrigger.streets.map(x=>[x,x]),spot=>send('chapter',{step:'early',spot,expected:g.revision}),source,'Escolha a rua onde o cultista aparece')
 if(start||q?.monsterStep){
  const attack=q?.monsterStep==='attack'||start&&g.firstAttack
  const targets=!start?q.options:attack?[[attack.id,'Atacar '+g.players[attack.i].name]]:g.activationIds.map(id=>[id])
  const options=targets.map(([id,target])=>{
   const c=g.table.find(x=>x.id===id),m=c?.monster
   const action=attack?target:m?.speed&&!m.stalker?'Mover / ativar':'Ativar efeito'
   return [id,action+' · '+(c?.name?.split(' - ')[0]||'Monstro')]
  })
  return chooseMap(attack?'Ataques':'Ativação dos monstros',options,id=>start?send('monsters',{first:id,expected:g.revision}):send('answer',{nonce:q.nonce,value:id}),source,
   'Selecione o monstro destacado · '+options.length+' pendente(s)',true)
 }
 if(q)chooseMap(q.title,q.options,value=>send('answer',{nonce:q.nonce,value}),source,
  q.title==='A Trabalho'?'Escolha onde Stella começa a partida':q.destinations?'Clique no destino ou arraste sua miniatura':undefined)
 else chooseMap(s.title||'Encontro',s.options,value=>(value==='test'?prepare:send)('storyChoice',{value,expected:g.revision}),source)
}
function connect(data){
 channel?.close()
 clearTimeout(retry)
 // Quem confere se a partida serve para a base atual é o servidor. A versão guardada aqui pode ser de antes de uma troca aceita.
 const {contentVersion,contractVersion,...entry}=data
 channel=connectTable(entry,m=>{
  if(m.receipt)return
  if(m.review){review={...m.review,command:m.command,preview:m.preview,from:[panel,arg]};open('review');return}
  if(m.plan){
   if(m.request===request&&draft){Object.assign(draft,{requestPending:false,plan:m.plan,revision:m.revision});if(panel==='plan')refresh();else open('plan')}
   return
  }
  if(m.error){if(draft)draft.requestPending=false;warn(m.error);if(!session)channel.close();return}
  if(m.welcome){clearChoice();session=m.welcome;me=session.seat;mySeats=[me];g={};remember(session);close();return}
  if(m.switched!=null){me=m.switched;expandedAction='';if(['card','plan','story','swapFocus','yieldTurn'].includes(panel))close();return}
  if(m.picture){const k=m.picture+m.side,mime=m.mime||(m.png?'image/png':'image/webp'),url=m.data?'data:'+mime+';base64,'+m.data:'';if(url)pics.set(k,url);else if(!missing.has(k)){missing.add(k);warn('Imagem indisponível. A carta continua na mesa.')}pending.get(k)?.(url);pending.delete(k);return}
  if(m.reset){g={};close();back=null;draft=null;request++;pics.clear();retryNow()}
  const prev={...g}
  if(m.patch.elapsed!=null||m.patch.paused!==undefined)clockBase=performance.now()
  const seen=g.table?.map(c=>c.id),oldTest=g.test,previous=g.status
  const oldQuestion=g.question,oldBurst=g.burst,oldTokens=g.tokens,oldTop=g.eventTop,prevCards=g.table
  for(const key of m.removed||[])delete g[key]
  Object.assign(g,m.patch)
  if(Array.isArray(g.mySeats))mySeats=g.mySeats
  if(g.seat!=null)me=g.seat
  if(g.table){g.resources??=[];g.actionLimit??=own().limit??2;g.focusLimit??=hero().focusLimit}
  const hadModal=modal.open,held=seen&&hands.grab()
  if(!hadModal)changes(prev,g,me,phases,modal)
  render();showTime();syncChoice()
  if(held&&prev.table&&g.table){hands.after(held,prev,g,me,{quiet:m.scene,used:m.used});hands.numbers(prev,g,me)}
  if(oldQuestion&&!g.question&&panel==='decision'){if(back?.[0])open(...back);else close();back=null}
  if(!picking&&g.question?.nonce&&g.question.nonce!==oldQuestion?.nonce){
   if(panel!=='decision')back=[panel,arg]
   open('decision')
  }
  if(seen){
   const burst=g.burst?.revision!==oldBurst?.revision
   const tokens=g.tokens.filter(t=>!oldTokens.some(x=>x.id===t.id))
   const shown=g.table.find(c=>!prevCards.some(p=>p.id===c.id&&c.side===p.side&&c.zone===p.zone))
   const top=g.eventTop?.id!==oldTop?.id
   const type=burst?'burst':tokens.find(t=>t.type==='Anomalia')?.type||tokens[0]?.type
   // Durante um efeito a própria cena já soou.
   if(!m.scene||m.patch.roll)sound(m.scene?'dice':type||(m.patch.roll?'dice':shown||top?'card':''))
   if(shown||top){
    const card=shown||g.eventTop
    if(card&&settings.motion!=='reduced'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&settings.motion!=='off')
     for(const el of document.querySelectorAll('[data-card="'+card.id+'"]'))if(!el.closest('.strip'))el.animate([{transform:'perspective(700px) translateY(-16px) rotateY(88deg)'},{transform:'none'}],{duration:410/speed(),easing:'ease-out'})
   }
   if(type&&modal.open&&!g.question){
    const t=tokens.find(x=>x.type===type),label=burst?'Explosão de portais · '+C.labels[g.burst.nb]:type+' · '+(C.labels[t.spot]||t.spot)
    warn(label)
    if(['myth','tokens'].includes(panel)&&scene){
     mythPreview={spot:burst?g.burst.nb:t.spot,label,panel}
     mountPreview()
    }
   }
  }
  const encounter=seen&&g.table?.find(c=>c.encounter&&c.owner===me&&!seen.includes(c.id))
  if(encounter&&!picking){skill='Observação';mod=0;open('card',encounter.id)}
  if(!picking&&g.story?.i===me&&g.story.op&&!g.question&&!g.test&&(!prev.story?.op||prev.story.op!==g.story.op||m.patch.story&&panel==='card'))open('story')
  if((prev.story?.i===me||prev.table&&g.receipt?.id&&g.receipt.id!==prev.receipt?.id)&&!g.story&&!g.question&&!g.test){
   if(['actions','story','card'].includes(panel))close()
   const done=g.receipt&&!g.receipt.headline&&!g.receipt.manual&&g.receipt.changes&&g.receipt!==prev.receipt
   const end=g.receipt?.headline?(g.receipt.manual?'Continuação manual':'Manchete concluída')+' · '+g.receipt.headline:
    g.log.slice(-4).findLast(x=>/Encontro concluído|Sem pista|Continuação manual/.test(x.text))?.text||'Encontro encerrado'
   if(g.receipt?.headline&&g.phase===3&&g.status==='game'&&!g.bonusAction)open('myth')
   if(done&&prev.story?.op!=='readEnd'&&g.status==='game'&&!g.bonusAction&&!picking)open('encounterDone')
   else warn([end,...(g.receipt?.notes||[]).filter(x=>x!=='1 pista')].join(' · '))
  }
  if(g.bonusAction?.seat===me&&!g.question&&!prev.bonusAction)open('actions')
  if(g.test?.i===me&&(!oldTest||oldTest.i!==me)&&!g.question)open('actions')
  if(oldTest?.i===me&&!g.test&&!g.question&&g.phase===1&&panel==='actions')close()
  if(oldTest&&oldTest.i===me&&!g.test&&!prev.story&&g.status==='game')warn(g.log.at(-1).text)
  if(hadModal&&modal.open)changes(prev,g,me,phases,modal)
  if(m.patch.log?.at(-1)?.text==='Salvou a partida'&&prev.table)warn('Partida salva')
  if(previous==='lobby'&&g.table)deal()
  if(m.patch.roll)rollAnimation(g.roll)
  if(previous==='game'&&g.status!=='game')open('codex')
 },()=>{
  for(const done of pending.values())done('');pending.clear()
  if(session){warn('Reconectando à mesa…');retry=setTimeout(()=>connect({a:'resume',...session}),1200)}
  else warn('Não foi possível acessar a sala. Confira o código e a conexão.')
 })
}
function picture(c){
 const k=c.id+c.side;if(pics.has(k))return Promise.resolve(pics.get(k))
 if(!pending.has(k)){
  let resolve;const promise=new Promise(r=>resolve=r);resolve.promise=promise;pending.set(k,resolve);send('image',{id:c.id});setTimeout(()=>{if(pending.get(k)===resolve){pending.delete(k);resolve('')}},8000)
 }return pending.get(k).promise
}
const missing=new Set(),hydrating=new WeakSet()
function cardOf(node){return g.eventTop?.id===node.dataset.card?g.eventTop:g.table?.find(t=>t.id===node.dataset.card)||g.question?.peek?.find(t=>t.id===node.dataset.card)||g.story?.revealedSpells?.find(t=>t.id===node.dataset.card)}
function hydrate(){
 for(const node of document.querySelectorAll('[data-card]')){
  if(hydrating.has(node)||!cardOf(node))continue
  hydrating.add(node)
  insist(async()=>{
   const c=cardOf(node),url=c?await picture(c):''
   if(url){node.src=url;hydrating.delete(node);if(c)node.alt=c.name}else node.alt='Imagem indisponível'
   return url
  },()=>node.isConnected||hydrating.delete(node)&&false)
 }
}
const cardImage=(c,cl='')=>`<img class="${cl}" data-card="${c.id}" alt="${esc(c.name)}">`
const resume=code=>connect({a:'resume',...vault()[code]})
const setup=createSetup({
 esc,btn,warn,
 onOpen:open,
 onRefresh:()=>{if(modal.open&&['assets','friends','onboarding','resume'].includes(panel))refresh();else if(!session&&!g.status&&!$('world'))home()},
 onArtUpdated:v=>{
  setArtVersion(v)
  document.documentElement.style.setProperty('--city-bg',`url('${artURL('city.webp')}')`)
  pics.clear();missing.clear();retryNow()
  if(g.table)render();else if(g.status==='lobby')lobby();else home()
  document.querySelectorAll('img').forEach(el=>{
   const src=el.getAttribute('src')
   if(src&&src.startsWith('/art/')){
    const base=src.split('?')[0]
    el.classList.remove('missing')
    el.src=base+(v>1?'?v='+v:'')
   }
  })
 },
 onRejoin:(code,rejoinCode)=>connect({a:'claimRejoin',code,rejoinCode}),
 getGame:()=>g,
 isHostSeat:()=>host(),
})
function home(){app.innerHTML=`<main class="home"><section class="welcome"><div class="eyebrow">✦ &nbsp; ARKHAM &nbsp; · &nbsp; MASSACHUSETTS &nbsp; ✦</div><h1>Arkham<span>Horror</span></h1><div class="rule">◆</div><div class="eyebrow">Terceira edição &nbsp; / &nbsp; Experimental</div>${setup.renderHomeHub()}<nav>${btn('open','Criar partida','create','primary')}${btn('open','Entrar em partida','join')}${btn('open','Continuar partida','resume')}</nav><div class="links">${[['Cenários','scenario'],['Investigadores','heroes'],['Compêndio','library'],['Configurações','config'],['Créditos','credits']].map(([l,k])=>btn('open',l,k)).join('')}</div></section><footer>PROJETO PRIVADO &nbsp; ◆ &nbsp; NÃO OFICIAL</footer></main>`}
function avatars(){return g.players.map((p,i)=>{const mine=mySeats.includes(i),otherMine=mine&&i!==me;return `<button data-cmd="${otherMine?'switchSeat':'player'}" data-v="${i}" class="avatar ${i===g.turn?'current':''} ${i===me?'viewing':''} ${mine?'owned':''}" title="${esc(p.name+(otherMine?' · clique para controlar este investigador':''))}" style="--player:${colors[i]}">${img(C.people[p.hero].portrait)}<span class="${g.online.includes(i)?'live':''}">${esc(p.name)}${g.leader===i?' ✦':''}</span></button>`}).join('')}
let includeExpansions=true,createScenario='approach_of_azathoth'
function scenarioSheets(sc){
 if(!sc?.faces?.length)return ''
 return `<div class="scenarioSheets" aria-label="Fichas do cenário ${esc(sc.name)}">${sc.faces.map(f=>`<figure class="scenarioSheet"><figcaption>${esc(f.label)}</figcaption><button type="button" class="flat" data-cmd="scenarioSheet" data-v="${esc(sc.id+'|'+f.side)}" title="Ampliar ${esc(f.label.toLowerCase())} de ${esc(sc.name)}"><img class="scenarioSheetImg" src="${artURL(f.image)}" alt="${esc(f.label)} da ficha de cenário · ${esc(sc.name)}"></button></figure>`).join('')}</div>`
}
let sheetZoom
function zoomScenarioSheet(scId,side){
 const sc=C.scenarios?.[scId]
 const face=sc?.faces?.find(f=>f.side===side)||sc?.faces?.[0]
 if(!face)return
 if(!sheetZoom){
  sheetZoom=document.createElement('dialog')
  sheetZoom.id='sheetZoom'
  sheetZoom.className='sheetZoom'
  sheetZoom.addEventListener('click',e=>{
   const b=e.target.closest('[data-sheet-close],[data-sheet-side]')
   if(b?.hasAttribute('data-sheet-close'))return sheetZoom.close()
   if(b?.dataset.sheetSide)return zoomScenarioSheet(sheetZoom.dataset.scenario,b.dataset.sheetSide)
   if(e.target===sheetZoom){const r=sheetZoom.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheetZoom.close()}
  })
  document.body.append(sheetZoom)
 }
 sheetZoom.dataset.scenario=scId
 sheetZoom.innerHTML=`<div class="dialoghead"><h2>${esc(sc.name)} · ${esc(face.label)}</h2><div class="row">${sc.faces.map(f=>`<button type="button" data-sheet-side="${esc(f.side)}" class="${f.side===face.side?'active':''}">${esc(f.label)}</button>`).join('')}<button type="button" data-sheet-close>Fechar ×</button></div></div><img src="${artURL(face.image)}" alt="${esc(face.label)} da ficha de cenário · ${esc(sc.name)}">`
 if(!sheetZoom.open)sheetZoom.showModal()
}
function heroGrid(lobby=false){return `<div class="heroes">${heroes.map(k=>{const h=C.people[k],taken=lobby&&g.players.some((p,i)=>C.people[p.hero].identity===h.identity&&i!==me);return btn(lobby&&!taken?'choose':'sheet',`${img(h.portrait)}<b>${esc(h.name)}</b><small>${taken?'Ocupado':h.occupation}</small>`,k,`${taken?'taken':''} ${lobby&&own().hero===k?'active':''}`)}).join('')}</div>`}
function lobby(){
 const h=hero(),p=own(),sc=scen()
 const multiBar=`<div class="multiSeatBar"><div class="row"><strong>Seus investigadores (${mySeats.length}/5 · sala ${g.players.length}/6)</strong>${mySeats.length<5&&g.players.length<6?btn('addSeat','+ Adicionar investigador','','primary'):''}</div><div class="row">${mySeats.map((s,idx)=>`<span class="seatPill ${s===me?'active':''}">${btn('switchSeat',`${idx+1}. ${esc(C.people[g.players[s].hero].name)}`,s,s===me?'active':'')}${mySeats.length>1&&s!==0?btn('removeSeat','×',s,'removeSeatBtn'):''}</span>`).join('')}</div><small>Você pode controlar até 5 investigadores nesta mesma aba (ex.: jogar solo com 2+ ou em grupo com duplas).</small></div>`
 const scenPicker=host()?`<label>Cenário <select id="lobbyScenario">${options(scenList().map(x=>[x.id,x.name]),sc.id)}</select></label>`:''
 app.innerHTML=`<main class="lobby"><header>${title}${btn('open','🌐 Amigos','friends')} ${btn('invite','Sala '+g.code+' · Copiar convite')} ${btn('leave','Sair')}</header><section><div class="eyebrow">Base e expansões &nbsp; ◆ &nbsp; 1 a 6 jogadores</div><h2>${esc(sc.name)}</h2>${scenPicker}<p class="lobbyScenMeta">${esc((sc.districts||[]).join(' · '))} · Início: <b>${esc(sc.initial)}</b></p>${scenarioSheets(sc)}<div class="row">${avatars()}</div>${multiBar}<div class="party"><div><h3>Escolha o investigador · ${esc(p.name)}</h3>${heroGrid(true)}</div><aside><h2>${h.name}</h2>${btn('sheet',img(h.faces[0].image,'heroSheet'),p.hero,'flat')}<p>${h.fixed.map(n=>btn('asset',esc(n),n)).join(' ')} &nbsp; $${h.money}</p><h3>Preparação · escolha uma opção</h3>${h.choices.map((names,i)=>`<div class="row">${btn('choice',esc(names.join(' + ')||'Sem o bem opcional'),i,p.choice===i?'active grow':'grow')}${names.map(n=>btn('asset','Ler',n)).join('')}</div>`).join('')}<small>${p.hero==='calvin-wright'?'A Voz inclui um pacto obscuro.':p.hero==='patrice-hathaway'?'O Observador entra no baralho de monstros.':p.hero==='minh-thi-phan-re'?'Inclui um aliado aleatório.':p.hero==='padre-mateo'?'+1 espólio':''}</small><div class="row">${host()&&C.expansions?'<label><input type="checkbox" id="expanded" '+(includeExpansions?'checked':'')+'> Incluir baralhos das expansões</label>':''}${host()?btn('start','Iniciar partida','','primary grow'):'Aguardando o anfitrião…'}</div></aside></div>${btn('open','Consultar regras','library')} ${btn('open','Conversa','chat')}</section></main>`
}
// Vida e sanidade viram barra. Os botões − e + só aparecem com "Ajustar números" ligado, ou no modo manual.
const counters=(values,scope,max={})=>`<div class="stats">${Object.entries(values).map(([k,v])=>`<div class="stat${max[k]?' bar':''}${v?'':' zero'}" data-stat="${k}" title="${k}"><small>${ui.badge(k)}<span>${k}</span></small>${max[k]?`<i style="--part:${Math.max(0,Math.min(1,v/max[k]))}"></i>`:''}<div>${btn('stat','−',`${scope}|${k}|-1`)}<b>${v}</b>${btn('stat','+',`${scope}|${k}|1`)}</div></div>`).join('')}</div>`
const adjusting=()=>settings.adjust?settings.adjust==='yes':!g.auto
const menuButton=(id,label)=>`<button data-cmd="menu" data-v="${id}" aria-haspopup="true" aria-expanded="${menu===id}">${label} <i class="caret"></i></button>`
const drawer=(id,body)=>`<div class="drawer" id="menu-${id}" ${menu===id?'':'hidden'}>${body}</div>`
const lookup=now=>!g.table?'':`<div class="row lookup">${btn('open','Cartas da partida','findCard',now==='findCard'?'active':'')}${btn('open','Compêndio e regras','library',now==='library'?'active':'')}</div>`
function setMenu(id){
 menu=id
 for(const el of document.querySelectorAll('.drawer'))el.hidden=el.id!=='menu-'+id
 for(const el of document.querySelectorAll('[data-cmd="menu"]'))el.setAttribute('aria-expanded',el.dataset.v===id)
}
const viewMenu=()=>btn('view','Superior','top')+btn('view','Isométrica','iso')+btn('inspect','Ver a miniatura')+btn('names',settings['map-names']==='no'?'Mostrar os nomes dos espaços':'Esconder os nomes dos espaços')+btn('fold',settings['fold-side']==='yes'?'Mostrar a lateral':'Esconder a lateral','side')+btn('fold',settings['fold-tray']==='yes'?'Mostrar as cartas':'Esconder as cartas','tray')
function events(list){return list.slice().reverse().map(({i,text})=>`<p><b style="color:${colors[i]}">${esc(g.players[i].name)}</b> ${esc(text)}</p>`).join('')||'<p>Aguardando a primeira mensagem.</p>'}
const chatForm='<form class="row" id="chatForm"><input maxlength="450" placeholder="Mensagem" id="message" autocomplete="off"><button>Enviar</button></form>'
function render(){
 if(g.status==='lobby')lobby()
 else{
  if(!$('world')||sceneScenario!==scen().id){
   scene?.dispose();scene=null;sceneScenario=scen().id
   app.innerHTML=`<main class="game"><header id="top"></header><section id="world"><div class="camera">${menuButton('view','Vista')}${btn('locate','◎ Meu local')}${drawer('view','')}</div><div id="unstable"></div><div id="actionBar"></div><div class="hint"></div><div id="last"></div></section><div id="dock"><aside id="side"></aside><section id="journal"><div class="row">${btn('feed','Histórico','log')}${btn('feed','Chat','chat')}${btn('open','Diário','notes')}</div><div id="feed"></div>${chatForm}</section><div id="turnBox"></div></div><section id="tray"></section></main>`
   try{
    const params=new URLSearchParams(location.search)
    const e2e=params.has('e2e'),shadows=e2e?params.get('shadows'):null
    const shadowOverride=shadows==='on'?true:shadows==='off'?false:undefined
    const map=activeMap()
    scene=board($('world'),C,(key,place)=>{if(place)spot=place;open(key&&key===g.eventTop?.id?'unstable':!key?'tokens':g.table.some(c=>c.id===key&&!c.spot)?'card':'piece',key)},move,picture,warn,{shadowOverride,map:{...map,spots:{...map.spots}}})
    $('world').classList.add('mapReady')
    if(e2e)window.__arkhamTest=Object.freeze({settled:scene.settled,project:spot=>scene.projectSpot(spot),piece:key=>scene.projectPiece(key),figure:scene.figureState,renderStats:scene.renderStats,setShadows:scene.setTestShadows,setAnimationScheduler:scene.setAnimationScheduler,setRenderProbe:scene.setRenderProbe})
   }catch(e){console.error(e);$('world').insertAdjacentHTML('afterbegin','<div class="center">3D indisponível. Abra Peças para mover pelo nome.</div>')}
  }
  const p=own(),h=hero();scene?.update(g,me)
  const hasActiveEnc=g.story?.i===me&&g.story.op||g.guided||g.table?.some(c=>c.encounter&&c.owner===me)
  const encounterHere=g.status==='game'&&(hasActiveEnc||g.phase===2&&(!g.auto||g.turn===me&&!own().encounter))
  const undoBtn=`<button data-cmd="undoTop" class="undoTop ${g.undo?'ready':''}" ${g.undo?'':'disabled'} title="${esc(g.undo?'Desfazer: '+g.undo.label:'Nenhuma ação disponível para desfazer')}">↺ Desfazer${g.undo?' ('+g.undo.count+')':''}</button>`
  const pauseBtn=g.status==='game'?`<button class="clockPause ${g.paused?'paused':''}" data-cmd="pause" aria-label="${g.paused?'Retomar cronômetro':'Pausar cronômetro'}" title="${g.paused?'Retomar cronômetro (P)':'Pausar cronômetro (P)'}">${g.paused?'▶':'⏸'}</button>`:''
  $('top').innerHTML=`${btn('open','✦ &nbsp; '+esc(scen().name),'scenario','brand')}<button class="round ${g.paused&&g.status==='game'?'paused':''}" data-cmd="open" data-v="timeline" title="Partida, cronômetro e histórico"><small>RODADA ${g.round}${g.paused&&g.status==='game'?' · PAUSADO':''}</small> ${g.status==='game'?phases[g.phase]:g.status} <span data-clock></span></button>${pauseBtn}<div class="players">${avatars()}</div><div class="scenario">${counters(g.track,'board')}${btn('open',g.rumor?'Rumor ✦':'Códice','codex',g.rumor?'ready':'')}${btn('open','Mito · '+g.remaining,'myth',g.status==='game'&&g.phase===3?'ready':'')}</div>${undoBtn}${btn('open','Buscar','findCard')}${menuButton('tools','Ferramentas')}<button data-cmd="open" data-v="admin" aria-label="Sala" title="Sala, convite, configurações e atalhos">☰</button>${drawer('tools',`<small>FERRAMENTAS DA MESA</small><p>Para corrigir ou fazer à mão o que a automação não cobre.</p>${btn('open','Rolar dados','dice')}${btn('open','Baralhos','decks')}${btn('open','Peças','tokens')}${btn('open','Monstros','monsters')}${btn('open','Dano e horror','injury')}${btn('open','Estatísticas','stats')}${btn('adjust',adjusting()?'Parar de ajustar':'Ajustar números','',adjusting()?'ready':'')}${encounterHere?'':btn('encounter','Encontro','','wide')}`)}`
  $('menu-view').innerHTML=viewMenu()
  const canOrder=g.status==='game'&&g.phase!==1&&!g.test&&!g.question&&!g.story&&!g.bonusAction
  const eligibleOthers=g.players.flatMap((q,j)=>j!==me&&!q.defeated&&!g.done.includes(j)?[[j,q.name]]:[])
  const req=g.turnRequest
  const turnRequestBox=req?.to===me?`<div class="turnReqBox"><small>⏳ ${esc(g.players[req.from].name)} pediu a vez</small><div class="row">${btn('answerTurnRequest','Ceder a vez','yes','primary grow')}${btn('answerTurnRequest','Recusar','no','grow')}</div></div>`:''
  const turnOrderRow=canOrder?(g.turn===me&&eligibleOthers.length?`<div class="row turnOrderRow">${btn('yieldTurn','Passar a vez',eligibleOthers.length===1?eligibleOthers[0][0]:'pick','grow')}</div>`:g.turn!==me&&!p.defeated&&!g.done.includes(me)?`<div class="row turnOrderRow">${mySeats.includes(g.turn)?btn('yieldTurn','Assumir a vez agora',me,'primary grow'):req?.from===me?btn('answerTurnRequest','Cancelar pedido de vez','no','grow'):btn('requestTurn','Pedir a vez','','grow')}</div>`:''):''
  const free=Math.max(0,g.actionLimit-p.used.length)
  $('side').innerHTML=`<div class="row">${btn('sheet',img(h.portrait,'portrait'),p.hero,'flat')}<div><h3>${h.name}</h3><small>${esc(p.retired?'Aposentado':p.defeated?'Derrotado':p.spot)}</small></div></div>${counters(p.stats,me,{Vida:h.health,Sanidade:h.sanity})}${ui.skillTray(g,me)}${dashboard(p,h)}`
  $('turnBox').innerHTML=`<small>${g.auto?'':'Modo manual · '}Vez de ${esc(g.players[g.turn].name)}${g.status==='game'&&g.phase===0?` · ${free} de ${g.actionLimit} ${g.actionLimit===1?'ação livre':'ações livres'}`:''}</small>${turnRequestBox}${encounterHere?btn('encounter',hasActiveEnc?'Retomar encontro':'Encontro','','primary wide'):''}${g.status==='game'?btn('next',g.phase===1?'Encerrar fase dos monstros':'Encerrar turno','',encounterHere?'wide':'primary wide'):btn('open',g.status,'admin','wide')}${turnOrderRow}`
  $('unstable').innerHTML=btn('open',`${g.eventTop?cardImage(g.eventTop):'<span class="emptyStack">✧</span>'}<span><small>ESPAÇO INSTÁVEL</small><strong>${esc(g.unstable.join(' · '))}</strong>${esc(g.unstableArea)} · ${g.eventTop?'Descarte ('+g.discard.eventos+')':'Início'}</span>`,'unstable')
  if(g.codexTrigger){
   const step=g.codexTrigger.step
   const label=g.codexTrigger.choice
   $('turnBox').insertAdjacentHTML('afterbegin',label?btn('open',esc(label),'codex','primary wide'):btn('chapter',step==='early'?'#3 · Posicionar cultista':'Resolver Códice',step,'primary wide'))
  }
  if(g.activationIds&&me===g.turn&&!g.question&&(!scene||!g.activationIds.length&&!g.firstAttack))$('turnBox').insertAdjacentHTML('afterbegin',btn('monsters','Resolver fase','','primary wide'))
  $('actionBar').innerHTML=ui.floatingActions(g,me,expandedAction)
  const active=fx.alerts(g)
  const lastParts=[]
  if(g.roll)lastParts.push(btn('open',`${esc(g.roll.skill)} · ${g.roll.dice.join(' ')} &nbsp; ◆ ${g.roll.hits}`,'dice'))
  if(g.question)lastParts.push(btn('open',g.question.nonce?'Decisão pendente':'Aguardando '+esc(g.players[g.question.seat].name),'decision','ready'))
  if(req?.to===me)lastParts.push(btn('answerTurnRequest','⏳ '+esc(g.players[req.from].name)+' pediu a vez · Ceder','yes','ready'))
  const attentionSeat=mySeats.find(s=>s!==me&&(g.question?.seat===s||g.bonusAction?.seat===s||g.turn===s&&g.status==='game'))
  if(attentionSeat!=null)lastParts.push(btn('switchSeat','⇄ Alternar para '+esc(C.people[g.players[attentionSeat].hero].name),attentionSeat,'primary'))
  $('last').innerHTML=lastParts.join('')
  $('tray').innerHTML=`<div class="row tabs">${['Minha mão','Mesa','Vitrine'].map(t=>btn('tab',t,t,tab===t?'active':'')).join('')}${ui.tray(g,me)}${btn('open',active.length?'Usar agora · '+active.length:'Habilidades e bens','resources',active.length?'ready':'')}</div><div class="cardsAndTurn"><div class="strip">${tab==='Minha mão'?p.assets.map(n=>btn('asset',img(C.assets[n].image)+`<small>${esc(n)}</small>`,n)).join(''):''}${g.table.filter(c=>c.zone===(tab==='Minha mão'?'Mão':tab)).reverse().map(c=>cardButton(c)).join('')|| (tab==='Mesa'?'<p>Nenhuma carta na mesa. Os baralhos ficam em Ferramentas.</p>':'')}</div></div>`
  for(const button of document.querySelectorAll('.strip button')){
   const id=button.dataset.cmd==='asset'?'base:'+button.dataset.v:button.dataset.v
   const r=g.resources.find(x=>x.id===id)
   if(!r)continue
   const standby=g.auto&&r.once&&!r.spent&&r.when==='dice'
   const flag=r.available?'Ativar':r.spent&&r.once?'Usado':standby?'1× / rodada':''
   if(flag){
    button.classList.add('handFlag')
    const badge=document.createElement('span')
    badge.className=r.available?'lit':r.spent?'spent':''
    badge.textContent=flag
    button.prepend(badge)
   }
   button.title=r.hint
  }
  for(const id of ['side','tray'])document.querySelector('.game').classList.toggle('hide-'+id,settings['fold-'+id]==='yes')
  document.querySelector('.game').classList.toggle('adjusting',adjusting())
  $('profile').ontoggle=()=>{if($('profile'))settings.profile=$('profile').open?'open':'closed'}
  for(const el of document.querySelectorAll('#journal [data-cmd="feed"]'))el.classList.toggle('active',el.dataset.v===roomTab)
  $('feed').innerHTML=events(g[roomTab]);$('chatForm').hidden=roomTab!=='chat'
 }
 if(modal.open&&panel==='decision'&&$('remaining')&&modal.dataset.nonce===g.question?.nonce)return hydrate()
 if(modal.open&&['walk','story','encounterDone','asset','timeline','stats','plan','decision','unstable','resources','scenario','piece','player','decks','tokens','actions','dice','myth','admin','codex','card','monsters','chat','findCard','yieldTurn','swapFocus'].includes(panel))refresh()
 hydrate()
}
function cardButton(c){return btn('card',cardImage(c)+`<small>${c.deck==='arquivo'?'Arquivo #':''}${esc(c.name)}</small>`,c.id)}
const listCards=cards=>`<div class="cardgrid">${cards.map(cardButton).join('')}</div>`
const locations=selected=>{const m=activeMap(),roads=new Set(m.tiles.filter(t=>t.model==='road.obj').map(t=>t.tag));return `<select id="place">${options(Object.keys(m.spots).filter(s=>!roads.has(s)).map(s=>[s,C.labels[s]||s]),selected)}</select>`}
function move(key,place,adjust=false){
 if(picking&&g.question?.destinations&&!picking.spots.includes(place))return send('answer',{nonce:g.question.nonce,value:place})
 if(picking)return picking.choose(place)
 const player=/^p\d+$/.test(key)
 if(player&&place===g.players[+key.slice(1)].spot&&!g.question?.destinations)return
 if(!adjust&&player&&g.auto&&key==='p'+me){
  if(g.question?.destinations)return send('answer',{nonce:g.question.nonce,value:place})
  return send('guided',{name:'Mover',spot:place,expected:g.revision})
 }
 send('move',{id:player?'player':key,player:player?+key.slice(1):me,spot:place,expected:g.revision})
}
const touching=()=>matchMedia('(pointer: coarse)').matches
const moveHint=()=>touching()?'Toque em um destino iluminado · verde grátis, dourado pago.':'Toque em um destino iluminado ou arraste sua miniatura · verde grátis, dourado pago.'
function piece(k){
 const isPlayer=k.startsWith('p'),i=+k.slice(1),obj=isPlayer?g.players[i]:g.tokens.find(t=>t.id===k)||g.table.find(t=>t.id===k)
 if(!obj)return ['Peça removida','']
 const name=obj.hero?C.people[obj.hero].name:obj.name||obj.type
 scene?.highlight(k)
 return [esc(name),`<div class="row">${isPlayer?(touching()?btn('carry','Escolher destino no mapa',k,'primary'):'<small>Para mover, arraste a miniatura no mapa.</small>'):locations(obj.spot)+btn('move','Mover',k,'primary')}${btn('rotate','Girar',k)}${btn('center','Centralizar',obj.spot)}${obj.type==='Oculto'?btn('reveal','Revelar',k):''}${obj.type?btn('remove','Remover',k):''}</div>${obj.hero?`${btn('sheet','Ler ficha',obj.hero)}${counters(obj.stats,i)}`:obj.deck?cardBody(obj):''}`]
}
function encounterPanel(){
 const s=g.story
 if(!s?.op)return ['Encontro',g.test?btn('open','Continuar o teste','actions'):g.question?btn('open','Ver decisão','decision'):'Encontro concluído.']
 const card=g.table.find(c=>c.id===s.id)
 if(s.op==='readEnd')return [esc(s.spot),encounterBody(s,card,changeList(s)+btn('storyChoice','Leitura finalizada','readEnd','primary wide'),'')]
 let form=s.options.map(([key,label])=>btn('storyChoice',esc(label),key,key==='skip'||s.op==='sell'&&key==='0'?'wide':'wide primary')).join('')
 if(s.op==='spellShop'){
  form=`<p>Disponível · $${s.cash}. ${s.single?'Escolha até um feitiço.':'Escolha os feitiços desejados.'} Os demais voltam ao baralho.</p>
  <div class="market">${s.items.map(c=>`<div class="spellItem"><label class="spellPick">${cardImage({id:c.cardId,name:c.name,side:'front'},'thumb')}<span><input type="${s.single?'radio':'checkbox'}" name="acquireSpell" value="${esc(c.id)}">${esc(c.name)} <b>$${c.price}</b><small>${esc(c.hint)}</small></span></label>${s.altCost?btn('storySpellAlt','Ficar '+esc(s.altCost)+' e pegar grátis',c.id):''}</div>`).join('')||'<p>Sem feitiços disponíveis.</p>'}</div>
  <div class="row">${btn('storySpellShop','Confirmar seleção','','primary')}${btn('storyChoice','Passar','skip')}</div>`
 }
 if(s.op==='shop'){
  const all=g.table.filter(c=>c.zone==='Vitrine')
  form=`<p>Disponível · $${s.cash}. ${s.single?'Escolha até um item.':'Escolha os itens antes da reposição.'} ${s.onBuy?'Uma compra concede a pista.':''}</p>
  ${s.strike?btn('strike','Greve · testar Influência −1'):''}
  ${s.reputation&&s.items.length?`<label>Bem Conceituado · −$${s.reputation} (mínimo $1)<select id="preferred">${options(s.items.map(c=>[c.id,c.name]))}</select></label>`:''}
  <div class="market">${s.items.map(c=>`<label><input type="${s.single?'radio':'checkbox'}" name="acquire" value="${c.id}">${esc(c.name)} <b>$${c.price}</b></label>`).join('')||'<p>Sem item do tipo pedido.</p>'}</div>
  ${s.discounts.length&&s.items.length?`<label>Desconto<select id="rebate">${options([['','Sem desconto'],...s.discounts])}</select></label><select id="rebateItem">${options(s.items.map(c=>[c.id,c.name]))}</select>`:''}
  <details><summary>Sem compra · descartar até dois</summary><div class="market">${all.map(c=>`<label><input type="checkbox" name="refreshStock" value="${c.id}">${esc(c.name)}</label>`).join('')}</div></details>
  <div class="row">${btn('storyShop','Confirmar seleção','','primary')}${btn('storyChoice','Passar','skip')}</div>`
 }
 if(!s.headline&&s.actions)return [esc(s.spot),encounterBody(s,card,(s.op==='shop'||s.op==='spellShop'?form:encounterButtons(s)),btn('storyManual','Continuar manualmente'))]
 return [(s.headline?'Manchete':'Encontro')+' · '+esc(s.spot),`<div class="reader storyReader">${card?cardImage(card,'read'):''}<div>
 <small>${esc(s.notes.join(' · '))}</small><h3>${esc(s.title)}</h3>
 ${s.op!=='spellShop'&&s.revealedSpells?.length?`<div class="row spellRow">${s.revealedSpells.map(sp=>`<figure>${cardImage({id:sp.id,name:sp.name,side:'front'},'read')}<figcaption>${esc(sp.name)}</figcaption></figure>`).join('')}</div>`:''}
 ${s.explanation?'<p>'+esc(s.explanation)+'</p>':''}
 ${s.outcomes?'<dl class="newsOutcomes">'+s.outcomes.map((label,i)=>'<dt>'+['0','1–2','3+'][i]+'</dt><dd>'+esc(label)+'</dd>').join('')+'</dl>':''}
 ${s.success?'<p>Sucesso · '+esc(s.success)+'</p>':''}${s.failure?'<p>Falha · '+esc(s.failure)+'</p>':''}
 ${form}<div class="divider"></div>${btn('storyManual','Continuar manualmente')}</div></div>`]
}
// Texto do trecho, com a proficiência do teste em destaque.
const printed=text=>esc(text).replace(/\[([^\]]+)\]/g,(all,name)=>hero().skills[name]!=null?'<b class="skillTag">'+name+'</b>':'<b>'+name+'</b>')
const stakes=s=>s.gain?`<ul class="stakes"><li class="gain"><b>Se passar</b>${esc(s.gain)}</li><li class="loss"><b>Se falhar</b>${esc(s.loss)}</li></ul>`:''
function encounterButtons(s){
 return s.actions.map(b=>`<button data-cmd="${b.value==null?'story':'storyChoice'}" data-v="${esc(b.value??s.id)}" class="wide ${b.main?'primary':''}" ${b.disabled?'disabled':''}>${esc(b.label)}${b.reason?'<small>'+esc(b.reason)+'</small>':''}</button>`).join('')
}
// Uma só janela do começo ao fim: lugar, texto, o que está em jogo e os botões. O resto fica em Opções.
function encounterBody(s,card,form,extra){
 return `<div class="encounterWindow storyReader"><div class="encounterStory">${card?`<button class="encounterCard flat" data-cmd="encounterCard" title="Ampliar a carta">${cardImage(card)}</button>`:''}
 <div><small>${esc(C.labels[card?.nb]||C.labels[card?.deck]||'Encontro')}${s.holder!=null&&s.holder!==me?' · carta com '+esc(g.players[s.holder]?.name):''}</small><p class="encounterText">${printed(s.text||'')}</p></div></div>
 ${s.notes?.length?`<p class="encounterNotes">${esc(s.notes.join(' · '))}</p>`:''}
 ${s.title&&s.id===g.story?.id&&!['test','pay'].includes(s.op)?'<h3>'+esc(s.title)+'</h3>':''}
 ${s.op!=='spellShop'&&s.revealedSpells?.length?`<div class="row spellRow">${s.revealedSpells.map(sp=>`<figure>${cardImage({id:sp.id,name:sp.name,side:'front'},'read')}<figcaption>${esc(sp.name)}</figcaption></figure>`).join('')}</div>`:''}
 ${s.warning?'<p class="cautionText">'+esc(s.warning)+'</p>':''}${stakes(s)}
 <div class="encounterActions">${form}</div>
 ${extra?'<details class="encounterOptions"><summary>Opções</summary>'+extra+'</details>':''}</div>`
}
function encounterWindow(){
 const s=g.guided,c=g.table.find(c=>c.id===s.id),use=(op,label)=>btn('use',label,op)
 const card=c?`<div class="row">${use('flip','Virar')}${c.owner==null?use('hand','Pegar de volta'):use('public','Revelar a todos')}${use('top','Ao topo')}${use('bottom','Ao fundo')}</div>
 <div class="row"><select id="give" aria-label="Quem recebe a carta">${players()}</select>${use('give','Entregar')}</div>${s.event?`<div class="row">${use('gain','Recebi a pista')}${use('discard','Sem pista · reinserir')}</div>`:use('discard','Devolver sem resolver')}`:''
 return [esc(s.title),(c?anomalyBand(c):'')+encounterBody(s,c,encounterButtons(s),`<p>Só para corrigir algo à mão. O botão principal já aplica o encontro.</p>${card}${encounterControls()}`)]
}
function changeList(r){
 return r.changes.length?`<ul class="encounterChanges">${r.changes.map(x=>`<li class="${x.good?'gain':'loss'}">${esc(x.text)}</li>`).join('')}</ul>`:'<p>Nada mudou na sua ficha.</p>'
}
function encounterDone(){
 const r=g.receipt
 if(!r?.changes)return ['Encontro','<p>Encontro concluído.</p>']
 return ['Encontro concluído',`<div class="encounterWindow"><small>${esc(r.spot)}</small>
 ${changeList(r)}
 ${r.notes.length?`<p class="encounterNotes">${esc(r.notes.join(' · '))}</p>`:''}
 <div class="encounterActions">${btn('close','Continuar','','primary wide')}</div></div>`]
}
function anomalyBand(c){
 if(c.encounterDoom==null)return ''
 const n=c.encounterDoom
 return '<p class="anomalyBand">'+esc(scen().anomalyDeck||'Anomalia')+' · '+n+(n===1?' perdição':' perdições')+
  ' no local<br><strong>'+(c.band?'Leia a faixa '+esc(c.band):'Fora das faixas impressas. Resolva com a mesa.')+'</strong></p>'
}
function encounterControls(){
 const choices=Object.entries(hero().skills).map(([key,n])=>[key,key+' · '+g.skills[key]])
 const last=g.roll?.i===me?g.roll:null
 return `<section class="readingTest"><h3>Teste avulso</h3>
 ${fx.before(g)}<select id="skill">${options(choices,skill==='Livre'?'Observação':skill)}</select>
 <div class="row"><input type="number" id="mod" min="-30" max="30" value="${mod}" aria-label="Modificador" title="Modificador">
 ${btn('readingRoll','Rolar teste avulso')}</div>
 ${last?`<small>Último teste · ${esc(last.skill)} · ${last.hits} sucesso(s)</small>
 <div class="row dice">${dice(last,g.rolling)}</div><small>Desconte os custos das rerrolagens na ficha.</small>`:''}
 ${fx.inline(g,me)}${btn('open','Dano e horror','injury')}</section>`
}
function lastChapter(){
 if(g.status==='game'||!g.ending)return
 const match=/carta\s+(\d+)/i.exec(g.ending)
 const number=match?match[1]:g.ending==='Caos Cego'||g.ending==='Perdido no Tempo'?'9':g.ending.startsWith('Proteção sobre Arkham')?'5':null
 return g.table.find(c=>c.zone==='Códice'&&c.name===number&&c.side==='back')
}
function finale(c){
 const loss=g.status==='Derrota'
 const passage='Leia o verso da carta '+esc(c.name)+'.'
 const detail=esc(g.ending||g.status)
 return `<div class="reader finale ${loss?'lost':''}">${cardImage(c,'read')}<div>
 <small>${esc(scen().name).toUpperCase()} · ${esc(g.status).toUpperCase()}</small>
 <h3>${esc(g.ending.split(' · ')[0])}</h3>
 <p>${detail} ${passage}</p>
 <div class="finalStats"><span>Rodada <b>${g.round}</b></span><span>Tempo <b data-clock></b></span><span>Perdição <b>${g.track.Perdição}</b></span></div>
 <div class="row">${btn('open','Estatísticas da partida','stats','primary')}${btn('zoom','Ampliar carta')}${btn('open','Ver histórico','timeline')}</div>
 ${btn('open','Voltar ao códice','codex')}</div></div>`
}
function cardBody(c){
 if(g.status!=='game'){
  if(c.id===lastChapter()?.id)return finale(c)
  return `<div class="reader">${cardImage(c,'read')}<div>${btn('zoom','Ampliar')}${btn('open','Ver histórico','timeline')}</div></div>`
 }
 const use=(op,label)=>btn('use',label,op),monster=c.deck==='monstros'
 return `<div class="reader">${cardImage(c,'read')}<div>${c.encounter?'<h3>'+esc(c.encounter)+'</h3>'+anomalyBand(c)+'<p>'+(c.walkFrom?'Andarilho · −1 dado por teste. Peão em '+esc(c.walkFrom):'Resolva o trecho do seu local antes de devolver a carta.')+'</p>'+(g.guidedEvent===c.id?btn('story',c.deck==='eventos'?'Resolver o evento':'Resolver o encontro',c.id,'primary wide'):g.story?.id===c.id?btn('open','Continuar o encontro','story','primary wide'):''):''}<small>${esc(C.labels[c.nb]||C.labels[c.deck]||c.zone)}</small>${fx.shop(g,c)}<div class="row">${use('flip','Virar')}${btn('zoom','Ampliar')}</div>${c.deck!=='cenario'?`<div class="row">${c.owner==null?use('hand','Minha mão'):use('public','Revelar')}${use('discard',c.encounter&&g.auto?(c.deck==='eventos'?'Sem pista · reinserir':'Concluir encontro'):'Descartar')}${use('top','Ao topo')}${use('bottom','Ao fundo')}</div>${c.deck==='eventos'?`<h3>Encontro de evento</h3>${use('gain','Recebi a pista')}${c.encounter&&g.auto?'':use('retry','Reinserir entre três')}`:''}${monster?`<h3>Dano ${c.damage}</h3>${use('less','−')}${use('more','+')}${c.spot?btn('piece','Posicionar',c.id):use('map','No mapa')}${c.monster.concealed?'<p>Encoberto</p>':`<p>Vida ${c.monster.hp} · Dano ${c.monster.damage} · Horror ${c.monster.horror}</p>`}${c.spot?`<strong>${ui.state(g,c)}</strong><div class="row">${btn('monsterState','Preparar','ready')}${btn('monsterState','Esgotar','exhausted')}${btn('monsterState','Engajar ao jogador abaixo','engaged')}</div>`:''}<p>Para derrotar manualmente, devolva ao topo e confira o espólio.</p>`:''}<div class="row"><select id="give">${players()}</select>${use('give','Entregar')}</div>${c.encounter&&c.owner===me&&!g.test?encounterControls():''}`:''}</div></div>`
}
const players=()=>options(g.players.map((p,i)=>[i,p.name]),me)
document.addEventListener('change',e=>{if(e.target.id==='expanded')includeExpansions=e.target.checked})
function decksPanel(){
 return ['Baralhos',`<select id="deck">${options(Object.entries(C.labels).filter(([k])=>Object.hasOwn(g.counts,k)).map(([k,l])=>[k,l+' · '+g.counts[k]]),deck)}</select><div class="row">${deck==='arquivo'?'<input id="find" type="number" min="1" max="165" placeholder="Número do arquivo">'+btn('fetch','Adicionar ao códice'):deck==='especiais'?`<select id="find">${opts(g.special)}</select>`+btn('fetch','Buscar'):btn('draw','Revelar','top','primary')+btn('draw','Comprar em segredo','hand')+btn('draw','Do fundo','bottom')+btn('shuffle','Embaralhar')+(deck==='itens'?btn('draw','À vitrine','shop'):'')}${g.discard[deck]?btn('recover',`Recuperar descarte (${g.discard[deck]})`):''}</div>${deck==='eventos'?eventsTools():''}<small>REVELADAS OU NA SUA MÃO</small>${listCards(g.table.filter(c=>(c.deck===deck||c.nb===deck)&&c.zone!=='Vitrine').reverse())}`]
}
const eventsTools=()=>`<div class="row">${btn('event','Espalhar perdição','doom')}${btn('event','Criar pista','clue')}${btn('event','Explosão','burst')}</div>`
function book(){
 const entries=[...Object.values(C.people).map(h=>[h.name,'Investigadores',h.faces.map(f=>f.text).join('\n'),'sheet',h.id]),...Object.values(C.assets).map(b=>[b.name,'Bens',b.text,'asset',b.name]),...C.myth.map(m=>[m.name,'Mito',m.text]),...Object.entries(C.locs).map(([k,l])=>[C.labels[k],'Locais',l.join(' · ')]),...(g.table||[]).map(c=>[c.name,'Em jogo',C.labels[c.deck],'card',c.id]),...(rules?.pages||[]).map(p=>[p.name,'Manuais',p.text,'pdf',p]),...(rules?.glossary||[]).map(t=>[t.term,'Glossário',t.definition])]
 const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 return entries.filter(e=>(filter==='Tudo'||filter===e[1])&&norm(e.slice(0,3).join(' ')).includes(norm(query))).map(([name,kind,text,cmd,v])=>`<details><summary>${esc(name)} <small>${kind}</small></summary>${cmd==='pdf'?`<a href="${artURL(v.pdf+'.pdf')}#page=${v.page}" target="_blank">${esc(v.book)} · p. ${v.page}</a>`:cmd?btn(cmd,'Inspecionar',v):''}<p class="prose">${esc(text)}</p></details>`).join('')||'Nenhum resultado.'
}
function rumorPanel(){
 const r=g.rumor
 return r?'<div class="rumor"><small>RUMOR ATIVO · substituído pelo próximo rumor</small><h3>'+esc(r.name)+(r.kind==='comet'?' · '+r.count+'/3':'')+'</h3>'+esc(r.effect)+'</div>':''
}
function chapterPanel(){
 return ui.codex(g,me,!!scene)+(g.scenario==='approach_of_azathoth'||!g.scenario?`<details><summary>Colocar cultistas manualmente</summary><div class="row">${scene?'':locations(own().spot)}${btn('chapter','Um cultista','one')}${btn('chapter','Dois cultistas','two')}</div></details>`:'')
}
function replaceControls(p){
 const available=heroes.filter(k=>![...g.players.map(x=>x.hero),...g.retired].some(id=>C.people[id].identity===C.people[k].identity))
 if(p.defeated&&g.phase!==3)return '<p>Escolha um substituto na fase do Mito, antes do início da próxima rodada.</p>'
 if(!available.length)return ''
 return `<div class="row"><select id="replace">${options(available.map(k=>[k,C.people[k].name]))}</select>
 ${p.defeated?'<select id="newChoice">'+options(C.people[available[0]].choices.map((n,i)=>[i,n.join(' + ')||'Sem o bem opcional']))+'</select>':''}
 ${btn(p.defeated?'successor':'replace','Substituir investigador',arg)}</div>`
}
function cardSearchResults(){
 if(!cardCatalog)return '<p>Carregando catálogo completo de cartas…</p>'
 const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const q=norm(cardQuery)
 const matches=cardCatalog.filter(c=>(cardDeck==='Tudo'||c.label===cardDeck)&&(!q||norm(c.name+' '+c.label).includes(q)))
 if(!matches.length)return '<p>Nenhuma carta encontrada.</p>'
 return matches.slice(0,80).map(c=>`<div class="findRow"><div><b>${esc(c.name)}</b><small>${esc(c.label)}</small></div><div class="row">${c.kind==='condition'?btn('retrieve','Aplicar condição',`${c.kind}|${c.key}|hand`,'primary'):c.kind==='asset'?btn('retrieve','Adicionar à ficha',`${c.kind}|${c.key}|hand`,'primary'):`${btn('retrieve','Pegar na mão',`${c.kind}|${c.key}|hand`,'primary')}${btn('retrieve','Colocar na mesa',`${c.kind}|${c.key}|table`)}`}</div></div>`).join('')+(matches.length>80?`<small>Mostrando 80 de ${matches.length} resultados. Digite mais letras para filtrar.</small>`:'')
}
function content(){
 switch(panel){
 case 'findCard':{
  if(!cardCatalog)loadData('cards').then(data=>{cardCatalog=data;if($('cardResults'))$('cardResults').innerHTML=cardSearchResults()})
  const cats=cardCatalog?['Tudo',...new Set(cardCatalog.map(c=>c.label))]:['Tudo']
  return ['Buscar carta',`${lookup('findCard')}<section class="rulePanel caution"><h3>⚠ Movimento fora das regras (ajuste manual)</h3><p>Pegar uma carta ou condição diretamente por aqui ignora as regras normais da partida. Use apenas para recuperar uma carta descartada por engano ou corrigir eventuais falhas (ex.: receber <b>Abençoado</b>). Toda busca fica registrada no histórico.</p></section>
  <div class="row"><input id="cardQuery" autofocus placeholder="Buscar por nome (ex.: Abençoado, Enciclopédia, Revólver...)" value="${esc(cardQuery)}"><select id="cardDeck">${opts(cats,cardDeck)}</select></div>
  <div id="cardResults">${cardSearchResults()}</div>`]
 }
 case 'yieldTurn':{
  const eligible=g.players.flatMap((q,j)=>j!==me&&!q.defeated&&!g.done.includes(j)?[[j,q.name+' · '+C.people[q.hero].name]]:[])
  return ['Passar a vez temporariamente',`<p>Escolha quem realizará o turno antes de você. Seu turno de ações <b>não será cancelado</b> — a vez voltará para você depois.</p>
  <div class="row">${eligible.map(([j,label])=>btn('yieldTurn',esc(label),j,'primary wide')).join('')||'<p>Nenhum outro investigador elegível nesta fase.</p>'}</div>`]
 }
 case 'swapFocus':{
  const p=own()
  return ['Trocar concentração · '+esc(swapTargetSkill),`<p>Você já atingiu o limite de concentração (${g.focusLimit}). Escolha qual concentração substituir por <b>${esc(swapTargetSkill)}</b>:</p>
  <div class="row">${[...new Set(p.focus)].map(old=>btn('confirmSwapFocus',`${esc(old)} → ${esc(swapTargetSkill)}`,old,'primary wide')).join('')}</div>`]
 }
 case 'review':{
  const r=review,bad=r.issues.length
  return [bad?'Jogada fora das regras':'Confirmar deslocamento',`<section class="rulePanel ${bad?'caution':''}">
  <h3>${esc(r.name)}${r.spot?' · '+esc(r.spot):''}</h3>
  ${r.path?.length?'<p>'+esc(r.path.join(' → '))+'</p>':''}
  ${bad?'<ul>'+r.issues.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul><p>A exceção ficará no histórico e valerá apenas para esta jogada.</p>':''}
  ${r.cost?'<p>Você gastará <b>$'+r.cost+'</b> neste movimento.</p>':''}
  </section><div class="row">${btn('rejectRule','Cancelar')}${btn('acceptRule',bad?'Executar mesmo assim':'Pagar $'+r.cost+' e mover','','primary')}</div>`]
 }
 case 'timeline':return timeline()
 case 'stats':return renderStats(g,C,scen,{esc,btn,img,tab:statsTab,liveMs:liveClockMs()})
 case 'walk':return ['Andarilho',`<p>Escolha onde resolver o encontro. Seu peão fica em ${esc(own().spot)}.</p>
 ${btn('meet','Aqui · '+esc(own().spot),'','primary wide')}
 <h3>Espaço adjacente · −1 dado por teste</h3>
 ${g.walk.map(s=>btn('meet',esc(s),s,'wide')).join('')}`]
 case 'story':return encounterPanel()
 case 'plan':return planPanel()
 case 'decision':return fx.decision(g,me)
 case 'resources':return fx.panel(g,me)
 case 'injury':return fx.injury()
 case 'shortcuts':return shortcuts()
 case 'unstable':return ['Espaço instável',`<div class="reader">${g.eventTop?cardImage(g.eventTop,'read'):'<p>Sem eventos descartados. O espaço instável volta ao local inicial.</p>'}<div><small>${esc(g.unstableArea)}</small><h3>${esc(g.unstable.join(' · '))}</h3><p>${g.discard.eventos} evento(s) no descarte</p>${btn('center','Centralizar',g.unstable[0],'primary')}${g.eventTop?btn('zoom','Ampliar'):''}</div></div>`]
 case 'create':case 'join':{
  const picked=C.scenarios?.[createScenario]||scenList()[0]
  if(picked)createScenario=picked.id
  return [panel==='create'?'Criar partida privada':'Entrar em partida',`<form id="connect"><label>Seu nome<input id="name" required maxlength="30" value="${esc(settings.player)}" autofocus></label>${panel==='join'?`<label>Código de convite<input id="code" required value="${esc(location.hash.slice(1))}"></label>`:`<label>Cenário<select id="scenario">${options(scenList().map(x=>[x.id,x.name]),createScenario)}</select></label><div id="createScenarioPreview">${scenarioSheets(picked)}</div>`}<button class="primary wide">${panel==='create'?'Criar sala':'Entrar'}</button></form>`]
 }
 case 'assets':return setup.renderAssetsPanel()
 case 'friends':return setup.renderFriendsPanel()
 case 'onboarding':return setup.renderOnboardingPanel()
 case 'resume':return ['Continuar partida',setup.renderResumeExtras(Object.entries(vault()).reverse().map(([code,x])=>btn('resume',`Sala ${code} · ${esc(x.name)}`,code,'wide')).join(''))]
 case 'config':return ['Configurações',`<div class="row">${btn('quality','Qualidade alta','high')}${btn('quality','Econômica','low')}${btn('full','Tela cheia')}</div><p>${touching()?'Um dedo desloca o mapa. Dois dedos ampliam e giram; subindo ou descendo juntos, inclinam. Toque curto seleciona. Para andar, use Mover ou segure o dedo na sua miniatura e toque no destino. Arrastar nunca move uma peça.':'Arraste a mesa para girar. Use o botão direito para deslocar e a roda para ampliar. Arraste uma peça para encaixar ou clique para escolher o destino.'}</p>${btn('open','Atalhos','shortcuts')} ${btn('sound',soundOn()?'Som ligado':'Som desligado')} <label>Miniaturas<select id="figures">${options([['on','Modelo 3D fiel'],['eco','Modelo 3D econômico'],['off','Peça de papel']],settings.figures||'on')}</select></label><label>Animações<select id="motion">${options([['on','Completas'],['reduced','Reduzidas'],['off','Desativadas']],settings.motion||'on')}</select></label><label>Efeitos no tabuleiro<select id="stage">${options([['on','Ligados'],['off','Desligados · mesa simples']],settings.stage==='off'?'off':'on')}</select></label><label>Efeitos das cartas<select id="cardFx">${options([['full','Completos'],['fast','Rápidos'],['off','Desligados']],settings.cardFx||'full')}</select></label><label>Cadência das miniaturas<select id="animationScheduler">${options([['timer','Temporizador padrão'],['raf30','Sincronizada com a tela · 30 FPS']],settings.animationScheduler==='raf30'?'raf30':'timer')}</select></label><label>Velocidade<select id="speed">${options([[.65,'0,65×'],[1,'Normal'],[1.5,'1,5×'],[2,'2×']],speed())}</select></label>`]
 case 'credits':return ['Créditos',`<p>Projeto experimental privado e não oficial. Arkham Horror, arte, textos e componentes pertencem aos respectivos titulares. Fantasy Flight Games e Galápagos. Design da terceira edição de Nikki Valens.</p><p>Mod brasileiro de Levyark · versão 1.1 v8. Acervo do Projeto Arkham. Motor web com Three.js e ws.</p>`]
 case 'heroes':return ['Investigadores',heroGrid()]
 case 'sheet':{const h=C.people[arg];return [h.name,h.faces.map(f=>img(f.image,'wide')).join('')+h.assets.filter(n=>C.assets[n]).map(n=>btn('asset',esc(n),n)).join(' ')]}
 case 'asset':{const b=C.assets[arg],r=g.resources?.find(r=>r.id==='base:'+arg);return [esc(b.name),`<div class="reader">${img(b.image,'read')}<div><p class="prose">${esc(b.text)}</p>${b.reverse?'<details><summary>Outra face</summary>'+img(b.reverse.image,'wide')+'</details>':''}${r?btn('open',r.available?'Usar recurso':'Ver recursos','resources')+'<div class="row">'+btn('counter','−','-1')+'Contador · '+(own().counters?.[arg]||0)+btn('counter','+','1')+'</div>':''}</div></div>`]}
 case 'scenario':case 'codex':{
  const sc=scen()
  if(g.table&&g.status!=='game'){
   const last=lastChapter()
   return [esc(g.status)+' · '+esc(sc.name),`<div class="objective"><h3>${esc(g.ending||g.status)}</h3>
   <div class="row">${last?btn('card','Ler desfecho · Arquivo #'+esc(last.name),last.id,'primary'):''}${btn('open','Estatísticas da partida','stats',last?'':'primary')}${btn('open','Ver histórico','timeline')}</div></div>
   ${listCards(g.table.filter(c=>c.zone==='Códice'&&c.id!==last?.id))}`]
  }
  const active=g.table?.filter(c=>['Códice','Cenário'].includes(c.zone))
  if(active)return [esc(sc.name),`${rumorPanel()}${listCards(active)}${chapterPanel()}<div class="row">${btn('archive','Buscar no arquivo')}${btn('open','Diário','notes')}</div><p>Espaço instável · ${g.unstable.join(' e ')||'confira o descarte'}</p><p>Consulte o texto das cartas antes de aplicar cada efeito.</p>${eventsTools()}`]
  return ['Cenários',scenList().map(x=>`<section class="scenarioCard"><h3>${esc(x.name)} <small>${esc(x.expansion||'Jogo Base')}</small></h3><small>${esc((x.districts||[]).join(' · '))}</small><p>Início: <b>${esc(x.initial)}</b> · Regra: ${x.rule==='outbreak'?'Surto (#1)':x.rule==='terror'?'Terror (#61 · '+esc(x.terrorDeck||'')+')':'Anomalia (#2 · '+esc(x.anomalyDeck||'')+')'}</p><p><b>Acerto de Contas:</b> ${esc(x.reckoningText||'')}</p></section>`).join('')+btn('open','Investigar as regras','library')]
 }
 case 'chat':return ['Conversa',chatForm+events(g.chat)]
 case 'notes':return ['Diário da mesa',`<textarea id="notes" rows="12" maxlength="3000" placeholder="Efeitos ativos, correções e decisões da mesa">${esc(g.notes)}</textarea>${btn('notes','Registrar','','primary')}`]
 case 'library':if(!rules)loadData('rules').then(data=>{rules=data;if($('results'))$('results').innerHTML=book()});return ['Compêndio',`${lookup('library')}<div class="row"><input id="query" autofocus placeholder="Pesquisar regras, cartas e locais" value="${esc(query)}"><select id="filter">${opts(['Tudo','Investigadores','Bens','Locais','Em jogo','Mito','Manuais','Glossário'],filter)}</select></div><div id="results">${book()}</div>`]
 case 'admin':return ['Sala '+g.code,`<div class="row">${btn('open','🌐 Jogar com Amigos','friends','primary')}${btn('invite','Copiar convite')}${btn('save','Salvar agora')}${btn('open','📦 Artes','assets')}${btn('open','Estatísticas','stats')}${g.status==='game'?btn('pause',g.paused?'▶ Retomar cronômetro':'⏸ Pausar cronômetro','',g.paused?'ready':''):''}${btn('open','Partida e histórico','timeline')}${btn('open','Configurações','config')}${btn('open','Atalhos','shortcuts')}${btn('leave','Sair para o menu')}</div><div class="row">${avatars()}</div><p>${g.auto?'Automação parcial. Mito, pistas, perdição e anomalias com regras básicas.':'Modo manual. Ajuste a mesa e resolva os efeitos do Mito pelas cartas.'} O anfitrião pode clicar em um jogador para corrigir o turno ou a ficha.</p>${host()?`<div class="row">${btn('mode',g.auto?'Usar modo manual':'Ativar automação parcial')}${btn('phase','Avançar fase')}${g.status==='game'?btn('finish','Vitória','Vitória')+btn('finish','Derrota','Derrota'):btn('finish','Retomar','game')}</div>`:''}`]
 case 'player':{const p=g.players[arg];return [esc(p.name),`${btn('sheet',C.people[p.hero].name,p.hero)} ${g.table?btn('piece','Mover','p'+arg):''}<p>${g.online.includes(+arg)?'Conectado':'Desconectado'} · ${arg==g.leader?'Líder':'Investigador'}</p>${g.table?counters(p.stats,arg):''}${host()?`<div class="row">${btn('leader','Definir líder',arg)}${g.table?btn('turn','Passar a vez',arg):''}</div>`:''}${g.table&&(host()||p.defeated&&me==arg)?replaceControls(p):''}`]}
 case 'piece':return piece(arg)
 case 'tokens':return ['Peças e marcadores',`<div class="row">${locations(spot||own().spot)}<select id="type">${opts(['Perdição','Pista','Anomalia','Terror','Vermelho','Verde','Azul','Branco'],tokenKind)}</select>${btn('token','Adicionar','','primary')}</div><div class="row">${g.players.map((p,i)=>btn('piece',`${C.people[p.hero].name} · ${esc(p.spot)}`,'p'+i)).join('')}</div><div class="row">${g.tokens.map(t=>btn('piece',`${t.type} · ${esc(C.labels[t.spot]||t.spot)}`,t.id)).join('')}</div>`]
 case 'monsters':return ui.monsters(g,me,!!scene)
 case 'encounterDone':return encounterDone()
 case 'card':{if(g.guided?.actions&&g.guided.id===arg)return encounterWindow()
  const c=g.table.find(t=>t.id===arg);return c?[(c.deck==='arquivo'?'Arquivo #':'')+esc(c.name),cardBody(c)]:['Carta movimentada',btn('open','Baralhos','decks')]}
 case 'decks':return decksPanel()
 case 'actions':return ui.actions(g,me)
 case 'dice':if(g.test)return ui.actions(g,me);return ['Teste de proficiência',`${fx.before(g)}<div class="row"><select id="skill">${options([...Object.entries(hero().skills).map(([n,v])=>[n,n+' · '+g.skills[n]]),['Livre','Dados livres']],skill)}</select><label>${skill==='Livre'?'Quantidade':'Modificador'}<input type="number" min="-30" max="30" id="mod" value="${mod}"></label>${btn('roll','Rolar','','primary')}</div>${g.roll?`<h3>${esc(g.players[g.roll.i].name)} · ${g.roll.skill}</h3><div class="row dice">${dice(g.roll,g.rolling&&g.roll.i===me)}</div><b>${g.roll.hits} sucesso(s)</b><p>Clique num dado seu para rerrolar. Confira os custos na ficha.</p>`:''}${fx.inline(g,me)}${g.rolling&&g.roll.i===me?btn('endRoll','Concluir teste'):''}`]
 case 'myth':{const allMyth=[...C.myth.map((x,i)=>[i,x]),...Object.entries(C.extraMyth||{}).map(([i,x])=>[+i,x])];const last=C.myth[g.lastMyth]||C.extraMyth?.[g.lastMyth];return ['Repositório do Mito',`${rumorPanel()}<p>${g.remaining} restantes · ${own().myth||0} retiradas neste turno</p>${btn('myth','Retirar ficha','','primary')}${g.resources.some(r=>r.op==='camera'&&r.available)?btn('open','Câmera Espiritual','resources'):''}${last?`<div class="row">${last.image?img(last.image,'mythToken'):''}<h3>${last.name}</h3></div><p>${esc(last.text)}</p><p>${esc(g.mythDetail)}</p>`:''}<p>${g.auto?'Resolva os empates indicados e confira o texto das manchetes e dos pactos.':'Resolva manualmente a ficha retirada.'}</p>${listCards(g.table.filter(c=>c.deck==='manchetes'&&c.zone==='Mesa'))}${eventsTools()}${host()?`<details><summary>Adicionar ficha ao repositório</summary><select id=extra>${options(allMyth.map(([i,x])=>[i,x.name]))}</select>${btn('addMyth','Adicionar')}</details>`:''}${btn('open','Monstros','monsters')}${btn('open','Códice','codex')}`]}
 }
}
function refresh(){
 const reserve=panel==='monsters'&&modal.open&&$('reserveName')?[$('reserveName').value,$('reserveSpot')?.value]:null
 const stock=panel==='story'&&['shop','spellShop'].includes(g.story?.op)&&modal.dataset.story===g.story.id
 const selected=stock?[...modal.querySelectorAll('.market input:checked')].map(x=>x.name+':'+x.value):[]
 const rebate=stock?[$('rebate')?.value,$('rebateItem')?.value]:[]
 if(modal.contains($('notice')))document.body.append($('notice'))
 const keep=modal.querySelector('details[open]')?.querySelector('summary')?.textContent,scroll=modal.scrollTop,focus=document.activeElement,old=modal.contains(focus)&&focus.id?{id:focus.id,value:focus.value}:null
 const [name,body]=content();modal.innerHTML=`<div class="dialoghead"><h2>${name}</h2>${trail.length?btn('returnPanel','← Voltar'):''}${btn('close','Fechar ×')}</div>${body}`;modal.scrollTop=scroll;if(keep)for(const el of modal.querySelectorAll('details'))if(el.querySelector('summary')?.textContent===keep)el.open=true
 modal.dataset.nonce=panel==='decision'?g.question?.nonce||'':''
 modal.dataset.story=panel==='story'?g.story?.id||'':panel==='card'&&g.guided?.id===arg?arg:''
 if(reserve){
  for(const [j,id] of ['reserveName','reserveSpot'].entries())if($(id)&&[...$(id).options].some(x=>x.value===reserve[j]))$(id).value=reserve[j]
 }
 if(stock){
  for(const x of modal.querySelectorAll('.market input'))x.checked=selected.includes(x.name+':'+x.value)
  for(const [j,id] of ['rebate','rebateItem'].entries())if($(id)&&[...$(id).options].some(x=>x.value===rebate[j]))$(id).value=rebate[j]
 }
 fx.allocation(g)
 if(old&&$(old.id)&&old.id!==modal.id){$(old.id).value=old.value;$(old.id).focus({preventScroll:true})}hydrate();mountPreview();if(panel==='assets')setup.bindDropzone()
}
const trail=[]
let navigating=false
function previousPanel(){
 const entry=trail.pop()
 if(!entry)return close()
 navigating=false
 open(entry.key,entry.value)
 if(entry.revision!==g.revision)return
 const fields=modal.querySelectorAll('input,select,textarea,details')
 entry.fields.forEach(({value,checked,open},index)=>{
  const el=fields[index]
  if(!el||el.type==='file')return
  if(el.tagName==='DETAILS')el.open=open
  else if(el.type==='checkbox'||el.type==='radio')el.checked=checked
  else el.value=value
 })
 modal.scrollTop=entry.scroll
}
function open(key,value=''){
 if(picking?.source&&['decision','story'].includes(key)){close();return}
 if(picking&&!picking.source)clearChoice()
 if(mythPreview&&mythPreview.panel!==key)mythPreview=null
 if(navigating&&modal.open&&panel&&(key!==panel||value!==arg)&&!['review','plan'].includes(panel)&&!['review','plan','decision'].includes(key)){
  trail.push({key:panel,value:arg,revision:g.revision,scroll:modal.scrollTop,
   fields:Array.from(modal.querySelectorAll('input,select,textarea,details'),({value,checked,open})=>({value,checked,open}))})
  if(trail.length>12)trail.shift()
 }else if(!navigating&&trail.at(-1)?.revision!==g.revision)trail.length=0
 scene?.pan();panel=key;arg=value;refresh();if(!modal.open)modal.showModal();modal.scrollTop=0;showTime();setup.onPanelOpen(key)
}
function close(){trail.length=0;mythPreview=null;document.body.append($('notice'));modal.close();panel='';modal.innerHTML=''}
modal.addEventListener('cancel',()=>{trail.length=0;mythPreview=null;document.body.append($('notice'));panel='';modal.innerHTML=''})
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
document.addEventListener('submit',e=>{
 e.preventDefault();if(e.target.id==='connect'){
  const name=$('name').value.trim(),code=$('code')?.value.trim().toUpperCase().split('#').at(-1);settings.player=name
  if(code&&vault()[code])resume(code);else connect({a:panel,name,code,scenario:$('scenario')?.value})
 }else if(e.target.id==='chatForm'){send('chat',{text:$('message').value});$('message').value=''}
})
document.addEventListener('input',e=>{if(setup.handleInput(e))return;if(panel==='decision')fx.allocation(g);if(e.target.id==='query'){query=e.target.value;$('results').innerHTML=book()}if(e.target.id==='cardQuery'){cardQuery=e.target.value;if($('cardResults'))$('cardResults').innerHTML=cardSearchResults()}if(e.target.id==='mod')mod=+e.target.value})
document.addEventListener('change',e=>{
 if(e.target.id?.startsWith('art')||e.target.id==='sessionImportInput'){setup.handleChange(e);return}
 const {id,value}=e.target
 if(id==='beforeFocus'&&panel==='plan'){
  draft.command.beforeFocus=value
  delete draft.command.replaceSkill
  draft.requestPending=true
  send('preview',{command:draft.command,request:++request})
 }
 if(id==='scenario'){
  createScenario=value
  if($('createScenarioPreview'))$('createScenarioPreview').innerHTML=scenarioSheets(C.scenarios?.[value])
  return
 }
 if(id==='lobbyScenario')return send('scenario',{scenario:value})
 if(['motion','speed','figures'].includes(id)){settings[id]=value;if(id==='figures')scene?.rebuild(g);scene?.idle()}
 if(id==='cardFx')settings.cardFx=value
 if(id==='stage'){settings.stage=value;return warn('A mudança no tabuleiro vale ao reabrir a sala.')}
 if(id==='animationScheduler'&&['timer','raf30'].includes(value)){
  settings.animationScheduler=value
  scene?.setAnimationScheduler(value)
 }
 if(e.target.matches('.melody input'))$('amount').value=Math.min(+$('amount').value,Math.max(0,g.roll.hits-modal.querySelectorAll('.melody input:checked').length))
 if(id==='replace'&&$('newChoice'))$('newChoice').innerHTML=options(C.people[value].choices.map((n,i)=>[i,n.join(' + ')||'Sem o bem opcional']))
 if(id==='deck'){deck=value;refresh()}if(id==='filter'){filter=value;$('results').innerHTML=book()}if(id==='cardDeck'){cardDeck=value;if($('cardResults'))$('cardResults').innerHTML=cardSearchResults()}if(id==='skill'){skill=value;mod=skill==='Livre'?1:0;if(panel==='card')$('mod').value=0;else refresh()}if(id==='place')spot=value;if(id==='type')tokenKind=value
})
document.addEventListener('keydown',e=>{
 if(modal.open||!g.table||e.target.matches('input,textarea,select,[contenteditable]')||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'&&menu){const from=menu;setMenu('');return document.querySelector('[data-cmd="menu"][data-v="'+from+'"]')?.focus()}
 const key=e.key.toLowerCase()
 if(['w','a','s','d'].includes(key)){e.preventDefault();return scene?.pan(key,true)}
 if(e.repeat)return
 if(key===' '&&!e.target.closest('.mapLabels,#mapPrompt')){e.preventDefault();return scene?.center(own().spot)}
 if(key==='1'||key==='2')return scene?.view(key==='1'?'top':'iso')
 if(key==='p'&&g.status==='game'){e.preventDefault();return send('pause')}
 if(keys[key]){e.preventDefault();open(keys[key])}
})
document.addEventListener('keyup',e=>scene?.pan(e.key.toLowerCase(),false))
window.addEventListener('blur',()=>scene?.pan())
document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea,select'))scene?.pan()})
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-setup]')){e.preventDefault();await setup.handleClick(e);return}
 const b=e.target.closest('[data-cmd]')
 if(menu&&b?.dataset.cmd!=='menu'&&(b||!e.target.closest('.drawer')))setMenu('')
 if(!b)return;e.preventDefault();const {cmd:a,v}=b.dataset
 navigating=modal.contains(b)&&!['returnPanel','rejectRule','acceptRule','cancelPlan','throw'].includes(a)
 queueMicrotask(()=>{navigating=false})
 switch(a){
 case 'expandAction':expandedAction=v;if($('actionBar'))$('actionBar').innerHTML=ui.floatingActions(g,me,expandedAction);return
 case 'quickAction':{
  const name=v,p=own(),here=g.table.filter(c=>c.monster&&c.spot===p.spot)
  const modVal=Number($('floatBonus')?.value||0)
  if(name==='Mover'){expandedAction='';if($('actionBar'))$('actionBar').innerHTML=ui.floatingActions(g,me,'');scene?.showMoves();return warn(moveHint())}
  if(name==='Coletar recursos'||name==='Componente'){expandedAction='';return send('action',{name})}
  if(name==='Trocar'){
   const others=g.players.flatMap((q,j)=>j!==me&&!q.defeated?[j]:[])
   if(!others.length){expandedAction='';return send('action',{name})}
   if(!$('floatRecipient')){expandedAction='Trocar';if($('actionBar'))$('actionBar').innerHTML=ui.floatingActions(g,me,expandedAction);return}
   const payload={player:+$('floatRecipient').value,key:$('floatCurrency').value,amount:+$('floatQuantity').value}
   expandedAction='';return send('trade',payload)
  }
  if(name==='Atacar'){
   const vTargets=g.scenarioState?.virtualTargets||[]
   const totalTargets=here.length+vTargets.length
   if(!g.auto||!totalTargets){expandedAction='';return send('action',{name})}
   if(totalTargets>1&&!$('floatTarget')){expandedAction='Atacar';if($('actionBar'))$('actionBar').innerHTML=ui.floatingActions(g,me,expandedAction);return}
   const id=$('floatTarget')?.value||here[0]?.id||vTargets[0].id
   const targetCard=here.find(c=>c.id===id)
   expandedAction=''
   return (targetCard?.monster?.concealed?send:prepare)('guided',{name,id,mod:modVal})
  }
  if(name==='Evadir'){
   expandedAction=''
   if(!g.auto||!here.some(c=>c.engaged===me||c.monster.engagedHere))return send('action',{name})
   return prepare('guided',{name,mod:modVal})
  }
  expandedAction=''
  return (g.auto?prepare:send)(g.auto?'guided':'action',{name,mod:modVal})
 }
 case 'skillFocus':{
  const [key,rawDelta]=v.split('|'),delta=+rawDelta,p=own()
  if(delta===1&&g.auto&&g.status==='game'&&g.phase===0&&g.turn===me&&!g.test&&!g.question&&!g.story&&!(g.restrictions?.Concentrar?.length)&&g.focusLimit>0){
   if(p.focus.length<g.focusLimit)return send('guided',{name:'Concentrar',key})
   const distinct=[...new Set(p.focus)]
   if(distinct.length===1)return send('guided',{name:'Concentrar',key,drop:distinct[0]})
   swapTargetSkill=key;return open('swapFocus')
  }
  return send('focus',{key,delta})
 }
 case 'confirmSwapFocus':close();return send('guided',{name:'Concentrar',key:swapTargetSkill,drop:v})
 case 'yieldTurn':if(v==='pick')return open('yieldTurn');close();return send('yieldTurn',{player:+v})
 case 'requestTurn':return send('requestTurn')
 case 'answerTurnRequest':return send('answerTurnRequest',{accept:v==='yes'})
 case 'retrieve':{const [kind,key,zone]=v.split('|');send('retrieve',{kind,key,zone});return close()}
 case 'switchSeat':return send('switchSeat',{seat:+v})
 case 'addSeat':return send('addSeat')
 case 'removeSeat':return send('removeSeat',{seat:+v})
 case 'rejectRule':case 'acceptRule':{
  const r=review;review=null
  if(r.from[0])open(...r.from);else close()
  if(a==='rejectRule')return
  if(g.revision!==r.revision)return warn('A mesa mudou. Repita a jogada para conferir os custos.')
  const {a:cmd,...data}=r.command
  return (r.preview?prepare:send)(cmd,{...data,expected:r.revision,confirmRule:true})
 }
 case 'showMoves':close();scene?.showMoves();return warn(moveHint())
 case 'menu':return setMenu(menu===v?'':v)
 case 'adjust':settings.adjust=adjusting()?'no':'yes';return render()
 case 'names':settings['map-names']=settings['map-names']==='no'?'yes':'no';scene?.names();render();showTime();return
 case 'fold':settings['fold-'+v]=settings['fold-'+v]==='yes'?'no':'yes';render();showTime();return
 case 'undo':case 'undoTop':{
  const q=g.undo
  if(q&&confirm('Desfazer “'+q.label+'”?'+(q.sensitive?' A informação já revelada continuará conhecida. Confirme apenas se a mesa concordar.':'')))send('undo',{expected:g.revision,step:q.revision,confirm:true})
  return
 }
 case 'cancelPlan':if(draft?.from?.[0])open(...draft.from);else close();return
 case 'selectBonus':{
  const l=draft.plan,r=l.options.find(r=>r.id===v)
  if(r.reason||!r.optional)return warn(r.reason||'Bônus automático')
  if(!r.chosen&&l.hands+r.hands>l.capacity)return warn('Limite de duas mãos. Desmarque outro bem.')
  draft.requestPending=true
  draft.command.selected=l.options.filter(r=>r.optional&&(r.id===v?!r.chosen:r.chosen)).map(x=>x.id)
  send('preview',{command:draft.command,request:++request});return
 }
 case 'replaceSkill':
  draft.requestPending=true
  draft.command.replaceSkill=draft.command.replaceSkill===v?null:v
  delete draft.command.selected
  return send('preview',{command:draft.command,request:++request})
 case 'replan':
  draft.requestPending=true
  delete draft.command.beforeFocus
  delete draft.command.replaceSkill
  delete draft.command.selected
  if(['story','storyChoice'].includes(draft.command.a))draft.command.expected=g.revision
  return send('preview',{command:draft.command,request:++request})
 case 'throw':{
  if(draft.requestPending)return
  const {command,revision,from}=draft
  if(from?.[0])open(...from);else close()
  send(command.a,{...command,expected:revision});return
 }
 case 'story':return send(a,{id:v,expected:g.revision})
 case 'storyChoice':
  // Ainda na abertura do encontro, um toque só começa e já escolhe.
  if(!g.story?.op&&g.guided)return (v==='test'?prepare:send)('story',{id:g.guided.id,value:v,expected:g.revision})
  return (v==='test'?prepare:send)(a,{value:v,expected:g.revision})
 case 'storySpellShop':{
  const ids=[...modal.querySelectorAll('[name="acquireSpell"]:checked')].map(input=>input.value)
  return send('storyChoice',{ids,expected:g.revision})
 }
 case 'storySpellAlt':return send('storyChoice',{altKey:v,expected:g.revision})
 case 'storyShop':{
  const checked=name=>[...modal.querySelectorAll('[name="'+name+'"]:checked')].map(input=>input.value)
  return send('storyChoice',{ids:checked('acquire'),discard:checked('refreshStock'),preferred:$('preferred')?.value,discount:$('rebate')?.value,discountItem:$('rebateItem')?.value,expected:g.revision})
 }
 case 'storyManual':
  if(confirm('Continuar pela mesa? Custos e ganhos já aplicados serão mantidos.'))send('storyManual',{expected:g.revision})
  return
 case 'strike':return prepare(a,{})
 case 'condition':return send(a,{name:v})
 case 'counter':return send(a,{key:arg,delta:+v})
 case 'exchange':return send(a,{player:+$('partner').value.replace(/^a/,''),ally:$('partner').value.startsWith('a'),damage:+$('transferD').value,horror:+$('transferH').value})
 case 'passBonus':return send(a)
 case 'passAstral':case 'endRoll':return send(a)
 case 'sound':settings.arkhamSound=soundOn()?'off':'on';refresh();return
 case 'motion':settings.motion=settings.motion==='off'?'on':'off';refresh();return
 case 'pause':return send('pause')
 case 'statsTab':statsTab=v;return refresh()
 case 'copyStats':{const text=formatStatsSummary(g,C,scen,liveClockMs());try{await navigator.clipboard.writeText(text);warn('Resumo das estatísticas copiado')}catch{prompt('Resumo da partida',text)}return}
 case 'open':return open(v)
 case 'injury':send('injury',{damage:+$('damage').value,horror:+$('horror').value,direct:fx.collect().direct});return close()
 case 'pick':return send('answer',{nonce:g.question.nonce,value:g.question.options[+v][0]})
 case 'shield':case 'holdDarkness':return send('answer',{nonce:g.question.nonce,accept:v==='yes',...fx.collect()})
 case 'allocate':return send('answer',{nonce:g.question.nonce,cancelAttack:v==='cancel',...fx.allocation(g)})
 case 'opportunity':{
  const o=g.opportunities.find(o=>o.key===v)
  if(o&&chooseMap(o.name,o.options,value=>send(a,{key:v,expected:g.revision,value})))return
  if(o)send(a,{key:v,expected:g.revision,value:b.closest('.activation').querySelector('select')?.value??o.options[0][0]})
  return
 }
 case 'activate':{
  const r=g.resources.find(r=>r.id===v),data={id:v,...fx.collect(b.closest('.activation'))}
  const use=r&&(r.cost||['bag','job'].includes(r.op))?prepare:send
  if(scene&&['tempest','liturgy','astral'].includes(r?.op)){
   const spaces=g.mapSpaces.filter(s=>(r.op==='tempest'||s!==g.closedSpot)&&(r.op!=='astral'||s!==own().spot))
   return choosePlaces(r.name,spaces,place=>use(a,{...data,place}))
  }
  return use(a,data)
 }
 case 'multiple':return send('reroll',fx.collect(b.closest('.multiple')))
 case 'buy':return send('card',{id:arg,op:'buy',discount:v})
 case 'returnPanel':return previousPanel()
 case 'close':return close()
 case 'leave':channel?.close();scene?.dispose();scene=null;return location.replace(location.pathname+'?menu')
 case 'resume':return resume(v)
 case 'scenarioSheet':{const [scId,side]=v.split('|');return zoomScenarioSheet(scId,side)}
 case 'sheet':case 'asset':case 'player':case 'piece':case 'card':return open(a,v)
 case 'invite':{const link=setup.bestInviteUrl(g.code)||invitation(g.code);try{await navigator.clipboard.writeText(link);warn('Convite copiado')}catch{prompt('Convite',link)}return}
 case 'quality':settings.quality=v;scene?.quality();scene?.idle();return warn('Qualidade atualizada')
 case 'full':return document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>warn('Tela cheia indisponível'))
 case 'start':return send(a,{expanded:!!$('expanded')?.checked})
 case 'choose':return send('hero',{hero:v})
 case 'choice':return send('hero',{hero:own().hero,choice:+v})
 case 'successor':return send('replace',{hero:$('replace').value,choice:+$('newChoice').value,player:+v})
 case 'replace':if(confirm('Reiniciar ficha e bens com este investigador?')){send('hero',{hero:$('replace').value,player:+v});close()}return
 case 'leader':case 'turn':send(a,{player:+v});return close()
 case 'save':send(a);return warn('Salvando…')
 case 'finish':if(v==='game'||confirm('Registrar '+v+' conforme o códice?')){send(a,{result:v});close()}return
 case 'view':return scene?.view(v)
 case 'inspect':return scene?.inspect('p'+me)
 case 'carry':close();return scene?.carry(v)
 case 'locate':return touching()?scene?.focus(own().spot,'p'+me):scene?.center(own().spot)
 case 'center':close();return scene?.center(v)
 case 'feed':roomTab=v;return render()
 case 'tab':{const same=tab===v;tab=v;render();if(!same)hands.enter();return}
 case 'notes':send(a,{text:$('notes').value});return close()
 case 'stat':{const [scope,key,delta]=v.split('|')
  if(g.auto&&scope!=='board'&&['Vida','Sanidade'].includes(key)&&+delta===-1&&g.players[+scope].stats[key]===1&&!confirm('Último ponto disponível. Se a perda chegar ao investigador, ele será derrotado. Continuar?'))return
  return send(a,{key,delta:+delta,board:scope==='board',player:scope==='board'?me:+scope})}
 case 'readingRoll':return prepare('roll',{...fx.collect(),skill:$('skill').value,mod:+$('mod').value})
 case 'roll':return prepare(a,{...fx.collect(),skill,mod:+$('mod').value})
 case 'reroll':return send(a,{index:+v,research:!!$('research')?.checked,cost:$('cost')?.value,drops:[...document.querySelectorAll('#fatigue select')].map(el=>+el.value)})
 case 'guided':return (['Mover','Concentrar'].includes(v)||v==='Atacar'&&g.table.find(c=>c.id===$('target')?.value)?.monster?.concealed?send:prepare)(a,{...fx.collect(),name:v,mod:Number($('bonus')?.value||0),id:$('target')?.value,key:$('focusKey')?.value,drop:$('drop')?.value})
 case 'resolve':return send(a,{...fx.collect(),manual:v==='manual',scenarioClues:$('scenarioClues')?+$('scenarioClues').value:undefined,exhaust:[...modal.querySelectorAll('.melody input:checked')].map(x=>x.value),count:$('amount')?+$('amount').value:undefined,ids:modal.querySelector('.evade')?[...modal.querySelectorAll('.evade input:checked')].map(x=>x.value):undefined})
 case 'monsterState':return send(a,{id:arg,state:v,player:+$('give').value})
 case 'monsters':
  if((g.activationIds?.length||g.firstAttack)&&scene&&g.turn===me){close();syncChoice();return}
  close();return send(a)
 case 'next':
  if(g.auto&&g.phase===1&&g.status==='game'){
   if(g.question||g.test||g.pending)return warn('Há monstros ou efeitos pendentes. Conclua a resolução antes de avançar.')
   if(g.monsterRound!==g.round){
    const ignored=g.table.filter(c=>c.monster&&c.spot&&(g.activationIds?.includes(c.id)||c.engaged!=null||c.exhausted||c.monster.engagedHere))
    if(!ignored.length){close();return send('monsters')}
    if(!confirm('Monstros ainda sem resolução nesta fase: '+ignored.map(c=>c.name+' em '+c.spot).join(', ')+'. Encerrar mesmo assim?'))return
   }
  }
  if(g.guided&&!confirm('O encontro em '+g.guided.spot+' ainda não foi resolvido. Encerrar o turno assim mesmo, sem aplicar nada?'))return
  if(g.auto&&g.phase===2&&!own().encounter&&!own().defeated&&!g.blocked&&g.turn===me&&!confirm('Encerrar sem comprar um encontro?'))return
  if(g.auto&&g.phase===3&&(g.players[g.turn].myth||0)<2&&!confirm('Encerrar sem retirar as duas fichas do Mito?'))return
  send(a);return close()
 case 'action':return send(a,{name:v})
 case 'trade':return send(a,{player:+$('recipient').value,key:$('currency').value,amount:+$('quantity').value})
 case 'focus':return send(a,{key:v})
 case 'rotate':return send(a,{id:v.startsWith('p')?'player':v,player:v.startsWith('p')?+v.slice(1):me})
 case 'move':move(v,$('place').value);return close()
 case 'token':spot=$('place').value;return send(a,{spot,type:$('type').value})
 case 'remove':send(a,{id:v});return close()
 case 'use':{
  const drop=g.guided?.id===arg&&['discard','top','bottom','retry'].includes(v)
  if(drop&&!confirm('Este encontro ainda não foi resolvido. Devolver a carta sem receber nem perder nada?'))return
  send('card',{...(drop?{abandon:true}:{}),id:arg,op:['more','less'].includes(v)?'damage':v,delta:v==='more'?1:-1,player:+$('give')?.value});if(!['more','less','flip'].includes(v)&&!(g.guided?.id===arg&&['give','public','hand'].includes(v)))close();return
 }
 case 'encounterCard':return b.closest('.encounterWindow').classList.toggle('zoomed')
 case 'zoom':return modal.querySelector('.reader').classList.toggle('zoomed')
 case 'archive':deck='arquivo';return open('decks')
 case 'spawn':return send('draw',{deck:'monstros',bottom:true})
 case 'draw':tab=v==='hand'?'Minha mão':v==='shop'?'Vitrine':'Mesa';return send(a,{deck,hand:v==='hand',shop:v==='shop',bottom:v==='bottom'})
 case 'fetch':return send(a,{deck,name:$('find').value})
 case 'reserve':{
  const name=$('reserveName').value
  if(scene)return choosePlaces(name,g.mapSpaces.filter(s=>s!==g.closedSpot),spot=>send(a,{name,spot}))
  return send(a,{name,spot:$('reserveSpot').value})
 }
 case 'shuffle':case 'recover':return send(a,{deck})
 case 'chapter':{
  if(scene&&v==='early')return choosePlaces('Carta 3 · posicionar o cultista',g.leaderStreets,spot=>send(a,{step:v,spot}))
  if(scene&&v==='ithaqua94Place'){
   const m=activeMap(),district=s=>m.expandedParent?.[m.spots[s]?.[2]]||m.spots[s]?.[2]
   const used=new Set([...g.players.filter(p=>!p.defeated),...g.tokens.filter(t=>t.ithaquaColor)].map(p=>district(p.spot)))
   return choosePlaces('Carta 94 · marcador azul',g.mapSpaces.filter(s=>!used.has(district(s))&&m.locs[district(s)]?.includes(s)),spot=>send(a,{step:v,spot}))
  }
  if(scene&&['veil22Eureka','veil24Stay','veilTrigger26'].includes(v)){
   const spaces=ui.scarSpaces(g).filter(s=>g.mapSpaces.includes(s))
   return chooseScars(b.textContent,spaces,v==='veilTrigger26'?1:2,spots=>{
    if(v==='veilTrigger26')send(a,{step:v,spot:spots[0]})
    else if(v==='veil24Stay')send(a,{step:'veil24Choice',choice:'stay',spots})
    else send(a,{step:v,spots})
   })
  }
  if(['one','two'].includes(v)){
   const place=spot=>send(a,{step:'cultists',spot,number:v==='two'?2:1})
   return scene?choosePlaces(b.textContent,g.mapSpaces.filter(s=>s!==g.closedSpot),place):place($('place').value)
  }
  if(v==='veil20'){
   const joiners=[...modal.querySelectorAll('[name="lodgeJoin"]:checked')].map(x=>+x.value)
   return send(a,{step:'veil20',joiners})
  }
  if(v==='veil22Eureka'){
   const spots=[$('scarSpot1')?.value,$('scarSpot2')?.value].filter(Boolean)
   return send(a,{step:'veil22Eureka',spots})
  }
  if(v==='veil24Stay'||v==='veil24Betray'){
   const spots=[$('scarSpot1')?.value,$('scarSpot2')?.value].filter(Boolean)
   return send(a,{step:'veil24Choice',choice:v==='veil24Stay'?'stay':'betray',spots})
  }
  if(v==='veilTrigger26')return send(a,{step:'veilTrigger26',spot:$('scarSpot26')?.value||$('scarSpot1')?.value})
  if(v==='veilProbe')return prepare(a,{step:'veilProbe',mod:Number($('bonus')?.value||0)})
  if(v.startsWith('echoesLinkTest:')){
   const num=Number(v.split(':')[1])
   return prepare(a,{step:'echoesLinkTest',number:num,loot:Number($('chapterLoot')?.value||0),mod:Number($('bonus')?.value||0)})
  }
  if(v==='echoes36Close')return prepare(a,{step:'echoes36Close',loot:Number($('chapterLoot')?.value||0),mod:Number($('bonus')?.value||0)})
  if(v==='shots44Action')return prepare(a,{step:'shots44Action',targetMonsterId:$('shotsTarget')?.value||null,mod:Number($('bonus')?.value||0)})
  if(v==='shots45DoubleCross'||v==='shots46Pacify'||v==='shots50Break')return prepare(a,{step:v,mod:Number($('bonus')?.value||0)})
  if(v==='shots46BackTest')return send(a,{step:'shots46BackTest',mod:Number($('bonus')?.value||0)})
  if(v.startsWith('silence54Reveal:'))return send(a,{step:'silence54Reveal',id:v.split(':')[1]})
  if(v.startsWith('silenceDevice:'))return send(a,{step:'silenceDeviceTest',number:Number(v.split(':')[1]),mod:Number($('bonus')?.value||0)})
  if(v==='silence57Test')return send(a,{step:'silence57Test',clues:Number($('silenceClues')?.value||1),mod:Number($('bonus')?.value||0)})
  if(v.startsWith('bound123Deal:'))return send(a,{step:'bound123Deal',color:v.split(':')[1]})
  if(v.startsWith('bound123Seal:'))return prepare(a,{step:'bound123Seal',id:v.split(':')[1],mod:Number($('bonus')?.value||0)})
  if(v==='bound126Bind'||v==='dead141Free'||v==='key154Lock')return prepare(a,{step:v,mod:Number($('bonus')?.value||0)})
  if(v.startsWith('dead140Reveal:'))return send(a,{step:'dead140Reveal',id:v.split(':')[1]})
  if(v.startsWith('key153Reveal:')){const [,id,sc]=v.split(':');return send(a,{step:'key153Reveal',id,spendClue:sc==='1'})}
  if(v.startsWith('tyrants65Choose:'))return send(a,{step:'tyrants65Choose',epic:Number(v.split(':')[1])})
  if(v.startsWith('pale76Choose:'))return send(a,{step:'pale76Choose',branch:v.split(':')[1]})
  if(v.startsWith('pale81Reveal:'))return send(a,{step:'pale81Reveal',tokenId:v.split(':')[1]})
  if(v.startsWith('pale88Choose:'))return send(a,{step:'pale88Choose',mode:v.split(':')[1]})
  if(v==='ithaqua94Place')return send(a,{step:'ithaqua94Place',spot:$('ithaquaSpot')?.value})
  if(v.startsWith('ithaquaChoosePath:')){const [,from,target]=v.split(':');return send(a,{step:'ithaquaChoosePath',from:+from,target:+target})}
  if(v==='ithaquaFlipMarker'){
   const needsTest=g.table.some(c=>c.zone==='Códice'&&['96','97'].includes(c.name)&&c.side==='front')
   return (needsTest?prepare:send)(a,{step:v,mod:Number($('bonus')?.value||0)})
  }
  if(['terrorResist','pale77Action','pale78Action','pale82Steal','pale83Purify','ithaqua95Place','rlyeh110Call'].includes(v))return prepare(a,{step:v,mod:Number($('bonus')?.value||0)})
  if(v==='rlyeh113To116Hold')return send(a,{step:v,mod:Number($('bonus')?.value||0)})
  return (v==='transfer'?prepare:send)(a,{step:v,spot:$('street')?.value,mod:Number($('bonus')?.value||0)})
 }
 case 'reveal':return send('chapter',{step:'reveal',id:v})
 case 'addMyth':return send(a,{index:+$('extra').value})
 case 'event':send(a,{kind:v});return close()
 case 'encounter':{
  if(g.story?.i===me&&g.story.op)return open('story')
  const activeEnc=g.guided||g.table?.find(c=>c.encounter&&c.owner===me)
  if(activeEnc)return open('card',activeEnc.id)
  if(g.walk.length&&scene)return choosePlaces('Andarilho',[own().spot,...g.walk],spot=>{
   tab='Minha mão';send('encounter',{hand:true,spot:spot===own().spot?undefined:spot,expected:g.revision})
  },'Resolva aqui ou ao lado (−1 dado) sem mover a miniatura')
  if(g.walk.length)return open('walk')
  tab='Minha mão';return send(a,{hand:true})
 }
 case 'meet':tab='Minha mão';return send('encounter',{hand:true,spot:v||undefined,expected:g.revision})
 default:send(a)
 }
})
window.addEventListener('pagehide',()=>{clearTimeout(retry);channel?.close();scene?.dispose();scene=null;pics.clear();pending.clear()})
document.addEventListener('error',e=>{const node=e.target
 if(node.tagName!=='IMG')return
 const src=node.getAttribute('src'),alt=node.classList.contains('missing')?null:node.alt
 node.alt='Imagem indisponível';node.classList.add('missing')
 if(!src||!isArtURL(src)||alt===null)return
 // A primeira tentativa já é a que falhou; as próximas esperam.
 let first=true
 insist(async()=>{
  if(first)return first=false
  if(!await loadImage(src))return false
  node.src=src;node.alt=alt;node.classList.remove('missing');return true
 },()=>node.isConnected&&node.getAttribute('src')===src)
},true)
// De volta pelo histórico do navegador, a mesa já foi desmontada ao sair.
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function applyHashRoute(){
 if(location.hash.length<=1)return
 const raw=location.hash.slice(1)
 const rejoinMatch=raw.match(/^rejoin=([A-F0-9]{10}):([A-F0-9]+)$/i)
 if(rejoinMatch)connect({a:'claimRejoin',code:rejoinMatch[1].toUpperCase(),rejoinCode:rejoinMatch[2].toUpperCase()})
 else if(!session&&vault()[raw])resume(raw)
 else if(!session)open('join')
}
window.addEventListener('hashchange',applyHashRoute)
home()
setup.refreshStatus().then(s=>{
 setArtVersion(s.artVersion)
 if(!session&&!g.status&&!$('world'))home()
})
applyHashRoute()
