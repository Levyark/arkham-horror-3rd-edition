// Runtime universal das 165 cartas do códice (#1–#165) e dos 92 monstros revisados.
// Paridade exata de saída com private/biblioteca/tabletop.lua (M.codice).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_DIR = process.env.AH_BASE_DIR ? resolve(ROOT, process.env.AH_BASE_DIR) : resolve(ROOT, 'private/biblioteca')
const CODEX = JSON.parse(readFileSync(resolve(BASE_DIR, 'codice.json'), 'utf8'))
const BOOK = JSON.parse(readFileSync(resolve(BASE_DIR, 'biblioteca.json'), 'utf8'))

const VIZINHANCAS = {}
const LOCAIS = {}
for (const a of Object.values(BOOK.areas)) {
  VIZINHANCAS[a.name] = a.spaces
  for (const s of a.spaces) LOCAIS[s] = a.name
}
const ARCHIVE = {}
const CARDS_BY_TTS = {}
const CENARIOS = {}
for (const [k, c] of Object.entries(BOOK.cards)) {
  CARDS_BY_TTS[Number(k)] = c
  if (c.number != null) ARCHIVE[c.number] = c
}
for (const s of Object.values(BOOK.scenarios)) {
  CENARIOS[s.lua] = {
    nome: s.name,
    inicio: s.space,
    mapa_inicial: s.board.map_nodes.map(n => n.node_name),
  }
}

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
const exigir = (cond, msg) => { if (!cond) throw new Error(msg) }
const lista = (t, campo) => {
  exigir(Array.isArray(t), 'Falta a lista de ' + campo)
  return t
}
const quantidade = n => {
  exigir(typeof n === 'number' && Number.isInteger(n) && n >= 0, 'Contagem inválida')
  return n
}
const novaReacao = (resultado, n, motivo) => {
  const passos = []
  resultado.reacoes.push({ carta: n, motivo, passos })
  return (tipo, dados) => {
    const passo = dados ? { ...dados } : {}
    passo.tipo = tipo
    passos.push(passo)
  }
}
const instaveis = (chave, descarte) => {
  const cenario = CENARIOS[chave]
  exigir(cenario, 'Cenário desconhecido')
  if (descarte == null || descarte === false) return [cenario.inicio]
  const c = CARDS_BY_TTS[Number(descarte)]
  exigir(c && c.event, 'Descarte de evento inválido')
  exigir(BOOK.scenarios[c.scenario]?.lua === chave, 'Evento de outro cenário')
  return c.event.doom.map(([sp]) => sp)
}
const lerCicatriz = c => {
  if (typeof c === 'string') return [c, false]
  exigir(c && typeof c === 'object' && typeof c.espaco === 'string' && typeof c.curada === 'boolean',
    'Informe o espaço e se a cicatriz está curada')
  return [c.espaco, c.curada]
}

// === Global (#1, #2, #61) ===
function avaliarGlobal(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado global')
  const r = { reacoes: [], acoes: [] }
  const evento = mesa.evento
  if (evento) {
    exigir(typeof evento === 'object' && typeof evento.tipo === 'string', 'Evento global inválido')
    if (evento.tipo === 'surto') {
      if (quantidade(evento.perdicao_espaco) >= 4) {
        const p = novaReacao(r, 1, 'surto')
        p('remover_perdicao', { espaco: evento.espaco, quantidade: 3 })
        p('perdicao_outros_espacos_vizinhanca', { vizinhanca: evento.vizinhanca, exceto: evento.espaco, quantidade: 1 })
        p('perdicao_cenario', { quantidade: 1 })
      }
    } else if (evento.tipo === 'anomalia') {
      const maxSp = quantidade(evento.perdicao_espaco)
      const totNb = quantidade(evento.perdicao_vizinhanca)
      const ativa = evento.anomalia_ativa === true
      if (ativa && totNb === 0) {
        novaReacao(r, 2, 'limpeza')('remover_anomalia', { vizinhanca: evento.vizinhanca })
      } else if (!ativa && (maxSp >= 3 || totNb >= 5)) {
        novaReacao(r, 2, 'limiar')('colocar_anomalia', { vizinhanca: evento.vizinhanca })
      } else if (ativa && quantidade(evento.nova_perdicao) > 0) {
        novaReacao(r, 2, 'desvio')('perdicao_cenario', { quantidade: evento.nova_perdicao })
      }
    } else if (evento.tipo === 'terror') {
      if (quantidade(evento.perdicao_vizinhanca) >= 6) {
        const p = novaReacao(r, 61, 'limiar_terror')
        p('remover_perdicao_espaco', { vizinhanca: evento.vizinhanca })
        p('perdicao_cenario', { quantidade: 1 })
        if (evento.baralho_vazio === true) p('perdicao_cenario', { quantidade: 1 })
        else p('espalhar_terror', { vizinhanca: evento.vizinhanca })
      }
    }
  }
  if (mesa.tem_terror === true) {
    r.acoes.push({ carta: 61, tipo: 'conter_terror', habilidade: 'Influência', modificador: 0, efeito: 'descartar_terror_por_sucesso' })
  }
  return r
}

// === Azathoth se Aproxima (#3–#9) ===
function avaliarAzathoth(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Azathoth')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 2 || (n >= 3 && n <= 9), 'Carta alheia a Azathoth')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const pistas8 = quantidade(mesa.pistas_8 ?? 0)
  const marcadores = quantidade(mesa.marcadores ?? 0)
  const barreira = mesa.barreira_destruida === true || Boolean(ativas[6] && mesa.seis_verso === true)
  const r = { reacoes: [], acoes: [], barreira_destruida: barreira }
  if (ativas[3]) {
    if (pistas >= 3 && !ativas[4]) novaReacao(r, 3, 'pistas')('acrescentar', { numero: 4 })
    if (perdicao >= 3) {
      const p = novaReacao(r, 3, 'perdicao')
      p('virar', { numero: 3 })
      p('aparecer_cultista_fundo', { alvo: 'rua_mais_proxima_lider' })
      p('acrescentar', { numero: 5 })
      p('arquivar', { numero: 3 })
    }
  }
  if (ativas[4]) {
    if (mesa.lado_4 === 'face') {
      const p = novaReacao(r, 4, 'entrada')
      p('distribuir_marcadores', {
        cores: ['azul', 'vermelho', 'branco', 'branco', 'branco'],
        espacos: ['Gazeta de Arkham', 'Caverna Negra', 'Praça da Independência', 'Ilha Não Visitada', 'Lanchonete da Velma'],
      })
      p('virar', { numero: 4 })
    }
    if (mesa.espaco_com_marcador === true) {
      r.acoes.push({
        carta: 4, tipo: 'revelar_marcador', branco: 'descartar',
        azul: { acrescentar: 6 }, vermelho: { acrescentar: 7, lado: barreira ? 'verso' : 'frente' },
      })
    }
    if (mesa.azul_revelado === true && mesa.vermelho_revelado === true) {
      const p = novaReacao(r, 4, 'ambos_coloridos')
      p('remover_marcadores_restantes')
      p('arquivar', { numero: 4 })
    }
  }
  if (ativas[5]) {
    if (pistas >= 3 && marcadores === 0 && !ativas[4] && !ativas[6] && !ativas[7]) {
      novaReacao(r, 5, 'pistas')('acrescentar', { numero: 4 })
    }
    if (perdicao >= 7) {
      const p = novaReacao(r, 5, 'perdicao')
      p('acrescentar', { numero: 8 })
      p('acrescentar', { numero: 9 })
      p('arquivar', { numero: 5 })
    }
  }
  if (ativas[6]) {
    if (mesa.evento === 'entrada_6') {
      novaReacao(r, 6, 'entrada')('aparecer_cultistas_fundo', { quantidade: 2, espaco: 'local_do_ritual' })
    }
    if (!barreira && mesa.espaco === 'ritual' && pistas >= 5) {
      r.acoes.push({ carta: 6, tipo: 'interromper_ritual', pistas_da_ficha: 5, efeito: [{ tipo: 'remover_marcador_azul' }, { tipo: 'virar', numero: 6 }] })
    }
  }
  if (ativas[7]) {
    if (mesa.evento === 'entrada_7' && !barreira) {
      novaReacao(r, 7, 'entrada')('recuar_investigadores', { espaco: 'epicentro', passos: 1, ordem: 'assentos_a_partir_do_revelador' })
    }
    if (barreira && mesa.espaco === 'epicentro' && pistas >= 3) {
      r.acoes.push({ carta: 7, tipo: 'proteger_arkham', pistas_da_ficha: 3, efeito: [{ tipo: 'ler_verso', numero: 5 }, { tipo: 'vitoria' }] })
    }
  }
  if (ativas[8]) {
    if (mesa.lado_8 === 'face') {
      const p = novaReacao(r, 8, 'entrada')
      p('mito_acrescentar', { perdicao: 1, explosao: 1 })
      p('manter_apenas_vermelho', { padrao: 'Estação Ferroviária' })
      p('arquivar_se_ativas', { numeros: [4, 6, 7] })
      p('virar', { numero: 8 })
    }
    if (mesa.espaco === 'epicentro') r.acoes.push({ carta: 8, tipo: 'entrar_futuro', destino: 'O Futuro' })
    if (pistas8 >= 5) {
      const p = novaReacao(r, 8, 'pistas_8')
      p('ler_verso', { numero: 9, efeito: 'Perdido no Tempo' })
      p('vitoria')
    }
    if (perdicao >= 13) {
      const p = novaReacao(r, 8, 'perdicao')
      p('ler_verso', { numero: 9, efeito: 'Caos Cego' })
      p('derrota')
    }
  }
  if (ativas[9] && mesa.espaco === 'O Futuro' && pistas >= 1) {
    r.acoes.push({
      carta: 9, tipo: 'ritual_futuro', habilidade: 'Conhecimento', modificador: -2,
      sucesso: [{ tipo: 'mover_pista_para_carta', numero: 8, quantidade: 1 }],
    })
  }
  return r
}

// === Banquete para Umôrdhoth (#10–#19) ===
function avaliarBanquete(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado da ficha')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir([1, 10, 11, 12, 18].includes(n), 'Carta alheia ao códice deste cenário')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  exigir((ativas[10] || ativas[12]) && !(ativas[10] && ativas[12]), 'Confira #10 e #12')
  exigir((ativas[11] || ativas[18]) && !(ativas[11] && ativas[18]), 'Confira #11 e #18')
  exigir(!ativas[18] || ativas[12], 'Resolva #10 antes de #18')
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const marcas = quantidade(mesa.marcadores)
  exigir(marcas <= 6 && (ativas[12] || marcas === 0), 'Confira os marcadores de adoradores derrotados')
  const resultado = { reacoes: [] }
  const versoDez = passo => {
    passo('virar', { numero: 10 })
    passo('receber', { alvo: 'lider', nome: 'Lita Chantler' })
    passo('aparecer_reservado', { nome: 'Caçador Mascarado', engajado: 'lider' })
    for (let n = 13; n <= 17; n++) {
      const c = ARCHIVE[n]
      const zona = LOCAIS[c.sections[0].label]
      passo('embaralhar_no_topo', { numero: n, zona, cartas_do_topo: 2 })
    }
    passo('marcador_oculto_por_vizinhanca')
    passo('acrescentar', { numero: 12 })
    passo('arquivar', { numero: 10 })
  }
  if (ativas[10] && pistas >= 3) {
    const passo = novaReacao(resultado, 10, 'pistas')
    passo('descartar_pistas_da_ficha', { quantidade: pistas })
    versoDez(passo)
  }
  if (ativas[11] && (perdicao >= 8 || marcas >= 5)) {
    const passo = novaReacao(resultado, 11, marcas >= 5 ? 'quinto_marcador' : 'perdicao')
    passo('virar', { numero: 11 })
    if (ativas[10]) versoDez(passo)
    passo('aparecer_epico', { numero: 19, espaco: 'Morro do Carrasco' })
    passo('acrescentar', { numero: 18 })
    passo('arquivar', { numero: 11 })
  }
  if (ativas[18]) {
    const iniciais = quantidade(mesa.iniciais)
    exigir(iniciais >= 1 && iniciais <= 6, 'Confira a quantidade inicial de investigadores')
    exigir(typeof mesa.derrotado === 'boolean', 'Informe se o monstro épico foi derrotado')
    if (mesa.derrotado) {
      const passo = novaReacao(resultado, 12, 'epico_derrotado')
      passo('virar', { numero: 12 })
      passo('vitoria')
    } else {
      resultado.epico = {
        numero: 19, vida: 8 + 4 * iniciais - 2 * marcas, movimento: 1, ataque: -2, evasao: -1,
        dano: 3, horror: 3, enorme: true, cacador: true, pistas_para_dano_extra: pistas,
      }
    }
    if (perdicao >= 15) {
      const passo = novaReacao(resultado, 18, 'perdicao')
      passo('virar', { numero: 18 })
      passo('derrota')
    }
  }
  return resultado
}

