// Peças da Tempestade de Espíritos: os espíritos, a coluna de luz, os relâmpagos, a fita de magia e o vazio de fundo.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {limita,sorteia} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const soma={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const inteira=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
const RASTRO=20,ESPACO=.17 // pontos guardados do caminho de cada espírito e a distância entre eles
export const ESPIRITOS=16

// espirito.bin: duas figuras de mortalha. Posição, normal com sombra do rosto, e triângulos.
function leFiguras(b){
 const d=new DataView(b);let p=8
 return Array.from({length:d.getUint32(4,true)},()=>{
  const n=d.getUint32(p,true),t=d.getUint32(p+4,true);p+=8
  const pos=new Float32Array(b,p,n*3);p+=n*12
  const nor=new Float32Array(b,p,n*4);p+=n*16
  const idx=new Uint32Array(b,p,t);p+=t*4
  return {pos,nor,idx}
 })
}

export async function criarEspiritos(cena,comum){
 const {uTempo}=comum,malhas=[]
 const poe=(m,ordem)=>{m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;cena.add(m);malhas.push(m);return m}
 const quadro=new T.PlaneGeometry(1,1),cheio=new T.PlaneGeometry(2,2)

 // ---------- espíritos ----------
 // Cada um deixa um rastro de pontos. O corpo é dobrado sobre esse rastro na placa de vídeo, então qualquer caminho serve.
 const pontos=new Float32Array(ESPIRITOS*RASTRO*4),mapa=new T.DataTexture(pontos,RASTRO,ESPIRITOS,T.RGBAFormat,T.FloatType)
 mapa.minFilter=mapa.magFilter=T.NearestFilter;mapa.needsUpdate=true
 const uE={uTempo,uRastro:u(mapa),uCor:u(new T.Color(1,.72,.3)),uClaro:u(new T.Color(1,.88,.6)),uForca:u(1),uCobre:u(.42),uVivo:u(.95)}
 const matE=new T.ShaderMaterial({uniforms:uE,...soma,side:T.FrontSide,
  vertexShader:`attribute vec4 aNor;attribute vec4 aE;uniform sampler2D uRastro;uniform float uTempo;
  varying vec3 vN,vP;varying float vS,vF,vEsc,vSem;varying vec2 vL;
  vec4 le(float i){return texelFetch(uRastro,ivec2(int(clamp(i,0.,${RASTRO-1}.)),int(aE.x)),0);}
  void main(){
   float s=-position.z*aE.y,x=-position.z/${ESPACO.toFixed(2)},i=floor(x),f=fract(x);
   vec4 a=le(i),b=le(i+1.);vec3 z=le(i-1.).xyz,c=le(i+2.).xyz;
   // Curva suave pelos quatro pontos vizinhos.
   vec3 P=.5*(2.*a.xyz+(b.xyz-z)*f+(2.*z-5.*a.xyz+4.*b.xyz-c)*f*f+(3.*a.xyz-z-3.*b.xyz+c)*f*f*f);
   vec3 T=normalize(mix(z-b.xyz,a.xyz-c,f)+vec3(0.,1e-5,0.));
   vec3 olho=normalize(cameraPosition-P),B=normalize(cross(T,olho)),F=cross(B,T);
   float g=aE.z+.35*sin(uTempo*1.3+aE.w),C=cos(g),S=sin(g);
   vec3 B2=B*C+F*S,F2=F*C-B*S;
   float cauda=smoothstep(.7,2.1,-position.z);
   vec2 o=position.xy*aE.y*(1.+cauda*.5);
   o+=cauda*.13*aE.y*vec2(sin(s*4.2-uTempo*7.+aE.w),cos(s*3.4-uTempo*6.+aE.w));
   P+=B2*o.x-F2*o.y;
   vN=normalize(B2*aNor.x-F2*aNor.y+T*aNor.z);vP=P;vS=-position.z;vF=le(0.).w*(1.-.72*pow(abs(dot(T,olho)),3.));vEsc=aNor.w;vSem=aE.w;vL=position.xy;
   gl_Position=le(0.).w<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
  }`,
  fragmentShader:`uniform float uTempo,uForca,uCobre,uVivo;uniform vec3 uCor,uClaro;varying vec3 vN,vP;varying float vS,vF,vEsc,vSem;varying vec2 vL;${ruido}
  void main(){
   vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
   float borda=pow(max(1.-abs(dot(N,V)),0.),1.7);
   float n=nuvem(vec2(vL.x*9.+vSem*3.,vS*2.4+uTempo*1.9)),fio=nuvem(vec2(vL.x*26.+vSem,vS*3.+uTempo*2.6));
   // A mortalha se rasga na direção da cauda.
   float rasga=smoothstep(.12,.42,n+.55-smoothstep(.55,2.1,vS)*.72);
   float corpo=.1+.34*pow(fio,2.)+.16*max(dot(N,normalize(vec3(.2,1.,.4))),0.);
   float escuro=clamp(vEsc,0.,1.),cabelo=step(vEsc,-.3);
   float luz=(borda*1.25+corpo+cabelo*.18)*(1.-.93*escuro);
   vec3 cor=mix(uCor*vec3(.9,.72,.5),uClaro,clamp(luz*luz*1.1,0.,1.))*luz*uVivo;
   if(rasga<.05)discard;
   // Perto demais da câmera, o espírito fica translúcido.
   float a=vF*rasga*uForca*mix(.3,1.,smoothstep(1.2,3.4,distance(cameraPosition,vP)));
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*clamp(uCobre+escuro*.6+borda*.15,0.,1.));
  }`})
 const lista=Array.from({length:ESPIRITOS},(_,i)=>({i,livre:true,brilho:0,escala:1,pts:Array.from({length:RASTRO},()=>V(0,-50,0)),caminho:null,t:0,vida:1}))
 let figuras=[]
 try{
  const r=await fetch('/espirito.bin');if(!r.ok)throw Error(r.status)
  figuras=leFiguras(await r.arrayBuffer()).map((f,k)=>{
   const g=new T.InstancedBufferGeometry(),meus=lista.filter(e=>e.i%2===k)
   g.setAttribute('position',new T.BufferAttribute(f.pos,3));g.setAttribute('aNor',new T.BufferAttribute(f.nor,4));g.setIndex(new T.BufferAttribute(f.idx,1));g.instanceCount=meus.length
   const a=new T.InstancedBufferAttribute(new Float32Array(meus.length*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute('aE',a)
   meus.forEach((e,j)=>{e.attr=a;e.j=j;a.setXYZW(j,e.i,1,0,e.i*2.39)})
   return poe(new T.Mesh(g,matE),23)
  })
  // Só a camada mais próxima aparece: primeiro a profundidade, depois a cor. Sem isso o cabelo encobre o rosto.
  const fundo=matE.clone();fundo.uniforms=uE;fundo.colorWrite=false;fundo.depthWrite=true;matE.depthFunc=T.LessEqualDepth
  figuras.push(...figuras.map(m=>poe(new T.Mesh(m.geometry,fundo),22.5)))
 }catch(e){console.warn('Espíritos ausentes ·',e.message)}
 const espiritos={
  u:uE,
  // caminho(t,saida) escreve a posição no instante t, em segundos. brilho(k) vai de 0 a 1 ao longo da vida.
  solta({caminho,vida=2,escala=1,rola=sorteia(.5),brilho=k=>Math.min(1,k*6,(1-k)*4),atraso=0}){
   const e=lista.find(e=>e.livre)||lista.reduce((a,b)=>a.t/a.vida>b.t/b.vida?a:b)
   Object.assign(e,{livre:false,caminho,vida,escala,luz:brilho,t:-atraso,brilho:0})
   caminho(0,e.pts[0]);const q=V();caminho(.03,q);const d=q.sub(e.pts[0]).normalize().multiplyScalar(-ESPACO)
   for(let i=1;i<RASTRO;i++)e.pts[i].copy(e.pts[i-1]).add(d)
   if(e.attr){e.attr.setXYZW(e.j,e.i,escala,rola,e.i*2.39);e.attr.needsUpdate=true}
   return e
  },
  apaga(){for(const e of lista)e.livre=true}
 }
 const cab=V(),dif=V()
 function andaEspiritos(dt){
  let algum=false
  for(const e of lista){
   const o=e.i*RASTRO*4
   if(!e.livre){
    e.t+=dt;const k=e.t/e.vida
    if(k>=1)e.livre=true
    else if(k>=0){
     algum=true;e.caminho(e.t,cab);e.brilho=e.luz(k)
     // Corda: cada ponto segue o anterior e guarda a distância.
     e.pts[0].copy(cab)
     for(let i=1;i<RASTRO;i++){dif.subVectors(e.pts[i],e.pts[i-1]);const l=dif.length();if(l>ESPACO*e.escala)e.pts[i].copy(e.pts[i-1]).addScaledVector(dif,ESPACO*e.escala/l)}
    }else e.brilho=0
   }
   if(e.livre)e.brilho=0
   // O shader mede o rastro em passos fixos; a escala do espírito já entrou na corda.
   for(let i=0;i<RASTRO;i++){const p=e.pts[i];pontos[o+i*4]=p.x;pontos[o+i*4+1]=p.y;pontos[o+i*4+2]=p.z;pontos[o+i*4+3]=e.brilho}
  }
  mapa.needsUpdate=true;for(const m of figuras)m.visible=algum
 }

 // ---------- relâmpagos ----------
 const TRACOS=700,gR=new T.InstancedBufferGeometry(),aR={}
 gR.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));gR.setIndex([0,1,2,0,2,3]);gR.instanceCount=TRACOS
 for(const k of ['aA','aB','aT']){aR[k]=new T.InstancedBufferAttribute(new Float32Array(TRACOS*4),4).setUsage(T.DynamicDrawUsage);gR.setAttribute(k,aR[k])}
 aR.aT.array.fill(-99)
 const uR={uTempo,uCor:u(new T.Color(1,.78,.3))}
 poe(new T.Mesh(gR,new T.ShaderMaterial({uniforms:uR,...soma,side:T.DoubleSide,
  vertexShader:`attribute vec4 aA,aB,aT;uniform float uTempo;varying float vX,vL;varying vec2 vE;
  void main(){
   float k=(uTempo-aT.x)/aT.y;
   if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec4 a=viewMatrix*vec4(aA.xyz,1.),b=viewMatrix*vec4(aB.xyz,1.);
   vec2 d=normalize(b.xy-a.xy+1e-6);float larg=mix(aA.w,aB.w,position.y);
   vec4 p=mix(a,b,position.y);p.xy+=vec2(-d.y,d.x)*position.x*larg*5.+d*(position.y-.5)*larg*.8;
   vX=position.x;vL=aT.w*(1.-k)*(.55+.45*step(.4,fract(k*3.+aT.z)));gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`uniform vec3 uCor;varying float vX,vL;void main(){float x=min(abs(vX),1.);
   vec3 c=(uCor*pow(1.-x,3.)*.8+(uCor*.5+1.)*smoothstep(.22,.06,x)*2.6)*vL;gl_FragColor=vec4(c,0.);${saida}}`})),24)
 const mR=malhas.at(-1);let proximo=0,ateQuando=-1
 // Um raio torto de A até B, com galhos que morrem no caminho.
 function raio(de,ate,{larg=.02,torto=.2,galhos=4,vida=.2,forca=1,passos=16}={}){
  const cintila=Math.random(),dura=vida*sorteia(.85,1.1)
  const seg=(a,b,l1,l2,f)=>{const o=proximo*4;aR.aA.array.set([a.x,a.y,a.z,l1],o);aR.aB.array.set([b.x,b.y,b.z,l2],o);aR.aT.array.set([uTempo.value,dura,cintila,f],o);proximo=(proximo+1)%TRACOS}
  const linha=(a,b,n,l,f,nivel)=>{
   const eixo=b.clone().sub(a),comp=eixo.length(),p=[],desvio=V(),q=V(sorteia(),sorteia(),sorteia()).cross(eixo).normalize(),r=q.clone().cross(eixo).normalize()
   for(let i=0;i<=n;i++){
    const t=i/n,pesa=nivel?t:Math.sin(Math.PI*Math.min(1,t*1.02))
    desvio.addScaledVector(q,sorteia(torto)*comp/n*2.2).addScaledVector(r,sorteia(torto)*comp/n*2.2).multiplyScalar(.86)
    p.push(a.clone().addScaledVector(eixo,t).addScaledVector(desvio,Math.min(1,pesa*1.6)))
   }
   for(let i=0;i<n;i++)seg(p[i],p[i+1],l*(1-(nivel?i/n*.85:0)),l*(1-(nivel?(i+1)/n*.85:0)),f)
   if(nivel<2)for(let g=0;g<(nivel?1:galhos);g++){
    const i=1+Math.floor(Math.random()*(n-2)),d=eixo.clone().multiplyScalar(sorteia(.16,.4)).add(V(sorteia(),sorteia(),sorteia()).multiplyScalar(comp*.24))
    linha(p[i],p[i].clone().add(d),Math.max(4,Math.round(n*.45)),l*.55,f*.65,nivel+1)
   }
  }
  linha(de,ate,passos,larg,forca,0)
  for(const a of Object.values(aR))a.needsUpdate=true
  ateQuando=uTempo.value+vida*1.2;mR.visible=true
 }

 // ---------- coluna de luz ----------
 const ouro=`
 // Turbilhão dourado: x de -1 a 1 na largura, y de 0 (base) a 1 (topo).
 vec4 turbilhao(vec2 p,float t,float forca){
  float larg=mix(.16,.62,pow(p.y,.8))+.1*exp(-p.y*14.);
  float w=nuvem(vec2(p.x*1.4+p.y*1.1,p.y*1.6-t*1.1)),w2=nuvem(vec2(p.x*2.6-p.y*1.7+w*2.2,p.y*3.4-t*2.1));
  float x=(p.x+(w-.5)*.42)/larg,d=abs(x);
  // Faixas que sobem em espiral.
  float fita=pow(max(.5+.5*sin(asin(clamp(x,-1.,1.))*2.+p.y*15.-t*9.+w2*5.),0.),4.);
  float fio=pow(max(1.-abs(w2*2.-1.),0.),7.);
  float nucleo=exp(-d*d*3.4),corpo=smoothstep(1.15,.2,d);
  float f=nucleo*(.62+.5*w2)+corpo*(.1+fita*.42+fio*.5);
  vec3 c=mix(vec3(.75,.2,.035),vec3(1.,.56,.16),smoothstep(.06,.5,f));c=mix(c,vec3(1.05,.83,.44),smoothstep(.5,1.05,f));
  return vec4(c*min(f*1.05,1.)*forca,clamp(f*.9,0.,.95)*forca);
 }`
 const coluna=poe(new T.Mesh(quadro,new T.ShaderMaterial({uniforms:{uTempo,uK:u(0),uForca:u(0)},...soma,side:T.DoubleSide,vertexShader:vertPlano,
  fragmentShader:`uniform float uTempo,uK,uForca;varying vec2 vUv;${ruido}${ouro}
  void main(){
   vec2 p=vec2((vUv.x-.5)*2.,vUv.y);
   // uK: a coluna desce do alto até a base.
   float desce=smoothstep(1.-uK*1.25,1.-uK*1.25+.22,p.y);
   vec4 c=1.25*turbilhao(p,uTempo,desce*uForca*smoothstep(1.,.55,p.y)*smoothstep(1.,.75,abs(p.x))*smoothstep(-.0,.05,p.y+.02));
   gl_FragColor=vec4(c.rgb,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb,c.a);
  }`})),22)

 // ---------- fita de magia ----------
 const NF=6,PASSOS=70,pos=[],idx=[],PF=10
 for(let i=0;i<=PASSOS;i++){pos.push(-1,i/PASSOS,0,1,i/PASSOS,0);if(i<PASSOS){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const gF=new T.InstancedBufferGeometry();gF.setAttribute('position',new T.Float32BufferAttribute(pos,3));gF.setIndex(idx);gF.instanceCount=NF
 gF.setAttribute('aF',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:NF},(_,i)=>i)),1))
 const uF={uTempo,uForca:u(0),uCresce:u(1),uCor:u(new T.Color(.2,1,.62)),uP:u(Array.from({length:PF},()=>V())),uGrossa:u(1)}
 const fita=poe(new T.Mesh(gF,new T.ShaderMaterial({uniforms:uF,...soma,side:T.DoubleSide,
  vertexShader:`attribute float aF;uniform float uTempo,uCresce,uGrossa;uniform vec3 uP[${PF}];varying float vS,vX,vF;${ruido}
  vec3 onde(float s){
   float x=clamp(s,0.,.9999)*${PF-1}.;int i=int(x);float f=fract(x);
   vec3 a=uP[max(i-1,0)],b=uP[i],c=uP[min(i+1,${PF-1})],d=uP[min(i+2,${PF-1})];
   vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
   float t=uTempo*1.7,k=.035+.03*aF/${NF}.;
   p+=k*uGrossa*vec3(ruido(vec2(s*9.-t,aF*3.1))-.5,ruido(vec2(s*10.-t*1.2,aF*5.3+9.))-.5,ruido(vec2(s*8.-t*.9,aF*7.7+4.))-.5)*4.;
   return p;
  }
  void main(){
   float s=position.y*uCresce;vec4 a=viewMatrix*vec4(onde(s),1.),b=viewMatrix*vec4(onde(s+.012),1.);
   vec2 d=normalize(b.xy-a.xy+1e-5);
   float larg=(aF<1.?.11:.018+.012*ruido(vec2(s*11.-uTempo*2.,aF)))*uGrossa*(.55+.9*ruido(vec2(s*6.-uTempo*1.8,aF*2.)));
   a.xy+=vec2(-d.y,d.x)*position.x*larg;vS=s;vX=position.x;vF=aF;gl_Position=projectionMatrix*a;
  }`,
  fragmentShader:`uniform float uTempo,uForca,uCresce;uniform vec3 uCor;varying float vS,vX,vF;${ruido}
  void main(){
   float x=min(abs(vX),1.),ponta=smoothstep(uCresce,uCresce-.05,vS)*smoothstep(0.,.04,vS);
   float n=nuvem(vec2(vX*1.3+vF*4.,vS*13.-uTempo*2.4));
   vec3 c;
   if(vF<.5)c=uCor*pow(1.-x,1.6)*pow(smoothstep(.3,.8,n),1.4)*.85; // véu largo e esfumaçado
   else{float m=exp(-vX*vX*9.);c=(uCor*(1.-x)*.7+(uCor*.45+vec3(.75))*m*1.1)*(.35+1.2*n*n);}
   gl_FragColor=vec4(c*ponta*uForca,0.);${saida}
  }`})),24)

 // ---------- chama na mão ----------
 const chama=poe(new T.Mesh(quadro,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(.2,1,.62))},...soma,side:T.DoubleSide,vertexShader:vertPlano,
  fragmentShader:`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}
  void main(){
   vec2 p=(vUv-vec2(.5,.3))*vec2(2.6,2.);float sobe=max(p.y,0.);
   p.x+=(ruido(vec2(p.y*3.-uTempo*2.4,1.))-.5)*.55*sobe;
   float n=nuvem(vec2(p.x*3.4,p.y*2.6-uTempo*1.9));
   float r=length(p*vec2(1.+sobe*1.5,p.y>0.?.68:1.5));
   float f=smoothstep(.62,.0,r+(n-.5)*.62);
   vec3 c=uCor*f*(.5+n)*.95+(uCor*.35+vec3(.7,.9,.75))*pow(smoothstep(.36,.0,r+(n-.5)*.3),2.)*.8+uCor*exp(-r*r*5.)*.18;
   gl_FragColor=vec4(c*uForca*smoothstep(1.,.8,length((vUv-.5)*2.)),0.);${saida}
  }`})),24)

 // ---------- vazio de fundo ----------
 // Ocupa a tela atrás de tudo. Mármore escuro de azul e roxo; com uOuro, a coluna da tempestade toma o quadro.
 const uV={uTempo,uK:u(0),uOuro:u(0),uAspecto:u(1.78),uMao:u(new T.Vector2(.3,.7)),uFluxo:u(0),uCentro:u(new T.Vector2(.5,.3)),uAlto:u(1),uMagia:u(new T.Color(.2,1,.62))}
 const vazio=poe(new T.Mesh(cheio,new T.ShaderMaterial({uniforms:uV,depthTest:false,depthWrite:false,vertexShader:inteira,
  fragmentShader:`uniform float uTempo,uK,uOuro,uAspecto,uFluxo,uAlto;uniform vec2 uMao,uCentro;uniform vec3 uMagia;varying vec2 vUv;${ruido}${ouro}
  void main(){
   vec2 p=(vUv-.5)*vec2(uAspecto,1.);float t=uTempo;
   vec2 q=p*1.25+vec2(3.1,1.7);
   vec2 w=vec2(nuvem(q+t*.05),nuvem(q+vec2(5.2,1.3)-t*.04));
   vec2 r=vec2(nuvem(q+2.6*w+vec2(1.7,9.2)+t*.07),nuvem(q+2.6*w+vec2(8.3,2.8)-t*.06));
   float f=nuvem(q*vec2(1.5,.8)+3.4*r);
   float veio=pow(max(1.-abs(f*2.-1.),0.),9.),dobra=pow(max(1.-abs(r.x*2.-1.),0.),6.);
   vec3 azul=vec3(.012,.115,.125),roxo=vec3(.075,.04,.21);
   vec3 cor=mix(azul,roxo,smoothstep(.38,.66,w.x+p.y*.28))*(.25+1.5*f*f)+mix(vec3(.02,.3,.3),vec3(.16,.12,.42),r.y)*(veio*.55+dobra*.2);
   cor*=mix(.22,1.15,smoothstep(-.6,.45,p.y+.25*p.x));
   if(uFluxo>0.){
    // Fumaça clara que escorre da mão para a borda esquerda.
    vec2 m=(uMao-.5)*vec2(uAspecto,1.),d=p-m;float s=max(-d.x,0.);
    float larg=.05+s*.42,y=(d.y+s*.42+(w.y-.5)*.3*min(1.,s*3.))/larg;
    float g=nuvem(vec2(s*2.2+t*.9,y*1.1)+2.8*r),fio=pow(max(1.-abs(g*2.-1.),0.),5.);
    float forma=smoothstep(1.25,.1,abs(y))*smoothstep(0.,.06,s);
    vec3 c=mix(uMagia*vec3(.35,.4,.38),vec3(.72,.95,.72),smoothstep(.42,.75,g))*(.25+g*.8)+vec3(.8,1.,.82)*fio*.7;
    cor=mix(cor,c*(.55+.6*fio),forma*uFluxo*smoothstep(.22,.5,g+.12));
   }
   if(uOuro>0.){
    vec2 c=(uCentro-.5)*vec2(uAspecto,1.),d=(p-c)/uAlto;
    // Floresta escura e azulada em volta, clareada pela coluna.
    float perto=exp(-abs(d.x)*2.1)*smoothstep(-.5,.3,d.y);
    cor=mix(cor,cor*vec3(.55,.62,.55)+vec3(.42,.15,.035)*perto*(.2+f),uOuro);
    vec2 g=vec2(d.x*.9,clamp(d.y*.82+.04,0.,1.6));
    vec4 k=turbilhao(vec2(g.x,min(g.y,1.4)),t*.8,smoothstep(-.05,.06,d.y));
    float chao=exp(-pow(d.y*7.+.25,2.))*exp(-d.x*d.x*2.4);
    cor=mix(cor,vec3(0.),k.a*uOuro*.8)+k.rgb*uOuro+vec3(.8,.42,.13)*chao*uOuro*(.35+.5*f);
   }
   cor*=uK*mix(1.,.55,smoothstep(.35,1.05,length(p*vec2(.75,1.))));
   gl_FragColor=vec4(cor,1.);${saida}
  }`})),-10)

 // ---------- véu de tela ----------
 const uT={uCor:u(new T.Color(2.1,1.75,1.05)),uA:u(0)}
 const veu=poe(new T.Mesh(cheio,new T.ShaderMaterial({uniforms:uT,transparent:true,depthTest:false,depthWrite:false,vertexShader:inteira,
  fragmentShader:`uniform vec3 uCor;uniform float uA;varying vec2 vUv;void main(){gl_FragColor=vec4(uCor,uA);${saida}}`})),90)

 return {espiritos,raio,uRaio:uR,coluna,fita,chama,vazio,veu,malhas,
  passo(dt){
   andaEspiritos(dt)
   if(mR.visible&&uTempo.value>ateQuando)mR.visible=false
   fita.visible=uF.uForca.value>.002;vazio.visible=uV.uK.value>.001;veu.visible=uT.uA.value>.002
   chama.visible=chama.material.uniforms.uForca.value>.002;coluna.visible=coluna.material.uniforms.uForca.value>.002
  }}
}
