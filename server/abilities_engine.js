// Motor universal de habilidades e avisos das 306 cartas (investigadores, bens iniciais,
// especiais, itens, feitiços e aliados). Paridade exata de saída com private/biblioteca/tabletop.lua.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_DIR = process.env.AH_BASE_DIR ? resolve(ROOT, process.env.AH_BASE_DIR) : resolve(ROOT, 'private/biblioteca')
const BUNDLE = JSON.parse(readFileSync(resolve(BASE_DIR, 'habilidades.json'), 'utf8'))

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const contem = (lista, alvo) => Array.isArray(lista) && lista.includes(alvo)

function normalizarCartas(contexto) {
  const mapa = new Map()
  const ordem = []
  const adicionar = item => {
    let obj
    if (typeof item === 'number') {
      obj = { tts: item, lado: 'Face', dano: 0, horror: 0, associada: false, dinheiro_carta: 0, concentracoes_carta: 0 }
    } else if (item && typeof item === 'object' && item.tts != null) {
      obj = {
        tts: Number(item.tts),
        lado: item.lado || 'Face',
        dano: item.dano || 0,
        horror: item.horror || 0,
        associada: item.associada === true,
        dinheiro_carta: item.dinheiro_carta || 0,
        concentracoes_carta: item.concentracoes_carta || 0,
      }
    } else {
      return
    }
    if (!Number.isNaN(obj.tts) && !mapa.has(obj.tts)) {
      mapa.set(obj.tts, obj)
      ordem.push(obj.tts)
    }
  }
  if (Array.isArray(contexto.cartas)) {
    for (const item of contexto.cartas) adicionar(item)
  }
  if (contexto.investigador != null) {
    adicionar(Number(contexto.investigador))
  }
  ordem.sort((a, b) => a - b)
  return { mapa, ordem }
}

function contarTipoImpresso(ordem, prefixo, exceto = null) {
  let total = 0
  for (const tts of ordem) {
    if (tts !== exceto) {
      const c = BUNDLE.cartas[String(tts)]
      if (c?.atributos?.tipo_impresso?.startsWith(prefixo)) total++
    }
  }
  return total
}

function contarTraco(ordem, traco) {
  let total = 0
  for (const tts of ordem) {
    const c = BUNDLE.cartas[String(tts)]
    if (c?.atributos && contem(c.atributos.tracos, traco)) total++
  }
  return total
}

function atorCompativel(exigido, atual) {
  if (exigido === 'proprio') return atual === 'proprio'
  if (exigido === 'outro') {
    return atual === 'outro_espaco' || atual === 'outro_vizinhanca' || atual === 'outro_distante'
  }
  if (exigido === 'proprio_ou_espaco' || exigido === 'qualquer_espaco') {
    return atual === 'proprio' || atual === 'outro_espaco'
  }
  if (exigido === 'outro_espaco') return atual === 'outro_espaco'
  if (exigido === 'outro_vizinhanca') {
    return atual === 'outro_espaco' || atual === 'outro_vizinhanca'
  }
  if (exigido === 'qualquer_vizinhanca') {
    return atual === 'proprio' || atual === 'outro_espaco' || atual === 'outro_vizinhanca'
  }
  if (exigido === 'qualquer_mapa') return true
  return atual === exigido
}

