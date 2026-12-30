// Validação da projeção de acervo (contrato 0.1.0) em JS e Lua (base ativa ou isolada via AH_BASE_DIR).
// Uso: node --test revisao/contrato/validar_acervo_isolado.mjs
//      AH_BASE_DIR=private/base-nova node --test revisao/contrato/validar_acervo_isolado.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as equal} from 'node:util'
import {
  calcularTeste,
  compilarHabilidade,
  metadadosBase,
} from '../../server/orchestrator.js'

const BASE_DIR = process.env.AH_BASE_DIR || 'private/biblioteca'

const VECTORS = JSON.parse(readFileSync('revisao/contrato/vetores.json', 'utf8'))
const TERMS = new Map(
  readFileSync('revisao/faq/termos.tsv', 'utf8').trim().split(/\r?\n/).map(line => {
    const [key, , pt] = line.split('\t')
    return [key, pt]
  })
)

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

function runBoth(kind, estado, req) {
  const fn = kind === 'pool' ? calcularTeste : compilarHabilidade
  const [jsRes, jsErr] = fn(structuredClone(estado), structuredClone(req))
  assert.equal(jsErr, null, `JS falhou em ${kind}: ${jsErr}`)
  const [luaRes] = runLuaBatch([['single', kind, estado, req]])
  assert.ok(equal(jsRes, luaRes), `Divergência JS↔Lua em ${kind}:\nJS=${JSON.stringify(jsRes)}\nLUA=${JSON.stringify(luaRes)}`)
  return jsRes
}

test('origem e versão da base conferem entre JS e Lua', () => {
  const jsMeta = metadadosBase()
  const [luaMeta] = runLuaBatch([['m', 'meta', {}, {}]])
  assert.ok(jsMeta.projecao_acervo_versao >= 1)
  assert.equal(luaMeta.projecao_acervo_versao, jsMeta.projecao_acervo_versao)
  assert.equal(jsMeta.origem, luaMeta.origem)
  assert.ok(jsMeta.base_dir.replaceAll('\\', '/').endsWith(BASE_DIR.replaceAll('\\', '/')))
  assert.ok(luaMeta.caminho.replaceAll('\\', '/').startsWith(BASE_DIR.replaceAll('\\', '/')))
})

test('P01–P46: 46/46 em JS e Lua com seleção testemunha legal e paridade total', () => {
  const calls = []
  const jsMap = {}
  for (const p of VECTORS.pool) {
    const estado = {
      investigador: p.actor,
      cartas: p.owned,
      recursos: {pistas: 2, maos_max: 2, maos_usadas: 0},
      estado: {espaco_perdicao: Number(p.action === 'ward') * (p.actor === 708400 ? 2 : 1)},
    }
    const req = {
      acao: TERMS.get('action.' + p.action),
      ...(p.target ? {monstro_tts: p.target} : {}),
    }
    const [res, err] = calcularTeste(structuredClone(estado), structuredClone(req))
    assert.equal(err, null, p.id)
    jsMap[p.id] = res
    calls.push([p.id, 'pool', estado, req])
  }
  const luaList = runLuaBatch(calls)
  const luaMap = Object.fromEntries(calls.map(([id], i) => [id, luaList[i]]))

  for (const p of VECTORS.pool) {
    const js = jsMap[p.id]
    const lua = luaMap[p.id]
    const expectedSkill = TERMS.get('skill.' + p.skill)
    assert.equal(js.proficiencia, expectedSkill, `${p.id} skill JS`)
    assert.equal(js.dados_max, p.maximum, `${p.id} maximum JS`)
    assert.ok(js.maos_selecao_max <= js.maos_max, `${p.id} hands legal`)
    assert.ok(equal(js, lua), `${p.id} paridade JS↔Lua`)
  }

  // Conferência explícita da seleção testemunha em P39–P42 e oportunidades preservadas
  for (const id of ['P39', 'P40', 'P41', 'P42']) {
    const r = jsMap[id]
    assert.equal(r.dados_max, 7, id)
    assert.equal(r.maos_selecao_max, 2, id)
    assert.deepEqual(r.selecao_max.map(x => x.tts), [565000], `${id} testemunha Espingarda`)
    assert.deepEqual(r.selecao_max.map(x => x.clausula_id), ['565000:tiro_espingarda'], id)
  }

  // P40: Cigarreira (0 mãos) e 6 duplo da Espingarda (mesma cópia) continuam compatíveis com seleção max; Gêmeas fica como alternativa
  const oppP40 = Object.fromEntries(jsMap.P40.oportunidades_ajuste.map(o => [o.id, o]))
  assert.equal(oppP40['565013:somar_um_dado'].compativel_com_selecao_max, true)
  assert.equal(oppP40['565000:seis_duplo_espingarda'].compativel_com_selecao_max, true)
  assert.equal(oppP40['702000:somar_um_gemeas'].compativel_maos_pre, true)
  assert.equal(oppP40['702000:somar_um_gemeas'].compativel_com_selecao_max, false)

  // P41: Derringer (1 mão) não coexiste com Espingarda (2 mãos), mas segue disponível como alternativa
  const oppP41 = Object.fromEntries(jsMap.P41.oportunidades_ajuste.map(o => [o.id, o]))
  assert.equal(oppP41['565026:somar_um_derringer'].compativel_maos_pre, true)
  assert.equal(oppP41['565026:somar_um_derringer'].compativel_com_selecao_max, false)

  // P38 (Conhecimento contra 91900): Gêmeas (+0 Força) e Cigarreira preservam ajustes de face
  const oppP38 = Object.fromEntries(jsMap.P38.oportunidades_ajuste.map(o => [o.id, o]))
  assert.equal(jsMap.P38.dados_max, 1)
  assert.equal(oppP38['702000:somar_um_gemeas'].compativel_com_selecao_max, true)
  assert.equal(oppP38['565013:somar_um_dado'].compativel_com_selecao_max, true)
})

