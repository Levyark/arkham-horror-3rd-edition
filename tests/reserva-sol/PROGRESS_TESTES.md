# Testes individuais dos monstros da reserva

## Lote 01 · 21/12/2026 às 03:33 (UTC−03)

**Concluído.** Retomada após a interrupção do CLI antes da gravação dos testes. Usei a matriz local do Terra para selecionar os IDs e conferi as faces transcritas em `private/biblioteca/biblioteca.json`, os respectivos registros de `world.monstros` e os pontos pertinentes de `REGRAS_BOT.md`. Os testes executam os comandos do motor em partidas descartáveis.

| TTS | Verificações do lote | Resultado |
| --- | --- | --- |
| 91700 | Verso entre dois assentos e conversão privada. Uma perdição removida por alocação de dois horrores ao aliado após serializar e reconstruir a decisão. Recusa de resposta pelo assento convidado, repetição da mesma decisão e perda assumida pelo investigador. | 3 aprovados |
| 92300 | Perdição ao fim do turno do dono. Descarte com uma ação, uma perdição e Fatigado. Recusa por outro assento ou fora do turno e ausência de um novo disparo após descartar. | 2 aprovados |
| 24200 | Ataque real da fase de monstros. Dano obrigatório no item elegível, recusa de alvo inválido ou de distribuição ao aliado e aceitação no investigador sem item com capacidade. Horror tratado separadamente. | 2 aprovados |
| 954200 | Um dado a menos no teste do assento engajado. Controles com o monstro preparado, com o outro assento, em teste Livre e após desengajar. | 1 aprovado |
| 23800 | Cilindro 43300 entregue ao atacante após a derrota. Derrota pelo Capanga sem recompensa. O exemplar sai do mapa e fica fora das pilhas e descartes. | 2 aprovados |

- **Validação** — `node --test tests/reserva-sol/lote-01.test.js`. 10 aprovados, 0 falhos, 0 ignorados e 0 bloqueados. As suítes completas e o navegador ficam para a etapa de integração.
- **Divergências** — nenhum desvio de regra nos casos executados. Em `server/actions.js`, a mensagem genérica de recompensa encaminha o jogador aos feitiços da mão mesmo para a recompensa de item do 23800. O estado testado recebe o item correto. Revisar a mensagem na etapa de correção.
- **Limites** — a retomada da alocação usa o estado reconstruído a partir de JSON. O teste do 23800 verifica o destino nas pilhas e descartes. A possibilidade de o anfitrião reinserir manualmente o exemplar pela ferramenta de reserva ficou fora do caso.
- **Próximo lote** — 23700 (Perseguidor Inconstante), 23900 (Corben Bouchard), 24000 (Rastejante), 24800 (Siobhan Riley) e 24900 (Massa Ondulante). Usar `lote-02.test.js` e confirmar cada expectativa na fonte antes de testar.

## Lote 02 · 21/12/2026 às 04:10 (UTC−03)

**14 testes, 12 aprovados, 2 falhos e 0 bloqueados ou ignorados.** Executado com `node --test tests/reserva-sol/lote-02.test.js`. O comando retorna código 1 pelas duas divergências reproduzidas do 23700. Fontes consultadas incluem as faces de `private/biblioteca/biblioteca.json`, as habilidades de `world.monstros` e as regras de movimento e desempate anotadas em `REGRAS_BOT.md` (linhas 48 e 136, Guia 202.2d, 202.2g e 463.4).

| TTS | Evidência em partida | Resultado |
| --- | --- | --- |
| 23700 | Após o dano, o Perseguidor se desengaja e anda um passo. O líder atacado consegue retomar o empate e escolher a nova presa. | 2 aprovados, 2 falhos |
| 23900 | Corben causa um dano ao atacante na derrota. Sobreviver com uma vida ou morrer pelo Capanga preserva a vida dos investigadores. | 3 aprovados |
| 24000 | A falha de evasão do Rastejante custa um horror e mantém o engajamento. O sucesso exaure o monstro e preserva a sanidade. | 2 aprovados |
| 24800 | Siobhan causa um horror ao atacante na derrota. O ataque não letal e a derrota pelo Capanga preservam a sanidade. | 3 aprovados |
| 24900 | A vítima decide qual concentração perder após o ataque. Retomada por JSON, sigilo, recusa de resposta alheia, inválida ou repetida e ausência de fichas conferidos. | 2 aprovados |

