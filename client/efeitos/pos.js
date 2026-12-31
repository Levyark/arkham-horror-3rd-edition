import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {Pass} from 'three/addons/postprocessing/Pass.js'
import {ruido} from './glsl.js'

// Brilho e "lente": aberração de cor, tremor do ar e a escuridão que avança pelas bordas no horror.
// Desenha outra cena antes da cena de efeitos, no mesmo alvo e com a mesma profundidade.
class Fundo extends Pass{
 constructor(desenha){super();this.needsSwap=false;this.desenha=desenha}
 render(r,_,alvo){const a=r.autoClear;r.autoClear=true;r.setRenderTarget(alvo);this.desenha(r);r.autoClear=a}
}

// fundo: função opcional que desenha o tabuleiro do jogo por baixo dos efeitos.
// O espelho dos Sonhos Sombrios: a tela inteira é um vidro que racha a partir de um ponto. uPonto = onde o dedo tocou, uQuebra = até onde a
// rachadura andou, uEstilha = quanto cada caco saiu do lugar, uMonstro = a outra imagem que alguns cacos mostram, uCai = os cacos caindo.
const espelho=`uniform float uQuebra,uEstilha,uMonstro,uCai,uMoldura,uTorce,uLuzes,uApaga;uniform vec2 uPonto;uniform sampler2D uFoto;uniform vec4 uOlhos;uniform vec3 uBoca;
 float acaso(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float jeito(float i){return (acaso(vec2(mod(i,17.),3.))-.5)*.72;}
 // Fatias tortas em volta do ponto, cortadas em anéis quebrados e, às vezes, partidas ao meio. p em alturas de tela.
 vec3 caco(vec2 p,out vec2 meio,out float beira,out float fatia){
  float r=max(length(p),.0005),a=atan(p.y,p.x)/6.28319*17.+8.5;a+=.13*(ruido(p*7.+3.)-.5)*smoothstep(.02,.25,r)*exp(-r*1.9);
  float s=floor(a);if(a<s+jeito(s))s-=1.;else if(a>=s+1.+jeito(s+1.))s+=1.;
  float a0=s+jeito(s),a1=s+1.+jeito(s+1.),m=(a0+a1)*.5,da=(a-m)*6.28319/17.,h=acaso(vec2(mod(s,17.),9.));fatia=mod(s,17.);
  beira=min(a-a0,a1-a)*6.28319/17.*r;
  float q=r*(cos(da)+(h-.5)*1.1*sin(da)),L=log(max(q,.001)/.050)/log(1.95)+h*.9,k=floor(L),q0=.050*pow(1.95,k-h*.9),q1=q0*1.95;
  if(q0>.055)beira=min(beira,q-q0);if(q1>.055)beira=min(beira,q1-q);
  float am=(m-8.5)/17.*6.28319;meio=vec2(cos(am),sin(am))*(q0+q1)*.5;vec3 id=vec3(fatia,k,0.);
  float g=acaso(id.xy+4.);if(g>.42&&q0>.09){float t=g*19.;float e=dot(p-meio,vec2(cos(t),sin(t)));beira=min(beira,abs(e));id.z=step(0.,e);meio+=vec2(cos(t),sin(t))*(id.z-.5)*(q1-q0)*.42;}
  return id;}
 // O outro rosto, a partir de uma foto dele: sem pele, músculos em volta dos olhos, olhos sem pálpebra e a boca aberta demais. q em alturas de tela, a partir do meio do rosto.
 vec3 outroRosto(vec2 q){
  vec2 A=vec2(uAspecto,1.),L=uOlhos.xy*A,D=uOlhos.zw*A,B=uBoca.xy*A,M=(L+D+B)/3.;float F=uBoca.z;vec2 lx=normalize(L-D),ly=vec2(-lx.y,lx.x),n=vec2(nuvem(q/F*2.3+uTempo*.3),nuvem(q/F*2.3-uTempo*.26+7.))-.5;
  vec2 p=M+q+n*F*.16;float bx=dot(p-B,lx)/F,by=dot(p-B,ly)/F;vec2 P=p;P+=ly*F*.34*smoothstep(.10,-.55,by)*smoothstep(1.1,.2,abs(bx))*(by<0.?1.:0.);
  vec3 c=texture2D(uFoto,P/A).rgb;float l=dot(min(c,2.),vec3(.3,.59,.11)),dl=length(p-L)/F,dd=length(p-D)/F,de=min(dl,dd),dm=length(vec2(bx,(by+.10)*.62));vec2 k=dl<dd?p-L:p-D;if(dm<de)k=vec2(bx,by*.6)*F;
  float a=atan(k.y,k.x),R=min(de,dm),fi=1.-abs(2.*nuvem(vec2(a*7.+2.5*nuvem(p/F*3.),R*2.6+3.))-1.),te=pow(fi,4.),cabe=1.-smoothstep(.95,1.55,length((p-M)/F*vec2(1.,.82)));
  float so=smoothstep(.015,.42,l);vec3 o=mix(vec3(.018,.001,.001),vec3(.50,.045,.022),so)*(.30+.95*fi)+vec3(.62,.27,.15)*te*so*.60+vec3(.75,.42,.28)*pow(so,3.)*(.25+.5*fi)*.55;o*=.62+.55*nuvem(p/F*5.+2.);
  // boca: escuro no meio, dentes em cima e embaixo
  float gx=bx/.36,gy=(by+.13)/.40,g=length(vec2(gx,gy)),bo=smoothstep(1.,.9,g),bor=sqrt(max(1.-gx*gx,0.)),h=min(abs(gy-bor),abs(gy+bor)),den=smoothstep(.40,.30,h)*smoothstep(.10,.24,abs(fract(bx*17.)-.5)*2.*.9+.0)*step(abs(gx),.86);
  o=mix(o,mix(vec3(.030,.002,.003)*(1.-.6*bo*smoothstep(.9,.2,g)),vec3(.46,.35,.20)*(.35+.9*so)*(.55+.45*smoothstep(.36,.05,h)),den),bo);o+=vec3(.5,.03,.02)*smoothstep(.14,.0,abs(g-1.))*.6;
  // olhos: globo inteiro à mostra, íris miúda
  float e=smoothstep(.142,.128,de);o*=1.-.86*smoothstep(.30,.13,de)*(1.-e);vec2 z=(dl<dd?p-L:p-D)/F;float ir=length(z-vec2(.012*sin(uTempo*9.),.0));vec3 olho=vec3(.80,.70,.54)*(1.-.80*smoothstep(.045,.142,ir))*(.65+.5*smoothstep(-.12,.10,dot(z,ly)))-vec3(.10,.42,.38)*pow(1.-abs(2.*nuvem(vec2(atan(z.y,z.x)*6.,ir*9.))-1.),7.)*smoothstep(.05,.10,ir);olho=mix(olho,vec3(.42,.17,.03)*(.6+.8*nuvem(vec2(atan(z.y,z.x)*9.,1.))),smoothstep(.058,.050,ir));olho=mix(olho,vec3(.0),smoothstep(.026,.019,ir)+.7*smoothstep(.008,.0,abs(ir-.054)));olho+=vec3(1.4)*smoothstep(.014,.006,length(z-lx*.022-ly*.024));o=mix(o,max(olho,0.),e);
  return mix(vec3(.016,.002,.003)+vec3(.09,.006,.004)*nuvem(p*9.),o,cabe);}
 float raiz17(float f){return .55+.75*acaso(vec2(f,21.));}`

