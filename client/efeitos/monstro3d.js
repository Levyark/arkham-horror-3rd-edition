// Monstro em 3D que sai da carta. Lê um .glb com esqueleto e cinco animações: entrada, repouso, ataque, dano e morte.
// Quem anda no chão traz mais duas: anda e cansado.
// Enquanto vive, copia da carta a posição, a cor perdida, o ressecado e o destaque. Assim os efeitos feitos para a carta valem para ele.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DEITADA} from './carta.js'
import {curva,limita,mistura} from './movimento.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const OLHOS=.55 // brilho dos olhos em repouso
// Medidas de cada modelo na mesa. sobe: altura do peito. vira e ergue: para onde olha, em radianos.
// chao: para quem pisa, a altura do modelo acima dos pés; o corpo gira e se ergue em volta deles. passo: quanto anda por segundo, em medidas do modelo. centro: quanto o corpo vai à frente do meio da base. bote: quanto avança ao atacar.
export const MODELOS={
 'Byakhee Ágil':{arquivo:'byakhee',escala:.255,sobe:1.1,frente:.5,vira:-2.05,ergue:.72,golpe:.8},
 'Tíndalos Alfa':{arquivo:'tindalos',escala:.32,chao:3.03,sobe:0,frente:.35,vira:-2.35,ergue:.34,golpe:.8,passo:3.67,centro:.7,bote:.55,forma:[.16,.62,1],contra:[.17,.24,.2]}
}

