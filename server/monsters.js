import {funds} from './funds.js'
import {randomInt} from './random.js'
import {world} from './library.js'
import {ready as availableUse} from './effects.js'
// Valores conferidos nas duas faces das dez cartas distintas do baralho do cenário.
// A ordem das cópias, o GUID e a arte continuam vindo do save privado.
const profiles = {
 // vida, ataque, evasão, dano, horror, espólio, velocidade, presa, aparecimento
 952300: [2,-2,-2,2,2,1,'direto','+Observação','perdição'],
 952500: [3,-1,-1,1,1,1,'direto','-Determinação','instável'],
 953000: [4,-1,-2,2,1,1,'direto','+Espólios','perdição'],
 952400: [3, 0,-1,1,1,1,3,'-Observação','perdição'],
 955100: [1, 0, 0,1,0,0,2,'+Influência','instável'],
 954500: [1, 0, 1,0,1,0,0,null,'líder'],
 954700: [1, 0,-1,1,0,0,2,'-Força','perdição'],
 952900: [2,-1,-1,1,1,0,0,null,'perdição'],
 953600: [3, 0,-2,0,1,1,2,'-Influência','instável'],
 954100: [4,-1,-2,1,2,1,2,'+Pistas','presa']
}
export function vitality(base,elite,count,other=0,damage=0){
 const hp=Math.max(1,base+elite*count+other)
 return {base,elite,count,other,hp,remaining:Math.max(0,hp-damage)}
}
const destinations={maior_perdicao:'perdição',espaco_instavel:'instável',rua_mais_proxima_lider:'líder',rua_mais_proxima_presa:'presa',especifico_cenario:'cenário'}
const priorities={maior_dinheiro:'+Dinheiro',menos_dano:'-Dano',maior_dano:'+Dano',mais_itens:'+Item',mais_feiticos:'+Feitiço',mais_aliados:'+Aliado',mais_pistas:'+Pistas',mais_espolios:'+Espólios'}
for(const skill of ['Força','Determinação','Conhecimento','Observação','Influência']){
 const key=skill.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 priorities['maior_'+key]='+'+skill;priorities['menor_'+key]='-'+skill
}
// Não altera a composição de Azathoth. As duas faces que são aliados ou
// condições conservam sua forma e não são interpretadas como inimigos de vida 0.
export function monsterSpec(tts,count,other=0,damage=0){
 const m=world.monstros[tts]
 if(!m)return null
 const k=m.palavras_chave,a=m.ativacao
 return {form:m.forma_face,...(m.forma_face==='monstro'?vitality(m.vida_base,m.elite,count,other,damage):{san:m.sanidade_aliado}),
  attack:m.ataque_mod,attackSkill:m.ataque_proficiencia,evade:m.evasao_mod,evadeSkill:m.evasao_proficiencia,damage:m.dano,horror:m.horror,
  loot:Number(m.espolio),speed:m.movimento_direto?'direto':m.movimento,prey:priorities[a.presa]||null,spawn:destinations[m.aparecimento],
  elusive:k.includes('elusivo'),observer:k.includes('observador'),patrol:a.tipo==='patrulheiro',patrolDestination:a.destino_patrulha,
  human:m.atributos_lista.includes('Humano'),cultist:m.atributos_lista.includes('Cultista'),keywords:k,
  effects:m.habilidades.map(h=>h.aviso),rewards:m.habilidades.map(h=>h.tipo)}
}
export function creatures({people,adjacent,spots,locs},cards,doom,initial,kit){
 const streets=Object.keys(adjacent).filter(s=>spots[s][2]==='ruas')
 const places=Object.values(locs).flat()
 const monsters=g=>g.table.filter(c=>c.zone==='Mapa'&&(c.conditionMonster||cards[c.key].deck==='monstros'))
 const has=(c,key)=>!!world.monstros[cards[c.key].tts]?.palavras_chave.includes(key)
 const huge=c=>has(c,'enorme')
 const engaged=(g,i)=>monsters(g).filter(c=>huge(c)?c.spot===g.players[i].spot&&!g.players[i].defeated&&!c.evaded?.includes(i):c.engaged===i)
 function evade(g,c,i){
  setState(c,null,true)
  if(huge(c)||has(c,'implacavel'))(c.evaded??=[]).push(i)
 }
 function reengage(g,i){
  for(const c of monsters(g))if(c.evaded?.includes(i)){
   c.evaded=c.evaded.filter(j=>j!==i)
   if(!huge(c)&&c.spot===g.players[i].spot&&ready(c))setState(c,i)
  }
 }
 function mostDoom(g,spaces=places){
  const count=s=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===s).length
  const max=Math.max(...spaces.map(count))
  return spaces.filter(s=>count(s)===max)
 }
 const blocks=(g,i)=>engaged(g,i).some(c=>!info(g,c).observer)
 const unstable=g=>[...new Set(cards[g.discards.eventos.at(-1)]?.doom||[initial])]
 function info(g,c){
  const k=cards[c.key].tts
  if(c.conditionMonster){
   const m=world.condicoes[k].lados.Face.monstro
   return {...vitality(m.vida_base,m.elite,g.initialCount??g.players.length,0,c.damage),
    attack:m.ataque_mod,evade:m.evasao_mod,damage:m.dano,horror:m.horror,loot:0,speed:0,
    human:m.subtipo==='Humano',observer:!!m.sem_desengajar,locked:!!m.sem_desengajar}
  }
  if(k===707100)return {...vitality(1,0,g.players.length),attack:0,evade:0,damage:0,horror:0,loot:0,speed:0,elusive:true}
  const compiled=monsterSpec(k,g.initialCount??g.players.length,c.hpModifier||0,c.damage)
  if(compiled)return {...compiled,concealed:!!cards[c.key].hidden&&ready(c)}
  const [hp,attack,evade,damage,horror,loot,speed,prey,spawn]=profiles[k]
  return {...vitality(hp,cards[c.key].elite??(k===952300?1:0),g.initialCount??g.players.length,c.hpModifier||0,c.damage),attack,evade,damage,horror,loot,speed,prey,spawn,
   elusive:k===954500,observer:k===953600,patrol:k===955100,human:world.monstros[k]?.atributos_lista.includes('Humano')??/cultista/i.test(cards[c.key].name),cultist:/cultista/i.test(cards[c.key].name)}
 }
 // A busca em largura também serve para projetar os destinos na ficha do jogador.
 function routes(start,blocked=()=>false){
  const paths=new Map([[start,[]]])
  for(const [here,path] of paths){
   if(path.length&&blocked(here))continue
   for(const next of adjacent[here]||[])if(!paths.has(next))paths.set(next,[...path,next])
  }
  return paths
 }
 const closedSpot=g=>g.table.some(c=>c.zone==='Códice'&&cards[c.key].name==='7'&&c.side==='front')&&g.epicenter
 function travelMap(g,i,range,{origin,ignoreMonsters}={}){
  const p=g.players[i],free=range??kit.mod(g,i,'move',2),limit=range??free+2
  const barrier=closedSpot(g)
  const unobserved=ignoreMonsters||kit.has(g,i,'Manto Esfarrapado')||kit.has(g,i,'Discreta')||kit.mod(g,i,'hidden')
  const chuck=range==null&&kit.has(g,i,'Chuck Fergus'),map=kit.has(g,i,'Mapa de Arkham')
  const stop=s=>s===barrier||!unobserved&&!chuck&&!(map&&streets.includes(s))&&monsters(g).some(c=>c.spot===s&&ready(c)&&!info(g,c).elusive&&!info(g,c).observer)
  return {free,limit,barrier,safe:routes(origin??p.spot,stop),all:routes(origin??p.spot)}
 }
 function journey(g,i,spot,range,options,map=travelMap(g,i,range,options)){
  const p=g.players[i],{free,limit,barrier}=map
  const safe=map.safe.get(spot)
  const path=safe||map.all.get(spot)||[]
  const issues=[]
  if(spot===barrier)issues.push('A ficha vermelha está protegida pela barreira. Resolva o ritual da carta 6.')
  if(!path.length)issues.push('O Futuro exige a passagem pelo epicentro da carta 8.')
  else if(!safe)issues.push('A rota atravessa uma barreira ou um monstro preparado que interrompe o movimento.')
  if(path.length>limit)issues.push('São '+path.length+' espaços. O alcance máximo é '+limit+'.')
  const cost=range==null?Math.min(2,Math.max(0,path.length-free)):0
  if(cost>funds(p))issues.push('Falta dinheiro. O percurso custa $'+cost+' e você tem $'+funds(p)+'.')
  return {spot,path,cost,issues}
 }
 function moves(g,i,range,options){
  const p=g.players[i]
  if(p.defeated||blocks(g,i)||!adjacent[p.spot])return []
  const map=travelMap(g,i,range,options)
  return [...map.safe.keys()].slice(1).map(spot=>journey(g,i,spot,range,options,map)).filter(m=>!m.issues.length)
 }
 const ready=c=>c.engaged==null&&!c.exhausted
 const displayName=c=>cards[c.key].hidden&&!c.converted&&ready(c)?cards[c.key].backName:cards[c.key].name
 function targets(g,c,at){
  const {prey}=info(g,c)
  const candidates=g.players.map((p,i)=>({p,i})).filter(({p,i})=>!kit.has(g,i,'Manto Esfarrapado')&&!kit.mod(g,i,'hidden')&&!p.defeated&&p.stats.Vida&&p.stats.Sanidade&&(!at||p.spot===at&&!(streets.includes(at)&&kit.has(g,i,'Mapa de Arkham'))))
  if(!prey)return candidates
  const key=prey.slice(1),sign=prey[0]==='+'?1:-1
  const value=({p,i})=>sign*(key==='Dano'?kit.health(g,i)-p.stats.Vida:['Item','Feitiço','Aliado'].includes(key)?kit.list(g,i).filter(r=>r.type===key).length:p.stats[key]??kit.skill(g,i,key))
  const best=Math.max(...candidates.map(value))
  return candidates.filter(x=>value(x)===best)
 }
 function setState(c,engaged=null,exhausted=false){
  if(c.engaged!==engaged)delete c.entered
  if(huge(c)){c.engaged=null;c.exhausted=false;c.side='back';return}
  if(exhausted&&cards[c.key].hidden&&ready(c))return
  if(has(c,'implacavel'))exhausted=false
  if(c.conditionMonster&&cards[c.key].tts===51800&&engaged!==c.engaged)return
  c.engaged=engaged;c.exhausted=exhausted;c.side=ready(c)?'back':'front'
 }
 function autoEngage(g,c,i){
  setState(c,i)
  if(cards[c.key].reserve)(g.steps??=[]).unshift({type:'onEngage',id:c.id})
  const tommy=g.players.findIndex((p,j)=>p.hero==='tommy-muldoon'&&!p.defeated&&j!==i&&p.spot===c.spot)
  if(tommy>=0)(g.steps??=[]).unshift({type:'intercept',i:tommy,target:i,id:c.id})
 }
 function engage(g,c){
  if(huge(c))return
  if(!ready(c)||info(g,c).elusive)return
  if(g.players.some((p,i)=>p.spot===c.spot&&kit.has(g,i,'Discreta')))return
  const available=targets(g,c,c.spot)
  if(available.length===1)autoEngage(g,c,available[0].i)
  if(available.length>1)queue(g,{type:'engage',id:c.id})
 }
 function relocate(g,i,spot){
  g.players[i].spot=spot
  for(const c of engaged(g,i))if(!huge(c))c.spot=spot
  if(g.auto)for(const c of monsters(g))if(c.spot===spot)engage(g,c)
 }
 function nearest(start,ends){
  for(const [spot,path] of routes(start))if(ends.includes(spot))return {spot,path}
 }
 function closestStreets(start){
  const paths=routes(start)
  const dist=s=>paths.get(s)?.length??Infinity
  const best=Math.min(...streets.map(dist))
  return streets.filter(s=>dist(s)===best)
 }
 function queue(g,...tasks){(g.steps??=[]).push(...tasks)}
 function spawn(g,c){c.spot=null;queue(g,{type:'spawn',id:c.id})}
 function drag(g,i,c){
  const origin=g.players[i].spot,dist=routes(origin)
  const dest=unstable(g).filter(s=>dist.has(s))
  const min=Math.min(...dest.map(s=>dist.get(s).length))
  const choices=new Set()
  for(const d of dest.filter(s=>dist.get(s).length===min)){
   const paths=routes(d)
   for(const s of adjacent[origin]||[])if(paths.get(s)?.length===min-1&&s!==closedSpot(g))choices.add(s)
  }
  for(const x of engaged(g,i))if(c!==x&&!info(g,x).locked){setState(x);queue(g,{type:'engage',id:x.id})}
  if(choices.size===1)relocate(g,i,[...choices][0])
  if(choices.size>1)g.steps.unshift({type:'pickMove',i,title:'Serviçal do Abismo · um espaço em direção ao instável',spaces:[...choices]})
 }
 function phase(g){
  g.monsterReport=''
  queue(g,{type:'order',ids:monsters(g).filter(c=>ready(c)&&(!huge(c)||!g.players.some(p=>!p.defeated&&p.spot===c.spot))).map(c=>c.id)},{type:'attacks'},{type:'prepare'})
  return 'Ativação dos monstros'
 }
 function reckon(g){
  const cultists=monsters(g).filter(c=>info(g,c).cultist)
  for(const c of cultists)queue(g,{type:'doom',spot:c.spot,id:c.id})
  return cultists.length?'Perdição dos cultistas · '+cultists.length:'Nenhum cultista no mapa'
 }
 function report(g,line){
  g.monsterReport=[g.monsterReport,line].filter(Boolean).join(' · ')
 }
 function stalk(g,c,choose,label,prepend){
  const e=world.monstros[cards[c.key].tts]?.ativacao.espreitador_efeito
  const kind=e?.tipo|| (info(g,c).elusive?'perdicao_adjacente':'perdicao_este_espaco')
  const n=e?.quantidade||1,spot=c.spot
  const living=g.players.flatMap((p,i)=>p.defeated?[]:[i])
  const harm=(i,damage,horror)=>({type:'harm',source:label(c),i,damage,horror})
  if(kind.startsWith('perdicao_')){
   const spaces={perdicao_adjacente:adjacent[spot],perdicao_adjacente_mais_perdicao:mostDoom(g,adjacent[spot]),
    perdicao_este_espaco:[spot],perdicao_espaco_instavel:unstable(g),perdicao_espaco_fixo:[e?.espaco]}[kind]
   if(!spaces?.length||!adjacent[spaces[0]])return report(g,label(c)+' · local fora do mapa de Azathoth')
   const dest=choose('Colocar perdição',spaces)
   prepend({type:'doom',spot:dest,id:c.id})
   report(g,label(c)+' · perdição em '+dest)
   return
  }
  if(kind==='mover_perdicao_para_cenario')prepend({type:'shiftDoom',spot})
  if(kind==='devolver_ficha_monstro_mito'){
   const j=g.drawn.indexOf(1)
   if(j>=0)g.bag.splice(randomInt(g.bag.length+1),0,g.drawn.splice(j,1)[0])
  }
  if(kind==='lider_compra_mito')prepend(...Array.from({length:n},()=>({type:'extraMyth',i:g.leader})))
  if(kind.startsWith('mais_proximo_')&&living.length){
   const map=routes(spot),distance=i=>map.get(g.players[i].spot)?.length??Infinity
   const best=Math.min(...living.map(distance))
   const i=choose('Investigador mais próximo',living.filter(i=>distance(i)===best).map(i=>[i,g.players[i].name]))
   if(kind==='mais_proximo_atrasado')g.players[i].stats.Atraso=1
   else prepend(harm(i,0,n))
  }
  if(kind==='cada_investigador_descarta_concentracao')prepend(...living.map(i=>({type:'dropFocus',title:label(c),i})))
  if(kind==='cada_investigador_dano'||kind==='cada_investigador_horror')prepend(...living.map(i=>harm(i,kind.endsWith('dano')?n:0,kind.endsWith('horror')?n:0)))
  if(kind==='vizinhanca_dano')prepend(...living.filter(i=>spot===g.players[i].spot||!streets.includes(spot)&&spots[spot][2]===spots[g.players[i].spot][2]).map(i=>harm(i,n,0)))
  report(g,label(c)+' · '+e.texto)
 }
 // Cada passo contém IDs e valores simples para persistência no SQLite.
 // Uma escolha pendente nunca refaz compras, rolagens ou passos anteriores.
 function step(g,t,pick){
  const all=monsters(g),c=all.find(x=>x.id===t.id)
  const label=x=>cards[x.key].hidden&&ready(x)?cards[x.key].backName:x.name||cards[x.key].name.split(' - ')[0]
  const choose=(title,options)=>pick((c?label(c)+' · ':'')+title,options)
  const prepend=(...tasks)=>g.steps.unshift(...tasks)
  const at=(c,spot)=>{c.spot=spot;if(t.exhausted)setState(c,null,true);else prepend({type:'engage',id:c.id,forced:t.forced})}
  if(t.type==='doom'){
   const s=streets.includes(t.spot)?choose('Perdição adjacente',adjacent[t.spot]):t.spot
   doom(g,s);return
  }
  if(t.type==='order'){
   const left=t.ids.map(id=>all.find(x=>x.id===id)).filter(x=>x&&ready(x))
   if(!left.length)return
   const id=choose('Qual monstro ativar agora?',left.map(x=>[x.id,label(x)+' · '+x.spot]))
   prepend({type:'activate',id},{type:'order',ids:t.ids.filter(k=>k!==id)})
   return
  }
  if(t.type==='attacks'){
   const attacks=[]
   for(let n=0;n<g.players.length;n++){
    const i=(g.leader+n)%g.players.length
    for(const x of engaged(g,i))attacks.push({type:'attack',id:x.id,i})
   }
   prepend(...attacks);return
  }
  if(t.type==='prepare'){
   for(const x of all)if(x.exhausted&&x.net==null){setState(x);prepend({type:'engage',id:x.id})}
   if(!g.monsterReport)report(g,'Ativação concluída sem ataques')
   return
  }
  if(!c)return
  const m=info(g,c)
  if(t.type==='engage'){
   if(huge(c)||!ready(c)||m.elusive||g.players.some((p,i)=>p.spot===c.spot&&kit.has(g,i,'Discreta')))return
   const available=targets(g,c,c.spot)
   if(available.length){
    const i=t.forced!=null&&g.players[t.forced]?.spot===c.spot?t.forced:choose('Engajar em '+c.spot,available.map(({p,i})=>[i,p.name]))
    autoEngage(g,c,i)
   }
  }else if(t.type==='attack'){
   if(!engaged(g,t.i).includes(c)||g.players[t.i].defeated)return
   prepend({type:'harm',i:t.i,id:c.id,source:label(c),damage:m.damage,horror:m.horror,attack:true})
  }else if(t.type==='spawn'){
   let options
   if(m.spawn==='perdição'){
    const count=s=>g.tokens.filter(t=>t.spot===s&&t.type==='Perdição').length
    const max=Math.max(...places.map(count))
    options=places.filter(s=>count(s)===max)
   }else if(m.spawn==='instável')options=unstable(g)
   else{
    const possible=m.spawn==='líder'?[g.players[g.leader]]:targets(g,c).map(x=>x.p)
    options=[...new Set((possible.length?possible:[{spot:initial}]).flatMap(p=>closestStreets(p.spot)))]
   }
   const dest=choose('Aparecimento · '+m.spawn,options)
   at(c,dest)
   if(t.myth)g.mythDetail=label(c)+' · '+dest
   g.log.push({i:g.turn,text:label(c)+' apareceu em '+dest})
  }else if(t.type==='activate'){
   if(!ready(c)||huge(c)&&g.players.some(p=>p.spot===c.spot&&!p.defeated))return
   if(c.bribed===g.round)return
   if(t.lure!=null){
    prepend({type:'walk',id:c.id,dest:g.players[t.lure].spot,left:2})
    return
   }
   const silas=g.players.findIndex((p,i)=>!p.defeated&&people[p.hero].identity==='silas-marsh'&&availableUse(g,i,'Sangue Maculado'))
   if(m.prey&&silas>=0&&!t.checked){
    prepend({type:'prey',i:silas,id:c.id},{...t,checked:true});return
   }
   if(t.forced!=null&&g.players[t.forced]?.spot===c.spot){autoEngage(g,c,t.forced);return}
   if(!m.elusive&&targets(g,c,c.spot).length){prepend({type:'engage',id:c.id});return}
   if(!m.speed)return stalk(g,c,choose,label,prepend)
   const options=t.forced!=null?[g.players[t.forced].spot]:m.patrol?m.patrolDestination==='maior_perdicao'?mostDoom(g):unstable(g):[...new Set(targets(g,c).map(x=>x.p.spot))]
   const distances=routes(c.spot)
   const distance=s=>distances.get(s)?.length??Infinity
   const min=Math.min(...options.map(distance))
   if(!options.length||(!Number.isFinite(min)&&m.speed!=='direto'))return
   const dest=choose('Destino em empate',options.filter(s=>distance(s)===min))
   if(m.speed==='direto'){at(c,dest);report(g,label(c)+' → '+dest)}
   else prepend({type:'walk',id:c.id,dest,left:m.speed,forced:t.forced})
  }else if(t.type==='walk'){
   if(!ready(c)||!t.left||c.spot===t.dest||!t.pursuit&&huge(c)&&g.players.some(p=>!p.defeated&&p.spot===c.spot))return
   const paths=routes(t.dest),len=paths.get(c.spot)?.length
   const options=adjacent[c.spot]?.filter(s=>paths.get(s)?.length===len-1)
   if(!options?.length)return
   const dest=choose('Caminho até '+t.dest,options)
   prepend({...t,left:t.left-1})
   if(t.pursuit&&t.left>1&&dest!==t.dest)c.spot=dest
   else at(c,dest)
   report(g,label(c)+' → '+dest)
  }
 }
 return {displayName,evade,reengage,mostDoom,drag,adjacent,closedSpot,isSpace:s=>!!adjacent[s],monsters,engaged,blocks,unstable,info,moves,journey,relocate,engage,setState,spawn,phase,reckon,closestStreets,queue,step,report}
}
