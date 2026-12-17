import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {store} from '../server/store.js'
import {apply} from '../server/engine.js'

mkdirSync('artifacts',{recursive:true})
const path='artifacts/concurrency.sqlite'
function withLock(db){
 const other=new DatabaseSync(path)
 const s=db.enter({a:'create',name:'A'})
 db.save(s.room,apply(s.room.game,0,{a:'start'}))
 s.room.since=Date.now()-2000
 other.exec('BEGIN IMMEDIATE')
 try{
  assert.doesNotThrow(()=>db.drop(s.room))
  assert.equal(s.room.since,null)
  assert.ok(s.room.game.elapsed>=2000)
  assert.ok(s.room.retry)
 }finally{
  other.exec('ROLLBACK')
  other.close()
 }
 return s
}
test('Uma gravação simultânea não derruba o servidor nem reinicia o tempo da sala',async()=>{
 const db=store(path)
 try{
  const {room,token}=withLock(db),{code,elapsed}=room.game
  await wait(350)
  const restored=db.enter({a:'resume',code,token}).room
  assert.notEqual(restored,room)
  assert.equal(restored.game.elapsed,elapsed)
 }finally{db.close()}
})
test('Reconectar antes da próxima tentativa preserva os novos comandos',async()=>{
 const db=store(path)
 try{
  const {room,token}=withLock(db),code=room.game.code
  const rejoin=db.enter({a:'resume',code,token})
  assert.equal(rejoin.room,room)
  assert.ok(!room.retry)
  room.clients.add('conectado')
  db.save(room,apply(room.game,0,{a:'notes',text:'Após a retomada'}))
  await wait(350)
  assert.equal(db.enter({a:'resume',code,token}).room,room)
  room.clients.clear()
  db.drop(room)
  assert.equal(db.enter({a:'resume',code,token}).room.game.notes,'Após a retomada')
 }finally{db.close()}
})
