// Objetos dos feitiços de expansão e da Faca Enfeitiçada: adaga e couraça, chama e rachaduras, fitas e redemoinho,
// isca, tigela, garra e lua, bola de cristal e olho, arco e flecha de luz.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {runa} from './ambiente.js'
import {junta,move} from './objetos.js'
import {limita,mistura} from './movimento.js'
import {desenho,estrela,circulo,interp,torno,tubo,dado} from './objetos4.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const PRATA=[.46,.49,.54],OURO=[.95,.66,.26],LATAO=[.72,.47,.2]
const SALIENTE=`vec3 saliente(vec3 N,float h){vec3 a=dFdx(vP),b=dFdy(vP),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*s);vec3 q=abs(d)*N-g;return dot(q,q)>1e-20?normalize(q):N;}`
// Células em volume. Devolve a distância até a emenda e o número da célula.
const CELULAS=`vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
 vec2 celula(vec3 p){vec3 c=floor(p);float a=9.,b=9.,id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=c+vec3(i,j,k),o=g+.15+.7*h3(g)-p;float d=dot(o,o);if(d<a){b=a;a=d;id=h3(g+9.).x;}else b=min(b,d);}return vec2(sqrt(b)-sqrt(a),id);}`

export function criarObjetos9(cena,comum,oficina,{mao}={}){
 const {uTempo}=comum,{cria}=oficina,solido=(o={})=>oficina.solido(o.pinta?{...o,pinta:'{'+o.pinta+'}'}:o),plano=new T.PlaneGeometry(1,1),conjuntos=[]
 const malha=(g,mat,ordem=22)=>{const m=new T.Mesh(Array.isArray(g)?junta(g):g,mat);m.frustumCulled=false;m.renderOrder=ordem;return m}
 const grupo=(...filhos)=>{const g=new T.Group();g.visible=false;g.add(...filhos);cena.add(g);conjuntos.push(g)
  const mats=new Set();g.traverse(o=>{if(o.material?.uniforms?.uSome)mats.add(o.material.uniforms)})
  g.some=k=>{for(const m of mats)m.uSome.value=k};g.brilha=(k,c)=>{for(const m of mats){m.uBrilha.value=k;if(c)m.uCor.value.setRGB(...c)}};return g}
 const solta=(...a)=>{const m=cria(...a);conjuntos.push(m);m.u=m.material.uniforms;return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const SOLIDO={transparent:false,depthWrite:true,blending:T.NormalBlending}

 // ---------- Faca Enfeitiçada ----------
 // A lâmina em folha, com fumaça verde presa no aço, runas que acendem do cabo à ponta e um rosto na fumaça.
 const LA=1.28,meia=y=>interp(y/LA,[[0,.05],[.05,.092],[.13,.07],[.34,.105],[.62,.085],[.86,.044],[1,.0]])[0]
 const lam=(()=>{const N=46,p=[],q=(y,x,z)=>[x,y,z];for(let i=0;i<N;i++){const a=i/N*LA,b=(i+1)/N*LA,A=meia(a),B=meia(b),ea=.024*(1-(a/LA)**5*.9),eb=.024*(1-(b/LA)**5*.9)
   for(const z of [1,-1])for(const x of [1,-1]){const v=[q(a,0,z*ea),q(a,x*A,0),q(b,x*B,0),q(b,0,z*eb)],o=z*x>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];for(const k of o)p.push(...v[k])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})()
 const sinais=desenho(256,2048,(c,w,h)=>{c.strokeStyle='#f00';c.lineWidth=13;for(let i=0;i<11;i++)runa(c,w/2,h*(.93-i*.079),64-i*2.6,Math.PI,i*3.7+2)})
 const uAdaga={uRunas:u(0),uFumo:u(.35),uSinais:u(sinais),uRosto:u(0)}
 const matLam=solido({uniforms:uAdaga,declara:`uniform float uRunas,uFumo,uRosto;uniform sampler2D uSinais;`,pinta:`
  vec2 q=vL.xy;float t=q.y/${LA.toFixed(2)};
  // Fumaça que se enrosca dentro do aço.
  vec2 w=q*vec2(11.,5.)+vec2(0.,-uTempo*.22);w+=1.5*(vec2(nuvem(w*.9+3.),nuvem(w*.9+8.))-.5);float f=nuvem(w),fio=pow(max(1.-abs(f*2.-1.),0.),4.);
  float faixa=smoothstep(.06,.2,t)*smoothstep(.8,.45,t),g=smoothstep(.42,.72,f+.18*fio)*faixa;
  C=mix(C,vec3(.03,.2,.075),g*.8);M=mix(M,.55,g);E=vec3(.06,.62,.2)*(g*.5+fio*faixa*.35)*uFumo;
  // Um rosto passa pela fumaça.
  vec2 r=(q-vec2(0.,.47+.02*sin(uTempo*.7)))*vec2(1.,.72);float cova=min(length((vec2(abs(r.x),r.y)-vec2(.026,.012))*vec2(1.,.85))-.014,length((r-vec2(0.,-.038))*vec2(1.6,1.))-.016),testa=smoothstep(.075,.03,length(r*vec2(1.05,.9)));
  E+=vec3(.25,1.1,.45)*uRosto*testa*(.55+.4*f)*smoothstep(0.,.012,cova);
  // Runas dos dois lados do vinco.
  float s=texture2D(uSinais,vec2(q.x*sign(vL.z)*6.25+.5,t)).r,h=texture2D(uSinais,vec2(q.x*sign(vL.z)*6.25+.5,t),3.5).r,k=smoothstep(uRunas*1.12,uRunas*1.12-.1,t)*step(.001,uRunas),beira=exp(-abs(t-uRunas*1.12+.03)*24.)*step(.001,uRunas)*step(uRunas,.99);
  s*=step(abs(q.x),.08);h*=step(abs(q.x),.08);C*=1.-.55*s*step(t,.98);E+=vec3(.3,1.7,.55)*(s*1.5+h*.5)*k*(.85+.15*sin(uTempo*9.+t*20.))+vec3(.5,1.8,.8)*beira*.6;`})
 // A guarda: braços que terminam em meia-lua, com o losango no centro.
 const guarda=(()=>{const s=new T.Shape(),l=[[0,.13],[.085,.075],[.2,.07],[.27,.1],[.335,.21],[.375,.255],[.352,.13],[.345,.03],[.375,-.075],[.395,-.165],[.315,-.1],[.25,-.035],[.17,-.035],[.1,-.075],[0,-.15]];s.moveTo(...l[0]);const lado=(p,m)=>{for(let i=1;i<p.length;i+=2){const a=p[i],b=p[Math.min(i+1,p.length-1)];s.quadraticCurveTo(m*a[0],a[1],m*b[0],b[1])}};lado(l,1);lado([...l].reverse(),-1)
  return new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelSize:.016,bevelThickness:.02,bevelSegments:3,curveSegments:8}).translate(0,0,-.0225)})()
 const matCabo=solido({declara:SALIENTE,pinta:`vec2 q=vL.xy-vec2(0.,-.005);float l=abs(q.x)+abs(q.y)*.82;
  // Losango negro com o sinal de prata.
  if(abs(vL.z)>.035&&abs(vL.y)<.12&&l<.075){float a=min(abs(q.x*.93+(q.y-.045)*.36*sign(q.x)*1.-0.),9.),pe=abs(abs(q.x)-(.045-q.y)*.36)-.006,barra=max(abs(q.y+.004)-.005,abs(q.x)-.03),d=min(max(pe,abs(q.y)-.045),barra);float s=smoothstep(.004,0.,d)+smoothstep(.006,0.,abs(l-.066)-.003);C=mix(vec3(.01,.012,.015),vec3(.8,.84,.9),min(s,1.));M=mix(.2,1.,min(s,1.));}
  // Couro trançado no punho.
  if(vL.y<-.18&&vL.y>-.52&&M<.1){float x=atan(vL.x,vL.z)*2.,y=vL.y*26.;float t=abs(fract((x+y)*.5)-.5),r=abs(fract((x-y)*.5)-.5);N=saliente(N,.02*min(t,r));C*=.35+1.3*min(t,r);}`})
 const garraP=i=>{const a=i/4*VOLTA+.4;return tubo([[Math.cos(a)*.045,-.6,Math.sin(a)*.045],[Math.cos(a)*.078,-.66,Math.sin(a)*.078],[Math.cos(a)*.083,-.73,Math.sin(a)*.083],[Math.cos(a)*.05,-.81,Math.sin(a)*.05]],.0095,14,6)}
 const punho=malha([[guarda,PRATA,1],[torno([[.036,-.13],[.05,-.14],[.052,-.17],[.042,-.18]],28),OURO,1],[torno([[.04,-.18],[.05,-.26],[.053,-.36],[.047,-.47],[.042,-.52]],28),[.09,.045,.03],0],[torno([[.042,-.515],[.058,-.525],[.058,-.545],[.045,-.56],[.034,-.58],[.05,-.6],[.05,-.615],[.03,-.62]],28),OURO,1],...[0,1,2,3].map(i=>[garraP(i),PRATA,1])],matCabo)
 const gema=malha([[torno([[0,-.6],[.035,-.62],[.066,-.67],[.074,-.72],[.064,-.77],[.035,-.815],[0,-.83]],36),[.5,.01,.015],.25]],solido({pinta:`float f=1.-max(dot(N,W),0.),k=nuvem(vL.xy*13.+vL.z*8.);C*=.25+.55*k;E=vec3(1.2,.02,.03)*(.015+.3*pow(max(dot(N,normalize(vec3(.35,-.75,.35))),0.),3.)+.07*k*k)-vec3(0.)*f+vec3(1.4,.9,.8)*pow(max(dot(N,normalize(vec3(-.4,.8,.7))),0.),40.);`}))
 const adaga=grupo(malha([[lam,[.62,.67,.72],1]],matLam),punho,gema);Object.assign(adaga,{u:uAdaga,LA})

 // A defesa do monstro: placas que flutuam na frente dele. uK monta, uTrinca racha e uQuebra espalha.
 const gCo=(()=>{const p=new T.IcosahedronGeometry(1,3).attributes.position,cel=new Map(),v=[V(),V(),V()],pos=[],cen=[],bar=[]
  // O dual da esfera de triângulos: placas de seis lados.
  for(let i=0;i<p.count;i+=3){v.forEach((q,j)=>q.fromBufferAttribute(p,i+j));const m=V().add(v[0]).add(v[1]).add(v[2]).normalize();for(const q of v){const k=q.toArray().map(x=>Math.round(x*500)).join();if(!cel.has(k))cel.set(k,{c:q.clone(),l:[]});cel.get(k).l.push(m)}}
  for(const {c,l} of cel.values()){if(c.z<.16)continue;const a=V(0,1,0).cross(c).normalize(),b=c.clone().cross(a),g=q=>Math.atan2(q.dot(b),q.dot(a));l.sort((x,y)=>g(x)-g(y));l.forEach((q,i)=>{const w=l[(i+1)%l.length];for(const [z,k] of [[c,1],[q,0],[w,0]]){pos.push(z.x,z.y,z.z);cen.push(c.x,c.y,c.z);bar.push(k,k,k)}})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aC',new T.Float32BufferAttribute(cen,3));g.setAttribute('aB',new T.Float32BufferAttribute(bar,3));return g})()
 const couraca=solta(gCo,{uK:u(0),uTrinca:u(0),uQuebra:u(0),uFuro:u(V(0,0,1))},
  `attribute vec3 aC,aB;uniform float uTempo,uK,uQuebra;uniform vec3 uFuro;varying vec3 vB,vC,vN,vP;varying float vA;
  float so(float n){return fract(sin(n)*43758.5);}
  void main(){float s=so(dot(aC,vec3(12.9,78.2,37.7)));vB=aB;vC=aC;float nasce=clamp(uK*1.7-(aC.y*.5+.5)*.5-s*.2,0.,1.);float q=max(uQuebra*1.25-distance(normalize(aC),normalize(uFuro))*.22,0.);
   float g=q*(5.+9.*s),C=cos(g),S=sin(g);vec3 e=normalize(vec3(s-.5,so(s*7.)-.5,so(s*13.)-.5)),d=(position-aC)*(.95-.3*q)*nasce;d=d*C+cross(e,d)*S+e*dot(e,d)*(1.-C);
   vec3 p=aC*(1.+.5*(1.-nasce)+q*(1.1+1.3*s))+d+vec3(0.,.02*sin(uTempo*2.+s*20.)-1.7*q*q,0.);vA=nasce*(1.-smoothstep(.45,1.,q));
   vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*(aC*C+cross(e,aC)*S));gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uTrinca;uniform vec3 uCor,uFuro;varying vec3 vB,vC,vN,vP;varying float vA;${ruido}
  void main(){if(vA<.01)discard;float b=clamp(vB.x,0.,1.),l=smoothstep(.1,.035,b),dentro=exp(-b*6.)*.4;vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;float f=pow(1.-max(dot(N,W),0.),2.),r=pow(max(dot(N,normalize(W+vec3(-.35,1.,.45))),0.),30.);
   float d=distance(normalize(vC),normalize(uFuro)),n=nuvem(vP.xy*7.+vP.z*5.),v=smoothstep(.055,.0,abs(n-.48))*smoothstep(uTrinca*1.7,uTrinca*1.7-.3,d)*step(.001,uTrinca);
   vec3 c=uCor*(.05+l*.75+dentro+f*.45+.1*n)+vec3(.6,.75,1.)*r*.16+vec3(.3,1.3,.5)*v*.85+vec3(.3,1.2,.45)*exp(-d*5.)*uTrinca*.35;float a=(.3+.3*l+.2*f)*vA*uForca;
   gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*vA*uForca,a);}`,23)

 // ---------- Arruinar ----------
 // Línguas de fogo amarelo-esverdeado que saltam de um ponto a outro, como na pintura.
 const NC=7,PS=52,pos=[],idx=[];for(let i=0;i<=PS;i++){pos.push(-1,i/PS,0,1,i/PS,0);if(i<PS){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const gF=n=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.instanceCount=n;g.setAttribute('aF',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:n},(_,i)=>i)),1));return g}
 const chicote=solta(gF(NC),{uA:u(V()),uB:u(V()),uAte:u(0),uDe:u(0),uGrosso:u(.3),uAlto:u(.7)},
  `attribute float aF;uniform vec3 uA,uB;uniform float uTempo,uAte,uGrosso,uAlto;varying float vS,vX,vF;${ruido}
  vec3 onde(float s){vec3 p=mix(uA,uB,s);float e=sin(3.1416*min(s*1.02,1.)),t=uTempo*2.6;p.y+=e*uAlto*(.5+.16*aF);
   p+=e*uAlto*1.5*(vec3(ruido(vec2(s*4.-t,aF*3.1)),ruido(vec2(s*4.6-t*1.1,aF*5.3+9.)),ruido(vec2(s*4.2-t*.9,aF*7.7+4.)))-.5);return p;}
  void main(){float s=position.y;vec4 a=viewMatrix*vec4(onde(s),1.),b=viewMatrix*vec4(onde(s+.02),1.);vec2 d=normalize(b.xy-a.xy+1e-5);
   a.xy+=vec2(-d.y,d.x)*position.x*uGrosso*(aF<2.?1.:.42)*(.45+.9*ruido(vec2(s*7.-uTempo*4.,aF*2.)))*smoothstep(0.,.1,s);vS=s;vX=position.x;vF=aF;gl_Position=projectionMatrix*a;}`,
  `uniform float uTempo,uForca,uAte,uDe;uniform vec3 uCor;varying float vS,vX,vF;${ruido}
  void main(){float n=nuvem(vec2(vX*1.4+vF*5.,vS*7.-uTempo*4.4)),m=nuvem(vec2(vX*3.-vF,vS*15.-uTempo*7.)),x=abs(vX);
   float f=smoothstep(1.,.2,x+(n-.4)*1.5)*(.15+.95*m)*smoothstep(uAte,uAte-.12,vS+.1*n)*smoothstep(uDe-.02,uDe+.14,vS+.1*n);
   vec3 c=mix(vec3(.17,.24,.005),vec3(.62,.86,.04),smoothstep(.12,.5,f));c=mix(c,vec3(1.1,1.1,.4),smoothstep(.62,1.05,f));gl_FragColor=vec4(c*min(f*1.2,1.)*.55,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,clamp(f*.8,0.,.55)*uForca);}`,24)
 // Rachaduras: a peça vira pedra e abre emendas em brasa. Serve para a carta e, vestida sobre o corpo, para o monstro em 3D.
 const uRacha={uTempo,uK:u(0),uPedra:u(0),uLuzR:u(1),uAbre:u(0)}
 const RACHA=`float K=uK*1.35;float n=nuvem(P3.xy*F*.8+P3.z*F);vec3 T3=P3*F+.5*(vec3(ruido(P3.xy*F*2.6+P3.z*5.),ruido(P3.yz*F*2.6+7.),ruido(P3.zx*F*2.6+3.))-.5);vec2 c1=celula(T3*.8),c2=celula(T3*2.1+4.);float alcance=smoothstep(K,K-.35,D+.25*(n-.5));
   float larga=(.028+.1*uAbre)*smoothstep(.28,.6,ruido(P3.xy*F*1.1+P3.z*F+11.)),v1=smoothstep(larga,larga*.2,c1.x)*step(.002,larga)*alcance,v2=smoothstep(.04,.01,c2.x)*smoothstep(.5,.62,ruido(P3.xy*F*1.7+P3.z*F+2.))*smoothstep(K-.3,K-.7,D)*.6,v=max(v1,v2);v+=exp(-c1.x*14.)*.13*alcance*step(.01,larga);
   float frente=exp(-abs(D-K+.15)*9.)*step(.001,uK)*step(uK,.99),pedra=uPedra*alcance;`
 const trinca=solta(plano,{...uRacha,uProp:u(1.5)},vertPlano,`uniform float uTempo,uK,uPedra,uLuzR,uAbre,uProp,uForca;varying vec2 vUv;${ruido}${CELULAS}
  void main(){vec2 p=(vUv-.5)*vec2(1.,uProp);vec3 P3=vec3(p,.3);float F=4.2,D=length(p-vec2(0.,.2))*1.15;${RACHA}
   vec3 cor=vec3(.105,.1,.085)*(.45+.9*n)*(.8+.5*c1.y)*pedra*.86;float a=max(pedra*.86,min(v,1.));cor=mix(cor,vec3(.0),min(v,1.));cor+=vec3(1.1,1.35,.14)*(v*(.3+1.1*n*n)*uLuzR+frente*.35*uLuzR);
   gl_FragColor=vec4(cor,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,a*uForca);}`,9)
 trinca.u.uForca.value=1
 const cascas=new Map()
 // Uma segunda pele rachada sobre um corpo em 3D, na mesma pose.
 function casca(corpo){
  if(cascas.has(corpo))return cascas.get(corpo)
  const U={...uRacha,uSome:corpo.u.uDissolve,uF:u(corpo.dados.escala/.24),uMeio:u(V())},lista=[],copias=[];corpo.raiz.traverse(o=>{if(o.isSkinnedMesh)lista.push(o)})
  for(const o of lista){const corta=o.material.alphaTest>0
   const m=new T.SkinnedMesh(o.geometry,new T.ShaderMaterial({uniforms:{...U,uMapa:u(o.material.map)},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`varying vec3 vN,vP,vL;varying vec2 vUv;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){vUv=uv;vL=position;
     #include <beginnormal_vertex>
     #include <skinbase_vertex>
     #include <skinnormal_vertex>
     #include <begin_vertex>
     #include <skinning_vertex>
     vec4 w=modelMatrix*vec4(transformed,1.);vN=normalize(mat3(modelMatrix)*objectNormal);vP=w.xyz+vN*.004;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader:`uniform sampler2D uMapa;uniform float uTempo,uK,uPedra,uLuzR,uAbre,uF,uSome;uniform vec3 uMeio;varying vec3 vN,vP,vL;varying vec2 vUv;${ruido}${CELULAS}
    void main(){${corta?'if(texture2D(uMapa,vUv).a<.45)discard;':''}vec3 P3=vL;float F=uF,D=distance(vP,uMeio)*.62;${RACHA}
     vec3 N=normalize(vN);float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),some=1.;if(uSome>0.&&c1.y*.55+n*.55<uSome*1.15)discard;
     vec3 cor=vec3(.15,.142,.12)*(.2+1.*d)*(.55+.8*n)*(.8+.45*c1.y)*pedra*.88;float a=max(pedra*.88,min(v,1.));cor=mix(cor,vec3(0.),min(v,1.));cor+=vec3(1.1,1.35,.14)*(v*(.3+1.1*n*n)*uLuzR+frente*.4*uLuzR);
     gl_FragColor=vec4(cor,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*some,a*some);}`}))
   m.bind(o.skeleton,o.bindMatrix);m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.frustumCulled=false;m.renderOrder=21;m.visible=false;o.parent.add(m);copias.push(m)}
  const d={u:U,mostra(v){for(const m of copias)m.visible=v}};cascas.set(corpo,d);return d
 }

 // ---------- Banimento e Projeção Astral ----------
 // Fitas que ligam dois pontos: negras com beira azul, ou de seda e luz. uEnrola as faz dar a volta no segundo ponto.
 const NFI=14
 const novasFitas=()=>solta(gF(NFI),{uA:u(V()),uB:u(V()),uAte:u(0),uDe:u(0),uEscuro:u(1),uEnrola:u(0),uSolto:u(.6),uLarga:u(.09),uRaioB:u(.5)},
  `attribute float aF;uniform vec3 uA,uB;uniform float uTempo,uEnrola,uSolto,uLarga,uRaioB;varying float vS,vX,vF;${ruido}
  vec3 onde(float s){float z=fract(aF*.618),e=sin(3.1416*clamp(s*1.05,0.,1.)),t=uTempo*1.5;vec3 p=mix(uA,uB+vec3(sin(aF*2.4),cos(aF*1.7),sin(aF*3.9))*vec3(.45,.55,.3)*uRaioB*1.6,smoothstep(0.,1.,s));
   p.y+=e*uSolto*(z*1.5-.25);p+=e*uSolto*1.3*(vec3(ruido(vec2(s*2.6-t*.7,aF*3.1)),ruido(vec2(s*3.-t*.8,aF*5.3+9.)),ruido(vec2(s*2.8-t*.6,aF*7.7+4.)))-.5);
   // Perto do fim, a fita se enrosca no corpo.
   float k=smoothstep(.62,1.,s)*uEnrola,g=s*(12.+3.*z)+aF*2.4-uTempo*2.;vec3 q=uB+vec3(cos(g)*uRaioB,(s-.8)*4.2*uRaioB*(z-.5)*2.+(z-.5)*uRaioB*1.6,sin(g)*uRaioB*.8);return mix(p,q,k);}
  void main(){float s=position.y;vec4 a=viewMatrix*vec4(onde(s),1.),b=viewMatrix*vec4(onde(s+.015),1.);vec2 d=normalize(b.xy-a.xy+1e-5);float z=fract(aF*.381+.2);
   a.xy+=vec2(-d.y,d.x)*position.x*uLarga*(.35+1.1*z)*(.35+.65*sin(3.1416*min(s*1.02,1.)));vS=s;vX=position.x;vF=aF;gl_Position=projectionMatrix*a;}`,
  `uniform float uTempo,uForca,uAte,uDe,uEscuro;uniform vec3 uCor;varying float vS,vX,vF;${ruido}
  void main(){float x=abs(vX),n=nuvem(vec2(vX*1.3+vF*3.,vS*6.-uTempo*1.2)),vai=smoothstep(uAte,uAte-.08,vS)*smoothstep(uDe-.01,uDe+.08,vS),corpo=smoothstep(1.,.7,x+.35*(n-.4)),beira=smoothstep(.45,.95,x)*corpo;
   float ponta=exp(-max(uAte-vS,0.)*16.)*step(uAte,1.01);vec3 negro=vec3(.004,.008,.012)*corpo+uCor*(beira*.5*(.4+n)+ponta*corpo*1.4)+uCor*pow(max(1.-vS,0.),3.)*corpo*.5;
   float fio=pow(max(1.-abs(n*2.-1.),0.),3.);vec3 seda=(uCor*(exp(-x*x*3.)*(.05+.28*n*n)+fio*.2*(1.-x))+vec3(.7,.9,1.)*exp(-x*x*40.)*.12*n);
   vec3 c=mix(seda,negro,uEscuro);gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*vai*uForca,corpo*uEscuro*.93*vai*uForca);}`,24)
 const fitas=novasFitas(),seda=novasFitas()
 // O redemoinho no chão: um funil escuro que gira, com a luz azul lá no fundo.
 const novoRedemoinho=()=>{const m=solta(plano,{uAbre:u(0),uGira:u(1)},
  `varying vec2 vUv;varying vec3 vO;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vec3 d=normalize(m.xyz-cameraPosition);mat3 R=mat3(modelMatrix);vO=vec3(dot(d,normalize(R[0])),dot(d,normalize(R[1])),dot(d,normalize(R[2])));gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uAbre,uGira;varying vec3 vO;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p),R=uAbre*.86+.0001;float n0=ruido(p/(r+.001)*2.+uTempo*.5);
   if(r>1.)discard;vec3 c=vec3(0.);float a=0.;vec2 v=vO.xy/max(abs(vO.z),.35);
   // Fatias do funil: cada uma mais funda, mais estreita e girando mais depressa.
   for(int i=0;i<7;i++){float z=float(i)/6.;vec2 q=p+v*z*.8*uAbre;float s=length(q)/(R*(1.-.78*z)+1e-4);float g=atan(q.y,q.x)+uGira*(uTempo*(1.6+3.*z)+log(s+.08)*2.6)+z*2.1;
    float n=nuvem(vec2(cos(g),sin(g))*(1.4+s)+z*5.),b=.5+.5*sin(g*3.+n*5.),anel=smoothstep(1.06,.94,s)*smoothstep(.45,.9,s);vec3 w=mix(vec3(.004,.012,.02),uCor*(.16+.35*z),pow(b*n*1.6,2.))+uCor*pow(max(b*n*1.35,0.),6.)*(.6+z);
    float k=anel*(1.-a*.55);c+=w*k*.85;a=max(a,smoothstep(1.03,.97,s));}
   vec2 q=p+v*.8*uAbre;c+=(uCor*1.3+vec3(.35))*exp(-dot(q,q)/(R*R*.03+1e-4))*uAbre;
   float beira=exp(-pow((r-R)*13.,2.))*(.35+.8*n0);c+=uCor*beira*.7;a=max(a*.96,beira*.4);float f=smoothstep(1.,.93,r)*uForca*step(.003,uAbre);gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*f,a*f);}`,6);m.rotation.x=-Math.PI/2;return m}
 const redemoinhos=[novoRedemoinho(),novoRedemoinho()]
 // O vento em volta dele: um funil aberto, só de riscos.
 const novoFunil=()=>solta(new T.CylinderGeometry(1,.32,1,72,24,true).translate(0,.5,0),{uGira:u(1),uSobe:u(1)},`varying vec2 vUv;varying vec3 vP,vN;uniform float uTempo;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec3 p=position;float k=uv.y;p.xz*=.9+.25*k*k;p.x+=.1*sin(uTempo*2.3+k*4.)*k;p.z+=.08*cos(uTempo*1.9+k*5.)*k;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uGira,uSobe;varying vec3 vP,vN;${cabeca}void main(){float a=vUv.x*6.2832+uGira*(uTempo*3.4+vUv.y*3.2),y=vUv.y;float n=nuvem(vec2(cos(a),sin(a))*1.7+vec2(y*2.6,-uTempo*.5)),r=pow(max(1.-abs(nuvem(vec2(cos(a)*2.6+y*5.,sin(a)*2.6))*2.-1.),0.),7.);
   float f=smoothstep(.05,.6,abs(dot(normalize(vN),normalize(cameraPosition-vP))))*(pow(n,3.)*1.1+r*.55)*smoothstep(0.,.1,y)*smoothstep(uSobe,uSobe-.5,y);gl_FragColor=vec4(mix(uCor,vec3(.5,.7,.72),.35)*f*.8,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,f*.45*uForca);}`,23)
 const funis=[novoFunil(),novoFunil()]

 // ---------- Atrair Monstro ----------
 // A isca: um naco vermelho num anzol de prata, com brilho próprio.
 const naco=new T.IcosahedronGeometry(1,14);{const p=naco.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const b=1+.16*Math.sin(v.x*3.1+v.y*4.3+1)+.1*Math.sin(v.y*7.3-v.z*5.)+.05*Math.sin(v.x*13+v.z*9);p.setXYZ(i,v.x*.17*b*(1+.25*v.y),v.y*.25*b,v.z*.13*b)}naco.computeVertexNormals()}
 const uIsca={uPulsa:u(.4)}
 const isca=grupo(malha([[naco,[.52,.03,.03],0,move(0,-.28,0)],[new T.IcosahedronGeometry(.085,3).scale(1.4,.8,.9),[.6,.05,.04],0,move(.12,-.46,.03,.3,.2,.5)]],solido({uniforms:uIsca,declara:'uniform float uPulsa;'+SALIENTE,pinta:`vec2 q=vL.xy*vec2(9.,13.)+vL.z*6.;float n=nuvem(q+1.4*nuvem(q*.7)),g=smoothstep(.56,.72,nuvem(vL.xy*vec2(13.,6.)+vL.z*9.+5.));N=saliente(N,.02*n);C=mix(C*(.45+.95*n),vec3(.75,.5,.4),g*.7);
   float s=pow(max(dot(N,normalize(W+vec3(-.35,1.,.45))),0.),60.);E=vec3(.9,.8,.75)*s*.9+vec3(1.6,.09,.05)*uPulsa*(.12+.35*pow(1.-max(dot(N,W),0.),2.)+.15*n);`})),
  malha([[tubo([[0,.2,0],[0,.02,0],[0,-.3,0],[.03,-.5,0],[.13,-.6,0],[.25,-.52,0],[.27,-.36,0]],.017,40,8),PRATA,1],[new T.ConeGeometry(.03,.13,8),PRATA,1,move(.268,-.31,0,0,0,.05)],[new T.ConeGeometry(.018,.09,8),PRATA,1,move(.235,-.37,0,0,0,.9)],[new T.TorusGeometry(.04,.013,8,20),PRATA,1,move(0,.235,0)]],solido()))
 isca.u=uIsca

 // ---------- Induzir Coragem ----------
 // Uma bacia de vidro sobre um pé de ferro torcido. A água dentro dela brilha e solta vapor.
 const RB=.74,vidroPerfil=[[.05,-.02],[.16,-.015],[.34,.045],[.54,.16],[.68,.3],[RB,.4],[RB+.035,.42],[RB+.03,.435],[RB-.01,.425],[.655,.31],[.52,.18],[.33,.07],[.15,.015],[0,.01]]
 const vidro=solta(torno(vidroPerfil,96),{uLuzB:u(0)},`varying vec3 vN,vP,vL;void main(){vL=position;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uLuzB;uniform vec3 uCor;varying vec3 vN,vP,vL;${ruido}void main(){vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;float f=pow(max(1.-dot(N,W),0.),2.2);vec3 R=reflect(-W,N);
   float j=smoothstep(.975,.99,dot(R,normalize(vec3(-.6,.7,.35))))+.5*smoothstep(.98,.992,dot(R,normalize(vec3(.8,.5,.3))));float onda=pow(max(nuvem(vec2(atan(vL.z,vL.x)*4.,vL.y*9.-uTempo*.5)),0.),3.);
   vec3 c=vec3(.3,.38,.45)*f*.42+vec3(1.,.97,.9)*j*.6+uCor*uLuzB*(.03+onda*.45+f*.16)+vec3(.8,.85,.9)*smoothstep(.40,.425,vL.y)*.12;float a=.07+.35*f+.3*j;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,min(a,.7)*uForca);}`,23)
 const agua=solta(new T.CircleGeometry(.63,64).rotateX(-Math.PI/2).translate(0,.275,0),{uLuzB:u(0),uGota:u(new T.Vector4(0,0,9,0))},`varying vec2 vQ;varying vec3 vP;void main(){vQ=position.xz/.63;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uTempo,uForca,uLuzB;uniform vec3 uCor;uniform vec4 uGota;varying vec2 vQ;varying vec3 vP;${ruido}void main(){float r=length(vQ);vec2 q=vQ*3.;float t=uTempo*.45;vec2 w=vec2(nuvem(q+t),nuvem(q-t+5.));float c1=pow(max(1.-abs(nuvem(q*1.3+w*1.8)*2.-1.),0.),5.);
   float d=distance(vQ,uGota.xy),o=sin(d*26.-uGota.z*16.)*exp(-d*3.)*exp(-uGota.z*2.2)*uGota.w;vec3 c=vec3(.03,.06,.075)*(.6+w.x)+uCor*uLuzB*(.07+.6*c1+.25*exp(-r*r*3.)+.5*max(o,0.))+vec3(.75,.85,.9)*(pow(max(o,0.),2.)*.7+.12*smoothstep(.62,.8,w.y));float a=smoothstep(1.,.95,r)*uForca;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*a,a*.9);}`,22.6)
 const FERRO=[.33,.33,.38],perna=i=>{const a=i/3*VOLTA+.5,c=Math.cos(a),s=Math.sin(a);return [tubo([[.05,-.06],[.2,-.12],[.3,-.3],[.17,-.5],[.13,-.68],[.27,-.84],[.42,-.86],[.44,-.77],[.36,-.74]].map(([r,y])=>[c*r,y,s*r]),.024,48,8),FERRO,1]}
 const pedestal=grupo(malha([[torno([[0,-.13],[.1,-.13],[.13,-.09],[.12,-.03],[.19,-.0],[.2,.02],[.05,.02],[0,.02]],36),FERRO,1],...[0,1,2].map(perna),[new T.TorusGeometry(.2,.014,8,40).rotateX(Math.PI/2),FERRO,1,move(0,-.5,0)]],solido({pinta:'C*=.6+.6*n;'})))
 const tigela=new T.Group();tigela.visible=false;cena.add(tigela);tigela.add(pedestal,agua,vidro);for(const m of [pedestal,agua,vidro]){conjuntos.splice(conjuntos.indexOf(m),1)};conjuntos.push(tigela);for(const m of [pedestal,agua,vidro])Object.defineProperty(m,'visible',{get:()=>true,set(){}})
 Object.assign(tigela,{agua,vidro,luz(k,cor){for(const m of [agua,vidro]){m.u.uLuzB.value=k;if(cor)m.u.uCor.value.setRGB(...cor)}},some(k){pedestal.some(k);vidro.u.uForca.value=agua.u.uForca.value=1-k},brilha:(k,c)=>pedestal.brilha(k,c)});tigela.some(0)
 // O horror que avança: uma onda negra com rostos e mãos, que se desmancha quando encontra o calor.
 const onda=solta(plano,{uK:u(0),uParte:u(0)},vertPlano,`uniform float uK,uParte;${cabeca}
  float cara(vec2 p,float s){p/=s;p.x*=1.15+.1*p.y;float o=min(length((vec2(abs(p.x),p.y)-vec2(.17,.1))*vec2(.9,1.25))-.1,length((p-vec2(0.,-.27))*vec2(1.7,.8))-.16);return smoothstep(.62,.2,length(p*vec2(1.2,.85)))*smoothstep(-.02,.05,o);}
  void main(){vec2 p=(vUv-.5)*2.;float t=uTempo;vec2 w=vec2(nuvem(p*2.+vec2(-t*.7,t*.2)),nuvem(p*2.+vec2(-t*.6,5.-t*.3)));vec2 q=p+(w-.5)*.55;float n=nuvem(q*3.4+vec2(-t*1.3,0.)),r=length(q*vec2(.92,1.05));
   float corpo=smoothstep(.98,.25,r+(n-.5)*.8-(uK-1.)*.8);float f=0.;q=p+(w-.5)*.2;f=max(f,cara(q-vec2(.02,.06),.62));f=max(f,cara(q-vec2(-.55,-.22+.05*sin(t*1.3)),.36)*.7);f=max(f,cara(q-vec2(.52,-.3+.04*cos(t)),.4)*.75);f=max(f,cara(q-vec2(.36,.52),.3)*.6);f=max(f,cara(q-vec2(-.42,.46),.32)*.65);
   vec3 c=vec3(.012,.004,.02)+uCor*(pow(max(n,0.),3.)*.8+f*(.3+.9*n)*.75);float buraco=smoothstep(uParte*1.25-.15,uParte*1.25+.1,length(p)+(n-.5)*.5+.001);if(uParte<=0.)buraco=1.;c+=vec3(1.5,.85,.35)*(1.-abs(buraco*2.-1.))*step(.001,uParte)*.8;
   float a=corpo*buraco*uForca*smoothstep(1.,.85,max(abs(p.x),abs(p.y)));gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*a,a*.93);}`,24)
 // O calor em volta de quem é protegido: ondas de ar dourado, sem casca.
 const calor=solta(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p*vec2(1.12,.92)),a=atan(p.y,p.x);float n=nuvem(p*2.6+vec2(0.,-uTempo*.9)),raio=ruido(vec2(cos(a),sin(a))*3.2+uTempo*.25)*ruido(vec2(cos(a),sin(a))*7.-uTempo*.4);
   float R=uK*.72,anel=exp(-pow((r-R-(n-.5)*.34)*(r>R?8.:7.),2.)),miolo=smoothstep(R+.05,R*.1,r)*(.02+.13*n*n);float f=(anel*(.16+1.3*n*n)+miolo+raio*exp(-r*2.2)*smoothstep(0.,.25,r)*.16*uK)*smoothstep(1.,.8,r)*step(.002,uK);gl_FragColor=vec4(uCor*vec3(1.,.74,.42)*f+vec3(1.,.8,.42)*anel*n*n*n*.9,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,f*.1*uForca);}`,21)

 // ---------- A Fera Interior ----------
 // A garra usa a mão que já veio com o jogo e ganha unhas de marfim. Dedos em +y, palma em +z.
 const DEDOS=[[[.0103,.175,.0591],[.0139,.1679,.0473],[-.0032,.0916,.0486],[.0014,.1012,.0448]],[[-.0244,.1643,.0573],[-.0249,.1604,.0425],[-.0272,.0934,.0425],[-.0284,.1087,.0413]],[[.0328,.1618,.0563],[.0266,.1611,.0425],[.015,.0821,.0367],[.0145,.1,.0412]],[[.0486,.1315,.0445],[.0469,.1313,.0304],[.0358,.0804,.0251],[.0391,.0949,.0291]],[[-.0555,.1177,.0622],[-.0535,.1051,.0567],[-.0244,.0903,.0812],[-.0316,.0836,.0716]]]
 const CAMADAS=18,gPata=(()=>{
  const g=new T.InstancedBufferGeometry(),b=mao?.attributes?.aFecha&&mao,P=b?[...b.attributes.position.array]:[],F=b?[...b.attributes.aFecha.array]:[],n=b?[...b.attributes.normal.array]:[],nf=b?[...b.attributes.aNorFecha.array]:[],I=b?[...b.index.array]:[],G=new Array(P.length/3).fill(0)
  const N=12,M=8
  DEDOS.forEach(([a,ab,f,fb],k)=>{
   const L=[.105,.1,.1,.09,.085][k],r0=.0095,unha=(tip,baseP,curva)=>{const o=V(...tip),d=V(...tip).sub(V(...baseP)).normalize(),sobe=V(0,1,0),dir=curva?d:d.clone().lerp(sobe,.62).normalize(),dobra=curva?V(0,-.6,-.5):V(0,-.05,1).normalize(),lado=V().crossVectors(dir,dobra).normalize(),cima=V().crossVectors(lado,dir).normalize(),q=[]
    for(let i=0;i<=N;i++){const s=i/N,c=o.clone().addScaledVector(dir,-.012+L*Math.sin(s*1.25)/.95).addScaledVector(cima,-L*.62*(1-Math.cos(s*1.35))),R=r0*(1-s**1.4)*(1+.35*Math.sin(Math.min(1,s*4)*Math.PI));for(let j=0;j<M;j++){const t=j/M*VOLTA,v=lado.clone().multiplyScalar(Math.cos(t)*.75).addScaledVector(cima,Math.sin(t));q.push([c.clone().addScaledVector(v,Math.max(R,.0002)),v])}}return q}
   const A=unha(a,ab,false),B=unha(f,fb,true),ini=P.length/3;A.forEach(([p,v],i)=>{P.push(p.x,p.y,p.z);n.push(v.x,v.y,v.z);F.push(...B[i][0].toArray());nf.push(...B[i][1].toArray());G.push(1+Math.floor(i/M)/N)})
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){const x=ini+i*M+j,y=ini+i*M+(j+1)%M;I.push(x,x+M,y,y,x+M,y+M)}})
  for(const [k,v] of Object.entries({position:P,normal:n,aFecha:F,aNorFecha:nf}))g.setAttribute(k,new T.Float32BufferAttribute(v,3));g.setAttribute('aUnha',new T.Float32BufferAttribute(G,1));g.setIndex(I);g.instanceCount=CAMADAS;g.setAttribute('aCamada',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:CAMADAS},(_,i)=>i/(CAMADAS-1))),1));return g})()
 const novaPata=lado=>{
  const U={uTempo,uForca:u(0),uAgarra:u(0),uPelo:u(1),uOca:u(0),uCor:u(new T.Color(1.3,.72,.2))},vert=`attribute vec3 aFecha,aNorFecha;attribute float aUnha,aCamada;uniform float uTempo,uAgarra,uPelo;varying vec3 vN,vP,vL;varying float vG,vH,vT;${ruido}
   void main(){vec3 p=mix(position,aFecha,uAgarra),n=normalize(mix(normal,aNorFecha,uAgarra));float b=min(p.y+.01,0.);p.x-=b*.42;p.z-=b*.27;vL=p;vG=aUnha;
    // Pelo em camadas: comprido nas costas da mão e no braço, curto nos dedos e quase nenhum na palma.
    float t=1.-step(.5,aUnha),costas=smoothstep(.55,-.5,normal.z),braco=smoothstep(.06,-.06,position.y),l=t*uPelo*(.004+.013*costas+.03*braco*(.35+.65*costas))*(.7+.6*ruido(position.xy*vec2(60.,34.)));
    p.x*=1.+.12*smoothstep(.03,-.05,p.y);vH=aCamada;vT=l;p+=n*(t*.002+l*aCamada*(1.-.3*aCamada))+vec3(.12*sin(uTempo*2.2+p.y*30.),-1.,-.1)*l*aCamada*aCamada*1.1;if(aCamada>0.&&t<.5)p=vec3(0.,0.,50.);
    float s=max(-p.y-.08,0.);p.x+=s*s*3.*sin(uTempo*3.+p.y*20.)*.3;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*m;}`
  const m=new T.Mesh(gPata,new T.ShaderMaterial({uniforms:U,vertexShader:vert,transparent:true,depthWrite:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   fragmentShader:`uniform float uTempo,uForca,uOca;uniform vec3 uCor;varying vec3 vN,vP,vL;varying float vG,vH,vT;${ruido}${CELULAS}
   void main(){float f0=1.;if(vH>0.){vec3 g=vL*vec3(300.,260.,300.),d=fract(g)-.5;float h=.25+.75*h3(floor(g)).x;f0=length(d.xy*d.xy+d.z*d.z*.4);if(vH>h||length(d)>.72*(1.-vH/h)+.12)discard;}vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;float f=pow(1.-max(dot(N,W),0.),2.),d=max(dot(N,normalize(vec3(-.35,1.,.5))),0.),n=nuvem(vL.xy*vec2(60.,24.)),fio=ruido(vec2(vL.x*230.+n*3.,vL.y*34.));
    float some=smoothstep(-.235,-.09,vL.y+(nuvem(vec2(vL.x*24.,vL.y*13.-uTempo*1.7))-.5)*.13);if(some*uForca<.04)discard;
    vec3 c=mix(vec3(.016,.01,.007),mix(vec3(.17,.105,.055),vec3(.3,.2,.115),n),vH*vH*.8+.2*vH)*(.3+1.1*d)+uCor*(f*(.12+.75*vH)+.03*vH);float a=mix(.93,.35+.5*f,uOca);
    if(vG>.5){float s=vG-1.;c=mix(vec3(.4,.26,.12),vec3(.95,.86,.62),smoothstep(.05,.5,s))*(.3+.85*d)*(.8+.3*ruido(vec2(s*30.,vL.x*300.)))+vec3(1.,.9,.6)*pow(max(dot(N,normalize(W+vec3(-.35,1.,.5))),0.),36.)*.9+uCor*f*.45;a=.97;}
    c+=uCor*uOca*(.05+.3*n*n);gl_FragColor=vec4(c,1.);${saida}float k=some*uForca;gl_FragColor=vec4(gl_FragColor.rgb*k,a*k);}`}))
  m.u=U;m.renderOrder=24;m.frustumCulled=false;m.visible=false;m.lado=lado;cena.add(m);conjuntos.push(m);return m}
 const patas=[novaPata(1),novaPata(-1)]
 // Lua cheia baixa e amarela, com nuvens passando na frente e a cabeça do lobo contra ela.
 const lobo=desenho(1024,1024,(c,w,h)=>{
  // Perfil uivando, focinho para o alto, orelha para trás e juba solta. Vermelho: corpo. Verde: olho e dentes.
  const P=[[.04,1.05],[.08,.9],[.14,.74],[.195,.62],[.235,.52],[.262,.44],[.275,.385],[.262,.345],[.238,.292],[.292,.305],[.342,.318],[.38,.3],[.41,.272],[.434,.245],[.462,.222],[.494,.196],[.524,.168],[.55,.143],[.575,.132],[.597,.14],[.606,.16],[.602,.18],[.59,.198],[.574,.222],[.56,.25],[.55,.278],[.548,.298],[.562,.296],[.584,.28],[.606,.266],[.624,.264],[.632,.277],[.627,.297],[.612,.322],[.596,.35],[.59,.385],[.6,.435],[.622,.5],[.655,.58],[.695,.67],[.73,.77],[.755,.88],[.78,1.05]]
  const cur=new T.CatmullRomCurve3(P.map(([x,y])=>new T.Vector3(x*w,y*h,0)),false,'centripetal'),pts=cur.getPoints(260);c.fillStyle=c.strokeStyle='#f00';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill()
  // Tufos afilados que nascem do contorno e caem para fora.
  const r=dado(17),tufo=(x,y,a,l,g)=>{const nx=Math.cos(a),ny=Math.sin(a);c.beginPath();c.moveTo(x-ny*g,y+nx*g);c.quadraticCurveTo(x+nx*l*.6,y+ny*l*.6-l*.12,x+nx*l,y+ny*l);c.quadraticCurveTo(x+nx*l*.45,y+ny*l*.45+l*.1,x+ny*g,y-nx*g);c.fill()}
  for(let i=0;i<760;i++){const t=r(),p=cur.getPoint(t),d=cur.getTangent(t),y=p.y/h,cara=y<.37&&p.x/w>.3;if(y>1||cara&&(p.y/h<.33||p.x/w>.53))continue;const fora=Math.atan2(-d.x,d.y),k=cara?.25:Math.min(1,(y-.28)*2.2);let a=Math.atan2(Math.sin(fora)*.45+.75,Math.cos(fora)*(1-.2*r()));tufo(p.x-Math.cos(fora)*6,p.y-Math.sin(fora)*6,a+(r()-.5)*.5,(26+72*r())*Math.max(k,.25),5+9*k*r())}
  c.fillStyle='rgb(255,255,0)';c.beginPath();c.ellipse(.455*w,.272*h,11,4.5,-.7,0,7);c.fill();c.fillStyle='rgb(60,150,0)';for(const [x,y,a,l] of [[.592,.196,2.6,20],[.576,.22,2.5,12],[.562,.247,2.45,11],[.61,.268,-.45,18],[.588,.279,-.5,11]]){c.save();c.translate(x*w,y*h);c.rotate(a);c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.lineTo(0,-l);c.fill();c.restore()}
 })
 const halos=desenho(256,256,c=>{c.filter='blur(4px)';c.drawImage(lobo.image,0,0,256,256)})
 const lua=solta(plano,{uLobo:u(lobo),uHalo:u(halos),uVem:u(0),uUiva:u(0)},vertPlano,`uniform sampler2D uLobo,uHalo;uniform float uVem,uUiva;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p)/.62;vec2 e=p/.62;float z=sqrt(max(1.-r*r,0.)),disco=smoothstep(1.005,.985,r);vec2 q=e*(1.+.25*(1.-z));
   float m=nuvem(q*1.7+3.),k=nuvem(q*5.+9.);float mar=smoothstep(.45,.62,m)*.42;for(int i=0;i<7;i++){float a=float(i)*2.4;vec2 c=vec2(cos(a),sin(a))*(.25+.09*float(i));float d=length(q-c),R=.06+.05*sorte(vec2(float(i),3.));mar-=exp(-pow((d-R)*34.,2.))*.12;mar+=smoothstep(R,R*.4,d)*.08;}
   vec3 c=mix(vec3(1.05,.86,.42),vec3(.62,.44,.17),clamp(mar+.25*k-.08,0.,1.))*(.45+.62*z)*disco;float halo=exp(-max(r-1.,0.)*3.4)*(1.-disco);c+=vec3(.8,.52,.16)*halo*.42;
   float nu=smoothstep(.45,.75,nuvem(vec2(p.x*1.1-uTempo*.09,p.y*3.4)+2.))*smoothstep(.15,-.5,p.y+.2*sin(p.x*2.));c=mix(c,vec3(.075,.05,.03)*(1.+1.5*disco),nu*.8);
   vec2 l=vec2((p.x-.02)*.62+.5,(p.y+.1-uVem*.02)*.62+.5+.62*(1.-uVem));vec4 t=texture2D(uLobo,l);float s=t.r*step(0.,l.y)*step(l.y,1.),b=texture2D(uHalo,l).r;float beira=max(b*(1.-s),0.);
   c=mix(c,vec3(.012,.007,.004)+vec3(.75,.45,.13)*pow(max(1.-b,0.),1.5)*.6,s);c+=(vec3(2.6,1.5,.2)*t.g*step(.9,t.g)+vec3(.5,.42,.28)*t.g*step(t.g,.89))*s*(.5+.5*uUiva);
   float a=max(disco,s)*.97+halo*.1;float f=uForca*smoothstep(1.,.82,length(p))*smoothstep(-.92,-.45,p.y);gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*f,min(a,1.)*f);}`,3)
 // Cinco rasgos de uma vez. uK corre o golpe.
 const rasgos=solta(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float f=0.,m=0.;for(int i=0;i<5;i++){float j=float(i)-2.,x=p.x-j*.27-.2*p.y*p.y*(1.-.1*j)+.03*sin(p.y*5.+j*2.),l=1.-pow(abs(p.y+.05*j),2.6)*1.12;if(l<=0.)continue;float corre=smoothstep(0.,.1,uK*3.4-(.5-p.y*.5)*1.-abs(j)*.08),w=(.052+.014*sin(p.y*9.+j*3.))*l*(1.-uK*.55);float d=abs(x)+(ruido(vec2(p.y*22.,j*5.))-.5)*.02;f+=(smoothstep(w,w*.45,d)*1.2+exp(-d*24.)*.5*l)*corre;m+=smoothstep(w*.6,w*.2,d)*corre;}
   float s=smoothstep(1.,.5,uK);gl_FragColor=vec4((uCor*f+vec3(1.,.95,.8)*m*1.4*smoothstep(.5,.1,uK))*s*uForca,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb,min(m*.55,.7)*s*uForca);}`,25)

 // ---------- Clarividência ----------
 // Bola de cristal com luz leitosa em turbilhão. O olho abre dentro dela.
 const uBola={uAcende:u(0),uOlho:u(0),uMira:u(new T.Vector2())}
 const IRIS=`vec3 iris(vec2 p,float t,float ab,vec3 cor,out float cobre){float r=length(p),a=atan(p.y,p.x);float fib=ruido(vec2(cos(a),sin(a))*16.)*.6+ruido(vec2(cos(a)*31.,sin(a)*31.)+r*6.)*.4;float pu=ab*(1.+.08*sin(t*1.7));
   vec3 c=mix(cor*.35,cor*1.25,smoothstep(.95,.3,r)*(.45+.75*fib));c+=vec3(1.,1.,.85)*exp(-pow((r-pu-.08)*12.,2.))*.6;c*=smoothstep(1.02,.86,r);c=mix(c,vec3(.002,.004,.004),smoothstep(pu+.03,pu-.02,r));cobre=smoothstep(1.02,.96,r);return c;}`
 const bola=grupo(malha([[new T.SphereGeometry(.5,72,48),[.05,.07,.06],0]],solido({uniforms:uBola,declara:`uniform float uAcende,uOlho;uniform vec2 uMira;${IRIS}`,pinta:`
   vec3 v=normalize((viewMatrix*vec4(N,0.)).xyz);vec2 p=v.xy;float r=length(p),f=pow(1.-max(dot(N,W),0.),2.6);
   // O turbilhão da ilustração: braços claros girando para o centro.
   float g=atan(p.y,p.x)+log(r+.12)*1.7-uTempo*.55;vec2 q=vec2(cos(g),sin(g))*(.7+r*1.5);float n=nuvem(q*1.6+vec2(uTempo*.12,3.)),b=pow(max(.5+.5*sin(g*2.+n*6.),0.),3.),fio=pow(max(1.-abs(nuvem(q*2.4+n)*2.-1.),0.),6.);
   vec3 leite=mix(vec3(.12,.2,.14),vec3(.92,.98,.7),clamp(n*1.1+b*.4-.25,0.,1.))+vec3(.45,.4,.7)*fio*.35;leite*=(.35+.75*smoothstep(1.,.1,r));
   C=vec3(.02);M=0.;E=leite*(.12+.8*uAcende)*(1.-.35*f);
   if(uOlho>.001){vec2 e=(p-uMira*.35)*1.7;float ab=uOlho*.82,y=abs(p.y),pal=ab*(1.-p.x*p.x*1.35);float abre=smoothstep(pal+.03,pal-.05,y)*step(.01,pal);float k;vec3 i=iris(e*1.35,uTempo,.4,vec3(.28,.7,.56),k);vec3 esc=vec3(.86,.93,.84)*(.75-.5*r)-vec3(.0,.2,.2)*pow(max(1.-abs(nuvem(p*5.)*2.-1.),0.),9.);E=mix(E,mix(esc,i,k)*(.5+.35*uAcende),abre);E*=1.-.75*exp(-abs(y-pal)*26.)*step(.01,uOlho)*step(r,.95);}
   E+=vec3(.75,.95,.85)*f*(.3+.3*uAcende)+vec3(1.2)*(smoothstep(.93,.98,dot(reflect(-W,N),normalize(vec3(-.4,.9,.35))))*.7+.25*smoothstep(.95,.985,dot(reflect(-W,N),normalize(vec3(.75,.55,.4)))));`})),
  malha([[torno([[.2,-.56],[.3,-.55],[.36,-.5],[.35,-.44],[.33,-.4],[.29,-.42],[.24,-.5]],48),LATAO,1],...Array.from({length:4},(_,i)=>{const a=i/4*VOLTA+.78,c=Math.cos(a),s=Math.sin(a);return [tubo([[.3,-.5],[.43,-.52],[.44,-.62],[.36,-.68],[.45,-.74]].map(([r,y])=>[c*r,y,s*r]),.03,20,8),LATAO,1]}),...Array.from({length:4},(_,i)=>{const a=i/4*VOLTA+.78;return [new T.SphereGeometry(.05,14,10),LATAO,1,move(Math.cos(a)*.46,-.735,Math.sin(a)*.46)]}),...Array.from({length:8},(_,i)=>{const a=i/8*VOLTA;return [new T.ConeGeometry(.045,.2,8),LATAO,1,move(Math.cos(a)*.375,-.34,Math.sin(a)*.375,Math.sin(a)*-.42,0,Math.cos(a)*.42)]})],solido({pinta:'C*=.65+.6*n;'})))
 bola.u=uBola
 // O olho que se abre no ar, com pálpebras de luz.
 const olho=solta(plano,{uAbre:u(0),uMira:u(new T.Vector2())},vertPlano,`uniform float uAbre;uniform vec2 uMira;${cabeca}${IRIS}void main(){vec2 p=(vUv-.5)*2.*vec2(1.12,1.12);float x=p.x,a=max(1.-x*x,0.),pal=.56*uAbre*pow(a,.8),y=p.y-.03*sin(x*3.),d=abs(y)-pal;float n=nuvem(p*3.+vec2(0.,-uTempo*.5)),dentro=smoothstep(.01,-.02,d)*step(.005,uAbre)*step(.001,a);
   float k;vec2 e=(p-uMira*vec2(.26,.12))/.43;vec3 i=iris(e,uTempo,.34+.12*(1.-uAbre),uCor,k);vec3 c=vec3(.5,.62,.56)*(.42-.2*length(p))*(.7+.6*n)+uCor*pow(max(1.-abs(nuvem(p*5.+3.)*2.-1.),0.),11.)*.3;c=mix(c,i*.72,k);c*=smoothstep(0.,-.16,d)*.75+.25;c+=vec3(1.3)*smoothstep(.075,.03,length(p-uMira*vec2(.26,.12)-vec2(-.13,.15)))*uAbre;
   float beira=exp(-abs(d)*34.)*a*1.3+exp(-max(d,0.)*7.)*.22*a*step(0.,d);
   // Cílios: raios finos que nascem da beira.
   float cil=pow(max(ruido(vec2(atan(y*1.4,x*.8)*13.,uTempo*.2)),0.),4.)*exp(-max(d,0.)*5.5)*step(0.,d)*smoothstep(1.05,.6,abs(x));vec3 l=uCor*(beira*(.6+.6*n)+cil*1.5);
   float f=smoothstep(1.1,.85,length(p));gl_FragColor=vec4(c*dentro+l,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca*f,dentro*.94*uForca*f);}`,25)
 // Facho em cone, da pupila até a carta.
 const facho=solta(new T.CylinderGeometry(.05,1,1,56,1,true).translate(0,-.5,0),{},`varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `varying vec3 vN,vP;${cabeca}void main(){float b=pow(abs(dot(normalize(vN),normalize(cameraPosition-vP))),1.5),n=nuvem(vec2(vUv.x*12.,vUv.y*2.+uTempo*.5));gl_FragColor=vec4(uCor*b*(.35+.75*n)*smoothstep(0.,.12,vUv.y)*(.35+.65*vUv.y)*uForca,1.);${saida}gl_FragColor.a=0.;}`,23)

 // ---------- Intuição de Caçador ----------
 // O arco fica no plano YZ e atira para +Z. uPuxa verga as pontas e leva a corda para trás.
 const uArco={uPuxa:u(0),uVerde:u(0)},galho=(()=>{const pts=[],n=60;for(let i=0;i<=n;i++){const y=mistura(-1,1,i/n),a=Math.abs(y);pts.push([0,y*1.02,-.30*a**1.7+.2*Math.max(0,a-.78)**1.2])}return tubo(pts,.046,120,10)})()
 const matArco=solido({uniforms:uArco,vert:'uniform float uPuxa;',declara:'uniform float uVerde;'+SALIENTE,molda:`float a=abs(position.y);float gr=mix(1.15,.42,a);P.x*=gr;P.z=position.z*1.-uPuxa*.3*a*a;P.y*=1.-uPuxa*.075*a;`,pinta:`float v=nuvem(vec2(vL.x*30.+vL.z*9.,vL.y*3.)),k=ruido(vec2(vL.y*26.,vL.x*14.));N=saliente(N,.012*v);C*=.45+1.*v;if(abs(vL.y)<.13){C=vec3(.075,.045,.03)*(.5+abs(sin(vL.y*150.)));}E=vec3(.22,1.2,.35)*uVerde*(smoothstep(.05,.0,abs(v-.5))*1.5+.06);`})
 const corda=solta(new T.PlaneGeometry(1,2,1,40),{uPuxa:uArco.uPuxa,uTreme:u(0)},`uniform float uTempo,uPuxa,uTreme;varying vec2 vUv;void main(){vUv=uv;float a=abs(position.y),tz=-.30+.2*pow(.22,1.2)-uPuxa*.3,ty=1.02*(1.-uPuxa*.075);vec3 p=vec3(0.,position.y*ty,tz-(1.-a)*uPuxa*.62+uTreme*.07*sin(uTempo*90.)*(1.-a*a));vec4 v=modelViewMatrix*vec4(p,1.),w=modelViewMatrix*vec4(p+vec3(0.,.02,position.y>0.?.02*uPuxa:-.02*uPuxa),1.);vec2 d=normalize(w.xy-v.xy+1e-5);v.xy+=vec2(-d.y,d.x)*position.x*.024;gl_Position=projectionMatrix*v;}`,`${cabeca}void main(){float x=abs(vUv.x-.5)*2.,f=exp(-x*x*5.);gl_FragColor=vec4((uCor*f*.8+vec3(.7,.9,.7)*exp(-x*x*30.)*.6)*uForca,1.);${saida}gl_FragColor.a=0.;}`,23)
 const arco=grupo(malha([[galho,[.27,.2,.09],0]],matArco),corda);conjuntos.splice(conjuntos.indexOf(corda),1);for(const m of [corda])Object.defineProperty(m,'visible',{get:()=>true,set(){}});corda.u.uCor.value.setRGB(.3,1.2,.4);Object.assign(arco,{u:uArco,corda,some:k=>{matArco.uniforms.uSome.value=k;corda.u.uForca.value=1-k},
  // Onde a flecha encosta na corda.
  encaixe:()=>arco.localToWorld(V(0,0,-.30+.2*.22**1.2-uArco.uPuxa.value*.92))})
 // A flecha é luz sólida: haste, ponta de três fios e penas em chama. Aponta para +Z, com a ponta em zero.
 const matFle=solido({pinta:`float f=pow(1.-max(dot(N,W),0.),1.5),n=nuvem(vec2(vL.z*7.+uTempo*6.,atan(vL.x,vL.y)*2.));C=vec3(.02,.09,.03);E=vec3(.2,1.35,.34)*(.55+.9*n+.6*f)+vec3(.75,1.2,.7)*smoothstep(-.35,.0,vL.z)*.7;`})
 const pena=(a)=>{const s=new T.Shape();s.moveTo(0,0);s.lineTo(.1,-.12);s.lineTo(.09,-.36);s.lineTo(0,-.27);s.closePath();return [new T.ShapeGeometry(s),[1,1,1],0,new T.Matrix4().makeRotationZ(a).multiply(move(.012,0,-1.02,Math.PI/2,0,0))]}
 const flecha=grupo(malha([[new T.CylinderGeometry(.014,.014,1.2,10).rotateX(Math.PI/2),[1,1,1],0,move(0,0,-.7)],[new T.ConeGeometry(.055,.24,4).rotateX(Math.PI/2),[1,1,1],0,move(0,0,-.12)],[new T.ConeGeometry(.055,.07,4).rotateX(-Math.PI/2),[1,1,1],0,move(0,0,-.275)],pena(0),pena(VOLTA/3),pena(VOLTA*2/3)],matFle))
 const lume=solta(plano,{uLongo:u(1)},vertPlano,`uniform float uLongo;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p*vec2(1.,1.+uLongo*2.));float f=exp(-r*6.)*1.3+exp(-abs(p.y)*46.)*exp(-abs(p.x)*2.4)*1.3;f*=smoothstep(1.,.6,length(p));gl_FragColor=vec4((uCor*f+vec3(.8,1.,.75)*exp(-r*18.)*1.3)*uForca,1.);${saida}gl_FragColor.a=0.;}`,26)
 // A marca do caçador, queimada no alvo.
 const sinal=desenho(1024,1024,(c,w)=>{const m=w/2;c.strokeStyle='#fff';c.lineWidth=16;circulo(c,m,m,400);c.lineWidth=7;circulo(c,m,m,360);circulo(c,m,m,140);c.lineWidth=13;for(let i=0;i<4;i++){c.save();c.translate(m,m);c.rotate(i*Math.PI/2);c.beginPath();c.moveTo(0,-480);c.lineTo(0,-250);c.moveTo(-34,-300);c.lineTo(0,-250);c.lineTo(34,-300);c.stroke();c.restore()}
  c.lineWidth=11;for(let i=0;i<12;i++){const a=(i+.5)/12*VOLTA;runa(c,m+Math.cos(a)*250,m+Math.sin(a)*250,34,a+Math.PI/2,i*2.9+3)}c.lineWidth=15;c.beginPath();c.moveTo(m-105,m);c.quadraticCurveTo(m,m-95,m+105,m);c.quadraticCurveTo(m,m+95,m-105,m);c.stroke();c.fillStyle='#fff';c.beginPath();c.ellipse(m,m,15,48,0,0,7);c.fill()})
 const borra=(t,px)=>desenho(256,256,c=>{c.filter=`blur(${px}px)`;c.drawImage(t.image,0,0,256,256)})
 const marca=solta(plano,{uTex:u(sinal),uHalo:u(borra(sinal,5)),uAbre:u(0),uQueima:u(0)},vertPlano,`uniform sampler2D uTex,uHalo;uniform float uAbre,uQueima;${cabeca}void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x)/6.2832+.5;float t=texture2D(uTex,vUv).r,h=texture2D(uHalo,vUv).r,n=nuvem(p*9.-vec2(0.,uTempo*.6)),k=smoothstep(uAbre*1.15,uAbre*1.15-.2,r+.12*(n-.5)),b=exp(-pow((r-uAbre*1.1)*12.,2.))*step(uAbre,.98)*step(.01,uAbre);
   vec3 c=uCor*(t*(.75+.6*n)+h*.3)*k+uCor*b*.8+vec3(.6,.6,.4)*t*k*uQueima;float f=uForca*smoothstep(1.,.93,r);gl_FragColor=vec4(c*f,1.);${saida}gl_FragColor.a=h*k*.4*f;}`,24)
 // Aurora ao fundo.
 const aurora=solta(new T.PlaneGeometry(1,1,1,1),{},vertPlano,`${cabeca}void main(){vec2 p=vUv;float t=uTempo*.16,f=0.;vec3 c=vec3(0.);for(int i=0;i<3;i++){float k=float(i),b=.22+.17*k+.09*sin(p.x*(4.+k)+t*3.+k*2.)+.06*sin(p.x*9.-t*4.+k),d=p.y-b;float cort=ruido(vec2(p.x*(26.+9.*k)+3.*sin(p.x*5.+t*2.),t*2.+k*7.))*.7+.3*ruido(vec2(p.x*70.,t*3.));float g=smoothstep(-.1,.05,d)*exp(-max(d,0.)*(3.6+k))*cort*(.4+.8*ruido(vec2(p.x*3.-t*2.,k*5.)));c+=mix(vec3(.12,1.,.32),vec3(.5,.16,.75),clamp(d*2.4+.16*k,0.,1.))*g;}
   c*=smoothstep(.02,.3,p.y)*smoothstep(0.,.18,p.x)*smoothstep(1.,.82,p.x)*smoothstep(1.,.7,p.y);gl_FragColor=vec4(c*uForca,1.);${saida}gl_FragColor.a=0.;}`,2)

 return {adaga,couraca,chicote,trinca,racha:uRacha,casca,fitas,seda,redemoinhos,funis,isca,tigela,onda,calor,patas,lua,rasgos,bola,olho,facho,arco,flecha,lume,marca,aurora,prontos:()=>conjuntos}
}
