// Motor universal do Bloco 1: 92 monstros, 22 condições, 47 manchetes e 13 cenários (24 fichas).
// Paridade exata de saída com private/biblioteca/tabletop.lua (M.mundo_*, M.preparo, M.instaveis, M.acerto).
import { world as BUNDLE } from './library.js'

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const contem = (lista, alvo) => Array.isArray(lista) && lista.includes(alvo)
const exigir = (cond, msg) => { if (!cond) throw new Error(msg) }
const lista = (t, campo) => {
  exigir(Array.isArray(t), 'Falta a lista de ' + campo)
  return t
}
const quantidade = n => {
  exigir(typeof n === 'number' && Number.isInteger(n) && n >= 0, 'Contagem inválida')
  return n
}

const PRESA_CONFIG = {
  maior_dinheiro: { campo: 'dinheiro', modo: 'max' },
  menos_dano: { campo: 'dano', modo: 'min' },
  maior_dano: { campo: 'dano', modo: 'max' },
  maior_forca: { campo: 'Força', modo: 'max' },
  menor_forca: { campo: 'Força', modo: 'min' },
  menor_determinacao: { campo: 'Determinação', modo: 'min' },
  maior_determinacao: { campo: 'Determinação', modo: 'max' },
  menor_observacao: { campo: 'Observação', modo: 'min' },
  maior_observacao: { campo: 'Observação', modo: 'max' },
  menor_influencia: { campo: 'Influência', modo: 'min' },
  maior_influencia: { campo: 'Influência', modo: 'max' },
  menor_conhecimento: { campo: 'Conhecimento', modo: 'min' },
  maior_conhecimento: { campo: 'Conhecimento', modo: 'max' },
  mais_itens: { campo: 'itens', modo: 'max' },
  mais_pistas: { campo: 'pistas', modo: 'max' },
  mais_aliados: { campo: 'aliados', modo: 'max' },
  mais_feiticos: { campo: 'feiticos', modo: 'max' },
  mais_espolios: { campo: 'espolios', modo: 'max' },
  mais_proximo: { campo: 'distancia', modo: 'min' },
}

function escolherPresa(criterio, investigadores) {
  const cfg = PRESA_CONFIG[criterio]
  if (!cfg) return { criterio: 'nenhuma', candidatos: [], empate: false }
  if (!Array.isArray(investigadores) || investigadores.length === 0) {
    return { criterio, candidatos: [], empate: false }
  }
  let melhor = null
  let cands = []
  for (const inv of investigadores) {
    const v = inv[cfg.campo] ?? 0
    if (melhor === null || (cfg.modo === 'max' && v > melhor) || (cfg.modo === 'min' && v < melhor)) {
      melhor = v
      cands = [inv.id]
    } else if (v === melhor) {
      cands.push(inv.id)
    }
  }
  cands.sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))
  return { criterio, candidatos: cands, empate: cands.length > 1 }
}

function resolverFaixa(faixas, sucessos) {
  for (const f of faixas) {
    if (sucessos >= f.minimo && (f.maximo === undefined || f.maximo === null || sucessos <= f.maximo)) {
      return f
    }
  }
  return null
}

function lerCicatriz(c) {
  if (typeof c === 'string') return [c, false]
  exigir(c && typeof c === 'object' && typeof c.espaco === 'string' && typeof c.curada === 'boolean',
    'Informe o espaço e se a cicatriz está curada')
  return [c.espaco, c.curada]
}

export function resumoMundo() {
  return clone(BUNDLE.resumo)
}

export function perfilMonstro(tts) {
  const m = BUNDLE.monstros[String(Number(tts))]
  if (!m) return [null, 'Monstro desconhecido']
  return [clone(m), null]
}