### Divergências para correção posterior

1. **Distância entre presas** — após o ataque na Estação, os dois investigadores ilesos estão na Gazeta (um passo) e nas Docas (dois). A Gazeta deveria ser o único destino. O motor oferece os dois. Em `server/monster-events.js`, o ramo `menos_dano` encaminha todos os espaços empatados em dano à escolha.
2. **Responsável pelo empate** — com Gazeta e Botica equidistantes, os destinos estão corretos. O motor entrega a escolha privada ao assento atacado (1), embora o líder seja o assento 0. O controle com o próprio líder atacado passa. A expectativa segue a convenção da mesa para decisões coletivas de desempate.

Na preparação inicial, o teste tentou comprar o Capanga por `draw`. Corrigi a preparação para buscar o especial pelo nome com `fetch` e colocá-lo na mão. Os dois controles agora passam. As alterações do lote ficaram em `tests/reserva-sol/`.

- **Próximo lote** — `lote-03.test.js` com 91400 (Glutão Gigante), 91500 (Assombro Cacofônico), 91600 (Assombro Berrante), 91800 (Guardião da Loja) e 91900 (Profeta da Loja).

## Lote 03 · 21/12/2026 às 04:12 (UTC−03)

**14 aprovados, 0 falhos, 0 bloqueados e 0 ignorados** em duas execuções consecutivas de `node --test tests/reserva-sol/lote-03.test.js` após ajustar a preparação. Expectativas conferidas nas faces de `private/biblioteca/biblioteca.json` e nos gatilhos de `world.monstros`.

| TTS | Casos validados | Aprovados |
| --- | --- | --- |
| 91400 | Glutão Gigante causa um horror após dano letal ou não letal e nenhum em ataque sem dano. | 3 |
| 91500 | Assombro Cacofônico permite pagar no instável ou seguir com o ataque. Retomada por JSON, assento, alvo inválido e resposta repetida. | 2 |
| 91600 | Assombro Berrante exige escolher entre duas perdições locais e maldição. Retomada e continuação do ataque com Influência. | 2 |
| 91800 | Guardião da Loja retalia ataque sem dano. A maldição depende do desengajamento na evasão. | 4 |
| 91900 | Profeta da Loja coloca duas perdições ao desengajar. Evasão falha, descarte vazio e destino do último evento entre dois descartes. | 3 |

**Divergências** — nenhuma observada no motor nos casos executados. A primeira preparação do 91900 procurava eventos apenas na pilha principal. O preparo de Azathoth pode distribuí-los nas vizinhanças. O teste agora localiza cada carta na pilha em que foi colocada antes de montar o descarte. As duas falhas do lote 02 seguem registradas.

**Próximo lote** — `lote-04.test.js` com 92000 (Ameaça Corpulenta), 92100 (Espectro Destruidor), 92200 (Espectro da Confusão), 92400 (Aparição Sanguínea) e 92600 (Canibal com Garras).

## Lote 04 · 21/12/2026 04:27 (UTC−03)

**14 aprovados, 0 falhos, 0 bloqueados e 0 ignorados** com 
ode --test tests/reserva-sol/lote-04.test.js. Conferi as faces dos cinco IDs em private/biblioteca/biblioteca.json e os gatilhos de world.monstros. Os testes usam dois assentos em partidas na memória.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 92000 | Ameaça Corpulenta aplica Fatigado ou dano adicional. A alocação antecede a penalidade e pode ser retomada com controle do assento e da resposta repetida. | 3 |
| 92100 | Espectro Destruidor sofre dano após atacar, inclusive o ponto fatal com Elite 1. Evasão bem-sucedida causa dano por exaustão e falha preserva a vida. | 3 |
| 92200 | Espectro da Confusão desengaja todos, interrompe o ataque seguinte e atrasa a vítima no instável. Destino com descarte vazio ou com evento. Controle com o espectro exausto. | 3 |
| 92400 | Aparição Sanguínea aplica Fatigado ou uma perdição local. Retomada da alocação e rejeição de respostas indevidas. | 3 |
| 92600 | Canibal com Garras causa horror ao engajar e reengajar. Conferidos aparecimento distante, chegada ao espaço e ataque enquanto já engajado. | 2 |

