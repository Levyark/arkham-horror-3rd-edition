import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resourcePath } from '../server/paths.js'
import { gerarArquivos, gerarMatriz } from '../tools/matriz-monstros-reserva.mjs'

const base = {
  worldPath: resourcePath('private/biblioteca/mundo.json'),
  libraryPath: resourcePath('private/biblioteca/biblioteca.json'),
  gamePath: resourcePath('private/game.json'),
  testsPath: resourcePath('tests/library-web.test.js'),
  lotesDir: resourcePath('tests/reserva-sol'),
  matrixTestsPath: resourcePath('tests/monstros-matriz-regras.test.js'),
}
const r = gerarMatriz(base)
const ids = r.registros.map(x => x.tts)
const byId = id => r.registros.find(x => x.tts === id)

test('matriz · uma linha por ID TTS e correspondência exata com a reserva real', () => {
  assert.equal(ids.length, r.totais.reserva)
  assert.equal(new Set(ids).size, ids.length)
  const game = JSON.parse(readFileSync(base.gamePath, 'utf8'))
  const oficial = new Set(Object.values(game.cards).map(c => c.tts))
  const esperados = Object.values(JSON.parse(readFileSync(base.worldPath, 'utf8')).monstros).filter(m => !oficial.has(m.tts)).map(m => m.tts).sort((a, b) => a - b)
  assert.deepEqual(ids, esperados)
})

test('matriz · versos compartilhados permanecem em linhas distintas', () => {
  const shared = r.registros.filter(x => x.nome_verso === 'Morto Assombroso')
  assert.deepEqual(shared.map(x => x.tts).sort((a, b) => a - b), [91500, 91600, 91700])
  assert.equal(new Set(shared.map(x => x.tts)).size, shared.length)
})

test('matriz · saída determinística e prioridades restritas', () => {
  const second = gerarMatriz(base)
  assert.equal(JSON.stringify(r), JSON.stringify(second))
  assert.equal(r.proximos_cinco.length, 5)
  assert.deepEqual(r.proximos_cinco.map(x => x.lacuna), ['converter_em_aliado', 'converter_em_condicao', 'alocar_dano_itens', 'penalidade_dados', 'recompensa_carta'])
})

test('matriz · implementação identificada é diferente de efeito comprovado quando só há teste universal', () => {
  const legacyOnly = gerarMatriz({ ...base, lotesDir: null, matrixTestsPath: null })
  const fungoSemLotes = legacyOnly.registros.find(x => x.tts === 24200)
  const allocation = fungoSemLotes.lacunas.find(x => x.chave === 'alocar_dano_itens@apos_ataque_monstro')
  assert.equal(allocation.implementacao_identificada, true)
  assert.equal(allocation.efeito_comprovado, false)
  assert.equal(allocation.estado, 'implementada_sem_teste_individual')
  assert.ok(fungoSemLotes.testes.every(t => !t.specific_assertion))

  // Com os lotes e a suíte de regras completos, todos os 82 da reserva, 10 oficiais e 8 encobertos têm prova individual
  assert.equal(r.totais.oficiais_testados_individualmente, 10)
  assert.equal(r.totais.reserva_testados_individualmente, 82)
  assert.equal(r.totais.encobertos_testados_individualmente, 8)
  assert.equal(r.totais.reserva_sem_habilidade_adicional_confirmada, 37)
  assert.equal(r.estados_prova.efeitos_implementados_sem_prova_individual, 0)
  assert.equal(r.estados_prova.pendentes_de_verificacao, 0)
})

test('matriz · cada prova individual exige uma asserção específica do próprio ID', () => {
  for (const record of r.registros.filter(x => x.efeito_comprovado.length)) {
    assert.ok(record.testes.some(t => t.specific_assertion && t.id_tts === record.tts && t.effect_keys?.length))
  }
})

test('matriz · não copia textos integrais nem falas das cartas', () => {
  const serialized = JSON.stringify(r)
  assert.doesNotMatch(serialized, /"(?:aviso|texto|front_text|back_abilities)":/)
  assert.match(serialized, /"habilidades":\[\{"tipo":/)
})

test('matriz · arquivos são gerados em diretório isolado', () => {
  const dir = mkdtempSync(join(tmpdir(), 'arkham-matriz-'))
  try {
    const out = join(dir, 'm.json')
    const md = join(dir, 'm.md')
    gerarArquivos({ ...base, output: out, summary: md })
    const parsed = JSON.parse(readFileSync(out, 'utf8'))
    const report = readFileSync(md, 'utf8')
    assert.equal(parsed.totais.reserva, ids.length)
    assert.match(report, /Matriz de Encobertos \(8 perfis\)/)
    assert.match(report, /Matriz dos 10 Oficiais de Azathoth/)
    assert.match(report, /Matriz da Reserva \(82 perfis\)/)
    assert.match(report, /92300/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
