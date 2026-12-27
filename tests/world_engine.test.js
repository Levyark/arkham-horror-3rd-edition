import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  resumoMundo,
  perfilMonstro,
  avaliarMonstro,
  regraCondicao,
  avaliarCondicao,
  regraManchete,
  avaliarManchete,
  preparoCenario,
  instaveisCenario,
  acertoCenario,
} from '../server/world_engine.js'

const vectors = JSON.parse(readFileSync('tools/world_vectors.json', 'utf8'))

test('resumo do Bloco 1 cobre exatamente 185 cartas (92 monstros, 22 condições, 47 manchetes, 13 cenários / 24 fichas)', () => {
  const r = resumoMundo()
  assert.deepEqual(r, {
    total_cartas: 185,
    monstros: 92,
    condicoes: 22,
    condicoes_ocultas: 20,
    manchetes: 47,
    rumores: 7,
    cenarios: 13,
    fichas_cenario: 24,
  })
})

test('consultas de monstros, condições, manchetes e cenários são imutáveis', () => {
  const [m, merr] = perfilMonstro(952900)
  assert.equal(merr, null)
  assert.equal(m.dano, 1)
  assert.equal(m.horror, 0)
  assert.equal(m.espolio, false)
  m.dano = 99
  assert.equal(perfilMonstro(952900)[0].dano, 1)

  const [c, cerr] = regraCondicao(589801)
  assert.equal(cerr, null)
  assert.equal(c.lado_inicial, 'Back')
  assert.equal(c.oculta, true)

  const [h, herr] = regraManchete(589910)
  assert.equal(herr, null)
  assert.equal(h.rumor, true)

  const [p, perr] = preparoCenario('tyrants_of_ruin')
  assert.equal(perr, null)
  assert.equal(p.inicio, 'Hospedaria Gilman')
})

test('todos os vetores compartilhados do Bloco 1 executam corretamente em server/world_engine.js', () => {
  for (const v of vectors) {
    let err
    if (v.modo === 'monstro') [, err] = avaliarMonstro(v.tts, v.contexto)
    else if (v.modo === 'condicao') [, err] = avaliarCondicao(v.tts, v.contexto)
    else if (v.modo === 'manchete') [, err] = avaliarManchete(v.tts, v.contexto)
    else if (v.modo === 'preparo') [, err] = preparoCenario(v.chave)
    else if (v.modo === 'instaveis') [, err] = instaveisCenario(v.chave, v.descarte)
    else if (v.modo === 'acerto') [, err] = acertoCenario(v.chave, v.mesa)
    assert.equal(err === null, v.expect_ok, `${v.id}: ${err}`)
  }
})