// === Véu do Crepúsculo (#20–#28) ===
function avaliarVeu(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado da mesa')
  const ativas = {}
  let etapa = null
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
    if (n !== 2 && n !== 21 && n !== 25) {
      exigir([20, 22, 23, 24, 26, 27].includes(n), 'Carta alheia ao cenário')
      exigir(!etapa, 'Etapas incompatíveis no códice')
      etapa = n
    }
  }
  exigir(ativas[21] && etapa, 'Informe #21 e a etapa do códice')
  exigir(etapa === 27 || ((etapa === 24 || etapa === 26) === Boolean(ativas[25])), 'Confira a presença de #25')
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const zonas = CENARIOS.veil_of_twilight.mapa_inicial
  const mapa = { livres: [], bairros: {}, ocupadas: {}, abertas: 0, curadas: 0 }
  for (const b of zonas) mapa.bairros[b] = VIZINHANCAS[b]
  for (const c of lista(mesa.cicatrizes, 'cicatrizes')) {
    const [espaco, curada] = lerCicatriz(c)
    const bairro = LOCAIS[espaco]
    exigir(mapa.bairros[bairro], 'Cicatriz fora do mapa')
    exigir(!mapa.ocupadas[bairro], 'Mais de uma cicatriz na vizinhança')
    mapa.ocupadas[bairro] = { espaco, curada }
    if (curada) mapa.curadas++
    else mapa.abertas++
  }
  for (const b of zonas) {
    if (!mapa.ocupadas[b]) mapa.livres.push({ bairro: b, espacos: clone(mapa.bairros[b]) })
  }
  const r = { abertas: mapa.abertas, curadas: mapa.curadas, reacoes: [], acoes: [] }
  const marcar = (passo, n) => passo('escolher_vizinhancas_distintas', {
    quantidade: n, opcoes: clone(mapa.livres), insuficientes: mapa.livres.length < n, cicatrizes_por_vizinhanca: 1,
  })
  const verso26 = () => [
    { tipo: 'virar', numero: 26, efeito: 'Como um Deus' },
    { tipo: 'aparecer_epico', numero: 28, espaco: 'Sociedade Histórica' },
    { tipo: 'acrescentar', numero: 27 },
    { tipo: 'arquivar', numero: 26 },
  ]
  const evento = mesa.evento
  if (evento) {
    exigir(typeof evento === 'object', 'Evento inválido')
    if (evento.tipo === 'anomalia') {
      const bairro = evento.bairro
      const locais = mapa.bairros[bairro]
      exigir(locais, 'Anomalia fora do mapa')
      if (!mapa.ocupadas[bairro]) {
        exigir(evento.perdicao && typeof evento.perdicao === 'object', 'Falta a perdição por espaço da vizinhança')
        let maior = -1
        let empate = []
        for (const sp of locais) {
          const v = quantidade(evento.perdicao[sp] ?? 0)
          if (v > maior) { maior = v; empate = [] }
          if (v === maior) empate.push(sp)
        }
        novaReacao(r, 21, 'anomalia')('colocar_cicatriz', { escolher: empate })
      }
    } else if (evento.tipo === 'acrescentar_26') {
      exigir(etapa === 26, '#26 não está na frente do códice')
      marcar(novaReacao(r, 26, 'entrada'), 2)
    } else {
      exigir(etapa === 27 && ['encontro', 'espreitador', 'desengajar'].includes(evento.tipo), 'Evento incompatível com a etapa')
    }
  }
  if (etapa === 20) {
    exigir(mapa.curadas === 0, 'Só é possível curar após virar #21')
    if (pistas + perdicao >= 2) {
      const passo = novaReacao(r, 20, 'total_na_ficha')
      passo('virar', { numero: 20 })
      passo('virar', { numero: 21 })
      passo('adesao_individual', {
        receber: 'Pacto Obscuro',
        alguma: [{ tipo: 'acrescentar', numero: 24 }, { tipo: 'acrescentar', numero: 25 }],
        nenhuma: [
          { tipo: 'embaralhar_reservados', atributo: 'Loja' },
          { tipo: 'acrescentar_ao_repositorio', monstro: 1, explosao: 1 },
          { tipo: 'acrescentar', numero: 22 },
        ],
      })
      passo('arquivar', { numero: 20 })
    }
    return r
  }
  if (mesa.espaco) {
    const bairro = LOCAIS[mesa.espaco]
    const marca = mapa.ocupadas[bairro]
    if (marca && !marca.curada && marca.espaco === mesa.espaco && pistas >= 2) {
      r.acoes.push({ carta: 21, tipo: 'curar_cicatriz', pistas_da_ficha: 2, espaco: mesa.espaco })
    }
    if (ativas[25] && mapa.bairros[bairro]) {
      const vistas = {}
      const destinos = []
      for (const b of lista(mesa.anomalias, 'vizinhanças com anomalia')) {
        exigir(mapa.bairros[b] && !vistas[b], 'Confira as vizinhanças com anomalia')
        vistas[b] = true
        for (const s of mapa.bairros[b]) destinos.push(s)
      }
      if (vistas[bairro]) {
        exigir(mesa.descarte !== undefined && mesa.descarte !== null, 'Informe o evento descartado ou false')
        const inst = instaveis('veil_of_twilight', mesa.descarte || null)
        r.acoes.push({
          carta: 25, tipo: 'sondar_vazio', habilidade: 'Conhecimento', modificador: -1,
          sucesso: [{ tipo: 'mover', escolher: destinos }],
          falha: [{ tipo: 'mover', escolher: inst }, { tipo: 'horror', quantidade: 1 }],
        })
      }
    }
  }
  if ((etapa === 22 || etapa === 24) && mapa.curadas >= 1) {
    const passo = novaReacao(r, etapa, 'primeira_cura')
    passo('virar', { numero: etapa })
    if (etapa === 22) { marcar(passo, 2); passo('acrescentar', { numero: 23 }) }
    else passo('decisao_do_grupo', { permanecer: [{ tipo: 'acrescentar', numero: 26, evento: 'acrescentar_26' }], trair: verso26() })
    passo('arquivar', { numero: etapa })
  } else if ((etapa === 23 || etapa === 26) && mapa.curadas >= 3) {
    const passo = novaReacao(r, etapa, 'tres_curas')
    passo('virar', { numero: etapa === 23 ? 23 : 25 })
    passo('vitoria', { vencedores: etapa === 23 ? 'investigadores' : 'leais_a_loja' })
  } else if (etapa === 27) {
    const n = quantidade(mesa.iniciais)
    exigir(n >= 1 && n <= 6 && typeof mesa.derrotado === 'boolean', 'Confira investigadores iniciais e estado do Serviçal')
    if (mesa.derrotado) {
      const passo = novaReacao(r, 27, 'epico_derrotado')
      passo('virar', { numero: 27, efeito: 'Arkham Estigmatizada' })
      passo('vitoria')
    } else {
      r.epico = { numero: 28, vida: 2 + 2 * n + 3 * mapa.abertas, ataque: 0, evasao: 0, dano: 2, horror: 2, espreitador: true }
      if (evento) {
        if (evento.tipo === 'encontro') {
          exigir(evento.trecho && evento.trecho.rotulo, 'Informe apenas o trecho lido')
          if (evento.trecho.menciona_sanford) {
            const passo = novaReacao(r, 27, 'carl_sanford')
            passo('interromper_encontro')
            passo('mover_epico', { numero: 28, alvo: 'investigador' })
            passo('engajar', { numero: 28, alvo: 'investigador' })
            passo('dano_horror', { dano: r.epico.dano, horror: r.epico.horror })
          }
        } else if (evento.tipo === 'espreitador' || evento.tipo === 'desengajar') {
          exigir(typeof evento.espaco === 'string' && evento.espaco !== '', 'Informe o espaço do efeito')
          novaReacao(r, 28, evento.tipo)('perdicao', { espaco: evento.espaco, quantidade: 1 })
        }
      }
    }
  }
  const limites = { 22: 6, 23: 8, 24: 6, 26: 9, 27: 13 }
  if (perdicao >= limites[etapa]) {
    const passo = novaReacao(r, etapa, 'perdicao')
    if (etapa !== 26) passo('virar', { numero: etapa })
    if (etapa === 27) passo('derrota', { efeito: 'A Chave e o Portal' })
    else {
      if (etapa === 22 || etapa === 24) marcar(passo, 1)
      for (const p of verso26()) passo(p.tipo, p)
      if (etapa !== 26) passo('arquivar', { numero: etapa })
    }
  }
  return r
}

