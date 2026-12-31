// Diana Stanley: a chama da vela, os olhos no escuro do capuz e os objetos das cenas dela.
// Adornos acompanham o corpo em 3D o tempo todo. O resto só aparece durante uma cena.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {curva,limita,mistura} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const FOGO=[1.35,.62,.17],PAVIO=V(0,.113,0)

// ---------- a chama ----------
// Uma lâmina de fogo que sempre olha para a câmera e se inclina contra o movimento da mão.
const vChama=`uniform vec3 uCima,uVento;uniform float uTam;varying vec2 vUv;
void main(){vUv=uv;vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float s=length(modelMatrix[0].xyz)*uTam;
 vec3 c=normalize(uCima),d=normalize(cross(c,cameraPosition-o));
 vec3 p=o+d*(uv.x-.5)*s*.17+c*(uv.y-.16)*s*.24+uVento*pow(max(uv.y-.16,0.),1.6)*s*.24;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
const fChama=`uniform float uTempo,uForca,uSemente;uniform vec3 uCor;varying vec2 vUv;${ruido}
void main(){vec2 p=vec2((vUv.x-.5)*2.,(vUv.y-.16)/.84);float t=uTempo+uSemente,h=clamp(p.y,0.,1.);
 float alto=.62+.06*sin(t*9.)+.05*(ruido(vec2(t*6.,2.))-.5),k=p.y/alto;
 p.x+=(ruido(vec2(p.y*3.-t*3.2,uSemente))-.5)*.30*h;
 float larg=.20*pow(max(1.-k,0.),.75)*pow(max(k+.10,0.),.42)*1.75,x=abs(p.x);
 float f=smoothstep(larg,larg*.35,x)*step(0.,1.-k)*smoothstep(-.10,-.02,p.y);
 float miolo=smoothstep(larg*.62,0.,x)*smoothstep(1.,.25,k);
 vec3 c=uCor*f*1.5+mix(uCor,vec3(1.3,1.12,.8),.72)*miolo*1.5;
 c=mix(c,vec3(.10,.22,.9)*f*.8,smoothstep(.16,-.04,p.y)*.75);
 float r=length(vec2(p.x*.95,(p.y-.26)*1.02));c+=uCor*(exp(-r*r*16.)*.26+exp(-r*r*5.5)*.07)*(.92+.08*sin(t*13.))*smoothstep(1.,.72,max(abs(vUv.x-.5),abs(vUv.y-.5))*2.);
 gl_FragColor=vec4(c*uForca,f*.55*min(uForca,1.));${saida}}`
export function chama(uTempo,semente=0){
 const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{uTempo,uForca:u(1),uTam:u(1),uSemente:u(semente),uCor:u(new T.Color(...FOGO)),uCima:u(V(0,1,0)),uVento:u(V())},vertexShader:vChama,fragmentShader:fChama,...soma}))
 m.frustumCulled=false;m.renderOrder=23;m.u=m.material.uniforms;return m
}

// ---------- os olhos no escuro ----------
// Dois ovais amarelos de desenho animado. uAbre fecha as pálpebras, uSusto os aperta em > <, uOlha move os dois.
const fOlhos=`uniform float uTempo,uForca,uAbre,uSusto,uRiso;uniform vec2 uOlha;varying vec2 vUv;
float traco(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){vec2 p=(vUv-.5)*vec2(2.,1.);float lado=sign(p.x);p-=uOlha*vec2(.09,.10);lado=p.x<0.?-1.:1.;vec2 q=vec2(abs(p.x)-.36,p.y);
 float cresce=1.+.10*lado*uOlha.x;vec2 e=vec2(.158,.285*max(uAbre,.05))*cresce;
 float d=(length(q/e)-1.)*min(e.x,e.y);
 // Rindo, a pálpebra de baixo sobe e o olho vira um arco.
 float arco=(length((q+vec2(0.,.19))/vec2(.25,.24))-1.)*.24;d=mix(d,max(d,-arco),step(.01,uRiso)*smoothstep(0.,1.,uRiso));
 vec2 s=vec2(q.x*1.,p.y);float ap=min(traco(s,vec2(.13,.15),vec2(-.12,0.)),traco(s,vec2(-.12,0.),vec2(.13,-.15)))-.036;
 d=mix(d,ap,smoothstep(.35,.65,uSusto));
 float f=smoothstep(.018,-.018,d),halo=exp(-max(d,0.)*11.)*.34+exp(-max(d,0.)*4.)*.06;
 vec3 c=mix(vec3(1.5,.86,.13),vec3(1.75,1.5,.72),smoothstep(0.,-.10,d))*f*1.15+vec3(1.,.52,.08)*halo*(1.-f);
 c*=smoothstep(1.,.8,max(abs(vUv.x-.5),abs(vUv.y-.5))*2.);
 gl_FragColor=vec4(c*uForca*(.95+.05*sin(uTempo*3.1)),f*uForca);${saida}}`

const liso=(t,a,b)=>curva.suave(limita((t-a)/(b-a)))
// Instantes do clipe em que ela pisca, e a força do olhar para cada lado.
const PISCA=[.55,2.40,2.62,3.58,4.92,6.35,6.55]
export function adornosDaDiana(corpo,compila=()=>{}){
 const mao=corpo.osso('vela'),cabeca=corpo.osso('cabeca'),fogo=chama(corpo.u.uTempo,Math.random()*9),fu=fogo.u
 fogo.position.copy(PAVIO);mao.add(fogo)
 const olhos=new T.Mesh(new T.PlaneGeometry(.232,.122,12,1),new T.ShaderMaterial({uniforms:{uTempo:corpo.u.uTempo,uForca:u(0),uAbre:u(1),uSusto:u(0),uRiso:u(0),uOlha:u(new T.Vector2())},vertexShader:`varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z-=p.x*p.x*3.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:fOlhos,...soma}))
 olhos.position.set(0,.064,.114);olhos.renderOrder=23;olhos.frustumCulled=false;olhos.visible=false;cabeca.add(olhos)
 const eu=olhos.material.uniforms,antes=V(),agora=V(),vel=V(),q=new T.Quaternion(),cor=new T.Color();let acesa=1,vazio=0,novo=true
 compila(fogo);compila(olhos)
 return {passo(dt){
  const c=corpo,t=c.tempo,n=c.clipe,quer=n==='atrasada',U=c.u
  if(!c.raiz.visible){fogo.visible=olhos.visible=false;vazio=0;U.uVazio.value=0;U.uVela.value.w=0;novo=true;return}
  // Encolhida no manto, as mãos somem lá dentro, e o punhal com elas.
  vazio=limita(vazio+(quer?dt/.9:-dt/.5));U.uVazio.value=quer?curva.suave(limita((vazio-.35)/.65)):curva.suave(vazio);c.arma(!(quer&&vazio>.55||!quer&&vazio>.55)&&!c.semPunhal)
  c.joia(n==='amuleto'&&t>.27&&t<1.37)
  // Os olhos se acendem quando o rosto já sumiu.
  const f=quer?liso(vazio,.86,1):liso(vazio,.7,1);olhos.visible=f>.01&&c.vivo!==false
  if(olhos.visible){
   let fecha=0;for(const p of PISCA)fecha=Math.max(fecha,1-limita(Math.abs(t-p)/.085))
   const nasce=liso(vazio,.9,1),frio=Math.max(liso(t,1.12,1.24)*(1-liso(t,1.72,1.9)),liso(t,5.12,5.24)*(1-liso(t,5.68,5.86)))
   eu.uForca.value=f*(1-U.uDissolve.value);eu.uAbre.value=Math.max(.06,(1-fecha)*mistura(.2,1,nasce));eu.uSusto.value=quer?frio:0;eu.uRiso.value=liso(t,6.7,6.9)*(1-liso(t,7.5,7.7))
   eu.uOlha.value.set(quer?liso(t,2.45,2.66)*(1-liso(t,3.3,3.6))-liso(t,3.64,3.86)*(1-liso(t,4.5,4.75)):0,quer?.35*liso(t,.6,.9)*(1-liso(t,1.0,1.15)):0)
  }
  // A chama: some quando a vela cai, e a mão rápida a deita para trás.
  const morta=n==='morte'&&t>.78;acesa=limita(acesa+(morta?-dt/.16:dt/.5));if(n==='entrada')acesa=Math.min(acesa,liso(t,.55,1.1))
  const forca=c.vela.forca*acesa*(1-U.uDissolve.value)*(1-U.uForma.value),tam=c.vela.tam*(.75+.25*acesa)
  fogo.getWorldPosition(agora);if(novo){antes.copy(agora);novo=false}
  if(dt>0){vel.lerp(antes.sub(agora).multiplyScalar(1/dt),Math.min(1,dt*7));antes.copy(agora)}
  fogo.visible=forca>.02;fu.uForca.value=forca;fu.uTam.value=tam;fu.uVento.value.copy(vel).multiplyScalar(.55).clampLength(0,1.3);fu.uCima.value.set(0,1,0).applyQuaternion(c.pose.getWorldQuaternion(q))
  fu.uCor.value.lerp(cor.setRGB(...(c.vela.cor||FOGO)),Math.min(1,dt*6))
  U.uVela.value.set(agora.x,agora.y+.09,agora.z,forca*tam*(quer?.75:1)*.85*(.93+.07*Math.sin(U.uTempo.value*11)));U.uVelaCor.value.copy(fu.uCor.value)
 }}
}

