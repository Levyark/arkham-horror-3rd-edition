import {readFileSync} from 'node:fs'

// Os números são IDs físicos do save. O local é o título impresso da seção,
// sem depender da ordem dos espaços do mapa ou da ordem das cartas na pilha.
export const clue={op:'clue'},loot={op:'loot'},horror={op:'horror'}
const money=n=>({op:'money',n})
const deck=name=>({op:'deck',name})
const ally=deck('aliados'),spell=deck('feiticos')
const common={op:'item',trait:'common'},curiosity={op:'item',trait:'curiosity'}
const shop=(item,single=false,half=false,onBuy=false)=>({op:'shop',trait:item.trait,single,half,onBuy})
const heal=(life,mind)=>({op:'heal',life,mind})
const test=(skill,pass,fail=[])=>({op:'test',skill,pass,fail})
const pay=(cost,then,alternative=null)=>({op:'pay',cost,then,alternative})
const cash=(...then)=>pay('Dinheiro',then)
const price=(n,then,alternative)=>({...pay('Dinheiro',then,alternative),n})
const self=(life,mind)=>({...heal(life,mind),self:true})
const spoils=(...then)=>pay('Espólios',then)
const delay=(...then)=>pay('Atraso',then)
const lore='Conhecimento',will='Determinação',eye='Observação',talk='Influência',strength='Força'
const payment=[money(3),clue]
const shopClue=item=>shop(item,false,false,true)
const paths=new Map()
function district(locations,entries){
 for(const [id,programs] of Object.entries(entries)){
  paths.set(Number(id),new Map(locations.map((spot,j)=>[spot,programs[j]])))
 }
}
district(['Manicômio de Arkham','Praça da Independência','La Bella Luna'],{
 39610:[[cash(self(0,2),clue)],[cash(curiosity,clue)],[clue,test(eye,[money(3)])]],
 39608:[[heal(0,2),test(eye,[clue])],[clue,test(will,[curiosity])],[test(talk,payment)]],
 39605:[[clue,cash(heal(0,3))],[shop(curiosity),test(eye,[clue])],[test(eye,payment)]],
 39606:[[cash(heal(0,3),clue)],[clue,shop(common,true)],[money(2),test(eye,[clue])]]
})
district(['Caverna Negra','Armazém','Cemitério'],{
 39918:[[spell,test(will,[clue])],[clue,shop(common)],[money(2),test(will,[clue])]],
 39922:[[clue,test(lore,[spell])],[shopClue(common)],[pay('Atraso',payment,strength)]],
 39923:[[test(lore,[spell,clue])],[clue,shop(common)],[test(strength,payment)]],
 39921:[[test(will,[clue]),delay(spell)],[shopClue(common)],[clue,test(strength,[money('hits')])]]
})
district(['Gazeta de Arkham','Botica de Curiosidades','Estação Ferroviária'],{
 1915:[[spoils(...payment)],[shop(curiosity,true,true,true)],[clue,test(talk,[ally])]],
 1914:[[clue,spoils(money(3))],[shopClue(curiosity)],[test(talk,[ally,clue])]],
 1911:[[clue,spoils(money(3))],[shop(curiosity),test(lore,[clue])],[test(talk,[ally,clue])]],
 1913:[[delay(...payment)],[clue,shop(curiosity)],[test(talk,[ally,clue])]],
 1910:[[money(2),test(eye,[clue])],[clue,shop(curiosity)],[ally,test(talk,[clue])]],
 1912:[[spoils(...payment)],[shop(curiosity),test(eye,[clue])],[clue,test(talk,[ally])]]
})
district(['Docas do Rio','Clube do Tique-Taque','Ilha Não Visitada'],{
 1706:[[common,test(eye,[clue])],[heal(1,1),test(lore,[clue])],[clue,test(will,[curiosity])]],
 1708:[[clue,spoils(money(3))],[pay('Dinheiro',[heal(0,3),clue],talk)],[delay(clue,loot)]],
 1709:[[spoils(...payment)],[clue,cash(heal(0,3))],[test(will,[curiosity,clue])]],
 1707:[[clue,spoils(money(3))],[cash(heal(3,0)),test(eye,[clue])],[test(lore,[curiosity,clue],[horror])]],
 1710:[[spoils(common,clue)],[cash(heal(2,2),clue)],[clue,test(will,[curiosity])]],
 1711:[[pay('Espólios',payment,lore)],[clue,cash(heal(3,0))],[curiosity,test(lore,[clue])]]
})
district(['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma'],{
 39713:[[cash(heal(0,3),clue)],[pay('Espólios',[common,clue],talk)],[clue,cash(heal(3,0))]],
 39715:[[cash(heal(0,3)),test(eye,[clue])],[test(eye,[common,clue])],[clue,price(5,[heal(3,0)])]],
 39712:[[heal(0,2),test(eye,[clue])],[test(eye,[clue])],[heal(2,0),cash(heal(2,0),clue)]],
 39716:[[clue,cash(heal(0,3))],[clue,pay('Espólios',[common],talk)],[cash(heal(3,0)),test(eye,[clue])]]
})
// Os limiares impressos variam mesmo entre cartas da mesma pilha.
const bands=new Map()
for(const {labels,cards} of JSON.parse(readFileSync(new URL('./faixas.json',import.meta.url)))){
 for(const id of cards)bands.set(id,labels)
}
export function bandFor(tts,amount){
 if(!Number.isInteger(amount)||amount<0)return
 return bands.get(tts)?.find(label=>{
  if(label.endsWith('+'))return amount>=Number(label.slice(0,-1))
  const [min,max=min]=label.split('–').map(Number)
  return amount>=min&&amount<=max
 })
}
function streetTitle(spot){
 const hit=/^Rua (Residencial|com Ponte|Arborizada) \d+$/.exec(spot)
 return hit?hit[1].replace('com ',''):spot
}
export const section=(tts,spot,amount)=>paths.get(tts)?.get(bands.has(tts)?bandFor(tts,amount):streetTitle(spot))

