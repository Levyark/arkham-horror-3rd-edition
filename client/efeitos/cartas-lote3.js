// Terceiro lote de cartas com efeito próprio.
// Pistola Automática e Derringer entram como estilos de fx.atacar. As demais: fx.chave, fx.cigarreira, fx.manto, fx.colete, fx.alquimia e fx.intervencao.
// Os resultados dos dados chegam prontos, em valores. Aqui eles só são mostrados.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA,PETALA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2
const TAM=.46 // lado do dado

export function criarLote3({fx,mov,part,amb,obj,obj3,sol,esp,cena,camera,numero}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,impacto,olha,conjura,choque,fumo,clarao,centroDe,chega,naTela,peDe,peitoDe,maoDe,investe}=fx.pecas
 const {dados}=obj3,Y=V(0,1,0),OURO=[1,.7,.25]
 // Aproxima a câmera de um ponto da mesa, sem tirar o resto de vista. Devolve como voltar.
 function perto(p,k=.5,ms=900){
  if(fx.calmo)return ()=>{}
  const c=fx.cine;c.alvo.copy(p).add(V(0,.35,.1));c.pos.copy(p).add(V(0,4.9,3.3));c.fov=36;c.rola=0
  if(camera.aspect<1)k=Math.min(.9,k*1.5)
  mov.anima(ms,q=>c.k=k*q,curva.entraSai)
  return (volta=900)=>mov.anima(volta,q=>c.k=k*(1-q),curva.entraSai)
 }

 // ---------- dados ----------
 // A menor face que conta como sucesso. Bênçãos e maldições mudam este número.
 fx.sucesso=5
 // O quanto o centro do dado precisa subir para nenhuma quina entrar na mesa.
 const eixoX=V(),eixoY=V(),eixoZ=V(),quina=q=>{const m=new T.Matrix4().makeRotationFromQuaternion(q);m.extractBasis(eixoX,eixoY,eixoZ);return TAM*(.33*(Math.abs(eixoX.y)+Math.abs(eixoY.y)+Math.abs(eixoZ.y))+.17)}
 // Mais de seis dados viram duas filas.
 const fila=(n,centro,passo=.68)=>{const c=n>6?Math.ceil(n/2):n;return Array.from({length:n},(_,i)=>{const l=i<c?0:1,j=i-l*c,m=l?n-c:c;return centro.clone().add(V((j-(m-1)/2)*passo,TAM/2,(i%2?.1:-.06)+(n>6?(l?.34:-.3):0)))})}
 // Cada dado gira o tanto que anda, quica e para com a face pedida para cima.
 async function rola(valores,{de,lugares,osso=[1,1,1],ini=0}){
  toca('dados-rola',{x:lugares[0].x})
  const lista=valores.map((v,i)=>{
   const m=dados[ini+i],u=m.u;m.visible=true;m.scale.setScalar(TAM);m.position.set(0,-9,0);for(const k of ['uAcende','uApaga','uSome','uBrilha'])u[k].value=0;u.uOsso.value.setRGB(...osso)
   return {m,u,v,p:lugares[i].clone(),q:dados.face(v,sorteia(.4))}
  })
  await Promise.all(lista.map(async(d,i)=>{
   await mov.espera(i*85)
   const p0=de.clone().add(naBola(.18)),rumo=d.p.clone().sub(p0).setY(0),L=rumo.length();rumo.normalize()
   const eixo=V(rumo.z,0,-rumo.x),g=new T.Quaternion(),h0=p0.y-TAM/2;let toques=0
   await mov.anima(fx.calmo?620:980,(_,k)=>{
    const e=1-(1-k)**2.3;d.m.quaternion.copy(d.q).premultiply(g.setFromAxisAngle(eixo,-(1-e)*L/(TAM*.5)))
    const s=k<.3?h0*(1-(k/.3)**2)+.25*Math.sin(k/.3*Math.PI):k<.58?.44*Math.sin((k-.3)/.28*Math.PI):k<.78?.15*Math.sin((k-.58)/.2*Math.PI):0
    d.m.position.lerpVectors(p0,d.p,e).setY(quina(d.m.quaternion)+s)
    if(toques<3&&k>[.3,.58,.78][toques])toca('dado',{x:d.p.x,v:[1,.6,.35][toques++]})
   })
   d.m.position.copy(d.p)
  }))
  return lista
 }
 function acende(d,cor=OURO,forca=1){
  d.u.uLuz.value.setRGB(...cor);toca('dado-brilha',{x:d.p.x})
  mov.anima(520,(_,k)=>d.u.uAcende.value=forca*(k<.25?k/.25*2:2-(k-.25)/.75))
  amb.anel(mov,d.p,1.7,forte(cor,.8),520,.8)
  part.emite(14,()=>({p:d.m.position.clone().add(V(sorteia(.2),.2,sorteia(.2))),v:V(sorteia(.5),sorteia(.6,1.9),sorteia(.5)),vida:sorteia(.5,1.1),tam:sorteia(.012,.035),cor:forte(cor,sorteia(1,3)),tipo:BRILHO,turb:.3}))
 }
 const escurece=(d,v=1)=>aparece(d.u.uApaga,d.u.uApaga.value,v,320)
 const conta=async(lista,cor)=>{for(const d of lista)if(d.v>=fx.sucesso){acende(d,cor);await mov.espera(170)}else escurece(d)}
 const recolhe=lista=>Promise.all(lista.map(d=>{d.u.uCor.value.setRGB(1,.75,.4);return aparece(d.u.uSome,0,1,460).then(()=>{d.m.visible=false;d.u.uAcende.value=d.u.uApaga.value=0})}))
 const sucessos=n=>n+(n===1?' sucesso':' sucessos')
 const total=lista=>lista.filter(d=>d.v>=fx.sucesso).length
 // Vira o dado no ar até outra face.
 async function vira(d,v,{alto=.7,voltas=2,ms=620,fim}={}){
  const q0=d.m.quaternion.clone(),q1=dados.face(v,sorteia(.4)),p0=d.m.position.clone(),eixo=V(sorteia(),sorteia(.4),sorteia()).normalize(),g=new T.Quaternion();d.v=v
  await mov.anima(ms,(_,k)=>{d.m.quaternion.slerpQuaternions(q0,q1,curva.suave(k)).premultiply(g.setFromAxisAngle(eixo,VOLTA*voltas*curva.sai(k)));d.m.position.lerpVectors(p0,d.p,k).setY(mistura(p0.y,0,k)+quina(d.m.quaternion)*k+alto*Math.sin(k*Math.PI))})
  d.m.position.copy(d.p);d.m.quaternion.copy(q1);toca('dado',{x:d.p.x});fim?.()
 }

 Object.assign(fx.pecas,{perto,fila,rola,acende,escurece,conta,recolhe,vira,sucessos,total,quina,TAM})

 // A arma aponta para o alvo com o lado direito virado para quem olha. deita mostra um pouco do alto dela.
 const bx=V(),by=V(),bz=V(),base=new T.Matrix4()
 function aponta(obj,alvo,deita=.35){
  by.subVectors(alvo,obj.position).normalize();bz.subVectors(camera.position,obj.position).normalize();bz.addScaledVector(by,-bz.dot(by)).normalize();bx.crossVectors(by,bz)
  obj.quaternion.setFromRotationMatrix(base.makeBasis(bx,by,bz)).multiply(gira(0,deita,0))
 }
 const tracante=(de,ate,voo,tam=.04)=>part.emite(1,()=>({p:de.clone(),v:ate.clone().sub(de).divideScalar(voo),vida:voo*1.05,tam,cor:[6,4.2,1.8],tipo:FAISCA}))
 const capsula=(p,v,tam,cor=[.78,.5,.17])=>sol.solta('capsula',{p,v,tam,cor,vida:2.8,gira:20,quica:.45,aoBater:c=>toca('capsula',{x:c.p.x,v:.8})})

 // ---------- Pistola Automática .45 ----------
 // Sai da carta, o ferrolho corre, três tiros pesados e o ferrolho trava aberto. O carregador vazio cai.
 fx.estilos.automatica=async(arma,alvo,{bate,tiros=3})=>{
  const p=obj3.pistola,u=p.u,x=arma.pos.x,alto=mirar(alvo),E=1.85,lugar=naTela(arma.pos,.1,.45,1.05),mag=p.carregador;let coice=0,treme=0
  p.visible=true;u.uSome.value=0;u.uBrilha.value=.8;u.uCor.value.setRGB(1,.7,.35);p.recua(0);mag.visible=true;mag.position.set(0,0,0);mag.rotation.z=0
  const poe=()=>{p.position.copy(lugar);aponta(p,alto);p.position.addScaledVector(by,-.3*coice).add(V(0,.1*coice,0));p.quaternion.multiply(gira(treme*.12,0,.5*coice))}
  toca('pistola-saca',{x});const de=arma.pos.clone()
  await mov.anima(fx.calmo?380:460,k=>{poe();p.position.lerpVectors(de,lugar,k);p.scale.setScalar(E*mistura(.35,1,k));if(!fx.calmo)p.quaternion.multiply(gira(0,(1-k)*-2.6,(1-k)*.9));u.uBrilha.value=.8*(1-k)},curva.sai)
  toca('pistola-ferrolho',{x})
  await mov.anima(170,k=>{p.recua(k);coice=-.12*k;poe()},curva.sai);await mov.espera(70)
  await mov.anima(65,k=>{p.recua(1-k);coice=-.12*(1-k);poe()},curva.entra)
  await mov.espera(fx.calmo?60:190)
  const lado=()=>V(0,0,1).applyQuaternion(p.quaternion),cima=()=>V(-1,0,0).applyQuaternion(p.quaternion)
  for(let i=0;i<tiros;i++){
   const fim=i===tiros-1,k=fim?1.5:1,ate=alto.clone().add([V(-.24,.05,.2),V(.2,.05,.05),V(-.02,.1,-.2)][i%3]);poe();p.updateMatrixWorld(true)
   const b=p.boca(),j=p.janela()
   toca('pistola',{x,v:fim?1.1:.95});clarao(b,alvo,1.5*k);clareia(.07*k,[1,.8,.5],130);tracante(b,ate,.06);fumo(b,5,[.18,.17,.16],{r:.08,tam:.3,vida:1});mov.sacode(.24*k)
   capsula(j,lado().multiplyScalar(sorteia(1,1.8)).addScaledVector(cima(),sorteia(1.2,2)).add(V(sorteia(.4),1.6,0)),.16)
   mov.espera(60).then(()=>{alvo.fura(mov,ate,.062*k);impacto(alvo,ate,[1,.55,.2],{forca:.36*k,n:26,som:.65});if(fim){bate();mov.congela(60);choque(ate,.035,480)}})
   const ms=fim?430:235
   await mov.anima(ms,(_,t)=>{coice=(1-t)**2.2*Math.min(1,t*16)*(fx.calmo?.25:.85*k);treme=Math.sin(t*30)*(1-t)*.4;const s=t*ms;p.recua(s<38?s/38:fim?1:limita(1-(s-60)/60));poe()})
  }
  // Travou aberta: acabou a munição.
  toca('pistola-trava',{x});const fumaca=ritmo(34,()=>{p.updateMatrixWorld(true);fumo(p.boca(),1,[.2,.19,.18],{r:.03,sobe:1.5,tam:.22,vida:1.2});fumo(p.janela(),1,[.15,.145,.14],{r:.03,sobe:1.1,tam:.16,vida:.9})})
  await mov.anima(260,()=>{fumaca();poe()})
  toca('pistola-solta',{x});mov.espera(330).then(()=>toca('carregador',{x}))
  await mov.anima(430,(_,k)=>{const s=k*k*330+k*40;mag.position.set(s*.96,-s*.28,0);mag.rotation.z=.5*k*k;fumaca();if(k>.92)mag.visible=false;poe()})
  part.emite(18,()=>({p:p.position.clone().add(naBola(.6)),v:V(sorteia(.2),sorteia(.3,1),0),vida:sorteia(.4,1),tam:sorteia(.014,.035),cor:[1.6,1,.5],tipo:BRILHO,turb:.3}))
  await aparece(u.uSome,0,1,380);p.visible=false;p.recua(0)
 }

 // ---------- Derringer .41 ----------
 // Falta um ponto no dado. O tiro acerta o dado, que vira para o sucesso, e ricocheteia no monstro.
 fx.estilos.derringer=async(arma,alvo,{bate,valores=[2,4,1],qual=1})=>{
  const g=obj3.derringer,u=g.u,x=arma.pos.x,alto=mirar(alvo),E=1.25,centro=V(-2.05,0,-1.1);let coice=0
  const volta=perto(centro.clone().lerp(alto.clone().setY(0),.4),.42,900)
  const ds=await rola(valores,{de:arma.pos.clone(),lugares:fila(valores.length,centro)}),d=ds[qual]
  for(const o of ds)if(o!==d)escurece(o)
  await mov.espera(fx.calmo?100:260)
  // Ela estava escondida embaixo da carta.
  const de=arma.pos.clone().add(V(0,-.12,0)),lugar=naTela(arma.pos,.75,.2,.7);g.visible=true;g.abre(0);u.uSome.value=0;u.uBrilha.value=0
  const poe=()=>{g.position.copy(lugar);aponta(g,d.p,.3);g.position.addScaledVector(by,-.22*coice).add(V(0,.08*coice,0));g.quaternion.multiply(gira(0,0,.75*coice))}
  toca('derringer-saca',{x})
  await mov.anima(400,k=>{poe();g.position.lerpVectors(de,lugar,k);g.scale.setScalar(E*mistura(.5,1,k));if(!fx.calmo)g.quaternion.multiply(gira(0,0,VOLTA*(k-1)))},curva.sai)
  toca('derringer-arma',{x});await mov.espera(fx.calmo?80:260)
  poe();g.updateMatrixWorld(true);const b=g.boca(),bate1=d.p.clone().add(V(0,.05,0))
  toca('derringer',{x});clarao(b,alvo,1.05);clareia(.06,[1,.8,.5],120);mov.sacode(.25);fumo(b,8,[.2,.19,.18],{r:.1,tam:.34,vida:1.3})
  tracante(b,bate1,.055);mov.anima(520,(_,k)=>{coice=(1-k)**2*Math.min(1,k*14)*(fx.calmo?.3:1);poe()})
  await mov.espera(55)
  // O dado salta, e a bala segue para o monstro.
  toca('ricochete',{x:d.p.x});estilhaco(bate1,[1,.75,.4],34,4.4,{tam:.022});mov.congela(70);choque(bate1,.02,360);amb.clarao(mov,bate1.clone().setY(.6),[1,.7,.35],2.6,260,1)
  part.emite(12,()=>({p:bate1.clone(),v:naBola(2.4).add(V(0,1.6,0)),vida:sorteia(.5,1.1),tam:sorteia(.014,.03),cor:[.75,.66,.48],tipo:CINZA,g:-8}))
  tracante(bate1,alto,.075,.045)
  const pulo=vira(d,valores[qual]+1,{alto:1.15,voltas:3,ms:760,fim(){acende(d);numero(mov,'+1',d.p.clone().add(V(0,.6,.1)),'#ffd98a',1.05)}})
  await mov.espera(80)
  alvo.fura(mov,alto,.07);impacto(alvo,alto,[1,.55,.2],{forca:.6,n:44,som:.8});bate()
  await pulo;await mov.espera(300)
  // Os dois canos basculam e soltam as cápsulas.
  toca('derringer-abre',{x})
  await mov.anima(240,k=>{g.abre(k);poe()},curva.passa);g.updateMatrixWorld(true)
  for(let i=0;i<2;i++)capsula(g.position.clone().add(V(sorteia(.06),.05,0)),V(sorteia(.7),sorteia(.7,1.4),sorteia(.3,.9)),.13)
  volta(900);await mov.espera(340);recolhe(ds)
  await aparece(u.uSome,0,1,360);g.visible=false;g.abre(0)
 }

 // ---------- Chave Prateada ----------
 // A chave entra na mesa e gira. Um portão para outro céu se abre embaixo dos dados que falharam, e eles caem de novo.
 fx.chave=async(carta,{valores=[1,5,3,2],novos=[6,5,5,6],aoRerrolar}={})=>{
  const cor=[.5,.72,1.15],centro=V(-1.75,0,-1),c=obj3.chave,cu=c.u,p=obj3.portao,pu=p.material.uniforms,desfaz=await conjura(carta,cor)
  carta.u.uDestaque.value=1;const volta=perto(centro,.55,1000);aparece(amb.penumbra,0,.45,900,curva.suave)
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro,.7)});await conta(ds,cor)
  const falhas=ds.filter(d=>d.v<fx.sucesso)
  await mov.espera(200)
  // A chave deixa a carta e fica de pé sobre a fechadura.
  const fura=centro.clone().add(V(0,0,.62)),alta=fura.clone().add(V(0,1.75,0)),de=carta.pos.clone(),E=1.25,emPe=gira(-.5,.35,0),lamp=amb.lampada()
  c.visible=true;cu.uSome.value=0;cu.uCor.value.setRGB(...cor);cu.uBrilha.value=.7;toca('chave-surge',{x:de.x})
  p.position.set(fura.x,.021,fura.z);p.visible=true;p.scale.setScalar(1.35);pu.uCor.value.setRGB(...cor);pu.uForca.value=0;pu.uAbre.value=0;pu.uFenda.value=1;pu.uGira.value=0
  const pinga=ritmo(18,()=>part.emite(2,()=>({p:c.position.clone().add(naBola(.45)),v:V(sorteia(.2),sorteia(-.5,.3),sorteia(.2)),vida:sorteia(.4,1),tam:sorteia(.012,.03),cor:forte([.8,.95,1.2],sorteia(.8,2.4)),tipo:BRILHO,turb:.2})))
  await mov.anima(fx.calmo?500:760,k=>{c.position.lerpVectors(de,alta,k).add(V(0,Math.sin(k*Math.PI)*.6,0));c.quaternion.copy(olha).slerp(emPe,k);if(!fx.calmo)c.quaternion.multiply(gira(0,VOLTA*(1-k),0));c.scale.setScalar(E*mistura(.4,1,k));pinga();pu.uForca.value=k;lamp.poe(alta,cor,3.6,.35*k)},curva.entraSai)
  await mov.anima(260,k=>c.position.lerpVectors(alta,fura.clone().add(V(0,.62,0)),k),curva.entra)
  toca('chave-entra',{x:fura.x});mov.sacode(.15);estilhaco(fura.clone().setY(.06),cor,16,2,{tam:.016,g:-4})
  await mov.espera(140);toca('chave-gira',{x:fura.x})
  // Meia-volta, com um dente de cada vez.
  let dente=0;await mov.anima(fx.calmo?420:640,(_,k)=>{const n=Math.min(3,Math.floor(k*4)),t=k*4-n,a=(n+curva.passa(limita(t*2)))/4*Math.PI;c.quaternion.copy(emPe).multiply(gira(0,a,0));pu.uGira.value=a*.5;if(n>dente){dente=n;mov.sacode(.06)}})
  // O portão se abre e a chave sobe com ele.
  toca('portao-abre',{x:centro.x});mov.sacode(.4);choque(centro,.04,760);clareia(.1,[.7,.85,1],300);amb.onda(mov,centro,cor,1.6);amb.anel(mov,centro,5,forte(cor,1),720)
  const q0=c.quaternion.clone(),p0=c.position.clone(),longe=centro.clone().add(V(1.55,1.25,-.55)),q1=olha.clone().multiply(gira(0,-.4,-.45))
  mov.anima(820,k=>{c.position.lerpVectors(p0,longe,k);c.quaternion.slerpQuaternions(q0,q1,k)},curva.entraSai)
  // Os dados perdem o peso. Os que falharam giram depressa, os outros só flutuam.
  const poses=ds.map((d,i)=>({d,p:d.m.position.clone(),q:d.m.quaternion.clone(),eixo:V(sorteia(),sorteia(),sorteia()).normalize(),gira:falhas.includes(d),fase:i*1.7})),g=new T.Quaternion()
  const estrelas=ritmo(12,()=>part.emite(3,()=>{const a=sorteia(3.15),r=sorteia(.3,1.4);return {p:V(centro.x+Math.cos(a)*r,.04,centro.z+Math.sin(a)*r*.9),v:V(-Math.sin(a)*.8,sorteia(.6,2.2),Math.cos(a)*.8),vida:sorteia(.6,1.4),tam:sorteia(.012,.04),cor:forte(Math.random()<.3?[1,.7,1.2]:cor,sorteia(.8,2.8)),tipo:BRILHO,turb:.25}}))
  for(const d of falhas){d.u.uLuz.value.setRGB(.6,.5,1.2);escurece(d,0)}
  await mov.anima(fx.calmo?1400:2050,(_,k)=>{
   const abre=curva.sai(limita(k*2.6))
   p.position.lerpVectors(V(fura.x,.021,fura.z),V(centro.x,.021,centro.z),abre);p.scale.setScalar(mistura(1.35,4.3,abre));pu.uAbre.value=Math.max(.001,abre);pu.uGira.value=Math.PI/2+k*1.6;estrelas()
   lamp.poe(centro.clone().setY(.5),cor,4,.4+.2*Math.sin(mov.tempo*7))
   for(const o of poses){const s=curva.suave(limita(k*2.2)),m=o.d.m;m.position.copy(o.p).add(V(0,s*(o.gira?.85:.45)+Math.sin(mov.tempo*2.4+o.fase)*.05*s,0));if(o.gira){m.quaternion.copy(o.q).premultiply(g.setFromAxisAngle(o.eixo,k*k*(fx.calmo?5:26)));o.d.u.uAcende.value=.35*s;m.position.x+=Math.sin(k*9+o.fase)*.12*s;m.position.z+=Math.cos(k*9+o.fase)*.1*s}}
  })
  // Fecha de uma vez, e os dados caem com outra face.
  toca('portao-fecha',{x:centro.x})
  mov.anima(300,k=>{pu.uAbre.value=Math.max(.001,1-k);lamp.poe(centro.clone().setY(.5),cor,4,.5*(1-k))},curva.entra).then(()=>{mov.sacode(.35);amb.anel(mov,centro,4.4,forte(cor,1.1),560);estilhaco(centro.clone().setY(.05),cor,40,3.6,{tam:.02,g:-5});mov.anima(420,k=>pu.uForca.value=1-k).then(()=>p.visible=false)})
  await mov.espera(210)
  await Promise.all(poses.map(async(o,i)=>{
   if(o.gira){await mov.espera(i*70);return vira(o.d,novos[ds.indexOf(o.d)],{alto:.5,voltas:1.4,ms:520})}
   const a=o.d.m.position.clone();await mov.anima(260,k=>o.d.m.position.lerpVectors(a,o.d.p,k),curva.entra);toca('dado',{x:o.d.p.x,v:.6})
  }))
  for(const d of falhas)d.u.uAcende.value=0
  await conta(falhas,cor);numero(mov,sucessos(total(ds)),centro.clone().add(V(0,1.1,.1)),'#cfe2ff',1.25);aoRerrolar?.(ds.map(d=>d.v))
  await mov.espera(850)
  volta(900);recolhe(ds);aparece(amb.penumbra,.45,0,900,curva.suave);toca('chave-surge',{x:de.x,v:.5,vel:1.2})
  const p2=c.position.clone(),fim=carta.pos.clone()
  await mov.anima(520,k=>{c.position.lerpVectors(p2,fim,k).add(V(0,Math.sin(k*Math.PI)*.4,0));c.scale.setScalar(E*(1-.65*k));cu.uSome.value=limita(k*2-1)},curva.entraSai)
  c.visible=false;lamp.apaga();carta.u.uDestaque.value=0
  await desfaz()
 }

 // ---------- Cigarreira da Sorte ----------
 // Um cigarro se acende sozinho. A fumaça desce até o dado, dá uma volta nele e o empurra um ponto.
 fx.cigarreira=async(carta,{valores=[3,4,1],qual=1,aoSomar}={})=>{
  const c=obj3.cigarreira,u=c.u,ci=obj3.cigarro,cu=ci.u,f=obj3.fios[0],fu=f.material.uniforms,centro=V(-2,0,-1.1),casa=carta.pose(),x=casa.pos.x,cor=[1,.72,.3]
  carta.u.uDestaque.value=1;toca('pega',{x});await carta.vai(mov,{pos:casa.pos.clone().add(V(0,.25,0)),escala:1.04},240,curva.sai);carta.u.uCorBorda.value.setRGB(...cor);aparece(carta.u.uBorda,0,.6,300)
  aparece(amb.penumbra,0,.4,900,curva.suave);const volta=perto(centro.clone().lerp(casa.pos,.3),.5,1000)
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro)}),d=ds[qual]
  for(const o of ds)if(o!==d)escurece(o)
  await mov.espera(160)
  const de=carta.pos.clone(),lugar=naTela(casa.pos.clone().setY(.4),.05,.75,.9),E=1.05,q1=olha.clone().multiply(gira(-.25,.28,-.08));let k0=0
  c.visible=true;c.abre(0);u.uSome.value=0;u.uBrilha.value=0;c.estrela.value=0;toca('cigarreira-pega',{x})
  const boia=()=>{c.position.copy(lugar).add(V(0,Math.sin(mov.tempo*1.9)*.03,0))}
  await mov.anima(460,k=>{boia();c.position.lerpVectors(de,c.position,k);c.quaternion.copy(carta.raiz.quaternion).slerp(q1,k);if(!fx.calmo)c.quaternion.multiply(gira(0,VOLTA*(1-k)*-.5,0));c.scale.setScalar(E*mistura(.5,1,k))},curva.sai)
  toca('cigarreira-abre',{x});await mov.anima(300,k=>{c.abre(k);boia()},curva.passa)
  // Um cigarro sobe da fileira e vira de lado.
  const ce0=()=>V(.18,.05,.12).multiplyScalar(E).applyQuaternion(c.quaternion).add(c.position),alto=naTela(lugar,-.55,.72,.55),cq0=c.quaternion.clone(),cq1=olha.clone().multiply(gira(0,0,.95)),ponta=()=>V(0,.36,0).applyMatrix4(ci.matrixWorld)
  ci.visible=true;cu.uSome.value=0;cu.uBrasa.value=0;ci.scale.setScalar(E)
  await mov.anima(420,k=>{ci.position.lerpVectors(ce0(),alto,k);ci.quaternion.slerpQuaternions(cq0,cq1,k);boia()},curva.entraSai)
  toca('cigarreira-abre',{x,vel:.9,v:.8});mov.anima(190,k=>c.abre(1-k),curva.entra)
  await mov.espera(150);ci.updateMatrixWorld(true);const fogo=ponta(),lamp=amb.lampada()
  toca('isqueiro',{x});part.emite(16,()=>({p:fogo.clone(),v:naBola(1.4).add(V(0,.6,0)),vida:sorteia(.12,.4),tam:sorteia(.012,.028),cor:[5,2.6,.8],tipo:FAISCA,g:-3}));part.emite(3,()=>({p:fogo.clone(),v:V(0,.2,0),vida:.32,tam:.22,cor:[2.6,1.2,.3],tipo:BRILHO}))
  await mov.anima(320,k=>{cu.uBrasa.value=k*1.4;lamp.poe(fogo,[1,.5,.2],2.6,.55*k);boia()})
  // A fumaça: sai da brasa, faz uma curva e termina em espiral em volta do dado.
  toca('fumaca',{x:d.p.x});const alvo=d.p.clone(),meio=fogo.clone().lerp(alvo,.45).add(V(.25,.95,.25)),via=new T.CubicBezierCurve3(fogo.clone(),fogo.clone().add(V(-.1,.9,0)),meio,alvo.clone().add(V(.38,.35,0)))
  f.visible=true;fu.uLuz.value=0;fu.uCor.value.setRGB(.62,.58,.52);fu.uForca.value=1;fu.uAte.value=0;fu.uDe.value=0;let ergue=0
  const caminho=(k,p)=>{
   if(k<.62){via.getPoint(k/.62,p);const s=k/.62;p.x+=Math.sin(s*9-mov.tempo*2)*.09*s*(1-s)*4*.6;p.y+=Math.sin(s*7-mov.tempo*1.6)*.05*s}
   else{const s=(k-.62)/.38,a=s*VOLTA*2.2,r=.38+.03*Math.sin(mov.tempo*4+s*9);p.set(alvo.x+Math.cos(a)*r,alvo.y+ergue+.33-.55*s,alvo.z+Math.sin(a)*r)}
  }
  const largo=k=>k<.62?.1+.3*Math.sin(k/.62*Math.PI*.8):.26*(1-.4*(k-.62)/.38)
  const roda=()=>{f.segue(caminho,largo,camera.position);boia();cu.uBrasa.value=1.1+.4*Math.sin(mov.tempo*5)}
  await mov.anima(fx.calmo?900:1250,k=>{fu.uAte.value=k*1.14;roda()},curva.suave)
  // Ela aperta, ergue e vira o dado.
  toca('sorte',{x:d.p.x});c.estrela.value=0;d.u.uCor.value.setRGB(...cor)
  const q0=d.m.quaternion.clone(),qf=dados.face(valores[qual]+1,.12),h=.55
  await mov.anima(520,k=>{ergue=h*k;d.m.position.copy(d.p).add(V(0,ergue,0));c.estrela.value=k;d.u.uBrilha.value=.6*k;roda()},curva.suave)
  await mov.anima(fx.calmo?420:620,(_,k)=>{d.m.quaternion.slerpQuaternions(q0,qf,curva.passa(k));roda()});d.v=valores[qual]+1
  amb.clarao(mov,c.position.clone().add(V(0,.3,.5)),cor,3,520,.7);part.emite(22,()=>({p:c.position.clone().add(naBola(.45)),v:naBola(1.2).add(V(0,.7,0)),vida:sorteia(.5,1.2),tam:sorteia(.014,.04),cor:forte(cor,sorteia(1,3)),tipo:BRILHO,ar:1}))
  await mov.anima(230,k=>{ergue=h*(1-k);d.m.position.copy(d.p).add(V(0,ergue,0));roda()},curva.entra)
  toca('dado',{x:d.p.x});d.m.position.copy(d.p);mov.sacode(.18);poeira(d.p.clone().setY(0),.5,.5,14,[.2,.185,.16]);acende(d);d.u.uBrilha.value=0;numero(mov,'+1',d.p.clone().add(V(0,.6,.1)),'#ffd98a',1.2);aoSomar?.(ds.map(d=>d.v))
  mov.anima(900,k=>{fu.uForca.value=1-k;fu.uDe.value=k*.6;roda()}).then(()=>f.visible=false)
  await mov.espera(720)
  // O cigarro vira cinza e a cigarreira volta para a carta.
  ci.updateMatrixWorld(true);cu.uCor.value.setRGB(1,.35,.08);const cinza=ritmo(16,()=>part.emite(2,()=>({p:V(0,sorteia(.35),0).applyMatrix4(ci.matrixWorld),v:V(sorteia(.4),sorteia(-.2,.6),sorteia(.3)),vida:sorteia(.6,1.3),tam:sorteia(.014,.035),cor:[.16,.15,.14],tipo:CINZA,g:-.8,ar:1,turb:.4})))
  volta(900);recolhe(ds);aparece(amb.penumbra,.4,0,900,curva.suave)
  mov.anima(520,k=>{cu.uSome.value=k;cinza();lamp.poe(fogo,[1,.5,.2],2.6,.55*(1-k))}).then(()=>{ci.visible=false;lamp.apaga()})
  const p0=c.position.clone(),s0=c.quaternion.clone()
  await mov.anima(480,k=>{c.position.lerpVectors(p0,carta.pos,k);c.quaternion.copy(s0).slerp(carta.raiz.quaternion,k);c.scale.setScalar(E*(1-.45*k));u.uSome.value=limita(k*2.4-1.4);c.estrela.value=1-k},curva.entraSai)
  c.visible=false;aparece(carta.u.uBorda,.6,0,300);await mov.espera(60);await carta.vai(mov,casa,260,curva.entraSai);toca('pousa',{x,v:.5});carta.u.uDestaque.value=0
 }

 // ---------- Manto Esfarrapado ----------
 // O manto amarelo cobre o investigador, que vira sombra dentro do capuz. O monstro fareja, não vê ninguém e volta.
 fx.manto=async(carta,monstro,vitima,corpo,{aoIgnorar}={})=>{
  const cor=[1,.56,.07],m=obj3.manto,u=m.u,vivo=corpo?.vivo,eu=vitima.pos.clone(),pe=peDe(vitima,corpo),casa=centroDe(monstro),desfaz=await conjura(carta,cor);monstro.casa=casa.clone()
  carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,1000,curva.suave)
  const volta=vivo?chega(eu,corpo,camera.aspect<1?.93:.45,1100,1.05):()=>{}
  // O círculo vermelho da ilustração gira atrás da figura.
  const roda=amb.runas.pega(naTela(eu.clone().setY(0),0,1.25,-1.1),3.9,[1.3,.12,.05],0),r=roda.material.uniforms;roda.quaternion.copy(olha);r.uAbre.value=0
  if(vivo){corpo.pose.add(m);m.position.set(0,0,0);m.quaternion.identity();m.scale.setScalar(1)}
  else{cena.add(m);m.position.copy(eu).add(V(0,.05,.45));m.quaternion.copy(gira(-.56,0,0)).multiply(gira(0,.35,0));m.scale.setScalar(1.36)}
  toca('manto-voa',{x:eu.x});m.visible=true;u.uFarrapo.value=1;u.uVento.value=1.4;u.uSobe.value=1;u.uCor.value.setRGB(...cor)
  const alvo=pe.clone().setY(1.1),trapos=ritmo(10,()=>part.emite(3,()=>{const p=carta.pos.clone().add(naBola(.45)),vida=sorteia(.6,1);return {p,v:alvo.clone().add(naBola(.5)).sub(p).divideScalar(vida).add(V(0,1.1*vida,sorteia(.7))),vida,tam:sorteia(.05,.13),cor:[sorteia(.35,.85),sorteia(.16,.4),.02],tipo:PETALA,g:-2.2,turb:.3}}))
  await mov.anima(420,()=>trapos())
  mov.espera(620).then(()=>toca('manto-veste',{x:eu.x}))
  await mov.anima(fx.calmo?900:1250,(_,k)=>{if(k<.55)trapos();u.uFarrapo.value=1-curva.suave(limita(k*1.25));u.uSobe.value=1-curva.sai(k);u.uVento.value=mistura(1.4,.12,curva.sai(k));r.uAbre.value=k*1.1;r.uForca.value=k*.6;roda.rotateZ(.008)})
  // Some a pessoa, fica o manto.
  toca('manto-some',{x:eu.x});const cu=corpo?.u,tom=cu?.uCorForma.value.clone();if(vivo)cu.uCorForma.value.setRGB(.7,.16,.03)
  const poeira1=ritmo(22,()=>part.emite(2,()=>({p:pe.clone().add(V(sorteia(.6),sorteia(.1,2),sorteia(.3))),v:V(sorteia(.25),sorteia(.2,.9),sorteia(.2)),vida:sorteia(.7,1.5),tam:sorteia(.012,.032),cor:forte(cor,sorteia(.5,1.8)),tipo:BRILHO,turb:.35})))
  const gira1=k=>{roda.rotateZ(.008);poeira1()}
  await mov.anima(620,k=>{if(vivo)cu.uForma.value=.97*k;vitima.u.uSombra.value=.82*k;gira1()},curva.suave)
  volta(900)
  // O monstro chega perto, vira de um lado para o outro e desiste.
  const c3=monstro.corpo3d,m3=c3?.vivo,d=eu.clone().sub(casa).setY(0).multiplyScalar(m3?.24:.42),andou=k=>monstro.pos.copy(casa).addScaledVector(d,k)
  toca('perdido',{x:casa.x});if(m3)toca('asas',{x:casa.x})
  await mov.anima(760,k=>{andou(k);monstro.pos.y=casa.y+.25*k;gira1()},curva.entraSai)
  toca('fareja',{x:mistura(casa.x,eu.x,.5)})
  await mov.anima(fx.calmo?900:1700,(_,k)=>{gira1();const s=Math.sin(k*VOLTA*1.5)*(1-k*.35);if(!fx.calmo){monstro.inclina.set(-.1*Math.sin(k*Math.PI),s*.42);monstro.pos.x=casa.x+d.x+s*.14}u.uVento.value=.12+.5*Math.max(0,Math.sin(k*VOLTA*1.5-.6))*.5})
  numero(mov,'Ignorou',monstro.pos.clone().add(V(-.1,.95,.9)),'#ffd76a',1.15);aoIgnorar?.()
  const p0=monstro.pos.clone(),i0=monstro.inclina.clone();if(m3)toca('asas',{x:casa.x})
  await mov.anima(780,k=>{monstro.pos.lerpVectors(p0,casa,k);monstro.inclina.set(i0.x*(1-k),i0.y*(1-k));gira1()},curva.entraSai)
  // O manto se desfaz em farrapos e devolve quem estava ali.
  toca('manto-voa',{x:eu.x,v:.75,vel:.88});corpo?.reage('alivio')
  const solta=ritmo(12,()=>part.emite(3,()=>({p:pe.clone().add(V(sorteia(.7),sorteia(.2,2.1),sorteia(.4))),v:V(sorteia(.2,1.6),sorteia(.5,1.8),sorteia(.6)),vida:sorteia(.8,1.7),tam:sorteia(.04,.11),cor:[sorteia(.35,.85),sorteia(.16,.4),.02],tipo:PETALA,g:-.5,ar:.6,turb:.5})))
  aparece(amb.penumbra,.62,0,1100,curva.suave)
  await mov.anima(980,(_,k)=>{solta();u.uFarrapo.value=k;u.uVento.value=.12+1.1*k;u.uSobe.value=.7*k*k;if(vivo)cu.uForma.value=.97*(1-curva.suave(k));vitima.u.uSombra.value=.82*(1-k);r.uForca.value=.6*(1-k);roda.rotateZ(.008)})
  m.visible=roda.visible=false;roda.rotation.set(-Math.PI/2,0,0);cena.add(m);if(vivo){cu.uForma.value=0;cu.uCorForma.value.copy(tom)}monstro.inclina.set(0,0)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=0
  await desfaz()
 }

 // ---------- Colete à Prova de Balas ----------
 // O colete se fecha no peito e recebe as garras. Um dos danos fica no caminho, o outro rasga a carta.
 fx.colete=async(carta,monstro,vitima,corpo,{dano=2,evita=1,aoEvitar,aoSofrer}={})=>{
  const cor=[.55,.72,1],c=obj3.colete,u=c.u,vivo=corpo?.vivo,eu=vitima.pos.clone(),casa=carta.pose(),x=casa.pos.x
  carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.4,800,curva.suave)
  toca('pega',{x});carta.u.uCorBorda.value.setRGB(...cor);aparece(carta.u.uBorda,0,.6,300);await carta.vai(mov,{pos:casa.pos.clone().add(V(0,.3,0)),escala:1.05},260,curva.sai)
  const volta=vivo?chega(eu,corpo,camera.aspect<1?.93:.6,1000,1.1):()=>{}
  cena.add(c);c.visible=true;u.uVeste.value=1;u.uRasgo.value=u.uGolpe.value=u.uSome.value=0;u.uCor.value.setRGB(...cor)
  // Onde o colete deve ficar: no corpo, ou de pé sobre o retrato.
  const fimP=V(),fimQ=new T.Quaternion(),fimE=V(),solto={p:eu.clone(),q:gira(-.62,.3,0),e:2.3}
  const veste=()=>{if(vivo){corpo.pose.updateWorldMatrix(true,false);corpo.pose.matrixWorld.decompose(fimP,fimQ,fimE)}else{fimQ.copy(solto.q);fimE.setScalar(solto.e);fimP.set(0,-1.16*solto.e,0).applyQuaternion(fimQ).add(eu).add(V(0,.95,.35))}}
  const de=carta.pos.clone(),meioLocal=V(0,1.16,0),q0=olha.clone().multiply(gira(0,-.9,.2)),centroF=V()
  toca('colete-voa',{x})
  await mov.anima(fx.calmo?620:880,(k,t)=>{
   veste();const e=mistura(.7,fimE.x,k)*(1+.14*Math.sin(t*Math.PI)),s=limita(t*3.2);c.scale.setScalar(e*curva.sai(s));c.quaternion.copy(q0).slerp(fimQ,curva.suave(limita(t*1.3)));if(!fx.calmo)c.quaternion.multiply(gira(0,VOLTA*(1-curva.sai(t)),0))
   // O meio do colete viaja em arco da carta ao peito.
   centroF.copy(meioLocal).multiplyScalar(fimE.x).applyQuaternion(fimQ).add(fimP);const p=de.clone().lerp(centroF,k).add(V(0,Math.sin(t*Math.PI)*.8,.35*Math.sin(t*Math.PI)));c.position.copy(meioLocal).multiplyScalar(-c.scale.x).applyQuaternion(c.quaternion).add(p)
  },curva.entraSai)
  veste();c.position.copy(fimP);c.quaternion.copy(fimQ);c.scale.copy(fimE);if(vivo){corpo.peitoral.updateWorldMatrix(true,false);corpo.peitoral.attach(c)}
  toca('colete-veste',{x:eu.x});const peito=()=>vivo?peitoDe(vitima,corpo):eu.clone().add(V(0,1,.5))
  part.emite(20,()=>({p:peito().add(naBola(.35)),v:naBola(.8),vida:sorteia(.3,.8),tam:sorteia(.012,.03),cor:forte(cor,sorteia(.8,2)),tipo:BRILHO}));corpo?.reage('gesto')
  await mov.espera(fx.calmo?200:430)
  await investe(monstro,vitima)
  // As garras rasgam o pano e param nas placas.
  const f=centroDe(monstro).sub(eu).setY(0).normalize(),p=peito().addScaledVector(f,.12).add(V(0,-.05,.16))
  toca('colete-rasga',{x:eu.x});toca('garras',{x:eu.x,v:.8});mov.sacode(.6);mov.congela(80);choque(p,.035,480);desvia(.008);clareia(.08,[.8,.9,1],180)
  mov.anima(170,k=>u.uRasgo.value=k,curva.sai).then(()=>mov.anima(1200,k=>u.uRasgo.value=1+k*2.4));mov.anima(520,(_,k)=>u.uGolpe.value=Math.exp(-k*5)*Math.cos(k*16))
  if(vivo&&!fx.calmo)mov.anima(460,(_,k)=>vitima.pos.copy(eu).add(V(-.24*Math.sin(k*Math.PI)*(1-k)*1.6,0,0))).then(()=>vitima.pos.copy(eu))
  amb.clarao(mov,p,[1,.85,.6],3,320,.8)
  part.emite(60,()=>({p:p.clone().add(naBola(.2)),v:V(f.x*2,1.2,f.z*1.6).add(naBola(3)),vida:sorteia(.2,.65),tam:sorteia(.012,.03),cor:[sorteia(3,5.4),sorteia(1.8,3),.9],tipo:FAISCA,g:-8,ar:1}))
  // Tufos de algodão do forro.
  part.emite(26,()=>({p:p.clone().add(naBola(.18)),v:V(f.x*.9,.9,f.z*.6).add(naBola(1.3)),vida:sorteia(1,2.2),tam:sorteia(.035,.085),cor:[.62,.6,.56],tipo:PETALA,g:-1.4,ar:1.4,turb:.5}))
  for(let i=0;i<5;i++)sol.solta('caco',{p:p.clone(),v:V(f.x*1.4,1.9,f.z).add(naBola(1.2)),tam:sorteia(.05,.12),cor:[.32,.34,.4],vida:sorteia(1.2,2),gira:14,quica:.4,aoBater:o=>toca('capsula',{x:o.p.x,v:.4,vel:.7})})
  if(!vivo)monstro.corpo3d?.sofre?.(.3)
  numero(mov,evita+(evita>1?' evitados':' evitado'),p.clone().add(camera.aspect<1?V(.35,1.25,.3):V(1.2,1,.3)),'#c4dcff',camera.aspect<1?.8:1.2);aoEvitar?.()
  await mov.espera(520)
  // O que passou fica na carta, não no investigador.
  const resta=dano-evita
  if(resta>0){volta(700);await mov.espera(fx.calmo?60:420);toca('acerta',{x});aparece(carta.u.uGolpe,1,0,420,curva.sai);mov.sacode(.18);carta.u.uFoco.value.set(.55,.68);aparece(carta.u.uDano,carta.u.uDano.value,Math.min(1.6,carta.u.uDano.value+.35),260);numero(mov,'−'+resta,carta.pos.clone().add(V(0,.6,-.3)),'#ff7a5a',1.1);aoSofrer?.(resta);await mov.espera(560)}else volta(900)
  toca('colete-voa',{x:eu.x,v:.6,vel:1.15});aparece(amb.penumbra,.4,0,800,curva.suave);corpo?.reage('alivio')
  await aparece(u.uSome,0,1,620);c.visible=false;cena.add(c);u.uRasgo.value=0
  aparece(carta.u.uBorda,.6,0,300);await carta.vai(mov,casa,280,curva.entraSai);toca('pousa',{x,v:.6})
  carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=0
 }

 // ---------- Processo Alquímico ----------
 // Cada sucesso alimenta o círculo. A panela de prata se parte em luz e volta como dinheiro.
 fx.alquimia=async(carta,vitima,corpo,{valores=[5,2,6],aoReceber}={})=>{
  const cor=[.72,.45,1.15],centro=V(-1.8,0,-1.05),p=obj3.panela,u=p.u,desfaz=await conjura(carta,cor),lamp=amb.lampada(),ganhos=Math.min(obj3.moedas.length,valores.filter(v=>v>=fx.sucesso).length)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,1000,curva.suave);corpo?.reage('conjura');const volta=perto(centro.clone().add(V(0,.4,0)),.5,1100)
  const roda=amb.runas.pega(centro.clone().setY(.028),3.5,[.8,.7,1.15],0),r=roda.material.uniforms;r.uAbre.value=0;toca('giz',{x:centro.x})
  await mov.anima(820,k=>{r.uAbre.value=k*1.1;r.uForca.value=.85*Math.min(1,k*2);const a=(k-.5)*VOLTA;part.emite(2,()=>({p:centro.clone().add(V(-Math.cos(a)*1.62,.05,Math.sin(a)*1.62)),v:V(sorteia(.3),sorteia(.2,.8),sorteia(.3)),vida:sorteia(.3,.8),tam:sorteia(.014,.04),cor:[1.6,1.5,1.8],tipo:BRILHO}))},curva.suave)
  // A panela aparece no meio.
  p.visible=true;p.position.copy(centro).setY(.03);p.scale.setScalar(1.25);u.uQuebra.value=0;u.uCor.value.setRGB(1,.9,1.3);u.uBrilha.value=0;toca('panela',{x:centro.x})
  mov.anima(520,k=>{u.uSome.value=1-k;p.rotation.y=.6-k*.3;lamp.poe(centro.clone().setY(1.6),cor,4,.5*k)})
  const pontos=valores.map((_,i)=>{const a=Math.PI/2+(i-(valores.length-1)/2)*1.35;return centro.clone().add(V(-Math.cos(a)*1.28,TAM/2,Math.sin(a)*1.12))})
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:pontos}),q=V()
  for(const d of ds){
   if(d.v<fx.sucesso){escurece(d);continue}
   acende(d,[.85,.55,1.3]);const de=d.p.clone().setY(.45),ate=centro.clone().setY(.65),via=new T.QuadraticBezierCurve3(de,de.clone().lerp(ate,.5).add(V(0,.9,0)),ate)
   toca('energia',{x:centro.x,v:.6});const corre=ritmo(6,()=>part.emite(4,()=>({p:q.clone().add(naBola(.06)),v:naBola(.4),vida:sorteia(.25,.6),tam:sorteia(.02,.07),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO})))
   await mov.anima(360,k=>{via.getPoint(k,q);corre()},curva.entraSai)
   u.uBrilha.value=1.4;mov.anima(420,k=>u.uBrilha.value=1.4-1.1*k);amb.anel(mov,centro,3.2,forte(cor,.9),460);mov.sacode(.14);estilhaco(ate,cor,14,2.4,{tam:.018,g:-4})
  }
  if(ganhos){
   // Ferve, treme e se desfaz de cima para baixo.
   toca('alquimia',{x:centro.x});const sobe=ritmo(9,()=>part.emite(4,()=>{const a=sorteia(3.15),R=sorteia(.1,.55);return {p:centro.clone().add(V(Math.cos(a)*R,sorteia(.3,1),Math.sin(a)*R)),v:V(-Math.sin(a)*1.4,sorteia(1.2,3.4),Math.cos(a)*1.4),vida:sorteia(.5,1.2),tam:sorteia(.014,.05),cor:forte(Math.random()<.35?[1.1,1,1.2]:cor,sorteia(.7,2.4)),tipo:Math.random()<.4?FAISCA:BRILHO,ar:.8}}))
   await mov.anima(420,k=>{if(!fx.calmo)p.position.set(centro.x+sorteia(.018)*k,.03,centro.z+sorteia(.018)*k);u.uBrilha.value=.3+.7*k;sobe()})
   const raios=amb.raios.pega(centro.clone().setY(1.9),2.6,[.9,.75,1.2],0);raios.quaternion.copy(olha);let solto=false
   await mov.anima(fx.calmo?1300:1850,(_,k)=>{u.uQuebra.value=k;sobe();raios.material.uniforms.uForca.value=curva.suave(limita(k*1.6))*.95;raios.scale.setScalar(2.6+k*1.2);lamp.poe(centro.clone().setY(1.7),cor,4.6,.5+.8*k);r.uForca.value=.85+.6*k;roda.rotation.z+=.012;if(k>.2&&!solto){solto=true;toca('panela-quebra',{x:centro.x});mov.sacode(.3)}})
   p.visible=false;toca('alquimia-fim',{x:centro.x});clareia(.18,[.9,.8,1],340);choque(centro.clone().setY(1.7),.04,620);mov.sacode(.35);amb.onda(mov,centro,cor,1.8)
   mov.anima(620,k=>{raios.material.uniforms.uForca.value=.95*(1-k);if(k===1)raios.visible=false})
   // Uma moeda por sucesso: cai, quica e gira de pé até deitar.
   const g=new T.Quaternion(),mo=obj3.moedas.slice(0,ganhos).map((m,i)=>({m,p:centro.clone().add(V((i-(ganhos-1)/2)*.62,.035,.1*(i%2?1:-1))),rumo:sorteia(.3)}))
   await Promise.all(mo.map(async({m,p,rumo},i)=>{
    await mov.espera(i*230);const e=m.u;m.visible=true;m.scale.setScalar(.62);e.uSome.value=0;e.uAcende.value=1.2;let n=0
    await mov.anima(fx.calmo?800:1250,(_,k)=>{
     const y=k<.34?2.1*(1-(k/.34)**2):k<.56?.38*Math.sin((k-.34)/.22*Math.PI):0,z=limita((k-.56)/.44),incl=k<.56?1.2+k*14:.62*(1-z)**1.4,a=k<.56?k*9:30*(1-(1-z)**2)
     m.quaternion.setFromAxisAngle(V(Math.cos(a),0,Math.sin(a)),incl).multiply(g.setFromAxisAngle(Y,rumo));m.position.copy(p).setY(p.y+y+(k<.56?.16:.3*Math.sin(incl)));e.uAcende.value=1.2*(1-k)+.12
     if(n<2&&k>[.34,.56][n]){toca('moeda',{x:p.x,v:n++?.6:1});if(n===1)estilhaco(p.clone().setY(.08),[1,.75,.35],10,1.8,{tam:.014})}
    })
   }))
   numero(mov,'+$'+ganhos,centro.clone().add(V(0,1.1,.2)),'#ffe08a',1.4);aoReceber?.(ganhos);await mov.espera(620)
   // O dinheiro vai para o investigador.
   const fim=vitima.pos.clone().add(V(.35,.7,.4));volta(1000);corpo?.reage('gesto')
   await Promise.all(mo.map(async({m},i)=>{await mov.espera(i*110);const a=m.position.clone(),qa=m.quaternion.clone();toca('moeda',{x:a.x,v:.5,vel:1.2});await mov.anima(460,k=>{m.position.lerpVectors(a,fim,k).add(V(0,Math.sin(k*Math.PI)*.9,0));m.quaternion.copy(qa).premultiply(g.setFromAxisAngle(V(0,0,1),-k*9));m.scale.setScalar(.62*(1-.5*k))},curva.entraSai);m.visible=false;m.u.uAcende.value=0;part.emite(10,()=>({p:fim.clone(),v:naBola(1.2),vida:sorteia(.3,.8),tam:sorteia(.012,.03),cor:[2.2,1.5,.6],tipo:BRILHO}))}))
  }else{volta(1000);await aparece(u.uSome,0,1,500);p.visible=false}
  recolhe(ds);aparece(amb.penumbra,.62,0,900,curva.suave)
  await mov.anima(420,k=>{r.uForca.value=1.2*(1-k);lamp.poe(centro.clone().setY(1.6),cor,4,.5*(1-k))});roda.visible=false;roda.rotation.z=0;lamp.apaga()
  carta.u.uDestaque.value=vitima.u.uDestaque.value=0
  await desfaz()
 }

 // ---------- Intervenção ----------
 // Uma figura de gesso, igual a quem lança, nasce ao lado de outro investigador e soma os dados dela aos dele.
 fx.intervencao=async(carta,vitima,corpo,outro,{valores=[2,5,3],ajuda=[6,4,5],lugar,aoSomar}={})=>{
  const cor=[.45,1,.28],GESSO=[1.15,1.2,1.25],ele=outro.pos.clone(),eu=vitima.pos.clone(),vivo=corpo?.vivo,mesa=lugar||ele.clone().add(V(0,0,1.25)).setY(0),lamp=amb.lampada()
  outro.u.uDestaque.value=1;const ds=await rola(valores,{de:ele.clone().add(V(.2,.7,.5)),lugares:fila(valores.length,mesa,.6)})
  await conta(ds);await mov.espera(140)
  const desfaz=await conjura(carta,cor);carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.52,900,curva.suave);corpo?.reage('conjura')
  // O fio de luz sai da mão e atravessa a mesa.
  const c=fx.cine,fica=fx.calmo||camera.aspect<1;if(!fica){c.pos.set(.3,4.7,7.6);c.alvo.set(-.25,.55,-.5);c.fov=39;c.rola=0;mov.anima(1100,k=>{c.k=k},curva.entraSai)}
  const f=obj3.fios[0],fu=f.material.uniforms,pe=vivo?corpo.raiz.position.clone():eu.clone(),aqui=V(ele.x-1.12,pe.y,ele.z+.55),via=()=>{const a=maoDe(vitima,corpo),b=aqui.clone().setY(1.1);return new T.CubicBezierCurve3(a,a.clone().add(V(1.2,1.5,-.4)),b.clone().add(V(-1.4,1.1,.2)),b)}
  toca('gesso-chama',{x:eu.x});f.visible=true;fu.uLuz.value=1;fu.uCor.value.setRGB(...cor);fu.uForca.value=1;fu.uAte.value=fu.uDe.value=0
  const segue=()=>{const c=via();f.segue((k,p)=>{c.getPoint(k,p);p.y+=Math.sin(k*13-mov.tempo*4)*.06;p.z+=Math.cos(k*11-mov.tempo*3)*.06},k=>.16+.22*Math.sin(k*Math.PI),camera.position)}
  await mov.anima(fx.calmo?500:820,k=>{fu.uAte.value=k*1.14;segue()},curva.entraSai)
  // A figura se ergue do chão, em gesso.
  toca('gesso-forma',{x:aqui.x});amb.anel(mov,aqui,3.4,forte(cor,1),700);amb.onda(mov,aqui,cor,1.2)
  const roda=amb.runas.pega(aqui.clone().setY(.03),2.5,cor,0),r=roda.material.uniforms;r.uAbre.value=1.1
  const d=vivo?obj.duplo(corpo):null,peito=aqui.clone().setY(1.05),alma=esp.espiritos,velho=alma.u.uCor.value.clone(),claro=alma.u.uClaro.value.clone()
  if(d){d.u.uModo.value=2;d.u.uInfla.value=.004;d.u.uForca.value=1;d.u.uAbre.value=0;d.u.uCor.value.setRGB(...forte(cor,.55));d.leva(pe,aqui);d.mostra(true)}
  else{alma.u.uCor.value.setRGB(.5,.75,.4);alma.u.uClaro.value.setRGB(1,1,.85);alma.solta({caminho:(t,p)=>p.copy(peito).add(V(Math.sin(t*2)*.12,.1*Math.sin(t*3),0)),vida:4.4,escala:.8,brilho:k=>Math.min(1,k*8,(1-k)*8)})}
  const po=ritmo(14,()=>part.emite(3,()=>{const a=sorteia(3.15),R=sorteia(.2,.6);return {p:V(aqui.x+Math.cos(a)*R,sorteia(.05,1.6),aqui.z+Math.sin(a)*R),v:V(sorteia(.3),sorteia(.3,1.2),sorteia(.3)),vida:sorteia(.5,1.2),tam:sorteia(.014,.045),cor:Math.random()<.5?[.7,.68,.6]:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.3}}))
  await mov.anima(fx.calmo?700:1050,k=>{if(d)d.u.uAbre.value=k;r.uForca.value=k*.9;roda.rotation.z=mov.tempo*.6;lamp.poe(peito.clone().add(V(.2,.4,1)),cor,3.4,.3*k);po();segue()},curva.suave)
  mov.sacode(.15);mov.anima(420,k=>{fu.uForca.value=1-.65*k;segue()})
  // Os dados dela entram na mesma jogada.
  const ds2=await rola(ajuda,{de:peito.clone().add(V(.3,.1,.4)),lugares:fila(ajuda.length,mesa.clone().add(V(0,0,-.62)),.6),osso:GESSO,ini:valores.length})
  await conta(ds2,cor)
  toca('gesso-soma',{x:mesa.x});const n=total(ds)+total(ds2);amb.anel(mov,mesa,4,forte(cor,1.1),620);amb.clarao(mov,mesa.clone().setY(.9),cor,3,520,.7);for(const o of [...ds,...ds2])if(o.v>=fx.sucesso)acende(o,cor)
  numero(mov,sucessos(n),mesa.clone().add(V(-.1,.9,.1)),'#d6ff9e',1.25);aoSomar?.(n);await mov.espera(900)
  // O gesso esfarela.
  toca('gesso-cai',{x:aqui.x});recolhe([...ds,...ds2]);corpo?.reage('alivio')
  part.emite(70,()=>({p:aqui.clone().add(V(sorteia(.35),sorteia(.1,2),sorteia(.25))),v:V(sorteia(.5),sorteia(-.2,.8),sorteia(.5)),vida:sorteia(.7,1.6),tam:sorteia(.016,.05),cor:[.36,.34,.3],tipo:CINZA,g:-3,ar:.9,turb:.3}));fumo(peito,14,[.3,.28,.25],{r:.6,tam:.6,vida:1.5})
  aparece(amb.penumbra,.52,0,900,curva.suave)
  if(!fica)mov.anima(1100,k=>{c.k=1-k},curva.entraSai)
  await mov.anima(700,k=>{if(d)d.u.uAbre.value=1-k;r.uForca.value=.9*(1-k);fu.uForca.value=.35*(1-k);fu.uDe.value=k;segue();lamp.poe(peito.clone().add(V(.2,.4,1)),cor,3.4,.3*(1-k))},curva.suave)
  if(d){d.solta();d.u.uModo.value=0}else{alma.u.uCor.value.copy(velho);alma.u.uClaro.value.copy(claro)}
  f.visible=roda.visible=false;roda.rotation.z=0;fu.uLuz.value=0;lamp.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=outro.u.uDestaque.value=0
  await desfaz()
 }
 return fx
}
