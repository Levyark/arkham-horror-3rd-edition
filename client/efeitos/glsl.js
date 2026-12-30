// Trechos de shader usados por mais de um material.
export const ruido=`
float sorte(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ruido(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(sorte(i),sorte(i+vec2(1,0)),f.x),mix(sorte(i+vec2(0,1)),sorte(i+vec2(1,1)),f.x),f.y);
}
float nuvem(vec2 p){
 float v=0.,a=.5;
 for(int i=0;i<4;i++){v+=a*ruido(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}
 return v;
}`
export const NUM_LUZES=6
// Clarões curtos que iluminam a mesa e as cartas. xyz = posição, w = alcance.
export const luzes=`
uniform vec4 uLuzPos[${NUM_LUZES}];
uniform vec3 uLuzCor[${NUM_LUZES}];
vec3 clarao(vec3 p){
 vec3 s=vec3(0);
 for(int i=0;i<${NUM_LUZES};i++){
  vec3 d=uLuzPos[i].xyz-p;float r=uLuzPos[i].w;
  s+=uLuzCor[i]*pow(max(0.,1.-dot(d,d)/(r*r)),2.);
 }
 return s;
}`
export const saida=`
#include <tonemapping_fragment>
#include <colorspace_fragment>`
