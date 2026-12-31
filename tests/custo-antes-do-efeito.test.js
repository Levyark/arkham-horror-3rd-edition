// “Sofra X para fazer Y”: a perda é escolhida e paga primeiro. Só depois vêm o ganho e a cena da carta.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,join,lobby,view} from '../server/engine.js'
import {pagamento} from '../client/efeitos/jogo/gatilhos.js'
const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
function game(...heroes){
 let g=lobby('test');for(const [i,h] of heroes.entries()){join(g,'J'+i);g=play(g,'hero',{hero:h,choice:h==='diana-stanley'?1:0},i)}
 g=play(g,'start')
 for(const c of g.table)if(cards[c.key]?.deck==='monstros'&&c.spot){c.engaged=null;c.exhausted=true;c.spot='Praça da Independência'}
 return g
}
const asset=(g,...names)=>{g.players[0].assets=names;g.players[0].gear={};return g}
function hold(g,name){
 const key=Object.keys(cards).find(k=>cards[k].name===name);assert.ok(key,name)
 for(const k in g.piles)g.piles[k]=g.piles[k].filter(x=>x!==key)
 g.table=g.table.filter(c=>c.key!==key)
 g.table.push({key,id:'c-'+name,zone:'Mão',owner:0,side:'front',spot:null,angle:0,damage:0,horror:0,engaged:null,exhausted:false});return g
}
const id=(g,name,i=0)=>view(g,i).resources.find(r=>r.name===name).id
const pick=(g,value,i=0)=>play(g,'answer',{nonce:g.question.nonce,value},i)
const harm=(g,rows=[])=>play(g,'answer',{nonce:g.question.nonce,rows})
// Repete o que a ponte faz a cada mensagem: diz quando a cena da carta pode tocar.
function tela(g,seat){
 let q=view(g,seat).question??null
 return (h,pedido)=>{const v=view(h,seat),r=pagamento(q,{patch:{question:v.question??null,lastAction:v.lastAction,players:v.players}},pedido);q=r.pergunta;return r}
}
const AMULETO='Amuleto Roubado'

