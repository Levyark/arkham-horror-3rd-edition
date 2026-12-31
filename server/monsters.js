import {funds} from './funds.js'
import {randomInt} from './random.js'
import {world} from './library.js'
import {ready as availableUse} from './effects.js'
import {mapOf,openScars,sameNeighborhood} from './scenario.js'
import {EPIC_TTS,OBANNION_TTS,SHELDON_TTS,SERVITOR_TTS,ABERRATION_TTS,FORMLESS_TTS,SPIRIT_TTS,LODGE_TTS,DEEP_ONE_TTS,MOON_BEAST_TTS,THRALL_TTS} from './scenarios-data.js'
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
 952900: [2,-1,-1,1,0,0,0,null,'perdição'],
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
export function epicSpec(tts,g,damage=0,cards=null){
 const count=g.initialCount??g.players.length
 const markers=g.scenarioMarkers||0
 if(tts===EPIC_TTS[19]){
  return {...vitality(8,4,count,-2*markers,damage),attack:-2,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:3,horror:3,loot:1,speed:1,prey:'mais_proximo',spawn:'cenário',epic:true,huge:true,
   keywords:['enorme','épico'],effects:['Enorme · caçador em direção ao investigador mais próximo. Ao atacar, pode gastar pistas da ficha do cenário para causar dano extra igual.']}
 }
 if(tts===EPIC_TTS[28]){
  const scars=openScars(g).length
  return {...vitality(2,2,count,3*scars,damage),attack:0,attackSkill:'Força',evade:0,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,stalker:'perdicao_este_espaco',
   keywords:['espreitador','épico'],effects:['Vida +3 por cicatriz aberta ('+scars+'). Após desengajar deste monstro, coloque 1 perdição no seu espaço.']}
 }
 if(tts===EPIC_TTS[39]){
  return {...vitality(4,2,count,0,damage),attack:-2,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'cada_investigador_horror',
   keywords:['enorme','espreitador','épico'],effects:['Enorme, Espreitador — Cada investigador sofre 1 horror.']}
 }
 if(tts===EPIC_TTS[40]){
  return {...vitality(8,4,count,-3*markers,damage),attack:-3,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:3,horror:3,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'cada_investigador_horror',
   keywords:['enorme','espreitador','épico'],effects:['Enorme, Espreitador — Cada investigador sofre 1 horror. Vida −3 por vínculo cortado ('+markers+').']}
 }
 if(tts===EPIC_TTS[60]){
  return {...vitality(8,4,count,0,damage),attack:-3,attackSkill:'Força',evade:0,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'devolver_ficha_explosao_mito',
   keywords:['enorme','espreitador','épico'],effects:['Enorme, Espreitador — Devolva uma ficha de Explosão de portais para o repositório do mito. Após atacar, fique atrasado a menos que sofra 1 horror extra.']}
 }
 if(tts===EPIC_TTS[74]){
  return {...vitality(4,3,count,0,damage),attack:-1,attackSkill:'Força',evade:0,evadeSkill:'Observação',
   damage:1,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'curar_abissais',
   keywords:['enorme','retaliar','épico'],effects:['Enorme, Retaliador — Espreitador: cada Abissal recupera 2 de vida. Após desengajar, faz aparecer 1 monstro neste espaço.']}
 }
 if(tts===EPIC_TTS[75]){
  return {...vitality(4,3,count,0,damage),attack:-1,attackSkill:'Força',evade:0,evadeSkill:'Observação',
   damage:1,horror:2,loot:1,speed:1,prey:'+Conhecimento',spawn:'cenário',epic:true,huge:true,
   keywords:['enorme','perseguidor','épico'],effects:['Enorme, Perseguidor — Caçador (+Conhecimento). Ao engajar, teste Determinação ou sofra 1 dano e 1 horror.']}
 }
 if(tts===EPIC_TTS[89]){
  const blank=!!(cards&&g.table?.some(x=>x.zone==='Códice'&&cards[x.key]?.name==='83'&&x.side==='front'))
  return {...vitality(4,4,count,0,damage),attack:-2,attackSkill:'Força',evade:0,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:!blank,blanked:blank,stalker:'perdicao_espaco_e_instavel',
   keywords:blank?['épico']:['enorme','épico'],effects:blank?['Texto em branco enquanto #83 (frente) estiver no códice.']:['Enorme, Espreitador — Coloque 1 perdição aqui e 1 no espaço instável. Ao causar dano, sofra 1 horror ou cause 1 dano a outro investigador aqui.']}
 }
 if(tts===EPIC_TTS[104]){
  return {...vitality(4,2,count,0,damage),attack:-1,attackSkill:'Força',evade:-2,evadeSkill:'Observação',
   damage:1,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,stalker:'espalhar_terror_vizinhanca',
   keywords:['alimentar_se','retaliar','épico'],effects:['Alimentar-se, Retaliador — Espreitador: espalhe terror nessa vizinhança.']}
 }
 if(tts===EPIC_TTS[105]){
  const has102=!!(cards&&g.table?.some(x=>x.zone==='Códice'&&cards[x.key]?.name==='102'&&x.side==='front'))
  const hpMod=has102?-2*(g.track?.Pistas||0):0
  return {...vitality(8,4,count,hpMod,damage),attack:-3,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:3,horror:2,loot:1,speed:2,prey:'-Observação',spawn:'cenário',epic:true,huge:true,
   keywords:['enorme','épico'],effects:['Enorme — Caçador (−Observação). Após ataque, fique Maculado ou coloque 1 perdição aqui.'+(has102?' Vida −2 por pista no cenário ('+hpMod+').':'')]}
 }
 if(tts===EPIC_TTS[145]){
  return {...vitality(4,1,count,0,damage),attack:-1,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'perdicao_espaco_instavel',
   keywords:['enorme','espreitador','épico'],effects:['Enorme, Espreitador — Coloque uma perdição no espaço instável. Após desengajar deste monstro, coloque uma perdição no espaço instável.']}
 }
 if(tts===EPIC_TTS[146]){
  return {...vitality(6,2,count,0,damage),attack:-2,attackSkill:'Força',evade:-1,evadeSkill:'Observação',
   damage:2,horror:2,loot:1,speed:0,prey:null,spawn:'cenário',epic:true,huge:true,stalker:'perdicao_cenario',
   keywords:['enorme','espreitador','épico'],effects:['Enorme, Espreitador — Coloque uma perdição na ficha do cenário. Após desengajar, compre e resolva duas fichas do mito.']}
 }
 return null
}
export function creatures(catalog,cards,doom,initial,kit){
 const {people}=catalog
 const ctxOf=g=>mapOf(g,catalog)
 const streetsOf=g=>{const m=ctxOf(g);return Object.keys(m.adjacent).filter(s=>['ruas','rotas_viagem'].includes(m.spots[s]?.[2]))}
 const placesOf=g=>Object.values(ctxOf(g).locs).flat()
 const monsters=g=>g.table.filter(c=>c.zone==='Mapa'&&(c.conditionMonster||c.publicConcealed||cards[c.key]?.deck==='monstros'||cards[c.key]?.epic))
 const isHugeTts=tts=>[EPIC_TTS[19],EPIC_TTS[39],EPIC_TTS[40],EPIC_TTS[60],EPIC_TTS[74],EPIC_TTS[75],EPIC_TTS[89],EPIC_TTS[105],EPIC_TTS[145],EPIC_TTS[146]].includes(tts)
 const has=(c,key)=>c.publicConcealed?false:key==='enorme'?(isHugeTts(cards[c.key].tts)&&!(cards[c.key].tts===EPIC_TTS[89]&&c.blanked)||!!world.monstros[cards[c.key].tts]?.palavras_chave.includes('enorme')&&cards[c.key].tts!==EPIC_TTS[89]):!!world.monstros[cards[c.key].tts]?.palavras_chave.includes(key)
 const huge=c=>c.publicConcealed?false:cards[c.key].tts===EPIC_TTS[89]?!(c.blanked):has(c,'enorme')
 const canExhaust=c=>!huge(c)&&!has(c,'implacavel')
 // Encoberto preparado também não pode ser exaurido (Segredos da Ordem, p. 6).
 const exhaustible=c=>!c.publicConcealed&&!c.exhausted&&canExhaust(c)&&!(cards[c.key].hidden&&ready(c))
 const engaged=(g,i)=>monsters(g).filter(c=>huge(c)?c.spot===g.players[i].spot&&!g.players[i].defeated&&!c.evaded?.includes(i)&&c.bribed!==g.round:c.engaged===i)
 function evade(g,c,i){
  setState(c,null,true)
  if(Array.isArray(c.engageReacted))c.engageReacted=c.engageReacted.filter(j=>j!==i)
  if(!canExhaust(c))(c.evaded??=[]).push(i)
  const tts=cards[c.key].tts
  if(tts===EPIC_TTS[28])doom(g,g.players[i].spot)
  if(tts===EPIC_TTS[74])queue(g,{type:'dagonSpawn',spot:c.spot})
  if(tts===EPIC_TTS[145])queue(g,{type:'doom',spot:unstable(g)[0]})
  if(tts===EPIC_TTS[146])queue(g,{type:'extraMyth',i},{type:'extraMyth',i})
 }
 function reengage(g,i){
  for(const c of monsters(g))if(c.evaded?.includes(i)){
   c.evaded=c.evaded.filter(j=>j!==i)
   if(huge(c)){if(g.auto&&c.spot===g.players[i].spot)hugeEngage(g,c,i)}
   else if(c.spot===g.players[i].spot&&ready(c))setState(c,i)
  }
 }
 function mostDoom(g,spaces=placesOf(g)){
  const count=s=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===s).length
  const max=Math.max(...spaces.map(count))
  return spaces.filter(s=>count(s)===max)
 }
 const blocks=(g,i)=>engaged(g,i).some(c=>!info(g,c).observer)
 const unstable=g=>{
  const lantern=g.table?.find(c=>c.zone==='Mão'&&c.owner!=null&&cards[c.key]?.name==='90'&&c.side==='front')
  if(lantern&&g.players[lantern.owner]&&!g.players[lantern.owner].defeated)return [g.players[lantern.owner].spot]
  if(g.scenario==='bound_to_serve'&&g.table?.some(c=>c.zone==='Códice'&&cards[c.key]?.name==='126'&&c.side==='front'))return ['A Casa da Bruxa']
  return [...new Set(cards[g.discards.eventos.at(-1)]?.doom||[ctxOf(g).initial])]
 }
 function info(g,c){
  if(c.publicConcealed)return {...c.publicConcealed.monster,concealed:true,locked:false,keywords:[],effects:[],rewards:[]}
  const k=cards[c.key].tts
  if(c.conditionMonster){
   const m=world.condicoes[k].lados.Face.monstro
   return {...vitality(m.vida_base,m.elite,g.initialCount??g.players.length,0,c.damage),
    attack:m.ataque_mod,evade:m.evasao_mod,damage:m.dano,horror:m.horror,loot:0,speed:0,
    human:m.subtipo==='Humano',observer:!!m.sem_desengajar,locked:!!m.sem_desengajar}
  }
  const epic=epicSpec(k,g,c.damage||0,cards)
  if(epic){c.blanked=!!epic.blanked;return epic}
  if(k===707100)return {...vitality(1,0,g.players.length),attack:0,evade:0,damage:0,horror:0,loot:0,speed:0,elusive:true}
  const whiteBonus=c.whiteMarker?(g.initialCount??g.players.length):0
  const extraTraits={
   obannion:OBANNION_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes("O'Bannion"),
   sheldon:SHELDON_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Sheldon'),
   servitor:SERVITOR_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Serviçal'),
   aberration:ABERRATION_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Aberração'),
   formless:FORMLESS_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Cria Disforme'),
   spirit:SPIRIT_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Espírito'),
   lodge:LODGE_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Loja'),
   deepOne:DEEP_ONE_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Abissal'),
   moonBeast:MOON_BEAST_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Fera-Lunar'),
   thrall:THRALL_TTS.has(k)||!!world.monstros[k]?.atributos_lista?.includes('Servo'),
  }
  const compiled=monsterSpec(k,g.initialCount??g.players.length,(c.hpModifier||0)+whiteBonus,c.damage)
  if(compiled){
   const effects=c.whiteMarker?[...(compiled.effects||[]),'Marcador branco (Mi-Go) · Elite +1']:compiled.effects
   return {...compiled,...extraTraits,effects,whiteMarker:!!c.whiteMarker,concealed:!!cards[c.key].hidden&&ready(c)}
  }
  const [hp,attack,evade,damage,horror,loot,speed,prey,spawn]=profiles[k]
  return {...vitality(hp,cards[c.key].elite??(k===952300?1:0),g.initialCount??g.players.length,(c.hpModifier||0)+whiteBonus,c.damage),attack,attackSkill:'Força',evade,evadeSkill:'Observação',damage,horror,loot,speed,prey,spawn,
   ...extraTraits,whiteMarker:!!c.whiteMarker,effects:c.whiteMarker?['Marcador branco (Mi-Go) · Elite +1']:[],
   elusive:k===954500,observer:k===953600,patrol:k===955100,human:world.monstros[k]?.atributos_lista.includes('Humano')??/cultista/i.test(cards[c.key].name),cultist:/cultista/i.test(cards[c.key].name)}
 }
 // A busca em largura também serve para projetar os destinos na ficha do jogador.
 function routes(start,blocked=()=>false,adj=catalog.adjacent){
  const paths=new Map([[start,[]]])
  for(const [here,path] of paths){
   if(path.length&&blocked(here))continue
   for(const next of adj[here]||[])if(!paths.has(next))paths.set(next,[...path,next])
  }
  return paths
 }
 const closedSpot=g=>g.table.some(c=>c.zone==='Códice'&&cards[c.key].name==='7'&&c.side==='front')&&g.epicenter
 // Busca de menor custo monetário considerando rotas de viagem ($1, 0 passos).
 function travelSearch(start,stop,m,free,limit,maxMoney){
  const travelByType=m.activeTravelByType||{}
  const travelMeta=m.travelMeta||{}
  const best=new Map()
  const seen=new Map()
  const queue=[{spot:start,path:[],steps:0,travelCost:0}]
  seen.set(start+'|0',0)
  best.set(start,{path:[],steps:0,travelCost:0,cost:0})
  while(queue.length){
   const cur=queue.shift()
   if(cur.path.length&&stop(cur.spot))continue
   const nexts=[]
   for(const s of m.adjacent[cur.spot]||[])nexts.push({spot:s,steps:cur.steps+1,travelCost:cur.travelCost})
   const meta=travelMeta[cur.spot]
   if(meta){
    for(const other of travelByType[meta.type]||[]){
     if(other!==cur.spot)nexts.push({spot:other,steps:cur.steps,travelCost:cur.travelCost+1})
    }
   }
   for(const n of nexts){
    if(n.steps>limit)continue
    const extra=Math.max(0,n.steps-free)
    if(extra>2)continue
    const totalCost=extra+n.travelCost
    if(maxMoney!=null&&totalCost>maxMoney)continue
    const sk=n.spot+'|'+n.steps
    if((seen.get(sk)??Infinity)<=n.travelCost)continue
    seen.set(sk,n.travelCost)
    const entry={path:[...cur.path,n.spot],steps:n.steps,travelCost:n.travelCost,cost:totalCost}
    const prev=best.get(n.spot)
    if(!prev||totalCost<prev.cost||(totalCost===prev.cost&&n.steps<prev.steps))best.set(n.spot,entry)
    queue.push({spot:n.spot,...entry})
   }
  }
  return best
 }
 const isHunterMonster=(c,m)=>{
  const k=cards[c.key].tts
  if(world.monstros[k])return world.monstros[k].ativacao?.tipo==='cacador'
  return m.speed>0&&!m.patrol&&!m.stalker
 }
 const discretaBlocks=(g,c,forPlayer=null)=>{
  const m=info(g,c)
  if(m.epic||cards[c.key].epic||isHunterMonster(c,m))return false
  if(forPlayer!=null)return kit.has(g,forPlayer,'Discreta')
  return g.players.some((p,j)=>!p.defeated&&p.spot===c.spot&&kit.has(g,j,'Discreta'))
 }
 function travelMap(g,i,range,{origin,ignoreMonsters}={}){
  const m=ctxOf(g),streets=streetsOf(g)
  const p=g.players[i],free=range??kit.mod(g,i,'move',2),limit=range??free+2
  const barrier=closedSpot(g)
  const unobserved=ignoreMonsters||kit.has(g,i,'Manto Esfarrapado')||kit.mod(g,i,'hidden')
  const chuck=range==null&&kit.has(g,i,'Chuck Fergus'),map=kit.has(g,i,'Mapa de Arkham')
  const stop=s=>s===barrier||!unobserved&&!chuck&&!(map&&streets.includes(s))&&monsters(g).some(c=>c.spot===s&&ready(c)&&!info(g,c).elusive&&!discretaBlocks(g,c,i)&&!info(g,c).observer)
  const start=origin??p.spot
  const safe=travelSearch(start,stop,m,free,limit,null)
  const all=travelSearch(start,()=>false,m,free,Math.max(limit,30),null)
  return {free,limit,barrier,safe,all}
 }
 function journey(g,i,spot,range,options,map=travelMap(g,i,range,options)){
  const p=g.players[i],{free,limit,barrier}=map
  const safe=map.safe.get(spot)
  const hit=safe||map.all.get(spot)
  const path=hit?.path||[]
  const steps=hit?.steps??path.length
  const travelCost=hit?.travelCost??0
  const issues=[]
  if(spot===barrier)issues.push('A ficha vermelha está protegida pela barreira. Resolva o ritual da carta 6.')
  if(!path.length)issues.push('O Futuro exige a passagem pelo epicentro da carta 8.')
  else if(!safe)issues.push('A rota atravessa uma barreira ou um monstro preparado que interrompe o movimento.')
  if(steps>limit)issues.push('São '+steps+' espaços. O alcance máximo é '+limit+'.')
  const cost=range==null?Math.min(2,Math.max(0,steps-free))+travelCost:0
  if(cost>funds(p))issues.push('Falta dinheiro. O percurso custa $'+cost+(travelCost?' (inclui $'+travelCost+' de rota)':'')+' e você tem $'+funds(p)+'.')
  return {spot,path,steps,travelCost,cost,issues}
 }
 function moves(g,i,range,options){
  const p=g.players[i],m=ctxOf(g)
  if(p.defeated||(!options?.disengage&&blocks(g,i))||!m.adjacent[p.spot])return []
  const map=travelMap(g,i,range,options)
  return [...map.safe.keys()].slice(1).map(spot=>journey(g,i,spot,range,options,map)).filter(x=>!x.issues.length)
 }
 const ready=c=>c.engaged==null&&!c.exhausted
 const displayName=c=>cards[c.key].hidden&&!c.converted&&ready(c)?cards[c.key].backName:cards[c.key].name
 function targets(g,c,at){
  const streets=streetsOf(g),m=ctxOf(g)
  const {prey}=info(g,c)
  const candidates=g.players.map((p,i)=>({p,i})).filter(({p,i})=>!kit.has(g,i,'Manto Esfarrapado')&&!kit.mod(g,i,'hidden')&&!p.defeated&&p.stats.Vida&&p.stats.Sanidade&&(!at||p.spot===at&&!(streets.includes(at)&&kit.has(g,i,'Mapa de Arkham'))))
  if(!prey)return candidates
  if(prey==='mais_proximo'){
   const dist=routes(c.spot,()=>false,m.monsterAdjacent||m.adjacent)
   const min=Math.min(...candidates.map(x=>dist.get(x.p.spot)?.length??Infinity))
   return Number.isFinite(min)?candidates.filter(x=>(dist.get(x.p.spot)?.length??Infinity)===min):candidates
  }
  const key=prey.slice(1),sign=prey[0]==='+'?1:-1
  const value=({p,i})=>sign*(key==='Dano'?kit.health(g,i)-p.stats.Vida:['Item','Feitiço','Aliado'].includes(key)?kit.list(g,i).filter(r=>r.type===key).length:p.stats[key]??kit.skill(g,i,key))
  const best=Math.max(...candidates.map(value))
  return candidates.filter(x=>value(x)===best)
 }
 function setState(c,engaged=null,exhausted=false){
  if(c.engaged!==engaged){delete c.entered;delete c.engageReacted}
  if(huge(c)){c.engaged=null;c.exhausted=false;c.side='back';return}
  if(exhausted&&cards[c.key].hidden&&ready(c))return
  if(!canExhaust(c))exhausted=false
  if(c.conditionMonster&&cards[c.key].tts===51800&&engaged!==c.engaged)return
  c.engaged=engaged;c.exhausted=exhausted;c.side=ready(c)?'back':'front'
 }
 function hugeEngage(g,c,i){
  if(!g.auto||!huge(c)||c.bribed===g.round||g.players[i]?.defeated||c.evaded?.includes(i))return
  ;(g.steps??=[]).unshift({type:'onEngage',id:c.id,hugeSeat:i})
  if(cards[c.key].tts===EPIC_TTS[75])(g.steps??=[]).unshift({type:'hydra75Engage',i,id:c.id})
 }
 function autoEngage(g,c,i){
  setState(c,i)
  ;(g.steps??=[]).unshift({type:'onEngage',id:c.id})
  const tommy=g.players.findIndex((p,j)=>p.hero==='tommy-muldoon'&&!p.defeated&&j!==i&&p.spot===c.spot)
  if(tommy>=0)(g.steps??=[]).unshift({type:'intercept',i:tommy,target:i,id:c.id})
 }
 function engage(g,c){
  if(c.bribed===g.round)return
  if(huge(c)){
   if(g.auto&&!c.exhausted)for(let n=g.players.length-1;n>=0;n--){
    const j=(g.leader+n)%g.players.length
    if(!g.players[j].defeated&&g.players[j].spot===c.spot&&!c.evaded?.includes(j))hugeEngage(g,c,j)
   }
   return
  }
  if(!ready(c)||info(g,c).elusive)return
  if(discretaBlocks(g,c))return
  const available=targets(g,c,c.spot)
  if(available.length===1)autoEngage(g,c,available[0].i)
  if(available.length>1)queue(g,{type:'engage',id:c.id})
 }
 function relocate(g,i,spot){
  const old=g.players[i].spot
  g.players[i].spot=spot
  for(const c of engaged(g,i))if(!huge(c))c.spot=spot
  if(old!==spot)for(const c of monsters(g))if(huge(c)&&c.spot===old&&Array.isArray(c.engageReacted)){
   c.engageReacted=c.engageReacted.filter(j=>j!==i)
  }
  if(g.auto)for(const c of monsters(g))if(c.spot===spot){
   if(huge(c)){if(old!==spot)hugeEngage(g,c,i)}
   else engage(g,c)
  }
 }
 function closestSpaces(start,spaces,adj=catalog.adjacent){
  const paths=routes(start,()=>false,adj)
  const dist=s=>paths.get(s)?.length??Infinity
  const best=Math.min(...spaces.map(dist))
  return Number.isFinite(best)?spaces.filter(s=>dist(s)===best):[]
 }
 const closestStreets=(start,g)=>{
  const adj=g?(ctxOf(g).monsterAdjacent||ctxOf(g).adjacent):catalog.adjacent
  const streets=g?streetsOf(g):Object.keys(catalog.adjacent).filter(s=>catalog.spots[s][2]==='ruas')
  return closestSpaces(start,streets,adj)
 }
 function queue(g,...tasks){(g.steps??=[]).push(...tasks)}
 function spawn(g,c){c.spot=null;queue(g,{type:'spawn',id:c.id})}
 function drag(g,i,c){
  const m=ctxOf(g),madj=m.monsterAdjacent||m.adjacent
  const origin=g.players[i].spot,dist=routes(origin,()=>false,madj)
  const dest=unstable(g).filter(s=>dist.has(s))
  const min=Math.min(...dest.map(s=>dist.get(s).length))
  const choices=new Set()
  for(const d of dest.filter(s=>dist.get(s).length===min)){
   const paths=routes(d,()=>false,madj)
   for(const s of madj[origin]||[])if(paths.get(s)?.length===min-1&&s!==closedSpot(g))choices.add(s)
  }
  for(const x of engaged(g,i))if(c!==x&&!info(g,x).locked){setState(x);queue(g,{type:'engage',id:x.id})}
  if(choices.size===1)relocate(g,i,[...choices][0])
  if(choices.size>1)g.steps.unshift({type:'pickMove',i,title:'Serviçal do Abismo · um espaço em direção ao instável',spaces:[...choices]})
 }
 function activationIds(g){
  return monsters(g).filter(c=>ready(c)&&c.bribed!==g.round&&(!huge(c)||!g.players.some(p=>!p.defeated&&p.spot===c.spot))).map(c=>c.id)
 }
 function attackQueue(g){
  const attacks=[]
  for(let n=0;n<g.players.length;n++){
   const i=(g.leader+n)%g.players.length
   for(const x of engaged(g,i))if(x.bribed!==g.round)attacks.push({type:'attack',id:x.id,i})
  }
  return attacks
 }
 function phase(g,board=false,first){
  g.monsterReport=''
  const ids=activationIds(g)
  if(board&&first!=null&&!(ids.length?ids.includes(first):first===attackQueue(g)[0]?.id))throw Error('Monstro indisponível.')
  queue(g,{type:'order',ids,...(board?{board,answer:first}:{})},{type:'attacks',board,confirmed:ids.length?null:first},{type:'prepare'})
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
  const m=ctxOf(g)
  const epic=epicSpec(cards[c.key].tts,g,c.damage||0)
  const e=epic?.stalker?{tipo:epic.stalker,quantidade:1}:world.monstros[cards[c.key].tts]?.ativacao.espreitador_efeito
  const kind=e?.tipo||(info(g,c).elusive?'perdicao_adjacente':'perdicao_este_espaco')
  const n=e?.quantidade||1,spot=c.spot
  const living=Array.from({length:g.players.length},(_,k)=>(g.leader+k)%g.players.length).filter(i=>!g.players[i].defeated)
  const harm=(i,damage,horror)=>({type:'harm',source:label(c),i,damage,horror})
  if(kind==='perdicao_cenario'){
   g.track.Perdição++
   report(g,label(c)+' · +1 perdição na ficha do cenário')
   return
  }
  if(kind==='curar_abissais'){
   for(const x of monsters(g))if(info(g,x).deepOne&&x.damage)x.damage=Math.max(0,x.damage-2)
   report(g,label(c)+' · cada Abissal recuperou 2 de vida')
   return
  }
  if(kind==='perdicao_espaco_e_instavel'){
   prepend({type:'doom',spot,id:c.id},{type:'doom',spot:unstable(g)[0],id:c.id})
   report(g,label(c)+' · perdição em '+spot+' e no espaço instável')
   return
  }
  if(kind==='espalhar_terror_vizinhanca'){
   const nb=m.expandedParent?.[m.spots[spot]?.[2]]||m.spots[spot]?.[2]
   if(nb&&m.locs[nb])prepend({type:'spreadTerror',nb})
   report(g,label(c)+' · espalhou terror em '+nb)
   return
  }
  if(kind.startsWith('perdicao_')){
   const spaces={perdicao_adjacente:m.adjacent[spot],perdicao_adjacente_mais_perdicao:mostDoom(g,m.adjacent[spot]),
    perdicao_este_espaco:[spot],perdicao_espaco_instavel:unstable(g),perdicao_espaco_fixo:[e?.espaco]}[kind]
   if(!spaces?.length||!m.adjacent[spaces[0]])return report(g,label(c)+' · local fora do mapa atual')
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
  if(kind==='devolver_ficha_explosao_mito'){
   const j=g.drawn.indexOf(4)
   if(j>=0)g.bag.splice(randomInt(g.bag.length+1),0,g.drawn.splice(j,1)[0])
  }
  if(kind==='lider_compra_mito')prepend(...Array.from({length:n},()=>({type:'extraMyth',i:g.leader})))
  if(kind.startsWith('mais_proximo_')&&living.length){
   const map=routes(spot,()=>false,m.adjacent),distance=i=>map.get(g.players[i].spot)?.length??Infinity
   const best=Math.min(...living.map(distance))
   const i=choose('Investigador mais próximo',living.filter(i=>distance(i)===best).map(i=>[i,g.players[i].name]))
   if(kind==='mais_proximo_atrasado')g.players[i].stats.Atraso=1
   else prepend(harm(i,0,n))
  }
  if(kind==='cada_investigador_descarta_concentracao')prepend(...living.map(i=>({type:'dropFocus',title:label(c),i})))
  if(kind==='cada_investigador_dano'||kind==='cada_investigador_horror')prepend(...living.map(i=>harm(i,kind.endsWith('dano')?n:0,kind.endsWith('horror')?n:0)))
  if(kind==='vizinhanca_dano')prepend(...living.filter(i=>spot===g.players[i].spot||sameNeighborhood(spot,g.players[i].spot,m)).map(i=>harm(i,n,0)))
  report(g,label(c)+' · '+(e?.texto||kind))
 }
 // Cada passo contém IDs e valores simples para persistência no SQLite.
 // Uma escolha pendente nunca refaz compras, rolagens ou passos anteriores.
 function step(g,t,pick){
  const mctx=ctxOf(g),streets=streetsOf(g),places=placesOf(g)
  const all=monsters(g),c=all.find(x=>x.id===t.id)
  const label=x=>cards[x.key].hidden&&ready(x)?cards[x.key].backName:x.name||cards[x.key].name.split(' - ')[0]
  const choose=(title,options)=>pick((c?label(c)+' · ':'')+title,options)
  const prepend=(...tasks)=>g.steps.unshift(...tasks)
  const at=(c,spot)=>{
   const moved=c.spot!==spot
   c.spot=spot
   const army=moved&&g.auto&&!g.astral?g.players.flatMap((p,j)=>!p.defeated&&p.spot===spot&&!p.stats.Atraso&&kit.list(g,j,false).some(r=>r.tts===710500&&!r.tradeLocked)?[{type:'response',i:j,id:710500}]:[]):[]
   if(army.length)c.armyReacted=true
   if(t.exhausted){setState(c,null,true);if(army.length)prepend(...army)}
   else prepend({type:'engage',id:c.id,forced:t.forced},...army)
  }
  if(t.type==='doom'){
   const adj=streets.includes(t.spot)?mctx.adjacent[t.spot].filter(x=>!streets.includes(x)):[]
   const s=streets.includes(t.spot)?choose('Perdição adjacente',adj.length?adj:mctx.adjacent[t.spot]):t.spot
   const antes=g.track.Perdição;doom(g,s)
   // Com anomalia na vizinhança, a ficha não aparece no espaço. Sem o aviso, parece que o monstro não agiu.
   if(c&&g.phase===1&&g.track.Perdição>antes)report(g,'foi para a ficha do cenário, que tem '+g.track.Perdição)
   return
  }
  if(t.type==='order'){
   const left=t.ids.map(id=>all.find(x=>x.id===id)).filter(x=>x&&ready(x))
   if(!left.length)return
   const id=choose('Qual monstro ativar agora?',left.map(x=>[x.id,label(x)+' · '+x.spot]))
   prepend({type:'activate',id,board:t.board},{type:'order',board:t.board,ids:t.ids.filter(k=>k!==id)})
   return
  }
  if(t.type==='attacks'){
   const attacks=attackQueue(g)
   if(t.board)for(const attack of attacks)attack.board=true
   if(t.confirmed&&attacks[0]?.id===t.confirmed)attacks[0].answer=t.confirmed
   prepend(...attacks);return
  }
  if(t.type==='prepare'){
   const bystanders=g.table.filter(x=>x.zone==='Mapa'&&x.bystander)
   if(bystanders.length&&g.scenario==='dead_cry_out'&&g.table.some(c=>c.zone==='Códice'&&cards[c.key]?.name==='136')){
    for(const x of all)if(x.bystanderTarget){
     const b=g.table.find(z=>z.id===x.bystanderTarget&&z.bystander)
     if(b){
      g.table.splice(g.table.indexOf(b),1)
      g.discards.aliados.push(b.key)
      g.track.Perdição++
      if(canExhaust(x))setState(x,null,true)
      report(g,label(x)+' atacou um espectador · +1 perdição')
     }
     delete x.bystanderTarget
    }
    if(!g.table.some(x=>x.zone==='Mapa'&&x.bystander)){
     const c136=g.table.find(c=>c.zone==='Códice'&&cards[c.key]?.name==='136')
     if(c136?.side==='front'){
      c136.side='back'
      const k139=g.piles.arquivo.findIndex(k=>cards[k].name==='139')
      if(k139>=0)g.table.push({id:'c139-'+g.round,key:g.piles.arquivo.splice(k139,1)[0],zone:'Códice',owner:null,spot:null,angle:0,damage:0,side:'front'})
     }
    }
   }
   for(const x of all)if(x.exhausted&&x.net==null){setState(x);prepend({type:'engage',id:x.id})}
   if(g.monsterReport)g.log.push({i:g.turn,text:g.monsterReport})
   else report(g,'Ativação concluída sem ataques')
   return
  }
  if(!c)return
  const m=info(g,c)
  if(t.type==='engage'){
   if(huge(c)){
    if(g.auto&&!c.exhausted&&c.bribed!==g.round)for(let n=g.players.length-1;n>=0;n--){
     const j=(g.leader+n)%g.players.length
     if(!g.players[j].defeated&&g.players[j].spot===c.spot&&!c.evaded?.includes(j))hugeEngage(g,c,j)
    }
    return
   }
   if(!ready(c)||c.bribed===g.round||m.elusive||discretaBlocks(g,c))return
   const available=targets(g,c,c.spot)
   if(available.length){
    const i=t.forced!=null&&g.players[t.forced]?.spot===c.spot?t.forced:choose('Engajar em '+c.spot,available.map(({p,i})=>[i,p.name]))
    autoEngage(g,c,i)
   }
  }else if(t.type==='attack'){
   if(!engaged(g,t.i).includes(c)||g.players[t.i].defeated)return
   if(t.board)choose('Atacar '+g.players[t.i].name,[[c.id,'Atacar '+g.players[t.i].name]])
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
    options=[...new Set((possible.length?possible:[{spot:mctx.initial}]).flatMap(p=>closestStreets(p.spot,g)))]
   }
   const dest=choose('Aparecimento · '+m.spawn,options)
   at(c,dest)
   if(t.myth)g.mythDetail=label(c)+' · '+dest
   g.log.push({i:g.turn,text:label(c)+' apareceu em '+dest})
  }else if(t.type==='activate'){
   if(!ready(c)||huge(c)&&g.players.some(p=>p.spot===c.spot&&!p.defeated))return
   if(c.bribed===g.round)return
   if(t.lure!=null){
    prepend({type:'walk',board:t.board,id:c.id,dest:g.players[t.lure].spot,left:2})
    return
   }
   const silas=g.players.findIndex((p,i)=>!p.defeated&&people[p.hero].identity==='silas-marsh'&&availableUse(g,i,'Sangue Maculado'))
   if(m.prey&&silas>=0&&!t.checked){
    prepend({type:'prey',i:silas,id:c.id},{...t,checked:true});return
   }
   if(t.forced!=null&&g.players[t.forced]?.spot===c.spot){autoEngage(g,c,t.forced);return}
   if(g.scenario==='dead_cry_out'&&g.table.some(x=>x.zone==='Códice'&&cards[x.key]?.name==='136')){
    const bys=g.table.filter(x=>x.zone==='Mapa'&&x.bystander)
    if(bys.length){
     const hereB=bys.find(x=>x.spot===c.spot)
     if(hereB&&!m.elusive&&!huge(c)){c.bystanderTarget=hereB.id;return}
     if(m.speed&&!m.stalker){
      const distances=routes(c.spot,()=>false,mctx.adjacent)
      const dist=s=>distances.get(s)?.length??Infinity
      const min=Math.min(...bys.map(b=>dist(b.spot)))
      if(Number.isFinite(min)||m.speed==='direto'){
       const dest=choose('Espectador mais próximo',bys.filter(b=>dist(b.spot)===min).map(b=>b.spot))
       if(m.speed==='direto'){c.spot=dest;c.bystanderTarget=bys.find(b=>b.spot===dest)?.id;report(g,label(c)+' → '+dest)}
       else prepend({type:'walk',board:t.board,id:c.id,dest,left:m.speed,forced:t.forced})
       return
      }
     }
    }
   }
   if(g.scenario==='dreams_of_rlyeh'){
    const bomb=g.tokens.find(x=>x.rlyehBomb)
    if(bomb&&g.table.some(x=>x.zone==='Códice'&&cards[x.key]?.name==='112'&&x.side==='front')){
     if(bomb.spot===c.spot){
      g.tokens=g.tokens.filter(x=>x!==bomb)
      report(g,label(c)+' destruiu a bomba (#112)!')
      return
     }
     if(m.speed&&!m.stalker){
      const madj=mctx.monsterAdjacent||mctx.adjacent
      const distances=routes(c.spot,()=>false,madj)
      if(Number.isFinite(distances.get(bomb.spot)?.length??Infinity)||m.speed==='direto'){
       if(m.speed==='direto'){c.spot=bomb.spot;g.tokens=g.tokens.filter(x=>x!==bomb);report(g,label(c)+' destruiu a bomba (#112)!')}
       else prepend({type:'walk',board:t.board,id:c.id,dest:bomb.spot,left:m.speed,forced:t.forced})
       return
      }
     }
    }
   }
   if(!m.elusive&&!discretaBlocks(g,c)&&targets(g,c,c.spot).length){prepend({type:'engage',id:c.id});return}
   if(m.stalker||world.monstros[cards[c.key].tts]?.ativacao.tipo==='espreitador'||!m.speed)return stalk(g,c,choose,label,prepend)
   const options=t.forced!=null?[g.players[t.forced].spot]:m.patrol?m.patrolDestination==='maior_perdicao'?mostDoom(g):unstable(g):[...new Set(targets(g,c).map(x=>x.p.spot))]
   const madj=mctx.monsterAdjacent||mctx.adjacent
   const distances=routes(c.spot,()=>false,madj)
   const distance=s=>distances.get(s)?.length??Infinity
   const min=Math.min(...options.map(distance))
   if(!options.length||(!Number.isFinite(min)&&m.speed!=='direto'))return
   const nearest=options.filter(s=>distance(s)===min)
   const dest=nearest.length===1&&m.speed!=='direto'?nearest[0]:choose(nearest.length===1?'Mover para':'Destino em empate',nearest)
   if(m.speed==='direto'){at(c,dest);report(g,label(c)+' → '+dest)}
   else prepend({type:'walk',board:t.board,id:c.id,dest,left:m.speed,forced:t.forced})
  }else if(t.type==='walk'){
   if(!ready(c)||!t.left||c.spot===t.dest||!t.pursuit&&huge(c)&&g.players.some(p=>!p.defeated&&p.spot===c.spot))return
   const madj=mctx.monsterAdjacent||mctx.adjacent
   const paths=routes(t.dest,()=>false,madj),len=paths.get(c.spot)?.length
   const options=madj[c.spot]?.filter(s=>paths.get(s)?.length===len-1)
   if(!options?.length)return
   const dest=choose('Caminho até '+t.dest,options)
   prepend({...t,answer:undefined,left:t.left-1})
   if(t.pursuit&&t.left>1&&dest!==t.dest)c.spot=dest
   else{
    at(c,dest)
    if(g.scenario==='dead_cry_out'&&g.table.some(x=>x.zone==='Códice'&&cards[x.key]?.name==='136')){
     const hereB=g.table.find(x=>x.zone==='Mapa'&&x.bystander&&x.spot===dest)
     if(hereB&&!huge(c))c.bystanderTarget=hereB.id
    }
   }
   report(g,label(c)+' → '+dest)
  }
 }
 return {attackQueue,activationIds,map:ctxOf,routes,displayName,evade,reengage,mostDoom,drag,adjacent:catalog.adjacent,closedSpot,isSpace:(s,g)=>!!(g?ctxOf(g).adjacent[s]:catalog.allSpots?.[s]||catalog.adjacent[s]),monsters,engaged,blocks,unstable,info,moves,journey,relocate,engage,setState,canExhaust,exhaustible,spawn,phase,reckon,closestStreets,closestSpaces,queue,step,report}
}
