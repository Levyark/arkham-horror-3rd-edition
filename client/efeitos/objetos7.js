// Objetos da Stella: o caminhão do correio, os envelopes, os carimbos, a tempestade com a chuva que para no ar,
// e o mar da Atraída pelas Brumas, com o rochedo, a casa de janela acesa e as fitas de névoa. Todos servem a stella.js.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {curva,limita,mistura} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const inteira=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
export const NCARTAS=48,NPONTOS=14
// Medidas do caminhão, em metros do modelo: raio da roda, lugar dos pés dela, eixo do volante e lentes. Frente em +z.
export const CAMINHAO={raio:.41,pes:[.34,.72,-.25],rodas:[[.74,.41,1.32],[-.74,.41,1.32],[.74,.41,-1.42],[-.74,.41,-1.42]],farois:[[.5,1,1.7],[-.5,1,1.7]]}

function tela(l,a,fn){const e=document.createElement('canvas');e.width=l;e.height=a;fn(e.getContext('2d'),l,a);const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const acaso=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(77)

// Texto em arco, letra por letra.
function arco(c,s,x,y,r,a0,passo,fora=1){for(const [i,l] of [...s].entries()){const a=a0+(i-(s.length-1)/2)*passo*fora;c.save();c.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);c.rotate(a+fora*Math.PI/2);c.fillText(l,0,0);c.restore()}}

