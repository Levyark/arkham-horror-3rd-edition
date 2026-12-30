import {spawnSync} from 'node:child_process'
import {calcularTeste,despacharEvento,resolverPosTeste,compilarHabilidade,aplicarManipulacaoTeste,metadadosBase} from '../../server/orchestrator.js'

const api = {
  meta: () => [metadadosBase(), null],
  pool: calcularTeste,
  event: despacharEvento,
  post: resolverPosTeste,
  compile: compilarHabilidade,
  manip: (a) => aplicarManipulacaoTeste(a.estado_inv, a.estado_teste, a.acao),
}

// Serializa só dados locais. Cada byte de texto vira uma sequência decimal Lua.
function literal(v) {
  if (typeof v==='string') return '"'+[...Buffer.from(v)].map(n=>'\\'+String(n).padStart(3,'0')).join('')+'"'
  if (typeof v==='boolean' || Number.isSafeInteger(v)) return String(v)
  if (Array.isArray(v)) return '{'+v.map(literal).join(',')+'}'
  if (v && typeof v==='object') {
    return '{'+Object.entries(v).map(([k,x])=>'['+literal(k)+']='+literal(x)).join(',')+'}'
  }
  throw Error('Dado não suportado na ponte')
}

function runLua(calls) {
  const input = ['local run=dofile("revisao/contrato/ponte.lua")',
    ...calls.map(c=>'run('+c.map(literal).join(',')+')')].join('\n')
  const proc = spawnSync('lua',['-'],{input,encoding:'utf8',maxBuffer:8*1024*1024})
  if (proc.error) throw proc.error
  if (proc.status!==0) throw Error(proc.stderr)
  const lines = proc.stdout.trim().split(/\r?\n/)
  if (lines.length!==calls.length) throw Error('Número de respostas Lua incorreto')
  return lines.map((line,i)=>{
    const {id,data} = JSON.parse(line)
    if (id!==calls[i][0]) throw Error('Resposta Lua fora de ordem')
    return data
  })
}

function execute(calls,language) {
  if (!calls.length) return {}
  const results = language==='lua' ? runLua(calls) : calls.map(([id,kind,a,b])=>{
    const [result,error] = api[kind](structuredClone(a),structuredClone(b))
    if (error || !result) throw Error(id+': '+error)
    return result
  })
  return Object.fromEntries(calls.map(([id],i)=>[id,results[i]]))
}

function context(p) {
  return {investigador:p.actor, cartas:p.owned, recursos:{pistas:2,maos_livres:2},
    estado:{espaco_perdicao:p.doom}}
}
function brief(list) {
  return list.map(h=>({id:h.id,card:h.tts,optional:h.opcional,window:h.janela,
    effects:h.efeitos_ops.map(o=>({op:o.op,type:o.origem_tipo,amount:o.quantidade,
      value:o.valor,replace:!!o.substitui_rerrolagem}))})).sort((a,b)=>a.id.localeCompare(b.id))
}

export function brainMeta(language) {
  return execute([['meta','meta',{},{}]],language).meta
}

