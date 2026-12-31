import {settings} from './platform.js'
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||settings.motion==='off'
export const speed=()=>Number(settings.speed)||1
export const minimal=()=>reduce()||settings.motion==='reduced'||settings.quality==='low'
const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]]
export function dice(r,can=true){
 return r.dice.map((n,j)=>{
  const hit=r.faces?r.faces.includes(n+(r.adjust||0)):n+(r.adjust||0)>=(r.threshold??5)
  // A Faca de Chefe de Cozinha soma um ao dado rerrolado, e 6 vira 7. O cubo mostra a face 6; o número mostra o valor.
  const top=Math.max(1,Math.min(6,n)),faces=[top,7-top,...[1,2,3,4,5,6].filter(v=>v!==top&&v!==7-top)]
  return `<button class="die ${hit?'active':''}" data-cmd="reroll" data-v="${j}" ${can?'':'disabled'} aria-label="Dado ${j+1} · ${n} · ${hit?'sucesso':'falha'}" title="${n} · ${hit?'Sucesso':'Falha'}${can?' · Rerrolar':''}">
   <span class="cube">${faces.map(x=>`<span class="face">${pips[x].map(k=>`<i style="grid-area:${Math.ceil(k/3)} / ${(k-1)%3+1}"></i>`).join('')}</span>`).join('')}</span><b>${n}</b></button>`
 }).join('')
}
function motion(node,frames,ms=440,delay=0){
 if(!node||reduce())return
 return node.animate(frames,{duration:ms/speed(),delay:delay/speed(),easing:'cubic-bezier(.2,.72,.29,1)',fill:'backwards'})
}
export function rollAnimation(r){
 if(!r)return
 const dice=document.querySelectorAll('.dice .die')
 dice.forEach((el,i)=>{
  if(r.changed&&!r.changed.includes(i))return
  if(minimal())return motion(el,[{opacity:.4},{opacity:1}],170)
  const side=i%2?-1:1
  motion(el.querySelector('.cube'),[
   {transform:`translate3d(${side*37}px,-35px,45px) rotateX(${r.changed?480:770}deg) rotateY(${side*430}deg)`},
   {transform:'translateY(8px) rotateX(155deg) rotateY(75deg)',offset:.52},
   {transform:'translateY(-10px) rotateX(35deg) rotateY(22deg)',offset:.74},
   {transform:'translateY(1px) rotateX(-8deg) rotateY(-5deg)',offset:.9},
   {transform:'rotateX(-9deg) rotateY(10deg)'}],r.changed?525:740,Math.min(i,9)*35)
 })
}
export function changes(prev,g,i,phases,modal){
 if(!prev.table||!g.table||g.revision===prev.revision||reduce())return
 const scene=modal.open?modal:document.querySelector('#world')
 const notify=(s,style='')=>{
  scene.querySelector('.moment')?.remove()
  const el=document.createElement('div');el.className='moment '+style;el.textContent=s;scene.append(el)
  const a=motion(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none',offset:.22},{opacity:1,offset:.75},{opacity:0}],minimal()?820:1550)
  if(a)a.onfinish=()=>el.remove();else el.remove()
 }
 const event=g.lastAction?.revision===g.revision?g.lastAction.code:''
 const p=g.players[i],old=prev.players[i]
 const delta=Object.keys(p.stats).filter(k=>p.stats[k]!==old.stats[k])
 const phase=g.phase!==prev.phase||g.round!==prev.round
 if(phase)notify('Rodada '+g.round+'   ◆   '+phases[g.phase],'phase')
 else if(event==='undo')notify('Ação desfeita')
 else if(delta.length){
  notify(delta.map(k=>k+' '+(p.stats[k]>old.stats[k]?'+':'')+(p.stats[k]-old.stats[k])).join('  ·  '),delta.some(k=>['Vida','Sanidade'].includes(k)&&p.stats[k]<old.stats[k])?'loss':'gain')
 }else if(p.focus.length!==old.focus.length)notify('Concentração · '+(p.focus.length>old.focus.length?p.focus.at(-1):'gasta'),'gain')
 else if(event==='activate'||event==='chapter'||event==='shuffle')notify(g.log.at(-1).text)
 else if(event==='draw'||event==='card'||g.rumor?.id!==prev.rumor?.id)notify(g.log.at(-1).text)
 if(!minimal()&&event==='shuffle')for(let j=0;j<4;j++){
  const tile=document.createElement('div');tile.className='shuffleFX';scene.append(tile)
  motion(tile,[{opacity:0},{opacity:1,transform:`translateX(${j%2?-56:56}px) rotate(${j*12-18}deg)`},{opacity:0,transform:'none'}],540,j*70).onfinish=()=>tile.remove()
 }
 if(!minimal())for(const card of prev.table){
  if(g.table.some(c=>c.id===card.id))continue
  const node=document.querySelector('[data-card="'+card.id+'"]')
  if(!node||!node.src||node.closest('.strip'))continue
  const rect=node.getBoundingClientRect()
  if(!rect.width)continue
  const clone=node.cloneNode();clone.removeAttribute('data-card')
  Object.assign(clone.style,{position:'fixed',pointerEvents:'none',zIndex:50,inset:rect.top+'px auto auto '+rect.left+'px',width:rect.width+'px',height:rect.height+'px'})
  scene.append(clone)
  motion(clone,[{opacity:1},{opacity:0,transform:'translate(100px,-70px) rotate(14deg) scale(.25)'}]).onfinish=()=>clone.remove()
 }
}
export function deal(){
 if(minimal())return
 document.querySelectorAll('.strip button').forEach((el,i)=>motion(el,[{opacity:0,transform:'translateX(-130px) translateY(-20px) rotate(-15deg)'},{opacity:1,transform:'none'}],450,i*80))
}
