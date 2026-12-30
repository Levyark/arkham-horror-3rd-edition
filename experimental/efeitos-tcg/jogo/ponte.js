// Liga os efeitos ao jogo sem tocar nos arquivos dele. O servidor desta pasta entrega o cliente original e troca
// só dois imports do app.js: o tabuleiro e a conexão passam por aqui.
// Tudo o que a interface mostra continua vindo das mensagens do servidor. A ponte apenas decide quando elas aparecem.
import {board as tabuleiro,colors} from '/board.js'
import {connectTable as conecta} from '/platform.js'
import {criarPalcoDoJogo} from './palco-jogo.js'
export {colors}

let palco=null,feitico=null,pedido=null,emCena=false

export function connectTable(entrada,aoReceber,aoCair){
 const fila=[]
 const recebe=m=>{
  // Imagens, dados e avisos passam direto. Só o estado do jogo espera a vez.
  if(!m.patch&&!m.reset)return aoReceber(m)
  if(emCena)return fila.push(m)
  const cena=!m.reset&&palco?.prepara(m,feitico,pedido)
  if(!cena)return aoReceber(m)
  // A mensagem com o resultado espera o efeito acontecer na tela.
  let entregue=false;const solta=()=>{if(!entregue){entregue=true;aoReceber(m)}}
  emCena=true;feitico=null
  cena(solta).catch(e=>console.error('Efeito interrompido',e)).finally(()=>{solta();emCena=false;while(fila.length&&!emCena)recebe(fila.shift())})
 }
 const canal=conecta(entrada,recebe,aoCair)
 const mesa={
  get connected(){return canal.connected},
  send(m){
   // O último pedido desta tela. A resposta não diz de que carta veio uma nova rolagem.
   pedido={valor:m.value,voz:(m.a==='activate'?m.id:m.a==='reroll'&&m.resource)==='base:A Voz do Mensageiro'||m.a==='answer'&&/^voice/.test(m.value)}
   if(m.a==='activate')feitico={id:m.id,pronto:false}
   else if(m.a==='resolve'){if(feitico)feitico.pronto=true}
   else if(m.a==='undo'||m.a==='next')feitico=null
   return canal.send(m)
  },
  close(){canal.close()}
 }
 if(new URLSearchParams(location.search).has('teste'))globalThis.mesaDoJogo=mesa
 return mesa
}

export function board(raiz,C,escolhe,move,carregaCarta,avisa,opcoes={}){
 const M=opcoes.map||C
 let g=null,eu=0,acesos=false
 // Clicar em uma peça que está em um destino aceso também leva até lá.
 raiz.addEventListener('pointerdown',()=>{acesos=Number(tela?.dataset.destinations)>0},true)
 const api=tabuleiro(raiz,C,(chave,lugar)=>{
  const peca=chave&&g?.table?.find(c=>c.id===chave&&c.spot)
  if(acesos&&peca&&g.moves?.some(r=>r.spot===peca.spot)){api.showMoves(false);return move('p'+eu,peca.spot,false)}
  escolhe(chave,lugar)
 },move,carregaCarta,avisa,opcoes)
 const tela=raiz.querySelector('canvas')
 const meu=palco=criarPalcoDoJogo({api,raiz,C,M,carregaCarta})
 if(new URLSearchParams(location.search).has('teste'))globalThis.palcoDoJogo=meu
 return {...api,
  update(novo,quem){g=novo;eu=quem??eu;api.update(novo,quem);meu.estado(novo,eu)},
  view(modo){meu.viaja(900);api.view(modo)},
  center(lugar){meu.viaja(900);api.center(lugar);meu.chega(lugar)},
  rebuild(novo){api.rebuild(novo);meu.estado(novo,eu)},
  dispose(){meu.fim();if(palco===meu)palco=null;api.dispose()}
 }
}
