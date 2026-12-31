// Objetos do terceiro lote: dados, pistola automática, derringer, chave e portão, cigarreira, fio de fumaça, manto, colete, panela e moedas.
import * as T from 'three'
import {ruido,luzes,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {tela,runa} from './ambiente.js'
import {junta,move} from './objetos.js'
import {limita} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const PRATA=[.78,.8,.84],OURO=[.95,.66,.26],LATAO=[.8,.52,.2],PRETO=[.012,.012,.014],ESTANHO=[.4,.385,.35]

// Caixa com cantos redondos: cada vértice é empurrado para fora a partir de um miolo menor.
function caixaRedonda(x,y,z,r,n=8){
 const g=new T.BoxGeometry(x,y,z,n,n,n),p=g.attributes.position,q=g.attributes.normal,m=V(x/2-r,y/2-r,z/2-r),a=V(),b=V()
 for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);b.copy(a).clamp(m.clone().negate(),m);a.sub(b).normalize();q.setXYZ(i,a.x,a.y,a.z);b.addScaledVector(a,r);p.setXYZ(i,b.x,b.y,b.z)}
 return g
}
// Um perfil visto de lado, com espessura. No objeto pronto, +Y é a frente, -X é o alto e +Z é o lado direito.
const DE_LADO=new T.Matrix4().makeRotationZ(Math.PI/2)
function perfil(pontos,larg,{borda=1.2,furos=[],curvas=false,f0=0}={}){
 const s=curvas?new T.Shape(new T.SplineCurve(pontos.map(p=>new T.Vector2(...p))).getPoints(48)):new T.Shape(pontos.map(p=>new T.Vector2(...p)))
 for(const f of furos)s.holes.push(new T.Path(f.map(p=>new T.Vector2(...p))))
 return new T.ExtrudeGeometry(s,{depth:larg-borda*2,bevelEnabled:true,bevelSize:borda,bevelThickness:borda,bevelSegments:3,curveSegments:16}).translate(0,0,f0-larg/2+borda).applyMatrix4(DE_LADO)
}
const caixa=(f,a,z,lf,la,lz)=>new T.BoxGeometry(la,lf,lz).translate(-a,f,z)          // centro em frente, alto e lado
const cano=(f0,f1,a,r,r2=r,n=22)=>new T.CylinderGeometry(r2,r,f1-f0,n).translate(-a,(f0+f1)/2,0)
const pino=(f,a,r,larg,n=18)=>new T.CylinderGeometry(r,r,larg,n).rotateX(Math.PI/2).translate(-a,f,0)

