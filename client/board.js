import {settings,artURL,isArtURL,loadData} from './platform.js'
import {minimal,speed} from './presentation.js'
import * as T from 'three'
import {GLTFLoader} from '/GLTFLoader.js'
import {OrbitControls} from '/OrbitControls.js'
import {OBJLoader} from '/OBJLoader.js'

export const colors=['#efbd60','#60d8cc','#ec8397','#9bb5fe','#bd91eb','#a4cc68']
export function board(root,C,select,move,loadCard,warn){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,180)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
 const el=renderer.domElement;el.setAttribute('aria-label','Mesa tridimensional');root.prepend(el)
 renderer.shadowMap.type=T.PCFShadowMap
 const controls=new OrbitControls(camera,el),target=new T.Vector3(0,0,-3.6)
 controls.maxPolarAngle=1.22;controls.minDistance=5;controls.maxDistance=110;controls.screenSpacePanning=false
 const terrain=new T.Group(),pieces=new T.Group(),spread=new T.Group();scene.add(terrain,pieces,spread)
 let queued=false,drag,selected='',signature='',preset='iso'
 controls.addEventListener('start',()=>preset='')
 let previewTarget
 function render(){
  if(queued)return
  queued=true
  requestAnimationFrame(()=>{
   queued=false;renderer.render(scene,camera)
   if(!previewTarget)return
   const {canvas,spot,until}=previewTarget
   if(!canvas.isConnected||performance.now()>until){previewTarget=null;return}
   // Mostre o trecho da mesa no próprio painel de Mito, sem mover a câmera.
   const point=projectSpot(spot),box=el.getBoundingClientRect(),w=canvas.width,h=canvas.height
   if(!point||!box.width)return
   const ratio=el.width/box.width
   const zoom=Math.min(el.width,el.height*w/h,box.height*ratio*38/controls.getDistance())
   const sx=T.MathUtils.clamp((point.x-box.left)*ratio-zoom/2,0,el.width-zoom)
   const sy=T.MathUtils.clamp((point.y-box.top)*ratio-zoom*h/w/2,0,el.height-zoom*h/w)
   canvas.getContext('2d').drawImage(el,sx,sy,zoom,zoom*h/w,0,0,w,h)
  })
 }
 function preview(canvas,spot){previewTarget={canvas,spot,until:performance.now()+2300};render()}
 controls.addEventListener('change',render)
 function quality(){const low=settings.quality==='low';renderer.shadowMap.enabled=!low;renderer.setPixelRatio(low?1:Math.min(1.65,devicePixelRatio));resize()}
 function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render()}
 function view(mode){
  root.dataset.view=mode
  const clip=root.querySelector("#motionClip");if(clip)clip.hidden=true
  preset=mode;resize();const iso=mode==='iso',distance=Math.max(39,66/camera.aspect)*(iso?1.13:1)
  controls.target.copy(target);camera.position.copy(target).add(new T.Vector3(iso?.105:0,iso?.86:1,iso?.52:.001).normalize().multiplyScalar(distance));controls.update();render()
 }
 function center(spot){if(!C.spots[spot])return;preset='';const [x,z]=C.spots[spot];controls.target.set(x,0,z);camera.position.set(x,14,z+7);controls.update();render()}
 function projectSpot(spot,y=.22,pt=C.spots[spot]){if(!pt)return null;camera.updateMatrixWorld();const v=new T.Vector3(pt[0],y,pt[1]).project(camera),r=el.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}
 function projectPiece(key){
  const obj=[...pieces.children,...spread.children].find(o=>o.userData.key===key)
  return obj?projectSpot(null,obj.position.y+.18,[obj.position.x,obj.position.z]):null
 }
 quality();new ResizeObserver(()=>preset?view(preset):resize()).observe(root);view('iso')
 scene.background=new T.Color(0x091918);scene.add(new T.HemisphereLight(0xfff8eb,0xabb5b2,1.82))
 const sun=new T.DirectionalLight(0xffedd2,1.58);sun.position.set(-12,35,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-31,right:31,top:28,bottom:-28,far:80});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=4;scene.add(sun)
 const textures=new Map(),loader=new T.TextureLoader()
 function tex(url){if(!textures.has(url)){
  const t=loader.load(url,()=>{if(isArtURL(url))el.dataset.loaded=String(1+Number(el.dataset.loaded||0));render()},undefined,()=>warn('Textura indisponível. Use a lista de peças.'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.set(url,t)
 }return textures.get(url)}
 const mats=new Map(),shapes=new Map()
 function material(color,url){const k=color+':'+url;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,map:url?tex(url):null,roughness:.88,side:T.DoubleSide,alphaTest:.35}));return mats.get(k)}
 function shape(type,...args){const key=type+args.join();if(!shapes.has(key))shapes.set(key,new T[type](...args));return shapes.get(key)}
 function mesh(parent,geometry,mat,y=0){const obj=new T.Mesh(geometry,mat);obj.position.y=y;obj.receiveShadow=true;obj.castShadow=true;parent.add(obj);return obj}
 // Tampo de feltro e frisos de latão, com ruído discreto gerado uma única vez.
 const felt=document.createElement('canvas');felt.width=felt.height=256;const ctx=felt.getContext('2d'),pixels=ctx.createImageData(256,256)
 for(let j=0;j<pixels.data.length;j+=4){const n=Math.random()*12;pixels.data.set([9+n,40+n,37+n,255],j)}ctx.putImageData(pixels,0,0)
 const fabric=new T.CanvasTexture(felt);fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(16,10);fabric.colorSpace=T.SRGBColorSpace
 for(const [w,h,y,color] of [[80,58,-.9,0x2b1b17],[74,52,-.57,0x937447],[73.7,51.7,-.51,0x201a13],[72,50,-.45,0xb49259],[71.8,49.8,-.4,null]]){
  const obj=mesh(scene,shape('BoxGeometry',w,.8,h),color?material(color):new T.MeshStandardMaterial({map:fabric}),y);obj.position.z=-3.6;obj.castShadow=false
 }
 const models={};const objloader=new OBJLoader()
 for(const tile of C.tiles){
  const url=artURL(tile.guid+'.webp');const mat=material(0xffffff,url)
  models[tile.model]??=objloader.loadAsync(artURL(tile.model))
  models[tile.model].then(model=>{
   const obj=model.clone();obj.traverse(m=>{if(m.isMesh){m.material=mat;m.receiveShadow=true;m.castShadow=true}})
   obj.rotation.y=tile.angle*Math.PI/180;obj.scale.set(1.15,1,1.15);obj.position.set(tile.x,.03,tile.z);terrain.add(obj);el.dataset.tiles=terrain.children.length;render()
  }).catch(()=>warn('Malha ausente · use a lista de locais'))
 }
 const halo=mesh(scene,shape('RingGeometry',1.14,1.28,48),new T.MeshBasicMaterial({color:0xffda87,side:T.DoubleSide}),.26);halo.rotation.x=-Math.PI/2;halo.visible=false;halo.castShadow=false
 const ring=halo.clone();scene.add(ring)
 function highlight(key){selected=key;const obj=pieces.children.find(o=>o.userData.key===key);halo.visible=!!obj;if(obj)halo.position.set(obj.position.x,.28,obj.position.z);render()}
 // Apenas as cartas públicas já autorizadas para o jogador chegam ao tampo.

 const moving=new Set(),animations=new Set(),up=new T.Vector3(0,1,0)
 let last=0,frame=0,previous,burst=0,places,tokens
 function tick(time){
  frame=0
  const dt=Math.min(.06,(time-last)/1000);last=time
  if(moving.size){
   const forward=controls.target.clone().sub(camera.position).setY(0).normalize()
   const right=forward.clone().cross(up)
   const delta=forward.multiplyScalar(Number(moving.has('w'))-Number(moving.has('s'))).addScaledVector(right,Number(moving.has('d'))-Number(moving.has('a'))).normalize()
   delta.multiplyScalar(camera.position.distanceTo(controls.target)*dt*.56)
   controls.target.add(delta);camera.position.add(delta);controls.update()
  }
  for(const item of animations){
   const t=T.MathUtils.clamp((time-item.start)/item.ms,0,1)
   item.run(t)
   if(t===1)animations.delete(item)
  }
  render()
  if(moving.size||animations.size)frame=requestAnimationFrame(tick)
 }
 function wake(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function pan(key,down){
  if(!key){moving.clear();return}
  if(down){preset='';moving.add(key);wake()}else moving.delete(key)
 }
 function animate(ms,run){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||settings.motion==='off')return run(1)
  animations.add({ms:ms/speed()*(minimal()?.52:1),run,start:performance.now()});wake()
 }
 const unstable=new T.Group();scene.add(unstable)
 const light=new T.MeshBasicMaterial({color:0xffcb70,transparent:true,opacity:.87,side:T.DoubleSide,depthWrite:false})
 for(const [a,b] of [[1.44,1.49],[1.58,1.61]]){
  const ring=new T.Mesh(shape('RingGeometry',a,b,64),light);ring.rotation.x=-Math.PI/2;unstable.add(ring)
 }
 for(let i=0;i<4;i++){
  const mark=new T.Mesh(shape('OctahedronGeometry',.14),light)
  mark.position.set(Math.sin(i*Math.PI/2)*1.61,0,Math.cos(i*Math.PI/2)*1.61);unstable.add(mark)
 }
 function pulse(spot,type){
  const color={Perdição:0xff5546,Pista:0x4effbd,Anomalia:0xc18aff,burst:0xffb058}[type]
  if(!color||!C.spots[spot])return
  const portal=type==='burst'||type==='Anomalia'
  const group=new T.Group(),[x,z]=C.spots[spot]
  group.position.set(x,.5,z);scene.add(group)
  const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  const border=new T.Mesh(shape('RingGeometry',.93,1,64),mat);border.rotation.x=-Math.PI/2;group.add(border)
  const sparks=Array.from({length:minimal()?3:portal?32:14},(_,i)=>{
   const spark=new T.Mesh(shape('OctahedronGeometry',.09),mat)
   group.add(spark);return spark
  })
  const radius=type==='burst'?6.2:portal?3.2:2.1
  animate(portal?1800:1100,t=>{
   const phase=1-(1-t)**3
   mat.opacity=Math.min(1,(1-t)*1.6)
   border.scale.setScalar(.5+radius*phase)
   group.rotation.y=t*(portal?4:1)
   sparks.forEach((o,j)=>{
    const a=j*2.4,r=(.25+phase*radius)*(.45+j%8/12)
    o.position.set(r*Math.sin(a),Math.sin(t*Math.PI)*(1+j%4*.5),r*Math.cos(a))
    o.scale.y=portal?3:1.8
   })
   if(t===1){scene.remove(group);mat.dispose()}
  })
 }
 function layOut(cards){
  spread.clear()
  let shop=0,archive=0
  for(const c of cards){
   const group=new T.Group()
   group.userData={key:c.id,fixed:true,name:c.deck==='arquivo'?'Arquivo #'+c.name:c.name}
   let w,h
   if(c.zone==='Cenário'){
    group.position.set(-18.45,.08,1.7);w=8.15;h=5.72
   }else if(c.zone==='Descarte'){
    group.position.set(21.5,.08,.15);w=2.61;h=4.1
   }else if(c.zone==='Vitrine'){
    group.position.set(-22.1+shop*1.82,.07+shop*.024,6.9);w=2.35;h=3.68;shop++
   }else{
    const future=c.name==='9'
    group.position.set(future?C.spots['O Futuro'][0]:15.2+(archive%3)*2.8,.08,future?C.spots['O Futuro'][1]:.15+Math.floor(archive/3)*4.5)
    w=2.61;h=4.1;archive++
   }
   spread.add(group)
   if(previous&&previous.get(c.id)!==c.side){
    const y=group.position.y
    animate(550,t=>{group.position.y=y+Math.sin(t*Math.PI)*1.5;group.rotation.z=Math.PI*(1-t)})
   }
   mesh(group,shape('BoxGeometry',w,.036,h),material(0x634a2c))
   const face=mesh(group,shape('PlaneGeometry',w,h),material(0x90754f),.021)
   face.rotation.x=-Math.PI/2
   loadCard(c).then(url=>{if(url&&group.parent){face.material=material(0xffffff,url);render()}})
  }
 }
 let routes=[],seat=0,game,showing=false
 const marks=new T.Group();scene.add(marks)
 const markerMaterials=[0x63edbc,0xffc057].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.9,side:T.DoubleSide}))
 function showMoves(active=true){
  showing=active;marks.clear()
  if(active)for(const {spot,cost} of routes){
   const [x,z]=C.spots[spot],disc=new T.Mesh(shape('RingGeometry',1.24,1.41,48),markerMaterials[+!!cost])
   disc.rotation.x=-Math.PI/2;disc.position.set(x,.37,z);marks.add(disc)
  }
  el.dataset.destinations=marks.children.length
  render()
 }
 function update(g,me=seat){
  for(const [j,p] of g.players.entries()){
   const before=lastStats.get(p.hero),m=playing.get(p.hero)
   if(before&&m&&!minimal()){
    const clip=p.stats.Atraso&&!before.delay?'delayed':!p.stats.Atraso&&before.delay?'idle':before.mind>p.stats.Sanidade?'insanity':g.roll?.i===j&&g.roll.sequence!==before.seq?'trigger':null
    if(clip)play(m,clip,clip==='idle')
   }
   lastStats.set(p.hero,{delay:p.stats.Atraso,mind:p.stats.Sanidade,seq:g.roll?.sequence})
  }
  if(settings.figures==='off')selector.hidden=true
  const changed=game?.revision!==g.revision
  seat=me;game={revision:g.revision,question:g.question,auto:g.auto}
  routes=g.question?.destinations?.map(spot=>({spot,cost:0}))||g.moves||[]
  if(changed||showing)showMoves(!!g.question?.destinations||!!drag?.obj.userData.hero)
  const entries=[...g.players.flatMap((p,i)=>p.defeated?[]:[{key:'p'+i,spot:g.astral?.i===i?g.astral.origin:p.spot,angle:p.angle,hero:p.hero,color:colors[i]}]),...g.table.filter(c=>c.spot).map(c=>({...c,key:c.id,color:c.exhausted?'#7c8485':c.engaged!=null?colors[c.engaged]:'#cc5344'})),...g.tokens.map(t=>({...t,key:t.id}))]
  const cards=g.table.filter(c=>c.owner==null&&['Cenário','Vitrine','Códice'].includes(c.zone))
  if(g.eventTop)cards.push(g.eventTop)
  const sig=JSON.stringify([entries,cards,g.burst]);if(sig===signature)return;signature=sig;pieces.clear();figureVersion++;delete el.dataset.model
  layOut(cards)
  const [x,z]=C.spots[g.unstable[0]]
  unstable.position.set(x,.33,z)
  if(previous&&g.burst&&g.burst.revision!==burst)pulse(g.burst.nb,'burst')
  burst=g.burst?.revision
  if(tokens)for(const old of tokens)if(old.type==='Perdição'&&!g.tokens.some(t=>t.id===old.id))pulse(old.spot,'Pista')
  tokens=g.tokens
  const groups=Map.groupBy(entries,x=>x.spot)
  for(const [spot,list] of groups)list.forEach((entry,j)=>{
   const [x,z]=C.spots[spot],n=list.length,angle=j*Math.PI*2/n,r=n<2?0:Math.min(1.95,.56+n*.16)
   const obj=new T.Group();obj.position.set(x+r*Math.cos(angle),.21,z+r*Math.sin(angle));obj.userData=entry;pieces.add(obj);obj.rotation.y=entry.angle*Math.PI/180
   if(entry.type){
    if(previous&&!previous.has(entry.id)){
     pulse(spot,entry.type)
     animate(680,t=>{obj.position.y=.21+3.2*(1-t)**2;obj.rotation.y=entry.angle*Math.PI/180+Math.PI*(1-t)})
    }
    const palette={Oculto:0x9e874d,Perdição:0x9a3542,Pista:0x59c99b,Anomalia:0x795195,Terror:0xa96135,Vermelho:0xd22a37,Azul:0x5386ca,Verde:0x56ad65,Branco:0xfdfbf1}
    mesh(obj,shape('CylinderGeometry',.61,.65,.18,32),material(palette[entry.type]),.11)
    if(C.icons[entry.type])mesh(obj,shape('CircleGeometry',.6,40),material(0xffffff,artURL(C.icons[entry.type])),.21).rotation.x=-Math.PI/2
   }else{
    const before=places?.get(entry.key)
    if(places&&!before){
     animate(520,t=>{obj.scale.setScalar(.15+.85*t);obj.position.y=.21+2*(1-t)**2})
    }else if(before&&before.spot!==spot){
     const start=new T.Vector3(C.spots[before.spot][0],.21,C.spots[before.spot][1]),end=obj.position.clone()
     obj.userData.destination=end
     animate(530,t=>{if(drag?.obj!==obj&&!obj.userData.picked){obj.position.lerpVectors(start,end,t*t*(3-2*t));obj.position.y+=Math.sin(t*Math.PI)*1.25}})
    }
    mesh(obj,shape('CylinderGeometry',.88,.96,.23,40),material(entry.color),.12)
    mesh(obj,shape('CylinderGeometry',.76,.8,.15,40),material(0x201f1b),.29)
    const hero=!!entry.hero,h=C.people[entry.hero]
    const useSheet=hero&&h.portrait===h.faces[0].image
    const stand=hero&&(useSheet?h.portrait:(h.expansion==='Mod'?h.identity:h.id)+'-stand.webp')
    const front=mesh(obj,shape('PlaneGeometry',hero?2.05:1.76,2.8),hero?material(0xffffff,artURL(stand)):material(0xb34131),1.65)
    if(useSheet){
     front.material.map.offset.x=.425
     front.material.map.repeat.x=.575
    }
    front.rotation.x=entry.exhausted?-Math.PI/2:-.42
    if(entry.exhausted)front.position.y=.42
    if(hero)placeFigure(obj,front,entry.hero).then(idle)
    if(!hero)loadCard(entry).then(url=>{if(url&&obj.parent){front.material=material(0xffffff,url);render()}})
   }
  })
  places=new Map(entries.map(e=>[e.key,e]))
  previous=new Map([...g.tokens,...cards].map(x=>[x.id,x.side]))
  el.dataset.standees=entries.filter(x=>!x.type).length;highlight(selected)
 }
 // Uma única ficha por identidade na mesa. O mesmo grafo e esqueleto
 // são religados à base quando a distribuição das peças muda.
 const available=loadData('figures').catch(()=>[])
 const figures=new Map(),glb=new GLTFLoader(),playing=new Map(),lastStats=new Map()
 const selector=document.createElement('select')
 selector.setAttribute('aria-label','Animação da miniatura');selector.id='motionClip';selector.hidden=true
 root.querySelector('.camera').append(selector)
 let inspected
 const clipNames={idle:'Repouso',trigger:'Ativação',delayed:'Atraso',insanity:'Insanidade',death:'Derrota',Respiracao_local:'Respiração local'}
 function play(m,name,repeat=false){
  const clip=m.animations.find(c=>c.name===name)
  if(!clip)return
  m.mixer.stopAllAction()
  const action=m.mixer.clipAction(clip).reset()
  if(!repeat){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true}
  action.play();m.mixer.update(0)
  m.time=performance.now();m.single=!repeat;m.action=action
  el.dataset.clip=name;el.dataset.clipTime='0'
  if(inspected===m)selector.value=name
  idle()
 }
 selector.onchange=()=>{if(inspected)play(inspected,selector.value,['idle','Respiracao_local'].includes(selector.value))}
 function model(id){
  if(!figures.has(id))figures.set(id,available.then(ids=>ids.includes(id+'-anim')?glb.loadAsync(artURL(id+'-anim.glb')).catch(()=>glb.loadAsync(artURL(id+'.glb'))):glb.loadAsync(artURL(id+'.glb'))).then(({scene:figure,animations})=>{
   figure.updateMatrixWorld(true)
   const bounds=new T.Box3().setFromObject(figure,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   if(!size.y||!Number.isFinite(size.y))throw Error('escala')
   const scale=3.05/size.y
   figure.scale.multiplyScalar(scale)
   figure.position.set(-center.x*scale,.35-bounds.min.y*scale,-center.z*scale)
   figure.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false}})
   const mixer=new T.AnimationMixer(figure)
   const base=animations.find(a=>a.name==='idle')||animations.find(a=>/respira/i.test(a.name))
   return {figure,mixer,base,animations}
  }).catch(()=>{warn('Miniatura indisponível. Mantendo a peça de papel.');return null}))
  return figures.get(id)
 }
 let idleTimer,figureVersion=0
 async function placeFigure(obj,stand,id){
  const version=figureVersion
  if(settings.figures==='off'||!(await available).includes(id))return
  const m=await model(id)
  if(!m||version!==figureVersion||obj.parent!==pieces)return
  obj.remove(stand);obj.add(m.figure);el.dataset.model=id
  playing.set(id,m)
  if(!m.action&&m.base)play(m,m.base.name,true)
  if(!m.base)el.dataset.clip='static'
  render()
 }
 function inspect(key){
  const obj=pieces.children.find(p=>p.userData.key===key)
  if(!obj)return
  inspected=playing.get(obj.userData.hero)
  selector.hidden=!inspected||!el.dataset.model||minimal()
  if(!selector.hidden){
   selector.replaceChildren(...inspected.animations.map(c=>new Option(clipNames[c.name]||c.name,c.name)))
   selector.value=el.dataset.clip
  }
  preset=''
  controls.target.copy(obj.position).y+=1.8
  camera.position.copy(controls.target).add(new T.Vector3(1.6,1.35,5.7).applyAxisAngle(new T.Vector3(0,1,0),obj.rotation.y))
  controls.update();render()
 }
 function idle(){
  clearTimeout(idleTimer)
  if(!el.isConnected||minimal()||document.hidden||camera.position.distanceTo(controls.target)>20||!el.dataset.model)return
  const now=performance.now()
  for(const m of playing.values()){
   if(m.figure.parent?.parent!==pieces||!m.action)continue
   m.mixer.update(Math.min(.1,(now-m.time)/1000)*speed())
   m.time=now
   el.dataset.clipTime=m.action.time.toFixed(3)
   if(m.single&&!m.action.isRunning()&&m.action.getClip().name!=='delayed'&&m.action.getClip().name!=='death')return play(m,m.base.name,true)
  }
  render()
  idleTimer=setTimeout(idle,34)
 }
 controls.addEventListener('change',idle)
 document.addEventListener('visibilitychange',idle)
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.22),cursor=new T.Vector3()
 function hit(event){
  const b=el.getBoundingClientRect();ray.setFromCamera(new T.Vector2((event.clientX-b.left)/b.width*2-1,1-(event.clientY-b.top)/b.height*2),camera);ray.ray.intersectPlane(plane,cursor)
  // Em vista superior, a parte alta de uma carta em pé pode encobrir a base
  // vizinha. Reservar o centro de cada base para selecionar sua própria peça.
  if(!drag&&ray.ray.direction.y<-.88){
   let nearestBase=null,best=Infinity
   for(const piece of pieces.children){
    const distance=Math.hypot(cursor.x-piece.position.x,cursor.z-piece.position.z)
    if(distance<best&&distance<(piece.userData.type ? .42 : .60)*piece.scale.x){
     best=distance;nearestBase=piece
    }
   }
   if(nearestBase)return nearestBase
  }
  let node=ray.intersectObjects([pieces,spread],true)[0]?.object
  while(node&&node.parent!==pieces&&node.parent!==spread)node=node.parent
  return node
 }
 function nearest(){let best=null,dist=5.8;for(const [name,[x,z]] of Object.entries(C.spots)){if(C.tiles.slice(5).some(t=>t.tag===name))continue;if(drag?.obj.userData.hero&&C.locs[name])continue;const d=Math.hypot(x-cursor.x,z-cursor.z);if(d<dist){best=name;dist=d}}return best}
 el.addEventListener('pointerdown',e=>{
  const obj=hit(e);if(e.button!==0||!obj)return
  if(obj.userData.fixed){
   controls.enabled=false;el.setPointerCapture(e.pointerId)
   drag={obj,x:e.clientX,y:e.clientY};return
  }
  if(obj.userData.key==='p'+seat&&game.auto)showMoves()
  obj.userData.picked=true
  controls.enabled=false;el.setPointerCapture(e.pointerId);drag={obj,origin:(obj.userData.destination||obj.position).clone(),x:e.clientX,y:e.clientY};highlight(obj.userData.key)
 },true)
 el.addEventListener('pointermove',e=>{
  const obj=hit(e);el.style.cursor=drag?'grabbing':obj?'grab':'default';root.querySelector('.hint').textContent=obj?.userData.name||obj?.userData.type||C.people[obj?.userData.hero]?.name||C.labels[nearest()]||nearest()||''
  if(!drag||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  if(drag.obj.userData.fixed)return
  drag.moved=true;drag.obj.position.set(cursor.x,.7,cursor.z);const key=nearest(),pt=C.spots[key];const dest=routes.find(m=>m.spot===key),mine=drag.obj.userData.key==='p'+seat&&game.auto
  const status=mine&&pt?(dest?(dest.cost?' · $'+dest.cost:' · grátis'):key===drag.obj.userData.spot?'':' · revisar'):''
  root.querySelector('.hint').textContent=(C.labels[key]||key||'Solte para cancelar')+status
  ring.visible=!!pt;if(pt)ring.position.set(pt[0],.29,pt[1]);render()
 })
 function release(e){if(!drag)return;const {obj,moved,origin}=drag;controls.enabled=true
  if(obj.userData.fixed){
   drag=null
   if(e.type==='pointerup'&&hit(e)===obj)select(obj.userData.key)
   return
  }
  obj.position.copy(origin);ring.visible=false;hit(e);const dest=nearest();drag=null;showMoves(!!game.question?.destinations);if(e.type==='pointercancel')return
  if(moved){if(dest)move(obj.userData.key,dest,e.altKey)}else select(obj.userData.key)
 }
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release)
 el.addEventListener('contextmenu',e=>{e.preventDefault();const obj=hit(e);if(obj)select(obj.userData.key);else if(nearest())select('',nearest())})
 return {showMoves,settled:()=>!animations.size&&!moving.size,inspect,idle,rebuild:g=>{signature='';update(g)},view,center,pan,preview,projectSpot,projectPiece,update,highlight,quality}
}