// ---------- o símbolo da perdição ----------
// Os traços da ficha, na ordem em que o raio os risca: x, y e largura em 700 avos.
const TRACOS=[
 [[408,95,40],[384,150,52],[356,205,56],[336,262,54],[348,330,58],[366,410,58],[368,480,54],[345,540,50],[295,566,42],[250,552,32],[230,520,20],[229,490,7]],
 [[345,292,42],[290,280,42],[236,262,46],[204,296,44],[170,340,40],[158,376,38],[174,412,36],[205,424,30],[233,412,20],[249,380,6]],
 [[238,254,36],[205,228,28],[170,200,18],[132,172,5]],
 [[252,252,30],[276,205,24],[290,160,16],[298,108,5]],
 [[366,312,42],[430,304,38],[490,286,36],[545,270,30],[590,278,18],[620,300,5]],
 [[472,298,34],[456,345,36],[462,396,36],[488,440,34],[522,460,28],[545,448,18],[557,424,6]],
 [[480,284,22],[483,240,15],[485,193,4]]]
const RISCO=(()=>{
 const l=[];let total=0
 TRACOS.forEach((t,n)=>{for(let i=1;i<t.length;i++){const [x0,y0,w0]=t[i-1],[x1,y1,w1]=t[i],c=Math.hypot(x1-x0,y1-y0);l.push({x0,y0,w0,x1,y1,w1,c,de:total,n});total+=c}})
 for(const s of l){s.de/=total;s.ate=s.de+s.c/total}return l
})()
// Onde está a ponta do traço em k, de 0 a 1, com o centro do símbolo no zero e raio 1.
export function pontaDoRisco(k,v=V()){const s=RISCO.find(s=>k<=s.ate)||RISCO.at(-1),q=limita((k-s.de)/(s.ate-s.de));return v.set((mistura(s.x0,s.x1,q)-368)/330,0,(mistura(s.y0,s.y1,q)-340)/330)}
export const comecos=()=>TRACOS.map((_,n)=>RISCO.find(s=>s.n===n).de)
function telaDoSimbolo(){
 const L=1024,el=document.createElement('canvas');el.width=el.height=L;const c=el.getContext('2d'),e=L/700*.94,o=x=>L/2+x*e;c.fillStyle='#000';c.fillRect(0,0,L,L)
 // Azul: a queimadura em volta. Vermelho: o traço. Verde: a hora em que ele é riscado.
 c.globalCompositeOperation='lighter';c.filter='blur(26px)';c.strokeStyle='rgb(0,0,235)';c.lineCap='round'
 for(const s of RISCO){c.lineWidth=(s.w0+s.w1)*.5*e+34;c.beginPath();c.moveTo(o(s.x0-368),o(s.y0-340));c.lineTo(o(s.x1-368),o(s.y1-340));c.stroke()}
 c.filter='none';const fina=document.createElement('canvas');fina.width=fina.height=L;const f=fina.getContext('2d')
 for(const s of RISCO){const n=Math.ceil(s.c/2);for(let i=0;i<=n;i++){const k=i/n;f.fillStyle=`rgb(255,${Math.round(255*mistura(s.de,s.ate,k))},0)`;f.beginPath();f.arc(o(mistura(s.x0,s.x1,k)-368),o(mistura(s.y0,s.y1,k)-340),mistura(s.w0,s.w1,k)*.5*e,0,7);f.fill()}}
 c.drawImage(fina,0,0);const t=new T.CanvasTexture(el);t.colorSpace=T.NoColorSpace;t.anisotropy=8;return t
}

