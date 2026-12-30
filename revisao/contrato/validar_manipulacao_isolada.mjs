// Validação da família de faces individuais e pós-teste (contrato 0.1.0 · F01–F13, R01, R05, R07, R08).
// Uso: node --test revisao/contrato/validar_manipulacao_isolada.mjs
//      AH_BASE_DIR=private/base-nova node --test revisao/contrato/validar_manipulacao_isolada.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as equal} from 'node:util'
import {
  despacharEvento,
  resolverPosTeste,
  aplicarManipulacaoTeste,
  metadadosBase,
} from '../../server/orchestrator.js'

const BASE_DIR = process.env.AH_BASE_DIR || 'private/biblioteca'

function literal(v) {
  if (typeof v === 'string') return '"' + [...Buffer.from(v)].map(n => '\\' + String(n).padStart(3, '0')).join('') + '"'
  if (typeof v === 'boolean' || Number.isSafeInteger(v)) return String(v)
  if (Array.isArray(v)) return '{' + v.map(literal).join(',') + '}'
  if (v && typeof v === 'object') {
    return '{' + Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => '[' + literal(k) + ']=' + literal(x)).join(',') + '}'
  }
  throw new Error('Valor não serializável para Lua: ' + typeof v)
}

function runLuaBatch(calls) {
  const script = [
    'local run=dofile("revisao/contrato/ponte.lua")',
    ...calls.map(c => 'run(' + c.map(literal).join(',') + ')'),
  ].join('\n')
  const proc = spawnSync('lua', ['-'], {
    input: script,
    encoding: 'utf8',
    env: {...process.env, AH_BASE_DIR: BASE_DIR},
    maxBuffer: 16 * 1024 * 1024,
  })
  if (proc.error) throw proc.error
  if (proc.status !== 0) throw new Error('Lua falhou: ' + proc.stderr)
  const lines = proc.stdout.trim().split(/\r?\n/)
  assert.equal(lines.length, calls.length, 'Número de respostas Lua diverge')
  return lines.map((line, i) => {
    const {id, data} = JSON.parse(line)
    assert.equal(id, calls[i][0])
    return data
  })
}

function runBoth(kind, a, b) {
  let jsRes, jsErr
  if (kind === 'post') [jsRes, jsErr] = resolverPosTeste(structuredClone(a), structuredClone(b))
  else if (kind === 'event') [jsRes, jsErr] = despacharEvento(structuredClone(a), structuredClone(b))
  else if (kind === 'manip') [jsRes, jsErr] = aplicarManipulacaoTeste(structuredClone(a.estado_inv), structuredClone(a.estado_teste), structuredClone(a.acao))
  else throw new Error('Tipo inválido: ' + kind)
  assert.equal(jsErr, null, `JS falhou em ${kind}: ${jsErr}`)
  const [luaRes] = runLuaBatch([['single', kind, a, b ?? {}]])
  assert.ok(equal(jsRes, luaRes), `Divergência JS↔Lua em ${kind}:\nJS=${JSON.stringify(jsRes)}\nLUA=${JSON.stringify(luaRes)}`)
  return jsRes
}

test('origem e versão de manipulação conferem entre JS e Lua', () => {
  const jsMeta = metadadosBase()
  const [luaMeta] = runLuaBatch([['m', 'meta', {}, {}]])
  assert.ok(jsMeta.projecao_acervo_versao >= 1)
  assert.ok(jsMeta.projecao_manipulacao_versao >= 1)
  assert.equal(luaMeta.projecao_acervo_versao, jsMeta.projecao_acervo_versao)
  assert.equal(luaMeta.projecao_manipulacao_versao, jsMeta.projecao_manipulacao_versao)
  assert.equal(jsMeta.origem, luaMeta.origem)
  assert.ok(jsMeta.base_dir.replaceAll('\\', '/').endsWith(BASE_DIR.replaceAll('\\', '/')))
  assert.ok(luaMeta.caminho.replaceAll('\\', '/').startsWith(BASE_DIR.replaceAll('\\', '/')))
})

