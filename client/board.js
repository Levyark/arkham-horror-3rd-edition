import {settings,artURL,isArtURL,loadData,insist,loadImage} from './platform.js'
import {minimal,speed} from './presentation.js'
import * as T from 'three'
import {GLTFLoader} from '/GLTFLoader.js'
import {OrbitControls} from '/OrbitControls.js'
import {OBJLoader} from '/OBJLoader.js'
import {mapLabels} from './map-choice.js'

export const colors=['#efbd60','#60d8cc','#ec8397','#9bb5fe','#bd91eb','#a4cc68']
// Um pouco mais de detalhe nas imagens vistas de longe: sem isso, a redução troca as letras por um borrão.
if(!T.ShaderChunk.map_fragment.includes('SHARP_MAP'))T.ShaderChunk.map_fragment=T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv );',`
#ifdef SHARP_MAP
 texture2D( map, vMapUv, -.65 );
#else
 texture2D( map, vMapUv );
#endif`)
// Pontos desenhados por pixel da tela. O celular tem telas muito densas: com 1,25 o mapa era ampliado mais de duas vezes.
const DENSITY=[2,1.6,1.25]
export function board(root,C,select,move,loadCard,warn,{shadowOverride,map}={}){
 const M=map||{tiles:C.tiles,spots:C.spots,locs:C.locs,adjacent:C.adjacent}
 const roadTags=new Set(M.tiles.filter(t=>t.model==='road.obj').map(t=>t.tag))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,180)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
 const el=renderer.domElement;el.setAttribute('aria-label','Mesa tridimensional');root.prepend(el)
 const namesLayer=mapLabels(root,M,projectSpot,pieceBoxes)
 let choice=null,labelsDirty=true,density=0
 const coarse=()=>matchMedia('(pointer: coarse)').matches
 renderer.shadowMap.type=T.PCFShadowMap
 const distTilesInit=M.tiles.filter(t=>t.model==='district.obj')
 const minInitX=Math.min(...distTilesInit.map(t=>t.x)),maxInitX=Math.max(...distTilesInit.map(t=>t.x))
 const minInitZ=Math.min(...distTilesInit.map(t=>t.z)),maxInitZ=Math.max(...distTilesInit.map(t=>t.z))
 const mapCenterX=(minInitX+maxInitX)/2
 const mapCenterZ=M.spots['O Futuro']?-3.6:(minInitZ+maxInitZ)/2
 const mapSpanX=maxInitX-minInitX+26
 const mapSpanZ=maxInitZ-minInitZ+22
 const controls=new OrbitControls(camera,el),target=new T.Vector3(mapCenterX,0,mapCenterZ)
 controls.maxPolarAngle=1.22;controls.minDistance=5;controls.maxDistance=110;controls.screenSpacePanning=false
 controls.touches={ONE:null,TWO:null} // o toque é de touch.js
 controls.panSpeed=1.15;controls.zoomSpeed=1.1;controls.rotateSpeed=0.75
 const clampMinX=minInitX-24,clampMaxX=maxInitX+24,clampMinZ=minInitZ-20,clampMaxZ=maxInitZ+20
 const terrain=new T.Group(),pieces=new T.Group(),spread=new T.Group(),departures=new T.Group()
 scene.add(terrain,pieces,spread,departures)
 let queued=false,drag,selected='',signature='',preset='iso',renderProbe
 let measureAnimation=false,animationSample=null
 controls.addEventListener('start',()=>preset='')
 let previewTarget
 function render(){
  if(queued)return
  queued=true
  const requestedAt=measureAnimation?performance.now():null
  requestAnimationFrame(()=>{
   queued=false
   draw(requestedAt)
  })
 }
 function draw(requestedAt){
  if(renderProbe){
   const timing=measureAnimation?{frameStartedAt:performance.now(),requestedAt,animation:animationSample}:null
   animationSample=null
   renderProbe(renderer,scene,camera,timing)
  }else renderer.render(scene,camera)
  if(labelsDirty){
   namesLayer.layout(controls.getDistance())
   labelsDirty=false
  }
  if(!previewTarget)return
  const {canvas,spot,until}=previewTarget
  if(!canvas.isConnected||performance.now()>until){previewTarget=null;return}
  if(el.width<2||el.height<2||renderer.getContext().isContextLost())return
  // Mostre o trecho da mesa no próprio painel de Mito, sem mover a câmera.
  const point=projectSpot(spot),box=el.getBoundingClientRect(),w=canvas.width,h=canvas.height
  if(!point||!box.width)return
  const ratio=el.width/box.width
  const zoom=Math.min(el.width,el.height*w/h,box.height*ratio*38/controls.getDistance())
  const sx=T.MathUtils.clamp((point.x-box.left)*ratio-zoom/2,0,el.width-zoom)
  const sy=T.MathUtils.clamp((point.y-box.top)*ratio-zoom*h/w/2,0,el.height-zoom*h/w)
  try{
   canvas.getContext('2d').drawImage(el,sx,sy,zoom,zoom*h/w,0,0,w,h)
   canvas.dataset.spot=spot
  }catch{}
 }
 function preview(canvas,spot){previewTarget={canvas,spot,until:performance.now()+2300};render()}
 controls.addEventListener('change',()=>{
  labelsDirty=true
  const ox=controls.target.x,oz=controls.target.z
  const nx=T.MathUtils.clamp(ox,clampMinX,clampMaxX),nz=T.MathUtils.clamp(oz,clampMinZ,clampMaxZ)
  if(nx!==ox||nz!==oz){controls.target.x=nx;controls.target.z=nz;camera.position.x+=nx-ox;camera.position.z+=nz-oz}
  render()
 })
 function quality(){const low=settings.quality==='low';renderer.shadowMap.enabled=shadowOverride??!low;renderer.setPixelRatio(low?1:Math.min(coarse()?DENSITY[density]:1.65,devicePixelRatio));resize()}
 // Se o aparelho não acompanha, desenha menos pontos até o fim da partida.
 function lighten(){if(settings.quality==='low'||!coarse()||density===DENSITY.length-1||devicePixelRatio<=1.25)return false;density++;quality();return true}
 function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;labelsDirty=true;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render()}
 function view(mode){
  root.dataset.view=mode
  const clip=root.querySelector("#motionClip");if(clip)clip.hidden=true
  preset=mode;resize();const iso=mode==='iso',distance=Math.max(39,mapSpanZ*1.29,mapSpanX*1.36/camera.aspect)*(iso?1.07:1)
  controls.target.copy(target);camera.position.copy(target).add(new T.Vector3(iso?.105:0,iso?.86:1,iso?.52:.001).normalize().multiplyScalar(distance));controls.update();render()
  if(choice)namesLayer.layout(controls.getDistance())
 }
 function center(spot){if(!M.spots[spot])return;preset='';const [x,z]=M.spots[spot];controls.target.set(x,0,z);camera.position.set(x,14,z+7);controls.update();render()}
 // No celular, ir até o investigador mantém o giro e a inclinação escolhidos.
 function focus(spot,key){
  if(!M.spots[spot])return
  preset='';const piece=pieces.children.find(o=>o.userData.key===key),[x,z]=piece?[piece.position.x,piece.position.z]:M.spots[spot],away=camera.position.clone().sub(controls.target)
  away.setLength(T.MathUtils.clamp(away.length(),12,24))
  controls.target.set(x,0,z);camera.position.copy(controls.target).add(away);controls.update();render()
 }
 function projectSpot(spot,y=.22,pt=M.spots[spot]){if(!pt)return null;camera.updateMatrixWorld();const v=new T.Vector3(pt[0],y,pt[1]).project(camera),r=el.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}
 // Retângulos de tela das peças e fichas, para os nomes não passarem por cima.
 function pieceBoxes(){
  return pieces.children.map(o=>{
   const token=!!o.userData.type,p=o.userData.destination||o.position,at=[p.x,p.z]
   const low=projectSpot(null,.2,at),top=projectSpot(null,token?.4:3,at),side=projectSpot(null,.2,[p.x+(token?.65:.95),p.z])
   const r=Math.hypot(side.x-low.x,side.y-low.y),y0=Math.min(top.y,low.y)-r*.5,y1=low.y+r*.7
   return {x:(low.x+top.x)/2,y:(y0+y1)/2,width:2*r,height:y1-y0}
  })
 }
 function names(){namesLayer.setEnabled(settings['map-names']!=='no');labelsDirty=true;render()}
 function projectPiece(key){
  const obj=[...pieces.children,...spread.children].find(o=>o.userData.key===key)
  return obj?projectSpot(null,obj.position.y+.18,[obj.position.x,obj.position.z]):null
 }
 quality();const ro=new ResizeObserver(()=>preset?view(preset):resize());ro.observe(root);view('iso')
 scene.background=new T.Color(0x091918);scene.add(new T.HemisphereLight(0xfff8eb,0xabb5b2,1.82))
 const sun=new T.DirectionalLight(0xffedd2,1.58);sun.position.set(-12,35,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-31,right:31,top:28,bottom:-28,far:80});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=4;scene.add(sun)
 const textures=new Map()
 function dataToBlobURL(url){
  const comma=url.indexOf(',')
  const mime=url.slice(5,url.indexOf(';'))||'image/webp'
  const bin=atob(url.slice(comma+1))
  const bytes=new Uint8Array(bin.length)
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes],{type:mime}))
 }
 // Enquanto a arte não chega, a peça mostra o nome da carta.
 function nameCard(name){
  const c=document.createElement('canvas'),q=c.getContext('2d');c.width=160;c.height=254
  q.fillStyle='#16262a';q.fillRect(0,0,160,254);q.strokeStyle='#b99a5b';q.lineWidth=5;q.strokeRect(7,7,146,240)
  q.fillStyle='#f0dcae';q.textAlign='center'
  const lines=[]
  let size=30
  for(;size>12;size-=2){
   q.font='600 '+size+'px Georgia,serif';lines.length=0
   for(const word of name.split(' ')){
    const last=lines.at(-1)
    if(last&&q.measureText(last+' '+word).width<=132)lines[lines.length-1]=last+' '+word
    else lines.push(word)
   }
   if(lines.length*size*1.15<=220&&lines.every(l=>q.measureText(l).width<=132))break
  }
  lines.forEach((l,j)=>q.fillText(l,80,127+size*.35+(j-(lines.length-1)/2)*size*1.15))
  return c
 }
 function put(t,image){if(t.image)t.dispose();t.image=image;t.needsUpdate=true;render()}
 // `url` pode ser uma função que busca o endereço. Uma falha nunca fica guardada: a mesma textura tenta de novo.
 function tex(url,key=url,name=''){if(!textures.has(key)){
  const t=new T.Texture();t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.set(key,t)
  if(name)put(t,nameCard(name))
  const wanted=()=>textures.get(key)===t
  let arrived=false,told=false
  const accept=image=>{
   if(arrived||!wanted())return
   arrived=true;put(t,image)
   if(typeof url==='string'&&isArtURL(url))el.dataset.loaded=String(1+Number(el.dataset.loaded||0))
  }
  insist(async()=>{
   if(arrived)return true
   const from=typeof url==='function'?await url():url
   if(!from)return false
   const isData=from.startsWith('data:'),src=isData?dataToBlobURL(from):from
   const image=await loadImage(src,accept)
   if(isData)requestAnimationFrame(()=>URL.revokeObjectURL(src))
   if(image)accept(image)
   else if(!told&&wanted()){told=true;warn('Uma imagem não carregou. Tentando de novo.')}
   return arrived
  },wanted)
 }return textures.get(key)}
 const mats=new Map(),shapes=new Map()
 function material(color,url,key=url,name=''){const k=color+':'+(key??'');if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,map:url?tex(url,key,name):null,roughness:.88,side:T.DoubleSide,alphaTest:.35}));if(url)mats.get(k).defines.SHARP_MAP='';return mats.get(k)}
 // O nome só aparece na frente. O verso não conta o que a carta esconde.
 const cardFace=c=>material(0xffffff,()=>loadCard(c),'card:'+c.id+':'+(c.side||'front'),(c.side||'front')==='front'&&c.name||'Arkham Horror')
 function pruneCards(activeKeys){
  for(const [k,mat] of mats){
   const sep=k.indexOf(':')
   const key=k.slice(sep+1)
   if(key.startsWith('card:')&&!activeKeys.has(key)){mat.dispose();mats.delete(k)}
  }
  for(const [key,t] of textures){
   if(key.startsWith('card:')&&!activeKeys.has(key)){t.dispose();textures.delete(key)}
  }
 }
 function shape(type,...args){const key=type+args.join();if(!shapes.has(key))shapes.set(key,new T[type](...args));return shapes.get(key)}
 function mesh(parent,geometry,mat,y=0){const obj=new T.Mesh(geometry,mat);obj.position.y=y;obj.receiveShadow=true;obj.castShadow=true;parent.add(obj);return obj}
 // Tampo de feltro e frisos de latão, com ruído discreto gerado uma única vez.
 const felt=document.createElement('canvas');felt.width=felt.height=256;const ctx=felt.getContext('2d'),pixels=ctx.createImageData(256,256)
 for(let j=0;j<pixels.data.length;j+=4){const n=Math.random()*12;pixels.data.set([9+n,40+n,37+n,255],j)}ctx.putImageData(pixels,0,0)
 const fabric=new T.CanvasTexture(felt);fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(16,10);fabric.colorSpace=T.SRGBColorSpace
 const feltMat=new T.MeshStandardMaterial({map:fabric})
 for(const [w,h,y,color] of [[Math.max(80,mapSpanX+34),Math.max(58,mapSpanZ+28),-.9,0x2b1b17],[Math.max(74,mapSpanX+28),Math.max(52,mapSpanZ+22),-.57,0x937447],[Math.max(73.7,mapSpanX+27.7),Math.max(51.7,mapSpanZ+21.7),-.51,0x201a13],[Math.max(72,mapSpanX+26),Math.max(50,mapSpanZ+20),-.45,0xb49259],[Math.max(71.8,mapSpanX+25.8),Math.max(49.8,mapSpanZ+19.8),-.4,null]]){
  const obj=mesh(scene,shape('BoxGeometry',w,.8,h),color?material(color):feltMat,y);obj.position.set(mapCenterX,y,mapCenterZ);obj.castShadow=false
 }
 const models={},tileObjs=new Map(),tileDefByTag=new Map(M.tiles.map(t=>[t.tag,t]));const objloader=new OBJLoader()
 let loadedTiles=0,removedTags=new Set(),underworldAdded=false,rlyehBranch=null
 const isTileVisible=tile=>{
  if(removedTags.has(tile.tag))return false
  if(!tile.optional)return true
  if(tile.rlyehGroup){
   const city=rlyehBranch===117||rlyehBranch===119?'innsmouth':rlyehBranch===118||rlyehBranch===120?'kingsport':null
   return tile.rlyehGroup===city||tile.rlyehGroup===String(rlyehBranch)
  }
  return underworldAdded
 }
 function proceduralTileCanvas(tile){
  const c=document.createElement('canvas'),q=c.getContext('2d')
  const isRoad=tile.model==='road.obj'
  c.width=512;c.height=512
  q.fillStyle=isRoad?'#262925':'#112426';q.fillRect(0,0,512,512)
  q.strokeStyle=isRoad?'#9f8457':'#d4b273';q.lineWidth=14;q.strokeRect(18,18,476,476)
  q.fillStyle='#f4e4bf';q.textAlign='center';q.textBaseline='middle'
  const words=String(tile.label||tile.tag||'').split(/\s+/)
  const lines=[]
  let cur=''
  for(const w of words){
   const next=cur?cur+' '+w:w
   if(next.length>15&&cur){lines.push(cur);cur=w}else cur=next
  }
  if(cur)lines.push(cur)
  q.font='bold '+(isRoad?38:44)+'px Georgia,serif'
  lines.forEach((l,i)=>q.fillText(l,256,256+(i-(lines.length-1)/2)*52))
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return tex
 }
 function buildFallbackTile(tile){
  const isRoad=tile.model==='road.obj'
  const g=isRoad?shape('BoxGeometry',2.7,.14,3.7):shape('CylinderGeometry',5.05,5.15,.16,6)
  const mat=new T.MeshStandardMaterial({map:proceduralTileCanvas(tile),roughness:.9})
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true;m.castShadow=true
  return m
 }
 for(const tile of M.tiles){
  const url=artURL(tile.guid+'.webp');const mat=material(0xffffff,url,url,tile.label||tile.tag)
  mat.map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy())
  if(tile.model==='token'){
   const group=new T.Group()
   const plane=new T.Mesh(shape('PlaneGeometry',tile.w||5,tile.h||5),mat)
   plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;plane.castShadow=false
   group.add(plane)
   group.position.set(tile.x,.06,tile.z);group.rotation.y=tile.angle*Math.PI/180
   group.visible=isTileVisible(tile)
   terrain.add(group);tileObjs.set(tile.tag,group);loadedTiles++;el.dataset.tiles=terrain.children.filter(c=>c.visible).length;render()
   continue
  }
  models[tile.model]??=objloader.loadAsync(artURL(tile.model)).catch(()=>null)
  models[tile.model].then(model=>{
   if(disposed)return
   const obj=model?model.clone():buildFallbackTile(tile)
   if(model)obj.traverse(m=>{if(m.isMesh){m.material=mat;m.receiveShadow=true;m.castShadow=true}})
   obj.rotation.y=tile.angle*Math.PI/180;obj.scale.set(model?1.15:1,1,model?1.15:1);obj.position.set(tile.x,.03,tile.z);obj.visible=isTileVisible(tile);terrain.add(obj);tileObjs.set(tile.tag,obj);el.dataset.tiles=terrain.children.filter(c=>c.visible).length;render()
   if(++loadedTiles>=M.tiles.length)for(const k of Object.keys(models))delete models[k]
  }).catch(()=>{if(disposed)return;const obj=buildFallbackTile(tile);obj.rotation.y=tile.angle*Math.PI/180;obj.position.set(tile.x,.03,tile.z);obj.visible=isTileVisible(tile);terrain.add(obj);tileObjs.set(tile.tag,obj);loadedTiles++;render()})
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
  const color={Perdição:0xff5546,Pista:0x4effbd,Anomalia:0xc18aff,Terror:0xd98245,burst:0xffb058}[type]
  if(!color||!M.spots[spot])return
  const portal=type==='burst'||type==='Anomalia'
  const group=new T.Group(),[x,z]=M.spots[spot]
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
  const visTiles=M.tiles.filter(t=>isTileVisible(t)&&['district.obj','token'].includes(t.model))
  const refTiles=visTiles.length?visTiles:M.tiles.filter(t=>t.model==='district.obj')
  const minX=Math.min(...refTiles.map(t=>t.x)),maxX=Math.max(...refTiles.map(t=>t.x))
  const defaultAzathoth=M.spots['O Futuro']
  const leftEdge=defaultAzathoth?-18.45:Math.min(-18.45,minX-12.5)
  const shopStart=defaultAzathoth?-22.1:leftEdge-4.2
  const rightEdge=defaultAzathoth?15.2:Math.max(15.2,maxX+9.5)
  const spreadZ=defaultAzathoth?0:mapCenterZ+1.2
  let shop=0,archive=0
  for(const c of cards){
   const group=new T.Group()
   group.userData={key:c.id,fixed:true,name:c.deck==='arquivo'?'Arquivo #'+c.name:c.name}
   let w,h
   if(c.zone==='Cenário'){
    group.position.set(leftEdge,.08,defaultAzathoth?1.7:spreadZ-2.0);w=8.15;h=5.72
   }else if(c.zone==='Descarte'){
    group.position.set(rightEdge+6.3,.08,defaultAzathoth?.15:spreadZ-1.8);w=2.61;h=4.1
   }else if(c.zone==='Vitrine'){
    group.position.set(shopStart+shop*1.82,.07+shop*.024,defaultAzathoth?6.9:spreadZ+3.6);w=2.35;h=3.68;shop++
   }else{
    const future=c.name==='9'&&M.spots['O Futuro']
    group.position.set(future?M.spots['O Futuro'][0]:rightEdge+(archive%3)*2.8,.08,future?M.spots['O Futuro'][1]:(defaultAzathoth?.15:spreadZ-1.8)+Math.floor(archive/3)*4.5)
    w=2.61;h=4.1;archive++
   }
   spread.add(group)
   if(previous&&previous.get(c.id)!==c.side){
    const y=group.position.y
    animate(550,t=>{group.position.y=y+Math.sin(t*Math.PI)*1.5;group.rotation.z=Math.PI*(1-t)})
   }
   mesh(group,shape('BoxGeometry',w,.036,h),material(0x634a2c))
   mesh(group,shape('PlaneGeometry',w,h),cardFace(c),.021).rotation.x=-Math.PI/2
  }
 }
 let routes=[],seat=0,game,showing=false
 const marks=new T.Group();scene.add(marks)
 const markerMaterials=[0x63edbc,0xffc057].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.9,side:T.DoubleSide}))
 function showMoves(active=true){
  if(choice)active=true
  showing=active;marks.clear()
  // O seletor de efeitos já desenha seu próprio círculo na camada clicável.
  if(choice){el.dataset.destinations=routes.length;render();return}
  if(active)for(const {spot,cost} of routes){
   if(!M.spots[spot])continue
   const [x,z]=M.spots[spot],disc=new T.Mesh(shape('RingGeometry',1.24,1.41,48),markerMaterials[+!!cost])
   disc.rotation.x=-Math.PI/2;disc.position.set(x,.37,z);marks.add(disc)
  }
  el.dataset.destinations=marks.children.length
  render()
 }
 function setChoice(next){
  choice=next
  namesLayer.setChoice(next);labelsDirty=true
  routes=choice?choice.spots.map(spot=>({spot,cost:0})):game?.routes||[]
  if(choice){
   const rect=root.getBoundingClientRect()
   if(choice.spots.some(s=>{
    const pt=projectSpot(s)
    return pt&&(pt.x<rect.left+15||pt.x>rect.right-15||pt.y<rect.top+15||pt.y>rect.bottom-53)
   }))view('top')
  }
  showMoves(!!choice||!!game?.question?.destinations)
 }
 function update(g,me=seat){
  updateFigureEvents(g)
  removedTags=new Set(g.scenarioState?.removedTiles||[])
  underworldAdded=!!g.scenarioState?.underworldAdded
  const branchChanged=rlyehBranch!==(g.scenarioState?.rlyehBranch||null)
  rlyehBranch=g.scenarioState?.rlyehBranch||null
  for(const [tag,obj] of tileObjs)obj.visible=isTileVisible(tileDefByTag.get(tag))
  if(branchChanged){
   const vis=M.tiles.filter(t=>isTileVisible(t))
   if(vis.length){
    const minX=Math.min(...vis.map(t=>t.x)),maxX=Math.max(...vis.map(t=>t.x))
    const minZ=Math.min(...vis.map(t=>t.z)),maxZ=Math.max(...vis.map(t=>t.z))
    target.set((minX+maxX)/2,0,(minZ+maxZ)/2)
   }
  }
  const hpc=g.scenarioState?.hiddenPathCoords
  if(hpc&&tileObjs.has('hidden_path')){
   const hpObj=tileObjs.get('hidden_path')
   M.spots['Caminho Oculto']=M.spots.hidden_path=[hpc.x,hpc.z,'umbrais']
   hpObj.position.set(hpc.x,.06,hpc.z)
   hpObj.rotation.y=hpc.angle*Math.PI/180
  }
  if(tileObjs.size)el.dataset.tiles=terrain.children.filter(c=>c.visible).length
  if(settings.figures==='off'||!g.players.some(p=>!p.defeated&&playing.get(p.hero)===inspected)){
   inspected=null;selector.hidden=true
  }
  const changed=game?.revision!==g.revision
  seat=me;game={revision:g.revision,question:g.question,auto:g.auto,routes:g.question?.destinations?.map(spot=>({spot,cost:0}))||g.moves||[]}
  namesLayer.setPlaces(g.mapSpaces||Object.keys(M.adjacent));labelsDirty=true
  if(!choice)routes=game.routes
  if(changed||showing)showMoves(!!g.question?.destinations||!!drag?.obj.userData.hero)
  const entries=[...g.players.flatMap((p,i)=>p.defeated?[]:[{key:'p'+i,spot:g.astral?.i===i?g.astral.origin:p.spot,angle:p.angle,hero:p.hero,color:colors[i]}]),...g.table.filter(c=>c.spot).map(c=>({...c,key:c.id,color:c.exhausted?'#7c8485':c.engaged!=null?colors[c.engaged]:'#cc5344'})),...g.tokens.map(t=>({...t,key:t.id}))]
  const cards=g.table.filter(c=>c.owner==null&&['Cenário','Vitrine','Códice'].includes(c.zone))
  if(g.eventTop)cards.push(g.eventTop)
  const sig=JSON.stringify([entries,cards,g.burst,hpc])
  if(sig===signature){idle();return}
  pieceBoxes.version=(pieceBoxes.version||0)+1
  signature=sig;pieces.clear();figureVersion++;delete el.dataset.model
  layOut(cards)
  const [x,z]=M.spots[g.unstable[0]]
  unstable.position.set(x,.33,z)
  if(previous&&g.burst&&g.burst.revision!==burst)pulse(g.burst.nb,'burst')
  burst=g.burst?.revision
  if(tokens)for(const old of tokens)if(old.type==='Perdição'&&!g.tokens.some(t=>t.id===old.id))pulse(old.spot,'Pista')
  tokens=g.tokens
  const groups=Map.groupBy(entries,x=>x.spot)
  for(const [spot,list] of groups)list.forEach((entry,j)=>{
   const [x,z]=M.spots[spot],n=list.length,angle=j*Math.PI*2/n
   const crowded=list.filter(piece=>piece.hero).length>=4
   const r=n<2?0:crowded?Math.min(2.45,.66+n*.24):Math.min(1.95,.56+n*.16)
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
     const start=new T.Vector3(M.spots[before.spot][0],.21,M.spots[before.spot][1]),end=obj.position.clone()
     obj.userData.destination=end
     animate(530,t=>{if(drag?.obj!==obj&&!obj.userData.picked){obj.position.lerpVectors(start,end,t*t*(3-2*t));obj.position.y+=Math.sin(t*Math.PI)*1.25}})
    }
    mesh(obj,shape('CylinderGeometry',.88,.96,.23,40),material(entry.color),.12)
    mesh(obj,shape('CylinderGeometry',.76,.8,.15,40),material(0x201f1b),.29)
    const hero=!!entry.hero,h=C.people[entry.hero]
    const useSheet=hero&&h.portrait===h.faces[0].image
    const stand=hero&&(useSheet?h.portrait:(h.expansion==='Mod'?h.identity:h.id)+'-stand.webp')
    const front=mesh(obj,shape('PlaneGeometry',hero?2.05:1.76,2.8),hero?material(0xffffff,artURL(stand)):cardFace(entry),1.65)
    if(useSheet){
     front.material.map.offset.x=.425
     front.material.map.repeat.x=.575
    }
    front.rotation.x=entry.exhausted?-Math.PI/2:-.42
    if(entry.exhausted)front.position.y=.42
    if(hero)placeFigure(obj,front,entry.hero).then(idle)
   }
  })
  const activeCardKeys=new Set([
   ...cards.map(c=>'card:'+c.id+':'+(c.side||'front')),
   ...entries.filter(e=>!e.hero&&!e.type).map(e=>'card:'+e.id+':'+(e.side||'front')),
  ])
  pruneCards(activeCardKeys)
  activeHeroes=new Set([...g.players.filter(p=>!p.defeated).map(p=>p.hero),...departing.keys()])
  pruneFigures(activeHeroes,settings.figures||'on')
  places=new Map(entries.map(e=>[e.key,e]))
  previous=new Map([...g.tokens,...cards].map(x=>[x.id,x.side]))
  el.dataset.standees=entries.filter(x=>!x.type).length;highlight(selected);idle()
 }
 // Uma única ficha por identidade na mesa. O mesmo grafo e esqueleto
 // são religados à base quando a distribuição das peças muda.
 const available=loadData('figures').catch(()=>[])
 const figures=new Map(),glb=new GLTFLoader(),playing=new Map(),lastStats=new Map()
 const departing=new Map(),pending=new Map()
 let seenRoll
 const selector=document.createElement('select')
 selector.setAttribute('aria-label','Animação da miniatura');selector.id='motionClip';selector.hidden=true
 root.querySelector('.camera').append(selector)
 let inspected
 const clipNames={idle:'Repouso',trigger:'Ativação',delayed:'Atraso',insanity:'Insanidade',death:'Derrota',Respiracao_local:'Respiração local'}
 const labels={playing:'Tocar violino',nathaniel_idle:'Repouso',shooting:'Disparo',agony:'Agonia',angry:'Raiva',sitting:'Sentar',morte:'Derrota',combat:'Combate',special:'Especial','idle wave':'Acenar',delayed1:'Atraso'}
 function clipLabel(name){
  const key=name.toLowerCase().replace(/ (\d)$/,'$1')
  return labels[key]||clipNames[name]||clipNames[key]||key.replace(/^(idle|trigger)(\d)$/,(_,role,n)=>clipNames[role]+' '+n).replace(/^./,c=>c.toUpperCase())
 }
 const roles={
  idle:/^(idle ?1?|Nathaniel_Idle|Playing|Respiracao_local)$/i,
  trigger:/^(trigger|Grito|Aviõezinhos|Angry)$/i,
  attack:/^(combat|shooting)$/i,
  delayed:/^(delayed1?|Sitting)$/i,
  insanity:/^(insanity|agony)$/i,
  death:/^(death|morte)$/i,
 }
 function updateFigureEvents(g){
  const roll=g.roll
  const newRoll=seenRoll!=null&&roll&&!roll.changed&&roll.sequence>seenRoll
  seenRoll=Math.max(seenRoll??g.revision,roll?.sequence??0)
  const active=new Set()
  for(const [seat,p] of g.players.entries()){
   active.add(p.hero)
   const before=lastStats.get(p.hero)
   const delay=!!p.stats.Atraso
   lastStats.set(p.hero,{delay,mind:p.stats.Sanidade,defeated:p.defeated})
   if(!before)continue
   const m=playing.get(p.hero)
   if(p.defeated){
    pending.delete(p.hero)
    const obj=m?.figure.parent
    if(!before.defeated&&obj?.parent===pieces&&!minimal()&&!document.hidden&&play(m,'death')){
     departures.add(obj)
     departing.set(p.hero,{obj,m})
    }
    continue
   }
   const exit=departing.get(p.hero)
   if(exit){exit.obj.removeFromParent();departing.delete(p.hero)}
   if(minimal()||settings.figures==='off'){pending.delete(p.hero);continue}
   let role
   if(delay)role=before.delay?null:'delayed'
   else if(before.delay||before.defeated)role='idle'
   else if(p.stats.Sanidade<before.mind)role='insanity'
   else if(newRoll&&roll.i===seat)role=g.test?.name==='Atacar'?'attack':'trigger'
   if(!role)continue
   if(m)playEvent(m,role)
   else pending.set(p.hero,{role,at:performance.now()})
  }
  for(const id of lastStats.keys())if(!active.has(id)){lastStats.delete(id);pending.delete(id)}
 }
 function playEvent(m,role){
  if(!play(m,role,role==='idle')&&role==='attack')play(m,'trigger')
 }
 function play(m,name,repeat=false){
  const clip=name==='idle'?m.base:
   m.animations.find(c=>c.name===name)||m.animations.find(c=>roles[name]?.test(c.name))
  if(!clip)return false
  m.mixer.stopAllAction()
  const action=m.mixer.clipAction(clip).reset()
  action.setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1)
  action.clampWhenFinished=!repeat
  action.play();m.mixer.update(0)
  m.time=performance.now();m.single=!repeat;m.action=action
  if(!inspected||inspected===m){el.dataset.clip=clip.name;el.dataset.clipTime='0'}
  if(inspected===m)selector.value=clip.name
  return true
 }
 selector.onchange=()=>{
  if(inspected)play(inspected,selector.value,roles.idle.test(selector.value)||/^idle ?2$/i.test(selector.value))
  idle()
 }
 function loadFigure(ids,source,economical){
  const choices=economical?[source+'-r2-eco',source+'-r2',source]:[source+'-r2',source+'-r2-eco',source]
  const files=choices.flatMap(name=>[name+'-anim',name]).filter(name=>ids.includes(name))
  return tryFigure(files)
 }
 async function tryFigure(files){
  for(const name of files){
   try{return await glb.loadAsync(artURL(name+'.glb'))}catch{}
  }
  throw Error('GLB indisponível')
 }
 function figureBounds(figure){
  figure.updateMatrixWorld(true)
  const bounds=new T.Box3(),point=new T.Vector3(),axis=new T.Vector3()
  figure.traverse(mesh=>{
   const positions=mesh.isMesh&&mesh.visible&&mesh.geometry.attributes.position
   if(!positions)return
   for(let i=0;i<3;i++)if(axis.setFromMatrixColumn(mesh.matrixWorld,i).lengthSq()<1e-8)return
   mesh.skeleton?.update()
   const step=Math.max(1,Math.ceil(positions.count/4000))
   for(let i=0;i<positions.count;i+=step){
    mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
    if(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z))bounds.expandByPoint(point)
   }
  })
  return bounds
 }
 function disposeMaterial(mat){
  if(!mat)return
  for(const item of Array.isArray(mat)?mat:[mat]){
   for(const v of Object.values(item))if(v?.isTexture)v.dispose()
   item.dispose?.()
  }
 }
 function disposeFigure(m){
  if(!m||m.disposed)return
  m.disposed=true
  m.mixer?.stopAllAction()
  if(m.figure){
   m.mixer?.uncacheRoot(m.figure)
   m.figure.removeFromParent()
   const geometries=new Set(),materials=new Set(),skeletons=new Set()
   m.figure.traverse(n=>{
    if(n.isMesh){
     if(n.geometry)geometries.add(n.geometry)
     if(n.material)for(const x of Array.isArray(n.material)?n.material:[n.material])materials.add(x)
     if(n.isSkinnedMesh&&n.skeleton)skeletons.add(n.skeleton)
    }
   })
   for(const sk of skeletons)sk.dispose()
   for(const g of geometries)g.dispose()
   for(const mat of materials)disposeMaterial(mat)
  }
  m.action=null
 }
 let activeHeroes=new Set(),disposed=false
 function pruneFigures(keepHeroes,activeMode){
  for(const [key,promise] of [...figures]){
   const sep=key.lastIndexOf('/'),id=key.slice(0,sep),mMode=key.slice(sep+1)
   if(activeMode!=='off'&&mMode===activeMode&&(!keepHeroes||keepHeroes.has(id)))continue
   figures.delete(key)
   promise.then(m=>{
    if(!m)return
    if(playing.get(id)===m)playing.delete(id)
    if(inspected===m){inspected=null;selector.hidden=true}
    disposeFigure(m)
   })
  }
 }
 const missingFigures=new Set()
 function model(id,source,ids,mode){
  const key=id+'/'+mode
  if(!figures.has(key)){
   const promise=loadFigure(ids,source,mode==='eco').then(({scene:figure,animations})=>{
    const bounds=figureBounds(figure),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
    if(!size.y||!Number.isFinite(size.y))throw Error('escala')
    const scale=3.05/size.y
    figure.scale.multiplyScalar(scale)
    figure.position.set(-center.x*scale,.35-bounds.min.y*scale,-center.z*scale)
    figure.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false}})
    const mixer=new T.AnimationMixer(figure)
    const base=animations.find(a=>/^idle$/i.test(a.name))||animations.find(a=>roles.idle.test(a.name))
    const entry={figure,mixer,base,animations}
    if(disposed||figures.get(key)!==promise){disposeFigure(entry);return null}
    return entry
   }).catch(()=>{
    // Sem guardar a falha: a próxima arrumação das peças tenta outra vez.
    if(figures.get(key)===promise)figures.delete(key)
    if(!disposed&&!missingFigures.has(key)){missingFigures.add(key);warn('Miniatura indisponível. Mantendo a peça de papel.')}
    return null
   })
   figures.set(key,promise)
  }
  return figures.get(key)
 }
 let idleTimer,animationFrame=null,nextAnimationAt=null,figureVersion=0
 let scheduler=settings.animationScheduler==='raf30'?'raf30':'timer'
 const animationPeriod=1000/30
 async function placeFigure(obj,stand,id){
  const version=figureVersion
  const source=C.people[id]?.identity||id
  const mode=settings.figures||'on'
  const ids=await available
  if(disposed||mode==='off'||!ids.includes(source+'-r2')&&!ids.includes(source))return
  const promise=model(id,source,ids,mode)
  const m=await promise
  if(disposed||!m||m.disposed||version!==figureVersion||obj.parent!==pieces||figures.get(id+'/'+mode)!==promise)return
  obj.remove(stand);obj.add(m.figure);el.dataset.model=id
  playing.set(id,m)
  if(!m.action&&m.base)play(m,m.base.name,true)
  const event=pending.get(id)
  pending.delete(id)
  if(!minimal()&&(lastStats.get(id)?.delay&&!roles.delayed.test(m.action?.getClip().name)))play(m,'delayed')
  else if(!minimal()&&event&&performance.now()-event.at<3000)playEvent(m,event.role)
  if(!m.base)el.dataset.clip='static'
  render()
 }
 function inspect(key){
  const obj=pieces.children.find(p=>p.userData.key===key)
  if(!obj)return
  inspected=playing.get(obj.userData.hero)
  selector.hidden=!inspected?.animations.length||!el.dataset.model||minimal()
  if(!selector.hidden){
   selector.replaceChildren(...inspected.animations.map(c=>new Option(clipLabel(c.name),c.name)))
   selector.value=el.dataset.clip=inspected.action?.getClip().name||''
  }
  preset=''
  controls.target.copy(obj.position).y+=1.8
  camera.position.copy(controls.target).add(new T.Vector3(1.6,1.35,5.7).applyAxisAngle(new T.Vector3(0,1,0),obj.rotation.y))
  controls.update();render()
 }
 function idle(timerWaitMs=null){
  clearTimeout(idleTimer)
  if(scheduler==='raf30'){
   if(canAnimate())queueAnimationFrame()
   else{
    cancelAnimationLoop()
    updateAnimations(null)
   }
   return
  }
  if(!updateAnimations(timerWaitMs))return
  render()
  if(measureAnimation){
   const scheduledAt=performance.now()
   idleTimer=setTimeout(()=>idle(performance.now()-scheduledAt),34)
  }else idleTimer=setTimeout(idle,34)
 }
 function queueAnimationFrame(){
  if(animationFrame!==null)return
  animationFrame=requestAnimationFrame(timestamp=>{
   animationFrame=null
   if(nextAnimationAt!==null&&timestamp+0.5<nextAnimationAt){queueAnimationFrame();return}
   const deadline=nextAnimationAt??timestamp
   // Avance o prazo sem executar atualizações atrasadas em sequência.
   nextAnimationAt=deadline+(1+Math.floor(Math.max(0,timestamp-deadline)/animationPeriod))*animationPeriod
   if(!updateAnimations(null)){nextAnimationAt=null;return}
   if(!queued)draw(measureAnimation?performance.now():null)
   queueAnimationFrame()
  })
 }
 function canAnimate(){
  return el.isConnected&&!minimal()&&!document.hidden&&settings.figures!=='off'
 }
 function updateAnimations(timerWaitMs){
  const enabled=canAnimate()
  for(const [id,{obj,m}] of departing){
   if(enabled&&m.action.isRunning())continue
   obj.removeFromParent();departing.delete(id)
   m.mixer.stopAllAction();m.action=null
   activeHeroes.delete(id)
   pruneFigures(activeHeroes,settings.figures||'on')
   render()
  }
  if(!enabled)return
  const near=camera.position.distanceTo(controls.target)<=20
  const now=performance.now()
  let running=false
  for(const m of playing.values()){
   const layer=m.figure.parent?.parent
   if(layer!==pieces&&layer!==departures||!m.action||!m.action.isRunning()||!near&&!m.single)continue
   m.mixer.update(Math.min(.25,(now-m.time)/1000)*speed())
   m.time=now
   running=true
   if(!inspected||inspected===m)el.dataset.clipTime=m.action.time.toFixed(3)
   const name=m.action.getClip().name
   if(m.base&&m.single&&!m.action.isRunning()&&!roles.delayed.test(name)&&!roles.death.test(name))play(m,'idle',true)
  }
  if(running&&measureAnimation)animationSample={
   startedAt:now,finishedAt:performance.now(),timerWaitMs:typeof timerWaitMs==='number'?timerWaitMs:null,
   updates:(animationSample?.updates??0)+1,
  }
  return running
 }
 function figureState(key,detail){
  const obj=pieces.children.find(p=>p.userData.key===key)||departures.children.find(p=>p.userData.key===key)
  const m=playing.get(obj?.userData.hero)
  if(m?.figure.parent!==obj||!m)return null
  if(detail!==undefined){
   m.figure.updateWorldMatrix(true,true)
   const nodes=[]
   const match=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'')
   m.figure.traverse(node=>{
    if(!node.isMesh||!match(node.name).includes(match(detail)))return
    const visible=Math.abs(node.matrixWorld.determinant())>1e-12&&node.visible
    nodes.push({name:node.name,visible,morph:node.morphTargetDictionary?Object.fromEntries(
     Object.entries(node.morphTargetDictionary).map(([name,i])=>[name,node.morphTargetInfluences[i]])
    ):null})
   })
   return nodes
  }
  const pose=[]
  m.figure.traverse(node=>{if(node.isBone)pose.push(...node.position.toArray(),...node.quaternion.toArray())})
  return {hero:obj.userData.hero,clip:m.action?.getClip().name,time:m.action?.time,pose,departing:obj.parent===departures,spot:obj.userData.spot}
 }
 controls.addEventListener('change',idle)
 function onContextLost(e){e.preventDefault()}
 function onContextRestored(){signature='';resize();render();const pv=document.querySelector('canvas.effectPreview[data-spot]');if(pv)preview(pv,pv.dataset.spot)}
 function onVisibility(){
  idle()
  if(!document.hidden){
   resize();render()
   const pv=document.querySelector('canvas.effectPreview[data-spot]')
   if(pv)preview(pv,pv.dataset.spot)
  }
 }
 el.addEventListener('webglcontextlost',onContextLost)
 el.addEventListener('webglcontextrestored',onContextRestored)
 document.addEventListener('visibilitychange',onVisibility)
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
 const roadTagByLabel=new Map(M.tiles.filter(t=>t.model==='road.obj'||t.model==='token').map(t=>[t.label,t.tag]))
 function nearest(){let best=null,dist=5.8;for(const [name,[x,z,nb]] of Object.entries(M.spots)){if(roadTags.has(name)||removedTags.has(nb)||removedTags.has(roadTagByLabel.get(name)))continue;const tDef=tileDefByTag.get(nb)||tileDefByTag.get(roadTagByLabel.get(name));if(tDef?.optional&&!underworldAdded)continue;if(drag?.obj.userData.hero&&M.locs[name])continue;const d=Math.hypot(x-cursor.x,z-cursor.z);if(d<dist){best=name;dist=d}}return best}
 function routeAtCursor(reach=2.1){
  if(!showing||!routes.length)return null
  let best=null,bestD=reach
  for(const r of routes){
   const pt=M.spots[r.spot];if(!pt)continue
   const d=Math.hypot(pt[0]-cursor.x,pt[1]-cursor.z)
   if(d<bestD){bestD=d;best=r.spot}
  }
  return best
 }
 let mouseMissDown=null,carrying=null
 function routeUnderFinger(e){
  hit(e)
  // De longe, a área de toque de cada destino não encolhe abaixo de 24 px.
  const reach=Math.min(4.5,48*controls.getDistance()*Math.tan(camera.fov*Math.PI/360)/el.getBoundingClientRect().height)
  return routeAtCursor(Math.max(2.1,reach))
 }
 // Levar uma peça no toque: escolher a peça no painel e tocar no destino.
 function carry(key){
  root.querySelector('#carryPrompt')?.remove();carrying=key;highlight(key||'')
  if(!key)return
  const box=document.createElement('div'),cancel=document.createElement('button')
  box.id='carryPrompt';box.textContent='Toque no lugar de destino';cancel.textContent='Cancelar';cancel.onclick=()=>carry(null)
  box.append(cancel);root.append(box)
 }
 const touch=touchCamera({root,el,camera,controls,surfaces:'.mapName,#unstable,.hint',begin(){preset=''},
  tap(e){
   if(carrying){
    const key=carrying,obj=pieces.children.find(o=>o.userData.key===key)
    hit(e);drag=obj&&{obj};const dest=nearest();drag=null
    if(dest){carry(null);move(key,dest,false)}
    return
   }
   const dest=routeUnderFinger(e)
   if(dest){if(choice)return choice.choose(dest);showMoves(false);return move('p'+seat,dest,false)}
   const obj=choice?null:hit(e)
   if(obj)select(obj.userData.key)
  },
  hold(e){
   if(carrying||choice||hit(e)?.userData.key!=='p'+seat||!game.auto||!routes.length)return
   showMoves();navigator.vibrate?.(15);warn('Toque em um destino iluminado.')
  }})
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return
  const obj=hit(e);if(e.button!==0)return
  if(!obj||choice&&obj.userData.key!=='p'+seat){mouseMissDown=showing?{x:e.clientX,y:e.clientY}:null;return}
  mouseMissDown=null
  if(obj.userData.fixed){
   controls.enabled=false;el.setPointerCapture(e.pointerId)
   drag={obj,x:e.clientX,y:e.clientY};return
  }
  if(obj.userData.key==='p'+seat&&game.auto)showMoves()
  obj.userData.picked=true
  controls.enabled=false;el.setPointerCapture(e.pointerId);drag={obj,origin:(obj.userData.destination||obj.position).clone(),x:e.clientX,y:e.clientY};highlight(obj.userData.key)
 },true)
 el.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return
  const obj=hit(e);el.style.cursor=drag?'grabbing':obj?'grab':'default';root.querySelector('.hint').textContent=obj?.userData.name||obj?.userData.type||C.people[obj?.userData.hero]?.name||C.labels[nearest()]||nearest()||''
  if(!drag||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  if(drag.obj.userData.fixed)return
  drag.moved=true;drag.obj.position.set(cursor.x,.7,cursor.z);const key=nearest(),pt=M.spots[key];const dest=routes.find(m=>m.spot===key),mine=drag.obj.userData.key==='p'+seat&&game.auto
  const status=mine&&pt?(dest?(dest.cost?' · $'+dest.cost:' · grátis'):key===drag.obj.userData.spot?'':' · revisar'):''
  root.querySelector('.hint').textContent=(C.labels[key]||key||'Solte para cancelar')+status
  ring.visible=!!pt;if(pt)ring.position.set(pt[0],.29,pt[1]);render()
 })
 function release(e){
  if(e.pointerType==='touch')return
  if(!drag){
   if(e.type==='pointerup'&&mouseMissDown&&Math.hypot(e.clientX-mouseMissDown.x,e.clientY-mouseMissDown.y)<6){
    hit(e)
    const destSpot=routeAtCursor()
    if(destSpot){showMoves(false);move('p'+seat,destSpot,e.altKey)}
   }
   mouseMissDown=null
   return
  }
  const {obj,moved,origin}=drag;controls.enabled=true
  if(obj.userData.fixed){
   drag=null
   if(e.type==='pointerup'&&hit(e)===obj)select(obj.userData.key)
   return
  }
  obj.position.copy(origin);ring.visible=false;hit(e);const dest=nearest();drag=null;showMoves(!!game.question?.destinations);if(e.type==='pointercancel')return
  if(moved){if(dest)move(obj.userData.key,dest,e.altKey)}
  else if(choice){const place=routeAtCursor();if(place)choice.choose(place)}
  else select(obj.userData.key)
 }
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release)
 el.addEventListener('contextmenu',e=>{e.preventDefault();if(e.pointerType==='touch')return;const obj=hit(e);if(obj)select(obj.userData.key);else if(nearest())select('',nearest())})
 const renderStats=()=>({shadows:renderer.shadowMap.enabled,pixelRatio:renderer.getPixelRatio(),
  width:el.width,height:el.height,calls:renderer.info.render.calls,scheduler})
 function setTestShadows(value){
  shadowOverride=value
  renderer.shadowMap.enabled=value
  render()
 }
 function cancelAnimationLoop(){
  if(animationFrame!==null)cancelAnimationFrame(animationFrame)
  animationFrame=null;nextAnimationAt=null
 }
 function setAnimationScheduler(value){
  if((value!=='timer'&&value!=='raf30')||scheduler===value)return
  clearTimeout(idleTimer)
  cancelAnimationLoop()
  scheduler=value
  idle()
 }
 function dispose(){
  if(disposed)return
  namesLayer.dispose()
  disposed=true
  clearTimeout(idleTimer)
  cancelAnimationLoop()
  if(frame){cancelAnimationFrame(frame);frame=0}
  touch.dispose()
  moving.clear();animations.clear()
  ro.disconnect()
  document.removeEventListener('visibilitychange',onVisibility)
  el.removeEventListener('webglcontextlost',onContextLost)
  el.removeEventListener('webglcontextrestored',onContextRestored)
  controls.dispose()
  pruneFigures(new Set(),'off')
  playing.clear();departing.clear();pending.clear();lastStats.clear()
  const terrainGeos=new Set()
  terrain.traverse(n=>{if(n.isMesh&&n.geometry)terrainGeos.add(n.geometry)})
  for(const g of terrainGeos)g.dispose()
  for(const k of Object.keys(models))delete models[k]
  for(const m of mats.values())m.dispose();mats.clear()
  for(const t of textures.values())t.dispose();textures.clear()
  for(const s of shapes.values())s.dispose();shapes.clear()
  fabric.dispose();feltMat.dispose();light.dispose()
  halo.material.dispose();ring.material.dispose()
  for(const m of markerMaterials)m.dispose()
  renderer.dispose()
 }
 names()
 return {names,lighten,showMoves,setChoice,settled:()=>!labelsDirty&&!animations.size&&!moving.size,inspect,idle,dispose,rebuild:g=>{
  signature='';inspected=null;selector.hidden=true
  pruneFigures(new Set([...g.players.filter(p=>!p.defeated).map(p=>p.hero),...departing.keys()]),settings.figures||'on')
  update(g)
 },view,center,focus,carry,pan,preview,projectSpot,projectPiece,update,highlight,quality,figureState,renderStats,
 setTestShadows,setAnimationScheduler,setRenderProbe:(probe,trackAnimations=false)=>{
  renderProbe=probe;measureAnimation=!!probe&&trackAnimations;animationSample=null
 }}
}

