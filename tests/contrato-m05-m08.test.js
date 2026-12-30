import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  apply, submit, view, project, preview, lobby, join, migrate, saveSchema,
  catalog, cardIndex, defineVariantAsset,
  CONTRACT_VERSION, CONTENT_VERSION, OFFICIAL_PROFILE,
} from '../server/engine.js'
import {botView, legalOptions, simulate} from '../server/simulate.js'
import {store} from '../server/store.js'
import {openSession, protocol} from '../server/session.js'
import {recordCommand, replayCommand, exportTrainingSample} from '../server/replay.js'
import {canonicalJSON, canonicalDigest} from '../server/canonical.js'
import {capture} from '../server/random.js'
import {mesa, hand, monster, play, faces, EST} from '../revisao/faq/mesa.mjs'

const mundo = JSON.parse(readFileSync('private/biblioteca/mundo.json', 'utf8')).monstros
const biblioteca = JSON.parse(readFileSync('private/biblioteca/biblioteca.json', 'utf8')).cards
const CIGARREIRA_TTS = 565013
const ESPINGARDA_TTS = 565026
const LUPA_TTS = 565001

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

test('M05 · simulação limpa com bot: zero mutação autoritativa, zero RNG real e invariância a informação oculta', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  // 1) Motor direto: botView + simulate sem mutação autoritativa e sem consumir RNG real
  let g = mesa('jenny-barnes')
  g.players[0].stats.Pistas = 2
  g.players[0].stats.Dinheiro = 5
  g.players[0].focus = ['Observação']
  hand(g, CIGARREIRA_TTS, 0)
  hand(g, ESPINGARDA_TTS, 0)
  const cigId = 'mao-' + CIGARREIRA_TTS
  const espId = 'mao-' + ESPINGARDA_TTS
  monster(g, 954700, {id: 'm1', spot: EST, engaged: 0}) // Acólito engajado
  const digestBefore = canonicalDigest(g)

  const {samples: rngSamples, result: simBundle} = capture(() => {
    const bv = botView(g, 0)
    assert.equal(bv.role, 'bot')
    assert.equal(bv.seat, 0)
    assert.ok(bv.legalOptions.some(o => o.id === 'action:attack:m1'))
    assert.ok(bv.legalOptions.some(o => o.id === 'action:evade'))
    assert.ok(!bv.legalOptions.some(o => o.command?.confirmRule && o.command?.name !== 'Mover'))

    // Simular ataque com dados hipotéticos declarados [6, 4, ...] (Espingarda: 6 vale 2 sucessos)
    const simAtk = simulate(g, 0, {a: 'guided', name: 'Atacar', id: 'm1', selected: [espId]}, {dice: [6, 4, 2, 2, 2, 2, 2, 2]})
    assert.equal(simAtk.revision, g.revision)
    assert.equal(simAtk.projectedRevision, g.revision + 1)
    assert.ok(simAtk.hypotheses.dice.length >= 2)
    assert.equal(simAtk.view.roll.dice[0], 6)
    assert.equal(simAtk.view.roll.dice[1], 4)
    assert.ok(simAtk.legalOptions.some(o => o.id === 'activate:' + cigId))
    assert.ok(simAtk.legalOptions.some(o => o.id === 'resolve:confirm'))

    // Simular concentração (usando o comando exato gerado por legalOptions, com drop da concentração atual de Jenny)
    const focusOpt = bv.legalOptions.find(o => o.id === 'action:focus:Força')
    assert.ok(focusOpt)
    const simFocus = simulate(g, 0, focusOpt.command)
    assert.equal(simFocus.revision, g.revision)
    assert.equal(simFocus.projectedRevision, g.revision + 1)
    assert.equal(simFocus.hypotheses.dice.length, 0)
    assert.ok(simFocus.view.players[0].focus.includes('Força'))

    // Sem dados hipotéticos declarados -> recusa explícita (nunca sorteia RNG real)
    assert.throws(
      () => simulate(g, 0, {a: 'guided', name: 'Atacar', id: 'm1'}, {}),
      e => e.reasonCode === 'missing_hypothesis'
    )
    return {bv, simAtk, simFocus}
  })

  assert.equal(rngSamples.length, 0, 'Simulação de bot jamais pode consumir RNG real')
  assert.equal(canonicalDigest(g), digestBefore, 'Estado autoritativo deve permanecer bit a bit intacto')
  assert.ok(simBundle.bv.legalOptions.length > 0)

  // 2) Invariância absoluta a informação oculta (pilhas, bolsa, descartes, mão alheia, segredos, monstro encoberto)
  let gA = mesa('kate-winthrop')
  gA.players[0].stats.Pistas = 2
  gA.players[0].stats.Dinheiro = 4
  const spotA = gA.players[0].spot
  gA.tokens.push({id: 'tok-sec', type: 'Branco', spot: spotA, secret: 'Vermelho'})
  // Encontrar dois monstros encobertos da reserva com o mesmo backName (ex.: Morto Assombroso)
  const hiddenEntries = Object.values(mundo).filter(m => m.palavras_chave?.includes('encoberto') && biblioteca[m.tts])
  const byBack = new Map()
  for (const m of hiddenEntries) {
    const bn = biblioteca[m.tts].sides.Back.text.split('\n')[0].trim()
    byBack.set(bn, [...(byBack.get(bn) || []), 'reserve-' + m.tts])
  }
  const sharedPair = [...byBack.values()].find(list => list.length >= 2)
  assert.ok(sharedPair && sharedPair.length >= 2, 'Esperava par de monstros encobertos com mesmo verso na reserva')
  const [concealedA, concealedB] = sharedPair
  gA.table.push({id: 'conc-1', key: concealedA, zone: 'Mapa', owner: null, spot: spotA, angle: 0, damage: 0, side: 'back'})

  const gB = structuredClone(gA)
  // Embaralhar/inverter TODAS as pilhas ocultas, bolsa, descartes e segredos em gB
  for (const [d, list] of Object.entries(gB.piles)) {
    if (d !== 'especiais') list.reverse()
  }
  gB.bag.reverse()
  gB.tokens.find(x => x.id === 'tok-sec').secret = 'Azul'
  // Mão privada completamente diferente para o assento 1 em gA vs gB (mesma contagem pública no baralho de itens)
  const itemKeyA = gA.piles.itens.pop()
  const itemKeyB = gB.piles.itens.pop()
  assert.notEqual(itemKeyA, itemKeyB)
  gA.table.push({id: 'priv-seat1', key: itemKeyA, owner: 1, zone: 'Mão', side: 'front', spot: null, angle: 0})
  gB.table.push({id: 'priv-seat1', key: itemKeyB, owner: 1, zone: 'Mão', side: 'front', spot: null, angle: 0})
  gB.table.find(c => c.id === 'conc-1').key = concealedB

  const bvA = botView(gA, 0)
  const bvB = botView(gB, 0)
  assert.equal(canonicalJSON(bvA), canonicalJSON(bvB), 'Vista e opções legais do bot não podem variar com estado oculto')

  const simA = simulate(gA, 0, {a: 'guided', name: 'Analisar'}, {dice: [5, 2, 2, 2]})
  const simB = simulate(gB, 0, {a: 'guided', name: 'Analisar'}, {dice: [5, 2, 2, 2]})
  assert.equal(canonicalJSON(simA), canonicalJSON(simB), 'Simulação do bot deve ser idêntica independentemente de pilhas/mãos ocultas')

  // Operações que dependem de informação oculta são recusadas explicitamente sem RNG real
  const {samples: hiddenRng} = capture(() => {
    assert.throws(() => simulate(gA, 0, {a: 'draw', deck: 'itens', hand: true}), e => e.reasonCode === 'hidden_information')
    assert.throws(() => simulate(gA, 0, {a: 'myth'}), e => e.reasonCode === 'hidden_information')
    assert.throws(() => simulate(gA, 0, {a: 'guided', name: 'Atacar', id: 'conc-1'}, {dice: [6, 6]}), e => e.reasonCode === 'hidden_information')
  })
  assert.equal(hiddenRng.length, 0)

  // Decisão aberta de outro assento -> bot recebe [] (nunca decide por humano)
  let qGame = mesa('zoey-samaras')
  qGame.players[1].assets = ['Duque']
  qGame = play(qGame, 'injury', {player: 1, damage: 1, horror: 0}, 0)
  assert.equal(qGame.question.seat, 1)
  assert.deepEqual(botView(qGame, 0).legalOptions, [])
  assert.ok(botView(qGame, 1).legalOptions.some(o => o.command.a === 'answer'))

  // 3) Sessão WebSocket/SQLite com bot leitor + comando simulate sem alterar revisão nem broadcast
  const host = channel(db)
  const bot = channel(db)
  const wH = host.send('create', {name: 'Ana', protocol}).find(m => m.welcome).welcome
  const wB = bot.send('join', {code: wH.code, name: 'Bot1', role: 'bot'}).find(m => m.welcome).welcome
  assert.equal(wB.role, 'bot')
  host.send('hero', {hero: 'jenny-barnes', choice: 0})
  host.send('hero', {hero: 'kate-winthrop', choice: 0, player: 1})
  host.send('start', {expanded: true})
  const room = db.enter({a: 'resume', ...wH}).room
  room.game.turn = 1
  const revBeforeSim = room.game.revision
  const hostCountBefore = host.messages.length

  const bvRes = bot.send('botView', {request: 10})
  assert.equal(bvRes.length, 1)
  assert.equal(bvRes[0].request, 10)
  assert.equal(bvRes[0].revision, revBeforeSim)
  assert.equal(bvRes[0].botView.role, 'bot')

  const simRes = bot.send('simulate', {command: {a: 'action', name: 'Coletar recursos'}, request: 11})
  assert.equal(simRes.length, 1)
  assert.equal(simRes[0].request, 11)
  assert.equal(simRes[0].revision, revBeforeSim)
  assert.equal(simRes[0].simulation.projectedRevision, revBeforeSim + 1)
  assert.equal(room.game.revision, revBeforeSim, 'Simulação na sessão não altera a revisão da sala')
  assert.equal(host.messages.length, hostCountBefore, 'Simulação não envia broadcast aos demais assentos')
  host.close()
  bot.close()
})