// === Ecos das Profundezas (#29–#40) ===
function avaliarEcos(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado da mesa')
  const marcas = quantidade(mesa.marcadores)
  exigir(marcas <= 4, 'Só existem quatro vínculos')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir([2, 29, 30, 31, 36, 37, 38].includes(n), 'Confira o códice de Ecos')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const tem = n => (ativas[n] ? 1 : 0)
  exigir(tem(30) + tem(37) + tem(38) === 1, 'Confira a progressão da perdição')
  exigir(tem(29) + tem(31) + tem(36) <= 1, 'Confira a progressão da investigação')
  exigir(!ativas[29] || marcas === 0, 'Marcador antes de investigar')
  exigir(!ativas[36] || !ativas[38], 'Arquive #36 ao acrescentar #38')
  exigir(ativas[29] || ativas[31] || (marcas === 4 && (ativas[36] || ativas[38])), 'Falta a etapa da investigação')
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const r = { acoes: [], reacoes: [], anexos: {}, epicos: {} }
  const testeEcos = (n, habilidade, modificador, espolios) => {
    const passar = [{ tipo: 'virar', numero: n }]
    if (n === 36) passar.push({ tipo: 'vitoria' })
    else { passar.push({ tipo: 'marcador_na_ficha', quantidade: 1 }); passar.push({ tipo: 'arquivar', numero: n }) }
    return {
      carta: n, tipo: 'teste_opcional', habilidade, modificador,
      espolios_maximos: quantidade(espolios), dados_por_espolio: 1, sucesso: passar, falha: [],
    }
  }
  if (ativas[29] && pistas >= 3) {
    const passo = novaReacao(r, 29, 'pistas')
    passo('virar', { numero: 29 })
    passo('acrescentar', { numero: 31 })
    passo('separar', { numeros: [32, 33, 34, 35] })
    passo('arquivar', { numero: 29 })
  }
  if (ativas[31]) {
    const vistos = {}
    const pendentes = []
    const anexo = n => {
      exigir([32, 33, 34, 35].includes(n), 'Carta de vínculo inválida')
      exigir(!vistos[n], 'Vínculo em duas posições')
      vistos[n] = true
      const a = ARCHIVE[n].attachment
      return { bairro: a.zone, habilidade: a.skill, modificador: a.modifier }
    }
    for (const n of lista(mesa.separadas, 'cartas separadas')) pendentes.push({ numero: n, bairro: anexo(n).bairro })
    for (const n of lista(mesa.anexadas, 'cartas anexadas')) r.anexos[n] = anexo(n)
    exigir(pendentes.length + mesa.anexadas.length + marcas === 4, "Confira os quatro vínculos de R'lyeh")
    if (mesa.espaco === 'Observatório' && pistas >= 2 && pendentes.length > 0) {
      r.acoes.push({ carta: 31, tipo: 'sortear_e_anexar', pistas_da_ficha: 2, reserva: pendentes })
    }
    if (marcas === 4) {
      const passo = novaReacao(r, 31, 'quatro_marcadores')
      passo('virar', { numero: 31, efeito: ativas[38] ? 'Antes Tarde do que Nunca' : 'Para as Docas do Rio!' })
      if (!ativas[38]) passo('acrescentar', { numero: 36 })
      passo('arquivar', { numero: 31 })
    }
  } else if (ativas[36] && mesa.espaco === 'Docas do Rio') {
    r.acoes.push(testeEcos(36, 'Conhecimento', -2, mesa.espolios))
  }
  if (ativas[30] && perdicao >= 4) {
    const passo = novaReacao(r, 30, 'perdicao')
    passo('virar', { numero: 30 })
    passo('aparecer_epico', { numero: 39, espaco: 'Ilha Não Visitada' })
    passo('acrescentar', { numero: 37 })
    passo('arquivar', { numero: 30 })
  }
  if (ativas[37] && perdicao >= 9) {
    const passo = novaReacao(r, 37, 'perdicao')
    passo('virar', { numero: 37 })
    if (ativas[36]) passo('arquivar', { numero: 36 })
    passo('aparecer_epico', { numero: 40, espaco: 'Docas do Rio' })
    passo('acrescentar', { numero: 38 })
    passo('arquivar', { numero: 37 })
  }
  if (!ativas[30]) {
    const n = quantidade(mesa.iniciais)
    exigir(n >= 1 && n <= 6, 'Confira a quantidade inicial de investigadores')
    exigir(typeof mesa.servical_derrotado === 'boolean', 'Informe se o Serviçal foi derrotado')
    if (!mesa.servical_derrotado) {
      r.epicos[39] = { numero: 39, vida: 4 + 2 * n, ataque: -2, evasao: -1, dano: 2, horror: 2, enorme: true, espreitador: true }
    }
    if (ativas[38]) {
      const vida = 8 + 4 * n - 3 * marcas
      const dano = quantidade(mesa.dano_cthulhu)
      if (dano >= vida || mesa.cthulhu_derrotado === true) {
        const passo = novaReacao(r, 38, 'cthulhu_derrotado')
        passo('virar', { numero: 38 })
        passo('vitoria', { vida, dano_sofrido: dano })
      } else {
        r.epicos[40] = { numero: 40, vida, ataque: -3, evasao: -1, dano: 3, horror: 3, enorme: true, espreitador: true }
      }
      if (perdicao >= 13) {
        const passo = novaReacao(r, 38, 'perdicao')
        passo('virar', { numero: 38 })
        passo('derrota')
      }
    }
  }
  if (mesa.evento) {
    exigir(typeof mesa.evento === 'object', 'Evento inválido')
    if (mesa.evento.tipo === 'apos_encontro') {
      exigir(VIZINHANCAS[mesa.evento.bairro], 'Informe a vizinhança do encontro resolvido')
      for (const n of Object.keys(r.anexos).map(Number).sort((a, b) => a - b)) {
        const a = r.anexos[n]
        if (a.bairro === mesa.evento.bairro) {
          novaReacao(r, n, 'apos_encontro')('teste_opcional', testeEcos(n, a.habilidade, a.modificador, mesa.espolios))
        }
      }
    } else if (mesa.evento.tipo === 'ativacao') {
      exigir(r.epicos[mesa.evento.numero] && typeof mesa.evento.preparado === 'boolean', 'Confira o épico e seu estado')
      if (mesa.evento.preparado) novaReacao(r, mesa.evento.numero, 'espreitador')('horror', { alvo: 'cada_investigador', quantidade: 1 })
    } else {
      exigir(false, 'Evento de Ecos desconhecido')
    }
  }
  return r
}

// === Tiros na Escuridão (#41–#52) ===
function avaliarTiros(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Tiros')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 1 || (n >= 41 && n <= 52), 'Carta alheia a Tiros na Escuridão')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const fichas41 = quantidade(mesa.fichas_cenario ?? (pistas + perdicao))
  const dano44 = quantidade(mesa.dano_cenario ?? 0)
  const horror44 = quantidade(mesa.horror_cenario ?? 0)
  const vitimas = quantidade(mesa.vitimas ?? 0)
  const alianca = mesa.alianca
  const r = { reacoes: [], acoes: [], escolhas: [] }
  if (ativas[41]) {
    if (mesa.lado_41 === 'back') {
      if (perdicao >= 6) { const p = novaReacao(r, 41, 'perdicao'); p('acrescentar', { numero: 52 }); p('arquivar', { numero: 41 }) }
    } else if (fichas41 >= 3) {
      const p = novaReacao(r, 41, 'fichas')
      p('dano_ou_horror_cada', { quantidade: perdicao })
      p('acrescentar', { numero: 51 })
      p('virar', { numero: 41 })
    }
  }
  if (ativas[42] && mesa.evento === 'obannion_derrotado') {
    r.escolhas.push({
      carta: 42, id: 'alianca_sheldon', modo: 'grupo',
      opcoes: [
        { id: 'propor', passos: [
          { tipo: 'embaralhar_reservados', grupo: 'obannion' }, { tipo: 'mito', ficha: 'perdicao' },
          { tipo: 'receber', nome: 'Aleijador', card_id: 43800 },
          { tipo: 'acrescentar', numero: 44, lado: 'sheldon' }, { tipo: 'acrescentar', numero: 45, lado: 'sheldon' },
          { tipo: 'arquivar', numero: 42 }, { tipo: 'arquivar', numero: 43 },
        ] },
        { id: 'recusar', passos: [{ tipo: 'embaralhar_um_reservado', grupo: 'obannion' }, { tipo: 'compra_mito', alvo: 'lider' }] },
      ],
    })
  }
  if (ativas[43] && mesa.evento === 'sheldon_derrotado') {
    r.escolhas.push({
      carta: 43, id: 'alianca_obannion', modo: 'grupo',
      opcoes: [
        { id: 'propor', passos: [
          { tipo: 'embaralhar_reservados', grupo: 'sheldon' }, { tipo: 'mito', ficha: 'monstro' },
          { tipo: 'receber', nome: 'Limpador', card_id: 44600 },
          { tipo: 'acrescentar', numero: 44, lado: 'obannion' }, { tipo: 'acrescentar', numero: 45, lado: 'obannion' },
          { tipo: 'arquivar', numero: 43 }, { tipo: 'arquivar', numero: 42 },
        ] },
        { id: 'recusar', passos: [{ tipo: 'embaralhar_um_reservado', grupo: 'sheldon' }, { tipo: 'compra_mito', alvo: 'lider' }] },
      ],
    })
  }
  if (ativas[44]) {
    if (alianca === 'sheldon') {
      if (mesa.espaco === 'Fortaleza Sheldon') r.acoes.push({ carta: 44, tipo: 'atacar_rival', habilidade: 'Influência', modificador: 0, alvo: 'obannion', dano: 2, dinheiro: 1 })
      if (dano44 >= 4) {
        const p = novaReacao(r, 44, 'dano_cenario')
        p('remover_dano_cenario', { quantidade: dano44 }); p('acrescentar', { numero: 49 }); p('arquivar', { numero: 44 }); p('arquivar', { numero: 45 })
      }
    } else if (alianca === 'obannion') {
      if (mesa.espaco === "Fortaleza O'Bannion") r.acoes.push({ carta: 44, tipo: 'atacar_rival', habilidade: 'Influência', modificador: 0, alvo: 'sheldon', dano: 2, concentrar: 1 })
      if (horror44 >= 4) {
        const p = novaReacao(r, 44, 'horror_cenario')
        p('remover_horror_cenario', { quantidade: horror44 }); p('acrescentar', { numero: 48 }); p('arquivar', { numero: 44 }); p('arquivar', { numero: 45 })
      }
    }
  }
  if (ativas[45]) {
    if ((alianca === 'sheldon' && mesa.espaco === "Fortaleza O'Bannion") || (alianca === 'obannion' && mesa.espaco === 'Fortaleza Sheldon')) {
      r.acoes.push({ carta: 45, tipo: 'jogo_duplo', habilidade: 'Influência', modificador: -1, sucesso: [{ tipo: 'acrescentar', numero: 46 }] })
    }
    if (mesa.evento === 'acerto') {
      const rival = alianca === 'obannion' ? 'sheldon' : 'obannion'
      const localP = alianca === 'obannion' ? 'Docas do Rio' : 'La Bella Luna'
      r.escolhas.push({
        carta: 45, id: 'acerto_45', modo: 'grupo',
        opcoes: [
          { id: 'monstro', passos: [{ tipo: 'aparecer_monstro', atributo: rival }] },
          { id: 'perdicao', passos: [{ tipo: 'perdicao', espaco: localP, quantidade: 1 }] },
        ],
      })
    }
  }
  if (ativas[46]) {
    if (mesa.evento === 'acerto') novaReacao(r, 46, 'acerto')('virar', { numero: 46 })
    else if (mesa.lado_46 === 'back') {
      if (dano44 === horror44) {
        const p = novaReacao(r, 46, 'equilibrio')
        p('remover_dano_horror_cenario'); p('virar', { numero: 46 })
      } else if (mesa.marcador_branco_46 === true) {
        const p = novaReacao(r, 46, 'desequilibrio_reincidente')
        p('dano_horror_todos_e_aliados', { dano: 1, horror: 1 }); p('remover_dano_horror_cenario'); p('acrescentar', { numero: 47 }); p('arquivar', { numero: 46 })
      } else {
        const p = novaReacao(r, 46, 'desequilibrio')
        p('dano_horror_todos_e_aliados', { dano: 1, horror: 1 }); p('remover_dano_horror_cenario'); p('colocar_marcador_branco', { numero: 46 }); p('virar', { numero: 46 })
      }
    } else {
      r.acoes.push({ carta: 46, tipo: 'acalmar_ruas', habilidade: 'Influência', modificador: 0, efeito: 'descartar_perdicao_ou_humano_por_sucesso' })
    }
  }
  if (ativas[47] && vitimas >= 4) { const p = novaReacao(r, 47, 'vitimas'); p('virar', { numero: 47 }); p('derrota', { vencedores: 'nenhum' }) }
  if (ativas[48] && mesa.bases_sheldon_restantes === 0) { const p = novaReacao(r, 48, 'bases_derrotadas'); p('virar', { numero: 48 }); p('vitoria', { vencedores: 'obannion' }) }
  if (ativas[49] && mesa.fortaleza_obannion_derrotada === true) { const p = novaReacao(r, 49, 'fortaleza_derrotada'); p('virar', { numero: 49 }); p('vitoria', { vencedores: 'sheldon' }) }
  if (ativas[50]) {
    if (quantidade(mesa.pistas_sheldon ?? 0) >= 4 && quantidade(mesa.pistas_obannion ?? 0) >= 4) {
      const p = novaReacao(r, 50, 'paz'); p('virar', { numero: 50 }); p('vitoria', { vencedores: 'investigadores' })
    }
    if (mesa.espaco === 'Fortaleza Sheldon' || mesa.espaco === "Fortaleza O'Bannion") {
      r.acoes.push({ carta: 50, tipo: 'quebrar_elos', habilidade: 'Determinação', modificador: -1, efeito: 'mover_pistas_para_fortaleza' })
    }
  }
  if (ativas[51]) {
    if (mesa.lado_51 === 'back') {
      if (pistas >= 6) { const p = novaReacao(r, 51, 'pistas'); p('acrescentar', { numero: 50 }); p('arquivar', { numero: 51 }) }
    } else if (pistas >= 4) {
      const p = novaReacao(r, 51, 'pistas'); p('mito', { ficha: 'branco' }); p('virar', { numero: 51 })
    }
  }
  if (ativas[52] && perdicao >= 12) { const p = novaReacao(r, 52, 'perdicao'); p('virar', { numero: 52 }); p('derrota', { vencedores: 'nenhum' }) }
  return r
}