function normalizarRecursos(ctx, mapa, ordem) {
  const r = ctx.recursos && typeof ctx.recursos === 'object' ? ctx.recursos : {}
  const temPeter = mapa.has(43100)
  const conc = Array.isArray(r.concentracoes) ? r.concentracoes : []
  const maosMax = r.maos_max !== undefined && r.maos_max !== null ? r.maos_max : 2 + (temPeter ? 1 : 0)
  const maosUsadas = r.maos_usadas !== undefined && r.maos_usadas !== null
    ? r.maos_usadas
    : (r.maos_livres !== undefined && r.maos_livres !== null ? Math.max(0, maosMax - r.maos_livres) : 0)
  return {
    dinheiro: r.dinheiro ?? 0,
    pistas: r.pistas ?? 0,
    espolios: r.espolios ?? 0,
    concentracoes: conc,
    vida: r.vida !== undefined && r.vida !== null ? r.vida : 6,
    vida_max: r.vida_max !== undefined && r.vida_max !== null ? r.vida_max : 6,
    sanidade: r.sanidade !== undefined && r.sanidade !== null ? r.sanidade : 6,
    sanidade_max: r.sanidade_max !== undefined && r.sanidade_max !== null ? r.sanidade_max : 6,
    maos_usadas: maosUsadas,
    maos_max: maosMax,
    acoes_restantes: r.acoes_restantes !== undefined && r.acoes_restantes !== null ? r.acoes_restantes : 2,
    acoes_realizadas: r.acoes_realizadas ?? 0,
    itens_possuidos: r.itens_possuidos !== undefined && r.itens_possuidos !== null ? r.itens_possuidos : contarTipoImpresso(ordem, 'Item'),
    itens_descartaveis: r.itens_descartaveis !== undefined && r.itens_descartaveis !== null ? r.itens_descartaveis : contarTipoImpresso(ordem, 'Item', 992700),
    tomos_possuidos: r.tomos_possuidos !== undefined && r.tomos_possuidos !== null ? r.tomos_possuidos : contarTraco(ordem, 'Tomo'),
    feiticos_possuidos: r.feiticos_possuidos !== undefined && r.feiticos_possuidos !== null ? r.feiticos_possuidos : contarTipoImpresso(ordem, 'Feitiço'),
    aliados_possuidos: r.aliados_possuidos !== undefined && r.aliados_possuidos !== null ? r.aliados_possuidos : contarTipoImpresso(ordem, 'Aliad'), // Aliado ou Aliada (36900)
  }
}

function normalizarEstado(ctx, rec, mapa) {
  const e = ctx.estado && typeof ctx.estado === 'object' ? ctx.estado : {}
  let limConc = e.limite_concentracao
  if (limConc === undefined || limConc === null) {
    limConc = 2
    if (ctx.investigador != null) {
      const inv = BUNDLE.cartas[String(Number(ctx.investigador))]
      const lc = inv?.atributos?.limite_concentracao
      if (lc !== undefined && lc !== null) {
        if (typeof lc === 'number') limConc = lc
        else if (lc === 'feiticos') limConc = rec.feiticos_possuidos
        else if (lc === 'aliados') limConc = rec.aliados_possuidos
        else if (lc === 'itens') limConc = rec.itens_possuidos
        else if (lc === 'ilimitado') limConc = 999
      }
    }
    if (mapa.has(703200)) limConc += 1
    if (mapa.has(565610)) limConc += 1
    if (mapa.has(565618)) limConc += 1
    if (mapa.has(43200)) limConc += 1
  }
  return {
    engajado: e.engajado === true,
    atrasado: e.atrasado === true,
    condicoes: Array.isArray(e.condicoes) ? e.condicoes : [],
    vizinhanca: e.vizinhanca || '',
    cidade: e.cidade || '',
    em_rua: e.em_rua === true,
    em_encontro_rua: e.em_encontro_rua === true,
    unico_na_vizinhanca: e.unico_na_vizinhanca === true,
    espaco_perdicao: e.espaco_perdicao ?? 0,
    restam_perdicoes_espaco: e.restam_perdicoes_espaco,
    mapa_perdicao: e.mapa_perdicao === true,
    vizinhanca_pistas: e.vizinhanca_pistas ?? 0,
    espaco_monstros: e.espaco_monstros ?? 0,
    espaco_monstro_nao_epico: e.espaco_monstro_nao_epico === true,
    espaco_ou_adjacente_monstros: e.espaco_ou_adjacente_monstros ?? 0,
    adjacente_monstros: e.adjacente_monstros ?? 0,
    vizinhanca_monstro_humano_nao_epico: e.vizinhanca_monstro_humano_nao_epico === true,
    vizinhanca_monstro_nao_epico: e.vizinhanca_monstro_nao_epico === true,
    mapa_monstros: e.mapa_monstros ?? 0,
    vitrine_itens: e.vitrine_itens ?? 0,
    vitrine_item_ate_2: e.vitrine_item_ate_2 === true,
    vitrine_item_comum: e.vitrine_item_comum === true,
    outros_investigadores_mapa: e.outros_investigadores_mapa ?? 0,
    outros_investigadores_espaco: e.outros_investigadores_espaco ?? 0,
    espaco_com_arma: e.espaco_com_arma === true,
    primeira_fase_acao: e.primeira_fase_acao === true,
    limite_concentracao: limConc,
    nao_possui_pacto: e.nao_possui_pacto !== false,
  }
}

