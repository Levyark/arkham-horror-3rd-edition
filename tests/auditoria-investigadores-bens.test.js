import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {catalog,lobby,join,apply,preview,view} from '../server/engine.js'

const installed=existsSync(new URL('../private/biblioteca/habilidades.json',import.meta.url))
const play=(g,a,m={},i=0)=>apply(g,i,{a,...m})
const answer=(g,value,i=g.question.seat)=>play(g,'answer',{nonce:g.question.nonce,value},i)
const ability=(g,key,value,i=0)=>{
 const op=view(g,i).opportunities.find(o=>o.key===key||o.key.startsWith(key+':'))
 assert.ok(op,'Oportunidade ausente: '+key)
 const chosen=value!==undefined?value:op.options[0][0]
 return play(g,'opportunity',{key:op.key,value:chosen,expected:g.revision},i)
}
function start(heroes,expanded=true){
 let g=lobby('AUD1')
 heroes.forEach((_,idx)=>{join(g,'J'+(idx+1))})
 heroes.forEach((h,idx)=>{
  const [hero,choice=0]=Array.isArray(h)?h:[h,0]
  g=play(g,'hero',{hero,choice},idx)
 })
 return play(g,'start',{expanded})
}
function equipCard(g,tts,deck,seat=0){
 const key='tts-'+tts
 const pile=g.piles[deck]
 if(pile){
  const idx=pile.indexOf(key)
  if(idx>=0)pile.splice(idx,1)
 }
 g.table.push({id:'card-'+tts+'-'+seat+'-'+g.table.length,key,zone:'Mão',owner:seat,spot:null,angle:0,damage:0,side:'front'})
 return g
}
function clearMap(g){
 g.table=g.table.filter(c=>c.zone!=='Mapa')
 return g
}

test('51500 Enciclopédia · +2 no próximo teste desta rodada (prévia sem consumo, consumo em 1 teste e expiração na virada)',{skip:!installed},()=>{
 let g=clearMap(start(['agnes-baker','calvin-wright']))
 g=equipCard(g,51500,'itens',0)
 // Usa Enciclopédia no investigador 1 (mesmo espaço)
 const op=view(g,0).opportunities.find(o=>o.key.startsWith('51500:'))
 assert.ok(op)
 const seat1Val=op.options.find(([,label])=>label.includes('J2'))[0]
 g=play(g,'opportunity',{key:op.key,value:seat1Val,expected:g.revision},0)
 assert.equal(g.players[1].study,2)
 // Prévia para assento 1 mostra Enciclopédia +2 sem consumir
 const p1=preview(g,1,{a:'roll',skill:'Observação',mod:0})
 assert.ok(p1.names.includes('Enciclopédia +2'))
 assert.equal(g.players[1].study,2)
 // Fase de Encontros na mesma rodada: 1º teste real do assento 1 recebe e consome Enciclopédia
 g.phase=2;g.turn=1
 g=play(g,'roll',{skill:'Observação',mod:0},1)
 assert.ok(view(g,1).bonuses.includes('Enciclopédia +2'))
 assert.equal(g.players[1].study,0)
 g=play(g,'endRoll',{},1)
 // 2º teste na mesma rodada não recebe mais Enciclopédia
 const p2=preview(g,1,{a:'roll',skill:'Observação',mod:0})
 assert.ok(!p2.names.includes('Enciclopédia +2'))
 // Uso em si mesmo e expiração ao virar a rodada sem testar
 g.phase=0;g.turn=0;g.players[0].used=[]
 const opSelf=view(g,0).opportunities.find(o=>o.key.startsWith('51500:'))
 const seat0Val=opSelf.options.find(([,label])=>label.includes('J1'))[0]
 g=play(g,'opportunity',{key:opSelf.key,value:seat0Val,expected:g.revision},0)
 assert.equal(g.players[0].study,2)
 // Virada para nova rodada limpa o bônus não utilizado
 g.phase=3
 g=play(g,'phase',{},0)
 assert.equal(g.phase,0)
 assert.equal(g.players[0].study,0)
 assert.equal(g.players[0].studyActive,0)
 const p3=preview(g,0,{a:'roll',skill:'Observação',mod:0})
 assert.ok(!p3.names.includes('Enciclopédia +2'))
})

