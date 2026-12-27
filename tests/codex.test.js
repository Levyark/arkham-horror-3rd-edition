import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  avaliarCodice,
  consultarCodice,
  regraCodice,
  grafoCodice,
  externosCodice,
  monstroPerfil,
  todosMonstros,
} from '../server/codex.js'

const vectors = JSON.parse(readFileSync('tools/codex_vectors.json', 'utf8'))

test('Cobertura universal: 165 cartas do códice, 14 grafos e 92 monstros revisados', () => {
  for (let n = 1; n <= 165; n++) {
    const r = regraCodice(n)
    assert.ok(r, `Falta regra #${n}`)
    assert.ok(r.scenario, `Falta cenário em #${n}`)
  }
  assert.equal(regraCodice(166), null)
  const grafos = grafoCodice()
  assert.equal(Object.keys(grafos).length, 14)
  assert.ok(grafoCodice('banquete') === null)
  assert.ok(externosCodice(10).some(e => e.card_ids?.includes(565608)))
  assert.ok(externosCodice('ithaquas_children').some(e => e.card_ids?.includes(62308)))

  const monstros = todosMonstros()
  assert.equal(Object.keys(monstros).length, 92)
  assert.equal(monstroPerfil(952900).horror, 0)
  assert.match(monstroPerfil(952200).presa, /Força/i)
  const loot44 = [
    23700, 23800, 23900, 24000, 24200, 24500, 24800, 24900,
    91100, 91200, 91300, 91400, 91900, 92000, 92100, 92200,
    92400, 92500, 92600, 92700, 92800, 950200, 950700, 950900,
    951100, 951500, 951800, 951900, 952100, 952300, 952400, 952700,
    953000, 953300, 953400, 954100, 954300, 954800, 955000, 955200,
    955300, 955600, 955700, 955800,
  ]
  for (const id of loot44) assert.equal(monstroPerfil(id).espolio, true, `Sem espólio em ${id}`)
})

test('Todos os vetores compartilhados executam com sucesso em server/codex.js', () => {
  for (const v of vectors) {
    const [res, err] = consultarCodice(v.chave, v.mesa)
    if (v.expect_ok) {
      assert.equal(err, null, `${v.id}: erro inesperado ${err}`)
      assert.ok(res && typeof res === 'object', v.id)
    } else {
      assert.equal(res, null, `${v.id}: esperava falha`)
      assert.ok(err, v.id)
    }
  }
  const cha = avaliarCodice('key_and_the_gate', { codice: [2, 153], pistas: 0, perdicao: 5 })
  assert.ok(cha.reacoes[0].passos.some(p => p.tipo === 'aparecer_monstro' && p.espaco === 'Cidade dos Gugs'))
  const ith = avaliarCodice('ithaquas_children', { codice: [61, 102], pistas: 0, perdicao: 10, ithaqua_em_jogo: true, iniciais: 3 })
  assert.equal(ith.epicos[105].vida, 20)
  const tir = avaliarCodice('tyrants_of_ruin', { codice: [61, 64, 65], pistas: 0, perdicao: 4, reliquias_coletivo: 3 })
  assert.equal(tir.escolhas[0].opcoes.length, 2)
})
