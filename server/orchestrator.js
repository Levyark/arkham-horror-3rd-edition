// Orquestrador Universal de Fluxo (Fase 1): cola os 4 motores universais
// (codex, abilities_engine, world_engine, encounters_engine) em 2 modos: "manual" e "automatico".
// Espelho 100% simétrico de tools/orquestrador.lua.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

import { consultarCodice } from './codex.js'
import { avisosHabilidades, ativarHabilidade } from './abilities_engine.js'
import {
  avaliarMonstro,
  avaliarCondicao,
  avaliarManchete,
  preparoCenario,
  instaveisCenario,
  acertoCenario,
} from './world_engine.js'
import {
  detectarBaralhoEncontro,
  abrirEncontro,
  resolverEncontro,
} from './encounters_engine.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_DIR = process.env.AH_BASE_DIR ? resolve(ROOT, process.env.AH_BASE_DIR) : resolve(ROOT, 'private/biblioteca')
const BUNDLE = JSON.parse(readFileSync(resolve(BASE_DIR, 'orquestrador.json'), 'utf8'))
const BOOK = JSON.parse(readFileSync(resolve(BASE_DIR, 'biblioteca.json'), 'utf8'))
const HABILIDADES = JSON.parse(readFileSync(resolve(BASE_DIR, 'habilidades.json'), 'utf8'))
const ENCOUNTERS_SUMMARY = JSON.parse(readFileSync(resolve(BASE_DIR, 'encontros.json'), 'utf8')).resumo
const PROJECAO_ACERVO_VERSAO = Number(
  BUNDLE.projecao_acervo_versao || (BUNDLE.resumo && BUNDLE.resumo.projecao_acervo_versao) || 0
)
const PROJECAO_MANIPULACAO_VERSAO = Number(
  BUNDLE.projecao_manipulacao_versao || (BUNDLE.resumo && BUNDLE.resumo.projecao_manipulacao_versao) || 0
)

export function metadadosBase() {
  return {
    base_dir: BASE_DIR,
    origem: BOOK.sha256,
    versao_orquestrador: BUNDLE.versao,
    projecao_acervo_versao: PROJECAO_ACERVO_VERSAO,
    projecao_manipulacao_versao: PROJECAO_MANIPULACAO_VERSAO,
  }
}
const ARQUIVO = {}
for (const c of Object.values(BOOK.cards)) {
  if (c && c.number !== undefined && c.tts !== undefined) ARQUIVO[Number(c.number)] = Number(c.tts)
}

const CENARIOS = {}
for (const s of Object.values(BOOK.scenarios)) {
  CENARIOS[s.lua] = {
    nome: s.name,
    inicio: s.space,
    codice: s.codex,
  }
}

const FASE_PROXIMA = {
  acoes: 'monstros',
  monstros: 'encontros',
  encontros: 'mito',
  mito: 'acoes',
}

const FASE_JANELA = {
  acoes: 'inicio_turno',
  monstros: 'ao_ativar_monstro',
  encontros: 'fase_encontros',
  mito: 'ao_comprar_mito',
}

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const sortStr = (a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)

function sortUniqueNums(lista) {
  const seen = new Set()
  const out = []
  for (const v of lista) {
    if (typeof v === 'number' && !seen.has(v)) {
      seen.add(v)
      out.push(v)
    }
  }
  out.sort((a, b) => a - b)
  return out
}

function mergeEvento(baseEv, extra) {
  const ev = baseEv && typeof baseEv === 'object' ? clone(baseEv) : {}
  if (extra && typeof extra === 'object') {
    for (const [k, v] of Object.entries(extra)) {
      if (ev[k] === undefined || ev[k] === null) ev[k] = clone(v)
    }
  }
  return ev
}

function executarGatilhos(contexto) {
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  const baseEv = ctx.evento && typeof ctx.evento === 'object' ? clone(ctx.evento) : {}
  if ((baseEv.janela === undefined || baseEv.janela === null) && typeof ctx.janela === 'string') {
    baseEv.janela = ctx.janela
  }
  if (typeof baseEv.janela !== 'string') {
    return [null, 'Informe o evento e a janela']
  }
  const janela = baseEv.janela
  let alvos = []
  if (Array.isArray(ctx.investigadores)) {
    alvos = ctx.investigadores.slice()
  } else if (ctx.investigador !== undefined || Array.isArray(ctx.cartas)) {
    alvos = [ctx]
  }
  alvos.sort((a, b) => sortStr(a.id ?? 'atual', b.id ?? 'atual'))

  const porInv = []
  const destaquesRaw = []
  let totalAvisos = 0
  for (const inv of alvos) {
    const invCtx = {
      investigador: inv.investigador,
      cartas: clone(inv.cartas || []),
      recursos: clone(inv.recursos || {}),
      estado: clone(inv.estado || {}),
      usos: clone(inv.usos || {}),
      evento: mergeEvento(inv.evento, baseEv),
    }
    if (ctx.incluir_indisponiveis === true) invCtx.incluir_indisponiveis = true
    const [av, err] = avisosHabilidades(invCtx)
    if (err) return [null, err]
    const disp = av.disponiveis || []
    totalAvisos += disp.length
    for (const h of disp) destaquesRaw.push(h.tts)
    const entry = {
      id: String(inv.id ?? 'atual'),
      total_avaliadas: av.total_avaliadas,
      disponiveis: disp,
    }
    if (av.indisponiveis !== undefined) entry.indisponiveis = av.indisponiveis
    porInv.push(entry)
  }
  const destaques = sortUniqueNums(destaquesRaw)
  return [
    {
      janela,
      total_avisos: totalAvisos,
      total_destaques: destaques.length,
      pausar_para_decisao: totalAvisos > 0,
      por_investigador: porInv,
      destaques_cartas: destaques,
    },
    null,
  ]
}

function grafoNormalizado(chave, opcoes) {
  if (opcoes && typeof opcoes === 'object' && opcoes.grafo && typeof opcoes.grafo === 'object') {
    const g = {}
    for (const [no, vizs] of Object.entries(opcoes.grafo)) {
      g[no] = vizs.slice().sort(sortStr)
    }
    return [g, null]
  }
  const sc = BUNDLE.grafos_cenarios[chave]
  if (!sc) return [null, 'Cenário desconhecido']
  return [sc.adjacencias, null]
}

export function resumoOrquestrador() {
  return clone(BUNDLE.resumo)
}

export function configModoJogo(modo) {
  const cfg = BUNDLE.modos[modo]
  if (!cfg) return [null, 'Modo de jogo desconhecido']
  return [clone(cfg), null]
}

export function iniciarPartida(chave, opcoes = {}) {
  const c = CENARIOS[chave]
  if (!c) return [null, 'Cenário desconhecido']
  const opts = opcoes && typeof opcoes === 'object' ? opcoes : {}
  const modo = opts.modo !== undefined && opts.modo !== null ? opts.modo : 'manual'
  const mcfg = BUNDLE.modos[modo]
  if (!mcfg) return [null, 'Modo de jogo desconhecido']
  const [prep, perr] = preparoCenario(chave)
  if (perr) return [null, perr]
  const [inst, ierr] = instaveisCenario(chave)
  if (ierr) return [null, ierr]
  return [
    {
      cenario: chave,
      nome_cenario: c.nome,
      modo,
      rodada: 1,
      fase: 'acoes',
      espaco_inicial: c.inicio,
      instaveis: inst,
      codice_ativo: clone(c.codice),
      automacao: clone(mcfg.automacao),
      preparo: prep,
    },
    null,
  ]
}

export function avancarFase(estado) {
  if (!estado || typeof estado !== 'object') return [null, 'Estado inválido']
  const faseAtual = estado.fase
  const proxima = FASE_PROXIMA[faseAtual]
  if (!proxima) return [null, 'Fase desconhecida']
  const modo = estado.modo !== undefined && estado.modo !== null ? estado.modo : 'manual'
  const mcfg = BUNDLE.modos[modo]
  if (!mcfg) return [null, 'Modo de jogo desconhecido']
  const rodadaAtual = typeof estado.rodada === 'number' && estado.rodada >= 1 ? estado.rodada : 1
  const virouRodada = faseAtual === 'mito'
  const novaRodada = virouRodada ? rodadaAtual + 1 : rodadaAtual
  const janela = FASE_JANELA[proxima]
  let porInv = []
  let destaques = []
  if (mcfg.automacao.gatilhos_habilidades) {
    const [gat, err] = executarGatilhos({
      janela,
      investigadores: estado.investigadores || [],
    })
    if (err) return [null, err]
    porInv = gat.por_investigador
    destaques = gat.destaques_cartas
  }
  return [
    {
      fase_anterior: faseAtual,
      fase: proxima,
      rodada: novaRodada,
      virou_rodada: virouRodada,
      reset_usos_rodada: virouRodada,
      reset_terror_rodada: virouRodada,
      modo,
      execucao_fase: modo,
      janela_entrada: janela,
      avisos_por_investigador: porInv,
      destaques_cartas: destaques,
    },
    null,
  ]
}

export function consultarGatilhos(contexto) {
  return executarGatilhos(contexto)
}

export function resolverGatilho(abilityId, contexto) {
  const [r, err] = ativarHabilidade(abilityId, contexto)
  if (err) return [null, err]
  const out = {
    ok: r.ok === true,
    ability_id: r.id,
    efeitos: clone(r.efeitos || []),
    custos: clone(r.custos_aplicados || []),
    motivos: clone(r.motivos || []),
  }
  if (r.tts !== undefined && r.tts !== null) out.tts = r.tts
  if (r.registrar_uso !== undefined && r.registrar_uso !== null) {
    out.registrar_uso = clone(r.registrar_uso)
  }
  return [out, null]
}

export function rotaMaisCurta(chave, origem, destinos, opcoes = {}) {
  const [grafo, gerr] = grafoNormalizado(chave, opcoes)
  if (gerr) return [null, gerr]
  if (typeof origem !== 'string' || !Object.hasOwn(grafo, origem)) {
    return [null, 'Espaço de origem desconhecido']
  }
  const destList = typeof destinos === 'string' ? [destinos] : Array.isArray(destinos) ? destinos : []
  if (destList.length === 0) return [null, 'Informe pelo menos um destino']
  const destSet = new Set(destList)

  const dist = new Map([[origem, 0]])
  const prev = new Map()
  const fila = [origem]
  let head = 0
  while (head < fila.length) {
    const u = fila[head++]
    for (const v of grafo[u] || []) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1)
        prev.set(v, u)
        fila.push(v)
      }
    }
  }

  let melhor = null
  let empatados = []
  for (const d of destSet) {
    if (dist.has(d)) {
      const dd = dist.get(d)
      if (melhor === null || dd < melhor) {
        melhor = dd
        empatados = [d]
      } else if (dd === melhor) {
        empatados.push(d)
      }
    }
  }
  if (melhor === null) {
    return [
      {
        alcancavel: false,
        origem,
        destinos_empatados: [],
        empate: false,
        caminho: [],
      },
      null,
    ]
  }
  empatados.sort(sortStr)
  const escolhido = empatados[0]
  const rev = []
  let cur = escolhido
  while (cur !== undefined) {
    rev.push(cur)
    cur = prev.get(cur)
  }
  const caminho = rev.reverse()
  const proximo = caminho[1] ?? origem
  const opts = opcoes && typeof opcoes === 'object' ? opcoes : {}
  let espacoFinal = escolhido
  if (typeof opts.passos === 'number' && Number.isInteger(opts.passos) && opts.passos >= 0) {
    espacoFinal = caminho[Math.min(caminho.length - 1, opts.passos)]
  }
  return [
    {
      alcancavel: true,
      origem,
      destino_escolhido: escolhido,
      distancia: melhor,
      destinos_empatados: empatados,
      empate: empatados.length > 1,
      caminho,
      proximo_espaco: proximo,
      espaco_final: espacoFinal,
    },
    null,
  ]
}

export function planejarFaseMonstros(estado) {
  if (!estado || typeof estado !== 'object') return [null, 'Estado inválido']
  const chave = estado.cenario
  const sc = CENARIOS[chave]
  if (!sc) return [null, 'Cenário desconhecido']
  const modo = estado.modo !== undefined && estado.modo !== null ? estado.modo : 'manual'
  if (!BUNDLE.modos[modo]) return [null, 'Modo de jogo desconhecido']

  const invs = Array.isArray(estado.investigadores) ? estado.investigadores : []
  if (modo === 'manual') {
    return [
      {
        cenario: chave,
        modo: 'manual',
        execucao: 'manual',
        acoes_monstros: [],
        preparacoes: [],
        aviso: 'Modo manual (v1.1): ative e mova os monstros manualmente.',
        avisos_gatilhos: {
          janela: 'ao_ativar_monstro',
          total_avisos: 0,
          total_destaques: 0,
          pausar_para_decisao: false,
          por_investigador: [],
          destaques_cartas: [],
        },
        destaques_cartas: [],
      },
      null,
    ]
  }
  const [gat, gerr] = executarGatilhos({
    janela: 'ao_ativar_monstro',
    investigadores: invs,
  })
  if (gerr) return [null, gerr]

  if (modo === 'semiautomatico') {
    return [
      {
        cenario: chave,
        modo: 'semiautomatico',
        execucao: 'semiautomatico',
        acoes_monstros: [],
        preparacoes: [],
        aviso: 'Modo semiautomático: mova e ative os monstros manualmente; gatilhos e destaques estão ativos.',
        avisos_gatilhos: gat,
        destaques_cartas: clone(gat.destaques_cartas),
      },
      null,
    ]
  }

  const monstros = (Array.isArray(estado.monstros) ? estado.monstros : []).slice()
  monstros.sort((a, b) => sortStr(a.id, b.id))
  const invById = new Map(invs.map(inv => [String(inv.id), inv]))

  const acoes = []
  const preparacoes = []
  const destaquesRaw = gat.destaques_cartas.slice()

  for (const m of monstros) {
    if (m.preparado === false) {
      preparacoes.push({
        id: String(m.id),
        tts: m.tts,
        tipo: 'preparar_monstro',
      })
      continue
    }
    const invPresa = invs.map(inv => {
      let distVal = 999
      if (typeof m.espaco === 'string' && typeof inv.espaco === 'string') {
        const [rr] = rotaMaisCurta(chave, m.espaco, inv.espaco, { grafo: estado.grafo })
        if (rr?.alcancavel) distVal = rr.distancia
      }
      const rec = inv.recursos && typeof inv.recursos === 'object' ? inv.recursos : {}
      const habs = inv.habilidades && typeof inv.habilidades === 'object' ? inv.habilidades : {}
      return {
        id: String(inv.id),
        dinheiro: rec.dinheiro ?? 0,
        dano: inv.dano ?? 0,
        Força: habs.Força ?? 0,
        Determinação: habs.Determinação ?? 0,
        Observação: habs.Observação ?? 0,
        Influência: habs.Influência ?? 0,
        Conhecimento: habs.Conhecimento ?? 0,
        itens: rec.itens_possuidos ?? 0,
        pistas: rec.pistas ?? 0,
        aliados: rec.aliados_possuidos ?? 0,
        feiticos: rec.feiticos_possuidos ?? 0,
        espolios: rec.espolios ?? 0,
        distancia: distVal,
      }
    })
    const [av, aerr] = avaliarMonstro(m.tts, {
      acao: 'ativar',
      preparado: true,
      engajado: m.engajado === true,
      investigadores: invPresa,
    })
    if (aerr) return [null, aerr]
    const p1 = av.passos[0]
    if (m.engajado === true && p1 && p1.tipo === 'atacar') {
      const alvoId = m.alvo_engajado !== undefined && m.alvo_engajado !== null ? String(m.alvo_engajado) : p1.alvo
      let gatDefDestaques = []
      const alvoInv = invById.get(alvoId)
      if (alvoInv) {
        const [gdef] = executarGatilhos({
          janela: 'ao_sofrer_dano',
          investigadores: [alvoInv],
          evento: { janela: 'ao_sofrer_dano', dano: p1.dano, horror: p1.horror },
        })
        if (gdef) {
          gatDefDestaques = gdef.destaques_cartas
          destaquesRaw.push(...gatDefDestaques)
        }
      }
      acoes.push({
        id: String(m.id),
        tts: m.tts,
        tipo: 'atacar',
        alvo: alvoId,
        dano: p1.dano,
        horror: p1.horror,
        avisos: clone(av.avisos),
        destaques_defesa: gatDefDestaques,
      })
    } else if (p1 && p1.tipo === 'mover_em_direcao') {
      let targets = []
      if (p1.destino === 'presa' && Array.isArray(p1.candidatos) && p1.candidatos.length > 0) {
        for (const cid of p1.candidatos) {
          const inv = invById.get(String(cid))
          if (inv && typeof inv.espaco === 'string') targets.push(inv.espaco)
        }
      } else if (Array.isArray(m.destinos) && m.destinos.length > 0) {
        targets = m.destinos.slice()
      } else if (Array.isArray(estado.instaveis) && estado.instaveis.length > 0) {
        targets = estado.instaveis.slice()
      } else {
        targets = [sc.inicio]
      }
      const [rota] = rotaMaisCurta(chave, m.espaco, targets, { passos: p1.movimento, grafo: estado.grafo })
      if (rota?.alcancavel) {
        acoes.push({
          id: String(m.id),
          tts: m.tts,
          tipo: 'mover',
          origem: m.espaco,
          destino_alvo: rota.destino_escolhido,
          espaco_final: rota.espaco_final,
          caminho: rota.caminho,
          empate: Boolean(p1.empate || rota.empate),
          criterio: p1.criterio || 'destino',
        })
        const p2 = av.passos[1]
        if (p2 && p2.tipo === 'engajar') {
          const noEspaco = invs
            .filter(inv => inv.espaco === rota.espaco_final)
            .map(inv => String(inv.id))
            .sort(sortStr)
          if (noEspaco.length > 0) {
            acoes.push({
              id: String(m.id),
              tts: m.tts,
              tipo: 'engajar',
              espaco: rota.espaco_final,
              candidatos: noEspaco,
            })
          }
        }
      } else {
        acoes.push({
          id: String(m.id),
          tts: m.tts,
          tipo: 'sem_rota',
          origem: m.espaco,
          criterio: p1.criterio || 'destino',
        })
      }
    } else if (p1) {
      acoes.push({
        id: String(m.id),
        tts: m.tts,
        tipo: p1.tipo,
        avisos: clone(av.avisos),
      })
    }
  }

  return [
    {
      cenario: chave,
      modo: 'automatico',
      execucao: 'automatico',
      acoes_monstros: acoes,
      preparacoes,
      avisos_gatilhos: gat,
      destaques_cartas: sortUniqueNums(destaquesRaw),
    },
    null,
  ]
}

