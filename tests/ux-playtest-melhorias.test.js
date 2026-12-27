import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join as joinPath} from 'node:path'
import {rmSync} from 'node:fs'
import {apply,cardIndex,join,lobby,preview} from '../server/engine.js'
import {store} from '../server/store.js'
import {openSession} from '../server/session.js'

const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})

function startedGame(heroes=['calvin-wright','agnes-baker','patrice-hathaway']){
 let g=lobby('UX01')
 heroes.forEach((_,idx)=>join(g,'J'+(idx+1)))
 heroes.forEach((hero,idx)=>{g=play(g,'hero',{hero},idx)})
 g=play(g,'start',{expanded:false})
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 return g
}

test('Focus com delta +1/-1 ajusta proficiências sem quebrar alternância legada',()=>{
 let g=startedGame(['calvin-wright'])
 g=play(g,'focus',{key:'Conhecimento',delta:1},0)
 assert.deepEqual(g.players[0].focus,['Conhecimento'])
 // Repetir +1 sem capacidade dupla não duplica foco
 g=play(g,'focus',{key:'Conhecimento',delta:1},0)
 assert.deepEqual(g.players[0].focus,['Conhecimento'])
 g=play(g,'focus',{key:'Conhecimento',delta:-1},0)
 assert.deepEqual(g.players[0].focus,[])
 // Toggle legado sem delta continua funcionando
 g=play(g,'focus',{key:'Força'},0)
 assert.deepEqual(g.players[0].focus,['Força'])
 g=play(g,'focus',{key:'Força'},0)
 assert.deepEqual(g.players[0].focus,[])
})

test('Buscar carta (retrieve) aplica Abençoado/Amaldiçoado, bens e cartas do baralho/descarte com aviso no histórico',()=>{
 let g=startedGame(['calvin-wright'])
 assert.ok(cardIndex.some(c=>c.kind==='condition'&&c.key==='Abençoado'))
 assert.ok(cardIndex.some(c=>c.kind==='card'&&c.deck==='itens'))
 // Aplicar condição Abençoado ativa limiar 4+ nos testes
 g=play(g,'retrieve',{kind:'condition',key:'Abençoado',zone:'hand'},0)
 assert.equal(g.players[0].condition,'Abençoado')
 assert.equal(preview(g,0,{a:'roll',skill:'Observação',mod:0}).threshold,4)
 assert.match(g.log.at(-1).text,/Busca manual \(fora das regras\)/)
 // Pegar uma carta descartada recupera para a mão
 const itemKey=g.piles.itens.pop()
 g.discards.itens.push(itemKey)
 g=play(g,'retrieve',{kind:'card',key:itemKey,zone:'hand'},0)
 assert.ok(g.table.some(c=>c.key===itemKey&&c.owner===0&&c.zone==='Mão'))
 assert.ok(!g.discards.itens.includes(itemKey))
 assert.match(g.log.at(-1).text,/Busca manual \(fora das regras\)/)
 // Pegar bem/talento para a ficha
 g=play(g,'retrieve',{kind:'asset',key:'Andarilho',zone:'hand'},0)
 assert.ok(g.players[0].assets.includes('Andarilho'))
})

test('Passar a vez e Pedir a vez alteram a ordem sem cancelar o turno de quem cedeu',()=>{
 let g=startedGame(['calvin-wright','agnes-baker','patrice-hathaway'])
 assert.equal(g.turn,0)
 assert.deepEqual(g.done,[])
 // J1 passa a vez temporariamente para J2 (J1 NÃO entra em g.done!)
 g=play(g,'yieldTurn',{player:1},0)
 assert.equal(g.turn,1)
 assert.deepEqual(g.done,[])
 // J3 pede a vez para J2
 g=play(g,'requestTurn',{},2)
 assert.deepEqual(g.turnRequest,{from:2,to:1})
 // J2 recusa -> limpa pedido e mantém vez de J2
 g=play(g,'answerTurnRequest',{accept:false},1)
 assert.equal(g.turnRequest,null)
 assert.equal(g.turn,1)
 // J3 pede novamente e J2 aceita -> J3 joga antes de J2, mas J2 NÃO entra em g.done!
 g=play(g,'requestTurn',{},2)
 g=play(g,'answerTurnRequest',{accept:true},1)
 assert.equal(g.turn,2)
 assert.equal(g.turnRequest,null)
 assert.deepEqual(g.done,[])
 // J3 encerra o turno -> vez volta para J1 (ainda não jogou)
 g=play(g,'next',{},2)
 assert.deepEqual(g.done,[2])
 assert.equal(g.turn,0)
 // J1 encerra -> vez vai para J2 (ainda não jogou)
 g=play(g,'next',{},0)
 assert.deepEqual(g.done,[2,0])
 assert.equal(g.turn,1)
 // J2 encerra -> fase avança para Monstros (phase 1)
 g=play(g,'next',{},1)
 assert.equal(g.phase,1)
})

