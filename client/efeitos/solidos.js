// Pequenos objetos com peso: cápsulas, cartuchos, pedras, tijolos e lascas. Caem, quicam na mesa e somem.
import * as T from 'three'
import {luzes,saida} from './glsl.js'
import {limita,sorteia} from './movimento.js'

const torto=(g,k)=>{
 // Vértices iguais recebem o mesmo desvio, para a pedra não abrir nas emendas.
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*12.9+y*78.2+z*37.7)*43758.5,f=1+(n-Math.floor(n)-.5)*k
  p.setXYZ(i,x*f,y*f*.86,z*f)
 }
 g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g
}
const perfil=pontos=>new T.LatheGeometry(pontos.map(([x,y])=>new T.Vector2(x,y)),12)
const TIPOS={
 pedra:{n:30,g:()=>torto(new T.IcosahedronGeometry(.5,1),.5),metal:0},
 tijolo:{n:26,g:()=>torto(new T.BoxGeometry(1,.5,.62,2,1,1),.35),metal:0},
 lasca:{n:18,g:()=>torto(new T.BoxGeometry(.16,1,.1,1,3,1),.3),metal:0},
 capsula:{n:26,g:()=>perfil([[0,-.5],[.21,-.5],[.21,-.43],[.17,-.42],[.17,-.36],[.2,-.34],[.2,.5],[.16,.5],[.16,.1],[0,.1]]),metal:1},
 bala:{n:2,g:()=>perfil([[0,-.5],[.2,-.5],[.215,-.44],[.215,.05],[.2,.2],[.16,.34],[.09,.45],[0,.5]]),metal:1},
 caco:{n:18,g:()=>torto(new T.TetrahedronGeometry(.55),.3),metal:.8},
 cartucho:{n:3,g:()=>perfil([[0,-.5],[.25,-.5],[.25,-.46],[.215,-.45],[.215,-.17],[.205,-.16],[.205,.5],[.15,.5],[.15,.2],[0,.2]]),metal:.6}
}
const eixo=new T.Vector3(),giro=new T.Quaternion(),matriz=new T.Matrix4(),escala=new T.Vector3(),chao=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)

export function criarSolidos(cena,comum){
 const grupos={},total=Object.values(TIPOS).reduce((s,t)=>s+t.n,0)
 for(const [nome,t] of Object.entries(TIPOS)){
  const m=new T.InstancedMesh(t.g(),new T.ShaderMaterial({uniforms:{uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra,uMetal:{value:t.metal},uCartucho:{value:nome==='cartucho'?1:0}},
   vertexShader:`varying vec3 vN,vP,vC;varying float vY;void main(){mat4 k=modelMatrix*instanceMatrix;vec4 m=k*vec4(position,1.);vP=m.xyz;vN=mat3(k)*normal;vC=instanceColor;vY=position.y;gl_Position=projectionMatrix*viewMatrix*m;}`,
   fragmentShader:`uniform float uMetal,uCartucho,uPenumbra;varying vec3 vN,vP,vC;varying float vY;${luzes}
   void main(){
    vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(vec3(-.35,1.,.55));
    float metal=uMetal;vec3 base=vC;
    if(uCartucho>.5&&vY<-.16){base=vec3(.85,.6,.24);metal=1.;}
    float d=max(dot(N,L),0.),s=pow(max(dot(N,normalize(L+V)),0.),mix(18.,60.,metal));
    vec3 cor=base*(.28+.9*d)*mix(1.,.3,uPenumbra);
    cor+=mix(vec3(.05),base*2.6+.3,metal)*s;
    cor+=base*metal*pow(max(1.-max(dot(N,V),0.),0.),2.)*.7;
    cor+=(base*1.6+.02)*min(clarao(vP),vec3(2.));
    gl_FragColor=vec4(cor,1.);${saida}
   }`}),t.n)
  m.setColorAt(0,new T.Color(1,1,1));m.frustumCulled=false;m.count=0;cena.add(m)
  grupos[nome]={m,n:t.n,itens:[]}
 }
 const sombra=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 vUv;varying float vA;void main(){vUv=uv-.5;vA=instanceColor.r;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;varying float vA;void main(){gl_FragColor=vec4(0.,0.,0.,smoothstep(.5,.1,length(vUv))*vA);}`}),total)
 sombra.setColorAt(0,new T.Color());sombra.frustumCulled=false;sombra.count=0;sombra.renderOrder=3;cena.add(sombra)
 const tom=new T.Color()
 const sol={
  malhas:[...Object.values(grupos).map(g=>g.m),sombra],
  // Devolve o corpo criado. guia(corpo,dt), quando existe, substitui a física; soltar é apagar a guia.
  solta(tipo,{p,v=new T.Vector3(),tam=.1,cor=[1,1,1],vida=2.4,g=-9.5,gira=9,quica=.38,guia,aoBater}){
   const grupo=grupos[tipo]
   if(grupo.itens.length>=grupo.n)grupo.itens.shift()
   const c={p:p.clone(),v:v.clone(),q:new T.Quaternion().random(),w:new T.Vector3(sorteia(gira),sorteia(gira),sorteia(gira)),tam,cor,vida,idade:0,g,quica,guia,aoBater,batidas:0}
   grupo.itens.push(c);return c
  },
  passo(dt){
   let s=0
   for(const {m,itens} of Object.values(grupos)){
    let n=0
    for(let i=itens.length;i--;)if(itens[i].idade>=itens[i].vida)itens.splice(i,1)
    for(const c of itens){
     c.idade+=dt
     if(c.guia)c.guia(c,dt)
     else{
      c.v.y+=c.g*dt;c.p.addScaledVector(c.v,dt)
      const piso=c.tam*.24
      if(c.p.y<piso&&c.v.y<0){
       if(c.v.y<-.8){if(!c.batidas++)c.aoBater?.(c);c.v.y*=-c.quica}else c.v.y=0
       c.p.y=piso;c.v.x*=.72;c.v.z*=.72;c.w.multiplyScalar(c.v.y?.7:Math.exp(-dt*6))
      }
     }
     const w=c.w.length()
     if(w>.01&&dt)c.q.premultiply(giro.setFromAxisAngle(eixo.copy(c.w).divideScalar(w),w*dt))
     const k=c.tam*limita((c.vida-c.idade)*3)*limita(c.idade*14+.2)
     m.setMatrixAt(n,matriz.compose(c.p,c.q,escala.setScalar(k)));m.setColorAt(n++,tom.setRGB(...c.cor))
     sombra.setMatrixAt(s,matriz.compose(eixo.set(c.p.x+c.p.y*.16,.014,c.p.z+c.p.y*.1),chao,escala.setScalar(k*(1.5+c.p.y*1.6))));sombra.setColorAt(s++,tom.setRGB(.6/(1+c.p.y*1.8),0,0))
    }
    m.count=n;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
   }
   sombra.count=s;if(s){sombra.instanceMatrix.needsUpdate=true;sombra.instanceColor.needsUpdate=true}
  },
  limpa(){for(const g of Object.values(grupos))g.itens.length=0}
 }
 return sol
}
