// As cenas do cliente são escolhidas comparando duas visões do servidor.
// Aqui a partida é de verdade e só a escolha da cena é conferida.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,join,lobby,view} from '../server/engine.js'
import {criarGatilhos,novoEstado,reparte} from '../client/efeitos/jogo/gatilhos.js'
const {cards}=JSON.parse(readFileSync('private/game.json','utf8'))
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
function game(n=1){
 let g=lobby('test')
 for(let i=0;i<n;i++)join(g,'Jogador '+i)
 g=play(g,'start')
 for(const p of g.players)p.assets=[]
 return g
}
function add(g,name,i=0){
 const key=Object.keys(cards).find(k=>cards[k].name===name),c=g.table.find(c=>c.key===key)
 assert.ok(key,name)
 if(c)return play(g,'card',{op:'give',id:c.id,player:i})
 const list=g.piles[cards[key].deck]
 list.unshift(...list.splice(list.indexOf(key),1))
 g.turn=i;g=play(g,'draw',{deck:cards[key].deck,hand:true},i);g.turn=0
 return g
}
const id=(g,name,i=0)=>view(g,i).resources.find(r=>r.name===name).id
// Deixa um monstro só, no espaço de quem joga e engajado a ele.
function monster(g,at=0){
 const c=g.table.find(c=>cards[c.key]?.deck==='monstros'&&c.spot)
 for(const x of g.table)if(x!==c&&x.spot===g.players[at].spot&&cards[x.key]?.deck==='monstros')x.spot='Praça da Independência'
 c.spot=g.players[at].spot;c.engaged=at;c.exhausted=false;c.damage=0;delete c.side
 return c
}
const step=(gat,g,a,m={},seat=0,watch=seat)=>{
 const before=view(g,watch),h=apply(g,seat,{a,...m}),after=novoEstado(before,{patch:view(h,watch)})
 return {g:h,cenas:gat(before,after,watch===seat?{a,...m}:null,watch)}
}
const nomes=l=>l.map(x=>x.usa)
function dados(g,dice){g.roll.dice=dice;g.roll.hits=dice.filter(d=>d>=(g.roll.threshold??5)).length}

test('Os dados somados pela carta saem do fim da rolagem e a mesa mostra no máximo doze',()=>{
 assert.deepEqual(reparte([1,2,3,4,5],2),{valores:[1,2,3],extras:[4,5]})
 assert.deepEqual(reparte([1],3),{valores:[],extras:[1]}.extras.length?reparte([1],3):null)
 const r=reparte(Array.from({length:20},(_,i)=>i%6+1),4)
 assert.equal(r.valores.length+r.extras.length,12)
})
for(const [nome,estilo] of [['Thompson .45','thompson'],['Espingarda','espingarda'],['Revólver .38','revolver'],['Pistola Automática .45','automatica'],['Derringer .41','derringer'],['Faca','faca']])
 test('Atacar com '+nome+' toca a cena da arma, e só para quem a tem na mão',()=>{
  const gat=criarGatilhos();let g=add(game(2),nome);const c=monster(g)
  let s=step(gat,g,'guided',{name:'Atacar',id:c.id})
  assert.deepEqual(s.cenas,[])
  assert.ok(view(s.g,0).bonuses.includes(nome))
  const h=structuredClone(s.g);dados(s.g,[6,1])
  s=step(gat,s.g,'resolve')
  const a=s.cenas[0];assert.equal(a.usa,'ataca');assert.equal(a.estilo,estilo);assert.equal(a.alvo.id,c.id);assert.ok(a.dano>0);assert.ok(a.id)
  dados(h,[6,1]);const o=step(criarGatilhos(),h,'resolve',{},0,1).cenas[0]
  assert.equal(o.usa,'golpe');assert.ok(!JSON.stringify(o).includes(nome))
 })
