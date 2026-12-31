// Cena de teste: monta a mesa, guarda o estado de demonstração e liga botões, mouse e teclado aos efeitos.
import * as T from 'three'
import {Carta,DEITADA,LARGURA,ALTURA} from './carta.js'
import {criarMovimento,limita,mistura,sorteia} from './movimento.js'
import {criarParticulas,BRILHO} from './particulas.js'
import {criarAmbiente,criarNumeros} from './ambiente.js'
import {criarLente} from './pos.js'
import {criarEfeitos} from './efeitos.js'
import {criarEspeciais} from './cartas-especiais.js'
import {criarLote2} from './cartas-lote2.js'
import {criarObjetos} from './objetos.js'
import {criarLote3} from './cartas-lote3.js'
import {criarLote4} from './cartas-lote4.js'
import {criarLote5} from './cartas-lote5.js'
import {criarLote6} from './cartas-lote6.js'
import {criarObjetos8} from './objetos8.js'
import {criarLote7} from './cartas-lote7.js'
import {criarObjetos9} from './objetos9.js'
import {criarMapa} from './mapa.js'
import {criarObjetos4} from './objetos4.js'
import {criarObjetos3} from './objetos3.js'
import {criarMagia} from './magia.js'
import {criarSolidos} from './solidos.js'
import {criarPalco3D} from './palco3d.js'
import {criarMonstros3D} from './monstro3d.js'
import {criarInvestigadores3D} from './investigador3d.js'
import {criarEspiritos} from './espiritos.js'
import {criarTempestade} from './tempestade.js'
import {criarObjetos6} from './objetos6.js'
import {criarCalvin} from './calvin.js'
import {criarApetrechos,criarObjetosZoey} from './objetos10.js'
import {criarZoey} from './zoey.js'
import {criarStella} from './stella.js'
import {criarObjetosPeter} from './objetos11.js'
import {criarPeter} from './peter.js'
import {criarObjetosDiana} from './objetos12.js'
import {criarDiana} from './diana.js'
import {NUM_LUZES} from './glsl.js'
import {som,toca} from './som.js'

const $=id=>document.getElementById(id)
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const CHAO=.022,ALVO=.12 // ponto da mesa no meio da tela
// Danos fixos, só para a demonstração. No jogo eles vêm dos dados.
const FICHAS={
 'Thompson .45':{estilo:'thompson',dano:2},
 'Espingarda':{estilo:'espingarda',dano:2},
 'Revólver .38':{estilo:'revolver',dano:2},
 'Faca':{estilo:'faca',dano:1},
 'Pistola Automática .45':{estilo:'automatica',dano:2},
 'Derringer .41':{estilo:'derringer',dano:1},
 'Faca Enfeitiçada':{estilo:'encantada',dano:2},
 'Arruinar':{usa:'arruinar'},
 'Banimento':{usa:'banimento'},
 'Atrair Monstro':{usa:'atrair'},
 'Induzir Coragem':{usa:'induzir'},
 'A Fera Interior':{usa:'fera',dano:3},
 'Clarividência':{usa:'clarividencia'},
 'Projeção Astral':{usa:'projecao'},
 'Intuição de Caçador':{usa:'cacador'},
 'Pedra de Proteção':{usa:'pedra'},
 'Mágica Verdadeira':{usa:'verdadeira'},
 'Mapa de Arkham':{usa:'mapa'},
 'Câmera':{usa:'camera'},
 'Taco de Beisebol':{estilo:'taco',dano:2,racha:1},
 'Enciclopédia':{usa:'enciclopedia'},
 'Pimenta-do-reino':{usa:'pimenta',gasta:true},
 'Elixir de Cura':{usa:'elixir',gasta:true},
 'Máscara Pálida':{usa:'mascara'},
 'Amuleto da Sorte':{usa:'sorte'},
 'Amuleto de Fé':{usa:'fe'},
 'Analgésicos':{usa:'analgesicos'},
 'Pé de Coelho':{usa:'coelho'},
 'Página Secreta':{usa:'pagina'},
 'Pergaminho Místico':{usa:'pergaminho'},
 'Tomo Místico':{usa:'tomo'},
 'Escritura do Oculto':{usa:'escritura'},
 'Casaco de Couro':{usa:'casaco'},
 'Coragem Líquida':{usa:'coragem'},
 'Lupa':{usa:'lupa'},
 'Kit de Primeiros Socorros':{usa:'kit'},
 'Contos de Fadas dos Irmãos Grimm':{usa:'contos'},
 'Estátua Grotesca':{usa:'estatua'},
 'Roupas Chiques':{usa:'roupas'},
 'Chave Prateada':{usa:'chave'},
 'Cigarreira da Sorte':{usa:'cigarreira'},
 'Manto Esfarrapado':{usa:'manto'},
 'Colete à Prova de Balas':{usa:'colete'},
 'Processo Alquímico':{usa:'alquimia'},
 'Intervenção':{usa:'intervencao'},
 'Relógio de Bolso':{usa:'relogio'},
 'Códice de Outro Mundo':{usa:'codice'},
 'Proteção de Pele':{usa:'pele'},
 'Encontrar Portal':{usa:'portal'},
 'Dinamite':{estilo:'dinamite',dano:5,gasta:true},
 'Amuleto do Símbolo Ancestral':{usa:'amuleto'},
 'Secagem':{usa:'secagem',dano:2},
 'Aprisionar':{usa:'aprisionar'},
 'Palavras de Cura':{usa:'cura',cura:2},
 'Perda de Vigor':{usa:'vigor',dano:2},
 "Névoas de R'lyeh":{usa:'nevoas'},
 'Viagem Astral':{usa:'astral'},
 'Tempestade de Espíritos':{usa:'tempestade',dano:3,horror:1}
}
// As cartas com efeito próprio, na ordem do painel. As do lote mais novo vêm primeiro.
const LOTE=[
 ['Faca Enfeitiçada','As runas acendem e a lâmina quebra a defesa'],
 ['Arruinar','O monstro racha, vira pedra e desmorona'],
 ['Banimento','Fitas negras e um redemoinho o levam para longe'],
 ['Atrair Monstro','A isca fisga e o fio de luz o arrasta'],
 ['Induzir Coragem','O calor da água barra o horror de um aliado'],
 ['A Fera Interior','Lua cheia, cinco dados e o golpe das garras'],
 ['Clarividência','O olho se abre e revela a carta de cima'],
 ['Projeção Astral','O espírito sai do corpo e age em outro lugar'],
 ['Intuição de Caçador','A flecha marca a presa e a carta volta quando ela cai'],
 ['Pedra de Proteção','A estrela verde acende e refaz os dados'],
 ['Mágica Verdadeira','A mão de fogo soma três dados e dobra cada 6'],
 ['Mapa de Arkham','As ruas se desenham e o monstro perde você de vista'],
 ['Câmera','O clarão revela na foto a pista escondida'],
 ['Taco de Beisebol','A tacada acerta em cheio e a madeira racha'],
 ['Enciclopédia','As páginas voam e viram dois dados'],
 ['Pimenta-do-reino','O monstro espirra até ficar exausto'],
 ['Elixir de Cura','O frasco se esvazia em luz e cura tudo'],
 ['Máscara Pálida','A porta torta engole o monstro e o esconde no baralho'],
 ['Amuleto da Sorte','A bússola leva um dado e o mar rola os outros'],
 ['Amuleto de Fé','As medalhas bebem o horror e devolvem sanidade'],
 ['Analgésicos','Dois comprimidos calam a dor do golpe'],
 ['Pé de Coelho','Bate na mesa e o dado azarado salta outra vez'],
 ['Página Secreta','O texto cerca as perdições e as queima'],
 ['Pergaminho Místico','O selo em brasa forja dois dados para o feitiço'],
 ['Tomo Místico','Três anéis de runas se fecham em três dados'],
 ['Escritura do Oculto','As linhas saem do livro e abrem a pista'],
 ['Casaco de Couro','O vento fecha o casaco e o golpe só acha o ar'],
 ['Coragem Líquida','Um gole quente afasta o horror'],
 ['Lupa','A lente revela o que a mesa escondia'],
 ['Kit de Primeiros Socorros','A faixa envolve o corpo e fecha a ferida'],
 ['Contos de Fadas dos Irmãos Grimm','O livro se arma em papel e acalma a mente'],
 ['Estátua Grotesca','Os olhos acham a pista e cobram sanidade'],
 ['Roupas Chiques','Holofote, lantejoulas e metade do preço'],
 ['Pistola Automática .45','O ferrolho corre, três tiros e o carregador cai'],
 ['Derringer .41','O tiro vira o dado e ricocheteia no monstro'],
 ['Chave Prateada','Abre um portão e rola de novo os dados que falharam'],
 ['Cigarreira da Sorte','A fumaça empurra o dado um ponto acima'],
 ['Manto Esfarrapado','O manto amarelo esconde quem o veste'],
 ['Colete à Prova de Balas','Segura as garras e evita um dano'],
 ['Processo Alquímico','A prata se desfaz em luz e volta como dinheiro'],
 ['Intervenção','Uma figura de gesso soma os dados dela aos de outro'],
 ['Revólver .38','O tambor gira, trava e a última bala atravessa a mesa'],
 ['Faca','Sai da bainha, corta em arco e crava na mesa'],
 ['Relógio de Bolso','O tempo para, volta e rende uma ação'],
 ['Códice de Outro Mundo','A floresta do livro arranca as perdições'],
 ['Perda de Vigor','A estrela em chamas arranca a força do monstro'],
 ['Proteção de Pele','Placas de luz cobrem a pele e quebram o golpe'],
 ['Viagem Astral','O espectro percorre os espaços e chama o corpo'],
 ['Encontrar Portal','Entra por um lado da mesa e sai pelo outro'],
 ['Thompson .45','Rajada, cápsulas na mesa e furos na carta'],
 ['Espingarda','Bombeia, dispara e ejeta o cartucho'],
 ['Dinamite','Pavio, arremesso e explosão'],
 ['Amuleto do Símbolo Ancestral','Segura os tentáculos e evita um horror'],
 ['Aprisionar','Esfera de runas que deixa o monstro exausto'],
 ['Secagem','Resseca o monstro até ele se partir'],
 ["Névoas de R'lyeh",'A névoa esconde o investigador'],
 ['Palavras de Cura','Fios de luz fecham as feridas'],
 ['Tempestade de Espíritos','As almas saem da carta e desabam sobre o monstro']
]
// Quem pode estar na mesa. reacoes: o painel da esquerda, com o nome, a legenda e, se for uma carta da pessoa, o efeito dela.
const COMUNS=[['Recebe dano','O monstro ataca e tira um ponto de vida'],['Sofre horror','O monstro tira um ponto de sanidade'],['Enlouquece','A sanidade chega a zero'],['Morre','A vida chega a zero']]
const GENTE={
 'Agnes Baker':{retrato:'agnes-baker.webp',reacoes:[['Tempestade de Espíritos','A versão da Agnes, em tela cheia'],['Atrasada','Ela seca as taças enquanto espera',{faz:'atrasada'}],...COMUNS]},
 'Calvin Wright':{retrato:'calvin-wright.webp',reacoes:[
  ['Atacar com o Punhal','A lâmina arranca o espírito do alvo',{carta:'Punhal Espiritual',faz:'ataca'}],
  ['Defender com o Punhal','Os espíritos da lâmina arrancam as perdições',{carta:'Punhal Espiritual',faz:'defende'}],
  ['Até o Fim dos Tempos','O golpe vem de muito longe. A bolha aguenta',{carta:'Até o Fim dos Tempos',faz:'fim'}],
  ['Acerto de Contas','A bolha pulsa e solta um dano e um horror',{carta:'Até o Fim dos Tempos',faz:'acerto'}],
  ['Amigo de Verdade','As feridas trocam de corpo',{faz:'amigo'}],
  ['A Voz do Mensageiro','Um horror pelos dados de novo',{carta:'A Voz do Mensageiro',faz:'voz'}],
  ['Atrasado','Ele olha a roupa e os machucados',{faz:'atrasada'}],...COMUNS]},
 'Zoey Samaras':{retrato:'zoey-samaras.webp',reacoes:[
  ['Atacar com a Faca','Ela trincha o monstro como manda a cozinha',{carta:'Faca de Chefe de Cozinha',faz:'zAtaca'}],
  ['Defender com a Faca','As perdições viram picadinho na tábua',{carta:'Faca de Chefe de Cozinha',faz:'zDefende'}],
  ['Crucifixo da Zoey','A sombra da cruz cai sobre o monstro',{carta:'Crucifixo da Zoey',faz:'zCruz'}],
  ['Crucifixo · último uso','A cruz se parte na mão dela',{carta:'Crucifixo da Zoey',faz:'zQuebra'}],
  ['Arma Enfeitiçada','As runas acendem na lâmina e o fantasma acorda',{carta:'Arma Enfeitiçada',faz:'zEnfeitica'}],
  ['Arma Enfeitiçada · rerrolar','A fumaça recolhe os dados e joga de novo',{carta:'Arma Enfeitiçada',faz:'zRerrola'}],
  ['Atender ao Chamado','A bênção desce por um vitral',{faz:'zChamado'}],
  ['Atrasada','Ela corta legumes na tábua',{faz:'atrasada'}],...COMUNS]},
 'Stella Clark':{retrato:'stella-clark.webp',reacoes:[
  ['A Trabalho','Ela dirige o caminhão até outro espaço',{faz:'sTrabalho'}],
  ['Caminhão de Entrega','Alguém aceita a carona',{carta:'Caminhão de Entrega',faz:'sCarona'}],
  ['Rota de Entregas','Três cartas entregues viram concentração',{faz:'sRota'}],
  ['Faça Chuva ou Faça Sol','A tempestade se abre e cai um sucesso',{carta:'Faça Chuva ou Faça Sol',faz:'sChuva'}],
  ['Atraída pelas Brumas','A casa do outro lado da água chama por ela',{faz:'sBrumas'}],
  ['Atraída pelas Brumas · versão curta','A névoa leva a ficha do mito embora',{faz:'sBrumas2'}],
  ['Defender','Ela devolve as perdições ao remetente',{faz:'sDefende'}],
  ['Atrasada','Ela se senta e descansa',{faz:'atrasada'}],...COMUNS]},
 'Peter “Chaminé”':{retrato:'peter-chamine.webp',reacoes:[
  ['Atacar com o Duque','O Duque morde e segura, o violão termina',{faz:'pAtaca'}],
  ['Atacar sem o Duque','Só ele e o violão',{faz:'pSo'}],
  ['Defender','Uma nota grave parte as perdições',{faz:'pDefende'}],
  ['Pechincha','Meio dólar de conversa e o item sai de graça',{faz:'pPechincha'}],
  ['Andarilho','A estrada chama e ele vai',{faz:'pAndarilho'}],
  ['Andarilho · versão curta','Só as pegadas dos dois até o destino',{faz:'pVolta'}],
  ['Sonhos Sombrios','O espelho se quebra e o outro rosto olha de volta',{faz:'pSonhos'}],
  ['Violão do Peter','A música devolve sanidade a quem ouve',{faz:'pViolao'}],
  ['Atrasado','Ele se ajoelha e faz carinho no Duque',{faz:'atrasada'}],...COMUNS]},
 'Diana Stanley':{retrato:'diana-stanley.webp',reacoes:[
  ['Atacar com o punhal','A vela cega, a lâmina crava e rasga',{faz:'dAtaca'}],
  ['Amuleto Roubado','Um horror compra mais uma ação',{faz:'dAmuleto'}],
  ['Chame a Tempestade','O raio atravessa o mapa e risca a perdição no chão',{faz:'dRaios'}],
  ['Conhecimento Obscuro','Os encapuzados cercam os dados',{carta:'Conhecimento Obscuro',faz:'dObscuro'}],
  ['Práticas Proibidas','Ela crava o horror no chão e ele brota como perdição',{faz:'dProibida'}],
  ['Defender','Um círculo de cera prende as perdições',{faz:'dDefende'}],
  ['Atrasada','O manto fecha e só os olhos aparecem',{faz:'atrasada'}],...COMUNS]}
}
const VIDA=6,SANIDADE=6
const VIDAS={'Byakhee Ágil':3,'Serviçal do Abismo':4,'Tíndalos Alfa':3}
const lugares={monstro:V(0,CHAO,-1.72),monteMonstros:V(4.35,0,-1.72),monte:V(4.35,0,.62),investigador:V(-4.2,CHAO,.1),
 mesa:[-2.1,-.7,.7,2.1].map(x=>V(x,CHAO,.62))}

