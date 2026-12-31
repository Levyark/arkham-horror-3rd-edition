import {settings} from './platform.js'
import {spatialOptions} from './map-choice.js'
const $=id=>document.getElementById(id)
export const keys={r:'dice',b:'decks',m:'myth',c:'library',f:'actions',e:'resources',t:'tokens',n:'monsters',x:'codex',i:'unstable',h:'shortcuts','?':'shortcuts',v:'injury',g:'stats'}
const labels={dice:'Rolar dados',decks:'Baralhos',myth:'Mito',library:'Compêndio',actions:'Ações',resources:'Recursos e efeitos',tokens:'Peças',monsters:'Monstros',codex:'Códice',unstable:'Espaço instável',shortcuts:'Atalhos',injury:'Dano e horror',stats:'Estatísticas da partida'}
export function shortcuts(){
 const entries=[['W A S D','Deslocar a câmera'],['1 / 2','Superior / Isométrica'],['Espaço','Meu local'],['P','Pausar / retomar cronômetro'],['Alt + arrastar','Ajustar posição com confirmação'],['Esc','Fechar janela'],...Object.entries(keys).filter(([k])=>k!=='?').map(([k,v])=>[k.toUpperCase(),labels[v]])]
 return ['Atalhos da mesa','<div class="hotkeys">'+entries.map(([k,label])=>`<div><kbd>${k}</kbd> ${label}</div>`).join('')+'</div><p>Arraste para girar, use o botão direito para deslocar e a roda para ampliar. Clique com o botão direito em um espaço para colocar uma peça.</p>']
}
export function effects(C,{btn,esc,img,options,opts,cardImage}){
 const fast=r=>r.available&&!['before','harm'].includes(r.when)
 const alerts=g=>[...g.resources,...g.talents,...opportunities(g)].filter(fast)
 const opportunities=g=>(g.opportunities||[]).map(o=>({...o,available:true,when:'window'}))
 const select=(field,entries,label)=>`<label>${label}<select data-field="${field}">${options(entries)}</select></label>`
 const opt=(key,text,value='1')=>`<label class="check"><input type="checkbox" data-field="${key}" value="${esc(value)}">${esc(text)}</label>`
 const cover=(g,r)=>r.lender!=null?'<b class="sigil">⇄</b>':r.type==='Habilidade'?'<b class="sigil">✦</b>':r.id.startsWith('base:')?btn('asset',img(C.assets[r.name].image),r.name,'cover'):btn('card',cardImage(g.table.find(c=>c.id===r.id)),r.id,'cover')
 const stat=r=>[r.hp?'Dano '+r.damage+'/'+r.hp:'',r.san?'Horror '+r.horror+'/'+r.san:''].filter(Boolean).join(' · ')
 function pay(p,r,g){
  const n=Math.min(p.stats.Espólios,r.cost)
  return `<div class="row"><strong>Custo · ${r.cost} horror</strong>${n?select('loot',Array.from({length:n+1},(_,j)=>[j,j+' espólio(s)']),'Substituir por'):''}${g.resources.some(x=>x.tts===89500&&!x.spent&&x.lender==null)?opt('book','Livro das Sombras · 1 mão, dobro do horror se falhar'):''}${p.hero==='agnes-baker'?opt('blood','Magia de Sangue · sofrer dano'):''}</div>`
 }
 function patient(g,i,allies=true){
  const p=g.players[i]
  const entries=g.players.flatMap((q,j)=>!q.defeated&&q.spot===p.spot?[[j,q.name+' · '+q.stats.Vida+' vida / '+q.stats.Sanidade+' sanidade']]:[])
  if(allies)for(const a of g.resources.filter(r=>r.type==='Aliado'&&(r.damage||r.horror)))entries.push(['a'+a.id,a.name+' · '+stat(a)])
  entries.sort(([j])=>j===i?-1:0)
  return select('patient',entries,'Recuperar')
 }
 function controls(g,i,r){
  if(!fast(r)&&!r.review)return ''
  const p=g.players[i],op=r.op
  let fields=r.cost?pay(p,r,g):''
  if(r.combat)fields+=select('action',r.combat.map(k=>[k,k]),'Ação')
  if(r.when==='dice'&&g.roll){
   const tester=g.players[g.roll.i]||p
   if(tester.mood==='Fatigado'&&!['plus','districtPlus','doomPlus','blast','cat','rain','extraDie','reckless','shirt'].includes(op))fields+=removeDie(g,'Fatigado')
   if(r.tts===88600)fields+=removeDie(g,r.name)
  }
  if(op==='dream')fields+=select('action',[['clue','Fazer aparecer'],...(p.stats.Pistas?[['analyse','Analisar']]:[])],'Pista')
  if(['tempest','liturgy','astral'].includes(op))fields+=$('world')?.classList.contains('mapReady')?'<small>Escolha o destino no mapa ao lançar.</small>':select('place',(g.mapSpaces||Object.keys(C.adjacent)).filter(s=>op!=='astral'||s!==p.spot).map(s=>[s,s]),'Destino')
  if(['extraDie','carson'].includes(op))fields+=select('focus',p.focus.map(s=>[s,s]),'Gastar')
  if(r.targetIDs)fields+=select('monster',r.targetIDs.map(id=>{const c=g.table.find(x=>x.id===id);return [id,c.name.split(' - ')[0]+' · '+c.spot]}),'Monstro')
  if(['focus','serum','delphinia'].includes(op)){
   fields+=select('key',Object.keys(C.people[p.hero].skills).map(k=>[k,k]),'Concentrar')
   if(op==='focus'&&p.focus.length>=g.focusLimit)fields+=select('drop',p.focus.map(k=>[k,k]),'Substituir')
  }
  if(op==='repeat')fields+=select('action',p.used.map(k=>[k,k]),'Repetir')
  if(['life','mind'].includes(op))fields+=patient(g,i)
  if(r.when==='dice'&&!['blast','cat','extraDie','reckless','rain','shirt'].includes(op)){
   const single=['plus','one','watcher','dream','carson','grit'].includes(op)
   fields+=`<div class="pickDice">${g.roll.dice.map((v,j)=>`<label><input type="${single?'radio':'checkbox'}" name="${esc(r.id)}" value="${j}" ${['watcher','dream'].includes(op)&&v+g.roll.adjust<g.roll.threshold||v>=6&&['plus','districtPlus','doomPlus'].includes(op)?'disabled':''}><span>${v}</span></label>`).join('')}</div>`
   if(!['plus','districtPlus','doomPlus','carson','nearby'].includes(op)&&g.resources.some(x=>x.op==='research'&&!x.spent)){
    fields+=opt('research','Anotações de Pesquisa · +1 em vez de rerrolar')
   }
  }
  return `<div class="activation" data-id="${esc(r.id)}">${r.review?'<p class="ruleHelp">⚠ '+esc(r.review)+'</p>':''}${fields}${btn('activate',r.review?'Revisar ação':op==='plus'?'+1 ao dado':r.cost?'Lançar':'Ativar',r.id,'primary')}</div>`
 }
 function entry(g,i,r){
  const status=r.spent&&r.once?'Usado nesta rodada':fast(r)?'Disponível':['before','beforeFocus'].includes(r.when)?'Antes do teste':r.when==='afterCollect'?'Após coletar recursos':r.when==='harm'?'Ao sofrer perdas':r.when==='shop'?'Na vitrine':r.once?'Uma vez por rodada':r.when?'Condicional':'Contínuo'
  return `<article class="resource ${fast(r)?'lit':''}">${cover(g,r)}<div><small>${r.type} · ${status} ${stat(r)?' · '+stat(r):''}</small><h3>${esc(r.name)}</h3><div>${esc(r.hint)}</div>${!fast(r)&&r.reason?'<details><summary>Disponibilidade</summary>'+esc(r.reason)+'</details>':''}${controls(g,i,r)}</div></article>`
 }
 function panel(g,i){
  const items=[...g.resources,...g.talents].sort((a,b)=>Number(fast(b))-Number(fast(a)))
  const choices=opportunities(g).map(o=>{
   const spatial=$('world')?.classList.contains('mapReady')&&spatialOptions(o.options,C.scenarios?.[g.scenario]?.map||C,g.tokens)
   const label=spatial?'Escolher no mapa':o.options.length>1?'Confirmar':esc(o.options[0][1])
   return `<article class="resource lit"><b class="sigil">✦</b><div><small>DISPONÍVEL AGORA</small><h3>${esc(o.name)}</h3><p>${esc(o.hint)}</p><div class="activation">${!spatial&&o.options.length>1?select('choice',o.options,'Escolha'):''}${btn('opportunity',label,o.key,'primary')}</div></div></article>`
  }).join('')
  const mood=g.players[i].mood
  return ['Recursos · rodada '+g.round,`<div class="row">${btn('open','Dano e horror','injury')}${btn('open',g.test?'Voltar ao teste':'Ações','actions')}${btn('open','Dados','dice')}</div>${g.auto?'':'<p>Ative a automação na sala para usar os efeitos.</p>'}${mood?`<p>Condição · <b>${esc(mood)}</b></p>`:""}${choices}${before(g)}<details><summary>Condição · ${esc(g.players[i].condition||'nenhuma')}</summary><p>Use quando a carta indicar. Receber a condição oposta remove a atual.</p><div class="row">${btn('condition','Abençoado','Abençoado')}${btn('condition','Amaldiçoado','Amaldiçoado')}${btn('condition','Remover')}</div></details>${items.map(r=>entry(g,i,r)).join('')||'<p>Nenhum recurso.</p>'}`]
 }
 function before(){return ''}
 function removeDie(g,title){
  return select('removeDie',g.roll.dice.map((v,j)=>[j,'Dado '+(j+1)+' · '+v]),title+' · remover antes de rerrolar')
 }
 function inline(g,i){
  if(g.question)return btn('open','Decisão pendente','decision','primary')
  const items=alerts(g),active=items.filter(r=>['dice','assist'].includes(r.when))
  const other=items.filter(r=>!active.includes(r))
  let html=active.map(r=>entry(g,i,r)).join('')
  const t=g.test
  if(t?.i===i&&t.ability?.op==='heal')html+=patient(g,i)
  if(g.rolling&&g.roll.i===i&&g.players[i].focus.length&&g.resources.some(r=>['Senso de Moda Impecável','Ás de Paus','Olhar de Innsmouth'].includes(r.name))){
   html+=`<details class="multiple"><summary>Rerrolar vários com concentração</summary>${select('focus',g.players[i].focus.map(k=>[k,k]),'Gastar')}<div class="pickDice">${g.roll.dice.map((v,j)=>`<label><input type="checkbox" value="${j}"><span>${v}</span></label>`).join('')}</div>${btn('multiple','Rerrolar seleção')}</details>`
  }
  const bonus=g.bonuses?.length?'<p class="rollBenefits">Bônus aplicados · '+esc(g.bonuses.join(' · '))+'</p>':''
  const fatigue=g.rolling&&g.roll.i===i&&g.players[i].mood==='Fatigado'?'<div id="fatigue">'+removeDie(g,'Fatigado')+'</div>':''
  return bonus+html+fatigue+(other.length?btn('open','Disponível · '+other.map(r=>esc(r.name)).join(' · '),'resources','ready wide'):'')
 }
 function shop(g,c){
  if(c.price&&g.auto){
   const discounts=g.resources.filter(r=>r.when==='shop'&&!r.spent)
   return '<div class="row">'+(g.rumor?.surcharge?btn('strike','Greve · testar Influência −1'):'')+btn('buy','Pagar $'+c.price,'','primary')+discounts.map(r=>btn('buy',esc(r.name)+' · $'+Math.ceil(c.price/2),r.id)).join('')+'</div>'
  }
  const r=g.resources.find(x=>x.id===c.id)
  return r?`<p>${esc(r.hint)} ${stat(r)}</p>${btn('open',fast(r)?'Ativar recurso':'Ver recursos','resources')}`:''
 }
 function injury(){
  return ['Dano e horror',`<p>Informe as perdas simultâneas de uma carta. Você poderá distribuí-las entre os recursos compatíveis.</p><div class="row"><label>Dano<input type="number" id="damage" min="0" max="99" value="1"></label><label>Horror<input type="number" id="horror" min="0" max="99" value="0"></label></div>${opt('direct','Perda direta · aplicar só ao investigador')}${btn('injury','Aplicar perdas','','primary')}`]
 }

 function decision(g,i){
  const q=g.question,p=g.players[i],rs=g.resources
  if(!q)return ['Decisão concluída','']
  if(q.type==='waiting')return ['Aguardando '+esc(g.players[q.seat].name),'O jogo continuará assim que a decisão for tomada.']
  if(q.peek)return [esc(q.title),`<div class="decision">${q.options.map(([,title],j)=>btn('pick',esc(title),j)).join('')}</div>${q.peek.map(c=>'<h3>'+esc(c.name)+'</h3>'+cardImage(c,'read')).join('')}`]
  if(q.type==='lure'||q.type==='courage'){
   const r=rs.find(r=>r.op===q.type&&!r.spent)
   return [esc(q.title),`<h3>${esc(q.label)}</h3><p>${esc(r.hint)}</p>${pay(p,r,g)}${btn('shield','Conjurar','yes','primary')} ${btn('shield','Passar','no')}`]
  }
  if(q.type==='holdDarkness')return [esc(q.title),`<div class="reader storyReader">
   ${img(C.assets[q.title].image,'read')}
   <div><small>ACERTO DE CONTAS</small><h3>${esc(q.target)}</h3>
   <p>Teste Conhecimento −1 para impedir este efeito até o fim da fase do Mito. Uma mão e um uso por rodada.</p>
   ${pay(p,rs.find(r=>r.op==='holdDarkness'),g)}
   ${btn('holdDarkness','Conjurar','yes','primary wide')}${btn('holdDarkness','Deixar o efeito acontecer','no','wide')}</div></div>`]
  if(q.pact){
   const {id,dice}=q.pact,card=g.table.find(c=>c.id===id)
   const rolled=dice.map((n,j)=>`<span class="pactDie" aria-label="Dado ${j+1} · ${n}">${n}</span>`).join('')
   const tip=card.side==='front'?q.pact.resolving?'Resolva a etapa indicada antes de continuar.':'Confira a consequência impressa. A resolução guiada aplicará o efeito da carta.': 'Esta rolagem não é um teste. Um resultado 1 revela a dívida após a confirmação.'
   return [esc(q.title),`<div class="reader storyReader pactReader">${cardImage(card,'read')}<div>
    <p>${tip}</p><div class="row">${rolled}</div>
    ${q.options.map(([,label],j)=>btn('pick',esc(label),j,j?'wide':'wide primary')).join('')}
   </div></div>`]
  }
  if(q.type==='pick')return [esc(q.title),`<div class="decision${q.showCards?' spellChoice':''}"><p>${q.personal?'Escolha uma opção.':'Decisão da mesa · líder '+esc(g.players[q.seat].name)}</p>${q.options.map(([id,label],j)=>btn('pick',(q.showCards?cardImage(g.table.find(c=>c.id===id),'read')+'<br>':'')+esc(label),j,'wide')).join('')}</div>`]
  if(q.type==='shield')return [esc(q.title),`<p>${esc(g.players[q.target].name)} vai sofrer ${q.damage} dano(s).</p>${pay(p,rs.find(r=>r.op==='shield'&&!r.spent),g)}${btn('shield','Lançar proteção','yes','primary')} ${btn('shield','Passar','no')}`]
  const rows=rs.filter(r=>q.damage&&r.hp>r.damage||q.horror&&r.san>r.horror)
  const avoid=rs.some(r=>!r.spent&&r.name==='Amuleto da Mamãe')
  const limit=(k,cap,max)=>`<label>${k==='damage'?'Dano':'Horror'}<input data-field="${k}" value="0" type="number" min="0" max="${Math.min(cap,max)}" ${cap&&max?'':'disabled'}></label>`
  return ['Distribuir perdas',`<p>${esc(q.title)} · ${q.damage} dano / ${q.horror} horror</p>
  ${q.mustAlly?'<p><strong>Alocação obrigatória:</strong> atribua dano e horror a um aliado enquanto houver capacidade.</p>':''}
  ${q.attack&&rs.some(r=>r.name==='Patavinas')?btn('allocate','Descartar Patavinas e evitar o ataque','cancel'):''}
  ${avoid?select('avoid',[['','Guardar para depois'],...(q.damage?[['damage','Evitar 1 dano']]:[]),...(q.horror?[['horror','Evitar 1 horror']]:[])],'Amuleto da Mamãe'):''}
  ${rows.map(r=>`<div class="allocation" data-id="${esc(r.id)}"><div><b>${esc(r.name)}</b><small>${stat(r)}</small>${r.when==='harm'&&!r.spent?'<small>'+esc(r.hint)+'</small>':''}</div>${limit('damage',r.hp-r.damage,q.damage)}${limit('horror',r.san-r.horror,q.horror)}</div>`).join('')}
  <p>Ao atingir o limite de dano ou horror, o recurso é descartado.</p><strong id="remaining" aria-live="polite"></strong>
  ${btn('allocate','Confirmar distribuição','','primary wide')}`]
 }
 function collect(el=document){
  const value=key=>el.querySelector('[data-field="'+key+'"]')?.value
  const checked=k=>!!el.querySelector('[data-field="'+k+'"]:checked')
  const patient=value('patient')
  return {place:value('place'),target:value('monster'),loot:+value('loot')||0,book:checked('book'),blood:checked('blood'),direct:checked('direct'),research:checked('research'),key:value('key'),drop:value('drop'),action:value('action'),cost:value('focus'),
   player:patient&&!patient.startsWith('a')?+patient:undefined,ally:patient?.startsWith('a')?patient.slice(1):undefined,
   alice:!!document.querySelector('[data-field="alice"]:checked'),skip:[...document.querySelectorAll('[data-field="skip"]:checked')].map(x=>x.value),
   drops:[...el.querySelectorAll('[data-field="removeDie"]'),...(el.matches?.('.multiple')?document.querySelectorAll('#fatigue select'):[])].map(x=>+x.value),
   indices:[...el.querySelectorAll('.pickDice input:checked')].map(x=>+x.value)}
 }
 function allocation(g){
  const q=g.question
  if(!q||!$('remaining'))return
  const avoid=document.querySelector('[data-field="avoid"]')?.value
  let d=q.damage-Number(avoid==='damage'),h=q.horror-Number(avoid==='horror')
  const rows=[...document.querySelectorAll('.allocation')].map(el=>{
   const [damage,horror]=[...el.querySelectorAll('input')].map(x=>+x.value)
   d-=damage;h-=horror
   return {id:el.dataset.id,damage,horror}
  })
  const p=g.players[q.seat]
  let mustAllyErr=false
  if(q.mustAlly){
   const byId=new Map(rows.map(r=>[r.id,r]))
   const allies=g.resources.filter(r=>r.type==='Aliado')
   const freeD=allies.some(r=>r.hp>(r.damage+(byId.get(r.id)?.damage||0)))
   const freeH=allies.some(r=>r.san>(r.horror+(byId.get(r.id)?.horror||0)))
   const nonAllyD=rows.some(r=>r.damage>0&&g.resources.find(x=>x.id===r.id)?.type!=='Aliado')
   const nonAllyH=rows.some(r=>r.horror>0&&g.resources.find(x=>x.id===r.id)?.type!=='Aliado')
   mustAllyErr=(freeD&&(d>0||nonAllyD))||(freeH&&(h>0||nonAllyH))
  }
  const invalid=d<0||h<0||mustAllyErr||rows.some(r=>r.damage<0||r.horror<0)||!!document.querySelector('.allocation input:invalid')
  $('remaining').textContent=mustAllyErr?'Aloque dano e horror a um aliado enquanto houver capacidade.':invalid?'Revise os limites e a quantidade distribuída.':C.people[p.hero].name+' · '+d+' dano / '+h+' horror'+(p.stats.Vida<=d||p.stats.Sanidade<=h?' · Risco de derrota':'')
  document.querySelector('[data-cmd="allocate"][data-v=""]').disabled=invalid
  return {rows,avoid}
 }
 return {alerts,entry,panel,before,inline,decision,injury,collect,shop,allocation}
}

