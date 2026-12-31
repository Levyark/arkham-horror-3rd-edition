// Liga os efeitos à partida. O tabuleiro e a conexão passam por aqui.
// Tudo o que a interface mostra continua vindo das mensagens do servidor. A ponte apenas decide quando elas aparecem.
// Se os efeitos não carregarem, ou estiverem desligados, o jogo segue igual, sem eles.
import {board as tabuleiro,colors} from '/board.js'
import {connectTable as conecta,settings} from '/platform.js'
import {pagamento} from './gatilhos.js'
export {colors}

const busca=new URLSearchParams(location.search),teste=busca.has('teste')
// Os testes do tabuleiro (?e2e) medem a mesa sozinha.
const ligado=()=>settings.stage!=='off'&&(teste||!busca.has('e2e'))
let palco=null,pedido=null,emCena=false

export function connectTable(entrada,aoReceber,aoCair){
 const fila=[]
 let pergunta=null
 const recebe=m=>{
  // Imagens, dados e avisos passam direto. Só o estado do jogo espera a vez.
  if(!m.patch&&!m.reset&&m.switched==null)return aoReceber(m)
  if(emCena)return fila.push(m)
  const p=pagamento(pergunta,m,pedido);pergunta=p.pergunta
  let cena=null
  try{cena=m.patch&&!m.reset&&palco?.prepara(m,p.pedido,p.pago)}catch(e){console.error('Efeito ignorado',e)}
  if(!cena){
   // Sem cena própria, a carta usada nesta tela faz a animação comum.
   if(p.pago?.code==='activate')m.used={id:p.pago.id}
   else if(!p.espera&&m.patch?.lastAction?.code==='activate'&&pedido?.m.a==='activate')m.used={id:pedido.m.id}
   return aoReceber(m)
  }
  m.scene=true
  // A mensagem com o resultado espera o efeito acontecer na tela.
  let entregue=false;const solta=()=>{if(!entregue){entregue=true;aoReceber(m)}}
  emCena=true
  cena(solta).catch(e=>console.error('Efeito interrompido',e)).finally(()=>{solta();emCena=false;while(fila.length&&!emCena)recebe(fila.shift())})
 }
 const canal=conecta(entrada,recebe,aoCair)
 const mesa={
  get connected(){return canal.connected},
  send(m){
   // O último pedido desta tela. A resposta não diz de que carta veio uma nova rolagem.
   if(!['image','preview','chat'].includes(m.a))pedido={m,valor:m.value,voz:(m.a==='activate'?m.id:m.a==='reroll'&&m.resource)==='base:A Voz do Mensageiro'||m.a==='answer'&&/^voice/.test(m.value)}
   return canal.send(m)
  },
  close(){canal.close()}
 }
 if(teste)globalThis.mesaDoJogo=mesa
 return mesa
}

export function board(raiz,C,escolhe,move,carregaCarta,avisa,opcoes={}){
 const M=opcoes.map||C
 let g=null,eu=0,acesos=false,meu=null,vivo=true
 // Clicar em uma peça que está em um destino aceso também leva até lá.
 raiz.addEventListener('pointerdown',()=>{acesos=Number(tela?.dataset.destinations)>0},true)
 const api=tabuleiro(raiz,C,(chave,lugar)=>{
  const peca=chave&&g?.table?.find(c=>c.id===chave&&c.spot)
  if(acesos&&peca&&g.moves?.some(r=>r.spot===peca.spot)){api.showMoves(false);return move('p'+eu,peca.spot,false)}
  escolhe(chave,lugar)
 },move,carregaCarta,avisa,opcoes)
 const tela=raiz.querySelector('canvas')
 // O palco é grande. O tabuleiro abre na hora e ele chega em seguida.
 if(ligado())import('./palco-jogo.js').then(({criarPalcoDoJogo})=>{
  if(!vivo)return
  meu=palco=criarPalcoDoJogo({api,raiz,C,M,carregaCarta})
  if(teste)globalThis.palcoDoJogo=meu
  if(g)meu.estado(g,eu)
  api.idle?.()
 }).catch(e=>console.error('Efeitos indisponíveis',e))
 return {...api,
  update(novo,quem){g=novo;eu=quem??eu;api.update(novo,quem);meu?.estado(novo,eu)},
  view(modo){meu?.viaja(600);api.view(modo)},
  center(lugar){meu?.viaja(600);api.center(lugar);meu?.chega(lugar)},
  rebuild(novo){api.rebuild(novo);meu?.estado(novo,eu)},
  dispose(){vivo=false;meu?.fim();if(palco===meu)palco=null;api.dispose()}
 }
}
