// Diana Stanley: Amuleto Roubado, Chame a Tempestade, Conhecimento Obscuro, Práticas Proibidas e a defesa dela.
// Nenhuma regra mora aqui. Quem chama diz os números e os lugares, e recebe avisos no instante em que a mesa deve mudar.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {pontaDoRisco,comecos} from './objetos12.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2,FOGO=[1.35,.62,.17],VIOLETA=[.80,.52,1.55],MAL=[2.1,.2,.07],JADE=[.24,1.25,.95],SOMBRA=[.62,.16,1.05]

export function criarDiana({fx,mov,part,amb,sol,esp,obj6,od,camera,lente,numero:escreve}){
 const {V,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,impacto,olha,choque,conjura,fumo}=fx.pecas,mapa=fx.mapa,o=mapa.o,{lua}=obj6,{raio}=esp,corDoRaio=esp.uRaio.uCor.value
 const emPe=()=>camera.aspect<1,alto=(p,y)=>p.clone().setY(p.y+y),trecho=(t,a,b)=>limita((t-a)/(b-a)),liso=(t,a,b)=>curva.suave(trecho(t,a,b))
 // Com o celular em pé, os textos encolhem.
 const numero=(m,texto,p,cor,tam=1)=>escreve(m,texto,p,cor,emPe()?tam*.62:tam)
 const agenda=()=>{const f=new Set();return (n,quando,t,fn)=>{if(t>=quando&&!f.has(n)){f.add(n);fn()}}}
 const vira=(corpo,rumo,ms)=>{const a=corpo.vira,d=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));return mov.anima(ms,k=>corpo.vira=a+d*k,curva.suave)}
 const contra=(corpo,c,f=1)=>corpo?.u.uContra.value.setRGB(c[0]*f,c[1]*f,c[2]*f)
 const ergue=(corpo,ate,ms=700)=>{const a=corpo.ergue;return mov.anima(ms,k=>corpo.ergue=mistura(a,ate,k),curva.suave)}
 const relogio=(corpo,clipe)=>{const T0=mov.tempo;return ()=>corpo.clipe===clipe?corpo.tempo:mov.tempo-T0+.001}
 const topoDaCarta=(alvo)=>alvo.corpo3d?.vivo?mirar(alvo):alto(alvo.pos,.12)
 // Um corte seco de câmera: a vista já aparece no lugar novo.
 const corta=(p,pos,alvo,fov=38)=>{const c=fx.cine,e=emPe()?1.4:1;c.vez=(c.vez||0)+1;c.pos.copy(p).add(V(...pos).multiplyScalar(e));c.alvo.copy(p).add(V(...alvo));c.fov=fov;c.rola=0;c.k=1;const vez=c.vez;return {vez,anda(pos2,alvo2,ms,f2=fov,ease=curva.suave){const a=c.pos.clone(),b=p.clone().add(V(...pos2).multiplyScalar(e)),a0=c.alvo.clone(),b0=p.clone().add(V(...alvo2)),f0=c.fov;return mov.anima(ms,k=>{if(c.vez!==vez)return;c.pos.lerpVectors(a,b,k);c.alvo.lerpVectors(a0,b0,k);c.fov=mistura(f0,f2,k)},ease)},volta(ms=900){if(mapa.emenda||c.vez!==vez)return Promise.resolve();return mov.anima(fx.calmo?1:ms,k=>{if(c.vez===vez)c.k=1-k},curva.entraSai)}}}

 // ---------- Amuleto Roubado ----------
 // Curto, porque ela o usa toda rodada: a joia sai do manto, o olhar dela paga o preço e o tempo ganha mais um passo.
 fx.amuletoRoubado=async(vitima,corpo,{aoGanhar}={})=>{
  const eu=vitima.pos.clone(),x=eu.x,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,luz=amb.lampada()
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.62,320,curva.suave);const fica=mapa.olhar(eu,[-.1,2.35,2.75],[-.12,1.5,0],{ms:380,fov:35});ergue(corpo,.16,380);vira(corpo,.08,380)
  corpo.reage('amuleto',{mesmo:true,passa:.12});const agora=relogio(corpo,'amuleto')
  await mov.anima(1660,()=>{
   const t=agora(),j=corpo.meioDaJoia(),k=liso(t,.50,.84)*(1-liso(t,1.10,1.34));luz.poe(j.clone().add(V(.05,.05,.22)),JADE,2.4,.42*k);contra(corpo,JADE,.30*k)
   marca('tira',.25,t,()=>toca('amuleto-tira',{x}))
   if(k>.2&&Math.random()<.8)part.emite(1,()=>({p:j.clone().add(naBola(.05)),v:naBola(.25).add(V(0,.15,0)),vida:sorteia(.3,.7),tam:sorteia(.008,.024),cor:forte(JADE,sorteia(.8,2.4)),tipo:BRILHO,turb:.4}))
   // O preço: um fio escuro sai da cabeça dela e entra na joia.
   if(t>.62&&t<1.0){const a=corpo.cabeca(),d=j.clone().sub(a);part.emite(2,()=>({p:a.clone().add(naBola(.10)),v:d.clone().multiplyScalar(2.6).add(naBola(.35)),vida:.36,tam:sorteia(.03,.08),cor:Math.random()<.6?[.03,.012,.05]:forte(SOMBRA,.7),tipo:Math.random()<.6?FUMACA:BRILHO,ar:.3}))}
   marca('paga',.84,t,()=>{toca('amuleto-paga',{x});clareia(.06,[.35,1,.8],300);amb.clarao(mov,j,JADE,2.6,420,.7);choque(j,.045,620);mov.sacode(.16);amb.anel(mov,eu,4.4,forte(JADE,.8),640);estilhaco(j,JADE,22,2.2,{g:-1.5,tam:.02});corpo.u.uGolpe.value=.0
    numero(mov,'+1 ação',alto(eu,emPe()?1.0:1.02).add(V(emPe()?.12:.80,emPe()?-.35:-.12,.45)),'#ffd98a',.36);aoGanhar?.()})
   marca('guarda',1.33,t,()=>toca('amuleto-guarda',{x}))
  })
  luz.apaga();contra(corpo,JADE,0);aparece(amb.penumbra,amb.penumbra.value,0,450,curva.suave);vira(corpo,vira0,380);ergue(corpo,ergue0,420);vitima.u.uDestaque.value=0;await fica(460)
 }

 // ---------- Chame a Tempestade ----------
 // Ela ergue o punhal e o céu responde. O raio passa por ela, atravessa o mapa e cai no espaço escolhido.
 // alvos: quem está lá, com {alvo,dano,desgaste,mata}. ficha: onde a perdição vai pousar. folha: para onde vai a que não couber no mapa.
 fx.chameATempestade=async(vitima,corpo,{destino,alvos=[],ficha=null,folha=null,aoAcertar,aoPousar}={})=>{
  const eu=vitima.pos.clone(),x=eu.x,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,C=od.ceu,cu=C.u,H=od.chuva,calmo=fx.calmo,cor0=corDoRaio.clone(),luz=amb.lampada(),luz2=amb.lampada(),sons=[]
  const c=(ficha||destino).clone().setY(0),cor=VIOLETA,pinta=(p,f,tam=30,y=6.4)=>{C.visible=f>.01;C.position.set(p.x,y,p.z);C.scale.set(tam,tam,1);cu.uForca.value=f}
  corDoRaio.setRGB(.62,.42,1.25);cu.uCor.value.setRGB(.72,.62,1.25);cu.uFlash.value=0;cu.uOlho.value=0;H.u.uCor.value.setRGB(.16,.17,.26)
  let flash=0;const pisca=(f,q)=>{flash=Math.max(flash,f);cu.uOnde.value.set(sorteia(.5),sorteia(.5));if(q)cu.uOnde.value.copy(q)}
  const ceu=()=>{flash*=.86;cu.uFlash.value=flash;cu.uGira.value=mov.tempo*.16}
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,1,800,curva.suave);vira(corpo,.12,600);ergue(corpo,.02,600)
  const fica=mapa.olhar(eu,[-.35,1.35,3.7],[0,1.42,0],{ms:760,fov:40})
  corpo.reage('raios',{mesmo:true,passa:.22});const agora=relogio(corpo,'raios');sons.push(toca('chama-vento',{x}));let perto=null
  const faz=ritmo(calmo?170:62,()=>{
   const p=corpo.lamina(1),de=alto(eu,6.2).add(V(sorteia(1.6),0,-.8+sorteia(.8)));raio(de,p,{larg:sorteia(.022,.045),galhos:5,vida:.16,torto:.24});pisca(1.1)
   // O raio desce pelo braço e pelo peito, como na carta.
   const a=corpo.cotoveloD(),b=corpo.local(-.10,1.22,.16),d=corpo.pavio();raio(p,a,{larg:.013,galhos:2,vida:.13,passos:8});raio(a,b,{larg:.012,galhos:2,vida:.13,passos:7});if(Math.random()<.6)raio(b,d,{larg:.010,galhos:2,vida:.12,passos:8});if(Math.random()<.4)raio(b,corpo.local(sorteia(.5),.03,sorteia(.5)),{larg:.009,galhos:1,vida:.14,passos:9})
   estilhaco(p,cor,5,2.4,{tam:.018,vida:.4});if(!calmo)mov.tremor=Math.max(mov.tremor,.22)
  })
  await mov.anima(3180,()=>{
   const t=agora(),ch=liso(t,.2,1.1),raios=t>1.64&&t<2.86,carga=liso(t,2.55,3.0),p=corpo.lamina(1);ceu();pinta(eu,ch*.96);H.visible=true;H.position.copy(eu).setY(0);H.scale.set(1,1,1);H.u.uForca.value=ch
   corpo.vela.cor=t>.7?[.80,.46,1.5]:null;corpo.vela.tam=1+.45*ch
   const pulsa=raios?.75+.5*Math.random():0;luz.poe(corpo.local(-.05,1.35,.55),[.95,.80,1.5],3.6,.10*ch+.62*pulsa);luz2.poe(p.clone().add(V(0,.1,.25)),[.9,.75,1.5],4,.7*pulsa+.8*carga*(t<3.1?1:0));contra(corpo,[.8,.68,1.5],.18*ch+1.25*pulsa)
   if(ch>.3&&Math.random()<.35)part.emite(2,()=>{const a=sorteia(Math.PI),r=sorteia(.7,1.6);return {p:eu.clone().add(V(Math.cos(a)*r,sorteia(.05,.6),Math.sin(a)*r)),v:V(-Math.sin(a)*2.6,sorteia(.5,1.8),Math.cos(a)*2.6),vida:sorteia(.5,1),tam:sorteia(.02,.07),cor:[.05,.05,.07],tipo:Math.random()<.5?CINZA:FUMACA,turb:.5}})
   marca('troveja',.5,t,()=>{toca('chama-trovao',{x:x+2,v:.75});pisca(.7)});marca('ergue',1.05,t,()=>{toca('chama-ergue',{x});pisca(.9);perto=mapa.olhar(eu,[-.62,.62,3.5],[-.10,1.78,0],{ms:520,fov:46})})
   if(t>1.1&&t<1.64&&Math.random()<.4)raio(p,p.clone().add(V(sorteia(.35),sorteia(.3,.9),sorteia(.3))),{larg:.010,galhos:2,vida:.12,passos:8})
   marca('cai',1.64,t,()=>{toca('raio-corpo',{x});sons.push(toca('raio-chia',{x}));clareia(.34,[.86,.8,1],420);choque(p,.07,800);mov.congela(110);mov.sacode(.8);amb.anel(mov,eu,7,forte(cor,.9),800);poeira(eu.clone().setY(0),1.3,1.1,30);cu.uOlho.value=1})
   if(raios)faz()
   // Ela junta tudo na ponta do punhal e aponta para longe.
   if(carga>.05&&t<3.04)part.emite(4,()=>{const q=naBola(.55);return {p:p.clone().add(q),v:q.multiplyScalar(-4.2),vida:.2,tam:sorteia(.012,.04),cor:forte(cor,sorteia(1,3)),tipo:FAISCA}})
   marca('lanca',3.0,t,()=>{toca('raio-lanca',{x});mov.sacode(.6);for(let i=0;i<4;i++)raio(p,p.clone().add(V(sorteia(1.2),3.6+sorteia(.6),2.2+sorteia(1))),{larg:.05,galhos:3,vida:.26});clareia(.8,[.9,.86,1],520);pisca(2)})
  })
  for(const s of sons)s?.para?.(160);corpo.vela.cor=null;corpo.vela.tam=1;contra(corpo,cor,0);luz2.apaga()
  // ----- o espaço escolhido
  for(const a of alvos)a.alvo.u.uDestaque.value=1
  const S=2.5,topo=()=>c.clone().add(V(sorteia(1.1),6.3,-1.2+sorteia(1))),cam=corta(c,[1.0,1.7,6.4],[0,1.75,0],44),sb=od.simbolos[0],su=sb.u;pinta(c,1,34,6.6);H.position.copy(c);cu.uOlho.value=0
  sb.visible=true;sb.position.copy(c).setY(.04);sb.scale.set(S,S,1);su.uK.value=su.uFrio.value=su.uAceso.value=su.uEsvai.value=0;su.uForca.value=1;su.uCor.value.setRGB(1.0,.80,1.7)
  cam.anda([.7,1.9,5.7],[0,1.4,0],620,44,curva.linear);sons.push(toca('chama-cala',{x:c.x}))
  // O instante mudo antes do golpe: o ar se arrepia e o chão solta faíscas para cima.
  await mov.anima(430,(_,k)=>{ceu();if(Math.random()<.3)pisca(.35);cu.uOlho.value=k;luz.poe(alto(c,1),[.7,.6,1.4],4,.12*k);if(Math.random()<.6){const a=sorteia(Math.PI),r=sorteia(.2,1.2),p=c.clone().add(V(Math.cos(a)*r,.03,Math.sin(a)*r));raio(p,p.clone().add(V(sorteia(.15),sorteia(.25,.8)*k,sorteia(.15))),{larg:.007,galhos:1,vida:.10,passos:6})}})
  const bate=(p,f=1)=>{for(let i=0;i<(f>.8?5:2);i++)raio(i?topo():c.clone().add(V(.2,6.4,-1)),p.clone().add(i>2?naBola(.3).setY(0):V()),{larg:(.13-.025*i)*f,galhos:f>.8?9:4,vida:.34*f+.08,torto:.17,passos:20});pisca(2.2*f)}
  toca('raio-mundo',{x:c.x});bate(c);clareia(.75,[.93,.9,1],560);choque(alto(c,.4),.13,900);desvia(.03,420);mov.congela(150);mov.sacode(1);amb.anel(mov,c,11,forte(cor,1.4),900);amb.onda(mov,c,cor,1.6);amb.clarao(mov,alto(c,1.6),[1,.88,1.5],10,900,1.5);poeira(c,3,3,60,[.12,.11,.12]);estilhaco(alto(c,.15),[1.2,.9,1.8],90,7.5,{alto:1.1,tam:.04,vida:1})
  for(let i=0;i<14;i++){const a=sorteia(VOLTA);sol?.solta(i%2?'pedra':'lasca',{p:c.clone().add(V(Math.cos(a)*.3,.1,Math.sin(a)*.3)),v:V(Math.cos(a)*sorteia(1.5,4),sorteia(3,6.5),Math.sin(a)*sorteia(1.5,4)),tam:sorteia(.05,.14),cor:[.11,.10,.11],vida:1.7,gira:10,g:-10})}
  // Quem está lá leva o golpe no mesmo instante.
  const mortos=[];for(const a of alvos){const p=topoDaCarta(a.alvo);raio(topo(),p,{larg:.07,galhos:6,vida:.4});if(!a.dano)continue
   a.alvo.corpo3d?.sofre?.(1);a.alvo.u.uGolpe.value=1;aparece(a.alvo.u.uGolpe,1,0,620);if(a.desgaste!==undefined)aparece(a.alvo.u.uDano,a.alvo.u.uDano.value,a.desgaste,260,curva.sai);numero(mov,'−'+a.dano,p.clone().add(V(.55,.35,.5)),'#d9b8ff',1.35);if(a.mata)mortos.push(a)}
  aoAcertar?.();let q=0;await mov.anima(620,(_,k)=>{ceu();luz.poe(alto(c,1.4),[1,.88,1.5],7,1.0*(1-k)**2);if(q<3&&k>.24*(q+1)){q++;bate(c.clone().add(V(sorteia(.5),0,sorteia(.5))),.62);mov.sacode(.4);toca('raio',{x:c.x,v:.8})}})
  const fins=Promise.all(mortos.map(a=>fx.derrotar(a.alvo,{cor:[.72,.5,1.4],ms:1300})))
  // ----- o raio risca o símbolo no chão
  const inicios=comecos();let traco=0;cam.anda([.10,4.9,3.0],[0,.1,.05],900,40);toca('raio-risca',{x:c.x});const RISCA=calmo?900:1500,pt=V()
  const solda=ritmo(calmo?110:46,k=>{const p=pt.clone();raio(p.clone().add(V(sorteia(.5),4.6,-.9+sorteia(.4))),p,{larg:sorteia(.028,.05),galhos:2,vida:.10,torto:.12,passos:12});estilhaco(p,[1.3,1,1.9],7,3.2,{tam:.02,vida:.5});pisca(.8);part.emite(2,()=>({p:p.clone(),v:V(sorteia(.2),sorteia(.4,1),sorteia(.2)),vida:sorteia(.6,1.2),tam:sorteia(.05,.13),cor:[.06,.055,.07],tipo:FUMACA,ar:1}))})
  await mov.anima(RISCA,(_,k)=>{ceu();su.uK.value=k;pontaDoRisco(k,pt).multiplyScalar(.4435*S).add(c).setY(.05);solda();luz.poe(alto(pt,.35),[1,.84,1.6],3.2,.85+.3*Math.random());if(!calmo)mov.tremor=Math.max(mov.tremor,.26);while(traco<inicios.length&&k>=inicios[traco]){traco++;bate(pt.clone(),.55);mov.sacode(.22);toca('raio',{x:c.x,v:.45,vel:1.1})}})
  su.uK.value=1.01;toca('chama-longe',{x:c.x});choque(c,.05,700);amb.anel(mov,c,5,forte(cor,.7),700)
  // O chão esfria, a chuva para, e o desenho começa a pulsar em vermelho.
  const po=ritmo(38,()=>part.emite(2,()=>{pontaDoRisco(Math.random(),pt).multiplyScalar(.4435*S).add(c);return {p:pt.clone().setY(.06),v:V(sorteia(.12),sorteia(.3,.9),sorteia(.12)),vida:sorteia(.8,1.7),tam:sorteia(.03,.12),cor:Math.random()<.7?[.05,.045,.055]:[1.4,.4,.1],tipo:Math.random()<.7?FUMACA:BRILHO,ar:.8,turb:.2}}))
  await mov.anima(1050,(_,k)=>{ceu();po();su.uFrio.value=k;su.uAceso.value=liso(k,.55,1);H.u.uForca.value=1-k;pinta(c,1-liso(k,.2,1),34,6.6);luz.poe(alto(c,.5),k<.55?[1.2,.6,.5]:[1.6,.14,.05],3.4,.28*(1-k)+.42*liso(k,.55,1))})
  await fins;H.visible=C.visible=false;corDoRaio.copy(cor0)
  // ----- corta para a perdição
  aparece(amb.penumbra,amb.penumbra.value,.55,300,curva.suave)
  let volta
  if(ficha){volta=await brota(c,{simbolo:sb,S,luz});aoPousar?.()}
  else{const cam2=corta(c,[0,6.2,7.0],[0,.2,-.25],38);mov.anima(700,k=>su.uEsvai.value=k);await mapa.engolida(c,folha);volta=cam2}
  sb.visible=false;luz.apaga();for(const a of alvos)a.alvo.u.uDestaque.value=0;vira(corpo,vira0,1);ergue(corpo,ergue0,1);vitima.u.uDestaque.value=0;aparece(amb.penumbra,amb.penumbra.value,0,850,curva.suave);await volta.volta(900)
 }
 // Corta para perto do chão: o símbolo incha, racha, e a ficha sai dele.
 async function brota(c,{simbolo,S,luz}){
  const cam=corta(c,[.55,1.75,2.75],[0,.28,0],36),su=simbolo.u;toca('perdicao-brota',{x:c.x});cam.anda([.35,2.35,3.35],[0,.30,0],1500,36);clareia(.12,[1,.2,.1],320)
  const v=o.veia(c,3.4,MAL),e=o.espinho(c,1.05,MAL),g=o.ficha('Perdição',alto(c,-.3),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...MAL);g.u.uAcende.value=1.2;g.visible=false
  mov.anima(1100,k=>v.u.uRaio.value=k*.9,curva.sai5)
  await mov.anima(420,(_,k)=>{su.uAceso.value=1+.8*Math.sin(k*18)*k;luz.poe(alto(c,.45),[1.8,.16,.05],3.4,.4+.5*k);if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.3*k);if(Math.random()<.7)part.emite(3,()=>{const a=sorteia(Math.PI),r=sorteia(.1,.42*S);return {p:c.clone().add(V(Math.cos(a)*r,.05,Math.sin(a)*r)),v:V(-Math.cos(a)*.8,sorteia(.5,1.7),-Math.sin(a)*.8),vida:sorteia(.4,.9),tam:sorteia(.012,.04),cor:forte(MAL,sorteia(.6,1.6)),tipo:BRILHO,turb:.4}})})
  toca('espinhos',{x:c.x,v:.8});toca('perdicao-cai',{x:c.x,v:.8});mov.sacode(.45);choque(alto(c,.2),.05,650);amb.clarao(mov,alto(c,.6),[1,.16,.06],4,700,1.1);amb.anel(mov,c,3.8,forte(MAL,.6),560);estilhaco(alto(c,.1),[1,.2,.08],34,3.8);poeira(c.clone().setY(0),1.1,1,20,[.10,.05,.045])
  mov.anima(260,k=>e.u.uCresce.value=k,curva.passa);g.visible=true
  await mov.anima(fx.calmo?300:760,(_,k)=>{const h=k<.45?curva.sai(k/.45):1-curva.entra((k-.45)/.55);g.position.copy(c).setY(.05+1.05*h);g.rotation.set(VOLTA*curva.suave(k),VOLTA*(k-1),0);g.scale.setScalar(.46*mistura(.4,1,Math.min(1,k*2.2)));su.uEsvai.value=.75*k;luz.poe(alto(c,.6),[1.8,.16,.05],3.4,.7*(1-k))})
  g.position.copy(c).setY(.05);g.rotation.set(0,0,0);g.scale.setScalar(.46);toca('ficha-pousa',{x:c.x});mov.sacode(.2);poeira(c.clone().setY(0),.8,.8,12);aparece(g.u.uAcende,1.2,.12,900)
  mov.anima(420,k=>{e.u.uCurva.value=k*1.2;e.u.uCresce.value=1-k},curva.entra).then(()=>e.visible=false);mov.anima(1200,k=>v.u.uForca.value=1-k,curva.suave).then(()=>v.visible=false)
  await mov.anima(650,k=>su.uEsvai.value=.75+.25*k);return cam
 }

 // ---------- Conhecimento Obscuro ----------
 // Ela fecha os olhos e não está mais sozinha: encapuzados com velas cercam os dados.
 // O símbolo de cada perdição do espaço sobe do chão e entra em um dado, que vale um a mais.
 fx.conhecimentoObscuro=async(carta,vitima,corpo,{valores=[4,3,5,2],quais=[0,1],novos,fontes=[]}={})=>{
  const {rola,fila,escurece,acende,conta,recolhe,sucessos,total,vira:viraDado}=fx.pecas,cor=SOMBRA,centro=V(-2.0,0,-.35),x=centro.x,desfaz=await conjura(carta,cor,{alto:.6}),luz=amb.lampada(),vela=amb.lampada(),vivo=!!corpo?.vivo
  carta.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.96,900,curva.suave);const pe=emPe(),volta=mapa.olhar(centro,pe?[-.45,4.2,7.6]:[.25,2.35,6.1],[pe?-.62:-.35,pe?.35:1.02,-.4],{ms:950,fov:pe?40:38});toca('culto-chega',{x})
  const ds=await rola(valores,{de:carta.pos.clone(),lugares:fila(valores.length,centro.clone().add(V(.15,0,.55)),valores.length>5?.66:.76)}),vao=quais.map(i=>ds[i]).filter(Boolean)
  for(const d of ds)if(!vao.includes(d)&&d.v<fx.sucesso)escurece(d,.7)
  // A carta se afasta para o lado, para deixar os dados à vista.
  {const a=carta.pos.clone(),b=centro.clone().add(V(pe?-.35:2.95,0,pe?3.5:.25));mov.anima(620,k=>{carta.pos.x=mistura(a.x,b.x,k);carta.pos.z=mistura(a.z,b.z,k)},curva.entraSai)}
  // Em volta da mesa, de uma ponta à outra. Cada um olha para o meio.
  const roda=[[0,-1.18],[3,-.62],[1,.02],[5,.64],[2,1.16]].map(([i,a])=>({c:od.cultos[i],a})),q=new T.Quaternion(),cima=V(0,1,0);let poeC=()=>{for(const {c,a} of roda){const p=centro.clone().add(V(Math.sin(a)*(pe?1.9:2.75)+.15,0,-.55-Math.cos(a)*1.55));q.setFromAxisAngle(cima,Math.atan2(camera.position.x-p.x,camera.position.z-p.z)*.75);c.poe(p,q,2.75+.12*Math.cos(a*5))}}
  for(const {c} of roda){c.u.uForca.value=1;c.u.uSurge.value=0}
  const murmura=toca('culto-murmura',{x});if(vivo){vira(corpo,.55,600);corpo.reage('obscuro',{mesmo:true,passa:.2})}
  const T0=mov.tempo,agora=vivo?relogio(corpo,'obscuro'):()=>mov.tempo-T0,marca=agenda(),glifos=vao.map((d,i)=>({d,g:od.glifos[i%od.glifos.length],de:(fontes[i%Math.max(1,fontes.length)]||vitima.pos.clone().add(V(Math.cos(i*2.1+.4)*.75,0,.35+Math.sin(i*2.1+.4)*.55))).clone().setY(.1)}));let feitos=0,viradas=[]
  await mov.anima(3750,()=>{
   const t=agora(),muda=liso(t,1.86,2.06),fim=liso(t,3.30,3.72);poeC();const c=FOGO.map((v,j)=>mistura(v,[1.15,.30,1.65][j],muda))
   roda.forEach(({c:m},i)=>{const ordem=Math.abs(i-2),ac=liso(t,.30+.16*ordem,.55+.16*ordem)*(1-liso(t,3.14+.09*i,3.26+.09*i));m.u.uSurge.value=liso(t,.05+.10*ordem,1.0+.10*ordem)*(1-fim);m.luz(ac*(1+.5*muda*(1-liso(t,2.1,2.5))),c);marca('v'+i,.32+.16*ordem,t,()=>toca('vela',{x:x+(i-2)*1.2,v:.45,vel:1+.05*i}));marca('s'+i,3.14+.09*i,t,()=>{const p=m.fogo.position;part.emite(4,()=>({p:p.clone(),v:V(sorteia(.12),sorteia(.4,.9),sorteia(.1)),vida:sorteia(.6,1.1),tam:sorteia(.04,.10),cor:[.10,.09,.11],tipo:FUMACA,ar:1,turb:.2}))})})
   if(vivo)corpo.vela.cor=c,corpo.vela.tam=1+.7*muda*(1-liso(t,2.2,2.7));vela.poe(alto(centro,1.1).add(V(0,0,.5)),c,4.8,.34*liso(t,.3,.9)*(1-fim)*(.93+.07*Math.sin(mov.tempo*13)))
   if(!vivo&&t>.2)carta.auraAlvo=.8*(1-fim)
   glifos.forEach(({d,g,de},i)=>{
    const s=1.0+i*.10,v=1.98+i*.12,sobe=liso(t,s,s+.5),vai=curva.entra(trecho(t,v,v+.42)),u=g.u;marca('g'+i,s,t,()=>{toca('perdicao-sobe',{x:de.x,v:.7,vel:1+.06*i});amb.anel(mov,de.clone().setY(0),1.7,forte(MAL,.5),480)})
    g.visible=t>s&&vai<1;if(!g.visible)return;const a=t*1.7+i*VOLTA/Math.max(1,glifos.length),alvo=d.p.clone().add(V(0,.25,0)),paira=de.clone().lerp(alvo,.35).add(V(Math.cos(a)*.34,1.42+.10*Math.sin(t*4+i),Math.sin(a)*.22));g.position.lerpVectors(de,paira,sobe).lerp(alvo,vai).add(V(0,.5*Math.sin(vai*Math.PI),0));g.quaternion.copy(olha);g.scale.setScalar(mistura(.2,.62,sobe)*(1-.55*vai));u.uForca.value=sobe;u.uCor.value.setRGB(...MAL)
    if(Math.random()<.6)part.emite(1,()=>({p:g.position.clone().add(naBola(.18)),v:naBola(.3),vida:sorteia(.3,.7),tam:sorteia(.012,.04),cor:forte(MAL,sorteia(.5,1.5)),tipo:BRILHO,turb:.3}))})
   marca('abre',1.96,t,()=>{toca('culto-abre',{x});clareia(.07,[.8,.4,1],420);choque(alto(centro,1),.04,800);desvia(.012,360)})
   glifos.forEach(({d},i)=>marca('d'+i,2.40+i*.12,t,()=>{feitos++;toca('dado-brilha',{x:d.p.x,v:.7});amb.clarao(mov,alto(d.p,.4),[1.4,.18,.08],2.4,420,.9);estilhaco(alto(d.p,.3),MAL,20,2.6,{tam:.02});d.u.uCor?.value.setRGB(...MAL);viradas.push(viraDado(d,novos?.[i]??Math.min(6,d.v+1),{alto:.55,voltas:1,ms:480,fim(){if(d.v>=fx.sucesso)acende(d);numero(mov,'+1',alto(d.p,.62).add(V(0,0,.1)),'#ff9a7a',1)}}))}))
   luz.poe(alto(centro,.9),MAL,3.2,.22*liso(t,1.2,1.9)*(1-liso(t,3.0,3.5)))
  })
  await Promise.all(viradas);murmura?.para?.(500);for(const {c} of roda)c.some();for(const {g} of glifos)g.visible=false;luz.apaga();vela.apaga();if(vivo){corpo.vela.cor=null;corpo.vela.tam=1;vira(corpo,corpo.dados.vira,600)}carta.auraAlvo=0
  for(const d of ds)if(d.v>=fx.sucesso&&!vao.includes(d))acende(d);await conta(vao);if(total(ds))numero(mov,sucessos(total(ds)),alto(centro,1.15).add(V(.1,0,.5)),'#ffc9a8',1.15)
  await mov.espera(760);recolhe(ds);aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);carta.u.uDestaque.value=vitima.u.uDestaque.value=0;await Promise.all([volta(900),desfaz()])
 }

 // ---------- Práticas Proibidas ----------
 // O horror chega para tomar a mente dela. Ela o agarra, crava no chão com o punhal, e ele brota como perdição.
 fx.praticasProibidas=async(vitima,corpo,{fichas=[],n=fichas.length||1,folha=null,aoPousar}={})=>{
  const eu=vitima.pos.clone(),x=eu.x,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,luz=amb.lampada(),luz2=amb.lampada(),F=od.fumos,cor=SOMBRA,V0=[-.42,.40,-.05,.12]
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.88,500,curva.suave);const fica=mapa.olhar(eu,[.55,1.75,4.3],[0,1.05,.15],{ms:560,fov:38});ergue(corpo,.08,520);vira(corpo,.10,520)
  corpo.reage('proibida',{mesmo:true,passa:.12});const agora=relogio(corpo,'proibida');toca('proibida-chega',{x});if(!fx.calmo){lente.uMexe.value=1}
  const novos=fichas.map((q,i)=>({q:q.clone().setY(.03),s:od.simbolos[i%od.simbolos.length]}));let chao=eu.clone(),pousos=[];for(const f of F){f.u.uCor.value.setRGB(...cor);f.u.uFecha.value=0;f.u.uSobe.value=.5}
  await mov.anima(3350,()=>{
   const t=agora(),vem=liso(t,0,.35),pega=liso(t,.62,1.05),suga=liso(t,1.12,1.42),mao=corpo.maoD();if(t<1.3)chao.copy(corpo.lamina(1)).setY(.04)
   if(!fx.calmo){lente.uCentro.value.copy(fx.tela(corpo.cabeca()));lente.uHorror.value=.42*vem*(1-pega)}
   // A fumaça desce por cima dela; quando agarrada, afina e escorre pela lâmina.
   F.forEach((f,i)=>{f.visible=t<1.5;const c=corpo.cabeca(),larg=mistura(1.9,.5,pega)*(1-.8*suga),h=mistura(2.0,1.15,pega)*(1-.85*suga),p=c.clone().add(V(V0[i]*(1-pega),-.62,.12-.10*i)).lerp(mao.clone().add(V(V0[i]*.15,-.05,.10)),pega).lerp(chao,suga);f.position.copy(p).add(V(0,h*.5,0).applyQuaternion(olha));f.quaternion.copy(olha);f.scale.set(larg,h,1);f.u.uFecha.value=pega;f.u.uSobe.value=mistura(-.6,-2.4,pega);f.u.uForca.value=vem*(.95-.1*i)*(1-.6*suga)})
   luz.poe(corpo.cabeca().add(V(.1,.1,.6)),cor,3,.35*vem*(1-suga));contra(corpo,[.7,.22,1.1],.75*vem*(1-suga)+.4*pega*(1-suga));if(vem>.4&&t<1.2&&Math.random()<.7)part.emite(2,()=>({p:corpo.cabeca().add(naBola(.45)),v:naBola(.5).add(V(0,-.3,0)),vida:sorteia(.4,.9),tam:sorteia(.04,.12),cor:Math.random()<.7?[.02,.008,.03]:forte(cor,.8),tipo:Math.random()<.7?FUMACA:BRILHO,turb:.5}))
   marca('agarra',.74,t,()=>{toca('proibida-agarra',{x});mov.sacode(.25);amb.clarao(mov,mao,cor,2.4,300,.7)})
   marca('crava',1.15,t,()=>{toca('proibida-crava',{x});chao.copy(corpo.lamina(1)).setY(.04);mov.congela(110);mov.sacode(.75);choque(chao,.07,760);clareia(.07,[.8,.3,1],300);amb.anel(mov,chao,5.5,forte(MAL,.5),760);poeira(chao.clone().setY(0),1,.9,26,[.09,.06,.09]);estilhaco(alto(chao,.05),[1.1,.3,1.6],34,3.6)
    numero(mov,n>1?`${n} horrores evitados`:'Horror evitado',alto(eu,emPe()?1.6:1.9).add(V(emPe()?.2:1.0,0,.3)),'#d9b8ff',.8)
    // As rachaduras correm do punhal até onde cada perdição vai nascer.
    for(const {q} of novos){const passos=9;for(let i=1;i<=passos;i++){const p=chao.clone().lerp(q,i/passos);mov.espera(i*34).then(()=>{part.emite(4,()=>({p:p.clone().add(V(sorteia(.06),.04,sorteia(.06))),v:V(sorteia(.4),sorteia(.4,1.5),sorteia(.4)),vida:sorteia(.3,.7),tam:sorteia(.014,.045),cor:forte(Math.random()<.5?MAL:cor,sorteia(.8,2)),tipo:BRILHO,turb:.3}));raio(chao.clone().lerp(q,(i-1)/passos).setY(.05),p.clone().setY(.05),{larg:.012,galhos:1,vida:.3,passos:4})})}}
    const v=o.veia(chao,3.6,MAL);mov.anima(700,k=>v.u.uRaio.value=.85*k,curva.sai).then(()=>mov.espera(700)).then(()=>mov.anima(900,k=>v.u.uForca.value=1-k)).then(()=>v.visible=false)})
   novos.forEach(({q,s},i)=>{
    const a=1.50+i*.26,u=s.u;marca('s'+i,a,t,()=>{s.visible=true;s.position.copy(q).setY(.045+.002*i);s.scale.set(1.35,1.35,1);u.uFrio.value=.7;u.uAceso.value=0;u.uEsvai.value=0;u.uForca.value=1;u.uCor.value.setRGB(1.5,.3,.2);toca('raio-risca',{x:q.x,v:.35,vel:1.5})})
    if(s.visible){u.uK.value=trecho(t,a,a+.36)*1.01;u.uAceso.value=liso(t,a+.18,a+.5);u.uEsvai.value=.8*liso(t,a+.75,a+1.5)}
    // O estrondo da ficha tem uma subida curta antes da pancada.
    marca('b'+i,a,t,()=>toca('perdicao-brota',{x:q.x,v:.7}));marca('p'+i,a+.40,t,()=>{
     const e=o.espinho(q,.85,MAL),g=o.ficha('Perdição',alto(q,-.2),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...MAL);g.u.uAcende.value=.9;toca('espinhos',{x:q.x,v:.6});mov.sacode(.3);amb.clarao(mov,alto(q,.5),[1,.16,.06],2.6,500,.55);estilhaco(alto(q,.1),[1,.2,.08],20,3.2);mov.anima(240,k=>e.u.uCresce.value=k,curva.passa)
     pousos.push(mov.anima(620,(_,k)=>{const h=k<.45?curva.sai(k/.45):1-curva.entra((k-.45)/.55);g.position.copy(q).setY(.05+.75*h);g.rotation.set(VOLTA*curva.suave(k),VOLTA*(k-1),0);g.scale.setScalar(.46*mistura(.4,1,Math.min(1,k*2.2)))}).then(()=>{g.position.copy(q).setY(.05);g.rotation.set(0,0,0);toca('ficha-pousa',{x:q.x});aparece(g.u.uAcende,.9,.12,800);return mov.anima(360,k=>{e.u.uCurva.value=k*1.2;e.u.uCresce.value=1-k},curva.entra)}).then(()=>e.visible=false))})})
   if(t>1.4)luz2.poe(alto(chao,.4),MAL,3.4,.45*liso(t,1.4,1.7)*(1-liso(t,2.6,3.2)))
  })
  lente.uHorror.value=0;for(const f of F)f.visible=false;await Promise.all(pousos);if(!novos.length&&folha)await mapa.engolida(chao.clone().setY(0),folha);aoPousar?.()
  for(const {s} of novos)s.visible=false;luz.apaga();luz2.apaga();contra(corpo,cor,0);aparece(amb.penumbra,amb.penumbra.value,0,800,curva.suave);vira(corpo,vira0,500);ergue(corpo,ergue0,650);vitima.u.uDestaque.value=0;await fica(850)
 }

 // ---------- atacar com o punhal ----------
 // A chama da vela cresce e cega o alvo. Ela crava duas vezes, rasga para o lado, e o corte sangra violeta.
 // Um alvo sem corpo é uma carta deitada, que se levanta para levar os golpes.
 function levanta(alvo){
  if(alvo.corpo3d?.vivo)return ()=>Promise.resolve()
  const c0=alvo.casa?.clone(),p0=alvo.pos.clone(),q0=alvo.quat.clone(),p1=p0.clone().add(V(0,.95,0)),k={v:0};let vivo=true
  const vai=(a,b,ms)=>mov.anima(ms,x=>{if(!vivo)return;k.v=mistura(a,b,x);alvo.pos.lerpVectors(p0,p1,k.v);alvo.quat.slerpQuaternions(q0,olha,k.v*.86)},curva.suave)
  alvo.casa=p1.clone();vai(0,1,520)
  return (fica=false)=>{if(fica){vivo=false;return Promise.resolve()}alvo.casa=c0||p0.clone();return vai(k.v,0,420)}
 }
 fx.dianaAtaca=async(alvo,vitima,corpo,{dano=1,desgaste,mata=false,aoAcertar}={})=>{
  const eu=vitima.pos.clone(),casa=(alvo.casa||alvo.pos).clone(),x=casa.x,ela=!!alvo.corpo3d?.vivo,marca=agenda(),vira0=corpo.vira,ergue0=corpo.ergue,cor=[1.15,.34,1.9],luz=amb.lampada(),desce=levanta(alvo)
  const dir=casa.clone().sub(eu).setY(0),longe=dir.length();dir.normalize();const passo=Math.max(0,longe-(ela?1.18:1.12)),perto=eu.clone().addScaledVector(dir,passo),pe=emPe(),recua=p=>pe?p.map((v,i)=>i?v*1.32:v):p
  const peito=()=>ela?mirar(alvo):alvo.pos.clone(),frente=(p,d=.3)=>p.clone().add(V(0,0,d).applyQuaternion(olha))
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.78,500,curva.suave)
  const fica=mapa.olhar((pe?eu:perto).clone().lerp(casa,.5),recua([.7*Math.sign(dir.x||1),2.3,4.5]),[.1,.9,0],{ms:700,fov:36});vira(corpo,Math.atan2(dir.x,dir.z)*.9,420);ergue(corpo,.14);await mov.espera(320)
  corpo.reage('ataca',{mesmo:true,passa:.16});const agora=relogio(corpo,'ataca')
  const crava=(f,vel)=>{const p=peito().add(naBola(.10));toca('faca-estoca',{x,vel});impacto(alvo,p,cor,{forca:f,n:30,som:.45});if(ela)alvo.corpo3d.sofre(.7);estilhaco(p,cor,20,2.8,{g:-3,tam:.02});amb.clarao(mov,p,cor,2.8,340,.6);mov.congela(60);mov.sacode(.28)}
  await mov.anima(2620,()=>{
   const t=agora(),cega=liso(t,.12,.40)*(1-liso(t,.62,.95)),vai=curva.entraSai(trecho(t,.22,.64)),vem=curva.suave(trecho(t,2.1,2.75));vitima.pos.lerpVectors(eu,perto,vai*(1-vem))
   corpo.vela.tam=1+1.5*cega;corpo.vela.cor=t>.3&&t<1.9?[1.3,.55,1.35]:null;luz.poe(corpo.pavio().add(V(0,.1,.3)),FOGO,3.4,.62*cega);contra(corpo,cor,.30*liso(t,.5,.8)*(1-liso(t,1.7,2.2)))
   marca('corre',.20,t,()=>{toca('cera-acende',{x:eu.x,v:.6,vel:1.25});toca('esquiva',{x:eu.x,v:.6});poeira(eu.clone().setY(0),.8,.8,12)})
   if(cega>.3)part.emite(2,()=>({p:corpo.pavio(),v:dir.clone().multiplyScalar(sorteia(1,2.6)).add(naBola(.6)),vida:sorteia(.25,.5),tam:sorteia(.014,.04),cor:forte(FOGO,sorteia(1,2.4)),tipo:BRILHO,turb:.3}))
   marca('um',.70,t,()=>crava(.5,1.06));marca('dois',1.14,t,()=>crava(.62,.96))
   marca('rasga',1.48,t,()=>{toca('faca-rasga',{x,vel:1.08});const p=frente(peito(),.6);lua.visible=true;lua.position.copy(p);lua.u.uCor.value.setRGB(...cor);lua.quaternion.copy(olha).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),-.35));mov.anima(380,k=>{lua.u.uForca.value=1.3*(1-k)**1.4;lua.scale.set(1.5+.9*k,2.3+.8*k,1)}).then(()=>lua.visible=false)
    impacto(alvo,peito(),forte(cor,.7),{forca:.85,n:80,som:.8});if(ela)alvo.corpo3d.sofre(1);choque(peito(),.055,700);clareia(.06,[.8,.45,1],260);mov.congela(110);mov.sacode(.7);amb.anel(mov,casa,4.6,forte(cor,.4),700)
    if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,260,curva.sai);numero(mov,'−'+dano,frente(peito(),.8).add(V(pe?.1:ela?.5:.85,ela?-.55:.05,0)),'#d9a2ff',1.3);aoAcertar?.()})
   // O que ela arrancou escorre pela lâmina e some na chama.
   if(t>1.6&&t<2.2){const a=corpo.lamina(Math.random()),b=corpo.pavio();part.emite(2,()=>({p:a.clone(),v:b.clone().sub(a).multiplyScalar(2.6).add(naBola(.3)),vida:.38,tam:sorteia(.014,.04),cor:forte(cor,sorteia(.7,1.8)),tipo:BRILHO,ar:.2}))}
  })
  vitima.pos.copy(eu);luz.apaga();contra(corpo,cor,0);corpo.vela.tam=1;corpo.vela.cor=null;aparece(amb.penumbra,amb.penumbra.value,0,800,curva.suave)
  if(mata){if(!ela)desce(true);await fx.derrotar(alvo,{cor:[.8,.34,1.3],ms:1300})}else{await desce();await mov.espera(150)}
  vira(corpo,vira0,650);ergue(corpo,ergue0);alvo.u.uDestaque.value=vitima.u.uDestaque.value=0;await fica(850)
 }

 // ---------- defender ----------
 // Com a vela ela fecha um círculo de cera no chão. As perdições são puxadas para dentro e o punhal apaga o que elas são.
 fx.dianaDefende=async(vitima,corpo,{p=vitima.pos.clone(),fichas,espolio=fichas.length>1,texto=true}={})=>{
  const marca=agenda(),x=p.x,n=fichas.length,ergue0=corpo.ergue,vira0=corpo.vira,meio=fichas.reduce((s,q)=>s.add(q),V()).divideScalar(n),W=od.cera,wu=W.u,luz=amb.lampada()
  let fica=mapa.olhar(p.clone().lerp(meio,.15),[.25,3.0,4.3],[0,.42,.55],{ms:820,fov:37});vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.82,900,curva.suave);ergue(corpo,.08);vira(corpo,.06,600)
  const lista=fichas.map((q,i)=>{const g=o.ficha('Perdição',alto(q,.05),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...MAL);g.u.uAcende.value=.2;const v=o.veia(q,2.2,MAL);return {g,v,q:q.clone(),a:i/n*VOLTA+.6}});mov.anima(800,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai)
  corpo.reage('defende',{mesmo:true,passa:.2});const agora=relogio(corpo,'defende');toca('cera-desce',{x});let fim=null,centro=p.clone();const cai=V(),R=n>2?.42:n>1?.30:0
  wu.uK.value=wu.uAceso.value=0;wu.uForca.value=1;wu.uCor.value.setRGB(...FOGO)
  await mov.anima(3640,()=>{
   const t=agora();centro.copy(corpo.local(-.02,0,.62)).setY(.045);const D=1.9;W.visible=t>.9;W.position.copy(centro);W.scale.set(D,D,1);wu.uK.value=liso(t,1.0,1.98)*1.02;wu.uAceso.value=liso(t,1.9,2.15)*(1+.9*liso(t,2.35,2.42)*(1-liso(t,2.45,2.9)));wu.uForca.value=1-liso(t,3.15,3.6)
   const pv=corpo.pavio();corpo.vela.tam=1+.35*liso(t,.6,1)*(1-liso(t,2,2.4));luz.poe(alto(centro,.6),FOGO,3.6,.20*liso(t,.8,1.4)+.35*wu.uAceso.value*(1-liso(t,2.9,3.5)))
   if(t>1.0&&t<1.95&&Math.random()<.7)part.emite(1,()=>({p:pv.clone(),v:V(sorteia(.1),-.4,sorteia(.1)),vida:.5,tam:sorteia(.014,.03),cor:[1.4,.75,.25],tipo:BRILHO,g:-5}))
   marca('traca',1.0,t,()=>toca('cera-traca',{x}));marca('puxa',1.05,t,()=>toca('defende-puxa',{x:meio.x,v:.8}));marca('acende',1.94,t,()=>{toca('cera-acende',{x});amb.anel(mov,centro,3.6,forte(FOGO,.7),600)})
   for(const [i,d] of lista.entries()){if(!d.g.visible)continue;const k=curva.entraSai(trecho(t,1.05+i*.08,1.75+i*.08)),tr=(1-k)*trecho(t,.5,1);cai.copy(centro).add(V(Math.cos(d.a)*R,.03,Math.sin(d.a)*R));d.g.position.lerpVectors(alto(d.q,.05),cai,k).add(V(.02*Math.sin(t*47+i)*tr,.35*Math.sin(k*Math.PI)+.02*tr,.02*Math.cos(t*43)*tr));d.g.rotation.set(.5*Math.sin(k*Math.PI),t*.6*k,0);d.g.scale.setScalar(mistura(.46,.34,k));d.v.u.uForca.value=1-k;d.g.u.uAcende.value=.2+.5*k+.6*liso(t,2.0,2.35)
    if(t>2.4){const s=trecho(t,2.4+i*.06,2.95+i*.06);d.g.u.uSome.value=s;if(s>=1)d.g.visible=false;else part.emite(2,()=>({p:d.g.position.clone().add(V(sorteia(.2),.05,sorteia(.2))),v:V(sorteia(.4),sorteia(.7,2),sorteia(.4)),vida:sorteia(.5,1.2),tam:sorteia(.012,.06),cor:Math.random()<.45?[.03,.02,.025]:forte(FOGO,sorteia(.7,2)),tipo:Math.random()<.45?FUMACA:BRILHO,turb:.5}))}}
   marca('crava',2.36,t,()=>{const q=corpo.lamina(1).setY(.05);toca('cera-crava',{x});mov.congela(90);mov.sacode(.6);choque(q,.06,760);clareia(.09,[1,.6,.25],360);amb.anel(mov,centro,6,forte(FOGO,.9),800);amb.clarao(mov,alto(centro,.4),FOGO,3.6,520,.65);estilhaco(alto(centro,.08),FOGO,50,3.8,{alto:1.2});poeira(centro.clone().setY(0),1,.9,20)
    if(texto)numero(mov,`−${n} ${n>1?'perdições':'perdição'}`,alto(p,emPe()?1.75:1.15).add(V(emPe()?.1:1.15,0,.3)),'#ffd2a0',.8);fim=mov.espera(700)})
   marca('levanta',2.72,t,()=>{fica=mapa.olhar(p,[.35,2.35,4.5],[.1,1.02,.2],{ms:760,fov:37})})
   marca('apaga',3.12,t,()=>{toca('fumaca',{x,v:.7});fumo(alto(centro,.05),7,[.09,.085,.08],{r:.7,sobe:.6,tam:.2})})
  })
  await fim;W.visible=false;corpo.vela.tam=1;for(const d of lista){d.g.visible=d.v.visible=false;mapa.maos.delete(d.g)}luz.apaga()
  if(espolio){const a=alto(p,.3).add(V(.5,0,.8));toca('moeda',{x});part.emite(14,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:[3.2,2,.7],tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.1,0,.5)),'#ffd98a',.85);await mov.espera(560)}
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);ergue(corpo,ergue0,800);vira(corpo,vira0,500);vitima.u.uDestaque.value=0;await fica(900)
 }
 fx.diana={prontos:()=>od.prontos()}
}
