// Conservar o valor original, inclusive em escolhas compostas (investigador|espaço).
// Nomes de pessoas, títulos de cartas e descrições não identificam um destino.
export function spatialOptions(options,map,tokens=[]){
 const groups=new Map(),other=[]
 for(const pair of options||[]){
  const [key]=pair
  const value=typeof key==='string'?key.split('|').at(-1):null
  const token=value&&tokens.find(t=>t.id===value||'tok:'+t.id===value)
  const spot=token?.spot||value
  if(!spot||!Object.hasOwn(map.spots,spot)){other.push(pair);continue}
  if(!groups.has(spot))groups.set(spot,[])
  groups.get(spot).push(pair)
 }
 return groups.size?{groups,other}:null
}

// Nome em uma ou duas linhas parecidas, com a largura medida em pixels de tela.
const pen=globalThis.document?.createElement('canvas').getContext('2d')
function wrapName(name){
 if(pen)pen.font='600 11px system-ui,sans-serif'
 const wide=t=>pen?pen.measureText(t).width:t.length*6,words=name.split(' ')
 let lines=[name]
 if(wide(name)>84)for(let k=1;k<words.length;k++){
  const pair=[words.slice(0,k).join(' '),words.slice(k).join(' ')]
  if(Math.max(...pair.map(wide))<Math.max(...lines.map(wide)))lines=pair
 }
 return {text:lines.join('\n'),width:Math.ceil(Math.max(...lines.map(wide)))+10,height:lines.length*12+5}
}
const DIRECTIONS=Array.from({length:16},(_,k)=>[Math.cos(k*Math.PI/8),Math.sin(k*Math.PI/8)])
const cover=(x,y,w,h,r)=>Math.max(0,Math.min(x+w/2,r.x+r.width/2)-Math.max(x-w/2,r.x-r.width/2))*Math.max(0,Math.min(y+h/2,r.y+r.height/2)-Math.max(y-h/2,r.y-r.height/2))
// Abaixo de tantos pixels por unidade do mapa, o nome impresso no azulejo já não se lê.
const READABLE=34