**Divergências** — nenhuma observada nos casos do lote 04. As duas falhas do Perseguidor Inconstante no lote 02 seguem pendentes.

**Próximo lote** — lote-05.test.js com 92700 (Ferino Escavador), 92800 (Sentinela do Crepúsculo), 950100 (Sonâmbulo Maldito), 950400 (Declan Pearce) e 950600 (Sonhador Furioso).

## Lote 05 · 21/12/2026 04:29 (UTC−03)

**18 testes, 13 aprovados, 5 falhos, 0 bloqueados e 0 ignorados.** Comando executado — node --test tests/reserva-sol/lote-05.test.js. Código 1. Fontes — faces e versos em private/biblioteca/biblioteca.json, world.monstros, imagem da frente 950400 e REGRAS_BOT.md, linha 456.

| TTS | Resultado | Cobertura |
| --- | --- | --- |
| 92700 | 3 aprovados | Ferino aguarda a alocação, inclusive após retomada. Move ao instável com descarte vazio ou ativo, engaja no destino e não repete o ataque. Controle exausto. |
| 92800 | 3 aprovados | Sentinela elusivo, engajamento por ataque e horror ao desengajar. Evasão com sucesso e falha. |
| 950100 | 4 aprovados | Sonâmbulo abre Determinação após derrota em ataque. Retomada com sucesso ou maldição por falha. Golpe não letal e derrota pelo Capanga. |
| 950400 | 5 falhos | Declan apresenta duas divergências descritas abaixo. |
| 950600 | 3 aprovados | Sonhador cobra um horror por golpe fatal. Controle com ferimento não letal e derrota pelo Capanga. |

### Declan Pearce

1. **Momento do desengajamento (4 falhas).** A face impressa e o registro de regras indicam a ação de ataque do investigador. O cérebro associa o efeito a apos_ataque_monstro. Após o investigador atacar, Declan permanece engajado sem concentração disponível e nenhuma escolha aparece quando há uma ficha. Os dois testes de escolha param antes de exercer o pagamento ou a recusa. Na fase dos monstros, Declan se desengaja após o próprio ataque.
2. **Exaustão (1 falha).** A carta proíbe exaustão. Após evasão bem-sucedida o motor marca exhausted como verdadeiro.

As falhas ficam reproduzíveis para revisão do cérebro e do motor em outra etapa. Próximo lote — lote-06.test.js com 950700 (Híbrido em Transe), 951200 (Aprisionado no Gelo), 951300 (Lorde Pálido), 951400 (Capturador Vagante) e 951500 (Carniceiro Mergulhante).

## Lote 06 · 21/12/2026 às 04:43 (UTC−03)

