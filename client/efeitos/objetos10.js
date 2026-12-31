// Apetrechos dos investigadores e objetos da Zoey.
// Apetrechos: a bancada em que a Zoey corta legumes, o copo e o pano da Agnes. Eles acompanham o clipe 'atrasada' de cada uma.
// Zoey: o encanto na lâmina, o traçado de açougue, as perdições em fatias, a luz e a sombra da cruz e o vitral.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {vertPlano} from './carta.js'
import {runa} from './ambiente.js'
import {junta,move} from './objetos.js'
import {limita,mistura,curva} from './movimento.js'
import {desenho,torno,tubo,redonda,dado} from './objetos4.js'
import {adornosDaDiana} from './objetos12.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const liso=(t,a,b)=>curva.suave(limita((t-a)/(b-a)))

// ---------- texturas pintadas na hora ----------
const pintura=(w,h,fn)=>{const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d');c.lineCap='round';fn(c,w,h);const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
// Tábuas: veios compridos, nós, junções e marcas de uso.
const madeira=(semente,[r,g,b],{tabuas=4,riscos=0,mancha=0}={})=>pintura(1024,512,(c,w,h)=>{
 const d=dado(semente),L=h/tabuas
 for(let i=0;i<tabuas;i++){
  const k=.84+.3*d();c.fillStyle=`rgb(${r*k},${g*k},${b*k})`;c.fillRect(0,i*L,w,L+1);c.save();c.beginPath();c.rect(0,i*L,w,L);c.clip()
  const no=d()*w,ny=i*L+L*(.25+.5*d())
  for(let j=0;j<70;j++){const y=i*L+d()*L,a=.05+.16*d(),e=d()<.75;c.strokeStyle=e?`rgba(38,18,6,${a})`:`rgba(255,214,150,${a*.6})`;c.lineWidth=.6+2.2*d();c.beginPath();for(let x=0;x<=w;x+=32){const p=Math.exp(-(((x-no)/90)**2)),q=y+Math.sin(x*.006+j)*3+(y<ny?-1:1)*p*13;x?c.lineTo(x,q):c.moveTo(x,q)}c.stroke()}
  if(d()<.7){const f=c.createRadialGradient(no,ny,1,no,ny,13);f.addColorStop(0,'rgba(30,12,4,.75)');f.addColorStop(1,'rgba(60,28,10,0)');c.fillStyle=f;c.beginPath();c.ellipse(no,ny,20,10,0,0,7);c.fill()}
  c.restore();c.strokeStyle='rgba(20,8,2,.6)';c.lineWidth=2.5;c.beginPath();c.moveTo(0,i*L);c.lineTo(w,i*L);c.stroke()
 }
 for(let i=0;i<riscos;i++){const x=w*(.2+.6*d()),y=h*(.1+.8*d()),a=Math.PI/2+(d()-.5)*.7,l=30+110*d();c.strokeStyle=`rgba(${d()<.5?'255,228,180':'50,24,8'},${.1+.28*d()})`;c.lineWidth=.8+1.1*d();c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
 for(let i=0;i<mancha;i++){const x=w*(.3+.4*d()),y=h*(.2+.6*d()),R=20+60*d(),f=c.createRadialGradient(x,y,2,x,y,R);f.addColorStop(0,'rgba(170,70,8,.20)');f.addColorStop(1,'rgba(170,70,8,0)');c.fillStyle=f;c.fillRect(x-R,y-R,R*2,R*2)}
})
// A casca (metade de cima) e o miolo (metade de baixo) de cada legume.
const LEGUMES={
 cenoura:{casca:['#cf5b12','#b0440a'],miolo:['#e8761c','#f3952f','#d9641a'],raio:s=>.0135+.0085*(s/.19)**.8},
 pepino:{casca:['#2f5c22','#17380f'],miolo:['#cfe0a4','#e2ecc2','#5f8f3a'],raio:s=>.0185+.003*Math.sin(Math.min(1,s/.17)*Math.PI*.8)},
 abobrinha:{casca:['#d9a81f','#b3860f'],miolo:['#f0e2a6','#f6edc4','#d9b63c'],raio:s=>.0165+.0055*(s/.19)}
}
const peleDe=nome=>pintura(512,512,(c,w,h)=>{
 const {casca,miolo}=LEGUMES[nome],d=dado(nome.length*7+3),m=h/2,f=c.createLinearGradient(0,0,w,0);f.addColorStop(0,casca[0]);f.addColorStop(.6,casca[0]);f.addColorStop(1,casca[1]);c.fillStyle=f;c.fillRect(0,0,w,m)
 if(nome==='cenoura')for(let i=0;i<60;i++){const x=d()*w,y=d()*m;c.strokeStyle=`rgba(90,30,4,${.15+.35*d()})`;c.lineWidth=.8+1.6*d();c.beginPath();c.moveTo(x,y);c.lineTo(x+(d()-.5)*4,y+10+34*d());c.stroke()}
 else for(let i=0;i<46;i++){const y=d()*m;c.strokeStyle=i%3?`rgba(12,34,6,${.12+.2*d()})`:`rgba(220,232,160,${.10+.16*d()})`;c.lineWidth=1+4*d();c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+6*(d()-.5),w*.6,y+6*(d()-.5),w,y);c.stroke()}
 const x=w/2,y=m+m/2,R=m/2;c.fillStyle=casca[1];c.fillRect(0,m,w,m);const g=c.createRadialGradient(x,y,0,x,y,R*.96);g.addColorStop(0,miolo[1]);g.addColorStop(.40,miolo[1]);g.addColorStop(.46,miolo[2]);g.addColorStop(.54,miolo[0]);g.addColorStop(.93,miolo[0]);g.addColorStop(1,miolo[2]);c.fillStyle=g;c.beginPath();c.arc(x,y,R*.97,0,7);c.fill()
 if(nome==='cenoura')for(let i=0;i<26;i++){const a=i/26*VOLTA+d()*.1;c.strokeStyle='rgba(255,190,90,.35)';c.lineWidth=1.5;c.beginPath();c.moveTo(x+Math.cos(a)*R*.42,y+Math.sin(a)*R*.42);c.lineTo(x+Math.cos(a)*R*(.6+.25*d()),y+Math.sin(a)*R*(.6+.25*d()));c.stroke()}
 else for(let i=0;i<21;i++){const a=i/21*VOLTA+d()*.15,r=R*(.32+.2*d());c.save();c.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);c.rotate(a);c.fillStyle='rgba(250,250,220,.9)';c.strokeStyle='rgba(150,160,90,.55)';c.beginPath();c.ellipse(0,0,11,4,0,0,7);c.fill();c.stroke();c.restore()}
})
// Um pedaço de legume entre s0 e s1, com o eixo em x. s cresce para o lado da mão esquerda.
function pedaco(raio,s0,s1,{lados=26,fim=false}={}){
 const pos=[],uv=[],idx=[],n=fim?14:s1-s0>.03?8:2,R=[]
 for(let i=0;i<=n;i++){const s=mistura(s0,s1,i/n),k=fim?Math.sqrt(Math.max(0,1-Math.max(0,(s-(s1-.014))/.014)**2)):1;R.push([s,raio(s)*Math.max(.12,k)])}
 for(const [s,r] of R)for(let j=0;j<=lados;j++){const a=j/lados*VOLTA,t=r*(1+.035*Math.sin(a*3+s*90)+.02*Math.sin(a*5-s*60));pos.push(s,Math.sin(a)*t,Math.cos(a)*t);uv.push(s/.19,.52+.46*j/lados)}
 const W=lados+1;for(let i=0;i<n;i++)for(let j=0;j<lados;j++){const a=i*W+j,b=a+W;idx.push(a,a+1,b,b,a+1,b+1)}
 for(const [q,sinal] of [[0,-1],[n,1]]){const [s,r]=R[q],c=pos.length/3;pos.push(s,0,0);uv.push(.25,.25);for(let j=0;j<=lados;j++){const a=j/lados*VOLTA,t=r*(1+.035*Math.sin(a*3+s*90)+.02*Math.sin(a*5-s*60));pos.push(s,Math.sin(a)*t,Math.cos(a)*t);uv.push(.25+.24*Math.cos(a),.25+.24*Math.sin(a))}for(let j=0;j<lados;j++)sinal>0?idx.push(c,c+j+2,c+j+1):idx.push(c,c+j+1,c+j+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}

// ---------- a bancada da Zoey ----------
// Os tempos abaixo são os do clipe: a lâmina toca a tábua em cada CORTE.
const TAB=.905,CORTES=Array.from({length:9},(_,i)=>.25+.30*i),CICLO=6.4,X0=-.069,Z0=.385,CX=i=>-.0557+.01018*i
function bancada(estudio,uni){
 const raiz=new T.Group(),d=dado(41),mat=(o,nome='')=>Object.assign(new T.MeshStandardMaterial({roughness:.62,metalness:0,...o}),{name:nome}),malha=(g,m,pai=raiz)=>{const x=new T.Mesh(g,m);pai.add(x);return x}
 const mesaT=madeira(5,[92,54,30],{tabuas:3}),tabuaT=madeira(17,[196,142,84],{tabuas:5,riscos:70,mancha:9}),mMesa=mat({map:mesaT,roughness:.94}),mTabua=mat({map:tabuaT,roughness:.92,color:0xe6e0d8}),mPerna=mat({color:0x5a331b,roughness:.88})
 const T0=TAB-.024,tampo=redonda(.98,.046,.47,.008,3);malha(tampo,mMesa).position.set(.06,T0-.023,.445)
 malha(redonda(.90,.07,.03,.004,2),mPerna).position.set(.06,T0-.08,.655);malha(redonda(.90,.07,.03,.004,2),mPerna).position.set(.06,T0-.08,.235);for(const s of [-1,1])malha(redonda(.03,.07,.40,.004,2),mPerna).position.set(.06+.43*s,T0-.08,.445)
 const perna=torno([[0,0],[.017,0],[.021,.02],[.017,.05],[.024,.09],[.028,.2],[.023,.34],[.026,.44],[.019,.47],[.030,.49],[.030,.52],[.021,.54],[.026,.58],[.026,.60]],20);for(const x of [-.37,.49])for(const z of [.255,.635]){const p=malha(perna,mPerna);p.position.set(x,0,z);p.scale.y=(T0-.11)/.6;malha(redonda(.052,.13,.052,.004,2),mPerna).position.set(x,T0-.105,z)}
 malha(redonda(.86,.018,.34,.003,2),mMesa).position.set(.06,.17,.445)
 // A tábua, com o cabo furado à direita dela.
 const t=new T.Shape(),A=.225,B=.135,q=.03;t.moveTo(-A+q,-B);t.lineTo(A-q,-B);t.quadraticCurveTo(A,-B,A,-B+q);t.lineTo(A,B-q);t.quadraticCurveTo(A,B,A-q,B);t.lineTo(-A+q,B);t.quadraticCurveTo(-A,B,-A,B-q);t.lineTo(-A,.045);t.quadraticCurveTo(-A-.02,.03,-A-.075,.028);t.quadraticCurveTo(-A-.105,0,-A-.075,-.028);t.quadraticCurveTo(-A-.02,-.03,-A,-.045);t.lineTo(-A,-B+q);t.quadraticCurveTo(-A,-B,-A+q,-B)
 const furo=new T.Path();furo.absarc(-A-.066,0,.012,0,VOLTA,true);t.holes.push(furo);const gT=new T.ExtrudeGeometry(t,{depth:.018,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:10}).rotateX(-Math.PI/2);{const p=gT.attributes.position,k=gT.attributes.uv;for(let i=0;i<p.count;i++)k.setXY(i,p.getX(i)*1.9+.5,p.getZ(i)*3.4+.5)}
 tabuaT.wrapS=tabuaT.wrapT=T.RepeatWrapping;malha(gT,mTabua).position.set(-.035,TAB-.021,.40)
 // Legumes: nove fatias, o que sobra na mão e os inteiros que esperam a vez.
 const nomes=Object.keys(LEGUMES),pelesL=Object.fromEntries(nomes.map(n=>[n,mat({map:peleDe(n),roughness:.62})])),folha=mat({color:0x3f7a22,roughness:.6,side:T.DoubleSide}),talos=mat({color:0x7fa33c,roughness:.6})
 const kits=nomes.map(nome=>{const {raio}=LEGUMES[nome],g=new T.Group(),m=pelesL[nome],s=i=>i<0?0:CX(i)-X0;raiz.add(g);const fatias=CORTES.map((_,i)=>{const a=s(i-1),b=s(i),x=pedaco(raio,a,b).translate(-(a+b)/2,0,0),o=malha(x,m,g);o.meio=X0+(a+b)/2;o.r=raio((a+b)/2);return o}),inteiros=CORTES.map((_,i)=>pedaco(raio,s(i-1),.19,{fim:true})).concat(pedaco(raio,s(8),.19,{fim:true})),resto=malha(inteiros[9],m,g);coroa(nome,resto);return {g,fatias,inteiros,resto,r:raio(.1)}})
 // A rama da cenoura ou o cabinho dos outros.
 function coroa(nome,pai,x=.186){
  if(nome!=='cenoura'){malha(torno([[0,0],[.006,0],[.0045,.012],[.0052,.02],[0,.021]],10).rotateZ(-Math.PI/2),talos,pai).position.x=x-.003;return}
  for(let i=0;i<5;i++){const a=i/5*VOLTA+.4,l=.035+.03*d();malha(tubo([[x-.002,0,0],[x+l*.5,.006*Math.sin(a)+.004,.008*Math.cos(a)],[x+l,.014*Math.sin(a)+.002,.022*Math.cos(a)]],.0019,8,5),talos,pai)}
 }
 const inteiro=(nome,p,giro)=>{const g=new T.Group();malha(pedaco(LEGUMES[nome].raio,0,.19,{fim:true}),pelesL[nome],g);coroa(nome,g);g.position.set(p[0],T0+p[1],p[2]);g.rotation.set(0,giro,0);raiz.add(g)}
 inteiro('cenoura',[.27,.020,.355],.18);inteiro('cenoura',[.285,.018,.405],-.10);inteiro('pepino',[.275,.022,.47],.06);inteiro('abobrinha',[.29,.050,.38],.3)
 // Cebola, alho e um maço de salsa.
 const cebola=pintura(256,128,(c,w,h)=>{c.fillStyle='#b9772f';c.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=d()*w;c.strokeStyle=`rgba(${d()<.5?'90,40,10':'236,180,96'},${.15+.3*d()})`;c.lineWidth=1+2*d();c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+6,h*.3,x-6,h*.7,x,h);c.stroke()}})
 malha(torno([[0,-.030],[.014,-.029],[.030,-.018],[.036,0],[.032,.016],[.018,.029],[.007,.036],[.004,.048],[0,.052]],28),mat({map:cebola,roughness:.36})).position.set(.40,T0+.030,.565)
 const alho=mat({color:0xe8dfd0,roughness:.5});for(let i=0;i<6;i++){const a=i/6*VOLTA,o=malha(new T.SphereGeometry(.0125,12,10),alho);o.scale.set(1,1.35,.8);o.position.set(.32+Math.cos(a)*.0105,T0+.015,.575+Math.sin(a)*.0105);o.rotation.y=-a}malha(torno([[0,0],[.008,0],[.003,.012],[.0035,.028],[0,.029]],10),alho).position.set(.32,T0+.024,.575)
 const fol=new T.InstancedMesh(new T.CircleGeometry(.0062,5),folha,150),mt=new T.Matrix4();for(let i=0;i<150;i++){const a=d()*VOLTA,r=.038*Math.sqrt(d()),x=-.31+Math.cos(a)*r*1.35,z=.575+Math.sin(a)*r;mt.compose(V(x,T0+.008+.030*d()*(1-r/.05),z),new T.Quaternion().setFromEuler(new T.Euler(-1.2+d()*1.5,d()*6,d()*2)),V(1,1,1).multiplyScalar(.8+.8*d()));fol.setMatrixAt(i,mt)}raiz.add(fol)
 for(let i=0;i<8;i++)malha(tubo([[-.30+.01*d(),T0+.008,.575],[-.25,T0+.007,.572+.02*(d()-.5)],[-.205+.02*d(),T0+.005,.565+.04*(d()-.5)]],.0016,8,5),talos)
 // O que já foi picado: um monte na ponta da tábua e uma tigela esmaltada.
 const monte=(m,n,cx,cy,cz,rx,rz,alt)=>{const g=pedaco(()=>.0165,-.0035,.0035,{lados:14}),o=new T.InstancedMesh(g,m,n);for(let i=0;i<n;i++){const a=d()*VOLTA,r=Math.sqrt(d());mt.compose(V(cx+Math.cos(a)*r*rx,cy+.004+alt*(1-r*r)*d(),cz+Math.sin(a)*r*rz),new T.Quaternion().setFromEuler(new T.Euler(d()*.8-.4,d()*6,Math.PI/2+(d()-.5)*1.5)),V(1,1,1).multiplyScalar(.75+.4*d()));o.setMatrixAt(i,mt)}raiz.add(o)}
 monte(pelesL.cenoura,13,-.205,TAB,.40,.034,.046,.026);monte(pelesL.pepino,9,-.205,TAB,.40,.034,.046,.030);monte(pelesL.abobrinha,8,-.205,TAB,.40,.034,.046,.030)
 const esmalte=mat({color:0xe9e6dc,roughness:.24,side:T.DoubleSide}),azul=mat({color:0x23406e,roughness:.28}),tig=[-.345,T0,.40]
 malha(torno([[0,.004],[.032,.004],[.034,0],[.037,.004],[.055,.022],[.070,.050],[.074,.062],[.071,.062],[.052,.026],[.033,.010],[0,.009]],40),esmalte).position.set(...tig);malha(new T.TorusGeometry(.0728,.0022,8,40).rotateX(Math.PI/2),azul).position.set(tig[0],tig[1]+.062,tig[2])
 monte(pelesL.cenoura,14,tig[0],T0+.03,tig[2],.043,.043,.020);monte(pelesL.pepino,12,tig[0],T0+.032,tig[2],.043,.043,.024);monte(pelesL.abobrinha,10,tig[0],T0+.032,tig[2],.043,.043,.024)
 estudio.vesteTudo(raiz,uni,()=>'')

 // A ponta dos dedos no clipe, para o legume acompanhar a mão que o busca.
 const dedos=(t,o)=>{const n=limita((t-CORTES[0])/(CORTES[8]-CORTES[0])),b=liso(t,4,4.5)*(1-liso(t,4.75,5.35)),lim=liso(t,2.85,3.2)*(1-liso(t,3.7,4.1)),n0=n*(1-liso(t,4.8,5.5))
  return o.set((-.030+.081*n0)*(1-b)+.285*b+.035*lim,.038*(1-b)+.030*b+.055*liso(t,4.75,5)*(1-liso(t,5.1,5.4))+.055*liso(t,3.9,4.1)*(1-liso(t,4.25,4.5))+.012*lim,.372*(1-b)+.345*b)}
 const a=V(),b=V(),fim=dedos(5.6,V()).clone(),deixa=dedos(3.75,V()).clone(),jeito=CORTES.map(()=>({x:d(),z:d()-.5,g:d(),y:d()}));let volta=-1,antes=9,vez=0
 return {raiz,passo(t){
  if(t<antes-1){volta++;vez=volta%kits.length}antes=t
  const novo=t>4.5?(vez+1)%kits.length:-1
  kits.forEach((k,i)=>{k.g.visible=i===vez&&t<5.95||i===novo;if(!k.g.visible)return
   const y=TAB+k.r*1.02
   if(i===novo){dedos(Math.min(t,5.6),a).sub(fim);a.multiplyScalar(1-liso(t,5.35,5.6));for(const f of k.fatias)f.visible=false;k.resto.geometry=k.inteiros[0];k.resto.scale.setScalar(1);k.resto.visible=true;k.resto.position.set(X0+a.x,y+a.y,Z0+a.z);return}
   // O que ainda não foi cortado é uma peça só, sem emendas.
   const feitos=CORTES.filter(c=>t>=c+.02).length;k.resto.geometry=k.inteiros[feitos]
   k.fatias.forEach((f,j)=>{
    const q=jeito[j],tc=CORTES[j]+.02,v=limita((t-tc)/.20),cai=v*v,solta=k.fatias.length-j
    // Cortada, a fatia tomba para o lado da lâmina e se apoia nas outras.
    let x=f.meio-(.013+.012*q.x)*curva.sai(v),yy=mistura(y,TAB+.0055+.004*q.y,cai),z=Z0+.022*q.z*v,g=(1.15+.42*q.g)*cai
    // No fim a faca deitada empurra tudo para o monte.
    const lam=t<3.05?9:t<3.3?mistura(.076,-.062,(t-3.05)/.25):mistura(-.062,-.166,limita((t-3.3)/.2)),lim=lam-.010-.045*q.x
    if(t>3&&lim<x){const e=limita((x-lim)/.12);x=Math.max(lim,-.215+.03*q.x);yy+=.016*q.y*e;z=mistura(z,.40+.05*q.z,e);g+=e*(q.g-.5)*1.1}
    f.visible=j<feitos&&t<5.9;f.scale.setScalar(1-liso(t,5.5,5.85)*.98);f.position.set(x,yy,z);f.rotation.set(q.z*1.2*v,q.z*.8*v,g)
   })
   // O toco volta para junto dos outros, na mão dela.
   if(t<3.75)a.set(0,0,0);else dedos(Math.min(t,4.42),a).sub(deixa);const some=liso(t,4.42,4.6);k.resto.visible=some<1;k.resto.position.set(X0+a.x,y+a.y-.012*some,Z0+a.z);k.resto.scale.setScalar(1-.9*some)
  })
  if(t<4.4)for(const k of kits)if(k.g.visible)k.resto.scale.setScalar(1)
 }}
}