let audio
export const soundOn=()=>settings.arkhamSound!=='off'
function initAudio(){
 if(!soundOn()||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
for(const event of ['pointerdown','keydown'])document.addEventListener(event,initAudio,{passive:true})
// Gravações para o que acontece a toda hora. As notas sintéticas cobrem o resto e a falta do arquivo.
const takes={card:[['desliza1','desliza2','desliza3'],.5],place:[['pousa1','pousa2'],.42],pick:[['pega1','pega2','pega3'],.4],burn:[['queima'],.5],shine:[['brilho'],.55],dice:[['dados-rola'],.6]},samples=new Map(),heard={}
function take(kind){
 const [names,level]=takes[kind]||[];if(!names)return false
 const now=performance.now();if(now-(heard[kind]||0)<70)return true
 heard[kind]=now
 for(const name of names)if(!samples.has(name)){samples.set(name,null);fetch('/sons/'+name+'.ogg').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(data=>audio.decodeAudioData(data)).then(buffer=>samples.set(name,buffer),()=>{})}
 const ready=names.map(name=>samples.get(name)).filter(Boolean);if(!ready.length)return false
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=ready[Math.floor(Math.random()*ready.length)];source.playbackRate.value=.94+Math.random()*.12;gain.gain.value=level
 source.connect(gain).connect(audio.destination);source.start();return true
}
export function sound(kind){
 if(!audio||!soundOn()||audio.state!=='running'||take(kind))return
 const notes={Perdição:[[142,45,.62]],Pista:[[659,662,.31],[988,990,.42]],Anomalia:[[105,302,.92],[159,301,1.2]],burst:[[64,228,.73],[257,46,1.2],[127,48,1.3]],card:[[380,94,.095],[540,160,.065]],dice:[[760,260,.05],[520,240,.07],[650,212,.08]]}
 notes[kind]?.forEach(([from,to,duration],i)=>{
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*(kind==='card'?.035:.085)
  osc.type=kind==='Pista'?'sine':'triangle'
  osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration)
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.066,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+duration+.02)
 })
}