**14 testes, 13 aprovados, 1 falho, 0 bloqueados e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-06.test.js`. Código 1. Fontes consultadas — faces e versos em `private/biblioteca/biblioteca.json`, gatilhos de `world.monstros` e regras de desempate em `REGRAS_BOT.md` (linhas 48, 104 e 1235).

| TTS | Casos verificados | Resultado |
| --- | --- | --- |
| 950700 | Híbrido em Transe transfere uma perdição local após alocação retomada, respeita espaço vazio e coloca perdição no instável como espreitador. | 3 aprovados |
| 951200 | Aprisionado no Gelo entrega o aliado do topo em sigilo ao atacante. Dano não letal e derrota pelo Capanga dispensam a recompensa. Espreitador atinge ambos os assentos. | 3 aprovados |
| 951300 | Lorde Pálido elusivo engaja ao ser atacado. Perdição no espaço dele após atacar e no instável quando espreita. | 2 aprovados |
| 951400 | Capturador Vagante atrasa a vítima após alocação. Evasão sem exaustão, ação livre de engajamento e reengajamento. Derrota local impede atraso. Dano à distância permanece fora da cobertura. | 3 aprovados |
| 951500 | Carniceiro Mergulhante arrasta a vítima e deixa o outro monstro. Escolha entre dois máximos e retomada sem repetir perdas quando o líder é atacado. | 2 aprovados, 1 falho |

**Divergência de desempate** — com uma perdição na Estação e outra nas Docas, o ataque ao assento 1 entrega a escolha privada à vítima (1). A convenção Web atribui o desempate coletivo ao líder (0), pois a carta não designa quem escolhe. O teste para antes de confirmar o movimento pelo líder. Mesmo padrão do 23700 no lote 02. Revisar a atribuição de assento nos eventos de monstro na etapa de correção.

**Próximo lote** — `lote-07.test.js` com 952000 (Ruth Turner), 952600 (Servo Lupino), 953200 (Os Mascarados), 953400 (Ghoul Sacerdote) e 953500 (Herman Collins).

## Lote 07 · 21/12/2026 às 04:45 (UTC−03)

**16 testes, 15 aprovados, 1 falho, 0 bloqueados e 0 ignorados** nas duas execuções com o teste adicional de mensagem. Comando `node --test tests/reserva-sol/lote-07.test.js`, código 1. Fontes — faces e versos de `private/biblioteca/biblioteca.json`, habilidades de `world.monstros` e mapa de Azathoth.

| TTS | Casos | Resultado |
| --- | --- | --- |
| 952000 | Ruth Turner elusiva, derrota ao desengajar e evasão falha. Morro do Carrasco ausente em Azathoth, sem desvio de perdição. | 3 aprovados |
| 952600 | Servo Lupino permite somar um ao dado escolhido pagando espólio. Recusa, falta de recurso, tentativa duplicada e janela de ataque. | 2 aprovados |
| 953200 | Os Mascarados cobram horror antes da escolha entre dano e perdição. Assento, retomada, repetição e ativação de espreitador. | 3 aprovados |
| 953400 | Ghoul Sacerdote entrega a curiosidade ao atacante em sigilo. Dano não letal, derrota pelo Capanga e ataque a todos como espreitador. | 3 aprovados, 1 falho |
| 953500 | Herman Collins aceita duas concentrações após concentrar. Recusa, custo insuficiente e descarte privado de cada investigador quando espreita. | 4 aprovados |

**Divergência no histórico** — o Ghoul Sacerdote entrega o Casaco de Couro, mantém os Analgésicos no topo e preserva a pilha de feitiços. A mensagem manda verificar os feitiços da mão. A regra genérica em `server/actions.js` linha 133 também afeta o 23800 do lote 01. Mantido o teste falho para revisão posterior.

**Próximo lote** — `lote-08.test.js` com 953800 (Billy Cooper), 953900 (Alma Hill), 954400 (Serva Corpulenta), 954600 (Executor da Loja) e 954800 (Ghoul Acólito).

## Lote 08 · 21/12/2026 às 04:48 (UTC−03)

**17 testes, 15 aprovados, 2 falhos e 0 ignorados.** As mesmas duas falhas ocorreram em ambas as execuções de `node --test tests/reserva-sol/lote-08.test.js`. Código de saída 1. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json`, em `world.monstros` e nos trechos pertinentes de `REGRAS_BOT.md`.

| TTS | Casos | Resultado |
| --- | --- | --- |
| 953800 | Derrota encadeada de Billy, controle com ataque não letal e perdição na delegacia ao espreitar. | 3 aprovados, 1 falho |
| 953900 | Conhecimento após derrota. Duas fichas do Mito na falha, nenhuma no sucesso, e duas para o líder ao espreitar. Retomada e assento do teste. | 3 aprovados |
| 954400 | Escolha privada entre maldição e espólio após aplicar as perdas. Recarga, resposta repetida e maldição automática sem espólio. | 3 aprovados |
| 954600 | Horror apenas ao desengajar por evasão. Controles com falha e com retirada do Executor por derrota. | 3 aprovados |
| 954800 | Um passo após evasão, exaustão no destino, evasão falha e perdição no instável ao espreitar. | 3 aprovados, 1 falho |

**Divergências reproduzidas**

