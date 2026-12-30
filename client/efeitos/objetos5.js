// Objetos do mapa: fichas, fenda, veias, espinhos, cacos, fios de perdição, jornal, mostrador, aparições, facho e pegadas.
// Todos servem a mapa.js. As artes das fichas vêm de fora, em private/art.
import * as T from 'three'
import {ruido,luzes,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {tela,runa} from './ambiente.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const soma={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}

// Recorta o desenho de uma ficha. Vermelho: o traço claro. Verde: o mesmo traço, espalhado, para o halo e a fumaça.
function recorte(imagem,claro,raio=.9){
 const L=256,el=document.createElement('canvas');el.width=el.height=L;const c=el.getContext('2d',{willReadFrequently:true})
 c.drawImage(imagem,0,0,L,L);const a=c.getImageData(0,0,L,L),d=a.data,m=new Float32Array(L*L)
 for(let i=0;i<L*L;i++){
  const r=Math.hypot(i%L-L/2,Math.floor(i/L)-L/2)/(L/2),x=d[i*4]/255,y=d[i*4+1]/255,z=d[i*4+2]/255
  m[i]=r>raio?0:claro(x,y,z,r)
 }
 // Borrão em duas passadas, três vezes: vira o halo.
 let h=m.slice();const R=9
 for(let v=0;v<3;v++)for(const [dx,dy] of [[1,0],[0,1]]){
  const q=new Float32Array(L*L)
  for(let y=0;y<L;y++)for(let x=0;x<L;x++){let s=0;for(let k=-R;k<=R;k+=3){const X=x+dx*k,Y=y+dy*k;if(X>=0&&Y>=0&&X<L&&Y<L)s+=h[Y*L+X]}q[y*L+x]=s/7}
  h=q
 }
 for(let i=0;i<L*L;i++){d[i*4]=m[i]*255;d[i*4+1]=Math.min(1,h[i]*1.7)*255;d[i*4+2]=0;d[i*4+3]=255}
 c.putImageData(a,0,0);const t=new T.CanvasTexture(el);t.anisotropy=8;return t
}
const passo=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}

export const FICHAS=['perdicao','monstro','pista','manchete','explosao','acerto','branco',null,'terror']

