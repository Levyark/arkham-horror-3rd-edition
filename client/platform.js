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
export const invitation=code=>location.origin+'/#'+code
export const artURL=name=>'/art/'+encodeURIComponent(name)
export const isArtURL=url=>url.startsWith('/art/')
export async function loadData(key){
 if(!['catalog','figures','rules','cards'].includes(key))throw Error('Conjunto de dados desconhecido.')
 const response=await fetch('/'+key+'.json')
 if(!response.ok)throw Error('Dados indisponíveis · '+key)
 return response.json()
}
