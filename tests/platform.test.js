import {test} from 'node:test'
import assert from 'node:assert/strict'
import {store} from '../server/store.js'
import {openSession,protocol} from '../server/session.js'
import {lobby,migrate,saveSchema} from '../server/engine.js'

function channel(db){
 const messages=[],reads=[]
 const {receive,close}=openSession(db,m=>messages.push(JSON.parse(JSON.stringify(m))),file=>{reads.push(file);return 'imagem'})
 return {messages,reads,close,send(a,data={}){receive({a,...data});return messages.at(-1)}}
}
test('Protocolo sem rede · sessão, sigilo, prévia, reconexão e desfazer',t=>{
 const db=store(':memory:')
 t.after(()=>db.close())
 const a=channel(db),b=channel(db)
 assert.match(a.send('create',{name:'A',protocol:99}).error,/incompatível/)
 a.send('create',{name:'A',protocol})
 const {welcome}=a.messages[1]
 assert.equal(welcome.seat,0)
 b.send('join',{code:welcome.code,name:'B'})
 assert.equal(b.messages[0].welcome.seat,1)
 assert.ok(!JSON.stringify(b.messages).includes(welcome.token))
 a.send('start')
 const first=a.send('draw',{deck:'itens',hand:true}).patch
 const card=first.table.find(c=>c.owner===0)
 assert.ok(!JSON.stringify(b.messages.at(-1)).includes(card.id))
 assert.ok(b.send('image',{id:card.id,seat:0}).error)
 assert.equal(b.reads.length,0)
 assert.equal(a.send('image',{id:card.id}).data,'imagem')
 const plan=a.send('preview',{command:{a:'roll',skill:'Força',mod:0},request:4})
 assert.equal(plan.request,4)
 assert.ok(plan.plan.count>0)
 assert.equal(plan.revision,first.revision)
 a.close();a.close()
 const c=channel(db)
 const resumed=c.send('resume',welcome)
 assert.ok(resumed.patch.table.some(x=>x.id===card.id))
 const undone=c.send('undo',{expected:first.revision,step:first.revision,confirm:true})
 assert.ok(undone.reset)
 assert.ok(!undone.patch.table.some(x=>x.id===card.id))
 assert.ok(b.messages.at(-1).reset)
 c.close();b.close()
})
test('Save futuro não é migrado nem rebaixado',()=>{
 const g={...lobby('AZ'),schema:saveSchema+1}
 const prev=structuredClone(g)
 assert.throws(()=>migrate(g),/incompatível/)
 assert.deepEqual(g,prev)
})

import {join,view} from '../server/engine.js'
import {recordCommand,replayCommand} from '../server/replay.js'
test('Reprodução local · embaralhamento, peças, dados, decisão, resposta e desfazer',()=>{
 let g=lobby('LOCAL')
 join(g,'Um')
 function run(command){
  const initial=JSON.stringify(g)
  const {game,trace}=recordCommand(g,0,command)
  const serialized=JSON.parse(JSON.stringify(trace))
  const copy=replayCommand(JSON.parse(initial),serialized)
  assert.equal(JSON.stringify(g),initial)
  assert.equal(JSON.stringify(copy),JSON.stringify(game))
  assert.ok(!JSON.stringify(view(game,0)).includes('"samples"'))
  assert.throws(()=>replayCommand(game,trace),/Estado inicial/)
  if(trace.samples.length){
   serialized.samples.pop()
   assert.throws(()=>replayCommand(g,serialized),/Sequência aleatória/)
  }
  g=game
  return trace
 }
 const start=run({a:'start'})
 assert.ok(start.samples.some(x=>x.kind==='piece'))
 assert.ok(start.samples.some(x=>x.kind.startsWith('int/')))
 run({a:'roll',skill:'Força',mod:1})
 run({a:'endRoll'})
 g.players[0].assets=['Duque']
 const harm=run({a:'injury',player:0,damage:1,horror:0})
 assert.ok(harm.samples.some(x=>x.kind==='nonce'))
 run({a:'answer',nonce:g.question.nonce,rows:[]})
 run({a:'undo',expected:g.revision,step:g.revision,confirm:true})
 assert.ok(g.question?.nonce)
})
