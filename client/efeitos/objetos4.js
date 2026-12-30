// Objetos do último lote: livros, página, pergaminho, muralha de escrita, medalhas, lata, pé de coelho, casaco, cantil, lupa, estojo, faixa, livro de armar, estátua, microfone e outros.
import * as T from 'three'
import {ruido,saida} from './glsl.js'
import {runa} from './ambiente.js'
import {junta,move} from './objetos.js'
import {limita,mistura} from './movimento.js'

const u=v=>({value:v}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),VOLTA=Math.PI*2
const PRATA=[.78,.8,.84],OURO=[.95,.66,.26],LATAO=[.8,.52,.2],PAPEL=[.66,.53,.33],PRETO=[.012,.012,.014]
// Sorteio fixo, para os desenhos saírem iguais em toda máquina.
const dado=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

// Um desenho em tela. Vermelho: tinta. Verde: traço que acende. Azul: em que momento o traço aparece.
function desenho(w,h,fn,fundo='#000'){
 const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d');c.fillStyle=fundo;c.fillRect(0,0,w,h);c.lineCap=c.lineJoin='round';fn(c,w,h)
 const t=new T.CanvasTexture(el);t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.c=c;return t
}
// Letra corrida inventada, em linhas.
function escrita(c,r,x,y,w,linhas,alt,{cor='#f00',grossa=2}={}){
 c.strokeStyle=cor;c.lineWidth=grossa
 for(let l=0;l<linhas;l++){
  let px=x+(l%5===0?alt:0);const fim=x+w-(r()<.25?w*r()*.4:0),b=y+l*alt
  while(px<fim){
   const n=2+Math.floor(r()*6);c.beginPath();c.moveTo(px,b)
   for(let i=0;i<n&&px<fim;i++){const s=alt*(.17+.12*r()),a=r()<.22?-alt*.62:r()<.16?alt*.35:-alt*(.2+.14*r());c.quadraticCurveTo(px+s*.2,b+a,px+s*.62,b+a*.35);c.quadraticCurveTo(px+s*.75,b+alt*.06,px+s,b-alt*.03*r());px+=s}
   c.stroke();px+=alt*(.22+.15*r())
  }
 }
}
function estrela(c,x,y,r,n,p,ini=-Math.PI/2){c.beginPath();for(let i=0;i<=n;i++){const a=ini+i*p*VOLTA/n;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.stroke()}
const circulo=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
function selo(c,x,y,r,r1,cor){
 c.strokeStyle=cor;c.lineWidth=r*.022;for(const k of [1,.93,.68,.63])circulo(c,x,y,r*k);estrela(c,x,y,r*.63,5,2);c.lineWidth=r*.012;estrela(c,x,y,r*.93,7,3);circulo(c,x,y,r*.2)
 c.lineWidth=r*.02;for(let i=0;i<16;i++){const a=i/16*VOLTA;runa(c,x+Math.cos(a)*r*.805,y+Math.sin(a)*r*.805,r*.055,a+Math.PI/2,i*r1+2)}
}
// Um caminho pintado aos poucos: o azul guarda a ordem de cada pedaço.
function aosPoucos(c,pts,larg,k0,k1){for(let i=0;i<pts.length-1;i++){const k=Math.round(255*mistura(k0,k1,i/(pts.length-1)));c.strokeStyle=`rgb(255,255,${k})`;c.lineWidth=typeof larg==='function'?larg(i/(pts.length-1)):larg;c.beginPath();c.moveTo(...pts[i]);c.lineTo(...pts[i+1]);c.stroke()}}

// Superfície a partir de uma função (s,t) -> [x,y,z].
function pele(fn,ns,nt,cor,metal=0){
 const g=new T.PlaneGeometry(1,1,ns,nt),p=g.attributes.position,q=g.attributes.uv
 for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(q.getX(i),1-q.getY(i)))
 g.computeVertexNormals();return [g,cor,metal]
}
const interp=(t,l)=>{let i=1;while(i<l.length-1&&t>l[i][0])i++;const a=l[i-1],b=l[i],k=limita((t-a[0])/(b[0]-a[0])),q=k*k*(3-2*k);return a.slice(1).map((v,j)=>v+(b[j+1]-v)*q)}
const torno=(l,n=36)=>new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),n)
const tubo=(pts,r,n=40,m=8)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,m)
function redonda(x,y,z,r,n=5){
 const g=new T.BoxGeometry(x,y,z,n,n,n),p=g.attributes.position,q=g.attributes.normal,m=V(x/2-r,y/2-r,z/2-r),a=V(),b=V()
 for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);b.copy(a).clamp(m.clone().negate(),m);a.sub(b).normalize();q.setXYZ(i,a.x,a.y,a.z);b.addScaledVector(a,r);p.setXYZ(i,b.x,b.y,b.z)}
 return g
}

