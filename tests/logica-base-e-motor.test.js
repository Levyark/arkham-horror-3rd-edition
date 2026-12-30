import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {apply, join, lobby, view, catalog} from '../server/engine.js'
import {withHypotheses} from '../server/random.js'
import {abrirEncontro, resolverEncontro} from '../server/encounters_engine.js'
import {canonicalJSON} from '../server/canonical.js'
import {mesa, play, EST} from '../revisao/faq/mesa.mjs'

const {cards} = JSON.parse(readFileSync('private/game.json', 'utf8'))

function luaCall(expr) {
  const script = `
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s) return '"'..s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t')..'"' end
local function is_array(t)
  local n=0
  for k in pairs(t) do if type(k)~='number' or k<1 or k%1~=0 then return false end n=n+1 end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then local p={} for i=1,#v do p[i]=enc(v[i]) end return '['..table.concat(p,',')..']' end
  local keys={} for k in pairs(v) do keys[#keys+1]=k end table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={} for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
local res, err = ${expr}
io.write(enc({ok = err == nil, res = res, err = err}))
`
  const proc = spawnSync('lua', ['-'], {input: script, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024})
  assert.equal(proc.status, 0, proc.stderr)
  return JSON.parse(proc.stdout)
}

test('565604 Acesso aos Livros Raros · dispara após encontro na Universidade do Miskatonic (sem tomo e trocando tomo)', () => {
  // Cenário com Universidade do Miskatonic no mapa (Véu do Crepúsculo)
  let g = lobby('UNI1', 'veil_of_twilight')
  join(g, 'Ana'); join(g, 'Beto')
  g = play(g, 'hero', {hero: 'kate-winthrop', choice: 0}, 0)
  g = play(g, 'hero', {hero: 'jenny-barnes', choice: 0}, 1)
  g = play(g, 'start', {expanded: true})
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  g.players[0].spot = 'Biblioteca Orne'
  g.players[0].assets = []
  g.phase = 2
  g.turn = 0
  g.done = []
  // Dar a carta especial 565604 (Acesso aos Livros Raros) na mão do assento 0
  const rareKey = Object.keys(cards).find(k => cards[k].tts === 565604)
  assert.ok(rareKey, 'Carta 565604 deve existir no baralho de especiais')
  g.piles.especiais = g.piles.especiais.filter(k => k !== rareKey)
  g.table.push({id: 'rare-1', key: rareKey, zone: 'Mão', owner: 0, spot: null, side: 'front', angle: 0, damage: 0})

  // Simular conclusão de encontro na Universidade do Miskatonic (gera novo receipt com spot = Biblioteca Orne)
  // 32500 (Biblioteca Orne: 2 horrores e 2 feitiços — imediato!)
  const encKey = 'tts-32500'
  g.table.push({id: 'enc-uni', key: encKey, zone: 'Mão', owner: 0, spot: null, side: 'back', angle: 0, encounter: 'Biblioteca Orne'})
  g.players[0].stats.Sanidade = 8
  g = play(g, 'story', {id: 'enc-uni'}, 0)
  while (g.question?.type === 'harm') {
    g = play(g, 'answer', {nonce: g.question.nonce, rows: []}, 0)
  }
  assert.equal(g.question?.title, 'Acesso aos Livros Raros')
  assert.ok(g.question.options.some(([k]) => k === 'yes'), 'Sem tomo na mão, deve oferecer receber 1 tomo diretamente')
  const handCountBefore = g.table.filter(c => c.owner === 0 && c.zone === 'Mão').length
  g = play(g, 'answer', {nonce: g.question.nonce, value: 'yes'}, 0)
  assert.equal(g.question, null)
  const tomesOwned = view(g, 0).resources.filter(r => r.tome)
  assert.equal(tomesOwned.length, 1, 'Deve ter recebido 1 tomo do baralho de itens')
  assert.ok(g.table.filter(c => c.owner === 0 && c.zone === 'Mão').length >= handCountBefore)

  // Segundo encontro na Universidade: agora JÁ possui 1 tomo -> deve oferecer descartar esse tomo para receber outro
  // Manter apenas 565604 e o tomo recém-ganho na mão (evita interrupção aleatória de feitiços de expansão como Induzir Coragem)
  const oldTomeId = tomesOwned[0].id
  g.table = g.table.filter(c => !(c.owner === 0 && c.zone === 'Mão' && c.id !== 'rare-1' && c.id !== oldTomeId))
  g.players[0].encounter = false
  g.table.push({id: 'enc-uni-2', key: encKey, zone: 'Mão', owner: 0, spot: null, side: 'back', angle: 0, encounter: 'Biblioteca Orne'})
  g.players[0].stats.Sanidade = 8
  g = play(g, 'story', {id: 'enc-uni-2'}, 0)
  while (g.question?.type === 'harm') {
    g = play(g, 'answer', {nonce: g.question.nonce, rows: []}, 0)
  }
  assert.equal(g.question?.title, 'Acesso aos Livros Raros')
  assert.ok(g.question.options.some(([k]) => k === oldTomeId), 'Com tomo na mão, deve oferecer descartá-lo para receber outro')
  g = play(g, 'answer', {nonce: g.question.nonce, value: oldTomeId}, 0)
  assert.ok(!g.table.some(c => c.id === oldTomeId), 'Tomo antigo deve ter sido descartado')
  assert.equal(view(g, 0).resources.filter(r => r.tome).length, 1, 'Deve ter recebido um novo tomo')
})

