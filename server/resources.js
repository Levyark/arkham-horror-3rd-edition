// Recorte do save 1.1 v8. As chaves são os nomes locais. As imagens e os
// textos integrais continuam no acervo privado.
import {printedStats} from './library.js'
import {modifier,stamp} from './effects.js'
import {districtOf,mapOf,parentNb,sameNeighborhood} from './scenario.js'
const rules=new Map()
function rule(names,hint,props={}){
 for(const name of names.split('|'))rules.set(name,{...rules.get(name),hint,...props})
}
const prices=[1,5,4,2,3,2,1,3,5,3,6,4,5,4,2,6,4,1,3,6,4,3,5,3,1,5,4,4]
const curiosity=[0,1,3,4,7,9,10,11,12,13,14,15,16,18,20,22,23,24,27]
// Atributos independentes na linha de tipo de cada face (Guia 420).
const common=[0,1,2,3,5,6,8,9,14,15,16,17,18,19,21,24,25,26,27]
const capacity={
 'Colete à Prova de Balas':[4,0],'Analgésicos':[2,0],'Casaco de Couro':[3,0],
 'Amuleto do Símbolo Ancestral':[2,4],'Coragem Líquida':[0,2],'Amuleto de Fé':[0,3],
 'Grace Bechman':[2,3],'Lewis Hayes':[1,4],'Gabriel Carillo':[2,1],'Delphinia Bell':[1,4],
 'Sachico Higa':[4,1],'Sachiko Higa':[4,1],'Jenica Capra':[2,3],'Henry Wan':[2,3],'Zora Larson':[2,2],
 'Leland Williams':[3,2],'Alice Luxley':[3,2],'Arthur Johnson':[3,3],'Tetsuo Mori':[4,1],
 'Daniel Chesterfield':[3,1],'Lita Chantler':[3,3],'Uísque Contrabandeado':[0,3],
 'Cão de Rua':[3,1],'Ezra Graves':[3,2],'Gato de Rua':[1,2],'Cão de Caça':[2,2],
 'Gato Preto':[1,3],'Homúnculo de Madeira':[3,0],'Dayana Esperence':[2,3]
}
const allies=['Daniel Chesterfield','Lita Chantler','Cão de Rua','Ezra Graves','Gato de Rua','Cão de Caça','Gato Preto','Dayana Esperence']
const talents=['Benção Sombria','Coveiro','Artista','Policial de Arkham','Membro do Clube Clover','Olhar de Innsmouth','Atendente na Lanchonete','Estivador','Acesso aos Livros Raros','Bico como Repórter']
export const SUPPORTED_VARIANT_TYPES=new Set(['Item','Feitiço','Aliado','Talento','Condição'])
export const SUPPORTED_VARIANT_WHEN=new Set(['dice','action','attack','evade','turn','before','harm','shop','replacement','collect','clue','cast','horror','analysed','kill','human','moved','focusSpent','opening','interrupt','combat','assist','reckoning'])
export const SUPPORTED_VARIANT_DURING=new Set(['Atacar','Evadir','Analisar','Defender','Feitiço'])
export const SUPPORTED_VARIANT_OPS=new Set([
 'plus','one','many','all','localDoom','district','doomPlus','districtPlus','pay','team','cat','blast','rain','shirt','extraDie','reckless','carson','nearby','watcher','dream','mateo','portrait','voice','pact','isabelle','grit','smoke',
 'life','mind','delphinia','serum','ezra','bag','job','whisky','club','repeat','amulet','flee','net','camera','ward','cuffs','focus','restore','analyse','statue','car','research','prepared',
 'bind','wither','assist','gold','boost','travel','shield','holdDarkness','portal','heal','mist','storm','ruin','banish','scry','hunt','lure','courage','beast','flash','enchant','liturgy','astral','tempest','summon'
])
export function validateVariantDef(def,check){
 const assertValid=(ok,msg)=>{
  if(check)return check(ok,msg,'unsupported_rule')
  if(!ok){const e=new Error(msg);e.reasonCode='unsupported_rule';throw e}
 }
 assertValid(def&&typeof def==='object'&&!Array.isArray(def),'Definição variante inválida.')
 assertValid(typeof def.name==='string'&&def.name.trim().length>0&&def.name.length<=80,'Nome da carta variante inválido.')
 assertValid(SUPPORTED_VARIANT_TYPES.has(def.type),'Tipo de carta variante não suportado: '+def.type)
 assertValid(def.hands==null||(Number.isInteger(def.hands)&&def.hands>=0&&def.hands<=2),'Mãos inválidas na carta variante.')
 assertValid(def.hp==null||(Number.isInteger(def.hp)&&def.hp>=0&&def.hp<=20),'Vida inválida na carta variante.')
 assertValid(def.san==null||(Number.isInteger(def.san)&&def.san>=0&&def.san<=20),'Sanidade inválida na carta variante.')
 assertValid(def.cost==null||(Number.isInteger(def.cost)&&def.cost>=0&&def.cost<=10),'Custo inválido na carta variante.')
 assertValid(def.bonus==null||(Number.isInteger(def.bonus)&&def.bonus>=-10&&def.bonus<=10)||['clues','human','knife','water','loot'].includes(def.bonus),'Bônus não suportado na carta variante.')
 if(def.during!=null){
  assertValid(typeof def.during==='string'&&def.during.split('|').every(d=>SUPPORTED_VARIANT_DURING.has(d)),'Contexto não suportado na carta variante: '+def.during)
 }
 assertValid(def.when==null||SUPPORTED_VARIANT_WHEN.has(def.when),'Janela não suportada na carta variante: '+def.when)
 assertValid(def.op==null||SUPPORTED_VARIANT_OPS.has(def.op),'Operação não suportada na carta variante: '+def.op)
 assertValid(def.period==null||['turn','round','phase'].includes(def.period),'Período não suportado na carta variante.')
 const clean={
  name:def.name.trim(),
  type:def.type,
  hp:def.hp||0,
  san:def.san||0,
  hands:def.hands||0,
  hint:typeof def.hint==='string'?def.hint.slice(0,300):'',
  variant:true,
 }
 if(def.definitionId!=null)clean.definitionId=String(def.definitionId)
 if(def.bonus!==undefined)clean.bonus=def.bonus
 if(def.during!=null)clean.during=def.during
 if(def.when!=null)clean.when=def.when
 if(def.op!=null)clean.op=def.op
 if(def.cost!=null)clean.cost=def.cost
 if(def.once!==undefined)clean.once=!!def.once
 if(def.period!=null)clean.period=def.period
 if(def.weapon!==undefined)clean.weapon=!!def.weapon
 if(def.labels&&typeof def.labels==='object')clean.labels={...def.labels}
 return clean
}
const dice=(names,op,hint,extra={})=>rule(names,hint,{op,when:'dice',once:true,...extra})
rule('Arpão','Ataque com +3 de Força. Antes de atacar, pode puxar um monstro adjacente.',{hands:1,bonus:3,during:'Atacar'})
rule('Luvas de Boxe','Cada 2 causa 1 dano, cada 4 rende $1 e cada 6 causa 2 danos.',{hands:2,bonus:2,during:'Atacar'})
rule('Jab','+2 contra humanos. Ao evadir, pode usar Força.',{bonus:'human',during:'Atacar'})
rule('Taco de Beisebol','+3 de Força. Sofre 1 dano se rolar 1.',{bonus:3,during:'Atacar'})
rule('Martelo Ciclópico','+4 de Força ao atacar.',{bonus:4,during:'Atacar'})
rule('Mágica Verdadeira','+3 de Conhecimento ao lançar feitiços. Cada 6 vale dois sucessos.',{bonus:3,during:'Feitiço'})
rule('Diário de Eben Hall|Coroa Dourada','+2 de Conhecimento ao lançar feitiços.',{bonus:2,during:'Feitiço'})
rule('Miles Crown','Limite de concentração +1 e uma concentração a mais por proficiência.',{focus:1})
rule('Maeve Chapman','Ação para recuperar 1 de vida no seu espaço.',{when:'action',op:'life'})
dice('Novas .45 de Donohue','one','Ataque com +3. Uma vez por rodada, rerrole um dado.',{bonus:3,during:'Atacar'})
dice('Fonte Confiável','one','Rerrole um dado se houver pista na vizinhança.')
dice('Pedra de Proteção','many','Ao defender, gaste 1 espólio para rerrolar dados.',{during:'Defender'})
dice('Amuleto da Sorte','many','Remova um dado e rerrole quantos outros quiser.')
dice('Olive McBride','many','Rerrole dados e coloque uma perdição local após o teste.')
dice('Pedra Chthoniana','all','Rerrole um ou todos. Após o teste, coloque uma perdição aqui.')
dice('Quatro de Copas','many','Se estiver sozinho na vizinhança, rerrole dados.')
dice('Punhal Escurecido','many','Sofra 1 dano para rerrolar dados ao lançar feitiço.',{during:'Feitiço',once:false})
rule('Arruinar','Teste Conhecimento +1 para derrotar um monstro com vida restante até seus sucessos.',{when:'action',op:'ruin',cost:1})
rule('Banimento','Teste Conhecimento −1 para desengajar e mover um monstro ao espaço instável.',{when:'turn',op:'banish',cost:1,once:true})
rule('Clarividência','No começo do turno, veja o topo de um baralho de vizinhança por sucesso e descarte até uma carta que não seja evento.',{when:'opening',op:'scry',cost:1,period:'turn'})
rule('Intuição de Caçador','No começo do turno, associe o feitiço a um monstro. Quem derrotá-lo recebe a carta e analisa uma pista.',{when:'opening',op:'hunt',cost:1,period:'turn'})
rule('Atrair Monstro','Ao ativar um monstro preparado, teste para movê-lo dois espaços em sua direção.',{when:'interrupt',op:'lure',cost:1,once:true})
rule('Induzir Coragem','Evite um horror por sucesso, inclusive para outro investigador.',{when:'interrupt',op:'courage',cost:1,once:true})
rule('A Fera Interior','Ataque após testar Conhecimento. Se passar, use exatamente cinco dados no ataque.',{when:'attack',op:'beast',cost:1})
rule('Luz Ofuscante','Teste Conhecimento −1 ao atacar ou evadir. Um sucesso exaure e causa 1 dano antes da ação.',{when:'combat',op:'flash',cost:1})
rule('Arma Enfeitiçada','No começo do turno, associe este feitiço a uma arma. Ao atacar, rerrole um dado ou todos.',{when:'opening',op:'enchant',period:'turn',cost:1})
dice('Coragem de Veterano','grit','+1 em Força e Determinação, −1 em Influência e Observação. Uma vez por teste, depois de rerrolar, rerrole mais um dado.',{once:false})
rule('Livro das Sombras','Ao lançar um feitiço, reserve uma mão para evitar o horror. Uma falha custa o dobro.',{hands:1,once:true})
rule('Liturgia Desconhecida','Coloque uma perdição no espaço escolhido e cure vida e sanidade de um investigador ali.',{when:'action',op:'liturgy',cost:1})
rule('Projeção Astral','Se passar, realize uma ação adicional em outro espaço, sem se deslocar.',{when:'action',op:'astral',cost:2})
rule('Faca Enfeitiçada','Pode usar +1 como modificador de ataque do monstro.',{during:'Atacar',bonus:'knife'})
rule('Água Benta','Trate modificadores de monstros não humanos como +1. Ao causar dano atacando, exaura o alvo não humano.',{during:'Atacar|Evadir',bonus:'water',hands:1})
dice('Cigarreira da Sorte','plus','Some 1 a um dado à escolha.')
dice('Pé de Coelho|Arthur Johnson','one','Rerrole um dado.')
dice('A Torre','all','Rerrole um dado ou todos.')
dice('Manual de Astronomia','localDoom','Rerrole até um dado por perdição aqui.',{hands:1})
dice('Chave Prateada','many','Rerrole dados de Conhecimento ou Observação.')
dice('Cão de Caça','district','Rerrole até um dado por pista na vizinhança.')
dice('Homúnculo de Madeira','all','No ataque, rerrole um dado ou todos.',{during:'Atacar'})
dice('Dayana Esperence','all','Ao lançar um feitiço, rerrole um dado ou todos.',{during:'Feitiço'})
dice('Daniel Chesterfield','pact','Rerrole dados e receba um pacto se necessário.')
dice('Busca por Isabelle','isabelle','Sofra um dano e um horror para rerrolar dados.')
dice('Gêmeas .45 da Jenny|Derringer .41','plus','No ataque, some 1 a um dado.',{during:'Atacar',once:false})
dice('Gato de Rua','cat','Descarte para obter dois sucessos na evasão.',{during:'Evadir',once:false})
rule('Andarilho','Uma vez por rodada, resolva o encontro adjacente com um dado a menos.',{once:true})
rule('Alice Luxley','Antes de rolar, acrescente um dado por pista sua ou na vizinhança.',{when:'before',once:true})
rule('Relógio de Bolso|Gabriel Carillo','Uma ação extra por turno.',{extra:1})
rule('Colete à Prova de Balas','Ao receber dois danos ou mais nesta carta, evite um.',{once:true,when:'harm'})
rule('Amuleto do Símbolo Ancestral','Ao receber dois horrores ou mais nesta carta, evite um.',{once:true,when:'harm'})
rule('Amuleto da Mamãe','Evite um dano ou um horror.',{once:true,when:'harm'})
rule('Patavinas','Descarte antes do ataque para esgotar os monstros engajados.',{when:'harm'})
rule('Amuleto de Fé','Ao receber horror nesta carta, recupere uma sanidade.')
rule('Analgésicos|Coragem Líquida','Distribua as perdas até o limite impresso.')
rule('Cão de Rua','Revida um dano se o monstro ferir você ou este aliado.')
rule('Lita Chantler','Um dano extra quando um investigador ferir um monstro neste espaço.')
rule('Manto Esfarrapado','Monstros não épicos ignoram você até serem atacados ou feridos.')
rule('Roupas Chiques|Henry Wan','Pague metade do preço de um item, arredondando para cima.',{once:true,when:'shop'})
rule('Leland Williams','Ao receber do baralho, ganhe uma curiosidade.')
rule('Gato Preto','Um sucesso extra se este aliado receber horror ao lançar um feitiço.')
rule('Dinamite','Descarte durante o ataque para causar cinco danos aos engajados.',{when:'dice',during:'Atacar',op:'blast'})
rule('Benção Sombria','Sucessos em 4–6. Role dois dados no Pacto Obscuro. Não pode ficar abençoado nem amaldiçoado.')
rule('Ás de Paus','Uma concentração permite rerrolar vários dados.')
rule('Senso de Moda Impecável','Uma concentração permite rerrolar vários dados. Receba $2 adicionais com Fundo Fiduciário.')
rule('Olhar de Innsmouth','Rerrolagem por horror sofrido. No acerto, gaste concentração ou sofra horror.')
rule('Policial de Arkham','Mais uma concentração e +1 Observação nos encontros.',{focus:1})
rule('A Lua|Sinergia','Aumente o limite de concentração em um.',{focus:1})
rule('Acesso aos Livros Raros','Após um encontro na Universidade do Miskatonic, descarte um tomo (ou se não possuir nenhum) para receber um tomo.')
rule('Tudo Faz Sentido','Some um a cada dado ao analisar.')
rule('Superar Todas as Adversidades','Permite duas concentrações por proficiência.')
rule('Mente Analítica','No limite de concentração, +1 dado de Conhecimento ou Observação.')
rule('Gabriel|Motocicleta','Três espaços grátis. A regra desta mesa permite até dois extras por $1 cada.',{transport:true})
rule('Souvenir Precioso','Ao receber uma pista, remova dois horrores desta carta.')
rule('Ás de Espadas','Ao gastar concentração para rerrolar, recupere uma sanidade.',{when:'focusSpent',op:'restore'})
rule('Bico como Repórter','+1 ao analisar e $2 por receber uma pista.')
rule('Busca pela Verdade|Foto Misteriosa','Ao ganhar uma pista, escolha uma proficiência.',{when:'clue',op:'focus'})
rule('Herança de Hiperbórea','Concentre-se após lançar um feitiço.',{when:'cast',op:'focus'})
rule('Sangue de Bruxa','Repita uma ação. Após gastar espólios, recupere um por rodada.',{when:'action',op:'repeat'})
rule('O Rei de Amarelo','Após sofrer horror, analise uma pista.',{when:'horror',op:'analyse',once:true})
rule('Estátua Grotesca','Após analisar, sofra um horror para analisar outra pista.',{when:'analysed',op:'statue'})
rule('Jenica Capra','Após derrotar um monstro no ataque, remova uma perdição aqui.',{when:'kill',op:'ward'})
rule('Tetsuo Mori','Após derrotar um monstro no ataque, analise uma pista.',{when:'kill',op:'analyse'})
rule('Algemas','Derrote um humano após dano ou desengajamento.',{when:'human',op:'cuffs',once:true})
rule('Caldeira Velha','Após mover, cause dois danos a esta carta e a um monstro engajado.',{when:'moved',op:'car'})
for(const [names,during,bonus,hands] of [
 ['Lupa|Bico como Repórter','Analisar',1,1],['Escritura do Oculto','Analisar',2,1],
 ['Casaco de Couro','Evadir',1,0],['Página Secreta','Defender',2,1],['Códice de Outro Mundo','Defender',3,2],
 ['Grace Bechman','Defender',2,0],['Astrolábio','Defender','clues',2],
 ['Lewis Hayes','Feitiço',2,0],['Pergaminho Místico','Feitiço',2,0],['Tomo Místico','Feitiço',3,1],
 ['Bengala de Mágico','Feitiço',2,1],['Faca da Grand-mère','Atacar|Feitiço',2,1],
 ['Thompson .45|Espingarda','Atacar',5,2],['Datilógrafa de Chicago|Becky','Atacar',4,2],
 ['Gêmeas .45 da Jenny','Atacar',3,2],['Revólver .38|Revólver de Trabalho','Atacar',2,1],
 ['Pistola Automática .45','Atacar',3,1],['Faca|Chave Inglesa','Atacar',1,1],['Sachico Higa|Sachiko Higa','Atacar',2,0],
 ['Derringer .41','Atacar',0,1]
]){
 for(const n of names.split('|'))rule(n,rules.get(n)?.hint||during+' · '+(bonus==='clues'?'um dado por pista':'+'+bonus+' dados'),{bonus,during,hands:n==='Bico como Repórter'?0:hands})
}
for(const [n,op,hint] of [
 ['Kit de Primeiros Socorros','life','Recupere uma vida de investigador ou aliado aqui.'],
 ['Contos de Fadas dos Irmãos Grimm','mind','Recupere uma sanidade de um investigador ou aliado aqui.'],
 ['Zora Larson','mind','Recupere uma sanidade de investigador ou aliado aqui.'],
 ['Delphinia Bell','delphinia','Gaste um espólio para se concentrar acima do limite.'],
 ['Soro Misterioso','serum','Descarte, recupere toda a vida e sanidade e concentre-se mesmo acima do limite.'],
 ['Ezra Graves','ezra','Pague dois espólios e um horror direto para receber um aliado.'],
 ['Bagagem Abandonada','bag','Teste Observação −1 para recolher os dois itens guardados.']
])rule(n,hint,{when:'action',op})
for(const [n,nb,skill] of [
 ['Coveiro','ribeira','Força'],['Artista','distrito_comercial','Influência'],['Estivador','distrito_comercial','Força'],
 ['Atendente na Lanchonete','zona_leste','Influência'],['Membro da Gangue O’Bannion','','Força']
])rule(n,'Após coletar, teste '+skill+' para ganhar $2.',{when:'collect',op:'job',nb,skill})
rule('Uísque Contrabandeado','Coloque um horror nesta carta para ganhar $2.',{when:'collect',op:'whisky',nb:'centro|distrito_comercial'})
rule('Membro do Clube Clover','No Centro, pague $2 e ganhe o resultado de um dado.',{when:'collect',op:'club',nb:'centro'})
for(const [n,op,cost,hands,hint,when='action'] of [
 ['Aprisionar','bind',1,0,'Teste Conhecimento com a evasão do alvo para esgotá-lo.'],
 ['Secagem','wither',1,0,'Conhecimento −1 contra monstro aqui ou adjacente.'],
 ['Intervenção','assist',2,2,'Some sucessos de Conhecimento −1 ao teste de outro investigador.','assist'],
 ['Processo Alquímico','gold',1,0,'Ganhe $1 por sucesso de Conhecimento.'],
 ['Perda de Vigor','boost',1,1,'Some sucessos de Conhecimento −1 ao ataque.','attack'],
 ['Viagem Astral','travel',1,1,'Mova dois espaços mais um por sucesso.'],
 ['Proteção de Pele|Proteção da Pele','shield',1,1,'Previna dano com um teste de Conhecimento.','harm'],
 ['Manter a Escuridão Afastada','holdDarkness',1,1,'Antes de um Acerto de Contas, teste Conhecimento −1 para impedir o efeito até o fim desta fase do Mito.','reckoning'],
 ['Encontrar Portal','portal',2,0,'Se passar, escolha um espaço com perdição.'],
 ['Palavras de Cura','heal',1,2,'Conhecimento −1 para curar neste espaço.'],
 ["Névoas de R'lyeh|Névoas de R’lyeh",'mist',1,0,'Use Conhecimento ao evadir.','evade'],
 ['Tempestade de Espíritos','storm',1,0,'Use Conhecimento ao atacar.','attack']
])rule(n,hint,{op,when,cost,hands,once:['assist','shield','holdDarkness'].includes(op)})