test('F01–F03: Espingarda + Cigarreira distinguem faces individuais, falhas e oferta no pós-teste', () => {
  const inv = {investigador: 701700, cartas: [565000, 565013], recursos: {pistas: 2, maos_livres: 2}}
  const casos = [
    {id: 'F01', rolled: [6, 4], score: [2, 0], hasFailedDie: true, effective: [6, 5], after: [2, 1]},
    {id: 'F02', rolled: [5, 5], score: [1, 1], hasFailedDie: false, effective: [5, 6], after: [1, 2]},
    {id: 'F03', rolled: [6, 5], score: [2, 1], hasFailedDie: false, effective: [6, 6], after: [2, 2]},
  ]
  for (const c of casos) {
    const testSt = {tipo_acao: 'atacar', proficiencia: 'Determinação', faces: c.rolled}
    const post = runBoth('post', inv, testSt)
    assert.deepEqual(post.contribuicoes, c.score, `${c.id} score`)
    assert.equal(post.tem_dado_falha, c.hasFailedDie, `${c.id} hasFailedDie`)
    assert.equal(post.dado_menor_que_6, true, `${c.id} dado_menor_que_6`)
    assert.ok(post.habilidades_pos_rolagem.some(h => h.id === '565013:somar_um_dado'), `${c.id} oferece Cigarreira`)
    assert.ok(post.habilidades_pos_rolagem.some(h => h.id === '565000:seis_duplo_espingarda'), `${c.id} inclui 6 duplo`)

    const m = runBoth('manip', {estado_inv: inv, estado_teste: testSt, acao: {tipo: 'ativar', carta_tts: 565013, dieIds: ['d2']}})
    assert.equal(m.ok, true, c.id)
    assert.equal(m.sorteios_extras, 0, c.id)
    assert.deepEqual(m.antes.contribuicoes, c.score, c.id)
    assert.deepEqual(m.depois.faces_naturais, c.rolled, c.id)
    assert.deepEqual(m.depois.faces_efetivas, c.effective, c.id)
    assert.deepEqual(m.depois.contribuicoes, c.after, c.id)
    assert.equal(m.depois.dados[1].generation, 0, `${c.id} geração preservada`)
    assert.equal(m.usos_registrados.length, 1, c.id)
    assert.equal(m.usos_registrados[0].escopo, 'rodada', c.id)
  }

  // Reuso na mesma rodada é recusado sem mutação
  const invUsada = {...inv, usos: {rodada: {'565013:somar_um_dado': 1}}}
  const rej = runBoth('manip', {
    estado_inv: invUsada,
    estado_teste: {tipo_acao: 'atacar', proficiencia: 'Determinação', faces: [6, 4]},
    acao: {tipo: 'ativar', carta_tts: 565013, dieIds: ['d2']},
  })
  assert.equal(rej.ok, false)
  assert.equal(rej.recusa, 'already_used')
  assert.equal(rej.inalterado, true)
})

test('F04–F06 e controles com 6 + consistência de mãos com cópias reservadas', () => {
  for (const [card, hid] of [[702000, '702000:somar_um_gemeas'], [565026, '565026:somar_um_derringer'], [565013, '565013:somar_um_dado']]) {
    const inv = {investigador: 701700, cartas: [card], recursos: {pistas: 2, maos_livres: 2}}
    const st5 = {tipo_acao: 'atacar', proficiencia: 'Conhecimento', faces: [5]}
    const post5 = runBoth('post', inv, st5)
    assert.ok(post5.habilidades_pos_rolagem.some(h => h.id === hid), `oferece ${hid} com [5]`)
    const m5 = runBoth('manip', {estado_inv: inv, estado_teste: st5, acao: {tipo: 'ativar', carta_tts: card, dieIds: ['d1']}})
    assert.equal(m5.ok, true)
    assert.deepEqual(m5.depois.faces_efetivas, [6])
    assert.deepEqual(m5.depois.contribuicoes, [1])
    assert.equal(m5.sorteios_extras, 0)

    const st6 = {tipo_acao: 'atacar', proficiencia: 'Conhecimento', faces: [6]}
    const post6 = runBoth('post', inv, st6)
    assert.equal(post6.habilidades_pos_rolagem.some(h => h.id === hid), false, `omite ${hid} com [6]`)
    const m6 = runBoth('manip', {estado_inv: inv, estado_teste: st6, acao: {tipo: 'ativar', carta_tts: card, dieIds: ['d1']}})
    assert.equal(m6.ok, false)
    assert.equal(m6.recusa, 'invalid_target')
    assert.equal(m6.inalterado, true)
    assert.equal(m6.sorteios_extras, 0)
  }

  // Mãos comprometidas na preparação: Espingarda (2 mãos) bloqueia Gêmeas (+1, 2 mãos), mas Gêmeas já em copias_reservadas é aceita
  const inv2w = {investigador: 701700, cartas: [565000, 702000], recursos: {maos_max: 2, maos_usadas: 2}}
  const blk = runBoth('manip', {
    estado_inv: inv2w,
    estado_teste: {tipo_acao: 'atacar', proficiencia: 'Força', faces: [5], copias_reservadas: [565000]},
    acao: {tipo: 'ativar', carta_tts: 702000, dieIds: ['d1']},
  })
  assert.equal(blk.ok, false)
  assert.equal(blk.recusa, 'hands_exceeded')
  assert.equal(blk.inalterado, true)

  const okSameCopy = runBoth('manip', {
    estado_inv: inv2w,
    estado_teste: {tipo_acao: 'atacar', proficiencia: 'Força', faces: [5], copias_reservadas: [702000]},
    acao: {tipo: 'ativar', carta_tts: 702000, dieIds: ['d1']},
  })
  assert.equal(okSameCopy.ok, true)
  assert.deepEqual(okSameCopy.depois.faces_efetivas, [6])
})

