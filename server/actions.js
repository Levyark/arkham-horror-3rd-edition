import {randomInt} from 'node:crypto'

export function actions({people,check,creatures,remove,draw}){
 function spend(g,i,name){
  const p=g.players[i]
  check(g.turn===i&&g.phase===0&&!p.defeated,'Aguarde sua vez na fase de ação.')
  check(!g.test,'Resolva primeiro o teste em andamento.')
  check(p.used.length<(p.limit??2)&&!p.used.includes(name),'Ação repetida ou limite de ações atingido.')
  check(!creatures.blocks(g,i)||['Concentrar','Evadir','Atacar'].includes(name),'Enquanto engajado, ataque, evada ou concentre-se.')
  p.used.push(name)
 }
 function begin(g,i,m){
  const {name}=m,p=g.players[i],h=people[p.hero]
  check(['Mover','Concentrar','Analisar','Defender','Atacar','Evadir','Carta 9'].includes(name))
  spend(g,i,name)
  if(name==='Mover'){
   const move=creatures.moves(g,i).find(x=>x.spot===m.spot)
   check(move,'Destino fora do alcance, bloqueado ou sem dinheiro suficiente.')
   p.stats.Dinheiro-=move.cost
   creatures.relocate(g,i,move.spot)
   return 'Moveu · '+move.path.join(' → ')+(move.cost?' · −$'+move.cost:'')
  }
  if(name==='Concentrar'){
   check(Object.hasOwn(h.skills,m.key)&&!p.focus.includes(m.key),'Escolha uma proficiência ainda sem concentração.')
   if(p.focus.length>=Number(h.focusLimit)){
    check(p.focus.includes(m.drop),'Escolha uma concentração para substituir.')
    p.focus.splice(p.focus.indexOf(m.drop),1)
   }
   p.focus.push(m.key);return 'Concentração · '+m.key
  }
  let skill='Observação',mod=m.mod??0,id=null
  check(Number.isInteger(mod)&&Math.abs(mod)<=30,'Modificador inválido.')
  if(name==='Analisar')check(p.stats.Pistas,'Obtenha uma pista antes de analisar.')
  if(name==='Defender'){
   skill='Conhecimento'
   check(g.tokens.some(t=>t.spot===p.spot&&t.type==='Perdição'),'Não há perdição no seu espaço.')
  }
  if(name==='Atacar'){
   const c=creatures.monsters(g).find(c=>c.id===m.id&&c.spot===p.spot)
   check(c,'Escolha um monstro no seu espaço.')
   skill='Força';mod+=creatures.info(g,c).attack;id=c.id
   // Guia 403.6 · atacar um exausto não provoca engajamento.
   if(!c.exhausted)creatures.setState(c,i)
  }
  if(name==='Evadir'){
   const enemies=creatures.engaged(g,i)
   check(enemies.length,'Não há monstros engajados.')
   mod+=Math.min(...enemies.map(c=>creatures.info(g,c).evade))
  }
  if(name==='Carta 9'){skill='Conhecimento';mod-=2}
  const n=Math.max(1,Math.min(35,h.skills[skill]+Number(p.focus.includes(skill))+mod))
  g.test={i,name,spot:p.spot,id}
  g.roll={i,skill,dice:Array.from({length:n},()=>randomInt(1,7)),mod}
  g.roll.hits=g.roll.dice.filter(x=>x>=5).length
  return name+' · '+skill+' · '+g.roll.dice.join(' ')+' · '+g.roll.hits+' sucesso(s)'
 }
 function resolve(g,i,m){
  const t=g.test,p=g.players[i],hits=g.roll?.hits
  check(t&&t.i===i&&g.roll.i===i,'Não há teste seu para resolver.')
  g.test=null
  if(m.manual)return t.name+' · efeitos assumidos pela mesa'
  check(p.spot===t.spot,'Local alterado. Corrija a posição ou resolva manualmente.')
  const count=m.count??hits
  check(Number.isInteger(count)&&count>=0&&count<=hits)
  if(t.name==='Analisar'){
   const n=Math.min(count,p.stats.Pistas)
   p.stats.Pistas-=n;g.track.Pistas+=n
   return 'Analisar · '+n+' pista(s) para o cenário'
  }
  if(t.name==='Defender'){
   const tokens=g.tokens.filter(t=>t.type==='Perdição'&&t.spot===p.spot).slice(0,count)
   for(const token of tokens)remove(g,token)
   if(tokens.length>=2)p.stats.Espólios++
   return 'Defender · removeu '+tokens.length+' perdição(ões)'+(tokens.length>=2?' · +1 espólio':'')
  }
  if(t.name==='Atacar'){
   const c=creatures.monsters(g).find(c=>c.id===t.id&&c.spot===p.spot&&(c.engaged===i||c.exhausted))
   check(c,'Alvo alterado. Resolva manualmente.')
   c.damage+=hits
   const monster=creatures.info(g,c)
   if(c.damage<monster.hp)return 'Ataque · '+c.damage+'/'+monster.hp+' dano'
   p.stats.Espólios+=monster.loot
   g.table.splice(g.table.indexOf(c),1);g.piles.monstros.unshift(c.key)
   let reward=monster.loot?' · +1 espólio':''
   if(monster.cultist&&monster.hp===2&&g.piles.feiticos.length){
    draw(g,'feiticos',i,'Mão');reward+=' · recebeu um feitiço'
   }
   if(monster.speed===3)reward+=' · veja a recompensa de movimento do Byakhee'
   return 'Monstro derrotado'+reward
  }
  if(t.name==='Evadir'){
   const enemies=creatures.engaged(g,i),n=Math.min(hits,enemies.length)
   const ids=m.ids??enemies.slice(0,n).map(c=>c.id)
   check(Array.isArray(ids)&&ids.length===n&&new Set(ids).size===n,'Escolha um monstro por sucesso.')
   for(const id of ids){
    const c=enemies.find(c=>c.id===id);check(c,'Monstro não engajado.')
    creatures.setState(c,null,true)
   }
   if(n&&n===enemies.length)p.limit=(p.limit??2)+1
   return 'Evadir · '+n+' monstro(s) exausto(s)'+(n&&n===enemies.length?' · +1 ação':'')
  }
  if(t.name==='Carta 9'){
   if(!hits)return 'Carta 9 · falha no ritual'
   check(g.track.Pistas>0,'Falta uma pista no cenário.')
   g.track.Pistas--;g.futureClues=(g.futureClues||0)+1
   return 'Ritual · '+g.futureClues+'/5 pistas na carta 8'
  }
 }
 return {spend,begin,resolve}
}
