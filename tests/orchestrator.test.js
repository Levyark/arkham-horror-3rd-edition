import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  resumoOrquestrador,
  configModoJogo,
  iniciarPartida,
  avancarFase,
  consultarGatilhos,
  resolverGatilho,
  rotaMaisCurta,
  planejarFaseMonstros,
  planejarEncontroJogador,
  processarFichaMito,
  cartaVitalidade,
  investigadorStats,
  codicePorTts,
  cartaAtivaveisInfo,
  calcularMovimentos,
  acoesInvestigador,
  calcularTeste,
  inspecionarCartaCodice,
  confirmarPassoCodice,
  despacharEvento,
  resolverPosTeste,
  processarFichaMitoCompleto,
  resolverEncontroCanonico,
  resumoCoberturaTotal,
} from '../server/orchestrator.js'

const VECTORS = JSON.parse(
  readFileSync(new URL('../tools/orchestrator_vectors.json', import.meta.url), 'utf8')
)

const FORBIDDEN_OPEN_KEYS = new Set([
  'desfechos',
  'sucesso',
  'falha',
  'se_pagar',
  'se_recusar',
  'sempre_depois',
])

function assertNoSpoilerKeys(obj, path = 'root') {
  if (!obj || typeof obj !== 'object') return
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => assertNoSpoilerKeys(v, `${path}[${i}]`))
    return
  }
  for (const [k, v] of Object.entries(obj)) {
    assert.equal(FORBIDDEN_OPEN_KEYS.has(k), false, `Chave proibida "${k}" vazada em ${path}`)
    assertNoSpoilerKeys(v, `${path}.${k}`)
  }
}

test('resumoOrquestrador expõe 13 cenários, 4 fases e 3 modos (manual/semiautomatico/automatico)', () => {
  const r = resumoOrquestrador()
  assert.equal(r.total_cenarios, 13)
  assert.deepEqual(r.fases, ['acoes', 'monstros', 'encontros', 'mito'])
  assert.deepEqual(r.modos, ['automatico', 'manual', 'semiautomatico'])
  const [m] = configModoJogo('manual')
  const [s] = configModoJogo('semiautomatico')
  const [a] = configModoJogo('automatico')
  assert.equal(m.automacao.codice_universal, false)
  assert.equal(m.automacao.gatilhos_habilidades, false)
  assert.equal(m.automacao.movimento_monstros, false)
  assert.equal(s.automacao.codice_universal, true)
  assert.equal(s.automacao.gatilhos_habilidades, true)
  assert.equal(s.automacao.movimento_monstros, false)
  assert.equal(a.automacao.movimento_monstros, true)
  assert.equal(a.automacao.acoes_monstros, true)
})

test('todos os vetores compartilhados em orchestrator_vectors.json executam conforme expect_ok', () => {
  assert.ok(VECTORS.length >= 60)
  for (const v of VECTORS) {
    let res, err
    if (v.modo === 'resumo') { res = resumoOrquestrador(); err = null }
    else if (v.modo === 'modo_jogo_config') [res, err] = configModoJogo(v.valor)
    else if (v.modo === 'iniciar_partida') [res, err] = iniciarPartida(v.chave, v.opcoes)
    else if (v.modo === 'avancar_fase') [res, err] = avancarFase(v.estado)
    else if (v.modo === 'consultar_gatilhos') [res, err] = consultarGatilhos(v.contexto)
    else if (v.modo === 'resolver_gatilho') [res, err] = resolverGatilho(v.ability_id, v.contexto)
    else if (v.modo === 'rota_mais_curta') [res, err] = rotaMaisCurta(v.chave, v.origem, v.destinos, v.opcoes)
    else if (v.modo === 'planejar_fase_monstros') [res, err] = planejarFaseMonstros(v.estado)
    else if (v.modo === 'planejar_encontro_jogador') [res, err] = planejarEncontroJogador(v.estado_jogador, v.contexto_mapa)
    else if (v.modo === 'processar_ficha_mito') [res, err] = processarFichaMito(v.estado, v.ficha)
    else if (v.modo === 'carta_vitalidade') { res = cartaVitalidade(v.tts); err = res ? null : 'Carta sem vitalidade' }
    else if (v.modo === 'investigador_stats') { res = investigadorStats(v.tts); err = res ? null : 'Investigador desconhecido' }
    else if (v.modo === 'codice_por_tts') { res = codicePorTts(v.tts); err = res ? null : 'Códice desconhecido' }
    else if (v.modo === 'carta_ativaveis_info') { res = cartaAtivaveisInfo(v.tts); err = res ? null : 'Sem ativáveis' }
    else if (v.modo === 'calcular_movimentos') [res, err] = calcularMovimentos(v.estado)
    else if (v.modo === 'acoes_investigador') [res, err] = acoesInvestigador(v.estado)
    else if (v.modo === 'calcular_teste') [res, err] = calcularTeste(v.estado, v.req)
    else assert.fail(`Modo desconhecido: ${v.modo}`)

    assert.equal(err === null, v.expect_ok, `${v.id}: err=${err}`)
    if (v.id === 'res_gat_pe_coelho_limite') {
      assert.equal(res.ok, false)
      assert.ok(res.motivos.includes('limite_atingido'))
    }
    if (v.expect_ok && v.modo === 'planejar_encontro_jogador' && res.estagio === 'abertura_segura') {
      assertNoSpoilerKeys(res.encontro, v.id)
    }
  }
})

