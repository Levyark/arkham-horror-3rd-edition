// Tempestade de Espíritos. fx.tempestade é a versão de qualquer investigador, sobre a mesa.
// fx.tempestadeEspecial é a cena da Agnes: a câmera desce até ela, o vazio toma a tela e a tempestade cai no monstro.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2,OURO=[1,.72,.3],CLARO=[1,.92,.66]

export function criarTempestade({fx,mov,part,amb,sol,lente,esp,camera,numero}){
 const {V,naBola,mirar,forte,clareia,desvia,aparece,poeira,estilhaco,ritmo,impacto,conjura,choque,fumo,olha}=fx.pecas
 const {espiritos,raio,coluna,fita,chama,vazio,veu}=esp
 const cu=coluna.material.uniforms,fu=fita.material.uniforms,vu=vazio.material.uniforms,ve=veu.material.uniforms
 // Câmera das cenas de tela cheia. k mistura com a câmera da mesa.
 const cine=fx.cine={k:0,pos:V(),alvo:V(),rola:0,fov:36,ativo:false}
 const cima=()=>V(0,1,0).applyQuaternion(olha)
 // A chama que os investigadores de magia levam na mão.
 fx.chama=chama

 // A coluna, os relâmpagos e os espíritos girando em volta do monstro. Vale para as duas versões.
 async function desaba(alvo,{dano,desgaste,aoAcertar,mata,forca=1,giro=1500,novos=7,tomada=0}){
  const casa=(alvo.casa||alvo.pos).clone();alvo.casa=casa.clone()
  const corpo=alvo.corpo3d?.vivo,meio=casa.clone().add(V(0,corpo?.75:.15,.1)),alto=6.4
  let retorno
  if(tomada&&!fx.calmo){
   // Um plano mais baixo, para caber a coluna inteira.
   cine.pos.copy(casa).add(V(-.5,4.3,7.3));cine.alvo.copy(casa).add(V(-.05,1.55,0));cine.fov=40;cine.rola=0
   if(tomada===1){cine.k=1;fx.enquadra()}else mov.anima(520,k=>cine.k=tomada*k,curva.entraSai)
   retorno=mov.espera(giro+(mata?1500:900)).then(()=>mov.anima(1100,k=>cine.k=tomada*(1-k),curva.entraSai))
  }
  const eixo=cima(),lado=V(1,0,0),fundo=V().crossVectors(lado,eixo)
  coluna.quaternion.copy(olha);coluna.scale.set(4.3*forca,alto,1);coluna.position.copy(casa).addScaledVector(eixo,alto/2-.55).addScaledVector(fundo,-.35);cu.uK.value=0;cu.uForca.value=0
  const lamp=amb.lampada()
  mov.anima(420,k=>{cu.uK.value=k;cu.uForca.value=Math.min(1,k*1.6)*.92},curva.sai)
  toca('tempestade-cai',{x:casa.x})
  const volta=(a0,vel,r0,r1,h0,h1,dur)=>(t,p)=>{
   const k=limita(t/dur),a=a0+vel*t,r=mistura(r0,r1,curva.suave(k))
   return p.copy(meio).addScaledVector(lado,Math.cos(a)*r).addScaledVector(fundo,Math.sin(a)*r).addScaledVector(eixo,mistura(h0,h1,k)+.22*Math.sin(t*4+a0))
  }
  for(let i=0;i<novos;i++)espiritos.solta({caminho:volta(i/novos*VOLTA,sorteia(3.4,4.4),sorteia(2.1,2.7),sorteia(.7,1.2),sorteia(1.3,2.6),sorteia(-.2,.9),1.6),vida:sorteia(1.75,2.2),escala:sorteia(.72,.95),atraso:i*.05})
  for(let i=0;i<16;i++){const a0=sorteia(VOLTA),r=sorteia(1.1,2.3),v=sorteia(3,5),n=sorteia(.0,.4),y=sorteia(.3,2.2)
   sol.solta(i%3?'pedra':'lasca',{p:casa.clone(),tam:sorteia(.05,.17),cor:[.24,.18,.11],vida:2.1,gira:9,guia(c){const t=limita((c.idade-n)*1.6),a=a0+c.idade*v;c.p.set(casa.x+Math.cos(a)*r,.05+y*curva.suave(t),casa.z+Math.sin(a)*r*.8)}})}
  const poeiraOuro=ritmo(12,()=>part.emite(4,()=>{const a=sorteia(VOLTA),r=sorteia(.3,1.7);return {p:V(casa.x+Math.cos(a)*r,.08,casa.z+Math.sin(a)*r*.8),v:V(-Math.sin(a)*2.2,sorteia(1.4,5),Math.cos(a)*2.2),vida:sorteia(.4,1.1),tam:sorteia(.014,.05),cor:forte(OURO,sorteia(1,3.4)),tipo:Math.random()<.5?FAISCA:BRILHO,ar:.9,turb:.3}}))
  const topo=()=>casa.clone().addScaledVector(eixo,sorteia(3.4,4.4)).addScaledVector(lado,sorteia(1.7))
  let n=0
  const cai=ritmo(fx.calmo?260:125,()=>{
   const p=mirar(alvo).add(naBola(.4));raio(topo(),n%3?p:casa.clone().add(V(sorteia(1.8),.03,sorteia(1.1))),{larg:.021,galhos:3,vida:.2});if(n++%4===0)toca('raio',{x:casa.x,v:.55})
   estilhaco(p,CLARO,5,3,{tam:.02,vida:.4})
  })
  alvo.u.uDestaque.value=1
  let gemeu=false
  await mov.anima(giro,(_,k)=>{
   poeiraOuro();if(k>.16)cai()
   lamp.poe(casa.clone().add(V(0,1.3,.7)),OURO,5,(.5+.18*Math.sin(mov.tempo*31))*Math.min(1,k*5))
   if(!gemeu&&k>.3){gemeu=true;alvo.corpo3d?.sofre(.5)}
   if(!fx.calmo){alvo.pos.copy(casa).add(V(sorteia(.022),.24*curva.suave(k)+sorteia(.012),0));alvo.inclina.set(sorteia(.05),sorteia(.07));mov.tremor=Math.max(mov.tremor,.24)}
  })
  // O estouro.
  const fim=mirar(alvo);alvo.pos.copy(casa);alvo.inclina.set(0,0)
  toca('tempestade-estoura',{x:casa.x})
  clareia(.3*forca,[1,.86,.5],420);choque(fim,.06,800)
  impacto(alvo,fim,OURO,{forca:.95,n:110,som:.4})
  if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,220,curva.sai)
  numero(mov,'−'+dano,(corpo?alvo.corpo3d.ponto(.5,1).add(V(.75,-.35,.3)):casa.clone().add(V(0,.6,.35))),'#ff5236',1.35);alvo.corpo3d?.sofre(1.1);aoAcertar?.()
  amb.anel(mov,casa,9.5,forte(OURO,1.7),760);amb.onda(mov,casa,OURO,2);amb.clarao(mov,casa.clone().setY(1.3),OURO,6.5,900,1.2);poeira(casa,2.6,2.4,46,[.16,.125,.08])
  for(let i=0;i<5;i++)raio(fim,fim.clone().add(V(Math.cos(i*1.3)*3,sorteia(.2,1.6),Math.sin(i*1.3)*2)),{larg:.022,galhos:2,vida:.3})
  // As almas se soltam para cima e somem.
  for(let i=0;i<6;i++){const a=i/6*VOLTA+.4,d=V().addScaledVector(lado,Math.cos(a)*1.5).addScaledVector(eixo,1.9+Math.sin(a)*.5);espiritos.solta({caminho:(t,p)=>p.copy(fim).addScaledVector(d,1.5*(1-Math.exp(-t*1.5))).addScaledVector(lado,.4*Math.sin(t*4+a)),vida:1.25,escala:.72,brilho:k=>Math.min(1,k*9)*(1-k)})}
  part.emite(90,()=>{const v=naBola(1).normalize();return {p:fim.clone(),v:v.multiplyScalar(sorteia(1.5,7)).setY(sorteia(.5,5)),vida:sorteia(.5,1.6),tam:sorteia(.015,.05),cor:forte(OURO,sorteia(1.2,4)),tipo:FAISCA,ar:1.9,g:-2}})
  mov.anima(700,k=>{cu.uForca.value=.92*(1-k)**1.5;coluna.scale.x=4.3*forca*(1+k*.5);lamp.poe(casa.clone().add(V(0,1.2,.6)),OURO,5,.6*(1-k))},curva.sai).then(()=>{cu.uForca.value=0;lamp.apaga()})
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave).then(()=>{alvo.u.uDestaque.value=0})
  if(mata)await fx.derrotar(alvo,{cor:[1,.7,.28],ms:1600})
  else await mov.espera(700)
  await retorno
 }

 // ---------- versão de qualquer investigador ----------
 fx.tempestade=async(carta,alvo,{dano=3,desgaste,mata=false,aoAcertar}={})=>{
  const casa=(alvo.casa||alvo.pos).clone(),x=carta.pos.x
  const desfaz=await conjura(carta,OURO)
  carta.u.uDestaque.value=1;alvo.u.uDestaque.value=1
  aparece(amb.penumbra,0,.66,700,curva.suave)
  toca('espiritos',{x});toca('raio',{x,v:.5})
  const de=carta.pos.clone(),eixo=cima()
  // As almas saem da carta em espiral e correm para o monstro.
  for(let i=0;i<6;i++){
   const a0=i/6*VOLTA,sub=1.5+i*.12,m=casa.clone().add(V(Math.cos(a0)*1.1,1.1,Math.sin(a0)*.7)),p1=de.clone().addScaledVector(eixo,sub).add(V(Math.cos(a0)*1.7,0,0)),p2=casa.clone().lerp(de,.35).addScaledVector(eixo,2.1).add(V(-Math.cos(a0)*1.6,0,0))
   const c=new T.CubicBezierCurve3(de,p1,p2,m),dur=1.15
   espiritos.solta({caminho:(t,p)=>{const k=limita(t/dur);c.getPoint(curva.entraSai(k)*.35+k*.65,p);const g=a0+t*7;return p.add(V(Math.cos(g)*.22,Math.sin(g)*.22,0).applyQuaternion(olha).multiplyScalar(Math.sin(k*Math.PI)))},vida:dur+.1,escala:mistura(.55,.75,i/5),brilho:k=>Math.min(1,k*7,(1-k)*7),atraso:i*.075})
  }
  const lamp=amb.lampada(),faisca=ritmo(120,()=>raio(carta.pos.clone().add(naBola(.3)),carta.pos.clone().add(V(sorteia(1.6),sorteia(.4,1.8),sorteia(1))),{larg:.013,galhos:2,vida:.16,passos:10}))
  const sopro=ritmo(14,()=>part.emite(3,()=>({p:carta.pos.clone().add(V(sorteia(.5),0,sorteia(.7))),v:V(sorteia(1),sorteia(1.4,4),sorteia(1)),vida:sorteia(.5,1.2),tam:sorteia(.02,.07),cor:forte(OURO,sorteia(.8,2.6)),tipo:BRILHO,ar:.8,turb:.5})))
  await mov.anima(860,k=>{sopro();faisca();lamp.poe(de,OURO,4,.55*Math.sin(Math.min(1,k*1.4)*Math.PI*.6))})
  mov.anima(400,k=>lamp.poe(de,OURO,4,.5*(1-k))).then(()=>lamp.apaga())
  await Promise.all([desaba(alvo,{dano,desgaste,aoAcertar,mata,tomada:.55}),mov.espera(1500).then(()=>{carta.u.uDestaque.value=0;return desfaz()})])
 }

 // ---------- versão especial da Agnes ----------
 // Quadros da câmera em metros do modelo, com ela no centro e de frente para +z. t acompanha o clipe do corpo.
 const TOMADAS=[
  // [início, fim, posição inicial, posição final, olhar inicial, olhar final, abertura, inclinação]
  [0,1.15,[.55,1.34,1.75],[.3,1.36,1.12],[.0,1.27,0],[0,1.33,0],36,0],
  [1.15,2.62,[-.5,.72,2.35],[-.12,.8,2.12],[-.3,1.2,0],[-.34,1.24,0],38,-.05],
  [2.62,4.42,[-1.5,.22,3.7],[1.1,.3,4.9],[0,1.55,0],[0,2.15,0],44,.03],
  [4.42,9,[.16,1.5,1.9],[.05,1.62,1.25],[0,1.72,0],[0,1.74,0],40,0]
 ]
 const LARGA=4.84 // instante em que a tempestade parte das mãos

 fx.tempestadeEspecial=async(carta,alvo,agnes,vitima,{dano=3,desgaste,mata=false,aoAcertar,aoCortar,forca=1.25,fecha=.62}={})=>{
  const S=agnes.dados.escala,VERDE=agnes.dados.magia,x=vitima.pos.x
  const desfaz=await conjura(carta,VERDE)
  vitima.u.uDestaque.value=carta.u.uDestaque.value=1
  // A magia sai da carta e entra nela.
  const lamp=amb.lampada(),q=V()
  const corre=ritmo(8,()=>part.emite(6,()=>{const a=carta.pos,b=agnes.pingente(),t=Math.random();q.lerpVectors(a,b,t).add(V(0,Math.sin(t*Math.PI)*.8,0));return {p:q.clone().add(naBola(.12)),v:b.clone().sub(a).multiplyScalar(1.2).add(naBola(.5)),vida:sorteia(.25,.55),tam:sorteia(.02,.07),cor:forte(VERDE,sorteia(.8,2.4)),tipo:BRILHO,turb:.4}}))
  toca('energia',{x,v:.8})
  aparece(amb.penumbra,0,1.18,760,curva.suave)
  agnes.destaque=1
  await mov.anima(420,k=>{corre();lamp.poe(agnes.pingente(),VERDE,2.6,k*.3)})
  const O=()=>agnes.raiz.position,ponto=(p,s=V())=>s.set(p[0]*S,p[1]*S,p[2]*S).add(O())
  const t0=mov.tempo,vira0=agnes.vira,ergue0=agnes.ergue,relogio=()=>mov.tempo-t0
  agnes.reage('tempestade',{passa:.22,mesmo:true});cine.ativo=true
  const soms=[toca('energia-longa',{x:0})]
  const feito=new Set(),uma=(nome,quando,t,fn)=>{if(t>=quando&&!feito.has(nome)){feito.add(nome);fn()}}
  const sorri=(t,a,b)=>curva.suave(limita((t-a)/(b-a)))
  const contra=agnes.u.uContra.value,contraDir=agnes.u.uContraDir.value,pt=V(),ol=V(),A=V(),B=V()
  let some=null,luz2=amb.lampada()
  // Pontos da fita: da mão esquerda, em volta da cintura, pelo colo e o cotovelo, até a mão direita e além.
  const tece=t=>{
   const e=agnes.maoE(),d=agnes.maoD(),cd=agnes.cotoveloD(),pg=agnes.pingente(),P=fu.uP.value,l=(x,y,z)=>agnes.local(x,y,z)
   P[0].copy(e).add(V(.1,.14,.05));P[1].copy(e);P[2].copy(l(.24,1.0,.12));P[3].copy(l(.04,.93,.21));P[4].copy(l(-.2,1.04,.12));P[5].copy(pg).add(V(-.12,-.02,.08));P[6].copy(cd).add(V(0,-.06,.1));P[7].lerpVectors(cd,d,.6).add(V(.1,.03,.08));P[8].copy(d).add(V(0,0,.05));P[9].copy(d).add(V(-.7,.12,.1))
  }
  const almas=(n,o={})=>{for(let i=0;i<n;i++){
   const a0=i/n*VOLTA+sorteia(.3),r0=sorteia(.8,1.1),r1=sorteia(1.4,2.5),h0=sorteia(-.4,.5),h1=sorteia(2.3,4.6),vel=sorteia(1.5,2.3),c=O().clone()
   espiritos.solta({caminho:(t,p)=>{const k=limita(t/2.4),a=a0+vel*t,r=mistura(r0,r1,curva.sai(k))*S;return p.set(c.x+Math.cos(a)*r,c.y+mistura(h0,h1,k)*S+.15*Math.sin(t*3+a0),c.z+Math.sin(a)*r*.75-.55)},vida:sorteia(2,2.5),escala:sorteia(.85,1.15),atraso:i*.085,...o})
  }}
  const faisca=(cor,n,r,y0,y1,vy)=>part.emite(n,()=>{const a=sorteia(VOLTA),k=sorteia(.2,1)*r;return {p:O().clone().add(V(Math.cos(a)*k,sorteia(y0,y1)*S,Math.sin(a)*k)),v:V(-Math.sin(a)*1.4,sorteia(.4,1)*vy,Math.cos(a)*1.4),vida:sorteia(.5,1.4),tam:sorteia(.006,.022),cor:forte(cor,sorteia(1,3.6)),tipo:Math.random()<.6?BRILHO:FAISCA,ar:.7,turb:.35}})
  const verdes=ritmo(20,()=>faisca(VERDE,2,.9,.1,1.7,1)),ouros=ritmo(11,()=>faisca(OURO,5,1.7,-.1,1.2,4.5))
  const raiosOuro=ritmo(fx.calmo?300:105,()=>{const a=sorteia(VOLTA),r=sorteia(1.6,3.6),p=O().clone().add(V(Math.cos(a)*r,sorteia(.6,4),Math.sin(a)*r*.5-1));raio(O().clone().add(V(sorteia(.4),sorteia(2.2,4),-.7)),p,{larg:.016,galhos:4,vida:.22})})
  const esconde=v=>{fx.esconde?.(v);amb.penumbra.value=v?1:.66}
  // Um só relógio conduz câmera, fundo, fita e luz.
  await mov.anima(LARGA*1000+130,()=>{
   const t=relogio()
   // --- câmera
   const n=fx.calmo?(t<2.62?1:2):TOMADAS.findIndex(c=>t<c[1]),c=TOMADAS[n],k=fx.calmo?.5:limita((t-c[0])/(c[1]-c[0]));pt.copy(ponto(c[2])).lerp(ponto(c[3],A),n===3?k:curva.suave(k));ol.copy(ponto(c[4],B)).lerp(ponto(c[5],A),curva.suave(k))
   cine.pos.copy(pt);cine.alvo.copy(ol);cine.fov=c[6];cine.rola=c[7]*(1-k*.6)
   const des=sorri(t,0,.62);cine.k=fx.calmo?(t>.5?1:0):des;agnes.ergue=ergue0*(1-(fx.calmo?+(t>.5):des));agnes.vira=vira0*(1-(fx.calmo?+(t>.5):des))
   if(fx.calmo)ve.uCor.value.setRGB(0,0,0),ve.uA.value=t<.5?t/.5:1-sorri(t,.5,1)
   // --- fundo
   uma('esconde',fx.calmo?.5:fecha,t,()=>{esconde(true);desfaz()})
   vu.uK.value=feito.has('esconde')?sorri(t,fecha,fecha+.68):0;vu.uFluxo.value=sorri(t,1.35,1.75)*(1-sorri(t,2.5,2.8));vu.uOuro.value=sorri(t,2.55,3.05)
   q.copy(agnes.maoD()).project(camera);vu.uMao.value.set(q.x*.5+.5,q.y*.5+.5)
   q.copy(O()).add(V(0,0,-.5)).project(camera);vu.uCentro.value.set(q.x*.5+.5,Math.min(q.y*.5+.5,.42));vu.uAspecto.value=camera.aspect
   const dist=camera.position.distanceTo(O());vu.uAlto.value=7.4/Math.max(1.5,dist)
   // --- fita verde, que vira ouro quando ela ergue os braços
   tece(t);fu.uForca.value=.9*sorri(t,.95,1.35)*(1-sorri(t,2.75,3.1));fu.uCresce.value=sorri(t,.95,1.75);const g=sorri(t,2.35,2.8);fu.uCor.value.setRGB(mistura(VERDE[0],1,g),mistura(VERDE[1],.72,g),mistura(VERDE[2],.3,g))
   // --- luz no corpo
   const ou=sorri(t,2.55,3);contra.setRGB(mistura(.1,1.25,ou),mistura(.62,.72,ou),mistura(.58,.24,ou)).multiplyScalar(sorri(t,.5,1.2)*(1+.15*Math.sin(t*37)*ou));contraDir.set(mistura(.75,.1,ou),.45,-.8).normalize()
   agnes.destaque=mistura(1,.74,sorri(t,.6,1.2))-.26*ou;const pd=t<1.3?agnes.pingente():agnes.maoD();lamp.poe(pd,ou>.5?OURO:VERDE,mistura(1.5,3.4,ou),mistura(.32,.07,ou)*Math.min(1,t*2.5))
   luz2.poe(O().clone().add(V(0,2.9,-.9)),ou>.5?CLARO:VERDE,4,ou*.16+(t>1.15&&t<2.6?.12:0))
   chama.position.copy(t<1.15?agnes.pingente():agnes.maoD()).add(V(0,.04,.05));chama.quaternion.copy(camera.quaternion);chama.scale.setScalar(t<1.15?.34+.1*Math.sin(t*9):.42);chama.material.uniforms.uForca.value=(t<2.5?1:1-sorri(t,2.5,2.7))*sorri(t,.1,.7)*.9
   if(t<2.6)verdes();else ouros()
   // --- acontecimentos
   uma('fala',.5,t,()=>soms.push(toca('sussurros',{x:.6,v:.75})))
   uma('fita',1.12,t,()=>{toca('energia',{x:-1});if(!fx.calmo)desvia(.01,500)})
   uma('sobe',2.42,t,()=>{soms.push(toca('tempestade-sobe',{x:0}))})
   uma('abre',2.64,t,()=>{toca('raio',{x:0});almas(9);mov.sacode(.6);if(!fx.calmo){ve.uCor.value.setRGB(1.7,1.3,.7);mov.anima(420,k=>ve.uA.value=.5*(1-k)**2)}
    for(let i=0;i<18;i++){const a0=sorteia(VOLTA),r=sorteia(1,2.6),v=sorteia(1.6,3),y=sorteia(-.2,3.4),o=O().clone();sol.solta(i%3?'pedra':'lasca',{p:o.clone(),tam:sorteia(.04,.14),cor:[.16,.12,.08],vida:2.3,gira:7,guia(c){const a=a0+c.idade*v;c.p.set(o.x+Math.cos(a)*r,o.y+y*curva.sai(limita(c.idade*.9)),o.z+Math.sin(a)*r)}})}})
   uma('mais',3.35,t,()=>{almas(6);toca('raio',{x:2,v:.8})})
   if(t>2.7&&t<4.7){raiosOuro();if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.2)}
   uma('grita',4.3,t,()=>toca('tempestade-lanca',{x:0}))
   uma('investe',4.6,t,()=>{
    // As almas passam pela câmera, em direção ao monstro.
    espiritos.apaga();for(let i=0;i<9;i++){const a=i/9*VOLTA,de=O().clone().add(V(Math.cos(a)*1.1,(1.5+Math.sin(a)*.8)*S,-1.6)),ate=pt.clone().add(V(Math.cos(a)*.62,Math.sin(a)*.42+.05,1.2));espiritos.solta({caminho:(s,p)=>p.lerpVectors(de,ate,limita(s/.42)**1.6),vida:.46,escala:sorteia(.6,.8),brilho:k=>Math.min(1,k*8),atraso:i*.018})}
   })
   if(!fx.calmo&&t>4.55){ve.uCor.value.setRGB(2.2,1.85,1.2);ve.uA.value=Math.max(0,(t-4.62)/.24)**2}
   if(fx.calmo&&t>4.4)ve.uA.value=sorri(t,4.4,4.85)
  })
  // Corte: de volta à mesa, atrás do clarão.
  ve.uA.value=fx.calmo?1:.98;cine.k=0;cine.ativo=false;fx.velocidade?.();esconde(false);agnes.ergue=ergue0;agnes.vira=vira0+.35;agnes.destaque=null
  vu.uK.value=vu.uOuro.value=vu.uFluxo.value=fu.uForca.value=0;chama.material.uniforms.uForca.value=0;contra.setRGB(0,0,0);lamp.apaga();luz2.apaga();espiritos.apaga();for(const s of soms)s.para(500)
  vitima.u.uDestaque.value=1;alvo.u.uDestaque.value=1
  aoCortar?.()
  mov.anima(fx.calmo?700:520,k=>ve.uA.value=(1-k)**1.6)
  mov.espera(1600).then(()=>mov.anima(700,k=>{agnes.vira=vira0+.35*(1-k)},curva.suave))
  await Promise.all([desaba(alvo,{dano,desgaste,aoAcertar,mata,forca,giro:1250,novos:9,tomada:1})])
  carta.u.uDestaque.value=0
  vitima.u.uDestaque.value=0
 }
 return fx
}