test('Errar o golpe não toca cena de arma',()=>{
 const gat=criarGatilhos();let g=add(game(),'Faca');const c=monster(g)
 let s=step(gat,g,'guided',{name:'Atacar',id:c.id});dados(s.g,[1,2])
 assert.ok(!nomes(step(gat,s.g,'resolve').cenas).some(x=>['ataca','golpe'].includes(x)))
})
test('Dinamite, Kit e Contos tocam ao ativar pela mão',()=>{
 const gat=criarGatilhos()
 let g=add(game(),'Dinamite');const c=monster(g)
 g=play(g,'guided',{name:'Atacar',id:c.id})
 let s=step(gat,g,'activate',{id:id(g,'Dinamite')})
 assert.equal(s.cenas[0]?.usa,'ataca');assert.equal(s.cenas[0].estilo,'dinamite');assert.equal(s.cenas[0].alvo.id,c.id)
 g=add(game(),'Kit de Primeiros Socorros');g.players[0].stats.Vida=2
 s=step(gat,g,'activate',{id:id(g,'Kit de Primeiros Socorros'),player:0});assert.equal(s.cenas[0]?.usa,'kit');assert.ok(s.cenas[0].valor>0)
 g=add(game(),'Contos de Fadas dos Irmãos Grimm');g.players[0].stats.Sanidade=2
 s=step(gat,g,'activate',{id:id(g,'Contos de Fadas dos Irmãos Grimm'),player:0});assert.equal(s.cenas[0]?.usa,'contos')
})
test('Cartas de dado mostram os dados de antes e de depois',()=>{
 for(const [nome,usa,m] of [['Cigarreira da Sorte','cigarreira',{index:0}],['Pé de Coelho','coelho',{index:0}],['Chave Prateada','chave',{indices:[0,1]}]]){
  const gat=criarGatilhos();let g=add(game(),nome)
  g=play(g,'roll',{skill:'Observação',mod:1});dados(g,[4,2,1])
  const s=step(gat,g,'activate',{id:id(g,nome),...m}),a=s.cenas[0]
  assert.equal(a?.usa,usa,nome);assert.deepEqual(a.valores,[4,2,1])
  if(usa==='chave')assert.deepEqual(a.novos,s.g.roll.dice)
 }
})
test('Feitiços de ação e de combate tocam a cena própria',()=>{
 for(const [nome,usa,dice,hurt] of [['Aprisionar','aprisionar',[6,6,6,6]],['Secagem','secagem',[6,6]],['Palavras de Cura','cura',[6],true],['Processo Alquímico','alquimia',[6]],['Tempestade de Espíritos','tempestade',[6]],['Perda de Vigor','vigor',[6,6]],["Névoas de R'lyeh",'nevoas',[6,6,6,6]]]){
  const gat=criarGatilhos();let g=game();if(usa==='tempestade')g.players[0].assets=[nome];else g=add(g,nome);const c=monster(g);if(usa==='aprisionar'||usa==='alquimia'||usa==='cura')c.engaged=null
  if(usa==='cura'||usa==='alquimia')c.spot='Praça da Independência'
  if(hurt)g.players[0].stats.Vida=2
  const vistas=[];let s=step(gat,g,'activate',{id:id(g,nome),target:c.id});vistas.push(...s.cenas)
  for(let n=0;n<4&&(s.g.test||s.g.question);n++){
   if(s.g.question)s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,index:0})
   else{dados(s.g,dice);s=step(gat,s.g,'resolve')}
   vistas.push(...s.cenas)
  }
  assert.ok(nomes(vistas).includes(usa),nome+': '+nomes(vistas))
 }
})
test('Pergaminho e Tomo acompanham o feitiço, Lupa a análise e Página Secreta a defesa',()=>{
 for(const [nome,usa] of [['Pergaminho Místico','pergaminho'],['Tomo Místico','tomo']]){
  const gat=criarGatilhos();const g=add(add(game(),nome),'Processo Alquímico')
  for(const c of g.table)if(c.engaged===0)c.engaged=null
  assert.ok(nomes(step(gat,g,'activate',{id:id(g,'Processo Alquímico')}).cenas).includes(usa),nome)
 }
 for(const [nome,usa,acao] of [['Lupa','lupa','Analisar'],['Escritura do Oculto','escritura','Analisar'],['Página Secreta','pagina','Defender'],['Códice de Outro Mundo','codice','Defender']]){
  const gat=criarGatilhos();const g=add(game(),nome),p=g.players[0];for(const c of g.table)if(c.engaged===0)c.engaged=null
  p.stats.Pistas=2;g.tokens.push({id:'aaaaaaaaaaaaaaaaaaa1',type:'Perdição',spot:p.spot,angle:0})
  let s=step(gat,g,'guided',{name:acao});dados(s.g,[6,2]);s=step(gat,s.g,'resolve',{count:1})
  assert.ok(nomes(s.cenas).includes(usa),nome+': '+nomes(s.cenas)+JSON.stringify(s.g.question))
  if(acao==='Defender')assert.equal(s.cenas.find(x=>x.usa===usa).defesa.length,1)
 }
})
test('Casaco de Couro aparece ao evadir',()=>{
 const gat=criarGatilhos(),g=add(game(),'Casaco de Couro'),c=monster(g)
 let s=step(gat,g,'guided',{name:'Evadir',id:c.id});dados(s.g,[6,6,6,6]);s=step(gat,s.g,'resolve',{targets:[c.id],ids:[c.id]})
 assert.ok(nomes(s.cenas).includes('casaco'),JSON.stringify(s.g.question)+nomes(s.cenas))
})
test('Portal e Viagem Astral tocam quando a pessoa escolhe o destino',()=>{
 for(const [nome,usa] of [['Encontrar Portal','portal'],['Viagem Astral','astral']]){
  const gat=criarGatilhos();const g=add(game(),nome);for(const c of g.table)if(c.engaged===0)c.engaged=null
  g.players[0].stats.Espólios=2;const vistas=[]
  let s=step(gat,g,'activate',{id:id(g,nome),loot:1})
  for(let n=0;n<4&&(s.g.test||s.g.question);n++){
   if(s.g.question){const q=view(s.g,0).question;s=step(gat,s.g,'answer',{nonce:q.nonce,value:q.options.at(-1)[0]})}
   else{dados(s.g,[6,6,6]);s=step(gat,s.g,'resolve')}
   vistas.push(...s.cenas)
  }
  assert.ok(nomes(vistas).includes(usa),nome+': '+nomes(vistas))
  assert.equal(vistas.find(x=>x.usa===usa).destino,s.g.players[0].spot)
 }
})
test('Proteções tocam quando recebem o dano, e o golpe de quem feriu aparece sem elas',()=>{
 for(const [nome,usa,damage,horror] of [['Colete à Prova de Balas','colete',2,0],['Amuleto do Símbolo Ancestral','amuleto',0,2],['Amuleto de Fé','fe',0,1],['Analgésicos','analgesicos',1,0],['Coragem Líquida','coragem',0,1]]){
  const gat=criarGatilhos();const g=play(add(game(),nome),'injury',{damage,horror});monster(g)
  assert.equal(g.question.type,'harm')
  const h=structuredClone(g),s=step(gat,g,'answer',{nonce:g.question.nonce,rows:[{id:id(g,nome),damage,horror}]})
  assert.equal(s.cenas[0]?.usa,usa);assert.equal(s.cenas[0].evita,Number(usa==='colete'||usa==='amuleto'))
  assert.deepEqual(nomes(step(criarGatilhos(),h,'answer',{nonce:h.question.nonce,rows:[]}).cenas).filter(x=>x===usa),[])
 }
})
test('Estátua Grotesca e Roupas Chiques',()=>{
 const gat=criarGatilhos();let g=add(game(),'Estátua Grotesca');for(const c of g.table)if(c.engaged===0)c.engaged=null
 g.players[0].stats.Pistas=2;g=play(g,'guided',{name:'Analisar'});dados(g,[6]);g=play(g,'resolve')
 let s=step(gat,g,'activate',{id:id(g,'Estátua Grotesca')});assert.equal(s.cenas[0]?.usa,'estatua')
 g=add(game(),'Roupas Chiques');g.players[0].stats.Dinheiro=9
 const item=view(g,0).table.find(c=>c.price&&c.zone==='Vitrine')
 s=step(gat,g,'card',{id:item.id,op:'buy',discount:id(g,'Roupas Chiques')})
 assert.equal(s.cenas[0]?.usa,'roupas');assert.equal(s.cenas[0].item.id,item.id);assert.equal(s.cenas[0].preco,Math.ceil(item.price/2))
})
test('Desfazer nunca repete uma cena',()=>{
 const g=add(game(),'Faca'),a=view(g,0),b=novoEstado(a,{patch:{...a,lastAction:{code:'undo',i:0,revision:a.revision}}})
 assert.deepEqual(criarGatilhos()(a,b,null,0),[])
})
// Itens de expansão: a carta da biblioteca vai direto para a mão.
const daBiblioteca=(g,tts)=>{for(const l of Object.values(g.piles)){const i=l.indexOf('tts-'+tts);if(i>=0)l.splice(i,1)}
 g.table.push({id:('ee'+tts).padEnd(20,'0'),key:'tts-'+tts,zone:'Mão',owner:0,side:'front',angle:0,damage:0,horror:0,received:true});return g}
