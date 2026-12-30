// Efeito próprio de cada carta, tirado da ilustração e do que o texto dela faz.
// Armas entram como estilos de fx.atacar. As demais viram fx.amuleto, fx.secagem, fx.aprisionar, fx.nevoas e fx.cura.
import * as T from 'three'
import {DEITADA} from './carta.js'
import {BRILHO,FAISCA,CINZA,FUMACA,PETALA,PALHA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const LADO=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2).multiply(DEITADA)
const VOLTA=Math.PI*2

export function criarEspeciais({fx,mov,part,amb,magia,sol,camera,lente,numero}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,rastro,ritmo,impacto,olha}=fx.pecas
 const centroDe=c=>(c.casa||c.pos).clone()
 // Onda de choque na imagem, a partir de um ponto da mesa.
 const choque=(p,forca=.05,ms=620)=>{
  if(fx.calmo)return
  const o=lente.uOnda.value,q=fx.tela(p)
  mov.anima(ms,k=>o.set(q.x,q.y,k*.95,forca*(1-k)**1.5),curva.sai)
 }
 const fumo=(p,n,cor,{r=.3,sobe=.8,tam=.5,vida=1.4,atraso=0}={})=>part.emite(n,()=>({p:p.clone().add(naBola(r)),v:naBola(.7).setY(sorteia(.3,1)*sobe),vida:sorteia(.6,1)*vida,tam:sorteia(.5,1)*tam,cor,tipo:FUMACA,ar:1.5,atraso}))
 const pisca=(m,forca,ms,ease=curva.sai)=>mov.anima(ms,k=>{m.material.uniforms.uForca.value=forca*(1-k);if(k===1)m.visible=false},ease)

 // ---------- armas ----------
 const boca=arma=>V(0,arma.altura*.56,.06).applyQuaternion(arma.raiz.quaternion).add(arma.pos)
 function clarao(de,alvo,k=1){
  amb.clarao(mov,de.clone().add(V(0,.1,-.5)),[1,.68,.3],2.6+k*1.1,130,.75+k*.6)
  part.emite(2,j=>({p:de.clone(),v:V(),vida:.06+j*.03,tam:(j?.26:.62)*k,cor:j?[7,5.6,3.6]:[3.2,1.6,.5],tipo:BRILHO}))
  const rumo=mirar(alvo).sub(de).normalize()
  // Labareda em cruz, como sai do cano visto de cima.
  part.emite(12,i=>({p:de.clone(),v:rumo.clone().multiplyScalar(i%3?sorteia(1,3):sorteia(5,10)*k).add(naBola(i%3?3.2*k:.8)),vida:sorteia(.05,.14),tam:sorteia(.024,.05)*k,cor:[5,sorteia(2.2,3.4),.9],tipo:FAISCA,ar:4}))
 }
 const tracante=(de,ate,voo,tam=.036)=>part.emite(1,()=>({p:de.clone(),v:ate.clone().sub(de).divideScalar(voo),vida:voo*1.05,tam,cor:[6,4.2,1.8],tipo:FAISCA}))

 fx.estilos.thompson=async(arma,alvo,{tiros=10,cadencia=82,bate})=>{
  const mira=arma.pos.clone(),alto=mirar(alvo),x=arma.pos.x
  toca('thompson-arma',{x})
  await mov.anima(420,(_,k)=>{arma.inclina.x=-.1*Math.sin(k*Math.PI)-.09*Math.sin(limita(k*3-1.6)*Math.PI);arma.pos.z=mira.z+.07*Math.sin(limita(k*2.4-.9)*Math.PI)})
  for(let i=0;i<tiros;i++){
   const k=i/(tiros-1),de=boca(arma)
   toca('thompson',{x,v:.9+.1*(i===0)});clarao(de,alvo,.9)
   // A rajada costura o monstro de baixo para cima.
   const ate=alto.clone().add(V(Math.sin(i*2.1)*.22+sorteia(.12),.06,mistura(.68,-.7,k)+sorteia(.07))),voo=.07
   tracante(de,ate,voo)
   mov.espera(voo*1000).then(()=>{alvo.fura(mov,ate,sorteia(.036,.05));impacto(alvo,ate,[1,.55,.2],{forca:.2,n:14,som:.42})})
   sol.solta('capsula',{p:arma.pos.clone().add(V(.34,.14,-.25)),v:V(sorteia(1.4,3),sorteia(2,3.4),sorteia(-.4,1.1)),tam:sorteia(.15,.17),cor:[.78,.5,.17],vida:sorteia(2.2,3.4),gira:22,quica:.45,aoBater:c=>i%2||toca('capsula',{x:c.p.x,v:sorteia(.35,.8)})})
   fumo(de,2,[.16,.15,.14],{r:.08,tam:.22,vida:.8})
   if(!fx.calmo)mov.anima(cadencia*.95,(_,t)=>{const f=(1-t)**2;arma.pos.copy(mira).add(V(sorteia(.02)*f,.05*f+k*.12,.13*f+k*.04));arma.inclina.set(.12*f+k*.16,sorteia(.05)*f+k*.05)})
   mov.sacode(.12+k*.1)
   await mov.espera(cadencia)
  }
  toca('thompson-eco',{x})
  await mov.espera(80);bate()
  const fim=ritmo(38,()=>fumo(boca(arma),1,[.2,.19,.18],{r:.04,sobe:1.5,tam:.24,vida:1.3}))
  await mov.anima(480,(_,k)=>{fim();arma.inclina.x*=.93;arma.pos.lerp(mira,.08)})
 }

 fx.estilos.espingarda=async(arma,alvo,{chumbo=9,bate})=>{
  const mira=arma.pos.clone(),alto=mirar(alvo),x=arma.pos.x
  // A carta corre para trás e para a frente, como a telha da arma.
  const telha=(ejeta)=>{
   toca('espingarda-bomba',{x})
   return mov.anima(430,(_,k)=>{
    const a=Math.sin(limita(k*2.3)*Math.PI/2),b=limita(k*2.6-1.5),f=a-curva.entra(b)
    arma.pos.z=mira.z+.2*f;arma.inclina.x=-.13*f
    if(ejeta&&k>.3){ejeta=false
     sol.solta('cartucho',{p:arma.pos.clone().add(V(.35,.16,-.2)),v:V(sorteia(1.6,2.2),3.1,.5),tam:.27,cor:[.62,.035,.03],vida:3.4,gira:16,quica:.42,aoBater:c=>toca('cartucho',{x:c.p.x})})
    }
   })
  }
  await telha(false)
  await mov.espera(130)
  const de=boca(arma),voo=.06
  toca('espingarda',{x});clarao(de,alvo,1.9);clareia(.16,[1,.8,.5],160)
  part.emite(26,()=>({p:de.clone(),v:alto.clone().sub(de).normalize().multiplyScalar(sorteia(2,9)).add(naBola(2.4)),vida:sorteia(.12,.42),tam:sorteia(.014,.03),cor:[5,2.6,.8],tipo:FAISCA,ar:3,g:-3}))
  fumo(de,14,[.2,.19,.18],{r:.2,tam:.5,vida:1.5})
  if(!fx.calmo)mov.anima(620,(_,k)=>{const f=(1-k)**2.2*Math.min(1,k*14);arma.pos.copy(mira).add(V(0,.34*f,.62*f));arma.inclina.x=.62*f})
  mov.sacode(.5)
  for(let j=0;j<chumbo;j++){
   const a=j*2.4,r=.12+.5*Math.sqrt(j/chumbo),ate=alto.clone().add(V(Math.cos(a)*r*.8,.06,Math.sin(a)*r*1.25))
   tracante(de,ate,voo,.03)
   mov.espera(voo*1000).then(()=>alvo.fura(mov,ate,sorteia(.045,.068)))
  }
  await mov.espera(voo*1000)
  impacto(alvo,alto.clone().add(V(0,0,.1)),[1,.5,.2],{forca:.85,n:70,som:1.1})
  bate();choque(alto,.022,420)
  toca('tijolos',{x:alto.x})
  // Lascas de tijolo e respingo vermelho, como na parede atrás do atirador.
  for(let i=0;i<13;i++)sol.solta('tijolo',{p:alto.clone().add(V(sorteia(.5),.15,sorteia(.6))),v:V(sorteia(3),sorteia(2.2,4.6),sorteia(-3.4,.9)),tam:sorteia(.07,.2),cor:i%3?[.17,.23,.24]:[.3,.13,.11],vida:sorteia(1.8,3),gira:12})
  part.emite(70,()=>{const q=naBola(1).normalize();return {p:alto.clone().add(naBola(.2)),v:q.multiplyScalar(sorteia(1.5,6)).add(V(0,2,-1.6)),vida:sorteia(.35,.9),tam:sorteia(.016,.045),cor:[sorteia(.7,1.5),.03,.05],tipo:FAISCA,g:-9,ar:1.3}})
  fumo(alto,12,[.09,.11,.11],{r:.5,tam:.6,vida:1.3})
  await mov.espera(560)
  await telha(true)
  await mov.espera(140)
 }

 fx.estilos.dinamite=async(arma,alvo,{bate})=>{
  const alto=centroDe(alvo),fim=alto.clone().add(V(.35,.3,alvo.corpo3d?.vivo?1.05:.35)),x=arma.pos.x
  // A palha da caixa voa quando a carta sai.
  part.emite(46,()=>({p:arma.pos.clone().add(V(sorteia(.6),-.2,sorteia(.7))),v:V(sorteia(1.5),sorteia(.8,3),sorteia(1.5)),vida:sorteia(1.2,2.6),tam:sorteia(.07,.15),cor:[.62,.52,.3],tipo:PALHA,g:-3.4,ar:1.6,turb:.4}))
  toca('pega',{x})
  const ponta=()=>V(.36,.7,.03).multiplyScalar(arma.escala).applyQuaternion(arma.raiz.quaternion).add(arma.pos)
  const lamp=amb.lampada()
  const pavio=ritmo(9,()=>{
   const p=ponta();lamp.poe(p,[1,.55,.2],2.4,sorteia(.5,1))
   part.emite(4,()=>({p:p.clone(),v:naBola(2.1),vida:sorteia(.1,.36),tam:sorteia(.01,.02),cor:[6,sorteia(2.6,4),1.2],tipo:FAISCA,g:-4}))
   part.emite(1,()=>({p,v:V(),vida:.07,tam:sorteia(.1,.19),cor:[4,2.6,1],tipo:BRILHO}))
   if(Math.random()<.4)fumo(p,1,[.17,.16,.15],{r:.03,tam:.18,vida:.8,sobe:1.4})
  })
  const chiado=toca('pavio',{x})
  await mov.anima(520,pavio)
  toca('arremessa',{x})
  await arma.vai(mov,{pos:fim,quat:DEITADA.clone().multiply(gira(0,0,-.55)),escala:.6},560,curva.linear,{arco:2.3,durante:k=>{pavio();if(!fx.calmo)arma.inclina.set(k*VOLTA*2,0)}})
  arma.inclina.set(0,0);toca('pousa',{x:fim.x,v:.7});poeira(fim,.7,1.1,12)
  // Um instante de espera, com o pavio no fim e o monstro recuando.
  await mov.anima(fx.calmo?260:520,k=>{pavio();arma.u.uClarao.value=k*k*.5*(.6+.4*Math.sin(k*60));if(!fx.calmo){alvo.inclina.set(sorteia(.04)*k,-.12*k);alvo.pos.x=alto.x-.1*k}})
  chiado.para(40);lamp.apaga();arma.visivel(false);arma.u.uClarao.value=0
  toca('explosao',{x:fim.x})
  clareia(.5,[1,.62,.26],260);choque(fim,.075,760)
  impacto(alvo,fim,[1,.42,.1],{forca:1,n:110,som:.6});bate()
  amb.clarao(mov,fim.clone().setY(1.4),[1,.42,.12],7.5,1100,1.2)
  amb.anel(mov,fim,10,[2.2,1.1,.35],760);amb.onda(mov,fim,[1,.42,.1],2)
  for(let i=0;i<3;i++){
   const m=magia.bola(),u=m.material.uniforms,p0=fim.clone().add(V([0,-.55,.6][i],.35+i*.12,[0,.25,-.3][i])),t=[4.6,3.1,2.8][i]
   mov.espera(i*70).then(()=>{m.visible=true;m.quaternion.copy(olha);u.uForca.value=1
    mov.anima(1250+i*140,(_,k)=>{const e=curva.sai5(k);u.uK.value=k;m.scale.setScalar(t*(.25+.75*e));m.position.copy(p0).add(V(0,k*.9,k*.1));if(k===1)m.visible=false})})
  }
  const c=magia.cratera,cu=c.material.uniforms
  c.position.set(fim.x,.016,fim.z);c.scale.setScalar(3.9);c.visible=true
  mov.anima(5200,(_,k)=>{cu.uK.value=k;cu.uForca.value=Math.min(1,(1-k)*2.5);if(k===1)c.visible=false})
  for(let i=0;i<16;i++){const a=sorteia(3.14);sol.solta('lasca',{p:fim.clone(),v:V(Math.cos(a)*sorteia(2,6),sorteia(3,8),Math.sin(a)*sorteia(2,5)),tam:sorteia(.16,.4),cor:i%2?[.3,.17,.07]:[.12,.07,.035],vida:sorteia(1.8,3.2),gira:16})}
  for(let i=0;i<12;i++)sol.solta('pedra',{p:fim.clone(),v:V(sorteia(5),sorteia(3,7),sorteia(4)),tam:sorteia(.06,.16),cor:[.13,.11,.1],vida:sorteia(1.6,2.8),gira:14})
  part.emite(70,()=>({p:fim.clone(),v:V(sorteia(5),sorteia(2,7),sorteia(5)),vida:sorteia(.8,2.2),tam:sorteia(.02,.07),cor:[1.3,.5,.15],tipo:CINZA,g:-6,ar:.9,turb:.4}))
  fumo(fim,34,[.045,.036,.03],{r:.6,sobe:2.6,tam:1.1,vida:2.8,atraso:.22})
  part.emite(26,()=>({p:fim.clone().add(naBola(1)),v:V(sorteia(1),sorteia(.4,1.6),sorteia(1)),vida:sorteia(1.4,3),tam:sorteia(.014,.03),cor:[3,1.1,.25],tipo:BRILHO,turb:.7,atraso:sorteia(.1,.6)}))
  await mov.espera(900)
 }

 // ---------- feitiços ----------
 // A carta sobe, uma roda de runas abre embaixo dela e a aura acende. Devolve como desfazer.
 async function conjura(carta,cor,{alto=1.15,som='feitico'}={}){
  const casa=carta.pose(),u=carta.u
  u.uCorBorda.value.setRGB(...cor);carta.uAura.uCorAura.value.setRGB(...cor);carta.auraAlvo=.7
  toca('pega',{x:casa.pos.x});if(som)toca(som,{x:casa.pos.x,v:.75})
  const roda=amb.runas.pega(V(casa.pos.x,.03,casa.pos.z),3.1,cor,0),r=roda.material.uniforms;r.uAbre.value=0
  let viva=true
  mov.anima(420,k=>{r.uAbre.value=k*1.1;r.uForca.value=k*1.1},curva.suave)
  const gira1=()=>mov.anima(1000,()=>{roda.rotation.z=mov.tempo*.9}).then(()=>viva&&gira1());gira1()
  aparece(u.uBorda,0,.75,320)
  const brasas=ritmo(24,()=>rastro(carta,cor,{n:2,espalha:.3}))
  await carta.vai(mov,{pos:casa.pos.clone().add(V(0,alto,.25)),quat:DEITADA.clone().multiply(gira(.42,0,0)),escala:1.08},420,curva.sai,{durante:brasas})
  const p0=carta.pos.clone()
  const flutua=()=>{if(viva)mov.anima(1000,()=>{if(viva){carta.pos.y=p0.y+Math.sin(mov.tempo*2.4)*.04;brasas()}}).then(flutua)};flutua()
  return async()=>{
   viva=false;carta.auraAlvo=0
   mov.anima(500,k=>{r.uForca.value=1.1*(1-k);if(k===1)roda.visible=false})
   aparece(u.uBorda,.75,0,480)
   await carta.vai(mov,casa,400,curva.entraSai)
   toca('pega',{x:casa.pos.x,v:.7})
  }
 }
 Object.assign(fx.pecas,{conjura,choque,fumo,boca,clarao,centroDe})
 // Exausto: vira de lado e perde a cor. Também é como o jogo mostra um monstro que não age.
 fx.exaure=(alvo,ms=520)=>{
  aparece(alvo.u.uSemCor,alvo.u.uSemCor.value,.8,ms)
  return alvo.vai(mov,{pos:centroDe(alvo),quat:LADO,escala:1},ms,curva.entra)
 }
 fx.apronta=async alvo=>{
  alvo.auraAlvo=0
  if(alvo.quat.angleTo(DEITADA)<.01)return
  aparece(alvo.u.uSemCor,alvo.u.uSemCor.value,0,360)
  toca('desliza',{x:alvo.pos.x})
  await alvo.vai(mov,{pos:centroDe(alvo),quat:DEITADA,escala:1},380,curva.entraSai,{arco:.5})
  toca('pousa',{x:alvo.pos.x});poeira(centroDe(alvo),alvo.largura,alvo.altura,20)
 }

 // Secagem: a vida é sugada, a carta resseca e se parte em cacos escuros. Pétalas de rosa caem.
 fx.secagem=async(carta,alvo,{dano=2,desgaste,mata=false,aoAcertar}={})=>{
  const cor=[1,.3,.26],casa=centroDe(alvo),u=alvo.u,q0=alvo.quat.clone();alvo.casa=casa.clone()
  const desfaz=await conjura(carta,cor)
  aparece(amb.penumbra,0,.5,700,curva.suave);u.uDestaque.value=1;carta.u.uDestaque.value=1
  toca('seca',{x:casa.x})
  const lamp=amb.lampada(),mao=carta.pos.clone()
  const suga=ritmo(10,()=>part.emite(2,i=>{
   const p=V(sorteia(alvo.largura/2),sorteia(alvo.altura/2),.03).applyQuaternion(alvo.raiz.quaternion).add(alvo.pos),vida=sorteia(.55,.95)
   // Gotas claras saem do monstro e entram na carta do feitiço.
   return {p,v:mao.clone().add(naBola(.25)).sub(p).divideScalar(vida).add(V(sorteia(.9),sorteia(.2,1.1),0)),vida,tam:sorteia(.02,.055),cor:i?[.5,1.1,1.5]:[1.7,.35,.3],tipo:BRILHO,g:-1.2,turb:.3}
  }))
  const pele=ritmo(34,()=>part.emite(2,()=>({p:V(sorteia(alvo.largura/2),sorteia(alvo.altura/2),.05).applyQuaternion(alvo.raiz.quaternion).add(alvo.pos),v:V(sorteia(.2,.8),sorteia(.5,1.2),sorteia(-.7,-.1)),vida:sorteia(.8,1.6),tam:sorteia(.02,.05),cor:[.13,.1,.075],tipo:CINZA,ar:.5,turb:.4})))
  await mov.anima(fx.calmo?1500:2050,(_,k)=>{
   const e=curva.suave(k)
   u.uSeco.value=e;suga();if(k>.3)pele()
   u.uDano.value=Math.max(u.uDano.value,e*(desgaste??.6)*.8);u.uCorQueima.value.setRGB(.05,.03,.02)
   lamp.poe(casa.clone().setY(.9),[.5,.75,.9],3,e*.35)
   if(!fx.calmo){
    u.uCurva.value=e*.3;alvo.pos.copy(casa).add(V(sorteia(.018)*e,.22*e+sorteia(.012)*e,0))
    alvo.inclina.set(-.1*e+sorteia(.035)*e*e,sorteia(.05)*e*e)
   }
  })
  // O estalo: cacos escuros se soltam e sobem devagar, como a cabeça na ilustração.
  toca('esfarela',{x:casa.x})
  mov.sacode(.5);mov.congela(80);desvia(.008);choque(casa,.03)
  amb.clarao(mov,casa.clone().setY(1),[1,.35,.3],4,480,.8)
  numero(mov,'−'+dano,casa.clone().add(V(-.1,.6,1)),'#ff5236',1.2)
  aoAcertar?.()
  const alto=casa.clone().add(V(.1,.25,-.45))
  for(let i=0;i<26;i++){
   const v=V(sorteia(-.7,2.1),sorteia(.3,1.3),sorteia(-.9,.9)),freio=sorteia(.35,.8)
   sol.solta(i%3?'pedra':'lasca',{p:alto.clone().add(V(sorteia(.5),sorteia(.12),sorteia(.4))),v,tam:sorteia(.07,.3),cor:[sorteia(.09,.16),.11,.095],vida:sorteia(1.6,3),gira:3.4,
    guia(c,dt){c.p.addScaledVector(c.v,dt);c.v.multiplyScalar(Math.exp(-dt*freio));c.v.x+=dt*.5}})
  }
  part.emite(90,()=>({p:alto.clone().add(V(sorteia(.55),0,sorteia(.5))),v:V(sorteia(-.8,2.4),sorteia(.3,1.7),sorteia(-1.2,.9)),vida:sorteia(1,2.4),tam:sorteia(.018,.05),cor:[.1,.08,.065],tipo:CINZA,ar:.9,turb:.7}))
  fumo(alto,12,[.05,.042,.036],{r:.5,tam:.7,vida:1.8})
  const petalas=(n,atraso)=>part.emite(n,()=>({p:casa.clone().add(V(sorteia(1.5),sorteia(1.5,2.7),sorteia(1.2))),v:V(sorteia(.5),sorteia(-.2,.4),sorteia(.4)),vida:sorteia(2.6,4.6),tam:sorteia(.06,.11),cor:[sorteia(.5,.95),.012,.03],tipo:PETALA,g:-1.15,ar:.9,turb:.42,atraso:sorteia(atraso)+atraso}))
  petalas(20,.15);petalas(22,.6)
  aparece(u.uCurva,u.uCurva.value,0,500);alvo.inclina.set(0,0)
  if(!mata){
   alvo.vai(mov,{pos:casa,quat:q0},420,curva.entra)
   aparece(u.uDano,u.uDano.value,desgaste??.6,400)
   aparece(u.uSeco,1,.0,2600,curva.entra)
  }
  mov.anima(900,k=>lamp.poe(casa.clone().setY(.9),[.5,.75,.9],3,.35*(1-k))).then(()=>lamp.apaga())
  aparece(amb.penumbra,.5,0,1100,curva.suave).then(()=>{u.uDestaque.value=carta.u.uDestaque.value=0})
  if(mata)await fx.derrotar(alvo,{cor:[.12,.085,.06],ms:1500,cacos:true})
  else await mov.espera(900)
  u.uCorQueima.value.setRGB(1,.36,.07)
  await desfaz()
 }

 // Aprisionar: pedras se erguem, três círculos de runas se fecham e a esfera derruba o monstro de lado.
 fx.aprisionar=async(carta,alvo,{aoPrender}={})=>{
  const cor=[1,.72,.26],casa=centroDe(alvo),meio=casa.clone().add(V(0,.4,.12)),G=alvo.corpo3d?.vivo?1.22:1,e=magia.esfera,eu=e.material.uniforms;alvo.casa=casa.clone()
  if(G>1)meio.add(V(0,.35,.12)) // com o corpo em 3D, a esfera cresce para caber as asas
  const desfaz=await conjura(carta,cor)
  aparece(amb.penumbra,0,.55,700,curva.suave);alvo.u.uDestaque.value=1;carta.u.uDestaque.value=1
  toca('pedras',{x:casa.x});mov.sacode(.25)
  poeira(casa,2.6,2.8,40,[.13,.1,.07]);amb.onda(mov,casa,cor,1.4)
  let fechou=false
  const pedras=Array.from({length:18},(_,i)=>{
   const a0=i/18*VOLTA+sorteia(.2),r=sorteia(1.45,2.1),y=sorteia(.25,1.75),nasce=sorteia(.0,.4),vel=sorteia(.35,.7)
   return sol.solta('pedra',{p:V(casa.x+Math.cos(a0)*r,.04,casa.z+Math.sin(a0)*r),tam:i%4?sorteia(.1,.2):sorteia(.24,.38),cor:[.2,.155,.115],vida:9,gira:1.6,guia(c){
    const t=limita((c.idade-nasce)*1.1),a=a0+c.idade*vel,k=curva.sai(t),rr=fechou?r*.82:r
    c.p.set(casa.x+Math.cos(a)*rr,.04+y*k+Math.sin(c.idade*2.3+i)*.05*k,casa.z+Math.sin(a)*rr)
   }})
  })
  const areia=ritmo(16,()=>part.emite(2,()=>{const a=sorteia(3.15),r=sorteia(1.3,2);return {p:V(casa.x+Math.cos(a)*r,.05,casa.z+Math.sin(a)*r),v:V(0,sorteia(.6,2),0),vida:sorteia(.5,1.2),tam:sorteia(.02,.05),cor:forte(cor,sorteia(.6,2)),tipo:BRILHO,turb:.2}}))
  await mov.anima(620,k=>{areia();alvo.pos.y=casa.y+k*.45},curva.suave)
  // Os três selos.
  e.position.copy(meio);e.scale.setScalar(1.42*G);e.visible=true;eu.uCor.value.setRGB(...cor);eu.uForca.value=.75;eu.uAbre.value=0;eu.uAneis.value.set(0,0,0)
  const lamp=amb.lampada()
  mov.anima(1150,k=>{eu.uAbre.value=k;lamp.poe(meio,cor,4.6,k*.5);areia()},curva.suave)
  for(let i=0;i<3;i++){
   toca('selo',{x:casa.x,variacao:i,v:.75+i*.12})
   const eixo='xyz'[i];mov.anima(420,k=>eu.uAneis.value[eixo]=k<.35?k/.35*2.2:mistura(2.2,1,(k-.35)/.65))
   mov.sacode(.16);amb.anel(mov,casa,4.6,forte(cor,.7),460,.7)
   await mov.espera(370)
  }
  // O monstro se debate. Cada pancada abre ondas na casca.
  toca('urro',{x:casa.x})
  let prox=0,n=0
  await mov.anima(fx.calmo?700:1250,(_,k)=>{
   areia()
   if(k>=prox){
    prox+=.27;const a=[.4,2.7,-1.5,1.6][n++%4],d=V(Math.cos(a),.45,Math.sin(a)*.8).normalize()
    e.golpe(mov,d);toca('escudo-golpe',{x:casa.x,v:.7});mov.sacode(.2)
    estilhaco(meio.clone().addScaledVector(d,1.5),cor,18,3,{g:-5,tam:.022})
    if(!fx.calmo)mov.anima(230,(_,t)=>{const f=Math.sin(t*Math.PI);alvo.pos.set(casa.x+d.x*.3*f,casa.y+.45+.12*f,casa.z+d.z*.3*f);alvo.inclina.set(d.z*.3*f,-d.x*.4*f)})
   }
  })
  // A tranca.
  await mov.anima(170,k=>{e.scale.setScalar(mistura(1.42,1.56,k)*G);alvo.pos.y=casa.y+.45+.25*k},curva.sai)
  fechou=true
  const cai=fx.exaure(alvo,170)
  await mov.anima(150,k=>{e.scale.setScalar(mistura(1.56,1.24,k)*G);eu.uForca.value=mistura(.75,1.3,k)},curva.entra)
  await cai
  toca('tranca',{x:casa.x})
  mov.sacode(.75);mov.congela(80);clareia(.14,[1,.82,.45],260);choque(meio,.05)
  for(let i=0;i<4;i++)e.golpe(mov,V(Math.cos(i*1.57),.3,Math.sin(i*1.57)),1100)
  amb.anel(mov,casa,8,forte(cor,1.5),720);amb.onda(mov,casa,cor,1.9);poeira(casa,2,1.4,46,[.16,.125,.085])
  estilhaco(casa.clone().setY(.2),cor,80,6)
  numero(mov,'Exausto',casa.clone().add(V(0,.8,.3)),'#ffd27a',1.15);aoPrender?.()
  alvo.uAura.uCorAura.value.setRGB(...cor);alvo.auraAlvo=.55
  for(const c of pedras){c.guia=null;c.g=-9.5;c.idade=0;c.vida=sorteia(1.5,2.7);const d=c.p.clone().sub(casa).setY(0).normalize();c.v.copy(d.multiplyScalar(sorteia(.8,2.8)).setY(sorteia(.5,2.4)));c.w.set(sorteia(9),sorteia(9),sorteia(9))}
  await mov.anima(1000,k=>{eu.uForca.value=1.3*(1-k)**1.5;lamp.poe(meio,cor,4.6,.6*(1-k))})
  e.visible=false;lamp.apaga()
  aparece(amb.penumbra,.55,0,700,curva.suave).then(()=>{alvo.u.uDestaque.value=carta.u.uDestaque.value=0})
  await desfaz()
 }

 // Névoas de R'lyeh: a névoa cobre a mesa, o vulto da ilustração abre o olho e o monstro perde o rastro.
 fx.nevoas=async(carta,alvo,vitima,{aoEvadir}={})=>{
  const cor=[.1,.72,.5],casa=centroDe(alvo),eu=centroDe(vitima),n=magia.nevoa,nu=n.material.uniforms,w=magia.vulto,wu=w.material.uniforms;alvo.casa=casa.clone()
  const desfaz=await conjura(carta,[.18,1,.68])
  toca('nevoa')
  aparece(amb.penumbra,0,.62,1300,curva.suave)
  n.visible=true;nu.uCor.value.setRGB(...cor);nu.uForca.value=1;nu.uRaio.value=0;nu.uClaro.value=0
  nu.uCentro.value.copy(carta.pos).setY(0)
  const vapor=ritmo(20,()=>part.emite(3,()=>{const a=sorteia(3.15);return {p:V(carta.pos.x+Math.cos(a)*.5,.15,carta.pos.z+Math.sin(a)*.7),v:V(Math.cos(a)*sorteia(1,2.6),sorteia(.1,.5),Math.sin(a)*sorteia(1,2)),vida:sorteia(1,2),tam:sorteia(.4,.9),cor:[.02,.1,.075],tipo:FUMACA,ar:.9}}))
  mov.anima(2300,k=>{nu.uRaio.value=k*13;if(k<.6)vapor()},curva.suave)
  await mov.espera(1050)
  // O vulto se ergue entre o investigador e o monstro.
  const lugar=eu.clone().lerp(casa,.5).add(V(-.1,1.05,-.15))
  toca('abismo',{x:lugar.x})
  nu.uVulto.value.copy(lugar)
  w.visible=true;w.quaternion.copy(olha);wu.uCor.value.setRGB(.1,.78,.55);wu.uOlho.value=0;wu.uForca.value=0
  mov.anima(1300,k=>{w.position.copy(lugar).add(V(0,-.9*(1-k),0));w.scale.setScalar(3.3+k*.7);wu.uForca.value=k*.95;nu.uClaro.value=k},curva.sai)
  // O investigador some: resta só a silhueta.
  vitima.u.uCorBorda.value.setRGB(.12,.8,.55)
  mov.anima(1000,k=>{vitima.u.uSombra.value=k*.93},curva.suave)
  await mov.espera(820)
  await mov.anima(380,k=>wu.uOlho.value=k,curva.passa)
  lente.uMexe.value=fx.calmo?0:1;lente.uCentro.value.copy(fx.tela(lugar))
  mov.anima(1500,k=>lente.uHorror.value=.34*Math.sin(k*Math.PI))
  toca('sussurros',{x:lugar.x,v:.9})
  // O monstro procura de um lado e do outro e desiste.
  toca('perdido',{x:casa.x})
  await mov.anima(fx.calmo?600:1500,(_,k)=>{
   if(!fx.calmo){alvo.inclina.set(-.08,Math.sin(k*VOLTA*1.5)*.34*(1-k*.4));alvo.pos.set(casa.x+Math.sin(k*VOLTA*1.5)*.16,casa.y+.12*Math.sin(k*Math.PI),casa.z)}
  })
  alvo.inclina.set(0,0)
  mov.anima(420,k=>{wu.uOlho.value=1-k})
  await fx.exaure(alvo,420)
  toca('pousa',{x:casa.x});poeira(casa,1.9,1.2,18,[.03,.09,.07])
  numero(mov,'Evadiu',eu.clone().add(V(0,1,0)),'#8dffd2',1.1);aoEvadir?.()
  alvo.uAura.uCorAura.value.setRGB(...cor);alvo.auraAlvo=.4
  mov.anima(900,k=>{w.position.y=lugar.y+k*.35;wu.uForca.value=.95*(1-k)},curva.entraSai).then(()=>w.visible=false)
  aparece(amb.penumbra,.62,0,1500,curva.suave)
  mov.anima(1500,k=>{nu.uForca.value=1-k;nu.uClaro.value=1-k},curva.suave).then(()=>n.visible=false)
  await mov.espera(500)
  aparece(vitima.u.uSombra,.93,0,800,curva.suave)
  await desfaz()
  await mov.espera(420)
 }

 // Palavras de Cura: fios de luz verde-amarela envolvem o investigador e fecham as feridas.
 fx.cura=async(carta,vitima,{valor=2,feridas=0,aoCurar}={})=>{
  const cor=[.6,1,.2],eu=vitima.pos.clone(),f=magia.fios,fu=f.material.uniforms,u=vitima.u
  const desfaz=await conjura(carta,cor)
  toca('cura',{x:-1.5})
  aparece(amb.penumbra,0,.42,800,curva.suave);u.uDestaque.value=1;carta.u.uDestaque.value=1
  const lamp=amb.lampada(),de=carta.pos.clone(),q=V()
  const rota=new T.CubicBezierCurve3(de,de.clone().add(V(-.6,1.3,-.4)),eu.clone().add(V(1.6,1.7,.5)),eu.clone().setY(.3))
  // A luz corre da carta até o peito do retrato.
  const corre=ritmo(9,()=>part.emite(5,()=>{const t=Math.random();rota.getPoint(t,q);const d=rota.getTangent(t);return {p:q.clone().add(naBola(.1+.12*Math.sin(t*3.14))),v:d.multiplyScalar(sorteia(1.4,3)),vida:sorteia(.3,.7),tam:sorteia(.025,.085),cor:forte(Math.random()<.35?[1.2,1.2,.55]:cor,sorteia(.7,2)),tipo:BRILHO,turb:.5}}))
  f.position.set(eu.x,.02,eu.z);f.visible=true;fu.uCor.value.setRGB(...cor);fu.uCresce.value=0;fu.uSolta.value=0;fu.uForca.value=.6;fu.uRaio.value=1.0;fu.uAlto.value=1.8
  const roda=amb.runas.pega(V(eu.x,.028,eu.z),4.1,cor,0),r=roda.material.uniforms;r.uAbre.value=0
  await mov.anima(560,k=>{corre();r.uAbre.value=k;r.uForca.value=k*.8;lamp.poe(eu.clone().add(V(.5,1.1,-.6)),cor,3,k*.16)},curva.suave)
  u.uCorBorda.value.setRGB(...cor)
  const sobe=ritmo(20,()=>part.emite(3,()=>{const a=sorteia(3.15),d=sorteia(.3,1.3);return {p:V(eu.x+Math.cos(a)*d,.08,eu.z+Math.sin(a)*d),v:V(0,sorteia(.6,2),0),vida:sorteia(.7,1.5),tam:sorteia(.018,.05),cor:forte(cor,sorteia(.8,2.4)),tipo:BRILHO,turb:.35}}))
  mov.anima(1100,k=>fu.uCresce.value=k,curva.sai)
  const d0=u.uDano.value;u.uCorQueima.value.setRGB(.7,1.2,.25)
  for(let i=0;i<3;i++){
   // A cada batida do coração, as rachaduras recuam.
   toca('pulsa',{x:eu.x,v:.7+i*.15})
   amb.clarao(mov,eu.clone().add(V(.4,.6,1.3)),cor,2.6,520,.35);amb.anel(mov,eu,3.4+i*.6,forte(cor,.55),560,.8)
   mov.anima(520,(_,k)=>{const p=Math.exp(-k*5)*Math.sin(k*9);vitima.escala=1+.07*p;u.uBorda.value=.3+.7*Math.exp(-k*4)})
   const a=mistura(d0,feridas,i/3),b=mistura(d0,feridas,(i+1)/3)
   await mov.anima(620,k=>{corre();sobe();u.uDano.value=mistura(a,b,k);u.uGolpe.value=0;roda.rotation.z=mov.tempo*.7;vitima.pos.y=eu.y+Math.min(1,(i+k)*.8)*.16},curva.suave)
  }
  toca('restaura',{x:eu.x});toca('alivio',{x:eu.x,atraso:.35/mov.velocidade})
  numero(mov,'+'+valor,eu.clone().add(V(0,1,0)),'#c8ff6a',1.35);aoCurar?.()
  clareia(.12,[.7,1,.4],420)
  aparece(u.uBrilho,0,1,800,curva.suave).then(()=>u.uBrilho.value=0)
  mov.anima(900,k=>{fu.uSolta.value=k},curva.sai).then(()=>{f.visible=false;fu.uSolta.value=0})
  part.emite(80,()=>{const v=naBola(1).normalize();return {p:eu.clone().add(naBola(.7)).setY(sorteia(.2,1.4)),v:v.multiplyScalar(sorteia(.6,2.6)).setY(sorteia(.4,2)),vida:sorteia(.9,2.2),tam:sorteia(.02,.07),cor:forte(Math.random()<.4?[1.3,1.25,.5]:cor,sorteia(.7,2.2)),tipo:BRILHO,ar:1.5,turb:.5}})
  amb.onda(mov,eu,cor,1.4)
  mov.anima(800,k=>{r.uForca.value=.8*(1-k);lamp.poe(eu.clone().add(V(.5,1.1,-.6)),cor,3,.16*(1-k));if(k===1){roda.visible=false;lamp.apaga()}})
  aparece(u.uBorda,.3,0,900);aparece(amb.penumbra,.42,0,900,curva.suave)
  await vitima.vai(mov,{pos:eu,escala:1},520,curva.suave)
  u.uDestaque.value=carta.u.uDestaque.value=0;u.uCorQueima.value.setRGB(1,.36,.07)
  await desfaz()
 }

 // Amuleto: entra na frente do investigador durante o horror, segura três golpes e devolve a escuridão.
 fx.amuleto=(carta,monstro,vitima,{valor=2,evita=1,aoPerder}={})=>{
  const luz=[.72,.86,1.15]
  return fx.horror(monstro,vitima,{valor,defesa:async({alvo,tu,h,goteja,lamp,monstro})=>{
   const casa=carta.pose(),e=magia.esfera,eu=e.material.uniforms,s=magia.estrela,su=s.material.uniforms,meio=alvo.clone().setY(.45)
   const frente=alvo.clone().add(V(.42,1.6,.7)),raio0=tu.uRaio.value
   carta.u.uDestaque.value=1;carta.u.uCorBorda.value.setRGB(...luz)
   toca('desliza',{x:casa.pos.x})
   aparece(carta.u.uBorda,0,.55,260)
   await carta.vai(mov,{pos:frente,quat:olha,escala:.74},fx.calmo?380:300,curva.sai5,{arco:.5,durante:ritmo(9,()=>{rastro(carta,luz,{n:3});goteja()})})
   // O escudo abre com o símbolo atrás da carta.
   toca('escudo',{x:alvo.x})
   e.position.copy(meio);e.scale.setScalar(1.42);e.visible=true;eu.uCor.value.setRGB(...luz);eu.uAneis.value.set(.25,.0,.0);eu.uAbre.value=1;eu.uForca.value=0
   s.quaternion.copy(olha);s.position.copy(frente).add(V(0,0,-.35).applyQuaternion(olha));s.visible=true;su.uCor.value.setRGB(...luz);su.uAbre.value=0;su.uForca.value=1
   amb.clarao(mov,alvo.clone().setY(1.2),luz,4.6,600,.4);choque(frente,.02,500)
   const brilho=k=>{su.uForca.value=.5*k;eu.uForca.value=.3*k}
   await mov.anima(420,k=>{su.uAbre.value=k;s.scale.setScalar(2.2+k*.9);brilho(k);tu.uRaio.value=mistura(raio0,1.85,k);lamp.poe(alvo.clone().setY(1),luz,3.2,.16*k);goteja()},curva.sai)
   for(let i=0;i<3;i++){
    // Os tentáculos fecham e batem na casca.
    await mov.anima(150,k=>{tu.uAperta.value=k*.85;tu.uRaio.value=mistura(1.85,1.6,k)},curva.entra)
    const a=[.3,2.5,-1.9][i],d=V(Math.cos(a),.55,Math.sin(a)).normalize()
    toca('escudo-golpe',{x:alvo.x,variacao:i});e.golpe(mov,d);if(i)e.golpe(mov,V(-d.x,.4,-d.z))
    mov.sacode(.32);estilhaco(meio.clone().addScaledVector(d,1.5),luz,26,4,{g:-5})
    mov.anima(260,(_,k)=>{const f=(1-k)**2;brilho(1+f*.8);if(!fx.calmo){carta.pos.copy(frente).add(naBola(.05*f));carta.inclina.set(sorteia(.12)*f,sorteia(.14)*f)}})
    await mov.anima(230,k=>{tu.uAperta.value=.85*(1-k);tu.uRaio.value=mistura(1.6,1.85,k);goteja()},curva.sai)
   }
   carta.pos.copy(frente)
   // Junta força e devolve.
   await mov.anima(240,k=>{s.scale.setScalar(mistura(3.1,2.5,k));brilho(1+k*1.2);carta.u.uBorda.value=.55+k*.6;carta.escala=.74+.05*k},curva.entra)
   toca('escudo-repele',{x:alvo.x})
   mov.sacode(.7);mov.congela(70);clareia(.1,[.8,.92,1],260);choque(frente,.07,800);desvia(.01)
   amb.anel(mov,alvo,10,forte(luz,1.5),760);amb.onda(mov,alvo,luz,2);amb.clarao(mov,alvo.clone().setY(1.3),luz,3.4,600,.5)
   part.emite(110,()=>{const v=naBola(1).normalize();return {p:meio.clone().addScaledVector(v,1.3),v:v.multiplyScalar(sorteia(2,7)).setY(sorteia(.2,3)),vida:sorteia(.4,1.2),tam:sorteia(.014,.034),cor:forte(luz,sorteia(1.4,4)),tipo:FAISCA,ar:2.2,g:-2}})
   fumo(alvo,16,[.01,.035,.028],{r:1.4,sobe:1.4,tam:.7,vida:1.5})
   if(!fx.calmo){const m0=monstro.pos.clone();mov.anima(420,(_,k)=>{const f=Math.sin(Math.min(1,k*1.4)*Math.PI);monstro.pos.copy(m0).add(V(.22*f,0,-.12*f));monstro.inclina.set(-.1*f,.3*f)})}
   numero(mov,evita+(evita>1?' evitados':' evitado'),frente.clone().add(V(1.75,.5,.1)),'#bfe4ff',1.2)
   const h0=h.value,c0=tu.uCresce.value
   aparece(amb.penumbra,.72,.25,500)
   await mov.anima(520,k=>{h.value=h0*(1-k*.92);tu.uCresce.value=mistura(c0,.12,k);tu.uRaio.value=mistura(1.85,2.2,k);s.scale.setScalar(2.5+k*3.4);brilho(2.2*(1-k));lamp.poe(alvo.clone().setY(1),luz,4,.4*(1-k))},curva.sai)
   s.visible=e.visible=false
   // O horror que sobrou fica na carta, não no investigador.
   const resta=valor-evita
   if(resta>0){
    carta.u.uSemCor.value=.7;aparece(carta.u.uSemCor,.7,0,900);toca('pulsa',{x:alvo.x,v:.7})
    numero(mov,'−'+resta,frente.clone().add(V(.1,.1,.2)),'#7fc4ff',.95);aoPerder?.(resta)
    await mov.espera(420)
   }
   aparece(carta.u.uBorda,1.1,0,500)
   carta.vai(mov,casa,560,curva.entraSai,{arco:.4}).then(()=>{carta.u.uDestaque.value=0;toca('pousa',{x:casa.pos.x,v:.7});tu.uRaio.value=raio0})
  }})
 }
 return fx
}