function usoAtual(usos, escopo, id) {
  if (!usos || typeof usos !== 'object') return 0
  const bucket = usos[escopo]
  if (!bucket || typeof bucket !== 'object') return 0
  return bucket[id] ?? 0
}

function avaliar(h, cartaSpec, estadoCarta, ctx, mapa, rec, est, ev) {
  const motivos = []
  if (!contem(h.janelas, ev.janela)) {
    return { ok: false, motivos: ['janela_incompativel'], custosAplicados: [] }
  }

  // Guia §419.2: enquanto estiver atrasado, não pode realizar ações (pula a próxima ação para levantar)
  if (ev.janela === 'acao' && est.atrasado === true) {
    motivos.push('investigador_atrasado')
  }

  // Restrição Mano a Mano (Nathaniel Cho 993000)
  if (mapa.has(993000) && h.tts !== 993200) {
    const ehArma = contem(cartaSpec.atributos.tracos, 'Arma')
    const reqAtq = h.prerequisitos.tipo_acao === 'atacar' || contem(h.janelas, 'ao_atacar') || contem(h.janelas, 'antes_atacar')
    if (ehArma && reqAtq) motivos.push('arma_bloqueada_nathaniel')
  }

  // Limite de uso (compartilhado para Cortina de Fumaça de Dexter RE 711600)
  const usos = ctx.usos
  const lim = h.limite
  if (lim.tipo !== 'ilimitado' && lim.tipo !== 'capacidade_carta' && lim.tipo !== 'por_evento' && lim.maximo > 0) {
    let usado = usoAtual(usos, lim.escopo, h.id)
    if (h.tts === 711600 && lim.escopo === 'rodada') {
      const irma = h.id === '711600:cortina_de_fumaca_substituir'
        ? '711600:cortina_de_fumaca_rerrolar'
        : '711600:cortina_de_fumaca_substituir'
      usado += usoAtual(usos, 'rodada', irma)
    }
    if (usado >= lim.maximo) motivos.push('limite_atingido')
  }

  // Pré-requisitos (ordem determinística por chave ordenada)
  const pkeys = Object.keys(h.prerequisitos).sort()
  const ator = ev.ator || 'proprio'
  const attrs = cartaSpec.atributos
  const capDano = (attrs.vida ?? 0) - (estadoCarta.dano ?? 0)
  const capHorror = (attrs.sanidade ?? 0) - (estadoCarta.horror ?? 0)
  const maosLivres = rec.maos_max - rec.maos_usadas
  const facesArr = Array.isArray(ev.faces) ? ev.faces.filter(x => typeof x === 'number' && Number.isFinite(x)) : null
  const dadosRol = ev.dados_rolados ?? (facesArr !== null ? facesArr.length : 0)
  const limiarEf = typeof ev.limiar === 'number' ? ev.limiar : (typeof ev.threshold === 'number' ? ev.threshold : 5)
  const suc = ev.sucessos
  const falhouEf = ev.falhou !== undefined && ev.falhou !== null
    ? ev.falhou === true
    : (dadosRol > 0 && suc !== undefined && suc !== null ? suc === 0 : false)
  const passouEf = ev.passou !== undefined && ev.passou !== null
    ? ev.passou === true
    : (suc !== undefined && suc !== null ? suc >= 1 : false)
  const temDadoFalhaEf = ev.tem_dado_falha !== undefined && ev.tem_dado_falha !== null
    ? ev.tem_dado_falha === true
    : (facesArr !== null ? facesArr.some(f => f < limiarEf) : dadosRol > (suc ?? 0))
  const dadoMenor6Ef = ev.dado_menor_que_6 !== undefined && ev.dado_menor_que_6 !== null
    ? ev.dado_menor_que_6 === true
    : (facesArr !== null ? facesArr.some(f => f < 6) : (dadosRol > 0 && (falhouEf || (suc ?? 0) < dadosRol)))
  const rolouUmEf = ev.rolou_um !== undefined && ev.rolou_um !== null
    ? ev.rolou_um === true
    : (facesArr !== null ? facesArr.some(f => f === 1) : false)

  for (const pk of pkeys) {
    const pv = h.prerequisitos[pk]
    let ok = true
    if (pk === 'lado_ativo') ok = estadoCarta.lado === pv
    else if (pk === 'associada') ok = estadoCarta.associada === pv
    else if (pk === 'ator_evento') ok = atorCompativel(pv, ator)
    else if (pk === 'proficiencia') ok = Array.isArray(pv) ? contem(pv, ev.proficiencia) : ev.proficiencia === pv
    else if (pk === 'proficiencia_diferente') ok = ev.proficiencia !== undefined && ev.proficiencia !== null && ev.proficiencia !== pv
    else if (pk === 'proficiencia_concentrada') ok = ev.proficiencia !== undefined && ev.proficiencia !== null && contem(rec.concentracoes, ev.proficiencia)
    else if (pk === 'tipo_acao') ok = Array.isArray(pv) ? contem(pv, ev.tipo_acao) : ev.tipo_acao === pv
    else if (pk === 'teste_falhou') ok = falhouEf === pv
    else if (pk === 'teste_passou') ok = passouEf === pv
    else if (pk === 'sucessos_min') ok = (suc ?? 0) >= pv
    else if (pk === 'rolou_um') ok = rolouUmEf === pv
    else if (pk === 'dado_menor_que_6') ok = dadoMenor6Ef === pv
    else if (pk === 'dados_min') ok = dadosRol >= pv
    else if (pk === 'tem_dado_falha') ok = temDadoFalhaEf === pv
    else if (pk === 'engajado') ok = est.engajado === pv
    else if (pk === 'permite_engajado') ok = true
    else if (pk === 'atrasado') ok = est.atrasado === pv
    else if (pk === 'condicao') ok = contem(est.condicoes, pv)
    else if (pk === 'sem_condicao') ok = !contem(est.condicoes, pv)
    else if (pk === 'condicao_recebida') ok = ev.condicao_recebida === pv
    else if (pk === 'dinheiro_max') ok = rec.dinheiro <= pv
    else if (pk === 'sem_concentracao_restante') ok = rec.concentracoes.length === 0
    else if (pk === 'no_limite_concentracao') ok = rec.concentracoes.length >= est.limite_concentracao
    else if (pk === 'possui_concentracao_proficiencia') ok = contem(rec.concentracoes, pv)
    else if (pk === 'possui_pista') ok = (rec.pistas >= 1) === pv
    else if (pk === 'pistas_ou_vizinhanca_min') ok = (rec.pistas + est.vizinhanca_pistas) >= pv
    else if (pk === 'vizinhanca_pistas_min') ok = est.vizinhanca_pistas >= pv
    else if (pk === 'espaco_perdicao_min') ok = est.espaco_perdicao >= pv
    else if (pk === 'restam_perdicoes_espaco') ok = est.restam_perdicoes_espaco === pv
    else if (pk === 'mapa_perdicao') ok = est.mapa_perdicao === pv
    else if (pk === 'vizinhanca') ok = Array.isArray(pv) ? contem(pv, est.vizinhanca) : est.vizinhanca === pv
    else if (pk === 'cidade') ok = Array.isArray(pv) ? contem(pv, est.cidade) : est.cidade === pv
    else if (pk === 'em_rua') ok = est.em_rua === pv
    else if (pk === 'em_encontro_rua') ok = ev.em_encontro_rua === pv || est.em_encontro_rua === pv
    else if (pk === 'unico_na_vizinhanca') ok = est.unico_na_vizinhanca === pv
    else if (pk === 'espaco_monstros_min') ok = est.espaco_monstros >= pv
    else if (pk === 'espaco_monstro_nao_epico') ok = est.espaco_monstro_nao_epico === pv
    else if (pk === 'espaco_ou_adjacente_monstros_min') ok = est.espaco_ou_adjacente_monstros >= pv
    else if (pk === 'adjacente_monstros_min') ok = est.adjacente_monstros >= pv
    else if (pk === 'vizinhanca_monstro_humano_nao_epico') ok = est.vizinhanca_monstro_humano_nao_epico === pv
    else if (pk === 'vizinhanca_monstro_nao_epico') ok = est.vizinhanca_monstro_nao_epico === pv
    else if (pk === 'mapa_monstros_min') ok = est.mapa_monstros >= pv
    else if (pk === 'monstro_epico') ok = (ev.monstro_epico === true) === pv
    else if (pk === 'monstro_elite') ok = (ev.monstro_elite === true) === pv
    else if (pk === 'monstro_humano') ok = (ev.monstro_humano === true) === pv
    else if (pk === 'monstro_subtipo') ok = ev.monstro_subtipo === pv
    else if (pk === 'monstro_espolio') ok = (ev.monstro_espolio === true) === pv
    else if (pk === 'monstro_preparado') ok = (ev.monstro_preparado === true) === pv
    else if (pk === 'dano_min') ok = (ev.dano ?? 0) >= pv
    else if (pk === 'horror_min') ok = (ev.horror ?? 0) >= pv
    else if (pk === 'nao_direto') ok = (ev.direto !== true) === pv
    else if (pk === 'alvo_esta_carta') {
      ok = ev.alvo_tts !== undefined && ev.alvo_tts !== null
        ? Number(ev.alvo_tts) === h.tts
        : (ev.alvo_esta_carta === true) === pv
    } else if (pk === 'dano_ou_espolio_no_feitico') ok = (ev.dano_ou_espolio_no_feitico === true) === pv
    else if (pk === 'ficha_mito') ok = ev.ficha_mito === pv
    else if (pk === 'na_ficha_cenario') ok = (ev.na_ficha_cenario === true) === pv
    else if (pk === 'quantidade_min') ok = (ev.quantidade ?? 0) >= pv
    else if (pk === 'espacos_movidos_min') ok = (ev.espacos_movidos ?? 0) >= pv
    else if (pk === 'gastou_dinheiro_min') ok = (ev.gastou_dinheiro ?? 0) >= pv
    else if (pk === 'mao_livre') ok = (maosLivres >= 2) === pv
    else if (pk === 'vitrine_item_ate_2') ok = est.vitrine_item_ate_2 === pv
    else if (pk === 'vitrine_item_comum') ok = est.vitrine_item_comum === pv
    else if (pk === 'vitrine_itens_min') ok = est.vitrine_itens >= pv
    else if (pk === 'acoes_realizadas_min') ok = rec.acoes_realizadas >= pv
    else if (pk === 'primeira_fase_acao') ok = est.primeira_fase_acao === pv
    else if (pk === 'outros_investigadores_mapa_min') ok = est.outros_investigadores_mapa >= pv
    else if (pk === 'outros_investigadores_espaco_min') ok = est.outros_investigadores_espaco >= pv
    else if (pk === 'espaco_com_arma') ok = est.espaco_com_arma === pv
    else if (pk === 'concentracoes_carta_min') ok = (estadoCarta.concentracoes_carta ?? 0) >= pv
    else if (pk === 'carta_tipo_descartada') ok = ev.carta_tipo_descartada === pv
    else if (pk === 'nao_possui_pacto') ok = est.nao_possui_pacto === pv
    else if (pk === 'capacidade_dano_min') ok = capDano >= pv
    else if (pk === 'capacidade_horror_min') ok = capHorror >= pv
    else if (pk === 'dano_carta_min') ok = (estadoCarta.dano ?? 0) >= pv
    else if (pk === 'horror_carta_min') ok = (estadoCarta.horror ?? 0) >= pv
    else if (pk === 'tem_dano_ou_horror') ok = ((estadoCarta.dano ?? 0) > 0 || (estadoCarta.horror ?? 0) > 0) === pv
    if (!ok) motivos.push('prerequisito:' + pk)
  }

  // Custos
  const custosAplicados = []
  const permiteEngajado = h.prerequisitos.permite_engajado === true
  const temAgnes = mapa.has(700100)
  const livroPronto = mapa.has(89500) && usoAtual(usos, 'rodada', '89500:evitar_horror_livro') === 0

  for (const cu of h.custos) {
    const ct = cu.tipo
    let qtd = cu.quantidade ?? 0
    if (cu.extra_por === 'aliados_possuidos') qtd += rec.aliados_possuidos
    let cok = true
    if (ct === 'acao' || ct === 'acao_substituicao') {
      if (rec.acoes_restantes < qtd) cok = false
      else if (est.engajado && !permiteEngajado) motivos.push('engajado_bloqueia_acao')
    } else if (ct === 'maos') cok = maosLivres >= qtd
    else if (ct === 'dinheiro') cok = rec.dinheiro >= qtd
    else if (ct === 'espolio') cok = rec.espolios >= qtd
    else if (ct === 'pista') cok = rec.pistas >= qtd
    else if (ct === 'concentracao') {
      cok = cu.proficiencia !== undefined && cu.proficiencia !== null
        ? contem(rec.concentracoes, cu.proficiencia)
        : rec.concentracoes.length >= qtd
    } else if (ct === 'horror' || ct === 'horror_direto') cok = rec.sanidade >= qtd
    else if (ct === 'custo_horror_feitico') {
      const pagaSan = rec.sanidade + rec.espolios >= qtd
      const pagaVida = temAgnes && (rec.vida + rec.espolios >= qtd)
      cok = pagaSan || pagaVida || livroPronto
    } else if (ct === 'dano' || ct === 'dano_direto') cok = rec.vida >= qtd
    else if (ct === 'dano_carta') cok = capDano >= qtd
    else if (ct === 'horror_carta') cok = capHorror >= qtd
    else if (ct === 'descartar_item') cok = rec.itens_descartaveis >= qtd
    else if (ct === 'descartar_item_ou_feitico') cok = (rec.itens_possuidos + rec.feiticos_possuidos) >= qtd
    else if (ct === 'descartar_tomo') cok = qtd === 0 || rec.tomos_possuidos >= qtd
    else if (ct === 'descartar_vitrine') cok = est.vitrine_itens >= qtd
    else if (ct === 'ficar_atrasado') cok = !est.atrasado
    else if (ct === 'remover_dado') cok = (ev.dados_rolados ?? 0) >= qtd + 1
    else if (ct === 'rerrolar_sucesso') cok = (ev.sucessos ?? 0) >= qtd

    if (!cok) motivos.push('custo_insuficiente:' + ct)
    const itemC = clone(cu)
    itemC.quantidade = qtd
    custosAplicados.push(itemC)
  }

  return { ok: motivos.length === 0, motivos, custosAplicados }
}

