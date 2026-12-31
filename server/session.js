import {apply,check,findReceipt,image,join,leaveLobby,preview,project,view} from './engine.js'
import {normalizeLang} from './i18n.js'
import {botView,simulate} from './simulate.js'
import {elapsed} from './history.js'

export const protocol=1
const ownedSeats=(room,keyHash)=>room.keys.flatMap((k,idx)=>k===keyHash?[idx]:[])
function stateForPeer(room,peer,online,time){
 const isBot=peer.role==='bot'
 const mySeats=isBot?[peer.seat]:ownedSeats(room,peer.keyHash)
 if(!isBot&&!mySeats.includes(peer.seat)&&mySeats.length)peer.seat=mySeats[0]
 const isHost=isBot?false:mySeats.includes(0)
 const base=peer.lang?project(room.game,peer.seat,{isHost,lang:peer.lang}):view(room.game,peer.seat,{isHost})
 return {...base,online,elapsed:time,mySeats,seat:peer.seat,...(isBot?{role:'bot'}:{})}
}
// A sala só conhece pares {seat, keyHash, send, previous}. Cada par recebe sua própria vista.
function broadcast(room,reset=false){
 const onlineKeys=new Set([...room.clients].map(c=>c.keyHash))
 const online=room.keys.flatMap((k,idx)=>onlineKeys.has(k)?[idx]:[])
 const time=elapsed(room)
 for(const peer of room.clients){
  const state=stateForPeer(room,peer,online,time)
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
 const peer={send,role:'human',lang:null}
 function receive(msg){
  if(closed)return
  try{
   check(msg&&typeof msg.a==='string')
   if(!room){
    check(msg.protocol==null||msg.protocol===protocol,'Versão de protocolo incompatível.')
    if(msg.lang!=null)peer.lang=normalizeLang(msg.lang)
    peer.role=msg.role==='bot'?'bot':'human'
    const session=msg.a==='claimRejoin'?db.claimRejoin(msg.code,msg.rejoinCode):db.enter(msg)
    room=session.room
    peer.seat=session.seat
    peer.keyHash=room.keys[session.seat]
    room.clients.add(peer)
    send({welcome:{code:room.game.code,seat:peer.seat,token:session.token,role:peer.role,profileId:room.game.profileId,contractVersion:room.game.contractVersion,contentVersion:room.game.contentVersion},protocol})
   }else if(msg.a==='setLang'){
    peer.lang=normalizeLang(msg.lang)
    peer.previous=null
    const onlineKeys=new Set([...room.clients].map(c=>c.keyHash))
    const online=room.keys.flatMap((k,idx)=>onlineKeys.has(k)?[idx]:[])
    const state=stateForPeer(room,peer,online,elapsed(room))
    peer.send({patch:state,reset:true})
    peer.previous=state
    return
   }else if(msg.a==='simulate'){
    return send({simulation:simulate(room.game,peer.seat,msg.command,msg.hypotheses,{lang:peer.lang}),revision:room.game.revision,request:msg.request})
   }else if(msg.a==='botView'){
    return send({botView:botView(room.game,peer.seat,{lang:peer.lang}),revision:room.game.revision,request:msg.request})
   }else if(msg.a==='switchSeat'){
    check(peer.role!=='bot','Um bot não pode trocar de assento.','not_authorized')
    const mine=ownedSeats(room,peer.keyHash)
    check(Number.isInteger(msg.seat)&&mine.includes(msg.seat),'Você não controla este investigador.')
    peer.seat=msg.seat
    peer.previous=null
    send({switched:peer.seat})
    broadcast(room)
    return
   }else if(msg.a==='addSeat'){
    check(peer.role!=='bot','Um bot não pode adicionar investigadores.','not_authorized')
    const mine=ownedSeats(room,peer.keyHash)
    check(room.game.status==='lobby','Adicione investigadores antes de iniciar a partida.')
    check(mine.length<5,'Cada jogador pode controlar até 5 investigadores.')
    check(room.game.players.length<6,'A sala já atingiu o limite de 6 investigadores.')
    const baseName=room.game.players[mine[0]].name.replace(/\s·\s\d+$/,'').slice(0,25)
    const copy=structuredClone(room.game)
    const newSeat=join(copy,`${baseName} · ${mine.length+1}`)
    room.keys.push(peer.keyHash)
    try{db.save(room,copy)}catch(e){room.keys.pop();throw e}
    peer.seat=newSeat
    peer.previous=null
    send({switched:peer.seat})
    broadcast(room,true)
    return
   }else if(msg.a==='removeSeat'){
    check(peer.role!=='bot','Um bot não pode remover investigadores.','not_authorized')
    const mine=ownedSeats(room,peer.keyHash)
    const target=Number.isInteger(msg.seat)?msg.seat:peer.seat
    check(room.game.status==='lobby','Remova investigadores antes de iniciar a partida.')
    check(mine.includes(target)&&mine.length>1&&target!==0,'Mantenha ao menos um investigador principal na sala.')
    const copy=structuredClone(room.game)
    leaveLobby(copy,target)
    room.keys.splice(target,1)
    for(const client of room.clients){
     if(client.seat===target){
      const rem=ownedSeats(room,client.keyHash)
      client.seat=rem[0]??0
     }else if(client.seat>target)client.seat--
     client.previous=null
     client.send({switched:client.seat})
    }
    db.save(room,copy)
    broadcast(room,true)
    return
   }else if(msg.a==='issueRejoin'){
    check(peer.role!=='bot','Um bot não pode gerar links de reconexão.','not_authorized')
    const mine=ownedSeats(room,peer.keyHash)
    check(mine.includes(0),'Apenas o anfitrião pode gerar links de reconexão.','not_authorized')
    return send({rejoinIssued:db.issueRejoin(room.game.code,msg.seat??0)})
   }else if(msg.a==='preview'){
    return send({plan:preview(room.game,peer.seat,msg.command),revision:room.game.revision,request:msg.request})
   }else if(msg.a==='image'){
    const file=image(room.game,peer.seat,msg)
    let data='',mime=file?.endsWith('.png')?'image/png':'image/webp'
    try{
     const pic=readPicture(file)
     if(typeof pic==='string')data=pic
     else if(pic){data=pic.data||'';if(pic.mime)mime=pic.mime}
    }catch{}
    return send({picture:msg.id,data,mime,png:mime==='image/png',side:room.game.table.find(t=>t.id===msg.id)?.side??'front'})
   }else{
    const isBot=peer.role==='bot'
    const mine=isBot?[peer.seat]:ownedSeats(room,peer.keyHash)
    const isHost=isBot?false:mine.includes(0)
    const actor=msg.a==='start'&&room.game.status==='lobby'&&isHost?0:peer.seat
    const cached=findReceipt(room.game,actor,msg)
    if(cached){
     send({receipt:cached})
     return
    }
    const nextGame=apply(room.game,actor,msg,{isHost,isBot,mySeats:mine})
    db.save(room,nextGame)
    if(msg.commandId!=null){
     const rec=nextGame.commandReceipts?.at(-1)
     send({receipt:{commandId:msg.commandId,revision:nextGame.revision,text:rec?.text||'',seat:actor,replayed:false}})
    }
    if(nextGame.status==='game'&&!isBot){
     const qSeat=nextGame.question?.seat
     const switchTarget=(['next','yieldTurn','turn','answerTurnRequest'].includes(msg.a)&&nextGame.turn!==peer.seat&&mine.includes(nextGame.turn))
      ?nextGame.turn
      :(qSeat!=null&&qSeat!==peer.seat&&mine.includes(qSeat)?qSeat:null)
     if(switchTarget!=null){
      peer.seat=switchTarget
      peer.previous=null
      send({switched:peer.seat})
     }
    }
   }
   broadcast(room,msg.a==='undo')
  }catch(e){
   if(e.review)return send({review:e.review,command:msg.a==='preview'?msg.command:msg,preview:msg.a==='preview'})
   send({error:e.code||e instanceof SyntaxError||e instanceof TypeError?'Não foi possível processar o pedido':e.message,...(e.reasonCode?{reasonCode:e.reasonCode}:{})})
  }
 }
 function close(){
  if(closed)return
  closed=true
  if(room){room.clients.delete(peer);broadcast(room);db.drop(room)}
 }
 return {receive,close}
}