export function planejarEncontroJogador(estadoJogador, contextoMapa = {}) {
  if (!estadoJogador || typeof estadoJogador !== 'object' || typeof estadoJogador.espaco !== 'string') {
    return [null, 'Informe estado_jogador com espaco']
  }
  const ctx = contextoMapa && typeof contextoMapa === 'object' ? contextoMapa : {}
  const [det, derr] = detectarBaralhoEncontro(estadoJogador.espaco, ctx)
  if (derr) return [null, derr]

  const [gat, gerr] = executarGatilhos({
    janela: 'fase_encontros',
    investigadores: [estadoJogador],
  })
  if (gerr) return [null, gerr]

  if (ctx.carta_tts === undefined || ctx.carta_tts === null) {
    return [
      {
        estagio: 'detectar_baralho',
        deteccao: det,
        avisos_gatilhos: gat,
        destaques_cartas: clone(gat.destaques_cartas),
      },
      null,
    ]
  }

  if (ctx.confirmacao === undefined || ctx.confirmacao === null) {
    const [ab, aerr] = abrirEncontro(ctx.carta_tts, {
      espaco: estadoJogador.espaco,
      quantidade: ctx.quantidade,
      escolha: ctx.escolha,
      opcao: ctx.opcao,
    })
    if (aerr) return [null, aerr]
    return [
      {
        estagio: 'abertura_segura',
        deteccao: det,
        encontro: ab,
        avisos_gatilhos: gat,
        destaques_cartas: clone(gat.destaques_cartas),
      },
      null,
    ]
  }

  const conf = ctx.confirmacao
  const [res, rerr] = resolverEncontro(ctx.carta_tts, {
    espaco: estadoJogador.espaco,
    quantidade: ctx.quantidade,
    escolha: conf.escolha !== undefined ? conf.escolha : ctx.escolha,
    opcao: conf.opcao !== undefined ? conf.opcao : ctx.opcao,
    pagou: conf.pagou,
    modo_resolucao: conf.modo_resolucao,
    passou: conf.passou,
    sucessos: conf.sucessos,
  })
  if (rerr) return [null, rerr]

  let gatOut = gat
  if (res.passou === false) {
    const [gfail, ferr] = executarGatilhos({
      janela: 'ao_falhar_teste',
      investigadores: [estadoJogador],
      evento: {
        janela: 'ao_falhar_teste',
        dados_rolados: conf.dados_rolados ?? 5,
        sucessos: conf.sucessos ?? 0,
        falhou: true,
      },
    })
    if (ferr) return [null, ferr]
    gatOut = gfail
  }
  return [
    {
      estagio: 'resolvido',
      deteccao: det,
      encontro: res,
      avisos_gatilhos: gatOut,
      destaques_cartas: clone(gatOut.destaques_cartas),
    },
    null,
  ]
}

export function processarFichaMito(estado, ficha) {
  if (!estado || typeof estado !== 'object') return [null, 'Estado inválido']
  const chave = estado.cenario
  if (!CENARIOS[chave]) return [null, 'Cenário desconhecido']
  if (!ficha || typeof ficha !== 'object' || typeof ficha.tipo !== 'string') {
    return [null, 'Informe a ficha do mito']
  }
  const modo = estado.modo !== undefined && estado.modo !== null ? estado.modo : 'manual'
  const mcfg = BUNDLE.modos[modo]
  if (!mcfg) return [null, 'Modo de jogo desconhecido']
  const tipo = ficha.tipo
  let gat
  if (mcfg.automacao.gatilhos_habilidades) {
    let gerr
    ;[gat, gerr] = executarGatilhos({
      janela: 'ao_comprar_mito',
      investigadores: estado.investigadores || [],
      evento: { janela: 'ao_comprar_mito', ficha_mito: tipo },
    })
    if (gerr) return [null, gerr]
  } else {
    gat = {
      janela: 'ao_comprar_mito',
      total_avisos: 0,
      total_destaques: 0,
      pausar_para_decisao: false,
      por_investigador: [],
      destaques_cartas: [],
    }
  }

  const passos = []
  const reacoesCodice = []
  const addReacoes = r => {
    if (!mcfg.automacao.codice_universal) return
    if (r && Array.isArray(r.reacoes)) {
      for (const rx of r.reacoes) reacoesCodice.push(rx)
    }
  }

  if (tipo === 'perdicao') {
    passos.push({ tipo: 'espalhar_perdicao', origem: 'topo_eventos' })
    if (ficha.evento_global && typeof ficha.evento_global === 'object') {
      const [g] = consultarCodice('global', { evento: ficha.evento_global })
      addReacoes(g)
    }
    if (estado.mesa_codice && typeof estado.mesa_codice === 'object') {
      const [rc] = consultarCodice(chave, estado.mesa_codice)
      addReacoes(rc)
    }
  } else if (tipo === 'pista') {
    passos.push({ tipo: 'fazer_aparecer_pista', origem: 'topo_eventos' })
  } else if (tipo === 'monstro') {
    if (ficha.monstro_tts !== undefined && ficha.monstro_tts !== null) {
      const [av, aerr] = avaliarMonstro(ficha.monstro_tts, {
        acao: 'aparecer',
        investigadores: estado.investigadores || [],
      })
      if (aerr) return [null, aerr]
      passos.push({
        tipo: 'aparecer_monstro',
        tts: ficha.monstro_tts,
        destino: av.destino,
        passos: av.passos,
      })
      if (ficha.iniciais !== undefined && ficha.iniciais !== null) {
        const [hv] = avaliarMonstro(ficha.monstro_tts, {
          acao: 'calcular_vida',
          iniciais: ficha.iniciais,
        })
        if (hv && hv.vida_total > 0) {
          passos.push({
            tipo: 'definir_vida_monstro',
            tts: ficha.monstro_tts,
            vida_total: hv.vida_total,
          })
        }
      }
    } else {
      passos.push({ tipo: 'comprar_monstro', origem: 'baralho_monstros' })
    }
  } else if (tipo === 'explosao_portais') {
    passos.push({ tipo: 'explosao_de_portais', origem: 'base_eventos' })
    if (ficha.evento_global && typeof ficha.evento_global === 'object') {
      const [g] = consultarCodice('global', { evento: ficha.evento_global })
      addReacoes(g)
    }
  } else if (tipo === 'terror') {
    passos.push({ tipo: 'espalhar_terror', origem: 'topo_eventos' })
    if (ficha.evento_global && typeof ficha.evento_global === 'object') {
      const [g] = consultarCodice('global', { evento: ficha.evento_global })
      addReacoes(g)
    } else {
      const [g] = consultarCodice('global', {
        evento: {
          tipo: 'terror',
          perdicao_vizinhanca: ficha.perdicao_vizinhanca ?? 6,
          vizinhanca: ficha.vizinhanca ?? '',
          baralho_vazio: ficha.baralho_vazio === true,
        },
      })
      addReacoes(g)
    }
  } else if (tipo === 'manchete') {
    if (ficha.manchete_tts !== undefined && ficha.manchete_tts !== null) {
      const [hm, merr] = avaliarManchete(ficha.manchete_tts, ficha.contexto_manchete || { evento: 'ao_revelar' })
      if (merr) return [null, merr]
      passos.push({
        tipo: 'resolver_manchete',
        tts: ficha.manchete_tts,
        categoria: hm.categoria,
        rumor: hm.rumor,
        passos: hm.passos,
        avisos: hm.avisos,
      })
    } else {
      passos.push({ tipo: 'comprar_manchete', origem: 'baralho_manchetes' })
    }
  } else if (tipo === 'acerto_contas') {
    const [ac, aerr] = acertoCenario(chave, ficha.mesa_acerto || {})
    if (aerr) return [null, aerr]
    passos.push({
      tipo: 'acerto_cenario',
      cenario: chave,
      passos: ac,
    })
    for (const cond of ficha.condicoes || []) {
      const [rc] = avaliarCondicao(cond.tts, cond.contexto || { evento: 'acerto_de_contas' })
      if (rc) passos.push({ tipo: 'acerto_condicao', tts: cond.tts, resultado: rc })
    }
    for (const rum of ficha.rumores || []) {
      const [rr] = avaliarManchete(rum.tts, rum.contexto || { evento: 'acerto_de_contas' })
      if (rr) passos.push({ tipo: 'acerto_rumor', tts: rum.tts, resultado: rr })
    }
  } else if (tipo === 'vazio') {
    passos.push({ tipo: 'nenhum_efeito' })
  } else {
    return [null, 'Tipo de ficha do mito desconhecido']
  }

  return [
    {
      cenario: chave,
      modo,
      ficha: tipo,
      passos,
      reacoes_codice: reacoesCodice,
      avisos_gatilhos: gat,
      destaques_cartas: clone(gat.destaques_cartas),
    },
    null,
  ]
}

// ==================== ORQUESTRADOR v10 (PARIDADE 100% LUA ↔ JS) ====================
import { world as WORLD_DATA } from './library.js'

const isRuaSpace = sp =>
  typeof sp === 'string' &&
  (sp.startsWith('Rua ') ||
    sp.startsWith('Ponte ') ||
    sp.startsWith('Avenida ') ||
    sp.startsWith('Estrada ') ||
    sp.startsWith('Caminho ') ||
    sp.startsWith('Portal '))

const listContainsStr = (lst, val) =>
  Array.isArray(lst) && lst.some(v => String(v) === String(val))

function calcLimiteConcentracao(invTts, cartas) {
  const st =
    invTts !== undefined && invTts !== null
      ? BUNDLE.investigadores_stats[String(Math.floor(Number(invTts)))]
      : null
  if (!st) return 2
  const regra = st.concentracao_regra || 'fixo'
  if (regra === 'fixo') return st.concentracao ?? 2
  if (regra === 'ilimitado') return 99
  const alvoTipo =
    regra === 'feiticos' ? 'feitiço' : regra === 'aliados' ? 'aliado' : regra === 'itens' ? 'item' : null
  if (!alvoTipo) return st.concentracao ?? 2
  let n = 0
  for (const cid of cartas || []) {
    const c = BOOK.cards[String(Math.floor(Number(cid)))]
    if (c && c.kind === alvoTipo) n++
  }
  return n
}

function coletarMods(cartas) {
  const mods = {
    mov_gratis: 2,
    ignora_monstro_mov: false,
    ignora_monstro_rua: false,
    nao_engaja: false,
    acoes_extra: 0,
    troca_vizinhanca: false,
    ataque_adjacente: false,
    melodia_cativante: false,
    defender_engajado: false,
    repetir_ataque: false,
    cartas_movimento: [],
  }
  const movSeen = new Set()
  for (const cid of cartas || []) {
    const n = Number(cid)
    const info = BUNDLE.cartas_ativaveis[String(Math.floor(n))]
    const m = info?.modificadores
    if (!m) continue
    if (typeof m.mov_gratis === 'number' && m.mov_gratis > mods.mov_gratis) {
      mods.mov_gratis = m.mov_gratis
      if (!movSeen.has(n)) {
        movSeen.add(n)
        mods.cartas_movimento.push(n)
      }
    }
    if (m.ignora_monstro_mov === true) {
      mods.ignora_monstro_mov = true
      if (!movSeen.has(n)) {
        movSeen.add(n)
        mods.cartas_movimento.push(n)
      }
    }
    if (m.ignora_monstro_rua === true) {
      mods.ignora_monstro_rua = true
      if (!movSeen.has(n)) {
        movSeen.add(n)
        mods.cartas_movimento.push(n)
      }
    }
    if (m.nao_engaja === true) {
      mods.nao_engaja = true
      if (!movSeen.has(n)) {
        movSeen.add(n)
        mods.cartas_movimento.push(n)
      }
    }
    if (typeof m.acoes_extra === 'number' && m.acoes_extra > 0) mods.acoes_extra += m.acoes_extra
    if (m.troca_vizinhanca === true) mods.troca_vizinhanca = true
    if (m.ataque_adjacente === true) mods.ataque_adjacente = true
    if (m.melodia_cativante === true) mods.melodia_cativante = true
    if (m.defender_engajado === true) mods.defender_engajado = true
    if (m.repetir_ataque === true) mods.repetir_ataque = true
  }
  mods.cartas_movimento.sort((a, b) => a - b)
  return mods
}

export function cartaVitalidade(tts) {
  const n = Number(tts)
  if (!Number.isFinite(n)) return null
  const v = BUNDLE.cartas_vitais[String(Math.floor(n))]
  return v ? clone(v) : null
}

export function investigadorStats(tts) {
  const n = Number(tts)
  if (!Number.isFinite(n)) return null
  const v = BUNDLE.investigadores_stats[String(Math.floor(n))]
  return v ? clone(v) : null
}

export function codicePorTts(tts) {
  const n = Number(tts)
  if (!Number.isFinite(n)) return null
  const v = BUNDLE.codice_por_tts[String(Math.floor(n))]
  return v ? clone(v) : null
}

export function cartaAtivaveisInfo(tts) {
  const n = Number(tts)
  if (!Number.isFinite(n)) return null
  const v = BUNDLE.cartas_ativaveis[String(Math.floor(n))]
  return v ? clone(v) : null
}

export function calcularMovimentos(estado) {
  if (!estado || typeof estado !== 'object') return [null, 'Estado inválido']
  const [grafo, gerr] = grafoNormalizado(estado.cenario, { grafo: estado.grafo })
  if (gerr) return [null, gerr]
  const origem = estado.origem
  if (typeof origem !== 'string' || !Object.hasOwn(grafo, origem)) {
    return [null, 'Espaço de origem desconhecido']
  }
  const cartas = Array.isArray(estado.cartas) ? estado.cartas : []
  const dinheiro = typeof estado.dinheiro === 'number' && estado.dinheiro >= 0 ? Math.floor(estado.dinheiro) : 0
  const mods = coletarMods(cartas)
  const temOverride = typeof estado.alcance_override === 'number' && estado.alcance_override >= 0
  const alcanceGratis = temOverride ? Math.floor(estado.alcance_override) : mods.mov_gratis
  const alcanceMax = temOverride ? Math.floor(estado.alcance_override) : alcanceGratis + 2
  const ignorarMonstros = estado.ignorar_monstros === true

  const gatDest = mods.cartas_movimento.slice()
  const [gat] = executarGatilhos({
    janela: 'ao_mover',
    investigadores: [
      {
        id: String(estado.id ?? 'atual'),
        investigador: estado.investigador,
        cartas,
        usos: estado.usos || {},
      },
    ],
  })
  if (gat) gatDest.push(...(gat.destaques_cartas || []))
  const destaques = sortUniqueNums(gatDest)

  if (estado.engajado === true && !ignorarMonstros) {
    return [
      {
        legal: false,
        origem,
        alcance_gratis: alcanceGratis,
        alcance_max: alcanceMax,
        dinheiro,
        motivos_ilegais: ['Engajado com um monstro: não é possível usar a ação Mover.'],
        destinos_legais: [],
        destinos_bloqueados: [],
        cartas_movimento: destaques,
        destaques_cartas: destaques,
      },
      null,
    ]
  }

  const bloqueiaEspaco = new Set()
  if (!ignorarMonstros && !mods.ignora_monstro_mov && !mods.nao_engaja) {
    for (const m of estado.monstros_ativos || []) {
      if (m && typeof m === 'object' && typeof m.espaco === 'string') {
        const prep = m.preparado !== false
        const elus = m.elusivo === true
        const obs = m.observador === true
        if (prep && !elus && !obs) {
          if (!(mods.ignora_monstro_rua && isRuaSpace(m.espaco))) {
            bloqueiaEspaco.add(m.espaco)
          }
        }
      }
    }
  }

  const allDist = new Map([[origem, 0]])
  const allFila = [origem]
  for (let ah = 0; ah < allFila.length; ah++) {
    const u = allFila[ah]
    const d = allDist.get(u)
    if (d < alcanceMax) {
      for (const v of grafo[u] || []) {
        if (!allDist.has(v)) {
          allDist.set(v, d + 1)
          allFila.push(v)
        }
      }
    }
  }

  const safeDist = new Map([[origem, 0]])
  const safePrev = new Map()
  const safeFila = [origem]
  for (let sh = 0; sh < safeFila.length; sh++) {
    const u = safeFila[sh]
    const d = safeDist.get(u)
    if (d < alcanceMax && (u === origem || !bloqueiaEspaco.has(u))) {
      for (const v of grafo[u] || []) {
        if (!safeDist.has(v)) {
          safeDist.set(v, d + 1)
          safePrev.set(v, u)
          safeFila.push(v)
        }
      }
    }
  }

  const legais = []
  const bloqueados = []
  for (const [sp, ad] of allDist.entries()) {
    if (sp === origem) continue
    if (safeDist.has(sp) && safeDist.get(sp) <= alcanceMax) {
      const sd = safeDist.get(sp)
      const custo = temOverride ? 0 : Math.max(0, sd - alcanceGratis)
      if (custo <= dinheiro) {
        const rev = []
        let cur = sp
        while (cur !== undefined) {
          rev.push(cur)
          cur = safePrev.get(cur)
        }
        legais.push({ espaco: sp, distancia: sd, custo, caminho: rev.reverse() })
      } else {
        bloqueados.push({
          espaco: sp,
          distancia: sd,
          custo,
          motivo: `Falta dinheiro: custa $${custo} e você tem $${dinheiro}.`,
        })
      }
    } else {
      const custoB = temOverride ? 0 : Math.max(0, ad - alcanceGratis)
      bloqueados.push({
        espaco: sp,
        distancia: ad,
        custo: custoB,
        motivo: 'Rota interrompida por um monstro preparado.',
      })
    }
  }

  legais.sort((a, b) => (a.distancia !== b.distancia ? a.distancia - b.distancia : sortStr(a.espaco, b.espaco)))
  bloqueados.sort((a, b) => (a.distancia !== b.distancia ? a.distancia - b.distancia : sortStr(a.espaco, b.espaco)))

  return [
    {
      legal: true,
      origem,
      alcance_gratis: alcanceGratis,
      alcance_max: alcanceMax,
      dinheiro,
      motivos_ilegais: [],
      destinos_legais: legais,
      destinos_bloqueados: bloqueados,
      cartas_movimento: destaques,
      destaques_cartas: destaques,
    },
    null,
  ]
}

