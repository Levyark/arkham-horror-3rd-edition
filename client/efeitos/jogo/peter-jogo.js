// Peter “Chaminé” no tabuleiro: descobre, na mensagem do servidor, quando ele atacou, pechinchou, saiu andando, sonhou ou tocou.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {Carta,DEITADA} from '../carta.js'
import {aSos} from './a-sos.js'
import {ARMAS} from './gatilhos.js'

const DUQUE='Duque',PECHINCHA='Pechincha',ANDARILHO='Andarilho',SONHOS='Sonhos Sombrios',VIOLAO='Violão do Peter'
export const DEMOS_DO_PETER=[['peter-ataca','Atacar com o Duque'],['peter-mata','Atacar com o Duque · derrota'],['peter-so','Atacar sem o Duque'],['peter-defende','Defender com o violão'],['peter-pechincha',PECHINCHA],['peter-andarilho',ANDARILHO],['peter-volta',ANDARILHO+' · da segunda vez'],['peter-sonhos',SONHOS],['peter-violao',VIOLAO],['peter-atrasado','Atrasado']]

export function criarPeterDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,atual,doLugar}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const ehEle=(g,i)=>/^Peter .Chaminé./.test(C.people[g.players[i]?.hero]?.name||''),ehDele=q=>!!q?.corpo?.vivo&&q.corpo.dados.arquivo==='peter'&&!!peca()?.fx.duplaAtaca
 const pessoa=i=>{const q=pessoas.get(i);return ehDele(q)?q:null}
 const cenaDe=async(q,faz,ficam=[])=>{ocupa({pessoa:q.quem,foco:q.pos.clone()});abre(q);const juntos=aSos(mov,pessoas,q.lugar,q,...ficam);try{await faz()}finally{juntos();ocupa(false);if(q.corpo?.vivo)gira(q,q.luta?1.12:.42,500)}}
 // As peças de papelão dos monstros do mesmo espaço saem da frente da câmera.
 function abre(q){for(const c of atual().table)if(c.spot&&c.spot===q.lugar&&!monstros.get(c.id)?.corpo?.vivo)ausentes.add(c.id)}
 async function carta(url,p,{escala=.8,ms=380}={}){
  const {cena,comum,textura,cartas}=peca(),t=await textura(url),c=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.35});cartas.add(c)
  c.poe({pos:p,quat:DEITADA,escala});c.casa=p.clone();c.semSombra=!ms;if(ms){c.u.uDissolve.value=1;await mov.anima(ms,k=>c.u.uDissolve.value=1-k)}
  return {c,async tira(){await mov.anima(ms&&320,k=>c.u.uDissolve.value=Math.max(c.u.uDissolve.value,k));cartas.delete(c);c.descarta()}}
 }
 const face=c=>Promise.resolve(carregaCarta(c)).catch(()=>'')
 // Quem apanha: o corpo em 3D, quando existe, ou a carta do monstro emprestada para a cena.
 async function comAlvo(q,alvo,faz){
  await cenaDe(q,async()=>{
   const m=monstros.get(alvo.id);let emprestada=null,ela=m?.corpo?.vivo&&m.lugar===q.lugar?m.carta:null
   if(!ela){const url=await face(alvo);if(!url)return;ausentes.add(alvo.id);emprestada=await carta(url,q.pos.clone().add(V(2.15,.03,-.25)),{escala:.95});ela=emprestada.c}
   try{await faz(ela)}finally{await emprestada?.tira()}
  })
 }
 const gasto=(alvo,dano)=>Math.min(1,((alvo.damage||0)+dano)/(alvo.monster?.hp||1))
 const ataca=(q,alvo,{dano,mata})=>comAlvo(q,alvo,ela=>peca().fx.duplaAtaca(ela,q.carta,q.corpo,{dano,mata,desgaste:gasto(alvo,dano)}))
 const defende=(q,p,fichas,espolio)=>cenaDe(q,()=>peca().fx.violaoDefende(q.carta,q.corpo,{p,fichas,espolio}))
 async function pechincha(q,item){
  await cenaDe(q,async()=>{const url=await face(item),b=url&&await carta(url,q.pos.clone().add(V(3,2,-2)),{escala:.05,ms:0});try{await peca().fx.pechincha(b?.c,q.carta,q.corpo,{preco:item.price??2})}finally{await b?.tira()}})
 }
 // A viagem inteira só na primeira vez. Nas outras, a saída curta.
 const viajou=new Set()
 const andarilho=(q,destino,cheia)=>cenaDe(q,()=>peca().fx.andarilho(q.carta,q.corpo,{nome:destino,caminho:[doLugar(destino).setY(0)],cheia}))
 const sonhou=new Set()
 const sonhos=(q,nome,cheia)=>cenaDe(q,()=>peca().fx.sonhosSombrios(q.carta,q.corpo,{nome,cheia}))
 async function violao(q,quais){
  // Quem ouve fica à vista, mesmo no espaço dele. Sem corpo em 3D, as notas vão até o lugar da peça.
  const corpos=quais.map(j=>{const o=pessoas.get(j);return o?.corpo?.vivo?o:null})
  await cenaDe(q,()=>peca().fx.violaoDoPeter(q.carta,q.corpo,{alvos:quais.map((j,n)=>{const o=corpos[n],m=o?.corpo.dados.magia
   return {pos:o?o.pos.clone():doLugar(atual().players[j].spot).setY(0),cor:m&&m.map(v=>v*1.6),corpo:o?.corpo,peito:o&&(()=>o.corpo.pingente()),carta:o&&o!==q?o.carta:null}})}),corpos.filter(Boolean))
 }

 // Quem ele já convidou para ouvir. O servidor só mostra a conta, não os nomes.
 let ouvem=[]
 function passos(g,n,pedido){
  const l=[],acao=n.lastAction?.code,mesmo=!('seat' in n)||n.seat===g.seat,novos=n.players||g.players,mesa=n.table||g.table,t=g.test,q=g.question
  if(!acao||acao==='undo')return l
  // A última escolha pode passar a vez da tela para quem foi convidado, então o violão vem antes dessa conferência.
  if(acao==='answer'&&q?.title?.startsWith(VIOLAO+' · ')&&ehEle(g,q.seat)&&pessoa(q.seat)&&pedido?.m?.a==='answer'){
   if(pedido.m.value)ouvem.push(+pedido.m.value)
   if(!('question' in n?n.question:q)?.title?.startsWith(VIOLAO+' · ')){const p=pessoa(q.seat),quais=ouvem.filter(j=>g.players[j]);ouvem=[];if(quais.length)l.push(()=>violao(p,quais))}
  }
  if(!mesmo)return l
  const fora=c=>!mesa.some(x=>x.id===c.id&&x.spot),perde=c=>{const d=mesa.find(x=>x.id===c.id&&x.spot);return d?(d.damage||0)-(c.damage||0):(c.monster?.hp||1)-(c.damage||0)}
  // Com arma ou feitiço, vale a cena da carta. De mãos vazias, vão ele, o violão e o Duque.
  if(acao==='resolve'&&t?.name==='Atacar'&&!t.ability?.op&&pessoa(t.i)&&!g.bonuses?.some(b=>ARMAS[b])&&g.roll?.skill!=='Conhecimento'){
   const alvo=g.table.find(c=>c.id===t.id&&c.spot&&c.monster);if(alvo&&perde(alvo)>0)l.push(()=>ataca(pessoa(t.i),alvo,{dano:perde(alvo),mata:fora(alvo)}))
  }
  if(acao==='answer'&&q&&ehEle(g,q.seat)&&pessoa(q.seat)){
   const p=pessoa(q.seat),i=q.seat,titulo=q.title||'',valor=pedido?.m?.a==='answer'?String(pedido.m.value??''):null
   if(titulo.startsWith(PECHINCHA)){const item=g.table.find(c=>c.zone==='Vitrine'&&(valor?c.id===valor:!mesa.some(x=>x.id===c.id&&x.zone==='Vitrine')));if(item&&!mesa.some(x=>x.id===item.id&&x.zone==='Vitrine'))l.push(()=>pechincha(p,item))}
   if(titulo===SONHOS){const de=g.players[i],foco=valor?valor==='skip'?'':valor.split('|')[0]:(novos[i].focus||[]).find((f,j)=>f!==de.focus?.[j]);if(foco){const cheia=!sonhou.has(i);sonhou.add(i);l.push(()=>sonhos(p,foco,cheia))}}
  }
  const vai=mesa.find(c=>c.walkFrom&&c.encounter&&!g.table.some(x=>x.id===c.id&&x.walkFrom)),dono=vai&&(vai.owner??(n.turn??g.turn))
  if(vai&&pessoa(dono)){const cheia=!viajou.has(dono);viajou.add(dono);l.push(()=>andarilho(pessoa(dono),vai.encounter,cheia))}
  return l
 }

 // A cada quadro: o cigarro aceso e o Duque, que só aparece enquanto é dele.
 function passo(tocando){
  const g=atual(),{fx}=peca();if(!g||!fx.peter)return
  const corpos=[];for(const [i,q] of pessoas){if(!ehDele(q))continue;corpos.push(q.corpo);if(tocando())continue
   const p=g.players[i];q.corpo.poeDuque(!p.started||!!p.assets?.includes(DUQUE))}
  fx.peter.passo(corpos)
 }

 // Demonstrações: mostram o efeito no lugar dele, sem mexer na partida.
 async function demo(nome,g){
  const i=eu(),q=pessoa(i);if(!q)return
  const aqui=[...monstros].find(([,m])=>m.corpo?.vivo&&m.lugar===q.lugar)?.[0],m=g.table.find(c=>c.id===aqui)||g.table.find(c=>c.spot&&c.deck==='monstros'),tinha=q.corpo.duque
  const vizinho=(peca().vizinhos?.(q.lugar)||[])[0]||q.lugar,item=g.table.find(c=>c.zone==='Vitrine'&&(c.price??9)<=2)||g.table.find(c=>c.zone==='Vitrine')
  if(nome!=='so')q.corpo.poeDuque(true)
  try{await {ataca:()=>m&&ataca(q,m,{dano:2,mata:false}),mata:()=>m&&ataca(q,m,{dano:3,mata:!monstros.get(m.id)?.corpo?.vivo}),so:()=>{q.corpo.poeDuque(false);return m&&ataca(q,m,{dano:1,mata:false})},
   defende:()=>defende(q,q.pos.clone(),[[1.55,.75],[1.95,-.3]].map(([x,z])=>q.pos.clone().add(V(x,.03,z))),true),pechincha:()=>item&&pechincha(q,item),andarilho:()=>andarilho(q,vizinho,true),volta:()=>andarilho(q,vizinho,false),
   sonhos:()=>sonhos(q,'Influência',true),violao:()=>violao(q,g.players.map((_,j)=>j).slice(0,3)),
   atrasado:async()=>{q.corpo.espera('atrasada');await mov.espera(8200);q.corpo.espera('repouso');await mov.espera(900)}}[nome]?.()}finally{q.corpo.poeDuque(tinha)}
 }
 return {passos,defende,demo,ehEle,ehDele,passo}
}
