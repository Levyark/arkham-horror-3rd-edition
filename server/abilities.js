import {funds,pay} from './funds.js'
import {surcharge} from './rumors.js'
import {emit,grant,stamp,effect,focusChoices,champion,condition} from './effects.js'
import {randomInt} from './random.js'
import {skills,world} from './library.js'
import {monsterOps} from './brain-web.js'
import {EPIC_TTS} from './scenarios-data.js'
import {findCodex,onBoundClueIntercept,onMonsterDefeated,parentNb,tyrants64Target} from './scenario.js'
import {isPublicResource,normalizeContext,recordAnalyseClues,recordCardUse,recordMonsterDamage,recordRoll,recordShopBuy} from './metrics.js'
const dice=n=>Array.from({length:Math.max(1,Math.min(60,n))},()=>randomInt(1,7))
export const spentTrigger=(t,key)=>(t?.used||[]).filter(k=>k===key).length>=(t?.times||1)
// Um feitiço que troca a proficiência de um ataque ou evasão continua sendo parte dessa ação.
const fits=(r,context,action)=>!r.during||r.during.split('|').some(d=>d===context||d===action)
// O bônus impresso vale para uma proficiência. O resto do texto do item vale em qualquer teste da ação
// (Segredos da Ordem, p. 6). Dados extras e modificadores do monstro não dependem dela.
const printed={Atacar:'Força',Evadir:'Observação',Analisar:'Observação',Defender:'Conhecimento',Feitiço:'Conhecimento'}
const unbound=['clues','knife','water']
const knife=708100
// Efeitos que continuam úteis sem o bônus.
const extraText=[702000,565000,565026,44500,knife]
export function abilities({event,doom,kit,cards,people,spots,adjacent,check,creatures,spend,remove,draw,put,shuffle}){
 const list=kit.list
 const get=(g,i,id)=>[...list(g,i),...kit.talent(g,i)].find(r=>r.id===id)
 const markUsed=(g,i,r)=>{
  if(!g.auto||g.preview||!r||r.lender!=null||r.id?.startsWith('hero:')||r.id?.startsWith('enchantment:'))return
  const st=kit.state(g,i,r)
  if(st)st.usedPhase=stamp(g,'phase')
 }
 const trackResource=(g,i,r)=>{
  if(!r||g.preview)return
  recordCardUse(g,i,r.name,r.type||'Carta',{pub:isPublicResource(g,i,r),ability:r.type==='Habilidade'||r.id?.startsWith('hero:')})
 }
 const use=(g,i,r)=>{if(r.lender!=null)return;markUsed(g,i,r);if(r.period)kit.state(g,i,r).periodUsed=stamp(g,r.period);if(r.once)kit.state(g,i,r).roundUsed=g.round}
 const trigger=(g,i,event,value=true)=>{
  g.triggers??={}
  const state=g.triggers[i]??={},old=state[event]
  state[event]={round:g.round,phase:g.phase,value}
  // Cada pista recebida abre a sua própria reação, mesmo antes de usar a anterior.
  if(event==='clue'&&old?.round===g.round&&old.phase===g.phase)Object.assign(state[event],{times:(old.times||1)+1,used:old.used||[]})
 }
 function triggered(g,i,event){
  const e=g.triggers?.[i]?.[event]
  return e&&e.round===g.round&&e.phase===g.phase&&e.value
 }
 function received(g,c){
  if(!g.auto||c.owner==null||c.received)return
  c.received=true
  const i=c.owner,name=cards[c.key].name
  const wanted=g.table.some(x=>x.owner===i&&cards[x.key].deck==='procurados'&&x.side==='back')
  if(wanted)for(const r of list(g,i))if(skills.cartas[r.tts]?.atributos.tipo_impresso.includes('Reputação'))kit.discard(g,i,r)
  if(!g.table.includes(c))return
  if(name==='Benção Sombria')g.players[i].condition=null
  if(name==='Bagagem Abandonada'&&!c.stored)c.stored=g.piles.itens.splice(0,2)
  if(name==='Leland Williams'){
   const d=g.piles.itens,k=d.findIndex(x=>kit.definition(x).curiosity)
   if(k>=0){
    const other=d.splice(0,k)
    put(g,d.shift(),'Mão',i);d.push(...shuffle(other))
   }
  }
 }
 function clue(g,i){
  const p=g.players[i]
  for(const r of list(g,i)){
   if(r.name==='Prevenida'){const a=kit.state(g,i,r);a.damage=Math.max(0,r.damage-1);a.horror=Math.max(0,r.horror-1)}
   if(r.name==='Souvenir Precioso')kit.state(g,i,r).horror=Math.max(0,r.horror-2)
   if(r.name==='Bico como Repórter')p.stats.Dinheiro+=2
   if(r.name==='Busca pela Verdade')p.stats.Dinheiro++
  }
  trigger(g,i,'clue')
 }
 // Único caminho para receber uma pista. A carta 121 pode ficar com ela.
 function gainClue(g,i){
  if(g.auto&&onBoundClueIntercept(g,cards,{put,shuffle}))return false
  g.players[i].stats.Pistas++
  if(g.auto)clue(g,i)
  return true
 }
 // Cada pista que iria para a ficha fere Cthulhu enquanto a carta 109 estiver em jogo.
 function sheetClue(g,i,n=1){
  const cthulhu=n&&g.scenario==='dreams_of_rlyeh'&&findCodex(g,cards,109)?.side==='front'&&creatures.monsters(g).find(c=>cards[c.key]?.tts===EPIC_TTS[40])
  if(cthulhu)damageMonster(g,i,cthulhu,4*n)
  else g.track.Pistas+=n
  return !!cthulhu
 }
 // Único caminho para analisar pistas em posse. Só a ação de Analisar passa `action`.
 function analyse(g,i,n=1,{action=false,hits=n}={}){
  g.players[i].stats.Pistas-=n
  recordAnalyseClues(g,i,n)
  const lead=n&&tyrants64Target(g,cards,creatures)
  if(lead)(g.steps??=[]).unshift(...Array.from({length:n},()=>({type:'effects',i,batch:[{title:'Carta 64 · destino da pista',result:'lead',frequency:'always'}]})))
  const harmed=!lead&&sheetClue(g,i,n)
  if(n)trigger(g,i,'analysisSuccess')
  if(action){trigger(g,i,'analysed');emit(g,i,'analysed',n,hits)}
  return lead?n+' pista(s) analisada(s) · escolha o destino (#64)':harmed?'causou '+4*n+' danos em Cthulhu (#109)':n+' pista(s) para o cenário'
 }
 // Remove perdições de um espaço por efeito do investigador.
 function cleanse(g,i,spot,n=Infinity){
  const tokens=g.tokens.filter(t=>t.type==='Perdição'&&t.spot===spot).slice(0,n)
  for(const token of tokens)remove(g,token)
  if(spot===kit.location(g,i))emit(g,i,'ward',tokens.length)
  return tokens.length
 }
 function restore(g,i,what,n=1){
  const p=g.players[i],h=people[p.hero],max=what==='Vida'?kit.health(g,i):h.sanity
  p.stats[what]=Math.max(p.stats[what],Math.min(max,p.stats[what]+n))
 }
 function focus(g,i,m,over=false){
  const p=g.players[i],key=m.key
  check(Object.hasOwn(people[p.hero].skills,key)&&p.focus.filter(k=>k===key).length<1+Number(kit.has(g,i,'Superar Todas as Adversidades'))+Number(kit.has(g,i,'Miles Crown')),'Proficiência já concentrada.')
  if(!over&&p.focus.length>=kit.focusLimit(g,i)){
   check(p.focus.includes(m.drop),'Escolha a concentração para substituir.')
   p.focus.splice(p.focus.indexOf(m.drop),1)
  }
  p.focus.push(key)
 }
 function heal(g,i,r,m,amount){
  const p=g.players[i],target=m.player??i,q=g.players[target]
  check(Number.isInteger(target)&&q&&!q.defeated&&q.spot===p.spot,'O alvo precisa estar no mesmo espaço.')
  const mind=r.op==='mind'
  if(m.ally){
   const ally=get(g,target,m.ally)
   check(target===i&&ally?.type==='Aliado','Aliado inválido.')
   const field=mind?'horror':'damage'
   kit.state(g,i,ally)[field]=Math.max(0,ally[field]-amount)
  }else if(target!==i&&list(g,target).some(a=>a.type==='Aliado'&&a[mind?'horror':'damage'])){
   creatures.queue(g,{type:'heal',i:target,mind,amount})
  }else restore(g,target,mind?'Sanidade':'Vida',amount)
 }
 const losses=(i,damage,horror,source,extra={})=>({type:'harm',i,damage,horror,source,...extra})
 // “Sofra X para fazer Y”: a perda vai primeiro. O efeito fica em um passo à parte e só acontece depois de paga.
 // `pays` diz à tela de quem usou a carta que a decisão aberta é o pagamento dela.
 const charge=(g,i,r,damage,horror,then,extra={},source=r.name)=>creatures.queue(g,losses(i,damage,horror,source,{...extra,pays:{i,id:r.id,name:r.name,code:then.code||'activate'}}),{type:'paid',i,title:r.name,...then})
 function paid(g,t){
  const {i}=t
  if(g.players[i].defeated)return
  if(t.op==='amulet')grant(g,i,t.title,'actions',1)
  else if(t.op==='flee'){
   for(const c of creatures.engaged(g,i))creatures.setState(c,null,true)
   grant(g,i,t.title,'hidden',1,'round')
  }else if(t.op==='ezra')draw(g,'aliados',i,'Mão')
  else if(t.op==='analyse')analyse(g,i)
  else if(t.op==='exhaust'){const c=creatures.monsters(g).find(c=>c.id===t.id);if(c)creatures.setState(c,null,true)}
  else if(t.op==='setDie'&&g.roll&&g.liveRoll){g.roll.dice[t.die]=t.value;g.roll.changed=[t.die];g.roll.sequence=g.revision+1;score(g)}
  else if(t.op==='reroll'&&g.roll?.i===i&&g.liveRoll)finishReroll(g,i,t.m,t.card,t.ids,t.max)
 }
 function defeatMonster(g,i,c,attack=false){
  const info=creatures.info(g,c)
  const bounds=g.table.filter(x=>x.attached===c.id)
  for(const bound of bounds){delete bound.attached;bound.zone='Mão';bound.owner=i}
  g.table.splice(g.table.indexOf(c),1)
  if(c.conditionMonster){
   const pile=g.piles[cards[c.key].deck]
   pile.splice(randomInt(pile.length+1),0,c.key)
  }else{
   const scenRes=onMonsterDefeated(g,i,c,cards,{put,shuffle,creatures,draw})
   if(!scenRes.removeFromPlay&&!cards[c.key].reserve)g.piles.monstros.unshift(c.key)
  }
  for(const _ of bounds)if(g.players[i].stats.Pistas)analyse(g,i)
  creatures.events.enqueue(g,i,c,'apos_derrotar',attack)
  for(const other of creatures.engaged(g,i))creatures.events.enqueue(g,i,other,'apos_derrotar_outro_monstro')
  emit(g,i,'defeat')
  const traits=world.monstros[cards[c.key].tts]?.atributos_lista||[]
  for(const id of [43800,44600])if(list(g,i,false).some(r=>r.tts===id)){
   const ability=skills.habilidades[skills.cartas[id].habilidades[0]]
   if(traits.includes(ability.prerequisitos.monstro_subtipo))creatures.queue(g,{type:'response',i,id})
  }
  if(info.elite)emit(g,i,'elite')
 }
 function damageMonster(g,i,c,n,attack=false,opts={}){
  if(n<=0||!g.table.includes(c))return false
  const info=creatures.info(g,c)
  const far=!opts.disengage&&c.spot!==g.players[i].spot
  if(far&&info.keywords?.includes('implacavel'))return false
  if(attack)creatures.events.enqueue(g,i,c,'apos_dano_monstro',true)
  if(g.players.some((p,j)=>p.spot===c.spot&&kit.has(g,j,'Lita Chantler'))){
   n++
   for(const [j,p] of g.players.entries())if(p.spot===c.spot){
    const lita=list(g,j,false).find(r=>r.name==='Lita Chantler'&&!r.tradeLocked)
    if(lita){markUsed(g,j,lita);trackResource(g,j,lita)}
   }
  }
  c.damage+=n
  if(info.concealed)return false
  const monsterName=c.name||cards[c.key].name
  trigger(g,i,'monsterDamage',c.id)
  if(attack)trigger(g,i,'attackDamage',c.id)
  if(c.damage<info.hp){
   recordMonsterDamage(g,i,monsterName,n,false,!!info.epic)
   if(far&&!c.exhausted&&info.keywords?.includes('perseguidor')){
    creatures.setState(c)
    creatures.queue(g,{type:'walk',id:c.id,dest:g.players[i].spot,left:info.speed,pursuit:true})
   }
   if(info.cultist)trigger(g,i,'human',c.id)
   if(c.engaged==null&&!c.exhausted&&!info.elusive&&!g.astral&&!c.evaded?.includes(i)&&c.spot===g.players[i].spot)creatures.setState(c,i)
   return false
  }
  recordMonsterDamage(g,i,monsterName,n,true,!!info.epic)
  defeatMonster(g,i,c,attack)
  if(attack){
   const ops=monsterOps(cards[c.key].tts,'apos_derrotar',c.damage)
   const loot=ops?ops.filter(x=>x.op==='alterar_espolio'&&x.acao==='ganhar').reduce((n,x)=>n+x.quantidade,0):info.loot
   if(loot){g.players[i].stats.Espólios+=loot;emit(g,i,'loot')}
   const reward=k=>ops?ops.some(x=>x.origem_tipo===k):info.rewards?.includes(k)
   if(!cards[c.key].reserve&&(reward('recompensa_carta')||!ops&&!info.rewards&&info.cultist&&info.hp===2)&&g.piles.feiticos.length)draw(g,'feiticos',i,'Mão')
   if(reward('recompensa_movimento'))creatures.queue(g,{type:'effects',i,batch:[{title:'Byakhee Ágil',result:'byakhee',optional:true}]})
   trigger(g,i,'kill');emit(g,i,'kill')
  }
  return true
 }
 function area(g,i){return creatures.map(g).spots[kit.location(g,i)][2]}
 const countDoom=(g,i)=>g.tokens.filter(t=>t.type==='Perdição'&&t.spot===kit.location(g,i)).length
 function value(g,i,r){
  const p=g.players[i]
  if(r.bonus==='clues'||r.name==='Alice Luxley')return p.stats.Pistas+kit.clues(g,i)
  if(r.bonus==='water'&&g.test?.name==='Evadir'){
   const enemies=creatures.engaged(g,i).map(c=>creatures.info(g,c)).filter(m=>!m.locked)
   return enemies.length?Math.min(...enemies.map(m=>m.human?m.evade:Math.max(1,m.evade)))-Math.min(...enemies.map(m=>m.evade)):0
  }
  if(['human','knife','water'].includes(r.bonus)){
   const c=creatures.monsters(g).find(x=>x.id===g.test?.id)
   if(!c)return 0
   const m=creatures.info(g,c)
   if(r.bonus==='water')return m.human?0:Math.max(0,1-m.attack)
   return r.bonus==='human'?(m.human?2:0):1-m.attack
  }
  if(r.bonus==='loot')return creatures.monsters(g).some(c=>c.id===g.test?.id&&creatures.info(g,c).loot)?3:2
  if(r.op==='team')return g.players.reduce((n,q,j)=>n+(!q.defeated&&p.spot===q.spot?1+list(g,j).filter(r=>r.type==='Aliado').length:0),0)
  if(['districtPlus','nearby'].includes(r.op))return kit.clues(g,i)
  if(r.op==='doomPlus')return countDoom(g,i)
  if(r.op==='district')return kit.clues(g,i)
  if(r.op==='localDoom')return countDoom(g,i)
  return r.bonus||0
 }
 function weapons(g,i){
  return g.players.flatMap((q,j)=>q.defeated||q.spot!==g.players[i].spot?[]:
   list(g,j,false).filter(w=>w.weapon).map((w,n)=>({seat:j,weapon:w.id,label:q.name+' · '+(j===i||w.id.startsWith('base:')?w.name:'Arma '+(n+1))})))
 }
 function combat(g,i){
  const p=g.players[i],choices=[]
  if(!g.phase&&g.turn===i&&p.used.length<kit.limit(g,i)){
   if((!p.used.includes('Atacar')||kit.mod(g,i,'repeatAttack'))&&creatures.monsters(g).some(c=>c.spot===p.spot))choices.push('Atacar')
   if(!p.used.includes('Evadir')&&creatures.engaged(g,i).some(c=>!creatures.info(g,c).locked))choices.push('Evadir')
  }
  return choices
 }
 function canUse(g,i,r){
  const p=g.players[i],a=g.roll,local=g.liveRoll&&a?.i===i&&a.skill!=='Livre'
  if(!g.auto||g.status!=='game'||p.defeated||r.tradeLocked||r.spent&&r.op!=='repeat')return false
  if(r.when==='interrupt')return false
  if(r.op==='enchant'&&(p.gear?.[r.name]?.weapon&&g.players.some((q,j)=>list(g,j,false).some(w=>w.weapon&&w.id===p.gear[r.name].weapon&&(j===p.gear[r.name].seat||!w.id.startsWith('base:'))))||!weapons(g,i).length))return false
  if(r.op==='flash')return !g.test&&!g.question&&!g.story&&!p.stats.Atraso&&!!combat(g,i).length
  if(r.when==='opening')return !g.phase&&g.turn===i&&!p.used.length&&!p.skippedActions&&!g.question&&!g.test&&!g.story&&(r.op!=='hunt'||targets(g,i,r).length>0)
  if(g.question)return g.question.seat===i&&r.when==='harm'
  if(r.when==='assist')return !g.suspended&&!!g.liveRoll&&a.i!==i&&a.skill!=='Livre'
  if(r.op==='camera')return g.phase===3&&g.turn===i&&!g.test&&(p.myth||0)<2&&p.stats.Espólios>=2
  if(r.op==='net')return !g.phase&&g.turn===i&&!g.test&&!creatures.monsters(g).some(c=>c.net===i)&&targets(g,i,r).length>0
  if(r.when==='turn')return !g.test&&!g.phase&&g.turn===i&&(r.op!=='flee'||creatures.engaged(g,i).length>0)&&(r.op!=='banish'||targets(g,i,r).length>0)
  if(r.when==='dice'){
   if(!g.liveRoll||a.skill==='Livre')return false
   if(['nearby','shirt','carson'].includes(r.op)){
    const canReroll=g.players[a.i].mood!=='Fatigado'||a.dice.length>=2
    if(r.op==='carson')return p.focus.length>0&&canReroll
    return g.players[a.i].spot===p.spot&&(r.op==='shirt'||kit.clues(g,i)>0&&canReroll)
   }
   if(['watcher','dream'].includes(r.op)&&!a.dice.some(n=>n+a.adjust>=a.threshold))return false
   if(r.id.startsWith('hero:')&&['all','smoke'].includes(r.op)&&a.skill!=='Conhecimento')return false
   if(r.op==='districtPlus'&&![g.liveRoll.context,g.liveRoll.action].includes('Atacar'))return false
   if(['districtPlus','doomPlus'].includes(r.op)&&(!value(g,i,r)||!a.dice.some(x=>x<6)))return false
   if(r.op==='mateo'&&!p.stats.Espólios||r.op==='pay'&&!funds(p))return false
   if(r.op==='rain'&&(a.hits||!p.focus.includes('Determinação'))||r.op==='extraDie'&&(a.hits||!p.focus.length))return false
   if(r.op==='reckless'&&(p.stats.Atraso||!a.dice.some(n=>n+a.adjust<a.threshold)))return false
   if(!local||!fits(r,g.liveRoll.context,g.liveRoll.action)&&r.tts!==44500)return false
   if(r.op==='grit'&&!g.liveRoll.rerolled)return false
   // A associação dá o texto à arma: sem usar a arma, não há rerrolagem.
   if(r.weaponID&&!g.liveRoll.selected.includes(r.weaponID)&&
    (r.selectable||g.liveRoll.hands+r.weaponHands>kit.mod(g,i,'hands',2)))return false
   if(r.name==='Chave Prateada'&&!['Conhecimento','Observação'].includes(a.skill))return false
   if(['district','localDoom'].includes(r.op)&&!value(g,i,r))return false
   if(r.tts===42500&&!kit.clues(g,i)||r.tts===45000&&!p.stats.Espólios)return false
   if(r.tts===88600&&a.dice.length<2+Number(p.mood==='Fatigado'))return false
   if(r.tts===62303&&g.players.some((q,j)=>i!==j&&!q.defeated&&(q.spot===p.spot||kit.sameDistrict(g,i,j))))return false
   if(r.hands&&!g.liveRoll.selected.includes(r.id)&&g.liveRoll.hands+r.hands>kit.mod(g,i,'hands',2))return false
   if(r.bonus!==undefined&&!g.liveRoll.selected.includes(r.id)&&r.tts!==44500)return false
   if(r.op==='plus'&&!a.dice.some(x=>x<6))return false
   return !g.liveRoll.used.includes(r.id)
  }
  if(['before','beforeFocus','afterCollect'].includes(r.when))return false
  if(g.test)return false
  if(!r.when||r.when==='harm'||r.when==='shop')return false
  if(r.when==='attack'||r.when==='evade'||r.when==='action'){
   const action=actionName(r)
   const repeat=g.bonusAction?.repeat&&g.bonusAction.seat===i&&g.bonusAction.name===action
   const allowDelayed=g.bonusAction?.seat===i&&g.bonusAction.name===action&&g.bonusAction.allowDelayed
   if(!g.house&&p.stats.Atraso&&!allowDelayed)return false
   if(!g.house&&(!repeat&&(g.phase!==0||g.turn!==i||p.used.includes(action)||p.used.length>=kit.limit(g,i))))return false
   if(!g.house&&creatures.blocks(g,i)&&!['Atacar','Evadir'].includes(action)&&!['wither','ruin'].includes(r.op))return false
   if(r.op==='ruin')return targets(g,i,r).length>0
   if(r.op==='fund')return p.stats.Dinheiro<3
   if(r.op==='recruit')return g.piles.aliados.length>0&&funds(p)>=2+list(g,i).filter(r=>r.type==='Aliado').length
   if(r.when==='attack')return creatures.monsters(g).some(c=>c.spot===p.spot)
   if(r.when==='evade')return creatures.engaged(g,i).length>0
   if(r.op==='repeat')return p.used.length>0
   if(r.op==='delphinia')return p.stats.Espólios>0
   if(r.op==='ezra')return p.stats.Espólios>=2
   if(r.op==='bind'||r.op==='wither')return targets(g,i,r).length>0
   return true
  }
  if(r.when==='replacement')return false
  if(r.op==='club'&&funds(p)<2)return false
  if(spentTrigger(g.triggers?.[i]?.[r.when],r.id)||!triggered(g,i,r.when))return false
  if(r.nb&&!r.nb.split('|').includes(parentNb(area(g,i),creatures.map(g))))return false
  if(r.op==='ward'&&!countDoom(g,i)||['analyse','statue'].includes(r.op)&&!p.stats.Pistas)return false
  if(r.op==='car'&&!creatures.engaged(g,i).length)return false
  if(r.op==='cuffs'&&!creatures.monsters(g).some(c=>c.id===triggered(g,i,'human')))return false
  return true
 }
 function targets(g,i,r){
  const p=g.players[i]
  return creatures.monsters(g).filter(c=>['hunt','lure'].includes(r.op)||!creatures.info(g,c).locked&&(r.op==='bind'||r.op==='banish')||!['bind','banish'].includes(r.op)&&(c.spot===p.spot||r.op==='wither'&&creatures.map(g).adjacent?.[p.spot]?.includes(c.spot)))
 }
 function talents(g,i){return kit.talent(g,i).map(r=>({...r,available:canUse(g,i,r)}))}
 function view(g,i){
  return list(g,i).map(r=>({...r,reason:r.tradeLocked?'Efeito bloqueado após troca até a próxima fase de ação.':r.spent?'Efeito já usado neste período.':r.hands&&g.liveRoll&&g.roll.i===i&&!g.liveRoll.selected.includes(r.id)&&g.liveRoll.hands+r.hands>2?'Limite de duas mãos.':r.when==='dice'?'Aguarde uma rolagem compatível e confira o custo.':r.when==='action'?'Confira vez, engajamento, ações e custo.':r.when?'Aguarde o gatilho da carta.':'Efeito passivo ou resolução pela mesa.',available:canUse(g,i,r),value:value(g,i,r),combat:r.op==='flash'?combat(g,i):undefined,targetIDs:['bind','wither','storm','boost','car','net','ruin','banish','hunt','beast','flash'].includes(r.op)?targets(g,i,r).filter(c=>r.op!=='car'||c.engaged===i).map(c=>c.id):undefined}))
 }
 function score(g){
  const r=g.roll,l=g.liveRoll
  const bump=l?.adjust??0
  r.hits=r.dice.reduce((n,x)=>{const eff=x+bump;return n+Number(r.faces?r.faces.includes(eff):eff>=(r.threshold??5))+Number(!!l?.double&&eff===6)},r.extra||0)
  if(l?.double&&r.dice.some(x=>x+bump>6))r.ruleAlerts=['face_acima_6_gatilho_exato']
  else delete r.ruleAlerts
 }
 function prepare(g,i,skill,context,m={},spell=null){
  const p=g.players[i],inventory=list(g,i),selected=[],names=[],options=[]
  const carried=m.internalCarry||[]
  let hands=spell?.hands||0,bonus=0
  const capacity=kit.mod(g,i,'hands',2)
  const explicit=Array.isArray(m.selected)
  const action={storm:'Atacar',mist:'Evadir'}[spell?.op]
  const bound=(r,amount)=>r.during&&!unbound.includes(r.bonus)&&!r.during.split('|').some(d=>[context,action].includes(d)&&printed[d]===skill)?0:amount
  const candidates=inventory.filter(r=>r.bonus!==undefined||r.when==='before'||carried.includes(r.id))
  candidates.sort((a,b)=>Number(carried.includes(b.id))-Number(carried.includes(a.id))||bound(b,value(g,i,b))-bound(a,value(g,i,a)))
  for(const r of candidates){
   const alice=r.when==='before',fixed=carried.includes(r.id)
   const boxer=[993200,993400].includes(r.tts)
   const amount=r.bonus===undefined&&!alice?0:boxer?value(g,i,r):bound(r,value(g,i,r))
   // A Faca de Chefe também melhora a rerrolagem fora do ataque, mas só entra se for escolhida.
   const aside=!fits(r,context,action)
   const compatible=(!aside||r.tts===knife)&&(r.bonus!=='water'||amount>0)&&!(boxer&&skill==='Conhecimento'&&context==='Atacar')&&
    !(p.hero==='nathaniel-cho'&&context==='Atacar'&&r.weapon&&r.tts!==993200)
   const optional=!fixed&&(alice||r.hands>0)
   const useful=!aside&&(amount>0||boxer||extraText.includes(r.tts)||inventory.some(e=>e.weaponID===r.id&&!e.spent))
   const reason=fixed?'':r.tradeLocked?'Usada antes da troca nesta fase':!compatible?'Incompatível com '+context:!optional&&!useful?'Não altera um teste de '+skill:alice&&r.spent?'Usada na rodada':alice&&!amount?'Sem pistas':''
   const chosen=fixed||!reason&&(!optional||(explicit?m.selected.includes(r.id):alice?!!m.alice:useful&&!m.skip?.includes(r.id)&&hands+r.hands<=capacity))
   if(chosen){
    hands+=r.hands;selected.push(r.id);names.push(r.name);bonus+=amount
    if(alice)use(g,i,r)
   }
   options.push({id:r.id,name:r.name,hands:r.hands,amount,chosen,optional,reason})
  }
  if(explicit){const knownIds=new Set(inventory.map(r=>r.id));const unknown=m.selected.find(id=>!knownIds.has(id));check(!unknown,'Componente desconhecido ou indisponível: '+unknown,'unsupported_rule')}
  check(!explicit||m.selected.every(id=>selected.includes(id))&&new Set(m.selected).size===m.selected.length,'Seleção incompatível com o teste.','invalid_target')
  check(hands<=capacity,'Limite de mãos excedido.','hands_exceeded')
  if(skill==='Força'&&names.includes('Chave Inglesa')&&hands===1){bonus+=2;names.push('Mão livre +2')}
  const study=(p.study||0)+(p.studyActive||0)
  if(study){bonus+=study;names.push('Enciclopédia +'+study)}
  if(['Conhecimento','Observação'].includes(skill)&&p.focus.length>=kit.focusLimit(g,i)&&kit.has(g,i,'Mente Analítica')){bonus++;names.push('Mente Analítica')}
  const threshold=p.hero==='rex-murphy'||p.condition==='Amaldiçoado'?6:p.condition==='Abençoado'||kit.has(g,i,'Benção Sombria')?4:5
  const faces=p.hero==='nathaniel-cho'?(p.assets.includes('Derrotado')?[2,6]:[2,4,6]):undefined
  return {context,action,bonus,hands,capacity,selected,names,options,used:[],threshold,faces,adjust:Number(context==='Analisar'&&kit.has(g,i,'Tudo Faz Sentido')),double:names.includes('Espingarda')||names.includes('Mágica Verdadeira')}
 }
 function roll(g,i,skill,mod,context,m={},spell=null){
  const p=g.players[i],replacements=[]
  let focusSource
  if(m.beforeFocus)check(skill!=='Livre'&&g.auto,'Escolha uma proficiência para o teste.')
  if(skill!=='Livre'&&g.auto){
   const helper=list(g,i).find(r=>r.when==='beforeFocus'&&!r.spent)
   if(helper)focusSource={name:helper.name,options:focusChoices(g,i,kit,people)}
   if(m.beforeFocus){
    check(focusSource?.options.some(([key])=>key===m.beforeFocus),'Concentração indisponível antes do teste.')
    const [key,drop]=m.beforeFocus.split('|')
    focus(g,i,{key,drop});use(g,i,helper)
    if(!g.preview)trackResource(g,i,helper)
   }
   const smoke=kit.talent(g,i).find(r=>r.op==='smoke'&&!r.spent)
   if(smoke&&skill!=='Conhecimento')replacements.push({id:smoke.id,name:smoke.name,skill:'Conhecimento',cost:'1 horror'})
   const voice=list(g,i).find(r=>r.name==='Voz da Autoridade'&&!r.spent)
   if(voice&&p.focus.includes(skill)&&skill!=='Influência')replacements.push({id:voice.id,name:voice.name,skill:'Influência',cost:'uma vez por rodada'})
   if(context==='Evadir')for(const r of list(g,i)){
    if(r.tts===993400||r.tts===88500)replacements.push({id:r.id,name:r.name,skill:r.tts===993400?'Força':'Determinação',cost:'Sem custo'})
   }
   if(m.replaceSkill){
    check(!Array.isArray(m.replaceSkill),'Conflito de substituição: escolha apenas uma fonte por teste.','unsupported_rule')
    const effect=replacements.find(r=>r.id===m.replaceSkill)
    check(effect,'A substituição não está mais disponível.')
    const source=get(g,i,effect.id)
    skill=effect.skill;use(g,i,source)
    if(!g.preview)trackResource(g,i,source)
    if(source.op==='smoke')creatures.queue(g,losses(i,0,1,source.name))
   }
  }
  const raw=context==='Carta 57'
  const l=skill==='Livre'||!g.auto?{selected:[],hands:0,bonus:0,used:[],context,threshold:5,names:[]}:prepare(g,i,skill,context,m,spell)
  if(raw&&g.auto){
   l.threshold=p.condition==='Abençoado'?4:p.condition==='Amaldiçoado'?6:5
   l.names=p.condition?[p.condition]:[]
  }
  const base=skill==='Livre'?0:kit.skill(g,i,skill)
  const walker=skill!=='Livre'&&kit.walking(g,i)
  if(walker){mod--;l.names.push('Andarilho · −1 dado em '+walker.encounter)}
  if(skill!=='Livre')for(const c of creatures.engaged(g,i))if(creatures.info(g,c).rewards?.includes('penalidade_dados')){
   mod--;l.names.push(cards[c.key].name+' · −1 dado')
  }
  if(g.table.some(c=>c.owner===i&&c.penalty===skill)){mod--;l.names.push('Assustado · −1 dado')}
  check(Number.isInteger(base)&&Number.isInteger(mod))
  const fixedPool=g.test?.i===i&&Number.isInteger(g.test.dicePool)?g.test.dicePool:null
  const manualMod=Number.isInteger(m.mod)?m.mod:0
  if(fixedPool!=null)l.names.push('O Que Puder Ser Feito · '+fixedPool+' dado(s)')
  const totalCount=Math.max(1,Math.min(60,fixedPool!=null?fixedPool+manualMod:base+mod+l.bonus))
  if(g.preview)throw {plan:{...l,replacements,focusSource,skill,mod:fixedPool!=null?manualMod:mod,base:people[g.players[i].hero].skills[skill],effective:base,spell:spell?.name,spellHands:spell?.hands||0,count:totalCount}}
  for(const id of l.selected){const res=get(g,i,id);markUsed(g,i,res);trackResource(g,i,res)}
  if(l.names.includes('Mente Analítica')){const res=list(g,i,false).find(r=>r.name==='Mente Analítica'&&!r.tradeLocked);markUsed(g,i,res);trackResource(g,i,res)}
  if(l.adjust){const res=list(g,i,false).find(r=>r.name==='Tudo Faz Sentido'&&!r.tradeLocked);markUsed(g,i,res);trackResource(g,i,res)}
  if(p.condition!=='Abençoado'&&kit.has(g,i,'Benção Sombria')){const res=list(g,i,false).find(r=>r.name==='Benção Sombria'&&!r.tradeLocked);markUsed(g,i,res);trackResource(g,i,res)}
  if(skill!=='Livre'&&kit.has(g,i,'Coragem de Veterano')&&['Força','Determinação','Influência','Observação'].includes(skill)){const res=list(g,i,false).find(r=>r.name==='Coragem de Veterano'&&!r.tradeLocked);markUsed(g,i,res);trackResource(g,i,res)}
  if(skill!=='Livre'&&g.auto&&(p.study||p.studyActive)){recordCardUse(g,i,'Enciclopédia','Item',{pub:false});p.study=0;p.studyActive=0}
  if(walker)recordCardUse(g,i,'Andarilho','Talento',{pub:true})
  delete l.options
  g.liveRoll=l
  g.roll={i,skill,dice:dice(totalCount),initialCount:totalCount,mod:fixedPool!=null?manualMod:mod+l.bonus,threshold:l.threshold,extra:0,adjust:l.adjust||0,sequence:g.revision+1}
  l.one=g.roll.dice.includes(1)
  if(l.faces)g.roll.faces=l.faces
  score(g)
  l._meta={initialDice:[...g.roll.dice],initialHits:g.roll.hits,rerolls:0,rerolledDice:0,blessed:p.condition==='Abençoado'||kit.has(g,i,'Benção Sombria'),cursed:p.condition==='Amaldiçoado'}
 }
 function finishRoll(g,i){
  if(!g.liveRoll||g.roll.skill==='Livre'&&g.test?.name!=='Carta 57')return
  if(g.liveRoll.bookPenalty&&!g.roll.hits)creatures.queue(g,losses(i,0,g.liveRoll.bookPenalty,'Livro das Sombras',{noShield:true}))
  if(kit.has(g,i,'O Observador')){
   check(g.liveRoll.used.includes('base:O Observador')||!g.roll.dice.some(n=>n+g.roll.adjust>=g.roll.threshold),'O Observador exige rerrolar um sucesso.','mandatory_pending')
   if(g.roll.hits)emit(g,i,'passed')
  }
  const p=g.players[i]
  const bat=list(g,i).find(r=>r.tts===51400&&g.liveRoll.selected.includes(r.id))
  if(bat&&(g.liveRoll.one||g.roll.dice.includes(1))){
   kit.state(g,i,bat).damage=bat.damage+1
   if(bat.damage+1>=bat.hp)kit.discard(g,i,bat)
  }
  for(let j=0;j<(g.liveRoll.doomAfter||0);j++)doom(g,p.spot)
  if(p.hero==='nathaniel-cho'){
   if(p.assets.includes('Derrotado')){
    if(g.roll.hits)champion(p,true)
    else creatures.queue(g,losses(i,1,1,'Derrotado'))
   }else if(!g.roll.hits&&p.assets.includes('Campeão'))champion(p,false)
  }
  const hadBless=p.condition==='Abençoado',hadCurse=p.condition==='Amaldiçoado'
  if(hadBless&&!g.roll.hits||hadCurse&&g.roll.hits)p.condition=null
  if(!g.liveRoll._recorded){
   g.liveRoll._recorded=true
   recordRoll(g,i,{
    skill:g.roll.skill,
    context:normalizeContext(g.liveRoll.context,g.test),
    dice:g.roll.dice,
    hits:g.roll.hits,
    rerolls:g.liveRoll._meta?.rerolls||0,
    rerolledDice:g.liveRoll._meta?.rerolledDice||0,
    initialHits:g.liveRoll._meta?.initialHits,
    blessed:!!g.liveRoll._meta?.blessed,
    cursed:!!g.liveRoll._meta?.cursed,
    blessLost:hadBless&&!g.roll.hits,
    curseCleared:hadCurse&&!!g.roll.hits,
   })
  }
  if(!g.roll.hits)emit(g,i,'failed')
  if(g.liveRoll.curseAfter)condition(p,'Amaldiçoado',kit.has(g,i,'Benção Sombria'))
  if(g.liveRoll.one||g.roll.dice.includes(1))emit(g,i,'one')
  if(g.roll.skill==='Observação'&&p.hero==='wendy-adams-re'){
   // A reação só pode mover Wendy após a conclusão do encontro.
   const card=g.phase===2&&g.table.find(c=>c.owner===i&&c.encounter&&(!g.story||c.id===g.story.id))
   if(card)card.observed=true
   else emit(g,i,'observed')
  }
 }
 function reroll(g,i,m){
  const a=g.roll,l=g.liveRoll,p=g.players[i],r=m.resource?get(g,i,m.resource):null
  check(a?.i===i&&l,'O teste já terminou.')
  let ids=m.indices??[m.index]
  check(Array.isArray(ids)&&ids.length&&ids.every(j=>Number.isInteger(j)&&j>=0&&j<a.dice.length)&&new Set(ids).size===ids.length,'Escolha os dados.')
  let max=1
  check(!m.resource||r,'Componente de rerrolagem desconhecido.','unsupported_rule')
  if(r){
   check(canUse(g,i,r)&&r.when==='dice'&&!['cat','blast','rain','shirt','extraDie','reckless','carson','nearby'].includes(r.op),'Efeito de rerrolagem indisponível.','invalid_window')
   if(['watcher','dream'].includes(r.op))check(a.dice[ids[0]]+a.adjust>=a.threshold,'Selecione um sucesso.')
   if(r.hands&&!l.selected.includes(r.id)){l.hands+=r.hands;l.selected.push(r.id)}
   if(r.weaponID&&!l.selected.includes(r.weaponID)){l.hands+=r.weaponHands;l.selected.push(r.weaponID)}
   if(r.op==='dream'){
    if(m.action==='analyse'){check(p.stats.Pistas>0);analyse(g,i)}
    else event(g,'clue')
   }
   if(r.op==='pay'){pay(p,ids.length);max=ids.length}
   if(r.op==='mateo')spendLoot(g,i,1)
   if(r.tts===45000)spendLoot(g,i,1)
   if([88900,89700].includes(r.tts))l.doomAfter=(l.doomAfter||0)+1
   if(['many','isabelle','pact','voice'].includes(r.op))max=a.dice.length
   if(['district','localDoom','team','doomPlus','districtPlus'].includes(r.op))max=value(g,i,r)
   if(['all','mateo','portrait'].includes(r.op)&&ids.length===a.dice.length)max=a.dice.length
   if(r.op==='pact'&&!g.table.some(c=>c.owner===i&&cards[c.key].deck==='pactos'))draw(g,'pactos',i,'Mão')
   use(g,i,r);if(r.op!=='pay')l.used.push(r.id)
  }else if(g.test||m.cost){
   if(m.cost==='Pistas'){check(p.stats.Pistas>0,'Sem pistas.');p.stats.Pistas--}
   else if(m.cost!=='manual'){
    check(p.focus.includes(m.cost),'Escolha o custo da rerrolagem.')
    p.focus.splice(p.focus.indexOf(m.cost),1)
    if(kit.has(g,i,'Senso de Moda Impecável')||kit.has(g,i,'Ás de Paus'))max=a.dice.length
    else if(kit.has(g,i,'Olhar de Innsmouth'))max=Math.max(1,people[p.hero].sanity-p.stats.Sanidade)
    trigger(g,i,'focusSpent')
   }
  }
  // O dado só é lançado depois de pagar. A conferência em uma cópia recusa agora o que falharia depois.
  const harm=r&&(r.tts===89400||r.op==='portrait'?[1,0]:r.op==='voice'?[0,1]:r.op==='isabelle'?[1,1]:null)
  if(harm){
   const card={op:r.op,tts:r.tts}
   finishReroll(structuredClone(g),i,m,card,ids,max)
   charge(g,i,r,...harm,{op:'reroll',code:'reroll',m,card,ids,max},{},r.op==='isabelle'?'Custo de rerrolagem':r.name)
  }else finishReroll(g,i,m,r,ids,max)
 }
 function finishReroll(g,i,m,r,ids,max){
  const a=g.roll,l=g.liveRoll,p=g.players[i]
  const eligiblePlus=r?.op==='doomPlus'?a.dice.filter(n=>n<6).length:0
  if(r?.op==='doomPlus'){check(eligiblePlus>=max,'Menos dados elegíveis (< 6) do que perdições no espaço · resolva pela mesa.','unsupported_rule');check(ids.length===max,'Escolha a quantidade de dados indicada na carta.','invalid_target')}else check(ids.length<=max,'Escolha a quantidade de dados indicada na carta.','invalid_target')
  const changed=m.research||['plus','doomPlus','districtPlus'].includes(r?.op)
  const cost=Number(!changed&&p.mood==='Fatigado')+Number(r?.tts===88600)
  if(cost){
   const drops=m.drops
   check(Array.isArray(drops)&&drops.length===cost&&new Set(drops).size===cost&&drops.every(j=>Number.isInteger(j)&&j>=0&&j<a.dice.length&&!ids.includes(j)),'Escolha '+cost+' dado(s) para remover, diferentes dos que serão rerrolados.')
   a.dice=a.dice.filter((_,j)=>!drops.includes(j))
   ids=ids.map(j=>j-drops.filter(k=>k<j).length)
  }
  const research=list(g,i).find(r=>r.op==='research'&&!r.spent)
  if(m.research){
   check(!Array.isArray(m.research),'Conflito de substituição: escolha apenas uma fonte por rerrolagem.','unsupported_rule')
   const validSource=r?!['plus','doomPlus','districtPlus'].includes(r.op):Boolean(m.cost&&m.cost!=='manual')
   check(validSource&&ids.length===1&&research,'Anotações indisponíveis.','invalid_window')
   use(g,i,research)
  }
  for(const j of ids){
   if(m.research||['plus','doomPlus','districtPlus'].includes(r?.op)){check(a.dice[j]<6,'Escolha um dado menor que seis.');a.dice[j]++}
   else a.dice[j]=randomInt(1,7)+Number(l.selected.includes('base:Faca de Chefe de Cozinha'))
  }
  if(!changed)l.rerolled=true
  a.sequence=g.revision+1;a.changed=ids;l.one||=a.dice.includes(1)
  if(!r&&m.cost&&m.cost!=='manual'&&m.cost!=='Pistas'&&ids.length===1&&!p.focus.length&&kit.has(g,i,'Nove de Paus')){a.dice.push(...dice(1));recordCardUse(g,i,'Nove de Paus','Talento',{pub:true})}
  score(g)
  if(l._meta){l._meta.rerolls++;l._meta.rerolledDice+=ids.length}
  if(r)trackResource(g,i,r)
  if(m.research){const notesCard=list(g,i,false).find(x=>x.op==='research');if(notesCard)trackResource(g,i,notesCard)}
 }

 function actionName(r){
  if(r.when==='attack')return 'Atacar'
  if(r.when==='evade')return 'Evadir'
  if(r.op==='travel')return 'Mover'
  return r.name
 }
 function spendLoot(g,i,n){
  const p=g.players[i]
  check(Number.isInteger(n)&&n>=0&&p.stats.Espólios>=n,'Espólios insuficientes.')
  p.stats.Espólios-=n
  const witch=list(g,i).find(r=>r.op==='repeat'&&!r.spent)
  if(n&&witch){p.stats.Espólios++;if(g.auto)p._lootGained=true;kit.state(g,i,witch).roundUsed=g.round}
 }
 function cast(g,i,m,reaction=null){
  const r=get(g,i,m.id),p=g.players[i]
  check(r?.cost&&(reaction?r.op===reaction&&!r.spent:!['shield','holdDarkness'].includes(r.op)&&canUse(g,i,r)),'Feitiço indisponível.')
  const enemy=targets(g,i,r).find(c=>c.id===m.target)
  if(['bind','wither','storm','boost','beast','hunt','lure'].includes(r.op))check(enemy,'Escolha um alvo válido.')
  if(r.op==='flash'){
   check(enemy&&combat(g,i).includes(m.action),'Escolha o monstro e uma ação de combate disponível.')
   spend(g,i,m.action)
  }else if(!reaction&&r.op!=='assist'&&!['turn','opening'].includes(r.when))spend(g,i,actionName(r),['wither','ruin'].includes(r.op))
  if(['ruin','banish'].includes(r.op))check(enemy,'Escolha um monstro.')
  const loot=m.loot??0
  check(loot<=r.cost)
  spendLoot(g,i,loot)
  const cost=r.cost-loot,agnes=p.hero==='agnes-baker',blood=agnes&&!!m.blood&&cost>0
  if(m.book){
   const book=list(g,i,false).find(x=>x.tts===89500&&!x.spent)
   check(book&&cost>0&&!blood,'O Livro exige horror a pagar e só pode ser usado uma vez por rodada.')
   use(g,i,book)
   if(!g.preview)trackResource(g,i,book)
  }
  use(g,i,r)
  if(!g.preview)trackResource(g,i,r)
  if(r.op==='tempest')check(creatures.isSpace(m.place,g),'Escolha o espaço da tempestade.')
  if(['liturgy','astral'].includes(r.op)){
   check(creatures.isSpace(m.place,g)&&m.place!==creatures.closedSpot(g),'Escolha um espaço acessível.')
   if(r.op==='astral')check(m.place!==p.spot,'Escolha outro espaço.')
   else if(!g.preview)doom(g,m.place)
  }
  const task={type:'cast',beforeFocus:m.beforeFocus,replaceSkill:m.replaceSkill,selected:m.selected,place:m.place,i,id:r.id,op:r.op,target:enemy?.id,bonus:agnes&&(loot||blood)?2:0,alice:!!m.alice,skip:Array.isArray(m.skip)?m.skip:[]}
  if(m.book)task.bookPenalty=2*r.cost
  if(r.op==='flash')task.action=m.action
  if(g.preview)return continueCast(g,task)
  ;(g.steps??=[]).unshift(losses(i,blood?cost:0,blood||m.book?0:cost,r.name,{noShield:true,spell:true}),task)
  return 'Lançamento de feitiço'
 }
 function continueCast(g,t){
  const {i,op}=t,p=g.players[i],r=get(g,i,t.id)
  if(!r)return
  const enemy=creatures.monsters(g).find(c=>c.id===t.target)
  let mod=t.bonus-Number(['wither','assist','boost','heal','tempest','summon','holdDarkness'].includes(op))
  if(op==='bind')mod+=creatures.info(g,enemy).evade
  if(op==='ruin')mod++
  if(op==='banish'||op==='flash')mod--
  if(op==='storm')mod+=creatures.info(g,enemy).attack
  if(op==='mist')mod+=Math.min(...creatures.engaged(g,i).map(c=>creatures.info(g,c).evade))
  trigger(g,i,'cast')
  const interrupt=['assist','shield','boost','holdDarkness','lure','courage','beast','flash'].includes(op)
  if(interrupt){
   // Guarde a rolagem original e seus custos fora da vista dos clientes.
   g.suspended={roll:g.roll??null,liveRoll:g.liveRoll??null,test:g.test??null,steps:g.steps,skip:t.skip,spell:r}
   g.steps=[]
  }
  // A alocação do custo pode ter descartado a aliada desde a prévia.
  if(t.beforeFocus&&!list(g,i).some(a=>a.when==='beforeFocus'&&!a.spent)){
   delete t.beforeFocus;delete t.replaceSkill
  }
  // Água Benta e Faca Enfeitiçada consultam o monstro do ataque ou da evasão.
  if(['storm','mist'].includes(op))g.test={i,name:actionName(r),spot:p.spot,id:enemy?.id}
  roll(g,i,'Conhecimento',mod,'Feitiço',t,t.bookPenalty?{...r,hands:r.hands+1}:r)
  if(t.bookPenalty)g.liveRoll.bookPenalty=t.bookPenalty
  g.roll.extra=t.extra||0
  score(g)
  const name=interrupt?r.name:actionName(r)
  if(name==='Atacar'&&!enemy.exhausted&&!g.astral)creatures.setState(enemy,i)
  g.test={i,name,spot:p.spot,id:enemy?.id}
  if(!['Atacar','Evadir'].includes(name))g.test.ability={op,resource:r.id,place:t.place,action:t.action}
 }
 function resumeTest(g,i,hits=0,cancel=false){
  const t=g.test,s=g.suspended
  const {op}=t.ability,carried=g.liveRoll.selected.filter(id=>get(g,i,id)?.hands)
  g.test=s.test;g.roll=s.roll;g.liveRoll=s.liveRoll;g.steps.push(...s.steps);g.suspended=null
  if(op==='assist'){
   g.roll.extra=(g.roll.extra||0)+hits;score(g)
  }else if(op==='holdDarkness'&&hits&&!cancel){
   const pending=s.steps[0]
   check(pending?.type==='reckonEffect','Acerto de Contas indisponível.')
   ;(g.blockedReckon??=[]).push(pending.effect.source)
   g.log.push({i,text:'Manter a Escuridão Afastada · impediu '+pending.effect.title+' nesta fase do Mito'})
  }else if(op==='lure'&&hits&&!cancel){
   const activation=s.steps[0]
   check(activation?.type==='activate'&&activation.id===t.id)
   activation.lure=i
  }else if(op==='courage'){
   const harm=s.steps[0]
   harm.horror=Math.max(0,harm.horror-hits)
  }else if(op==='shield'){
   const harm=s.steps[0]
   harm.damage=Math.max(0,harm.damage-hits)
  }else if(op==='flash'&&!cancel){
   const enemy=creatures.monsters(g).find(c=>c.id===t.id)
   const name=t.ability.action
   if(!enemy){g.log.push({i,text:t.name+' · alvo não está mais disponível; ação pai encerrada'});return t.name+' · alvo removido · ação pai encerrada'}
   if(hits){
    if(!creatures.info(g,enemy).locked)creatures.setState(enemy,null,true)
    damageMonster(g,i,enemy,1)
   }
   if(name==='Atacar'&&g.table.includes(enemy)){
    if(!enemy.exhausted)creatures.setState(enemy,i)
    const info=creatures.info(g,enemy)
    g.test={i,name,id:t.id,spot:t.spot}
    roll(g,i,info.attackSkill||'Força',info.attack,name,{internalCarry:carried})
   }else if(name==='Atacar'){g.log.push({i,text:t.name+' · alvo derrotado antes do ataque; ação pai encerrada'})}else if(name==='Evadir'){
    const remaining=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked)
    if(remaining.length){
     g.test={i,name,spot:t.spot}
     roll(g,i,'Observação',Math.min(...remaining.map(c=>creatures.info(g,c).evade)),name,{internalCarry:carried})
    }
   }
  }else if(op==='beast'&&!cancel){
   const enemy=creatures.monsters(g).find(c=>c.id===t.id)
   if(!enemy){g.log.push({i,text:t.name+' · alvo não está mais disponível; ação pai encerrada'});return t.name+' · alvo removido · ação pai encerrada'}
   if(!enemy.exhausted)creatures.setState(enemy,i)
   g.test={i,name:'Atacar',id:t.id,spot:t.spot}
   if(!hits)roll(g,i,creatures.info(g,enemy).attackSkill||'Força',creatures.info(g,enemy).attack,'Atacar',{internalCarry:carried},s.spell)
   else{
    const threshold=g.players[i].condition==='Amaldiçoado'?6:g.players[i].condition==='Abençoado'?4:5
    g.liveRoll={context:'Atacar',threshold,used:[],selected:[],names:['A Fera Interior · cinco dados'],hands:0}
    g.roll={i,skill:'Força',mod:0,extra:0,adjust:0,threshold,dice:dice(5),initialCount:5,sequence:g.revision+1}
    g.liveRoll.one=g.roll.dice.includes(1);score(g)
   }
  }else if(op==='boost'&&!cancel){
   const enemy=creatures.monsters(g).find(c=>c.id===t.id)
   if(!enemy){g.log.push({i,text:t.name+' · alvo não está mais disponível; ataque pai encerrado'});return t.name+' · alvo removido · ataque pai encerrado'}
   if(!enemy.exhausted)creatures.setState(enemy,i)
   roll(g,i,creatures.info(g,enemy).attackSkill||'Força',creatures.info(g,enemy).attack,'Atacar',{skip:s.skip,internalCarry:carried},s.spell)
   g.roll.extra=hits;score(g)
   g.test={i,name:'Atacar',id:t.id,spot:t.spot}
  }
  return t.name+' · '+(cancel?'encerrado manualmente':hits+' sucesso(s)')
 }
 function resolveAbility(g,i,t,hits,m){
  const p=g.players[i],{op,resource}=t.ability,r=get(g,i,resource)
  const enemy=creatures.monsters(g).find(c=>c.id===t.id)
  check(r,'Recurso removido. Finalize manualmente.')
  if(op==='tempest'){
   for(const c of creatures.monsters(g).filter(c=>c.spot===t.ability.place))damageMonster(g,i,c,hits)
   doom(g,t.ability.place)
  }else if(op==='summon'&&hits){
   const k=g.piles[area(g,i)]?.shift()
   if(k){
    g.discards[cards[k].deck].push(k)
    if(cards[k].deck==='eventos'){
     const token=g.tokens.find(t=>t.type==='Pista'&&t.spot===area(g,i))
     if(token){remove(g,token);if(gainClue(g,i))emit(g,i,'districtClue')}
    }
   }
  }else if(op==='travel'||op==='portal'){
   const spaces=op==='travel'?creatures.moves(g,i,hits+2).map(x=>x.spot):hits?[...new Set(g.tokens.filter(x=>x.type==='Perdição'&&x.spot!==creatures.closedSpot(g)).map(x=>x.spot))]:[]
   if(spaces.length)creatures.queue(g,{type:'pickMove',i,range:op==='travel'?hits+2:null,portal:op==='portal',title:r.name+' · destino',spaces:[...new Set([p.spot,...spaces])]})
   if(op==='travel')trigger(g,i,'moved')
  }else if(hits){
   if(op==='enchant')creatures.queue(g,{type:'response',i,id:708300})
   if(op==='scry')creatures.queue(g,{type:'scry',i,left:hits,serial:g.revision,seen:[]})
   if(op==='hunt'&&enemy){
    const c=kit.state(g,i,r)
    c.zone='Associado';c.owner=null;c.attached=enemy.id
   }
   if(op==='liturgy')creatures.queue(g,{type:'effects',i,batch:[{title:r.name,result:'liturgy',optional:true,spot:t.ability.place,hits}]})
   if(op==='astral'){
    p.limit++;g.astral={i,spot:t.ability.place,origin:p.spot};p.spot=t.ability.place
   }
   if(op==='ruin'&&enemy&&creatures.info(g,enemy).remaining<=hits)defeatMonster(g,i,enemy)
   if(op==='banish'&&enemy){
    const spaces=creatures.unstable(g)
    if(spaces.length===1){creatures.setState(enemy);enemy.spot=spaces[0];creatures.engage(g,enemy)}
    else creatures.queue(g,{type:'effects',i,batch:[{title:r.name,result:'banish',id:enemy.id}]})
   }
   if(op==='bind'){check(enemy);creatures.setState(enemy,null,true)}
   if(op==='wither'){check(enemy);damageMonster(g,i,enemy,hits)}
   if(op==='heal')heal(g,i,r,m,hits)
   if(op==='gold')p.stats.Dinheiro+=hits
   if(op==='job')p.stats.Dinheiro+=2
   if(op==='bag'){
    const c=kit.state(g,i,r)
    for(const k of c.stored?.splice(0)||[])put(g,k,'Mão',i)
    kit.discard(g,i,r)
   }
  }
  return r.name+' · '+hits+' sucesso(s)'
 }
 function activate(g,i,m){
  const p=g.players[i],r=get(g,i,m.id)
  check(r,'Componente ou habilidade desconhecida.','unsupported_rule')
  check(canUse(g,i,r),'Esse efeito não está disponível agora.','invalid_window')
  if(r.cost)return cast(g,i,m)
  const {op,when}=r
  if(when==='dice'){
   if(['carson','nearby','shirt','rain','extraDie','reckless'].includes(op)){
    const a=g.roll
    if(['carson','extraDie','rain'].includes(op)){
     const cost=op==='rain'?'Determinação':m.cost
     check(p.focus.includes(cost),'Escolha uma concentração.');p.focus.splice(p.focus.indexOf(cost),1)
    }
    if(op==='carson'||op==='nearby'){
     const tester=g.players[a.i]
     let ids=m.indices
     check(Array.isArray(ids)&&ids.length&&ids.length<=(op==='carson'?1:kit.clues(g,i))&&new Set(ids).size===ids.length&&ids.every(j=>Number.isInteger(j)&&j>=0&&j<a.dice.length),'Escolha os dados.')
     if(tester.mood==='Fatigado'){
      const drops=m.drops
      check(Array.isArray(drops)&&drops.length===1&&Number.isInteger(drops[0])&&drops[0]>=0&&drops[0]<a.dice.length&&!ids.includes(drops[0]),'Escolha 1 dado para remover, diferente dos que serão rerrolados.')
      a.dice=a.dice.filter((_,j)=>j!==drops[0])
      ids=ids.map(j=>j-Number(drops[0]<j))
     }
     for(const j of ids)a.dice[j]=randomInt(1,7)+Number(g.liveRoll.selected.includes('base:Faca de Chefe de Cozinha'))
     if(op==='carson')restore(g,i,'Sanidade')
     a.changed=ids;g.liveRoll.rerolled=true
    }else if(op==='shirt'){
     const s=kit.state(g,i,r);s.damage=r.damage+1;a.extra+=2
     if(s.damage>=r.hp)kit.discard(g,i,r)
    }else if(op==='rain')a.extra++
    else{
     const n=op==='extraDie'?1:a.dice.filter(x=>x+a.adjust<a.threshold).length
     if(op==='reckless')p.stats.Atraso=1
     a.dice.push(...dice(n));g.liveRoll.used.push(r.id)
    }
    a.sequence=g.revision+1;score(g);g.liveRoll.one||=a.dice.includes(1)
    if(g.liveRoll._meta){g.liveRoll._meta.rerolls++;g.liveRoll._meta.rerolledDice+=(m.indices?.length||1)}
    trackResource(g,i,r)
    if(op==='extraDie'&&!a.hits)creatures.queue(g,{type:'effects',i,batch:[{...effect(p.hero,'failed','twice'),title:r.name}]})
    use(g,i,r)
   }else if(op==='cat'||op==='blast'){
    if(op==='cat'){g.roll.extra+=2;score(g);if(g.liveRoll?._meta){g.liveRoll._meta.rerolls++;g.liveRoll._meta.rerolledDice++}}
    else{
     for(const c of creatures.engaged(g,i))damageMonster(g,i,c,5,true)
     if(g.test&&!creatures.monsters(g).some(c=>c.id===g.test.id)){g.test=null;g.liveRoll=null}
    }
    trackResource(g,i,r)
    kit.discard(g,i,r)
   }else reroll(g,i,{...m,resource:r.id})
   return r.name+' · '+g.roll.hits+' sucesso(s)'
  }
  if(op==='repeat'){
   const index=p.used.indexOf(m.action)
   check(index>=0)
   p.witchRepeat=m.action
   p.used[index]=r.name
   trackResource(g,i,r)
   return 'Repetição liberada · '+m.action
  }
  if(when==='action')spend(g,i,actionName(r))
  if(op==='specter'){doom(g,p.spot);condition(p,'Fatigado');trackResource(g,i,r);kit.discard(g,i,r);return 'Espectro descartado'}
  const state=kit.state(g,i,r)
  if(op==='net'){
   const c=targets(g,i,r).find(c=>c.id===m.target)
   check(c&&c.net==null);c.net=i;creatures.setState(c,null,true)
  }else if(op==='camera'){
   spendLoot(g,i,2);p.myth=(p.myth||0)+1;g.mythDetail=event(g,'camera')
  }else if(op==='amulet')charge(g,i,r,0,1,{op:'amulet'},{direct:true})
  else if(op==='fund')p.stats.Dinheiro+=3+2*Number(kit.has(g,i,'Senso de Moda Impecável'))
  else if(op==='recruit'){pay(p,2+list(g,i).filter(a=>a.type==='Aliado').length);draw(g,'aliados',i,'Mão')}
  else if(op==='flee')charge(g,i,r,0,1,{op:'flee'})
  else if(op==='life'||op==='mind')heal(g,i,r,m,1)
  else if(op==='delphinia'){spendLoot(g,i,1);focus(g,i,m,true)}
  else if(op==='serum'){
   restore(g,i,'Vida',99);restore(g,i,'Sanidade',99);focus(g,i,m,true)
   kit.discard(g,i,r)
  }else if(op==='ezra'){
   spendLoot(g,i,2);charge(g,i,r,0,1,{op:'ezra'},{direct:true})
  }else if(op==='job'||op==='bag'){
   g.test={i,name:r.name,spot:p.spot,ability:{op,resource:r.id}}
   roll(g,i,r.skill||'Observação',op==='bag'?-1:0,r.name,m)
  }else if(op==='whisky'||op==='car'){
   if(op==='whisky'){state.horror=r.horror+1;p.stats.Dinheiro+=2}
   else{
    const c=creatures.engaged(g,i).find(c=>c.id===m.target)
    check(c);damageMonster(g,i,c,2);state.damage=r.damage+2
   }
   if(r.san&&state.horror>=r.san||r.hp&&state.damage>=r.hp)kit.discard(g,i,r)
  }else if(op==='club'){
   pay(p,2)
   const n=dice(1)[0];p.stats.Dinheiro+=n
   g.log.push({i,text:'Clube Clover · −$2 · +$'+n})
  }else if(op==='ward')remove(g,g.tokens.find(t=>t.type==='Perdição'&&t.spot===p.spot))
  else if(op==='cuffs'){
   const c=creatures.monsters(g).find(c=>c.id===triggered(g,i,'human'))
   damageMonster(g,i,c,creatures.info(g,c).hp)
  }else if(op==='focus')focus(g,i,m)
  else if(op==='restore')restore(g,i,'Sanidade')
  else if(op==='analyse'||op==='statue'){
   if(op==='statue')charge(g,i,r,0,1,{op:'analyse'})
   else analyse(g,i)
  }else check(false,'Operação não suportada para este componente.','unsupported_rule')
  use(g,i,r)
  trackResource(g,i,r)
  const window=g.triggers?.[i]?.[when]
  if(window)(window.used??=[]).push(r.id)
  return r.name+(g.steps?.some(t=>t.type==='paid'&&t.title===r.name)?' · sofre a perda e depois usa o efeito':' · efeito aplicado')
 }
 function buy(g,i,c,m,half=false,reputation=0){
  let price=kit.definition(c.key)?.price
  check(c.zone==='Vitrine'&&price&&g.auto,'Escolha um item da vitrine.')
  price+=surcharge(g,i)
  if(half)price=half==='floor'?Math.floor(price/2):Math.ceil(price/2)
  else if(m.discount){
   const card=get(g,i,m.discount)
   check(card?.when==='shop'&&!card.spent&&!reputation,'Descontos não são cumulativos no mesmo item.')
   price=Math.ceil(price/2);use(g,i,card);trackResource(g,i,card)
  }
  if(reputation)price=Math.max(1,price-reputation)
  pay(g.players[i],price)
  recordShopBuy(g,i,cards[c.key]?.name,price)
  return price
 }
 return {weapons,score,canUse,actionName,restore,talents,finishRoll,trigger,received,clue,gainClue,sheetClue,analyse,cleanse,focus,heal,damageMonster,defeatMonster,view,roll,reroll,cast,continueCast,activate,charge,paid,resolveAbility,buy,spendLoot,resumeTest}
}
