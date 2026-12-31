// O que todo corpo em 3D da mesa divide: luzes com sombra, reflexo do ambiente e o material que obedece aos efeitos.
import * as T from 'three'
import {luzes} from './glsl.js'

const ruido3=`
float sorte3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido3(vec3 x){
 vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(sorte3(i),sorte3(i+vec3(1,0,0)),f.x),mix(sorte3(i+vec3(0,1,0)),sorte3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(sorte3(i+vec3(0,0,1)),sorte3(i+vec3(1,0,1)),f.x),mix(sorte3(i+vec3(0,1,1)),sorte3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float nuvem3(vec3 p){return ruido3(p)*.55+ruido3(p*2.1+4.)*.28+ruido3(p*4.7+9.)*.17;}
float dissolucao(vec3 p){return nuvem3(p*1.15)*.72+clamp((p.y+3.7)/7.4,0.,1.)*.28;}`

// O fundo que a criatura reflete: teto quente e fraco, lateral fria, chão escuro.
function reflexo(renderer){
 const c=new T.Scene(),caixa=new T.BoxGeometry(1,1,1)
 const poe=(p,t,cor,k)=>{const m=new T.Mesh(caixa,new T.MeshBasicMaterial({color:new T.Color(...cor).multiplyScalar(k),side:T.DoubleSide}));m.position.set(...p);m.scale.set(...t);c.add(m)}
 poe([0,0,0],[30,30,30],[.06,.07,.085],1)
 poe([-6,10,4],[7,.1,7],[1,.84,.62],5);poe([-12,3,-6],[.1,8,10],[.35,.65,.9],2.2);poe([3,4,13],[9,5,.1],[.75,.66,.55],1.1);poe([0,-8,0],[20,.1,20],[.16,.09,.05],1)
 const g=new T.PMREMGenerator(renderer),r=g.fromScene(c,.04).texture;g.dispose();caixa.dispose();return r
}