test('993200 Luvas de Boxe rende $1 por face 4 (acumulável) sem quebrar cura de 711400 Esquadrão Acrobático',{skip:!installed},()=>{
 let g=start([['nathaniel-cho',1]])
 const monster=g.table.find(c=>c.zone==='Mapa')
 monster.spot=g.players[0].spot;monster.hpModifier=10
 const cashBefore=g.players[0].stats.Dinheiro
 g=play(g,'guided',{name:'Atacar',id:monster.id},0)
 g.roll.dice=[2,4,4,6,3];g.roll.hits=4
 g=play(g,'resolve',{},0)
 // 2 -> 1 dano, 6 -> 2 danos (total 3 danos); dois 4 -> +$2 sem abrir prompt de cura
 assert.equal(g.table.find(c=>c.id===monster.id).damage,3)
 assert.equal(g.players[0].stats.Dinheiro,cashBefore+2)
 assert.ok(!g.question)

 // Regressão: 711400 Esquadrão Acrobático (result:'boxing') continua curando vida ou sanidade quando Motivado
 let g2=clearMap(start(['agnes-baker']))
 g2.players[0].assets.push('Esquadrão Acrobático')
 g2.players[0].mood='Motivado'
 g2.players[0].stats.Vida=4
 g2=play(g2,'roll',{skill:'Observação',mod:0},0)
 g2.roll.dice=[5,5];g2.roll.hits=2
 g2=ability(g2,'711400',undefined,0)
 assert.equal(g2.question?.title,'Esquadrão Acrobático')
 g2=answer(g2,'life',0)
 assert.equal(g2.players[0].stats.Vida,5)
})

test('Tommy Muldoon · Escudo do Mal intercepta sem disparar ao_desengajar/709900 no alvo e valida espaço',{skip:!installed},()=>{
 // 954600 Executor da Loja tem ao_desengajar: sofrer_horror; 709900 Canivete reage ao desengajar
 let g=clearMap(start(['agnes-baker','tommy-muldoon']))
 g.players[0].assets.push('Canivete')
 const sanBefore=g.players[0].stats.Sanidade
 // Coloca Executor da Loja (reserve-954600, presa maior Conhecimento -> engaja Agnes assento 0) na Estação Ferroviária
 g=play(g,'reserve',{name:'Executor da Loja',spot:'Estação Ferroviária'},0)
 // Escudo do Mal pergunta diretamente a Tommy (assento 1)
 assert.equal(g.question?.seat,1)
 assert.match(g.question.title,/Escudo do Mal/)
 g=answer(g,'yes',1)
 // Monstro agora está engajado com Tommy; assento 0 NÃO sofreu ao_desengajar nem 709900
 const c=g.table.find(x=>x.zone==='Mapa')
 assert.equal(c.engaged,1)
 assert.equal(g.players[0].stats.Sanidade,sanBefore)
 assert.ok(!g.question)
 assert.equal(c.interceptedFrom,undefined)

 // Guarda de espaço: se o monstro mudou de espaço antes da resposta, interceptação não engaja à distância
 let g2=clearMap(start(['agnes-baker','tommy-muldoon']))
 g2=play(g2,'reserve',{name:'Executor da Loja',spot:'Estação Ferroviária'},0)
 assert.equal(g2.question?.seat,1)
 const c2=g2.table.find(x=>x.zone==='Mapa')
 c2.spot='Lanchonete da Velma'
 g2=answer(g2,'yes',1)
 assert.equal(g2.table.find(x=>x.id===c2.id).engaged,0)
})