test('F07–F08 e R01: Kate substitui rerrolagem por pista ou Pé de Coelho e apos_rerrolar_dado não reabre 708900', () => {
  const invPista = {investigador: 708800, cartas: [708900], recursos: {pistas: 2, maos_livres: 2}}
  const st = {tipo_acao: 'analisar', proficiencia: 'Observação', faces: [4, 2, 2, 2]}

  // Janela de proposta oferece 708900; janela posterior NÃO oferece 708900
  const evBefore = runBoth('event', {investigadores: [invPista]}, {tipo: 'rerrolar_dado', faces: [4, 2, 2, 2], dados_rolados: 4, sucessos: 0, falhou: true})
  assert.ok(evBefore.habilidades_disponiveis.some(h => h.tts === 708900))
  const evLate = runBoth('event', {investigadores: [invPista]}, {tipo: 'apos_rerrolar_dado', faces: [4, 2, 2, 2], dados_rolados: 4, sucessos: 0, falhou: true})
  assert.equal(evLate.habilidades_disponiveis.some(h => h.tts === 708900), false)

  // F07: substituição de pista cobra 1 pista, 0 sorteios
  const f07 = runBoth('manip', {
    estado_inv: invPista,
    estado_teste: st,
    acao: {tipo: 'substituir_rerrolagem', origem_rerrolagem: 'token.clue', carta_tts: 708900, dieIds: ['d1']},
  })
  assert.equal(f07.ok, true)
  assert.equal(f07.pistas_gastas, 1)
  assert.equal(f07.sorteios_extras, 0)
  assert.deepEqual(f07.depois.faces_efetivas, [5, 2, 2, 2])
  assert.deepEqual(f07.depois.contribuicoes, [1, 0, 0, 0])
  assert.deepEqual(f07.usos_registrados.map(u => u.id), ['708900:substituir_rerrolagem'])

  // F08: substituição do Pé de Coelho (565006) cobra 0 pistas, consome ambos os usos, 0 sorteios
  const invCoelho = {investigador: 708800, cartas: [708900, 565006], recursos: {pistas: 2, maos_livres: 2}}
  const f08 = runBoth('manip', {
    estado_inv: invCoelho,
    estado_teste: st,
    acao: {tipo: 'substituir_rerrolagem', origem_rerrolagem: 565006, carta_tts: 708900, dieIds: ['d1']},
  })
  assert.equal(f08.ok, true)
  assert.equal(f08.pistas_gastas, 0)
  assert.equal(f08.sorteios_extras, 0)
  assert.deepEqual(f08.depois.faces_efetivas, [5, 2, 2, 2])
  assert.deepEqual(f08.depois.contribuicoes, [1, 0, 0, 0])
  assert.deepEqual(f08.usos_registrados.map(u => u.id), ['565006:rerrolar_um_dado', '708900:substituir_rerrolagem'])

  // R01: recusar substituição e rerrolar efetivamente gera nova geração (0 -> 1), 1 sorteio, e apos_rerrolar_dado não reabre 708900 (mas preserva 708100 se presente)
  const invR01 = {investigador: 708800, cartas: [708900, 708100], recursos: {pistas: 2, maos_livres: 2}}
  const r01 = runBoth('manip', {
    estado_inv: invR01,
    estado_teste: st,
    acao: {tipo: 'rerrolar', origem_rerrolagem: 'token.clue', dieIds: ['d1'], novas_faces: [5]},
  })
  assert.equal(r01.ok, true)
  assert.equal(r01.pistas_gastas, 1)
  assert.equal(r01.sorteios_extras, 1)
  assert.equal(r01.depois.dados[0].generation, 1)
  assert.equal(r01.depois.dados[0].rolledFace, 5)
  assert.equal(r01.reacoes_pos_rerrolagem.some(h => h.tts === 708900), false)
  assert.equal(r01.reacoes_pos_rerrolagem.some(h => h.tts === 708100), true)
})