// Estas ferramentas também servem aos objetos de objetos8.js.
export {desenho,escrita,estrela,circulo,selo,pele,interp,torno,tubo,redonda,dado}
export async function criarObjetos4(cena,comum,oficina){
 const {uTempo}=comum,{cria,solido,peca}=oficina,plano=new T.PlaneGeometry(1,1),conjuntos=[]
 const grupo=(...filhos)=>{const g=new T.Group();g.visible=false;g.add(...filhos);cena.add(g);conjuntos.push(g);return g}
 const malha=(g,mat)=>{const m=new T.Mesh(Array.isArray(g)?junta(g):g,mat);m.frustumCulled=false;m.renderOrder=22;return m}
 const cabeca=`uniform float uTempo,uForca;uniform vec3 uCor;varying vec2 vUv;${ruido}`
 // Papel com coordenada própria: vQ percorre o desenho.
 const COM_UV={vert:'attribute vec2 aUv;varying vec2 vQ;',declara:'varying vec2 vQ;'}
 const comUv=(g,cor)=>{const n=g.index?g.toNonIndexed():g,k=n.attributes.position.count,c=new Float32Array(k*3);for(let i=0;i<k;i++)c.set(cor,i*3);n.setAttribute('aCor',new T.BufferAttribute(c,3));n.setAttribute('aMetal',new T.BufferAttribute(new Float32Array(k),1));n.setAttribute('aUv',n.attributes.uv);return n}

 // ---------- livros ----------
 // Aberto, o livro fica no plano XY, virado para +Z, com a lombada em Y. Cada metade gira na lombada.
 const L=1,A=1.36,alturaPag=x=>.03+.1*Math.sin(Math.min(1,x/.3)*Math.PI/2)-.035*Math.max(0,x-.3)
 const r1=dado(11),r2=dado(29),r3=dado(47)
 const dupla=fn=>desenho(2048,1400,fn)
 const paginas={
  tomo:dupla((c,w,h)=>{
   for(const x of [90,1120]){escrita(c,r1,x,150,840,x<999?22:9,52,{grossa:3});}
   selo(c,1540,930,330,1.7,'#ff0');c.strokeStyle='#ff0';c.lineWidth=4
   for(let i=0;i<9;i++)runa(c,150+i*98,86,28,0,i*2.3+1)
   for(let i=0;i<5;i++){runa(c,1070,680+i*120,26,0,i*3.1+4);runa(c,2000,680+i*120,26,0,i*1.7+7)}
  }),
  // Linhas que se enroscam, como na ilustração.
  escritura:dupla((c,w,h)=>{
   escrita(c,r2,100,140,800,8,46,{grossa:2.5})
   for(let k=0;k<26;k++){const pts=[],e=k<8?520:1530,x0=e+(r2()-.5)*700,y0=(k<8?950:700)+(r2()-.5)*(k<8?500:900),f=1+r2()*3,g=2+r2()*3,R=90+r2()*230,fa=r2()*7;for(let i=0;i<=90;i++){const s=i/90*VOLTA*(.7+r2()*.002);pts.push([limita((x0+Math.cos(s*f+fa)*R*(1+.3*Math.sin(s*2)))/2048)*2048,limita((y0+Math.sin(s*g*.6+fa)*R*.8)/1400)*1400])}
    aosPoucos(c,pts,i=>3+4*Math.sin(i*Math.PI),k/40,k/40+.4)}
  }),
  contos:dupla((c,w,h)=>{
   c.fillStyle='#f00';c.textAlign='center';c.font='italic bold 92px Georgia,serif';c.fillText('Era uma vez',512,190);escrita(c,r3,120,330,790,17,54,{grossa:3});escrita(c,r3,1140,1010,790,6,54,{grossa:3})
   c.strokeStyle='#f00';c.lineWidth=6;c.strokeRect(1140,90,790,840);c.lineWidth=3;c.strokeRect(1158,108,754,804)
   for(let i=0;i<14;i++){const x=1190+i*54,q=300+r3()*330;c.beginPath();c.moveTo(x,900);c.lineTo(x+8,900-q);c.stroke();for(let j=0;j<7;j++){c.beginPath();c.moveTo(x+8,900-q+j*40);c.lineTo(x-14-j*4,900-q+j*40+30);c.moveTo(x+8,900-q+j*40);c.lineTo(x+28+j*4,900-q+j*40+30);c.stroke()}}
   c.fillStyle='#ff0';c.beginPath();c.arc(1560,300,74,0,7);c.fill()
  })}
 const capas={
  tomo:desenho(700,960,(c,w,h)=>{c.strokeStyle='#fff';c.lineWidth=10;c.strokeRect(50,50,w-100,h-100);c.lineWidth=4;c.strokeRect(74,74,w-148,h-148);selo(c,w/2,h/2,220,2.1,'#fff')}),
  escritura:desenho(700,960,(c,w,h)=>{const r=dado(5);c.strokeStyle='#fff';c.lineWidth=7;for(let k=0;k<9;k++){c.beginPath();for(let i=0;i<80;i++){const s=i/79*VOLTA;c.lineTo(w/2+Math.cos(s+k*.7)*(60+k*26)*(1+.25*Math.sin(s*3+k)),h/2+Math.sin(s*(1+k%2)+k)*(80+k*32))}c.stroke()}}),
  contos:desenho(700,960,(c,w,h)=>{c.strokeStyle=c.fillStyle='#fff';c.lineWidth=9;c.strokeRect(46,46,w-92,h-92);c.lineWidth=4;c.strokeRect(66,66,w-132,h-132);c.textAlign='center';c.font='italic bold 128px Georgia,serif';c.fillText('Contos',w/2,250);c.font='italic 74px Georgia,serif';c.fillText('de Fadas',w/2,345);c.font='italic bold 84px Georgia,serif';c.fillText('Grimm',w/2,820);c.lineWidth=7;circulo(c,w/2,560,120);estrela(c,w/2,560,112,8,3)})
 }
 const uCapa={uCapa:u(new T.Color(.3,.15,.06)),uCapaTex:u(capas.tomo),uAcende:u(0)}
 const matCapa=solido({...COM_UV,uniforms:uCapa,declara:COM_UV.declara+'uniform vec3 uCapa;uniform sampler2D uCapaTex;uniform float uAcende;',molda:'vQ=aUv;',
  pinta:`C*=uCapa*(.65+.7*nuvem(vL.xy*7.));if(vL.z<-.03){float g=texture2D(uCapaTex,vQ).r;C=mix(C,vec3(.95,.66,.26),g*.9);M=g*.8;E=vec3(1.2,.8,.3)*g*uAcende*.7;}`})
 const uPag={uPag:u(paginas.tomo),uTinta:u(1),uAcende:u(0),uLuz:u(new T.Color(1.4,.95,.35)),uOrdem:u(9)}
 const matPag=solido({...COM_UV,uniforms:uPag,declara:COM_UV.declara+'uniform sampler2D uPag;uniform float uTinta,uAcende,uOrdem;uniform vec3 uLuz;',molda:'vQ=aUv;',
  pinta:`vec3 t=texture2D(uPag,vQ).rgb;float ordem=t.b/max(t.r,.05),fio=t.g,tinta=max(t.r-t.g*.35,0.);
  // Um traço que já saiu da página não deixa tinta.
  if(uOrdem<2.){float k=smoothstep(uOrdem,uOrdem+.05,ordem);tinta*=t.g>.1?k:1.;fio*=k+exp(-abs(ordem-uOrdem)*26.)*2.;}
  C*=.82+.3*nuvem(vQ*vec2(13.,9.));C*=1.-.4*smoothstep(.06,.0,min(min(vQ.x,1.-vQ.x),min(vQ.y,1.-vQ.y)))-.45*exp(-abs(vQ.x-.5)*26.);
  C=mix(C,vec3(.05,.022,.012),min(1.,tinta*1.3)*uTinta*.92);C*=1.-.68*uAcende;C=mix(C,vec3(.2,.1,.03),min(1.,fio)*.8);E=uLuz*(min(fio,1.5)*(uAcende*1.7+.02)+uAcende*tinta*.22);`})
 const metade=lado=>{
  const g=new T.PlaneGeometry(1,1,28,4),p=g.attributes.position,q=g.attributes.uv
  for(let i=0;i<p.count;i++){const s=q.getX(i),t=q.getY(i);p.setXYZ(i,lado*s*L*.97,(t-.5)*A*.97,alturaPag(s));q.setXY(i,.5+lado*s*.5,t)}
  if(lado<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]}
  g.computeVertexNormals();const pag=malha(comUv(g,PAPEL),matPag)
  // Os lados do bloco de folhas, com o risco de cada uma.
  const LADO=(x,y,z)=>{const n=.55+.35*Math.abs(Math.sin(z*260+x*3));return [PAPEL[0]*n,PAPEL[1]*n,PAPEL[2]*n]},bl=[]
  const parede=(f,n)=>bl.push(pele((s,t)=>{const [x,y]=f(s);return [x*lado,y,mistura(alturaPag(Math.abs(x)/.97),-.005,t)]},n,8,LADO))
  parede(s=>[s*.97,A*.485],24);parede(s=>[s*.97,-A*.485],24);parede(s=>[.97,(s-.5)*A*.97],2)
  const capa=comUv(redonda(L*1.05,A*1.05,.045,.02,6).translate(lado*L*.52,0,-.03),[1,1,1])
  {const p=capa.attributes.position,q=capa.attributes.aUv;for(let i=0;i<p.count;i++)q.setXY(i,lado>0?1-p.getX(i)/1.05:-p.getX(i)/1.05,p.getY(i)/(A*1.05)+.5)}
  const gr=new T.Group();gr.add(malha(capa,matCapa),malha(bl,matBloco),pag);return gr
 }
 const matBloco=solido()
 const esq=metade(-1),dir=metade(1),lombada=malha(comUv(new T.CylinderGeometry(.07,.07,A*1.05,18,1,false).scale(1,1,.55).translate(0,0,-.03),[1,1,1]),matCapa)
 // Folhas soltas que viram sozinhas.
 const folhas=Array.from({length:3},(_,i)=>{
  const g=comUv(new T.PlaneGeometry(1,1,24,2).translate(.5,0,0),PAPEL),m=malha(g,solido({vert:COM_UV.vert+'uniform float uVira;',declara:COM_UV.declara+'uniform sampler2D uPag;uniform float uAcende;uniform vec3 uLuz;',uniforms:{uPag:uPag.uPag,uAcende:uPag.uAcende,uLuz:uPag.uLuz,uVira:u(0)},
   molda:`float x=position.x*.95,v=uVira,a=3.1416*v+sin(3.1416*v)*(x-.45)*1.3;vQ=vec2(.5+.5*position.x,position.y+.5);P=vec3(cos(a)*x,position.y*${(A*.96).toFixed(3)},.05+.09*sin(min(1.,x/.3)*1.57)+sin(a)*x*.98);`,
   pinta:`N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,W)<0.)N=-N;vec3 t=texture2D(uPag,gl_FrontFacing?vQ:vec2(1.-vQ.x,vQ.y)).rgb;C*=.9+.2*nuvem(vQ*9.);C=mix(C,vec3(.07,.035,.02),t.r*.6);E=uLuz*(t.g*.5+.06)*uAcende;`}))
  m.visible=false;return m})
 const dorso=new T.Group();dorso.add(esq,dir,lombada,...folhas);const livro=grupo(dorso)
 Object.assign(livro,{u:uPag,capa:uCapa,folhas,mats:[matCapa,matPag,matBloco,...folhas.map(f=>f.material)],
  veste(n,cor,luz){uPag.uPag.value=paginas[n];uCapa.uCapaTex.value=capas[n];uCapa.uCapa.value.setRGB(...cor);uPag.uLuz.value.setRGB(...luz);uPag.uTinta.value=1;uPag.uOrdem.value=9;uPag.uAcende.value=uCapa.uAcende.value=0;livro.some(0);livro.brilha(0,luz);folhas.forEach(f=>f.visible=false);livro.abre(0)},
  // 0 fechado com a capa para quem olha, 1 aberto.
  abre(k){const a=(1-k)*Math.PI/2*.97;esq.rotation.y=a;dir.rotation.y=-a;dorso.rotation.y=(1-k)*Math.PI/2;dorso.position.x=(1-k)*-.5;const f=.125*(1-k)**.6;esq.position.x=-f;dir.position.x=f;lombada.scale.x=1+(1-k)*1.5},
  vira(i,k){const f=folhas[i];f.visible=k>0&&k<1;f.material.uniforms.uVira.value=k},
  some(k){for(const m of livro.mats)m.uniforms.uSome.value=k},brilha(k,cor){for(const m of livro.mats){m.uniforms.uBrilha.value=k;if(cor)m.uniforms.uCor.value.setRGB(...cor)}}})

 // ---------- página secreta ----------
 const segredo=desenho(1024,1330,(c,w,h)=>{const r=dado(77);escrita(c,r,70,110,430,5,44,{grossa:3});escrita(c,r,560,150,400,3,44,{grossa:3});selo(c,w/2,600,330,2.6,'#ff0');escrita(c,r,80,1010,860,7,44,{grossa:3});c.strokeStyle='#ff0';c.lineWidth=5;for(let i=0;i<7;i++){runa(c,70,360+i*76,20,0,i*2.1+3);runa(c,w-70,360+i*76,20,0,i*1.3+8)}})
 const pagina=peca(comUv(new T.PlaneGeometry(1,1.3,20,60),[.72,.52,.24]),22,{...COM_UV,uniforms:{uPag:u(segredo),uAcende:u(0),uDobra:u(0),uTinta:u(1),uVento:u(0)},vert:COM_UV.vert+'uniform float uDobra,uVento;',declara:COM_UV.declara+'uniform sampler2D uPag;uniform float uAcende,uTinta;',
  // Dobrada em três, como uma carta.
  molda:`vQ=aUv;float h=1.3/3.,t=position.y,a=uDobra*3.05;if(t>h*.5){float d=t-h*.5;P.y=h*.5+cos(a)*d;P.z=sin(a)*d+uDobra*.012;}else if(t<-h*.5){float d=-t-h*.5;P.y=-h*.5-cos(a)*d;P.z=sin(a)*d+uDobra*.024;}P.z+=(1.-uDobra)*(.03*sin(position.y*5.+position.x*3.+uTempo*2.6)*(1.+uVento*3.)+.05*position.x*position.x);`.replace('uTempo','uTempoV'),
  pinta:`N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,W)<0.)N=-N;vec2 b=min(vQ,1.-vQ);if(min(b.x,b.y)<.022*ruido(vQ*34.))discard;
  vec3 t=texture2D(uPag,vQ).rgb;C*=.75+.45*nuvem(vQ*5.);C*=1.-.5*smoothstep(.09,0.,min(b.x,b.y)+.05*ruido(vQ*11.));C*=1.-.3*smoothstep(.012,0.,min(abs(vQ.y-.333),abs(vQ.y-.667)));
  C=mix(C,vec3(.07,.022,.012),min(1.,t.r*1.4)*uTinta*.92);C*=1.-.7*uAcende;E=vec3(1.7,.9,.22)*uAcende*(t.g*1.7+t.r*.45);`})
 pagina.material.vertexShader=pagina.material.vertexShader.replace('void main','uniform float uTempoV;void main');pagina.u.uTempoV=uTempo

 // Muralha de escrita: as linhas da página curvadas em volta do investigador.
 const muro=desenho(2048,1024,(c,w,h)=>{const r=dado(131);for(let i=0;i<2;i++)selo(c,w*(.25+.5*i),h/2,330,1.9,'#0f0');escrita(c,r,0,46,w,24,42,{grossa:3.4})})
 muro.wrapS=T.RepeatWrapping
 const muralha=cria(new T.CylinderGeometry(1,1,1,56,1,true,-.95,1.9),{uTex:u(muro),uAbre:u(0),uToque:u(new T.Vector4(0,0,0,9))},`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform sampler2D uTex;uniform float uAbre;uniform vec4 uToque;varying vec3 vP;${cabeca}void main(){
   vec2 p=(vUv-.5)*2.;float r=length(p*vec2(1.,.9)),k=smoothstep(uAbre*1.5,uAbre*1.5-.25,r);
   float linha=floor(vUv.y*24.),anda=uTempo*(.03+.03*sorte(vec2(linha,3.)))*(mod(linha,2.)*2.-1.);
   float esc=texture2D(uTex,vec2(vUv.x*.5+anda,vUv.y)).r,sel=texture2D(uTex,vec2(.25+(vUv.x-.5)*.74,vUv.y)).g*step(abs(p.x),.66);
   float d=distance(vP,uToque.xyz),g=uToque.w,onda=exp(-pow(abs(d-g*2.2)*5.,2.))*max(0.,1.-g)*2.2+exp(-d*3.)*max(0.,1.-g*1.6)*1.4;
   float beira=smoothstep(1.,.78,abs(p.x))*smoothstep(1.,.86,abs(p.y));
   float f=(esc*(.55+.5*ruido(vec2(linha,uTempo*2.)))+sel*1.15+.045)*k*beira+exp(-abs(r-uAbre*1.5)*16.)*.8*step(uAbre,.98)*beira;
   vec3 c=uCor*f*(1.+onda*1.6)+uCor*onda*.35*beira*k+vec3(1.)*onda*(esc+sel)*.5*k*beira;
   gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,.18*k*beira*uForca);}`,23)

 // ---------- pergaminho ----------
 const rubro=desenho(2048,860,(c,w,h)=>{const r=dado(9);escrita(c,r,120,110,560,12,56,{cor:'#ff0',grossa:4});escrita(c,r,1370,110,560,12,56,{cor:'#ff0',grossa:4})
  c.strokeStyle='#ff0';c.lineWidth=12;for(const k of [300,262])circulo(c,w/2,h/2,k);c.lineWidth=8;for(let i=0;i<22;i++){const a=i/22*VOLTA;runa(c,w/2+Math.cos(a)*281,h/2+Math.sin(a)*281,13,a+Math.PI/2,i*1.9)}
  // O olho em espiral do selo.
  c.lineWidth=11;c.beginPath();for(let i=0;i<=90;i++){const a=i/90*VOLTA*2.2,q=24+i*1.9;c.lineTo(w/2+Math.cos(a)*q,h/2+Math.sin(a)*q*.8)}c.stroke()
  for(const s of [1,-1]){c.beginPath();c.moveTo(w/2-225,h/2);c.quadraticCurveTo(w/2,h/2-s*210,w/2+225,h/2);c.stroke()}})
 const LP=2.5,HP=1.02,uRo={uPag:u(rubro),uAcende:u(0),uAbre:u(0),uQueima:u(0)}
 const matRo=solido({...COM_UV,uniforms:uRo,vert:COM_UV.vert+'uniform float uAbre;',declara:COM_UV.declara+'uniform sampler2D uPag;uniform float uAcende,uAbre,uQueima;',
  molda:`vQ=aUv;float a=max(.02,uAbre*${(LP/2).toFixed(3)});P.x=clamp(position.x,-a,a);P.z=.045*cos(P.x*2.2)-.05+.012*sin(P.x*9.);`,
  pinta:`if(aberta()>uAbre)discard;vec3 t=texture2D(uPag,vQ).rgb;C*=.62+.6*nuvem(vQ*vec2(12.,5.));float b=min(vQ.y,1.-vQ.y);if(b<.03*ruido(vec2(vQ.x*40.,2.)))discard;C*=1.-.5*smoothstep(.12,0.,b);
  float centro=exp(-length((vQ-.5)*vec2(2.6,1.))*3.2);C=mix(C,vec3(.09,.01,.01),t.r*.8);float q=nuvem(vQ*9.-vec2(0.,uTempo*.5));
  C*=1.-.55*uAcende;E=vec3(1.7,.62,.16)*uAcende*(t.g*(1.7+.8*q)+centro*(.1+.12*q));`.replace('aberta()','abs(vQ.x-.5)*2.')})
 const folhaRo=malha(comUv(new T.PlaneGeometry(LP,HP,90,2),[.44,.075,.05]),matRo),matRolo=solido({pinta:'C*=.6+.6*nuvem(vL.xy*vec2(6.,3.)+vL.z*8.);'})
 const rolos=[-1,1].map(()=>malha([[new T.CylinderGeometry(1,1,HP*1.02,28),(x,y,z)=>Math.abs(y)>HP*.5?[.3,.05,.035].map(v=>v*(.6+.5*Math.sin(Math.hypot(x,z)*40))):[.42,.075,.05],0],[new T.CylinderGeometry(.32,.32,HP*1.24,16),[.17,.07,.04],0],...[-1,1].map(s=>[new T.SphereGeometry(.42,16,12),OURO,1,move(0,s*HP*.64,0,0,0,0,1,.13,1)])],matRolo))
 const pergaminho=grupo(folhaRo,...rolos)
 Object.assign(pergaminho,{u:uRo,abre(k){uRo.uAbre.value=k;const R=.055+.085*(1-k*.75);rolos.forEach((m,i)=>{const s=i?1:-1;m.position.set(s*(k*LP/2+R*.4),0,.02);m.scale.set(R,1,R);m.rotation.y=s*k*9})},
  some(k){matRo.uniforms.uSome.value=matRolo.uniforms.uSome.value=k},brilha(k,cor){for(const m of [matRo,matRolo]){m.uniforms.uBrilha.value=k;if(cor)m.uniforms.uCor.value.setRGB(...cor)}}})

 // ---------- amuleto de fé ----------
 // Um cordão com sete medalhas. Cada uma balança no próprio gancho.
 const disco=(r,e=.05)=>new T.CylinderGeometry(r,r,e,36).rotateX(Math.PI/2),anel=(r,t,...m)=>[new T.TorusGeometry(r,t,10,36),OURO,1,move(...m)]
 const estrela5=(R,r,n=5)=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const a=i*Math.PI/n+Math.PI/2,q=i%2?r:R;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q)}return new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.01,bevelThickness:.012,bevelSegments:2})}
 const medalhas=[
  [[new T.BoxGeometry(.07,.42,.05),OURO,1,move(0,-.3,0)],[new T.BoxGeometry(.27,.07,.05),OURO,1,move(0,-.22,0)],[new T.SphereGeometry(.035,12,8),[.6,.05,.05],.5,move(0,-.22,.03)]],
  [[disco(.17),LATAO,1,move(0,-.24,0)],anel(.165,.022,0,-.24,0),[estrela5(.115,.05,8),OURO,1,move(0,-.24,.03)]],
  [[new T.TorusGeometry(.075,.026,10,30).scale(.85,1.25,1),PRATA,1,move(0,-.15,0)],[new T.BoxGeometry(.05,.24,.045),PRATA,1,move(0,-.36,0)],[new T.BoxGeometry(.22,.05,.045),PRATA,1,move(0,-.265,0)]],
  [[new T.TorusGeometry(.16,.028,10,40),OURO,1,move(0,-.23,0)],[estrela5(.135,.052),OURO,1,move(0,-.23,-.015)]],
  [[new T.TorusGeometry(.12,.04,10,40,4.3).rotateZ(2.55),PRATA,1,move(0,-.2,0)],[estrela5(.05,.022),OURO,1,move(.05,-.2,-.01)]],
  [[disco(.13),OURO,1,move(0,-.2,0)],anel(.125,.018,0,-.2,0),[new T.TorusGeometry(.05,.014,8,24).scale(1.5,.8,1),PRATA,1,move(0,-.2,.035)],[new T.SphereGeometry(.026,12,8),[.05,.2,.45],.6,move(0,-.2,.04)]],
  [[new T.BoxGeometry(.055,.32,.045),PRATA,1,move(0,-.25,0)],[new T.BoxGeometry(.2,.055,.045),PRATA,1,move(0,-.19,0)],[new T.TorusGeometry(.085,.014,8,30),PRATA,1,move(0,-.19,0)]]
 ],COLAR=a=>[Math.sin(a)*.62,-.1-Math.cos(a)*.62*(Math.cos(a)>0?1:1.35),0]
 const cordao=malha([[tubo(Array.from({length:40},(_,i)=>COLAR(i/39*VOLTA)),.022,160,8),(x,y)=>Math.sin((x*3+y*4)*26)>0?[.36,.26,.32]:[.2,.13,.18],0],...Array.from({length:18},(_,i)=>{const p=COLAR(.95+i/17*(VOLTA-1.9));return [new T.SphereGeometry(.036,14,10),i%3?[.24,.05,.05]:OURO,i%3?.3:1,move(...p)]})],solido())
 const pend=medalhas.map((l,i)=>{const p=new T.Group();p.position.set(...COLAR((i-3)*.29));const m=malha([[new T.TorusGeometry(.035,.01,8,18),OURO,1,move(0,-.035,0,0,1.2)],...l],solido({uniforms:{uAcende:u(0)},declara:'uniform float uAcende;',pinta:'C*=.8+.35*nuvem(vL.xy*22.);E=vec3(1.7,1.05,.35)*uAcende*(.35+.9*pow(max(1.-max(dot(N,W),0.),0.),1.5));'}));p.add(m);p.u=m.material.uniforms;return p})
 const amuleto=grupo(cordao,...pend);Object.assign(amuleto,{medalhas:pend,mats:[cordao.material,...pend.map(p=>p.children[0].material)],some(k){for(const m of amuleto.mats)m.uniforms.uSome.value=k},brilha(k,cor){for(const m of amuleto.mats){m.uniforms.uBrilha.value=k;if(cor)m.uniforms.uCor.value.setRGB(...cor)}},balanca(t,f){pend.forEach((p,i)=>{p.rotation.z=Math.sin(t*3.1+i*1.4)*(.05+f*.5);p.rotation.x=Math.sin(t*2.3+i*2.1)*f*.6;p.rotation.y=Math.sin(t*1.7+i)*(.12+f*.7)})}})

 // ---------- analgésicos ----------
 const rotulo=desenho(1024,640,(c,w,h)=>{c.strokeStyle='#fff';c.lineWidth=10;c.strokeRect(36,36,w-72,h-72);c.lineWidth=4;c.strokeRect(56,56,w-112,h-112);c.fillStyle='#fff';c.textAlign='center';c.font='bold 118px Georgia,serif';c.fillText('Analgésicos',w/2,330);c.font='italic 58px Georgia,serif';c.fillText('alívio imediato',w/2,430);c.font='54px Georgia,serif';c.fillText('12 comprimidos',w/2,170);c.lineWidth=4;c.beginPath();c.moveTo(220,215);c.lineTo(w-220,215);c.moveTo(220,480);c.lineTo(w-220,480);c.stroke()})
 const LATA=[.93,.52,.1],matLata=solido({uniforms:{uTex:u(rotulo)},declara:'uniform sampler2D uTex;',pinta:'if(vL.z>.03&&vM>.2){float g=texture2D(uTex,vec2(vL.x/.96+.5,vL.y/.6+.5)).r;C=mix(C,vec3(.32,.03,.02),g);M*=1.-.6*g;}C*=.85+.25*nuvem(vL.xy*12.);'})
 const fundoL=malha([[redonda(.98,.62,.1,.045,6),LATA,.45],[new T.BoxGeometry(.88,.52,.02),[.82,.8,.74],0,move(0,0,.046)],...Array.from({length:7},(_,i)=>[new T.CylinderGeometry(.062,.062,.045,22).rotateX(Math.PI/2-.3+.1*i),[.93,.92,.88],0,move(-.3+(i%4)*.2,i<4?.11:-.11,.075)])],matLata)
 const tampaL=malha([[redonda(.98,.62,.07,.034,6),LATA,.45]],matLata),dobraL=new T.Group();tampaL.position.set(0,-.31,.035);dobraL.position.set(0,.31,.045);dobraL.add(tampaL)
 const lata=grupo(fundoL,dobraL);Object.assign(lata,{u:matLata.uniforms,abre(k){dobraL.rotation.x=-2.2*k}})
 const pilulas=[0,1].map(()=>peca(junta([[torno([[0,-.04],[.07,-.04],[.09,-.025],[.09,.025],[.07,.04],[0,.04]]),[.95,.94,.9],0],[new T.BoxGeometry(.14,.012,.012),[.5,.48,.45],0,move(0,.041,0)]])))

 // ---------- pé de coelho ----------
 // O pelo é feito de camadas: cada uma guarda só a ponta dos fios que chegam até ela.
 const PE=[[0,.12,.0],[.18,.15,.0],[.45,.17,.012],[.7,.2,.035],[.88,.18,.05],[1,.02,.055]],CAMADAS=26
 const gPe=new T.InstancedBufferGeometry(),base0=new T.PlaneGeometry(1,1,40,34),bp=base0.attributes.position,bu=base0.attributes.uv
 for(let i=0;i<bp.count;i++){const s=1-bu.getY(i),a=bu.getX(i)*VOLTA,[r,dz]=interp(s,PE),dedos=s>.75?1+.07*Math.cos(a*2+.5)**2*(s-.75)*4:1;bp.setXYZ(i,Math.sin(a)*r*dedos,-s*.74,Math.cos(a)*r*.86*dedos+dz)}
 base0.computeVertexNormals();gPe.index=base0.index;gPe.attributes.position=bp;gPe.attributes.normal=base0.attributes.normal;gPe.attributes.uv=bu;gPe.instanceCount=CAMADAS;gPe.setAttribute('aCamada',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:CAMADAS},(_,i)=>i/(CAMADAS-1))),1))
 const uPe={uTempo,uSome:u(0),uBrilha:u(0),uCor:u(new T.Color(.5,1,.4)),uMexe:u(new T.Vector3()),uLuzPos:comum.uLuzPos,uLuzCor:comum.uLuzCor,uPenumbra:comum.uPenumbra}
 const pelo=new T.Mesh(gPe,new T.ShaderMaterial({uniforms:uPe,side:T.DoubleSide,vertexShader:`attribute float aCamada;uniform vec3 uMexe;varying vec2 vUv;varying vec3 vN,vP;varying float vK;void main(){vUv=uv;vK=aCamada;vec3 p=position+normal*aCamada*.085+vec3(0.,-1.,0.)*aCamada*aCamada*.075+uMexe*aCamada*aCamada*.06;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`uniform float uTempo,uSome,uBrilha,uPenumbra;uniform vec3 uCor;varying vec2 vUv;varying vec3 vN,vP;varying float vK;${ruido}
  uniform vec4 uLuzPos[6];uniform vec3 uLuzCor[6];
  void main(){
   vec2 q=vec2(vUv.x*88.,vUv.y*62.);q+=.8*vec2(ruido(q*.12),ruido(q*.12+9.));vec2 id=floor(q),f=fract(q)-.5;id.x=mod(id.x,88.);float h=sorte(id*1.7+3.),tufo=.55+.45*ruido(vec2(vUv.x*14.,vUv.y*10.));
   float alt=(.35+.65*h)*tufo;if(vK>.01&&(vK>alt||length(f)>.62*(1.-.8*vK/alt)))discard;
   if(uSome>0.&&nuvem(vUv*9.)<uSome*1.1)discard;
   vec3 N=normalize(vN),W=normalize(cameraPosition-vP);float d=max(dot(N,normalize(vec3(-.35,1.,.55)))*.6+.4,0.);
   vec3 c=mix(vec3(.3,.21,.13),vec3(.95,.88,.76),smoothstep(.0,.65,vK)*(.7+.3*h));c=mix(c,vec3(.55,.42,.28),smoothstep(.6,.2,vUv.y)*0.+.35*smoothstep(.55,.8,ruido(vec2(vUv.x*5.,vUv.y*3.))));
   vec3 l=vec3(0.);for(int i=0;i<6;i++){vec3 e=uLuzPos[i].xyz-vP;l+=uLuzCor[i]*pow(max(0.,1.-dot(e,e)/(uLuzPos[i].w*uLuzPos[i].w)),2.);}
   float r=pow(max(1.-abs(dot(N,W)),0.),2.);c=c*(.14+.95*d)*mix(1.,.6,uPenumbra)+c*min(l,vec3(2.5))+uCor*uBrilha*(r*.9+.08)*vK;gl_FragColor=vec4(c,1.);${saida}}`}));pelo.frustumCulled=false;pelo.renderOrder=22
 const ponteira=malha([[torno([[.02,.13],[.1,.12],[.15,.06],[.155,-.1],[.17,-.13],[.155,-.14],[.13,-.13]]),(x,y)=>Math.sin(Math.atan2(x,.001+y)*30)>0?PRATA:[.6,.6,.62],1],[new T.TorusGeometry(.155,.016,8,36),PRATA,1,move(0,-.02,0,Math.PI/2)],[new T.TorusGeometry(.055,.016,8,24),PRATA,1,move(0,.17,0)],
  [tubo([[0,.2,0],[.012,.6,0],[-.012,1.1,0],[0,1.7,0]],.02,80,8),(x,y)=>Math.sin(y*90+Math.atan2(x,.01)*3)>0?[.3,.28,.3]:[.12,.11,.13],0]],solido())
 const mioloPe=new T.Group();pelo.position.y=-.06;mioloPe.add(pelo,ponteira);mioloPe.position.y=-1.7;const coelho=grupo(mioloPe);Object.assign(coelho,{u:uPe,m:ponteira.material.uniforms,miolo:mioloPe,some(k){uPe.uSome.value=ponteira.material.uniforms.uSome.value=k}})

 // ---------- casaco de couro ----------
 // Em metros, em volta do corpo. Gola erguida, duas fileiras de botões, cinto e mangas cruzadas no peito.
 const CASACO=[[0,1.36,.215,.2,-.01],[.1,1.33,.3,.2,-.01],[.22,1.2,.325,.225,.0],[.36,1.02,.3,.225,.01],[.44,.95,.285,.215,.01],[.52,.87,.31,.23,.01],[.75,.55,.38,.29,.0],[1,.2,.47,.36,-.02]],COURO=(x,y,z)=>{const n=.8+.3*Math.sin(x*31+Math.sin(y*17)*2)*Math.sin(z*27+y*11);return [.115*n,.058*n,.03*n]}
 const corpoC=pele((s,t)=>{const [y,rx,rz,cz]=interp(t,CASACO),a=s*VOLTA+Math.PI,f=limita((t-.5)*2),d=1+f*.055*Math.sin(a*9)+.012*Math.sin(t*34+a*2);return [Math.sin(a)*rx*d,y,cz+Math.cos(a)*rz*d]},84,60,COURO),
  gola=pele((s,t)=>{const a=.42+s*(VOLTA-.84),k=t,q=.115+.05*k+.05*Math.max(0,k-.6),sobe=1.33+.21*Math.sin(Math.min(1,k*1.5)*Math.PI/2)-.13*Math.max(0,k-.62)*2.2;return [Math.sin(a)*(q+.03),sobe-.05*Math.cos(a),-.005+Math.cos(a)*(q+.02)]},50,14,(x,y,z)=>COURO(x,y,z).map(v=>v*1.25))
 const manga=s=>[[new T.TubeGeometry(new T.CatmullRomCurve3([[.27,1.27,-.01],[.35,1.1,.02],[.335,.985,.12],[.2,1.0,.25],[.02,1.075,.285],[-.09,1.115,.27]].map(([x,y,z])=>V(x*s,y+(s>0?.0:.045),z+(s>0?.035:0)))),44,.078,16),COURO,0],[new T.TorusGeometry(.07,.024,10,24),(x,y,z)=>COURO(x,y,z).map(v=>v*.7),0,move(-.085*s,1.113+(s>0?0:.045),.272+(s>0?.035:0),0,1.35*s,0,1.1,1.1,1.6)]]
 const botoes=[-1,1].flatMap(s=>[1.27,.8,.68,.56].map(y=>[new T.SphereGeometry(.02,12,8).scale(1,1,.5),LATAO,.9,move(s*.09,y,y>1.2?.205:.235+(.87-y)*.12)]))
 const matCas=solido({uniforms:{uVento:u(0)},vert:'uniform float uVento;',
  molda:'float cT=smoothstep(1.,.2,position.y);P.x+=uVento*cT*cT*(.34+.07*sin(uTempoV*9.+position.y*9.+position.z*5.));P.y+=uVento*cT*cT*.12*(1.+sin(uTempoV*7.+position.x*8.));P.z-=uVento*cT*cT*.1*sin(uTempoV*8.+position.x*11.);',
  pinta:'C*=.8+.35*nuvem(vL.xy*13.+vL.z*8.);if(vM<.1){float b=pow(max(dot(reflect(-W,N),normalize(vec3(-.35,1.,.45))),0.),22.)+.5*pow(max(dot(reflect(-W,N),normalize(vec3(.8,.5,.4))),0.),10.);E+=vec3(.55,.42,.32)*b*.4*(.6+.8*nuvem(vL.xy*22.));if(!gl_FrontFacing)C*=.35;C*=1.-.5*smoothstep(.006,.0,abs(vL.x-.012))*step(0.,vL.z)*step(vL.y,1.3);}'})
 matCas.vertexShader=matCas.vertexShader.replace('void main','uniform float uTempoV;void main');matCas.uniforms.uTempoV=uTempo
 const casaco=malha([corpoC,gola,...manga(1),...manga(-1),...botoes,[new T.TorusGeometry(1,.1,8,64).scale(.292,.222,.3).rotateX(Math.PI/2),(x,y,z)=>COURO(x,y,z).map(v=>v*.6),0,move(0,.945,.01)],[new T.TorusGeometry(.036,.009,8,24).scale(1.2,1,1),LATAO,1,move(.0,.945,.243)]],matCas);casaco.visible=false;cena.add(casaco);conjuntos.push(casaco);casaco.u=matCas.uniforms

 // ---------- coragem líquida ----------
 const matCan=solido({pinta:'C*=.78+.4*nuvem(vL.xy*9.);if(vM<.2)C*=.7+.5*ruido(vL.xy*60.);'}),garrafa=pele((s,t)=>{const a=s*VOLTA,y=.62-t*1.3,l=t<.12?mistura(.16,.36,Math.sin(t/.12*Math.PI/2)):t>.92?mistura(.4,.34,(t-.92)/.08):mistura(.36,.4,(t-.12)/.8),e=l*.32,c=Math.cos(a),n=Math.sin(a),x=Math.sign(c)*Math.abs(c)**.75*l,z=Math.sign(n)*Math.abs(n)**.9*e;return [x,y,z-.55*x*x]},56,40,(x,y)=>y<.12&&y>-.6?[.2,.075,.035]:[.66,.65,.62],1)
 const corpoCan=malha([garrafa,[new T.CylinderGeometry(.35,.35,.02,40).scale(1,1,.36),[.6,.6,.58],1,move(0,-.67,-.02)],[new T.CylinderGeometry(.075,.09,.13,24),PRATA,1,move(0,.67,0)],[new T.CylinderGeometry(.055,.055,.135,18),PRETO,0,move(0,.673,0)],...[.12,-.58].map(y=>[new T.TorusGeometry(1,.05,8,60).scale(.392,.128,.2).rotateX(Math.PI/2),PRATA,1,move(0,y,-.02)])],matCan)
 {const p=corpoCan.geometry.attributes.position,m=corpoCan.geometry.attributes.aMetal;for(let i=0;i<p.count;i++)if(corpoCan.geometry.attributes.aCor.getX(i)<.21)m.setX(i,0)}
 const tampaCan=malha([[new T.CylinderGeometry(.092,.092,.12,28),PRATA,1],[new T.TorusGeometry(.09,.012,8,28),PRATA,1,move(0,-.05,0,Math.PI/2)],...Array.from({length:14},(_,i)=>[new T.BoxGeometry(.012,.1,.012),[.4,.4,.42],1,move(Math.cos(i/14*VOLTA)*.093,0,Math.sin(i/14*VOLTA)*.093)])],matCan)
 const cantil=grupo(corpoCan,tampaCan);Object.assign(cantil,{u:matCan.uniforms,tampa(k){tampaCan.position.set(.05*k+.24*Math.sin(k*1.9),.77+.16*Math.sin(k*2.6)-.12*k*k,0);tampaCan.rotation.set(0,k*9,-1.9*k)},boca:()=>cantil.localToWorld(V(0,.74,0))})

 // ---------- lupa e pistas ----------
 const matLupa=solido({pinta:'if(vM<.1)C*=.6+.7*nuvem(vec2(vL.x*22.,vL.y*3.));'}),aroL=malha([[new T.TorusGeometry(.56,.045,14,72),LATAO,1],[new T.TorusGeometry(.525,.018,10,72),[.5,.3,.12],1,move(0,0,.03)],[new T.CylinderGeometry(.045,.05,.16,18),LATAO,1,move(0,-.67,0)],[torno([[0,-.72],[.055,-.72],[.07,-.76],[.05,-.8],[.055,-.95],[.075,-1.2],[.07,-1.42],[.045,-1.5],[0,-1.51]],24),[.26,.09,.035],0],[new T.TorusGeometry(.058,.014,8,24),LATAO,1,move(0,-.79,0,Math.PI/2)]],matLupa)
 const vidro=cria(new T.CircleGeometry(.53,64),{},`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`${cabeca}void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float borda=pow(r,6.);float b=smoothstep(.16,.0,abs(length(p-vec2(.22,-.2))-1.02))*smoothstep(.1,.9,-p.x+p.y)*.55+smoothstep(.12,.02,length((p-vec2(-.42,.5))*vec2(1.,1.7)))*.7;vec3 c=vec3(.75,.9,1.)*(borda*.3+b)+uCor*(.05+borda*.35);gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,(.1*borda+.03)*uForca);}`,23)
 vidro.visible=true;cena.remove(vidro);const lupa=grupo(aroL,vidro);Object.assign(lupa,{u:matLupa.uniforms,vidro})
 // O que estava escondido na mesa: pegadas e anotações. Só aparece dentro da lente.
 const pegada=(c,x,y,a,s)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle='#f00';c.beginPath();c.ellipse(0,-16,15,26,0,0,7);c.fill();c.beginPath();c.ellipse(1,30,11,14,0,0,7);c.fill();c.strokeStyle='#000';c.lineWidth=3;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-15,-32+i*9);c.lineTo(15,-32+i*9);c.stroke()}c.restore()}
 const marcas=desenho(2048,1024,(c,w,h)=>{const r=dado(63);escrita(c,r,90,120,560,4,60,{grossa:5});escrita(c,r,1180,820,640,3,60,{grossa:5});c.strokeStyle='#f00';c.lineWidth=5
  for(let i=0;i<13;i++){const k=i/12,x=150+k*1560,y=780-430*Math.sin(k*2.2)*k-60*k,a=1.15-.75*k;pegada(c,x+(i%2?26:-26)*Math.cos(a),y+(i%2?30:-30),a,1.35)}
  circulo(c,1760,300,130);circulo(c,1766,306,140);c.beginPath();for(let i=0;i<5;i++){c.moveTo(1500+i*6,470+i*2);c.lineTo(1650,370)}c.stroke();c.font='italic bold 90px Georgia,serif';c.fillStyle='#f00';c.fillText('aqui?',1330,560);estrela(c,420,560,90,5,2);circulo(c,420,560,110)})
 const vestigio=cria(plano,{uTex:u(marcas),uLente:u(new T.Vector4(0,0,0,0)),uTudo:u(0)},`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  `uniform sampler2D uTex;uniform vec4 uLente;uniform float uTudo;varying vec3 vP;${cabeca}void main(){float t=texture2D(uTex,vUv).r,d=length((vP.xz-uLente.xy)/vec2(uLente.z,uLente.w)),k=smoothstep(1.,.86,d);float n=.7+.5*nuvem(vP.xz*5.+uTempo*.4);vec3 c=uCor*t*n*(k*1.5+uTudo)+uCor*k*.035;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,(t*.4+.12)*k*uForca);}`,4);vestigio.rotation.x=-Math.PI/2
 // A ficha de pista. A arte vem da pasta particular; sem ela, vale um desenho próprio.
 const lupinha=desenho(256,256,(c)=>{c.fillStyle='#2f6b26';c.fillRect(0,0,256,256);c.strokeStyle='#eef0e4';c.lineWidth=18;circulo(c,150,100,56);c.beginPath();c.moveTo(110,142);c.lineTo(62,196);c.stroke()});lupinha.colorSpace=T.SRGBColorSpace
 const ficha=peca(junta([[new T.CylinderGeometry(.5,.5,.1,56),[.13,.3,.09],0],[new T.TorusGeometry(.49,.03,8,56),[.1,.24,.07],0,move(0,0,0,Math.PI/2)]]),22,{uniforms:{uArte:u(lupinha),uAcende:u(0),uVelada:u(0)},declara:'uniform sampler2D uArte;uniform float uAcende,uVelada;',
  pinta:`if(abs(vL.y)>.04){vec2 q=vec2(vL.x,-vL.z*sign(vL.y))/1.+.5;vec3 a=texture2D(uArte,q).rgb;float r=length(q-.5);C=mix(C,a,smoothstep(.495,.47,r));float l=dot(a,vec3(.3,.59,.11));E=vec3(.75,1.4,.45)*uAcende*(smoothstep(.45,.75,l)*1.3+exp(-abs(r-.46)*40.)*.8);float n=nuvem(q*5.+uTempo*.25);C=mix(C,vec3(.02,.03,.025)+.05*n,uVelada);}C*=1.;`})
 // Traços que saem do livro e correm pela mesa até a pista. O azul diz quando cada pedaço aparece.
 const riscos=desenho(2048,1024,(c,w,h)=>{const r=dado(21);for(let k=0;k<17;k++){const pts=[],y0=h*.5+(r()-.5)*560,f=1+r()*1.6,a1=60+r()*190,fa=r()*7,volta=1.2+r()*1.8,R=60+r()*200,fx=w*.8,fy=h*.5
   for(let i=0;i<=70;i++){const s=i/70;pts.push([mistura(40,fx-R,s),mistura(y0,fy,s*s)+Math.sin(s*VOLTA*f+fa)*a1*Math.sin(s*Math.PI)])}
   const a0=Math.PI;for(let i=1;i<=60;i++){const s=i/60,a=a0+s*VOLTA*volta*(k%2?1:-1),q=R*(1-.35*s);pts.push([fx+Math.cos(a)*q,fy+Math.sin(a)*q*.95])}
   aosPoucos(c,pts,i=>2.5+5*Math.sin(Math.min(1,i*1.1)*Math.PI)**.6,.08*r(),.72+.25*r())}
  c.globalCompositeOperation='lighter'})
 const rabiscos=cria(plano,{uTex:u(riscos),uAte:u(0),uDe:u(-1)},`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `uniform sampler2D uTex;uniform float uAte,uDe;${cabeca}void main(){vec3 t=texture2D(uTex,vUv).rgb;float o=t.b/max(t.r,.04),k=smoothstep(uAte,uAte-.03,o)*smoothstep(uDe,uDe+.1,o),p=exp(-max(uAte-o,0.)*16.)*step(o,uAte);vec3 c=uCor*t.r*k*(.55+.35*sin(o*40.-uTempo*7.)+p*3.)+vec3(1.)*t.r*k*p*.8;gl_FragColor=vec4(c,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,t.r*k*.75*uForca);}`,5);rabiscos.rotation.x=-Math.PI/2

 // ---------- primeiros socorros ----------
 const MADEIRA=(x,y,z)=>{const n=.8+.25*Math.sin(x*9+Math.sin(z*23)*1.5+y*40);return [.42*n,.3*n,.13*n]},OLIVA=[.34,.33,.14],matKit=solido({pinta:'C*=.8+.35*nuvem(vL.xz*8.+vL.y*5.);if(vM>.55&&vM<.65){M=.0;E+=vec3(.18,.2,.16)*pow(max(dot(reflect(-W,N),normalize(vec3(-.35,1.,.35))),0.),30.);}'})
 const CX=1.5,CZ=.95,CY=.42,frasco=(x,z,h,r,cor,tampa)=>[[new T.CylinderGeometry(r,r,h,22),cor,.6,move(x,h/2-.12,z)],[new T.CylinderGeometry(r*.55,r*.8,.06,18),cor,.6,move(x,h-.1,z)],[new T.CylinderGeometry(r*.6,r*.6,.07,18),tampa,0,move(x,h-.04,z)],[new T.CylinderGeometry(r*1.02,r*1.02,h*.45,22),[.82,.76,.6],0,move(x,h*.42-.12,z)]]
 const caixaK=malha([[redonda(CX,.05,CZ,.02),OLIVA,0,move(0,-CY/2,0)],...[-1,1].flatMap(s=>[[new T.BoxGeometry(CX,CY,.05),OLIVA,0,move(0,0,s*CZ/2)],[new T.BoxGeometry(.05,CY,CZ),OLIVA,0,move(s*CX/2,0,0)]]),[new T.BoxGeometry(CX-.06,.02,CZ-.06),MADEIRA,0,move(0,-.12,0)],
  ...frasco(-.55,-.22,.4,.09,[.25,.1,.03],[.05,.05,.05]),...frasco(-.32,-.25,.33,.075,[.12,.28,.2],[.6,.55,.45]),...frasco(-.55,.08,.3,.08,[.45,.5,.5],[.35,.05,.04]),
  ...[[.02,-.22,.13],[.34,-.2,.15]].flatMap(([x,z,r])=>[[new T.CylinderGeometry(r,r,.2,28),(a,b,c)=>{const n=.75+.2*Math.sin(Math.hypot(a,c)*150);return [n,n*.96,n*.87]},0,move(x,0,z)],[new T.CylinderGeometry(r*.25,r*.25,.205,14),[.35,.32,.28],0,move(x,0,z)]]),
  [redonda(.42,.14,.28,.02),[.86,.84,.76],0,move(.42,-.03,.2)],[new T.BoxGeometry(.05,.012,.17),[.7,.03,.03],0,move(.42,.045,.2)],[new T.BoxGeometry(.17,.012,.05),[.7,.03,.03],0,move(.42,.045,.2)],
  [tubo([[-.3,.0,.3],[-.1,.06,.24],[.08,.05,.33],[.14,.02,.2]],.016,40),PRATA,1],[tubo([[-.3,.0,.22],[-.1,.05,.29],[.1,.05,.22]],.014,40),PRATA,1]],matKit)
 const tampaK=malha([[redonda(CX+.02,.06,CZ+.02,.025),OLIVA,0,move(0,.05,0)],...[-1,1].flatMap(s=>[[new T.BoxGeometry(CX,.12,.05),OLIVA,0,move(0,0,s*CZ/2)],[new T.BoxGeometry(.05,.12,CZ),OLIVA,0,move(s*CX/2,0,0)]]),[new T.CylinderGeometry(.27,.27,.012,40),[.9,.88,.82],0,move(0,.084,0)],[new T.BoxGeometry(.13,.02,.4),[.68,.03,.03],0,move(0,.09,0)],[new T.BoxGeometry(.4,.02,.13),[.68,.03,.03],0,move(0,.09,0)],[new T.BoxGeometry(1.1,.01,.62),[.88,.8,.55],0,move(0,.012,0)],...Array.from({length:9},(_,i)=>[new T.BoxGeometry(.9-(i%4)*.09,.004,.014),[.2,.14,.08],0,move(-.02,.005,-.24+i*.058)]),...[-.45,.45].map(x=>[new T.BoxGeometry(.12,.12,.03),LATAO,.9,move(x,-.05,CZ/2+.03)])],matKit),dobraK=new T.Group();tampaK.position.set(0,.06,CZ/2);dobraK.position.set(0,CY/2,-CZ/2);dobraK.add(tampaK)
 const estojo=grupo(caixaK,dobraK);Object.assign(estojo,{u:matKit.uniforms,abre(k){dobraK.rotation.x=-1.95*k}})
 // Faixa de gaze: segue um caminho e tem a largura voltada para onde quem chama disser.
 const NF=150,fk=new Float32Array(NF*4),fi=[];for(let i=0;i<NF;i++){fk.set([i/(NF-1),0,i/(NF-1),1],i*4);if(i<NF-1)fi.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const gF=new T.BufferGeometry(),fp=new T.BufferAttribute(new Float32Array(NF*6),3).setUsage(T.DynamicDrawUsage),fnn=new T.BufferAttribute(new Float32Array(NF*6),3).setUsage(T.DynamicDrawUsage);gF.setAttribute('position',fp);gF.setAttribute('normal',fnn);gF.setAttribute('aK',new T.BufferAttribute(fk,2));gF.setIndex(fi)
 const faixa=new T.Mesh(gF,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTempo,uAte:u(0),uDe:u(0),uLuz:u(0),uCor:u(new T.Color(.5,1.2,.7)),uComp:u(8),uPenumbra:comum.uPenumbra},vertexShader:'attribute vec2 aK;varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=aK;vN=normal;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTempo,uAte,uDe,uLuz,uComp,uPenumbra;uniform vec3 uCor;varying vec2 vUv;varying vec3 vN,vP;${ruido}void main(){float s=vUv.x;if(s>uAte||s<uDe)discard;float b=min(vUv.y,1.-vUv.y);if(b<.05*ruido(vec2(s*uComp*40.,2.)))discard;
   vec2 q=vec2(s*uComp*26.,vUv.y*15.);float tr=.5+.5*sin(q.x*6.28)*sin(q.y*6.28);vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;float d=max(dot(N,normalize(vec3(-.35,1.,.55))),0.),r=pow(max(1.-max(dot(N,W),0.),0.),2.);
   vec3 c=vec3(.88,.77,.58)*(.3+.75*d)*(.78+.25*tr)*(1.-.55*smoothstep(.16,.0,b))*mix(1.,.75,uPenumbra);float p=exp(-abs(s-uAte)*uComp*3.);c*=.25+.75*pow(max(dot(N,W),0.),1.4);c+=uCor*(uLuz*(.3+r)+p*.45);gl_FragColor=vec4(c,1.);${saida}}`}));faixa.frustumCulled=false;faixa.renderOrder=22;faixa.visible=false;cena.add(faixa);conjuntos.push(faixa);faixa.u=faixa.material.uniforms
 {const a=V(),b=V(),t=V(),l=V(),n=V();faixa.segue=(caminho,lado,larg)=>{for(let i=0;i<NF;i++){const k=i/(NF-1);caminho(k,a);caminho(k<.99?k+.008:k-.008,b);t.subVectors(b,a);if(k>=.99)t.negate();lado(k,l,a);l.normalize();n.crossVectors(t,l).normalize();const w=larg(k)/2;fp.array.set([a.x-l.x*w,a.y-l.y*w,a.z-l.z*w,a.x+l.x*w,a.y+l.y*w,a.z+l.z*w],i*6);fnn.array.set([n.x,n.y,n.z,n.x,n.y,n.z],i*6)}fp.needsUpdate=fnn.needsUpdate=true}}

 // ---------- contos de fadas ----------
 // Um livro de armar: camadas de papel recortado que se erguem das páginas.
 const recorta=(w,h,fn)=>{const t=desenho(w,h,(c)=>{c.clearRect(0,0,w,h);fn(c,w,h)});t.colorSpace=T.SRGBColorSpace;return t}
 const arvore=(c,x,y,h,cor)=>{c.fillStyle=cor;c.fillRect(x-h*.03,y-h*.2,h*.06,h*.22);for(let i=0;i<4;i++){const q=h*(.34-.06*i),b=y-h*.12-i*h*.2;c.beginPath();c.moveTo(x-q*.62,b);c.quadraticCurveTo(x-q*.2,b-h*.1,x,b-h*.3);c.quadraticCurveTo(x+q*.2,b-h*.1,x+q*.62,b);c.quadraticCurveTo(x,b+h*.05,x-q*.62,b);c.fill()}}
 const cenas=[
  // Castelo ao fundo.
  {w:1.7,h:1.25,z:-.42,t:recorta(1024,752,(c,w,h)=>{const P='#4a4f86',J='#ffd76a',torre=(x,l,a,cone)=>{c.fillStyle=P;c.fillRect(x-l/2,h-a,l,a);c.fillStyle='#8f2f3c';c.beginPath();c.moveTo(x-l*.72,h-a);c.lineTo(x,h-a-cone);c.lineTo(x+l*.72,h-a);c.fill();c.strokeStyle='#e8c25a';c.lineWidth=5;c.beginPath();c.moveTo(x,h-a-cone);c.lineTo(x,h-a-cone-34);c.stroke();c.fillStyle='#e8c25a';c.beginPath();c.moveTo(x,h-a-cone-34);c.lineTo(x+34,h-a-cone-24);c.lineTo(x,h-a-cone-14);c.fill();c.fillStyle=J;for(let i=0;i<3;i++)if(a>120+i*90){c.beginPath();c.arc(x,h-a+60+i*88,l*.13,Math.PI,0);c.rect(x-l*.13,h-a+60+i*88,l*.26,30);c.fill()}}
   torre(330,110,360,150);torre(690,120,330,140);torre(510,150,470,190);torre(180,90,230,110);torre(850,90,220,110);c.fillStyle='#565c98';c.fillRect(140,h-170,760,170);for(let i=0;i<14;i++)c.fillRect(140+i*56,h-198,34,34);c.fillStyle='#2a1c30';c.beginPath();c.arc(510,h-70,56,Math.PI,0);c.rect(454,h-70,112,70);c.fill()})},
  {w:1.95,h:.95,z:-.16,t:recorta(1024,500,(c,w,h)=>{const r=dado(3);for(let i=0;i<13;i++){const x=40+i*78,perto=Math.abs(x-w/2)/w;if(perto<.16)continue;arvore(c,x,h-6,h*(.55+.4*r()+.25*perto),i%2?'#1f5a45':'#2b7355')}c.fillStyle='#2d6a4a';c.beginPath();c.moveTo(0,h);c.quadraticCurveTo(w*.25,h-70,w*.5,h-26);c.quadraticCurveTo(w*.8,h-80,w,h);c.fill()})},
  // O lobo.
  {w:.8,h:.52,z:.12,x:.5,t:recorta(640,416,(c,w,h)=>{c.fillStyle='#23222e';c.beginPath();c.moveTo(20,170);c.quadraticCurveTo(70,120,150,150);c.quadraticCurveTo(290,120,400,140);c.lineTo(440,70);c.lineTo(462,18);c.lineTo(490,66);c.lineTo(520,24);c.lineTo(532,84);c.lineTo(622,140);c.lineTo(628,164);c.lineTo(560,176);c.lineTo(516,190);c.lineTo(470,250);c.lineTo(478,h);c.lineTo(436,h);c.lineTo(420,280);c.lineTo(392,h);c.lineTo(350,h);c.lineTo(352,250);c.quadraticCurveTo(260,270,200,240);c.lineTo(170,h);c.lineTo(128,h);c.lineTo(132,270);c.lineTo(84,h);c.lineTo(46,h);c.lineTo(90,220);c.quadraticCurveTo(40,230,20,170);c.fill();c.fillStyle='#ffcf3a';c.beginPath();c.ellipse(528,112,13,8,.4,0,7);c.fill();c.fillStyle='#fff';for(let i=0;i<4;i++){c.beginPath();c.moveTo(572+i*12,160);c.lineTo(578+i*12,176);c.lineTo(584+i*12,159);c.fill()}})},
  // A menina do capuz, com a lanterna.
  {w:.44,h:.6,z:.3,x:-.42,t:recorta(384,524,(c,w,h)=>{c.fillStyle='#b81f2a';c.beginPath();c.moveTo(190,14);c.quadraticCurveTo(286,60,262,176);c.quadraticCurveTo(330,300,330,h-70);c.lineTo(66,h-70);c.quadraticCurveTo(70,280,132,176);c.quadraticCurveTo(110,60,190,14);c.fill();c.fillStyle='#f3cfa6';c.beginPath();c.ellipse(204,122,42,50,0,0,7);c.fill();c.fillStyle='#5b2c14';c.beginPath();c.arc(204,96,44,Math.PI,0);c.fill();c.fillStyle='#2a1a14';for(const x of [190,222]){c.beginPath();c.arc(x,124,5,0,7);c.fill()}c.fillRect(150,h-72,26,72);c.fillRect(218,h-72,26,72);c.strokeStyle='#6b4a1e';c.lineWidth=8;c.beginPath();c.moveTo(286,256);c.lineTo(340,240);c.lineTo(340,276);c.stroke();c.fillStyle='#ffe28a';c.fillRect(318,276,44,60);c.strokeRect(318,276,44,60)})},
  {w:.42,h:.42,z:-.3,x:.62,y:.92,t:recorta(256,256,(c)=>{c.fillStyle='#fff0b8';c.beginPath();c.arc(128,128,112,0,7);c.fill();c.fillStyle='#e6cf8a';for(const [x,y,r] of [[90,90,22],[160,150,30],[120,190,14],[176,82,16]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}})}
 ]
 const uCt={uLuz:u(0)},recortes=cenas.map((d,i)=>{
  const g=new T.PlaneGeometry(d.w,d.h);g.translate(0,d.h/2,0)
  const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTempo,uMapa:u(d.t),uSome:u(0),uLua:u(i===4?1:0),uPenumbra:comum.uPenumbra,...uCt},vertexShader:'varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
   fragmentShader:`uniform sampler2D uMapa;uniform float uTempo,uSome,uLuz,uLua,uPenumbra;varying vec2 vUv;varying vec3 vN,vP;${ruido}void main(){vec4 t=texture2D(uMapa,vUv);if(t.a<.5||(uSome>0.&&nuvem(vUv*7.)<uSome*1.15))discard;vec3 c=pow(t.rgb,vec3(1.));vec3 N=normalize(vN),W=normalize(cameraPosition-vP);if(dot(N,W)<0.)N=-N;float d=max(dot(N,normalize(vec3(-.35,1.,.75))),0.);float l=dot(c,vec3(.3,.59,.11)),j=smoothstep(.55,.75,l)*step(c.b,c.g*.92);
    // Beirada branca do papel cortado.
    float e=1.-smoothstep(.5,.95,texture2D(uMapa,vUv,2.5).a);vec3 cor=mix(c,vec3(.9,.85,.74),e*.75)*(.9+.12*ruido(vUv*220.))*(.35+.75*d);cor+=c*j*uLuz*(1.5+.4*sin(uTempo*9.+vP.x*9.))+vec3(1.,.55,.2)*uLuz*(1.-vUv.y)*.16+c*uLua*uLuz*.45;gl_FragColor=vec4(cor,1.);${saida}}`}));m.frustumCulled=false;m.renderOrder=22
  const p=new T.Group();p.add(m);p.position.set(d.x||0,d.z*-1,.13+(d.y||0));p.m=m;p.dados=d;return p})
 // Presos ao livro: a base fica na página e a altura cresce para +Z.
 const palquinho=new T.Group();palquinho.add(...recortes);livro.add(palquinho);palquinho.visible=false
 const conto={recortes,palco:palquinho,luz:uCt.uLuz,ergue(i,k){const p=recortes[i];p.rotation.x=Math.PI/2*k;p.visible=k>.01},some(k){for(const p of recortes)p.m.material.uniforms.uSome.value=k}}

 // ---------- estátua grotesca ----------
 const bin=await fetch('/estatua.bin').then(r=>{if(!r.ok)throw Error('estatua.bin ausente');return r.arrayBuffer()}),[nv,nf]=new Uint32Array(bin,0,2),qv=new Int16Array(bin,8,nv*8),gE=new T.BufferGeometry(),eP=new Float32Array(nv*3),eN=new Float32Array(nv*3),eC=new Float32Array(nv*3),eM=new Float32Array(nv),eO=new Float32Array(nv)
 for(let i=0;i<nv;i++){const o=i*8,ao=qv[o+6]/32767;for(let j=0;j<3;j++){eP[i*3+j]=qv[o+j]/32767*1.7;eN[i*3+j]=qv[o+3+j]/32767}const base=eP[i*3+1]<.285;const k=.16+.95*ao*ao,c=base?[.12,.13,.13]:[.075,.3,.27];eC.set([c[0]*k+.05*Math.max(0,ao-.8)*3,c[1]*k,c[2]*k],i*3);eM[i]=.22;eO[i]=qv[o+7]/32767}
 gE.setAttribute('position',new T.BufferAttribute(eP,3));gE.setAttribute('normal',new T.BufferAttribute(eN,3));gE.setAttribute('aCor',new T.BufferAttribute(eC,3));gE.setAttribute('aMetal',new T.BufferAttribute(eM,1));gE.setAttribute('aOlho',new T.BufferAttribute(eO,1));gE.setIndex(new T.BufferAttribute(new Uint32Array(bin.slice(8+nv*16)),1))
 const estatua=peca(gE,22,{uniforms:{uOlhos:u(0),uVeias:u(0),uLuz:u(new T.Color(.45,1.5,.6))},vert:'attribute float aOlho;varying float vO;',molda:'vO=aOlho;',declara:'varying float vO;uniform float uOlhos,uVeias;uniform vec3 uLuz;',
  pinta:'float g=nuvem(vL.xy*6.+vL.z*4.);C*=.7+.65*g;C=mix(C,vec3(.24,.17,.07),smoothstep(.62,.8,nuvem(vL.zy*5.+7.))*.45);C=mix(C,vec3(.01),vO*.8);float v=pow(max(1.-abs(2.*nuvem(vL.xy*3.6+vL.z*2.5+vec2(0.,-uTempo*.12))-1.),0.),12.);E=uLuz*(vO*uOlhos*3.2+v*v*uVeias*.5+exp(-abs(vL.y-1.)*4.)*uOlhos*.02);'})

 // ---------- roupas chiques ----------
 const CROMO=[.62,.63,.66],nerv=Array.from({length:7},(_,i)=>[new T.TorusGeometry(1,.09,8,44).scale(.178,.128,.15).rotateX(Math.PI/2),CROMO,1,move(0,-.13+i*.044,0)])
 const cabecaM=malha([[new T.SphereGeometry(1,40,28).scale(.17,.25,.12),(x,y,z)=>Math.abs(y)<.16&&Math.abs(Math.sin(x*62))<.45?[.015,.015,.02]:CROMO,1],...nerv,...[-.09,-.03,.03,.09].map(x=>[new T.TorusGeometry(1,.06,6,40,Math.PI).scale(.245,.13,.14).rotateZ(-Math.PI/2).rotateY(-Math.PI/2),CROMO,1,move(x,0,0)]),[new T.CylinderGeometry(.045,.06,.1,18),CROMO,1,move(0,-.29,0)]],solido()),matMic=cabecaM.material;cabecaM.position.y=1.62;cabecaM.rotation.x=-.35
 const microfone=grupo(cabecaM,malha([[new T.CylinderGeometry(.022,.022,1.15,16),CROMO,1,move(0,.78,0)],[new T.CylinderGeometry(.034,.034,.5,16),[.3,.3,.32],1,move(0,.3,0)],[new T.CylinderGeometry(.045,.045,.06,18),CROMO,1,move(0,.57,0)],[torno([[0,.09],[.05,.09],[.08,.06],[.24,.035],[.29,.02],[.29,0],[0,0]]),[.14,.14,.15],1]],matMic));microfone.u=matMic.uniforms
 // Facho de luz com poeira, e a poça que ele faz na mesa.
 const facho=cria(new T.CylinderGeometry(.12,1,1,48,1,true).translate(0,.5,0),{},`varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*m;}`,`varying vec3 vN,vP;${cabeca}void main(){vec3 W=normalize(cameraPosition-vP);float f=pow(abs(dot(normalize(vN),W)),1.7),n=.65+.55*nuvem(vP.xy*1.4+vec2(uTempo*.12,-uTempo*.05)+vP.z);float a=f*n*smoothstep(0.,.18,vUv.y)*mix(.35,1.,vUv.y);gl_FragColor=vec4(uCor*a*.34,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,0.);}`,24)
 const poca=cria(plano,{},`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 m=modelMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,`varying vec3 vP;${cabeca}void main(){float r=length(vUv-.5)*2.;float a=smoothstep(1.,.82,r)*(.75+.25*nuvem(vP.xz*3.));gl_FragColor=vec4(uCor*a*.2,1.);${saida}gl_FragColor=vec4(gl_FragColor.rgb*uForca,0.);}`,3);poca.rotation.x=-Math.PI/2
 // Etiqueta de preço, presa por um barbante.
 const etq=desenho(512,320,()=>{});etq.colorSpace=T.SRGBColorSpace
 const etiqueta=new T.Mesh(new T.PlaneGeometry(1.05,.656).translate(.44,0,0),new T.MeshBasicMaterial({map:etq,transparent:true,side:T.DoubleSide,depthWrite:false}));etiqueta.renderOrder=30;etiqueta.visible=false;etiqueta.frustumCulled=false;cena.add(etiqueta);conjuntos.push(etiqueta)
 // risca: 0 a 1, o traço sobre o preço cheio. novo: preço menor, escrito embaixo.
 etiqueta.escreve=(preco,risca=0,novo=null,k=1)=>{const c=etq.c;c.clearRect(0,0,512,320);c.fillStyle='#e9d6a6';c.strokeStyle='#6d4a22';c.lineWidth=8;c.beginPath();c.moveTo(92,14);c.lineTo(498,14);c.lineTo(498,306);c.lineTo(92,306);c.lineTo(14,160);c.closePath();c.fill();c.stroke();c.fillStyle='#2a1a0e';c.beginPath();c.arc(66,160,15,0,7);c.fill();c.textAlign='center';c.textBaseline='middle';const y=novo===null?166:mistura(166,104,k),t=novo===null?190:mistura(190,120,k);c.font=`bold ${t}px Georgia,serif`;c.fillStyle='#3a2413';c.fillText('$'+preco,300,y);if(risca){c.strokeStyle='#b3151b';c.lineWidth=16;c.lineCap='round';c.beginPath();c.moveTo(300-t*.85,y+t*.3);c.lineTo(300-t*.85+t*1.7*risca,y+t*.3-t*.6*risca);c.stroke()}if(novo!==null){c.globalAlpha=k;c.fillStyle='#b3151b';c.font='bold 158px Georgia,serif';c.fillText('$'+novo,300,226);c.globalAlpha=1}etq.needsUpdate=true}
 etiqueta.escreve(4)

 return {livro,conto,pagina,muralha,pergaminho,amuleto,lata,pilulas,coelho,casaco,cantil,lupa,vestigio,ficha,rabiscos,estojo,faixa,estatua,microfone,facho,poca,etiqueta,prontos:()=>conjuntos}
}
