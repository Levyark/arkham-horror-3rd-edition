import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {apply, submit, view, preview, image, lobby, join} from '../server/engine.js'
import {store} from '../server/store.js'
import {openSession, protocol} from '../server/session.js'
import {recordCommand, replayCommand} from '../server/replay.js'
import {canonicalJSON, canonicalDigest} from '../server/canonical.js'
import {capture} from '../server/random.js'
import {calcularTeste, resolverPosTeste, aplicarManipulacaoTeste} from '../server/orchestrator.js'
import {mesa, hand, monster, play, pick, faces, EST} from '../revisao/faq/mesa.mjs'

function permuteKeys(v) {
  if (Array.isArray(v)) return v.map(permuteKeys)
  if (v && typeof v === 'object') {
    const out = {}
    for (const k of Object.keys(v).reverse()) out[k] = permuteKeys(v[k])
    return out
  }
  return v
}

function luaLiteral(v) {
  if (typeof v === 'string') return '"' + [...Buffer.from(v)].map(n => '\\' + String(n).padStart(3, '0')).join('') + '"'
  if (typeof v === 'boolean' || Number.isSafeInteger(v)) return String(v)
  if (Array.isArray(v)) return '{' + v.map(luaLiteral).join(',') + '}'
  if (v && typeof v === 'object') {
    return '{' + Object.entries(v).map(([k, x]) => '[' + luaLiteral(k) + ']=' + luaLiteral(x)).join(',') + '}'
  }
  throw Error('Tipo não suportado: ' + typeof v)
}

function runLuaCalls(calls) {
  const script = ['local run=dofile("revisao/contrato/ponte.lua")', ...calls.map(c => 'run(' + c.map(luaLiteral).join(',') + ')')].join('\n')
  const proc = spawnSync('lua', ['-'], {input: script, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024})
  assert.equal(proc.status, 0, proc.stderr)
  return proc.stdout.trim().split(/\r?\n/).map(line => JSON.parse(line).data)
}

function channel(db) {
  const messages = []
  const {receive, close} = openSession(db, m => messages.push(JSON.parse(JSON.stringify(m))), () => 'img')
  return {
    messages,
    close,
    send(a, data = {}) {
      const before = messages.length
      receive({a, ...data})
      return messages.slice(before)
    },
  }
}

