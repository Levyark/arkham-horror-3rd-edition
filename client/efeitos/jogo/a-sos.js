// Quem divide o espaço com o investigador da cena some na sombra enquanto ela dura, para ninguém tapar a câmera.
import {curva} from '../movimento.js'

export function aSos(mov,pessoas,lugar,...ficam){
 const l=[...pessoas.values()].filter(o=>o.lugar===lugar&&!ficam.includes(o)&&o.corpo?.vivo&&!o.chegando&&!o.andando)
 for(const o of l){o.corpo.u.uCorQueima.value.setRGB(0,0,0);o.anel.visible=false}
 const leva=(a,b,ms)=>mov.anima(ms,k=>{for(const o of l)if(o.corpo.vivo)o.corpo.u.uDissolve.value=a+(b-a)*k},curva.suave)
 if(l.length)leva(0,1,420)
 return ()=>{if(!l.length)return;for(const o of l)o.anel.visible=true;return leva(1,0,420)}
}