export function criarObjetos3(cena,comum,oficina){
 const {uTempo}=comum,{poe,cria,solido,peca}=oficina,plano=new T.PlaneGeometry(1,1)
 const grupo=(...filhos)=>{const g=new T.Group();g.visible=false;g.add(...filhos);cena.add(g);return g}
 const malha=(pecas,mat)=>{const m=new T.Mesh(junta(pecas),mat);m.frustumCulled=false;m.renderOrder=22;return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`

 // ---------- dados ----------
 // Dados de osso. Os pontos são escavados no desenho da face; uAcende os enche de luz.
 const FACE={1:V(0,1,0),6:V(0,-1,0),2:V(0,0,1),5:V(0,0,-1),3:V(1,0,0),4:V(-1,0,0)}
 const geoDado=junta([[caixaRedonda(1,1,1,.17,10),[.72,.6,.4],0]])
 const dados=Array.from({length:12},()=>peca(geoDado,22,{uniforms:{uAcende:u(0),uLuz:u(new T.Color(1,.7,.25)),uOsso:u(new T.Color(1,1,1)),uApaga:u(0)},
  declara:`uniform float uAcende,uApaga;uniform vec3 uLuz,uOsso;
  float ponto(vec2 q,vec2 c){return length(q-c);}
  float pontos(vec2 q,float v){
   float a=.255,d=9.;
   if(mod(v,2.)>.5)d=min(d,ponto(q,vec2(0.)));
   if(v>1.5){d=min(d,min(ponto(q,vec2(a,a)),ponto(q,vec2(-a))));}
   if(v>3.5){d=min(d,min(ponto(q,vec2(a,-a)),ponto(q,vec2(-a,a))));}
   if(v>5.5){d=min(d,min(ponto(q,vec2(a,0.)),ponto(q,vec2(-a,0.))));}
   return d;}`,
  pinta:`vec3 A=abs(vL);vec2 q;float v;
   if(A.y>A.x&&A.y>A.z){q=vL.xz;v=vL.y>0.?1.:6.;}else if(A.z>A.x){q=vL.xy;v=vL.z>0.?2.:5.;}else{q=vL.zy;v=vL.x>0.?3.:4.;}
   float r=v<1.5?.125:.088,p=pontos(q,v),dentro=smoothstep(r,r-.018,p),aro=smoothstep(r+.03,r,p)*(1.-dentro);
   C*=uOsso*(.86+.2*nuvem(vL.xy*5.+vL.z*4.))*(1.-.25*smoothstep(.4,.5,max(max(min(A.x,A.y),min(A.y,A.z)),min(A.x,A.z))));
   C=mix(C,vec3(.035,.016,.012),dentro);C*=1.-aro*.35;C*=1.-uApaga*.62;
   C*=1.-.55*uAcende;E=uLuz*uAcende*(dentro*2.6+aro*.9+exp(-max(p-r,0.)*16.)*.22+.035);`}))
 // O giro que deixa a face v para cima. rumo escolhe para onde o dado aponta.
 dados.face=(v,rumo=0)=>new T.Quaternion().setFromAxisAngle(V(0,1,0),rumo).multiply(new T.Quaternion().setFromUnitVectors(FACE[Math.min(6,v)],V(0,1,0)))

 // ---------- pistola automática .45 ----------
 // Medidas em milímetros. O ferrolho, o cão e o carregador se mexem.
 const matP=solido({pinta:`C*=.85+.3*ruido(vL.xy*.9);`}),ACO=[.2,.21,.23],ESCURO=[.11,.115,.125],NOZ=(x,y,z)=>{const q=Math.sin((x+y)*2.1)*Math.sin((x-y)*2.1);return q>0?[.19,.085,.045]:[.12,.05,.026]}
 const armacao=malha([
  [perfil([[-30,-2],[126,-2],[130,-6],[130,-14],[62,-15],[60,-17],[24,-17],[18,-24],[-6,-104],[-55,-104],[-58,-98],[-37,-32],[-52,-18],[-54,-12],[-40,-9]],21,{borda:1.6}),ESCURO,1],
  [perfil([[24,-16],[62,-16],[63,-24],[58,-42],[48,-47],[24,-47],[16,-42],[17,-24]],10,{borda:1.4,furos:[[[24,-20],[58,-20],[54,-39],[47,-43],[26,-43],[20,-39],[21,-24]]]}),ESCURO,1],
  [perfil([[33,-18],[39,-18],[41,-30],[37,-41],[33,-41],[36,-30]],7,{borda:.8}),ACO,1],
  [perfil([[-32,-28],[10,-28],[13,-34],[-8,-96],[-50,-96],[-52,-92]],31,{borda:2.4}),NOZ,0],
  [pino(-14,-36,2.6,33),ACO,1],[pino(-36,-89,2.6,33),ACO,1],
  [cano(52,172,12,7.4),[.42,.43,.45],1],[cano(120,173.5,12,4.9),PRETO,0],
  [caixa(-4,-5,-12,34,6,3),ACO,1],[caixa(-26,-9,-13,16,9,3),ACO,1],
  [perfil([[-60,-12],[-46,-10],[-44,-16],[-52,-20]],15,{borda:1.6}),ESCURO,1]
 ],matP)
 const ferrolho=malha([
  [perfil([[-30,-1],[171,-1],[172,4],[171,20],[167,24],[-26,24],[-31,19]],23,{borda:3.4}),ACO,1],
  [caixa(64,15,10.4,44,16,3.4),PRETO,0],[caixa(64,14,11.2,40,11,2.2),[.5,.5,.52],1],
  ...Array.from({length:11},(_,i)=>[caixa(-24+i*3.4,11,0,1.3,19,23.6),PRETO,0]),
  [caixa(158,26,0,9,5,3),ACO,1],[caixa(-14,27,0,9,6,14),ACO,1],
  [cano(168,174.5,12,9.4),[.3,.31,.33],1]
 ],matP)
 const cao=malha([[perfil([[0,0],[-7,2],[-13,14],[-20,15],[-19,10],[-14,7],[-10,-4]],8,{borda:1}),ACO,1]],matP);cao.position.set(0,-32,0)
 const carregador=malha([[perfil([[-26,-30],[8,-30],[-13,-104],[-50,-104]],14,{borda:1}),[.3,.3,.32],1],[perfil([[-10,-103],[-54,-103],[-55,-109],[-10,-109]],23,{borda:1.4}),ESCURO,1],[cano(-24,2,-27,5.4,2.4).translate(0,0,0),[.85,.55,.25],1]],matP)
 const miolo=new T.Group();miolo.add(armacao,ferrolho,cao,carregador);miolo.scale.setScalar(1/216);miolo.position.set(-.05,-.3,0)
 const pistola=grupo(miolo)
 Object.assign(pistola,{u:matP.uniforms,carregador,miolo,
  // k: 0 fechado, 1 todo para trás.
  recua(k){ferrolho.position.y=-46*k;cao.rotation.z=-.95*limita(k*1.6)},
  boca:()=>miolo.localToWorld(V(-12,176,0)),janela:()=>miolo.localToWorld(V(-20,62,12))})

 // ---------- derringer .41 ----------
 const matD=solido({pinta:`C*=.88+.2*ruido(vL.xy*.8+vL.z);`}),NIQUEL=[.5,.5,.51],PUNHO=(x,y)=>{const n=Math.sin(y*.55+Math.sin(x*.35)*2.2);return [.3+.09*n,.105+.035*n,.045+.015*n]}
 const canos=malha([
  [cano(8,86,5,8.4),NIQUEL,.36],[cano(8,86,23,8.4),NIQUEL,.36],[caixa(47,14,0,78,10,12),NIQUEL,.36],[caixa(47,32,0,78,2.4,4),NIQUEL,.36],
  [cano(60,86.6,5,5.4),PRETO,0],[cano(60,86.6,23,5.4),PRETO,0],[caixa(80,34.6,0,8,4,2),NIQUEL,.36],[pino(12,33,4,15),NIQUEL,.36]
 ],matD)
 canos.position.set(-33,12,0) // gira na dobradiça de cima
 canos.geometry.translate(33,-12,0)
 const cabo=malha([
  [perfil([[-22,-8],[10,-6],[10,26],[-4,31],[-16,24],[-26,8]],17,{borda:1.8}),NIQUEL,.36],
  [perfil([[-10,4],[-26,10],[-44,2],[-60,-20],[-70,-46],[-62,-58],[-46,-54],[-34,-34],[-14,-12]],19,{borda:3.4,curvas:true}),PUNHO,0],
  [pino(-38,-18,3,20.4),NIQUEL,.36],[perfil([[-8,-7],[4,-7],[2,-15],[-4,-22],[-9,-20],[-5,-13]],6,{borda:1}),NIQUEL,.36],
  [perfil([[-14,24],[-20,34],[-30,38],[-33,34],[-25,28],[-24,18]],6,{borda:1}),NIQUEL,.36]
 ],matD)
 const mioloD=new T.Group();mioloD.add(canos,cabo);mioloD.scale.setScalar(1/150);mioloD.position.set(.04,0,0)
 const derringer=grupo(mioloD)
 Object.assign(derringer,{u:matD.uniforms,miolo:mioloD,abre(k){canos.rotation.z=-1.9*k},boca:()=>mioloD.localToWorld(V(-23,90,0))})

 // ---------- chave prateada ----------
 // A cabeça vazada de oito lados fica no alto (+Y) e os dentes embaixo.
 const matK=solido({pinta:`C*=.7+.5*nuvem(vL.xy*16.+vL.z*9.);`}),arco=(r,t,x,y,ini,vao)=>[new T.TorusGeometry(r,t,10,30,vao).rotateZ(ini),PRATA,1,move(x,y,0)]
 const chave=grupo(malha([
  [new T.TorusGeometry(.2,.03,10,8).rotateZ(Math.PI/8),PRATA,1,move(0,.62,0)],[new T.TorusGeometry(.165,.012,8,8).rotateZ(Math.PI/8),PRATA,1,move(0,.62,.012)],
  arco(.085,.016,-.07,.67,.4,4.2),arco(.085,.016,.07,.57,3.5,4.2),arco(.06,.014,.075,.7,1.9,4.4),arco(.06,.014,-.075,.54,5.,4.4),[new T.SphereGeometry(.03,14,10),PRATA,1,move(0,.62,0)],
  [new T.CylinderGeometry(.034,.034,.9,16),PRATA,1,move(0,-.04,0)],...Array.from({length:16},(_,i)=>[new T.TorusGeometry(.035,.008,6,18),PRATA,1,move(0,-.44+i*.052,0,Math.PI/2+.25)]),
  [new T.TorusGeometry(.052,.02,10,22),PRATA,1,move(0,.4,0,Math.PI/2)],[new T.TorusGeometry(.046,.016,10,22),PRATA,1,move(0,-.24,0,Math.PI/2)],
  // O dente em meia-lua da ilustração.
  arco(.095,.03,.12,-.43,.95,4.4),[new T.BoxGeometry(.07,.05,.055),PRATA,1,move(.19,-.345,0,0,0,.7)],[new T.BoxGeometry(.07,.05,.055),PRATA,1,move(.19,-.515,0,0,0,-.7)],[new T.SphereGeometry(.04,14,10),PRATA,1,move(0,-.5,0)]
 ],matK));chave.u=matK.uniforms

 // O portão: um buraco redondo na mesa que dá para outro céu. uFenda mostra só a fechadura; uAbre alarga o buraco.
 const aro=tela(1024,(c,t)=>{const m=t/2;c.lineWidth=5;for(const r of [.488,.4]){c.beginPath();c.arc(m,m,t*r,0,7);c.stroke()}c.lineWidth=2.5;c.beginPath();c.arc(m,m,t*.478,0,7);c.stroke();c.lineWidth=5;for(let i=0;i<18;i++){const a=i/18*VOLTA;runa(c,m+Math.cos(a)*t*.44,m+Math.sin(a)*t*.44,t*.024,a+Math.PI/2,i*1.7+3)}})
 const portao=cria(plano,{uAbre:u(0),uFenda:u(0),uTex:u(aro),uGira:u(0),uOlho:u(V())},`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform float uAbre,uFenda,uGira;uniform sampler2D uTex;varying vec3 vP;${cabeca}
  vec3 ceu(vec2 p){
   float n=nuvem(p*1.3+uTempo*.03),m=nuvem(p*2.7-n*1.5);vec3 c=mix(vec3(.004,.006,.02),vec3(.05,.1,.28),n*n*1.7)+vec3(.35,.2,.55)*pow(m,4.)*1.6+vec3(.25,.6,.8)*pow(n*m*1.7,4.)*1.3;
   for(int i=0;i<3;i++){float e=9.+float(i)*8.;vec2 g=p*e+float(i)*7.,f=fract(g)-.5;float s=sorte(floor(g));c+=vec3(.85,.93,1.1)*step(.86,s)*smoothstep(.16,.0,length(f-(vec2(fract(s*31.),fract(s*57.))-.5)*.6))*(1.6+1.4*sin(uTempo*3.+s*90.));}
   return c;}
  void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);
   // Paralaxe: o céu fica bem abaixo da mesa.
   vec3 d=normalize(vP-cameraPosition);vec2 q=vP.xz+d.xz/max(-d.y,.15)*2.4;
   float g=uGira,R=.76*uAbre*(1.+.015*sin(a*9.+uTempo*4.));
   // Lâminas de íris, que giram enquanto abrem.
   float iris=r*(1.+.16*(1.-uAbre)*abs(sin(a*4.+uAbre*4.))),dentro=smoothstep(R,R-.02,iris)*step(.01,uAbre);
   float f=min(length(p-vec2(0.,.1))-.085,max(abs(p.x)-.035-.05*(.1-p.y),abs(p.y+.07)-.15)),fenda=smoothstep(.012,-.012,f)*uFenda;
   vec2 t=mat2(cos(g),sin(g),-sin(g),cos(g))*p;float traco=texture2D(uTex,t*.5+.5).r;
   float raioLuz=exp(-abs(r-R)*(20.-9.*nuvem(vec2(cos(a),sin(a))*3.+uTempo)))*step(.01,uAbre);
   vec3 cor=ceu(q*.55)*dentro*(1.1+.7*uAbre)+uCor*(raioLuz*1.5+traco*1.7*(.6+.4*sin(uTempo*4.+a*3.))+exp(-max(f,0.)*17.)*uFenda*.8*(1.-uAbre))+vec3(1.4,1.6,1.9)*fenda*(1.-uAbre)+vec3(.7,.85,1.)*exp(-abs(r-R)*70.)*step(.01,uAbre);
   float cobre=max(dentro,fenda*.5);gl_FragColor=vec4(cor,1.);${saida}
   gl_FragColor=vec4(gl_FragColor.rgb*uForca*smoothstep(1.,.96,r),cobre*uForca);
  }`,4);portao.rotation.x=-Math.PI/2

 // ---------- cigarreira ----------
 // Prata gravada: estrela de cinco pontas em fio, no meio de arabescos.
 const gravura=tela(1024,(c,t)=>{
  c.save();c.scale(1,1.45);const h=t/1.45,m=t/2,n=h/2
  c.lineWidth=7
  for(let i=0;i<64;i++){const a=i*2.4,r=Math.sqrt(i/64)*t*.6,x=m+Math.cos(a)*r,y=n+Math.sin(a)*r;if(x<70||x>t-70||y<60||y>h-60)continue;c.globalAlpha=.8;c.beginPath();for(let k=0;k<22;k++){const q=k/21*7,z=44*(1-k/24);c.lineTo(x+Math.cos(q+i)*z,y+Math.sin(q+i)*z)}c.stroke()}
  c.globalAlpha=1;c.lineWidth=7;for(const d of [18,34,52]){c.lineWidth=d===34?3:7;c.strokeRect(d,d,t-2*d,h-2*d)}
  for(let i=0;i<46;i++){c.lineWidth=3;c.beginPath();c.arc(40+(t-80)*i/45,43,8,0,7);c.stroke();c.beginPath();c.arc(40+(t-80)*i/45,h-43,8,0,7);c.stroke()}
  const P=(i,r)=>[m-60+Math.cos(-Math.PI/2+i*VOLTA/5)*r,n+Math.sin(-Math.PI/2+i*VOLTA/5)*r]
  c.fillStyle='#000';c.beginPath();for(let i=0;i<10;i++)c.lineTo(...P(i/2,i%2?h*.19:h*.4));c.closePath();c.fill()
  c.lineWidth=30;c.lineJoin='miter';c.beginPath();for(let i=0;i<=5;i++)c.lineTo(...P(i*2,h*.37));c.stroke();c.lineWidth=9;c.beginPath();for(let i=0;i<=5;i++)c.lineTo(...P(i*2,h*.44));c.stroke()
  c.restore()
 })
 const uC={uGrava:u(gravura),uEstrela:u(0)},matC=solido({uniforms:uC,declara:'uniform sampler2D uGrava;uniform float uEstrela;',
  pinta:`if(vM>.5&&abs(vL.z)>.03){float g=texture2D(uGrava,vec2(vL.x/1.24+.5,vL.y/.84+.5)).r;C*=mix(1.,.24,g);E=vec3(1.5,1.,.35)*g*uEstrela*smoothstep(.62,.1,length(vL.xy+vec2(.07,0.)))*1.5;}`})
 const fundo=malha([[caixaRedonda(1.24,.84,.09,.04,6),ESTANHO,.8],[new T.BoxGeometry(1.1,.72,.02),[.3,.05,.04],0,move(0,0,.05)],
  ...Array.from({length:8},(_,i)=>[new T.CylinderGeometry(.045,.045,.66,14),(x,y)=>y<-.12?[.62,.36,.13]:[.86,.83,.76],0,move(-.42+i*.12,0,.075)]),[new T.BoxGeometry(1.12,.07,.03),PRATA,1,move(0,.06,.12)]],matC)
 const tampaC=malha([[caixaRedonda(1.24,.84,.07,.033,6),ESTANHO,.8,move(0,0,0)]],matC),dobra=new T.Group();tampaC.position.y=-.42;dobra.position.set(0,.42,.13);dobra.add(tampaC)
 const cigarreira=grupo(fundo,dobra);Object.assign(cigarreira,{u:matC.uniforms,abre(k){dobra.rotation.x=-2.3*k},estrela:uC.uEstrela})
 const cigarro=peca(junta([[new T.CylinderGeometry(.045,.045,.44,16),[.88,.85,.78],0,move(0,.11,0)],[new T.CylinderGeometry(.046,.046,.22,16),[.7,.42,.16],0,move(0,-.22,0)],[new T.CylinderGeometry(.036,.045,.05,14),[.12,.11,.1],0,move(0,.35,0)]]),22,
  {uniforms:{uBrasa:u(0)},declara:'uniform float uBrasa;',pinta:`E=vec3(4.,.95,.12)*uBrasa*smoothstep(.31,.36,vL.y)*(.5+.8*ruido(vL.xz*50.+uTempo*3.));`})

 // Fio: uma faixa larga que segue um caminho e olha sempre para a câmera. Fumaça ou luz.
 const NP=72,fPos=new Float32Array(NP*6),fK=new Float32Array(NP*4),fI=[];for(let i=0;i<NP;i++){fK.set([i/(NP-1),0,i/(NP-1),1],i*4);if(i<NP-1)fI.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const fios=[0,1].map(()=>{
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(fPos.slice(),3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);g.setAttribute('aK',new T.BufferAttribute(fK,2));g.setIndex(fI)
  const m=cria(g,{uAte:u(1),uDe:u(0),uLuz:u(0)},`attribute vec2 aK;varying vec2 vUv;void main(){vUv=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   `uniform float uAte,uDe,uLuz;${cabeca}void main(){
    float s=vUv.x,b=(vUv.y-.5)*2.,borda=smoothstep(uAte,uAte-.12,s)*smoothstep(uDe,uDe+.12,s);
    float w=nuvem(vec2(s*9.-uTempo*1.1,b*1.1+s*2.)),c1=.55*sin(s*17.-uTempo*2.+w*3.)*(.3+s),c2=.6*sin(s*11.+2.-uTempo*1.5+w*4.)*(.3+s);
    float fio=exp(-pow((b-c1)*(7.-3.*s),2.))+exp(-pow((b-c2)*(6.-3.*s),2.))*.8,veu=smoothstep(1.,.2,abs(b))*w*w*1.5;
    float f=(fio*(.35+w)+veu)*borda*smoothstep(1.,.75,abs(b));
    vec3 cor=mix(uCor*f,uCor*f*1.4+vec3(1.)*pow(fio*.62,3.)*borda*.5,uLuz);
    gl_FragColor=vec4(cor,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,clamp(f*.62,0.,.8)*(1.-uLuz)*uForca);}`,23)
  const a=V(),b=V(),t=V(),l=V()
  // caminho(k,p) escreve em p o ponto k do fio. largura(k) em unidades da mesa.
  m.segue=(caminho,largura,olho)=>{
   for(let i=0;i<NP;i++){const k=i/(NP-1);caminho(k,a);caminho(Math.min(1,k+.012),b);if(k>.985){caminho(k-.012,t);t.subVectors(a,t)}else t.subVectors(b,a);l.crossVectors(t,V().subVectors(olho,a)).normalize().multiplyScalar(largura(k)/2);pos.array.set([a.x-l.x,a.y-l.y,a.z-l.z,a.x+l.x,a.y+l.y,a.z+l.z],i*6)}
   pos.needsUpdate=true}
  return m
 })

 // ---------- manto esfarrapado ----------
 // Uma superfície em volta do corpo, em metros, com a frente aberta e o capuz. s: do alto (0) à barra (1). a: em volta.
 const NA=90,NS=70,mPos=[],mUv=[],mI=[]
 const interp=(t,l)=>{let i=1;while(i<l.length-1&&t>l[i][0])i++;const a=l[i-1],b=l[i],k=limita((t-a[0])/(b[0]-a[0])),q=k*k*(3-2*k);return a.slice(1).map((v,j)=>v+(b[j+1]-v)*q)}
 // s: [alto, meia largura, profundidade, centro em z, meia abertura da frente]
 const MANTO=[[0,1.735,.012,.012,-.02,.8],[.04,1.725,.075,.085,-.01,.95],[.1,1.685,.125,.15,.0,1.02],[.17,1.6,.15,.185,.01,1.0],[.25,1.49,.15,.19,.02,.9],[.32,1.4,.145,.165,.01,.66],[.37,1.36,.24,.17,-.01,.36],[.44,1.24,.33,.215,-.01,.24],[.62,.9,.37,.27,-.01,.26],[.82,.5,.43,.34,-.02,.36],[1,.14,.5,.42,-.03,.46]]
 for(let j=0;j<=NS;j++){const s=j/NS,[y,rx,rz,cz,vao]=interp(s,MANTO);for(let i=0;i<=NA;i++){
  const a=i/NA,th=vao+(VOLTA-2*vao)*a,f=limita((s-.36)*2.2),dobras=1+f*(.1*Math.sin(th*11+Math.sin(s*5)*1.2)+.05*Math.sin(th*23+s*4))+(s<.33?.05*Math.sin(s*42+Math.cos(th)*2):0),fr=1+f*.05
  mPos.push(Math.sin(th)*rx*dobras*fr,y+(s>.9?.02*Math.sin(th*7):0),cz+Math.cos(th)*rz*dobras*fr);mUv.push(a,s)
  if(i<NA&&j<NS){const q=j*(NA+1)+i;mI.push(q,q+NA+1,q+1,q+1,q+NA+1,q+NA+2)}}}
 const gM=new T.BufferGeometry();gM.setAttribute('position',new T.Float32BufferAttribute(mPos,3));gM.setAttribute('uv',new T.Float32BufferAttribute(mUv,2));gM.setIndex(mI);gM.computeVertexNormals()
 const uMt={uVento:u(0),uFarrapo:u(0),uSobe:u(0),uVeu:u(1),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra}
 const manto=new T.Mesh(gM,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTempo,uCor:u(new T.Color(1,.62,.08)),...uMt},
  vertexShader:`uniform float uTempo,uVento,uSobe;varying vec2 vUv;varying vec3 vN,vP,vL;void main(){vUv=uv;vec3 p=position;float s=smoothstep(.36,1.,uv.y),a=uv.x*6.2832;
   // O pano balança mais perto da barra.
   float o=sin(a*3.+uTempo*2.1-uv.y*4.)*.5+sin(a*7.-uTempo*3.3+uv.y*7.)*.3;vec3 fora=normalize(vec3(position.x,0.,position.z)+1e-4);p+=fora*o*s*(.02+.1*uVento);p.y+=s*uVento*(.1+.16*sin(a*2.+uTempo*5.))*uv.y;p.y+=uSobe*s*s*.5;p+=fora*uSobe*s*.35;
   vL=position;vN=normalize(mat3(modelMatrix)*(normal+fora*o*s*.5));vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform float uTempo,uFarrapo,uVeu,uPenumbra;uniform vec3 uCor;varying vec2 vUv;varying vec3 vN,vP,vL;${ruido}
  ${luzes}
  void main(){
   float a=vUv.x*6.2832,s=vUv.y,n=nuvem(vec2(a*3.2,s*9.)),fino=ruido(vec2(a*46.,s*5.)),borda=min(vUv.x,1.-vUv.x);
   // Barra rasgada em tiras, buracos e beirada desfiada.
   float barra=.8+.17*ruido(vec2(a*4.3,1.))+.09*ruido(vec2(a*17.,4.))-.03*fino;if(s>barra)discard;
   float furo=nuvem(vec2(a*2.3+9.,s*7.));if(furo>.8-.1*s&&s>.42)discard;
   if(borda<.012*ruido(vec2(s*60.,3.))+(s<.34?.012*fract(fino*7.):.0))discard;
   float q=nuvem(vec2(a*2.6,s*6.)+vL.z)*.75+.25*(1.-s),beira=0.;if(uFarrapo>0.){float c=uFarrapo*1.05;if(q<c)discard;beira=smoothstep(c+.09,c,q);}
   vec3 N=normalize(vN),W=normalize(cameraPosition-vP);bool dentro=!gl_FrontFacing;if(dentro)N=-N;
   if(dot(N,W)<0.)N=normalize(N+W*.6);
   float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),r=pow(max(1.-max(dot(N,W),0.),0.),2.5);
   // Remendos de tons diferentes, costurados.
   vec2 g=vec2(a*2.1+.35*sin(s*9.),s*7.);vec2 id=floor(g),f=fract(g);float t=sorte(id+3.),cost=smoothstep(.05,.0,min(min(f.x,1.-f.x),min(f.y,1.-f.y)))*step(.35,sorte(id+7.));
   vec3 pano=mix(vec3(.36,.13,.01),vec3(.95,.5,.04),n*1.15+t*.14-.12)*(.86+.2*t);pano*=1.-.35*cost;pano*=.72+.4*smoothstep(-.6,.8,sin(a*11.+sin(s*5.)*1.2));pano*=.78+.35*fino;pano=mix(pano,vec3(.12,.05,.01),smoothstep(.6,.74,furo)*.8+smoothstep(barra-.09,barra,s)*.55);
   float pelo=s<.35?smoothstep(.1,.0,borda):0.;pano=mix(pano,vec3(1.,.78,.32)*(.5+.8*ruido(vec2(s*130.,borda*80.))),pelo*.8);
   vec3 cor=pano*(.16+.95*d)*mix(1.,.55,uPenumbra)+pano*r*.5;if(dentro)cor=pano*vec3(.32,.16,.12)*(.3+.5*d);
   cor+=pano*min(clarao(vP),vec3(3.))*(dentro?.5:1.2)+uCor*(beira*beira*4.+r*.12);
   gl_FragColor=vec4(cor,1.);${saida}}`}));manto.frustumCulled=false;manto.renderOrder=22;manto.visible=false;cena.add(manto);manto.u=manto.material.uniforms

 // ---------- colete ----------
 // Um tronco oco e acolchoado, em metros. O decote e as cavas são recortados no desenho.
 const cPos=[],cUv=[],cI=[],CO=64,CS=40,COLETE=[[0,1.43,.165,.12,-.012],[.2,1.34,.192,.158,.0],[.45,1.2,.196,.19,.012],[.72,1.06,.18,.18,.012],[1,.93,.198,.18,.01]]
 for(let j=0;j<=CS;j++){const s=j/CS,[y,rx,rz,cz]=interp(s,COLETE);for(let i=0;i<=CO;i++){const th=i/CO*VOLTA,c=Math.cos(th),n=Math.sin(th),e=.82;cPos.push(Math.sign(n)*Math.abs(n)**e*rx,y-(c>0?.05*s*(1-Math.abs(n)):0),cz+Math.sign(c)*Math.abs(c)**e*rz);cUv.push(i/CO,s);if(i<CO&&j<CS){const q=j*(CO+1)+i;cI.push(q,q+CO+1,q+1,q+1,q+CO+1,q+CO+2)}}}
 const gV=new T.BufferGeometry();gV.setAttribute('position',new T.Float32BufferAttribute(cPos,3));gV.setAttribute('uv',new T.Float32BufferAttribute(cUv,2));gV.setIndex(cI);gV.computeVertexNormals()
 const colete=new T.Mesh(gV,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTempo,uVeste:u(1),uRasgo:u(0),uGolpe:u(0),uSome:u(0),uCor:u(new T.Color(.6,.75,1)),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra},
  vertexShader:`uniform float uGolpe;varying vec2 vUv;varying vec3 vN,vP,vL;void main(){vUv=uv;vL=position;vec3 p=position;float f=smoothstep(.0,.3,position.z)*exp(-pow((position.y-1.18)*7.,2.));p.z-=uGolpe*.05*f;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform float uTempo,uVeste,uRasgo,uSome,uPenumbra;uniform vec3 uCor;varying vec2 vUv;varying vec3 vN,vP,vL;${ruido}
  ${luzes}
  float garra(vec2 q,float i){q=mat2(.9,.43,-.43,.9)*q;q.x-=(i-1.)*.045;q.x+=q.y*q.y*.6;float c=.085-.012*abs(i-1.),l=.0085*(1.-pow(abs(q.y)/c,2.));float k=step(c-2.*c*uRasgo,q.y);return smoothstep(l,l*.35,abs(q.x)+(ruido(vec2(q.y*160.,i))-.5)*.004)*step(abs(q.y),c)*k;}
  void main(){
   float x=vL.x,y=vL.y;bool frente=vL.z>.0;
   // Decote em V, cavas dos braços e pontas na frente.
   float v=frente?(1.392-y)-(abs(x)<.075?(.075-abs(x))*2.1:0.):1.4-y;if(v<0.)discard;
   if(length(vec2(max(0.,.215-abs(x))*1.35,(y-1.335)*.92))<.098)discard;
   if(frente&&y<.93+abs(x)*.28-.02)discard;
   float n=nuvem(vL.xy*26.),borda=0.;if(uSome>0.||uVeste<1.){float q=n*.5+.5*(1.43-y)/.5,c=max(uSome*1.2,(1.-uVeste)*1.2);if(q<c-.1)discard;borda=smoothstep(c+.08,c-.1,q);}
   vec3 N=normalize(vN),W=normalize(cameraPosition-vP);bool dentro=!gl_FrontFacing;if(dentro)N=-N;
   // Bolsos com placas: a costura afunda e o meio estufa.
   vec2 g=vec2(x*15.+.5,(y-.93)*13.);vec2 f=fract(g)-.5;float cost=min(.5-abs(f.x),.5-abs(f.y)),sulco=smoothstep(.09,.0,cost),ponto=step(.5,fract((abs(f.x)>abs(f.y)?f.y:f.x)*9.))*smoothstep(.13,.1,cost)*smoothstep(.07,.1,cost);
   vec3 tx=normalize(cross(vec3(0.,1.,0.),N));N=normalize(N-tx*f.x*.55*smoothstep(.0,.2,cost)+vec3(0.,1.,0.)*f.y*-.45*smoothstep(.0,.2,cost));
   float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),r=pow(max(1.-max(dot(N,W),0.),0.),3.);
   vec3 pano=vec3(.36,.36,.43)*(.72+.45*n)*(.9+.12*ruido(vec2(x*900.,y*160.)));pano*=1.-.6*sulco;pano=mix(pano,vec3(.6,.6,.66),ponto*.6);
   if(frente){pano*=1.-.55*smoothstep(.005,.0,abs(x+.002));float b=length(vec2(x-.012,mod(y-.955,.077)-.0385));pano=mix(pano,vec3(.09,.09,.11),smoothstep(.0095,.008,b));}
   vec3 cor=pano*(.2+.95*d)*mix(1.,.6,uPenumbra)+pano*r*.6+vec3(.1)*pow(max(dot(reflect(-W,N),normalize(vec3(-.35,1.,.4))),0.),18.);
   if(dentro)cor=vec3(.05,.045,.05)*(.4+d);
   if(frente&&uRasgo>0.){vec2 q=vec2(x-.05,y-1.12);float m=max(max(garra(q,0.),garra(q,1.)),garra(q,2.)),h=max(max(garra(q*.72,0.),garra(q*.72,1.)),garra(q*.72,2.));cor=mix(cor,vec3(.75,.72,.68)*(.25+.7*d),h*.75);cor=mix(cor,vec3(.02,.02,.025)+vec3(.35,.38,.42)*pow(ruido(vec2(x*90.,y*30.)),2.),m);cor+=uCor*h*exp(-max(uRasgo-1.,0.)*3.)*1.6;}
   cor+=pano*min(clarao(vP),vec3(3.))*1.2+uCor*borda*borda*3.5;
   gl_FragColor=vec4(cor,1.);${saida}}`}));colete.frustumCulled=false;colete.renderOrder=22;colete.visible=false;colete.matrixAutoUpdate=true;cena.add(colete);colete.u=colete.material.uniforms

 // ---------- processo alquímico ----------
 // A panela de prata se parte em pedaços que sobem para a luz. Cada triângulo sabe o próprio centro.
 const LOUCA=[.46,.47,.52],torno=l=>new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),30),gP=junta([
  [torno([[0,.1],[.14,.1],[.3,.17],[.4,.32],[.41,.44],[.36,.56],[.31,.6],[.34,.63],[.33,.645],[.29,.62],[.28,.58],[.36,.44],[.35,.34],[.2,.18],[0,.16]]),LOUCA,.85],
  [torno([[0,.79],[.05,.78],[.055,.75],[.03,.72],[.1,.7],[.24,.66],[.31,.63],[.3,.62],[0,.66]]),LOUCA,.85],
  ...[0,1,2].map(i=>[new T.SphereGeometry(.07,10,8).scale(1,1.4,1),LOUCA,.85,move(Math.cos(i*2.094+.5)*.24,.08,Math.sin(i*2.094+.5)*.24)]),
  ...[-1,1].map(k=>[new T.TorusGeometry(.11,.024,8,20),LOUCA,.85,move(k*.45,.45,0,0,0,0,1,1.15,1)]),
  [new T.TorusGeometry(.402,.014,8,40),LOUCA,.85,move(0,.44,0,Math.PI/2)]])
 {const p=gP.attributes.position,c=new Float32Array(p.count*4);for(let i=0;i<p.count;i+=3){const s=Math.sin(i*12.9898)*43758.5,q=s-Math.floor(s);let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=p.getX(i+j)/3;y+=p.getY(i+j)/3;z+=p.getZ(i+j)/3}for(let j=0;j<3;j++)c.set([x,y,z,q],(i+j)*4)}gP.setAttribute('aCentro',new T.BufferAttribute(c,4))}
 const panela=peca(gP,22,{uniforms:{uQuebra:u(0)},vert:'attribute vec4 aCentro;uniform float uTempo,uQuebra;varying float vQ;',declara:'varying float vQ;',
  // Os pedaços se soltam de cima para baixo, giram em espiral e encolhem na luz.
  molda:`float at=clamp(uQuebra*2.1-(1.-aCentro.y/.8)*.6-aCentro.w*.5,0.,1.);vQ=at;if(at>0.){float g=at*at*(3.+5.*aCentro.w),c=cos(g*1.7),s=sin(g*1.7);vec3 q=(P-aCentro.xyz)*(1.-.35*at)*(1.-at*at*at);q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);float w=at*(2.5+3.*aCentro.w),R=1.+at*(1.2+aCentro.w)*(1.-at*.8);vec3 o=aCentro.xyz;o.xz=mat2(cos(w),sin(w),-sin(w),cos(w))*o.xz*R;o.y+=at*at*(1.5+1.2*aCentro.w);P=o+q;}`,
  pinta:`C*=.75+.4*nuvem(vL.xy*9.+vL.z*7.);E=vec3(.8,.4,1.1)*vQ*(1.-vQ)*.9+vec3(.9,.75,1.2)*vQ*vQ*.45;`})
 const cunho=tela(512,(c,t)=>{const m=t/2;c.lineWidth=12;c.beginPath();c.arc(m,m,t*.44,0,7);c.stroke();c.lineWidth=5;for(let i=0;i<60;i++){const a=i/60*VOLTA;c.beginPath();c.moveTo(m+Math.cos(a)*t*.41,m+Math.sin(a)*t*.41);c.lineTo(m+Math.cos(a)*t*.385,m+Math.sin(a)*t*.385);c.stroke()}c.fillStyle='#fff';c.font=`bold ${t*.62}px Georgia,serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('$',m,m+t*.03)})
 const geoMoeda=junta([[new T.CylinderGeometry(.5,.5,.075,48),OURO,.55],[new T.TorusGeometry(.48,.032,8,48),OURO,.7,move(0,.02,0,Math.PI/2)],[new T.TorusGeometry(.48,.032,8,48),OURO,.7,move(0,-.02,0,Math.PI/2)]])
 const moedas=Array.from({length:4},()=>peca(geoMoeda,22,{uniforms:{uCunho:u(cunho),uAcende:u(0)},declara:'uniform sampler2D uCunho;uniform float uAcende;',pinta:`if(abs(vL.y)>.03){vec2 q=vec2(vL.x,-vL.z*sign(vL.y));float c=texture2D(uCunho,q+.5).r,s=c-texture2D(uCunho,q+.5+vec2(.008,-.01)).r;C*=1.+s*.9-.35*(1.-c);E=vec3(1.4,.9,.3)*c*uAcende;}E+=vec3(.9,.6,1.4)*uAcende*.25;`}))

 const conjuntos=[pistola,derringer,chave,cigarreira,manto,colete]
 return {dados,pistola,derringer,chave,portao,cigarreira,cigarro,fios,manto,colete,panela,moedas,
  // Tudo escondido outra vez, para a mesa nunca guardar sobras.
  prontos:()=>conjuntos}
}