1. **Billy Cooper (953800).** Se o investigador engajado com Billy derrota outro monstro exausto, Billy permanece no mapa. A face condiciona o efeito ao engajamento do investigador com Billy. A fila de efeitos em `server/abilities.js` também exige que o monstro derrotado estivesse engajado com o atacante.
2. **Ghoul Acólito (954800).** Ao evadi-lo no próprio espaço instável, a peça fica no lugar, preparada e desengajada. A evasão deveria deixá-la exausta. O evento restaura a peça a preparada antes de enfileirar o movimento, e a fila encerra o deslocamento quando a origem coincide com o destino.

O próximo lote reúne os quatro IDs restantes com habilidades estruturadas sem cobertura individual anterior e o primeiro perfil sem habilidade estruturada cuja face oferece casos específicos. A fila de `lote-09.test.js` é 954900 (Capanga Híbrido), 955300 (Tocado pelo Vazio), 955600 (Fera Alterada), 955900 (Lealista da Loja) e 23500 (Tumulto Violento, Elite e Enorme).

## Lote 09 · 21/12/2026 às 04:54 (UTC−03)

**14 aprovados, 0 falhos e 0 ignorados** em duas execuções consecutivas de `node --test tests/reserva-sol/lote-09.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 954900 | Horror para o atacante após derrota, alocação privada e retomada por JSON. Derrota pela habilidade do Capanga dispensa o horror. | 2 |
| 955300 | Feitiço do topo entregue em sigilo ao atacante após golpe fatal. Ferimento não letal e derrota pela habilidade do Capanga preservam a pilha. Espreitador causa horror em ambos os assentos. | 3 |
| 955600 | Um descarte privado após alocar as perdas. Retomada sem duplicação e nenhuma cobrança de outro assento se a vítima não tem concentração. | 2 |
| 955900 | Perdição local após evasão bem-sucedida. Controles com evasão falha e derrota em ataque. | 3 |
| 23500 | Elite 1 com dois investigadores, ataque aos dois no mesmo espaço, evasão temporária sem exaustão e perdição de espreitador quando o espaço está vazio. | 4 |

**Divergências** — nenhuma nova nos casos exercitados. Na primeira execução, a preparação do 954900 fornecia dois dados quando Duque acrescentava um terceiro. Corrigi a sequência determinística. As falhas registradas nos lotes anteriores continuam pendentes.

**Próximo lote** — `lote-10.test.js` com 23600 (Assassinos Brutais), 24100 (Agitador Ineficaz), 24300 (Sicários), 24400 (Executor da Máfia) e 24500 (Terror Mórfico). Como esses perfis não têm habilidades estruturadas, priorizar palavras-chave, ativação e comportamento específico verificado na face ou no verso.

## Lote 10 · 21/12/2026 às 04:56 (UTC−03)

**13 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-10.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 23600 | Assassinos Brutais caçam quem tem mais dinheiro. Enorme ataca os dois investigadores no mesmo espaço mesmo com valores diferentes. | 3 |
| 24100 | Agitador Ineficaz espreita e coloca perdição local enquanto elusivo. Engaja ao ser atacado e causa dano em vez de espreitar quando engajado. | 2 |
| 24300 | Sicários caçam quem tem mais pistas. Enorme ataca os dois investigadores no mesmo espaço independentemente do número de pistas. | 3 |
| 24400 | Executor patrulha para a maior perdição, engaja o investigador com menor Observação no destino e respeita o limite de dois passos. | 2 |
| 24500 | Terror Mórfico espreita em espaço adjacente escolhido pelo líder, com retomada e proteção contra resposta repetida. Enorme ataca ambos, Elite exige quatro danos e o espólio é concedido na derrota. | 3 |

**Divergências** — nenhuma nova nos casos executados. As falhas registradas nos lotes anteriores continuam pendentes.

**Próximo lote** — `lote-11.test.js` com 24600 (Falastrão), 24700 (Falsificador Violento), 91100 (Titã Sanguinário), 91200 (Ínfero Enlouquecido) e 91300 (Cão Perseguidor).

## Lote 11 · 21/12/2026 às 04:59 (UTC−03)

**14 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-11.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 24600 | Falastrão elusivo espreita e coloca perdição local. O ataque do investigador provoca engajamento, seguido de dano na fase de monstros. | 2 |
| 24700 | Falsificador patrulha para a maior perdição e engaja quem tem menor Força no destino. Empate de destino cabe ao líder e sobrevive à recarga. | 2 |
| 91100 | Titã caça quem tem menor Observação, mesmo quando está mais longe. Enorme ataca ambos no espaço e a evasão libera apenas quem a fez, sem exaurir a peça. | 2 |
| 91200 | Ínfero recupera vida pelo dano efetivo ao investigador ou aliado. Dano alocado ao item fica fora da recuperação. O efeito aguarda a alocação e respeita o máximo de vida. | 4 |
| 91300 | Cão Perseguidor vai diretamente a quem tem maior Força. Retalia quando o ataque erra ou acerta outro monstro, e fica sem retaliar ao sofrer dano. | 4 |

**Divergências** — nenhuma nova nos casos executados. As falhas dos lotes anteriores continuam pendentes.

**Próximo lote** — `lote-12.test.js` com 92500 (Aparição Vomitadora), 950200 (Orador de R'lyeh), 950300 (Salivante Cruel), 950500 (Sombra do Temor) e 950800 (Mestre dos Banquetes).

## Lote 12 · 21/12/2026 às 05:03 (UTC−03)

**15 aprovados, 0 falhos e 0 ignorados** em duas execuções finais de `node --test tests/reserva-sol/lote-12.test.js`. Face, verso e perfis conferidos em `private/biblioteca/biblioteca.json` e `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 92500 | Aparição Encoberta para ambos os assentos até engajar a menor Conhecimento. Revelação, ataque e Retaliar em acerto e erro. | 3 |
| 950200 | Orador espreita e o líder resolve uma ficha do Mito. Enorme ataca ambos no mesmo espaço. Elite exige seis pontos de dano com dois investigadores. | 3 |
| 950300 | Salivante retalia quando o ataque falha. Espreitador transfere apenas uma perdição local e não retira perdição de outro espaço. | 4 |
| 950500 | Sombra caça maior Conhecimento e persegue o autor do dano remoto causado pela tempestade. O deslocamento reativo ocorre sem ataque imediato. | 2 |
| 950800 | Mestre caça quem tem mais aliados. Alimentar-se recupera dois pontos após alocação ao Duque, que é descartado. Elite exige quatro pontos de dano. | 3 |