test('Pacto Obscuro 589804 (alliance) usa mapa do cenário atual em vizinhanças de expansão', () => {
  let g = lobby('PACT1', 'veil_of_twilight')
  join(g, 'Ana'); join(g, 'Beto')
  g = play(g, 'hero', {hero: 'jenny-barnes', choice: 0}, 0)
  g = play(g, 'hero', {hero: 'michael-mcglen', choice: 0}, 1)
  g = play(g, 'start', {expanded: true})
  g.table = g.table.filter(c => c.zone !== 'Mapa')
  // Colocar jogador na Universidade do Miskatonic (não existe no catálogo fixo de Azathoth!)
  g.players[0].spot = 'Biblioteca Orne'
  const pactKey = Object.keys(cards).find(k => cards[k].tts === 589804)
  assert.ok(pactKey)
  g.piles.pactos = g.piles.pactos.filter(k => k !== pactKey)
  g.table.push({id: 'pact-all', key: pactKey, zone: 'Mão', owner: 0, spot: null, side: 'front', angle: 0, damage: 0})
  g.steps = [{type: 'debt', i: 0, id: 'pact-all', kind: 'alliance'}]
  g = play(g, 'notes', {text: 'ativar aliança'}, 0)
  assert.equal(g.question?.type, 'pick', 'Deve oferecer os 3 espaços da Universidade do Miskatonic para aparecimento')
  const offeredSpaces = g.question.options.map(([k]) => k).sort()
  assert.deepEqual(offeredSpaces, ['Biblioteca Orne', 'Observatório', 'Prédio de Ciências'])
})

