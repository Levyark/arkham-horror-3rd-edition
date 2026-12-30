import test from 'node:test'
import assert from 'node:assert/strict'
import {mesa, hand, monster, play, view, image, encounter, choose, EST, GAZ, codex, faces, step, pick} from '../revisao/faq/mesa.mjs'

const TIR = 'tyrants_of_ruin'
const PORTO = 'dreams_of_rlyeh'
const CORDA = 'O Corda e Âncora'
const BOT = 'Botica de Curiosidades'
const m1 = g => g.table.find(c => c.id === 'm1')
const mover = (g, spot) => play(g, 'guided', {name: 'Mover', spot})
const atacar = (g, i = 0) => play(g, 'guided', {name: 'Atacar', id: 'm1'}, i)

test('R04 · engage.symmetric · Crucifixo da Zoey antes do ataque e revalidação se derrotar o alvo', () => {
  // Caso 1: Zoey ataca Elusivo (1 vida), aceita Crucifixo e derrota no teste de Determinação -> ataque pai é cancelado
  let g = monster(mesa('zoey-samaras'), 954500, {engaged: null, spot: EST})
  g.players[0].assets = ['Crucifixo da Zoey']
  g = atacar(g)
  assert.equal(m1(g).engaged, 0)
  assert.equal(g.test, null)
  assert.match(g.question?.title || '', /Crucifixo/)
  g = pick(g, /Determinação/)
  assert.equal(g.test?.name, 'Crucifixo da Zoey')
  assert.equal(g.roll.skill, 'Determinação')
  g = play(faces(g, ...g.roll.dice.map(() => 6)), 'resolve')
  assert.equal(m1(g), undefined, 'Monstro deve ter sido derrotado pelo Crucifixo')
  assert.equal(g.test, null, 'Ataque pai não deve abrir rolagem após alvo eliminado (R04)')
  assert.equal(g.players[0].stats.Espólios, 0, 'Derrota fora do teste de ataque não concede espólio de ataque')
  if (g.question?.title === 'Graça de São Jorge') g = pick(g, /Passar/)
  assert.equal(g.question, null, 'Sem oferta duplicada do Crucifixo')

  // Caso 2: Zoey passa no Crucifixo -> ataque segue normalmente sem nova oferta após o ataque
  let h = monster(mesa('zoey-samaras'), 954500, {engaged: null, spot: EST})
  h.players[0].assets = ['Crucifixo da Zoey']
  h = atacar(h)
  assert.match(h.question?.title || '', /Crucifixo/)
  h = pick(h, /Passar/)
  assert.equal(h.test?.name, 'Atacar')
  assert.equal(h.question, null)
  h = play(faces(h, ...h.roll.dice.map(() => 1)), 'resolve')
  assert.equal(h.question, null, 'Não deve reoferecer Crucifixo para o mesmo engajamento')
})

test('R04 · engage.symmetric · fase dos monstros abre Crucifixo antes do ataque e evita dano se derrotar', () => {
  // Derrota via Crucifixo impede o ataque do Byakhee
  let g = monster(mesa('zoey-samaras'), 952400, {engaged: null, spot: BOT})
  g.players[0].assets = ['Crucifixo da Zoey']
  g.phase = 1
  g.players[1].defeated = true
  const hpAntes = g.players[0].stats.Vida
  const sanAntes = g.players[0].stats.Sanidade
  g = play(g, 'monsters')
  assert.equal(m1(g).engaged, 0)
  assert.match(g.question?.title || '', /Crucifixo/)
  g = pick(g, /Determinação/)
  g = play(faces(g, 6, 6, 6), 'resolve')
  assert.equal(m1(g), undefined)
  if (g.question?.title === 'Graça de São Jorge') g = pick(g, /Passar/)
  assert.equal(g.players[0].stats.Vida, hpAntes)
  assert.equal(g.players[0].stats.Sanidade, sanAntes)

  // Dano não letal via Crucifixo permite que o Byakhee prossiga para o ataque
  let h = monster(mesa('zoey-samaras'), 952400, {engaged: null, spot: BOT})
  h.players[0].assets = ['Crucifixo da Zoey']
  h.phase = 1
  h.players[1].defeated = true
  h = play(h, 'monsters')
  h = pick(h, /Determinação/)
  h = play(faces(h, 6, 1, 1), 'resolve')
  assert.equal(m1(h).damage, 1)
  assert.equal(h.question?.type, 'harm', 'Byakhee sobrevivente deve abrir alocação de ataque após o Crucifixo')
  assert.equal(h.question.damage, 1)
  assert.equal(h.question.horror, 1)
  h = play(h, 'answer', {nonce: h.question.nonce, rows: []})
  assert.equal(h.players[0].stats.Vida, hpAntes - 1)
  assert.equal(h.players[0].stats.Sanidade, sanAntes - 1)
})