export function avaliarMonstro(tts, contexto) {
  const m = BUNDLE.monstros[String(Number(tts))]
  if (!m) return [null, 'Monstro desconhecido']
  if (!contexto || typeof contexto !== 'object' || typeof contexto.acao !== 'string') {
    return [null, 'Informe a ação do monstro']
  }
  const acao = contexto.acao
  const passos = []
  const avisos = []

  if (acao === 'calcular_vida') {
    if (m.forma_face !== 'monstro') {
      return [{ tts: m.tts, forma_face: m.forma_face, vida_total: 0, sanidade_aliado: m.sanidade_aliado }, null]
    }
    const iniciais = contexto.iniciais
    if (typeof iniciais !== 'number' || !Number.isInteger(iniciais) || iniciais < 1 || iniciais > 6) {
      return [null, 'Informe iniciais entre 1 e 6']
    }
    return [{
      tts: m.tts,
      forma_face: m.forma_face,
      vida_base: m.vida_base,
      elite: m.elite,
      iniciais,
      vida_total: m.vida_base + m.elite * iniciais,
    }, null]
  }
  if (acao === 'aparecer') {
    passos.push({
      tipo: 'aparecer',
      destino: m.aparecimento,
      encoberto: contem(m.palavras_chave, 'encoberto'),
      enorme: contem(m.palavras_chave, 'enorme'),
      elusivo: contem(m.palavras_chave, 'elusivo'),
    })
    if (m.aparecimento === 'rua_mais_proxima_presa' && Array.isArray(contexto.investigadores)) {
      const presa = escolherPresa(m.ativacao.presa, contexto.investigadores)
      passos.push({ tipo: 'definir_presa', criterio: presa.criterio, candidatos: presa.candidatos, empate: presa.empate })
    }
    if (m.aparecimento === 'especifico_cenario') {
      avisos.push(m.nome + ': aparece apenas por instrução de cenário/códice.')
    }
    return [{ tts: m.tts, acao, destino: m.aparecimento, passos, avisos }, null]
  }
  if (acao === 'escolher_presa') {
    return [escolherPresa(m.ativacao.presa, contexto.investigadores), null]
  }
  if (acao === 'ativar') {
    if (contexto.preparado === false) {
      passos.push({ tipo: 'preparar_monstro' })
      return [{ tts: m.tts, acao, passos, avisos }, null]
    }
    const enorme = contem(m.palavras_chave, 'enorme')
    const elusivo = contem(m.palavras_chave, 'elusivo')
    if (contexto.engajado === true) {
      passos.push({
        tipo: 'atacar',
        alvo: enorme ? 'todos_espaco' : 'investigador_engajado',
        dano: m.dano,
        horror: m.horror,
      })
      for (const h of m.habilidades) {
        if (h.gatilho === 'apos_ataque_monstro') {
          passos.push(clone(h))
          avisos.push(h.aviso)
        }
      }
    } else if (m.ativacao.tipo === 'cacador') {
      const presa = escolherPresa(m.ativacao.presa, contexto.investigadores)
      passos.push({
        tipo: 'mover_em_direcao',
        destino: 'presa',
        movimento: m.movimento,
        direto: m.movimento_direto === true,
        criterio: presa.criterio,
        candidatos: presa.candidatos,
        empate: presa.empate,
      })
      if (!elusivo) passos.push({ tipo: 'engajar', alvo: enorme ? 'todos_espaco' : 'presa' })
    } else if (m.ativacao.tipo === 'patrulheiro') {
      passos.push({
        tipo: 'mover_em_direcao',
        destino: m.ativacao.destino_patrulha,
        movimento: m.movimento,
        direto: m.movimento_direto === true,
      })
      if (!elusivo) {
        const presa = escolherPresa(m.ativacao.presa, contexto.investigadores)
        passos.push({
          tipo: 'engajar',
          alvo: enorme ? 'todos_espaco' : 'investigador_espaco',
          criterio: presa.criterio,
          candidatos: presa.candidatos,
          empate: presa.empate,
        })
      }
    } else if (m.ativacao.tipo === 'espreitador') {
      passos.push(clone(m.ativacao.espreitador_efeito))
      avisos.push(m.ativacao.espreitador_efeito.texto)
    }
    return [{ tts: m.tts, acao, tipo_ativacao: m.ativacao.tipo, passos, avisos }, null]
  }
  if (acao === 'evento') {
    const ev = contexto.evento
    if (typeof ev !== 'string') return [null, 'Informe o nome do evento']
    let bloqueado = false
    let motivoBloqueio = ''
    const semExaustao = ['enorme', 'implacavel', 'nao_exaure'].find(k => contem(m.palavras_chave, k))
    if (ev === 'ao_exaurir' && semExaustao) {
      bloqueado = true
      motivoBloqueio = semExaustao === 'nao_exaure' ? semExaustao : semExaustao + '_nao_exaure'
    } else if (ev === 'ao_receber_dano_distancia') {
      if (contem(m.palavras_chave, 'implacavel')) {
        bloqueado = true
        motivoBloqueio = 'implacavel_imune_distancia'
      } else if (contem(m.palavras_chave, 'perseguidor')) {
        passos.push({ tipo: 'mover_em_direcao', destino: 'atacante' })
        avisos.push(m.nome + ' (Perseguidor): move-se em direção ao atacante.')
      }
    } else if (ev === 'apos_falhar_ataque' && contem(m.palavras_chave, 'retaliar')) {
      passos.push({ tipo: 'atacar', alvo: 'atacante', dano: m.dano, horror: m.horror })
      avisos.push(m.nome + ' (Retaliar): ataca o investigador que não causou dano.')
    } else if (ev === 'apos_dano_monstro' && contem(m.palavras_chave, 'alimentar_se')) {
      const qtd = contexto.dano ?? 1
      passos.push({ tipo: 'curar_monstro', quantidade: qtd })
      avisos.push(m.nome + ' (Alimentar-se): recupera ' + qtd + ' de vida.')
    }
    for (const h of m.habilidades) {
      if (h.gatilho === ev) {
        passos.push(clone(h))
        avisos.push(h.aviso)
      }
    }
    return [{ tts: m.tts, evento: ev, bloqueado, motivo_bloqueio: motivoBloqueio, passos, avisos }, null]
  }
  return [null, 'Ação de monstro desconhecida']
}

