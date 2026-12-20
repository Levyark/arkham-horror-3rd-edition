import {funds,pay} from './funds.js'
import {emit} from './effects.js'
export function actions({people,check,creatures,remove,kit,powers}){
 function reasons(g,i,name,{allowEngaged=false,additional=false}={}){
  const p=g.players[i],bonus=additional||g.bonusAction?.seat===i&&g.bonusAction.name===name,issues=[]
  if(g.phase!==0)issues.push('A fase atual não é a de ação.')
  if(!bonus&&g.turn!==i)issues.push('Vez de '+g.players[g.turn].name+'.')
  if(!bonus&&p.used.length>=kit.limit(g,i))issues.push('Você já usou todas as ações do turno.')
  if(p.used.includes(name)&&!(name==='Atacar'&&kit.mod(g,i,'repeatAttack')))issues.push('Ação repetida nesta rodada.')
  if(!allowEngaged&&creatures.blocks(g,i)&&!['Concentrar','Evadir','Atacar'].includes(name)&&!(name==='Defender'&&kit.mod(g,i,'wardEngaged')))issues.push('Engajado com um monstro que restringe esta ação.')
  return issues
 }
 function restrictions(g,i,name,options){
  const p=g.players[i],issues=reasons(g,i,name,options),here=creatures.monsters(g).filter(c=>c.spot===p.spot)
  if(name==='Defender'&&!g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição')&&!(kit.has(g,i,'Melodia Cativante')&&here.some(c=>!c.exhausted)))issues.push('Não há perdição no seu espaço.')
  if(name==='Mover'&&g.astral)issues.push('Projeção Astral não permite movimento.')
  if(name==='Analisar'&&!p.stats.Pistas)issues.push('Obtenha uma pista antes de analisar.')
  if(name==='Atacar'&&!here.length)issues.push('Não há monstro no seu espaço.')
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
  p.used.push(name)
 }
 function begin(g,i,m){
  const {name}=m,p=g.players[i],h=people[p.hero]
  check(['Mover','Concentrar','Analisar','Defender','Atacar','Evadir','Carta 9'].includes(name))
  spend(g,i,name)
  if(name==='Mover'){
   const move=creatures.journey(g,i,m.spot)
   check(g.house||!move.issues.length,move.issues.join(' '))
   const cost=Math.min(move.cost,funds(p))
   pay(p,cost)
   creatures.relocate(g,i,move.spot);powers.trigger(g,i,'moved')
   const before=p.distance||0;p.distance=before+move.path.length
   if(before<3&&p.distance>=3)emit(g,i,'distance')
   return 'Moveu · '+(move.path.join(' → ')||move.spot)+(cost?' · −$'+cost:'')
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
   skill='Conhecimento'
   check(g.house||kit.has(g,i,'Melodia Cativante')||g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição'),'Não há perdição no seu espaço.')
  }
  if(name==='Atacar'){
   const c=creatures.monsters(g).find(c=>c.id===m.id&&c.spot===p.spot)
   if(!c&&g.house)return 'Atacar · resolva o alvo manualmente'
   check(c,'Escolha um monstro no seu espaço.')
   if(g.preview&&creatures.info(g,c).concealed)check(false,'Ataque a carta encoberta para revelar a face de engajamento.')
   if(creatures.info(g,c).form&&creatures.info(g,c).form!=='monstro'){
    creatures.events.transfer(g,i,c)
    return 'Monstro transformado ao engajar'
   }
   skill=creatures.info(g,c).attackSkill||'Força';mod+=creatures.info(g,c).attack;id=c.id
   // Guia 403.6 · atacar um exausto não provoca engajamento.
   if(!c.exhausted&&!g.astral)creatures.setState(c,i)
   if(c.engaged===i&&!g.preview&&creatures.events.enter(g,i,c,true)){
    creatures.queue(g,{type:'afterEngageAttack',i,id:c.id,skill,mod,options:{selected:m.selected,skip:m.skip}})
    return 'Engajamento antes do ataque'
   }
  }
  if(name==='Evadir'){
   const enemies=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked)
   if(!enemies.length&&g.house)return 'Evadir · resolva manualmente'
   check(enemies.length,'Não há monstros engajados.')
   mod+=Math.min(...enemies.map(c=>creatures.info(g,c).evade))
  }
  if(name==='Carta 9'){skill='Conhecimento';mod-=2}
  g.test={i,name,spot:p.spot,id}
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
   p.stats.Pistas-=n;g.track.Pistas+=n
   if(n)powers.trigger(g,i,'analysisSuccess')
   powers.trigger(g,i,'analysed');emit(g,i,'analysed',n)
   return 'Analisar · '+n+' pista(s) para o cenário'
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
   if(hits>=2)emit(g,i,'wardTest',hits)
   if(tokens.length>=2){p.stats.Espólios++;emit(g,i,'loot');emit(g,i,'ward',tokens.length)}
   return 'Defender · removeu '+tokens.length+' perdição(ões)'+(ids.length?' · exaustos '+ids.length:'')+(tokens.length>=2?' · +1 espólio':'')
  }
  if(t.name==='Atacar'){
   const c=creatures.monsters(g).find(c=>c.id===t.id&&c.spot===p.spot&&(creatures.engaged(g,i).includes(c)||c.exhausted||g.astral?.i===i))
   check(c,'Alvo alterado. Resolva manualmente.')
   const monster=creatures.info(g,c)
   if(boxing)for(const face of g.roll.dice)if(face===4)creatures.queue(g,{type:'effects',i,batch:[{title:'Luvas de Boxe',result:'boxing'}]})
   const damage=boxing?g.roll.dice.reduce((n,x)=>n+(x===6?2:x===2?1:0),0):hits
   for(const enemy of creatures.engaged(g,i))if((enemy!==c||!damage)&&creatures.info(g,enemy).keywords?.includes('retaliar'))
    creatures.queue(g,{type:'attack',id:enemy.id,i})
   if(!powers.damageMonster(g,i,c,damage,true)){
    if(damage&&!monster.human&&kit.has(g,i,'Água Benta')&&!monster.locked)creatures.setState(c,null,true)
    return 'Ataque · '+c.damage+'/'+monster.hp+' dano'
   }
   let reward=monster.loot?' · +1 espólio':''
   if(monster.rewards?.includes('recompensa_carta'))reward+=' · verifique os feitiços da mão'
   return 'Monstro derrotado'+reward
  }
  if(t.name==='Evadir'){
   const enemies=creatures.engaged(g,i).filter(c=>!creatures.info(g,c).locked),n=Math.min(hits,enemies.length)
   const ids=m.ids??enemies.slice(0,n).map(c=>c.id)
   check(Array.isArray(ids)&&ids.length===n&&new Set(ids).size===n,'Escolha um monstro por sucesso.')
   for(const id of ids){
    const c=enemies.find(c=>c.id===id);check(c,'Monstro não engajado.')
    creatures.evade(g,c,i)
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
  if(t.name==='Carta 9'){
   if(!hits)return 'Carta 9 · falha no ritual'
   check(g.track.Pistas>0,'Falta uma pista no cenário.')
   g.track.Pistas--;g.futureClues=(g.futureClues||0)+1
   return 'Ritual · '+g.futureClues+'/5 pistas na carta 8'
  }
 }
 return {reasons,restrictions,spend,begin,resolve}
}