test('FAQ trade.use em gatilhos de effects.js (Violino de Patrice) e paridade de grafia Sachico/Sachiko Higa', () => {
  let g = mesa('patrice-hathaway')
  g.players[0].assets = ['Violino de Patrice']
  g.players[1].spot = EST
  g.players[0].spot = EST
  // Patrice coleta recursos -> Violino de Patrice dispara
  g = play(g, 'action', {name: 'Coletar recursos'}, 0)
  assert.equal(g.question?.title, 'Violino de Patrice')
  g = play(g, 'answer', {nonce: g.question.nonce, value: 'Observação'}, 0)
  // Passar nas duas ofertas individuais de foco do Violino
  while (g.question) {
    const pass = g.question.options.find(([k]) => k === '')?.[0] ?? g.question.options[0][0]
    g = play(g, 'answer', {nonce: g.question.nonce, value: pass}, g.question.seat)
  }
  assert.equal(g.players[0].gear['Violino de Patrice']?.usedPhase, `${g.round}/0`, 'Violino deve marcar usedPhase ao disparar')

  // Trocar Violino de Patrice com o assento 1 na mesma fase de ação -> bloqueio tradeLockedRound
  g = play(g, 'trade', {player: 1, key: 'base:Violino de Patrice'}, 0)
  assert.ok(g.players[1].assets.includes('Violino de Patrice'))
  assert.equal(g.players[1].gear['Violino de Patrice']?.tradeLockedRound, g.round)

  // Passar a vez para o assento 1 e coletar recursos na mesma rodada -> Violino NÃO pode disparar
  g = play(g, 'next', {}, 0)
  g = play(g, 'action', {name: 'Coletar recursos'}, 1)
  assert.equal(g.question, null, 'Violino bloqueado após troca na mesma fase não pode disparar')

  // Sachico Higa (aliado 565700) resolvido com bônus +2 no ataque e capacidade 4/1
  let gs = mesa('jenny-barnes')
  const sachicoKey = Object.keys(cards).find(k => cards[k].tts === 565700)
  assert.ok(sachicoKey, 'Aliado 565700 (Sachico Higa) deve existir no baralho')
  gs.table.push({id: 'ally-sachico', key: sachicoKey, zone: 'Mão', owner: 0, spot: null, side: 'front', angle: 0, damage: 0, horror: 0})
  const r1 = view(gs, 0).resources.find(r => r.id === 'ally-sachico')
  assert.equal(r1?.bonus, 2)
  assert.equal(r1?.during, 'Atacar')
  assert.equal(r1?.hp, 4)
  assert.equal(r1?.san, 1)
})