export function acoesInvestigador(estado) {
  if (!estado || typeof estado !== 'object') return [null, 'Estado inválido']
  const fase = String(estado.fase ?? 'acoes')
  const cartas = Array.isArray(estado.cartas) ? estado.cartas : []
  const invTts = estado.investigador
  const usadas = Array.isArray(estado.acoes_usadas) ? estado.acoes_usadas : []
  const mods = coletarMods(cartas)
  const limiteAcoes = 2 + mods.acoes_extra
  const acoesRestantes = Math.max(0, limiteAcoes - usadas.length)
  const limiteConc = calcLimiteConcentracao(invTts, cartas)
  const engajado = estado.engajado === true
  const monEsp = Number(estado.monstros_espaco) || 0
  const monAdj = Number(estado.monstros_adjacentes) || 0
  const monEvad = Number(estado.monstros_engajados_evadiveis) || 0
  const pistas = Number(estado.pistas) || 0
  const perd = Number(estado.perdicoes_espaco) || 0
  const conc = Number(estado.concentracoes) || 0
  const outrosEsp = Number(estado.outros_investigadores_espaco) || 0
  const outrosViz = Number(estado.outros_investigadores_vizinhanca) || 0

  const checkBase = (nome, permEng, permRep) => {
    const mot = []
    if (fase !== 'acoes') mot.push('A fase atual não é a Fase de Ação.')
    if (usadas.length >= limiteAcoes) mot.push(`Você já usou todas as ações do turno (${limiteAcoes}).`)
    if (nome !== null && listContainsStr(usadas, nome) && !permRep) mot.push('Ação repetida nesta rodada.')
    if (engajado && !permEng) mot.push('Engajado com um monstro que restringe esta ação.')
    return mot
  }

  const padraoNomes = [
    'Mover', 'Coletar recursos', 'Concentrar', 'Defender',
    'Atacar', 'Evadir', 'Analisar', 'Trocar',
  ]
  const acoesPadrao = padraoNomes.map(nome => {
    const permEng =
      nome === 'Atacar' || nome === 'Evadir' || nome === 'Concentrar' || (nome === 'Defender' && mods.defender_engajado)
    const permRep = nome === 'Atacar' && mods.repetir_ataque
    const mot = checkBase(nome, permEng, permRep)
    const avisosSe = []
    if (nome === 'Atacar') {
      if (monEsp <= 0 && !(mods.ataque_adjacente && monAdj > 0)) mot.push('Não há monstro no seu espaço.')
    } else if (nome === 'Evadir') {
      if (monEvad <= 0) mot.push('Não há monstros engajados dos quais seja possível evadir.')
    } else if (nome === 'Defender') {
      if (perd <= 0 && !(mods.melodia_cativante && monEsp > 0)) {
        avisosSe.push('Não há perdição no seu espaço para remover. A ação é legal (Regra 407), mas você não removerá perdições.')
      }
    } else if (nome === 'Analisar') {
      if (pistas <= 0) {
        avisosSe.push('Você não tem pistas na sua ficha para analisar. A ação é legal (Regra 402), mas você não transferirá nenhuma pista ao cenário.')
      }
    } else if (nome === 'Concentrar') {
      if (conc >= 5 && limiteConc < 99) {
        avisosSe.push('Você já está concentrado em todas as 5 proficiências (Regra 406.3).')
      } else if (conc >= limiteConc) {
        avisosSe.push(`Limite de concentração atual (${conc}/${limiteConc}): pela Regra 406.4, você ainda pode se concentrar em outra proficiência e descartar uma ficha depois.`)
      }
    } else if (nome === 'Trocar') {
      if (outrosEsp <= 0 && !(mods.troca_vizinhanca && outrosViz > 0)) mot.push('Não há outro investigador ao alcance.')
    }
    return {
      nome,
      legal: mot.length === 0,
      ja_usada: listContainsStr(usadas, nome),
      motivos: mot,
      avisos_sem_efeito: avisosSe,
    }
  })

  const acoesProprias = []
  if (invTts !== undefined && invTts !== null) {
    const invInfo = BUNDLE.cartas_ativaveis[String(Math.floor(Number(invTts)))]
    for (const ac of invInfo?.acoes_manuais || []) {
      if (ac.tipo_ativacao === 'acao') {
        const mot = checkBase(ac.rotulo, ac.pode_engajado === true, false)
        acoesProprias.push({
          id: ac.id,
          tts: invInfo.tts,
          rotulo: ac.rotulo,
          aviso: ac.aviso,
          legal: mot.length === 0,
          motivos: mot,
        })
      }
    }
  }

  const acoesCartas = []
  const seenCid = new Set()
  const invNum = invTts !== undefined && invTts !== null ? Number(invTts) : null
  for (const cid of cartas) {
    const n = Number(cid)
    if (!Number.isFinite(n) || seenCid.has(n) || n === invNum) continue
    seenCid.add(n)
    const info = BUNDLE.cartas_ativaveis[String(Math.floor(n))]
    for (const ac of info?.acoes_manuais || []) {
      if (ac.tipo_ativacao === 'acao') {
        const nomeCheck = info.tts === 701000 || info.tts === 704400 ? 'Mover' : ac.rotulo
        const mot = checkBase(nomeCheck, ac.pode_engajado === true, false)
        acoesCartas.push({
          id: ac.id,
          tts: info.tts,
          nome_carta: info.nome,
          rotulo: ac.rotulo,
          aviso: ac.aviso,
          legal: mot.length === 0,
          motivos: mot,
        })
      }
    }
  }
  acoesCartas.sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id, b.id)))

  return [
    {
      limite_acoes: limiteAcoes,
      acoes_restantes: acoesRestantes,
      limite_concentracao: limiteConc,
      acoes_padrao: acoesPadrao,
      acoes_proprias: acoesProprias,
      acoes_cartas: acoesCartas,
    },
    null,
  ]
}

const MAX_ESTADOS_BUSCA_ACERVO = 4096
const PAPEIS_AJUSTE_TESTE = new Set([
  'ajuste_face',
  'substituicao_rerrolagem',
  'pontuacao',
  'dado_extra_posterior',
  'substituicao_proficiencia',
])

function acervoAtorCompativel(exigido, atual) {
  if (exigido === 'proprio') return atual === 'proprio'
  if (exigido === 'outro') return atual === 'outro_espaco' || atual === 'outro_vizinhanca' || atual === 'outro_distante'
  if (exigido === 'proprio_ou_espaco' || exigido === 'qualquer_espaco') return atual === 'proprio' || atual === 'outro_espaco'
  if (exigido === 'outro_espaco') return atual === 'outro_espaco'
  if (exigido === 'outro_vizinhanca') return atual === 'outro_espaco' || atual === 'outro_vizinhanca'
  if (exigido === 'qualquer_vizinhanca') return atual === 'proprio' || atual === 'outro_espaco' || atual === 'outro_vizinhanca'
  if (exigido === 'qualquer_mapa') return true
  return atual === exigido
}

function acervoUsoAtual(usos, escopo, id) {
  if (!usos || typeof usos !== 'object') return 0
  const bucket = usos[escopo]
  if (!bucket || typeof bucket !== 'object') return 0
  return bucket[id] ?? 0
}

function acervoNormalizarCopias(estado) {
  const byId = new Map()
  const add = (item, ehInv = false) => {
    let tid = null
    let idCopia = null
    let lado = 'Face'
    let dano = 0
    let horror = 0
    let associada = false
    let concentracoesCarta = 0
    if (typeof item === 'number' && Number.isFinite(item)) {
      tid = Math.floor(item)
      idCopia = 'tts:' + tid
    } else if (item && typeof item === 'object' && item.tts != null) {
      const n = Number(item.tts)
      if (!Number.isFinite(n)) return
      tid = Math.floor(n)
      if (typeof item.id_copia === 'string' && item.id_copia !== '') idCopia = item.id_copia
      else if (typeof item.instanceId === 'string' && item.instanceId !== '') idCopia = item.instanceId
      else idCopia = 'tts:' + tid
      lado = item.lado || 'Face'
      dano = item.dano || 0
      horror = item.horror || 0
      associada = item.associada === true
      concentracoesCarta = item.concentracoes_carta || 0
    } else {
      return
    }
    if (!byId.has(idCopia)) {
      byId.set(idCopia, {
        id_copia: idCopia,
        tts: tid,
        lado,
        dano,
        horror,
        associada,
        concentracoes_carta: concentracoesCarta,
        eh_investigador: ehInv,
      })
    }
  }
  const rawCartas = Array.isArray(estado.cartas) ? estado.cartas : []
  for (const item of rawCartas) add(item, false)
  if (estado.investigador !== undefined && estado.investigador !== null) {
    const invN = Number(estado.investigador)
    if (Number.isFinite(invN)) add(Math.floor(invN), true)
  }
  const copias = Array.from(byId.values())
  copias.sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id_copia, b.id_copia)))
  return copias
}

function acervoCartaMaos(tts) {
  const hc = HABILIDADES.cartas[String(tts)]
  return hc && hc.atributos && typeof hc.atributos.maos === 'number' ? hc.atributos.maos : 0
}

function acervoEhArma(tts) {
  const hc = HABILIDADES.cartas[String(tts)]
  return Boolean(hc && hc.atributos && Array.isArray(hc.atributos.tracos) && hc.atributos.tracos.includes('Arma'))
}

function acervoLimiteConcentracao(estado, copias, recursosNorm, estadoNorm) {
  if (typeof estadoNorm.limite_concentracao === 'number') return estadoNorm.limite_concentracao
  let lim = 2
  const invN = estado.investigador != null ? Math.floor(Number(estado.investigador)) : null
  if (invN != null) {
    const inv = HABILIDADES.cartas[String(invN)]
    const lc = inv && inv.atributos ? inv.atributos.limite_concentracao : null
    if (typeof lc === 'number') lim = lc
    else if (lc === 'ilimitado') lim = 999
    else if (lc === 'feiticos') {
      lim = copias.filter(c => HABILIDADES.cartas[String(c.tts)]?.atributos?.tipo_impresso?.startsWith('Feitiço')).length
    } else if (lc === 'aliados') {
      lim = copias.filter(c => HABILIDADES.cartas[String(c.tts)]?.atributos?.tipo_impresso?.startsWith('Aliad')).length
    } else if (lc === 'itens') {
      lim = copias.filter(c => HABILIDADES.cartas[String(c.tts)]?.atributos?.tipo_impresso?.startsWith('Item')).length
    }
  }
  const ttsSet = new Set(copias.map(c => c.tts))
  if (ttsSet.has(703200)) lim += 1
  if (ttsSet.has(565610)) lim += 1
  if (ttsSet.has(565618)) lim += 1
  if (ttsSet.has(43200)) lim += 1
  return lim
}

