// Movimento das cartas da bandeja: comprar, jogar, descartar, reorganizar e olhar de perto.
// Só mexe em cópias e em animações. O que está na mesa continua vindo do servidor.
import {minimal,speed} from './presentation.js'
const EASE='cubic-bezier(.2,.75,.25,1)'
const cards=()=>[...document.querySelectorAll('#tray .strip>button')]
const idOf=el=>el.dataset.cmd==='asset'?'base:'+el.dataset.v:el.dataset.v
const byId=id=>cards().find(el=>idOf(el)===id)
const tabOf=name=>document.querySelector('#tray .tabs [data-cmd="tab"][data-v="'+name+'"]')
const visible=r=>r&&r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth
const wait=ms=>new Promise(done=>setTimeout(done,ms/speed()))
const hidden=()=>document.body.classList.contains('cenaCheia')

export function hand({source,hint,sound}){
 let flights=0
 // As cópias voam por cima de tudo, inclusive das janelas abertas.
 const air=document.createElement('div');air.id='cardsInAir';air.popover='manual';air.setAttribute('aria-hidden','true')
 const lift=node=>{
  if(!air.isConnected)document.body.append(air)
  if(air.showPopover&&!air.matches(':popover-open'))air.showPopover()
  air.append(node);flights++
  return ()=>{node.remove();if(!--flights&&air.matches(':popover-open'))air.hidePopover()}
 }
 const area=el=>{const i=el?.querySelector('img');const q=i?.getBoundingClientRect(),r=q?.height>20&&q.width>12?q:el?.getBoundingClientRect();return r&&{left:r.left,top:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom}}
 // Uma carta solta, do tamanho em que será vista de perto. Quem voa só muda a escala.
 const W=220,H=330
 function copy(url){
  const el=document.createElement('div');el.className='flying'
  el.innerHTML='<div><i class="front"></i><i class="back"></i></div>'
  if(url)el.querySelector('.front').style.backgroundImage='url("'+url+'")'
  return el
 }
 const at=(r,turn=0,extra=1)=>{const s=Math.min(r.width/W,r.height/H)*extra;return `translate(${r.left+r.width/2-W/2}px,${r.top+r.height/2-H/2}px) rotate(${turn}deg) scale(${s})`}
 const center=(k=.46)=>{const w=document.querySelector('#world')?.getBoundingClientRect()||{left:0,top:0,width:innerWidth,height:innerHeight},h=Math.min(H,w.height*.72);return {left:w.left+w.width/2-h/3,top:w.top+w.height*k-h/2,width:h/1.5,height:h}}
 const deckSpot=()=>{const b=[...document.querySelectorAll('#top [data-v="tools"]')].map(x=>x.getBoundingClientRect()).find(visible);return b?{left:b.left+b.width/2-18,top:b.bottom+4,width:36,height:54}:{left:innerWidth-40,top:innerHeight*.35,width:36,height:54}}
 const bump=el=>el?.animate([{transform:'none'},{transform:'scale(1.14)',filter:'brightness(1.6)'},{transform:'none'}],{duration:340/speed(),easing:'ease-out'})
 const hide=(el,ms)=>el?.animate([{opacity:0},{opacity:0}],{duration:ms/speed()})

 // Do baralho para a mão. Uma carta sozinha se mostra no meio da mesa antes de descer.
 async function draw(card,from,k,alone){
  const url=await source(card);if(!url||hidden())return
  const target=()=>area(byId(card.id))||area(tabOf(card.zone==='Mão'?'Minha mão':card.zone))
  if(!visible(target()))return
  const el=copy(url),inner=el.firstChild,land=lift(el),show=alone?620:0,ms=520+show+k*130,mid=center()
  hide(byId(card.id),ms+230);sound('card')
  const a=from,frames=alone
   ?[{transform:at(a,-14),opacity:.2,easing:EASE},{transform:at(mid,-2),opacity:1,offset:.36},{transform:at(mid,1.5),offset:.68,easing:'cubic-bezier(.5,0,.7,.4)'},{transform:at(target(),0),opacity:1}]
   :[{transform:at(a,-14),opacity:.2},{transform:at(a,-10),opacity:1,offset:.12,easing:EASE},{transform:at(target(),0),opacity:1}]
  inner.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(180deg)',offset:.1,easing:'ease-in-out'},{transform:'rotateY(0)',offset:alone?.42:.7},{transform:'rotateY(0)'}],{duration:(760+show)/speed(),delay:k*130/speed(),fill:'both'})
  await el.animate(frames,{duration:(760+show)/speed(),delay:k*130/speed(),fill:'both'}).finished.catch(()=>{})
  land();sound('place')
  const slot=byId(card.id);if(slot)settle(slot);else bump(tabOf(card.zone==='Mão'?'Minha mão':card.zone))
 }
 const settle=el=>el.animate([{transform:'translateY(5px) scale(1.04)',filter:'brightness(1.7)'},{transform:'none',filter:'none'}],{duration:300/speed(),easing:'ease-out'})

 // De um lugar para outro da interface: comprar na vitrine ou entregar a alguém.
 async function travel(url,from,to,face=0){
  if(!url||!visible(from)||!visible(to)||hidden())return
  const el=copy(url),land=lift(el);sound('card')
  const high={left:(from.left+to.left)/2-20,top:Math.min(from.top,to.top)-90,width:from.width*1.15,height:from.height*1.15}
  await el.animate([{transform:at(from)},{transform:at(high,face?10:-6),offset:.5},{transform:at(to),opacity:.3}],{duration:620/speed(),fill:'both',easing:'ease-in-out'}).finished.catch(()=>{})
  land()
 }

 // Uma carta que sai do jogo queima da borda para dentro.
 async function burn(url,from){
  if(!url||!visible(from)||hidden())return
  const image=new Image();image.src=url;await image.decode().catch(()=>{});if(!image.width)return
  const w=130,h=195,m=34,el=document.createElement('canvas');el.className='burning';el.width=w+m*2;el.height=h+m*2
  const c=el.getContext('2d',{willReadFrequently:true}),land=lift(el),r=from.height/h
  Object.assign(el.style,{left:from.left+from.width/2-(w/2+m)*r+'px',top:from.top-m*r+'px',width:el.width*r+'px',height:el.height*r+'px'})
  const pic=document.createElement('canvas');pic.width=w;pic.height=h;const pc=pic.getContext('2d',{willReadFrequently:true}),k=Math.min(w/image.width,h/image.height)
  pc.drawImage(image,(w-image.width*k)/2,(h-image.height*k)/2,image.width*k,image.height*k)
  let data;try{data=pc.getImageData(0,0,w,h)}catch{land();return}
  const base=new Uint8ClampedArray(data.data),mask=new Float32Array(w*h),seed=Math.random()*50
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,n=Math.sin(u*9+seed)*Math.cos(v*8-seed)*.5+Math.sin(u*23-v*19+seed)*.27+Math.sin(u*47+v*41)*.14+(Math.random()-.5)*.09;mask[y*w+x]=(1-v)*.62+Math.min(u,1-u)*.5+n*.2+.1}
  const sparks=Array.from({length:26},()=>({x:Math.random()*w,b:Math.random()*.7,s:20+Math.random()*50,d:(Math.random()-.5)*26,r:.7+Math.random()*1.5}))
  el.animate([{transform:'none'},{transform:'translateY(-62%) scale(1.25)'}],{duration:420/speed(),fill:'both',easing:EASE})
  sound('burn');const t0=performance.now(),ms=1050/speed()
  await new Promise(done=>{const step=now=>{
   const t=Math.min(1,(now-t0)/ms),q=t*1.5-.26
   for(let i=0;i<mask.length;i++){const d=mask[i]-q,j=i*4;if(d<0)data.data[j+3]=0;else if(d<.09&&base[j+3]){const f=1-d/.09;data.data[j]=base[j]+(255-base[j])*f;data.data[j+1]=base[j+1]*(1-f)+(f<.6?70:190)*f;data.data[j+2]=base[j+2]*(1-f)+20*f;data.data[j+3]=255}else if(d<.2){const f=(d-.09)/.11;for(let z=0;z<3;z++)data.data[j+z]=base[j+z]*(.25+.75*f)}}
   c.clearRect(0,0,el.width,el.height);c.putImageData(data,m,m)
   for(const s of sparks){const a=(t-.12-s.b*.7)/.4;if(a<0||a>1)continue;c.globalAlpha=(1-a)*.95;c.fillStyle=a<.4?'#ffd890':'#ff8a3c';c.beginPath();c.arc(m+s.x+s.d*a,m+h*(1-(s.b))-s.s*a,s.r*(1-a*.5),0,7);c.fill()}
   c.globalAlpha=1;t<1?requestAnimationFrame(step):done()
  };requestAnimationFrame(step)})
  land()
 }

 // Usar uma carta que não tem cena própria: ela sobe, acende e volta para a mão ou queima.
 async function play(id,card,old,gone){
  if(minimal()||hidden())return
  const url=await source(card||{id}),from=area(byId(id))||old;if(!url||!visible(from))return
  const el=copy(url),land=lift(el),mid=center(.44);el.classList.add('playing');hide(byId(id),1500);sound('shine')
  await el.animate([{transform:at(from)},{transform:at(mid,-3,1.05),offset:.42,easing:'ease-in-out'},{transform:at(mid,0,1)}],{duration:680/speed(),fill:'both',easing:EASE}).finished.catch(()=>{})
  el.classList.add('lit');await wait(430)
  if(gone){const r=el.getBoundingClientRect();land();return burn(url,r)}
  const back=area(byId(id));if(visible(back))await el.animate([{transform:at(mid)},{transform:at(back)}],{duration:360/speed(),fill:'both',easing:'cubic-bezier(.5,0,.7,.4)'}).finished.catch(()=>{})
  land();const slot=byId(id);if(slot)settle(slot)
 }

 const grab=()=>{const strip=document.querySelector('#tray .strip');return {scroll:strip?.scrollLeft||0,cards:new Map(cards().map(el=>[idOf(el),{rect:area(el),url:el.querySelector('img')?.src,lit:!!el.querySelector('.lit')}]))}}
 // Compara a bandeja de antes com a de agora e anima só a diferença.
 function after(before,prev,g,me,{tab,quiet,used}={}){
  const strip=document.querySelector('#tray .strip');if(!strip)return
  strip.scrollLeft=before.scroll
  if(minimal())return
  const now=cards(),news=[]
  for(const el of now){
   const id=idOf(el),old=before.cards.get(id)
   if(!old){news.push(id);continue}
   const r=area(el),dx=old.rect.left-r.left,dy=old.rect.top-r.top
   if(Math.abs(dx)>2||Math.abs(dy)>2)el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:380/speed(),easing:EASE})
   if(!old.lit&&el.querySelector('.lit'))el.classList.add('justLit')
  }
  if(quiet||!prev.table||g.lastAction?.code==='undo')return
  if(used&&!used.scene)play(used.id,g.table.find(c=>c.id===used.id)||prev.table.find(c=>c.id===used.id),before.cards.get(used.id)?.rect,!used.id.startsWith('base:')&&!g.table.some(c=>c.id===used.id))
  const mine=c=>c.owner===me&&c.zone==='Mão'&&!c.encounter
  const came=g.table.filter(c=>!c.spot&&!c.encounter&&!prev.table.some(p=>p.id===c.id)&&(mine(c)||news.includes(c.id))).slice(0,6)
  came.forEach((c,k)=>draw(c,deckSpot(),k,came.length===1&&mine(c)))
  for(const c of g.table){
   const p=prev.table.find(x=>x.id===c.id);if(!p||p.zone===c.zone&&p.owner===c.owner)continue
   const from=before.cards.get(c.id)
   if(mine(c)&&from){const slot=byId(c.id);travel(from.url,from.rect,area(slot||tabOf('Minha mão'))).then(()=>bump(tabOf('Minha mão')))}
   else if(from&&c.owner!=null&&c.owner!==me){const a=document.querySelectorAll('#top .avatar')[c.owner];travel(from.url,from.rect,area(a),1).then(()=>bump(a))}
  }
  const edge=strip.getBoundingClientRect()
  for(const p of prev.table)if(!g.table.some(c=>c.id===p.id)&&p.id!==used?.id){const from=before.cards.get(p.id);if(from&&from.rect.left<edge.right-20&&from.rect.right>edge.left+20)burn(from.url,from.rect)}
 }
 // Trocar de aba: as cartas sobem em leque.
 function enter(){
  if(minimal())return
  cards().forEach((el,i)=>el.animate([{opacity:0,transform:`translate(${-18-i*6}px,46px) rotate(${-7+i}deg)`},{opacity:1,transform:'none'}],{duration:360/speed(),delay:Math.min(i,10)*38/speed(),easing:EASE,fill:'backwards'}))
 }
 // Números que mudaram pulam e mostram a diferença.
 function numbers(prev,g,me){
  if(minimal()||!prev.table||!g.table||prev.seat!==g.seat)return
  const boxes=[document.querySelector('#side .stats'),document.querySelector('#top .stats')],pairs=[[prev.players[me]?.stats,g.players[me]?.stats],[prev.track,g.track]]
  pairs.forEach(([a,b],n)=>a&&b&&Object.keys(b).forEach((key,i)=>{
   const d=b[key]-a[key],el=boxes[n]?.children[i];if(!d||!el||Number.isNaN(d))return
   const bad=(['Vida','Sanidade'].includes(key)?d<0:['Atraso','Perdição','Terror'].includes(key)&&d>0)
   el.dataset.delta=(d>0?'+':'−')+Math.abs(d);el.classList.add(bad?'fell':'rose')
  }))
 }

 // Olhar de perto: a carta grande acompanha o ponteiro, inclinada e com brilho.
 let peek=null,shown='',timer=0
 const hover=matchMedia('(hover:hover) and (pointer:fine)')
 function drop(){clearTimeout(timer);shown='';peek?.classList.remove('on')}
 async function show(el){
  const id=idOf(el),url=el.querySelector('img')?.src;if(!url)return
  if(!peek){peek=document.createElement('div');peek.id='peek';peek.setAttribute('aria-hidden','true');peek.innerHTML='<div><img alt=""><i></i></div><p></p>'}
  if(!peek.isConnected)document.body.append(peek)
  const picture=peek.querySelector('img');picture.src=url;await picture.decode().catch(()=>{});if(shown!==id)return
  const text=hint(id);peek.lastChild.textContent=text||'';peek.lastChild.hidden=!text
  const r=byId(id)?.getBoundingClientRect(),t=document.querySelector('#tray').getBoundingClientRect();if(!r)return
  const h=Math.min(430,t.top-26-(text?64:0)),w=h*picture.naturalWidth/picture.naturalHeight
  if(h<150)return
  peek.style.setProperty('--h',h+'px')
  peek.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2))+'px';peek.style.width=w+'px';peek.style.bottom=innerHeight-t.top+14+'px'
  peek.classList.add('on')
 }
 document.addEventListener('pointerover',e=>{
  if(!hover.matches||e.pointerType==='touch'||flights)return
  const el=e.target.closest?.('#tray .strip>button');if(!el)return shown&&drop()
  const id=idOf(el);if(id===shown)return
  const quick=!!shown;shown=id;clearTimeout(timer);el.removeAttribute('title');timer=setTimeout(()=>show(el),quick?0:140)
 })
 document.addEventListener('pointermove',e=>{
  if(!shown||!peek?.classList.contains('on')||minimal())return
  const r=byId(shown)?.getBoundingClientRect();if(!r)return drop()
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  peek.style.setProperty('--x',x.toFixed(3));peek.style.setProperty('--y',y.toFixed(3))
 },{passive:true})
 for(const event of ['pointerdown','blur','wheel'])addEventListener(event,drop,{passive:true})
 return {grab,after,enter,numbers,play}
}
