// O que acontece no mapa: defender, perdição, anomalia, pista, terror e as oito fichas do mito.
// Nada aqui conhece regra. Quem chama diz os lugares, em unidades dos efeitos, e recebe avisos no instante certo.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA,PETALA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'
import {criarObjetosDoMapa} from './objetos5.js'

const VOLTA=Math.PI*2,FENDA=2.5
export const TONS={perdicao:[2.1,.2,.07],anomalia:[1.05,.28,1.75],portal:[.2,.62,2.2],pista:[.4,1.6,.5],terror:[2,.75,.16],monstro:[1.05,.22,1.35],acerto:[2.1,.1,.16],ouro:[1.6,1.02,.36],branco:[.8,.85,.8]}

export async function criarMapa({fx,mov,part,amb,magia,sol,cena,comum,camera,lente,numero,imagem,foto}){
 const {V,naBola,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,olha}=fx.pecas
 const o=await criarObjetosDoMapa(cena,comum,imagem),pen=amb.penumbra
 // Onda de choque na imagem, a partir de um ponto do mapa.
 const choque=(p,forca=.05,ms=620)=>{if(fx.calmo)return;const w=lente.uOnda.value,q=fx.tela(p);mov.anima(ms,k=>w.set(q.x,q.y,k*.95,forca*(1-k)**1.5),curva.sai)}
 const emPe=()=>camera.aspect<1,alto=(p,y)=>p.clone().setY(p.y+y)
 const lampejo=(p,cor,alcance=4,ms=600,f=1)=>amb.clarao(mov,p,cor,alcance,ms,f)
 const brasas=(p,cor,n,{r=.3,sobe=1.2,lado=.7,vida=1,tam=.035}={})=>part.emite(n,()=>({p:p.clone().add(V(sorteia(r),sorteia(0,.12),sorteia(r))),v:V(sorteia(lado),sorteia(.25,1)*sobe,sorteia(lado)),vida:sorteia(.45,1)*vida,tam:sorteia(.35,1)*tam,cor:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.35}))
 const fumaca=(p,cor,n,{r=.4,sobe=.8,tam=.5,vida=1.6}={})=>part.emite(n,()=>({p:p.clone().add(V(sorteia(r),sorteia(0,.3),sorteia(r))),v:V(sorteia(.5),sorteia(.3,1)*sobe,sorteia(.5)),vida:sorteia(.6,1)*vida,tam:sorteia(.5,1)*tam,cor,tipo:FUMACA,ar:1.4,turb:.2}))

 // ---------- câmera ----------
 // emenda: há outro efeito logo em seguida, então a vista não volta para longe entre os dois.
 const api={emenda:false}
 // pos e alvo contam a partir de p.
 function olhar(p,pos,alvo,{k=1,ms=900,fov=38}={}){
  // Com movimento reduzido a câmera não viaja: corta direto para o lugar e corta de volta.
  if(fx.calmo)ms=1
  const c=fx.cine,de=c.k,vez=c.vez=(c.vez||0)+1,p0=c.pos.clone(),a0=c.alvo.clone(),f0=c.fov,fim=p.clone().add(V(...pos).multiplyScalar(emPe()?1.45:1)),mira=p.clone().add(V(...alvo));c.rola=0
  // Se a câmera ainda está em outro efeito, ela viaja direto de um para o outro.
  mov.anima(ms,q=>{if(c.vez!==vez)return;c.k=mistura(de,k,q);const e=de>.01?q:1;c.pos.lerpVectors(p0,fim,e);c.alvo.lerpVectors(a0,mira,e);c.fov=mistura(f0,fov,e)},curva.entraSai)
  return (volta=850)=>{if(api.emenda)return Promise.resolve();const a=c.k;if(c.vez!==vez)return Promise.resolve();return mov.anima(fx.calmo?1:volta,q=>{if(c.vez===vez)c.k=a*(1-q)},curva.entraSai)}
 }
 const deVizinhanca=(p,ms)=>olhar(p,[0,6.7,7.6],[0,.2,-.25],{ms}),deEspaco=(p,ms)=>olhar(p,[.5,3.6,4.9],[0,.35,0],{ms})
 const escurece=(f,ms=600)=>aparece(pen,pen.value,f,ms,curva.suave)

 // ---------- fichas no mapa ----------
 const maos=new Set()
 // Solta uma ficha do alto e a deixa no lugar até recolhe().
 async function pousa(arte,p,{tam=.46,cor=TONS.perdicao,de=2.6,som='ficha-pousa',ms=300}={}){
  const g=o.ficha(arte,alto(p,de),tam),x=g.u;maos.add(g);x.uCor.value.setRGB(...cor);x.uAcende.value=1.6
  const giro=fx.calmo?0:sorteia(1.2);await mov.anima(ms,(_,k)=>{g.position.y=p.y+.05+de*(1-k*k);g.rotation.set(giro*(1-k),giro*2*(1-k),0)})
  g.rotation.set(0,0,0);toca(som,{x:p.x});poeira(p.clone().setY(0),.9,.9,12);aparece(x.uAcende,1.6,.12,900);return g
 }
 const recolhe=()=>{for(const g of maos)g.visible=false;maos.clear()}

 // ---------- fendas que ficam ----------
 // Enquanto a anomalia está no mapa, um rasgo lento continua aberto embaixo da ficha.
 const fixas=new Map()
 function abertas(lista){
  const quem=new Set(lista.map(a=>a.id))
  for(const [id,f] of fixas)if(!quem.has(id)){f.removeFromParent();fixas.delete(id)}
  for(const {id,p} of lista){
   let f=fixas.get(id);if(!f){f=o.novaFenda();f.rotation.x=-Math.PI/2;f.renderOrder=6;f.u.uCor.value.setRGB(...TONS.anomalia);f.u.uFundo.value.setRGB(.012,.002,.03);f.u.uSemente.value=fixas.size%9;fixas.set(id,f)}
   f.position.copy(p).setY(.05);f.scale.set(FENDA,FENDA,1);f.visible=true
  }
 }
 function passo(){for(const f of fixas.values()){f.u.uAbre.value=.86+(fx.calmo?0:.05*Math.sin(mov.tempo*1.7));f.u.uGira.value=mov.tempo*.12;f.u.uForca.value=.8}}

 // ---------- a ficha do mito ----------
 // Sai do repositório, gira diante da câmera e mostra a face. Devolve como mandá-la para o mapa.
 async function sorteio(i,cor,{fica=420,brilho=.42}={}){
  const m=o.moeda,x=m.u,D=4.2,na=(px,py,d=D)=>fx.diante(d,px,py),face=()=>olha.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)))
  m.arte('mito-'+i);x.uCor.value.setRGB(...cor);x.uAcende.value=0;x.uSome.value=0;x.uGasto.value=0;x.uFolga.value=i===8?.95:1;m.visible=true
  const tam=emPe()?.42:.62,eixo=new T.Quaternion(),lado=V(0,0,1);toca('mito-tira')
  const pose=(px,py,e,g)=>{m.position.copy(na(px,py));m.quaternion.copy(face()).multiply(eixo.setFromAxisAngle(lado,g));m.scale.setScalar(tam*e)}
  escurece(.62,500)
  const fio=ritmo(16,()=>part.emite(2,()=>({p:m.position.clone().add(naBola(tam*.8)),v:naBola(.35),vida:sorteia(.3,.8),tam:sorteia(.01,.03),cor:forte(cor,sorteia(.5,1.6)),tipo:BRILHO})))
  await mov.anima(fx.calmo?420:760,(k,t)=>{pose(mistura(.25,0,k),mistura(-1.35,.06,k)+Math.sin(t*Math.PI)*.12,mistura(.55,1,k),fx.calmo?0:VOLTA*2.5*(1-curva.sai(t))+Math.PI*0);fio()},curva.sai)
  toca('mito-vira',{v:.9});mov.sacode(.12);lampejo(m.position.clone().addScaledVector(V(0,0,1).applyQuaternion(olha),.8),cor,3,600,.3)
  part.emite(26,()=>{const a=sorteia(Math.PI),d=V(Math.cos(a),Math.sin(a),0).applyQuaternion(olha);return {p:m.position.clone().addScaledVector(d,tam*.95),v:d.multiplyScalar(sorteia(.6,2.2)),vida:sorteia(.3,.7),tam:sorteia(.01,.028),cor:forte(cor,sorteia(.8,2.4)),tipo:FAISCA,ar:2}})
  await mov.anima(fica,(_,k)=>{x.uAcende.value=brilho*Math.sin(Math.min(1,k*1.35)*Math.PI*.66);pose(0,.06,1+.05*Math.sin(k*Math.PI),0)})
  return {m,x,pose,
   // Voa até um ponto do mapa enquanto a câmera se aproxima.
   vai(ate,ms=620,{e1=.45,arco=1.4,voltas=2,cada}={}){
    const p0=m.position.clone(),q0=m.quaternion.clone(),e0=m.scale.x,rumo=new T.Quaternion(),gira=new T.Quaternion(),cima=V(1,0,0)
    toca('mito-voa',{x:ate.x});return mov.anima(ms,(k,t)=>{m.position.lerpVectors(p0,ate,k);m.position.y+=Math.sin(t*Math.PI)*arco;m.quaternion.slerpQuaternions(q0,rumo,k);if(!fx.calmo)m.quaternion.multiply(gira.setFromAxisAngle(cima,VOLTA*voltas*t));m.scale.setScalar(mistura(e0,e1,k));fio();cada?.(k,t)},curva.entraSai)
   },
   async queima(ms=420){await mov.anima(ms,k=>x.uSome.value=k);m.visible=false},some(){m.visible=false}
  }
 }

 // ---------- perdição ----------
 // Um risco vermelho cai, os espinhos rompem o chão e a ficha fica no lugar deles.
 async function cai(p,{de=alto(p,6.5).add(V(1.2,0,-2.2)),forca=1,marca=true,ms=430,aoTocar}={}){
  const cor=TONS.perdicao,q=V(),via=new T.QuadraticBezierCurve3(de.clone(),de.clone().lerp(p,.45).add(V(0,1.2,0)),p.clone()),orbe=amb.orbes.pega(de,.9,forte(cor,.8),1)
  toca('perdicao-voa',{x:p.x,v:.7*forca});const cauda=ritmo(7,()=>part.emite(4,()=>({p:q.clone().add(naBola(.08)),v:naBola(.45),vida:sorteia(.25,.75),tam:sorteia(.03,.1),cor:forte(cor,sorteia(.5,1.5)),tipo:BRILHO})))
  await mov.anima(ms,k=>{via.getPoint(k,q);orbe.position.copy(q);orbe.quaternion.copy(olha);cauda()},curva.entra);orbe.visible=false
  toca('perdicao-cai',{x:p.x,v:.9*forca});mov.sacode(.32*forca);aoTocar?.()
  lampejo(alto(p,.7),[1,.16,.06],3.6,700,1.1*forca);amb.anel(mov,p,3.4,forte(cor,.6),560);estilhaco(alto(p,.1),[1,.2,.08],20,3.6);fumaca(p,[.05,.015,.012],7,{r:.5,tam:.6})
  const v=o.veia(p,3.5,cor),e=o.espinho(p,1.05,cor);toca('espinhos',{x:p.x,v:.8*forca,atraso:.04})
  mov.anima(1500,k=>v.u.uRaio.value=k*.9,curva.sai5);mov.anima(300,k=>e.u.uCresce.value=k,curva.passa)
  await mov.espera(460)
  const g=marca?pousa('Perdição',p,{de:.02,ms:60,som:'ficha-pousa'}):null;if(g)g.then(m=>mov.anima(340,k=>{m.position.y=p.y+mistura(-.12,.05,k);m.scale.setScalar(mistura(.2,.46,k))},curva.passa))
  await mov.anima(420,k=>{e.u.uCurva.value=k*1.2;e.u.uCresce.value=1-k},curva.entra);e.visible=false
  mov.anima(1500,k=>v.u.uForca.value=1-k,curva.suave).then(()=>v.visible=false)
 }
 // Com anomalia aberta a perdição não pousa: a fenda a engole e ela aparece na folha do cenário.
 async function engolida(p,folha){
  const cor=TONS.perdicao,q=V(),de=alto(p,6).add(V(1.4,0,-1.8)),orbe=amb.orbes.pega(de,.9,forte(cor,.8),1),f=o.fenda(alto(p,.09),3.2,TONS.anomalia,{fundo:[.03,.004,.05]})
  toca('perdicao-voa',{x:p.x});aparece(f.u.uAbre,0,.8,380,curva.passa)
  await mov.anima(620,(k,t)=>{const a=t*VOLTA*1.4,r=1.5*(1-k);q.lerpVectors(de,p,k).add(V(Math.cos(a)*r,0,Math.sin(a)*r));orbe.position.copy(q);orbe.quaternion.copy(olha);orbe.scale.setScalar(.9-.6*k);brasas(q,cor,1,{r:.06,sobe:.2})},curva.entra)
  toca('perdicao-engole',{x:p.x});mov.sacode(.4);lampejo(alto(p,.7),[.8,.2,1],4,600,1.1);amb.anel(mov,p,4,forte(TONS.anomalia,.8),520);aparece(f.u.uAbre,.8,1.05,140).then(()=>mov.anima(480,k=>f.u.uAbre.value=1.05*(1-k),curva.entra)).then(()=>f.visible=false)
  if(folha){
   const ini=alto(p,.4),fim=alto(folha,.3),via=new T.QuadraticBezierCurve3(ini,ini.clone().lerp(fim,.5).add(V(0,3.4,0)),fim);orbe.scale.setScalar(.7)
   await mov.anima(700,k=>{via.getPoint(k,q);orbe.position.copy(q);orbe.quaternion.copy(olha);brasas(q,cor,2,{r:.08,sobe:.2})},curva.entraSai)
   toca('perdicao-cai',{x:folha.x,v:.8});lampejo(fim,[1,.16,.06],3,600,1);amb.anel(mov,folha,2.6,forte(cor,.7),520);estilhaco(fim,[1,.2,.08],18,3);numero(mov,'+1 perdição',alto(folha,.5),'#ff6a4c',1)
  }
  orbe.visible=false
 }
 // Uma ou mais perdições caem, uma depois da outra.
 async function perdicoes(ps,{centro=media(ps),camera:cam=true}={}){
  const volta=cam?(ps.length>1?deVizinhanca(centro):deEspaco(centro)):null;escurece(.5)
  await mov.espera(cam&&!fx.calmo?430:80);await Promise.all(ps.map((p,i)=>mov.espera(i*170).then(()=>cai(p))));await mov.espera(200)
  escurece(0,800);await volta?.()
 }
 const media=ps=>ps.reduce((a,p)=>a.add(p),V()).divideScalar(ps.length||1)

 // ---------- anomalia ----------
 // O chão se quebra em placas, o rasgo abre aos trancos e a ficha cai lá dentro.
 async function anomaliaNasce(p){
  const cor=TONS.anomalia,volta=olhar(p,[.3,5.2,6.6],[0,.7,-.1],{ms:1000}),c=o.cacos[0],cu=c.u,f=o.fenda(alto(p,.05),5.6,cor,{fundo:[.012,.002,.03]})
  o.chao(foto?.(p,8),8);escurece(.8,900);c.position.copy(p);c.scale.setScalar(1);c.visible=true;cu.uCor.value.setRGB(...cor);cu.uAbre.value=cu.uGira.value=cu.uSolta.value=0;cu.uForca.value=1
  toca('anomalia-treme',{x:p.x});const v=o.veia(p,6,cor);mov.anima(1300,k=>v.u.uRaio.value=k*.8,curva.suave)
  const sobe=ritmo(26,()=>brasas(p,cor,3,{r:2,sobe:1.6,lado:.2,vida:1.3}));await mov.anima(900,(_,k)=>{cu.uAbre.value=.10+.05*Math.sin(k*40)*k;sobe();if(!fx.calmo)mov.tremor=Math.max(mov.tremor,k*.35)})
  // Três trancos: cada um rasga mais.
  let antes=0;for(const [ate,ms,s] of [[.24,130,.35],[.5,150,.55],[1,420,1]]){
   toca(ate<1?'fenda-rasga':'fenda-abre',{x:p.x,v:.6+.4*s,vel:1.25-.25*s});mov.sacode(.35+.5*s);lampejo(alto(p,1),[.62,.2,1],6*s+2,ate<1?320:1100,.9+.5*s);desvia(.02*s,360)
   const d=antes;antes=ate;await mov.anima(ms,k=>{f.u.uAbre.value=mistura(d,ate,k);cu.uAbre.value=Math.max(cu.uAbre.value,mistura(d,ate,k))},ate<1?curva.sai:curva.passa);if(ate<1)await mov.espera(ate<.3?210:260)
  }
  clareia(.16,[.6,.3,1],380);choque(alto(p,.4),.07,800);mov.congela(70);amb.anel(mov,p,9,cor,900);estilhaco(alto(p,.2),[.6,.2,1],60,6);fumaca(p,[.03,.012,.045],16,{r:1.6,tam:1,sobe:1.6,vida:2.2});part.emite(50,()=>{const a=sorteia(Math.PI);return {p:p.clone().add(V(Math.cos(a)*.6,.1,Math.sin(a)*.6)),v:V(Math.cos(a)*sorteia(.5,2.5),sorteia(2,6),Math.sin(a)*sorteia(.5,2.5)),vida:sorteia(.7,1.8),tam:sorteia(.02,.06),cor:[.02,.008,.03],tipo:CINZA,g:-2.5}})
  if(!fx.calmo){lente.uMexe.value=1;lente.uCentro.value.copy(fx.tela(alto(p,.3)));mov.anima(1700,k=>lente.uHorror.value=.55*Math.sin(k*Math.PI),curva.linear)}
  const luz=amb.lampada(),puxa=ritmo(12,()=>part.emite(4,()=>{const a=sorteia(Math.PI),r=sorteia(1.8,3),d=V(Math.cos(a)*r,sorteia(.1,1.2),Math.sin(a)*r);return {p:p.clone().add(d),v:d.clone().multiplyScalar(-1.5).add(V(-Math.sin(a)*1.6,0,Math.cos(a)*1.6)),vida:.62,tam:sorteia(.015,.05),cor:forte(cor,sorteia(.7,2)),tipo:FAISCA}}))
  const g=mov.espera(650).then(()=>pousa('Anomalia',alto(p,.02),{tam:.6,cor,de:3.4,ms:420,som:'anomalia-ficha'}).then(q=>{mov.sacode(.3);amb.anel(mov,p,4,forte(cor,.9),500);return q}))
  await mov.anima(1700,(_,k)=>{cu.uGira.value=curva.suave(k)*2.4;f.u.uGira.value=k*1.6;puxa();luz.poe(alto(p,1.1),[.6,.2,1],5,.55*Math.sin(Math.min(1,k*1.4)*Math.PI*.7+.2)*(1-k*.3))});await g
  // As placas voltam ao chão; o rasgo encolhe até o tamanho com que fica na vizinhança.
  toca('cacos-volta',{x:p.x,v:.7});luz.apaga();escurece(0,900)
  mov.anima(900,k=>v.u.uForca.value=1-k).then(()=>v.visible=false)
  await Promise.all([mov.anima(760,k=>{cu.uAbre.value=1-k},curva.entraSai).then(()=>c.visible=false),mov.anima(760,k=>f.scale.setScalar(mistura(5.6,FENDA,k)),curva.entraSai),mov.espera(200).then(()=>volta(950))])
  maos.add(f)
 }
 // Sem perdição por perto a fenda perde a força: as placas voltam, costuras de luz a fecham e a vizinhança respira.
 async function anomaliaSome(p){
  const cor=TONS.anomalia,ouro=TONS.ouro,volta=olhar(p,[-.3,4.8,6.4],[0,.6,-.1],{ms:850}),c=o.cacos[0],cu=c.u,f=o.fenda(alto(p,.05),FENDA,cor,{fundo:[.012,.002,.03]}),g=o.ficha('Anomalia',alto(p,.07),.6);maos.add(g);g.u.uCor.value.setRGB(...cor)
  o.chao(foto?.(p,8),8);escurece(.66,700);f.u.uAbre.value=.86;c.position.copy(p);c.scale.setScalar(1);c.visible=true;cu.uCor.value.setRGB(...cor);cu.uForca.value=1;cu.uSolta.value=0;cu.uGira.value=2
  toca('fenda-geme',{x:p.x});const luz=amb.lampada()
  await mov.anima(760,k=>{cu.uAbre.value=.8*k;f.u.uAbre.value=.86+.14*k;f.scale.setScalar(mistura(FENDA,4.4,k));f.u.uGira.value=k;g.position.y=.07+1.05*k;g.rotation.set(.35*k,k*3,0);g.u.uAcende.value=k*1.4;luz.poe(alto(p,1),[.6,.2,1],4.4,.5*k)},curva.suave)
  // As costuras: oito fios de ouro cruzam o rasgo e apertam.
  toca('costura',{x:p.x});const selo=amb.runas.pega(alto(p,.09),5.4,forte(ouro,.9),0),s=selo.material.uniforms;s.uAbre.value=0
  for(let i=0;i<8;i++){const a=i/8*Math.PI+.2,d=V(Math.cos(a),0,Math.sin(a)).multiplyScalar(2.1);mov.espera(i*62).then(()=>{part.emite(20,j=>({p:p.clone().addScaledVector(d,1-j/9.5).add(V(0,.16+.35*Math.sin(j/19*Math.PI),0)),v:V(0,.12,0),vida:sorteia(.55,.95),tam:sorteia(.03,.06),cor:forte(ouro,sorteia(1.4,2.6)),tipo:BRILHO,atraso:j*.007}));toca('ponto',{x:p.x+d.x,vel:.9+i*.05,v:.7})})}
  await mov.anima(760,(k,t)=>{s.uAbre.value=k*1.1;s.uForca.value=1.2*k;selo.rotation.z=-t*.9;cu.uGira.value=2-3*k;f.u.uAbre.value=1-.25*k-.03*Math.sin(t*60)},curva.suave)
  toca('fenda-fecha',{x:p.x});await mov.anima(430,k=>{cu.uAbre.value=.8*(1-k);cu.uGira.value=-1-2*k;f.u.uAbre.value=.75*(1-k);f.u.uGira.value=1+k*3;g.position.y=mistura(1.12,.5,k);g.scale.setScalar(.6*(1-.55*k));g.u.uAcende.value=1.4+2*k;luz.poe(alto(p,.8),[1,.66,.4],5,.5+.7*k);selo.scale.setScalar(5.4*(1-.55*k))},curva.entra)
  f.visible=c.visible=false
  toca('anomalia-some',{x:p.x});mov.sacode(.6);mov.congela(80);clareia(.18,[1,.84,.55],460);choque(alto(p,.4),.055,900);lampejo(alto(p,1.2),[1,.7,.34],8,1500,1.5);amb.anel(mov,p,11,forte(ouro,1.1),1100);mov.espera(150).then(()=>amb.anel(mov,p,8,forte(ouro,.7),900))
  estilhaco(alto(p,.5),[.7,.25,1],46,5.5,{g:-4});g.u.uCor.value.setRGB(...ouro);mov.anima(560,k=>{g.u.uSome.value=k;g.position.y=.5+k*.9}).then(()=>{g.visible=false;maos.delete(g)})
  mov.anima(900,k=>{s.uForca.value=1.2*(1-k);selo.scale.setScalar(mistura(2.4,6.5,k))},curva.sai).then(()=>selo.visible=false)
  part.emite(90,()=>{const a=sorteia(Math.PI),r=sorteia(0,3.4);return {p:p.clone().add(V(Math.cos(a)*r,sorteia(0,.3),Math.sin(a)*r)),v:V(sorteia(.2),sorteia(.4,1.5),sorteia(.2)),vida:sorteia(1,2.4),tam:sorteia(.014,.045),cor:forte(ouro,sorteia(.7,2)),tipo:BRILHO,turb:.4,atraso:r*.09}})
  escurece(0,900);await mov.espera(780);luz.apaga();await volta(900)
 }

 // ---------- pista ----------
 // Um facho de lanterna varre a rua, segue as pegadas e para onde está a pista.
 async function pistaNasce(p,{facho:ini}={}){
  const cor=TONS.pista,volta=olhar(p,[.2,4.6,5.8],[0,.25,0],{ms:850}),b=o.facho,l=o.luzChao,tem=(k,m)=>{const q=V(p.x+2.3*Math.cos(k*4.6+2.4)*(1-k),0,p.z+1.7*Math.sin(k*5.4+2.2)*(1-k));return q}
  escurece(.62,600);for(const m of [b,l]){m.u.uCor.value.setRGB(...forte(cor,.8));m.u.uForca.value=0;m.visible=true};toca('facho',{x:p.x});const luz=amb.lampada()
  const pontos=Array.from({length:9},(_,i)=>tem(.12+i*.098)),lado=V()
  o.pegadas.forEach((m,i)=>{const a=pontos[i],q=tem(.15+i*.098),d=q.sub(a).setY(0);if(d.lengthSq()<1e-5)d.set(0,0,-1);const r=Math.atan2(-d.x,-d.z);lado.set(Math.cos(r),0,-Math.sin(r)).multiplyScalar(i%2?.1:-.1);m.position.copy(a).add(lado).setY(.03);m.rotation.set(-Math.PI/2,r,0);m.scale.set(.36,.36,1);m.u.uCor.value.setRGB(...cor);m.u.uForca.value=0;m.visible=true})
  const topo=alto(p,7).add(V(-1.6,0,-2.4)),dir=V(),q=new T.Quaternion(),baixo=V(0,-1,0);let passo=0
  const aponta=(c,f,larg)=>{dir.copy(c).sub(topo);const n=dir.length();b.position.copy(topo);b.quaternion.copy(q.setFromUnitVectors(baixo,dir.normalize()));b.scale.set(larg,n,larg);b.u.uForca.value=f;l.position.copy(c).setY(.022);l.scale.set(larg*2.2,larg*2.2,1);l.u.uForca.value=f;luz.poe(alto(c,.8),[.35,1,.45],2.6,.35*f)}
  await mov.anima(1500,(_,k)=>{const e=curva.suave(k);aponta(tem(e),Math.min(1,k*6),.78);while(passo<9&&e>.10+passo*.098){const m=o.pegadas[passo++];toca('pegada',{x:m.position.x,v:.7});mov.anima(240,j=>m.u.uForca.value=1.1*j)}})
  await mov.anima(260,k=>aponta(p,1-k*.2,mistura(.78,.62,k)))
  toca('pista',{x:p.x});const g=await pousa('Pista',p,{cor,de:.02,ms:40,som:'ficha-pousa'}),x=g.u;amb.anel(mov,p,3.6,forte(cor,.9),620);lampejo(alto(p,.9),[.4,1,.45],3,700,.8);brasas(p,cor,36,{r:.5,sobe:2.4,lado:1})
  await mov.anima(640,(_,k)=>{g.position.y=.05+.95*Math.sin(k*Math.PI);g.rotation.x=fx.calmo?0:VOLTA*2*curva.entraSai(k);g.scale.setScalar(.46*(1+.35*Math.sin(k*Math.PI)));x.uAcende.value=1.6*(1-k*.8);aponta(p,.8,.62)});g.rotation.set(0,0,0);toca('ficha-pousa',{x:p.x})
  await mov.espera(200);escurece(0,800);const some=mov.anima(520,k=>{aponta(p,.8*(1-k),.62);for(const m of o.pegadas)m.u.uForca.value=1.1*(1-k)});await Promise.all([some,volta()])
  b.visible=l.visible=false;luz.apaga();for(const m of o.pegadas)m.visible=false
 }

 // ---------- defender ----------
 // fichas: onde está cada perdição removida. corpo: o investigador em 3D, se houver; com o clipe próprio ele arranca a perdição da terra.
 // laco(k): deixa uma carta participar do aperto. Devolve quando a terra está limpa.
 async function defende({p,corpo,fichas,cor=corpo?.dados.magia?forte(corpo.dados.magia,1.25):TONS.ouro,espolio=fichas.length>1,camera:cam=true,laco,aoEsmagar,texto=true}){
  const mal=TONS.perdicao,proprio=!!corpo?.vivo&&!!corpo.tem?.('defende'),perto=media(fichas),frente=perto.clone().sub(p).setY(0);if(frente.lengthSq()<.01)frente.set(.5,0,.8);frente.normalize()
  const volta=cam?olhar(p.clone().lerp(perto,.35),[.55,2.9,5.5],[0,.98,0],{ms:900,fov:36}):null;escurece(.7,900)
  const lista=fichas.map((q,i)=>{const g=o.ficha('Perdição',alto(q,.05),.46);maos.add(g);g.u.uCor.value.setRGB(...mal);g.u.uAcende.value=.2;const v=o.veia(q,2.6,mal);return {g,v,f:o.fios[i%o.fios.length],q:q.clone()}})
  mov.anima(900,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai)
  const meio=()=>proprio||corpo?.vivo?corpo.maoD().lerp(corpo.maoE(),.5):alto(p,1.25).addScaledVector(frente,.3)
  const dura=proprio?corpo.reage('defende',{mesmo:true}):0;if(!proprio)corpo?.reage('conjura')
  const ate=s=>mov.espera(Math.max(1,s*1000)),luz=amb.lampada()
  await ate(proprio?.93:.7)
  // A mão bate no chão e o selo se abre.
  const mao=proprio?corpo.maoD().setY(.03):p.clone().setY(.03),selo=amb.runas.pega(alto(p,.05),5.2,cor,0),s=selo.material.uniforms,estrela=magia.estrela,e=estrela.material.uniforms;s.uAbre.value=0
  toca('defende-mao',{x:p.x});mov.sacode(.5);mov.congela(50);lampejo(alto(mao,.5),cor,4,700,.5);amb.anel(mov,mao,5.5,cor,700);poeira(mao.clone().setY(0),1,1,22);estilhaco(alto(mao,.05),cor,26,3.6)
  estrela.visible=true;estrela.position.copy(p).setY(.045);estrela.rotation.set(-Math.PI/2,0,0);estrela.scale.set(2.9,2.9,1);e.uCor.value.setRGB(...cor);e.uAbre.value=0;e.uForca.value=0
  const sobe=ritmo(22,()=>part.emite(2,()=>{const a=sorteia(Math.PI),r=sorteia(.6,2.4);return {p:p.clone().add(V(Math.cos(a)*r,.05,Math.sin(a)*r)),v:V(0,sorteia(.5,1.6),0),vida:sorteia(.5,1.2),tam:sorteia(.012,.035),cor:forte(cor,sorteia(.6,1.8)),tipo:BRILHO}}))
  await mov.anima(proprio?620:420,k=>{s.uAbre.value=1.1*k;s.uForca.value=.95*k;e.uAbre.value=k;e.uForca.value=.32*k;sobe();for(const d of lista){d.g.u.uAcende.value=.2+1.1*k;d.g.position.y=.05+.05*k*Math.abs(Math.sin(mov.tempo*24+d.q.x));}},curva.suave)
  // Os fios saem da terra e são puxados pelas mãos.
  toca('defende-puxa',{x:p.x});const orbe=amb.orbes.pega(meio(),.1,forte(mal,.75),0),T0=proprio?1.72:1.35
  for(const d of lista){d.f.visible=true;d.f.u.uCor.value.setRGB(...mal);d.f.u.uForca.value=0;d.f.u.uCorre.value=0;d.f.u.uSolto.value=.42;d.de=d.g.position.clone()}
  await mov.anima(T0*1000,(_,k)=>{
   const m=meio(),puxa=curva.entraSai(limita((k-.18)/.82));sobe();laco?.(k,m,lista)
   lista.forEach((d,i)=>{const a=i*2.4+k*7,r=.5*(1-puxa)+.05;d.g.position.lerpVectors(d.de,m,puxa).add(V(Math.cos(a)*r*Math.sin(k*3.14),.25*Math.sin(puxa*Math.PI),Math.sin(a)*r*Math.sin(k*3.14)));d.g.rotation.set(k*k*9+i,k*5,k*k*6);d.g.scale.setScalar(.46*(1-.72*puxa));d.g.u.uAcende.value=1.3+puxa*2
    d.f.u.uA.value.copy(d.q).setY(.04);d.f.u.uB.value.copy(m);d.f.u.uCorre.value=limita(k*5);d.f.u.uForca.value=limita(k*6);d.f.u.uSolto.value=.42*(1-puxa*.75)
    if(Math.random()<.4)brasas(d.g.position,mal,1,{r:.1,sobe:.4,lado:.3})})
   orbe.position.copy(m);orbe.quaternion.copy(olha);orbe.scale.setScalar(.1+.95*puxa);orbe.material.uniforms.uForca.value=puxa;luz.poe(m,[1,.2,.1],3.2,.4*puxa);e.uForca.value=.32+.12*Math.sin(mov.tempo*12);if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.32*puxa)
   if(corpo)corpo.u.uContra.value.setRGB(.55*puxa,.09*puxa,.04*puxa)
  })
  // Um instante de resistência, e a perdição se parte entre as mãos.
  const m0=meio();for(const d of lista)d.g.visible=false
  toca('defende-esmaga',{x:p.x});await mov.anima(130,k=>{orbe.scale.setScalar(1.05*(1-k*.75));orbe.position.copy(meio());laco?.(1+k,meio(),lista)},curva.entra);orbe.visible=false
  aoEsmagar?.();mov.congela(110);mov.sacode(.8);clareia(.09,forte(cor,.8),360);choque(m0,.065,850);desvia(.012,300);lampejo(m0,cor,6,900,.5);estilhaco(m0,[1,.18,.08],50,5.5);estilhaco(m0,cor,46,6,{g:-3});fumaca(m0.clone().add(V(0,.2,-.7)),[.05,.012,.012],10,{r:.5,tam:.7,sobe:1.8})
  if(corpo)mov.anima(900,k=>corpo.u.uContra.value.setRGB(...forte(cor,.5*(1-k))))
  mov.anima(260,k=>{for(const d of lista){d.f.u.uForca.value=1-k}}).then(()=>{for(const d of lista)d.f.visible=false})
  toca('defende-luz',{x:p.x});amb.anel(mov,p,9,cor,950);mov.espera(130).then(()=>amb.anel(mov,p,6.5,forte(cor,.6),800))
  mov.anima(900,k=>{for(const d of lista)d.v.u.uCura.value=k;s.uForca.value=.95*(1-k);selo.scale.setScalar(5.2+2.2*k);e.uForca.value=1.1*(1-k)}).then(()=>{selo.visible=estrela.visible=false;for(const d of lista)d.v.visible=false;estrela.rotation.set(0,0,0)})
  part.emite(70,()=>{const a=sorteia(Math.PI),r=sorteia(.2,2.8);return {p:p.clone().add(V(Math.cos(a)*r,sorteia(0,.4),Math.sin(a)*r)),v:V(sorteia(.25),sorteia(.5,1.8),sorteia(.25)),vida:sorteia(.9,2.1),tam:sorteia(.014,.045),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.4,atraso:r*.06}})
  if(texto)numero(mov,`−${fichas.length} ${fichas.length>1?'perdições':'perdição'}`,alto(p,emPe()?2.25:1.55).add(V(emPe()?.3:1.75,0,.2)),'#d8ffe2',emPe()?.9:1.05)
  mov.anima(700,(_,k)=>luz.poe(alto(p,1.3),cor,5,.4*(1-k))).then(()=>luz.apaga())
  for(const d of lista)maos.delete(d.g)
  await mov.espera(560)
  // Duas perdições ou mais rendem um espólio.
  if(espolio){const a=alto(p,.3).addScaledVector(frente,.8);toca('moeda',{x:p.x});for(let i=0;i<14;i++)part.emite(1,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:forte(TONS.ouro,2),tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.75,0,.5)),'#ffd98a',.85)}
  await mov.espera(espolio?620:300);escurece(0,900);await volta?.(900);corpo?.u.uContra.value.setRGB(0,0,0)
 }

 // ---------- fichas do mito ----------
 const mito=[]
 // 0 · Espalhe a Perdição
 mito[0]=async({alvos=[],desviadas=[],folha,semMapa}={})=>{
  const s=await sorteio(0,TONS.perdicao),alvo=alvos[0]||desviadas[0];if(!alvo||semMapa){await s.queima();return escurece(0)}
  // A ficha racha e o que havia nela sobe para o céu do mapa.
  const c=media(alvos.length?alvos:desviadas),volta=(alvos.length+desviadas.length>1?deVizinhanca:deEspaco)(c,1000)
  toca('mito-parte',{x:c.x});const sai=s.vai(alto(c,4.2),700,{e1:.55,arco:.9});await sai;estilhaco(s.m.position,[1,.2,.08],40,5,{g:-4});lampejo(s.m.position,[1,.2,.08],5,500,1);s.queima(300);await mov.espera(80)
  await Promise.all([...alvos.map((p,i)=>mov.espera(i*190).then(()=>cai(p,{de:alto(c,4.2),ms:360}))),...desviadas.map((p,i)=>mov.espera(i*260).then(()=>engolida(p,folha)))]);await mov.espera(160);escurece(0,800);await volta()
 }
 // 1 · Faça Aparecer um Monstro. A carta, se vier, sobe do poço.
 mito[1]=async({alvo,carta,semFicha}={})=>{
  const cor=TONS.monstro,s=semFicha?null:await sorteio(1,cor);if(!alvo){await s.queima();return escurece(0)}
  const p=alvo,volta=olhar(p,[.3,3.5,6],[0,1.15,0],{ms:1000}),a=o.aparicao,x=a.u;a.vira('monstro');x.uCor.value.setRGB(...forte(cor,.7));x.uK.value=0;x.uForca.value=0;x.uBoca.value=0
  if(s){await s.vai(alto(p,1.2),640,{e1:.4});s.queima(260)}else{escurece(.62,500);await mov.espera(480)};toca('sombra-asas',{x:p.x});mov.sacode(.3);lampejo(alto(p,1.2),cor,5,900,1);estilhaco(alto(p,1.2),cor,30,4)
  a.visible=true;const poco=amb.pocos.pega(alto(p,.03),4.4,forte(cor,.8),1),pu=poco.material.uniforms,luz=amb.lampada();let bate=0
  // A sombra abre as asas sobre o espaço.
  await mov.anima(1050,(_,k)=>{const e=curva.sai(limita(k*1.3));bate=Math.sin(k*9)*.09;a.position.copy(alto(p,1.75+.25*e));a.quaternion.copy(olha);a.scale.set((1.1+2.9*e)*(1+bate),(1.1+2.7*e)*(1-bate*.4),1);x.uK.value=e*.9;x.uForca.value=Math.min(1,k*3);luz.poe(alto(p,1.6),cor,5,.5*e);if(Math.random()<.5)fumaca(alto(p,1.5),[.035,.01,.045],1,{r:1.2,tam:.7})})
  // Mergulha, e o chão vira um poço.
  toca('poco',{x:p.x});const t=amb.tentaculos,tu=t.material.uniforms;t.position.copy(p);t.scale.setScalar(.72);tu.uCresce.value=0;tu.uAperta.value=0
  mov.anima(420,k=>pu.uK.value=k,curva.passa);await mov.anima(380,k=>{a.position.copy(alto(p,2-1.9*k));a.scale.set(4*(1-.7*k),3.8*(1-.55*k),1);x.uForca.value=1-k*.8;x.uK.value=.9-.5*k},curva.entra);a.visible=false
  mov.sacode(.6);amb.anel(mov,p,5.5,cor,700);choque(alto(p,.3),.045,650);brasas(p,cor,50,{r:.8,sobe:4,lado:1.2,vida:1.3});t.visible=true;mov.anima(520,k=>tu.uCresce.value=k,curva.sai)
  toca('monstro-sobe',{x:p.x})
  if(carta){
   const pe=new T.Quaternion(),de=alto(p,-1.7),ate=alto(p,1.42).add(V(0,0,.2));carta.visivel(true);carta.semSombra=true;carta.uAura.uCorAura.value.setRGB(...cor);carta.auraAlvo=.9
   await mov.anima(900,(k,j)=>{carta.pos.lerpVectors(de,ate,k);carta.quat.copy(olha).multiply(pe.setFromEuler(new T.Euler(0,(1-k)*(fx.calmo?0:5),0)));carta.escala=.95;carta.u.uDestaque.value=1;if(Math.random()<.6)brasas(alto(p,.1),cor,2,{r:.7,sobe:2.5})},curva.sai)
   lampejo(alto(p,1.5),cor,4,600,.9);mov.sacode(.25);await mov.espera(720)
   carta.auraAlvo=0;toca('monstro-pousa',{x:p.x});await mov.anima(460,k=>{carta.pos.lerpVectors(ate,alto(p,.55),k);carta.escala=.95-.5*k;tu.uCresce.value=1-k;carta.u.uDissolve.value=limita(k*1.6-.6)},curva.entra);carta.visivel(false)
  }else{await mov.anima(900,()=>brasas(alto(p,.1),cor,1,{r:.8,sobe:2.6}));await mov.anima(420,k=>tu.uCresce.value=1-k,curva.entra)}
  t.visible=false;t.scale.setScalar(1);escurece(0,800);mov.anima(560,k=>{pu.uK.value=1-k;luz.poe(alto(p,1),cor,4,.5*(1-k))},curva.entraSai).then(()=>{poco.visible=false;luz.apaga()});await volta()
 }
 // 2 · Faça Aparecer uma Pista
 mito[2]=async({alvo}={})=>{
  const s=await sorteio(2,TONS.pista);if(!alvo){await s.queima();return escurece(0)}
  s.vai(alto(alvo,6.4).add(V(-1.4,0,-2)),560,{e1:.6,arco:.5}).then(()=>s.queima(240));await mov.espera(420);await pistaNasce(alvo)
 }
 // 3 · Leia uma Manchete: o jornal vem girando, para diante da câmera e queima pelas beiras.
 mito[3]=async({titulo='Extra! Extra!'}={})=>{
  const s=await sorteio(3,TONS.ouro),j=o.jornal,x=j.u,g=new T.Quaternion(),z=V(0,0,1);j.escreve(titulo);x.uSome.value=0;x.uDobra.value=.6;s.queima(260);escurece(.72,300)
  const D=3.1,tam=emPe()?.62:.9,torto=-.07;j.visible=true;toca('jornal-gira')
  await mov.anima(fx.calmo?480:1050,(k,t)=>{j.position.copy(fx.diante(mistura(30,D,k),0,.02));j.quaternion.copy(olha).multiply(g.setFromAxisAngle(z,torto+(fx.calmo?0:VOLTA*4*(1-k))));j.scale.setScalar(tam)},curva.sai)
  toca('jornal-para');mov.sacode(.4);clareia(.07,[1,.95,.8],220);lampejo(fx.diante(D-.8,0,0),[1,.85,.55],3,500,.5)
  part.emite(24,()=>{const a=sorteia(Math.PI),d=V(Math.cos(a),Math.sin(a),0).applyQuaternion(olha);return {p:j.position.clone().addScaledVector(d,tam*.9),v:d.multiplyScalar(sorteia(.8,2.4)),vida:sorteia(.3,.7),tam:sorteia(.02,.05),cor:[.6,.5,.34],tipo:PETALA,ar:2.4}})
  const na=(k)=>{j.position.copy(fx.diante(D,0,.02));j.quaternion.copy(olha).multiply(g.setFromAxisAngle(z,torto+.012*Math.sin(mov.tempo*2)))}
  await mov.anima(200,k=>{na();x.uDobra.value=.6*(1-k);j.scale.setScalar(tam*(1+.05*Math.sin(k*Math.PI)))});await mov.anima(1500,na)
  toca('jornal-queima');escurece(0,900);const cinza=ritmo(10,()=>part.emite(3,()=>({p:j.position.clone().add(V(sorteia(.7),sorteia(.9),.05).multiplyScalar(tam).applyQuaternion(olha)),v:V(sorteia(.4),sorteia(.3,1.3),sorteia(.3)),vida:sorteia(.6,1.4),tam:sorteia(.015,.05),cor:[1.4,.5,.12],tipo:CINZA,turb:.5})))
  await mov.anima(820,(_,k)=>{na();x.uSome.value=k;cinza()});j.visible=false
 }
 // 4 · Explosão de Portais: a ficha vira um portal, ele suga o ar e estoura em cada espaço da vizinhança.
 mito[4]=async({centro,alvos=[],desviadas=[],folha,semFicha}={})=>{
  const cor=TONS.portal,s=semFicha?null:await sorteio(4,cor);if(!centro){await s.queima();return escurece(0)}
  const p=centro,volta=deVizinhanca(p,1000),h=alto(p,1.55);if(s){await s.vai(h,700,{e1:.6,arco:1.2,voltas:3});s.queima(300)}else await mov.espera(500)
  const chao=o.fenda(alto(p,.05),6.4,cor,{fundo:[.0,.012,.05]}),pe=o.fenda(h,3.7,forte(cor,1.1),{deitada:false,fundo:[.0,.02,.07]}),luz=amb.lampada();escurece(.85,500);toca('portal-suga',{x:p.x});mov.sacode(.4);lampejo(h,[.2,.5,1],6,500,1)
  const puxa=ritmo(9,()=>part.emite(6,()=>{const a=sorteia(Math.PI),r=sorteia(2,4),d=V(Math.cos(a)*r,sorteia(-1.3,1.6),Math.sin(a)*r);return {p:h.clone().add(d).setY(Math.max(.05,h.y+d.y)),v:d.clone().multiplyScalar(-1.75).add(V(-Math.sin(a)*2.4,0,Math.cos(a)*2.4)),vida:.55,tam:sorteia(.014,.045),cor:forte(cor,sorteia(.6,2)),tipo:FAISCA}}))
  await mov.anima(1250,(_,k)=>{const e=curva.passa(limita(k*2.2));pe.u.uAbre.value=.62*e+.04*Math.sin(k*70)*k;pe.quaternion.copy(olha);pe.u.uGira.value=k*k*6;chao.u.uAbre.value=.5*curva.sai(k);chao.u.uGira.value=-k*3;puxa();luz.poe(h,[.2,.5,1],7,.35+.5*k);if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.15+.4*k)})
  await mov.anima(170,k=>{pe.u.uAbre.value=.62*(1-k*.75);chao.u.uAbre.value=.5-.25*k},curva.entra)
  // Um silêncio curto, e tudo sai de uma vez.
  toca('portal-explode',{x:p.x});mov.congela(120);mov.sacode(1);clareia(.42,[.45,.7,1],460);choque(h,.1,950);desvia(.022,520);lampejo(h,[.35,.65,1],11,1500,1.9);amb.anel(mov,p,13,forte(cor,1.3),1000);mov.espera(110).then(()=>amb.anel(mov,p,9,cor,800))
  estilhaco(h,[.25,.55,1],110,9.5,{g:-6,tam:.04,vida:1.1});fumaca(alto(p,.6),[.02,.035,.075],22,{r:1.4,tam:1.4,sobe:2.4,vida:2.4});for(let i=0;i<10;i++)sol?.solta('pedra',{p:alto(p,.2),v:V(sorteia(5),sorteia(4,8),sorteia(5)),tam:sorteia(.06,.15),cor:[.09,.1,.13],vida:sorteia(1.4,2.4),gira:14})
  mov.anima(520,k=>{pe.u.uAbre.value=mistura(.16,1.05,k);pe.u.uGira.value=6+k*2;pe.quaternion.copy(olha)},curva.sai5).then(()=>mov.anima(420,k=>{pe.u.uAbre.value=1.05*(1-k);pe.quaternion.copy(olha)},curva.entra)).then(()=>pe.visible=false)
  mov.anima(480,k=>chao.u.uAbre.value=mistura(.25,1,k),curva.sai5)
  await mov.espera(150);const cairam=Promise.all([...alvos.map((q,i)=>mov.espera(i*110).then(()=>cai(q,{de:h,ms:470,forca:.85}))),...desviadas.map((q,i)=>mov.espera(i*240).then(()=>engolida(q,folha)))])
  mov.anima(1500,k=>luz.poe(alto(p,.8),[.2,.5,1],6,.8*(1-k))).then(()=>luz.apaga());await mov.espera(650);toca('portal-fecha',{x:p.x,v:.7});mov.anima(620,k=>{chao.u.uAbre.value=1-k;chao.u.uGira.value=-3-k*3},curva.entraSai).then(()=>chao.visible=false)
  await cairam;await mov.espera(200);escurece(0,850);await volta()
 }
 // 5 · Acerto de Contas: os três ponteiros batem no mapa, contam três horas e a onda passa por tudo o que está em jogo.
 mito[5]=async({centro=V(),marcas=[],raio=11}={})=>{
  const cor=TONS.acerto,s=await sorteio(5,cor),m=o.ponteiros,x=m.u,d=o.mostrador,du=d.u,e=emPe()?.72:1,volta=olhar(centro,[0,15.5,10.5],[0,0,.4],{ms:1000,fov:42})
  await s.vai(alto(centro,4),620,{e1:1,arco:.8});s.queima(200);escurece(.8,400);x.uAcende.value=.22;x.uSome.value=0;m.visible=true;m.rotation.set(-Math.PI/2,0,0);let a=0
  toca('acerto-desce');await mov.anima(430,k=>{m.position.copy(alto(centro,mistura(5.5,.45,k)));m.scale.setScalar(mistura(.8,2.5*e,k));m.rotation.z=a=-k*2},curva.entra)
  toca('acerto-crava');mov.sacode(.8);choque(alto(centro,.3),.05,700);lampejo(alto(centro,1.6),[1,.1,.12],9,900,1.2);amb.anel(mov,centro,9,cor,700);poeira(centro.clone().setY(0),3,3,40);estilhaco(alto(centro,.2),[1,.12,.1],40,6)
  d.visible=true;d.position.copy(centro).setY(.035);d.scale.set(10*e,10*e,1);du.uCor.value.setRGB(...forte(cor,.8));du.uForca.value=1;du.uOnda.value=0;mov.anima(480,k=>du.uAbre.value=k*1.05,curva.sai)
  await mov.espera(300)
  for(let i=0;i<3;i++){const a0=a;toca('ponteiro',{vel:1+i*.06});await mov.anima(210,k=>{m.rotation.z=a=a0-VOLTA/12*k;du.uVarre.value=a+Math.PI/2+.45;x.uAcende.value=.22+.7*(1-k)},curva.passa);mov.sacode(.2);await mov.espera(170-i*30)}
  // Bate a hora: a onda corre o tabuleiro e cada marca responde quando ela chega.
  toca('acerto-bate');mov.congela(90);mov.sacode(.9);clareia(.2,[1,.12,.12],520);lampejo(alto(centro,2),[1,.1,.12],14,1300,1.7);choque(alto(centro,.4),.08,1000);amb.anel(mov,centro,raio*2,forte(cor,1.4),1400);const a0=a;mov.anima(900,k=>{m.rotation.z=a0-VOLTA*k;du.uVarre.value=m.rotation.z+Math.PI/2+.45},curva.sai5);mov.anima(900,k=>du.uOnda.value=k,curva.sai)
  for(const q of marcas){const r=Math.hypot(q.x-centro.x,q.z-centro.z);mov.espera(80+r/raio*620).then(()=>{lampejo(alto(q,.6),[1,.12,.1],2.2,700,.8);amb.anel(mov,q,2.2,cor,520);brasas(q,cor,12,{r:.35,sobe:2.2});toca('acerto-toca',{x:q.x,v:.5,vel:sorteia(.92,1.1)})})}
  await mov.espera(1150);toca('mito-parte',{v:.6});escurece(0,900);await Promise.all([mov.anima(620,k=>{x.uSome.value=k;m.position.y=.45+k*.8;du.uForca.value=1-k}),volta()]);m.visible=d.visible=false
 }
 // 6 · Em Branco: um sopro, a ficha vira pó e nada acontece.
 mito[6]=async()=>{
  const s=await sorteio(6,forte(TONS.branco,.35),{fica:560,brilho:.22});toca('vazio');const r=s.m.scale.x
  const po=ritmo(8,()=>part.emite(6,()=>{const a=sorteia(Math.PI),q=Math.sqrt(Math.random())*r;return {p:s.m.position.clone().add(V(Math.cos(a)*q,Math.sin(a)*q,.05).applyQuaternion(olha)),v:V(sorteia(.2,1.3),sorteia(.1,.6),sorteia(.3)).applyQuaternion(olha),vida:sorteia(.8,1.9),tam:sorteia(.012,.04),cor:[.24,.23,.2],tipo:Math.random()<.4?CINZA:BRILHO,ar:.8,turb:.5}}))
  numero(mov,'Nada acontece',s.m.position.clone().add(V(0,-.05,.3).applyQuaternion(olha)),'#d9d8cc',emPe()?.62:.8);escurece(0,1500)
  await mov.anima(1150,(_,k)=>{s.pose(.05*k,.06+.03*k,1,0);s.x.uSome.value=curva.suave(k);s.x.uGasto.value=k*.5;if(k<.85)po()});s.some();await mov.espera(250)
 }
 // 8 · Espalhe Terror: a caveira de chifres sobe da vizinhança, urra contra a câmera e deixa a ficha.
 mito[8]=async({alvo}={})=>{
  const cor=TONS.terror,s=await sorteio(8,cor);if(!alvo){await s.queima();return escurece(0)}
  const p=alvo,volta=olhar(p,[0,3.1,7.4],[0,1.75,0],{ms:1000}),a=o.fera,x=a.u,luz=amb.lampada();x.uCor.value.setRGB(...forte(cor,.62));x.uVira.value.set(0,.25);x.uK.value=0;x.uForca.value=0;x.uBoca.value=0
  await s.vai(alto(p,.3),640,{e1:.5,arco:1.8});s.queima(240);toca('terror-sobe',{x:p.x});escurece(.88,500);const v=o.veia(p,7,cor);mov.anima(1300,k=>v.u.uRaio.value=.85*k,curva.sai);mov.sacode(.4);fumaca(p,[.07,.03,.012],16,{r:1.2,tam:1,sobe:1.8,vida:2});a.visible=true
  const nevoa=ritmo(40,()=>{fumaca(p,[.075,.03,.01],2,{r:1.6,tam:1,sobe:1.6,vida:1.7});brasas(p,cor,3,{r:1.6,sobe:2.6,lado:.4,vida:1.3})})
  await mov.anima(1050,(k,t)=>{a.position.copy(alto(p,.4+1.6*k));a.quaternion.copy(olha);a.scale.setScalar(1.6+2.3*k);x.uVira.value.set(.55*(1-k),.3-.2*k);x.uK.value=k;x.uForca.value=Math.min(1,t*2.6);luz.poe(alto(p,1.4),[1,.42,.1],6,.75*k);nevoa()},curva.suave)
  // O urro vem na direção de quem olha.
  toca('terror-urra',{x:p.x});mov.sacode(.9);choque(a.position,.08,900);clareia(.08,[1,.5,.15],400);if(!fx.calmo){lente.uMexe.value=1;lente.uCentro.value.set(.5,.5);mov.anima(1100,k=>lente.uHorror.value=.75*Math.sin(k*Math.PI))}
  const p0=a.position.clone(),d=camera.position.clone().sub(p0).normalize();await mov.anima(980,(_,k)=>{const e=curva.sai(limita(k*1.6));a.position.copy(p0).addScaledVector(d,(fx.calmo?.3:1.5)*e);a.quaternion.copy(olha);a.scale.setScalar(3.9+.4*e+.06*Math.sin(k*90));x.uVira.value.set(fx.calmo?0:.05*Math.sin(k*46)*(1-k),.1-.32*Math.sin(Math.min(1,k*1.2)*Math.PI));x.uBoca.value=Math.sin(Math.min(1,k*1.25)*Math.PI);x.uK.value=1-.85*limita(k*3-2);x.uForca.value=1-limita(k*3.4-2.4);nevoa();if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.45*(1-k))});a.visible=false
  toca('terror-pousa',{x:p.x});const g=await pousa('Terror',p,{tam:.52,cor,de:3,ms:330,som:'ficha-pousa'});mov.sacode(.3);amb.anel(mov,p,5,cor,700);brasas(p,cor,24,{r:.6,sobe:2})
  await mov.espera(260);escurece(0,900);mov.anima(900,k=>{v.u.uForca.value=1-k;luz.poe(alto(p,1),[1,.42,.1],5,.6*(1-k))}).then(()=>{v.visible=false;luz.apaga()});await volta()
 }

 return Object.assign(api,{o,mito,abertas,passo,fixas,cai,perdicoes,engolida,anomaliaNasce,anomaliaSome,pistaNasce,defende,pousa,recolhe,olhar,maos,prontos:o.prontos})
}
