// Diana Stanley no tabuleiro: descobre, na mensagem do servidor, quando ela usou o amuleto, chamou a tempestade ou trocou sanidade por perdições.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {Carta,DEITADA} from '../carta.js'
import {aSos} from './a-sos.js'
import {ARMAS} from './gatilhos.js'

const AMULETO='Amuleto Roubado',CHAME='Chame a Tempestade',OBSCURO='Conhecimento Obscuro',PRATICAS='Práticas Proibidas'
export const DEMOS_DA_DIANA=[['diana-ataca','Atacar com o punhal'],['diana-amuleto',AMULETO],['diana-chame',CHAME],['diana-chamefora',CHAME+' · sem lugar para a perdição'],['diana-obscuro',OBSCURO],['diana-praticas1',PRATICAS+' · 1 horror'],['diana-praticas2',PRATICAS+' · 2 horrores'],['diana-defende','Defender com a vela'],['diana-atrasada','Atrasada']]

export function criarDianaDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes,cartas,atual,doLugar,folha}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const ehEle=(g,i)=>C.people[g.players[i]?.hero]?.name==='Diana Stanley',ehDela=q=>!!q?.corpo?.vivo&&q.corpo.dados.arquivo==='diana'&&!!peca()?.fx.dianaDefende
 const pessoa=i=>{const q=pessoas.get(i);return ehDela(q)?q:null}
 const cenaDe=async(q,faz)=>{ocupa({pessoa:q.quem,foco:q.pos.clone()});abre(q.lugar);const juntos=aSos(mov,pessoas,q.lugar,q);try{await faz()}finally{juntos();ocupa(false);if(q.corpo?.vivo)gira(q,q.luta?1.12:.42,500)}}
 // As peças de papelão dos monstros do espaço saem da frente da câmera.
 function abre(lugar){for(const c of atual().table)if(c.spot&&c.spot===lugar&&!monstros.get(c.id)?.corpo?.vivo)ausentes.add(c.id)}
 async function carta(url,p,{escala=.8}={}){
  const {cena,comum,textura,cartas}=peca(),t=await textura(url),c=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.35});cartas.add(c)
  c.poe({pos:p,quat:DEITADA,escala});c.casa=p.clone()
  return {c,async tira(){await mov.anima(320,k=>c.u.uDissolve.value=Math.max(c.u.uDissolve.value,k));cartas.delete(c);c.descarta()}}
 }
 const gasto=(alvo,dano)=>Math.min(1,((alvo.damage||0)+dano)/(alvo.monster?.hp||1))
 const amuleto=q=>cenaDe(q,()=>peca().fx.amuletoRoubado(q.carta,q.corpo))
 const praticas=(q,n,fichas)=>cenaDe(q,()=>peca().fx.praticasProibidas(q.carta,q.corpo,{n,fichas,folha:folha()}))
 const defende=(q,p,fichas,espolio)=>cenaDe(q,()=>peca().fx.dianaDefende(q.carta,q.corpo,{p,fichas,espolio}))
 // Quem apanha: o corpo em 3D, quando existe, ou a carta do monstro emprestada para a cena.
 const ataca=(q,alvo,{dano,mata})=>cenaDe(q,async()=>{
  const m=monstros.get(alvo.id);let b=null,ela=m?.corpo?.vivo&&m.lugar===q.lugar?m.carta:null
  if(!ela){const url=await Promise.resolve(carregaCarta(alvo)).catch(()=>'');if(!url)return;ausentes.add(alvo.id);b=await carta(url,q.pos.clone().add(V(2.15,.03,-.25)),{escala:.95});ela=b.c}
  try{await peca().fx.dianaAtaca(ela,q.carta,q.corpo,{dano,mata,desgaste:gasto(alvo,dano)})}finally{await b?.tira()}
 })
 // Cada monstro de lá aparece com o corpo em 3D, quando existe, ou com a carta emprestada para a cena.
 const chame=(q,lugar,feridos,ficha)=>cenaDe(q,async()=>{
  const p=doLugar(lugar).setY(0),emprestadas=[],alvos=[];abre(lugar)
  // O chão fica limpo, para o desenho do raio aparecer inteiro. As fichas de lá voltam no fim da cena.
  for(const f of atual().tokens)if(f.spot===lugar)ausentes.add(f.id)
  // Quem está no espaço atingido sai da frente do raio, menos ela, se for o mesmo lugar.
  const juntos=lugar===q.lugar?()=>{}:aSos(mov,pessoas,lugar,q)
  try{
   for(const [i,{alvo,dano,mata}] of feridos.slice(0,4).entries()){
    const m=monstros.get(alvo.id);let ela=m?.corpo?.vivo&&m.lugar===lugar?m.carta:null
    if(!ela){const url=await Promise.resolve(carregaCarta(alvo)).catch(()=>'');if(!url)continue;ausentes.add(alvo.id);const b=await carta(url,p.clone().add(V([1.75,-1.75,2.9,-2.9][i],.03,i<2?-.35:-.9)),{escala:.85});emprestadas.push(b);ela=b.c}
    alvos.push({alvo:ela,dano,mata,desgaste:gasto(alvo,dano)})
   }
   await peca().fx.chameATempestade(q.carta,q.corpo,{destino:p,alvos,ficha,folha:folha()})
  }finally{juntos();await Promise.all(emprestadas.map(b=>b.tira()))}
 })

 // Cada passo diz em `fichas` as perdições que ele mesmo mostra e recebe os lugares onde elas vão pousar.
 function passos(g,n,pedido){
  const l=[],acao=n.lastAction?.code,mesmo=!('seat' in n)||n.seat===g.seat,mesa=n.table||g.table,t=g.test,q=g.question
  if(!mesmo||!acao||acao==='undo')return l
  const novas=lugar=>(n.tokens||g.tokens).filter(x=>x.type==='Perdição'&&x.spot===lugar&&!g.tokens.some(y=>y.id===x.id))
  const fora=c=>!mesa.some(x=>x.id===c.id&&x.spot),perde=c=>{const d=mesa.find(x=>x.id===c.id&&x.spot);return d?(d.damage||0)-(c.damage||0):(c.monster?.hp||1)-(c.damage||0)}
  const passo=(faz,fichas=[])=>l.push(Object.assign(faz,{fichas:fichas.map(f=>f.id)}))
  // Com arma ou feitiço, vale a cena da carta. De mãos vazias, vai o punhal que ela sempre carrega.
  if(acao==='resolve'&&t?.name==='Atacar'&&!t.ability?.op&&pessoa(t.i)&&!g.bonuses?.some(b=>ARMAS[b])&&g.roll?.skill!=='Conhecimento'){
   const alvo=g.table.find(c=>c.id===t.id&&c.spot&&c.monster);if(alvo&&perde(alvo)>0)passo(()=>ataca(pessoa(t.i),alvo,{dano:perde(alvo),mata:fora(alvo)}))
  }
  if(acao==='activate'){
   const i=g.turn,r=(g.resources||[]).find(r=>r.id===pedido?.m?.id||r.id===pedido?.m?.resource)
   if(r?.name===AMULETO&&pessoa(i))passo(()=>amuleto(pessoa(i)))
  }
  if(acao==='resolve'&&t?.ability?.op==='tempest'&&t.ability.place&&pessoa(t.i)){
   const lugar=t.ability.place,feridos=g.table.filter(c=>c.spot===lugar&&c.monster).map(alvo=>({alvo,dano:Math.max(0,perde(alvo)),mata:fora(alvo)})),f=novas(lugar).slice(0,1)
   passo(p=>chame(pessoa(t.i),lugar,feridos,p[0]||null),f)
  }
  if(acao==='answer'&&q?.title?.startsWith(PRATICAS+' · ')&&pessoa(q.seat)){
   const f=novas(g.players[q.seat].spot),valor=pedido?.m?.a==='answer'?+pedido.m.value||0:f.length
   if(valor)passo(p=>praticas(pessoa(q.seat),valor,p),f.slice(0,valor))
  }
  return l
 }

 // Demonstrações: mostram o efeito no lugar dela, sem mexer na partida.
 async function demo(nome,g){
  const i=eu(),q=pessoa(i);if(!q)return
  const m=g.table.find(c=>c.spot&&c.deck==='monstros'&&c.spot!==q.lugar)||g.table.find(c=>c.spot&&c.deck==='monstros'),longe=m?.spot||(peca().vizinhos?.(q.lugar)||[])[0]||q.lugar
  const feridos=m?[{alvo:m,dano:1,mata:false}]:[],perto=l=>l.map(([x,z])=>q.pos.clone().add(V(x,.03,z)))
  await {ataca:()=>m&&ataca(q,m,{dano:1,mata:!monstros.get(m.id)?.corpo?.vivo}),amuleto:()=>amuleto(q),chame:()=>chame(q,longe,feridos,doLugar(longe).setY(.03)),chamefora:()=>chame(q,longe,feridos,null),
   obscuro:()=>cartas.demo({usa:'obscuro',nome:OBSCURO,quem:i,valores:[4,3,1,4,2],quais:[0,3],novos:[5,5]}),praticas1:()=>praticas(q,1,perto([[1.05,.55]])),praticas2:()=>praticas(q,2,perto([[1.05,.55],[-1.05,.6]])),
   defende:()=>defende(q,q.pos.clone(),perto([[1.55,.75],[1.95,-.3]]),true),
   atrasada:async()=>{const volta=peca().fx.mapa.olhar(q.pos.clone(),[.9,1.5,3.5],[0,.62,0],{ms:900,fov:36});q.corpo.espera('atrasada');await mov.espera(8200);q.corpo.espera('repouso');await mov.espera(700);await volta(700)}}[nome]?.()
 }
 return {passos,defende,demo,ehEle,ehDela}
}