// imagem: função que recebe o nome do arquivo e devolve a textura carregada.
export async function criarObjetosDoMapa(cena,comum,imagem){
 const {uTempo,uLuzPos,uLuzCor}=comum,plano=new T.PlaneGeometry(1,1),tudo=[]
 const poe=(m,ordem=22)=>{m.frustumCulled=false;if(!m.isGroup)m.renderOrder=ordem;m.visible=false;cena.add(m);tudo.push(m);return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uniforms,vertexShader,fragmentShader,ordem,mais)=>{
  const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(1),uCor:u(new T.Color(1,1,1)),...uniforms},vertexShader,fragmentShader,...soma,...mais}))
  m.u=m.material.uniforms;return poe(m,ordem)
 }
 const nomes=['mito-0','mito-1','mito-2','mito-3','mito-4','mito-5','mito-6','mito-8','Perdição','Anomalia','Terror','Pista']
 const artes=Object.fromEntries(await Promise.all(nomes.map(async n=>{const t=await imagem(n+'.webp').catch(()=>tela(128,(c,l)=>{c.fillStyle='#5a4636';c.fillRect(0,0,l,l);c.strokeStyle='#e8dcc0';c.lineWidth=5;c.beginPath();c.arc(l/2,l/2,l*.3,0,7);c.stroke()}));t.anisotropy=8;return [n,t]})))
 const imagemDe=n=>artes[n].image

 // ---------- fichas ----------
 // Um disco de papelão grosso. A arte cobre as duas faces; o traço claro acende.
 const disco=new T.CylinderGeometry(1,1,.17,72,1),chanfro=new T.TorusGeometry(.985,.05,10,72).rotateX(Math.PI/2)
 function criaFicha(arte,folga=1){
  const mat=new T.ShaderMaterial({uniforms:{uTempo,uLuzPos,uLuzCor,uArte:u(artes[arte]),uFolga:u(folga),uCor:u(new T.Color(1,.3,.15)),uAcende:u(0),uSome:u(0),uGasto:u(0)},transparent:true,
   vertexShader:`varying vec3 vN,vP,vL;void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
   fragmentShader:`uniform sampler2D uArte;uniform vec3 uCor;uniform float uTempo,uFolga,uAcende,uSome,uGasto;varying vec3 vN,vP,vL;${ruido}${luzes}
   void main(){
    vec2 q=vL.xz*vec2(sign(vL.y),1.);float n=nuvem(vL.xz*3.4+vL.y*2.+4.);
    float falta=n-uSome*1.12+.05;if(uSome>0.&&falta<0.)discard;
    vec3 N=normalize(vN),O=normalize(cameraPosition-vP);
    float face=smoothstep(.6,.9,abs(normalize(cross(dFdx(vL),dFdy(vL))).y));
    vec3 arte=texture2D(uArte,vec2(q.x,-q.y)*.5*.985*uFolga+.5).rgb;
    vec3 cor=mix(vec3(.2,.17,.13)*(.7+.5*n),arte,face);
    cor=mix(cor,vec3(dot(cor,vec3(.3,.6,.1)))*.6,uGasto);
    float dif=max(dot(N,normalize(vec3(-.3,1.,.5))),0.),br=pow(max(dot(N,normalize(O+normalize(vec3(-.3,1.,.4)))),0.),36.);
    cor=cor*(.42+.95*dif)+br*.12;cor+=(cor*2.2+.01)*clarao(vP);
    float claro=smoothstep(.3,.72,min(arte.r,min(arte.g,arte.b))+.25*max(arte.r,max(arte.g,arte.b)));
    cor+=uCor*uAcende*(claro*face*2.6+.10+pow(max(1.-abs(dot(N,O)),0.),2.5)*1.3)*(.85+.15*sin(uTempo*9.));
    if(uSome>0.)cor+=uCor*3.*smoothstep(.09,0.,falta);
    gl_FragColor=vec4(cor,1.);${saida}
   }`})
  const g=new T.Group(),a=new T.Mesh(disco,mat),b=new T.Mesh(chanfro,mat);b.scale.set(1,1.5,1);g.add(a,b);for(const m of [a,b])m.frustumCulled=false
  g.u=mat.uniforms;g.arte=n=>{mat.uniforms.uArte.value=artes[n]};poe(g,10);for(const m of [a,b])m.renderOrder=10;return g
 }
 const moeda=criaFicha('mito-0'),fichas=Array.from({length:10},()=>criaFicha('Perdição'))
 let f=0
 // Empresta uma ficha do mapa. tam é o raio.
 const ficha=(arte,p,tam=.46)=>{let g;for(let i=0;i<fichas.length;i++){g=fichas[f++%fichas.length];if(!g.visible)break}
  g.arte(arte);g.position.copy(p);g.rotation.set(0,0,0);g.scale.setScalar(tam);const x=g.u;x.uFolga.value=arte==='Terror'?1.0:1;x.uAcende.value=x.uSome.value=x.uGasto.value=0;g.visible=true;return g}

 // ---------- fenda ----------
 // A estrela rasgada da ficha: pontas tortas, um céu fundo lá dentro e a beira em brasa.
 const novaFenda=()=>cria(plano,{uAbre:u(0),uGira:u(0),uFundo:u(new T.Color(.01,.002,.02)),uSemente:u(0),uCeu:u(1)},
  `varying vec2 vUv;varying vec3 vO;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vec3 d=normalize(m.xyz-cameraPosition);mat3 R=mat3(modelMatrix);vO=vec3(dot(d,normalize(R[0])),dot(d,normalize(R[1])),dot(d,normalize(R[2])));gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uAbre,uGira,uSemente,uCeu;uniform vec3 uFundo;varying vec3 vO;${cabeca}
  float pontas(float a,float r){
   float n=9.,x=(a+uGira+r*.3+.045*sin(r*9.+uSemente+uTempo*.8))/6.2832*n+uSemente,i=floor(x),s=fract(x);
   float alto=.62+.38*sorte(vec2(mod(i,n),uSemente+3.));
   float dente=mix(s/.78,(1.-s)/.22,step(.78,s));       // serra torta, como na arte
   return mix(.3,alto,pow(max(dente,0.),1.7));
  }
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),R=pontas(a,r)*.94*uAbre;
   R+=(ruido(p*7.+uTempo*1.3)-.5)*.05*uAbre;
   float d=R-r,dentro=smoothstep(0.,.018,d);
   // O céu lá dentro fica longe: três camadas andam com o olhar.
   vec2 v=vO.xy/max(abs(vO.z),.25);vec3 ceu=uFundo*(1.+2.*r);
   for(int i=0;i<3;i++){
    float z=.35+float(i)*.45;vec2 q=p+v*z;float g=a+uTempo*.1;
    float w=length(q);vec2 s=mat2(cos(w*2.4-uTempo*.5),-sin(w*2.4-uTempo*.5),sin(w*2.4-uTempo*.5),cos(w*2.4-uTempo*.5))*q;
    float n=nuvem(s*(1.6+float(i))+float(i)*7.);ceu+=uCor*pow(n,4.)*(1.1-.3*float(i));
    vec2 c=floor(q*(9.+float(i)*5.)),e=fract(q*(9.+float(i)*5.))-.5;float k=sorte(c+float(i)*3.1);
    ceu+=(uCor*.5+.5)*step(.93,k)*smoothstep(.16,0.,length(e))*(.5+.5*sin(uTempo*3.+k*90.))*1.6;
   }
   ceu*=uCeu*.42;
   float beira=exp(-abs(d)*34.)*2.3+exp(-max(-d,0.)*8.)*.34*step(d,0.)+exp(-max(d,0.)*9.)*.5*dentro;
   beira*=.7+.6*ruido(vec2(a*5.,uTempo*2.2));beira*=step(.004,uAbre)*smoothstep(1.,.88,r);
   gl_FragColor=vec4((ceu*dentro+uCor*beira)*uForca,1.);${saida}
   gl_FragColor.a=dentro*min(1.,uForca);
  }`,12)
 const fendas=Array.from({length:8},novaFenda)
 let q=0
 const fenda=(p,tam,cor,{deitada=true,fundo=[.01,.002,.02]}={})=>{let m;for(let i=0;i<fendas.length;i++){m=fendas[q++%fendas.length];if(!m.visible)break}
  m.position.copy(p);m.rotation.set(deitada?-Math.PI/2:0,0,0);m.scale.set(tam,tam,1);const x=m.u;x.uCor.value.setRGB(...cor);x.uFundo.value.setRGB(...fundo);x.uAbre.value=0;x.uGira.value=0;x.uForca.value=1;x.uCeu.value=1;x.uSemente.value=Math.floor(Math.random()*9);m.renderOrder=deitada?6:21;m.visible=true;return m}

 // ---------- veias ----------
 // A perdição se espalha pelo chão: rachaduras escuras com brasa no fundo. uCura as fecha em luz.
 const veias=Array.from({length:8},()=>cria(plano,{uRaio:u(0),uCura:u(0),uSemente:u(0)},vertPlano,`uniform float uRaio,uCura,uSemente;${cabeca}
  float celula(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
   for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(sorte(i+g+uSemente),sorte(i+g+17.3+uSemente));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
   return b-a;}
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
   vec2 t=p+(vec2(ruido(p*5.+uSemente),ruido(p*5.+9.+uSemente))-.5)*.22;
   float c=min(celula(t*4.),celula(t*8.+3.)*1.9),raio=uRaio*(.62+.42*ruido(vec2(cos(a),sin(a))*2.6+uSemente));
   float vivo=smoothstep(raio,raio-.28,r);float trinca=smoothstep(.085,.0,c)*vivo,brasa=smoothstep(.045,.0,c)*vivo;
   float pulso=.55+.45*sin(uTempo*5.-r*9.);
   float queimado=vivo*(.55*smoothstep(.0,.5,1.-r)+.25*nuvem(p*6.));
   float frente=exp(-pow((r-uCura*1.15)*13.,2.))*step(.001,uCura),some=smoothstep(uCura*1.15,uCura*1.15+.05,r+.001);if(uCura<=0.)some=1.;
   vec3 cor=uCor*brasa*(1.1+pulso)*some+(uCor.brg*.4+.7)*frente*(.25+trinca*2.);
   float alfa=(queimado*.8+trinca*.75)*some;
   gl_FragColor=vec4(cor*uForca,1.);${saida}
   gl_FragColor.a=min(.92,alfa*uForca)*smoothstep(1.,.9,r);gl_FragColor.rgb*=smoothstep(1.,.9,r);
  }`,4))
 for(const m of veias)m.rotation.x=-Math.PI/2
 let w=0
 const veia=(p,tam,cor)=>{const m=veias[w++%veias.length],x=m.u;m.position.copy(p).setY(p.y+.012+.002*(w%5));m.scale.set(tam,tam,1);m.rotation.z=Math.random()*6;x.uCor.value.setRGB(...cor);x.uRaio.value=x.uCura.value=0;x.uForca.value=1;x.uSemente.value=Math.random()*30;m.visible=true;return m}

 // ---------- espinhos ----------
 // Garras tortas que rompem o chão, no traço da ficha de perdição.
 const N=11,tubo=new T.CylinderGeometry(1,1,1,7,18,true).translate(0,.5,0),gE=new T.InstancedBufferGeometry();gE.index=tubo.index;gE.attributes={...tubo.attributes};gE.instanceCount=N
 gE.setAttribute('aE',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:N},(_,i)=>[i/N*VOLTA+.4*Math.sin(i*7.1),.55+.75*Math.abs(Math.sin(i*2.9+.6)),i*1.37,i%3===0?.12:.34+.16*Math.sin(i*4.4)]).flat()),4))
 const espinhos=Array.from({length:6},()=>cria(gE,{uLuzPos,uLuzCor,uCresce:u(0),uCurva:u(0)},
  `attribute vec4 aE;uniform float uTempo,uCresce,uCurva;varying vec3 vN,vP;varying vec2 vS;
  void main(){
   float s=position.y,c=cos(aE.x),z=sin(aE.x),alto=1.15*aE.y,cr=clamp(uCresce*1.35-fract(aE.z*3.7)*.35,0.,1.);
   vec3 rad=vec3(c,0.,z),bin=vec3(-z,0.,c);float ang=.35*s+(1.5+uCurva*2.2)*s*s+.07*sin(uTempo*6.+aE.z*4.)*s;
   vec3 e=rad*(aE.w+sin(ang)*s*alto*.62)+vec3(0.,cos(ang*.8)*s*alto*cr-(1.-cr)*.2-.03,0.)+bin*sin(s*9.+aE.z*3.)*.05*s;
   float raio=(.105*aE.y*pow(1.-s,.85)*(1.+.25*sin(s*23.+aE.z))+.002)*smoothstep(0.,.3,cr);
   vec3 n=normalize(rad*position.x+bin*position.z+vec3(0.,.25,0.));vS=vec2(atan(position.z,position.x),s);
   vec4 m=modelMatrix*vec4(e+n*raio,1.);vP=m.xyz;vN=n;gl_Position=projectionMatrix*viewMatrix*m;
  }`,
  `uniform float uTempo,uForca;uniform vec3 uCor;varying vec3 vN,vP;varying vec2 vS;${ruido}${luzes}
  void main(){
   vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float n=nuvem(vec2(vS.x*1.5,vS.y*9.));
   vec3 cor=mix(vec3(.02,.006,.006),vec3(.11,.028,.02),n)*(.5+max(dot(N,normalize(vec3(-.3,1.,.5))),0.));
   float veio=smoothstep(.09,.0,abs(n-.47));cor+=uCor*veio*(1.2-vS.y)*1.5*uForca;
   cor+=uCor*pow(max(1.-abs(dot(N,O)),0.),3.)*.8*uForca;cor+=(cor*2.+.01)*clarao(vP);
   gl_FragColor=vec4(cor,1.);${saida}
  }`,11,{transparent:false,depthWrite:true,blending:T.NormalBlending}))
 let e=0
 const espinho=(p,tam,cor)=>{const m=espinhos[e++%espinhos.length],x=m.u;m.position.copy(p);m.scale.setScalar(tam);m.rotation.y=Math.random()*6;x.uCor.value.setRGB(...cor);x.uCresce.value=x.uCurva.value=0;x.uForca.value=1;m.visible=true;return m}

 // ---------- cacos ----------
 // A realidade em placas de seis lados, como no fundo da ficha de anomalia. uAbre as arranca do chão; uGira as faz orbitar.
 // uChao é uma foto do tabuleiro vista de cima: quando existe, são pedaços do próprio mapa que se soltam.
 const vazio=new T.DataTexture(new Uint8Array([8,5,12,255]),1,1);vazio.needsUpdate=true
 const NC=46,hex=new T.CylinderGeometry(.5,.5,.12,6),lista=[]
 for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const x=(a+b*.5)*.92,z=b*.797,r=Math.hypot(x,z);if(r<3.3&&lista.length<NC&&r>.3)lista.push([x,z,r])}
 const gC=new T.InstancedBufferGeometry();gC.index=hex.index;gC.attributes={...hex.attributes};gC.instanceCount=lista.length
 gC.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array(lista.flatMap(([x,z,r],i)=>[x,z,r,Math.abs(Math.sin(i*12.9898)*43758.5)%1])),4))
 const cacos=Array.from({length:2},()=>cria(gC,{uLuzPos,uLuzCor,uAbre:u(0),uGira:u(0),uSolta:u(0),uChao:u(vazio),uTemChao:u(0),uLado:u(8)},
  `attribute vec4 aC;uniform float uTempo,uAbre,uGira,uSolta;varying vec3 vN,vP,vL;varying vec2 vC;varying float vK;
  mat3 roda(vec3 e,float a){e=normalize(e);float s=sin(a),c=cos(a),o=1.-c;return mat3(o*e.x*e.x+c,o*e.x*e.y-e.z*s,o*e.z*e.x+e.y*s,o*e.x*e.y+e.z*s,o*e.y*e.y+c,o*e.y*e.z-e.x*s,o*e.z*e.x-e.y*s,o*e.y*e.z+e.x*s,o*e.z*e.z+c);}
  void main(){
   float k=clamp(uAbre*1.7-aC.z*.21-aC.w*.12,0.,1.);k=k*k*(3.-2.*k);vK=k;
   float a=uGira*(1.1-aC.z*.16)*k,c=cos(a),s=sin(a),abre=1.+k*.22+uSolta*1.6;
   vec2 o=mat2(c,s,-s,c)*aC.xy*abre;
   float tam=(.93-.42*k*(.4+.6*aC.w))*smoothstep(0.,.08,uAbre)*(1.-uSolta);
   mat3 R=roda(vec3(aC.w-.5,.4,fract(aC.w*7.)-.5),k*(1.2+aC.w*3.+uTempo*(.3+aC.w*.5)));
   vec3 q=R*(position*tam)+vec3(o.x,.0+k*(.35+aC.w*1.5+.12*sin(uTempo*1.7+aC.w*30.))+uSolta*2.,o.y);
   vL=position;vC=aC.xy+position.xz*.93;vN=normalize(mat3(modelMatrix)*R*normal);vec4 m=modelMatrix*vec4(q,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;
  }`,
  `uniform float uTempo,uForca;uniform vec3 uCor;uniform sampler2D uChao;uniform float uTemChao,uLado;varying vec3 vN,vP,vL;varying vec2 vC;varying float vK;${ruido}${luzes}
  void main(){
   vec3 N=normalize(vN),O=normalize(cameraPosition-vP);float r=max(abs(vL.x)*.866*1.0+abs(vL.z)*.5,abs(vL.z))*2.;
   float beira=smoothstep(.72,.98,r),n=nuvem(vL.xz*5.+vP.xz);
   vec3 cor=mix(vec3(.012,.006,.018),vec3(.075,.04,.1),n)*(.5+.8*max(dot(N,normalize(vec3(-.3,1.,.4))),0.));
   vec2 w=vec2(vC.x,-vC.y)/uLado+.5;float topo=smoothstep(.05,.058,vL.y);
   cor=mix(cor,texture2D(uChao,w).rgb*(1.+.5*vK)*(.55+.45*max(dot(N,vec3(0.,1.,0.)),0.)),topo*uTemChao);
   cor+=pow(max(dot(N,normalize(O+vec3(-.2,.9,.3))),0.),28.)*vec3(.5,.35,.6)*.7*vK;
   cor+=uCor*(beira*smoothstep(0.,.2,vK)*(.3+.75*vK)+pow(max(1.-abs(dot(N,O)),0.),3.)*.5*vK)*uForca;cor+=(cor*2.+.01)*clarao(vP);
   gl_FragColor=vec4(cor,1.);${saida}
  }`,9,{transparent:false,depthWrite:true,blending:T.NormalBlending}))
 // O vão escuro que cada placa deixa no chão.
 for(const c of cacos){
  const b=new T.Mesh(gC,new T.ShaderMaterial({uniforms:c.u,transparent:true,depthWrite:false,vertexShader:`attribute vec4 aC;uniform float uAbre,uSolta;varying float vK;void main(){float k=clamp(uAbre*1.7-aC.z*.21-aC.w*.12,0.,1.);vK=smoothstep(.02,.3,k)*(1.-uSolta);vec3 q=vec3(aC.x+position.x*.95,.012,aC.y+position.z*.95);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
   fragmentShader:`varying float vK;void main(){gl_FragColor=vec4(.004,.001,.008,vK*.93);}`}))
  b.frustumCulled=false;b.renderOrder=5;c.add(b)
 }

 // ---------- fios ----------
 // A perdição arrancada da terra: fitas que ligam cada ficha às mãos. uA e uB são as pontas.
 const NF=7,PS=44,pos=[],idx=[]
 for(let i=0;i<=PS;i++){pos.push(-1,i/PS,0,1,i/PS,0);if(i<PS){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const gF=new T.InstancedBufferGeometry();gF.setAttribute('position',new T.Float32BufferAttribute(pos,3));gF.setIndex(idx);gF.instanceCount=NF
 gF.setAttribute('aF',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:NF},(_,i)=>i)),1))
 const fios=Array.from({length:6},()=>cria(gF,{uA:u(V()),uB:u(V()),uCorre:u(0),uSolto:u(.35)},
  `attribute float aF;uniform vec3 uA,uB;uniform float uTempo,uCorre,uSolto;varying float vS,vX,vF;
  vec3 onde(float s){vec3 p=mix(uA,uB,s);p.y+=sin(s*3.1416)*uSolto*(.6+.25*aF);float e=sin(s*3.1416)*uSolto;
   p+=e*vec3(sin(s*7.+aF*2.1+uTempo*(3.+aF*.4)),.7*cos(s*9.+aF*1.7-uTempo*3.6),sin(s*6.+aF*4.3+uTempo*2.7))*.55;return p;}
  void main(){float s=position.y*uCorre;vec4 a=viewMatrix*vec4(onde(s),1.),b=viewMatrix*vec4(onde(s+.02),1.);vec2 d=normalize(b.xy-a.xy+1e-5);
   a.xy+=vec2(-d.y,d.x)*position.x*(.012+.03*fract(aF*.37)+.03*(1.-s));vS=s;vX=position.x;vF=aF;gl_Position=projectionMatrix*a;}`,
  `uniform float uTempo,uForca;uniform vec3 uCor;varying float vS,vX,vF;${ruido}
  void main(){float n=exp(-vX*vX*7.),c=.4+1.3*pow(ruido(vec2(vS*9.-uTempo*4.,vF*3.)),2.),preto=step(4.5,vF);
   vec3 cor=mix(uCor*n*c*1.9,vec3(.02,.0,.004)*n,preto);gl_FragColor=vec4(cor*uForca,1.);${saida}gl_FragColor.a=n*mix(.25,.9,preto)*uForca;gl_FragColor.rgb*=mix(1.,n,preto);}`,20))

 // ---------- jornal ----------
 const JW=1024,JH=1420,folha=document.createElement('canvas');folha.width=JW;folha.height=JH
 const cj=folha.getContext('2d'),capa=new T.CanvasTexture(folha);capa.colorSpace=T.SRGBColorSpace;capa.anisotropy=8
 function escreve(titulo){
  const c=cj,semente=(()=>{let s=titulo.length*97+7;return ()=>(s=(s*16807)%2147483647)/2147483647})()
  c.fillStyle='#d9ceb0';c.fillRect(0,0,JW,JH);for(let i=0;i<900;i++){c.fillStyle=`rgba(${90+semente()*60},${70+semente()*40},40,${semente()*.05})`;const r=semente()*60;c.beginPath();c.arc(semente()*JW,semente()*JH,r,0,7);c.fill()}
  c.fillStyle=c.strokeStyle='#1c1712';c.textAlign='center';c.textBaseline='alphabetic'
  let t=150;do c.font=`bold ${t-=2}px "Times New Roman",Georgia,serif`;while(c.measureText('Arkham Advertiser').width>JW-90)
  c.fillText('Arkham Advertiser',JW/2,150);c.fillRect(46,176,JW-92,5);c.fillRect(46,186,JW-92,2);c.font='italic 26px Georgia,serif';c.textAlign='left';c.fillText('Arkham, Massachusetts',52,218);c.textAlign='center';c.fillText('EDIÇÃO EXTRA',JW/2,218);c.textAlign='right';c.fillText('2 centavos',JW-52,218);c.fillRect(46,232,JW-92,3)
  // A manchete ocupa até três linhas.
  c.textAlign='center';const palavras=titulo.toUpperCase().split(/\s+/);let linhas,tam=172
  do{tam-=6;c.font=`900 ${tam}px "Arial Narrow",Impact,"Times New Roman",serif`;linhas=[''];for(const p of palavras){const j=(linhas.at(-1)+' '+p).trim();if(c.measureText(j).width>JW-110&&linhas.at(-1))linhas.push(p);else linhas[linhas.length-1]=j}}while(linhas.length>3||linhas.some(l=>c.measureText(l).width>JW-100)||linhas.length*tam>440)
  let y=250;for(const l of linhas){y+=tam*.98;c.fillText(l,JW/2,y)}
  y+=40;c.fillRect(46,y,JW-92,3);y+=24
  // Uma foto em retícula e as colunas de texto.
  const fw=JW*.54,fh=Math.min(440,JH-y-330),fx=(JW-fw)/2;c.save();c.beginPath();c.rect(fx,y,fw,fh);c.clip();c.fillStyle='#8d8268';c.fillRect(fx,y,fw,fh);c.fillStyle='#2a241b'
  for(let i=0;i<9;i++){const w=30+semente()*60,h=fh*(.25+semente()*.45),x=fx+i*fw/8.4-20;c.fillRect(x,y+fh-h,w,h);c.beginPath();c.moveTo(x-6,y+fh-h);c.lineTo(x+w/2,y+fh-h-30-semente()*40);c.lineTo(x+w+6,y+fh-h);c.fill()}
  c.strokeStyle='#17130e';for(let i=0;i<7;i++){c.lineWidth=14-i;c.beginPath();const x=fx+fw*(.2+.1*i);c.moveTo(x,y);c.bezierCurveTo(x+90*Math.sin(i*2),y+fh*.3,x-110*Math.cos(i),y+fh*.45,x+70*Math.sin(i*5),y+fh*(.5+.3*semente()));c.stroke()}
  c.globalAlpha=.35;c.fillStyle='#d9ceb0';for(let a=0;a<fw;a+=7)for(let b=0;b<fh;b+=7){c.beginPath();c.arc(fx+a+(b/7%2)*3.5,y+b,1.9,0,7);c.fill()}c.restore();c.strokeStyle='#1c1712';c.lineWidth=3;c.strokeRect(fx,y,fw,fh)
  c.fillStyle='#3a3226';const cw=(JW-92-60)/4
  for(let k=0;k<4;k++){const x=46+k*(cw+20);for(let b=y+14;b<JH-50;b+=15){if(x+cw>fx-8&&x<fx+fw+8&&b<y+fh+22)continue;let px=x;const fim=x+cw-(semente()<.12?cw*.5:0);while(px<fim){const l=10+semente()*34;c.fillRect(px,b,Math.min(l,fim-px),5.5);px+=l+7}}}
  capa.needsUpdate=true
 }
 escreve('Extra! Extra!')
 const jornal=cria(new T.PlaneGeometry(1.44,2,24,34),{uCapa:u(capa),uDobra:u(0),uSome:u(0),uQueima:u(new T.Color(1.6,.6,.12))},
  `uniform float uTempo,uDobra;varying vec2 vUv;varying vec3 vN,vP;
  vec3 forma(vec2 p){float a=p.x*.9;return vec3(p.x,p.y,.10*cos(p.x*2.2)+uDobra*.5*p.y*p.y+.03*sin(p.y*3.+p.x*2.+uTempo*4.)*(.3+uDobra));}
  void main(){vUv=uv;vec3 a=forma(position.xy),b=forma(position.xy+vec2(.02,0.)),c=forma(position.xy+vec2(0.,.02));vN=normalize(mat3(modelMatrix)*cross(b-a,c-a));vec4 m=modelMatrix*vec4(a,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform sampler2D uCapa;uniform float uSome;uniform vec3 uQueima;varying vec3 vN,vP;${cabeca}
  void main(){vec2 q=gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y);float n=nuvem(vUv*5.),d=n*.55+.45*min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))*2.-uSome*1.15+.03;if(uSome>0.&&d<0.)discard;
   vec3 cor=texture2D(uCapa,q).rgb*(gl_FrontFacing?1.:.82);vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);cor*=.42+.5*max(dot(N,normalize(cameraPosition-vP+vec3(-1.5,2.,0.))),0.);
   cor*=1.-.22*exp(-pow((vUv.y-.5)*60.,2.));if(uSome>0.){cor*=smoothstep(.0,.16,d);cor+=uQueima*2.2*smoothstep(.05,0.,d);}
   gl_FragColor=vec4(cor,1.);${saida}}`,30,{transparent:false,depthWrite:true,blending:T.NormalBlending})
 jornal.escreve=escreve

 // ---------- acerto de contas ----------
 // Os três ponteiros da ficha, em metal rubro, e o mostrador que eles varrem.
 const seta=new T.Shape(),k0=.11;seta.moveTo(-k0,.3);seta.lineTo(-k0,.86);seta.lineTo(-.29,.86);seta.lineTo(0,1.34);seta.lineTo(.29,.86);seta.lineTo(k0,.86);seta.lineTo(k0,.3)
 const miolo=new T.Shape();miolo.absarc(0,0,.44,0,VOLTA)
 const cunha={depth:.12,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:3,curveSegments:40},metal=new T.ShaderMaterial({uniforms:{uTempo,uLuzPos,uLuzCor,uCor:u(new T.Color(1.4,.1,.12)),uAcende:u(.4),uSome:u(0)},
  vertexShader:`varying vec3 vN,vP;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform vec3 uCor;uniform float uAcende,uSome;varying vec3 vN,vP;${ruido}${luzes}void main(){float f=nuvem(vP.xz*2.+vP.y)-uSome*1.1+.04;if(uSome>0.&&f<0.)discard;vec3 N=normalize(vN),O=normalize(cameraPosition-vP);
   vec3 cor=vec3(.32,.025,.03)*(.35+max(dot(N,normalize(vec3(-.3,1.,.4))),0.))+pow(max(dot(N,normalize(O+vec3(-.3,1.,.4))),0.),70.)*vec3(1.,.5,.4)*.35;cor*=.55+.6*nuvem(vP.xz*3.+4.);cor+=uCor*(uAcende*.5+pow(max(1.-abs(dot(N,O)),0.),2.)*(.6+uAcende));cor+=(cor*2.)*clarao(vP);if(uSome>0.)cor+=uCor*2.*smoothstep(.08,0.,f);gl_FragColor=vec4(cor,1.);${saida}}`})
 const ponteiros=new T.Group(),gS=new T.ExtrudeGeometry(seta,cunha),gM=new T.ExtrudeGeometry(miolo,cunha)
 for(let i=0;i<3;i++){const m=new T.Mesh(gS,metal);m.rotation.z=i*VOLTA/3+.45;m.frustumCulled=false;ponteiros.add(m)}
 {const m=new T.Mesh(gM,metal);m.scale.z=1.25;m.frustumCulled=false;ponteiros.add(m)}ponteiros.u=metal.uniforms;poe(ponteiros,22);for(const m of ponteiros.children)m.renderOrder=22
 const desenhoHoras=tela(1024,(c,t)=>{const m=t/2,R=t*.47;for(const [k,l] of [[1,5],[.93,2],[.72,3],[.3,3]]){c.lineWidth=l;c.beginPath();c.arc(m,m,R*k,0,7);c.stroke()}
  for(let i=0;i<60;i++){const a=i/60*VOLTA,g=i%5===0;c.lineWidth=g?9:3;c.beginPath();c.moveTo(m+Math.cos(a)*R*(g?.74:.86),m+Math.sin(a)*R*(g?.74:.86));c.lineTo(m+Math.cos(a)*R*.92,m+Math.sin(a)*R*.92);c.stroke()}
  c.lineWidth=5;for(let i=0;i<12;i++){const a=(i+.5)/12*VOLTA;runa(c,m+Math.cos(a)*R*.55,m+Math.sin(a)*R*.55,t*.03,a+Math.PI/2,i*2.3+5)}})
 const mostrador=cria(plano,{uTex:u(desenhoHoras),uAbre:u(0),uVarre:u(0),uOnda:u(0)},vertPlano,`uniform sampler2D uTex;uniform float uAbre,uVarre,uOnda;${cabeca}
  void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);float t=texture2D(uTex,vUv).r,h=texture2D(uTex,vUv,4.).r;
   float s=fract((a-uVarre)/6.2832*3.);float rastro=pow(s,5.)*smoothstep(.9,.5,r)*.5;
   float abre=smoothstep(uAbre*1.1,uAbre*1.1-.15,r),onda=exp(-pow((r-uOnda)*12.,2.))*step(.001,uOnda)*(1.-uOnda);
   float f=(t*1.8+h*.35+rastro)*abre+onda*1.6;gl_FragColor=vec4(uCor*f*uForca*smoothstep(1.,.95,r),0.);${saida}gl_FragColor.a=smoothstep(1.,.6,r)*abre*.45*uForca;}`,5)
 mostrador.rotation.x=-Math.PI/2

 // ---------- aparições ----------
 // O desenho da ficha ganha corpo de fumaça. Terror é a caveira de chifres; monstro, a sombra alada.
 const recortes={
  terror:recorte(imagemDe('Terror'),(r,g,b)=>passo(.62,.78,Math.min(r,g,b)),.93),
  monstro:recorte(imagemDe('mito-1'),(r,g,b)=>passo(.50,.34,g+.15*r)*passo(.0,.1,b-g),.74),
  perdicao:recorte(imagemDe('Perdição'),(r,g,b)=>passo(.55,.75,Math.min(g,b)),.93),
  anomalia:recorte(imagemDe('Anomalia'),(r,g,b)=>passo(.25,.6,r),.9)
 }
 const aparicao=cria(new T.PlaneGeometry(1,1,1,1),{uTex:u(recortes.terror),uK:u(0),uBoca:u(0),uCheio:u(1),uOlhos:u(new T.Color(3,1.4,.3))},vertPlano,`uniform sampler2D uTex;uniform float uK,uBoca,uCheio;uniform vec3 uOlhos;${cabeca}
  void main(){
   vec2 p=vUv;float n=nuvem(p*4.+vec2(0.,-uTempo*.55)),m=nuvem(p*9.+vec2(uTempo*.2,-uTempo*1.1));
   // A metade de baixo desce: a boca se abre no urro.
   float baixo=smoothstep(.42,.16,p.y);p.y+=baixo*uBoca*.1;
   vec2 q=p+(vec2(n,m)-.5)*(.055+.16*(1.-uK));
   vec2 t=texture2D(uTex,q).rg;float alto=texture2D(uTex,q+vec2(-.012,.016)).r-texture2D(uTex,q-vec2(-.012,.016)).r;
   float corpo=t.r,halo=t.g;float fia=smoothstep(.25,.75,n+halo*.7);
   float a=clamp(corpo*(.72+.5*n)+halo*.55*fia,0.,1.);
   vec3 cor=uCor*(.12+.55*m*n+.5*corpo*n)+uCor*max(alto,0.)*.55+uCor*pow(max(halo*(1.-corpo),0.),2.)*1.7;
   // Os vazios fechados dentro do corpo são os olhos.
   vec2 o=vUv-vec2(.5,.47);float olho=0.;for(int i=0;i<2;i++){vec2 c=vec2(i==0?-.135:.145,i==0?-.015:-.035);olho+=exp(-dot(o-c,o-c)*1900.);}
   cor+=uOlhos*olho*uCheio*uK;a=max(a,olho*uCheio*.6);
   float borda=smoothstep(.5,.40,max(abs(vUv.x-.5),abs(vUv.y-.5)));a*=borda;
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a*uForca,a*uForca*.8);
  }`,24)
 aparicao.vira=n=>{aparicao.u.uTex.value=recortes[n];aparicao.u.uCheio.value=n==='terror'?1:0}

 // ---------- a fera do terror ----------
 // A cabeça de chifres da ficha, em volume: carvão rachado em brasa, olhos redondos, focinho em farrapos e a boca que abre.
 const fera=cria(plano,{uK:u(0),uBoca:u(0),uVira:u(new T.Vector2())},vertPlano,`uniform float uK,uBoca;uniform vec2 uVira;${cabeca}
  float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
  float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*h)-mix(ra,rb,h);}
  float elip(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z));}
  vec3 olhoD=vec3(.205,.02,.36);
  float dente(vec3 p,float x,float y,float z,float l){return cone(p,vec3(x,y,z),vec3(x*.94,y-l,z+.02),.036,.004);}
  float mapa(vec3 p){
   float ax=abs(p.x);vec3 q=vec3(ax,p.yz);
   float d=elip(p-vec3(0.,.16,-.04),vec3(.40,.36,.38));
   d=smin(d,elip(q-vec3(.21,.12,.24),vec3(.17,.09,.14)),.07);            // sobrancelha
   d=smin(d,cone(p,vec3(0.,-.02,.16),vec3(0.,-.46,.36),.25,.16),.12);     // focinho
   d=smin(d,elip(q-vec3(.29,-.12,.05),vec3(.13,.2,.2)),.09);              // maçã do rosto
   float c=min(smin(cone(q,vec3(.25,.36,-.05),vec3(.41,.62,-.12),.13,.095),cone(q,vec3(.41,.62,-.12),vec3(p.x>0.?.50:.38,.97,.0),.095,.008),.05),9.);
   c+=.012*sin(p.y*46.+ax*12.)*smoothstep(1.,.5,p.y);d=smin(d,c,.05);
   // Farrapos de pelo nas beiras de baixo.
   float pelo=ruido(vec2(atan(p.x,p.z)*9.,p.y*2.6));d-=(pelo-.45)*.085*smoothstep(.12,-.35,p.y)+(ruido(p.xy*13.+p.z*7.)-.5)*.022;
   d=max(d,.115-length(q-olhoD));d=max(d,.034-length((q-vec3(.065,-.40,.52))*vec3(1.,.7,1.)));
   // Queixada: desce com o urro.
   vec3 j=p-vec3(0.,-.30,.04);float g=-uBoca*.6;j.y+=uBoca*.05;j.yz=mat2(cos(g),-sin(g),sin(g),cos(g))*j.yz;
   float m=cone(j,vec3(0.,-.16,-.02),vec3(0.,-.32,.30),.15,.095);m=max(m,-(j.y+.20-.06*pelo));m=max(m,j.y+.225);d=smin(d,m+(pelo-.5)*.05,.02);
   float t=9.;for(int i=0;i<4;i++){float x=.03+float(i)*.045;t=min(t,dente(q,x,-.50+float(i)*.012,.47-float(i)*.035,i==2?.17:.085));}
   for(int i=0;i<3;i++){float x=.03+float(i)*.045;vec3 w=vec3(abs(j.x),-j.y,j.z);t=min(t,dente(w,x,.24,.33-float(i)*.04,.09));}
   return min(d,t);
  }
  void main(){
   vec2 p=(vUv-.5)*2.25;float n=nuvem(vUv*5.+vec2(0.,-uTempo*.5)),fio=nuvem(vUv*vec2(12.,5.)+vec2(uTempo*.2,-uTempo*1.3));
   float cv=cos(uVira.x),sv=sin(uVira.x),cw=cos(uVira.y),sw=sin(uVira.y);mat3 R=mat3(cv,0.,-sv,0.,1.,0.,sv,0.,cv)*mat3(1.,0.,0.,0.,cw,sw,0.,-sw,cw);
   vec3 ro=R*vec3(p*1.,2.6),rd=R*normalize(vec3(p*.12,-1.));float t=1.2,d=0.,perto=9.;bool bate=false;
   for(int i=0;i<44;i++){d=mapa(ro+rd*t);perto=min(perto,d);if(d<.004){bate=true;break;}t+=d*.72;if(t>4.2)break;}
   vec3 cor=vec3(0.);float a=0.;
   // Halo de fumaça e fogo em volta.
   float halo=exp(-max(perto,0.)*7.5);a=halo*(.25+.6*fio)*.5;cor=uCor*halo*halo*(.12+.9*fio*n);
   if(bate){
    vec3 P=ro+rd*t;vec2 e=vec2(.006,0.);vec3 N=normalize(vec3(mapa(P+e.xyy)-mapa(P-e.xyy),mapa(P+e.yxy)-mapa(P-e.yxy),mapa(P+e.yyx)-mapa(P-e.yyx)));
    float frente=max(dot(N,-rd),0.),beira=pow(max(1.-frente,0.),2.2),baixo=max(-N.y,0.);
    float r=ruido(P.xy*7.+P.z*5.),veio=smoothstep(.10,.0,abs(r-.5))*smoothstep(.35,.7,ruido(P.xy*3.+9.));
    vec3 q=vec3(abs(P.x),P.yz);float olho=exp(-pow(max(length(q-olhoD)-.045,0.)*15.,2.));
    cor=vec3(.075,.045,.032)*(.35+1.1*max(dot(N,normalize(vec3(-.4,.8,.6))),0.))*(.6+.8*r);
    cor+=uCor*(beira*.85+baixo*.32+veio*(.5+.35*sin(uTempo*4.+P.y*9.)));
    float boca=smoothstep(.10,.0,abs(P.y+.56+uBoca*.05))*smoothstep(.2,.42,P.z)*uBoca;cor+=uCor*boca*.8;
    cor+=(uCor*1.5+vec3(.9,.7,.4))*olho*(.3+.75*uK);
    a=1.;
   }
   // Surge de baixo para cima, saindo da fumaça.
   float vem=smoothstep(-.12,.16,uK*1.5-(vUv.y*.6+n*.55)+.02);if(uK>.999)vem=1.;cor=cor*vem+uCor*halo*(1.-vem)*vem*3.;a*=vem;
   float borda=smoothstep(.5,.42,max(abs(vUv.x-.5),abs(vUv.y-.5)));a*=borda;cor*=borda;
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*uForca*max(vem,.0),a*uForca);
  }`,24)

 // ---------- facho e pegadas ----------
 const facho=cria(new T.CylinderGeometry(.06,1,1,48,1,true).translate(0,-.5,0),{},`varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `varying vec3 vN,vP;${cabeca}void main(){float b=pow(abs(dot(normalize(vN),normalize(cameraPosition-vP))),1.6),n=nuvem(vec2(vUv.x*14.,vUv.y*2.-uTempo*.2));float f=b*(.10+.22*n)*smoothstep(0.,.25,vUv.y)*(.4+.6*vUv.y);gl_FragColor=vec4(uCor*f*uForca,0.);${saida}}`,19)
 const luzChao=cria(plano,{},vertPlano,`${cabeca}void main(){float r=length(vUv-.5)*2.;float f=smoothstep(1.,.72,r)*(.32+.22*exp(-r*2.))+exp(-pow((r-.86)*18.,2.))*.7;gl_FragColor=vec4(uCor*f*uForca,0.);${saida}}`,7);luzChao.rotation.x=-Math.PI/2
 const solaTex=tela(256,(c,t)=>{c.fillStyle='#fff';c.beginPath();c.ellipse(t*.5,t*.34,t*.17,t*.25,0,0,7);c.fill();c.beginPath();c.ellipse(t*.5,t*.79,t*.125,t*.13,0,0,7);c.fill();c.strokeStyle='#000';c.lineWidth=5;for(let i=0;i<8;i++){c.beginPath();c.moveTo(t*.25,t*(.14+i*.055));c.lineTo(t*.75,t*(.14+i*.055));c.stroke()}})
 const pegadas=Array.from({length:9},()=>{const m=cria(plano,{uTex:u(solaTex)},vertPlano,`uniform sampler2D uTex;${cabeca}void main(){float t=texture2D(uTex,vUv).r,h=texture2D(uTex,vUv,4.).r;gl_FragColor=vec4(uCor*(t*(1.+.4*ruido(vUv*20.))+h*.4)*uForca,0.);${saida}}`,8);m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;return m})

 return {moeda,fichas,ficha,fendas,fenda,novaFenda,veia,espinho,cacos,fios,jornal,ponteiros,mostrador,aparicao,fera,facho,luzChao,pegadas,artes,chao(t,lado){for(const c of cacos){c.u.uChao.value=t||vazio;c.u.uTemChao.value=t?1:0;c.u.uLado.value=lado||8}},prontos:()=>tudo}
}