function calcularTesteProjecao(estado, req) {
  const acao = String(req.acao ?? 'Teste')
  const acaoLow = acao.toLowerCase()
  const acaoNorm = (acaoLow === 'feitiço' || acaoLow === 'feitico' || acaoLow === 'lancar_feitico') ? 'feitico' : acaoLow
  const mon =
    req.monstro_tts !== undefined && req.monstro_tts !== null
      ? WORLD_DATA.monstros[String(Math.floor(Number(req.monstro_tts)))]
      : null

  let prof = req.proficiencia
  if (typeof prof !== 'string' || prof === '') {
    if (acaoLow === 'atacar') prof = mon?.ataque_proficiencia || 'Força'
    else if (acaoLow === 'evadir') prof = mon?.evasao_proficiencia || 'Observação'
    else if (acaoLow === 'defender') prof = 'Conhecimento'
    else if (acaoLow === 'analisar') prof = 'Observação'
    else prof = 'Observação'
  }

  const invSt =
    estado.investigador !== undefined && estado.investigador !== null
      ? BUNDLE.investigadores_stats[String(Math.floor(Number(estado.investigador)))]
      : null

  let testeImpossivel = false
  let motivoImpossivel = null
  if (estado.sem_proficiencia === true || req.sem_proficiencia === true) {
    testeImpossivel = true
    motivoImpossivel = 'proficiencia_ausente'
  } else if (estado.stats && typeof estado.stats === 'object' && Object.prototype.hasOwnProperty.call(estado.stats, prof) && estado.stats[prof] === null) {
    testeImpossivel = true
    motivoImpossivel = 'proficiencia_ausente'
  } else if (invSt && typeof invSt[prof] !== 'number' && !(estado.stats && typeof estado.stats[prof] === 'number')) {
    testeImpossivel = true
    motivoImpossivel = 'proficiencia_ausente'
  }

  const valorBase = testeImpossivel
    ? 0
    : (estado.stats && typeof estado.stats[prof] === 'number'
        ? Math.floor(estado.stats[prof])
        : (invSt && typeof invSt[prof] === 'number' ? invSt[prof] : 2))

  let modMonstro = 0
  if (typeof req.mod_monstro === 'number') {
    modMonstro = Math.floor(req.mod_monstro)
  } else if (mon) {
    if (acaoLow === 'atacar' && typeof mon.ataque_mod === 'number') modMonstro = mon.ataque_mod
    else if (acaoLow === 'evadir' && typeof mon.evasao_mod === 'number') modMonstro = mon.evasao_mod
  }
  const bonusExausto = 0

  const copias = acervoNormalizarCopias(estado)
  const temPeter = copias.some(c => c.tts === 43100)
  const temNathaniel = copias.some(c => c.tts === 993000)
  const rRaw = estado.recursos && typeof estado.recursos === 'object' ? estado.recursos : {}
  const maosMax = rRaw.maos_max !== undefined && rRaw.maos_max !== null ? Math.floor(Number(rRaw.maos_max)) : 2 + (temPeter ? 1 : 0)
  let maosUsadasPre = 0
  if (rRaw.maos_usadas !== undefined && rRaw.maos_usadas !== null) {
    maosUsadasPre = Math.floor(Number(rRaw.maos_usadas))
  } else if (rRaw.maos_livres !== undefined && rRaw.maos_livres !== null) {
    maosUsadasPre = Math.max(0, maosMax - Math.floor(Number(rRaw.maos_livres)))
  }
  if (typeof req.maos_reservadas === 'number' && Number.isFinite(req.maos_reservadas)) {
    maosUsadasPre += Math.floor(req.maos_reservadas)
  }
  const maosDisponiveis = Math.max(0, maosMax - maosUsadasPre)

  const copiasReservadas = new Set()
  const addReservadas = lista => {
    if (!Array.isArray(lista)) return
    for (const item of lista) {
      if (typeof item === 'number' && Number.isFinite(item)) copiasReservadas.add('tts:' + Math.floor(item))
      else if (typeof item === 'string' && item !== '') copiasReservadas.add(item)
      else if (item && typeof item === 'object') {
        if (typeof item.id_copia === 'string' && item.id_copia !== '') copiasReservadas.add(item.id_copia)
        else if (typeof item.instanceId === 'string' && item.instanceId !== '') copiasReservadas.add(item.instanceId)
        else if (item.tts != null && Number.isFinite(Number(item.tts))) copiasReservadas.add('tts:' + Math.floor(Number(item.tts)))
      }
    }
  }
  addReservadas(estado.copias_reservadas)
  addReservadas(req.copias_reservadas)

  if (testeImpossivel) {
    return [
      {
        projecao_acervo_versao: PROJECAO_ACERVO_VERSAO,
        acao,
        proficiencia: prof,
        teste_impossivel: true,
        motivo_impossivel: motivoImpossivel,
        valor_base: 0,
        mod_monstro: modMonstro,
        bonus_exausto: 0,
        bonus_passivo: 0,
        bonus_ativavel_max: 0,
        bonus_concentracao: 0,
        bruto_base: 0,
        bruto_max: 0,
        diferenca_apos_piso: 0,
        dados_base: 0,
        dados_max: 0,
        maos_max: maosMax,
        maos_usadas_pre: maosUsadasPre,
        maos_disponiveis: maosDisponiveis,
        maos_selecao_max: maosUsadasPre,
        selecao_max: [],
        empates_max: 0,
        alternativas_max: [],
        busca_incompleta: false,
        oportunidades_ajuste: [],
        requisitos_pendentes: [],
        avisos_cartas: [],
        destaques_cartas: [],
      },
      null,
    ]
  }

  let concArray = []
  if (Array.isArray(rRaw.concentracoes)) {
    concArray = rRaw.concentracoes.slice()
  } else if (estado.concentracoes_por_prof && typeof estado.concentracoes_por_prof === 'object') {
    for (const k of Object.keys(estado.concentracoes_por_prof).sort(sortStr)) {
      const v = estado.concentracoes_por_prof[k]
      const n = v === true ? 1 : (typeof v === 'number' && v > 0 ? Math.floor(v) : 0)
      for (let i = 0; i < n; i++) concArray.push(k)
    }
  } else if (typeof estado.concentracoes === 'number' && estado.concentracoes > 0) {
    for (let i = 0; i < Math.floor(estado.concentracoes); i++) concArray.push('__generica__')
  }

  const recursosNorm = {
    ...clone(rRaw),
    maos_max: maosMax,
    maos_usadas: maosUsadasPre,
    concentracoes: concArray,
  }
  const estadoNorm = estado.estado && typeof estado.estado === 'object' ? clone(estado.estado) : {}
  for (const k of ['engajado', 'atrasado', 'condicoes', 'espaco_perdicao', 'vizinhanca', 'cidade', 'em_rua', 'limite_concentracao', 'no_limite_concentracao']) {
    if (estadoNorm[k] === undefined && estado[k] !== undefined) estadoNorm[k] = clone(estado[k])
  }
  const limConc = acervoLimiteConcentracao(estado, copias, recursosNorm, estadoNorm)

  const reqEv = req.evento && typeof req.evento === 'object' ? clone(req.evento) : {}
  const eventoBase = {
    ...reqEv,
    proficiencia: prof,
    tipo_acao: acaoNorm,
    ator: reqEv.ator || 'proprio',
  }
  const ehEncontro = req.encontro === true || acaoLow === 'encontro' || reqEv.encontro === true
  if (req.monstro_espolio !== undefined) eventoBase.monstro_espolio = req.monstro_espolio === true
  else if (eventoBase.monstro_espolio === undefined && mon) eventoBase.monstro_espolio = mon.espolio === true

  if (req.monstro_humano !== undefined) eventoBase.monstro_humano = req.monstro_humano === true
  else if (eventoBase.monstro_humano === undefined && mon) {
    eventoBase.monstro_humano = String(mon.subtipo || '').toLowerCase().includes('human')
  }

  if (req.monstro_epico !== undefined) eventoBase.monstro_epico = req.monstro_epico === true
  else if (eventoBase.monstro_epico === undefined && mon) {
    eventoBase.monstro_epico = Array.isArray(mon.palavras_chave) && mon.palavras_chave.includes('epico')
  }

  if (req.monstro_elite !== undefined) eventoBase.monstro_elite = req.monstro_elite === true
  else if (eventoBase.monstro_elite === undefined && mon) {
    eventoBase.monstro_elite = Array.isArray(mon.palavras_chave) && mon.palavras_chave.includes('elite')
  }

  if (req.monstro_subtipo !== undefined) eventoBase.monstro_subtipo = req.monstro_subtipo
  else if (eventoBase.monstro_subtipo === undefined && mon && mon.subtipo) eventoBase.monstro_subtipo = mon.subtipo

  if (req.dano_ou_espolio_no_feitico === true) eventoBase.dano_ou_espolio_no_feitico = true

  const acaoCombina = tag => {
    if (tag === 'qualquer' || tag === undefined || tag === null) return true
    if (acaoNorm === 'feitico') return tag === 'feitico'
    return tag === acaoNorm
  }
  const profCombina = profs => Array.isArray(profs) && (profs.includes('qualquer') || profs.includes(prof))

  const reqPendentesSet = new Set()
  const usos = estado.usos || {}

  const clausulaBloqueadaNathaniel = (cl, copia) => {
    if (!temNathaniel || copia.tts === 993200) return false
    if (!acervoEhArma(copia.tts)) return false
    const pr = cl.prerequisitos || {}
    return pr.tipo_acao === 'atacar' || cl.acao === 'atacar' || (cl.janelas || []).includes('ao_atacar') || (cl.janelas || []).includes('antes_atacar')
  }

  const clausulaElegivelSemMaos = (cl, copia) => {
    if (clausulaBloqueadaNathaniel(cl, copia)) return false
    if (cl.apenas_encontro === true && !ehEncontro) return false
    const lim = cl.limite || {}
    if (lim.tipo && lim.tipo !== 'ilimitado' && lim.tipo !== 'capacidade_carta' && lim.tipo !== 'por_evento' && (lim.maximo || 0) > 0) {
      if (acervoUsoAtual(usos, lim.escopo, cl.id) >= lim.maximo) return false
    }
    const pr = cl.prerequisitos || {}
    for (const pk of Object.keys(pr).sort(sortStr)) {
      if (pk === 'mao_livre') continue
      const pv = pr[pk]
      let ok = true
      if (pk === 'lado_ativo') ok = copia.lado === pv
      else if (pk === 'associada') ok = copia.associada === pv
      else if (pk === 'ator_evento') ok = acervoAtorCompativel(pv, eventoBase.ator)
      else if (pk === 'proficiencia') ok = Array.isArray(pv) ? pv.includes(prof) : prof === pv
      else if (pk === 'proficiencia_diferente') ok = prof !== pv
      else if (pk === 'proficiencia_concentrada') ok = concArray.includes(prof)
      else if (pk === 'tipo_acao') ok = Array.isArray(pv) ? pv.includes(eventoBase.tipo_acao) : eventoBase.tipo_acao === pv
      else if (pk === 'no_limite_concentracao') {
        const noLim = estadoNorm.no_limite_concentracao === true || concArray.length >= limConc
        ok = noLim === pv
      } else if (pk === 'monstro_espolio') {
        if (eventoBase.monstro_espolio === undefined) {
          reqPendentesSet.add('monstro_espolio')
          ok = false === pv
        } else {
          ok = (eventoBase.monstro_espolio === true) === pv
        }
      } else if (pk === 'monstro_humano') {
        if (eventoBase.monstro_humano === undefined) {
          reqPendentesSet.add('monstro_humano')
          ok = false === pv
        } else {
          ok = (eventoBase.monstro_humano === true) === pv
        }
      } else if (pk === 'dano_ou_espolio_no_feitico') {
        ok = (eventoBase.dano_ou_espolio_no_feitico === true) === pv
      } else if (pk === 'engajado') ok = (estadoNorm.engajado === true) === pv
      else if (pk === 'atrasado') ok = (estadoNorm.atrasado === true) === pv
      else if (pk === 'espaco_perdicao_min') ok = (estadoNorm.espaco_perdicao || 0) >= pv
      else if (pk === 'vizinhanca_pistas_min') ok = (estadoNorm.vizinhanca_pistas || 0) >= pv
      else if (pk === 'pistas_ou_vizinhanca_min') ok = ((recursosNorm.pistas || 0) + (estadoNorm.vizinhanca_pistas || 0)) >= pv
      else if (pk === 'espaco_monstros_min') ok = (estadoNorm.espaco_monstros || 0) >= pv
      if (!ok) return false
    }
    for (const cu of cl.custos || []) {
      const ct = cu.tipo
      const qtd = cu.quantidade || 0
      if (ct === 'maos') continue
      if (ct === 'dinheiro' && (recursosNorm.dinheiro || 0) < qtd) return false
      if (ct === 'espolio' && (recursosNorm.espolios || 0) < qtd) return false
      if (ct === 'pista' && (recursosNorm.pistas || 0) < qtd) return false
      if (ct === 'concentracao') {
        const okC = cu.proficiencia != null ? concArray.includes(cu.proficiencia) : concArray.length >= qtd
        if (!okC) return false
      }
      if ((ct === 'horror' || ct === 'horror_direto') && (recursosNorm.sanidade ?? 6) < qtd) return false
      if ((ct === 'dano' || ct === 'dano_direto') && (recursosNorm.vida ?? 6) < qtd) return false
    }
    return true
  }

  let bonusPassivo = 0
  const destaquesRaw = []
  const freeOptionalItems = []
  const constrainedGroups = []

  for (const copia of copias) {
    const info = BUNDLE.cartas_ativaveis[String(copia.tts)]
    if (!info) continue
    const clausulas = info.clausulas_teste || []
    const optList = []
    for (const cl of clausulas) {
      if (cl.papel !== 'preparacao') continue
      if (!acaoCombina(cl.acao) || !profCombina(cl.proficiencias)) continue
      if (!clausulaElegivelSemMaos(cl, copia)) continue
      const maosEf = copiasReservadas.has(copia.id_copia) ? 0 : (cl.maos || 0)
      if ((cl.passivo === true || cl.opcional === false) && maosEf === 0 && !Object.prototype.hasOwnProperty.call(cl.prerequisitos || {}, 'mao_livre')) {
        bonusPassivo += cl.quantidade || 0
        destaquesRaw.push(copia.tts)
      } else {
        optList.push({ cl, copia, maos_ef: maosEf })
      }
    }
    if (optList.length > 0) {
      const temRestricao = optList.some(
        x => x.maos_ef > 0 || Object.prototype.hasOwnProperty.call(x.cl.prerequisitos || {}, 'mao_livre') || x.cl.grupo_alternativa
      )
      if (!temRestricao && optList.length === 1) {
        freeOptionalItems.push(optList[0])
        destaquesRaw.push(copia.tts)
      } else {
        if (optList.some(x => maosUsadasPre + x.maos_ef <= maosMax)) destaquesRaw.push(copia.tts)
        constrainedGroups.push({ copia, opcoes: optList })
      }
    }
  }

  let bonusConc = 0
  let bonusConcBase = 0
  let bonusConcOpt = 0
  if (estado.concentracoes_por_prof && typeof estado.concentracoes_por_prof === 'object') {
    const rawCp = estado.concentracoes_por_prof[prof]
    if (rawCp === true) bonusConc = 1
    else if (typeof rawCp === 'number' && rawCp > 0) bonusConc = Math.floor(rawCp)
    bonusConcBase = bonusConc
  } else if (typeof estado.concentracoes === 'number' && estado.concentracoes > 0) {
    bonusConc = 1
    bonusConcOpt = 1
  }

  const brutoBase = valorBase + modMonstro + bonusExausto + bonusPassivo + bonusConcBase
  const dadosBase = Math.max(1, brutoBase)

  // Busca exata de combinações legais por cópia (determinística e independente da ordem do inventário).
  const freeSum = freeOptionalItems.reduce((acc, x) => acc + (x.cl.quantidade || 0), 0)
  const freeEntries = freeOptionalItems.map(x => ({
    id_copia: x.copia.id_copia,
    tts: x.copia.tts,
    clausula_id: x.cl.id,
    efeito_indice: x.cl.efeito_indice,
    quantidade: x.cl.quantidade || 0,
    maos: x.cl.maos || 0,
  }))

  let estadosVisitados = 0
  let buscaIncompleta = false
  let bestDados = null
  let bestBruto = null
  let bestMaos = null
  let bestSig = null
  let bestSelecao = []
  let bestBonusOpt = 0
  let tiedMap = new Map()

  const avaliarFolha = (escolhidos, maosExtra) => {
    const totalMaos = maosUsadasPre + maosExtra
    if (totalMaos > maosMax) return
    const maosLivresFinais = maosMax - totalMaos
    let bonusConstrained = 0
    for (const item of escolhidos) {
      const pr = item.cl.prerequisitos || {}
      if (Object.prototype.hasOwnProperty.call(pr, 'mao_livre')) {
        if ((maosLivresFinais >= 1) !== pr.mao_livre) return
      }
      bonusConstrained += item.cl.quantidade || 0
    }
    const bonusOpt = freeSum + bonusConstrained
    const bruto = brutoBase + bonusConcOpt + bonusOpt
    const dados = Math.max(1, bruto)

    const sel = [
      ...freeEntries,
      ...escolhidos.map(x => ({
        id_copia: x.copia.id_copia,
        tts: x.copia.tts,
        clausula_id: x.cl.id,
        efeito_indice: x.cl.efeito_indice,
        quantidade: x.cl.quantidade || 0,
        maos: x.cl.maos || 0,
      })),
    ]
    sel.sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : (a.id_copia !== b.id_copia ? sortStr(a.id_copia, b.id_copia) : sortStr(a.clausula_id, b.clausula_id))))
    const ids = sel.map(x => x.clausula_id)
    const sig = ids.join('|')

    if (bestDados === null || dados > bestDados || (dados === bestDados && bruto > bestBruto)) {
      bestDados = dados
      bestBruto = bruto
      bestMaos = totalMaos
      bestSig = sig
      bestSelecao = sel
      bestBonusOpt = bonusOpt
      tiedMap = new Map([[sig, ids]])
    } else if (dados === bestDados && bruto === bestBruto) {
      if (!tiedMap.has(sig)) tiedMap.set(sig, ids)
      if (totalMaos < bestMaos || (totalMaos === bestMaos && sortStr(sig, bestSig) < 0)) {
        bestMaos = totalMaos
        bestSig = sig
        bestSelecao = sel
        bestBonusOpt = bonusOpt
      }
    }
  }

  const escolhidosAtual = []
  const explorar = (idx, maosExtra) => {
    if (buscaIncompleta) return
    estadosVisitados += 1
    if (estadosVisitados > MAX_ESTADOS_BUSCA_ACERVO) {
      buscaIncompleta = true
      return
    }
    if (idx === constrainedGroups.length) {
      avaliarFolha(escolhidosAtual, maosExtra)
      return
    }
    const grp = constrainedGroups[idx]
    // Ramo 0: não selecionar esta cópia
    explorar(idx + 1, maosExtra)
    // Ramos 1..k: selecionar uma cláusula legal desta cópia
    for (const op of grp.opcoes) {
      if (maosUsadasPre + maosExtra + op.maos_ef <= maosMax) {
        escolhidosAtual.push(op)
        explorar(idx + 1, maosExtra + op.maos_ef)
        escolhidosAtual.pop()
      }
    }
  }
  explorar(0, 0)

  if (bestDados === null) {
    bestDados = Math.max(1, brutoBase + bonusConcOpt)
    bestBruto = brutoBase + bonusConcOpt
    bestMaos = maosUsadasPre
    bestSelecao = []
    bestBonusOpt = 0
    tiedMap = new Map([['', []]])
  }

  const alternativasMax = Array.from(tiedMap.entries())
    .sort((a, b) => sortStr(a[0], b[0]))
    .map(e => e[1])
  const selecaoMaxCopias = new Set(bestSelecao.map(x => x.id_copia))

  // Preservar oportunidades de ajuste/pontuação/substituição da ação
  const oportunidadesAjuste = []
  for (const copia of copias) {
    const info = BUNDLE.cartas_ativaveis[String(copia.tts)]
    if (!info) continue
    for (const cl of info.clausulas_teste || []) {
      if (!PAPEIS_AJUSTE_TESTE.has(cl.papel)) continue
      if (!acaoCombina(cl.acao)) continue
      if (clausulaBloqueadaNathaniel(cl, copia)) continue
      const pr = cl.prerequisitos || {}
      if (pr.lado_ativo !== undefined && copia.lado !== pr.lado_ativo) continue
      const maosEf = copiasReservadas.has(copia.id_copia) ? 0 : (cl.maos || 0)
      const compPre = maosUsadasPre + maosEf <= maosMax
      const jaSel = selecaoMaxCopias.has(copia.id_copia)
      const compMax = jaSel ? bestMaos <= maosMax : (bestMaos + maosEf <= maosMax)
      oportunidadesAjuste.push({
        id: cl.id,
        id_copia: copia.id_copia,
        tts: copia.tts,
        papel: cl.papel,
        maos: cl.maos || 0,
        compativel_maos_pre: compPre,
        compativel_com_selecao_max: compMax,
      })
      if (compPre) destaquesRaw.push(copia.tts)
    }
  }
  oportunidadesAjuste.sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : (a.id_copia !== b.id_copia ? sortStr(a.id_copia, b.id_copia) : sortStr(a.id, b.id))))

  // Validação explícita de seleção solicitada (F14-F15 e seleções válidas)
  const reqSelRaw = Array.isArray(req.selected) ? req.selected : (Array.isArray(req.selecao) ? req.selecao : null)
  let validacaoSelecao = null
  if (reqSelRaw !== null) {
    const solicitada = []
    const selCopias = []
    const seenSelCopia = new Set()
    const motivosSel = []
    const addMotivo = m => { if (!motivosSel.includes(m)) motivosSel.push(m) }

    for (const item of reqSelRaw) {
      let alvoCopia = null
      let rotulo = item
      if (typeof item === 'number' && Number.isFinite(item)) {
        const tid = Math.floor(item)
        rotulo = tid
        alvoCopia = copias.find(c => c.tts === tid && !seenSelCopia.has(c.id_copia)) || copias.find(c => c.tts === tid)
      } else if (typeof item === 'string') {
        alvoCopia = copias.find(c => c.id_copia === item)
        if (!alvoCopia && item.includes(':')) {
          const maybeTts = Number(item.split(':')[0])
          if (Number.isFinite(maybeTts)) alvoCopia = copias.find(c => c.tts === Math.floor(maybeTts))
        }
      } else if (item && typeof item === 'object') {
        if (typeof item.id_copia === 'string') {
          rotulo = item.id_copia
          alvoCopia = copias.find(c => c.id_copia === item.id_copia)
        } else if (item.tts != null) {
          const tid = Math.floor(Number(item.tts))
          rotulo = tid
          alvoCopia = copias.find(c => c.tts === tid)
        }
      }
      solicitada.push(rotulo)
      if (!alvoCopia) {
        addMotivo('invalid_target')
        continue
      }
      if (!seenSelCopia.has(alvoCopia.id_copia)) {
        seenSelCopia.add(alvoCopia.id_copia)
        selCopias.push(alvoCopia)
      }
    }

    let maosSelNec = maosUsadasPre
    const prepPorCopiaSel = []
    for (const copia of selCopias) {
      const info = BUNDLE.cartas_ativaveis[String(copia.tts)]
      const clausulas = info ? (info.clausulas_teste || []) : []
      let bloqueadaNat = false
      let temCompat = false
      let maosCarta = 0
      const prepClausulas = []
      for (const cl of clausulas) {
        if (!acaoCombina(cl.acao)) continue
        if (clausulaBloqueadaNathaniel(cl, copia)) {
          bloqueadaNat = true
          continue
        }
        if (cl.papel === 'preparacao') {
          if (profCombina(cl.proficiencias) && clausulaElegivelSemMaos(cl, copia)) {
            temCompat = true
            prepClausulas.push(cl)
            if ((cl.maos || 0) > maosCarta) maosCarta = cl.maos || 0
          }
        } else if (PAPEIS_AJUSTE_TESTE.has(cl.papel) || cl.papel === 'rerrolagem') {
          const pr = cl.prerequisitos || {}
          if (pr.lado_ativo === undefined || copia.lado === pr.lado_ativo) {
            temCompat = true
            if ((cl.maos || 0) > maosCarta) maosCarta = cl.maos || 0
          }
        }
      }
      if (!temCompat) {
        addMotivo(bloqueadaNat ? 'arma_bloqueada_nathaniel' : 'incompatible_selection')
        maosCarta = acervoCartaMaos(copia.tts)
      }
      if (!copiasReservadas.has(copia.id_copia)) {
        maosSelNec += maosCarta
      }
      if (prepClausulas.length > 0) prepPorCopiaSel.push({ copia, clausulas: prepClausulas })
    }
    if (maosSelNec > maosMax) addMotivo('hands_exceeded')

    let brutoSel = brutoBase + bonusConcOpt
    let dadosSel = Math.max(1, brutoSel)
    const parcelasSel = []
    if (motivosSel.length === 0) {
      const maosLivresSel = maosMax - maosSelNec
      let bonusSel = 0
      for (const grp of prepPorCopiaSel) {
        let melhor = null
        for (const cl of grp.clausulas) {
          const pr = cl.prerequisitos || {}
          if (Object.prototype.hasOwnProperty.call(pr, 'mao_livre') && (maosLivresSel >= 1) !== pr.mao_livre) continue
          if (!melhor || (cl.quantidade || 0) > (melhor.quantidade || 0)) melhor = cl
        }
        if (melhor && !melhor.passivo && melhor.opcional !== false) {
          bonusSel += melhor.quantidade || 0
          parcelasSel.push({
            id_copia: grp.copia.id_copia,
            tts: grp.copia.tts,
            clausula_id: melhor.id,
            quantidade: melhor.quantidade || 0,
            maos: melhor.maos || 0,
          })
        }
      }
      parcelasSel.sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.clausula_id, b.clausula_id)))
      brutoSel = brutoBase + bonusConcOpt + bonusSel
      dadosSel = Math.max(1, brutoSel)
    }

    validacaoSelecao = {
      solicitada,
      valida: motivosSel.length === 0,
      motivos: motivosSel,
      maos_necessarias: maosSelNec,
      maos_max: maosMax,
      maos_usadas_pre: maosUsadasPre,
      maos_disponiveis: maosDisponiveis,
    }
    if (motivosSel.length > 0) {
      validacaoSelecao.recusa = motivosSel.includes('invalid_target')
        ? 'invalid_target'
        : (motivosSel.includes('hands_exceeded') ? 'hands_exceeded' : motivosSel[0])
    } else {
      validacaoSelecao.bruto_selecao = brutoSel
      validacaoSelecao.dados_selecao = dadosSel
      validacaoSelecao.parcelas = parcelasSel
    }
  }

  let janelas
  if (acaoLow === 'atacar') janelas = ['antes_atacar', 'ao_atacar', 'antes_teste']
  else if (acaoLow === 'evadir') janelas = ['ao_evadir', 'antes_teste']
  else if (acaoLow === 'defender') janelas = ['ao_defender', 'antes_teste']
  else if (acaoLow === 'analisar') janelas = ['ao_analisar', 'antes_teste']
  else if (acaoNorm === 'feitico') janelas = ['ao_lancar_feitico', 'antes_teste']
  else janelas = ['antes_teste']

  const rawCartasInput = Array.isArray(estado.cartas) ? estado.cartas : []
  const avisosCartas = []
  const seenHab = new Set()
  for (const jan of janelas) {
    const [gat] = executarGatilhos({
      janela: jan,
      investigadores: [
        {
          id: String(estado.id ?? 'atual'),
          investigador: estado.investigador,
          cartas: rawCartasInput,
          recursos: recursosNorm,
          estado: estadoNorm,
          usos,
          evento: { ...eventoBase, janela: jan, proficiencia: prof, tipo_acao: acaoNorm },
        },
      ],
    })
    if (gat) {
      destaquesRaw.push(...(gat.destaques_cartas || []))
      for (const pe of gat.por_investigador || []) {
        for (const h of pe.disponiveis || []) {
          if (!seenHab.has(h.id)) {
            seenHab.add(h.id)
            avisosCartas.push(h)
          }
        }
      }
    }
    // Cópias já comprometidas na ação (teste filho) não pagam mãos em dobro nos avisos
    if (copiasReservadas.size > 0) {
      for (const copia of copias) {
        if (!copiasReservadas.has(copia.id_copia)) continue
        const mCard = acervoCartaMaos(copia.tts)
        if (mCard <= 0) continue
        const recRes = { ...recursosNorm, maos_usadas: Math.max(0, maosUsadasPre - mCard) }
        const [gatRes] = executarGatilhos({
          janela: jan,
          investigadores: [
            {
              id: String(estado.id ?? 'atual'),
              investigador: estado.investigador,
              cartas: [copia],
              recursos: recRes,
              estado: estadoNorm,
              usos,
              evento: { ...eventoBase, janela: jan, proficiencia: prof, tipo_acao: acaoNorm },
            },
          ],
        })
        if (gatRes) {
          for (const pe of gatRes.por_investigador || []) {
            for (const h of pe.disponiveis || []) {
              if (h.tts === copia.tts && !seenHab.has(h.id)) {
                seenHab.add(h.id)
                avisosCartas.push(h)
                destaquesRaw.push(h.tts)
              }
            }
          }
        }
      }
    }
  }
  avisosCartas.sort((a, b) => sortStr(a.id, b.id))

  const out = {
    projecao_acervo_versao: PROJECAO_ACERVO_VERSAO,
    acao,
    proficiencia: prof,
    teste_impossivel: false,
    valor_base: valorBase,
    mod_monstro: modMonstro,
    bonus_exausto: bonusExausto,
    bonus_passivo: bonusPassivo,
    bonus_ativavel_max: bestBonusOpt,
    bonus_concentracao: bonusConc,
    bruto_base: brutoBase,
    bruto_max: bestBruto,
    diferenca_apos_piso: bestDados - dadosBase,
    dados_base: dadosBase,
    dados_max: bestDados,
    maos_max: maosMax,
    maos_usadas_pre: maosUsadasPre,
    maos_disponiveis: maosDisponiveis,
    maos_selecao_max: bestMaos,
    selecao_max: bestSelecao,
    empates_max: alternativasMax.length,
    alternativas_max: alternativasMax,
    busca_incompleta: buscaIncompleta,
    oportunidades_ajuste: oportunidadesAjuste,
    requisitos_pendentes: Array.from(reqPendentesSet).sort(sortStr),
    avisos_cartas: avisosCartas,
    destaques_cartas: sortUniqueNums(destaquesRaw),
  }
  if (buscaIncompleta) out.dados_max_desconhecido = true
  if (validacaoSelecao !== null) out.validacao_selecao = validacaoSelecao
  return [out, null]
}

