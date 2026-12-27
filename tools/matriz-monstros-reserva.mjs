import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resourcePath } from '../server/paths.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultPaths = {
  world: 'private/biblioteca/mundo.json',
  library: 'private/biblioteca/biblioteca.json',
  game: 'private/game.json',
  tests: 'tests/library-web.test.js',
  lotesDir: 'tests/reserva-sol',
  matrixTests: 'tests/monstros-matriz-regras.test.js',
  output: 'artifacts/matriz-monstros-reserva.json',
  summary: 'artifacts/matriz-monstros-reserva.md',
}
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const list = (xs = []) => [...new Set(xs.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'))
const expansions = raw => { if (Array.isArray(raw)) return raw; if (typeof raw === 'string' && raw.trim()) { try { const p = JSON.parse(raw); return Array.isArray(p) ? p : [raw] } catch { return [raw] } } return [] }
const attrs = m => ({
  vida_base: m.vida_base, elite: m.elite, dano: m.dano, horror: m.horror,
  ataque: { proficiencia: m.ataque_proficiencia, modificador: m.ataque_mod },
  evasao: { proficiencia: m.evasao_proficiencia, modificador: m.evasao_mod },
  movimento: m.movimento, movimento_direto: m.movimento_direto,
  espolio: m.espolio, sanidade_aliado: m.sanidade_aliado, tipo_face: m.forma_face,
})
const KNOWN = new Map([
  ['alocar_dano_itens', ['server/decisions.js:55 (allocate)', 'server/monsters.js:41 (effects/rewards)', 'server/monster-events.js:9 (tasks)']],
  ['arrastar_para_instavel', ['server/actions.js:150 (evadir)', 'server/monsters.js:170 (drag)']],
  ['arrastar_para_maior_perdicao', ['server/monster-events.js:129 (run)', 'server/monster-events.js:69 (relocate)']],
  ['auto_dano', ['server/monster-events.js:90 (run)']],
  ['bonus_evasao_espolio', ['server/abilities.js (evasão com espólio)']],
  ['colocar_perdicao', ['server/monster-events.js:97 (run)', 'server/engine.js:111 (doom)']],
  ['condicao_ou_dano', ['server/monster-events.js:98 (run)']],
  ['condicao_ou_perdicao', ['server/monster-events.js:98 (run)']],
  ['converter_em_aliado', ['server/monster-events.js:41 (transfer)', 'server/monster-events.js:74 (run)', 'server/resources.js:190 (ficha convertida)']],
  ['converter_em_condicao', ['server/monster-events.js:41 (transfer)', 'server/monster-events.js:74 (run)', 'server/resources.js:190 (ficha convertida)']],
  ['dano_ou_perdicao', ['server/monster-events.js:112 (run)']],
  ['derrotar_monstro', ['server/monster-events.js:91 (run)', 'server/abilities.js:88 (apos_derrotar_outro_monstro)']],
  ['descartar_com_custo', ['server/resources.js:194 (specter)', 'server/abilities.js (descarte de condição)']],
  ['descartar_concentracao', ['server/monster-events.js:118 (run)']],
  ['desengajar_e_mover', ['server/monster-events.js:130 (run)']],
  ['desengajar_salvo_concentracao', ['server/monster-events.js:118 (run)', 'server/actions.js:129 (apos_ataque_investigador)']],
  ['expulsar_para_instavel', ['server/monster-events.js:128 (run)', 'server/monster-events.js:69 (relocate)']],
  ['ficar_atrasado', ['server/monster-events.js:89 (run)']],
  ['maldicao_ou_espolio', ['server/monster-events.js:115 (run)']],
  ['mover_para_instavel', ['server/monster-events.js:130 (run)']],
  ['mover_perdicao_para_cenario', ['server/monster-events.js:92 (run)', 'server/monsters.js:211 (stalk)']],
  ['pagar_concentracao_derrotar', ['server/monster-events.js:122 (run)', 'server/actions.js:49 (apos_concentrar)']],
  ['pagar_perdicao_derrotar', ['server/monster-events.js:103 (run)']],
  ['penalidade_dados', ['server/abilities.js:303 (modificador de dados)', 'server/monsters.js:41 (effects/rewards)']],
  ['perdicao_ou_maldicao', ['server/monster-events.js:109 (run)']],
  ['receber_condicao', ['server/monster-events.js:88 (run)']],
  ['recompensa_carta', ['server/monster-events.js:75 (run)', 'server/abilities.js:123 (oficial)']],
  ['recompensa_movimento', ['server/abilities.js:124 (byakhee)', 'server/effects.js:243 (flight)']],
  ['remover_perdicao', ['server/decisions.js:63 (alocar horror em 91700)']],
  ['sofrer_dano', ['server/monster-events.js:86 (run)']],
  ['sofrer_horror', ['server/monster-events.js:87 (run)']],
  ['teste_derrota_mito', ['server/monster-events.js:146 (run)', 'server/monster-events.js:169 (resolve)']],
  ['teste_engajar', ['server/monster-events.js:146 (run)', 'server/monster-events.js:164 (resolve)']],
  ['teste_maldicao', ['server/monster-events.js:146 (run)', 'server/monster-events.js:168 (resolve)']],
  ['cada_investigador', ['server/monsters.js:224-226 (stalk em ordem do líder)', 'server/orchestrator.js:1685 (lista de efeitos)']],
])
const KEYWORD_IMPL = {
  elite: ['server/monsters.js:20 (vitality)', 'server/monsters.js:36 (monsterSpec)'],
  encoberto: ['server/monsters.js:134 (concealed)', 'server/engine.js:299 (sigilo)', 'server/engine.js:791 (view)'],
  elusivo: ['server/monsters.js:39 (elusive)', 'server/monsters.js:147 (engage)'],
  observador: ['server/monsters.js:39 (observer)', 'server/monsters.js:66 (blocks)'],
  enorme: ['server/monsters.js:48 (huge)', 'server/monsters.js:50 (engaged)', 'server/world_engine.js:123'],
  implacavel: ['server/monsters.js:49 (canExhaust)', 'server/abilities.js:101 (dano à distância)'],
  perseguidor: ['server/abilities.js:109 (persecução)', 'server/world_engine.js:205'],
  retaliar: ['server/actions.js:126 (ataque de retaliação)', 'server/world_engine.js:209'],
  alimentar_se: ['server/decisions.js:78 (cura após dano)'],
  incansavel: ['server/monsters.js:49 (canExhaust)', 'server/world_engine.js:198 (não exaure)'],
  nao_exaure: ['server/monsters.js:49 (canExhaust)', 'server/library.js:18 (Declan)'],
}
const EVIDENCE = [
  { id: 92300, title: 'A transformação de Poltergeist antecede os ataques e permanece privada', line: 715,
    assertion: 'resources contém Condição 92300; o mapa de outro assento não contém o monstro; o estado do investigador e o relatório de ataque não vazam a transformação.',
    proves: ['converter_em_condicao@ao_engajar'] },
  { id: 951600, title: 'Andarilho Aterrorizado · resolve o teste de engajamento antes dos ataques', line: 724,
    assertion: 'o teste de engajamento surge antes do ataque; com um sucesso o monstro é removido sem dano ao investigador; a fila fica vazia.',
    proves: ['teste_engajar@ao_engajar'] },
]
const PRIORITY = [
  ['converter_em_aliado', 'Conversão em aliado', ['91700']],
  ['converter_em_condicao', 'Conversão em condição', ['92300']],
  ['alocar_dano_itens', 'Alocação de dano em itens', ['24200']],
  ['penalidade_dados', 'Penalidade de dados', ['954200']],
  ['recompensa_carta', 'Recompensa após derrota', ['23800', '951200', '953400', '955300']],
]
const KEYWORD_TEXT_RE = /\b(elite\s*\d+|enorme|elusivo|alimentar-se|retaliar|retaliador|encoberto|perseguidor|implacável|incansável|observador)\b/gi

function hasOnlyKeywordText(info = {}) {
  const frontAb = (info.front_abilities || '').trim()
  const backAb = (info.back_abilities || '').trim()
  if (frontAb) return false
  if (!backAb) return true
  const noParens = backAb.replace(/\([^)]*\)/g, '').trim()
  const leftover = noParens.replace(KEYWORD_TEXT_RE, '').replace(/[.\s,;—-]+/g, '')
  return leftover.length === 0
}

function block(source, title) {
  const first = source.indexOf(`test('${title}'`)
  if (first < 0) return null
  const finish = source.indexOf('\n})', first)
  return finish < 0 ? source.slice(first) : source.slice(first, finish + 3)
}

function scanIndividualTests(filePaths, validIds) {
  const byTts = new Map()
  const addRef = (tts, ref) => {
    if (!validIds.has(tts)) return
    if (!byTts.has(tts)) byTts.set(tts, [])
    if (!byTts.get(tts).some(x => x.file === ref.file && x.line === ref.line)) byTts.get(tts).push(ref)
  }
  for (const { rel, abs } of filePaths) {
    if (!abs || !existsSync(abs)) continue
    const src = readFileSync(abs, 'utf8')
    const lines = src.split('\n')
    const re = /^\s*test\((['"`])(.+?)\1/
    const starts = []
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(re)
      if (m) starts.push({ title: m[2], line: i + 1 })
    }
    for (let idx = 0; idx < starts.length; idx++) {
      const { title, line } = starts[idx]
      const endLine = idx + 1 < starts.length ? starts[idx + 1].line - 1 : lines.length
      const startCtx = Math.max(0, line - 8)
      const chunk = lines.slice(line - 1, endLine).join('\n')
      // Ignora laços universais genéricos sobre toda a reserva
      if (/\bfor\s*\(const m of reserve\)/.test(chunk)) continue
      const titleIds = [...title.matchAll(/\b(\d{5,6})\b/g)].map(m => Number(m[1]))
      const bodyIds = [...chunk.matchAll(/(?:specimen|officialKey|reserve-|tts:\s*|tts === |\[)(\d{5,6})\b/g)].map(m => Number(m[1]))
      const found = new Set([...titleIds, ...bodyIds])
      // Para testes parametrizados (for (const ... of [[23600,...], ...]) test(`${tts} ...`)), lê os IDs literais do cabeçalho do laço
      if (/\$\{/.test(title)) {
        const header = lines.slice(startCtx, line).join('\n')
        for (const m of header.matchAll(/\b(\d{5,6})\b/g)) found.add(Number(m[1]))
      }
      for (const tts of found) {
        addRef(tts, { file: rel, line, title, id_tts: tts, specific_assertion: `caso individual em ${rel}:${line}` })
      }
    }
  }
  return byTts
}

function testRefs(source, record, evidence, extraByTts) {
  const refs = []
  for (const proof of evidence) {
    const body = block(source, proof.title)
    if (!body || !new RegExp(`\\b${record.tts}\\b`).test(body)) continue
    refs.push({
      file: 'tests/library-web.test.js', line: proof.line, title: proof.title,
      id_tts: record.tts, specific_assertion: proof.assertion, effect_keys: proof.proves,
    })
  }
  const extra = extraByTts.get(record.tts) || []
  for (const ref of extra) {
    refs.push({
      ...ref,
      effect_keys: list([...record.habilidades.map(effectSymbol), ...record.palavras_chave]),
    })
  }
  const shared = block(source, '82 monstros de reserva · ativar, atacar, evadir, sofrer ataques e resolver a fila')
  if (shared && /\bfor\s*\(const m of reserve\)/.test(shared)) {
    refs.push({ file: 'tests/library-web.test.js', line: 687, title: '82 monstros de reserva · ativar, atacar, evadir, sofrer ataques e resolver a fila', id_tts: record.tts, scope: 'universal' })
  }
  return refs
}
function effectSymbol(h) {
  return `${h.tipo}@${h.gatilho}`
}
function keywordImplementation(keyword) {
  return KEYWORD_IMPL[keyword] || []
}
function gap(record, keyword) {
  const proof = (record.efeito_comprovado || [])
  const h = record.habilidades.find(x => effectSymbol(x) === keyword)
  const isKeyword = !h && record.palavras_chave.includes(keyword)
  const implKey = isKeyword ? keyword : keyword.split('@')[0]
  const implemented = isKeyword ? record.implementacao.keywordTypes.includes(keyword) : record.implementacao.effectTypes.includes(implKey)
  const tested = proof.includes(keyword) || proof.includes(implKey)
  return { chave: keyword, implementacao_identificada: implemented, efeito_comprovado: tested, estado: tested ? 'testada_individualmente' : implemented ? 'implementada_sem_teste_individual' : 'pendente_de_verificacao' }
}
function nextFive(records) {
  const byId = new Map(records.map(r => [r.tts, r]))
  const expectations = {
    91700: 'Ao engajar, 91700 converte-se em Aliado (sanidade 2) com sigilo preservado; na alocação de horror, remove 1 perdição no próprio espaço.',
    92300: 'Ao engajar, 92300 converte-se em Condição; no fim do turno, coloca 1 perdição no próprio espaço; a ação de descarte exige pagar 1 perdição/Fatigado.',
    24200: 'Após 24200 atacar, dano deve ser alocado a itens elegíveis enquanto houver capacidade; recusa/alvo inválido não pode desviar o dano para o investigador.',
    954200: 'Passivo de 954200 aplica −1 dado em teste de habilidade quando o investigador está engajado; sem engajamento ou durante teste Livre, não aplica.',
    23800: 'Ao derrotar 23800 em ataque, devolve-o à reserva/caixa, não à pilha oficial, e entrega o Cilindro Cerebral do Mi-Go (43300) à mão do atacante.',
    951200: 'Ao derrotar 951200 em ataque, recebe 1 aliado do baralho sem duplicação; falha, derrota fora de ataque ou baralho vazio não deve simular a recompensa.',
    953400: 'Ao derrotar 953400 em ataque, recebe 1 item com traço Curiosidade; item errado, ausente ou derrota fora de ataque deve ser registrado como sem efeito.',
    955300: 'Ao derrotar 955300 em ataque, recebe 1 feitiço do baralho, não a carta em reserva; recusa manual e baralho vazio devem manter o estado.',
  }
  return PRIORITY.flatMap(([key, label, ids]) => ids.map(id => {
    const r = byId.get(Number(id))
    const gapKey = r?.lacunas.find(x => x.chave.split('@')[0] === key)?.chave || key
    const st = r?.lacunas.find(x => x.chave === gapKey)?.estado || 'pendente_de_verificacao'
    return { tts: id, lacuna: key, rotulo: label, efeito: key, resultado_esperado: expectations[id],
      estado_objetivo: st,
      status: st === 'testada_individualmente' ? 'testada_individualmente' : 'pendente_de_teste' }
  })).slice(0, 5)
}
export function gerarMatriz({
  worldPath = resourcePath(defaultPaths.world),
  libraryPath = resourcePath(defaultPaths.library),
  gamePath = resourcePath(defaultPaths.game),
  testsPath = resourcePath(defaultPaths.tests),
  lotesDir = resourcePath(defaultPaths.lotesDir),
  matrixTestsPath = resourcePath(defaultPaths.matrixTests),
} = {}) {
  const worldData = read(worldPath)
  const library = read(libraryPath).cards
  const game = read(gamePath)
  const tests = readFileSync(testsPath, 'utf8')

  const extraFiles = []
  if (lotesDir && existsSync(lotesDir)) {
    for (const f of readdirSync(lotesDir).filter(x => /^lote-\d+\.test\.js$/.test(x)).sort()) {
      extraFiles.push({ rel: `tests/reserva-sol/${f}`, abs: join(lotesDir, f) })
    }
  }
  if (matrixTestsPath && existsSync(matrixTestsPath)) {
    extraFiles.push({ rel: 'tests/monstros-matriz-regras.test.js', abs: matrixTestsPath })
  }
  const validIds = new Set(Object.values(worldData.monstros).map(m => m.tts))
  const extraByTts = scanIndividualTests(extraFiles, validIds)

  const officialTTs = new Set(Object.values(game.cards).map(c => c.tts))
  const official = Object.values(worldData.monstros).filter(m => officialTTs.has(m.tts))
  const reserve = Object.values(worldData.monstros).filter(m => !officialTTs.has(m.tts))

  const buildRecord = m => {
    const card = library[m.tts] || {}
    const info = card.monster || {}
    const habs = m.habilidades || []
    const typeKeys = list(habs.map(h => h.tipo))
    const triggerKeys = list(habs.map(h => `gatilho:${h.gatilho}`).concat(['passivo']))
    const impl = {
      keywords: list(m.palavras_chave.flatMap(keywordImplementation)),
      keywordTypes: list(m.palavras_chave.filter(k => Object.hasOwn(KEYWORD_IMPL, k))),
      habilidades: list(habs.flatMap(h => KNOWN.get(h.tipo) || [`server/monster-events.js:9 (tasks genérico para ${h.tipo})`])),
      effectTypes: list(habs.map(h => h.tipo).filter(t => KNOWN.has(t))),
    }
    const base = { tts: m.tts, nome: m.nome, nome_verso: m.nome_verso || card.name || '', expansao: expansions(card.monster?.expansions_json), atributos: attrs(m),
      palavras_chave: list(m.palavras_chave), gatilhos: triggerKeys, tipos_efeito: typeKeys,
      habilidades: habs.map(h => ({ tipo: h.tipo, gatilho: h.gatilho, opcional: h.opcional === true, apenas_ataque: h.apenas_ataque === true, detalhes: Object.fromEntries(Object.entries(h).filter(([k]) => !['aviso', 'tipo', 'gatilho'].includes(k))) })),
      implementacao: impl, testes: [] }
    const ev = EVIDENCE.filter(x => x.id === m.tts)
    base.testes = testRefs(tests, base, ev, extraByTts)
    const individualRefs = base.testes.filter(t => t.specific_assertion)
    base.efeito_comprovado = list(individualRefs.flatMap(x => x.effect_keys || []))
    base.lacunas = list([...habs.map(effectSymbol), ...m.palavras_chave]).map(k => gap(base, k))
    const keywordOnlyConfirmed = !habs.length && hasOnlyKeywordText(info)
    const hasIndividualTest = individualRefs.length > 0
    base.estado_objetivo = list([
      'catalogada',
      habs.length ? 'interpretada' : keywordOnlyConfirmed ? 'sem_habilidade_adicional_confirmada' : 'pendente_de_interpretacao',
      ...(hasIndividualTest ? ['testada_individualmente'] : []),
      ...(base.lacunas.some(x => x.estado !== 'testada_individualmente') ? ['implementacao_identificada_nao_comprovada_individualmente'] : []),
    ])
    if (!habs.length && !keywordOnlyConfirmed) {
      base.pendencia_interpretacao = 'texto adicional ainda requer revisão'
    }
    return base
  }

  const records = reserve.map(buildRecord)
  const officialRecords = official.map(buildRecord).sort((a, b) => a.tts - b.tts)
  const concealedRecords = records.filter(r => r.palavras_chave.includes('encoberto')).sort((a, b) => a.tts - b.tts)

  const report = {
    schema: 2, cenario: 'Azathoth se Aproxima',
    fonte_reserva: 'Object.values(monstros) cujo tts não ocorre em nenhuma carta de private/game.json',
    totais: {
      mundo_monstros: Object.keys(worldData.monstros).length,
      oficiais: official.length,
      oficiais_testados_individualmente: officialRecords.filter(r => r.testes.some(t => t.specific_assertion)).length,
      reserva: records.length,
      reserva_testados_individualmente: records.filter(r => r.testes.some(t => t.specific_assertion)).length,
      reserva_com_habilidades: records.filter(r => r.habilidades.length).length,
      reserva_sem_habilidades: records.filter(r => !r.habilidades.length).length,
      reserva_sem_habilidade_adicional_confirmada: records.filter(r => r.estado_objetivo.includes('sem_habilidade_adicional_confirmada')).length,
      encobertos: concealedRecords.length,
      encobertos_testados_individualmente: concealedRecords.filter(r => r.testes.some(t => t.specific_assertion)).length,
      versos_distintos: new Set(records.map(r => r.nome_verso)).size,
    },
    divergencias_referencia: { perfis_com_habilidades_esperado: 44, observado: records.filter(r => r.habilidades.length).length,
      causa: 'contagem direta de world.monstros[h].habilidades.length; não há correção forçada dos dados' },
    estados_prova: {
      com_asserção_especifica: records.filter(r => r.testes.some(t => t.specific_assertion)).map(r => r.tts).sort((a, b) => a - b),
      efeitos_comprovados: records.reduce((n, r) => n + r.lacunas.filter(x => x.estado === 'testada_individualmente').length, 0),
      efeitos_implementados_sem_prova_individual: records.reduce((n, r) => n + r.lacunas.filter(x => x.estado === 'implementada_sem_teste_individual').length, 0),
      pendentes_de_verificacao: records.reduce((n, r) => n + r.lacunas.filter(x => x.estado === 'pendente_de_verificacao').length, 0),
    },
    profun: { estados: ['catalogada', 'interpretada', 'sem_habilidade_adicional_confirmada', 'pendente_de_interpretacao', 'implementada', 'testada_individualmente', 'pendente_de_teste'] },
    lacunas_prioritarias: nextFive(records).map(x => x.lacuna),
    proximos_cinco: nextFive(records),
    oficiais: officialRecords,
    encobertos: concealedRecords.map(r => ({
      tts: r.tts, nome: r.nome, nome_verso: r.nome_verso, forma: r.atributos.tipo_face,
      gatilhos: r.gatilhos, tipos_efeito: r.tipos_efeito,
      testes_individuais: r.testes.filter(t => t.specific_assertion).length,
      estado_objetivo: r.estado_objetivo,
    })),
    registros: records.sort((a, b) => a.tts - b.tts),
  }
  return report
}
function esc(s) { return String(s).replaceAll('|', '\\|').replace(/\n/g, ' ') }
export function renderResumo(r) {
  const nx = r.proximos_cinco.map((x, i) => `${i + 1}. **${x.tts} — ${x.lacuna}** (${x.estado_objetivo}). Resultado esperado: ${esc(x.resultado_esperado)}`).join('\n')
  const lines = [
    '# Matriz dos monstros de Azathoth (oficiais e reserva)', '',
    `Gerado localmente a partir de \`${r.fonte_reserva}\`.`, '',
    `- Monstros no mundo: **${r.totais.mundo_monstros}** (**${r.totais.oficiais}** oficiais + **${r.totais.reserva}** reserva).`,
    `- Cobertura individual comprovada: **${r.totais.oficiais_testados_individualmente}/${r.totais.oficiais}** oficiais · **${r.totais.reserva_testados_individualmente}/${r.totais.reserva}** reserva · **${r.totais.encobertos_testados_individualmente}/${r.totais.encobertos}** encobertos.`,
    `- Perfis da reserva com habilidades estruturadas: **${r.totais.reserva_com_habilidades}**; sem habilidades adicionais confirmadas contra as duas faces: **${r.totais.reserva_sem_habilidade_adicional_confirmada}/${r.totais.reserva_sem_habilidades}**.`,
    `- Efeitos/palavras-chave na reserva: **${r.estados_prova.efeitos_comprovados}** testados individualmente · **${r.estados_prova.efeitos_implementados_sem_prova_individual}** sem prova individual · **${r.estados_prova.pendentes_de_verificacao}** pendentes.`,
    `- Versos distintos na reserva: **${r.totais.versos_distintos}**; o mesmo verso pode corresponder a mais de um ID TTS.`,
    '- O relatório não copia textos integrais das cartas. Laços universais não contam como prova individual.', '',
    '## Próximos cinco casos de teste (prioridade histórica)', '', nx, '',
    '## Matriz de Encobertos (8 perfis)', '',
    '| ID TTS | Nome | Verso | Forma | Tipos de efeito | Testes individuais | Estado objetivo |',
    '|---:|---|---|---|---|---:|---|',
  ]
  for (const e of r.encobertos) {
    lines.push(`| ${e.tts} | ${esc(e.nome)} | ${esc(e.nome_verso)} | ${esc(e.forma)} | ${esc(e.tipos_efeito.join(', ') || '—')} | ${e.testes_individuais} | ${esc(e.estado_objetivo.join(', '))} |`)
  }
  lines.push('', '## Matriz dos 10 Oficiais de Azathoth', '',
    '| ID TTS | Nome | Palavras-chave | Tipos de efeito | Testes individuais | Estado objetivo |',
    '|---:|---|---|---|---:|---|')
  for (const x of r.oficiais) {
    const indCount = x.testes.filter(t => t.specific_assertion).length
    lines.push(`| ${x.tts} | ${esc(x.nome)} | ${esc(x.palavras_chave.join(', ') || '—')} | ${esc(x.tipos_efeito.join(', ') || '—')} | ${indCount} | ${esc(x.estado_objetivo.join(', '))} |`)
  }
  lines.push('', '## Matriz da Reserva (82 perfis)', '',
    '| ID TTS | Nome | Verso | Expansão | Atributos | Palavras-chave | Gatilhos | Tipos de efeito | Implementação identificada | Testes relacionados | Efeito comprovado | Estado objetivo |',
    '|---:|---|---|---|---|---|---|---|---|---|---|---|')
  for (const x of r.registros) {
    const a = x.atributos
    const attr = `Vida ${a.vida_base}, Elite ${a.elite}, Ataque ${a.ataque.proficiencia} ${a.ataque.modificador}, Evasão ${a.evasao.proficiencia} ${a.evasao.modificador}, Dano ${a.dano}, Horror ${a.horror}, Mov/Espólio ${a.movimento}/${a.espolio}`
    const impl = [...x.implementacao.keywords, ...x.implementacao.habilidades]
    const testNames = x.testes.map(t => t.scope === 'universal' ? `universal:${t.line}` : `${t.file}:${t.line}`)
    const proven = x.efeito_comprovado.length ? x.efeito_comprovado.join(', ') : '—'
    lines.push(`| ${x.tts} | ${esc(x.nome)} | ${esc(x.nome_verso)} | ${esc(x.expansao.join(', ') || '—')} | ${esc(attr)} | ${esc(x.palavras_chave.join(', ') || '—')} | ${esc(x.gatilhos.join(', ') || '—')} | ${esc(x.tipos_efeito.join(', ') || '—')} | ${esc(impl.join('; ') || '—')} | ${esc(testNames.join('; ') || '—')} | ${esc(proven)} | ${esc(x.estado_objetivo.join(', '))} |`)
  }
  return lines.join('\n') + '\n'
}
export function gerarArquivos(opts = {}) {
  const r = gerarMatriz(opts)
  const output = opts.output || resourcePath(defaultPaths.output)
  const summary = opts.summary || resourcePath(defaultPaths.summary)
  mkdirSync(dirname(output), { recursive: true })
  mkdirSync(dirname(summary), { recursive: true })
  writeFileSync(output, JSON.stringify(r, null, 2) + '\n', 'utf8')
  writeFileSync(summary, renderResumo(r), 'utf8')
  return { report: r, output, summary }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { report, output, summary } = gerarArquivos()
  console.log(JSON.stringify({ ...report.totais, estados_prova: { ...report.estados_prova, com_asserção_especifica: report.estados_prova.com_asserção_especifica.length }, output, summary }, null, 2))
}