**Divergências** — nenhuma nova nos casos executados. A asserção inicial do 950800 esperava encontrar o Duque após ele receber dano igual à sua vida. O teste corrigido confirma o descarte do aliado e a recuperação da vida do monstro. As falhas dos lotes anteriores seguem pendentes.

**Próximo lote** — `lote-13.test.js` com 950900 (Caçador Frenético), 951000 (Fera Guardiã), 951100 (Byakhee Planador), 951700 (Simon Carter) e 951800 (Brutamontes da Praia).

## Lote 13 · 21/12/2026 às 06:23 (UTC−03)

**16 testes, 15 aprovados, 1 falho e 0 ignorados** em duas execuções finais de `node --test tests/reserva-sol/lote-13.test.js`. Código de saída 1. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Resultado |
| --- | --- | --- |
| 950900 | Caça quem sofreu mais dano. Implacável bloqueia dano à distância, aceita dano local e reengaja após a ação liberada pela evasão. | 3 aprovados |
| 951000 | Patrulha três passos até o instável. Enorme ataca ambos no destino, Retaliar atinge só o atacante que errou e Elite exige quatro danos com dois investigadores. | 5 aprovados |
| 951100 | Perseguição após dano remoto, engajamento na chegada e controle com erro no feitiço. Ativação de Espreitador apresenta divergência. | 2 aprovados, 1 falho |
| 951700 | Simon coloca perdição no melhor adjacente. Escolha pelo líder em empate, retomada sem duplicação e vida de Elite. | 3 aprovados |
| 951800 | Brutamontes prefere a maior Determinação na caça e ao engajar entre dois investigadores no destino. | 2 aprovados |