export function resumoHabilidades() {
  return clone(BUNDLE.resumo)
}

export function habilidadesCarta(tts) {
  const c = BUNDLE.cartas[String(Number(tts))]
  if (!c) return [null, 'Carta sem especificação de habilidades']
  const res = clone(c)
  res.detalhes = res.habilidades.map(aid => clone(BUNDLE.habilidades[aid]))
  return [res, null]
}

export function habilidadesJanela(janela) {
  const ids = BUNDLE.por_janela[janela]
  if (!ids) return []
  return ids.map(aid => clone(BUNDLE.habilidades[aid]))
}

export function avisosHabilidades(contexto) {
  if (!contexto || typeof contexto !== 'object' || !contexto.evento || typeof contexto.evento.janela !== 'string') {
    return [null, 'Informe o evento e a janela']
  }
  const { mapa, ordem } = normalizarCartas(contexto)
  const rec = normalizarRecursos(contexto, mapa, ordem)
  const est = normalizarEstado(contexto, rec, mapa)
  const ev = contexto.evento
  const incluirInd = contexto.incluir_indisponiveis === true
  const disponiveis = []
  const indisponiveis = []
  let totalAvaliadas = 0

  for (const tts of ordem) {
    const c = BUNDLE.cartas[String(tts)]
    if (!c) continue
    for (const aid of c.habilidades) {
      const h = BUNDLE.habilidades[aid]
      if (!h || !contem(h.janelas, ev.janela)) continue
      totalAvaliadas += 1
      const res = avaliar(h, c, mapa.get(tts), contexto, mapa, rec, est, ev)
      if (res.ok) {
        disponiveis.push({
          id: h.id,
          tts: h.tts,
          nome_carta: h.nome_carta,
          nome_habilidade: h.nome_habilidade,
          lado: h.lado,
          categoria: h.categoria,
          opcional: h.opcional === true,
          limite: clone(h.limite),
          custos: res.custosAplicados,
          efeitos: clone(h.efeitos),
          aviso: h.aviso,
        })
      } else if (incluirInd) {
        indisponiveis.push({
          id: h.id,
          tts: h.tts,
          nome_carta: h.nome_carta,
          nome_habilidade: h.nome_habilidade,
          motivos: res.motivos,
        })
      }
    }
  }

  const resp = {
    janela: ev.janela,
    total_avaliadas: totalAvaliadas,
    disponiveis,
  }
  if (incluirInd) resp.indisponiveis = indisponiveis
  return [resp, null]
}