const carregador=new T.TextureLoader(),texturas=new Map()
const teste=new URLSearchParams(location.search).has('teste')
const guarda=globalThis.localStorage
const prefere=matchMedia('(prefers-reduced-motion: reduce)').matches
const ajustes={
 qualidade:guarda.quality==='low'?'low':'high',
 movimento:guarda.motion?guarda.motion==='reduced'||guarda.motion==='off'?'reduced':'full':prefere?'reduced':'full',
 quem:GENTE[guarda.investigadorDaCena]?guarda.investigadorDaCena:'Calvin Wright',velocidade:Number(guarda.speed)||1,corpos:guarda.monstros3d!=='off',cenas:guarda.cenasCheias!=='off',som:guarda.arkhamSound!=='off'
}

const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:teste})
renderer.toneMapping=T.NeutralToneMapping
renderer.domElement.setAttribute('aria-label','Cena de teste dos efeitos')
$('palco').prepend(renderer.domElement)
const cena=new T.Scene();cena.background=new T.Color(0x020303)
const FOV=36,camera=new T.PerspectiveCamera(FOV,1,.3,60),base=V(),rumo=new T.Quaternion()
const mov=criarMovimento()
const comum={uTempo:{value:0},uPenumbra:{value:0},
 uLuzPos:{value:Array.from({length:NUM_LUZES},()=>new T.Vector4(0,-50,0,1))},uLuzCor:{value:Array.from({length:NUM_LUZES},()=>new T.Color(0,0,0))}}
const part=criarParticulas(cena,comum.uTempo)
const amb=criarAmbiente(cena,comum,[lugares.monstro,...lugares.mesa].map(p=>({x:p.x,z:p.z,largura:LARGURA+.16,altura:ALTURA+.16})))
const lente=criarLente(renderer,cena,camera)
const numero=criarNumeros(cena,camera),magia=criarMagia(cena,comum),sol=criarSolidos(cena,comum)
const fx=criarEfeitos({mov,part,amb,camera,lente:lente.u,numero})
const estudio=criarPalco3D({cena,renderer,comum}),corpos=criarMonstros3D({cena,estudio}),pessoas=criarInvestigadores3D({cena,estudio})
const esp=await criarEspiritos(cena,comum)
criarEspeciais({fx,mov,part,amb,magia,sol,camera,lente:lente.u,numero})
const obj=criarObjetos(cena,comum),obj3=criarObjetos3(cena,comum,obj.oficina),obj4=await criarObjetos4(cena,comum,obj.oficina)
criarTempestade({fx,mov,part,amb,sol,lente:lente.u,esp,camera,numero})
criarLote2({fx,mov,part,amb,magia,obj,sol,esp,camera,lente:lente.u,numero})
criarLote3({fx,mov,part,amb,obj,obj3,sol,esp,cena,camera,numero})
criarLote4({fx,mov,part,amb,obj3,obj4,camera,numero})
criarLote5({fx,mov,part,amb,obj3,obj4,sol,cena,camera,lente:lente.u,numero})
const obj6=await criarObjetos6(cena,comum,n=>textura('/art/'+encodeURIComponent(n))),obj8=await criarObjetos8(cena,comum,obj.oficina,{mao:obj6.maos[0].geometry})
criarLote6({fx,mov,part,amb,obj,obj3,obj4,obj8,sol,cena,camera,lente:lente.u,numero})
// Compila para o mesmo tipo de tela em que o objeto vai aparecer, senão ele compila de novo no primeiro uso.
let ensaio=null
function compila(o){
 if(ajustes.qualidade==='low')return renderer.compileAsync(o,camera,cena)
 ensaio??=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})
 const antes=renderer.getRenderTarget();renderer.setRenderTarget(ensaio)
 try{return renderer.compileAsync(o,camera,cena)}finally{renderer.setRenderTarget(antes)}
}
const oz=criarObjetosZoey(cena,comum),apetrechos=criarApetrechos({estudio,compila}),op=criarObjetosPeter(cena,comum),od=await criarObjetosDiana(cena,comum,{textura:()=>textura('/art/cultistas.webp')})
const obj9=criarObjetos9(cena,comum,obj.oficina,{mao:obj6.maos[0].geometry});criarLote7({fx,mov,part,amb,obj,obj3,obj4,obj9,esp,sol,camera,lente:lente.u,numero})

// ---------- carregamento ----------
function textura(url){
 if(!texturas.has(url))texturas.set(url,carregador.loadAsync(url).then(t=>{
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());renderer.initTexture(t);return t
 }))
 return texturas.get(url)
}
const imagem=url=>new Promise((ok,erro)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>erro(Error('Imagem ausente · '+url));i.src=url})

// ---------- estado ----------
let baralho=[],monstros=[],mao=[],mesa=[null,null,null,null],monstro=null,investigador,fichaVida,fichaSanidade,fichaMonstro,fichaAmuleto
let pilha=[],pilhaMonstros=[],vida=6,sanidade=6,vidaMonstro=0,sanidadeAmuleto=4,exausto=false,ultimaArma=-1
const todas=new Set()
const nova=(d,monstro)=>{
 const c=new Carta(cena,comum,{frente:d.tFrente,verso:d.tVerso,arte:monstro?[.0,.44,1,.845]:[0,.5,1,1],foil:monstro?.35:.5,dados:d})
 todas.add(c);return c
}
const solta=c=>{c.corpo3d?.some();todas.delete(c);c.descarta()}
// Sem o modelo na pasta, ou com a opção desligada, a carta fica sozinha.
async function daCorpo(c){
 if(!ajustes.corpos||!corpos.existe(c.dados.nome))return
 c.visivel(false) // o modelo pode demorar um instante na primeira vez
 try{(await corpos.carrega(c.dados.nome,ajustes.qualidade==='low')).prepara(c)}catch(e){console.warn('Modelo 3D ausente · '+c.dados.nome,e.message)}
 c.visivel(true)
}