test('fluxo integrado: Pé de Coelho, fase monstros manual vs automática e encontro anti-spoiler', () => {
  const [partida] = iniciarPartida('approach_of_azathoth', { modo: 'manual' })
  assert.equal(partida.rodada, 1)
  assert.equal(partida.fase, 'acoes')
  assert.equal(partida.automacao.movimento_monstros, false)

  // Cenário canônico: jogador rola 5 dados, falha e tem Pé de Coelho (565006)
  const [gat] = consultarGatilhos({
    id: 'p1',
    cartas: [565006],
    evento: { janela: 'ao_falhar_teste', dados_rolados: 5, sucessos: 0, falhou: true },
  })
  assert.equal(gat.pausar_para_decisao, true)
  assert.deepEqual(gat.destaques_cartas, [565006])

  const [ativado] = resolverGatilho('565006:rerrolar_um_dado', {
    cartas: [565006],
    evento: { janela: 'ao_falhar_teste', dados_rolados: 5, sucessos: 0, falhou: true },
  })
  assert.equal(ativado.ok, true)
  assert.equal(ativado.registrar_uso.escopo, 'rodada')

  // Fase monstros em modo manual (v1.1) NÃO move monstros e NÃO dispara gatilhos
  const [monMan] = planejarFaseMonstros({
    cenario: 'approach_of_azathoth',
    modo: 'manual',
    monstros: [{ id: 'm1', tts: 23600, espaco: 'Gazeta de Arkham', preparado: true, engajado: false }],
    investigadores: [{ id: 'p1', espaco: 'Cemitério', cartas: [565002], recursos: { dinheiro: 5 } }],
  })
  assert.equal(monMan.acoes_monstros.length, 0)
  assert.deepEqual(monMan.destaques_cartas, [])

  // Fase monstros em modo semiautomático NÃO move monstros, mas mantém avisos e destaques
  const [monSemi] = planejarFaseMonstros({
    cenario: 'approach_of_azathoth',
    modo: 'semiautomatico',
    monstros: [{ id: 'm1', tts: 23600, espaco: 'Gazeta de Arkham', preparado: true, engajado: false }],
    investigadores: [{ id: 'p1', espaco: 'Cemitério', cartas: [565002], recursos: { dinheiro: 5 } }],
  })
  assert.equal(monSemi.acoes_monstros.length, 0)
  assert.deepEqual(monSemi.destaques_cartas, [565002])

  // Fase monstros em modo automático move caçador e respeita rotas de viagem do mesmo tipo
  const [rota] = rotaMaisCurta('ithaquas_children', 'Estrada rural 1', 'Estrada rural 3')
  assert.equal(rota.alcancavel, true)
  assert.equal(rota.distancia, 1)

  const [monAuto] = planejarFaseMonstros({
    cenario: 'approach_of_azathoth',
    modo: 'automatico',
    monstros: [{ id: 'm1', tts: 23600, espaco: 'Gazeta de Arkham', preparado: true, engajado: false }],
    investigadores: [{ id: 'p1', espaco: 'Praça da Independência', recursos: { dinheiro: 8 } }],
  })
  assert.ok(monAuto.acoes_monstros.some(a => a.tipo === 'mover'))

  // Encontro anti-spoiler: abertura não vaza desfecho; falha dispara aviso de Pé de Coelho
  const [ab] = planejarEncontroJogador(
    { id: 'p1', espaco: 'Docas do Rio', cartas: [565006] },
    { carta_tts: 969700, quantidade: 0 }
  )
  assert.equal(ab.estagio, 'abertura_segura')
  assertNoSpoilerKeys(ab.encontro)

  const [res] = planejarEncontroJogador(
    { id: 'p1', espaco: 'Docas do Rio', cartas: [565006] },
    { carta_tts: 969700, quantidade: 0, confirmacao: { passou: false, sucessos: 0, dados_rolados: 5 } }
  )
  assert.equal(res.estagio, 'resolvido')
  assert.equal(res.encontro.ramo, 'falha')
  assert.deepEqual(res.destaques_cartas, [565006])
})

