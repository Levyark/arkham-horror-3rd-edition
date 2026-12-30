// Stella Clark: o caminhão do correio (A Trabalho e Caminhão de Entrega), Rota de Entregas, Faça Chuva ou Faça Sol,
// Atraída pelas Brumas e a defesa, em que ela devolve a perdição ao remetente.
// Nenhuma regra mora aqui. Quem chama diz os lugares, e recebe avisos no instante em que a mesa deve mudar.
import * as T from 'three'
import {BRILHO,FAISCA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'
import {criarObjetosStella,CAMINHAO} from './objetos7.js'

const VOLTA=Math.PI*2,OURO=[1.2,.78,.3],TINTA=[1.5,.16,.10],BRUMA=[.62,.86,.88],ROXO=[.72,.55,1.15]
const EC=.56 // tamanho do caminhão na mesa: unidades por metro do modelo

export function criarStella({fx,mov,part,amb,esp,cena,comum,camera,lente,numero,estudio,compila}){
 const {V,gira,naBola,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,olha,choque}=fx.pecas,mapa=fx.mapa,cine=fx.cine
 const {raio,veu}=esp,ve=veu.material.uniforms,obj=criarObjetosStella(cena,comum,{estudio}),{medalha,cartas,carimbo,carimbos,chuva,gota,molhado,nuvens,feixes,postes,fitas,cega,ilha,caminhao}=obj
 const emPe=()=>camera.aspect<1,alto=(p,y)=>p.clone().setY(p.y+y),trecho=(t,a,b)=>limita((t-a)/(b-a)),liso=(t,a,b)=>curva.suave(trecho(t,a,b))
 const agenda=()=>{const f=new Set();return (n,quando,t,fn)=>{if(t>=quando&&!f.has(n)){f.add(n);fn()}}}
 const contra=(corpo,c,f=1)=>corpo?.u.uContra.value.setRGB(c[0]*f,c[1]*f,c[2]*f)
 const escurece=(k,ms=700)=>aparece(amb.penumbra,amb.penumbra.value,k,ms,curva.suave)
 const some=(o,ms=400)=>{const f=o.u.uForca.value;return mov.anima(ms,k=>o.u.uForca.value=f*(1-k)).then(()=>o.visible=false)}
 const Y=V(0,1,0)
 fx.stella=obj;fx.trazCorreio=eco=>obj.traz(eco,compila)

 // ---------- cartas que voam ----------
 // Um punhado de envelopes que sai de p e se espalha com o vento.
 function revoada(p,n,{v=2.4,sobe=1.6,vida=1.5,e=.26,raio:r=.3,vai=V()}={}){
  for(let i=0;i<n;i++){const a=sorteia(VOLTA),d=V(Math.cos(a)*sorteia(.3,1)*v,sorteia(.5,1)*sobe,Math.sin(a)*sorteia(.3,1)*v).add(vai),o=p.clone().add(naBola(r)),g=V(sorteia(5),sorteia(6),sorteia(5)),r0=V(sorteia(3),sorteia(3),sorteia(3)),tam=e*sorteia(.7,1.15)
   cartas.solta({vida:vida*sorteia(.8,1.2),face:i%3?0:1,dobra:.6,atraso:i*.012,guia(t,c){const q=(1-Math.exp(-1.7*t))/1.7;c.p.copy(o).addScaledVector(d,q);c.p.y=Math.max(.05,c.p.y-.55*t*t+.10*Math.sin(t*6+a));c.p.x+=.12*Math.sin(t*5+a);c.r.copy(r0).addScaledVector(g,q);c.e=tam*Math.min(1,t*9)*(1-trecho(t,c.vida-.35,c.vida))}})}
 }
 // Um envelope vai de um ponto a outro e cai deitado, com um carimbo.
 async function entrega(de,ate,{ms=620,arco=1.2,tam=.42,face=0,carimba=true,cor=OURO,fica=1300}={}){
  const a=de.clone(),b=ate.clone().setY(.07),giro=sorteia(.5),q0=olha.clone(),q1=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,giro)),T1=ms/1000,x=new T.Quaternion()
  toca('papel-voa',{x:a.x,v:.6,vel:1.15})
  cartas.solta({vida:T1+fica/1000,face,dobra:.4,guia(t,c){const k=limita(t/T1),s=curva.entraSai(k);c.p.lerpVectors(a,b,s);c.p.y+=arco*Math.sin(k*Math.PI);c.q??=new T.Quaternion();c.q.slerpQuaternions(q0,q1,s).multiply(x.setFromAxisAngle(V(0,0,1),fx.calmo?0:(1-k)*7));c.dobra=.5*(1-k);c.e=tam*Math.min(1,k*6)*(1-trecho(t,T1+fica/1000-.4,T1+fica/1000))
   if(k<1&&Math.random()<.7)part.emite(1,()=>({p:c.p.clone(),v:naBola(.2),vida:sorteia(.3,.7),tam:sorteia(.012,.035),cor:forte(cor,sorteia(.6,1.8)),tipo:BRILHO}))}})
  await mov.espera(ms);toca('ficha',{x:b.x,v:.7});poeira(b.clone().setY(0),.4,.3,6)
  if(!carimba)return
  await mov.espera(90);bate(alto(b,.03),.95,cor)
 }
 // O carimbo desce, bate e deixa a marca acesa, que seca devagar.
 function bate(p,tam,cor,{tinta='arkham',chao=true,som:v=.8,fica=1100}={}){
  const m=carimbo(tinta,p,tam,cor,chao);if(!chao)m.quaternion.copy(olha).multiply(gira(0,0,sorteia(.09)));else m.rotation.z=sorteia(.4)
  toca('carimbo',{x:p.x,v});amb.clarao(mov,alto(p,.35),cor,2.6,380,.6);if(chao)amb.anel(mov,p,tam*2.4,forte(cor,.9),420)
  mov.anima(130,k=>m.scale.setScalar(tam*mistura(1.7,1,k)),curva.entra);mov.anima(900,k=>m.u.uK.value=k,curva.sai)
  mov.espera(fica).then(()=>some(m,520));return m
 }

 // ---------- o passeio de caminhão ----------
 // pontos: por onde ela passa, do espaço em que está até o destino. aoMover(p) leva a peça junto. passageiros: [{corpo,de,ate,aoMover}].
 fx.passeioDeCaminhao=async(vitima,corpo,{pontos,aoMover=()=>{},aoChegar,titulo,passageiros=[],volta=true}={})=>{
  const de=pontos[0].clone(),ate=pontos.at(-1).clone();if((fx.parado??fx.calmo)||!corpo?.vivo||!caminhao.pronto){aoMover(ate);aoChegar?.();return false}
  const d0=pontos[1].clone().sub(de).setY(0).normalize(),d1=ate.clone().sub(pontos.at(-2)).setY(0).normalize(),lado=d=>{const l=V(-d.z,0,d.x);return l.z>.05||Math.abs(l.z)<=.05&&l.x>0?l.negate():l}
  // O caminhão encosta atrás dela, e o banco do volante fica do lado de quem vê.
  const banda=ate.x-de.x>0?-1:1;caminhao.senta(banda)
  const F=1.12,P0=de.clone().addScaledVector(lado(d0),F).addScaledVector(d0,.15),P1=ate.clone().addScaledVector(lado(d1),F),meio=pontos.slice(1,-1).map(p=>p.clone().add(V(.1,0,.35)))
  const via=new T.CatmullRomCurve3([P0,...meio,P1],false,'centripetal'),longe=via.getLength(),x0=de.x,marca=agenda(),luz=amb.lampada()
  const pos=V(),dir=d0.clone(),qC=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),pes=V(CAMINHAO.pes[0]*banda,CAMINHAO.pes[1],CAMINHAO.pes[2]),des=V(),dal=V()
  let ang=0,rumo=Math.atan2(d0.x,d0.z),giroV=0,arf=0,rola=0,vivo=true,falhas=0
  // Suspensão, rodas e volante a partir do que o caminhão está fazendo.
  const poe=(p,r,ds,dt,{freio=0,treme=1}={})=>{
   const dr=Math.atan2(Math.sin(r-rumo),Math.cos(r-rumo)),w=dt>0?dr/dt:0;rumo=r;ang+=ds/(CAMINHAO.raio*EC);giroV+=(limita(w*.42,-.55,.55)-giroV)*(1-Math.exp(-dt*9));arf+=(freio*.075-arf)*(1-Math.exp(-dt*10));rola+=(limita(-w*.05,-.09,.09)-rola)*(1-Math.exp(-dt*7))
   const t=mov.tempo,b=treme*(.006*Math.sin(t*38)+.004*Math.sin(t*61+1));caminhao.position.set(p.x,.018+Math.max(0,b)*1.2+ .012*Math.abs(Math.sin(ang*.5))*treme,p.z);e.set(arf+b*.5,r,rola+b*.6);caminhao.quaternion.setFromEuler(e);caminhao.scale.setScalar(EC);caminhao.roda(ang,giroV,-giroV*4);caminhao.updateMatrixWorld(true)
   luz.poe(caminhao.localToWorld(V(0,.5,4.2)),[1.25,.86,.36],3.2,.34*caminhao.u.uOlhos.value)
  }
  const noBanco=(p,q,s)=>{p.copy(pes).applyMatrix4(caminhao.matrixWorld);q.copy(caminhao.quaternion);s.setScalar(EC)}
  const camera2=(p,d,dt,{perto=1,k=6,y=.72}={})=>{des.copy(p).addScaledVector(d,1.15*perto).add(V(.1,1.85*perto,4.35*perto*(emPe()?1.95:1)));des.x-=banda*3.1*Math.max(0,-d.z)**2*perto;dal.copy(p).addScaledVector(d,.35).add(V(0,y,0));const s=dt<0?1:1-Math.exp(-dt*k);cine.pos.lerp(des,s);cine.alvo.lerp(dal,s);cine.fov=40;cine.rola=0}
  const fumo=ritmo(60,()=>{const p=caminhao.localToWorld(V(-.45,.3,-2.3));part.emite(1,()=>({p:p.clone().add(naBola(.04)),v:dir.clone().multiplyScalar(-sorteia(.3,.8)).add(V(0,sorteia(.15,.4),0)),vida:sorteia(.5,1.1),tam:sorteia(.08,.2),cor:[.062,.06,.057],tipo:FUMACA,ar:1.4}))})
  const po=ritmo(26,()=>{for(const i of [2,3]){const p=caminhao.localToWorld(V(CAMINHAO.rodas[i][0],.05,-1.7));part.emite(1,()=>({p:p.clone().add(naBola(.08)).setY(.05),v:dir.clone().multiplyScalar(-sorteia(.3,1.1)).add(V(sorteia(.3),sorteia(.15,.7),sorteia(.3))),vida:sorteia(.5,1.2),tam:sorteia(.12,.32),cor:[.17,.145,.115],tipo:FUMACA,ar:2}))}})
  vitima.u.uDestaque.value=1;caminhao.u.uDestaque.value=1;escurece(.42,600)
  // ---- ela acena, a buzina toca e o caminhão chega montando-se no ar, de carta em carta
  corpo.reage('gesto',{mesmo:true,passa:.2,vel:1.25});toca('caminhao-chega',{x:x0});let motor=null
  caminhao.farol(0);caminhao.u.uDissolve.value=0;caminhao.u.uForma.value=1;caminhao.u.uCorForma.value.setRGB(1.1,.68,.25);pos.copy(P0).addScaledVector(d0,-2.6);poe(pos,rumo,0,0);caminhao.mostra(true);camera2(P0.clone().lerp(de,.5),d0,-1,{perto:1.32,y:1.02})
  mov.anima(800,k=>cine.k=k,curva.entraSai);revoada(alto(pos,.6),16,{v:1.4,sobe:1.7,vida:1.4,raio:.8,e:.24,vai:d0.clone().multiplyScalar(1.6)})
  let T0=mov.tempo
  await mov.anima(980,(_,k)=>{const dt=mov.tempo-T0;T0=mov.tempo;const s=curva.sai(k),antes=pos.clone();pos.copy(P0).addScaledVector(d0,-2.6*(1-s));poe(pos,rumo,pos.distanceTo(antes),dt,{freio:k>.45&&k<.85?1:0});caminhao.u.uForma.value=1-liso(k,.05,.72);caminhao.farol(liso(k,.45,.9));fumo();if(k<.8)po()
   if(Math.random()<.6)part.emite(2,()=>({p:caminhao.localToWorld(V(sorteia(.8),sorteia(.2,2),sorteia(2))),v:naBola(.4),vida:sorteia(.3,.8),tam:sorteia(.012,.035),cor:forte(OURO,sorteia(.8,2.4)),tipo:BRILHO}));camera2(P0.clone().lerp(de,.5),d0,dt,{perto:1.32,y:1.02})})
  toca('buzina',{x:P0.x});if(titulo)numero(mov,titulo,alto(de,emPe()?2.5:2.35).add(V(0,0,.3)),'#ffdf8f',emPe()?.62:1.05)
  // ---- ela salta para o banco
  const salta=async(c,{entra,p0,destino,ms=520,arco=.75,some:s=false})=>{
   const a=entra?c.emPe(p0):null,p=V(),q=new T.Quaternion(),z=V(),b=()=>{if(destino){p.copy(destino).applyMatrix4(caminhao.matrixWorld);q.copy(caminhao.quaternion);z.setScalar(s?.02:EC)}else noBanco(p,q,z)},fim=entra?null:c.emPe(p0)
   let k=0;c.preso=(P,R,S)=>{b();const de0=entra?a:{p,q,e:z.x},ate0=entra?{p,q,e:z.x}:fim;P.lerpVectors(de0.p,ate0.p,k);P.y+=arco*Math.sin(k*Math.PI);R.slerpQuaternions(de0.q,ate0.q,curva.suave(k));S.setScalar(mistura(de0.e,ate0.e,entra?curva.suave(k):curva.passa(k)))}
   await mov.anima(ms,x=>k=x,curva.entraSai)
  }
  toca('manto-voa',{x:de.x,v:.6});for(const q of passageiros)if(q.corpo?.vivo)mov.espera(130).then(()=>salta(q.corpo,{entra:true,p0:q.de,destino:V(0,1.1,-1.9),some:true}))
  mov.espera(200).then(()=>corpo.reage('dirige',{mesmo:true,passa:.3}))
  let T1=mov.tempo;const parado=mov.anima(620,()=>{const dt=mov.tempo-T1;T1=mov.tempo;poe(pos,rumo,0,dt);fumo();camera2(pos,d0,dt,{perto:1.1,y:.85})})
  await salta(corpo,{entra:true});corpo.preso=noBanco;toca('caminhao-porta',{x:pos.x});part.emite(12,()=>({p:corpo.raiz.position.clone().add(naBola(.3)),v:naBola(.8),vida:.6,tam:.03,cor:forte(OURO,2),tipo:BRILHO}));await parado
  // ---- a viagem
  motor=toca('motor',{x:0});const vmax=mistura(4.2,6.4,limita((longe-3)/12)),ac=.5,dura=longe/vmax+ac,paradas=meio.map(p=>{let m=0,dm=9;for(let i=0;i<=80;i++){const d=via.getPointAt(i/80).distanceTo(p);if(d<dm){dm=d;m=i/80}}return m});let antes=0,T2=mov.tempo,rs=rumo
  await mov.anima(dura*1000,(_,k)=>{
   const dt=mov.tempo-T2;T2=mov.tempo;const t=k*dura,and=t<ac?t*t/(2*ac):t>dura-ac?dura-ac-(dura-t)**2/(2*ac):t-ac/2,s=limita(and*vmax/longe),ds=(s-antes)*longe;antes=s
   via.getPointAt(s,pos);via.getTangentAt(limita(s+.01,0,.999),dir).setY(0).normalize();let alvo=Math.atan2(dir.x,dir.z);alvo=rs+Math.atan2(Math.sin(alvo-rs),Math.cos(alvo-rs));rs+=(alvo-rs)*(1-Math.exp(-dt*8));poe(pos,rs,ds,dt,{freio:t<ac?-1:t>dura-ac?1.3:0})
   fumo();po();aoMover(pos);camera2(pos,dir,dt,{k:5})
   if(Math.random()<.10)revoada(caminhao.localToWorld(V(0,2.3,-1.4)),1,{v:.5,sobe:.8,vida:1.3,e:.2,raio:.2,vai:dir.clone().multiplyScalar(1.1)})
   // Em cada espaço do caminho fica uma carta entregue.
   paradas.forEach((m,i)=>marca('p'+i,m,s,()=>{if(i%2===0)toca('buzina-curta',{x:pos.x,v:.75});entrega(alto(pos,1.1),pontos[i+1].clone().add(V(-.55,0,-.35)),{ms:480,arco:.6,tam:.36,fica:1500})}))
   marca('freia',.86,s,()=>{toca('caminhao-freia',{x:ate.x});motor?.para(500)})
  })
  // ---- desce, e o caminhão segue viagem até virar carta outra vez
  poeira(pos.clone(),1.4,1.4,22);aoMover(ate);toca('caminhao-porta',{x:ate.x});corpo.vira=.3
  for(const [i,q] of passageiros.entries())if(q.corpo?.vivo)mov.espera(160+i*160).then(async()=>{q.aoMover?.(q.ate);await salta(q.corpo,{entra:false,p0:q.ate,destino:V(0,1.1,-1.9),some:true});q.corpo.solta()})
  mov.espera(240).then(()=>corpo.reage('gesto',{mesmo:true,passa:.25,vel:1.2}));let T3=mov.tempo,vai=true;const fica=mov.anima(560+passageiros.length*160,()=>{const dt=mov.tempo-T3;T3=mov.tempo;if(vai)poe(pos,rs,0,dt);fumo();camera2(ate,d1,dt,{perto:1.32,y:1.02,k:5})})
  await salta(corpo,{entra:false,p0:ate,arco:.9});corpo.solta();toca('pousa',{x:ate.x});poeira(ate.clone(),.8,.8,14);amb.anel(mov,ate,2.6,forte(OURO,.9),520);aoChegar?.();await fica;vai=false
  toca('buzina-curta',{x:ate.x});const p1=pos.clone();let T4=mov.tempo;const parte=mov.anima(900,(_,k)=>{const dt=mov.tempo-T4;T4=mov.tempo;const a=pos.clone();pos.copy(p1).addScaledVector(d1,3*k*k);poe(pos,rs,pos.distanceTo(a),dt,{freio:-1});fumo();caminhao.u.uCorQueima.value.setRGB(1.1,.7,.26);caminhao.u.uDissolve.value=liso(k,.25,1);caminhao.farol(1-liso(k,.05,.55));marca('vira',.35,k,()=>revoada(alto(pos,.6),22,{v:1.7,sobe:2,vida:1.5,raio:.7,e:.24,vai:d1.clone().multiplyScalar(1.8)}))})
  escurece(0,800);if(volta)mov.anima(900,k=>cine.k=1-k,curva.entraSai);await parte;caminhao.mostra(false);caminhao.u.uDissolve.value=0;luz.apaga();vitima.u.uDestaque.value=0;await mov.espera(200);return true
 }

 // ---------- Rota de Entregas ----------
 // Três cartas saem da bolsa, três carimbos batem, e a linha que os une volta para ela como concentração.
 fx.rotaDeEntregas=async(vitima,corpo,{icone,nome='',camera:cam=true}={})=>{
  const p=vitima.pos.clone(),x=p.x,vivo=corpo?.vivo,sai=()=>vivo?corpo.maoE():alto(p,.8),fica=cam?mapa.olhar(p,[.3,2.9,5.9],[0,1.36,0],{ms:800,fov:41}):null;vitima.u.uDestaque.value=1;escurece(.6)
  const pontos=[[-1.9,.85],[.1,1.75],[1.95,.6]].map(([a,b])=>p.clone().add(V(emPe()?a*.62:a,0,b)));corpo?.reage('gesto',{mesmo:true});await mov.espera(420)
  const linha=(a,b,ms)=>mov.anima(ms,k=>part.emite(3,()=>({p:a.clone().lerp(b,k).add(V(sorteia(.03),.06+.02*Math.random(),sorteia(.03))),v:V(sorteia(.05),sorteia(.05,.25),sorteia(.05)),vida:sorteia(.8,1.5),tam:sorteia(.014,.04),cor:forte(OURO,sorteia(1,2.6)),tipo:BRILHO})))
  await Promise.all(pontos.map(async(q,i)=>{await mov.espera(i*230);await entrega(sai(),q,{ms:520,arco:.9,tam:.5,fica:1500});linha(q,pontos[i+1]||p.clone(),340)}))
  await mov.espera(260);toca('rota-fim',{x});const u=medalha.u,c=vivo?corpo.cabeca().add(V(0,.52,.2)):alto(p,1.8);u.uTex.value=icone||medalha.nenhuma;u.uCor.value.setRGB(...OURO);u.uSome.value=0;medalha.visible=true;u.uForca.value=1
  amb.clarao(mov,c,OURO,3.6,700,.8);amb.anel(mov,p,5,forte(OURO,1.1),700);part.emite(40,()=>{const a=sorteia(VOLTA),r=sorteia(.8,2);return {p:p.clone().add(V(Math.cos(a)*r,.08,Math.sin(a)*r)),v:c.clone().sub(p).add(V(-Math.cos(a)*r,0,-Math.sin(a)*r)).multiplyScalar(1.3),vida:sorteia(.5,.75),tam:sorteia(.014,.04),cor:forte(OURO,sorteia(1,2.6)),tipo:BRILHO}})
  if(nome)numero(mov,'+ '+nome,c.clone().add(emPe()?V(0,.22,.1):V(-1.3,-.45,.1)),'#ffe3a0',emPe()?.7:.95)
  await mov.anima(520,(_,k)=>{medalha.position.copy(c).add(V(0,.12*curva.passa(k)-.12,0));medalha.quaternion.copy(olha).multiply(gira(0,fx.calmo?0:(1-curva.sai(k))*9,0));medalha.scale.setScalar(.82*curva.passa(k));u.uAcende.value=1.3*(1-k)+.25});await mov.espera(480)
  const a=medalha.position.clone();await mov.anima(420,k=>{const b=vivo?corpo.pingente():alto(p,.8);medalha.position.lerpVectors(a,b,k);medalha.quaternion.copy(olha);medalha.scale.setScalar(.82*(1-.85*k));u.uAcende.value=.25+2*k;contra(corpo,OURO,.8*k)},curva.entra)
  medalha.visible=false;toca('brilho',{x});estilhaco(vivo?corpo.pingente():alto(p,.8),OURO,26,2.8,{g:-2});mov.anima(600,k=>contra(corpo,OURO,.8*(1-k)));escurece(0);vitima.u.uDestaque.value=0;await fica?.(850)
 }

 // ---------- Faça Chuva ou Faça Sol ----------
 // A tempestade cai sobre ela, que avança com a mão na testa. A chuva para no ar, o céu se rasga, e um pingo de sol vira o sucesso.
 fx.chuvaOuSol=async(vitima,corpo,{icone,gasta='Determinação',camera:cam=true,aoSomar}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('chuva'),p=vitima.pos.clone(),x=p.x,marca=agenda(),cl=gota.uClarao,peito=()=>vivo?corpo.pingente():alto(p,.9),vira0=corpo?.vira||0,ergue0=corpo?.ergue||0
  const fica=cam?mapa.olhar(p,[.95,1.75,4.9],[.0,1.18,-.1],{ms:950,fov:40}):null;vitima.u.uDestaque.value=1;escurece(.93,900);if(vivo)mov.anima(700,k=>{corpo.ergue=mistura(ergue0,.12,k);corpo.vira=mistura(vira0,.42,k)},curva.suave)
  // O céu fica preso à vista: nuvens no alto da tela, postes na linha do fundo.
  const fixa=()=>{const L=(d,a,b,m,w,h)=>{m.position.copy(fx.diante(d,a,b));m.quaternion.copy(olha);const t=Math.tan(camera.fov*Math.PI/360)*d;m.scale.set(w*t*2*Math.max(camera.aspect,1),h*t*2,1)};const z=camera.position.distanceTo(p);L(z+3.4,0,.62,nuvens,1.25,.86);L(z+3.0,0,.14,postes,1.12,.8);L(z+1.6,.06,.12,feixes,.62,1.42)}
  gota.uCentro.value.copy(p).add(V(0,0,.6));gota.uVel.value=1;gota.uOuro.value=0;cl.value=0;nuvens.u.uAbre.value=0;molhado.position.copy(p).setY(.035);molhado.scale.set(10,8,1);feixes.u.uCor.value.setRGB(1.25,.86,.36)
  for(const m of [chuva,molhado,nuvens,postes]){m.u.uForca.value=0;m.visible=true};fixa()
  toca('trovao',{x,v:.6,vel:.85});const som1=toca('chuva',{x:0});if(vivo)corpo.reage('chuva',{mesmo:true,passa:.25});const T0=mov.tempo,agora=()=>vivo&&corpo.clipe==='chuva'?corpo.tempo:mov.tempo-T0,luz=amb.lampada();let raios=[],frio=0,quente=0
  // Um relâmpago: o céu acende, os postes aparecem e o contorno dela fica branco.
  const relampago=(px,f=1)=>{nuvens.u.uRaio.value.set(px,.35);toca('trovao',{x:x+(px-.5)*6,v:.95*f,atraso:.05});if(!fx.calmo){mov.sacode(.35*f);clareia(.10*f,[.8,.7,1],240)}mov.anima(620,(_,k)=>{const h=(1-k)**2*(k<.22?1:.35+.65*Math.abs(Math.sin(k*26)));cl.value=Math.max(h*f*1.5,0);frio=h*f})
   const d=camera.position.distanceTo(p)+2.9,a=fx.diante(d,(px-.5)*1.7,.82);for(let i=0;i<2;i++)raio(a.clone().add(naBola(.3)),fx.diante(d,(px-.5)*1.9+sorteia(.18),-.05+sorteia(.12)),{larg:.03,torto:.24,galhos:5,vida:.32})}
  const u=medalha.u;u.uTex.value=icone||medalha.nenhuma;u.uCor.value.setRGB(...OURO);u.uSome.value=0;u.uForca.value=1;const dado=V()
  await mov.anima(5000,()=>{
   const t=agora(),para=liso(t,2.95,3.4),abre=curva.sai(trecho(t,3.42,4.3)),fim=trecho(t,4.55,5);fixa()
   chuva.u.uForca.value=trecho(t,.15,.7)*(1-fim);molhado.u.uForca.value=trecho(t,.3,1)*(1-fim);nuvens.u.uForca.value=trecho(t,0,.6)*(1-fim);postes.u.uForca.value=trecho(t,.2,.7)*(1-liso(t,3.3,3.9));gota.uVel.value=1-para+.05*trecho(t,3.9,4.4);gota.uOuro.value=liso(t,3.35,3.8);gota.uVento.value=1.9+.5*Math.sin(t*2.1);nuvens.u.uAbre.value=abre;feixes.visible=abre>.01;feixes.u.uForca.value=abre*.85*(1-fim);quente=abre*(1-fim)
   if(vivo){const c=corpo.u.uContra.value;c.setRGB(.16+2.3*frio+.95*quente,.13+1.9*frio+.62*quente,.28+2.9*frio+.2*quente);corpo.u.uContraDir.value.set(mistura(.75,.1,quente),mistura(.45,.9,quente),mistura(-.7,-.2,quente)).normalize();corpo.destaque=.5+.45*quente}
   luz.poe(alto(p,2.6).add(V(.3,0,.8)),quente>.02?[1.2,.82,.34]:ROXO,5,quente>.02?.55*quente:.16+.5*frio)
   // A chuva bate no capacete e nos ombros.
   if(vivo&&t>.4&&t<3.1)part.emite(2,()=>({p:corpo.cabeca().add(V(sorteia(.26),.10,sorteia(.2))),v:V(sorteia(.7)+.4,sorteia(.4,1.3),sorteia(.5)),vida:sorteia(.12,.3),tam:sorteia(.008,.018),cor:[.8,.85,1.3],tipo:BRILHO,g:-7}))
   if(t>1.2&&t<3)part.emite(1,()=>({p:p.clone().add(V(sorteia(-2.6,-.5)*-1,sorteia(.2,1.8),sorteia(.8))),v:V(-3.4,sorteia(.3),.2),vida:sorteia(.3,.6),tam:sorteia(.05,.12),cor:[.05,.05,.08],tipo:FUMACA}))
   marca('r1',.62,t,()=>relampago(.74,1));marca('r2',1.5,t,()=>relampago(.24,.75));marca('r3',2.42,t,()=>relampago(.80,1.15))
   // A concentração se gasta: a moeda acende diante dela e se desfaz em luz.
   marca('m',.75,t,()=>{medalha.visible=true;toca('ficha',{x,v:.7});const c0=()=>peito().add(V(.62,.22,.55));mov.anima(420,k=>{medalha.scale.setScalar(.62*curva.passa(k));u.uAcende.value=.22*k});mov.anima(1750,(_,k)=>{medalha.position.copy(c0()).add(V(0,.06*Math.sin(k*9),0));medalha.quaternion.copy(olha).multiply(gira(0,.35*Math.sin(k*8),0));if(k>.55){u.uSome.value=trecho(k,.55,1);u.uAcende.value=.22+.75*trecho(k,.5,.75);part.emite(2,()=>({p:medalha.position.clone().add(naBola(.3)),v:peito().sub(medalha.position).multiplyScalar(1.8).add(naBola(.4)),vida:sorteia(.35,.6),tam:sorteia(.014,.04),cor:forte(OURO,sorteia(1,2.8)),tipo:BRILHO}))}}).then(()=>medalha.visible=false);mov.espera(980).then(()=>toca('queima',{x,v:.55,vel:1.3}))})
   marca('para',3.0,t,()=>{som1.para(420);toca('tempo-para',{x,v:.45,vel:1.2})})
   marca('abre',3.45,t,()=>{toca('sol',{x});if(!fx.calmo)clareia(.07,[1,.82,.5],520);amb.anel(mov,p,7,forte(OURO,1.1),900);part.emite(90,()=>({p:p.clone().add(V(sorteia(2.6),sorteia(.3,3),sorteia(1.6))),v:V(sorteia(.2),sorteia(-.1,.5),sorteia(.2)),vida:sorteia(.7,1.7),tam:sorteia(.012,.04),cor:forte(OURO,sorteia(.8,2.8)),tipo:BRILHO,turb:.25}))
    // Um único pingo dourado cai do rasgo até a mão dela.
    const de=alto(p,4.1).add(V(.35,0,.3)),q=V();mov.anima(560,k=>{q.lerpVectors(de,vivo?corpo.maoE().add(V(0,.1,0)):alto(p,1.2),k);part.emite(5,()=>({p:q.clone().add(naBola(.05)),v:naBola(.35),vida:sorteia(.25,.6),tam:sorteia(.03,.09),cor:forte(OURO,sorteia(1,2.8)),tipo:BRILHO}))},curva.entra).then(()=>{dado.copy(q);toca('dado-brilha',{x});estilhaco(q,OURO,44,3.6,{g:-4,alto:1});amb.clarao(mov,q,OURO,4.4,700,1);aoSomar?.();numero(mov,'+1 sucesso',alto(q,.55).add(V(0,0,.3)),'#ffe28c',emPe()?.85:1.15)})})
  })
  for(const m of [chuva,molhado,nuvens,postes,feixes,medalha])m.visible=false;gota.uVel.value=1;gota.uOuro.value=0;cl.value=0;luz.apaga();som1.para(200)
  if(vivo){const c=corpo.u.uContra.value.clone();mov.anima(700,k=>{corpo.u.uContra.value.copy(c).multiplyScalar(1-k);corpo.ergue=mistura(.12,ergue0,k);corpo.vira=mistura(.42,vira0,k)},curva.suave).then(()=>corpo.destaque=null)}
  escurece(0,900);vitima.u.uDestaque.value=0;await fica?.(900)
 }

 // ---------- Atraída pelas Brumas ----------
 // Quadros da câmera em metros do modelo, com ela no fim do cais e a ilha à frente, em +z. t é o tempo do clipe.
 const TOMADAS=[
  [0,1.02,[.62,1.30,1.45],[.40,1.40,1.12],[.02,1.33,.12],[.03,1.38,.14],34,.02],
  [1.02,1.72,[.52,1.74,-.46],[.42,1.69,-.28],[-.08,1.46,.6],[-.06,1.48,.6],34,-.03],
  [1.72,2.86,[-1.5,1.0,-4.3],[-.95,1.45,-3.1],[.5,4.2,14],[.2,5.2,14],47,.0],
  [2.86,3.72,[-3.6,7.4,22],[-.7,11.7,38.2],[.2,10.4,48],[.25,12.45,48],38,.05],
  [3.72,9,[.55,1.10,2.75],[.22,1.38,1.62],[-.04,1.22,0],[-.02,1.46,0],38,-.02]
 ]
 const CAMINHOS=[ // por onde a névoa passa, também em metros
  [[-1,13.8,47.5],[5.5,12.4,44.2],[9.5,9.6,47],[7,8.2,53],[-3,7.6,54],[-9.5,6.6,49],[-7,5.2,42.6],[1,4.2,41],[8.6,3.0,38],[8,2.0,30],[1,1.3,22],[-5,1.0,15],[-3.4,1.0,7.5],[.9,1.05,3.0],[1.05,1.2,.3],[-.25,1.35,-.75],[-.85,1.5,.15],[-.15,1.6,.72]],
  [[-7,10.6,48],[-4.6,9.6,43.3],[2.5,8.4,42.2],[7.4,6.6,44.4],[12,5.4,47],[17,4.2,44],[13,2.8,38],[3,2.0,35],[-9,1.4,33],[-20,1.8,28]],
  [[8,12.6,49],[5.6,11.4,44.4],[-1.5,10.6,43.4],[-6.4,8.8,45.4],[-12,6.2,45],[-15,4.0,41],[-8,2.6,36.5],[4,2.2,33],[15,2.4,29],[24,3.4,24]],
  [[-16,.6,20],[-8,.8,16],[-2.4,.5,11],[2.6,.45,7],[3.2,.5,3.4],[.8,.35,1.6],[-1.3,.45,1.1],[-1.5,.6,-.6],[.2,.55,-1.2],[1.4,.7,-.2]],
  [[1.7,.35,2.4],[.9,.5,1.1],[-.5,.7,.95],[-.95,.95,.0],[-.2,1.15,-.6],[.7,1.3,-.1],[.5,1.45,.55],[-.2,1.55,.6]]
 ].map(l=>l.map(p=>V(...p)))
 fx.brumas=async(vitima,corpo,{cheia=true,lado}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('brumas');vitima.u.uDestaque.value=1
  if(cheia&&vivo&&caminhao.pronto&&!fx.calmo)await cenaDasBrumas(vitima,corpo);else await brumasNaMesa(vitima,corpo,lado)
  vitima.u.uDestaque.value=0
 }
 // Sem a tela cheia: a ficha do mito sobe do repositório, e as fitas de névoa a levam embora.
 async function brumasNaMesa(vitima,corpo,ladoLivre){
  const p=vitima.pos.clone(),x=p.x,vivo=corpo?.vivo,lado=ladoLivre||(x>1.5?-1:1),fica=mapa.olhar(p.clone().add(V(.4*lado,0,0)),[.2,2.7,5.6],[0,1.0,0],{ms:850,fov:38}),m=mapa.o.moeda,mu=m.u,q=alto(p,1.35).add(V(1.45*lado,0,.35)),luz=amb.lampada();escurece(.86,800)
  m.arte('mito-6');mu.uCor.value.setRGB(...BRUMA);mu.uAcende.value=0;mu.uSome.value=0;mu.uGasto.value=0;mu.uFolga.value=1;m.visible=true;toca('mito-tira',{x:q.x});toca('brumas-chama',{x:0,v:.8});if(vivo)corpo.reage('brumas',{mesmo:true,passa:.25,vel:1.45})
  const vindo=[[[-7,.5,-5],[-4.4,1.3,-3.4],[-1.6,.9,-2]],[[7,.9,-5.4],[5,.6,-2.4],[3,1.5,-1.4]],[[-6,.2,3.4],[-3.4,.4,2.2],[-1.6,.6,1.5]]].map(l=>l.map(([a,b,c])=>V(p.x+a,b,p.z+c)))
  fitas.slice(0,3).forEach((f,i)=>{const l=[...vindo[i]],c=i===2?alto(p,.0):q;for(let j=0;j<9;j++){const a=i*2.1+j*.95*(i%2?-1:1),r=(i===2?.95:.72)*(1-j*.055);l.push(c.clone().add(V(Math.cos(a)*r,(i===2?.35:-.45)+j*(i===2?.17:.10),Math.sin(a)*r)))}f.traca(l);f.u.uLarg.value=.34;f.u.uPonta.value=.75;f.u.uOnda.value=.06;f.u.uCor.value.setRGB(.36,.52,.54);f.u.uForca.value=.8;f.u.uAte.value=f.u.uDe.value=0;f.visible=true})
  await mov.anima(3000,(_,k)=>{const t=k*3,s=trecho(t,0,.7);m.position.copy(q).add(V(0,-1.1*(1-curva.sai(s))+.05*Math.sin(t*3),0));m.quaternion.copy(olha).multiply(gira(Math.PI/2,0,0)).multiply(gira(0,fx.calmo?0:(1-curva.sai(s))*7+t*.7*trecho(t,1,2),0));m.scale.setScalar(.5*curva.passa(s)*(1-.35*trecho(t,1.6,2.6)))
   fitas.slice(0,3).forEach((f,i)=>{f.u.uAte.value=1.15*curva.entraSai(trecho(t,.25+i*.15,1.9+i*.12));f.u.uDe.value=1.1*curva.entra(trecho(t,1.9,2.95));f.u.uForca.value=.8*(1-trecho(t,2.6,3))});mu.uAcende.value=.35*trecho(t,1,1.6);mu.uSome.value=trecho(t,1.65,2.5);luz.poe(q,BRUMA,4.4,.42*trecho(t,.5,1.5)*(1-trecho(t,2.5,3)));contra(corpo,BRUMA,.8*trecho(t,.6,1.6)*(1-trecho(t,2.5,3)))
   if(t>.8&&t<2.6)part.emite(2,()=>{const a=sorteia(VOLTA),r=sorteia(.3,.9);return {p:q.clone().add(V(Math.cos(a)*r,sorteia(.5),Math.sin(a)*r)),v:V(-Math.sin(a)*1.3,sorteia(-.1,.5),Math.cos(a)*1.3),vida:sorteia(.5,1.1),tam:sorteia(.12,.34),cor:forte(BRUMA,sorteia(.05,.13)),tipo:FUMACA,ar:1.2}})})
  m.visible=false;for(const f of fitas)f.visible=false;luz.apaga();contra(corpo,BRUMA,0);escurece(0,700);await fica(700)
 }
 // A mesa some. Ela está no fim de um cais, e a casa da carta a chama do outro lado da água.
 async function cenaDasBrumas(vitima,corpo){
  const S=corpo.dados.escala,I=ilha.u,O=()=>corpo.raiz.position,vira0=corpo.vira,ergue0=corpo.ergue,marca=agenda(),soms=[],A=V(),B=V(),pt=V(),ol=V(),pp=V(),fr=V(),lamp=amb.lampada(),luz2=amb.lampada(),co=corpo.u.uContra.value,cd=corpo.u.uContraDir.value,cu=ilha.ceu.u,ce=cega.u
  const ponto=(p,s)=>s.set(p[0]*S,p[1]*S,p[2]*S).add(O());ce.uCor.value.setRGB(.20,.33,.36);cega.visible=true;ce.uForca.value=0;soms.push(toca('brumas-mar',{x:0}));toca('brumas-chama',{x:0,v:.8});await mov.anima(640,k=>{ce.uForca.value=k;ce.uAspecto.value=camera.aspect},curva.suave)
  cine.ativo=true;fx.esconde(true);amb.penumbra.value=1;corpo.vira=corpo.ergue=0;corpo.passo(0);ilha.poe(O(),S);ilha.visible=true;I.uK.value=1;I.uJanela.value=0
  CAMINHOS.forEach((l,i)=>{const f=fitas[i];f.traca(l.map(p=>p.clone().multiplyScalar(S).add(O())));f.u.uLarg.value=[1.5,1.25,1.15,.75,.34][i]*S;f.u.uPonta.value=[.13,1,1,.30,.8][i];f.u.uOnda.value=[.20,.25,.25,.10,.05][i]*S;f.u.uCor.value.setRGB(...[[.62,.80,.81],[.50,.68,.70],[.46,.64,.66],[.34,.50,.52],[.40,.56,.58]][i]);f.u.uForca.value=[1,.85,.8,.7,.62][i];f.u.uDe.value=0;f.u.uAte.value=0;f.visible=true})
  corpo.reage('brumas',{mesmo:true,passa:0});const dura=5.55
  await mov.anima(dura*1000,(_,kk)=>{
   const t=corpo.clipe==='brumas'?corpo.tempo:kk*dura,n=Math.max(0,TOMADAS.findIndex(c=>t<c[1])),c=TOMADAS[n],k=limita((t-c[0])/(Math.min(c[1],5.6)-c[0])),kc=n===3?curva.suave(k):n===2?k:curva.sai(k)
   pt.copy(ponto(c[2],A)).lerp(ponto(c[3],B),kc);ol.copy(ponto(c[4],A)).lerp(ponto(c[5],B),kc);if(emPe())pt.sub(ol).multiplyScalar(n===3?1.05:1.3).add(ol);cine.pos.copy(pt);cine.alvo.copy(ol);cine.fov=c[6]*(emPe()?1.12:1);cine.rola=c[7]*(1-.4*k);cine.k=1
   fx.enquadra();ilha.vira(camera.quaternion);const frente=n===0||n===4
   // O céu gira com a câmera: a clareira fica atrás da casa.
   fr.set(0,0,-1).applyQuaternion(camera.quaternion);if(frente)pp.copy(camera.position).add(V(fr.x*60,16,fr.z*60));else pp.copy(ilha.uJ.value).add(V(0,2.5*S,0));pp.project(camera);cu.uCentro.value.set(pp.x*.5+.5,pp.y*.5+.5);cu.uAspecto.value=ce.uAspecto.value=camera.aspect;cu.uEsc.value=Math.tan(cine.fov*Math.PI/360)*2.35
   I.uJanela.value=liso(t,2.02,2.5)*(1-.0)+.0;ce.uForca.value=Math.max(1-trecho(t,0,.42),curva.suave(trecho(t,4.86,5.5)))
   const f=fitas,ate=[[.2,3.6],[.0,2.4],[.3,2.6],[1.3,3.2],[2.7,4.3]];ate.forEach(([a,b],i)=>f[i].u.uAte.value=1.12*curva.suave(trecho(t,a-.6,b)));f[4].u.uForca.value=.62+.5*trecho(t,4.3,4.9)
   // Luz: água e céu por trás, o amarelo da janela pela frente.
   const j=I.uJanela.value;co.setRGB(.30+.45*j*(frente?.6:1),.46+.26*j*(frente?.6:1),.50);cd.set(frente?-.35:.2,.55,frente?-.7:.75).normalize();corpo.destaque=.5+.12*j
   lamp.poe(O().clone().add(V(.5,1.9,1.9).multiplyScalar(S)),j>.05?[1.1,.78,.28]:[.5,.75,.8],4.2,.12+.24*j);luz2.poe(O().clone().add(V(-1.6,2.4,-1.4).multiplyScalar(S)),[.45,.75,.82],4.6,.26)
   marca('papel',.42,t,()=>toca('papel-abre',{x:0,v:.8}));marca('nome',1.2,t,()=>{toca('sussurros',{x:0,v:.8});toca('brumas-nome',{x:0})});marca('casa',2.05,t,()=>{toca('brumas-janela',{x:0});if(!fx.calmo)mov.anima(1300,k=>mov.tremor=Math.max(mov.tremor,.22*Math.sin(k*Math.PI)))})
   marca('perto',2.86,t,()=>toca('nevoa',{x:0,v:.9}));marca('acorda',4.74,t,()=>{toca('horror',{x:0,v:.9});toca('dor',{x:0,v:.6});clareia(.10,[.6,.85,.9],300);desvia(.012,420)})
   if(Math.random()<.6)part.emite(1,()=>({p:O().clone().add(V(sorteia(2.4),sorteia(-.4,2.2),sorteia(-1.6,3)).multiplyScalar(S)),v:V(sorteia(.4),sorteia(.05,.3),-.35),vida:sorteia(1.2,2.4),tam:sorteia(.006,.018),cor:[.6,.8,.85],tipo:BRILHO,turb:.25}))
  })
  ce.uForca.value=1;ilha.visible=false;for(const f of fitas)f.visible=false;cine.k=0;cine.ativo=false;fx.velocidade?.();fx.esconde(false);amb.penumbra.value=.7;corpo.vira=vira0;corpo.ergue=ergue0;corpo.destaque=null;co.setRGB(0,0,0);cd.set(0,.4,-1).normalize();lamp.apaga();luz2.apaga();for(const s of soms)s.para(900)
  fx.enquadra();escurece(0,1100);await mov.anima(760,k=>ce.uForca.value=1-k,curva.suave);cega.visible=false
 }

 // ---------- defender ----------
 // Devolver ao remetente: cada perdição é engolida por um envelope, o carimbo bate e o correio leva embora.
 fx.devolve=async(vitima,corpo,{p=vitima.pos.clone(),fichas,espolio=fichas.length>1,camera:cam=true,texto=true}={})=>{
  if(!corpo?.vivo||!corpo.tem('defende'))return mapa.defende({p,corpo:null,fichas,cor:OURO,espolio,camera:cam})
  const mal=[2.1,.2,.07],o=mapa.o,n=fichas.length,x=p.x,marca=agenda(),ergue0=corpo.ergue,vira0=corpo.vira,meio=fichas.reduce((s,q)=>s.add(q),V()).divideScalar(n),luz=amb.lampada()
  const fica=cam?mapa.olhar(p.clone().lerp(meio,.42),[.35,2.45,5.3],[0,.85,0],{ms:900,fov:37}):null;vitima.u.uDestaque.value=1;escurece(.76,900)
  const rumo=limita(Math.atan2(meio.x-p.x,Math.max(.3,meio.z-p.z+.8)),-.9,.9);mov.anima(700,k=>{corpo.ergue=mistura(ergue0,.16,k);corpo.vira=mistura(vira0,rumo,k)},curva.suave)
  const lista=fichas.map((q,i)=>{const g=o.ficha('Perdição',alto(q,.05),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...mal);g.u.uAcende.value=.2;const v=o.veia(q,2.6,mal);return {g,v,q:q.clone(),i,p:alto(q,.05),r:new T.Quaternion(),e:0,b:0,giro:sorteia(.12),fora:V()}})
  // Uma perdição aos pés dela puxaria o envelope para cima do corpo: esse paira ao lado.
  for(const d of lista){const a=d.q.x-p.x,b=d.q.z-p.z;if(Math.abs(a)<.85&&b>-.9&&b<1.2)d.fora.set((a<0?-1:1)*.98-a,0,.2)}
  mov.anima(900,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai);corpo.reage('defende',{mesmo:true,passa:.2});const T0=mov.tempo,agora=()=>corpo.clipe==='defende'?corpo.tempo:mov.tempo-T0,q1=new T.Quaternion()
  for(const d of lista)cartas.solta({vida:3.9,face:1,dobra:.15,guia(t,c){c.p.copy(d.p);c.q=d.r;c.e=d.e;c.brilho=d.b;c.dobra=.12+.5*d.b}})
  let selos=null,limpo=null
  await mov.anima(3150,()=>{
   const t=agora();contra(corpo,OURO,.5*liso(t,.5,1.3)*(1-trecho(t,2.3,2.9)));luz.poe(alto(meio,.8),t<1.72?[1,.24,.1]:OURO,4,.4*trecho(t,.5,1.2)*(1-trecho(t,2.5,3)))
   marca('voa',.36,t,()=>toca('papel-voa',{x}));marca('beija',.8,t,()=>toca('papel-abre',{x,v:.6}))
   for(const d of lista){
    const a=.34+d.i*.07,vem=trecho(t,a,a+.56),come=curva.entraSai(trecho(t,1.0+d.i*.03,1.42)),vai=trecho(t,2.12+d.i*.06,2.9+d.i*.06),h=alto(d.q,.95).add(d.fora),s=curva.entraSai(vem)
    // O envelope sai da bolsa, paira sobre a ficha com o verso à mostra e a engole.
    d.p.lerpVectors(corpo.maoE(),h,s);d.p.y+=.7*Math.sin(vem*Math.PI)+.03*Math.sin(t*6+d.i);d.e=(vem>0?1.0:0)*mistura(.2,1,s)*(1+.22*Math.sin(come*Math.PI));d.b=.55*Math.sin(come*Math.PI)+1.2*Math.max(0,1-Math.abs(t-1.74)*7)
    d.r.copy(olha).multiply(q1.setFromEuler(new T.Euler(0,fx.calmo?0:(1-s)*7,d.giro+.05*Math.sin(t*5+d.i))))
    const foge=.12*trecho(t,.6,1);d.g.position.set(d.q.x+.02*Math.sin(t*43)*foge*8,.05+foge*(1-come)+come*.86,d.q.z+.08*come);d.g.scale.setScalar(.46*(1-.86*come));d.g.rotation.set(come*2,t*3*come,0);d.g.u.uAcende.value=.2+1.6*trecho(t,.5,1.1)+come;if(come>=1)d.g.visible=false
    if(come>0&&come<1)part.emite(2,()=>({p:d.g.position.clone().add(naBola(.2)),v:d.p.clone().sub(d.g.position).multiplyScalar(2).add(naBola(.4)),vida:sorteia(.2,.45),tam:sorteia(.014,.05),cor:forte(mal,sorteia(.6,1.6)),tipo:BRILHO}))
    if(t>1.42&&t<1.72)d.p.add(naBola(.018)) // a carta se debate até o carimbo
    if(vai>0){const k=curva.entra(vai);d.p.add(V((d.i-(n-1)/2)*.5*k,4.6*k,-3.2*k));d.e*=1-.55*k;d.r.multiply(q1.setFromAxisAngle(V(0,0,1),fx.calmo?0:k*9));if(vai<1)part.emite(3,()=>({p:d.p.clone().add(naBola(.12)),v:naBola(.3),vida:sorteia(.4,1),tam:sorteia(.014,.05),cor:forte(OURO,sorteia(.8,2.6)),tipo:BRILHO}));else d.e=0}
    if(selos?.[d.i]){const m=selos[d.i];m.position.copy(d.p).add(V(0,0,.03).applyQuaternion(olha));m.quaternion.copy(d.r);m.scale.setScalar(d.e*.92);if(vai>=1)m.visible=false}
   }
   marca('engole',1.05,t,()=>toca('perdicao-engole',{x:meio.x,v:.55,vel:1.25}))
   marca('bate',1.72,t,()=>{toca('carimbo',{x:meio.x,v:1.1});toca('defende-esmaga',{x:meio.x,v:.7});mov.congela(100);mov.sacode(.7);clareia(.09,[1,.8,.5],320);desvia(.010,300);const mao=corpo.maoE().setY(.05);amb.anel(mov,mao,5,forte(OURO,1.1),700);poeira(mao.clone().setY(0),1,1,18)
    selos=lista.map(d=>{const m=carimbo('devolve',d.p.clone(),1,TINTA,false);m.renderOrder=13;mov.anima(700,k=>m.u.uK.value=k,curva.sai);estilhaco(d.p,[1,.3,.1],22,3.4);amb.clarao(mov,d.p,OURO,3.4,520,.6);return m})
    limpo=mov.anima(1000,k=>{for(const d of lista)d.v.u.uCura.value=k})
    if(texto)numero(mov,`−${n} ${n>1?'perdições':'perdição'}`,alto(p,emPe()?2.1:1.5).add(V(emPe()?.3:-.75,0,.3)),'#ffe9b8',emPe()?.8:.9)})
   marca('leva',2.14,t,()=>{toca('correio-leva',{x:meio.x});for(const d of lista.slice(0,3))bate(alto(d.q,.04),1.0,OURO,{som:.0001,fica:700})})
  })
  await limpo;for(const d of lista){d.g.visible=d.v.visible=false;mapa.maos.delete(d.g);d.e=0}for(const m of selos||[])m.visible=false;luz.apaga();contra(corpo,OURO,0)
  if(espolio){const a=alto(p,.3).add(V(.5,0,.8));toca('moeda',{x});part.emite(14,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:[3.2,2,.7],tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.6,0,.5)),'#ffd98a',.85);await mov.espera(560)}
  escurece(0,900);mov.anima(800,k=>{corpo.ergue=mistura(.16,ergue0,k);corpo.vira=mistura(rumo,vira0,k)},curva.suave);vitima.u.uDestaque.value=0;await fica?.(900)
 }
 return obj
}
