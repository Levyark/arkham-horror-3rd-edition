// Objetos do Calvin: mãos de espírito, rasto e lume do punhal, a alma puxada do alvo, a bolha, a criatura do fim dos tempos,
// o fogo no peito, a sombra do Mensageiro e as fichas de dano e de horror. Todos servem a calvin.js.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const inteira=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
// Ruído em volume, para o que tem corpo.
const ruido3=`
float sorte3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(sorte3(i),sorte3(i+vec3(1,0,0)),f.x),mix(sorte3(i+vec3(0,1,0)),sorte3(i+vec3(1,1,0)),f.x),f.y),mix(mix(sorte3(i+vec3(0,0,1)),sorte3(i+vec3(1,0,1)),f.x),mix(sorte3(i+vec3(0,1,1)),sorte3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float nuvem3(vec3 p){return ruido3(p)*.5+ruido3(p*2.1+4.)*.27+ruido3(p*4.3+9.)*.15+ruido3(p*8.9+2.)*.08;}`
export const NMAOS=10,NOLHOS=11,NGARRAS=4,PG=6

// imagem: função que recebe o nome do arquivo em private/art e devolve a textura carregada.
export async function criarObjetos6(cena,comum,imagem){
 const {uTempo}=comum,plano=new T.PlaneGeometry(1,1),tudo=[]
 const poe=(m,ordem=23)=>{m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;cena.add(m);tudo.push(m);return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uniforms,vertexShader,fragmentShader,ordem,mais)=>{
  const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(1),uCor:u(new T.Color(1,1,1)),...uniforms},vertexShader,fragmentShader,...soma,...mais}))
  m.u=m.material.uniforms;return poe(m,ordem)
 }

 // ---------- mãos ----------
 // mao.bin: a mão do próprio Calvin com o antebraço, aberta e fechada. Dedos em +y, palma em +z, pulso na origem.
 const geoMao=new T.BufferGeometry()
 try{
  const r=await fetch('/mao.bin');if(!r.ok)throw Error(r.status)
  const b=await r.arrayBuffer(),[n,t]=new Uint32Array(b,0,2),parte=i=>new T.BufferAttribute(new Float32Array(b,8+i*n*12,n*3),3)
  geoMao.setAttribute('position',parte(0));geoMao.setAttribute('normal',parte(1));geoMao.setAttribute('aFecha',parte(2));geoMao.setAttribute('aNorFecha',parte(3));geoMao.setIndex(new T.BufferAttribute(new Uint32Array(b,8+n*48,t),1))
 }catch(e){console.warn('Mãos ausentes ·',e.message);geoMao.setAttribute('position',new T.Float32BufferAttribute([],3))}
 const vertMao=`attribute vec3 aFecha,aNorFecha;uniform float uTempo,uAgarra,uSem,uLongo;varying vec3 vN,vP,vL;
 void main(){
  vec3 p=mix(position,aFecha,uAgarra),n=normalize(mix(normal,aNorFecha,uAgarra));
  // O antebraço se alonga e ondula como fumaça.
  float b=min(p.y+.01,0.);p.x-=b*.42;p.z-=b*.27;vL=p;p.y+=b*(uLongo-1.);
  float s=-b*uLongo;p.x+=s*.16*sin(s*7.-uTempo*4.+uSem);p.z+=s*.13*sin(s*6.-uTempo*3.3+uSem*2.);
  float dedo=smoothstep(.07,.17,p.y);p.z+=dedo*.012*sin(uTempo*5.+uSem+p.x*60.);
  vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*m;
 }`
 const maos=Array.from({length:NMAOS},(_,i)=>{
  const us={uAgarra:u(0),uSem:u(i*2.17),uLongo:u(2.4),uClaro:u(new T.Color(.85,1,.86)),uCobre:u(.5)}
  const m=cria(geoMao,us,vertMao,`uniform float uTempo,uForca,uSem,uCobre;uniform vec3 uCor,uClaro;varying vec3 vN,vP,vL;${ruido}
  void main(){
   vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float borda=pow(max(1.-abs(dot(N,O)),0.),1.6);
   float n=nuvem(vec2(vL.x*22.+uSem,vL.y*9.-uTempo*1.5)),fio=nuvem(vec2(vL.x*46.+uSem,vL.y*8.-uTempo*2.2));
   float some=smoothstep(-.25,-.02,vL.y+(n-.5)*.14);
   float luz=borda*1.15+.12+.34*fio*fio+.22*max(dot(N,vec3(.1,.95,.3)),0.);
   vec3 c=mix(uCor*.8,uClaro,clamp(luz*luz*.95,0.,1.))*luz;float a=some*uForca;
   gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*clamp(uCobre+borda*.2,0.,1.));
  }`,24,{side:T.FrontSide,depthFunc:T.LessEqualDepth})
  // Primeiro a profundidade: só a pele mais próxima aparece.
  const f=new T.Mesh(geoMao,new T.ShaderMaterial({uniforms:m.u,vertexShader:vertMao,fragmentShader:`varying vec3 vL;uniform float uForca;void main(){if(vL.y<-.16||uForca<.2)discard;gl_FragColor=vec4(0.);}`,colorWrite:false}))
  f.frustumCulled=false;f.renderOrder=23.5;m.add(f);return m
 })

 // ---------- rasto do punhal ----------
 // Uma folha que passa por onde a lâmina passou. ponto(a,b) guarda o cabo e a ponta de agora.
 const NR=44,gR=new T.BufferGeometry(),pR=new Float32Array(NR*6),iR=[]
 gR.setAttribute('position',new T.BufferAttribute(pR,3).setUsage(T.DynamicDrawUsage));gR.setAttribute('aS',new T.Float32BufferAttribute(Array.from({length:NR},(_,i)=>[i/(NR-1),0,i/(NR-1),1]).flat(),2))
 for(let i=0;i<NR-1;i++){const a=i*2;iR.push(a,a+1,a+2,a+1,a+3,a+2)};gR.setIndex(iR)
 const rasto=cria(gR,{},`attribute vec2 aS;varying vec2 vUv;void main(){vUv=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`${cabeca}void main(){
  float vai=1.-vUv.x,n=nuvem(vec2(vUv.x*7.-uTempo*1.5,vUv.y*2.4+vUv.x*2.)),fio=pow(max(1.-abs(nuvem(vec2(vUv.x*4.-uTempo,vUv.y*7.))*2.-1.),0.),5.);
  float corpo=vai*vai*(.12+.5*n)*smoothstep(0.,.35,vUv.y),gume=exp(-pow((1.-vUv.y)*(9.+vUv.x*10.),2.))*vai;
  gl_FragColor=vec4((uCor*(corpo+fio*vai*.4*vUv.y)+(uCor*.5+.7)*gume*1.5)*uForca,corpo*.25*uForca);${saida}}`,24)
 const guardaR=[]
 rasto.comeca=()=>{guardaR.length=0;rasto.visible=true;rasto.u.uForca.value=1}
 rasto.ponto=(a,b)=>{
  // Entre dois quadros entram pontos no meio, para o arco sair redondo.
  const ult=guardaR[0];if(ult)for(let k=1;k<3;k++)guardaR.unshift([ult[0].clone().lerp(a,k/3),ult[1].clone().lerp(b,k/3).sub(a).setLength(b.distanceTo(a)).add(a)])
  guardaR.unshift([a.clone(),b.clone()]);guardaR.length=Math.min(guardaR.length,NR)
  for(let i=0;i<NR;i++){const [x,y]=guardaR[Math.min(i,guardaR.length-1)];pR.set([x.x,x.y,x.z,y.x,y.y,y.z],i*6)}
  gR.attributes.position.needsUpdate=true
 }

 // ---------- meia-lua ----------
 // O corte que se solta da lâmina e voa. +x é para onde ele vai.
 const lua=cria(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p-vec2(-.62,0.)),a=atan(p.y,p.x+.62),n=nuvem(vec2(a*4.,r*5.-uTempo*3.));
  float ponta=smoothstep(1.02,.35,abs(a)),d=(r-1.42)/(.02+.2*ponta),f=exp(-pow(d*(d>0.?7.:1.7),2.))*ponta,gume=exp(-pow((r-1.44)*46.,2.))*ponta;
  gl_FragColor=vec4((uCor*f*(.35+.9*n)+(uCor*.4+.8)*gume*1.6)*uForca,f*.3*uForca);${saida}}`,24)

 // ---------- lume da lâmina ----------
 // Chama espectral que corre ao longo do aço, entre uA e uB.
 const lume=cria(plano,{uA:u(V()),uB:u(V()),uLarg:u(.16)},`uniform vec3 uA,uB;uniform float uLarg;varying vec2 vUv;void main(){
  vUv=uv;vec4 a=viewMatrix*vec4(uA,1.),b=viewMatrix*vec4(uB,1.);vec2 d=b.xy-a.xy;d=normalize(d+1e-5);vec4 p=mix(a,b,mix(-.14,1.3,uv.y));p.xy+=vec2(-d.y,d.x)*(uv.x-.5)*2.*uLarg;p.z+=.04;gl_Position=projectionMatrix*p;}`,
  `${cabeca}void main(){vec2 p=vec2((vUv.x-.5)*2.,vUv.y);float n=nuvem(vec2(p.x*2.2,p.y*3.4-uTempo*2.6)),s=smoothstep(0.,.16,p.y)*smoothstep(1.,.62,p.y+(n-.5)*.4);
  p.x+=(n-.5)*.7*p.y;float x=abs(p.x),f=exp(-x*x*7.)*(.25+n)*.75+exp(-x*x*70.)*.75;gl_FragColor=vec4((uCor*f+vec3(.6,.8,.6)*exp(-x*x*90.)*.5)*s*uForca,0.);${saida}}`,24)

 // ---------- alma puxada ----------
 // A figura do alvo, em luz, sai do corpo e escorre para a lâmina feito um lenço por um anel.
 const alma=cria(new T.PlaneGeometry(1,1,30,36),{uTex:u(null),uArte:u(new T.Vector4(0,0,1,1)),uAlvo:u(V()),uK:u(0),uSai:u(0),uTorce:u(1)},`uniform vec3 uAlvo;uniform float uK,uTempo,uSai,uTorce;varying vec2 vUv;varying float vK;
 void main(){
  vUv=uv;vec3 p=position;p.x+=.05*sin(uv.y*7.+uTempo*5.)*uSai;p.y+=.03*sin(uv.x*8.-uTempo*4.)*uSai;
  vec3 w=(modelMatrix*vec4(p,1.)).xyz,c=modelMatrix[3].xyz,d=uAlvo-c;float L=length(modelMatrix[0].xyz);
  // O lado mais perto da lâmina parte antes.
  float perto=clamp(dot(w-c,normalize(d))/L+.5,0.,1.),k=clamp(uK*1.9-(1.-perto)*.9,0.,1.);k=k*k*(3.-2.*k);vK=k;
  vec3 q=mix(w,uAlvo,k);float g=k*(1.-k)*4.;vec3 lado=normalize(cross(d,vec3(0.,1.,.3))+1e-4);
  q+=(lado*sin(uTempo*9.+k*7.)+vec3(0.,1.,0.)*cos(uTempo*8.+k*6.))*g*.1*uTorce;q.y+=g*.22;
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
 }`,`uniform sampler2D uTex;uniform vec4 uArte;uniform float uSai;varying float vK;${cabeca}void main(){
  vec2 q=mix(uArte.xy,uArte.zw,vUv),e=(uArte.zw-uArte.xy)*.012;vec3 t=texture2D(uTex,q).rgb;float l=dot(t,vec3(.3,.59,.11));
  float bx=dot(texture2D(uTex,q+vec2(e.x,0.)).rgb-texture2D(uTex,q-vec2(e.x,0.)).rgb,vec3(.33)),by=dot(texture2D(uTex,q+vec2(0.,e.y)).rgb-texture2D(uTex,q-vec2(0.,e.y)).rgb,vec3(.33));
  float traco=clamp(length(vec2(bx,by))*3.4,0.,1.),n=nuvem(vUv*vec2(4.,5.)+vec2(0.,-uTempo*1.2)),r=length((vUv-.5)*vec2(2.1,2.05));
  float m=mix(smoothstep(1.02,.45,r+(n-.5)*.7),1.,vK*vK*.8);float luz=pow(l,1.15)*1.25+traco*.9+.12*n;
  luz*=mix(1.,1.9,vK);gl_FragColor=vec4((uCor*luz+vec3(.55,.8,.5)*pow(luz,3.)*.35)*m*uForca,m*m*.3*uForca*(1.-vK));${saida}}`,24)

 // ---------- fichas de dano e horror ----------
 const [vida,mente]=await Promise.all(['Vida.webp','Sanidade.webp'].map(n=>imagem(n).catch(()=>null)))
 const feridas=Array.from({length:8},()=>cria(plano,{uTex:u(vida),uSome:u(0)},vertPlano,`uniform sampler2D uTex;uniform float uSome;${cabeca}void main(){
  vec2 p=(vUv-.5)*2.;float r=length(p),n=nuvem(vUv*5.+uTempo*.6);vec4 t=texture2D(uTex,(vUv-.5)*1.75+.5);vec2 b=step(abs((vUv-.5)*1.75),vec2(.5));t*=b.x*b.y;float a=t.a*step(uSome*1.05,n+.02);
  float halo=pow(max(1.-r,0.),2.2)*(.35+.8*n);gl_FragColor=vec4(t.rgb*1.15,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a*uForca+uCor*halo*uForca*(1.-uSome),a*uForca);}`,26))
 const ferida=(tipo,i)=>{const m=feridas[i];m.u.uTex.value=tipo==='horror'?mente:vida;m.u.uCor.value.setRGB(...(tipo==='horror'?[.2,.5,1.3]:[1.4,.16,.1]));m.u.uSome.value=0;m.u.uForca.value=1;m.visible=true;return m}

 // ---------- bolha ----------
 // Película fina: a cor vem da espessura e do ângulo, como em sabão. uGolpes guarda onde bateram e há quanto tempo.
 const bolha=cria(new T.SphereGeometry(1,96,64),{uGolpes:u(Array.from({length:4},()=>new T.Vector4(0,1,0,9))),uMole:u(.012),uFundo:u(1)},`uniform float uTempo,uMole;uniform vec4 uGolpes[4];varying vec3 vL,vN,vP;
 float h(vec3 q){float s=uMole*(sin(q.y*3.+uTempo*2.1)+sin(q.x*4.-uTempo*1.7)*.7+sin(q.z*3.6+uTempo*1.3)*.6);
  for(int i=0;i<4;i++){float t=uGolpes[i].w;if(t>=1.)continue;float d=acos(clamp(dot(q,uGolpes[i].xyz),-1.,1.)),e=1.-t;s-=.2*exp(-d*d*5.)*e*e*cos(t*13.)+.03*exp(-pow((d-t*2.8)*5.,2.))*e;}return s;}
 void main(){vec3 q=normalize(position),a=normalize(cross(q,vec3(.13,.97,.2))),b=cross(q,a);float e=.03;
  vec3 p=q*(1.+h(q)),pa=normalize(q+a*e),pb=normalize(q+b*e);pa*=1.+h(pa);pb*=1.+h(pb);vec3 n=normalize(cross(pa-p,pb-p));n*=sign(dot(n,q));
  vL=q;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uFundo;uniform vec3 uCor;uniform vec4 uGolpes[4];varying vec3 vL,vN,vP;${ruido3}
 void main(){
  vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float c=abs(dot(N,O)),f=pow(max(1.-c,0.),2.4);
  float w=nuvem3(vL*1.7+vec3(0.,uTempo*.12,uTempo*.08)),g=nuvem3(vL*vec3(2.2,5.,2.2)+w*3.+vec3(uTempo*.15,-uTempo*.1,0.));
  float esp=mix(1.5,.35,smoothstep(-1.,1.,vL.y))+g*1.05;                       // espessura da película
  vec3 arco=.5+.5*cos(6.283*(esp*sqrt(1.-(1.-c*c)*.56)*vec3(1.,1.21,1.47)*1.45+vec3(.0,.03,.08)));
  arco=mix(vec3(dot(arco,vec3(.33))),arco,1.25);
  float frente=gl_FrontFacing?1.:.42;
  arco=mix(vec3(dot(arco,vec3(.33)))*vec3(.85,1.,1.15),arco,mix(.42,1.,f));float veu=pow(g,3.);
  vec3 cor=arco*(f*.62+.012+.1*veu)+vec3(.55,.78,1.)*pow(f,1.8)*.5;
  // Janelas de luz: um crescente no alto à esquerda, outro embaixo à direita.
  vec3 R=reflect(-O,N);vec3 lu=normalize(vL+vec3(0.,0.,0.));float bo=smoothstep(.62,.3,c)*smoothstep(.06,.22,c);vec4 vw=viewMatrix*vec4(normalize(vL),0.);float an=atan(vw.y,vw.x);float j=exp(-pow((an-2.25)*1.7,2.))*bo*(.35+1.3*g),j2=exp(-pow((an+.75)*2.3,2.))*bo*(.3+g);
  cor+=mix(arco,vec3(.9,.97,1.),.75)*j*.85+mix(arco,vec3(1.,.93,.85),.6)*j2*.5;
  float bate=0.;for(int i=0;i<4;i++){float t=uGolpes[i].w;if(t>=1.)continue;float d=acos(clamp(dot(vL,uGolpes[i].xyz),-1.,1.)),e=1.-t;
   bate+=(exp(-pow((d-t*2.9)*8.,2.))*1.1+exp(-pow((d-t*2.)*12.,2.))*.6+exp(-d*3.4)*e*.9)*e*e;}
  cor+=mix(arco,vec3(1.),.45)*bate*1.5;
  float po=step(.988,sorte3(floor(vL*46.)))*smoothstep(.1,-.8,vL.y)*(.5+.5*sin(uTempo*4.+vL.x*60.));cor+=mix(vec3(1.,.7,.4),arco,.5)*po*1.3;
  gl_FragColor=vec4(cor*frente*uForca*uCor,0.);${saida}
  gl_FragColor.a=clamp((f*.24+j*.2+bate*.15)*frente*uForca*uFundo,0.,.8);
 }`,25)

 // ---------- criatura do fim dos tempos ----------
 // Tudo em unidades da mesa, com o Calvin na origem olhando para +z. Ela espera do outro lado do abismo.
 const gigante=new T.Group(),ela=new T.Group();gigante.visible=false;gigante.add(ela);cena.add(gigante);const TELA=1.42,casaEla=V(-.7,8.1,25).sub(V(-.6,6.2,25).multiplyScalar(TELA));ela.scale.setScalar(TELA);ela.position.copy(casaEla)
 const uG={uTempo,uK:u(0),uFuria:u(0),uBoca:u(0),uCalor:u(new T.Vector3(0,3.2,24))},meus=[]
 const dela=(geo,mais,vs,fs,ordem,op)=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uG,...mais},vertexShader:vs,fragmentShader:fs,...soma,side:T.FrontSide,...op}));m.u=m.material.uniforms;m.frustumCulled=false;m.renderOrder=ordem;gigante.add(m);meus.push(m);return m}
 // O céu: azul de tinta, com o calor dela tingindo a névoa.
 const ceu=dela(new T.PlaneGeometry(2,2),{uCentro:u(new T.Vector2(.5,.6)),uAspecto:u(1.78),uSome:u(1)},inteira,`uniform float uTempo,uK,uFuria,uAspecto,uSome;uniform vec2 uCentro;varying vec2 vUv;${ruido}
 void main(){vec2 p=(vUv-.5)*vec2(uAspecto,1.);float t=uTempo*.05;vec2 w=vec2(nuvem(p*1.3+t),nuvem(p*1.3+vec2(4.,7.)-t));float n=nuvem(p*vec2(1.6,2.6)+w*2.4+vec2(t*1.4,0.));
  vec3 c=mix(vec3(.004,.007,.013),vec3(.035,.062,.09),smoothstep(.35,.85,n)*(1.-smoothstep(-.1,.55,p.y)*.75));
  float d=length((vUv-uCentro)*vec2(uAspecto,1.4));c+=vec3(.12,.028,.022)*exp(-d*d*6.)*(.2+n)*uK*(1.+.7*uFuria);c+=vec3(.03,.045,.075)*exp(-d*2.)*n*uK;
  gl_FragColor=vec4(c*uSome,1.);${saida}}`,-10,{depthTest:false,transparent:false})
 // A cabeça: couro queimado, inchado, com um calor rosado por dentro da testa.
 const HX=9.5,HY=6.9,HZ=5.2,relevo=`float relevo(vec3 q){float b=nuvem3(q*2.6),f=ruido3(q*11.),g=ruido3(q*27.);return b*.34+pow(max(1.-abs(ruido3(q*5.)*2.-1.),0.),3.)*.09+f*.045+g*.014;}`
 const cabecaG=dela(new T.SphereGeometry(1,150,110),{},`uniform float uTempo,uFuria;varying vec3 vL,vP;varying float vZ;${ruido3}${relevo}
 void main(){vec3 q=normalize(position);float r=relevo(q)*.62+.78+.012*sin(uTempo*1.3+q.y*4.)*(1.+uFuria);
  // A boca cava a metade de baixo.
  float boca=smoothstep(.42,.0,length((q.xy-vec2(.08,-.4))*vec2(.72,1.1)))*step(q.z,0.);r-=boca*.3;
  vec3 p=q*r*vec3(${HX.toFixed(1)},${HY.toFixed(1)},${HZ.toFixed(1)});vL=q;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vZ=boca;gl_Position=projectionMatrix*viewMatrix*m;}`,
 `uniform float uTempo,uK,uFuria;varying vec3 vL,vP;varying float vZ;${ruido3}${relevo}
 void main(){
  vec3 q=normalize(vL);float e=.007,h=relevo(q);vec3 g=vec3(relevo(q+vec3(e,0,0))-h,relevo(q+vec3(0,e,0))-h,relevo(q+vec3(0,0,e))-h)/e;
  vec3 N=normalize(q/vec3(1.35,1.,.75)-g*.34),O=normalize(cameraPosition-vP);
  float n=nuvem3(q*7.),poro=ruido3(q*46.);
  // Onde ela brilha: um cometa rosado na testa, puxado para a esquerda.
  vec2 c=vec2(-q.x,q.y)-vec2(-.02,.17);float a=c.x*.92+c.y*.36,b=-c.x*.36+c.y*.92;
  float calor=exp(-(a*a*7.+b*b*17.)),nuc=exp(-(pow(a+.05,2.)*26.+pow(b+.03,2.)*70.)),bate=.86+.14*sin(uTempo*2.2)+uFuria*.5;
  vec3 pele=mix(vec3(.05,.022,.022),vec3(.23,.085,.06),n)*(.6+.6*poro);
  float alto=max(dot(N,normalize(vec3(-.25,.85,-.5))),0.),frente=max(dot(N,O),0.);
  vec3 cor=pele*(.1+alto*.5)*vec3(.7,.75,1.)+pele*calor*(1.5+3.2*n*n)*bate*(.3+.8*frente);
  vec3 qt=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*q+.22*(vec3(ruido3(q*9.),ruido3(q*9.+5.),ruido3(q*9.+11.))-.5);float mancha=smoothstep(.3,.68,ruido3(qt*34.)*.36+ruido3(qt*71.)*.2+n*.46);cor*=.45+.8*mancha;cor+=vec3(.95,.17,.13)*calor*pow(n,2.)*.85*mancha*bate*(.3+frente)+vec3(1.2,.36,.38)*nuc*(.05+.95*mancha)*(.12+1.1*pow(max(1.-abs(ruido3(qt*21.+uTempo*.1)*2.-1.),0.),2.))*bate;
  cor+=vec3(.75,.55,.6)*pow(max(dot(reflect(-O,N),normalize(vec3(-.3,.8,-.5))),0.),24.)*.22*(calor+.12);
  cor*=1.-vZ*.96;
  cor+=pele*vec3(1.3,.7,.8)*exp(-pow((vZ-.32)*4.2,2.))*(.25+.5*frente)*step(q.y,-.02);
  float some=smoothstep(1.02,.62,length(q.xy*vec2(.95,.98)));float al=clamp(some*1.5,0.,1.)*uK;
  gl_FragColor=vec4(cor,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*al,al);
 }`,-8,{depthWrite:true})
 cabecaG.position.set(-.6,6.2,25);ela.add(cabecaG)
 // Os dentes: três bocas em arco, com lâminas curvas e translúcidas.
 const geoD=new T.ConeGeometry(.5,1,8,7).rotateX(Math.PI).translate(0,-.5,0).scale(1,1,.55),arcos=[[-.9,4.15,20.1,4.5,1.5,36,2.3,0],[6.6,1.5,18.6,2.6,1.3,20,1.5,0],[-7.6,.9,19,2.5,1.2,18,1.3,0],[-.8,3.5,21.1,3.4,1.2,26,1.7,0]]
 const total=arcos.reduce((s,a)=>s+a[5],0),dentes=dela(new T.InstancedBufferGeometry().copy(geoD),{uLado:u(1)},`attribute vec4 aD,aE;uniform float uTempo,uBoca,uFuria;varying float vS,vR;varying vec3 vN,vP;
 void main(){float s=-position.y;vec3 p=position;p.xz*=aE.x*(1.-s*.15);p.y*=aE.y;p.z-=s*s*aE.y*.34;p.x+=s*s*aE.z*.3;
  float g=aE.z*.55;p.xy=mat2(cos(g),sin(g),-sin(g),cos(g))*p.xy;p*=1.+.05*sin(uTempo*2.+aD.w*3.);
  vec4 m=modelMatrix*vec4(p+aD.xyz+vec3(0.,sign(aE.y)*uBoca*.75,-uBoca*.5),1.);vS=s;vR=aE.w;vP=m.xyz;vN=normalize(normal*vec3(1.,.3,1.6));gl_Position=projectionMatrix*viewMatrix*m;}`,
 `uniform float uK,uFuria;varying float vS,vR;varying vec3 vN,vP;void main(){vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float b=pow(max(1.-abs(dot(N,O)),0.),1.5);
  vec3 c=mix(vec3(.05,.025,.05),vec3(.44,.42,.58),smoothstep(0.,.45,vS))*(.3+.7*max(dot(N,normalize(vec3(-.4,.5,-.7))),0.))+vec3(.35,.4,.6)*b*.5*vS;c+=vec3(.6,.12,.12)*(1.-vS)*.25*(1.+uFuria*1.5);
  c*=mix(1.,.55,vR);float a=smoothstep(0.,.14,vS)*uK*mix(1.,.7,vR);gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,-6,{side:T.DoubleSide,depthWrite:true})
 {const D=[],E=[];for(const [k,[x,y,z,l,h,n,t,gx]] of arcos.entries())for(let i=0;i<n;i++){
   const s=(i+.5)/n*2-1,a=s*1.35,j=Math.sin(i*7.3)*.5+.5;D.push(x+Math.sin(a)*l+gx*0,y+(Math.cos(a)-1)*Math.abs(h)*1.5*Math.sign(h)+0,z+Math.abs(s)*1.2,i+k*9)
   E.push(.19*Math.abs(l)/4*(.8+.5*j),t*(.72+.5*j)*(1-.42*s*s),s,k===1||k===2?.8:k===3?.55:0)}
  dentes.geometry.setAttribute('aD',new T.InstancedBufferAttribute(new Float32Array(D),4));dentes.geometry.setAttribute('aE',new T.InstancedBufferAttribute(new Float32Array(E),4));dentes.geometry.instanceCount=total}
 ela.add(dentes)
 // A garganta: um vão escuro com brasa no fundo, atrás dos dentes.
 const vao=dela(plano,{},vertPlano,`uniform float uTempo,uK,uBoca,uFuria;varying vec2 vUv;${ruido}void main(){vec2 p=(vUv-.5)*2.;float n=nuvem(vUv*vec2(5.,3.)+vec2(0.,uTempo*.2)),r=length(p*vec2(1.,1.)+vec2(0.,(1.-p.x*p.x)*-.25+.2))+(n-.5)*.28,a=smoothstep(1.,.55,r)*uK;vec3 c=vec3(.004,.003,.006)+vec3(.55,.09,.06)*pow(n,2.)*smoothstep(.75,.1,length(p-vec2(0.,-.1)))*(.12+uBoca*.8);gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,-7,{side:T.DoubleSide});vao.position.set(-.9,1.6,21.4);vao.scale.set(11,6.4,1);ela.add(vao)
 // Os olhos: contas de vidro escuro em volta do calor.
 const olhosP=[[3.6,7.9,1],[3.75,6.35,1.35],[4.35,8.6,.6],[2.9,8.75,.62],[-4.05,7.0,1.5],[-3.7,5.65,2.1],[-4.95,6.2,1.15],[-6.5,7.55,.75],[-6.6,6.85,.8],[-1.7,9.5,.5],[5.4,7.2,.55]]
 const geoO=new T.InstancedBufferGeometry().copy(new T.SphereGeometry(.2,24,16)),olhos=dela(geoO,{uAbre:u(0),uMira:u(new T.Vector2())},`attribute vec4 aO;uniform float uAbre;varying vec3 vN,vP;varying float vI;void main(){vI=aO.w;float k=smoothstep(0.,1.,clamp(uAbre*2.4-aO.w*.13,0.,1.));
  vec3 p=position*aO.z*vec3(1.35,k,1.);vec2 h=aO.xy*vec2(1.,.8)+vec2(.0,1.35);float r=length((h-vec2(-.6,6.2))/vec2(9.5,6.9));vec4 m=modelMatrix*vec4(p+vec3(h,25.-5.1*sqrt(max(1.-r*r*1.18,0.))),1.);vP=m.xyz;vN=normalize(normal);gl_Position=projectionMatrix*viewMatrix*m;}`,
 `uniform float uTempo,uK,uAbre,uFuria;uniform vec2 uMira;varying vec3 vN,vP;varying float vI;void main(){vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float f=pow(max(1.-max(dot(N,O),0.),0.),2.);
  vec3 R=reflect(-O,N);float b=pow(max(dot(R,normalize(vec3(-.45,.8,-.4))),0.),14.),d=length(N.xy-uMira*.5);
  vec3 c=vec3(.012,.01,.018)+vec3(.35,.32,.42)*f*.35+vec3(.95,.92,1.)*b*1.5+vec3(.3,.12,.12)*pow(max(-N.y,0.),2.)*.5;c+=mix(vec3(.12,.1,.13),vec3(1.,.25,.18),uFuria)*exp(-pow((d-.5)*7.,2.))*.12*step(N.z,0.);
  c+=vec3(1.6,.3,.15)*uFuria*exp(-d*d*40.)*.7;float a=uK*step(.02,uAbre);gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,-5,{depthWrite:true})
 geoO.setAttribute('aO',new T.InstancedBufferAttribute(new Float32Array(olhosP.flatMap(([x,y,t],i)=>[x,y,t,i])),4));geoO.instanceCount=olhosP.length;ela.add(olhos)
 // Os membros: tubos que seguem seis pontos e terminam em um gancho.
 const geoT=new T.CylinderGeometry(1,1,1,20,110,true).translate(0,.5,0)
 const garras=Array.from({length:NGARRAS},(_,i)=>{const m=dela(geoT,{uP:u(Array.from({length:PG},()=>V())),uGrossa:u(1),uSem:u(i*3.1),uVe:u(1)},`uniform vec3 uP[${PG}];uniform float uGrossa,uTempo,uSem;varying vec3 vN,vP;varying vec2 vS;
  vec3 onde(float s){float x=clamp(s,0.,.9999)*${PG-1}.;int i=int(x);float f=fract(x);vec3 a=uP[max(i-1,0)],b=uP[i],c=uP[min(i+1,${PG-1})],d=uP[min(i+2,${PG-1})];
   vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);return p+vec3(sin(s*7.-uTempo*1.4+uSem),cos(s*6.-uTempo*1.2+uSem),0.)*.1*(1.-s)*s*2.;}
  void main(){float s=position.y;vec3 c=onde(s),t=normalize(onde(min(s+.01,1.))-onde(max(s-.01,0.))+1e-5),n=normalize(cross(t,vec3(.2,.1,1.))),b=cross(n,t);
   float gume=smoothstep(.8,.86,s),r=uGrossa*mix(.62,.26,s)*(1.-.12*smoothstep(.76,.84,s));r=mix(r,uGrossa*.34*pow(max(1.-(s-.8)/.2,0.),.8),gume);
   // Nós e espinhos nas costas do membro.
   float costas=max(position.z,0.),no=pow(max(.5+.5*sin(s*96.),0.),9.)*(1.-gume);r*=1.+.035*sin(s*96.)*(1.-gume)+costas*no*.6*smoothstep(.1,.5,s);
   vec3 q=n*position.x*mix(1.,.6,gume)+b*position.z;vec4 m=modelMatrix*vec4(c+q*r,1.);vP=m.xyz;vN=normalize(q+t*(gume*.3-.05*cos(s*96.)*(1.-gume)));vS=vec2(position.z,s);gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uK,uFuria,uVe;varying vec3 vN,vP;varying vec2 vS;${ruido3}void main(){vec3 N=normalize(vN+(vec3(ruido3(vP*7.),ruido3(vP*7.+5.),ruido3(vP*7.+9.))-.5)*.5),O=normalize(cameraPosition-vP);float n=nuvem3(vP*2.2),gume=smoothstep(.79,.86,vS.y);
   vec3 p=mix(mix(vec3(.014,.014,.028),vec3(.06,.042,.085),n),vec3(.2,.17,.16)*(.5+n),gume);float cima=max(dot(N,normalize(vec3(-.3,.9,-.35))),0.);
   vec3 c=p*(.22+cima*1.5)+vec3(.35,.5,.75)*pow(max(1.-abs(dot(N,O)),0.),3.2)*(.14+.3*cima);c+=vec3(.75,.85,1.)*pow(max(dot(reflect(-O,N),normalize(vec3(-.35,.85,-.3))),0.),30.)*(.3+gume*.8);c+=p*vec3(3.,.6,.5)*(1.+uFuria*2.)*.5*max(N.z,0.);
   float longe=smoothstep(30.,9.,distance(cameraPosition,vP)),a=uK*uVe*smoothstep(0.,.12,vS.y);c*=mix(.25,1.,longe);gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,-4,{side:T.DoubleSide,depthWrite:true});return m})
 // O penhasco: a mesa vira uma ponta de rocha sobre o abismo.
 const geoP=new T.BoxGeometry(9,9,11,60,46,64);{
  const s=(x,y)=>{const q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q)},r=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g);return (s(i,j)*(1-a)+s(i+1,j)*a)*(1-b)+(s(i,j+1)*(1-a)+s(i+1,j+1)*a)*b},f=(x,y)=>r(x,y)*.6+r(x*2.3+7,y*2.3)*.28+r(x*5.1,y*5.1+3)*.12
  const p=geoP.attributes.position;for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i)-4.5,z=p.getZ(i);const d=-y,cola=1-Math.min(1,d/.3),a=Math.atan2(z,x)
   // Afina para baixo e para a ponta, e quebra em degraus.
   const deg=Math.floor(d*1.3+f(a*2,1)*2)*.3,k=1-Math.min(.62,deg*.17)-.12*f(a*3.1+9,d*.8);const ponta=1-.34*Math.max(0,z/5.5)**1.6;x*=k*ponta*.66;z*=k;x+=(f(z*.9+3,d*1.4)-.5)*1.1;z+=(f(x*.9+13,d*1.4)-.5)*1.1
   const chao=Math.hypot(x,z);if(cola>0)y+=cola*((f(x*1.7+4,z*1.7+2)-.55)*.34*Math.min(1,Math.max(0,chao-.75)/1.3)-.0);p.setXYZ(i,x,y,z)}
  geoP.computeVertexNormals()}
 const penhasco=dela(geoP,{uLuz:u(new T.Color(.2,.3,.45))},`varying vec3 vN,vP,vL;void main(){vL=position;vN=normalize(normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
 `uniform float uTempo,uK;uniform vec3 uLuz;varying vec3 vN,vP,vL;${ruido3}void main(){float n=nuvem3(vL*2.4),f=pow(max(1.-abs(ruido3(vL*vec3(4.,7.,4.))*2.-1.),0.),5.);vec3 N=normalize(vN+(vec3(ruido3(vL*13.),ruido3(vL*13.+4.),ruido3(vL*13.+8.))-.5)*.75);
  vec3 p=mix(vec3(.02,.023,.03),vec3(.09,.09,.095),n*(.6+.4*ruido3(vL*21.)))*(1.-.45*f*f);float cima=max(dot(N,normalize(vec3(-.35,.9,-.2))),0.);vec3 c=p*(.16+cima*1.4)*vec3(.72,.86,1.1);
  // A bolha acende a pedra em volta dos pés.
  float d=length(vL.xz)*.6;c+=p*uLuz*exp(-d*d*.8)*(2.2+4.*max(N.y,0.));c+=vec3(.4,.05,.03)*p*max(N.z,0.)*2.;
  float a=uK*smoothstep(-7.5,-2.2,vL.y);gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,-3,{depthWrite:true})
 // A névoa entre os dois.
 const nevoas=[[-5,-1.6,12,20,7,.75],[7,-.6,9,17,7,.6],[1,-3.2,6,16,6,.85],[-7,-2.6,3,13,6,.6],[4.5,-3.4,-1.5,12,5,.55]].map(([x,y,z,w,h,k],i)=>{const m=dela(plano,{uSem:u(i*5.3),uCheia:u(k)},vertPlano,`uniform float uTempo,uK,uSem,uCheia,uFuria;varying vec2 vUv;${ruido}void main(){vec2 p=(vUv-.5)*2.;vec2 q=vUv*vec2(3.2,1.5)+uSem;vec2 w=vec2(nuvem(q+uTempo*.05),nuvem(q-uTempo*.04+3.));float n=nuvem(q*1.3+w*1.7+vec2(uTempo*.07,0.));
   float a=smoothstep(.28,.8,n)*smoothstep(1.,.25,length(p))*uCheia*uK;vec3 c=mix(vec3(.05,.085,.12),vec3(.13,.18,.23),n)+vec3(.12,.02,.02)*uFuria*n;gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*.85);}`,-2+i*.1,{side:T.DoubleSide});m.position.set(x,y,z);m.scale.set(w,h,1);return m})
 Object.assign(gigante,{u:uG,ela,casaEla,ceu,cabeca:cabecaG,dentes,olhos,garras,penhasco,nevoas,meus})
 // Todos giram para a câmera: a névoa é só uma folha.
 gigante.vira=q=>{for(const n of nevoas)n.quaternion.copy(q)}

 // ---------- fogo no peito ----------
 // Miolo amarelo, línguas de limão que se enrolam e gavinhas finas que descem, como na carta.
 const peito=cria(plano,{uAlto:u(1),uClaro:u(new T.Color(1.5,1.4,.45))},vertPlano,`uniform vec3 uClaro;uniform float uAlto;${cabeca}
 float lingua(vec2 p,float s,float t){float y=p.y,x=p.x+.17*sin(y*5.+s*3.-t*2.)*smoothstep(0.,.6,y)+.1*sin(y*11.-t*3.3+s)*y;return exp(-pow(x/(.055*(1.15-y)+.006),2.))*smoothstep(0.,.1,y)*smoothstep(1.,.25,y);}
 void main(){vec2 p=(vUv-.5)*2.;float t=uTempo,r=length(p);vec2 w=vec2(nuvem(p*2.+vec2(0.,-t*1.3)),nuvem(p*2.3+vec2(5.,-t)))-.5;vec2 q=p+w*.42;
  float R=length(q*vec2(1.,q.y>0.?.72:1.25)),n=nuvem(q*3.4+vec2(0.,-t*2.)),nuc=smoothstep(.36,.03,R),corpo=smoothstep(.74,.08,R)*(.3+n);
  float fio=0.;for(int i=0;i<7;i++){float s=float(i),a=(s-3.)*.52+.16*sin(t*1.3+s*2.);vec2 e=mat2(cos(a),sin(a),-sin(a),cos(a))*(p-vec2(0.,-.05));fio+=lingua(e*vec2(1.,1.12+.2*sin(s*4.)),s*1.7,t);}
  for(int i=0;i<4;i++){float s=float(i),a=3.14+(s-1.5)*.55+.12*sin(t+s);vec2 e=mat2(cos(a),sin(a),-sin(a),cos(a))*p;fio+=.5*lingua(e*vec2(1.7,1.),s*2.3+4.,t*.7);}
  vec3 c=uCor*(corpo*.75+fio*.85)+uClaro*(nuc*(.6+n*.9)+fio*fio*.25);float m=smoothstep(1.,.72,r);gl_FragColor=vec4(c*m*uForca,nuc*.25*uForca);${saida}}`,24)

 // ---------- o Mensageiro ----------
 // Uma figura altíssima de fumaça e brasa atrás dele: capuz, máscara lisa e dois olhos amarelos.
 const mensageiro=cria(plano,{uFala:u(0)},vertPlano,`uniform float uFala;${cabeca}
 float cap(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-r;}
 float une(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
 void main(){vec2 p=(vUv-.5)*vec2(2.,3.);float t=uTempo;vec2 w=vec2(nuvem(p*2.4+vec2(0.,-t*.7)),nuvem(p*2.1+vec2(3.,-t*.6)))-.5;vec2 q=p+w*(.1+.26*smoothstep(.3,-1.4,p.y)+.1*abs(p.x));
  // Capuz em ponta, ombros caídos, manto que se abre e dois braços erguidos ao lado.
  float d=length((q-vec2(0.,.93))*vec2(1.12,.84))-.285;d=une(d,cap(q,vec2(0.,1.08),vec2(.03,1.4),.012),.12);d=une(d,cap(q,vec2(-.3,.52),vec2(.3,.52),.13),.2);
  float manto=abs(q.x)-(.2+.24*smoothstep(.6,-1.5,q.y));manto=max(manto,q.y-.62);d=une(d,manto,.12);
  float s=abs(q.x),y=.03*sin(t*1.3+sign(q.x));d=une(d,cap(vec2(s,q.y),vec2(.3,.5),vec2(.58,.36+y),.1),.13);d=une(d,cap(vec2(s,q.y),vec2(.6,.3+y),vec2(.585,.1+y),.085+.05*(.36-q.y)),.07);
  float cordas=0.;for(int i=0;i<4;i++){float k=float(i)-1.5;vec2 a=vec2(.56+k*.03,.03+y),b=vec2(.55+k*.07,-.2+y+.03*sin(t*2.6+k*1.7)+abs(k)*.03);d=une(d,cap(vec2(s,q.y),a,b,.011),.02);
   vec2 m=vec2(.16+k*.05,-.62);cordas+=exp(-pow(cap(vec2(abs(p.x),p.y),b,m,0.)*150.,2.))*(.4+.6*sin(p.y*30.+t*14.+k*2.));}
  float n=nuvem(q*vec2(5.,3.)+vec2(0.,-t*1.1));d+=(nuvem(p*vec2(7.,4.5)+vec2(0.,-t*1.6))-.5)*mix(.09,.3,smoothstep(.5,-1.2,p.y));float a=smoothstep(.03,-.05,d)*smoothstep(-1.5,-.5,p.y+(n-.5)*.5);
  float rim=exp(-pow(d*30.,2.))*(.3+n)*smoothstep(-1.4,.0,p.y),halo=exp(-max(d,0.)*5.5)*.13*(.3+n)*smoothstep(-1.5,.2,p.y);
  // A máscara: um oval liso e pálido, sem boca, que racha quando ele fala.
  vec2 f=(q-vec2(0.,.9));float ma=smoothstep(.02,-.015,length(f*vec2(1.42,.95))-.215),luz=.5+.5*dot(normalize(vec3(f*4.,.6)),vec3(-.4,.4,.8));
  vec2 o=vec2(abs(f.x)-.072,f.y-.035);o.y+=o.x*.42;float olho=smoothstep(.03,.004,length(o*vec2(.62,1.7))),ohalo=exp(-length(o)*17.);
  float fenda=smoothstep(.012,.0,abs(f.x+.02*sin(f.y*40.)))*smoothstep(.04,-.02,f.y)*step(-.15,f.y)*uFala;
  float quina=smoothstep(1.,.7,abs(p.x))*smoothstep(1.5,1.25,p.y);float dobra=pow(max(.5+.5*sin(q.x*34.+q.y*3.+n*5.),0.),2.);vec3 c=mix(vec3(.06,.055,.016),vec3(.42,.35,.09),n*n+.35*dobra*smoothstep(.6,-.4,q.y))*(.5+.8*smoothstep(-1.2,.9,q.y))*a+uCor*(rim*(.12+1.5*n*n)*.8+halo*quina)+vec3(.9,.95,.2)*cordas*(.25+.75*uFala)*smoothstep(-.62,-.3,p.y);c=mix(c,vec3(.34,.31,.2)*luz*(.6+.5*n),ma*.85*a);c*=1.-.95*max(olho*0.,smoothstep(.055,.03,length(o*vec2(.7,1.5)))*ma);
  c+=vec3(2.4,1.8,.35)*(olho+ohalo*.3)*(.8+.5*uFala)*a+vec3(1.9,1.7,.4)*fenda;gl_FragColor=vec4(c,1.);${saida}
  gl_FragColor=vec4(gl_FragColor.rgb*uForca,a*.95*uForca);}`,19)

 // ---------- fio dos dois ----------
 // Um nó de luz que marca o meio do laço entre os amigos.
 const elo=cria(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),n=ruido(vec2(cos(a),sin(a))*3.+uTempo*.5);
  float f=exp(-r*r*26.)*1.5+pow(max(1.-r,0.),3.)*(.2+.5*pow(n,2.))+exp(-pow((r-uK*.9)*9.,2.))*(1.-uK)*.9;gl_FragColor=vec4((uCor*f+vec3(1.,.95,.8)*exp(-r*r*60.))*uForca*smoothstep(1.,.8,r),0.);${saida}}`,26)

 const prontos=()=>[...tudo,gigante]
 return {maos,rasto,lua,lume,alma,feridas,ferida,bolha,gigante,peito,mensageiro,elo,prontos}
}