// ---------- investigador em 3D ----------
let heroi=null,retratos={}
async function poeHeroi(entra=true){
 if(!ajustes.corpos)return
 try{
  const c=await pessoas.carrega(ajustes.quem,ajustes.qualidade==='low')
  if(heroi&&heroi!==c)heroi.some()
  heroi=c;c.prepara(investigador);const surge=c.nasce(mov,{ao:k=>{if(k<.55)part.emite(1,()=>({p:investigador.pos.clone().add(V(sorteia(.4),sorteia(.1,1.4),.5+sorteia(.3))),v:V(sorteia(.3),sorteia(.6,2),0),vida:sorteia(.4,1),tam:sorteia(.02,.06),cor:heroi.dados.magia.map(x=>x*1.3),tipo:BRILHO,turb:.4}))}})
  if(entra){toca('nasce',{x:investigador.pos.x,v:.35});await surge}
 }catch(e){heroi=null;console.warn('Investigador em 3D ausente',e.message)}
}
const reage=(n,o)=>heroi?.reage(n,o)||0
// Durante a cena de tela cheia só a investigadora continua desenhada.
let ocultos=[]
fx.esconde=v=>{
 if(!v){for(const o of ocultos)o.visible=true;ocultos=[];return}
 ocultos=[amb.mesa,sol.malhas.at(-1),estudio.palco.folha,...[...todas].flatMap(c=>[c.raiz,c.sombra]),fichaVida.malha,fichaSanidade.malha,fichaMonstro.malha,fichaAmuleto.malha,monstro?.corpo3d?.raiz,amigo?.raiz].filter(o=>o?.visible)
 for(const o of ocultos)o.visible=false
}
// Um clique durante a cena acelera até o fim dela.
fx.velocidade=()=>{mov.velocidade=ajustes.velocidade;$('pular').hidden=true}
const pula=()=>{mov.velocidade=9}

function criarFicha(icone,tam){
 const el=document.createElement('canvas');el.width=el.height=256
 const c=el.getContext('2d'),t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 const m=new T.Mesh(new T.PlaneGeometry(tam,tam),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}))
 m.rotation.x=-Math.PI/2;m.renderOrder=6;cena.add(m)
 return {malha:m,escreve(n,ms=0){
  c.clearRect(0,0,256,256)
  const k=Math.min(236/icone.width,236/icone.height),w=icone.width*k,h=icone.height*k
  c.save();c.shadowColor='#000b';c.shadowBlur=14;c.drawImage(icone,128-w/2,128-h/2,w,h);c.restore()
  c.font='bold 138px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  c.lineWidth=20;c.strokeStyle='#160b0b';c.strokeText(n,128,138);c.fillStyle='#fff4dc';c.fillText(n,128,138)
  t.needsUpdate=true
  if(ms)mov.anima(ms,k=>m.scale.setScalar(1+Math.sin(k*Math.PI)*.55))
 }}
}
function empilha(lista,lugar,sombra){
 return Array.from({length:9},(_,i)=>{
  const c=nova(lista[0]);c.poe({pos:lugar.clone().setY(.015+i*.026).add(V(sorteia(.012),0,sorteia(.012))),quat:DEITADA,giro:Math.PI})
  c.u.uSombra.value=sombra;c.semSombra=i>0;return c
 })
}
const topo=lugar=>lugar.clone().setY(.015+9*.026)
const mostraTopo=(pilha,d)=>{pilha.at(-1).u.uVerso.value=d.tVerso}

function comeca(){
 for(const c of [...mao,...mesa,monstro])if(c)solta(c)
 mao=[];mesa=[null,null,null,null];monstro=null;vida=4;sanidade=6;sanidadeAmuleto=4;exausto=false;ultimaArma=-1
 sol.limpa();feridas();poeHeroi()
 baralho=ordem(dados.baralho);monstros=[...dados.monstros]
 mostraTopo(pilha,baralho[0]);mostraTopo(pilhaMonstros,monstros[0])
 fichaVida.escreve(vida);fichaSanidade.escreve(sanidade);fichaMonstro.malha.visible=false
 arruma();atualizaBotoes()
}
const ORDEM=['Câmera','Taco de Beisebol','Mágica Verdadeira','Tomo Místico','Lupa','Casaco de Couro','Estátua Grotesca','Pistola Automática .45','Chave Prateada','Intervenção','Derringer .41','Revólver .38','Relógio de Bolso','Encontrar Portal','Faca','Thompson .45','Secagem','Amuleto do Símbolo Ancestral','Dinamite','Aprisionar','Espingarda','Palavras de Cura',"Névoas de R'lyeh",'Tempestade de Espíritos','Perda de Vigor','Viagem Astral','Códice de Outro Mundo','Proteção de Pele','Manto Esfarrapado','Cigarreira da Sorte','Colete à Prova de Balas','Processo Alquímico','Amuleto de Fé','Analgésicos','Pé de Coelho','Página Secreta','Pergaminho Místico','Escritura do Oculto','Coragem Líquida','Kit de Primeiros Socorros','Contos de Fadas dos Irmãos Grimm','Roupas Chiques','Pedra de Proteção','Mapa de Arkham','Enciclopédia','Pimenta-do-reino','Elixir de Cura','Máscara Pálida','Amuleto da Sorte']
// As rachaduras no retrato mostram a vida que falta.
const marca=(v=vida)=>(1-v/VIDA)*2.1
const feridas=()=>{investigador.u.uFoco.value.set(.36,.3);investigador.u.uDano.value=marca()}
const ordem=l=>[...l].sort((a,b)=>ORDEM.indexOf(a.nome)-ORDEM.indexOf(b.nome))

// ---------- mão ----------
let sobre=null,arrasta=null,ocupadas=new Set()
function arruma(){
 const n=mao.length,meia=Math.tan(FOV*Math.PI/360)*6.2*camera.aspect
 const passo=n>1?Math.min(1.02,(Math.min(meia*1.5,6.2)-1.2)/(n-1)):0
 mao.forEach((c,i)=>{
  if(ocupadas.has(c)||arrasta?.carta===c)return
  const k=i-(n-1)/2,alta=c===sobre
  const x=k*passo/meia,y=alta?-.36:-.86-Math.abs(k)*Math.abs(k)*.012
  const quat=camera0().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),alta?0:-k*.045))
  c.alvo={pos:diante(alta?5.3:6.2-i*.035,x*(alta?5.3/6.2*1.12:1),y),quat,escala:alta?1.22:1,giro:0,rigidez:alta?17:11}
  c.auraAlvo=alta?1.1:.5
  c.semSombra=true
 })
}
// A mão usa a câmera em repouso, para não balançar com o tremor.
const camera0=()=>rumo.clone()
function diante(d,x,y){
 const h=Math.tan(FOV*Math.PI/360)*d
 return V(x*h*camera.aspect,y*h,-d).applyQuaternion(rumo).add(base)
}