test('F09–F10, R05 e R08: Rex janela única, confirmação bloqueada antes do obrigatório, e recálculo por geração após rerrolar', () => {
  const inv = {investigador: 703700, cartas: [704000], recursos: {pistas: 2, maos_livres: 2}}

  // 704000 não dispara antes da rolagem em ao_analisar
  const evEarly = runBoth('event', {investigadores: [inv]}, {tipo: 'ao_analisar', tipo_acao: 'analisar', proficiencia: 'Observação'})
  assert.equal(evEarly.habilidades_disponiveis.some(h => h.tts === 704000), false)

  for (const [id, rolled, expEff, expAfter, expPass, exp7037] of [
    ['F09', [5, 4, 3], [6, 5, 4], [1, 0, 0], true, false],
    ['F10', [4, 3, 2], [5, 4, 3], [0, 0, 0], false, true],
  ]) {
    const st = {tipo_acao: 'analisar', proficiencia: 'Observação', faces: rolled}
    const post = runBoth('post', inv, st)
    assert.equal(post.limiar, 6, id)
    assert.equal(post.confirmacao_bloqueada, true, `${id} bloqueia confirmação antes do obrigatório`)
    assert.equal(post.recusa_confirmacao, 'mandatory_pending', id)
    assert.equal(post.habilidades_pos_rolagem.some(h => h.tts === 703700), false, `${id} não vaza 703700 antes do +1`)
    assert.equal(post.reacoes_confirmacao.length, 0, `${id} não dispara confirmação prematura`)

    // R05: tentar confirmar antes do obrigatório é recusado sem mutação
    const preConf = runBoth('manip', {estado_inv: inv, estado_teste: st, acao: {tipo: 'confirmar'}})
    assert.equal(preConf.ok, false, id)
    assert.equal(preConf.recusa, 'mandatory_pending', id)
    assert.equal(preConf.inalterado, true, id)

    // Aplicar 704000 uma única vez na geração 0
    const m = runBoth('manip', {estado_inv: inv, estado_teste: st, acao: {tipo: 'ativar', carta_tts: 704000}})
    assert.equal(m.ok, true, id)
    assert.deepEqual(m.depois.faces_efetivas, expEff, id)
    assert.deepEqual(m.depois.contribuicoes, expAfter, id)
    assert.equal(m.depois.obrigatorios_pendentes.length, 0, id)

    // Segunda aplicação na mesma geração é recusada (sem soma dupla)
    const dup = runBoth('manip', {
      estado_inv: inv,
      estado_teste: {...st, dados: m.depois.dados},
      acao: {tipo: 'ativar', carta_tts: 704000},
    })
    assert.equal(dup.ok, false, `${id} não aplica +1 duas vezes`)
    assert.equal(dup.recusa, 'already_used', id)

    // Confirmação após obrigatório fecha e só dispara 703700 em F10
    const conf = runBoth('manip', {
      estado_inv: inv,
      estado_teste: {...st, dados: m.depois.dados},
      acao: {tipo: 'confirmar'},
    })
    assert.equal(conf.ok, true, id)
    assert.equal(conf.confirmacao.passou, expPass, id)
    assert.equal(conf.confirmacao.reacoes_confirmacao.some(h => h.id === '703700:nao_desista_nunca'), exp7037, id)
  }

  // R08: após aplicar 704000 em [4,3,2] -> [5,4,3], rerrolar d2 (nova face 5) descarta o +1 da geração 0,
  // reabre obrigatório APENAS para d2 (gen 1) e produz [5,6,3] sem somar novamente em d1/d3
  const st10 = {tipo_acao: 'analisar', proficiencia: 'Observação', faces: [4, 3, 2]}
  const m10 = runBoth('manip', {estado_inv: inv, estado_teste: st10, acao: {tipo: 'ativar', carta_tts: 704000}})
  const rer = runBoth('manip', {
    estado_inv: inv,
    estado_teste: {...st10, dados: m10.depois.dados},
    acao: {tipo: 'rerrolar', origem_rerrolagem: 'token.clue', dieIds: ['d2'], novas_faces: [5]},
  })
  assert.equal(rer.ok, true)
  assert.deepEqual(rer.depois.faces_efetivas, [5, 5, 3])
  assert.equal(rer.depois.dados[1].generation, 1)
  assert.equal(rer.depois.dados[1].historico.length, 1)
  assert.deepEqual(rer.depois.obrigatorios_pendentes[0].dieIds_pendentes, ['d2'])

  const m10Gen1 = runBoth('manip', {
    estado_inv: inv,
    estado_teste: {...st10, dados: rer.depois.dados},
    acao: {tipo: 'ativar', carta_tts: 704000},
  })
  assert.equal(m10Gen1.ok, true)
  assert.deepEqual(m10Gen1.depois.faces_efetivas, [5, 6, 3])
  assert.deepEqual(m10Gen1.depois.contribuicoes, [0, 1, 0])
  assert.equal(m10Gen1.depois.obrigatorios_pendentes.length, 0)
})

