import * as T from 'three'
import {ruido,luzes,NUM_LUZES,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {curva} from './movimento.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const u=v=>({value:v})
const PULSOS=4
const MEIO=8 // metade do lado da mesa coberto pelo desenho

// Um traço de runa inventada: haste com dois ou três braços.
function runa(c,x,y,s,giro,semente){
 c.save();c.translate(x,y);c.rotate(giro);c.beginPath();c.moveTo(0,-s);c.lineTo(0,s)
 for(let i=0;i<3;i++){
  const a=Math.sin(semente*(i+1)*12.9)*.5+.5,b=Math.sin(semente*(i+2)*78.2)
  c.moveTo(0,s*(a*1.6-.8));c.lineTo(s*.62*Math.sign(b),s*(a*1.6-.8+b*.6))
 }
 c.stroke();c.restore()
}
function circulo(c,x,y,r,n,pontas){
 const anel=k=>{c.beginPath();c.arc(x,y,r*k,0,7);c.stroke()}
 c.lineWidth=r*.012;anel(1);anel(.8);c.lineWidth=r*.006;anel(.965);anel(.835);anel(.32)
 c.lineWidth=r*.011
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2;runa(c,x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,r*.042,a+Math.PI/2,i+1)}
 c.lineWidth=r*.009
 for(const salto of [2,3]){
  c.beginPath()
  for(let i=0;i<pontas;i++){
   const a=i/pontas*Math.PI*2-Math.PI/2,b=(i+salto)/pontas*Math.PI*2-Math.PI/2
   c.moveTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.lineTo(x+Math.cos(b)*r*.8,y+Math.sin(b)*r*.8)
  }
  c.stroke()
 }
}
function tela(tam,desenha){
 const el=document.createElement('canvas');el.width=el.height=tam
 const c=el.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,tam,tam);c.strokeStyle='#fff';c.lineCap='round'
 desenha(c,tam)
 const t=new T.CanvasTexture(el);t.anisotropy=8;return t
}