// === O Silêncio de Tsathoggua (#53–#60) ===
function avaliarTsathoggua(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Tsathoggua')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 2 || (n >= 53 && n <= 60), 'Carta alheia a Tsathoggua')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const marcadores = quantidade(mesa.marcadores ?? 0)
  const r = { reacoes: [], acoes: [] }
  if (ativas[53]) {
    if (mesa.lado_53 === 'back') {
      if (marcadores >= 2 && !ativas[57]) novaReacao(r, 53, 'marcadores')('acrescentar', { numero: 57 })
      if (perdicao >= 5 && !ativas[59] && !ativas[58]) novaReacao(r, 53, 'perdicao')('acrescentar', { numero: 59 })
    } else if (perdicao >= 2) {
      const p = novaReacao(r, 53, 'perdicao')
      p('virar', { numero: 53 })
      p('aparecer_monstro', { atributo: 'aberracao', espaco: 'Caverna Negra', marcador: 'branco', elite: 1 })
    }
  }
  if (ativas[54]) {
    if (mesa.lado_54 === 'back') {
      if (mesa.verde_revelado === true && mesa.azul_revelado === true) {
        const p = novaReacao(r, 54, 'revelados'); p('descartar_marcadores_restantes'); p('arquivar', { numero: 54 })
      } else if (mesa.espaco_com_marcador === true) {
        r.acoes.push({
          carta: 54, tipo: 'revelar_marcador', vermelho: 'descartar',
          verde: { anexar: 55, zona: 'Zona Norte' }, azul: { anexar: 56, zona: 'Cidade Alta' },
        })
      }
    } else if (pistas >= 2) {
      const p = novaReacao(r, 54, 'pistas')
      p('virar', { numero: 54 })
      p('distribuir_marcadores', { cores: ['verde', 'azul', 'vermelho'], espacos: ['Caverna Negra', 'Prédio de Ciências', 'Ilha Não Visitada'] })
    }
  }
  if (ativas[55] && mesa.evento === 'apos_encontro_zona_norte') {
    r.acoes.push({ carta: 55, tipo: 'desativar_maquina', habilidade: 'Observação', modificador: 0, pistas_da_ficha: 2, sucesso: [{ tipo: 'mover_marcador', cor: 'verde' }, { tipo: 'arquivar', numero: 55 }] })
  }
  if (ativas[56] && mesa.evento === 'apos_encontro_cidade_alta') {
    r.acoes.push({ carta: 56, tipo: 'desativar_farol', habilidade: 'Determinação', modificador: 0, pistas_da_ficha: 2, sucesso: [{ tipo: 'mover_marcador', cor: 'azul' }, { tipo: 'arquivar', numero: 56 }] })
  }
  if (ativas[57]) {
    if (mesa.espaco === 'Prédio de Ciências' && pistas >= 1) {
      r.acoes.push({ carta: 57, tipo: 'ciencia_alienigena', custo_minimo_pistas: 1, custo_maximo_pistas: pistas, sucesso: [{ tipo: 'marcador_cenario', quantidade: 1 }] })
    }
    if (marcadores >= 5) { const p = novaReacao(r, 57, 'marcadores'); p('virar', { numero: 57 }); p('vitoria') }
  }
  if (ativas[58]) {
    const iniciais = quantidade(mesa.iniciais ?? 1)
    exigir(iniciais >= 1 && iniciais <= 6, 'Confira investigadores iniciais')
    if (mesa.derrotado === true) { const p = novaReacao(r, 58, 'epico_derrotado'); p('virar', { numero: 58, efeito: 'Arkham Recuperada' }); p('vitoria') }
    else if (mesa.espaco_tsathoggua === 'Cidade Alta') { const p = novaReacao(r, 58, 'cidade_alta'); p('virar', { numero: 58, efeito: 'Arkham Devorada' }); p('derrota') }
    else r.epico = { numero: 60, vida: 8 + 4 * iniciais, dano_inicial: 2 * marcadores, ataque: -3, evasao: 0, dano: 2, horror: 2, enorme: true, espreitador: true, elite: 4 }
  }
  if (ativas[59] && perdicao >= 9) {
    const p = novaReacao(r, 59, 'perdicao')
    p('virar', { numero: 59 })
    p('aparecer_epico', { numero: 60, espaco: 'Botica de Curiosidades', dano_inicial: 2 * marcadores })
    p('aparecer_monstro', { atributo: 'cria_disforme', espaco: 'Morro do Carrasco', marcador: 'branco' })
    p('mito_substituir', { remover: 'branco', acrescentar: 'perdicao' })
    p('remover_perdicao_cenario', { quantidade: perdicao })
    p('acrescentar', { numero: 58 })
    p('arquivar', { numero: 59 })
  }
  return r
}

// === Tiranos da Ruína (#62–#75) ===
function avaliarTiranos(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Tiranos')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 61 || (n >= 62 && n <= 75), 'Carta alheia a Tiranos da Ruína')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const reliquias = quantidade(mesa.reliquias_coletivo ?? 0)
  const r = { reacoes: [], acoes: [], escolhas: [], epicos: {} }
  if (ativas[62]) {
    if (mesa.lado_62 === 'back') {
      if (perdicao >= 8) { const p = novaReacao(r, 62, 'perdicao'); p('acrescentar', { numero: 73 }); p('arquivar', { numero: 62 }) }
    } else if (perdicao >= 4) novaReacao(r, 62, 'perdicao')('virar', { numero: 62 })
  }
  if (ativas[63] && pistas >= 2) {
    const p = novaReacao(r, 63, 'pistas')
    p('virar', { numero: 63 })
    p('criar_baralho_investigacoes', { numeros: [68, 69, 70, 71] })
    p('acrescentar', { numero: 64 })
    p('arquivar', { numero: 63 })
  }
  if (ativas[64]) {
    const rev = quantidade(mesa.reliquias_reveladas ?? 0)
    if (rev >= 1 && !ativas[65] && !ativas[66] && !ativas[67] && !mesa.c65_arquivada) novaReacao(r, 64, 'primeira_reliquia')('acrescentar', { numero: 65 })
    if (rev >= 3 && mesa.lado_64 !== 'back') {
      const p = novaReacao(r, 64, 'tres_reliquias')
      p('virar', { numero: 64 }); p('descartar_rotas'); p('mito_substituir', { remover: 'monstro', acrescentar: 'branco' })
    }
  }
  if (ativas[65]) {
    const opcoes = [
      { id: 'dagon', passos: [{ tipo: 'descartar_reliquia' }, { tipo: 'aparecer_epico', numero: 74, espaco: 'Recife do Diabo' }, { tipo: 'acrescentar', numero: 66 }] },
      { id: 'hidra', passos: [{ tipo: 'descartar_reliquia' }, { tipo: 'aparecer_epico', numero: 75, espaco: 'Recife do Diabo' }, { tipo: 'acrescentar', numero: 67 }] },
    ]
    if (reliquias < 3) opcoes.push({ id: 'arquivar', passos: [{ tipo: 'arquivar', numero: 65 }] })
    r.escolhas.push({ carta: 65, id: 'escolha_65', modo: 'grupo', opcoes })
  }
  if (ativas[66]) {
    if (mesa.lado_66 === 'back') {
      if (mesa.hidra_derrotada === true) { const p = novaReacao(r, 66, 'hidra_derrotada'); p('virar', { numero: 65 }); p('vitoria') }
    } else if (mesa.dagon_derrotado === true && mesa.evento === 'acerto') {
      const p = novaReacao(r, 66, 'dagon_derrotado'); p('virar', { numero: 66 }); p('aparecer_epico', { numero: 75, espaco: 'Recife do Diabo' })
    }
  }
  if (ativas[67]) {
    if (mesa.lado_67 === 'back') {
      if (mesa.dagon_derrotado === true) { const p = novaReacao(r, 67, 'dagon_derrotado'); p('virar', { numero: 65 }); p('vitoria') }
    } else if (mesa.hidra_derrotada === true && mesa.evento === 'acerto') {
      const p = novaReacao(r, 67, 'hidra_derrotada'); p('virar', { numero: 67 }); p('aparecer_epico', { numero: 74, espaco: 'Recife do Diabo' })
    }
  }
  if (ativas[72]) {
    if (mesa.dagon_derrotado === true && mesa.hidra_derrotada === true) {
      const p = novaReacao(r, 72, 'ambos_derrotados'); p('virar', { numero: 72, efeito: 'Vitória Sangrenta' }); p('vitoria')
    } else if (mesa.evento === 'acerto' && mesa.dano_dagon != null && mesa.dano_hidra != null) {
      const da = quantidade(mesa.dano_dagon)
      const dh = quantidade(mesa.dano_hidra)
      const total = da + dh
      const menor = Math.floor(total / 2)
      const maior = total - menor
      let novoD = da, novoH = dh
      if (da > dh) { novoD = maior; novoH = menor }
      else if (dh > da) { novoD = menor; novoH = maior }
      novaReacao(r, 72, 'acerto_redistribuir')('redistribuir_dano', { dano_dagon: novoD, dano_hidra: novoH })
    }
  }
  if (ativas[73]) {
    if (mesa.lado_73 === 'back') {
      if (perdicao >= 12) { const p = novaReacao(r, 73, 'perdicao'); p('ler_verso', { numero: 72, efeito: 'Eles se Alimentam; Eles se Erguem' }); p('derrota') }
    } else {
      const p = novaReacao(r, 73, 'entrada')
      p('aparecer_epico', { numero: 74, espaco: 'Recife do Diabo', se_no_arquivo: true })
      p('aparecer_epico', { numero: 75, espaco: 'Recife do Diabo', se_no_arquivo: true })
      p('arquivar_outras_nao_rumor', { exceto: 61 })
      p('acrescentar', { numero: 72 })
      p('virar', { numero: 73 })
    }
  }
  const iniciais = quantidade(mesa.iniciais ?? 1)
  if (ativas[74] || mesa.dagon_em_jogo === true) {
    r.epicos[74] = { numero: 74, vida: 4 + 3 * iniciais, ataque: -1, evasao: 0, dano: 1, horror: 2, enorme: true, espreitador: true, retaliador: true, elite: 3, atributos: ['Abissal', 'Arauto'] }
  }
  if (ativas[75] || mesa.hidra_em_jogo === true) {
    r.epicos[75] = { numero: 75, vida: 4 + 3 * iniciais, ataque: -1, evasao: 0, dano: 1, horror: 2, movimento: 1, enorme: true, cacador: true, perseguidor: true, elite: 3, atributos: ['Abissal', 'Arauto'] }
  }
  return r
}