// ---------- o copo e o pano da Agnes ----------
function copoDe(estudio,uni){
 // Taça de haste canelada, como a da carta. O pé fica na origem e a boca aponta para +Y.
 const perfil=[[0,.0],[.027,0],[.030,.0022],[.028,.004],[.012,.0075],[.0055,.013],[.0046,.030],[.0062,.036],[.0046,.042],[.0050,.058],[.0095,.068],[.0170,.080],[.0245,.100],[.0290,.124],[.0315,.150],[.0335,.172],[.0322,.1725],[.0300,.150],[.0275,.124],[.0230,.101],[.0155,.083],[0,.074]]
 const g=torno(perfil,72),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=y>.066&&y<.168?1-.075*Math.pow(Math.abs(Math.cos(a*6)),.7)*Math.sin((y-.066)/.102*Math.PI)**.6:1;p.setXYZ(i,x*k,y,z*k)}g.computeVertexNormals()
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uTempo:uni.uTempo,uDissolve:uni.uDissolve,uPenumbra:uni.uPenumbra,uBrilho:u(0)},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`varying vec3 vN,vP,vL;void main(){vL=position;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform float uTempo,uDissolve,uPenumbra,uBrilho;varying vec3 vN,vP,vL;${ruido}
  vec3 sala(vec3 r){float q=smoothstep(.02,.0,abs(r.x-.35*r.y));return vec3(.05,.055,.06)+vec3(2.6,2.3,1.9)*smoothstep(.80,.93,dot(r,normalize(vec3(-.45,.8,.55))))+vec3(1.1,1.5,1.9)*smoothstep(.72,.9,dot(r,normalize(vec3(-1.,.3,-.4))))+vec3(1.3,1.,.7)*smoothstep(.8,.95,dot(r,normalize(vec3(.9,.35,.45))));}
  void main(){if(uDissolve>.995||nuvem(vL.xy*60.+vL.z*40.)<uDissolve*1.05)discard;vec3 N=normalize(vN),W=normalize(cameraPosition-vP);float tras=step(dot(N,W),0.);if(tras>.5)N=-N;
   float f=pow(1.-max(dot(N,W),0.),2.4);vec3 R=reflect(-W,N),c=sala(R)*(.4+1.*f)*(1.-.45*tras);c+=vec3(.42,.5,.54)*f*.95;
   float faz=pow(max(1.-abs(fract(vL.y*9.-uTempo*.9)-.5)*2.,0.),14.)*smoothstep(.07,.1,vL.y);c+=vec3(1.,.95,.85)*faz*f*uBrilho*1.6;
   c*=mix(1.,.35,uPenumbra);gl_FragColor=vec4(c,1.);${saida}
   gl_FragColor.a=min(.09+.6*f,.7);}`}));m.renderOrder=8.6;m.frustumCulled=false;m.castShadow=false;return m
}
// Um pano de verdade: fios presos uns aos outros, que caem, dobram e batem na mão, no copo e no corpo.
function panoDe(estudio,uni,eco){
 const N=eco?13:18,L=.33,h=L/(N-1),M=N*N,P=new Float32Array(M*3),A=new Float32Array(M*3),g=new T.PlaneGeometry(1,1,N-1,N-1),meio=(N-1)/2
 const linho=pintura(512,512,(c,w,hh)=>{c.fillStyle='#cdc7ba';c.fillRect(0,0,w,hh);const d=dado(9);for(let i=0;i<w;i+=2){c.fillStyle=`rgba(${d()<.5?'150,136,110':'236,232,222'},${.05+.07*d()})`;c.fillRect(i,0,1,hh);c.fillRect(0,i,w,1)}
  for(let i=0;i<9;i++){const x=w*d(),y=hh*d(),R=30+50*d(),f=c.createRadialGradient(x,y,3,x,y,R);f.addColorStop(0,'rgba(120,130,128,.13)');f.addColorStop(1,'rgba(120,130,128,0)');c.fillStyle=f;c.fillRect(x-R,y-R,2*R,2*R)}
  c.strokeStyle='rgba(44,74,110,.85)';for(const [m,l] of [[34,9],[52,3]]){c.lineWidth=l;c.strokeRect(m,m,w-2*m,hh-2*m)}c.strokeStyle='rgba(150,138,112,.7)';c.lineWidth=3;c.setLineDash([7,5]);c.strokeRect(9,9,w-18,hh-18)})
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:linho,roughness:.92,side:T.DoubleSide}));m.material.shadowSide=T.DoubleSide;const raiz=new T.Group();raiz.add(m);estudio.vesteTudo(raiz,uni,()=>'')
 // Ligações: vizinhos, diagonais e um sim, outro não, que dão corpo à dobra.
 const liga=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*N+i;for(const [x,y,k] of [[1,0,1],[0,1,1],[1,1,.55],[-1,1,.55],[2,0,.16],[0,2,.16]]){const q=i+x,w=j+y;if(q>=0&&q<N&&w<N)liga.push([a,w*N+q,h*Math.hypot(x,y),k])}}
 const presos=[],voltas=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-meio)*h,y=(j-meio)*h;if(Math.hypot(x,y)<.030)presos.push([j*N+i,x,y]);if(Math.abs(x)<.050&&Math.abs(y)<.062)voltas.push([j*N+i,x,y])}
 let pronto=false,resto=0
 const o=V(),ex=V(),ey=V(),ez=V(),en=V(),et=V(),ec=V()
 return {raiz,zera(){pronto=false},
  // palma: {p,n,d}: centro, normal e rumo dos dedos. bolas: [[p,r]]. varas: [[a,b,r]].
  // bojo: {a,x,k}: ponto e eixo da taça e quanto o pano está enrolado nela. Ali o pano fica entre a mão e o vidro.
  passo(dt,palma,bolas,varas,bojo){
   ez.copy(palma.n);ey.copy(palma.d).addScaledVector(ez,-palma.d.dot(ez)).normalize();ex.crossVectors(ey,ez);o.copy(palma.p).addScaledVector(ez,.021)
   const ab=bojo?.k||0;let sx=1;if(ab>0){ec.copy(palma.p).sub(bojo.a);const l=ec.dot(bojo.x);en.copy(ec).addScaledVector(bojo.x,-l).normalize();ec.copy(bojo.a).addScaledVector(bojo.x,l);et.copy(ey).addScaledVector(bojo.x,-ey.dot(bojo.x)).addScaledVector(en,-ey.dot(en)).normalize();sx=Math.sign(ex.dot(bojo.x))||1}
   if(!pronto){pronto=true;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3,x=(i-meio)*h,y=(j-meio)*h;P[k]=A[k]=o.x+ex.x*x+ey.x*y;P[k+1]=A[k+1]=o.y+ex.y*x+ey.y*y;P[k+2]=A[k+2]=o.z+ex.z*x+ey.z*y}for(let q=0;q<50;q++)avanca(1/60)}
   resto=Math.min(resto+dt,.05);while(resto>=1/120){avanca(1/120);resto-=1/120}
   const p=g.attributes.position;for(let k=0;k<M;k++)p.setXYZ(k,P[k*3],P[k*3+1],P[k*3+2]);p.needsUpdate=true;g.computeVertexNormals()
   function avanca(s){
    const g2=-7.5*s*s,am=.985;for(let k=0;k<M*3;k+=3){for(let c=0;c<3;c++){const v=(P[k+c]-A[k+c])*am;A[k+c]=P[k+c];P[k+c]+=limita(v,-.02,.02)}P[k+1]+=g2}
    for(let it=0;it<(eco?4:6);it++){
     for(const [a,b,l,k] of liga){const i=a*3,j=b*3,x=P[j]-P[i],y=P[j+1]-P[i+1],z=P[j+2]-P[i+2],q=Math.sqrt(x*x+y*y+z*z)||1e-6,f=(q-l)/q*.5*k*(k<.3&&q>l?.2:1);P[i]+=x*f;P[i+1]+=y*f;P[i+2]+=z*f;P[j]-=x*f;P[j+1]-=y*f;P[j+2]-=z*f}
     for(const [a,x,y] of presos){const k=a*3;P[k]=o.x+ex.x*x+ey.x*y;P[k+1]=o.y+ex.y*x+ey.y*y;P[k+2]=o.z+ex.z*x+ey.z*y}
     if(ab>0)for(const [a,x,y] of voltas){const k=a*3,R=.0345,g=y/R,c=Math.cos(g)*R,q=Math.sin(g)*R,l=x*sx;P[k]=mistura(P[k],ec.x+bojo.x.x*l+en.x*c+et.x*q,ab);P[k+1]=mistura(P[k+1],ec.y+bojo.x.y*l+en.y*c+et.y*q,ab);P[k+2]=mistura(P[k+2],ec.z+bojo.x.z*l+en.z*c+et.z*q,ab)}
     if(it%2)for(let k=0;k<M*3;k+=3){
      for(const [c,r] of bolas){const x=P[k]-c.x,y=P[k+1]-c.y,z=P[k+2]-c.z,q=x*x+y*y+z*z;if(q<r*r){const f=r/(Math.sqrt(q)||1e-6);P[k]=c.x+x*f;P[k+1]=c.y+y*f;P[k+2]=c.z+z*f}}
      for(const [a,b,r] of varas){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=limita(((P[k]-a.x)*dx+(P[k+1]-a.y)*dy+(P[k+2]-a.z)*dz)/(dx*dx+dy*dy+dz*dz)),x=P[k]-a.x-dx*t,y=P[k+1]-a.y-dy*t,z=P[k+2]-a.z-dz*t,q=x*x+y*y+z*z;if(q<r*r){const f=r/(Math.sqrt(q)||1e-6),w=.6;P[k]+=x*(f-1);P[k+1]+=y*(f-1);P[k+2]+=z*(f-1);A[k]=mistura(A[k],P[k],1-w);A[k+1]=mistura(A[k+1],P[k+1],1-w);A[k+2]=mistura(A[k+2],P[k+2],1-w)}}
     }
    }
   }
  }}
}