test('Molly Maxwell · ignora itens emprestados e Luvas de Boxe, valida custo e sobrevive a recarga JSON',{skip:!installed},()=>{
 let g=clearMap(start(['bob-jenkins',['dexter-drake-re',0]]))
 // Assento 1 (Dexter RE) só tem Molly Maxwell + Luvas de Boxe (993200) + empréstimo de Bob
 g.players[1].assets=['Molly Maxwell','Luvas de Boxe']
 const bobItem=view(g,0).resources.find(r=>r.type==='Item')
 assert.ok(bobItem)
 g.loans=[{from:0,to:1,item:bobItem.id,round:g.round,used:false}]
 // No início do turno do assento 1, só há item emprestado e Luvas de Boxe -> Molly não oferece custo inválido
 g=play(g,'next',{},0)
 assert.equal(g.turn,1)
 assert.ok(!g.question)

 // Com um item próprio descartável (51500), Molly oferece apenas o item próprio, mantém sigilo e sobrevive à recarga
 g=equipCard(g,51500,'itens',1)
 g.phase=3;g.turn=1;g.leader=1
 g=play(g,'phase',{},0) // vira rodada -> turno do assento 1
 assert.equal(g.question?.seat,1)
 assert.match(g.question.title,/Molly Maxwell/)
 assert.ok(g.question.options.every(([v])=>!String(v).startsWith('loan:')&&!String(v).includes('Luvas de Boxe')))
 assert.equal(view(g,0).question.type,'waiting')
 const ownId=g.question.options.find(([v])=>v!=='')[0]
 g=answer(g,ownId,1)
 // Simula recarga completa (serialização JSON) antes da escolha do feitiço revelado
 g=JSON.parse(JSON.stringify(g))
 assert.equal(g.question?.seat,1)
 assert.equal(g.question.options.length,2)
 const pickSpell=g.question.options[0][0]
 g=answer(g,pickSpell,1)
 assert.ok(g.table.some(c=>c.id===pickSpell&&c.zone==='Mão'&&c.owner===1))
})

test('Calvin Wright · Amigo de Verdade funciona em qualquer espaço, respeita praga e dispara derrota letal',{skip:!installed},()=>{
 let g=clearMap(start(['calvin-wright','agnes-baker']))
 g.players[1].spot='Lanchonete da Velma'
 g.players[0].stats.Vida=4
 g.players[1].stats.Vida=4
 // Em rumor de praga, max Vida de Agnes cai 1 (6 -> 5)
 g.rumor={id:'r-plague',name:'Praga',kind:'plague',count:0}
 // Tentar curar +2 em Agnes (4 -> 6) excede limite da praga (5)
 assert.throws(()=>play(g,'exchange',{player:1,damage:2,horror:0},0))
 // Transferir +1 dano de Agnes para Calvin (Agnes 4 -> 5, Calvin 4 -> 3) funciona à distância
 g=play(g,'exchange',{player:1,damage:1,horror:0},0)
 assert.equal(g.players[0].stats.Vida,3)
 assert.equal(g.players[1].stats.Vida,5)
 // Transferência letal para Calvin (Vida 3 -> 0) dispara derrota e +1 perdição no cenário
 g.rumor=null
 g.players[0].used=[]
 g.players[1].stats.Vida=2
 const doomBefore=g.track.Perdição
 g=play(g,'exchange',{player:1,damage:3,horror:0},0)
 assert.equal(g.players[0].defeated,true)
 assert.equal(g.track.Perdição,doomBefore+1)
})

test('Agnes Baker · Sangue é Poder só concede +2 se pagar espólio ou sofrer dano real (cost > 0)',{skip:!installed},()=>{
 let g=start(['agnes-baker'])
 const monster=g.table.find(c=>c.zone==='Mapa')
 monster.spot=g.players[0].spot;monster.engaged=0
 const spell=view(g,0).resources.find(r=>r.type==='Feitiço'&&r.cost>0)
 assert.ok(spell)
 // Com espólio >= cost, blood:true não causa dano mas loot > 0 concede +2 legitimamente
 g.players[0].stats.Espólios=spell.cost
 const pLoot=preview(g,0,{a:'activate',id:spell.id,target:monster.id,loot:spell.cost,blood:true})
 // Sem espólio e com blood:true (cost > 0), ganha +2 pagando vida
 g.players[0].stats.Espólios=0
 const pBlood=preview(g,0,{a:'activate',id:spell.id,target:monster.id,loot:0,blood:true})
 // Sem espólio e sem blood (paga horror), NÃO ganha +2
 const pHorror=preview(g,0,{a:'activate',id:spell.id,target:monster.id,loot:0,blood:false})
 assert.equal(pBlood.count,pHorror.count+2)
 assert.equal(pLoot.count,pHorror.count+2)
 // Execução real com blood:true aplica perda de Vida (damage=cost, horror=0) e NÃO de horror
 g=play(g,'activate',{id:spell.id,target:monster.id,loot:0,blood:true},0)
 assert.equal(g.players[0].stats.Vida,catalog.people['agnes-baker'].health-spell.cost)
 assert.equal(g.players[0].stats.Sanidade,catalog.people['agnes-baker'].sanity)
})

