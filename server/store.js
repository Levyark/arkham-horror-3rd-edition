import {tick} from './history.js'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {join,lobby,check,migrate,CONTRACT_VERSION,CONTENT_VERSION,OFFICIAL_PROFILE,opensHere} from './engine.js'
const digest=s=>createHash('sha256').update(s).digest('hex')
export function store(path){
 const db=new DatabaseSync(path)
 // Tolerar uma transação curta de outra conexão sem travar a mesa por segundos.
 db.exec('PRAGMA busy_timeout=200')
 db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER)')
 const find=db.prepare('SELECT data FROM rooms WHERE code=?'),write=db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
 const active=new Map()
 function save(room,game=room.game){
  tick(room,game,!!room.clients?.size)
  write.run(game.code,JSON.stringify({game,keys:room.keys}),Date.now());room.game=game
 }
 function enter({a,code,name,token,scenario,profileId,contractVersion,contentVersion,variantDefs,allowManualExceptions,requireExceptionReason,manualExceptionPolicy}){
  let room,seat
  if(a==='create'){
   do{code=randomBytes(5).toString('hex').toUpperCase()}while(find.get(code));room={game:lobby(code,scenario,{profileId,variantDefs,allowManualExceptions,requireExceptionReason,manualExceptionPolicy}),keys:[]}
  }else{
   check(typeof code==='string'&&/^[A-F0-9]{10}$/.test(code),'Código inválido');const data=find.get(code)?.data;check(data,'Sala não encontrada');room=active.get(code)||JSON.parse(data)
  }
  migrate(room.game)
  if(a!=='create'){
   if(profileId!=null)check(profileId===(room.game.profileId||OFFICIAL_PROFILE),'Perfil da partida divergente.','profile_mismatch')
   if(contractVersion!=null)check(contractVersion===(room.game.contractVersion||CONTRACT_VERSION),'Versão do contrato incompatível.','version_mismatch')
   if(contentVersion!=null)check(contentVersion===(room.game.contentVersion||CONTENT_VERSION)||opensHere(contentVersion),'Versão de conteúdo incompatível.','content_version_mismatch')
  }
  if(a==='resume'){
   check(typeof token==='string');seat=room.keys.indexOf(digest(token));check(seat!==-1,'Identificação local inválida')
  }else{
   check(['join','create'].includes(a));const copy=structuredClone(room.game);seat=join(copy,name);token=randomBytes(32).toString('hex');room.keys.push(digest(token));try{save(room,copy)}catch(e){room.keys.pop();throw e}
  }
  active.set(code,room);room.clients??=new Set()
  if(room.retry){clearTimeout(room.retry);delete room.retry}
  if(!room.clients.size)tick(room,room.game,true)
  return {room,seat,token}
 }
 function drop(room,attempt=0){
  const code=room.game.code
  if(room.clients.size||active.get(code)!==room||room.retry)return
  try{
   save(room)
   active.delete(code)
  }catch(error){
   // A última conexão já fechou. Conservar o relógio pausado e o estado
   // em memória até conseguir gravar, sem derrubar as outras salas.
   if([5,6].includes(error.errcode)&&attempt<4){
    room.retry=setTimeout(()=>{
     delete room.retry
     drop(room,attempt+1)
    },150*(attempt+1))
    room.retry.unref()
   }else console.error('Não foi possível persistir o fechamento da sala.',error.message)
  }
 }
 function close(){
  for(const room of active.values())if(room.retry)clearTimeout(room.retry)
  active.clear()
  db.close()
 }
 return {save,enter,drop,close}
}
