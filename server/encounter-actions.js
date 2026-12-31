// Texto dos botões e resumo do encontro, sempre a partir dos passos que o motor executa.
// Nada aqui sorteia, cobra ou altera a mesa.
const kinds={common:'comum',curiosity:'de curiosidade',tome:'tomo'}
const decks={aliados:['aliado','aliados'],feiticos:['feitiço','feitiços']}
const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
const words=['','uma','duas','três','quatro']
const feminine=n=>(words[n]||n)+(n===1?' proficiência':' proficiências')
export const joinAnd=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' e '+list.at(-1)
export const capital=s=>{const v=s.replace(/^se (mover|concentrar|aposentar)/,'$1-se');return v.charAt(0).toUpperCase()+v.slice(1)}
const signed=n=>n?(n<0?' −':' +')+Math.abs(n):''
// Passos sem decisão, que o motor aplica assim que o encontro começa.
const automatic=new Set(['money','loot','clue','deck','special','condition','harm','horror','late','lose','spawnClue','boardClue','healAll','focusAll','cleanse','spendLoot','discardTerror','placeDoom','spreadDoom','shiftDoom','spawnNonHuman','exhaustedSpawn','extraMyths','discardAsset','loseClue','gamble','retire','news','if'])
// Passos cujas opções já podem virar botões antes de o encontro começar.
const direct=new Set(['pay','test','newsPick','either','fruit','clueChoice','payOrOtherFatigue'])
export function encounterActions({describe}){
 const heal=e=>e.life>=99&&e.mind>=99?'toda a vida e a sanidade':joinAnd([e.life&&e.life+' de vida',e.mind&&e.mind+' de sanidade'].filter(Boolean))
 function verb(e,n=1){
  switch(e.op){
  case 'money':return e.n==='hits'?'receber $1 por sucesso':'receber $'+e.n*n
  case 'loot':return 'receber '+count(n,'espólio')
  case 'clue':return 'receber '+count(n,'pista')
  case 'deck':return 'receber '+count(n,...decks[e.name])
  case 'special':return 'receber '+e.name
  case 'condition':
   if(e.drop)return 'descartar '+e.name
   return ['Pacto Obscuro'].includes(e.name)?'receber '+e.name:'ficar '+e.name
  case 'item':return 'receber '+(e.trait==='tome'?count(n,'tomo'):n===1?'1 item '+kinds[e.trait]:n+' itens '+(e.trait==='common'?'comuns':kinds[e.trait]))+(e.min?' de $'+e.min+' ou mais':e.max?' de até $'+e.max:'')
  case 'heal':return 'recuperar '+heal(e)
  case 'healAll':return 'recuperar '+heal(e)+(e.space?' de todos no espaço':' de você e seus aliados')
  case 'focus':return (e.only?'se concentrar em '+e.only:'se concentrar em '+feminine(n))+(e.over?', mesmo acima do limite':'')
  case 'focusAll':return 'se concentrar em todas as proficiências'
  case 'drop':return 'descartar '+count(n,'concentração','concentrações')
  case 'harm':return 'sofrer '+joinAnd([e.damage&&count(e.damage*n,'dano'),e.horror&&count(e.horror*n,'horror','horrores')].filter(Boolean))+(e.direct?(e.damage||e.horror)*n>1||e.damage&&e.horror?' diretos':' direto':'')+(e.allyOnly?' em um aliado':'')
  case 'horror':return 'sofrer '+count(n,'horror','horrores')
  case 'late':return 'ficar atrasado'
  case 'lose':return 'perder $'+e.n*n
  case 'spendLoot':return 'descartar '+count(n,'espólio')
  case 'loseClue':return 'descartar '+count(n,'pista')
  case 'ward':return 'remover '+count(n,'perdição','perdições')+(e.any?' de qualquer espaço':e.other?' de outro espaço da vizinhança':' da vizinhança')
  case 'cleanse':return 'remover até '+count(e.n,'perdição','perdições')+' do local'
  case 'spawnClue':return 'fazer aparecer '+count(n,'pista')
  case 'boardClue':return 'colocar '+count(n,'pista')+' na ficha do cenário'
  case 'clueChoice':return 'fazer aparecer ou analisar 1 pista'
  case 'analyseOptional':return 'analisar 1 pista, se quiser'
  case 'shop':return 'comprar na vitrine: '+(e.trait==='common'?'itens comuns':e.trait==='tome'?'tomos':'itens de curiosidade')+(e.half?', pela metade do preço':'')
  case 'spellOffer':return 'revelar '+(e.count==='hits'?'1 feitiço por sucesso':count(e.count||1,'feitiço'))+(e.mode==='buy'?' para comprar':' para escolher')
  case 'test':return 'fazer o teste de '+e.skill+signed(e.mod)
  case 'gamble':return e.mode==='descartar_e_rolar'?'descartar $'+(e.cost??2)+' e rolar 1 dado':'apostar nos dados'
  case 'exhaustAny':return 'exaurir um monstro'
  case 'moveAny':return 'se mover para qualquer espaço'+(e.cleanseAfter?' e remover 1 perdição de lá':'')
  case 'moveAnyPlayer':return e.other?'mover outro investigador 1 espaço':'mover qualquer investigador 1 espaço'
  case 'ride':return 'se mover até '+count(e.range??3,'espaço')
  case 'travelMove':return 'se mover 1 espaço ou para outra rota do mesmo tipo'
  case 'spawnNonHuman':return 'fazer aparecer um monstro não humano'
  case 'exhaustedSpawn':return 'fazer aparecer um monstro exausto no local'
  case 'spreadDoom':return 'espalhar perdição'
  case 'placeDoom':return 'colocar '+count(n,'perdição','perdições')
  case 'shiftDoom':return 'mover '+count(n,'perdição','perdições')+' para o cenário'
  case 'discardAsset':return 'descartar '+(e.category==='feitico'?'um feitiço':e.category==='item'?'um item':'um aliado')
  case 'discardTerror':return 'descartar '+count(e.n||1,'terror','terrores')
  case 'extraMyths':return 'comprar '+count(e.n||1,'ficha')+' a mais do Mito'
  case 'refresh':return 'trocar até '+count(e.n,'item','itens')+' da vitrine'
  case 'remoteTrade':return 'trocar à distância'
  case 'sell':return 'vender espólios por $2 cada'
  case 'fruit':return 'comer uma fruta'
  case 'retire':return 'se aposentar'
  case 'news':return e.action==='spawn'?'fazer aparecer um monstro':e.action==='disengage'?'ir para o espaço instável':(describe(e)||'aplicar o efeito').toLowerCase()
  case 'if':return 'se a condição da carta valer, '+phrase(e.then)
  case 'pay':case 'newsPick':case 'either':return 'fazer uma escolha'
  default:{const s=describe(e);return s?s.charAt(0).toLowerCase()+s.slice(1):'continuar'}
  }
 }
 const key=e=>JSON.stringify(e)
 // Passos iguais e seguidos viram uma frase só, com a soma.
 function groups(steps){
  const out=[]
  for(const e of steps||[]){
   const last=out.at(-1)
   if(last&&!['test','pay','newsPick','either','shop','spellOffer','condition','special','healAll','heal','if'].includes(e.op)&&key(last.e)===key(e))last.n++
   else out.push({e,n:1})
  }
  return out
 }
 // "receber 1 item e 1 pista", sem repetir o verbo.
 const phrase=steps=>joinAnd(groups(steps).map(({e,n})=>verb(e,n)).map((s,j,all)=>j&&s.startsWith('receber ')&&all[j-1].startsWith('receber ')?s.slice(8):s))
 const sentence=steps=>capital(phrase(steps))
 const costs={Atraso:'Ficar atrasado',Pistas:'Gastar 1 pista',Pacto:'Receber Pacto Obscuro','Pacto Obscuro':'Receber Pacto Obscuro',Maculado:'Ficar Maculado',Fatigado:'Ficar Fatigado',Amaldiçoado:'Ficar Amaldiçoado',Procurado:'Ficar Procurado','Atraso+Maculado':'Ficar atrasado e Maculado'}
 const names={'feitico':'um feitiço','feitiço':'um feitiço',item:'um item',aliado:'um aliado'}
 function costText(cost,n){
  if(cost==='Dinheiro')return 'Gastar $'+n
  if(cost==='Espólios')return 'Gastar '+count(n,'espólio')
  if(cost==='Concentração')return 'Gastar '+count(n,'concentração','concentrações')
  if(cost==='Horror')return 'Sofrer '+count(n,'horror','horrores')
  if(cost==='Dano')return 'Sofrer '+count(n,'dano')
  if(cost.startsWith('Descartar:'))return 'Descartar '+(names[cost.slice(10).toLowerCase()]||cost.slice(10).toLowerCase())
  return costs[cost]||'Receber '+cost
 }
 function shortage(cost,n,have){
  if(cost==='Dinheiro')return 'Você tem $'+have.money+'. Faltam $'+(n-have.money)+'.'
  if(cost==='Espólios')return 'Você tem '+count(have.loot,'espólio')+'. '+(n-have.loot===1?'Falta 1.':'Faltam '+(n-have.loot)+'.')
  if(cost==='Pistas')return 'Você não tem pistas.'
  if(cost==='Concentração')return 'Você tem '+count(have.focus,'concentração','concentrações')+'.'
  if(cost.startsWith('Descartar:'))return 'Você não tem '+(names[cost.slice(10).toLowerCase()]||'essa carta')+'.'
  if(cost.startsWith('Atraso')&&have.late)return 'Você já está atrasado.'
  if(['Fatigado','Maculado','Atraso+Maculado','Pacto','Pacto Obscuro','Procurado'].includes(cost))return 'Você já tem essa condição ou não há mais cartas dela.'
  return 'Custo indisponível agora.'
 }
 const testLabel=(e,skill,pool)=>{const n=pool(skill,e.mod||0);return 'Fazer o teste de '+skill+signed(e.mod)+(n?' ('+count(n,'dado')+')':'')}
 const usedLabel=(e,rolled)=>{
  const good=rolled.hits>0,then=good?e.pass||e.then:e.fail
  return 'Usar o resultado: '+(rolled.hits?count(rolled.hits,'sucesso'):'nenhum sucesso')+(then?.length?' · '+phrase(then):' · sem efeito')
 }
 // Um botão por decisão do primeiro passo. `options` são as chaves que o motor aceita.
 function buttons(e,options,ctx){
  const {pool,have,rolled}=ctx,allowed=new Set(options.map(([k])=>k)),out=[]
  const used=()=>{
   if(allowed.has('rolled'))out.push({value:'rolled',label:usedLabel(e,rolled),main:true})
   if(allowed.has('passed'))out.push({value:'passed',label:'Passei'+((e.pass||e.then)?.length?' · '+phrase(e.pass||e.then):' · sem efeito'),main:true},{value:'failed',label:'Falhei'+(e.fail?.length?' · '+phrase(e.fail):' · sem efeito')})
  }
  if(e.op==='pay'){
   const many=Array.isArray(e.cost)
   for(const cost of many?e.cost:[e.cost]){
    const n=many&&cost!=='Dinheiro'?1:e.n||1,value=many?cost:'pay'
    const goal=e.then.length?' para '+phrase(e.then):e.fail?.length?' para não '+phrase(e.fail):''
    const label=cost==='Aceitar'?(e.then.length?sentence(e.then):'Aceitar'):costText(cost,n)+goal
    out.push({value,label,main:true,...(allowed.has(value)?{}:{disabled:true,reason:shortage(cost,n,have)})})
   }
   if(e.alternative){
    if(allowed.has('test'))out.push({value:'test',label:testLabel(e,e.alternative,pool),main:true})
    used()
   }else out.push({value:'skip',label:(e.refuse||(['Dinheiro','Espólios','Pistas','Concentração'].includes(many?e.cost[0]:e.cost)?'Não gastar':'Recusar'))+(e.fail?.length?' · '+phrase(e.fail):'')})
   return out
  }
  if(e.op==='test'){
   if(allowed.has('test'))out.push({value:'test',label:testLabel(e,e.skill,pool),main:true})
   used()
   return out
  }
  if(e.op==='newsPick')return e.routes.map(([value,label,steps])=>({value,label:label.replace(/\[([^\]]+)\]/g,'$1')+(steps?.length===1&&steps[0].op==='test'&&!label.includes(steps[0].skill)?' · teste de '+steps[0].skill+signed(steps[0].mod):''),main:true}))
  if(e.op==='either')return [['left',e.a],['right',e.b]].map(([value,label])=>({value,label,main:true}))
  return options.map(([value,label])=>({value,label,main:value!=='skip'}))
 }
 // Antes de começar: ou os botões da primeira decisão, ou um só botão com o efeito imediato.
 function opening(steps,options,ctx){
  const first=steps[0]
  if(!first)return [{label:'Concluir o encontro',main:true}]
  if(direct.has(first.op))return buttons(first,options,ctx)
  const now=[]
  for(const e of steps){if(!automatic.has(e.op))break;now.push(e)}
  if(!now.length){
   // Junta apenas repetições do mesmo passo, como duas concentrações.
   const [{e,n}]=groups(steps)
   return [{label:capital(verb(e,n)),main:true}]
  }
  const next=steps[now.length]
  const after=!next?'':next.op==='test'?', e depois fazer o teste de '+next.skill+signed(next.mod):['pay','newsPick','either'].includes(next.op)?', e depois escolher':', e depois '+verb(next,groups(steps.slice(now.length))[0].n)
  return [{label:sentence(now)+after,main:true}]
 }
 return {phrase,sentence,buttons,opening}
}
// Retrato do investigador. A diferença entre dois retratos é o que o jogador de fato ganhou ou perdeu.
export function portrait(g,i,cards,kit,skip){
 const p=g.players[i],allies=new Set(kit.list(g,i,false).filter(r=>r.type==='Aliado').map(r=>r.id))
 return {stats:{...p.stats},mood:p.mood||null,condition:p.condition||null,focus:[...p.focus],spot:p.spot,
  cards:g.table.filter(c=>c.owner===i&&c.id!==skip&&c.zone!=='Mapa').map(c=>({id:c.id,deck:allies.has(c.id)?'aliados':cards[c.key].deck,name:cards[c.key].name}))}
}
export function outcome(before,after){
 if(!before)return []
 const out=[],add=(text,good)=>out.push({text,good})
 const had=new Set(before.cards.map(c=>c.id)),has=new Set(after.cards.map(c=>c.id))
 for(const c of after.cards)if(!had.has(c.id)){
  if(c.deck==='aliados')add(c.name+' se juntou a você',true)
  else if(['maculados','procurados','pactos'].includes(c.deck))add('Você recebeu '+({maculados:'Maculado',procurados:'Procurado',pactos:'Pacto Obscuro'})[c.deck],false)
  else add('Você recebeu '+c.name,true)
 }
 for(const c of before.cards)if(!has.has(c.id))add('Você ficou sem '+(({maculados:'Maculado',procurados:'Procurado',pactos:'Pacto Obscuro'})[c.deck]||c.name),['maculados','procurados','pactos'].includes(c.deck))
 const change=k=>(after.stats[k]||0)-(before.stats[k]||0)
 const amount={Dinheiro:n=>'$'+n,Pistas:n=>count(n,'pista'),'Espólios':n=>count(n,'espólio')}
 for(const [k,show] of Object.entries(amount)){const n=change(k);if(n)add(n>0?'Você recebeu '+show(n):'Você ficou com menos '+show(-n),n>0)}
 for(const k of ['Vida','Sanidade']){const n=change(k);if(n)add('Você '+(n>0?'recuperou ':'perdeu ')+Math.abs(n)+' de '+k.toLowerCase(),n>0)}
 if(change('Atraso')>0)add('Você ficou atrasado',false)
 for(const k of ['condition','mood'])if(before[k]!==after[k]){
  if(after[k])add('Você ficou '+after[k],['Abençoado','Motivado'].includes(after[k]))
  else add('Você deixou de estar '+before[k],['Amaldiçoado','Fatigado'].includes(before[k]))
 }
 const left=[...before.focus],gained=after.focus.filter(k=>{const j=left.indexOf(k);if(j<0)return true;left.splice(j,1);return false})
 for(const k of gained)add('Você se concentrou em '+k,true)
 for(const k of left)add('Você ficou sem a concentração em '+k,false)
 if(before.spot!==after.spot)add('Você foi para '+after.spot,true)
 return out
}