export function calcularTeste(estado, req) {
  if (!estado || typeof estado !== 'object' || !req || typeof req !== 'object') {
    return [null, 'Informe estado e requisição de teste']
  }
  if (PROJECAO_ACERVO_VERSAO >= 1) {
    return calcularTesteProjecao(estado, req)
  }
  const acao = String(req.acao ?? 'Teste')
  const acaoLow = acao.toLowerCase()
  const mon =
    req.monstro_tts !== undefined && req.monstro_tts !== null
      ? WORLD_DATA.monstros[String(Math.floor(Number(req.monstro_tts)))]
      : null

  let prof = req.proficiencia
  if (typeof prof !== 'string' || prof === '') {
    if (acaoLow === 'atacar') prof = mon?.ataque_proficiencia || 'Força'
    else if (acaoLow === 'evadir') prof = mon?.evasao_proficiencia || 'Observação'
    else if (acaoLow === 'defender') prof = 'Conhecimento'
    else if (acaoLow === 'analisar') prof = 'Observação'
    else prof = 'Observação'
  }

  const invSt =
    estado.investigador !== undefined && estado.investigador !== null
      ? BUNDLE.investigadores_stats[String(Math.floor(Number(estado.investigador)))]
      : null
  const valorBase = invSt && typeof invSt[prof] === 'number' ? invSt[prof] : 2

  let modMonstro = 0
  if (typeof req.mod_monstro === 'number') {
    modMonstro = Math.floor(req.mod_monstro)
  } else if (mon) {
    if (acaoLow === 'atacar' && typeof mon.ataque_mod === 'number') modMonstro = mon.ataque_mod
    else if (acaoLow === 'evadir' && typeof mon.evasao_mod === 'number') modMonstro = mon.evasao_mod
  }

  const bonusExausto = 0
  const cartas = Array.isArray(estado.cartas) ? estado.cartas : []
  let bonusPassivo = 0
  let bonusAtivavelMax = 0
  const destaquesRaw = []

  const acaoCombina = tag => {
    if (tag === 'qualquer' || tag === undefined || tag === null) return true
    if (acaoLow === 'feitiço' || acaoLow === 'feitico' || acaoLow === 'lancar_feitico') {
      return tag === 'feitico'
    }
    return tag === acaoLow
  }

  const seenCid = new Set()
  for (const cid of cartas) {
    const n = Number(cid)
    if (!Number.isFinite(n) || seenCid.has(n)) continue
    seenCid.add(n)
    const info = BUNDLE.cartas_ativaveis[String(Math.floor(n))]
    for (const b of info?.modificadores?.bonus_dados || []) {
      const profOk = b.proficiencia === 'qualquer' || b.proficiencia === prof
      const acaoOk = acaoCombina(b.acao)
      if (profOk && acaoOk) {
        if (b.passivo === true) bonusPassivo += b.quantidade || 0
        else bonusAtivavelMax += b.quantidade || 0
        destaquesRaw.push(n)
      }
    }
  }

  let bonusConc = 0
  let dadosBase
  let dadosMax
  if (estado.concentracoes_por_prof && typeof estado.concentracoes_por_prof === 'object') {
    const rawCp = estado.concentracoes_por_prof[prof]
    if (rawCp === true) bonusConc = 1
    else if (typeof rawCp === 'number' && rawCp > 0) bonusConc = Math.floor(rawCp)
    dadosBase = Math.max(1, valorBase + modMonstro + bonusExausto + bonusPassivo + bonusConc)
    dadosMax = Math.max(dadosBase, dadosBase + bonusAtivavelMax)
  } else {
    if (typeof estado.concentracoes === 'number' && estado.concentracoes > 0) {
      bonusConc = 1
    }
    dadosBase = Math.max(1, valorBase + modMonstro + bonusExausto + bonusPassivo)
    dadosMax = Math.max(dadosBase, dadosBase + bonusAtivavelMax + bonusConc)
  }

  let janelas
  if (acaoLow === 'atacar') janelas = ['antes_atacar', 'ao_atacar', 'antes_teste']
  else if (acaoLow === 'evadir') janelas = ['ao_evadir', 'antes_teste']
  else if (acaoLow === 'defender') janelas = ['ao_defender', 'antes_teste']
  else if (acaoLow === 'analisar') janelas = ['ao_analisar', 'antes_teste']
  else if (acaoLow === 'feitiço' || acaoLow === 'feitico' || acaoLow === 'lancar_feitico') {
    janelas = ['ao_lancar_feitico', 'antes_teste']
  } else janelas = ['antes_teste']

  const avisosCartas = []
  const seenHab = new Set()
  for (const jan of janelas) {
    const [gat] = executarGatilhos({
      janela: jan,
      investigadores: [
        {
          id: String(estado.id ?? 'atual'),
          investigador: estado.investigador,
          cartas,
          usos: estado.usos || {},
          evento: { janela: jan, proficiencia: prof, tipo_acao: acaoLow },
        },
      ],
    })
    if (gat) {
      destaquesRaw.push(...(gat.destaques_cartas || []))
      for (const pe of gat.por_investigador || []) {
        for (const h of pe.disponiveis || []) {
          if (!seenHab.has(h.id)) {
            seenHab.add(h.id)
            avisosCartas.push(h)
          }
        }
      }
    }
  }
  avisosCartas.sort((a, b) => sortStr(a.id, b.id))

  return [
    {
      acao,
      proficiencia: prof,
      valor_base: valorBase,
      mod_monstro: modMonstro,
      bonus_exausto: bonusExausto,
      bonus_passivo: bonusPassivo,
      bonus_ativavel_max: bonusAtivavelMax,
      bonus_concentracao: bonusConc,
      dados_base: dadosBase,
      dados_max: dadosMax,
      avisos_cartas: avisosCartas,
      destaques_cartas: sortUniqueNums(destaquesRaw),
    },
    null,
  ]
}

// ==================== CÉREBRO UNIVERSAL v11: IR CANÔNICO, CÓDICE POR LADO E BARRAMENTO DE EVENTOS ====================

function v11ResolveCodiceEntry(ttsOuNumero) {
  const n = Number(ttsOuNumero)
  if (!Number.isFinite(n)) return null
  const ni = Math.trunc(n)
  const direto = (BUNDLE.codice_por_tts || {})[String(ni)]
  if (direto) return direto
  const tts = ARQUIVO[ni]
  if (tts !== undefined) return (BUNDLE.codice_por_tts || {})[String(Math.trunc(Number(tts)))] || null
  return null
}

function v11EventosDeOps(ops) {
  const seen = new Set()
  const out = []
  const cat = BUNDLE.catalogo_operacoes || {}
  for (const op of ops || []) {
    if (op && typeof op === 'object' && typeof op.op === 'string') {
      const meta = cat[op.op]
      if (meta && Array.isArray(meta.eventos_em_cadeia)) {
        for (const ev of meta.eventos_em_cadeia) {
          if (!seen.has(ev)) {
            seen.add(ev)
            out.push(ev)
          }
        }
      }
    }
  }
  out.sort(sortStr)
  return out
}

function v11AvaliarCondEval(ce, mesa) {
  if (!ce || typeof ce !== 'object') return [false, 'condicao_invalida']
  if (ce.tipo === 'imediato') return [true, 'imediato']
  if (!mesa || typeof mesa !== 'object') return [false, 'sem_estado_mesa']
  if (ce.tipo === 'comparacao') {
    const raw = mesa[ce.campo]
    if (raw === undefined || raw === null || Number.isNaN(Number(raw))) {
      return [false, `campo_ausente:${ce.campo}`]
    }
    const v = Number(raw)
    const alvo = Number(ce.valor) || 0
    const op = ce.operador
    let ok = false
    if (op === '>=') ok = v >= alvo
    else if (op === '<=') ok = v <= alvo
    else if (op === '==') ok = v === alvo
    else if (op === '>') ok = v > alvo
    else if (op === '<') ok = v < alvo
    return [ok, ok ? 'atendida' : 'nao_atendida']
  }
  const g = String(ce.gatilho || '')
  if (mesa[g] === true) return [true, 'flag_ativa']
  if (Array.isArray(mesa.eventos) && mesa.eventos.includes(g)) return [true, 'evento_presente']
  return [false, `aguardando_evento:${g}`]
}

function v11ResolverNumeroCardTts(opRow) {
  const out = clone(opRow)
  if (typeof out.numero === 'number' && out.card_tts === undefined) {
    const t = ARQUIVO[Math.trunc(out.numero)]
    if (t !== undefined) out.card_tts = Math.trunc(Number(t))
  }
  return out
}

function v11NormalizarEventoNome(evRaw) {
  const s = String(evRaw || '')
  const cfg = BUNDLE.eventos_janelas || {}
  const evs = cfg.eventos || {}
  const als = cfg.aliases || {}
  if (evs[s] !== undefined) return [s, clone(evs[s])]
  const ali = als[s]
  if (ali !== undefined && evs[ali] !== undefined) return [ali, clone(evs[ali])]
  return [s, [s]]
}

function v11TraduzirPassoGenerico(p, mapaTipo, extraTag) {
  const pt = p && typeof p === 'object' ? String(p.tipo || '') : String(p || '')
  const opId = (mapaTipo && mapaTipo[pt]) || 'registrar_efeito_passivo'
  const row = { op: opId, origem_tipo: pt }
  if (extraTag) row.fonte = extraTag
  if (p && typeof p === 'object') {
    for (const [k, v] of Object.entries(p)) {
      if (k !== 'tipo' && v !== undefined) row[k] = clone(v)
    }
    if (typeof row.numero === 'number' && row.card_tts === undefined) {
      const t = ARQUIVO[Math.trunc(row.numero)]
      if (t !== undefined) row.card_tts = Math.trunc(Number(t))
    }
    const poolKey = typeof row.nome === 'string' ? row.nome : (typeof row.condicao === 'string' ? row.condicao : null)
    if (opId === 'receber_condicao' && row.card_tts === undefined && poolKey) {
      const pool = (BUNDLE.pool_condicoes || {})[poolKey]
      if (pool) {
        row.card_tts_pool = clone(pool.card_tts_pool)
        row.lado_inicial = pool.lado_inicial
        row.oculta = pool.oculta
      }
    }
  }
  return row
}

function v11CollectProximas(ops) {
  const raw = []
  for (const op of ops || []) {
    if (op && typeof op === 'object') {
      if (typeof op.card_tts === 'number') raw.push(op.card_tts)
      if (Array.isArray(op.card_ids)) {
        for (const cid of op.card_ids) {
          if (typeof cid === 'number') raw.push(cid)
        }
      }
    }
  }
  return sortUniqueNums(raw)
}

export function inspecionarCartaCodice(ttsOuNumero, lado, estadoMesa) {
  const entry = v11ResolveCodiceEntry(ttsOuNumero)
  if (!entry) return [null, 'Carta de códice desconhecida']
  const ld = lado === 'Back' ? 'Back' : 'Face'
  const spec = entry.lados && entry.lados[ld]
  if (!spec) return [null, 'Lado de códice indisponível']
  const mesa = estadoMesa && typeof estadoMesa === 'object' ? estadoMesa : {}

  const confirmacoes = []
  if (Array.isArray(spec.ao_entrar_ou_virar) && spec.ao_entrar_ou_virar.length > 0) {
    const ops = spec.ao_entrar_ou_virar.map(v11ResolverNumeroCardTts)
    confirmacoes.push({
      id: 'ao_virar',
      tipo: 'entrada_ou_virar',
      disparado: true,
      motivo: 'ao_virar',
      rotulo: spec.confirmacao_rotulo || `Confirmar #${entry.numero} (${ld})`,
      ops,
      proximas_cartas: v11CollectProximas(ops),
      eventos_em_cadeia: v11EventosDeOps(ops),
    })
  }
  for (const g of spec.gatilhos_estado || []) {
    const [okG, motivoG] = v11AvaliarCondEval(g.condicao_eval, mesa)
    const ops = (g.ops || []).map(v11ResolverNumeroCardTts)
    confirmacoes.push({
      id: g.id,
      tipo: 'gatilho',
      gatilho: g.gatilho,
      disparado: Boolean(okG),
      motivo: motivoG,
      rotulo: g.rotulo || `Gatilho ${g.gatilho}`,
      ops,
      proximas_cartas: v11CollectProximas(ops),
      eventos_em_cadeia: v11EventosDeOps(ops),
    })
  }

  const escolhas = []
  for (const ch of spec.escolhas || []) {
    const opcoes = []
    for (const opc of ch.opcoes || []) {
      const ops = (opc.ops || []).map(v11ResolverNumeroCardTts)
      let disp = true
      if (typeof opc.condicao === 'string' && opc.condicao !== '') {
        const m = opc.condicao.match(/^([a-z_]+)\s*([><=!]+)\s*(\d+)$/)
        if (m && estadoMesa && typeof estadoMesa === 'object' && mesa[m[1]] !== undefined) {
          disp = v11AvaliarCondEval({ tipo: 'comparacao', campo: m[1], operador: m[2], valor: Number(m[3]) }, mesa)[0]
        }
      }
      opcoes.push({
        id: opc.id,
        rotulo: opc.rotulo,
        disponivel: Boolean(disp),
        ops,
        proximas_cartas: v11CollectProximas(ops),
      })
    }
    escolhas.push({
      id: ch.id,
      modo: ch.modo,
      descricao: ch.descricao,
      opcoes,
    })
  }

  let epicoOut = null
  if (entry.epico && typeof entry.epico === 'object') {
    epicoOut = clone(entry.epico)
    const ini = Number(mesa.iniciais)
    if (Number.isFinite(ini) && ini >= 1 && ini <= 6) {
      const marcas = Number(mesa.marcadores) || 0
      const pen = entry.numero === 19 ? 2 * marcas : (entry.numero === 40 ? 3 * marcas : 0)
      epicoOut.vida_calculada = Math.max(0, (epicoOut.vida_base || 0) + (epicoOut.elite || 0) * Math.trunc(ini) - pen)
    }
  }

  const resp = {
    tts: entry.tts,
    numero: entry.numero,
    nome: entry.nome,
    cenario: entry.cenario,
    role: entry.role,
    lado: ld,
    papel_lado: spec.papel || entry.role,
    confirmacoes_pendentes: confirmacoes,
    escolhas_disponiveis: escolhas,
    acoes_disponiveis: clone(spec.acoes || []),
    proximas_cartas_tts: clone(spec.proximas_cartas_tts || []),
  }
  if (epicoOut !== null) resp.epico = epicoOut
  return [resp, null]
}

export function confirmarPassoCodice(ttsOuNumero, lado, selecao, estadoMesa) {
  const [insp, ierr] = inspecionarCartaCodice(ttsOuNumero, lado, estadoMesa)
  if (ierr) return [null, ierr]
  if (!selecao || typeof selecao !== 'object' || typeof selecao.tipo !== 'string') {
    return [null, 'Informe selecao com tipo']
  }
  let ops = []
  let rotulo = ''
  const st = selecao.tipo
  if (st === 'entrada_ou_virar') {
    const c = insp.confirmacoes_pendentes.find(x => x.tipo === 'entrada_ou_virar')
    if (!c || c.ops.length === 0) return [null, 'Lado sem operações de entrada/virada']
    ops = clone(c.ops)
    rotulo = c.rotulo
  } else if (st === 'gatilho') {
    const c = insp.confirmacoes_pendentes.find(x => x.tipo === 'gatilho' && x.id === selecao.id)
    if (!c) return [null, 'Gatilho não encontrado neste lado']
    ops = clone(c.ops)
    rotulo = c.rotulo
  } else if (st === 'escolha') {
    let found = false
    for (const ch of insp.escolhas_disponiveis) {
      if (ch.id === selecao.id) {
        const opc = ch.opcoes.find(x => x.id === selecao.opcao_id)
        if (opc) {
          ops = clone(opc.ops)
          rotulo = opc.rotulo
          found = true
          break
        }
      }
    }
    if (!found) return [null, 'Escolha/opção não encontrada neste lado']
  } else if (st === 'acao') {
    const ac = insp.acoes_disponiveis.find(x => x.id === selecao.id)
    if (!ac) return [null, 'Ação não encontrada neste lado']
    for (const co of ac.custo_ops || []) ops.push(clone(co))
    const ramo = selecao.passou === false ? (ac.falha_ops || []) : (ac.sucesso_ops || [])
    for (const ro of ramo) ops.push(clone(ro))
    rotulo = ac.rotulo
  } else {
    return [null, 'Tipo de seleção inválido']
  }

  const evs = v11EventosDeOps(ops)
  if (!evs.includes('alterar_codice')) {
    evs.push('alterar_codice')
    evs.sort(sortStr)
  }
  return [
    {
      ok: true,
      tts: insp.tts,
      numero: insp.numero,
      lado: insp.lado,
      rotulo,
      operacoes: ops,
      proximas_cartas_tts: v11CollectProximas(ops),
      eventos_em_cadeia: evs,
    },
    null,
  ]
}

export function normalizarReacaoCodice(chave, mesa) {
  const [r, err] = consultarCodice(chave, mesa)
  if (err) return [null, err]
  const mapa = (BUNDLE.mapas_canonicos || {}).passos_codice_lua || {}
  const reacoesOut = []
  const opsTotais = []
  for (const rc of r.reacoes || []) {
    const opsRc = []
    for (const p of rc.passos || []) {
      const opR = v11TraduzirPassoGenerico(p, mapa, `codice:${rc.carta}`)
      opsRc.push(opR)
      opsTotais.push(opR)
    }
    reacoesOut.push({
      carta: rc.carta,
      motivo: rc.motivo,
      operacoes: opsRc,
      eventos_em_cadeia: v11EventosDeOps(opsRc),
    })
  }
  return [
    {
      cenario: chave,
      reacoes: reacoesOut,
      total_reacoes: reacoesOut.length,
      operacoes_canonicas: opsTotais,
      proximas_cartas_tts: v11CollectProximas(opsTotais),
    },
    null,
  ]
}

export function compilarHabilidade(abilityId, contexto) {
  const [r, err] = ativarHabilidade(abilityId, contexto)
  if (err) return [null, err]
  if (!r.ok) {
    return [
      {
        ok: false,
        id: r.id,
        motivos: clone(r.motivos || []),
        custos_ops: [],
        efeitos_ops: [],
        eventos_em_cadeia: [],
      },
      null,
    ]
  }
  const mc = BUNDLE.mapas_canonicos || {}
  const mcust = mc.custos_habilidade || {}
  const mef = mc.efeitos_habilidade || {}
  const custosOps = (r.custos_aplicados || []).map(cu => v11TraduzirPassoGenerico(cu, mcust, `custo:${r.id}`))
  const efeitosOps = (r.efeitos || []).map(ef => v11TraduzirPassoGenerico(ef, mef, `efeito:${r.id}`))
  return [
    {
      ok: true,
      id: r.id,
      tts: r.tts,
      nome_carta: r.nome_carta,
      nome_habilidade: r.nome_habilidade,
      opcional: Boolean(r.opcional),
      custos_ops: custosOps,
      efeitos_ops: efeitosOps,
      registrar_uso: clone(r.registrar_uso),
      eventos_em_cadeia: v11EventosDeOps([...custosOps, ...efeitosOps]),
      aviso: r.aviso,
    },
    null,
  ]
}

