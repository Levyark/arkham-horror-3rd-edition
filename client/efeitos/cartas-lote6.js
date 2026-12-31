// Itens de expansão: fx.pedra, fx.verdadeira, fx.mapaArkham, fx.camera, fx.enciclopedia, fx.pimenta, fx.elixir, fx.mascara, fx.disfarce e fx.sorte.
// O Taco de Beisebol entra como estilo de fx.atacar. Os resultados dos dados chegam prontos.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,PETALA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'
import {DEITADA} from './carta.js'

const VOLTA=Math.PI*2

export function criarLote6({fx,mov,part,amb,obj,obj3,obj4,obj8,sol,cena,camera,lente,numero}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,impacto,olha,conjura,choque,fumo,centroDe,naTela,peDe,peitoDe,maoDe,investe,fila,rola,acende,escurece,conta,recolhe,sucessos,total,quina,foca,ergue,voa,forja,soma,faiscas,poeFicha,revelaFicha,levaFicha,LADO,emPe,TAM}=fx.pecas
 const {dados,fios}=obj3,DELADO=new T.Quaternion().setFromAxisAngle(V(0,1,0),-Math.PI/2).multiply(DEITADA)
 // Repete um quadro de animação até alguém mandar parar.
 const laco=fn=>{let vai=true;const fim=(async()=>{while(vai)await mov.anima(100,fn)})();return ()=>{vai=false;return fim}}
 // Um fio de luz pronto para seguir um caminho.
 const fio=(i,cor,luz=.7)=>{const f=fios[i],w=f.material.uniforms;w.uCor.value.setRGB(...cor);w.uLuz.value=luz;w.uForca.value=1;w.uAte.value=w.uDe.value=0;f.visible=true;return [f,w]}
 const apagaFio=f=>{f.visible=false;f.material.uniforms.uForca.value=0;f.material.uniforms.uAte.value=1;f.material.uniforms.uDe.value=0}
 // O brilho em estrela da tampa da bússola, da lente e do vidro.
 async function pisca(p,cor,tam=1.6,ms=620,forca=1){const b=obj8.brilho,w=b.u;b.visible=true;w.uCor.value.setRGB(...cor);b.quaternion.copy(olha);b.position.copy(p);await mov.anima(ms,(_,k)=>{const f=Math.sin(Math.min(1,k*1.15)*Math.PI)**1.5;b.scale.setScalar(tam*(.45+.75*f));w.uForca.value=forca*f});b.visible=false}
 // Os dados escolhidos saem da mesa, giram num anel e voltam com outra face.
 async function relanca(lista,novos,{centro,raio=1.15,giro=1.4,cor,ms=1500,cada,caindo}){
  const de=lista.map(d=>({p:d.m.position.clone(),q:d.m.quaternion.clone(),e:V(sorteia(),sorteia(.5),sorteia()).normalize()})),g=new T.Quaternion(),q=V(),alvo=novos.map(v=>dados.face(v,sorteia(.4)))
  await mov.anima(fx.calmo?ms*.7:ms,(_,k)=>{cada?.(k);lista.forEach((d,i)=>{
   const sobe=curva.suave(limita(k*3)),a=i/lista.length*VOLTA+k*VOLTA*giro+.6;q.set(Math.cos(a)*raio,Math.sin(a)*raio,.25).applyQuaternion(olha).add(centro())
   d.m.position.lerpVectors(de[i].p,q,sobe);d.m.quaternion.copy(de[i].q).premultiply(g.setFromAxisAngle(de[i].e,(fx.calmo?2:13)*curva.entra(limita(k*1.4))+k*4))
   if(Math.random()<.5)part.emite(1,()=>({p:d.m.position.clone().add(naBola(.2)),v:naBola(.3),vida:sorteia(.3,.7),tam:sorteia(.014,.04),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO}))})})
  await Promise.all(lista.map(async(d,i)=>{
   await mov.espera(i*90);const p0=d.m.position.clone(),q0=d.m.quaternion.clone(),e=de[i].e;d.v=novos[i]
   await mov.anima(420,(_,k)=>{d.m.position.lerpVectors(p0,d.p,curva.entra(k));d.m.quaternion.slerpQuaternions(q0,alvo[i],curva.suave(k)).premultiply(g.setFromAxisAngle(e,VOLTA*1.5*(1-k)));if(k>.8)d.m.position.y=Math.max(d.m.position.y,quina(d.m.quaternion))})
   d.m.position.copy(d.p);d.m.quaternion.copy(alvo[i]);toca('dado',{x:d.p.x});poeira(d.p.clone().setY(0),.4,.4,7,[.2,.18,.14]);caindo?.(d,i)
   await mov.anima(170,(_,k)=>{d.m.position.y=d.p.y+.13*Math.sin(k*Math.PI)});d.m.position.copy(d.p)}))
 }

 Object.assign(fx.pecas,{relanca,laco,pisca})

 // ---------- Pedra de Proteção ----------
 // A pedra bebe um espólio, as marcas acendem e o halo verde da ilustração arranca os dados da mesa.
 fx.pedra=async(carta,{valores=[2,5,1,3],quais=[0,2,3],novos=[6,4,5],aoRerrolar}={})=>{
  const cor=[.16,1.25,.42],o=obj8.pedra,h=obj8.halo,u=o.u,w=h.u,centro=V(-1.7,0,-.62),guarda=await ergue(carta,cor),x=centro.x,lamp=amb.lampada()
  aparece(amb.penumbra,0,.62,1000,curva.suave);const volta=foca(centro,[.35,2.9,5.1],[.05,.95,-.2],{k:.72,ms:1100})
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro,valores.length>5?.66:.76)}),vao=quais.map(i=>ds[i]).filter(Boolean)
  for(const d of ds)if(vao.includes(d))escurece(d,.55);else if(d.v>=fx.sucesso)acende(d,cor);else escurece(d)
  // A pedra se levanta por trás dos dados.
  const alto=()=>naTela(V(centro.x,1.62,centro.z-.5),0,.03*Math.sin(mov.tempo*1.7),-.3),q1=()=>olha.clone().multiply(gira(-.08+.04*Math.sin(mov.tempo*1.1),.2*Math.sin(mov.tempo*.8),.05))
  o.some(0);o.brilha(.15,cor);u.uAcende.value=u.uVeio.value=0;toca('pedra-surge',{x})
  await voa(o,{de:carta.pos.clone(),ate:alto(),q0:carta.raiz.quaternion.clone(),q1:q1(),e0:.4,e1:1.08,ms:820,arco:.5,voltas:1})
  let luz=0;const para=laco(()=>{o.position.copy(alto());o.quaternion.copy(q1());h.position.copy(naTela(o.position,0,0,-.35));h.quaternion.copy(olha);lamp.poe(naTela(o.position,0,-.2,.8),cor,4.6,.34*luz*(.9+.1*Math.sin(mov.tempo*9)))})
  // O espólio: uma peça antiga se quebra em luz e entra na estrela.
  numero(mov,'−1 Espólio',o.position.clone().add(V(1.35,-.55,.4)),'#ffd68a',.95);toca('pedra-bebe',{x})
  part.emite(70,i=>{const a=i/70*VOLTA*3,r=sorteia(1.2,2.1),p=naTela(o.position,Math.cos(a)*r,Math.sin(a)*r,.5),vida=sorteia(.4,.75);return {p,v:o.position.clone().sub(p).divideScalar(vida).add(naBola(.4)),vida,tam:sorteia(.014,.05),cor:i%3?[1.7,1,.35]:forte(cor,2.2),tipo:i%4?BRILHO:FAISCA,atraso:i/70*.25}})
  await mov.anima(620,k=>{u.uVeio.value=k;luz=.4*k},curva.suave)
  toca('pedra-estrela',{x});mov.sacode(.32);clareia(.09,[.5,1,.65],420);choque(o.position,.03,800);aparece(u.uAcende,0,.6,260,curva.passa);o.brilha(.2,cor);luz=1
  h.visible=true;w.uForca.value=.62;w.uCor.value.setRGB(...cor);h.scale.setScalar(6.2);amb.onda(mov,centro,cor,1.8);await mov.anima(520,k=>w.uAbre.value=.62*k,curva.sai)
  // A luz varre a mesa e leva os dados para o anel.
  toca('pedra-dados',{x});vao.forEach(d=>{aparece(d.u.uApaga,d.u.uApaga.value,0,300);d.u.uCor.value.setRGB(...cor);aparece(d.u.uBrilha,0,1.1,300)})
  await relanca(vao,novos,{centro:()=>o.position,raio:1.42,giro:1.5,cor,ms:1550,cada:k=>{w.uAbre.value=.62+.3*Math.sin(k*Math.PI)}})
  vao.forEach(d=>aparece(d.u.uBrilha,1.1,0,420));mov.sacode(.12);await conta(vao,cor);if(total(ds))numero(mov,sucessos(total(ds)),centro.clone().add(V(0,.95,.35)),'#a9ffc4',1.2);aoRerrolar?.(ds.map(d=>d.v))
  await mov.espera(760);toca('pedra-surge',{x,v:.6,vel:1.12});mov.anima(620,k=>{w.uAbre.value=.62+.38*k;w.uForca.value=.62*(1-k)}).then(()=>{h.visible=false});mov.anima(500,k=>{u.uAcende.value=.6*(1-k);u.uVeio.value=1-k;luz=1-k})
  volta(1000);recolhe(ds);aparece(amb.penumbra,.62,0,900,curva.suave);await mov.espera(160);await para();await voa(o,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:560,arco:.3,voltas:0,cada:k=>o.some(limita(k*2.6-1.6))})
  o.visible=false;lamp.apaga();await guarda()
 }

 // ---------- Mágica Verdadeira ----------
 // O fogo verde rompe as páginas em forma de mão. Ela solta os dados da carta e faz cada seis valer por dois.
 fx.verdadeira=async(carta,vitima,corpo,{valores=[4,6],extras=[5,3,6],aoSomar}={})=>{
  const cor=[.62,1.35,.14],b=obj4.livro,m=obj8.maoVerde,mu=m.u,fogos=obj8.labaredas,pe=peDe(vitima,corpo),desfaz=await conjura(carta,forte(cor,.45),{alto:.32}),centro=V(-1.4,0,-1.05),lugar=centro.clone().add(V(0,.16,0)),E=emPe()?1.05:1.32,lamp=amb.lampada()
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.68,1000,curva.suave);const volta=foca(centro,[.2,3.1,5.4],[-.05,.85,.05],{k:.7,ms:1200})
  b.veste('tomo',[.085,.055,.03],[.7,1.6,.2]);b.u.uPag.value=obj8.rito;b.brilha(.2,cor);b.visible=true;toca('livro-voa',{x:carta.pos.x})
  const deita=gira(-Math.PI/2+.2,0,0),em=olha.clone();await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,0,.85,.2),q0:carta.raiz.quaternion.clone(),q1:em,e0:.4,e1:E,ms:720,arco:.7,voltas:1})
  toca('livro-abre',{x:lugar.x});const p0=b.position.clone();await mov.anima(520,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(em,deita,k)},curva.entraSai);toca('pousa',{x:lugar.x});poeira(lugar.clone().setY(0),1.7,1.2,18)
  // As páginas ficam verdes por dentro e fervem.
  let fogo=0,alto=0,luz=0;const base=()=>b.localToWorld(V(0,-.02,.12))
  const brasas=ritmo(9,()=>{const n=Math.round(4*fogo);if(n)part.emite(n,()=>({p:base().add(V(sorteia(.7),.05,sorteia(.35))),v:V(sorteia(.4),sorteia(.9,3.2),sorteia(.3)),vida:sorteia(.5,1.4),tam:sorteia(.012,.05),cor:Math.random()<.3?[1.6,1.7,.8]:forte(cor,sorteia(.8,2.6)),tipo:Math.random()<.4?FAISCA:BRILHO,turb:.8,g:.4}))})
  const pos=V(),qm=new T.Quaternion();let tremor=0
  const para=laco(()=>{brasas();const p=base();fogos.forEach((f,i)=>{f.visible=fogo>.02;f.position.copy(p).add(V([0,-.42,.4][i],0,[0,.05,-.04][i]));f.quaternion.copy(olha);f.scale.set([1.75,1.1,1.1][i],[2.2,1.35,1.5][i]*(.35+.65*fogo),1);f.u.uForca.value=Math.min(1,fogo*1.4)*[.85,.6,.6][i]*(1-.88*alto)})
   m.visible=alto>.02;mu.uForca.value=limita(alto*2.4);pos.copy(p).add(V(0,mistura(-.55,.42,alto),.12));m.position.copy(pos).add(naBola(.015*tremor));m.quaternion.copy(olha).multiply(qm.setFromEuler(new T.Euler(-.12+.06*Math.sin(mov.tempo*1.9),Math.PI+.16*Math.sin(mov.tempo*1.3),.07*Math.sin(mov.tempo*1.6))));m.scale.setScalar(5.6)
   lamp.poe(p.clone().add(V(0,1.1,.7)),cor,5.4,(.1*fogo+.2*alto+luz)*(.85+.15*Math.sin(mov.tempo*17)))})
  toca('chama-verde',{x:lugar.x});mov.anima(700,k=>{b.u.uAcende.value=k});await mov.anima(620,k=>fogo=.45*k)
  corpo?.reage('conjura');toca('mao-chama',{x:lugar.x});mov.sacode(.42);clareia(.1,[.8,1,.4],380);choque(lugar.clone().setY(1),.035,850);amb.onda(mov,lugar,cor,1.9);mu.uAgarra.value=.95
  mov.anima(420,k=>fogo=mistura(.45,1,k));await mov.anima(fx.calmo?600:760,k=>{alto=k;tremor=1-k},curva.sai)
  // Fecha o punho em volta da luz e abre de uma vez.
  await mov.espera(140);await aparece(mu.uAgarra,.95,0,260,curva.passa);const palma=()=>naTela(m.position,0,.5,.35)
  part.emite(60,()=>({p:palma(),v:naBola(1).normalize().multiplyScalar(sorteia(1,4.6)),vida:sorteia(.3,.9),tam:sorteia(.014,.045),cor:forte(cor,sorteia(1,3)),tipo:Math.random()<.5?FAISCA:BRILHO,ar:2}))
  const n=valores.length+extras.length,lugares=fila(n,centro.clone().add(V(0,0,1.62)),Math.min(.66,3.9/Math.min(6,n))),ds=await rola(valores,{de:carta.pos.clone(),lugares:lugares.slice(0,valores.length)})
  const ex=await forja(extras,{ini:valores.length,lugares:lugares.slice(valores.length),de:palma,cor,osso:[.75,1.2,.35],som:'chama-dado'});numero(mov,'+'+extras.length,ex.at(-1)?.p.clone().add(V(.1,.6,0))||palma(),'#dcff8a',1.1)
  await mov.espera(140);const todos=ds.concat(ex);await conta(todos,cor)
  // Cada seis: um dedo de fogo desce, toca o dado, e dele sai um gêmeo de chamas.
  const seis=todos.filter(d=>d.v===6),gemeos=[];if(seis.length){
   await Promise.all(seis.map(async(d,i)=>{
    await mov.espera(i*260);const de=palma(),q=V(),via=new T.QuadraticBezierCurve3(de,de.clone().lerp(d.p,.5).add(V(sorteia(.4),.9,.3)),d.p.clone().setY(.3)),corre=ritmo(5,()=>part.emite(6,()=>({p:q.clone().add(naBola(.08)),v:naBola(.5).add(V(0,.5,0)),vida:sorteia(.2,.6),tam:sorteia(.03,.1),cor:forte(cor,sorteia(.7,2)),tipo:BRILHO})))
    toca('chama-dobra',{x:d.p.x,vel:1+i*.08});await mov.anima(300,k=>{via.getPoint(k,q);corre()},curva.entra);mov.sacode(.2);amb.anel(mov,d.p,2.4,forte(cor,1.1),480);amb.clarao(mov,d.p.clone().setY(.7),cor,2.6,460,.8);part.emite(26,()=>({p:d.p.clone(),v:V(sorteia(1.3),sorteia(.8,3),sorteia(1.3)),vida:sorteia(.3,.9),tam:sorteia(.014,.045),cor:forte(cor,sorteia(1,3)),tipo:FAISCA,g:-3}))
    const j=n+i;if(j<dados.length){const g=dados[j],w=g.u,q0=d.m.quaternion.clone(),p1=d.p.clone().add(V(.13,.5,-.12));g.visible=true;g.scale.setScalar(TAM*.92);for(const k of ['uApaga'])w[k].value=0;w.uOsso.value.setRGB(.5,1.15,.2);w.uLuz.value.setRGB(...cor);w.uCor.value.setRGB(...cor);gemeos.push({m:g,u:w});aparece(w.uAcende,0,1.2,300)
     await mov.anima(430,(_,k)=>{w.uSome.value=.42*(1-k)+.12;w.uBrilha.value=1.7-.6*k;g.position.lerpVectors(d.p,p1,curva.passa(k));g.quaternion.copy(q0).premultiply(gira(0,VOLTA*(1-curva.sai(k)),0))})}
    numero(mov,'×2',d.p.clone().add(V(.35,.75,.1)),'#e6ff6a',1.05)}))
  }
  const s=total(todos)+seis.length;if(s)numero(mov,sucessos(s),centro.clone().add(V(0,1.25,1.1)),'#dcff8a',1.3);aoSomar?.(todos.map(d=>d.v));await mov.espera(900)
  // A mão se fecha e volta para dentro do livro.
  volta(1100);aparece(mu.uAgarra,0,.95,240,curva.entra);toca('mao-chama',{x:lugar.x,v:.5,vel:1.25});recolhe(todos);for(const g of gemeos)aparece(g.u.uSome,.12,1,420).then(()=>{g.m.visible=false;g.u.uAcende.value=g.u.uBrilha.value=0;g.u.uSome.value=0})
  await mov.anima(520,k=>{alto=1-k;fogo=1-k*.85;b.u.uAcende.value=1-k},curva.entra);aparece(amb.penumbra,.68,0,900,curva.suave);toca('livro-fecha',{x:lugar.x});const q2=b.quaternion.clone();await mov.anima(340,k=>{fogo=.15*(1-k);b.abre(1-k);b.quaternion.slerpQuaternions(q2,em,k);b.position.copy(lugar).add(V(0,.6*k,.2*k))},curva.entraSai)
  await para();m.visible=false;fogos.forEach(f=>f.visible=false);await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:460,arco:.35,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))});b.visible=false;lamp.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=0;desfaz()
 }

 // ---------- Mapa de Arkham ----------
 // As ruas se desenham a partir de onde a pessoa está. A bandeira vermelha foge por becos e o olhar do monstro se perde.
 fx.mapaArkham=async(carta,monstro,vitima,corpo,{aoFugir}={})=>{
  const cor=[1.3,.6,.2],M=obj8.mapa,u=M.u,pe=peDe(vitima,corpo),casa=centroDe(monstro),guarda=await ergue(carta,cor),lamp=amb.lampada(),E=emPe()?.86:1,lugar=V(emPe()?-1.5:-1.55,.05,.3),deita=gira(-Math.PI/2,0,0),x=lugar.x;monstro.casa=casa.clone()
  vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.5,900,curva.suave);const volta=foca(lugar,[-.1,4.3,3.9],[.05,.2,-.35],{k:.62,ms:1100,fov:39})
  M.some(0);M.brilha(0);u.uDobra.value=1;u.uRuas.value=u.uAnda.value=u.uAcende.value=0;u.uFoco.value.set(.14,.8,.05,0);M.fitas.visible=false;M.bandeiras.forEach(b=>{b.visible=false;b.scale.setScalar(1);b.rotation.set(0,0,0)});toca('mapa-voa',{x:carta.pos.x})
  await voa(M,{de:carta.pos.clone(),ate:naTela(lugar.clone().setY(1.5),0,.1,.2),q0:carta.raiz.quaternion.clone(),q1:olha.clone(),e0:.5,e1:E,ms:620,arco:.5,voltas:0})
  const p0=M.position.clone(),q0=M.quaternion.clone();toca('mapa-abre',{x});await mov.anima(560,k=>u.uDobra.value=1-k,curva.sai);await mov.anima(300,k=>{M.position.lerpVectors(p0,lugar,k);M.quaternion.slerpQuaternions(q0,deita,k)},curva.entra)
  toca('pousa',{x});mov.sacode(.14);poeira(lugar.clone().setY(0),3,2.1,30);M.fitas.visible=true;toca('fita-cola',{x})
  // A tinta corre pelas ruas.
  const aqui=M.anda(0);u.uFoco.value.x=aqui.x/3.1+.5;u.uFoco.value.y=aqui.y/2.2+.5;toca('pena-risca',{x})
  mov.anima(fx.calmo?700:1250,k=>{u.uRuas.value=k;lamp.poe(M.localToWorld(aqui.clone()).add(V(1.4*k,1.2,-.4*k)),cor,3.8,.24*Math.sin(k*Math.PI)+.08)},curva.suave)
  await mov.espera(320)
  const [minha,...outras]=M.bandeiras,crava=async(b,p,i)=>{b.visible=true;await mov.anima(170,k=>b.position.copy(p).add(V(0,0,1.1*(1-k))),curva.entra);toca('alfinete',{x:M.localToWorld(p.clone()).x,vel:1+i*.05});part.emite(5,()=>({p:M.localToWorld(p.clone()),v:V(sorteia(.6),sorteia(.3,1),sorteia(.6)),vida:.4,tam:.02,cor:[.5,.3,.15],tipo:CINZA,g:-4}))}
  crava(minha,aqui,0);await Promise.all(outras.map(async(b,i)=>{await mov.espera(160+i*130);await crava(b,M.vigias[i],i+1)}))
  // O monstro procura: um fio vermelho liga o olho dele à pessoa.
  const olho=()=>monstro.corpo3d?.vivo?monstro.corpo3d.ponto(.6,.4):casa.clone().add(V(-.2,.55,.3)),peito=()=>peitoDe(vitima,corpo),[f,w]=fio(0,[1.5,.12,.05],.5);let solto=0
  const mira=()=>f.segue((k,p)=>{p.lerpVectors(olho(),peito(),k);p.y+=.55*Math.sin(k*Math.PI);if(solto){p.x+=solto*k*(2.3*k);p.z+=solto*k*k*(-1.3+.7*Math.sin(mov.tempo*5));p.y+=solto*k*(.5+.35*Math.sin(k*9-mov.tempo*6))}},k=>.15,camera.position)
  toca('perdido',{x:casa.x,v:.7});await mov.anima(360,k=>{w.uAte.value=k*1.14;mira()},curva.sai)
  // A fuga pelas ruas.
  toca('passos-rua',{x});const F=u.uFoco.value,rastro=ritmo(40,()=>part.emite(2,()=>({p:M.localToWorld(minha.position.clone().setZ(.12)),v:naBola(.25).add(V(0,.25,0)),vida:sorteia(.4,.9),tam:sorteia(.012,.032),cor:[1.7,.35,.12],tipo:BRILHO})))
  let passou=0;const antes=V();await mov.anima(fx.calmo?1200:2100,(k,t)=>{
   const p=M.anda(k);if(t){const dx=p.x-antes.x;minha.rotation.z=mistura(minha.rotation.z,dx>0?-.12:.2,.1)}antes.copy(p);minha.position.copy(p).setZ(.02+.05*Math.abs(Math.sin(t*34)));u.uAnda.value=k;F.set(p.x/3.1+.5,p.y/2.2+.5,.12,limita(t*5)*.85);rastro()
   outras.forEach((b,i)=>{const v=M.vigias[i],a=Math.atan2(p.y-v.y,p.x-v.x);b.rotation.z=t<.45+i*.06?a:b.rotation.z+.05*Math.sin(mov.tempo*7+i)})
   solto=curva.suave(limita(t*1.7-.55));w.uForca.value=1-limita(t*2.8-1.1);w.uDe.value=limita(t*2-1)*1.1;mira();lamp.poe(M.localToWorld(p.clone()).add(V(0,.9,.2)),[1.3,.4,.15],2.8,.3)
   const s=Math.sin(limita(t*1.6-.5)*VOLTA*1.4);if(!fx.calmo){monstro.inclina.y=.4*s;monstro.pos.x=casa.x+.12*s}if(t>.55&&!passou){passou=1;toca('fareja',{x:casa.x})}
  },curva.entraSai)
  apagaFio(f);monstro.inclina.set(0,0);monstro.pos.copy(casa);const fim=M.localToWorld(minha.position.clone());toca('perde-vista',{x});amb.anel(mov,fim,2.4,forte(cor,.9),560);numero(mov,'Perdeu você de vista',casa.clone().add(V(-.1,.85,.8)),'#ffc27a',1.3);aoFugir?.();corpo?.reage('alivio')
  outras.forEach(b=>mov.anima(330,k=>{b.rotation.y=1.35*k},curva.entra));await mov.espera(1050)
  volta(1000);aparece(amb.penumbra,.5,0,900,curva.suave);M.fitas.visible=false;toca('mapa-voa',{x,v:.8});const p2=M.position.clone();await mov.anima(420,k=>{u.uDobra.value=k;M.position.copy(p2).setY(.05+.9*k);M.bandeiras.forEach(b=>b.scale.setScalar(Math.max(.001,1-k*1.6)))},curva.entraSai)
  await voa(M,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:460,arco:.3,voltas:0,cada:k=>M.some(limita(k*2.6-1.6))});M.visible=false;lamp.apaga();vitima.u.uDestaque.value=monstro.u.uDestaque.value=0;await guarda()
 }

 // ---------- Câmera ----------
 // O fole estica, a lente acha a cena, o magnésio estoura e a foto revela o que os olhos não viram.
 fx.camera=async(carta,vitima,corpo,{valores=[5,2,6],achou=1,aoAnalisar}={})=>{
  const cor=[.62,1.15,.55],c=obj8.camara,g=obj8.cocho,o=obj8.foto,u=o.u,pista=LADO.clone(),guarda=await ergue(carta,[1,.92,.75]),lamp=amb.lampada(),x=-1.4,ds=[]
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,900,curva.suave);const centro=V(-.6,0,-.6),volta=foca(centro,[-.35,emPe()?4.6:2.9,5.3],[emPe()?.2:.05,emPe()?.3:.85,-.2],{k:.62,ms:1200,fov:39})
  poeFicha(pista);const lugar=naTela(V(-1.55,1.35,-.35),0,0,.2),frontal=olha.clone().multiply(gira(.05,.3,0)),E=emPe()?.82:1
  c.some(0);c.brilha(.15,[1,.9,.7]);c.lente.uFlash.value=0;c.abre(0);toca('camera-pega',{x})
  lamp.poe(lugar.clone().add(V(.9,.9,1.3)),[1,.82,.6],4.4,.5)
  await voa(c,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1:frontal,e0:.35,e1:E,ms:760,arco:.6,voltas:1})
  toca('camera-abre',{x});await mov.anima(fx.calmo?520:820,k=>c.abre(k),curva.entraSai);mov.sacode(.05)
  pisca(c.frente.localToWorld(V(-.05,.06,.16)),[.7,1.2,.8],1.3,520,.8);corpo?.reage('gesto')
  // Vira para o canto escuro e procura o foco.
  toca('camera-foca',{x});const mirando=V(),qAlvo=()=>{mirando.copy(pista).setY(.35).sub(c.position);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(mirando,V(),V(0,1,0)))},q1=frontal.clone().slerp(qAlvo(),.62)
  g.some(0);g.visible=true;const gp=()=>naTela(c.position,-.95*E,.45*E,-.1);mov.anima(420,k=>{g.position.copy(gp()).add(V(0,-1.2*(1-k),0));g.quaternion.copy(olha).multiply(gira(0,.35,.1));g.scale.setScalar(E*curva.passa(limita(k*1.4)))},curva.sai)
  await mov.anima(fx.calmo?500:760,(k,t)=>{c.quaternion.slerpQuaternions(frontal,q1,curva.suave(limita(k*1.5)));c.abre(1-.16*Math.sin(limita(t*1.6-.6)*Math.PI*2)*(1-t))})
  ds.push(...await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,V(-1.25,0,.35),Math.min(.64,3.6/Math.max(1,valores.length)))}));await conta(ds,[.7,1.3,.6])
  // Obturador e magnésio.
  toca('obturador',{x});await mov.espera(90);toca('magnesio',{x});const f=g.localToWorld(V(0,.2,.05));c.lente.uFlash.value=1;aparece(c.lente.uFlash,1,0,700);mov.sacode(.55);mov.congela(60);choque(f,.04,700);clareia(.62,[1,.97,.88],620);amb.clarao(mov,f,[1,.95,.82],11,760,3);amb.clarao(mov,pista.clone().setY(1.2),[1,.95,.82],5,900,1.6);pisca(f,[1.5,1.3,1],5.4,460,1.6)
  part.emite(90,()=>({p:f.clone().add(naBola(.25)),v:naBola(1).normalize().multiplyScalar(sorteia(1.5,7)).add(V(0,1.5,0)),vida:sorteia(.25,.8),tam:sorteia(.014,.04),cor:[sorteia(2,5),sorteia(1.6,4),sorteia(1,2.4)],tipo:FAISCA,ar:2.6,g:-3}));fumo(f,16,[.075,.072,.066],{r:.3,sobe:2.3,tam:.8,vida:1.7})
  await mov.espera(420);aparece(amb.penumbra,.62,.5,500)
  // A fotografia sai da luz e se revela no ar.
  u.uRevela.value=u.uAcende.value=0;u.uDobra.value=1;o.some(0);o.brilha(.3,[1,1,.85]);const alto=naTela(V(-.55,1.5,-.4),emPe()?.3:.62,emPe()?.5:.0,.75),qF=olha.clone().multiply(gira(-.04,-.12,.05));toca('revela-foto',{x:alto.x})
  const de=c.frente.localToWorld(V(0,0,.2));await voa(o,{de,ate:alto,q0:c.quaternion.clone(),q1:qF,e0:.15,e1:emPe()?1:1.22,ms:620,arco:.35,voltas:0,cada:k=>{u.uDobra.value=1-.85*k;o.brilha(.3*(1-k))}})
  const flutua=laco(()=>{o.position.copy(alto).add(V(0,.02*Math.sin(mov.tempo*1.8),0));o.quaternion.copy(qF).multiply(gira(.02*Math.sin(mov.tempo*1.3),.05*Math.sin(mov.tempo*.9),0));lamp.poe(naTela(o.position,0,0,.9),cor,2.6,.1+.12*u.uAcende.value)})
  await aparece(u.uRevela,0,achou?1:.42,fx.calmo?900:1500,curva.suave)
  if(achou){
   toca('pista',{x:alto.x,v:.7});await aparece(u.uAcende,0,1.2,420)
   // O círculo aceso na foto salta para o lugar de verdade.
   const p=()=>o.children[0].localToWorld(V(.31,-.41,.02)),[fi,w]=fio(1,[.7,1.45,.4],.8),via=(k,q)=>{const a=p(),b=pista.clone().setY(.2),m=a.clone().lerp(b,.45).add(V(.35,.75,.25)),s=1-k;q.set(s*s*a.x+2*s*k*m.x+k*k*b.x,s*s*a.y+2*s*k*m.y+k*k*b.y,s*s*a.z+2*s*k*m.z+k*k*b.z)}
   await mov.anima(360,k=>{w.uAte.value=k*1.14;fi.segue(via,()=>.22,camera.position)},curva.entraSai);mov.anima(480,k=>{w.uDe.value=k*1.14;w.uForca.value=1-k*.6;fi.segue(via,()=>.22,camera.position)}).then(()=>apagaFio(fi))
   await revelaFicha(pista);numero(mov,'Analisada',pista.clone().add(V(-.1,.95,.1)),'#d6ffb8',1.1);aoAnalisar?.();await mov.espera(560);levaFicha()
  }else{numero(mov,'Tremida',alto.clone().add(V(0,-.2,.3)),'#d8d2c0',1);await mov.espera(700);const s=obj4.ficha.u.uSome;aparece(s,0,1,360).then(()=>{obj4.ficha.visible=false;s.value=0})}
  volta(1000);recolhe(ds);aparece(amb.penumbra,.5,0,900,curva.suave);await flutua();toca('camera-abre',{x,v:.7,vel:1.15});mov.anima(360,k=>{g.some(k)}).then(()=>g.visible=false)
  voa(o,{ate:carta.pos.clone().add(V(0,.1,0)),q1:carta.raiz.quaternion.clone(),e1:.3,ms:520,arco:.4,voltas:0,cada:k=>o.some(limita(k*2.6-1.6))}).then(()=>o.visible=false)
  await mov.anima(320,k=>c.abre(1-k),curva.entra);await voa(c,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.35,ms:480,arco:.4,voltas:0,cada:k=>c.some(limita(k*2.6-1.6))})
  c.visible=false;lamp.apaga();vitima.u.uDestaque.value=0;await guarda()
 }

 // ---------- Taco de Beisebol ----------
 // Duas balançadas para medir, o corpo inteiro no golpe, e a madeira que às vezes não aguenta.
 fx.estilos.taco=async(arma,alvo,{bate,racha=0})=>{
  const o=obj8.taco,u=o.u,x=arma.pos.x,alto=mirar(alvo),E=.98,eixo=V(),Y=V(0,1,0),q=new T.Quaternion(),rola1=new T.Quaternion();u.uRacha.value=0;u.uCalor.value=0;o.some(0);o.brilha(.25,[1,.75,.4]);o.visible=true
  // As mãos ficam entre a carta e o alvo. a: ângulo do taco em volta delas; b: o quanto ele cai.
  let volta=null;const maos=alto.clone().lerp(arma.pos,.42).add(V(-.75,.12,.75)),rumo=Math.atan2(alto.x-maos.x,alto.z-maos.z)
  const pose=(a,b,r=0)=>{eixo.set(Math.sin(rumo+a)*Math.cos(b),Math.sin(b),Math.cos(rumo+a)*Math.cos(b));q.setFromUnitVectors(Y,eixo).multiply(rola1.setFromAxisAngle(Y,r));o.quaternion.copy(q);o.position.copy(maos);o.scale.setScalar(E)}
  const ponta=k=>o.localToWorld(V(0,k,0)),A0=1.9,B0=.95
  toca('taco-saca',{x});pose(A0,B0);const q1=o.quaternion.clone();await voa(o,{de:arma.pos.clone(),ate:maos,q0:arma.raiz.quaternion.clone(),q1,e0:.4,e1:E,ms:520,arco:.5,voltas:fx.calmo?0:1})
  // Mede a distância, balançando a ponta.
  if(!fx.calmo){aparece(amb.penumbra,0,.42,300);alvo.u.uDestaque.value=arma.u.uDestaque.value=1;volta=emPe()?foca(maos.clone().setY(0),[-.5,3.4,5.6],[.2,.75,0],{k:.64,ms:420}):foca(maos.clone(),[-1.7,1.9,3.7],[.35,.1,-.4],{k:.6,ms:420,fov:35})
   for(let i=0;i<2;i++){toca('taco-gira',{x:maos.x,v:.35,vel:1.25+i*.1});await mov.anima(230,(_,k)=>{const s=Math.sin(k*Math.PI);pose(A0+.12*s,B0+.42*s*(i?-.7:1),k*.5)})}}
  await mov.anima(fx.calmo?160:260,k=>{pose(A0+.5*k,B0-.18*k,.6*k);maos.y-=.0},curva.sai)
  // O golpe.
  toca('taco-gira',{x:maos.x});const fita=obj?.fita;if(fita){fita.material.uniforms.uCor.value.setRGB(1.5,1.12,.62);fita.comeca()}
  let antes=0;const varre=(a0,a1,b0,b1,ms,ease)=>{antes=0;return mov.anima(fx.calmo?ms*1.4:ms,k=>{for(let i=1;i<=4;i++){const s=mistura(antes,k,i/4);pose(mistura(a0,a1,s),mistura(b0,b1,s),1.2*s);o.updateMatrixWorld();fita?.poe(ponta(.75),ponta(2))}antes=k;u.uCalor.value=.9*k},ease)}
  await varre(A0+.5,.02,B0-.18,.06,150,curva.entra)
  const p=ponta(1.65);toca('taco-acerta',{x:p.x});impacto(alvo,p.clone(),[1,.72,.3],{forca:1,n:95,som:1.15});bate();mov.congela(150);choque(p,.075,620);clareia(.2,[1,.9,.65],240);pisca(p,[1.5,1.1,.6],3.4,360,1.4);amb.anel(mov,alto,6,[1.7,1.05,.45],620)
  part.emite(26,()=>({p:p.clone(),v:V(sorteia(.5,4.5),sorteia(1,5),sorteia(-3,1)),vida:sorteia(.5,1.1),tam:sorteia(.02,.055),cor:[.5,.36,.2],tipo:CINZA,g:-8}))
  await varre(.02,-1.75,.06,.62,230,curva.sai);if(fita)mov.anima(380,k=>fita.material.uniforms.uForca.value=1-k).then(()=>fita.visible=false)
  aparece(u.uCalor,.9,0,700);const larga=()=>{if(!fx.calmo){volta?.(700);aparece(amb.penumbra,.42,0,500)}};if(!racha)larga()
  await mov.espera(180)
  if(racha){
   // Um dos dados saiu 1: a fibra cede e a carta sente.
   const qa=o.quaternion.clone(),qb=olha.clone().multiply(gira(0,.4,-1.05)),pa=maos.clone(),pb=naTela(maos,emPe()?-.45:-.75,.55,emPe()?.6:1.35);await mov.anima(260,k=>{o.quaternion.slerpQuaternions(qa,qb,k);o.position.lerpVectors(pa,pb,k)},curva.entraSai);maos.copy(pb);o.updateMatrixWorld();
   toca('taco-racha',{x:maos.x});const m=ponta(1.1);mov.sacode(.2);estilhaco(m,[.8,.5,.22],18,2.6,{g:-7,tam:.02});for(let i=0;i<8;i++)sol.solta('lasca',{p:m.clone().add(naBola(.1)),v:V(sorteia(1.8),sorteia(1,3),sorteia(1.6)),tam:sorteia(.12,.26),cor:[.62,.42,.22],vida:2.2})
   await mov.anima(420,k=>{u.uRacha.value=k;o.position.copy(maos).add(naBola(.02*(1-k)))},curva.sai);arma.u.uFoco.value.set(.5,.62);aparece(arma.u.uDano,arma.u.uDano.value,Math.min(1.5,arma.u.uDano.value+.4),300);numero(mov,'−'+racha,arma.pos.clone().add(V(emPe()?.15:.95,.5,-.2)),'#ff7a5a',1.05);await mov.espera(560);larga()
  }
  await voa(o,{ate:arma.pos.clone(),q1:arma.raiz.quaternion.clone(),e1:.4,ms:480,arco:.4,voltas:0,cada:k=>o.some(limita(k*2.6-1.6))});o.visible=false;alvo.u.uDestaque.value=arma.u.uDestaque.value=0
 }

 // ---------- Enciclopédia ----------
 // Os volumes se empilham, as gravuras acendem e as páginas soltas se dobram em dois dados para quem estudou.
 fx.enciclopedia=async(carta,vitima,corpo,outro,{soma:quanto=2,aoEstudar}={})=>{
  const cor=[1.3,.92,.45],b=obj4.livro,[P1,P2]=obj8.pilhas,folhas=obj8.folhas,guarda=await ergue(carta,cor),centro=V(-1.5,0,-.7),lugar=centro.clone().setY(.2),lamp=amb.lampada(),E=emPe()?1:1.22,em=olha.clone(),deita=gira(-Math.PI/2+.3,0,0),x=centro.x
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,1000,curva.suave);const volta=foca(centro,[emPe()?0:.1,3.1,5.4],[0,.85,-.05],{k:.68,ms:1200})
  b.veste('tomo',[.22,.05,.035],[1.5,1,.45]);b.u.uPag.value=obj8.verbete;b.brilha(.15,cor);b.visible=true;toca('livro-voa',{x:carta.pos.x})
  const cai=async(p,lado,i)=>{await mov.espera(260+i*230);p.some(0);p.brilha(0);const ate=centro.clone().add(V(lado*(emPe()?1.28:1.72)*E*.95,0,-.62));p.visible=true;p.scale.setScalar(.92);await mov.anima(330,k=>{p.position.copy(ate).setY(2.7*(1-k));p.rotation.set(0,lado*.35+.5*(1-k),0)},curva.entra);p.position.copy(ate);toca('pilha-cai',{x:ate.x,variacao:i});mov.sacode(.2);poeira(ate.clone().setY(0),1.3,1,24)}
  const pilhas=[cai(P1,-1,0),cai(P2,1,1)]
  await voa(b,{de:carta.pos.clone(),ate:naTela(lugar,0,.8,.2),q0:carta.raiz.quaternion.clone(),q1:em,e0:.4,e1:E,ms:740,arco:.7,voltas:1});toca('livro-abre',{x});const p0=b.position.clone();await mov.anima(560,k=>{b.abre(k);b.position.lerpVectors(p0,lugar,k);b.quaternion.slerpQuaternions(em,deita,k)},curva.entraSai);toca('pousa',{x});poeira(lugar.clone().setY(0),1.7,1.2,16);await Promise.all(pilhas)
  corpo?.reage('gesto');toca('folheia',{x});const po=ritmo(18,()=>part.emite(2,()=>({p:b.localToWorld(V(sorteia(.9),sorteia(.6),.15)),v:V(sorteia(.2),sorteia(.2,1),sorteia(.2)),vida:sorteia(.7,1.6),tam:sorteia(.01,.032),cor:forte(cor,sorteia(.6,2.2)),tipo:BRILHO,turb:.4})))
  let luz=0;const vive=()=>{po();lamp.poe(lugar.clone().add(V(0,1.1,.4)),cor,4,.34*luz*(.94+.06*Math.sin(mov.tempo*8)))}
  await mov.anima(fx.calmo?500:950,(_,k)=>{luz=k;vive();b.u.uAcende.value=.75*k;for(let i=0;i<3;i++){const t=k*3.4-i*.4;b.vira(i,t>0&&k<.94?t%1:0)}});for(let i=0;i<3;i++)b.vira(i,0)
  // As páginas se soltam em caracol.
  toca('folhas-voam',{x});const topo=lugar.clone().add(V(0,1.75,.1)),N=folhas.length;folhas.forEach((f,i)=>{f.visible=true;f.u.uSome.value=0;f.u.uBrilha.value=0;f.u.uAcende.value=0;f.u.uVoo.value=1;f.scale.setScalar(.001)})
  const q=new T.Quaternion(),lugarF=(i,s,r)=>{const a=i/N*VOLTA+s;return V(topo.x+Math.cos(a)*r*1.25,topo.y+.34*Math.sin(a*2+i)+.1*(i%3-1),topo.z+Math.sin(a)*r*.62)}
  const voo=(k,junta)=>folhas.forEach((f,i)=>{const s=limita(k*1.9-i*.07),a=k*VOLTA*1.05,de=b.localToWorld(V((i%2?.5:-.5),0,.2)),p=lugarF(i,a,.55+.75*s);f.position.lerpVectors(de,p,curva.suave(s));f.quaternion.copy(olha).multiply(q.setFromEuler(new T.Euler(-1.1*(1-s)+.4*Math.sin(a+i),.9*Math.sin(a*1.3+i*2),.6*Math.sin(a+i*3))));f.scale.setScalar(.56*curva.passa(limita(s*2)));f.u.uAcende.value=.8*s})
  await mov.anima(fx.calmo?1000:1750,(_,k)=>{vive();voo(k)})
  // Metade para cada lado: dobram, amassam e viram dado.
  toca('folhas-dobram',{x});const alvo2=[-.62,.62].map(l=>topo.clone().add(V(l,.05,.35))),ini=folhas.map(f=>({p:f.position.clone(),q:f.quaternion.clone()}));await mov.anima(560,k=>{vive();folhas.forEach((f,i)=>{const d=alvo2[i%2],e=limita(k*1.3-(i>>1)*.05);f.position.lerpVectors(ini[i].p,d,e);f.quaternion.copy(ini[i].q).multiply(q.setFromEuler(new T.Euler(e*4,e*5+i,e*3)));f.scale.setScalar(Math.max(.001,.56*(1-.62*e)));f.u.uVoo.value=1+2.4*e;if(e>.97)f.visible=false})},curva.entra);folhas.forEach(f=>f.visible=false)
  const par=dados.slice(0,2);par.forEach((m,i)=>{const w=m.u;m.visible=true;m.scale.setScalar(TAM*1.1);m.position.copy(alvo2[i]);w.uApaga.value=0;w.uSome.value=0;w.uOsso.value.setRGB(1.2,1.02,.72);w.uLuz.value.setRGB(...cor);w.uCor.value.setRGB(...cor);aparece(w.uBrilha,2,.5,600);aparece(w.uAcende,1.4,.5,600);amb.clarao(mov,alvo2[i],cor,2.8,520,.8);part.emite(26,()=>({p:alvo2[i].clone(),v:naBola(2.4),vida:sorteia(.4,1),tam:sorteia(.03,.07),cor:[.62,.52,.36],tipo:PETALA,g:-2,ar:1.4,turb:.5}))});toca('estudo',{x});mov.sacode(.16);numero(mov,'+'+quanto+' dados',topo.clone().add(V(0,.42,.3)),'#ffe3a1',1.05)
  const roda=(k,f=1)=>par.forEach((m,i)=>{m.quaternion.copy(gira(k*7*f+i,k*5*f+i*2,k*3*f))});await mov.anima(520,(_,k)=>{vive();roda(k);par.forEach((m,i)=>m.position.copy(alvo2[i]).add(V(0,.12*Math.sin(k*Math.PI),0)))})
  // O estudo vai para quem fará o próximo teste.
  const alvoP=outro||vitima,cp=outro?null:corpo,pe=peDe(alvoP,cp),vem=par.map(m=>m.position.clone());alvoP.u.uDestaque.value=1;toca('pista-vai',{x:pe.x});const cauda=ritmo(9,()=>par.forEach(m=>part.emite(3,()=>({p:m.position.clone().add(naBola(.12)),v:naBola(.3),vida:sorteia(.3,.8),tam:sorteia(.014,.05),cor:forte(cor,sorteia(.7,2.2)),tipo:BRILHO}))))
  await mov.anima(fx.calmo?700:1150,(k,t)=>{luz=1-t;vive();cauda();roda(t,2);par.forEach((m,i)=>{const a=t*VOLTA*1.6+i*Math.PI,r=.72*(1-.7*limita(t*2.5-1.5)),d=V(pe.x+Math.cos(a)*r,mistura(2.3,1.25,t),pe.z+Math.sin(a)*r*.8);m.position.lerpVectors(vem[i],d,curva.suave(limita(t*1.9)));m.position.y+=.5*Math.sin(limita(t*1.9)*Math.PI);m.scale.setScalar(TAM*1.1*(1-.75*limita(t*4-3)))})},curva.entraSai)
  par.forEach(m=>{m.visible=false;m.u.uBrilha.value=m.u.uAcende.value=0});toca('restaura',{x:pe.x,v:.8});cp?.reage('alivio');amb.anel(mov,pe,4.4,forte(cor,.9),720);faiscas(peitoDe(alvoP,cp),cor,30,.6,1.6);numero(mov,'Próximo teste +'+quanto,peitoDe(alvoP,cp).clone().add(V(.7,.75,.3)),'#ffe3a1',1.25);aoEstudar?.();await mov.espera(620)
  volta(1000);aparece(amb.penumbra,.62,0,900,curva.suave);toca('livro-fecha',{x});mov.anima(420,k=>{P1.some(k);P2.some(k)}).then(()=>{P1.visible=P2.visible=false});await mov.anima(380,k=>{b.abre(1-k);b.u.uAcende.value=.75*(1-k);b.quaternion.slerpQuaternions(deita,em,k);b.position.lerpVectors(lugar,p0,k)},curva.entraSai)
  await voa(b,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:460,arco:.35,voltas:0,cada:k=>b.some(limita(k*2.6-1.6))});b.visible=false;lamp.apaga();carta.u.uDestaque.value=vitima.u.uDestaque.value=alvoP.u.uDestaque.value=0;await guarda()
 }

 // ---------- Pimenta-do-reino ----------
 // A lata inteira na cara do monstro. Ele segura, segura, e espirra até não aguentar mais.
 fx.pimenta=async(carta,monstro,vitima,corpo,{aoEspirrar}={})=>{
  const l=obj8.latinha,nv=obj8.nuvemP,w=nv.u,casa=centroDe(monstro),guarda=await ergue(carta,[1,.7,.5]),x=casa.x,c3=monstro.corpo3d,vivo=c3?.vivo,cara=()=>vivo?c3.ponto(.7,.55):casa.clone().add(V(0,.45,.2));monstro.casa=casa.clone()
  vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.5,800,curva.suave);const volta=foca(casa,[-.6,3.3,5.2],[-.2,.55,.2],{k:.66,ms:1000}),lamp=amb.lampada();lamp.poe(casa.clone().add(V(1.5,1.8,-.6)),[.55,.35,1],4.2,.3)
  l.some(0);l.brilha(.2,[1,.8,.6]);corpo?.reage('gesto');toca('lata-voa',{x:carta.pos.x})
  const E=emPe()?.9:1.05,alto=naTela(cara(),-.98,.7,.4),q1=olha.clone().multiply(gira(.1,.5,-.25));await voa(l,{de:carta.pos.clone(),ate:alto,q0:carta.raiz.quaternion.clone(),q1,e0:.35,e1:E,ms:640,arco:.6,voltas:1})
  // Vira de boca para baixo e sacode.
  const q2=olha.clone().multiply(gira(.35,.5,-2.35));await mov.anima(220,k=>l.quaternion.slerpQuaternions(q1,q2,k),curva.entraSai)
  const graos=(n,f=1)=>{const p=l.boca(),d=cara().sub(p);part.emite(n,()=>{const vida=sorteia(.5,1.1);return {p:p.clone().add(naBola(.09)),v:d.clone().multiplyScalar(sorteia(.7,1.5)*f).add(naBola(.75)),vida,tam:sorteia(.008,.022),cor:Math.random()<.25?[.55,.45,.36]:[.09,.055,.04],tipo:CINZA,g:-1.4,ar:1.1,turb:.5}});part.emite(Math.ceil(n/6),()=>({p:p.clone(),v:d.clone().multiplyScalar(sorteia(.7,1.1)*f).add(naBola(.4)),vida:sorteia(.8,1.5),tam:sorteia(.25,.6),cor:[.085,.06,.062],tipo:FUMACA,ar:1.2}))}
  nv.visible=true;nv.quaternion.copy(olha);nv.position.copy(naTela(cara(),0,.05,.35));nv.scale.setScalar(2.3);w.uForca.value=1;w.uK.value=0;w.uSem.value=Math.random()*20
  for(let i=0;i<3;i++){toca('pimenta-sacode',{x,variacao:i%2,vel:1+i*.05});let jogou=false;const k0=w.uK.value;await mov.anima(fx.calmo?260:230,(_,k)=>{const s=Math.sin(k*Math.PI);l.position.copy(alto).add(V(.3*s,-.32*s,.0));if(k>.4&&!jogou){jogou=true;graos(70,1+i*.15)}w.uK.value=mistura(k0,.34+i*.3,k)})}
  voa(l,{ate:naTela(alto,-2.2,1.2,1),q1:olha.clone().multiply(gira(3,2,4)),e1:E*.7,ms:520,arco:.6,voltas:2,cada:k=>l.some(limita(k*2-1))}).then(()=>l.visible=false)
  // Cócega: fareja, incha, prende o ar.
  toca('fareja',{x,vel:1.15});const treme=(f)=>{if(!fx.calmo){monstro.pos.copy(casa).add(naBola(.03*f));monstro.inclina.set(sorteia(.05)*f,sorteia(.06)*f)}}
  const espirra=async(i)=>{
   const f=[.45,.7,1.25][i],ms=[420,320,820][i]*(fx.calmo?.6:1);mov.espera(Math.max(0,ms-[400,300,700][i])).then(()=>toca('espirro',{x,variacao:i}));await mov.anima(ms,(_,k)=>{treme(k*.7);monstro.escala=1+.11*f*curva.suave(k);monstro.inclina.x=-.32*f*k;nv.scale.setScalar(2.3-.35*f*k)})
   mov.sacode(.22+.4*f);choque(cara(),.018+.045*f,520);if(i===2){mov.congela(70);clareia(.06,[.9,.8,1],220);amb.onda(mov,casa,[.7,.5,1],1.5)}
   const p=cara(),d=peDe(vitima,corpo).setY(.6).sub(p).normalize();part.emite(Math.round(46+70*f),()=>({p:p.clone().add(naBola(.12)),v:d.clone().multiplyScalar(sorteia(1.5,6)*f).add(naBola(1.5*f)),vida:sorteia(.3,1),tam:sorteia(.01,.035),cor:Math.random()<.4?[.8,1.1,.9]:[.14,.09,.07],tipo:Math.random()<.4?BRILHO:CINZA,ar:2.2,g:-1}));part.emite(Math.round(10+10*f),()=>({p:p.clone(),v:d.clone().multiplyScalar(sorteia(1,4)*f).add(naBola(.9)),vida:sorteia(.5,1.2),tam:sorteia(.35,.9)*f,cor:[.11,.08,.09],tipo:FUMACA,ar:2}))
   c3?.sofre?.(.4+.4*i);const k0=w.uK.value;await mov.anima(230,(_,k)=>{const s=Math.sin(k*Math.PI);monstro.pos.copy(casa).add(V(-d.x*.32*f*s,.2*f*s,-d.z*.32*f*s));monstro.inclina.x=mistura(.55*f,0,k);monstro.escala=mistura(1+.11*f,1,k);w.uK.value=k0*(1-.2*k);nv.position.addScaledVector(d,.012*f)});monstro.pos.copy(casa);monstro.inclina.set(0,0);monstro.escala=1
  }
  await mov.espera(260);await espirra(0);await mov.espera(fx.calmo?60:170);await espirra(1);await mov.espera(fx.calmo?60:120);await espirra(2);aoEspirrar?.()
  // Cai de lado, exausto.
  toca('monstro-cansa',{x});aparece(w.uK,w.uK.value,0,900).then(()=>nv.visible=false);numero(mov,'Exausto',cara().add(emPe()?V(-.2,.9,.5):V(.95,.35,.5)),'#d9c2ff',emPe()?1:1.25);aparece(monstro.u.uSemCor,0,.75,700)
  await monstro.vai(mov,{pos:casa,quat:DELADO},620,curva.entraSai);poeira(casa.clone(),1.9,1.3,26);mov.sacode(.16);if(corpo?.vivo)corpo.reage('alivio');await mov.espera(720)
  volta(1000);lamp.apaga();aparece(amb.penumbra,.5,0,900,curva.suave);aparece(monstro.u.uSemCor,.75,.35,500);vitima.u.uDestaque.value=monstro.u.uDestaque.value=0;await guarda()
 }

 // ---------- Elixir de Cura ----------
 // O frasco se abre sozinho. A luz verde desce em espiral, passa por dentro da pessoa e não sobra gota.
 fx.elixir=async(carta,vitima,corpo,{vida=2,mente=2,aoCurar}={})=>{
  const cor=[.42,1.35,.28],o=obj8.frasco,u=o.u,pe=peDe(vitima,corpo),vivo=corpo?.vivo,vu=vitima.u,guarda=await ergue(carta,cor),lamp=amb.lampada(),d0=vu.uDano.value,E=emPe()?.8:.98,x=pe.x
  vu.uDestaque.value=1;aparece(amb.penumbra,0,.6,1000,curva.suave);const volta=foca(pe,[1.35,3.2,5.5],[.75,1.25,0],{k:emPe()?.6:.7,ms:1200})
  u.uNivel.value=.62;u.uLuzE.value=0;u.uAgita.value=0;o.forca.value=1;o.cor.value.setRGB(.2,.8,.4);o.abre(0)
  const lugar=naTela(pe.clone().setY(2.05),emPe()?.85:1.3,.28,.3),q1=olha.clone().multiply(gira(.12,.25,0));toca('frasco-pega',{x:carta.pos.x})
  let gira0=0;await voa(o,{de:carta.pos.clone(),ate:lugar,q0:carta.raiz.quaternion.clone(),q1,e0:.35,e1:E,ms:820,arco:.7,voltas:1,cada:(k,t)=>{o.nivela();u.uAgita.value=Math.sin(t*Math.PI)}})
  aparece(u.uAgita,.6,.15,500);const bolhas=ritmo(60,()=>part.emite(1,()=>({p:o.localToWorld(V(sorteia(.25),.3+sorteia(.15),sorteia(.1))),v:V(0,sorteia(.2,.5),0),vida:sorteia(.3,.7),tam:sorteia(.014,.03),cor:forte(cor,1.8),tipo:BRILHO})))
  await mov.anima(420,k=>{u.uLuzE.value=.6*k;lamp.poe(o.position,cor,3.2,.3*k);bolhas()})
  toca('frasco-abre',{x:lugar.x});pisca(o.localToWorld(V(.2,1.15,.2)),[.9,1.4,.9],1.5,520,.8);await mov.anima(340,k=>o.abre(k),curva.passa)
  // Entorna.
  const q2=olha.clone().multiply(gira(.12,.25,1.95)),p2=lugar.clone().add(V(-.1,.35,0));toca('elixir-verte',{x})
  const [f,w]=fio(0,[.42,1.35,.3],.75),[f2,w2]=fio(1,[.75,1.4,.9],.9);f2.visible=false
  const via=(k,p)=>{const a=o.boca();if(k<.34){const s=k/.34,m=1-s,t=V(pe.x+.15,2.75,pe.z);p.set(m*m*a.x+2*m*s*(a.x-.35)+s*s*t.x,m*m*a.y+2*m*s*(a.y+.1)+s*s*(t.y-.35),m*m*a.z+2*m*s*a.z+s*s*t.z)}else{const s=(k-.34)/.66,g=s*VOLTA*2.6-mov.tempo*1.2+.0,r=.18+.52*Math.sin(Math.min(1,s*1.25)*Math.PI*.62);p.set(pe.x+Math.cos(g)*r,2.4-2.15*s,pe.z+Math.sin(g)*r*.85)}}
  const segue=()=>f.segue(via,k=>k<.34?.2:.17+.06*Math.sin(k*20-mov.tempo*6),camera.position),gotas=ritmo(12,()=>part.emite(3,()=>{const p=V();via(Math.random()*Math.min(1,w.uAte.value),p);return {p:p.add(naBola(.06)),v:naBola(.35).add(V(0,-.2,0)),vida:sorteia(.4,1),tam:sorteia(.012,.04),cor:Math.random()<.3?[1.3,1.6,1.1]:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.3}}))
  await mov.anima(320,k=>{o.quaternion.slerpQuaternions(q1,q2,k);o.position.lerpVectors(lugar,p2,k);o.nivela();u.uAgita.value=.8},curva.entraSai)
  corpo?.reage('alivio');let bateu=0;const sobe=ritmo(16,()=>part.emite(3,()=>{const a=sorteia(3.15),r=sorteia(.2,.75);return {p:V(pe.x+Math.cos(a)*r,sorteia(.05,.5),pe.z+Math.sin(a)*r),v:V(0,sorteia(.7,2),0),vida:sorteia(.6,1.4),tam:sorteia(.014,.045),cor:Math.random()<.5?forte(cor,sorteia(.7,2)):[.6,1,1.5],tipo:BRILHO,turb:.3}}))
  await mov.anima(fx.calmo?1300:2200,(_,k)=>{u.uNivel.value=mistura(.62,-.35,curva.suave(limita(k*1.12)));u.uLuzE.value=.6+.5*Math.sin(k*Math.PI);w.uAte.value=Math.min(1.14,k*2.1);w.uDe.value=limita(k*3-2.1)*.36;o.nivela();segue();gotas();if(k>.35){sobe();vu.uDano.value=d0*(1-limita(k*1.7-.6));if(!bateu++)toca('elixir-cura',{x})}lamp.poe(pe.clone().setY(1.7).add(V(.3,0,.6)),cor,3.8,.12+.4*limita(k*2));if(vivo)corpo.u.uContra.value.setRGB(.25,.85,.35).multiplyScalar(limita(k*2)*.5)})
  // Cheio outra vez.
  toca('restaura',{x});clareia(.12,[.75,1,.7],440);choque(pe.clone().setY(1.2),.028,900);amb.onda(mov,pe,cor,1.9);amb.anel(mov,pe,6.4,forte(cor,1.1),820);part.emite(70,()=>{const a=sorteia(3.15);return {p:peitoDe(vitima,corpo).add(naBola(.4)),v:V(Math.cos(a)*sorteia(.4,2.4),sorteia(.3,2.6),Math.sin(a)*sorteia(.4,2)),vida:sorteia(.6,1.6),tam:sorteia(.014,.05),cor:Math.random()<.35?[1.4,1.6,1.2]:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,ar:1.3,turb:.4}})
  const p=peitoDe(vitima,corpo);if(vida>0)numero(mov,'+'+vida+' Vida',p.clone().add(V(.85,.85,.3)),'#ffb0a0',1.2);if(mente>0)mov.espera(vida>0?260:0).then(()=>numero(mov,'+'+mente+' Sanidade',p.clone().add(V(.95,.35,.3)),'#a9dcff',1.2));aoCurar?.()
  await mov.anima(760,k=>{w.uDe.value=mistura(.36,1.14,k);segue();lamp.poe(pe.clone().setY(1.7),cor,4,.52*(1-k));if(vivo)corpo.u.uContra.value.setRGB(.25,.85,.35).multiplyScalar(.5*(1-k));o.quaternion.slerpQuaternions(q2,q1,k);o.position.lerpVectors(p2,lugar,k);o.nivela()},curva.entraSai);apagaFio(f)
  // Vazio, o vidro vira luz.
  toca('frasco-some',{x:lugar.x});part.emite(60,()=>({p:o.localToWorld(V(sorteia(.4),sorteia(.05,1.2),sorteia(.3))),v:naBola(.7).add(V(0,.6,0)),vida:sorteia(.5,1.4),tam:sorteia(.012,.04),cor:[sorteia(.6,1.6),sorteia(1,2),sorteia(1,1.8)],tipo:BRILHO,turb:.4}));volta(1000);aparece(amb.penumbra,.6,0,1000,curva.suave)
  await mov.anima(520,k=>{o.forca.value=1-k;o.position.y=lugar.y+.25*k});o.visible=false;o.forca.value=1;lamp.apaga();apagaFio(f2);vu.uDestaque.value=0;await guarda()
 }

 // ---------- Máscara Pálida ----------
 // A máscara acompanha a cabeça de quem a veste. Sem corpo em 3D, ela cobre o retrato.
 function vesteMascara(vitima,corpo){
  const m=obj8.mascara,vivo=corpo?.vivo,osso=vivo&&corpo.raiz.getObjectByName('cabeca'),e=vivo?.252*corpo.dados.escala:.95,q=new T.Quaternion(),ajuste=new T.Quaternion(),frente=new T.Quaternion()
  if(vivo){corpo.raiz.updateWorldMatrix(true,true);corpo.pose.getWorldQuaternion(frente);if(osso)ajuste.copy(osso.getWorldQuaternion(q).invert().multiply(frente))}
  const alvo=(p,g)=>{if(vivo){if(osso)osso.getWorldQuaternion(g).multiply(ajuste);else corpo.pose.getWorldQuaternion(g);p.copy(corpo.cabeca()).add(V(0,-.012,.112).multiplyScalar(corpo.dados.escala).applyQuaternion(g))}else{g.copy(olha);p.copy(vitima.pos).add(V(0,.32,-.12))}}
  return {m,e,alvo,cola(){const p=m.position,g=m.quaternion;alvo(p,g);m.scale.setScalar(e)}}
 }
 // Sobe da carta, vira de frente para quem olha, e então veste.
 async function mascarado(carta,vitima,corpo,{cor,breve}){
  const v=vesteMascara(vitima,corpo),m=v.m,u=m.u,ol=m.olhos,pe=peDe(vitima,corpo);m.some(0);m.brilha(.2,cor);u.uOlhos.value=u.uVerde.value=u.uDentro.value=0;ol.uForca.value=0;ol.uBrasa.value=.3;ol.uPisca.value=0;toca('mascara-surge',{x:carta.pos.x})
  const alto=naTela(pe.clone().setY(1.75),emPe()?.55:1.15,.15,1.1),qA=olha.clone().multiply(gira(.02,-.28,.1));await voa(m,{de:carta.pos.clone(),ate:alto,q0:carta.raiz.quaternion.clone(),q1:qA,e0:.4,e1:1.25,ms:760,arco:.6,voltas:1})
  // Há alguém atrás dela.
  ol.uForca.value=1;toca('sussurros',{x:alto.x,v:.6});await mov.anima(breve?380:640,(_,k)=>{ol.uPisca.value=k<.45?curva.suave(k/.45):k>.62&&k<.74?.1:1;u.uVerde.value=k;m.position.copy(alto).add(V(0,.02*Math.sin(mov.tempo*3),0))})
  aparece(ol.uForca,1,0,200);const p0=m.position.clone(),q0=m.quaternion.clone(),p=V(),q=new T.Quaternion();toca('mascara-veste',{x:pe.x});corpo?.reage('horror',{passa:.4})
  await mov.anima(430,k=>{v.alvo(p,q);m.position.lerpVectors(p0,p,k);m.quaternion.slerpQuaternions(q0,q,k);m.scale.setScalar(mistura(1.25,v.e,k))},curva.entra)
  mov.sacode(.2);amb.anel(mov,pe,3.6,forte(cor,.8),560);part.emite(24,()=>({p:m.position.clone().add(naBola(.2)),v:naBola(1),vida:sorteia(.4,1),tam:sorteia(.014,.035),cor:forte(cor,sorteia(.8,2)),tipo:BRILHO}));return v
 }
 async function tiraMascara(v,carta){const m=v.m;aparece(m.u.uVerde,m.u.uVerde.value,0,300);aparece(m.u.uOlhos,m.u.uOlhos.value,0,200);toca('mascara-surge',{x:m.position.x,v:.6,vel:1.12});await voa(m,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:600,arco:.7,voltas:0,cada:k=>m.some(limita(k*2.6-1.6))});m.visible=false}
 // Ação: a porta torta se abre atrás do monstro, engole, bate e cai.
 fx.mascara=async(carta,monstro,vitima,corpo,{aoOcultar}={})=>{
  const cor=[.45,.95,.4],P=obj8.porta,u=P.u,casa=centroDe(monstro),guarda=await ergue(carta,cor),lamp=amb.lampada(),c3=monstro.corpo3d,meio=peDe(vitima,corpo).lerp(casa,.5);monstro.casa=casa.clone()
  vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.62,1000,curva.suave);const v1=foca(peDe(vitima,corpo),[1.15,2.75,4.1],[.5,1.35,.1],{k:.74,ms:1000}),v=await mascarado(carta,vitima,corpo,{cor}),m=v.m
  let rosto=true,torto=0;const para=laco(()=>{if(rosto)v.cola()});aparece(m.u.uOlhos,0,1,400);await v1(420)
  // A sala inclina com o quadro da porta.
  const volta=foca(meio.clone().lerp(casa,.55).setY(0),[-.35,2.7,6],[.1,1.05,-.2],{k:.7,ms:800,fov:39});mov.anima(900,k=>{torto=k;if(!fx.calmo)fx.cine.rola=-.07*k},curva.entraSai)
  const lugar=casa.clone().add(V(.1,0,-.85)),EP=emPe()?.88:1,sobe=k=>{P.position.copy(lugar).setY(mistura(-1.4,1.3,k)*EP);P.rotation.set(-.12,-.1,.17*k);P.scale.setScalar(EP)};P.some(0);P.brilha(.1,cor);P.abre(0);u.uAbre.value=0;u.uFundo.value=0;P.visible=true;toca('porta-surge',{x:casa.x})
  P.some(1);await mov.anima(fx.calmo?620:900,(k,t)=>{sobe(k);P.some(1-limita(t*1.5));u.uAbre.value=k;if(t<.8&&Math.random()<.4)poeira(lugar,1.9,.5,6,[.1,.12,.08])},curva.sai);P.some(0);mov.sacode(.22)
  // O monstro encara a máscara e reconhece alguma coisa.
  toca('perdido',{x:casa.x});if(!fx.calmo)await mov.anima(420,(_,k)=>{monstro.inclina.set(-.16*Math.sin(k*Math.PI),.2*Math.sin(k*VOLTA))});monstro.inclina.set(0,0)
  toca('porta-abre',{x:casa.x});mov.anima(680,k=>{P.abre(k);u.uFundo.value=k;lamp.poe(lugar.clone().add(V(0,1.3,.7)),[.12,.5,.85],4.6,.5*k)},curva.suave);await mov.espera(420)
  // O vento da porta puxa.
  toca('porta-engole',{x:casa.x});const boca=()=>P.localToWorld(V(0,-.1,-.05)),suga=ritmo(8,()=>part.emite(5,()=>{const a=sorteia(3.15),r=sorteia(1,2.6),p=casa.clone().add(V(Math.cos(a)*r,sorteia(.1,1.9),Math.sin(a)*r*.8)),vida=sorteia(.4,.7);return {p,v:boca().sub(p).divideScalar(vida),vida,tam:sorteia(.012,.04),cor:Math.random()<.5?forte([.2,.7,1.1],sorteia(.6,1.8)):[.12,.13,.08],tipo:Math.random()<.5?FAISCA:CINZA}}))
  await mov.anima(420,(_,k)=>{suga();if(!fx.calmo)monstro.pos.copy(casa).add(naBola(.03+.05*k));monstro.inclina.x=-.2*k});const e0=monstro.escala,s0=monstro.pos.clone(),f0=monstro.quat.clone();monstro.semSombra=true;if(c3?.vivo)c3.sofre?.(1)
  await mov.anima(fx.calmo?620:760,(k,t)=>{suga();const b=boca();monstro.pos.lerpVectors(s0,b,k);monstro.pos.y+=.6*Math.sin(t*Math.PI);monstro.quat.slerpQuaternions(f0,P.quaternion,limita(k*1.4));if(!fx.calmo)monstro.giro=VOLTA*k*k;monstro.escala=e0*mistura(1,.16,k);monstro.u.uSombra.value=.85*k},curva.entra)
  c3?.some?.();monstro.visivel(false);monstro.escondido=true;toca('porta-bate',{x:casa.x});await mov.anima(130,k=>{P.abre(1-k);u.uFundo.value=1-k},curva.entra);P.abre(0);mov.sacode(.8);mov.congela(70);desvia(.012,420);lamp.poe(lugar,cor,4,0);poeira(lugar.clone().setY(0),2.4,1,40,[.13,.14,.1]);amb.onda(mov,casa,cor,1.5);amb.anel(mov,casa,5,forte(cor,.9),620)
  numero(mov,'Fundo do baralho',casa.clone().add(V(emPe()?-.55:0,1.75,.8)),'#c9f0a0',emPe()?.95:1.25);aoOcultar?.();await mov.espera(620)
  // A porta afunda no chão com o que levou.
  toca('porta-surge',{x:casa.x,v:.7,vel:.9});volta(1100);aparece(amb.penumbra,.62,0,1100,curva.suave);mov.anima(700,k=>{if(!fx.calmo)fx.cine.rola=-.07*(1-k)}).then(()=>fx.cine.rola=0)
  mov.anima(760,(k,t)=>{sobe(1-k);u.uAbre.value=1-t;P.some(limita(t*1.6-.5))},curva.entra).then(()=>P.visible=false);await mov.espera(360);rosto=false;await para();await tiraMascara(v,carta);await mov.espera(120);P.visible=false;lamp.apaga();vitima.u.uDestaque.value=0;await guarda()
 }
 // Fuga com a máscara: ele chega perto, olha nos olhos e deixa passar.
 fx.disfarce=async(carta,monstro,vitima,corpo,{valores=[5,2,6],extras=[],aoEvadir}={})=>{
  const cor=[.5,1,.42],pe=peDe(vitima,corpo),eu=vitima.pos.clone(),casa=centroDe(monstro),guarda=await ergue(carta,cor),x=casa.x;monstro.casa=casa.clone();vitima.u.uDestaque.value=monstro.u.uDestaque.value=1;aparece(amb.penumbra,0,.58,900,curva.suave)
  const volta=foca(pe,[1.45,3,4.8],[.75,1.05,0],{k:.68,ms:1000}),v=await mascarado(carta,vitima,corpo,{cor,breve:true}),m=v.m,para=laco(()=>v.cola())
  const ds=await rola(valores.concat(extras),{de:carta.pos.clone(),lugares:fila(valores.length+extras.length,V(pe.x+2.2,0,pe.z+.35),.6)});await conta(ds,cor)
  const d=eu.clone().sub(casa).setY(0).multiplyScalar(monstro.corpo3d?.vivo?.36:.46);toca('fareja',{x});await mov.anima(760,k=>{monstro.pos.copy(casa).addScaledVector(d,k);monstro.pos.y=casa.y+.3*k},curva.entraSai)
  // Cara a cara. Os olhos da máscara acendem.
  toca('sussurros',{x:pe.x,v:.8});const [f,w]=fio(0,[1.3,.1,.05],.4);await mov.anima(fx.calmo?600:980,(_,k)=>{m.u.uOlhos.value=Math.sin(Math.min(1,k*1.3)*Math.PI*.7)*1.5;w.uAte.value=Math.min(1.14,k*3);w.uForca.value=.8*(1-limita(k*3-2));const a=m.position,b=monstro.corpo3d?.vivo?monstro.corpo3d.ponto(.6,.4):monstro.pos.clone().add(V(0,.3,0));f.segue((s,p)=>{p.lerpVectors(a,b,s)},()=>.09,camera.position);if(!fx.calmo)monstro.inclina.set(-.08,.12*Math.sin(k*VOLTA))});apagaFio(f)
  // Ele abaixa a cabeça e recua.
  await mov.anima(300,k=>monstro.inclina.set(.35*k,0),curva.suave);numero(mov,'Tomou por outro',monstro.pos.clone().add(V(emPe()?-1.9:.1,1.25,.5)),'#c9f0a0',emPe()?.95:1.2);aoEvadir?.(total(ds));const p0=monstro.pos.clone();await mov.anima(820,k=>{monstro.pos.lerpVectors(p0,casa,k);monstro.inclina.x=.35*(1-k)},curva.entraSai);monstro.inclina.set(0,0)
  monstro.vai(mov,{pos:casa,quat:DELADO},480,curva.entraSai);corpo?.reage('alivio');await mov.espera(260);volta(1000);recolhe(ds);aparece(amb.penumbra,.58,0,900,curva.suave);await para();await tiraMascara(v,carta);vitima.u.uDestaque.value=monstro.u.uDestaque.value=0;await guarda()
 }

 // ---------- Amuleto da Sorte ----------
 // O mar da ilustração sobe à mesa. A agulha escolhe um dado para afundar e as ondas rolam os outros.
 fx.sorte=async(carta,{valores=[2,1,5,3],tira=[1],quais=[0,3],novos=[6,4],aoRerrolar}={})=>{
  const cor=[.35,.95,1.2],o=obj8.bussola,M=obj8.mar,w=M.u,centro=V(-1.6,0,-.45),guarda=await ergue(carta,[1,.9,.75]),x=centro.x,lamp=amb.lampada()
  aparece(amb.penumbra,0,.58,1000,curva.suave);const volta=foca(centro,[.3,3.5,5],[.05,.72,-.25],{k:.72,ms:1100}),ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro.clone().add(V(0,0,.25)),valores.length>5?.68:.82)}),saem=tira.map(i=>ds[i]).filter(Boolean),vao=quais.map(i=>ds[i]).filter(d=>d&&!saem.includes(d)),ficam=ds.filter(d=>!saem.includes(d))
  // A bússola abre com o brilho na tampa.
  const alto=()=>naTela(V(centro.x,1.5,centro.z-.75),0,.03*Math.sin(mov.tempo*1.5),0),inclina=()=>olha.clone().multiply(gira(-.22+.05*Math.sin(mov.tempo*1.2),.24+.06*Math.sin(mov.tempo*.9),-.2));o.some(0);o.brilha(.12,[1,.95,.85]);o.u.uAcende.value=0;o.abre(0);o.agulha.rotation.z=0;toca('bussola-pega',{x})
  await voa(o,{de:carta.pos.clone(),ate:alto(),q0:carta.raiz.quaternion.clone(),q1:inclina(),e0:.4,e1:emPe()?1.25:1.42,ms:760,arco:.5,voltas:1})
  let agita=0,alvoA=0,ang=0,vel=0,livre=0;w.uRaio.value=0;w.uForca.value=1;w.uAgita.value=.3;w.uFuro.value.set(0,0,0,0);M.visible=true;M.position.set(centro.x,.02,centro.z+.1);M.scale.set(5.6,4.6,1)
  // Os dados boiam: sobem e descem com a mesma onda que o mar desenha.
  const onda=p=>{const t=mov.tempo;return(.09*Math.sin(p.x*1.7+p.z*.8-t*1.9)+.06*Math.sin(-p.x*1.1+p.z*2.6-t*2.3+1)+.035*Math.sin(p.x*4.1-p.z*2.9-t*3.1))*w.uAgita.value},boiam=new Set(ds)
  const passo=()=>{o.position.copy(alto());o.quaternion.copy(inclina());if(livre)ang+=livre*.06;else{vel=(vel+(alvoA-ang)*.05)*.88;ang+=vel}o.agulha.rotation.z=ang;for(const d of boiam){d.m.position.y=d.p.y+w.uRaio.value*(.09+onda(d.p))}lamp.poe(naTela(o.position,.1,-.1,.8),cor,4.2,.15*o.u.uAcende.value+.06)},para=laco(passo)
  toca('bussola-abre',{x});await mov.anima(380,k=>o.abre(k),curva.passa);pisca(o.canto(),[1.4,1.5,1.7],2.9,820,1.15);aparece(o.u.uAcende,0,.7,500)
  toca('mar-sobe',{x});mov.anima(1000,k=>{w.uRaio.value=.96*k;w.uAgita.value=.3+.7*k},curva.sai);const gotas=ritmo(20,()=>part.emite(3,()=>{const a=sorteia(3.15);return {p:V(centro.x+Math.cos(a)*2.3*w.uRaio.value,.12,centro.z+Math.sin(a)*1.9*w.uRaio.value),v:V(Math.cos(a)*.4,sorteia(.7,2.1),Math.sin(a)*.4),vida:sorteia(.4,.9),tam:sorteia(.01,.03),cor:[.7,1,1.05],tipo:BRILHO,g:-4.5}}))
  // A agulha enlouquece e aponta.
  toca('bussola-gira',{x});livre=1;await mov.anima(fx.calmo?650:1050,(_,k)=>{gotas();livre=mistura(1,7,Math.sin(k*Math.PI*.6))});livre=0;ang%=VOLTA
  // O ângulo, na tela, da bússola até um lugar da mesa.
  const aponta=p=>{const a=o.position.clone().project(camera),b=p.clone().project(camera),t=Math.atan2(b.y-a.y,(b.x-a.x)*camera.aspect)-Math.PI/2+.2;return ang+((t-ang)%VOLTA+VOLTA*1.5)%VOLTA-Math.PI}
  for(const [i,d] of saem.entries()){
   alvoA=aponta(d.p);toca('bussola-para',{x:d.p.x});await mov.espera(fx.calmo?260:460);amb.anel(mov,d.p.clone().setY(.2),1.9,forte(cor,.9),420)
   // O redemoinho.
   toca('mar-engole',{x:d.p.x});boiam.delete(d);const F=w.uFuro.value,p0=d.m.position.clone(),q0=d.m.quaternion.clone(),g=new T.Quaternion();F.set(d.p.x,d.p.z,0,0);const giraA=ritmo(12,()=>part.emite(4,()=>{const a=sorteia(3.15),r=sorteia(.3,.65);return {p:V(d.p.x+Math.cos(a)*r,.16,d.p.z+Math.sin(a)*r),v:V(-Math.sin(a)*1.4,sorteia(.2,1.1),Math.cos(a)*1.4),vida:sorteia(.25,.6),tam:sorteia(.01,.03),cor:[.65,.95,1],tipo:BRILHO,g:-3}}))
   await mov.anima(fx.calmo?620:940,(_,k)=>{giraA();F.z=Math.sin(Math.min(1,k*1.25)*Math.PI*.62)*1.15;const a=k*k*VOLTA*2.2,r=.24*Math.sin(k*Math.PI);d.m.position.set(d.p.x+Math.cos(a)*r,p0.y-1.15*curva.entra(k),d.p.z+Math.sin(a)*r);d.m.quaternion.copy(q0).premultiply(g.setFromAxisAngle(V(.3,1,.2).normalize(),a*1.4))});d.m.visible=false;numero(mov,'−1 dado',d.p.clone().add(V(emPe()?-.95:0,.55,.15)),'#9fe6ff',emPe()?.8:.95)
   part.emite(34,()=>({p:d.p.clone().setY(.1),v:V(sorteia(1.1),sorteia(1.6,4.2),sorteia(1.1)),vida:sorteia(.4,1),tam:sorteia(.014,.045),cor:[.7,1,1.05],tipo:BRILHO,g:-7}));mov.anima(520,k=>{F.z*=1-k;F.w=.7*Math.sin(k*Math.PI)});await mov.espera(200)
  }
  // A onda joga os outros dados para cima.
  if(vao.length){
   toca('mar-joga',{x});livre=5;mov.sacode(.3);const F=w.uFuro.value;F.set(centro.x,centro.z+.3,0,0);await mov.anima(360,k=>{w.uAgita.value=1+1.5*k;gotas()},curva.entra);vao.forEach(d=>{boiam.delete(d);d.u.uCor.value.setRGB(...cor);aparece(d.u.uBrilha,0,.6,250);part.emite(16,()=>({p:d.m.position.clone(),v:V(sorteia(1),sorteia(1.5,4),sorteia(1)),vida:sorteia(.4,1),tam:sorteia(.012,.04),cor:[.7,1,1.05],tipo:BRILHO,g:-7}))})
   mov.anima(900,k=>{w.uAgita.value=2.5-1.7*k;F.w=1.1*Math.sin(k*Math.PI)});await relanca(vao,novos,{centro:()=>V(centro.x,1.25,centro.z+.1),raio:.95,giro:1,cor,ms:1050,caindo:d=>{boiam.add(d);amb.anel(mov,d.p.clone().setY(.15),1.5,forte(cor,.7),380);part.emite(18,()=>({p:d.p.clone(),v:V(sorteia(1),sorteia(1,2.8),sorteia(1)),vida:sorteia(.3,.7),tam:sorteia(.012,.032),cor:[.7,1,1.05],tipo:BRILHO,g:-7}))}});vao.forEach(d=>aparece(d.u.uBrilha,.6,0,400))
  }
  livre=0;ang%=VOLTA;const sorteado=ficam.find(d=>d.v>=fx.sucesso);if(sorteado)alvoA=aponta(sorteado.p);toca('bussola-para',{x});await conta(ficam,cor);if(total(ficam))numero(mov,sucessos(total(ficam)),centro.clone().add(V(0,.95,.55)),'#b9f0ff',1.2);aoRerrolar?.(ficam.map(d=>d.v));await mov.espera(780)
  // A maré baixa.
  toca('mar-sobe',{x,v:.6,vel:.9});volta(1000);recolhe(ficam);aparece(amb.penumbra,.58,0,1000,curva.suave);aparece(o.u.uAcende,.7,0,400);await mov.anima(680,k=>{w.uRaio.value=.96*(1-k);w.uForca.value=1-k*k;w.uAgita.value=.8*(1-k)},curva.suave);M.visible=false;toca('bussola-fecha',{x});await mov.anima(220,k=>o.abre(1-k),curva.entra)
  await para();await voa(o,{ate:carta.pos.clone(),q1:carta.raiz.quaternion.clone(),e1:.4,ms:500,arco:.35,voltas:0,cada:k=>o.some(limita(k*2.6-1.6))});o.visible=false;w.uForca.value=0;lamp.apaga();saem.forEach(d=>{d.u.uApaga.value=d.u.uAcende.value=0});await guarda()
 }
}