**Divergência reproduzida** — o Byakhee Planador (951100) tem Movimento 2 para Perseguidor e ativação do tipo Espreitador. Na fase dos monstros, o motor pede ao líder que escolha entre a Gazeta e a Botica como destino de caça e deixa de colocar a perdição local. Em `server/monsters.js`, a ativação entra no ramo de espreitar apenas quando a velocidade é zero. A reação de Perseguidor após dano remoto passou.

O cenário de Simon foi ajustado para manter os investigadores fora do espaço do monstro, pois a configuração inicial provocava engajamento antes de espreitar. Os dois casos de ativação passaram após o ajuste.

**Próximo lote** — `lote-14.test.js` com 951900 (Cantor Marinho), 952100 (Titã Destruidor), 952200 (Drew, o Homem-Lobo), 952700 (Guardião de R'lyeh) e 952800 (Demônio Onirodínico).

## Lote 14 · 21/12/2026 às 13:34 (UTC−03)

**14 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-14.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 951900 | Cantor espreita e transfere uma perdição local para a ficha do cenário. Sem perdição local, não transfere. Engajado, ataca sem espreitar. | 3 |
| 952100 | Titã patrulha dois espaços até o instável e ataca ambos no destino. Evasão libera apenas o autor por uma ação, sem exaustão. Vida de Elite e espólio na derrota. | 3 |
| 952200 | Drew caça menor Força e Alimentar-se soma o dano recebido pelo investigador e pelo aliado. Escolha privada, retomada e proteção contra resposta repetida. | 2 |
| 952700 | Guardião patrulha um passo rumo à maior perdição e ataca os dois quando chega. Vida de Elite e espólio na derrota. | 3 |
| 952800 | Demônio caça menor Determinação. Alimentar-se considera dano efetivo ao investigador e ao aliado. Dano ao item e horror não recuperam vida. | 3 |

**Divergências** — nenhuma nova nos casos executados. As falhas registradas nos lotes anteriores continuam pendentes.

**Próximo lote** — `lote-15.test.js` com 953100 (Caçador Mascarado), 953300 (Rouba-Cadáver), 953700 (Ave Servil), 954000 (Ghoul Rastejante) e 954300 (Glutão Perverso).

## Lote 15 · 21/12/2026 às 13:53 (UTC−03)

**13 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-15.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 953100 | Caçador prefere quem tem mais pistas, move até dois passos e ataca apenas a presa engajada. Elite exige quatro danos com dois investigadores. A derrota não concede espólio. | 3 |
| 953300 | Rouba-Cadáver transfere uma perdição local quando espreita. Espaço vazio preserva a ficha do cenário. Engajado, causa dano e horror sem transferir. Elite e espólio na derrota. | 4 |
| 953700 | Ave Servil percorre três passos até quem tem mais pistas. Com dois investigadores no destino, ataca apenas a presa engajada. | 2 |
| 954000 | Ghoul patrulha até o espaço instável e engaja maior Conhecimento. O descarte muda o rumo, com limite de dois passos. | 2 |
| 954300 | Glutão patrulha para maior perdição e engaja menor Determinação. Desempate pelo líder, retomada, opção inválida e proteção contra resposta repetida. | 2 |

**Divergências** — nenhuma nova nos casos executados. As falhas registradas nos lotes anteriores seguem pendentes.

**Próximo lote** — `lote-16.test.js` com 955000 (Rebento do Oceano), 955200 (Predador das Águas Rasas), 955400 (Suplicante Crepuscular), 955500 (Serviçal Alterado) e 955700 (Devorador de Carne). O ID 955800 (Espreitador do Rio) fica para o lote final.

## Lote 16 · 21/12/2026 às 13:54 (UTC−03)

**13 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-16.test.js`. Expectativas conferidas nas faces e versos de `private/biblioteca/biblioteca.json` e nos perfis de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 955000 | Rebento patrulha até a maior perdição, engaja menor Influência e respeita o limite de dois passos. | 2 |
| 955200 | Predador persegue maior Observação e engaja apenas essa presa quando há dois investigadores. Evasão com Observação +1, sucesso e falha. | 4 |
| 955400 | Suplicante elusivo coloca perdição ao espreitar. Ataque do investigador provoca engajamento, e o ataque do monstro causa dois horrores sem espreitar. | 2 |
| 955500 | Serviçal patrulha até o instável e engaja quem tem mais pistas. Último evento muda o destino, com limite de dois passos. | 2 |
| 955700 | Devorador caça e engaja maior Força. Verificação de espólio após recarga para golpe letal e não letal. | 3 |

**Divergências** — nenhuma nova nos casos executados. As falhas registradas nos lotes anteriores seguem pendentes.

**Próximo lote** — `lote-17.test.js` com 955800 (Espreitador do Rio), último da fila. O 951600 tem cobertura individual prévia em `tests/library-web.test.js`.

## Lote 17 · 21/12/2026 às 13:56 (UTC−03)

**5 aprovados, 0 falhos e 0 ignorados** em duas execuções de `node --test tests/reserva-sol/lote-17.test.js`. Expectativas conferidas na face e no verso do 955800 em `private/biblioteca/biblioteca.json` e em seu perfil de `world.monstros`.

| TTS | Casos verificados | Aprovados |
| --- | --- | --- |
| 955800 | Resolução do aparecimento pela fila do motor e escolha entre as ruas mais próximas do líder. Horror a cada investigador em espaços distintos. Alocação privada e retomável em cada assento. Ataque normal só à vítima quando engajado. Vida três e espólio após golpe fatal. | 5 |

**Divergências** — nenhuma nova nos casos executados. O teste de aparecimento parte da etapa já enfileirada e verifica destinos, escolha e resolução. A compra da ficha do Mito ficou fora desse teste. As divergências dos lotes anteriores seguem pendentes para revisão do motor.

**Fechamento da fila** — os IDs registrados nos 17 lotes, somados ao 951600 de `tests/library-web.test.js`, coincidem com os 82 IDs da matriz da reserva. São 81 perfis exercitados nos lotes e um em teste anterior. A conferência mede cobertura por perfil. Os comportamentos que passaram, as falhas e os limites da verificação estão detalhados por lote acima.

## Correção das divergências · 21/12/2026

| TTS | Correção verificada |
| --- | --- |
| 23700 | O Perseguidor compara a distância entre as presas menos feridas e encaminha ao líder apenas o empate restante. |
| 950400 | Declan oferece a escolha após a ação de ataque do investigador engajado, inclusive contra outro alvo. O ataque de Declan segue sem esse gatilho. A evasão e o comando manual respeitam a proibição de exaurir, sem dar imunidade ao dano remoto. |
| 951500 | O líder resolve o empate de perdição do Carniceiro, e o movimento ainda afeta a vítima original. |
| 23800 e 953400 | O registro remete à recompensa na mão. A entrega do item e o sigilo são preservados. |
| 953800 | A derrota de outro monstro, inclusive exausto, dispara a reação de Billy quando o autor está engajado com ele. |
| 954800 | Se a origem já é o espaço instável, o Acólito não se desloca e permanece exausto após a evasão. |
| 951100 | O Planador usa a ativação de Espreitador na fase dos monstros. A velocidade continua disponível para Perseguidor quando sofre dano remoto. |

Ajustei o gerador de monstros para expor o gatilho e a proibição de exaustão de Declan. O carregamento do Web aplica a mesma revisão em memória a bibliotecas já compiladas. O acervo privado, o save do TTS e os resultados históricos dos lotes foram preservados.

- **Antes das correções** — 222 aprovados e 12 falhos nos 234 testes dos lotes.
- **Testes focados** — `node --test tests/reserva-sol/lote-*.test.js`, 235 aprovados, 0 falhos, 0 ignorados. Inclui a regressão adicional de Declan ao atacar outro alvo e a asserção de mensagem no 23800.
- **Suíte padrão** — `npm.cmd test`, 189 aprovados, 0 falhos, 0 ignorados.
- **Cérebro e gerador** — verificações locais confirmaram o gatilho corrigido e a diferença entre a proibição de exaustão e a imunidade a dano remoto.
- **Navegador** — `npm.cmd run e2e -- --output artifacts/playwright-correcao-reserva-20261221`, 44 aprovados no Chrome em 2,3 min. A tentativa inicial terminou com EPERM ao limpar a pasta padrão de resultados. O diretório separado resolveu o bloqueio.