// === A Lanterna Fria (#76–#90) ===
function avaliarLanterna(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de A Lanterna Fria')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 2 || (n >= 76 && n <= 90), 'Carta alheia a A Lanterna Fria')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const pistas90 = quantidade(mesa.pistas_90 ?? 0)
  const r = { reacoes: [], acoes: [], escolhas: [] }
  if (ativas[76]) {
    if (mesa.lado_76 === 'back') {
      r.escolhas.push({
        carta: 76, id: 'rota_76', modo: 'grupo',
        opcoes: [
          { id: 'infiltrar', passos: [{ tipo: 'acrescentar', numero: 77 }, { tipo: 'acrescentar', numero: 84, lado: 'back' }, { tipo: 'arquivar', numero: 76 }] },
          { id: 'interrogar', passos: [{ tipo: 'acrescentar', numero: 78 }, { tipo: 'acrescentar', numero: 84, lado: 'back' }, { tipo: 'arquivar', numero: 76 }] },
        ],
      })
    } else {
      if (pistas >= 2) novaReacao(r, 76, 'pistas')('virar', { numero: 76 })
      if (perdicao >= 4) { const p = novaReacao(r, 76, 'perdicao'); p('acrescentar', { numero: 84, lado: 'face' }); p('arquivar', { numero: 76 }) }
    }
  }
  if (ativas[77]) {
    if (mesa.lado_77 === 'back' && pistas >= 2) {
      r.acoes.push({ carta: 77, tipo: 'expor_clube', pistas_da_ficha: 2, explosao: 1, efeito: [{ tipo: 'acrescentar', numero: 79, lado: 'face' }, { tipo: 'acrescentar', numero: 82 }, { tipo: 'arquivar', numero: 77 }] })
    } else if (mesa.espaco === 'Colégio Hall') {
      r.acoes.push({ carta: 77, tipo: 'conseguir_convite', habilidade: 'Influência', meta: 6, sucesso: [{ tipo: 'virar', numero: 77 }] })
    }
  }
  if (ativas[78]) {
    if (mesa.lado_78 === 'back') {
      if (mesa.declan_derrotado === true) {
        const p = novaReacao(r, 78, 'declan_derrotado'); p('acrescentar', { numero: 79, lado: 'back' }); p('acrescentar', { numero: 82 }); p('arquivar', { numero: 78 })
      }
    } else if (mesa.no_instavel === true) {
      r.acoes.push({ carta: 78, tipo: 'rastrear_declan', habilidade: 'Observação', modificador: -1, pistas_da_ficha: 2, sucesso: [{ tipo: 'virar', numero: 78 }] })
    }
  }
  if (ativas[80]) {
    if (mesa.lado_80 === 'back') {
      const p = novaReacao(r, 80, 'ao_virar'); p('distribuir_marcadores', { cores: ['azul', 'verde', 'branco', 'branco', 'branco'] }); p('acrescentar', { numero: 81 }); p('arquivar', { numero: 80 })
    } else if (mesa.no_instavel === true && pistas >= 4) {
      r.acoes.push({ carta: 80, tipo: 'encontrar_propriedades', pistas_da_ficha: 4, sucesso: [{ tipo: 'virar', numero: 80 }] })
    }
  }
  if (ativas[81] && mesa.marcador_azul_revelado === true && mesa.lado_81 !== 'back') {
    const p = novaReacao(r, 81, 'marcador_azul'); p('virar', { numero: 81 }); p('aparecer_monstro', { atributo: 'fera_lunar' }); p('acrescentar', { numero: 82 })
  }
  if (ativas[82] && mesa.espaco === 'Colégio Hall') {
    r.acoes.push({
      carta: 82, tipo: 'roubar_lanterna', habilidade: 'Observação', modificador: -1, meta: 4,
      sucesso: [{ tipo: 'virar', numero: 82 }, { tipo: 'receber', numero: 90 }, { tipo: 'aparecer_epico', numero: 89, espaco: 'Colégio Hall' }, { tipo: 'acrescentar', numero: 83 }, { tipo: 'arquivar', numero: 82 }],
    })
  }
  if (ativas[83]) {
    if (mesa.lado_83 === 'back') {
      if (pistas90 >= 3) { const p = novaReacao(r, 83, 'pistas_lanterna'); p('ler_verso', { numero: 90, efeito: 'A Máscara Quebrada' }); p('vitoria') }
      if (mesa.evento === 'acerto') { const p = novaReacao(r, 83, 'acerto'); p('aparecer_epico', { numero: 89, espaco: 'instavel' }); p('perdicao_cenario', { quantidade: 1 }); p('virar', { numero: 83 }) }
      if (mesa.espaco_com_lanterna === true && pistas >= 1) r.acoes.push({ carta: 83, tipo: 'purificar_lanterna', habilidade: 'Conhecimento', modificador: 0 })
    } else {
      if (mesa.homem_exangue_derrotado === true) novaReacao(r, 83, 'epico_derrotado')('virar', { numero: 83 })
      if (mesa.espaco_com_lanterna === true && pistas >= 1) r.acoes.push({ carta: 83, tipo: 'purificar_lanterna', habilidade: 'Conhecimento', modificador: -2 })
    }
  }
  if (ativas[84]) {
    if (mesa.lado_84 !== 'back' && pistas >= 2) { const p = novaReacao(r, 84, 'pistas'); p('virar', { numero: 84 }); p('acrescentar', { numero: 80 }) }
    if (perdicao >= 8 && !ativas[85] && !ativas[86]) {
      const p = novaReacao(r, 84, 'perdicao'); p('acrescentar', { numero: 85 })
      if (mesa.lado_84 === 'back') p('arquivar', { numero: 84 })
    }
  }
  if (ativas[85] && perdicao >= 12) {
    const p = novaReacao(r, 85, 'perdicao')
    p('virar', { numero: 85 })
    if (mesa.epico_em_jogo === true) {
      if (mesa.lanterna_ativa === true) p('mover_epico_para_portador', { numero: 89, artefato: 90 })
    } else p('aparecer_epico', { numero: 89, espaco: 'Colégio Hall' })
    p('arquivar_intervalo', { de: 77, ate: 84 })
    p('derrotar_nao_epicos')
    p('causar_dano_epico', { numero: 89, quantidade: 4 * (mesa.lanterna_ativa === true ? pistas90 : 0) })
    if (mesa.lanterna_ativa === true) p('arquivar', { numero: 90 })
    p('acrescentar', { numero: 86 })
    p('arquivar', { numero: 85 })
  }
  if (ativas[86]) {
    if (mesa.homem_exangue_derrotado === true) { const p = novaReacao(r, 86, 'epico_derrotado'); p('virar', { numero: 86, efeito: 'Muitas Almas Perdidas' }); p('vitoria') }
    else if (perdicao >= 16) { const p = novaReacao(r, 86, 'perdicao'); p('virar', { numero: 86, efeito: 'Levados' }); p('derrota') }
  }
  if (ativas[87]) {
    if (mesa.lado_87 === 'back') {
      if (quantidade(mesa.concentracoes_87 ?? 0) >= 3) { const p = novaReacao(r, 87, 'concentracoes'); p('acrescentar', { numero: 88 }); p('arquivar', { numero: 87 }) }
    } else if (mesa.evento === 'acerto' && quantidade(mesa.perdicao_87 ?? 0) <= 1) novaReacao(r, 87, 'acerto')('virar', { numero: 87 })
  }
  if (ativas[88] && mesa.lado_88 !== 'back') {
    r.escolhas.push({
      carta: 88, id: 'escolha_88', modo: 'grupo',
      opcoes: [
        { id: 'aposentar', passos: [{ tipo: 'aposentar_investigador' }, { tipo: 'abencoado_ou_curar' }, { tipo: 'arquivar', numero: 88 }] },
        { id: 'nodens', passos: [{ tipo: 'virar', numero: 88 }] },
      ],
    })
  }
  if (ativas[89] || mesa.epico_em_jogo === true) {
    const iniciais = quantidade(mesa.iniciais ?? 1)
    r.epico = { numero: 89, vida: 4 + 4 * iniciais, ataque: -2, evasao: 0, dano: 2, horror: 2, enorme: true, espreitador: true, elite: 4 }
  }
  return r
}