// O cepo de açougueiro da defesa: um bloco de tacos de madeira, com cinta de ferro.
function cepoDe(estudio,uni){
 const raiz=new T.Group(),d=dado(77),topo=pintura(512,512,(c,w)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){const k=.8+.4*d(),a=x*64,b=y*64;c.fillStyle=`rgb(${150*k},${98*k},${54*k})`;c.fillRect(a,b,64,64);c.save();c.beginPath();c.rect(a,b,64,64);c.clip();const cx=a+64*d(),cy=b+64*d();for(let i=0;i<9;i++){c.strokeStyle=`rgba(56,26,8,${.12+.18*d()})`;c.lineWidth=1.4;c.beginPath();c.arc(cx,cy,6+i*8,0,7);c.stroke()}c.restore();c.strokeStyle='rgba(30,14,5,.55)';c.lineWidth=2;c.strokeRect(a,b,64,64)}
  for(let i=0;i<46;i++){const x=w*(.2+.6*d()),y=w*(.15+.7*d());c.strokeStyle=`rgba(${d()<.5?'255,226,180':'40,18,6'},${.15+.3*d()})`;c.lineWidth=1.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+(d()-.5)*30,y+50+80*d());c.stroke()}})
 const lado=new T.MeshStandardMaterial({map:madeira(31,[132,84,46],{tabuas:2}),roughness:.9}),cima=new T.MeshStandardMaterial({map:topo,roughness:.92}),ferro=new T.MeshStandardMaterial({color:0x3a3632,roughness:.6,metalness:.8})
 const b=new T.Mesh(new T.BoxGeometry(.36,.072,.32),[lado,lado,cima,lado,lado,lado]);b.position.y=.036;raiz.add(b);const c=new T.Mesh(new T.BoxGeometry(.366,.014,.326),ferro);c.position.y=.028;raiz.add(c);estudio.vesteTudo(raiz,uni,()=>'');return raiz
}