test('Taco de Beisebol toca a tacada e só racha quando a carta sofre dano',()=>{
 for(const [rolados,racha] of [[[6,1],1],[[6,5],undefined]]){
  const gat=criarGatilhos();let g=daBiblioteca(game(),51400);const c=monster(g),taco=view(g,0).resources.find(r=>r.name==='Taco de Beisebol')
  let s=step(gat,g,'guided',{name:'Atacar',id:c.id,selected:[taco.id]});dados(s.g,rolados);s.g.liveRoll.one=false
  s=step(gat,s.g,'resolve');assert.equal(s.cenas[0]?.estilo,'taco');assert.equal(s.cenas[0].racha,racha)
 }
})
test('Enciclopédia, Pimenta-do-reino e Elixir de Cura tocam pela oportunidade',()=>{
 for(const [tts,usa] of [[51500,'enciclopedia'],[51600,'pimenta'],[51700,'elixir']]){
  const gat=criarGatilhos();let g=daBiblioteca(game(),tts);g.players[0].stats.Vida=2;monster(g).engaged=null
  const o=view(g,0).opportunities.find(o=>o.key.startsWith(tts+':'));assert.ok(o,usa)
  assert.equal(step(gat,g,'opportunity',{key:o.key,value:o.options[0][0],expected:g.revision}).cenas[0]?.usa,usa)
 }
})
// Os oito feitiços de expansão e a Faca Enfeitiçada.
const partida=()=>{let g=lobby('AZ');join(g,'Um');join(g,'Dois');g=play(g,'hero',{hero:'agnes-baker',choice:0});return play(g,'start',{expanded:true})}
const conjura=(gat,g,tts,o={},hits=2)=>{
 const r=view(g,0).resources.find(r=>r.tts===tts);let s=step(gat,g,'activate',{id:r.id,...o});const vistas=[...s.cenas]
 for(let n=0;n<4&&s.g.question&&!s.g.test;n++){s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,index:0});vistas.push(...s.cenas)}
 s.g.roll.hits=hits;s=step(gat,s.g,'resolve');return {g:s.g,cenas:[...vistas,...s.cenas]}
}
const noMapa=g=>g.table.find(c=>c.zone==='Mapa'&&cards[c.key]?.deck==='monstros')||g.table.find(c=>c.zone==='Mapa')
const cena=(l,usa)=>{const c=l.find(x=>x.usa===usa);assert.ok(c,usa+' faltou em '+nomes(l));return c}
test('Faca Enfeitiçada quebra a defesa',()=>{
 const gat=criarGatilhos(),g=daBiblioteca(partida(),88400),c=noMapa(g);c.spot=g.players[0].spot;c.engaged=0
 let s=step(gat,g,'guided',{name:'Atacar',id:c.id,selected:[view(g,0).resources.find(r=>r.tts===88400).id]});s.g.roll.hits=1
 assert.equal(cena(step(gat,s.g,'resolve').cenas,'ataca').estilo,'encantada')
})
test('Arruinar só toca quando o monstro cai',()=>{
 for(const [hits,caiu] of [[9,true],[0,false]]){
  const g=daBiblioteca(partida(),45400),c=noMapa(g);c.spot=g.players[0].spot
  const s=conjura(criarGatilhos(),g,45400,{target:c.id},hits);assert.equal(nomes(s.cenas).includes('arruinar'),caiu)
  if(caiu)assert.equal(cena(s.cenas,'arruinar').alvo.id,c.id)
 }
})
test('Banimento leva o monstro ao espaço instável',()=>{
 const g=daBiblioteca(partida(),88800),c=noMapa(g);c.spot=g.players[0].spot;const gat=criarGatilhos()
 let s=conjura(gat,g,88800,{target:c.id});if(s.g.question){const q=s.g.question;s=step(gat,s.g,'answer',{nonce:q.nonce,value:q.options.at(-1)[0]})}
 const d=cena(s.cenas,'banimento');assert.equal(d.destino,s.g.table.find(x=>x.id===c.id).spot);assert.notEqual(d.destino,c.spot)
})
test('Clarividência mostra cada carta uma vez, só para quem conjura',()=>{
 const gat=criarGatilhos(),outro=criarGatilhos(),g=daBiblioteca(partida(),37100);let s=conjura(gat,g,37100,{},2)
 assert.ok(!nomes(s.cenas).includes('clarividencia'));const vistas=[],deLonge=[]
 for(let n=0;n<4&&s.g.question;n++){const q=s.g.question,antes=s.g,o={nonce:q.nonce,value:n<2?q.options[0][0]:'done'};deLonge.push(...step(outro,antes,'answer',o,0,1).cenas);s=step(gat,antes,'answer',o);vistas.push(...s.cenas)}
 const l=vistas.filter(x=>x.usa==='clarividencia');assert.equal(l.length,2);assert.deepEqual(l.map(x=>x.curta),[false,true]);assert.ok(l[0].topo.id!==l[1].topo.id)
 assert.ok(!JSON.stringify(deLonge).includes('peek'))
})
test('Induzir Coragem protege quem ia sofrer',()=>{
 const gat=criarGatilhos();let s=step(gat,daBiblioteca(partida(),45600),'injury',{horror:2,damage:0,player:1});assert.equal(s.g.question.type,'courage')
 s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,accept:true})
 for(let n=0;n<3&&s.g.question;n++)s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,index:0})
 s.g.roll.hits=3;const d=cena(step(gat,s.g,'resolve').cenas,'induzir');assert.equal(d.outro,1);assert.equal(d.evita,2)
})
test('Atrair Monstro mostra o caminho que o monstro andou',()=>{
 const gat=criarGatilhos(),g=daBiblioteca(partida(),45500);g.phase=1
 const c=noMapa(g);for(const x of [...g.table])if(x!==c&&x.zone==='Mapa'&&x.spot)x.exhausted=true
 if(c.spot===g.players[0].spot)c.spot='Praça da Independência'
 let s=step(gat,g,'monsters');assert.equal(s.g.question?.type,'lure');const de=s.g.table.find(x=>x.id===c.id).spot
 s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,accept:true});for(let n=0;n<3&&s.g.question&&!s.g.test;n++)s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,index:0})
 s.g.roll.hits=2;s=step(gat,s.g,'resolve');const d=cena(s.cenas,'atrair');assert.equal(d.alvo.spot,de);assert.notEqual(d.destino,de);assert.equal(d.destino,s.g.table.find(x=>x.id===c.id).spot)
})
test('A Fera Interior toca no ataque de cinco dados',()=>{
 const gat=criarGatilhos(),g=daBiblioteca(partida(),88700),c=noMapa(g);c.spot=g.players[0].spot;let s=conjura(gat,g,88700,{target:c.id},1)
 assert.equal(s.g.roll.dice.length,5);assert.ok(!nomes(s.cenas).includes('fera'));s.g.roll.hits=1
 const d=cena(step(gat,s.g,'resolve').cenas,'fera');assert.equal(d.valores.length,5);assert.equal(d.dano,1)
})
test('Projeção Astral leva só o espírito',()=>{
 const g=daBiblioteca(partida(),60000),place=noMapa(g).spot,s=conjura(criarGatilhos(),g,60000,{place});assert.equal(cena(s.cenas,'projecao').destino,place);assert.equal(s.g.astral.spot,place)
})
test('Intuição de Caçador marca o monstro e volta para quem o derrota',()=>{
 const gat=criarGatilhos(),g=daBiblioteca(partida(),60100),c=noMapa(g);let s=conjura(gat,g,60100,{target:c.id},1);assert.equal(cena(s.cenas,'cacador').alvo.id,c.id)
 const h=s.g,e=h.table.find(x=>x.id===c.id);h.players[1].spot=e.spot;h.turn=1;h.players[1].stats.Pistas=1
 s=step(gat,h,'guided',{name:'Atacar',id:c.id},1,0);s.g.roll.hits=10;s=step(gat,s.g,'resolve',{},1,0)
 const d=cena(s.cenas,'presa');assert.equal(d.quem,1);assert.equal(d.pista,true);assert.equal(nomes(s.cenas).at(-1),'presa')
})
// A Zoey começa com a Arma Enfeitiçada e o começo do turno ainda aberto.
const daZoey=()=>{let g=lobby('test');join(g,'Yuri');join(g,'Ana');g=play(g,'hero',{hero:'zoey-samaras',choice:1});return play(g,'start')}
test('Arma Enfeitiçada mostra a arma escolhida e rerrola pela faca',()=>{
 const gat=criarGatilhos();let g=daZoey();for(let n=0;n<4&&g.question;n++)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options[0][0]})
 const c=monster(g),carta='base:Arma Enfeitiçada';let s=step(gat,g,'activate',{id:carta,resource:carta,selected:[],confirmRule:true})
 for(let n=0;n<2&&s.g.question?.type==='harm';n++)s=step(gat,s.g,'answer',{nonce:s.g.question.nonce,damage:s.g.question.damage||0,horror:s.g.question.horror||0,allocations:[],items:[]})
 dados(s.g,[6,6]);s=step(gat,s.g,'resolve');assert.equal(s.g.question.title,'Arma Enfeitiçada');assert.ok(!nomes(s.cenas).includes('enfeitica'))
 const q=s.g.question,o=q.options.find(o=>/Yuri · Faca de Chefe de Cozinha$/.test(o[1]));s=step(gat,s.g,'answer',{nonce:q.nonce,value:o[0]})
 const e=cena(s.cenas,'enfeitica');assert.equal(e.arma,'Faca de Chefe de Cozinha');assert.equal(e.naFaca,true);assert.equal(e.quem,0)
 s=step(gat,s.g,'guided',{name:'Atacar',id:c.id,selected:['base:Faca de Chefe de Cozinha'],confirmRule:true})
 const antes=[...s.g.roll.dice];s=step(gat,s.g,'reroll',{resource:'enchantment:0',indices:[1]});const d=cena(s.cenas,'encantoDados')
 assert.deepEqual(d.valores,antes);assert.deepEqual(d.quais,[1]);assert.deepEqual(d.novos,[s.g.roll.dice[1]])
})
// Conhecimento Obscuro soma 1 a um dado por perdição do espaço da Diana.
test('Conhecimento Obscuro mostra os dados escolhidos com os valores de antes',()=>{
 const gat=criarGatilhos();let g=lobby('test');join(g,'Yuri');g=play(g,'hero',{hero:'diana-stanley',choice:0});g=play(g,'start')
 for(let n=0;n<4&&g.question;n++)g=play(g,'answer',{nonce:g.question.nonce,value:g.question.options[0][0]})
 const spot=g.players[0].spot;g.tokens=g.tokens.filter(t=>t.spot!==spot);for(const id of ['x1','x2'])g.tokens.push({id,type:'Perdição',spot,angle:0})
 let s=step(gat,g,'guided',{name:'Defender',confirmRule:true});dados(s.g,[4,2,5,4])
 s=step(gat,s.g,'reroll',{resource:id(s.g,'Conhecimento Obscuro'),indices:[0,3]});const d=cena(s.cenas,'obscuro')
 assert.deepEqual(d.valores,[4,2,5,4]);assert.deepEqual(d.quais,[0,3]);assert.deepEqual(d.novos,[5,5]);assert.equal(d.espaco,spot)
})