// ---------- ações ----------
// Estas não precisam de um monstro na mesa.
const SOZINHAS=new Set(['Induzir Coragem','Clarividência','Projeção Astral','Pedra de Proteção','Mágica Verdadeira','Câmera','Enciclopédia','Elixir de Cura','Amuleto da Sorte','Caminhão de Entrega','Faça Chuva ou Faça Sol','Punhal Espiritual','Até o Fim dos Tempos','A Voz do Mensageiro','Página Secreta','Códice de Outro Mundo','Pé de Coelho','Pergaminho Místico','Tomo Místico','Escritura do Oculto','Lupa','Kit de Primeiros Socorros','Contos de Fadas dos Irmãos Grimm','Estátua Grotesca','Roupas Chiques','Palavras de Cura','Chave Prateada','Cigarreira da Sorte','Processo Alquímico','Intervenção','Relógio de Bolso','Viagem Astral','Encontrar Portal'])
const PERTO=new Set(['Induzir Coragem','Clarividência','Projeção Astral','A Fera Interior','Pedra de Proteção','Mágica Verdadeira','Mapa de Arkham','Câmera','Enciclopédia','Pimenta-do-reino','Elixir de Cura','Máscara Pálida','Amuleto da Sorte','Caminhão de Entrega','Faça Chuva ou Faça Sol','Punhal Espiritual','Até o Fim dos Tempos','A Voz do Mensageiro','Amuleto de Fé','Analgésicos','Pé de Coelho','Página Secreta','Pergaminho Místico','Tomo Místico','Escritura do Oculto','Casaco de Couro','Coragem Líquida','Lupa','Kit de Primeiros Socorros','Contos de Fadas dos Irmãos Grimm','Estátua Grotesca','Roupas Chiques','Derringer .41','Chave Prateada','Cigarreira da Sorte','Manto Esfarrapado','Colete à Prova de Balas','Processo Alquímico','Relógio de Bolso','Códice de Outro Mundo','Proteção de Pele','Viagem Astral','Encontrar Portal','Perda de Vigor'])
const serve=c=>!!c&&(!!monstro||SOZINHAS.has(c.dados.nome))
const livre=()=>mesa.findIndex(c=>!c)
const pode={
 comprar:()=>mao.length<6&&baralho.length>0,
 jogar:()=>mao.length>0&&livre()>=0,
 revelar:()=>true,
 usar:i=>i===undefined?mesa.some(serve):serve(mesa[i]),
 mostrar:()=>true,
 reacao:()=>true,
 pessoa:n=>n!==ajustes.quem,
 horror:()=>!!monstro
}
// A carta gasta se desfaz e volta para o fim do baralho.
function devolve(i,c){mesa[i]=null;baralho.push(c.dados);solta(c);pilha.forEach(p=>p.visivel(true));pilha.forEach((p,k)=>p.semSombra=k>0);mostraTopo(pilha,baralho[0])}
async function gasta(i,c){c.auraAlvo=0;await mov.anima(420,k=>c.u.uDissolve.value=k);devolve(i,c)}
const acoes={
 async comprar(){
  const d=baralho.shift(),c=nova(d);mao.push(c);ocupadas.add(c);arruma()
  if(baralho.length)mostraTopo(pilha,baralho[0]);else pilha.forEach(p=>p.visivel(false))
  await fx.comprar(c,{monte:topo(lugares.monte)})
  ocupadas.delete(c);arruma()
 },
 async jogar(c=mao[0],lugar=livre()){
  if(!mao.includes(c)||mesa[lugar])return
  mao.splice(mao.indexOf(c),1);mesa[lugar]=c;if(sobre===c)sobre=null;arruma()
  c.semSombra=false;c.casa=lugares.mesa[lugar].clone()
  await fx.jogar(c,{destino:lugares.mesa[lugar],tipo:c.dados.magia?'feitico':'item'})
  ultimaArma=lugar-1
 },
 async revelar(){
  if(monstro){const velho=monstro;monstro=null;fichaMonstro.malha.visible=false;await fx.derrotar(velho,{cor:[.2,1,.6],ms:900,rapido:true});solta(velho)}
  exausto=false
  const d=monstros.shift();monstros.push(d);mostraTopo(pilhaMonstros,monstros[0])
  const c=nova(d,true);c.casa=lugares.monstro.clone()
  await daCorpo(c)
  await fx.revelar(c,{monte:topo(lugares.monteMonstros),destino:lugares.monstro})
  if(c.corpo3d)await fx.nasce(c)
  monstro=c;vidaMonstro=VIDAS[d.nome]
  fichaMonstro.escreve(vidaMonstro,300);fichaMonstro.malha.visible=true
 },
 async usar(i){
  if(i===undefined){i=ultimaArma;do i=(i+1)%4;while(!serve(mesa[i]))}
  const c=mesa[i],f=FICHAS[c.dados.nome]||{estilo:'investida',dano:1},propria=GENTE[ajustes.quem].reacoes.find(r=>r[2]?.carta===c.dados.nome)?.[2]
  ultimaArma=i
  if(propria)return doCalvin(propria)
  if(f.usa==='amuleto')return acoes.horror()
  if(!f.usa||['cura','aprisionar','nevoas','secagem'].includes(f.usa))reage(c.dados.magia?'conjura':'gesto')
  if(f.usa==='cura'){
   if(vida>=VIDA){vida=2;fichaVida.escreve(vida,300);await mov.anima(300,k=>investigador.u.uDano.value=marca()*k)}
   const nova=Math.min(VIDA,vida+f.cura)
   return fx.cura(c,investigador,{valor:nova-vida,feridas:marca(nova),aoCurar(){vida=nova;fichaVida.escreve(vida,420);reage('alivio')}})
  }
  if(f.usa==='aprisionar'||f.usa==='nevoas'){
   if(exausto){exausto=false;await fx.apronta(monstro)}
   const fim=()=>{exausto=true}
   return f.usa==='nevoas'?fx.nevoas(c,monstro,investigador,{aoEvadir:fim}):fx.aprisionar(c,monstro,{aoPrender:fim})
  }
  const eu=heroi?.vivo&&!sozinha?heroi:null
  if(f.usa==='relogio')return fx.relogio(c,investigador,eu,{monstro})
  if(f.usa==='chave'||f.usa==='cigarreira')return fx[f.usa](c)
  if(f.usa==='alquimia')return fx.alquimia(c,investigador,eu)
  if(f.usa==='intervencao')return comOutro(o=>fx.intervencao(c,investigador,eu,o,{lugar:V(2.5,0,-.52)}))
  if(f.usa==='induzir')return comOutro(o=>fx.induzir(c,investigador,eu,o,null,{evita:2}),{p:V(2.4,CHAO,-1.35)})
  if(f.usa==='clarividencia'){const t=nova(baralho[0]||c.dados);t.visivel(false);try{await fx.clarividencia(c,investigador,eu,t)}finally{solta(t)}return}
  if(f.usa==='projecao'){await fx.projecao(c,'eu',investigador,eu,{destino:V(2.6,CHAO,-.9)});await mov.espera(2200);return fx.espectro.volta()}
  if(f.usa==='banimento'||f.usa==='atrair'){
   // Depois da cena, o monstro volta para o lugar dele na mesa.
   const m=monstro,casa=lugares.monstro.clone(),longe=V(3.3,casa.y,-1.9);fichaMonstro.malha.visible=false
   if(f.usa==='banimento')await fx.banimento(c,m,investigador,eu,{destino:longe})
   else{await m.vai(mov,{pos:longe},400);m.casa=longe.clone();await fx.atrair(c,m,investigador,eu,{rota:[V(1.6,casa.y,-1.85),casa]})}
   await mov.espera(700);m.casa=null;await m.vai(mov,{pos:casa},500);m.casa=casa;fichaMonstro.malha.visible=true;return
  }
  if(f.usa==='arruinar'){const m=monstro;fichaMonstro.malha.visible=false;await fx.arruinar(c,m,investigador,eu);monstro=null;exausto=false;solta(m);return}
  if(f.usa==='fera'){
   const m=monstro,resta=Math.max(0,vidaMonstro-f.dano),mata=!resta;if(mata)fichaMonstro.malha.visible=false
   await fx.fera(c,m,investigador,eu,{dano:f.dano,mata,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,420)}})
   if(mata){monstro=null;exausto=false;solta(m)}
   return
  }
  if(f.usa==='cacador'){
   // Marca, espera um instante e mostra o fim: a presa cai e a carta volta.
   const m=monstro,lugar=lugares.monstro.clone();await fx.cacador(c,m,investigador,eu);await mov.espera(500);fichaMonstro.malha.visible=false;await fx.derrotar(m);monstro=null;exausto=false;solta(m)
   c.casa=lugares.mesa[i].clone();return fx.presa(c,lugar,investigador,eu,{pista:true})
  }
  if(f.usa==='pedra'||f.usa==='sorte')return fx[f.usa](c)
  if(f.usa==='verdadeira'||f.usa==='camera')return fx[f.usa](c,investigador,eu)
  if(f.usa==='enciclopedia')return comOutro(o=>fx.enciclopedia(c,investigador,eu,o),{p:V(2.4,CHAO,-1.35)})
  if(f.usa==='elixir'){
   if(vida>=VIDA&&sanidade>=SANIDADE){vida=2;sanidade=3;fichaVida.escreve(vida,300);fichaSanidade.escreve(sanidade,300);await mov.anima(300,k=>investigador.u.uDano.value=marca()*k)}
   await fx.elixir(c,investigador,eu,{vida:VIDA-vida,mente:SANIDADE-sanidade,aoCurar(){vida=VIDA;sanidade=SANIDADE;fichaVida.escreve(vida,420);fichaSanidade.escreve(sanidade,420);feridas()}})
   return gasta(i,c)
  }
  if(['mapa','pimenta','mascara'].includes(f.usa)){
   if(exausto){exausto=false;await fx.apronta(monstro)}
   if(f.usa==='mapa')return fx.mapaArkham(c,monstro,investigador,eu)
   if(f.usa==='pimenta'){await fx.pimenta(c,monstro,investigador,eu,{aoEspirrar:()=>exausto=true});return gasta(i,c)}
   const m=monstro;fichaMonstro.malha.visible=false;await fx.mascara(c,m,investigador,eu);monstro=null;exausto=false;solta(m)
   return
  }
  if(['codice','pagina'].includes(f.usa))return fx[f.usa](c,investigador,eu)
  if(['pele','manto','colete'].includes(f.usa)){
   if(exausto){exausto=false;await fx.apronta(monstro)}
   return fx[f.usa](c,monstro,investigador,eu)
  }
  if(['coelho'].includes(f.usa))return fx[f.usa](c)
  if(['pergaminho','tomo','escritura','lupa'].includes(f.usa))return fx[f.usa](c,investigador,eu)
  if(['fe','coragem','analgesicos','casaco'].includes(f.usa)){
   if(exausto){exausto=false;await fx.apronta(monstro)}
   // O amuleto devolve um ponto que já faltava.
   if(f.usa==='fe'&&sanidade>=SANIDADE){sanidade=SANIDADE-1;fichaSanidade.escreve(sanidade,300)}
   return fx[f.usa](c,monstro,investigador,eu,{aoCurar:()=>ganha(1)})
  }
  if(f.usa==='kit'){
   if(vida>=VIDA){vida=3;fichaVida.escreve(vida,300);await mov.anima(300,k=>investigador.u.uDano.value=marca()*k)}
   return fx.kit(c,investigador,eu,{feridas:marca(vida+1),aoCurar(){vida++;fichaVida.escreve(vida,420)}})
  }
  if(f.usa==='contos'){
   if(sanidade>=SANIDADE){sanidade=SANIDADE-2;fichaSanidade.escreve(sanidade,300);await mov.espera(300)}
   return fx.contos(c,investigador,eu,{aoCurar:()=>ganha(1)})
  }
  if(f.usa==='estatua'){
   await fx.estatua(c,investigador,eu,{aoPerder(){sanidade=Math.max(0,sanidade-1);fichaSanidade.escreve(sanidade,420)}})
   if(!sanidade)await enlouquece()
   return
  }
  if(f.usa==='roupas'){
   const d=dados.baralho.find(d=>d.nome==='Tomo Místico'),o=nova(d);o.visivel(false)
   try{await fx.roupas(c,investigador,eu,o,{preco:4,monte:topo(lugares.monte)})}finally{solta(o)}
   return
  }
  if(f.usa==='astral'||f.usa==='portal'){
   const longe=V(2.3,CHAO,-1.35)
   await (f.usa==='astral'?fx.astral(c,investigador,eu,{rota:[V(-2.2,CHAO,-1.5),V(0,CHAO,-.35),longe]}):fx.portal(c,investigador,eu,{destino:longe}))
   // Na cena de teste, o retrato volta sozinho para o lugar dele.
   await mov.espera(700);toca('desliza',{x:0})
   await investigador.vai(mov,{pos:lugares.investigador},620,undefined,{arco:.35});toca('pousa',{x:lugares.investigador.x,v:.6})
   return
  }
  const total=VIDAS[monstro.dados.nome],resta=Math.max(0,vidaMonstro-f.dano)
  const golpe={dano:f.dano,desgaste:(1-resta/total)*.95,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}}
  if(f.usa==='secagem'){
   const m=monstro
   if(!resta)fichaMonstro.malha.visible=false
   await fx.secagem(c,m,{...golpe,mata:!resta})
   if(!resta){monstro=null;exausto=false;solta(m)}
   return
  }
  if(f.usa==='vigor'){
   const m=monstro
   if(!resta)fichaMonstro.malha.visible=false
   await fx.vigor(c,m,investigador,eu,{...golpe,mata:!resta})
   if(!resta){monstro=null;exausto=false;solta(m)}
   return
  }
  if(f.usa==='tempestade'){
   const m=monstro,especial=ajustes.cenas&&heroi?.vivo&&!sozinha&&!!heroi.dados.especial
   if(!resta)fichaMonstro.malha.visible=false
   c.auraAlvo=0
   if(!especial)reage('conjura')
   await (especial?fx.tempestadeEspecial(c,m,heroi,investigador,{...golpe,mata:!resta}):fx.tempestade(c,m,{...golpe,mata:!resta}))
   if(!resta){monstro=null;exausto=false;solta(m)}
   return perdeSanidade(f.horror)
  }
  c.auraAlvo=0
  await fx.atacar(c,monstro,{...f,...golpe})
  if(f.gasta)devolve(i,c)
  if(!resta){
   const m=monstro;monstro=null;exausto=false;fichaMonstro.malha.visible=false
   await fx.derrotar(m,{cor:f.estilo==='feitico'?[.75,.4,1]:undefined});solta(m)
  }
 },
 async horror(){
  if(exausto){exausto=false;await fx.apronta(monstro)}
  const amuleto=mesa.find(c=>c?.dados.nome==='Amuleto do Símbolo Ancestral')
  if(amuleto){
   await fx.amuleto(amuleto,monstro,investigador,{valor:2,evita:1,aoPerder(n){sanidadeAmuleto=Math.max(0,sanidadeAmuleto-n);fichaAmuleto.escreve(sanidadeAmuleto,420)}})
   if(!sanidadeAmuleto){await mov.espera(500);sanidadeAmuleto=4;fichaAmuleto.escreve(4,420)}
   return
  }
  await fx.horror(monstro,investigador,{valor:1,aoPerder(){sanidade--;fichaSanidade.escreve(sanidade,420);if(sanidade)reage('horror')}})
  if(!sanidade)await enlouquece()
 },
 // Troca o investigador da mesa.
 async pessoa(nome){
  guarda.investigadorDaCena=ajustes.quem=nome;painelDaPessoa();vida=4;sanidade=6;fichaVida.escreve(vida);fichaSanidade.escreve(sanidade);feridas()
  // As cartas próprias de quem saiu vão embora.
  for(const [i,c] of mesa.entries())if(c&&dados.proprias.includes(c.dados)){mesa[i]=null;solta(c)}
  await troca(true,true);await troca(false)
 },
 // Painel da pessoa.
 async reacao(nome){
  const [,texto,propria]=GENTE[ajustes.quem].reacoes.find(r=>r[0]===nome);escreveLegenda(nome,texto)
  if(!heroi?.vivo)await poeHeroi()
  if(nome==='Sofre horror')return monstro?acoes.horror():fx.horror(investigador,investigador,{valor:1,aoPerder(){sanidade--;fichaSanidade.escreve(sanidade,420);if(sanidade)reage('horror')}}).then(()=>sanidade?null:enlouquece())
  if(propria)return doCalvin(propria)
  if(nome==='Tempestade de Espíritos'){sozinha=false;const v=ajustes.cenas;ajustes.cenas=true;await acoes.mostrar(nome,true);ajustes.cenas=v;return}
  if(nome==='Enlouquece'){const n=sanidade;sanidade=0;fichaSanidade.escreve(0,420);numero(mov,'−'+n,investigador.pos.clone().add(V(0,1,0)),'#7fc4ff',1.2);return enlouquece()}
  if(nome==='Morre')vida=1
  await fx.fere(monstro,investigador,heroi,{fatal:vida<=1,aoAcertar(){vida--;fichaVida.escreve(vida,420);mov.anima(260,k=>investigador.u.uDano.value=mistura(marca(vida+1),marca(),k))}})
  if(vida<=0){await fx.morre(investigador,heroi);vida=4;fichaVida.escreve(vida,420);feridas();await poeHeroi()}
 },
 // Painel: põe na mesa o que faltar, sem cerimônia, e usa a carta.
 async mostrar(nome,especial=false){
  if(!especial)legenda(nome)
  const comMonstro=!SOZINHAS.has(nome)||nome==='Relógio de Bolso'
  // No painel da direita, a Tempestade aparece como qualquer outro investigador a usaria.
  const outro=nome==='Tempestade de Espíritos'&&!especial
  if(outro)await troca(true)
  const i=await garante(nome,comMonstro)
  await acoes.usar(i)
  if(outro)await troca(false)
 }
}
// Põe na mesa o que faltar e devolve o lugar da carta. Sem nome, cuida só do monstro.
async function garante(nome,comMonstro){
 const cai=async(c,p)=>{
  c.casa=p.clone();c.poe({pos:p.clone().add(V(0,1.5,.2)),quat:DEITADA,escala:1.05,giro:0}).atualiza(0)
  toca('desliza',{x:p.x});await c.vai(mov,{pos:p,escala:1},240,k=>k*k);toca('pousa',{x:p.x});mov.sacode(.15)
 }
 const postos=[]
 if(!monstro&&comMonstro){
  const d=monstros.shift();monstros.push(d);mostraTopo(pilhaMonstros,monstros[0])
  const c=nova(d,true);exausto=false;postos.push(daCorpo(c).then(()=>cai(c,lugares.monstro)).then(()=>c.corpo3d&&fx.nasce(c,{vel:1.35})).then(()=>{monstro=c;vidaMonstro=VIDAS[d.nome];fichaMonstro.escreve(vidaMonstro,300);fichaMonstro.malha.visible=true}))
 }
 let i=!nome?0:mesa.findIndex(c=>c?.dados.nome===nome)
 if(i<0){
  const daMao=mao.find(c=>c.dados.nome===nome)
  // Quando a ação é em volta do investigador, a carta fica mais longe dele.
  i=PERTO.has(nome)&&[2,3].find(k=>!mesa[k])||livre();if(i<0){i=proximo++%4;solta(mesa[i])}
  if(daMao)mao.splice(mao.indexOf(daMao),1)
  const d=[...dados.baralho,...dados.proprias].find(d=>d.nome===nome),c=daMao||nova(d),k=baralho.indexOf(d)
  if(k>=0){baralho.splice(k,1);if(baralho.length)mostraTopo(pilha,baralho[0])}
  c.semSombra=false;c.auraAlvo=0;mesa[i]=c;arruma();postos.push(cai(c,lugares.mesa[i]))
 }
 await Promise.all(postos)
 if(postos.length)await mov.espera(160)
 return i
}
// As ações do Calvin, da Zoey, do Peter e da Stella. Cada efeito recebe a carta, quem age e o que mudar na mesa.
async function doCalvin({carta:nome,faz}){
 const i=await garante(nome,/ataca|zCruz|zQuebra|pSo/i.test(faz)),c=nome&&mesa[i],eu=heroi?.vivo?heroi:null
 const perde=()=>{sanidade=Math.max(0,sanidade-1);fichaSanidade.escreve(sanidade,420)}
 if(faz==='ataca'){
  const m=monstro,resta=Math.max(0,vidaMonstro-2)
  if(exausto){exausto=false;await fx.apronta(m)}
  if(!resta)fichaMonstro.malha.visible=false
  await fx.punhalAtaca(c,m,investigador,eu,{dano:2,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,mata:!resta,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}})
  if(!resta){monstro=null;exausto=false;solta(m)}
  return
 }
 if(faz==='atrasada'){if(!eu)return;eu.espera('atrasada');const volta=fx.mapa.olhar(investigador.pos.clone(),...(ajustes.quem==='Diana Stanley'?[[.1,2.5,3.3],[.1,.5,.1]]:[[.2,4.4,2.5],[0,.95,-.25]]),{ms:900,fov:36});await mov.espera(ajustes.quem==='Diana Stanley'?8300:6400);if(eu.vivo)eu.espera('repouso');return volta(900)}
 if(/^[dpsz][A-Z]/.test(faz)&&!eu)return
 if(/^d[A-Z]/.test(faz))return daDiana(faz,c,eu)
 if(/^s[A-Z]/.test(faz))return daStella(faz,c,eu)
 if(/^p[A-Z]/.test(faz))return doPeter(faz,eu)
 if(['zAtaca','zCruz','zQuebra'].includes(faz)){
  const m=monstro,dano=faz==='zAtaca'?2:1,resta=Math.max(0,vidaMonstro-dano),conta={dano,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,mata:!resta,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}}
  if(exausto){exausto=false;await fx.apronta(m)}
  if(!resta)fichaMonstro.malha.visible=false
  if(faz==='zAtaca')await fx.facaAtaca(m,investigador,eu,{...conta,encantada:eu.encanto>0})
  else{eu.semCruz=false;await fx.crucifixo(c,m,investigador,eu,{...conta,vida:faz==='zCruz'?2:0});if(eu.semCruz){await mov.espera(900);eu.semCruz=false;eu.cruz(true)}}
  if(!resta){monstro=null;exausto=false;solta(m)}
  return
 }
 if(faz==='zDefende')return fx.facaDefende(investigador,eu,{fichas:[V(-2.75,CHAO,-1.05),V(-2.35,CHAO,-.05)]})
 if(faz==='zEnfeitica')return fx.armaEnfeitica(c,investigador,eu)
 if(faz==='zRerrola')return fx.encantoDados(c,{valores:[2,5,1,3,4],quais:[0,2,3],novos:[6,4,5],corpo:eu})
 if(faz==='zChamado')return fx.chamado(investigador,eu)
 if(faz==='defende')return fx.punhalDefende(c,investigador,eu,{fichas:[V(-2.55,CHAO,-1.25),V(-1.75,CHAO,-.35)]})
 if(faz==='fim')return fx.fimDosTempos(c,investigador,eu,{dano:1,horror:1,cheia:ajustes.cenas,anexos:[...todas]})
 if(faz==='acerto')return fx.fimAlivia(c,investigador,eu)
 if(faz==='voz'){await fx.vozDoMensageiro(c,investigador,eu,{aoPerder:perde});if(!sanidade)await enlouquece();return}
 if(faz==='amigo')return comOutro((o,ele)=>fx.amigoDeVerdade(investigador,eu,o,ele,{dano:1,horror:1,aoTrocar(){vida=Math.max(1,vida-1);fichaVida.escreve(vida,420);sanidade=Math.min(SANIDADE,sanidade+1);fichaSanidade.escreve(sanidade,420);feridas()}}),{nome:Object.keys(GENTE).find(n=>n!==ajustes.quem),p:V(.9,CHAO,-.35)})
}
// A Diana. Na tempestade, o espaço escolhido é o lado do monstro.
async function daDiana(faz,c,eu){
 const casa=lugares.investigador,aqui=(...l)=>l.map(([x,z])=>casa.clone().add(V(x,0,z)).setY(CHAO))
 if(faz==='dAmuleto')return fx.amuletoRoubado(investigador,eu,{aoGanhar(){sanidade=Math.max(0,sanidade-1);fichaSanidade.escreve(sanidade,420)}})
 if(faz==='dDefende')return fx.dianaDefende(investigador,eu,{fichas:aqui([1.35,.9],[1.75,-.2]),espolio:true})
 if(faz==='dProibida')return fx.praticasProibidas(investigador,eu,{fichas:aqui([1.15,.55],[-.95,.85])})
 if(faz==='dObscuro')return fx.conhecimentoObscuro(c,investigador,eu,{valores:[4,2,6,3],quais:[0,3],novos:[5,4],fontes:aqui([.9,.7],[-.8,.8])})
 if(faz==='dAtaca'){
  const m=monstro,resta=Math.max(0,vidaMonstro-1)
  if(exausto){exausto=false;await fx.apronta(m)}
  if(!resta)fichaMonstro.malha.visible=false
  await fx.dianaAtaca(m,investigador,eu,{dano:1,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,mata:!resta,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}})
  if(!resta){monstro=null;exausto=false;solta(m)}
  return
 }
 if(faz==='dRaios'){
  const m=monstro,resta=Math.max(0,vidaMonstro-2),p=V(m?.pos.x??.4,CHAO,(m?.pos.z??-.6)+1.35)
  if(exausto){exausto=false;if(m)await fx.apronta(m)}
  if(m&&!resta)fichaMonstro.malha.visible=false
  await fx.chameATempestade(investigador,eu,{destino:p,ficha:p,alvos:m?[{alvo:m,dano:2,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,mata:!resta}]:[],aoAcertar(){if(m){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}}})
  await mov.espera(500);fx.mapa.recolhe();if(m&&!resta){monstro=null;exausto=false;solta(m)}
 }
}
// O Peter e o Duque. Sem o Duque, ele luta só com o violão.
async function doPeter(faz,eu){
 const aqui=(...l)=>l.map(([x,z])=>lugares.investigador.clone().add(V(x,0,z)).setY(CHAO))
 if(faz==='pAtaca'||faz==='pSo'){
  const m=monstro,dano=faz==='pAtaca'?2:1,resta=Math.max(0,vidaMonstro-dano)
  if(exausto){exausto=false;await fx.apronta(m)}
  if(!resta)fichaMonstro.malha.visible=false
  eu.poeDuque(faz==='pAtaca')
  try{await fx.duplaAtaca(m,investigador,eu,{dano,desgaste:(1-resta/VIDAS[m.dados.nome])*.95,mata:!resta,aoAcertar(){vidaMonstro=resta;fichaMonstro.escreve(resta,360)}})}finally{eu.poeDuque(true)}
  if(!resta){monstro=null;exausto=false;solta(m)}
  return
 }
 if(faz==='pDefende')return fx.violaoDefende(investigador,eu,{fichas:aqui([1.55,.75],[1.95,-.3]),espolio:true})
 if(faz==='pPechincha'){
  const d=dados.baralho.find(d=>d.nome==='Cigarreira da Sorte')||dados.baralho.find(d=>!d.magia),item=new Carta(cena,comum,{frente:d.tFrente,verso:d.tVerso,arte:[0,.5,1,1],foil:.35});todas.add(item)
  item.poe({pos:lugares.investigador.clone().add(V(3,2,-2)),quat:DEITADA,escala:.05});item.casa=item.pos.clone();item.semSombra=true
  try{return await fx.pechincha(item,investigador,eu,{preco:2})}finally{solta(item)}
 }
 if(faz==='pAndarilho'||faz==='pVolta')return fx.andarilho(investigador,eu,{nome:'Praça da Independência',caminho:[V(-1.4,0,.5),V(.6,0,-.1),V(2.6,0,.35)],cheia:faz==='pAndarilho'&&ajustes.cenas})
 if(faz==='pSonhos')return fx.sonhosSombrios(investigador,eu,{nome:'Influência',cheia:ajustes.cenas})
 if(faz==='pViolao')return comOutro((o,ela)=>fx.violaoDoPeter(investigador,eu,{alvos:[{pos:investigador.pos.clone(),corpo:eu,cor:eu.dados.magia.map(v=>v*1.6),peito:()=>eu.pingente()},{pos:o.pos.clone(),corpo:ela,cor:ela?.dados.magia.map(v=>v*1.6),peito:ela&&(()=>ela.pingente()),carta:o}]}),{nome:'Agnes Baker',p:V(-1.95,CHAO,-.35)})
}
// A Stella precisa do caminhão e do cais, que chegam depois da mesa.
async function daStella(faz,c,eu){
 const casa=lugares.investigador,ficha=n=>textura('/art/'+encodeURIComponent(n)+'.webp').catch(()=>null)
 if(!ajustes.corpos)return
 await fx.trazCorreio(ajustes.qualidade==='low')
 // Ela vai de um lado ao outro da mesa e volta, com quem aceitar a carona.
 const passeia=async(destino,{titulo,o,corpo}={})=>{
  const anda=(q,p)=>{q.pos.set(p.x,p===casa?casa.y:CHAO+(q===o?.03:.05),p.z)},lado=V(-1.15,0,.35)
  const viagem=(de,ate,o0,o1,titulo)=>fx.passeioDeCaminhao(investigador,eu,{titulo,pontos:[de.clone(),V(-1.5,CHAO,.25),V(.2,CHAO,.1),ate.clone()].sort((a,b)=>(a.x-b.x)*Math.sign(ate.x-de.x)),aoMover:p=>anda(investigador,p),passageiros:corpo?.vivo?[{corpo,de:o0.clone(),ate:o1.clone(),aoMover:p=>anda(o,p)}]:[]})
  const p0=o?.pos.clone(),p1=destino.clone().add(lado)
  try{await viagem(casa,destino,p0,p1,titulo);await mov.espera(500);await viagem(destino,casa,p1,p0)}
  finally{eu.solta?.();corpo?.solta?.();anda(investigador,casa)}
 }
 if(faz==='sTrabalho')return passeia(V(1.8,CHAO,-.05),{titulo:'A Trabalho!'})
 if(faz==='sCarona')return comOutro((o,corpo)=>passeia(V(1.8,CHAO,-.05),{o,corpo}),{nome:'Agnes Baker',p:V(-2.45,CHAO,.2)})
 if(faz==='sRota')return fx.rotaDeEntregas(investigador,eu,{nome:'Influência',icone:await ficha('Influência')})
 if(faz==='sChuva')return fx.chuvaOuSol(investigador,eu,{icone:await ficha('Determinação')})
 if(faz==='sBrumas')return fx.brumas(investigador,eu,{cheia:ajustes.cenas})
 if(faz==='sBrumas2')return fx.brumas(investigador,eu,{cheia:false,lado:1})
 if(faz==='sDefende')return fx.devolve(investigador,eu,{fichas:[V(-2.95,CHAO,.75),V(-2.5,CHAO,-.25)]})
}
// Um segundo investigador entra na mesa só enquanto a ação dura.
// nome: se for alguém com modelo 3D, vem de corpo inteiro.
let amigo=null
async function comOutro(age,{nome,p=V(2.5,CHAO,-1.75)}={}){
 const o=new Carta(cena,comum,{frente:nome&&retratos[nome]||retratos.outro,verso:investigador.u.uVerso.value,foil:.25,dados:{nome:nome||'outro'},...(nome?{largura:1.75,altura:1.75,moldura:1}:{})}),longe=p.clone().add(V(1.6,.6,-2.6));todas.add(o)
 o.casa=p;o.poe({pos:longe,quat:DEITADA,escala:.8,giro:0}).atualiza(0);toca('desliza',{x:p.x})
 const c=nome&&ajustes.corpos?await pessoas.carrega(nome,ajustes.qualidade==='low').catch(()=>null):null
 await o.vai(mov,{pos:p},420,undefined,{arco:.3});toca('pousa',{x:p.x,v:.6})
 if(c){amigo=c;c.prepara(o);c.vira=-.5;await c.nasce(mov)}
 try{await age(o,c)}finally{if(c){await c.desfaz(mov,600);amigo=null};toca('desliza',{x:p.x});await o.vai(mov,{pos:longe},420,k=>k*k);solta(o)}
}
let sozinha=false // quem usa a carta não é a pessoa da cena
async function troca(v,meia=false){
 sozinha=v
 if(v&&heroi?.vivo)await heroi.desfaz(mov,500)
 if(meia)return
 const u=investigador.u;toca('desliza',{x:investigador.pos.x})
 await investigador.vai(mov,{giro:Math.PI/2,pos:investigador.pos.clone().setY(.5)},170)
 u.uFrente.value=v?retratos.outro:retratos[ajustes.quem]
 await investigador.vai(mov,{giro:0,pos:lugares.investigador},170)
 toca('pousa',{x:investigador.pos.x,v:.6})
 if(!v)await poeHeroi()
}
const ganha=n=>{sanidade=Math.min(SANIDADE,sanidade+n);fichaSanidade.escreve(sanidade,420)}
async function perdeSanidade(n){
 if(!n)return
 sanidade=Math.max(0,sanidade-n);fichaSanidade.escreve(sanidade,420);numero(mov,'−'+n,investigador.pos.clone().add(V(0,1,0)),'#7fc4ff',1);toca('pulsa',{x:investigador.pos.x,v:.6})
 if(!sanidade)await enlouquece()
}
async function enlouquece(){
 if(heroi?.vivo)await fx.enlouquece(investigador,heroi);else await mov.espera(500)
 sanidade=6;fichaSanidade.escreve(6,420)
}
let proximo=0,fimLegenda
function legenda(nome){const l=LOTE.find(x=>x[0]===nome);if(l)escreveLegenda(...l)}
function escreveLegenda(nome,texto){
 $('legenda').replaceChildren(Object.assign(document.createElement('b'),{textContent:nome}),Object.assign(document.createElement('span'),{textContent:texto}))
 $('legenda').hidden=false;fimLegenda=mov.tempo+4.2
}
let fila=Promise.resolve(),esperando=0,sequencia=false
const ocupada=()=>esperando>0
function pede(nome,...args){
 if(sequencia||esperando>2)return
 return poeNaFila(nome,...args)
}
function poeNaFila(nome,...args){
 esperando++;atualizaBotoes()
 fila=fila.then(()=>nome==='comeca'?comeca():pode[nome](...args)&&acoes[nome](...args)).catch(e=>{console.error(e);avisa('O efeito falhou · '+e.message)}).then(()=>{esperando--;brilhaProntas();atualizaBotoes()})
 return fila
}
async function tudo(){
 if(sequencia){sequencia=false;atualizaBotoes();return}
 sequencia=true;atualizaBotoes()
 const roteiro=[['comeca'],['revelar'],['comprar'],['comprar'],['jogar'],['jogar'],...LOTE.filter(([n])=>dados.baralho.some(d=>d.nome===n)).map(([n])=>['mostrar',n]).sort((a,b)=>(a[1]==='Dinamite')-(b[1]==='Dinamite')),...GENTE[ajustes.quem].reacoes.map(([n])=>['reacao',n])]
 for(const [nome,arg] of roteiro){
  if(!sequencia)break
  const v=typeof arg==='function'?arg():arg
  await poeNaFila(nome,...(v===undefined?[]:[v]))
  await mov.espera(nome==='comprar'?40:260)
 }
 sequencia=false;atualizaBotoes()
}
function brilhaProntas(){for(const c of mesa)if(c){c.uAura.uCorAura.value.setRGB(...(monstro?[1,.45,.14]:[1,.62,.2]));c.auraAlvo=monstro?.55:0}}