test('F14 e F15: recusa explícita de mãos excedidas e aceitação de seleção válida', () => {
  // F14: Jenny vs 952900, owned [702000, 565000, 565013], select [702000, 565000]
  const f14 = runBoth(
    'pool',
    {investigador: 701700, cartas: [702000, 565000, 565013], recursos: {maos_max: 2, maos_usadas: 0}},
    {acao: 'Atacar', monstro_tts: 952900, selected: [702000, 565000]}
  )
  assert.equal(f14.dados_max, 7)
  assert.equal(f14.validacao_selecao.valida, false)
  assert.equal(f14.validacao_selecao.recusa, 'hands_exceeded')
  assert.equal(f14.validacao_selecao.maos_necessarias, 4)

  // F15: Jenny vs 952900, owned [565026, 565000], select [565026, 565000]
  const f15 = runBoth(
    'pool',
    {investigador: 701700, cartas: [565026, 565000], recursos: {maos_max: 2, maos_usadas: 0}},
    {acao: 'Atacar', monstro_tts: 952900, selected: [565026, 565000]}
  )
  assert.equal(f15.dados_max, 7)
  assert.equal(f15.validacao_selecao.valida, false)
  assert.equal(f15.validacao_selecao.recusa, 'hands_exceeded')
  assert.equal(f15.validacao_selecao.maos_necessarias, 3)

  // Controle positivo: [565000, 565013] é legal (2 + 0 = 2 mãos) e dá 7 dados
  const okSel = runBoth(
    'pool',
    {investigador: 701700, cartas: [702000, 565000, 565013], recursos: {maos_max: 2, maos_usadas: 0}},
    {acao: 'Atacar', monstro_tts: 952900, selected: [565000, 565013]}
  )
  assert.equal(okSel.validacao_selecao.valida, true)
  assert.equal(okSel.validacao_selecao.maos_necessarias, 2)
  assert.equal(okSel.validacao_selecao.dados_selecao, 7)
})

test('controle de mãos comprometidas 0/1/2: concordância entre prévia, avisos e compilação direta', () => {
  for (const [usadas, espMax, espOk] of [[0, 7, true], [1, 2, false], [2, 2, false]]) {
    const estado = {
      investigador: 701700,
      cartas: [565000],
      recursos: {maos_max: 2, maos_usadas: usadas},
    }
    const prev = runBoth('pool', estado, {acao: 'Atacar', monstro_tts: 952900})
    assert.equal(prev.dados_max, espMax, `maos_usadas=${usadas}`)
    const temAviso = prev.avisos_cartas.some(h => h.id === '565000:tiro_espingarda')
    assert.equal(temAviso, espOk, `aviso maos_usadas=${usadas}`)

    const comp = runBoth('compile', '565000:tiro_espingarda', {
      ...estado,
      evento: {janela: 'ao_atacar', tipo_acao: 'atacar', proficiencia: 'Força'},
    })
    assert.equal(comp.ok, espOk, `compilação maos_usadas=${usadas}`)
    if (!espOk) assert.ok(comp.motivos.includes('custo_insuficiente:maos'))

    // Mesmo controle usando maos_livres em vez de maos_usadas
    const prevLivres = runBoth(
      'pool',
      {investigador: 701700, cartas: [565000], recursos: {maos_max: 2, maos_livres: 2 - usadas}},
      {acao: 'Atacar', monstro_tts: 952900}
    )
    assert.equal(prevLivres.dados_max, espMax)
    assert.equal(prevLivres.avisos_cartas.some(h => h.id === '565000:tiro_espingarda'), espOk)
  }
})