// Tecidos e peles sem furos. Os demais tipos são recortados pela transparência da textura.
const CHEIOS=new Set(['roupa','capuz','sumido'])
export function criarPalco3D({cena,renderer,comum}){
 const u=v=>({value:v}),acesos=new Set()
 let base,luz
 function palco(){
  if(luz)return
  base=reflexo(renderer)
  luz=new T.DirectionalLight(0xffe2bd,3.1);luz.position.set(-1.6,7.5,2.9);luz.target.position.set(.2,.6,-1.7);luz.castShadow=true
  Object.assign(luz.shadow.camera,{left:-5.9,right:3.5,top:3.6,bottom:-3.6,near:1,far:14});luz.shadow.bias=-.0012;luz.shadow.normalBias=.02;luz.shadow.radius=3
  const fria=new T.DirectionalLight(0x7cc4ff,3.6);fria.position.set(-5,3.4,-6);fria.target.position.set(0,1.5,-1.7)
  const vela=new T.DirectionalLight(0xffd2a0,1.7);vela.position.set(5,2.6,4.5);vela.target.position.set(0,1.2,-1.4)
  for(const l of [luz,fria,vela]){l.visible=false;cena.add(l,l.target)}
  palco.luzes=[luz,fria,vela]
  // Só a sombra: uma folha invisível logo acima da mesa e das cartas.
  const folha=new T.Mesh(new T.PlaneGeometry(12,7),new T.ShadowMaterial({opacity:.62,depthWrite:false}))
  folha.rotation.x=-Math.PI/2;folha.position.set(-.8,.045,-1);folha.receiveShadow=true;folha.renderOrder=7;folha.visible=false;cena.add(folha);palco.folha=folha
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 }

 // No jogo, o conjunto de luzes e a folha da sombra acompanham o lugar da ação.
 function segue(p,raio=3.6){
  if(!luz)return
  if(!segue.casa){segue.casa=palco.luzes.map(l=>[l.position.clone(),l.target.position.clone()]);Object.assign(luz.shadow.camera,{left:-raio,right:raio,top:raio,bottom:-raio,near:.5,far:16});luz.shadow.camera.updateProjectionMatrix()}
  palco.luzes.forEach((l,i)=>{const [a,b]=segue.casa[i];l.target.position.set(p.x,.6,p.z);l.position.copy(a).sub(b).add(l.target.position)})
  palco.folha.position.set(p.x,.012,p.z)
 }

 function veste(m,uni,tipo=''){
  // trapo é a roupa rasgada: além de tecido, tem furos.
  const asa=tipo==='asa',roupa=tipo==='roupa'||tipo==='trapo',recorte=!!tipo&&!CHEIOS.has(tipo),some=tipo==='capuz'?1:tipo==='sumido'?2:0
  m.envMap=base;m.envMapIntensity=.62
  if(recorte){m.alphaTest=tipo==='cabelo'?.4:.5;m.transparent=false;m.side=T.DoubleSide;m.shadowSide=T.DoubleSide}
  const antes=`uniform float uTempo,uPenumbra,uDestaque,uSemCor,uSeco,uGolpe,uDissolve,uForma,uOlhos,uEsconde,uChique,uVazio;uniform vec4 uVela,uMolde;uniform vec3 uVelaCor;uniform vec3 uCorQueima,uCorForma,uContra,uContraDir;varying vec3 vMundo,vMolde;${luzes}${ruido3}`
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uni)
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uMolde;varying vec3 vMundo,vMolde;')
    .replace('#include <project_vertex>','#include <project_vertex>\nvMolde=position*uMolde.w+uMolde.xyz;vMundo=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+antes)
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     float zQueima=0.,zVaz=0.;
     // Sob um casaco fechado, só a cabeça e os pés aparecem.
     if(uEsconde>0.&&vMolde.y<2.42&&vMolde.y>-2.75&&ruido3(vMolde*3.)<uEsconde*1.05)discard;
     if(uDissolve>0.){float d=dissolucao(vMolde),c=uDissolve*1.02;if(d<c)discard;zQueima=smoothstep(c+.075,c,d);}`)
    .replace('#include <map_fragment>',`#include <map_fragment>
     ${some===2?`zVaz=smoothstep(0.,.12,uVazio*1.12-ruido3(vMolde*3.));`:some===1?`// A textura diz o que some: 1 é pele e forro do capuz, 0,5 é cabelo e 0,25 é o vestido, que toma a cor do manto.
     if(uVazio>0.){float zM=texture2D(metalnessMap,vMetalnessMapUv).b,zE=smoothstep(0.,.12,uVazio*1.12-ruido3(vMolde*3.));
      // Só some o cabelo de dentro do capuz. O que cai para fora vira uma dobra escura, e os retalhos nos ombros voltam a ser manto.
      vec2 zR=vec2(abs(vMolde.x-uMolde.x),vMolde.y-uMolde.y)/uMolde.w;bool zPano=zR.x>.125&&zR.x<.45;vec3 zTinta=vec3(.055,.024,.014);
      if(zM>.38&&zM<.7){if(zE>.5&&zR.y>1.455&&!zPano)discard;zM=.25;if(!zPano)zTinta*=.3;}
      if(zPano&&zM>.7)zM=.25;
      zVaz=smoothstep(.72,.9,zM)*zE;diffuseColor.rgb=mix(diffuseColor.rgb,zTinta,step(.12,zM)*step(zM,.38)*zE);}`:''}
     {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(.75,.95,.95),uSemCor*.85);
      if(uSeco>0.){float r=nuvem3(vMolde*2.3),f=1.-abs(ruido3(vMolde*vec3(9.,6.,9.)+r*4.)*2.-1.);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l*1.1+.03)*vec3(.85,.7,.5)*mix(1.,.4,smoothstep(.35,.7,r))*(1.-.6*pow(f,5.)),uSeco);}}`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance*=uOlhos*(1.-uSeco)*(1.-.75*uSemCor);
     ${roupa?`// Traje de festa: lantejoulas pretas que sobem da barra até a gola.
     if(uChique>0.){float zK=smoothstep(0.,.35,uChique*8.2-4.1-vMolde.y+.3*ruido3(vMolde*2.)),zB=zK*(1.-zK)*4.;vec2 zP=vec2(vMolde.x+vMolde.z*.6,vMolde.y)*9.;zP.x+=.5*mod(floor(zP.y),2.);vec2 zI=floor(zP),zF2=fract(zP)-.5;
      float zH=fract(sin(dot(zI,vec2(12.9898,78.233)))*43758.5453),zD=smoothstep(.5,.3,length(zF2)),zS=pow(max(.5+.5*sin(zH*61.+uTempo*(1.5+zH*2.)+vMundo.x*7.+vMundo.y*5.),0.),14.);
      float zL=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.026,.034)*(.6+zD)+.05*zL,zK);
      totalEmissiveRadiance+=(vec3(1.,.93,.8)*zS*zD*(.06+1.5*step(.86,zH))+vec3(.016,.015,.02)*zD*zH)*zK+vec3(2.,1.5,.7)*zB;}`:''}`)
    .replace('#include <opaque_fragment>',`
     float zPen=mix(1.,.2,uPenumbra*(1.-uDestaque));
     vec3 zV=normalize(cameraPosition-vMundo),zN=inverseTransformDirection(normal,viewMatrix);
     outgoingLight-=totalEmissiveRadiance;
     outgoingLight*=zPen;
     // Os clarões da mesa também acendem a criatura.
     vec3 zC=vec3(0);
     for(int i=0;i<6;i++){vec3 d=uLuzPos[i].xyz-vMundo;float r=uLuzPos[i].w*1.35;zC+=uLuzCor[i]*pow(max(0.,1.-dot(d,d)/(r*r)),2.)*(.25+.75*max(dot(zN,normalize(d)),0.)${asa?'+.45*max(dot(-zN,normalize(d)),0.)':''});}
     outgoingLight+=diffuseColor.rgb*zC*1.9;
     ${some?`// A vela que ela leva ilumina a mão, o manto e o rosto.
     if(uVela.w>0.){vec3 d=uVela.xyz-vMundo;float l=length(d);outgoingLight+=diffuseColor.rgb*uVelaCor*uVela.w*(.18+.82*max(dot(zN,d/max(l,.001)),0.))/(1.+l*l*14.)*smoothstep(2.4,.4,l);}`:''}
     ${asa?`// A pele fina das asas deixa passar a luz de trás.
     #if NUM_DIR_LIGHTS > 0
     for(int i=0;i<2;i++)outgoingLight+=diffuseColor.rgb*vec3(1.2,.52,.3)*dot(directionalLights[i].color,vec3(.33))*max(dot(-normal,directionalLights[i].direction),0.)*.2*zPen*(1.-uSeco*.7);
     #endif`:''}
     outgoingLight+=totalEmissiveRadiance;
     float zF=pow(max(1.-abs(dot(zN,zV)),0.),2.6);
     // Luz de contorno, para o corpo se destacar de um fundo claro ou colorido.
     {float c=dot(zN,uContraDir);outgoingLight+=uContra*(zF*1.5*smoothstep(-.5,.6,c)+diffuseColor.rgb*max(c+.15,0.)*1.1);}
     outgoingLight=mix(outgoingLight,vec3(1.,.08,.04)*(dot(outgoingLight,vec3(.4))+.12+zF*.8),uGolpe*.72);
     ${some?'outgoingLight*=1.-zVaz;':''}
     // Ainda se formando: sombra densa com a borda acesa.
     if(uForma>0.){float f=smoothstep(uForma*1.5-.5,uForma*1.5,nuvem3(vMolde*1.6+vec3(0.,-uTempo*.5,0.)));
      outgoingLight=mix(outgoingLight*.05+uCorForma*(zF*1.5+pow(max(1.-abs(f*2.-1.),0.),6.)*.9),outgoingLight,f);}
     outgoingLight=mix(outgoingLight,outgoingLight*.1,smoothstep(0.,.5,zQueima));
     outgoingLight+=uCorQueima*pow(zQueima,2.5)*5.;
     #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'corpo'+tipo
  return m
 }

 // Os uniformes de um corpo. molde leva a medida do modelo para a faixa em que os ruídos foram desenhados.
 const uniformes=(molde=[0,0,0,1])=>({uTempo:comum.uTempo,uPenumbra:comum.uPenumbra,uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uMolde:u(new T.Vector4(...molde)),
  uDestaque:u(0),uSemCor:u(0),uSeco:u(0),uGolpe:u(0),uDissolve:u(0),uForma:u(0),uOlhos:u(1),uEsconde:u(0),uChique:u(0),uVazio:u(0),uVela:u(new T.Vector4(0,0,0,0)),uVelaCor:u(new T.Color(1,.6,.25)),uCorQueima:u(new T.Color(1,.36,.07)),uCorForma:u(new T.Color(.18,1,.6)),
  uContra:u(new T.Color(0,0,0)),uContraDir:u(new T.Vector3(0,.4,-1).normalize())})
 // Veste cada malha e prepara a sombra. Na sombra, a dissolução também precisa abrir buracos.
 function vesteTudo(raiz,uni,tipoDe){
  raiz.traverse(o=>{
   if(!o.isMesh)return
   const tipo=tipoDe(o.material),recorte=!!tipo&&!CHEIOS.has(tipo)
   veste(o.material,uni,tipo)
   o.customDepthMaterial=new T.MeshDepthMaterial({map:recorte?o.material.map:null,alphaTest:recorte?o.material.alphaTest:0,side:recorte?T.DoubleSide:T.FrontSide})
   o.customDepthMaterial.onBeforeCompile=s=>{
    s.uniforms.uDissolve=uni.uDissolve;s.uniforms.uMolde=uni.uMolde
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uMolde;varying vec3 vMolde;').replace('#include <project_vertex>','#include <project_vertex>\nvMolde=position*uMolde.w+uMolde.xyz;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDissolve;varying vec3 vMolde;'+ruido3).replace('#include <map_fragment>','#include <map_fragment>\nif(uDissolve>0.&&dissolucao(vMolde)<uDissolve*1.02)discard;')
   }
   o.castShadow=o.receiveShadow=true;o.frustumCulled=false
  })
 }
 // As luzes ficam acesas enquanto houver algum corpo na mesa.
 function acende(raiz,v){
  raiz.visible=v;v?acesos.add(raiz):acesos.delete(raiz)
  for(const l of palco.luzes)l.visible=acesos.size>0
  palco.folha.visible=acesos.size>0
 }
 return {palco,segue,acende,uniformes,vesteTudo,
  sombras(eco){if(luz&&luz.shadow.mapSize.y!==(eco?1024:2048)){luz.shadow.mapSize.set(eco?1280:2560,eco?1024:2048);luz.shadow.map?.dispose();luz.shadow.map=null}}
 }
}
