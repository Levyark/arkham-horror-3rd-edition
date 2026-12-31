// Objetos do Peter “Chaminé”: etiqueta de preço, dólar de prata, notas musicais, onda de som, marca de mordida,
// a estrada do Andarilho, o quarto do espelho e as pegadas dele e do Duque.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {dado} from './objetos4.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const tela=(w,h,fn)=>{const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d');c.lineCap=c.lineJoin='round';fn(c,w,h);const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.pinta=f=>{f(c,w,h);t.needsUpdate=true};return t}

export function criarObjetosPeter(cena,comum){
 const {uTempo}=comum,todos=[],plano=new T.PlaneGeometry(1,1),cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uni,vert,frag,ordem=22,extra={},pai=cena)=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(1,1,1)),...uni},vertexShader:vert,fragmentShader:frag,...soma,...extra}));m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;m.u=m.material.uniforms;pai.add(m);todos.push(m);return m}
 // Objeto sólido, com luz de vela fingida e os clarões da mesa.
 const vSol=`varying vec2 vUv;varying vec3 vN,vP,vL;void main(){vUv=uv;vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`
 const solido={transparent:false,depthWrite:true,blending:T.NormalBlending}

 // ---------- etiqueta de preço ----------
 // Papel pardo com furo e barbante. O preço é riscado a lápis vermelho e outro é escrito embaixo.
 const forma=new T.Shape();forma.moveTo(-.30,-.5);forma.lineTo(.30,-.5);forma.lineTo(.30,.30);forma.lineTo(.14,.5);forma.lineTo(-.14,.5);forma.lineTo(-.30,.30);forma.closePath();forma.holes.push(new T.Path().absarc(0,.385,.045,0,VOLTA,true))
 const gEtiqueta=new T.ExtrudeGeometry(forma,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.004,bevelSegments:2,curveSegments:18});gEtiqueta.translate(0,-.385,-.006)
 {const p=gEtiqueta.attributes.position,q=gEtiqueta.attributes.uv;for(let i=0;i<p.count;i++)q.setXY(i,p.getX(i)/.62+.5,(p.getY(i)+.885)/1.0)}
 const papel=(c,w,h)=>{const d=dado(9);c.fillStyle='#c79a5e';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.fillStyle=d()<.5?`rgba(90,54,20,${.05+.1*d()})`:`rgba(255,226,170,${.04+.09*d()})`;c.fillRect(d()*w,d()*h,1+d()*18,1+d()*1.6)}
  for(let i=0;i<5;i++){const x=d()*w,y=d()*h,r=20+70*d(),f=c.createRadialGradient(x,y,2,x,y,r);f.addColorStop(0,'rgba(80,44,12,.22)');f.addColorStop(1,'rgba(80,44,12,0)');c.fillStyle=f;c.fillRect(0,0,w,h)}
  c.strokeStyle='rgba(70,36,10,.75)';c.lineWidth=5;c.strokeRect(20,96,w-40,h-118);c.lineWidth=2;c.strokeRect(28,104,w-56,h-134);c.strokeStyle='rgba(120,30,16,.9)';c.lineWidth=13;c.beginPath();c.arc(w/2,h*.115,30,0,7);c.stroke()}
 const risco=(c,x0,y0,x1,y1,k,cor,l)=>{const d=dado(31);c.strokeStyle=cor;for(let j=0;j<3;j++){c.lineWidth=l*(.5+.5*d());c.globalAlpha=.75;c.beginPath();const n=14;for(let i=0;i<=n*k;i++){const q=i/n,x=x0+(x1-x0)*q,y=y0+(y1-y0)*q+(d()-.5)*7+j*3;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}c.globalAlpha=1}
 function etiqueta(){
  const t=tela(320,512,papel),g=new T.Group(),m=cria(gEtiqueta,{uTex:u(t)},vSol,`uniform sampler2D uTex;varying vec3 vN,vP;${cabeca}void main(){vec3 n=normalize(vN),W=normalize(cameraPosition-vP);if(dot(n,W)<0.)n=-n;vec3 c=texture2D(uTex,vUv).rgb;float l=.42+.55*max(dot(n,normalize(vec3(-.3,.8,.55))),0.)+.25*max(dot(n,W),0.);gl_FragColor=vec4(c*l*uForca+uCor*.0,1.);${saida}}`,24,solido,g)
  const fio=new T.CatmullRomCurve3([V(0,-.0,.012),V(.05,.12,.02),V(.0,.30,-.02),V(-.045,.12,-.012),V(0,0,-.012)]),b=cria(new T.TubeGeometry(fio,30,.009,6),{},vSol,`varying vec3 vN,vP;${cabeca}void main(){float a=.5+.5*sin(vUv.x*160.+vUv.y*6.283);gl_FragColor=vec4(vec3(.62,.46,.26)*(.45+.55*a)*uForca,1.);${saida}}`,24,solido,g)
  g.visible=false;m.visible=b.visible=true;m.u.uForca.value=b.u.uForca.value=1;cena.add(g)
  let estado=''
  // valores: o preço de agora, o anterior e quanto do risco já passou.
  return {g,luz(v){m.u.uForca.value=b.u.uForca.value=v},escreve(valores,k=1,selo=0){
   const nova=valores.join('|')+k.toFixed(2)+selo.toFixed(2);if(nova===estado)return;estado=nova
   t.pinta((c,w,h)=>{papel(c,w,h);c.textAlign='center';c.textBaseline='middle';const n=valores.length
    valores.forEach((v,i)=>{const ult=i===n-1,y=n===1?h*.60:h*(.36+.21*i)*1.02,s=n===1?168:ult?128:104;c.fillStyle='#2a1408';c.font=`700 ${s}px Georgia,serif`;if(ult&&n>1){c.save();c.beginPath();c.rect(0,0,w*(.2+.8*Math.max(0,k*2-1)),h);c.clip()}c.fillText(v,w/2,y);if(ult&&n>1)c.restore();if(!ult)risco(c,w*.16,y+22,w*.86,y-20,i===n-2?Math.min(1,k*2):1,'#c31c10',11)})
    if(selo>0){c.save();c.translate(w/2,h*.80);c.rotate(-.16);c.scale(2-selo,2-selo);c.globalAlpha=Math.min(1,selo*1.2);c.strokeStyle=c.fillStyle='#b3140c';c.lineWidth=11;c.strokeRect(-142,-50,284,100);c.font='900 70px Georgia,serif';c.fillText('GRÁTIS',0,5);c.restore()}})}}
 }
 const etiquetas=[etiqueta()]

 // ---------- dólar de prata ----------
 const cunho=lado=>tela(512,512,(c,w)=>{const r=w/2,d=dado(4);c.fillStyle='#777';c.fillRect(0,0,w,w);c.translate(r,r);c.fillStyle='#d8d8d8';c.lineWidth=16;c.strokeStyle='#e8e8e8';c.beginPath();c.arc(0,0,r-14,0,7);c.stroke();for(let i=0;i<60;i++){c.save();c.rotate(i/60*VOLTA);c.beginPath();c.arc(0,-r+42,5,0,7);c.fill();c.restore()}
  c.font='700 46px Georgia,serif';c.textAlign='center';const escreve=(s,R,a0,p)=>[...s].forEach((l,i)=>{c.save();c.rotate(a0+i*p);c.fillText(l,0,-R);c.restore()})
  if(lado){escreve('UM DÓLAR',r-98,-.75,.21);c.font='700 190px Georgia,serif';c.fillText('$',0,66)}else{escreve('LIBERDADE',r-98,-.84,.21);c.beginPath();for(let i=0;i<10;i++){const a=i/10*VOLTA-Math.PI/2,R=i%2?46:118;c[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R+12)}c.closePath();c.fill();c.fillStyle='#888';c.beginPath();c.arc(0,12,30,0,7);c.fill();c.fillStyle='#d8d8d8';escreve('1926',r-60,Math.PI-.24,.16)}
  for(let i=0;i<70;i++){c.strokeStyle=`rgba(40,40,40,${.1+.25*d()})`;c.lineWidth=1;const a=d()*7,b=d()*r;c.beginPath();c.moveTo(Math.cos(a)*b,Math.sin(a)*b);c.lineTo(Math.cos(a)*b+(d()-.5)*60,Math.sin(a)*b+(d()-.5)*60);c.stroke()}})
 const c0=cunho(0),c1=cunho(1);c0.colorSpace=c1.colorSpace=T.NoColorSpace
 const gMoeda=new T.CylinderGeometry(1,1,.14,64,1),moeda=cria(gMoeda,{uA:u(c0),uB:u(c1)},vSol,`uniform sampler2D uA,uB;varying vec3 vN,vP,vL;${cabeca}
 void main(){vec3 n=normalize(vN),W=normalize(cameraPosition-vP);float face=step(.069,abs(vL.y));vec2 q=vL.xz*.5+.5;if(vL.y>0.)q.y=1.-q.y;
  if(face>.5){float h=vL.y>0.?texture2D(uA,q).r:texture2D(uB,q).r;vec2 e=vec2(dFdx(h),dFdy(h));vec3 px=dFdx(vP),py=dFdy(vP);n=normalize(n-(e.x*normalize(px)+e.y*normalize(py))*1.1);}else n=normalize(n*(1.)+.35*sin(atan(vL.z,vL.x)*120.)*normalize(cross(n,vec3(0.,1.,.01))));
  vec3 R=reflect(-W,n);float s=.5+.5*R.y,f=pow(max(dot(R,normalize(vec3(-.4,.75,.5))),0.),18.),g=pow(max(dot(R,normalize(vec3(.6,.3,.7))),0.),9.);vec3 c=mix(vec3(.07,.065,.075),vec3(.62,.63,.68),smoothstep(.1,.95,s))+vec3(1.6,1.45,1.15)*f+vec3(.5,.42,.3)*g;gl_FragColor=vec4(c*uForca,1.);${saida}}`,24,solido)

 // ---------- notas musicais ----------
 const elipse=(x,y)=>{const s=new T.Shape();for(let i=0;i<=20;i++){const a=i/20*VOLTA,p=[Math.cos(a)*.135,Math.sin(a)*.095],r=.38,q=[p[0]*Math.cos(r)-p[1]*Math.sin(r)+x,p[0]*Math.sin(r)+p[1]*Math.cos(r)+y];i?s.lineTo(...q):s.moveTo(...q)}return s}
 const barra=(x0,y0,x1,y1)=>{const s=new T.Shape();s.moveTo(x0,y0);s.lineTo(x1,y0);s.lineTo(x1,y1);s.lineTo(x0,y1);s.closePath();return s}
 const poli=l=>{const s=new T.Shape();l.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return s}
 const bandeira=(()=>{const s=new T.Shape();s.moveTo(.115,.62);s.bezierCurveTo(.13,.46,.34,.40,.30,.12);s.bezierCurveTo(.30,.30,.20,.34,.115,.36);s.closePath();return s})()
 const desenhos=[[elipse(0,0),barra(.095,.02,.125,.62)],[elipse(0,0),barra(.095,.02,.125,.64),bandeira],[elipse(-.2,0),elipse(.2,.06),barra(-.105,.02,-.075,.56),barra(.295,.08,.325,.62),poli([[-.105,.46],[.325,.52],[.325,.64],[-.105,.58]])]]
 const gNotas=desenhos.map(l=>new T.ExtrudeGeometry(l,{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.014,bevelSegments:2,curveSegments:14}).translate(-.05,-.28,-.025))
 const notas=Array.from({length:27},(_,i)=>cria(gNotas[i%3],{},vSol,`varying vec3 vN,vP;${cabeca}void main(){vec3 n=normalize(vN),W=normalize(cameraPosition-vP);float f=pow(1.-abs(dot(n,W)),2.),l=max(dot(n,normalize(vec3(-.3,.8,.5))),0.);gl_FragColor=vec4((uCor*(.34+.5*l+1.1*f)+vec3(1.)*pow(l,14.)*.5)*uForca,.85*uForca);${saida}}`,25,{side:T.FrontSide,depthWrite:false}))

 // ---------- onda de som ----------
 // Um disco no chão: seis cordas em roda que vibram quando a frente da onda passa.
 const onda=()=>cria(plano,{uK:u(0),uVib:u(1)},vertPlano,`uniform float uK,uVib;${cabeca}
 void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),s=0.;for(int i=0;i<6;i++){float f=float(i),r0=uK*(1.02-.085*f),am=.017*uVib*(1.-uK*.6)*sin(a*(7.+f*3.)+uTempo*(26.+f*7.)+f)*sin(a*3.+f*1.7),d=abs(r-r0-am);s+=(exp(-d*(150.-60.*uK))*(1.2-.12*f)+.10*exp(-d*22.))*step(.02,r0);}
  float poe=nuvem(p*9.+uTempo*.3)*smoothstep(uK,uK*.55,r)*smoothstep(uK*.3,uK*.8,r)*.35;s=(s+poe)*(1.-smoothstep(.86,1.,r))*smoothstep(.0,.16,uK)*(1.-.75*exp(-r*r*60.));gl_FragColor=vec4((uCor*s+vec3(1.)*s*s*.12)*uForca,0.);${saida}}`,18)
 const ondas=[onda(),onda(),onda(),onda()]

 // ---------- mordida ----------
 // Dois arcos de dentes que se fecham e deixam os furos abertos.
 const mordida=cria(plano,{uFecha:u(0),uAberta:u(0)},vertPlano,`uniform float uFecha,uAberta;${cabeca}
 float dente(vec2 p,float l,float h){p.y/=h;float w=l*(1.-clamp(p.y,0.,1.));return smoothstep(.012,-.004,abs(p.x)-w)*step(0.,p.y)*step(p.y,1.);}
 void main(){vec2 p=(vUv-.5)*2.;float s=0.,b=0.,ab=mix(.62,.07,uFecha);for(int j=0;j<2;j++){float sj=j==0?1.:-1.;for(int i=0;i<8;i++){float t=(float(i)-3.5)/3.5,g=(i==1||i==6)?1.75:(i==0||i==7)?.8:1.;vec2 q=p-vec2(t*.62,sj*(ab+.16-.20*t*t));q.y*=-sj;float d=dente(q+vec2(0.,.0),.060*(.7+.3*g),.20*g);s=max(s,d*(.55+.45*smoothstep(-.05,.05,q.x)));
   vec2 f=p-vec2(t*.60,sj*(.10+.12*(1.-t*t)));f+=.03*(vec2(ruido(p*22.),ruido(p*22.+7.))-.5);b=max(b,smoothstep(.075*g,.0,length(f*vec2(1.5,.8))));}}
  vec3 c=vec3(1.9,1.75,1.5)*s*(1.-uAberta);float A=s*(1.-uAberta);c+=vec3(.55,.012,.01)*b*uAberta+uCor*pow(b,3.)*.6*uAberta;A=max(A,b*uAberta*.9);gl_FragColor=vec4(c*uForca,A*uForca);${saida}}`,26)

 // ---------- pegadas ----------
 // Botas dele e patas do Duque, que acendem em ordem ao longo do caminho. uv: um desenho por peça.
 const marcas=tela(512,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff';c.save();c.translate(128,128);c.beginPath();c.ellipse(0,-42,36,62,0,0,7);c.fill();c.beginPath();c.roundRect(-27,40,54,58,[8,8,24,24]);c.fill();c.globalCompositeOperation='destination-out';for(let i=0;i<6;i++)c.fillRect(-34,-88+i*17,68,4);c.restore();c.save();c.translate(384,140);c.beginPath();c.moveTo(0,-8);c.bezierCurveTo(34,-8,58,36,42,56);c.bezierCurveTo(26,72,14,54,0,54);c.bezierCurveTo(-14,54,-26,72,-42,56);c.bezierCurveTo(-58,36,-34,-8,0,-8);c.fill();for(const [x,y,a] of [[-60,-8,-.5],[-24,-52,-.15],[24,-52,.15],[60,-8,.5]]){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.ellipse(0,0,17,27,0,0,7);c.fill();c.beginPath();c.moveTo(-5,-32);c.lineTo(0,-48);c.lineTo(5,-32);c.fill();c.restore()}c.restore()})
 const NP=64,gPe=new T.InstancedBufferGeometry();gPe.index=plano.index;gPe.setAttribute('position',plano.attributes.position);gPe.setAttribute('uv',plano.attributes.uv);const aPe=new T.InstancedBufferAttribute(new Float32Array(NP*4),4),aQual=new T.InstancedBufferAttribute(new Float32Array(NP*2),2);gPe.setAttribute('aPe',aPe);gPe.setAttribute('aQual',aQual);gPe.instanceCount=NP
 const pegadas=cria(gPe,{uTex:u(marcas),uK:u(0),uSome:u(0),uTam:u(1)},`attribute vec4 aPe;attribute vec2 aQual;uniform float uK,uSome,uTam;varying vec2 vUv,vQ;varying float vA;void main(){vUv=uv;vQ=vec2((uv.x+aQual.x)*.5,uv.y);float t=aQual.y,n=clamp((uK-t)*9.,0.,1.);vA=n*(1.-smoothstep(t,t+.15,uSome*1.15))*(1.+2.*(1.-clamp((uK-t)*4.,0.,1.)));vec2 p=position.xy*(aQual.x>.5?vec2(.17,.17):vec2(.26,.26))*uTam*aPe.w;float c=cos(aPe.z),s=sin(aPe.z);vec3 q=vec3(aPe.x+p.x*c+p.y*s,.036,aPe.y-p.x*s*-1.-p.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,`uniform sampler2D uTex;uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv,vQ;varying float vA;void main(){float a=texture2D(uTex,vQ).a,h=texture2D(uTex,vQ,3.5).a*smoothstep(1.,.55,length(vUv*2.-1.));gl_FragColor=vec4(uCor*(a*.9+h*.5)*vA*uForca,a*vA*.25*uForca);${saida}}`,17)
 // caminho: pontos no chão. As pegadas dele vão em par; as do Duque, em quatro, ao lado.
 pegadas.traca=pontos=>{const via=new T.CatmullRomCurve3(pontos.map(p=>V(p.x,0,p.z))),L=via.getLength(),a=V(),t=V();let n=0;const poe=(s,lado,qual,e=1)=>{if(n>=NP||s>L)return;via.getPointAt(s/L,a);via.getTangentAt(s/L,t);const r=Math.atan2(t.x,t.z);aPe.setXYZW(n,a.x+t.z*lado,a.z-t.x*lado,Math.PI+r,e);aQual.setXY(n,qual,s/L*.86);n++}
  for(let i=0;i*.36<L&&i<22;i++)poe(.15+i*.36,(i%2?1:-1)*.11,0);for(let i=0;i*.22<L&&i<40;i++)poe(.10+i*.22,.48+(i%2?1:-1)*.07,1);for(;n<NP;n++)aPe.setXYZW(n,0,-99,0,0);aPe.needsUpdate=aQual.needsUpdate=true}

 // ---------- a estrada do Andarilho ----------
 // Em metros do modelo. Ele anda no lugar e a estrada corre por baixo (uAnda). O sol está à frente, em +z.
 const estrada=new T.Group();estrada.visible=false;cena.add(estrada)
 const uE={uAnda:u(0),uS:u(1),uSombra:u(1),uO:u(new T.Vector3())},PASSO=52,ATRAS=9
 const SOL='normalize(vec3(-.13,.085,1.))',mundo=`uniform float uAnda;const vec3 SOL=${SOL};
 float curva(float z){return z>0.?.0042*z*z-.00004*z*z*z:0.;}
 float alto(vec2 p){float x=p.x-curva(p.y),a=abs(x),z=p.y+uAnda;float b=smoothstep(1.45,3.6,a);return b*(.20+.34*nuvem(vec2(p.x*.22,z*.16)))+.05*(ruido(vec2(x*2.2,z*1.7))-.5)-.045*(exp(-pow((a-.72)*5.5,2.)))*(1.-b)+.9*smoothstep(7.,17.,a);}
 vec3 ceu(vec3 d){float y=max(d.y,0.),s=max(dot(d,SOL),0.);vec3 c=mix(vec3(1.12,.70,.30),vec3(.62,.62,.46),smoothstep(0.,.20,y));c=mix(c,vec3(.24,.40,.46),smoothstep(.14,.62,y));c+=vec3(1.5,.62,.16)*pow(s,26.)*.85+vec3(.62,.24,.08)*pow(s,5.)*.40;
  vec2 q=d.xz/(d.y+.16);float n=nuvem(q*1.15+vec2(uTempo*.012,3.)),m=nuvem(q*2.6+n*1.3+7.),f=smoothstep(.47,.74,n*.72+m*.36)*smoothstep(.015,.14,y);vec3 nu=mix(vec3(.46,.30,.42),vec3(1.35,.72,.44),smoothstep(.35,.95,s*.75+m*.45));return mix(c,nu,f*.82);}
 vec3 serra(vec3 d,vec3 c){vec2 a=normalize(d.xz);float h=.052+.050*nuvem(a*3.1+4.)+.035*smoothstep(.0,.5,a.x)*nuvem(a*7.+9.),h2=.022+.045*nuvem(a*6.+vec2(9.,5.));c=mix(c,vec3(.40,.30,.47)+vec3(.5,.24,.08)*pow(max(dot(d,SOL),0.),8.)*.4,smoothstep(h+.004,h-.002,d.y));return mix(c,vec3(.17,.19,.25)+vec3(.30,.16,.05)*pow(max(dot(d,SOL),0.),6.)*.5,smoothstep(h2+.003,h2-.002,d.y));}
 vec3 longe(vec3 c,vec3 p,vec3 olho){float d=length(p-olho);vec3 h=mix(vec3(.62,.44,.36),vec3(1.05,.62,.28),pow(max(dot(normalize(p-olho),SOL),0.),5.));return mix(c,h,1.-exp(-pow(max(d-7.,0.)*.027,1.35)));}`
 const cabE=`uniform float uTempo;${ruido}${mundo}`,opaco={transparent:false,depthWrite:true,blending:T.NormalBlending}
 const daEstrada=(geo,mais,vs,fs,ordem,op={})=>{const m=cria(geo,{...uE,...mais},vs,fs,ordem,{...opaco,...op},estrada);m.visible=true;return m}
 const olho='(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz'
 daEstrada(new T.SphereGeometry(70,40,24),{},`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}`,`${cabE}varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=serra(d,ceu(d));float r=length(d.xy/d.z-SOL.xy/SOL.z);if(d.z>0.)c+=vec3(3.2,1.9,.8)*smoothstep(.040,.030,r)*step(.03,d.y);gl_FragColor=vec4(c,1.);${saida}}`,-9,{side:T.BackSide,depthWrite:false})
 // Chão: terra batida com trilhos e poças que espelham o céu, e o capim dos lados.
 const gChao=new T.PlaneGeometry(44,PASSO+ATRAS,110,150).rotateX(-Math.PI/2).translate(0,0,(PASSO-ATRAS)/2)
 daEstrada(gChao,{},`uniform float uTempo;${ruido}${mundo}varying vec3 vP,vO;void main(){vec3 p=position;p.y=alto(p.xz);vP=p;vO=${olho};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`uniform float uSombra;${cabE}varying vec3 vP,vO;
 void main(){float x=vP.x-curva(vP.z),a=abs(x),z=vP.z+uAnda;vec2 q=vec2(x,z);float n=nuvem(q*1.3),g=nuvem(q*6.),f=ruido(q*31.),borda=smoothstep(1.25,1.95,a+.75*(n-.5));
  float hx=nuvem(q*4.+vec2(.06,0.))-nuvem(q*4.-vec2(.06,0.)),hz=nuvem(q*4.+vec2(0.,.06))-nuvem(q*4.-vec2(0.,.06));vec3 N=normalize(vec3(-hx*2.4,1.,-hz*2.4));float luz=max(dot(N,SOL),0.)*2.4+.30;
  vec3 terra=mix(vec3(.17,.105,.105),vec3(.36,.215,.165),g)*(.72+.55*n)+.06*(f-.5);terra*=1.-.35*exp(-pow((a-.72)*4.5,2.));vec3 c=terra*(vec3(.62,.55,.78)+vec3(1.5,.86,.42)*luz*.62);
  vec3 cap=mix(vec3(.06,.10,.045),vec3(.27,.27,.075),nuvem(q*2.1+4.))*(.62+.9*g);cap*=vec3(.72,.80,.86)+vec3(1.5,.95,.34)*luz*.55;c=mix(c,cap,borda);
  // Poças: nos trilhos e nas baixadas.
  float poca=smoothstep(.575,.625,nuvem(vec2(x*.95+3.,z*.36))+.10*exp(-pow((a-.72)*4.,2.))-.32*smoothstep(1.,1.7,a));vec3 W=normalize(vO-vP),R=reflect(-W,normalize(vec3(.05*(ruido(q*7.+uTempo*.5)-.5),1.,.05*(ruido(q*7.-uTempo*.4+5.)-.5))));R.y=abs(R.y);vec3 ag=serra(R,ceu(R))*(.22+.62*pow(1.-max(W.y,0.),3.));c=mix(c*mix(1.,.55,smoothstep(.50,.58,nuvem(vec2(x*.95+3.,z*.36)))*(1.-borda)),ag,poca*(1.-borda)*.92);
  // Sombras compridas dos dois, para trás, porque o sol está à frente.
  vec2 s=vP.xz;float comp=smoothstep(-4.6,-.1,s.y)*step(s.y,.12);float so=smoothstep(.24-.02*s.y,.10-.02*s.y,abs(s.x-.13*s.y+.02*sin(s.y*3.)))*comp+smoothstep(.16,.05,abs(s.x-.56-.13*s.y))*smoothstep(-2.4,-.0,s.y)*step(s.y,.42);c*=1.-.62*min(so,1.)*uSombra*(1.-poca*.5);
  gl_FragColor=vec4(longe(c,vP,vO),1.);${saida}}`,-8)
 // Capim em tufos.
 const d=dado(77),NC=4200,lam=new T.BufferGeometry();lam.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.32,.55,0,.32,.55,0,0,1,0],3));lam.setIndex([0,1,2,1,3,2,2,3,4])
 const gCap=new T.InstancedBufferGeometry();gCap.index=lam.index;gCap.setAttribute('position',lam.attributes.position);const aC=new Float32Array(NC*4),aT=new Float32Array(NC*4);for(let i=0;i<NC;i++){const l=d()<.5?-1:1,r=1.5+Math.pow(d(),1.7)*9;aC.set([l*r,d()*(PASSO+ATRAS),d()*VOLTA,d()],i*4);aT.set([.018+.022*d(),.16+.34*d()*Math.min(1,(r-1.2)/1.6),(d()-.5)*.7,d()],i*4)}gCap.setAttribute('aC',new T.InstancedBufferAttribute(aC,4));gCap.setAttribute('aT',new T.InstancedBufferAttribute(aT,4));gCap.instanceCount=NC
 daEstrada(gCap,{},`uniform float uTempo;attribute vec4 aC,aT;${ruido}${mundo}varying vec3 vP,vO,vC;void main(){float z=mod(aC.y-uAnda,${(PASSO+ATRAS).toFixed(1)})-${ATRAS.toFixed(1)},x=aC.x+curva(z);vec3 p=vec3(x,alto(vec2(x,z)),z);float y=position.y,ve=sin(uTempo*1.7+x*.8+(z+uAnda)*.6)*.10+aT.z;vec2 r=vec2(cos(aC.z),sin(aC.z));p.xz+=r*position.x*aT.x+vec2(.25,1.)*ve*y*y*aT.y;p.y+=y*aT.y;vP=p;vO=${olho};vC=mix(vec3(.05,.085,.035),mix(vec3(.42,.40,.10),vec3(.66,.42,.12),aT.w),y*y)*(.7+.5*aC.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`${cabE}varying vec3 vP,vO,vC;void main(){float s=pow(max(dot(normalize(vP-vO),SOL),0.),3.);gl_FragColor=vec4(longe(vC*(vec3(.8)+vec3(1.9,1.05,.34)*s),vP,vO),1.);${saida}}`,-7,{side:T.DoubleSide})
 // Árvores: tronco torto e copa de pinceladas.
 const ARV=Array.from({length:17},(_,i)=>({z:(i+.35*d())*(PASSO+ATRAS)/17,x:(i%2?1:-1)*(4.1+4.4*d()*d()+(i%5===0?-.35:0)),h:3.4+2.9*d(),g:d()})),PIN=96
 const gCopa=new T.InstancedBufferGeometry();gCopa.index=plano.index;gCopa.setAttribute('position',plano.attributes.position);gCopa.setAttribute('uv',plano.attributes.uv);const aB=[],aL=[];for(const a of ARV)for(let i=0;i<PIN;i++){const q=d()*VOLTA,w=Math.acos(2*d()-1),r=Math.cbrt(.25+.75*d()),y=Math.cos(w)*r;aB.push(a.x,a.z,a.h,a.g);aL.push(Math.sin(w)*Math.cos(q)*r*a.h*.33*(1-.25*y),a.h*(.72+.33*y),Math.sin(w)*Math.sin(q)*r*a.h*.33,d())}
 gCopa.setAttribute('aB',new T.InstancedBufferAttribute(new Float32Array(aB),4));gCopa.setAttribute('aL',new T.InstancedBufferAttribute(new Float32Array(aL),4));gCopa.instanceCount=ARV.length*PIN
 const faixa=`float z=mod(aB.y-uAnda,${(PASSO+ATRAS).toFixed(1)})-${ATRAS.toFixed(1)},x=aB.x+curva(z);`
 daEstrada(gCopa,{},`uniform float uTempo;attribute vec4 aB,aL;${ruido}${mundo}varying vec3 vP,vO;varying vec2 vUv;varying vec3 vK;void main(){vUv=uv;${faixa}vec3 c=vec3(x,alto(vec2(x,z)),z)+aL.xyz;c.x+=.05*sin(uTempo*1.1+aL.w*9.+x)*aL.y*.3;float t=aB.z*(.15+.10*aL.w);vec4 v=modelViewMatrix*vec4(c,1.);float a=aL.w*6.3,e=length(modelMatrix[0].xyz);vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*vec2(1.25,.9);v.xy+=q*t*e;vP=c;vO=${olho};vK=vec3(aL.w,aL.y/aB.z,dot(normalize(aL.xyz-vec3(0.,aB.z*.7,0.)),SOL));gl_Position=projectionMatrix*v;}`,`${cabE}varying vec3 vP,vO,vK;varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.;float n=nuvem(vUv*5.+vK.x*40.),l=ruido(vUv*vec2(24.,15.)+vK.x*70.);if(length(p)*.72+.75*(n-.45)+.35*(l-.5)>.62)discard;float s=pow(max(dot(normalize(vP-vO),SOL),0.),3.);vec3 c=mix(vec3(.022,.050,.040),vec3(.10,.135,.045),n)+vec3(.62,.40,.08)*smoothstep(.15,.95,vK.z*.75+.55*(l-.35))*(.20+.95*s)+vec3(.9,.46,.10)*pow(l,5.)*s*.8;gl_FragColor=vec4(longe(c,vP,vO),1.);${saida}}`,-6,{side:T.DoubleSide})
 const gTr=new T.InstancedBufferGeometry(),cil=new T.CylinderGeometry(.045,.085,1,9,8).translate(0,.5,0);gTr.index=cil.index;gTr.setAttribute('position',cil.attributes.position);gTr.setAttribute('normal',cil.attributes.normal);const aTr=[],aG=[];for(const a of ARV)for(let i=0;i<5;i++){aTr.push(a.x,a.z,a.h,a.g);aG.push(i?.42:.78,i*1.31+a.g*6,i?.75+.5*d():.07,i?.34+.08*i:0)}
 gTr.setAttribute('aB',new T.InstancedBufferAttribute(new Float32Array(aTr),4));gTr.setAttribute('aG',new T.InstancedBufferAttribute(new Float32Array(aG),4));gTr.instanceCount=ARV.length*5
 daEstrada(gTr,{},`uniform float uTempo;attribute vec4 aB,aG;${ruido}${mundo}varying vec3 vP,vO,vN;void main(){${faixa}vec3 p=position*vec3(aB.z*.9,aB.z*aG.x,aB.z*.9);if(aG.w>0.)p.xz*=.42;float c=cos(aG.z),s=sin(aG.z);p.xy=mat2(c,s,-s,c)*p.xy;float g=cos(aG.y),h=sin(aG.y);p.xz=mat2(g,h,-h,g)*p.xz;p.y+=aB.z*aG.w;p.x+=.10*sin(p.y*1.4+aB.w*9.);p+=vec3(x,alto(vec2(x,z))-.12,z);vP=p;vN=normal;vO=${olho};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`${cabE}varying vec3 vP,vO,vN;void main(){float n=nuvem(vec2(atan(vN.z,vN.x)*4.,vP.y*2.4)),s=pow(max(dot(normalize(vP-vO),SOL),0.),2.);vec3 c=mix(vec3(.030,.022,.026),vec3(.115,.075,.060),n)+vec3(.85,.42,.12)*pow(1.-abs(dot(normalize(vN),normalize(vO-vP))),2.)*s*.7;gl_FragColor=vec4(longe(c,vP,vO),1.);${saida}}`,-6.5)
 // A placa na beira da estrada, com o nome do lugar para onde ele vai.
 const placa=new T.Group();estrada.add(placa);const tPl=tela(1024,256,()=>{}),veio=`${cabE}uniform sampler2D uTex;uniform float uTab;varying vec3 vN,vP,vL,vO;varying vec2 vUv;void main(){vec3 n=normalize(vN);float v=nuvem(vec2(vL.x*(uTab>.5?2.:26.)+3.,vL.y*(uTab>.5?30.:2.))),r=max(dot(n,normalize(vec3(.2,.6,-.75))),0.);vec3 c=mix(vec3(.10,.070,.055),vec3(.30,.215,.155),v)*(vec3(.75,.68,.80)*(.55+.7*r)+vec3(1.4,.8,.35)*max(dot(n,SOL),0.));if(uTab>.5&&n.z<-.6){float t=texture2D(uTex,vec2(1.-vUv.x,vUv.y)).r;c=mix(c,vec3(.92,.80,.55)*(.72+.35*v),t*(.70+.45*v));}gl_FragColor=vec4(longe(c,vP,vO),1.);${saida}}`,vPl=`varying vec3 vN,vP,vL,vO;varying vec2 vUv;uniform mat4 uInv;void main(){vUv=uv;vL=position;vN=normalize(mat3(modelMatrix)*normal);vP=(uInv*modelMatrix*vec4(position,1.)).xyz;vO=(uInv*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,uInv=u(new T.Matrix4())
 const tabua=new T.Shape([[-.72,-.15],[.60,-.17],[.84,.0],[.60,.17],[-.70,.155],[-.735,.05]].map(p=>new T.Vector2(...p))),gT=new T.ExtrudeGeometry(tabua,{depth:.035,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});{const p=gT.attributes.position,q=gT.attributes.uv;for(let i=0;i<p.count;i++)q.setXY(i,p.getX(i)/1.6+.5,p.getY(i)/.4+.5)}
 for(const [g,tb,p,r] of [[new T.CylinderGeometry(.045,.055,1.75,10),0,[0,.80,0],[0,0,.03]],[gT,1,[.02,1.36,-.075],[0,0,.045]]]){const m=cria(g,{...uE,uInv,uTex:u(tPl),uTab:u(tb)},vPl,veio,-5,opaco,placa);m.visible=true;m.position.set(...p);m.rotation.set(...r)}
 Object.assign(estrada,{uE,placa,nome(s){tPl.pinta((c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';let t=108;do c.font=`700 ${t}px Georgia,serif`;while(c.measureText(s).width>w*.80&&(t-=6)>30);c.fillText(s,w*.47,h*.52);const q=dado(8);c.globalCompositeOperation='destination-out';for(let i=0;i<90;i++){c.globalAlpha=.6;c.fillRect(q()*w,q()*h,6+40*q(),1+2*q())}c.globalAlpha=1;c.globalCompositeOperation='source-over'})},
  poe(p,s){estrada.position.copy(p);estrada.scale.setScalar(s);estrada.updateMatrixWorld(true);uInv.value.copy(estrada.matrixWorld).invert()}})

 // ---------- o quarto do espelho ----------
 // O que o espelho mostra atrás dele: parede verde manchada, a luz da janela e a porta entreaberta.
 const quarto=cria(plano,{uMedo:u(0)},vertPlano,`uniform float uMedo;${cabeca}void main(){vec2 p=(vUv-.5)*vec2(2.6,1.45),q=p*3.;float n=nuvem(q*vec2(1.,.55)+2.),m=nuvem(q*4.+n*2.);vec3 c=mix(vec3(.040,.052,.034),vec3(.115,.120,.070),n)*(.75+.5*m);c*=1.-.5*smoothstep(.60,.72,nuvem(vec2(q.x*2.6,q.y*.30+6.)));
  // janela: quatro vidros de luz fria no alto, à esquerda, e a réstia na parede
  vec2 j=p-vec2(-.66,.16);j.x+=j.y*.10;vec2 a=abs(j)-vec2(.20,.30);float v=smoothstep(.012,-.004,max(a.x,a.y))*smoothstep(.008,.016,abs(j.x))*smoothstep(.008,.016,abs(j.y+.03));c=mix(c,vec3(.42,.47,.36)*(.7+.5*nuvem(q*1.5+uTempo*.05)),v);c+=vec3(.16,.17,.10)*exp(-length(j*vec2(1.,.8))*2.6);
  // porta com um vão escuro à direita
  float d=p.x-.62;float vao=smoothstep(-.01,.0,d)*smoothstep(.20,.19,d)*smoothstep(.50,.49,p.y);c*=mix(1.,.10,vao);c+=vec3(.10,.085,.05)*smoothstep(.02,.0,abs(d-.21))*step(p.y,.50);
  // com o medo, o vão cresce e algo respira lá dentro
  float s=nuvem(vec2(p.x*3.,p.y*2.-uTempo*.4)+3.);c*=1.-uMedo*.75*smoothstep(1.25,.25,length(p-vec2(.70,-.05))*1.1+.8*(s-.5));vec2 o=p-vec2(.715,.14);float z=smoothstep(.012,.0,length(vec2(abs(o.x)-.030,o.y)));c+=vec3(1.9,.35,.10)*z*uMedo*step(.12,fract(uTempo*.31));
  gl_FragColor=vec4(c*uForca*1.7,1.);${saida}}`,-9,{...opaco,depthWrite:false})

 return {etiquetas,moeda,notas,ondas,mordida,pegadas,estrada,quarto,prontos:()=>[...todos.filter(m=>m.parent===cena),estrada,...etiquetas.map(e=>e.g)]}
}
