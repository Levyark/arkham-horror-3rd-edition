// Toca as gravações de /sons. Cada som tem variações, sorteadas sem repetir a última, e sai do lado da mesa onde acontece.
const LISTA={ // nome: [variações, volume]
 'passo-agnes':[4,.30],'passo-calvin':[4,.34],'passo-stella':[4,.31],'passo-zoey':[4,.28],
 'passo-peter':[4,.31],'passo-diana':[4,.25],'passo-duque':[4,.17],
 desliza:[3,.8],pega:[3,.6],pousa:[2,.8],brilho:[1,.8],carrega:[1,.75],corte:[1,.7],revela:[1,.95],bate:[1,.85],queima:[1,.75],acerta:[3,.55],
 feitico:[1,.7],lanca:[1,.7],'acerta-magia':[1,.9],'revolver-arma':[1,.7],revolver:[2,.9],
 'thompson-arma':[1,.8],thompson:[4,.72],'thompson-eco':[1,1],capsula:[3,.7],
 'espingarda-bomba':[1,.95],espingarda:[2,1],cartucho:[1,.8],tijolos:[1,.8],
 pavio:[1,.8],arremessa:[1,.7],explosao:[1,1.1],
 horror:[1,.8],sussurros:[1,.9],tentaculos:[1,.8],aperta:[1,.9],
 escudo:[1,.8],'escudo-golpe':[3,.8],'escudo-repele':[1,.95],
 seca:[1,.85],esfarela:[1,.95],pedras:[1,.85],selo:[3,.75],tranca:[1,.95],urro:[1,.8],
 nasce:[1,.9],guincho:[2,.95],asas:[3,.7],garras:[1,.9],agonia:[1,.95],
 nevoa:[1,.9],abismo:[1,.8],perdido:[1,.7],cura:[1,.9],pulsa:[1,.9],alivio:[1,.8],restaura:[1,.8],
 espiritos:[1,.9],raio:[3,.85],'tempestade-cai':[1,1],'tempestade-estoura':[1,1.1],'tempestade-sobe':[1,.95],'tempestade-lanca':[1,1],energia:[2,.8],'energia-longa':[1,.7],
 'revolver-gira':[1,.8],'revolver-passo':[1,.75],bala:[1,.8],'faca-saca':[1,.85],'faca-corta':[1,.95],'faca-crava':[1,.9],
 tique:[2,.9],'relogio-abre':[1,.8],'tempo-para':[1,.95],'tempo-volta':[1,.85],'relogio-bate':[1,.95],
 'livro-abre':[1,.8],selva:[1,.6],brota:[1,.8],cipo:[2,.9],vela:[2,.7],'estrela-queima':[1,.85],'suga-vigor':[1,.9],'vigor-golpe':[1,1],
 pele:[1,.85],'pele-segura':[1,1],'pele-solta':[1,.7],'alma-sai':[1,.85],'alma-voa':[1,.8],'alma-chega':[1,.95],espaco:[3,.8],'portal-abre':[1,.9],'portal-passa':[1,.95],'portal-fecha':[1,.95],
 'dados-rola':[1,.8],dado:[3,.8],'dado-brilha':[1,.7],'pistola-saca':[1,.75],'pistola-ferrolho':[1,.9],pistola:[3,.95],'pistola-trava':[1,.75],'pistola-solta':[1,.75],carregador:[1,.8],
 'derringer-saca':[1,.7],'derringer-arma':[1,.75],derringer:[1,.95],ricochete:[1,.85],'derringer-abre':[1,.75],
 'chave-surge':[1,.7],'chave-entra':[1,.85],'chave-gira':[1,.95],'portao-abre':[1,.95],'portao-fecha':[1,.95],
 'cigarreira-pega':[1,.7],'cigarreira-abre':[1,.8],isqueiro:[1,.85],fumaca:[1,.6],sorte:[1,.8],
 'manto-voa':[1,.85],'manto-veste':[1,.9],'manto-some':[1,.85],fareja:[1,.9],'colete-voa':[1,.75],'colete-veste':[1,.85],'colete-rasga':[1,1],
 giz:[1,.7],panela:[1,.8],alquimia:[1,.9],'panela-quebra':[1,.85],'alquimia-fim':[1,.95],moeda:[3,.85],
 'gesso-chama':[1,.8],'gesso-forma':[1,.85],'gesso-soma':[1,.9],'gesso-cai':[1,.85],
 medalhas:[1,.8],medalha:[4,.8],'fe-bebe':[1,.8],'fe-luz':[1,.95],coracao:[1,1],'lata-pega':[1,.7],'lata-chacoalha':[1,.8],'lata-abre':[1,.85],pilula:[1,.7],engole:[1,.8],'alivio-onda':[1,.85],
 corrente:[1,.7],'coelho-bate':[2,1],'papel-voa':[1,.75],'papel-abre':[1,.85],muralha:[1,.85],'muralha-golpe':[1,1],forja:[1,.8],
 'rolo-voa':[1,.75],'rolo-abre':[1,.85],'rolo-brasa':[1,.8],'selo-solta':[1,.85],'selo-mao':[1,.85],'livro-voa':[1,.8],'livro-luz':[1,.9],'livro-fecha':[1,.9],folheia:[1,.85],'anel-runa':[1,.8],'anel-fecha':[1,.8],
 escritura:[1,.85],'escritura-aperta':[1,.85],ficha:[1,.8],pista:[1,.85],'pista-vai':[1,.75],
 'vento-casaco':[1,.85],'casaco-veste':[1,.85],'casaco-fecha':[1,.85],esquiva:[1,.85],'golpe-vento':[1,.9],'cantil-pega':[1,.7],'cantil-abre':[1,.8],gole:[1,.9],calor:[1,.95],soluco:[1,.8],
 'lupa-pega':[1,.7],'lupa-passa':[1,.7],'lupa-acha':[1,.85],pegada:[3,.7],'kit-voa':[1,.7],'kit-pousa':[1,.9],'kit-abre':[1,.85],'kit-fecha':[1,.85],faixa:[1,.85],'faixa-aperta':[1,.8],
 'papel-arma':[3,.85],caixinha:[1,.75],historia:[1,.8],'idolo-surge':[1,.95],'idolo-olhos':[1,.95],'idolo-feixe':[1,.85],'idolo-dorme':[1,.85],
 holofote:[1,.95],lantejoulas:[1,.75],microfone:[1,.8],banda:[1,.75],etiqueta:[1,.8],risca:[1,.85],preco:[1,.9],
 dor:[2,.8],loucura:[1,.95],riso:[1,.75],morte:[1,.95],
 // Calvin: o punhal, a bolha, o amigo e o Mensageiro
 'dor-calvin':[2,.85],
 'dor-ele':[2,.85],'riso-ele':[1,.8],'morte-ele':[1,.95],'punhal-alma':[1,.8],'punhal-corta':[1,.95],'alma-arranca':[1,1],'alma-puxa':[1,.85],'punhal-bebe':[1,.95],'punhal-crava':[1,1],'punhal-gira':[1,.9],'maos-sobem':[1,.85],'maos-apertam':[1,.9],
 'fim-acorda':[1,.95],'fim-vento':[1,.6],'fim-urro':[1,1.1],'fim-golpe':[1,1.1],'fim-vai':[1,.85],'bolha-nasce':[1,.85],'bolha-segura':[1,.95],'bolha-some':[1,.8],'amigo-fio':[1,.8],'amigo-aperta':[1,.9],'amigo-passa':[1,.8],'voz-peito':[1,.9],'voz-horror':[1,.85],'voz-fala':[1,1.1],'voz-dados':[1,.85],
 // os dez itens de expansão
 'pedra-surge':[1,.85],'pedra-bebe':[1,.8],'pedra-estrela':[1,1],'pedra-dados':[1,.85],'chama-verde':[1,.85],'mao-chama':[1,1],'chama-dado':[1,.85],'chama-dobra':[1,.95],
 'mapa-voa':[1,.75],'mapa-abre':[1,.85],'fita-cola':[1,.7],'pena-risca':[1,.8],alfinete:[1,.75],'passos-rua':[1,.85],'perde-vista':[1,.8],
 'camera-pega':[1,.75],'camera-abre':[1,.85],'camera-foca':[1,.75],obturador:[1,.95],magnesio:[1,1],'revela-foto':[1,.8],'taco-saca':[1,.75],'taco-gira':[1,.9],'taco-acerta':[1,1.05],'taco-racha':[1,1],
 'pilha-cai':[2,.85],'folhas-voam':[1,.85],'folhas-dobram':[1,.85],estudo:[1,.9],'lata-voa':[1,.7],'pimenta-sacode':[2,.8],espirro:[3,1],'monstro-cansa':[1,.9],
 'frasco-pega':[1,.75],'frasco-abre':[1,.9],'elixir-verte':[1,.9],'elixir-cura':[1,.85],'frasco-some':[1,.8],'mascara-surge':[1,.8],'mascara-veste':[1,.9],
 'porta-surge':[1,.9],'porta-abre':[1,.95],'porta-engole':[1,.95],'porta-bate':[1,1.05],'bussola-pega':[1,.75],'bussola-abre':[1,.9],'bussola-gira':[1,.95],'bussola-para':[1,.95],'bussola-fecha':[1,.85],
 'encanta-saca':[1,0.9],'encanta-murmura':[1,0.7],runa:[2,0.75],couraca:[1,0.9],'couraca-racha':[1,0.9],'couraca-quebra':[1,1],'encanta-corta':[1,0.9],
 'ruina-chama':[1,0.9],'ruina-lanca':[1,0.9],'ruina-queima':[1,0.9],'ruina-racha':[1,0.9],'ruina-pedra':[1,0.9],'ruina-desmorona':[1,1.05],'ban-livro':[1,0.9],
 'ban-fitas':[1,0.9],'ban-vento':[1,0.9],'ban-engole':[1,1.05],'ban-cospe':[1,0.9],'isca-gira':[1,0.9],'isca-lanca':[1,0.9],'isca-morde':[1,0.9],
 'linha-estica':[1,0.9],'linha-puxa':[1,0.9],'isca-solta':[1,0.7],tigela:[1,0.9],'agua-brilha':[1,0.9],'horror-avanca':[1,0.9],'calor-fecha':[1,0.9],
 'horror-bote':[1,0.9],'calor-barra':[1,0.9],'calor-some':[1,0.9],lua:[1,0.85],uivo:[1,1],pata:[1,0.9],'garra-rasga':[3,1],
 bola:[1,0.9],'bola-acende':[1,0.9],'olho-abre':[1,0.9],'olhar-desce':[1,0.9],'carta-revela':[1,0.9],'olho-fecha':[1,0.9],'proj-volta':[1,0.9],
 'proj-sai':[1,0.9],'proj-passo':[3,0.6],'proj-chega':[1,0.9],aurora:[1,0.75],'arco-surge':[1,0.9],'arco-verga':[1,0.9],'flecha-solta':[1,0.9],
 'flecha-voa':[1,0.9],'flecha-acerta':[1,0.9],marca:[1,0.9],'marca-estoura':[1,0.9],'carta-volta':[1,0.8],
 'faca-afia':[1,0.75],'faca-estoca':[2,0.95],'faca-rasga':[1,0.95],'sangue-pinga':[1,0.7],'faca-pica':[4,0.8],'varre-tabua':[1,0.8],'faca-finca':[1,1],
 'cruz-ergue':[1,0.8],'cruz-luz':[1,0.85],'cruz-marca':[1,0.9],'cruz-fulge':[1,1],'cruz-quebra':[1,0.95],'encanto-velas':[1,0.85],'encanto-risca':[1,0.85],
 'encanto-desperta':[1,1],sino:[1,0.9],coro:[1,0.8],vitral:[1,0.8],
 // Peter e o Duque: o cachorro, o violão, a pechincha, a estrada e o espelho
 'duque-late':[3,.85],'duque-rosna':[1,.9],'duque-morde':[1,1],'duque-uiva':[1,.8],'duque-gane':[1,.8],'duque-corre':[1,.8],'duque-ofega':[1,.5],'duque-sacode':[1,.6],
 'violao-bate-corda':[1,.9],'violao-grande':[1,1],'violao-toca':[1,.95],'violao-bate':[1,1.05],'violao-torto':[1,.75],'violao-toc':[1,.7],'violao-estrada':[1,.8],
 assobio:[1,.7],'assobio-canta':[1,.6],'pechincha-chega':[1,.85],resmunga:[1,.6],'aperto-mao':[1,.95],'moeda-gira':[1,.8],'moeda-palma':[1,.9],
 'estrada-tarde':[1,.75],'passos-estrada':[1,.7],pegadas:[1,.85],'espelho-chama':[1,.85],'espelho-quarto':[1,.8],'vidro-toca':[1,.85],'vidro-racha':[1,1.1],'vidro-range':[1,.85],'espelho-carne':[1,.9],'espelho-sabe':[1,.85],'vidro-cai':[1,1],
 // Diana: o amuleto, a tempestade, os encapuzados, o horror cravado no chão e o círculo de cera
 'amuleto-tira':[1,.8],'amuleto-paga':[1,.95],'amuleto-guarda':[1,.7],'chama-vento':[1,.85],'chama-trovao':[1,.9],'chama-ergue':[1,.9],'raio-corpo':[1,1.1],'raio-chia':[1,.9],'raio-lanca':[1,1],'chama-cala':[1,.8],'raio-mundo':[1,1.25],'raio-risca':[1,.95],'chama-longe':[1,.9],'perdicao-brota':[1,1],
 'culto-chega':[1,.8],'culto-murmura':[1,.8],'culto-abre':[1,.95],'perdicao-sobe':[1,.8],'proibida-chega':[1,.95],'proibida-agarra':[1,.9],'proibida-crava':[1,1.05],'cera-desce':[1,.7],'cera-traca':[1,.8],'cera-acende':[1,.9],'cera-crava':[1,1],
 'mar-sobe':[1,.9],'mar-engole':[1,.95],'mar-joga':[1,.9],
 // mapa: defender, anomalias e fichas do mito
 'mito-tira':[1,.75],'mito-vira':[1,.9],'mito-voa':[1,.75],'mito-parte':[1,.95],vazio:[1,.85],'ficha-pousa':[1,.85],'perdicao-voa':[1,.75],'perdicao-cai':[1,1],espinhos:[1,.85],'perdicao-engole':[1,1],'portal-suga':[1,.9],'portal-explode':[1,1.1],
 'anomalia-treme':[1,.95],'fenda-rasga':[1,.95],'fenda-abre':[1,1.1],'anomalia-ficha':[1,.85],'cacos-volta':[1,.85],'fenda-geme':[1,.85],costura:[1,.85],ponto:[1,.7],'fenda-fecha':[1,.85],'anomalia-some':[1,1.05],
 'defende-mao':[1,1],'defende-puxa':[1,.9],'defende-esmaga':[1,1.05],'defende-luz':[1,.95],facho:[1,.85],'jornal-gira':[1,.85],'jornal-para':[1,.85],'jornal-queima':[1,.85],'acerto-desce':[1,.85],'acerto-crava':[1,1],ponteiro:[1,.85],'acerto-bate':[1,1.1],'acerto-toca':[1,.75],
 'sombra-asas':[1,.85],poco:[1,.95],'monstro-sobe':[1,1],'monstro-pousa':[1,.85],'terror-sobe':[1,.95],'terror-urra':[1,1.1],'terror-pousa':[1,.85],
 'caminhao-chega':[1,.8],buzina:[1,.7],'buzina-curta':[1,.6],motor:[1,.6],'caminhao-freia':[1,.7],'caminhao-porta':[1,.75],carimbo:[2,.95],'rota-fim':[1,.85],'correio-leva':[1,.8],chuva:[1,.75],trovao:[2,1],sol:[1,.95],'brumas-mar':[1,.85],'brumas-chama':[1,.8],'brumas-nome':[1,.85],'brumas-janela':[1,.95],
}
const FORTES=new Set(['revela','espingarda','explosao','aperta','escudo-repele','tranca','esfarela','guincho','tempestade-cai','tempestade-estoura','tempestade-lanca','vigor-golpe','tempo-para','pele-segura','portal-fecha','portao-fecha','alquimia-fim','colete-rasga','muralha-golpe','idolo-olhos','fe-luz','calor','alma-arranca','punhal-crava','fim-urro','fim-golpe','voz-fala','cruz-fulge','encanto-desperta','faca-finca','raio-mundo','raio-corpo','perdicao-brota','cera-crava'])
let ctx,saida,fundo,laco
const prontos=new Map(),ultima={}
export const som={
 registro:null, // quando é uma lista, anota o que tocou. Serve para montar a trilha do vídeo de teste.
 volume:.8,
 centro:0, // ponto da mesa que soa no meio. No jogo ele acompanha a câmera.
 get ligado(){return this._ligado},
 set ligado(v){this._ligado=v;if(ctx)saida.gain.setTargetAtTime(v?this.volume:0,ctx.currentTime,.03)},
 _ligado:true,
 arquivos:()=>['ambiente',...Object.entries(LISTA).flatMap(([n,[q]])=>q>1?Array.from({length:q},(_,i)=>n+(i+1)):[n])]
}
async function carrega(nome){
 try{const r=await fetch('/sons/'+nome+'.ogg');if(!r.ok)throw Error(r.status);prontos.set(nome,await ctx.decodeAudioData(await r.arrayBuffer()))}
 catch(e){console.warn('Som ausente · '+nome,e.message)}
}
export function preparaSom(){
 if(ctx||!window.AudioContext)return
 ctx=new AudioContext()
 const teto=ctx.createDynamicsCompressor();teto.threshold.value=-4;teto.ratio.value=12;teto.attack.value=.002;teto.release.value=.18;teto.connect(ctx.destination)
 saida=ctx.createGain();saida.gain.value=som.ligado?som.volume:0;saida.connect(teto)
 fundo=ctx.createGain();fundo.gain.value=0;fundo.connect(saida)
 Promise.all(som.arquivos().map(carrega)).then(ambiente)
}
function ambiente(){
 if(laco||ctx?.state!=='running'||!prontos.has('ambiente'))return
 laco=ctx.createBufferSource();laco.buffer=prontos.get('ambiente');laco.loop=true;laco.connect(fundo);laco.start()
 fundo.gain.setTargetAtTime(.13,ctx.currentTime,2.5)
}
// O navegador só libera o áudio depois de um clique ou de uma tecla.
for(const e of ['pointerdown','keydown'])document.addEventListener(e,()=>{preparaSom();ctx?.resume().then(ambiente).catch(()=>{})},{passive:true})

