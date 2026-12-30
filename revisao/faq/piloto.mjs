// Execução local na raiz. Compara as mesmas entradas. Não carrega conexões nem grava no jogo.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
import {calcularTeste,despacharEvento,resolverPosTeste} from '../../server/orchestrator.js'
import {capture,playback} from '../../server/random.js'
import {mesa,hand,monster,play,view,doom,preview,pick} from './mesa.mjs'

const casos=[],faces=[]
const resumo=lista=>lista.map(h=>h.id+'='+h.efeitos_ops.map(o=>[o.op,o.quantidade??'',o.valor??'',o.substitui_rerrolagem?'substitui':''].join(':')).join(',')).sort().join(';')
function comparar(tipo,nome,estado,req,web={}){
 let js
 if(tipo==='dados'){
  const [p]=calcularTeste(estado,req)
  js=[p.proficiencia,p.dados_base,p.dados_max]
 }else if(tipo==='evento'){
  const [p]=despacharEvento({investigadores:[estado]},req)
  js=[resumo(p.habilidades_disponiveis)]
 }else{
  const [p]=resolverPosTeste(estado,req)
  js=[resumo(p.habilidades_pos_rolagem),p.tem_dado_falha,p.passou,p.opcoes_rerrolagem.length]
 }
 casos.push({tipo,nome,estado,req,js,web})
}
// Literais para dados definidos exclusivamente neste roteiro, sem avaliar código do jogo Web.
function literal(v){
 if(Array.isArray(v))return '{'+v.map(literal).join(',')+'}'
 if(typeof v==='object')return '{'+Object.entries(v).map(([k,x])=>'['+JSON.stringify(k)+']='+literal(x)).join(',')+'}'
 return JSON.stringify(v)
}
const nomes={701700:'jenny-barnes',702500:'michael-mcglen',708400:'diana-stanley',708800:'kate-winthrop',703700:'rex-murphy'}
const bens={702000:'Gêmeas .45 da Jenny',702600:'Datilógrafa de Chicago',708500:'Conhecimento Obscuro',708900:'Anotações de Pesquisa',704000:'Tudo Faz Sentido'}
const J=701700,M=702500,K=708800,D=708400,R=703700
const alvos={
 91500:['Determinação',0],91600:['Influência',1],91900:['Conhecimento',0],
 92100:['Determinação',-1],92200:['Determinação',0],92400:['Conhecimento',-1],
 92500:['Determinação',0],92800:['Determinação',0],952900:['Força',-1]
}
const atributos={
 [J]:{'Força':3,'Conhecimento':1,'Influência':4,'Determinação':3},
 [M]:{'Força':4,'Conhecimento':2,'Influência':3,'Determinação':3},
 [K]:{'Conhecimento':3,'Observação':4},[D]:{'Conhecimento':4},[R]:{'Observação':3}
}
const estado=(investigador,cartas,n=0)=>({investigador,cartas,recursos:{pistas:2,maos_livres:2},estado:{espaco_perdicao:n}})
function preparar(inv,itens,acao,alvo,n=0){
 const g=doom(mesa(nomes[inv]),n)
 g.players[0].stats.Pistas=2
 for(const item of itens)if(bens[item])g.players[0].assets.push(bens[item]);else hand(g,item)
 if(alvo)monster(g,alvo)
 const op={name:acao,...(alvo?{id:'m1'}:{})}
 const [prof,mod]=alvo?alvos[alvo]:[acao==='Defender'?'Conhecimento':'Observação',0]
 const plan=preview(g,0,{a:'guided',...op})
 const bonus=prof==='Força'?Math.max(0,...itens.map(x=>({702000:3,702600:4,565000:5}[x]||0))):0
 const esperado=Math.max(1,atributos[inv][prof]+mod+bonus)
 assert.equal(plan.skill,prof)
 const iniciar=()=>{
  const h=play(g,'guided',op)
  if(alvo===91500)return pick(h,/^skip /)
  if(alvo===91600)return pick(h,/^doom /)
  return h
 }
 // Preserva os identificadores de pergunta e de fichas dos dois Assombros.
 const {samples}=capture(iniciar)
 const rolar=(...fixos)=>{
  const valores=Array.from({length:plan.count},(_,i)=>fixos[i]??2)
  assert.ok(fixos.length<=valores.length)
  let j=0
  const h=playback(samples.map(t=>t.kind==='int/1/7'?{...t,value:valores[j++]}:t),iniciar)
  assert.equal(h.test.name,acao)
  assert.deepEqual(h.roll.dice,valores)
  return h
 }
 return {g,op,plan,rolar,esperado,estado:estado(inv,itens,n),req:{acao,...(alvo?{monstro_tts:alvo}:{})}}
}
const ativar=(g,id,indices)=>play(g,'activate',{id:bens[id]?'base:'+bens[id]:'mao-'+id,indices})
function registrar(nome,c){
 const h=c.rolar(4)
 comparar('dados',nome,c.estado,c.req,{esperado:c.esperado,previsto:c.plan.count,rolado:h.roll.dice.length,maos:c.plan.hands})
}
for(const tts of Object.keys(alvos).map(Number)){
 for(const [inv,item] of [[J,702000],[M,702600],[J,565000],[J,565026]]){
  const c=preparar(inv,[item],'Atacar',tts)
  registrar(item+' × '+tts,c)
  if(item===702000||item===565026){
   const h=ativar(c.rolar(4),item,[0])
   assert.equal(h.roll.dice[0],5);assert.equal(h.roll.hits,1)
  }
  if(item===565000)assert.equal(c.rolar(6).roll.hits,2)
 }
}
for(const [itens,mon] of [[[565013],91900],[[702000,565013],91900],[[702000,565000],952900],[[702000,565000,565013],952900],[[565026,565000],952900],[[565000,565013],952900]]){
 const c=preparar(J,itens,'Atacar',mon)
 registrar(itens.join('+')+' × '+mon,c)
 if(itens.length>1&&itens[0]!==565000&&itens.includes(565000)){
  const selected=c.plan.options.map(o=>o.id)
  assert.throws(()=>preview(c.g,0,{a:'guided',...c.op,selected}),/mãos/)
 }
}
const analisar=preparar(K,[708900],'Analisar')
const defender=preparar(K,[708900],'Defender',null,1)
const rex=preparar(R,[704000],'Analisar')
const diana=preparar(D,[708500],'Defender',null,2)
for(const [nome,c] of Object.entries({analisar,defender,rex,diana}))registrar(nome,c)