test('Patrice Hathaway · Pelos Olhos do Observador excede limite de foco e Violino isola vizinhança',{skip:!installed},()=>{
 let g=clearMap(start(['patrice-hathaway','agnes-baker','calvin-wright']))
 // Patrice e Agnes na Estação (Zona Norte); Calvin na Lanchonete da Velma (outra vizinhança)
 g.players[2].spot='Lanchonete da Velma'
 g.players[0].focus=['Conhecimento','Observação'] // já no limite 2
 // Coloca anomalia na Zona Norte e adiciona perdição lá -> desvia para ficha do cenário -> dispara Pelos Olhos do Observador
 g.tokens.push({id:'anom-norte',type:'Anomalia',spot:'zona_norte',angle:0})
 g=play(g,'token',{type:'Perdição',spot:'Estação Ferroviária'},0)
 assert.equal(g.question?.seat,0)
 assert.match(g.question.title,/Pelos Olhos do Observador/)
 // Pode adicionar 3ª concentração acima do limite 2
 g=answer(g,'Influência',0)
 assert.equal(g.players[0].focus.length,3)
 // Violino de Patrice ao coletar recursos oferece foco apenas à vizinhança (0 e 1), não ao assento 2
 g=play(g,'action',{name:'Coletar recursos'},0)
 assert.equal(g.question?.title,'Violino de Patrice')
 g=answer(g,'Força',0)
 // Como Patrice já tem 3 focos (acima do limite 2), Violino exige substituir um foco existente (ou passar)
 assert.equal(g.question?.seat,0)
 assert.ok(g.question.options.some(([v])=>v.startsWith('Força|')))
 g=answer(g,'',0) // Patrice passa para preservar seus 3 focos
 assert.equal(g.question?.seat,1)
 g=answer(g,'Força',1)
 assert.ok(!g.question)
 assert.ok(g.players[1].focus.includes('Força'))
 assert.ok(!g.players[2].focus.includes('Força'))
})

test('Charlie Kane · Força-Tarefa + Cobrando Favores e Liderança ao perder aliado',{skip:!installed},()=>{
 // Escolha 1 = Cobrando Favores
 let g=clearMap(start([['charlie-kane',1]]))
 assert.equal(g.test?.favors,true)
 g.roll.dice=[5,5,5];g.roll.hits=3
 g=play(g,'resolve',{},0)
 assert.equal(g.players[0].counters['Cobrando Favores'],3)
 // Sem aliados, focusLimit = 0 e Força-Tarefa custa $2 + 0 = $2
 assert.equal(view(g,0).focusLimit,0)
 const cashBefore=g.players[0].stats.Dinheiro
 const recruit=view(g,0).talents.find(t=>t.op==='recruit')
 assert.ok(recruit)
 g=play(g,'activate',{id:recruit.id},0)
 assert.equal(g.players[0].counters['Cobrando Favores'],1)
 assert.equal(g.players[0].stats.Dinheiro,cashBefore)
 assert.equal(view(g,0).focusLimit,1)
 // Descartar um aliado por horror dispara Liderança (1 horror direto em Charlie)
 const ally=view(g,0).resources.find(r=>r.type==='Aliado')
 assert.ok(ally)
 const sanBefore=g.players[0].stats.Sanidade
 g=play(g,'injury',{damage:0,horror:ally.san,source:'Teste'},0)
 if(g.question?.type==='harm'){
  g=play(g,'answer',{nonce:g.question.nonce,rows:[{id:ally.id,damage:0,horror:ally.san}]},0)
 }
 assert.equal(g.players[0].stats.Sanidade,sanBefore-1)
})