test('Base compilada (encontros.json) e paridade JS↔Lua nas correções sistêmicas do parser', () => {
  const checkBoth = (tts, ctx, inspectFn) => {
    const [jsRes, jsErr] = resolverEncontro(tts, ctx)
    assert.equal(jsErr, null, `JS falhou em ${tts}: ${jsErr}`)
    const luaCtx = Object.entries(ctx).map(([k, v]) => `${k}=${typeof v === 'string' ? JSON.stringify(v) : v}`).join(',')
    const luaOut = luaCall(`regras.resolver_encontro(${tts}, {${luaCtx}})`)
    assert.equal(luaOut.ok, true, `Lua falhou em ${tts}: ${luaOut.err}`)
    assert.equal(canonicalJSON(jsRes), canonicalJSON(luaOut.res), `Divergência JS↔Lua em ${tts}`)
    inspectFn(jsRes)
  }

  // 975800 p2 · O Corda e Âncora: cura cada aliado e investigador no espaço (alvo='espaco')
  checkBoth(975800, {espaco: 'O Corda e Âncora', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'recuperar' && s.sanidade === 1 && s.alvo === 'espaco'))
  })

  // 94100 p3 · Analisar a Bagunça: Motivado é receber (não descartar!)
  checkBoth(94100, {espaco: 'A Casa da Bruxa', escolha: 3, passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.acao === 'receber' && s.nome === 'Motivado'))
  })

  // 968300 p3 · A Vedra Botica de Magia: Abençoado é receber (não descartar por causa de "livro"!)
  checkBoth(968300, {espaco: 'A Vedra Botica de Magia', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.acao === 'receber' && s.nome === 'Abençoado'))
  })

  // 93400 p1 e p2 · A Inominável / Analisar o Texto
  const [ab934, err934] = abrirEncontro(93400, {espaco: 'A Inominável'})
  assert.equal(err934, null)
  assert.ok(ab934.passos_iniciais.some(s => s.tipo === 'concentrar' && s.quantidade === 1))
  checkBoth(93400, {espaco: 'A Inominável', escolha: 2, pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.categoria === 'feitico' && s.quantidade === 2))
  })
  checkBoth(93400, {espaco: 'A Inominável', escolha: 2, pagou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'horror' && s.quantidade === 1))
  })

  // 34300 p3 & 34600 p3 · "lhe dar $1" / "doar $1" = gastar (enquanto 33000 p1 "paga $2" continua receber!)
  checkBoth(34300, {espaco: 'Igreja Sul', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'dinheiro' && s.acao === 'gastar' && s.quantidade === 1))
  })
  checkBoth(34600, {espaco: 'Igreja Sul', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'dinheiro' && s.acao === 'gastar' && s.quantidade === 1))
    assert.ok(r.passos.some(s => s.tipo === 'concentrar' && s.quantidade === 2 && s.acima_limite === true))
  })
  checkBoth(33000, {espaco: 'Gazeta de Arkham', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'dinheiro' && s.acao === 'receber' && s.quantidade === 2))
  })

  // 962500 p2 · Pacto Obscuro sem duplicar 'aleatoria' + 3 feitiços + 2 espólios + 1 tomo
  checkBoth(962500, {espaco: 'Biblioteca Orne', pagou: true}, r => {
    assert.equal(r.passos.filter(s => s.tipo === 'condicao' && s.nome === 'aleatoria').length, 0)
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.nome === 'Pacto Obscuro'))
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.categoria === 'feitico' && s.quantidade === 3))
    assert.ok(r.passos.some(s => s.tipo === 'espolio' && s.quantidade === 2))
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.subtipo === 'tomo' && s.quantidade === 1))
  })

  // 60800 p1 · Maculado só na falha (não no sucesso!)
  checkBoth(60800, {espaco: 'Observatório', passou: true}, r => {
    assert.equal(r.passos.filter(s => s.nome === 'Maculado').length, 0)
    assert.ok(r.passos.some(s => s.tipo === 'perdicao' && s.acao === 'remover'))
  })
  checkBoth(60800, {espaco: 'Observatório', passou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.nome === 'Maculado'))
  })

  // 970100 p3 (4+): a_menos_que opcional; 970400 p3 (5+): descarte de 2 terrores UMA única vez
  checkBoth(970100, {quantidade: 4, pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'descartar' && s.categoria === 'aliado'))
    assert.equal(r.passos.filter(s => s.tipo === 'dano').length, 0)
    assert.equal(r.sempre_depois.filter(s => s.tipo === 'terror' && s.acao === 'descartar').length, 1)
  })
  checkBoth(970400, {quantidade: 5, pagou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'atrasado'))
    assert.equal(r.sempre_depois.filter(s => s.tipo === 'terror' && s.acao === 'descartar').length, 1)
  })

  // 972300 p1 (recuperar toda vida/sanidade), 975600 p3 (2 itens comuns), 28100 p1 (sem compra falsa), 36600 p3 (exaurir monstro)
  checkBoth(972300, {espaco: 'Hospital Congregacional', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'recuperar' && s.vida === 99 && s.sanidade === 99))
  })
  checkBoth(975600, {espaco: 'Lar de São Erasmo', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.subtipo === 'comum' && s.quantidade === 2))
  })
  checkBoth(28100, {quantidade: 0, pagou: true}, r => {
    assert.equal(r.passos.filter(s => s.tipo === 'carta' && s.acao === 'comprar').length, 0)
    assert.ok(r.passos.some(s => s.tipo === 'perdicao' && s.acao === 'remover'))
  })
  checkBoth(36600, {espaco: 'Arborizada', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'monstro' && s.acao === 'exaurir' && s.alvo === 'qualquer_espaco'))
  })

  // 990701 p3 ("e uma curiosidade"), 97600 p1 ("além de encontrar um item de curiosidade") e 33100 p2 (continuar comprando sempre_depois)
  checkBoth(990701, {espaco: 'Botica de Curiosidades do Neil', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.categoria === 'item' && s.subtipo === 'curiosidade' && s.quantidade === 1))
  })
  checkBoth(97600, {espaco: 'Cidade dos Gugs', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.categoria === 'item' && s.subtipo === 'curiosidade' && s.quantidade === 1))
  })
  checkBoth(33100, {espaco: 'Botica de Curiosidades', passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.categoria === 'feitico' && s.quantidade === 1))
    assert.ok(r.sempre_depois.some(s => s.tipo === 'carta' && s.acao === 'comprar' && s.subtipo === 'curiosidade' && s.multiplo === true))
  })
  checkBoth(33100, {espaco: 'Botica de Curiosidades', passou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'horror' && s.quantidade === 1))
    assert.equal(r.passos.filter(s => s.tipo === 'carta' && s.acao === 'comprar').length, 0)
    assert.ok(r.sempre_depois.some(s => s.tipo === 'carta' && s.acao === 'comprar' && s.subtipo === 'curiosidade' && s.multiplo === true))
  })

  // Unificação dos antigos overrides de server/programs.js na fonte compilada (JS↔Lua):
  // 967900 p3 (concentrar [Conhecimento], não teste!), 32600 p2 & 35700 p3 (revelar+receber),
  // 61600 p3 (topo_ou_fundo), 61700 p3 (horror em sempre_depois), 35300 p3 (restante_uma_topo),
  // 95300 p2 & 976200 p2 (espaço instável), 969300 p3 (ficha do mito), 968000 p2 (pista na ficha),
  // 962400 p1 (um_espaco), 96900 p2 (custo_min 4 sem dinheiro falso), 93500 p2 (qualquer_espaco),
  // 973100 p2 (3 sanidades), 990407 p1 (qualquer_investigador), 95000 p3 (sempre_depois),
  // 964000 p1 (concentrar), 95400 p3 (Fatigado outro_investigador)
  const [ab9679, err9679] = abrirEncontro(967900, {espaco: 'A Vedra Botica de Magia'})
  assert.equal(err9679, null)
  assert.equal(ab9679.interacao.tipo, 'custo_opcional')
  assert.ok(ab9679.passos_iniciais.some(s => s.tipo === 'concentrar' && s.habilidade === 'Conhecimento' && s.acima_limite === true))
  assert.ok(ab9679.passos_iniciais.some(s => s.tipo === 'carta' && s.acao === 'revelar_topo' && s.quantidade === 3))

  const [ab326, err326] = abrirEncontro(32600, {espaco: 'Biblioteca Orne'})
  assert.equal(err326, null)
  assert.ok(ab326.passos_iniciais.some(s => s.tipo === 'carta' && s.acao === 'revelar_topo' && s.quantidade === 2))
  assert.ok(ab326.passos_iniciais.some(s => s.tipo === 'carta' && s.acao === 'receber_uma_revelada'))

  checkBoth(35700, {espaco: 'A Vedra Botica de Magia', passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'revelar_topo' && s.quantidade === 2))
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'receber_uma_revelada'))
  })
  checkBoth(61600, {espaco: 'A Vedra Botica de Magia', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'receber_uma_revelada'))
  })
  checkBoth(61600, {espaco: 'A Vedra Botica de Magia', pagou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'topo_ou_fundo'))
  })
  checkBoth(61700, {espaco: 'A Vedra Botica de Magia', pagou: false}, r => {
    assert.ok(r.sempre_depois.some(s => s.tipo === 'horror' && s.quantidade === 1))
  })
  checkBoth(35300, {espaco: 'A Vedra Botica de Magia', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'restante_uma_topo'))
  })
  checkBoth(94400, {espaco: 'A Casa da Bruxa', escolha: 2, pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.nome === 'Pacto Obscuro'))
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.acao === 'receber_uma_revelada'))
  })
  checkBoth(95300, {espaco: 'Caminho Oculto', passou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'mover' && s.destino === 'espaco_instavel'))
  })
  checkBoth(976200, {espaco: 'Insólita Casa Alta', escolha: 2, passou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'mover' && s.destino === 'espaco_instavel'))
  })
  checkBoth(969300, {quantidade: 4, pagou: false}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'comprar_fichas_mito' && s.quantidade === 1))
  })
  checkBoth(968000, {espaco: 'Hospital de Sta. Maria', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'receber_pista' && s.destino === 'ficha_cenario'))
  })
  checkBoth(962400, {espaco: 'Observatório', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'perdicao' && s.acao === 'remover' && s.quantidade === 3 && s.alvo === 'um_espaco'))
  })
  checkBoth(96900, {espaco: 'Vale de Pnath', pagou: true}, r => {
    assert.equal(r.passos.filter(s => s.tipo === 'dinheiro').length, 0)
    assert.ok(r.passos.some(s => s.tipo === 'carta' && s.subtipo === 'comum' && s.custo_min === 4))
  })
  checkBoth(93500, {espaco: 'A Inominável', escolha: 2, passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'mover' && s.destino === 'qualquer_espaco'))
    assert.ok(r.passos.some(s => s.tipo === 'perdicao' && s.acao === 'remover' && s.alvo === 'espaco'))
  })
  checkBoth(973100, {espaco: 'Recife do Diabo', escolha: 2, passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'recuperar' && s.sanidade === 3))
  })
  checkBoth(990407, {espaco: 'Farol da Ponta Norte', passou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'mover' && s.alvo === 'qualquer_investigador'))
  })
  checkBoth(95000, {espaco: 'Passagem Selvagem', pagou: false}, r => {
    assert.ok(r.sempre_depois.some(s => s.tipo === 'mover' && s.destino === 'espaco_ou_mesmo_tipo'))
  })
  checkBoth(964000, {espaco: 'Residencial'}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'concentrar' && s.quantidade === 1))
  })
  checkBoth(95400, {espaco: 'Passagem Selvagem', pagou: true}, r => {
    assert.ok(r.passos.some(s => s.tipo === 'condicao' && s.nome === 'Fatigado' && s.alvo === 'outro_investigador'))
  })

  // Invariante: server/programs.js não mantém mais tabela de OVERRIDES exclusiva do Web
  const progSrc = readFileSync('server/programs.js', 'utf8')
  assert.ok(!progSrc.includes('const OVERRIDES='), 'server/programs.js deve compilar diretamente da base sem tabela OVERRIDES')
  assert.ok(!progSrc.includes('FALSE_DROP_CONDITIONS'), 'FALSE_DROP_CONDITIONS deve permanecer removido')
})