// Gestos do mapa na tela de toque. O mouse continua com o OrbitControls.
// Um dedo desloca. Dois dedos ampliam e giram; subindo ou descendo juntos, inclinam.
// Nenhum gesto pega uma peça: só o toque curto e parado seleciona.
const SLOP=12,TWIST=.14,HOLD=480
function touchCamera({root,el,camera,controls,surfaces,begin,tap,hold}){
 const fingers=new Map(),plane=new T.Plane(new T.Vector3(0,1,0),-.22),ray=new T.Raycaster(),ndc=new T.Vector2()
 const offset=new T.Vector3(),sph=new T.Spherical()
 let mode='',start=null,last=null,timer=null,quiet=0,touched=null
 const ours=e=>e.pointerType==='touch'&&(e.target===el||!!e.target.closest?.(surfaces))
 function ground(p){
  const b=el.getBoundingClientRect()
  ray.setFromCamera(ndc.set((p.x-b.left)/b.width*2-1,1-(p.y-b.top)/b.height*2),camera)
  return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 // O ponto da mesa sob os dedos continua sob os dedos.
 function steer(from,to,{scale=1,turn=0,tilt=0}={}){
  const anchor=tilt?null:ground(from)
  sph.setFromVector3(offset.copy(camera.position).sub(controls.target))
  sph.radius=T.MathUtils.clamp(sph.radius/scale,controls.minDistance,controls.maxDistance)
  sph.theta+=turn
  sph.phi=T.MathUtils.clamp(sph.phi+tilt,.001,controls.maxPolarAngle)
  camera.position.copy(controls.target).add(offset.setFromSpherical(sph))
  camera.lookAt(controls.target);camera.updateMatrixWorld()
  const now=anchor&&ground(to)
  if(now){
   const shift=anchor.sub(now).setY(0).clampLength(0,sph.radius*.4)
   controls.target.add(shift);camera.position.add(shift)
  }
  controls.update()
 }
 const pair=()=>{
  const [a,b]=[...fingers.values()]
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.max(24,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}
 }
 const turned=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 function still(){clearTimeout(timer);timer=null}
 function cancel(){still();fingers.clear();mode='';start=last=null}
 function down(e){
  if(!ours(e))return
  // Um primeiro dedo novo encerra qualquer gesto que o navegador deixou aberto.
  if(e.isPrimary)cancel()
  if(fingers.size===2)return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY})
  still()
  if(fingers.size===1){
   mode='tap';start={at:performance.now()}
   if(e.target===el)timer=setTimeout(()=>{if(mode==='tap'&&fingers.size===1){mode='held';hold(e)}},HOLD)
   return
  }
  begin();mode='two';start=last=pair()
  for(const f of fingers.values()){f.x0=f.x;f.y0=f.y}
  for(const id of fingers.keys())try{root.setPointerCapture(id)}catch{}
 }
 function move(e){
  const f=fingers.get(e.pointerId)
  if(!f)return
  const from={x:f.x,y:f.y}
  f.x=e.clientX;f.y=e.clientY
  if(mode==='tap'){
   if(Math.hypot(f.x-f.x0,f.y-f.y0)<=SLOP)return
   still();begin();mode='pan'
   try{root.setPointerCapture(e.pointerId)}catch{}
   return
  }
  if(mode==='pan')return steer(from,f)
  if(fingers.size<2)return
  const now=pair()
  if(mode==='two'){
   const moves=[...fingers.values()].map(f=>({x:f.x-f.x0,y:f.y-f.y0})),[a,b]=moves
   const far=Math.max(...moves.map(m=>Math.hypot(m.x,m.y))),near=Math.min(...moves.map(m=>Math.hypot(m.x,m.y)))
   if(far<=SLOP||near<5&&far<SLOP*2)return
   const vertical=moves.every(m=>Math.abs(m.y)>Math.abs(m.x)*1.4)&&a.y*b.y>0
   mode=vertical&&Math.abs(now.gap-start.gap)<Math.abs(a.y+b.y)*.25?'tilt':'pinch'
   last=now;return
  }
  if(mode==='tilt')steer(last,now,{tilt:(last.y-now.y)*.006})
  else if(mode==='pinch'||mode==='twist'){
   // Pequenas torções da pinça não giram o mapa.
   if(mode==='pinch'&&Math.abs(turned(start.angle,now.angle))>TWIST){mode='twist';last={...last,angle:now.angle}}
   steer(last,now,{scale:now.gap/last.gap,turn:mode==='twist'?turned(last.angle,now.angle):0})
  }
  last=now
 }
 function up(e){
  const f=fingers.get(e.pointerId)
  if(!fingers.delete(e.pointerId))return
  still()
  const was=mode
  if(was!=='tap')quiet=performance.now()+400
  // Tirar um dos dois dedos continua o deslocamento com o outro, sem salto.
  if(fingers.size){mode='pan';return}
  mode=''
  if(was==='tap'&&e.type==='pointerup'&&e.target===el){
   touched={x:e.clientX,y:e.clientY,until:performance.now()+400}
   tap({clientX:f.x0,clientY:f.y0}) // vale onde o dedo encostou
  }
 }
 const click=e=>{if(performance.now()<quiet&&e.target.closest?.(surfaces)){e.preventDefault();e.stopPropagation()}}
 // O mesmo toque não pode apertar um botão do painel que ele acabou de abrir.
 const ghost=e=>{
  if(!touched||e.target===el||performance.now()>touched.until||Math.hypot(e.clientX-touched.x,e.clientY-touched.y)>24)return
  touched=null;e.preventDefault();e.stopImmediatePropagation()
 }
 addEventListener('click',ghost,true)
 root.addEventListener('pointerdown',down,true)
 root.addEventListener('pointermove',move,true)
 root.addEventListener('pointerup',up,true);root.addEventListener('pointercancel',up,true)
 // Sem isto o navegador trata o arrasto como rolagem e engole o toque seguinte em um botão.
 const noScroll=e=>{if((e.target===el||e.target.closest?.(surfaces))&&e.cancelable)e.preventDefault()}
 root.addEventListener('touchmove',noScroll,{passive:false})
 root.addEventListener('click',click,true)
 return {cancel,dispose(){
  cancel();removeEventListener('click',ghost,true)
  root.removeEventListener('pointerdown',down,true);root.removeEventListener('pointermove',move,true)
  root.removeEventListener('pointerup',up,true);root.removeEventListener('pointercancel',up,true)
  root.removeEventListener('click',click,true)
  root.removeEventListener('touchmove',noScroll)
 }}
}
