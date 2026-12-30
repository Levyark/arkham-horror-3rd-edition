import * as T from 'three'
import {ruido,saida} from './glsl.js'

const TOTAL=6000
export const BRILHO=0,FAISCA=1,CINZA=2,FUMACA=3,PETALA=4,PALHA=5
// Um único desenho para todas as partículas. A trajetória é calculada na placa de vídeo a partir
// das condições iniciais, então o custo por quadro na CPU é só o das partículas recém-criadas.
export function criarParticulas(cena,uTempo){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 const campos={aPos:4,aVel:4,aCor:4,aExtra:4},attr={}
 for(const [k,n] of Object.entries(campos)){
  attr[k]=new T.InstancedBufferAttribute(new Float32Array(TOTAL*n),n).setUsage(T.DynamicDrawUsage)
  g.setAttribute(k,attr[k])
 }
 attr.aPos.array.fill(-99)
 g.instanceCount=TOTAL
 const m=new T.ShaderMaterial({uniforms:{uTempo},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
  attribute vec4 aPos,aVel,aCor,aExtra; // pos+nascimento, vel+vida, cor+tipo, tamanho/gravidade/arrasto/turbulência
  uniform float uTempo;varying vec2 vUv;varying vec4 vCor;varying float vK,vSeed;
  void main(){
   float t=uTempo-aPos.w,k=t/aVel.w;vUv=position.xy;vK=k;vCor=aCor;vSeed=fract(aPos.w*13.7+aPos.x*7.1+aVel.x*3.3);
   if(k<0.||k>=1.||aPos.w<-90.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float ar=max(aExtra.z,.001),freio=exp(-ar*t);
   vec3 p=aPos.xyz+aVel.xyz*(1.-freio)/ar+vec3(0.,.5*aExtra.y*t*t,0.);
   vec3 v=aVel.xyz*freio+vec3(0.,aExtra.y*t,0.);
   p+=aExtra.w*t*vec3(sin(t*3.1+vSeed*40.),cos(t*2.3+vSeed*60.)*.5,cos(t*2.7+vSeed*50.));
   p.y=max(p.y,.03);
   vec4 c=viewMatrix*vec4(p,1.);
   float s=aExtra.x;vec2 q=position.xy;
   if(aCor.w>2.5&&aCor.w<3.5)s*=.5+1.3*sqrt(k);
   else if(aCor.w<.5)s*=1.-k*k*.6;
   if(aCor.w>.5&&aCor.w<1.5){
    vec2 d=(viewMatrix*vec4(v,0.)).xyz.xy;float n=length(d);d=n>1e-4?d/n:vec2(0.,1.);
    float comp=s*(1.+min(n*1.1,16.))*(1.-k*.5);
    c.xy+=d*q.y*comp+vec2(d.y,-d.x)*q.x*s*(1.-k*.6);
   }else{
    float a=vSeed*6.28+t*(vSeed-.5)*(aCor.w>3.5?5.:aCor.w>1.5&&aCor.w<2.5?14.:1.5),C=cos(a),S=sin(a);
    if(aCor.w>1.5&&aCor.w<2.5)q.x*=.25+.75*abs(cos(t*7.*(vSeed+.4)));
    if(aCor.w>3.5)q.y*=.3+.7*abs(cos(t*3.4*(vSeed+.5)+vSeed*9.));
    c.xy+=mat2(C,S,-S,C)*q*s;
   }
   gl_Position=projectionMatrix*c;
  }`,
  fragmentShader:`
  varying vec2 vUv;varying vec4 vCor;varying float vK,vSeed;${ruido}
  void main(){
   float r=length(vUv),a;float cobre=0.;vec3 cor=vCor.rgb;
   if(vCor.w<.5){a=pow(max(0.,1.-r),2.4)*smoothstep(1.,.55,vK)*smoothstep(0.,.08,vK);}
   else if(vCor.w<1.5){a=pow(max(0.,1.-abs(vUv.x)),2.)*smoothstep(1.,.3,abs(vUv.y))*(1.-vK);}
   else if(vCor.w<2.5){
    float n=ruido(vUv*2.6+vSeed*30.);a=smoothstep(.95,.7,max(abs(vUv.x),abs(vUv.y))+n*.4)*smoothstep(1.,.7,vK);
    cobre=1.;cor=mix(vCor.rgb*2.2,vec3(.03,.026,.024),smoothstep(.05,.6,vK+n*.25));
   }else if(vCor.w>4.5){
    // Fiapo de palha, um arco fino.
    float d=abs(vUv.y-(vSeed-.5)*1.3*(1.-vUv.x*vUv.x));a=smoothstep(.13,.05,d)*smoothstep(1.,.85,abs(vUv.x))*smoothstep(1.,.8,vK);
    cobre=1.;cor*=.75+.5*vSeed;
   }else if(vCor.w>3.5){
    // Pétala: gota larga com um vinco no meio.
    vec2 q=vUv*vec2(1.25,1.);q.x*=1.+.55*q.y;float d=length(q)+.12*sin(vUv.x*5.+vSeed*20.)*vUv.y;
    a=smoothstep(.95,.86,d)*smoothstep(1.,.75,vK);cobre=1.;
    cor*=(.45+.65*smoothstep(-.9,.8,vUv.y))*(.8+.4*vSeed)*(1.-.3*smoothstep(.1,.0,abs(vUv.x)));
   }else{
    float n=nuvem(vUv*1.5+vSeed*20.+vK*.7);a=smoothstep(1.,.15,r)*smoothstep(.2,.75,n)*smoothstep(0.,.12,vK)*(1.-vK)*.75;
    cobre=1.;
   }
   if(a<.003)discard;
   gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*a,a*cobre);
  }`})
 const malha=new T.Mesh(g,m);malha.frustumCulled=false;malha.renderOrder=20;cena.add(malha)
 let proxima=0
 const sistema={
  densidade:1,
  // cria(i) devolve {p,v,vida,tam,cor,tipo,g,ar,turb,atraso}
  emite(n,cria){
   n=n<=2?n:Math.max(2,Math.round(n*sistema.densidade))
   const ini=proxima
   for(let i=0;i<n;i++){
    const x=cria(i,n),j=proxima*4
    attr.aPos.array.set([x.p.x,x.p.y,x.p.z,uTempo.value+(x.atraso||0)],j)
    attr.aVel.array.set([x.v?.x||0,x.v?.y||0,x.v?.z||0,x.vida||1],j)
    attr.aCor.array.set([...x.cor,x.tipo||0],j)
    attr.aExtra.array.set([x.tam||.1,x.g||0,x.ar||0,x.turb||0],j)
    proxima=(proxima+1)%TOTAL
   }
   for(const a of Object.values(attr)){
    if(proxima>ini)a.addUpdateRange(ini*4,(proxima-ini)*4)
    else{a.addUpdateRange(ini*4,(TOTAL-ini)*4);a.addUpdateRange(0,proxima*4)}
    a.needsUpdate=true
   }
  }
 }
 for(const a of Object.values(attr))a.onUpload(()=>a.clearUpdateRanges())
 return sistema
}