test('Delilah O’Rourke 36900 · a “Aliada” impressa conta como aliado para Charlie Kane',{skip:!installed},()=>{
 let g=clearMap(start([['charlie-kane',1]]))
 g.roll.dice=[5,5,5];g.roll.hits=3
 g=play(g,'resolve',{},0)
 g.piles.aliados=['tts-36900',...g.piles.aliados.filter(k=>k!=='tts-36900')]
 g=play(g,'activate',{id:view(g,0).talents.find(t=>t.op==='recruit').id},0)
 const delilah=view(g,0).resources.find(r=>r.name.startsWith('Delilah'))
 assert.equal(delilah?.type,'Aliado')
 assert.equal(view(g,0).focusLimit,1)
 const before=g.players[0].stats.Sanidade
 g=play(g,'injury',{damage:0,horror:delilah.san,source:'Teste'},0)
 assert.equal(g.question?.type,'harm')
 g=play(g,'answer',{nonce:g.question.nonce,rows:[{id:delilah.id,damage:0,horror:delilah.san}]},0)
 assert.ok(!view(g,0).resources.some(r=>r.name.startsWith('Delilah')))
 assert.equal(g.players[0].stats.Sanidade,before-1)
})

test('Stella Clark · A Trabalho, Rota de Entregas, Faça Chuva ou Faça Sol e Atraída pelas Brumas',{skip:!installed},()=>{
 let g=clearMap(start(['stella-clark']))
 // A Trabalho no 1º turno permite mover para qualquer espaço aberto
 assert.equal(g.question?.title,'A Trabalho')
 g=answer(g,'Lanchonete da Velma',0)
 assert.equal(g.players[0].spot,'Lanchonete da Velma')
 // Rota de Entregas dispara ao percorrer 3 espaços (paga $1 pelo 3º passo)
 g.players[0].stats.Dinheiro=3
 const far=view(g,0).moves.find(m=>m.path.length===3)
 assert.ok(far)
 g=play(g,'guided',{name:'Mover',spot:far.spot,confirmRule:true,expected:g.revision},0)
 assert.equal(g.question?.title,'Rota de Entregas')
 g=answer(g,'Determinação',0)
 assert.ok(g.players[0].focus.includes('Determinação'))
 // Faça Chuva ou Faça Sol só aparece em falha e descarta Determinação para +1 sucesso (1x/turno)
 g=play(g,'roll',{skill:'Observação',mod:0},0)
 g.roll.dice=[1,2,3];g.roll.hits=0
 const rain=view(g,0).resources.find(r=>r.op==='rain')
 assert.ok(rain?.available)
 g=play(g,'activate',{id:rain.id},0)
 assert.equal(g.roll.hits,1)
 assert.ok(!g.players[0].focus.includes('Determinação'))
 g=play(g,'endRoll',{},0)
 // Atraída pelas Brumas (escolha 1 de Stella) pausa antes de comprar ficha do Mito
 let g2=clearMap(start([['stella-clark',1]]))
 g2=answer(g2,'Lanchonete da Velma',0)
 g2.phase=3;g2.turn=0
 const sanBefore=g2.players[0].stats.Sanidade
 g2=play(g2,'myth',{},0)
 assert.match(g2.question.title,/Atraída pelas Brumas/)
 g2=answer(g2,'replace',0)
 assert.equal(g2.players[0].stats.Sanidade,sanBefore-1)
 assert.equal(g2.players[0].myth,1)
 assert.ok(g2.tokens.some(t=>t.type==='Perdição'&&t.spot===g2.players[0].spot))
})

