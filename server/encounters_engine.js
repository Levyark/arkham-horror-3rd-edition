// Motor universal anti-spoiler do Bloco 2 (696 cartas / 2.088 seções).
// Espelho 100% simétrico de tools/encontros.lua (Regra 443.10).
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_DIR = process.env.AH_BASE_DIR ? resolve(ROOT, process.env.AH_BASE_DIR) : resolve(ROOT, 'private/biblioteca')
const BUNDLE = JSON.parse(
  readFileSync(resolve(BASE_DIR, 'encontros.json'), 'utf8')
)

const copia = (v) => (v === undefined ? undefined : structuredClone(v))

const encLower = (s) => String(s).trim().toLowerCase()

const RUAS = {
  residencial: 'Residencial',
  'com ponte': 'Ponte',
  ponte: 'Ponte',
  arborizada: 'Arborizada',
}

function encNormalizarRua(espaco) {
  const trimmed = String(espaco).trim()
  const lo = encLower(trimmed)
  const m1 = /^rua (.+) \d+$/.exec(lo)
  const m2 = /^rua (.+)$/.exec(lo)
  const tipo = m1 ? m1[1] : m2 ? m2[1] : null
  if (tipo && RUAS[tipo]) return RUAS[tipo]
  if (RUAS[lo]) return RUAS[lo]
  return trimmed
}

function encBuscarMapa(espaco) {
  if (typeof espaco !== 'string') return [null, null]
  const norm = encNormalizarRua(espaco)
  const alvo = encLower(norm)
  const mapa = BUNDLE.mapa_baralhos
  for (const grupo of [
    mapa.espacos_vizinhanca,
    mapa.espacos_misterio,
    mapa.ruas,
    mapa.rotas_viagem,
    mapa.umbrais,
  ]) {
    for (const [chave, info] of Object.entries(grupo)) {
      if (encLower(chave) === alvo) return [chave, info]
    }
  }
  return [null, null]
}

const isIntNonNeg = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0

function stripTexts(sec) {
  const c = copia(sec)
  delete c.texto_seguro
  delete c.texto_integral
  return c
}

function stripCardTexts(carta) {
  const c = copia(carta)
  c.secoes = c.secoes.map((sec) => {
    delete sec.texto_seguro
    delete sec.texto_integral
    return sec
  })
  return c
}

function escalarPassos(passos, sucessos) {
  const out = []
  for (const st of passos || []) {
    const c = copia(st)
    if (c.por_sucesso) {
      if (sucessos <= 0) continue
      c.quantidade = (c.quantidade ?? 1) * sucessos
      delete c.por_sucesso
    }
    out.push(c)
  }
  return out
}

function selecionarSecao(carta, ctx) {
  const modo = carta.modo
  if (modo === 'espaço') {
    if (typeof ctx.espaco !== 'string') return [null, 'Espaço incorreto']
    const alvo = encLower(encNormalizarRua(ctx.espaco))
    for (const sec of carta.secoes) {
      if (encLower(sec.rotulo) === alvo) return [sec, null]
    }
    return [null, 'Espaço incorreto']
  }
  if (modo === 'escolha') {
    if (typeof ctx.espaco !== 'string') return [null, 'Espaço incorreto']
    if (encLower(ctx.espaco) !== encLower(carta.secoes[0].rotulo)) {
      return [null, 'Espaço incorreto']
    }
    if (ctx.escolha === undefined || ctx.escolha === null) return [carta.secoes[0], null]
    if (ctx.escolha === 2 || ctx.escolha === 3) return [carta.secoes[ctx.escolha - 1], null]
    return [null, 'Opção de escolha inválida']
  }
  const q = ctx.quantidade
  if (!isIntNonNeg(q)) return [null, `Informe a quantidade de ${modo}`]
  for (const sec of carta.secoes) {
    if (q >= sec.minimo && (sec.maximo === undefined || q <= sec.maximo)) {
      return [sec, null]
    }
  }
  return [null, 'Quantidade fora das faixas impressas']
}

function resultadoTeste(ctx) {
  let passou = null
  let sucessos = null
  if (ctx.sucessos !== undefined && ctx.sucessos !== null) {
    if (!isIntNonNeg(ctx.sucessos)) return [null, null, 'Quantidade de sucessos inválida']
    sucessos = ctx.sucessos
  }
  if (ctx.passou !== undefined && ctx.passou !== null) {
    if (typeof ctx.passou !== 'boolean') return [null, null, 'Campo passou deve ser booleano']
    passou = ctx.passou
  } else if (sucessos !== null) {
    passou = sucessos >= 1
  }
  if (passou === null) {
    return [null, null, 'Informe o resultado do teste (passou ou sucessos)']
  }
  return [passou, sucessos, null]
}

export function resumoEncontros() {
  return copia(BUNDLE.resumo)
}

