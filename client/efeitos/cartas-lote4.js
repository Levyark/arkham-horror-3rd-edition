// Quarto lote, primeira metade: fx.fe, fx.analgesicos, fx.coelho, fx.pagina, fx.pergaminho, fx.tomo e fx.escritura.
// Uma carta que soma pontos a uma habilidade soma dados. Os resultados chegam prontos, em valores e extras.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,PETALA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2

export function criarLote4({fx,mov,part,amb,obj3,obj4,camera,numero}){
 const {V,gira,naBola,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,olha,conjura,choque,fumo,centroDe,chega,naTela,peDe,peitoDe,maoDe,investe,fila,rola,acende,escurece,conta,recolhe,vira,sucessos,total,quina,TAM}=fx.pecas
 const {dados}=obj3,OURO=[1.2,.8,.26],LADO=V(2.18,.06,-1.12)
 const emPe=()=>camera.aspect<1

 // ---------- ajudas ----------
 // Aproxima a câmera: pos e alvo contam a partir de p.
 function foca(p,pos,alvo,{k=.6,ms=1000,fov=36}={}){
  if(fx.calmo)return ()=>Promise.resolve()
  if(emPe())k=Math.min(.94,k*1.45)
  const c=fx.cine;c.pos.copy(p).add(V(...pos).multiplyScalar(emPe()?1.26:1));c.alvo.copy(p).add(V(...alvo));c.fov=fov;c.rola=0
  mov.anima(ms,q=>c.k=k*q,curva.entraSai)
  return (volta=900)=>mov.anima(volta,q=>c.k=k*(1-q),curva.entraSai)
 }
 // A carta sai do lugar e fica acesa enquanto o objeto dela age. Devolve como guardar.
 async function ergue(carta,cor,alto=.25){
  const casa=carta.pose(),x=casa.pos.x,u=carta.u
  u.uDestaque.value=1;u.uCorBorda.value.setRGB(...cor);aparece(u.uBorda,0,.65,300);toca('pega',{x})
  await carta.vai(mov,{pos:casa.pos.clone().add(V(0,alto,0)),escala:1.04},240,curva.sai)
  return async()=>{aparece(u.uBorda,u.uBorda.value,0,320);await carta.vai(mov,casa,280,curva.entraSai);toca('pousa',{x,v:.55});u.uDestaque.value=0}
 }
 // Um objeto viaja em arco de um lugar a outro.
 function voa(o,{de=o.position.clone(),ate,q0=o.quaternion.clone(),q1=q0,e0=o.scale.x,e1=e0,ms=700,arco=.6,voltas=1,cada,ease=curva.entraSai}){
  o.visible=true
  return mov.anima(fx.calmo?ms*.75:ms,(k,t)=>{
   o.position.lerpVectors(de,ate,k);o.position.y+=Math.sin(t*Math.PI)*arco;o.quaternion.slerpQuaternions(q0,q1,curva.suave(t))
   if(voltas&&!fx.calmo)o.quaternion.multiply(gira(0,VOLTA*voltas*(1-curva.sai(t)),0));o.scale.setScalar(mistura(e0,e1,k));cada?.(k,t)
  },ease)
 }
 const faiscas=(p,cor,n=2,r=.4,sobe=.5)=>part.emite(n,()=>({p:p.clone().add(naBola(r)),v:naBola(.35).add(V(0,sorteia(.1,sobe),0)),vida:sorteia(.5,1.2),tam:sorteia(.012,.036),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,turb:.35}))
 // Dados a mais: a luz da carta corre até a mesa e se fecha num dado.
 async function forja(valores,{ini,lugares,de,cor=OURO,osso=[1.25,.86,.34],som='forja'}){
  const lista=valores.map((v,i)=>({m:dados[ini+i],u:dados[ini+i].u,v,p:lugares[i].clone(),q:dados.face(v,sorteia(.3))}))
  await Promise.all(lista.map(async(d,i)=>{
   await mov.espera(i*230);toca(som,{x:d.p.x,vel:1+i*.09})
   const p0=typeof de==='function'?de(i):de,alto=d.p.clone().add(V(0,1.05,0)),via=new T.QuadraticBezierCurve3(p0.clone(),p0.clone().lerp(alto,.5).add(V(0,.7,0)),alto),q=V()
   const corre=ritmo(6,()=>part.emite(5,()=>({p:q.clone().add(naBola(.09)),v:naBola(.5),vida:sorteia(.25,.7),tam:sorteia(.02,.075),cor:forte(cor,sorteia(.7,2.4)),tipo:BRILHO})))
   await mov.anima(420,k=>{via.getPoint(k,q);corre()},curva.entraSai)
   const {m,u}=d;m.visible=true;m.scale.setScalar(TAM);for(const k of ['uAcende','uApaga'])u[k].value=0;u.uOsso.value.setRGB(...osso);u.uLuz.value.setRGB(...cor);u.uCor.value.setRGB(...cor);u.uSome.value=1;u.uBrilha.value=1.4
   const eixo=V(sorteia(),1,sorteia()).normalize(),g=new T.Quaternion(),junta=ritmo(10,()=>part.emite(3,()=>{const v=naBola(1).normalize().multiplyScalar(.62);return {p:alto.clone().add(v),v:v.multiplyScalar(-2.4),vida:.27,tam:sorteia(.016,.045),cor:forte(cor,sorteia(1,3)),tipo:BRILHO}}))
   await mov.anima(430,(_,k)=>{junta();u.uSome.value=1-k;m.position.copy(alto);m.quaternion.copy(d.q).premultiply(g.setFromAxisAngle(eixo,(1-k)*(fx.calmo?1:5)))})
   await mov.anima(230,k=>{m.position.lerpVectors(alto,d.p,k)},curva.entra)
   m.position.copy(d.p);m.quaternion.copy(d.q);toca('dado',{x:d.p.x});poeira(d.p.clone().setY(0),.4,.4,8,[.2,.17,.12]);amb.anel(mov,d.p,1.5,forte(cor,.7),420,.8);mov.sacode(.1);aparece(u.uBrilha,1.4,.25,500)
  }))
  return lista
 }
 const soma=(lista,extra,p,cor='#ffe08a')=>numero(mov,sucessos(total(lista.concat(extra))),p.clone().add(V(0,1.05,.1)),cor,1.2)

 // A pista: escondida, revelada e levada para a folha do cenário.
 const ficha=obj4.ficha
 async function poeFicha(p){
  const u=ficha.u;ficha.visible=true;u.uSome.value=0;u.uAcende.value=0;u.uVelada.value=1;u.uCor.value.setRGB(.5,1.1,.35);ficha.scale.setScalar(1.25);ficha.quaternion.copy(gira(0,0,0))
  await mov.anima(300,(_,k)=>{ficha.position.copy(p).setY(p.y+1.6*(1-k*k));ficha.rotation.set(.5*(1-k),0,.35*(1-k))});ficha.position.copy(p);toca('ficha',{x:p.x});poeira(p.clone().setY(0),1,1,12)
 }
 async function revelaFicha(p,cor=[.75,1.5,.45]){
  toca('pista',{x:p.x});const u=ficha.u;amb.anel(mov,p,3,forte(cor,.9),620);amb.clarao(mov,p.clone().add(V(0,.9,.3)),cor,2.8,700,.6)
  part.emite(34,()=>{const a=sorteia(3.15);return {p:p.clone().add(V(Math.cos(a)*.6,.1,Math.sin(a)*.6)),v:V(Math.cos(a)*sorteia(.3,1.4),sorteia(.5,2),Math.sin(a)*sorteia(.3,1.4)),vida:sorteia(.5,1.2),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,ar:1}})
  await mov.anima(620,(_,k)=>{u.uVelada.value=1-curva.suave(k);u.uAcende.value=1.3*Math.sin(Math.min(1,k*1.2)*Math.PI*.72);ficha.position.y=p.y+.4*Math.sin(k*Math.PI);ficha.rotation.x=fx.calmo?0:VOLTA*curva.entraSai(k)})
  ficha.rotation.set(0,0,0);ficha.position.copy(p)
 }
 async function levaFicha(){
  const u=ficha.u,p=ficha.position.clone(),longe=V(p.x*.35,1.1,-5.4),q=V(),via=new T.QuadraticBezierCurve3(p,p.clone().lerp(longe,.35).add(V(.7,1.5,0)),longe)
  toca('pista-vai',{x:p.x});const cauda=ritmo(10,()=>part.emite(3,()=>({p:q.clone().add(naBola(.3)),v:naBola(.3),vida:sorteia(.4,1),tam:sorteia(.014,.045),cor:forte([.75,1.5,.45],sorteia(.6,2)),tipo:BRILHO,turb:.3})))
  await mov.anima(700,(k,t)=>{via.getPoint(k,q);ficha.position.copy(q);ficha.rotation.set(.35*t,fx.calmo?0:t*5,0);u.uSome.value=limita(t*3-2);cauda()},curva.entra)
  ficha.visible=false;u.uSome.value=u.uAcende.value=0;ficha.rotation.set(0,0,0)
 }
 Object.assign(fx.pecas,{foca,ergue,voa,forja,soma,faiscas,poeFicha,revelaFicha,levaFicha,LADO,emPe})

 // ---------- Amuleto de Fé ----------
 // O cordão envolve o investigador. As medalhas bebem o horror, tilintam uma a uma e devolvem luz.
 fx.fe=(carta,monstro,vitima,corpo,{aoSofrer,aoCurar}={})=>fx.horror(monstro,vitima,{valor:1,defesa:async({alvo,tu,h,goteja,lamp})=>{
  const a=obj4.amuleto,volta=foca(peDe(vitima,corpo),[1.1,3.5,5.2],[.55,1,0],{k:.62,ms:900}),casa=carta.pose(),x=casa.pos.x,luz=[1.3,.86,.32],pe=peDe(vitima,corpo),lugar=naTela(pe.clone().setY(1.95),emPe()?.2:.5,.3,.8),h0=h.value,c0=tu.uCresce.value,r0=tu.uRaio.value
  const guarda=await ergue(carta,luz);let f=.25;a.some(0);a.brilha(.25,luz);a.medalhas.forEach(m=>m.u.uAcende.value=0)
  const vivo=()=>{a.balanca(mov.tempo*1.6,f);goteja()}
  toca('medalhas',{x})
  await voa(a,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:olha.clone(),e0:.3,e1:1.12,ms:760,arco:.7,voltas:1,cada:vivo})
  // Os fios de sombra entram nas medalhas.
  toca('fe-bebe',{x:alvo.x});const bocas=a.medalhas.map(m=>m.getWorldPosition(V()).add(V(0,-.3,0))),fio=ritmo(7,()=>part.emite(4,()=>{const g=Math.random()*VOLTA,b=bocas[Math.floor(Math.random()*7)],p=V(alvo.x+Math.cos(g)*1.9,sorteia(.4,2.3),alvo.z+Math.sin(g)*1.7),vida=sorteia(.35,.6);return Math.random()<.45?{p,v:b.clone().sub(p).divideScalar(vida),vida,tam:sorteia(.2,.42),cor:[.008,.035,.026],tipo:FUMACA}:{p,v:b.clone().sub(p).divideScalar(vida),vida,tam:sorteia(.02,.06),cor:forte([.2,1.1,.65],sorteia(.7,2)),tipo:BRILHO}}))
  await mov.anima(fx.calmo?600:900,k=>{f=.25+.75*k;vivo();fio();tu.uAperta.value=.7*k;h.value=mistura(h0,h0*1.15,k);a.brilha(.25*(1-k)+.35*k,[.2,1.1,.65])},curva.entra)
  carta.u.uSemCor.value=.7;aparece(carta.u.uSemCor,.7,0,900);numero(mov,'−1',carta.pos.clone().add(V(0,.55,-.2)),'#7fc4ff',1.05);aoSofrer?.();toca('aperta',{x,v:.45})
  // Uma por uma elas respondem.
  const ordem=[3,2,4,1,5,0,6];a.brilha(.15,luz)
  for(let i=0;i<7;i++){
   const m=a.medalhas[ordem[i]],p=bocas[ordem[i]];toca('medalha',{x:p.x,variacao:i%4,vel:1+i*.045,v:.75+i*.04});aparece(m.u.uAcende,0,.42,220,curva.sai);faiscas(p,luz,7,.12,.9);amb.clarao(mov,p,luz,1.8,300,.15)
   await mov.anima(105,k=>{f=1-.5*(i+k)/7;vivo();tu.uAperta.value=.7*(1-(i+k)/7)})
  }
  toca('fe-luz',{x:alvo.x});mov.sacode(.3);clareia(.14,[1,.86,.55],420);choque(lugar,.035,800);amb.onda(mov,alvo,luz,1.8);amb.anel(mov,alvo,7,forte(luz,1.2),820)
  const roda=amb.runas.pega(naTela(pe.clone().setY(1.35),0,.1,-.7),3.9,luz,0),r=roda.material.uniforms;roda.quaternion.copy(olha);r.uAbre.value=1.1
  const chuva=ritmo(9,()=>part.emite(4,()=>({p:pe.clone().add(V(sorteia(1.1),sorteia(1.2,3.2),sorteia(.6))),v:V(sorteia(.12),sorteia(-.9,-.3),0),vida:sorteia(.7,1.5),tam:sorteia(.012,.04),cor:forte(luz,sorteia(.8,3)),tipo:BRILHO,turb:.25})))
  aparece(amb.penumbra,.72,.3,600);corpo?.reage('alivio');numero(mov,'+1',peitoDe(vitima,corpo).clone().add(V(.75,.75,.3)),'#ffe9a8',1.25);aoCurar?.()
  await mov.anima(980,k=>{f=.5*(1-k*.7);vivo();chuva();h.value=h0*(1-k);tu.uCresce.value=mistura(c0,.1,k);tu.uRaio.value=mistura(r0,2.2,k);r.uForca.value=.85*Math.sin(Math.min(1,k*1.3)*Math.PI*.75);roda.rotateZ(.012);lamp.poe(alvo.clone().setY(1.3),luz,3.8,.28*Math.sin(k*Math.PI))},curva.sai)
  roda.visible=false;roda.rotation.set(-Math.PI/2,0,0);volta(900)
  toca('medalhas',{x:alvo.x,v:.6,vel:1.12});await voa(a,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.3,ms:560,arco:.5,voltas:0,cada:k=>{vivo();a.some(limita(k*2.4-1.4));a.medalhas.forEach(m=>m.u.uAcende.value=.42*(1-k))}})
  a.visible=false;tu.uRaio.value=r0;guarda()
 }})

 // ---------- Analgésicos ----------
 // O golpe entra e a dor pulsa na mesa toda. Dois comprimidos, e o silêncio.
 fx.analgesicos=async(carta,monstro,vitima,corpo,{dano=1,aoSofrer}={})=>{
  const vivo=corpo?.vivo,eu=vitima.pos.clone(),pe=peDe(vitima,corpo),u=vitima.u,cu=corpo?.u,dor=[1.5,.08,.04],calma=[1,.92,.72],l=obj4.lata,casa=carta.pose(),x=casa.pos.x
  u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.35,600,curva.suave)
  const volta=vivo?chega(eu,corpo,emPe()?.93:.55,1000,1.05):()=>{}
  await investe(monstro,vitima)
  const peito=peitoDe(vitima,corpo);toca('garras',{x:eu.x});toca(corpo?.dados.voz?.dor||'dor',{x:eu.x,atraso:.08});corpo?.reage('dano');mov.sacode(.75);mov.congela(80);desvia(.014,500);clareia(.12,[1,.2,.12],260)
  const garra=amb.cortes.pega(naTela(peito,.05,0,.5),1.9,[1.6,.12,.08],1);garra.quaternion.copy(olha);mov.anima(520,k=>{garra.material.uniforms.uK.value=k;if(k===1)garra.visible=false})
  estilhaco(peito,[1.3,.08,.05],34,3.6,{tam:.024});aparece(u.uGolpe,1,0,420)
  // Cada batida acende tudo de vermelho.
  const lamp=amb.lampada();let batendo=true,forca=1
  const bate=async()=>{while(batendo){
   toca('coracao',{x:eu.x,v:.55+.45*forca});amb.anel(mov,pe,4.6,forte(dor,.9*forca),620,.9);if(forca>.5)desvia(.006*forca,300)
   await mov.anima(fx.calmo?760:640,(_,k)=>{const p=(Math.exp(-k*7)+.7*Math.exp(-((k-.3)**2)*160))*forca;lamp.poe(pe.clone().setY(1.6),dor,5,p*1.1);if(vivo)cu.uGolpe.value=.75*p;u.uGolpe.value=.6*p;if(!vivo)vitima.escala=1+.03*p})
  }if(vivo)cu.uGolpe.value=0;u.uGolpe.value=0;lamp.apaga();vitima.escala=1}
  const fim=bate();aparece(amb.penumbra,.35,.62,500)
  await mov.espera(fx.calmo?400:760)
  // A lata.
  const guarda=await ergue(carta,calma),lugar=naTela(pe.clone().setY(1.35),emPe()?.1:1.35,emPe()?-.05:-.15,.9),qL=olha.clone().multiply(gira(-.35,-.3,-.06))
  l.u.uSome.value=0;l.abre(0);toca('lata-pega',{x});await voa(l,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:qL,e0:.4,e1:emPe()?.6:1.02,ms:640,arco:.6,voltas:1})
  if(!fx.calmo){toca('lata-chacoalha',{x:lugar.x});await mov.anima(360,(_,k)=>{l.position.copy(lugar).add(V(Math.sin(k*38)*.05*(1-k),Math.abs(Math.sin(k*19))*.09,0));l.quaternion.copy(qL).multiply(gira(0,0,Math.sin(k*38)*.09*(1-k)))})}
  toca('lata-abre',{x:lugar.x});await mov.anima(260,k=>l.abre(k),curva.passa)
  const boca=()=>vivo?corpo.cabeca().add(V(.02,.02,.16)):eu.clone().add(V(0,.4,-.2))
  await Promise.all(obj4.pilulas.map(async(p,i)=>{
   await mov.espera(i*210);p.visible=true;p.u.uSome.value=0;p.u.uBrilha.value=.4;p.u.uCor.value.setRGB(...calma);p.scale.setScalar(1.05);toca('pilula',{x:lugar.x,vel:1+i*.08})
   const de=l.localToWorld(V(-.1+i*.2,.11,.1)),alto=de.clone().add(V(-.15,.85,.15)),q=V(),brilho=ritmo(16,()=>faiscas(p.position,calma,1,.05,.2))
   await mov.anima(620,(_,k)=>{const via=new T.QuadraticBezierCurve3(de,alto,boca());via.getPoint(curva.suave(k),q);p.position.copy(q);p.quaternion.copy(olha).multiply(gira(k*9+i,k*6,0));p.scale.setScalar(1.05*(1-.55*limita(k*3-2)));brilho()})
   p.visible=false;toca('engole',{x:eu.x,v:.6+i*.4,vel:1+i*.05})
  }))
  // Uma última batida, longe, e a onda morna que apaga o vermelho.
  forca=.35;batendo=false;await fim;toca('alivio-onda',{x:eu.x});corpo?.reage('alivio')
  amb.onda(mov,pe,calma,1.7);amb.anel(mov,pe,8.5,forte(calma,.9),1250,.9);choque(pe.clone().setY(.8),.02,1100);aparece(amb.penumbra,.62,.12,1100,curva.suave)
  part.emite(46,()=>{const a=sorteia(3.15),r=sorteia(.3,1.1);return {p:V(pe.x+Math.cos(a)*r,sorteia(.1,2.2),pe.z+Math.sin(a)*r*.6),v:V(Math.cos(a)*.5,sorteia(.1,.6),Math.sin(a)*.4),vida:sorteia(.9,2),tam:sorteia(.012,.04),cor:forte(calma,sorteia(.6,1.8)),tipo:BRILHO,ar:.8,turb:.2}})
  await mov.anima(700,k=>lamp.poe(pe.clone().setY(1.7),calma,4,.2*Math.sin(k*Math.PI)))
  // O dano fica na carta.
  const f0=carta.u;f0.uFoco.value.set(.5,.6);aparece(f0.uDano,f0.uDano.value,Math.min(1.6,f0.uDano.value+.45),300);numero(mov,'−'+dano,carta.pos.clone().add(V(0,.55,-.2)),'#ff7a5a',1.1);aoSofrer?.(dano);toca('acerta',{x,v:.45});volta(1000)
  toca('lata-abre',{x:lugar.x,vel:.9,v:.8});await mov.anima(200,k=>l.abre(1-k),curva.entra)
  await voa(l,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:520,arco:.4,voltas:0,cada:k=>l.u.uSome.value=limita(k*2.6-1.6)})
  l.visible=false;lamp.apaga();aparece(amb.penumbra,.12,0,500);u.uDestaque.value=monstro.u.uDestaque.value=0;await guarda()
 }

 // ---------- Pé de Coelho ----------
 // O amuleto desce balançando, bate duas vezes na mesa e o dado que falhou salta até uma face boa.
 fx.coelho=async(carta,{valores=[3,2,5],qual=1,novo=6,aoRerrolar}={})=>{
  const cor=[.45,1.25,.35],c=obj4.coelho,centro=V(-1.7,0,-1.05),guarda=await ergue(carta,cor),x=centro.x
  aparece(amb.penumbra,0,.4,900,curva.suave);const volta=foca(centro,[.35,3.1,4.5],[.1,.72,0],{k:.72,ms:1000})
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro,.8)}),d=ds[qual]
  for(const o of ds)if(o.v>=fx.sucesso)acende(o);else if(o!==d)escurece(o,.6)
  await mov.espera(280)
  const E=1.12,CH=2.52*E,ap=centro.clone().add(V(ds[qual].p.x-centro.x,CH+.55,-.62)),alto=ap.clone().add(V(0,3.4,0)),mexe=c.u.uMexe.value,lamp=amb.lampada();let av=0,ang=0
  c.some(0);c.u.uBrilha.value=.35;c.u.uCor.value.setRGB(...cor);c.visible=true;c.scale.setScalar(E);c.position.copy(alto);toca('corrente',{x})
  // Pêndulo com inércia: o pelo atrasa em relação ao corpo.
  const balanca=(a,s=0)=>{av=a-ang;ang=a;c.rotation.set(s,.25*Math.sin(mov.tempo*1.3),a);mexe.x=mistura(mexe.x,limita(-av*22,-1.6,1.6),.25);mexe.z=mistura(mexe.z,.2,.2)}
  await mov.anima(fx.calmo?600:920,(k,t)=>{c.position.lerpVectors(alto,ap,k);balanca((fx.calmo?.15:.62)*Math.cos(t*8.5)*(1-t*.45));lamp.poe(ap.clone().setY(1.2),cor,3.2,.3*t)},curva.sai)
  const poe=(b)=>{c.position.y=ap.y-(.55-.03)*b}
  for(let i=0;i<2;i++){
   await mov.anima(210,k=>{balanca(.34*(1-k)*(i?-1:1));poe(-.35*Math.sin(k*Math.PI)*(1-k)+k)},curva.entra)
   // Uma batida surda; os dados pulam no lugar.
   toca('coelho-bate',{x,variacao:i});mov.sacode(.3+.15*i);const chao=V(ap.x,0,ap.z);poeira(chao,.7,.6,26,[.22,.19,.14]);amb.anel(mov,chao,2.8+i*1.4,forte(cor,.9+i*.4),560);amb.onda(mov,chao,cor,.7+i*.5);mexe.y=1.6
   for(const o of ds)if(o!==d||!i)mov.anima(230,(_,k)=>{o.m.position.y=o.p.y+(.13+.08*i)*Math.sin(k*Math.PI)})
   if(i)break
   await mov.anima(300,k=>{balanca(-.34*k);poe(1-k);mexe.y*=.85},curva.sai)
  }
  // O dado azarado voa alto, com os trevos.
  toca('sorte',{x});d.u.uLuz.value.setRGB(...cor);d.u.uCor.value.setRGB(...cor);d.u.uBrilha.value=.9;const trevos=ritmo(26,()=>part.emite(3,()=>({p:d.m.position.clone().add(naBola(.2)),v:naBola(1.5).add(V(0,1.1,0)),vida:sorteia(1,2.1),tam:sorteia(.05,.12),cor:[sorteia(.08,.2),sorteia(.42,.8),sorteia(.08,.16)],tipo:PETALA,g:-1.7,ar:1,turb:.6})))
  mov.anima(420,k=>{poe(1-k*.7);balanca(.2*Math.sin(k*5));mexe.y*=.8},curva.sai)
  let virou=false;const pulo=vira(d,novo,{alto:1.35,voltas:fx.calmo?1:3,ms:fx.calmo?620:880}).then(()=>virou=true)
  while(!virou)await mov.anima(60,()=>{trevos();faiscas(d.m.position,cor,1,.2,.4)})
  await pulo;aparece(d.u.uBrilha,.9,0,500);acende(d,cor,1.15);mov.sacode(.22);amb.clarao(mov,d.p.clone().add(V(0,.8,.2)),cor,2.8,600,.7)
  part.emite(26,()=>({p:d.p.clone().add(naBola(.2)),v:naBola(2).add(V(0,2.3,0)),vida:sorteia(1,2),tam:sorteia(.05,.12),cor:[sorteia(.08,.2),sorteia(.42,.8),.12],tipo:PETALA,g:-2.4,ar:1.2,turb:.6}))
  numero(mov,sucessos(total(ds)),centro.clone().add(V(0,1.15,.1)),'#c9ffb0',1.2);aoRerrolar?.(ds.map(d=>d.v))
  await mov.anima(820,(_,t)=>balanca(.2*Math.cos(t*7)*(1-t)))
  volta(900);recolhe(ds);aparece(amb.penumbra,.4,0,900,curva.suave);toca('corrente',{x,v:.6,vel:1.1})
  const p1=c.position.clone();await mov.anima(520,k=>{c.position.lerpVectors(p1,alto,k);balanca(.25*Math.sin(k*4));lamp.poe(ap.clone().setY(1.2),cor,3.2,.3*(1-k));c.u.uBrilha.value=.35*(1-k)},curva.entra)
  c.visible=false;c.rotation.set(0,0,0);lamp.apaga();mexe.set(0,0,0);await guarda()
 }

 // ---------- Página Secreta ----------
 // Soma dois dados ao defender. A folha se desdobra, o texto cerca as perdições no chão e se fecha sobre elas até queimarem.
 fx.pagina=async(carta,vitima,corpo,{valores=[5,3],extras=[6,2],fichas,aoDefender}={})=>{
  const cor=[1.35,.82,.24],mapa=fx.mapa,pe=peDe(vitima,corpo).setY(.03),p=obj4.pagina,u=p.u,m=obj4.muralha,mu=m.material.uniforms,desfaz=await conjura(carta,forte(cor,.55),{alto:.32})
  const lugaresP=fichas||[[1.45,.3],[2.15,-.5]].map(([x,z])=>pe.clone().add(V(x,0,z))),meio=lugaresP.reduce((a,p)=>a.add(p),V()).divideScalar(lugaresP.length)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.6,900,curva.suave)
  const volta=foca(pe,[.9,3.5,5.7],[.4,.75,-.1],{k:emPe()?.55:.7,ms:1100,fov:37}),lugar=naTela(pe.clone().setY(1.6),-1.3,.25,.35),qP=olha.clone().multiply(gira(-.1,.25,.05))
  const alvos=await Promise.all(lugaresP.map((q,i)=>mov.espera(i*120).then(()=>mapa.pousa('Perdição',q,fichas?{de:.12,ms:120}:{de:1.8}))))
  u.uSome.value=u.uAcende.value=u.uBrilha.value=0;u.uDobra.value=1;u.uTinta.value=1;u.uCor.value.setRGB(...cor);toca('papel-voa',{x:carta.pos.x})
  await voa(p,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:qP,e0:.5,e1:1.02,ms:700,arco:.7,voltas:1})
  toca('papel-abre',{x:lugar.x});await mov.anima(520,k=>{u.uDobra.value=1-k;p.position.copy(lugar).add(V(0,Math.sin(k*Math.PI)*.08,0))},curva.passa);u.uDobra.value=0
  // Os dois dados que ela soma nascem da própria folha.
  const centro=V(pe.x+1.3,0,pe.z+1.35),lugares=fila(valores.length+extras.length,centro,.62),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  const ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:()=>p.localToWorld(V(0,.05,.1)),cor});numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.1,.6,0)),'#ffe08a',1.1);await mov.espera(180)
  await conta(ds.concat(ex));await mov.espera(160);recolhe(ds.concat(ex))
  // A escrita acende, corre para o chão e vira uma roda de letras em volta das perdições.
  if(!m.children.length){const b=m.clone(false);b.position.set(0,0,0);b.rotation.set(0,Math.PI,0);b.scale.set(1,1,1);b.frustumCulled=false;b.visible=true;m.add(b)}
  toca('muralha',{x:meio.x});m.visible=true;m.position.copy(meio).setY(.62);m.rotation.set(0,0,0);m.scale.set(1.25,1.2,1.25);mu.uCor.value.setRGB(...cor);mu.uAbre.value=0;mu.uForca.value=1;mu.uToque.value.w=9;let giro=0,aperto=1
  const letras=ritmo(7,()=>part.emite(5,()=>{const de=p.localToWorld(V(sorteia(.42),sorteia(.55),.03)),a=sorteia(Math.PI),ate=V(meio.x+Math.sin(a)*1.25,sorteia(.1,1.1),meio.z+Math.cos(a)*1.25),vida=sorteia(.35,.6);return {p:de,v:ate.sub(de).divideScalar(vida),vida,tam:sorteia(.018,.05),cor:forte(cor,sorteia(1,3)),tipo:Math.random()<.4?FAISCA:BRILHO}}))
  const roda=()=>{giro+=fx.calmo?.004:.022;m.rotation.y=giro}
  await mov.anima(760,k=>{u.uAcende.value=1.1*Math.min(1,k*2.2);u.uTinta.value=1-k*.8;mu.uAbre.value=k*1.05;if(k<.85)letras();roda()},curva.suave)
  // A página volta para a carta e o gesto do investigador termina o trabalho.
  voa(p,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:620,arco:.35,voltas:0,cada:k=>u.uSome.value=limita(k*2.6-1.6)}).then(()=>p.visible=false)
  let vivo=true;(async()=>{while(vivo)await mov.anima(200,()=>{if(vivo)roda()})})()
  for(const g of alvos){g.visible=false;mapa.maos.delete(g)}
  await mapa.defende({p:pe,corpo:corpo?.vivo?corpo:null,fichas:lugaresP,cor:forte(cor,1.05),espolio:true,camera:false,
   laco(k,mao){const t=curva.entraSai(limita(k));aperto=1-t;m.position.lerpVectors(meio.clone().setY(.62),mao,t);const r=mistura(1.25,.34,t)*(k>1?1-(k-1)*.6:1);m.scale.set(r,mistura(1.2,.42,t),r);mu.uForca.value=1+t*.8
    if(Math.random()<.7)part.emite(2,()=>({p:m.position.clone().add(naBola(r)),v:V(0,sorteia(.4,1.4),0),vida:sorteia(.3,.8),tam:sorteia(.014,.04),cor:forte([1.5,.5,.12],sorteia(.8,2.6)),tipo:Math.random()<.4?CINZA:FAISCA}))},
   aoEsmagar(){m.visible=false;vivo=false;aoDefender?.();const c=m.position.clone();part.emite(70,()=>({p:c.clone().add(naBola(.25)),v:naBola(4),vida:sorteia(.4,1.2),tam:sorteia(.016,.045),cor:forte(cor,sorteia(1,3)),tipo:Math.random()<.4?CINZA:FAISCA,g:-3,ar:1.4}))}})
  vivo=false;m.visible=false;volta(900);aparece(amb.penumbra,amb.penumbra.value,0,700,curva.suave);carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Pergaminho Místico ----------
 // O rolo se abre no ar, o selo em brasa se solta e dois dados saem do fogo.
 fx.pergaminho=async(carta,vitima,corpo,{valores=[2,5],extras=[5,6],aoSomar}={})=>{
  const cor=[1.5,.38,.1],vivo=corpo?.vivo,pe=peDe(vitima,corpo),g=obj4.pergaminho,u=g.u,desfaz=await conjura(carta,forte(cor,.55),{alto:.32}),centro=V(-1.35,0,-1.05),lamp=amb.lampada()
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,900,curva.suave)
  const volta=foca(centro,[-.35,4,5],[-.45,.95,-.1],{k:.62,ms:1100}),lugar=naTela(centro.clone().setY(1.25),.35,.55,.2),E=emPe()?.8:1.12
  g.some(0);g.brilha(.3,cor);u.uAcende.value=0;g.abre(.02);toca('rolo-voa',{x:carta.pos.x})
  await voa(g,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone().multiply(gira(0,0,1.2)),q1:olha.clone().multiply(gira(-.08,0,0)),e0:.45,e1:E,ms:720,arco:.7,voltas:0})
  toca('rolo-abre',{x:lugar.x});await mov.anima(fx.calmo?600:820,k=>{g.abre(mistura(.02,1,k));faiscas(g.localToWorld(V((Math.random()<.5?-1:1)*k*1.25,sorteia(.45),0)),cor,1,.06,.5)},curva.sai)
  // O fogo percorre as letras do centro para fora.
  toca('rolo-brasa',{x:lugar.x});const brasas=ritmo(12,()=>part.emite(4,()=>({p:g.localToWorld(V(sorteia(1.15),sorteia(.45),.03)),v:V(sorteia(.3),sorteia(.5,1.7),sorteia(.1,.5)),vida:sorteia(.5,1.3),tam:sorteia(.012,.045),cor:forte([1.5,.5,.12],sorteia(.8,3)),tipo:Math.random()<.3?CINZA:BRILHO,turb:.6})))
  const vive=()=>{g.position.copy(lugar).add(V(0,Math.sin(mov.tempo*2)*.03,0));brasas();lamp.poe(lugar.clone().add(V(0,-.2,.6)),cor,3.4,.22+.06*Math.sin(mov.tempo*11))}
  await mov.anima(560,k=>{u.uAcende.value=1.05*k;vive()},curva.suave);let segue=true;(async()=>{while(segue)await mov.anima(120,vive)})()
  // O selo se desprende e gira na frente do rolo.
  toca('selo-solta',{x:lugar.x});const roda=amb.runas.pega(lugar.clone(),1,cor,0),r=roda.material.uniforms,q0=olha.clone();r.uAbre.value=1.1;let giro=0
  const poeRoda=(p,t,f)=>{giro+=.035;roda.position.copy(p);roda.scale.set(t,t,1);roda.quaternion.copy(q0).multiply(gira(0,0,giro));r.uForca.value=f}
  const frente=naTela(lugar,0,0,.55);await mov.anima(420,k=>poeRoda(lugar.clone().lerp(frente,k),.9+.95*k,1.5*k),curva.sai)
  const lugares=fila(valores.length+extras.length,centro.clone().add(V(0,0,.55)),.66),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  const ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:i=>g.localToWorld(V(i?.85:-.85,0,.1)),cor:[1.5,.5,.14],osso:[1.3,.34,.16],som:'forja'})
  numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.15,.6,0)),'#ffb27a',1.15);await mov.espera(160);await conta(ds.concat(ex),[1.4,.62,.2]);soma(ds,ex,centro.clone().add(V(0,0,.5)),'#ffc89a');aoSomar?.(ds.concat(ex).map(d=>d.v))
  // O selo vai para a mão de quem lança o feitiço.
  corpo?.reage('conjura');toca('selo-mao',{x:pe.x});const palma=()=>maoDe(vitima,corpo),q=V(),rastroSelo=ritmo(9,()=>faiscas(q,cor,3,.14,.4))
  await mov.anima(620,k=>{const via=new T.QuadraticBezierCurve3(frente,frente.clone().lerp(palma(),.5).add(V(0,.8,.4)),palma());via.getPoint(k,q);poeRoda(q,1.85-1.15*k,1.5);rastroSelo()},curva.entraSai)
  amb.clarao(mov,palma().add(V(0,.1,.3)),cor,2.8,700,.28);amb.anel(mov,pe,4,forte(cor,.9),700);amb.onda(mov,pe,cor,1.2);mov.sacode(.2);clareia(.07,[1,.55,.3],260)
  await mov.anima(780,(_,k)=>{q.copy(palma());poeRoda(q,.7+.25*Math.sin(k*Math.PI),1.5*(1-k*k));rastroSelo()})
  roda.visible=false;roda.rotation.set(-Math.PI/2,0,0);segue=false
  volta(1000);recolhe(ds.concat(ex));aparece(amb.penumbra,.62,0,1000,curva.suave);toca('rolo-abre',{x:lugar.x,vel:1.2,v:.8})
  await mov.anima(420,k=>{g.abre(mistura(1,.02,k));u.uAcende.value=1.05*(1-k);lamp.poe(lugar,cor,4,.55*(1-k))},curva.entraSai);lamp.apaga()
  await voa(g,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.45,ms:480,arco:.4,voltas:0,cada:k=>g.some(limita(k*2.6-1.6))})
  g.visible=false;carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Tomo Místico ----------
 // O livro se folheia sozinho. Três anéis de runas sobem das páginas e se fecham em três dados de ouro.
 fx.tomo=async(carta,vitima,corpo,{valores=[4,6],extras=[5,3,6],aoSomar}={})=>{
  const cor=[1.35,.86,.26],b=obj4.livro,pe=peDe(vitima,corpo),desfaz=await conjura(carta,forte(cor,.55),{alto:.32}),centro=V(-1.35,0,-1.15),lamp=amb.lampada(),lugar=centro.clone().add(V(0,.62,-.1)),E=emPe()?1.0:1.18
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,900,curva.suave);const volta=foca(centro,[.1,3.7,4.9],[0,.95,-.1],{k:.68,ms:1100})
  b.veste('tomo',[.27,.045,.035],[1.5,.95,.3]);b.brilha(.3,cor);b.visible=true;toca('livro-voa',{x:carta.pos.x})
  const deita=gira(-Math.PI/2+.62,0,0),emPeQ=olha.clone()
  await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,-.0,.45,.3),q0:carta.raiz.quaternion.clone(),q1:emPeQ,e0:.4,e1:E,ms:740,arco:.7,voltas:1});mov.anima(400,k=>b.capa.uAcende.value=k)
  await mov.espera(220);toca('livro-abre',{x:lugar.x})
  const p0=b.position.clone();await mov.anima(620,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(emPeQ,deita,k)},curva.entraSai)
  // As folhas passam com o vento.
  toca('folheia',{x:lugar.x});const ouro=ritmo(8,()=>part.emite(5,()=>({p:b.localToWorld(V(sorteia(.85),sorteia(.55),.15)),v:V(sorteia(.35),sorteia(.7,2.6),sorteia(.3)),vida:sorteia(.7,1.7),tam:sorteia(.01,.042),cor:forte(cor,sorteia(.7,3)),tipo:BRILHO,turb:.7})))
  const vive=()=>{b.position.copy(lugar).add(V(0,Math.sin(mov.tempo*1.8)*.025,0));ouro();lamp.poe(lugar.clone().add(V(0,.7,.2)),cor,3.6,.26+.07*Math.sin(mov.tempo*7))}
  const passa=fx.calmo?1:3;await mov.anima(fx.calmo?500:1050,(_,k)=>{vive();b.u.uAcende.value=curva.suave(k);for(let i=0;i<3;i++){const s=(k*passa*1.15-i*.33)%1;b.vira(i,k*passa*1.15-i*.33>0&&k<.93?s:0)}});for(let i=0;i<3;i++)b.vira(i,0);b.u.uAcende.value=1
  // Três anéis, um acima do outro, girando em sentidos contrários.
  const aneis=extras.slice(0,3).map((_,i)=>{const m=amb.runas.pega(lugar.clone(),.6,cor,0);m.material.uniforms.uAbre.value=1.1;return m}),alturas=[.55,1.05,1.55],tams=[2.1,1.65,1.2]
  let segue=true;const niveis=aneis.map(()=>({k:0,f:0}));(async()=>{while(segue)await mov.anima(100,()=>{vive();aneis.forEach((m,i)=>{const n=niveis[i];m.position.copy(lugar).add(V(0,.15+alturas[i]*n.k+.03*Math.sin(mov.tempo*2+i),0));const t=mistura(.5,tams[i],n.k)*(1-.85*(n.c||0));m.scale.set(t,t,1);m.rotation.set(-Math.PI/2+.12*Math.sin(mov.tempo+i*2),0,mov.tempo*(i%2?-1.5:1.2)+i);m.material.uniforms.uForca.value=1.35*n.f})})})()
  for(let i=0;i<aneis.length;i++){toca('anel-runa',{x:lugar.x,vel:1+i*.12});amb.anel(mov,lugar,2.4,forte(cor,.7),420);await mov.anima(300,k=>{niveis[i].k=k;niveis[i].f=k},curva.sai)}
  corpo?.reage('conjura')
  const lugares=fila(valores.length+extras.length,centro.clone().add(V(0,0,1.18)),.62),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  // Cada anel se fecha e cai como um dado.
  const ex=await Promise.all(extras.map(async(v,i)=>{await mov.espera(i*200);toca('anel-fecha',{x:lugar.x,vel:1+i*.1});const n=niveis[i]||{},de=lugar.clone().add(V(0,.15+(alturas[i]||1),0));mov.anima(260,k=>{n.c=k;n.f=1+k*.8},curva.entra).then(()=>{n.f=0});await mov.espera(200);return (await forja([v],{ini:valores.length+i,lugares:[lugares[valores.length+i]],de,cor}))[0]}))
  mov.sacode(.2);numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.1,.6,0)),'#ffe08a',1.2);await mov.espera(160);await conta(ds.concat(ex));soma(ds,ex,centro.clone().add(V(0,0,1.05)));aoSomar?.(ds.concat(ex).map(d=>d.v))
  toca('livro-luz',{x:lugar.x});amb.onda(mov,lugar,cor,1.5);amb.anel(mov,lugar,5.5,forte(cor,1),760);clareia(.08,[1,.85,.5],320);await mov.espera(820)
  segue=false;aneis.forEach(m=>{m.visible=false;m.rotation.set(-Math.PI/2,0,0)})
  volta(1000);recolhe(ds.concat(ex));aparece(amb.penumbra,.62,0,1000,curva.suave);toca('livro-fecha',{x:lugar.x})
  const q2=b.quaternion.clone();await mov.anima(380,k=>{b.abre(1-k);b.u.uAcende.value=1-k;b.capa.uAcende.value=1-k;b.quaternion.slerpQuaternions(q2,emPeQ,k);b.position.copy(lugar).add(V(0,.5*k,.2*k));lamp.poe(lugar,cor,4,.6*(1-k))},curva.entraSai);lamp.apaga();mov.sacode(.12);poeira(lugar.clone().setY(.4),.9,.4,16,[.2,.17,.12])
  await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:520,arco:.4,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))})
  b.visible=false;carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Escritura do Oculto ----------
 // As linhas da ilustração saem do livro, correm pela mesa e se enrolam na pista até ela abrir.
 fx.escritura=async(carta,vitima,corpo,{valores=[3,5],extras=[6,5],aoAnalisar}={})=>{
  const cor=[.55,1.3,.42],b=obj4.livro,t=obj4.rabiscos,tu=t.material.uniforms,desfaz=await conjura(carta,forte(cor,.55),{alto:.32}),pista=LADO.clone(),lugar=V(-2.05,.5,-1.2),lamp=amb.lampada(),E=1
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,900,curva.suave);const meio=V(-.4,0,-.95),volta=foca(meio,[0,emPe()?6.2:4.5,emPe()?5.8:5.1],[0,.35,-.05],{k:.55,ms:1200,fov:41})
  poeFicha(pista);b.veste('escritura',[.16,.13,.07],[.6,1.5,.5]);b.brilha(.25,cor);b.visible=true;toca('livro-voa',{x:carta.pos.x,vel:.92});b.abre(0)
  const deita=gira(-Math.PI/2+.5,0,0),em=olha.clone();await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,0,.4,.3),q0:carta.raiz.quaternion.clone(),q1:em,e0:.4,e1:E,ms:720,arco:.7,voltas:1})
  toca('livro-abre',{x:lugar.x,vel:.94});const p0=b.position.clone();await mov.anima(560,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(em,deita,k)},curva.entraSai)
  // A tinta acende, se solta da folha e desce para a mesa.
  const vive=()=>{b.position.copy(lugar).add(V(0,Math.sin(mov.tempo*1.8)*.02,0));lamp.poe(lugar.clone().add(V(.3,.8,.3)),cor,3.4,.2)}
  toca('escritura',{x:0});corpo?.reage('gesto');await mov.anima(420,k=>{b.u.uAcende.value=k;vive()},curva.suave)
  const W=(pista.x-lugar.x)/.78;t.visible=true;t.position.set(lugar.x+.48*W,.032,(lugar.z+pista.z)/2+.05);t.scale.set(W,W*.5,1);tu.uCor.value.setRGB(...cor);tu.uForca.value=1;tu.uAte.value=0;tu.uDe.value=-1;b.u.uOrdem.value=0
  const pinga=ritmo(9,()=>{const k=limita(tu.uAte.value*1.2),x=mistura(lugar.x+.6,pista.x,k);part.emite(3,()=>({p:V(x+sorteia(.3),.06,pista.z+sorteia(.75)*(1-k*.5)),v:V(sorteia(.3,1),sorteia(.2,.9),sorteia(.3)),vida:sorteia(.4,1),tam:sorteia(.012,.036),cor:forte(cor,sorteia(.7,2.4)),tipo:BRILHO,turb:.4}))})
  const anda=mov.anima(fx.calmo?1100:1750,k=>{tu.uAte.value=k*1.05;b.u.uOrdem.value=k*1.1;vive();pinga()},curva.suave)
  await mov.espera(fx.calmo?300:640);const lugares=fila(valores.length+extras.length,V(-1.22,0,-.14),.56),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  const ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:b.localToWorld(V(.4,0,.2)),cor,osso:[.55,.95,.42]});await anda
  numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.1,.6,0)),'#c9ffb0',1.1);await mov.espera(120);await conta(ds.concat(ex),[.7,1.3,.4])
  // As linhas apertam em volta da pista e ela cede.
  toca('escritura-aperta',{x:pista.x});await mov.anima(430,k=>{tu.uDe.value=mistura(-.1,.62,k);tu.uForca.value=1+k*.9;ficha.position.y=pista.y+.03*Math.sin(k*40)*k;ficha.rotation.z=.05*Math.sin(k*47)*k;vive()},curva.entra)
  mov.sacode(.25);choque(pista,.03,520);await Promise.all([revelaFicha(pista),mov.anima(420,k=>tu.uForca.value=1.9*(1-k)).then(()=>t.visible=false)])
  numero(mov,'Analisada',pista.clone().add(V(0,.75,.1)),'#d6ffb8',1.1);aoAnalisar?.(total(ds.concat(ex)));await mov.espera(560);levaFicha();await mov.espera(300)
  volta(1000);recolhe(ds.concat(ex));aparece(amb.penumbra,.62,0,1000,curva.suave);toca('livro-fecha',{x:lugar.x,vel:.95})
  const q2=b.quaternion.clone();await mov.anima(380,k=>{b.abre(1-k);b.u.uAcende.value=1-k;b.u.uOrdem.value=1.1*(1-k);b.quaternion.slerpQuaternions(q2,em,k);b.position.copy(lugar).add(V(0,.5*k,.2*k));lamp.poe(lugar,cor,4,.45*(1-k))},curva.entraSai);lamp.apaga()
  await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:500,arco:.4,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))})
  b.visible=false;carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }
 return fx
}
