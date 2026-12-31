# Cena de teste dos efeitos

Laboratório dos efeitos visuais no estilo de jogos de cartas digitais. Não usa as salas nem o motor.

**Os efeitos moram no jogo desde 28/12/2026**, em `client/efeitos/`. Esta cena lê os módulos e os sons de lá, então uma mudança vale para os dois. As cópias que restaram nesta pasta são antigas, não são mais usadas e podem ser apagadas. Só pertencem à cena: `cena.js`, `index.html`, `estilo.css`, `servidor.mjs` e os dois `.cmd`.

**Abrir:** dois cliques em `ABRIR_CENA.cmd`, ou `node experimental/efeitos-tcg/servidor.mjs` e http://127.0.0.1:4190. A cena usa o Three.js já instalado e as cartas de `private/`, que continuam fora do Git.

**Usar:** botões ou teclas `1` a `5`. `Ver tudo` (`0`) roda a sequência completa. Também dá para clicar nos baralhos, arrastar cartas da mão para a mesa, clicar em uma carta da mesa para usá-la e no monstro para o horror. O painel **Efeitos por carta** mostra direto o efeito de cada carta pronta, trazendo a carta e o monstro que faltarem. O painel do investigador, à esquerda, tem um botão para trocar entre **Agnes Baker**, **Calvin Wright**, **Zoey Samaras**, **Stella Clark**, **Peter “Chaminé”** e **Diana Stanley** e mostra as reações e as animações próprias de quem estiver na mesa. Durante uma cena de tela cheia, um clique ou uma tecla pula até o golpe. Em Ajustes ficam qualidade, movimento reduzido, personagens em 3D (desligado, só as cartas aparecem), cenas de tela cheia, velocidade (há uma opção lenta para examinar cada efeito), som e quadros por segundo.

Os danos e a ordem das cartas são fixos, só para demonstração. A investigadora começa ferida para a cura ter o que curar.

