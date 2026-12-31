// Peter “Chaminé” e o Duque: o ataque em conjunto, o defender com o violão, a Pechincha, o Andarilho, os Sonhos Sombrios e o Violão do Peter.
// Nenhuma regra mora aqui. Quem chama diz os números e os lugares, e recebe avisos no instante em que a mesa deve mudar.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca,tocaPasso} from './som.js'

const VOLTA=Math.PI*2,OURO=[1.7,1.02,.36],SANGUE=[.62,.012,.016],BRASA=[2.4,.62,.10],PRATA=[1.3,1.35,1.5],SONHO=[.95,.16,.10]

export function criarPeter({fx,mov,part,amb,obj6,op,camera,lente,numero:escreve}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,impacto,olha,choque,fumo}=fx.pecas
 const mapa=fx.mapa,o=mapa.o,cine=fx.cine,{lua}=obj6
 const emPe=()=>camera.aspect<1,numero=(m,t,p,cor,tam=1)=>escreve(m,t,p,cor,emPe()?tam*.62:tam),recua=p=>emPe()?p.map((v,i)=>i?v*1.32:v):p
 const alto=(p,y)=>p.clone().setY(p.y+y),trecho=(t,a,b)=>limita((t-a)/(b-a)),liso=(t,a,b)=>curva.suave(trecho(t,a,b))
 const agenda=()=>{const f=new Set();return (n,quando,t,fn)=>{if(t>=quando&&!f.has(n)){f.add(n);fn()}}}
 const vira=(corpo,rumo,ms)=>{const a=corpo.vira,d=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));return mov.anima(ms,k=>corpo.vira=a+d*k,curva.suave)}
 const contra=(corpo,c,f=1)=>corpo?.u.uContra.value.setRGB(c[0]*f,c[1]*f,c[2]*f)
 const ergue=(corpo,ate,ms=700)=>{const a=corpo.ergue;return mov.anima(ms,k=>corpo.ergue=mistura(a,ate,k),curva.suave)}
 const relogio=(corpo,clipe)=>{const T0=mov.tempo;return ()=>corpo.clipe===clipe?corpo.tempo:mov.tempo-T0+.001}
 const deita=(m,p,tam)=>{m.rotation.set(-Math.PI/2,0,0);m.scale.set(tam,tam,1);m.position.copy(p).setY(.04)}
 const escurece=(v,ms=800)=>aparece(amb.penumbra,amb.penumbra.value,v,ms,curva.suave)
 // Pontos do violão e do Duque.
 const boca=c=>{const b=c.osso('arma');return b?b.localToWorld(V(0,-.415,0)):c.maoD()},ponto=(c,n,v=V())=>{const b=c.osso(n);return b?b.localToWorld(v):c.local(.55,.4,.1)}
 const focinho=c=>ponto(c,'dq_mand',V(0,.10,.0)),temDuque=c=>c.duque!==false
 const gotas=(p,rumo,n,vel=2.6)=>part.emite(n,()=>({p:p.clone().add(naBola(.05)),v:rumo.clone().multiplyScalar(sorteia(.3,1)*vel).add(naBola(vel*.42)).add(V(0,sorteia(.2,1.3),0)),vida:sorteia(.35,.85),tam:sorteia(.014,.045),cor:forte(SANGUE,sorteia(.7,1.7)),tipo:FAISCA,g:-7.5,ar:.6}))
 function levanta(alvo){
  if(alvo.corpo3d?.vivo)return ()=>Promise.resolve()
  const c0=alvo.casa?.clone(),p0=alvo.pos.clone(),q0=alvo.quat.clone(),p1=p0.clone().add(V(0,.95,0)),q1=new T.Quaternion(),k={v:0};let vivo=true
  const vai=(a,b,ms)=>mov.anima(ms,x=>{if(!vivo)return;k.v=mistura(a,b,x);q1.copy(olha);alvo.pos.lerpVectors(p0,p1,k.v);alvo.quat.slerpQuaternions(q0,q1,k.v*.86)},curva.suave)
  alvo.casa=p1.clone();vai(0,1,520);const devolve=()=>{alvo.casa=c0||p0.clone()}
  return (fica=false)=>{if(fica){vivo=false;return Promise.resolve()}devolve();return vai(k.v,0,420)}
 }

 // ---------- notas e ondas ----------
 let vez=0,vezO=0
 const uma=()=>op.notas[vez++%op.notas.length]
 // Uma nota sai de a, sobe rodando e some; com destino, voa até ele.
 function nota(a,{ate,ms=1300,cor=OURO,tam=.24,sobe=1.1,espalha=.5,chega}={}){
  const m=uma(),p0=a.clone(),rx=(Math.random()<.5?-1:1)*sorteia(.42,1)*espalha,rz=sorteia(-.1,espalha),g=sorteia(-2.2,2.2),fase=sorteia(VOLTA),fim=V();const vez_=m.vez=(m.vez||0)+1
  m.visible=true;m.u.uCor.value.setRGB(...cor)
  return mov.anima(ms,(_,k)=>{if(m.vez!==vez_)return;const s=curva.suave(Math.min(1,k*4))*(1-curva.entra(trecho(k,ate?.86:.62,1)))
   if(ate){const b=typeof ate==='function'?ate():ate,q=curva.entraSai(k);fim.copy(b);m.position.lerpVectors(p0,fim,q).add(V(rx*Math.sin(q*Math.PI)*1.6,(sobe+.3)*Math.sin(q*Math.PI),rz*Math.sin(q*Math.PI)))}
   else m.position.copy(p0).add(V(rx*curva.sai(k)*1.5+.08*Math.sin(k*9+fase),sobe*curva.sai(k),rz*curva.sai(k)*1.4))
   m.quaternion.copy(olha).multiply(gira(0,fx.calmo?.3:g*(1-k)*1.4,.22*Math.sin(k*7+fase)));m.scale.setScalar(tam*Math.max(s,.001));m.u.uForca.value=s*1.05
   if(ate&&Math.random()<.35)part.emite(1,()=>({p:m.position.clone().add(naBola(.05)),v:naBola(.15),vida:sorteia(.3,.7),tam:sorteia(.01,.03),cor:forte(cor,sorteia(.6,1.5)),tipo:BRILHO}))
  }).then(()=>{if(m.vez===vez_){m.visible=false;chega?.()}})
 }
 function onda(p,tam,{cor=OURO,ms=900,forca=1,vib=1}={}){const m=op.ondas[vezO++%op.ondas.length];deita(m,p,tam);m.visible=true;m.u.uCor.value.setRGB(...cor);m.u.uVib.value=fx.calmo?.2:vib;mov.anima(ms,(_,k)=>{m.u.uK.value=curva.sai(k);m.u.uForca.value=forca*(1-k)**1.3}).then(()=>m.visible=false)}
 const uivo=c=>{const a=focinho(c);if(Math.random()<.5)part.emite(1,()=>({p:a.clone().add(naBola(.04)),v:V(sorteia(.2),sorteia(.8,1.5),sorteia(.2)),vida:sorteia(.5,1),tam:sorteia(.05,.12),cor:[.10,.09,.075],tipo:FUMACA,ar:1.3}))}

 // ---------- o ataque em conjunto ----------
 // O dedo aponta, o Duque dispara, morde e sacode o monstro. Peter chega atrás e desce o violão.
 fx.duplaAtaca=async(alvo,vitima,corpo,{dano=1,desgaste,mata=false,aoAcertar}={})=>{
  const eu=vitima.pos.clone(),casa=(alvo.casa||alvo.pos).clone(),x=casa.x,ela=!!alvo.corpo3d?.vivo,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,S=corpo.dados.escala,cor=[1.35,.78,.42],desce=levanta(alvo),dq=temDuque(corpo)
  const dir=casa.clone().sub(eu).setY(0),longe=dir.length();dir.normalize();const passo=Math.max(0,longe-(ela?1.42:1.62)*S),perto=eu.clone().addScaledVector(dir,passo),rumo=Math.atan2(dir.x,dir.z)
  const peito=()=>ela?mirar(alvo):alvo.pos.clone(),frente=(p,d=.3)=>p.clone().add(V(0,0,d).applyQuaternion(olha)),B=op.mordida,bu=B.u,luz=amb.lampada()
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=1;escurece(.76,600);const meio=(emPe()?eu:perto).clone().lerp(casa,emPe()?.48:.46)
  const fica=mapa.olhar(meio,recua([1.15*Math.sign(dir.x||1),2.35,5.1]),[.05,.92,0],{ms:720,fov:37});vira(corpo,rumo*.92,420);ergue(corpo,.12);contra(corpo,cor,.12);await mov.espera(320)
  corpo.reage('ataca',{mesmo:true,passa:.12});const agora=relogio(corpo,'ataca'),q0=vitima.pos.clone();toca('assobio',{x:eu.x})
  if(dq)numero(mov,'+1 de Força · Duque',alto(eu,emPe()?1.95:2.55).add(V(0,0,.3)),'#ffd2a8',.74)
  await mov.anima(3850,()=>{
   const t=agora(),vai=curva.entraSai(trecho(t,dq?.38:.9,dq?1.0:1.5)),vem=curva.suave(trecho(t,2.35,3.0));vitima.pos.lerpVectors(q0,perto,vai*(1-vem))
   luz.poe(peito().add(V(0,.3,.8)),cor,3,.26*trecho(t,.4,1)*(1-trecho(t,2.2,2.8)))
   if(dq){
    marca('rosna',.18,t,()=>toca('duque-rosna',{x:eu.x}));marca('corre',.42,t,()=>{toca('duque-corre',{x:eu.x});poeira(corpo.local(.5,0,.1).setY(0),.7,.8,12)});marca('salta',.76,t,()=>{toca('esquiva',{x,v:.6});poeira(corpo.local(.25,0,.4).setY(0),.6,.6,8)})
    if(t>.80&&t<1.75){if(!B.visible){B.visible=true;bu.uFecha.value=bu.uAberta.value=0;bu.uCor.value.setRGB(1.6,.10,.04)}B.position.copy(frente(peito(),ela?.62:.08)).add(V(ela?-.12:-.30,-.02,0));B.quaternion.copy(olha).multiply(gira(0,0,-.32));const e=(ela?1.15:.85)*(1+.25*(1-trecho(t,.8,1)));B.scale.set(e,e,1);bu.uFecha.value=curva.entra(trecho(t,.84,1.0));bu.uAberta.value=trecho(t,1.0,1.12);bu.uForca.value=trecho(t,.80,.9)*(1-trecho(t,1.5,1.74))}else B.visible=false
    marca('morde',1.0,t,()=>{toca('duque-morde',{x});const p=peito();impacto(alvo,p,[1.7,.3,.1],{forca:.45,n:26,som:.45});if(ela)alvo.corpo3d.sofre(.6);gotas(p,dir.clone().negate(),36);amb.clarao(mov,p,cor,2.6,320,.5);mov.congela(60);mov.sacode(.26)})
    for(const [i,q] of [1.12,1.22,1.32,1.40].entries())marca('sac'+i,q,t,()=>{gotas(peito(),V(i%2?1:-1,.3,.3),9,2);if(!ela)alvo.inclina.y=(i%2?1:-1)*.12;if(i===1)toca('duque-rosna',{x,v:.9,vel:1.15})})
    marca('solta',1.46,t,()=>{if(!ela)alvo.inclina.y=0});marca('late',2.22,t,()=>toca('duque-late',{x:eu.x}));marca('late2',2.88,t,()=>toca('duque-late',{x:eu.x,v:.8}))
   }
   marca('gira',1.30,t,()=>toca('golpe-vento',{x:perto.x,v:.7,vel:.85}))
   marca('klang',1.72,t,()=>{toca('violao-bate',{x});const p=peito(),v=frente(p,.6);lua.visible=true;lua.position.copy(v);lua.scale.set(1.5,2.4,1);lua.quaternion.copy(olha).multiply(gira(0,0,1.35));lua.u.uCor.value.setRGB(...cor);mov.anima(360,k=>{lua.u.uForca.value=1.3*(1-k)**1.4;lua.scale.set(1.5+.8*k,2.4+.8*k,1)}).then(()=>lua.visible=false)
    impacto(alvo,p,forte(OURO,.7),{forca:.95,n:80,som:.8});if(ela)alvo.corpo3d.sofre(1);gotas(p,dir.clone().negate().add(V(.2,.4,.2)),50,3.6);estilhaco(p,[1.1,.62,.26],34,3.6,{g:-6,tam:.03});choque(p,.06,760);clareia(.06,[1,.7,.35],260);mov.congela(120);mov.sacode(.85);amb.anel(mov,casa,5,forte(OURO,.6),760);onda(casa,6.4,{ms:1100,forca:1.1,vib:2});for(let i=0;i<7;i++)nota(p.clone().add(naBola(.15)),{cor:[1.6,.55,.18],tam:.22,espalha:1.1,sobe:1.3,ms:1100+i*70})
    if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,260,curva.sai);numero(mov,'−'+dano,frente(p,.8).add(V(emPe()?.1:ela?.5:.85,ela?-.45:.1,0)),'#ff5236',1.3);aoAcertar?.()})
   marca('acorde',3.46,t,()=>{toca('violao-torto',{x:vitima.pos.x});for(let i=0;i<3;i++)nota(boca(corpo),{tam:.17,ms:900+i*160})})
  })
  B.visible=false;vitima.pos.copy(q0);luz.apaga();contra(corpo,cor,0);escurece(0,900)
  if(mata){if(!ela)desce(true);await fx.derrotar(alvo,{cor:[1,.5,.14],ms:1300})}else{await desce();await mov.espera(160)}
  vira(corpo,vira0,650);ergue(corpo,ergue0);alvo.u.uDestaque.value=vitima.u.uDestaque.value=0;await fica(850)
 }

 // ---------- defender com o violão ----------
 // O Duque uiva, e cada batida arranca as perdições um pouco mais do chão. No acorde grande elas se desmancham em notas.
 fx.violaoDefende=async(vitima,corpo,{p=vitima.pos.clone(),fichas,espolio=fichas.length>1,texto=true}={})=>{
  const mal=[2.1,.2,.07],BATE=[1.05,1.50,1.95,2.70],marca=agenda(),x=p.x,n=fichas.length,ergue0=corpo.ergue,vira0=corpo.vira,meio=fichas.reduce((s,q)=>s.add(q),V()).divideScalar(n),dq=temDuque(corpo)
  const fica=mapa.olhar(p.clone().lerp(meio,.38),recua([.5,2.45,5.2]),[.05,.95,0],{ms:900,fov:37}),luz=amb.lampada();vitima.u.uDestaque.value=1;escurece(.8,900);ergue(corpo,.16);vira(corpo,limita(Math.atan2(meio.x-p.x,Math.max(.4,meio.z-p.z+1.2)),-.7,.7),600)
  const lista=fichas.map((q,i)=>{const g=o.ficha('Perdição',alto(q,.05),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...mal);g.u.uAcende.value=.2;const v=o.veia(q,2.4,mal);return {g,v,q:q.clone(),i,h:0}})
  mov.anima(800,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai)
  corpo.reage('defende',{mesmo:true,passa:.2});const agora=relogio(corpo,'defende'),fr=V();let fim=null,bat=0
  await mov.anima(3950,()=>{
   const t=agora(),ac=liso(t,.8,1.1)*(1-liso(t,3.1,3.7));luz.poe(boca(corpo).add(V(0,.1,.5)),OURO,3.8,.30*ac);contra(corpo,OURO,.55*ac)
   if(dq){marca('uiva',.82,t,()=>toca('duque-uiva',{x}));if(t>.95&&t<2.95)uivo(corpo)}
   BATE.forEach((h,i)=>marca('b'+i,h,t,()=>{bat=i+1;const g=i===3,b=boca(corpo);toca(g?'violao-grande':'violao-bate-corda',{x,vel:[1,1.122,1.26,1][i]});onda(p,g?11:6.2+i*.8,{ms:g?1400:900,forca:g?1.5:.95,vib:g?1.6:1});mov.sacode(g?.5:.14);amb.clarao(mov,b,OURO,g?5:2.4,g?640:300,g?.8:.4);for(let j=0;j<(g?12:4);j++)nota(b.clone().add(naBola(.08)),{tam:sorteia(.17,.27),espalha:g?1.6:.8,sobe:g?1.7:1.1,ms:sorteia(900,1500)})
    for(const d of lista){const a=d.h,z=[.22,.48,.80,1.15][i];mov.anima(320,k=>d.h=mistura(a,z,curva.passa(k)))}
    if(g){choque(b,.055,820);clareia(.08,[1,.82,.45],380);amb.anel(mov,p,8,forte(OURO,.9),900);toca('defende-luz',{x,v:.8})
     for(const d of lista)mov.anima(520+d.i*60,(_,k)=>{d.g.u.uAcende.value=1.2+2*k;d.g.scale.setScalar(.46*(1+.35*Math.sin(k*Math.PI))*(1-curva.entra(k)));d.v.u.uForca.value=1-k}).then(()=>{const a=d.g.position.clone();d.g.visible=false;d.v.visible=false;estilhaco(a,mal,22,3,{g:-2});part.emite(18,()=>({p:a.clone().add(naBola(.12)),v:naBola(1.1).add(V(0,.8,0)),vida:sorteia(.5,1.2),tam:sorteia(.02,.06),cor:[.05,.02,.02],tipo:CINZA,turb:.8}));for(let j=0;j<4;j++)nota(a.clone(),{tam:.2,espalha:.7,sobe:1.4,ms:1100+j*90});toca('perdicao-voa',{x:a.x,v:.7})})
     fim=mov.espera(1150).then(()=>{if(texto)numero(mov,`−${n} ${n>1?'perdições':'perdição'}`,alto(p,emPe()?1.75:1.25).add(V(emPe()?.1:1.15,0,.3)),'#ffe3a8',.8)})}}))
   // As fichas tremem e sobem com cada batida.
   for(const d of lista){if(!d.g.visible)continue;const tr=(.012+.02*bat)*(fx.calmo?.2:1);fr.set(Math.sin(t*61+d.i),Math.cos(t*53+d.i*2),Math.sin(t*47)).multiplyScalar(tr);d.g.position.set(d.q.x,.05+d.h,d.q.z).add(fr);d.g.rotation.set(.5*d.h*Math.sin(t*5+d.i),t*1.2*d.h+d.i,.4*d.h*Math.cos(t*4));if(bat<4)d.g.u.uAcende.value=.2+.28*bat;d.v.u.uRaio.value=.8*(1-.55*Math.min(1,d.h))}
  })
  await fim;for(const d of lista){d.g.visible=d.v.visible=false;mapa.maos.delete(d.g)}luz.apaga();contra(corpo,OURO,0)
  if(espolio){const a=alto(p,.3).add(V(.5,0,.8));toca('moeda',{x});part.emite(14,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:[3.2,2,.7],tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.1,0,.5)),'#ffd98a',.85);await mov.espera(520)}
  escurece(0,900);ergue(corpo,ergue0,800);vira(corpo,vira0,500);vitima.u.uDestaque.value=0;await fica(900)
 }

 // ---------- Pechincha ----------
 // A mercadoria aparece com o preço pendurado. Dedo que não, meia-volta, cara de pidão, aperto de mão, e o preço vai a zero.
 // Os tempos são os do clipe: oferta .75, não 1.5, vai embora 2.2, pidão 2.4 a 3.4, aperto 3.55, moeda 4.15 a 4.78.
 const maoDele=obj6.maos?.[0],mB=new T.Matrix4()
 fx.pechincha=async(item,vitima,corpo,{preco=2,aoLevar}={})=>{
  const p=vitima.pos.clone(),x=p.x,marca=agenda(),S=corpo.dados.escala,vira0=corpo.vira,ergue0=corpo.ergue,E=op.etiquetas[0],M=op.moeda,luz=amb.lampada(),dq=temDuque(corpo),lado=emPe()?.0:1
  vitima.u.uDestaque.value=1;escurece(.8,700);const fica=mapa.olhar(p.clone().add(V(emPe()?.15:.55,0,0)),recua([.15,2.0,5.5]),[0,1.02,0],{ms:800,fov:37});vira(corpo,emPe()?.1:.30,500);ergue(corpo,.10)
  // A carta sobe do estoque e fica de pé, à frente e à esquerda dele, na altura do olhar.
  const casa=corpo.local(emPe()?.55:1.42,emPe()?2.05:1.42,emPe()?.35:.30),fora=casa.clone().add(V(2.4,1.2,-1.6)),q=new T.Quaternion(),e=emPe()?.62:.86;let bal=0;if(item){item.poe({pos:fora,quat:olha,escala:.05});item.casa=null}
  E.g.visible=true;E.escreve(['$'+preco]);corpo.reage('pechincha',{mesmo:true,passa:.18});const agora=relogio(corpo,'pechincha'),mx=corpo.dados.escala*.034,de=V(),gM=new T.Quaternion();toca('pechincha-chega',{x})
  const lista=[preco>1?'$'+preco:'$1'],topo=V();let riscoEm=-9,seloEm=-9
  await mov.anima(5350,()=>{
   const t=agora(),vem=curva.sai(trecho(t,.05,.62)),sai=curva.entra(trecho(t,4.86,5.3)),foge=liso(t,2.25,2.6)*(1-liso(t,3.1,3.45)),pega=corpo.pingente()
   de.lerpVectors(fora,casa,vem).add(V(.30*foge,.05*Math.sin(t*1.8),-.25*foge));if(sai>0)de.lerp(pega,sai);const bate=Math.max(0,1-Math.abs(t-4.86+.0)*9)
   bal+=((Math.sin(t*2.1)*.05+(t-riscoEm<.5?.16*Math.sin((t-riscoEm)*26)*(1-(t-riscoEm)*2):0))-bal)*.4;q.copy(olha).multiply(gira(0,(emPe()?0:-.22)+(1-vem)*4*(fx.calmo?0:1)+.05*Math.sin(t*1.3)+foge*.3,bal*.3))
   const es=e*mistura(.05,1,vem)*(1-.92*sai);if(item){item.pos.copy(de);item.quat.copy(q);item.escala=es}
   topo.set(.52,.62,.05).multiplyScalar(es).applyQuaternion(q).add(de);E.g.position.copy(topo);E.g.quaternion.copy(q).multiply(gira(.05*Math.sin(t*3),0,bal*2.4-.10));E.g.scale.setScalar((emPe()?.60:.74)*es/e*(1+.12*bate));E.luz(1)
   luz.poe(casa.clone().add(V(-.3,.5,.9)),[1,.72,.4],3.4,.30*vem*(1-sai));contra(corpo,OURO,.18)
   marca('fala',.78,t,()=>toca('resmunga',{x}))
   // Primeiro desconto: o dedo que não.
   marca('nao',1.56,t,()=>{toca('risca',{x:casa.x});riscoEm=t;lista.push(preco>1?'$1':'50¢')});marca('vai',2.28,t,()=>{toca('violao-toc',{x,v:.7});if(dq)toca('duque-gane',{x})})
   if(dq&&t>2.45&&t<3.35&&Math.random()<.10){const a=ponto(corpo,'dq_cabeca',V(sorteia(-.1,.1),.10,.12));part.emite(2,()=>({p:a.clone(),v:V(sorteia(-.15,.15),sorteia(.2,.5),.1),vida:sorteia(.5,1),tam:sorteia(.014,.034),cor:forte([1.9,1.3,.8],sorteia(.6,1.4)),tipo:BRILHO}))}
   marca('pidao',3.05,t,()=>{toca('risca',{x:casa.x,vel:1.08});riscoEm=t;lista.push('')})
   const kr=limita((t-riscoEm)/.42);if(riscoEm>0)E.escreve(lista,seloEm>0?1:kr,seloEm>0?limita((t-seloEm)/.13):0)
   // O vendedor aceita: uma mão de luz vem da mercadoria apertar a dele.
   if(maoDele){const m=trecho(t,3.22,3.52),v=trecho(t,3.92,4.12),f=m*(1-v),h=corpo.maoD();if(f>.01){maoDele.visible=true;const W=ponto(corpo,'wrist.R'),f1=ponto(corpo,'finger3-1.R').sub(W).normalize(),u1=ponto(corpo,'finger1-1.R').sub(W);u1.addScaledVector(f1,-u1.dot(f1)).normalize();const n1=u1.clone().cross(f1)
    // Mão direita, espelhada da que existe: dedos contra os dele, polegar para cima, palma com palma.
    mB.makeBasis(f1.clone().negate().cross(n1.clone().negate()),f1.clone().negate(),n1.clone().negate());maoDele.quaternion.setFromRotationMatrix(mB);maoDele.position.copy(W).addScaledVector(f1,(.175+.45*(1-m)+.3*v)*S).addScaledVector(n1,.016*S);maoDele.scale.set(-S,S,S);maoDele.u.uForca.value=.95*f;maoDele.u.uAgarra.value=.55*trecho(t,3.45,3.6)*(1-v);maoDele.u.uLongo.value=1.5;maoDele.u.uCor.value.setRGB(1.5,1.0,.45)}else maoDele.visible=false}
   marca('aperta',3.56,t,()=>{toca('aperto-mao',{x});const h=corpo.maoD();amb.clarao(mov,h,OURO,2.2,360,.5);part.emite(16,()=>({p:h.clone().add(naBola(.06)),v:naBola(.8).add(V(0,.5,0)),vida:sorteia(.3,.8),tam:sorteia(.012,.035),cor:forte(OURO,sorteia(.8,2)),tipo:BRILHO}));if(dq)toca('duque-late',{x,v:.7,vel:1.1})})
   // A moeda que ele não precisou gastar.
   const h=corpo.maoD(),ar=(t-4.17)/.60;if(t>4.0&&t<4.98){M.visible=true;const k=limita(ar);M.position.copy(h).add(V(0,.03+(ar>0&&ar<1?1.05*4*k*(1-k)*.62:0),.02));gM.setFromAxisAngle(V(1,.15,0).normalize(),ar>0&&ar<1?(fx.calmo?0:k*VOLTA*5):0);M.quaternion.copy(corpo.pose.quaternion).multiply(gira(.5,0,0)).multiply(gM);M.scale.setScalar(mx*1.35);M.u.uForca.value=1;if(ar>0&&ar<1&&Math.random()<.5)part.emite(1,()=>({p:M.position.clone(),v:naBola(.2),vida:.35,tam:sorteia(.01,.03),cor:forte(PRATA,1.6),tipo:BRILHO}))}else M.visible=false
   marca('joga',4.17,t,()=>toca('moeda-gira',{x}));marca('cai',4.77,t,()=>toca('moeda-palma',{x}))
   marca('selo',4.30,t,()=>{seloEm=t;toca('preco',{x:casa.x});mov.sacode(.28);amb.clarao(mov,topo.clone().add(V(0,0,.3)),OURO,3,420,.6);estilhaco(topo.clone(),OURO,20,2.4,{g:-3})})
   marca('leva',4.9,t,()=>{toca('pega',{x})})
  })
  E.g.visible=M.visible=false;if(maoDele)maoDele.visible=false;luz.apaga();contra(corpo,OURO,0);const a=corpo.pingente();toca('brilho',{x});estilhaco(a,OURO,24,2.6,{g:-2});aoLevar?.()
  numero(mov,'De graça!',alto(p,emPe()?2.1:2.45).add(V(0,0,.3)),'#ffe3a0',.95);await mov.espera(560);escurece(0,800);vira(corpo,vira0,600);ergue(corpo,ergue0);vitima.u.uDestaque.value=0;await fica(800)
 }

 // ---------- Violão do Peter ----------
 // As notas viajam até quem ele escolheu e entram no peito de cada um.
 fx.violaoDoPeter=async(vitima,corpo,{alvos=[]}={})=>{
  const p=vitima.pos.clone(),x=p.x,marca=agenda(),ergue0=corpo.ergue,luz=amb.lampada(),B=.46;vitima.u.uDestaque.value=1;for(const a of alvos)if(a.carta)a.carta.u.uDestaque.value=1;escurece(.68,800)
  const longe=alvos.reduce((m,a)=>Math.max(m,a.pos.distanceTo(p)),0),meio=alvos.reduce((s,a)=>s.add(a.pos),p.clone()).divideScalar(alvos.length+1),fica=mapa.olhar(p.clone().lerp(meio,longe>1.5?.8:.2),recua([.35,2.5+longe*.38,5.3+longe*.62]),[0,.95,0],{ms:850,fov:38});ergue(corpo,.18);corpo.reage('toca',{mesmo:true,passa:.2});const agora=relogio(corpo,'toca');toca('violao-toca',{x})
  await mov.anima(3500,()=>{const t=agora(),k=liso(t,.2,.6)*(1-liso(t,3,3.5));luz.poe(boca(corpo).add(V(0,.1,.5)),OURO,4,.30*k);contra(corpo,OURO,.5*k);if(t>1.85&&t<2.9&&temDuque(corpo))uivo(corpo);marca('uiva',1.85,t,()=>temDuque(corpo)&&toca('duque-uiva',{x,v:.55,vel:1.12}))
   for(let i=0;i<7;i++)marca('b'+i,.25+B*i,t,()=>{const b=boca(corpo);onda(p,5.4,{ms:900,forca:.6});for(let j=0;j<2;j++)nota(b.clone(),{tam:.2,ms:1300});const a=alvos[i%Math.max(1,alvos.length)];if(a&&i<6)nota(b.clone(),{ate:()=>a.peito?.()||alto(a.pos,.8),ms:1150,tam:.26,cor:a.cor||OURO,chega(){const q=a.peito?.()||alto(a.pos,.8);part.emite(12,()=>({p:q.clone().add(naBola(.12)),v:naBola(.5).add(V(0,.4,0)),vida:sorteia(.4,1),tam:sorteia(.012,.04),cor:forte(a.cor||OURO,sorteia(.7,1.8)),tipo:BRILHO}));if(!a.feito){a.feito=true;toca('alivio',{x:q.x,v:.7});amb.anel(mov,a.pos,2.6,forte(a.cor||OURO,.7),700);a.corpo?.reage?.('alivio');if(a.texto)numero(mov,a.texto,q.clone().add(V(0,emPe()?.9:1.05,.2)),'#ffe6b0',.72)}}})})})
  await mov.espera(420);luz.apaga();contra(corpo,OURO,0);escurece(0,800);ergue(corpo,ergue0);vitima.u.uDestaque.value=0;for(const a of alvos)a.carta&&(a.carta.u.uDestaque.value=0);await fica(850)
 }

 // ---------- Andarilho ----------
 // Violão no ombro e a estrada inteira pela frente. Na volta, as pegadas dos dois acendem até o espaço vizinho.
 const TOMADAS=[ // até, câmera de, até, alvo de, até, campo, inclinação. Em metros do modelo; a estrada segue em +z.
  [1.75,[.95,.62,2.35],[.62,.80,2.75],[.20,.92,0],[.14,1.05,0],36,.0],
  [4.15,[-.75,1.55,-3.1],[-.35,1.95,-4.3],[.10,1.15,2],[.10,1.05,5],42,0],
  [5.65,[2.6,.42,1.7],[2.1,.50,3.3],[.15,.78,.35],[.05,.88,.6],38,-.02],
  [9,[.35,1.35,-3.0],[.15,3.3,-7.4],[.1,1.2,5],[.05,1.3,16],42,0]]
 fx.andarilho=async(vitima,corpo,{nome='',caminho=[],cheia=true,aoChegar}={})=>{
  vitima.u.uDestaque.value=1;if(cheia&&corpo?.vivo&&!fx.calmo)await naEstrada(vitima,corpo,nome);else await saida_(vitima,corpo)
  await pegadas(vitima,corpo,caminho,nome,aoChegar);vitima.u.uDestaque.value=0
 }
 async function saida_(vitima,corpo){const p=vitima.pos,fica=mapa.olhar(p.clone(),recua([.3,2.2,5]),[.2,1.05,0],{ms:700,fov:38});escurece(.5);toca('assobio-canta',{x:p.x});corpo.reage('andarilho',{mesmo:true,passa:.2});await mov.espera(2500);await fica(500)}
 async function naEstrada(vitima,corpo,nome){
  const S=corpo.dados.escala,R=op.estrada,U=R.uE,O=()=>corpo.raiz.position,vira0=corpo.vira,ergue0=corpo.ergue,marca=agenda(),A=V(),B=V(),pt=V(),ol=V(),co=corpo.u.uContra.value,cd=corpo.u.uContraDir.value,lamp=amb.lampada(),luz2=amb.lampada(),base=corpo.dados.escala*0,som=[]
  const pto=(p,s)=>s.set(p[0]*S,p[1]*S,p[2]*S).add(O());toca('assobio-canta',{x:0});await mov.anima(420,k=>lente.uClarao.value.set(1,.72,.42,k*1.3),curva.suave)
  R.nome(nome||'ESTRADA');cine.ativo=true;fx.esconde(true);amb.penumbra.value=1;corpo.vira=corpo.ergue=0;corpo.passo(0);R.poe(O(),S);R.visible=true;U.uAnda.value=0;som.push(toca('estrada-tarde',{x:0}))
  corpo.reage('andarilho',{mesmo:true,passa:0,vel:1.5});let and=0,T1=mov.tempo,solta=false;const dura=7.3,VEL=1.03,CHEGA=VEL*(4.55-1.75)+1.5
  let ultimoPe=-1
  await mov.anima(dura*1000,(_,k)=>{
   const t=k*dura,dt=mov.tempo-T1;T1=mov.tempo;if(t>1.70&&!solta){solta=true;corpo.reage('anda',{mesmo:true,passa:.25,vel:1.08})}if(t>1.72)and+=dt*VEL*1.08*limita((t-1.72)/.3);U.uAnda.value=and
   const n=Math.max(0,TOMADAS.findIndex(c=>t<c[0])),c=TOMADAS[n],t0=n?TOMADAS[n-1][0]:0,kc=curva.suave(trecho(t,t0-.05,Math.min(c[0],dura)+.15));pt.copy(pto(c[1],A)).lerp(pto(c[2],B),kc);ol.copy(pto(c[3],A)).lerp(pto(c[4],B),kc);if(emPe())pt.sub(ol).multiplyScalar(1.35).add(ol);cine.pos.copy(pt);cine.alvo.copy(ol);cine.fov=c[5]*(emPe()?1.12:1);cine.rola=c[6];cine.k=1;fx.enquadra()
   // A placa vem ao encontro deles e fica para trás.
   R.placa.position.set(1.75,.10,CHEGA+4.2-and);R.placa.rotation.y=.18
   lente.uClarao.value.set(1,.72,.42,Math.max(1.3*(1-trecho(t,0,.55)),1.6*curva.entra(trecho(t,dura-.62,dura))));const tras=n===1||n===3
   co.setRGB(...(tras?[1.75,.92,.36]:[.50,.30,.22]));cd.set(-.2,.35,1).normalize();corpo.destaque=tras?.34:.62;lamp.poe(O().clone().add(V(-.6,2.2,2.6).multiplyScalar(S)),[1.2,.66,.26],5.2,.42);luz2.poe(O().clone().add(V(.8,1.6,-2.0).multiplyScalar(S)),[.55,.50,.75],4.2,tras?.30:.12)
   if(t<1.7&&corpo.duque)marca('late',.5,t,()=>toca('duque-late',{x:0,v:.6}))
   const pe=corpo.peNoChao
   if(solta&&pe>=0&&pe!==ultimoPe&&t<dura-.15){ultimoPe=pe;tocaPasso(corpo,0,.86)}
   marca('melodia',2.0,t,()=>som.push(toca('violao-estrada',{x:0})))
   if(Math.random()<.5)part.emite(1,()=>({p:O().clone().add(V(sorteia(-2.6,2.6),sorteia(.1,1.7),sorteia(-1.6,4)).multiplyScalar(S)),v:V(sorteia(-.1,.1),sorteia(-.02,.14),t>1.8?-.55:-.05),vida:sorteia(1.2,2.6),tam:sorteia(.008,.022),cor:[1.5,1.0,.36],tipo:BRILHO,turb:.3}))
   if(t>1.8&&Math.random()<.28)part.emite(1,()=>({p:O().clone().add(V(sorteia(-.2,.7),.05,sorteia(-.3,.1)).multiplyScalar(S)),v:V(sorteia(-.1,.1),sorteia(.05,.2),-.7),vida:sorteia(.6,1.2),tam:sorteia(.08,.2),cor:[.20,.13,.09],tipo:FUMACA,ar:1.4}))
  })
  R.visible=false;cine.k=0;cine.ativo=false;fx.velocidade?.();fx.esconde(false);amb.penumbra.value=.5;corpo.vira=vira0;corpo.ergue=ergue0;corpo.destaque=null;co.setRGB(0,0,0);cd.set(0,.4,-1).normalize();lamp.apaga();luz2.apaga();for(const s of som)s.para(1100);corpo.reage('gesto',{mesmo:true,passa:0})
  fx.enquadra();mov.anima(760,k=>lente.uClarao.value.set(1,.72,.42,1.6*(1-k)),curva.suave).then(()=>lente.uClarao.value.set(1,1,1,0))
 }
 async function pegadas(vitima,corpo,caminho,nome,aoChegar){
  const p=vitima.pos.clone(),pts=[p.clone().add(V(0,0,corpo.recuo*.5)),...caminho],P=op.pegadas,pu=P.u;if(pts.length<2){aoChegar?.();escurece(0,700);return}
  const fim=pts.at(-1),longe=p.distanceTo(fim),fica=mapa.olhar(p.clone().lerp(fim,.55),recua([.2,4.2+longe*.42,5.4+longe*.42]),[0,.3,0],{ms:900,fov:39}),luz=amb.lampada();escurece(.72,600);P.traca(pts);P.visible=true;pu.uCor.value.setRGB(...OURO);pu.uForca.value=1;pu.uK.value=pu.uSome.value=0;pu.uTam.value=1.15;const marca=agenda(),via=new T.CatmullRomCurve3(pts),q=V();toca('pegadas',{x:p.x})
  await mov.anima(1000+longe*170,k=>{pu.uK.value=k;via.getPoint(k,q);luz.poe(alto(q,.5),OURO,2.4,.34)},curva.entraSai)
  toca('rota-fim',{x:fim.x,v:.8});amb.anel(mov,fim,4,forte(OURO,1),800);amb.clarao(mov,alto(fim,.5),OURO,3.4,600,.7);onda(fim,4.4,{ms:1000,forca:.7});for(let i=0;i<5;i++)nota(alto(fim,.3),{tam:.2,espalha:.8,ms:1000+i*90})
  if(nome)numero(mov,nome,alto(fim,emPe()?1.1:1.35),'#ffe6b0',.85);numero(mov,'−1 dado',alto(fim,emPe()?.75:.85).add(V(0,0,.25)),'#ffb489',.62);aoChegar?.();await mov.espera(820)
  mov.anima(1100,k=>pu.uSome.value=k).then(()=>P.visible=false);luz.apaga();escurece(0,900);await fica(900)
 }

 // ---------- Sonhos Sombrios ----------
 // A tela é o espelho. Ele se aproxima, encosta o dedo, e o vidro racha a partir dali. Em alguns cacos o rosto é outro.
 // Os tempos são os do clipe: mão no rosto 1.15, dedo no vidro 2.45, estala 2.55, cabeça nas mãos 3.35, abre os olhos 4.9.
 fx.sonhosSombrios=async(vitima,corpo,{nome='',icone,cheia=true}={})=>{
  vitima.u.uDestaque.value=1;const L=lente;if(!corpo?.vivo||!cheia){await curto(vitima,corpo,nome);vitima.u.uDestaque.value=0;return}
  const S=corpo.dados.escala,Q=op.quarto,O=()=>corpo.raiz.position,vira0=corpo.vira,ergue0=corpo.ergue,marca=agenda(),co=corpo.u.uContra.value,lamp=amb.lampada(),luz2=amb.lampada(),A=V(),pt=V(),ol=V(),som=[],mexe=fx.calmo?.25:1
  const pto=(x,y,z,s=V())=>s.set(x*S,y*S,z*S).add(O());toca('espelho-chama',{x:0});await mov.anima(520,k=>L.uApaga.value=k,curva.suave)
  cine.ativo=true;fx.esconde(true);amb.penumbra.value=1;corpo.vira=corpo.ergue=0;corpo.passo(0);Q.visible=true;Q.u.uForca.value=1;L.uMoldura.value=1;L.uQuebra.value=L.uEstilha.value=L.uCai.value=L.uMonstro.value=0
  corpo.reage('sonhos',{mesmo:true,passa:0});const agora=relogio(corpo,'sonhos'),dura=6.1;som.push(toca('espelho-quarto',{x:0}))
  await mov.anima(dura*1000,()=>{
   const t=agora(),ap=curva.suave(trecho(t,.2,2.4)),rec=curva.sai(trecho(t,2.55,3.0)),volta=curva.suave(trecho(t,4.4,5.2)),z=mistura(mistura(2.05,1.42,ap),1.72,rec),y=mistura(mistura(1.46,1.60,ap),1.42,rec)+.10*volta
   pto(.05,y+.02,z,pt);pto(.03,y,0,ol);if(emPe()){pt.sub(ol).multiplyScalar(1.45).add(ol)}cine.pos.copy(pt);cine.alvo.copy(ol);cine.fov=34;cine.rola=mexe*(.05*rec*(1-volta)*Math.sin(t*1.7)+.012*Math.sin(t*.9));cine.k=1;fx.enquadra()
   const d=4.2*S,a=fx.diante(d+camera.position.distanceTo(O())*.3,0,0);Q.position.copy(a);Q.quaternion.copy(camera.quaternion);const h=2*Math.tan(camera.fov*Math.PI/360)*camera.position.distanceTo(a)*1.12;Q.scale.set(h*Math.max(camera.aspect,1.79),h,1)
   const medo=liso(t,1.3,2.5)*(1-liso(t,4.3,4.9));Q.u.uMedo.value=medo;L.uHorror.value=.42*medo*(t<2.55?1:.55);L.uApaga.value=1-trecho(t,0,.45);
   lamp.poe(pto(-.9,2.0,1.1,A).clone(),[.80,.88,.62],3.6,.42*(1-.45*medo));luz2.poe(pto(.8,1.2,.9,A).clone(),medo>.4?[1.5,.16,.08]:[.5,.42,.30],3.0,.12+.34*medo*(.7+.3*Math.sin(t*19)));co.setRGB(.35+.7*medo,.40-.25*medo,.30-.2*medo);corpo.destaque=.70-.18*medo
   // O dedo encosta: a rachadura nasce na ponta dele.
   if(t<2.52){const f=corpo.maoD();f.project(camera);L.uPonto.value.set(limita(f.x*.5+.5,.2,.8),limita(f.y*.5+.5,.2,.8))}
   // O rosto que os cacos vão deformar: a foto é tirada logo antes de o vidro partir.
   marca('foto',2.40,t,()=>L.uFoto.tira=()=>{const e=corpo.osso('eye.L')?.getWorldPosition(V()),d=corpo.osso('eye.R')?.getWorldPosition(V());if(e&&d){const m=e.clone().add(d).multiplyScalar(.5),a=m.clone().sub(corpo.osso('cabeca').getWorldPosition(V())),b=e.clone().sub(d).normalize().cross(a),sobe=a.clone().sub(b).normalize(),bo=m.clone().addScaledVector(sobe,-.070*S),q=v=>{v.project(camera);return [v.x*.5+.5,v.y*.5+.5]},E1=q(e),D1=q(d),B1=q(bo),as=camera.aspect;L.uOlhos.value.set(...E1,...D1);L.uBoca.value.set(...B1,1.62*Math.hypot(((E1[0]+D1[0])/2-B1[0])*as,(E1[1]+D1[1])/2-B1[1]))}})
   marca('estranha',1.2,t,()=>toca('sussurros',{x:0,v:.8}));marca('rosna',1.7,t,()=>temDuque(corpo)&&toca('duque-rosna',{x:.6,v:.6}));marca('toca',2.42,t,()=>toca('vidro-toca',{x:0}))
   marca('racha',2.50,t,()=>{toca('vidro-racha',{x:0});toca('horror',{x:0,v:.8});clareia(.10,[1,.92,.85],240);if(!fx.calmo){mov.congela(90);mov.sacode(.8)}desvia(.010,900);mov.anima(260,k=>L.uQuebra.value=.42*k,curva.sai).then(()=>mov.anima(1300,k=>L.uQuebra.value=mistura(.42,1,k),curva.suave));mov.anima(700,k=>L.uEstilha.value=k*mexe,curva.sai)})
   marca('racha2',2.86,t,()=>{toca('vidro-range',{x:-1});if(!fx.calmo)mov.sacode(.3);temDuque(corpo)&&toca('duque-late',{x:.8})});marca('racha3',3.18,t,()=>{toca('vidro-range',{x:1.2,vel:.9});if(!fx.calmo)mov.sacode(.3)})
   marca('rosto',2.7,t,()=>{toca('espelho-carne',{x:0})})
   L.uMonstro.value=liso(t,2.62,3.1)*(1-liso(t,4.25,4.8));L.uTorce.value=mexe*liso(t,2.6,3.4)*(1-liso(t,4.3,4.8))
   if(t>2.6&&t<4.4&&Math.random()<.5)part.emite(1,()=>({p:pto(sorteia(-.8,.8),sorteia(.9,2),sorteia(.4,1)).clone(),v:naBola(.12),vida:sorteia(.4,1.1),tam:sorteia(.004,.012),cor:[1.4,1.5,1.6],tipo:FAISCA}))
   // Ele abre os olhos: a luz passa pelas rachaduras e os cacos caem.
   marca('sabe',4.55,t,()=>{toca('espelho-sabe',{x:0});mov.anima(620,k=>L.uLuzes.value=k,curva.suave)});marca('cai',5.02,t,()=>{toca('vidro-cai',{x:0});clareia(.08,[1,.9,.6],420);mov.anima(1000,k=>L.uCai.value=k)})
  })
  await mov.anima(420,k=>L.uApaga.value=k,curva.suave);Q.visible=false;for(const s of som)s.para(500);for(const n of ['uMoldura','uQuebra','uEstilha','uCai','uMonstro','uTorce','uLuzes','uHorror'])L[n].value=0
  cine.k=0;cine.ativo=false;fx.velocidade?.();fx.esconde(false);amb.penumbra.value=.4;corpo.vira=vira0;corpo.ergue=ergue0;corpo.destaque=null;co.setRGB(0,0,0);lamp.apaga();luz2.apaga();fx.enquadra();corpo.reage('alivio',{mesmo:true,passa:0});const c=vitima.pos,volta=mapa.olhar(c.clone(),recua([.3,2.2,5]),[.1,1.15,0],{ms:1,fov:38});mov.anima(520,k=>L.uApaga.value=1-k,curva.suave);await mov.espera(260);numero(mov,'−1 sanidade',alto(c,emPe()?1.95:2.5).add(V(emPe()?0:-.75,0,.2)),'#ff8f7a',.72);if(nome){await mov.espera(420);numero(mov,'Foco · '+nome,alto(c,emPe()?1.6:2.5).add(V(emPe()?0:.95,0,.2)),'#ffe3a0',.72)}await mov.espera(1150);escurece(0,900);await volta(850);vitima.u.uDestaque.value=0
 }
 // Sem a tela cheia: o vidro racha por um instante diante da mesa.
 async function curto(vitima,corpo,nome){
  const L=lente,p=vitima.pos.clone(),x=p.x,fica=mapa.olhar(p,recua([.2,2.5,5.2]),[0,1.05,0],{ms:700,fov:38});escurece(.8,600);if(corpo?.vivo)corpo.reage('horror',{mesmo:true,passa:.2});await mov.espera(480)
  const a=(corpo?.vivo?corpo.cabeca():alto(p,1)).project(camera);L.uPonto.value.set(a.x*.5+.5,a.y*.5+.5);toca('vidro-racha',{x});numero(mov,'−1 sanidade',alto(p,emPe()?1.9:2.5),'#ff8f7a',.8);const m=fx.calmo?.25:1;mov.anima(500,k=>{L.uQuebra.value=k;L.uEstilha.value=k*.6*m;L.uMonstro.value=k*.8},curva.sai);await mov.espera(1500);toca('vidro-cai',{x});mov.anima(500,k=>L.uLuzes.value=k);if(nome)numero(mov,'Foco · '+nome,alto(p,emPe()?1.6:2.1).add(V(.2,0,.3)),'#ffe3a0',.8);await mov.anima(900,k=>L.uCai.value=k);for(const n of ['uQuebra','uEstilha','uCai','uMonstro','uLuzes'])L[n].value=0;escurece(0,700);await fica(700)
 }

 // ---------- a cada quadro ----------
 // O cigarro aceso, a fumaça que sobe dele e a baforada depois da tragada.
 const SOPRA={repouso:[10.05,11.0],alivio:[.85,1.5]},memo=new Map(),ant=V()
 // Latidos e cordas que pertencem ao clipe, e não a uma cena: a chegada, o susto, a comemoração, a queda.
 const LATE=[['entrada',.35,'duque-corre',.6],['entrada',1.62,'duque-late',.7],['entrada',1.95,'duque-late',.6],['entrada',2.4,'violao-toc',.8],['dano',.62,'duque-late',.7],['dano',.88,'duque-late',.6],['gesto',.62,'duque-late',.6],['gesto',.86,'duque-late',.5],['conjura',.7,'duque-late',.5],['conjura',1,'duque-late',.5],
  ['horror',.5,'duque-gane',.6],['loucura',.9,'duque-late',.7],['loucura',1.35,'duque-late',.7],['loucura',1.75,'duque-late',.7],['loucura',3.4,'duque-gane',.7],['morte',1.6,'violao-torto',.7],['morte',3.3,'duque-uiva',.9],['atrasada',1.2,'duque-ofega',.6],['atrasada',5.2,'duque-ofega',.5]]
 fx.peter={passo(corpos){
  if(!mov.dt&&!corpos.length)return
  for(const c of corpos){
   if(!c.vivo||!c.raiz.visible)continue;const b=c.osso('cigarro');if(!b)continue
   const p=b.localToWorld(V(0,0,.074)),m=memo.get(c)||{p:p.clone(),t:0,s:0};memo.set(c,m);const agora=mov.tempo,dt=Math.min(.1,Math.max(0,agora-m.t));m.t=agora;if(m.n!==c.clipe||c.tempo<m.k){m.n=c.clipe;m.k=-1}for(const [n,t,q,v] of LATE)if(n===c.clipe&&m.k<t&&c.tempo>=t&&c.tempo<t+.3&&(temDuque(c)||!q.startsWith('duque')))toca(q,{x:p.x,v});m.k=c.tempo;const vel=p.distanceTo(m.p)/Math.max(dt,.008),S=c.dados.escala;m.p.copy(p)
   const puxa=c.clipe==='repouso'?liso(c.tempo,9.15,9.5)*(1-liso(c.tempo,9.75,10)):c.clipe==='alivio'?liso(c.tempo,.3,.48)*(1-liso(c.tempo,.6,.75)):0;for(const q of c.brasas||[])q.emissiveIntensity=1.1+.5*Math.sin(agora*3.1)*Math.sin(agora*1.7)+3.4*puxa
   if(vel>3.5||fx.oculto&&!c.raiz.visible||c.fuma===false)continue
   m.s+=dt*(9+20*puxa);while(m.s>1){m.s--;part.emite(1,()=>({p:p.clone().add(naBola(.004)),v:V(sorteia(-.03,.03),sorteia(.16,.26),sorteia(-.03,.03)),vida:sorteia(1.3,2.4),tam:sorteia(.022,.045)*S,cor:[.066,.066,.072],tipo:FUMACA,ar:.5,turb:.35}))}
   const j=SOPRA[c.clipe];if(j&&c.tempo>j[0]&&c.tempo<j[1]){const h=c.osso('jaw')||c.osso('cabeca'),a=c.cabeca().lerp(c.osso('cabeca').getWorldPosition(V()),1);a.add(V(0,.02,.115).multiplyScalar(S).applyQuaternion(c.pose.quaternion));part.emite(2,()=>({p:a.clone().add(naBola(.012)),v:V(sorteia(-.06,.06)-.12,sorteia(.10,.24),sorteia(.55,.85)).applyQuaternion(c.pose.quaternion),vida:sorteia(1.1,2.1),tam:sorteia(.05,.12)*S,cor:[.085,.085,.09],tipo:FUMACA,ar:1.5,turb:.3}))}
  }
 }}
}