export function planejarSpawnMonstro(tts, estadoMesa) {
  const m = (BOOK.world.monstros || {})[String(Number(tts))]
  if (!m) return [null, 'Monstro desconhecido']
  const mesa = estadoMesa && typeof estadoMesa === 'object' ? estadoMesa : {}
  const iniciais = typeof mesa.iniciais === 'number' && mesa.iniciais >= 1 && mesa.iniciais <= 6 ? Math.trunc(mesa.iniciais) : 1
  const [vidaRes] = avaliarMonstro(tts, { acao: 'calcular_vida', iniciais })
  const [apRes] = avaliarMonstro(tts, { acao: 'aparecer', investigadores: mesa.investigadores })
  const destino = apRes.destino
  let espacoResolvido = ''
  if (destino === 'espaco_instavel') {
    if (Array.isArray(mesa.instaveis) && typeof mesa.instaveis[0] === 'string') {
      espacoResolvido = mesa.instaveis[0]
    } else if (typeof mesa.cenario === 'string' && CENARIOS[mesa.cenario]) {
      espacoResolvido = CENARIOS[mesa.cenario].inicio
    }
  } else if (destino === 'maior_perdicao' && typeof mesa.espaco_maior_perdicao === 'string') {
    espacoResolvido = mesa.espaco_maior_perdicao
  } else if ((destino === 'rua_mais_proxima_lider' || destino === 'rua_mais_proxima_presa') && typeof mesa.rua_mais_proxima === 'string') {
    espacoResolvido = mesa.rua_mais_proxima
  }
  const p0 = apRes.passos && apRes.passos[0]
  const ops = [
    {
      op: 'spawn_monstro',
      card_tts: m.tts,
      nome: m.nome,
      destino_regra: destino,
      espaco: espacoResolvido,
      vida_total: vidaRes.vida_total || 0,
      encoberto: Boolean(p0 && p0.encoberto === true),
      enorme: Boolean(p0 && p0.enorme === true),
      elusivo: Boolean(p0 && p0.elusivo === true),
    },
  ]
  return [
    {
      tts: m.tts,
      nome: m.nome,
      destino_regra: destino,
      espaco: espacoResolvido,
      vida_total: vidaRes.vida_total || 0,
      espolio: Boolean(m.espolio === true),
      operacoes_canonicas: ops,
      passos: clone(apRes.passos),
      avisos: clone(apRes.avisos),
      eventos_em_cadeia: ['surgir_monstro'],
    },
    null,
  ]
}

export function resolverEventoMonstro(tts, tipoEvento, estadoMesa) {
  const m = (BOOK.world.monstros || {})[String(Number(tts))]
  if (!m) return [null, 'Monstro desconhecido']
  const mesa = estadoMesa && typeof estadoMesa === 'object' ? estadoMesa : {}
  const [evRes, eerr] = avaliarMonstro(tts, { acao: 'evento', evento: tipoEvento, dano: mesa.dano })
  if (eerr) return [null, eerr]
  const mmon = (BUNDLE.mapas_canonicos || {}).passos_monstro || {}
  const ops = []
  if (tipoEvento === 'apos_derrotar' && m.espolio === true) {
    ops.push({ op: 'alterar_espolio', acao: 'ganhar', quantidade: 1, fonte: 'regra_403_7' })
  }
  for (const p of evRes.passos || []) {
    ops.push(v11TraduzirPassoGenerico(p, mmon, `monstro:${m.tts}`))
  }
  return [
    {
      tts: m.tts,
      nome: m.nome,
      evento: tipoEvento,
      bloqueado: Boolean(evRes.bloqueado),
      motivo_bloqueio: evRes.motivo_bloqueio || '',
      operacoes_canonicas: ops,
      avisos: clone(evRes.avisos || []),
      eventos_em_cadeia: v11EventosDeOps(ops),
    },
    null,
  ]
}

export function despacharEvento(estadoMesa, evento) {
  if (!evento || typeof evento !== 'object' || (typeof evento.tipo !== 'string' && typeof evento.janela !== 'string')) {
    return [null, 'Informe evento com tipo ou janela']
  }
  const mesa = estadoMesa && typeof estadoMesa === 'object' ? estadoMesa : {}
  const evRaw = typeof evento.tipo === 'string' ? evento.tipo : evento.janela
  const [evCanon, janelas] = v11NormalizarEventoNome(evRaw)
  const invs = Array.isArray(mesa.investigadores) ? mesa.investigadores.slice() : []
  invs.sort((a, b) => sortStr(a.id ?? '', b.id ?? ''))

  const mc = BUNDLE.mapas_canonicos || {}
  const mcond = mc.passos_condicao || {}
  const mmon = mc.passos_monstro || {}
  const mef = mc.efeitos_habilidade || {}
  const mcust = mc.custos_habilidade || {}

  const habDisp = []
  const destaquesRaw = []
  const reacoesCond = []
  const opsAuto = []

  for (const inv of invs) {
    const seenHid = new Set()
    for (const jan of janelas) {
      const evJ = clone(evento)
      evJ.janela = jan
      const [av] = avisosHabilidades({
        investigador: inv.investigador,
        cartas: clone(inv.cartas || []),
        recursos: clone(inv.recursos || {}),
        estado: clone(inv.estado || {}),
        usos: clone(inv.usos || {}),
        evento: evJ,
      })
      if (av) {
        for (const h of av.disponiveis || []) {
          if (!seenHid.has(h.id)) {
            seenHid.add(h.id)
            destaquesRaw.push(h.tts)
            const cOps = (h.custos || []).map(cu => v11TraduzirPassoGenerico(cu, mcust, `custo:${h.id}`))
            const eOps = (h.efeitos || []).map(ef => v11TraduzirPassoGenerico(ef, mef, `efeito:${h.id}`))
            habDisp.push({
              investigador_id: String(inv.id ?? 'atual'),
              id: h.id,
              tts: h.tts,
              nome_carta: h.nome_carta,
              nome_habilidade: h.nome_habilidade,
              opcional: Boolean(h.opcional),
              janela: jan,
              custos_ops: cOps,
              efeitos_ops: eOps,
              aviso: h.aviso,
            })
          }
        }
      }
    }

    for (const cond of inv.condicoes_ativas || []) {
      if (cond && typeof cond === 'object' && cond.tts !== undefined) {
        const [cr] = avaliarCondicao(cond.tts, {
          lado: cond.lado,
          evento: evRaw,
          condicao: evento.condicao,
          ficha_mito: evento.ficha_mito,
          sucessos: evento.sucessos,
          dados: evento.dados,
          virada_nesta_fase: cond.virada_nesta_fase,
          tem_fatigado: cond.tem_fatigado,
          tem_bencao_sombria: cond.tem_bencao_sombria,
        })
        if (cr && ((cr.passos && cr.passos.length > 0) || cr.descartar || cr.virar !== '')) {
          const cOps = []
          for (const p of cr.passos || []) {
            const opC = v11TraduzirPassoGenerico(p, mcond, `condicao:${cr.tts}`)
            cOps.push(opC)
            opsAuto.push(opC)
          }
          reacoesCond.push({
            investigador_id: String(inv.id ?? 'atual'),
            tts: cr.tts,
            titulo: cr.titulo,
            virar: cr.virar,
            descartar: cr.descartar,
            operacoes: cOps,
            avisos: clone(cr.avisos || []),
          })
        }
      }
    }
  }

  const reacoesMon = []
  let evMon = evRaw
  if (evCanon === 'engajar_monstro') evMon = 'ao_engajar'
  else if (evCanon === 'derrotar_monstro') evMon = 'apos_derrotar'
  else if (evCanon === 'causar_dano_monstro') evMon = 'apos_dano_monstro'
  for (const mo of mesa.monstros || []) {
    if (mo && typeof mo === 'object' && mo.tts !== undefined) {
      const [mr] = avaliarMonstro(mo.tts, { acao: 'evento', evento: evMon, dano: evento.dano })
      if (mr && ((mr.passos && mr.passos.length > 0) || mr.bloqueado)) {
        const mOps = (mr.passos || []).map(p => v11TraduzirPassoGenerico(p, mmon, `monstro:${mr.tts}`))
        reacoesMon.push({
          id: String(mo.id ?? mr.tts),
          tts: mr.tts,
          bloqueado: Boolean(mr.bloqueado),
          motivo_bloqueio: mr.motivo_bloqueio || '',
          operacoes: mOps,
          avisos: clone(mr.avisos || []),
        })
      }
    }
  }

  const reacoesGlobais = []
  if (evCanon === 'colocar_perdicao' || evCanon === 'remover_perdicao') {
    if (typeof evento.perdicao_espaco === 'number' && evento.perdicao_espaco >= 4) {
      const [gr] = consultarCodice('global', {
        evento: { tipo: 'surto', espaco: evento.espaco || '', vizinhanca: evento.vizinhanca || '', perdicao_espaco: evento.perdicao_espaco },
      })
      if (gr) reacoesGlobais.push(...(gr.reacoes || []))
    }
    if (typeof evento.perdicao_vizinhanca === 'number') {
      const [ga] = consultarCodice('global', {
        evento: {
          tipo: 'anomalia',
          vizinhanca: evento.vizinhanca || '',
          perdicao_espaco: evento.perdicao_espaco || 0,
          perdicao_vizinhanca: evento.perdicao_vizinhanca,
          anomalia_ativa: evento.anomalia_ativa === true,
          nova_perdicao: evento.nova_perdicao || 0,
        },
      })
      if (ga) reacoesGlobais.push(...(ga.reacoes || []))
      if (evento.perdicao_vizinhanca >= 6) {
        const [gt] = consultarCodice('global', {
          evento: {
            tipo: 'terror',
            vizinhanca: evento.vizinhanca || '',
            perdicao_vizinhanca: evento.perdicao_vizinhanca,
            baralho_vazio: evento.baralho_vazio === true,
          },
        })
        if (gt) reacoesGlobais.push(...(gt.reacoes || []))
      }
    }
  }

  let reacoesCodice = []
  if (typeof mesa.cenario === 'string' && mesa.codice_estado && typeof mesa.codice_estado === 'object') {
    const [normC] = normalizarReacaoCodice(mesa.cenario, mesa.codice_estado)
    if (normC) reacoesCodice = normC.reacoes
  }

  return [
    {
      evento_recebido: evRaw,
      evento: evCanon,
      janelas_consultadas: janelas,
      operacoes_automaticas: opsAuto,
      habilidades_disponiveis: habDisp,
      destaques_cartas: sortUniqueNums(destaquesRaw),
      reacoes_condicoes: reacoesCond,
      reacoes_monstros: reacoesMon,
      reacoes_globais: reacoesGlobais,
      reacoes_codice: reacoesCodice,
      pausar_para_decisao: Boolean(habDisp.length > 0 || reacoesGlobais.length > 0 || reacoesCodice.length > 0),
    },
    null,
  ]
}

// ==================== MANIPULAÇÃO DE FACES E PÓS-TESTE (CONTRATO 0.1.0 · F01–F13) ====================

function manipNormAcao(raw) {
  const low = String(raw ?? '').trim().toLowerCase()
  if (low === 'feitiço' || low === 'feitico' || low === 'lancar_feitico') return 'feitico'
  return low
}

function manipOwnedInfo(estadoInv) {
  const owned = new Set()
  const lados = new Map()
  const add = item => {
    if (typeof item === 'number' && Number.isFinite(item)) {
      const n = Math.floor(item)
      owned.add(n)
      if (!lados.has(n)) lados.set(n, 'Face')
    } else if (item && typeof item === 'object' && item.tts != null) {
      const n = Math.floor(Number(item.tts))
      if (Number.isFinite(n)) {
        owned.add(n)
        lados.set(n, item.lado || 'Face')
      }
    }
  }
  if (Array.isArray(estadoInv?.cartas)) {
    for (const c of estadoInv.cartas) add(c)
  }
  if (estadoInv?.investigador != null) add(Number(estadoInv.investigador))
  return { owned, lados }
}

function manipNormalizarRecursos(estadoInv, owned) {
  const r = estadoInv?.recursos && typeof estadoInv.recursos === 'object' ? estadoInv.recursos : {}
  const maosMax = r.maos_max !== undefined && r.maos_max !== null ? Math.floor(Number(r.maos_max)) : (2 + (owned.has(43100) ? 1 : 0))
  let maosUsadas = 0
  if (r.maos_usadas !== undefined && r.maos_usadas !== null) {
    maosUsadas = Math.max(0, Math.floor(Number(r.maos_usadas)))
  } else if (r.maos_livres !== undefined && r.maos_livres !== null) {
    maosUsadas = Math.max(0, maosMax - Math.floor(Number(r.maos_livres)))
  }
  return {
    ...clone(r),
    pistas: Number(r.pistas) || 0,
    concentracoes: Array.isArray(r.concentracoes) ? clone(r.concentracoes) : [],
    maos_max: maosMax,
    maos_usadas: maosUsadas,
  }
}

function manipDetectCondicoes(estadoInv) {
  let abencoado = false
  let amaldicoado = false
  let fatigado = false
  for (const c of estadoInv?.condicoes_ativas || []) {
    if (!c || typeof c !== 'object') continue
    const t = Number(c.tts)
    const ld = c.lado || 'Face'
    if (t === 589700 && ld === 'Face') abencoado = true
    if (t === 589700 && ld === 'Back') amaldicoado = true
    if (t === 103200 && ld === 'Face') fatigado = true
  }
  const condsEst = Array.isArray(estadoInv?.estado?.condicoes) ? estadoInv.estado.condicoes : []
  if (condsEst.includes('Abençoado')) abencoado = true
  if (condsEst.includes('Amaldiçoado')) amaldicoado = true
  if (condsEst.includes('Fatigado')) fatigado = true
  return { abencoado, amaldicoado, fatigado }
}

function manipAvaliarFacesEstado(estadoInv, resultadoTeste) {
  const { owned, lados } = manipOwnedInfo(estadoInv)
  const rec = manipNormalizarRecursos(estadoInv, owned)
  const conds = manipDetectCondicoes(estadoInv)
  const tipoAcao = manipNormAcao(resultadoTeste.tipo_acao ?? resultadoTeste.acao ?? '')

  // Limiar de sucesso (regra especial de carta/investigador > condições > padrão 5)
  let limiar = 5
  if (typeof resultadoTeste.limiar === 'number' && Number.isFinite(resultadoTeste.limiar)) {
    limiar = Math.floor(resultadoTeste.limiar)
  } else if (typeof resultadoTeste.threshold === 'number' && Number.isFinite(resultadoTeste.threshold)) {
    limiar = Math.floor(resultadoTeste.threshold)
  } else if (owned.has(703700)) {
    // Rex Murphy: apenas 6+ vale sucesso e é imune a Abençoado/Amaldiçoado
    limiar = 6
  } else if (owned.has(565616)) {
    // Benção Sombria: 4+ vale sucesso e é imune a Abençoado/Amaldiçoado
    limiar = 4
  } else if (conds.abencoado) {
    limiar = 4
  } else if (conds.amaldicoado) {
    limiar = 6
  }

  // Seleção / cópias reservadas para verificar pontuação condicional (ex.: 565000 Espingarda, 45100 Mágica Verdadeira)
  const selRaw = Array.isArray(resultadoTeste.selected)
    ? resultadoTeste.selected
    : (Array.isArray(resultadoTeste.selecao) ? resultadoTeste.selecao : null)
  const selSet = selRaw !== null ? new Set(selRaw.map(x => {
    if (typeof x === 'number') return Math.floor(x)
    if (typeof x === 'string' && x.includes(':')) return Math.floor(Number(x.split(':')[0]))
    if (x && typeof x === 'object' && x.tts != null) return Math.floor(Number(x.tts))
    return x
  })) : null
  const resRaw = Array.isArray(resultadoTeste.copias_reservadas) ? resultadoTeste.copias_reservadas : []
  const resSet = new Set(resRaw.map(x => (typeof x === 'object' && x && x.tts != null) ? Math.floor(Number(x.tts)) : Math.floor(Number(x))).filter(Number.isFinite))
  const maosLivres = Math.max(0, rec.maos_max - rec.maos_usadas)

  let seisDuplo = false
  const ownedSorted = Array.from(owned).sort((a, b) => a - b)
  for (const tid of ownedSorted) {
    const info = BUNDLE.cartas_ativaveis[String(tid)]
    if (!info) continue
    for (const cl of info.clausulas_teste || []) {
      if (cl.efeito_tipo !== 'seis_vale_dois_sucessos') continue
      const acOk = cl.acao === 'qualquer' || cl.acao === tipoAcao
      if (!acOk) continue
      if (selSet !== null && !selSet.has(tid) && !selSet.has(cl.id)) continue
      const maosOk = resSet.has(tid) || (cl.maos || 0) <= maosLivres
      if (maosOk) {
        seisDuplo = true
        break
      }
    }
    if (seisDuplo) break
  }

  // Normalizar dados individuais mantendo identidade, geração, face natural e ajustes
  const rawDados = Array.isArray(resultadoTeste.dados) ? resultadoTeste.dados : null
  const rawFaces = Array.isArray(resultadoTeste.faces) ? resultadoTeste.faces : null
  const srcList = rawDados !== null ? rawDados : (rawFaces !== null ? rawFaces : [])

  const dados = []
  const facesNaturais = []
  const facesEfetivas = []
  const contribuicoes = []
  const alertasRegra = []
  let somaContrib = 0
  let temDadoFalha = false
  let dadoMenorQue6 = false
  let rolouUm = false
  let dadosAtivos = 0

  for (let i = 0; i < srcList.length; i++) {
    const item = srcList[i]
    let dieId = `d${i + 1}`
    let generation = 0
    let rolledFace = 1
    let adjustments = []
    let ativo = true
    let historico = null

    if (typeof item === 'number' && Number.isFinite(item)) {
      rolledFace = Math.floor(item)
    } else if (item && typeof item === 'object') {
      if (typeof item.dieId === 'string' && item.dieId !== '') dieId = item.dieId
      generation = typeof item.generation === 'number' && Number.isFinite(item.generation) ? Math.floor(item.generation) : 0
      rolledFace = typeof item.rolledFace === 'number' && Number.isFinite(item.rolledFace)
        ? Math.floor(item.rolledFace)
        : (typeof item.face === 'number' && Number.isFinite(item.face) ? Math.floor(item.face) : 1)
      adjustments = Array.isArray(item.adjustments)
        ? item.adjustments.map(a => ({
            fonte: String(a.fonte || ''),
            valor: Math.floor(Number(a.valor) || 0),
            geracao: Math.floor(Number(a.geracao ?? generation) || 0),
          }))
        : []
      ativo = item.ativo !== false
      if (Array.isArray(item.historico) && item.historico.length > 0) {
        historico = clone(item.historico)
      }
    }

    let delta = 0
    for (const a of adjustments) delta += a.valor
    const effectiveFace = rolledFace + delta
    const isSuccess = ativo ? (effectiveFace >= limiar) : false
    let successCount = 0
    if (ativo && isSuccess) {
      successCount = (seisDuplo && effectiveFace === 6) ? 2 : 1
    }
    if (ativo && effectiveFace > 6 && seisDuplo && !alertasRegra.includes('face_acima_6_gatilho_exato')) {
      alertasRegra.push('face_acima_6_gatilho_exato')
    }

    const row = {
      dieId,
      generation,
      rolledFace,
      adjustments,
      effectiveFace,
      isSuccess,
      successCount,
      ativo,
    }
    if (historico !== null) row.historico = historico
    dados.push(row)

    if (ativo) {
      dadosAtivos += 1
      facesNaturais.push(rolledFace)
      facesEfetivas.push(effectiveFace)
      contribuicoes.push(successCount)
      somaContrib += successCount
      if (!isSuccess) temDadoFalha = true
      if (effectiveFace < 6) dadoMenorQue6 = true
      if (effectiveFace === 1) rolouUm = true
    }
  }

  const sucessosExtras = typeof resultadoTeste.sucessos_extras === 'number' && Number.isFinite(resultadoTeste.sucessos_extras)
    ? Math.max(0, Math.floor(resultadoTeste.sucessos_extras))
    : 0
  const sucessos = somaContrib + sucessosExtras
  const passou = sucessos >= 1

  // Detectar ajustes obrigatórios pendentes na geração corrente (ex.: 704000 Tudo Faz Sentido)
  const obrigatoriosPendentes = []
  for (const tid of ownedSorted) {
    const info = BUNDLE.cartas_ativaveis[String(tid)]
    if (!info) continue
    for (const cl of info.clausulas_teste || []) {
      if (cl.papel !== 'ajuste_face' || cl.opcional !== false) continue
      if (cl.efeito_tipo !== 'somar_dado' || cl.quantidade_simbolica !== 'todos') continue
      const jans = Array.isArray(cl.janelas) ? cl.janelas : []
      if (!jans.includes('apos_rolar_dados')) continue
      if (cl.acao !== 'qualquer' && cl.acao !== tipoAcao) continue
      const pr = cl.prerequisitos || {}
      if (pr.lado_ativo !== undefined && lados.get(tid) !== pr.lado_ativo) continue
      const pendentes = []
      for (const d of dados) {
        if (!d.ativo) continue
        const jaAplicado = d.adjustments.some(a => a.fonte === cl.id && a.geracao === d.generation)
        if (!jaAplicado) pendentes.push(d.dieId)
      }
      if (pendentes.length > 0) {
        obrigatoriosPendentes.push({
          id: cl.id,
          tts: tid,
          papel: cl.papel,
          efeito_tipo: cl.efeito_tipo,
          valor: cl.valor || 1,
          quantidade: cl.quantidade_simbolica,
          dieIds_pendentes: pendentes,
        })
      }
    }
  }
  obrigatoriosPendentes.sort((a, b) => sortStr(a.id, b.id))

  return {
    owned,
    rec,
    conds,
    tipoAcao,
    limiar,
    seisDuplo,
    dados,
    dadosRolados: dadosAtivos,
    facesNaturais,
    facesEfetivas,
    contribuicoes,
    sucessosExtras,
    sucessos,
    passou,
    temDadoFalha,
    dadoMenorQue6,
    rolouUm,
    obrigatoriosPendentes,
    alertasRegra,
    resSet,
  }
}

