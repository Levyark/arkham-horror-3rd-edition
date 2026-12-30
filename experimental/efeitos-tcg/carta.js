import * as T from 'three'
import {ruido,luzes,saida} from './glsl.js'
import {curva,limita,mistura} from './movimento.js'

export const LARGURA=1.2,ALTURA=1.876
const RAIO=.075,ESPESSURA=.011
export const FUROS=10 // marcas de tiro guardadas por carta
const geometrias=new Map()

// Frente e verso em grade fina, para a carta poder curvar, mais a borda do papel.
function geometria(w,h){
 const chave=w+'x'+h
 if(geometrias.has(chave))return geometrias.get(chave)
 const pos=[],nor=[],idx=[],nx=10,ny=20
 for(const lado of [1,-1]){
  const base=pos.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   pos.push((i/nx-.5)*w,(j/ny-.5)*h,lado*ESPESSURA);nor.push(0,0,lado)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const a=base+j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1
   lado>0?idx.push(a,b,d,a,d,c):idx.push(a,d,b,a,c,d)
  }
 }
 const contorno=[]
 for(const [cx,cy,ini] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let k=0;k<=6;k++){
  const a=(ini+k/6)*Math.PI/2
  contorno.push([cx*(w/2-RAIO)+Math.cos(a)*RAIO,cy*(h/2-RAIO)+Math.sin(a)*RAIO,Math.cos(a),Math.sin(a)])
 }
 const linha=[]
 contorno.forEach((p,i)=>{
  const q=contorno[(i+1)%contorno.length],n=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/.1))
  for(let k=0;k<n;k++)linha.push(p.map((v,j)=>mistura(v,q[j],k/n)))
 })
 const base=pos.length/3
 for(const [x,y,a,b] of linha)for(const z of [-ESPESSURA,ESPESSURA]){pos.push(x,y,z);nor.push(a,b,0)}
 linha.forEach((_,i)=>{
  const a=base+i*2,b=base+(i+1)%linha.length*2
  idx.push(a,b,b+1,a,b+1,a+1)
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setIndex(idx)
 geometrias.set(chave,g)
 return g
}

const vertice=`
uniform float uCurva,uWarp,uTempo;uniform vec2 uTam;
varying vec2 vUv;varying vec3 vFace,vN,vP,vOlho;
void main(){
 vec3 p=position,n=normal;float a=p.y/uTam.y;
 vFace=normal;vUv=p.xy/uTam+.5;
 p.z+=uCurva*(a*a-.08);
 p.z+=uWarp*.07*sin(p.y*6.+uTempo*7.)*cos(p.x*5.-uTempo*5.);
 n.y-=uCurva*2.*a/uTam.y*n.z;
 vec4 m=modelMatrix*vec4(p,1.);
 vP=m.xyz;vN=normalize(mat3(modelMatrix)*n);
 vOlho=(cameraPosition-m.xyz)*mat3(modelMatrix);
 gl_Position=projectionMatrix*viewMatrix*m;
}`
const fragmento=`
uniform sampler2D uFrente,uVerso;
uniform vec2 uTam,uFoco;uniform vec4 uArte;
uniform vec3 uCorBorda,uCorQueima;
uniform float uTempo,uFoil,uBorda,uDissolve,uClarao,uGolpe,uDano,uWarp,uSombra,uBrilho,uSemCor,uMoldura,uPenumbra,uDestaque,uSeco,uCacos;
uniform vec4 uFuros[${FUROS}];
varying vec2 vUv;varying vec3 vFace,vN,vP,vOlho;
${ruido}${luzes}
float caixa(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// Distância até a rachadura mais próxima, para o dano acumulado. O pedaço fica em zCaco.
vec2 zCaco;
float rachadura(vec2 p){
 vec2 c=floor(p);float a=9.,b=9.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 g=c+vec2(i,j);vec2 o=g+vec2(sorte(g),sorte(g+31.7));
  float d=length(o-p);if(d<a){b=a;a=d;zCaco=g;}else if(d<b)b=d;
 }
 return b-a;
}
void main(){
 float sd=caixa((vUv-.5)*uTam,uTam*.5,${RAIO});
 float alfa=abs(vFace.z)>.5?clamp(.5-sd/max(fwidth(sd),1e-5),0.,1.):1.;
 if(alfa<.02)discard;
 float queima=0.;
 if(uDissolve>0.){
  float d=nuvem(vUv*vec2(4.5,7.)+3.1)*.75+distance(vUv,uFoco)*.38;
  // Em cacos: a carta se desfaz aos pedaços, do alto para baixo.
  if(uCacos>.5){rachadura(vUv*uTam*7.);d=(1.-zCaco.y/(uTam.y*7.))*.72+sorte(zCaco+5.)*.34;}
  float corte=uDissolve*1.12;
  if(d<corte)discard;
  queima=smoothstep(corte+.1,corte,d);
 }
 vec2 uv=vUv;if(vFace.z<0.)uv.x=1.-uv.x;
 uv=(uv-.5)*.982+.5;
 uv+=uWarp*.022*vec2(sin(uv.y*17.+uTempo*5.),cos(uv.x*13.-uTempo*4.));
 vec3 cor;
 if(vFace.z>.5)cor=texture2D(uFrente,uv).rgb;
 else if(vFace.z<-.5)cor=texture2D(uVerso,uv).rgb;
 else cor=vec3(.32,.28,.22);
 float lum=dot(cor,vec3(.3,.59,.11));
 cor=mix(cor,vec3(lum)*vec3(.72,.95,.9),uSemCor);
 if(uSeco>0.){
  // Ressecada: perde a cor, escurece em manchas e ganha rugas finas.
  float ruga=nuvem(vUv*vec2(9.,13.)),fio=1.-abs(ruido(vUv*vec2(38.,26.)+ruga*6.)*2.-1.);
  vec3 seco=vec3(lum*.95+.02)*vec3(.8,.66,.47)*mix(1.,.35,smoothstep(.35,.75,ruga));
  cor=mix(cor,seco*(1.-.55*pow(fio,6.)),uSeco);
 }
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 cor*=.5+.5*max(dot(N,normalize(vec3(-.35,1.,.55))),0.);
 cor*=mix(1.,.16,uPenumbra*(1.-uDestaque));
 cor+=(cor*.6+.012)*min(clarao(vP),vec3(1.1));
 vec3 olho=normalize(vOlho);
 if(vFace.z>.5&&uFoil>0.){
  // Laminado holográfico: a cor depende do ângulo de quem olha, só sobre a ilustração.
  float fase=dot(olho.xy,vec2(1.5,2.1))+vUv.x*1.1+vUv.y*.8;
  vec3 arco=.5+.5*cos(6.283*(fase+vec3(0.,.33,.67)));
  float faixa=pow(max(.5+.5*sin(6.283*fase*1.15),0.),5.);
  vec2 dentro=smoothstep(uArte.xy,uArte.xy+.025,vUv)*smoothstep(uArte.zw,uArte.zw-.025,vUv);
  float mascara=dentro.x*dentro.y;
  vec2 cel=floor(vUv*uTam*70.);float s=sorte(cel);
  float faisca=step(.965,s)*pow(max(0.,sin(s*400.+fase*26.)),10.);
  cor+=mascara*uFoil*(arco*faixa*(.1+lum*.55)+arco*faisca*.9);
 }
 if(uBrilho>0.&&uBrilho<1.){
  float x=vUv.x*.8+vUv.y*.55-mix(-.35,1.7,uBrilho);
  cor+=vec3(1.,.9,.66)*exp(-x*x*70.)*(.18+lum)*1.1;
 }
 if(uDano>0.){
  float r=rachadura(vUv*uTam*3.1);
  float onde=smoothstep(uDano*1.25,uDano*.35,distance(vUv,uFoco));
  float traco=smoothstep(.05,.012,r)*onde;
  cor=mix(cor,vec3(.02,.0,.0),traco*.85);
  cor+=uCorQueima*smoothstep(.022,.0,r)*onde*(.25+uGolpe*2.);
 }
 if(vFace.z>.5)for(int i=0;i<${FUROS};i++){
  // xy: centro, z: tamanho, w: calor da borda.
  vec4 f=uFuros[i];if(f.z<=0.)continue;
  vec2 q=(vUv-f.xy)*uTam;float a=atan(q.y,q.x),r=length(q)/f.z;
  float dente=.72+.4*ruido(vec2(cos(a),sin(a))*3.+f.xy*40.);
  cor*=mix(.25,1.,smoothstep(dente*.95,dente*2.1,r));
  cor=mix(cor,vec3(.008),smoothstep(dente,dente*.8,r));
  cor+=vec3(4.,1.3,.25)*f.w*exp(-pow((r-dente)*3.2,2.));
 }
 if(uMoldura>0.){
  float m=smoothstep(-.065,-.055,sd);
  vec3 ouro=mix(vec3(.23,.13,.04),vec3(.86,.62,.27),pow(max(.5+.5*sin(vUv.x*5.+vUv.y*4.+olho.x*5.),0.),2.));
  cor=mix(cor,ouro*mix(1.,.2,uPenumbra*(1.-uDestaque)),m*uMoldura);
 }
 cor=mix(cor,cor*vec3(.03,.025,.05),uSombra);
 float beira=exp(min(sd,0.)*24.);
 cor+=uCorBorda*beira*uBorda;
 float fresnel=pow(max(1.-abs(dot(N,V)),0.),3.);
 cor+=uCorBorda*fresnel*(uBorda*.5+uSombra*.6);
 cor=mix(cor,vec3(1.,.09,.05)*(lum+.35),uGolpe*.7);
 cor=mix(cor,uCorBorda*1.7+1.2,uClarao);
 cor=mix(cor,cor*.12,smoothstep(0.,.6,queima));
 cor+=uCorQueima*pow(queima,2.5)*5.;
 gl_FragColor=vec4(cor,alfa);${saida}
}`

const fragAura=`
uniform vec2 uTam,uPlano;uniform vec3 uCorAura;uniform float uAura,uTempo;varying vec2 vUv;
${ruido}
float caixa(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 vec2 p=(vUv-.5)*uPlano;
 float d=max(0.,caixa(p,uTam*.5,.09));
 float a=atan(p.y,p.x);
 float n=nuvem(p*3.2+vec2(0.,-uTempo*1.1))*.6+nuvem(p*4.6+vec2(uTempo*.5,-uTempo*1.7)+9.)*.55;
 float f=exp(-d*15.)*.9+exp(-d*7.5)*smoothstep(.3,.85,n)*.9;
 f*=smoothstep(.3,.12,d);
 gl_FragColor=vec4(uCorAura*f*uAura,0.);${saida}
}`
const fragSombra=`
uniform vec2 uTam,uPlano;uniform float uMole,uForca;varying vec2 vUv;
float caixa(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 float d=caixa((vUv-.5)*uPlano,uTam*.5,.08);
 gl_FragColor=vec4(0.,0.,0.,smoothstep(uMole,-uMole,d)*uForca);
}`
export const vertPlano=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const quadro=new T.PlaneGeometry(1,1)
const eixoY=new T.Vector3(0,1,0),giroQ=new T.Quaternion(),alvoQ=new T.Quaternion(),direcao=new T.Vector3()
export const DEITADA=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)