const mudo={para(){}}
// Cada amostra do Duque já contém duas patas, defasadas do pé do Peter.
export function tocaPasso(corpo,x,volume=1){
 const nome='passo-'+corpo.dados.arquivo
 if(!LISTA[nome])return toca('pousa',{x,v:.34*volume,vel:1.25})
 toca(nome,{x,v:volume})
 if(corpo.duque)toca('passo-duque',{x,v:volume,atraso:.069})
}
// x: posição na mesa. var: escolhe a variação. vel: afinação. atraso em segundos.
export function toca(nome,{v=1,x=0,vel=1,atraso=0,variacao}={}){
 const [n,volume]=LISTA[nome]||[]
 if(!n)return console.warn('Som desconhecido · '+nome),mudo
 let i=variacao??Math.floor(Math.random()*n);if(variacao===undefined&&n>1&&i===ultima[nome])i=(i+1)%n
 ultima[nome]=i
 const arquivo=n>1?nome+(i+1):nome,afina=vel*(1+(Math.random()-.5)*.05),lado=Math.max(-.75,Math.min(.75,(x-som.centro)/6))
 let nota
 if(som.registro)som.registro.push(nota={t:som.agora?.()||0,arquivo,v:v*volume,lado,vel:afina,atraso})
 if(!som.ligado||ctx?.state!=='running'||!prontos.has(arquivo))return {para(ms=60){if(nota)nota.fim=[som.agora?.()||0,ms/1000]}}
 const t=ctx.currentTime+atraso,s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
 s.buffer=prontos.get(arquivo);s.playbackRate.value=afina;g.gain.value=v*volume;p.pan.value=lado
 s.connect(g).connect(p).connect(saida);s.start(t)
 // O vento de fundo abaixa por um instante sob os golpes grandes.
 if(FORTES.has(nome)&&laco){fundo.gain.setTargetAtTime(.03,t,.04);fundo.gain.setTargetAtTime(.13,t+1.6,.9)}
 return {para(ms=60){if(nota)nota.fim=[som.agora?.()||0,ms/1000];const a=ctx.currentTime;g.gain.setTargetAtTime(0,a,ms/3000);s.stop(a+ms/1000+.1)}}
}
