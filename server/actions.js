import {randomInt} from './random.js'
import {funds,pay} from './funds.js'
import {emit,stamp} from './effects.js'
import {onEchoesLinkSuccess,findCodex,virtualAttackTargets,applyVirtualDamage,onSilenceDeviceSuccess,addCodex,backCodex,findOrDrawGangMonster,keyWhisperCheck,spawnBystander,districtOf,spawnEpic,RLYEH_BRANCHES} from './scenario.js'
import {EPIC_TTS} from './scenarios-data.js'
import {recordMonsterDamage,recordMonsterEvade,recordMoveSteps,recordWardDoom} from './metrics.js'
export function actions({people,check,creatures,remove,kit,powers,cards,put,take,onAttackEngage}){
 function reasons(g,i,name,{allowEngaged=false,additional=false,repeat=false}={}){
  const p=g.players[i],granted=g.bonusAction?.seat===i&&g.bonusAction.name===name
  const bonus=additional||granted,issues=[]
  if(!bonus&&g.phase!==0)issues.push('A fase atual não é a de ação.')
  if(p.stats.Atraso&&!additional&&!(granted&&g.bonusAction.allowDelayed))issues.push('Você está atrasado. Pule uma ação para levantar o marcador (§419.2).')
  if(!bonus&&g.turn!==i)issues.push('Vez de '+g.players[g.turn].name+'.')
  if(!bonus&&p.used.length>=kit.limit(g,i))issues.push('Você já usou todas as ações do turno.')
  const repeating=repeat||granted&&g.bonusAction.repeat
  if(p.used.includes(name)&&!repeating&&!(name==='Atacar'&&kit.mod(g,i,'repeatAttack')))issues.push('Ação repetida nesta rodada.')
  if(!allowEngaged&&creatures.blocks(g,i)&&!['Concentrar','Evadir','Atacar'].includes(name)&&!(name==='Defender'&&kit.mod(g,i,'wardEngaged')))issues.push('Engajado com um monstro que restringe esta ação.')
  return issues
 }
 function restrictions(g,i,name,options){
  const p=g.players[i],issues=reasons(g,i,name,options),here=creatures.monsters(g).filter(c=>c.spot===p.spot)
  if(name==='Defender'&&!g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição')&&!(kit.has(g,i,'Melodia Cativante')&&here.some(c=>!c.exhausted)))issues.push('Não há perdição no seu espaço.')
  if(name==='Mover'&&g.astral)issues.push('Projeção Astral não permite movimento.')
  if(name==='Analisar'&&!p.stats.Pistas)issues.push('Obtenha uma pista antes de analisar.')
  if(name==='Atacar'&&!here.length&&!virtualAttackTargets(g,p.spot,cards).length)issues.push('Não há monstro no seu espaço.')
  if(name==='Evadir'&&!creatures.engaged(g,i).some(c=>!creatures.info(g,c).locked))issues.push('Não há monstros engajados dos quais seja possível evadir.')
  if(name==='Concentrar'&&!kit.focusLimit(g,i))issues.push('Seu limite de concentração é zero.')
  if(name==='Trocar'&&!g.players.some((q,j)=>i!==j&&!q.defeated&&(q.spot===p.spot||kit.has(g,i,'Duque')&&kit.sameDistrict(g,i,j))))issues.push('Não há outro investigador ao alcance.')
  return issues
 }
 function spend(g,i,name,exception=false){
  const p=g.players[i],bonus=g.bonusAction?.seat===i&&g.bonusAction.name===name
  check(!p.defeated&&!g.test,'Resolva o teste ou substitua o investigador derrotado.')
  const issues=reasons(g,i,name,{allowEngaged:exception})
  check(g.house||!issues.length,issues.join(' '))
  if(g.triggers)delete g.triggers[i]
  g.liveRoll=null
  if(bonus){p.limit=(p.limit??2)+1;g.bonusAction=null}
  if(p.witchRepeat&&!bonus)delete p.witchRepeat
  p.used.push(name)
  keyWhisperCheck(g,i,name,cards,creatures)
 }
 function begin(g,i,m){
  const {name}=m,p=g.players[i],h=people[p.hero]
  const chapterTests=['Carta 9','Carta 25','Carta 32','Carta 33','Carta 34','Carta 35','Carta 36','Carta 44','Carta 45','Carta 46','Carta 50','Carta 57','Carta 61','Carta 77','Carta 78','Carta 82','Carta 83','Carta 95','Carta 96','Carta 97','Carta 110','Carta 113','Carta 114','Carta 115','Carta 116','Carta 123','Carta 126','Carta 141','Carta 154']
  check(['Mover','Concentrar','Analisar','Defender','Atacar','Evadir',...chapterTests].includes(name))
  const bonusPool=g.bonusAction?.seat===i&&g.bonusAction.name===name&&Number.isInteger(g.bonusAction.dicePool)?g.bonusAction.dicePool:null
  if(!m.noAction)spend(g,i,name)
  if(name==='Mover'){
   const move=creatures.journey(g,i,m.spot)
   check(g.house||!move.issues.length,move.issues.join(' '))
   const cost=Math.min(move.cost,funds(p))
   pay(p,cost)
   creatures.relocate(g,i,move.spot);powers.trigger(g,i,'moved')
   recordMoveSteps(g,i,move.path.length||1)
   const before=p.distance||0;p.distance=before+move.path.length
   if(move.steps>2){
    const tr=kit.list(g,i,false).find(r=>r.transport&&!r.tradeLocked)
    if(tr){const st=kit.state(g,i,tr);if(st)st.usedPhase=stamp(g,'phase')}
   }
   if(before<3&&p.distance>=3)emit(g,i,'distance')
   return 'Moveu · '+(move.path.join(' → ')||move.spot)+(cost?' · −$'+cost+(move.travelCost?' (rota $'+move.travelCost+')':''):'')
  }
  if(name==='Concentrar'){
   for(const c of creatures.engaged(g,i))creatures.events.enqueue(g,i,c,'apos_concentrar')
   if(p.mood==='Fatigado')p.mood=null
   powers.focus(g,i,m);emit(g,i,'concentrated',m.key);return 'Concentração · '+m.key
  }
  let skill='Observação',mod=m.mod??0,id=null
  check(Number.isInteger(mod)&&Math.abs(mod)<=30,'Modificador inválido.')
  if(name==='Analisar')check(g.house||p.stats.Pistas,'Obtenha uma pista antes de analisar.')
  if(name==='Defender'){
   skill=findCodex(g,cards,79)?.side==='front'&&m.useInfluence?'Influência':'Conhecimento'
   check(g.house||kit.has(g,i,'Melodia Cativante')||g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição'),'Não há perdição no seu espaço.')
  }
  if(name==='Atacar'){
   const virtual=virtualAttackTargets(g,p.spot,cards).find(v=>v.id===m.id)
   if(virtual){
    skill='Força';mod+=virtual.attack;id=virtual.id
   }else{
    const c=creatures.monsters(g).find(c=>c.id===m.id&&c.spot===p.spot)
    if(!c&&g.house)return 'Atacar · resolva o alvo manualmente'
    check(c,'Escolha um monstro no seu espaço.')
    if(g.preview&&creatures.info(g,c).concealed)check(false,'Ataque a carta encoberta para revelar a face de engajamento.')
    if(creatures.info(g,c).form&&creatures.info(g,c).form!=='monstro'){
     creatures.events.transfer(g,i,c)
     return 'Monstro transformado ao engajar'
    }
    skill=creatures.info(g,c).attackSkill||'Força';mod+=creatures.info(g,c).attack;id=c.id
    const wasEngaged=creatures.engaged(g,i).includes(c)
    // Guia 403.6 · atacar um exausto não provoca engajamento.
    if(!c.exhausted&&!g.astral)creatures.setState(c,i)
    if(c.engaged===i&&!g.preview){
     const react=!wasEngaged&&onAttackEngage?.(g,i,c)
     if(react)(g.steps??=[]).unshift(react)
     const entered=creatures.events.enter(g,i,c,true)
     if(entered||react){
      creatures.queue(g,{type:'afterEngageAttack',i,id:c.id,skill,mod,options:{selected:m.selected,skip:m.skip,beforeFocus:m.beforeFocus,replaceSkill:m.replaceSkill,alice:m.alice},extra:{...(m.scenarioClues?{scenarioClues:m.scenarioClues}:{}),...(bonusPool!=null?{dicePool:bonusPool}:{})}})
      return 'Engajamento antes do ataque'
     }
    }
   }
  }
  if(name==='Evadir'){
   const enemies=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked)
   if(!enemies.length&&g.house)return 'Evadir · resolva manualmente'
   check(enemies.length,'Não há monstros engajados.')
   mod+=Math.min(...enemies.map(c=>creatures.info(g,c).evade))
  }
  if(name==='Carta 9'){skill='Conhecimento';mod-=2}
  if(name==='Carta 25'){skill='Conhecimento';mod-=1}
  if(['Carta 32','Carta 33','Carta 34','Carta 35','Carta 36'].includes(name)){
   skill=m.skill||'Conhecimento';mod=m.mod??-2
  }
  if(['Carta 44','Carta 45','Carta 46','Carta 50'].includes(name)){
   skill=m.skill||'Influência';mod=m.mod??0;if(name==='Carta 44')id=m.id||m.targetMonsterId||null
  }
  if(name==='Carta 57'){
   skill='Livre';mod=m.clues??m.mod??1
  }
  if(['Carta 123','Carta 126','Carta 154'].includes(name)){
   skill='Conhecimento';mod=m.mod??(name==='Carta 123'?0:-1)
  }
  if(name==='Carta 141'){
   skill='Observação';mod=m.mod??0
  }
  if(['Carta 61','Carta 77','Carta 110'].includes(name)){skill='Influência';mod=m.mod??(name==='Carta 110'?-2:0)}
  if(['Carta 78','Carta 82'].includes(name)){skill='Observação';mod=m.mod??-1}
  if(['Carta 83','Carta 95','Carta 96','Carta 113'].includes(name)){skill='Conhecimento';mod=m.mod??0}
  if(['Carta 97','Carta 114','Carta 116'].includes(name)){skill='Determinação';mod=m.mod??0}
  if(name==='Carta 115'){skill='Força';mod=m.mod??0}
  g.test={i,name,spot:p.spot,id,...(m.sealId?{sealId:m.sealId}:{}),...(m.scenarioClues?{scenarioClues:m.scenarioClues}:{}),...(m.gang?{gang:m.gang}:{}),...(m.rival?{rival:m.rival}:{}),...(bonusPool!=null?{dicePool:bonusPool}:{})}
  powers.roll(g,i,skill,mod,name,m)
  return name+' · '+skill+' · '+g.roll.dice.join(' ')+' · '+g.roll.hits+' sucesso(s)'
 }
 function resolve(g,i,m){
  const t=g.test,p=g.players[i],hits=g.roll?.hits
  check(t&&t.i===i&&g.roll.i===i,'Não há teste seu para resolver.')
  const boxing=g.liveRoll?.selected?.includes('base:Luvas de Boxe')
  if(!m.manual)powers.finishRoll(g,i)
  if(g.suspended)return powers.resumeTest(g,i,m.manual?0:hits,!!m.manual)
  g.test=null;g.liveRoll=null
  if(m.manual)return t.name+' · efeitos assumidos pela mesa'
  check(p.spot===t.spot,'Local alterado. Corrija a posição ou resolva manualmente.')
  if(t.ability)return powers.resolveAbility(g,i,t,hits,m)
  const count=m.count??hits
  check(Number.isInteger(count)&&count>=0&&count<=hits)
  if(t.name==='Analisar'){
   const n=Math.min(count,p.stats.Pistas)
   return 'Analisar · '+powers.analyse(g,i,n,{action:true,hits})
  }
  if(t.name==='Defender'){
   const ids=m.exhaust||[]
   check(Array.isArray(ids)&&new Set(ids).size===ids.length&&(!ids.length||kit.has(g,i,'Melodia Cativante')&&count+ids.length<=hits),'Cada monstro exige um sucesso disponível.')
   for(const id of ids){
    const c=creatures.monsters(g).find(c=>c.id===id&&c.spot===p.spot&&!c.exhausted)
    check(c,'Monstro indisponível.');creatures.setState(c,null,true)
   }
   const tokens=g.tokens.filter(t=>t.type==='Perdição'&&t.spot===p.spot).slice(0,count)
   for(const token of tokens)remove(g,token)
   recordWardDoom(g,i,tokens.length)
   if(hits>=2)emit(g,i,'wardTest',hits)
   if(tokens.length>=2){p.stats.Espólios++;emit(g,i,'loot');emit(g,i,'ward',tokens.length)}
   if(g.scenario==='dead_cry_out'&&creatures.unstable(g).includes(p.spot)&&findCodex(g,cards,143)?.side==='front'&&g.track.Pistas>=1){
    creatures.queue(g,{type:'dead143Seal',i})
   }
   if(g.scenario==='dreams_of_rlyeh'&&tokens.length>=2&&findCodex(g,cards,114)?.side==='front'){
    if(p.focus.length>0)creatures.queue(g,{type:'rlyeh114Ward',i})
    else creatures.queue(g,{type:'harm',i,damage:0,horror:1,source:'Visões Devastadoras (Carta 114)'})
   }
   return 'Defender · removeu '+tokens.length+' perdição(ões)'+(ids.length?' · exaustos '+ids.length:'')+(tokens.length>=2?' · +1 espólio':'')
  }
  if(t.name==='Atacar'){
   if(typeof t.id==='string'&&(t.id.startsWith('token:')||t.id==='fortress:obannion')){
    if(boxing){const cash=g.roll.dice.filter(x=>x===4).length;if(cash)p.stats.Dinheiro+=cash}
    const damage=boxing?g.roll.dice.reduce((n,x)=>n+(x===6?2:x===2?1:0),0):hits
    if(damage>0)recordMonsterDamage(g,i,t.id==='fortress:obannion'?'Fortaleza O’Bannion':'Alvo do Cenário',damage,false,false)
    return applyVirtualDamage(g,t.id,damage,cards)
   }
   const c=creatures.monsters(g).find(c=>c.id===t.id&&c.spot===p.spot&&(creatures.engaged(g,i).includes(c)||c.exhausted||g.astral?.i===i))
   check(c,'Alvo alterado. Resolva manualmente.')
   const monster=creatures.info(g,c)
   if(boxing){const cash=g.roll.dice.filter(x=>x===4).length;if(cash)p.stats.Dinheiro+=cash}
   let damage=boxing?g.roll.dice.reduce((n,x)=>n+(x===6?2:x===2?1:0),0):hits
   if(cards[c.key].tts===EPIC_TTS[19]){
    const extra=Math.max(0,Math.min(g.track.Pistas,Number.isInteger(m.scenarioClues)?m.scenarioClues:t.scenarioClues||0))
    if(extra){g.track.Pistas-=extra;damage+=extra}
   }
   for(const enemy of creatures.engaged(g,i))if((enemy!==c||!damage)&&creatures.info(g,enemy).keywords?.includes('retaliar'))
    creatures.queue(g,{type:'attack',id:enemy.id,i})
   const defeated=powers.damageMonster(g,i,c,damage,true)
   for(const enemy of creatures.engaged(g,i))creatures.events.enqueue(g,i,enemy,'apos_ataque_investigador',true)
   if(!defeated){
    if(damage&&!monster.human&&kit.has(g,i,'Água Benta')&&!monster.locked)creatures.setState(c,null,true)
    return 'Ataque · '+c.damage+'/'+monster.hp+' dano'
   }
   let reward=monster.loot?' · +1 espólio':''
   if(monster.rewards?.includes('recompensa_carta'))reward+=' · confira a recompensa na mão'
   return 'Monstro derrotado'+reward
  }
  if(t.name==='Evadir'){
   const enemies=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked),n=Math.min(hits,enemies.length)
   const ids=m.ids??enemies.slice(0,n).map(c=>c.id)
   check(Array.isArray(ids)&&ids.length===n&&new Set(ids).size===n,'Escolha um monstro por sucesso.')
   for(const id of ids){
    const c=enemies.find(c=>c.id===id);check(c,'Monstro não engajado.')
    creatures.evade(g,c,i)
    recordMonsterEvade(g,i,creatures.displayName(c))
    creatures.events.enqueue(g,i,c,'apos_evadir')
    if(creatures.info(g,c).cultist)powers.trigger(g,i,'human',id)
   }
   if(n&&n===enemies.length){p.limit=(p.limit??2)+1;emit(g,i,'evaded')}
   if(n)powers.trigger(g,i,'evadedIds',ids)
   const dragger=enemies.find(c=>creatures.info(g,c).rewards?.includes('arrastar_para_instavel'))
   if(!hits&&dragger)creatures.drag(g,i,dragger)
   if(!hits)for(const c of enemies)creatures.events.enqueue(g,i,c,'apos_falhar_evadir')
   return 'Evadir · '+n+' monstro(s) exausto(s)'+(n&&n===enemies.length?' · +1 ação':'')
  }
  if(t.name==='Mãe Hidra (#75)'){
   if(!hits)creatures.queue(g,{type:'harm',i,damage:1,horror:1,source:'Mãe Hidra (Carta 75)'})
   return 'Mãe Hidra (#75) · '+(hits?'passou no teste de Determinação':'falhou · 1 dano e 1 horror')
  }
  if(t.name==='Carta 9'){
   if(!hits)return 'Carta 9 · falha no ritual'
   check(g.track.Pistas>0,'Falta uma pista no cenário.')
   g.track.Pistas--;g.futureClues=(g.futureClues||0)+1
   return 'Ritual · '+g.futureClues+'/5 pistas na carta 8'
  }
  if(t.name==='Carta 25'){
   if(hits){
    const anomNbs=new Set(g.tokens.filter(x=>x.type==='Anomalia').map(x=>x.spot))
    const mctx=creatures.map(g)
    const spaces=Object.entries(mctx.spots).filter(([s,[, ,nb]])=>anomNbs.has(nb)&&mctx.adjacent[s]).map(([s])=>s)
    if(spaces.length)creatures.queue(g,{type:'pickMove',i,spaces:[...new Set(spaces)],title:'Carta 25 · escolha o espaço em uma vizinhança com anomalia'})
    return 'Carta 25 · atravessou o vazio ('+hits+' sucesso(s))'
   }
   const dests=creatures.unstable(g)
   if(dests.length===1)creatures.relocate(g,i,dests[0])
   else if(dests.length>1)creatures.queue(g,{type:'pickMove',i,spaces:dests,title:'Carta 25 · falhou · mova para o espaço instável'})
   creatures.queue(g,{type:'harm',i,damage:0,horror:1,source:'Sondando o Vazio (Carta 25)'})
   return 'Carta 25 · falhou · perdeu-se no vazio e sofreu 1 horror'
  }
  if(['Carta 32','Carta 33','Carta 34','Carta 35'].includes(t.name)){
   if(!hits)return t.name+' · não conseguiu cortar o vínculo'
   const num=Number(t.name.slice(6))
   return onEchoesLinkSuccess(g,num,{put,take,cards})
  }
  if(t.name==='Carta 36'){
   if(!hits)return 'Carta 36 · não conseguiu fechar o portal'
   const c36=findCodex(g,cards,36)
   if(c36){c36.side='back';g.status='Vitória';g.ending='Dentro da Fenda · verso da carta 36'}
   return 'Vitória · Dentro da Fenda · leia o verso da carta 36'
  }
  if(t.name==='Carta 44'){
   if(!hits)return 'Carta 44 · não conseguiu convencer o contato'
   const rival=t.rival,gang=t.gang
   const target=creatures.monsters(g).find(c=>c.id===t.id&&creatures.info(g,c)[rival])
    ||creatures.monsters(g).find(c=>creatures.info(g,c)[rival])
   let note=gang==='sheldon'?'recebeu $1':'concentração oferecida'
   if(gang==='sheldon')p.stats.Dinheiro++
   else creatures.queue(g,{type:'shotsFocus',i})
   if(target){
    const killed=powers.damageMonster(g,i,target,2,true)
    note=(killed?cards[target.key].name+' derrotado':'2 danos em '+cards[target.key].name)+' · '+note
   }
   return 'Carta 44 · '+note
  }
  if(t.name==='Carta 45'){
   if(!hits)return 'Carta 45 · a gangue recusou a proposta'
   addCodex(g,put,take,cards,46).side='front'
   for(const gKey of ['obannion','sheldon']){
    const pool=g.scenarioState?.[gKey]||[]
    if(pool.length)g.piles.monstros.push(...pool.splice(0))
   }
   for(let k=g.piles.monstros.length-1;k>0;k--){const j=randomInt(k+1);[g.piles.monstros[k],g.piles.monstros[j]]=[g.piles.monstros[j],g.piles.monstros[k]]}
   backCodex(g,cards,44);backCodex(g,cards,45)
   return 'Carta 45 · sucesso · Carta 46 (Ponto de Vista) adicionada · monstros separados embaralhados'
  }
  if(t.name==='Carta 46'){
   if(!hits)return 'Carta 46 · nenhum efeito'
   const eligibleCount=g.tokens.filter(x=>x.type==='Perdição'&&x.spot===p.spot).length
    +creatures.monsters(g).filter(c=>c.spot===p.spot&&creatures.info(g,c).human).length
   if(!eligibleCount)return 'Carta 46 · nada para descartar em '+p.spot
   creatures.queue(g,{type:'shots46Discard',i,left:hits,spot:p.spot})
   return 'Carta 46 · descarte até '+hits+' perdição(ões) ou monstro(s) humano(s)'
  }
  if(t.name==='Carta 46 · Verso'){
   const st=(g.scenarioState??={})
   let d=st.gangDamage||0,h=st.gangHorror||0
   const diff=Math.abs(d-h),drop=Math.min(hits,diff)
   if(d>h)d-=drop
   else if(h>d)h-=drop
   const c46=findCodex(g,cards,46)
   if(d===h){
    st.gangDamage=0;st.gangHorror=0
    if(c46)c46.side='front'
    return 'Carta 46 · equilíbrio mantido ('+hits+' sucesso(s))'
   }
   st.gangDamage=0;st.gangHorror=0
   for(let j=0;j<g.players.length;j++){
    if(g.players[j].defeated)continue
    creatures.queue(g,{type:'harm',i:j,damage:1,horror:1,source:'Ponto de Vista (Carta 46)'})
    creatures.queue(g,{type:'allyHarm',i:j,damage:1,horror:1,source:'Ponto de Vista (Carta 46)'})
   }
   if(st.whiteMarker46){
    addCodex(g,put,take,cards,47).side='front'
    const servKey=findOrDrawGangMonster(g,c=>c.tts===23900||c.tts===24800,'obannion',cards)||findOrDrawGangMonster(g,c=>c.tts===23900||c.tts===24800,'sheldon',cards)
    if(servKey)creatures.spawn(g,put(g,servKey,'Mapa',null,null))
    backCodex(g,cards,46)
    return 'Carta 46 · desmascarados! Carta 47 (Descoberto!) adicionada'
   }
   st.whiteMarker46=true
   if(c46)c46.side='front'
   return 'Carta 46 · falha · 1 dano e 1 horror a todos · marcador branco adicionado'
  }
  if(t.name==='Carta 50'){
   if(!hits)return 'Carta 50 · não conseguiu quebrar o controle do culto'
   const moved=Math.min(hits,g.track.Pistas)
   g.track.Pistas-=moved
   g.scenarioState??={}
   g.scenarioState.strongholdClues??={obannion:0,sheldon:0}
   g.scenarioState.strongholdClues[t.gang]=(g.scenarioState.strongholdClues[t.gang]||0)+moved
   const ob=g.scenarioState.strongholdClues.obannion||0
   const sh=g.scenarioState.strongholdClues.sheldon||0
   if(ob>=4&&sh>=4){
    const c50=findCodex(g,cards,50)
    if(c50)c50.side='back'
    g.status='Vitória';g.ending='Paz entre as Gangues · verso da carta 50'
    return 'Vitória · '+g.ending
   }
   return 'Carta 50 · '+moved+' pista(s) movida(s) (O\'Bannion '+ob+'/4 · Sheldon '+sh+'/4)'
  }
  if(t.name==='Carta 55'||t.name==='Carta 56'){
   if(!hits)return t.name+' · não conseguiu desativar o dispositivo'
   const num=Number(t.name.slice(6))
   return onSilenceDeviceSuccess(g,num,{put,cards})
  }
  if(t.name==='Carta 57'){
   if(!hits)return 'Carta 57 · falha no dispositivo'
   g.scenarioMarkers=(g.scenarioMarkers||0)+1
   g.scenarioState??={}
   g.scenarioState.markerPlacedTurn=g.turnId
   if(g.scenarioMarkers>=5){
    const c57=findCodex(g,cards,57)
    if(c57)c57.side='back'
    g.status='Vitória';g.ending='O Amanhecer sobre Arkham · verso da carta 57'
    return 'Vitória · '+g.ending
   }
   return 'Carta 57 · marcador '+g.scenarioMarkers+'/5 na ficha do cenário'
  }
  if(t.name==='Carta 123'){
   if(!hits)return 'Carta 123 · falha ao analisar o selo'
   const tok=g.tokens.find(x=>x.id===t.sealId&&x.chapter===130&&x.secret)
   if(!tok)return 'Selo já revelado.'
   const color=tok.secret;delete tok.secret;tok.type=color
   g.tokens=g.tokens.filter(x=>x!==tok)
   g.scenarioState??={}
   g.scenarioState.seals123??=[]
   if(!g.scenarioState.seals123.includes(color))g.scenarioState.seals123.push(color)
   g.scenarioMarkers=(g.scenarioMarkers||0)+1
   creatures.queue(g,{type:'bound123Post',i,spot:p.spot})
   if(new Set(g.scenarioState.seals123).size>=3&&findCodex(g,cards,130)){
    findCodex(g,cards,130).side='back'
    g.status='Vitória';g.ending='Pela Ordem · verso da carta 130'
    return 'Vitória · '+g.ending
   }
   return 'Carta 123 · selo '+color+' revelado ('+new Set(g.scenarioState.seals123).size+'/3 cores)'
  }
  if(t.name==='Carta 124'){
   if(!hits)creatures.queue(g,{type:'harm',i,damage:0,horror:1,source:'Pavor Crescente (Carta 124)'})
   return 'Carta 124 · '+(hits?'espírito dissipado':'falhou · 1 horror')
  }
  if(t.name==='Carta 126'){
   if(!hits||g.track.Pistas<=0)return 'Carta 126 · nenhuma pista movida'
   creatures.queue(g,{type:'bound126Move',i,max:Math.min(hits,g.track.Pistas)})
   return 'Carta 126 · escolha quantas pistas mover (até '+Math.min(hits,g.track.Pistas)+')'
  }
  if(t.name==='Carta 141'){
   if(!hits)return 'Carta 141 · não conseguiu libertar os receptáculos'
   g.tokens=g.tokens.filter(x=>x.deadColor!=='Vermelho')
   g.scenarioMarkers=(g.scenarioMarkers||0)+1
   if(!findCodex(g,cards,144))addCodex(g,put,take,cards,144)
   else spawnBystander(g,creatures.unstable(g)[0],put)
   backCodex(g,cards,141)
   return 'Carta 141 · receptáculos libertados · marcador na ficha do cenário'
  }
  if(t.name==='Carta 154'){
   if(!hits){
    creatures.queue(g,{type:'harm',i,damage:0,horror:2,source:'Tranquem o Portal (Carta 154)'})
    return 'Carta 154 · falha · 2 horrores'
   }
   const moved=Math.min(hits,g.track.Pistas)
   g.track.Pistas-=moved
   g.scenarioState??={}
   g.scenarioState.clues154=(g.scenarioState.clues154||0)+moved
   if(g.scenarioState.clues154>=4){
    const c154=findCodex(g,cards,154)
    if(c154)c154.side='back'
    g.status='Vitória';g.ending='O Portal Selado · verso da carta 154'
    return 'Vitória · '+g.ending
   }
   return 'Carta 154 · '+moved+' pista(s) movida(s) ('+g.scenarioState.clues154+'/4)'
  }
  if(t.name==='Carta 150 · Teste'){
   if(!hits)creatures.queue(g,{type:'key150Penalty',i})
   return 'Carta 150 · '+(hits?'resistiu':'falhou')
  }
  if(t.name==='Carta 156 · Teste'){
   if(!hits)creatures.queue(g,{type:'key156Penalty',i})
   return 'Carta 156 · '+(hits?'resistiu':'falhou')
  }
  if(['Carta 77 · Acerto','Carta 78 · Acerto','Carta 79 · Acerto','Carta 81 · Acerto'].includes(t.name)){
   if(hits)return t.name+' · passou'
   creatures.queue(g,{type:'doom',spot:p.spot})
   const extraCash=t.name==='Carta 79 · Acerto'&&findCodex(g,cards,79)?.side==='front'
   if(extraCash)p.stats.Dinheiro++
   return t.name+' · falhou · perdição em '+p.spot+(extraCash?' e +$1':'')
  }
  if(t.name==='Carta 90 · Luz Moribunda'){
   const c90=g.table.find(c=>c.id===t.cardId)
   if(hits){
    if(c90){
     const dist=creatures.routes(p.spot,()=>false,creatures.map(g).adjacent)
     const living=g.players.flatMap((q,j)=>j!==i&&!q.defeated?[{j,d:dist.get(q.spot)?.length??99}]:[]).sort((a,b)=>a.d-b.d)
     if(living.length){
      c90.owner=living[0].j;c90.zone='Mão';c90.side='front'
      return 'Carta 90 · Luz Moribunda · transferida para '+g.players[living[0].j].name
     }
     c90.owner=null;c90.zone='Códice';c90.side='front'
     return 'Carta 90 · Luz Moribunda · preservada para o próximo turno'
    }
    return 'Carta 90 · Luz Moribunda · passou'
   }
   g.track.Perdição=Math.max(g.track.Perdição,8)
   if(c90){g.table.splice(g.table.indexOf(c90),1);g.piles.arquivo.push(c90.key)}
   return 'Carta 90 · Luz Moribunda · falhou · Perdição elevada para '+g.track.Perdição
  }
  if(t.name==='Carta 61'){
   if(!hits)return 'Carta 61 · resistência sem efeito'
   const nb=districtOf(p.spot,creatures.map(g))
   creatures.queue(g,{type:'terror61Discard',i,nb,left:hits})
   return 'Carta 61 · pode descartar até '+hits+' terror(es) em '+nb
  }
  if(t.name==='Carta 77'){
   if(hits>=6&&findCodex(g,cards,77)){findCodex(g,cards,77).side='back';return 'Carta 77 · convite obtido!'}
   return 'Carta 77 · '+hits+'/6 sucessos (insuficiente)'
  }
  if(t.name==='Carta 78'){
   if(hits&&g.track.Pistas>=2&&findCodex(g,cards,78)){
    g.track.Pistas-=2;findCodex(g,cards,78).side='back'
    const declan=g.scenarioState?.declan?.pop()
    if(declan)creatures.spawn(g,put(g,declan,'Mapa',null,creatures.unstable(g)[0]))
    return 'Carta 78 · Declan Pearce apareceu no espaço instável!'
   }
   return 'Carta 78 · não encontrou Declan Pearce'
  }
  if(t.name==='Carta 82'){
   if(hits>=4&&findCodex(g,cards,82)){
    const k90=take(g,'arquivo',c=>c.name==='90');put(g,k90,'Mão',i)
    spawnEpic(g,89,'Colégio Hall',{put,take,cards,creatures})
    addCodex(g,put,take,cards,83);backCodex(g,cards,82)
    return 'Carta 82 · roubou A Lanterna Fria (#90)! O Homem Exangue apareceu!'
   }
   return 'Carta 82 · '+hits+'/4 sucessos (falhou)'
  }
  if(t.name==='Carta 83'){
   if(!hits)return 'Carta 83 · falha ao purificar a Lanterna Fria'
   if(g.track.Pistas<1)return 'Carta 83 · sem pistas na ficha'
   g.track.Pistas--;g.scenarioState??={};g.scenarioState.clues90=(g.scenarioState.clues90||0)+1
   if(g.scenarioState.clues90>=3){
    const lantern=g.table.find(c=>c.zone==='Mão'&&cards[c.key]?.name==='90')
    if(lantern)lantern.side='back'
    g.status='Vitória';g.ending='A Máscara Quebrada · verso da carta 90'
    return 'Vitória · '+g.ending
   }
   return 'Carta 83 · '+g.scenarioState.clues90+'/3 pistas na Lanterna Fria'
  }
  if(t.name==='Carta 95'){
   if(!hits||g.track.Pistas<1)return 'Carta 95 · falhou'
   g.track.Pistas--
   g.tokens.push({id:'i95-'+Date.now()+'-'+randomInt(999),type:'Branco',ithaquaColor:'Branco',faceDown:false,spot:p.spot,angle:0})
   return 'Carta 95 · marcador branco em '+p.spot
  }
  if(t.name==='Carta 96'||t.name==='Carta 97'){
   if(!hits)return t.name+' · falhou'
   const tok=g.tokens.find(x=>x.ithaquaColor&&!x.faceDown&&x.spot===p.spot)
   if(tok){
    tok.faceDown=true
    if(g.track.Pistas>=1)g.track.Pistas--
    else if(t.name==='Carta 97')p.stats.Atraso=1
    if(!g.tokens.some(x=>x.ithaquaColor&&!x.faceDown)){
     const num=Number(t.name.slice(6)),cw=findCodex(g,cards,num)
     if(cw){cw.side='back';g.status='Vitória';g.ending='Vitória · verso da carta '+num}
    }
   }
   return t.name+' · sucesso'
  }
  if(t.name==='Carta 110'){
   const raw=m.scenarioClues??t.scenarioClues??0
   check(Number.isInteger(raw)&&raw>=0&&raw<=g.track.Pistas,'Quantidade inválida de pistas na ficha do cenário.')
   if(raw)g.track.Pistas-=raw
   const total=hits+raw
   if(total>=5&&findCodex(g,cards,110)){
    findCodex(g,cards,110).side='back';g.status='Vitória';g.ending='Pedindo Ajuda · verso da carta 110'
    return 'Vitória · '+g.ending+(raw?' ('+hits+' + '+raw+' pista(s))':'')
   }
   return 'Carta 110 · '+total+'/5 sucessos'+(raw?' ('+hits+' + '+raw+' pista(s))':'')
  }
  if(['Carta 113','Carta 114','Carta 115','Carta 116'].includes(t.name)){
   const num=Number(t.name.slice(6))
   const needed=g.scenarioState?.rlyehBranchDoom||0
   if(hits>needed&&g.track.Perdição>=1){
    g.track.Perdição--;g.scenarioState.rlyehBranchDoom=needed+1
    const cDoom=findCodex(g,cards,num);if(cDoom)cDoom.side='front'
    return 'Carta '+num+' · conteve o fim! ('+g.scenarioState.rlyehBranchDoom+' perdição na carta ramo)'
   }
   const cDoom=findCodex(g,cards,num);if(cDoom)cDoom.side='back'
   g.status='Derrota';g.ending='O Despertar de Cthulhu · verso da carta '+num
   return 'Derrota · '+g.ending
  }
 }
 return {reasons,restrictions,spend,begin,resolve}
}
