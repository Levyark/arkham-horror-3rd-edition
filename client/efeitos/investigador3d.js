// Investigador em 3D, de pé sobre o próprio retrato. Lê um .glb com esqueleto e reage ao que acontece na mesa.
// Clipes: repouso, entrada, dano, horror, loucura, louca, morte, conjura, gesto, alivio, anda, defende e os que forem só dele.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {curva,limita,mistura} from './movimento.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// escala: metros do modelo na mesa. recuo: distância dos pés ao meio do retrato. passo: metros por segundo da caminhada. vira e ergue, em radianos.
export const INVESTIGADORES={
 'Agnes Baker':{arquivo:'agnes',escala:1.42,recuo:.55,vira:.42,ergue:.56,altura:1.62,passo:1.15,magia:[.2,1,.62],especial:{carta:'Tempestade de Espíritos',clipe:'tempestade'}},
 'Calvin Wright':{arquivo:'calvin',escala:1.27,recuo:.55,vira:.36,ergue:.56,altura:1.82,passo:1.15,magia:[.42,1,.46],arma:'Punhal Espiritual',tomba:.6,voz:{dor:'dor-ele',riso:'riso-ele',morte:'morte-ele'}},
 'Stella Clark':{arquivo:'stella',escala:1.3,recuo:.55,vira:.36,ergue:.56,altura:1.8,passo:1.1,magia:[1,.7,.32],alerta:'alerta',senta:'atrasada'}
}
const DEPOIS={loucura:'louca',morte:null}      // o que vem quando o clipe acaba; os demais voltam ao repouso
const FIRMES=new Set(['defende','morte','loucura','louca','tempestade','entrada','ataca','fim','amigo','mensageiro','chuva','brumas','dirige']) // estes não são interrompidos por uma reação