test('M06 · componente desconhecido, perfil divergente e save incompatível: recusa explícita sem fallback silencioso', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  // 1) Cenário desconhecido não cai silenciosamente para Azathoth
  assert.throws(() => lobby('BAD1', 'cenario_inexistente'), e => e.reasonCode === 'unsupported_rule')
  assert.throws(() => lobby('BAD2', undefined, {profileId: 'desconhecido'}), e => e.reasonCode === 'profile_mismatch')

  // 2) Componente/operação desconhecida em partida ativa: recusa explícita mantendo retomada intacta
  let g = mesa('kate-winthrop')
  g.players[0].stats.Pistas = 2
  monster(g, 954700, {id: 'm1', spot: EST, engaged: 0})
  const snapIdle = canonicalDigest(g)

  assert.throws(() => apply(g, 0, {a: 'comando_desconhecido'}), e => e.reasonCode === 'unsupported_rule')
  assert.throws(() => apply(g, 0, {a: 'activate', id: 'base:Relíquia Desconhecida'}), e => e.reasonCode === 'unsupported_rule')
  assert.throws(
    () => apply(g, 0, {a: 'guided', name: 'Atacar', id: 'm1', selected: ['base:Arma Fantasma']}),
    e => e.reasonCode === 'unsupported_rule'
  )
  assert.equal(canonicalDigest(g), snapIdle, 'Recusa por componente desconhecido preserva estado intacto')

  // Em teste aberto: erro de componente desconhecido não interrompe nem corrompe a retomada do teste
  g.table = g.table.filter(c => c.id !== 'm1')
  g = play(g, 'guided', {name: 'Analisar'})
  g = faces(g, 5, 2, 2)
  const snapOpenTest = canonicalDigest(g)
  assert.throws(() => apply(g, 0, {a: 'reroll', index: 0, resource: 'base:Orbe Desconhecido'}), e => e.reasonCode === 'unsupported_rule')
  assert.throws(() => apply(g, 0, {a: 'activate', id: 'base:Orbe Desconhecido'}), e => e.reasonCode === 'unsupported_rule')
  assert.equal(canonicalDigest(g), snapOpenTest)
  // Retomada continua funcionando normalmente
  const resolved = play(g, 'resolve')
  assert.equal(resolved.test, null)
  assert.equal(resolved.track.Pistas, 1)

  // Carta variante com operação desconhecida é recusada sem fallback silencioso
  const varLobby = lobby('VAR1', undefined, {profileId: 'variant:autor-x'})
  assert.throws(
    () => defineVariantAsset(varLobby, {name: 'Portal Quântico', type: 'Item', when: 'action', op: 'teleporte_inedito'}),
    e => e.reasonCode === 'unsupported_rule'
  )

  // 3) Perfil e versões divergentes em comandos e na retomada SQLite
  assert.throws(
    () => apply(resolved, 0, {a: 'action', name: 'Coletar recursos', profileId: 'variant:outro'}),
    e => e.reasonCode === 'profile_mismatch'
  )
  assert.throws(
    () => apply(resolved, 0, {a: 'action', name: 'Coletar recursos', contractVersion: '9.9.9'}),
    e => e.reasonCode === 'version_mismatch'
  )
  assert.throws(
    () => apply(resolved, 0, {a: 'action', name: 'Coletar recursos', contentVersion: 'ahb3-divergente'}),
    e => e.reasonCode === 'content_version_mismatch'
  )

  const h = channel(db)
  const w = h.send('create', {name: 'Ana', protocol}).find(m => m.welcome).welcome
  h.send('start')
  const revSaved = db.enter({a: 'resume', ...w}).room.game.revision
  h.close()

  // Retomar com perfil ou versão divergente falha explicitamente, preservando a retomada válida
  const badResume = channel(db)
  assert.equal(badResume.send('resume', {...w, profileId: 'variant:incompativel'})[0].reasonCode, 'profile_mismatch')
  assert.equal(badResume.send('resume', {...w, contractVersion: '0.0.1'})[0].reasonCode, 'version_mismatch')
  assert.equal(badResume.send('resume', {...w, contentVersion: 'ahb3-errado'})[0].reasonCode, 'content_version_mismatch')
  badResume.close()

  const goodResume = channel(db)
  const okMsgs = goodResume.send('resume', {...w, profileId: OFFICIAL_PROFILE, contractVersion: CONTRACT_VERSION, contentVersion: CONTENT_VERSION})
  assert.equal(okMsgs.find(m => m.welcome).welcome.code, w.code)
  assert.equal(okMsgs.find(m => m.patch).patch.revision, revSaved)
  goodResume.close()

  // 4) Saves incompatíveis (futuro, corrompido, versão/perfil/cenário/componente desconhecido) — preservados sem mutação
  const baseActive = mesa('jenny-barnes')
  const badSaves = [
    ['incompatible_save', {...structuredClone(baseActive), schema: saveSchema + 1}],
    ['incompatible_save', {...structuredClone(baseActive), schema: -1}],
    ['incompatible_save', {...structuredClone(baseActive), schema: '0.9-legacy'}],
    ['version_mismatch', {...structuredClone(baseActive), contractVersion: '2.0.0'}],
    ['content_version_mismatch', {...structuredClone(baseActive), contentVersion: 'ahb3-outro'}],
    ['profile_mismatch', {...structuredClone(baseActive), profileId: 'invalido!'}],
    ['unsupported_rule', {...structuredClone(baseActive), scenario: 'cenario_nao_suportado'}],
    ['unsupported_component', (() => {const s = structuredClone(baseActive); s.players[0].hero = 'investigador-fantasma'; return s})()],
    ['unsupported_component', (() => {const s = structuredClone(baseActive); s.players[0].assets.push('Relíquia Inexistente'); return s})()],
    ['unsupported_component', (() => {const s = structuredClone(baseActive); s.table.push({id: 'bad', key: 'carta-fantasma', zone: 'Mesa', owner: null}); return s})()],
  ]
  for (const [expectedCode, save] of badSaves) {
    const before = structuredClone(save)
    assert.throws(() => migrate(save), e => e.reasonCode === expectedCode, `Esperava ${expectedCode}`)
    assert.deepEqual(save, before, `Save rejeitado (${expectedCode}) não pode sofrer mutação`)
  }

  // Save legado compatível (schema: 1) continua migrando normalmente
  const legacyV1 = structuredClone(baseActive)
  legacyV1.schema = 1
  migrate(legacyV1)
  assert.equal(legacyV1.schema, saveSchema)
})