test('F11–F13 e insuficiência de elegíveis: Diana política exata e decisão assistida', () => {
  const inv = {investigador: 708400, cartas: [708500], recursos: {pistas: 2, maos_livres: 2}, estado: {espaco_perdicao: 2}}
  const st = {tipo_acao: 'defender', proficiencia: 'Conhecimento', faces: [4, 4, 2, 2]}

  // F11: dois índices distintos aceitos
  const f11 = runBoth('manip', {estado_inv: inv, estado_teste: st, acao: {tipo: 'ativar', carta_tts: 708500, dieIds: ['d1', 'd2']}})
  assert.equal(f11.ok, true)
  assert.deepEqual(f11.depois.faces_efetivas, [5, 5, 2, 2])
  assert.deepEqual(f11.depois.contribuicoes, [1, 1, 0, 0])
  assert.equal(f11.sorteios_extras, 0)

  // F12: índice repetido recusado sem mutação
  const f12 = runBoth('manip', {estado_inv: inv, estado_teste: st, acao: {tipo: 'ativar', carta_tts: 708500, dieIds: ['d1', 'd1']}})
  assert.equal(f12.ok, false)
  assert.equal(f12.recusa, 'invalid_target')
  assert.equal(f12.inalterado, true)
  assert.deepEqual(f12.depois.faces_efetivas, [4, 4, 2, 2])

  // F13: quantidade parcial (1 dado com 2 perdições e 4 elegíveis) recusada pela leitura de referência
  const f13 = runBoth('manip', {estado_inv: inv, estado_teste: st, acao: {tipo: 'ativar', carta_tts: 708500, dieIds: ['d1']}})
  assert.equal(f13.ok, false)
  assert.equal(f13.recusa, 'invalid_target')
  assert.equal(f13.inalterado, true)
  assert.ok(f13.motivos.includes('quantidade_alvos_exata_exigida'))

  // Insuficiência de elegíveis (2 perdições e apenas 1 dado < 6): sinaliza decisão assistida (unsupported_rule)
  const insuf = runBoth('manip', {
    estado_inv: inv,
    estado_teste: {tipo_acao: 'defender', proficiencia: 'Conhecimento', faces: [6, 6, 6, 4]},
    acao: {tipo: 'ativar', carta_tts: 708500, dieIds: ['d4']},
  })
  assert.equal(insuf.ok, false)
  assert.equal(insuf.recusa, 'unsupported_rule')
  assert.equal(insuf.decisao_assistida, true)
  assert.equal(insuf.inalterado, true)
})