export function detectarBaralhoEncontro(espaco, contexto = {}) {
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  const [chave, info] = encBuscarMapa(espaco)
  if (!info) return [null, 'Espaço desconhecido']
  const res = {
    espaco: chave,
    tipo_espaco: info.tipo_espaco,
  }
  if (ctx.engajado_monstro === true) {
    res.pode_ter_encontro = false
    res.bloqueio = 'engajado_a_monstro'
    return [res, null]
  }
  res.pode_ter_encontro = true
  const ehLocal = info.tipo_espaco === 'vizinhanca' || info.tipo_espaco === 'misterio'
  if (ehLocal && (ctx.cartas_terror_anexadas ?? 0) > 0 && !ctx.ja_resolveu_terror_rodada) {
    res.encontro_obrigatorio_antes = {
      baralho: 'terror',
      modo: 'terror na vizinhança',
      quantidade: ctx.terrores_na_vizinhanca ?? 0,
      maximo_por_rodada: 1,
    }
  }
  if (ehLocal && ctx.tem_anomalia === true) {
    res.baralho_principal = {
      baralho: 'anomalia',
      modo: 'perdição no espaço',
      quantidade: ctx.perdicao_no_espaco ?? 0,
    }
  } else {
    res.baralho_principal = {
      baralho: info.baralho,
      modo: info.modo,
      rotulo: info.rotulo,
      pode_ser_evento: Boolean(ehLocal && (ctx.pistas_na_vizinhanca ?? 0) > 0),
    }
  }
  if (Array.isArray(ctx.habilidades_encontro) && ctx.habilidades_encontro.length > 0) {
    res.habilidades_alternativas = copia(ctx.habilidades_encontro)
  }
  return [res, null]
}

export function abrirEncontro(tts, contexto = {}) {
  const carta = BUNDLE.cartas[String(Number(tts))]
  if (!carta) return [null, 'Carta de encontro desconhecida']
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  const [sec, err] = selecionarSecao(carta, ctx)
  if (!sec) return [null, err]
  const inter = sec.abertura.interacao
  const avisos = []
  if (sec.menciona_sanford) avisos.push('sanford_presente')
  if (sec.abertura.desfecho_oculto) avisos.push('desfecho_oculto')

  if (inter.tipo === 'escolha_interna' && ctx.opcao !== undefined && ctx.opcao !== null) {
    const opInfo = (inter.opcoes || []).find((o) => o.id === ctx.opcao)
    if (!opInfo) return [null, 'Opção interna inválida']
    const opDesc = sec.desfechos?.opcoes?.[ctx.opcao]
    const out = {
      tts: carta.tts,
      tipo: carta.tipo,
      titulo: carta.titulo,
      deck: carta.deck,
      modo: carta.modo,
      indice: sec.indice,
      rotulo: sec.rotulo,
      opcao: ctx.opcao,
      desfecho_oculto: true,
      passos_iniciais: [],
      retorno_carta: carta.retorno_carta,
      avisos,
    }
    if (sec.menciona_sanford) out.menciona_sanford = true
    if (opDesc?.teste) {
      out.estagio = 'aguardando_teste'
      out.interacao = {
        tipo: 'teste',
        habilidade: opDesc.teste.habilidade,
        modificador: opDesc.teste.modificador ?? 0,
      }
    } else {
      out.estagio = 'pronto_para_confirmar'
      out.interacao = {
        tipo: 'confirmar_opcao',
        opcao: ctx.opcao,
        rotulo: opInfo.rotulo,
      }
    }
    return [out, null]
  }

  let estagio = 'aguardando_decisao'
  if (inter.tipo === 'nenhuma') estagio = 'imediato'
  else if (inter.tipo === 'escolha_opcoes' || inter.tipo === 'escolha_interna') {
    estagio = 'aguardando_escolha'
  } else if (inter.tipo === 'teste') estagio = 'aguardando_teste'

  const out = {
    tts: carta.tts,
    tipo: carta.tipo,
    titulo: carta.titulo,
    deck: carta.deck,
    modo: carta.modo,
    indice: sec.indice,
    rotulo: sec.rotulo,
    estagio,
    desfecho_oculto: Boolean(sec.abertura.desfecho_oculto),
    passos_iniciais: copia(sec.abertura.passos_iniciais),
    interacao: copia(inter),
    retorno_carta: carta.retorno_carta,
    avisos,
  }
  if (sec.menciona_sanford) out.menciona_sanford = true
  return [out, null]
}