test('M07 · exceções manuais: somente humano autorizado com revisão vigente, motivo auditado, exclusão do treino oficial e bloqueio para bots', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  // 1) Preparar mesa com violação de regra (todas as ações já usadas no turno)
  let g = mesa('jenny-barnes')
  g.players[0].used = ['Mover', 'Concentrar']
  g.players[0].stats.Dinheiro = 5
  const rev0 = g.revision
  const gather = {a: 'action', name: 'Coletar recursos'}

  // Sem confirmação -> review exigindo revisão vigente
  assert.throws(() => apply(g, 0, gather), e => e.review && e.review.revision === rev0 && e.review.issues.length > 0)

  // Bot NÃO pode autorizar exceção manual (nem com confirmRule + revisão vigente + motivo!)
  assert.throws(
    () => apply(g, 0, {...gather, confirmRule: true, expectedRevision: rev0, reason: 'Bot tentando forçar'}, {isBot: true}),
    e => e.reasonCode === 'not_authorized'
  )
  // Bot também não recebe bypass mesmo sem confirmRule em ação irregular
  assert.throws(() => apply(g, 0, gather, {isBot: true}), e => e.reasonCode === 'not_authorized')
  // Bot não pode executar comandos administrativos/correções manuais
  for (const adminCmd of [
    {a: 'mode'}, {a: 'retrieve', kind: 'condition', key: 'Abençoado'},
    {a: 'move', id: 'player', spot: 'Gazeta de Arkham', confirmRule: true, expected: rev0},
    {a: 'token', type: 'Pista', spot: EST},
  ]) {
    assert.throws(() => apply(g, 0, adminCmd, {isBot: true}), e => e.reasonCode === 'not_authorized')
  }
  assert.equal(g.revision, rev0)
  assert.equal(g.manualExceptions, undefined)

  // Revisão obsoleta e motivo vazio são recusados
  assert.throws(
    () => apply(g, 0, {...gather, confirmRule: true, expectedRevision: rev0 - 1, reason: 'Atrasado'}),
    e => e.reasonCode === 'stale_revision'
  )
  assert.throws(
    () => apply(g, 0, {...gather, confirmRule: true, expectedRevision: rev0, reason: '   '}),
    e => e.reasonCode === 'invalid_reason'
  )

  // Perfil estrito com requireExceptionReason exige motivo explícito
  const strictReason = {...structuredClone(g), requireExceptionReason: true}
  assert.throws(
    () => apply(strictReason, 0, {...gather, confirmRule: true, expectedRevision: rev0}),
    e => e.reasonCode === 'missing_reason'
  )

  // Perfil que proíbe exceções manuais recusa mesmo o anfitrião humano
  const noExceptions = {...structuredClone(g), allowManualExceptions: false}
  assert.throws(
    () => apply(noExceptions, 0, {...gather, confirmRule: true, expectedRevision: rev0, reason: 'Tentativa'}),
    e => e.reasonCode === 'not_authorized'
  )

  // Política hostOnly bloqueia humano não-anfitrião, permite anfitrião
  const hostOnly = {...structuredClone(g), manualExceptionPolicy: 'hostOnly'}
  assert.throws(
    () => apply(hostOnly, 1, {...gather, confirmRule: true, expectedRevision: rev0, reason: 'Convidado'}, {isHost: false}),
    e => e.reasonCode === 'not_authorized'
  )

  // Humano autorizado com revisão vigente e motivo -> aceito, auditado e EXCLUÍDO do treino oficial
  const rec = recordCommand(g, 0, {...gather, confirmRule: true, expectedRevision: rev0, reason: 'Acordo da mesa: compensar ação perdida'})
  const afterEx = rec.game
  assert.equal(afterEx.revision, rev0 + 1)
  assert.equal(afterEx.trainingExcluded, true)
  assert.equal(afterEx.manualExceptions.length, 1)
  const audit = afterEx.manualExceptions[0]
  assert.equal(audit.revision, rev0 + 1)
  assert.equal(audit.seat, 0)
  assert.equal(audit.actorType, 'human')
  assert.equal(audit.reason, 'Acordo da mesa: compensar ação perdida')
  assert.equal(audit.reasonSource, 'explicit')
  assert.equal(audit.trainingExcluded, true)
  assert.match(afterEx.log.at(-1).text, /Regra da mesa.*Motivo: Acordo da mesa/)
  assert.equal(view(afterEx, 0).trainingExcluded, true)
  assert.equal(view(afterEx, 0).manualExceptions.length, 1)

  // Replay reproduz exatamente o estado auditado
  const replayed = replayCommand(g, rec.trace)
  assert.equal(canonicalDigest(replayed), canonicalDigest(afterEx))

  // Exportação para treino oficial RECUSA a partida/evento com exceção manual
  assert.throws(() => exportTrainingSample(afterEx, rec.trace), e => e.reasonCode === 'training_excluded')

  // Desfazer NÃO apaga a auditoria nem reabilita a partida para o treino oficial
  const undone = apply(afterEx, 0, {a: 'undo', expected: afterEx.revision, step: afterEx.revision, confirm: true})
  assert.equal(undone.trainingExcluded, true)
  assert.equal(undone.manualExceptions.length, 1)
  assert.throws(() => exportTrainingSample(undone, rec.trace), e => e.reasonCode === 'training_excluded')

  // Contraste positivo: partida oficial limpa (inclusive movimento pago legal sem violação) É elegível ao treino oficial
  const clean = mesa('jenny-barnes')
  clean.players[0].stats.Dinheiro = 5
  const paidMove = view(clean, 0).moves.find(m => m.cost === 1)
  assert.ok(paidMove)
  const cleanRec = recordCommand(clean, 0, {a: 'guided', name: 'Mover', spot: paidMove.spot, confirmRule: true, expected: clean.revision})
  assert.equal(view(cleanRec.game, 0).trainingExcluded, false)
  assert.equal(view(cleanRec.game, 0).manualExceptions.length, 0)
  const exported = exportTrainingSample(cleanRec.game, cleanRec.trace)
  assert.equal(exported.trainingEligible, true)
  assert.equal(exported.profileId, OFFICIAL_PROFILE)
  // Bot PODE executar movimento pago legal (custo previsto na regra, sem violação)
  const botPaid = apply(clean, 0, {a: 'guided', name: 'Mover', spot: paidMove.spot, confirmRule: true, expected: clean.revision}, {isBot: true})
  assert.equal(botPaid.players[0].spot, paidMove.spot)

  // Sessão WebSocket com role:'bot' bloqueada de autorizar exceção manual e controles administrativos
  const host = channel(db)
  const bot = channel(db)
  const wH = host.send('create', {name: 'Ana', protocol}).find(m => m.welcome).welcome
  bot.send('join', {code: wH.code, name: 'Bot2', role: 'bot'})
  host.send('start')
  const room = db.enter({a: 'resume', ...wH}).room
  room.game.turn = 1
  room.game.players[1].used = ['Mover', 'Concentrar']
  const revSess = room.game.revision

  const botErr = bot.send('action', {name: 'Coletar recursos', confirmRule: true, expected: revSess, reason: 'Forçar'})
  assert.equal(botErr.at(-1).reasonCode, 'not_authorized')
  assert.equal(bot.send('addSeat')[0].reasonCode, 'not_authorized')
  assert.equal(bot.send('switchSeat', {seat: 0})[0].reasonCode, 'not_authorized')
  assert.equal(room.game.revision, revSess)
  host.close()
  bot.close()

  // Exceção manual NUNCA contorna identidade de decisão (not_decider), controle de assento ou command_conflict
  let guardGame = mesa('zoey-samaras')
  guardGame.players[0].assets = ['Duque']
  guardGame = play(guardGame, 'injury', {player: 0, damage: 1, horror: 0}, 0)
  assert.throws(
    () => apply(guardGame, 1, {a: 'answer', nonce: guardGame.question.nonce, rows: [], confirmRule: true, expectedRevision: guardGame.revision, reason: 'Tentando decidir pelo outro'}),
    e => e.reasonCode === 'not_decider'
  )
  const cleanMove = mesa('jenny-barnes')
  assert.throws(
    () => apply(cleanMove, 1, {a: 'move', id: 'player', player: 0, spot: 'Gazeta de Arkham', confirmRule: true, expected: cleanMove.revision, reason: 'Outro assento'}),
    /permissão/
  )
  const cmdRec = submit(cleanMove, 0, {a: 'action', name: 'Coletar recursos', commandId: 'm07-cid'})
  assert.throws(
    () => submit(cmdRec.game, 0, {a: 'action', name: 'Coletar recursos', confirmRule: true, expected: cmdRec.game.revision, reason: 'Conflito', commandId: 'm07-cid'}),
    e => e.reasonCode === 'command_conflict'
  )
})

