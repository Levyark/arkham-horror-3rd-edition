// Objetos do segundo lote: faca, tambor, relógio, estrela em chamas, velas, portal, plantas de outro mundo e o duplo do investigador.
import * as T from 'three'
import {luzes,ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {tela} from './ambiente.js'
import {limita,mistura} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const DEZ=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']

// Junta pedaços em uma malha só. Cada pedaço leva a sua cor e o quanto brilha como metal.
export function junta(pecas){
 const pos=[],nor=[],cor=[],met=[]
 for(const [g0,c,metal,m] of pecas){
  let g=g0.index?g0.toNonIndexed():g0.clone();if(m)g.applyMatrix4(m)
  if(!g.attributes.normal)g.computeVertexNormals()
  for(let i=0;i<g.attributes.position.count;i++){
   const p=g.attributes.position,n=g.attributes.normal,k=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i)):c
   pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));cor.push(...k);met.push(metal)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('aCor',new T.Float32BufferAttribute(cor,3));g.setAttribute('aMetal',new T.Float32BufferAttribute(met,1))
 return g
}
export const move=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz))

// A lâmina da ilustração: ponta recurvada, sulco no meio e fio de um lado só.
function lamina(){
 const N=26,secao=t=>{
  const costas=t<.62?.11:.11-.2*((t-.62)/.38)**1.6,fio=t<.55?-.12:-.12+.03*Math.pow((t-.55)/.45,2.6)
  return {y:t,costas,fio:Math.min(fio,costas-.0),e:.02*(1-t**5*.8)}
 }
 const p=[],liga=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d)
 for(let i=0;i<N;i++){
  const a=secao(i/N),b=secao((i+1)/N),m=s=>mistura(s.costas,s.fio,.42)
  for(const z of [1,-1]){
   const q=(s,x,e)=>[x,s.y,e*z*s.e],v=[[q(a,a.costas,.7),q(a,m(a),1),q(b,m(b),1),q(b,b.costas,.7)],[q(a,m(a),1),q(a,a.fio,0),q(b,b.fio,0),q(b,m(b),1)]]
   for(const [A,B,C,D] of v)z>0?liga(D,C,B,A):liga(A,B,C,D)
  }
  liga([a.costas,a.y,-.7*a.e],[a.costas,a.y,.7*a.e],[b.costas,b.y,.7*b.e],[b.costas,b.y,-.7*b.e])
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}