// === Filhos de Ithaqua (#91–#105) ===
function avaliarIthaqua(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Filhos de Ithaqua')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 61 || (n >= 91 && n <= 105), 'Carta alheia a Filhos de Ithaqua')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const iniciais = quantidade(mesa.iniciais ?? 1)
  const r = { reacoes: [], acoes: [], escolhas: [], epicos: {} }
  if (ativas[91]) {
    if (mesa.lado_91 === 'back') {
      if (perdicao >= 4) { const p = novaReacao(r, 91, 'perdicao'); p('acrescentar', { numero: 103 }); p('arquivar', { numero: 91 }) }
    } else {
      const p = novaReacao(r, 91, 'entrada'); p('aparecer_epico', { numero: 104, espaco: 'instavel' }); p('virar', { numero: 91 }); p('acrescentar', { numero: 92 })
    }
  }
  if (ativas[92]) {
    if (mesa.wendigo_derrotado === true) {
      const p = novaReacao(r, 92, 'wendigo_derrotado')
      p('virar', { numero: 92 }); p('receber', { nome: 'Inuksuk', card_id: 62308 }); p('sortear_duas_e_arquivar_uma', { numeros: [93, 94, 95] }); p('arquivar', { numero: 92 })
    } else if (pistas >= 1) r.acoes.push({ carta: 92, tipo: 'ferir_wendigo', dano_por_pista: 2, max_pistas: pistas })
  }
  const azuisF = quantidade(mesa.azuis_ficha ?? 0)
  const verdesF = quantidade(mesa.verdes_ficha ?? 0)
  const brancosF = quantidade(mesa.brancos_ficha ?? 0)
  if (ativas[93] && quantidade(mesa.verdes_tabuleiro ?? 0) >= 3) {
    const ops = [{ id: 'c99', passos: [{ tipo: 'acrescentar', numero: 99 }] }]
    if (azuisF > 0) ops.push({ id: 'c96', passos: [{ tipo: 'acrescentar', numero: 96 }] })
    if (brancosF > 0) ops.push({ id: 'c98', passos: [{ tipo: 'acrescentar', numero: 98 }] })
    const p = novaReacao(r, 93, 'verdes'); p('arquivar', { numero: 94 }); p('arquivar', { numero: 95 }); p('virar', { numero: 93 }); p('mover_outros_para_ficha', { cores: ['branco', 'azul'] }); p('arquivar', { numero: 93 })
    r.escolhas.push({ carta: 93, id: 'escolha_93', modo: 'grupo', opcoes: ops })
  }
  if (ativas[94] && quantidade(mesa.azuis_tabuleiro ?? 0) >= 3) {
    const ops = [{ id: 'c100', passos: [{ tipo: 'acrescentar', numero: 100 }] }]
    if (verdesF > 0) ops.push({ id: 'c96', passos: [{ tipo: 'acrescentar', numero: 96 }] })
    if (brancosF > 0) ops.push({ id: 'c97', passos: [{ tipo: 'acrescentar', numero: 97 }] })
    const p = novaReacao(r, 94, 'azuis'); p('arquivar', { numero: 93 }); p('arquivar', { numero: 95 }); p('virar', { numero: 94 }); p('mover_outros_para_ficha', { cores: ['branco', 'verde'] }); p('arquivar', { numero: 94 })
    r.escolhas.push({ carta: 94, id: 'escolha_94', modo: 'grupo', opcoes: ops })
  }
  if (ativas[95] && mesa.brancos_3_cidades === true) {
    const ops = [{ id: 'c101', passos: [{ tipo: 'acrescentar', numero: 101 }] }]
    if (azuisF > 0) ops.push({ id: 'c97', passos: [{ tipo: 'acrescentar', numero: 97 }] })
    if (verdesF > 0) ops.push({ id: 'c98', passos: [{ tipo: 'acrescentar', numero: 98 }] })
    const p = novaReacao(r, 95, 'brancos'); p('arquivar', { numero: 93 }); p('arquivar', { numero: 94 }); p('virar', { numero: 95 }); p('mover_outros_para_ficha', { cores: ['azul', 'verde'] }); p('arquivar', { numero: 95 })
    r.escolhas.push({ carta: 95, id: 'escolha_95', modo: 'grupo', opcoes: ops })
  }
  for (const n of [96, 97, 98, 100]) {
    if (ativas[n] && mesa.todos_marcadores_virados === true) { const p = novaReacao(r, n, 'marcadores_virados'); p('virar', { numero: n }); p('vitoria') }
  }
  if (ativas[99]) {
    if (mesa.ithaqua_derrotado === true) { const p = novaReacao(r, 99, 'ithaqua_derrotado'); p('virar', { numero: 99 }); p('vitoria') }
    else r.acoes.push({ carta: 99, tipo: 'invocar_ithaqua', numero: 105 })
  }
  if (ativas[101] && mesa.todas_vizinhancas_com_branco === true) { const p = novaReacao(r, 101, 'protecao_completa'); p('virar', { numero: 101 }); p('vitoria') }
  if (ativas[102]) {
    if (mesa.ithaqua_derrotado === true) { const p = novaReacao(r, 102, 'ithaqua_derrotado'); p('virar', { numero: 102, efeito: 'Único Jeito' }); p('vitoria') }
    else if (perdicao >= 15) { const p = novaReacao(r, 102, 'perdicao'); p('virar', { numero: 102, efeito: 'Demais para Suportar' }); p('derrota') }
  }
  if (ativas[103] && perdicao >= 10) {
    const total = pistas + quantidade(mesa.pistas_investigadores ?? 0) + quantidade(mesa.marcadores_jogo ?? 0)
    if (total >= 5) {
      const p = novaReacao(r, 103, 'descarte_suficiente')
      p('descartar_marcadores_e_pistas', { total }); p('acrescentar', { numero: 102 }); p('arquivar_intervalo', { de: 93, ate: 101 }); p('aparecer_epico', { numero: 105, espaco: 'instavel' }); p('arquivar', { numero: 103 })
    } else {
      const p = novaReacao(r, 103, 'descarte_insuficiente'); p('virar', { numero: 103 }); p('derrota')
    }
  }
  if (ativas[104] || mesa.wendigo_em_jogo === true) {
    r.epicos[104] = { numero: 104, vida: 4 + 2 * iniciais, ataque: -1, evasao: -2, dano: 1, horror: 2, espreitador: true, alimentar: true, retaliador: true, elite: 2 }
  }
  if (ativas[105] || mesa.ithaqua_em_jogo === true) {
    const red = ativas[102] ? 2 * pistas : 0
    r.epicos[105] = { numero: 105, vida: Math.max(0, 8 + 4 * iniciais - red), ataque: -3, evasao: -1, dano: 3, horror: 2, movimento: 2, enorme: true, cacador: true, elite: 4 }
  }
  return r
}

// === Sonhos de R'lyeh (#106–#120) ===
function avaliarSonhos(mesa) {
  exigir(mesa && typeof mesa === 'object', "Informe o estado de Sonhos de R'lyeh")
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 1 || n === 39 || n === 40 || n === 75 || (n >= 106 && n <= 120), "Carta alheia a Sonhos de R'lyeh")
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const r = { reacoes: [], acoes: [], escolhas: [] }
  if (ativas[106]) {
    if (mesa.lado_106 === 'back') {
      if (quantidade(mesa.investigacoes_restantes ?? 4) === 1) {
        const p = novaReacao(r, 106, 'ultima_carta')
        p('acrescentar_restante', { numeros: [117, 118, 119, 120] }); p('arquivar', { numero: 106 }); p('arquivar', { numero: 107 })
      }
    } else if (pistas >= 2) novaReacao(r, 106, 'pistas')('virar', { numero: 106 })
  }
  if (ativas[107] && perdicao >= 4) {
    const p = novaReacao(r, 107, 'perdicao')
    p('virar', { numero: 107 }); p('acrescentar_aleatoria', { numeros: [117, 118, 119, 120] }); p('descartar_pistas_ficha', { quantidade: Math.min(2, pistas) }); p('arquivar', { numero: 106 }); p('arquivar', { numero: 107 })
  }
  if (ativas[108] && pistas >= 2) {
    const p = novaReacao(r, 108, 'pistas')
    p('descartar_pistas_ficha', { quantidade: 2 }); p('virar', { numero: 108 }); p('acrescentar_aleatoria', { numeros: [109, 110, 111, 112] }); p('arquivar', { numero: 108 })
  }
  if (ativas[109]) {
    if (mesa.cthulhu_derrotado === true) { const p = novaReacao(r, 109, 'cthulhu_derrotado'); p('virar', { numero: 109 }); p('vitoria') }
    else if (mesa.espaco === 'ritual') r.acoes.push({ carta: 109, tipo: 'invocar_cthulhu', numero: 40 })
  }
  if (ativas[110] && mesa.espaco === 'templo') r.acoes.push({ carta: 110, tipo: 'chamar_federais', habilidade: 'Influência', modificador: -2, meta: 5, pistas_por_sucesso: 1, sucesso: [{ tipo: 'virar', numero: 110 }, { tipo: 'vitoria' }] })
  if (ativas[111] && mesa.vizinhanca_ritual_completa === true) { const p = novaReacao(r, 111, 'protecao_completa'); p('virar', { numero: 111 }); p('vitoria') }
  if (ativas[112]) {
    if (mesa.evento === 'acerto' && mesa.bomba_no_templo === true) { const p = novaReacao(r, 112, 'bomba'); p('virar', { numero: 112 }); p('vitoria') }
    else if (mesa.espaco === 'templo' && pistas >= 2) r.acoes.push({ carta: 112, tipo: 'armar_bomba', pistas_da_ficha: 2 })
  }
  const visoes = {
    113: { cidade: 117, epico: 39, espaco_epico: 'Ponta do Falcão', custo: '2 horrores diretos', hab: 'Conhecimento' },
    114: { cidade: 118, custo: '1 concentração', hab: 'Determinação' },
    115: { cidade: 119, custo: '2 danos diretos', hab: 'Força' },
    116: { cidade: 120, epico: 75, espaco_epico: 'Farol da Ponta Norte', custo: '1 dano direto + 1 horror direto', hab: 'Determinação' },
  }
  for (const n of [113, 114, 115, 116]) {
    const info = visoes[n]
    if (!ativas[n]) continue
    if (mesa['lado_' + n] === 'back') {
      r.escolhas.push({
        carta: n, id: 'deter_' + n, modo: 'individual',
        opcoes: [
          { id: 'tentar', custo: info.custo, habilidade: info.hab, comparar_perdicao: info.cidade,
            sucesso: [{ tipo: 'mover_perdicao_para_carta', numero: info.cidade, quantidade: 1 }, { tipo: 'virar', numero: n, reaplicar_entrada: false }] },
          { id: 'nao_tentar', passos: [{ tipo: 'derrota' }] },
        ],
      })
    } else if (perdicao >= 10) novaReacao(r, n, 'perdicao')('virar', { numero: n })
    else if (info.epico && mesa['entrada_feita_' + n] !== true) novaReacao(r, n, 'entrada_inicial')('aparecer_epico', { numero: info.epico, espaco: info.espaco_epico })
  }
  const cidades = {
    117: { prox: 113, regiao: 'Innsmouth', pecas: ['Vila de Innsmouth', 'Costa de Innsmouth'], perdicao: 'Ponta do Falcão', monstro: 'Cadeia de Innsmouth', vermelho: 'Ordem Esotérica de Dagon', azul: 'Hospedaria Gilman' },
    118: { prox: 114, regiao: 'Kingsport', pecas: ['Kingsport Central', 'Porto de Kingsport'], perdicao: 'Hospital Congregacional', monstro: 'O Corda e Âncora', vermelho: 'Farol da Ponta Norte', azul: 'Colégio Hall' },
    119: { prox: 115, regiao: 'Innsmouth', pecas: ['Vila de Innsmouth', 'Costa de Innsmouth'], perdicao: 'Ordem Esotérica de Dagon', monstro: 'Hospedaria Gilman', vermelho: 'Refinaria Marsh', azul: 'Cadeia de Innsmouth' },
    120: { prox: 116, regiao: 'Kingsport', pecas: ['Kingsport Central', 'Porto de Kingsport'], perdicao: 'Farol da Ponta Norte', monstro: 'Colégio Hall', vermelho: 'Hospital Congregacional', azul: 'Lar de São Erasmo' },
  }
  for (const n of [117, 118, 119, 120]) {
    const info = cidades[n]
    if (!ativas[n]) continue
    if (mesa['lado_' + n] === 'back') {
      if (perdicao >= 7 && !ativas[info.prox]) novaReacao(r, n, 'perdicao')('acrescentar', { numero: info.prox })
    } else {
      const p = novaReacao(r, n, 'entrada')
      p('adicionar_pecas', { pecas: info.pecas })
      p('mesclar_eventos_reservados', { regiao: info.regiao, quantidade: 8 })
      p('colocar_marcadores', { vermelho: info.vermelho, azul: info.azul })
      p('aparecer_monstro', { espaco: info.monstro })
      p('acrescentar', { numero: 108 })
      p('virar', { numero: n })
    }
  }
  return r
}

