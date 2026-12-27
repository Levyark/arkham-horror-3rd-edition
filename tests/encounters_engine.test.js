import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  resumoEncontros,
  detectarBaralhoEncontro,
  abrirEncontro,
  resolverEncontro,
  encontroBot,
  narracaoEncontro,
} from '../server/encounters_engine.js'

const BUNDLE = JSON.parse(
  readFileSync(new URL('../private/biblioteca/encontros.json', import.meta.url), 'utf8')
)
const VECTORS = JSON.parse(
  readFileSync(new URL('../tools/encounters_vectors.json', import.meta.url), 'utf8')
)

const FORBIDDEN_OPEN_KEYS = new Set([
  'desfechos',
  'sucesso',
  'falha',
  'se_pagar',
  'se_recusar',
  'sempre_depois',
])

function assertNoForbiddenKeys(obj, path = 'root') {
  if (!obj || typeof obj !== 'object') return
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => assertNoForbiddenKeys(v, `${path}[${i}]`))
    return
  }
  for (const [k, v] of Object.entries(obj)) {
    assert.equal(FORBIDDEN_OPEN_KEYS.has(k), false, `Chave proibida "${k}" vazada em ${path}`)
    assertNoForbiddenKeys(v, `${path}.${k}`)
  }
}

test('resumoEncontros cobre 696 cartas e 2.088 seções do Bloco 2', () => {
  const r = resumoEncontros()
  assert.equal(r.total_cartas, 696)
  assert.equal(r.total_secoes, 2088)
  assert.deepEqual(r.por_tipo, { terror: 24, anomalia: 74, encontro: 270, evento: 328 })
  assert.deepEqual(r.por_modo, {
    espaço: 562,
    escolha: 36,
    'perdição no espaço': 74,
    'terror na vizinhança': 24,
  })
  assert.equal(r.secoes_sanford, 7)
})

test('todos os vetores compartilhados em encounters_vectors.json respeitam expect_ok e domínio', () => {
  assert.ok(VECTORS.length >= 95)
  for (const v of VECTORS) {
    let res, err
    if (v.modo === 'resumo') {
      res = resumoEncontros()
      err = null
    } else if (v.modo === 'detectar_baralho') {
      ;[res, err] = detectarBaralhoEncontro(v.espaco, v.contexto)
    } else if (v.modo === 'abrir_encontro') {
      ;[res, err] = abrirEncontro(v.tts, v.contexto)
    } else if (v.modo === 'resolver_encontro') {
      ;[res, err] = resolverEncontro(v.tts, v.contexto)
    } else if (v.modo === 'encontro_bot') {
      ;[res, err] = encontroBot(v.tts, v.contexto)
    } else {
      assert.fail(`Modo desconhecido: ${v.modo}`)
    }
    assert.equal(err === null, v.expect_ok, `Vetor ${v.id}: err=${err}`)
    if (v.expect_ok && v.modo === 'abrir_encontro') {
      assertNoForbiddenKeys(res, v.id)
    }
  }
})

test('varredura exaustiva anti-spoiler em todas as 696 cartas / 2.088 seções', () => {
  let aberturas = 0
  let testesResolvidos = 0
  for (const carta of Object.values(BUNDLE.cartas)) {
    for (const sec of carta.secoes) {
      let ctx
      if (carta.modo === 'espaço') {
        ctx = { espaco: sec.rotulo }
      } else if (carta.modo === 'escolha') {
        ctx =
          sec.indice === 1
            ? { espaco: carta.secoes[0].rotulo }
            : { espaco: carta.secoes[0].rotulo, escolha: sec.indice }
      } else {
        ctx = { quantidade: sec.minimo }
      }
      const [opened, errOpen] = abrirEncontro(carta.tts, ctx)
      assert.equal(errOpen, null, `${carta.tts} p${sec.indice}: ${errOpen}`)
      assertNoForbiddenKeys(opened, `${carta.tts} p${sec.indice}`)
      assert.equal('texto_integral' in opened, false)
      assert.equal('texto_seguro' in opened, false)
      aberturas++

      const [narr, errNarr] = narracaoEncontro(carta.tts, ctx)
      assert.equal(errNarr, null)
      assert.equal(narr.estagio, 'abertura_segura')
      const it = sec.abertura.interacao.tipo
      if (it === 'teste' || it === 'alternativa_teste_ou_custo') {
        assert.equal(
          /(?:^|[.!?"]\s*)se,?\s+(?:você\s+)?(?:passar|falhar)\b/i.test(narr.texto),
          false,
          `Vazamento em narracaoEncontro ${carta.tts} p${sec.indice}: ${narr.texto}`
        )
      }
      if (it === 'custo_opcional') {
        assert.equal(
          /;\s*se\s+(?:você\s+)?(?:o\s+fizer|fizer\s+isso)\b|\bem\s+qualquer\s+um\s+dos\s+casos\b/i.test(
            narr.texto
          ),
          false,
          `Vazamento opcional em narracaoEncontro ${carta.tts} p${sec.indice}: ${narr.texto}`
        )
      }
      if (it === 'teste') {
        const [rPass, ePass] = resolverEncontro(carta.tts, { ...ctx, passou: true })
        const [rFail, eFail] = resolverEncontro(carta.tts, { ...ctx, passou: false })
        assert.equal(ePass, null)
        assert.equal(eFail, null)
        assert.equal(rPass.ramo, 'sucesso')
        assert.equal(rFail.ramo, 'falha')
        assert.equal('falha' in rPass, false)
        assert.equal('sucesso' in rFail, false)
        testesResolvidos++
      }
    }
  }
  assert.equal(aberturas, 2088)
  assert.ok(testesResolvidos >= 1200)
})

test('regras específicas de domínio: concentrar, por_sucesso, Sanford, escolha e retorno', () => {
  const [botica] = abrirEncontro(35200, { espaco: 'A Vedra Botica de Magia' })
  assert.equal(botica.interacao.tipo, 'custo_opcional')
  assert.equal(botica.passos_iniciais[0].tipo, 'concentrar')
  assert.equal(botica.passos_iniciais[0].habilidade, 'Conhecimento')

  const [docas0] = resolverEncontro(961300, { espaco: 'Docas do Rio', sucessos: 0 })
  const [docas3] = resolverEncontro(961300, { espaco: 'Docas do Rio', sucessos: 3 })
  assert.equal(docas0.ramo, 'falha')
  assert.equal(docas3.ramo, 'sucesso')
  assert.equal(docas3.passos[0].quantidade, 3)
  assert.equal(docas3.sempre_depois[0].nome, 'Estivador')

  const [san] = abrirEncontro(40316, { espaco: 'A Vedra Botica de Magia' })
  assert.equal(san.menciona_sanford, true)
  assert.equal(san.retorno_carta, 'descarte_eventos')

  const [evtChoice] = abrirEncontro(102800, { espaco: 'A Inominável' })
  assert.equal(evtChoice.estagio, 'aguardando_escolha')
  assert.equal(evtChoice.interacao.opcoes.length, 2)
  assert.equal(evtChoice.retorno_carta, 'descarte_eventos')

  const [b] = encontroBot(968500)
  b.titulo = 'ALTERADO'
  assert.equal(encontroBot(968500)[0].titulo, 'Fartura Frenética')
})