rule('Rede de Pesca','Associe a um monstro aqui. Ele fica exausto até ser derrotado.',{when:'turn',op:'net'})
rule('Câmera Espiritual','Em vez de uma retirada, gaste dois espólios para fazer aparecer uma pista no topo.',{when:'myth',op:'camera',once:true})
rule('Preparado para Qualquer Coisa','Gaste uma concentração para evitar dano e horror de um investigador.',{when:'harm',op:'prepared',once:true})
rule('Anotações de Pesquisa','Ao pagar uma rerrolagem, use +1 em seu lugar.',{when:'replacement',op:'research',once:true})
dice('Sonhos Agourentos','dream','Rerrole um sucesso para fazer aparecer ou analisar uma pista.')
rule('Voz da Autoridade','Uma vez por rodada, substitua a proficiência concentrada por Influência.',{once:true})
rule('Bonnie Walsh','Uma vez por rodada, escolha uma concentração na preparação do teste.',{once:true,when:'beforeFocus'})
rule('Violino de Patrice','Ao coletar recursos, escolha uma proficiência para a vizinhança. Cada participante decide se vai se concentrar.',{when:'afterCollect'})
rule('Violão do Peter','Ao coletar recursos, convide investigadores da vizinhança até o valor de Influência. Cada um pode recuperar sanidade ou se concentrar.',{when:'afterCollect'})
rule('Amuleto Roubado','Uma vez por rodada, sofra 1 horror direto para realizar uma ação extra.',{when:'turn',once:true,op:'amulet'})
rule('Punhal Espiritual','+2 no ataque ou na defesa.',{during:'Atacar|Defender',bonus:2})
rule('Faca de Chefe de Cozinha','+2 Força ao atacar.',{during:'Atacar',bonus:2})
rule('.38 Especial','+2 Força ao atacar ou +3 se o alvo concede espólio.',{during:'Atacar',bonus:'loot'})
rule('Duque','+1 Força ao atacar.',{during:'Atacar',bonus:1})
dice('O Observador','watcher','Obrigatório · rerrole um sucesso antes de concluir.',{once:false})
dice('Conhecimento Obscuro','doomPlus','Some 1 a um dado por perdição aqui.')
dice('O Dinheiro Fala Mais Alto','pay','Pague $1 por dado rerrolado.',{once:false})
dice('A Voz do Mensageiro','voice','Sofra um horror para rerrolar dados.',{once:false})
dice('Retrato de Sophie','portrait','Sofra um dano para rerrolar um dado ou todos.')
dice('Mais Fortes Juntos','team','Rerrole até um dado por investigador ou aliado aqui.')
dice('Faça Chuva ou Faça Sol','rain','Se falhar, descarte Determinação para somar um sucesso.',{once:false,period:'turn'})
dice('Camisa de Flanela','shirt','Cause um dano à camisa para somar dois sucessos aqui.',{once:false,period:'turn'})
dice('Determinação Imprudente','reckless','Atrase-se para lançar um dado extra por falha.',{once:false})
rule('Em Fuga','Sofra 1 horror e esgote os monstros engajados. Não engaje até o fim da rodada.',{when:'turn',op:'flee'})
rule('Chame a Tempestade','Conhecimento −1. Fira os monstros de um espaço e coloque uma perdição lá.',{when:'action',cost:1,op:'tempest'})
rule('Invocar os Mortos','Conhecimento −1. Se passar, descarte a carta de encontro do topo.',{when:'action',cost:2,op:'summon'})
const abilities={
 'jenny-barnes':['Fundo Fiduciário','fund','Se tiver menos de $3, receba $3.','action'],
 'charlie-kane':['Força-Tarefa','recruit','Receba um aliado por $2 mais $1 por aliado.','action'],
 'dexter-drake':['Dom da Magia','all','Rerrole um dado ou todos em Conhecimento.'],
 'dexter-drake-re':['Cortina de Fumaça','smoke','Em Conhecimento, rerrole um dado.'],
 'padre-mateo':['Memento Mori','mateo','Gaste um espólio para rerrolar um dado ou todos.'],
 'roland-banks':['Lute pela Verdade','districtPlus','Ataque · +1 a um dado por pista na vizinhança.'],
 'minh-thi-phan':['Tudo ao Seu Redor','nearby','Rerrole dados até o número de pistas na vizinhança.'],
 'carson-sinclair':['Discretamente Indispensável','carson','Gaste concentração para rerrolar um dado e recuperar sanidade.'],
 'winifred-habbamock':['Talentosa Demais','extraDie','Em falha, gaste concentração para rolar mais um dado.']
}
export function inventory(catalog,cards,decks){
 const {people,assets,spots}=catalog
 const entries=new Map()
 for(const [k,c] of Object.entries(cards))if(c.reserve&&[91700,92300].includes(c.tts)){
  const ally=c.tts===91700
  entries.set(k,{tts:c.tts,type:ally?'Aliado':'Condição',san:ally?2:0,hp:0,hands:0,
   hint:ally?'Depois de alocar horror, remova 1 perdição aqui.':'Fim do turno · coloque 1 perdição. Ação para descartar, colocar 1 perdição e ficar Fatigado.',
   ...(ally?{}:{op:'specter',when:'action'})})
 }
 for(const [name,a] of Object.entries(assets)){
  if(a.reverse&&name==='Princípio Esotérico')entries.set(a.reverse.name,{type:'Talento',hp:0,san:0,hands:0,hint:a.reverse.text})
  const read=key=>Number(a.text.match(new RegExp(key+': (\\d+)'))?.[1]||0)
  const printed=printedStats(a.tts)
  entries.set(name,{tts:a.tts,weapon:printed.weapon,type:name==='O Observador'?'Condição':a.type,traits:a.traits,
   hp:read('Vida'),san:read('Sanidade'),hands:read('Mãos'),hint:a.text,...rules.get(name),
   ...(printed.tts?{hp:printed.hp,san:printed.san,hands:printed.hands,common:printed.common,curiosity:printed.curiosity,tome:printed.tome,price:printed.price}:{}),
   ...(printed.cost?{cost:printed.cost}:{})})
 }
 for(const deck of ['itens','aliados','feiticos','especiais'])for(const [index,key] of decks[deck].entries()){
  const name=cards[key].name,[hp,san]=capacity[name]||[0,0]
  const type=deck==='aliados'||allies.includes(name)?'Aliado':deck==='feiticos'?'Feitiço':talents.includes(name)?'Talento':'Item'
  const printed=printedStats(cards[key].tts)
  if(printed.tts){
   entries.set(key,{...printed,...rules.get(name),hands:printed.hands,...(printed.cost?{cost:printed.cost}:{})})
   continue
  }
  entries.set(key,{tts:cards[key].tts,type,hp,san:name==='A Lua'?3:san,hands:0,...rules.get(name),price:deck==='itens'?prices[index]:null,curiosity:deck==='itens'&&curiosity.includes(index),common:deck==='itens'&&common.includes(index)})
 }
 function variantDef(g,key){
  if(!g?.profileId?.startsWith('variant:')||!g.variantDefs||!Object.hasOwn(g.variantDefs,key))return null
  return g.variantDefs[key]
 }
 function list(g,i,includeLoans=true){
  const p=g.players[i]
  const result=[]
  const add=(id,name,def,state)=>{
   if(!def)return
   const locked=state?.tradeLockedRound===g.round
   result.push({...def,id,name,damage:state?.damage||0,horror:state?.horror||0,tradeLocked:locked,spent:locked||(def.period?state?.periodUsed===stamp(g,def.period):state?.roundUsed===g.round)})
  }
  for(const name of p.assets||[])add('base:'+name,name,entries.get(name)||variantDef(g,name),p.gear?.[name])
  for(const c of g.table)if(c.owner===i&&c.zone==='Mão')add(c.id,cards[c.key]?.name||variantDef(g,c.key)?.name||c.name,entries.get(c.key)||variantDef(g,c.key),c)
  if(includeLoans)for(const loan of g.loans||[]){
   if(loan.to!==i||loan.round!==g.round||loan.used||g.players[loan.from]?.defeated||!(sameDistrict(g,i,loan.from)||g.players[loan.from].spot===p.spot))continue
   const own=list(g,loan.from,false)
   const r=own.find(r=>r.id===loan.item)
   if(!r||!own.some(r=>r.tts===992900))continue
   result.push({...r,id:'loan:'+r.id,sourceId:r.id,lender:loan.from,spent:false,hint:'Exposição · '+g.players[loan.from].name+' · '+r.hint})
  }
  if(includeLoans)for(const [owner,q] of g.players.entries()){
   const link=q.gear?.['Arma Enfeitiçada']
   if(!link?.weapon||q.defeated||!q.assets?.includes('Arma Enfeitiçada'))continue
   const weapon=result.find(r=>r.weapon&&r.id===link.weapon&&(link.seat===i||!r.id.startsWith('base:')))
   if(weapon)result.push({id:'enchantment:'+owner,owner,name:'Arma Enfeitiçada · '+weapon.name,when:'dice',op:'all',during:'Atacar',once:true,
    weaponID:weapon.id,weaponHands:weapon.hands||0,selectable:weapon.bonus!==undefined,
    tradeLocked:link.tradeLockedRound===g.round,
    spent:link.tradeLockedRound===g.round||link.roundUsed===g.round,hands:0,type:'Habilidade',hint:'Rerrole um dado ou todos os dados deste ataque.'})
  }
  return result
 }
 // A associação é descartada junto com a arma (Sob Ondas Tenebrosas, p. 8).
 function looseEnchantments(g){
  for(const p of g.players){
   const link=p.gear?.['Arma Enfeitiçada']
   if(!link?.weapon||!p.assets?.includes('Arma Enfeitiçada'))continue
   const kept=link.weapon.startsWith('base:')
    ?g.players[link.seat]?.assets?.includes(link.weapon.slice(5))
    :g.table.some(c=>c.id===link.weapon&&c.owner!=null&&c.zone==='Mão')
   if(kept)continue
   p.assets=p.assets.filter(n=>n!=='Arma Enfeitiçada');delete p.gear['Arma Enfeitiçada']
  }
 }
 function talent(g,i){
  const p=g.players[i],a=abilities[p.hero]
  if(!a||p.defeated)return []
  const [name,op,hint,when='dice']=a
  return [{id:'hero:'+p.hero,name,op,hint,when,hands:0,hp:0,san:0,type:'Habilidade',once:when==='dice'&&op!=='districtPlus',spent:p.gear?.[name]?.roundUsed===g.round}]
 }
 function state(g,i,r){
  if(r.id.startsWith('enchantment:'))return g.players[r.owner].gear['Arma Enfeitiçada']
  if(r.lender!=null)return state(g,r.lender,{name:r.name,id:r.sourceId})
  if(r.id.startsWith('hero:'))return (g.players[i].gear??={})[r.name]??={}
  if(!r.id.startsWith('base:'))return g.table.find(c=>c.id===r.id&&c.owner===i)
  const p=g.players[i];p.gear??={};return p.gear[r.name]??={}
 }
 function discard(g,i,r){
  if(r.lender!=null)return discard(g,r.lender,{...r,lender:null,id:r.sourceId})
  const p=g.players[i]
  if(r.tts===993200)throw Error('Luvas de Boxe não podem ser descartadas.')
  if(r.tts===992700&&g.auto){
   p.stats.Dinheiro+=3
   ;(g.steps??=[]).push({type:'harm',i,damage:0,horror:1,direct:true,source:r.name})
  }
  if(r.name==='Sonhos Agourentos'){
   p.assets=p.assets.filter(n=>n!=='O Observador')
   g.piles.monstros=g.piles.monstros.filter(k=>k!=='observador')
  }
  if(r.type==='Aliado'&&p.hero==='charlie-kane'&&g.auto) (g.steps??=[]).push({type:'harm',i,damage:0,horror:1,direct:true,source:'Liderança'})
  if(r.id.startsWith('base:')){p.assets=p.assets.filter(n=>n!==r.name);delete p.gear?.[r.name];return}
  const c=state(g,i,r)
  if(!c)return
  g.table.splice(g.table.indexOf(c),1)
  if(!cards[c.key].reserve)g.piles[cards[c.key].deck].push(c.key)
  if(c.stored)g.piles.itens.push(...c.stored)
 }
 const has=(g,i,name)=>list(g,i).some(r=>r.name===name&&!r.tradeLocked)
 const shopSize=g=>5-Number(g.rumor?.kind==='market')+Number(g.table.some(c=>c.owner!=null&&cards[c.key].tts===43900))
 const health=(g,i)=>people[g.players[i].hero].health-Number(g.rumor?.kind==='plague')
 function focusLimit(g,i){
  const p=g.players[i],h=people[p.hero],items=list(g,i,false)
  return Math.max(0,modifier(g,i,'focusLimit',Number.isFinite(+h.focusLimit)?+h.focusLimit:99,items)+Number(p.mood==='Motivado'))
 }
 function skill(g,i,key){
  const p=g.players[i]
  let value=people[p.hero].skills[key]+p.focus.filter(k=>k===key).length*mod(g,i,'focusValue',1)
  value=mod(g,i,key,value)+mod(g,i,'skill')
  g.players.forEach((q,j)=>{if(i!==j&&q.spot===p.spot&&q.focus.includes(key)&&has(g,j,'Sinergia'))value++})
  return value
 }
 const walking=(g,i)=>g.phase===2&&g.turn===i&&g.table.find(c=>c.owner===i&&c.walkFrom&&c.encounter&&c.walkTurn===g.turnId)
 const location=(g,i)=>walking(g,i)?.encounter||g.players[i].spot
 const clues=(g,i)=>{const m=mapOf(g,catalog),nb=districtOf(location(g,i),m);return g.tokens.filter(t=>t.type==='Pista'&&parentNb(t.spot,m)===nb).length}
 const mod=(g,i,key,base=0)=>modifier(g,i,key,base,list(g,i))
 const limit=(g,i)=>mod(g,i,'actions',g.players[i].limit??2)
 const sameDistrict=(g,i,j)=>sameNeighborhood(g.players[i].spot,g.players[j].spot,mapOf(g,catalog))
 return {looseEnchantments,shopSize,health,walking,location,sameDistrict,list,talent,mod,has,state,discard,skill,limit,clues,focusLimit,definition:(key,g)=>entries.get(key)||variantDef(g,key)}
}