// ---------- interface ----------
const dicas={
 inicio:'Clique em Revelar ou no baralho de monstros para começar.',
 mao:'Arraste uma carta da mão para a mesa, ou clique nela.',
 ataque:'Clique em uma carta da mesa para usar. Clique no monstro para o horror.',
 compra:'Clique no baralho verde ou roxo para comprar.'
}
function atualizaBotoes(){
 for(const b of document.querySelectorAll('[data-acao]'))b.disabled=sequencia||!ocupada()&&!pode[b.dataset.acao]()
 for(const b of document.querySelectorAll('#lote button,#pessoa button'))b.disabled=sequencia
 $('tudo').textContent=sequencia?'Parar':'Ver tudo';$('comeca').disabled=sequencia
 $('dica').textContent=sequencia?'':monstro&&mesa.some(Boolean)?dicas.ataque:mao.length?dicas.mao:monstro?dicas.compra:dicas.inicio
}
let relogioAviso
function avisa(t){$('aviso').textContent=t;$('aviso').hidden=false;clearTimeout(relogioAviso);relogioAviso=setTimeout(()=>$('aviso').hidden=true,6000)}
for(const b of document.querySelectorAll('[data-acao]'))b.onclick=()=>pede(b.dataset.acao)
$('tudo').onclick=tudo
for(const [nome] of LOTE){const b=document.createElement('button');b.textContent=nome;b.onclick=()=>pede('mostrar',nome);$('lote').append(b)}
// O painel da pessoa: um botão para cada investigador em 3D e as reações de quem está na mesa.
function painelDaPessoa(){
 const p=$('pessoa');p.setAttribute('aria-label',ajustes.quem);p.replaceChildren()
 const quem=document.createElement('div');quem.className='quem'
 for(const n of Object.keys(GENTE)){const b=document.createElement('button');b.textContent=n.split(' ')[0];b.setAttribute('aria-pressed',n===ajustes.quem);b.onclick=()=>pede('pessoa',n);quem.append(b)}
 p.append(quem);for(const [nome] of GENTE[ajustes.quem].reacoes){const b=document.createElement('button');b.textContent=nome;b.onclick=()=>pede('reacao',nome);p.append(b)}
}
painelDaPessoa()
$('comeca').onclick=()=>pede('comeca')
$('corpos').onchange=()=>{ajustes.corpos=$('corpos').checked;guarda.monstros3d=ajustes.corpos?'on':'off';if(ajustes.corpos){daCorpoAgora();poeHeroi()}else{monstro?.corpo3d?.some();heroi?.some()}}
$('cenas').onchange=()=>{ajustes.cenas=$('cenas').checked;guarda.cenasCheias=ajustes.cenas?'on':'off'}
async function daCorpoAgora(){const c=monstro;if(!c||c.corpo3d||ocupada())return;await daCorpo(c);if(c.corpo3d&&c===monstro)fx.nasce(c,{vel:1.35})}
// Troca de qualidade: já busca o modelo daquela versão, para o próximo monstro não esperar.
const adianta=()=>{if(ajustes.corpos)for(const d of dados.monstros||[])if(corpos.existe(d.nome))corpos.carrega(d.nome,ajustes.qualidade==='low').catch(()=>{});if(heroi?.vivo&&!ocupada())poeHeroi(false)}
const teclas={1:'comprar',2:'jogar',3:'revelar',4:'usar',5:'horror'}
addEventListener('keydown',e=>{
 if(fx.cine.ativo){pula();return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT)$/.test(e.target.tagName))return
 if(teclas[e.key])pede(teclas[e.key]);else if(e.key==='0')tudo()
})
function aplica(){
 mov.velocidade=ajustes.velocidade
 fx.calmo=mov.semTremor=ajustes.movimento==='reduced'
 som.ligado=ajustes.som
 part.densidade=ajustes.qualidade==='low'?.45:fx.calmo?.6:1
 $('qualidade').value=ajustes.qualidade;$('movimento').value=ajustes.movimento;$('velocidade').value=String(ajustes.velocidade);$('som').checked=ajustes.som;$('corpos').checked=ajustes.corpos;$('cenas').checked=ajustes.cenas
 estudio.sombras(ajustes.qualidade==='low')
 tamanho()
}
for(const [id,campo,chave,le] of [['qualidade','qualidade','quality',e=>e.value],['movimento','movimento','motion',e=>e.value],['velocidade','velocidade','speed',e=>+e.value],['som','som','arkhamSound',e=>e.checked]])
 $(id).onchange=()=>{ajustes[campo]=le($(id));guarda[chave]=id==='som'?ajustes.som?'on':'off':id==='movimento'&&ajustes.movimento==='full'?'on':ajustes[campo];aplica();if(id==='qualidade')adianta()}