export function criarMonstros3D({cena,estudio}){
 const {palco,acende}=estudio,guardados=new Map(),prontos=[]
 async function carrega(nome,eco){
  const d=MODELOS[nome],arq=d.arquivo+(eco?'-eco':'')
  if(!guardados.has(arq))guardados.set(arq,(async()=>{
   const g=await new GLTFLoader().loadAsync('/monstros/'+arq+'.glb')
   palco()
   const c=monta(g,d,eco);prontos.push(c);return c
  })().catch(e=>{guardados.delete(arq);throw e}))
  return guardados.get(arq)
 }

 function monta(g,d,eco){
  const uni=estudio.uniformes()
  const raiz=new T.Group(),pose=new T.Group(),mixer=new T.AnimationMixer(g.scene),clipes={}
  raiz.add(pose);pose.add(g.scene);raiz.visible=false;pose.scale.setScalar(d.escala);g.scene.position.set(d.centro||0,d.chao||0,0)
  estudio.vesteTudo(g.scene,uni,m=>m.alphaTest>0?'asa':'')
  for(const c of g.animations){const a=clipes[c.name]=mixer.clipAction(c);if(c.name!=='repouso'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}}
  cena.add(raiz)
  const peito=g.scene.getObjectByName('peito'),cabeca=g.scene.getObjectByName('cabeca')
  const avanco=V(),quat=new T.Quaternion(),deitado=new T.Quaternion(),q=new T.Quaternion(),euler=new T.Euler(),lugar=V()
  let carta=null,atual=null,cansado=0,alto=1,tomba=0,rumo=0,pronto=false,mole=0
  const toca=(nome,{passa=.18,vel=1}={})=>{
   const a=clipes[nome];a.reset().setEffectiveTimeScale(vel).setEffectiveWeight(1).play()
   if(atual&&atual!==a){if(passa)atual.crossFadeTo(a,passa,false);else atual.stop()}
   atual=a;return a.getClip().duration/vel
  }
  mixer.addEventListener('finished',e=>{if(e.action===atual&&e.action!==clipes.morte)toca('repouso',{passa:.3})})
  const mostra=v=>acende(raiz,v)
  const corpo={
   ritmo:1, // 0 congela o corpo no lugar
   vira:d.vira, // para onde olha agora
   eco,u:uni,dados:d,raiz,
   get vivo(){return pronto},
   // Um ponto na frente do peito ou da cabeça, onde os golpes batem.
   ponto(cabecaTambem=0,folga=.45){
    const p=peito.getWorldPosition(V());if(cabecaTambem)p.lerp(cabeca.getWorldPosition(V()),cabecaTambem)
    return p.add(V(0,.86,.51).normalize().multiplyScalar(folga))
   },
   prepara(c){
    carta=c;c.corpo3d=corpo;pronto=false;corpo.ritmo=1;cansado=0;tomba=0;alto=0;rumo=0;mole=0;corpo.vira=d.vira;avanco.set(0,0,0);atual=null;mixer.stopAllAction()
    for(const k of ['uDestaque','uSemCor','uSeco','uGolpe','uDissolve'])uni[k].value=0
    uni.uForma.value=1;uni.uOlhos.value=OLHOS;uni.uCorQueima.value.setRGB(1,.36,.07);if(d.forma)uni.uCorForma.value.setRGB(...d.forma)
    if(clipes.cansado)clipes.cansado.reset().setEffectiveWeight(0).play()
    return corpo
   },
   // Sobe de dentro da carta. O chamador cuida de luz, som e fumaça.
   async nasce(mov,{vel=1,ao}={}){
    mostra(true);toca('entrada',{passa:0,vel})
    pronto=true
    await mov.anima(2600/vel,(_,k)=>{
     alto=curva.sai(limita(k/.42));uni.uForma.value=1-curva.suave(limita((k-.2)/.42));ao?.(k)
    })
   },
   // Vira para a vítima e avança. O golpe acerta em d.golpe segundos.
   ataca(mov,vitima){
    if(!pronto)return
    toca('ataque',{passa:.15})
    const de=raiz.position.clone(),lado=V().subVectors(vitima,de).setY(0),giro=Math.atan2(-lado.z,lado.x),falta=Math.atan2(Math.sin(giro-corpo.vira),Math.cos(giro-corpo.vira))
    lado.normalize()
    mov.anima(2000,(_,k)=>{
     const t=k*2,vai=limita((t-.5)/(d.golpe-.45)),volta=curva.suave(limita((t-1.05)/.9))
     rumo=falta*.72*curva.suave(limita(t/.45))*(1-volta)
     avanco.copy(lado).multiplyScalar((-.35*Math.sin(limita(t/.6)*Math.PI)+(d.bote??1.5)*curva.entra(vai))*(1-volta))
    })
   },
   // Caminha sem sair do lugar: quem move é o palco. vel 0 para.
   get andante(){return !!clipes.anda},
   anda(vel){
    if(!pronto||!clipes.anda)return
    if(!vel){if(atual===clipes.anda)toca('repouso',{passa:.22});return}
    if(atual!==clipes.anda){if(atual!==clipes.repouso&&atual!==clipes.entrada)return;toca('anda',{passa:.16})}
    atual.setEffectiveTimeScale(vel)
   },
   sossega(){toca('repouso',{passa:0})},
   // Abre as asas e grita para quem chegou perto.
   ameaca(){if(pronto&&atual===clipes.repouso){toca('entrada',{passa:.35,vel:1.1});atual.time=.85}},
   sofre(forca=1){if(pronto&&(atual!==clipes.ataque||forca>.8)&&atual!==clipes.morte&&atual!==clipes.entrada)toca('dano',{passa:.05,vel:mistura(1.25,.9,limita(forca))})},
   // Cai sobre a mesa e se desfaz. cinza: esfarela sem fogo.
   async morre(mov,{cor=[1,.42,.1],rapido=false,cinza=false}={}){
    if(!pronto)return
    pronto=false
    uni.uCorQueima.value.setRGB(...(cinza?[.09,.065,.045]:[cor[0],cor[1]*.86,cor[2]*.7]))
    if(!rapido){
     toca('morte',{passa:.08})
     mov.anima(1250,(_,k)=>{tomba=curva.entraSai(k)})
     mov.anima(700,k=>uni.uOlhos.value=OLHOS*(1-k))
     await mov.espera(cinza?700:1450)
    }
    await mov.anima(rapido?800:1500,k=>uni.uDissolve.value=k,curva.suave)
    corpo.some()
   },
   some(){pronto=false;if(carta?.corpo3d===corpo)carta.corpo3d=null;carta=null;mostra(false);mixer.stopAllAction();atual=null},
   passo(dt){
    if(!raiz.visible||!carta)return
    const c=carta.u,casa=carta.casa||carta.pos
    for(const k of ['uDestaque','uSemCor','uGolpe'])uni[k].value=c[k].value
    uni.uSeco.value=Math.max(uni.uSeco.value*(pronto?0:1),c.uSeco.value)
    // A carta virada de lado é o monstro exausto: ele pousa, baixa a cabeça e respira devagar.
    const virada=limita(carta.quat.angleTo(DEITADA)/1.4)
    cansado=mistura(cansado,virada,1-Math.exp(-dt*5))
    if(atual===clipes.repouso)atual.setEffectiveTimeScale(mistura(1,.5,cansado)*(1-c.uSeco.value*.55))
    if(clipes.cansado){
     // Quem pisa no chão não afunda: troca de postura.
     mole=mistura(mole,atual===clipes.repouso?cansado:0,1-Math.exp(-dt*9))
     clipes.repouso.weight=1-mole;clipes.cansado.weight=mole
    }
    mixer.update(dt*corpo.ritmo)
    const pisa=!!d.chao,y=pisa?mistura(-1.9,0,alto):mistura(mistura(-1.3,d.sobe-cansado*.4,alto),.34,tomba)
    raiz.position.copy(avanco).add(lugar.set(casa.x+(carta.pos.x-casa.x)*1.5,y+(carta.pos.y-casa.y)*.8*(1-tomba),casa.z+(carta.pos.z-casa.z)*1.5+d.frente*(1-tomba)*alto))
    // Ergue o corpo na direção da câmera, para a criatura ser vista de frente e não de cima.
    quat.setFromEuler(euler.set(0,corpo.vira+rumo,0));q.setFromAxisAngle(V(1,0,0),-d.ergue*(1-tomba*.8)+(pisa?0:cansado*.22)+carta.inclina.x*.8)
    pose.quaternion.copy(q).multiply(quat)
    if(carta.inclina.y)pose.quaternion.premultiply(deitado.setFromAxisAngle(V(0,0,1),-carta.inclina.y*.7))
   }
  }
  return corpo
 }

 return {
  modelos:MODELOS,carrega,acende,palco,
  existe:nome=>!!MODELOS[nome],
  passo(dt){for(const c of prontos)c.passo(dt)}
 }
}