| Arquivo | Papel |
| --- | --- |
| `efeitos.js` | As coreografias gerais: `comprar`, `jogar`, `revelar`, `atacar`, `derrotar`, `horror` e as do investigador, `fere`, `enlouquece` e `morre`. Recebem cartas e avisam quando o número muda. |
| `cartas-especiais.js` | O efeito próprio de cada carta: Thompson .45, Espingarda, Dinamite, Amuleto do Símbolo Ancestral, Aprisionar, Secagem, Névoas de R'lyeh e Palavras de Cura. |
| `cartas-lote2.js` | Segundo lote: Revólver .38, Faca, Relógio de Bolso, Códice de Outro Mundo, Perda de Vigor, Proteção da Pele, Viagem Astral e Encontrar Portal. |
| `cartas-lote3.js` | Terceiro lote: Pistola Automática .45, Derringer .41, Chave Prateada, Cigarreira da Sorte, Manto Esfarrapado, Colete à Prova de Balas, Processo Alquímico e Intervenção. Guarda também a rolagem dos dados. |
| `cartas-lote4.js` | Amuleto de Fé, Analgésicos, Pé de Coelho, Página Secreta, Pergaminho Místico, Tomo Místico e Escritura do Oculto. Guarda também o que forja os dados de bônus, revela a pista e enquadra a câmera. |
| `cartas-lote5.js` | Casaco de Couro, Coragem Líquida, Lupa, Kit de Primeiros Socorros, Contos de Fadas dos Irmãos Grimm, Estátua Grotesca e Roupas Chiques. Com ele, os 28 itens e os 10 feitiços do jogo base têm efeito próprio. |
| `cartas-lote6.js` | Dez itens de expansão: Pedra de Proteção, Mágica Verdadeira, Mapa de Arkham, Câmera, Taco de Beisebol, Enciclopédia, Pimenta-do-reino, Elixir de Cura, Máscara Pálida e Amuleto da Sorte. Nesta cena eles usam as faces de `private/biblioteca/faces`. |
| `cartas-lote7.js` | Oito feitiços de expansão e a Faca Enfeitiçada: Arruinar, Banimento, Atrair Monstro, Induzir Coragem, A Fera Interior, Clarividência, Projeção Astral e Intuição de Caçador. Na Projeção Astral o espírito é o modelo 3D de quem conjura. Quem ainda não tem modelo usa o espírito azul comum. |
| `objetos.js` | Os objetos em 3D do segundo lote: faca, tambor do revólver, relógio, estrela em chamas, velas, portais, plantas, borboletas e a segunda pele do investigador, em luz ou em gesso. |
| `objetos3.js` | Os objetos em 3D do terceiro lote: dados, pistolas, chave e portão, cigarreira, cigarro, fio de fumaça, manto, colete, panela e moedas. |
| `objetos4.js`, `estatua.bin` | Os objetos em 3D das últimas 14 cartas: livros que abrem, livro de papel recortado, pergaminho, muralha de texto, amuleto, comprimidos, pé de coelho, casaco, cantil, lupa, ficha de pista, estojo, faixa, ídolo, microfone e holofote. |
| `mapa.js` | Os efeitos do tabuleiro: defender, anomalia surgindo e sumindo, pista e as oito fichas do mito. Recebe posições e avisa quando a peça muda. |
| `objetos5.js` | Os objetos em 3D do tabuleiro: fichas, fenda, espinhos, pedaços do mapa, jornal, ponteiros, aparição e a fera do terror. |
| `calvin.js` | As animações do Calvin Wright: atacar e defender com o Punhal Espiritual, Até o Fim dos Tempos (tela cheia e versão curta), o Acerto de Contas dela, Amigo de Verdade e A Voz do Mensageiro. |
| `objetos6.js`, `mao.bin` | Os objetos em 3D do Calvin: mãos de espírito, alma arrancada, bolha, criatura colossal e penhasco, fogo no peito, Mensageiro e fichas de ferida. |
| `objetos8.js`, `mascara.bin` | Os objetos em 3D dos itens de expansão: pedra entalhada, mão de fogo, mapa que se desenha, câmera de fole e foto, taco que racha, volumes e páginas, lata e nuvem de pimenta, frasco, máscara, porta torta e bússola com o mar. |
| `objetos9.js` | Os objetos em 3D dos feitiços de expansão: adaga de runas e a couraça que ela quebra, isca com fio de luz, redemoinho, bacia e chama da coragem, lua com o lobo e garras, bola de cristal com o olho, arco de luz, aurora e a marca da presa. |
| `zoey.js` | As animações da Zoey Samaras: atacar e defender com a Faca de Chefe de Cozinha, Crucifixo da Zoey (com último uso e sem sucesso), Arma Enfeitiçada (na faca, em outra arma e na rerrolagem) e Atender ao Chamado. |
| `objetos10.js` | Os objetos em 3D da Zoey: mapa de cortes, fichas picadas, sombra e marca da cruz, vitral, feixe, fumaça com rosto e runas da lâmina. Também os apetrechos de quem está atrasado: a bancada com legumes da Zoey, a taça e o pano da Agnes. |
| `stella.js`, `objetos7.js` | As animações da Stella Clark e os objetos delas: o caminhão do correio (A Trabalho e Caminhão de Entrega, com carona), Rota de Entregas, Faça Chuva ou Faça Sol, Atraída pelas Brumas (tela cheia e versão curta) e Defender. O caminhão e o cais carregam depois da mesa. |
| `peter.js`, `objetos11.js` | As animações do Peter “Chaminé” e do Duque e os objetos delas: ataque em dupla, Defender, Pechincha, Andarilho (estrada inteira e versão curta), Sonhos Sombrios (o espelho que se quebra é desenhado em `pos.js`) e Violão do Peter. |
| `diana.js`, `objetos12.js` | As animações da Diana Stanley e os objetos delas: atacar com o punhal, Amuleto Roubado (curta), Chame a Tempestade (o raio risca a perdição no chão), Conhecimento Obscuro, Práticas Proibidas e Defender. Também a chama da vela e os olhinhos dentro do capuz quando ela está atrasada. A figura dos encapuzados fica em `private/art/cultistas.webp`. |
| `jogo/` | A ligação com a partida. Veja abaixo. |
| `tempestade.js` | Tempestade de Espíritos: `fx.tempestade`, de qualquer investigador, e `fx.tempestadeEspecial`, a cena de tela cheia da Agnes. A câmera da cena (`fx.cine`) também serve à loucura e à morte. |
| `espiritos.js`, `espirito.bin` | Os espíritos (malha dobrada sobre o caminho que percorrem), a coluna de luz, os relâmpagos, a fita de magia, a chama da mão e o vazio de fundo. |
| `magia.js` | Esfera de runas, Símbolo Ancestral, névoa, vulto, fios de luz, bola de fogo e cratera. |
| `solidos.js` | Objetos que caem e quicam: cápsulas, cartucho, pedras, tijolos e lascas. |
| `palco3d.js` | O que todo corpo em 3D divide: luzes, sombra e o material que obedece aos efeitos, inclusive a troca de roupa (`uChique`) e o corpo escondido pelo casaco (`uEsconde`). |
| `investigador3d.js` | O investigador em 3D, de pé sobre o retrato, e as reações dele. |
| `monstro3d.js` | O monstro em 3D que sai da carta. Lê o modelo, toca as animações e copia da carta o estado (exausto, ressecado, ferido). |
| `carta.js` | Carta 3D: laminado, brilho de borda, curvatura, rachaduras, furos, ressecamento, dissolução e sombra. |
| `particulas.js` | Faíscas, brilhos, cinzas, fumaça, pétalas e palha em um único desenho. |
| `ambiente.js` | Mesa, anéis, runas, raios, orbe, cortes, poço, tentáculos e números. |
| `pos.js` | Brilho da imagem, onda de choque, distorção do horror e lente da Lupa. Só na qualidade alta. |
| `som.js`, `sons/` | Tocador e gravações. Origem e licença em `sons/CREDITOS.md`. |
| `movimento.js`, `glsl.js` | Relógio das animações e trechos de shader. |
| `cena.js`, `index.html`, `estilo.css`, `servidor.mjs` | Só a demonstração. Não vão para o jogo. |

