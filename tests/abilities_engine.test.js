import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  resumoHabilidades,
  habilidadesCarta,
  habilidadesJanela,
  avisosHabilidades,
  ativarHabilidade,
} from '../server/abilities_engine.js'

const vectors = JSON.parse(readFileSync('tools/abilities_vectors.json', 'utf8'))

test('resumo cobre exatamente as 306 cartas e 3 dupla-face', () => {
  const r = resumoHabilidades()
  assert.equal(r.total_cartas, 306)
  assert.deepEqual(r.por_tipo, {
    investigador: 36,
    'bem inicial': 107,
    especial: 86,
    item: 39,
    'feitiço': 18,
    aliado: 20,
  })
  assert.deepEqual(r.dupla_face, [707100, 710100, 993100])
  assert.ok(r.total_habilidades >= 370)
  assert.ok(r.total_janelas >= 60)
})

test('consultas por carta e janela retornam cópias imutáveis', () => {
  const [pe, err] = habilidadesCarta(565006)
  assert.equal(err, null)
  assert.equal(pe.nome, 'Pé de Coelho')
  assert.equal(pe.detalhes.length, 1)
  assert.deepEqual(pe.detalhes[0].janelas, ['apos_rolar_dados', 'ao_falhar_teste'])
  pe.nome = 'ALTERADO'
  assert.equal(habilidadesCarta(565006)[0].nome, 'Pé de Coelho')

  const naFalha = habilidadesJanela('ao_falhar_teste')
  assert.ok(naFalha.some(h => h.id === '565006:rerrolar_um_dado'))
  assert.ok(habilidadesCarta(707100)[0].detalhes.some(h => h.lado === 'Back'))
  assert.ok(habilidadesCarta(710100)[0].detalhes.some(h => h.lado === 'Back'))
  assert.ok(habilidadesCarta(993100)[0].detalhes.some(h => h.lado === 'Back'))
  assert.equal(habilidadesCarta(999999)[0], null)
})

test('vetores compartilhados de avisos e ativação', () => {
  for (const v of vectors) {
    if (v.modo === 'avisos') {
      const [res, err] = avisosHabilidades(v.contexto)
      assert.equal(err === null, v.expect_ok, v.id)
      if (v.expect_ok && v.expect_disponiveis) {
        assert.deepEqual(res.disponiveis.map(x => x.id), v.expect_disponiveis, v.id)
      }
    } else {
      const [res, err] = ativarHabilidade(v.habilidade_id, v.contexto)
      assert.equal(err === null, v.expect_ok, v.id)
      if (v.expect_ok) {
        assert.equal(res.ok, v.expect_ativar_ok, v.id)
      }
    }
  }
})
