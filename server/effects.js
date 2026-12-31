import {funds,pay as spendCash} from './funds.js'
import {recordAbilityUse} from './metrics.js'
import {surcharge} from './rumors.js'
import {onTyrants64Analyse,sameNeighborhood,tyrants64Target} from './scenario.js'
// As instâncias persistidas contêm apenas dados. Predicados e operações ficam no servidor.
const definitions=[]
export function effect(source,trigger,result,options={}){
 const {target='self',condition='active',cost=null,duration='source',frequency='always',
  priority=50,restriction=null,stack='add',optional=false}=options
 return {source,target,trigger,condition,cost,duration,frequency,priority,restriction,stack,
  optional,expires:duration==='source'?'removed':duration,result}
}
const add=(source,trigger,result,o)=>definitions.push(effect(source,trigger,result,o))
export function stamp(g,period){
 if(period==='round')return g.round
 if(period==='phase')return g.round+'/'+g.phase
 return g.round+'/'+g.phase+'/'+(g.turnId||0)
}
export function expire(g){
 for(const p of g.players)p.effects=(p.effects||[]).filter(e=>e.until===stamp(g,e.duration))
}
export function grant(g,i,source,trigger,value,duration='turn',stack='add'){
 const p=g.players[i]
 ;(p.effects??=[]).push({...effect(source,trigger,value,{duration,stack}),until:stamp(g,duration)})
}
export const ready=(g,i,key,period='round')=>g.players[i].usage?.[key]!==stamp(g,period)
export function mark(g,i,key,period='round'){(g.players[i].usage??={})[key]=stamp(g,period)}
add('minh-thi-phan-re','focusValue',2,{stack:'replace'})
add('dexter-drake','focusLimit','Feitiço',{stack:'count'})
add('charlie-kane','focusLimit','Aliado',{stack:'count'})
add('bob-jenkins','focusLimit','Item',{stack:'count'})
add('Peter Sylvestre','hands',1)
add('Coragem de Veterano','Força',1)
add('Coragem de Veterano','Determinação',1)
add('Coragem de Veterano','Influência',-1)
add('Coragem de Veterano','Observação',-1)
add('Espírito Aventureiro','skill',1,{condition:'encounter'})
add('Policial de Arkham','Observação',1,{condition:'encounter'})
add('Gabriel','move',3,{stack:'max'})
add('Motocicleta','move',3,{stack:'max'})
add('mark-harrigan','repeatAttack',1,{})
add('Melodia Cativante','wardEngaged',1)
add('rex-murphy','immuneCondition',1)
export function modifier(g,i,key,base,items){
 items=items.filter(r=>!r.tradeLocked)
 const p=g.players[i],names=new Set([p.hero,...items.map(r=>r.name)])
 const effects=definitions.filter(e=>names.has(e.source))
 for(const r of items){
  if(r.extra)effects.push(effect(r.name,'actions',r.extra))
  if(r.focus)effects.push(effect(r.name,'focusLimit',r.focus))
 }
 for(const e of p.effects||[])if(e.until===stamp(g,e.duration))effects.push(e)
 for(const e of effects.filter(e=>e.trigger===key).sort((a,b)=>a.priority-b.priority)){
  if(e.condition==='encounter'&&g.phase!==2)continue
  if(e.stack==='count')base=items.filter(r=>r.type===e.result).length
  else if(e.stack==='max')base=Math.max(base,e.result)
  else if(e.stack==='replace')base=e.result
  else base+=e.result
 }
 return base
}