test('Sessão multi-investigadores permite até 5 por jogador (máx 6 na sala), alternância de vista e retomada',()=>{
 const dbFile=joinPath(tmpdir(),'arkham-multi-seat-'+Date.now()+'.sqlite')
 const db=store(dbFile)
 try{
  const inboxA=[],inboxB=[]
  const sA=openSession(db,m=>inboxA.push(m),()=>'')
  const sB=openSession(db,m=>inboxB.push(m),()=>'')
  sA.receive({a:'create',name:'Ana',protocol:1})
  const welcomeA=inboxA.find(m=>m.welcome).welcome
  assert.equal(welcomeA.seat,0)
  // Ana adiciona 4 investigadores extras (total 5)
  for(let k=0;k<4;k++)sA.receive({a:'addSeat'})
  const lastPatchA=inboxA.filter(m=>m.patch).at(-1).patch
  assert.deepEqual(lastPatchA.mySeats,[0,1,2,3,4])
  // Tentar adicionar o 6º investigador para Ana falha (limite 5 por jogador)
  sA.receive({a:'addSeat'})
  assert.match(inboxA.at(-1).error,/até 5 investigadores/)
  // Ana remove o assento 4 e fica com 4 investigadores
  sA.receive({a:'removeSeat',seat:4})
  assert.deepEqual(inboxA.filter(m=>m.patch).at(-1).patch.mySeats,[0,1,2,3])
  // Bruno entra e pega 2 investigadores (total 6 na sala)
  sB.receive({a:'join',code:welcomeA.code,name:'Bruno',protocol:1})
  sB.receive({a:'addSeat'})
  assert.deepEqual(inboxB.filter(m=>m.patch).at(-1).patch.mySeats,[4,5])
  // 7º investigador na sala é recusado
  sB.receive({a:'addSeat'})
  assert.match(inboxB.at(-1).error,/limite de 6/)
  // Ana pode alternar entre seus assentos e iniciar a partida mesmo vendo o assento 2
  sA.receive({a:'switchSeat',seat:2})
  assert.equal(inboxA.filter(m=>m.switched!=null).at(-1).switched,2)
  sA.receive({a:'start',expanded:false})
  const startedState=inboxA.filter(m=>m.patch?.status==='game').at(-1)
  assert.ok(startedState)
  // Retomada de Ana restaura todos os 4 assentos dela
  sA.close()
  const inboxA2=[]
  const sA2=openSession(db,m=>inboxA2.push(m),()=>'')
  sA2.receive({a:'resume',code:welcomeA.code,token:welcomeA.token,protocol:1})
  const resumedPatch=inboxA2.filter(m=>m.patch).at(-1).patch
  assert.deepEqual(resumedPatch.mySeats,[0,1,2,3])
  sA2.close();sB.close()
 }finally{
  db.close()
  for(const suf of ['','-wal','-shm'])rmSync(dbFile+suf,{force:true})
 }
})

test('Multi-investigador · anfitrião vê e executa Desfazer em qualquer assento, troca vez direta e alterna automaticamente',{skip:false},()=>{
 const dbFile=joinPath(tmpdir(),'arkham-multi-undo-'+Date.now()+'.sqlite')
 const db=store(dbFile)
 try{
  const inbox=[]
  const s=openSession(db,m=>inbox.push(m),()=>'')
  s.receive({a:'create',name:'Solo',protocol:1})
  const w=inbox.find(m=>m.welcome).welcome
  s.receive({a:'addSeat'})
  s.receive({a:'switchSeat',seat:0})
  s.receive({a:'hero',hero:'jenny-barnes'})
  s.receive({a:'switchSeat',seat:1})
  s.receive({a:'hero',hero:'agnes-baker'})
  s.receive({a:'start',expanded:false})
  // Voltar ao assento 0 e fazer uma ação para popular o histórico de desfazer
  s.receive({a:'switchSeat',seat:0})
  s.receive({a:'action',name:'Coletar recursos'})
  // Alternar para o segundo investigador (assento 1) -> ainda deve ver Desfazer (anfitrião)
  s.receive({a:'switchSeat',seat:1})
  const patch1=inbox.filter(m=>m.patch).at(-1).patch
  assert.ok(patch1.undo,'Anfitrião deve ver undo mesmo no assento 1')
  assert.equal(patch1.seat,1)
  // Passar/assumir a vez diretamente do assento 0 para o assento 1 sem pedir a vez
  s.receive({a:'yieldTurn',player:1})
  const afterYield=inbox.filter(m=>m.patch).at(-1).patch
  assert.equal(afterYield.turn,1)
  assert.equal(afterYield.seat??patch1.seat,1)
  assert.ok(afterYield.undo,'Anfitrião deve continuar vendo undo após yieldTurn')
  // Desfazer a partir do assento 1 deve funcionar
  s.receive({a:'undo',expected:afterYield.revision,step:afterYield.undo.revision,confirm:true})
  const afterUndo=inbox.filter(m=>m.patch).at(-1).patch
  assert.equal(afterUndo.turn,0)
  // Encerrar turno do assento 0 alterna automaticamente o assento visto para o assento 1
  s.receive({a:'switchSeat',seat:0})
  s.receive({a:'next'})
  const afterNext=inbox.filter(m=>m.patch).at(-1).patch
  assert.equal(afterNext.turn,1)
  assert.equal(afterNext.seat,1)
  assert.equal(inbox.filter(m=>m.switched!=null).at(-1).switched,1)
  s.close()
 }finally{
  db.close()
  for(const suf of ['','-wal','-shm'])rmSync(dbFile+suf,{force:true})
 }
})
