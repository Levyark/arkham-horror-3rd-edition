// Feitiços de expansão: fx.arruinar, fx.banimento, fx.atrair, fx.induzir, fx.fera, fx.clarividencia, fx.projecao, fx.cacador e fx.presa.
// A Faca Enfeitiçada entra como estilo de fx.atacar. fx.espectro mantém na mesa quem está projetado.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'
import {DEITADA} from './carta.js'

const VOLTA=Math.PI*2

export function criarLote7({fx,mov,part,amb,obj,obj3,obj4,obj9,esp,sol,camera,lente,numero:escreve}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,impacto,olha,conjura,choque,fumo,centroDe,naTela,peDe,peitoDe,maoDe,fila,rola,acende,escurece,conta,recolhe,sucessos,total,voa,emPe,fere}=fx.pecas
 // Com o celular em pé, a cena sobe na tela, recua quando é larga e os textos encolhem.
 const foca=(p,pos,alvo,{larga=1,...o}={})=>emPe()?fx.pecas.foca(p,pos.map(v=>v*larga),[alvo[0],alvo[1]-.75*larga,alvo[2]],o):fx.pecas.foca(p,pos,alvo,o)
 const numero=(m,texto,p,cor,tam=1)=>escreve(m,texto,p,cor,emPe()?tam*.7:tam)
 const {fios}=obj3,Y=V(0,1,0)
 const laco=fn=>{let vai=true;const fim=(async()=>{while(vai)await mov.anima(100,fn)})();return ()=>{vai=false;return fim}}
 const fio=(i,cor,luz=.7)=>{const f=fios[i],w=f.material.uniforms;w.uCor.value.setRGB(...cor);w.uLuz.value=luz;w.uForca.value=1;w.uAte.value=w.uDe.value=0;f.visible=true;return [f,w]}
 const apagaFio=f=>{f.visible=false;f.material.uniforms.uForca.value=0;f.material.uniforms.uAte.value=1;f.material.uniforms.uDe.value=0}
 const ligado=(m,cor,forca=1)=>{m.visible=true;m.u.uForca.value=forca;if(cor)m.u.uCor.value.setRGB(...cor);return m.u}
 const apaga=(m,ms=400)=>{const a=m.u.uForca.value;return mov.anima(ms,k=>{m.u.uForca.value=a*(1-k);if(k===1)m.visible=false})}
 // Vira o eixo +Z de um objeto para um ponto.
 const mt=new T.Matrix4(),mirando=(de,ate)=>new T.Quaternion().setFromRotationMatrix(mt.lookAt(ate,de,Y))
 // A lâmina (eixo Y) aponta para um lado e a face dela olha a câmera.
 const emRiste=dir=>{const y=dir.clone().normalize(),z=V(0,0,1).applyQuaternion(olha),x=y.clone().cross(z).normalize();return new T.Quaternion().setFromRotationMatrix(mt.makeBasis(x,y,x.clone().cross(y)))}
 const claroes=(p,cor,n=2,tam=.5)=>part.emite(n,i=>({p:p.clone(),v:V(),vida:.14+i*.06,tam:i?tam*.4:tam,cor:i?[2.6,2.8,2.6]:forte(cor,1.1),tipo:BRILHO}))
 // Encolhe ou gira um monstro, seja carta ou corpo em 3D.
 const tamanho=(alvo,k)=>{alvo.escala=k;if(alvo.corpo3d?.vivo)alvo.corpo3d.raiz.scale.setScalar(Math.max(.02,k))}
 const alturaDe=alvo=>alvo.corpo3d?.vivo?1.45:.5

 // ---------- Faca Enfeitiçada ----------
 // As runas acendem do cabo à ponta. A lâmina encontra a defesa do monstro, racha as placas e só então corta.
 fx.estilos.encantada=async(arma,alvo,{bate})=>{
  const cor=[.3,1.4,.5],o=obj9.adaga,u=o.u,c=obj9.couraca,w=c.u,x=arma.pos.x,alto=mirar(alvo),d3=alvo.corpo3d?.vivo,E=emPe()?1.12:1.3,S=d3?1.14:.98,lamp=amb.lampada()
  u.uRunas.value=u.uRosto.value=0;u.uFumo.value=.35;o.some(0);o.brilha(.12,cor);alvo.u.uDestaque.value=arma.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,700,curva.suave)
  const lugar=naTela(arma.pos.clone().setY(.1),-.3,2.15,.5),meio=lugar.clone().lerp(alto,.5).setY(0),volta=foca(meio,[.1,3.2,5.5],[.05,1.05,-.1],{k:.68,ms:900}),q1=()=>olha.clone().multiply(gira(0,.16*Math.sin(mov.tempo*1.5),-.2)),desce=V(0,-.35*E,0)
  toca('encanta-saca',{x});await voa(o,{de:arma.pos.clone(),ate:lugar.clone().add(desce),q0:arma.raiz.quaternion.clone(),q1:q1(),e0:.4,e1:E,ms:640,arco:.4,voltas:1})
  const ponta=(k=1)=>o.localToWorld(V(0,o.LA*k,0)),fumaca=ritmo(26,()=>{const k=sorteia(.15,.85);part.emite(2,()=>({p:ponta(k).add(naBola(.06)),v:V(sorteia(.25),sorteia(.15,.7),sorteia(.2)),vida:sorteia(.6,1.4),tam:sorteia(.1,.26),cor:[.02,.12,.045],tipo:FUMACA,ar:1.4,turb:.5}));part.emite(1,()=>({p:ponta(k),v:naBola(.3).add(V(0,.4,0)),vida:sorteia(.4,1),tam:sorteia(.012,.034),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.5}))})
  let boia=true;const para=laco(()=>{fumaca();if(boia){o.position.copy(lugar).add(desce).add(V(0,.03*Math.sin(mov.tempo*2.1),0));o.quaternion.copy(q1())}lamp.poe(ponta(.5).add(V(0,.2,.6)),cor,3.6,.1+.35*u.uRunas.value)})
  // Uma runa por vez, com a voz do que mora na lâmina.
  toca('encanta-murmura',{x});let n=0;aparece(u.uFumo,.35,1,900);aparece(u.uRosto,0,1,1000,curva.suave);await mov.anima(fx.calmo?760:1080,k=>{u.uRunas.value=k;if(n<5&&k>=(n+.4)/5){n++;toca('runa',{x,vel:.92+n*.05})}})
  // A defesa do monstro se ergue na frente dele.
  const dir=lugar.clone().sub(alto).normalize().multiplyScalar(.75).add(V(0,0,1).applyQuaternion(olha).multiplyScalar(d3?.55:.9)).normalize()
  ligado(c,[.42,.55,.8]);w.uK.value=w.uTrinca.value=w.uQuebra.value=0;w.uFuro.value.set(0,0,1);c.position.copy(alto).addScaledVector(dir,d3?-.12:-.3);c.quaternion.copy(mirando(c.position,c.position.clone().add(dir)));c.scale.setScalar(S)
  toca('couraca',{x:alto.x});amb.clarao(mov,alto.clone().add(V(0,.6,.6)),[.5,.65,1],3.2,600,.5);await mov.anima(520,k=>w.uK.value=k,curva.sai)
  boia=false;const furo=c.position.clone().addScaledVector(dir,S),golpe=emRiste(dir.clone().negate()),qa=o.quaternion.clone(),pa=o.position.clone(),recua=furo.clone().addScaledVector(dir,o.LA*E+.95),encosta=furo.clone().addScaledVector(dir,o.LA*E-.04)
  await mov.anima(300,k=>{o.position.lerpVectors(pa,recua,k);o.quaternion.slerpQuaternions(qa,golpe,k)},curva.sai);toca('faca-corta',{x:furo.x,v:.6,vel:1.15});await mov.anima(110,k=>o.position.lerpVectors(recua,encosta,k),curva.entra)
  // A ponta para na placa. A rachadura verde corre a partir dela.
  toca('couraca-racha',{x:furo.x});mov.sacode(.4);mov.congela(110);choque(furo,.05,520);claroes(furo,cor,2,.9);estilhaco(furo,[.6,.9,1.2],26,3.4,{g:-6})
  const chispa=ritmo(12,()=>part.emite(3,()=>({p:furo.clone(),v:dir.clone().multiplyScalar(sorteia(1,3)).add(naBola(2)),vida:sorteia(.2,.5),tam:sorteia(.012,.03),cor:forte(cor,sorteia(1.5,3.5)),tipo:FAISCA,g:-5})))
  await mov.anima(fx.calmo?380:520,k=>{w.uTrinca.value=k;chispa();o.position.copy(encosta).add(naBola(.014*k)).addScaledVector(dir,-.1*k)},curva.entra)
  toca('couraca-quebra',{x:furo.x});mov.congela(120);mov.sacode(.62);clareia(.16,[.6,1,.75],300);choque(furo,.075,680);amb.anel(mov,V(alto.x,0,alto.z),5.4,forte(cor,1.1),640);numero(mov,'Defesa quebrada',alto.clone().add(V(-.1,d3?.85:.85,.4)),'#a8ffc6',1)
  mov.anima(950,k=>w.uQuebra.value=k,curva.sai).then(()=>{c.visible=false});for(let i=0;i<9;i++)sol.solta('caco',{p:furo.clone().add(naBola(.4)),v:naBola(2.6).add(V(0,2.2,0)),tam:sorteia(.09,.22),cor:[.35,.6,.75],vida:sorteia(1.1,1.9),gira:11,quica:.4})
  // O corte, em diagonal, com a luz das runas ficando no ar.
  const alcance=o.LA*E*.86,centro=alto.clone().addScaledVector(V(0,0,1).applyQuaternion(olha),.35),pose=a=>{const d=V(Math.cos(a),Math.sin(a),0).applyQuaternion(olha);o.position.copy(centro).addScaledVector(d,-alcance).add(naTela(V(),-.9*Math.cos(a+.5),.25,0));o.quaternion.copy(emRiste(d))}
  const pb=o.position.clone(),qb=o.quaternion.clone();pose(1.25);const pc=o.position.clone(),qc=o.quaternion.clone();await mov.anima(210,k=>{o.position.lerpVectors(pb,pc,k);o.quaternion.slerpQuaternions(qb,qc,k)},curva.sai)
  const fita=obj.fita;fita.material.uniforms.uCor.value.setRGB(...forte(cor,1.15));fita.comeca();toca('encanta-corta',{x:alto.x});let antes=0,bateu=false
  await mov.anima(fx.calmo?230:190,k=>{for(let i=1;i<=4;i++){pose(mistura(1.25,-.75,mistura(antes,k,i/4)));o.updateMatrixWorld();fita.poe(ponta(.25),ponta(1))}antes=k;if(!bateu&&k>.5){bateu=true;impacto(alvo,alto.clone(),cor,{forca:.9,n:90,som:1});bate();clareia(.13,[.6,1,.7],260);desvia(.012)}},curva.entraSai)
  mov.anima(420,k=>fita.material.uniforms.uForca.value=1-k).then(()=>fita.visible=false);part.emite(40,()=>({p:alto.clone().add(naBola(.3)),v:V(sorteia(2.4),sorteia(.6,3.2),sorteia(1.6)),vida:sorteia(.5,1.3),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.8,2.8)),tipo:Math.random()<.5?FAISCA:BRILHO,ar:1.4,turb:.4}))
  await mov.espera(420);volta(900);aparece(amb.penumbra,.62,0,900,curva.suave);aparece(u.uRunas,1,0,500);aparece(u.uRosto,1,0,300);await para()
  await voa(o,{ate:arma.pos.clone(),q1:arma.raiz.quaternion.clone(),e1:.4,ms:500,arco:.4,voltas:0,cada:k=>o.some(limita(k*2.6-1.6))});o.visible=false;lamp.apaga();alvo.u.uDestaque.value=arma.u.uDestaque.value=0
 }

 // ---------- Arruinar ----------
 // A chama amarela da pintura agarra o monstro. Ele racha por dentro, vira pedra e desmorona.
 fx.arruinar=async(carta,alvo,vitima,corpo,{aoRuir}={})=>{
  const cor=[.8,1.05,.1],casa=centroDe(alvo),x=casa.x,d3=alvo.corpo3d?.vivo?alvo.corpo3d:null,u=alvo.u,R=obj9.racha,chama=obj9.chicote,lamp=amb.lampada(),lamp2=amb.lampada();alvo.casa=casa.clone()
  const desfaz=await conjura(carta,cor,{alto:.6});carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.7,1000,curva.suave);corpo?.reage('conjura')
  const alto=()=>mirar(alvo),mao=()=>maoDe(vitima,corpo).add(V(.05,.1,.1)),w=ligado(chama,cor);w.uAte.value=w.uDe.value=0;w.uAlto.value=.75;w.uGrosso.value=.24
  const casca=d3?obj9.casca(d3):null,t=obj9.trinca;R.uK.value=R.uPedra.value=R.uAbre.value=0;R.uLuzR.value=1
  if(casca){casca.u.uMeio.value.copy(alto());casca.mostra(true)}else{ligado(t);t.u.uProp.value=alvo.altura/alvo.largura}
  // A brasa junta na mão antes de saltar.
  toca('ruina-chama',{x:vitima.pos.x});const junta=ritmo(10,()=>part.emite(4,()=>{const p=mao().add(naBola(.9)),vida=sorteia(.25,.5);return {p,v:mao().sub(p).divideScalar(vida),vida,tam:sorteia(.02,.07),cor:forte(cor,sorteia(.7,2.4)),tipo:BRILHO}}))
  await mov.anima(fx.calmo?420:620,k=>{junta();lamp.poe(mao().add(V(0,.3,.5)),cor,3,.3*k)});claroes(mao(),cor,2,.8)
  let arde=0;const lingua=ritmo(9,()=>{if(arde<=.02)return;part.emite(Math.ceil(5*arde),()=>({p:alto().add(V(sorteia(.7),sorteia(-.4,.3),sorteia(.35))),v:V(sorteia(.4),sorteia(1,3.2),sorteia(.3)),vida:sorteia(.3,.85),tam:sorteia(.05,.2),cor:Math.random()<.3?[.8,.8,.2]:forte(cor,sorteia(.12,.4)),tipo:BRILHO,ar:.8,turb:.8,g:.8}))})
  const para=laco(()=>{w.uA.value.copy(mao());w.uB.value.copy(alto());lingua();lamp2.poe(alto().add(V(0,.6,.9)),cor,4.4,arde*(.36+.08*Math.sin(mov.tempo*23)));if(!casca){t.position.copy(alvo.pos).add(V(0,0,.028).applyQuaternion(alvo.raiz.quaternion));t.quaternion.copy(alvo.raiz.quaternion);t.scale.set(alvo.largura,alvo.altura,1)}})
  corpo?.reage('gesto');toca('ruina-lanca',{x});const volta=foca(casa.clone().setY(0),[-.5,3.1,5.2],[-.35,d3?1.05:.35,.1],{k:.66,ms:1000});await mov.anima(300,k=>w.uAte.value=1.15*k,curva.entra)
  mov.sacode(.35);choque(alto(),.045,620);clareia(.08,[1,1,.5],260);amb.onda(mov,casa,cor,1.7);d3?.sofre(1);arde=1;toca('ruina-queima',{x})
  // As rachaduras correm em três estalos, enquanto o corpo endurece.
  const treme=(k,f)=>{if(fx.calmo)return;alvo.pos.copy(casa).add(V(sorteia(.022)*f,.1*k+sorteia(.012)*f,0));alvo.inclina.set(-.08*k+sorteia(.02)*f,sorteia(.03)*f)}
  for(let i=0;i<3;i++){toca('ruina-racha',{x,vel:1.06-i*.07});mov.sacode(.16+.08*i);const a=R.uK.value,b=(i+1)/3;estilhaco(alto().add(naBola(.4)),[1.1,1.2,.3],14,2.4,{g:-6,tam:.022});await mov.anima(fx.calmo?300:440,k=>{R.uK.value=mistura(a,b,k);R.uPedra.value=mistura(a,b,k)*.98;u.uSemCor.value=R.uPedra.value;if(d3)d3.ritmo=1-.94*R.uPedra.value;treme(b,1-k*.4)},curva.sai);await mov.espera(90)}
  // O fogo larga a presa. Sobra uma estátua, por um instante sem som.
  mov.anima(380,k=>{w.uDe.value=1.2*k;arde=1-k});await mov.anima(460,k=>{R.uLuzR.value=1-.8*k;treme(1,.12)});toca('ruina-pedra',{x});await mov.espera(fx.calmo?240:420)
  // A luz volta de dentro, as emendas se abrem e tudo cede.
  toca('ruina-desmorona',{x});await mov.anima(300,k=>{R.uAbre.value=k;R.uLuzR.value=.2+1.5*k;treme(1,k)},curva.entra);const p=alto()
  mov.congela(90);mov.sacode(.7);clareia(.14,[1,1,.55],320);choque(p,.07,760);amb.clarao(mov,p.clone().add(V(0,.4,.5)),cor,4.6,520,1);numero(mov,'Arruinado',p.clone().add(V(.1,d3?.75:.85,.4)),'#eaff7a',1.15);aoRuir?.()
  if(!casca)mov.anima(260,k=>t.u.uForca.value=1-k).then(()=>{t.visible=false;t.u.uForca.value=1})
  for(let i=0;i<(fx.calmo?14:30);i++)sol.solta(i%3?'pedra':'lasca',{p:p.clone().add(V(sorteia(.65),sorteia(-.35,.5),sorteia(.35))),v:V(sorteia(1.7),sorteia(.2,2.4),sorteia(-.4,1.6)),tam:sorteia(.08,d3?.34:.24),cor:[.16,.15,.125],vida:sorteia(1.6,3),gira:5,quica:.24})
  fumo(p,16,[.1,.095,.075],{r:.7,sobe:.6,tam:.85,vida:2});poeira(casa,2.4,2,40,[.16,.15,.12])
  part.emite(80,()=>({p:p.clone().add(V(sorteia(.7),sorteia(-.4,.6),sorteia(.4))),v:V(sorteia(.8),sorteia(.1,1.4),sorteia(.8)),vida:sorteia(1,2.6),tam:sorteia(.018,.055),cor:Math.random()<.25?[.9,.95,.15]:[.12,.115,.09],tipo:CINZA,g:-.7,ar:.8,turb:.7}))
  const fim=fx.derrotar(alvo,{cor:[.55,.62,.12],cacos:true});await mov.espera(900);volta(1100);aparece(amb.penumbra,.7,0,1000,curva.suave);await fim;casca?.mostra(false);if(d3)d3.ritmo=1
  await para();chama.visible=false;lamp.apaga();lamp2.apaga();u.uSemCor.value=0;carta.u.uDestaque.value=vitima.u.uDestaque.value=u.uDestaque.value=0;await desfaz()
 }

 // ---------- Banimento ----------
 // O livro se abre com luz azul, fitas negras prendem o monstro e um redemoinho o leva até o outro lugar.
 fx.banimento=async(carta,alvo,vitima,corpo,{destino,aoMudar}={})=>{
  const cor=[.16,.72,1],casa=centroDe(alvo),fim=destino.clone().setY(casa.y),x=casa.x,d3=alvo.corpo3d?.vivo?alvo.corpo3d:null,b=obj4.livro,F=obj9.fitas,[r0,r1]=obj9.redemoinhos,[f0,f1]=obj9.funis,u=alvo.u,A=alturaDe(alvo),lamp=amb.lampada(),lamp2=amb.lampada();alvo.casa=casa.clone()
  const desfaz=await conjura(carta,cor,{alto:.35});carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.66,1000,curva.suave)
  // O livro fica ao lado de quem conjura, virado para a presa.
  const pe=peDe(vitima,corpo),lugar=pe.clone().add(V(emPe()?.95:1.35,.62,.35)),E=1.05,deita=gira(-Math.PI/2+.62,0,0),em=olha.clone();b.veste('tomo',[.05,.04,.05],[.25,.9,1.3]);b.brilha(.2,cor);b.visible=true;toca('livro-voa',{x:lugar.x})
  await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,0,.45,.2),q0:carta.raiz.quaternion.clone(),q1:em,e0:.35,e1:E,ms:640,arco:.5,voltas:1});toca('ban-livro',{x:lugar.x});corpo?.reage('conjura');const p0=b.position.clone()
  await mov.anima(480,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(em,deita,k);b.u.uAcende.value=k},curva.entraSai)
  const boca=()=>b.localToWorld(V(0,.05,.1)),alto=()=>mirar(alvo),w=ligado(F,cor);w.uAte.value=w.uDe.value=w.uEnrola.value=0;w.uEscuro.value=1;w.uSolto.value=.8;w.uLarga.value=.1;w.uRaioB.value=d3?.62:.72
  let puxa=0,luz=0;const vento=ritmo(13,()=>{if(!puxa)return;part.emite(Math.ceil(4*puxa),()=>{const a=sorteia(3.15),r=sorteia(1.1,2.1),p=V(casa.x+Math.cos(a)*r,sorteia(.05,1.7),casa.z+Math.sin(a)*r),t=V(-Math.sin(a),0,Math.cos(a));return {p,v:t.multiplyScalar(2.6).add(V(casa.x-p.x,-p.y*.6,casa.z-p.z).multiplyScalar(1.5)),vida:sorteia(.4,.8),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.5,2)),tipo:Math.random()<.5?FAISCA:BRILHO}})}),sopro=ritmo(20,()=>part.emite(2,()=>({p:boca().add(V(sorteia(.4),0,sorteia(.2))),v:V(sorteia(.4),sorteia(.4,1.5),sorteia(.3)),vida:sorteia(.4,1),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.6})))
  const para=laco(()=>{b.position.copy(lugar).add(V(0,.025*Math.sin(mov.tempo*2),0));w.uA.value.copy(boca());vento();if(luz)sopro();lamp.poe(boca().add(V(.2,.5,.4)),cor,3.6,.5*luz)});luz=1
  // As fitas saltam da página e se enroscam.
  toca('ban-fitas',{x:0});w.uB.value.copy(alto());await mov.anima(fx.calmo?420:620,k=>{w.uAte.value=1.08*k;w.uEnrola.value=limita(k*2-1)},curva.entra);mov.sacode(.4);choque(alto(),.04,560);d3?.sofre(1);toca('aperta',{x,v:.7})
  const volta=foca(casa.clone().setY(0),[.2,3,5.1],[-.1,.85,0],{k:.6,ms:900})
  // O chão se abre debaixo dele.
  const rw=ligado(r0,cor),fw=ligado(f0,cor,0);r0.position.set(casa.x,.034,casa.z+(d3?.15:0));r0.scale.setScalar(3.5);rw.uAbre.value=0;f0.position.set(casa.x,.05,casa.z);f0.scale.set(1.35,2.1,1.35);toca('ban-vento',{x});puxa=1
  mov.anima(700,k=>{rw.uAbre.value=k;fw.uForca.value=.85*k;lamp2.poe(casa.clone().setY(1.7),cor,4,.3*k)},curva.suave)
  // Cacos de vidro giram com ele, como na ilustração.
  const cacos=[];for(let i=0;i<(fx.calmo?6:14);i++){const a0=sorteia(3.15),r1=sorteia(.8,1.5),h=sorteia(.3,1.9),t0=mov.tempo;cacos.push(1);sol.solta('caco',{p:V(casa.x+Math.cos(a0)*r1,h,casa.z+Math.sin(a0)*r1),v:V(),tam:sorteia(.08,.24),cor:[.3,.75,.95],vida:2.6,gira:6,guia(c){const t=mov.tempo-t0,a=a0-t*(2.6+t*1.6),r=r1*Math.max(.05,1-t/2.4);c.p.set(casa.x+Math.cos(a)*r,Math.max(.05,h*(1-t/2.3)),casa.z+Math.sin(a)*r)}})}
  const q0=alvo.quat.clone(),v0=d3?.vira||0,leva=k=>{const s=curva.entra(k);alvo.pos.set(casa.x+Math.sin(k*9)*.06*k,casa.y+(d3?.35*Math.sin(Math.min(1,k*1.6)*1.57)*(1-s)-1.1*s:.55*Math.sin(Math.min(1,k*1.5)*1.57)*(1-s)),casa.z);tamanho(alvo,1-.94*s);const g=(fx.calmo?2:4.2)*VOLTA*k*k;if(d3)d3.vira=v0-g;else alvo.quat.copy(q0).premultiply(gira(0,-g,0));w.uB.value.copy(d3?V(casa.x,Math.max(.1,1.1*(1-s)),casa.z):alvo.pos);w.uRaioB.value=(d3?.62:.72)*(1-.85*s)}
  await mov.espera(fx.calmo?200:380);const queda=mov.anima(fx.calmo?1000:1500,leva);await mov.espera((fx.calmo?1000:1500)*.72);toca('ban-engole',{x});await queda
  alvo.visivel(false);if(d3)d3.raiz.visible=false;mov.sacode(.5);clareia(.12,[.5,.85,1],280);choque(casa.clone().setY(.3),.07,680);claroes(casa.clone().setY(.4),cor,2,1);puxa=0;mov.anima(300,k=>{w.uDe.value=1.15*k;fw.uForca.value=.85*(1-k)});await mov.anima(380,k=>{rw.uAbre.value=1-k;lamp2.poe(casa.clone().setY(1.7),cor,4,.3*(1-k))},curva.entra);r0.visible=f0.visible=F.visible=false
  // Do outro lado, um redemoinho igual o devolve.
  volta(500);const lr=ligado(r1,cor),lf=ligado(f1,cor,0),fx0=fim.clone().setY(0),vb=foca(fx0,[.2,3.1,5.4],[0,.8,0],{k:1,ms:750});await mov.espera(fx.calmo?60:330);r1.position.set(fim.x,.034,fim.z+(d3?.15:0));r1.scale.setScalar(3.5);lr.uAbre.value=0;f1.position.set(fim.x,.05,fim.z);f1.scale.set(1.35,2.1,1.35);toca('ban-vento',{x:fim.x,v:.7,vel:1.12});await mov.anima(520,k=>{lr.uAbre.value=k;lf.uForca.value=.8*k;lamp2.poe(fx0.clone().setY(1.7),cor,4,.3*k)},curva.suave)
  toca('ban-cospe',{x:fim.x});alvo.pos.copy(fim);alvo.casa=fim.clone();alvo.quat.copy(q0);tamanho(alvo,.06);alvo.visivel(true);if(d3)d3.raiz.visible=true
  await mov.anima(620,k=>{const s=curva.sai(limita(k*1.25));alvo.pos.set(fim.x,fim.y+(d3?.9:1)*Math.sin(k*Math.PI)-(d3?.6*(1-s):0),fim.z);tamanho(alvo,Math.max(.06,s));const g=VOLTA*1.5*(1-curva.sai(k));if(d3)d3.vira=v0-g;else alvo.quat.copy(q0).premultiply(gira(0,-g,0))})
  alvo.pos.copy(fim);tamanho(alvo,1);if(d3)d3.vira=v0;alvo.quat.copy(q0);toca('pousa',{x:fim.x});mov.sacode(.4);poeira(fim,2,2,34,[.07,.1,.13]);amb.onda(mov,fim,cor,1.8);amb.anel(mov,fx0,5,forte(cor,1.2),700);d3?.sofre(.6);numero(mov,'Banido',fim.clone().add(V(0,A+.05,.3)),'#a9e6ff',1.15);aoMudar?.()
  mov.anima(520,k=>{b.abre(1-k);b.u.uAcende.value=1-k;luz=1-k});toca('livro-fecha',{x:lugar.x});await mov.anima(620,k=>{lr.uAbre.value=1-k;lf.uForca.value=.8*(1-k);lamp2.poe(fx0.clone().setY(1.7),cor,4,.3*(1-k))},curva.entraSai);r1.visible=f1.visible=false;await mov.espera(220);vb(900);aparece(amb.penumbra,.66,0,900,curva.suave)
  await para();await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.35,ms:460,arco:.3,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))});b.visible=false;lamp.apaga();lamp2.apaga();carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Atrair Monstro ----------
 // Uma isca vermelha na ponta de um fio de luz. O monstro morde e é trazido, puxão a puxão.
 // rota: os espaços por onde ele passa, em ordem.
 fx.atrair=async(carta,alvo,vitima,corpo,{rota,aoChegar}={})=>{
  const cor=[.45,1.15,.95],rubro=[1.5,.12,.07],casa=centroDe(alvo),d3=alvo.corpo3d?.vivo?alvo.corpo3d:null,u=alvo.u,o=obj9.isca,[f,w]=fio(0,cor,.9),lamp=amb.lampada();alvo.casa=casa.clone();f.visible=false
  const desfaz=await conjura(carta,cor,{alto:.35});carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.55,1000,curva.suave);corpo?.reage('gesto')
  const mao=()=>maoDe(vitima,corpo),alto=()=>mirar(alvo),E=1.15,topo=()=>o.localToWorld(V(0,.24,0));o.some(0);o.brilha(.15,rubro);o.u.uPulsa.value=.4;o.visible=true;o.scale.setScalar(E)
  // Ela gira a isca no ar, pega embalo e lança.
  let folga=.5,puxado=0;w.uAte.value=1.1;const fioVai=()=>{const a=mao(),b=topo();f.segue((k,p)=>{p.lerpVectors(a,b,k);p.y-=folga*Math.sin(k*Math.PI)*(1-puxado);const t=.035*puxado*Math.sin(k*Math.PI);p.y+=t*Math.sin(mov.tempo*70+k*18);p.x+=t*Math.cos(mov.tempo*61+k*15)},k=>.055+.03*puxado,camera.position)}
  const gota=ritmo(30,()=>part.emite(1,()=>({p:o.position.clone().add(V(sorteia(.1),-.4,sorteia(.1))),v:V(sorteia(.2),-.2,sorteia(.2)),vida:sorteia(.4,.9),tam:sorteia(.014,.036),cor:rubro,tipo:BRILHO,g:-2}))),centro=()=>mao().add(V(0,.75,.1))
  toca('isca-gira',{x:vitima.pos.x});f.visible=true;await mov.anima(fx.calmo?620:980,(_,k)=>{const a=k*VOLTA*(fx.calmo?1:2.25)+2,r=.2+.75*curva.sai(k);o.position.copy(centro()).add(V(Math.cos(a)*r,.22*Math.sin(a)+.1,Math.sin(a)*r*.7));o.quaternion.copy(olha).multiply(gira(0,a,-.5*Math.cos(a)));folga=.05;fioVai();gota();lamp.poe(o.position,rubro,2.6,.35*k)})
  corpo?.reage('conjura');toca('isca-lanca',{x:vitima.pos.x});const p0=o.position.clone(),q0=o.quaternion.clone(),vao=()=>alto().add(V(0,0,.55).applyQuaternion(olha)).add(V(0,.32,0)),p1=vao(),L=p0.distanceTo(p1),h=Math.min(2.6,.8+L*.16);folga=.35
  await mov.anima(limita(380+L*42,420,950),k=>{o.position.lerpVectors(p0,p1,k);o.position.y+=h*Math.sin(k*Math.PI);o.quaternion.slerpQuaternions(q0,olha,k);folga=.35+.5*Math.sin(k*Math.PI);fioVai();gota();lamp.poe(o.position,rubro,3,.4)},curva.entraSai)
  // A isca balança diante dele. O monstro fareja, hesita e morde.
  aparece(o.u.uPulsa,.4,1.2,400);d3?.ameaca();toca('fareja',{x:casa.x});u.uCorBorda.value.setRGB(...rubro);aparece(u.uBorda,0,.8,500);await mov.anima(fx.calmo?500:820,(_,k)=>{o.position.copy(vao()).add(V(.12*Math.sin(k*13),.04*Math.sin(k*21),0));o.quaternion.copy(olha).multiply(gira(0,.5*Math.sin(k*8),.25*Math.sin(k*13)));fioVai();gota();lamp.poe(o.position,rubro,3.4,.45+.2*Math.sin(mov.tempo*9));if(!d3&&!fx.calmo){alvo.pos.y=casa.y+.16*curva.suave(k);alvo.inclina.set(-.14*k,.05*Math.sin(k*9))}})
  toca('isca-morde',{x:casa.x});const pm=o.position.clone();if(!d3)alvo.vai(mov,{pos:casa.clone().add(V(0,.5,.25))},130,curva.entra);await mov.anima(150,k=>{o.position.lerpVectors(pm,alto().add(V(0,.1,.2)),k);o.scale.setScalar(E*(1-.75*k));fioVai()},curva.entra);o.visible=false
  mov.sacode(.4);mov.congela(80);const pg=alto();claroes(pg,rubro,2,.8);estilhaco(pg,rubro,34,3);d3?.sofre(.5);choque(pg,.035,480)
  // A linha estica e canta.
  const preso=()=>{o.position.copy(alto());o.scale.setScalar(E);o.quaternion.copy(olha);o.updateMatrixWorld()};toca('linha-estica',{x:0});corpo?.reage('conjura',{mesmo:true});await mov.anima(420,k=>{puxado=k;preso();fioVai()},curva.sai)
  // Um puxão por espaço, com o monstro cravando os pés no chão.
  const via=[casa.clone(),...rota.map(p=>p.clone().setY(casa.y))],v0=d3?.vira||0;for(let i=1;i<via.length;i++){const a=via[i-1],b=via[i],D=a.distanceTo(b),ms=limita(320+D*70,420,900)
   toca('linha-puxa',{x:a.x});corpo?.reage('gesto',{mesmo:true});mov.sacode(.24);const risca=ritmo(16,()=>part.emite(3,()=>({p:alvo.pos.clone().setY(.05).add(naBola(.4).setY(0)),v:V(a.x-b.x,0,a.z-b.z).normalize().multiplyScalar(-sorteia(.2,.9)).add(V(0,sorteia(.4,1.5),0)),vida:sorteia(.3,.8),tam:sorteia(.05,.18),cor:[.15,.13,.1],tipo:FUMACA,ar:2.4}))),rumo=d3?Math.atan2(a.z-b.z,b.x-a.x):0
   await mov.anima(ms,(k,t)=>{alvo.pos.lerpVectors(a,b,k);alvo.casa.copy(alvo.pos);alvo.pos.y=casa.y+.14*Math.sin(t*Math.PI);if(d3)d3.vira=v0+Math.atan2(Math.sin(rumo-v0),Math.cos(rumo-v0))*Math.min(1,i-1+t*3);alvo.inclina.set(.1*Math.sin(t*Math.PI),.14*Math.sin(t*26)*(1-t));puxado=.55+.45*Math.sin(t*Math.PI);preso();fioVai();risca();lamp.poe(alto().add(V(0,.4,.6)),cor,3.4,.4)},curva.entraSai)
   toca('bate',{x:b.x,v:.45,vel:1.1});mov.sacode(.2);amb.anel(mov,b,3,forte(cor,.8),520);poeira(b,1.5,1.5,14);await mov.espera(fx.calmo?60:130)}
  const fim=via.at(-1);alvo.pos.copy(fim);alvo.casa=fim.clone();alvo.inclina.set(0,0);const n=rota.length;numero(mov,n>1?'Atraído '+n+' espaços':'Atraído',fim.clone().add(V(0,alturaDe(alvo)+.12,.3)),'#bafff0',1.1);aoChegar?.()
  // A isca se desfaz e a linha volta para a mão.
  toca('isca-solta',{x:fim.x});preso();part.emite(26,()=>({p:alto(),v:naBola(1).normalize().multiplyScalar(sorteia(.6,2.6)),vida:sorteia(.3,.9),tam:sorteia(.014,.04),cor:Math.random()<.5?rubro:forte(cor,1.8),tipo:BRILHO,ar:1.8}));mov.anima(500,k=>u.uBorda.value=.8*(1-k));if(d3)mov.anima(420,k=>d3.vira=mistura(d3.vira,v0,k))
  await mov.anima(420,k=>{puxado=1-k;w.uAte.value=1.1-1.1*k;fioVai();lamp.poe(alto(),cor,3,.4*(1-k))},curva.entra);apagaFio(f);lamp.apaga();aparece(amb.penumbra,.55,0,900,curva.suave);carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Induzir Coragem ----------
 // A água da bacia se ilumina e o calor dela cerca quem ia sofrer. O horror chega, encontra a luz e se abre.
 // amigo e seu corpo: quem é protegido. Pode ser a própria pessoa.
 fx.induzir=async(carta,vitima,corpo,amigo,corpoAmigo,{evita=1,aoBarrar}={})=>{
  const cor=[1.3,.78,.32],roxo=[.42,.16,.62],eu=amigo||vitima,ce=amigo?corpoAmigo:corpo,pe=peDe(eu,ce),x=pe.x,t=obj9.tigela,o=obj9.onda,c=obj9.calor,lamp=amb.lampada(),lamp2=amb.lampada(),pv=peDe(vitima,corpo),desfaz=await conjura(carta,cor,{alto:.32})
  carta.u.uDestaque.value=vitima.u.uDestaque.value=eu.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,1000,curva.suave)
  const lugar=amigo?pv.clone().lerp(pe,.44).add(V(0,1.02,.35)):pv.clone().add(V(emPe()?1.25:1.6,.95,.4)),alto=()=>ce?.vivo?peitoDe(eu,ce):eu.pos.clone().add(V(0,.6,0)),meio=lugar.clone().lerp(pe,.5).setY(0),volta=foca(meio,[.1,3,amigo?6.2:5],[amigo?.25:.1,.95,0],{k:.8,ms:1100,larga:amigo?1.8:1.25});let brilho=0
  t.some(0);t.brilha(.1,cor);t.luz(0,cor);t.agua.u.uGota.value.set(0,0,9,0);toca('tigela',{x:lugar.x});await voa(t,{de:carta.pos.clone().add(V(0,.4,0)),ate:lugar,q0:new T.Quaternion(),q1:new T.Quaternion(),e0:.35,e1:1.12,ms:680,arco:.35,voltas:.5})
  const vapor=ritmo(34,()=>{part.emite(2,()=>({p:lugar.clone().add(V(sorteia(.42),.32,sorteia(.42))),v:V(sorteia(.12),sorteia(.35,1),sorteia(.12)),vida:sorteia(.9,1.9),tam:sorteia(.12,.3),cor:[.02+.05*brilho,.02+.032*brilho,.02+.012*brilho],tipo:FUMACA,ar:.7,turb:.5}));if(brilho>.3)part.emite(1,()=>({p:lugar.clone().add(V(sorteia(.4),.34,sorteia(.4))),v:V(sorteia(.15),sorteia(.4,1.2),sorteia(.15)),vida:sorteia(.7,1.5),tam:sorteia(.012,.032),cor:forte(cor,sorteia(.8,2)),tipo:BRILHO,turb:.6}))})
  const para=laco(()=>{t.position.copy(lugar).add(V(0,.018*Math.sin(mov.tempo*1.7),0));t.luz(.42*brilho*(.92+.08*Math.sin(mov.tempo*3)));vapor();lamp.poe(lugar.clone().add(V(0,.9,.3)),cor,3.6,.42*brilho)})
  // Um toque na água e a luz se espalha em ondas.
  corpo?.reage('gesto');toca('agua-brilha',{x:lugar.x});const gota=t.agua.u.uGota.value;gota.set(sorteia(.2),sorteia(.2),0,1);mov.anima(1600,k=>gota.z=k*2.2);await mov.anima(fx.calmo?620:860,k=>brilho=k,curva.suave)
  // O horror vem de longe, com rostos dentro dele.
  const vem=pe.clone().add(V(amigo?1.15:emPe()?-1.1:-1.7,1.45,-.5)),ate=alto().add(V(amigo?.42:-.35,.1,.3)),ow=ligado(o,roxo,0);ow.uK.value=.8;ow.uParte.value=0;o.quaternion.copy(olha);o.scale.setScalar(1.8);toca('horror-avanca',{x:vem.x});ce?.reage('horror')
  await mov.anima(fx.calmo?480:660,k=>{ow.uForca.value=k;o.position.copy(vem).add(naBola(.012));o.scale.setScalar(1.4+.6*k);ow.uK.value=.7+.3*k},curva.suave)
  // O calor sai da bacia em fita e se fecha em volta de quem está com medo.
  const cw=ligado(c,cor,0);cw.uK.value=0;const po=()=>{c.position.copy(naTela(ce?.vivo?alto().add(V(0,-.05,0)):eu.pos.clone().add(V(0,1,.1)),0,0,-.1));c.quaternion.copy(olha);c.scale.set(ce?.vivo?2.7:2.5,ce?.vivo?3.3:2.5,1)};po();const corre=ritmo(6,()=>part.emite(5,()=>{const p=lugar.clone().add(V(sorteia(.35),.35,sorteia(.35))),vida=sorteia(.35,.6),q=alto().add(naBola(.45));return {p,v:q.sub(p).divideScalar(vida).add(V(0,1.3*vida,0)),vida,tam:sorteia(.02,.07),cor:forte(cor,sorteia(.7,2.2)),tipo:BRILHO,g:-2.6}}))
  toca('calor-fecha',{x});await mov.anima(420,k=>{corre();cw.uForca.value=k;cw.uK.value=k*.9;po();lamp2.poe(alto().add(V(0,.4,.7)),cor,3.6,.5*k)},curva.sai)
  // O bote. A onda bate no calor e se rasga ao meio.
  toca('horror-bote',{x});const op=o.position.clone();await mov.anima(210,k=>{o.position.lerpVectors(op,ate,k);o.scale.setScalar(2+.5*k);po()},curva.entra)
  toca('calor-barra',{x});mov.congela(120);mov.sacode(.5);clareia(.13,[1,.85,.55],340);choque(alto(),.055,720);claroes(ate,cor,2,1.2);amb.onda(mov,V(pe.x,0,pe.z),cor,2);amb.anel(mov,V(pe.x,0,pe.z),5.4,forte(cor,1),760);numero(mov,'−'+evita+' horror',alto().add(V(emPe()?-.35:.15,1.35,.5)),'#ffd99a',1.2);aoBarrar?.()
  part.emite(70,i=>({p:ate.clone().add(naBola(.4)),v:naBola(1).normalize().multiplyScalar(sorteia(.8,3.6)),vida:sorteia(.5,1.5),tam:sorteia(.016,.06),cor:i%3?forte(cor,sorteia(.7,2.4)):forte(roxo,1.6),tipo:i%2?BRILHO:FAISCA,ar:1.5,turb:.5}));ce?.reage('alivio')
  await mov.anima(780,k=>{ow.uParte.value=1.15*k;ow.uForca.value=1-curva.entra(k);o.scale.setScalar(2.5+.9*k);cw.uK.value=.9+.12*Math.sin(k*Math.PI);po()},curva.sai);o.visible=false
  // O calor fica um pouco mais e se recolhe na água.
  await mov.espera(fx.calmo?260:480);volta(1000);toca('calor-some',{x});aparece(amb.penumbra,.62,0,1000,curva.suave);await mov.anima(620,k=>{cw.uForca.value=1-k;cw.uK.value=.9-.3*k;brilho=1-k;po();lamp2.poe(alto().add(V(0,.4,.7)),cor,3.6,.5*(1-k))},curva.suave);c.visible=false;await para()
  await voa(t,{ate:carta.pos.clone().add(V(0,.2,0)),e1:.3,ms:460,arco:.3,voltas:0,cada:k=>t.some(limita(k*2.4-1.3))});t.visible=false;lamp.apaga();lamp2.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=eu.u.uDestaque.value=0;await desfaz()
 }

 // ---------- A Fera Interior ----------
 // A lua cheia sobe, o lobo uiva atrás de quem conjura e cinco dados caem na mesa. O golpe é das garras.
 fx.fera=async(carta,alvo,vitima,corpo,{valores=[5,2,6,3,5],dano=2,desgaste,mata=false,aoAcertar}={})=>{
  const cor=[1.25,.68,.16],casa=centroDe(alvo),pe=peDe(vitima,corpo),x=casa.x,vivo=corpo?.vivo,L=obj9.lua,R=obj9.rasgos,u=alvo.u,lamp=amb.lampada(),lamp2=amb.lampada(),desfaz=await conjura(carta,cor,{alto:.3});alvo.casa=casa.clone()
  carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.72,1000,curva.suave)
  // A lua nasce por trás, com névoa rente ao chão.
  const w=ligado(L,cor,0),ceu=()=>naTela(pe.clone().setY(vivo?1.15:.95),emPe()?.25:.1,.62,-1.5),nevoa=ritmo(46,()=>part.emite(2,()=>({p:V(pe.x+sorteia(2.2),sorteia(.05,.3),pe.z+sorteia(-.9,.7)),v:V(sorteia(.1,.45),sorteia(.02,.14),0),vida:sorteia(1.4,2.6),tam:sorteia(.4,.9),cor:[.045,.036,.024],tipo:FUMACA,ar:.5,turb:.3})));w.uVem.value=w.uUiva.value=0;L.scale.setScalar(4.3)
  const volta0=foca(pe.clone().setY(0),[.55,2.5,5.2],[.35,1.15,0],{k:.74,ms:1000});
  let sobe=0,fera=0;const para=laco(()=>{L.position.copy(ceu()).add(V(0,-.9*(1-sobe),0));L.quaternion.copy(olha);nevoa();if(vivo)corpo.u.uContra.value.setRGB(...cor).multiplyScalar(1.6*fera);lamp.poe(pe.clone().add(V(.3,2.1,.6)),[1,.72,.32],4.4,.4*sobe)})
  toca('lua',{x:pe.x});corpo?.reage('conjura');await mov.anima(fx.calmo?560:900,k=>{sobe=k;w.uForca.value=limita(k*1.6)},curva.suave)
  // O lobo se levanta contra a lua e uiva.
  toca('uivo',{x:pe.x});mov.sacode(.2);mov.anima(700,k=>{w.uVem.value=k},curva.passa);await mov.espera(420);aparece(w.uUiva,0,1,400);choque(naTela(ceu(),.3,.8,0),.035,1000);desvia(.006,700);mov.anima(800,k=>fera=k,curva.sai);await mov.espera(fx.calmo?520:900)
  // Os cinco dados.
  const lugares=fila(5,V(emPe()?-1.7:-2,0,.72),.62),ds=await rola(valores.slice(0,5),{de:pe.clone().add(V(.4,1.5,.3)),lugares,osso:[1.2,.95,.62]});await conta(ds,cor);if(total(ds))numero(mov,sucessos(total(ds)),V(emPe()?-1.7:-2,1.1,.8),'#ffd68a',1.15);await mov.espera(300)
  volta0(620);aparece(w.uForca,1,.4,500);const volta=foca(casa.clone().setY(0),[-.35,3,5],[-.3,.85,.1],{k:.62,ms:760}),alto=()=>mirar(alvo)
  // Duas patas enormes: a primeira cai da esquerda, a segunda da direita.
  const E=emPe()?4:4.5,golpeia=async(i,forca)=>{
   const p=obj9.patas[i],s=i?-1:1,pw=ligado(p,forte(cor,.75),0),alvoP=naTela(alto(),0,0,.75);pw.uAgarra.value=.12;pw.uOca.value=.3;p.scale.set(E*s,E,E)
   const pose=k=>{const a=mistura(-.12,-1.95,k),R0=E*.27;p.quaternion.copy(olha).multiply(gira(0,0,s*a)).multiply(gira(mistura(.35,-.35,k),Math.PI,0));p.position.copy(alvoP).add(V(s*(-1.95-Math.sin(a)*R0),-.6+Math.cos(a)*R0,.45*Math.sin(limita(k)*Math.PI)).applyQuaternion(olha))}
   pose(0);toca('pata',{x:x-s});await mov.anima(fx.calmo?260:360,k=>{pw.uForca.value=k;pose(-.12*k);pw.uAgarra.value=.12+.12*k},curva.sai);await mov.espera(70);toca('garra-rasga',{x,vel:1+i*.06})
   const rasga=ritmo(5,()=>part.emite(4,()=>({p:p.localToWorld(V(sorteia(.05),.2,.09)),v:naBola(.8),vida:sorteia(.2,.6),tam:sorteia(.02,.06),cor:forte(cor,sorteia(1,2.6)),tipo:FAISCA,ar:1.5})));let bateu=false
   await mov.anima(fx.calmo?230:170,k=>{pose(k);pw.uOca.value=.3*(1-k);p.updateMatrixWorld();rasga();if(!bateu&&k>.42){bateu=true;impacto(alvo,alto(),cor,{forca,n:i?110:60,som:i?1.1:.8});if(i){fere(alvo,dano,desgaste,aoAcertar);clareia(.18,[1,.8,.5],280);choque(alto(),.075,640)}
     const t=R.clone();t.material=R.material.clone();t.material.uniforms=T.UniformsUtils.clone(R.material.uniforms);const m=t.material.uniforms;m.uTempo=R.u.uTempo;t.visible=true;m.uForca.value=1;m.uK.value=0;m.uCor.value.setRGB(1.7,.55,.14);t.position.copy(naTela(alto(),0,0,.6+i*.05));t.quaternion.copy(olha).multiply(gira(0,0,s*.55));t.scale.setScalar(i?2.3:1.9);L.parent.add(t);mov.anima(1000,q=>m.uK.value=q).then(()=>{t.removeFromParent();t.material.dispose()})}},curva.entraSai)
   for(let j=0;j<5;j++)sol.solta('lasca',{p:alto().add(naBola(.3)),v:V(s*sorteia(.6,2.6),sorteia(.8,2.6),sorteia(1.2)),tam:sorteia(.06,.16),cor:[.2,.16,.12],vida:1.6})
   mov.anima(300,k=>{pw.uForca.value=1-k;pose(1+.12*k)}).then(()=>p.visible=false);await mov.espera(i?180:90)}
  await golpeia(0,.6);await golpeia(1,1);amb.anel(mov,casa,6.4,forte(cor,1.4),700);amb.onda(mov,casa,cor,1.9);fumo(alto(),9,[.06,.045,.03],{r:.45,tam:.6});lamp2.apaga()
  await mov.espera(420);volta(1000);recolhe(ds);aparece(amb.penumbra,.72,0,1000,curva.suave);await mov.anima(700,k=>{sobe=1-k*.7;w.uForca.value=.4*(1-k);fera=1-k},curva.suave);await para();L.visible=false;lamp.apaga();carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
  if(mata)await fx.derrotar(alvo)
 }

 // ---------- Clarividência ----------
 // A luz gira na bola de cristal, um olho se abre sobre o baralho e a carta de cima se mostra.
 // topo: a carta do baralho, de costas. Sem ela, só a visão. curta: as outras espiadas do mesmo feitiço.
 fx.clarividencia=async(carta,vitima,corpo,topo,{monte,curta=false,aoRevelar}={})=>{
  const cor=[.45,1.15,.85],b=obj9.bola,w=b.u,o=obj9.olho,F=obj9.facho,desfaz=await conjura(carta,cor,{alto:.3}),pm=(monte||V(emPe()?.95:2.15,.02,-.3)).clone(),lugar=V(emPe()?-1.2:-1.75,.86,-.35),lamp=amb.lampada(),lamp2=amb.lampada(),E=emPe()?1:1.12
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.66,900,curva.suave);corpo?.reage('conjura');const meio=lugar.clone().lerp(pm,.5).setY(0),volta=foca(meio,[.1,3.2,5.9],[.05,.95,-.1],{k:.72,ms:1100,larga:1.35})
  if(topo){topo.u.uDestaque.value=1;topo.poe({pos:pm,quat:DEITADA,giro:Math.PI,escala:1});topo.visivel(true)}
  w.uAcende.value=w.uOlho.value=0;w.uMira.value.set(0,0);b.some(0);b.brilha(.08,cor);toca('bola',{x:lugar.x});const reto=gira(.12,0,0);await voa(b,{de:carta.pos.clone().add(V(0,.4,0)),ate:lugar,q0:reto,q1:reto,e0:.3,e1:E,ms:curta?420:680,arco:.4,voltas:.5})
  const pinga=ritmo(26,()=>{if(w.uAcende.value>.2)part.emite(2,()=>{const a=sorteia(3.15),r=.62*E;return {p:lugar.clone().add(V(Math.cos(a)*r,sorteia(.45),Math.sin(a)*r)),v:V(-Math.sin(a)*.8,sorteia(.1,.6),Math.cos(a)*.8),vida:sorteia(.5,1.2),tam:sorteia(.012,.036),cor:Math.random()<.3?[1.2,1.2,.8]:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.5}})})
  const para=laco(()=>{b.position.copy(lugar).add(V(0,.02*Math.sin(mov.tempo*1.6),0));pinga();lamp.poe(lugar.clone().add(V(.2,.5,.9)),[.7,1,.75],3.6,.45*w.uAcende.value)})
  toca('bola-acende',{x:lugar.x});await mov.anima(curta?380:fx.calmo?620:950,k=>w.uAcende.value=k,curva.suave)
  // Os olhos de quem conjura ficam brancos, e outro olho se abre dentro do cristal.
  toca('olho-abre',{x:lugar.x});const olhos=corpo?.vivo?corpo.u.uOlhos.value:0;if(corpo?.vivo)mov.anima(500,k=>corpo.u.uOlhos.value=olhos+5*k);await mov.anima(360,k=>w.uOlho.value=k,curva.passa);if(!curta){await mov.espera(140);await mov.anima(260,k=>w.uMira.value.set(-.5*k,.1*k),curva.entraSai);await mov.espera(80)}await mov.anima(260,k=>w.uMira.value.set(mistura(curta?0:-.5,.85,k),mistura(.1,-.3,k)),curva.entraSai)
  // Ele aparece também em cima do baralho, e o olhar desce como um facho.
  const alto=pm.clone().add(V(0,1.75,-.35)),ow=ligado(o,cor,0),fw=ligado(F,cor,0),po=()=>{o.position.copy(alto).add(V(0,.03*Math.sin(mov.tempo*1.9),0));o.quaternion.copy(olha)};po();o.scale.set(2,2,1);ow.uAbre.value=0;ow.uMira.value.set(0,0);const corre=ritmo(6,()=>part.emite(5,()=>{const p=lugar.clone().add(naBola(.35)),vida=sorteia(.3,.55);return {p,v:alto.clone().sub(p).divideScalar(vida),vida,tam:sorteia(.02,.06),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO}}))
  await mov.anima(320,()=>corre());toca('olho-abre',{x:pm.x,v:.7,vel:1.25});choque(alto,.03,700);await mov.anima(460,k=>{ow.uForca.value=limita(k*2);ow.uAbre.value=k;po();lamp2.poe(alto.clone().add(V(0,-.3,.6)),cor,3.6,.5*k)},curva.passa)
  await mov.anima(240,k=>{ow.uMira.value.set(0,-.85*k);po()},curva.entraSai);F.position.copy(alto).add(V(0,-.1,.08));F.scale.set(.95,1.62,.95);toca('olhar-desce',{x:pm.x});await mov.anima(320,k=>{fw.uForca.value=.9*k;po()});amb.onda(mov,pm,cor,1.3)
  if(topo){
   // A carta de cima se solta, sobe pelo facho e vira de frente.
   mov.anima(500,k=>fw.uForca.value=.9-.75*k);const perto=naTela(pm.clone().setY(1),emPe()?-.4:.12,-.1,1.15);topo.u.uCorBorda.value.setRGB(...cor);aparece(topo.u.uBorda,0,1,300);topo.semSombra=true;await topo.vai(mov,{pos:pm.clone().add(V(0,.5,.1))},380,curva.sai);toca('carta-revela',{x:pm.x})
   await topo.vai(mov,{pos:perto,quat:olha.clone(),giro:0,escala:emPe()?1.28:1.45},560,curva.entraSai,{arco:.12});claroes(perto,cor,2,.9);clareia(.06,[.7,1,.85],300);aparece(topo.u.uBorda,1,.45,400);part.emite(40,()=>({p:perto.clone().add(V(sorteia(.8),sorteia(1.1),0).applyQuaternion(olha)),v:naBola(1),vida:sorteia(.4,1.1),tam:sorteia(.012,.036),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.4}));aoRevelar?.();const t0=mov.tempo;await mov.anima(fx.calmo?1300:curta?1500:1900,()=>{topo.pos.copy(perto).add(V(0,.02*Math.sin((mov.tempo-t0)*2),0));po()})
   toca('carta-revela',{x:pm.x,v:.5,vel:.85});aparece(topo.u.uBorda,.45,0,400);await topo.vai(mov,{pos:pm,quat:DEITADA,giro:Math.PI,escala:1},460,curva.entraSai,{arco:.2});topo.semSombra=false;toca('pousa',{x:pm.x})
  }else{numero(mov,'Visão',alto.clone().add(V(0,.75,.2)),'#b8ffe4',1.1);await mov.espera(700)}
  // O olho se fecha e a bola se apaga.
  toca('olho-fecha',{x:pm.x});volta(1000);aparece(amb.penumbra,.66,0,900,curva.suave);if(corpo?.vivo)mov.anima(500,k=>corpo.u.uOlhos.value=olhos+5*(1-k));mov.anima(260,k=>fw.uForca.value=(topo?.15:.9)*(1-k)).then(()=>F.visible=false);aparece(w.uOlho,1,0,320,curva.entra);await mov.anima(340,k=>{ow.uAbre.value=1-k;ow.uForca.value=1-curva.entra(k);po();lamp2.poe(alto,cor,3.6,.5*(1-k))},curva.entra);o.visible=false;await mov.anima(260,k=>w.uAcende.value=1-k);await para()
  await voa(b,{ate:carta.pos.clone().add(V(0,.2,0)),e1:.3,ms:440,arco:.3,voltas:0,cada:k=>b.some(limita(k*2.4-1.3))});b.visible=false;lamp.apaga();lamp2.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=0;if(topo)topo.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Projeção Astral ----------
 // O espírito caminha para fora do corpo, preso por fios de luz, e fica em outro lugar enquanto o corpo espera.
 // E: a projeção em curso. onde devolve o ponto da mesa em que o espírito está de pé.
 const AZUL=[.2,.62,1.15];let E=null,proxima=0
 const veste=(corpo,forca)=>{const d=obj.duplo(corpo);d.u.uModo.value=0;d.u.uInfla.value=.006;d.u.uForca.value=forca;d.u.uAbre.value=1;d.u.uTrinca.value=0;d.u.uCor.value.setRGB(...AZUL);d.mostra(true);return d}
 const peitoAlma=(corpo,p)=>p.clone().add(V(0,corpo?.vivo?corpo.dados.altura*corpo.dados.escala*.62:.95,.12))
 fx.espectro={
  get ativo(){return !!E},get de(){return E?.quem},
  // Começa sem cena, para quem entra na partida com a projeção em curso.
  liga(quem,vitima,corpo,onde){if(E?.quem===quem){E.onde=onde;return}fx.espectro.apaga();E={quem,vitima,corpo,onde,forca:0,fios:.35};mov.anima(700,k=>{if(E)E.forca=k})},
  // Um passo por quadro, fora das cenas e dentro delas. escondido: outra cena está usando o espírito.
  passo(escondido=false){
   if(!E)return
   const {vitima,corpo,onde}=E,vivo=corpo?.vivo,S=obj9.seda,s=S.u,p=onde();vitima.u.uSemCor.value=.5*E.forca
   if(escondido){if(!E.oculto){E.oculto=true;if(vivo)obj.duplo(corpo).solta();S.visible=false}return}
   if(E.oculto!==false){E.oculto=false;if(vivo)veste(corpo,E.forca);ligado(S,forte(AZUL,.6));s.uEscuro.value=0;s.uEnrola.value=0;s.uSolto.value=.5;s.uLarga.value=.05;s.uAte.value=1.1;s.uDe.value=-.1;s.uRaioB.value=.12}
   const pe=peDe(vitima,corpo),pa=p.clone().add(V(0,.05+.035*Math.sin(mov.tempo*1.5),vivo?corpo.recuo:0));if(vivo){const d=obj.duplo(corpo);d.u.uForca.value=.92*E.forca;d.leva(pe,pa)}else if(esp&&mov.tempo>proxima){proxima=mov.tempo+3.6;const a=esp.espiritos;a.u.uCor.value.setRGB(.2,.6,1);a.u.uClaro.value.setRGB(.6,.95,1);const eu=E;a.solta({caminho:(t,q)=>q.copy(eu.onde()).add(V(0,.95,.2)),vida:4.6,escala:.8,brilho:k=>Math.min(1,k*6,(1-k)*6)*(E===eu?E.forca:0)})}
   s.uA.value.copy(peitoAlma(corpo,pe));s.uB.value.copy(peitoAlma(corpo,pa));s.uForca.value=E.fios*E.forca
   if(Math.random()<.35)part.emite(1,()=>({p:pa.clone().add(V(sorteia(.35),sorteia(.05,1.7),sorteia(.2))),v:V(sorteia(.1),sorteia(.15,.6),0),vida:sorteia(.6,1.5),tam:sorteia(.012,.032),cor:forte(AZUL,sorteia(.7,2)),tipo:BRILHO,turb:.35}))
  },
  // Outra cena com quem está projetado: o corpo vai para lá, fora de vista, e o espírito repete os gestos dele.
  empresta(){
   if(!E)return ()=>{};const e=E,{onde,fios,corpo}=e,pele=[],duplos=new Set(obj.duplo(corpo).malhas);corpo.raiz.traverse(o=>{if(o.isMesh&&o.visible&&!duplos.has(o)){pele.push(o);o.visible=false}})
   e.onde=()=>e.vitima.pos.clone();e.fios=0;return ()=>{for(const o of pele)o.visible=true;e.onde=onde;e.fios=fios}
  },
  apaga(){if(!E)return;const e=E;E=null;e.vitima.u.uSemCor.value=0;if(e.corpo?.vivo)obj.duplo(e.corpo).solta();obj9.seda.visible=false},
  // O espírito volta correndo pelos fios e entra no corpo.
  async volta(){
   if(!E)return;const e=E,de=e.onde(),pe=peDe(e.vitima,e.corpo),L=de.distanceTo(e.vitima.pos),via=new T.QuadraticBezierCurve3(de.clone(),de.clone().lerp(e.vitima.pos,.5).setY(.9),e.vitima.pos.clone()),q=V();toca('proj-volta',{x:de.x});e.fios=.9
   e.onde=()=>q.clone();q.copy(de);const cauda=ritmo(8,()=>part.emite(4,()=>({p:peitoAlma(e.corpo,q).add(naBola(.35)),v:naBola(.3),vida:sorteia(.4,1),tam:sorteia(.02,.06),cor:forte(AZUL,sorteia(.6,1.8)),tipo:BRILHO,turb:.3})))
   await mov.anima(limita(360+L*45,420,900),k=>{via.getPoint(k,q);cauda()},curva.entraSai);const p=peitoAlma(e.corpo,pe);toca('alma-chega',{x:pe.x,v:.7});choque(p,.035,600);amb.anel(mov,V(pe.x,0,pe.z),4.6,forte(AZUL,1.2),650);claroes(p,AZUL,2,.9);e.corpo?.reage('alivio');await mov.anima(320,k=>e.forca=1-k);if(E===e)fx.espectro.apaga()
  }
 }
 fx.projecao=async(carta,quem,vitima,corpo,{destino,onde=()=>destino.clone(),aoChegar}={})=>{
  fx.espectro.apaga();const cor=AZUL,eu=vitima.pos.clone(),vivo=corpo?.vivo,desfaz=await conjura(carta,cor,{alto:.5}),S=obj9.seda,s=S.u,pe=peDe(vitima,corpo),lamp=amb.lampada();carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.58,900,curva.suave);corpo?.reage('conjura')
  // Primeiro a luz junta no peito.
  toca('proj-sai',{x:eu.x});const junta=ritmo(12,()=>part.emite(4,()=>{const ate=peitoAlma(corpo,pe),p=ate.clone().add(naBola(1.1)),vida=sorteia(.4,.7);return {p,v:ate.sub(p).divideScalar(vida),vida,tam:sorteia(.014,.045),cor:forte(cor,sorteia(.7,2.2)),tipo:BRILHO}}));const volta=foca(eu.clone().setY(0),[.4,2.6,5],[.45,1.05,0],{k:.66,ms:900});await mov.anima(fx.calmo?420:700,k=>{junta();lamp.poe(peitoAlma(corpo,pe).add(V(0,.2,.7)),cor,3.4,.6*k)})
  const e=E={quem,vitima,corpo,forca:0,fios:0,onde:()=>q.clone()},q=eu.clone();let passos=0
  // Dois passos para fora do corpo. Os fios se esticam entre os dois.
  const sai=eu.clone().add(V(emPe()?.75:1.05,0,.35));mov.anima(700,k=>{if(E===e)e.fios=k});await mov.anima(fx.calmo?620:1000,k=>{e.forca=limita(k*2.2);q.lerpVectors(eu,sai,k);q.y=eu.y+.05*Math.sin(k*VOLTA);lamp.poe(peitoAlma(corpo,q).add(V(0,.2,.7)),cor,3.4,.3);if(passos<2&&k>passos*.5+.25){passos++;toca('proj-passo',{x:q.x});amb.anel(mov,V(q.x,0,q.z+(vivo?corpo.recuo:0)),1.5,forte(cor,.9),600)}},curva.suave)
  await mov.espera(fx.calmo?120:340);volta(700)
  // Depois ele atravessa o mapa, com o corpo parado lá atrás.
  const fim=destino.clone().setY(eu.y),L=sai.distanceTo(fim),via=new T.CatmullRomCurve3([sai,sai.clone().lerp(fim,.3).setY(eu.y+.7),sai.clone().lerp(fim,.75).setY(eu.y+.55),fim],false,'centripetal'),cauda=ritmo(8,()=>part.emite(4,()=>({p:peitoAlma(corpo,q).add(V(sorteia(.35),sorteia(-.7,.5),0)),v:naBola(.25),vida:sorteia(.5,1.4),tam:sorteia(.02,.07),cor:forte(Math.random()<.3?[.7,1.1,1.2]:cor,sorteia(.5,1.6)),tipo:BRILHO,turb:.35})))
  toca('alma-voa',{x:0});await mov.anima(limita(620+L*70,800,1700),k=>{via.getPoint(k,q);cauda();lamp.poe(peitoAlma(corpo,q).add(V(0,.2,.7)),cor,3.6,.6)},t=>mistura(t,curva.entraSai(t),.7))
  q.copy(fim);const chao=V(fim.x,0,fim.z);toca('proj-chega',{x:fim.x});mov.sacode(.25);clareia(.08,[.6,.85,1],300);choque(peitoAlma(corpo,q),.04,700);amb.anel(mov,chao,5.4,forte(cor,1.3),800);amb.onda(mov,chao,cor,1.8);claroes(peitoAlma(corpo,q),cor,2,1.1);part.emite(50,()=>{const a=sorteia(3.15);return {p:V(fim.x+Math.cos(a)*.7,.05,fim.z+Math.sin(a)*.7),v:V(0,sorteia(.7,2.6),0),vida:sorteia(.5,1.4),tam:sorteia(.014,.042),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.25}});numero(mov,'Ação extra',chao.clone().add(V(0,1.95,.3)),'#a9dcff',1.1);aoChegar?.()
  if(E===e)e.onde=onde;mov.anima(900,k=>e.fios=1-.65*k);await mov.espera(fx.calmo?420:900);aparece(amb.penumbra,.58,0,900,curva.suave);mov.anima(500,k=>lamp.poe(peitoAlma(corpo,q),cor,3.6,.6*(1-k)));await mov.espera(300);lamp.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await desfaz()
 }

 // ---------- Intuição de Caçador ----------
 // Neve, aurora e um arco. A flecha de luz atravessa o mapa e deixa a marca no alvo. A carta vai junto.
 const nevando=(p,larg=5)=>ritmo(9,()=>part.emite(3,()=>({p:p.clone().add(V(sorteia(larg),sorteia(.6,3.4),sorteia(-1.4,1.6))),v:V(-sorteia(1.2,2.6),-sorteia(.5,1.2),sorteia(.4)),vida:sorteia(.9,1.7),tam:sorteia(.012,.045),cor:[.75,.9,1],tipo:BRILHO,turb:.6})))
 fx.cacador=async(carta,alvo,vitima,corpo,{aoMarcar}={})=>{
  const cor=[.28,1.3,.4],casa=centroDe(alvo),d3=alvo.corpo3d?.vivo?alvo.corpo3d:null,pe=peDe(vitima,corpo),u=alvo.u,A=obj9.arco,a=A.u,F=obj9.flecha,Lu=obj9.lume,M=obj9.marca,G=obj9.aurora,lamp=amb.lampada(),lamp2=amb.lampada(),desfaz=await conjura(carta,cor,{alto:.32});alvo.casa=casa.clone()
  carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.7,1000,curva.suave);const volta=foca(pe.clone().setY(0),[.75,2.4,5.4],[.75,1.15,0],{k:.74,ms:1100})
  const gw=ligado(G,[1,1,1],0);G.position.copy(naTela(pe.clone().setY(1.4),1,3.1,-2.4));G.quaternion.copy(olha);G.scale.set(10,3.6,1);const neva=nevando(pe.clone().add(V(.6,0,0)),4.4);let frio=1,noAr=false
  // O arco se forma na mão, já virado para a presa.
  const alto=()=>mirar(alvo),lugar=pe.clone().add(V(emPe()?.75:.9,1.42,.55)),qa=mirando(lugar,alto()),E=emPe()?1.02:1.15,p1=V();A.quaternion.copy(qa);A.position.copy(lugar);A.scale.setScalar(E);A.some(1);A.visible=true;a.uPuxa.value=0;a.uVerde.value=.4;A.corda.u.uTreme.value=0;F.brilha(0,cor);F.some(1);F.scale.setScalar(E)
  const fio=V(0,0,1.32*E);const para=laco(()=>{if(frio>.03)neva();if(!noAr){A.updateMatrixWorld(true);F.position.copy(A.encaixe()).add(fio.clone().applyQuaternion(qa));F.quaternion.copy(qa)}Lu.position.copy(F.position);Lu.quaternion.copy(olha);lamp.poe(lugar.clone().add(V(.1,.3,.6)),cor,3.6,.5*a.uVerde.value)})
  toca('aurora',{x:pe.x});corpo?.reage('conjura');mov.anima(1100,k=>gw.uForca.value=.85*k,curva.suave);toca('arco-surge',{x:lugar.x});await mov.anima(fx.calmo?520:800,k=>A.some(1-k),curva.suave)
  F.visible=true;const lw=ligado(Lu,cor,0);lw.uLongo.value=1.2;Lu.scale.setScalar(1.1);await mov.anima(300,k=>{F.some(1-k);lw.uForca.value=.6*k})
  // Verga devagar e segura o fôlego.
  toca('arco-verga',{x:lugar.x});const junta=ritmo(12,()=>part.emite(3,()=>{const p=F.position.clone().add(naBola(.8)),vida=sorteia(.25,.5);return {p,v:F.position.clone().sub(p).divideScalar(vida),vida,tam:sorteia(.012,.036),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO}}));await mov.anima(fx.calmo?620:900,k=>{a.uPuxa.value=k;a.uVerde.value=.4+.6*k;junta();lw.uForca.value=.6+.5*k;Lu.scale.setScalar(1.1+.5*k)},curva.suave);await mov.anima(fx.calmo?160:360,()=>{A.position.copy(lugar).add(naBola(.006));junta()})
  // Solta.
  corpo?.reage('gesto');toca('flecha-solta',{x:lugar.x});noAr=true;mov.sacode(.3);desvia(.008);claroes(F.position,cor,2,.9);mov.anima(90,k=>a.uPuxa.value=1-k);A.corda.u.uTreme.value=1;mov.anima(500,k=>A.corda.u.uTreme.value=1-k);volta(620);mov.anima(700,k=>gw.uForca.value=.85*(1-.7*k))
  const p0=F.position.clone(),fim=alto(),L=p0.distanceTo(fim),via=new T.QuadraticBezierCurve3(p0,p0.clone().lerp(fim,.5).add(V(0,.25+L*.07,0)),fim),tg=V(),fita=obj.fita;fita.material.uniforms.uCor.value.setRGB(...cor);fita.comeca();const cauda=ritmo(4,()=>part.emite(5,()=>({p:F.position.clone().add(naBola(.08)),v:naBola(.5),vida:sorteia(.3,.9),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.7,2.4)),tipo:Math.random()<.5?FAISCA:BRILHO,turb:.4})))
  toca('flecha-voa',{x:0});await mov.anima(limita(220+L*34,300,720),k=>{via.getPoint(k,F.position);via.getTangent(Math.min(k,.99),tg);F.quaternion.copy(mirando(V(),tg));cauda();lamp2.poe(F.position,cor,3.6,.8);const n=naTela(V(),0,.05,0);fita.poe(F.position.clone().add(n),F.position.clone().sub(n))},t=>mistura(t,curva.entra(t),.35));mov.anima(260,k=>fita.material.uniforms.uForca.value=1-k).then(()=>fita.visible=false)
  toca('flecha-acerta',{x:fim.x});impacto(alvo,fim.clone(),cor,{forca:.55,n:50,som:.6});d3?.sofre(.5);choque(fim,.05,620);amb.anel(mov,casa,4.6,forte(cor,1.2),640);F.visible=false;apaga(Lu,260);frio=0;apaga(G,800)
  // A marca se desenha em cima dele e afunda no corpo.
  const perto=foca(casa.clone().setY(0),[-.2,3,4.9],[0,.8,0],{k:.6,ms:620}),mw=ligado(M,cor);mw.uAbre.value=mw.uQueima.value=0;const giro={a:0},po=()=>{M.position.copy(naTela(alto(),0,d3?.05:0,d3?.75:.45));M.quaternion.copy(olha).multiply(gira(0,0,giro.a))};M.scale.setScalar(d3?2.3:1.9);toca('marca',{x:casa.x});await mov.anima(fx.calmo?560:820,k=>{mw.uAbre.value=k;mw.uQueima.value=Math.sin(k*Math.PI);giro.a=1.2*(1-k);po();lamp2.poe(alto().add(V(0,.3,.7)),cor,3.6,.3)},curva.sai);numero(mov,'Marcado',alto().add(V(.05,d3?.8:.8,.5)),'#a9ffb8',1.1);aoMarcar?.();await mov.espera(260)
  // A carta voa até o monstro e fica presa embaixo dele.
  const cp=carta.pos.clone();desfaz();carta.semSombra=true;toca('desliza',{x:cp.x});await mov.espera(60);mov.anima(420,k=>A.some(k)).then(()=>A.visible=false);await carta.vai(mov,{pos:casa.clone().add(V(.35,.012,.42)),quat:DEITADA.clone().multiply(gira(0,0,-.22)),escala:.62},640,curva.entraSai,{arco:1.1,dobra:.2});toca('pousa',{x:casa.x})
  mov.anima(520,k=>{giro.a=-.5*k;M.scale.setScalar((d3?2.3:1.9)*(1-.35*k));mw.uForca.value=1-k;po();lamp2.poe(alto(),cor,3.6,.3*(1-k))},curva.entra).then(()=>M.visible=false);await mov.espera(560);mov.anima(360,k=>carta.u.uDissolve.value=k);await mov.espera(300);perto(900);aparece(amb.penumbra,.7,0,900,curva.suave);await para();lamp.apaga();lamp2.apaga();carta.u.uDestaque.value=u.uDestaque.value=vitima.u.uDestaque.value=0
 }
 // A presa caiu: a marca estoura e a carta volta para quem deu o golpe, com uma pista.
 fx.presa=async(carta,lugar,vitima,corpo,{pista=false,aoVoltar}={})=>{
  const cor=[.28,1.3,.4],M=obj9.marca,w=ligado(M,cor,0),alto=lugar.clone().setY(.75),lamp=amb.lampada(),fim=carta.casa?.clone()||peDe(vitima,corpo).add(V(1.6,0,.9)),neva=nevando(lugar,2.6);carta.poe({pos:lugar.clone().add(V(.2,.03,.3)),quat:DEITADA,escala:.62,giro:0});carta.u.uDissolve.value=1;aparece(amb.penumbra,0,.5,500)
  w.uAbre.value=1;w.uQueima.value=0;M.position.copy(naTela(alto,0,0,.4));toca('marca',{x:lugar.x,vel:1.15});await mov.anima(480,k=>{w.uForca.value=k;w.uQueima.value=k;M.quaternion.copy(olha).multiply(gira(0,0,.6*k));M.scale.setScalar(2.2-.7*k);lamp.poe(alto.clone().add(V(0,.3,.6)),cor,3.8,.8*k);neva()},curva.suave)
  toca('marca-estoura',{x:lugar.x});mov.sacode(.4);clareia(.1,[.6,1,.7],280);choque(alto,.06,680);claroes(alto,cor,2,1.1);amb.anel(mov,lugar,5.4,forte(cor,1.3),700);part.emite(70,()=>({p:alto.clone().add(naBola(.3)),v:naBola(1).normalize().multiplyScalar(sorteia(1,4.4)),vida:sorteia(.4,1.3),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.8,2.8)),tipo:Math.random()<.5?FAISCA:BRILHO,ar:1.6,turb:.4}));mov.anima(300,k=>{w.uForca.value=1-k;M.scale.setScalar(1.5+1.6*k)},curva.sai).then(()=>M.visible=false)
  await mov.anima(260,k=>carta.u.uDissolve.value=1-k);carta.u.uCorBorda.value.setRGB(...cor);aparece(carta.u.uBorda,0,.8,240);toca('carta-volta',{x:lugar.x});const rastro=ritmo(8,()=>part.emite(3,()=>({p:carta.pos.clone().add(naBola(.35)),v:naBola(.3),vida:sorteia(.4,1),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO,turb:.3})));await carta.vai(mov,{pos:fim.clone().add(V(0,.6,.2)),quat:DEITADA.clone().multiply(gira(.4,0,0)),escala:1.05},760,curva.entraSai,{arco:1.2,dobra:.25,durante:()=>{rastro();lamp.poe(carta.pos.clone().setY(1),cor,3.4,.5)}});corpo?.reage('gesto')
  if(pista){toca('pista',{x:fim.x});numero(mov,'+1 Pista analisada',fim.clone().add(V(0,1.75,.2)),'#b6ffc4',1.05);amb.anel(mov,fim.clone().setY(0),3,forte(cor,1),520)}aoVoltar?.();await carta.vai(mov,{pos:fim,quat:DEITADA,escala:1},220,curva.entra);toca('pousa',{x:fim.x});aparece(carta.u.uBorda,.8,0,500);aparece(amb.penumbra,.5,0,700,curva.suave);await mov.espera(pista?520:260);lamp.apaga()
 }
 return fx
}