function manipMotivoRecusa(motivos) {
  const list = Array.isArray(motivos) ? motivos : []
  if (list.includes('mandatory_pending')) return 'mandatory_pending'
  if (list.includes('alvos_elegiveis_insuficientes')) return 'unsupported_rule'
  if (list.includes('limite_atingido')) return 'already_used'
  if (list.includes('custo_insuficiente:maos')) return 'hands_exceeded'
  if (list.some(m => m.startsWith('custo_insuficiente:'))) return 'cost_unavailable'
  if (list.includes('janela_incompativel')) return 'invalid_window'
  if (list.includes('prerequisito:dado_menor_que_6') || list.includes('carta_ausente')) return 'invalid_target'
  return list.length > 0 ? 'invalid_target' : 'invalid_target'
}

function manipParseAlvo(item) {
  if (typeof item === 'string') return { dieId: item, generation: null }
  if (item && typeof item === 'object' && typeof item.dieId === 'string') {
    const g = typeof item.generation === 'number' && Number.isFinite(item.generation) ? Math.floor(item.generation) : null
    return { dieId: item.dieId, generation: g }
  }
  return { dieId: null, generation: null }
}

function manipSnapshotResumo(evalRes) {
  const out = {
    limiar: evalRes.limiar,
    dados_rolados: evalRes.dadosRolados,
    dados: clone(evalRes.dados),
    faces_naturais: clone(evalRes.facesNaturais),
    faces_efetivas: clone(evalRes.facesEfetivas),
    contribuicoes: clone(evalRes.contribuicoes),
    sucessos_extras: evalRes.sucessosExtras,
    sucessos: evalRes.sucessos,
    passou: evalRes.passou,
    tem_dado_falha: evalRes.temDadoFalha,
    dado_menor_que_6: evalRes.dadoMenorQue6,
    rolou_um: evalRes.rolouUm,
    obrigatorios_pendentes: clone(evalRes.obrigatoriosPendentes),
  }
  if (evalRes.alertasRegra.length > 0) out.alertas_regra = clone(evalRes.alertasRegra)
  return out
}

export function resolverPosTeste(estadoInv, resultadoTeste) {
  if (!estadoInv || typeof estadoInv !== 'object' || !resultadoTeste || typeof resultadoTeste !== 'object') {
    return [null, 'Informe estado_inv e resultado_teste']
  }

  const temFaces = Array.isArray(resultadoTeste.faces) || Array.isArray(resultadoTeste.dados)
  if (PROJECAO_MANIPULACAO_VERSAO >= 1 && temFaces) {
    const ev = manipAvaliarFacesEstado(estadoInv, resultadoTeste)
    const opcoesRerrolagem = []
    if (ev.temDadoFalha && ev.rec.concentracoes.length > 0) {
      opcoesRerrolagem.push({
        tipo: 'foco',
        custo_extra_fatigado: ev.conds.fatigado,
        ops: [{ op: 'descartar_concentracao', quantidade: 1 }, { op: 'rerrolar_dado', quantidade: 1 }],
        eventos_em_cadeia: ['gastar_concentracao', 'rerrolar_dado'],
      })
    }
    if (ev.temDadoFalha && ev.rec.pistas > 0) {
      opcoesRerrolagem.push({
        tipo: 'pista',
        ops: [{ op: 'alterar_pista', acao: 'gastar', quantidade: 1 }, { op: 'rerrolar_dado', quantidade: 1 }],
        eventos_em_cadeia: ['rerrolar_dado'],
      })
    }

    const baseEv = {
      dados_rolados: ev.dadosRolados,
      sucessos: ev.sucessos,
      falhou: !ev.passou,
      passou: ev.passou,
      proficiencia: resultadoTeste.proficiencia,
      tipo_acao: ev.tipoAcao || resultadoTeste.tipo_acao,
      faces: ev.facesEfetivas,
      limiar: ev.limiar,
      tem_dado_falha: ev.temDadoFalha,
      dado_menor_que_6: ev.dadoMenorQue6,
      rolou_um: ev.rolouUm,
      dieIds: Array.isArray(resultadoTeste.dieIds) ? clone(resultadoTeste.dieIds) : [],
    }

    const jansPos = !ev.passou ? ['apos_rolar_dados', 'ao_falhar_teste'] : ['apos_rolar_dados']
    const habMap = new Map()
    const destaquesRaw = []
    for (const jt of jansPos) {
      const [d] = despacharEvento({ investigadores: [estadoInv] }, { ...baseEv, tipo: jt })
      if (d) {
        for (const h of d.habilidades_disponiveis || []) {
          if (!habMap.has(h.id)) {
            habMap.set(h.id, h)
            destaquesRaw.push(h.tts)
          }
        }
      }
    }
    const habilidadesPosRolagem = Array.from(habMap.values()).sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id, b.id)))

    const confirmacaoBloqueada = ev.obrigatoriosPendentes.length > 0
    let reacoesCondicoesConfirmacao = []
    let operacoesConfirmacao = []
    let reacoesConfirmacao = []
    if (!confirmacaoBloqueada) {
      const evFim = !ev.passou ? 'apos_falhar_teste' : 'apos_passar_teste'
      const [dispFim] = despacharEvento({ investigadores: [estadoInv] }, { ...baseEv, tipo: evFim })
      if (dispFim) {
        reacoesCondicoesConfirmacao = dispFim.reacoes_condicoes || []
        operacoesConfirmacao = dispFim.operacoes_automaticas || []
        reacoesConfirmacao = (dispFim.habilidades_disponiveis || []).slice().sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id, b.id)))
      }
    }

    const out = {
      projecao_manipulacao_versao: PROJECAO_MANIPULACAO_VERSAO,
      limiar: ev.limiar,
      dados_rolados: ev.dadosRolados,
      dados: ev.dados,
      faces_naturais: ev.facesNaturais,
      faces_efetivas: ev.facesEfetivas,
      contribuicoes: ev.contribuicoes,
      sucessos_extras: ev.sucessosExtras,
      sucessos: ev.sucessos,
      passou: ev.passou,
      tem_dado_falha: ev.temDadoFalha,
      dado_menor_que_6: ev.dadoMenorQue6,
      rolou_um: ev.rolouUm,
      obrigatorios_pendentes: ev.obrigatoriosPendentes,
      confirmacao_bloqueada: confirmacaoBloqueada,
      opcoes_rerrolagem: opcoesRerrolagem,
      habilidades_pos_rolagem: habilidadesPosRolagem,
      reacoes_confirmacao: reacoesConfirmacao,
      reacoes_condicoes_confirmacao: reacoesCondicoesConfirmacao,
      operacoes_confirmacao: operacoesConfirmacao,
      destaques_cartas: sortUniqueNums(destaquesRaw),
    }
    if (confirmacaoBloqueada) out.recusa_confirmacao = 'mandatory_pending'
    if (ev.alertasRegra.length > 0) out.alertas_regra = ev.alertasRegra
    return [out, null]
  }

  const dados = Number(resultadoTeste.dados_rolados) || 0
  const suc = Number(resultadoTeste.sucessos) || 0
  const falhou = suc === 0
  const temFalha = dados > suc
  const rec = estadoInv.recursos && typeof estadoInv.recursos === 'object' ? estadoInv.recursos : {}
  const conc = Array.isArray(rec.concentracoes) ? rec.concentracoes : []
  const pistas = Number(rec.pistas) || 0
  const temFatigado = (estadoInv.condicoes_ativas || []).some(c => c && c.tts === 103200 && c.lado === 'Face')

  const opcoesRerrolagem = []
  if (temFalha && conc.length > 0) {
    opcoesRerrolagem.push({
      tipo: 'foco',
      custo_extra_fatigado: temFatigado,
      ops: [{ op: 'descartar_concentracao', quantidade: 1 }, { op: 'rerrolar_dado', quantidade: 1 }],
      eventos_em_cadeia: ['gastar_concentracao', 'rerrolar_dado'],
    })
  }
  if (temFalha && pistas > 0) {
    opcoesRerrolagem.push({
      tipo: 'pista',
      ops: [{ op: 'alterar_pista', acao: 'gastar', quantidade: 1 }, { op: 'rerrolar_dado', quantidade: 1 }],
      eventos_em_cadeia: ['rerrolar_dado'],
    })
  }

  const evPos = falhou ? 'ao_falhar_teste' : 'apos_rolar_dados'
  const [dispPos] = despacharEvento({ investigadores: [estadoInv] }, {
    tipo: evPos,
    dados_rolados: dados,
    sucessos: suc,
    falhou,
    proficiencia: resultadoTeste.proficiencia,
    tipo_acao: resultadoTeste.tipo_acao,
    tem_dado_falha: temFalha,
  })
  const evFim = falhou ? 'apos_falhar_teste' : 'apos_passar_teste'
  const [dispFim] = despacharEvento({ investigadores: [estadoInv] }, {
    tipo: evFim,
    dados_rolados: dados,
    sucessos: suc,
    falhou,
    passou: !falhou,
  })

  return [
    {
      dados_rolados: dados,
      sucessos: suc,
      passou: !falhou,
      tem_dado_falha: temFalha,
      opcoes_rerrolagem: opcoesRerrolagem,
      habilidades_pos_rolagem: dispPos ? dispPos.habilidades_disponiveis : [],
      reacoes_condicoes_confirmacao: dispFim ? dispFim.reacoes_condicoes : [],
      operacoes_confirmacao: dispFim ? dispFim.operacoes_automaticas : [],
      destaques_cartas: dispPos ? dispPos.destaques_cartas : [],
    },
    null,
  ]
}