test('Cérebro Universal v11: cobertura total, códice por lado, barramento de eventos e encontros canônicos', () => {
  const rc = resumoCoberturaTotal()
  assert.equal(rc.versao, 11)
  assert.equal(rc.codice_cartas, 165)
  assert.equal(rc.codice_lados, 330)
  assert.equal(rc.janelas_conectadas, 64)
  assert.equal(rc.efeitos_mapeados, 77)
  assert.equal(rc.custos_mapeados, 25)
  assert.equal(rc.passos_codice_lua_mapeados, 95)
  assert.equal(rc.espreitadores_mapeados, 14)

  const [i10, iErr] = inspecionarCartaCodice(10, 'Back', { iniciais: 4 })
  assert.equal(iErr, null)
  assert.ok(i10.confirmacoes_pendentes.length >= 1)
  const [c10, cErr] = confirmarPassoCodice(10, 'Back', { tipo: 'entrada_ou_virar' }, { iniciais: 4 })
  assert.equal(cErr, null)
  assert.equal(c10.ok, true)
  assert.ok(c10.proximas_cartas_tts.includes(565608))
  assert.ok(c10.proximas_cartas_tts.includes(953100))

  const [dFc] = despacharEvento({ investigadores: [{ id: 'p1', cartas: [701100] }] }, { tipo: 'gastar_concentracao' })
  assert.equal(dFc.habilidades_disponiveis.length, 1)
  assert.equal(dFc.habilidades_disponiveis[0].id, '701100:sanidade_por_concentracao')

  const [pt] = resolverPosTeste(
    { id: 'p1', cartas: [565006], recursos: { concentracoes: ['Força'], pistas: 1 }, condicoes_ativas: [{ tts: 103200, lado: 'Back' }] },
    { dados_rolados: 5, sucessos: 0, proficiencia: 'Força' }
  )
  assert.ok(pt.opcoes_rerrolagem.some(o => o.tipo === 'foco' && o.custo_extra_fatigado === true))
  assert.ok(pt.opcoes_rerrolagem.some(o => o.tipo === 'pista'))
  // 103200 Face = Motivado (não cobra dado extra de Fatigado)
  const [ptMot] = resolverPosTeste(
    { id: 'p1', cartas: [565006], recursos: { concentracoes: ['Força'], pistas: 1 }, condicoes_ativas: [{ tts: 103200, lado: 'Face' }] },
    { dados_rolados: 5, sucessos: 0, proficiencia: 'Força' }
  )
  assert.ok(ptMot.opcoes_rerrolagem.some(o => o.tipo === 'foco' && o.custo_extra_fatigado === false))
  // Caminho com faces individuais: Back = Fatigado (true), Face = Motivado (false)
  const [ptFacesFat] = resolverPosTeste(
    { id: 'p1', cartas: [565006], recursos: { concentracoes: ['Força'], pistas: 1 }, condicoes_ativas: [{ tts: 103200, lado: 'Back' }] },
    { faces: [1, 2, 3], proficiencia: 'Força' }
  )
  assert.ok(ptFacesFat.opcoes_rerrolagem.some(o => o.tipo === 'foco' && o.custo_extra_fatigado === true))
  const [ptFacesMot] = resolverPosTeste(
    { id: 'p1', cartas: [565006], recursos: { concentracoes: ['Força'], pistas: 1 }, condicoes_ativas: [{ tts: 103200, lado: 'Face' }] },
    { faces: [1, 2, 3], proficiencia: 'Força' }
  )
  assert.ok(ptFacesMot.opcoes_rerrolagem.some(o => o.tipo === 'foco' && o.custo_extra_fatigado === false))

  const [mRes] = processarFichaMitoCompleto(
    { cenario: 'approach_of_azathoth', modo: 'automatico', investigadores: [] },
    { tipo: 'manchete', carta_tts: 589900 }
  )
  assert.ok(mRes.operacoes_canonicas.length >= 1)

  const [enc] = resolverEncontroCanonico(
    { id: 'p1', espaco: 'Bar do Hibb', cartas: [] },
    { carta_tts: 30200, confirmacao: { passou: false, sucessos: 0 } }
  )
  assert.equal(enc.estagio, 'resolvido')
  assert.ok(enc.operacoes_canonicas.some(o => o.op === 'receber_condicao' && Array.isArray(o.card_tts_pool) && o.card_tts_pool.length === 6))
})
