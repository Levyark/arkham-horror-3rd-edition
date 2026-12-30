// Formas usadas pelas cartas com efeito próprio: esfera de contenção, Símbolo Ancestral, névoa, fios de luz e fogo.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {runa,tela} from './ambiente.js'

const u=v=>({value:v})
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}

// O símbolo da carta: estrela torta de cinco pontas com um olho, dentro de um disco.
function simbolo(c,tam){
 const m=tam/2,r=tam*.45,traco=(k,f)=>{c.lineWidth=tam*k;c.beginPath();f();c.stroke()}
 const ponta=(i,k=1)=>{const a=-Math.PI/2+.16+i*Math.PI*2/5,q=r*k*(1+.05*Math.sin(i*2.6+1));return [m+Math.cos(a)*q,m+Math.sin(a)*q]}
 traco(.008,()=>c.arc(m,m,r*.86,0,7));traco(.004,()=>c.arc(m,m,r*.8,0,7))
 traco(.017,()=>{for(let i=0;i<=5;i++){
  const [x,y]=ponta(i%5),a=-Math.PI/2+.16+(i-.5)*Math.PI*2/5
  if(i)c.lineTo(m+Math.cos(a)*r*.44,m+Math.sin(a)*r*.44);i?c.lineTo(x,y):c.moveTo(x,y)
 }})
 traco(.005,()=>{for(let i=0;i<5;i++){c.moveTo(...ponta(i,.95));c.lineTo(...ponta(i+2,.95))}})
 traco(.011,()=>{c.moveTo(m-r*.3,m);c.quadraticCurveTo(m,m-r*.27,m+r*.3,m);c.quadraticCurveTo(m,m+r*.27,m-r*.3,m)})
 traco(.009,()=>c.arc(m,m,r*.11,0,7));c.fillStyle='#fff';c.beginPath();c.arc(m,m,r*.045,0,7);c.fill()
}