## No jogo

`INICIAR_JOGO.cmd` já abre a partida com todos os efeitos. `ABRIR_JOGO_COM_EFEITOS.cmd` abre o mesmo jogo como mesa de ensaio: porta 4191, salas próprias em `private/salas-do-prototipo.sqlite` e o painel **Efeitos do mapa**, que mostra cada efeito sem mexer na partida (aparece com `?teste` no endereço).

| Arquivo, em `client/efeitos/jogo/` | Papel |
| --- | --- |
| `ponte.js` | Fica entre a conexão e a tela. Segura a resposta do servidor até o golpe acontecer, sem decidir resultado de regra. Se os efeitos não carregarem, o jogo segue sem eles. |
| `gatilhos.js` | Compara o estado de antes com o de depois e diz que carta agiu e com que resultado. Não desenha nada e tem testes em `tests/efeitos-gatilhos.test.js`. |
| `cartas-jogo.js` | Traz a carta da mão para o tabuleiro e toca a cena dela ao lado do investigador. |
| `palco-jogo.js` | Corpos em 3D, câmera, caminhada e luz sobre o tabuleiro. |
| `mapa-jogo.js`, `calvin-jogo.js`, `stella-jogo.js`, `zoey-jogo.js`, `peter-jogo.js`, `diana-jogo.js` | O mesmo papel de `gatilhos.js` e `cartas-jogo.js` para o tabuleiro e para cada investigador com cenas próprias. |
| `a-sos.js` | Durante uma cena, some com os outros investigadores do mesmo espaço, para ninguém tapar a câmera. |

As animações comuns das cartas (comprar, jogar, queimar no descarte, olhar de perto) estão em `client/hand.js`. A aparência dos menus está em `client/visual.css`.

Quem joga em outra tela vê os efeitos públicos. Armas, itens e bônus só aparecem para o dono da carta, porque o servidor não conta esses detalhes aos outros. Para eles o ataque aparece sem mostrar a arma.

Até o Fim dos Tempos ocupa a tela inteira quando a carta chega ao limite de dano ou de horror. Antes disso toca a versão curta. Clicar durante um efeito acelera. Em Configurações dá para deixar os efeitos das cartas rápidos ou desligados, ou desligar os do tabuleiro.

**Carta nova:** a cena entra em um dos `cartas-lote*.js`, o nome dela em `gatilhos.js` e a chamada em `cartas-jogo.js`. Sem isso ela usa a animação comum.

## Monstros em 3D

O primeiro é o Byakhee, em `private/art/monstros/`, fora do Git como as outras artes: `byakhee.glb` (qualidade alta, texturas de 4096) e `byakhee-eco.glb` (texturas de 2048). Sem esses arquivos a carta aparece sozinha.