test('M01 · idempotência por commandId antes da revisão, conflito, concorrência e autoridade de assento', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  // 1) Motor direto: submit com commandId, replay idêntico com chaves permutadas, conflito e stale_revision
  let g = mesa('kate-winthrop')
  g.players[0].assets = ['Anotações de Pesquisa']
  g.players[0].stats.Pistas = 2
  g = play(g, 'guided', {name: 'Analisar'})
  g = faces(g, 4, 2, 2)
  const rev0 = g.revision

  // Comando com chaves em ordem normal
  const cmd1 = {a: 'reroll', index: 0, cost: 'Pistas', research: true, expectedRevision: rev0, commandId: 'cmd-f07-1'}
  const first = submit(g, 0, cmd1)
  assert.equal(first.receipt.commandId, 'cmd-f07-1')
  assert.equal(first.receipt.replayed, false)
  assert.equal(first.receipt.revision, rev0 + 1)
  assert.equal(first.game.revision, rev0 + 1)
  assert.equal(first.game.players[0].stats.Pistas, 1)
  assert.deepEqual(first.game.roll.dice, [5, 2, 2])
  // commandReceipts não vaza em view()
  assert.equal(view(first.game, 0).commandReceipts, undefined)
  assert.equal(view(first.game, 1).commandReceipts, undefined)

  // Repetição idêntica do mesmo commandId com chaves JSON invertidas (mesmo com revisão já avançada!)
  const replayRes = submit(first.game, 0, permuteKeys(cmd1))
  assert.equal(replayRes.receipt.replayed, true)
  assert.equal(replayRes.receipt.revision, rev0 + 1)
  assert.equal(replayRes.game.revision, rev0 + 1)
  assert.equal(replayRes.game.players[0].stats.Pistas, 1, 'Não pode debitar pista duas vezes')
  assert.deepEqual(replayRes.game.roll.dice, [5, 2, 2])

  // Reutilizar o mesmo commandId com conteúdo diferente -> erro command_conflict sem mutação
  assert.throws(
    () => submit(first.game, 0, {...cmd1, index: 1}),
    e => e.reasonCode === 'command_conflict' && /conteúdo diferente/i.test(e.message)
  )
  assert.equal(first.game.players[0].stats.Pistas, 1)

  // Novo commandId na revisão obsoleta -> stale_revision sem mutação
  assert.throws(
    () => submit(first.game, 0, {...cmd1, commandId: 'cmd-f07-2'}),
    e => e.reasonCode === 'stale_revision' && /mesa mudou/i.test(e.message)
  )

  // 2) Sessão WebSocket + SQLite: dois assentos na mesma revisão + persistência do recibo após reconexão
  const a = channel(db)
  const b = channel(db)
  const wA = a.send('create', {name: 'Ana', protocol}).find(m => m.welcome).welcome
  const wB = b.send('join', {code: wA.code, name: 'Beto'}).find(m => m.welcome).welcome
  a.send('hero', {hero: 'zoey-samaras', choice: 0})
  b.send('hero', {hero: 'michael-mcglen', choice: 0})
  a.send('start', {expanded: true})
  const room = db.enter({a: 'resume', ...wA}).room
  room.game.players[0].assets = ['Crucifixo da Zoey']
  room.game.players[0].stats.Vida = 5
  const injuryMsgs = a.send('injury', {player: 0, damage: 1, horror: 0})
  const qPatch = injuryMsgs.find(m => m.patch?.question)?.patch
  assert.equal(qPatch.question.type, 'harm')
  const qRev = qPatch.revision
  const qNonce = qPatch.question.nonce

  // Assento 1 tenta responder à decisão pessoal do Assento 0 -> not_decider sem mutação
  const wrongSeat = b.send('answer', {nonce: qNonce, rows: [], expectedRevision: qRev, commandId: 'b-steal'})
  assert.equal(wrongSeat.at(-1).reasonCode, 'not_decider')
  assert.equal(room.game.revision, qRev)
  // Falha não consome commandId do assento 1
  assert.ok(!(room.game.commandReceipts || []).some(r => r.commandId === 'b-steal'))

  // Assento 0 confirma com commandId -> sucesso único e persistido em SQLite
  const okMsgs = a.send('answer', {nonce: qNonce, rows: [], expectedRevision: qRev, commandId: 'a-harm-1'})
  const rec1 = okMsgs.find(m => m.receipt)?.receipt
  assert.equal(rec1.replayed, false)
  assert.equal(rec1.revision, qRev + 1)
  assert.equal(room.game.players[0].stats.Vida, 4)

  // Reenvio duplicado antes de desconectar -> recibo recuperado, sem nova perda
  const dupMsgs = a.send('answer', {nonce: qNonce, rows: [], expectedRevision: qRev, commandId: 'a-harm-1'})
  assert.equal(dupMsgs.length, 1)
  assert.equal(dupMsgs[0].receipt.replayed, true)
  assert.equal(dupMsgs[0].receipt.revision, qRev + 1)
  assert.equal(room.game.players[0].stats.Vida, 4)

  // Fechar ambos os clientes (evicção da memória -> SQLite), reconectar e reenviar o mesmo commandId
  a.close()
  b.close()
  const a2 = channel(db)
  a2.send('resume', wA)
  const postReconnectDup = a2.send('answer', {nonce: qNonce, rows: [], expectedRevision: qRev, commandId: 'a-harm-1'})
  assert.equal(postReconnectDup.length, 1)
  assert.equal(postReconnectDup[0].receipt.replayed, true)
  assert.equal(postReconnectDup[0].receipt.revision, qRev + 1)
  a2.close()
})

