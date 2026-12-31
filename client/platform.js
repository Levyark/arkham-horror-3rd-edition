// Fronteira do navegador. A tela recebe objetos e nunca precisa abrir um socket.
export function connectTable(entry,onMessage,onDisconnect){
 const scheme=location.protocol==='https:'?'wss':'ws'
 const socket=new WebSocket(scheme+'://'+location.host+'/mesa')
 const channel={
  get connected(){return socket.readyState===WebSocket.OPEN},
  send(message){
   if(!channel.connected)return false
   socket.send(JSON.stringify(message))
   return true
  },
  close(){
   socket.onopen=socket.onmessage=socket.onclose=null
   socket.close()
  }
 }
 socket.onopen=()=>channel.send({...entry,protocol:1})
 socket.onmessage=e=>onMessage(JSON.parse(e.data))
 socket.onclose=onDisconnect
 return channel
}

export const settings=globalThis.localStorage
export function sessions(){
 try{return JSON.parse(settings.rooms||'{}')||{}}catch{return {}}
}
export function remember(session){
 const saves=sessions()
 saves[session.code]={...session,name:settings.player}
 settings.rooms=JSON.stringify(saves)
 history.replaceState(null,'','#'+session.code)
}
let artVer=0
export const setArtVersion=v=>{artVer=Number(v)||0}
export const getArtVersion=()=>artVer
export const invitation=code=>location.origin+'/#'+code
export const artURL=name=>'/art/'+encodeURIComponent(name)+(artVer>1?'?v='+artVer:'')
export const isArtURL=url=>url.startsWith('/art/')
// Repete uma busca que falhou, com intervalo crescente. Quem já chegou não é pedido de novo.
// Voltar à tela, à rede ou à mesa tenta na hora; com a tela escondida, espera.
const waiting=new Set(),PAUSES=[1200,2500,5000,10000,20000,30000,60000]
export function insist(job,alive=()=>true){
 let timer,tries=0
 const attempt=async()=>{
  clearTimeout(timer);waiting.delete(attempt)
  if(!alive())return
  let done=false
  try{done=await job()}catch{}
  if(done||!alive())return
  waiting.add(attempt)
  if(tries<PAUSES.length)timer=setTimeout(()=>{if(!globalThis.document?.hidden)attempt()},PAUSES[tries++])
 }
 attempt()
}
export function retryNow(){for(const attempt of [...waiting])attempt()}
if(globalThis.document){
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryNow()})
 addEventListener('online',retryNow)
}
// Falso quando falha ou demora demais. Se chegar depois, `late` ainda aproveita.
export function loadImage(src,late){
 return new Promise(resolve=>{
  const image=new Image(),timer=setTimeout(()=>{resolve(false);image.onload=()=>late?.(image)},45000)
  image.onload=()=>{clearTimeout(timer);resolve(image)}
  image.onerror=()=>{clearTimeout(timer);resolve(false)}
  image.src=src
 })
}
export async function loadData(key){
 if(!['catalog','figures','rules','cards'].includes(key))throw Error('Conjunto de dados desconhecido.')
 const response=await fetch('/'+key+'.json')
 if(!response.ok)throw Error('Dados indisponíveis · '+key)
 return response.json()
}