export function criarMagia(cena,comum){
 const {uTempo}=comum
 const plano=new T.PlaneGeometry(1,1)
 const cria=(geo,uniforms,vertexShader,fragmentShader,ordem=21)=>{
  const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(1,1,1)),...uniforms},vertexShader,fragmentShader,...soma}))
  m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;cena.add(m);return m
 }
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`

 // Esfera: casca de luz que fecha de baixo para cima, com três círculos de runas e ondas onde algo bate.
 const faixa=tela(1024,(c,tam)=>{for(let k=0;k<3;k++)for(let i=0;i<26;i++){c.lineWidth=5;runa(c,(i+.5)*tam/26,tam*(k+.5)/3,tam*.055,0,i*1.7+k*9+1)}})
 faixa.wrapS=T.RepeatWrapping
 const esfera=cria(new T.SphereGeometry(1,64,40),{uAbre:u(1),uFaixa:u(faixa),uAneis:u(new T.Vector3()),uGolpes:u(Array.from({length:4},()=>new T.Vector4(0,1,0,9)))},
  `varying vec3 vL,vN,vP;void main(){vL=position;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*position);gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uAbre;uniform vec3 uCor,uAneis;uniform vec4 uGolpes[4];uniform sampler2D uFaixa;varying vec3 vL,vN,vP;${ruido}
  float cinta(vec3 p,vec3 eixo,float giro,float linha){
   // Um círculo de runas em volta de um eixo inclinado.
   vec3 e=normalize(eixo),a=normalize(cross(e,vec3(.3,1.,.2))),b=cross(e,a);
   float h=dot(p,e),ang=atan(dot(p,b),dot(p,a))/6.2832;
   float dentro=smoothstep(.115,.105,abs(h));
   float t=texture2D(uFaixa,vec2(ang*2.+giro,(linha+clamp(h/.23+.5,0.,1.))/3.)).r*dentro;
   return t*1.5+exp(-pow((abs(h)-.125)*90.,2.))*1.1;
  }
  void main(){
   vec3 L=normalize(vL),V=normalize(cameraPosition-vP);
   float f=pow(max(1.-abs(dot(normalize(vN),V)),0.),2.6);
   float n=nuvem(L.xy*3.+L.z*2.+uTempo*.35);
   float luz=f*(1.1+n*.9)+.035*n;
   luz+=exp(-pow((f-.42)*16.,2.))*.22*n; // segunda casca, por dentro
   luz+=cinta(L,vec3(.12,1.,.1),uTempo*.05,0.)*uAneis.x;
   luz+=cinta(L,vec3(.9,.55,.25),-uTempo*.06,1.)*uAneis.y;
   luz+=cinta(L,vec3(-.8,.6,.45),uTempo*.045,2.)*uAneis.z;
   for(int i=0;i<4;i++){
    float t=uGolpes[i].w;if(t>=1.)continue;
    float d=acos(clamp(dot(L,normalize(uGolpes[i].xyz)),-1.,1.));
    luz+=(exp(-pow((d-t*1.5)*11.,2.))+.6*exp(-pow((d-t*.95)*15.,2.))+exp(-d*7.)*(1.-t))*(1.-t)*(1.-t)*1.5;
   }
   float borda=uAbre*2.2-1.1-L.y+(n-.5)*.25;
   luz*=smoothstep(0.,.06,borda);luz+=exp(-abs(borda)*22.)*.9*step(uAbre,.98)*step(.01,uAbre);
   luz*=smoothstep(-.03,.1,vP.y);
   gl_FragColor=vec4(uCor*luz*uForca,0.);${saida}
  }`)
 let g=0
 esfera.golpe=(mov,dir,ms=900)=>{const q=esfera.material.uniforms.uGolpes.value[g++%4];q.set(dir.x,dir.y,dir.z,0);mov.anima(ms,k=>q.w=k)}

 const texSimbolo=tela(1024,simbolo)
 const estrela=cria(plano,{uTex:u(texSimbolo),uAbre:u(1)},vertPlano,`uniform sampler2D uTex;uniform float uAbre;${cabeca}
  void main(){
   vec2 p=vUv-.5;float r=length(p)*2.;
   float t=texture2D(uTex,vUv).r,halo=texture2D(uTex,vUv,5.).r+texture2D(uTex,vUv,3.).r*.6;
   float abre=smoothstep(uAbre*1.15,uAbre*1.15-.12,r+ruido(p*9.)*.12);
   float beira=exp(-pow((r-uAbre*1.1)*14.,2.))*step(uAbre,.97);
   float f=(t*2.1+halo*.3*(.75+.25*sin(uTempo*6.))+smoothstep(.98,.2,r)*.05)*abre+beira*.8;
   gl_FragColor=vec4((uCor*f+vec3(1.)*t*t*abre*.45)*uForca*smoothstep(1.,.94,r),0.);${saida}}`,24)

 // Névoa: quatro lençóis em alturas diferentes. Saem de uCentro e cobrem a mesa.
 const lencol=new T.PlaneGeometry(19,11).rotateX(-Math.PI/2),camadas=4
 const gN=new T.InstancedBufferGeometry();gN.index=lencol.index;gN.attributes={...lencol.attributes};gN.instanceCount=camadas
 gN.setAttribute('aCam',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:camadas},(_,i)=>i)),1))
 const nevoa=cria(gN,{uRaio:u(0),uCentro:u(new T.Vector3()),uVulto:u(new T.Vector3()),uClaro:u(0)},
  `attribute float aCam;varying vec3 vP;varying float vC;void main(){vC=aCam;vec4 m=modelMatrix*vec4(position+vec3(0.,.1+aCam*.3,0.),1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uRaio,uClaro;uniform vec3 uCor,uCentro,uVulto;varying vec3 vP;varying float vC;${ruido}
  void main(){
   vec2 p=vP.xz;float t=uTempo*(.2+vC*.05);
   vec2 q=p*.62+vC*5.3+vec2(t*.8,-t*.35);q+=1.1*(ruido(q*1.3+t)-.5);
   float n=nuvem(q);
   float d=distance(p,uCentro.xz)+(n-.5)*2.4;
   float cobre=smoothstep(uRaio,uRaio-2.6,d);
   float dens=smoothstep(.34,.8,n)*cobre*(.62-.07*vC);
   float luz=exp(-dot(p-uVulto.xz,p-uVulto.xz)*.32)*uClaro;
   vec3 cor=uCor*(.1+.36*n*n)*(1.+luz*3.2)+vec3(.35,1.,.75)*luz*n*.16;
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*dens*uForca,dens*uForca*.86);
  }`,25)

 // O vulto encapuzado da ilustração: véu claro, capuz vazio e um olho lá dentro.
 const vulto=cria(plano,{uOlho:u(0)},vertPlano,`uniform float uOlho;${cabeca}
  void main(){
   vec2 p=(vUv-vec2(.5,.62))*vec2(2.3,2.6);
   float n=nuvem(p*2.1+vec2(0.,-uTempo*.35)),m=ruido(p*5.+vec2(uTempo*.3,-uTempo*.8));
   p.x+=(n-.5)*.18*(.6-p.y);
   // Capuz pontudo que se alarga em ombros e se perde em fios.
   float larg=.3+.16*smoothstep(.35,-.1,p.y)+.95*pow(max(0.,-p.y-.12),1.25);
   larg*=smoothstep(.86,.42,p.y);
   float corpo=smoothstep(larg+.05,larg-.12,abs(p.x))*smoothstep(-1.45,-.35,p.y+(n-.5)*.9);
   float dobra=.55+.6*pow(abs(sin(p.x*9.+n*5.+p.y*2.)),3.);
   vec2 q=(p-vec2(0.,.2))*vec2(1.,.72);float cova=length(q+vec2((n-.5)*.03,0.));
   float vazio=smoothstep(.215,.17,cova),beira=exp(-pow((cova-.215)*22.,2.));
   vec3 cor=uCor*(.3+.9*smoothstep(-1.2,.6,p.y))*dobra*(.6+.7*m)+vec3(.5,1.,.8)*beira*.75;
   float halo=exp(-dot(p-vec2(0.,.35),p-vec2(0.,.35))*2.3)*.42;
   vec2 o=(p-vec2(.0,.19));o.y+=o.x*.25;
   float palpebra=smoothstep(.05,.0,abs(o.y)+o.x*o.x*4.2-.026*uOlho)*step(.01,uOlho);
   float pupila=smoothstep(.016,.006,abs(o.x))*palpebra;
   cor=mix(cor,vec3(.0,.006,.006),vazio);
   cor+=vec3(3.2,.55,.12)*palpebra*vazio*(1.-pupila)*uOlho;
   float a=clamp(corpo*.82+vazio,0.,1.);
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4((gl_FragColor.rgb*a+uCor*halo*.45*(1.-a))*uForca,a*uForca);
  }`,24)

 // Fios de luz que sobem em espiral.
 const N=11,PASSOS=60,pos=[],idx=[]
 for(let i=0;i<=PASSOS;i++){pos.push(-1,i/PASSOS,0,1,i/PASSOS,0);if(i<PASSOS){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const gF=new T.InstancedBufferGeometry();gF.setAttribute('position',new T.Float32BufferAttribute(pos,3));gF.setIndex(idx);gF.instanceCount=N
 gF.setAttribute('aF',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:N},(_,i)=>[i/N*6.283+.3*Math.sin(i*4.7),.75+.35*Math.abs(Math.sin(i*2.1)),i*2.37,.6+.7*Math.abs(Math.sin(i*3.3+1))]).flat()),4))
 const fios=cria(gF,{uCresce:u(0),uSolta:u(0),uRaio:u(1.1),uAlto:u(2.3)},
  `attribute vec4 aF;uniform float uTempo,uCresce,uSolta,uRaio,uAlto;varying float vS,vX,vF;
  vec3 onde(float s){
   float a=aF.x+s*(3.6+aF.y*1.8)-uTempo*1.5;
   float r=uRaio*(1.-.72*s*s)*aF.y*(1.+.12*sin(s*13.+uTempo*4.+aF.z))+uSolta*(.4+s)*1.6;
   return vec3(cos(a)*r,.05+s*uAlto*aF.y*uCresce,sin(a)*r*.92);
  }
  void main(){
   float s=position.y;vec3 p=onde(s),q=onde(s+.02);
   vec4 a=modelViewMatrix*vec4(p,1.),b=modelViewMatrix*vec4(q,1.);
   vec2 d=normalize(b.xy-a.xy+1e-5);
   float larg=.05*aF.w*sin(3.1416*clamp(s*1.02,0.,1.))*uCresce+.002;
   a.xy+=vec2(-d.y,d.x)*position.x*larg;vS=s;vX=position.x;vF=aF.z;
   gl_Position=projectionMatrix*a;
  }`,
  `uniform float uTempo,uForca,uSolta;uniform vec3 uCor;varying float vS,vX,vF;${ruido}
  void main(){
   float nucleo=exp(-vX*vX*14.),halo=1.-abs(vX);halo*=halo;
   float corre=.45+1.1*pow(ruido(vec2(vS*7.-uTempo*2.6,vF)),2.);
   float f=(nucleo*1.5+halo*.45)*corre*smoothstep(0.,.08,vS)*(1.-uSolta);
   gl_FragColor=vec4((uCor*f+vec3(1.,1.,.7)*nucleo*corre*.5)*uForca*(1.-uSolta),0.);${saida}
  }`,23)

 // Bola de fogo: clara no miolo, laranja na borda, e vira fumaça escura.
 const bolas=Array.from({length:3},()=>cria(plano,{uK:u(0),uSemente:u(0)},vertPlano,`uniform float uK,uSemente;${cabeca}
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p);
   float n=nuvem(p*(2.8-uK*1.2)+vec2(uSemente,-uK*1.7)),m=nuvem(p*6.+uSemente*3.-vec2(0.,uK*2.5));
   float calor=(1.05-r*1.02+(n-.5)*1.15+(m-.5)*.4)-uK*.72;
   float corpo=smoothstep(.1,.38,1.-r+(n-.5)*.85)*smoothstep(1.,.86,r);
   vec3 fogo=mix(vec3(.62,.05,.006),vec3(1.3,.31,.03),smoothstep(.12,.45,calor));
   fogo=mix(fogo,vec3(1.75,.98,.3),smoothstep(.5,.95,calor));
   vec3 fuma=mix(vec3(.012,.01,.009),vec3(.075,.055,.042),n*n);
   float quente=smoothstep(.02,.2,calor);
   vec3 cor=mix(fuma,fogo,quente);
   float a=corpo*(1.-smoothstep(.55,1.,uK));
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*mix(.9,.55,quente))*uForca;
  }`,24))
 let b=0
 // Marca de queimado na madeira.
 const cratera=cria(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
   float raio=.55+.3*ruido(vec2(cos(a),sin(a))*4.)+.12*ruido(vec2(cos(a),sin(a))*17.);
   float m=smoothstep(raio,raio*.35,r),n=nuvem(p*7.);
   float brasa=pow(smoothstep(.5,.72,n),2.)*m*(1.-uK)*(1.-uK);
   gl_FragColor=vec4(vec3(2.4,.5,.06)*brasa*uForca,m*(.86-.3*n)*uForca);
  }`,1)
 cratera.rotation.x=-Math.PI/2

 return {esfera,estrela,nevoa,vulto,fios,cratera,bolas,
  bola(){const m=bolas[b++%bolas.length];m.material.uniforms.uSemente.value=Math.random()*20;return m},
  prontos:()=>[esfera,estrela,nevoa,vulto,fios,cratera,...bolas]}
}