// ---------- mouse e toque ----------
const raio=new T.Raycaster(),ponto=new T.Vector2(9,9),plano=new T.Plane(),toque=V()
const noPlano=d=>{raio.setFromCamera(ponto,camera);plano.setFromNormalAndCoplanarPoint(V(0,0,1).applyQuaternion(rumo),diante(d,0,0));return raio.ray.intersectPlane(plano,toque)}
// Na mão, vale a posição de repouso das cartas. Assim a carta erguida não foge do cursor.
function naMao(){
 if(!mao.length)return null
 const limite=sobre?.12:-.5
 if(ponto.y>limite)return null
 let melhor=null,dist=9
 const n=mao.length,meia=Math.tan(FOV*Math.PI/360)*6.2*camera.aspect,passo=n>1?Math.min(1.02,(Math.min(meia*1.5,6.2)-1.2)/(n-1)):0
 mao.forEach((c,i)=>{const d=Math.abs((i-(n-1)/2)*passo/meia-ponto.x);if(d<dist&&!ocupadas.has(c)){dist=d;melhor=c}})
 return dist*meia<Math.max(passo/2,.62)?melhor:null
}
function sob(){
 const c=naMao();if(c)return {tipo:'mao',carta:c}
 raio.setFromCamera(ponto,camera)
 const alvos=[...mesa,monstro,investigador,...pilha.slice(-1),...pilhaMonstros.slice(-1)].filter(c=>c?.raiz.visible)
 const h=raio.intersectObjects(alvos.map(c=>c.corpo),false)[0]
 if(!h)return null
 const carta=h.object.userData.carta
 return {tipo:pilha.includes(carta)?'monte':pilhaMonstros.includes(carta)?'monstros':carta===monstro?'monstro':carta===investigador?'investigador':'mesa',carta,local:carta.corpo.worldToLocal(h.point.clone())}
}
let inclinada
function move(e){
 const r=renderer.domElement.getBoundingClientRect()
 ponto.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
 if(arrasta){
  if(!arrasta.saiu&&Math.hypot(e.clientX-arrasta.x,e.clientY-arrasta.y)>8){arrasta.saiu=true;toca('pega')}
  if(arrasta.saiu){
   const c=arrasta.carta,p=noPlano(5.4).clone()
   c.inclinaAlvo.set(limita((c.pos.y-p.y)*.9,-.5,.5),limita((p.x-c.pos.x)*.9,-.6,.6))
   c.alvo={pos:p,quat:camera0(),escala:.95,giro:0,rigidez:20};c.auraAlvo=1.3
  }
  return
 }
 const a=sob(),antes=sobre
 sobre=a?.tipo==='mao'?a.carta:null
 if(sobre!==antes){if(sobre)toca('pega');arruma()}
 if(inclinada&&inclinada!==a?.carta){inclinada.inclinaAlvo.set(0,0);inclinada=null}
 if(a&&!fx.calmo&&(a.tipo==='mao'||!ocupada()&&['mesa','monstro','investigador'].includes(a.tipo))){
  inclinada=a.carta
  if(a.tipo==='mao'){const p=noPlano(5.3);inclinada.inclinaAlvo.set(limita(-(p.y-a.carta.pos.y)*.22,-.3,.3),limita((p.x-a.carta.pos.x)*.4,-.4,.4))}
  else inclinada.inclinaAlvo.set(-a.local.y*.13,a.local.x*.2)
 }
 renderer.domElement.style.cursor=a&&a.tipo!=='investigador'?'pointer':'default'
}
const tela=renderer.domElement
tela.addEventListener('pointermove',move)
tela.addEventListener('pointerdown',e=>{
 if(e.button)return
 if(fx.cine.ativo){pula();return}
 move(e)
 const a=sob()
 if(!a||sequencia)return
 if(a.tipo==='mao'){arrasta={carta:a.carta,x:e.clientX,y:e.clientY,saiu:false};tela.setPointerCapture(e.pointerId)}
 else if(a.tipo==='monte')pede('comprar')
 else if(a.tipo==='monstros')pede('revelar')
 else if(a.tipo==='monstro')pede('horror')
 else if(a.tipo==='mesa')pede('usar',mesa.indexOf(a.carta))
})
function larga(cancela){
 if(!arrasta)return
 const {carta,saiu}=arrasta;arrasta=null;carta.inclinaAlvo.set(0,0)
 if(!cancela&&(!saiu||ponto.y>-.42)){
  let lugar=livre()
  if(saiu){raio.setFromCamera(ponto,camera);const p=raio.ray.intersectPlane(new T.Plane(V(0,1,0),0),V());if(p)lugar=mesa.map((c,i)=>[c?99:Math.abs(lugares.mesa[i].x-p.x),i]).sort((a,b)=>a[0]-b[0])[0][1]}
  if(lugar<0||mesa[lugar])avisa('A mesa está cheia. Use Recomeçar para limpar.')
  else{ocupadas.add(carta);pede('jogar',carta,lugar)?.then(()=>{ocupadas.delete(carta);arruma()})??ocupadas.delete(carta)}
 }
 arruma()
}
tela.addEventListener('pointerup',()=>larga(false))
tela.addEventListener('pointercancel',()=>larga(true))
tela.addEventListener('pointerleave',()=>{if(!arrasta){ponto.set(9,9);sobre=null;arruma()}})