test('M02 · reconexão antes de rolar, após o sorteio e durante teste filho restaura tudo sem duplicar', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  // Ponto 1: desconectar ANTES de rolar (reação Crucifixo pendente + afterEngageAttack na fila)
  let a = channel(db), b = channel(db)
  const wA = a.send('create', {name: 'Zoey', protocol}).find(m => m.welcome).welcome
  const wB = b.send('join', {code: wA.code, name: 'Agnes'}).find(m => m.welcome).welcome
  a.send('hero', {hero: 'zoey-samaras', choice: 0})
  b.send('hero', {hero: 'agnes-baker', choice: 0})
  a.send('start', {expanded: true})
  const room = db.enter({a: 'resume', ...wA}).room
  let g = structuredClone(room.game)
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  g.players[0].assets = ['Crucifixo da Zoey']
  g.players[0].spot = EST
  g.players[1].spot = EST
  g.players[1].assets = ['Intervenção']
  g.players[1].stats.Sanidade = 8
  monster(g, 954500, {engaged: null, spot: EST})
  db.save(room, g)

  const preRoll = a.send('guided', {name: 'Atacar', id: 'm1'})
  const qCrucifix = preRoll.find(m => m.patch?.question)?.patch?.question
  assert.match(qCrucifix.title, /Crucifixo/)
  const revPre = room.game.revision

  // Desconectar ambos (db.drop remove da memória), reconectar do SQLite
  a.close(); b.close()
  a = channel(db); b = channel(db)
  const resA1 = a.send('resume', wA).find(m => m.patch).patch
  b.send('resume', wB)
  assert.equal(resA1.revision, revPre)
  assert.equal(resA1.question.nonce, qCrucifix.nonce)
  assert.equal(resA1.test, null)

  // Passar no Crucifixo -> abre a rolagem pai (Atacar) uma única vez
  const rollMsgs = a.send('answer', {nonce: qCrucifix.nonce, value: 'skip'})
  const testPatch = rollMsgs.find(m => m.patch?.test)?.patch
  assert.equal(testPatch.test.name, 'Atacar')
  const diceAfterRoll = [...testPatch.roll.dice]
  const seqAfterRoll = testPatch.roll.sequence
  const revAfterRoll = testPatch.revision

  // Ponto 2: desconectar APÓS o sorteio -> reconectar restaura exatamente os mesmos dados sem novo sorteio
  a.close(); b.close()
  a = channel(db); b = channel(db)
  const resA2 = a.send('resume', wA).find(m => m.patch).patch
  b.send('resume', wB)
  assert.equal(resA2.revision, revAfterRoll)
  assert.deepEqual(resA2.roll.dice, diceAfterRoll)
  assert.equal(resA2.roll.sequence, seqAfterRoll)
  assert.equal(resA2.test.name, 'Atacar')

  // Ponto 3: abrir teste filho (Intervenção de Agnes -> g.suspended) e desconectar DURANTE o teste filho
  const assistMsgs = b.send('activate', {id: 'base:Intervenção'})
  const childPatch = assistMsgs.find(m => m.patch?.test)?.patch
  assert.equal(childPatch.test.name, 'Intervenção')
  assert.equal(childPatch.test.i, 1)
  const childDice = [...childPatch.roll.dice]
  const revChild = childPatch.revision

  a.close(); b.close()
  a = channel(db); b = channel(db)
  a.send('resume', wA)
  const resB3 = b.send('resume', wB).find(m => m.patch).patch
  assert.equal(resB3.revision, revChild)
  assert.equal(resB3.test.name, 'Intervenção')
  assert.deepEqual(resB3.roll.dice, childDice)

  // Resolver teste filho após reconexão -> restaura teste pai com os mesmos dados originais + bônus de Intervenção
  const childHits = resB3.roll.hits
  const resumedParent = b.send('resolve', {}).find(m => m.patch?.test)?.patch
  assert.equal(resumedParent.test.name, 'Atacar')
  assert.equal(resumedParent.test.i, 0)
  assert.deepEqual(resumedParent.roll.dice, diceAfterRoll, 'Dados originais do teste pai preservados sem novo sorteio')
  assert.equal(resumedParent.roll.extra, childHits)
  a.close(); b.close()
})

test('M03 · sigilo de mãos, baralhos, monstros encobertos, erros e prévia sem mutação ou aleatoriedade', () => {
  let g = hand(mesa('jenny-barnes'), 565013, 0) // Cigarreira da Sorte na mão de Jenny (assento 0)
  monster(g, 91500, {engaged: null, spot: EST}) // Encoberto preparado

  const v1 = view(g, 1)
  const serializedV1 = JSON.stringify(v1)
  assert.equal(v1.piles, undefined)
  assert.equal(v1.discards, undefined)
  assert.equal(v1.bag, undefined)
  assert.equal(v1.history, undefined)
  assert.equal(v1.commandReceipts, undefined)
  assert.ok(!serializedV1.includes('mao-565013'))
  assert.ok(!serializedV1.includes('Cigarreira da Sorte'))
  assert.equal(v1.table.find(c => c.id === 'm1').monster.concealed, true)
  assert.equal(v1.table.find(c => c.id === 'm1').monster.hp, undefined)

  // Erros ao tentar acessar carta privada do assento 0 não vazam nome nem conteúdo
  for (const fn of [
    () => image(g, 1, {id: 'mao-565013'}),
    () => apply(g, 1, {a: 'card', id: 'mao-565013', op: 'flip'}),
    () => apply(g, 1, {a: 'activate', id: 'mao-565013'}),
  ]) {
    assert.throws(fn, e => !/Cigarreira/i.test(e.message))
  }

  // Prévia não muta estado nem consome aleatoriedade
  const before = canonicalJSON(g)
  const {result: plan, samples} = capture(() => preview(g, 0, {a: 'roll', skill: 'Força', mod: 0}))
  assert.ok(plan.count > 0)
  assert.deepEqual(samples, [], 'Prévia não pode sortear números aleatórios')
  assert.equal(canonicalJSON(g), before, 'Prévia não pode alterar o estado')
})

