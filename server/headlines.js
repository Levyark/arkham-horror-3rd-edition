import {expansionNews} from './programs.js'
import {randomInt} from './random.js'
import {parentNb,sameNeighborhood} from './scenario.js'

// O título da notícia e o texto jornalístico são decorativos (Guia 464).
// As quatro manchetes de rumor têm duração própria em rumors.js.
const news=(action,data={})=>({op:'news',action,...data})
const harm=(damage,horror=0)=>({op:'harm',damage,horror})
const doom=n=>news('doom',{n})
const curse={op:'condition',name:'Amaldiçoado'}
const choice=(a,left,b,right)=>({op:'either',a,b,left:[left],right:[right]})
const will='Determinação'
const test=(skill,data)=>({op:'test',skill,pass:[],fail:[],...data})
const scale=(reward,penalty,skill=will)=>test(skill,{tiers:[[penalty],[reward,penalty],[reward]]})
const avoid=kind=>test(will,{avoid:kind})
const pact=otherwise=>news('pact',{otherwise})
const count=(what,kind)=>news('count',{what,kind})
const spawn=place=>news('spawn',{place})
export const headlines={
 589900:news('disengage'),
 589901:news('ifClue'),
 589902:pact(doom(2)),
 589903:pact(harm(3,3)),
 589904:choice('Sofrer 3 horrores',harm(0,3),'Colocar 2 perdições',doom(2)),
 589905:choice('Sofrer 2 danos e 2 horrores',harm(2,2),'Ficar amaldiçoado',curse),
 589908:news('die'),
 589909:news('each',{type:'Feitiço'}),
 589912:choice('Sofrer 2 danos e 2 horrores',harm(2,2),'Colocar 1 perdição',doom(1)),
 589913:avoid('horror'),
 589914:news('hunt'),
 589915:count('clues','split'),
 589916:count('doom','horror'),
 589917:count('doom','damage'),
 589918:count('monsters','horror'),
 589919:scale({op:'loot'},spawn('unstable')),
 589920:count('monsters','damage'),
 589921:news('other'),
 589922:choice('Colocar 1 perdição',doom(1),'Fazer aparecer um monstro',spawn('here')),
 589923:news('oneItem'),
 589924:news('each',{type:'Item'}),
 589925:news('clues'),
 589926:avoid('damage'),
 589927:scale({op:'deck',name:'aliados'},doom(1),'Influência'),
 589928:scale({op:'condition',name:'Abençoado'},spawn('here')),
 589929:test(will,{mod:-1,fail:[doom(1)]}),
 589930:scale({op:'item',trait:'curiosity'},curse),
 589931:scale({op:'money',n:3},curse)
}

export function headlineResult(e,hits){
 if(e.tiers)return e.tiers[hits>=3?2:hits?1:0]
 const n=Math.max(0,3-hits)
 return n?[e.avoid==='damage'?harm(n):harm(0,n)]:[]
}

// FAQ EN p. 3. Sem investigador não há espaço, inventário, perdas ou teste.
// Preservar escolhas e consequências que atuam sobre o restante da mesa.
export function appliesAfterDefeat(e){
 if(e.op==='extraMyths'||e.op==='newsPick')return true
 if(e.op!=='news')return false
 if(e.action==='spawn')return e.place==='unstable'||e.place==='printed'||!!e.dest
 if(e.action==='doom')return !!e.dest
 return ['other','hunt','defeat'].includes(e.action)
}