export function mapLabels(root,map,project,obstacles=()=>[]){
 const layer=document.createElement('div')
 layer.className='mapLabels'
 root.append(layer)
 let active=null,places=[],nodes=[],last=''
 let previousLayout='',enabled=true
 function refresh(){
  const names=active?.spots||places
  const key=JSON.stringify([!!active,active?.dragOrigin,active?.labels,names])
  if(key===last)return
  last=key
  nodes=names.filter(name=>map.spots[name]).map(name=>{
   const road=map.spots[name][2]==='ruas'
   const item=document.createElement(active?'button':'span')
   item.className='mapName'+(road?' roadName':'')
   item.dataset.spot=name
   const text=document.createElement('span')
   const full=active?.labels?.[name]||map.tiles.find(t=>t.tag===name)?.label||name,size=wrapName(full)
   text.textContent=size.text
   item.append(text)
   if(active){
    if(active.dragOrigin===name)item.classList.add('dragOrigin')
    item.type='button'
    item.title=full
    item.setAttribute('aria-label',full)
    item.onclick=()=>active?.choose(name)
   }
   return {item,text,name,road,full,size}
  }).sort((a,b)=>Number(a.road)-Number(b.road))
  layer.replaceChildren(...nodes.map(n=>n.item))
  previousLayout=''
 }
 // De longe, cada nome procura o lugar mais próximo do seu espaço que não cubra peças, fichas nem outros nomes.
 function rest(rect,scale){
  layer.hidden=!enabled||scale>READABLE
  if(layer.hidden)return
  const compact=rect.width<600,taken=[]
  for(const node of root.querySelectorAll('#unstable,.camera,#actionBar,#last')){
   const b=node.getBoundingClientRect()
   if(b.width)taken.push({x:b.left-rect.left+b.width/2,y:b.top-rect.top+b.height/2,width:b.width,height:b.height})
  }
  const things=obstacles().map(o=>({...o,x:o.x-rect.left,y:o.y-rect.top}))
  const points=nodes.map(node=>{const pt=project(node.name);return {node,x:Math.round(pt.x-rect.left),y:Math.round(pt.y-rect.top)}})
  for(const {node,x,y} of points){
   const {item,text,road,size:{width,height}}=node
   item.hidden=x<0||y<0||x>rect.width||y>rect.height||road&&(compact||scale<20)
   if(item.hidden)continue
   let best=null,least=Infinity
   for(const gap of [5,16,30,46,64,84,108])for(const [cos,sin] of DIRECTIONS){
    // A distância conta da borda da etiqueta, em qualquer direção.
    const reach=Math.min(width/2/Math.max(Math.abs(cos),.001),height/2/Math.max(Math.abs(sin),.001))+gap
    const sx=Math.round(cos*reach),sy=Math.round(sin*reach),cx=x+sx,cy=y+sy
    if(cx<width/2+2||cx+width/2+2>rect.width||cy<height/2+2||cy+height/2+2>rect.height)continue
    if(taken.some(r=>cover(cx,cy,width+4,height+4,r)))continue
    // O miolo de uma peça ou ficha nunca fica coberto. Sem outro lugar, o nome não aparece.
    if(things.some(r=>cover(cx,cy,width,height,{...r,width:r.width*.6,height:r.height*.6})))continue
    let cost=gap*1.6+(sin<0?2:0)-(node.last===gap+'/'+cos+'/'+sin?9:0)
    for(const r of things){const c=cover(cx,cy,width,height,r);if(c)cost+=8+c*.6;if(cost>=least)break}
    if(cost<least)for(const p of points)if(p.node!==node&&!p.node.road&&Math.abs(cx-p.x)<width/2+4&&Math.abs(cy-p.y)<height/2+4)cost+=14
    if(cost<least){least=cost;best={sx,sy,gap,key:gap+'/'+cos+'/'+sin}}
   }
   item.classList.toggle('pinOnly',!best)
   node.last=best?.key
   if(!best)continue
   const {sx,sy,gap}=best
   item.style.transform='translate('+x+'px,'+y+'px)'
   text.style.marginLeft=sx+'px'
   item.style.setProperty('--label-y',sy+'px')
   item.classList.toggle('linked',gap>5)
   if(gap>5){
    item.style.setProperty('--angle',Math.atan2(sy,sx)+'rad')
    item.style.setProperty('--reach',Math.hypot(sx,sy)-5+'px')
   }
   taken.push({x:x+sx,y:y+sy,width,height})
  }
 }
 function layout(distance){
  if(!nodes.length)return
  const rect=root.getBoundingClientRect()
  const a=project(null,.22,[0,0]),b=project(null,.22,[1,0]),c=project(null,.22,[0,1])
  const key=[a.x,a.y,b.x,b.y,c.x,c.y,rect.width,rect.height].map(n=>Math.round(n*10)).join(',')+'|'+(map.spots.hidden_path||'')+enabled+obstacles.version
  if(previousLayout===key)return
  previousLayout=key
  if(!active)return rest(rect,Math.hypot(b.x-a.x,b.y-a.y))
  layer.hidden=false
  const points=nodes.map(n=>{
   const pt=project(n.name)
   return {...n,x:Math.round(pt.x-rect.left),y:Math.round(pt.y-rect.top)}
  })
  const taken=[]
  const compact=rect.width<600
  const blocked=active?root.querySelector('#mapPrompt'):root.querySelector('#unstable')
  const bounds=blocked?.getBoundingClientRect()
  if(bounds?.width)taken.push({x:bounds.left-rect.left+bounds.width/2,y:bounds.top-rect.top+bounds.height/2,width:bounds.width,height:bounds.height})
  for(const {item,text,x,y,name,road,size} of points){
   const show=active||distance>30
   item.hidden=!show||x<0||y<0||x>rect.width||y>rect.height
   if(item.hidden)continue
   item.style.transform='translate('+x+'px,'+y+'px)'
   const {width,height}=size
   const dy=(active?16:11)+height/2
   const dx=width/2+(active?16:11)
   const offsets=[[0,dy],[0,-dy],[-dx,0],[dx,0],[-width*.32,-dy],[width*.32,dy],[width*.32,-dy],[-width*.32,dy]]
   if(!road)for(const direction of [-1,1]){
    offsets.push([0,direction*(dy+19)])
    for(const side of [-1,1])offsets.push([side*dx,direction*dy],[side*width*.35,direction*(dy+20)])
   }
   const offset=offsets.find(([delta,dy])=>{
    const cx=x+delta
    const cy=y+dy
    if(cx<width/2||cx+width/2>rect.width||cy<height/2||cy+height/2>rect.height)return false
    if(taken.some(r=>Math.abs(cx-r.x)<(width+r.width)/2+2&&Math.abs(cy-r.y)<(height+r.height)/2+2))return false
    return !points.some(p=>p.name!==name&&(active||!p.road)&&Math.abs(cx-p.x)<width/2+(active?14:7)&&Math.abs(cy-p.y)<height/2+(active?14:7))
   })
   const label=!!offset&&(!road||!compact&&(active||distance<39))
   item.classList.toggle('pinOnly',!label)
   const [sx,sy]=label?offset:[0,y<40?27:-27]
   const linked=label&&Math.hypot(sx,sy)>dy+3
   item.classList.toggle('linked',linked)
   if(linked){
    item.style.setProperty('--angle',Math.atan2(sy,sx)+'rad')
    item.style.setProperty('--reach',Math.hypot(sx,sy)-(active?12:5)+'px')
   }
   text.style.marginLeft=sx+'px'
   item.style.setProperty('--label-y',sy+'px')
   if(label)taken.push({x:x+sx,y:y+sy,width,height})
  }
 }
 return {
  setPlaces(names){places=names;refresh()},
  setChoice(next){active=next;refresh()},
  setEnabled(on){enabled=on;previousLayout=''},
  layout,dispose(){layer.remove()}
 }
}
