// O palco dos efeitos por cima do tabuleiro do jogo. Duas cenas dividem a mesma tela e a mesma profundidade:
// primeiro o tabuleiro original, depois os corpos em 3D, partículas e feitiços.
import * as T from 'three'
import {settings,artURL} from '/platform.js'
import {speed,minimal} from '/presentation.js'
import {Carta,DEITADA} from '../carta.js'
import {criarMovimento,curva,limita,mistura,sorteia} from '../movimento.js'
import {criarParticulas,BRILHO,FUMACA} from '../particulas.js'
import {criarAmbiente,criarNumeros} from '../ambiente.js'
import {criarLente} from '../pos.js'
import {criarEfeitos} from '../efeitos.js'
import {criarEspeciais} from '../cartas-especiais.js'
import {criarMagia} from '../magia.js'
import {criarSolidos} from '../solidos.js'
import {criarPalco3D} from '../palco3d.js'
import {criarMonstros3D} from '../monstro3d.js'
import {criarInvestigadores3D} from '../investigador3d.js'
import {criarEspiritos} from '../espiritos.js'
import {criarTempestade} from '../tempestade.js'
import {criarMapa} from '../mapa.js'
import {criarObjetos6} from '../objetos6.js'
import {criarCalvin} from '../calvin.js'
import {criarMapaDoJogo} from './mapa-jogo.js'
import {NUM_LUZES,luzes} from '../glsl.js'
import {som,toca} from '../som.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const E=1.33,PISO=.19,ABRE=40            // uma unidade dos efeitos vale 1,33 do tabuleiro; altura do tampo; abertura da câmera do jogo
// O tabuleiro foi feito para sair direto na tela. Esta curva só segura os brilhos fortes e deixa o resto das cores como está.
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) {
 float pico=max(color.r,max(color.g,color.b));color*=toneMappingExposure;
 if(pico<.8)return color;
 float novo=1.-.04/(pico-.6);
 return mix(vec3(novo),color*novo/pico,1./(.15*(pico-novo)+1.));
}`)
const CORES={eu:null,monstro:[1,.2,.14]}
// Lugar de cada corpo dentro do espaço, em unidades dos efeitos, quando há investigador e monstro juntos.
const LUTA={pessoa:V(-1.02,0,.3),monstro:V(.86,0,-.2)}
const FEITICOS={'Tempestade de Espíritos':'tempestade'}
const suave=curva.suave

export function criarPalcoDoJogo({api,raiz,C,M,carregaCarta}){
 const mov=criarMovimento(),base={pos:V(0,30,20),quat:new T.Quaternion()},de={pos:V(),quat:new T.Quaternion(),k:1}
 const passeio={k:0,pos:V(),alvo:V()}
 let peca=null,g=null,eu=0,vivo=true,renderer,mesa,camJogo,tampo=null,cheio=0,pedido=0,ultimo=performance.now(),relogio=0,ocupado=false
 const pessoas=new Map(),monstros=new Map()
 const noPiso=(x,z)=>V(x/E,0,z/E),doLugar=n=>noPiso(...M.spots[n])

 // ---------- a tela ----------
 // O desenho ocupa a janela inteira, por baixo dos painéis. Quando eles saem, a cena já está lá.
 const medida={w:0,h:0,dpr:0,x:0,y:0,rw:1,rh:1}
 function mede(){
  const r=raiz.getBoundingClientRect(),w=innerWidth,h=innerHeight,dpr=renderer.getPixelRatio()
  if(medida.w!==w||medida.h!==h||medida.dpr!==dpr){renderer.setSize(w,h,false);if(peca)peca.lente.tamanho(w,h,dpr)}
  if(medida.x!==r.left||medida.y!==r.top||medida.rw!==r.width||medida.rh!==r.height||medida.w!==w||medida.h!==h){
   camJogo.aspect=r.width/r.height;camJogo.setViewOffset(r.width,r.height,-r.left,-r.top,w,h)
  }
  Object.assign(medida,{w,h,dpr,x:r.left,y:r.top,rw:r.width||1,rh:r.height||1})
 }
 function sonda(r,cena,camera){
  if(!renderer){
   renderer=r;mesa=cena;camJogo=camera
   const original=r.setSize.bind(r);r.setSize=()=>original(innerWidth,innerHeight,false)
   base.pos.copy(camera.position);base.quat.copy(camera.quaternion);de.pos.copy(base.pos);de.quat.copy(base.quat)
   mede();monta().catch(e=>console.error('Efeitos indisponíveis',e))
  }
  // O próprio laço desenha. Fora dele, só a prévia do Mito precisa do quadro na hora.
  if(!peca||document.querySelector('canvas.effectPreview'))desenha()
 }
 api.setRenderProbe(sonda);raiz.classList.add('comPalco')

 async function monta(){
  const cena=new T.Scene(),camera=new T.PerspectiveCamera(ABRE,1,.3,120),camB=new T.PerspectiveCamera(ABRE,1,.3*E,120*E)
  renderer.toneMapping=T.CustomToneMapping
  const comum={uTempo:{value:0},uPenumbra:{value:0},uLuzPos:{value:Array.from({length:NUM_LUZES},()=>new T.Vector4(0,-50,0,1))},uLuzCor:{value:Array.from({length:NUM_LUZES},()=>new T.Color(0,0,0))}}
  const part=criarParticulas(cena,comum.uTempo),amb=criarAmbiente(cena,comum,[]);amb.mesa.visible=false
  const lente=criarLente(renderer,cena,camera,r=>{if(fx.oculto){r.setClearColor(0,1);r.clear()}else r.render(mesa,camB)})
  lente.u.uVinheta.value=.25
  const numero=criarNumeros(cena,camera),magia=criarMagia(cena,comum),sol=criarSolidos(cena,comum)
  const fx=criarEfeitos({mov,part,amb,camera,lente:lente.u,numero})
  const estudio=criarPalco3D({cena,renderer,comum}),corpos=criarMonstros3D({cena,estudio}),gente=criarInvestigadores3D({cena,estudio})
  const esp=await criarEspiritos(cena,comum)
  criarEspeciais({fx,mov,part,amb,magia,sol,camera,lente:lente.u,numero});criarTempestade({fx,mov,part,amb,sol,lente:lente.u,esp,camera,numero})
  const carregador=new T.TextureLoader(),texturas=new Map()
  const textura=url=>{if(!texturas.has(url))texturas.set(url,carregador.loadAsync(url).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;renderer.initTexture(t);return t}));return texturas.get(url)}
  const mapa=await criarMapa({fx,mov,part,amb,magia,sol,cena,comum,camera,lente:lente.u,numero,imagem:n=>textura(artURL(n)),foto:fotografa})
  fx.mapa=mapa;const obj6=await criarObjetos6(cena,comum,n=>textura(artURL(n)));criarCalvin({fx,mov,part,amb,sol,esp,obj6,cena,comum,camera,lente:lente.u,numero})
  Object.assign(corpos.modelos['Byakhee Ágil'],{frente:0,ergue:.22,vira:-2.5,sobe:1.02,escala:.225})
  const p={cena,camera,camB,comum,part,amb,lente,fx,estudio,corpos,gente,esp,sol,numero,textura,mapa,cartas:new Set(),anel:new T.RingGeometry(.5,.56,64)}
  fx.enquadra=posiciona
  let ocultos=[]
  fx.esconde=v=>{
   fx.oculto=v
   if(!v){for(const o of ocultos)o.visible=true;ocultos=[];return}
   ocultos=[estudio.palco.folha,...[...p.cartas].flatMap(c=>[c.raiz,c.sombra]),...[...pessoas.values(),...monstros.values()].flatMap(q=>[q.anel,q.quem===ocupado?.pessoa?null:q.corpo?.raiz])].filter(o=>o?.visible)
   for(const o of ocultos)o.visible=false
  }
  fx.velocidade=()=>{mov.velocidade=speed()}
  // Compila antes do primeiro uso, para o primeiro feitiço não engasgar.
  const eco=settings.quality==='low',nomes=[...corposDaMesa()],prontas=[]
  for(const [ger,nome] of nomes)await ger(p).carrega(nome,eco).then(c=>prontas.push(c.raiz),e=>console.warn('Modelo 3D ausente · '+nome,e.message))
  if(!vivo)return
  estudio.palco();estudio.sombras(eco);for(const r of prontas)estudio.acende(r,true)
  const extras=[...amb.prontos(),...magia.prontos(),...esp.malhas,...mapa.prontos(),...obj6.prontos()];for(const m of extras)m.visible=true
  for(const m of sol.malhas)m.count=1
  await renderer.compileAsync(cena,camera)
  for(const m of extras)m.visible=false
  for(const r of prontas)estudio.acende(r,false)
  if(!vivo)return
  peca=p;medida.dpr=0;mede();ajusta()
  if(g)estado(g,eu,true)
  ultimo=performance.now();pedido=requestAnimationFrame(quadro)
 }
 function* corposDaMesa(){
  for(const p of g?.players||[])yield [p=>p.gente,C.people[p.hero]?.name]
  for(const n of ['Byakhee Ágil'])yield [p=>p.corpos,n]
 }
 function ajusta(){
  peca.fx.calmo=mov.semTremor=minimal();mov.velocidade=speed()
  som.ligado=settings.arkhamSound!=='off'
  peca.part.densidade=settings.quality==='low'?.45:1
 }

 // ---------- quem está na mesa ----------
 const nomeDe=c=>c.name.split(' - ')[0]
 function ficha(corpo,carta,cor){
  const anel=new T.Mesh(peca.anel,new T.MeshBasicMaterial({color:new T.Color(...cor).multiplyScalar(1.4),transparent:true,depthWrite:false,opacity:.9}))
  anel.rotation.x=-Math.PI/2;anel.renderOrder=3;peca.cena.add(anel)
  return {corpo,carta,anel,pos:V(),andando:false}
 }
 function invisivel(){
  const c=new Carta(peca.cena,peca.comum,{frente:null,verso:null});c.visivel(false);c.semSombra=true;peca.cartas.add(c);return c
 }
 const tira=(mapa,chave)=>{const q=mapa.get(chave);if(!q)return;mapa.delete(chave);q.corpo?.some();q.anel.removeFromParent();q.anel.material.dispose();peca.cartas.delete(q.carta);q.carta.descarta()}
 // Onde cada um fica no espaço, com o outro lado ocupado ou não.
 function posto(q){
  const luta=[...(q.monstro?pessoas:monstros).values()].some(o=>o.lugar===q.lugar)
  const p=doLugar(q.lugar);if(luta)p.add(q.monstro?LUTA.monstro:LUTA.pessoa)
  // Dois ou mais investigadores no mesmo espaço ficam lado a lado.
  const roda=q.monstro?[]:[...pessoas.values()].filter(o=>o.lugar===q.lugar&&o.corpo),i=roda.indexOf(q)
  if(roda.length>1&&i>=0)luta?p.add(V(-.15*i,0,.95*i-.35*(roda.length-1))):p.add(V((i-(roda.length-1)/2)*1.35,0,i%2*.3))
  return {p,luta}
 }
 function acomoda(q,ms=0){
  const {p,luta}=posto(q);q.luta=luta
  if(!q.monstro)gira(q,luta?1.12:.42,ms)
  if(!ms)return assenta(q,p)
  const a=q.pos.clone();return mov.anima(ms,k=>assenta(q,a.clone().lerp(p,k)),suave)
 }
 function assenta(q,p){
  q.pos.copy(p);q.carta.pos.copy(p).setY(q.monstro?0:-.012);q.carta.casa=q.carta.pos.clone();q.anel.position.set(p.x,.014,p.z)
 }
 function gira(q,rumo,ms){
  if(!ms){q.corpo.vira=rumo;return}
  const a=q.corpo.vira,d=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));return mov.anima(ms,k=>q.corpo.vira=a+d*k,suave)
 }

 async function nasce(chave,q){
  // Quem já estava no espaço abre lugar.
  for(const o of [...pessoas.values(),...q.monstro?[]:monstros.values()])if(o!==q&&o.lugar===q.lugar&&o.corpo&&!o.andando)acomoda(o,o.corpo.vivo&&!q.rapido?600:0)
  if(q.monstro){q.corpo.prepara(q.carta);acomoda(q);q.corpo.nasce(mov,{vel:q.rapido?20:1.2})}
  else{q.corpo.prepara(q.carta);q.corpo.ergue=.16;q.corpo.recuo=0;acomoda(q);q.corpo.nasce(mov)}
 }
 // Compara o que o jogo mandou com o que está de pé e faz a diferença acontecer.
 function estado(novo,quem,primeira=false){
  g=novo;eu=quem
  if(!peca)return
  ajusta();noMapa.estado(g)
  if(settings.figures==='off')return
  const eco=settings.quality==='low'
  for(const [i,p] of g.players.entries()){
   const nome=C.people[p.hero]?.name,lugar=g.astral?.i===i?g.astral.origin:p.spot
   if(!peca.gente.existe(nome)||p.defeated||!M.spots[lugar]){tira(pessoas,i);continue}
   let q=pessoas.get(i)
   if(!q){
    q={chegando:true};pessoas.set(i,q)
    peca.gente.carrega(nome,eco).then(c=>{
     if(pessoas.get(i)!==q)return
     const cor=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--gold')||'#e0bd7f')
     Object.assign(q,ficha(c,invisivel(),[cor.r,cor.g,cor.b]),{quem:'p'+i,lugar:g.players[i].spot,vida:p.stats.Vida,mente:p.stats.Sanidade,chegando:false});nasce(i,q)
    }).catch(()=>pessoas.delete(i))
    continue
   }
   if(q.chegando)continue
   if(q.lugar!==lugar){const antes=q.lugar;q.lugar=lugar;caminha(q,rota(antes,lugar,q));for(const o of pessoas.values())if(o!==q&&o.corpo&&!o.andando&&(o.lugar===antes||o.lugar===lugar))acomoda(o,700)}
   if(!ocupado&&!g.test){if(p.stats.Vida<q.vida)q.corpo.reage('dano');else if(p.stats.Sanidade<q.mente)q.corpo.reage('horror')}
   q.vida=p.stats.Vida;q.mente=p.stats.Sanidade
   q.rotas=g.moves
  }
  const naMesa=new Set()
  for(const c of g.table){
   if(!c.spot||c.deck!=='monstros'||!peca.corpos.existe(nomeDe(c)))continue
   naMesa.add(c.id)
   let q=monstros.get(c.id)
   if(!q){
    q={chegando:true};monstros.set(c.id,q)
    peca.corpos.carrega(nomeDe(c),eco).then(k=>{
     if(monstros.get(c.id)!==q)return
     Object.assign(q,ficha(k,invisivel(),CORES.monstro),{monstro:true,quem:c.id,lugar:c.spot,chegando:false,rapido:primeira});nasce(c.id,q)
    }).catch(()=>monstros.delete(c.id))
   }else if(!q.chegando){
    if(q.lugar!==c.spot){q.lugar=c.spot;acomoda(q,900)}
    q.carta.quat.copy(DEITADA);if(c.exhausted)q.carta.quat.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2))
   }
   if(q)q.dados={dano:c.damage||0,vida:c.monster.hp}
  }
  for(const id of [...monstros.keys()])if(!naMesa.has(id))tira(monstros,id)
 }

 // ---------- caminhada ----------
 function rota(a,b,q){
  const guiada=q.rotas?.find(r=>r.spot===b)?.path
  if(guiada)return guiada
  const vem=new Map([[a,null]]),fila=[a]
  while(fila.length){const n=fila.shift();if(n===b)break;for(const v of M.adjacent[n]||[])if(!vem.has(v)){vem.set(v,n);fila.push(v)}}
  if(!vem.has(b))return [b]
  const r=[];for(let n=b;n!==a;n=vem.get(n))r.unshift(n)
  return r
 }
 async function caminha(q,nomes){
  const vez=q.vez=(q.vez||0)+1,{p:fim,luta}=posto(q),pontos=[q.pos.clone(),...nomes.slice(0,-1).map(doLugar),fim]
  if(peca.fx.calmo){acomoda(q);return}
  if(luta)for(const m of monstros.values())if(m.lugar===q.lugar&&!m.chegando)acomoda(m,1200)
  const c=new T.CatmullRomCurve3(pontos,false,'centripetal'),longe=c.getLength(),S=q.corpo.dados.escala,passo=q.corpo.dados.passo*S,vel=passo*1.12,ms=(longe/vel+.45)*1000
  const p=V(),d=V(),minha=q.quem==='p'+eu
  let k0=0,pisa=0
  q.andando=true
  if(minha){viaja(1);chega(q.lugar);api.center(q.lugar);enquadraLuta(q.lugar)}
  await mov.anima(ms,(_,k)=>{
   if(q.vez!==vez)return
   // Sai e para sem tranco. O ritmo das pernas acompanha a velocidade real.
   const t=k*ms/1000,T1=ms/1000,ac=.45,andou=t<ac?t*t/(2*ac):t>T1-ac?T1-ac-(T1-t)**2/(2*ac):t-ac/2,s=limita(andou*vel/longe)
   const v=t<ac?t/ac:t>T1-ac?(T1-t)/ac:1
   c.getPointAt(s,p);c.getTangentAt(Math.min(.999,s+.004),d)
   assenta(q,p);q.corpo.anda(Math.max(.25,v)*1.12)
   const rumo=Math.atan2(d.x,d.z),a=q.corpo.vira,falta=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));q.corpo.vira=a+falta*(1-Math.exp(-(k-k0)*ms/1000*7));k0=k
   if(t>pisa&&t<T1-.2){pisa=t+.43;toca('pousa',{x:p.x,v:.34,vel:1.25})}
   if(minha){
    // A câmera desce, acompanha pela frente e chega junto.
    passeio.k=suave(limita(t/1.1))*(1-suave(limita((t-T1+1.15)/1.15)))
    const giro=mistura(.62,.05,suave(k));passeio.alvo.copy(p).setY(1.05);passeio.pos.set(p.x+Math.sin(giro)*4.6,mistura(2.3,3.6,suave(k)),p.z+Math.cos(giro)*4.6)
   }
  })
  if(q.vez!==vez)return
  passeio.k=0;q.andando=false;q.corpo.anda(0);q.luta=luta;gira(q,luta?1.12:.42,420)
  if(luta)for(const m of monstros.values())if(m.lugar===q.lugar)ruge(m)
 }
 function ruge(m){
  m.corpo.ameaca();toca('asas',{x:m.pos.x,v:.8})
  mov.espera(330).then(()=>{toca('guincho',{x:m.pos.x,v:.8});mov.sacode(.4)
   const b=m.corpo.ponto(1,.5);peca.amb.clarao(mov,b,[.22,1,.62],4,600,.6)})
 }

 // ---------- câmera ----------
 // Uma troca de vista do jogo é um salto. Aqui ela vira um voo curto.
 function viaja(ms){
  de.pos.copy(base.pos);de.quat.copy(base.quat);de.k=0
  const vez=de.vez=(de.vez||0)+1;mov.anima(Math.max(1,ms),k=>{if(de.vez===vez)de.k=k},curva.entraSai)
 }
 // O tabuleiro centraliza olhando de cima. Com corpos em 3D, a vista mais baixa mostra melhor quem está ali.
 function enquadraLuta(lugar){
  const [x,z]=M.spots[lugar];camJogo.position.set(x+.3,PISO+5.2,z+6.9);camJogo.lookAt(x+.0,PISO+.95,z-.1);camJogo.updateMatrixWorld()
 }
 const chega=lugar=>{if(M.spots[lugar])mov.espera(0).then(()=>enquadraLuta(lugar))}
 const mira=new T.Matrix4(),q1=new T.Quaternion(),rola=new T.Quaternion(),PA=new T.Matrix4()
 const olhaPara=(cam,pos,alvo,k,giro=0)=>{cam.position.lerp(pos,k);mira.lookAt(pos,alvo,V(0,1,0));cam.quaternion.slerp(q1.setFromRotationMatrix(mira).multiply(rola.setFromAxisAngle(V(0,0,1),giro)),k)}
 function posiciona(){
  const {camera:c,camB,fx}=peca,cine=fx.cine
  base.pos.copy(camJogo.position);base.quat.copy(camJogo.quaternion)
  if(de.k<1){base.pos.lerpVectors(de.pos,camJogo.position,de.k);base.quat.slerpQuaternions(de.quat,camJogo.quaternion,de.k)}
  c.position.copy(base.pos).setY(base.pos.y-PISO).divideScalar(E);c.quaternion.copy(base.quat)
  if(passeio.k)olhaPara(c,passeio.pos,passeio.alvo,passeio.k)
  if(cine.k)olhaPara(c,cine.pos,cine.alvo,cine.k,cine.rola)
  const f=mov.tremor**2,t=mov.tempo*31
  if(f>0){c.position.add(V(Math.sin(t*1.1)+Math.sin(t*2.3),Math.sin(t*1.7+1),Math.cos(t*1.3)).multiplyScalar(.07*f));c.quaternion.multiply(q1.setFromEuler(new T.Euler(0,0,Math.sin(t*.9)*.014*f)))}
  // Com os painéis na tela, o meio da imagem é o meio do tabuleiro. Sem eles, é o meio da janela.
  c.fov=mistura(ABRE,cine.fov,cine.k)
  c.aspect=medida.rw/medida.rh;c.setViewOffset(medida.rw,medida.rh,-medida.x,-medida.y,medida.w,medida.h);PA.copy(c.projectionMatrix)
  c.aspect=medida.w/medida.h;c.clearViewOffset();c.updateProjectionMatrix()
  for(let i=0;i<16;i++)c.projectionMatrix.elements[i]=mistura(PA.elements[i],c.projectionMatrix.elements[i],cheio)
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateMatrixWorld()
  camB.position.copy(c.position).multiplyScalar(E);camB.position.y+=PISO;camB.quaternion.copy(c.quaternion)
  camB.projectionMatrix.copy(c.projectionMatrix);camB.projectionMatrix.elements[14]*=E;camB.projectionMatrixInverse.copy(camB.projectionMatrix).invert();camB.updateMatrixWorld()
 }

 // ---------- o tabuleiro original ----------
 const vestidos=new WeakSet()
 // Os clarões dos feitiços também acendem os azulejos.
 function veste(m){
  if(vestidos.has(m))return
  vestidos.add(m);if(!m.isMeshStandardMaterial)return
  const u={uLuzPos:peca.comum.uLuzPos,uLuzCor:peca.comum.uLuzCor}
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u)
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFx;').replace('#include <project_vertex>',`#include <project_vertex>\nvFx=((modelMatrix*vec4(transformed,1.)).xyz-vec3(0.,${PISO},0.))/${E};`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFx;'+luzes).replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*min(clarao(vFx),vec3(3.))*1.5;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=>'mesaComClarao';m.needsUpdate=true
 }
 function preparaMesa(){
  if(!tampo)tampo={luzes:mesa.children.filter(o=>o.isLight).map(l=>[l,l.intensity]),fundo:mesa.background.clone()}
  const k=mistura(1,.17,limita(peca.comum.uPenumbra.value))
  for(const [l,i] of tampo.luzes)l.intensity=i*k
  mesa.background.copy(tampo.fundo).multiplyScalar(k)
  noMapa.arruma(mesa)
  mesa.traverse(o=>{if(o.material)Array.isArray(o.material)?o.material.forEach(veste):veste(o.material)})
  // O halo de seleção do jogo rodeia a base antiga. Quem tem corpo em 3D já tem o próprio anel.
  for(const o of mesa.children)if(o.geometry?.type==='RingGeometry'&&Math.abs(o.position.y-.28)<.001&&[...pessoas.values(),...monstros.values()].some(q=>q.pos&&Math.hypot(q.pos.x*E-o.position.x,q.pos.z*E-o.position.z)<1.6))o.visible=false
  // As peças que têm corpo em 3D somem, mas continuam no lugar para o clique.
  const meus=new Map([...pessoas.values(),...monstros.values()].filter(q=>q.corpo).map(q=>[q.quem,q]))
  for(const grupo of mesa.children)if(grupo.isGroup)for(const o of grupo.children){
   const q=meus.get(o.userData.key);if(!q)continue
   o.visible=false
   const erguida=o.position.y>.5
   if(erguida&&!q.monstro&&!q.andando){q.solto=true;q.carta.pos.set(o.position.x/E,.45,o.position.z/E);q.anel.visible=false}
   else{if(q.solto){q.solto=false;q.anel.visible=true;assenta(q,q.pos)}o.position.x=q.pos.x*E;o.position.z=q.pos.z*E;o.userData.destination?.set(o.position.x,.21,o.position.z)}
  }
 }

 // Uma foto do chão do mapa, de cima e sem as peças, para o efeito que arranca pedaços dele.
 let alvoFoto=null
 function fotografa(p,lado){
  alvoFoto??=new T.WebGLRenderTarget(settings.quality==='low'?512:1024,settings.quality==='low'?512:1024,{type:T.HalfFloatType})
  const m=lado*E/2,cam=new T.OrthographicCamera(-m,m,m,-m,.1,30),escondidos=mesa.children.filter(o=>o.visible&&!o.isLight&&!(o.isMesh&&o.geometry.type==='BoxGeometry')&&o!==mesa.children.find(c=>c.isGroup))
  cam.up.set(0,0,-1);cam.position.set(p.x*E,20,p.z*E);cam.lookAt(p.x*E,0,p.z*E);cam.updateMatrixWorld()
  for(const o of escondidos)o.visible=false
  const antes=renderer.getRenderTarget();renderer.setRenderTarget(alvoFoto);renderer.clear();renderer.render(mesa,cam);renderer.setRenderTarget(antes)
  for(const o of escondidos)o.visible=true
  return alvoFoto.texture
 }

 // ---------- quadro ----------
 let forcaChama=0,fagulha=0
 function chamaDaMao(dt){
  const {fx,part,comum}=peca,q=[...pessoas.values()].find(q=>q.corpo?.dados.especial)
  if(fx.cine.ativo)return
  const c=q?.corpo,quer=c?.vivo&&/repouso|conjura/.test(c.clipe)&&!c.u.uForma.value&&q.luta?.62:0
  forcaChama+=(quer-forcaChama)*(1-Math.exp(-dt*6));fx.chama.material.uniforms.uForca.value=forcaChama*(1-comum.uPenumbra.value*.3)
  if(forcaChama<.01)return
  fx.chama.quaternion.copy(peca.camera.quaternion);fx.chama.scale.setScalar(.4+forcaChama*.1)
  fx.chama.position.copy(c.maoD()).add(V(0,.33,.1).applyQuaternion(peca.camera.quaternion).multiplyScalar(fx.chama.scale.x))
  if(mov.tempo>fagulha){fagulha=mov.tempo+.09;part.emite(1,()=>({p:fx.chama.position.clone().add(V(sorteia(.05),0,0)),v:V(sorteia(.12),sorteia(.25,.7),sorteia(.1)),vida:sorteia(.4,.9),tam:sorteia(.008,.02),cor:[.3,1.7,1],tipo:BRILHO,turb:.12}))}
 }
 function passo(real){
  relogio+=real
  const {comum,lente,sol,corpos,esp,estudio}=peca,passou=mov.passo(real),dt=real*mov.velocidade
  comum.uTempo.value=lente.u.uTempo.value=mov.tempo
  for(const c of peca.cartas)c.atualiza(dt)
  sol.passo(dt);corpos.passo(dt)
  for(const q of pessoas.values())q.corpo?.passo(passou)
  esp.passo(passou);peca.mapa.passo();chamaDaMao(dt)
  for(const q of [...pessoas.values(),...monstros.values()])if(q.anel)q.anel.material.opacity=.9*(q.corpo.vivo?1-comum.uPenumbra.value*.6:Math.max(0,1-q.corpo.u.uDissolve.value*1.4))
  mede();posiciona()
  lente.u.uVinheta.value=mistura(.25,1,cheio*(peca.fx.cine.ativo?1:0))
  // Contorno de luz, para os corpos se destacarem da ilustração dos azulejos.
  if(!ocupado){for(const q of pessoas.values())q.corpo?.u.uContra.value.setRGB(.5,.42,.3);for(const q of monstros.values())q.corpo?.u.uContra.value.setRGB(.3,.62,.52)}
  // Luz e sombra acompanham quem está em ação.
  const foco=ocupado?.foco||[...pessoas.values()].find(q=>q.quem==='p'+eu&&q.pos)?.pos||[...monstros.values()].find(q=>q.pos)?.pos
  if(foco){estudio.segue(foco);som.centro=peca.camera.position.x}
 }
 function desenha(){
  if(palco.mudo)return // só nos testes quadro a quadro
  if(!peca){mede();renderer.render(mesa,camJogo);return}
  preparaMesa();peca.lente.render()
 }
 function quadro(agora){
  if(!vivo)return
  pedido=requestAnimationFrame(quadro)
  const d=limita((agora-ultimo)/1000,0,.05);ultimo=agora
  if(document.hidden)return
  passo(d);desenha()
 }
 som.agora=()=>relogio

 // ---------- feitiços ----------
 // Decide se a mensagem é o resultado de um feitiço com efeito. Se for, devolve a cena que o mostra.
 function prepara(m,f,pedido){
  const nome=f&&Object.keys(FEITICOS).find(n=>f.id.includes(n)),t=m.patch?.table
  if(!peca)return null
  if(!nome||!f.pronto||!t||settings.figures==='off')return noMapa.prepara(m,pedido)
  for(const [id,q] of monstros){
   if(!q.dados||q.chegando)continue
   const agora=t.find(c=>c.id===id&&c.spot),dano=agora?(agora.damage||0)-q.dados.dano:q.dados.vida-q.dados.dano
   if(dano<=0)continue
   const autor=pessoas.get(eu);if(!autor?.corpo?.vivo)return noMapa.prepara(m,pedido)
   return solta=>tempestade(nome,autor,q,{dano,mata:!agora,solta})
  }
  return noMapa.prepara(m,pedido)
 }
 const semPaineis=v=>{document.body.classList.toggle('cenaCheia',v);const a=cheio;return mov.anima(v?700:800,k=>cheio=mistura(a,v?1:0,k),suave)}
 // Põe a carta onde ela está na interface: mesma posição e mesmo tamanho na tela.
 function daInterface(carta,nome){
  const el=[...document.querySelectorAll('#tray [data-v]')].find(b=>b.dataset.v===nome)?.querySelector('img')
  const r=el?.getBoundingClientRect(),h=r?.height||90,x=r?r.left+r.width/2:200,y=r?r.top+h/2:medida.h-60,c=peca.camera
  const p=V(x/medida.w*2-1,1-y/medida.h*2,.5).unproject(c).sub(c.position).normalize(),reto=V(0,0,-1).applyQuaternion(c.quaternion)
  // Distância em que a carta tem, na tela, a altura do desenho da mão.
  const d=carta.altura*c.projectionMatrix.elements[5]*medida.h/2/h
  return {pos:p.multiplyScalar(Math.min(d,9)/p.dot(reto)).add(c.position),quat:c.quaternion.clone(),escala:Math.min(1,9/d)}
 }
 async function tempestade(nome,autor,alvo,{dano,mata,solta}){
  const {fx,cena,comum,textura}=peca
  document.querySelector('#modal[open] [data-cmd=close]')?.click()
  ocupado={pessoa:autor.quem,foco:autor.pos.clone().add(alvo.pos).multiplyScalar(.5)}
  const t=await textura(artURL(C.assets[nome].image)),carta=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.5,dados:{nome}})
  peca.cartas.add(carta)
  try{
   carta.semSombra=true;carta.poe({...daInterface(carta,nome),giro:0})
   const pes=autor.pos.clone(),lugar=pes.clone().add(V(-.85,.03,.75)),sai=semPaineis(true)
   toca('pega');carta.auraAlvo=.8;carta.uAura.uCorAura.value.setRGB(.2,1,.62)
   await carta.vai(mov,{pos:lugar.clone().add(V(-.1,1.5,.5)),quat:DEITADA.clone().multiply(q1.clone().setFromEuler(new T.Euler(.7,0,0))),escala:.8},620,curva.entraSai,{arco:.25,dobra:.2})
   await carta.vai(mov,{pos:lugar,quat:DEITADA,escala:.72},240,curva.entra)
   carta.semSombra=false;toca('pousa',{x:lugar.x});await sai
   await fx.tempestadeEspecial(carta,alvo.carta,autor.corpo,autor.carta,{dano,mata,forca:.92,fecha:.4,
    // Na volta ao tabuleiro ela está um passo atrás, fora da coluna.
    aoCortar(){assenta(autor,pes.clone().add(V(-.55,0,.35)))}})
   const volta=semPaineis(false).then(solta)
   if(autor.corpo.vivo)acomoda(autor,900)
   carta.auraAlvo=0
   await Promise.all([volta,carta.vai(mov,{pos:carta.pos.clone().add(V(0,1.2,.3)),escala:.5},520,curva.entra).then(()=>mov.anima(260,k=>carta.u.uDissolve.value=k))])
  }finally{
   document.body.classList.remove('cenaCheia');cheio=0;fx.esconde(false);ocupado=false;peca.cartas.delete(carta);carta.descarta()
  }
 }

 const noMapa=criarMapaDoJogo({C,M,E,noPiso,doLugar,mov,pessoas,monstros,semPaineis,raiz,carregaCarta,gira,
  peca:()=>peca,estado:()=>g,eu:()=>eu,ocupa:v=>ocupado=v,encerra(){document.body.classList.remove('cenaCheia');cheio=0;peca.fx.cine.k=0}})
 const palco={mudo:false,noMapa,som,estado,viaja,chega,prepara,passo,desenha,
  get pronto(){return !!peca},get ocupado(){return !!ocupado},get andando(){return [...pessoas.values()].some(q=>q.andando)},pessoas,monstros,mov,get peca(){return peca},
  fim(){vivo=false;alvoFoto?.dispose();noMapa.fim();cancelAnimationFrame(pedido);api.setRenderProbe(null)}}
 return palco
}
