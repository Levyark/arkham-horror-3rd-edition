// Quarto lote, segunda metade: fx.casaco, fx.coragem, fx.lupa, fx.kit, fx.contos, fx.estatua e fx.roupas.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,PETALA,FUMACA,PALHA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'
import {DEITADA} from './carta.js'

const VOLTA=Math.PI*2

export function criarLote5({fx,mov,part,amb,obj3,obj4,sol,cena,camera,lente,numero}){
 const {V,gira,naBola,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,olha,conjura,choque,fumo,centroDe,chega,naTela,peDe,peitoDe,maoDe,investe,fila,rola,acende,conta,recolhe,total,foca,ergue,voa,forja,faiscas,poeFicha,revelaFicha,levaFicha,LADO,emPe}=fx.pecas
 const {ficha}=obj4
 
 // ---------- Casaco de Couro ----------
 // O vento traz o casaco e o fecha no corpo. Quando as garras chegam, só há folhas no lugar.
 fx.casaco=async(carta,monstro,vitima,corpo,{valores=[2,5],extras=[6],aoEvadir}={})=>{
  const cor=[.3,1.05,1],vivo=corpo?.vivo,c=obj4.casaco,u=c.u,eu=vitima.pos.clone(),pe=peDe(vitima,corpo),casa=centroDe(monstro),guarda=await ergue(carta,cor);monstro.casa=casa.clone()
  vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.5,900,curva.suave);const volta=foca(pe,[1.7,3.4,5.3],[.75,.85,-.1],{k:emPe()?.55:.66,ms:1100})
  if(vivo){corpo.pose.add(c);c.position.set(0,0,0);c.quaternion.identity();c.scale.setScalar(1.02)}else{cena.add(c);c.position.copy(eu).add(V(0,.05,.45));c.quaternion.copy(gira(-.56,.35,0));c.scale.setScalar(1.45)}
  // Dois riscos de vento e folhas em espiral.
  const [f1,f2]=obj3.fios,fus=[f1,f2].map(f=>f.material.uniforms);fus.forEach(w=>{w.uCor.value.setRGB(.12,.44,.43);w.uLuz.value=.6;w.uForca.value=0;w.uAte.value=1.14;w.uDe.value=0});f1.visible=f2.visible=true
  let forca=0,aqui=pe.clone();const vento=()=>[f1,f2].forEach((f,i)=>{fus[i].uForca.value=forca*.85;f.segue((k,p)=>{const a=k*VOLTA*1.35-mov.tempo*(5.2+i)+i*3.1,r=.75+.75*k;p.set(aqui.x+Math.cos(a)*r,.15+k*2.3+i*.15,aqui.z+Math.sin(a)*r*.8)},k=>.34*Math.sin(k*Math.PI)+.03,camera.position)})
  const folhas=ritmo(20,()=>{const a=sorteia(3.15),r=sorteia(.5,1.5);if(Math.random()<.25+forca)part.emite(2,()=>({p:V(aqui.x+Math.cos(a)*r,sorteia(.1,2),aqui.z+Math.sin(a)*r),v:V(-Math.sin(a)*3.2,sorteia(.3,1.5),Math.cos(a)*2.6),vida:sorteia(.5,1.2),tam:sorteia(.045,.1),cor:Math.random()<.5?[sorteia(.3,.55),sorteia(.14,.26),.04]:[.1,sorteia(.3,.5),.4],tipo:PETALA,g:-.4,turb:.8}))})
  let segue=true;const laco=(async()=>{while(segue)await mov.anima(100,()=>{vento();folhas()})})()
  toca('vento-casaco',{x:pe.x});const trapos=ritmo(9,()=>part.emite(2,()=>{const p=carta.pos.clone().add(naBola(.4)),vida=sorteia(.45,.8);return {p,v:pe.clone().setY(1.3).add(naBola(.5)).sub(p).divideScalar(vida).add(V(0,.6,0)),vida,tam:sorteia(.05,.12),cor:[.2,.1,.05],tipo:PETALA,turb:.4}}))
  await mov.anima(460,k=>{forca=k;trapos()})
  // O casaco se forma ao vento e assenta.
  c.visible=true;u.uSome.value=1;u.uVento.value=1.7;u.uBrilha.value=.5;u.uCor.value.setRGB(...forte(cor,.22));toca('casaco-veste',{x:pe.x});corpo?.reage('gesto')
  await mov.anima(fx.calmo?700:980,(_,k)=>{u.uSome.value=1-curva.suave(limita(k*1.35));u.uVento.value=mistura(1.7,.14,curva.sai(k));u.uBrilha.value=.5*(1-k)+.1;if(vivo)corpo.u.uEsconde.value=limita(k*1.5-.2);else vitima.u.uSombra.value=.5*k})
  toca('casaco-fecha',{x:pe.x});mov.sacode(.12);if(vivo)corpo.u.uEsconde.value=1;forca=.45
  const centro=V(pe.x+2.3,0,pe.z+.95),lugares=fila(valores.length+extras.length,centro,.66),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  const ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:pe.clone().setY(1.5),cor,osso:[.42,.95,.95]});numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.1,.6,0)),'#a8fff6',1.1)
  await mov.espera(140);await conta(ds.concat(ex),[.5,1.2,1.1])
  // O golpe vem; quem estava ali já saiu com o vento.
  const golpe=investe(monstro,vitima);await mov.espera(monstro.corpo3d?.vivo?Math.max(0,monstro.corpo3d.dados.golpe*1000-330):120)
  toca('esquiva',{x:pe.x});const lado=V(.35,0,1.35);forca=1;mov.anima(fx.calmo?420:300,k=>{vitima.pos.copy(eu).addScaledVector(lado,k);u.uVento.value=.14-1.3*Math.sin(k*Math.PI);if(vivo&&!fx.calmo)corpo.vira=corpo.dados.vira-VOLTA*k},curva.sai).then(()=>{if(vivo)corpo.vira=corpo.dados.vira})
  part.emite(56,()=>({p:pe.clone().add(V(sorteia(.4),sorteia(.1,2.2),sorteia(.3))),v:V(sorteia(1.6),sorteia(.2,1.8),sorteia(1.4)),vida:sorteia(.7,1.6),tam:sorteia(.05,.12),cor:Math.random()<.6?[sorteia(.3,.6),sorteia(.14,.3),.04]:[.1,.45,.42],tipo:PETALA,g:-1,ar:1.4,turb:.7}))
  fumo(pe,10,[.05,.12,.12],{r:.5,sobe:1.2,tam:.6,vida:.9});await golpe
  const garra=amb.cortes.pega(naTela(pe.clone().setY(1.3),.1,0,.4),2,[.5,1.2,1.15],.9);garra.quaternion.copy(olha);mov.anima(560,k=>{garra.material.uniforms.uK.value=k;if(k===1)garra.visible=false});toca('golpe-vento',{x:pe.x});mov.sacode(.25)
  numero(mov,'Escapou',pe.clone().add(V(.7,1.75,.2)),'#a8fff6',1.15);aoEvadir?.(total(ds.concat(ex)))
  await mov.espera(720);corpo?.reage('alivio');toca('esquiva',{x:pe.x,v:.55,vel:.9});await mov.anima(480,k=>vitima.pos.copy(eu).addScaledVector(lado,1-k),curva.entraSai);vitima.pos.copy(eu)
  // O vento leva o casaco embora.
  volta(1000);recolhe(ds.concat(ex));aparece(amb.penumbra,.5,0,1000,curva.suave);toca('vento-casaco',{x:pe.x,v:.65,vel:1.12})
  await mov.anima(760,(_,k)=>{u.uVento.value=.14+1.5*k;u.uSome.value=k;if(vivo)corpo.u.uEsconde.value=limita(1.25-k*1.6);else vitima.u.uSombra.value=.5*(1-k);forca=.8*(1-k)})
  segue=false;await laco;f1.visible=f2.visible=c.visible=false;fus.forEach(w=>w.uForca.value=0);cena.add(c);u.uVento.value=0;if(vivo)corpo.u.uEsconde.value=0;vitima.u.uSombra.value=0;vitima.u.uDestaque.value=monstro.u.uDestaque.value=0;await guarda()
 }

 // ---------- Coragem Líquida ----------
 // Um gole longo no meio do horror. O calor sobe, os tentáculos recuam e a mesa balança um pouco.
 fx.coragem=(carta,monstro,vitima,corpo,{aoSofrer}={})=>fx.horror(monstro,vitima,{valor:1,defesa:async({alvo,tu,h,goteja,lamp})=>{
  const c=obj4.cantil,f=obj3.fios[0],fu=f.material.uniforms,ambar=[1.45,.62,.12],vivo=corpo?.vivo,pe=peDe(vitima,corpo),x=carta.pos.x,h0=h.value,c0=tu.uCresce.value,r0=tu.uRaio.value,volta=foca(pe,[1.1,3.5,5.2],[.55,1,0],{k:.62,ms:900}),guarda=await ergue(carta,ambar)
  const boca=()=>vivo?corpo.cabeca().add(V(.03,-.04,.18)):alvo.clone().add(V(0,.45,-.2)),lugar=boca().add(naTela(V(),.72,.3,.25)),q0=olha.clone().multiply(gira(.1,.45,-.12)),q1=olha.clone().multiply(gira(.1,.3,2.0))
  c.tampa(0);c.u.uSome.value=0;c.u.uBrilha.value=.3;c.u.uCor.value.setRGB(...ambar);toca('cantil-pega',{x})
  await voa(c,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:q0,e0:.35,e1:.82,ms:700,arco:.7,voltas:1,cada:()=>goteja()})
  toca('cantil-abre',{x:lugar.x});await mov.anima(340,k=>{c.tampa(k);goteja()},curva.sai)
  // O gole: um fio de âmbar vai da boca do cantil até a dela.
  toca('gole',{x:pe.x});corpo?.reage('gesto');fu.uCor.value.setRGB(2.4,.95,.12);fu.uLuz.value=.55;fu.uForca.value=0;fu.uAte.value=0;fu.uDe.value=0;f.visible=true
  const verte=()=>{c.updateWorldMatrix(true,true);const a=c.boca(),b=boca(),m=a.clone().lerp(b,.5).add(V(0,.16,.05)),via=new T.QuadraticBezierCurve3(a,m,b);f.segue((k,p)=>{via.getPoint(k,p);p.y+=.02*Math.sin(k*14-mov.tempo*16)},k=>.34-.1*k,camera.position)},pinga=ritmo(40,()=>part.emite(1,()=>({p:boca().add(naBola(.08)),v:naBola(.6).add(V(0,.4,0)),vida:sorteia(.3,.7),tam:sorteia(.012,.03),cor:forte(ambar,sorteia(1,3)),tipo:FAISCA,g:-3})))
  await mov.anima(320,k=>{c.quaternion.slerpQuaternions(q0,q1,k);c.position.copy(lugar).add(V(-.1*k,.18*k,0));verte();goteja()},curva.entraSai)
  await mov.anima(fx.calmo?600:950,(_,k)=>{fu.uForca.value=1;fu.uAte.value=Math.min(1.14,k*2.6);fu.uDe.value=limita(k*3-2);c.position.copy(lugar).add(V(-.1,.18+.015*Math.sin(k*40),0));verte();pinga();goteja();lamp.poe(pe.clone().setY(1.7),ambar,3,.13*k)})
  f.visible=false;mov.anima(300,k=>c.quaternion.slerpQuaternions(q1,q0,k),curva.entraSai)
  // O calor se espalha a partir do peito.
  const peito=peitoDe(vitima,corpo);toca('calor',{x:pe.x});mov.sacode(.35);choque(peito,.045,900);amb.onda(mov,alvo,ambar,2);amb.anel(mov,alvo,8,forte(ambar,1.2),900);clareia(.12,[1,.62,.25],480)
  part.emite(80,()=>{const a=sorteia(3.15);return {p:peito.clone().add(naBola(.35)),v:V(Math.cos(a)*sorteia(.6,3),sorteia(.4,2.8),Math.sin(a)*sorteia(.6,2.6)),vida:sorteia(.5,1.5),tam:sorteia(.014,.05),cor:forte(ambar,sorteia(.8,3.2)),tipo:Math.random()<.35?FAISCA:BRILHO,ar:1.5,turb:.5}});fumo(alvo,14,[.012,.04,.03],{r:1.5,sobe:1.6,tam:.7,vida:1.3})
  carta.u.uSemCor.value=.7;aparece(carta.u.uSemCor,.7,0,900);numero(mov,'−1',carta.pos.clone().add(V(0,.55,-.2)),'#7fc4ff',1.05);aoSofrer?.();aparece(amb.penumbra,.72,.3,700)
  await mov.anima(700,k=>{h.value=h0*(1-k);tu.uCresce.value=mistura(c0,.1,k);tu.uRaio.value=mistura(r0,2.3,k);lamp.poe(pe.clone().setY(1.7),ambar,3.6,.32)},curva.sai)
  // Bebeu demais: o corpo e a mesa oscilam, e bolhas sobem.
  corpo?.reage('alivio');toca('soluco',{x:pe.x,atraso:.45/mov.velocidade});const w=fx.calmo?0:1,bolhas=ritmo(70,()=>part.emite(1,()=>({p:boca().add(naBola(.15)),v:V(sorteia(.15),sorteia(.4,.8),0),vida:sorteia(.7,1.3),tam:sorteia(.03,.07),cor:forte(ambar,1.1),tipo:BRILHO,turb:.5})))
  await mov.anima(fx.calmo?500:1350,(_,k)=>{const e=Math.sin(k*Math.PI),s=Math.sin(k*VOLTA*1.4);bolhas();vitima.inclina.x=.24*w*e*Math.sin(k*VOLTA*1.4+1);if(vivo)corpo.vira=corpo.dados.vira+.42*w*e*s;fx.cine.rola=.035*w*e*s;lente.uDesvio.value=.007*w*e*(1+s)*.5;lamp.poe(pe.clone().setY(1.7),ambar,3.6,.32*(1-k))})
  vitima.inclina.x=0;fx.cine.rola=0;lente.uDesvio.value=0;if(vivo)corpo.vira=corpo.dados.vira;tu.uRaio.value=r0;volta(900)
  toca('cantil-abre',{x:lugar.x,vel:.9,v:.8});await mov.anima(200,k=>c.tampa(1-k),curva.entra)
  await voa(c,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.35,ms:520,arco:.4,voltas:0,cada:k=>c.u.uSome.value=limita(k*2.6-1.6)});c.visible=false;guarda()
 }})

 // ---------- Lupa ----------
 // A lente segue pegadas que só existem dentro dela, até achar a pista.
 fx.lupa=async(carta,vitima,corpo,{valores=[4,6],extras=[5],aoAnalisar}={})=>{
  const cor=[1.25,.86,.4],l=obj4.lupa,v=obj4.vestigio,vu=v.material.uniforms,pista=LADO.clone(),guarda=await ergue(carta,cor),x=carta.pos.x
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.6,900,curva.suave);const volta=foca(V(-.45,0,-.9),[0,emPe()?6.2:4.5,emPe()?5.8:5],[0,.25,-.05],{k:.6,ms:1200,fov:41})
  const W=5.2,H=2.6,cx=pista.x-.335*W,cz=pista.z+.14*H;v.visible=true;v.position.set(cx,.032,cz);v.scale.set(W,H,1);vu.uCor.value.setRGB(1.25,.78,.3);vu.uForca.value=1.6;vu.uTudo.value=0;vu.uLente.value.set(0,0,0,0)
  // O caminho das pegadas, igual ao do desenho.
  const passo=k=>V(cx+((150+k*1560)/2048-.5)*W,.03,cz+((780-430*Math.sin(k*2.2)*k-60*k)/1024-.5)*H),ALTO=1.05,E=emPe()?1.15:1.02,raio=V(),p=V(),qL=olha.clone().multiply(gira(0,0,-.72)),lu=lente.uLupa.value
  // A lente fica entre o olho e o ponto da mesa que ela mostra.
  const poe=(alvo,alto=ALTO)=>{raio.subVectors(camera.position,alvo);p.copy(alvo).addScaledVector(raio,alto/raio.y);l.position.copy(p);l.quaternion.copy(camera.quaternion).multiply(gira(-.06,.05,-.72));l.scale.setScalar(E)
   const d1=camera.position.distanceTo(alvo),d0=camera.position.distanceTo(p),r=.5*E*d1/d0;vu.uLente.value.set(alvo.x,alvo.z,r,r*d1/raio.y)
   const a=p.clone().project(camera),b=p.clone().add(V(0,.5*E,0).applyQuaternion(camera.quaternion)).project(camera);lu.x=a.x*.5+.5;lu.y=a.y*.5+.5;lu.z=Math.max(.001,Math.abs(b.y-a.y)*.5)}
  await poeFicha(pista);toca('lupa-pega',{x});l.u.uSome.value=0;const inicio=passo(0);raio.subVectors(camera.position,inicio)
  const vidro=l.vidro.material.uniforms;vidro.uForca.value=.5;vidro.uCor.value.setRGB(...cor)
  await voa(l,{de:carta.pos.clone(),ate:inicio.clone().addScaledVector(raio,ALTO/raio.y),q0:carta.raiz.quaternion.clone(),q1:qL,e0:.4,e1:E,ms:760,arco:.6,voltas:1});corpo?.reage('gesto')
  lu.w=0;mov.anima(300,k=>lu.w=.34*k);toca('lupa-passa',{x:inicio.x})
  // Anda, para, volta um pouco e segue: alguém procurando.
  const po=ritmo(26,()=>part.emite(2,()=>({p:V(vu.uLente.value.x+sorteia(.5),.08,vu.uLente.value.y+sorteia(.5)),v:V(sorteia(.15),sorteia(.1,.5),sorteia(.1)),vida:sorteia(.5,1.1),tam:sorteia(.01,.028),cor:forte(cor,sorteia(.6,2)),tipo:BRILHO,turb:.3})))
  let ouvido=0;const anda=(a,b,ms)=>mov.anima(ms,(k)=>{const s=mistura(a,b,k),q=passo(s);q.x+=.05*Math.sin(mov.tempo*2.3);q.z+=.04*Math.cos(mov.tempo*1.9);poe(q);po();if(s*13>ouvido+1.6){ouvido=s*13;toca('pegada',{x:q.x,v:.7})}},curva.entraSai)
  if(fx.calmo)await anda(0,.94,1500);else{await anda(0,.46,900);await mov.anima(260,()=>{poe(passo(.46));po()});await anda(.46,.36,300);await anda(.36,.94,980)}
  // Em cima da pista: a lente a abre.
  toca('lupa-acha',{x:pista.x});const p0=passo(.94),fim=pista.clone().setY(.1);await mov.anima(320,k=>{poe(p0.clone().lerp(fim,k));lu.w=.34+.12*k},curva.entraSai);let segura=true;(async()=>{while(segura)await mov.anima(80,()=>poe(fim.clone().add(V(.03*Math.sin(mov.tempo*2),0,.02*Math.cos(mov.tempo*2.4)))))})()
  const lugares=fila(valores.length+extras.length,V(-1.05,0,-.75),.64),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)}),ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:()=>l.position.clone(),cor})
  numero(mov,'+'+extras.length,ex.at(-1).p.clone().add(V(.1,.6,0)),'#ffe08a',1.1);await conta(ds.concat(ex));vu.uTudo.value=0;mov.anima(500,k=>vu.uTudo.value=.4*k)
  await revelaFicha(pista);numero(mov,'Analisada',pista.clone().add(V(-.1,.95,.1)),'#d6ffb8',1.1);aoAnalisar?.(total(ds.concat(ex)));await mov.espera(420)
  segura=false;mov.anima(300,k=>lu.w=.46*(1-k));mov.anima(700,k=>vu.uForca.value=1-k).then(()=>v.visible=false);await mov.espera(100);levaFicha()
  volta(1000);recolhe(ds.concat(ex));aparece(amb.penumbra,.6,0,1000,curva.suave);toca('lupa-pega',{x:pista.x,v:.7,vel:1.1})
  await voa(l,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:600,arco:.4,voltas:0,cada:k=>{l.u.uSome.value=limita(k*2.6-1.6);vidro.uForca.value=.5*(1-k)}})
  l.visible=false;lu.w=0;vitima.u.uDestaque.value=0;await guarda()
 }

 // ---------- Kit de Primeiros Socorros ----------
 // A caixa abre, a faixa sai sozinha, dá voltas no corpo, aperta e fecha a ferida.
 fx.kit=async(carta,vitima,corpo,{cura=1,feridas=0,aoCurar}={})=>{
  const cor=[.55,1.2,.5],e=obj4.estojo,f=obj4.faixa,fu=f.u,u=vitima.u,vivo=corpo?.vivo,pe=peDe(vitima,corpo),
   // Sem o corpo em 3D, a faixa enrola o próprio retrato.
   ponto=vivo?corpo.local:(x,y,z)=>V(vitima.pos.x+x*2.35,vitima.pos.y+.06+z*.9,vitima.pos.z+(1.11-y)*3.4),guarda=await ergue(carta,[1,.9,.6]),x=carta.pos.x,d0=u.uDano.value
  u.uDestaque.value=1;aparece(amb.penumbra,0,.45,900,curva.suave);const volta=foca(pe,[1.5,3.3,4.9],[.75,.9,.1],{k:emPe()?.66:.74,ms:1000}),E=emPe()?.7:.86,lugar=pe.clone().add(V(emPe()?1.25:1.75,.21*E,.35)),qK=gira(0,-.38,0)
  e.u.uSome.value=0;e.abre(0);toca('kit-voa',{x});await voa(e,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:qK,e0:.35,e1:E,ms:680,arco:.9,voltas:1,ease:curva.entra})
  toca('kit-pousa',{x:lugar.x});mov.sacode(.22);poeira(lugar.clone().setY(0),1.3,.9,20);await mov.espera(130);toca('kit-abre',{x:lugar.x});await mov.anima(340,k=>e.abre(k),curva.passa);faiscas(lugar.clone().add(V(0,.4,0)),[1,1,.9],12,.4,1.2)
  // A faixa: um arco da caixa até a cintura e depois quatro voltas subindo.
  toca('faixa',{x:pe.x});const rolo=lugar.clone().add(V(.03,.25,-.1).multiplyScalar(E)),a=V(),b=V();let aperta=0,gira1=0
  const helice=(s,p)=>{const g=s*VOLTA*4.4+gira1+.6,r=mistura(.4,.265,aperta)+.012*Math.sin(s*30);p.copy(ponto(Math.sin(g)*r,mistura(.93,1.29,s)+.04*Math.sin(g+.8+s*2.),Math.cos(g)*r*.82))}
  const caminho=(k,p)=>{if(k>.24)return helice((k-.24)/.76,p);const s=k/.24;helice(0,b);a.copy(rolo).lerp(b,.45).add(V(.1,1.15,.35));const q=1-s;p.set(q*q*rolo.x+2*q*s*a.x+s*s*b.x,q*q*rolo.y+2*q*s*a.y+s*s*b.y,q*q*rolo.z+2*q*s*a.z+s*s*b.z)}
  const eixoY=V(),lado=(k,l,p)=>{const cima=eixoY.copy(ponto(0,1,0)).sub(ponto(0,0,0)).normalize();if(k>.24)l.copy(cima);else l.set(.3,0,1).lerp(cima,curva.suave(k/.24))}
  f.visible=true;fu.uAte.value=fu.uDe.value=fu.uLuz.value=0;fu.uCor.value.setRGB(...cor);const mexe=()=>f.segue(caminho,lado,k=>k>.24?.1:mistura(.08,.1,k/.24))
  const fiapos=ritmo(45,()=>{caminho(Math.min(1,fu.uAte.value),b);part.emite(1,()=>({p:b.clone(),v:naBola(.5),vida:sorteia(.6,1.2),tam:sorteia(.02,.045),cor:[.7,.68,.6],tipo:PETALA,g:-.6,turb:.4}))})
  await mov.anima(fx.calmo?900:1450,k=>{fu.uAte.value=k*1.02;gira1=-k*2.2;mexe();fiapos()},curva.suave)
  // Aperta.
  toca('faixa-aperta',{x:pe.x});await mov.anima(360,k=>{aperta=k;fu.uDe.value=.235*k;mexe()},curva.entra);mov.sacode(.12);corpo?.reage('alivio')
  const lamp=amb.lampada(),sobe=ritmo(18,()=>part.emite(3,()=>({p:ponto(sorteia(.35),sorteia(.1,1.4),sorteia(.25)),v:V(0,sorteia(.4,1.4),0),vida:sorteia(.6,1.3),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.7,2.2)),tipo:BRILHO,turb:.3})))
  // Três batidas, cada uma mais calma, e as rachaduras do retrato se fecham.
  for(let i=0;i<3;i++){toca('coracao',{x:pe.x,v:.85-i*.15,vel:1.08-i*.05});amb.anel(mov,pe,2.8+i*.7,forte(cor,.8),560,.8)
   await mov.anima(430,(_,k)=>{const p=Math.exp(-k*5);fu.uLuz.value=(i+1)*.1+p*.45;aperta=1-.12*p;mexe();sobe();u.uDano.value=mistura(d0,feridas,(i+k)/3);lamp.poe(pe.clone().setY(1.7),cor,3.4,.1+.2*p)})}
  toca('restaura',{x:pe.x});numero(mov,'+'+cura,peitoDe(vitima,corpo).clone().add(V(.6,.6,.3)),'#c8ff8a',1.35);aoCurar?.();clareia(.09,[.75,1,.6],360);amb.onda(mov,pe,cor,1.4);amb.anel(mov,pe,5.6,forte(cor,1),720)
  // A faixa se desfaz em luz.
  const solta=ritmo(7,()=>{caminho(limita(fu.uDe.value+Math.random()*.1),b);part.emite(4,()=>({p:b.clone().add(naBola(.06)),v:naBola(.6).add(V(0,.8,0)),vida:sorteia(.5,1.2),tam:sorteia(.014,.045),cor:forte([1,1.3,.8],sorteia(.7,2)),tipo:BRILHO,turb:.4}))})
  await mov.anima(760,k=>{fu.uDe.value=mistura(.235,1.02,k);aperta=1-k*.5;gira1=-2.2-k;mexe();solta();lamp.poe(pe.clone().setY(1.7),cor,3.4,.1*(1-k))},curva.entraSai);f.visible=false;lamp.apaga()
  volta(1000);aparece(amb.penumbra,.45,0,900,curva.suave);toca('kit-fecha',{x:lugar.x});await mov.anima(240,k=>e.abre(1-k),curva.entra);mov.sacode(.1)
  await voa(e,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.35,ms:560,arco:.6,voltas:0,cada:k=>e.u.uSome.value=limita(k*2.6-1.6)});e.visible=false;u.uDestaque.value=0;await guarda()
 }

 // ---------- Contos de Fadas dos Irmãos Grimm ----------
 // As páginas se armam em papel: castelo, floresta, lobo, menina e lua. A luz da história chega até quem lê.
 fx.contos=async(carta,vitima,corpo,{cura=1,aoCurar}={})=>{
  const cor=[1.3,.88,.4],b=obj4.livro,c=obj4.conto,pe=peDe(vitima,corpo),desfaz=await conjura(carta,forte(cor,.5),{alto:.32}),centro=V(-1.35,0,-.75),lugar=centro.clone().setY(.2),lamp=amb.lampada(),E=emPe()?1.05:1.26,em=olha.clone(),deita=gira(-Math.PI/2+.12,0,0)
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.66,1000,curva.suave);const volta=foca(centro,[emPe()?-.6:-1,2.9,5.5],[emPe()?-.75:-1,.85,-.1],{k:.74,ms:1200})
  b.veste('contos',[.045,.1,.24],[1.5,1,.45]);b.brilha(.25,cor);b.visible=true;c.palco.visible=true;c.some(0);c.luz.value=0;c.recortes.forEach((_,i)=>c.ergue(i,0));toca('livro-voa',{x:carta.pos.x})
  await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,0,.75,.2),q0:carta.raiz.quaternion.clone(),q1:em,e0:.4,e1:E,ms:760,arco:.7,voltas:1});await mov.espera(260)
  toca('livro-abre',{x:lugar.x});const p0=b.position.clone();await mov.anima(680,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(em,deita,k)},curva.entraSai);toca('pousa',{x:lugar.x});poeira(lugar.clone().setY(0),1.6,1.2,16)
  // Tudo se ergue das páginas, do fundo para a frente.
  toca('caixinha',{x:lugar.x});const po=ritmo(16,()=>part.emite(2,()=>({p:lugar.clone().add(V(sorteia(1.2),sorteia(.2,1.5),sorteia(.7))),v:V(sorteia(.12),sorteia(.05,.4),0),vida:sorteia(.8,1.8),tam:sorteia(.01,.032),cor:forte(cor,sorteia(.6,2.4)),tipo:BRILHO,turb:.35})))
  mov.anima(1700,k=>{c.luz.value=k;lamp.poe(lugar.clone().add(V(.2,1.1,.35)),cor,3.4,.34*k);po()},curva.suave)
  await Promise.all(c.recortes.map(async(_,i)=>{await mov.espera(i*(fx.calmo?120:230));toca('papel-arma',{x:lugar.x+c.recortes[i].position.x,variacao:i%3,vel:1-.05*(4-i)});await mov.anima(520,k=>c.ergue(i,k),curva.passa);c.ergue(i,1)}))
  // A cena vive: o lobo espreita, a menina segue com a lanterna e a lua sobe.
  const [,,lobo,menina,lua]=c.recortes,x1=lobo.position.x,x2=menina.position.x,z5=lua.position.z,passaros=ritmo(300,()=>part.emite(1,()=>({p:lugar.clone().add(V(-1.1,sorteia(1,1.6),-.5)),v:V(sorteia(1,1.5),sorteia(.1,.4),.1),vida:1.9,tam:sorteia(.05,.08),cor:[.75,.72,.62],tipo:PETALA,turb:.3})))
  const vive=()=>{po();passaros();lamp.poe(lugar.clone().add(V(.2,1.1,.35)),cor,3.4,.34+.03*Math.sin(mov.tempo*8))}
  corpo?.reage('alivio');toca('historia',{x:pe.x})
  // Um fio de luz sai da lua e envolve quem lê.
  const f=obj3.fios[0],fu=f.material.uniforms,de=()=>lua.getWorldPosition(V()).add(V(0,.25,0));fu.uCor.value.setRGB(.95,.62,.25);fu.uLuz.value=.8;fu.uForca.value=.9;fu.uAte.value=0;fu.uDe.value=0;const passeio=mov.anima(fx.calmo?1300:2300,(_,k)=>{vive();const s=Math.sin(k*Math.PI);if(!fx.calmo){menina.position.x=x2+.3*curva.suave(k);menina.m.rotation.z=.07*Math.sin(k*30)*s;lobo.position.x=x1-.16*Math.sin(k*VOLTA*.75);lobo.m.rotation.z=.04*Math.sin(k*14)}lua.position.z=z5+.16*curva.suave(k)})
  await mov.espera(fx.calmo?250:700);f.visible=true;const via=(k,p)=>{const q=de(),r=pe;if(k<.5){const s=k/.5,m=1-s,mx=(q.x+r.x)/2,my=3;p.set(m*m*q.x+2*m*s*mx+s*s*(r.x+.6),m*m*q.y+2*m*s*my+s*s*2.2,m*m*q.z+2*m*s*(r.z-.2)+s*s*r.z)}else{const s=(k-.5)/.5,a=s*VOLTA*1.6,ra=.6-.1*s;p.set(r.x+Math.cos(a)*ra,2.2-1.5*s,r.z+Math.sin(a)*ra*.8)}}
  await mov.anima(fx.calmo?700:1150,k=>{fu.uAte.value=k*1.14;f.segue(via,k=>.13+.1*Math.sin(k*Math.PI),camera.position)},curva.suave)
  toca('restaura',{x:pe.x,v:.9});numero(mov,'+'+cura,peitoDe(vitima,corpo).clone().add(V(.65,.6,.3)),'#a9dcff',1.35);aoCurar?.();amb.anel(mov,pe,5,forte(cor,.9),760);amb.onda(mov,pe,cor,1.3);clareia(.07,[1,.85,.55],400)
  part.emite(34,()=>({p:pe.clone().add(V(sorteia(.6),sorteia(.4,2.4),sorteia(.4))),v:V(sorteia(.3),sorteia(.3,1.2),sorteia(.2)),vida:sorteia(.7,1.6),tam:sorteia(.014,.042),cor:forte(Math.random()<.4?[.5,.8,1.3]:cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.4}))
  await Promise.all([passeio,mov.anima(700,k=>{fu.uDe.value=k*1.14;fu.uForca.value=.9*(1-k);f.segue(via,k=>.13+.1*Math.sin(k*Math.PI),camera.position)})]);f.visible=false
  // Fim: as figuras se deitam e o livro fecha.
  volta(1000);aparece(amb.penumbra,.66,0,1000,curva.suave);mov.anima(700,k=>{c.luz.value=1-k;lamp.poe(lugar.clone().add(V(.2,1.1,.35)),cor,3.4,.34*(1-k))});toca('papel-arma',{x:lugar.x,variacao:1,vel:.85})
  await Promise.all(c.recortes.map(async(_,i)=>{await mov.espera((4-i)*60);await mov.anima(260,k=>c.ergue(i,1-k),curva.entra)}));c.palco.visible=false;menina.position.x=x2;lobo.position.x=x1;lua.position.z=z5;menina.m.rotation.z=lobo.m.rotation.z=0
  toca('livro-fecha',{x:lugar.x});await mov.anima(400,k=>{b.abre(1-k);b.quaternion.slerpQuaternions(deita,em,k);b.position.lerpVectors(lugar,p0,k)},curva.entraSai);lamp.apaga();mov.sacode(.1)
  await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:520,arco:.4,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))});b.visible=false;carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Estátua Grotesca ----------
 // O ídolo acorda, cobra um ponto de sanidade e procura a pista com os olhos.
 fx.estatua=async(carta,vitima,corpo,{valor=1,aoPerder,aoAnalisar}={})=>{
  const cor=[.35,1.35,.6],azul=[.4,.75,1.4],s=obj4.estatua,u=s.u,pista=LADO.clone(),pe=peDe(vitima,corpo),desfaz=await conjura(carta,forte(cor,.5),{alto:.32}),centro=V(-1.15,0,-1.25),lamp=amb.lampada(),E=emPe()?1.0:1.2
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.72,1100,curva.suave);const volta=foca(V(-1.1,0,-.8),[.1,emPe()?4.8:3,emPe()?7:5.9],[0,.7,-.1],{k:.74,ms:1300,fov:41})
  // Pedra e pó se juntam até formar o ídolo.
  poeFicha(pista);toca('idolo-surge',{x:centro.x});s.visible=true;s.position.copy(centro);s.rotation.set(0,.12,0);s.scale.setScalar(E);u.uSome.value=1;u.uOlhos.value=u.uVeias.value=0;u.uBrilha.value=.5;u.uCor.value.setRGB(...cor)
  const poco=amb.pocos.pega(V(centro.x,.018,centro.z),4,[.08,.5,.3],1),pk=poco.material.uniforms,po=ritmo(10,()=>part.emite(4,()=>{const a=sorteia(3.15),r=sorteia(1,2);return {p:V(centro.x+Math.cos(a)*r,sorteia(.05,1.9),centro.z+Math.sin(a)*r*.8),v:V(-Math.cos(a)*r*1.5,sorteia(.2),-Math.sin(a)*r*1.2),vida:.62,tam:sorteia(.03,.08),cor:[.05,.16,.14],tipo:CINZA}}))
  await mov.anima(fx.calmo?700:1150,(_,k)=>{po();u.uSome.value=1-curva.suave(k);pk.uK.value=k*.85;u.uBrilha.value=.5*(1-k);lamp.poe(centro.clone().add(V(0,.5,1)),cor,3,.16*k)})
  toca('kit-pousa',{x:centro.x,vel:.7});mov.sacode(.35);poeira(centro,2,1.2,34,[.08,.1,.09]);await mov.espera(240)
  // Os olhos se abrem.
  toca('idolo-olhos',{x:centro.x});await mov.anima(520,(_,k)=>{u.uOlhos.value=k<.45?k*.6:(k<.55?0:1.15*curva.sai((k-.55)/.45));u.uVeias.value=k*.8});mov.sacode(.25);choque(centro.clone().setY(1.5),.03,700)
  // O preço: um fio de sanidade vai de quem analisa até a boca do ídolo.
  toca('sussurros',{x:pe.x});const boca=centro.clone().add(V(.02,1.12*E,.45*E)),h=lente.uHorror;lente.uMexe.value=fx.calmo?0:1;lente.uCentro.value.copy(fx.tela(centro.clone().setY(1.2)))
  const f=obj3.fios[0],fu=f.material.uniforms,cab=()=>corpo?.vivo?corpo.cabeca():vitima.pos.clone().add(V(0,.4,-.2));fu.uCor.value.setRGB(.28,.55,1.1);fu.uLuz.value=.7;fu.uForca.value=1;fu.uAte.value=0;fu.uDe.value=0;f.visible=true;corpo?.reage('horror')
  const via=(k,p)=>{const a=cab(),q=1-k,mx=(a.x+boca.x)/2,mz=(a.z+boca.z)/2+.3;p.set(q*q*a.x+2*q*k*mx+k*k*boca.x,q*q*a.y+2*q*k*3.2+k*k*boca.y,q*q*a.z+2*q*k*mz+k*k*boca.z);const w=k*q*4;p.y+=.08*w*Math.sin(k*13-mov.tempo*9);p.z+=.06*w*Math.cos(k*11-mov.tempo*7)}
  const alma=ritmo(9,()=>part.emite(3,()=>({p:cab().add(naBola(.2)),v:V(sorteia(.2,1.4),sorteia(.5,1.4),sorteia(.3)),vida:sorteia(.5,1),tam:sorteia(.014,.05),cor:forte(azul,sorteia(.7,2.2)),tipo:BRILHO,turb:.5})))
  await mov.anima(fx.calmo?620:900,k=>{fu.uAte.value=k*1.14;f.segue(via,k=>.24-.1*k,camera.position);alma();h.value=(fx.calmo?.25:.42)*k;vitima.u.uSemCor.value=.6*k},curva.suave)
  toca('aperta',{x:pe.x,v:.7});mov.sacode(.35);numero(mov,'−'+valor,cab().add(V(.75,.15,.3)),'#7fc4ff',1.25);aoPerder?.();amb.anel(mov,centro,4.2,forte(cor,1),700)
  await mov.anima(620,k=>{fu.uDe.value=k*1.14;f.segue(via,k=>.24-.1*k,camera.position);h.value=(fx.calmo?.25:.42)*(1-k);vitima.u.uSemCor.value=.6*(1-k*k);u.uVeias.value=.8+.7*k;u.uOlhos.value=1.15+.9*k});f.visible=false;fu.uForca.value=0
  // Dois feixes varrem a mesa e param na pista.
  toca('idolo-feixe',{x:0});const olhos=[-1,1].map(i=>s.localToWorld(V(i*.105,1.28,.3))),feixes=obj3.fios.map((m,i)=>{const w=m.material.uniforms;m.visible=true;w.uCor.value.setRGB(.42,1.5,.62);w.uLuz.value=1;w.uAte.value=1.14;w.uDe.value=0;w.uForca.value=0;return {m,w,o:olhos[i]}}),alvo=V()
  const mira=(a,forca)=>{feixes.forEach(({m,w,o},i)=>{w.uForca.value=forca;const b=a.clone().add(V((i-.5)*.16,0,0));m.segue((k,p)=>p.lerpVectors(o,b,k),k=>.05+.42*k,camera.position)});lamp.poe(a.clone().setY(.55),cor,2.4,.6*forca)}
  const queima=ritmo(12,()=>part.emite(3,()=>({p:alvo.clone().add(V(sorteia(.2),.05,sorteia(.15))),v:V(sorteia(.4),sorteia(.4,1.5),sorteia(.3)),vida:sorteia(.3,.8),tam:sorteia(.014,.045),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,turb:.3})))
  await mov.anima(fx.calmo?700:1050,k=>{const t=k;alvo.set(mistura(-2.3,pista.x,t),.04,-.35+(pista.z+.35)*t+(fx.calmo?0:.42*Math.sin(t*VOLTA*1.25)*(1-t)));s.rotation.y=.12+.45*t;mira(alvo,Math.min(1,k*5));queima()},curva.entraSai)
  mov.sacode(.25);await Promise.all([revelaFicha(pista,[.6,1.5,.6]),mov.anima(620,()=>{mira(pista.clone().add(V(0,.12,0)),1);queima()})]);numero(mov,'Analisada',pista.clone().add(V(-.1,.85,.1)),'#d6ffb8',1.1);aoAnalisar?.()
  await mov.anima(380,k=>mira(pista.clone().add(V(0,.12,0)),1-k));feixes.forEach(o=>{o.m.visible=false;o.w.uForca.value=0});levaFicha();await mov.espera(260)
  // Volta a ser pedra, e depois pó.
  toca('idolo-dorme',{x:centro.x});volta(1100);aparece(amb.penumbra,.72,0,1100,curva.suave);mov.anima(500,k=>{u.uOlhos.value=2.05*(1-k);u.uVeias.value=1.5*(1-k)});await mov.espera(260)
  await mov.anima(760,(_,k)=>{u.uSome.value=k;pk.uK.value=.85*(1-k);if(k<.7)part.emite(3,()=>({p:centro.clone().add(V(sorteia(.7),sorteia(.1,1.8),sorteia(.4))),v:V(sorteia(.4),sorteia(-.2,.5),sorteia(.3)),vida:sorteia(.5,1.2),tam:sorteia(.03,.08),cor:[.05,.16,.14],tipo:CINZA,g:-1.2}))})
  s.visible=poco.visible=false;lamp.apaga();vitima.u.uSemCor.value=0;carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Roupas Chiques ----------
 // Holofote, microfone e um vestido de lantejoulas. O preço do item cai pela metade diante de tanto brilho.
 fx.roupas=async(carta,vitima,corpo,item,{preco=4,monte,aoAdquirir}={})=>{
  const cor=[1.3,1.12,.8],m=obj4.microfone,h=obj4.facho,p=obj4.poca,et=obj4.etiqueta,vivo=corpo?.vivo,pe=peDe(vitima,corpo),guarda=await ergue(carta,cor),x=carta.pos.x,hu=h.material.uniforms,pu=p.material.uniforms,meio=Math.ceil(preco/2),lamp=amb.lampada()
  carta.u.uDestaque.value=1;aparece(amb.penumbra,0,.86,700,curva.suave);const volta=foca(pe,[1.5,3,5.2],[.8,1.0,-.1],{k:emPe()?.7:.78,ms:1100});await mov.espera(420)
  // O holofote bate.
  const de=pe.clone().add(V(-1.2,6.2,-1.6)),d=de.clone().sub(pe),comp=d.length();h.visible=p.visible=true;h.position.copy(pe).setY(.02);h.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());h.scale.set(1.15,comp,1.15);p.position.copy(pe).setY(.024);p.scale.set(2.7,2.4,1);hu.uCor.value.setRGB(...cor);pu.uCor.value.setRGB(1.5,1.3,.95)
  toca('holofote',{x:pe.x});const luz=k=>{hu.uForca.value=k;pu.uForca.value=k;lamp.poe(pe.clone().add(V(-.3,2.9,1)),cor,3.6,.34*k)};await mov.anima(260,(_,k)=>luz(k<.3?.8:k<.5?.15:1));vitima.u.uDestaque.value=1;await mov.espera(140)
  // O vestido troca de tecido, da barra para cima.
  toca('lantejoulas',{x:pe.x});const cintila=ritmo(26,()=>part.emite(1,()=>({p:pe.clone().add(V(sorteia(.5),sorteia(.1,2),sorteia(.35)+.1)),v:V(sorteia(.2),sorteia(.1,.7),0),vida:sorteia(.3,.8),tam:sorteia(.014,.045),cor:forte([1.4,1.25,1],sorteia(1,3.4)),tipo:BRILHO})));corpo?.reage('gesto')
  const mic=pe.clone().add(V(.95,0,.5));m.u.uSome.value=1;m.visible=true;m.position.copy(mic);m.rotation.set(-.12,-.5,0);m.scale.setScalar(1.15)
  mov.espera(300).then(()=>toca('microfone',{x:mic.x}));await mov.anima(fx.calmo?700:1100,(_,k)=>{cintila();if(vivo)corpo.u.uChique.value=curva.suave(k);else vitima.u.uBrilho.value=k;m.u.uSome.value=1-limita(k*2-.6)});if(!vivo)vitima.u.uBrilho.value=0
  toca('banda',{x:pe.x});amb.anel(mov,pe,4.6,forte(cor,.8),800)
  // O item entra em cena com a etiqueta.
  const u=item.u,lug=naTela(pe.clone().setY(1.45),emPe()?1.0:2.35,emPe()?.75:.1,.3),frente=olha.clone().multiply(gira(0,-.16,0));u.uDestaque.value=1;item.visivel(true).poe({pos:monte.clone(),quat:DEITADA.clone(),escala:1,giro:0}).atualiza(0);toca('pega',{x:monte.x})
  let vivo1=true;(async()=>{while(vivo1)await mov.anima(100,cintila)})()
  await item.vai(mov,{pos:lug,quat:frente,escala:emPe()?.66:1.0},fx.calmo?560:680,curva.entraSai,{arco:.5});toca('brilho',{x:lug.x,v:.7})
  const canto=()=>V(.42,.6,.09).multiplyScalar(item.escala).applyQuaternion(item.raiz.quaternion).add(item.pos);et.escreve(preco);et.visible=true;et.quaternion.copy(frente);toca('etiqueta',{x:lug.x})
  await mov.anima(460,(k,t)=>{et.position.copy(canto());et.scale.setScalar(.9*curva.passa(limita(t*1.6)));et.quaternion.copy(frente).multiply(gira(0,0,-.35-.5*Math.exp(-t*4)*Math.cos(t*14)))})
  await mov.espera(260)
  // Ela sorri, o preço cede.
  corpo?.reage('alivio');toca('risca',{x:lug.x});await mov.anima(260,k=>et.escreve(preco,k));toca('preco',{x:lug.x});mov.sacode(.12);part.emite(24,()=>({p:et.position.clone().add(V(.35,0,.05)).add(naBola(.3)),v:naBola(1.4).add(V(0,.6,0)),vida:sorteia(.4,1),tam:sorteia(.014,.045),cor:forte([1.5,1.1,.4],sorteia(1,3)),tipo:BRILHO}))
  await mov.anima(340,(k)=>{et.escreve(preco,1,meio,limita(k));et.scale.setScalar(.9*(1+.16*Math.sin(k*Math.PI)))},curva.sai);await mov.espera(480)
  // Paga: as moedas saltam da mão até o item.
  const g=new T.Quaternion();await Promise.all(obj3.moedas.slice(0,meio).map(async(c,i)=>{await mov.espera(i*190);const a=corpo?.vivo?corpo.maoD():pe.clone().setY(1),b=lug.clone().add(V((i-(meio-1)/2)*.3,-.3,.12)),alto=a.clone().lerp(b,.5).add(V(0,1.15,.4)),via=new T.QuadraticBezierCurve3(a,alto,b),eixo=V(1,.3,.2).normalize();c.visible=true;c.scale.setScalar(.36);c.u.uSome.value=0;c.u.uAcende.value=.35;toca('moeda',{x:a.x,variacao:i%3})
   await mov.anima(620,(k,t)=>{via.getPoint(t,c.position);c.quaternion.copy(olha).multiply(g.setFromAxisAngle(eixo,t*(fx.calmo?4:17)));cintila()});toca('moeda',{x:b.x,variacao:(i+1)%3,v:.8});estilhaco(b,[1.4,1,.35],12,1.8,{tam:.016,g:-3});c.visible=false}))
  numero(mov,'−$'+meio,lug.clone().add(V(-.1,.35,.4)),'#ffe08a',1.1);aparece(u.uBrilho,0,1,700,curva.suave).then(()=>u.uBrilho.value=0);toca('brilho',{x:lug.x});aoAdquirir?.(meio);await mov.anima(300,k=>et.scale.setScalar(.9*(1-k)));et.visible=false;await mov.espera(380)
  // Fecha a cortina.
  volta(1000);const mao=fx.diante(5.6,0,-1.5);item.vai(mov,{pos:mao,quat:olha.clone(),escala:1},620,curva.entraSai,{arco:.3});toca('desliza',{x:0});vivo1=false
  toca('holofote',{x:pe.x,vel:.88,v:.8});await mov.anima(700,(_,k)=>{luz(1-k);if(vivo)corpo.u.uChique.value=1-curva.suave(k);m.u.uSome.value=limita(k*1.4)});aparece(amb.penumbra,.86,0,700,curva.suave)
  h.visible=p.visible=m.visible=false;lamp.apaga();m.rotation.set(0,0,0);if(vivo)corpo.u.uChique.value=0;vitima.u.uDestaque.value=0;await guarda()
 }
 return fx
}