// Cuida dos apetrechos de todos: cria na primeira vez, mostra enquanto o clipe dura e recolhe depois.
const uniDe=c=>c.uni.uDissolve
export function criarApetrechos({estudio,compila=()=>{}}){
 const deles=new Map()
 // No espaço do osso do punho direito da Agnes: onde fica o pé do copo e para onde ele aponta.
 const COPO={p:V(.0417,.0856,.0342),x:V(-.4173,.0969,-.9036)}
 function monta(corpo){
  const arq=corpo.dados.arquivo,uni={...corpo.u,uDissolve:u(1),uForma:u(0),uCorQueima:u(new T.Color(1,.55,.16))},grupo=new T.Group();let passo
  if(arq==='zoey'){const b=bancada(estudio,uni);grupo.add(b.raiz);corpo.pose.add(grupo);passo=()=>b.passo(corpo.tempo)}
  else if(arq==='agnes'){
   const c=copoDe(estudio,uni),p=panoDe(estudio,uni,corpo.eco),O=corpo.osso,eD=O('wrist.R'),eE=O('wrist.L');c.position.copy(COPO.p);c.quaternion.setFromUnitVectors(V(0,1,0),COPO.x.clone().normalize());const suporte=new T.Group();suporte.add(c);eD.add(suporte);grupo.add(p.raiz);corpo.pose.add(grupo)
   const dedos=['finger1-2','finger1-3','finger2-2','finger2-3','finger3-2','finger3-3','finger4-2','finger4-3','finger5-2','finger5-3'].map(n=>O(n+'.L')).filter(Boolean),bolas=[[V(),.036],[V(),.030],...dedos.map(()=>[V(),.0135])],varas=[[V(),V(),.040],[V(),V(),.036],[V(),V(),.155],[V(),V(),.17]],q=new T.Quaternion(),qp=new T.Quaternion(),palma={p:V(),n:V(),d:V()},bojo={a:V(),x:V(),k:0}
   const aqui=(osso,v)=>corpo.pose.worldToLocal(osso.localToWorld(v));let solta=0
   passo=dt=>{
    if(!grupo.visible)return p.zera();qp.copy(corpo.pose.getWorldQuaternion(qp)).invert();q.copy(eE.getWorldQuaternion(q)).premultiply(qp)
    palma.p.copy(aqui(eE,V(0,.062,0)));palma.n.set(-.909,.023,-.417).applyQuaternion(q);palma.d.set(-.05,1,0).applyQuaternion(q);bolas[0][0].copy(aqui(eE,V(.004,.045,.0)));bolas[1][0].copy(aqui(eE,V(.002,.075,.004)));dedos.forEach((o,i)=>bolas[i+2][0].copy(aqui(o,V())))
    varas[0][0].copy(aqui(O('lowerarm01.L'),V()));varas[0][1].copy(aqui(eE,V()));varas[1][0].copy(aqui(eD,COPO.p.clone().addScaledVector(COPO.x,.085)));varas[1][1].copy(aqui(eD,COPO.p.clone().addScaledVector(COPO.x,.165)));varas[2][0].copy(aqui(O('quadril'),V(0,.05,0)));varas[2][1].copy(aqui(O('peito'),V(0,.08,0)));varas[3][0].copy(varas[2][0]).add(V(0,-.35,.02));varas[3][1].copy(varas[2][0])
    const t=corpo.tempo;bojo.a.copy(varas[1][0]);bojo.x.copy(varas[1][1]).sub(bojo.a).normalize();bojo.k=1-liso(t,3.40,3.62)+liso(t,6.72,6.95);p.passo(dt,palma,bolas,varas,bojo);c.material.uniforms.uBrilho.value=liso(t,4.1,4.6)*(1-liso(t,5.9,6.4));c.visible=grupo.visible
   }
   grupo.copo=c
  }else return null
  grupo.visible=false;if(grupo.copo)grupo.copo.visible=false;compila(grupo);if(grupo.copo)compila(grupo.copo)
  return {grupo,uni,passo,k:0}
 }
 const cepos=new Map(),dela=new Map()
 return {
  // O cepo da defesa. mostra(v): 0 some, 1 inteiro.
  cepo(corpo,p){
   let c=cepos.get(corpo);if(!c){const uni={...corpo.u,uDissolve:u(1),uForma:u(0),uCorQueima:u(new T.Color(1.6,.9,.3))};c={uni,raiz:cepoDe(estudio,uni)};c.raiz.visible=false;corpo.pose.add(c.raiz);cepos.set(corpo,c);compila(c.raiz)}
   c.raiz.position.copy(p);return {mostra(v){c.raiz.visible=v>.01;uniDe(c).value=1-v}}
  },
  // Uma vez por quadro, depois de o corpo se mexer.
  passo(corpo,dt){
   if(corpo?.dados.arquivo==='diana'){let a=dela.get(corpo);if(!a){if(!corpo.vivo)return;dela.set(corpo,a=adornosDaDiana(corpo,compila))}a.passo(dt);return}
   if(!corpo?.vivo)return
   const quer=corpo.clipe==='atrasada';if(corpo.dados.arquivo==='zoey')corpo.cruz(!quer&&!corpo.semCruz)
   if(!deles.has(corpo)){if(!quer)return;deles.set(corpo,monta(corpo))}
   const a=deles.get(corpo);if(!a)return
   a.k=limita(a.k+(quer?dt/.75:-dt/.45));a.grupo.visible=a.k>0;if(a.grupo.copo)a.grupo.copo.visible=a.k>0;a.uni.uDissolve.value=Math.max(1-curva.suave(a.k),corpo.u.uDissolve.value);if(quer)a.passo(dt);else if(!a.grupo.visible)a.passo(0)
  }
 }
}