export function newspapers({cards,kit,creatures,locs,spots,adjacent,draw,doom,powers}){
 function start(g,i,c){
  const {tts,name}=cards[c.key],effect=headlines[tts]?[headlines[tts]]:cards[c.key].extra?expansionNews(tts):null
  if(!effect)return
  g.liveRoll=null
  const defeated=g.players[i].defeated
  g.story={id:c.id,i,spot:defeated?null:g.players[i].spot,headline:name,common:true,notes:[],
   steps:defeated?structuredClone(effect):[{op:'read'},...structuredClone(effect)]}
 }
 function step(g,e){
  const {i,notes,spot,steps}=g.story,p=g.players[i],mctx=creatures.map(g),nb=mctx.spots[spot]?.[2]
  const list=()=>kit.list(g,i)
  const choose=(title,routes)=>{
   if(routes.length)steps.unshift({op:'newsPick',title,routes})
   else notes.push('Sem alvo disponível')
  }
  function split(n){
   if(!n){notes.push('Sem perdas');return}
   choose('Distribua '+n+' entre dano e horror',Array.from({length:n+1},(_,d)=>[
    String(d),d+' de dano e '+(n-d)+' de horror',[harm(d,n-d)]]))
  }
  function unstable(next){
   const spaces=creatures.unstable(g)
   if(spaces.length===1)steps.unshift(next(spaces[0]))
   else choose('Escolha um espaço instável',spaces.map(s=>[s,s,[next(s)]]))
  }
  switch(e.action){
  case 'ifClue':
   if(p.stats.Pistas)steps.unshift(curse)
   else notes.push('Sem pistas em posse')
   break
  case 'pact':
   if(!g.piles.pactos.length||g.table.some(c=>c.owner===i&&cards[c.key].deck==='pactos')){
    notes.push('Pacto indisponível')
    steps.unshift(e.otherwise)
   }else choose('Aceitar um Pacto Obscuro?',[
    ['pact','Receber Pacto Obscuro',[{op:'deck',name:'pactos'}]],
    ['decline',e.otherwise.op==='harm'?'Sofrer 3 danos e 3 horrores':'Colocar 2 perdições',[e.otherwise]]])
   break
  case 'doom':{
   if(nb==='ruas'&&!e.dest){
    const places=mctx.adjacent[spot].filter(s=>mctx.locs[mctx.spots[s][2]])
    choose('Colocar '+e.n+' de perdição em um espaço adjacente',
     places.map(s=>[s,s,[news('doom',{n:e.n,dest:s})]]))
    break
   }
   for(let j=0;j<e.n;j++)doom(g,e.dest||spot)
   notes.push(e.n+' de perdição · '+(e.dest||spot))
   break
  }
  case 'die':{
   const n=randomInt(1,7)
   notes.push('Dado avulso · '+n)
   split(n);break
  }
  case 'count':{
   const n=e.what==='doom'?g.tokens.filter(t=>t.type==='Perdição'&&t.spot===spot).length:
    !mctx.locs[nb]?0:e.what==='clues'?g.tokens.filter(t=>t.type==='Pista'&&parentNb(t.spot,mctx)===parentNb(nb,mctx)).length:
    creatures.monsters(g).filter(c=>sameNeighborhood(spot,c.spot,mctx)).length
   if(e.kind==='split')split(n)
   else if(n)steps.unshift(e.kind==='damage'?harm(n):harm(0,n))
   else notes.push('Sem perdas')
   break
  }
  case 'clues':
   if(!p.stats.Pistas){notes.push('Sem pistas em posse');break}
   choose('Descarte pistas ou sofra 1 horror por pista mantida',
    Array.from({length:p.stats.Pistas+1},(_,n)=>[String(n),'Descartar '+n+' · '+(p.stats.Pistas-n)+' de horror',
     [news('discardClues',{n}),harm(0,p.stats.Pistas-n)]]))
   break
  case 'discardClues':
   p.stats.Pistas-=e.n;notes.push('Pistas descartadas · '+e.n);break
  case 'oneItem':{
   const items=list().filter(r=>r.type==='Item')
   if(!items.length)steps.unshift(harm(2))
   else choose('Descarte um item ou sofra 2 danos',[
    ...items.map(r=>[r.id,'Descartar '+r.name,[news('discard',{id:r.id})]]),['keep','Sofrer 2 danos',[harm(2)]]])
   break
  }
  case 'each':{
   const items=list().filter(r=>r.type===e.type)
   if(!items.length){notes.push('Nenhum bem desse tipo');break}
   // A lista é fixada uma única vez. Uma recarga preserva a sequência e o total.
   steps.unshift(...items.map(r=>news('keep',{id:r.id})),news('applyKept',{type:e.type}))
   break
  }
  case 'keep':{
   const r=list().find(x=>x.id===e.id)
   if(r)choose(r.name,[
    ['keep',r.type==='Item'?'Manter e sofrer 1 dano':'Manter e sofrer 1 horror',[news('kept')]],
    ['discard','Descartar '+r.name,[news('discard',{id:r.id})]]])
   break
  }
  case 'kept':g.story.kept=(g.story.kept||0)+1;break
  case 'applyKept':
   if(g.story.kept)steps.unshift(e.type==='Item'?harm(g.story.kept):harm(0,g.story.kept))
   break
  case 'discard':{
   const r=list().find(x=>x.id===e.id)
   if(r){kit.discard(g,i,r);notes.push('Descartou '+r.name)}
   break
  }
  case 'other':
   choose('Escolha outro investigador',g.players.flatMap((q,j)=>i===j||q.defeated?[]:
    [[String(j),q.name+' · '+q.spot,[news('spawn',{dest:q.spot})]]]))
   break
  case 'spawn':
   if(e.place==='unstable')unstable(dest=>news('spawn',{dest}))
   else if(e.place==='printed')notes.push(g.piles.monstros.length?draw(g,'monstros',i,'Mapa',true):'Baralho de monstros vazio')
   else notes.push(g.piles.monstros.length?draw(g,'monstros',i,'Mapa',true,{spot:e.dest||spot}):'Baralho de monstros vazio')
   break
  case 'disengage':unstable(dest=>news('move',{dest}));break
  case 'move':{
   if(e.dest===creatures.closedSpot(g)&&!e.override){
    choose('A barreira da carta 7 impede entrar em '+e.dest,[
     ['stay','Permanecer no local',[]],['override','Mover mesmo assim',[{...e,override:true}]]])
    break
   }
   if(e.override)g.log.push({i,text:'Regra da mesa · atravessou a barreira pela manchete'})
   const released=creatures.engaged(g,i)
   for(const c of released)creatures.setState(c)
   creatures.relocate(g,i,e.dest)
   if(e.dest!==spot)for(const c of released)creatures.engage(g,c)
   notes.push('Desengajou e moveu para '+e.dest)
   break
  }
  case 'hunt':
   // Guia 418.5f. Os monstros de carta normal, inclusive elites, não são épicos.
   choose('Escolha um monstro não épico',creatures.monsters(g).filter(c=>c.spot).map(c=>{
    const {remaining}=creatures.info(g,c)
    return [c.id,cards[c.key].name+' · '+c.spot+' · '+remaining+' de dano',[harm(remaining),news('defeat',{id:c.id})]]
   }))
   break
  case 'defeat':{
   const target=creatures.monsters(g).find(c=>c.id===e.id)
   if(target){
    powers.defeatMonster(g,i,target)
    notes.push('Derrotou '+cards[target.key].name)
   }
   break
  }
  default:throw new Error('Efeito de manchete desconhecido')
  }
 }
 return {start,step}
}
