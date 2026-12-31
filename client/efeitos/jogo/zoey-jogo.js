// Zoey no tabuleiro: descobre, na mensagem do servidor, quando ela usou a faca, o crucifixo ou o chamado e mostra antes do resultado.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {artURL} from '/platform.js'
import {Carta,DEITADA} from '../carta.js'
import {aSos} from './a-sos.js'

const FACA='Faca de Chefe de Cozinha',CRUZ='Crucifixo da Zoey',ARMA='Arma Enfeitiçada',CHAMADO='Atender ao Chamado',N_CRUZ=708200
export const DEMOS_DA_ZOEY=[['zoey-ataca','Atacar com a faca'],['zoey-defende','Defender com a faca'],['zoey-cruz',CRUZ],['zoey-quebra',CRUZ+' · último uso'],['zoey-apaga',CRUZ+' · sem sucesso'],['zoey-enfeitica',ARMA],['zoey-outra',ARMA+' · em outra arma'],['zoey-rerrola',ARMA+' · rerrolar'],['zoey-chamado',CHAMADO],['zoey-atrasada','Atrasada']]

export function criarZoeyDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,cartas,atual,tocando}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),heroi=(g,i)=>C.people[g.players[i]?.hero]?.name
 const ehEle=(g,i)=>heroi(g,i)==='Zoey Samaras',ehDela=q=>!!q?.corpo?.vivo&&q.corpo.dados.arquivo==='zoey'&&!!peca()?.fx.facaDefende
 const pessoa=i=>{const q=pessoas.get(i);return ehDela(q)?q:null}
 // A associação só chega à tela de quem empunha a arma. Quando a mesa mostra outro lugar, vale o que se viu por último.
 const encantos=new Map()
 const naFaca=(g,i)=>{if((g.seat??eu())===i)encantos.set(i,(g.resources||[]).some(r=>r.id==='enchantment:'+i&&r.weaponID==='base:'+FACA));return !!encantos.get(i)}
 const cenaDe=async(q,faz)=>{ocupa({pessoa:q.quem,foco:q.pos.clone()});abre(q);const juntos=aSos(mov,pessoas,q.lugar,q);try{await faz()}finally{juntos();ocupa(false);if(q.corpo?.vivo)gira(q,q.luta?1.12:.42,500)}}
 // As peças de papelão dos monstros do mesmo espaço saem da frente da câmera.
 function abre(q){for(const c of atual().table)if(c.spot&&c.spot===q.lugar&&!monstros.get(c.id)?.corpo?.vivo)ausentes.add(c.id)}
 async function carta(url,p,{escala=.8}={}){
  const {cena,comum,textura,cartas}=peca(),t=await textura(url),c=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.35});cartas.add(c)
  c.poe({pos:p,quat:DEITADA,escala});c.casa=p.clone();c.u.uDissolve.value=1;await mov.anima(380,k=>c.u.uDissolve.value=1-k)
  return {c,async tira(){await mov.anima(320,k=>c.u.uDissolve.value=Math.max(c.u.uDissolve.value,k));cartas.delete(c);c.descarta()}}
 }
 // Quem apanha: o corpo em 3D, quando existe, ou a carta do monstro emprestada para a cena.
 async function comAlvo(q,alvo,faz){
  await cenaDe(q,async()=>{
   const m=monstros.get(alvo.id);let emprestada=null,ela=m?.corpo?.vivo&&m.lugar===q.lugar?m.carta:null
   if(!ela){const url=await Promise.resolve(carregaCarta(alvo)).catch(()=>'');if(!url)return;ausentes.add(alvo.id);emprestada=await carta(url,q.pos.clone().add(V(2.15,.03,-.25)),{escala:.95});ela=emprestada.c}
   try{await faz(ela)}finally{await emprestada?.tira()}
  })
 }
 const gasto=(alvo,dano)=>Math.min(1,((alvo.damage||0)+dano)/(alvo.monster?.hp||1))
 const ataca=(q,alvo,{dano,mata,encantada})=>comAlvo(q,alvo,ela=>peca().fx.facaAtaca(ela,q.carta,q.corpo,{dano,mata,encantada,desgaste:gasto(alvo,dano)}))
 const crucifixo=(q,alvo,{dano,mata,vida})=>comAlvo(q,alvo,async ela=>{
  const b=await carta(artURL(C.assets[CRUZ].image),q.pos.clone().add(V(-1.75,.03,-1.5)),{escala:.7});q.corpo.semCruz=false
  try{await peca().fx.crucifixo(b.c,ela,q.carta,q.corpo,{dano,mata,vida,desgaste:dano?gasto(alvo,dano):undefined})}finally{await b.tira()}
 })
 const defende=(q,p,fichas,espolio)=>cenaDe(q,()=>peca().fx.facaDefende(q.carta,q.corpo,{p,fichas,espolio}))
 const chamado=(q,limpa)=>cenaDe(q,()=>peca().fx.chamado(q.carta,q.corpo,{limpa}))

 // Quem derrubou um monstro de elite nesta rodada e ainda pode atender ao chamado.
 const deve=new Map()
 function passos(g,n){
  const l=[],acao=n.lastAction?.code,mesmo=!('seat' in n)||n.seat===g.seat,novos=n.players||g.players,mesa=n.table||g.table,t=g.test
  if(!mesmo||!acao||acao==='undo')return l
  const fora=c=>!mesa.some(x=>x.id===c.id&&x.spot),perde=c=>{const d=mesa.find(x=>x.id===c.id&&x.spot);return d?(d.damage||0)-(c.damage||0):(c.monster?.hp||1)-(c.damage||0)}
  if(acao==='resolve'&&t&&pessoa(t.i)){
   const q=pessoa(t.i),alvo=g.table.find(c=>c.id===(t.library===N_CRUZ?t.target:t.id)&&c.spot&&c.monster)
   if(alvo&&t.name==='Atacar'&&!t.ability?.op&&g.bonuses?.includes(FACA)&&perde(alvo)>0)l.push(()=>ataca(q,alvo,{dano:perde(alvo),mata:fora(alvo),encantada:naFaca(g,t.i)}))
   // O crucifixo já pagou o dano antes do teste. Se ele não está mais com ela, foi o último uso.
   if(alvo&&t.library===N_CRUZ){const r=(n.resources||g.resources||[]).find(r=>r.name===CRUZ);l.push(()=>crucifixo(q,alvo,{dano:Math.max(0,perde(alvo)),mata:fora(alvo),vida:novos[t.i].assets?.includes(CRUZ)?Math.max(1,(r?.hp||3)-(r?.damage||0)):0}))}
  }
  const caiu=g.table.some(c=>c.spot&&c.monster?.elite&&fora(c)),autor=t?.i??g.turn
  if(caiu&&ehEle(g,autor))deve.set(autor,n.round??g.round)
  for(const [i,rodada] of deve){
   const a=g.players[i]?.condition,b=novos[i]?.condition
   if(a!==b&&(b==='Abençoado'||a==='Amaldiçoado'&&!b)){deve.delete(i);if(pessoa(i))l.push(()=>chamado(pessoa(i),b!=='Abençoado'))}
   else if((n.round??g.round)>rodada+1)deve.delete(i)
  }
  return l
 }

 // A cada quadro: o aço aceso e a cruz seguem o estado da partida, menos durante uma cena.
 function passo(){
  const g=atual(),{fx}=peca();if(!g||!fx.zoey)return
  const corpos=[];for(const [i,q] of pessoas){if(!ehDela(q))continue;corpos.push(q.corpo);if(tocando())continue
   q.corpo.encanto=naFaca(g,i)?.55:0;const p=g.players[i];q.corpo.semCruz=p.choice===0&&p.started&&!p.assets?.includes(CRUZ)&&g.test?.library!==N_CRUZ}
  fx.zoey.passo(corpos)
 }

 // Demonstrações: mostram o efeito no lugar dela, sem mexer na partida.
 async function demo(nome,g){
  const i=eu(),q=pessoa(i);if(!q)return
  const aqui=[...monstros].find(([,m])=>m.corpo?.vivo&&m.lugar===q.lugar)?.[0],m=g.table.find(c=>c.id===aqui)||g.table.find(c=>c.spot&&c.deck==='monstros')
  await {ataca:()=>m&&ataca(q,m,{dano:2,mata:false,encantada:naFaca(g,i)}),defende:()=>defende(q,q.pos.clone(),[[1.25,.65],[1.7,-.3]].map(([x,z])=>q.pos.clone().add(V(x,.03,z))),true),
   cruz:()=>m&&crucifixo(q,m,{dano:2,mata:false,vida:2}),quebra:()=>m&&crucifixo(q,m,{dano:1,mata:false,vida:0}),apaga:()=>m&&crucifixo(q,m,{dano:0,mata:false,vida:1}),
   enfeitica:()=>cartas.demo({usa:'enfeitica',nome:ARMA,quem:i,naFaca:true,arma:FACA}),outra:()=>cartas.demo({usa:'enfeitica',nome:ARMA,quem:i,naFaca:false,arma:'Thompson .45',armaCarta:g.table.find(c=>c.key==='itens-3')?.id}),
   rerrola:()=>cartas.demo({usa:'encantoDados',nome:ARMA,quem:i,valores:[2,5,1,3,4],quais:[0,2,3],novos:[6,4,5]}),chamado:()=>chamado(q,false),
   atrasada:async()=>{q.corpo.espera('atrasada');await mov.espera(6400);q.corpo.espera('repouso');await mov.espera(900)}}[nome]?.()
 }
 return {passos,defende,demo,ehEle,ehDela,passo}
}