test('Andarilho · bloqueado se engajado, 1x por rodada e aplica −1 dado sem mover o peão',{skip:!installed},()=>{
 let g=clearMap(start(['agnes-baker']))
 g.players[0].assets.push('Andarilho')
 g.phase=2;g.turn=0
 // Disponível em espaços adjacentes abertos
 const adj=view(g,0).walk
 assert.ok(adj.length>0)
 const origin=g.players[0].spot
 // Bloqueado quando engajado
 const blockerIdx=g.piles.monstros.findLastIndex(k=>k!=='observador'&&!String(k).includes('a0d7d1'))
 const blockerKey=g.piles.monstros.splice(blockerIdx>=0?blockerIdx:g.piles.monstros.length-1,1)[0]
 g.table.push({id:'m-eng',key:blockerKey,zone:'Mapa',owner:null,spot:origin,angle:0,damage:0,side:'front',engaged:0})
 assert.deepEqual(view(g,0).walk,[])
 g=clearMap(g)
 // Usa Andarilho em espaço adjacente
 const targetSpot=adj.find(s=>catalog.spots[s][2]!=='ruas')||adj[0]
 g=play(g,'encounter',{spot:targetSpot,hand:true},0)
 assert.equal(g.players[0].spot,origin)
 const p=preview(g,0,{a:'roll',skill:'Observação',mod:0})
 assert.ok(p.names.some(n=>n.includes('Andarilho')))
 // Não permite segundo uso na mesma rodada
 g.players[0].encounter=false
 assert.deepEqual(view(g,0).walk,[])
})

test('Wendy Adams · RE (712800) possui papel Sobrevivente e verso RE corrigido no catálogo e biblioteca',{skip:!installed},()=>{
 assert.deepEqual(catalog.people['wendy-adams-re'].roles,['Sobrevivente'])
 const bib=JSON.parse(readFileSync(new URL('../private/biblioteca/biblioteca.json',import.meta.url),'utf8'))
 const wendy=bib.cards['712800']
 assert.ok(wendy)
 assert.match(wendy.sides.Back.text,/Prevenida/)
 assert.match(wendy.sides.Back.text,/Amuleto de Proteção/)
 assert.match(wendy.sides.Back.text,/Discreta/)
 assert.match(wendy.sides.Back.text,/Sobrevivente/i)
 assert.match(wendy.sides.Back.image,/B388431F31658A0329319F6695DE71F023C60BB1/)
})