export function resolverEncontro(tts, contexto = {}) {
  const carta = BUNDLE.cartas[String(Number(tts))]
  if (!carta) return [null, 'Carta de encontro desconhecida']
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  if (carta.modo === 'escolha' && (ctx.escolha === undefined || ctx.escolha === null)) {
    return [null, 'Informe a opção escolhida (escolha: 2 ou 3)']
  }
  const [sec, err] = selecionarSecao(carta, ctx)
  if (!sec) return [null, err]
  const inter = sec.abertura.interacao
  const desf = sec.desfechos
  const out = {
    tts: carta.tts,
    indice: sec.indice,
    rotulo: sec.rotulo,
    modo: carta.modo,
    concluido: true,
    sempre_depois: copia(desf.sempre_depois || []),
    retorno_carta: carta.retorno_carta,
  }
  if (sec.menciona_sanford) out.menciona_sanford = true

  if (inter.tipo === 'nenhuma') {
    out.ramo = 'imediato'
    out.passos = copia(desf.imediato || sec.abertura.passos_iniciais)
    return [out, null]
  }
  if (inter.tipo === 'teste') {
    const [passou, sucessos, terr] = resultadoTeste(ctx)
    if (terr) return [null, terr]
    out.passou = passou
    if (sucessos !== null) out.sucessos = sucessos
    if (passou) {
      out.ramo = 'sucesso'
      const basePassos = desf.sucesso || []
      out.passos =
        inter.por_sucesso && sucessos !== null
          ? escalarPassos(basePassos, sucessos)
          : copia(basePassos)
    } else {
      out.ramo = 'falha'
      out.passos = copia(desf.falha || [])
    }
    return [out, null]
  }
  if (inter.tipo === 'custo_opcional') {
    if (typeof ctx.pagou !== 'boolean') {
      return [null, 'Informe se pagou o custo (pagou: true ou false)']
    }
    out.pagou = ctx.pagou
    if (ctx.pagou) {
      out.ramo = 'pagou'
      out.passos = copia(desf.se_pagar || [])
    } else {
      out.ramo = 'recusou'
      out.passos = copia(desf.se_recusar || [])
    }
    return [out, null]
  }
  if (inter.tipo === 'alternativa_teste_ou_custo') {
    let modoRes = ctx.modo_resolucao
    if (modoRes === undefined || modoRes === null) {
      if (ctx.pagou === true) modoRes = 'custo'
      else if (ctx.passou !== undefined || ctx.sucessos !== undefined) modoRes = 'teste'
      else return [null, "Informe modo_resolucao ('custo' ou 'teste')"]
    }
    if (modoRes === 'custo') {
      out.ramo = 'custo'
      out.pagou = true
      out.passos = copia(desf.se_pagar || [])
      return [out, null]
    }
    if (modoRes === 'teste') {
      const [passou, sucessos, terr] = resultadoTeste(ctx)
      if (terr) return [null, terr]
      out.passou = passou
      if (sucessos !== null) out.sucessos = sucessos
      if (passou) {
        out.ramo = 'teste_sucesso'
        out.passos = copia(desf.sucesso || [])
      } else {
        out.ramo = 'teste_falha'
        out.passos = copia(desf.falha || [])
      }
      return [out, null]
    }
    return [null, 'modo_resolucao inválido']
  }
  if (inter.tipo === 'escolha_interna') {
    if (typeof ctx.opcao !== 'string') {
      return [null, 'Informe a opção interna escolhida (opcao)']
    }
    const opDesc = desf.opcoes?.[ctx.opcao]
    if (!opDesc) return [null, 'Opção interna inválida']
    out.opcao = ctx.opcao
    if (opDesc.teste) {
      const [passou, sucessos, terr] = resultadoTeste(ctx)
      if (terr) return [null, terr]
      out.passou = passou
      if (sucessos !== null) out.sucessos = sucessos
      if (passou) {
        out.ramo = `opcao_${ctx.opcao}_sucesso`
        out.passos = copia(opDesc.sucesso || [])
      } else {
        out.ramo = `opcao_${ctx.opcao}_falha`
        out.passos = copia(opDesc.falha || [])
      }
    } else {
      out.ramo = `opcao_${ctx.opcao}`
      out.passos = copia(opDesc.passos || [])
    }
    return [out, null]
  }
  return [null, 'Tipo de interação não resolvível']
}

export function encontroBot(tts, contexto = null) {
  const carta = BUNDLE.cartas[String(Number(tts))]
  if (!carta) return [null, 'Carta de encontro desconhecida']
  const ctx = contexto && typeof contexto === 'object' ? contexto : null
  if (!ctx || (ctx.espaco === undefined && ctx.quantidade === undefined && ctx.indice === undefined)) {
    return [stripCardTexts(carta), null]
  }
  let sec = null
  let err = null
  if (ctx.indice !== undefined && ctx.indice !== null) {
    if (typeof ctx.indice === 'number' && Number.isInteger(ctx.indice) && carta.secoes[ctx.indice - 1]) {
      sec = carta.secoes[ctx.indice - 1]
    } else {
      return [null, 'Índice de seção inválido']
    }
  } else {
    ;[sec, err] = selecionarSecao(carta, ctx)
    if (!sec) return [null, err]
  }
  return [
    {
      tts: carta.tts,
      tipo: carta.tipo,
      titulo: carta.titulo,
      deck: carta.deck,
      modo: carta.modo,
      retorno_carta: carta.retorno_carta,
      secao: stripTexts(sec),
    },
    null,
  ]
}

// Auxiliar JS exclusivo para narração anti-spoiler (não exposto na paridade Lua↔JS).
export function narracaoEncontro(tts, contexto = {}) {
  const carta = BUNDLE.cartas[String(Number(tts))]
  if (!carta) return [null, 'Carta de encontro desconhecida']
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  const [sec, err] = selecionarSecao(carta, ctx)
  if (!sec) return [null, err]
  if (ctx.confirmado === true) {
    return [{ estagio: 'confirmado', texto: sec.texto_integral }, null]
  }
  return [{ estagio: 'abertura_segura', texto: sec.texto_seguro }, null]
}