export class Carta{
 // comum: uniformes compartilhados pela cena (tempo, luzes, penumbra).
 constructor(cena,comum,{frente,verso,largura=LARGURA,altura=ALTURA,arte=[0,.5,1,1],moldura=0,foil=0,dados={}}){
  this.dados=dados;this.largura=largura;this.altura=altura
  const tam=new T.Vector2(largura,altura),plano=new T.Vector2(largura+.7,altura+.7)
  const u=v=>({value:v})
  this.u={...comum,uFrente:u(frente),uVerso:u(verso),uTam:u(tam),uArte:u(new T.Vector4(...arte)),uFoco:u(new T.Vector2(.5,.6)),
   uCorBorda:u(new T.Color(1,.72,.3)),uCorQueima:u(new T.Color(1,.36,.07)),uCurva:u(0),uFoil:u(foil),uBorda:u(0),uDissolve:u(0),uClarao:u(0),
   uGolpe:u(0),uDano:u(0),uWarp:u(0),uSombra:u(0),uBrilho:u(0),uSemCor:u(0),uMoldura:u(moldura),uDestaque:u(0),
   uSeco:u(0),uCacos:u(0),uFuros:u(Array.from({length:FUROS},()=>new T.Vector4()))}
  this.raiz=new T.Group()
  this.corpo=new T.Mesh(geometria(largura,altura),new T.ShaderMaterial({uniforms:this.u,vertexShader:vertice,fragmentShader:fragmento,alphaToCoverage:true}))
  this.corpo.userData.carta=this
  this.uAura={uTempo:comum.uTempo,uTam:u(tam),uPlano:u(plano),uCorAura:u(new T.Color(1,.62,.2)),uAura:u(0)}
  this.aura=new T.Mesh(quadro,new T.ShaderMaterial({uniforms:this.uAura,vertexShader:vertPlano,fragmentShader:fragAura,transparent:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide}))
  this.aura.scale.set(plano.x,plano.y,1);this.aura.position.z=-ESPESSURA-.004
  this.raiz.add(this.corpo,this.aura)
  const planoS=new T.Vector2(largura+1.8,altura+1.8)
  this.uSombra={uTam:u(tam),uPlano:u(planoS),uMole:u(.1),uForca:u(.5)}
  this.sombra=new T.Mesh(quadro,new T.ShaderMaterial({uniforms:this.uSombra,vertexShader:vertPlano,fragmentShader:fragSombra,transparent:true,depthWrite:false}))
  this.sombra.renderOrder=2;this.planoS=planoS
  cena.add(this.raiz,this.sombra);this.cena=cena
  this.pos=new T.Vector3();this.quat=DEITADA.clone();this.escala=1
  this.giro=0          // rotação em torno do eixo vertical da carta; π mostra o verso
  this.alvo=null       // quando existe, a carta segue o alvo como uma mola
  this.inclina=new T.Vector2();this.inclinaAlvo=new T.Vector2()
  this.auraAlvo=0;this.semSombra=false
 }
 // Marca de tiro no ponto p da mesa. A borda esfria sozinha.
 fura(mov,p,tam=.045){
  if(this.corpo3d?.vivo)return
  const f=this.u.uFuros.value[this.furo=((this.furo??-1)+1)%FUROS],l=this.local(p)
  f.set(l.x,l.y,tam,1)
  mov.anima(900,k=>f.w=(1-k)**2)
 }
 // Ponto da mesa em coordenadas da carta, de 0 a 1, mesmo com ela virada de lado.
 local(p,folga=.06){
  const q=this.raiz.worldToLocal(p.clone())
  return new T.Vector2(limita(q.x/this.largura+.5,folga,1-folga),limita(q.y/this.altura+.5,folga,1-folga))
 }
 pose(){return {pos:this.pos.clone(),quat:this.quat.clone(),escala:this.escala,giro:this.giro}}
 poe({pos,quat,escala,giro}){
  if(pos)this.pos.copy(pos)
  if(quat)this.quat.copy(quat)
  if(escala!==undefined)this.escala=escala
  if(giro!==undefined)this.giro=giro
  return this
 }
 vai(mov,fim,ms,ease=curva.entraSai,{arco=0,dobra=0,durante}={}){
  const a=this.pose();this.alvo=null
  return mov.anima(ms,(k,t)=>{
   if(fim.pos)this.pos.lerpVectors(a.pos,fim.pos,k)
   this.pos.y+=Math.sin(Math.PI*limita(k))*arco
   if(fim.quat)this.quat.slerpQuaternions(a.quat,fim.quat,limita(k))
   if(fim.escala!==undefined)this.escala=mistura(a.escala,fim.escala,k)
   if(fim.giro!==undefined)this.giro=mistura(a.giro,fim.giro,k)
   this.u.uCurva.value=Math.sin(Math.PI*t)*dobra
   durante?.(k,t)
  },ease)
 }
 atualiza(dt){
  if(this.alvo){
   const k=1-Math.exp(-dt*(this.alvo.rigidez||11))
   this.pos.lerp(this.alvo.pos,k);this.quat.slerp(this.alvo.quat,k)
   this.escala=mistura(this.escala,this.alvo.escala??1,k);this.giro=mistura(this.giro,this.alvo.giro??0,k)
  }
  this.inclina.lerp(this.inclinaAlvo,1-Math.exp(-dt*9))
  this.uAura.uAura.value=mistura(this.uAura.uAura.value,this.auraAlvo,1-Math.exp(-dt*7))
  this.aura.visible=this.uAura.uAura.value>.01&&!this.u.uDissolve.value
  const r=this.raiz
  r.position.copy(this.pos);r.scale.setScalar(this.escala)
  r.quaternion.copy(this.quat).multiply(giroQ.setFromAxisAngle(eixoY,this.giro))
  if(this.inclina.lengthSq()>1e-6)r.quaternion.multiply(alvoQ.setFromEuler(new T.Euler(this.inclina.x,this.inclina.y,0)))
  // Sombra projetada: afasta, cresce e clareia conforme a carta sobe.
  const alto=Math.max(0,this.pos.y),s=this.sombra
  s.visible=!this.semSombra&&alto<4.5
  direcao.set(0,1,0).applyQuaternion(r.quaternion)
  const giro=Math.abs(direcao.y)>.98?0:Math.atan2(-direcao.x,-direcao.z)
  s.rotation.set(-Math.PI/2,0,giro)
  s.position.set(this.pos.x+alto*.16+.02,.012,this.pos.z+alto*.1+.03)
  s.scale.set(this.planoS.x*this.escala,this.planoS.y*this.escala,1)
  this.uSombra.uMole.value=.07+alto*.24
  this.uSombra.uForca.value=.62/(1+alto*.75)*(1-limita(this.u.uDissolve.value*1.3))
 }
 limpa(){
  for(const k of ['uBorda','uDissolve','uClarao','uGolpe','uDano','uWarp','uSombra','uBrilho','uSemCor','uDestaque','uCurva','uSeco','uCacos'])this.u[k].value=0
  for(const f of this.u.uFuros.value)f.set(0,0,0,0)
  this.uAura.uAura.value=this.auraAlvo=0;this.inclina.set(0,0);this.inclinaAlvo.set(0,0)
  this.semSombra=false;this.alvo=null
  return this
 }
 visivel(v){this.raiz.visible=v;this.semSombra=!v;return this}
 descarta(){
  this.cena.remove(this.raiz,this.sombra)
  for(const m of [this.corpo,this.aura,this.sombra])m.material.dispose()
 }
}