test('M04 · replay e paridade JS↔Lua invariantes à ordem das chaves JSON (preserva [], 0, false, d1/d2)', () => {
  // 1) Replay do motor Web invariante à permutação das chaves JSON do instantâneo
  let g = lobby('M04')
  join(g, 'Um')
  const {game: started, trace: tStart} = recordCommand(g, 0, {a: 'start'})
  const permutedStart = replayCommand(permuteKeys(JSON.parse(JSON.stringify(g))), permuteKeys(tStart))
  assert.equal(canonicalDigest(permutedStart), canonicalDigest(started))

  const {game: rolled, trace: tRoll} = recordCommand(started, 0, {a: 'roll', skill: 'Força', mod: 0})
  const permutedRoll = replayCommand(permuteKeys(JSON.parse(JSON.stringify(started))), permuteKeys(tRoll))
  assert.equal(canonicalDigest(permutedRoll), canonicalDigest(rolled))

  // 2) JS e Lua recebendo objetos com chaves invertidas produzem saída idêntica preservando [], 0, false e d1/d2
  const inv = {investigador: 702500, cartas: [565000, 565013], recursos: {pistas: 2, maos_livres: 2}, estado: {espaco_perdicao: 0}}
  const poolCtx = {acao: 'Atacar', monstro_tts: 92100}
  const testState = {tipo_acao: 'atacar', proficiencia: 'Determinação', faces: [6, 4], limiar: 5}
  const manipReq = {estado_inv: inv, estado_teste: testState, acao: {tipo: 'ativar', carta_tts: 565013, dieIds: ['d2']}}
  const postEvent = {tipo_acao: 'atacar', proficiencia: 'Determinação', dados_rolados: 2, sucessos: 2, faces: [6, 4], dado_menor_que_6: true, dieIds: ['d2']}

  const [jsPoolNorm] = calcularTeste(structuredClone(inv), structuredClone(poolCtx))
  const [jsPoolPerm] = calcularTeste(permuteKeys(inv), permuteKeys(poolCtx))
  const [jsPostNorm] = resolverPosTeste(structuredClone(inv), structuredClone(postEvent))
  const [jsPostPerm] = resolverPosTeste(permuteKeys(inv), permuteKeys(postEvent))
  const [jsManipNorm] = aplicarManipulacaoTeste(structuredClone(inv), structuredClone(testState), structuredClone(manipReq.acao))
  const [jsManipPerm] = aplicarManipulacaoTeste(permuteKeys(inv), permuteKeys(testState), permuteKeys(manipReq.acao))

  const [luaPoolNorm, luaPoolPerm, luaPostNorm, luaPostPerm, luaManipNorm, luaManipPerm] = runLuaCalls([
    ['p1', 'pool', inv, poolCtx],
    ['p2', 'pool', permuteKeys(inv), permuteKeys(poolCtx)],
    ['o1', 'post', inv, postEvent],
    ['o2', 'post', permuteKeys(inv), permuteKeys(postEvent)],
    ['m1', 'manip', manipReq, {}],
    ['m2', 'manip', permuteKeys(manipReq), {}],
  ])

  assert.equal(canonicalJSON(jsPoolNorm), canonicalJSON(jsPoolPerm))
  assert.equal(canonicalJSON(jsPoolNorm), canonicalJSON(luaPoolNorm))
  assert.equal(canonicalJSON(luaPoolNorm), canonicalJSON(luaPoolPerm))

  assert.equal(canonicalJSON(jsPostNorm), canonicalJSON(jsPostPerm))
  assert.equal(canonicalJSON(jsPostNorm), canonicalJSON(luaPostNorm))
  assert.equal(canonicalJSON(luaPostNorm), canonicalJSON(luaPostPerm))

  assert.equal(canonicalJSON(jsManipNorm), canonicalJSON(jsManipPerm))
  assert.equal(canonicalJSON(jsManipNorm), canonicalJSON(luaManipNorm))
  assert.equal(canonicalJSON(luaManipNorm), canonicalJSON(luaManipPerm))

  // Checar explicitamente preservação de [], 0, false e identidade d1/d2
  assert.deepEqual(luaManipNorm.depois.dados.map(d => d.dieId), ['d1', 'd2'])
  assert.deepEqual(luaManipNorm.depois.dados[0].adjustments, [])
  assert.deepEqual(luaManipNorm.depois.obrigatorios_pendentes, [])
  assert.equal(luaManipNorm.pistas_gastas, 0)
  assert.equal(luaManipNorm.sorteios_extras, 0)
  assert.equal(luaManipNorm.inalterado, false)
  assert.equal(luaManipNorm.depois.dados[0].generation, 0)
})