export function regraCondicao(tts) {
  const c = BUNDLE.condicoes[String(Number(tts))]
  if (!c) return [null, 'Condição desconhecida']
  return [clone(c), null]
}

export function avaliarCondicao(tts, contexto) {
  const c = BUNDLE.condicoes[String(Number(tts))]
  if (!c) return [null, 'Condição desconhecida']
  if (!contexto || typeof contexto !== 'object' || typeof contexto.evento !== 'string') {
    return [null, 'Informe o evento da condição']
  }
  const lado = contexto.lado || c.lado_inicial
  const spec = c.lados[lado]
  if (!spec) return [null, 'Lado de condição inválido']
  const ev = contexto.evento
  const passos = []
  const avisos = []
  let virar = ''
  let descartar = false

  if (ev === 'acerto_de_contas' && spec.acerto) {
    const a = spec.acerto
    if (a.tipo === 'rolar_dado') {
      const qtd = contexto.tem_bencao_sombria === true ? a.dados_com_bencao_sombria : a.dados
      if (Array.isArray(contexto.dados) && contexto.dados.length > 0) {
        const disparou = contexto.dados.some(d => d === a.gatilho_virar)
        if (disparou) {
          virar = 'Face'
          passos.push({ tipo: 'virar_carta', destino: 'Face' })
          avisos.push('Pacto Obscuro: rolou 1 — vire a carta e resolva a dívida!')
        } else {
          avisos.push('Pacto Obscuro: salvo nesta fase do Mito.')
        }
      } else {
        passos.push({ tipo: 'rolar_dado', quantidade: qtd, nao_e_teste: true, aceita_voz_mensageiro: true })
        avisos.push(a.aviso)
      }
    } else if (a.tipo === 'virar_carta') {
      virar = a.destino
      passos.push({ tipo: 'virar_carta', destino: a.destino })
      avisos.push(a.aviso)
    } else if (a.tipo === 'teste_faixas') {
      if (contexto.sucessos !== undefined && contexto.sucessos !== null) {
        const fx = resolverFaixa(a.faixas, contexto.sucessos)
        if (fx) {
          for (const p of fx.passos) {
            passos.push(clone(p))
            if (p.tipo === 'virar_carta') virar = p.destino
            if (p.tipo === 'descartar_carta') descartar = true
          }
          avisos.push(fx.aviso)
        }
      } else {
        passos.push({ tipo: 'testar', proficiencia: a.proficiencia, modificador: a.modificador })
        avisos.push(a.aviso)
      }
    } else if (a.tipo === 'descartar_exceto_fase_virada') {
      if (contexto.virada_nesta_fase === true) {
        avisos.push('Assustado: não resolve na fase em que foi virada.')
      } else {
        descartar = true
        passos.push({ tipo: 'descartar_carta' })
        avisos.push(a.aviso)
      }
    }
  } else if (ev === 'ao_virar') {
    if (spec.ao_virar) {
      for (const p of spec.ao_virar) {
        passos.push(clone(p))
        if (p.tipo === 'descartar_carta') descartar = true
      }
      avisos.push(spec.aviso)
    } else if (spec.tipo === 'teste_faixas') {
      passos.push({ tipo: 'testar', proficiencia: spec.teste.proficiencia, modificador: spec.teste.modificador })
      avisos.push(spec.aviso)
    }
  } else if (ev === 'ao_resolver_faixa' && spec.tipo === 'teste_faixas') {
    if (typeof contexto.sucessos !== 'number') return [null, 'Informe sucessos']
    const fx = resolverFaixa(spec.faixas, contexto.sucessos)
    if (fx) {
      for (const p of fx.passos) {
        passos.push(clone(p))
        if (p.tipo === 'descartar_carta') descartar = true
      }
      avisos.push(fx.aviso)
    }
  } else if (ev === 'passivo') {
    for (const p of spec.passivo) passos.push(clone(p))
  } else if (spec.gatilhos && spec.gatilhos[ev]) {
    const g = spec.gatilhos[ev]
    let aplica = true
    if (ev === 'ao_receber_condicao' && g.condicao !== undefined && contexto.condicao !== g.condicao) aplica = false
    else if (ev === 'ao_comprar_mito' && g.fichas !== undefined && !contem(g.fichas, contexto.ficha_mito)) aplica = false
    else if (ev === 'fim_turno' && g.requer_sem_condicao !== undefined && contexto.tem_fatigado === true) aplica = false
    if (aplica) {
      for (const p of g.passos) {
        passos.push(clone(p))
        if (p.tipo === 'virar_carta') virar = p.destino
        if (p.tipo === 'descartar_carta') descartar = true
      }
      avisos.push(g.aviso)
    }
  }

  return [{
    tts: c.tts,
    grupo: c.grupo,
    lado,
    titulo: spec.titulo,
    oculta: c.oculta === true,
    evento: ev,
    passos,
    avisos,
    virar,
    descartar,
  }, null]
}

