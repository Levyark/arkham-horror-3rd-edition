import {apply,check,image,preview,view} from './engine.js'
import {elapsed} from './history.js'

export const protocol=1
// A sala só conhece pares {seat, send, previous}. Cada par recebe sua própria vista.
function broadcast(room,reset=false){
 const online=[...new Set([...room.clients].map(c=>c.seat))]
 const time=elapsed(room)
 for(const peer of room.clients){
  const state={...view(room.game,peer.seat),online,elapsed:time}
  const previous=reset?null:peer.previous
  const patch={}
  for(const [k,v] of Object.entries(state)){
   if(!previous||JSON.stringify(previous[k])!==JSON.stringify(v))patch[k]=v
  }
  const removed=previous?Object.keys(previous).filter(k=>state[k]===undefined&&previous[k]!==undefined):[]
  peer.send({patch,reset,...(removed.length?{removed}:{})})
  peer.previous=state
 }
}

export function openSession(db,send,readPicture){
 let room,closed=false
 const peer={send}
 function receive(msg){
  if(closed)return
  try{
   check(msg&&typeof msg.a==='string')
   if(!room){
    check(msg.protocol==null||msg.protocol===protocol,'Versão de protocolo incompatível.')
    const session=db.enter(msg)
    room=session.room
    peer.seat=session.seat
    room.clients.add(peer)
    send({welcome:{code:room.game.code,seat:peer.seat,token:session.token},protocol})
   }else if(msg.a==='preview'){
    return send({plan:preview(room.game,peer.seat,msg.command),revision:room.game.revision,request:msg.request})
   }else if(msg.a==='image'){
    const file=image(room.game,peer.seat,msg)
    let data=''
    try{data=readPicture(file)}catch{}
    return send({picture:msg.id,data,png:file?.endsWith('.png'),side:room.game.table.find(t=>t.id===msg.id)?.side??'front'})
   }else db.save(room,apply(room.game,peer.seat,msg))
   broadcast(room,msg.a==='undo')
  }catch(e){
   if(e.review)return send({review:e.review,command:msg.a==='preview'?msg.command:msg,preview:msg.a==='preview'})
   send({error:e.code||e instanceof SyntaxError||e instanceof TypeError?'Não foi possível processar o pedido':e.message})
  }
 }
 function close(){
  if(closed)return
  closed=true
  if(room){room.clients.delete(peer);broadcast(room);db.drop(room)}
 }
 return {receive,close}
}