Para incluir outro monstro: salvar o `.glb` nessa pasta, acrescentar uma linha em `MODELOS`, no começo de `monstro3d.js`, e o nome do arquivo em `servidor.mjs` (o jogo acha sozinho). O modelo precisa olhar para +X, ter os ossos `peito` e `cabeca` e as animações `entrada`, `repouso`, `ataque`, `dano` e `morte`. O fonte do Byakhee para abrir no Blender é `byakhee.blend`, na mesma pasta.

## Investigadores em 3D

A primeira é a Agnes Baker, em `private/art/investigadores/`, fora do Git: `agnes.glb` (166 mil triângulos, roupa em 4096), `agnes-eco.glb` (texturas pela metade) e `agnes.blend`, para abrir no Blender. As miniaturas convertidas do TTS continuam onde estavam. A anatomia de base é do MakeHuman (CC0); rosto, cabelo, roupa, joias, texturas e animações foram feitos para este projeto a partir da ilustração.

O segundo é o Calvin Wright: `calvin.glb`, `calvin-eco.glb` e `calvin.blend`, feitos do mesmo jeito. O punhal é uma peça à parte, presa ao osso `arma`, e `corpo.lamina(k)` diz onde está cada ponto do fio.

A Zoey Samaras veio de um modelo que Yuri gerou: `zoey.glb`, `zoey-eco.glb` e `zoey.blend`. A faca fica presa ao osso `arma` (mão direita) e a cruz ao osso `cruz` (mão esquerda).

O Peter “Chaminé” e o Duque vieram de dois modelos que Yuri gerou e vivem no mesmo arquivo e no mesmo esqueleto: `peter.glb`, `peter-eco.glb` e `peter.blend`. Os ossos do cachorro começam com `dq_`, o violão fica preso ao osso `arma` e o cigarro ao osso `cigarro`. `corpo.poeDuque(false)` esconde o Duque quando ele não está entre os recursos.

A Diana Stanley veio de um modelo que Yuri gerou: `diana.glb`, `diana-eco.glb` e `diana.blend`. O punhal fica preso ao osso `arma`, a vela ao osso `vela` e o amuleto aparece só no uso dele. Quando ela está atrasada, `uVazio` apaga o rosto e o cabelo dentro do capuz: o canal azul da textura ORM do corpo diz o que some.

Quem está atrasado espera em `atrasada`, uma animação que se repete, indicada em `senta` na lista de `investigador3d.js`.

Animações de todos: `repouso`, `entrada`, `dano`, `horror`, `loucura`, `louca` (continua a anterior), `morte`, `conjura`, `gesto`, `alivio`, `anda` e `defende`. Só da Agnes: `tempestade`. Só do Calvin: `ataca`, `fim`, `amigo` e `mensageiro`. Só da Zoey: `ataca`, `crucifixo`, `enfeitica` e `chamado`. Só do Peter: `ataca`, `pechincha`, `andarilho`, `sonhos` e `toca`. Só da Diana: `ataca`, `amuleto`, `raios`, `obscuro` e `proibida`.

`defende` é opcional. Sem ele, ou sem modelo 3D, a remoção das perdições acontece do mesmo jeito, sem o gesto.

Para incluir outro investigador: salvar o `.glb` nessa pasta, acrescentar uma linha em `INVESTIGADORES`, no começo de `investigador3d.js`, e o nome do arquivo em `servidor.mjs` (o jogo acha sozinho). O modelo precisa estar em metros, com os pés no zero, olhar para +Z e ter os ossos listados em `ossos`. O material do cabelo se chama `cabelo`.

## Regras da integração

- `server/main.js` só entrega o que está em `client/efeitos`, `client/fontes` e os `.glb` de `private/art/monstros` e `investigadores`, por extensão.
- Os ajustes usam as mesmas chaves do jogo (`quality`, `motion`, `speed`, `arkhamSound`), mais `stage` e `cardFx`.
- Os dados em 3D não sorteiam nada: param nas faces que vieram do servidor.
- **Defender**, neste jogo, é remover perdições do próprio espaço, não aparar um golpe.
- Os efeitos partem das diferenças entre estados que o cliente já recebe, sem decidir resultado de regra.