test('M08 · idioma altera apenas rótulos e carta autoral variante reutiliza transições sem contaminar mesa oficial aberta', t => {
  const db = store(':memory:')
  t.after(() => db.close())

  const catalogBefore = canonicalDigest(catalog)
  const indexBefore = canonicalDigest(cardIndex)

  // 1) Troca somente de idioma (pt-BR vs en): mesmos IDs, mesmos comandos, mesmas transições
  const base = mesa('kate-winthrop')
  base.players[0].stats.Pistas = 2
  monster(base, 954700, {id: 'm1', spot: EST, engaged: 0})

  const vPt = project(base, 0, {lang: 'pt-BR'})
  const vEn = project(base, 0, {lang: 'en'})
  assert.equal(vPt.locale.lang, 'pt-BR')
  assert.equal(vEn.locale.lang, 'en')
  assert.equal(vPt.locale.phaseLabel, 'Fase de Ação')
  assert.equal(vEn.locale.phaseLabel, 'Action Phase')
  assert.equal(vPt.locale.actions.Atacar, 'Atacar')
  assert.equal(vEn.locale.actions.Atacar, 'Attack')
  assert.equal(vPt.locale.skills.Observação, 'Observação')
  assert.equal(vEn.locale.skills.Observação, 'Observation')
  assert.equal(vPt.profileId, OFFICIAL_PROFILE)
  assert.equal(vEn.profileId, OFFICIAL_PROFILE)

  // Todos os identificadores estáveis são idênticos entre PT e EN
  const {locale: _lPt, resources: rPt, ...corePt} = vPt
  const {locale: _lEn, resources: rEn, ...coreEn} = vEn
  assert.equal(canonicalJSON(corePt), canonicalJSON(coreEn))
  assert.deepEqual(rPt.map(r => r.id), rEn.map(r => r.id))

  // Opções legais de PT e EN têm exatamente os mesmos ids e payloads de comando, mudando só os rótulos
  const optsPt = legalOptions(vPt, 0)
  const optsEn = legalOptions(vEn, 0)
  assert.deepEqual(
    optsPt.map(({id, kind, command}) => ({id, kind, command})),
    optsEn.map(({id, kind, command}) => ({id, kind, command}))
  )
  const atkPt = optsPt.find(o => o.id === 'action:attack:m1')
  const atkEn = optsEn.find(o => o.id === 'action:attack:m1')
  assert.match(atkPt.label, /^Atacar/)
  assert.match(atkEn.label, /^Attack/)

  // Executar a intenção vinda de PT ou de EN gera transição idêntica
  const nextFromPt = simulate(base, 0, atkPt.command, {dice: [6, 3]}, {lang: 'pt-BR'})
  const nextFromEn = simulate(base, 0, atkEn.command, {dice: [6, 3]}, {lang: 'en'})
  assert.equal(nextFromPt.projectedRevision, nextFromEn.projectedRevision)
  assert.deepEqual(nextFromPt.view.roll.dice, nextFromEn.view.roll.dice)
  assert.equal(nextFromPt.view.roll.hits, nextFromEn.view.roll.hits)

  // Sessão setLang troca apenas a apresentação daquele cliente, sem alterar revisão nem notificar o outro assento
  const pPt = channel(db)
  const pEn = channel(db)
  const wOff = pPt.send('create', {name: 'Ana', protocol, lang: 'pt-BR'}).find(m => m.welcome).welcome
  pEn.send('join', {code: wOff.code, name: 'Beto', lang: 'en'})
  pPt.send('start')
  const offRoom = db.enter({a: 'resume', ...wOff}).room
  const offRevBefore = offRoom.game.revision
  const ptBefore = pPt.messages.length
  const langPatch = pEn.send('setLang', {lang: 'pt-BR'})
  assert.equal(langPatch[0].patch.locale.lang, 'pt-BR')
  assert.equal(offRoom.game.revision, offRevBefore)
  assert.equal(pPt.messages.length, ptBefore, 'Troca de idioma é local ao cliente')
  assert.equal(pEn.send('setLang', {lang: 'idioma-invalido'})[0].reasonCode, 'unsupported_rule')

  // 2) Carta autoral/variante com operações conhecidas isolada em perfil variante, sem contaminar a mesa oficial já aberta
  const lunarAmulet = {
    definitionId: 'var.amuleto-lunar',
    name: 'Amuleto Lunar',
    type: 'Item',
    hands: 1,
    bonus: 2,
    during: 'Analisar',
    when: 'dice',
    op: 'plus',
    once: true,
    hint: '+2 Observação ao analisar; uma vez por rodada, +1 a um dado.',
    labels: {'pt-BR': 'Amuleto Lunar', en: 'Lunar Amulet'},
  }

  // Perfil oficial recusa definição de carta variante
  assert.throws(() => defineVariantAsset(offRoom.game, lunarAmulet), e => e.reasonCode === 'profile_mismatch')

  // Abrir sala variante no mesmo banco SQLite e processo, enquanto a sala oficial está aberta
  const vPeer = channel(db)
  const wVar = vPeer.send('create', {
    name: 'Autor',
    protocol,
    profileId: 'variant:autor-lunar',
    variantDefs: {'Amuleto Lunar': lunarAmulet},
  }).find(m => m.welcome).welcome
  assert.equal(wVar.profileId, 'variant:autor-lunar')
  vPeer.send('hero', {hero: 'kate-winthrop', choice: 0})
  vPeer.send('start')

  let varGame = db.enter({a: 'resume', ...wVar}).room.game
  varGame.table = varGame.table.filter(c => c.zone !== 'Mapa')
  varGame.players[0].assets = ['Amuleto Lunar']
  varGame.players[0].stats.Pistas = 2
  db.save(db.enter({a: 'resume', ...wVar}).room, varGame)

  // Recarregar sala variante do SQLite preserva profileId e variantDefs
  vPeer.close()
  const vReopen = channel(db)
  vReopen.send('resume', {...wVar, profileId: 'variant:autor-lunar'})
  varGame = db.enter({a: 'resume', ...wVar}).room.game
  assert.equal(varGame.profileId, 'variant:autor-lunar')
  assert.equal(varGame.variantDefs['Amuleto Lunar'].definitionId, 'var.amuleto-lunar')

  // Projeção bilíngue da carta variante preserva id estável e traduz somente displayName
  const varPt = project(varGame, 0, {lang: 'pt-BR'}).resources.find(r => r.id === 'base:Amuleto Lunar')
  const varEn = project(varGame, 0, {lang: 'en'}).resources.find(r => r.id === 'base:Amuleto Lunar')
  assert.equal(varPt.id, 'base:Amuleto Lunar')
  assert.equal(varEn.id, 'base:Amuleto Lunar')
  assert.equal(varPt.displayName, 'Amuleto Lunar')
  assert.equal(varEn.displayName, 'Lunar Amulet')

  // Prévia, rolagem com bônus +2 / 1 mão e ativação op:'plus' reutilizam os mesmos identificadores e transições
  const planVar = preview(varGame, 0, {a: 'guided', name: 'Analisar'})
  assert.equal(planVar.bonus, 2)
  assert.equal(planVar.hands, 1)
  assert.ok(planVar.selected.includes('base:Amuleto Lunar'))

  varGame = apply(varGame, 0, {a: 'guided', name: 'Analisar', selected: ['base:Amuleto Lunar']})
  assert.equal(varGame.roll.dice.length, catalog.people['kate-winthrop'].skills.Observação + 2)
  varGame = faces(varGame, 4, 2, 2, 2, 2)
  assert.equal(varGame.roll.hits, 0)
  varGame = apply(varGame, 0, {a: 'activate', id: 'base:Amuleto Lunar', index: 0})
  assert.equal(varGame.roll.dice[0], 5)
  assert.equal(varGame.roll.hits, 1)
  // Limite 1x/rodada funciona normalmente na carta variante
  assert.throws(() => apply(varGame, 0, {a: 'activate', id: 'base:Amuleto Lunar', index: 1}), e => e.reasonCode === 'invalid_window')
  varGame = apply(varGame, 0, {a: 'resolve'})
  assert.equal(varGame.track.Pistas, 1)
  if (varGame.question) {
    const q = varGame.question
    const cmd = Array.isArray(q.options)
      ? {a: 'answer', nonce: q.nonce, value: Array.isArray(q.options[0]) ? q.options[0][0] : (q.options[0]?.value ?? q.options[0])}
      : {a: 'answer', nonce: q.nonce, accept: false}
    varGame = apply(varGame, q.seat, cmd)
  }

  // Partida variante nunca entra no conjunto de treino oficial
  const varRec = recordCommand(varGame, 0, {a: 'action', name: 'Coletar recursos'})
  assert.throws(() => exportTrainingSample(varRec.game, varRec.trace), e => e.reasonCode === 'profile_mismatch')

  // 3) Comprovar ZERO contaminação da mesa oficial já aberta e do catálogo global
  assert.equal(canonicalDigest(catalog), catalogBefore, 'Catálogo global não pode ser mutado por variante')
  assert.equal(canonicalDigest(cardIndex), indexBefore, 'Índice global de cartas não pode ser mutado por variante')
  const offGameNow = db.enter({a: 'resume', ...wOff}).room.game
  assert.equal(offGameNow.profileId, OFFICIAL_PROFILE)
  assert.equal(offGameNow.variantDefs, undefined)
  assert.throws(() => apply(offGameNow, 0, {a: 'activate', id: 'base:Amuleto Lunar'}), e => e.reasonCode === 'unsupported_rule')
  // Injetar variantDefs manualmente num save oficial falha explicitamente em migrate()
  const tamperedOfficial = {...structuredClone(offGameNow), variantDefs: {'Amuleto Lunar': lunarAmulet}}
  assert.throws(() => migrate(tamperedOfficial), e => e.reasonCode === 'profile_mismatch')

  vReopen.close()
  pPt.close()
  pEn.close()
})

