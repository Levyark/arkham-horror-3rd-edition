// Zoey Samaras: a faca de cozinha, o crucifixo, a Arma Enfeitiçada e Atender ao Chamado.
// Nenhuma regra mora aqui. Quem chama diz os números e os lugares, e recebe avisos no instante em que a mesa deve mudar.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2,SANTA=[1.5,1.08,.52],ACO=[1.1,1.2,1.4],SANGUE=[.62,.012,.016],FANTASMA=[.10,1.15,.72],BRASA=[2.2,.62,.10]

export function criarZoey({fx,mov,part,amb,obj6,oz,velas,apetrechos,camera,numero:escreve}){
 const {V,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,impacto,olha,choque,conjura,fumo}=fx.pecas
 const {lua}=obj6,mapa=fx.mapa,o=mapa.o
 // Com o celular em pé, os textos encolhem e a câmera recua nas cenas de dois.
 const numero=(m,texto,p,cor,tam=1)=>escreve(m,texto,p,cor,emPe()?tam*.62:tam),recua=p=>emPe()?p.map((v,i)=>i?v*1.32:v):p
 const emPe=()=>camera.aspect<1,alto=(p,y)=>p.clone().setY(p.y+y),trecho=(t,a,b)=>limita((t-a)/(b-a)),liso=(t,a,b)=>curva.suave(trecho(t,a,b))
 const agenda=()=>{const f=new Set();return (n,quando,t,fn)=>{if(t>=quando&&!f.has(n)){f.add(n);fn()}}}
 const vira=(corpo,rumo,ms)=>{const a=corpo.vira,d=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));return mov.anima(ms,k=>corpo.vira=a+d*k,curva.suave)}
 const contra=(corpo,c,f=1)=>corpo?.u.uContra.value.setRGB(c[0]*f,c[1]*f,c[2]*f)
 const ergue=(corpo,ate,ms=700)=>{const a=corpo.ergue;return mov.anima(ms,k=>corpo.ergue=mistura(a,ate,k),curva.suave)}
 const poePlano=(m,p,tam,cor,forca=1)=>{m.visible=true;m.position.copy(p);m.quaternion.copy(olha);m.scale.set(tam,tam,1);if(cor)m.u.uCor.value.setRGB(...cor);m.u.uForca.value=forca;return m}
 const relogio=(corpo,clipe)=>{const T0=mov.tempo;return ()=>corpo.clipe===clipe?corpo.tempo:mov.tempo-T0+.001}
 // Deita um plano no chão com a borda de baixo em a e o rumo para b.
 const M=new T.Matrix4(),X=V(),Y=V(),Z=V(),CIMA=V(0,1,0)
 const noRumo=(m,a,b,comp,larg)=>{Y.copy(b).sub(a).setY(0).normalize();X.crossVectors(Y,CIMA).normalize();M.makeBasis(X,Y,CIMA);m.quaternion.setFromRotationMatrix(M);m.scale.set(larg,comp,1);m.position.copy(a).addScaledVector(Y,comp/2).setY(.035)}
 // Põe um plano em pé ao longo de um segmento, virado para a câmera.
 const noFio=(m,a,b,larg,sobra=1)=>{Y.copy(b).sub(a);const L=Y.length()||.001;Y.divideScalar(L);Z.copy(camera.position).sub(a);X.crossVectors(Y,Z).normalize();Z.crossVectors(X,Y);M.makeBasis(X,Y,Z);m.quaternion.setFromRotationMatrix(M);m.scale.set(larg,L*sobra,1);m.position.copy(a).addScaledVector(Y,L*sobra/2)}
 const luzDaCruz=(p,tam,k,forca,cor=SANTA)=>{const m=oz.clarao;m.visible=forca>.01;if(!m.visible)return;m.position.copy(p);m.quaternion.copy(olha);m.position.add(V(0,0,.12).applyQuaternion(olha));m.scale.set(tam,tam,1);m.u.uCor.value.setRGB(...cor);m.u.uK.value=k;m.u.uGira.value=mov.tempo*.12;m.u.uForca.value=forca*.34}
 const poCruz=(p,n,cor=SANTA)=>part.emite(n,()=>({p:p.clone().add(naBola(.08)),v:naBola(.5).add(V(0,.3,0)),vida:sorteia(.4,1.1),tam:sorteia(.008,.026),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,turb:.35}))
 const gotas=(p,rumo,n,vel=2.6)=>part.emite(n,()=>({p:p.clone().add(naBola(.05)),v:rumo.clone().multiplyScalar(sorteia(.3,1)*vel).add(naBola(vel*.42)).add(V(0,sorteia(.2,1.3),0)),vida:sorteia(.35,.85),tam:sorteia(.014,.045),cor:forte(SANGUE,sorteia(.7,1.7)),tipo:FAISCA,g:-7.5,ar:.6}))
 // Um alvo sem corpo é uma carta deitada. Ela se levanta para levar os golpes.
 function levanta(alvo){
  if(alvo.corpo3d?.vivo)return ()=>Promise.resolve()
  const c0=alvo.casa?.clone(),p0=alvo.pos.clone(),q0=alvo.quat.clone(),p1=p0.clone().add(V(0,.95,0)),q1=new T.Quaternion(),k={v:0};let vivo=true
  const vai=(a,b,ms)=>mov.anima(ms,x=>{if(!vivo)return;k.v=mistura(a,b,x);q1.copy(olha);alvo.pos.lerpVectors(p0,p1,k.v);alvo.quat.slerpQuaternions(q0,q1,k.v*.86)},curva.suave)
  // Os golpes empurram a carta em volta da casa dela, que sobe junto.
  alvo.casa=p1.clone();vai(0,1,520);const devolve=()=>{alvo.casa=c0||p0.clone()}
  return (fica=false)=>{if(fica){vivo=false;return Promise.resolve()}devolve();return vai(k.v,0,420)}
 }

 // ---------- atacar com a faca ----------
 // Ela lê o corpo do alvo como quem lê uma peça de carne: o traçado do corte aparece, ela avança, crava duas vezes e abre pela linha.
 fx.facaAtaca=async(alvo,vitima,corpo,{dano=1,desgaste,mata=false,aoAcertar,bonus='+2 de Força',encantada=false}={})=>{
  const eu=vitima.pos.clone(),casa=(alvo.casa||alvo.pos).clone(),x=casa.x,ela=!!alvo.corpo3d?.vivo,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,cor=encantada?FANTASMA:[1.5,.24,.09],desce=levanta(alvo)
  const dir=casa.clone().sub(eu).setY(0),longe=dir.length();dir.normalize();const passo=Math.max(0,longe-(ela?1.18:1.12)),perto=eu.clone().addScaledVector(dir,passo),rumo=Math.atan2(dir.x,dir.z)
  const peito=()=>ela?mirar(alvo):alvo.pos.clone(),frente=(p,d=.3)=>p.clone().add(V(0,0,d).applyQuaternion(olha)),C=oz.cortes,cu=C.u
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.76,600,curva.suave)
  const meio=(emPe()?eu:perto).clone().lerp(casa,emPe()?.48:.5),fica=mapa.olhar(meio,recua([.75*Math.sign(dir.x||1),2.45,4.6]),[.1,.86,0],{ms:760,fov:36});vira(corpo,rumo*.9,420);ergue(corpo,.14)
  toca('faca-afia',{x:eu.x});contra(corpo,cor,.12)
  // O traçado: linha por linha, com os números dos cortes.
  await mov.espera(360);toca('giz',{x,v:.8,vel:1.25});poePlano(C,frente(peito()),1,encantada?[.2,1.3,.85]:[1.5,.30,.14]);cu.uAberto.value=0;cu.uK.value=0
  const larg=()=>ela?1.95:1.06,alt=()=>ela?1.95:1.6,poeC=()=>{C.position.copy(frente(peito(),ela?.55:.06));C.quaternion.copy(ela?olha:alvo.raiz.quaternion);C.scale.set(larg()*(1+.04*Math.sin(mov.tempo*5)),alt(),1)}
  const luz=amb.lampada();if(bonus)numero(mov,bonus,alto(eu,emPe()?1.9:2.4).add(V(0,0,.3)),'#ffd2b8',.8)
  await mov.anima(620,k=>{poeC();cu.uK.value=k;cu.uForca.value=1;luz.poe(peito().add(V(0,.2,.8)),cor,3,.28*k)})
  corpo.reage('ataca',{mesmo:true,passa:.14});const agora=relogio(corpo,'ataca'),q0=vitima.pos.clone()
  // Cada estocada acerta onde a lâmina está.
  const crava=(forca,n)=>{const p=peito().add(naBola(.12)).add(V(0,ela?.05:.1,0));toca('faca-estoca',{x,vel:n?.92:1});impacto(alvo,p,cor,{forca,n:26,som:.45});if(ela)alvo.corpo3d.sofre(.7);gotas(p,dir.clone().negate(),34);if(encantada)estilhaco(p,FANTASMA,18,2.6,{g:-1});amb.clarao(mov,p,cor,3,360,.6);mov.congela(60);mov.sacode(.28);cu.uAberto.value+=.14}
  await mov.anima(2620,()=>{
   const t=agora(),vai=curva.entraSai(trecho(t,.22,.62)),vem=curva.suave(trecho(t,2.2,2.85));vitima.pos.lerpVectors(q0,perto,vai*(1-vem));poeC();luz.poe(peito().add(V(0,.2,.8)),cor,2.4,.2*(1-trecho(t,1.7,2.3)))
   marca('corre',.24,t,()=>{toca('esquiva',{x:eu.x,v:.6});poeira(eu.clone().setY(0),.8,.8,12)})
   marca('um',.68,t,()=>crava(.5,0));marca('dois',1.12,t,()=>crava(.6,1))
   marca('rasga',1.40,t,()=>{toca('faca-rasga',{x});const p=frente(peito(),.6);poePlano(lua,p,2.6,cor,1.1);lua.scale.set(1.4,2.2,1);lua.quaternion.copy(olha).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),2.7));mov.anima(360,k=>{lua.u.uForca.value=1.3*(1-k)**1.4;lua.scale.set(1.4+.8*k,2.2+.8*k,1)}).then(()=>lua.visible=false)
    impacto(alvo,peito(),forte(cor,.55),{forca:.85,n:80,som:.8});if(ela)alvo.corpo3d.sofre(1);gotas(peito(),dir.clone().negate().add(V(-.6,.3,.2)),90,4.2);choque(peito(),.055,700);clareia(.05,encantada?[.4,1,.75]:[1,.42,.25],240);mov.congela(110);mov.sacode(.7);amb.anel(mov,casa,4.6,forte(cor,.4),700)
    if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,260,curva.sai);numero(mov,'−'+dano,frente(peito(),.8).add(V(emPe()?.1:ela?.5:.85,ela?-.55:.05,0)),'#ff5236',1.3);aoAcertar?.()
    // As linhas se abrem e queimam de uma vez.
    const a0=cu.uAberto.value;mov.anima(520,k=>{cu.uAberto.value=mistura(a0,1.5,curva.sai(k));cu.uForca.value=(1+1.4*(1-k)*k*4)*(1-k)}).then(()=>C.visible=false)})
   // O sangue sai da lâmina com um golpe seco no ar.
   marca('sacode',1.99,t,()=>{toca('sangue-pinga',{x:vitima.pos.x});const a=corpo.lamina(.2),b=corpo.lamina(1);part.emite(46,i=>{const k=Math.random();return {p:a.clone().lerp(b,k),v:b.clone().sub(a).normalize().multiplyScalar(sorteia(1.4,3.4)).add(naBola(.6)),vida:sorteia(.3,.6),tam:sorteia(.012,.035),cor:forte(SANGUE,sorteia(.7,1.7)),tipo:FAISCA,g:-8}})})
  })
  C.visible=false;vitima.pos.copy(q0);luz.apaga();contra(corpo,cor,0);aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave)
  if(mata){if(!ela)desce(true);await fx.derrotar(alvo,{cor:encantada?[.2,1,.65]:[1,.36,.1],ms:1300})}else{await desce();await mov.espera(200)}
  vira(corpo,vira0,650);ergue(corpo,ergue0);alvo.u.uDestaque.value=vitima.u.uDestaque.value=0;await fica(850)
 }

 // ---------- defender com a faca ----------
 // Um cepo surge no chão, a cruz puxa as perdições até ele, a faca as pica em rodelas e a luz da cruz queima o que sobrou.
 fx.facaDefende=async(vitima,corpo,{p=vitima.pos.clone(),fichas,espolio=fichas.length>1,texto=true}={})=>{
  const mal=[2.1,.2,.07],marca=agenda(),x=p.x,n=fichas.length,ergue0=corpo.ergue,vira0=corpo.vira,S=corpo.dados.escala,meio=fichas.reduce((s,q)=>s.add(q),V()).divideScalar(n)
  const fica=mapa.olhar(p.clone().lerp(meio,.16),[.15,2.25,3.75],[0,.86,.25],{ms:900,fov:36}),cepo=apetrechos.cepo(corpo,V(-.06,0,.555))
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.8,900,curva.suave);ergue(corpo,.10);vira(corpo,.12,600)
  const lista=fichas.map(q=>{const g=o.ficha('Perdição',alto(q,.05),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...mal);g.u.uAcende.value=.2;const v=o.veia(q,2.4,mal);return {g,v,q:q.clone(),giro:sorteia(3)}}),pilha=Math.min(n,oz.fichas.length),E=Math.min(.10,.062*S*1.0/pilha)
  oz.arte(lista[0].g.u.uArte.value);mov.anima(800,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai)
  const RX=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2),topo=i=>corpo.local(-.06,.074,.555).add(V(0,E*i,0))
  corpo.reage('defende',{mesmo:true,passa:.2});const agora=relogio(corpo,'defende'),luz=amb.lampada(),a=V(),b=V();toca('cruz-ergue',{x})
  const CORTA=[1.05,1.28,1.51,1.74],corte=CORTA.map(()=>0);let fim=null
  await mov.anima(3720,()=>{
   const t=agora(),cz=corpo.meioDaCruz(),santa=liso(t,.25,.5)*(1-liso(t,.85,1.05))*.85+.85*liso(t,2.55,2.85)*(1-liso(t,3.35,3.7))
   cepo.mostra(liso(t,.25,.7)*(1-liso(t,3.1,3.6)));luzDaCruz(cz,mistura(1.4,2.7,liso(t,2.5,2.8)),.55+.45*liso(t,2.5,2.8),santa);luz.poe(cz,SANTA,3.6,.26*santa);contra(corpo,SANTA,.32*santa);if(santa>.2&&Math.random()<.6)poCruz(cz,1)
   marca('puxa',.42,t,()=>toca('defende-puxa',{x:meio.x}))
   // A cruz chama: cada ficha se solta do chão, encolhe e cai empilhada no cepo.
   lista.forEach((d,i)=>{const at=i*.05,k=curva.entraSai(trecho(t,.42+at,.96+at));if(!d.g.visible)return
    a.copy(d.q).setY(.05);b.copy(topo(Math.min(i,pilha-1)));const tr=(1-k)*trecho(t,.2,.42);d.g.position.lerpVectors(a,b,k).add(V(.03*Math.sin(t*47+i),.95*Math.sin(k*Math.PI),.03*Math.cos(t*43)).multiplyScalar(k>0&&k<1?1:tr));d.g.rotation.set(5*k*(1-k),t*2*k+d.giro*(1-k),4*k*(1-k));d.g.scale.setScalar(mistura(.46,.11*S,k));d.g.u.uAcende.value=.2+1.2*Math.sin(k*Math.PI)
    d.v.u.uForca.value=1-k;if(k>0&&k<1&&Math.random()<.7)part.emite(2,()=>({p:d.g.position.clone().add(naBola(.15)),v:naBola(.4),vida:sorteia(.3,.8),tam:sorteia(.015,.045),cor:forte(mal,sorteia(.5,1.4)),tipo:BRILHO,turb:.4}))
    if(k>=1){d.g.visible=false;if(i<pilha){const f=oz.fichas[i];f.visible=true;f.u.uSome.value=f.u.uEspalha.value=0;f.u.uCorta.value.fill(0);f.u.uCor.value.setRGB(...mal);f.u.uAcende.value=.35;toca('ficha',{x});poeira(topo(0).clone(),.3,.3,5)}}})
   for(let j=0;j<4;j++){marca('c'+j,CORTA[j],t,()=>{toca('faca-pica',{x,vel:1+.04*j});mov.sacode(.16);const q=topo(pilha);q.copy(corpo.lamina(.55)).setY(topo(pilha).y);estilhaco(q,[1.6,.3,.08],14,2.2,{g:-6,tam:.018});part.emite(6,()=>({p:q.clone().add(naBola(.08)),v:V(sorteia(.3),sorteia(.3,.9),sorteia(.3)),vida:sorteia(.3,.7),tam:sorteia(.03,.08),cor:[.05,.012,.012],tipo:FUMACA,ar:1.4}));amb.clarao(mov,alto(q,.15),BRASA,1.8,180,.5)});corte[j]=curva.sai(trecho(t,CORTA[j]+.01,CORTA[j]+.17))}
   const voa=liso(t,2.20,2.62),some=trecho(t,2.72,3.12)
   for(let i=0;i<pilha;i++){const f=oz.fichas[i];if(!f.visible)continue
    f.position.copy(topo(i));f.quaternion.copy(corpo.pose.quaternion).multiply(RX).slerp(olha,voa*.85);f.scale.set(.11*S,.11*S,E/.16)
    // Quando varridas, elas ficam no ar, na frente da cruz.
    if(voa>0){f.position.add(V(-.12*voa,(.75+.10*i)*voa,.1*voa));f.scale.z=mistura(E/.16,.14*S,voa)}
    corte.forEach((c,j)=>f.u.uCorta.value[j]=c*(.34+.06*j));f.u.uCorta.value[4]=corte[3]*.1;f.u.uEspalha.value=voa*1.15;f.u.uAcende.value=.35+2.2*liso(t,2.6,2.85);f.u.uSome.value=some;if(some>=1)f.visible=false
    if(some>0&&some<1)part.emite(3,()=>({p:f.position.clone().add(V(sorteia(.55)-.25,sorteia(.25),sorteia(.2))),v:V(sorteia(.4),sorteia(.4,1.4),sorteia(.4)),vida:sorteia(.5,1.2),tam:sorteia(.012,.05),cor:Math.random()<.4?[.03,.02,.02]:forte(SANTA,sorteia(.8,2.4)),tipo:Math.random()<.4?CINZA:BRILHO,turb:.5}))}
   marca('varre',2.18,t,()=>toca('varre-tabua',{x}))
   marca('luz',2.70,t,()=>{toca('cruz-luz',{x});toca('cruz-marca',{x,v:.7});clareia(.10,[1,.88,.6],420);choque(cz,.04,760);mov.sacode(.3);amb.anel(mov,p,7,forte(SANTA,.9),900);amb.clarao(mov,cz,SANTA,5.5,700,.8)
    if(texto)numero(mov,`−${n} ${n>1?'perdições':'perdição'}`,alto(p,emPe()?1.75:1.15).add(V(emPe()?.1:1.1,0,.3)),'#ffe9b8',.8);fim=mov.espera(700)})
  })
  await fim;for(const d of lista){d.g.visible=d.v.visible=false;mapa.maos.delete(d.g)}for(const f of oz.fichas)f.visible=false;oz.clarao.visible=false;cepo.mostra(0);luz.apaga();contra(corpo,SANTA,0)
  if(espolio){const a=alto(p,.3).add(V(.5,0,.8));toca('moeda',{x});part.emite(14,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:[3.2,2,.7],tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.1,0,.5)),'#ffd98a',.85);await mov.espera(560)}
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);ergue(corpo,ergue0,800);vira(corpo,vira0,500);vitima.u.uDestaque.value=0;await fica(900)
 }

 // ---------- o crucifixo ----------
 // A luz sai da prata, joga no chão a sombra comprida da cruz e, onde a sombra termina, marca o alvo a fogo.
 // vida: quanto resta à cruz depois de pagar o dano. Em zero, ela se parte.
 fx.crucifixo=async(carta,alvo,vitima,corpo,{dano=1,desgaste,mata=false,vida=2,aoAcertar}={})=>{
  const eu=vitima.pos.clone(),casa=(alvo.casa||alvo.pos).clone(),x=eu.x,ela=!!alvo.corpo3d?.vivo,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,falha=!(dano>0),som=oz.sombra,su=som.u,mk=oz.marca,mu=mk.u
  const dir=casa.clone().sub(eu).setY(0),longe=dir.length(),rumo=Math.atan2(dir.x,dir.z),peito=()=>ela?mirar(alvo):alvo.pos.clone(),desfaz=carta?await conjura(carta,SANTA,{alto:.7}):null,desce=levanta(alvo)
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.9,700,curva.suave)
  const fica=mapa.olhar(eu.clone().lerp(casa,emPe()?.55:.42),recua([-.35*Math.sign(dir.x||1),2.7,4.7]).map(v=>v*limita(longe/2.7,1,1.6)),[0,.92,0],{ms:800,fov:36});vira(corpo,rumo*.8,420);ergue(corpo,.10)
  corpo.reage('crucifixo',{mesmo:true,passa:.18});toca('cruz-ergue',{x});const agora=relogio(corpo,'crucifixo'),luz=amb.lampada(),longa=amb.lampada();let soa=null
  // Ela paga primeiro: a prata racha um pouco mais.
  marca('nada',99,0,()=>{});numero(mov,'−1 Crucifixo',alto(eu,emPe()?2.0:2.45).add(V(-.5,0,.3)),'#e6ecf5',.72)
  await mov.anima(falha?2700:3500,()=>{
   const t=agora(),cz=corpo.meioDaCruz(),pulsa=.92+.08*Math.sin(t*23),sobe=liso(t,.55,1.2),forte_=falha?sobe*(1-liso(t,1.45,1.75))*(t>1.1?.5+.5*Math.sin(t*61)**2:1):sobe*(1-liso(t,2.9,3.5))+.9*trecho(t,2.40,2.47)*(1-trecho(t,2.5,2.95))
   luzDaCruz(cz,mistura(1.4,2.5,liso(t,.7,2.4)),.6+.5*sobe,forte_*pulsa);luz.poe(cz.clone().add(V(0,.1,.35)),SANTA,3.4,.32*forte_);longa.poe(peito().add(V(-dir.x*.2,.5,.7)),SANTA,2.8,.24*forte_*trecho(t,1.1,1.6));contra(corpo,SANTA,.55*forte_);if(forte_>.2)poCruz(cz,1)
   // A sombra corre até ele.
   const g=corpo.local(0,0,.32).setY(0);som.visible=forte_>.02;noRumo(som,g,casa,Math.max(1.6,longe*1.18),Math.max(2.6,longe*1.05));su.uCor.value.setRGB(...SANTA);su.uK.value=curva.sai(trecho(t,.85,1.75));su.uForca.value=Math.min(1,forte_)*.72;su.uTreme.value=falha?1:trecho(t,2.2,2.45)
   marca('acende',.72,t,()=>{soa=toca('cruz-luz',{x});if(!falha)amb.anel(mov,eu,5,forte(SANTA,.5),900)})
   if(falha){marca('apaga',1.62,t,()=>{toca('fumaca',{x});fumo(cz,8,[.10,.095,.09],{r:.06,sobe:.6,tam:.22});numero(mov,'A luz se apaga',alto(eu,1.5).add(V(1.1,0,.4)),'#c9c2b4',.72)});return}
   if(t>1.35&&mk.visible===false&&t<2.4){poePlano(mk,peito(),1,[1.4,.62,.18],0);mu.uK.value=mu.uEsfria.value=0;toca('cruz-marca',{x:casa.x})}
   if(mk.visible){mk.position.copy(peito()).add(V(0,ela?.05:.0,ela?.55:.06).applyQuaternion(olha));mk.quaternion.copy(ela?olha:alvo.raiz.quaternion);mk.scale.set(ela?1.35:.95,ela?1.35:.95,1);mu.uForca.value=trecho(t,1.35,1.6);mu.uK.value=curva.sai(trecho(t,1.35,2.35));if(ela&&!fx.calmo&&Math.random()<.10)alvo.corpo3d.sofre(.2)
    if(Math.random()<.8)part.emite(2,()=>({p:mk.position.clone().add(V(Math.random()<.5?sorteia(.5):0,sorteia(.5),0).applyQuaternion(olha)),v:V(sorteia(.2),sorteia(.4,1.4),sorteia(.2)),vida:sorteia(.4,1),tam:sorteia(.012,.05),cor:Math.random()<.4?[.05,.045,.04]:forte(BRASA,sorteia(.5,1.4)),tipo:Math.random()<.4?FUMACA:BRILHO,turb:.4}))}
   marca('clarao',2.45,t,()=>{const p=peito();toca('cruz-fulge',{x:casa.x});impacto(alvo,p,SANTA,{forca:.9,n:80,som:.6});if(ela)alvo.corpo3d.sofre(1);clareia(.11,[1,.9,.66],460);choque(cz,.06,800);mov.congela(100);mov.sacode(.6);amb.clarao(mov,p,SANTA,3.6,560,.5);estilhaco(p,SANTA,44,4.2,{g:-3})
    if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,260,curva.sai);numero(mov,'−'+dano,p.clone().add(V(emPe()?.1:ela?.55:.8,ela?-.35:.45,.5)),'#ffcf6b',1.3);aoAcertar?.()})
   if(t>2.5)mu.uEsfria.value=trecho(t,2.5,3.4)
  })
  som.visible=oz.clarao.visible=false;luz.apaga();longa.apaga();contra(corpo,SANTA,0);if(mk.visible)mov.anima(700,k=>mu.uForca.value=1-k).then(()=>mk.visible=false)
  if(vida<=0)await parte(corpo,x)
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave)
  if(mata){if(!ela)desce(true);await fx.derrotar(alvo,{cor:[1,.72,.28],ms:1400})}else await desce()
  vira(corpo,vira0,650);ergue(corpo,ergue0);alvo.u.uDestaque.value=vitima.u.uDestaque.value=0;await Promise.all([fica(850),desfaz?.()])
 }
 // A prata estala e se parte, e as contas vermelhas do terço rolam pela mesa.
 async function parte(corpo,x){
  const p=corpo.meioDaCruz();toca('cruz-quebra',{x});corpo.semCruz=true;corpo.cruz(false);mov.congela(120);mov.sacode(.4);clareia(.08,[1,1,1],260);estilhaco(p,ACO,46,3.2,{g:-7,tam:.03});amb.clarao(mov,p,ACO,3.4,420,.8);numero(mov,'O crucifixo se parte',alto(p,.75).add(V(.3,0,.3)),'#ff9a8a',.72)
  part.emite(26,()=>({p:p.clone().add(naBola(.08)).add(V(0,-.15,0)),v:V(sorteia(1.1),sorteia(.4,1.8),sorteia(1.1)),vida:sorteia(.7,1.3),tam:sorteia(.03,.05),cor:[1.1,.03,.03],tipo:FAISCA,g:-6,ar:.4}));await mov.espera(900)
 }

 // ---------- Arma Enfeitiçada ----------
 const veiu=(bs,f)=>{for(const b of bs){b.u.uForca.value*=f;if(b.u.uForca.value<.01)b.visible=false}}
 const roda=(p,r,n=5)=>{const v=velas();if(!v)return null;v.poe(p,r,.62,n);v.cor([.44,.40,.30],[.12,1.35,.85]);v.forca(0,0);v.mostra(true);return {k(a){v.forca(limita(a*1.6),limita(a*1.6-.6))},some(){v.mostra(false);v.cor([.62,.5,.34],[1.5,.62,.14])}}}
 const alma=(p,n=1)=>part.emite(n,()=>({p:p.clone().add(naBola(.12)),v:V(sorteia(.2),sorteia(.3,1.1),sorteia(.2)),vida:sorteia(.6,1.4),tam:sorteia(.012,.05),cor:forte(FANTASMA,sorteia(.5,1.8)),tipo:BRILHO,turb:.6}))
 // Na faca dela: a cruz corre o fio, e atrás dela o aço se enche de sinais e de fumaça de fantasma.
 // Em qualquer outra arma, os sinais e a fumaça sobem da carta da arma.
 fx.armaEnfeitica=async(carta,vitima,corpo,{arma=null,outra=!!arma}={})=>{
  const eu=vitima.pos.clone(),x=eu.x,cor=FANTASMA,marca=agenda(),faz=!!corpo?.vivo&&!!corpo.tem('enfeitica')&&!outra,desfaz=carta?await conjura(carta,cor,{alto:.8}):null,[A,B,C]=oz.bafos,luz=amb.lampada();vitima.u.uDestaque.value=1
  aparece(amb.penumbra,amb.penumbra.value,.86,800,curva.suave);for(const b of oz.bafos){b.u.uCor.value.setRGB(...cor);b.u.uRosto.value=0;b.u.uSobe.value=1}
  if(faz){
   const e=oz.encanto(corpo),vira0=corpo.vira,ergue0=corpo.ergue,v=roda(eu.clone().add(V(0,0,.1)),1.2,7);vira(corpo,.10,500);ergue(corpo,.10);corpo.encantada=true;let fica=mapa.olhar(eu,[.22,2.3,2.95],[.04,1.38,0],{ms:900,fov:34})
   corpo.reage('enfeitica',{mesmo:true,passa:.2});toca('encanto-velas',{x});const agora=relogio(corpo,'enfeitica');e.u.uK.value=0;let rosto=null
   await mov.anima(4000,()=>{
    const t=agora(),k=liso(t,.88,2.12),cabo=corpo.lamina(0),ponta=corpo.lamina(1),alt=liso(t,2.3,2.75);v?.k(liso(t,.15,.8)*(1-.999*liso(t,3.5,3.95)));e.u.uK.value=k;e.u.uPulsa.value=1.6*liso(t,2.7,2.8)*(1-liso(t,2.8,3.6));corpo.encanto=k>0?.62:0;e.forca(corpo.encanto)
    const fio=cabo.clone().lerp(ponta,k);if(t>.85&&t<2.2){part.emite(3,()=>({p:fio.clone().add(naBola(.02)),v:naBola(.9).add(V(0,.5,0)),vida:sorteia(.2,.55),tam:sorteia(.008,.022),cor:forte(Math.random()<.5?ACO:cor,sorteia(1,2.6)),tipo:FAISCA,g:-3}));luzDaCruz(corpo.meioDaCruz(),.7,.5,.42*Math.sin(trecho(t,.85,2.2)*Math.PI),[.55,1.3,.95])}else oz.clarao.visible=false
    // A fumaça se prende à lâmina e engrossa conforme os sinais aparecem.
    A.visible=t>1;A.u.uForca.value=(.24+.4*alt)*k*(1-liso(t,3.3,3.9));noFio(A,cabo,ponta,.42+.25*alt,1.6);B.visible=t>1.4;B.u.uForca.value=.6*liso(t,1.4,2.2)*(1-liso(t,3.2,3.8));B.position.copy(cabo).lerp(ponta,.5).add(V(0,.32,0));B.quaternion.copy(olha);B.scale.set(.75,.95,1)
    luz.poe(cabo.clone().lerp(ponta,.5).add(V(0,.1,.35)),cor,3.2,.15*k*(1-liso(t,3.2,3.9))+.10*e.u.uPulsa.value);contra(corpo,cor,.24*k*(1-liso(t,3.2,3.9)));if(t>1&&t<3.4)alma(fio,1)
    marca('risca',.9,t,()=>toca('encanto-risca',{x}));marca('ergue',2.2,t,()=>{toca('faca-afia',{x,v:.7,vel:.85});fica=mapa.olhar(eu,[.12,2.6,4.7],[0,1.78,0],{ms:620,fov:37})})
    marca('desperta',2.74,t,()=>{const p=ponta.clone();toca('encanto-desperta',{x});clareia(.08,[.4,1,.75],420);choque(p,.045,800);mov.sacode(.3);amb.anel(mov,eu,6,forte(cor,.8),900);estilhaco(p,cor,40,3,{g:-1,alto:1});amb.clarao(mov,p,cor,5,700,.7)
     // Um rosto se forma na fumaça, olha em volta e se desfaz.
     C.visible=true;C.u.uRosto.value=1;C.u.uSobe.value=.7;rosto=mov.anima(1150,q=>{C.u.uForca.value=1.1*Math.sin(Math.min(1,q*1.15)*Math.PI);C.position.copy(p).add(V(.10+.12*q,.38+.45*q,-.1));C.quaternion.copy(olha);C.scale.set(.95+.35*q,1.1+.4*q,1)}).then(()=>C.visible=false);numero(mov,'Rerrole ao atacar',alto(eu,emPe()?.7:1.0).add(V(emPe()?.2:1.25,0,.5)),'#a9ffd8',.6)})
   })
   await rosto;corpo.encanto=.55;v?.some();for(const b of oz.bafos)b.visible=false;oz.clarao.visible=false;contra(corpo,cor,0);luz.apaga();vira(corpo,vira0,500);ergue(corpo,ergue0);aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);vitima.u.uDestaque.value=0;await Promise.all([fica(850),desfaz?.()]);return
  }
  const lugar=(arma||carta).pos.clone(),selo=amb.runas.pega(lugar.clone().setY(.05),3.6,cor,0),s=selo.material.uniforms,v=roda(lugar,1.55);corpo?.reage('conjura');toca('encanto-velas',{x:lugar.x});s.uAbre.value=0
  await mov.anima(2900,(_,q)=>{
   const t=q*2.9,k=liso(t,.6,1.7),fim=1-liso(t,2.3,2.9);v?.k(liso(t,.1,.7)*fim);s.uAbre.value=1.1*k;s.uForca.value=.9*k*fim;selo.rotation.z=t*.25;if(arma){arma.pos.y=lugar.y+.35*Math.sin(limita(t/2.9)*Math.PI);arma.auraAlvo=.9*k*fim;arma.uAura.uCorAura.value.setRGB(...cor)}
   A.visible=B.visible=true;for(const [b,z,w] of [[A,-.45,1.9],[B,.35,1.6]]){b.position.copy(lugar).add(V(0,.75,z));b.quaternion.copy(olha);b.scale.set(w,1.9,1);b.u.uForca.value=.8*k*fim}luz.poe(alto(lugar,.8),cor,4,.5*k*fim);if(Math.random()<.7)alma(alto(lugar,.3).add(V(sorteia(.5),0,sorteia(.7))),1)
   marca('risca',.55,t,()=>toca('encanto-risca',{x:lugar.x}))
   marca('desperta',1.6,t,()=>{toca('encanto-desperta',{x:lugar.x});clareia(.07,[.4,1,.75],420);choque(alto(lugar,.4),.045,800);mov.sacode(.3);amb.anel(mov,lugar,5.5,forte(cor,.9),900);estilhaco(alto(lugar,.3),cor,40,3,{g:-1,alto:1});C.visible=true;C.u.uRosto.value=1;mov.anima(1100,q=>{C.u.uForca.value=1.1*Math.sin(Math.min(1,q*1.15)*Math.PI);C.position.copy(lugar).add(V(0,1.05+.5*q,.1));C.quaternion.copy(olha);C.scale.set(1.5+.4*q,1.7+.5*q,1)}).then(()=>C.visible=false);numero(mov,'Rerrole ao atacar',alto(lugar,1.3).add(V(.9,0,.4)),'#a9ffd8',.8)})
  })
  if(arma){arma.pos.copy(lugar);arma.auraAlvo=0}selo.visible=false;selo.rotation.z=0;v?.some();for(const b of oz.bafos)b.visible=false;luz.apaga();aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);vitima.u.uDestaque.value=0;await desfaz?.()
 }
 // A rerrolagem: a mão de fumaça da arma recolhe os dados e os joga outra vez.
 fx.encantoDados=async(carta,{valores=[2,5,1],quais=[0,2],novos=[6,5],corpo=null}={})=>{
  const {rola,fila,escurece,acende,conta,recolhe,sucessos,total,relanca,foca}=fx.pecas,cor=FANTASMA,centro=V(-2.15,0,-.55),desfaz=await conjura(carta,cor,{alto:.7}),luz=amb.lampada(),[A,B,C]=oz.bafos,x=centro.x
  aparece(amb.penumbra,amb.penumbra.value,.66,800,curva.suave);const volta=foca(centro,recua([.35,2.9,5.1]),[.05,emPe()?.1:.8,-.2],{k:emPe()?.95:.72,ms:900});if(corpo?.encanto){const a=corpo.encanto;mov.anima(1800,k=>corpo.encanto=k<1?a+.8*Math.sin(k*Math.PI):a)}
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro,valores.length>5?.66:.76)}),vao=quais.map(i=>ds[i]).filter(Boolean)
  for(const d of ds)if(vao.includes(d))escurece(d,.55);else if(d.v>=fx.sucesso)acende(d,cor);else escurece(d)
  toca('encanto-desperta',{x});vao.forEach(d=>{aparece(d.u.uApaga,d.u.uApaga.value,0,300);d.u.uCor.value.setRGB(...cor);aparece(d.u.uBrilha,0,1.1,300)});const meio=()=>alto(centro,1.35)
  for(const b of oz.bafos){b.visible=true;b.u.uCor.value.setRGB(...cor);b.u.uForca.value=0;b.u.uSobe.value=1.4;b.u.uRosto.value=0}C.u.uRosto.value=1
  await relanca(vao,novos,{centro:meio,raio:.95,giro:1.6,cor,ms:1350,cada:k=>{const f=Math.sin(limita(k*1.05)*Math.PI)**.6;[[A,-.45,1.7],[B,.45,1.7],[C,0,1.9]].forEach(([b,dx,w])=>{b.position.copy(meio()).add(V(dx,-.05,b===C?.05:-.2).applyQuaternion(olha));b.quaternion.copy(olha);b.scale.set(w,2.3,1);b.u.uForca.value=(b===C?.8:.55)*f});luz.poe(meio(),cor,4.6,.5*f)}})
  for(const b of oz.bafos)b.visible=false;C.u.uRosto.value=0;luz.apaga();vao.forEach(d=>aparece(d.u.uBrilha,1.1,0,420));await conta(vao,cor);if(total(ds))numero(mov,sucessos(total(ds)),centro.clone().add(V(0,.95,.35)),'#a9ffd8',1.2)
  await mov.espera(700);volta(900);recolhe(ds);aparece(amb.penumbra,.66,0,900,curva.suave);await desfaz()
 }

 // ---------- Atender ao Chamado ----------
 // Derrotado o de elite, ela finca a faca no chão e se ajoelha. A luz de uma igreja que não está ali desce sobre ela e pinta o vitral de São Jorge.
 fx.chamado=async(vitima,corpo,{limpa=false}={})=>{
  const eu=vitima.pos.clone(),x=eu.x,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,vt=oz.vitral,vu=vt.u,fe=oz.feixe,fu=fe.u,luz=amb.lampada(),alta=amb.lampada()
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.9,1000,curva.suave);const fica=mapa.olhar(eu,[.15,3.7,4.7],[0,.85,.15],{ms:1100,fov:37});vira(corpo,.10,600);ergue(corpo,.10)
  corpo.reage('chamado',{mesmo:true,passa:.2});const agora=relogio(corpo,'chamado');let soa=null,chao=eu.clone()
  vu.uCor.value.setRGB(...SANTA);fu.uCor.value.setRGB(1.25,1.02,.66)
  await mov.anima(5100,()=>{
   const t=agora(),desce=liso(t,1.45,2.3),vai=1-liso(t,4.2,5.0),f=corpo.local(0,0,.2).setY(.04)
   if(t<1.25)chao.copy(corpo.lamina(1)).setY(.04)
   vt.visible=t>1.2;vt.position.copy(chao);vt.scale.set(5.4,5.4,1);vu.uAbre.value=curva.sai(trecho(t,1.25,2.6));vu.uGira.value=.10*Math.sin(t*.5);vu.uForca.value=liso(t,1.25,1.8)*vai*.72
   fe.visible=t>1.4;fe.position.copy(f).setY(0);fe.scale.set(1.55,7,1.55);fu.uDesce.value=desce;fu.uForca.value=.52*desce*vai*(.94+.06*Math.sin(t*3));luz.poe(alto(f,2.6),[1.3,1.08,.72],5,.30*desce*vai);alta.poe(corpo.cabeca().add(V(.1,.5,.7)),[1.25,.95,.55],3,.16*liso(t,2.3,3)*vai);contra(corpo,SANTA,.30*desce*vai)
   luzDaCruz(corpo.meioDaCruz(),mistura(1.1,2.2,liso(t,2.5,3)),.8,.5*liso(t,1.9,2.9)*vai)
   marca('finca',1.2,t,()=>{toca('faca-finca',{x});toca('sino',{x:0});mov.sacode(.45);mov.congela(70);choque(chao,.04,800);poeira(chao.clone().setY(0),.7,.7,18);estilhaco(alto(chao,.05),SANTA,30,2.8);amb.anel(mov,chao,6,forte(SANTA,.8),1000);const v=o.veia(chao,2.2,forte(SANTA,.8));mov.anima(500,k=>v.u.uRaio.value=.8*k,curva.sai).then(()=>mov.espera(1500)).then(()=>mov.anima(900,k=>v.u.uForca.value=1-k)).then(()=>v.visible=false)})
   marca('coro',1.45,t,()=>{soa=toca('coro',{x:0});toca('vitral',{x})})
   if(t>1.6&&t<4.4&&Math.random()<.85)part.emite(2,()=>{const a=sorteia(Math.PI),r=sorteia(.1,1.25);return {p:f.clone().add(V(Math.cos(a)*r,sorteia(1.6,3.6),Math.sin(a)*r)),v:V(sorteia(.08),sorteia(-.5,-.15),sorteia(.08)),vida:sorteia(1.4,2.6),tam:sorteia(.008,.03),cor:forte([1.4,1.1,.6],sorteia(.6,2)),tipo:BRILHO,turb:.16}})
   marca('bencao',2.8,t,()=>{toca('sino',{x:0,v:.6,vel:1.122});clareia(.12,[1,.92,.7],700);amb.anel(mov,eu,8,forte(SANTA,.9),1200);estilhaco(corpo.cabeca(),SANTA,36,2.4,{g:-.6,alto:1,vida:1.4});numero(mov,limpa?'Maldição desfeita':'Abençoado',alto(eu,emPe()?2.35:1.55).add(V(emPe()?0:1.7,0,.2)),'#ffe9b0',.95)})
  })
  vt.visible=fe.visible=oz.clarao.visible=false;luz.apaga();alta.apaga();contra(corpo,SANTA,0);soa?.para?.(900);aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);vira(corpo,vira0,600);ergue(corpo,ergue0);vitima.u.uDestaque.value=0;await fica(900)
 }

 // O aço continua aceso enquanto a arma estiver enfeitiçada.
 const zoey={encantaFaca(corpo,v){corpo.encanto=v?.55:0;corpo.encantada=v},passo(corpos){
  for(const c of corpos)if(c?.dados.arquivo==='zoey'&&(c.encanto||corpoLuz.has(c))){const e=oz.encanto(c);if(!e)continue;corpoLuz.add(c);const u=e.u;u.uForca.value+=((c.vivo?c.encanto:0)-u.uForca.value)*.12;e.forca(u.uForca.value*(1-c.u.uDissolve.value))}
 }},corpoLuz=new Set()
 return fx.zoey=zoey
}