// ---------- quadro ----------
function tamanho(){
 const w=$('palco').clientWidth,h=$('palco').clientHeight,eco=ajustes.qualidade==='low',dpr=eco?1:Math.min(1.75,devicePixelRatio)
 renderer.setPixelRatio(dpr);renderer.setSize(w,h);lente.tamanho(w,h,dpr)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 const t=Math.tan(FOV*Math.PI/360),d=Math.max(6.5/(2*t),10.9/(2*t*camera.aspect))
 base.copy(V(0,.86,.51).normalize().multiplyScalar(d)).add(V(0,0,ALVO))
 camera.position.copy(base);camera.lookAt(0,0,ALVO);rumo.copy(camera.quaternion)
 arruma()
}
let poeiraEm=0,relogio=0
const mira=new T.Matrix4(),giroMira=new T.Quaternion(),giroRola=new T.Quaternion()
som.agora=()=>relogio
function posiciona(){
 // O tremor entra depois das molas, só na câmera.
 const f=mov.tremor**2,t=mov.tempo*31
 camera.position.copy(base);camera.quaternion.copy(rumo)
 if(fx.foco.k)camera.position.lerp(V(0,0,camera.position.distanceTo(fx.foco.p)*.35).applyQuaternion(rumo).add(fx.foco.p),fx.foco.k)
 const cine=fx.cine,abre=mistura(FOV,cine.fov,cine.k)
 if(cine.k){
  camera.position.lerp(cine.pos,cine.k);mira.lookAt(cine.pos,cine.alvo,V(0,1,0));camera.quaternion.slerp(giroMira.setFromRotationMatrix(mira).multiply(giroRola.setFromAxisAngle(V(0,0,1),cine.rola)),cine.k)
 }
 if(camera.fov!==abre){camera.fov=abre;camera.updateProjectionMatrix()}
 if($('pular').hidden===cine.ativo&&mov.velocidade<9)$('pular').hidden=!cine.ativo
 if(f>0){
  camera.position.add(V(Math.sin(t*1.1)+Math.sin(t*2.3),Math.sin(t*1.7+1),Math.cos(t*1.3)).multiplyScalar(.085*f))
  camera.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,Math.sin(t*.9)*.014*f)))
 }
 camera.updateMatrixWorld()
}
fx.enquadra=posiciona
function passo(real){
 relogio+=real
 const passou=mov.passo(real);comum.uTempo.value=lente.u.uTempo.value=mov.tempo
 const dt=real*mov.velocidade
 if(mov.tempo>poeiraEm){
  poeiraEm=mov.tempo+.13
  part.emite(1,()=>({p:V(sorteia(6),sorteia(.3,3.4),sorteia(3.6)),v:V(sorteia(.12),sorteia(.02,.12),sorteia(.1)),vida:sorteia(4,7),tam:sorteia(.012,.028),cor:[.7,.55,.32],tipo:BRILHO,turb:.05}))
 }
 for(const c of todas)c.atualiza(dt)
 sol.passo(dt);corpos.passo(dt);heroi?.passo(passou);amigo?.passo(passou);for(const c of [heroi,amigo])if(c)apetrechos.passo(c,passou);fx.zoey?.passo([heroi].filter(c=>c?.vivo&&c.dados.arquivo==='zoey'));fx.peter?.passo([heroi].filter(c=>c?.vivo&&c.dados.arquivo==='peter'));esp.passo(passou);fx.stella.passo(passou);fx.espectro.passo();chamaDaMao(dt)
 const a=mesa.findIndex(c=>c?.dados.nome==='Amuleto do Símbolo Ancestral'),ca=mesa[a]
 fichaAmuleto.malha.visible=a>=0&&ca.pos.y<.1
 if(a>=0)fichaAmuleto.malha.position.set(lugares.mesa[a].x+.42,.05,lugares.mesa[a].z+.8)
 if(fimLegenda&&mov.tempo>fimLegenda){fimLegenda=0;$('legenda').hidden=true}
 posiciona()
}
// A chama verde que a Agnes mantém na mão em repouso.
let forcaChama=0
function chamaDaMao(dt){
 if(fx.cine.ativo||!heroi)return
 const quer=heroi.dados.especial&&heroi.vivo&&heroi.raiz.visible&&heroi.raiz.scale.x>.9&&!heroi.u.uDissolve.value&&/repouso|entrada|conjura/.test(heroi.clipe)&&!heroi.u.uForma.value?heroi.clipe==='conjura'?1:.62:0
 forcaChama+=(quer-forcaChama)*(1-Math.exp(-dt*6))
 fx.chama.material.uniforms.uForca.value=forcaChama*(1-comum.uPenumbra.value*.3)
 if(forcaChama<.01)return
 fx.chama.quaternion.copy(rumo);fx.chama.scale.setScalar(.4+forcaChama*.1)
 // O pé da chama fica um pouco abaixo do meio do plano, então ele sobe para nascer na palma.
 fx.chama.position.copy(heroi.maoD()).add(V(0,.33,.1).applyQuaternion(rumo).multiplyScalar(fx.chama.scale.x))
 if(mov.tempo>fagulha){fagulha=mov.tempo+.09;part.emite(1,()=>({p:fx.chama.position.clone().add(V(sorteia(.05),0,0)),v:V(sorteia(.12),sorteia(.25,.7),sorteia(.1)),vida:sorteia(.4,.9),tam:sorteia(.008,.02),cor:[.3,1.7,1],tipo:BRILHO,turb:.12}))}
}
let fagulha=0
function desenha(){
 const eco=ajustes.qualidade==='low',v=$('veu')
 // Sem a lente, a versão econômica usa um véu simples por cima da tela.
 v.style.opacity=eco?lente.u.uHorror.value:0
 if(eco)renderer.render(cena,camera);else lente.render()
}
let ultimo=0,quadros=0,soma=0
function quadro(agora){
 requestAnimationFrame(quadro)
 const d=(agora-ultimo)/1000;ultimo=agora
 if(d>0&&d<1){quadros++;soma+=d}
 if(soma>.5){$('fps').textContent=Math.round(quadros/soma)+' quadros/s';quadros=soma=0}
 passo(Math.min(.05,Math.max(0,d)));desenha()
}