export function regraManchete(tts) {
  const h = BUNDLE.manchetes[String(Number(tts))]
  if (!h) return [null, 'Manchete desconhecida']
  return [clone(h), null]
}

export function avaliarManchete(tts, contexto) {
  const h = BUNDLE.manchetes[String(Number(tts))]
  if (!h) return [null, 'Manchete desconhecida']
  const ctx = contexto && typeof contexto === 'object' ? contexto : {}
  const ev = ctx.evento || 'ao_revelar'
  let passos = []
  let escolhas = []
  const avisos = []
  let testeInfo = {}

  if (ev === 'passivo') {
    passos = clone(h.passivo)
    if (passos.length > 0) avisos.push(h.aviso)
  } else if (ev === 'antes_adquirir_item' && h.tts === 589907) {
    testeInfo = clone(h.teste)
    avisos.push(h.aviso)
  } else if (ev === 'acerto_de_contas' && h.acerto) {
    const a = h.acerto
    if (a.tipo === 'pista_ou_perdicao_explosao') {
      const perd = (ctx.perdicoes_carta ?? 0) + 1
      escolhas = [
        { id: 'pista', label: 'Gastar 1 pista e descartar rumor', passos: [{ tipo: 'gastar_pista_coletivo', quantidade: 1 }, { tipo: 'descartar_rumor' }] },
        { id: 'perdicao', label: 'Colocar 1 perdição na carta', passos: perd >= a.limite_perdicoes ? clone(a.ao_atingir) : [{ tipo: 'colocar_perdicao_carta', total: perd }] },
      ]
    } else if (a.tipo === 'todos_testam_depois_pista') {
      passos.push({ tipo: 'todos_testam', proficiencia: a.proficiencia, modificador: a.modificador, falha: clone(a.falha) })
      passos.push({ tipo: 'opcional_descartar_pista', quantidade: 1 })
    } else if (a.tipo === 'monstro_ou_cancelar') {
      escolhas = [
        { id: 'monstro', label: 'Fazer aparecer 1 monstro', passos: clone(a.efeito) },
        { id: 'cancelar', label: 'Sofrer 1 dano e 1 horror para cancelar', passos: [{ tipo: 'sofrer_dano_horror_coletivo', dano: 1, horror: 1 }] },
      ]
    } else if (a.tipo === 'dano_descartar_rumor') {
      escolhas = [
        { id: 'descartar', label: 'Sofrer 3 danos e descartar rumor', passos: [{ tipo: 'sofrer_dano_coletivo', quantidade: 3 }, { tipo: 'descartar_rumor' }] },
        { id: 'manter', label: 'Manter rumor no códice', passos: [] },
      ]
    }
    avisos.push(a.aviso)
  } else if (ev === 'apos_teste') {
    if (h.categoria === 'teste_evitar') {
      const suc = ctx.sucessos ?? 0
      const sofrer = Math.max(0, h.teste.base - suc)
      passos.push({ tipo: h.teste.evitar === 'horror' ? 'sofrer_horror' : 'sofrer_dano', quantidade: sofrer })
      avisos.push(`${h.nome}: evitar ${suc}; sofrer ${sofrer}.`)
    } else if (h.faixas.length > 0) {
      const fx = resolverFaixa(h.faixas, ctx.sucessos ?? 0)
      if (fx) {
        passos = clone(fx.passos)
        avisos.push(fx.aviso)
      }
    }
  } else if (ev === 'apos_rolar_dado' && h.tts === 589908) {
    const d = ctx.dado ?? 0
    passos.push({ tipo: 'dividir_dano_horror', total: d })
    avisos.push(`Para que continuar?: divida ${d} entre dano e horror.`)
  } else {
    if (h.categoria === 'escolha_ou_custo') {
      escolhas = clone(h.escolhas)
    } else if (h.categoria === 'condicional') {
      const cond = h.passos[0]
      let aplica = false
      if (cond.tipo === 'se_possui_pista') aplica = (ctx.pistas ?? 0) >= cond.minimo
      else if (cond.tipo === 'se_vizinhanca_pistas') aplica = (ctx.vizinhanca_pistas ?? 0) >= cond.minimo
      else if (cond.tipo === 'se_sem_perdicao_espaco') aplica = (ctx.espaco_perdicao ?? 0) === 0
      else if (cond.tipo === 'se_monstros_vizinhanca') aplica = (ctx.vizinhanca_monstros ?? 0) >= cond.minimo
      if (aplica) passos = clone(cond.entao)
    } else if (h.categoria === 'contagem') {
      const ct = h.passos[0]
      let n = 0
      if (ct.fonte === 'pistas_vizinhanca') n = ctx.vizinhanca_pistas ?? 0
      else if (ct.fonte === 'perdicao_espaco') n = ctx.espaco_perdicao ?? 0
      else if (ct.fonte === 'monstros_vizinhanca') n = ctx.vizinhanca_monstros ?? 0
      if (n > 0) passos.push({ tipo: ct.efeito, quantidade: n })
    } else if (h.categoria === 'por_cada_possuido') {
      const pc = h.passos[0]
      let qtd = 0
      if (pc.tipo_carta === 'Feitiço') qtd = ctx.feiticos ?? 0
      else if (pc.tipo_carta === 'Item') qtd = ctx.itens ?? 0
      else if (pc.tipo_carta === 'Pista') qtd = ctx.pistas ?? 0
      if (qtd > 0) passos.push({ tipo: 'resolver_por_unidade', tipo_carta: pc.tipo_carta, quantidade: qtd, senao_sofrer: pc.senao_sofrer })
    } else {
      passos = clone(h.passos)
    }
    if (h.teste) testeInfo = clone(h.teste)
    avisos.push(h.aviso)
  }

  return [{ tts: h.tts, categoria: h.categoria, rumor: h.rumor === true, evento: ev, passos, escolhas, teste: testeInfo, avisos }, null]
}