export function criarAmbiente(cena,comum,espacos){
 const {uTempo,uPenumbra}=comum
 const uLuzPos=comum.uLuzPos,uLuzCor=comum.uLuzCor
 const px=(v,tam)=>(v/MEIO*.5+.5)*tam
 const desenho=tela(2048,(c,tam)=>{
  const k=tam/(MEIO*2)
  circulo(c,px(0,tam),px(-.45,tam),k*2.75,28,7)
  for(const e of espacos){
   const w=e.largura*k,h=e.altura*k,x=px(e.x,tam)-w/2,y=px(e.z,tam)-h/2
   c.fillStyle='#000';c.fillRect(x-5,y-5,w+10,h+10)
   c.lineWidth=2.5;c.beginPath();c.roundRect(x,y,w,h,k*.09);c.stroke()
   c.lineWidth=1.2;c.beginPath();c.roundRect(x+7,y+7,w-14,h-14,k*.06);c.stroke()
   c.lineWidth=2;runa(c,x+w/2,y+h/2,k*.17,0,e.x*3.1+e.z*7.7+2)
  }
 })
 const rodaRuna=tela(1024,(c,tam)=>circulo(c,tam/2,tam/2,tam*.47,20,5))
 const uPulso=u(Array.from({length:PULSOS},()=>new T.Vector4(0,0,99,0)))
 const uPulsoCor=u(Array.from({length:PULSOS},()=>new T.Color()))
 const mesa=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShaderMaterial({
  uniforms:{uTempo,uPenumbra,uLuzPos,uLuzCor,uDesenho:u(desenho),uPulso,uPulsoCor},
  vertexShader:`varying vec3 vP;void main(){vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform sampler2D uDesenho;uniform float uTempo,uPenumbra;uniform vec4 uPulso[${PULSOS}];uniform vec3 uPulsoCor[${PULSOS}];varying vec3 vP;${ruido}${luzes}
  void main(){
   vec2 p=vP.xz;
   // Madeira escura e gasta, com veios ao longo da mesa.
   float veio=nuvem(vec2(p.x*.55,p.y*6.+nuvem(p*.7)*3.));
   float grao=ruido(vec2(p.x*9.,p.y*90.));
   float tabua=abs(fract(p.y/1.45+.5)-.5)*1.45;
   vec3 cor=mix(vec3(.03,.0165,.011),vec3(.15,.082,.045),pow(max(veio,1e-5),1.25)*.95+grao*.16);
   cor*=mix(.3,1.,smoothstep(.006,.022,tabua));
   cor=mix(cor,cor*vec3(.5,.86,.88),smoothstep(.45,.8,nuvem(p*.45+4.))*.6);
   vec2 uv=p/${(MEIO*2).toFixed(1)}+.5;uv.y=1.-uv.y;
   float t=texture2D(uDesenho,uv).r*step(max(abs(p.x),abs(p.y)),${MEIO.toFixed(1)});
   cor=mix(cor,vec3(.42,.265,.105)*(.55+.6*veio),t*.8);
   float centro=length((p-vec2(0.,.2))*vec2(.8,1.));
   cor*=mix(1.18,.07,smoothstep(1.,7.5,centro));
   cor*=mix(1.,.17,uPenumbra);
   vec3 l=clarao(vP);
   cor+=(cor*2.4+vec3(.014,.012,.01))*l;
   cor+=l*pow(max(veio,1e-5),5.)*.12;
   for(int i=0;i<${PULSOS};i++){
    float d=distance(p,uPulso[i].xy)-uPulso[i].z*7.5,f=uPulso[i].w*exp(-uPulso[i].z*2.4);
    cor+=uPulsoCor[i]*f*exp(-d*d*2.2)*(t*2.6+.018);
   }
   float nev=nuvem(p*.42+vec2(uTempo*.05,uTempo*.03))*nuvem(p*.9-vec2(uTempo*.07,0.));
   cor+=vec3(.05,.09,.085)*pow(max(nev,1e-5),1.6)*.5*smoothstep(1.5,6.,centro)*mix(1.,.3,uPenumbra);
   gl_FragColor=vec4(cor,1.);${saida}
  }`}))
 mesa.rotation.x=-Math.PI/2;cena.add(mesa)

 const quadro=new T.PlaneGeometry(1,1)
 // Reserva de planos por tipo: os materiais nascem compilados e são reaproveitados.
 function reserva(n,frag,uniformes,{chao=true,ordem=4}={}){
  const itens=Array.from({length:n},()=>{
   const m=new T.Mesh(quadro,new T.ShaderMaterial({uniforms:{uTempo,uK:u(0),uForca:u(1),uCor:u(new T.Color()),...uniformes?.()},vertexShader:vertPlano,
    fragmentShader:`uniform float uTempo,uK,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}${frag}`,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}))
   if(chao)m.rotation.x=-Math.PI/2
   m.renderOrder=ordem;m.visible=false;cena.add(m);return m
  })
  let i=0
  return {itens,pega(pos,tam,cor,forca=1){
   const m=itens[i++%n],x=m.material.uniforms
   m.position.copy(pos);m.scale.set(tam,tam,1);x.uCor.value.setRGB(...cor);x.uForca.value=forca;x.uK.value=0;m.visible=true
   return m
  }}
 }
 const aneis=reserva(6,`void main(){
  float r=length(vUv-.5)*2.,a=atan(vUv.y-.5,vUv.x-.5);
  float raio=uK*.92,larg=.16*(1.-uK)+.012;
  float n=.6+.7*ruido(vec2(cos(a),sin(a))*4.+uK*3.);
  float f=exp(-pow((r-raio)/larg,2.)*4.)*n+smoothstep(raio,raio-.5,r)*step(r,raio)*.1;
  f*=(1.-uK)*(1.-uK)*uForca*smoothstep(1.,.9,r);
  gl_FragColor=vec4(uCor*f,0.);${saida}}`)
 const runas=reserva(3,`uniform sampler2D uTex;uniform float uAbre;void main(){
  vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x)/6.2832+.5;
  float t=texture2D(uTex,vUv).r;
  float varre=smoothstep(uAbre*1.1,uAbre*1.1-.06,a);
  float onda=.65+.35*sin(uTempo*5.+r*9.);
  float f=(t*1.7*onda+exp(-r*2.6)*.1*smoothstep(1.,.6,r))*varre*uForca;
  gl_FragColor=vec4(uCor*f,0.);${saida}}`,()=>({uTex:u(rodaRuna),uAbre:u(1)}))
 const raios=reserva(2,`void main(){
  vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);
  // O ruído corre sobre um círculo, então não há emenda onde o ângulo dá a volta.
  float b=a+uTempo*.22,d=a-uTempo*.31;
  float g=pow(ruido(vec2(cos(b),sin(b))*3.4+uTempo*.25),2.6)+pow(ruido(vec2(cos(d),sin(d))*8.+9.),4.)*1.5;
  float f=(g*pow(max(0.,1.-r),1.3)+exp(-r*6.)*.35*smoothstep(1.,.6,r))*uForca;
  gl_FragColor=vec4(uCor*f,0.);${saida}}`,null,{chao:false,ordem:3})
 const orbes=reserva(2,`void main(){
  vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
  float n=nuvem(p*2.6+vec2(uTempo*2.,-uTempo*1.4));
  float nucleo=smoothstep(.34,.1,r+n*.13);
  float chama=pow(max(0.,1.-r),2.5)*(.35+n*1.3);
  vec3 c=uCor*chama*1.7+(uCor*.6+1.)*nucleo*1.4;
  gl_FragColor=vec4(c*uForca,nucleo*.4*uForca);${saida}}`,null,{chao:false,ordem:22})
 const cortes=reserva(2,`void main(){
  vec2 p=(vUv-.5)*2.;p=mat2(.82,.57,-.57,.82)*p;float f=0.;
  for(int i=0;i<3;i++){
   float x=p.x-float(i-1)*.36-p.y*p.y*.16;
   float ponta=1.-smoothstep(.0,.92,abs(p.y));
   float avanco=smoothstep(0.,.12,uK*2.6-(.5-p.y*.5)-float(i)*.12);
   float l=.075*ponta;
   f+=smoothstep(l,l*.25,abs(x))*avanco*step(.01,ponta);
  }
  f*=smoothstep(1.,.45,uK);
  gl_FragColor=vec4(uCor*f*uForca,f*.4);${saida}}`,null,{chao:false,ordem:23})
 const pocos=reserva(1,`void main(){
  vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
  float borda=.86+.1*sin(a*5.+uTempo*1.3)*ruido(vec2(cos(a),sin(a))*1.6+uTempo*.4)+.07*ruido(vec2(cos(a),sin(a))*5.-uTempo*.6);
  float R=borda*uK;
  float dentro=smoothstep(R,R-.1,r);
  float w=a+log(r+.05)*2.4-uTempo*.7;float giro=nuvem(vec2(cos(w),sin(w))*(1.2+r*2.));
  vec3 c=mix(vec3(.004,.002,.008),uCor*.32,pow(giro,2.4)*smoothstep(.1,.8,r));
  float beira=exp(-pow((r-R+.04)*24.,2.))*(.35+.65*ruido(vec2(cos(a),sin(a))*4.+uTempo));
  gl_FragColor=vec4((c*dentro+uCor*beira*.42*step(.02,uK))*uForca,max(dentro,beira*.4)*uForca);${saida}}`,null,{ordem:1})

 // Tentáculos: um tubo reto por instância, curvado no vertex shader ao longo do comprimento.
 const N=9,tubo=new T.CylinderGeometry(1,1,1,12,56,true).translate(0,.5,0)
 const gT=new T.InstancedBufferGeometry();gT.index=tubo.index;gT.attributes={...tubo.attributes};gT.instanceCount=N
 gT.setAttribute('aT',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:N},(_,i)=>[
  i/N*Math.PI*2+.35*Math.sin(i*5.1),.8+.35*Math.abs(Math.sin(i*2.7+1)),i*1.93,.75+.4*Math.abs(Math.sin(i*4.3))]).flat()),4))
 const tentaculos=new T.Mesh(gT,new T.ShaderMaterial({uniforms:{uTempo,uLuzPos,uLuzCor,uCresce:u(0),uAperta:u(0),uRaio:u(1.15)},
  vertexShader:`attribute vec4 aT;uniform float uTempo,uCresce,uAperta,uRaio;varying vec3 vN,vP;varying vec2 vS;
  void main(){
   float s=position.y,comp=2.5*aT.y*uCresce,f=aT.z;
   vec2 q=vec2(0.);float ang=1.95,passo=s/14.;
   float lado=0.;
   for(int i=0;i<14;i++){
    float x=(float(i)+.5)*passo;
    ang=1.72+.16*sin(uTempo*1.7+f)-x*x*(1.1+uAperta*1.5)*-1.+.4*sin(x*5.-uTempo*2.6+f)*x;
    q+=vec2(cos(ang),sin(ang))*passo;
    lado+=sin(x*4.+uTempo*2.1+f*2.)*x*passo*.8;
   }
   float raio=.17*aT.w*pow(1.-s,.75)*smoothstep(0.,.25,uCresce)+.004;
   vec2 tg=vec2(cos(ang),sin(ang)),nr=vec2(tg.y,-tg.x);
   float C=cos(aT.x),S=sin(aT.x);
   vec3 rad=vec3(C,0.,S),bin=vec3(-S,0.,C);
   vec3 eixo=rad*(uRaio+q.x*comp)+vec3(0.,q.y*comp-.12,0.)+bin*lado*comp;
   vec3 n=(rad*nr.x+vec3(0.,nr.y,0.))*position.x+bin*position.z;
   vS=vec2(atan(position.z,position.x),s);
   vec4 m=modelMatrix*vec4(eixo+n*raio,1.);vP=m.xyz;vN=normalize(n);
   gl_Position=projectionMatrix*viewMatrix*m;
  }`,
  fragmentShader:`uniform float uTempo;varying vec3 vN,vP;varying vec2 vS;${ruido}${luzes}
  void main(){
   vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
   float n=nuvem(vec2(vS.x*2.,vS.y*26.));
   vec3 cor=mix(vec3(.012,.022,.026),vec3(.05,.075,.07),n);
   // Ventosas na face interna.
   float dentro=smoothstep(2.05,2.6,abs(vS.x));
   vec2 g=vec2((abs(vS.x)-3.14)*1.7,fract(vS.y*20.)-.5);
   float v=length(g);
   cor=mix(cor,mix(vec3(.13,.075,.1),vec3(.02,.01,.02),smoothstep(.2,.1,v)),dentro*smoothstep(.42,.36,v));
   float dif=max(dot(N,normalize(vec3(-.35,1.,.55))),0.);
   cor*=.35+1.1*dif;
   vec3 H=normalize(V+normalize(vec3(-.35,1.,.2)));
   cor+=vec3(.55,.8,.75)*pow(max(dot(N,H),0.),46.)*(.35+n*.8);
   cor+=vec3(.12,.75,.5)*pow(max(1.-max(dot(N,V),0.),0.),3.5)*.55;
   cor+=(cor*2.+.01)*clarao(vP);
   cor*=smoothstep(-.02,.35,vP.y)*.8+.2;
   gl_FragColor=vec4(cor,1.);${saida}
  }`}))
 tentaculos.frustumCulled=false;tentaculos.visible=false;cena.add(tentaculos)

 let luz=0,pulso=0
 const amb={
  penumbra:uPenumbra,mesa,aneis,runas,raios,orbes,cortes,pocos,tentaculos,
  prontos:()=>[aneis,runas,raios,orbes,cortes,pocos].flatMap(r=>r.itens).concat(tentaculos),
  // Clarão que acende rápido e apaga.
  clarao(mov,pos,cor,alcance=4,ms=420,forca=1){
   const i=luz++%NUM_LUZES,p=uLuzPos.value[i],c=uLuzCor.value[i]
   p.set(pos.x,pos.y,pos.z,alcance)
   return mov.anima(ms,k=>c.setRGB(...cor).multiplyScalar(forca*(1-k)**2))
  },
  // Luz sustentada: devolve um controle para mover e apagar.
  lampada(){
   const i=luz++%NUM_LUZES,p=uLuzPos.value[i],c=uLuzCor.value[i]
   return {poe:(pos,cor,alcance,forca)=>{p.set(pos.x,pos.y,pos.z,alcance);c.setRGB(...cor).multiplyScalar(forca)},apaga:()=>c.setRGB(0,0,0)}
  },
  onda(mov,pos,cor,forca=1){
   const i=pulso++%PULSOS,p=uPulso.value[i];uPulsoCor.value[i].setRGB(...cor)
   p.set(pos.x,pos.z,0,forca)
   mov.anima(1700,k=>{p.z=k*1.7;if(k===1)p.w=0})
  },
  anel(mov,pos,tam,cor,ms=600,forca=1){
   const m=aneis.pega(V(pos.x,.025,pos.z),tam,cor,forca)
   return mov.anima(ms,k=>{m.material.uniforms.uK.value=k;if(k===1)m.visible=false},curva.sai)
  }
 }
 return amb
}
export {runa,tela}