test('R03 · gastar concentração de outra proficiência (ou da mesma) rerrola sem recalcular o acervo já rolado', () => {
  let g = monster(mesa('jenny-barnes'), 952400)
  g.players[0].focus = ['Observação', 'Força']
  g = play(g, 'guided', {name: 'Atacar', id: 'm1'})
  assert.equal(g.roll.skill, 'Força')
  assert.equal(g.roll.dice.length, 4, 'Força 3 + 1 concentração de Força = 4 dados')
  g = faces(g, 1, 2, 3, 4)

  // Gastar concentração de OUTRA proficiência (Observação) -> mantém 4 dados
  g = play(g, 'reroll', {index: 0, cost: 'Observação'})
  assert.deepEqual(g.players[0].focus, ['Força'])
  assert.equal(g.roll.dice.length, 4)
  assert.deepEqual(g.roll.dice.slice(1), [2, 3, 4])

  // Gastar a concentração da MESMA proficiência (Força) -> mantém 4 dados sem encolher o acervo
  g = play(g, 'reroll', {index: 1, cost: 'Força'})
  assert.deepEqual(g.players[0].focus, [])
  assert.equal(g.roll.dice.length, 4)
  assert.deepEqual(g.roll.dice.slice(2), [3, 4])

  // Tentar gastar concentração inexistente -> recusa sem mutação
  const before = canonicalJSON(g)
  assert.throws(() => play(g, 'reroll', {index: 2, cost: 'Conhecimento'}), /custo da rerrolagem/)
  assert.equal(canonicalJSON(g), before)
})

test('R06 · dois alvos de ataque aplicam só o modificador escolhido e efeitos simultâneos expõem escolha de ordem', () => {
  // 1) Dois monstros no mesmo espaço: sem id recusa; cada alvo aplica apenas seu próprio modificador
  let g = monster(mesa('jenny-barnes'), 952400, {id: 'm1'}) // mod 0
  monster(g, 950400, {id: 'm2'}) // Declan mod -2
  assert.throws(() => play(g, 'guided', {name: 'Atacar'}), /Escolha um monstro/)
  assert.equal(preview(g, 0, {a: 'guided', name: 'Atacar', id: 'm1'}).count, 3)
  assert.equal(preview(g, 0, {a: 'guided', name: 'Atacar', id: 'm2'}).count, 1)
  assert.equal(play(g, 'guided', {name: 'Atacar', id: 'm1'}).roll.dice.length, 3)
  assert.equal(play(g, 'guided', {name: 'Atacar', id: 'm2'}).roll.dice.length, 1)

  // 2) Efeitos simultâneos (Kate Winthrop + Descobertas Replicáveis ao analisar 2 pistas) -> oferece escolha de ordem
  let k = mesa('kate-winthrop')
  k.players[0].assets = ['Descobertas Replicáveis']
  k.players[0].stats.Pistas = 2
  k = play(k, 'guided', {name: 'Analisar'})
  k = play(faces(k, 6, 6, 6, 6), 'resolve')
  assert.equal(k.question?.title, 'Escolha o próximo efeito')
  assert.equal(k.question.options.length, 2)
  const labels = k.question.options.map(o => o[1])
  assert.ok(labels.some(l => /Descobertas Replicáveis/.test(l)))
  assert.ok(labels.some(l => /Veja o Panorama Completo/.test(l)))

  // Escolher a 2ª opção primeiro e depois a 1ª (provando que não força ordem por iteração)
  const optDesc = k.question.options.find(o => /Descobertas Replicáveis/.test(o[1]))[0]
  const optKate = k.question.options.find(o => /Veja o Panorama Completo/.test(o[1]))[0]

  let ordemA = pick(k, new RegExp('^' + optDesc + '\\b'))
  assert.match(ordemA.question.title, /Descobertas Replicáveis/)
  ordemA = pick(ordemA, /cenário/)
  assert.match(ordemA.question.title, /Veja o Panorama Completo/)

  let ordemB = pick(k, new RegExp('^' + optKate + '\\b'))
  assert.match(ordemB.question.title, /Veja o Panorama Completo/)
})
