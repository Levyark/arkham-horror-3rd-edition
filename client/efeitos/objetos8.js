// Objetos dos itens de expansão: pedra da estrela, mão de fogo verde, mapa com bandeiras, câmera de fole e fotografia,
// taco, enciclopédia e pilhas de livros, lata de pimenta, frasco de elixir, máscara pálida e porta, bússola e mar.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {runa} from './ambiente.js'
import {junta,move} from './objetos.js'
import {limita,mistura} from './movimento.js'
import {desenho,escrita,estrela,circulo,pele,interp,torno,tubo,redonda,dado} from './objetos4.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const PRATA=[.7,.73,.78],OURO=[.95,.66,.26],LATAO=[.72,.47,.2],COURO=[.035,.026,.024]
// Relevo desenhado: h é a altura, em unidades da cena.
const SALIENTE=`vec3 saliente(vec3 N,float h){vec3 a=dFdx(vP),b=dFdy(vP),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*s);vec3 q=abs(d)*N-g;return dot(q,q)>1e-20?normalize(q):N;}`
const INCLINA=`vec3 inclina(vec3 N,vec2 g){vec3 a=dFdx(vP),b=dFdy(vP),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 q=abs(d)*N-sign(d)*(dot(g,dFdx(vL.xy))*r+dot(g,dFdy(vL.xy))*s);return dot(q,q)>1e-20?normalize(q):N;}`
const FACE='N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,W)<0.)N=-N;'
const COM_UV={vert:'attribute vec2 aUv;varying vec2 vQ;',declara:'varying vec2 vQ;'}
const comUv=(g,cor=[1,1,1],metal=0)=>{const n=g.index?g.toNonIndexed():g,k=n.attributes.position.count,c=new Float32Array(k*3);for(let i=0;i<k;i++)c.set(cor,i*3);n.setAttribute('aCor',new T.BufferAttribute(c,3));n.setAttribute('aMetal',new T.BufferAttribute(new Float32Array(k).fill(metal),1));n.setAttribute('aUv',n.attributes.uv);return n}
const cores=(w,h,fn)=>{const t=desenho(w,h,fn);t.colorSpace=T.SRGBColorSpace;return t}

