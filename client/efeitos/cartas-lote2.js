// Segundo lote de cartas com efeito próprio.
// Revólver e Faca entram como estilos de fx.atacar. As demais: fx.relogio, fx.codice, fx.vigor, fx.pele, fx.astral e fx.portal.
import * as T from 'three'
import {DEITADA} from './carta.js'
import {BRILHO,FAISCA,CINZA,FUMACA,PETALA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2

export function criarLote2({fx,mov,part,amb,magia,obj,sol,esp,camera,lente,numero}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,rastro,ritmo,impacto,olha,conjura,choque,fumo,boca,clarao,centroDe,chega}=fx.pecas
 // Um ponto medido na tela a partir de p: direita, cima e na direção de quem olha.
 const naTela=(p,x=0,y=0,z=0)=>V(x,y,z).applyQuaternion(olha).add(p)
 const rodaZ=a=>olha.clone().multiply(gira(0,0,a))
 const peDe=(vitima,corpo)=>vitima.pos.clone().add(V(0,0,corpo?.vivo?corpo.recuo:.1))
 const peitoDe=(vitima,corpo)=>corpo?.vivo?corpo.pingente():vitima.pos.clone().add(V(0,.35,0))
 const maoDe=(vitima,corpo)=>corpo?.vivo?corpo.maoD():vitima.pos.clone().add(V(.3,.5,-.2))
 const lente1=(u,ate,ms)=>fx.calmo?0:aparece(u,u.value,ate,ms)
 // O monstro avança sobre o investigador. Resolve no instante do golpe.
 async function investe(monstro,vitima){
  const c=monstro.corpo3d
  if(c?.vivo){fx.avanca(monstro,vitima);return mov.espera(c.dados.golpe*1000)}
  const casa=monstro.pos.clone(),fim=casa.clone().lerp(vitima.pos,.62).setY(.7);monstro.casa=casa
  toca('corte',{x:casa.x})
  await monstro.vai(mov,{pos:casa.clone().add(V(.25,.6,-.1))},260,curva.sai)
  await monstro.vai(mov,{pos:fim},170,curva.entra)
  monstro.vai(mov,{pos:casa,escala:1},620,curva.entraSai,{arco:.3})
 }

 Object.assign(fx.pecas,{naTela,rodaZ,peDe,peitoDe,maoDe,investe})

 // ---------- Revólver .38 ----------
 // O tambor gira e trava. O primeiro tiro sai seco. No segundo o tempo quase para e a bala atravessa a mesa.
 fx.estilos.revolver=async(arma,alvo,{bate})=>{
  const x=arma.pos.x,mira=arma.pos.clone(),t=obj.tambor,u=t.material.uniforms,alto=mirar(alvo)
  t.visible=true;u.uSome.value=0;u.uCor.value.setRGB(1,.62,.22);t.scale.setScalar(.001)
  let giro=0,torto=.0
  const segura=()=>{t.position.copy(naTela(arma.pos,.5,.1,.7));t.quaternion.copy(olha).multiply(gira(-.42+torto,-.62,0)).multiply(gira(0,0,giro))}
  toca('revolver-gira',{x})
  await mov.anima(fx.calmo?560:800,(_,k)=>{t.scale.setScalar(.5*curva.passa(limita(k*3)));giro=VOLTA*2.5*(1-(1-k)**2.4);u.uBrilha.value=.3*k;segura()})
  const tranco=(ms,f)=>fx.calmo?0:mov.anima(ms,(_,k)=>{const e=(1-k)**2*Math.min(1,k*16);arma.pos.copy(mira).add(V(0,.24*e*f,.36*e*f));arma.inclina.x=.46*e*f;torto=.5*e*f;segura()})
  const vira=()=>{toca('revolver-passo',{x});return mov.anima(150,k=>{giro=VOLTA*2.5+VOLTA/6*k;segura()},curva.passa)}
  const fumaca=()=>{const p=boca(arma);fumo(p,7,[.19,.18,.17],{r:.1,tam:.34,vida:1.3})}
  // Primeiro tiro.
  let de=boca(arma),ate=alto.clone().add(V(-.22,.06,.18))
  toca('revolver',{x});clarao(de,alvo,1.35);clareia(.07,[1,.8,.5],140);tranco(420,1);fumaca();mov.sacode(.28)
  part.emite(1,()=>({p:de.clone(),v:ate.clone().sub(de).divideScalar(.07),vida:.075,tam:.045,cor:[6,4.2,1.8],tipo:FAISCA}))
  await mov.espera(70)
  alvo.fura(mov,ate,.055);impacto(alvo,ate,[1,.55,.2],{forca:.38,n:30,som:.7})
  await mov.espera(330);await vira();await mov.espera(fx.calmo?40:130)
  // Segundo tiro, com a bala à vista.
  de=boca(arma);ate=alto.clone().add(V(.08,.08,-.12));const rumo=ate.clone().sub(de).normalize(),lado=V().crossVectors(rumo,V(0,1,0)).normalize(),cima=V().crossVectors(lado,rumo)
  toca('revolver',{x,vel:.9});clarao(de,alvo,1.8);tranco(fx.calmo?1:900,1.25);fumaca();mov.sacode(.3)
  const voo=fx.calmo?120:860
  if(!fx.calmo){
   toca('bala',{x:mistura(de.x,ate.x,.5)})
   aparece(amb.penumbra,0,.5,120);alvo.u.uDestaque.value=arma.u.uDestaque.value=1
   const c=fx.cine;c.fov=34;c.rola=0;mov.anima(240,k=>c.k=.82*k,curva.sai)
   const quat=new T.Quaternion().setFromUnitVectors(V(0,1,0),rumo),bala=sol.solta('bala',{p:de,tam:.3,cor:[.86,.56,.26],vida:voo/1000+.02,gira:0,guia(){}});bala.idade=.09;bala.vida+=.09;bala.w.set(0,0,0)
   const lamp=amb.lampada(),q=V()
   const cauda=ritmo(5,()=>{const a=mov.tempo*46;for(const s of [0,Math.PI])part.emite(1,()=>({p:q.clone().addScaledVector(lado,Math.cos(a+s)*.055).addScaledVector(cima,Math.sin(a+s)*.055),v:lado.clone().multiplyScalar(Math.cos(a+s)*.16).addScaledVector(cima,Math.sin(a+s)*.16),vida:.62,tam:.036,cor:[.4,.33,.27],tipo:BRILHO}))})
   const o=lente.uOnda.value
   await mov.anima(voo,(_,k)=>{
    // Sai rápida, quase para no meio e termina o caminho de uma vez.
    const e=.34*curva.sai(limita(k*2.4))+.3*k+.36*limita((k-.8)*5)**2;q.lerpVectors(de,ate,e);bala.p.copy(q);c.alvo.copy(q).addScaledVector(rumo,.35+.5*k);c.pos.copy(q).add(V(1.15-.5*k,1.25,1.75+.3*k));bala.q.copy(quat).multiply(gira(0,k*40,0));cauda();lamp.poe(q,[1,.6,.25],1.6,.14)
    const s=fx.tela(q);o.set(s.x,s.y,.035,.018)
   })
   lamp.apaga();o.w=0
   mov.anima(620,k=>c.k=.82*(1-k),curva.entraSai);aparece(amb.penumbra,.5,0,420).then(()=>alvo.u.uDestaque.value=arma.u.uDestaque.value=0)
  }else await mov.espera(voo)
  alvo.fura(mov,ate,.085);impacto(alvo,ate,[1,.5,.18],{forca:.85,n:80,som:1.1});bate();choque(ate,.045,560);clareia(.1,[1,.7,.4],200)
  part.emite(46,()=>{const d=naBola(1).normalize();return {p:ate.clone().add(naBola(.1)),v:d.multiplyScalar(sorteia(1.5,5)).addScaledVector(rumo,2.4).add(V(0,1.4,0)),vida:sorteia(.35,.9),tam:sorteia(.014,.04),cor:[sorteia(.5,1.2),.03,.04],tipo:FAISCA,g:-9,ar:1.2}})
  await mov.espera(430)
  // O tambor abre e as duas cápsulas caem.
  toca('revolver-passo',{x})
  for(let i=0;i<2;i++)sol.solta('capsula',{p:t.position.clone().add(V(sorteia(.12),-.1,0)),v:V(sorteia(.8),sorteia(.4,1.1),sorteia(.3,.9)),tam:.17,cor:[.78,.5,.17],vida:2.4,gira:14,quica:.45,aoBater:c=>toca('capsula',{x:c.p.x,v:.8})})
  await mov.anima(420,k=>{torto=-.9*k;segura();u.uSome.value=k},curva.entra)
  t.visible=false;arma.pos.copy(mira);arma.inclina.set(0,0)
 }

 // ---------- Faca ----------
 // A carta é a bainha. A lâmina sai, corta em arco e termina cravada na mesa.
 fx.estilos.faca=async(arma,alvo,{bate})=>{
  const f=obj.faca,u=f.material.uniforms,x=arma.pos.x,alvoP=mirar(alvo),casa=centroDe(alvo),E=1.36
  const dir=V(0,1,0).applyQuaternion(arma.raiz.quaternion),fundo=V(0,0,-.05).applyQuaternion(arma.raiz.quaternion)
  f.visible=true;u.uSome.value=0;u.uBrilha.value=0;u.uCor.value.setRGB(1,.85,.6);f.scale.setScalar(E*.86);f.quaternion.copy(arma.raiz.quaternion)
  toca('faca-saca',{x})
  const nasce=arma.pos.clone().add(fundo)
  await mov.anima(430,k=>{f.position.copy(nasce).addScaledVector(dir,mistura(-.35,1.42,k));arma.pos.y+=0},curva.entraSai)
  // Um giro no ar e o brilho no fio.
  const p0=f.position.clone(),q0=f.quaternion.clone(),pivo=naTela(alvoP,1.0,-.82,.35),R=.42
  const pose=a=>{f.quaternion.copy(rodaZ(a-Math.PI/2)).multiply(gira(0,.35,0));f.position.copy(pivo).add(V(Math.cos(a)*R,Math.sin(a)*R,0).applyQuaternion(olha))}
  const A0=.55,A1=3.75;pose(A0);const p1=f.position.clone(),q1=f.quaternion.clone()
  toca('arremessa',{x,v:.6,vel:1.3})
  await mov.anima(fx.calmo?300:460,k=>{f.position.lerpVectors(p0,p1,k).add(V(0,Math.sin(k*Math.PI)*.7,0));f.quaternion.slerpQuaternions(q0,q1,k);if(!fx.calmo)f.quaternion.multiply(gira(0,0,-VOLTA*k));f.scale.setScalar(E*mistura(.86,1,k))},curva.entraSai)
  const ponta=()=>V(0,1,0).applyMatrix4(f.matrixWorld)
  f.updateMatrixWorld();const brilho=ponta()
  part.emite(2,i=>({p:brilho.clone(),v:V(),vida:.26,tam:i?.16:.42,cor:i?[5,4.6,3.8]:[1.4,1.1,.7],tipo:BRILHO}));u.uBrilha.value=.8;aparece(u.uBrilha,.8,.15,300)
  await mov.espera(fx.calmo?60:190)
  // O corte.
  toca('faca-corta',{x:alvoP.x});const fita=obj.fita;fita.material.uniforms.uCor.value.setRGB(1.5,1.35,1.15);fita.comeca()
  let bateu=false,antes=0
  await mov.anima(fx.calmo?260:185,k=>{
   for(let i=1;i<=3;i++){pose(mistura(A0,A1,mistura(antes,k,i/3)));f.updateMatrixWorld();fita.poe(V(0,.12,0).applyMatrix4(f.matrixWorld),ponta())}
   antes=k
   if(!bateu&&k>.48){
    bateu=true;const c=obj.risco,cu=c.material.uniforms;c.visible=true;c.position.copy(naTela(alvoP,0,0,.45));c.scale.setScalar(3.1);c.quaternion.copy(rodaZ(Math.PI+.5));cu.uCor.value.setRGB(1.9,1.1,.7);cu.uForca.value=1;mov.anima(620,t=>{cu.uK.value=t;if(t===1)c.visible=false})
    impacto(alvo,alvoP.clone().add(V(0,0,.1)),[1,.62,.4],{forca:.6,n:46,som:.7});bate();mov.congela(55)
    part.emite(54,()=>{const d=V(-1,.75,0).applyQuaternion(olha);return {p:naTela(alvoP,sorteia(.45),sorteia(.3),.2),v:d.multiplyScalar(sorteia(1,4.4)).add(naBola(1.7)),vida:sorteia(.4,1),tam:sorteia(.014,.042),cor:[sorteia(.45,1.1),.025,.035],tipo:FAISCA,g:-9,ar:1.1}})
   }
  },curva.entraSai)
  mov.anima(260,k=>fita.material.uniforms.uForca.value=1-k).then(()=>fita.visible=false)
  // A ponta desce na madeira.
  const p2=f.position.clone(),q2=f.quaternion.clone(),fim=casa.clone().add(V(-1.62,E*.84,.75)),q3=rodaZ(0).multiply(gira(.5,.5,0)).premultiply(new T.Quaternion()).multiply(gira(0,0,Math.PI-.22))
  await mov.anima(fx.calmo?320:270,k=>{f.position.lerpVectors(p2,fim,k).add(V(-.15*Math.sin(k*Math.PI),Math.sin(k*Math.PI)*.95,0));f.quaternion.slerpQuaternions(q2,q3,k);if(!fx.calmo)f.quaternion.multiply(gira(0,0,VOLTA*k))},curva.entra)
  toca('faca-crava',{x:fim.x});mov.sacode(.32);const chao=fim.clone().setY(.03);poeira(chao,.3,.3,12);estilhaco(chao,[1,.6,.3],16,2.6,{tam:.018})
  for(let i=0;i<5;i++)sol.solta('lasca',{p:chao.clone().setY(.1),v:V(sorteia(1.4),sorteia(1,2.6),sorteia(1.2)),tam:sorteia(.06,.14),cor:[.3,.17,.08],vida:sorteia(1.2,2),gira:14})
  if(!fx.calmo)mov.anima(620,(_,k)=>f.quaternion.copy(q3).multiply(gira(0,0,Math.sin(k*46)*.11*(1-k)**2)))
  await mov.espera(760)
  part.emite(26,()=>({p:V(sorteia(.1),sorteia(-.5,.8),0).applyMatrix4(f.matrixWorld),v:V(sorteia(.2),sorteia(.3,1),sorteia(.2)),vida:sorteia(.5,1.1),tam:sorteia(.015,.04),cor:[1.6,1.1,.6],tipo:BRILHO,turb:.3}))
  aparece(u.uSome,0,1,480).then(()=>f.visible=false)
  await mov.espera(160)
 }

 // ---------- Relógio de Bolso ----------
 // A tampa abre, o tique-taque para o mundo e os ponteiros voltam. O investigador ganha uma ação.
 fx.relogio=async(carta,vitima,corpo,{monstro,aoGanhar}={})=>{
  const cor=[1,.7,.26],r=obj.relogio,eu=vitima.pos.clone(),desfaz=await conjura(carta,cor,{som:''}),de=carta.pos.clone(),lugar=V(-2.05,1.5,-.3),E=.86
  carta.u.uDestaque.value=1;vitima.u.uDestaque.value=1;if(monstro)monstro.casa=centroDe(monstro)
  r.visible=true;r.u.uSome.value=0;r.u.uBrilha.value=.0;r.abre(0);r.hora(2.2);r.acende(0)
  const base=k=>olha.clone().multiply(gira(-.12,mistura(1.6,-.2,k),.1*(1-k)));let hora=2.2
  toca('relogio-abre',{x:de.x})
  aparece(amb.penumbra,0,.42,700,curva.suave)
  const lamp=amb.lampada()
  await mov.anima(620,k=>{r.position.lerpVectors(de,lugar,k).add(V(0,Math.sin(k*Math.PI)*.5,0));r.quaternion.copy(base(k));r.scale.setScalar(E*mistura(.15,1,k));lamp.poe(naTela(lugar,.3,0,1),cor,3.4,.16*k)},curva.sai)
  mov.anima(620,k=>{r.abre(k);r.acende(k*.12)},curva.passa)
  const boia=()=>{r.position.copy(lugar).add(V(0,Math.sin(mov.tempo*1.8)*.035,0));r.hora(hora)}
  await mov.anima(420,boia)
  for(let i=0;i<3;i++){
   toca('tique',{x:lugar.x,variacao:i%2,v:1.1+.2*i});const h=hora
   amb.anel(mov,V(lugar.x,0,lugar.z),2.4+i*.8,forte(cor,.35),420,.7)
   await mov.anima(360,k=>{hora=h+VOLTA/60*curva.passa(limita(k*5));boia()})
  }
  // O mundo para. A poeira fica suspensa no ar.
  toca('tempo-para',{x:0});const m3=monstro?.corpo3d
  await mov.anima(1000,(_,k)=>{boia();r.acende(.12+.13*k)})
  if(m3)m3.ritmo=0
  const cinza=v=>{if(monstro)monstro.u.uSemCor.value=Math.max(v,monstro.semCor||0)};mov.anima(260,k=>cinza(k))
  mov.sacode(.22);choque(lugar,.045,900);clareia(.1,[1,.85,.5],320);amb.onda(mov,lugar,cor,2)
  const presos=Array.from({length:70},()=>({p:V(sorteia(5),sorteia(.2,2.6),sorteia(-3,1.6)),t:sorteia(.012,.04)}))
  part.emite(presos.length,i=>({p:presos[i].p,v:V(),vida:2.5,tam:presos[i].t,cor:forte(cor,sorteia(.6,1.8)),tipo:BRILHO}))
  await mov.anima(480,boia)
  // Os ponteiros correm para trás e puxam a luz para o investigador.
  toca('tempo-volta',{x:lugar.x});const h0=hora,peito=()=>peitoDe(vitima,corpo)
  const puxa=ritmo(12,()=>part.emite(3,()=>{const a=sorteia(3.15),R=sorteia(1.6,2.8),c=peito(),p=c.clone().add(V(Math.cos(a)*R,Math.sin(a)*R*.7,sorteia(.4)).applyQuaternion(olha)),vida=sorteia(.5,.8);return {p,v:c.sub(p).divideScalar(vida).add(V(-Math.sin(a),Math.cos(a),0).applyQuaternion(olha).multiplyScalar(1.4)),vida,tam:sorteia(.016,.045),cor:forte(cor,sorteia(.8,2.6)),tipo:FAISCA}}))
  await mov.anima(fx.calmo?1200:1750,(_,k)=>{hora=h0-VOLTA*4*curva.entra(k);boia();puxa();r.acende(.25+.45*k);r.u.uBrilha.value=.25*k;lamp.poe(naTela(lugar,.3,0,1),cor,4,.16+.2*k);if(corpo?.vivo)corpo.u.uContra.value.setRGB(...cor).multiplyScalar(k*.7)})
  // A badalada devolve o movimento.
  toca('relogio-bate',{x:eu.x});mov.sacode(.35);clareia(.16,[1,.82,.45],420);choque(eu.clone().setY(1),.05,800)
  if(m3)m3.ritmo=1;mov.anima(500,k=>cinza(1-k))
  amb.anel(mov,eu,6,forte(cor,1.2),820);amb.onda(mov,eu,cor,1.8);amb.clarao(mov,eu.clone().add(V(.4,1.4,1.2)),cor,4,900,.5)
  part.emite(60,()=>{const d=naBola(1).normalize();return {p:peito().add(naBola(.3)),v:d.multiplyScalar(sorteia(.8,3)).setY(sorteia(.3,2.4)),vida:sorteia(.7,1.8),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.8,3)),tipo:BRILHO,ar:1.4,turb:.4}})
  corpo?.reage('alivio');numero(mov,'+1 ação',eu.clone().add(V(.75,1.5,.2)),'#ffd98a',1.3);aoGanhar?.()
  const h1=hora
  mov.anima(900,k=>{if(corpo?.vivo)corpo.u.uContra.value.setRGB(...cor).multiplyScalar(.7*(1-k));r.u.uBrilha.value=.25*(1-k)})
  await mov.anima(620,k=>{hora=h1+.3*k;boia();r.acende(.7*(1-k*.7))},curva.sai)
  mov.anima(360,k=>{r.abre(1-k)},curva.entraSai).then(()=>toca('relogio-abre',{x:lugar.x,v:.6,vel:1.15}))
  await mov.anima(460,boia)
  aparece(amb.penumbra,.42,0,700,curva.suave)
  await mov.anima(420,k=>{r.position.lerpVectors(lugar,de,k);r.scale.setScalar(E*(1-.8*k));r.u.uSome.value=k*.9;lamp.poe(naTela(lugar,.3,0,1),cor,4,.2*(1-k))},curva.entra)
  r.visible=false;lamp.apaga();corpo?.u.uContra.value.setRGB(0,0,0);carta.u.uDestaque.value=vitima.u.uDestaque.value=0
  await desfaz()
 }

 // ---------- Códice de Outro Mundo ----------
 // Soma três dados ao defender. A floresta do livro corre até as perdições, os cipós as arrancam da terra e flores nascem no lugar.
 fx.codice=async(carta,vitima,corpo,{valores=[4,2],extras=[5,6,5],fichas,aoDefender}={})=>{
  const {fila,rola,forja,conta,recolhe}=fx.pecas,mapa=fx.mapa,cor=[.3,1,.62],casa=carta.pose(),pe=peDe(vitima,corpo).setY(.03),x=casa.pos.x,b=obj.brota.material.uniforms,mt=obj.mata.material.uniforms,c=obj.cipos,cu=c.material.uniforms,bo=obj.borboletas,bu=bo.material.uniforms
  const lugaresP=fichas||[[1.3,.6],[2.1,.05],[1.55,-.75]].map(([x,z])=>pe.clone().add(V(x,0,z))),eu=lugaresP.reduce((a,p)=>a.add(p),V()).divideScalar(lugaresP.length).setY(0)
  const volta=mapa.olhar(pe,[.7,3.3,5.9],[.5,.75,-.1],{ms:1100,k:camera.aspect<1?1:.7,fov:37}),alvos=await Promise.all(lugaresP.map((q,i)=>mov.espera(i*110).then(()=>mapa.pousa('Perdição',q,fichas?{de:.12,ms:120}:{de:1.8}))))
  carta.u.uCorBorda.value.setRGB(...cor);carta.uAura.uCorAura.value.setRGB(...cor);carta.auraAlvo=.8;carta.u.uDestaque.value=vitima.u.uDestaque.value=1
  toca('livro-abre',{x});aparece(amb.penumbra,0,.36,800,curva.suave)
  await carta.vai(mov,{pos:casa.pos.clone().add(V(0,.16,0)),escala:1.06},300,curva.sai);aparece(carta.u.uBorda,0,.8,400)
  // Luz de outro céu saindo da página.
  const lamp=amb.lampada(),chao=casa.pos.clone().setY(.2)
  toca('selva',{x});toca('brota',{x})
  b.uOrigem.value.copy(chao).add(V(0,.02,.35));b.uForca.value=1;b.uCresce.value=0;obj.brota.visible=true
  bu.uCentro.value.copy(chao).add(V(0,.7,.3));bu.uForca.value=0;bo.visible=true
  const polen=ritmo(26,()=>part.emite(2,()=>({p:chao.clone().add(V(sorteia(.6),sorteia(.1,1.1),sorteia(.8))),v:V(sorteia(.2),sorteia(.2,.8),sorteia(.2)),vida:sorteia(1,2.2),tam:sorteia(.012,.035),cor:Math.random()<.5?[.4,1.5,1.1]:[1.3,1.3,.5],tipo:BRILHO,turb:.35})))
  await mov.anima(1050,(_,k)=>{b.uCresce.value=curva.sai(k);bu.uForca.value=limita(k*1.6);polen();lamp.poe(chao.clone().add(V(0,.5,-.2)),[.25,.85,1],3,.26*limita(k*2))})
  // Os três dados que ele soma brotam da página.
  const lug=fila(valores.length+extras.length,V(pe.x+.6,0,pe.z+1.45),.6);let vive=true;(async()=>{while(vive)await mov.anima(200,polen)})()
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:lug.slice(0,valores.length)}),ex=await forja(extras,{ini:valores.length,lugares:lug.slice(valores.length),de:()=>chao.clone().add(V(0,.4,.2)),cor,osso:[.5,1.1,.62]})
  numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(camera.aspect<1?-1.1:.1,.6,0)),'#a8ffc4',1.1);await mov.espera(180);await conta(ds.concat(ex));await mov.espera(160);recolhe(ds.concat(ex));vive=false
  // O mato corre pela mesa até as perdições.
  toca('brota',{x:mistura(x,eu.x,.6),vel:1.12});let q=0;const ida=chao.clone().setY(.05),d=eu.clone().sub(ida)
  await mov.anima(520,(_,k)=>{
   polen();const n=Math.floor(k*26);for(;q<n;q++){const p=ida.clone().addScaledVector(d,q/26).add(V(sorteia(.15),0,sorteia(.25)));part.emite(5,()=>({p:p.clone(),v:V(sorteia(1),sorteia(1,2.8),sorteia(1)),vida:sorteia(.6,1.4),tam:sorteia(.05,.1),cor:[sorteia(.03,.12),sorteia(.25,.5),.04],tipo:PETALA,g:-5,ar:1.2,turb:.3}));poeira(p,.2,.2,2,[.05,.07,.03])}
   bu.uCentro.value.lerpVectors(chao,eu,k*.8).add(V(0,.8,.4))
  })
  mt.uOrigem.value.copy(eu);mt.uForca.value=1;mt.uCresce.value=0;obj.mata.visible=true
  // Os cipós sobem em volta delas e puxam junto com o investigador.
  c.position.copy(eu);c.visible=true;cu.uForca.value=.5;cu.uCresce.value=0;cu.uBate.value=0;cu.uRaio.value=1.12;cu.uAlto.value=1.15;cu.uFrente.value.set(0,-1)
  bu.uLongeX.value=1.7;bu.uLongeY.value=1.4;toca('cipo',{x:eu.x,v:.8});mov.anima(1000,k=>{cu.uCresce.value=k*.8;mt.uCresce.value=k*.7},curva.sai)
  for(const g of alvos){g.visible=false;mapa.maos.delete(g)}
  let puxou=false
  await mapa.defende({p:pe,corpo:corpo?.vivo?corpo:null,fichas:lugaresP,cor:forte(cor,1.1),espolio:true,camera:false,
   laco(k){if(!puxou&&k>.2){puxou=true;toca('cipo',{x:eu.x})}const t=limita(k);cu.uCresce.value=.8*(1-t*.85);cu.uBate.value=.35*Math.sin(t*26)*(1-t);cu.uForca.value=.5+1.4*t;mt.uVento.value=t*.8},
   aoEsmagar(){aoDefender?.();toca('brota',{x:eu.x,vel:1.1});mov.anima(700,k=>{mt.uCresce.value=.7+.45*k;mt.uVento.value=(1-k)**2;cu.uCresce.value=.12*(1-k)},curva.passa)
    // Onde estava a perdição, a terra floresce.
    for(const q of lugaresP)part.emite(34,()=>({p:q.clone().add(V(sorteia(.3),.05,sorteia(.3))),v:V(sorteia(1.4),sorteia(1.4,3.6),sorteia(1.4)),vida:sorteia(1.1,2.6),tam:sorteia(.05,.11),cor:Math.random()<.5?[.9,sorteia(.25,.5),.75]:[sorteia(.05,.2),sorteia(.35,.7),.12],tipo:PETALA,g:-2.4,ar:1.1,turb:.45}))}})
  volta(1100)
  // O outro mundo se recolhe para dentro da página.
  toca('brota',{x:eu.x,v:.7,vel:.85})
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);const m0=mt.uCresce.value
  mov.anima(900,k=>{mt.uCresce.value=m0*(1-k)},curva.entraSai).then(()=>{c.visible=obj.mata.visible=false})
  await mov.anima(1100,k=>{bu.uCentro.value.lerpVectors(eu,chao,k).add(V(0,.7,.3));bu.uLongeX.value=mistura(1.7,.7,k);if(k>.3){const t=(k-.3)/.7;b.uCresce.value=1-t;bu.uForca.value=1-t}lamp.poe(chao.clone().add(V(0,.5,-.2)),[.25,.85,1],3,.26*(1-k))},curva.suave)
  obj.brota.visible=bo.visible=false;lamp.apaga();carta.auraAlvo=0;aparece(carta.u.uBorda,.8,0,300);bu.uLongeX.value=1.1;bu.uLongeY.value=1.3
  toca('livro-abre',{x,v:.45,vel:1.2})
  await carta.vai(mov,casa,300,curva.entraSai);carta.u.uDestaque.value=vitima.u.uDestaque.value=0;toca('pousa',{x,v:.6})
 }

 // ---------- Perda de Vigor ----------
 // Uma estrela de varas queima sob o monstro, arranca a força dele e a devolve no golpe.
 fx.vigor=async(carta,alvo,vitima,corpo,{dano=2,desgaste,mata=false,aoAcertar}={})=>{
  const cor=[1,.46,.14],casa=centroDe(alvo),e=obj.estrela7,eu=e.material.uniforms,vl=obj.velas,u=alvo.u,x=casa.x;alvo.casa=casa.clone()
  const desfaz=await conjura(carta,cor)
  aparece(amb.penumbra,0,.62,800,curva.suave);u.uDestaque.value=carta.u.uDestaque.value=vitima.u.uDestaque.value=1
  e.position.set(casa.x,.017,casa.z);e.scale.setScalar(3.75);e.visible=true;eu.uForca.value=1;eu.uDesenha.value=0;eu.uFogo.value=1;eu.uGira.value=sorteia(.2)
  vl.poe(casa,1.74,-Math.PI/2+eu.uGira.value);vl.cor([.62,.5,.34],[1.5,.62,.14]);vl.mostra(true);vl.forca(0,0)
  toca('estrela-queima',{x});for(let i=0;i<4;i++)toca('vela',{x:x+sorteia(1.5),atraso:(.25+i*.22)/mov.velocidade,v:.8})
  const lamp=amb.lampada(),brasa=ritmo(18,()=>part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(.4,1.6);return {p:V(casa.x+Math.cos(a)*r,.05,casa.z+Math.sin(a)*r),v:V(sorteia(.15),sorteia(.5,1.7),sorteia(.15)),vida:sorteia(.7,1.6),tam:sorteia(.012,.032),cor:forte(cor,sorteia(1,3)),tipo:BRILHO,turb:.45}}))
  await mov.anima(1250,(_,k)=>{eu.uDesenha.value=k;vl.forca(limita(k*3),limita(k*1.6-.3));brasa();lamp.poe(casa.clone().setY(.7),cor,4,.55*k)})
  // O corpo se arqueia no ar enquanto a força sai dele.
  toca('suga-vigor',{x});const seco0=u.uSeco.value,orbe=amb.orbes.pega(maoDe(vitima,corpo),.1,cor,1);orbe.quaternion.copy(olha);corpo?.reage('conjura')
  const veia=ritmo(8,()=>part.emite(4,i=>{
   const p=mirar(alvo).add(naBola(.55)),ate=maoDe(vitima,corpo),vida=sorteia(.65,.95),arco=sorteia(.6,1.7)
   // A subida e a gravidade se compensam: o fio faz um arco e chega na mão.
   return {p,v:ate.sub(p).divideScalar(vida).add(V(0,arco*vida,0)),vida,tam:sorteia(.02,.07),cor:i%3?forte(cor,sorteia(.7,2.4)):[1.6,.16,.1],tipo:i%2?BRILHO:FAISCA,g:-2*arco}
  }))
  await mov.anima(fx.calmo?1300:1900,(_,k)=>{
   const s=Math.sin(limita(k*1.15)*Math.PI);brasa();if(k<.86)veia()
   u.uSeco.value=Math.max(seco0,.72*curva.suave(limita(k*1.3)));eu.uGira.value+=.004
   orbe.position.copy(maoDe(vitima,corpo));orbe.scale.setScalar(.12+.62*k*(1+.06*Math.sin(mov.tempo*31)))
   lamp.poe(casa.clone().setY(.8),cor,4,.55+.2*Math.sin(mov.tempo*19));if(corpo?.vivo)corpo.u.uContra.value.setRGB(...cor).multiplyScalar(k*.9)
   if(!fx.calmo){alvo.pos.set(casa.x+sorteia(.02)*s,casa.y+.55*curva.suave(limita(k*2.2)),casa.z);alvo.inclina.set(-.3*s+sorteia(.02)*s,.12*Math.sin(k*9)*s)}
  })
  // A devolução: a força volta em um só golpe.
  corpo?.reage('gesto');await mov.espera(corpo?.vivo?230:90)
  const p0=orbe.position.clone(),p1=mirar(alvo),via=new T.QuadraticBezierCurve3(p0,p0.clone().lerp(p1,.45).add(V(0,1.1,.3)),p1),q=V(),lq=amb.lampada()
  toca('lanca',{x:p0.x});const cauda=ritmo(6,()=>part.emite(5,()=>({p:q.clone().add(naBola(.18)),v:naBola(.9),vida:sorteia(.25,.8),tam:sorteia(.04,.14),cor:forte(cor,sorteia(.4,1.5)),tipo:BRILHO,turb:.4})))
  await mov.anima(270,k=>{via.getPoint(k,q);orbe.position.copy(q);cauda();lq.poe(q,cor,4,1.4)},curva.entra)
  orbe.visible=false;lq.apaga();if(corpo?.vivo)mov.anima(500,k=>corpo.u.uContra.value.setRGB(...cor).multiplyScalar(.9*(1-k)))
  toca('vigor-golpe',{x});impacto(alvo,p1,cor,{forca:.95,n:110,som:.7});fx.pecas.fere(alvo,dano,desgaste,aoAcertar);clareia(.14,[1,.6,.25],300);choque(p1,.06,720)
  amb.anel(mov,casa,8,forte(cor,1.6),700);amb.onda(mov,casa,cor,2);fumo(p1,12,[.07,.045,.035],{r:.5,tam:.7,vida:1.6})
  part.emite(60,()=>({p:p1.clone(),v:V(sorteia(4),sorteia(1.5,5.5),sorteia(4)),vida:sorteia(.7,1.8),tam:sorteia(.02,.06),cor:[1.4,.5,.14],tipo:CINZA,g:-6,ar:.9,turb:.4}))
  // As velas se apagam de uma vez, com a estrela.
  mov.anima(900,k=>{eu.uForca.value=1-k;eu.uFogo.value=1+2*(1-k)*k;lamp.poe(casa.clone().setY(.7),cor,4,.6*(1-k));vl.forca(1-curva.entra(k),Math.max(0,1-k*5))}).then(()=>{e.visible=false;vl.mostra(false);lamp.apaga()})
  aparece(amb.penumbra,.62,0,1000,curva.suave).then(()=>{u.uDestaque.value=carta.u.uDestaque.value=vitima.u.uDestaque.value=0})
  await mov.espera(300)
  if(mata)await fx.derrotar(alvo,{cor:[1,.4,.12]})
  else{aparece(u.uSeco,u.uSeco.value,0,1800,curva.entra);alvo.inclina.set(0,0);alvo.vai(mov,{pos:casa},400,curva.entra);await mov.espera(650)}
  corpo?.u.uContra.value.setRGB(0,0,0)
  await desfaz()
 }

 // ---------- Proteção da Pele ----------
 // Placas de luz se encaixam sobre a pele, dos pés à cabeça, e o golpe se quebra nelas.
 fx.pele=async(carta,monstro,vitima,corpo,{evita=2,aoEvitar}={})=>{
  const cor=[.2,.78,1.1],eu=vitima.pos.clone(),vivo=corpo?.vivo,desfaz=await conjura(carta,cor)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.5,800,curva.suave)
  const volta=vivo?chega(eu,corpo,camera.aspect<1?.92:.62,1000,1.05):()=>{},lamp=amb.lampada(),d=vivo?obj.duplo(corpo):null,es=magia.esfera,esu=es.material.uniforms
  toca('pele',{x:eu.x});corpo?.reage('conjura')
  const pe=peDe(vitima,corpo)
  if(d){d.u.uModo.value=1;d.u.uInfla.value=.022;d.u.uAbre.value=0;d.u.uForca.value=1;d.u.uTrinca.value=0;d.u.uGolpe.value.set(0,0,0,9);d.u.uPe.value=pe.y;d.u.uCor.value.setRGB(...cor);d.u.uMat.value.identity();d.mostra(true)}
  else{es.position.copy(eu).setY(.35);es.scale.setScalar(1.45);esu.uCor.value.setRGB(...cor);esu.uAneis.value.set(.4,0,0);esu.uForca.value=.7;esu.uAbre.value=0;es.visible=true;vitima.u.uCorBorda.value.setRGB(...cor);aparece(vitima.u.uBorda,0,1,900)}
  const sobe=ritmo(12,()=>part.emite(3,()=>{const a=sorteia(3.15),r=sorteia(.3,.8);return {p:V(pe.x+Math.cos(a)*r,.05,pe.z+Math.sin(a)*r),v:V(-Math.sin(a)*1.1,sorteia(1,2.6),Math.cos(a)*1.1),vida:sorteia(.5,1.2),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.8,2.6)),tipo:Math.random()<.5?FAISCA:BRILHO,ar:.7}}))
  await mov.anima(1330,(_,k)=>{sobe();if(d)d.u.uAbre.value=curva.suave(k);else esu.uAbre.value=k;lamp.poe(pe.clone().add(V(.5,.3+k*1.5,1)),cor,3.4,.16*Math.sin(limita(k*1.1)*Math.PI*.7))})
  amb.anel(mov,pe,4.4,forte(cor,.9),600);estilhaco(peitoDe(vitima,corpo),cor,24,2.6,{g:-3,tam:.02})
  await investe(monstro,vitima)
  // O golpe encontra a casca.
  const m=centroDe(monstro),f=m.sub(eu).setY(0).normalize(),p=peitoDe(vitima,corpo).addScaledVector(f,.22).add(V(0,.05,.12))
  toca('pele-segura',{x:eu.x});mov.sacode(.6);mov.congela(85);choque(p,.05,560);clareia(.12,[.6,.9,1],240);desvia(.008)
  if(d){const g=d.u.uGolpe.value;g.set(p.x,p.y,p.z,0);mov.anima(1100,k=>g.w=k);mov.anima(140,k=>d.u.uTrinca.value=.62*k,curva.sai)}else es.golpe(mov,f)
  if(vivo&&!fx.calmo)mov.anima(420,(_,k)=>{vitima.pos.copy(eu).add(V(-.16*Math.sin(k*Math.PI)*(1-k)*1.6,0,0))}).then(()=>vitima.pos.copy(eu))
  amb.clarao(mov,p,cor,3.4,520,.45);amb.onda(mov,eu,cor,1.6)
  part.emite(2,i=>({p:p.clone(),v:V(),vida:.16+i*.05,tam:i?.2:.5,cor:i?[3,4,4.4]:forte(cor,1.1),tipo:BRILHO}))
  // Cacos de luz voam para longe e caem devagar.
  part.emite(80,i=>{const v=V(f.x*2,.8,f.z*2).add(naBola(2.5));return {p:p.clone().add(naBola(.16)),v,vida:sorteia(.6,1.7),tam:sorteia(.02,.055),cor:forte(cor,sorteia(.8,2.8)),tipo:i%3?FAISCA:CINZA,ar:1.7,g:-3.4}})
  for(let i=0;i<9;i++)sol.solta('caco',{p:p.clone().add(naBola(.15)),v:V(f.x*1.7,1.8,f.z*1.4).add(naBola(1.5)),tam:sorteia(.08,.2),cor:[.25,.85,1.1],vida:sorteia(1.1,2),gira:11,quica:.4})
  monstro.corpo3d?.sofre?.(.5);numero(mov,evita+(evita>1?' evitados':' evitado'),p.clone().add(V(1.45,.9,.3)),'#a5ecff',1.2);aoEvitar?.()
  await mov.espera(900);volta(1100)
  toca('pele-solta',{x:eu.x});corpo?.reage('alivio')
  const some=ritmo(14,()=>part.emite(3,()=>({p:pe.clone().add(V(sorteia(.4),sorteia(.1,2),sorteia(.25))),v:V(sorteia(.3),sorteia(.4,1.4),sorteia(.3)),vida:sorteia(.6,1.4),tam:sorteia(.012,.036),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.4})))
  aparece(amb.penumbra,.5,0,900,curva.suave)
  await mov.anima(850,k=>{some();if(d){d.u.uAbre.value=1-k;d.u.uForca.value=1-k*.4}else{esu.uForca.value=.7*(1-k);vitima.u.uBorda.value=1-k}lamp.poe(pe.clone().add(V(.5,1.4,1)),cor,3.4,.1*(1-k))},curva.suave)
  if(d){d.solta();d.u.uTrinca.value=0}es.visible=false;lamp.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=monstro.u.uDestaque.value=0
  await desfaz()
 }

 // Some de um lugar e aparece em outro, com o retrato e o corpo.
 const luzDo=(corpo,cor)=>corpo?.u.uCorQueima.value.setRGB(cor[0]*.8,cor[1]*.8,cor[2]*.8)
 function forma(vitima,corpo,k){vitima.u.uDissolve.value=k<.002?0:k;if(corpo?.vivo)corpo.u.uDissolve.value=k<.002?0:k}

 // ---------- Viagem Astral ----------
 // O espectro deixa o corpo, passa pelos espaços da rota e chama o corpo no último.
 // rota: pontos da mesa, em ordem. O último é o destino.
 fx.astral=async(carta,vitima,corpo,{rota,aoChegar}={})=>{
  const cor=[.22,.72,1.15],eu=vitima.pos.clone(),vivo=corpo?.vivo,d=vivo?obj.duplo(corpo):null,desfaz=await conjura(carta,cor),fim=rota.at(-1).clone().setY(eu.y),pe=vivo?corpo.raiz.position.clone():eu.clone(),desce=vivo?corpo.recuo:0
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.55,900,curva.suave);corpo?.reage('conjura')
  toca('alma-sai',{x:eu.x});const lamp=amb.lampada()
  if(d){d.u.uModo.value=0;d.u.uInfla.value=.006;d.u.uForca.value=0;d.u.uAbre.value=1;d.u.uCor.value.setRGB(...cor);d.leva(pe,pe);d.mostra(true)}
  let onde=pe.clone(),antes=pe.clone()
  const q=new T.Quaternion(),corpoQ=new T.Quaternion(),peito=V()
  const cauda=ritmo(9,()=>part.emite(4,()=>({p:peito.clone().add(V(sorteia(.3),sorteia(-.7,.5),sorteia(.12)).applyQuaternion(olha)),v:naBola(.3),vida:sorteia(.5,1.3),tam:sorteia(.02,.075),cor:forte(Math.random()<.3?[.7,1.1,1.2]:cor,sorteia(.5,1.7)),tipo:BRILHO,turb:.35})))
  // Sem o modelo em 3D, quem viaja é um espírito azul.
  const alma=esp.espiritos,velho=alma.u.uCor.value.clone(),claro=alma.u.uClaro.value.clone()
  const poeAlma=(dt=1/60)=>{
   const vx=(onde.x-antes.x)/dt;antes.copy(onde);corpoQ.setFromAxisAngle(V(0,0,1).applyQuaternion(olha),limita(-vx*.085,-.85,.85));q.slerp(corpoQ,.16)
   peito.copy(onde).add(V(0,.95,.2));d?.leva(pe,onde,{quat:q});cauda();lamp.poe(peito.clone().add(V(0,.4,.6)),cor,3,.5)
  }
  if(!d){alma.u.uCor.value.setRGB(.2,.6,1);alma.u.uClaro.value.setRGB(.6,.95,1)}
  // Ela se ergue para fora do corpo, que perde a cor.
  let tAlma=mov.tempo;const sai=mov.tempo;if(!d)alma.solta({caminho:(t,p)=>p.copy(peito),vida:4.6,escala:.8,brilho:k=>Math.min(1,k*8,(1-k)*8)})
  const passa=()=>{const dt=Math.max(1/240,mov.tempo-tAlma);tAlma=mov.tempo;poeAlma(dt)}
  await mov.anima(fx.calmo?700:1050,k=>{if(d)d.u.uForca.value=limita(k*2);onde.copy(pe).add(V(.3*k,.62*k,.25*k));passa();vitima.u.uSemCor.value=.8*k},curva.suave)
  // O voo: um arco por espaço, com um toque de luz em cada um.
  const pontos=[onde.clone()];rota.forEach((p,i)=>{const c=V(p.x,.0,p.z+desce),a=pontos.at(-1);pontos.push(a.clone().lerp(c,.5).setY(.95),c.clone().setY(.3))})
  const via=new T.CatmullRomCurve3(pontos,false,'centripetal'),N=rota.length;let proximo=1
  toca('alma-voa',{x:0});const dur=fx.calmo?900:620*N+500
  const toque=i=>{const p=rota[i-1];toca('espaco',{x:p.x,variacao:Math.min(2,i-1)});amb.anel(mov,p,3.6,forte(cor,1.1),900);amb.onda(mov,p,cor,1.5);amb.clarao(mov,p.clone().setY(.8),cor,3,700,.7);part.emite(26,()=>{const a=sorteia(3.15);return {p:V(p.x+Math.cos(a)*.8,.05,p.z+Math.sin(a)*.8),v:V(0,sorteia(.8,2.6),0),vida:sorteia(.5,1.2),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.2}})}
  await mov.anima(dur,k=>{via.getPoint(k,onde);passa();if(proximo<=N&&k>=(proximo-.04)/N){toque(proximo);proximo++}},t=>mistura(t,curva.entraSai(t),.35))
  // O corpo se desfaz lá atrás e se refaz em volta dela.
  luzDo(corpo,cor);vitima.u.uCorQueima.value.setRGB(...cor);const longe=eu.clone().add(V(0,.9,.4))
  const fio=ritmo(7,()=>part.emite(5,()=>{const p=longe.clone().add(V(sorteia(.4),sorteia(.8),sorteia(.3))),vida=sorteia(.45,.7);return {p,v:peito.clone().sub(p).divideScalar(vida).add(V(0,1.1*vida,0)),vida,tam:sorteia(.02,.06),cor:forte(cor,sorteia(.7,2.2)),tipo:FAISCA,g:-2.2}}))
  toca('alma-chega',{x:fim.x});tAlma=mov.tempo
  await mov.anima(620,k=>{forma(vitima,corpo,k);fio();onde.copy(via.getPoint(1)).lerp(V(fim.x,pe.y,fim.z+desce),k);passa()},curva.suave)
  vitima.pos.copy(fim);vitima.casa&&=fim.clone();vitima.u.uSemCor.value=0
  mov.sacode(.35);clareia(.12,[.6,.85,1],320);choque(peito,.045,700);amb.anel(mov,fim,6,forte(cor,1.4),760);amb.onda(mov,fim,cor,1.8)
  part.emite(70,()=>{const v=naBola(1).normalize();return {p:peito.clone().add(naBola(.3)),v:v.multiplyScalar(sorteia(.8,3.4)),vida:sorteia(.6,1.6),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.8,2.8)),tipo:BRILHO,ar:1.5,turb:.4}})
  numero(mov,N+' espaços',fim.clone().add(V(0,1.6,.2)),'#a9dcff',1.15);aoChegar?.()
  if(vivo){corpo.u.uDissolve.value=0;corpo.u.uCorForma.value.setRGB(...cor)}
  await mov.anima(760,k=>{vitima.u.uDissolve.value=k>.6?0:.98*(1-k/.6);if(vivo)corpo.u.uForma.value=1-k;if(d)d.u.uForca.value=1-k;lamp.poe(peito.clone().add(V(0,.4,.6)),cor,3,.5*(1-k))},curva.suave)
  if(vivo){corpo.u.uCorForma.value.setRGB(...corpo.dados.magia);corpo.u.uCorQueima.value.setRGB(1,.36,.07);corpo.reage('alivio')}
  vitima.u.uCorQueima.value.setRGB(1,.36,.07);d?.solta();lamp.apaga();if(!d){alma.u.uCor.value.copy(velho);alma.u.uClaro.value.copy(claro)}
  aparece(amb.penumbra,.55,0,800,curva.suave).then(()=>carta.u.uDestaque.value=vitima.u.uDestaque.value=0)
  await desfaz()
 }

 // ---------- Encontrar Portal ----------
 // Velas, um lago de luz em pé e um passo para dentro. A saída se abre no destino.
 fx.portal=async(carta,vitima,corpo,{destino,aoChegar}={})=>{
  const cor=[.16,.62,1.1],eu=vitima.pos.clone(),vivo=corpo?.vivo,desfaz=await conjura(carta,cor),fim=destino.clone().setY(eu.y),vl=obj.velas,pe=peDe(vitima,corpo)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.6,900,curva.suave)
  vl.poe(V(eu.x,0,eu.z+.1),1.3,.62,5);vl.cor([.55,.2,.12],[1.5,.55,.12]);vl.mostra(true);vl.forca(0,0)
  const roda=amb.runas.pega(V(eu.x,.03,eu.z),3.9,cor,0),r=roda.material.uniforms;r.uAbre.value=0
  for(let i=0;i<3;i++)toca('vela',{x:eu.x,atraso:(.05+i*.16)/mov.velocidade})
  await mov.anima(620,k=>{vl.forca(limita(k*2),limita(k*2-.7));r.uAbre.value=k*1.1;r.uForca.value=k*.9},curva.suave)
  const lamps=[amb.lampada(),amb.lampada()]
  // Abre um dos portais em volta de um ponto. k também acende a mesa.
  const abre=(i,p,E,ms,x)=>{const m=obj.portais[i],u=m.material.uniforms;m.position.copy(p);m.quaternion.copy(olha);m.scale.setScalar(E);m.visible=true;u.uSemente.value=sorteia(0,9);u.uCor.value.setRGB(...cor);u.uForca.value=1;u.uPuxa.value=0
   toca('portal-abre',{x});return mov.anima(ms,k=>{u.uAbre.value=Math.max(.001,k);lamps[i].poe(p.clone().add(V(0,.3,.9)),cor,4.6,.26*k)},curva.passa)}
  const borda=(i,E,n,dentro)=>part.emite(n,()=>{const m=obj.portais[i],a=sorteia(3.15),R=E*.37*m.material.uniforms.uAbre.value*(dentro?sorteia(1.1,2):1),q=V(Math.cos(a)*R,Math.sin(a)*R,.05),t=V(-Math.sin(a),Math.cos(a),0).multiplyScalar(sorteia(1,2.4));if(dentro)t.addScaledVector(q,-2.6);else t.addScaledVector(q,sorteia(.2,.9));return {p:q.applyQuaternion(olha).add(m.position),v:t.applyQuaternion(olha),vida:sorteia(.35,.9),tam:sorteia(.012,.04),cor:forte(cor,sorteia(1,3)),tipo:Math.random()<.6?FAISCA:BRILHO,ar:.9}})
  const fecha=(i,E,ms=420)=>{const m=obj.portais[i],u=m.material.uniforms,a=u.uAbre.value,p=m.position.clone();toca('portal-fecha',{x:p.x})
   return mov.anima(ms,k=>{u.uAbre.value=Math.max(.001,a*(1-k));u.uPuxa.value=1;lamps[i].poe(p,cor,4.6,.26*(1-k*.4))},curva.entra).then(()=>{m.visible=false;lamps[i].apaga();choque(p,.05,560);mov.sacode(.35);clareia(.12,[.5,.85,1],240);amb.clarao(mov,p,cor,4.6,520,1);part.emite(50,()=>({p:p.clone(),v:naBola(1).normalize().multiplyScalar(sorteia(1.4,5)),vida:sorteia(.4,1.1),tam:sorteia(.014,.04),cor:forte(cor,sorteia(1,3.4)),tipo:FAISCA,ar:1.8}))})}
  const E0=3.7,E1=3.1,p0=naTela(V(eu.x,eu.y,eu.z),0,1,.25),p1=naTela(fim,0,.92,.25),giraB=ritmo(16,()=>borda(0,E0,3))
  corpo?.reage('conjura');await abre(0,p0,E0,900,eu.x)
  await mov.anima(620,()=>{giraB();r.uForca.value=.9})
  // O vento puxa as chamas, a carta e quem está sobre ela.
  toca('portal-passa',{x:eu.x});const u0=obj.portais[0].material.uniforms,q0=vitima.quat.clone();luzDo(corpo,cor);vitima.u.uCorQueima.value.setRGB(...cor);vitima.semSombra=true
  const some=k=>{const s=Math.max(.02,1-k);if(vivo){corpo.raiz.scale.setScalar(s)}forma(vitima,corpo,limita((k-.45)/.55)*.98)}
  mov.anima(520,k=>u0.uPuxa.value=k)
  mov.anima(700,k=>vl.forca(1,1-k))
  await vitima.vai(mov,{pos:p0.clone().add(V(0,0,vivo?-.1:0)),escala:.16,quat:q0.clone().slerp(olha,.8)},760,t=>t*t*(2.2*t-1.2)+0,{durante:(k,t)=>{some(curva.entra(t));borda(0,E0,3,true)}})
  vitima.visivel(false);if(vivo)corpo.raiz.visible=false
  part.emite(40,()=>({p:p0.clone(),v:naBola(1).normalize().multiplyScalar(sorteia(.8,3)),vida:sorteia(.3,.8),tam:sorteia(.02,.05),cor:forte(cor,sorteia(1,3)),tipo:BRILHO,ar:1.5}))
  const f0=fecha(0,E0);mov.anima(700,k=>{r.uForca.value=.9*(1-k);vl.forca(1-k,0);if(k===1){roda.visible=false;vl.mostra(false)}});await mov.espera(260)
  // Do outro lado da mesa.
  const giraC=ritmo(16,()=>borda(1,E1,3)),a1=abre(1,p1,E1,700,fim.x);await f0;await a1;await mov.anima(180,giraC)
  toca('portal-passa',{x:fim.x,vel:1.12});vitima.poe({pos:p1,escala:.16,quat:q0.clone().slerp(olha,.8)});vitima.visivel(true);if(vivo)corpo.raiz.visible=true
  await vitima.vai(mov,{pos:fim,escala:1,quat:q0},560,curva.sai,{arco:.25,durante:(k,t)=>{const s=limita(t*1.3);if(vivo)corpo.raiz.scale.setScalar(Math.max(.02,curva.sai(s)));forma(vitima,corpo,(1-s)*.9);giraC()}})
  forma(vitima,corpo,0);if(vivo)corpo.raiz.scale.setScalar(1);vitima.casa&&=fim.clone()
  toca('pousa',{x:fim.x});poeira(fim,1.75,1.75,28,[.06,.09,.13]);mov.sacode(.22);amb.onda(mov,fim,cor,1.6);numero(mov,'Atravessou',fim.clone().add(V(-.1,1.6,.3)),'#9fdcff',1.15);aoChegar?.();corpo?.reage('alivio')
  await mov.anima(420,giraC);await fecha(1,E1,460)
  corpo?.u.uCorQueima.value.setRGB(1,.36,.07);vitima.u.uCorQueima.value.setRGB(1,.36,.07)
  aparece(amb.penumbra,.6,0,800,curva.suave).then(()=>carta.u.uDestaque.value=vitima.u.uDestaque.value=0)
  await desfaz()
 }
 return fx
}