// === Obrigados a Servir (#121–#134) ===
function avaliarObrigados(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de Obrigados a Servir')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 2 || n === 25 || (n >= 121 && n <= 134), 'Carta alheia a Obrigados a Servir')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const pistas121 = quantidade(mesa.pistas_121 ?? 0)
  const pistas126 = quantidade(mesa.pistas_126 ?? 0)
  const r = { reacoes: [], acoes: [], escolhas: [] }
  if (ativas[121]) {
    if (mesa.lado_121 === 'back') {
      if (perdicao >= 3) { const p = novaReacao(r, 121, 'perdicao'); p('acrescentar', { numero: 124 }); p('arquivar', { numero: 121 }) }
    } else {
      if (mesa.evento === 'pista_recebida') { const p = novaReacao(r, 121, 'desvio_pista'); p('colocar_pista_carta', { numero: 121, quantidade: 1 }); p('colocar_monstro_loja_fundo') }
      if (pistas121 >= 2) {
        const p = novaReacao(r, 121, 'pistas_121')
        p('descartar_pistas_carta', { numero: 121, quantidade: pistas121 }); p('virar', { numero: 121 }); p('acrescentar', { numero: 122 }); p('ocultar_sob_carta', { alvo: 122, numeros: [131, 132, 133, 134] })
        if (perdicao >= 3) p('arquivar', { numero: 121 })
      } else if (perdicao >= 3 && !ativas[124]) novaReacao(r, 121, 'perdicao')('acrescentar', { numero: 124 })
    }
  }
  if (ativas[122]) {
    if (mesa.espaco === 'Loja do Crepúsculo Prateado') {
      r.acoes.push({ carta: 122, tipo: 'apresentar_evidencias', sucesso: [{ tipo: 'virar', numero: 122 }, { tipo: 'revelar_sob_carta', alvo: 122 }, { tipo: 'arquivar', numero: 122 }] })
    }
    if (mesa.evento === 'revelar_apelo' && mesa.apelo_numero != null) {
      const ap = mesa.apelo_numero
      exigir(ap >= 131 && ap <= 134, 'Apelo à Loja inválido')
      const p = novaReacao(r, ap, 'revelar_apelo')
      p('descartar_pistas_ficha', { quantidade: pistas })
      if (ap === 131) {
        if (pistas === 0) { p('acrescentar', { numero: 128 }); p('explosao_portais') }
        else if (pistas <= 2) { p('acrescentar', { numero: 129 }); p('explosao_portais'); p('pistas_cenario', { quantidade: 1 }) }
        else if (pistas === 3) { p('acrescentar', { numero: 129 }); p('pistas_cenario', { quantidade: 1 }) }
        else { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 2 }) }
      } else if (ap === 132) {
        if (pistas <= 2) p('acrescentar', { numero: 128 })
        else if (pistas <= 4) { p('acrescentar', { numero: 129 }); p('pistas_cenario', { quantidade: 1 }) }
        else if (pistas === 5) { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 2 }); p('receber_feiticos', { quantidade: 1 }) }
        else { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 3 }); p('receber_feiticos', { quantidade: 2 }) }
      } else if (ap === 133) {
        if (pistas === 0) { p('acrescentar', { numero: 128 }); p('perdicao_instavel', { quantidade: 1 }) }
        else if (pistas <= 2) p('acrescentar', { numero: 128 })
        else if (pistas === 3) { p('acrescentar', { numero: 129 }); p('pistas_cenario', { quantidade: 1 }); p('espalhar_perdicao', { quantidade: 1 }) }
        else { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 2 }) }
      } else {
        if (pistas <= 1) p('acrescentar', { numero: 128 })
        else if (pistas <= 4) { p('acrescentar', { numero: 129 }); p('pistas_cenario', { quantidade: 1 }) }
        else if (pistas === 5) { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 2 }); p('acrescentar', { numero: 25, lado: 'face' }) }
        else { p('acrescentar', { numero: 130 }); p('pistas_cenario', { quantidade: 3 }); p('acrescentar', { numero: 25, lado: 'face' }) }
      }
      p('arquivar', { numero: ap })
    }
  }
  if (ativas[123]) {
    const marcF = quantidade(mesa.marcadores_ficha ?? 0)
    if (mesa.lado_123 === 'back') {
      if (mesa.cores_distintas_ficha === 3) novaReacao(r, 123, 'tres_cores')('virar', { numero: 130 })
      r.acoes.push({ carta: 123, tipo: 'destruir_selo', habilidade: 'Conhecimento', modificador: 0, sucesso: [{ tipo: 'mover_marcador_para_ficha' }, { tipo: 'espirito_ou_gastar_pista' }] })
    } else {
      if (marcF >= 3) {
        const alvo = ativas[128] ? 128 : (ativas[129] ? 129 : null)
        if (alvo) novaReacao(r, 123, 'terceiro_marcador')('virar', { numero: alvo })
      }
      if (pistas >= 1) {
        r.escolhas.push({
          carta: 123, id: 'sacrificio_123', modo: 'individual',
          opcoes: [
            { id: 'azul', custo: '1 pista + 4 danos + 4 horrores', passos: [{ tipo: 'mover_marcador', cor: 'azul' }] },
            { id: 'vermelho', custo: '1 pista + 1 talento ou 2 feitiços', passos: [{ tipo: 'mover_marcador', cor: 'vermelho' }] },
            { id: 'verde', custo: '1 pista + itens valor>=5', passos: [{ tipo: 'mover_marcador', cor: 'verde' }] },
          ],
        })
      }
    }
  }
  if (ativas[124]) {
    if (mesa.lado_124 === 'back') {
      if (perdicao >= 9) { const p = novaReacao(r, 124, 'perdicao'); p('acrescentar', { numero: 125 }); p('arquivar', { numero: 124 }) }
    } else if (perdicao >= 6) novaReacao(r, 124, 'perdicao')('virar', { numero: 124 })
  }
  if (ativas[125]) {
    if (mesa.evento === 'entrada_125') {
      const p = novaReacao(r, 125, 'entrada')
      if (ativas[121]) { p('perdicao_cenario', { quantidade: 2 }); p('embaralhar_loja_reservados') }
      if (ativas[122]) { p('descartar_pistas_ficha', { quantidade: Math.floor(pistas / 2) }); p('virar', { numero: 122 }) }
      p('acrescentar', { numero: 127, lado: ativas[130] ? 'face' : 'back' })
      p('arquivar_se_ativas', { numeros: [121, 122, 123] })
      p('acrescentar', { numero: 126 })
    }
    if (perdicao >= 13) { const p = novaReacao(r, 125, 'perdicao'); p('virar', { numero: 125 }); p('derrota') }
  }
  if (ativas[126]) {
    r.espaco_instavel = 'A Casa da Bruxa'
    if (pistas126 >= 5) { const p = novaReacao(r, 126, 'pistas_126'); p('virar', { numero: 126 }); p('vitoria'); p('devorar_no_espaco', { espaco: 'A Casa da Bruxa' }) }
    else if (mesa.espaco === 'A Casa da Bruxa') r.acoes.push({ carta: 126, tipo: 'prender_nyogtha', habilidade: 'Conhecimento', modificador: -1, custo_por_pista: '1 dano + 1 horror' })
  }
  if (ativas[127] && mesa.lado_127 === 'back' && mesa.repositorio_vazio === true) {
    const p = novaReacao(r, 127, 'repositorio_vazio'); p('devolver_marcadores_brancos'); p('arquivar', { numero: 127 })
  }
  for (const n of [128, 129, 130]) {
    if (ativas[n] && mesa.evento === 'entrada_' + n) {
      const p = novaReacao(r, n, 'entrada')
      if (n === 128) { p('aparecer_loja_reservados', { quantidade: 2 }); p('embaralhar_loja_restantes'); p('mito_acrescentar', { monstro: 1, perdicao: 1 }) }
      else if (n === 129) p('embaralhar_loja_reservados', { quantidade: 3 })
      else { p('devolver_monstros_loja_caixa'); p('receber', { nome: 'Intendente da Ordem', card_id: 90800 }) }
      if (!ativas[125]) {
        if (n === 130) {
          p('distribuir_marcadores', {
            cores: ['vermelho', 'vermelho', 'azul', 'azul', 'verde', 'verde'],
            espacos: ['Praça da Independência', 'Ilha Não Visitada', 'Cemitério', 'Jardins de Bayfriar', 'Morro do Carrasco', 'Sociedade Histórica'],
          })
          p('acrescentar', { numero: 123, lado: 'back' })
        } else {
          p('colocar_marcadores', { cores: ['vermelho', 'azul', 'verde'], espaco: 'A Casa da Bruxa' })
          p('acrescentar', { numero: 123, lado: 'face' })
        }
      }
    }
  }
  return r
}

// === O Lamento dos Mortos (#135–#149) ===
function avaliarLamento(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de O Lamento dos Mortos')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 1 || (n >= 135 && n <= 149), 'Carta alheia a O Lamento dos Mortos')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const iniciais = quantidade(mesa.iniciais ?? 1)
  const r = { reacoes: [], acoes: [], epicos: {} }
  if (ativas[135] && mesa.evento === 'ficha_branca') novaReacao(r, 135, 'ficha_branca')('rotacionar_caminho_oculto', { sentido: 'horario' })
  if (ativas[136]) {
    if (mesa.lado_136 !== 'back' && mesa.espectadores_tabuleiro === 0) {
      const p = novaReacao(r, 136, 'sem_espectadores'); p('acrescentar', { numero: 139 }); p('virar', { numero: 136 })
    }
    if (mesa.espaco_com_espectador === true) r.acoes.push({ carta: 136, tipo: 'resgatar_espectador', ganhar_aliado: true, pista_cenario: mesa.lado_136 !== 'back' ? 1 : 0 })
  }
  if (ativas[137]) {
    if (mesa.lado_137 === 'back') {
      if (perdicao >= 9) { const p = novaReacao(r, 137, 'perdicao'); p('acrescentar', { numero: 138 }); p('arquivar', { numero: 137 }) }
    } else if (perdicao >= 3) {
      const p = novaReacao(r, 137, 'perdicao'); p('virar', { numero: 137 }); p('mito_acrescentar', { monstro: 1, branco: 1 }); p('colocar_espectador', { espaco: 'instavel' })
    }
  }
  if (ativas[138]) {
    if (mesa.evento === 'entrada_138') {
      const p = novaReacao(r, 138, 'entrada')
      p('colocar_espectador', { espaco: 'instavel' })
      if (mesa.gug_em_jogo === true) p('dano_engajados_e_descartar', { numero: 145, dano: 1 })
      p('aparecer_epico', { numero: 146, espaco: 'Cidade dos Gugs' })
    }
    if (mesa.evento === 'profeta_derrotado') novaReacao(r, 138, 'profeta_derrotado')('embaralhar_no_topo_manchetes', { numero: 146, cartas_do_topo: 2 })
    if (perdicao >= 13) { const p = novaReacao(r, 138, 'perdicao'); p('virar', { numero: 138 }); p('derrota') }
  }
  if (ativas[139] && pistas >= 3) {
    const p = novaReacao(r, 139, 'pistas')
    p('virar', { numero: 139 })
    if (mesa.profeta_em_jogo !== true) p('aparecer_epico', { numero: 145, espaco: 'instavel' })
    p('colocar_espectador', { espaco: 'mais_perdicao' })
    p('distribuir_marcadores', { cores: ['verde', 'verde', 'azul', 'azul', 'vermelho', 'vermelho'] })
    p('acrescentar', { numero: 140 })
    p('arquivar', { numero: 139 })
  }
  if (ativas[140]) {
    if (quantidade(mesa.cores_reveladas ?? 0) >= 2) {
      const p = novaReacao(r, 140, 'cores_reveladas')
      p('descartar_nao_revelados')
      if (mesa.vermelho_revelado === true) p('acrescentar', { numero: 141 })
      if (mesa.azul_revelado === true) p('acrescentar', { numero: 142 })
      if (mesa.verde_revelado === true) p('acrescentar', { numero: 143 })
      p('arquivar', { numero: 140 })
    } else if (mesa.espaco_com_marcador === true && pistas >= 2) r.acoes.push({ carta: 140, tipo: 'revelar_marcador', pistas_da_ficha: 2 })
  }
  if (ativas[141] && mesa.espaco === 'Cidade dos Gugs') {
    const custo = quantidade(mesa.vermelhos_gugs ?? 0) >= 2 ? 1 : 2
    if (pistas >= custo) {
      r.acoes.push({
        carta: 141, tipo: 'libertar_receptaculos', habilidade: 'Observação', modificador: 0, pistas_da_ficha: custo,
        sucesso: [{ tipo: 'virar', numero: 141 }, { tipo: ativas[144] ? 'colocar_espectador' : 'acrescentar', numero: 144 }, { tipo: 'arquivar', numero: 141 }],
      })
    }
  }
  if (ativas[142]) {
    if (mesa.evento === 'entrada_142') {
      novaReacao(r, 142, 'entrada')('inserir_encontro_subterraneo', { numeros: [147, 148, 149], no_topo: quantidade(mesa.azuis_revelados ?? 1) >= 2 })
    }
    if (mesa.evento === 'azul_para_ficha') {
      const p = novaReacao(r, 142, 'filacterio_destruido')
      p('dano_horror_todos_salvo_pista_coletiva', { pistas_coletivo: 1, dano: 1, horror: 1 })
      p('virar', { numero: 142 })
      if (ativas[144]) p('colocar_espectador', { espaco: 'instavel' })
      else p('acrescentar', { numero: 144 })
      p('arquivar', { numero: 142 })
    }
  }
  if (ativas[143]) {
    if (quantidade(mesa.verdes_143 ?? 0) >= 3) {
      const p = novaReacao(r, 143, 'verdes_completos')
      p('mover_marcador_para_ficha', { cor: 'verde' }); p('virar', { numero: 143 })
      if (ativas[144]) p('colocar_espectador', { espaco: 'instavel' })
      else p('acrescentar', { numero: 144 })
      p('arquivar', { numero: 143 })
    } else if (mesa.evento === 'apos_defender_instavel' && pistas >= 1) r.acoes.push({ carta: 143, tipo: 'reforcar_selo', pistas_da_ficha: 1 })
  }
  if (ativas[144]) {
    if (quantidade(mesa.marcadores_ficha ?? 0) >= 3) { const p = novaReacao(r, 144, 'marcadores_ficha'); p('virar', { numero: 144 }); p('vitoria') }
    else if (mesa.espaco === 'Caminho Oculto' && pistas >= 2) r.acoes.push({ carta: 144, tipo: 'romper_vinculo', pistas_da_ficha: 2, fichas_mito: 2 })
  }
  if (ativas[145] || mesa.gug_em_jogo === true) {
    r.epicos[145] = { numero: 145, vida: 4 + iniciais, ataque: -1, evasao: -1, dano: 2, horror: 2, enorme: true, espreitador: true, espolio: false, elite: 1 }
  }
  if (ativas[146] || mesa.profeta_em_jogo === true) {
    r.epicos[146] = { numero: 146, vida: 6 + 2 * iniciais, ataque: -2, evasao: -1, dano: 2, horror: 2, enorme: true, espreitador: true, espolio: false, elite: 2 }
  }
  return r
}

