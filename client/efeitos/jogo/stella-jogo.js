// Stella no tabuleiro: descobre, na mensagem do servidor, quando ela usou uma habilidade dela e mostra antes do resultado.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {artURL} from '/platform.js'

const TRABALHO='A Trabalho',ROTA='Rota de Entregas',CAMINHAO='Caminhão de Entrega',CHUVA='Faça Chuva ou Faça Sol',BRUMAS='Atraída pelas Brumas'
export const DEMOS_DA_STELLA=[['stella-trabalho',TRABALHO+' · caminhão até outro espaço'],['stella-caminhao',CAMINHAO+' · dois espaços'],['stella-rota',ROTA],['stella-chuva',CHUVA],['stella-brumas',BRUMAS+' · cena'],['stella-brumas2',BRUMAS+' · versão curta'],['stella-defende','Defender · devolver ao remetente'],['stella-atrasada','Pose de atrasada']]

export function criarStellaDoJogo({C,M,mov,pessoas,peca,eu,ocupa,gira,doLugar,rota,lugarDe,assenta,recebe}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NOME='Stella Clark'
 const heroi=(g,i)=>C.people[g.players[i]?.hero]?.name,ehEle=(g,i)=>heroi(g,i)===NOME
 const pessoa=i=>{const q=pessoas.get(i);return q?.corpo?.vivo?q:null}
 const ehDela=q=>q?.corpo?.vivo&&q.corpo.dados.arquivo==='stella'
 const cenaDe=async(q,faz)=>{const foco=q.pos.clone();ocupa({pessoa:q.quem,foco});try{await faz(foco)}finally{ocupa(false);if(q.corpo?.vivo)gira(q,q.luta?1.12:.42,500)}}
 const icone=async n=>n&&peca().textura(artURL(n+'.webp')).catch(()=>null)
 let vista=false
 // Ela some e reaparece no espaço de onde o caminhão vai sair.
 const some=async(q,faz)=>{const u=q.corpo.u.uDissolve;await mov.anima(260,k=>u.value=k);faz();mov.anima(420,k=>u.value=1-k)}

 // Ela dirige até o destino. junto: quem vai de carona. O estado novo já encontra todos no lugar.
 const viagem=(q,destino,{titulo,junto=[],busca}={})=>cenaDe(q,async foco=>{
  const {fx}=peca(),antes=busca||q.lugar,nomes=rota(antes,destino,q);if(busca)await some(q,()=>assenta(q,doLugar(busca).add(V(.9,0,.2))))
  const levados=junto.map(pessoa).filter(Boolean).map(o=>({o,corpo:o.corpo,de:o.pos.clone()}))
  // Todos já contam como chegados antes de medir, para cada um ganhar o próprio canto do espaço.
  for(const o of [q,...levados.map(l=>l.o)])o.lugar=destino
  const fim=lugarDe(q);for(const l of levados)l.ate=lugarDe(l.o)
  let abriu=false
  try{
   await fx.passeioDeCaminhao(q.carta,q.corpo,{titulo,pontos:[q.pos.clone(),...nomes.slice(0,-1).map(doLugar),fim],aoMover:p=>{if(!abriu){abriu=true;recebe(q,destino,antes,levados.map(l=>l.o))}for(const o of [q,...levados.map(l=>l.o)])assenta(o,p);foco.copy(p)},passageiros:levados.map(l=>({corpo:l.corpo,de:l.de,ate:l.ate,aoMover:p=>assenta(l.o,p)}))})
   assenta(q,fim);for(const l of levados)assenta(l.o,l.ate)
  }finally{q.corpo.solta?.();for(const l of levados)l.corpo.solta?.()}
 })
 const rotaDeEntregas=(q,foco)=>cenaDe(q,async()=>peca().fx.rotaDeEntregas(q.carta,q.corpo,{nome:foco,icone:await icone(foco)}))
 const chuva=q=>cenaDe(q,async()=>peca().fx.chuvaOuSol(q.carta,q.corpo,{icone:await icone('Determinação')}))
 // A cena de tela cheia fica para o primeiro chamado da partida; depois a versão curta conta a mesma história na mesa.
 const brumas=(q,cheia=!vista)=>cenaDe(q,async()=>{vista=true;const junto=[...pessoas.values()].filter(o=>o!==q&&o.lugar===q.lugar&&o.pos);await peca().fx.brumas(q.carta,q.corpo,{cheia,lado:junto.some(o=>o.pos.x>q.pos.x)?junto.some(o=>o.pos.x<q.pos.x)?1:-1:1})})
 const defende=(q,p,fichas,espolio)=>cenaDe(q,()=>peca().fx.devolve(q.carta,q.corpo,{p,fichas,espolio}))

 const novosFocos=(a,b)=>{const l=[...b];for(const k of a){const i=l.indexOf(k);if(i>=0)l.splice(i,1)}return l}
 // Devolve as cenas desta mensagem, na ordem em que devem acontecer.
 function passos(g,n,f){
  const l=[],acao=n.lastAction?.code;if(!n.players||!acao||acao==='undo'||!peca().fx.stella?.caminhao.pronto)return l
  const i=g.players.findIndex((p,j)=>ehEle(g,j)&&!p.defeated),q=i>=0&&pessoa(i);if(!q)return l
  const a=g.players[i],d=n.players[i],pergunta=g.question,titulo=pergunta?.title||'',dela=pergunta?.seat===i||pergunta?.seat==null,mudou=d.spot!==a.spot&&!!M.spots[d.spot]&&!g.astral
  if(mudou){
   const usou=(d.used||[]).filter(u=>!(a.used||[]).includes(u)),tem=g.table.some(c=>c.owner===i&&c.name?.startsWith(CAMINHAO))||(a.assets||[]).includes(CAMINHAO)
   if(acao==='answer'&&dela&&titulo.includes(TRABALHO))l.push(()=>viagem(q,d.spot,{titulo:TRABALHO+'!'}))
   else if(acao==='answer'&&dela&&titulo.includes(CAMINHAO)||acao==='opportunity'&&tem&&!usou.includes('Mover'))l.push(()=>viagem(q,d.spot))
   if(l.length)ultima={de:a.spot,para:d.spot}
   else ultima=null
  }else if(acao==='answer'&&titulo.includes(CAMINHAO)&&!dela){
   // Alguém aceitou a carona: o caminhão volta para buscar, com ela ao volante.
   const j=pergunta.seat,o=n.players[j];if(o&&o.spot!==g.players[j].spot&&o.spot===d.spot&&pessoa(j)&&ultima)l.push(()=>viagem(q,d.spot,{junto:[j],busca:g.players[j].spot}))
  }
  if(acao==='answer'&&dela&&titulo.includes(ROTA)){const novo=novosFocos(a.focus,d.focus)[0];if(novo)l.push(()=>rotaDeEntregas(q,novo))}
  const extra=(n.roll?.extra||0)-(g.roll?.extra||0)
  if(['activate','reroll'].includes(acao)&&extra>0&&n.roll?.i===i&&a.focus.filter(k=>k==='Determinação').length>d.focus.filter(k=>k==='Determinação').length)l.push(()=>chuva(q))
  if(acao==='answer'&&dela&&titulo.startsWith(BRUMAS)&&f?.valor!=='normal'){
   const conta=t=>t.filter(t=>t.type==='Perdição'&&t.spot===a.spot).length
   if(d.stats.Sanidade<a.stats.Sanidade||conta(n.tokens||g.tokens)>conta(g.tokens))l.push(()=>brumas(q))
  }
  return l
 }
 let ultima=null

 // Demonstrações: mostram o efeito no lugar dela e devolvem tudo como estava.
 async function demo(nome,g){
  const q=pessoa(eu());if(!q)return
  const casa=q.lugar,ida=n=>{let a=casa;const vi=new Set([a]);for(let k=0;k<n;k++){const v=(M.adjacent[a]||[]).find(x=>M.spots[x]&&!vi.has(x));if(!v)break;vi.add(v);a=v}return a}
  const longe=()=>Object.keys(M.spots).filter(n=>M.adjacent[n]?.length&&n!==casa).map(n=>[n,rota(casa,n,q).length]).filter(x=>x[1]>=3&&x[1]<=5).sort((a,b)=>b[1]-a[1])[0]?.[0]||ida(3)
  const passeia=async(d,o)=>{await viagem(q,d,o);await mov.espera(500);q.lugar=casa;await viagem(q,casa,o)}
  return {trabalho:()=>passeia(longe(),{titulo:TRABALHO+'!'}),caminhao:()=>passeia(ida(2),{junto:g.players.map((p,j)=>j).filter(j=>j!==eu()&&pessoa(j)?.lugar===casa).slice(0,2)}),rota:()=>rotaDeEntregas(q,'Influência'),chuva:()=>chuva(q),brumas:async()=>{await brumas(q,true);await peca().mapa.perdicoes([q.pos.clone().add(V(1.2,.03,.5))])},brumas2:async()=>{await brumas(q,false);await peca().mapa.perdicoes([q.pos.clone().add(V(1.2,.03,.5))])},
   defende:()=>defende(q,q.pos.clone(),[[1.25,.65],[1.7,-.35]].map(([x,z])=>q.pos.clone().add(V(x,.03,z))),true),atrasada:async()=>{q.corpo.espera('atrasada');await mov.espera(6000);q.corpo.espera(q.luta?'alerta':'repouso');await mov.espera(900)}}[nome]?.()
 }
 return {passos,ehDela,defende,demo,ehEle}
}
