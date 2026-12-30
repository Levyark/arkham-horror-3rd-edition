// Calvin Wright: as animações dele. Ataque e defesa com o Punhal Espiritual, Até o Fim dos Tempos, Amigo de Verdade e A Voz do Mensageiro.
// Nenhuma regra mora aqui. Quem chama diz os números e os lugares, e recebe avisos no instante em que a mesa deve mudar.
import * as T from 'three'
import {BRILHO,FAISCA,CINZA,FUMACA} from './particulas.js'
import {curva,limita,mistura,sorteia} from './movimento.js'
import {toca} from './som.js'

const VOLTA=Math.PI*2,ALMA=[.34,1,.42],ALMACLARA=[.8,1,.78],OURO=[1.25,.82,.32],LIMAO=[.62,1.15,.12],BRASA=[2.2,.75,.12]

export function criarCalvin({fx,mov,part,amb,sol,esp,obj6,cena,comum,camera,lente,numero}){
 const {V,gira,naBola,mirar,forte,clareia,desvia,aparece,estilhaco,poeira,ritmo,impacto,olha,choque,conjura}=fx.pecas
 const {maos,rasto,lua,lume,alma,feridas,ferida,bolha,gigante,peito,mensageiro,elo}=obj6,{espiritos,raio,fita,veu}=esp,mapa=fx.mapa
 const fu=fita.material.uniforms,ve=veu.material.uniforms,cine=fx.cine
 const emPe=()=>camera.aspect<1,alto=(p,y)=>p.clone().setY(p.y+y),trecho=(t,a,b)=>limita((t-a)/(b-a)),liso=(t,a,b)=>curva.suave(trecho(t,a,b))
 // Marca acontecimentos em um relógio: cada nome acontece uma vez.
 const agenda=()=>{const f=new Set();return (n,quando,t,fn)=>{if(t>=quando&&!f.has(n)){f.add(n);fn()}}}
 // Os espíritos são dourados na Tempestade. Aqui eles saem verdes, e depois a cor volta.
 function verdes(){const u=esp.espiritos.u,c=u.uCor.value.clone(),d=u.uClaro.value.clone();u.uCor.value.setRGB(...ALMA);u.uClaro.value.setRGB(...ALMACLARA);return ()=>{u.uCor.value.copy(c);u.uClaro.value.copy(d)}}
 const vira=(corpo,rumo,ms)=>{const a=corpo.vira,d=Math.atan2(Math.sin(rumo-a),Math.cos(rumo-a));return mov.anima(ms,k=>corpo.vira=a+d*k,curva.suave)}
 const contra=(corpo,c,f=1)=>corpo?.u.uContra.value.setRGB(c[0]*f,c[1]*f,c[2]*f)
 const mostraLume=(corpo,f,larg=.17)=>{lume.visible=f>.01;if(!lume.visible)return;lume.u.uForca.value=f;lume.u.uCor.value.setRGB(...ALMA);lume.u.uLarg.value=larg*corpo.dados.escala;lume.u.uA.value.copy(corpo.lamina(0));lume.u.uB.value.copy(corpo.lamina(1))}
 const pelaLamina=(corpo,n,cor=ALMA,v=.5)=>part.emite(n,()=>({p:corpo.lamina(Math.random()).add(naBola(.04)),v:naBola(v).add(V(0,.35,0)),vida:sorteia(.25,.8),tam:sorteia(.012,.04),cor:forte(cor,sorteia(.8,2.6)),tipo:BRILHO,turb:.4}))
 const poePlano=(m,p,tam,cor,forca=1)=>{m.visible=true;m.position.copy(p);m.quaternion.copy(olha);m.scale.set(tam,tam,1);if(cor)m.u.uCor.value.setRGB(...cor);m.u.uForca.value=forca;return m}

 // ---------- atacar com o punhal ----------
 // Os espíritos despertam na lâmina, o corte voa e arranca a alma do alvo, que se debate e é bebida pelo aço.
 // arte: {tex,parte} com a figura do alvo, quando a carta dele não tem a imagem.
 fx.punhalAtaca=async(carta,alvo,vitima,corpo,{dano=1,desgaste,mata=false,aoAcertar,bonus='+2 de Força',arte,camera:cam=true}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('ataca'),eu=vitima.pos.clone(),casa=(alvo.casa||alvo.pos).clone(),x=eu.x,volta=verdes(),marca=agenda(),ela=alvo.corpo3d?.vivo
  const desfaz=carta?await conjura(carta,ALMA,{alto:.8}):null,peitoAlvo=()=>mirar(alvo).add(V(0,ela?0:.12,0))
  const ponta=k=>vivo?corpo.lamina(k):alto(eu,.7).lerp(peitoAlvo(),.12+.12*k),rumo=Math.atan2(casa.x-eu.x,casa.z-eu.z),vira0=corpo?.vira||0,ergue0=corpo?.ergue||0
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.72,500,curva.suave)
  const meio=eu.clone().lerp(casa,.5),longe=eu.distanceTo(casa),afasta=limita(longe/4.2,.62,1.1),fica=cam?mapa.olhar(meio,[(casa.z<eu.z-.3?.25:0)*longe*.4,3.25*afasta+.5,6.2*afasta+.6],[0,.8,0],{ms:760,fov:37}):null
  if(vivo){vira(corpo,rumo*.86,380);if(cam)mov.anima(700,k=>corpo.ergue=mistura(ergue0,.2,k),curva.suave)}
  toca('punhal-alma',{x})
  // Dois espíritos dão a volta no corpo e entram no aço: é o bônus da carta.
  const peitoEu=()=>vivo?corpo.pingente():alto(eu,.8)
  for(let i=0;i<2;i++){const c=carta?carta.pos.clone():alto(eu,.2);espiritos.solta({caminho:(t,p)=>{const k=limita(t/.82),a=i*Math.PI+t*6.5,r=.75*(1-k)+.05;return p.lerpVectors(c,ponta(.5),curva.suave(limita(k*1.25))).add(V(Math.cos(a)*r,.5*Math.sin(k*Math.PI)+.1,Math.sin(a)*r*.7))},vida:.88,escala:.5,brilho:k=>Math.min(1,k*8,(1-k)*7),atraso:i*.1})}
  const luz=amb.lampada();await mov.anima(500,k=>{if(vivo)mostraLume(corpo,k*.9);if(Math.random()<.6)pelaLamina({lamina:ponta},2);luz.poe(ponta(.5),ALMA,2.8,.35*k);contra(corpo,ALMA,.3*k)})
  if(bonus)numero(mov,bonus,alto(eu,emPe()?1.9:2.35).add(V(0,0,.3)),'#c8ffd0',.8)
  if(vivo)corpo.reage('ataca',{mesmo:true,passa:.16})
  toca('pega',{x,v:.5});rasto.u.uCor.value.setRGB(...ALMA);rasto.comeca()
  // ---- o golpe
  const T0=mov.tempo,agora=()=>vivo&&corpo.clipe==='ataca'?corpo.tempo:mov.tempo-T0
  const tex=arte?.tex||alvo.u.uFrente.value,parte=arte?.parte||[.03,.46,.97,.84],au=alma.u,fio=V();let cor0=alvo.u.uSemCor.value
  await mov.anima(2380,()=>{
   const t=agora();if(vivo)mostraLume(corpo,t<2.1?.95+.5*trecho(t,.5,.8):1.5*(1-trecho(t,2.15,2.7))+.2,.17+.1*trecho(t,1.9,2.1));luz.poe(ponta(.7),ALMA,3.2,.42)
   if(t>.42&&t<1)rasto.ponto(ponta(0),ponta(1.25));rasto.u.uForca.value=1-trecho(t,.86,1.2);if(t>1.2)rasto.visible=false
   if(t<1||t>1.9)pelaLamina({lamina:ponta},1)
   marca('voa',.62,t,()=>{toca('punhal-corta',{x});const a=ponta(.8),b=peitoAlvo().add(V(0,0,.25).applyQuaternion(olha)),ms=limita(a.distanceTo(b)*52,90,210);poePlano(lua,a,1,ALMA)
    const q=camera.quaternion.clone(),d=b.clone().sub(a).applyQuaternion(q.clone().invert()),ang=Math.atan2(d.y,d.x)
    mov.anima(ms,k=>{lua.position.lerpVectors(a,b,k);lua.quaternion.copy(olha).multiply(gira(0,0,ang));lua.scale.set(1.3+.5*k,1.9+1.1*k,1);part.emite(3,()=>({p:lua.position.clone().add(naBola(.5)),v:b.clone().sub(a).multiplyScalar(.8).add(naBola(.6)),vida:sorteia(.2,.5),tam:sorteia(.015,.045),cor:forte(ALMA,sorteia(1,3)),tipo:BRILHO}))}).then(()=>{
     mov.anima(200,k=>lua.u.uForca.value=1-k).then(()=>lua.visible=false)
     const p=peitoAlvo();toca('alma-arranca',{x:p.x});impacto(alvo,p,ALMA,{forca:.8,n:70,som:.8});alvo.corpo3d?.sofre(1);choque(p,.05,700);clareia(.1,ALMA,300);amb.anel(mov,casa,5,forte(ALMA,1.3),700)
     if(desgaste!==undefined)aparece(alvo.u.uDano,alvo.u.uDano.value,desgaste,260,curva.sai);numero(mov,'−'+dano,p.clone().add(V(ela?1:.75,ela?-.25:.6,.3)),'#ff5236',1.3);aoAcertar?.()
     // A alma aparece um passo fora do corpo.
     if(tex){au.uTex.value=tex;au.uArte.value.set(...parte);au.uK.value=0;au.uSai.value=0;au.uCor.value.setRGB(...ALMA);const L=ela?2.5:1.35;alma.visible=true;alma.scale.set(L,L*(ela?.86:.62),1);alma.position.copy(p);alma.quaternion.copy(olha)
      mov.anima(320,k=>{au.uForca.value=k*1.15;au.uSai.value=k;alma.position.lerpVectors(p,ponta(1),.13*k).add(V(0,.16*k,.35*k))},curva.sai)}
     aparece(alvo.u.uSemCor,cor0,.9,420)})})
   // Ela resiste, presa por fios, até ceder de uma vez.
   if(t>1.02&&t<2.1&&alma.visible){au.uAlvo.value.copy(ponta(1));const luta=trecho(t,1.02,1.66);au.uK.value=t<1.66?.2*curva.sai(luta)+.035*Math.sin(t*34)*luta:mistura(.2,1,curva.entra(trecho(t,1.66,2.08)));au.uTorce.value=1+2*trecho(t,1.6,1.9)
    const ini=alma.position;if(!fx.calmo)mov.tremor=Math.max(mov.tremor,.14+.2*trecho(t,1.5,2));part.emite(3,()=>{fio.lerpVectors(ini,ponta(1),Math.random());return {p:fio.clone().add(naBola(.18)),v:ponta(1).sub(ini).multiplyScalar(1.1).add(naBola(.4)),vida:sorteia(.2,.5),tam:sorteia(.012,.04),cor:forte(ALMA,sorteia(.8,2.6)),tipo:BRILHO,turb:.4}})}
   marca('puxa',1.06,t,()=>toca('alma-puxa',{x:casa.x}))
   marca('bebe',2.08,t,()=>{alma.visible=false;toca('punhal-bebe',{x});const p=ponta(.75);estilhaco(p,ALMA,46,4.4,{g:-2,alto:1});amb.clarao(mov,p,ALMA,5,620,.9);amb.anel(mov,eu,4.6,forte(ALMA,1.1),700);mov.congela(70);mov.sacode(.35);choque(p,.035,600)
    for(let i=0;i<3;i++){const a0=i/3*VOLTA;espiritos.solta({caminho:(s,q)=>{const k=limita(s/1),r=.12+.55*k;return q.copy(ponta(.6)).add(V(Math.cos(a0+s*6)*r,.2+1.1*k,Math.sin(a0+s*6)*r))},vida:1,escala:.36,brilho:k=>Math.min(1,k*8)*(1-k)})}})
  })
  rasto.visible=false;alma.visible=false
  mov.anima(500,k=>{if(vivo)mostraLume(corpo,.2*(1-k));luz.poe(ponta(.6),ALMA,3,.4*(1-k));contra(corpo,ALMA,.3*(1-k))}).then(()=>{lume.visible=false;luz.apaga()})
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave)
  if(mata)await fx.derrotar(alvo,{cor:[.35,1,.45],ms:1300});else{aparece(alvo.u.uSemCor,.9,cor0,700);await mov.espera(360)}
  volta();if(vivo){vira(corpo,vira0,700);mov.anima(700,k=>corpo.ergue=mistura(.2,ergue0,k),curva.suave)}
  alvo.u.uDestaque.value=vitima.u.uDestaque.value=0;await Promise.all([fica?.(850),desfaz?.()])
 }

 // ---------- defender com o punhal ----------
 // Ele crava a lâmina. Mãos de espírito saem da terra em volta de cada perdição, agarram, esmagam, e o aço bebe o que sobrou.
 // p: onde ele está. fichas: onde estão as perdições removidas.
 fx.punhalDefende=async(carta,vitima,corpo,{p=vitima.pos.clone(),fichas,espolio=fichas.length>1,bonus='+2 de Conhecimento',camera:cam=true,texto=true}={})=>{
  if(!corpo?.vivo||!corpo.tem('defende')||!corpo.temArma){const d=carta?await conjura(carta,ALMA):null;await mapa.defende({p,corpo:null,fichas,cor:ALMA,espolio,camera:cam});return d?.()}
  const mal=[2.1,.2,.07],volta=verdes(),marca=agenda(),x=p.x,o=mapa.o,n=fichas.length,ergue0=corpo.ergue,vira0=corpo.vira,desfaz=carta?await conjura(carta,ALMA,{alto:.8}):null
  const meio=fichas.reduce((s,q)=>s.add(q),V()).divideScalar(n),fica=cam?mapa.olhar(p.clone().lerp(meio,.42),[.35,2.7,5.1],[0,.72,0],{ms:900,fov:36}):null
  vitima.u.uDestaque.value=1;aparece(amb.penumbra,amb.penumbra.value,.78,900,curva.suave);mov.anima(700,k=>corpo.ergue=mistura(ergue0,.12,k),curva.suave)
  const porFicha=Math.max(2,Math.min(5,Math.floor(maos.length/n))),usa=Math.min(n,Math.floor(maos.length/porFicha))
  const lista=fichas.map((q,i)=>{const g=o.ficha('Perdição',alto(q,.05),.46);mapa.maos.add(g);g.u.uCor.value.setRGB(...mal);g.u.uAcende.value=.2;const v=o.veia(q,2.6,mal);return {g,v,q:q.clone(),giro:sorteia(3),m:i<usa?maos.slice(i*porFicha,(i+1)*porFicha):[]}})
  mov.anima(900,k=>{for(const d of lista)d.v.u.uRaio.value=.8*k},curva.sai)
  // Cada mão nasce fora da ficha, inclinada para ela, com a palma virada para dentro.
  const S=2.75
  for(const [i,d] of lista.entries())for(const [j,m] of d.m.entries()){
   const a=d.giro+(j+.5)/d.m.length*VOLTA+sorteia(.2),r=.5;m.dir=V(Math.cos(a),0,Math.sin(a));m.base=d.q.clone().addScaledVector(m.dir,r).setY(0);m.jeito=sorteia(.8,1.15);m.vez=j*.07+i*.09
   m.u.uCor.value.setRGB(...ALMA);m.u.uClaro.value.setRGB(...ALMACLARA);m.u.uAgarra.value=0;m.u.uForca.value=0;m.visible=true;m.fe=sorteia(.3)
  }
  const q1=new T.Quaternion(),mz=V(),mx=V(),my=V(),M=new T.Matrix4()
  // inclina: 0 de pé, 1 deitada sobre a ficha.
  const poeMao=(m,h,inclina,tam)=>{mz.copy(m.dir).negate();my.set(0,1,0).multiplyScalar(Math.cos(inclina)).addScaledVector(mz,Math.sin(inclina));mx.crossVectors(my,mz).normalize();mz.crossVectors(mx,my);M.makeBasis(mx,my,mz);m.quaternion.setFromRotationMatrix(M).multiply(q1.setFromAxisAngle(V(0,1,0),m.fe));m.scale.setScalar(tam*m.jeito);m.position.copy(m.base).setY(h)}
  if(bonus)mov.espera(420).then(()=>numero(mov,bonus,alto(p,emPe()?1.95:2.3).add(V(0,0,.3)),'#c8ffd0',.8))
  corpo.reage('defende',{mesmo:true,passa:.2});toca('punhal-alma',{x})
  const luz=amb.lampada(),selo=amb.runas.pega(alto(p,.05),4.6,ALMA,0),s=selo.material.uniforms;s.uAbre.value=0
  const T0=mov.tempo,agora=()=>corpo.clipe==='defende'?corpo.tempo:mov.tempo-T0,chao=p.clone();let racha=[],fim=null
  await mov.anima(3560,()=>{
   const t=agora(),L=k=>corpo.lamina(k);mostraLume(corpo,t<.86?.9*trecho(t,.2,.7):1.05+.25*Math.sin(t*9)-(t>3.2?.9*trecho(t,3.2,3.6):0),.2)
   if(t<.84)pelaLamina(corpo,1);contra(corpo,ALMA,.42*liso(t,.6,1.1)*(1-trecho(t,3.1,3.6)));luz.poe(t<.86?L(.6):chao.clone().setY(.6),ALMA,4,.42*trecho(t,.3,.9)*(1-trecho(t,3.1,3.55)))
   marca('crava',.87,t,()=>{chao.copy(L(1)).setY(.03);toca('punhal-crava',{x});toca('defende-mao',{x,v:.6});mov.sacode(.5);mov.congela(60);choque(chao,.045,700);amb.clarao(mov,alto(chao,.4),ALMA,4.4,620,.8);amb.anel(mov,chao,5.6,forte(ALMA,1.2),760);poeira(chao.clone().setY(0),1,1,20);estilhaco(alto(chao,.05),ALMA,30,3.8)
    selo.position.copy(chao).setY(.05);const v=o.veia(chao,4.8,forte(ALMA,1.15));racha.push(v);mov.anima(620,k=>v.u.uRaio.value=.92*k,curva.sai)
    // A luz corre pela terra da lâmina até cada perdição.
    for(const d of lista)for(let i=0;i<16;i++){const k=i/16;part.emite(2,()=>({p:chao.clone().lerp(d.q,k).add(V(sorteia(.08),.05,sorteia(.08))),v:V(sorteia(.2),sorteia(.3,1.1),sorteia(.2)),vida:sorteia(.35,.8),tam:sorteia(.014,.045),cor:forte(ALMA,sorteia(1,2.8)),tipo:BRILHO,atraso:k*.3}))}})
   s.uAbre.value=1.1*trecho(t,.9,1.5);s.uForca.value=.85*trecho(t,.9,1.3)*(1-trecho(t,3.0,3.5))
   marca('sobem',1.1,t,()=>toca('maos-sobem',{x:meio.x}));marca('apertam',1.72,t,()=>{toca('maos-apertam',{x:meio.x});mov.sacode(.22)})
   const agarra=liso(t,1.58,1.84),esmaga=liso(t,2.5,2.78),solta=liso(t,2.92,3.3)
   for(const d of lista){
    // A perdição tenta fugir para cima e é puxada de volta.
    const foge=t>1.2&&t<2.6?.3*Math.sin(trecho(t,1.2,1.7)*Math.PI*.5)*(1-.45*agarra)+.035*Math.sin(t*41+d.giro)*agarra:.05,tr=agarra*(1-esmaga);d.g.position.set(d.q.x+.03*Math.sin(t*47)*tr,.05+foge*(1-esmaga),d.q.z+.03*Math.cos(t*43)*tr);d.g.rotation.set(.3*Math.sin(t*9+d.giro)*tr,t*.8*trecho(t,1.1,1.6),.3*Math.cos(t*8)*tr)
    d.g.scale.setScalar(.46*(1-.45*esmaga));d.g.u.uAcende.value=.2+1.1*trecho(t,1,1.5)+2.2*esmaga;d.g.u.uSome.value=trecho(t,2.66,2.92);if(t>2.95)d.g.visible=false
    if(t>1.1&&t<2.7&&Math.random()<.5)part.emite(1,()=>({p:d.g.position.clone().add(naBola(.25)),v:V(sorteia(.3),sorteia(.4,1.4),sorteia(.3)),vida:sorteia(.4,.9),tam:sorteia(.015,.05),cor:forte(mal,sorteia(.6,1.5)),tipo:BRILHO,turb:.5}))
    for(const m of d.m){const k=curva.sai(trecho(t,1.08+m.vez,1.5+m.vez));poeMao(m,mistura(-.62,mistura(.2,.1,agarra),k)-.75*solta,mistura(-.12,mistura(.62,.92,esmaga),Math.min(k,.35+.65*agarra))+.05*Math.sin(t*5+m.vez*30)*(1-agarra),S*k**.4+.01);m.u.uForca.value=k*(1-solta);m.u.uAgarra.value=mistura(.0,.72,agarra)+.28*esmaga-.7*solta
     m.position.addScaledVector(m.dir,.16*(1-agarra)-.13*esmaga);m.position.x+=.02*Math.sin(t*37+m.vez*50)*tr}
   }
   if(t>1.7&&t<2.75&&!fx.calmo)mov.tremor=Math.max(mov.tremor,.12+.24*trecho(t,2.2,2.7))
   marca('gira',2.5,t,()=>toca('punhal-gira',{x}))
   marca('esmaga',2.74,t,()=>{toca('defende-esmaga',{x:meio.x});mov.congela(90);mov.sacode(.6);clareia(.08,ALMA,340);desvia(.01,300)
    for(const d of lista){const c=alto(d.q,.25);estilhaco(c,[1,.18,.08],34,4.6);estilhaco(c,ALMA,26,4.6,{g:-2});amb.clarao(mov,c,ALMA,3.6,600,.6);amb.anel(mov,d.q,3.2,forte(ALMA,1.2),620)
     // O que sobrou vira espírito e corre para o aço.
     for(let i=0;i<2;i++){const a0=i*Math.PI+d.giro,A=c.clone();espiritos.solta({caminho:(u,q)=>{const k=curva.entraSai(limita(u/.72)),r=.5*Math.sin(k*Math.PI);return q.lerpVectors(A,corpo.lamina(.35),k).add(V(Math.cos(a0+u*8)*r,.55*Math.sin(k*Math.PI),Math.sin(a0+u*8)*r))},vida:.78,escala:.46,brilho:k=>Math.min(1,k*8,(1-k)*6),atraso:i*.09})}}
    if(texto)numero(mov,`−${n} ${n>1?'perdições':'perdição'}`,alto(p,emPe()?2.25:1.6).add(V(emPe()?.5:1.6,0,.3)),'#d8ffe2',emPe()?.8:1.05)
    fim=mov.anima(900,k=>{for(const d of lista)d.v.u.uCura.value=k;for(const v of racha)v.u.uForca.value=1-k})})
   marca('bebe',3.34,t,()=>{toca('punhal-bebe',{x,v:.8});const q=L(.5);estilhaco(q,ALMA,30,3,{g:-2,alto:1});amb.clarao(mov,q,ALMA,4.4,560,.7);amb.anel(mov,p,7,forte(ALMA,.9),850)})
  })
  await fim;for(const d of lista){d.g.visible=d.v.visible=false;mapa.maos.delete(d.g)};for(const m of maos)m.visible=false;for(const v of racha)v.visible=false;selo.visible=false;selo.scale.set(1,1,1);lume.visible=false;luz.apaga();contra(corpo,ALMA,0)
  if(espolio){const a=alto(p,.3).add(V(.5,0,.8));toca('moeda',{x});part.emite(14,()=>({p:a.clone().add(naBola(.15)),v:V(sorteia(.7),sorteia(1.4,3),sorteia(.7)),vida:sorteia(.6,1.1),tam:sorteia(.02,.05),cor:[3.2,2,.7],tipo:FAISCA,g:-5}));numero(mov,'+1 espólio',alto(p,.9).add(V(emPe()?.3:1.6,0,.5)),'#ffd98a',.85);await mov.espera(560)}
  volta();aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);mov.anima(800,k=>corpo.ergue=mistura(.12,ergue0,k),curva.suave);vira(corpo,vira0,500);vitima.u.uDestaque.value=0;await Promise.all([fica?.(900),desfaz?.()])
 }

 // ---------- bolha ----------
 const golpeNaBolha=(i,dir)=>{const g=bolha.u.uGolpes.value[i];g.set(dir.x,dir.y,dir.z,0);return mov.anima(1500,k=>g.w=k)}
 const poeBolha=(c,r)=>{bolha.visible=true;bolha.position.copy(c);bolha.scale.setScalar(r);bolha.u.uForca.value=1;bolha.u.uCor.value.setRGB(1,1,1);for(const g of bolha.u.uGolpes.value)g.w=9}
 async function estouraBolha(suave=false){
  const c=bolha.position.clone(),r=bolha.scale.x;toca('bolha-some',{x:c.x});part.emite(suave?40:80,()=>{const d=naBola(1).normalize();return {p:c.clone().addScaledVector(d,r),v:d.multiplyScalar(sorteia(.2,suave?.7:1.6)).add(V(0,.2,0)),vida:sorteia(.5,1.4),tam:sorteia(.012,.04),cor:[sorteia(.6,2),sorteia(.8,2),sorteia(1.2,2.4)],tipo:BRILHO,g:-.6,turb:.2}})
  await mov.anima(420,k=>{bolha.scale.setScalar(r*(1+.07*k));bolha.u.uForca.value=(1-k)**1.6});bolha.visible=false
 }
 // Leva uma ficha de dano ou horror até a carta, que a guarda sem cair.
 async function guarda(f,de,carta,atraso,falta){
  if(atraso)await mov.espera(atraso);const x=f.position,a=de.clone(),b=carta.pos.clone().add(V(falta,.1,.3)),m=a.clone().lerp(b,.5).add(V(0,1.1,.3)),c=new T.QuadraticBezierCurve3(a,m,b)
  await mov.anima(620,k=>{c.getPoint(k,x);f.quaternion.copy(olha);f.scale.setScalar(mistura(.62,.42,k));f.u.uForca.value=1},curva.entraSai)
  toca('ficha',{x:b.x});amb.clarao(mov,b.clone().setY(.6),[.7,.85,1.1],2.4,420,.6);amb.anel(mov,b,1.6,[.5,.7,1.1],480);mov.anima(320,k=>carta.u.uClarao.value=.1*(1-k))
  mov.espera(560).then(()=>mov.anima(420,k=>f.u.uSome.value=k)).then(()=>f.visible=false)
 }

 // ---------- Até o Fim dos Tempos ----------
 // cheia: a cena de tela cheia. Sem ela, ou sem o corpo em 3D, a bolha segura os golpes ali na mesa.
 // Quadros da câmera em metros do modelo, com ele no centro, de costas para a mesa e de frente para +z. t é o tempo do clipe.
 const TOMADAS=[
  [0,.62,[.5,1.2,1.75],[.34,1.3,1.35],[0,1.44,0],[0,1.5,0],36,.02],
  [.62,2.22,[1.55,.62,-4.9],[1.15,.78,-4.1],[-.62,1.78,3],[-.5,1.72,3],44,-.02],
  [2.22,3.3,[-1.95,.55,3.5],[-1.6,.66,3.2],[.0,1.25,0],[.0,1.2,0],44,.05],
  [3.3,3.95,[1.5,1.15,-4.4],[1.95,1.5,-5.3],[-.6,1.7,3],[-.75,1.75,3],45,0],
  [3.95,9,[.4,1.4,2.25],[.26,1.46,1.75],[0,1.36,0],[0,1.4,0],36,0]
 ]
 const RITMO=.8 // o clipe corre um pouco mais devagar, para a criatura ter tamanho
 // Os membros da criatura, em repouso e no golpe. Seis pontos cada, do corpo dela até a ponta do gancho.
 const MEMBROS=[
  {grossa:1,ini:[[13,4,12],[9.5,5.2,9.5],[6.8,5.6,7.4],[4.9,5.1,5.8],[3.9,3.9,4.8],[3.75,2.75,4.5]],arma:[[13,5,12],[10,7,9.5],[7.6,7.9,7],[5.6,7.4,5.3],[4.3,6,4.5],[3.6,4.9,4.4]],bate:[[13,4,12],[9,5,8.6],[5.9,5,5.6],[3.7,4.1,3.5],[2.35,3,2.2],[1.12,1.86,1.12]]},
  {grossa:.92,ini:[[-7.4,-7,6],[-7.6,-3.4,5.6],[-7.2,-.2,5.1],[-6.3,1.8,4.5],[-5.1,2.3,4],[-4.2,1.6,3.7]],arma:[[-7,-7,6],[-8,-2,5],[-8,3,4],[-6.5,6.6,3],[-4,7.6,2.2],[-2,6.4,1.6]],bate:[[-6.5,-7,5.5],[-7,-2,4.6],[-6.2,2.6,3.4],[-4,4.9,2.2],[-1.9,4.6,1.1],[-.35,2.86,.32]]},
  {grossa:.8,ini:[[17,-6,15],[15,-2,14],[13.4,.4,12.6],[11.7,1.6,11.4],[10.2,1.3,10.6],[9.2,.2,10.2]]},
  {grossa:.85,ini:[[-19,10,18],[-16.5,12.6,16.5],[-13.4,12.7,15],[-11,11,13.8],[-9.8,8.6,13.2],[-9.9,6.7,13]]}
 ].map(m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,Array.isArray(v)?v.map(p=>V(...p)):v])))
 const poeMembro=(i,a,b,k)=>{const P=gigante.garras[i].u.uP.value;for(let j=0;j<6;j++)P[j].lerpVectors(a[j],b[j],limita(k*1.25-(5-j)*.05,-.2,1.1))}

 fx.fimDosTempos=async(carta,vitima,corpo,{dano=1,horror=1,cheia=true,aoAguentar}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('fim'),eu=vitima.pos.clone(),x=eu.x,cor=[.62,.86,1.2],desfaz=carta?await conjura(carta,cor):null
  vitima.u.uDestaque.value=1
  if(vivo&&cheia)await cenaDoFim(vitima,corpo,desfaz);else await fimNaMesa(vitima,corpo)
  // De volta à mesa: a bolha ainda está lá, e o golpe vira fichas que a carta guarda.
  const centro=vivo?corpo.local(0,.93,0):alto(eu,.7),partes=[...Array(dano).fill('dano'),...Array(horror).fill('horror')].slice(0,feridas.length)
  const fs=partes.map((tipo,i)=>{const f=ferida(tipo,i),a=(i-(partes.length-1)/2)*.9;f.position.copy(centro).add(V(Math.sin(a)*.95,.35+.2*Math.cos(a),.9));f.quaternion.copy(olha);f.scale.setScalar(.01);return f})
  await mov.anima(420,k=>{for(const f of fs){f.scale.setScalar(.62*k);f.quaternion.copy(olha)}},curva.passa)
  if(carta)await Promise.all(fs.map((f,i)=>guarda(f,f.position,carta,120+i*170,(i-(fs.length-1)/2)*.42)));else await Promise.all(fs.map(f=>mov.anima(500,k=>f.u.uSome.value=k).then(()=>f.visible=false)))
  aoAguentar?.();if(carta){numero(mov,'Não pode ser descartada',carta.pos.clone().add(V(0,1.0,.1)),'#d5e8ff',emPe()?.62:.95);aparece(carta.u.uBrilho,0,1,900)}
  await estouraBolha(true);aparece(amb.penumbra,amb.penumbra.value,0,800,curva.suave);vitima.u.uDestaque.value=0;await mov.espera(360);if(!cheia||!vivo)await desfaz?.()
 }
 // Sem a tela cheia: a bolha se fecha e dois golpes vindos do escuro batem nela.
 async function fimNaMesa(vitima,corpo){
  const eu=vitima.pos.clone(),vivo=!!corpo?.vivo,c=vivo?corpo.local(0,.93,0):alto(eu,.7),R=vivo?1.55:1.35,volta=mapa.olhar(eu,[.6,2.9,5.6],[0,.85,0],{ms:800,fov:37}),lamp=amb.lampada()
  aparece(amb.penumbra,amb.penumbra.value,.9,700,curva.suave);toca('fim-acorda',{x:eu.x});if(vivo)corpo.reage('fim',{mesmo:true,passa:.2})
  await mov.espera(vivo?1000:500);toca('bolha-nasce',{x:eu.x});poeBolha(c,.1);await mov.anima(480,k=>bolha.scale.setScalar(R*k),curva.passa)
  for(const [i,d] of [V(-.62,.42,.66),V(.45,.78,.44)].entries()){
   const dir=d.clone().normalize(),q=c.clone().addScaledVector(dir,R);if(i)await mov.espera(560)
   toca('fim-golpe',{x:q.x});golpeNaBolha(i,dir);mov.sacode(.75);mov.congela(80);choque(q,.06,760);amb.clarao(mov,q,[1.1,.3,.25],5,520,1);lamp.poe(c,[.6,.8,1.1],3,.4);estilhaco(q,[.8,.95,1.2],40,4.6,{g:-3});toca('bolha-segura',{x:q.x})
   const r=amb.cortes.pega(q,2.4,[1.6,.3,.35],1.2);r.quaternion.copy(olha);mov.anima(420,k=>{r.material.uniforms.uK.value=k;if(k===1)r.visible=false})}
  await mov.espera(vivo?1500:700);lamp.apaga();volta(900)
 }
 // A mesa some, ele está na ponta de um penhasco, e ela olha de volta.
 async function cenaDoFim(vitima,corpo,desfaz){
  const S=corpo.dados.escala,G=gigante.u,O=()=>corpo.raiz.position,vira0=corpo.vira,ergue0=corpo.ergue,marca=agenda(),soms=[],A=V(),B=V(),pt=V(),ol=V(),pp=V(),lamp=amb.lampada(),luz2=amb.lampada(),co=corpo.u.uContra.value,cd=corpo.u.uContraDir.value
  const R=1.24*S,centro=()=>O().clone().add(V(0,.93*S,0)),ponto=(p,s)=>s.set(p[0]*S,p[1]*S,p[2]*S).add(O())
  ve.uCor.value.setRGB(0,0,0);toca('fim-acorda',{x:0});await mov.anima(380,k=>ve.uA.value=k,curva.suave)
  desfaz?.();cine.ativo=true;fx.esconde(true);amb.penumbra.value=1;corpo.vira=corpo.ergue=0
  gigante.visible=true;gigante.position.copy(O());for(const m of gigante.meus)m.visible=true;G.uK.value=1;G.uFuria.value=G.uBoca.value=0;gigante.olhos.u.uAbre.value=0
  MEMBROS.forEach((m,i)=>{gigante.garras[i].u.uGrossa.value=m.grossa;poeMembro(i,m.ini,m.ini,1)})
  poeBolha(centro(),.01);bolha.visible=false;corpo.reage('fim',{mesmo:true,passa:0,vel:RITMO});soms.push(toca('fim-vento',{x:0}))
  let saiu=false;const dura=5.02
  await mov.anima(dura/RITMO*1000,(_,kk)=>{
   const t=corpo.clipe==='fim'?corpo.tempo:kk*dura
   // --- câmera
   const n=Math.max(0,TOMADAS.findIndex(c=>t<c[1])),c=TOMADAS[n],k=limita((t-c[0])/(c[1]-c[0])),kc=fx.calmo?.5:n===1||n===3?k:curva.sai(k);pt.copy(ponto(c[2],A)).lerp(ponto(c[3],B),kc);ol.copy(ponto(c[4],A)).lerp(ponto(c[5],B),kc)
   if(emPe())pt.sub(ol).multiplyScalar(n===1||n===3?1.5:1.35).add(ol);cine.pos.copy(pt);cine.alvo.copy(ol);cine.fov=c[6];cine.rola=c[7];cine.k=1;ve.uCor.value.setRGB(0,0,0);ve.uA.value=Math.max(1-trecho(t,0,.28),trecho(t,4.72,5.0))
   fx.enquadra();const frente=n===0||n===2||n===4
   gigante.vira(camera.quaternion);gigante.cabeca.getWorldPosition(pp).project(camera);gigante.ceu.u.uCentro.value.set(frente?.5:pp.x*.5+.5,frente?1.15:pp.y*.5+.5);gigante.ceu.u.uAspecto.value=camera.aspect
   // --- ela
   G.uFuria.value=.75*trecho(t,1.2,1.7)*(1-trecho(t,3.1,3.9));G.uBoca.value=.15+.1*Math.sin(t*2)+.95*liso(t,1.15,1.62)*(1-liso(t,1.9,2.4))+.7*liso(t,2.35,2.6)*(1-liso(t,2.9,3.4));gigante.olhos.u.uAbre.value=trecho(t,.62,1.25);gigante.olhos.u.uMira.value.set(.12*Math.sin(t*1.7),-.35)
   const vai=liso(t,3.25,4.1);gigante.ela.position.copy(gigante.casaEla).add(V(0,-3.2*vai,11*vai+2.4*(1-liso(t,.6,1.6))-2.4*liso(t,1.2,1.7)*(1-vai)))
   // O primeiro membro vem da frente; o segundo desce por cima.
   const M0=MEMBROS[0],M1=MEMBROS[1];if(t<1.5)poeMembro(0,M0.ini,M0.arma,liso(t,1.0,1.5));else if(t<1.9)poeMembro(0,M0.arma,M0.bate,curva.entra(trecho(t,1.5,1.75)));else poeMembro(0,M0.bate,M0.ini,liso(t,2.0,3.1)*1.0)
   if(t<2.32)poeMembro(1,M1.ini,M1.arma,liso(t,1.8,2.32));else if(t<2.75)poeMembro(1,M1.arma,M1.bate,curva.entra(trecho(t,2.36,2.55)));else poeMembro(1,M1.bate,M1.ini,liso(t,2.85,4))
   for(const m of gigante.garras)m.u.uVe.value=1
   // --- bolha
   marca('bolha',1.12,t,()=>{bolha.visible=true;toca('bolha-nasce',{x:0})});if(bolha.visible)bolha.scale.setScalar(R*Math.max(.02,curva.passa(trecho(t,1.12,1.52))));bolha.position.copy(centro());bolha.u.uMole.value=.01+.02*trecho(t,1.7,1.8)*(1-trecho(t,2.6,4))
   const bate=(i,p)=>{const dir=p.clone().sub(V(0,.93*S,0)).normalize(),q=centro().addScaledVector(dir,R);golpeNaBolha(i,dir);toca('fim-golpe',{x:0});toca('bolha-segura',{x:0,atraso:.05});mov.congela(120);mov.sacode(1);desvia(.02,420);clareia(.12,[.75,.88,1],340);choque(q,.07,800)
    part.emite(90,()=>({p:q.clone().add(naBola(.1)),v:dir.clone().multiplyScalar(sorteia(.5,3)).add(naBola(3.4)),vida:sorteia(.35,1.1),tam:sorteia(.012,.045),cor:[sorteia(.8,2.6),sorteia(1,2.6),sorteia(1.6,3)],tipo:FAISCA,g:-3,ar:1.2}))
    part.emite(26,()=>({p:O().clone().add(V(sorteia(1.4),.05,sorteia(1.4))),v:V(sorteia(1.4),sorteia(.3,1.4),sorteia(1.4)),vida:sorteia(.7,1.6),tam:sorteia(.15,.4),cor:[.05,.06,.075],tipo:FUMACA,ar:1.6}))
    for(let j=0;j<8;j++){const a=sorteia(VOLTA),o=O().clone();sol.solta(j%2?'pedra':'lasca',{p:o.clone(),tam:sorteia(.04,.12),cor:[.09,.1,.12],vida:1.3,gira:8,guia(c){const s=c.idade;c.p.set(o.x+Math.cos(a)*(1.1+s*1.6),o.y+s*(2.4-3.4*s)*(1+j*.08),o.z+Math.sin(a)*(1.1+s*1.6))}})}}
   marca('urra',1.18,t,()=>{toca('fim-urro',{x:0});if(!fx.calmo)mov.anima(1400,k=>mov.tremor=Math.max(mov.tremor,.5*Math.sin(k*Math.PI)))})
   marca('g1',1.75,t,()=>bate(0,M0.bate[5]));marca('vem',2.3,t,()=>toca('corte',{x:0,vel:.6}));marca('g2',2.55,t,()=>bate(1,M1.bate[5]));marca('vai',3.3,t,()=>toca('fim-vai',{x:0}))
   // --- luz: azul da bolha por perto, vermelho dela de longe
   const bl=trecho(t,1.12,1.5),ca=trecho(t,.15,.6)*(1-vai*.8);co.setRGB(frente?.62*ca*(1-.55*bl):.3+.3*bl,frente?.1*ca+.24*bl:.42+.3*bl,frente?.08*ca+.34*bl:.62+.4*bl).multiplyScalar(frente?.85:.75);cd.set(frente?.25:-.5,.7,frente?.3:-.3).normalize();corpo.destaque=frente?.5+.12*bl:.3+.2*bl
   lamp.poe(centro().add(V(frente?.9:-.7,.9,frente?1.2:-1.2)),[.55,.8,1.15],4,.1+.24*bl);luz2.poe(O().clone().add(V(-.6,3.4,3.4)),[1.1,.22,.16],7,(.42-.24*bl)*ca*(1+G.uFuria.value));gigante.penhasco.u.uLuz.value.setRGB(.25,.42,.6).multiplyScalar(bl*1.6+.12)
   if(Math.random()<.5)part.emite(1,()=>({p:O().clone().add(V(sorteia(4),sorteia(-.6,3.6),sorteia(-2,4))),v:V(sorteia(.5),sorteia(.1,.5),-.5),vida:sorteia(1,2.4),tam:sorteia(.008,.022),cor:[.5,.6,.8],tipo:BRILHO,turb:.3}))
   if(bolha.visible&&Math.random()<.6)part.emite(1,()=>{const a=sorteia(Math.PI),r=sorteia(.3,.95)*R;return {p:O().clone().add(V(Math.cos(a)*r,.05,Math.sin(a)*r)),v:V(sorteia(.15),sorteia(.1,.5),sorteia(.15)),vida:sorteia(.7,1.6),tam:sorteia(.008,.02),cor:[sorteia(.8,2.2),sorteia(.6,1.4),sorteia(.4,1.6)],tipo:BRILHO,turb:.2}})
  })
  ve.uA.value=1;gigante.visible=false;cine.k=0;cine.ativo=false;fx.velocidade?.();fx.esconde(false);amb.penumbra.value=.7;corpo.vira=vira0;corpo.ergue=ergue0;corpo.destaque=null;co.setRGB(0,0,0);lamp.apaga();luz2.apaga();for(const s of soms)s.para(700)
  bolha.position.copy(corpo.local(0,.93,0));bolha.scale.setScalar(R);fx.enquadra();mov.anima(520,k=>ve.uA.value=1-k,curva.suave)
 }

 // ---------- Acerto de Contas da mesma carta ----------
 // A bolha volta por um instante sobre a carta, respira e solta um dano e um horror.
 fx.fimAlivia=async(carta,vitima,corpo,{dano=1,horror=1}={})=>{
  const cor=[.62,.86,1.2],casa=carta.pose().pos,desfaz=await conjura(carta,cor),partes=[...Array(dano).fill('dano'),...Array(horror).fill('horror')],volta=mapa.olhar(casa.clone().lerp(vitima.pos,.35),[.2,4.3,5.6],[0,.5,0],{ms:800,fov:36})
  aparece(amb.penumbra,0,.6,600,curva.suave);carta.u.uDestaque.value=1;toca('bolha-nasce',{x:casa.x});poeBolha(carta.pos.clone(),.1)
  await mov.anima(460,k=>{bolha.position.copy(carta.pos);bolha.scale.setScalar(1.2*k)},curva.passa);corpo?.reage('alivio')
  const fs=partes.map((t,i)=>ferida(t,i)),lado=i=>(i-(fs.length-1)/2)*.62
  await mov.anima(520,k=>fs.forEach((f,i)=>{f.position.copy(carta.pos).add(V(lado(i),.12+.3*k,.32+.1*k));f.quaternion.copy(olha);f.scale.setScalar(.5*k)}),curva.sai)
  toca('fim-golpe',{x:casa.x,v:.35,vel:1.3});golpeNaBolha(0,V(0,1,0));golpeNaBolha(1,V(-.5,-.2,.84));amb.anel(mov,casa,4,[.6,.85,1.2],800)
  const p0=fs.map(f=>f.position.clone());await mov.anima(980,(_,k)=>fs.forEach((f,i)=>{f.position.copy(p0[i]).add(V(lado(i)*1.4*k+.08*Math.sin(k*9+i),1.7*curva.suave(k),.2*k));f.quaternion.copy(olha);f.u.uSome.value=limita(k*1.7-.6);if(Math.random()<.5)part.emite(1,()=>({p:f.position.clone().add(naBola(.15)),v:V(sorteia(.2),sorteia(.3,1),0),vida:sorteia(.4,1),tam:sorteia(.012,.035),cor:[.9,1.4,2],tipo:BRILHO,turb:.3}))}))
  for(const f of fs)f.visible=false;fs.forEach((f,i)=>numero(mov,'−1',carta.pos.clone().add(V(lado(i)*1.6,.9,.3)),i?'#8fc8ff':'#ff8b72',.95))
  await estouraBolha(true);aparece(amb.penumbra,.6,0,800,curva.suave);carta.u.uDestaque.value=0;await Promise.all([volta(800),desfaz()])
 }

 // ---------- Amigo de Verdade ----------
 // Um fio de luz sai do peito dele e chega ao do outro. Duas mãos se encontram no meio, e as feridas trocam de corpo.
 // vem e vai: listas de 'dano' e 'horror' que chegam a ele e que saem dele.
 fx.amigoDeVerdade=async(vitima,corpo,outro,corpoOutro,{dano=0,horror=0,vem=Array(dano).fill('dano'),vai=Array(horror).fill('horror'),aoTrocar,camera:cam=true}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('amigo'),a=vitima.pos.clone(),b=(outro.casa||outro.pos).clone(),marca=agenda(),vira0=corpo?.vira||0,ergue0=corpo?.ergue||0,lampA=amb.lampada(),lampB=amb.lampada()
  const peitoA=()=>vivo?corpo.pingente():alto(a,.35),peitoB=()=>corpoOutro?.vivo?corpoOutro.pingente():alto(outro.pos,.35),maoA=()=>vivo?corpo.maoE():peitoA(),longe=a.distanceTo(b)
  vitima.u.uDestaque.value=outro.u.uDestaque.value=1;if(corpoOutro)corpoOutro.destaque=1;aparece(amb.penumbra,amb.penumbra.value,.8,700,curva.suave);const fica=cam?mapa.olhar(a.clone().lerp(b,.5),[0,3.1+longe*.24,4.6+longe*.42],[0,.7,0],{ms:900,fov:38}):null
  if(vivo){vira(corpo,Math.atan2(b.x-a.x,b.z-a.z)*.82,520);mov.anima(700,k=>corpo.ergue=mistura(ergue0,.18,k),curva.suave);corpo.reage('amigo',{mesmo:true,passa:.2})}
  corpoOutro?.reage('gesto');toca('amigo-fio',{x:a.x})
  const P=fu.uP.value,q=V(),fio=(s,saida)=>{const A=peitoA(),H=maoA(),B=peitoB();if(s<.16)return saida.lerpVectors(A,H,s/.16);const k=(s-.16)/.84;return saida.lerpVectors(H,B,k).add(q.set(0,Math.sin(k*Math.PI)*(.28+longe*.06)+.06*Math.sin(k*9-mov.tempo*2.4)*Math.sin(k*Math.PI),.1*Math.sin(k*7+mov.tempo*1.7)*Math.sin(k*Math.PI)))}
  const cor0=fu.uCor.value.clone(),g0=fu.uGrossa.value;fu.uGrossa.value=1.15;fu.uCor.value.setRGB(1,.68,.26)
  // Duas mãos feitas do próprio fio.
  const [m1,m2]=maos,M=new T.Matrix4(),e1=V(),e2=V(),e3=V(),maoNoFio=(m,s,sinal,agarra,f)=>{fio(limita(s,0,1),m.position);fio(limita(s+.02*sinal,0,1),e1);e2.copy(e1).sub(m.position).normalize();e3.set(0,0,1).applyQuaternion(olha).multiplyScalar(sinal);e3.addScaledVector(e2,-e3.dot(e2)).normalize();e1.crossVectors(e2,e3);M.makeBasis(e1,e2,e3);m.quaternion.setFromRotationMatrix(M);m.scale.setScalar(2.9);m.u.uAgarra.value=agarra;m.u.uForca.value=f}
  for(const m of [m1,m2]){m.visible=true;m.u.uCor.value.setRGB(1,.62,.2);m.u.uClaro.value.setRGB(1.15,1,.72);m.u.uLongo.value=3.2}
  const fv=vem.slice(0,4).map((t,i)=>ferida(t,i)),fo=vai.slice(0,4).map((t,i)=>ferida(t,4+i));for(const f of [...fv,...fo])f.u.uForca.value=0
  const T0=mov.tempo,agora=()=>vivo&&corpo.clipe==='amigo'?corpo.tempo:mov.tempo-T0,passa=(f,i,t,de,ate)=>{const k=curva.suave(trecho(t,1.62+i*.2,2.62+i*.2)),s=mistura(de,ate,k);fio(s,f.position).add(V(0,.1+.12*Math.sin(k*Math.PI),.12));f.quaternion.copy(olha);f.scale.setScalar(.58+.12*Math.sin(k*Math.PI));f.u.uForca.value=Math.min(1,trecho(t,1.42+i*.2,1.62+i*.2)*1);f.u.uSome.value=trecho(t,2.6+i*.2,2.86+i*.2);if(k>0&&k<1&&Math.random()<.6)part.emite(1,()=>({p:f.position.clone().add(naBola(.12)),v:naBola(.4),vida:sorteia(.3,.7),tam:sorteia(.012,.035),cor:forte(OURO,sorteia(.8,2)),tipo:BRILHO}))}
  await mov.anima(3900,()=>{
   const t=agora(),solta=trecho(t,3.05,3.6);for(let i=0;i<10;i++)fio(i/9,P[i]);fu.uCresce.value=curva.suave(trecho(t,.45,1.1));fu.uForca.value=.85*trecho(t,.4,.7)*(1-solta)*(1+.5*Math.exp(-(((t-1.42)/.12)**2)))
   const k1=curva.sai(trecho(t,.72,1.36)),k2=curva.sai(trecho(t,.82,1.36)),ag=liso(t,1.28,1.46),fm=trecho(t,.75,1)*(1-trecho(t,2.7,3.2));maoNoFio(m1,mistura(.18,.545,k1),1,ag*.8,fm);maoNoFio(m2,mistura(.98,.615,k2),-1,ag*.8,fm)
   if(vivo)contra(corpo,OURO,.42*trecho(t,.5,1.3)*(1-solta));lampA.poe(peitoA().add(V(0,.2,.5)),[1,.7,.3],2.8,.34*trecho(t,.5,1.2)*(1-solta));lampB.poe(peitoB().add(V(0,.4,.5)),[1,.7,.3],2.8,.34*trecho(t,1,1.4)*(1-solta))
   marca('aperta',1.4,t,()=>{const c=fio(.58,V());toca('amigo-aperta',{x:c.x});poePlano(elo,c.clone().add(V(0,0,.2)),2.6,[1,.7,.28]);mov.anima(900,k=>{elo.position.copy(fio(.58,V())).add(V(0,0,.2));elo.quaternion.copy(olha);elo.u.uK.value=k;elo.u.uForca.value=(1-k)**1.3}).then(()=>elo.visible=false);estilhaco(c,OURO,30,3,{g:-1.5,alto:1});amb.anel(mov,c.clone().setY(0),5,forte(OURO,.9),800);mov.sacode(.16)})
   marca('corre',1.6,t,()=>toca('amigo-passa',{x:(a.x+b.x)/2}))
   fv.forEach((f,i)=>passa(f,i,t,.97,.02));fo.forEach((f,i)=>passa(f,i,t,.03,.97))
   // A dor chega nele. O outro respira.
   marca('chega',2.62,t,()=>{if(fv.length){toca(corpo?.dados.voz?.dor||'dor',{x:a.x,v:.7});toca('coracao',{x:a.x,v:.8});aparece(vitima.u.uGolpe,.9,0,620,curva.sai);amb.clarao(mov,peitoA(),[1.3,.2,.12],3.4,560,.8);mov.sacode(.3);numero(mov,'+'+fv.length+' '+(new Set(vem).size>1?'fichas':vem[0]),alto(a,emPe()?1.75:1.98).add(V(-.1,0,.3)),vem[0]==='horror'?'#8fc8ff':'#ff7a60',.85)}
    if(fo.length)numero(mov,'−'+fo.length+' '+(new Set(vai).size>1?'fichas':vai[0]),alto(a,emPe()?1.42:1.62).add(V(-.1,0,.45)),'#ffe2a6',.85)
    toca('alivio',{x:b.x});corpoOutro?.reage('alivio');amb.clarao(mov,peitoB().add(V(0,.3,.3)),OURO,3.6,800,.8);amb.anel(mov,b,3.6,forte(OURO,.8),800);part.emite(36,()=>({p:alto(outro.pos,.1).add(V(sorteia(.7),0,sorteia(.7))),v:V(sorteia(.2),sorteia(.5,1.9),sorteia(.2)),vida:sorteia(.7,1.6),tam:sorteia(.014,.045),cor:forte(OURO,sorteia(.7,2.2)),tipo:BRILHO,turb:.35}));aoTrocar?.()})
  })
  fu.uForca.value=0;fu.uCresce.value=1;fu.uGrossa.value=g0;fu.uCor.value.copy(cor0);for(const m of [m1,m2]){m.visible=false;m.u.uLongo.value=2.4};for(const f of [...fv,...fo])f.visible=false;elo.visible=false;lampA.apaga();lampB.apaga();contra(corpo,OURO,0)
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);if(vivo){vira(corpo,vira0,700);mov.anima(700,k=>corpo.ergue=mistura(.18,ergue0,k),curva.suave)}
  await (fica?fica(900):mov.espera(400));vitima.u.uDestaque.value=outro.u.uDestaque.value=0;if(corpoOutro)corpoOutro.destaque=null
 }

 // ---------- A Voz do Mensageiro ----------
 // O fogo acorda no peito, o Mensageiro se ergue atrás dele e fala pela boca dele. Os dados sobem no fogo e caem outra vez.
 // valores e novos vêm prontos. Sem valores, só o corpo atua: no jogo, os dados são da interface.
 fx.vozDoMensageiro=async(carta,vitima,corpo,{valores=[2,1,5,3],novos=[6,3,5,5],aoPerder,aoRerrolar,camera:cam=true}={})=>{
  const vivo=!!corpo?.vivo&&!!corpo.tem('mensageiro'),eu=vitima.pos.clone(),x=eu.x,marca=agenda(),ergue0=corpo?.ergue||0,vira0=corpo?.vira||0,{fila,rola,conta,vira:viraDado,recolhe,sucessos,total,quina}=fx.pecas,comDados=!!rola&&!!valores
  vitima.u.uDestaque.value=1;const lado=x>1?-1:1,mesa=eu.clone().add(V(emPe()?1.1:1.75*lado,0,emPe()?1.2:.72)),fica=cam?mapa.olhar(eu.clone().add(V((comDados?.72:.1)*lado,0,.15)),[.1,2.7,6.9],[0,1.5,0],{ms:900,fov:38}):null
  aparece(amb.penumbra,amb.penumbra.value,.55,700,curva.suave);let ds=[]
  if(comDados){ds=await rola(valores,{de:alto(eu,.9).add(V(.3*lado,0,.4)),lugares:fila(valores.length,mesa,.56)});await conta(ds,[1,.72,.3]);await mov.espera(260)}
  const desfaz=carta?await conjura(carta,LIMAO):null;if(vivo){corpo.reage('mensageiro',{mesmo:true,passa:.2});mov.anima(600,k=>corpo.ergue=mistura(ergue0,.14,k),curva.suave)}
  aparece(amb.penumbra,amb.penumbra.value,.9,800,curva.suave);toca('voz-peito',{x})
  const lampP=amb.lampada(),lampM=amb.lampada(),co=()=>vivo?corpo.pingente():alto(eu,.4),T0=mov.tempo,agora=()=>vivo&&corpo.clipe==='mensageiro'?corpo.tempo:mov.tempo-T0,fr=ferida('horror',0);fr.u.uForca.value=0
  const s0=ds.map(d=>d.m.position.clone()),q0=ds.map(d=>d.m.quaternion.clone()),gq=new T.Quaternion(),eixo=ds.map(()=>naBola(1).normalize())
  // As fagulhas da floresta em chamas, sempre na diagonal, como na carta.
  const fagulhas=ritmo(20,()=>part.emite(2,()=>({p:eu.clone().add(V(sorteia(-3,3),sorteia(0,3),sorteia(-1.6,1.2))),v:V(sorteia(.8,2),-sorteia(.2,1),0),vida:sorteia(.5,1.2),tam:sorteia(.012,.03),cor:forte(BRASA,sorteia(.7,1.6)),tipo:FAISCA})))
  poePlano(peito,co(),.1,LIMAO,0);poePlano(mensageiro,eu,1,[.75,.62,.12],0);mensageiro.u.uFala.value=0;mensageiro.quaternion.set(0,0,0,1)
  await mov.anima(3750,()=>{
   const t=agora(),f=liso(t,.24,.85)*(1-liso(t,2.95,3.65)),fala=liso(t,1.3,1.6)*(1-liso(t,2.45,2.85)),pulsa=1+.12*Math.sin(t*17)*fala,c=co()
   peito.position.copy(c).add(V(0,.02,.12).applyQuaternion(olha));peito.quaternion.copy(olha);peito.scale.setScalar((.8+.4*fala)*pulsa*(.4+.6*f));peito.u.uForca.value=f*(.8-.15*fala)
   fagulhas();if(t>.3&&t<3.2)part.emite(1,()=>({p:c.clone().add(naBola(.18)),v:V(sorteia(.5),sorteia(.5,1.9),sorteia(.5)),vida:sorteia(.4,1.1),tam:sorteia(.012,.04),cor:forte(LIMAO,sorteia(.9,2.6)),tipo:BRILHO,turb:.6}))
   lampP.poe(c.clone().add(V(0,.05,.45)),[.8,1.1,.18],2.7,(.4+.35*fala)*f*pulsa);if(vivo){corpo.u.uContra.value.setRGB(.95,.62,.12).multiplyScalar(.5*f+.25*fala);corpo.u.uContraDir.value.set(-.5,.6,-.55).normalize()}
   // --- o Mensageiro
   const s=liso(t,.95,1.6)*(1-liso(t,2.8,3.4)),H=4.7;mensageiro.quaternion.copy(olha);mensageiro.scale.set(H*.667,H,1);mensageiro.position.copy(eu).add(V(0,mistura(1.2,H*.415,liso(t,.95,1.75)),0)).add(V(0,0,-1.5).applyQuaternion(olha));mensageiro.u.uForca.value=s;mensageiro.u.uFala.value=fala*(.6+.4*Math.sin(t*23));lampM.poe(alto(eu,3).add(V(0,0,-1)),[1.1,.8,.15],5,.3*s)
   if(!fx.calmo&&fala>.05){mov.tremor=Math.max(mov.tremor,.2*fala)}
   marca('horror',.62,t,()=>{toca('voz-horror',{x});numero(mov,'−1',alto(eu,emPe()?1.6:1.9).add(V(-.75*lado,0,.4)),'#7fc4ff',1.15);aoPerder?.();aparece(lente.uHorror,0,0,1);fr.position.copy(c)})
   if(t>.62&&t<1.35){const k=trecho(t,.62,1.35);fr.position.copy(c).add(V(-.42*lado*Math.sin(k*2.4),.15+.75*k,.35));fr.quaternion.copy(olha);fr.scale.setScalar(.6);fr.u.uForca.value=Math.min(1,k*5);fr.u.uSome.value=limita(k*1.8-.8);fr.u.uCor.value.setRGB(...LIMAO)}else fr.visible=t<.62
   marca('fala',1.32,t,()=>{toca('voz-fala',{x});choque(co(),.045,1300);amb.anel(mov,eu,8,forte(LIMAO,.9),1100);clareia(.05,[.8,1,.2],420)});marca('onda',1.9,t,()=>{amb.anel(mov,eu,9,forte(LIMAO,.7),1200);choque(co(),.03,1100)})
   // --- os dados: sobem, giram no fogo e caem
   if(ds.length){marca('sobem',1.36,t,()=>{toca('voz-dados',{x:mesa.x});for(const d of ds){d.u.uLuz.value.setRGB(...LIMAO)}})
    const k=curva.suave(trecho(t,1.36,1.9)),g=trecho(t,1.36,2.62);if(t>1.36&&t<2.62)ds.forEach((d,i)=>{const n=curva.entra(g);d.m.position.copy(s0[i]).lerp(mesa.clone().add(V(Math.cos(i*1.7+t*4)*.62,1.25,Math.sin(i*1.7+t*4)*.42)),k);d.m.quaternion.copy(q0[i]).premultiply(gq.setFromAxisAngle(eixo[i],(t-1.36)**2*9*k));d.u.uApaga.value=Math.min(d.u.uApaga.value,1-k);d.u.uAcende.value=.35+.5*k;if(Math.random()<.7)part.emite(1,()=>({p:d.m.position.clone().add(naBola(.18)),v:V(sorteia(.2),sorteia(.4,1.3),sorteia(.2)),vida:sorteia(.3,.7),tam:sorteia(.025,.07),cor:forte(LIMAO,sorteia(.6,1.6)),tipo:BRILHO,turb:.3}))})
    marca('caem',2.62,t,()=>ds.forEach((d,i)=>{d.u.uAcende.value=0;mov.espera(i*60).then(()=>viraDado(d,novos[i],{alto:.25,voltas:1,ms:430,fim:()=>poeira(d.p.clone().setY(0),.4,.4,8,[.16,.17,.08])}))}))}
   marca('volta',3.1,t,()=>toca(corpo?.dados.voz?.dor||'dor',{x,v:.35,vel:.85}))
  })
  peito.visible=mensageiro.visible=fr.visible=false;lampP.apaga();lampM.apaga();contra(corpo,OURO,0);aoRerrolar?.(novos)
  if(ds.length){await conta(ds,LIMAO);numero(mov,sucessos(total(ds)),mesa.clone().add(V(0,1.0,.1)),'#e6ff9a',1.15);await mov.espera(760);recolhe(ds)}
  aparece(amb.penumbra,amb.penumbra.value,0,900,curva.suave);if(vivo){mov.anima(700,k=>corpo.ergue=mistura(.14,ergue0,k),curva.suave);vira(corpo,vira0,400)}
  vitima.u.uDestaque.value=0;await Promise.all([fica?.(900),desfaz?.()])
 }
 return fx
}