// === A Chave e o Portal (#150–#165) ===
function avaliarChave(mesa) {
  exigir(mesa && typeof mesa === 'object', 'Informe o estado de A Chave e o Portal')
  const ativas = {}
  for (const n of lista(mesa.codice, 'cartas ativas')) {
    exigir(n === 2 || (n >= 150 && n <= 165), 'Carta alheia a A Chave e o Portal')
    exigir(!ativas[n], 'Carta repetida')
    ativas[n] = true
  }
  const pistas = quantidade(mesa.pistas)
  const perdicao = quantidade(mesa.perdicao)
  const pistas154 = quantidade(mesa.pistas_154 ?? 0)
  const brancos = quantidade(mesa.brancos_ficha ?? 0)
  const r = { reacoes: [], acoes: [], escolhas: [] }
  if (ativas[150]) {
    if (mesa.lado_150 === 'back') {
      if (perdicao >= 8 && !ativas[156]) novaReacao(r, 150, 'perdicao')('acrescentar', { numero: 156 })
    } else if (perdicao >= 4) novaReacao(r, 150, 'perdicao')('virar', { numero: 150 })
  }
  if (ativas[151]) {
    if (mesa.lado_151 === 'back') {
      const p = novaReacao(r, 151, 'ao_virar')
      p('colocar_cartas_vizinhancas', { numeros: [161, 162, 163, 164, 165] })
      p('colocar_marcadores_centros', { cor: 'branco', quantidade: 5 })
      p('acrescentar', { numero: 152 })
      p('arquivar', { numero: 151 })
    } else if (mesa.espaco === 'A Inominável') {
      r.acoes.push({ carta: 151, tipo: 'encontrar_sanford', horror_custo: Math.max(0, 2 - pistas), sucesso: [{ tipo: 'virar', numero: 151 }] })
    }
  }
  if (ativas[152]) {
    if (brancos >= 1 && !ativas[157] && !ativas[160]) novaReacao(r, 152, 'um_antigo')('acrescentar', { numero: 157 })
    if (brancos >= 3 && !ativas[153] && !ativas[154]) novaReacao(r, 152, 'tres_antigos')('acrescentar', { numero: 153 })
    if (brancos >= 5) {
      const p = novaReacao(r, 152, 'cinco_antigos')
      p('virar', { numero: 152 }); p('mito_substituir', { remover: 'perdicao', acrescentar: 'branco' }); p('descartar_brancos_ficha'); p('arquivar', { numero: 152 })
    }
  }
  if (ativas[153]) {
    if (mesa.lado_153 === 'back') {
      if (mesa.verde_revelado === true) {
        const p = novaReacao(r, 153, 'chave_encontrada'); p('acrescentar', { numero: 154 }); p('descartar_marcadores_subterraneo'); p('arquivar', { numero: 153 })
      } else if (mesa.espaco_subterraneo === true) {
        r.acoes.push({ carta: 153, tipo: 'revelar_marcador', custo: '2 danos ou 1 pista da ficha', vermelho: 'descartar', verde: { acrescentar: 154 } })
      }
    } else {
      const p = novaReacao(r, 153, 'entrada')
      p('adicionar_pecas', { pecas: ['O Mundo Subterrâneo', 'Portal Decrépito'], conectado_a: 'Monte French' })
      p('perdicao_todos_espacos_subterraneo', { quantidade: 1 })
      p('aparecer_monstro', { espaco: 'Cidade dos Gugs' })
      p('remover_eventos_topo', { quantidade: 4 })
      p('mesclar_eventos_subterraneo', { embaralhar: 2, descartar: 2 })
      p('virar', { numero: 153 })
    }
  }
  if (ativas[154]) {
    if (mesa.evento === 'entrada_154' && !ativas[155]) novaReacao(r, 154, 'entrada')('acrescentar', { numero: 155 })
    if (pistas154 >= 4) { const p = novaReacao(r, 154, 'pistas_154'); p('descartar_pistas_carta', { numero: 154, quantidade: pistas154 }); p('virar', { numero: 154 }); p('vitoria', { vencedores: 'investigadores' }) }
    else if (mesa.no_instavel === true && pistas >= 1) r.acoes.push({ carta: 154, tipo: 'trancar_portal', habilidade: 'Conhecimento', modificador: -1, falha: [{ tipo: 'horror', quantidade: 2 }] })
  }
  if (ativas[155]) {
    if (pistas >= 1) r.acoes.push({ carta: 155, tipo: 'controlar_portal', pistas_da_ficha: 1, efeito: [{ tipo: 'receber_pacto_obscuro', acumulativo: true }] })
    if (mesa.evento === 'acerto_final' && quantidade(mesa.total_pactos ?? 0) >= 4) {
      const p = novaReacao(r, 155, 'quatro_pactos'); p('virar', { numero: 155 }); p('vitoria', { vencedores: 'portadores_pacto_obscuro' })
    }
  }
  if (ativas[156] && perdicao >= 13) { const p = novaReacao(r, 156, 'perdicao'); p('virar', { numero: 156 }); p('derrota') }
  if (ativas[157]) {
    const inv = quantidade(mesa.iniciais ?? 1)
    if (mesa.evento === 'entrada_157') novaReacao(r, 157, 'entrada')('entregar_ao_lider', { numero: inv <= 3 ? 158 : 159 })
    if (mesa.investigador_derrotado === true) {
      const p = novaReacao(r, 157, 'investigador_derrotado'); p('virar', { numero: 157 }); p('acrescentar', { numero: 160, lado: 'aleatorio' }); p('prender_ficha_sob_160'); p('arquivar', { numero: 157 })
    }
  }
  if (ativas[160] && mesa.evento === 'acerto' && mesa.dado_160 != null) {
    const d = quantidade(mesa.dado_160)
    exigir(d >= 1 && d <= 6, 'Dado de #160 inválido')
    const p = novaReacao(r, 160, 'acerto')
    if (mesa.lado_160 === 'back') {
      if (d === 1) p('perdicao_desgarrado', { quantidade: 2 })
      else if (d <= 4) p('dano_horror_proximo', { dano: 1, horror: 1 })
      else p('descartar_proximo_opcao')
    } else {
      if (d <= 3) p('perdicao_desgarrado', { quantidade: 2 })
      else if (d <= 5) p('dano_horror_proximo', { dano: 1, horror: 1 })
      else p('descartar_proximo_opcao')
    }
    p('mover_desgarrado_instavel')
    p('virar', { numero: 160 })
  }
  if (ativas[161] && mesa.espaco === 'Delegacia de Polícia') {
    r.escolhas.push({
      carta: 161, id: 'teste_161_delegacia', modo: 'individual',
      opcoes: [
        { id: 'determinacao', habilidade: 'Determinação', passos: [{ tipo: 'item_comum' }] },
        { id: 'influencia', habilidade: 'Influência', passos: [{ tipo: 'item_comum' }] },
      ],
    })
  }
  return r
}

const DESPACHANTES = {
  global: avaliarGlobal,
  approach_of_azathoth: avaliarAzathoth,
  feast_for_umordhoth: avaliarBanquete,
  veil_of_twilight: avaliarVeu,
  echoes_of_the_deep: avaliarEcos,
  shots_in_the_dark: avaliarTiros,
  silence_of_tsathoggua: avaliarTsathoggua,
  tyrants_of_ruin: avaliarTiranos,
  the_pale_lantern: avaliarLanterna,
  ithaquas_children: avaliarIthaqua,
  dreams_of_rlyeh: avaliarSonhos,
  bound_to_serve: avaliarObrigados,
  dead_cry_out: avaliarLamento,
  key_and_the_gate: avaliarChave,
}

export function avaliarCodice(chave, mesa) {
  const fn = DESPACHANTES[chave]
  if (!fn) throw new Error('Cenário desconhecido')
  return fn(mesa)
}

export function consultarCodice(chave, mesa) {
  try {
    return [avaliarCodice(chave, mesa), null]
  } catch (err) {
    return [null, err.message]
  }
}

export function regraCodice(numero) {
  const r = CODEX.regras[String(Number(numero))]
  return r ? clone(r) : null
}

export function grafoCodice(chave) {
  if (chave == null) return clone(CODEX.grafos)
  const g = CODEX.grafos[chave]
  return g ? clone(g) : null
}

export function externosCodice(filtro) {
  return clone(CODEX.externos.filter(e =>
    filtro == null ||
    (typeof filtro === 'number' && e.number === filtro) ||
    (typeof filtro === 'string' && (e.scenario === filtro || e.categoria === filtro))
  ))
}

export function monstroPerfil(tts) {
  const m = CODEX.monstros[String(Number(tts))]
  return m ? clone(m) : null
}

export function todosMonstros() {
  return clone(CODEX.monstros)
}