export function criarInvestigadores3D({cena,estudio}){
 const guardados=new Map()
 async function carrega(nome,eco){
  const d=INVESTIGADORES[nome],arq=d.arquivo+(eco?'-eco':'')
  if(!guardados.has(arq))guardados.set(arq,(async()=>{
   const g=await new GLTFLoader().loadAsync('/investigadores/'+arq+'.glb')
   estudio.palco();return monta(g,d,eco)
  })().catch(e=>{guardados.delete(arq);throw e}))
  return guardados.get(arq)
 }

 function monta(g,d,eco){
  const uni=estudio.uniformes([0,-3.7,0,7.4/d.altura]),raiz=new T.Group(),pose=new T.Group(),mixer=new T.AnimationMixer(g.scene),clipes={}
  raiz.add(pose);pose.add(g.scene);raiz.visible=false;pose.scale.setScalar(d.escala)
  estudio.vesteTudo(g.scene,uni,m=>/^(cabelo|roupa|trapo)$/.test(m.name)?m.name:'')
  for(const c of g.animations){const a=clipes[c.name]=mixer.clipAction(c);if(!/^(repouso|louca|anda|alerta|atrasada|dirige)$/.test(c.name)){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}}
  cena.add(raiz)
  const osso=n=>g.scene.getObjectByName(T.PropertyBinding.sanitizeNodeName(n)),ossos={}
  for(const [k,n] of Object.entries({maoD:'wrist.R',dedoD:'finger3-1.R',maoE:'wrist.L',dedoE:'finger3-1.L',cotoveloD:'lowerarm01.R',cotoveloE:'lowerarm01.L',peito:'peito',cabeca:'cabeca',quadril:'quadril',arma:'arma'}))ossos[k]=osso(n)
  const ferro=[];g.scene.traverse(o=>{if(o.isMesh&&o.material.name==='punhal')ferro.push(o)})
  const e=new T.Euler(),q=new T.Quaternion(),onde=k=>ossos[k].getWorldPosition(V())
  let carta=null,atual=null,nome='',pronto=false,base='repouso'
  const toca=(n,{passa=.18,vel=1}={})=>{
   const a=clipes[n];a.reset().setEffectiveTimeScale(vel).setEffectiveWeight(1).play()
   if(atual&&atual!==a){if(passa)atual.crossFadeTo(a,passa,false);else atual.stop()}
   atual=a;nome=n;return a.getClip().duration/vel
  }
  mixer.addEventListener('finished',x=>{if(x.action!==atual)return;const n=nome in DEPOIS?DEPOIS[nome]:base;if(n)toca(n,{passa:n==='louca'?.12:.35})})
  const corpo={
   eco,u:uni,dados:d,raiz,pose,peitoral:ossos.peito,vira:d.vira,ergue:d.ergue,recuo:d.recuo,destaque:null,
   get vivo(){return pronto},tem:n=>!!clipes[n],get clipe(){return nome},get tempo(){return atual?.time||0},
   maoD:()=>onde('maoD').lerp(onde('dedoD'),.85),maoE:()=>onde('maoE').lerp(onde('dedoE'),.85),
   cotoveloD:()=>onde('cotoveloD'),cotoveloE:()=>onde('cotoveloE'),cabeca:()=>onde('cabeca').add(V(0,.09*d.escala,0)),
   // A arma que ele leva na mão: mostrar ou guardar, e um ponto da lâmina, do cabo (0) à ponta (1).
   temArma:ferro.length>0,arma(v){for(const m of ferro)m.visible=v},lamina:(k=1)=>ossos.arma?ossos.arma.localToWorld(V(0,mistura(.04,.33,k),0)):corpo.maoD(),
   // Um ponto preso ao corpo: altura em metros do modelo, frente e lado.
   local:(x,y,z)=>pose.localToWorld(V(x,y,z)),
   pingente:()=>ossos.peito.getWorldPosition(V()).add(V(0,.02,.17).multiplyScalar(d.escala).applyQuaternion(pose.quaternion)),
   prepara(c){
    carta=c;pronto=false;atual=null;nome='';base='repouso';corpo.solta();mixer.stopAllAction()
    for(const k of ['uDestaque','uSemCor','uSeco','uGolpe','uDissolve','uEsconde','uChique'])uni[k].value=0
    uni.uOlhos.value=1;corpo.arma(true);uni.uContra.value.setRGB(0,0,0);uni.uForma.value=1;uni.uCorForma.value.setRGB(...d.magia);corpo.vira=d.vira;corpo.ergue=d.ergue;corpo.destaque=null
    return corpo
   },
   async nasce(mov,{ao}={}){
    estudio.acende(raiz,true);toca('entrada',{passa:0});pronto=true
    await mov.anima(1500,(_,k)=>{uni.uForma.value=1-curva.suave(limita((k-.08)/.8));ao?.(k)})
   },
   // Devolve a duração do clipe, ou 0 quando a reação não cabe agora.
   reage(n,{passa=.14,vel=1,mesmo=false}={}){
    if(!pronto||!clipes[n]||!mesmo&&FIRMES.has(nome)&&!(n==='morte'&&nome!=='morte'))return 0
    return toca(n,{passa,vel})
   },
   // Como ele espera a vez: em repouso, de guarda com um monstro por perto ou sentado, quando está atrasado.
   espera(n){
    n=clipes[n]?n:'repouso';if(n===base)return
    const antes=base;base=n;if(pronto&&nome===antes)toca(n,{passa:.7})
   },
   // De pé no lugar da carta: onde ficam os pés e para onde ele olha.
   emPe:(p=carta.pos)=>({p:V(p.x,p.y+.012,p.z+corpo.recuo),q:new T.Quaternion().setFromAxisAngle(V(1,0,0),-corpo.ergue).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,corpo.vira,0))),e:d.escala}),
   // preso: quando existe, é ele quem põe o corpo no lugar (ao volante, por exemplo).
   preso:null,solta(){corpo.preso=null;pose.scale.setScalar(d.escala)},
   // Passos no lugar: quem chama desloca o corpo. ritmo acompanha a velocidade.
   anda(ritmo){
    if(!pronto||!clipes.anda)return
    if(!ritmo){if(nome==='anda')toca(base,{passa:.3});return}
    if(nome!=='anda')toca('anda',{passa:.22})
    atual.setEffectiveTimeScale(ritmo)
   },
   async desfaz(mov,ms=900){
    pronto=false;uni.uCorQueima.value.setRGB(d.magia[0]*.8,d.magia[1]*.8,d.magia[2]*.8)
    await mov.anima(ms,k=>uni.uDissolve.value=k,curva.suave);corpo.some()
   },
   some(){pronto=false;estudio.acende(raiz,false);mixer.stopAllAction();atual=null;nome=''},
   passo(dt){
    if(!raiz.visible||!carta)return
    const c=carta.u
    uni.uDestaque.value=corpo.destaque??c.uDestaque.value;uni.uGolpe.value=c.uGolpe.value;uni.uSemCor.value=c.uSemCor.value*.85
    if(c.uSombra.value>0)uni.uSemCor.value=Math.max(uni.uSemCor.value,c.uSombra.value)
    mixer.update(dt)
    if(corpo.preso){corpo.preso(raiz.position,pose.quaternion,pose.scale);pose.updateWorldMatrix(true,true);return}
    raiz.position.set(carta.pos.x,carta.pos.y+.012,carta.pos.z+corpo.recuo)
    // Inclinada para trás, ela é vista de frente mesmo com a câmera no alto.
    const caida=nome==='morte'?limita(corpo.tempo/2.6):0
    pose.quaternion.setFromAxisAngle(V(1,0,0),-corpo.ergue*(1-.55*caida)+carta.inclina.x*.5).multiply(q.setFromEuler(e.set(0,corpo.vira,0)))
    pose.updateWorldMatrix(true,true)
   }
  }
  return corpo
 }
 return {carrega,existe:n=>!!INVESTIGADORES[n],modelos:INVESTIGADORES}
}