export async function criarObjetos8(cena,comum,oficina,{mao}={}){
 const {uTempo}=comum,{cria,solido}=oficina,plano=new T.PlaneGeometry(1,1),conjuntos=[]
 const malha=(g,mat,ordem=22)=>{const m=new T.Mesh(Array.isArray(g)?junta(g):g,mat);m.frustumCulled=false;m.renderOrder=ordem;return m}
 // Um objeto feito de várias peças. some e brilha valem para todas elas.
 const grupo=(...filhos)=>{const g=new T.Group();g.visible=false;g.add(...filhos);cena.add(g);conjuntos.push(g)
  const mats=new Set();g.traverse(o=>{if(o.material?.uniforms?.uSome)mats.add(o.material.uniforms)})
  g.some=k=>{for(const m of mats)m.uSome.value=k};g.brilha=(k,c)=>{for(const m of mats){m.uBrilha.value=k;if(c)m.uCor.value.setRGB(...c)}};return g}
 const solta=(...a)=>{const m=cria(...a);conjuntos.push(m);m.u=m.material.uniforms;return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`,vertUv='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
 const luzVidro='vec3 L1=normalize(vec3(-.35,1.,.35)),L2=normalize(vec3(-1.,.25,.6)),L3=normalize(vec3(.8,.35,.5));'

 // ---------- brilho de estrela ----------
 // Um risco comprido na horizontal e raios curtos, como a luz na tampa da bússola.
 const brilho=solta(plano,{},vertUv,`${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float raio=pow(abs(cos(a*4.+.3)),40.)*.5+pow(abs(cos(a*3.+1.1)),60.)*.35;
  float f=exp(-r*9.)*1.6+raio*exp(-r*5.)*.9+exp(-abs(p.y)*70.)*exp(-abs(p.x)*2.6)*1.5;f*=smoothstep(1.,.7,r);gl_FragColor=vec4((uCor*f+vec3(1.)*exp(-r*20.)*2.),1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,0.);}`,31)

 // ---------- Pedra de Proteção ----------
 const EST=`float estrela5(vec2 p,float r,float f){const vec2 a=vec2(.809017,-.587785),b=vec2(-.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(a,p),0.)*a;p-=2.*max(dot(b,p),0.)*b;p.x=abs(p.x);p.y-=r;vec2 q=f*vec2(.587785,.809017)-vec2(0.,1.);float h=clamp(dot(p,q)/dot(q,q),0.,r);return length(p-q*h)*sign(p.y*q.x-p.x*q.y);}`
 const sinais=desenho(1024,1024,c=>{c.strokeStyle='#f00';c.lineWidth=9;for(let i=0;i<18;i++){const a=i/18*VOLTA;runa(c,512+Math.cos(a)*418,512+Math.sin(a)*418,26,a+Math.PI/2,i*2.7+1)}c.lineWidth=6;circulo(c,512,512,374);circulo(c,512,512,462)})
 const uPedra={uAcende:u(0),uVeio:u(0),uSinais:u(sinais)}
 const gPedra=new T.IcosahedronGeometry(1,22);{
  const p=gPedra.attributes.position,v=V()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);const n=(Math.abs(v.x)**3.2+Math.abs(v.y)**3.2+Math.abs(v.z)**3.2)**(-1/3.2);v.multiplyScalar(n)
   const b=1+.05*Math.sin(v.x*4.1+v.y*2.3+1)+.045*Math.sin(v.y*5.3-v.z*3.1)+.022*Math.sin(v.x*11+v.y*9.)+.018*Math.sin(v.y*17-v.x*13+v.z*8),c=Math.min(1,.78+.3*Math.abs(Math.sin(v.y*2.1+v.x*1.4+.6)))
   p.setXYZ(i,v.x*.66*b*(1-.1*v.y),v.y*.76*b*mistura(1,c,.25),v.z*.2*b)
  }gPedra.computeVertexNormals()}
 const matPedra=solido({uniforms:uPedra,declara:`uniform float uAcende,uVeio;uniform sampler2D uSinais;${EST}${SALIENTE}${INCLINA}`,pinta:`
  vec2 q=vL.xy;float frente=smoothstep(.05,.13,vL.z),e=estrela5(q*vec2(1.,1.),.47,.46);
  float g=nuvem(q*7.+vL.z*5.),h=nuvem(q*26.+3.);C*=(.55+.75*g)*(.8+.45*h);C=mix(C,vec3(.07,.1,.06),smoothstep(.52,.75,nuvem(q*3.4+9.))*.55);
  // Anel de sinais gastos em volta da estrela.
  vec2 k=q*vec2(1.,.9)/1.36+.5;float f1=texture2D(uSinais,k,1.).r,sulco=smoothstep(.02,-.015,e)*frente,fio=f1*frente;vec2 z=vec2(.0025,0.),gs=vec2(texture2D(uSinais,k+z.xy,1.).r-texture2D(uSinais,k-z.xy,1.).r,texture2D(uSinais,k+z.yx,1.).r-texture2D(uSinais,k-z.yx,1.).r)/.0068;
  float veia=pow(max(1.-abs(2.*nuvem(q*2.7+vL.z*2.+4.)-1.),0.),16.)*(1.-sulco);
  N=saliente(N,-.045*sulco+.022*g+.009*h-.02*smoothstep(.4,.9,veia));N=inclina(N,-gs*.012*frente);
  C*=1.-.62*max(sulco,fio*.8);
  float chega=smoothstep(uVeio*1.1,uVeio*1.1-.25,length(vL.xy));
  E=vec3(.12,1.5,.42)*(uAcende*(exp(-max(e,0.)*15.)*.35*frente+sulco*.4)+chega*step(.001,uVeio)*(veia*1.1+fio*1.));`})
 // O cristal da estrela: cada ponta é uma cunha facetada.
 const cristal=(()=>{const pos=[],F=V(0,0,.12),B=V(0,0,-.05),n=10,pt=i=>{const a=Math.PI/2+i*VOLTA/n,r=i%2?.155:.44;return V(Math.cos(a)*r,Math.sin(a)*r,i%2?.035:0)};for(let i=0;i<n;i++){const a=pt(i),b=pt((i+1)%n);pos.push(...F.toArray(),...a.toArray(),...b.toArray(),...B.toArray(),...b.toArray(),...a.toArray())}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return malha([[g,[.05,.32,.13],.35]],solido({uniforms:uPedra,declara:'uniform float uAcende,uVeio;',pinta:'float r=length(vL.xy);float q=nuvem(vL.xy*9.+vec2(uTempo*.35,-uTempo*.2));E=vec3(.1,1.1,.4)*uAcende*(.12+.75*q*q+.9*exp(-r*7.)+.5*max(dot(N,normalize(vec3(-.5,.7,.5))),0.))+vec3(.75,1.5,.95)*uAcende*(exp(-r*13.)*1.3+pow(max(1.-max(dot(N,W),0.),0.),2.)*.5);'}))})()
 cristal.position.z=.17
 const pedra=grupo(malha([[gPedra,[.2,.205,.18],0]],matPedra),cristal);pedra.u=uPedra
 // O halo da ilustração: anéis de luz verde feitos de pontinhos.
 const halo=solta(plano,{uAbre:u(0)},vertUv,`uniform float uAbre;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
  float n=.6+.6*ruido(vec2(cos(a),sin(a))*2.2+uTempo*.4)+.2*sin(a*3.+uTempo*.6);float R=uAbre*.72;
  float anel=exp(-pow((r-R)/(.16*uAbre+.02),2.))*n,dentro=exp(-pow((r-R*.45)/(.1*uAbre+.02),2.))*.35*n,nucleo=exp(-r*7.)*.5;
  float g=length(fract(vUv*74.)-.5),pt=smoothstep(.46,.12,g)*(.7+.6*sorte(floor(vUv*74.)));
  float f=(anel*(.3+.5*pt)+dentro*pt*.8+nucleo)*smoothstep(1.,.86,r)*step(.001,uAbre);gl_FragColor=vec4(uCor*f,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,0.);}`,21)

 // ---------- Mágica Verdadeira ----------
 // Página de escrita miúda e gasta, com um círculo que só acende com o fogo.
 const rito=desenho(2048,1400,(c,w,h)=>{const r=dado(61);escrita(c,r,110,130,810,24,48,{grossa:3});escrita(c,r,1130,130,810,24,48,{grossa:3});c.lineWidth=5;c.strokeStyle='#0f0'
  for(const [x,y,R] of [[w/2,h/2,520]]){for(const k of [1,.95,.62])circulo(c,x,y,R*k);estrela(c,x,y,R*.95,9,4);estrela(c,x,y,R*.62,5,2)}})
 // Fogo que sobe das páginas. A base fica em y=0.
 const labareda=solta(new T.PlaneGeometry(1,1).translate(0,.5,0),{uAlto:u(1),uSem:u(0)},vertUv,`uniform float uAlto,uSem;${cabeca}void main(){
  float y=vUv.y,x=(vUv.x-.5)*2.;x+=(nuvem(vec2(y*2.4-uTempo*1.5,uSem))-.5)*.9*y;
  float n=nuvem(vec2(x*2.6+uSem,y*2.2-uTempo*1.9)),m=nuvem(vec2(x*6.-uSem,y*4.-uTempo*3.3));
  float larg=mix(.62,.12,pow(max(y,0.),.7))*(.7+.6*n),f=smoothstep(larg,larg*.25,abs(x))*smoothstep(uAlto*(.55+.6*n),uAlto*(.1+.3*n),y)*smoothstep(0.,.05,y);
  float q=f*(.35+.95*m);vec3 c=mix(vec3(.05,.42,.02),vec3(.85,1.25,.12),smoothstep(.15,.6,q));c=mix(c,vec3(1.5,1.6,.75),smoothstep(.55,1.,q));
  gl_FragColor=vec4(c*q*1.5,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,f*.25*uForca);}`,23)
 const labaredas=[labareda,...[3.1,7.7].map(s=>{const m=solta(labareda.geometry,{uAlto:u(1),uSem:u(s)},labareda.material.vertexShader,labareda.material.fragmentShader,23);return m})]
 // A mão de chamas usa a forma da mão do Calvin, que já veio com o jogo.
 const uMao={uTempo,uForca:u(0),uAgarra:u(0),uSem:u(1.3)}
 const vMao=`attribute vec3 aFecha,aNorFecha;uniform float uTempo,uAgarra,uSem;varying vec3 vN,vP,vL;${ruido}
 void main(){vec3 p=mix(position,aFecha,uAgarra),n=normalize(mix(normal,aNorFecha,uAgarra));float b=min(p.y+.01,0.);p.x-=b*.42;p.z-=b*.27;vL=p;
  float s=-b;p.x+=s*.5*sin(s*16.-uTempo*7.+uSem);p.z+=s*.3*sin(s*13.-uTempo*5.);float dedo=smoothstep(.06,.18,p.y);
  p+=n*(.006+.016*dedo)*(nuvem(vec2(p.x*24.+uSem,p.y*15.-uTempo*2.6))-.25);p.x*=1.+dedo*.62*(1.-uAgarra);p.y+=dedo*(.05*(1.-uAgarra)*smoothstep(.12,.2,position.y)+.022*nuvem(vec2(p.x*30.,uTempo*2.4)));
  vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*m;}`
 const maoVerde=new T.Mesh(mao||new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3)),new T.ShaderMaterial({uniforms:uMao,vertexShader:vMao,transparent:true,depthWrite:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  fragmentShader:`uniform float uTempo,uForca,uSem;varying vec3 vN,vP,vL;${ruido}void main(){vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float borda=pow(max(1.-abs(dot(N,O)),0.),1.7);
   float n=nuvem(vec2(vL.x*24.+uSem,vL.y*13.-uTempo*2.3)),m=nuvem(vec2(vL.x*52.,vL.y*26.-uTempo*4.)),some=smoothstep(-.17,.0,vL.y+(n-.5)*.16);if(some*uForca<.03)discard;
   // Como na pintura: palma verde, nós e pontas dos dedos quase brancos.
   float q=clamp(.2+.75*n*m*1.8+.75*borda+.35*max(dot(N,normalize(vec3(-.3,1.,.4))),0.)+smoothstep(.1,.2,vL.y)*.28,0.,1.25);
   vec3 c=mix(vec3(.015,.17,.01),vec3(.42,.95,.05),smoothstep(.2,.62,q));c=mix(c,vec3(.95,1.15,.34),smoothstep(.7,1.2,q));
   gl_FragColor=vec4(c*(.42+.55*q),1.);${saida}float a=some*uForca;gl_FragColor=vec4(gl_FragColor.rgb*a,a*.86);}`}))
 maoVerde.u=uMao;maoVerde.renderOrder=24;maoVerde.frustumCulled=false;maoVerde.visible=false;cena.add(maoVerde);conjuntos.push(maoVerde)

 // ---------- Mapa de Arkham ----------
 // Uma malha de esquinas um pouco torta. Ruas, quadras e o caminho saem dela.
 const ML=3.1,MA=2.2,NX=11,NY=8,rm=dado(19),no=[]
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)no.push([(i+.5+(rm()-.5)*.34)/NX,(j+.5+(rm()-.5)*.34)/NY])
 const esq=(i,j)=>no[j*NX+i],rioY=x=>.47+.09*Math.sin(x*5.2+.4)+.03*Math.sin(x*13.)
 const cidade=desenho(2480,1760,(c,w,h)=>{
  const P=(p)=>[p[0]*w,p[1]*h],ruas=[],r=dado(37)
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=esq(i,j);if(i<NX-1&&r()<.94)ruas.push([a,esq(i+1,j),9+(j%3===1)*7]);if(j<NY-1&&r()<.9){const cruza=(rioY(a[0])-a[1])*(rioY(esq(i,j+1)[0])-esq(i,j+1)[1])<0;if(!cruza||i%3===1)ruas.push([a,esq(i,j+1),cruza?15:9+(i%4===2)*7])}
   if(i<NX-1&&j<NY-1&&r()<.24)ruas.push([a,esq(i+1,j+1),8]);if(i<NX-1&&j<NY-1){const m=[(a[0]+esq(i+1,j+1)[0])/2,(a[1]+esq(i+1,j+1)[1])/2];if(r()<.6)ruas.push([[(a[0]+esq(i+1,j)[0])/2,(a[1]+esq(i+1,j)[1])/2],m,5]);if(r()<.5)ruas.push([[(a[0]+esq(i,j+1)[0])/2,(a[1]+esq(i,j+1)[1])/2],m,5])}}
  // Casas: fileiras de retângulos ao longo de cada rua.
  c.lineWidth=2.2;c.strokeStyle='#c00'
  for(const [a,b,g] of ruas){const [x,y]=P(a),[X,Y]=P(b),d=Math.hypot(X-x,Y-y),t=Math.atan2(Y-y,X-x);c.save();c.translate(x,y);c.rotate(t);for(const l of [1,-1])for(let s=20;s<d-34;){const n=14+r()*24,p=13+r()*17;if(r()<.84){c.strokeRect(s,l>0?g+4:-g-4-p,n,p);if(r()<.35){c.beginPath();c.moveTo(s,l>0?g+4:-g-4);c.lineTo(s+n,(l>0?g+4+p:-g-4-p));c.stroke()}}s+=n+4+r()*9}c.restore()}
  // O rio passa por cima das casas e por baixo das pontes.
  const rio=(o,cor,l)=>{c.strokeStyle=cor;c.lineWidth=l;c.beginPath();for(let i=0;i<=80;i++){const x=i/80;c.lineTo(x*w,(rioY(x)+o)*h)}c.stroke()}
  rio(0,'#000',118);for(const o of [-.034,.034])rio(o,'#f00',6);for(const o of [-.022,-.011,0,.011,.022])rio(o,'#700',1.6)
  const risca=(l,cor,mais)=>{c.strokeStyle=cor;for(const [a,b,g] of ruas){c.lineWidth=(l?g:g)*2*l+mais;c.beginPath();c.moveTo(...P(a));c.lineTo(...P(b));c.stroke()}}
  risca(1,'#f00',5);risca(1,'#000',-1)
  // Moldura, título e rosa dos ventos.
  c.fillStyle='#000';c.fillRect(1700,1440,690,230);c.strokeStyle=c.fillStyle='#f00';c.lineWidth=7;c.strokeRect(1700,1440,690,230);c.lineWidth=2.5;c.strokeRect(1716,1456,658,198);c.textAlign='center';c.font='bold 122px Georgia,serif';c.fillText('ARKHAM',2045,1578);c.font='italic 44px Georgia,serif';c.fillText('Condado de Essex, Massachusetts',2045,1632)
  c.lineWidth=9;c.strokeRect(34,34,w-68,h-68);c.lineWidth=3;c.strokeRect(52,52,w-104,h-104);c.save();c.translate(170,190);c.fillStyle='#000';c.beginPath();c.arc(0,0,112,0,7);c.fill();c.lineWidth=4;circulo(c,0,0,100);c.fillStyle='#f00';for(let i=0;i<8;i++){c.rotate(VOLTA/8);c.beginPath();c.moveTo(0,i%2?-92:-64);c.lineTo(12,0);c.lineTo(-12,0);c.fill()}c.restore()
  c.font='italic 40px Georgia,serif';c.save();c.translate(w*.79,rioY(.79)*h+13);c.rotate(-.2);c.strokeStyle='#000';c.lineWidth=16;c.strokeText('Rio Miskatonic',0,0);c.fillStyle='#f00';c.fillText('Rio Miskatonic',0,0);c.restore()
 })
 const CAMINHO=[[1,6],[1,5],[2,5],[3,5],[4,5],[4,4],[4,3],[4,2],[5,2],[6,2],[7,2],[7,1],[8,1],[9,1]],rota=CAMINHO.map(p=>esq(...p))
 // Lugar no mapa: x para a direita e y para cima, no meio da folha.
 const noMapa=(p,z=0)=>V((p[0]-.5)*ML,(.5-p[1])*MA,z)
 const comp=rota.slice(1).map((p,i)=>noMapa(p).distanceTo(noMapa(rota[i]))),toda=comp.reduce((a,b)=>a+b)
 const anda=k=>{let d=limita(k)*toda,i=0;while(i<comp.length-1&&d>comp[i])d-=comp[i++];return noMapa(rota[i]).lerp(noMapa(rota[i+1]),limita(d/comp[i]))}
 const trilha=desenho(1240,880,(c,w,h)=>{c.lineWidth=11;for(let i=0;i<240;i++){const a=anda(i/240),b=anda((i+1)/240);c.strokeStyle=`rgb(255,${i%8<5?255:0},${Math.round(i/240*255)})`;c.beginPath();c.moveTo((a.x/ML+.5)*w,(.5-a.y/MA)*h);c.lineTo((b.x/ML+.5)*w,(.5-b.y/MA)*h);c.stroke()}})
 const uMapa={uCidade:u(cidade),uTrilha:u(trilha),uDobra:u(1),uRuas:u(0),uAnda:u(0),uAcende:u(0),uFoco:u(new T.Vector4(.2,.8,.0,0))}
 const folhaMapa=malha(comUv(new T.PlaneGeometry(ML,MA,72,24),[.44,.25,.105]),solido({...COM_UV,uniforms:uMapa,vert:COM_UV.vert+'uniform float uDobra;',declara:COM_UV.declara+'uniform sampler2D uCidade,uTrilha;uniform float uRuas,uAnda,uAcende,uDobra;uniform vec4 uFoco;'+SALIENTE,
  // Sanfona de seis dobras, com a folha um pouco enrugada quando aberta.
  molda:`vQ=aUv;float pw=${(ML/6).toFixed(4)},a=uDobra*1.5,f=position.x/pw+3.,t=abs(fract(f*.5)*2.-1.);P.x=position.x*cos(a);P.z=(t-.5)*pw*sin(a)+.012*sin(position.x*3.1+position.y*4.)*(1.-uDobra)+.02*t*(1.-uDobra);`,
  pinta:`${FACE}vec3 t=texture2D(uCidade,vQ).rgb;float g=nuvem(vQ*vec2(9.,6.5)),r=length((vQ-uFoco.xy)*vec2(1.4,1.))+.12*(g-.5),k=smoothstep(uRuas*1.6,uRuas*1.6-.1,r),beira=exp(-abs(r-uRuas*1.6+.03)*22.)*step(.01,uRuas)*step(uRuas,.98);
  C*=.72+.5*g+.18*ruido(vQ*vec2(420.,300.));C*=1.-.42*smoothstep(.09,0.,min(min(vQ.x,1.-vQ.x),min(vQ.y,1.-vQ.y))+.05*ruido(vQ*14.));float dob=abs(fract(vQ.x*6.+.5)-.5)/6.;C*=1.-.4*smoothstep(.004,0.,dob)*step(.02,vQ.x)*step(vQ.x,.98);
  C=mix(C,vec3(.035,.014,.008),clamp(t.r*1.7,0.,1.)*k*.93);
  vec3 q=texture2D(uTrilha,vQ).rgb;float vai=q.b/max(q.r,.05),passou=step(.3,q.r)*smoothstep(uAnda+.004,uAnda-.004,vai)*step(.001,uAnda);C=mix(C,vec3(.55,.02,.02),passou*step(.4,q.g)*.95);
  E=vec3(1.5,.62,.16)*(t.r*(beira*1.6+uAcende*k*.35)+beira*.12)+vec3(1.9,.22,.08)*passou*q.g*(.25+exp(-abs(vai-uAnda)*40.)*2.);
  // Escurece fora do que interessa.
  float fo=length((vQ-uFoco.xy)*vec2(1.4,1.));C*=mix(1.,.45+.75*smoothstep(uFoco.z+.35,uFoco.z,fo),uFoco.w);`}))
 const FITA=[.72,.66,.5],fitas=malha([[-1.38,.92,.7],[1.36,.95,-.72],[-1.36,-.95,-.65],[1.37,-.93,.75]].map(([x,y,a])=>[new T.PlaneGeometry(.42,.13,6,1),FITA,.12,move(x,y,.03,0,0,a)]),solido({pinta:`C*=.75+.6*nuvem(vL.xy*13.);`}))
 const bandeira=(cor,h=.34)=>{
  const f=new T.Shape([[0,0],[.3,.0],[.225,-.09],[.3,-.18],[0,-.18]].map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(f,1),haste=new T.CylinderGeometry(.011,.008,h,8).rotateX(Math.PI/2)
  const gg=new T.Group(),mt=solido({molda:'float s=max(position.x,0.);P.z+=.05*sin(s*13.-uTempoB*3.)*s*3.;',vert:'uniform float uTempoB;',uniforms:{uTempoB:uTempo},pinta:FACE+'C*=.8+.5*nuvem(vL.xy*11.);'});gg.add(malha([[haste,PRATA,1,move(0,0,h/2)],[new T.SphereGeometry(.026,12,8),cor,.2,move(0,0,h)],[g,cor,.05,move(0,0,h-.02,Math.PI/2,0,0)]],mt));gg.u=mt.uniforms;return gg}
 const bandeiras=[bandeira([.62,.012,.012],.42),...Array.from({length:5},()=>bandeira([.02,.018,.018]))]
 const VIGIA=[[3,3],[6,4],[8,3],[2,1],[9,6]]
 const mapa=grupo(folhaMapa,fitas,...bandeiras);Object.assign(mapa,{u:uMapa,anda,vigias:VIGIA.map(p=>noMapa(esq(...p),.01)),bandeiras,fitas})

 // ---------- Câmera ----------
 const ACO=[.6,.6,.62],uFole=u(1)
 // A cena verde da ilustração, vista dentro da lente: um homem parado na rua.
 const VISTA=`vec3 vista(vec2 p){float r=length(p);p*=1.+.35*r*r;vec3 c=mix(vec3(.05,.11,.07),vec3(.42,.6,.4),smoothstep(-.1,.75,p.y+.25*p.x));float chao=smoothstep(-.12,-.2,p.y);c=mix(c,vec3(.16,.25,.16)*(.65+.7*ruido(vec2(p.x*5./(.35-p.y),1.6/(.25-min(p.y,.1))))),chao);
  float muro=smoothstep(.02,0.,abs(length(p-vec2(-.95,-.2))-.78)-.12)*step(-.3,p.y);c=mix(c,vec3(.03,.05,.035),muro*.85);
  vec2 h=p-vec2(.16,-.02);float corpo=smoothstep(.02,0.,max(abs(h.x)-.085-.03*step(h.y,.1),abs(h.y+.13)-.42)),cab=smoothstep(.02,0.,length((h-vec2(.0,.37))*vec2(1.2,1.))-.085),aba=smoothstep(.015,0.,max(abs(h.x)-.13,abs(h.y-.43)-.013)),copa=smoothstep(.015,0.,max(abs(h.x)-.07,abs(h.y-.48)-.05));
  c=mix(c,vec3(.012,.02,.016),max(max(corpo,cab),max(aba,copa)));c+=vec3(.5,.75,.5)*smoothstep(.05,0.,length(p-vec2(.55,.35)))*.8;return c;}`
 const lentes=solido({uniforms:{uFlash:u(0)},declara:`uniform float uFlash;${VISTA}`,vert:'attribute vec2 aUv;varying vec2 vQ;',molda:'vQ=aUv;',pinta:`vec2 p=(vQ-.5)*2.;vec3 v=normalize((vec4(0.)+viewMatrix*vec4(W,0.)).xyz);p+=v.xy*.3;float r=length((vQ-.5)*2.);vec3 c=vista(p*1.02);C=vec3(.0);M=0.;
  float fr=pow(max(1.-max(dot(N,W),0.),0.),3.);E=c*(.95-.5*r*r)+vec3(.25,.7,.4)*(.12*exp(-pow((r-.8)*9.,2.))+fr*.4)+vec3(.8,.9,.75)*smoothstep(.05,0.,abs(length((vQ-vec2(.37,.66))*vec2(1.,1.7))-.12)-.02)*.35+vec3(5.,4.6,3.6)*uFlash*exp(-r*1.4);`.replace('varying vec2 vQ;','')})
 lentes.fragmentShader=lentes.fragmentShader.replace('void main(){','varying vec2 vQ;void main(){')
 const domo=(r,h)=>comUv((()=>{const g=new T.CircleGeometry(r,40),q=new T.PlaneGeometry(1,1,20,20),p=q.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)*2,y=p.getY(i)*2;const X=x*Math.sqrt(1-y*y/2),Y=y*Math.sqrt(1-x*x/2),d=X*X+Y*Y;p.setXYZ(i,X*r,Y*r,h*(1-d));q.attributes.uv.setXY(i,X*.5+.5,Y*.5+.5)}q.computeVertexNormals();g.dispose();return q})())
 const mostrador=desenho(1024,1024,(c,w)=>{c.translate(w/2,w/2);c.strokeStyle='#300';for(let i=0;i<26;i++){c.lineWidth=5;c.strokeStyle=i%2?'#500':'#100';circulo(c,0,0,330+i*3)}c.fillStyle='#f00';c.textAlign='center';c.textBaseline='middle';c.font='bold 50px Arial,sans-serif'
  const roda=(l,R,a0,p,giro=0)=>l.forEach((t,i)=>{const a=a0+i*p;c.save();c.rotate(a);c.translate(0,-R);c.rotate(giro);c.fillText(t,0,0);c.restore()});roda(['B','T','25','50','100'],452,-2.45,.2);roda([...'HAWK-EYE'],452,-.62,.18);roda(['8','11','16','22','32'],452,1.55,.2);c.strokeStyle='#f00';c.lineWidth=4;for(let i=0;i<60;i++){const a=i/60*VOLTA;c.beginPath();c.moveTo(Math.cos(a)*412,Math.sin(a)*412);c.lineTo(Math.cos(a)*(i%5?420:430),Math.sin(a)*(i%5?420:430));c.stroke()}})
 const uv2=(g,s)=>{const n=comUv(g.index?g.toNonIndexed():g,[.03,.024,.024],.35),p=n.attributes.position,q=n.attributes.aUv;for(let i=0;i<p.count;i++)q.setXY(i,p.getX(i)/s+.5,p.getY(i)/s+.5);return n}
 const couro=solido({declara:SALIENTE,pinta:`float g=ruido(vL.xy*62.+vL.z*50.)*.6+ruido(vL.yx*110.+vL.z*70.)*.4;if(M<.1){N=saliente(N,.006*g);C*=.7+.7*g;}`})
 const corpoCam=malha([[redonda(.8,1.34,.17,.07,7),COURO,0],[redonda(.83,.03,.18,.012,3),ACO,1,move(0,.672,0)],[redonda(.83,.03,.18,.012,3),ACO,1,move(0,-.672,0)],[redonda(.03,1.3,.18,.012,3),ACO,1,move(.402,0,0)],[redonda(.03,1.3,.18,.012,3),ACO,1,move(-.402,0,0)],[new T.BoxGeometry(.64,1.12,.02),[.006,.006,.006],0,move(0,0,.082)],
  [new T.CylinderGeometry(.055,.055,.05,20),ACO,1,move(-.44,.42,0,0,0,Math.PI/2)],[new T.TorusGeometry(.035,.011,8,20),ACO,1,move(-.47,.42,0)],[tubo([[-.3,.69,0],[-.24,.8,0],[0,.83,.01],[.24,.8,0],[.3,.69,0]],.026,30,8),[.05,.03,.022],0]],couro)
 const tampa=new T.Group();tampa.position.set(0,-.6,.09);tampa.add(malha([[redonda(.66,.03,1.02,.012,3).translate(0,0,.51),COURO,0],[new T.BoxGeometry(.6,.012,.98).translate(0,.02,.51),[.05,.05,.05],.4],[new T.BoxGeometry(.02,.03,.94).translate(.13,.035,.5),ACO,1],[new T.BoxGeometry(.02,.03,.94).translate(-.13,.035,.5),ACO,1],[new T.CylinderGeometry(.014,.014,.66,10).rotateZ(Math.PI/2),ACO,1]],couro))
 // Fole: pregas de verdade, que juntam quando a câmera fecha.
 const fole=malha([pele((s,t)=>{const z=Math.abs((t*13)%1*2-1),w=mistura(.31,.185,t)*(.9+.12*z),h=mistura(.52,.2,t)*(.93+.08*z),a=s*4,l=Math.floor(Math.min(a,3.999)),k=a-l;const q=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],x=mistura(q[l][0],q[l+1][0],k),y=mistura(q[l][1],q[l+1][1],k),r=1-.08*(Math.abs(x*y))**6;return [x*w*r,y*h*r+t*.02,t*.72]},64,104,[.022,.012,.012])],solido({uniforms:{uFole},vert:'uniform float uFole;',molda:'P.z*=uFole;',pinta:FACE+'C*=.8+.5*n;C+=vec3(.05,.012,.012)*pow(max(dot(N,normalize(vec3(-.35,1.,.55))),0.),2.);'}));fole.position.z=.09
 const PLACA=(()=>{const s=new T.Shape();s.moveTo(-.2,-.5);s.lineTo(.2,-.5);s.lineTo(.15,-.27);s.quadraticCurveTo(.27,-.2,.27,0);s.quadraticCurveTo(.27,.2,.13,.27);s.quadraticCurveTo(.08,.31,.085,.4);s.absarc(0,.42,.095,0,Math.PI,false);s.quadraticCurveTo(-.08,.31,-.13,.27);s.quadraticCurveTo(-.27,.2,-.27,0);s.quadraticCurveTo(-.27,-.2,-.15,-.27);s.closePath();return new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:16})})()
 const frente=new T.Group();frente.add(malha([[PLACA,[.05,.036,.034],.45],[torno([[.255,0],[.262,.03],[.25,.05],[.24,.05]],64).rotateX(Math.PI/2),LATAO,1,move(0,0,.03)],[torno([[.13,.0],[.145,.03],[.165,.055],[.158,.075],[.14,.078],[.128,.06]],64).rotateX(Math.PI/2),ACO,1,move(0,0,.05)],[torno([[.045,.0],[.06,.02],[.056,.04],[.042,.04]],36).rotateX(Math.PI/2),ACO,1,move(0,.42,.035)],
   ...[[.19,.13],[-.19,.13],[.17,-.17],[-.17,-.17]].map(([x,y])=>[new T.SphereGeometry(.017,12,8).scale(1,1,.6),ACO,1,move(x,y,.075)]),[redonda(.05,.028,.03,.01,3),ACO,1,move(.27,.05,.05,0,0,.2)],[redonda(.1,.02,.02,.008,3),ACO,1,move(-.28,.09,.05,0,0,-.5)],[new T.CylinderGeometry(.012,.012,.46,8).rotateZ(Math.PI/2),ACO,1,move(0,-.5,.02)],[new T.SphereGeometry(.03,14,10),ACO,1,move(.24,-.5,.02)],[new T.SphereGeometry(.03,14,10),ACO,1,move(-.24,-.5,.02)]],solido({pinta:'C*=.8+.5*n;'})),
  malha(uv2(new T.RingGeometry(.15,.245,72,2),.5),solido({...COM_UV,uniforms:{uFace:u(mostrador)},declara:COM_UV.declara+'uniform sampler2D uFace;'+SALIENTE,molda:'vQ=aUv;',pinta:'float t=texture2D(uFace,vQ).r;float q=t>.7?1.:0.;C=mix(C*(1.+t*1.4),vec3(.62,.58,.48),q);M=mix(.75,.0,q);'})),
  malha(domo(.133,.035),lentes),malha(domo(.045,.015),lentes));frente.children[1].position.z=.0765;frente.children[2].position.z=.105;frente.children[3].position.set(0,.42,.058)
 const camara=grupo(corpoCam,tampa,fole,frente);Object.assign(camara,{lente:lentes.uniforms,frente,
  // 0 fechada, 1 com o fole esticado.
  abre(k){const a=limita(k*2.2),b=limita(k*1.7-.7);tampa.rotation.x=-(1-a)*1.571;uFole.value=mistura(.06,1,b);frente.position.set(0,0,.1+.74*uFole.value);frente.scale.setScalar(mistura(.9,1,b));frente.visible=fole.visible=a>.35}});camara.abre(1)
 // O flash de magnésio: um cocho com cabo, como os dos repórteres.
 const cocho=grupo(malha([[torno([[0,-.8],[.045,-.8],[.05,-.75],[.04,-.7],[.038,-.1],[.05,-.06],[.05,0],[0,0]],20),[.08,.05,.035],.1],[new T.CylinderGeometry(.13,.13,.78,24,1,true,Math.PI*.5,Math.PI).rotateX(Math.PI/2).rotateZ(-Math.PI/2).rotateY(Math.PI/2),ACO,1,move(0,.13,0)],[new T.CylinderGeometry(.13,.13,.012,24,1,false,Math.PI*.5,Math.PI).rotateX(Math.PI/2).rotateZ(-Math.PI/2).rotateY(Math.PI/2),ACO,1,move(.39,.13,0)],[new T.CylinderGeometry(.13,.13,.012,24,1,false,Math.PI*.5,Math.PI).rotateX(Math.PI/2).rotateZ(-Math.PI/2).rotateY(Math.PI/2),ACO,1,move(-.39,.13,0)],[new T.BoxGeometry(.72,.03,.14),[.75,.75,.72],0,move(0,.035,0)]],solido({pinta:'C*=.75+.5*n;'})))
 // A fotografia. Vermelho: claro e escuro. Verde: o que acende.
 const retrato=desenho(1200,900,(c,w,h)=>{
  const r=dado(83),cinza=v=>`rgb(${v|0},0,0)`,g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,cinza(66));g.addColorStop(.5,cinza(150));g.addColorStop(1,cinza(86));c.fillStyle=g;c.fillRect(0,0,w,h)
  // Beco em perspectiva: duas paredes de tijolo e o chão molhado.
  const F=[560,400];for(const l of [-1,1]){const x0=l<0?0:w,xf=F[0]+l*95;const G=c.createLinearGradient(x0,0,xf,0);G.addColorStop(0,cinza(24));G.addColorStop(1,cinza(98));c.fillStyle=G;c.beginPath();c.moveTo(x0,-80);c.lineTo(xf,170);c.lineTo(xf,470);c.lineTo(x0,h+60);c.fill()
   for(let i=0;i<26;i++){const k=i/26,y0=mistura(-80,h+60,k),y1=mistura(170,470,k);c.strokeStyle=cinza(16);c.lineWidth=2.4;c.beginPath();c.moveTo(x0,y0);c.lineTo(xf,y1);c.stroke();for(let j=0;j<18;j++){const q=1-(1-(j+(i%2)*.5)/18)**1.7,x=mistura(x0,xf,q);c.globalAlpha=.7;c.beginPath();c.moveTo(x,mistura(y0,y1,q));c.lineTo(x,mistura(mistura(-80,h+60,(i+1)/26),mistura(170,470,(i+1)/26),q));c.stroke();c.globalAlpha=1}}
   for(const [a,b,t,o] of [[.2,.42,.18,.42],[.55,.7,.22,.45]]){c.fillStyle=cinza(l>0&&a<.3?215:8);c.beginPath();const pt=(q,v)=>[mistura(x0,xf,q),mistura(mistura(-80,h+60,v),mistura(170,470,v),q)];for(const p of [pt(a,t),pt(b,t),pt(b,o),pt(a,o)])c.lineTo(...p);c.fill();c.strokeStyle=cinza(120);c.lineWidth=5;c.stroke()}}
  c.fillStyle=cinza(60);c.beginPath();c.moveTo(0,h);c.lineTo(465,470);c.lineTo(655,470);c.lineTo(w,h);c.fill();for(let i=0;i<150;i++){const k=r(),y=470+(h-470)*k*k,x=560+(r()-.5)*(190+k*k*1000),s=5+k*26;c.fillStyle=cinza(46+r()*66);c.beginPath();c.ellipse(x,y,s,s*.36,0,0,7);c.fill()}
  // Poste, névoa e o homem que não devia estar ali.
  const luz=c.createRadialGradient(660,215,5,660,215,250);luz.addColorStop(0,'rgba(255,0,0,1)');luz.addColorStop(.12,'rgba(255,0,0,.75)');luz.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=luz;c.fillRect(360,0,600,560);c.strokeStyle=cinza(6);c.lineWidth=9;c.beginPath();c.moveTo(700,520);c.lineTo(700,200);c.quadraticCurveTo(700,180,664,184);c.stroke()
  c.fillStyle=cinza(4);const X=430;c.beginPath();c.ellipse(X,262,26,32,0,0,7);c.fill();c.fillRect(X-44,236,88,9);c.beginPath();c.roundRect(X-27,200,54,42,9);c.fill();c.beginPath();c.moveTo(X-22,290);c.quadraticCurveTo(X-66,302,X-66,372);c.lineTo(X-56,545);c.lineTo(X-14,660);c.lineTo(X-4,660);c.lineTo(X,560);c.lineTo(X+8,660);c.lineTo(X+22,660);c.lineTo(X+56,545);c.lineTo(X+66,372);c.quadraticCurveTo(X+66,302,X+22,290);c.fill();c.fillStyle='rgb(120,255,0)';for(const s of [-9,9]){c.beginPath();c.ellipse(X+s,262,4.5,3.4,0,0,7);c.fill()}
  // As pegadas que levam à pista, no chão perto de quem fotografou.
  for(let i=0;i<7;i++){const k=i/6,x=mistura(470,800,k**1.2),y=mistura(655,800,k),s=.5+k*.75;c.save();c.translate(x+(i%2?14:-14)*s,y);c.rotate(1.9);c.scale(s,s*.6);c.fillStyle='rgb(20,120,0)';c.beginPath();c.ellipse(0,-14,12,21,0,0,7);c.fill();c.beginPath();c.ellipse(0,20,9,11,0,0,7);c.fill();c.restore()}
  c.strokeStyle='rgb(60,255,0)';c.lineWidth=7;for(const k of [54,66]){c.beginPath();c.ellipse(872,798,k*1.5,k*.62,0,0,7);c.stroke()}
 })
 const uFoto={uRetrato:u(retrato),uRevela:u(0),uAcende:u(0),uDobra:u(0)}
 const foto=grupo(malha(comUv(new T.PlaneGeometry(1.5,1.16,24,12),[.78,.74,.63]),solido({...COM_UV,uniforms:uFoto,vert:COM_UV.vert+'uniform float uDobra;',declara:COM_UV.declara+'uniform sampler2D uRetrato;uniform float uRevela,uAcende;',molda:'vQ=aUv;P.z+=uDobra*(position.x*position.x*.32+.05*position.y*position.x);',
  pinta:`${FACE}vec2 q=(vQ-vec2(.5,.525))/vec2(.9,.86)+.5;float dentro=step(0.,min(q.x,1.-q.x))*step(0.,min(q.y,1.-q.y));C*=.9+.14*nuvem(vQ*8.);
  vec3 t=texture2D(uRetrato,clamp(q,0.,1.)).rgb;float g=nuvem(q*5.+3.),k=smoothstep(0.,.35,uRevela*1.5-g*.7);float l=t.r*(.9+.2*ruido(q*330.));vec3 img=mix(vec3(.012,.018,.012),vec3(.62,.68,.5),l*l*.5+l*.55);
  vec3 virgem=vec3(.33,.31,.25)*(.85+.3*g);C=mix(C,mix(virgem,img,k),dentro);E=dentro*k*(vec3(.7,1.5,.4)*t.g*uAcende*(1.-t.r*.6)*(.8+.3*sin(uTempo*6.))+vec3(.9,1.,.7)*.05)+vec3(1.,1.,.85)*dentro*exp(-abs(uRevela*1.5-g*.7-.12)*14.)*.22*step(.01,uRevela)*step(uRevela,.97);`})));foto.u=uFoto

 // ---------- Taco de Beisebol ----------
 // O cabo fica embaixo, em y=0, e a ponta em y=2.
 const uTaco={uRacha:u(0),uCalor:u(0)}
 const taco=grupo(malha([[torno([[0,0],[.085,0],[.1,.02],[.1,.05],[.082,.075],[.056,.1],[.052,.2],[.055,.5],[.064,.8],[.088,1.08],[.122,1.35],[.143,1.6],[.147,1.8],[.14,1.92],[.115,1.985],[.06,1.995],[0,1.99]],56),[.62,.4,.2],0]],solido({uniforms:uTaco,declara:'uniform float uRacha,uCalor;'+SALIENTE,pinta:`
  float a=atan(vL.z,vL.x),r=length(vL.xz),topo=smoothstep(1.975,1.985,vL.y);
  // Veio comprido no corpo e anéis na ponta cortada.
  float w=nuvem(vec2(a*1.9+nuvem(vL.xy*2.)*1.4,vL.y*.8))*.6+ruido(vec2(a*16.+vL.y*.6,vL.y*2.2))*.4,anel=.5+.5*sin((r+.012*nuvem(vL.xz*9.))*190.);w=mix(w,anel*.6+.25*ruido(vL.xz*90.),topo);
  C=mix(vec3(.3,.15,.06),vec3(.78,.55,.31),w);C*=.86+.24*ruido(vec2(a*30.,vL.y*60.));
  float punho=smoothstep(.1,.12,vL.y)*smoothstep(.62,.6,vL.y),esp=fract(vL.y*13.+a/6.2832);C=mix(C,vec3(.045,.032,.026)*(.7+.6*ruido(vL.xy*70.)),punho);N=saliente(N,.007*punho*smoothstep(0.,.16,esp)+.0025*w);
  // Marca queimada na madeira.
  vec2 m=vec2(a-1.57,(vL.y-1.32)*4.2);float e=length(m*vec2(1.1,.8));float marca=smoothstep(.02,0.,abs(e-.62)-.03)+smoothstep(.02,0.,max(abs(m.y)-.09,abs(m.x)-.38))*step(.42,ruido(vec2(m.x*24.,floor(m.y*18.))));C*=1.-.7*clamp(marca,0.,1.)*step(e,.7);
  float gasto=smoothstep(.55,.8,nuvem(vec2(a*1.5,vL.y*3.)))*smoothstep(1.2,1.6,vL.y);C*=1.-.35*gasto;
  // A rachadura corre com o veio.
  float z=abs(a-1.75-.35*sin(vL.y*7.)-.22*(ruido(vec2(vL.y*26.,1.))-.5))+.0;float ate=smoothstep(uRacha*.75+.01,uRacha*.75-.05,abs(vL.y-1.12)),rr=smoothstep(.05+.14*uRacha,.02*uRacha,z)*ate*step(.01,uRacha),lasca=smoothstep(.34,.08,z)*ate*step(.5,ruido(vec2(a*22.,vL.y*13.)));
  C=mix(C,vec3(.86,.66,.4),lasca*.8*step(.01,uRacha));C=mix(C,vec3(.018,.01,.006),rr);N=saliente(N,-.03*rr+.012*lasca*uRacha);
  E=vec3(1.7,.75,.2)*uCalor*(pow(max(1.-max(dot(N,W),0.),0.),2.)*smoothstep(.7,1.7,vL.y)*.9)+vec3(1.6,.6,.15)*rr*uCalor*.5;`})));taco.u=uTaco

 // ---------- Enciclopédia ----------
 // Verbetes em colunas, com gravuras: um polvo de olho humano, um mapa do céu e uma concha.
 const verbete=desenho(2048,1400,(c,w,h)=>{
  const r=dado(71),col=(x,y,l,n)=>{for(let i=0;i<n;i++){const b=y+i*17;c.fillStyle='#e00';let p=x+(r()<.12?18:0);const fim=x+l-(r()<.12?l*r()*.6:0);while(p<fim){const s=8+r()*34;c.fillRect(p,b,Math.min(s,fim-p),6.5);p+=s+7}}}
  c.fillStyle='#f00';c.textAlign='center';c.font='bold 58px Georgia,serif';c.fillText('ENCICLOPÉDIA',512,112);c.font='italic 34px Georgia,serif';c.fillText('MIS — MYT',1536,100);c.fillRect(96,130,832,4);c.fillRect(1120,122,832,4)
  col(96,160,250,68);col(378,980,250,20);col(660,160,268,68);col(1120,160,250,24);col(1404,160,250,24);col(1690,160,262,68);col(1120,1100,532,13)
  // O polvo.
  c.strokeStyle='#f00';c.lineWidth=3;c.save();c.translate(503,520);for(let i=0;i<9;i++){const a=.35+i*.305,q=[];for(let k=0;k<=40;k++){const s=k/40,L=60+s*330,b=a+.6*Math.sin(s*5+i*1.7)*s;q.push([Math.cos(b)*L*.42,40+Math.sin(b)*L*.92,(1-s)*17+2])}for(const l of [1,-1]){c.beginPath();for(const [x,y,g] of q)c.lineTo(x+l*g,y);c.stroke()}for(let k=2;k<40;k+=3){const [x,y,g]=q[k];circulo(c,x,y,g*.45)}}
  c.fillStyle='#000';c.beginPath();c.ellipse(0,-70,112,170,0,0,7);c.fill();c.stroke();for(let i=0;i<26;i++){c.beginPath();const a=-.2+i*.12;c.moveTo(-108+i*5,-60+Math.sin(i)*90);c.quadraticCurveTo(-60+i*5,-30+Math.cos(i*2)*100,-30+i*5,-90+Math.sin(i*3)*80);c.lineWidth=1.4;c.stroke()}c.lineWidth=4;c.fillStyle='#000';c.beginPath();c.ellipse(0,0,52,28,0,0,7);c.fill();c.stroke();c.fillStyle='#f00';c.beginPath();c.arc(0,0,18,0,7);c.fill();c.restore()
  // O céu.
  c.save();c.translate(1386,810);c.strokeStyle='#ff0';c.fillStyle='#ff0';c.lineWidth=3;for(const k of [262,250,176,92])circulo(c,0,0,k);for(let i=0;i<24;i++){const a=i/24*VOLTA;c.beginPath();c.moveTo(Math.cos(a)*250,Math.sin(a)*250);c.lineTo(Math.cos(a)*262,Math.sin(a)*262);c.stroke()}const e=Array.from({length:26},()=>{const a=r()*VOLTA,q=235*Math.sqrt(r());return [Math.cos(a)*q,Math.sin(a)*q]});e.forEach(([x,y],i)=>{c.beginPath();c.arc(x,y,3+r()*6,0,7);c.fill();if(i%4){c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(...e[i-1]);c.stroke()}});c.restore()
 })
 const FOLHA=(()=>{const m=()=>solido({...COM_UV,uniforms:{uPag:u(verbete),uLado:u(0),uVoo:u(0),uSem:u(0),uAcende:u(0)},vert:COM_UV.vert+'uniform float uVoo,uSem,uTempoF;',declara:COM_UV.declara+'uniform sampler2D uPag;uniform float uLado,uAcende;',molda:'vQ=aUv;P.z+=uVoo*(.16*sin(position.y*3.2+uTempoF*6.+uSem)+.12*sin(position.x*4.+uTempoF*4.4+uSem*2.)+.25*position.x*position.x);',
   pinta:`${FACE}vec3 t=texture2D(uPag,vec2(vQ.x*.5+uLado*.5,vQ.y)).rgb;C*=.85+.3*nuvem(vQ*7.);C=mix(C,vec3(.06,.03,.02),clamp(t.r,0.,1.)*.85);E=vec3(1.5,.95,.4)*uAcende*(t.g*.9+t.r*.2+.1);`});return m})()
 const folhas=Array.from({length:12},(_,i)=>{const mt=FOLHA();mt.uniforms.uTempoF=uTempo;mt.uniforms.uSem.value=i*1.9;mt.uniforms.uLado.value=i%2;const m=malha(comUv(new T.PlaneGeometry(.92,1.26,10,14),[.62,.52,.36]),mt);m.u=mt.uniforms;m.visible=false;cena.add(m);conjuntos.push(m);return m})
 const LOMBADAS=[[.34,.05,.04],[.05,.16,.12],[.36,.2,.04],[.3,.1,.05],[.05,.12,.24],[.2,.04,.1],[.1,.09,.08]]
 const pilha=(s,n)=>{const r=dado(s),l=[];let y=0;for(let i=0;i<n;i++){const h=.13+r()*.09,w=1.02+r()*.24,p=.72+r()*.14,a=(r()-.5)*.5,x=(r()-.5)*.12,cor=LOMBADAS[(i*3+s)%7],m=(dx,dy,dz)=>move(0,y,0,0,a).multiply(move(x+dx,dy,dz));l.push([redonda(w,.022,p,.01,2),cor,0,m(0,.011,0)],[redonda(w,.022,p,.01,2),cor,0,m(0,h-.011,0)],[new T.CylinderGeometry(h/2,h/2,w,14,1,true,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2+Math.PI).scale(1,1,.45),cor,0,m(0,h/2,p/2-.012)],[new T.BoxGeometry(w-.05,h-.044,p-.05),(X,Y)=>{const k=.5+.35*Math.abs(Math.sin(Y*310));return [.66*k,.55*k,.38*k]},0,m(0,h/2,-.02)]);for(const q of [-.36,-.28,.28,.36])l.push([new T.CylinderGeometry(h/2+.003,h/2+.003,.018,14,1,true,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2+Math.PI).scale(1,1,.47),OURO,1,m(q*w,h/2,p/2-.01)]);l.push([redonda(w*.3,h*.42,.012,.005,2),OURO,.9,m(0,h/2,p/2+h*.225-.006)]);y+=h+.004}
  const g=grupo(malha(l,solido({declara:SALIENTE,pinta:'if(M<.05){float g=ruido(vL.xy*90.+vL.z*80.);N=saliente(N,.0009*g);C*=(.42+.3*g)*(.75+.5*nuvem(vL.xz*6.));}'})));g.alto=y;return g}
 const pilhas=[pilha(4,5),pilha(9,6)]

 // ---------- Pimenta-do-reino ----------
 const rotuloP=cores(1024,1024,(c,w,h)=>{c.fillStyle='#7d1512';c.fillRect(0,0,w,h);c.fillStyle='#d9b46a';c.fillRect(0,60,w,22);c.fillRect(0,h-82,w,22);for(const x of [256,768]){c.fillStyle='#ead9a8';c.beginPath();c.ellipse(x,500,205,330,0,0,7);c.fill();c.strokeStyle='#241009';c.lineWidth=9;c.beginPath();c.ellipse(x,500,186,310,0,0,7);c.stroke();c.fillStyle='#241009';c.textAlign='center';c.font='bold 74px Georgia,serif';c.fillText('PIMENTA',x,372);c.font='italic 50px Georgia,serif';c.fillText('do reino',x,430);
   // Um cacho de grãos.
   c.strokeStyle='#4b5a22';c.lineWidth=9;c.beginPath();c.moveTo(x+30,470);c.quadraticCurveTo(x-20,570,x+4,690);c.stroke();const r=dado(x);for(let i=0;i<24;i++){const k=i/24;c.fillStyle=i%3?'#2a1712':'#6b2517';c.beginPath();c.arc(x+(i%2?26:-22)+(r()-.5)*22-10*Math.sin(k*3),486+k*200,17,0,7);c.fill()}c.fillStyle='#4b5a22';c.beginPath();c.ellipse(x-76,505,66,26,-.5,0,7);c.fill();c.fillStyle='#241009';c.font='bold 38px Georgia,serif';c.fillText('PURA E MOÍDA',x,762)}})
 const latinha=grupo(malha(comUv(new T.CylinderGeometry(.3,.3,.86,48,1,true).scale(1,1,.68).translate(0,.43,0)),solido({...COM_UV,uniforms:{uRot:u(rotuloP)},declara:COM_UV.declara+'uniform sampler2D uRot;',molda:'vQ=aUv+vec2(.25,0.);',pinta:'C=texture2D(uRot,vec2(fract(vQ.x),vQ.y)).rgb*.8;float a=smoothstep(.66,.8,nuvem(vL.xy*9.+vL.z*7.));C=mix(C*(.75+.35*n),vec3(.2,.16,.13),a*.7);M=.12+.5*a;'})),
  malha([[torno([[0,0],[.305,0],[.312,.02],[.3,.04]],48).scale(1,1,.68),PRATA,1],[torno([[.3,.82],[.314,.85],[.305,.88],[.24,.9],[.225,.96],[.2,.985],[0,.99]],48).scale(1,1,.68),PRATA,1],...Array.from({length:13},(_,i)=>{const a=i*2.4,r=i?.035+.034*Math.sqrt(i)*1.25:0;return [new T.CylinderGeometry(.014,.014,.01,10),[.01,.008,.008],0,move(Math.cos(a)*r,.985,Math.sin(a)*r*.68)]})],solido({pinta:'C*=.7+.5*n;'})))
 latinha.boca=()=>latinha.localToWorld(V(0,1,0))
 // A nuvem de pó, com grãos que cintilam na luz roxa.
 const nuvemP=solta(plano,{uK:u(0),uSem:u(0)},vertUv,`uniform float uK,uSem;${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p*vec2(.92,1.05));float n=nuvem(p*2.1+vec2(uTempo*.35,-uTempo*.22)+uSem),m=nuvem(p*5.-vec2(uTempo*.5,uTempo*.1)+uSem);
  float d=smoothstep(1.,.15,r+.55*(1.-n)-.12)*(.45+.8*m)*uK;vec2 g=vUv*150.+vec2(uTempo*3.,uTempo*5.)*(.4+n);float gr=step(.86,sorte(floor(g)))*smoothstep(.5,.2,length(fract(g)-.5));
  vec3 c=mix(vec3(.075,.045,.05),vec3(.3,.2,.3),m*n*1.6);c+=vec3(.85,.72,.9)*gr*.55;float a=clamp(d*(1.35+gr*.6),0.,.95)*uForca;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`,25)

 // ---------- Elixir de Cura ----------
 const uFrasco={uNivel:u(.62),uTomba:u(new T.Vector3(0,1,0)),uLuzE:u(0),uAgita:u(0)}
 const PERFIL=[[0,.0],[.2,.0],[.24,.015],[.33,.12],[.42,.28],[.455,.42],[.44,.54],[.38,.64],[.3,.72],[.25,.78],[.232,.86],[.228,1.0],[.24,1.09],[.275,1.14],[.262,1.16]],liso=(l,n)=>{const c=new T.SplineCurve(l.map(p=>new T.Vector2(...p)));return c.getPoints(n).map(p=>[Math.max(0,p.x),p.y])}
 const vVidro=`varying vec3 vN,vP,vL;void main(){vL=position;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*m;}`
 // Vidro com o arco-íris leve das bordas.
 const fVidro=`varying vec3 vN,vP,vL;${cabeca}void main(){vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;${luzVidro}float d=max(dot(N,W),0.),f=pow(1.-d,2.6);vec3 R=reflect(-W,N);
  float b=smoothstep(.972,.995,dot(R,L1))*1.+smoothstep(.965,.99,dot(R,L2))*.5+smoothstep(.975,.995,dot(R,L3))*.45;vec3 iris=.5+.5*cos(6.2832*(d*1.25+vL.y*.35+vec3(0.,.33,.67)));
  vec3 c=mix(vec3(.32,.62,.62),iris*vec3(.75,.7,1.05),.42)*f*.62+vec3(1.,.97,.88)*b;float a=clamp(f*.42+b*.4+.035,0.,.9);gl_FragColor=vec4(c+uCor*f*.35,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,a*uForca);}`
 const vidro=(g,ordem=26)=>{const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:uVidro,vertexShader:vVidro,fragmentShader:fVidro,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));m.frustumCulled=false;m.renderOrder=ordem;return m},uVidro={uTempo,uForca:u(1),uCor:u(new T.Color(.2,.8,.4))}
 const semCor=l=>{const g=junta(l.map(([g,m])=>[g,[1,1,1],0,m]));g.deleteAttribute('aCor');g.deleteAttribute('aMetal');return g}
 const alca=s=>new T.TubeGeometry(new T.CatmullRomCurve3([[.235,1.0],[.36,1.08],[.49,1.03],[.52,.86],[.49,.7],[.42,.57]].map(([x,y])=>V(x*s,y,0))),40,.043,12)
 const liquido=new T.Mesh(torno(liso(interpPerfil(PERFIL.slice(0,13),.93),60),72),new T.ShaderMaterial({uniforms:{uTempo,uForca:uVidro.uForca,uCor:u(new T.Color(.2,.9,.2)),...uFrasco},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:vVidro,
  fragmentShader:`uniform float uNivel,uLuzE,uAgita;uniform vec3 uTomba;varying vec3 vN,vP,vL;${cabeca}void main(){
   // O nível fica sempre na horizontal do mundo, mesmo com o frasco inclinado.
   float h=dot(vL-vec3(0.,.5,0.),uTomba)+.5+uAgita*.03*sin(vL.x*9.+uTempo*9.);if(h>uNivel)discard;vec3 N=normalize(vN),W=normalize(cameraPosition-vP);bool tras=!gl_FrontFacing;if(dot(N,W)<0.)N=-N;
   float a=atan(vL.z,vL.x),n=nuvem(vec2(a*1.6+uTempo*.12,vL.y*3.-uTempo*.22)),k=(uNivel-h)/max(uNivel,.05);
   // Os fios claros que passeiam dentro do líquido.
   float f=pow(max(1.-abs(2.*nuvem(vec2(a*1.3+n*.8,vL.y*2.6-uTempo*.32))-1.),0.),22.)+pow(max(1.-abs(2.*nuvem(vec2(a*2.1-n,vL.y*3.4+uTempo*.25)+5.)-1.),0.),26.)*.7;
   vec3 c=mix(vec3(.02,.24,.02),vec3(.22,.95,.1),smoothstep(0.,1.,1.-k*.85+.25*(n-.5)));c+=vec3(.45,1.25,.75)*f*(.7+uLuzE);c+=vec3(.55,1.2,.4)*smoothstep(.035,0.,uNivel-h);c*=.6+uLuzE*.9;c+=vec3(.7,1.,.7)*smoothstep(.975,.997,dot(reflect(-W,N),normalize(vec3(-.35,1.,.35))))*.35;
   if(tras){c=mix(c*.5,vec3(.4,1.1,.3),.35);}float al=tras?.8:.72;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*al*uForca,al*uForca);}`}));liquido.frustumCulled=false;liquido.renderOrder=25
 function interpPerfil(l,k){return l.map(([x,y],i)=>[Math.max(0,x*k-(i>1?.004:0)),i<2?.02:Math.max(.02,y)])}
 const tampaE=vidro(semCor([[torno([[0,.33],[.03,.33],[.055,.3],[.05,.265],[.028,.245],[.04,.22],[.1,.19],[.2,.12],[.27,.05],[.31,.02],[.31,0],[.24,-.005],[.225,-.06],[0,-.06]],48),move()]]),27);tampaE.position.y=1.165
 const frasco=new T.Group();frasco.visible=false;frasco.add(liquido,vidro(semCor([[torno(liso(PERFIL,72),88),move()],[alca(1),move()],[alca(-1),move()]])),tampaE);cena.add(frasco);conjuntos.push(frasco)
 Object.assign(frasco,{u:uFrasco,forca:uVidro.uForca,cor:uVidro.uCor,tampa:tampaE,boca:()=>frasco.localToWorld(V(0,1.17,0)),
  nivela(){uFrasco.uTomba.value.set(0,1,0).applyQuaternion(frasco.getWorldQuaternion(new T.Quaternion()).invert())},abre(k){tampaE.position.set(.5*k,1.165+.5*Math.sin(k*Math.PI*.6),.05*k);tampaE.rotation.z=-.9*k}})

 // ---------- Máscara Pálida ----------
 const bin=await fetch('/mascara.bin').then(r=>{if(!r.ok)throw Error('mascara.bin ausente');return r.arrayBuffer()}),[mx,my]=new Uint32Array(bin,0,2),mq=new Int16Array(bin,8),gM=new T.PlaneGeometry(1,1,mx-1,my-1);{
  const p=gM.attributes.position,q=gM.attributes.uv,ix=gM.index.array;for(let i=0;i<p.count;i++){const x=mq[i*3]/32767,y=mq[i*3+1]/32767;p.setXYZ(i,x,y,mq[i*3+2]/32767);q.setXY(i,x+.5,y+.5)}for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];gM.computeVertexNormals()}
 // Fios em relevo: sinais tortos que cobrem a testa, as faces e o queixo.
 const relevo=desenho(1024,1024,(c,w)=>{const r=dado(23);c.strokeStyle='#f00';for(let i=0;i<150;i++){let x=512+(r()-.5)*720,y=512+(r()-.5)*960,a=r()*VOLTA;const ex=Math.abs(Math.abs(x-512)-164),ey=Math.abs(y-478);if(ex<105&&ey<62||Math.abs(x-512)<44&&y>430&&y<640)continue;c.lineWidth=5+r()*6;c.beginPath();c.moveTo(x,y);const n=3+Math.floor(r()*5),t=r()*1.6-.8;for(let k=0;k<n;k++){a+=t+(r()-.5)*1.7;const s=12+r()*19,X=x+Math.cos(a)*s,Y=y+Math.sin(a)*s;c.quadraticCurveTo(x+Math.cos(a-.8)*s*.6,y+Math.sin(a-.8)*s*.6,X,Y);x=X;y=Y}c.stroke();if(r()<.3)circulo(c,x,y,9)}})
 const uMasc={uRel:u(relevo),uOlhos:u(0),uVerde:u(0),uDentro:u(0)}
 const mascara=grupo(malha([[gM,[.62,.56,.34],.0]],solido({uniforms:uMasc,declara:`uniform sampler2D uRel;uniform float uOlhos,uVerde,uDentro;${SALIENTE}${INCLINA}`,pinta:`
  vec2 q=vL.xy;vec2 o=vec2(abs(q.x)-.163,q.y-.032);o=vec2(o.x*.98+o.y*.17,o.y*.98-o.x*.17);float olho=length(o*vec2(1.,1.+.55*step(o.y,0.)))-.0;float am=max(length(o-vec2(0.,-.052))-.103,length(o-vec2(0.,.045))-.1);bool frente=gl_FrontFacing;
  if(am<0.&&uDentro<.5)discard;
  vec2 e=vec2(.0032,0.);float h=texture2D(uRel,q+.5,1.).r,g=nuvem(q*8.);vec2 gr=vec2(texture2D(uRel,q+.5+e.xy,1.).r-texture2D(uRel,q+.5-e.xy,1.).r,texture2D(uRel,q+.5+e.yx,1.).r-texture2D(uRel,q+.5-e.yx,1.).r)/(2.*e.x);N=inclina(N,gr*.0095);N=saliente(N,.006*g);
  C=mix(C,vec3(.88,.83,.6),.45*g);C*=.72+.5*g;C=mix(C,C*vec3(.55,.5,.38),smoothstep(.45,.8,nuvem(q*5.+7.))*.7);C=mix(C,vec3(.2,.32,.24),step(.955,sorte(floor(q*240.)))*.6);C=mix(C,vec3(.3,.12,.06),step(.965,sorte(floor(q*200.+9.)))*.7);C*=1.-.5*smoothstep(.02,0.,am);C*=1.-.35*smoothstep(.0,.35,h)*smoothstep(.75,.35,h);
  if(!frente)C*=.12;M=.0;float br=pow(max(dot(N,normalize(normalize(vec3(-.35,1.,.55))+W)),0.),26.);E=vec3(1.,.95,.62)*br*.42+vec3(.25,.8,.4)*uVerde*pow(max(1.-max(dot(N,W),0.),0.),2.)*.7+vec3(1.6,.1,.05)*uOlhos*exp(-max(am,0.)*32.)*.5;`})))
 // Dois olhos no escuro atrás dela.
 const olhosM=cria(plano,{uPisca:u(1),uBrasa:u(.35)},vertUv,`uniform float uPisca,uBrasa;${cabeca}void main(){vec2 p=(vUv-.5)*2.;p.y/=max(uPisca,.05);float r=length(p*vec2(1.,1.9)),i=length(p-vec2(.05,.05));vec3 c=vec3(.0);float b=smoothstep(1.,.85,r);c+=vec3(.2,.075,.06)*b*(.5+.6*ruido(p*7.));c=mix(c,vec3(.24,.05,.02)*(.7+.9*ruido(vec2(atan(p.y,p.x)*6.,i*5.))),smoothstep(.5,.42,i));c+=vec3(1.5,.16,.04)*exp(-i*3.6)*uBrasa;c*=smoothstep(.1,.2,i);c+=vec3(1.4,1.2,1.)*exp(-length(p-vec2(-.14,.22))*26.);gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca*b,b*uForca);}`,22)
 cena.remove(olhosM);const olhoB=new T.Mesh(olhosM.geometry,olhosM.material);olhoB.frustumCulled=false;olhoB.renderOrder=22;olhosM.visible=true;[olhosM,olhoB].forEach((m,i)=>{m.position.set(i?.163:-.163,.03,-.235);m.scale.set(.24,.17,1);mascara.add(m)});Object.assign(mascara,{u:uMasc,olhos:olhosM.material.uniforms})
 // A porta torta, com o papel de parede de folhas em volta.
 const parede=desenho(1024,1024,(c,w)=>{c.strokeStyle='#f00';const folha=(x,y,s,l)=>{c.save();c.translate(x,y);c.scale(l,1);for(let i=0;i<7;i++){const a=-1.35+i*.42;c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(Math.cos(a)*s*.5,Math.sin(a)*s*.5,Math.cos(a+.3)*s,Math.sin(a+.3)*s,Math.cos(a+.75)*s*.92,Math.sin(a+.75)*s*.92);c.stroke();for(let k=1;k<5;k++){const q=k/5*s;c.lineWidth=2.6;c.beginPath();c.moveTo(Math.cos(a+.16)*q,Math.sin(a+.16)*q);c.lineTo(Math.cos(a+.36)*(q+15),Math.sin(a+.36)*(q+15));c.stroke()}}c.restore()};for(let j=0;j<5;j++)for(let i=0;i<5;i++)folha(i*256+(j%2)*128,j*256+128,142,(i+j)%2?1:-1)});parede.wrapS=parede.wrapT=T.RepeatWrapping
 const PW=1.5,PH=2.75,MAD=[.13,.125,.055],viga=(w,h,x,y,l=0)=>[[redonda(w,h,.2,.02,3),MAD,0,move(x,y,.0)],[redonda(l?w:w*.45,l?h*.45:h,.27,.02,3),MAD.map(v=>v*1.25),0,move(x,y,0)]]
 const uPorta={uParede:u(parede),uAbre:u(0),uFundo:u(0)}
 const papelP=malha(comUv(new T.PlaneGeometry(4.6,4.2,1,1),[.075,.14,.07]),solido({...COM_UV,uniforms:uPorta,declara:COM_UV.declara+'uniform sampler2D uParede;uniform float uAbre;',molda:'vQ=aUv;',pinta:`vec2 p=(vQ-.5)*vec2(4.6,4.2);if(abs(p.x)<.74&&abs(p.y+.0)<1.36)discard;float g=nuvem(p*1.6+3.),b=length(p*vec2(.5,.42));if(b+.55*g>uAbre*1.35)discard;float t=texture2D(uParede,p*.52).r;C*=.8+.6*g;C=mix(C,vec3(.16,.25,.12),t*.8);float q=abs(nuvem(p*2.1+8.)-.5);C*=1.-.8*smoothstep(.012,0.,q)*step(.56,nuvem(p*1.1+2.));E=vec3(.2,.75,.35)*smoothstep(.09,0.,uAbre*1.35-b-.55*g)*.6;`}));papelP.position.z=-.06
 const batente=malha([...viga(.22,PH+.3,-PW/2-.08,0),...viga(.22,PH+.3,PW/2+.08,0),...viga(PW+.6,.24,0,PH/2+.1,1),...viga(PW+.6,.16,0,-PH/2-.06,1)],solido({declara:SALIENTE,pinta:'float g=nuvem(vec2(vL.x*22.,vL.y*1.8))*.6+nuvem(vec2(vL.x*3.,vL.y*22.))*.4;N=saliente(N,.012*g);C*=.55+.9*g;'}))
 // O escuro atrás da porta engole quem passa.
 const vao=new T.Mesh(new T.PlaneGeometry(PW,PH),new T.ShaderMaterial({uniforms:{uTempo,...uPorta},side:T.DoubleSide,vertexShader:vertUv,fragmentShader:`uniform float uTempo,uFundo;varying vec2 vUv;${ruido}void main(){vec2 p=(vUv-.5)*vec2(1.,1.8);float r=length(p),a=atan(p.y,p.x)+log(r+.04)*1.7-uTempo*.5;float n=nuvem(vec2(cos(a),sin(a))*(1.4+r*3.)+uTempo*.1);vec3 c=mix(vec3(.004,.008,.016),vec3(.03,.13,.24),pow(n,2.)*smoothstep(.0,.6,r)*1.7)*(1.+uFundo*2.2);c+=vec3(.05,.35,.22)*pow(n,4.)*uFundo;gl_FragColor=vec4(c,1.);${saida}}`}));vao.position.z=-.03;vao.frustumCulled=false;vao.renderOrder=21
 const eixoP=new T.Group();eixoP.position.set(-PW/2,0,.02);const AZ=[.035,.075,.12];eixoP.add(malha([[redonda(PW,PH,.07,.012,3).translate(PW/2,0,0),AZ,0],...[[.75,.62,1.05,.98],[.75,-.72,1.05,.86]].flatMap(([x,y,w,h])=>[[redonda(w,h,.1,.03,4).translate(x,y,0),AZ.map(v=>v*.7),0],[redonda(w-.16,h-.16,.13,.03,4).translate(x,y,0),AZ.map(v=>v*1.25),0]]),[new T.SphereGeometry(.05,18,12),LATAO,1,move(PW-.14,-.06,.1)],[new T.CylinderGeometry(.018,.018,.09,10).rotateX(Math.PI/2),LATAO,1,move(PW-.14,-.06,.05)],[redonda(.09,.24,.05,.012,3),LATAO,1,move(PW-.14,-.09,.025)]],solido({pinta:'C*=.65+.7*nuvem(vec2(vL.x*4.,vL.y*13.));'})))
 const porta=grupo(papelP,batente,vao,eixoP);Object.assign(porta,{u:uPorta,abre(k){eixoP.rotation.y=-1.9*k}})

 // ---------- Amuleto da Sorte ----------
 const rosa=cores(1024,1024,(c,w)=>{const g=c.createRadialGradient(400,380,60,512,512,512);g.addColorStop(0,'#f6f0e2');g.addColorStop(.6,'#ddd2bd');g.addColorStop(1,'#9d8f86');c.fillStyle=g;c.fillRect(0,0,w,w);c.translate(512,512);c.strokeStyle=c.fillStyle='#3a302c';for(const [r,l] of [[488,7],[470,3],[424,3],[330,4],[262,3]]){c.lineWidth=l;circulo(c,0,0,r)}for(let i=0;i<120;i++){const a=i/120*VOLTA;c.lineWidth=i%5?2:5;c.beginPath();c.moveTo(Math.cos(a)*470,Math.sin(a)*470);c.lineTo(Math.cos(a)*(i%5?452:438),Math.sin(a)*(i%5?452:438));c.stroke()}
  c.textAlign='center';c.textBaseline='middle';['N','NE','L','SE','S','SO','O','NO'].forEach((t,i)=>{c.save();c.rotate(i*VOLTA/8);c.translate(0,-376);c.font=`bold ${i%2?50:78}px Georgia,serif`;c.fillText(t,0,0);c.restore()});for(let i=0;i<36;i++){c.save();c.rotate(i*VOLTA/36);c.translate(0,-438+0);c.font='22px Georgia,serif';if(i%3)c.fillText(String(i*10),0,0);c.restore()}
  for(const [n,R,l] of [[8,320,30],[4,320,42]])for(let i=0;i<n;i++){c.save();c.rotate(i*VOLTA/n+(n===8?VOLTA/16*0:0));const r=n===8&&i%2?236:R;c.fillStyle='#4d3f37';c.beginPath();c.moveTo(0,-r);c.lineTo(l,-l*1.6);c.lineTo(0,0);c.fill();c.fillStyle='#c9b79c';c.beginPath();c.moveTo(0,-r);c.lineTo(-l,-l*1.6);c.lineTo(0,0);c.fill();c.lineWidth=2.5;c.beginPath();c.moveTo(0,-r);c.lineTo(l,-l*1.6);c.lineTo(0,0);c.lineTo(-l,-l*1.6);c.closePath();c.stroke();c.restore()}})
 const uBuss={uAcende:u(0)},discoB=uv2(new T.CircleGeometry(.4,64),.8);discoB.attributes.aCor.array.fill(1);discoB.attributes.aMetal.array.fill(0)
 const agulha=malha([[new T.ConeGeometry(.024,.36,4).scale(1,1,.3).translate(0,.18,0),[.03,.035,.05],.7],[new T.ConeGeometry(.024,.3,4).scale(1,1,.3).rotateZ(Math.PI).translate(0,-.15,0),[.03,.035,.05],.7],[new T.CircleGeometry(.036,3).rotateZ(Math.PI/6).translate(0,.33,.004),[.45,.03,.03],.3],[new T.TorusGeometry(.03,.007,6,20).translate(0,-.3,0),[.03,.035,.05],.7],[new T.SphereGeometry(.026,16,10).scale(1,1,.7),OURO,1]],solido({uniforms:uBuss,declara:'uniform float uAcende;',pinta:'E=vec3(.5,1.1,1.5)*uAcende*.5;'}));agulha.position.z=.075
 const tampaB=new T.Group();tampaB.position.set(0,.455,.05);tampaB.add(malha([[torno([[0,.035],[.2,.03],[.38,.012],[.44,-.01],[.46,-.03],[.468,-.03],[.462,.0],[.4,.04],[.2,.062],[0,.068]],72).rotateX(Math.PI/2).translate(0,-.455,.04),PRATA,1],[new T.CylinderGeometry(.022,.022,.2,12).rotateZ(Math.PI/2),PRATA,1]],solido({declara:SALIENTE,pinta:`vec2 p=vL.xy+vec2(0.,.455);float r=length(p);
   // Por fora, uma âncora gravada com um polvo em volta; por dentro, metal escovado.
   bool fora=vL.z>.07;if(vL.z<.075&&r<.42){C=vec3(.42,.36,.29);M=.55;N=saliente(N,.0012*ruido(p*vec2(12.,260.)));}else if(r<.41){vec2 q=p*3.1;float a=max(smoothstep(.05,0.,abs(q.x)-.045)*step(-.75,q.y)*step(q.y,.55),smoothstep(.05,0.,abs(length(q-vec2(0.,-.1))-.62)-.05)*step(q.y,-.25));a=max(a,smoothstep(.05,0.,abs(length(q-vec2(0.,.72))-.13)-.035));a=max(a,smoothstep(.05,0.,abs(q.y-.38)-.045)*step(abs(q.x),.36));N=saliente(N,-.012*a);C*=1.-.55*a;}`})))
 const bussola=grupo(malha([[torno([[0,-.07],[.3,-.07],[.43,-.045],[.475,0],[.47,.045],[.44,.07],[.425,.07],[.41,.05],[.4,.03]],84).rotateX(Math.PI/2),PRATA,1],[torno([[.408,.05],[.425,.055],[.42,.075],[.408,.075]],72).rotateX(Math.PI/2),OURO,1],[new T.CylinderGeometry(.026,.026,.07,12).rotateZ(Math.PI/2),PRATA,1,move(-.14,.455,.05)],[new T.CylinderGeometry(.026,.026,.07,12).rotateZ(Math.PI/2),PRATA,1,move(.14,.455,.05)],[torno([[.02,-.6],[.03,-.56],[.05,-.52],[.04,-.47],[0,-.46]],18),PRATA,1],[new T.TorusGeometry(.075,.014,10,30),PRATA,1,move(0,-.64,0)]],solido({pinta:'C*=.85+.25*n;'})),
  malha(discoB,solido({...COM_UV,uniforms:{uTex:u(rosa),...uBuss},declara:COM_UV.declara+'uniform sampler2D uTex;uniform float uAcende;',molda:'vQ=aUv;',pinta:'C=texture2D(uTex,vQ).rgb*.78;E=vec3(.35,.8,1.1)*uAcende*(1.-C.r)*.5;C*=mix(vec3(1.,.93,.85),vec3(.75,.85,1.12),smoothstep(.75,.2,vQ.x+(1.-vQ.y)*.4));'})),agulha,tampaB)
 bussola.children[1].position.z=.045
 const vidroB=vidro(new T.SphereGeometry(1,48,16,0,VOLTA,0,.42).rotateX(Math.PI/2).translate(0,0,-.913).scale(.98,.98,.62),26);vidroB.position.z=.075;bussola.add(vidroB)
 Object.assign(bussola,{u:uBuss,agulha,abre(k){tampaB.rotation.x=-mistura(0,1.95,k)},canto:()=>tampaB.localToWorld(V(.34,-.13,.05))});bussola.abre(1)
 // Um pedaço de mar noturno sobre a mesa.
 const mar=solta(new T.PlaneGeometry(1,1,110,110),{uRaio:u(0),uFuro:u(new T.Vector4(0,0,0,0)),uAgita:u(1)},`uniform float uTempo,uRaio,uAgita;uniform vec4 uFuro;varying vec2 vUv;varying vec3 vP,vN;varying float vH;${ruido}
  float onda(vec2 p){float t=uTempo;float h=.09*sin(p.x*1.7+p.y*.8-t*1.9)+.06*sin(p.x*-1.1+p.y*2.6-t*2.3+1.)+.035*sin(p.x*4.1-p.y*2.9-t*3.1);h+=.12*(nuvem(p*1.5+vec2(t*.55,-t*.3))-.45);return h*uAgita;}
  void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);float r=length(uv-.5)*2.;float d=distance(m.xz,uFuro.xy),k=smoothstep(1.,.55,r/max(uRaio,.001));vH=onda(m.xz)*k;vH-=uFuro.z*.42*exp(-d*d*7.);vH+=uFuro.w*.2*sin(d*10.-uTempo*11.)*exp(-d*1.8);m.y+=vH+.09*k;vP=m.xyz;vec2 q=m.xz,e=vec2(.06,0.);float fu=uFuro.z*.42*14.*exp(-d*d*7.);vec2 g=vec2(onda(q+e.xy)-onda(q-e.xy),onda(q+e.yx)-onda(q-e.yx))/.12*k+fu*(q-uFuro.xy);vN=normalize(vec3(-g.x,1.,-g.y));gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uRaio;uniform vec4 uFuro;varying vec3 vP,vN;varying float vH;${cabeca}void main(){float r=length(vUv-.5)*2.+.1*(nuvem(vUv*9.+uTempo*.2)-.5);float a=smoothstep(uRaio,uRaio-.2,r)*uForca;if(a<.01)discard;vec3 N=normalize(vN);
   vec2 p=vP.xz;N.xz+=(vec2(nuvem(p*7.+uTempo*.8),nuvem(p*7.-uTempo*.7+4.))-.47)*.55;N=normalize(N);vec3 W=normalize(cameraPosition-vP),R=reflect(-W,N);float f=pow(max(1.-max(dot(N,W),0.),0.),3.);
   vec3 c=mix(vec3(.002,.022,.034),vec3(.012,.2,.19),smoothstep(-.08,.16,vH));c+=vec3(.1,.24,.34)*f*.7+vec3(.6,.9,1.)*pow(max(dot(R,normalize(vec3(-.35,1.,-.35))),0.),60.)*.8;
   float n=nuvem(p*5.+vec2(uTempo*.6,0.)),e=smoothstep(.085,.17,vH+.05*n)*smoothstep(.42,.62,nuvem(p*13.-uTempo*.4)),b=exp(-abs(r-uRaio+.17)*17.)*smoothstep(.35,.65,n);e+=b*.9;float d=distance(p,uFuro.xy);e+=uFuro.z*exp(-pow((d-.36)*8.,2.))*(.4+n);c=mix(c,vec3(.6,.78,.76),clamp(e,0.,1.)*.85);
   gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*a,a*.97);}`,5);mar.rotation.x=-Math.PI/2

 return {brilho,pedra,halo,rito,labaredas,maoVerde,mapa,camara,cocho,foto,taco,verbete,folhas,pilhas,latinha,nuvemP,frasco,mascara,porta,bussola,mar,prontos:()=>conjuntos}
}
