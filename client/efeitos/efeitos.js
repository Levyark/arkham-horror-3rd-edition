// As coreografias. Este módulo não conhece regras nem interface: recebe cartas já criadas e avisa,
// por funções como aoAcertar, o instante em que o número na tela deve mudar.
import * as T from 'three'
import {DEITADA} from './carta.js'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const gira=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const naBola=(r=1)=>{const v=V(sorteia(),sorteia(),sorteia());return v.normalize().multiplyScalar(r*Math.cbrt(Math.random()))}
export const cores={
 item:[1,.66,.24],feitico:[.62,.3,1],monstro:[.22,1,.62],sangue:[1,.16,.08],fogo:[1,.42,.1],ouro:[1,.74,.34],abismo:[.16,.95,.62]
}
const forte=(c,k)=>c.map(x=>x*k)

export function criarEfeitos({mov,part,amb,camera,lente,numero}){
 // calmo: movimento reduzido. Sem tremor, sem clarão na tela e sem distorção.
 const fx={calmo:false}
 const olha=camera.quaternion
 // Ponto à frente da câmera, em unidades de meia tela.
 fx.diante=(dist,x=0,y=0)=>{
  const h=Math.tan(camera.fov*Math.PI/360)*dist
  return V(x*h*camera.aspect,y*h,-dist).applyQuaternion(olha).add(camera.position)
 }
 fx.tela=p=>{const q=p.clone().project(camera);return new T.Vector2(q.x*.5+.5,q.y*.5+.5)}
 const clareia=(forca,cor=[1,1,1],ms=320)=>{
  if(fx.calmo)return
  const c=lente.uClarao.value
  c.set(...cor,0);mov.anima(ms,k=>c.w=forca*(1-k)**2)
 }
 const desvia=(forca,ms=380)=>fx.calmo?0:mov.anima(ms,k=>lente.uDesvio.value=forca*(1-k)**2)
 const aparece=(u,de,ate,ms,ease)=>mov.anima(ms,k=>u.value=mistura(de,ate,k),ease)

 function estilhaco(p,cor,n,vel,{alto=.6,g=-9,tam=.03,vida=.7}={}){
  part.emite(n,()=>{const v=naBola(1).normalize();v.y=Math.abs(v.y)*alto+.15;return {p:p.clone().add(naBola(.08)),v:v.multiplyScalar(sorteia(.35,1)*vel),vida:sorteia(.4,1)*vida,tam:sorteia(.5,1)*tam,cor:forte(cor,sorteia(1.5,4)),tipo:FAISCA,g,ar:1.6}})
 }
 function poeira(p,larg,alt,n=36,cor=[.17,.15,.125]){
  part.emite(n,i=>{
   const a=i/n*Math.PI*2+sorteia(.2),d=V(Math.cos(a),0,Math.sin(a))
   const k=Math.min(larg/2/Math.max(.01,Math.abs(d.x)),alt/2/Math.max(.01,Math.abs(d.z)))
   return {p:p.clone().addScaledVector(d,k*.9).setY(.06),v:d.multiplyScalar(sorteia(.9,2.6)).setY(sorteia(.1,.7)),vida:sorteia(.6,1.4),tam:sorteia(.16,.38),cor,tipo:FUMACA,ar:3}
  })
 }
 function rastro(carta,cor,{n=3,espalha=.5}={}){
  part.emite(n,()=>{
   const p=V(sorteia(carta.largura/2),sorteia(carta.altura/2),-.03).multiplyScalar(carta.escala).applyQuaternion(carta.raiz.quaternion).add(carta.pos)
   return {p,v:naBola(espalha),vida:sorteia(.35,.95),tam:sorteia(.035,.11),cor:forte(cor,sorteia(.5,1.7)),tipo:BRILHO,g:-.4,ar:1.5,turb:.25}
  })
 }
 // Repete algo em ritmo fixo enquanto uma animação corre, sem depender da taxa de quadros.
 const ritmo=(cada,fn)=>{let prox=mov.tempo;return ()=>{let n=0;while(mov.tempo>=prox&&n++<6){fn();prox+=cada/1000}}}

 fx.comprar=async(carta,{monte,cor=cores.ouro})=>{
  carta.limpa().visivel(true).poe({pos:monte,quat:DEITADA,escala:1,giro:Math.PI}).atualiza(0)
  toca('desliza',{x:monte.x})
  amb.clarao(mov,monte.clone().setY(1),cor,3.2,600,1.1)
  estilhaco(monte.clone().setY(monte.y+.05),cor,14,2.2,{g:-3,tam:.022})
  const solta=ritmo(14,()=>rastro(carta,cor))
  await carta.vai(mov,{pos:monte.clone().add(V(-.25,.9,.25)),giro:Math.PI*.86},190,curva.sai,{dobra:.25,durante:solta})
  await carta.vai(mov,{pos:fx.diante(5.1,.2,.02),quat:olha,escala:1,giro:0},fx.calmo?420:560,curva.entraSai,{arco:.35,dobra:-.42,durante:solta})
  toca('brilho')
  aparece(carta.u.uBorda,1.1,0,620,curva.sai)
  carta.inclinaAlvo.set(-.05,.24)
  await aparece(carta.u.uBrilho,0,1,520,curva.suave)
  carta.u.uBrilho.value=0;carta.inclinaAlvo.set(0,0)
 }

 fx.jogar=async(carta,{destino,tipo='item'})=>{
  const cor=cores[tipo],magia=tipo==='feitico'
  toca(magia?'feitico':'desliza',{x:destino.x})
  carta.auraAlvo=0;carta.inclinaAlvo.set(0,0)
  carta.u.uCorBorda.value.setRGB(...cor)
  let roda
  if(magia){
   roda=amb.runas.pega(V(destino.x,.03,destino.z),3.7,cor,1.25)
   roda.material.uniforms.uAbre.value=0
   aparece(roda.material.uniforms.uAbre,0,1,520,curva.suave)
   const gira0=sorteia(3);mov.anima(1900,k=>{roda.rotation.z=gira0+k*1.6;roda.material.uniforms.uForca.value=1.25*Math.min(1,(1-k)*2.2);if(k===1)roda.visible=false})
   const chama=ritmo(16,()=>part.emite(3,()=>{const a=Math.random()*6.28;return {p:V(destino.x+Math.cos(a)*1.45,.05,destino.z+Math.sin(a)*1.45),v:V(-Math.cos(a)*.5,sorteia(.8,2.4),-Math.sin(a)*.5),vida:sorteia(.5,1),tam:sorteia(.04,.1),cor:forte(cor,2),tipo:BRILHO,ar:.8,turb:.3}}))
   mov.anima(850,chama)
  }
  const solta=ritmo(16,()=>rastro(carta,cor,{n:2}))
  const plano=DEITADA.clone().multiply(gira(.34,-.1,.05))
  await carta.vai(mov,{pos:V(destino.x,magia?2.1:1.75,destino.z+.25),quat:plano,escala:1.12,giro:0},magia?430:300,curva.entraSai,{durante:solta})
  aparece(carta.u.uBorda,0,1.5,170)
  await carta.vai(mov,{pos:carta.pos.clone().add(V(0,.32,.06))},fx.calmo?60:170,curva.sai)
  await carta.vai(mov,{pos:destino,quat:DEITADA,escala:1},fx.calmo?260:135,curva.entra)
  toca('pousa',{x:destino.x});toca('bate',{x:destino.x,v:.45,vel:1.15})
  mov.sacode(.42);mov.congela(55);desvia(.006)
  amb.onda(mov,destino,cor,1.5)
  amb.anel(mov,destino,5.4,forte(cor,1.5),640)
  amb.clarao(mov,V(destino.x,.8,destino.z),cor,4.4,520,1.5)
  poeira(destino,carta.largura,carta.altura)
  part.emite(44,i=>{const a=i/44*6.28+sorteia(.1),d=V(Math.cos(a),0,Math.sin(a));return {p:V(destino.x+d.x*.62,.08,destino.z+d.z*.93),v:d.multiplyScalar(sorteia(1.5,5)).setY(sorteia(.5,3)),vida:sorteia(.35,.8),tam:sorteia(.018,.034),cor:forte(cor,sorteia(2,5)),tipo:FAISCA,g:-8,ar:1.4}})
  aparece(carta.u.uBorda,2.2,0,900,curva.sai)
  if(magia)aparece(carta.u.uClarao,.3,0,260,curva.sai5)
  carta.vai(mov,{pos:destino},220)
  await mov.anima(230,k=>carta.pos.y=destino.y+Math.sin(k*Math.PI)*.07*(1-k))
  carta.pos.copy(destino)
 }

 fx.revelar=async(carta,{monte,destino,cor=cores.monstro})=>{
  const u=carta.u,palco=fx.diante(5.4,0,.1)
  carta.limpa().visivel(true).poe({pos:monte,quat:DEITADA,escala:1,giro:Math.PI})
  u.uCorBorda.value.setRGB(...cor);u.uDestaque.value=1;u.uSombra.value=.55
  toca('desliza',{x:monte.x})
  aparece(amb.penumbra,0,1,650,curva.suave)
  const fumo=ritmo(26,()=>part.emite(2,()=>({p:carta.pos.clone().add(naBola(.6)),v:naBola(.35),vida:sorteia(.8,1.5),tam:sorteia(.3,.6),cor:[.012,.04,.03],tipo:FUMACA,ar:1})))
  aparece(u.uSombra,.55,.97,500)
  await carta.vai(mov,{pos:palco,quat:olha,escala:1.12},720,curva.entraSai,{arco:.3,dobra:.3,durante:fumo})
  // Tensão: a carta treme, a luz vaza por trás e tudo é sugado para dentro.
  toca('carrega')
  const tras=palco.clone().add(V(0,0,-.35).applyQuaternion(olha))
  const raio=amb.raios.pega(tras,1,cor,0);raio.quaternion.copy(olha)
  const suga=ritmo(11,()=>part.emite(2,()=>{
   const a=Math.random()*6.28,r=sorteia(1.6,2.9),p=V(Math.cos(a)*r,Math.sin(a)*r,sorteia(.4)).applyQuaternion(olha).add(palco)
   return {p,v:palco.clone().sub(p).multiplyScalar(1.55),vida:.62,tam:sorteia(.014,.03),cor:forte(cor,sorteia(1.5,3.5)),tipo:FAISCA}
  }))
  const lamp=amb.lampada()
  await mov.anima(fx.calmo?500:1250,k=>{
   const f=k*k
   raio.material.uniforms.uForca.value=f*1.05;raio.scale.setScalar(3+f*4.5)
   u.uBorda.value=f*1.7;suga();fumo()
   lamp.poe(tras,cor,6,f*.5)
   if(!fx.calmo){carta.pos.copy(palco).add(naBola(.035*f));carta.inclina.set(sorteia(.07)*f,sorteia(.1)*f)}
  })
  carta.pos.copy(palco)
  // A virada.
  const voltas=fx.calmo?0:2
  const g0=carta.giro
  toca('corte')
  await mov.anima(fx.calmo?260:430,k=>{
   carta.giro=mistura(g0,-Math.PI*2*voltas,k);carta.escala=1.12+Math.sin(k*Math.PI)*.2
   u.uSombra.value=.97*(1-k);if(k>.7)u.uClarao.value=(k-.7)/.3
  },curva.entraSai)
  carta.giro=0;u.uSombra.value=0
  toca('revela')
  mov.sacode(.6);mov.congela(70);desvia(.012,600);clareia(.4,[.45,1,.75])
  aparece(u.uClarao,1,0,360,curva.sai5);aparece(u.uFoil,2.4,u.uFoil.value,1500,curva.sai);aparece(u.uBrilho,0,1,900,curva.suave)
  part.emite(150,()=>{const v=naBola(1).normalize().multiplyScalar(sorteia(1.5,7.5));return {p:palco.clone().add(naBola(.3)),v,vida:sorteia(.5,1.3),tam:sorteia(.014,.036),cor:forte(cor,sorteia(1.5,5)),tipo:FAISCA,ar:2.6,g:-1.5}})
  part.emite(50,()=>({p:palco.clone().add(naBola(.8)),v:naBola(2),vida:sorteia(.7,1.8),tam:sorteia(.05,.16),cor:forte(cor,sorteia(.6,2)),tipo:BRILHO,ar:1.6,turb:.4}))
  part.emite(24,()=>({p:palco.clone().add(naBola(.5)).add(V(0,0,-.5).applyQuaternion(olha)),v:naBola(2.4),vida:sorteia(1,1.9),tam:sorteia(.5,1),cor:[.02,.075,.055],tipo:FUMACA,ar:2}))
  mov.anima(1500,k=>{raio.material.uniforms.uForca.value=1.5*(1-k)**1.7;raio.scale.setScalar(7.5+k*2);lamp.poe(tras,cor,7,.45*(1-k)**2);if(k===1){raio.visible=false;lamp.apaga()}})
  carta.inclinaAlvo.set(.04,-.3);mov.espera(520).then(()=>carta.inclinaAlvo.set(-.05,.26))
  aparece(u.uBorda,2,.2,900,curva.sai)
  await mov.espera(1350)
  carta.inclinaAlvo.set(0,0)
  aparece(amb.penumbra,1,0,520,curva.suave)
  // Queda na mesa.
  await carta.vai(mov,{pos:destino.clone().add(V(0,2.1,.2)),quat:DEITADA.clone().multiply(gira(.25,0,0)),escala:1.1},340,curva.entraSai)
  await carta.vai(mov,{pos:destino,quat:DEITADA,escala:1},fx.calmo?260:140,curva.entra)
  toca('bate')
  mov.sacode(.62);mov.congela(60);desvia(.007)
  amb.onda(mov,destino,cor,1.8);amb.anel(mov,destino,6.6,forte(cor,1.4),720);amb.clarao(mov,V(destino.x,.8,destino.z),cor,5.5,700,1.5)
  poeira(destino,carta.largura,carta.altura,52,[.07,.12,.1])
  estilhaco(destino.clone().setY(.1),cor,50,5)
  u.uDestaque.value=0
  await aparece(u.uBorda,2,0,650,curva.sai)
 }

 // Onde os golpes acertam: o corpo em 3D, quando existe, ou a própria carta.
 const mirar=alvo=>alvo.corpo3d?.vivo?alvo.corpo3d.ponto(.25):(alvo.casa||alvo.pos).clone()
 function impacto(alvo,p,cor,{forca=.5,n=40,som=.6+forca*.5}={}){
  const u=alvo.u,alto=alvo.corpo3d?.vivo?p.y:0
  u.uFoco.value.copy(alvo.local(p,.15))
  toca('acerta',{x:p.x,v:som})
  mov.sacode(forca);mov.congela(28+forca*70);desvia(forca*.013)
  aparece(u.uGolpe,1,0,360,curva.sai)
  amb.clarao(mov,p.clone().setY(alto+.7),cor,3.8,320,.4+forca*1.8)
  part.emite(2,i=>({p:p.clone().setY(alto+.22),v:V(),vida:.13+i*.05,tam:(.95-i*.55)*(.35+forca),cor:i?[3,2.6,2]:forte(cor,1.5),tipo:BRILHO}))
  estilhaco(p.clone().setY(alto+.15),cor,n,6,{tam:.03})
  part.emite(Math.round(n*.35),()=>({p:p.clone().setY(alto+.15),v:V(sorteia(2.6),sorteia(1,3.6),sorteia(2.6)),vida:sorteia(.6,1.3),tam:sorteia(.03,.075),cor:[.5,.36,.2],tipo:CINZA,g:-7,ar:.8}))
  const dir=V(p.x-alvo.pos.x,0,p.z-alvo.pos.z),casa=alvo.casa||alvo.pos.clone()
  if(!fx.calmo)mov.anima(300,(_,k)=>{
   const f=(1-k)**2
   alvo.pos.copy(casa).add(V(sorteia(.09)*f,Math.sin(k*3.14)*.16*forca,-.16*f*forca*2+sorteia(.05)*f))
   alvo.inclina.set(-.3*f*forca-dir.z*.2*f,dir.x*.35*f)
   if(k===1){alvo.pos.copy(casa);alvo.inclina.set(0,0)}
  })
 }
 const fere=(alvo,dano,desgaste,aoAcertar)=>{
  if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,220,curva.sai)
  numero(mov,'−'+dano,(alvo.corpo3d?.vivo?alvo.corpo3d.ponto(.5,1).add(V(.75,-.35,.3)):(alvo.casa||alvo.pos).clone().add(V(0,.6,.35))),'#ff5236',1+Math.min(.5,dano*.09))
  alvo.corpo3d?.sofre(.4+dano*.2)
  aoAcertar?.()
 }

 const estilos={
  // Armas de fogo: a carta mira, dá coices e solta projéteis.
  async tiros(arma,alvo,op){
   const {tiros=5,chumbo=1,cadencia=92}=op
   toca('revolver-arma',{x:arma.pos.x})
   await mov.espera(120)
   const boca=()=>V(0,arma.altura*.56,.06).applyQuaternion(arma.raiz.quaternion).add(arma.pos)
   const mira=arma.pos.clone()
   for(let i=0;i<tiros;i++){
    const de=boca()
    toca('revolver',{x:de.x})
    amb.clarao(mov,de.clone(),[1,.7,.32],3.6,120,1.5)
    part.emite(2,j=>({p:de.clone(),v:V(),vida:.07+j*.03,tam:j?.3:.75*Math.min(1.5,.8+chumbo*.1),cor:j?[6,5,3.4]:[3.2,1.7,.55],tipo:BRILHO}))
    part.emite(9,()=>({p:de.clone(),v:alvo.pos.clone().sub(de).normalize().multiplyScalar(sorteia(3,8)).add(naBola(2.2)),vida:sorteia(.08,.24),tam:.022,cor:[4,2.4,.9],tipo:FAISCA,ar:3}))
    part.emite(3,()=>({p:de.clone(),v:naBola(.5).add(V(0,.5,-.6)),vida:sorteia(.6,1.1),tam:sorteia(.14,.26),cor:[.16,.15,.14],tipo:FUMACA,ar:1.4}))
    part.emite(1,()=>({p:arma.pos.clone().add(V(.3,.12,-.2)),v:V(sorteia(1.6,2.8),sorteia(2,3),sorteia(.7)),vida:.9,tam:.045,cor:[1.1,.7,.2],tipo:FAISCA,g:-10}))
    for(let j=0;j<chumbo;j++){
     const ate=mirar(alvo).add(V(sorteia(.36),.06,sorteia(.05,.65)*(Math.random()<.5?-1:1)))
     const voo=.085
     part.emite(1,()=>({p:de.clone(),v:ate.clone().sub(de).divideScalar(voo),vida:voo*1.05,tam:.042,cor:[6,4.2,1.8],tipo:FAISCA}))
     mov.espera(voo*1000).then(()=>impacto(alvo,ate,[1,.55,.2],{forca:chumbo>1?.16:.2,n:chumbo>1?16:22}))
    }
    if(!fx.calmo)mov.anima(cadencia*.95,(_,k)=>{const f=(1-k)**2;arma.pos.copy(mira).add(V(0,.05*f,.2*f*(chumbo>1?2:1)));arma.inclina.x=.17*f*(chumbo>1?1.8:1)})
    mov.sacode(chumbo>1?.3:.07)
    await mov.espera(cadencia)
   }
   await mov.espera(70)
  },
  // Golpe corpo a corpo: a carta avança e corta.
  async investida(arma,alvo){
   const fim=mirar(alvo).add(V(0,.55,.85))
   toca('corte')
   const solta=ritmo(9,()=>rastro(arma,cores.ouro,{n:3,espalha:1}))
   await arma.vai(mov,{pos:fim,quat:DEITADA.clone().multiply(gira(-.5,0,.12))},fx.calmo?300:125,curva.entra,{durante:solta})
   const c=amb.cortes.pega(mirar(alvo).add(V(0,.5,0)),2.7,[2.6,1.5,.8],1.5);c.quaternion.copy(olha)
   mov.anima(520,k=>{c.material.uniforms.uK.value=k;if(k===1)c.visible=false})
   impacto(alvo,mirar(alvo).add(V(0,0,.1)),cores.fogo,{forca:.6,n:60})
   await mov.espera(130)
  },
  async feitico(arma,alvo){
   const cor=cores.feitico,topo=arma.pos.clone().add(V(0,1,0)),fim=mirar(alvo);if(!alvo.corpo3d?.vivo)fim.setY(.25)
   const roda=amb.runas.pega(V(arma.pos.x,.03,arma.pos.z),3.3,cor,1.2)
   toca('feitico',{x:arma.pos.x})
   mov.anima(1100,k=>{roda.material.uniforms.uAbre.value=limita(k*3);roda.rotation.z=k*2;roda.material.uniforms.uForca.value=1.2*Math.min(1,(1-k)*3);if(k===1)roda.visible=false})
   const orbe=amb.orbes.pega(topo,.1,cor,1),lamp=amb.lampada();orbe.quaternion.copy(olha)
   const junta=ritmo(10,()=>part.emite(2,()=>{const p=topo.clone().add(naBola(1).normalize().multiplyScalar(sorteia(.7,1.3)));return {p,v:topo.clone().sub(p).multiplyScalar(2.6),vida:.36,tam:sorteia(.015,.028),cor:forte(cor,3),tipo:FAISCA}}))
   await mov.anima(520,k=>{orbe.scale.setScalar(.15+k*1.25);junta();lamp.poe(topo,cor,4,k*1.3)},curva.sai)
   const curvaVoo=new T.QuadraticBezierCurve3(topo,topo.clone().lerp(fim,.45).add(V(topo.x>0?1.2:-1.2,1.6,0)),fim),q=V()
   const cauda=ritmo(7,()=>part.emite(4,()=>({p:q.clone().add(naBola(.16)),v:naBola(.6),vida:sorteia(.25,.75),tam:sorteia(.05,.15),cor:forte(cor,sorteia(.35,1.1)),tipo:BRILHO,turb:.4})))
   toca('lanca',{x:arma.pos.x})
   await mov.anima(330,k=>{curvaVoo.getPoint(k,q);orbe.position.copy(q);cauda();lamp.poe(q,cor,4.5,1.6)},curva.entra)
   orbe.visible=false;lamp.apaga()
   impacto(alvo,fim,cor,{forca:.62,n:80,som:.3});toca('acerta-magia',{x:fim.x})
   amb.anel(mov,fim,5.2,forte(cor,1.7),620);amb.onda(mov,fim,cor,1.6)
   part.emite(40,()=>({p:fim.clone().add(naBola(.3)),v:naBola(3).setY(sorteia(.4,2.4)),vida:sorteia(.5,1.2),tam:sorteia(.06,.18),cor:forte(cor,sorteia(.4,1.1)),tipo:BRILHO,ar:2,turb:.5}))
   await mov.espera(150)
  }
 }
 fx.atacar=async(arma,alvo,{estilo='investida',dano=1,desgaste,aoAcertar,gasta=false,...op}={})=>{
  const casa=arma.pose(),centro=(alvo.casa||alvo.pos)
  alvo.casa=centro.clone()
  const cor=estilo==='feitico'?cores.feitico:cores.fogo
  arma.u.uCorBorda.value.setRGB(...cor)
  aparece(arma.u.uBorda,0,1.3,260)
  toca('pega')
  // Preparo: sobe, recua e aponta o topo da carta para o alvo.
  const mira=Math.atan2(casa.pos.x-centro.x,casa.pos.z-centro.z)
  const quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),mira*.8).multiply(DEITADA).multiply(gira(estilo==='investida'?.45:.1,0,0))
  await arma.vai(mov,{pos:casa.pos.clone().add(V(0,.8,.38)),quat,escala:1.06},300,curva.sai)
  await mov.espera(fx.calmo?40:90)
  // O estilo chama bate() no instante do impacto. Se não chamar, o número salta no fim.
  let bateu=false
  const bate=()=>{if(!bateu){bateu=true;fere(alvo,dano,desgaste,aoAcertar)}}
  await estilos[estilo](arma,alvo,{...op,bate})
  bate()
  aparece(arma.u.uBorda,1.3,0,500)
  if(!gasta)await arma.vai(mov,casa,360,curva.entraSai,{arco:.25})
  else await mov.espera(420)
  arma.inclina.set(0,0)
 }

 // A carta queima a partir do ponto do último golpe.
 fx.derrotar=async(carta,{cor=cores.fogo,ms=1700,cacos=false,rapido=false}={})=>{
  const u=carta.u,corpo=carta.corpo3d
  // O corpo cai primeiro. A carta só queima quando ele já está no chão.
  if(corpo?.vivo){const fim=fx.tomba(carta,{cor,cacos,rapido});if(!rapido)await mov.espera(cacos?500:1500);corpo.fim=fim}
  u.uCorQueima.value.setRGB(cor[0],cor[1]*.86,cor[2]*.7)
  u.uCacos.value=cacos?1:0
  if(!cacos)toca('queima',{x:carta.pos.x})
  const lamp=amb.lampada()
  if(!fx.calmo)mov.anima(ms,k=>{carta.pos.y=(carta.casa||carta.pos).y+k*.4;carta.inclina.set(-k*.12,Math.sin(k*5)*.05)})
  const brasas=cacos?()=>{}:ritmo(12,()=>part.emite(5,()=>{
   // Partículas nascem perto da frente de queima.
   const r=u.uDissolve.value*.95+sorteia(.12),a=Math.random()*6.28
   const x=u.uFoco.value.x+Math.cos(a)*r,y=u.uFoco.value.y+Math.sin(a)*r
   if(x<0||x>1||y<0||y>1)return {p:V(0,-50,0),vida:.01,cor}
   const p=V((x-.5)*carta.largura,(y-.5)*carta.altura,.03).applyQuaternion(carta.raiz.quaternion).add(carta.pos),cinza=Math.random()<.45
   return {p,v:V(sorteia(.5),sorteia(.7,2.3),sorteia(.5)-.3),vida:sorteia(.7,1.8),tam:cinza?sorteia(.03,.075):sorteia(.025,.07),cor:forte(cor,cinza?1:sorteia(1.5,3.6)),tipo:cinza?CINZA:BRILHO,ar:.7,turb:.55}
  }))
  await mov.anima(ms,k=>{u.uDissolve.value=k;brasas();lamp.poe(carta.pos.clone().setY(1),cor,4,Math.sin(Math.min(1,k*1.1)*3.14)*.9)},curva.suave)
  lamp.apaga();carta.visivel(false)
  await corpo?.fim
 }

 fx.horror=async(monstro,vitima,{valor=1,aoPerder,defesa}={})=>{
  if(monstro.corpo3d?.vivo)fx.avanca(monstro,vitima)
  const cor=cores.abismo,casa=monstro.pos.clone(),alvo=vitima.pos.clone(),h=lente.uHorror
  lente.uMexe.value=fx.calmo?0:1
  lente.uCentro.value.copy(fx.tela(alvo))
  toca('horror',{x:-1});toca('sussurros',{x:alvo.x,atraso:.55/mov.velocidade})
  monstro.u.uCorBorda.value.setRGB(...cor)
  aparece(amb.penumbra,0,.72,700,curva.suave)
  monstro.u.uDestaque.value=1;vitima.u.uDestaque.value=1
  mov.anima(900,k=>h.value=k*(fx.calmo?.4:.62),curva.suave)
  aparece(monstro.u.uBorda,0,2,500)
  await mov.anima(620,k=>{monstro.pos.y=casa.y+k*.75;monstro.u.uWarp.value=fx.calmo?0:k*.55},curva.sai)
  // A sombra escorre do monstro até o investigador.
  const caminho=new T.QuadraticBezierCurve3(casa.clone().setY(.25),casa.clone().lerp(alvo,.5).add(V(-.4,.5,-1)),alvo.clone().setY(.2)),q=V()
  const escorre=ritmo(9,()=>{
   part.emite(2,()=>({p:q.clone().add(naBola(.28)),v:naBola(.5),vida:sorteia(.7,1.5),tam:sorteia(.28,.6),cor:[.006,.03,.022],tipo:FUMACA,ar:1}))
   part.emite(2,()=>({p:q.clone().add(naBola(.2)),v:naBola(.8),vida:sorteia(.3,.9),tam:sorteia(.03,.1),cor:forte(cor,sorteia(.6,2)),tipo:BRILHO,turb:.6}))
  })
  await mov.anima(430,k=>{caminho.getPoint(k,q);escorre()},curva.entraSai)
  const poco=amb.pocos.pega(V(alvo.x,.018,alvo.z),4.7,cor,1),t=amb.tentaculos,tu=t.material.uniforms
  t.position.set(alvo.x,0,alvo.z);t.visible=true;tu.uCresce.value=0;tu.uAperta.value=0
  const lamp=amb.lampada()
  mov.sacode(.3);toca('tentaculos',{x:alvo.x})
  amb.onda(mov,alvo,cor,1.6)
  mov.anima(420,k=>{poco.material.uniforms.uK.value=k},curva.sai)
  poeira(alvo,1.8,1.8,30,[.02,.06,.045])
  const goteja=ritmo(20,()=>part.emite(2,()=>{const a=Math.random()*6.28,r=sorteia(.9,1.9);return {p:V(alvo.x+Math.cos(a)*r,.05,alvo.z+Math.sin(a)*r),v:V(0,sorteia(.4,1.6),0),vida:sorteia(.6,1.4),tam:sorteia(.025,.08),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.4}}))
  await mov.anima(820,k=>{tu.uCresce.value=k;lamp.poe(alvo.clone().setY(1),cor,3.6,k*.6);goteja();vitima.pos.y=alvo.y+k*.3},curva.sai)
  if(defesa)await defesa({alvo,tu,h,goteja,lamp,cor,monstro})
  else{
  // O aperto: é aqui que a sanidade cai.
  await mov.anima(260,k=>{tu.uAperta.value=k;h.value=mistura(fx.calmo?.4:.62,fx.calmo?.5:1,k)},curva.entra)
  toca('aperta',{x:alvo.x})
  mov.sacode(.55);mov.congela(60);desvia(.016,700)
  const w=fx.calmo?0:1
  mov.anima(1300,k=>{vitima.u.uWarp.value=w*Math.sin(Math.min(1,k*1.6)*3.14)*1.1;vitima.u.uSemCor.value=1-k*k})
  part.emite(60,()=>({p:alvo.clone().setY(.4).add(naBola(.6)),v:naBola(1).normalize().multiplyScalar(sorteia(1,4)).setY(sorteia(.4,3.4)),vida:sorteia(.5,1.4),tam:sorteia(.04,.13),cor:forte([.32,.62,1],sorteia(.7,2.4)),tipo:BRILHO,ar:1.7,turb:.7}))
  numero(mov,'−'+valor,alvo.clone().add(V(0,1,0)),'#7fc4ff',1.2)
  aoPerder?.()
  await mov.anima(760,()=>{goteja();lamp.poe(alvo.clone().setY(1),cor,3.8,.75)})
  }
  const solta=tu.uCresce.value,aperto=tu.uAperta.value
  const h0=h.value
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave)
  mov.anima(520,k=>{monstro.pos.y=mistura(casa.y+.75,casa.y,k);monstro.u.uWarp.value*=1-k;monstro.u.uBorda.value=2*(1-k)},curva.entraSai).then(()=>{monstro.pos.copy(casa);monstro.u.uWarp.value=0;monstro.u.uDestaque.value=0})
  await mov.anima(780,k=>{tu.uCresce.value=solta*(1-k);tu.uAperta.value=aperto*(1-k);poco.material.uniforms.uK.value=1-k*k;h.value=h0*(1-k);vitima.pos.y=alvo.y+.3*(1-k);lamp.poe(alvo.clone().setY(1),cor,3.6,.7*(1-k))},curva.entraSai)
  vitima.pos.copy(alvo);vitima.u.uDestaque.value=0;vitima.u.uSemCor.value=0;t.visible=poco.visible=false;lamp.apaga()
 }
 // ---------- monstro em 3D ----------
 // Aproxima a câmera por um instante. Só a posição muda, então cartas e partículas continuam de frente.
 fx.foco={p:V(),k:0}
 const aproxima=(p,forca,ms,volta)=>{
  if(fx.calmo)return
  fx.foco.p.copy(p)
  mov.anima(ms,k=>fx.foco.k=forca*k,curva.entraSai).then(()=>mov.espera(volta)).then(()=>mov.anima(900,k=>fx.foco.k=forca*(1-k),curva.entraSai))
 }
 const batida=(corpo,x,v=.5)=>{if(corpo.vivo)toca('asas',{x,v})}
 // A criatura sobe de dentro da ilustração, abre as asas e grita.
 fx.nasce=async(carta,{cor=cores.monstro,vel=1}={})=>{
  const corpo=carta.corpo3d,casa=(carta.casa||carta.pos).clone(),p=casa.clone().add(V(0,.05,-.18)),lamp=amb.lampada()
  const poco=amb.pocos.pega(p,.1,cor,1),k0=poco.material.uniforms.uK;poco.renderOrder=8;k0.value=0
  aparece(amb.penumbra,0,.6,500,curva.suave);carta.u.uDestaque.value=1;carta.u.uCorBorda.value.setRGB(...cor)
  toca('nasce',{x:casa.x});mov.sacode(.2)
  aproxima(casa.clone().add(V(0,1.1,.35)),.34,900/vel,1000/vel)
  const vapor=ritmo(24,()=>part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(.2,.8);return {p:casa.clone().add(V(Math.cos(a)*r,.1,Math.sin(a)*r-.15)),v:V(Math.cos(a)*.5,sorteia(.7,2.2),Math.sin(a)*.5),vida:sorteia(.7,1.5),tam:sorteia(.25,.6),cor:[.012,.05,.036],tipo:FUMACA,ar:1}}))
  const fios=ritmo(12,()=>part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(.3,1);return {p:casa.clone().add(V(Math.cos(a)*r,.08,Math.sin(a)*r-.15)),v:V(-Math.sin(a)*1.2,sorteia(1,3.4),Math.cos(a)*1.2),vida:sorteia(.4,1.1),tam:sorteia(.015,.04),cor:forte(cor,sorteia(1.2,3.4)),tipo:FAISCA,ar:.8}}))
  mov.anima(420,k=>{k0.value=k;poco.scale.setScalar(1.5+k*1.1)},curva.sai)
  let abriu=false,gritou=false
  await corpo.nasce(mov,{vel,ao:k=>{
   lamp.poe(casa.clone().setY(.9),cor,4.4,.75*Math.sin(Math.min(1,k*1.25)*Math.PI))
   if(k<.5){vapor();fios()}
   if(!abriu&&k>.24){abriu=true;toca('asas',{x:casa.x,v:1.1});poeira(casa,2.4,2.4,44,[.05,.09,.075])
    mov.anima(500,q=>{k0.value=1-q;if(q===1){poco.visible=false;poco.renderOrder=0}},curva.entra)}
   if(!gritou&&k>.36){
    gritou=true;toca('guincho',{x:casa.x});mov.sacode(.75);desvia(.012,900);clareia(.12,[.45,1,.75],420)
    const boca=corpo.ponto(1,.5),q=fx.tela(boca),o=lente.uOnda.value
    if(!fx.calmo)for(let i=0;i<3;i++)mov.espera(i*190).then(()=>mov.anima(620,t=>o.set(q.x,q.y,t*.9,.05*(1-t)**1.5),curva.sai))
    amb.onda(mov,casa,cor,1.8);amb.clarao(mov,boca,cor,5,700,.8)
    part.emite(60,()=>{const v=naBola(1).normalize().multiplyScalar(sorteia(2,6));return {p:boca.clone(),v,vida:sorteia(.4,1),tam:sorteia(.014,.03),cor:forte(cor,sorteia(1.5,4)),tipo:FAISCA,ar:2.4}})
   }
  }})
  lamp.apaga()
  aparece(amb.penumbra,amb.penumbra.value,0,600,curva.suave);aparece(carta.u.uDestaque,1,0,600)
 }
 // O bote do ataque: recua, abre a mandíbula e golpeia no instante em que a sombra parte.
 fx.avanca=(monstro,vitima)=>{
  const corpo=monstro.corpo3d,x=monstro.pos.x
  corpo.ataca(mov,vitima.pos);toca('guincho',{x,v:.6,vel:1.18});batida(corpo,x,.8)
  mov.espera(corpo.dados.golpe*1000).then(()=>{
   if(!corpo.vivo)return
   toca('garras',{x});mov.sacode(.4)
   const p=corpo.ponto(.9,.6),c=amb.cortes.pega(p,2.1,[.9,2.4,1.5],1.1);c.quaternion.copy(olha)
   mov.anima(460,k=>{c.material.uniforms.uK.value=k;if(k===1)c.visible=false})
  })
 }
 // A morte: cai sobre a carta e se desfaz, em brasa ou em cinza.
 fx.tomba=async(carta,{cor,cacos,rapido})=>{
  const corpo=carta.corpo3d,casa=(carta.casa||carta.pos).clone(),x=casa.x
  if(!rapido){
   toca('agonia',{x})
   mov.espera(1250).then(()=>{toca('bate',{x,v:.8,vel:.85});mov.sacode(.5);poeira(casa,2.8,2.2,46,[.1,.09,.08])})
  }
  const morre=corpo.morre(mov,{cor,rapido,cinza:cacos})
  const inicio=mov.tempo+(rapido?0:cacos?.7:1.45)
  const brasas=ritmo(12,()=>part.emite(4,()=>{const cinza=cacos||Math.random()<.4;return {p:casa.clone().add(V(sorteia(1.5),sorteia(.1,.9),sorteia(.8)-.2)),v:V(sorteia(.4),sorteia(.6,2),sorteia(.4)-.2),vida:sorteia(.7,1.7),tam:sorteia(.02,.06),cor:cacos?[.1,.08,.065]:forte(cor,cinza?1:sorteia(1.5,3.4)),tipo:cinza?CINZA:BRILHO,ar:.7,turb:.55}}))
  let vivo=true;morre.then(()=>vivo=false)
  const roda=()=>vivo&&mov.anima(200,()=>{if(vivo&&mov.tempo>inicio)brasas()}).then(roda);roda()
  await morre
 }
 // ---------- investigador em 3D ----------
 // Chega perto do investigador, de frente. Devolve como voltar.
 const chega=(eu,corpo,k,ms,alto=.95)=>{
  if(fx.calmo)return ()=>{}
  const c=fx.cine;c.pos.copy(eu).add(V(1,3.5,4.7));c.alvo.copy(eu).add(V(.25,alto,.2));c.fov=36;c.rola=0
  const anda=q=>{c.k=k*q;if(corpo)corpo.ergue=corpo.dados.ergue*(1-.5*q)}
  mov.anima(ms,anda,curva.entraSai)
  return (volta=1000)=>mov.anima(volta,q=>anda(1-q),curva.entraSai)
 }
 // O monstro ataca o investigador: garras, sangue e a reação do corpo.
 fx.fere=async(monstro,vitima,corpo,{aoAcertar,dano=1,fatal=false}={})=>{
  const eu=vitima.pos.clone(),peito=()=>corpo?.vivo?corpo.pingente():eu.clone().add(V(0,.5,.3))
  const vem=monstro?.corpo3d?.vivo
  if(vem){fx.avanca(monstro,vitima);await mov.espera(monstro.corpo3d.dados.golpe*1000+40)}
  else{toca('corte',{x:eu.x});await mov.espera(140)}
  const p=peito(),c=amb.cortes.pega(p.clone().add(V(0,.1,.2)),2.3,[2.4,.5,.3],1.5);c.quaternion.copy(olha)
  mov.anima(480,k=>{c.material.uniforms.uK.value=k;if(k===1)c.visible=false})
  toca('garras',{x:eu.x});toca('acerta',{x:eu.x});if(!fatal)toca(corpo?.dados.voz?.dor||'dor',{x:eu.x})
  mov.sacode(.55);mov.congela(60);desvia(.008);clareia(.1,[1,.2,.12],260)
  aparece(vitima.u.uGolpe,1,0,420,curva.sai)
  if(!fatal)corpo?.reage('dano',{passa:.05})
  amb.clarao(mov,p,cores.sangue,3.4,380,1)
  part.emite(46,()=>{const v=naBola(1).normalize();return {p:p.clone().add(naBola(.12)),v:v.multiplyScalar(sorteia(1,4.5)).add(V(-1,1.4,.6)),vida:sorteia(.4,1),tam:sorteia(.012,.034),cor:[sorteia(.5,1.2),.02,.03],tipo:FAISCA,g:-9,ar:1.2}})
  numero(mov,'−'+dano,p.clone().add(V(.5,.7,.3)),'#ff5236',1.25);aoAcertar?.()
  await mov.espera(fatal?120:950)
 }
 // Sanidade zero: o mundo fecha em volta dela, os sussurros vencem e ela ri de joelhos.
 fx.enlouquece=async(vitima,corpo)=>{
  const h=lente.uHorror,eu=vitima.pos.clone(),cor=cores.abismo,lamp=amb.lampada()
  lente.uMexe.value=fx.calmo?0:1;vitima.u.uDestaque.value=1
  toca('loucura',{x:eu.x});toca('sussurros',{x:eu.x})
  aparece(amb.penumbra,amb.penumbra.value,.86,900,curva.suave)
  const volta=chega(eu,corpo,.9,1500);let foi=false
  const poco=amb.pocos.pega(V(eu.x,.018,eu.z),4.4,cor,1);mov.anima(900,k=>poco.material.uniforms.uK.value=k,curva.sai)
  corpo.reage('loucura',{mesmo:true})
  const fumaca=ritmo(40,()=>{part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(.6,1.5);return {p:V(eu.x+Math.cos(a)*r,.1,eu.z+Math.sin(a)*r),v:V(-Math.sin(a)*.7,sorteia(.4,1.5),Math.cos(a)*.7),vida:sorteia(.9,1.8),tam:sorteia(.25,.55),cor:[.006,.03,.024],tipo:FUMACA,ar:.8}})
   part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(.4,1.4);return {p:V(eu.x+Math.cos(a)*r,sorteia(.1,1.6),eu.z+Math.sin(a)*r),v:V(-Math.sin(a)*1.5,sorteia(.2,.9),Math.cos(a)*1.5),vida:sorteia(.5,1.2),tam:sorteia(.014,.04),cor:forte([.4,.7,1.1],sorteia(.7,2)),tipo:BRILHO,turb:.6}})})
  let riu=false,riso
  await mov.anima(6900,(_,k)=>{
   fumaca();const t=k*6.9
   lente.uCentro.value.copy(fx.tela(corpo.cabeca()));h.value=(fx.calmo?.35:.8)*curva.suave(limita(t/1.6))*(.86+.14*Math.sin(t*5.2))
   corpo.u.uContra.value.setRGB(.12,.55,.5).multiplyScalar(limita(t)*.6);lamp.poe(eu.clone().add(V(.6,1.5,1.2)),[.4,.85,1],3.2,.13*limita(t)+.04*Math.sin(t*13))
   if(!foi&&t>6.1){foi=true;volta(1700)}
   if(!riu&&t>4){riu=true;riso=toca(corpo.dados.voz?.riso||'riso',{x:eu.x})}
  })
  // Ela volta a si para a demonstração continuar.
  riso?.para(900)
  corpo.reage('repouso',{passa:.9,mesmo:true})
  const h0=h.value,c=corpo.u.uContra.value
  aparece(amb.penumbra,.86,0,1000,curva.suave)
  await mov.anima(1000,k=>{h.value=h0*(1-k);c.setRGB(.07,.33,.3).multiplyScalar(1-k);poco.material.uniforms.uK.value=1-k;lamp.poe(eu.clone().add(V(.6,1.5,1.2)),[.4,.85,1],3.2,.13*(1-k))})
  poco.visible=false;lamp.apaga();vitima.u.uDestaque.value=0
 }
 // Vida zero: ela cai, a cor vai embora e o corpo se desfaz em luz.
 fx.morre=async(vitima,corpo)=>{
  const eu=vitima.pos.clone(),lamp=amb.lampada()
  toca(corpo?.dados.voz?.morte||'morte',{x:eu.x});vitima.u.uDestaque.value=1
  aparece(amb.penumbra,amb.penumbra.value,.72,1300,curva.suave)
  if(!corpo?.vivo){await aparece(vitima.u.uSemCor,0,1,1400,curva.suave);await mov.espera(900)}
  else{
   corpo.reage('morte',{passa:.08,mesmo:true})
   const volta=chega(eu.clone().add(V(0,0,corpo.dados.tomba||0)),corpo,.8,1700,.55);mov.espera(4900).then(()=>volta(1500))
   mov.espera(1050).then(()=>{toca('pousa',{x:eu.x,v:.9});poeira(eu.clone().add(V(0,0,.5)),1,.7,14)})
   mov.espera(2250).then(()=>{toca('bate',{x:eu.x,v:.6,vel:.8});mov.sacode(.28);poeira(eu.clone().add(V(0,0,.4)),1.9,.9,26)})
   aparece(vitima.u.uSemCor,0,1,3000,curva.suave)
   await mov.anima(3900,(_,k)=>lamp.poe(eu.clone().add(V(-.6,2.2,.4)),[.6,.75,1],3.6,.3*curva.suave(limita(k*2))))
   // A alma se solta em fagulhas claras.
   const alma=ritmo(16,()=>part.emite(3,()=>({p:corpo.pingente().add(V(sorteia(.8),sorteia(.1),sorteia(.3))),v:V(sorteia(.25),sorteia(.5,1.7),sorteia(.2)),vida:sorteia(1,2.2),tam:sorteia(.014,.045),cor:forte([.55,.95,.85],sorteia(.8,2.4)),tipo:BRILHO,turb:.35})))
   let vivo=true;const roda=()=>vivo&&mov.anima(200,alma).then(roda);roda()
   await corpo.desfaz(mov,1700);vivo=false
  }
  aparece(amb.penumbra,.72,0,800,curva.suave)
  await mov.anima(700,k=>{lamp.poe(eu.clone().add(V(-.6,2.2,.4)),[.6,.75,1],3.6,.3*(1-k));vitima.u.uSemCor.value=1-k})
  lamp.apaga();vitima.u.uDestaque.value=0
 }
 // Peças usadas pelas coreografias de cada carta.
 fx.estilos=estilos
 fx.pecas={V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,rastro,ritmo,impacto,fere,olha,chega}
 return fx
}