export function aplicarManipulacaoTeste(estadoInv, estadoTeste, acao) {
  if (!estadoInv || typeof estadoInv !== 'object' || !estadoTeste || typeof estadoTeste !== 'object' || !acao || typeof acao !== 'object') {
    return [null, 'Informe estado_inv, estado_teste e acao']
  }
  const antesEval = manipAvaliarFacesEstado(estadoInv, estadoTeste)
  const antesSnap = manipSnapshotResumo(antesEval)
  const tipo = String(acao.tipo || '')
  const estNorm = estadoInv.estado && typeof estadoInv.estado === 'object' ? estadoInv.estado : {}

  const fail = (recusa, motivos, extra = {}) => [
    {
      ok: false,
      acao: tipo,
      recusa,
      motivos: Array.isArray(motivos) ? motivos : [recusa],
      inalterado: true,
      sorteios_extras: 0,
      pistas_gastas: 0,
      concentracoes_gastas: 0,
      usos_registrados: [],
      eventos_emitidos: [],
      antes: antesSnap,
      depois: clone(antesSnap),
      ...extra,
    },
    null,
  ]

  const compilarComReserva = (hid, janela) => {
    const hSpec = (HABILIDADES.habilidades || {})[hid]
    const maosCarta = hSpec ? (hSpec.custos || []).reduce((s, c) => s + (c.tipo === 'maos' ? Number(c.quantidade || 0) : 0), 0) : 0
    const recCtx = clone(antesEval.rec)
    if (hSpec && antesEval.resSet.has(hSpec.tts) && maosCarta > 0) {
      recCtx.maos_usadas = Math.max(0, recCtx.maos_usadas - maosCarta)
    }
    return compilarHabilidade(hid, {
      investigador: estadoInv.investigador,
      cartas: clone(estadoInv.cartas || []),
      recursos: recCtx,
      estado: clone(estNorm),
      usos: clone(estadoInv.usos || {}),
      evento: {
        janela,
        ator: 'proprio',
        tipo_acao: antesEval.tipoAcao || estadoTeste.tipo_acao,
        proficiencia: estadoTeste.proficiencia,
        dados_rolados: antesEval.dadosRolados,
        sucessos: antesEval.sucessos,
        falhou: !antesEval.passou,
        passou: antesEval.passou,
        faces: antesEval.facesEfetivas,
        limiar: antesEval.limiar,
        tem_dado_falha: antesEval.temDadoFalha,
        dado_menor_que_6: antesEval.dadoMenorQue6,
        rolou_um: antesEval.rolouUm,
      },
    })
  }

  const acharHabilidadeCarta = (cartaTts, janelasAlvo, tiposEf) => {
    const cSpec = (HABILIDADES.cartas || {})[String(Math.floor(Number(cartaTts)))]
    if (!cSpec) return null
    for (const hid of cSpec.habilidades || []) {
      const h = (HABILIDADES.habilidades || {})[hid]
      if (!h) continue
      const janOk = (h.janelas || []).some(j => janelasAlvo.includes(j))
      const efOk = !tiposEf || (h.efeitos || []).some(e => tiposEf.includes(e.tipo))
      if (janOk && efOk) return hid
    }
    return null
  }

  const byDieId = new Map()
  for (let i = 0; i < antesEval.dados.length; i++) {
    byDieId.set(antesEval.dados[i].dieId, i)
  }

  const validarListaAlvos = (rawTargets, exigirMenor6) => {
    if (!Array.isArray(rawTargets) || rawTargets.length === 0) {
      return { ok: false, motivos: ['alvo_ausente'] }
    }
    const indices = []
    const seen = new Set()
    for (const item of rawTargets) {
      const { dieId, generation } = manipParseAlvo(item)
      if (!dieId || !byDieId.has(dieId)) return { ok: false, motivos: ['dado_inexistente'] }
      if (seen.has(dieId)) return { ok: false, motivos: ['dado_duplicado'] }
      seen.add(dieId)
      const idx = byDieId.get(dieId)
      const d = antesEval.dados[idx]
      if (!d.ativo) return { ok: false, motivos: ['dado_inativo'] }
      if (generation !== null && generation !== d.generation) return { ok: false, motivos: ['geracao_incompativel'] }
      if (exigirMenor6 && d.effectiveFace >= 6) return { ok: false, motivos: ['dado_nao_menor_que_6'] }
      indices.push(idx)
    }
    return { ok: true, indices }
  }

  if (tipo === 'confirmar') {
    if (antesEval.obrigatoriosPendentes.length > 0) {
      return fail('mandatory_pending', ['mandatory_pending'], {
        obrigatorios_pendentes: clone(antesEval.obrigatoriosPendentes),
      })
    }
    const evFim = !antesEval.passou ? 'apos_falhar_teste' : 'apos_passar_teste'
    const [dispFim] = despacharEvento({ investigadores: [estadoInv] }, {
      tipo: evFim,
      dados_rolados: antesEval.dadosRolados,
      sucessos: antesEval.sucessos,
      falhou: !antesEval.passou,
      passou: antesEval.passou,
      proficiencia: estadoTeste.proficiencia,
      tipo_acao: antesEval.tipoAcao || estadoTeste.tipo_acao,
      faces: antesEval.facesEfetivas,
      limiar: antesEval.limiar,
      tem_dado_falha: antesEval.temDadoFalha,
      dado_menor_que_6: antesEval.dadoMenorQue6,
      rolou_um: antesEval.rolouUm,
    })
    const reacoesConf = (dispFim?.habilidades_disponiveis || []).slice().sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id, b.id)))
    return [
      {
        ok: true,
        acao: tipo,
        inalterado: false,
        sorteios_extras: 0,
        pistas_gastas: 0,
        concentracoes_gastas: 0,
        usos_registrados: [],
        eventos_emitidos: ['result_confirmed', 'test_closed'],
        antes: antesSnap,
        depois: clone(antesSnap),
        confirmacao: {
          status: 'resolved',
          passou: antesEval.passou,
          sucessos: antesEval.sucessos,
          contribuicoes: clone(antesEval.contribuicoes),
          sucessos_extras: antesEval.sucessosExtras,
          saldo_sucessos: antesEval.sucessos,
          reacoes_confirmacao: reacoesConf,
          reacoes_condicoes_confirmacao: dispFim ? (dispFim.reacoes_condicoes || []) : [],
          operacoes_confirmacao: dispFim ? (dispFim.operacoes_automaticas || []) : [],
        },
      },
      null,
    ]
  }

  if (tipo === 'ativar') {
    const hid = typeof acao.habilidade_id === 'string'
      ? acao.habilidade_id
      : acharHabilidadeCarta(acao.carta_tts, ['apos_rolar_dados', 'ao_falhar_teste'], ['somar_dado', 'mudar_dado', 'adicionar_sucessos'])
    if (!hid) return fail('invalid_target', ['habilidade_nao_encontrada'])
    const hSpec = (HABILIDADES.habilidades || {})[hid]
    if (!hSpec) return fail('invalid_target', ['habilidade_desconhecida'])

    const janEsc = typeof acao.janela === 'string'
      ? acao.janela
      : ((hSpec.janelas || []).includes('apos_rolar_dados') ? 'apos_rolar_dados' : ((hSpec.janelas || [])[0] || 'apos_rolar_dados'))
    const [plan] = compilarComReserva(hid, janEsc)
    if (!plan || !plan.ok) {
      const mots = plan?.motivos || ['habilidade_indisponivel']
      return fail(manipMotivoRecusa(mots), mots)
    }

    const efSoma = (hSpec.efeitos || []).find(e => e.tipo === 'somar_dado')
    const efAddSuc = (hSpec.efeitos || []).find(e => e.tipo === 'adicionar_sucessos')
    if (efAddSuc && !efSoma) {
      const addQ = typeof efAddSuc.quantidade === 'number' ? Math.floor(efAddSuc.quantidade) : 0
      if (addQ <= 0) return fail('unsupported_rule', ['quantidade_sucessos_simbolica'])
      const proxEstado = {
        ...clone(estadoTeste),
        dados: clone(antesEval.dados),
        sucessos_extras: antesEval.sucessosExtras + addQ,
      }
      const depEval = manipAvaliarFacesEstado(estadoInv, proxEstado)
      const usosReg = plan.registrar_uso && plan.registrar_uso.escopo !== 'nenhum' ? [clone(plan.registrar_uso)] : []
      return [
        {
          ok: true,
          acao: tipo,
          habilidade_id: hid,
          inalterado: false,
          sorteios_extras: 0,
          pistas_gastas: 0,
          concentracoes_gastas: 0,
          usos_registrados: usosReg,
          eventos_emitidos: ['successes_added', ...(usosReg.length ? ['usage_recorded'] : [])],
          antes: antesSnap,
          depois: manipSnapshotResumo(depEval),
        },
        null,
      ]
    }
    if (!efSoma) return fail('unsupported_rule', ['efeito_nao_suportado_em_manipulacao'])

    const valor = Math.floor(Number(efSoma.valor) || 1)
    const qtd = efSoma.quantidade
    const exigirMenor6 = Boolean((hSpec.prerequisitos || {}).dado_menor_que_6)
    let alvosIdx = []

    if (qtd === 'todos') {
      for (let i = 0; i < antesEval.dados.length; i++) {
        const d = antesEval.dados[i]
        if (!d.ativo) continue
        const ja = d.adjustments.some(a => a.fonte === hid && a.geracao === d.generation)
        if (!ja) alvosIdx.push(i)
      }
      if (alvosIdx.length === 0) {
        return fail('already_used', ['ja_aplicado_na_geracao_atual'])
      }
    } else {
      const rawT = Array.isArray(acao.dieIds) ? acao.dieIds : (Array.isArray(acao.targets) ? acao.targets : [])
      const valRes = validarListaAlvos(rawT, exigirMenor6)
      if (!valRes.ok) return fail('invalid_target', valRes.motivos)
      alvosIdx = valRes.indices

      if (typeof qtd === 'number') {
        if (alvosIdx.length !== Math.floor(qtd)) {
          return fail('invalid_target', ['quantidade_alvos_incompativel'])
        }
      } else if (qtd === 'igual_perdicao_espaco') {
        const doom = Math.floor(Number(estNorm.espaco_perdicao) || 0)
        const elegiveis = antesEval.dados.filter(d => d.ativo && (!exigirMenor6 || d.effectiveFace < 6)).length
        if (doom <= 0) return fail('cost_unavailable', ['espaco_sem_perdicao'])
        if (elegiveis < doom) {
          return fail('unsupported_rule', ['alvos_elegiveis_insuficientes'], { decisao_assistida: true })
        }
        if (alvosIdx.length !== doom) {
          return fail('invalid_target', ['quantidade_alvos_exata_exigida'])
        }
      } else if (qtd === 'ate_perdicao_espaco') {
        const doom = Math.floor(Number(estNorm.espaco_perdicao) || 0)
        if (doom <= 0 || alvosIdx.length > doom) return fail('invalid_target', ['quantidade_alvos_excede_perdicao'])
      } else if (qtd === 'ate_pistas_vizinhanca') {
        const pistasViz = Math.floor(Number(estNorm.vizinhanca_pistas) || 0)
        if (pistasViz <= 0 || alvosIdx.length > pistasViz) return fail('invalid_target', ['quantidade_alvos_excede_pistas'])
      } else {
        return fail('unsupported_rule', ['politica_quantidade_desconhecida'])
      }
    }

    const novosDados = clone(antesEval.dados)
    for (const idx of alvosIdx) {
      novosDados[idx].adjustments.push({
        fonte: hid,
        valor,
        geracao: novosDados[idx].generation,
      })
    }
    const proxEstado = { ...clone(estadoTeste), dados: novosDados }
    const depEval = manipAvaliarFacesEstado(estadoInv, proxEstado)
    const usosReg = plan.registrar_uso && plan.registrar_uso.escopo !== 'nenhum' ? [clone(plan.registrar_uso)] : []
    return [
      {
        ok: true,
        acao: tipo,
        habilidade_id: hid,
        inalterado: false,
        sorteios_extras: 0,
        pistas_gastas: 0,
        concentracoes_gastas: 0,
        usos_registrados: usosReg,
        eventos_emitidos: ['face_changed', ...(usosReg.length ? ['usage_recorded'] : [])],
        antes: antesSnap,
        depois: manipSnapshotResumo(depEval),
      },
      null,
    ]
  }

  if (tipo === 'substituir_rerrolagem') {
    if (
      acao.evento_ja_substituido === true ||
      (Array.isArray(acao.substituicoes) && acao.substituicoes.length > 1) ||
      (Array.isArray(acao.replaceWith) && acao.replaceWith.length > 1)
    ) {
      return fail('unsupported_rule', ['conflito_substituicao'])
    }
    const origem = acao.origem_rerrolagem ?? acao.rerollSource
    let pistasGastas = 0
    let concGastas = 0
    const usosReg = []

    if (origem === 'token.clue' || origem === 'pista') {
      if (!antesEval.temDadoFalha) return fail('invalid_target', ['sem_dado_falha_para_rerrolar'])
      if (antesEval.rec.pistas < 1) return fail('cost_unavailable', ['custo_insuficiente:pista'])
      pistasGastas = 1
    } else if (origem === 'token.focus' || origem === 'foco') {
      if (!antesEval.temDadoFalha) return fail('invalid_target', ['sem_dado_falha_para_rerrolar'])
      if (antesEval.rec.concentracoes.length < 1) return fail('cost_unavailable', ['custo_insuficiente:concentracao'])
      concGastas = 1
    } else if (typeof origem === 'number' && Number.isFinite(origem)) {
      const srcHid = acharHabilidadeCarta(origem, ['apos_rolar_dados', 'ao_falhar_teste'], ['rerrolar_dados'])
      if (!srcHid) return fail('invalid_target', ['origem_rerrolagem_invalida'])
      const [srcPlan] = compilarComReserva(srcHid, 'apos_rolar_dados')
      if (!srcPlan || !srcPlan.ok) {
        const mots = srcPlan?.motivos || ['origem_rerrolagem_indisponivel']
        return fail(manipMotivoRecusa(mots), mots)
      }
      if (srcPlan.registrar_uso && srcPlan.registrar_uso.escopo !== 'nenhum') {
        usosReg.push(clone(srcPlan.registrar_uso))
      }
    } else {
      return fail('invalid_target', ['origem_rerrolagem_ausente'])
    }

    const repHid = typeof acao.habilidade_id === 'string'
      ? acao.habilidade_id
      : acharHabilidadeCarta(acao.carta_tts ?? acao.replaceWith ?? 708900, ['ao_rerrolar_dado'], ['somar_dado'])
    if (!repHid) return fail('invalid_target', ['substituicao_nao_encontrada'])
    const repSpec = (HABILIDADES.habilidades || {})[repHid]
    const [repPlan] = compilarComReserva(repHid, 'ao_rerrolar_dado')
    if (!repPlan || !repPlan.ok) {
      const mots = repPlan?.motivos || ['substituicao_indisponivel']
      return fail(manipMotivoRecusa(mots), mots)
    }

    const rawT = Array.isArray(acao.dieIds) ? acao.dieIds : (Array.isArray(acao.targets) ? acao.targets : [])
    const valRes = validarListaAlvos(rawT, true)
    if (!valRes.ok) return fail('invalid_target', valRes.motivos)
    if (valRes.indices.length !== 1) return fail('invalid_target', ['quantidade_alvos_incompativel'])

    const efSoma = (repSpec?.efeitos || []).find(e => e.tipo === 'somar_dado')
    const valor = Math.floor(Number(efSoma?.valor) || 1)
    const novosDados = clone(antesEval.dados)
    const idx = valRes.indices[0]
    novosDados[idx].adjustments.push({
      fonte: repHid,
      valor,
      geracao: novosDados[idx].generation,
    })
    if (repPlan.registrar_uso && repPlan.registrar_uso.escopo !== 'nenhum') {
      usosReg.push(clone(repPlan.registrar_uso))
    }
    const proxEstado = { ...clone(estadoTeste), dados: novosDados }
    const depEval = manipAvaliarFacesEstado(estadoInv, proxEstado)
    return [
      {
        ok: true,
        acao: tipo,
        habilidade_id: repHid,
        origem_rerrolagem: origem,
        inalterado: false,
        sorteios_extras: 0,
        pistas_gastas: pistasGastas,
        concentracoes_gastas: concGastas,
        usos_registrados: usosReg,
        eventos_emitidos: ['reroll_proposed', 'reroll_replaced', 'face_changed', 'usage_recorded'],
        antes: antesSnap,
        depois: manipSnapshotResumo(depEval),
      },
      null,
    ]
  }

  if (tipo === 'rerrolar') {
    const origem = acao.origem_rerrolagem ?? acao.rerollSource ?? 'token.clue'
    let pistasGastas = 0
    let concGastas = 0
    const usosReg = []
    if (origem === 'token.clue' || origem === 'pista') {
      if (!antesEval.temDadoFalha) return fail('invalid_target', ['sem_dado_falha_para_rerrolar'])
      if (antesEval.rec.pistas < 1) return fail('cost_unavailable', ['custo_insuficiente:pista'])
      pistasGastas = 1
    } else if (origem === 'token.focus' || origem === 'foco') {
      if (!antesEval.temDadoFalha) return fail('invalid_target', ['sem_dado_falha_para_rerrolar'])
      if (antesEval.rec.concentracoes.length < 1) return fail('cost_unavailable', ['custo_insuficiente:concentracao'])
      concGastas = 1
    } else if (typeof origem === 'number' && Number.isFinite(origem)) {
      const srcHid = acharHabilidadeCarta(origem, ['apos_rolar_dados', 'ao_falhar_teste'], ['rerrolar_dados'])
      if (!srcHid) return fail('invalid_target', ['origem_rerrolagem_invalida'])
      const [srcPlan] = compilarComReserva(srcHid, 'apos_rolar_dados')
      if (!srcPlan || !srcPlan.ok) {
        const mots = srcPlan?.motivos || ['origem_rerrolagem_indisponivel']
        return fail(manipMotivoRecusa(mots), mots)
      }
      if (srcPlan.registrar_uso && srcPlan.registrar_uso.escopo !== 'nenhum') {
        usosReg.push(clone(srcPlan.registrar_uso))
      }
    } else {
      return fail('invalid_target', ['origem_rerrolagem_ausente'])
    }

    const rawT = Array.isArray(acao.dieIds) ? acao.dieIds : (Array.isArray(acao.targets) ? acao.targets : [])
    const novasFaces = Array.isArray(acao.novas_faces) ? acao.novas_faces : []
    const valRes = validarListaAlvos(rawT, false)
    if (!valRes.ok) return fail('invalid_target', valRes.motivos)
    if (novasFaces.length !== valRes.indices.length || !novasFaces.every(n => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 6)) {
      return fail('invalid_target', ['novas_faces_invalidas'])
    }

    const novosDados = clone(antesEval.dados)
    for (let k = 0; k < valRes.indices.length; k++) {
      const idx = valRes.indices[k]
      const d = novosDados[idx]
      const hist = Array.isArray(d.historico) ? d.historico : []
      hist.push({
        generation: d.generation,
        rolledFace: d.rolledFace,
        effectiveFace: d.effectiveFace,
        adjustments: clone(d.adjustments),
      })
      d.historico = hist
      d.generation = d.generation + 1
      d.rolledFace = novasFaces[k]
      // Ajustes instantâneos da geração anterior não são transportados para a nova geração (R08)
      d.adjustments = []
    }

    const proxEstado = { ...clone(estadoTeste), dados: novosDados }
    const depEval = manipAvaliarFacesEstado(estadoInv, proxEstado)
    const [dispPosRer] = despacharEvento({ investigadores: [estadoInv] }, {
      tipo: 'apos_rerrolar_dado',
      dados_rolados: depEval.dadosRolados,
      sucessos: depEval.sucessos,
      falhou: !depEval.passou,
      passou: depEval.passou,
      proficiencia: estadoTeste.proficiencia,
      tipo_acao: depEval.tipoAcao || estadoTeste.tipo_acao,
      faces: depEval.facesEfetivas,
      limiar: depEval.limiar,
      tem_dado_falha: depEval.temDadoFalha,
      dado_menor_que_6: depEval.dadoMenorQue6,
      rolou_um: depEval.rolouUm,
    })
    const reacoesPosRer = (dispPosRer?.habilidades_disponiveis || []).slice().sort((a, b) => (a.tts !== b.tts ? a.tts - b.tts : sortStr(a.id, b.id)))
    return [
      {
        ok: true,
        acao: tipo,
        origem_rerrolagem: origem,
        inalterado: false,
        sorteios_extras: valRes.indices.length,
        pistas_gastas: pistasGastas,
        concentracoes_gastas: concGastas,
        usos_registrados: usosReg,
        eventos_emitidos: ['reroll_proposed', 'dice_rolled', ...(usosReg.length ? ['usage_recorded'] : [])],
        antes: antesSnap,
        depois: manipSnapshotResumo(depEval),
        reacoes_pos_rerrolagem: reacoesPosRer,
      },
      null,
    ]
  }

  return fail('unsupported_rule', ['acao_manipulacao_desconhecida'])
}

export function processarFichaMitoCompleto(estado, ficha) {
  const [baseRes, err] = processarFichaMito(estado, ficha)
  if (err) return [null, err]
  const tipo = ficha.tipo
  const mc = BUNDLE.mapas_canonicos || {}
  const ops = []
  let mancheteRes = null
  let acertoRes = null

  if (tipo === 'perdicao') ops.push({ op: 'colocar_perdicao', origem: 'topo_eventos', quantidade: 1 })
  else if (tipo === 'pista') ops.push({ op: 'fazer_aparecer_pista', origem: 'topo_eventos', quantidade: 1 })
  else if (tipo === 'monstro') ops.push({ op: 'spawn_monstro', origem: 'topo_baralho_monstros', quantidade: 1 })
  else if (tipo === 'explosao_portais') ops.push({ op: 'explosao_portais', quantidade: 1 })
  else if (tipo === 'terror') ops.push({ op: 'espalhar_terror', origem: 'topo_eventos', quantidade: 1 })
  else if (tipo === 'manchete') {
    if (ficha.carta_tts !== undefined) {
      const [mr] = avaliarManchete(ficha.carta_tts, ficha.contexto_manchete || {})
      mancheteRes = mr || null
      if (mancheteRes) {
        for (const p of mancheteRes.passos || []) {
          ops.push(v11TraduzirPassoGenerico(p, mc.passos_manchete, `manchete:${ficha.carta_tts}`))
        }
      }
    } else {
      ops.push({ op: 'comprar_carta', baralho: 'Manchetes', quantidade: 1 })
    }
  } else if (tipo === 'acerto_contas') {
    if (estado.mesa_acerto && typeof estado.mesa_acerto === 'object') {
      const [ar] = acertoCenario(estado.cenario, estado.mesa_acerto)
      acertoRes = ar || null
      if (acertoRes) {
        for (const p of acertoRes) {
          ops.push(v11TraduzirPassoGenerico(p, mc.passos_encontro, 'acerto_cenario'))
        }
      }
    }
    const [dispAc] = despacharEvento(estado, { tipo: 'acerto_de_contas' })
    if (dispAc) ops.push(...(dispAc.operacoes_automaticas || []))
  }

  const out = {
    cenario: baseRes.cenario,
    tipo,
    operacoes_canonicas: ops,
    avisos_gatilhos: baseRes.avisos_gatilhos,
    destaques_cartas: baseRes.destaques_cartas,
  }
  if (mancheteRes !== null) out.manchete = mancheteRes
  if (acertoRes !== null) out.acerto_cenario = acertoRes
  return [out, null]
}

export function resolverEncontroCanonico(estadoJogador, contextoMapa) {
  const [plan, err] = planejarEncontroJogador(estadoJogador, contextoMapa)
  if (err) return [null, err]
  if (plan.estagio !== 'resolvido') {
    return [
      {
        estagio: plan.estagio,
        deteccao: plan.deteccao,
        encontro: plan.encontro,
        operacoes_canonicas: [],
        eventos_em_cadeia: [],
        avisos_gatilhos: plan.avisos_gatilhos,
        destaques_cartas: plan.destaques_cartas,
      },
      null,
    ]
  }
  const menc = (BUNDLE.mapas_canonicos || {}).passos_encontro || {}
  const ops = []
  for (const p of (plan.encontro && plan.encontro.passos) || []) {
    ops.push(v11TraduzirPassoGenerico(p, menc, 'encontro'))
  }
  for (const p of (plan.encontro && plan.encontro.sempre_depois) || []) {
    ops.push(v11TraduzirPassoGenerico(p, menc, 'encontro_sempre_depois'))
  }
  return [
    {
      estagio: plan.estagio,
      deteccao: plan.deteccao,
      encontro: plan.encontro,
      operacoes_canonicas: ops,
      eventos_em_cadeia: v11EventosDeOps(ops),
      avisos_gatilhos: plan.avisos_gatilhos,
      destaques_cartas: plan.destaques_cartas,
    },
    null,
  ]
}

export function resumoCoberturaTotal() {
  const mc = BUNDLE.mapas_canonicos || {}
  const rOrq = BUNDLE.resumo || {}
  const contar = obj => Object.keys(obj || {}).length
  return {
    versao: 11,
    cenarios: rOrq.total_cenarios || 0,
    codice_cartas: rOrq.total_codice_por_tts || 0,
    codice_lados: rOrq.total_codice_lados || 0,
    operacoes_canonicas: rOrq.total_operacoes_canonicas || contar(BUNDLE.catalogo_operacoes),
    janelas_conectadas: rOrq.total_janelas_conectadas || 0,
    habilidades: (BOOK.abilities && BOOK.abilities.resumo && BOOK.abilities.resumo.total_habilidades) || 0,
    efeitos_mapeados: contar(mc.efeitos_habilidade),
    custos_mapeados: contar(mc.custos_habilidade),
    passos_codice_lua_mapeados: contar(mc.passos_codice_lua),
    passos_condicao_mapeados: contar(mc.passos_condicao),
    passos_manchete_mapeados: contar(mc.passos_manchete),
    passos_encontro_mapeados: contar(mc.passos_encontro),
    espreitadores_mapeados: contar(mc.espreitador_efeitos),
    passos_monstro_mapeados: contar(mc.passos_monstro),
    monstros: (BOOK.world && BOOK.world.resumo && BOOK.world.resumo.total_monstros) || 0,
    condicoes: (BOOK.world && BOOK.world.resumo && BOOK.world.resumo.total_condicoes) || 0,
    manchetes: (BOOK.world && BOOK.world.resumo && BOOK.world.resumo.total_manchetes) || 0,
    encontros_cartas: (ENCOUNTERS_SUMMARY && ENCOUNTERS_SUMMARY.total_cartas) || 0,
  }
}