// Número que salta do alvo.
export function criarNumeros(cena,camera){
 // O texto nunca sai da tela: perto da borda, ele para. depth é a distância até a câmera, em linha reta para a frente.
 const q=new T.Vector3()
 const dentro=s=>{
  const depth=-q.copy(s.position).applyMatrix4(camera.matrixWorldInverse).z;if(depth<.5)return
  const t=Math.tan(camera.fov*Math.PI/360)*depth,y=1-.42*s.scale.y/t,x=1-.46*s.scale.x/(t*camera.aspect);q.copy(s.position).project(camera)
  if(Math.abs(q.x)<=x&&Math.abs(q.y)<=y||x<0||y<0||Math.abs(q.x)>2.5||Math.abs(q.y)>2.5)return
  q.x=Math.max(-x,Math.min(x,q.x));q.y=Math.max(-y,Math.min(y,q.y));s.position.copy(q.unproject(camera))
 }
 return function numero(mov,texto,pos,cor='#ff5a3c',tam=1){
  const el=document.createElement('canvas');el.width=512;el.height=256
  const c=el.getContext('2d');c.textAlign='center';c.textBaseline='middle'
  let f=170;do c.font=`bold ${f-=6}px Georgia,serif`;while(c.measureText(texto).width>470)
  c.lineJoin='round';c.lineWidth=22;c.strokeStyle='#120605';c.strokeText(texto,256,132)
  c.fillStyle=cor;c.fillText(texto,256,132);c.lineWidth=3;c.strokeStyle='#fff3d8';c.strokeText(texto,256,132)
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));s.renderOrder=40;s.scale.setScalar(.001);cena.add(s)
  const cima=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion)
  return mov.anima(1150,(_,k)=>{
   const e=k<.14?k/.14*1.35:k<.26?1.35-.35*(k-.14)/.12:1
   s.scale.set(1.9*tam*e,.95*tam*e,1)
   s.position.copy(pos).addScaledVector(cima,curva.sai(k)*.75)
   dentro(s)
   s.material.opacity=k>.72?1-(k-.72)/.28:1
   if(k===1){cena.remove(s);t.dispose();s.material.dispose()}
  })
 }
}