test('engage.symmetric · Mãe Hidra #75 dispara teste de Determinação nos dois sentidos', () => {
  // Direção 1: investigadora entra no espaço de Mãe Hidra
  let g = codex(mesa('agnes-baker', TIR), 75, 'back')
  g.players[0].spot = 'Delegacia de Polícia'
  Object.assign(g.table.at(-1), {zone: 'Mapa', spot: 'Bar do Hibb', damage: 0, exhausted: false, engaged: null})
  g = mover(g, 'Bar do Hibb')
  assert.ok(view(g, 0).table.find(c => c.id === 'cod75').monster.engagedHere)
  assert.equal(g.test?.name, 'Mãe Hidra (#75)')
  assert.equal(g.roll.skill, 'Determinação')
  const hp0 = g.players[0].stats.Vida
  const san0 = g.players[0].stats.Sanidade
  const passou = play(faces(g, ...g.roll.dice.map(() => 6)), 'resolve')
  assert.equal(passou.players[0].stats.Vida, hp0)
  assert.equal(passou.players[0].stats.Sanidade, san0)
  const falhou = play(faces(g, ...g.roll.dice.map(() => 1)), 'resolve')
  assert.equal(falhou.players[0].stats.Vida, hp0 - 1)
  assert.equal(falhou.players[0].stats.Sanidade, san0 - 1)

  // Direção 2: Mãe Hidra alcança a investigadora na fase dos monstros (antes do ataque)
  let h = codex(mesa('agnes-baker', TIR), 75, 'back')
  h.players[0].spot = 'Delegacia de Polícia'
  h.players[1].defeated = true
  Object.assign(h.table.at(-1), {zone: 'Mapa', spot: 'Bar do Hibb', damage: 0, exhausted: false, engaged: null})
  h.phase = 1
  h = play(h, 'monsters')
  assert.equal(h.table.find(c => c.id === 'cod75').spot, 'Delegacia de Polícia')
  assert.equal(h.test?.name, 'Mãe Hidra (#75)')
  assert.equal(h.roll.skill, 'Determinação')
})

test('trade.starting · permite trocar Item/Feitiço/Aliado iniciais e recusa Talentos/Condições', () => {
  // Aliado inicial (Duque) preserva dano/horror e funciona via trade e via card/give
  const inicio = mesa('peter-chamine', undefined, false)
  let g = mesa('peter-chamine')
  g.players[0].assets = [...inicio.players[0].assets]
  g.players[0].gear = {Duque: {damage: 1, horror: 2}}
  g.players[1].spot = EST
  // Múltiplas entregas na mesma ação Trocar ($1 + Duque)
  g = play(g, 'trade', {player: 1, key: 'Dinheiro', amount: 1})
  g = play(g, 'trade', {player: 1, key: 'Duque', amount: 1})
  assert.deepEqual(g.players[0].used, ['Trocar'])
  const duke = view(g, 1).resources.find(r => r.name === 'Duque')
  assert.ok(duke)
  assert.equal(duke.damage, 1)
  assert.equal(duke.horror, 2)
  assert.ok(!view(g, 0).resources.some(r => r.name === 'Duque'))

  // Via card/give com id base:
  g = play(g, 'card', {op: 'give', id: 'base:Duque', player: 0}, 1)
  assert.ok(view(g, 0).resources.some(r => r.name === 'Duque'))

  // Talentos e condições iniciais não podem ser trocados
  let t = mesa('jenny-barnes')
  t.players[0].assets = ['Herança de Família', 'O Observador']
  t.players[1].spot = EST
  assert.throws(() => play(t, 'trade', {player: 1, key: 'Herança de Família', amount: 1}), /Quantidade inválida/)
  assert.throws(() => play(t, 'card', {op: 'give', id: 'base:Herança de Família', player: 1}), /não pode ser trocado/)
  assert.throws(() => play(t, 'trade', {player: 1, key: 'O Observador', amount: 1}), /Quantidade inválida/)
  assert.throws(() => play(t, 'card', {op: 'give', id: 'base:O Observador', player: 1}), /não pode ser trocado/)
})