export function criarObjetosStella(cena,comum,{estudio}){
 const {uTempo,uPenumbra}=comum,plano=new T.PlaneGeometry(1,1),tudo=[]
 const poe=(m,ordem=23)=>{m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;cena.add(m);tudo.push(m);return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uniforms,vertexShader,fragmentShader,ordem,mais)=>{
  const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(1),uCor:u(new T.Color(1,1,1)),...uniforms},vertexShader,fragmentShader,...soma,...mais}))
  m.u=m.material.uniforms;return poe(m,ordem)
 }

 // ---------- envelopes ----------
 // Frente, verso e o envelope preto da carta, lado a lado em uma textura só.
 const papel=tela(1536,320,c=>{
  const base=(x,a,b)=>{const g=c.createLinearGradient(x,0,x+512,320);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(x,0,512,320);c.globalAlpha=.07;for(let i=0;i<900;i++){c.fillStyle=acaso()<.5?'#6b4a20':'#fff';c.fillRect(x+acaso()*512,acaso()*320,1+acaso()*7,1)}c.globalAlpha=1}
  base(0,'#efe2c2','#d9c59a');c.strokeStyle='#5b4a34';c.lineWidth=5;c.lineCap='round'
  for(const [y,l] of [[178,210],[212,250],[246,160]]){c.beginPath();c.moveTo(170,y);for(let x=0;x<l;x+=9)c.quadraticCurveTo(172+x+4,y-6+acaso()*10,170+x+9,y+acaso()*3);c.stroke()}
  c.fillStyle='#a5261c';c.fillRect(400,26,82,96);c.fillStyle='#efe2c2';c.fillRect(408,34,66,80);c.fillStyle='#a5261c';c.beginPath();c.ellipse(441,70,22,27,0,0,7);c.fill();c.fillRect(408,98,66,10)
  c.strokeStyle='#2b2a35';c.lineWidth=4;c.globalAlpha=.8;for(const r of [52,38]){c.beginPath();c.arc(346,76,r,0,7);c.stroke()}for(let i=0;i<4;i++){c.beginPath();c.moveTo(392,48+i*18);c.bezierCurveTo(420,36+i*18,450,62+i*18,496,46+i*18);c.stroke()}c.globalAlpha=1
  base(512,'#e7d8b4','#cbb588');c.strokeStyle='rgba(90,66,34,.55)';c.lineWidth=4;c.beginPath();c.moveTo(512,6);c.lineTo(768,196);c.lineTo(1024,6);c.moveTo(512,316);c.lineTo(716,150);c.moveTo(1024,316);c.lineTo(820,150);c.stroke()
  const g=c.createRadialGradient(760,182,4,768,190,36);g.addColorStop(0,'#d8402c');g.addColorStop(1,'#6d100b');c.fillStyle=g;c.beginPath();for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,r=33+4*Math.sin(i*2.7);c.lineTo(768+Math.cos(a)*r,192+Math.sin(a)*r)}c.fill()
  // O que veio das brumas: papel molhado, só com o nome.
  base(1024,'#b9c9c6','#7f9896');c.globalAlpha=.25;for(let i=0;i<26;i++){c.fillStyle=acaso()<.5?'#3c5558':'#dbe8e4';c.beginPath();c.ellipse(1024+acaso()*512,acaso()*320,20+acaso()*60,8+acaso()*22,acaso()*3,0,7);c.fill()}c.globalAlpha=1;c.fillStyle='#131a24';c.font='italic 118px Georgia,serif';c.textAlign='center';c.fillText('Stella',1280,196)
 })
 const geoC=new T.PlaneGeometry(1,.625,8,4),iC=new T.InstancedBufferAttribute(new Float32Array(NCARTAS*3),3)
 geoC.setAttribute('aQ',iC) // qual face, quanto dobra, quanto brilha
 const cartas=new T.InstancedMesh(geoC,new T.ShaderMaterial({uniforms:{uTempo,uPenumbra,uTex:u(papel)},side:T.DoubleSide,
  vertexShader:`attribute vec3 aQ;uniform float uTempo;varying vec2 vUv;varying vec3 vN,vP,vQ;void main(){vUv=uv;vQ=aQ;vec3 p=position;float w=p.x*3.+uTempo*13.+aQ.x*2.+float(gl_InstanceID)*1.7;p.z+=aQ.y*(.10*sin(w)+p.x*p.x*.7);
   vec3 n=normalize(vec3(-aQ.y*(.3*cos(w)+1.4*p.x),0.,1.));vec4 m=modelMatrix*instanceMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform sampler2D uTex;uniform float uPenumbra;varying vec2 vUv;varying vec3 vN,vP,vQ;void main(){vec3 N=normalize(vN);bool f=gl_FrontFacing;if(!f)N=-N;float x=vQ.x>1.5&&f?2.:(vQ.x>.5)!=f?0.:1.;
   vec3 c=texture2D(uTex,vec2(((f?vUv.x:1.-vUv.x)*.99+.005+x)/3.,vUv.y)).rgb;float l=.34+.75*max(dot(N,normalize(vec3(-.3,1.,.5))),0.)+.2*max(dot(N,normalize(cameraPosition-vP)),0.);c*=l*mix(1.,.62,uPenumbra);c+=c*vec3(1.4,.95,.45)*vQ.z;gl_FragColor=vec4(c,1.);${saida}}`}),NCARTAS)
 poe(cartas,9);cartas.count=NCARTAS
 const voando=Array.from({length:NCARTAS},()=>({livre:true})),M=new T.Matrix4(),nada=new T.Matrix4().makeScale(0,0,0),Q=new T.Quaternion(),E=new T.Euler()
 for(let i=0;i<NCARTAS;i++)cartas.setMatrixAt(i,nada)
 // guia(t, c): em t segundos de vida, escreve c.p, c.r ou c.q, c.e (tamanho), c.brilho e c.dobra.
 cartas.solta=({guia,vida=1.5,face=0,dobra=.35,atraso=0})=>{const c=voando.find(c=>c.livre);if(!c)return null;Object.assign(c,{livre:false,t:-atraso,vida,guia,face,dobra,brilho:0,p:V(),r:V(),q:null,e:.3});cartas.visible=true;return c}
 cartas.limpa=()=>{voando.forEach((c,i)=>{c.livre=true;cartas.setMatrixAt(i,nada)});cartas.instanceMatrix.needsUpdate=true;cartas.visible=false}

 // ---------- carimbos ----------
 const tinta=(fn)=>tela(512,512,(c)=>{c.fillStyle='#000';c.fillRect(0,0,512,512);c.fillStyle=c.strokeStyle='#fff';c.textAlign='center';c.textBaseline='middle';fn(c)})
 const roda=(cima,meio,baixo)=>tinta(c=>{c.lineWidth=13;c.beginPath();c.arc(256,256,226,0,7);c.stroke();c.lineWidth=6;c.beginPath();c.arc(256,256,150,0,7);c.stroke();c.font='bold 50px Georgia,serif';arco(c,cima,256,256,188,-Math.PI/2,.215);arco(c,baixo,256,256,188,Math.PI/2,.215,-1);c.font='bold 62px Georgia,serif';c.fillText(meio[0],256,228);c.font='bold 40px Georgia,serif';c.fillText(meio[1],256,286)})
 const TINTAS={arkham:roda('ARKHAM',['19 26','ENTREGUE'],'★ MASS. ★'),devolve:tinta(c=>{c.translate(256,256);c.rotate(-.14);c.lineWidth=16;c.strokeRect(-236,-104,472,208);c.lineWidth=5;c.strokeRect(-216,-84,432,168);c.font='900 72px Georgia,serif';c.fillText('DEVOLVER',0,-32,410);c.font='900 48px Georgia,serif';c.fillText('AO REMETENTE',0,40,410)})}
 const carimbos=Array.from({length:7},()=>{const m=cria(plano,{uTex:u(TINTAS.arkham),uK:u(1)},vertPlano,`uniform sampler2D uTex;uniform float uK;${cabeca}void main(){float t=texture2D(uTex,vUv).r,n=nuvem(vUv*9.);t*=smoothstep(.22,.42,n+.12);float h=texture2D(uTex,vUv,4.).r;float a=t*uForca;gl_FragColor=vec4(uCor*(t*(.8+1.8*(1.-uK))+h*(.10+.9*(1.-uK)))*uForca,a*.8);${saida}}`,12);m.tinta=n=>{m.u.uTex.value=TINTAS[n];return m};return m})
 let nc=0;const carimbo=(n,p,tam,cor,chao=true)=>{const m=carimbos[nc++%carimbos.length].tinta(n);m.position.copy(p);m.rotation.set(chao?-Math.PI/2:0,0,0);m.scale.set(tam,tam,1);m.u.uCor.value.setRGB(...cor);m.u.uForca.value=1;m.u.uK.value=0;m.visible=true;return m}

 // ---------- medalha ----------
 // A concentração gasta ou ganha, em uma moeda de latão com o símbolo da proficiência.
 const nenhuma=tela(8,8,c=>{c.fillStyle='#888';c.fillRect(0,0,8,8)})
 const medalha=cria(plano,{uTex:u(nenhuma),uAcende:u(0),uSome:u(0)},vertPlano,`uniform sampler2D uTex;uniform float uAcende,uSome;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),n=nuvem(vUv*5.),falta=n-uSome*1.05+.03;if(r>1.||uSome>0.&&falta<0.)discard;
  float aro=smoothstep(.84,.88,r),luz=.55+.6*dot(normalize(vec3(p*(aro>.5?1.:.35),.8)),normalize(vec3(-.4,.7,.6)));vec4 t=texture2D(uTex,(p*.62)+.5);vec3 c=mix(mix(vec3(.10,.065,.035),t.rgb,t.a*smoothstep(.8,.76,r)),vec3(.86,.58,.22)*(.8+.2*sin(a*60.)),aro)*luz;
  c+=uCor*uAcende*(.25+.8*aro+.7*t.a*dot(t.rgb,vec3(.33)));c+=vec3(2.6,1.3,.35)*smoothstep(.09,0.,falta)*step(.001,uSome);float s=smoothstep(1.,.97,r)*uForca;gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*s,s);}`,27);medalha.nenhuma=nenhuma

 // ---------- chuva ----------
 // Os pingos têm relógio próprio: a cena pode freá-los e deixá-los parados no ar.
 const N=1500,geoG=new T.InstancedBufferGeometry().copy(plano);geoG.instanceCount=N;geoG.setAttribute('aG',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:N*4},()=>acaso())),4))
 const uG={uRelogio:u(0),uVel:u(1),uCentro:u(V()),uVento:u(1.6),uOuro:u(0),uClarao:u(0),uCaixa:u(V(11,6,8))}
 const chuva=cria(geoG,uG,`attribute vec4 aG;uniform vec3 uCentro,uCaixa;uniform float uRelogio,uVel,uVento,uTempo;varying vec2 vUv;varying float vA,vS;
  void main(){vUv=uv;vS=aG.w;float y=uCaixa.y*(1.-fract(aG.y+uRelogio*(.8+.5*aG.w)));vec3 d=normalize(vec3(-uVento,-7.,uVento*.12)),p=vec3((aG.x-.5)*uCaixa.x,y,(aG.z-.5)*uCaixa.z);p.x+=(y-uCaixa.y*.5)*uVento/7.;
   vec4 c=viewMatrix*vec4(p+uCentro,1.);vec2 t=normalize((viewMatrix*vec4(d,0.)).xy);float comp=mix(.05,.46+.3*aG.w,clamp(uVel,0.,1.)),larg=mix(.024,.0085,clamp(uVel*1.5,0.,1.))*(.7+.7*aG.w);
   c.xy+=t*position.y*comp+vec2(t.y,-t.x)*position.x*larg*2.;vA=smoothstep(0.,.5,y)*smoothstep(1.1,2.6,-c.z);gl_Position=projectionMatrix*c;}`,
  `uniform float uOuro,uClarao,uVel;varying float vA,vS;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float redondo=max(0.,1.-dot(p,p)),risco=(1.-p.x*p.x)*smoothstep(1.,.2,abs(p.y)),f=mix(redondo*1.6,risco,clamp(uVel*1.5,0.,1.));
   vec3 c=mix(vec3(.50,.52,.74)*(.55+1.6*uClarao),vec3(2.1,1.45,.55)*(.6+.8*vS),uOuro);gl_FragColor=vec4(c*f*vA*uForca*.62,0.);${saida}}`,21)
 // Anéis dos pingos no chão molhado, com o reflexo do céu.
 const molhado=cria(plano,{uRelogio:uG.uRelogio,uClarao:uG.uClarao,uOuro:uG.uOuro},vertPlano,`uniform float uRelogio,uClarao,uOuro;${cabeca}
  float aneis(vec2 p,float s){vec2 i=floor(p),f=fract(p)-.5;float h=sorte(i+s),t=fract(uRelogio*2.2+h),r=length(f-(vec2(sorte(i+s+3.),sorte(i+s+7.))-.5)*.5);return exp(-pow((r-t*.34)*34.,2.))*(1.-t)*step(.25,h);}
  void main(){float r=length(vUv-.5)*2.,m=smoothstep(1.,.45,r);vec2 p=vUv*11.;float a=aneis(p,1.)+aneis(p*1.37+3.,9.)+aneis(p*.8+7.,5.),poca=smoothstep(.42,.62,nuvem(vUv*5.));
   vec3 c=vec3(.34,.36,.55)*a*(.5+uClarao)+poca*(vec3(.05,.045,.09)+vec3(.75,.62,1.)*uClarao*.5+vec3(1.2,.75,.28)*uOuro*.3*nuvem(vUv*12.+uTempo*.2));gl_FragColor=vec4(c*m*uForca,poca*m*uForca*.42);${saida}}`,6);molhado.rotation.x=-Math.PI/2
 // O teto de nuvens. uAbre rasga um clarão no meio.
 const nuvens=cria(plano,{uAbre:u(0),uClarao:uG.uClarao,uRaio:u(new T.Vector2(.7,.5))},vertPlano,`uniform float uAbre,uClarao;uniform vec2 uRaio;${cabeca}
  void main(){vec2 p=(vUv-.5)*vec2(3.,1.6);float t=uTempo*.09;vec2 w=vec2(nuvem(p*1.5+t),nuvem(p*1.5+vec2(5.,3.)-t));float n=nuvem(p*1.9+w*1.9+vec2(t*2.,0.)),f=nuvem(p*5.+w*2.-vec2(t*3.,0.));
   float borda=smoothstep(1.,.35,length((vUv-.5)*2.*vec2(1.,1.15))+(n-.5)*.7);
   vec2 q=(vUv-vec2(.5,.36))*vec2(3.,1.9);float furo=uAbre*1.25-length(q)-(n-.45)*.95*smoothstep(0.,.3,uAbre),dentro=smoothstep(-.02,.22,furo),beira=exp(-pow((furo+.02)*7.,2.))*smoothstep(0.,.1,uAbre);
   vec3 c=mix(vec3(.018,.014,.034),vec3(.20,.165,.29),pow(n,1.6)*(.4+.9*f));c+=vec3(.9,.75,1.25)*uClarao*exp(-pow(length((vUv-uRaio)*vec2(3.,1.6))*1.5,2.))*(.3+n*1.6);
   c=mix(c,vec3(.55,.38,.22)*(.4+n),uAbre*.55)+vec3(2.2,1.35,.5)*beira*(.35+n);float a=borda*(1.-dentro)*uForca*(.88+.12*n);gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,4)
 // Os feixes de sol que descem pelo rasgo.
 const feixes=cria(plano,{},vertPlano,`${cabeca}void main(){vec2 p=vec2((vUv.x-.5)*2.,1.-vUv.y);float larg=mix(.13,.62,p.y),x=p.x/larg,a=atan(p.x,p.y+.35);float r=.35+.9*pow(ruido(vec2(a*16.,uTempo*.25)),2.)+.4*ruido(vec2(a*42.,-uTempo*.4));
  float f=smoothstep(1.,.25,abs(x))*r*smoothstep(0.,.1,p.y)*smoothstep(1.,.62,p.y)*(.9-.35*p.y);f*=.8+.4*nuvem(vec2(vUv.x*6.,vUv.y*3.+uTempo*.15));gl_FragColor=vec4(uCor*f*uForca,0.);${saida}}`,20)
 // Postes de telégrafo ao longe, que só os relâmpagos mostram.
 const silhueta=tela(1024,512,c=>{c.fillStyle='#000';c.fillRect(0,0,1024,512);c.strokeStyle=c.fillStyle='#fff';c.lineCap='round';const ps=[[150,470,.8],[420,480,1.05],[800,490,1.35]]
  for(const [x,y,e] of ps){c.lineWidth=13*e;c.beginPath();c.moveTo(x,y);c.lineTo(x+7*e,y-330*e);c.stroke();for(const h of [300,258]){c.lineWidth=9*e;c.beginPath();c.moveTo(x-72*e,y-(h+5)*e);c.lineTo(x+86*e,y-(h-5)*e);c.stroke();for(const k of [-64,-34,40,74]){c.lineWidth=6*e;c.beginPath();c.moveTo(x+k*e,y-h*e);c.lineTo(x+k*e,y-(h+20)*e);c.stroke()}}}
  c.lineWidth=2.4;for(const k of [-64,-34,40,74])for(const h of [320,278])for(let i=-1;i<3;i++){const a=ps[i]||[-140,470,.7],b=ps[i+1]||[1200,500,1.6];c.beginPath();c.moveTo(a[0]+k*a[2],a[1]-h*a[2]);c.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1]-h*a[2],b[1]-h*b[2])+46,b[0]+k*b[2],b[1]-h*b[2]);c.stroke()}})
 const postes=cria(plano,{uTex:u(silhueta),uClarao:uG.uClarao},vertPlano,`uniform sampler2D uTex;uniform float uClarao;${cabeca}void main(){float t=texture2D(uTex,vUv).r,m=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x)*smoothstep(0.,.25,vUv.y),h=nuvem(vUv*vec2(5.,3.)+uTempo*.1);
  vec3 c=vec3(.42,.30,.62)*(1.-t)*h*uClarao*smoothstep(.9,.2,vUv.y)*.7;float a=t*m*uForca*(.35+.65*min(uClarao*2.,1.));gl_FragColor=vec4(c*m*uForca+vec3(.010,.008,.020)*a,a);${saida}}`,3)

 // ---------- fitas de bruma ----------
 // Uma fita macia que passa por pontos dados. uAte faz a ponta avançar; o miolo corre como fumaça.
 const geoF=new T.PlaneGeometry(1,1,150,1),vertFita=`uniform vec3 uP[${NPONTOS}];uniform float uTempo,uSem,uLarg,uOnda,uPonta;varying vec2 vUv;varying float vD,vE;
  vec3 onde(float s){float x=clamp(s,0.,.9999)*${NPONTOS-1}.;int i=int(x);float f=fract(x);vec3 a=uP[max(i-1,0)],b=uP[i],c=uP[min(i+1,${NPONTOS-1})],d=uP[min(i+2,${NPONTOS-1})];
   return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f)+uOnda*vec3(sin(s*9.-uTempo*.9+uSem),.6*cos(s*11.-uTempo*1.1+uSem),sin(s*7.+uTempo*.7+uSem*2.));}
  void main(){vUv=uv;vec3 c=onde(uv.x),t=onde(min(uv.x+.006,1.))-onde(max(uv.x-.006,0.));vec4 m=viewMatrix*vec4(c,1.);vec2 d=(viewMatrix*vec4(t,0.)).xy;float q=length(d)/max(length(t),1e-5);vE=smoothstep(.10,.55,q);d=d/max(length(d),1e-4);
   float l=uLarg*mix(1.,uPonta,uv.x)*(.45+.55*sin(uv.x*3.14159))*(.8+.35*sin(uv.x*17.+uSem*3.))*mix(.35,1.,vE);m.xy+=vec2(-d.y,d.x)*(uv.y-.5)*2.*l;vD=-m.z;gl_Position=projectionMatrix*m;}`
 const fitas=Array.from({length:6},(_,i)=>cria(geoF,{uP:u(Array.from({length:NPONTOS},()=>V())),uSem:u(i*2.31),uLarg:u(.5),uPonta:u(1),uOnda:u(.1),uAte:u(0),uDe:u(0)},vertFita,`uniform float uAte,uSem,uDe;varying float vD,vE;${cabeca}
  void main(){float y=(vUv.y-.5)*2.,s=vUv.x;vec2 q=vec2(s*9.-uTempo*.55+uSem,y*.8+uSem);float n=nuvem(q),f=nuvem(vec2(s*26.-uTempo*1.1,y*2.6+n*2.+uSem));
   float p=exp(-pow(y*1.7+(n-.5)*.9,2.)*2.)*.75+exp(-pow(y*3.6+(f-.5)*1.3,2.)*2.)*.55;p*=smoothstep(1.,.6,abs(y))*(.4+.9*f);p*=smoothstep(uAte,uAte-.10,s)*smoothstep(uDe-.001,uDe+.10,s)*smoothstep(.25,1.3,vD)*smoothstep(1.,.9,s)*smoothstep(0.,.06,s)*vE;
   vec3 c=uCor*(.55+.6*f+.35*n);float a=clamp(p*uForca,0.,1.);gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*.62);}`,25+i*.05))
 fitas.forEach(f=>f.traca=l=>{const c=new T.CatmullRomCurve3(l,false,'centripetal');f.u.uP.value.forEach((p,i)=>c.getPointAt(i/(NPONTOS-1),p));return f})
 // Névoa sobre a tela inteira, a que apaga tudo na passagem de uma cena para a outra.
 const cega=cria(new T.PlaneGeometry(2,2),{uAspecto:u(1.78)},inteira,`uniform float uAspecto;${cabeca}void main(){vec2 p=(vUv-.5)*vec2(uAspecto,1.);float t=uTempo*.16;vec2 w=vec2(nuvem(p*1.8+t),nuvem(p*1.8+vec2(4.,8.)-t));float n=nuvem(p*2.2+w*2.2-vec2(t*2.,0.));
  float a=smoothstep(1.02-uForca*1.12,1.36-uForca*1.05,n*.62+.42*length(p)+.12);a=max(a,smoothstep(.82,1.,uForca));vec3 c=uCor*(.45+.75*n);gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,60,{depthTest:false})

 // ---------- a ilha ----------
 // Em metros do modelo, com a Stella no fim do cais e a ilha à frente dela, em +z.
 const LONGE=50,ilha=new T.Group();ilha.visible=false;cena.add(ilha)
 const uI={uTempo,uK:u(1),uJanela:u(0),uNevoa:u(new T.Color(.085,.19,.225)),uFoco:u(V()),uS:u(1),uFlash:u(0)},meus=[]
 const dela=(geo,mais,vs,fs,ordem,op)=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uI,...mais},vertexShader:vs,fragmentShader:fs,...op}));m.u=m.material.uniforms;m.frustumCulled=false;m.renderOrder=ordem;ilha.add(m);meus.push(m);return m}
 const ceu=dela(new T.PlaneGeometry(2,2),{uCentro:u(new T.Vector2(.5,.6)),uAspecto:u(1.78),uEsc:u(1)},inteira,`uniform float uTempo,uAspecto,uK,uEsc;uniform vec2 uCentro;varying vec2 vUv;${ruido}
  void main(){vec2 p=(vUv-uCentro)*vec2(uAspecto,1.)*uEsc;float t=uTempo*.02;
   // Faixas de nuvem deitadas, com a clareira pálida atrás da casa.
   vec2 q=vec2(p.x*1.05+t*2.,p.y*3.1);vec2 w=vec2(nuvem(q*.9+t),nuvem(q*.9+vec2(6.,2.)));float n=nuvem(q*1.15+w*1.35),f=nuvem(q*2.9+w*2.+vec2(-t*3.,0.)),bola=nuvem(p*vec2(3.2,3.6)+w*.9+9.);
   float luz=exp(-dot(p*vec2(1.05,2.1)-vec2(.0,.13),p*vec2(1.05,2.1)-vec2(.0,.13))*2.6);float cobre=smoothstep(.36,.66,n+.12*f+.22*smoothstep(.05,-.25,p.y)*bola);
   vec3 claro=mix(vec3(.11,.25,.29),vec3(.62,.90,.92),luz*(.75+.5*f)),escuro=mix(vec3(.020,.050,.066),vec3(.12,.225,.25),pow(n,1.4)*(.5+f));
   vec3 c=mix(claro,escuro,cobre*(1.-.55*luz));c*=mix(1.,.55,smoothstep(.25,.95,length(p*vec2(.7,1.))));c=mix(c,vec3(.13,.26,.295),smoothstep(.12,-.16,p.y)*.75);gl_FragColor=vec4(c*uK,1.);${saida}}`,-10,{depthTest:false,depthWrite:false})
 // O mar: quatro ondas somadas, espuma nas cristas e na beira da rocha.
 const mar=dela(new T.PlaneGeometry(190,150,230,190).rotateX(-Math.PI/2),{uJ:u(V())},`uniform float uTempo;varying vec3 vP,vN;varying float vH;uniform float uS;
  void onda(inout vec3 p,inout vec3 n,vec2 x,vec2 d,float l,float a,float v){float k=6.2832/l,f=k*dot(d,x)-uTempo*v;p+=vec3(d.x*cos(f),sin(f),d.y*cos(f))*a;n-=vec3(d.x*k*a*cos(f),k*a*sin(f)*.7,d.y*k*a*cos(f));}
  void main(){vec3 p=position,n=vec3(0.,1.,0.);vec2 x=p.xz;onda(p,n,x,normalize(vec2(.3,-1.)),17.,.62,1.05);onda(p,n,x,normalize(vec2(-.8,-1.)),9.5,.34,1.5);onda(p,n,x,normalize(vec2(1.,-.35)),6.1,.19,1.9);onda(p,n,x,normalize(vec2(.1,-1.)),3.4,.09,2.7);
   vH=p.y;vN=normalize(n);vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uK,uJanela,uS;uniform vec3 uNevoa,uFoco,uJ;varying vec3 vP,vN;varying float vH;${ruido}
  void main(){vec2 x=vP.xz/uS;float d=distance(cameraPosition,vP)/uS;vec2 w=vec2(nuvem(x*.55+uTempo*.10),nuvem(x*.55+vec2(9.,2.)-uTempo*.08))-.5;vec2 g=vec2(ruido(x*2.1+w*3.+uTempo*.6)-.5,ruido(x*2.1+w*3.+17.-uTempo*.5)-.5);vec3 N=normalize(vN+vec3(w.x*1.1+g.x*.5,0.,w.y*1.1+g.y*.5)*smoothstep(80.,6.,d));
   vec3 O=normalize(cameraPosition-vP),R=reflect(-O,N);float fr=pow(1.-max(dot(N,O),0.),4.);
   vec3 c=mix(vec3(.004,.022,.045),vec3(.018,.12,.155),smoothstep(-.8,1.1,vH))+vec3(.18,.36,.40)*fr*.75+vec3(.55,.85,.88)*pow(max(R.y*.75+R.z*.55*0.+max(R.z,0.)*.5,0.),7.)*.22;
   float veio=1.-abs(nuvem(x*1.15+w*2.6+vec2(0.,uTempo*.13))*2.-1.);float crista=smoothstep(.45,1.15,vH)*smoothstep(.62,.95,veio+.12);
   vec2 r=(x-uFoco.xz)/vec2(21.,6.6);float beira=length(r),perto=exp(-pow(max(beira-1.,0.)*4.6,2.))*(.55+.7*ruido(x*.6-vec2(0.,uTempo*.5)));float esp=crista*.6+pow(max(veio,0.),7.)*.30+perto*smoothstep(.35,.85,veio+.15*sin(uTempo*1.1+x.x*.3))*1.15;c=mix(c,vec3(.42,.66,.70),clamp(esp,0.,1.)*.85);
   // O rastro da janela sobre a água, até o cais.
   float tr=exp(-pow((x.x-uJ.x/uS)/(1.1+.05*d),2.))*smoothstep(uJ.z/uS,uJ.z/uS-20.,x.y);c+=vec3(1.5,.95,.22)*tr*uJanela*pow(max(.5+N.x*2.5+g.y,0.),3.)*.32;
   c=mix(c,uNevoa*1.05,smoothstep(16.,86.,d)*.88);gl_FragColor=vec4(c*uK,1.);${saida}}`,-9)
 mar.position.set(0,-1.15,38)
 const fragPedra=`uniform sampler2D uTex;uniform float uK,uJanela,uS,uFlash;uniform vec3 uNevoa,uJ,uTom;uniform float uNeb;varying vec2 vUv;varying vec3 vP;${ruido}void main(){vec3 c=texture2D(uTex,vUv).rgb*uTom;float d=distance(cameraPosition,vP)/uS;float j=distance(vP,uJ)/uS;c+=c*vec3(3.2,1.9,.4)*uJanela*exp(-j*j*.22)*2.2;float baixo=smoothstep(4.5,-1.5,vP.y/uS)*uNeb;
  c=mix(c,uNevoa*1.15,clamp(smoothstep(12.,120.,d)*.55*uNeb+baixo*(.25+.5*nuvem(vP.xy/uS*.35+uTempo2*.08)),0.,1.));gl_FragColor=vec4(c*uK,1.);${saida}}`.replace('uniform float uNeb;','uniform float uNeb,uTempo;').replace('uTempo2','uTempo')
 const vertPedra=`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`
 const janelaP=V(.25,12.53,LONGE-2.24+.1),uJ=u(V())
 mar.u.uJ=uJ
 const janela=dela(plano,{uTex:u(null)},vertPedra,`uniform float uTempo,uJanela,uK;varying vec2 vUv;varying vec3 vP;${ruido}void main(){float n=.85+.15*ruido(vec2(uTempo*3.,2.));vec2 p=vUv-.5;vec3 c=mix(vec3(.02,.03,.035),vec3(3.4,2.35,.55)*(1.1-dot(p,p)*1.6)*n,uJanela);
  // Alguém passa atrás da cortina.
  float s=smoothstep(.10,.05,abs(p.x-.34*sin(uTempo*.55)))*smoothstep(.36,.28,p.y)+smoothstep(.09,.07,length(p-vec2(.34*sin(uTempo*.55),.30)));c*=1.-.55*clamp(s,0.,1.)*uJanela;gl_FragColor=vec4(c*uK,1.);${saida}}`,-5)
 janela.position.copy(janelaP);janela.rotation.y=Math.PI;janela.scale.set(.62,.78,1)
 const halo=dela(plano,{},vertPlano,`uniform float uJanela,uTempo;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float f=(exp(-r*r*9.)*.55+pow(max(1.-r,0.),3.)*.35)*uJanela*(.9+.1*sin(uTempo*2.));gl_FragColor=vec4(vec3(1.5,1.,.24)*f,0.);${saida}}`,-4,{...soma,depthTest:false});halo.position.copy(janelaP).add(V(0,0,-.4));halo.scale.setScalar(7)
 // Bancos de névoa no pé da rocha e sobre a água.
 const bancos=[[-13,1.2,LONGE-9,30,7,.8],[12,1.4,LONGE-10,32,8,.75],[0,.2,LONGE-15,40,5,.7],[-9,.1,22,26,4,.5],[11,-.1,13,20,3.4,.45],[-5,-.5,5,13,2.4,.4]].map(([x,y,z,l,a,k],i)=>{const m=dela(plano,{uSem:u(i*4.7),uCheia:u(k)},vertPlano,`uniform float uTempo,uK,uSem,uCheia;varying vec2 vUv;${ruido}void main(){vec2 p=(vUv-.5)*2.,q=vUv*vec2(3.4,1.4)+uSem;vec2 w=vec2(nuvem(q+uTempo*.05),nuvem(q-uTempo*.04+3.));float n=nuvem(q*1.3+w*1.6+vec2(uTempo*.06,0.)),a=smoothstep(.25,.78,n)*smoothstep(1.,.2,length(p))*uCheia*uK;gl_FragColor=vec4(mix(vec3(.10,.21,.24),vec3(.34,.50,.52),n),1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*.9);}`,-3+i*.1,{...soma});m.position.set(x,y,z);m.scale.set(l,a,1);return m})
 Object.assign(ilha,{u:uI,ceu,mar,janela,halo,bancos,meus,janelaP,LONGE,uJ,cais:null,
  vira(q){halo.quaternion.copy(q);for(const b of bancos)b.quaternion.copy(q)},
  // Põe a ilha em volta de um ponto da mesa, na escala dela.
  poe(p,s){ilha.position.copy(p);ilha.scale.setScalar(s);uI.uS.value=s;ilha.updateMatrixWorld(true);uJ.value.copy(janelaP).multiplyScalar(s).add(p);uI.uFoco.value.set(p.x/s,0,p.z/s+LONGE)}})

 // ---------- os modelos ----------
 const ler=new GLTFLoader(),uni=estudio.uniformes([0,-3.4,0,7.4/2.4]),caminhao=new T.Group();caminhao.visible=false;cena.add(caminhao)
 const baseVolante=new T.Quaternion(),giroVolante=new T.Quaternion(),eixoVolante=new T.Vector3(0,1,0) // o eixo da coluna é o Y da peça
 Object.assign(caminhao,{u:uni,rodas:[],volante:null,cones:[],pronto:false,forca:1})
 const cone=i=>{const m=new T.Mesh(new T.CylinderGeometry(.09,1.05,4.6,40,1,true).translate(0,-2.3,0).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0)},vertexShader:`varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
   fragmentShader:`uniform float uTempo,uForca;varying vec2 vUv;varying vec3 vN,vP;${ruido}void main(){float b=pow(abs(dot(normalize(vN),normalize(cameraPosition-vP))),1.5),l=vUv.y;float f=b*l*l*l*(.22+.3*nuvem(vP.xz*1.5+vec2(uTempo*.3,vP.y)))*smoothstep(.02,.25,vP.y);gl_FragColor=vec4(vec3(1.5,1.08,.42)*f*uForca,0.);${saida}}`,...soma}))
  m.position.set(...CAMINHAO.farois[i]);m.rotation.x=.07;m.frustumCulled=false;m.renderOrder=20;caminhao.add(m);caminhao.cones.push(m);return m}
 cone(0);cone(1)
 let vindo=null
 // Carrega o caminhão e a ilha só quando a Stella está na mesa.
 async function traz(eco,compila=()=>{}){
  return vindo??=(async()=>{
   const [c,b]=await Promise.all([ler.loadAsync('/investigadores/caminhao'+(eco?'-eco':'')+'.glb'),ler.loadAsync('/investigadores/brumas.glb')])
   c.scene.traverse(o=>{if(o.isMesh&&o.material.name==='luz')o.material.emissive.setRGB(3.2,2.1,.75)});estudio.palco();estudio.vesteTudo(c.scene,uni,()=>'');caminhao.add(c.scene);caminhao.modelo=c.scene
   for(let i=0;i<4;i++){const r=c.scene.getObjectByName('roda'+i);r.rotation.order='YXZ';r.casa=r.rotation.y;r.userData.lado=i%2?-1:1;caminhao.rodas.push(r)}
   caminhao.volante=c.scene.getObjectByName('volante');if(caminhao.volante)baseVolante.copy(caminhao.volante.quaternion)
   b.scene.traverse(o=>{if(!o.isMesh)return;const t=o.material.map,cais=o.name==='cais';if(o.name==='janela'){o.visible=false;return}t.anisotropy=8
    o.material=new T.ShaderMaterial({uniforms:{...uI,uTex:u(t),uJ,uTom:u(new T.Color(cais?.95:1,cais?.95:1,cais?1:1)),uNeb:u(cais?0:1)},vertexShader:vertPedra,fragmentShader:fragPedra});o.frustumCulled=false;o.renderOrder=-6;meus.push(o);if(cais)ilha.cais=o})
   const corpo=new T.Group();corpo.add(...[...b.scene.children]);corpo.rotation.y=Math.PI
   // O cais fica com ela; a rocha e a casa vão para longe.
   for(const o of [...corpo.children])if(o.name!=='cais')o.position.z-=LONGE
   ilha.add(corpo)
   for(const o of [caminhao,ilha,...tudo])await compila(o)
   caminhao.pronto=true
  })().catch(e=>{vindo=null;console.warn('Caminhão da Stella ausente ·',e.message)})
 }
 // Gira as rodas pelo caminho andado e vira as da frente com o volante.
 caminhao.roda=(ang,vira,giro)=>{caminhao.rodas.forEach((r,i)=>{r.rotation.y=r.casa+(i<2?vira:0);r.rotation.x=ang*r.userData.lado});if(caminhao.volante)caminhao.volante.quaternion.copy(baseVolante).multiply(giroVolante.setFromAxisAngle(eixoVolante,giro))}
 // De que lado vai o volante: 1 à esquerda de quem dirige, -1 à direita.
 caminhao.senta=l=>{if(caminhao.volante)caminhao.volante.position.x=Math.abs(caminhao.volante.position.x)*l}
 caminhao.farol=f=>{uni.uOlhos.value=.12+f;for(const c of caminhao.cones)c.material.uniforms.uForca.value=f*caminhao.forca}
 caminhao.mostra=v=>{if(caminhao.modelo)estudio.acende(caminhao.modelo,v);caminhao.visible=v}

 function passo(dt){
  uG.uRelogio.value+=dt*uG.uVel.value*1.7
  if(!cartas.visible)return
  let vivos=0
  voando.forEach((c,i)=>{
   if(c.livre)return
   c.t+=dt;vivos++
   if(c.t>=c.vida){c.livre=true;cartas.setMatrixAt(i,nada);return}
   if(c.t<0){cartas.setMatrixAt(i,nada);return}
   c.guia(c.t,c);M.compose(c.p,c.q||Q.setFromEuler(E.set(c.r.x,c.r.y,c.r.z)),new T.Vector3().setScalar(Math.max(1e-4,c.e)));cartas.setMatrixAt(i,M);iC.setXYZ(i,c.face,c.dobra,c.brilho)
  })
  cartas.instanceMatrix.needsUpdate=iC.needsUpdate=true;if(!vivos)cartas.visible=false
 }
 return {medalha,cartas,carimbo,carimbos,chuva,gota:uG,molhado,nuvens,feixes,postes,fitas,cega,ilha,caminhao,traz,passo,prontos:()=>tudo}
}