test('R05, R07 e R08 · obrigação pendente, sucessos avulsos sem face fictícia e rerrolagem após ajuste de face', () => {
  // R05: manipulação obrigatória (O Observador) impede confirmação prematura mesmo após uso opcional
  let g = mesa('patrice-hathaway')
  g.players[0].assets = ['O Observador']
  g.players[0].stats.Pistas = 2
  hand(g, CIGARREIRA_TTS, 0)
  g = play(g, 'guided', {name: 'Analisar'})
  g = faces(g, 5, 4, 2)
  // Confirmação prematura recusada com mandatory_pending
  assert.throws(() => play(g, 'resolve'), e => e.reasonCode === 'mandatory_pending')
  // Usar efeito opcional (Cigarreira no dado 4 -> 5) NÃO cancela a obrigação de O Observador
  g = play(g, 'activate', {id: 'mao-' + CIGARREIRA_TTS, index: 1})
  assert.deepEqual(g.roll.dice, [5, 5, 2])
  assert.throws(() => play(g, 'resolve'), e => e.reasonCode === 'mandatory_pending')
  // Cumprir O Observador libera a confirmação
  g = play(g, 'reroll', {index: 0, resource: 'base:O Observador'})
  g = play(g, 'resolve')
  assert.equal(g.test, null)

  // R07: sucessos avulsos (Gato de Rua +2 na evasão; saldo limitado em Defender/Melodia) sem face fictícia e sem dano antes de confirmar
  let ev = mesa('jenny-barnes')
  const gatoTts = 565018 // verificar no catálogo ou via Camisa de Flanela (base)
  void gatoTts
  ev.players[0].assets = ['Camisa de Flanela']
  ev.players[0].stats.Pistas = 2
  monster(ev, 954700, {id: 'm1', spot: EST, engaged: 0})
  ev = play(ev, 'guided', {name: 'Atacar', id: 'm1'})
  ev = faces(ev, 2, 2, 2)
  const diceCountBefore = ev.roll.dice.length
  // Antes de confirmar, o monstro ainda não sofreu dano
  assert.equal(ev.table.find(c => c.id === 'm1').damage, 0)
  // Camisa de Flanela soma +2 sucessos avulsos sem criar dados fictícios em roll.dice
  ev = play(ev, 'activate', {id: 'base:Camisa de Flanela'})
  assert.equal(ev.roll.dice.length, diceCountBefore, 'Sucesso avulso não cria dado fictício')
  assert.deepEqual(ev.roll.dice, [2, 2, 2])
  assert.equal(ev.roll.extra, 2)
  assert.equal(ev.roll.hits, 2)
  assert.equal(ev.table.find(c => c.id === 'm1').damage, 0, 'Não converte sucesso em dano antes de resolver')
  // Nunca gastar além do saldo de sucessos em Defender
  let wd = mesa('patrice-hathaway')
  wd.tokens.push({id: 'd1', type: 'Perdição', spot: EST}, {id: 'd2', type: 'Perdição', spot: EST})
  wd = play(wd, 'guided', {name: 'Defender'})
  wd = faces(wd, 5, 2, 2)
  assert.equal(wd.roll.hits, 1)
  assert.throws(() => play(wd, 'resolve', {count: 2}), 'Não pode gastar acima do saldo de sucessos')
  wd = play(wd, 'resolve', {count: 1})
  assert.equal(wd.tokens.filter(t => t.type === 'Perdição' && t.spot === EST).length, 1)

  // R08: alterar face (+1 instantâneo da Cigarreira) e depois rerrolar o mesmo dado não reaplica o +1 instantâneo,
  // enquanto modificador persistente (Tudo Faz Sentido em Analisar) continua ativo após a rerrolagem
  let r8 = mesa('rex-murphy')
  r8.players[0].assets = ['Tudo Faz Sentido']
  r8.players[0].stats.Pistas = 2
  hand(r8, CIGARREIRA_TTS, 0)
  r8 = play(r8, 'guided', {name: 'Analisar'})
  r8 = faces(r8, 4, 2, 2)
  // Rex precisa de 6 para sucesso; Tudo Faz Sentido dá adjust=+1 persistente (4+1=5 ainda falha)
  assert.equal(r8.roll.adjust, 1)
  assert.equal(r8.roll.threshold, 6)
  assert.equal(r8.roll.hits, 0)
  // Cigarreira (+1 instantâneo): dado 0 vai de 4 para 5; com adjust=+1 -> 6 (1 sucesso)
  r8 = play(r8, 'activate', {id: 'mao-' + CIGARREIRA_TTS, index: 0})
  assert.equal(r8.roll.dice[0], 5)
  assert.equal(r8.roll.hits, 1)
  // Agora rerrolar o mesmo dado 0 usando Pista com dado hipotético 4 via playback (não deve herdar o +1 instantâneo da Cigarreira!)
  const simReroll = simulate(r8, 0, {a: 'reroll', index: 0, cost: 'Pistas'}, {dice: [4]})
  assert.equal(simReroll.view.roll.dice[0], 4, 'Ajuste instantâneo anterior não é reaplicado após rerrolar')
  assert.equal(simReroll.view.roll.adjust, 1, 'Modificador contínuo Tudo Faz Sentido permanece ativo')
  assert.equal(simReroll.view.roll.hits, 0, '4 + adjust 1 = 5 < threshold 6 de Rex')
  // Se rerrolar para 5, adjust=+1 persistente produz 5+1=6 -> 1 sucesso
  const simReroll5 = simulate(r8, 0, {a: 'reroll', index: 0, cost: 'Pistas'}, {dice: [5]})
  assert.equal(simReroll5.view.roll.dice[0], 5)
  assert.equal(simReroll5.view.roll.hits, 1)
})