export function criarObjetos(cena,comum){
 const {uTempo}=comum,plano=new T.PlaneGeometry(1,1),todos=[]
 const poe=(m,ordem)=>{m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;cena.add(m);todos.push(m);return m}
 const cria=(geo,uniforms,vertexShader,fragmentShader,ordem=21,extra={})=>poe(new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(1,1,1)),...uniforms},vertexShader,fragmentShader,...soma,...extra})),ordem)
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`

 // ---------- metal, couro e madeira ----------
 // Um material só para os objetos sólidos. uSome desfaz o objeto em luz, uBrilha acende o contorno.
 // pinta: trecho que muda a cor C, o metal M ou a luz própria E. molda: trecho que move o vértice P.
 const solido=({uniforms={},declara='',pinta='',molda='',vert=''}={})=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,uTempo,uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra,uSome:u(0),uBrilha:u(0),uCor:u(new T.Color(1,.7,.3))},
  vertexShader:`attribute vec3 aCor;attribute float aMetal;varying vec3 vN,vP,vC,vL;varying float vM;${vert}void main(){vL=position;vec3 P=position,Nl=normal;${molda}vec4 m=modelMatrix*vec4(P,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*Nl);vC=aCor;vM=aMetal;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform float uTempo,uPenumbra,uSome,uBrilha;uniform vec3 uCor;varying vec3 vN,vP,vC,vL;varying float vM;${ruido}${luzes}${declara}
  // Uma sala de mentira para o metal refletir: teto quente, janela fria de um lado e chão escuro.
  vec3 sala(vec3 r){return mix(vec3(.05,.04,.035),vec3(.16,.18,.21),smoothstep(-.2,.7,r.y))+vec3(2.4,2.,1.5)*smoothstep(.82,.96,dot(r,normalize(vec3(-.35,1.,.35))))+vec3(.5,.85,1.2)*smoothstep(.75,.95,dot(r,normalize(vec3(-1.,.25,-.3))))+vec3(1.,.7,.4)*.7*smoothstep(.7,.95,dot(r,normalize(vec3(.8,.35,.5))));}
  void main(){
   float n=ruido(vL.xy*14.+vL.z*9.)*.6+ruido(vL.yz*31.)*.4,borda=0.;
   if(uSome>0.){float c=uSome*1.15;if(n*.6+.4*ruido(vL.xy*4.)<c-.12)discard;borda=smoothstep(c+.12,c-.12,n*.6+.4*ruido(vL.xy*4.));}
   vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;
   vec3 C=vC,E=vec3(0.);float M=vM;${pinta}
   vec3 L=normalize(vec3(-.35,1.,.55)),R=reflect(-W,N);
   float d=max(dot(N,L),0.),f=pow(max(1.-max(dot(N,W),0.),0.),3.);
   vec3 fosco=C*(.2+.95*d)*(.86+.28*n)+vec3(.05)*pow(max(dot(N,normalize(L+W)),0.),24.);
   vec3 metal=C*sala(normalize(R+(n-.5)*.09))*(.8+f)+C*.05;
   vec3 cor=mix(fosco,metal,M)*mix(1.,.5,uPenumbra);
   vec3 luz=min(clarao(vP),vec3(3.));cor+=C*luz*mix(1.3,.45+1.6*f,M)+E;
   cor+=uCor*(uBrilha*(f*1.6+.12)+pow(borda,2.)*4.);
   gl_FragColor=vec4(cor,1.);${saida}
  }`})
 const peca=(g,ordem=22,mais)=>{const m=poe(new T.Mesh(g,solido(mais)),ordem);m.u=m.material.uniforms;return m}

 const ACO=[.62,.66,.7],OURO=[.95,.66,.26],LATAO=[.8,.52,.2]
 const faca=peca(junta([
  [lamina(),ACO,1],
  [new T.BoxGeometry(.4,.05,.09,6,1,1),[.72,.56,.3],1,move(0,-.02,0)],
  [new T.CylinderGeometry(.062,.07,.5,18,14).scale(1,1,.72),(x,y)=>Math.floor((y+.25)*22)%4===0?[.05,.035,.03]:[.26,.105,.045],0,move(0,-.295,0)],
  [new T.CylinderGeometry(.075,.062,.1,18).scale(1,1,.75),ACO,1,move(0,-.59,0)]
 ]))

 // Tambor do revólver: seis câmaras, com o culote dos cartuchos à mostra.
 const furo=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,VOLTA,true);return p}
 const forma=new T.Shape();for(let i=0;i<=120;i++){const a=i/120*VOLTA,r=1-.09*Math.pow(Math.max(0,Math.cos(a*6+Math.PI)),3);i?forma.lineTo(Math.cos(a)*r,Math.sin(a)*r):forma.moveTo(r,0)}
 const camara=i=>[Math.cos(i/6*VOLTA+Math.PI/2)*.6,Math.sin(i/6*VOLTA+Math.PI/2)*.6]
 for(let i=0;i<6;i++)forma.holes.push(furo(...camara(i),.215));forma.holes.push(furo(0,0,.13))
 const culotes=Array.from({length:6},(_,i)=>[new T.CylinderGeometry(.205,.205,.12,24),LATAO,1,move(...camara(i),.44,Math.PI/2)])
 const espoletas=Array.from({length:6},(_,i)=>[new T.CylinderGeometry(.075,.075,.13,16),[.7,.42,.3],1,move(...camara(i),.45,Math.PI/2)])
 const tambor=peca(junta([[new T.ExtrudeGeometry(forma,{depth:.9,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:20}),[.17,.145,.12],1,move(0,0,-.45)],[new T.CylinderGeometry(.1,.1,1.05,18),[.4,.42,.45],1,move(0,0,.02,Math.PI/2)],...culotes,...espoletas]))
 tambor.camara=camara

 // Relógio de bolso, aberto como na ilustração. A tampa gira na dobradiça e guarda o símbolo aceso.
 const mostrador=tela(1024,(c,t)=>{
  const m=t/2;c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<60;i++){const a=i/60*VOLTA,g=i%5===0;c.lineWidth=g?9:4;c.beginPath();c.moveTo(m+Math.cos(a)*t*.462,m+Math.sin(a)*t*.462);c.lineTo(m+Math.cos(a)*t*(g?.435:.445),m+Math.sin(a)*t*(g?.435:.445));c.stroke()}
  c.lineWidth=3;for(const r of [.475,.42,.27,.25]){c.beginPath();c.arc(m,m,t*r,0,7);c.stroke()}
  c.font=`bold ${t*.088}px Georgia,serif`
  for(let i=0;i<12;i++){c.save();c.translate(m,m);c.rotate(i/12*VOLTA);c.translate(0,-t*.348);c.scale(.82,1.25);c.fillText(DEZ[i],0,0);c.restore()}
 })
 const fechado=tela(512,(c,t)=>{const m=t/2,P=i=>[m+Math.cos(-Math.PI/2+i*VOLTA/5)*t*.4,m+Math.sin(-Math.PI/2+i*VOLTA/5)*t*.4]
  c.lineWidth=12;c.beginPath();c.arc(m,m,t*.42,0,7);c.stroke();c.lineWidth=9;c.beginPath();for(let i=0;i<=5;i++)c.lineTo(...P(i*2));c.stroke();c.beginPath();c.arc(m,m,t*.09,0,7);c.stroke()})
 const relogio=new T.Group();relogio.visible=false;cena.add(relogio)
 const matOuro=solido(),uR=matOuro.uniforms,caixa=new T.Mesh(junta([
  [new T.TorusGeometry(1,.085,14,80),OURO,1],[new T.TorusGeometry(.93,.03,8,80),LATAO,1,move(0,0,.05)],
  [new T.SphereGeometry(1,48,16,0,VOLTA,0,Math.PI/2).scale(1,.3,1),OURO,1,move(0,0,-.02,-Math.PI/2)],
  [new T.CylinderGeometry(.075,.09,.16,18),OURO,1,move(0,1.15,0)],[new T.CylinderGeometry(.12,.12,.1,22),LATAO,1,move(0,1.26,0)],[new T.TorusGeometry(.17,.028,10,30),OURO,1,move(0,1.42,0)],
  ...Array.from({length:11},(_,i)=>{const k=i/10;return [new T.TorusGeometry(.075,.021,8,16),OURO,1,move(.1+k*1.25,1.6+.32*Math.sin(k*3.3)+k*.1,-.05,i%2?1.3:.15,.2,-.9+k*1.2,1.25,.8,1)]})
 ]),matOuro)
 const uM={uTempo,uTex:u(mostrador),uHora:u(0),uMin:u(0),uAcende:u(0),uSome:uR.uSome}
 const face=new T.Mesh(new T.CircleGeometry(.94,64),new T.ShaderMaterial({uniforms:uM,vertexShader:vertPlano,fragmentShader:`uniform sampler2D uTex;uniform float uTempo,uHora,uMin,uAcende,uSome;varying vec2 vUv;${ruido}
  float ponteiro(vec2 p,float a,float l,float e){float s=sin(a),c=cos(a);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);float w=e*(1.-.75*clamp(p.y/l,0.,1.))+.018*exp(-pow((p.y-l*.72)*22.,2.));return smoothstep(.006,0.,abs(p.x)-w)*step(-.1,p.y)*step(p.y,l);}
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p);if(uSome>.02&&ruido(p*6.)<uSome*1.15)discard;
   float t=texture2D(uTex,vUv).r,papel=.82+.18*nuvem(p*5.);
   vec3 cor=vec3(.62,.54,.38)*papel*(1.-.35*r*r);
   // No centro, as engrenagens douradas à mostra.
   float a=atan(p.y,p.x),g=smoothstep(.5,.47,r);float d1=smoothstep(.0,.03,.3+.025*sign(sin(a*18.+uMin*3.))-length(p-vec2(.08,.06))),d2=smoothstep(0.,.03,.18+.02*sign(sin(atan(p.y+.22,p.x+.2)*12.-uMin*5.))-length(p+vec2(.2,.22)));
   cor=mix(cor,vec3(.12,.07,.03)+vec3(.55,.34,.1)*d1*(.6+.4*sin(length(p-vec2(.08,.06))*60.))+vec3(.7,.5,.2)*d2,g);
   cor=mix(cor,vec3(.03,.022,.02),t*(1.-g*.6));
   cor+=vec3(1.4,.85,.25)*uAcende*(.18+t*1.5+exp(-r*2.5)*.7);
   float h=ponteiro(p,uHora,.5,.034),m=ponteiro(p,uMin,.8,.026);
   vec3 mao=mix(vec3(.015,.02,.04),vec3(2.,1.3,.5),uAcende*.8);cor=mix(cor,mao,max(h,m));cor=mix(cor,vec3(.5,.35,.12),smoothstep(.05,.035,r));
   gl_FragColor=vec4(cor,1.);${saida}}`}))
 face.position.z=.06
 const tampa=new T.Group();tampa.position.set(1.02,0,.02)
 const uT={uTempo,uTex:u(fechado),uAcende:u(0),uSome:uR.uSome}
 const disco=new T.Mesh(junta([[new T.TorusGeometry(.98,.05,12,72),OURO,1],[new T.SphereGeometry(.98,48,12,0,VOLTA,0,Math.PI/2).scale(1,.18,1),OURO,1,move(0,0,.0,Math.PI/2)]]),matOuro);disco.position.x=-1.02
 const dentro=new T.Mesh(new T.CircleGeometry(.95,48),new T.ShaderMaterial({uniforms:uT,side:T.DoubleSide,vertexShader:vertPlano,fragmentShader:`uniform sampler2D uTex;uniform float uTempo,uAcende,uSome;varying vec2 vUv;${ruido}
  void main(){vec2 p=(vUv-.5)*2.;float r=length(p);if(uSome>.02&&ruido(p*6.)<uSome*1.15)discard;float t=texture2D(uTex,vUv).r,h=texture2D(uTex,vUv,4.).r;
   vec3 cor=vec3(.5,.36,.15)*(.5+.4*nuvem(p*3.))+vec3(1.,.78,.35)*uAcende*(.75+.25*sin(uTempo*5.)+h*1.6-r*.25)+vec3(1.6,1.2,.6)*t*(.15+uAcende*1.6);
   gl_FragColor=vec4(cor,1.);${saida}}`}));dentro.position.set(-1.02,0,-.02);dentro.rotation.y=Math.PI
 tampa.add(disco,dentro);relogio.add(caixa,face,tampa)
 Object.assign(relogio,{u:uR,abre(k){tampa.rotation.y=k*2.25;uT.uAcende.value=k*.45},hora(m){uM.uMin.value=m;uM.uHora.value=m/12},acende:v=>uM.uAcende.value=v})
 relogio.abre(0)

 // ---------- fogo e rituais ----------
 // Estrela de sete pontas feita de varas, dentro de um círculo aceso. uDesenha acende uma vara de cada vez.
 const estrela7=cria(plano,{uDesenha:u(0),uFogo:u(1),uGira:u(0)},vertPlano,`uniform float uDesenha,uFogo,uGira;${cabeca}
  vec2 P(float i){float a=i*2.6928+1.5708+uGira;return vec2(cos(a),sin(a))*.8;} // de três em três pontas
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p),n=nuvem(p*7.+vec2(0.,-uTempo*.9)),m=ruido(p*24.-vec2(0.,uTempo*3.));
   float vara=0.,brasa=0.,ponta=0.;
   for(int i=0;i<7;i++){
    float k=clamp(uDesenha*7.-float(i),0.,1.);if(k<=0.)break;
    vec2 a=P(float(i)),b=P(float(i)+1.),d=b-a;float c=clamp(dot(p-a,d)/dot(d,d),0.,k);
    float l=length(p-a-d*c),torta=.017+.007*ruido(vec2(c*13.,float(i)*3.));
    vara=max(vara,smoothstep(torta+.007,torta,l));brasa+=exp(-max(0.,l-torta)*(34.-n*20.))*(.35+.9*n);
    ponta+=exp(-dot(p-a-d*k,p-a-d*k)*260.)*step(k,.99);
   }
   float circ=exp(-pow((r-.86-.008*(n-.5))*62.,2.))+.4*exp(-abs(r-.86)*16.);
   float ang=fract(atan(p.y,p.x)/6.2832+.25);circ*=smoothstep(0.,.03,uDesenha*1.1-ang);
   vec3 fogo=mix(vec3(1.3,.26,.03),vec3(1.9,1.1,.4),clamp(n*1.5-.35+m*.25,0.,1.));
   vec3 cor=fogo*brasa*.62*uFogo+vec3(2.6,1.9,1.)*ponta*1.6+vec3(1.25,1.05,.8)*circ*.95;
   vec3 pau=vec3(.05,.022,.012)+vec3(1.5,.32,.04)*pow(m*n*1.7,2.)*uFogo;
   float dentro=smoothstep(.86,.0,r)*.09*uDesenha;cor+=vec3(.9,.45,.2)*dentro*n;
   gl_FragColor=vec4(mix(cor,pau,vara*.8),1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*uForca*smoothstep(1.,.95,r),vara*.8*uForca);
  }`,5)
 estrela7.rotation.x=-Math.PI/2
 // Velas com chama. Ficam onde aLugar mandar; uAcende sobe a chama.
 const VELAS=7,vela=new T.LatheGeometry([[0,0],[.075,0],[.07,.03],[.055,.05],[.05,.34],[.044,.36],[0,.345]].map(p=>new T.Vector2(...p)),14)
 const lugaresV=new T.InstancedBufferAttribute(new Float32Array(VELAS*4),4),inst=g=>{const q=new T.InstancedBufferGeometry();q.index=g.index;q.attributes={...g.attributes};q.instanceCount=VELAS;q.setAttribute('aLugar',lugaresV);return q}
 const uV={uAcende:u(0),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uCera:u(new T.Color(.62,.5,.34))}
 const velas=cria(inst(vela),uV,`attribute vec4 aLugar;uniform float uForca;varying vec3 vN,vP;varying float vY;void main(){vec3 p=position*vec3(1.,aLugar.w,1.)*uForca+aLugar.xyz;vY=position.y/.36;vN=normal;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `uniform float uAcende;uniform vec3 uCera;varying vec3 vN,vP;varying float vY;${luzes}void main(){vec3 N=normalize(vN);float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.);vec3 c=uCera*(.18+.6*d)+uCera*vec3(1.5,.7,.25)*pow(vY,3.)*uAcende+uCera*min(clarao(vP),vec3(1.5));gl_FragColor=vec4(c,1.);${saida}}`,6,{transparent:false,depthWrite:true,blending:T.NormalBlending})
 const chamas=cria(inst(plano),{uAcende:uV.uAcende,uChama:u(new T.Color(1.5,.62,.14))},`attribute vec4 aLugar;uniform float uAcende;varying vec2 vUv;varying float vS;void main(){vUv=uv;vS=aLugar.x*7.+aLugar.z*3.;vec4 c=viewMatrix*vec4(aLugar.xyz+vec3(0.,.36*aLugar.w+.1,0.),1.);c.xy+=position.xy*vec2(.34,.52)*uAcende;gl_Position=projectionMatrix*c;}`,
  `uniform vec3 uChama;varying float vS;${cabeca}void main(){vec2 p=(vUv-vec2(.5,.36))*vec2(2.,2.);p.x+=(ruido(vec2(vS,uTempo*5.+p.y*2.))-.5)*.35*max(p.y,0.);float w=.17*sqrt(max(0.,1.-pow(abs(p.y-.12)/.5,2.)))*(1.-.5*max(p.y,0.));float f=smoothstep(w,w*.2,abs(p.x))*step(abs(p.y-.12),.5);float h=exp(-dot(p,p)*5.)*.35;gl_FragColor=vec4((uChama*(f*1.4+h)+vec3(1.,.8,.5)*f*f)*uForca,0.);${saida}}`,22)
 velas.poe=(centro,raio,giro=0,n=VELAS)=>{for(let i=0;i<VELAS;i++){const a=i/n*VOLTA+giro;lugaresV.setXYZW(i,...(i<n?[centro.x+Math.cos(a)*raio,.02,centro.z+Math.sin(a)*raio]:[0,-60,0]),.65+.5*Math.abs(Math.sin(i*2.7+1)))}lugaresV.needsUpdate=true}
 velas.mostra=v=>velas.visible=chamas.visible=v
 velas.forca=(corpo,chama)=>{velas.material.uniforms.uForca.value=corpo;chamas.material.uniforms.uForca.value=chama;uV.uAcende.value=chama}
 velas.cor=(cera,chama)=>{uV.uCera.value.setRGB(...cera);chamas.material.uniforms.uChama.value.setRGB(...chama)}

 // Portal: um lago de luz azul em pé. No fundo, a silhueta do outro lugar.
 const portais=[0,1].map(()=>cria(plano,{uAbre:u(0),uPuxa:u(0),uSemente:u(0)},vertPlano,`uniform float uAbre,uPuxa,uSemente;${cabeca}
  void main(){
   vec2 p=(vUv-.5)*2.;p.y*=1.02;float r=length(p),a=atan(p.y,p.x);
   float n=nuvem(vec2(cos(a),sin(a))*2.4+uTempo*.5+uSemente),b=ruido(vec2(cos(a),sin(a))*7.-uTempo*1.3);
   float raio=uAbre*(.74+.09*(n-.5)+.03*b),d=r-raio;
   float dentro=smoothstep(.012,-.012,d),k=clamp(r/max(raio,.01),0.,1.);
   // A água gira mais depressa perto do meio.
   float g=(1.7+uPuxa*3.)*(1.-k)*(1.-k)*2.+uTempo*(.35+uPuxa*.8);vec2 q=mat2(cos(g),sin(g),-sin(g),cos(g))*p/max(uAbre,.2);
   float w=nuvem(q*2.6+uTempo*.15),x=nuvem(q*6.+w*2.),fio=pow(max(1.-abs(2.*nuvem(q*3.4+x*.7)-1.),0.),5.);
   vec3 agua=mix(vec3(.004,.03,.075),vec3(.02,.27,.52),w*w*1.7)+vec3(.12,.75,1.1)*fio*.55+vec3(.35,1.,1.2)*pow(x,5.)*1.6;
   // Pinheiros e montes do lado de lá.
   vec2 o=p/max(uAbre,.2);float monte=-.18+.2*ruido(vec2(o.x*2.2+uSemente,3.))+.1*ruido(vec2(o.x*6.+uSemente,8.)),pinho=abs(fract(o.x*5.+uSemente)-.5)*.62*(.6+.7*sorte(vec2(floor(o.x*5.+uSemente),4.)));
   float terra=smoothstep(.02,-.02,o.y-max(monte,-.08-pinho+.12));agua=mix(agua+vec3(.1,.55,.8)*exp(-abs(o.y-monte)*7.)*.5,vec3(.002,.012,.03)+agua*.16,terra*(1.-uPuxa*.7)*smoothstep(1.,.75,k));
   agua+=vec3(.5,1.3,1.6)*exp(-k*k*(16.-uPuxa*12.))*uPuxa;
   float beira=exp(-abs(d)*(30.-n*18.)),halo=exp(-max(d,0.)*(7.+b*5.))*(1.-dentro);
   vec3 cor=agua*dentro+uCor*(beira*(1.1+1.2*b)+halo*.42*(.5+n))+vec3(.8,1.,1.)*exp(-abs(d)*90.)*.9;
   float a0=dentro*.96;
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*uForca*smoothstep(1.,.86,r),a0*uForca);
  }`,8,{depthTest:true}))

 // ---------- outro mundo ----------
 // Uma moita: folhas que nascem de um ponto e se abrem em arco. A folha é recortada na placa de vídeo.
 const folha=new T.PlaneGeometry(2,1,2,14).translate(0,.5,0)
 function moita(N,{raio,alto,larg,semente=1}){
  const g=new T.InstancedBufferGeometry();g.index=folha.index;g.attributes={...folha.attributes};g.instanceCount=N
  const S=i=>{const x=Math.sin((i+semente)*127.1)*43758.5;return x-Math.floor(x)},a=[],b=[]
  for(let i=0;i<N;i++){const t=S(i)*VOLTA,r=raio*Math.sqrt(S(i+91));a.push(Math.cos(t)*r,Math.sin(t)*r*1.35,t+(S(i+7)-.5)*1.4,S(i+33));b.push(alto*(.55+.75*S(i+17)),larg*(.6+.7*S(i+51)),.5+1.1*S(i+71),i%3)}
  g.setAttribute('aA',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('aB',new T.InstancedBufferAttribute(new Float32Array(b),4))
  return cria(g,{uCresce:u(0),uVento:u(0),uOrigem:u(V()),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra},
   `attribute vec4 aA,aB;uniform float uTempo,uCresce,uVento;uniform vec3 uOrigem;varying vec2 vUv;varying vec3 vN,vP;varying float vT,vK;
   void main(){
    float k=clamp(uCresce*1.7-aA.w*.7,0.,1.);k=1.-(1.-k)*(1.-k);float s=uv.y,c=aB.z*(.55+.45*k)+uVento*.5*sin(uTempo*9.+aA.w*20.);
    vec2 d=vec2(cos(aA.z),sin(aA.z));float bal=.05*sin(uTempo*1.7+aA.w*30.)*s;
    // O arco: sobe e tomba para fora.
    float ang=c*s,sobe=sin(ang)/max(c,.01),fora=(1.-cos(ang))/max(c,.01);float l=aB.x*k;
    vec3 eixo=vec3(d.x,0.,d.y),lado=vec3(-d.y,0.,d.x);
    vec3 p=vec3(aA.x,0.,aA.y)+(eixo*(fora+s*.18)+vec3(0.,sobe,0.))*l+lado*(position.x*aB.y*k+bal*l);
    p.y-=abs(position.x)*aB.y*.25*k;vN=normalize(cross(lado,normalize(eixo*sin(ang)+vec3(0.,cos(ang),0.))))+lado*position.x*.45;
    vUv=vec2(position.x,s);vT=aB.w;vK=aA.w;vP=p+uOrigem;gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.);
   }`,
   `uniform float uTempo,uForca,uPenumbra;varying vec2 vUv;varying vec3 vN,vP;varying float vT,vK;${ruido}${luzes}
   void main(){
    float x=abs(vUv.x),y=vUv.y,m,nerv;
    if(vT<.5){ // samambaia
     float e=pow(max(sin(3.1416*pow(max(y,0.),.55)),0.),.8)*.95,dente=fract(y*15.-x*2.2);m=step(x,e*(.35+.65*smoothstep(0.,.35,dente)*smoothstep(1.,.65,dente)))*step(.02,y);m=max(m,step(x,.05));nerv=exp(-x*30.);
    }else if(vT<1.5){ // lâmina de capim
     m=step(x,.34*pow(max(1.-y,0.),.6)*(1.-.4*exp(-y*8.)));nerv=exp(-x*16.);
    }else{ // folha larga
     m=step(x,.92*sin(3.1416*pow(y,.8))*(.9+.1*sin(y*40.)));nerv=max(exp(-x*26.),.6*pow(max(.5+.5*sin((y*9.-x*2.6)*6.2832),0.),14.));
    }
    if(m<.5)discard;
    vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;
    vec3 base=mix(mix(vec3(.018,.11,.035),vec3(.12,.36,.045),vK),vec3(.05,.33,.2),step(1.5,vT)*.7)*(.45+.8*y);
    float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),tras=pow(max(0.,dot(-W,normalize(vec3(-.2,.5,-1.)))),2.);
    vec3 cor=base*(.3+1.05*d)*mix(1.,.7,uPenumbra)+base*vec3(1.3,1.6,.6)*nerv*.35+vec3(.25,.4,.35)*pow(max(dot(reflect(-W,N),normalize(vec3(-.35,1.,.35))),0.),14.)*.35;
    cor+=base*min(clarao(vP),vec3(4.))*1.5+vec3(.1,.45,.5)*exp(-vP.y*2.6)*uForca*.35;
    gl_FragColor=vec4(cor,1.);${saida}
   }`,9,{transparent:false,depthWrite:true,blending:T.NormalBlending})
 }
 const brota=moita(46,{raio:.62,alto:1.25,larg:.17}),mata=moita(64,{raio:1.3,alto:.66,larg:.15,semente:40})

 // Cipós que se erguem em volta de alguém e se fecham em cúpula.
 const CIPOS=13,tubo=new T.CylinderGeometry(1,1,1,9,64,true).translate(0,.5,0)
 const gC=new T.InstancedBufferGeometry();gC.index=tubo.index;gC.attributes={...tubo.attributes};gC.instanceCount=CIPOS
 gC.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:CIPOS},(_,i)=>[i/CIPOS*VOLTA,i%2?1:-1,.75+.4*Math.abs(Math.sin(i*2.3)),i*1.7]).flat()),4))
 const cipos=cria(gC,{uCresce:u(0),uBate:u(0),uRaio:u(1.3),uAlto:u(2.),uFrente:u(new T.Vector2(1,0)),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra},
  `attribute vec4 aC;uniform float uTempo,uCresce,uBate,uRaio,uAlto;uniform vec2 uFrente;varying vec3 vN,vP;varying float vS,vI;
  vec3 onde(float s){
   float a=aC.x+aC.y*s*(1.5+.5*sin(aC.w)),r=uRaio*(cos(s*1.45)*1.02+.03)*(1.+.05*sin(s*19.+aC.w)),y=uAlto*sin(s*1.52)*aC.z;
   vec2 d=vec2(cos(a),sin(a));float f=max(dot(d,uFrente),0.);r-=uBate*.42*f*sin(s*3.1);
   return vec3(d.x*r,y+.03*sin(s*23.+aC.w)+.02*sin(uTempo*2.+s*6.+aC.w),d.y*r);
  }
  void main(){
   float k=clamp(uCresce*1.35-.35*fract(aC.w*.61),0.,1.),s=uv.y*k;vec3 p=onde(s),q=onde(s+.012),t=normalize(q-p),l=normalize(cross(t,vec3(.2,1.,.1))),b=cross(t,l);
   float e=(.085*aC.z*(1.-.72*s)+.012*sin(s*70.+aC.w))*smoothstep(1.,.9,uv.y);
   vec3 n=l*position.x+b*position.z;p+=n*e;vN=n;vS=s;vI=aC.w;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*m;
  }`,
  `uniform float uTempo,uForca,uPenumbra;varying vec3 vN,vP;varying float vS,vI;${ruido}${luzes}
  void main(){
   vec3 N=normalize(vN),W=normalize(cameraPosition-vP);float n=ruido(vec2(vS*60.,vI+N.x*3.)),d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.);
   vec3 base=mix(vec3(.05,.09,.025),vec3(.11,.26,.05),n);float seiva=pow(ruido(vec2(vS*9.-uTempo*1.6,vI*3.)),4.);
   vec3 cor=base*(.28+1.*d)*mix(1.,.7,uPenumbra)+vec3(.25,.4,.3)*pow(max(dot(reflect(-W,N),normalize(vec3(-.35,1.,.4))),0.),20.)*.5+base*min(clarao(vP),vec3(4.))*1.4;
   cor+=uForca*(vec3(.12,1.1,.65)*seiva*1.4+vec3(.1,.7,.45)*pow(max(1.-max(dot(N,W),0.),0.),3.)*.35);
   gl_FragColor=vec4(cor,1.);${saida}}`,10,{transparent:false,depthWrite:true,blending:T.NormalBlending})

 // Borboletas roxas: duas asas dobrando no meio.
 const BORB=7,asa=new T.PlaneGeometry(1,1,2,1),gB=new T.InstancedBufferGeometry();gB.index=asa.index;gB.attributes={...asa.attributes};gB.instanceCount=BORB
 gB.setAttribute('aS',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:BORB},(_,i)=>(i*.618)%1)),1))
 const borboletas=cria(gB,{uCentro:u(V()),uLongeY:u(1.3),uLongeX:u(1.1)},`attribute float aS;uniform float uTempo,uForca,uLongeY,uLongeX;uniform vec3 uCentro;varying vec2 vUv;varying float vB;
  vec3 voa(float t){t+=aS*40.;return uCentro+vec3(sin(t*.9+aS*9.)*uLongeX+sin(t*2.3)*.2,uLongeY*(.55+.4*sin(t*.7+aS*5.))+.12*sin(t*5.),cos(t*.8+aS*4.)*uLongeX*.6);}
  void main(){
   vUv=uv;vec3 p=voa(uTempo),d=normalize(voa(uTempo+.05)-p),l=normalize(cross(d,vec3(0.,1.,0.))),c=cross(l,d);
   float f=sin(uTempo*(15.+aS*6.)+aS*30.)*.95+.25,x=position.x*.46;vB=f;
   p+=(l*x*cos(f)+c*abs(x)*sin(f)+d*position.y*.34)*uForca;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`varying float vB;${cabeca}void main(){vec2 p=vec2(abs(vUv.x-.5)*2.,vUv.y);float cima=length((p-vec2(.48,.66))*vec2(1.,1.35)+vec2(0.,-p.x*.2)),baixo=length((p-vec2(.36,.27))*vec2(1.2,1.4));float m=min(cima-.44,baixo-.3);if(p.x<.05&&p.y>.2&&p.y<.8)m=-.1;if(m>0.)discard;
   float veia=.6+.4*sin(atan(p.y-.45,p.x)*22.);vec3 c=mix(uCor*(.7+.5*vB)*veia,vec3(.015,.0,.02),smoothstep(-.09,-.02,m)+step(p.x,.05));c+=vec3(1.4,.8,1.6)*smoothstep(.07,.02,length(p-vec2(.62,.74)));gl_FragColor=vec4(c,1.);${saida}}`,22,{transparent:false,depthWrite:true,blending:T.NormalBlending})
 borboletas.material.uniforms.uCor.value.setRGB(.75,.14,.7)

 // Fita que segue uma lâmina: guarda os últimos pares de pontos.
 const NF=26,fitaPos=new Float32Array(NF*6),fitaK=new Float32Array(NF*4),iF=[];for(let i=0;i<NF;i++){fitaK.set([i/(NF-1),0,i/(NF-1),1],i*4);if(i<NF-1)iF.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const gFt=new T.BufferGeometry();gFt.setAttribute('position',new T.BufferAttribute(fitaPos,3).setUsage(T.DynamicDrawUsage));gFt.setAttribute('aK',new T.BufferAttribute(fitaK,2));gFt.setIndex(iF)
 const fita=cria(gFt,{},`attribute vec2 aK;varying vec2 vUv;void main(){vUv=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`${cabeca}void main(){float k=1.-vUv.x,b=vUv.y;float f=k*k*(.18+.9*pow(b,5.)+.35*pow(ruido(vec2(b*26.,vUv.x*3.)),3.));gl_FragColor=vec4((uCor*f+vec3(1.)*pow(b,14.)*k*k*k*1.3)*uForca,f*.12);${saida}}`,23)
 let cheia=false
 fita.comeca=()=>{cheia=false;fita.visible=true;fita.material.uniforms.uForca.value=1}
 fita.poe=(a,b)=>{
  if(!cheia){cheia=true;for(let i=0;i<NF;i++)fitaPos.set([a.x,a.y,a.z,b.x,b.y,b.z],i*6)}
  fitaPos.copyWithin(6,0,(NF-1)*6);fitaPos.set([a.x,a.y,a.z,b.x,b.y,b.z],0);gFt.attributes.position.needsUpdate=true
 }

 // Um corte só, fino e afiado nas pontas.
 const risco=cria(plano,{uK:u(0)},vertPlano,`uniform float uK;${cabeca}void main(){vec2 p=(vUv-.5)*2.;p.y+=.16*(p.x*p.x-.4);float corre=smoothstep(-1.05,-.9,p.x)*smoothstep(uK*9.-1.05,uK*9.-1.3,p.x),w=.05*(1.-p.x*p.x)*(1.-uK)*(1.-uK)+.0005,l=abs(p.y);float f=smoothstep(w,w*.3,l)*2.2+exp(-l*(16.+uK*20.))*.55*(1.-p.x*p.x)*(1.-uK);gl_FragColor=vec4((uCor*f+vec3(1.)*smoothstep(w*.6,0.,l))*corre*uForca,0.);${saida}}`,24)

 // ---------- duplo ----------
 // Uma segunda pele sobre o corpo em 3D, na mesma pose. Serve de espectro (uModo 0) ou de armadura de placas (uModo 1).
 const duplos=new Map()
 function duplo(corpo){
  if(duplos.has(corpo))return duplos.get(corpo)
  const U={uTempo,uForca:u(0),uAbre:u(1),uModo:u(0),uInfla:u(0),uMat:u(new T.Matrix4()),uCor:u(new T.Color(.25,.8,1.2)),uGolpe:u(new T.Vector4(0,0,0,9)),uTrinca:u(0),uPe:u(0),uAltura:u(corpo.dados.altura*corpo.dados.escala)}
  const malhas=[];corpo.raiz.traverse(o=>{if(o.isSkinnedMesh)malhas.push(o)})
  const copias=malhas.map(o=>{
   const cabelo=o.material.alphaTest>0
   const m=new T.SkinnedMesh(o.geometry,new T.ShaderMaterial({uniforms:{...U,uMapa:u(o.material.map)},...soma,side:T.FrontSide,depthFunc:T.LessEqualDepth,
    vertexShader:`uniform float uInfla;uniform mat4 uMat;varying vec3 vN,vP,vL;varying vec2 vUv;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){vUv=uv;vL=position;
     #include <beginnormal_vertex>
     #include <skinbase_vertex>
     #include <skinnormal_vertex>
     #include <begin_vertex>
     #include <skinning_vertex>
     vec4 w=modelMatrix*vec4(transformed,1.);vec3 n=normalize(mat3(modelMatrix)*objectNormal);w.xyz+=n*uInfla;w=uMat*w;vN=normalize(mat3(uMat)*n);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform sampler2D uMapa;uniform float uTempo,uForca,uAbre,uModo,uTrinca,uPe,uAltura;uniform vec3 uCor;uniform vec4 uGolpe;varying vec3 vN,vP,vL;varying vec2 vUv;${ruido}
    // Placas: células em volta da superfície. Devolve a distância até a emenda e a identidade da placa.
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    vec2 placa(vec3 p){vec3 c=floor(p);float a=9.,b=9.,id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=c+vec3(i,j,k),o=g+.15+.7*h3(g)-p;float d=dot(o,o);if(d<a){b=a;a=d;id=h3(g+9.).x;}else b=min(b,d);}return vec2(sqrt(b)-sqrt(a),id);}
    void main(){
     ${cabelo?'if(texture2D(uMapa,vUv).a<.45)discard;':''}
     vec3 N=normalize(vN),W=normalize(cameraPosition-vP);float f=pow(max(1.-abs(dot(N,W)),0.),2.),alto=clamp((vP.y-uPe)/uAltura,0.,1.);
     vec3 cor;float a;
     if(uModo<.5){
      float n=nuvem(vP.xy*3.+vec2(0.,-uTempo*.9)+vP.z),l=dot(texture2D(uMapa,vUv).rgb,vec3(.3,.59,.11));
      cor=uCor*(f*1.35+.1+l*.5+.12*n)+vec3(.8,1.,1.)*pow(f,3.)*.8;a=.34+.3*f;float pe=smoothstep(-.05,.45,alto+(n-.5)*.35);cor*=pe;a*=pe*uAbre;cor*=uAbre;
     }else if(uModo>1.5){
      // Gesso: um corpo liso e claro, com fios de luz correndo por dentro.
      float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),n=nuvem(vL.xy*9.+vL.z*5.),v=pow(max(1.-abs(2.*nuvem(vL.xy*4.+vec2(vL.z*3.,-uTempo*.35))-1.),0.),9.);
      float k=smoothstep(alto-.12,alto+.02,uAbre*1.14-.1+(n-.5)*.12);if(k<.02)discard;
      cor=vec3(.82,.76,.66)*(.12+.85*d+.25*f)*(.8+.3*n)+uCor*(f*.75+v*.9+(1.-abs(k*2.-1.))*2.4);a=(.86+.14*d)*k;
     }else{
      vec2 c=placa(vL*vec3(${(6.2).toFixed(1)}));float ordem=alto*.72+c.y*.28,k=smoothstep(ordem,ordem+.1,uAbre*1.12);if(k<=0.)discard;
      float veio=smoothstep(.075,.015,c.x),d=distance(vP,uGolpe.xyz),g=uGolpe.w;
      float faceta=pow(max(0.,dot(normalize(N+(vec3(c.y,fract(c.y*7.),fract(c.y*13.))-.5)*.75),normalize(W+vec3(-.35,1.,.55)))),22.);
      float onda=exp(-pow((d-g*1.9)*6.,2.))*(1.-clamp(g,0.,1.)),nasce=1.-abs(k*2.-1.);
      float quebra=step(c.y,uTrinca*exp(-d*1.1)*1.4);if(quebra>.5)discard;
      cor=uCor*(.035+.05*c.y+f*.38+veio*(.42+.2*sin(uTempo*3.+alto*9.))+onda*1.7+nasce*2.2)+vec3(.75,1.,1.)*(faceta*.8+onda*veio*1.6);a=(.62+.2*f-veio*.2)*k;
     }
     gl_FragColor=vec4(cor,1.);${saida}
     gl_FragColor=vec4(gl_FragColor.rgb*uForca,a*uForca);
    }`}))
   m.bind(o.skeleton,o.bindMatrix);m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.frustumCulled=false;m.renderOrder=21.5;m.visible=false;o.parent.add(m)
   // Só a camada da frente aparece: primeiro a profundidade, depois a cor.
   const z=new T.SkinnedMesh(o.geometry,m.material.clone());z.material.uniforms=m.material.uniforms;z.material.colorWrite=false;z.material.depthWrite=true;z.bind(o.skeleton,o.bindMatrix);z.position.copy(o.position);z.quaternion.copy(o.quaternion);z.scale.copy(o.scale);z.frustumCulled=false;z.renderOrder=21.4;z.visible=false;o.parent.add(z)
   m.userData.cao=z.userData.cao=!!corpo.doCao?.(o);return [m,z]
  }).flat()
  const giro=new T.Matrix4(),pe=new T.Matrix4()
  const d={u:U,malhas:copias,mostra(v){for(const m of copias)m.visible=v&&(corpo.comCao!==false||!m.userData.cao)},
   // Desloca o espectro: gira em torno do pé e leva até p.
   leva(de,p,{escala=1,quat}={}){U.uPe.value=p.y;U.uMat.value.compose(p,quat||new T.Quaternion(),V(escala,escala,escala)).multiply(pe.makeTranslation(-de.x,-de.y,-de.z))},
   solta(){U.uMat.value.identity();d.mostra(false)}}
  duplos.set(corpo,d);return d
 }

 return {faca,tambor,relogio,estrela7,velas,portais,brota,mata,cipos,borboletas,fita,risco,duplo,oficina:{poe,cria,solido,peca},
  prontos:()=>[...todos,relogio,...[...duplos.values()].flatMap(d=>d.malhas)]}
}