test('R07 e aritmética acima de 6: sucessos avulsos sem criar dado e 6+1=7 sem saturação silenciosa', () => {
  // R07: 707800 (adicionar_sucessos +1) soma em sucessos_extras sem alterar faces falhas
  const inv7078 = {investigador: 701700, cartas: [707800], recursos: {concentracoes: ['Determinação'], maos_livres: 2}}
  const stFail = {tipo_acao: 'defender', proficiencia: 'Conhecimento', faces: [2, 3]}
  const r07 = runBoth('manip', {
    estado_inv: inv7078,
    estado_teste: stFail,
    acao: {tipo: 'ativar', habilidade_id: '707800:garantir_sucesso_determinacao', janela: 'ao_falhar_teste'},
  })
  assert.equal(r07.ok, true)
  assert.deepEqual(r07.depois.faces_efetivas, [2, 3])
  assert.deepEqual(r07.depois.contribuicoes, [0, 0])
  assert.equal(r07.depois.sucessos_extras, 1)
  assert.equal(r07.depois.sucessos, 1)
  assert.equal(r07.depois.passou, true)
  assert.equal(r07.depois.tem_dado_falha, true)

  // Rex rolando [6, 4] com 704000: conserva 7 aritmeticamente (não satura para 6) e conta como sucesso (>= 6)
  const invRex = {investigador: 703700, cartas: [704000], recursos: {maos_livres: 2}}
  const rex6 = runBoth('manip', {
    estado_inv: invRex,
    estado_teste: {tipo_acao: 'analisar', proficiencia: 'Observação', faces: [6, 4]},
    acao: {tipo: 'ativar', carta_tts: 704000},
  })
  assert.equal(rex6.ok, true)
  assert.deepEqual(rex6.depois.faces_naturais, [6, 4])
  assert.deepEqual(rex6.depois.faces_efetivas, [7, 5])
  assert.deepEqual(rex6.depois.contribuicoes, [1, 0])
  assert.equal(rex6.depois.passou, true)

  // Gatilho exato em 6 (Espingarda) com face efetiva 7: conta 1 sucesso pelo limiar e emite face_acima_6_gatilho_exato
  const invShot7 = {investigador: 701700, cartas: [565000], recursos: {maos_livres: 2}}
  const stShot7 = {
    tipo_acao: 'atacar',
    proficiencia: 'Força',
    dados: [{dieId: 'd1', generation: 1, rolledFace: 6, adjustments: [{fonte: '708100:bonus_pos_rerrolagem', valor: 1, geracao: 1}], ativo: true}],
  }
  const postShot7 = runBoth('post', invShot7, stShot7)
  assert.deepEqual(postShot7.faces_efetivas, [7])
  assert.deepEqual(postShot7.contribuicoes, [1])
  assert.ok(postShot7.alertas_regra.includes('face_acima_6_gatilho_exato'))

  // Conflito de substituição concorrente ou evento já substituído: recusado com unsupported_rule sem mutação
  const invRep = {investigador: 708800, cartas: [708900, 565006], recursos: {pistas: 2, maos_livres: 2}}
  const stRep = {tipo_acao: 'analisar', proficiencia: 'Observação', faces: [4, 2]}
  const confDup = runBoth('manip', {
    estado_inv: invRep,
    estado_teste: stRep,
    acao: {tipo: 'substituir_rerrolagem', origem_rerrolagem: 'token.clue', substituicoes: [708900, 708900], dieIds: ['d1']},
  })
  assert.equal(confDup.ok, false)
  assert.equal(confDup.recusa, 'unsupported_rule')
  assert.equal(confDup.inalterado, true)
  assert.ok(confDup.motivos.includes('conflito_substituicao'))

  const confAlready = runBoth('manip', {
    estado_inv: invRep,
    estado_teste: stRep,
    acao: {tipo: 'substituir_rerrolagem', origem_rerrolagem: 'token.clue', evento_ja_substituido: true, carta_tts: 708900, dieIds: ['d1']},
  })
  assert.equal(confAlready.ok, false)
  assert.equal(confAlready.recusa, 'unsupported_rule')
  assert.equal(confAlready.inalterado, true)
  assert.ok(confAlready.motivos.includes('conflito_substituicao'))
})