function pos(nome,c,h,indices,extras={}){
 const r={tipo_acao:c.op.name.toLowerCase(),proficiencia:h.roll.skill,dados_rolados:h.roll.dice.length,
  sucessos:h.roll.hits,dado_menor_que_6:h.roll.dice.some(v=>v<6),faces:h.roll.dice,...extras}
 const web={faces:h.roll.dice,sucessos:h.roll.hits,ajuste:h.roll.adjust,limiar:h.roll.threshold}
 if(indices){
  const [item,...ids]=indices
  const alterado=ativar(h,item,ids)
  web.depois=alterado.roll.dice;web.sucessos_depois=alterado.roll.hits
 }
 comparar('evento',nome,c.estado,{...r,tipo:'apos_rolar_dados'},web)
 comparar('pos',nome,c.estado,r,web)
}
for(const id of [702000,565026,565013]){
 const c=preparar(J,[id],'Atacar',91900)
 pos('face 5 '+id,c,c.rolar(5),[id,0])
 pos('face 6 '+id,c,c.rolar(6))
}
const c=preparar(J,[565000,565013],'Atacar',91600)
const dupla=preparar(J,[565000,565013],'Atacar',92100)
for(const [x,y] of [[6,4],[5,5],[6,5]]){
 const h=dupla.rolar(x,y)
 pos('Espingarda '+x+','+y,dupla,h,[565013,1])
}
const tiro=ativar(c.rolar(5),565013,[0])
assert.equal(tiro.roll.hits,2)
assert.ok(view(tiro,0).resources.find(r=>r.id==='mao-565013').spent)
const kate=preparar(K,[708900,565006],'Analisar')
const k=kate.rolar(4)
const paga=play(k,'reroll',{cost:'Pistas',index:0,research:true})
assert.equal(paga.roll.dice[0],5);assert.equal(paga.players[0].stats.Pistas,1)
let pe
try{pe=play(k,'reroll',{resource:'mao-565006',index:0,research:true}).roll.dice}
catch(e){assert.match(e.message,/Anotações indisponíveis/);pe=e.message}
for(const tipo of ['rerrolar_dado','apos_rerrolar_dado']){
 comparar('evento','Kate '+tipo,kate.estado,{tipo,tipo_acao:'analisar',proficiencia:'Observação',dados_rolados:4,sucessos:0},
 {paga:paga.roll.dice,pe})
}
pos('Anotações',kate,k)
const r=rex.rolar(5,4,3)
assert.equal(r.roll.adjust,1);assert.equal(r.roll.hits,1)
comparar('evento','Rex ao analisar',rex.estado,{tipo:'ao_analisar',tipo_acao:'analisar',proficiencia:'Observação'},{ajuste:r.roll.adjust})
pos('Rex 5,4,3',rex,r)
pos('Rex 4,3,2',rex,rex.rolar(4,3,2))
const d=diana.rolar(4,4,2,2)
pos('Diana duas perdições',diana,d,[708500,0,1])
assert.throws(()=>ativar(d,708500,[0,0]))
let parcial
try{parcial={dados:ativar(d,708500,[0]).roll.dice}}
catch(e){parcial={recusado:e.message}}
faces.push({caso:'Diana parcial',...parcial,esperado:'selecionar dois dados distintos se ativada'})
faces.push({caso:'Espingarda + Cigarreira',dados:tiro.roll.dice,sucessos:tiro.roll.hits})
const script=['local run=dofile("revisao/faq/piloto.lua")',...casos.map(t=>'run('+[t.tipo,t.estado,t.req].map(literal).join(',')+')')].join('\n')
const proc=spawnSync('lua',['-'],{input:script,encoding:'utf8'})
if(proc.error)throw proc.error
assert.equal(proc.status,0,proc.stderr)
const linhas=proc.stdout.replaceAll('\r','').split('\n')
assert.equal(linhas.pop(),'')
assert.equal(linhas.length,casos.length)
for(const [i,c] of casos.entries()){
 const valores=linhas[i].split('\t')
 assert.equal(valores.length,c.js.length)
 c.lua=valores.map((s,j)=>typeof c.js[j]==='string'?s:JSON.parse(s))
 c.paridade=JSON.stringify(c.js)===JSON.stringify(c.lua)
}
const dados=casos.filter(c=>c.tipo==='dados')
const totais={comparacoes:casos.length,paridade:casos.filter(t=>t.paridade).length,previsoes:dados.length,
 webDiverge:dados.filter(c=>c.web.esperado!==c.web.rolado||c.web.previsto!==c.web.rolado).length,
 jsDiverge:dados.filter(c=>c.web.esperado!==c.js[2]).length,luaDiverge:dados.filter(c=>c.web.esperado!==c.lua[2]).length}
mkdirSync('artifacts',{recursive:true})
writeFileSync('artifacts/faq-piloto.json',JSON.stringify({totais,faces,casos},null,2))
console.log(totais)
for(const c of casos.filter(c=>!c.paridade))console.log(c.nome,c.js,c.lua)
assert.equal(totais.paridade,casos.length)
assert.equal(totais.webDiverge,0)