// Cartas comuns, nas três seções impressas de cada carta.
const bless={op:'condition',name:'Abençoado'},curse={op:'condition',name:'Amaldiçoado'}
const late={op:'late'},ward={op:'ward'},spawnClue={op:'spawnClue'}
const focus={op:'focus'},focusOver={op:'focus',over:true}
const cheap={...common,max:3},costly={...common,min:4}
const special=name=>({op:'special',name})
const harm=(damage,horror=0)=>({op:'harm',damage,horror})
const lose=n=>({op:'lose',n})
const tradeFor=gift=>({...pay(['Dinheiro','Espólios'],[gift]),n:3})
const instead=(skill,...then)=>pay('Espólios',then,skill)
const either=(a,left,b,right)=>({op:'either',a,left,b,right})
district(['Gazeta de Arkham','Botica de Curiosidades','Estação Ferroviária'],{
 963600:[[money(2),instead(talk,money(2))],[shop(curiosity)],[either('Comprar um item comum',[shop(common,true)],'Testar Determinação',[test(will,[common])])]],
 963500:[[spoils(money(3))],[shop(curiosity),test(lore,[spell])],[test(will,[bless])]],
 963400:[[spawnClue,instead(talk,money(3))],[test(will,[curiosity],[horror])],[either('Receber um aliado',[ally],'Aposentar investigador',[{op:'retire'}])]],
 963300:[[special('Bico como Repórter')],[price(3,[bless])],[delay(ally)]],
 963200:[[pay(['Pistas','Espólios'],[money(3)])],[price(3,[special('Homúnculo de Madeira')],lore)],[test(talk,[special('Bagagem Abandonada')])]],
 963100:[[instead(eye,money(3))],[shop(curiosity)],[test(will,[ally],[harm(2)])]],
 963000:[[instead(lore,money(3))],[shop(curiosity)],[test(talk,[common])]],
 962900:[[spoils(bless)],[shop(curiosity,true,true)],[test(talk,[ally])]]
})
district(['Manicômio de Arkham','Praça da Independência','La Bella Luna'],{
 965200:[[heal(0,2),price(1,[heal(0,2)],talk)],[shop(curiosity,true,true)],[money(3),test(eye,[],[harm(2)])]],
 965100:[[cash(heal(0,3))],[cash(special('A Lua'))],[test(talk,[money(3),bless],[lose(2)])]],
 965000:[[price(2,[self(0,3),bless])],[shop(common,true,true)],[test(eye,[money(3)],[harm(2)])]],
 964800:[[cash(heal(0,3))],[shop(common)],[test(talk,[money(3)],[harm(1)])]],
 964500:[[cash(heal(0,3))],[test(will,[curiosity],[horror])],[harm(2),ally]],
 964600:[[cash(focusOver,focusOver)],[test(will,[common],[horror])],[test(eye,[money(3)],[harm(2)])]],
 964700:[[heal(0,2),cash(heal(0,2))],[test(will,[bless],[horror])],[special('Membro do Clube Clover'),test(talk,[money(3)])]],
 964900:[[self(0,2),test(eye,[special('Daniel Chesterfield')])],[special('Ás de Paus')],[{op:'gamble'}]]
})
district(['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma'],{
 966000:[[{...price(1,[heal(0,3)],strength),fail:[harm(1)]}],[test(talk,[common])],[price(1,[bless],eye)]],
 965600:[[cash(heal(0,3))],[test(eye,[bless],[late])],[cash(heal(3,0))]],
 965700:[[cash(heal(0,2),special('Cão de Rua'))],[pay('Pistas',[costly],eye)],[cash(heal(3,0))]],
 965800:[[shop(common,true,true)],[cheap],[heal(2,0),test(talk,[special('Atendente na Lanchonete')])]],
 965900:[[heal(0,2)],[instead(talk,special('Policial de Arkham'),special('Revólver de Trabalho'))],[heal(2,0),shop(common,true,true)]],
 965300:[[heal(0,2),cash(heal(0,2))],[spawnClue,test(eye,[common],[late])],[cash(heal(3,0))]],
 965400:[[heal(0,2),cash(bless)],[cheap],[heal(2,0),cash(heal(2,0))]],
 965500:[[cash(heal(0,3))],[test(talk,[costly])],[cash(heal(3,0))]]
})
district(['Caverna Negra','Armazém','Cemitério'],{
 966800:[[test(will,[curiosity],[horror])],[bless,shop(common,true,true)],[test(will,[money(3)],[harm(0,2)])]],
 966600:[[delay(bless)],[shop(common)],[test(will,[money(3)],[horror])]],
 966300:[[instead(will,spell)],[shop(common)],[test(will,[loot],[horror])]],
 966100:[[spell,test(will,[],[harm(2)])],[price(1,[special('Gato de Rua')],talk)],[test(strength,[loot],[harm(1)])]],
 966400:[[test(lore,[special('Uísque Contrabandeado')])],[shop(common)],[pay('Atraso',[loot,money(3)],strength)]],
 966200:[[spell,test(will,[ward],[curse])],[shop(common),{op:'ride'}],[test(strength,[money(3)],[horror])]],
 966500:[[test(lore,[spell],[horror])],[shop(common)],[bless]],
 966700:[[pay('Pistas',[curiosity],lore)],[shop(common,true,true)],[either('Tornar-se Coveiro',[special('Coveiro')],'Recuperar sanidade',[heal(0,1)])]]
})
district(['Docas do Rio','Clube do Tique-Taque','Ilha Não Visitada'],{
 961300:[[test(strength,[money('hits')]),special('Estivador')],[heal(0,2),cash(self(0,2),{op:'drop'})],[instead(lore,curiosity)]],
 961400:[[{...instead(strength,common),fail:[harm(2)]}],[heal(1,1),price(2,[bless])],[test(will,[loot],[harm(0,2)])]],
 961500:[[spoils(money(3))],[cash(self(0,3),focus)],[test(will,[curiosity],[horror,late])]],
 961700:[[tradeFor(common)],[heal(3,0),{...price(1,[],talk),fail:[harm(2)]}],[curiosity,test(will,[],[late])]],
 961800:[[test(strength,[money('hits')]),common],[test(talk,[money(2),special('Artista')],[money(1)])],[loot,test(lore,[focus,focus],[harm(0,2)])]],
 961900:[[tradeFor(bless)],[cash(heal(2,2))],[test(lore,[loot],[horror])]],
 962000:[[delay(common)],[test(eye,[heal(3,0)],[cash(heal(3,0))])],[test(will,[bless],[horror])]],
 961600:[[{op:'sell'}],[cash(heal(2,2))],[pay('Pacto',[curiosity,focusOver,focusOver])]]
})
// Fissura Temporal. O limite de cada linha vem de faixas.json.
// Uma remoção local de encontro não equivale a realizar a ação Defender.
const local=n=>({op:'cleanse',n})
const clear=(n,extra=true)=>[local(n),...(extra?[loot]:[])]
const trial=(skill,mod,pass,fail=[])=>[{...test(skill,pass,fail),mod}]
const first=(skill,fail=[])=>trial(skill,0,[ward],fail)
const second=(skill,fail=[])=>trial(skill,0,clear(1,false),fail)
const last=(skill,mod,n,fail=[])=>trial(skill,mod,clear(n),fail)
const fright=n=>[harm(0,n)]
const temporal={
 960100:[first(will,fright(2)),last(lore,-1,2,fright(2)),last(will,-1,2,fright(3))],
 960200:[first(lore,fright(2)),second(will,fright(1)),last(will,-2,3,[curse])],
 960300:[first(will,fright(2)),second(lore),last(lore,-1,2,[harm(3)])],
 960400:[first(lore,fright(1)),last(will,-1,2,[late]),[pay('Pacto',clear(3))]],
 960500:[[price(2,[ward])],second(will,fright(1)),last(lore,-2,3,[curse])],
 960600:[first(will,fright(1)),second(lore),last(lore,-2,3,[harm(2)])],
 960700:[first(lore,[curse]),second(lore),[delay(...clear(2))]],
 960800:[first(will,fright(2)),[harm(0,2),...clear(2)],last(will,-2,3)],
 960900:[first(will),[spoils(local(1),{op:'ward',other:true})],last(lore,-1,2,[harm(1,1)])],
 961000:[first(lore,[harm(2)]),second(lore),last(will,-2,3,fright(2))],
 961100:[first(will),second(lore),last(will,-1,2)],
 961200:[first(lore,fright(1)),[harm(2),...clear(2)],last(will,-1,2)]
}
for(const [id,programs] of Object.entries(temporal))district(bands.get(Number(id)),{[id]:programs})
// As três fileiras de cada carta de rua são tipos de espaço, não bairros.
const fruit={op:'fruit'}
const shortcut={op:'ride',range:2,ignoreMonsters:true,title:'Atalho · até dois espaços, ignorando monstros no caminho'}
const stroll={op:'ride',range:1,title:'Passeio · um espaço'}
district(['Residencial','Ponte','Arborizada'],{
 963700:[[shop(common,true,true)],[delay(heal(0,2))],[test(will,[heal(0,3)])]],
 963800:[[test(talk,[money(2)],[lose(2)])],[test(talk,[common])],[test(eye,[money(2)])]],
 963900:[[money(1)],[shop(common,true,true)],[test(strength,[ally])]],
 964000:[[heal(0,1),focus],[test(eye,[loot])],[heal(2,0)]],
 964100:[[test(eye,[shortcut],[{op:'exhaustedSpawn'}])],[test(eye,[spawnClue])],[test(lore,[heal(0,2)])]],
 964200:[[test(eye,[common],[late])],[cash(heal(3,0))],[stroll]],
 964300:[[delay(curiosity)],[either('Devolver a mercadoria · $1 e recuperar 1 de vida e 1 de sanidade',[money(1),self(1,1)],'Receber um item comum',[common])],[heal(1,1)]],
 964400:[[test(lore,[spell])],[money(2)],[fruit]]
})
// Encontros do Arquivo (#13–#17 Banquete, #147–#149 O Lamento dos Mortos, #161–#165 A Chave e o Portal).
// O encerramento específico (adorador, filactério, Antigo e devolução ao Arquivo/topo) segue em finish().
const fatigued={op:'condition',name:'Fatigado'}
district(['Cidade dos Gugs','Vale de Pnath','Criptas de Zin'],{
 78300:[[test(will,[curiosity])],[{...pay('Horror',[money(2)]),n:2}],[test(eye,[loot],[harm(1)])]],
 78400:[[pay('Dano',[loot])],[{...pay('Horror',[money(2)]),n:2}],[test(will,[spell])]],
 78500:[[pay('Dano',[loot])],[test(eye,[common])],[test(eye,[loot],[harm(1)])]]
})
district(['Bar do Hibb','Delegacia de Polícia','Lanchonete da Velma'],{
 567100:[[{...heal(0,2),optional:true},test(will,[],[harm(2)])],[test(talk,[common],[horror])],[cash(heal(2,0))]],
 980200:[[cash(self(0,3))],[test(talk,[common])],[cash(self(3,0))]]
})
district(['Jardins de Bayfriar','Funerária Duterte','Loja do Crepúsculo Prateado'],{
 101800:[[test(eye,[loot])],[spoils({op:'ward',any:true,optional:true})],[test(lore,[spell],[fatigued])]]
})
district(['Docas do Rio','Clube do Tique-Taque','Ilha Não Visitada'],{
 567000:[[spoils(money(3))],[cash(heal(1,1))],[test(will,[loot],[curse])]]
})
district(['Caverna Negra','Armazém','Cemitério'],{
 566900:[[test(lore,[curiosity])],[shop(common,true,true)],[test(will,[loot],[harm(2)])]],
 980100:[[test(lore,[spell])],[shop(common)],[test(strength,[money(3)])]]
})
district(['Morro do Carrasco','Hospital de Sta. Maria','A Vedra Botica de Magia'],{
 566800:[[test(will,[curiosity])],[cash(heal(2,0))],[test(eye,[spell],[horror])]],
 980000:[[test(will,[common])],[cash(self(3,0))],[{op:'spellOffer',count:3,mode:'cost',cost:'Dinheiro',n:3}]]
})
district(['Manicômio de Arkham','Praça da Independência','La Bella Luna'],{
 980300:[[cash(self(0,3))],[shop(curiosity,true)],[test(eye,[money(3)])]]
})
district(['Sociedade Histórica','Pensão da Ma','Igreja Sul'],{
 979900:[[test(talk,[curiosity])],[cash(self(3,0))],[cash(self(0,3))]]
})