export function ativarHabilidade(id, contexto) {
  if (typeof id !== 'string') return [null, 'Informe o identificador da habilidade']
  const h = BUNDLE.habilidades[id]
  if (!h) return [null, 'Habilidade desconhecida']
  if (!contexto || typeof contexto !== 'object' || !contexto.evento || typeof contexto.evento.janela !== 'string') {
    return [null, 'Informe o evento e a janela']
  }
  const { mapa, ordem } = normalizarCartas(contexto)
  if (!mapa.has(h.tts)) {
    return [{ ok: false, id, motivos: ['carta_ausente'] }, null]
  }
  const c = BUNDLE.cartas[String(h.tts)]
  const rec = normalizarRecursos(contexto, mapa, ordem)
  const est = normalizarEstado(contexto, rec, mapa)
  const res = avaliar(h, c, mapa.get(h.tts), contexto, mapa, rec, est, contexto.evento)
  if (!res.ok) {
    return [{ ok: false, id, motivos: res.motivos }, null]
  }
  return [{
    ok: true,
    id: h.id,
    tts: h.tts,
    nome_carta: h.nome_carta,
    nome_habilidade: h.nome_habilidade,
    opcional: h.opcional === true,
    custos_aplicados: res.custosAplicados,
    efeitos: clone(h.efeitos),
    registrar_uso: { escopo: h.limite.escopo, id: h.id },
    aviso: h.aviso,
  }, null]
}