export function measureBrain(inputs, language) {
  const pools = execute(inputs.map(p=>[p.id,'pool',context(p),{
    acao:p.action,...(p.target ? {monstro_tts:p.target} : {}),
    ...(p.select ? {selected:p.select} : {})
  }]),language)
  const calls = [], events = {}
  for (const p of inputs.filter(x=>x.rolled)) {
    const e = context(p)
    // A API exige um total de entrada. Calculado antes de qualquer +1 e
    // nunca creditado ao cérebro como capacidade de pontuar ou executar.
    const successes = p.rolled.reduce((n,f)=>n+Number(f>=(p.actor===703700?6:5))+
      Number(f===6 && p.owned.includes(565000) && p.action==='Atacar'),0)
    const event = {tipo_acao:p.action.toLowerCase(),proficiencia:pools[p.id].proficiencia,
      dados_rolados:p.rolled.length,sucessos:successes,faces:p.rolled,
      dado_menor_que_6:p.rolled.some(n=>n<6),dieIds:p.dieIds ?? [],
      ...(p.rerollSource ? {origem:p.rerollSource} : {})}
    events[p.id]=event
    calls.push([p.id+'post','post',e,event])
    const send = (key,tipo) => calls.push([p.id+key,'event',{investigadores:[e]},{...event,tipo}])
    send('roll','apos_rolar_dados')
    if (p.replaceWith) {
      send('before','rerrolar_dado')
      send('late','apos_rerrolar_dado')
    }
    if (p.automatic) calls.push([p.id+'early','event',{investigadores:[e]},
      {tipo:'ao_analisar',tipo_acao:'analisar',proficiencia:event.proficiencia}])
  }
  const answers = execute(calls,language)
  const plans = []
  const rows = {}
  for (const p of inputs) {
    const t = pools[p.id]
    const result = rows[p.id] = {skill:t.proficiencia, maximum:t.dados_max, base:t.dados_base,
      passive:t.bonus_passivo, optional:t.bonus_ativavel_max}
    if (t.projecao_acervo_versao >= 1) {
      result.witness = t.selecao_max
      result.handsMax = t.maos_max
      result.handsSelected = t.maos_selecao_max
      if (t.validacao_selecao) result.selectionValidation = t.validacao_selecao
    }
    if (!p.rolled) continue
    const post = answers[p.id+'post']
    result.suppliedSuccesses = events[p.id].sucessos
    result.hasFailedDie = post.tem_dado_falha
    result.passed = post.passou
    result.post = brief(post.habilidades_pos_rolagem)
    result.rerollOptions = post.opcoes_rerrolagem.map(o=>o.tipo)
    for (const k of ['roll','before','late','early']) {
      if (answers[p.id+k]) result[k] = brief(answers[p.id+k].habilidades_disponiveis)
    }
    const h = (result.before ?? result.roll).find(h=>h.card===(p.activate ?? p.replaceWith ?? p.automatic))
    if (h) plans.push([p.id,'compile',h.id,{...context(p),evento:{...events[p.id],janela:h.window}}])
  }
  const compiled = execute(plans,language)
  for (const [id,plan] of Object.entries(compiled)) {
    rows[id].plan = {ok:plan.ok, reasons:plan.motivos ?? [], operations:plan.efeitos_ops.map(o=>o.op)}
  }

  // Avaliação stateless de manipulação de faces (somente quando projecao_manipulacao_versao >= 1)
  const manipCalls = []
  const manipMeta = {}
  for (const p of inputs.filter(x=>x.rolled)) {
    const post = answers[p.id+'post']
    if (!(post && post.projecao_manipulacao_versao >= 1)) continue
    const inv = context(p)
    const testState = {
      tipo_acao: p.action.toLowerCase(),
      proficiencia: pools[p.id].proficiencia,
      faces: p.rolled,
      ...(p.threshold ? {limiar: p.threshold} : {}),
    }
    let acao
    if (p.replaceWith) {
      acao = {tipo:'substituir_rerrolagem', carta_tts:p.replaceWith, origem_rerrolagem:p.rerollSource, dieIds:p.dieIds ?? []}
    } else if (p.automatic) {
      acao = {tipo:'ativar', carta_tts:p.automatic}
      manipCalls.push([p.id+'preconf','manip',{estado_inv:inv, estado_teste:testState, acao:{tipo:'confirmar'}},{}])
    } else {
      acao = {tipo:'ativar', carta_tts:p.activate, dieIds:p.dieIds ?? []}
    }
    manipMeta[p.id] = {inv, testState, automatic: Boolean(p.automatic)}
    manipCalls.push([p.id+'manip','manip',{estado_inv:inv, estado_teste:testState, acao},{}])
  }
  if (manipCalls.length) {
    const manipAns = execute(manipCalls,language)
    const postConfCalls = []
    for (const [id, info] of Object.entries(manipMeta)) {
      const m = manipAns[id+'manip']
      const pre = manipAns[id+'preconf']
      const rec = {
        ok: m.ok,
        reject: m.recusa ?? null,
        unchanged: m.inalterado,
        score: m.antes.contribuicoes,
        effective: m.depois.faces_efetivas,
        after: m.depois.contribuicoes,
        cluesSpent: m.pistas_gastas,
        drawsAfterRoll: m.sorteios_extras,
      }
      if (pre) rec.prematureConfirmReject = pre.recusa ?? null
      rows[id].manipulation = rec
      if (info.automatic && m.ok) {
        postConfCalls.push([id+'conf','manip',{
          estado_inv: info.inv,
          estado_teste: {...info.testState, dados: m.depois.dados},
          acao: {tipo:'confirmar'},
        },{}])
      }
    }
    if (postConfCalls.length) {
      const confAns = execute(postConfCalls,language)
      for (const [cid] of postConfCalls) {
        const id = cid.slice(0,-4)
        const c = confAns[cid]
        rows[id].manipulation.confirmedPassed = c.confirmacao?.passou ?? null
        rows[id].manipulation.confirmedFailureTriggers = (c.confirmacao?.reacoes_confirmacao ?? []).map(h=>h.tts)
      }
    }
  }
  return rows
}
