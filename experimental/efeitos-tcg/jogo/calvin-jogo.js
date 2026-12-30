// Calvin no tabuleiro: descobre, na mensagem do servidor, quando ele usou uma habilidade dele e mostra antes do resultado.
// Só compara o estado antigo com o novo. Nenhuma regra é decidida aqui.
import * as T from 'three'
import {artURL} from '/platform.js'
import {Carta,DEITADA} from '../carta.js'

const PUNHAL='Punhal Espiritual',FIM='Até o Fim dos Tempos',AMIGO='Amigo de Verdade',VOZ='A Voz do Mensageiro'
export const DEMOS_DO_CALVIN=[['calvin-ataca','Atacar com o Punhal'],['calvin-defende','Defender com o Punhal'],['calvin-fim','Até o Fim dos Tempos'],['calvin-alivia','Acerto de Contas da carta'],['calvin-amigo',AMIGO],['calvin-voz',VOZ]]

export function criarCalvinDoJogo({C,mov,pessoas,monstros,peca,eu,ocupa,gira,carregaCarta,ausentes}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lista=(n,tipo)=>Array(Math.max(0,n)).fill(tipo)
 const nomeDe=c=>c.name?.split(' - ')[0],heroi=(g,i)=>C.people[g.players[i]?.hero]?.name
 const pessoa=i=>{const q=pessoas.get(i);return q?.corpo?.vivo?q:null}
 const ehEle=(g,i)=>heroi(g,i)==='Calvin Wright'

 // Uma carta emprestada para a cena: ela entra com luz e sai no fim.
 async function carta(url,p,{escala=.8}={}){
  const {cena,comum,textura,cartas}=peca(),t=await textura(url),c=new Carta(cena,comum,{frente:t,verso:t,arte:[0,.5,1,1],foil:.35});cartas.add(c)
  c.poe({pos:p,quat:DEITADA,escala});c.casa=p.clone();c.u.uDissolve.value=1
  await mov.anima(380,k=>c.u.uDissolve.value=1-k)
  return {c,async tira(){await mov.anima(320,k=>c.u.uDissolve.value=Math.max(c.u.uDissolve.value,k));cartas.delete(c);c.descarta()}}
 }
 const doBem=(nome,q)=>carta(artURL(C.assets[nome].image),q.pos.clone().add(V(-1.15,.03,1.05)),{escala:.62})
 const cenaDe=async(q,faz)=>{ocupa({pessoa:q.quem,foco:q.pos.clone()});try{await faz()}finally{ocupa(false);if(q.corpo?.vivo)gira(q,q.luta?1.12:.42,500)}}

 async function ataca(q,alvo,{dano,mata}){
  await cenaDe(q,async()=>{
   const m=monstros.get(alvo.id),url=await Promise.resolve(carregaCarta(alvo)).catch(()=>''),tex=url&&await peca().textura(url).catch(()=>null)
   let emprestada=null,ela=m?.corpo?.vivo&&m.lugar===q.lugar?m.carta:null
   if(!ela){if(!url)return;ausentes.add(alvo.id);emprestada=await carta(url,q.pos.clone().add(V(2.15,.03,-.25)),{escala:.95});ela=emprestada.c}
   const vida=alvo.monster?.hp||1
   try{await peca().fx.punhalAtaca(null,ela,q.carta,q.corpo,{dano,mata,desgaste:Math.min(1,((alvo.damage||0)+dano)/vida),arte:tex?{tex,parte:[.03,.46,.97,.84]}:undefined})}
   finally{await emprestada?.tira()}
  })
 }
 const defende=(q,p,fichas,espolio)=>cenaDe(q,()=>peca().fx.punhalDefende(null,q.carta,q.corpo,{p,fichas,espolio}))
 // A cena de tela cheia fica para o golpe que derrubaria qualquer outra carta.
 const fim=(q,{dano,horror,cheia})=>cenaDe(q,async()=>{const b=await doBem(FIM,q);try{await peca().fx.fimDosTempos(b.c,q.carta,q.corpo,{dano,horror,cheia})}finally{await b.tira()}})
 const alivia=(q,{dano,horror})=>cenaDe(q,async()=>{const b=await doBem(FIM,q);try{await peca().fx.fimAlivia(b.c,q.carta,q.corpo,{dano,horror})}finally{await b.tira()}})
 // O amigo pode estar em qualquer espaço. Longe dali, quem aparece ao lado do Calvin é o retrato dele.
 const amigo=(q,j,imagem,{vem,vai})=>cenaDe(q,async()=>{
  const o=imagem?null:pessoa(j),perto=o&&o.lugar===q.lugar,b=perto?null:await carta(await imagem||artURL(retrato(j)),q.pos.clone().add(q.luta?V(-2.5,.03,.15):V(2.7,.03,-.3)),{escala:.85})
  try{await peca().fx.amigoDeVerdade(q.carta,q.corpo,perto?o.carta:b.c,perto?o.corpo:null,{vem,vai})}finally{await b?.tira()}
 })
 let atual=null
 const retrato=j=>C.people[atual.players[j].hero].portrait
 const voz=q=>cenaDe(q,()=>peca().fx.vozDoMensageiro(null,q.carta,q.corpo,{valores:null}))

 // Devolve as cenas desta mensagem, na ordem em que devem acontecer.
 function passos(g,n,f){
  const l=[],acao=n.lastAction?.code,mesmo=!('seat' in n)||n.seat===g.seat,novos=n.players||g.players;atual=g
  if(!mesmo||!acao||acao==='undo')return l
  // Ataque com o Punhal: o teste era de ataque, a carta entrou na conta e o alvo perdeu vida.
  const t=g.test
  if(acao==='resolve'&&t?.name==='Atacar'&&ehEle(g,t.i)&&g.bonuses?.includes(PUNHAL)&&pessoa(t.i)){
   const antes=g.table.find(c=>c.id===t.id),depois=(n.table||g.table).find(c=>c.id===t.id&&c.spot)
   if(antes?.spot&&antes.monster){const dano=depois?(depois.damage||0)-(antes.damage||0):antes.monster.hp-(antes.damage||0);if(dano>0)l.push(()=>ataca(pessoa(t.i),antes,{dano,mata:!depois}))}
  }
  // Troca de fichas com outro investigador, ou com um aliado depois da escolha.
  const ele=g.players.findIndex((_,i)=>ehEle(g,i)),q=ele>=0&&pessoa(ele)
  if(!q)return l
  const a=g.players[ele].stats,d=novos[ele].stats,vida=a.Vida-d.Vida,mente=a.Sanidade-d.Sanidade
  const troca=()=>({vem:[...lista(vida,'dano'),...lista(mente,'horror')],vai:[...lista(-vida,'dano'),...lista(-mente,'horror')]})
  if(vida||mente){
   const j=g.players.findIndex((p,i)=>i!==ele&&(p.stats.Vida!==novos[i].stats.Vida||p.stats.Sanidade!==novos[i].stats.Sanidade))
   if(acao==='exchange'&&j>=0)l.push(()=>amigo(q,j,null,troca()))
   else if(acao==='answer'&&g.question?.title?.startsWith(AMIGO)){
    const nome=g.question.options.find(o=>o[0]===f?.valor)?.[1]?.split(' · ')[0],dele=g.table.find(c=>c.owner!=null&&nomeDe(c)===nome),img=C.assets[nome]?.image
    if(nome)l.push(()=>amigo(q,ele,dele?carregaCarta(dele):img&&artURL(img),troca()))
   }
  }
  // A Voz do Mensageiro: quem avisa é o pedido que saiu daqui, porque a resposta traz só os dados novos.
  if(f?.voz&&['activate','reroll','answer'].includes(acao)&&g.seat===ele)l.push(()=>voz(q))
  // Até o Fim dos Tempos recebe ou solta fichas.
  const de=r=>r?.find(r=>r.name===FIM),x=de(g.resources),y=n.resources&&de(n.resources)
  if(x&&y&&(g.seat??eu())===ele){
   const dano=(y.damage||0)-(x.damage||0),horror=(y.horror||0)-(x.horror||0)
   if(dano>0||horror>0)l.push(()=>fim(q,{dano:Math.max(0,dano),horror:Math.max(0,horror),cheia:y.damage>=y.hp||y.horror>=y.san}))
   else if(dano<0||horror<0)l.push(()=>alivia(q,{dano:Math.max(0,-dano),horror:Math.max(0,-horror)}))
  }
  return l
 }
 const comPunhal=(g,q)=>q?.corpo?.vivo&&q.corpo.dados.arma===PUNHAL&&!!g.bonuses?.includes(PUNHAL)

 // Demonstrações: mostram o efeito no lugar dele, sem mexer na partida.
 function demo(nome,g){
  atual=g;const q=pessoa(eu());if(!q)return
  const aqui=[...monstros].find(([,m])=>m.corpo?.vivo&&m.lugar===q.lugar)?.[0],m=g.table.find(c=>c.id===aqui)||g.table.find(c=>c.spot&&c.deck==='monstros'),j=g.players.findIndex((_,i)=>i!==eu())
  return {ataca:()=>m&&ataca(q,m,{dano:2,mata:false}),defende:()=>defende(q,q.pos.clone(),[[1.25,.65],[1.7,-.3]].map(([x,z])=>q.pos.clone().add(V(x,.03,z))),true),
   fim:()=>fim(q,{dano:1,horror:1,cheia:true}),alivia:()=>alivia(q,{dano:1,horror:1}),amigo:()=>amigo(q,Math.max(0,j),j<0?artURL(C.people.agnes.portrait):null,{vem:['dano'],vai:['horror']}),voz:()=>voz(q)}[nome]?.()
 }
 return {passos,comPunhal,defende,demo,ehEle}
}