// === Cenários (13 cenários / 24 fichas): espelho 1-para-1 de tools/preparo.py e tools/acertos.lua ===
export function preparoCenario(chave) {
  const c = BUNDLE.cenarios[chave]
  if (!c) return [null, 'Cenário desconhecido']
  return [clone(c.preparo), null]
}

export function instaveisCenario(chave, descarte = null) {
  const c = BUNDLE.cenarios[chave]
  if (!c) return [null, 'Cenário desconhecido']
  if (descarte === null || descarte === undefined || descarte === false) return [[c.inicio], null]
  const ev = BUNDLE.eventos_perdicao[String(Number(descarte))]
  if (!ev) return [null, 'Descarte de evento inválido']
  if (ev.cenario !== chave) return [null, 'Evento de outro cenário']
  return [clone(ev.espacos), null]
}

function planejarAcerto(chave, mesa) {
  const ficha = BUNDLE.cenarios[chave]
  exigir(ficha, 'Cenário desconhecido')
  exigir(mesa && typeof mesa === 'object', 'Informe os dados públicos da mesa')
  const plano = []
  const propor = t => plano.push(t)

  const perdicao = espaco => {
    if (BUNDLE.locais[espaco]) return { tipo: 'perdicao', espaco, quantidade: 1 }
    const ruasAtuais = mesa.ruas || {}
    exigir(typeof ruasAtuais === 'object' && typeof espaco === 'string' && ruasAtuais[espaco],
      'Espaço desconhecido ou rua sem adjacências')
    const opcoes = lista(ruasAtuais[espaco], 'espaços adjacentes')
    exigir(opcoes.length > 0, 'Rua sem destino')
    for (const alvo of opcoes) exigir(BUNDLE.locais[alvo], 'Destino fora de vizinhança')
    return { tipo: 'perdicao', rua: espaco, escolher: clone(opcoes), quantidade: 1 }
  }

  const instaveis = () => {
    exigir(mesa.descarte !== undefined && mesa.descarte !== null, 'Informe o topo ou false para descarte vazio')
    const topo = mesa.descarte === false ? null : mesa.descarte
    const [locais, motivo] = instaveisCenario(chave, topo)
    exigir(locais, motivo)
    return locais
  }

  if (chave === 'feast_for_umordhoth') {
    propor({ tipo: 'perdicao_cenario', quantidade: 1 })
  } else if (chave === 'silence_of_tsathoggua') {
    exigir(mesa.pistas && typeof mesa.pistas === 'object', 'Faltam pistas por vizinhança')
    let aplicar = false
    for (const [bairro, n] of Object.entries(mesa.pistas)) {
      exigir(BUNDLE.vizinhancas[bairro], 'Vizinhança desconhecida')
      if (quantidade(n) >= 2) aplicar = true
    }
    if (aplicar) propor({ tipo: 'perdicao_cenario', quantidade: 1 })
  } else if (chave === 'shots_in_the_dark') {
    exigir(typeof mesa.gangue_hostil === 'boolean', 'Informe se há alguma gangue hostil')
    if (!mesa.gangue_hostil) propor({ tipo: 'aparecer_monstro', atributo: 'cultista' })
  } else if (chave === 'veil_of_twilight') {
    const vistos = {}
    for (const c of lista(mesa.cicatrizes, 'cicatrizes')) {
      const [espaco, curada] = lerCicatriz(c)
      exigir(BUNDLE.locais[espaco], 'Cicatriz fora de uma vizinhança')
      exigir(vistos[espaco] === undefined || vistos[espaco] === curada, 'Estado contraditório da cicatriz')
      if (!curada && vistos[espaco] === undefined) propor(perdicao(espaco))
      vistos[espaco] = curada
    }
  } else if (chave === 'ithaquas_children') {
    for (const cidade of ['Innsmouth', 'Kingsport']) {
      const opcoes = []
      for (const bairro of ficha.mapa_inicial) {
        if (bairro.includes(cidade)) {
          for (const s of BUNDLE.vizinhancas[bairro]) opcoes.push(s)
        }
      }
      exigir(opcoes.length > 0, 'Sem espaços para ' + cidade)
      propor({ tipo: 'perdicao', cidade, escolher: opcoes, quantidade: 1 })
    }
  } else if (chave === 'dead_cry_out') {
    const locais = instaveis()
    propor({ tipo: 'aliado_virado_para_baixo', rua_mais_proxima_de: locais })
    propor({ tipo: 'aparecer_monstro', escolher: clone(locais) })
  } else if (chave === 'approach_of_azathoth' || chave === 'bound_to_serve' || chave === 'tyrants_of_ruin') {
    const atributo = { approach_of_azathoth: 'cultista', bound_to_serve: 'espírito', tyrants_of_ruin: 'abissal' }[chave]
    const vistos = {}
    for (const m of lista(mesa.monstros, 'monstros')) {
      exigir(m && typeof m === 'object' && typeof m.espaco === 'string', 'Falta o espaço do monstro')
      let aplica = false
      for (const a of lista(m.atributos, 'atributos do monstro')) {
        exigir(typeof a === 'string', 'Atributo de monstro inválido')
        if (a === atributo) aplica = true
      }
      if (aplica) {
        if (atributo === 'abissal') {
          const bairro = BUNDLE.locais[m.espaco]
          exigir(bairro || (mesa.ruas && mesa.ruas[m.espaco]), 'Espaço de abissal desconhecido')
          if (bairro && !vistos[bairro]) {
            propor({ tipo: 'espalhar_terror', vizinhanca: bairro })
            vistos[bairro] = true
          }
        } else {
          const t = perdicao(m.espaco)
          t.monstro = m.id
          propor(t)
        }
      }
    }
    if (atributo === 'espírito' && plano.length === 0) {
      propor({ tipo: 'aparecer_monstro', atributo })
    }
  } else if (
    chave === 'echoes_of_the_deep' ||
    chave === 'the_pale_lantern' ||
    chave === 'dreams_of_rlyeh' ||
    chave === 'key_and_the_gate'
  ) {
    const vistos = {}
    for (const p of lista(mesa.investigadores, 'investigadores ativos')) {
      exigir(p && typeof p === 'object' && (typeof p.id === 'string' || typeof p.id === 'number') &&
        typeof p.espaco === 'string' && !vistos[p.id], 'Investigador inválido ou repetido')
      vistos[p.id] = true
      const horror = { tipo: 'horror', quantidade: 1, investigador: p.id }
      if (chave === 'dreams_of_rlyeh') {
        const t = perdicao(p.espaco)
        t.investigador = p.id
        t.alternativa = horror
        propor(t)
      } else if (chave === 'key_and_the_gate') {
        exigir(typeof p.engajado === 'boolean', 'Falta o estado de engajamento')
        if (!p.engajado) {
          propor({ tipo: 'mover_em_direcao', investigador: p.id, destinos: instaveis(), passos: 1, alternativa: horror })
        }
      } else {
        exigir(mesa.perdicao && typeof mesa.perdicao === 'object', 'Falta a perdição por espaço')
        const n = mesa.perdicao[p.espaco] ?? 0
        if (quantidade(n) > 0) {
          if (chave === 'echoes_of_the_deep') {
            horror.quantidade = n
          } else if (quantidade(p.concentracao) > 0) {
            horror.alternativa = { tipo: 'descartar_concentracao', quantidade: 1, investigador: p.id }
          }
          propor(horror)
        }
      }
    }
  } else {
    throw new Error('Acerto de Contas ainda sem plano')
  }
  return plano
}

export function acertoCenario(chave, mesa) {
  try {
    return [planejarAcerto(chave, mesa), null]
  } catch (err) {
    return [null, err.message]
  }
}