test('Decisões de borda ACEITACAO.md no motor Web: Diana (< perdições), face > 6, conflito de substituição e teste filho sem alvo', () => {
  // 1. Diana com menos dados elegíveis (< 6) do que perdições no espaço -> unsupported_rule (sem extrapolar §491.4c)
  let gd = mesa('diana-stanley')
  gd.players[0].assets = ['Conhecimento Obscuro']
  gd.tokens.push(
    {id: 'dm1', type: 'Perdição', spot: EST, angle: 0},
    {id: 'dm2', type: 'Perdição', spot: EST, angle: 0},
  )
  gd = play(gd, 'guided', {name: 'Defender'}, 0)
  gd.roll.dice = [6, 6, 4] // apenas 1 dado elegível (< 6) para 2 perdições no espaço
  const darkId = view(gd, 0).resources.find(r => r.name === 'Conhecimento Obscuro').id
  const revBefore = gd.revision
  assert.throws(
    () => apply(gd, 0, {a: 'reroll', resource: darkId, indices: [2]}),
    err => err.reasonCode === 'unsupported_rule',
  )
  assert.equal(gd.revision, revBefore)

  // 2. Face efetiva acima de 6 (sem saturação silenciosa):
  //    (a) Rex com Tudo Faz Sentido (adjust=+1) rolando [6, 4] -> eff [7, 5], 1 sucesso (7 >= 6)
  let gr = mesa('rex-murphy')
  gr.players[0].assets = ['Tudo Faz Sentido']
  gr.players[0].stats.Pistas = 1
  gr = withHypotheses({dice: [6, 4, 2, 2]}, () => play(gr, 'guided', {name: 'Analisar'}, 0)).result
  assert.equal(gr.roll.adjust, 1)
  assert.equal(gr.roll.hits, 1, 'Rex rolando 6 com Tudo Faz Sentido (+1 -> 7) deve contar como 1 sucesso')

  //    (b) Espingarda (6 duplo) + Faca de Chefe (+1 na rerrolagem) rolando 6 -> face 7 (sem saturar para 6!),
  //        conta 1 sucesso pelo limiar e emite ruleAlerts = ['face_acima_6_gatilho_exato']
  let gf = mesa('jenny-barnes')
  const shotKey = Object.keys(cards).find(k => cards[k].tts === 565000)
  const monKey = Object.keys(cards).find(k => cards[k].deck === 'monstros')
  gf.players[0].assets = ['Faca de Chefe de Cozinha']
  gf.players[0].stats.Pistas = 2
  gf.table.push(
    {id: 'shot-1', key: shotKey, zone: 'Mão', owner: 0, spot: null, side: 'front', angle: 0, damage: 0},
    {id: 'mon-f', key: monKey, zone: 'Mapa', owner: null, spot: EST, side: 'front', angle: 0, damage: 0, engaged: 0},
  )
  gf = withHypotheses({dice: [2, 2, 2, 2, 2, 2, 2, 2]}, () => play(gf, 'guided', {name: 'Atacar', id: 'mon-f', selected: ['shot-1']}, 0)).result
  gf.liveRoll.selected.push('base:Faca de Chefe de Cozinha')
  gf = withHypotheses({dice: [6]}, () => play(gf, 'reroll', {index: 0, cost: 'Pistas'}, 0)).result
  assert.equal(gf.roll.dice[0], 7, '6 + 1 na Faca de Chefe deve preservar 7 sem saturação silenciosa para 6')
  assert.equal(gf.roll.hits, 1, 'Face efetiva 7 conta 1 sucesso pelo limiar, sem disparar gatilho exato de 6')
  assert.deepEqual(gf.roll.ruleAlerts, ['face_acima_6_gatilho_exato'])

  //    (c) Conflito de substituição concorrente em Anotações de Pesquisa / replaceSkill -> unsupported_rule
  assert.throws(
    () => apply(gf, 0, {a: 'reroll', index: 1, cost: 'Pistas', research: ['a', 'b']}),
    err => err.reasonCode === 'unsupported_rule',
  )
  assert.throws(
    () => apply(mesa('dexter-drake-re'), 0, {a: 'roll', skill: 'Força', mod: 0, replaceSkill: ['a', 'b']}),
    err => err.reasonCode === 'unsupported_rule',
  )

  // 3. Teste filho que elimina o alvo (Perda de Vigor / boost com alvo removido antes da retomada):
  //    encerra sem lançar erro, preserva histórico no log e não deixa g.suspended travado
  let gb = mesa('agnes-baker')
  const boostKey = Object.keys(cards).find(k => cards[k].name === 'Perda de Vigor')
  gb.table.push(
    {id: 'spl-boost', key: boostKey, zone: 'Mão', owner: 0, spot: null, side: 'front', angle: 0, damage: 0},
    {id: 'mon-b', key: monKey, zone: 'Mapa', owner: null, spot: EST, side: 'front', angle: 0, damage: 0, engaged: 0},
  )
  gb = play(gb, 'activate', {id: 'spl-boost', target: 'mon-b'}, 0)
  while (gb.question) {
    gb = play(gb, 'answer', {nonce: gb.question.nonce, rows: []}, gb.question.seat)
  }
  assert.ok(gb.suspended, 'Perda de Vigor deve suspender o ataque pai enquanto resolve o teste filho')
  // Simular eliminação do alvo antes de concluir o teste filho
  gb.table = gb.table.filter(c => c.id !== 'mon-b')
  gb.roll.dice = [5]
  gb.roll.hits = 1
  gb = play(gb, 'resolve', {}, 0)
  assert.equal(gb.suspended, null, 'Suspensão deve encerrar limpo sem travar a mesa')
  assert.equal(gb.test, null, 'Ataque pai não deve rolar contra alvo eliminado')
  assert.ok(gb.log.some(e => /alvo não está mais disponível; ataque pai encerrado/.test(e.text)))
})
