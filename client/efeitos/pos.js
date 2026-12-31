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
  uniforms:{tDiffuse:{value:null},uTempo:{value:0},uAspecto:{value:1},uHorror:{value:0},uMexe:{value:1},uDesvio:{value:0},uClarao:{value:new T.Vector4(1,1,1,0)},uCentro:{value:new T.Vector2(.5,.5)},uOnda:{value:new T.Vector4(.5,.5,0,0)},uVinheta:{value:1},uLupa:{value:new T.Vector4(.5,.5,.1,0)}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTempo,uAspecto,uHorror,uMexe,uDesvio;uniform vec4 uClarao;uniform vec2 uCentro;uniform vec4 uOnda;uniform float uVinheta;uniform vec4 uLupa;varying vec2 vUv;${ruido}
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
   vec2 d=(uv-.5)*(uDesvio+uMexe*uHorror*.006)*(.4+dot(q,q)*2.);
   vec3 cor=vec3(texture2D(tDiffuse,uv+d).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d).b);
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
   gl_FragColor=vec4(cor,1.);
  }`}))
 const mesa=new RenderPass(cena,camera)
 if(fundo){composer.addPass(new Fundo(fundo));mesa.clear=false}
 composer.addPass(mesa);composer.addPass(brilho);composer.addPass(lente);composer.addPass(new OutputPass())
 return {u:lente.uniforms,brilho,render:()=>composer.render(),
  tamanho(w,h,dpr){composer.setPixelRatio(dpr);composer.setSize(w,h);lente.uniforms.uAspecto.value=w/h}}
}