export function focusChoices(g,i,kit,people,{only,over=false,suffix=''}={}){
 const p=g.players[i],options=[],limit=kit.focusLimit(g,i)
 const max=1+Number(kit.has(g,i,'Superar Todas as Adversidades'))+Number(kit.has(g,i,'Miles Crown'))
 for(const key in people[p.hero].skills){
  if(only&&only!==key||p.focus.filter(k=>k===key).length>=max)continue
  if(over||p.focus.length<limit)options.push([key,'Concentrar · '+key+suffix])
  else for(const old of new Set(p.focus))options.push([key+'|'+old,old+' → '+key+suffix])
 }
 return options
}
// Eventos pessoais. Um grupo simultâneo conserva os efeitos ainda não resolvidos.
const responses=[]
function on(source,event,title,result,optional=true,extra={}){
 responses.push({...effect(source,event,result,{optional,...extra}),title})
}
on('Siga as Pistas','loot','Siga as Pistas','spawnClue')
on('Implacável','loot','Implacável','recover')
on('O Observador','passed','O Observador','watcher',true,{cost:'1 pista'})
on('Princípio Esotérico','districtClue','Princípio Esotérico','esoteric')
on('Método Científico','wardTest','Método Científico','scientific')
on('daniela-reyes','collect','Amor pelo Trabalho','focus')
on('agatha-crane','horror','Um Novo Campo de Pesquisa','research')
on('padre-mateo','damage','Sangue dos Mártires','loot',false)
on('kate-winthrop','analysed','Veja o Panorama Completo','manyFocus')
on('Descobertas Replicáveis','analysed','Descobertas Replicáveis','clueBoard',true,{condition:'two'})
on('Madrugar','analysed','Madrugar','early')
on('michael-mcglen','kill','Em Busca de Vingança','mindFocus',false)
on('mark-harrigan','start','Obstinado','mindFocus',true,{condition:'delayed'})
on('zoey-samaras','defeat','Graça de São Jorge','grace')
on('zoey-samaras','elite','Atender ao Chamado','bless',false)
on('preston-fairmont','start','Acostumado com o Conforto','comfort',true,{cost:'$1'})
on('Maldição Imortal','start','Maldição Imortal','action',true,{condition:'curse'})
on('norman-withers','ward','Nas Estrelas','analyse',true,{condition:'two',cost:'1 horror'})
on('rex-murphy','failed','Não Desista Nunca','focus',false)
on('rex-murphy-re','districtClue','Cavar Fundo','dig')
on('skids-otoole','one','Não Voltarei','over',true,{frequency:'round'})
on('stella-clark','distance','Rota de Entregas','focus',false)
on('stella-clark','first','A Trabalho','anywhere')
on('Antecipação','concentrated','Antecipação','clueFocus')
on('Vida de Privilégios','concentrated','Vida de Privilégios','double',true,{cost:'$1'})
on('peter-chamine-promocional','collect','Pechincha','shop')
on('peter-chamine','collect','Pechincha','shop')
on('bob-jenkins','start','Negociador','sellItem')
on('Campeão','defeat','Campeão','champion',false)
on('Violino de Patrice','collect','Violino de Patrice','violin',false)
on('Violão do Peter','collect','Violão do Peter','guitar')
on('patrice-hathaway','scenarioDoom','Pelos Olhos do Observador','over')
on('wendy-adams-re','observed','Esperteza das Ruas','move')
on('wendy-adams','evaded','Atalho · antes da ação extra','shortcut')
// `result` guarda o resultado do teste quando ele difere da quantidade aplicada.
export function emit(g,i,event,value=1,result=value,extra=[]){
 if(!g.auto||g.players[i].defeated)return
 const p=g.players[i]
 const batch=[...responses.filter(e=>e.trigger===event&&(e.source===p.hero||p.assets.includes(e.source)&&p.gear?.[e.source]?.tradeLockedRound!==g.round)&&
   (e.frequency==='always'||ready(g,i,e.title,e.frequency))&&
   (e.condition!=='two'||value>=2)&&(e.condition!=='delayed'||p.stats.Atraso>0)&&
   (e.condition!=='curse'||p.condition==='Amaldiçoado')),...extra]
 if(batch.length)(g.steps??=[]).push({type:'effects',i,batch,value,...(result!==value?{hits:result}:{})})
}
export function eventQueue({event,doom,kit,people,creatures,remove,draw,received,focus,restore,gainClue,analyse,sheetClue,check,cards,spots,locs}){
 function neighbors(g,i){
  const m=creatures.map(g),spot=g.players[i].spot
  return g.players.flatMap((p,j)=>!p.defeated&&sameNeighborhood(spot,p.spot,m)?[j]:[])
 }
 const response=(i,source,result,only)=>({type:'effects',i,batch:[{title:source,source,result,only,optional:true,frequency:'always'}]})
 function choices(g,t,e){
  const {i}=t,p=g.players[i],h=people[p.hero],s=p.stats,op=e.result
  if(e.cost==='$1'&&!funds(p))return []
  const options=[]
  if(op==='banish')for(const spot of creatures.unstable(g))options.push([spot,spot])
  if(op==='grim')options.push(['doom','Colocar 1 perdição'],['horror','Sofrer 1 horror'])
  if(op==='liturgy')g.players.forEach((q,j)=>{if(!q.defeated&&q.spot===e.spot)options.push([String(j),q.name+' · recuperar '+e.hits+' de vida e sanidade'])})
  if(op==='byakhee')options.push(['flight','Desengajar e mover até três espaços'])
  if(op==='push'){
   const c=creatures.monsters(g).find(x=>x.id===e.id)
   if(c)for(const x of creatures.map(g).adjacent[c.spot]||[])options.push([x,x])
  }
  if(op==='sellItem')for(const r of kit.list(g,i))if(r.type==='Item'&&!r.lender&&!r.tradeLocked&&r.name!=='Moedas Amaldiçoadas'&&r.tts!==992700&&r.tts!==993200)options.push([r.id,r.name+' · +$'+Math.max(2,(r.price||0)+1)])
  if(op==='champion'||op==='boxing')options.push(['life','Recuperar 1 vida'],['mind','Recuperar 1 sanidade'])
  if(op==='buyItem')for(const c of g.table)if(c.zone==='Vitrine'){
   const price=kit.definition(c.key).price+surcharge(g,i)
   if(price<=funds(p))options.push([c.id,cards[c.key].name+' · $'+price])
  }
  if(['focus','research','over','mindFocus','early','manyFocus','clueFocus','twice'].includes(op)){
   if(op==='manyFocus'&&!(t.hits??t.value)||op==='clueFocus'&&!kit.clues(g,i))return []
   options.push(...focusChoices(g,i,kit,people,{only:e.only,over:op==='over'||op==='twice',suffix:op==='research'?' e +1 espólio':''}))
  }
  if(op==='violin'&&neighbors(g,i).length)for(const k in h.skills)options.push([k,'Escolher '+k])
  if(op==='guitar'){
   const count=kit.skill(g,i,'Influência')
   if((t.targets?.length||0)<count)for(const j of neighbors(g,i)){
    if(!t.targets?.includes(j))options.push([String(j),'Convidar '+g.players[j].name+' · '+people[g.players[j].hero].name])
   }
  }
  if(op==='guitarChoice'){
   options.push(...focusChoices(g,i,kit,people))
   if(s.Sanidade<h.sanity)options.push(['mind','Recuperar 1 sanidade'])
  }
  if(op==='mindFocus'||op==='comfort')options.push(['mind','Recuperar 1 sanidade'])
  if(op==='grace'||op==='comfort')options.push(['life','Recuperar 1 vida'])
  if(op==='grace'&&g.tokens.some(t=>t.type==='Perdição'&&t.spot===p.spot))options.push(['remove','Retirar 1 perdição'])
  if(op==='esoteric')options.push(['esoteric','Colocar uma perdição aqui, receber uma pista e virar o talento'])
  if(op==='scientific'&&s.Pistas&&!p.used.includes('Analisar')&&!creatures.blocks(g,i))options.push(['scientific','Virar o talento e analisar como ação extra'])
  if(op==='spawnClue'&&s.Espólios)options.push(['spawnClue','Substituir o espólio por uma pista no mapa'])
  if(op==='recover'&&s.Espólios)options.push(['recover','Substituir o espólio por 1 vida e 1 sanidade'])
  if(op==='watcher'&&s.Pistas)options.push(['watcher','Gastar uma pista e descartar a condição'])
  if(op==='action')options.push(['action','Realizar uma ação extra'])
  if(op==='dig'&&p.condition!=='Amaldiçoado'&&!kit.has(g,i,'Benção Sombria'))options.push(['dig','Amaldiçoar-se e ganhar mais uma pista'])
  if(op==='double')options.push(['double','Concentrar novamente · '+t.value])
  if(op==='clueBoard')options.push(['clueBoard','+1 pista para o cenário'])
  if(op==='lead'){
   const spot=tyrants64Target(g,cards,creatures)
   if(spot)options.push(['lead','Descartar a pista e criar uma rota em '+spot],['sheet','Colocar a pista na ficha do cenário'])
  }
  if(['early','analyse'].includes(op)&&s.Pistas)options.push(['analyse','Analisar 1 pista'])
  if(op==='shop')for(const c of g.table)if(c.zone==='Vitrine'&&kit.definition(c.key)?.price+surcharge(g,i)<=2)options.push([c.id,cards[c.key].name])
  if(op==='anywhere'){const m=creatures.map(g);for(const x of Object.keys(m.spots))if(m.spots[x][2]!=='futuro'&&creatures.isSpace(x,g)&&x!==creatures.closedSpot(g))options.push([x,x])}
  if(['move','shortcut'].includes(op))for(const m of creatures.moves(g,i,op==='move'?1:2))options.push([m.spot,m.spot])
  return options
 }
 function step(g,t,ask){
  const {i,batch}=t,p=g.players[i]
  // Reações de coleta de effects.js sem opções saem antes da escolha; itens de reactions.js já chegam validados.
  if(!t.chosen&&t.answer===undefined&&batch.length>1&&batch.every(e=>e.trigger==='collect')){
   for(let j=batch.length-1;j>=0;j--)if(!['bellhop','reaction','docent'].includes(batch[j].result)&&!choices(g,t,batch[j]).length)batch.splice(j,1)
  }
  if(p.defeated)for(const e of [...batch,...(t.chosen?[t.chosen]:[])])if(e.result==='lead')sheetClue(g,i)
  if(!batch.length&&!t.chosen||p.defeated)return
  const prompt=(title,options)=>ask(g,t,{type:'pick',seat:i,personal:true,title,options})
  if(batch.length>1&&!t.chosen){
   if(t.answer===undefined)return prompt('Escolha o próximo efeito',batch.map((e,j)=>[String(j),e.title]))
   t.chosen=batch.splice(+t.answer,1)[0];delete t.answer
  }
  const e=t.chosen||batch.shift(),op=e.result
  t.chosen=e
  if(op==='loot'){p.stats.Espólios++;recordAbilityUse(g,i,e.source||e.title,'Habilidade',{pub:true})}
  else if(op==='bless'){condition(p,'Abençoado',kit.has(g,i,'Benção Sombria'),kit.health(g,i));recordAbilityUse(g,i,e.source||e.title,'Habilidade',{pub:true})}
  else if(op==='bellhop'){p.stats.Dinheiro+=p.focus.length;recordAbilityUse(g,i,e.source||e.title,'Aliado',{pub:false,ability:false})}
  else if(op==='reaction'){
   delete t.chosen;delete t.answer
   if(batch.length)g.steps.unshift(t)
   g.steps.unshift(e.step);return
  }else if(op==='docent'){
   delete t.chosen;delete t.answer
   if(batch.length)g.steps.unshift(t)
   const m=creatures.map(g)
   const docentSteps=g.players.flatMap((q,j)=>!q.defeated&&(p.spot===q.spot||sameNeighborhood(p.spot,q.spot,m))?[{type:'response',i:j,id:43600,owner:e.owner}]:[])
   g.steps.unshift(...docentSteps);return
  }else{
   const options=choices(g,t,e)
   if(options.length&&t.answer===undefined){
    if(e.optional)options.push(['',op==='guitar'&&t.targets?.length?'Concluir seleção':'Passar'])
    const extra=op==='guitar'?' · '+(t.targets?.length||0)+'/'+kit.skill(g,i,'Influência')+' escolhidos':e.only?' · '+e.only:''
    return prompt(e.title+extra+(e.cost?' · '+e.cost:''),options)
   }
   const key=t.answer
   // Sem vizinhança livre para a rota, a pista segue para a ficha.
   if(op==='lead'&&!options.length)sheetClue(g,i)
   if(op==='champion')p.stats.Dinheiro++
   if(op==='guitar'){
    if(key){
     ;(t.targets??=[]).push(Number(key))
     delete t.answer
     if(choices(g,t,e).length){g.steps.unshift(t);return}
    }
    // Todas as pessoas são escolhidas antes de aplicar a primeira recuperação.
    if((t.targets||[]).length&&p.assets.includes(e.source)){(p.gear??={})[e.source]={...(p.gear[e.source]||{}),usedPhase:stamp(g,'phase')}}
    const responses=(t.targets||[]).map(j=>response(j,e.title,'guitarChoice'))
    delete t.targets;delete t.answer;delete t.chosen
    if(batch.length)g.steps.unshift(t)
    g.steps.unshift(...responses);return
   }
   if(key){
    check(options.some(([v])=>v===key))
    const label=e.source||e.title
    if(label&&!label.startsWith('Carta '))recordAbilityUse(g,i,label,p.assets.includes(e.source)?'Talento':'Habilidade',{pub:true,ability:!p.assets.includes(e.source)})
    if(e.frequency!=='always')mark(g,i,e.title,e.frequency)
    if(p.assets.includes(e.source)){(p.gear??={})[e.source]={...(p.gear[e.source]||{}),usedPhase:stamp(g,'phase')}}
    if(e.cost==='$1')spendCash(p,1)
    if(op==='violin'){
     if(batch.length){delete t.chosen;delete t.answer;g.steps.unshift(t)}
     g.steps.unshift(...neighbors(g,i).map(j=>response(j,e.title,'focus',key)))
     return
    }
    if(e.title==='Obstinado'){
     const portrait=kit.list(g,i,false).find(r=>r.tts===710600&&r.horror>0)
     if(portrait)kit.state(g,i,portrait).horror=Math.max(0,portrait.horror-1)
    }
    if(key==='mind'||key==='life')restore(g,i,key==='mind'?'Sanidade':'Vida')
    else if(key==='spawnClue'){p.stats.Espólios--;event(g,'clue')}
    else if(key==='recover'){p.stats.Espólios--;restore(g,i,'Vida');restore(g,i,'Sanidade')}
    else if(key==='watcher'){p.stats.Pistas--;p.assets=p.assets.filter(n=>n!=='O Observador')}
    else if(key==='esoteric'){doom(g,p.spot);gainClue(g,i);p.assets[p.assets.indexOf('Princípio Esotérico')]='Método Científico'}
    else if(key==='scientific'){
     p.assets[p.assets.indexOf('Método Científico')]='Princípio Esotérico'
     if(p.stats.Atraso){p.stats.Atraso=0;p.wasDelayed=false;g.log.push({i,text:e.title+' · levantou e pulou a ação extra'})}
     else g.bonusAction={seat:i,name:'Analisar',source:e.title}
    }
    else if(key==='action')grant(g,i,e.source,'actions',1)
    else if(key==='remove')remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===p.spot))
    else if(key==='double')p.focus.push(t.value)
    else if(key==='dig'){condition(p,'Amaldiçoado');gainClue(g,i)}
    else if(key==='clueBoard')g.track.Pistas++
    else if(key==='analyse'){
     // Nas Estrelas: a pista só é analisada depois do horror.
     if(op==='analyse')g.steps.unshift({type:'harm',i,damage:0,horror:1,source:e.title},{type:'paid',op:'analyse',i,title:e.title})
     else analyse(g,i)
    }else if(key==='lead')g.log.push({i,text:onTyrants64Analyse(g,cards,creatures)})
    else if(key==='sheet')sheetClue(g,i)
    else if(op==='liturgy'){
     restore(g,Number(key),'Vida',e.hits);restore(g,Number(key),'Sanidade',e.hits)
    }else if(op==='byakhee'){
     const free=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked)
     for(const c of free)creatures.setState(c)
     const spaces=[p.spot,...creatures.moves(g,i,3).map(m=>m.spot)]
     g.steps.unshift({type:'pickMove',i,title:'Byakhee Ágil · destino',range:3,spaces},...free.map(c=>({type:'engage',id:c.id})))
    }else if(op==='grim'){
     if(key==='doom')doom(g,p.spot)
     else creatures.queue(g,{type:'harm',i,damage:0,horror:1,source:e.title})
    }else if(op==='push'){
     const c=creatures.monsters(g).find(x=>x.id===e.id)
     if(c)c.spot=key
    }else if(op==='banish'){
     const c=creatures.monsters(g).find(x=>x.id===e.id)
     if(c){creatures.setState(c);c.spot=key;creatures.engage(g,c)}
    }else if(op==='sellItem'){
     const r=kit.list(g,i).find(r=>r.id===key)
     p.stats.Dinheiro+=Math.max(2,(r.price||0)+1);kit.discard(g,i,r)
    }else if(op==='shop'||op==='buyItem'){
     if(op==='buyItem')spendCash(p,kit.definition(g.table.find(x=>x.id===key).key).price+surcharge(g,i))
     const c=g.table.find(x=>x.id===key);c.owner=i;c.zone='Mão';received(g,c)
     if(g.piles.itens.length)draw(g,'itens',i,'Vitrine')
    }else if(['anywhere','move','shortcut'].includes(op))creatures.relocate(g,i,key)
    else{
     const [k,drop]=key.split('|')
     focus(g,i,{key:k,drop},['over','twice'].includes(op))
     if(op==='twice')p.focus.push(k)
     if(op==='research')p.stats.Espólios++
     if(['manyFocus','clueFocus'].includes(op)){
      t.left??=op==='manyFocus'?t.hits??t.value:kit.clues(g,i)
      if(--t.left>0)batch.unshift(e)
     }
    }
   }
  }
  delete t.chosen;delete t.answer
  if(batch.length)g.steps.unshift(t)
 }
 return step
}
export function champion(p,up){
 const index=p.assets.indexOf(up?'Derrotado':'Campeão')
 if(index!==-1)p.assets[index]=up?'Campeão':'Derrotado'
 p.mood=up?'Motivado':'Fatigado'
}
export function condition(p,name,immune=false,maxHealth=7){
 if(name==='Motivado'||name==='Fatigado'){
  if(name==='Fatigado'||p.mood!=='Fatigado')p.mood=name
  return
 }
 if(immune){p.condition=null;return}
 if(p.hero==='nathaniel-cho'){
  if(name==='Abençoado'){
   if(p.assets.includes('Derrotado'))champion(p,true)
   else if(p.assets.includes('Campeão')){
    p.stats.Vida=Math.min(maxHealth,p.stats.Vida+3);p.stats.Sanidade=Math.min(5,p.stats.Sanidade+3)
   }
  }else if(p.assets.includes('Campeão'))champion(p,false)
  return
 }
 if(name==='Abençoado'&&p.assets?.includes('Moedas Amaldiçoadas')){p.stats.Dinheiro+=5;return}
 if(p.hero==='rex-murphy')return
 p.condition=p.condition&&p.condition!==name?null:name
}