export function criarLente(renderer,cena,camera,fundo){
 const alvo=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})
 const composer=new EffectComposer(renderer,alvo)
 // Este alvo só recebe a imagem já pronta da lente. Sem amostras extras, a tela mais densa do celular cabe na memória.
 composer.renderTarget1.samples=0
 const brilho=new UnrealBloomPass(new T.Vector2(4,4),.42,.55,1)
 // Um único pixel inválido, espalhado pelo brilho, apagaria a tela inteira.
 const claro=brilho.materialHighPassFilter
 claro.fragmentShader=claro.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );','vec4 texel = texture2D( tDiffuse, vUv );texel=mix(vec4(0.),min(texel,vec4(1e3)),greaterThanEqual(texel,vec4(0.)));')
 const lente=new ShaderPass(new T.ShaderMaterial({
  uniforms:{tDiffuse:{value:null},uTempo:{value:0},uAspecto:{value:1},uHorror:{value:0},uMexe:{value:1},uDesvio:{value:0},uClarao:{value:new T.Vector4(1,1,1,0)},uCentro:{value:new T.Vector2(.5,.5)},uOnda:{value:new T.Vector4(.5,.5,0,0)},uVinheta:{value:1},uLupa:{value:new T.Vector4(.5,.5,.1,0)},
   uQuebra:{value:0},uEstilha:{value:0},uMonstro:{value:0},uCai:{value:0},uMoldura:{value:0},uTorce:{value:0},uLuzes:{value:0},uApaga:{value:0},uPonto:{value:new T.Vector2(.5,.5)},uFoto:{value:null},uOlhos:{value:new T.Vector4(.45,.6,.55,.6)},uBoca:{value:new T.Vector3(.5,.45,.12)}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTempo,uAspecto,uHorror,uMexe,uDesvio;uniform vec4 uClarao;uniform vec2 uCentro;uniform vec4 uOnda;uniform float uVinheta;uniform vec4 uLupa;varying vec2 vUv;${ruido}${espelho}
  void main(){
   vec2 uv=vUv,q=(uv-.5)*vec2(uAspecto,1.),c=(uv-uCentro)*vec2(uAspecto,1.);
   if(uLupa.w>0.){
    // Vidro de aumento: xy = centro, z = raio em alturas de tela, w = força.
    vec2 l=(uv-uLupa.xy)*vec2(uAspecto,1.);float r=length(l)/uLupa.z;
    if(r<1.)uv=uLupa.xy+(uv-uLupa.xy)*(1.-uLupa.w*(1.-pow(r,4.)));
   }
   if(uOnda.w>0.){
    // Onda de choque: um anel que empurra a imagem. xy = centro, z = raio, w = força.
    vec2 o=(uv-uOnda.xy)*vec2(uAspecto,1.);float r=length(o),e=(r-uOnda.z)*9.;
    uv-=o/max(r,.001)/vec2(uAspecto,1.)*uOnda.w*e*exp(-e*e)*step(.01,r);
   }
   if(uHorror>0.){
    float r=length(c),puxa=uMexe*uHorror*.09*exp(-r*r*7.);
    float s=sin(puxa*4.),k=cos(puxa*4.);
    c=mat2(k,s,-s,k)*c*(1.-puxa);
    uv=c/vec2(uAspecto,1.)+uCentro;
    uv+=uMexe*uHorror*.0045*vec2(sin(vUv.y*21.+uTempo*3.1)+sin(vUv.y*9.-uTempo*2.),cos(vUv.x*17.-uTempo*2.7));
   }
   float solto=0.,linha=0.,outro=0.,brilhoCaco=1.,po=0.,vidro=0.;vec2 mc=vec2(0.);vec3 rosto=vec3(0.);
   if(uQuebra>0.){
    vec2 A=vec2(uAspecto,1.),p=(uv-uPonto)*A;float be=0.,ft=0.,B=0.;vec3 id=vec3(0.);bool tem=false;
    if(uCai<=0.){id=caco(p,mc,be,ft);tem=true;}
    else{
     // Quatro turmas de cacos, cada uma com a sua hora de cair. O de baixo aparece por trás.
     for(int i=0;i<4;i++){
      float f=float(i),t=clamp((uCai-.05-.13*f)/.52,0.,1.),q=t*t*(1.55+.3*f);vec2 z=p+vec2((f-1.5)*.10*t,q-.05*sin(t*3.14159));
      vec2 m1;float b1,f1;vec3 c1=caco(z,m1,b1,f1);if(floor(acaso(c1.xy+c1.z*7.+1.7)*4.)!=f)continue;
      float g=(acaso(c1.xy+c1.z*3.+8.)-.5)*3.2*t,e=1.-.35*t;vec2 w=z-m1;w=mat2(cos(g),sin(g),-sin(g),cos(g))*w/e+m1;
      vec2 m2;float b2,f2;vec3 c2=caco(w,m2,b2,f2);if(any(greaterThan(abs(c2-c1),vec3(.5))))continue;
      id=c1;mc=m1;be=b2;ft=f1;p=w;tem=true;solto=t;break;}
    }
    if(tem){
     vec4 h=vec4(acaso(id.xy+id.z*5.),acaso(id.yx*1.7+id.z*3.+2.),acaso(id.xy*2.3+id.z+5.),acaso(id.xy*3.1+id.z*2.+11.));float R=length(mc),ate=uQuebra*2.5*raiz17(ft),ab=smoothstep(R*.8,R*1.1+.04,ate),rp=length(p);
     float g=(h.z-.5)*.42*uEstilha*ab+.025*uEstilha*ab*sin(uTempo*1.3+h.x*20.);vec2 w=p-mc;w=mat2(cos(g),sin(g),-sin(g),cos(g))*w*(1.+(h.x-.5)*.44*uEstilha*ab)+mc+(h.xy-.5)*vec2(.11,.13)*uEstilha*ab;
     uv=w/A+uPonto;vidro=ab;brilhoCaco=1.+ab*uEstilha*((h.y-.5)*.62+.30*dot(normalize(p-mc+1e-4),vec2(cos(h.x*6.3),sin(h.x*6.3)))*smoothstep(0.,.25,length(p-mc)));
     float vai=smoothstep(ate,ate-.10,rp),gr=.0011+.0016*h.w+.0022*exp(-rp*9.);linha=vai*(1.-smoothstep(gr*.4,gr,be))+vai*.22*exp(-be*150.);po=vai*exp(-rp*30.)*(.4+.9*ruido(p*150.));
     // Os cacos perto dele mostram o outro rosto. Os grandes cabem o rosto inteiro, os miúdos só um olho ou a boca.
     outro=uMonstro*ab*step(.46+.36*smoothstep(.45,.80,R)+.30*smoothstep(.20,.10,R),h.w)*step(.085,R)*smoothstep(.0,.35,uMonstro*1.35-h.y*.35);
     if(outro>0.){float gr1=smoothstep(.10,.34,R);vec2 M=(uOlhos.xy+uOlhos.zw+uBoca.xy)*A/3.,al=h.x<.4?uOlhos.xy*A-M:h.x<.7?uOlhos.zw*A-M:uBoca.xy*A-M;rosto=outroRosto(w*0.+(w-mc)*mix(.95,1.05,gr1)+al*(1.-gr1*.85));}
    }
    if(uTorce>0.){vec2 z=(uv-uPonto)*A;float r=length(z),g=uTorce*.55*exp(-r*2.6)*sin(r*9.-uTempo*2.1);uv=mat2(cos(g),sin(g),-sin(g),cos(g))*z/A+uPonto;uv+=uTorce*.008*vec2(sin(vUv.y*18.+uTempo*2.3),cos(vUv.x*15.-uTempo*1.9));}
    uv=1.-abs(1.-abs(uv));
   }
   vec2 d=(uv-.5)*(uDesvio+vidro*uEstilha*.007+uMexe*uHorror*.006)*(.4+dot(q,q)*2.);
   vec3 cor=vec3(texture2D(tDiffuse,uv+d).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d).b);
   if(uQuebra>0.){
    cor=mix(cor,rosto,outro);
    cor*=brilhoCaco;cor=mix(cor,cor*.55+vec3(.62,.70,.72)*.55,min(linha,1.)*.92);cor+=vec3(.75,.80,.82)*po*.8;cor+=vec3(.05,.06,.06)*vidro*uEstilha*smoothstep(.62,.9,ruido(floor(mc*40.)+2.));
    cor+=vec3(2.6,1.55,.55)*uLuzes*(linha*1.4+vidro*.05)*(1.-solto*.6);
   }
   if(uMoldura>0.){
    // Moldura de madeira entalhada, com um filete dourado e a prata do espelho gasta nas beiras.
    vec2 b=vec2(uAspecto,1.)*.5-abs(q);float e=min(b.x,b.y),lado=step(b.y,b.x),l=mix(vUv.y,vUv.x*uAspecto,lado),G=.058;
    float gasto=smoothstep(.17,.0,e-G+.10*nuvem(vUv*vec2(uAspecto,1.)*7.))*smoothstep(.45,.75,nuvem(vUv*vec2(uAspecto,1.)*23.));cor=mix(cor,vec3(.030,.026,.018),gasto*.8);cor*=1.-.55*smoothstep(.10,.0,e-G);
    if(e<G){float f=e/G,ve=nuvem(vec2(l*5.,e*170.)),fo=.5+.5*sin(l*62.)*sin(f*3.14159),re=smoothstep(.0,.22,f)*.5+.6*exp(-pow((f-.42)*6.,2.))*fo+.5*exp(-pow((f-.80)*11.,2.));
     vec3 mad=mix(vec3(.022,.011,.006),vec3(.135,.066,.030),ve)*(.35+1.1*re);mad+=vec3(.85,.52,.17)*smoothstep(.10,.0,abs(f-.93))*(.18+.30*nuvem(vec2(l*3.+uTempo*.05,2.)));mad*=1.-.6*smoothstep(.0,.004,abs(b.x-b.y))*0.-.55*smoothstep(.004,.0,abs(b.x-b.y));cor=mix(cor,mad,uMoldura);}
   }
   float R=length(q/vec2(mix(1.,uAspecto,.72),1.));
   cor*=1.-.5*uVinheta*smoothstep(.36,.82,R);
   if(uHorror>0.){
    float a=atan(q.y,q.x);
    float dedo=nuvem(vec2(cos(a),sin(a))*(2.6+R*1.5)-uTempo*.28)+.4*ruido(vec2(cos(a),sin(a))*7.+vec2(uTempo*.5,-uTempo*.7));
    float sombra=smoothstep(.62,.98,R+(dedo-.45)*.55*uHorror+uHorror*.2);
    float cinza=dot(cor,vec3(.3,.59,.11));
    cor=mix(cor,mix(vec3(cinza),cor,.35)*vec3(.72,1.05,.92),uHorror*.55);
    cor=mix(cor,vec3(.002,.004,.005)+vec3(.004,.02,.015)*pow(min(dedo,1.),3.),sombra*uHorror);
   }
   cor+=uClarao.rgb*uClarao.a*(.35+cor);
   gl_FragColor=vec4(cor*(1.-uApaga),1.);
  }`}))
 const mesa=new RenderPass(cena,camera)
 if(fundo){composer.addPass(new Fundo(fundo));mesa.clear=false}
 composer.addPass(mesa);composer.addPass(brilho);composer.addPass(lente);composer.addPass(new OutputPass())
 // A foto guarda só o que está nesta cena, sem brilho nem lente, no instante pedido.
 let foto=null
 const tira=()=>{const t=renderer.getDrawingBufferSize(new T.Vector2()),e=Math.min(1,1280/Math.max(t.x,t.y)),antes=renderer.getRenderTarget();foto??=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});foto.setSize(Math.round(t.x*e),Math.round(t.y*e));renderer.setRenderTarget(foto);renderer.clear();renderer.render(cena,camera);renderer.setRenderTarget(antes);lente.uniforms.uFoto.value=foto.texture}
 return {u:lente.uniforms,brilho,render(){const f=lente.uniforms.uFoto.tira;if(f){lente.uniforms.uFoto.tira=null;f();tira()}composer.render()},
  tamanho(w,h,dpr){composer.setPixelRatio(dpr);composer.setSize(w,h);lente.uniforms.uAspecto.value=w/h}}
}