test('R02 · trade.use · uso passivo ou de bem inicial bloqueia reuso após troca até a próxima fase de ação', () => {
  // Bem de baralho (Sachiko Higa 565700): bloqueado após troca na mesma fase de ação e liberado na rodada seguinte
  let g = hand(mesa(), 565700)
  g.players[1].spot = EST
  monster(g, 952400)
  g = atacar(g)
  assert.equal(g.roll.dice.length, 5)
  g = pick(play(faces(g, 6, 6, 6, 6, 6), 'resolve'), /Passar/)
  g = play(g, 'action', {name: 'Trocar'})
  g = play(g, 'card', {op: 'give', id: 'mao-565700', player: 1})
  g = play(g, 'next')
  monster(g, 952400, {engaged: 1})
  const bloqueado = atacar(g, 1)
  assert.equal(bloqueado.roll.dice.length, 4)

  // Avançar 4 fases (próxima rodada, fase de ação): Sachiko volta a somar +2
  let prox = g
  for (let k = 0; k < 4; k++) prox = play(prox, 'phase')
  prox.turn = 1
  const liberado = atacar(prox, 1)
  assert.equal(liberado.roll.dice.length, 6)

  // Bem inicial (Faca de Chefe de Cozinha): mesmo bloqueio após uso passivo + troca
  let z = mesa('zoey-samaras')
  z.players[0].assets = ['Faca de Chefe de Cozinha']
  z.players[1].spot = EST
  monster(z, 952400)
  z = atacar(z)
  assert.equal(z.roll.dice.length, 5) // Zoey Força 3 + Faca 2
  z = play(faces(z, 6, 6, 6, 6, 6), 'resolve')
  while (z.question) z = pick(z, /Passar/)
  z = play(z, 'trade', {player: 1, key: 'Faca de Chefe de Cozinha', amount: 1})
  z = play(z, 'next')
  monster(z, 952400, {engaged: 1})
  const semBonus = atacar(z, 1)
  assert.equal(semBonus.roll.dice.length, 4) // Michael Força 4, Faca bloqueada
  let proxZ = z
  for (let k = 0; k < 4; k++) proxZ = play(proxZ, 'phase')
  proxZ.turn = 1
  const comBonus = atacar(proxZ, 1)
  assert.equal(comBonus.roll.dice.length, 6) // Próxima fase de ação: +2 liberado
})

test('event.empty e asset.scope · 975500.2 interrompe após esgotamento e 975800.2 cura apenas o espaço', () => {
  // 975500.2 com eventos esgotados mantém Maculado, +1 perdição, recompõe eventos e não oferece cura
  let g = mesa('jenny-barnes', PORTO)
  g.players[0].stats.Sanidade--
  g.discards.eventos = g.piles.eventos.splice(0)
  g = encounter(g, 975500, CORDA)
  const antes = g.track.Perdição
  const h = choose(g, 'pay')
  assert.equal(h.track.Perdição, antes + 1)
  assert.equal(h.piles.eventos.length, g.discards.eventos.length)
  assert.equal(step(h), null)
  assert.ok(h.table.some(c => c.owner === 0 && c.zone === 'Mão' && c.side === 'back'), 'Custo Maculado permanece pago')

  // 975800.2 cura todos os investigadores e aliados no espaço, mas não quem está fora do espaço
  let s = mesa('jenny-barnes', PORTO)
  s.players[1].spot = 'Farol da Ponta Norte'
  for (const p of s.players) p.stats.Sanidade--
  hand(s, 565700, 0, {horror: 1})
  hand(s, 565701, 1, {horror: 1})
  s = encounter(s, 975800, CORDA)
  s = choose(s, 'pay')
  assert.equal(s.players[0].stats.Sanidade, 5)
  assert.equal(s.table.find(c => c.id === 'mao-565700').horror, 0)
  assert.equal(s.players[1].stats.Sanidade, 3, 'Investigador em outro espaço não deve ser curado')
  assert.equal(s.table.find(c => c.id === 'mao-565701').horror, 1, 'Aliado de investigador em outro espaço não deve ser curado')
})

test('monster.visibility e move.engaged · flip em reserva pública e aviso ao arrastar monstro engajado', () => {
  // Reserva não encoberta (950400) permite flip sem alterar engajamento; Encoberto (91500) segue bloqueado
  const g = monster(mesa(), 950400, {engaged: null})
  const flipped = play(g, 'card', {id: 'm1', op: 'flip'})
  assert.notEqual(image(g, 1, {id: 'm1'}), image(flipped, 1, {id: 'm1'}))
  assert.equal(m1(flipped).engaged, null)

  const hid = monster(mesa(), 91500, {engaged: null})
  assert.throws(() => play(hid, 'card', {id: 'm1', op: 'flip'}), /face oculta/)

  // Arrastar monstro engajado exige confirmação de regra; com confirmação explícita aplica ajuste manual
  const eng = monster(mesa(), 952400)
  assert.throws(
    () => play(eng, 'move', {id: 'm1', spot: GAZ}),
    e => /engaj/i.test(e.message) && e.review?.issues?.some(x => /engaj/i.test(x))
  )
  const forced = play(eng, 'move', {id: 'm1', spot: GAZ, confirmRule: true, expected: eng.revision})
  assert.equal(m1(forced).spot, GAZ)
  assert.match(forced.log.at(-1).text, /Regra da mesa/)
})