export async function criarObjetosDiana(cena,comum,{textura}={}){
 const {uTempo}=comum,todos=[],plano=new T.PlaneGeometry(1,1),cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uni,vert,frag,ordem=22,extra={})=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(1,1,1)),...uni},vertexShader:vert,fragmentShader:frag,...soma,...extra}));m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;m.u=m.material.uniforms;cena.add(m);todos.push(m);return m}
 const noChao=m=>{m.rotation.x=-Math.PI/2;return m},arte=telaDoSimbolo()
 // O símbolo riscado no chão. uK: quanto já foi riscado. uFrio: de aço derretido a carvão. uAceso: a perdição acorda nele.
 const novoSimbolo=()=>noChao(cria(plano,{uMapa:u(arte),uK:u(0),uFrio:u(0),uAceso:u(0),uEsvai:u(0)},vertPlano,`uniform sampler2D uMapa;uniform float uK,uFrio,uAceso,uEsvai;${cabeca}
  void main(){vec2 p=vUv+(vec2(nuvem(vUv*26.),nuvem(vUv*26.+7.))-.5)*.012;vec3 a=texture2D(uMapa,p).rgb;float n=nuvem(vUv*17.),g=ruido(vUv*90.);
   float ordem=a.g/max(a.r,.004),feito=step(ordem,uK)*step(.001,uK),t=smoothstep(.34,.62,a.r+(g-.5)*.22)*feito;
   float novo=exp(-max(uK-ordem,0.)*9.)*feito,halo=a.b*smoothstep(0.,.55,uK),carvao=halo*smoothstep(.15,.75,halo+(n-.5)*.7);
   float veia=pow(max(1.-abs(nuvem(vUv*12.+uTempo*.10)*2.-1.),0.),6.),brasa=(1.-uFrio)*.9+.10+uFrio*veia*.8;
   vec3 quente=mix(vec3(1.5,.34,.08),uCor*1.5+vec3(.5),novo*(1.-uFrio))*brasa;
   vec3 vivo=vec3(2.1,.16,.06)*(.62+.5*veia+.2*sin(uTempo*5.+ordem*9.));
   vec3 c=t*mix(quente,vivo,uAceso)+uCor*novo*halo*.8*(1.-uFrio)+vec3(1.3,.10,.03)*halo*uAceso*.35*(1.-t);
   c+=vec3(1.4,.42,.10)*step(.93,g)*halo*(1.-t)*(1.-uFrio)*.8;
   float some=smoothstep(uEsvai*1.3-.3,uEsvai*1.3,n);
   gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*uForca*some,clamp(carvao*.86+t*.9,0.,.94)*uForca*some);}`,7))
 const simbolos=Array.from({length:3},novoSimbolo)
 // A tempestade vista de baixo: nuvens que giram, com clarões por dentro e um olho no meio.
 const ceu=noChao(cria(plano,{uGira:u(0),uFlash:u(0),uOlho:u(0),uOnde:u(new T.Vector2(.2,.1))},vertPlano,`uniform float uGira,uFlash,uOlho;uniform vec2 uOnde;${cabeca}
  void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float g=uGira+2.6/(r*2.4+.35);vec2 q=mat2(cos(g),-sin(g),sin(g),cos(g))*p;
   float n=nuvem(q*2.6+vec2(uTempo*.05,3.)),m=nuvem(q*6.2-uTempo*.09+n*2.),d=smoothstep(.22,.78,n*.68+m*.42);
   float luz=exp(-dot(p-uOnde,p-uOnde)*7.)*uFlash,borda=pow(max(1.-abs(n*2.-.95),0.),5.);
   vec3 c=mix(vec3(.030,.030,.055),vec3(.16,.15,.22),d*d)+uCor*(luz*(.06+1.9*pow(1.-d,1.7)*(.35+m))+borda*luz*1.5+.05*borda);
   float olho=smoothstep(.30,.02,r)*uOlho;c+=uCor*olho*(.7+.6*m)+vec3(1.)*pow(olho,3.)*.8;
   float al=smoothstep(1.,.48,r+(n-.5)*.35);gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*al*uForca,al*uForca*(.55+.42*d));}`,21))
 // Chuva: riscos em um cilindro em volta da cena.
 const chuva=cria(new T.CylinderGeometry(3.6,3.6,7,40,1,true).translate(0,3.5,0),{},vertPlano,`${cabeca}
  float fios(vec2 p,float s){p*=vec2(s,s*.055);p.y+=uTempo*(1.5+.35*sorte(vec2(floor(p.x),1.)))+sorte(vec2(floor(p.x),4.))*9.;vec2 i=floor(p),f=fract(p);float h=sorte(i);return step(.62,h)*smoothstep(.10,.0,abs(f.x-.5))*smoothstep(0.,.25,f.y)*smoothstep(.9,.5,f.y)*h;}
  void main(){vec2 p=vUv;p.x+=p.y*.02;float f=fios(p,130.)+.6*fios(p+3.3,210.);float al=f*smoothstep(1.,.7,vUv.y)*smoothstep(0.,.12,vUv.y);gl_FragColor=vec4(uCor*al*uForca,al*.12*uForca);${saida}}`,25)
 // Fumaça de horror, que obedece a um ponto que a suga.
 const fumos=Array.from({length:4},(_,i)=>cria(plano,{uSobe:u(1),uFecha:u(0),uSemente:u(i*3.7)},vertPlano,`uniform float uSobe,uFecha,uSemente;${cabeca}
  void main(){vec2 p=(vUv-vec2(.5,.0))*vec2(2.,1.);float y=p.y,ab=mistura(uFecha,y);p.x/=max(ab,.06);
   vec2 q=vec2(p.x*1.3+uSemente,y*2.2-uTempo*uSobe);float n=nuvem(q+nuvem(q*1.7+uTempo*.3)*1.1),m=nuvem(q*2.7+4.);
   float d=smoothstep(.30,.75,n*.75+m*.35)*smoothstep(1.,.30,abs(p.x)+.4*(n-.5))*smoothstep(0.,.16,y)*smoothstep(1.,.25,length(vec2((vUv.x-.5)*2.,(y-.42)*1.7))+.35*(m-.5));
   float veio=pow(max(1.-abs(m*2.-1.),0.),7.);vec3 c=vec3(.012,.006,.018)+uCor*(veio*.8+.10*n);
   gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*d*uForca,d*uForca*.93);}`.replace('void main(){vec2 p=(vUv-vec2(.5','float mistura(float k,float y){return mix(1.,.10+.9*y*y,k);}\n  void main(){vec2 p=(vUv-vec2(.5'),22))
 // Os encapuzados. Um retângulo em pé, com a figura da folha e a vela na mão dela.
 const folha=textura?await textura().catch(()=>null):null,FIG=[[.8235,.7083],[.5699,.7002],[.3061,.7132]]
 const cultos=Array.from({length:6},(_,i)=>{
  const f=i%3,m=cria(plano,{uMapa:u(folha),uFig:u(f),uVela:u(new T.Vector2(...FIG[f])),uAcesa:u(0),uSurge:u(0),uSemente:u(i*2.3)},vertPlano,`uniform sampler2D uMapa;uniform float uFig,uAcesa,uSurge,uSemente;uniform vec2 uVela;${cabeca}
   void main(){vec2 p=vUv;p.x+=.006*sin(uTempo*1.3+uSemente)*p.y;vec4 t=texture2D(uMapa,vec2((clamp(p.x,.004,.996)+uFig)/3.,p.y));vec2 d=(p-uVela)*vec2(.95,1.9);
    float treme=.90+.10*ruido(vec2(uTempo*7.,uSemente)),n=nuvem(p*vec2(3.,5.)+vec2(uSemente,-uTempo*.35)),so=smoothstep(uSurge*1.35-.35,uSurge*1.35,1.-n*.6-.4*p.y);float vis=(1.-so)*step(.001,uSurge)*smoothstep(.02,.38,p.y+.12*n);
    vec3 luz=uCor*uAcesa*treme*1.25+vec3(.14,.17,.30)*.5;vec3 c=t.rgb*luz;
    gl_FragColor=vec4(c,1.);${saida}
    gl_FragColor=vec4(gl_FragColor.rgb*t.a*vis*uForca,t.a*vis*uForca);}`,20.5)
  const fogo=chama(uTempo,i*1.7);fogo.visible=false;cena.add(fogo);todos.push(fogo);const lado=V(),cima=V()
  // Põe a figura de pé em p, com a altura dada, virada para a câmera.
  return {m,u:m.u,fogo,poe(p,q,alto,vira=1){m.visible=true;lado.set(1,0,0).applyQuaternion(q);cima.set(0,1,0).applyQuaternion(q);m.quaternion.copy(q);m.scale.set(alto*.5*vira,alto,1);m.position.copy(p).addScaledVector(cima,alto*.5);
    fogo.position.copy(p).addScaledVector(lado,(FIG[f][0]-.5)*alto*.5*vira).addScaledVector(cima,FIG[f][1]*alto-alto*.004);fogo.scale.setScalar(alto/1.9);fogo.u.uCima.value.copy(cima)},
   luz(k,cor){m.u.uAcesa.value=k;m.u.uCor.value.setRGB(...cor);fogo.u.uCor.value.setRGB(...cor.map((v,j)=>v*[1.05,1,.9][j]));fogo.u.uForca.value=k*m.u.uForca.value;fogo.visible=k>.02&&m.visible},
   some(){m.visible=fogo.visible=false}}
 })
 // Um símbolo pequeno que voa: sai das perdições e entra nos dados.
 const glifos=Array.from({length:8},()=>cria(plano,{uMapa:u(arte)},vertPlano,`uniform sampler2D uMapa;${cabeca}
  void main(){vec3 a=texture2D(uMapa,vec2(vUv.x,vUv.y)).rgb;float t=smoothstep(.35,.65,a.r),v=.75+.35*nuvem(vUv*7.+uTempo);vec3 c=uCor*t*v+vec3(.9,.5,.4)*t*.35+uCor*a.b*.35;gl_FragColor=vec4(c*uForca,(t*.5+a.b*.18)*uForca);${saida}}`,26))
 // Círculo de cera derretida e chama, para a defesa.
 const cera=noChao(cria(plano,{uK:u(0),uAceso:u(0),uFrio:u(0)},vertPlano,`uniform float uK,uAceso,uFrio;${cabeca}
  void main(){vec2 p=(vUv-.5)*2.;float a=atan(p.x,p.y),k=fract(a/6.2831853+.5),r=length(p)+(nuvem(vec2(a*2.6,3.))-.5)*.05,feito=step(k,uK);
   float d=abs(r-.80),l=.030+.018*nuvem(vec2(a*7.,1.)),t=smoothstep(l,l*.55,d)*feito,ponta=exp(-abs(uK-k)*26.)*step(k,uK+.01);
   float chama=exp(-d*15.)*feito*(.6+.6*nuvem(vec2(a*9.,uTempo*3.)));
   float raios=smoothstep(.012,.004,abs(abs(sin(a*3.5))*r-.31))*step(r,.79)*smoothstep(.9,1.,uK)*.8;
   vec3 c=vec3(.75,.55,.32)*t*(.25+.75*smoothstep(l,0.,d))+uCor*(chama*uAceso*.75+t*uAceso*.8+raios*uAceso)+vec3(1.,.8,.5)*ponta*t*1.4+uCor*uAceso*.10*smoothstep(.8,.2,r)*smoothstep(.9,1.,uK);
   gl_FragColor=vec4(c*uForca,(t*.9+chama*.15*uAceso)*uForca);${saida}}`,8))
 return {simbolos,ceu,chuva,fumos,cultos,glifos,cera,prontos:()=>todos}
}