// ---------- início ----------
const dados={}
try{
 const r=await fetch('/cartas.json');if(!r.ok)throw Error('A lista de cartas não respondeu.')
 const j=await r.json()
 for(const [k,lista] of Object.entries(j))await Promise.all(lista.map(async d=>{d.magia=k==='feiticos';[d.tFrente,d.tVerso]=await Promise.all([textura(d.frente),textura(d.verso)])}))
 dados.baralho=[...j.itens,...j.feiticos];dados.monstros=j.monstros;dados.proprias=j.proprias||[]
 for(const b of $('lote').children)b.hidden=!dados.baralho.some(d=>d.nome===b.textContent) // sem a arte da biblioteca, o botão some
 retratos.outro=await textura('/art/roland-banks.webp').catch(()=>null)
 textura('/art/Pista.webp').then(t=>obj4.ficha.u.uArte.value=t).catch(()=>{}) // sem a arte, vale o desenho próprio
 // Defender: as perdições no mapa, com a arte das fichas do jogo.
 fx.mapa=await criarMapa({fx,mov,part,amb,magia,sol,cena,comum,camera,lente:lente.u,numero,imagem:n=>textura('/art/'+encodeURIComponent(n))})
 criarCalvin({fx,mov,part,amb,sol,esp,obj6,cena,comum,camera,lente:lente.u,numero})
 criarStella({fx,mov,part,amb,esp,cena,comum,camera,lente:lente.u,numero,estudio,compila})
 criarZoey({fx,mov,part,amb,obj6,oz,velas:()=>obj.velas,apetrechos,camera,numero})
 criarPeter({fx,mov,part,amb,obj6,op,camera,lente:lente.u,numero})
 criarDiana({fx,obj6,mov,part,amb,sol,esp,od,camera,lente:lente.u,numero})
 const [retrato,coracao,cerebro]=await Promise.all([textura('/art/'+GENTE[ajustes.quem].retrato),imagem('/art/Vida.webp'),imagem('/art/Sanidade.webp')])
 for(const [n,g] of Object.entries(GENTE))retratos[n]=await textura('/art/'+g.retrato).catch(()=>retrato);retratos.outro??=retrato
 investigador=new Carta(cena,comum,{frente:retrato,verso:retrato,largura:1.75,altura:1.75,moldura:1})
 investigador.poe({pos:lugares.investigador});todas.add(investigador)
 fichaVida=criarFicha(coracao,.74);fichaVida.malha.position.set(-4.68,.05,1.32)
 fichaSanidade=criarFicha(cerebro,.74);fichaSanidade.malha.position.set(-3.72,.05,1.32)
 fichaMonstro=criarFicha(coracao,.74);fichaMonstro.malha.position.set(-.98,.05,-1.12)
 fichaAmuleto=criarFicha(cerebro,.5);fichaAmuleto.escreve(4)
 pilha=empilha(ordem(dados.baralho),lugares.monte,0);pilhaMonstros=empilha(dados.monstros,lugares.monteMonstros,.5)
 aplica()
 const prontas=[]
 // Compila os materiais antes do primeiro uso, para o primeiro efeito não engasgar.
 if(ajustes.corpos)for(const d of dados.monstros)if(corpos.existe(d.nome))await corpos.carrega(d.nome,ajustes.qualidade==='low').then(c=>prontas.push(c.raiz),e=>console.warn('Modelo 3D ausente · '+d.nome,e.message))
 if(ajustes.corpos)await pessoas.carrega(ajustes.quem,ajustes.qualidade==='low').then(c=>prontas.push(c.raiz),e=>console.warn('Investigador em 3D ausente',e.message))
 estudio.sombras(ajustes.qualidade==='low')
 for(const g of prontas)estudio.acende(g,true)
 if(heroi||prontas.length)await pessoas.carrega(ajustes.quem,ajustes.qualidade==='low').then(c=>obj.duplo(c),()=>{})
 const prontos=[...amb.prontos(),...magia.prontos(),...obj.prontos(),...obj3.prontos(),...obj4.prontos(),...obj6.prontos(),...obj8.prontos(),...obj9.prontos(),...oz.prontos(),...op.prontos(),...od.prontos(),...fx.mapa.prontos(),...esp.malhas]
 for(const m of prontos)m.visible=true
 for(const m of sol.malhas)m.count=1
 await renderer.compileAsync(cena,camera)
 passo(0);desenha()
 for(const m of prontos)m.visible=false
 for(const g of prontas)estudio.acende(g,false)
 comeca()
 // Os outros investigadores carregam depois, com a mesa já no ar.
 if(ajustes.corpos)setTimeout(()=>{for(const n of Object.keys(GENTE))pessoas.carrega(n,ajustes.qualidade==='low').catch(()=>{});fx.trazCorreio(ajustes.qualidade==='low')},1500)
 new ResizeObserver(tamanho).observe($('palco'))
 $('carregando').hidden=true
 if(teste)window.cena={oz,heroi:()=>heroi,obj3,obj4,obj6,obj9,quem:n=>pede('pessoa',n),T,async recolhe(){await Promise.all(mesa.map(async(c,i)=>{if(!c)return;mesa[i]=null;c.auraAlvo=0;await c.vai(mov,{pos:c.pos.clone().add(V(0,.4,3.4))},420,k=>k*k);solta(c)}))},residuo:()=>({quais:obj6.prontos().map((m,i)=>m.visible?i:-1).filter(i=>i>=0),visiveis:[...magia.prontos(),...obj.prontos(),...obj3.prontos(),...obj4.prontos(),...obj6.prontos(),...obj8.prontos(),...obj9.prontos(),...oz.prontos(),...op.prontos(),...od.prontos(),...fx.stella.prontos(),fx.stella.caminhao,fx.stella.ilha,...fx.mapa.prontos(),...esp.malhas].filter(m=>m.visible).length,penumbra:+comum.uPenumbra.value.toFixed(2),cine:fx.cine.k,onda:+lente.u.uOnda.value.w.toFixed(3),retrato:investigador.pos.distanceTo(lugares.investigador).toFixed(2),escala:heroi?.raiz.scale.x,ritmo:monstro?.corpo3d?.ritmo}),som,fx,monstros:()=>monstros,agnes:()=>heroi,corpos,camera,monstro:()=>monstro,passo,desenha,pede,tudo,mov,estado:()=>({mao:mao.map(c=>c.dados.nome),mesa:mesa.map(c=>c?.dados.nome||null),monstro:monstro?.dados.nome||null,vidaMonstro,vida,sanidade,sanidadeAmuleto,exausto,esperando,sequencia,desenhos:renderer.info.render.calls,texturas:renderer.info.memory.textures,geometrias:renderer.info.memory.geometries}),ajustes,aplica,tela:(p)=>{const q=V(...p).project(camera);return [(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]}}
 else requestAnimationFrame(t=>{ultimo=t;quadro(t)})
}catch(e){console.error(e);$('carregando').textContent='Não foi possível abrir a cena. '+e.message}
