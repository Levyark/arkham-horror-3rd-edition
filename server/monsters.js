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
export function creatures({people,adjacent,spots,locs},cards,doom,initial){
 const streets=Object.keys(adjacent).filter(s=>spots[s][2]==='ruas')
 const places=Object.values(locs).flat()
 const monsters=g=>g.table.filter(c=>c.zone==='Mapa'&&cards[c.key].deck==='monstros')
 const engaged=(g,i)=>monsters(g).filter(c=>c.engaged===i)
 const blocks=(g,i)=>engaged(g,i).some(c=>!info(g,c).observer)
 const unstable=g=>[...new Set(cards[g.discards.eventos.at(-1)]?.doom||[initial])]
 function info(g,c){
  const k=cards[c.key].tts
  const [hp,attack,evade,damage,horror,loot,speed,prey,spawn]=profiles[k]
  return {hp:hp+(k===952300?g.players.length:0),attack,evade,damage,horror,loot,speed,prey,spawn,
   elusive:k===954500,observer:k===953600,patrol:k===955100,cultist:/cultista/i.test(cards[c.key].name)}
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
 function moves(g,i){
  const p=g.players[i]
  if(p.defeated||blocks(g,i)||!adjacent[p.spot])return []
  const barrier=g.table.some(c=>c.zone==='Códice'&&cards[c.key].name==='7'&&c.side==='front')&&g.epicenter
  const stop=s=>s===barrier||monsters(g).some(c=>c.spot===s&&ready(c)&&!info(g,c).elusive)
  return [...routes(p.spot,stop)].filter(([s,path])=>s!==barrier&&path.length&&path.length<=2+Math.min(2,p.stats.Dinheiro))
   .map(([spot,path])=>({spot,path,cost:Math.max(0,path.length-2)}))
 }
 const ready=c=>c.engaged==null&&!c.exhausted
 function targets(g,c,at){
  const {prey}=info(g,c)
  const candidates=g.players.map((p,i)=>({p,i})).filter(({p})=>!p.defeated&&(!at||p.spot===at))
  if(!prey)return candidates
  const key=prey.slice(1),sign=prey[0]==='+'?1:-1
  const value=({p})=>sign*(p.stats[key]??(people[p.hero].skills[key]+Number(p.focus.includes(key))))
  const best=Math.max(...candidates.map(value))
  return candidates.filter(x=>value(x)===best)
 }
 function setState(c,engaged=null,exhausted=false){
  c.engaged=engaged;c.exhausted=exhausted;c.side=ready(c)?'back':'front'
 }
 function engage(g,c){
  if(!ready(c)||info(g,c).elusive)return
  const target=targets(g,c,c.spot)[0]
  if(target)setState(c,target.i)
 }
 function relocate(g,i,spot){
  g.players[i].spot=spot
  for(const c of engaged(g,i))c.spot=spot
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
 function spawn(g,c){
  const kind=info(g,c).spawn
  if(kind==='perdição'){
   const count=s=>g.tokens.filter(t=>t.spot===s&&t.type==='Perdição').length
   const max=Math.max(...places.map(count))
   c.spot=places.find(s=>count(s)===max)
  }else if(kind==='instável')c.spot=unstable(g)[0]
  else{
   const p=kind==='líder'?g.players[g.leader]:targets(g,c)[0]?.p
   c.spot=closestStreets(p?.spot||initial)[0]
  }
  engage(g,c)
 }
 function activate(g,c){
  engage(g,c)
  if(!ready(c))return
  const {speed,patrol,elusive}=info(g,c)
  if(!speed){
   const s=elusive?adjacent[c.spot]?.find(s=>places.includes(s)):c.spot
   if(s)doom(g,s)
   return
  }
  const dest=patrol?unstable(g):targets(g,c).map(x=>x.p.spot)
  const path=speed==='direto'?dest.slice(0,1):nearest(c.spot,dest)?.path.slice(0,speed)
  for(const s of path||[]){
   c.spot=s;engage(g,c)
   if(!ready(c))break
  }
 }
 function phase(g){
  const summary=[]
  for(const c of monsters(g)){
   if(!ready(c))continue
   const before=c.spot
   activate(g,c)
   if(before!==c.spot)summary.push(cards[c.key].name.split(' - ')[0]+' → '+c.spot)
   else if(!info(g,c).speed&&ready(c))summary.push('Perdição por '+cards[c.key].name.split(' - ')[0])
  }
  for(let n=0;n<g.players.length;n++){
   const i=(g.leader+n)%g.players.length,p=g.players[i]
   for(const c of engaged(g,i)){
    const m=info(g,c)
    p.stats.Vida=Math.max(0,p.stats.Vida-m.damage)
    p.stats.Sanidade=Math.max(0,p.stats.Sanidade-m.horror)
    summary.push(p.name+' · '+m.damage+' dano / '+m.horror+' horror')
    if(!p.stats.Vida||!p.stats.Sanidade){
     for(const other of engaged(g,i))setState(other,null,true)
     break
    }
   }
  }
  for(const c of monsters(g))if(c.exhausted){
   setState(c)
   const target=targets(g,c,c.spot).find(({p})=>p.stats.Vida&&p.stats.Sanidade)
   if(target&&!info(g,c).elusive)setState(c,target.i)
  }
  return summary.join(' · ')||'Monstros ativados sem causar dano ou horror'
 }
 function reckon(g){
  const destinations=[]
  for(const c of monsters(g))if(info(g,c).cultist){
   const s=streets.includes(c.spot)?adjacent[c.spot][0]:c.spot
   doom(g,s);destinations.push(s)
  }
  return destinations.length?'Perdição dos cultistas em '+destinations.join(', '):'Nenhum cultista no mapa'
 }
 return {monsters,engaged,blocks,unstable,info,moves,relocate,engage,setState,spawn,phase,reckon,closestStreets}
}