test('controles adicionais: ordem inversa, empate, piso, duas armas 1 mão, Peter Sylvestre, mesma cópia e teste filho', () => {
  // 1. Ordem inversa do inventário produz saída idêntica
  const ordA = runBoth('pool', {investigador: 701700, cartas: [565000, 702000, 565013]}, {acao: 'Atacar', monstro_tts: 952900})
  const ordB = runBoth('pool', {investigador: 701700, cartas: [565013, 702000, 565000]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.ok(equal(ordA, ordB))

  // 2. Empate entre armas equivalentes (Espingarda +5 vs Thompson +5)
  const emp = runBoth('pool', {investigador: 701700, cartas: [565327, 565000]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(emp.dados_max, 7)
  assert.equal(emp.empates_max, 2)
  assert.deepEqual(emp.alternativas_max, [['565000:tiro_espingarda'], ['565327:ataque_thompson']])

  // 3. Piso aplicado uma única vez (Jenny Conhecimento 1, mod -2 => bruto_base -1, dados_base 1)
  const piso2 = runBoth('pool', {investigador: 701700, cartas: [565007]}, {acao: 'Defender', mod_monstro: -2})
  assert.equal(piso2.bruto_base, -1)
  assert.equal(piso2.dados_base, 1)
  assert.equal(piso2.bruto_max, 1)
  assert.equal(piso2.dados_max, 1)
  assert.equal(piso2.bonus_ativavel_max, 2)
  assert.equal(piso2.diferenca_apos_piso, 0)

  const piso3 = runBoth('pool', {investigador: 701700, cartas: [565011]}, {acao: 'Defender', mod_monstro: -2})
  assert.equal(piso3.bruto_base, -1)
  assert.equal(piso3.dados_base, 1)
  assert.equal(piso3.bruto_max, 2)
  assert.equal(piso3.dados_max, 2)
  assert.equal(piso3.bonus_ativavel_max, 3)
  assert.equal(piso3.diferenca_apos_piso, 1)

  // 4. Duas armas de uma mão compatíveis (Revólver .38 +2 e Pistola .45 +3 = +5)
  const duas1m = runBoth('pool', {investigador: 701700, cartas: [565024, 565025]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(duas1m.dados_max, 7)
  assert.equal(duas1m.maos_selecao_max, 2)
  assert.deepEqual(duas1m.selecao_max.map(x => x.tts), [565024, 565025])

  // 5. Capacidade ampliada com Peter Sylvestre (43100 => 3 mãos): Espingarda +5 (2m) + Pistola .45 +3 (1m) = +8
  const peter = runBoth('pool', {investigador: 701700, cartas: [43100, 565000, 565025]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(peter.maos_max, 3)
  assert.equal(peter.dados_max, 10)
  assert.equal(peter.maos_selecao_max, 3)
  // F15 passa a ser legal com Peter Sylvestre (1 + 2 = 3 mãos)
  const f15Peter = runBoth('pool', {investigador: 701700, cartas: [43100, 565026, 565000]}, {acao: 'Atacar', monstro_tts: 952900, selected: [565026, 565000]})
  assert.equal(f15Peter.validacao_selecao.valida, true)
  assert.equal(f15Peter.validacao_selecao.maos_necessarias, 3)

  // 6. Duas cláusulas da mesma cópia (Espingarda: tiro + 6 duplo) ocupam 2 mãos uma única vez
  const mesmaCopia = runBoth(
    'pool',
    {investigador: 701700, cartas: [565000]},
    {acao: 'Atacar', monstro_tts: 952900, selected: ['565000:tiro_espingarda', '565000:seis_duplo_espingarda']}
  )
  assert.equal(mesmaCopia.validacao_selecao.valida, true)
  assert.equal(mesmaCopia.validacao_selecao.maos_necessarias, 2)

  // 7. Teste filho com mãos reservadas na ação pai: cópia já comprometida não cobra em dobro, mas nova arma excede
  const filhoReuso = runBoth(
    'pool',
    {investigador: 701700, cartas: [565000, 565026], recursos: {maos_max: 2, maos_usadas: 2}},
    {acao: 'Atacar', monstro_tts: 952900, copias_reservadas: [565000], selected: [565000]}
  )
  assert.equal(filhoReuso.dados_max, 7)
  assert.equal(filhoReuso.validacao_selecao.valida, true)
  assert.equal(filhoReuso.validacao_selecao.maos_necessarias, 2)
  assert.ok(filhoReuso.avisos_cartas.some(h => h.id === '565000:tiro_espingarda'))

  const filhoExtra = runBoth(
    'pool',
    {investigador: 701700, cartas: [565000, 565026], recursos: {maos_max: 2, maos_usadas: 2}},
    {acao: 'Atacar', monstro_tts: 952900, copias_reservadas: [565000], selected: [565026]}
  )
  assert.equal(filhoExtra.validacao_selecao.valida, false)
  assert.equal(filhoExtra.validacao_selecao.recusa, 'hands_exceeded')
  assert.equal(filhoExtra.validacao_selecao.maos_necessarias, 3)

  // 8. Proficiência ausente não ganha piso 1
  const impossivel = runBoth('pool', {investigador: 701700, cartas: [565000], sem_proficiencia: true}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(impossivel.teste_impossivel, true)
  assert.equal(impossivel.dados_base, 0)
  assert.equal(impossivel.dados_max, 0)
})

test('riscos adjacentes: 701200, 709300, 703100, 51500, 90700, 711200 e 703200', () => {
  // Chave Inglesa (701200): sozinha +3 (mão livre), com Faca (+1) prefere sozinha +3, com Revólver (+2) empata em +3, com Pistola (+3) soma +1+3=+4
  const chSolo = runBoth('pool', {investigador: 701700, cartas: [701200]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(chSolo.dados_max, 5) // 2 + 3 (nunca 2 + 1 + 3 = 6)
  assert.deepEqual(chSolo.selecao_max.map(x => x.clausula_id), ['701200:ataque_chave_inglesa_livre'])

  const chFaca = runBoth('pool', {investigador: 701700, cartas: [701200, 565019]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(chFaca.dados_max, 5) // sozinha +3 vence de (1+1=+2)
  assert.deepEqual(chFaca.selecao_max.map(x => x.clausula_id), ['701200:ataque_chave_inglesa_livre'])

  const chRev = runBoth('pool', {investigador: 701700, cartas: [701200, 565024]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(chRev.dados_max, 5)
  assert.equal(chRev.empates_max, 2) // [chave livre (+3, 1m)] empata com [chave ocupada (+1) + revólver (+2) = +3, 2m]

  const chPist = runBoth('pool', {investigador: 701700, cartas: [701200, 565025]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(chPist.dados_max, 6) // 2 + 1 + 3 = 6
  assert.deepEqual(chPist.selecao_max.map(x => x.clausula_id), ['565025:ataque_pistola_45', '701200:ataque_chave_inglesa'])

  // .38 Especial (709300): +2 sem espólio (952900), +3 com espólio (952500), nunca +5
  const revSemEsp = runBoth('pool', {investigador: 701700, cartas: [709300]}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(revSemEsp.dados_max, 4) // 2 + 2
  const revComEsp = runBoth('pool', {investigador: 701700, cartas: [709300]}, {acao: 'Atacar', monstro_tts: 952500})
  assert.equal(revComEsp.dados_max, 5) // 2 + 3

  // Mente Analítica (703100): só +1 em Conhecimento/Observação quando no limite de concentração
  const maFora = runBoth('pool', {investigador: 701700, cartas: [703100], recursos: {concentracoes: []}}, {acao: 'Analisar'})
  assert.equal(maFora.dados_max, 2) // Jenny Obs 2, limite 2, 0 conc => sem bônus
  const maNoLim = runBoth('pool', {investigador: 701700, cartas: [703100], recursos: {concentracoes: ['Força', 'Determinação']}}, {acao: 'Analisar'})
  assert.equal(maNoLim.dados_max, 3) // Jenny Obs 2 + 1 (no limite)
  const maForca = runBoth('pool', {investigador: 701700, cartas: [703100], recursos: {concentracoes: ['Força', 'Determinação']}}, {acao: 'Atacar', monstro_tts: 952900})
  assert.equal(maForca.dados_max, 2) // Força não entra

  // Enciclopédia (51500), Nove de Paus (90700), Winifred (711200) e Sinergia (703200) não inflam o acervo do dono
  const semInflar = runBoth('pool', {investigador: 711200, cartas: [51500, 90700, 703200], recursos: {concentracoes: ['Observação']}}, {acao: 'Analisar'})
  assert.equal(semInflar.dados_base, 4) // Winifred Obs 4
  assert.equal(semInflar.dados_max, 4)
})