test('Amuleto Roubado · escolher, pagar e só então ganhar a ação; o outro jogador não vê antes',()=>{
 for(const value of ['0','1']){
  const g=game('diana-stanley','agnes-baker'),a=tela(g,0),b=tela(g,1),m={a:'activate',id:'base:'+AMULETO}
  const antes=view(g,0).actionLimit,h=play(g,'activate',{id:m.id})
  assert.equal(h.question.title.startsWith('Práticas Proibidas'),true)
  assert.equal(view(h,0).actionLimit,antes);assert.equal(view(h,1).players[0].actionLimit,antes)
  assert.equal(view(h,1).question.pays,undefined,'a carta usada não vaza para os outros')
  let r=a(h,{m});assert.equal(r.espera,true);assert.equal(r.pedido,null);assert.equal(r.pago,null)
  assert.equal(b(h,null).pago,null)
  const n=pick(h,value);assert.equal(view(n,0).actionLimit,antes+1)
  assert.equal(n.players[0].stats.Sanidade,h.players[0].stats.Sanidade-Number(value==='0'))
  r=a(n,{m:{a:'answer',value},valor:value});assert.equal(r.pago.name,AMULETO);assert.equal(r.pago.code,'activate');assert.equal(r.pedido.valor,value)
  assert.equal(b(n,null).pago,null)
 }
})
test('Amuleto Roubado · desfazer com o menu aberto devolve a carta, sem cena, ganho nem uso',()=>{
 const g=game('diana-stanley'),a=tela(g,0),h=play(g,'activate',{id:'base:'+AMULETO});a(h,{m:{a:'activate',id:'base:'+AMULETO}})
 const n=play(h,'undo',{expected:h.revision,step:view(h,0).undo.revision,confirm:true}),r=a(n,{m:{a:'undo'}})
 assert.equal(r.pago,null);assert.equal(n.question??null,null)
 assert.equal(view(n,0).actionLimit,view(g,0).actionLimit);assert.equal(n.players[0].stats.Sanidade,g.players[0].stats.Sanidade)
 assert.ok(play(n,'activate',{id:'base:'+AMULETO}).question,'pode usar de novo')
})
test('Amuleto Roubado · recarregar com o menu aberto ainda toca a cena depois de pagar',()=>{
 const h=play(game('diana-stanley'),'activate',{id:'base:'+AMULETO}),v=view(JSON.parse(JSON.stringify(h)),0)
 const volta=pagamento(null,{reset:true,patch:{question:v.question}},null);assert.equal(volta.pergunta.pays.name,AMULETO);assert.equal(volta.pago,null)
 const n=pick(h,'0'),w=view(n,0)
 assert.equal(pagamento(volta.pergunta,{patch:{question:null,lastAction:w.lastAction,players:w.players}},{m:{a:'answer'}}).pago.name,AMULETO)
})
test('Quem cai ao pagar não recebe o efeito',()=>{
 const g=game('diana-stanley','agnes-baker');g.players[0].stats.Sanidade=1
 const a=tela(g,0),h=play(g,'activate',{id:'base:'+AMULETO});a(h,null)
 const n=pick(h,'0');assert.ok(n.players[0].defeated);assert.equal(a(n,null).pago,null)
 assert.ok(!(n.players[0].effects||[]).some(e=>e.source===AMULETO))
})
test('Sem escolha aberta, o pagamento e o ganho chegam juntos',()=>{
 const g=asset(game('agnes-baker'),AMULETO),n=play(g,'activate',{id:'base:'+AMULETO})
 assert.equal(n.question??null,null);assert.equal(view(n,0).actionLimit,view(g,0).actionLimit+1)
 assert.equal(n.players[0].stats.Sanidade,g.players[0].stats.Sanidade-1)
})
test('Ezra Graves e Em Fuga · o efeito espera a divisão do horror',()=>{
 let g=hold(game('diana-stanley'),'Ezra Graves');g.players[0].stats.Espólios=2
 const mao=g=>g.table.filter(c=>c.owner===0&&c.zone==='Mão'&&cards[c.key]?.deck==='aliados').length
 let h=play(g,'activate',{id:id(g,'Ezra Graves')});assert.ok(h.question.pays);assert.equal(mao(h),mao(g))
 assert.equal(mao(pick(h,'0')),mao(g)+1)
 g=asset(game('agnes-baker'),'Em Fuga')
 const c=g.table.find(c=>cards[c.key]?.deck==='monstros'&&c.zone==='Mapa'&&!cards[c.key].monster?.epic);c.spot=g.players[0].spot;c.engaged=0;c.exhausted=false
 h=play(g,'activate',{id:'base:Em Fuga'});assert.equal(h.question.type,'harm');assert.equal(h.table.find(x=>x.id===c.id).engaged,0)
 h=harm(h);assert.equal(h.table.find(x=>x.id===c.id).engaged,null);assert.ok(h.table.find(x=>x.id===c.id).exhausted)
})
for(const [nome,perda] of [['A Voz do Mensageiro','Sanidade'],['Retrato de Sophie','Vida'],['Busca por Isabelle','Vida']])test(nome+' · o dado só é rerrolado depois de pagar',()=>{
 let g=asset(game('agnes-baker'),nome)
 g=hold(g,'Cão de Rua')
 g=play(g,'roll',{skill:'Conhecimento',mod:0});g.roll.dice=[1,1,1,1];g.roll.hits=0
 const h=play(g,'reroll',{resource:'base:'+nome,indices:[0]})
 if(h.question){
  assert.equal(h.question.pays.name,nome);assert.deepEqual(h.roll.dice,[1,1,1,1]);assert.equal(h.roll.sequence,g.roll.sequence)
  const n=harm(h);assert.notEqual(n.roll.sequence,g.roll.sequence);assert.deepEqual(n.roll.changed,[0]);assert.equal(n.players[0].stats[perda],g.players[0].stats[perda]-1)
 }else assert.fail('esperava a divisão da perda')
 assert.throws(()=>play(g,'reroll',{resource:'base:'+nome,indices:[9]}),/dados/,'a escolha errada é recusada antes de cobrar')
})