test('Correções PT-BR (Modificacoes_cartas_PT.md) · textos, tipos, valores e mecânicas de Discreta e Cruzado',{skip:!installed},()=>{
 // Valores e tipos corrigidos
 assert.equal(catalog.people['rex-murphy-re'].money,2)
 assert.equal(catalog.people['wendy-adams'].skills['Determinação'],3)
 assert.equal(catalog.assets['Cobrando Favores'].traits,'Ganha-Pão')
 assert.equal(catalog.assets['O Observador'].type,'Monstro')
 assert.equal(catalog.assets['O Observador'].traits,'Presença Profana')

 // Ausência das grafias antigas em catalog.json, biblioteca.json, habilidades.json e arkham.sqlite
 const badPhrases=[
  'obsctáculos','tudo mundou.','transcedental','aterrisagem','certo?.',
  'MIHN','traduzí-los','estava era ansioso','em meio a carga',
  'Práticas Proibídas','ciência de sua escola','no momento que eles saíram',
  'o mesmo destino de Sr. Thomas','pode fazer foi temer',
  'dados que indicavam o universo estava','podiam ser reais, porque as preces',
  'por rodada, você escolher um espaço',
  'não-épico e/ou não-caçador','permitir que outro jogador realize',
  'Receba 1$.','Negociador e nem trocá-lo','volta para caixa do jogo',
  'dano e um horror direto','para realizar uma ação de ataque contra o mesmo monstro','Essa ação pode ser feita em qualquer fase'
 ]
 const catRaw=readFileSync(new URL('../private/catalog.json',import.meta.url),'utf8')
 const bibRaw=readFileSync(new URL('../private/biblioteca/biblioteca.json',import.meta.url),'utf8')
 const habRaw=readFileSync(new URL('../private/biblioteca/habilidades.json',import.meta.url),'utf8')
 const bibObj=JSON.parse(bibRaw)
 assert.equal(bibObj.cards['706200'].verifiedHeader.typeLine,'Talento — Ganha-Pão')
 assert.ok(!JSON.stringify(bibObj.cards['706200']).includes('Talento — Estoque'))
 for(const p of badPhrases){
  assert.ok(!catRaw.includes(p),`catalog.json ainda contém: ${p}`)
  assert.ok(!bibRaw.includes(p),`biblioteca.json ainda contém: ${p}`)
  assert.ok(!habRaw.includes(p),`habilidades.json ainda contém: ${p}`)
 }
 // "Mihn" só pode aparecer em nomes de arquivo .jpg em "source"
 assert.ok(!/\bMihn\b(?!\s+Thi\s+Phan\b[^"]*\.jpg)/.test(catRaw),'catalog.json ainda contém Mihn fora de source')
 assert.ok(!/\bMihn\b(?!\s+Thi\s+Phan\b[^"]*\.jpg)/.test(bibRaw),'biblioteca.json ainda contém Mihn fora de source')
 const adb=new DatabaseSync(new URL('../private/biblioteca/arkham.sqlite',import.meta.url),{readOnly:true})
 try{
  const sides=adb.prepare('SELECT text FROM sides WHERE tts IN (705500,705900,711600,708400,712000,702900,703300,706300,706700,712400,707200,709600,704600,712800,711200,708000,992600,704700,705300,703900,708600,706200,713100,707100,702300,993200,992700,993300)').all().map(r=>r.text).join('\n')
  for(const p of badPhrases)assert.ok(!sides.includes(p),`arkham.sqlite sides ainda contém: ${p}`)
 }finally{adb.close()}

 // Discreta: não-épico E não-caçador -> não-caçador (954500/955100) fica elusivo; caçador (952300) NÃO fica!
 let g=clearMap(start(['wendy-adams-re','agnes-baker']))
 g.players[0].assets=['Discreta']
 const spot=g.players[0].spot
 g.players[1].spot=spot
 // Adicionar um monstro caçador (952300 Tíndalos Alfa) e um espreitador não-épico não-elusivo (952900 Sumo Sacerdote)
 const baseCards=JSON.parse(readFileSync(new URL('../private/game.json',import.meta.url),'utf8')).cards
 const hunterKey=Object.keys(baseCards).find(k=>baseCards[k].tts===952300)
 const stalkerKey=Object.keys(baseCards).find(k=>baseCards[k].tts===952900)
 assert.ok(hunterKey&&stalkerKey)
 // Move para o espaço com um caçador preparado -> DEVE bloquear movimento ou engajar
 const adj=catalog.adjacent[spot][0]
 g.table.push({id:'m-stalker',key:stalkerKey,zone:'Mapa',owner:null,spot:adj,angle:0,damage:0,side:'back'})
 g.table.push({id:'m-hunter',key:hunterKey,zone:'Mapa',owner:null,spot:adj,angle:0,damage:0,side:'back'})
 g=play(g,'move',{id:'player',spot:adj,player:0,confirmRule:true,expected:g.revision},0)
 const st=g.table.find(c=>c.id==='m-stalker')
 const hu=g.table.find(c=>c.id==='m-hunter')
 assert.equal(st.engaged??null,null,'Discreta deve impedir engajamento de monstro não-épico e não-caçador')
 assert.ok(hu.engaged===0||g.question?.type==='pick','Discreta NÃO deve impedir engajamento de monstro caçador')

 // Cruzado: 1 dano DIRETO + 1 horror DIRETO (aliado não absorve dano)
 let gc=clearMap(start(['nathaniel-cho']))
 const cMon=gc.table.find(c=>c.zone==='Mapa')||{id:'m-cr',key:stalkerKey,zone:'Mapa',owner:null,spot:gc.players[0].spot,angle:0,damage:0,side:'back'}
 if(!gc.table.includes(cMon))gc.table.push(cMon)
 cMon.spot=gc.players[0].spot;cMon.engaged=0;gc.phase=1
 gc.steps=[{type:'harm',i:0,id:cMon.id,attack:true,damage:1,horror:0,source:'Monstro'}]
 gc=play(gc,'save')
 assert.match(gc.question.title,/Cruzado/)
 assert.match(gc.question.options[0][1],/dano direto e 1 horror direto/)
 const hpBefore=gc.players[0].stats.Vida,sanBefore=gc.players[0].stats.Sanidade
 gc=answer(gc,'hit')
 assert.equal(gc.players[0].stats.Vida,hpBefore-1)
 assert.equal(gc.players[0].stats.Sanidade,sanBefore-1)
 assert.equal(gc.test.name,'Atacar')
})
