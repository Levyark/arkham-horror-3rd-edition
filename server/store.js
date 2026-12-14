import {tick} from './history.js'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {join,lobby,check,migrate} from './engine.js'
const digest=s=>createHash('sha256').update(s).digest('hex')
export function store(path){
 const db=new DatabaseSync(path)
 db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER)')
 const find=db.prepare('SELECT data FROM rooms WHERE code=?'),write=db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
 const active=new Map()
 function save(room,game=room.game){
  tick(room,game,!!room.clients?.size)
  write.run(game.code,JSON.stringify({game,keys:room.keys}),Date.now());room.game=game
 }
 function enter({a,code,name,token}){
  let room,seat
  if(a==='create'){
   do{code=randomBytes(5).toString('hex').toUpperCase()}while(find.get(code));room={game:lobby(code),keys:[]}
  }else{
   check(typeof code==='string'&&/^[A-F0-9]{10}$/.test(code),'Código inválido');const data=find.get(code)?.data;check(data,'Sala não encontrada');room=active.get(code)||JSON.parse(data)
  }
  migrate(room.game)
  if(a==='resume'){
   check(typeof token==='string');seat=room.keys.indexOf(digest(token));check(seat!==-1,'Identificação local inválida')
  }else{
   check(['join','create'].includes(a));const copy=structuredClone(room.game);seat=join(copy,name);token=randomBytes(32).toString('hex');room.keys.push(digest(token));try{save(room,copy)}catch(e){room.keys.pop();throw e}
  }
  active.set(code,room);room.clients??=new Set()
  if(!room.clients.size)tick(room,room.game,true)
  return {room,seat,token}
 }
 return {save,enter,drop(room){if(!room.clients.size){save(room);active.delete(room.game.code)}},close(){db.close()}}
}