// ---------- os objetos das cenas da Zoey ----------
export function criarObjetosZoey(cena,comum){
 const {uTempo}=comum,todos=[],plano=new T.PlaneGeometry(1,1),soma={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 const cria=(geo,uni,vert,frag,ordem=22,extra={})=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTempo,uForca:u(0),uCor:u(new T.Color(1,1,1)),...uni},vertexShader:vert,fragmentShader:frag,...soma,...extra}));m.frustumCulled=false;m.renderOrder=ordem;m.visible=false;m.u=m.material.uniforms;cena.add(m);todos.push(m);return m}
 const noChao=m=>{m.rotation.x=-Math.PI/2;return m}

 // O traçado de açougue: linhas tracejadas que separam os cortes, com números. Verde guarda a ordem do traço.
 const tracado=desenho(1024,1024,(c,w,h)=>{
  const linhas=[[[.5,.04],[.47,.2],[.52,.36],[.49,.54],[.51,.74],[.5,.97]],[[.07,.33],[.24,.29],[.38,.33],[.51,.35],[.66,.32],[.8,.27],[.94,.31]],[[.1,.62],[.25,.57],[.38,.6],[.5,.58],[.64,.62],[.78,.57],[.92,.6]],[[.24,.29],[.2,.42],[.25,.57]],[[.8,.27],[.83,.43],[.78,.57]],[[.29,.86],[.4,.8],[.5,.78],[.61,.8],[.72,.87]]]
  linhas.forEach((l,n)=>{const v=new T.CatmullRomCurve3(l.map(([x,y])=>V(x*w,y*h,0))),L=v.getLength(),N=Math.round(L/38);for(let i=0;i<N;i++){const a=v.getPoint(i/N),b=v.getPoint((i+.58)/N),k=Math.round(255*(n*.13+.3*i/N));c.strokeStyle=`rgb(255,${k},0)`;c.lineWidth=13;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}})
  c.textAlign='center';c.textBaseline='middle';c.font='700 74px "IM Fell English SC",Georgia,serif';[['I',.32,.17],['II',.68,.16],['III',.36,.46],['IV',.67,.45],['V',.35,.71],['VI',.66,.71]].forEach(([t,x,y],i)=>{c.fillStyle=`rgb(255,${Math.round(255*(.2+i*.11))},0)`;c.fillText(t,x*w,y*h)})
 })
 const cortes=cria(plano,{uMapa:u(tracado),uK:u(0),uAberto:u(0)},vertPlano,`uniform sampler2D uMapa;uniform float uK,uAberto;${cabeca}
 void main(){vec2 p=vUv;float lado=sign(p.x-.5);p.x-=lado*uAberto*.07*smoothstep(.0,.25,abs(p.x-.5)+.05);vec4 m=texture2D(uMapa,p),h=texture2D(uMapa,p,3.6);float k=step(m.g,uK*1.02)*step(.001,uK),kh=smoothstep(uK*1.1,uK*1.1-.12,h.g/max(h.r,.05)),ponta=exp(-abs(m.g-uK)*26.)*step(uK,.985);
  float t=m.r*k*(.8+.2*sin(uTempo*22.+p.y*30.))+h.r*kh*.42;vec2 q=abs(vUv-.5)*2.;float borda=smoothstep(1.,.8,max(q.x,q.y));gl_FragColor=vec4((uCor*t*1.7+vec3(1.,.9,.7)*m.r*ponta*2.4)*uForca*borda,0.);${saida}}`,24.2)

 // A perdição em rodelas: cinco fatias de uma ficha grossa, com a arte dela em cima e brasa no miolo.
 const NF=5,gFicha=(()=>{const partes=[],R=1,E=.16,n=22;for(let f=0;f<NF;f++){const a=-R+2*R*f/NF+.004,b=-R+2*R*(f+1)/NF-.004,s=new T.Shape(),p=[];for(let i=0;i<=n;i++){const x=mistura(a,b,i/n);p.push([x,Math.sqrt(Math.max(0,R*R-x*x))])}s.moveTo(p[0][0],-p[0][1]);for(const [x,y] of p)s.lineTo(x,y);for(const [x,y] of [...p].reverse())s.lineTo(x,-y);const g=new T.ExtrudeGeometry(s,{depth:E,bevelEnabled:false});const c=new Float32Array(g.attributes.position.count);c.fill(f);g.setAttribute('aFatia',new T.BufferAttribute(c,1));partes.push(g)}
  const total=partes.reduce((s,g)=>s+g.attributes.position.count,0),r=new T.BufferGeometry();for(const [k,t] of [['position',3],['normal',3],['aFatia',1]]){const a=new Float32Array(total*t);let o=0;for(const g of partes){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}r.setAttribute(k,new T.BufferAttribute(a,t))}return r})()
 const uArte=u(null),fichas=Array.from({length:4},()=>{const m=cria(gFicha,{uArte,uTemArte:u(0),uCorta:u(Array(NF).fill(0)),uEspalha:u(0),uSome:u(0),uAcende:u(0),uSem:u(0)},
  `attribute float aFatia;uniform float uCorta[${NF}],uEspalha,uTempo;varying vec3 vN,vP,vL;varying float vF;float so(float n){return fract(sin(n)*43758.5);}
  void main(){vF=aFatia;vL=position;vec3 p=position,N=normal;float cx=-1.+2.*(aFatia+.5)/${NF}.,k=uCorta[int(aFatia+.5)],s=so(aFatia*7.3+1.);
   // Cortada, a fatia se afasta e tomba para o lado.
   float a=k*(.95+.35*s),C=cos(a),S=sin(a);vec3 q=p-vec3(cx-.2,0.,0.);q=vec3(q.x*C-q.z*S,q.y,q.x*S+q.z*C);N=vec3(N.x*C-N.z*S,N.y,N.x*S+N.z*C);p=q+vec3(cx-.2+k*((aFatia-2.)*.16-.12),k*(s-.5)*.12,k*.10);
   p.x-=uEspalha*(2.2+1.6*s);p.y+=uEspalha*(so(aFatia*3.1)-.5)*1.3;p.z+=sin(min(uEspalha,1.)*3.14159)*(.7+.8*s);
   vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*N);gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform sampler2D uArte;uniform float uTemArte,uSome,uAcende,uTempo;uniform vec3 uCor;varying vec3 vN,vP,vL;varying float vF;${ruido}
  void main(){float n=nuvem(vL.xy*5.+vF*3.);if(n<uSome*1.08)discard;float beira=smoothstep(uSome*1.08+.12,uSome*1.08,n)*step(.001,uSome);vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;
   float topo=step(.155,vL.z),d=.35+.75*max(dot(N,normalize(vec3(-.35,1.,.55))),0.),r=length(vL.xy);vec3 base=mix(vec3(.05,.012,.012),vec3(.09,.02,.018),n);
   if(topo>.5&&uTemArte>.5){vec3 a=texture2D(uArte,vL.xy*.5+.5).rgb;base=a*a*1.1;}
   // O miolo exposto pelo corte arde.
   float dentro=step(r,.985)*(1.-topo)*step(.01,vL.z),fogo=dentro*(.35+.9*n);vec3 c=base*d+uCor*fogo*.9+uCor*uAcende*(.25*topo+.2)+uCor*beira*3.;
   gl_FragColor=vec4(c,1.);${saida}}`,22.4,{transparent:false,depthWrite:true,blending:T.NormalBlending,side:T.DoubleSide});return m})

 // A luz que sai da cruz: braços longos, halo e fagulhas finas em volta. Um plano virado para a câmera.
 const clarao=cria(plano,{uK:u(1),uGira:u(0)},vertPlano,`uniform float uK,uGira;${cabeca}
 float braco(vec2 p,float l,float g){return exp(-abs(p.y)*g)*smoothstep(l,0.,abs(p.x));}
 void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);p.y+=.08;float c=braco(p,.95*uK,30.)*.8+braco(p.yx,1.02*uK,30.)+braco(p,.5*uK,9.)*.35+braco(p.yx,.6*uK,9.)*.4;
  float raios=pow(nuvem(vec2(a*3.2+uGira,uTempo*.35)),3.)*exp(-r*2.6)*smoothstep(1.,.55,r)*2.6,halo=exp(-r*r*16.)*1.25+exp(-r*3.4)*.28*smoothstep(1.,.5,r);
  float s=c+raios*uK+halo;gl_FragColor=vec4((uCor*s+vec3(1.)*smoothstep(.75,1.9,s)*.8)*uForca*smoothstep(1.,.8,max(abs(vUv.x-.5),abs(vUv.y-.5))*2.),0.);${saida}}`,26)

 // O leque de luz no chão, com a sombra comprida da cruz no meio dele. Em v=0 está a cruz; em v=1, quem ela enfrenta.
 const sombra=noChao(cria(plano,{uK:u(1),uTreme:u(0)},vertPlano,`uniform float uK,uTreme;${cabeca}
 float cruz(vec2 q,float b){float v=smoothstep(b,-b,abs(q.x)-.055-.02*q.y)*smoothstep(-b,b,q.y+.02),h=smoothstep(b,-b,abs(q.y-.66)-.055)*smoothstep(b,-b,abs(q.x)-.30);
  float pontas=0.;for(int i=0;i<3;i++){vec2 o=i==0?vec2(0.,.985):vec2(i==1?-.315:.315,.66);pontas=max(pontas,smoothstep(b,-b,length((q-o)*vec2(1.,.9))-.075));}return max(max(v*step(q.y,1.),h),pontas);}
 void main(){vec2 q=vec2((vUv.x-.5)*2.,vUv.y);q.x+=uTreme*.02*sin(uTempo*31.+q.y*9.);float abre=.12+.95*q.y,l=smoothstep(abre,abre*.30,abs(q.x))*smoothstep(1.,.72,q.y)*smoothstep(uK*1.15,uK*1.15-.25,q.y)*smoothstep(0.,.05,q.y),n=nuvem(vec2(q.x/abre*3.,q.y*2.-uTempo*.25));
  float s=cruz(vec2(q.x*.86,q.y*1.06),.012+.05*q.y)*smoothstep(uK*1.1,uK*1.1-.12,q.y),beira=s*(1.-s)*4.,luz=l*(.5+.5*n)*(1.05-.45*q.y);
  vec3 c=uCor*luz*(1.-.96*s)*.95+vec3(1.,.42,.10)*beira*(.8+.5*n)*l;gl_FragColor=vec4(c*uForca,max(s*.86*l,0.)*uForca);${saida}}`,9.5));

 // A cruz marcada a fogo no alvo.
 const marca=cria(plano,{uK:u(0),uEsfria:u(0)},vertPlano,`uniform float uK,uEsfria;${cabeca}
 float cx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
 void main(){vec2 p=(vUv-.5)*2.3;p+=.018*(vec2(nuvem(p*7.),nuvem(p*7.+9.))-.5);float d=min(cx(p-vec2(0.,-.06),vec2(.075,.80)),cx(p-vec2(0.,.24),vec2(.54,.075)));for(int i=0;i<4;i++){vec2 o=i==0?vec2(0.,.80):i==1?vec2(0.,-.92):vec2(i==2?-.6:.6,.24);d=min(d,length(p-o)-.115);}
  float n=nuvem(p*6.+vec2(0.,-uTempo*.8)),m=smoothstep(.02,-.012,d),abre=smoothstep(uK*1.35,uK*1.35-.3,length(p)),fio=exp(-abs(d)*34.),halo=exp(-max(d,0.)*7.)*smoothstep(1.15,.8,max(abs(p.x),abs(p.y)));
  vec3 brasa=mix(vec3(1.9,.42,.06),vec3(3.,2.1,1.),smoothstep(.35,.8,n))*(1.-uEsfria)+vec3(.55,.05,.01)*uEsfria*n;vec3 c=(brasa*m*(.55+.7*n)+uCor*(fio*1.5+halo*.38)*(1.-.8*uEsfria))*abre;gl_FragColor=vec4(c*uForca,m*abre*.72*uForca);${saida}}`,24.4)

 // O vitral: a luz atravessa uma rosácea que não está ali e pinta o chão. No centro, a lâmina e a cruz de São Jorge; o dragão enrolado em volta.
 const rosacea=desenho(1024,1024,(c,w)=>{
  const m=w/2,cores=['#b01224','#153f9a','#d9961c','#1b7a4b','#7a1f78','#c8401a'],d=dado(23);c.save();c.translate(m,m);c.strokeStyle='#000'
  const petala=(r0,r1,n,larg,des,ini=0)=>{for(let i=0;i<n;i++){c.save();c.rotate(i/n*VOLTA+ini);const f=c.createRadialGradient(0,-(r0+r1)/2,4,0,-(r0+r1)/2,(r1-r0)*.7);f.addColorStop(0,'#fff6dc');f.addColorStop(.25,cores[(i+des)%6]);f.addColorStop(1,cores[(i+des)%6]);c.fillStyle=f;c.beginPath();c.moveTo(0,-r0);c.quadraticCurveTo(larg,-(r0*.55+r1*.45),larg*.8,-(r0*.2+r1*.8));c.quadraticCurveTo(larg*.5,-r1,0,-r1);c.quadraticCurveTo(-larg*.5,-r1,-larg*.8,-(r0*.2+r1*.8));c.quadraticCurveTo(-larg,-(r0*.55+r1*.45),0,-r0);c.fill();c.lineWidth=9;c.stroke();c.restore()}}
  // O fundo é todo de cacos, presos por chumbo.
  const fundo=['#0e2f7c','#123f96','#0b2460','#6b0f22','#174f8f','#8a5a12'];let aro=190;for(const [r1,n,g] of [[262,24,0],[330,36,.05],[410,36,.09],[494,48,0]]){for(let i=0;i<n;i++){const a=i/n*VOLTA+g,b=(i+1)/n*VOLTA+g+.004,k=.7+.6*d();c.globalAlpha=1;c.fillStyle=fundo[Math.floor(d()*d()*6)];c.beginPath();c.arc(0,0,r1,a,b);c.arc(0,0,aro,b,a,true);c.closePath();c.fill();c.globalAlpha=Math.min(1,.18*k);c.fillStyle='#fff';c.fill();c.globalAlpha=1;c.lineWidth=5;c.stroke()}aro=r1}
  petala(196,360,12,70,0);petala(330,492,24,48,2,Math.PI/24)
  for(let i=0;i<12;i++){c.save();c.rotate(i/12*VOLTA+Math.PI/12);c.fillStyle=cores[(i*5+1)%6];c.beginPath();c.arc(0,-318,17,0,7);c.fill();c.lineWidth=7;c.stroke();c.restore()}
  // Medalhão.
  c.fillStyle='#e9d9a6';c.beginPath();c.arc(0,0,190,0,7);c.fill();c.lineWidth=12;c.stroke();c.fillStyle='#0f2c66';c.beginPath();c.arc(0,0,172,0,7);c.fill();for(let i=0;i<34;i++){c.fillStyle=`rgba(${d()<.5?'70,120,220':'190,210,255'},.5)`;c.beginPath();c.arc((d()-.5)*300,(d()-.5)*300,2+3*d(),0,7);c.fill()}
  c.save();c.beginPath();c.arc(0,0,168,0,7);c.clip();c.strokeStyle='#1c8a52';c.lineWidth=30;c.beginPath();for(let i=0;i<=80;i++){const a=i/80*VOLTA*1.55+.7,r=150-i*.85;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke();c.strokeStyle='#8fe0a4';c.lineWidth=6;c.setLineDash([5,14]);c.stroke();c.setLineDash([]);c.restore()
  // A cabeça do dragão, a cruz e a lâmina voltada para baixo.
  c.fillStyle='#1c8a52';c.beginPath();c.moveTo(-58,52);c.quadraticCurveTo(-104,30,-112,74);c.lineTo(-86,72);c.lineTo(-108,92);c.quadraticCurveTo(-70,104,-44,78);c.fill();c.fillStyle='#ffd84a';c.beginPath();c.arc(-80,56,6,0,7);c.fill()
  c.fillStyle='#fff7e2';c.fillRect(-14,-140,28,120);c.fillRect(-52,-104,104,26);for(const [x,y] of [[0,-146],[-58,-91],[58,-91]]){c.beginPath();c.arc(x,y,17,0,7);c.fill()}
  c.fillStyle='#dfe9ff';c.beginPath();c.moveTo(-14,-18);c.lineTo(14,-18);c.quadraticCurveTo(34,70,0,142);c.lineTo(-12,96);c.closePath();c.fill();c.strokeStyle='#000';c.lineWidth=5;c.stroke()
  c.restore();c.strokeStyle='#000';c.lineWidth=16;c.beginPath();c.arc(m,m,500,0,7);c.stroke();c.lineWidth=7;for(const r of [196,330]){c.beginPath();c.arc(m,m,r,0,7);c.stroke()}
 });rosacea.colorSpace=T.SRGBColorSpace
 const vitral=noChao(cria(plano,{uMapa:u(rosacea),uAbre:u(0),uGira:u(0)},vertPlano,`uniform sampler2D uMapa;uniform float uAbre,uGira;${cabeca}
 void main(){vec2 p=(vUv-.5)*2.;float r=length(p),C=cos(uGira),S=sin(uGira);p=mat2(C,S,-S,C)*p;vec2 o=.010*(vec2(nuvem(p*5.+uTempo*.12),nuvem(p*5.+7.-uTempo*.1))-.5);vec3 c=texture2D(uMapa,p*.5+.5+o,.6).rgb+.45*texture2D(uMapa,p*.5+.5+o,4.).rgb;
  float raio=smoothstep(uAbre*1.12,uAbre*1.12-.14,r),feixe=.72+.4*nuvem(vec2(atan(p.y,p.x)*3.,uTempo*.22)),beira=exp(-abs(r-uAbre*1.05)*22.)*step(uAbre,.98);gl_FragColor=vec4((c*c*1.9*feixe*raio+uCor*beira*.8)*uForca*smoothstep(1.,.96,r),0.);${saida}}`,9.4))

 // Um feixe que desce do alto, com poeira e barras de luz que andam devagar.
 const feixe=cria(new T.CylinderGeometry(.42,1,1,48,1,true).translate(0,.5,0),{uAlto:u(1),uDesce:u(1)},`varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,`uniform float uAlto,uDesce;varying vec3 vN,vP;${cabeca}
 void main(){vec3 W=normalize(cameraPosition-vP);float f=pow(abs(dot(normalize(vN),W)),3.2),y=vUv.y,a=vUv.x*40.,n=nuvem(vec2(a*.35+uTempo*.07,y*.5)),b=pow(nuvem(vec2(a+uTempo*.16,.3)),2.)*1.7;
  float ate=smoothstep(1.-uDesce*1.15,1.-uDesce*1.15+.15,y),g=f*(.25+.55*n+b)*smoothstep(0.,.16,y)*smoothstep(1.,.55,y)*ate;gl_FragColor=vec4((uCor*g+vec3(1.)*g*g*.35)*uForca*.6,0.);${saida}}`,25,{side:T.DoubleSide})

 // Fumaça de fantasma em volta da lâmina. O eixo do plano segue o aço, do cabo (v=0) à ponta (v=1).
 const bafos=Array.from({length:3},()=>cria(plano,{uSobe:u(1),uRosto:u(0)},vertPlano,`uniform float uSobe,uRosto;${cabeca}
 void main(){vec2 p=vec2((vUv.x-.5)*2.,vUv.y);vec2 q=vec2(p.x*1.4,p.y*2.6-uTempo*.55*uSobe);q+=1.4*(vec2(nuvem(q*1.3+3.),nuvem(q*1.3+11.-uTempo*.2))-.5);float n=nuvem(q),fio=pow(max(1.-abs(n*2.-1.),0.),5.),m=smoothstep(1.,.2,abs(p.x)/(.35+.5*p.y)+.9*(n-.5))*smoothstep(0.,.14,p.y)*smoothstep(1.,.45,p.y+.5*(n-.5)+.3*p.x*p.x)*smoothstep(1.,.86,abs(p.x))*smoothstep(1.,.9,p.y);
  vec2 r=vec2(p.x,(p.y-.6)*1.7);float cova=min(length((vec2(abs(r.x),r.y)-vec2(.17,.09))*vec2(1.,.8))-.085,length((r-vec2(0.,-.24))*vec2(1.5,.9))-.11),testa=smoothstep(.5,.2,length(r*vec2(1.05,.85)));
  float s=(fio*1.25+n*n*.55)*m;s=mix(s,(s*.6+.5*testa*n)*smoothstep(-.02,.06,cova),uRosto);gl_FragColor=vec4((uCor*s+vec3(.5,1.,.85)*s*s*.5)*uForca,s*.16*uForca);${saida}}`,23.5,{side:T.DoubleSide}))

 // ---------- o encanto preso ao aço ----------
 // Uma segunda pele só da lâmina: runas do cabo à ponta e fumaça presa dentro do metal.
 const sinais=desenho(256,2048,(c,w,h)=>{c.strokeStyle='#f00';c.lineWidth=13;for(let i=0;i<10;i++)runa(c,w*.5,h*(.94-i*.088),66-i*3.4,Math.PI,i*5.3+1)})
 const encantos=new Map(),PE=V(-.61202636,1.29393274,-.012)
 function encanto(corpo){
  if(encantos.has(corpo))return encantos.get(corpo)
  let faca=null;corpo.raiz.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='faca')faca=o});if(!faca)return null
  const U={uTempo,uForca:u(0),uK:u(1),uFumo:u(1),uSinais:u(sinais),uCor:u(new T.Color(.10,1.15,.72)),uPe:u(PE),uPulsa:u(0)}
  const m=new T.SkinnedMesh(faca.geometry,new T.ShaderMaterial({uniforms:U,...soma,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   vertexShader:`uniform vec3 uPe;varying vec3 vN,vP,vL;varying float vF;
   #include <common>
   #include <skinning_pars_vertex>
   void main(){vL=position-uPe;vF=normal.z;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D uSinais;uniform float uTempo,uForca,uK,uFumo,uPulsa;uniform vec3 uCor;varying vec3 vN,vP,vL;varying float vF;${ruido}
   void main(){if(vL.y<.070)discard;float t=(vL.y-.070)/.220,larg=mix(.0245,.012,smoothstep(.45,1.,t)),x=(vL.x-mix(.012,-.001,smoothstep(.4,1.,t)))/(larg*2.);
    float lado=vF<0.?-1.:1.,face=smoothstep(.55,.85,abs(vF)),v=clamp(t,0.,1.);vec2 q=vec2(x*lado+.5,v);float dentro=step(abs(x),.5),s=texture2D(uSinais,q).r*dentro,h=texture2D(uSinais,q,3.6).r*dentro,k=smoothstep(uK*1.12,uK*1.12-.09,v)*step(.001,uK),beira=exp(-abs(v-uK*1.12+.03)*26.)*step(uK,.99)*step(.001,uK);
    vec2 w=vL.xy*vec2(46.,24.)+vec2(0.,-uTempo*.30);w+=1.6*(vec2(nuvem(w*.8+3.),nuvem(w*.8+8.))-.5);float n=nuvem(w),fio=pow(max(1.-abs(n*2.-1.),0.),4.);
    float f=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))),2.),pulso=.86+.14*sin(uTempo*3.+v*12.)+uPulsa*.9;
    vec3 c=uCor*((s*1.9+h*.75)*k*face+(.16+.42*fio+.3*n*n)*uFumo*k+f*.55*k)*pulso+vec3(.7,1.5,1.2)*(s*k*face*.5+beira*.9);gl_FragColor=vec4(c*uForca,0.);${saida}}`}))
  m.bind(faca.skeleton,faca.bindMatrix);m.frustumCulled=false;m.renderOrder=22.2;m.visible=false;faca.parent.add(m)
  const e={u:U,malha:m,forca(v){U.uForca.value=v;m.visible=v>.004&&faca.visible}};encantos.set(corpo,e);return e
 }

 return {cortes,fichas,clarao,sombra,marca,vitral,feixe,bafos,encanto,NF,
  arte(t){uArte.value=t;for(const f of fichas)f.u.uTemArte.value=t?1:0},
  prontos:()=>[...todos,...[...encantos.values()].map(e=>e.malha)]}
}
