# Caderno de regras e decisões do investigador

Revisão de 18/12/2026. O estudo abrange o jogo base e as expansões do acervo. Cada anotação entra na [base de conhecimento](BIBLIOTECA.md#base-de-conhecimento) com seção, linha e estado de revisão. Este arquivo registra o comportamento observado, as regras de mesa e as hipóteses estratégicas para um futuro jogador automatizado. A [matriz de implementação](RULES_IMPLEMENTATION.md) identifica fontes, testes e cobertura das 32 fichas. O Compêndio contém o guia e a FAQ do acervo local. Conferir a face da carta usada nesta edição quando houver divergência.

## O que o investigador sabe

- Usar `view(g, assento)` de [engine.js](server/engine.js). Guardar a revisão, a fase, o turno, o líder, o cenário, os locais, as fichas públicas, os monstros, a vitrine, o último descarte, as contagens, a mão própria e as decisões visíveis.
- As cores dos marcadores ocultos, a ordem de compra, as próximas fichas do Mito, as mãos alheias, a fila interna e os estados de desfazer são informação privada. Uma simulação pode sortear hipóteses compatíveis com as observações. Consultar o estado interno real daria vantagem indevida.
- Antes de agir, verificar o estado da partida. Se houver `question`, responder apenas quando habilitado, com o `nonce` atual. Em `waiting`, aguardar. Se houver teste ou encontro em aberto, terminar essa sequência. Uma interrupção pode devolver o controle ao teste anterior.
- Para ações, ler `restrictions`, `actionLimit`, `moves`, `resources`, `talents`, `blocked` e as opções do teste. Para Andarilho, ler `walk`. Usar `preview` para conferir proficiência, bônus, mãos, custos e quantidade de dados. A confirmação usa a revisão do servidor. Se mudar, recalcular.
- Não incluir `confirmRule`, Alt + arrastar, alterações diretas da mesa ou desfazer entre as jogadas normais do bot. Registrar separadamente jogadas humanas excepcionais, decisões manuais e correções. Excluir essas amostras de exemplos de legalidade. Pedir decisão à mesa quando o motor não tem regra para uma carta.

## Sequência e ações

Os índices de fase são 0 para Ação, 1 para Monstros, 2 para Encontros e 3 para Mito. Começar pelo líder. A preparação coloca os investigadores na Estação Ferroviária, a vitrine com cinco itens e o códice com 2 Anomalias e 3 Déjà Vu. O estado inicial também inclui pistas, monstros, perdição e um descarte de evento.

Cada investigador normalmente realiza até duas ações diferentes. Atraso reduz o próximo turno de ação a uma. Um efeito que permite repetir uma ação e outro que concede ação adicional modificam limites diferentes. Consultar [actions.js](server/actions.js), [partners.js](server/partners.js) e [effects.js](server/effects.js) para reações e exceções.

| Ação | Decisão e aplicação no motor |
| --- | --- |
| Mover | Arrastar o peão. Calcular caminho, custo e engajamento conforme a seção seguinte. |
| Coletar recursos | Receber $1. Resolver reações da vizinhança e do investigador antes de sair. |
| Concentrar | Escolher proficiência. A concentração soma um dado e pode ser gasta para rerrolar. No limite, selecionar a concentração substituída. Conferir talentos que mudam o limite ou permitem repetir a proficiência. |
| Defender | Testar Conhecimento. Cada sucesso gasto remove uma perdição no espaço. A Melodia Cativante de Patrice permite defender engajada e gastar sucessos separados para exaurir monstros locais. |
| Analisar | Testar Observação. Cada sucesso usado transfere uma pista da ficha pessoal para o cenário. Verificar se algum efeito precisa da última pista antes de transferir todas. |
| Evadir | Testar Observação com o modificador mais restritivo dos engajados. Escolher um deles por sucesso até esgotar as opções. Evadir todos concede uma ação adicional. |
| Atacar | Selecionar monstro local. Testar Força com seu modificador e aplicar dano. Atacar um preparado causa engajamento, inclusive se elusivo. Atacar um exausto preserva a exaustão. Conferir espólio e texto de derrota. |
| Trocar | Escolher investigador e recurso em quantidade disponível. Alcance normal no mesmo espaço. Duque amplia o alcance na vizinhança. Créditos de Cobrando Favores são intransferíveis. |
| Componente | Registrar uma ação da carta. Preferir os controles específicos em Recursos ou Códice para que custos, testes e efeitos ocorram uma única vez. |

## Espaço e movimento

Usar o grafo `adjacent` e os destinos de [monsters.js](server/monsters.js). Cada aresta vale um passo, inclusive ruas. O motor usa busca em largura e apresenta uma rota por destino. O espaço vermelho com a frente da carta 7 ativa bloqueia entrada e passagem. Um monstro preparado que engaja pode ser o destino e interrompe o caminho. Considerar imunidades, elusivos e quem já estiver engajado.

- Movimento comum de dois espaços gratuitos, mais até dois por $1 cada. Solicitar confirmação antes de cobrar. Cancelar conserva posição, saldo e ações.
- **Regra da mesa solicitada** para Gabriel e Motocicleta de Tommy, três gratuitos mais até dois pagos. A redação impressa destes bens limita o adicional a um. Manter os dois perfis separados em avaliações futuras.
- Enquanto engajado com um monstro que restringe ações, as opções normais são atacar, evadir e concentrar. O Observador Sem Olhos, identificador físico 953600, permite as demais ações. Se outro monstro também restringe, o bloqueio permanece. O Ritualista do Oculto é elusivo.
- Viagem Astral usa dois passos mais os sucessos. Encontrar Portal usa destinos com perdição após passar. A carona no Armazém permite até três passos, inclusive ficar. Essas escolhas são parte do efeito e usam `question.destinations`. Não debitar uma segunda ação de movimento.
- Um alerta descreve a irregularidade e pode aceitar uma exceção humana para a revisão atual. Identidade, propriedade, forma do comando e decisões de terceiros continuam válidas após a confirmação.

## Testes, cartas e perdas

- A quantidade de dados de uma proficiência respeita o mínimo de um. Somar modificadores, concentração e efeitos admitidos na prévia. Respeitar a capacidade de mãos na ação e o custo de horror de cada feitiço. Cada espólio aplicado ao custo reduz o horror correspondente. Depois da rolagem, verificar efeitos disponíveis, custo das rerrolagens e modificadores de resultado antes de aplicar.
- No teste comum, 5 e 6 contam. Abençoado usa 4 ou mais e Amaldiçoado usa 6. Receber a condição oposta remove a atual. Uma falha com bênção ou um sucesso com maldição remove a condição ao concluir. Rex e cartas específicas alteram a avaliação. Para dados independentes sem efeitos extras, a chance de pelo menos um sucesso em n dados é `1 − (1 − p)^n`. Com três dados normais é 19/27. Não aplicar essa fórmula sem ajuste se resultados valerem em dobro ou houver rerrolagens.
- A Cigarreira da Sorte soma um a um dado elegível na janela oferecida. Priorizar o dado que cruzaria o limiar de sucesso. Bonnie Walsh pode concentrar antes de testar, inclusive antes de substituir a proficiência com Voz da Autoridade. A prévia não consome a carta. Após coletar, verificar Violino de Patrice, Violão do Peter e Pechincha.
- Molly Maxwell pode descartar um item ou feitiço no início do turno, revelar dois feitiços, ficar com um e devolver o outro ao fundo. Passar preserva o recurso. Só o dono escolhe. Cobrando Favores zera o saldo anterior e testa Influência no início do turno. Cada sucesso vale $1 na carta. Gastar esse saldo antes do pessoal em custos elegíveis. Nenhum dos dois efeitos consome ação.
- Dano reduz vida e horror reduz sanidade. O responsável escolhe prevenção e alocação simultânea em recursos com capacidade. O restante atinge a ficha. Perdas diretas ignoram a distribuição. Chegar ao limite de vida ou sanidade do recurso o descarta. Conferir reações de descarte de aliado e a sanidade de Charlie. Não atribuir duas vezes o mesmo ponto.
- Monstros ativam, atacam e se preparam. O perfil contém velocidade, presa, aparecimento e modificadores. O líder decide empates oferecidos. Usar o número inicial de investigadores para elite. Concluir perdas e interrupções antes de resolver o próximo ataque. A derrota do investigador acrescenta uma perdição ao cenário no motor. A aposentadoria voluntária da Estação não acrescenta essa perdição. Retirar a identidade e escolher substituto no fim da rodada. Continuar as retiradas do Mito.

## Encontros e informação local

Comprar na fase de encontros se o investigador estiver apto. A anomalia da vizinhança troca a pilha usada. O local determina a seção impressa. Andarilho pode escolher um adjacente uma vez por rodada. A pilha, a pista e os testes usam o local escolhido, com um dado a menos por teste. O peão continua na origem.

[sections.js](server/sections.js) é a referência executável dos 192 trechos. [encounters.js](server/encounters.js) resolve custos, testes, escolhas e o destino da carta. A tabela resume oportunidades para planejar, sujeitas ao sorteio.

| Vizinhança | Locais e oportunidades observadas |
| --- | --- |
| Zona Norte | Gazeta para dinheiro ou notícia, Botica para curiosidades e feitiços, Estação para aliados e aposentadoria. |
| Centro | Manicômio para sanidade e foco, Praça para compras ou bênção, La Bella Luna para dinheiro com risco de perda ou dano. |
| Zona Leste | Bar do Hibb para sanidade, Delegacia para itens comuns com faixa de preço, Lanchonete para vida. |
| Ribeira | Caverna para feitiços e curiosidades, Armazém para itens comuns e carona, Cemitério para dinheiro e espólios. |
| Distrito Comercial | Docas para compras, espólios e renda, Clube para recuperação, Ilha para curiosidades e efeitos de alto risco. |

Pagar somente quando houver o custo completo. Se já atrasado, não usar novo atraso como custo. Se já possuir um pacto, não receber outro como custo. Diferenciar receber, adquirir, descartar e gastar. Na aquisição, calcular preço, arredondamento para cima, Greve e descontos antes de repor a vitrine. Ao receber um item, respeitar atributos e faixa de valor. Aplicar os efeitos anteriores ao teste mesmo em falha.

A carta comum volta ao fundo. Receber a pista de um evento remove uma ficha da vizinhança e manda a carta ao descarte de eventos. Sem a pista, misturar o evento com as duas primeiras cartas da vizinhança. O resumo de ganhos é privado. Ao continuar manualmente, preservar todos os pagamentos e efeitos já executados.

## Mito e códice de Azathoth

Cada jogador compra duas fichas do repositório na fase do Mito. Repor as retiradas quando ele esvaziar. Tratar separadamente monstro, manchete, acerto de contas, pista, perdição, explosão e fichas sem efeito. Perdição usa o fundo dos eventos e alimenta o descarte. A pista usa o topo e mistura o evento na vizinhança. Explosão coloca perdição em cada local da vizinhança e devolve carta e descarte ao baralho embaralhado. O último descarte determina o espaço instável. Sem descarte, usar a Estação Ferroviária.

- Três perdições em um espaço ou cinco na vizinhança geram anomalia. A perdição posterior ali vai ao cenário. Remover a última perdição local da vizinhança desfaz a anomalia. Em ruas, resolver a escolha adjacente. Verificar o códice depois de alterações.
- Com três pistas no cenário, distribuir os cinco marcadores da carta 4. Revelar exige estar no local e gastar a ação de componente. Branco sai. Azul abre o ritual da carta 6 com cultistas. Vermelho abre a carta 7. Enquanto a barreira estiver ativa, recuar do epicentro. Gastar cinco pistas no ritual e três no epicentro protegido permite **Proteção sobre Arkham**.
- Com três perdições no cenário, a carta 3 leva à 5 e aparece um cultista em uma rua mais próxima do líder. Com sete e a carta 5 ativa, preparar 8 e 9. Usar o epicentro para entrar no Futuro e considerar dois horrores no encontro ali. A carta 9 testa Conhecimento −2. Passar transfere uma pista do cenário por ação. Cinco transferidas resultam em **Perdido no Tempo**. Treze perdições no cenário nessa etapa resultam em **Caos Cego**. Consultar [scenario.js](server/scenario.js) para a ordem das verificações.

## Hipóteses a medir e manutenção

Avaliar probabilidade de vitória cooperativa, custo em ações, risco de derrota e consumo de pistas. Comparar defender antes de um limiar de anomalia com acelerar o ritual. Estimar se um passo pago economiza outra ação. Comparar o encontro adjacente com a penalidade de Andarilho. Medir o custo de sacrificar um aliado que ainda fornece habilidades. Essas prioridades são hipóteses estratégicas. Nenhuma política foi treinada.

Ao descobrir uma regra, registrar aqui a fonte, o momento de aplicação, o estado visível, as opções permitidas, o custo, a consequência e a exceção. Marcar interpretações, hipóteses, dúvidas e convenções. Conferir os vínculos no banco e manter as transcrições separadas das sínteses. Separar comportamento comprovado, interpretação a verificar e regra personalizada. Cobertura pendente em [LIMITACOES.md](LIMITACOES.md), especialmente ruas, anomalias, manchetes comuns, condições, reações cruzadas e campanhas completas.
## Erratas recebidas em 17/12/2026

Prevalecem as 11 imagens do proprietário sobre a impressão anterior do mod. Os números abaixo são CardIDs do TTS. A atualização de uma face e de seu texto não implica automação integral. Conferir a matriz antes de delegar um efeito ao motor.

| ID | Carta | Regra a considerar |
| --- | --- | --- |
| 700100 | Agnes Baker | Observação 2, Conhecimento 4, Influência 2, Força 2, Determinação 3. Vida 6, sanidade 6, foco 2. |
| 707900 | Atraída pelas Brumas | Antes de comprar, escolher entre retirar normalmente ou consumir a oportunidade sofrendo um horror direto e colocando perdição local. Na substituição, não olhar, sortear ou descartar ficha. |
| 706500 | Manter a Escuridão Afastada | Uma mão e um horror. Uma vez por rodada, antes de um efeito de acerto, testar Conhecimento −1 para cancelar somente o efeito escolhido naquela fase. |
| 710700 | Guerra de Desgaste | No fim do turno, escolher dano direto D até a vida atual. Cada engajado sofre D−1. O número de monstros não determina a intensidade. |
| 705800 | Preparado para Qualquer Coisa | Uma vez por rodada, gastar uma concentração para prevenir a perda indicada de um investigador em qualquer espaço. |
| 706400 | Signum Crucis | Encontro de Determinação −1. Cada sucesso permite escolher um investigador em qualquer espaço e remover uma condição, recuperar uma vida ou recuperar uma sanidade. |
| 700800 | A Voz do Mensageiro | Uma vez por rolagem, sofrer um horror para rerrolar dados à escolha, inclusive o dado de pacto obscuro. |
| 706200 | Cobrando Favores | Estoque pessoal temporário, inacessível à troca. Ver regras de turno. |
| 710900 | Herança de Família | Coletar acrescenta $2 à reserva bloqueada. Acerto de Contas concede $1 mais a reserva, que é esvaziada. |
| 710600 | Retrato de Sophie | Curiosidade, zero vida e duas sanidades. Uma vez por rodada, um dano para rerrolar um dado ou todos. Obstinado restaura uma sanidade ao item. |
| 712100 | Mais Fortes Juntos | Uma vez por rodada, rerrolar até um dado por investigador ou aliado no espaço, incluindo a própria Minh. |
## Base de conhecimento de todas as caixas · 17/12/2026

O índice local contém spoilers. Separar o conhecimento das regras do estado observável. O investigador pode conhecer a composição original de um baralho e as probabilidades, mas a política nunca recebe a ordem da pilha, o identificador de uma condição oculta, resultados futuros ou a identidade dos marcadores. O moderador pode usar esses dados para aplicar as regras e publicar só as opções legais. A exportação inclui cartas do arquivo, fichas, alternativas e cópias fora da partida.

### Ordem de resolução

- **Guia 001 a 005**. Um componente sobrepõe o trecho aplicável da regra geral. Uma proibição explícita vence uma permissão. Ignorar a parcela impossível de um efeito. Uma opção cujo custo obrigatório não pode ser pago continua indisponível. Se ninguém específico foi designado, o grupo escolhe resultados ambíguos e ordena os efeitos simultâneos. Na adaptação digital o líder pode encaminhar essa decisão. Não inferir desempate aleatório da ordem das peças.
- **Limites**. Componentes que contêm informação são finitos. Fichas genéricas e dados não se esgotam pelo limite da caixa. Contar cópias no baralho preparado, excluindo material reservado e cópias dos sacos de outros cenários.
- **Guia 491.2 a 491.5**. Formar a reserva com proficiência e concentração, modificador impresso e efeitos escolhidos. Respeitar o total de duas mãos durante toda a ação. Aplicar os dados extras antes de rolar. Rolar pelo menos um dado. Depois, manipular resultados e acrescentar sucessos em ordem escolhida. Cada ficha pessoal de pista ou concentração gasta permite uma rerrolagem de um dado. Um efeito que manda rerrolar mais dados que a reserva rerrola cada dado uma só vez nessa aplicação. Contar 5 e 6 salvo modificadores. A distinção entre passar e contar sucessos depende do efeito. Uma instrução simples de rolar um dado, como no verso de #136, não cria teste.
- **Guia 301, 302, 418 e 429**. A presença no códice e o lado ativo determinam as regras persistentes. Distinguir acrescentar, virar, ler um efeito de outro lado, anexar, guardar e devolver ao arquivo. Não avançar por ordem numérica. As condições do cenário determinam vitórias. Esgotar os investigadores disponíveis também pode causar derrota. Em #155 a recompensa é individual para portadores de Pacto Obscuro.

### Encontros e expansões

- **Guia 203, 424, 425 e 443**. Conferir elegibilidade, espaço e substituições antes da compra. Em uma carta com três locais a posição do texto varia. Selecione pelo título ou pelo tipo de rua. Um evento de vizinhança pode dar uma pista condicional. Não prometer a pista no momento da compra.
- **Mistérios**. Nos encontros complexos, as três faixas descrevem um só local. Resolver primeiro a superior, depois o ramo escolhido. Nos umbrais, selecionar pelo ícone do espaço, entre Portal Decrépito, Caminho Oculto e Passagem Selvagem. Não tratar uma escolha narrativa como outro endereço do mapa.
- **Habilidades de encontro**. A habilidade de carta possuída ou do códice substitui o encontro normal. Verificar custos e localização. Se forem impossíveis, oferecer o encontro válido. Engajamento, anomalia e encontro obrigatório de terror impedem a substituição quando aplicáveis. Movimento durante um encontro não permite sair de um engajamento sem autorização explícita para desengajar. Interromper ao ocorrer um novo engajamento.
- **#1 Surto**. Com quatro ou mais perdições num espaço, tirar três dali, adicionar uma em cada outro espaço da vizinhança e uma na ficha do cenário. Reavaliar consequências.
- **#2 Anomalias**. Três no espaço ou cinco na vizinhança ativam a anomalia. Desviar as próximas colocações para a ficha do cenário. Resolver a faixa pela perdição no espaço, inclusive a faixa zero. Remover a anomalia ao zerar toda a vizinhança.
- **#61 Terror e Sob Ondas Tenebrosas p. 6**. Ao chegar a seis ou mais na vizinhança, limpar um espaço, adicionar uma à ficha do cenário e espalhar terror. Anexar a carta separada da pilha dos encontros. Resolver aleatoriamente uma anexada antes do encontro, no máximo uma por investigador por rodada. Escolher a faixa pelo total de fichas de terror, devolver a carta ao fundo e oferecer encontro normal, habilidade elegível ou fim do turno. A ação com Influência descarta ficha ou carta local por sucesso.
- **Baralho vazio**. Distinguir uma pilha de descarte de eventos vazia, que faz o espaço instável voltar ao inicial, de uma tentativa de comprar ou descartar de um baralho de eventos vazio. Neste segundo caso, consultar o verbete da expansão aplicável, cancelar o efeito inteiro, pôr uma perdição na ficha do cenário e refazer o baralho com o descarte. Preservar a edição de cada verbete.
- **Monstros encobertos**. Enquanto preparados não podem ser exauridos nem ter a face de engajamento inspecionada. Ao virar, reler inclusive o tipo. Um monstro pode se tornar aliado ou condição. O nome de um lado não identifica necessariamente o outro.

### Códice de Azathoth

As notas por número estão em [tools/arquivo.py](tools/arquivo.py). O início usa #2 e #3. As três pistas de #3 acrescentam #4 sem remover #3. As três perdições na ficha viram #3, que traz um cultista e #5. #4 distribui cinco marcadores virados para baixo. Revelar o azul acrescenta #6, com dois cultistas e uma ação local de cinco pistas. Memorizar a destruição da barreira mesmo que o vermelho ainda esteja oculto. O vermelho traz #7 já no lado apropriado. Apenas a barreira ativa expulsa investigadores do epicentro e proíbe entrada. A ação do verso gasta três pistas e manda ler o verso de #5.

A rota de sete perdições em #5 acrescenta #8 e #9. Acrescentar ao repositório as fichas de perdição e explosão, revelar os marcadores, manter só o vermelho e arquivar #4, #6 e #7. Se não houver marcadores, usar o espaço inicial. Para entrar no futuro usar a ação do epicentro. O futuro não é adjacente a nenhum espaço. Sua perdição vai para a ficha do cenário e seu encontro é substituído por dois horrores. Conhecimento −2 bem-sucedido transfere **uma** pista da ficha para #8. Cinco sobre #8 ou treze perdições na ficha apontam para desfechos diferentes no mesmo verso de #9.

As demais relações em `citations` registram a menção e seu contexto. Exemplo de reutilização real, #134 pode acrescentar #25. Uma referência não concede por si só permissão para resolver a carta. Confirmar efeito, face e condição antes de automatizar.
### FAQ local de 12/03/2019

- **Perdição**. Uma ficha de cada vez na ordem escolhida pelo grupo. Entre fichas, resolver o que foi ativado. Em Azathoth, na explosão e no evento de perdição, o motor mostra uma ordem por configuração final distinta. A escolha usa a fila de decisões da mesa. O tabuleiro e o reembaralhamento da explosão aguardam a resposta. A ficha já retirada do mito não se repete.
- **Exemplo da Ribeira**. Caverna Negra com duas, Cemitério com uma, Armazém sem nenhuma. Se a Caverna recebe a primeira, a anomalia surge com a terceira local e desvia as duas restantes. Cemitério, Caverna e Armazém nessa ordem desviam só a última. Para o futuro bot, comparar tanto o aumento no cenário quanto os locais em que ainda se pode defender. O menor aumento imediato é uma heurística, sujeita ao estado da partida.
- **Espaço instável, Guia 448**. Todos os locais distintos marcados na carta superior do descarte ficam instáveis, mesmo se um ícone se repetir. A base dos treze cenários contém 34 CardIDs de evento com mais de um espaço marcado. Se não houver descarte, usar o espaço inicial da ficha correspondente.
- **Explosão, errata 450.9**. Depois de usar a carta, embaralhar o descarte de eventos e colocar sob o baralho. Em uma rua, seguir a instrução de redirecionamento do efeito aplicável.
- **Dado alterado**. O novo número vale para os gatilhos de face, incluindo o 6 da Espingarda e a condição Amaldiçoado. O resultado anterior deve continuar disponível apenas para histórico e efeitos que o mencionem.
- **Movimento e ações**. Gabriel e a Motocicleta substituem o efeito da ação, consumindo a ação de mover. A ação concedida por Marie ocorre fora do turno e não consome uma das duas ações ordinárias, mas ainda conta para o limite de repetição da rodada. Usar um recurso e trocá-lo na mesma fase de ação não reinicia sua disponibilidade, conforme 410.4.
- **Perdas**. Os limites voluntários de dano e horror são vida e sanidade do recurso, respectivamente, conforme 434.12 e 460.12. A transferência de Calvin não conta como sofrer perda, não abre prevenção e só envolve outros investigadores ou aliados, nunca itens e talentos.
- **Criaturas**. O destino ou a presa segue o caminho mais curto. Entre destinos ou alvos admissíveis, preferir o mais próximo e apresentar empates à mesa, conforme 202.2d e 202.2g.

O registro da FAQ é referência para implementação e testes. Para saber quais efeitos já funcionam, consulte a matriz e os testes, além das notas de progresso.
### Fissura Temporal · 36 trechos

Guia 416.3d e cartas físicas 960100 a 961200. Contar a perdição no espaço de encontro no momento da compra. Guardar esse número antes de qualquer remoção ou recarga. Uma carta pode agrupar 0 e 1, outra agrupa 1 e 2 ou 2 e 3. Consultar [faixas.json](server/faixas.json) pela carta. A mesma precaução vale para as 24 cartas de terror, que contam as fichas de terror da vizinhança e podem ter a faixa superior começando em 4, 5 ou 6.

- São 30 testes e seis efeitos sem teste nas doze cartas de Fissura Temporal. Aplicar a penalidade impressa e a do Andarilho separadamente. O local visitado determina remoções, a miniatura permanece na origem salvo efeito de movimento.
- Escolha na vizinhança e remoção local têm alvos diferentes. A 960900 na faixa 1 permite pagar um espólio, limpar o espaço local e escolher uma segunda remoção em outro espaço. A 960500 pode exigir dois dólares. A 960400 oferece pacto e a 960700 atraso. Apresentar recusa. Impedir pagamentos indisponíveis.
- Resolver os dois horrores de 960800 e os dois danos de 961200 antes do benefício. Permitir alocação. O ganho de espólio vem da impressão, mesmo se há menos perdições que a quantidade indicada para remover. Limpar durante o encontro não dispara automaticamente a ação de defender. Devolver a carta ao fundo ao terminar.
- Em mesa personalizada, se a quantidade exceder as faixas impressas, resolver manualmente. Os demais baralhos de anomalia e terror têm seus intervalos registrados na base, ainda sem automação de efeitos.
### Ruas de Azathoth

Associar cada uma das sete ruas ao tipo impresso Residencial, Ponte ou Arborizada. Usar a seção do tipo, independentemente do número no mapa. Os CardIDs 963700 a 964400 têm 24 trechos e 11 testes. Instrução de fazer aparecer uma pista coloca a ficha no tabuleiro e mistura o evento com o topo da pilha de encontros. Não entregar uma pista ao investigador.

- **Atalho na 964100**. Ao passar, alcançar até dois espaços, ignorando monstros no caminho. Mantive bloqueada a barreira da carta 7 e aplico a verificação de engajamento no destino depois de terminar o efeito. Ao falhar, colocar um monstro exausto no local, sem buscar a presa indicada pela face de aparecimento.
- **Movimento da 964200 e carona do Armazém**. Deslocamento concedido por encontro não consome a ação Mover. A miniatura pode permanecer na origem. Fechar a escolha apenas quando a mesa aceitar o destino ou recusar. Quando Andarilho visita o espaço, interpretei a expressão "como se estivesse" usando o local visitado como origem do alcance. Recusa mantém a posição real. Esse detalhe é uma interpretação para validação em mesa.
- **Vitrine, perdas e recompensas**. A oferta pela metade permite um item comum, arredondando o custo para cima. Uma perda obrigatória de dinheiro descarta o que houver até o valor, enquanto uma opção com pagamento indisponível deve permanecer fechada.
- **Escolhas**. A devolução da mercadoria na ponte da 964300 recupera o próprio investigador. Se não devolver, ele recebe um item comum. A cesta da 964400 admite recusar, recuperar dois de vida pagando um dólar ou recuperar sem pagar e ficar amaldiçoado. Respeitar o limite de vida e as regras de condições opostas.
### Consulta do Tabletop e conhecimento público

Os testes em [Lua](tools/test_tabletop.lua) usam apenas CardID e estado que a mesa já revelou. Ao encontrar uma pilha de eventos conhecida como vazia, passar `nil`. Se a carta existe mas o identificador está ilegível, interromper a decisão e pedir conferência. Consultar [a API local](BIBLIOTECA.md#consulta-em-lua) antes de programar novas leituras de imagens. Não inferir ativação do códice por referência cruzada. Em um encontro com abertura e duas opções, resolver a abertura uma vez e deixar a escolha com o investigador antes de consultar consequências. A revisão visual de uma transcrição é independente de haver código para seu efeito.
### Manchetes de Azathoth

O sorteio monta uma pilha com 13 das 32 cartas do baralho base. A ficha de manchete retira a carta do topo uma vez. O Guia 464 atribui o texto ao investigador que comprou, salvo indicação específica. O texto jornalístico é decorativo. Uma comum vai ao descarte após a resolução, inclusive se a perda derrotar o investigador. Um rumor substitui o anterior no códice. Se o baralho acabar, uma tentativa de compra coloca uma perdição na ficha de cenário. O sorteio das fichas continua para um investigador já derrotado, mas, sem uma ficha de investigador ativa, a notícia comum fica para conferência manual.

As chaves abaixo abreviam os dois dígitos finais dos CardIDs 589900–589931. Para consultar todos os efeitos em Lua use `r.carta(589927).programa`. A execução durante a partida fica no [motor](server/headlines.js) e os exemplos de estado ficam em [testes](tests/manchetes.test.js).

| Cartas | Decisão e consequência |
| --- | --- |
| 00, 21 e 22 | Desengajar antes do movimento para espaço instável, sem exaurir os monstros. Verificar o engajamento na origem e no destino. Na 21, escolher outro investigador ativo. Sem outro investigador, não há alvo. Na 22, escolher entre perdição e monstro no espaço atual. |
| 01, 02, 03 | Ter pista na ficha pode causar maldição. A 02 e a 03 admitem Pacto Obscuro como custo alternativo. A condição de mesmo nome já presente inviabiliza esse custo segundo 432.5. Preservar o verso oculto. |
| 04, 05, 12 | Consultar ambas as opções impressas antes de alterar as fichas. Em uma rua, escolher um espaço de vizinhança adjacente para a perdição. Na instrução de duas no mesmo espaço, resolver uma de cada vez para verificar anomalia entre fichas. |
| 06, 07, 10, 11 | Rumores. Os efeitos persistem enquanto a carta estiver no códice. Aplicar a janela de acerto ou a regra de compra conforme o título. |
| 08, 15 | A 08 rola um dado avulso, sem proficiência, sucessos ou rerrolagem de teste. A 15 conta pistas no centro da vizinhança. Definir a divisão entre dano e horror e então abrir prevenção e alocação. |
| 09, 23, 24, 25 | Decidir sobre cada feitiço, um item específico, cada item ou cada pista pessoal, respectivamente. Não expor mão ou nomes descartados aos outros jogadores. A mesa soma as perdas da mesma carta antes da alocação. Reavaliar a interpretação quando um efeito de prevenção distinguir instâncias. |
| 13, 26, 29 | Cada sucesso em Determinação evita uma unidade de três horrores ou três danos. Na 29, Determinação −1 e uma perdição só em falha. |
| 14 | Vida restante de qualquer monstro não épico determina o dano. Resolver a alocação antes de derrotá-lo. Guia 418.5f distingue um monstro épico de arquivo de uma elite de carta comum. Derrota direta não é ataque e não rende espólio de ataque. |
| 16, 17, 18, 20 | Contar perdição no próprio espaço ou monstros na própria vizinhança. Uma rua não pertence à vizinhança, nem as ruas formam um bairro. |
| 19, 27, 28, 30, 31 | Em zero sucessos, penalidade. Com um ou dois, receber o benefício antes da penalidade. Com três ou mais, só o benefício. A 27 usa Influência, as demais Determinação. Benefícios respectivos de espólio, aliado, bênção, curiosidade e dinheiro. |

Guia 467.5–6 determina usar o fundo do baralho de monstros. Um destino ou estado explícito substitui o texto de aparecimento. Esta leitura também corrige o atalho da rua 964100. Para manter o sigilo, a consulta da notícia expõe ao dono apenas a escolha atual. A continuação manual deixa na mesa a face pendente e conserva as operações já resolvidas.
### Acerto de Contas nas treze fichas

Conferi nas frentes indicadas o quadro do Acerto de Contas. A verificação é desse quadro e não se estende à transcrição das outras partes da ficha. [O planejador em Lua](tools/acertos.lua) separa o efeito impresso das escolhas que a mesa ainda deve resolver. Os testes verificam também alvos ausentes, locais de rua e quantidades repetidas.

| CardID de referência | Cenário | Efeito impresso a planejar |
| --- | --- | --- |
| 40403 | Azathoth | Uma perdição por cultista, mesmo com mais de um no mesmo espaço. Na rua, escolher espaço de vizinhança adjacente. |
| 40402 | Véu | Uma perdição por espaço com cicatriz. |
| 40401 | Banquete | Uma perdição na ficha. |
| 40400 | Ecos | Cada investigador sofre horror igual à perdição local. |
| 59200 | Sonhos | Cada investigador coloca uma perdição no próprio espaço ou sofre um horror. |
| 59400 | Lanterna | Com perdição local, sofrer um único horror ou descartar uma concentração disponível. |
| 59300 | Ithaqua | Uma perdição em espaço escolhido em Innsmouth e uma em Kingsport. |
| 59500 | Tiranos | Espalhar terror uma vez em cada vizinhança com pelo menos um abissal. |
| 27300 | Tiros | Sem gangue hostil, fazer aparecer um cultista. |
| 27400 | Silêncio | Se alguma vizinhança chega a duas pistas, colocar uma única perdição na ficha. Não somar pistas entre bairros. |
| 93200 | Obrigados | Uma perdição por espírito no espaço dele. Se não houver espírito no tabuleiro, fazer aparecer um. |
| 991400 | A Chave | Quem não estiver engajado move um espaço em direção a um instável, salvo se sofrer um horror. |
| 560000 | Lamento | Colocar um aliado voltado para baixo na rua mais próxima de um instável, depois fazer aparecer um monstro em um instável. |

A distância e a legalidade das rotas dependem do mapa vivo. Conservar as opções de empate e a ordem impressa. No Lamento, não consultar a identidade do aliado colocado como espectador. Em Sonhos e na Chave, o mapa inicial não esgota as peças que podem entrar. O índice contém todos os eventos, incluindo os separados na preparação.
### Pactos, condição oculta e versos alternativos

- **Guia 432.5–7, Aprenda a Jogar p. 13 e cartas 589801–589806**. O lado inicial dos seis Pactos é Back no save. Face é a dívida. O baralho começa embaralhado. Mostrar ao dono somente o lado atual, inclusive após recarga. O giro antes de uma instrução é uma exceção de mesa que exige confirmação. Preservar a orientação de cartas que já estavam numa partida salva.
- **Acerto**. O dado do Pacto não é um teste. A janela de rerrolagem precede a revelação. A Voz do Mensageiro permite sofrer um horror para rerrolar qualquer subconjunto uma vez por rolagem. Distribuir a perda antes de rerrolar. Benção Sombria usa dois dados e afasta bênção e maldição. Interpretei um ou mais dados com resultado 1 como uma única revelação. Os demais jogadores aguardam sem ver os valores ou a carta.
- **Cartas fora da seleção padrão**. Nos Pactos 51800 e 51900 Back também contém a instrução inicial. O Espectro Tétrico é Observador, engaja ao ser revelado e proíbe evadir, desengajar ou trocar de alvo. A Praga Virulenta causa perdas diretas. Detido, na face 27600 de Procurado, atrasa e manda descartar.
- **Variantes do mod**. O Silas 991100 inclui o Arpão 991200, que usa uma mão, dá +3 Força ao atacar e permite trazer um monstro adjacente antes do ataque. O Peter promocional 991300 oferece Sonhos Sombrios no lugar de Andarilho. As duas fichas ficam distintas das escolhas na mesa base.
### Escolha da ordem e resolução das seis dívidas

Regra 204.12a–c. Na retirada, considerar ficha do cenário, códice e cartas dos investigadores. A mesa escolhe a ordem dos efeitos simultâneos. O líder registra a escolha compartilhada e os donos confirmam os custos pessoais. A pilha de continuações é interna, persiste ao reconectar e só volta à sequência anterior depois da resolução completa da carta atual. Não antecipar o conteúdo de uma dívida durante a escolha de ordem. Versos conferidos no [motor de Acerto](server/reckoning.js) e em [testes](tests/pactos.test.js).

| CardID | Resolução após revelar |
| --- | --- |
| 589801 | Colocar três perdições no próprio espaço. Na rua, escolher destino adjacente para cada uma. Conferir a anomalia entre fichas. |
| 589802 | Escolher outro investigador ativo para ser devorado. Sem outro investigador, não há alvo. |
| 589803 | O próprio investigador é devorado. Regra 438.1 remete à derrota, independentemente de vida ou sanidade. Aplicar as consequências da derrota uma única vez. |
| 589804 | Um monstro por espaço do bairro. Resolver aparecimentos antes de curar todos os monstros, inclusive os já presentes fora do bairro. Os engajados causam perdas ao investigador correspondente. Como a carta não manda realizar um ataque, a implementação não abre Patavinas por esse efeito. |
| 589805 | Resolver seis retiradas extras em sequência. A regra 204.4 conserva a obrigação mesmo depois de derrota. Não aumentar a contagem normal do turno. Resolver manchete, escolha, pagamento ou outro Acerto completamente antes de avançar. O Pacto revelado não dispara outra vez. |
| 589806 | Descartar três pistas ao todo das fichas de investigadores ou do cenário. Descartar todas se houver menos de três. Com zero ou uma descartada, acrescentar uma perdição ao cenário. As pistas nas vizinhanças ficam no mapa. |

A opção manual após a revelação mantém a face atual na mão. Após uma dívida resolvida, a carta volta ao baralho em posição aleatória. Em cada save, Face e Back são os nomes das imagens físicas. A consulta privada inicia o Pacto em Back e oferece Face para estudo.
### Padre Mateo e a escolha de um efeito de Acerto

- **Manter a Escuridão Afastada, 706500, errata do proprietário**. Uma vez por rodada, antes de resolver **um efeito**, seu portador pode testar Conhecimento −1. Ocupa uma mão. Custo de um horror, substituível por um espólio. Não gasta ação. Ao passar, impedir aquela fonte até terminar a fase do Mito. Se falhar, resolver o efeito normalmente. Recusar não gasta o uso.
- **Decisão**. A oferta ocorre depois da escolha de ordem e antes de revelar os dados de um Pacto. Não filtrar pelo jogador que retirou a ficha. Guardar a identificação da fonte por carta, cenário ou habilidade e dono. Impedir o Pacto de outro investigador não impede o cenário nem um segundo Pacto. Em nova retirada na mesma fase, omitir a fonte impedida. Limpar a supressão ao trocar de fase.
- **Interpretação**. A seleção parte dos efeitos aplicáveis ao retirar a ficha. Descartam-se fontes que saíram de jogo antes de sua vez. O surgimento de uma nova fonte por um efeito anterior da mesma ficha ainda exige conferência. Para o Tabletop, persistir a escolha, a fila e os custos no servidor sem divulgar a dívida escondida aos jogadores. Casos de sucesso, falha, recusa e reconexão em [pactos.test.js](tests/pactos.test.js) e [experience.spec.js](tests/experience.spec.js).

### Encontros de Evento de Azathoth · 24 cartas, 72 trechos

O número de rodapé identifica a carta no baralho. O CardID identifica o registro do mod. O símbolo de perdição identifica o local afetado pelo descarte, mesmo quando o encontro ocorreu em outro local. A posição da palavra “receba” define a ordem da recompensa. Se a pista vier antes da opção de gastar, a recusa mantém a pista. Se a pista depender de adquirir algo da vitrine, olhar e desistir não conta como compra. Em uma alternativa entre pagar e testar, escolher um caminho não dá direito a tentar o outro após a falha.

- 39715, 7/24, Lanchonete da Velma. Pista obrigatória. Só em seguida, opção de gastar $5 por três de vida no investigador ou em um aliado. O Bar do Hibb da mesma carta cobra $1 por sanidade e testa Observação para a pista. Conservar custos separados por local.
- 39610, 23/24, Manicômio. Quem aceita gastar $1 recupera dois de sanidade pessoal e recebe a pista. Já 39606 admite escolher um aliado para os três de sanidade. Diferenciar “recupere” de “você ou um aliado recupera”.
- 39712, 1/24, Lanchonete. Primeira cura sem cobrança. A segunda cura e a pista dependem de pagar. Em 39921, 18/24, Cemitério, contar $1 por sucesso de Força após conceder a pista. Um teste sem sucessos não cancela essa pista.

A compilação compara os testes e os modificadores do texto conferido com os programas e verifica os pagamentos em dinheiro e os alvos de recuperação dos eventos. Ver [testes de encontros](tests/encounters.test.js), [verificação da biblioteca](tools/test_biblioteca.py) e [testes em Lua](tools/test_tabletop.lua).

### Encontros comuns · leitura dos cinco bairros

Os 120 trechos de bairro, 24 de rua, 36 de Fissura Temporal e 72 de evento de Azathoth passaram pela conferência com as respectivas imagens. A coluna de programa em SQLite e o campo programa dos trechos em Lua representam os efeitos. O sinalizador revisado identifica a conferência textual. Não significa que todas as combinações de jogo foram exercitadas.

- Nas Docas 961700 e 961900, a quantia de três se aplica ao dinheiro. O custo alternativo é um único espólio. Na 961800 o item comum vem depois do pagamento por sucesso e independe do número de sucessos.
- Na 961300, Clube do Tique-Taque, a primeira recuperação inclui o aliado e a segunda é pessoal, com descarte de concentração. Na 961600, Ilha Não Visitada, o Pacto habilita duas concentrações mesmo acima do limite. Na 961800, mesmo local, as duas concentrações seguem o limite normal.
- Na Estação 963400, escolher aposentadoria exclui o aliado. Na Gazeta 963400 e na Delegacia 965300, fazer aparecer uma pista não equivale a receber uma pista. Na rua arborizada 964400, comer sem pagar preserva a recuperação de dois de vida e traz a maldição.
- Para o bot, comparar alternativas só depois de separar efeitos incondicionais, custo opcional, teste alternativo e consequências de cada resultado. Conferir as precondições com a mesa antes de propor a decisão.

### Preparação e interpretação do mapa das 13 fichas

Comparação das 26 imagens físicas distintas com os registros em Lua e no acervo. A biblioteca e o módulo Lua priorizam a ficha do mod. O arquivo de origem foi preservado. Ler as quantidades de perdição impressas antes da instrução geral de espalhar perdição. Em Azathoth há cinco no diagrama e uma retirada de evento adicional. Ao esvaziar o descarte, o espaço instável volta a ser o de início do cenário.

- Em Tiranos da Ruína, a ficha 59500 indica Hospedaria Gilman, Costa de Innsmouth. Armazém figura no script e na ilustração de exemplo do manual, mas a Ribeira não pertence a esse mapa. O símbolo do Híbrido em Transe está no Recife do Diabo. Essa escolha de fonte afeta também o cálculo de instabilidade com descarte vazio.
- Em Filhos de Ithaqua, a ficha 59300 tem oito perdições iniciais. Kingsport Central tem duas. As outras seis peças têm uma cada. No Centro e na Zona Sul o cadastro anterior indicava duas por peça.
- Na fonte AHRDIcons, F4C2 é a cruz de plataforma ferroviária, F4C3 são as placas da estrada e F4C4 é o leme da balsa. Onze rotas corrigidas nas fichas 59300, 59400 e 59500. A 59200 já correspondia aos símbolos. O suplemento Sob Ondas Tenebrosas distingue o deslocamento voluntário pago na rota, a oportunidade gratuita do encontro de rota e a adjacência do mesmo tipo para monstros.
- Na preparação de Sonhos de R’lyeh, reservar os 16 eventos de Innsmouth e Kingsport. Em A Chave e o Portal, reservar os quatro do Mundo Subterrâneo. O módulo identifica a composição inicial das 13 fichas e devolve cópias. Ainda cabe ao executor embaralhar, decidir e modificar o estado quando uma instrução do códice mandar integrar a reserva.

### Banquete para Umôrdhoth · arquivo #10 a #19

- **#10**. Com pelo menos três pistas na ficha, descartar todas. Ao virar, dar Lita ao líder e colocar o Caçador Mascarado separado engajado com ele. Misturar #13 a #17, cada uma com as duas cartas do topo da vizinhança correspondente. Colocar um marcador oculto em cada vizinhança. Adicionar #12 e arquivar #10.
- **#11**. Oito perdições na ficha ou a colocação do quinto marcador por #12. Se #10 ainda estiver ativa, resolver o verso dela antes de aparecer #19 no Morro do Carrasco. Adicionar #18 e arquivar #11.
- **Interpretação**. No caso de #11, a ordem direta de virar #10 não exige o descarte condicionado da frente. Se as duas condições coincidirem, devolver as reações separadamente e reavaliar a segunda após resolver a primeira.
- **#12**. Ao aparecer um adorador, remover o marcador de sua vizinhança. Ao ser derrotado, devolver o monstro à caixa e pôr um marcador na ficha. Os seis adoradores são os da ficha de cenário, incluindo o Caçador Mascarado. Não contar marcadores de bairro como derrotas.
- **#13 a #17**. Resolver apenas o trecho local. Independentemente do sucesso ou da compra, depois fazer aparecer o adorador separado e devolver a carta ao arquivo. Drew engaja com quem fez o encontro. Billy, Herman, Ruth e Alma têm destinos fixos. A Botica de #16 oferece a escolha privada de um entre três feitiços por $3. As cartas restantes vão ao fundo.
- **#18 e #19**. Vida de Umôrdhoth igual a 8 mais quatro por investigador inicial (Guia 440.3), menos duas por marcador na ficha. Ataque com Força −2 e evasão com Observação −1. Enorme, Caçador, movimento um, três danos e três horrores. Ao atacar, gastar opcionalmente pistas da ficha para dano extra. Vitória ao virar #12 após a derrota do monstro, derrota do grupo ao virar #18 com quinze ou mais perdições. [Plano em Lua](tools/banquete.lua) e [trechos de arquivo](tools/banquete.py).

### Barreira de Azathoth · recuo da carta #7

- Ao revelar o marcador vermelho com a barreira ativa, cada investigador presente e em jogo recua um espaço. Cada jogador escolhe o próprio destino entre espaços adjacentes.
- **Convenção**. A fila de recuos da carta #7 começa por quem revelou e segue a ordem dos assentos.
- Trata-se de deslocamento por efeito. Somente a revelação consome a ação. Não há tarifa ou bônus de movimento. Se o verso de #6 já estiver ativo, usar o verso de #7 sem recuo. Uma escolha antiga de destino enviada junto à revelação vale apenas para o próprio revelador.
- Manter decisões pendentes no estado da sala para permitir reconexão. Reavaliar engajamentos à chegada de cada investigador.

### Véu do Crepúsculo · arquivo #20 a #28

- Início na Pensão da Ma, uma cicatriz aberta na Caverna Negra, monstros da Loja separados, códice #2, #20 e #21. O Acerto espalha uma perdição por espaço com cicatriz aberta. Preservar a posição de cada marca virada para baixo. Curá-la reduz a vida do épico em três e impede uma nova marca na mesma vizinhança.
- #20 usa a soma de pistas e perdições da ficha. Com duas, virar #20 e #21 antes da escolha individual. Pelo menos uma adesão mediante Pacto Obscuro acrescenta #24 e #25 uma única vez. Se ninguém aceitar, misturar os monstros separados, acrescentar uma ficha de Monstro e uma de Explosão ao repositório e incluir #22. Arquivar #20.
- #21 reage ao aparecimento da anomalia nos dois lados. Somente em vizinhança sem marca, escolher entre todos os espaços empatados com mais perdições. Após virar #21, ação no espaço de uma cicatriz aberta custa duas pistas da ficha de cenário e vira a marca.
- Sem aliança, primeira cura de #22 coloca duas marcas em bairros livres distintos e acrescenta #23. Vitória em três curas com #23. Na rota da Loja, primeira cura de #24 exige escolha do grupo. Permanecer acrescenta a frente de #26 e coloca duas novas marcas. Trair resolve diretamente o verso de #26. Arquivar #22 ou #24 após a decisão correspondente.
- A ação de #25 requer uma anomalia na vizinhança. Conhecimento −1. Passar permite ir a qualquer espaço em vizinhança com anomalia, inclusive a própria. Falhar desloca ao instável antes do horror. A carta permanece se a Loja for abandonada. Com #26 e três curas, virar #25. Apenas os realmente leais vencem. Não deduzir lealdade de um Pacto.
- Perdição na ficha também pode encaminhar ao verso de #26. Com #22 ou #24, seis exigem antes uma marca em bairro livre. Com #23, oito. Com #26, nove. A ordem de ler o verso pula as duas marcas da entrada pela frente. Surgem #28 na Sociedade Histórica e #27 no códice. Arquivar #26 e a carta que mandou ler seu verso.
- #27 interrompe o trecho que menciona Carl Sanford. Verificar a seção local, nunca o texto da carta inteira. O Serviçal vai ao investigador, engaja e causa dois danos e dois horrores. Sete trechos identificados no acervo completo. A presença da frase sozinha não ativa a regra. Os três da Loja do Monte French estão fora do mapa inicial deste cenário.
- #28 é Espreitador e coloca uma perdição no próprio espaço. Após se desengajar dele, o investigador coloca uma no espaço em que está. Vida de dois mais dois por investigador inicial e três por cicatriz aberta. Testes de ataque e evasão sem modificador. Derrotar o Serviçal dá vitória. Treze perdições na ficha com #27 levam à derrota. Reavaliar condições concorrentes a cada resolução. [Consulta e exemplos](BIBLIOTECA.md#véu-do-crepúsculo-em-lua).

### Ecos das Profundezas · arquivo #29 a #40

- Começar no Observatório, com #2, #29 e #30. O Acerto causa horror a cada investigador conforme a perdição no espaço dele. A progressão da investigação independe da trilha de perdição. Três pistas na ficha ativam #29 sem consumi-las. Acrescentar #31, separar #32–35 e arquivar #29.
- Ação de #31 no Observatório. Gastar duas pistas da ficha por carta sorteada dentre as separadas restantes. Anexar ao baralho local mantendo visível o efeito. O anexo reage à resolução do encontro naquela vizinhança. Não inserir na pilha de compras. Ver [FAQ da editora, p. 1, 407.5h–i](https://cdn.svc.asmodee.net/production-fantasyflightgames/uploads/2026/09/ahb_faq_9-18-20-good.pdf#page=1).
- #32 Ribeira testa Força, #33 Centro testa Observação, #34 Zona Norte testa Influência e #35 Universidade testa Determinação. Todos são opcionais, com −2 e um dado extra por espólio gasto. Sucesso põe um marcador na ficha e devolve o anexo ao arquivo. A falha mantém o anexo.
- No quarto marcador, arquivar #31 e acrescentar #36 apenas se #38 ainda não entrou. Nas Docas do Rio, #36 dá uma ação de Conhecimento −2 com o mesmo bônus por espólio. Vitória em caso de sucesso.
- Quatro perdições na ficha ativam #30, trazendo o Serviçal #39 à Ilha Não Visitada e substituindo #30 por #37. Nove ativam #37, arquivando #36 se presente, fazendo Cthulhu #40 aparecer nas Docas e trocando #37 por #38. Nenhuma instrução remove #39. Se #38 chegar primeiro, ainda é útil investigar. Os marcadores continuam reduzindo a vida de Cthulhu. Com #38, derrotá-lo dá vitória e treze perdições dão derrota.
- Ambos os épicos são Enormes e Espreitadores. Engajam e atacam todos no espaço e não ficam exaustos (446). Somente uma ativação de monstro preparado causa um horror a cada investigador, independentemente do local (202.2f). Não aplicar esse horror como parte do ataque. #39 tem vida 4 + 2 por investigador inicial, #40 tem vida 8 + 4 por investigador inicial − 3 por marcador.
- **Interpretação**. Aplicação do Guia 467.9 em conjunto com #38. Reavaliar dano acumulado contra a vida atual ao mudar marcadores. No solo, quatro marcadores deixam a vida de Cthulhu em zero. O plano propõe vitória mesmo com zero dano. Não foi localizada uma exceção específica na FAQ. Confirmar no mod antes de delegar esse encerramento automático.

### Ações adicionais · Marie e Patrice

- Veludo Esfumaçado (702100) ocorre após a ação de Marie e pode oferecer a mesma ação em qualquer espaço uma vez por rodada. Verificar as restrições e os bens de quem vai agir. A oferta dispensa estar na vez e ter uma ação normal sobrando. Não dispensa o limite de repetição na rodada (401.4), engajamento, alvo ou custo. Não encadear uma nova cópia por ter recebido a ação.
- Melodia Cativante (706900) permite a Patrice defender mesmo engajada. Um monstro no espaço que possa ficar exausto basta como alvo mesmo sem perdição ali. Cada sucesso usado para esgotar um alvo deixa de poder remover uma perdição. Aplicar a mesma regra na oferta de ação adicional, prévia e resolução. Com todos os monstros exaustos e sem perdição não há alvo.
- O verso do CardID 706700 na imagem identifica Patrice Hathaway. O cabeçalho Wendy Adams veio da transcrição do catálogo. A biblioteca corrige a linha e conserva o dado de origem.

### Tiros na Escuridão · arquivo #41 a #52

**Preparação e três linhas simultâneas**. Começar na Delegacia de Polícia com #1, #41, #42 e #43. A fortaleza Sheldon é azul e fica nas Docas do Rio. A O’Bannion é vermelha e fica em La Bella Luna. Reservar os membros das gangues que sobrarem após a preparação, incluindo os exemplares excedentes de tipos já no baralho. O Acerto da ficha faz aparecer um cultista se nenhuma gangue estiver **hostil**. Uma gangue agressiva não satisfaz a palavra hostil. Esta condição só governa a ficha. Ainda há os Acertos próprios das cartas ativas.

| Situação do códice | Sheldon | O’Bannion | Acerto da ficha |
|---|---|---|---|
| #42 e #43 | Agressiva | Agressiva | Cultista |
| #44 e #45 com a face Sheldon | Cautelosa | Hostil | Sem efeito |
| #44 e #45 com a face O’Bannion | Hostil | Cautelosa | Sem efeito |
| #46 | Cautelosa | Cautelosa | Cultista |
| #47 | Hostil | Hostil | Sem efeito |
| #48 | Hostil | Amigável | Sem efeito |
| #49 | Amigável | Hostil | Sem efeito |

**Pressão sobre a cidade**. Em #41, contar qualquer tipo de ficha na ficha do cenário para o limiar de três, inclusive dano e horror. A quantidade de perdas vem apenas da perdição na ficha. Com uma pista, um dano e uma perdição, cada investigador escolhe um dano ou um horror. Com três pistas e zero perdição, a virada ocorre sem perdas. Após resolver, acrescentar #51 e virar #41. Com seis perdições, trocar #41 por #52 e acrescentar uma ficha de Explosão ao repositório. Doze perdições com #52 causam derrota.

- Acerto do verso de #41 por espaço com humanos. Na frente de #52, por monstro humano. Dois humanos no mesmo espaço produzem uma perdição no primeiro caso. No segundo, produzem duas e causam dois horrores a cada investigador e a cada aliado na vizinhança. Resolver as duas fontes sucessivamente, reavaliando o estado.
- Uma rua não pertence à vizinhança de destino da perdição. Pela regra 484.3, escolher um espaço de vizinhança adjacente para a perdição da rua. O texto de #52 toma a vizinhança do monstro como referência para o horror.
- **Interpretação**. Pela leitura conjunta de #52 com 495.1, não transferir automaticamente esse horror à vizinhança escolhida.
- Os humanos Sheldon são Assassinos Brutais (23600), Falastrão (24600) e Falsificador Violento (24700). Os humanos O’Bannion são Agitador Ineficaz (24100), Sicários (24300) e Executor da Máfia (24400). Corben Bouchard (23900) e Siobhan Riley (24800) são Serviçais, respectivamente Sheldon e O’Bannion. Contam para suas gangues, mas não para os efeitos que exigem Humano. Conferidos os dois lados físicos dos oito tipos. O filtro Humano também alcança cartas de outros tipos de grupo que tenham esse atributo.

**Escolha entre gangues**. O inimigo morto determina qual gangue propõe aliança. Derrotar um O’Bannion leva a #42. Derrotar um Sheldon leva a #43. Na recusa, misturar ao baralho um monstro reservado da gangue do morto e mandar o líder sacar e resolver uma ficha do mito. Na aceitação, misturar todos os reservados da gangue do morto e escolher um investigador para o talento. Colocar #44 e #45 do lado da aliança e arquivar #42 e #43. Não presumir que a morte que originou a aliança já pontuou em #44.

| Aliança | Adição ao repositório | Reputação | #44 na fortaleza aliada | Derrotas na ficha |
|---|---|---|---|---|
| Sheldon | Perdição | Aleijador (43800) | Influência para dois danos a O’Bannion em qualquer espaço e $1 | Um dano por O’Bannion. Quatro levam a #49 |
| O’Bannion | Monstro | Limpador (44600) | Influência para dois danos a Sheldon em qualquer espaço e uma concentração | Um horror por Sheldon. Quatro levam a #48 |

- Ao atingir quatro, retirar as fichas correspondentes e arquivar #44 e #45. Aleijador pode curar um de vida ou receber $1 quando quem o possui derrota um O’Bannion. Limpador pode curar um de sanidade ou concentrar uma proficiência ao derrotar um Sheldon. O marcador do cenário e o benefício pessoal têm destinatários diferentes.
- Em #45 a ação é na fortaleza **hostil**. Influência −1 para acrescentar #46. No Acerto aparece um membro da gangue hostil, a menos que se coloque uma perdição na fortaleza dela.

**Jogo duplo**. Ao entrar #46, arquivar #44 e #45 e misturar os reservados. Sheldon derrotado acrescenta horror e O’Bannion derrotado acrescenta dano. Uma ação de Influência pode descartar até o resultado em perdições ou humanos locais. Um humano descartado dessa forma não dispara uma derrota, não ativa a reputação e não alimenta contadores por derrota.

- No Acerto de #46, um investigador testa Influência. Retirar até o resultado em fichas de dano ou de horror. Para equilibrar três danos e um horror são necessários dois sucessos e a remoção de dois danos. Com igualdade, inclusive zero a zero, limpar as fichas e voltar à frente. Com desequilíbrio, cada investigador e aliado sofre um dano e um horror. Limpar as fichas. Na primeira falha, colocar um branco na ficha e voltar à frente. Se já havia um, acrescentar #47 e arquivar #46.
- **Interpretação**. Em #46, a instrução de virar após igualar as fichas encerra esse ramo. A penalidade seguinte só se aplica ao desequilíbrio.
- #47 traz um Serviçal e trata todos os marcadores brancos na ficha como vítimas. Somar um por investigador ou aliado derrotado. No Acerto o aliado do topo é derrotado, somando uma vítima. Quatro vítimas encerram com derrota. Distinguir uma derrota de um simples descarte.
- **Interpretação**. Ao passar de #46 a #47 o marcador anterior permanece e já conta como vítima, pois não há instrução de removê-lo.

**Objetivos das alianças**. Retirar do jogo os monstros da gangue amigável e embaralhar o baralho. As estruturas só são tratadas como enormes para atacar, causar dano e derrotar, conforme os verbos impressos. Não inferir deslocamento, ataque próprio ou espólio. A vitória é da gangue indicada e dos seus aliados leais.

- #48. Uma Base Sheldon em cada rua não arborizada. No mapa impresso, duas residenciais (Centro–Zona Leste e Zona Norte–Zona Leste) e duas pontes (Zona Leste–Distrito Comercial e Zona Leste–Ribeira). Uma vida por investigador em cada base, vitória O’Bannion ao derrotar todas. Acerto cura todo o dano de Corben se presente, senão o faz aparecer.
- #49. Fortaleza O’Bannion com quatro de vida por investigador e modificador de ataque −1. Vitória Sheldon ao derrotá-la. Acerto faz um investigador no espaço de Siobhan sofrer um dano e um horror. Só fazê-la aparecer se estiver fora de jogo. Corben e Siobhan são Elite 1, vida impressa dois. Se derrotados como parte de atacar, quem os derrotou sofre respectivamente um dano ou um horror. O dano da ação de Influência de #44 não transforma a ação em atacar.

**Vitória pela investigação**. #51 vira com quatro pistas na ficha e adiciona uma ficha em branco. Com seis, trocar por #50 sem consumir as pistas. Ação em cada fortaleza de Determinação −1. Gangue amigável dá dois dados extras. Caso contrário, cautelosa ou recurso com a gangue no título ou nos atributos dá um único dado extra. Os bônus não se acumulam. Transferir até um por sucesso entre as pistas existentes na ficha e a fortaleza local. Quatro pistas em cada dão vitória aos investigadores. Seis bastam para abrir a tarefa, porém a meta combina pelo menos oito.

- Recursos conferidos com nome Sheldon nos atributos são Amos Blythe (36700), Contrabandistas (42800), Aleijador (43800) e Capanga (44100). Com O’Bannion nos atributos são Chuck Fergus (36800), Estoque do Joey Vigil (43900), Limpador (44600) e Reforço Armado (44900). Membro da Gangue O’Bannion (702700) satisfaz pelo **título** mesmo com atributo Ganha-Pão. Normalizar apóstrofos apenas para busca. Menção no texto narrativo não basta.
- O verso de #50 imprime “Croben”. O nome do monstro na imagem 23900 e em #48 é Corben Bouchard. Preservar a grafia de cada transcrição e vincular o personagem pelo identificador.

### Bens iniciais · conferência dos símbolos

- Os 100 cabeçalhos do mod estão em [tools/bens.py](tools/bens.py). Manter o atributo composto conforme a linha impressa. A presença de uma palavra no efeito não a transforma em atributo. O Punhal Espiritual tem uma mão e traz Curiosidade Mágica. Becky ocupa duas mãos e traz Arma. Gabriel, Motocicleta e Caldeira Velha são Veículo. O Caminhão de Entrega também é Comum.
- Vinte cartas mostram custo de mãos, quinze de uma mão e cinco de duas. Onze feitiços têm custo impresso de horror, oito de um e três de dois. Distinguir esse custo de uma perda no texto ou de sanidade para absorver horror.
- Dezenove recursos mostram vida e sanidade. Ausência de um valor é diferente de zero impresso. A Caldeira Velha tem vida cinco e sanidade zero. Souvenir Precioso tem vida zero e sanidade três. Um valor zero não permite alocar aquela perda (481.7). Um recurso pode deixar o jogo ao atingir uma só das capacidades positivas. Não contar um zero impresso como derrota automática.

### O Silêncio de Tsathoggua · arquivo #53 a #60

- Preparação na Biblioteca Orne, com Yuggoth Emergente, #2, #53 e #54. No Acerto da ficha, se existir alguma vizinhança com pelo menos duas pistas, colocar uma única perdição no cenário. Três vizinhanças com duas pistas cada continuam gerando uma só.
- #53 vira com duas perdições. Fazer aparecer uma Aberração na Caverna Negra e marcá-la de branco. O marcador concede Elite 1 cumulativo conforme Calada da Noite p. 2 e Guia 440. Exemplo, o Terror Mórfico (24500) tem vida base dois e Elite 1. Se receber um branco, tem dois mais dois por investigador inicial. Em dois investigadores, seis. O marcador só passa à ficha quando o investigador que derrotou o monstro está no espaço dele. Descarte e derrota à distância não cumprem esse requisito.
- #54 vira com duas pistas na ficha, sem gastá-las. Colocar três cores ocultas na Caverna Negra, Prédio de Ciências e Ilha Não Visitada. Ação local para revelar. Vermelho é um engano, descartado. Verde vai para a Zona Norte e anexa #55 ao baralho correspondente. Azul vai para Cidade Alta e anexa #56. Revelados verde e azul, descartar qualquer restante e arquivar #54. O vermelho não bloqueia entrada neste cenário.
- #55 e #56 oferecem testes após resolver o encontro na vizinhança, respectivamente Observação e Determinação sem modificador. Só após passar, gastar duas pistas da ficha para virar, transferir o marcador da cor para a ficha e devolver o anexo ao arquivo. Não usar pistas pessoais nesse pagamento. #53, #55 e #56 verificam o mesmo limiar de dois marcadores na ficha para acrescentar #57 uma vez. Não é preciso que sejam ambos coloridos.
- #57 no Prédio de Ciências. A quantidade de pistas gastas da ficha forma o acervo de dados, sem proficiência indicada. Um teste bem-sucedido acrescenta exatamente um marcador. Cinco ou mais dão vitória. A carta não exige que #60 esteja ausente.
- #59 entra com cinco perdições, mantendo #53. A ponte removida é a que liga o Distrito Comercial à Universidade do Miskatonic. A ponte Zona Norte–Distrito Comercial permanece. Aplicar dois danos aos ocupantes da primeira e deslocá-los para espaços adjacentes. Trocar uma ficha do mito em branco por Explosão. Na remoção, procurar no repositório e depois nas fichas já sacadas. Adicionar diretamente ao repositório conforme Calada da Noite p. 2.
- Com nove perdições, virar #59. Fazer #60 aparecer na Botica de Curiosidades, com dois danos por marcador na ficha naquele momento. Os marcadores futuros não repetem esse dano inicial. Fazer uma Cria Disforme aparecer com marcador branco no Morro do Carrasco. Trocar outra ficha em branco por Perdição. Zerar a perdição na ficha, acrescentar #58 e arquivar #59.
- #58 substitui a colocação de perdição na ficha. Se um marcador foi colocado nela neste **turno**, descartar aquela perdição. Caso contrário, mover Tsathoggua e os engajados um espaço em direção ao Morro do Carrasco. Sair da peça devora a peça, descarta fichas e monstros nela e devora investigadores que ficaram. Mover dentro de uma vizinhança não significa sair dela. Ao remover uma vizinhança, retirar os encontros e também os eventos correspondentes do baralho e do descarte. Embaralhar o baralho, conservando a ordem dos demais descartes. Entrada na Cidade Alta dá derrota sem exigir chegar ao Morro. Derrotar o épico dá vitória.
- #60 é Enorme, Elite 4 e Espreitador. Vida oito mais quatro por investigador inicial. Devolver uma ficha de Explosão ao repositório na ativação. Não resolver uma explosão nesse instante. Ataque com modificador −3 e evasão sem modificador. Após os dois danos e dois horrores, cada atacado sofre atraso salvo se aceitar dois horrores extras.
- **Dúvida**. #57 fala em qualquer quantidade de pistas. A regra 491.3b estabelece um dado mínimo em um teste iniciado. A possibilidade de iniciar esse teste sem despender pistas ainda precisa de confirmação específica. Não converter a regra do mínimo em permissão automática de custo zero.

### Tiranos da Ruína · arquivo #61 a #75

- Ficha 59500 e Sob Ondas Tenebrosas p. 6. O exemplo do livreto menciona o Armazém. A ficha do mod indica Hospedaria Gilman na Costa de Innsmouth. Preparar #61, #62 e #63, terrores de Fartura Frenética, seis perdições iniciais e 14 fichas do mito. No Acerto, contar vizinhanças com pelo menos um Abissal, uma vez cada. Capturador Vagante (951400), Serva Corpulenta (954400) e Fera Alterada (955600) entram por nome, duas cópias de cada no preparo.
- Pelo atributo do acervo, o conjunto Abissal inclui Híbrido em Transe (950700), Caçador Frenético (950900), Brutamontes da Praia (951800), Cantor Marinho (951900), Titã Destruidor (952100), Capanga Híbrido (954900), Rebento do Oceano (955000), Predador das Águas Rasas (955200) e Espreitador do Rio (955800). Híbrido também é Sonhador e Capanga também é Humano. O Híbrido inicial fica no Recife do Diabo e o Capturador inicial na Zona Leste.
- **Dúvida**. #74 e #75 têm a linha “Arauto dos Abissais”. Guia 420 e 467.8b remetem ao atributo. Confirmar se a tradução no plural designa o mesmo atributo para a cura de #74 e para o Acerto da ficha. A colocação inicial dos épicos segue as cartas do arquivo.
- **Interpretação**. Em Sob Ondas Tenebrosas p. 12, o resumo da ficha de Espalhar Terror menciona uma perdição. A regra detalhada da p. 6 e o exemplo colocam uma ficha de terror e uma carta anexa. Registrar essa divergência e dar precedência à explicação detalhada. Com o baralho vazio, a p. 6 substitui o espalhamento por uma perdição na ficha do cenário. Pistas continuam entrando no baralho normal, separadas das cartas anexas.
- #62 vira ao atingir quatro perdições na ficha. No Acerto do verso, colocar uma perdição em um único espaço de cada vizinhança sem marcador branco, mesmo que o mapa mostre terminal, estrada ou outra rota de viagem. #64 define rotas brancas de investigação, inclusive viradas para baixo. A condição de oito perdições acrescenta #73 e arquiva #62.
- #63 vira ao atingir duas pistas na ficha. Manter as pistas. Embaralhar #68 a #71 sem olhar e colocar o baralho de investigações fechado próximo do códice. Acrescentar #64 e arquivar #63. A partir daí, cada pista **analisada** é descartada e cria uma rota aberta na vizinhança elegível com mais perdições. Conferir a cada pista quais vizinhanças continuam sem rota. O Guia 402 e 415 distingue a análise de outras formas de colocar uma pista na ficha.
- **Interpretação**. Empate de perdição em #64 ou #71. Excluir primeiro todas as vizinhanças que já têm uma rota, aberta ou fechada. Aplicar Guia 004 às empatadas no máximo restante. O grupo escolhe entre elas e o líder decide em caso de desacordo (463.4). Se nenhuma servir, #71 manda colocar só se possível. Em #64 a regra 003 permite ignorar a parte impossível, sem converter a pista descartada em pista na ficha.
- Sob Ondas Tenebrosas p. 6, p. 7 e verbete Habilidades de Encontro. Usar #64 substitui o encontro normal. O custo exige virar uma rota aberta na vizinhança. Resolver primeiro o terror obrigatório de #61 e reavaliar se o investigador continua apto. O texto de #64 obriga a virar a rota para revelar uma carta quando se usa a habilidade. As relíquias #68 a #70 são itens recebidos por quem revela e retornam ao arquivo quando descartadas. #71 entra no códice, faz aparecer um Abissal no espaço do investigador, repõe uma rota onde for possível e retorna ao arquivo. A emboscada não conta como relíquia.
- Distinguir três contagens. #64 considera todas as relíquias já reveladas, mesmo descartadas. #65 verifica a disponibilidade de uma relíquia para pagar a atração. A opção de adiar na própria #65 menciona a posse de menos de três. Cada revelação de relíquia chama #65 somente se estiver no arquivo. A terceira revelação também vira #64. Remover as rotas, devolver o restante das investigações ao arquivo e substituir uma ficha de Monstro por uma em branco. O Acerto de #64 passa a remover uma perdição de qualquer espaço.
- **Dúvida**. #65 fala no singular em ter menos de três relíquias para devolver a carta ao arquivo. Quando cada investigador tem uma e já saíram as três, a verificação individual e a coletiva dão resultados diferentes. Preservar a redação e assinalar o risco de não haver nova revelação para trazer #65 de volta.
- #68 dá a opção no começo do turno de colocar uma concentração no Diadema. Cada uma aumenta o valor correspondente e não admite gasto. No Acerto, descartar primeiro as concentrações pessoais correspondentes, depois todas as do Diadema. #69 permite recuperar uma vida ou sanidade após um ataque de monstro, uma vez por rodada, sem exigir que o ataque cause dano. No Acerto, a perda direta de um ponto e a recuperação de dois são de naturezas opostas. #70 aumenta todas as proficiências e no Acerto causa um horror direto e um dano direto. Guia 434.8 e 460.8 vedam alocação dessas perdas a recursos.
- #65 permite a qualquer investigador pagar uma relíquia. Dagon primeiro põe #74 no Recife do Diabo e acrescenta #66. Hidra primeiro põe #75 no Recife e acrescenta #67. Só a frente de #66 ou #67 permite, após dano ao primeiro épico, gastar pistas da ficha para somar um dano por pista. O primeiro derrotado fica sob a carta, fora do arquivo. A virada aguarda o Acerto. O segundo aparece no Recife e, ao ser derrotado, vira #65 para a vitória.
- No verso de #66 o Acerto de Hidra causa um dano e um horror a cada investigador. No verso de #67 o Acerto de Dagon faz aparecer um Abissal no espaço dele. Pagar uma única pista da ficha evita o respectivo efeito coletivo. O aparecimento de um Abissal procura um atributo no fundo e devolve as demais cartas reveladas embaralhadas ao topo. O espaço especificado prevalece conforme Guia 467.5–6.
- #73 verifica onde cada épico está **antes** de devolver as outras cartas ao arquivo. Se estiver no arquivo, fazê-lo aparecer no Recife. Se já estiver em jogo, recuperar vida igual ao número de investigadores. Se derrotado e sob #66 ou #67, não reaparece. Conservar #61 e rumores. Acrescentar #72 e virar #73. A partir desse verso, o Acerto custa uma pista da ficha ou acrescenta uma perdição nela. Doze ou mais perdições mandam ler o desfecho de derrota do verso de #72. Se ambos os épicos forem derrotados, a frente de #72 manda ler Vitória Sangrenta no mesmo verso.
- **Interpretação**. #72 redistribui danos no Acerto. Entre dois épicos com seis e dois danos, duas transferências deixam quatro em cada. Com seis e um, duas deixam quatro e três. Interromper quando a diferença não puder diminuir, evitando alternância infinita com soma ímpar. Sem outro épico, não há destinatário para a transferência.
- #74 e #75 mostram vida quatro mais três por investigador inicial, Força −1, Observação −0, um dano e dois horrores. Com dois investigadores, dez de vida cada. Guia 440 e 446. Ambos engajam todos no espaço, não ficam exaustos e voltam a engajar após a ação adicional de evasão se o investigador permanecer. Guia 408.2 exige desengajar de todos para obter a ação extra.
- Pai Dagon #74 é Espreitador. Cada Abissal recupera dois de vida na ativação. Retaliador exige estar engajado ao realizar a ação de ataque e não causar dano a Dagon nela, inclusive ao atacar outro alvo (Sob Ondas Tenebrosas p. 7). Ao desengajar de Dagon, fazer aparecer um monstro no espaço dele, após a ação adicional de evasão quando houver. Aqui não se exige o atributo Abissal.
- Mãe Hidra #75 caça o maior Conhecimento com velocidade um. Empatados são presas pelo Guia 478.1. Entre destinos válidos, o mais próximo precede os demais. Havendo empate de distância, escolha coletiva (202.2g e 463.4). Após engajar, o investigador testa Determinação e sofre um dano e um horror se falhar. Perseguidor reage a dano de investigador em outro espaço. Desengaja de todos e avança pela velocidade rumo ao causador sem engajar no percurso, conferindo os engajamentos ao final (Sob Ondas Tenebrosas p. 7).

### Tiranos da Ruína · Fartura Frenética

- Sob Ondas Tenebrosas p. 6 e #61. As doze cartas têm três faixas próprias, escolhidas pela quantidade de fichas de terror na vizinhança. Com quatro fichas, oito cartas usam a faixa superior e quatro usam a intermediária. O número de anexos determina as opções de sorteio, sem mudar a faixa. As linhas abaixo seguem o número impresso no rodapé, que difere da ordem dos CardIDs.
- Nos testes abaixo, o efeito descrito é o da falha, salvo indicação de escolha. Em todas as faixas superiores, depois de resolver o ramo escolhido ou o teste, descartar dois terrores da vizinhança **mesmo em caso de sucesso**. A carta usada no encontro volta ao fundo. A palavra “monstro” sem destino segue o aparecimento impresso. Para “não-humano”, excluir quem também tenha o atributo Humano, inclusive Capanga Híbrido (954900). Um destino explícito prevalece sobre o aparecimento da carta (Guia 467.5–6).

| Nº impresso e CardID | Faixa baixa | Faixa intermediária | Faixa superior antes do descarte de dois terrores |
| --- | --- | --- | --- |
| 1 · 968500 | 0–2. Descartar um espólio ou ficar Amaldiçoado. | 3–4. Atrasar ou fazer aparecer um não-humano. | 5+. Mover uma perdição local para a ficha a menos que receba um Pacto Obscuro. |
| 2 · 969400 | 0–1. Determinação, um horror. | 2–3. Observação −1, monstro. | 4+. Observação −2, duas perdições locais. |
| 3 · 968700 | 0–2. Observação, Maculado. | 3. Determinação −1, dois horrores. | 4+. Atrasar ou fazer aparecer um não-humano. |
| 4 · 968600 | 0–2. Determinação, um horror. | 3–4. Força −1, não-humano no próprio espaço. | 5+. Observação −2, duas perdições locais. |
| 5 · 968800 | 0–1. Força, Maculado. | 2–3. Determinação −1, monstro. | 4+. Força −2, duas perdições locais. |
| 6 · 968900 | 0–2. Observação, monstro. | 3. Observação −1, Maculado. | 4+. Determinação −2, dois horrores. |
| 7 · 969000 | 0–2. Força, monstro. | 3–4. Determinação −1, dois horrores. | 5+. Determinação −2, a falha tem texto narrativo sem ordem expressa de aparecimento. |
| 8 · 969100 | 0–1. Determinação, Maculado. | 2–3. Observação −1, monstro. | 4+. Determinação −2, Amaldiçoado. |
| 9 · 969200 | 0–2. Força, um horror. | 3. Força −1, uma perdição local. | 4+. Força −2, não-humano. |
| 10 · 969300 | 0–2. Determinação, monstro. | 3. Gastar um espólio ou ficar Maculado. | 4+. Ficar Amaldiçoado ou comprar e resolver uma ficha do mito. |
| 11 · 969600 | 0–2. Observação, um horror. | 3–4. Força −1, não-humano. | 5+. Força −2, Maculado. |
| 12 · 969500 | 0–1. Conhecimento, uma perdição local. | 2–3. Determinação −1, um horror. | 4+. Observação −2, não-humano no próprio espaço. |

- Guia 400.1d–h, 419.4–5, 432.4–5 e 458.1. Já atrasado impede pagar atraso em 968500 e 968700. Já Amaldiçoado impede oferecer a mesma condição como custo em 969300. Já possuir a condição impede duplicá-la. O texto de 589700 substitui receber a condição oposta pelo descarte da atual. Mover uma perdição em 968500 requer uma que já exista. Não criar uma nova para cumprir uma movimentação impossível.
- **Dúvida**. Na última faixa de 969000 o texto da falha diz que mais feras são atraídas. Confirmar se há errata aplicável. Até lá, preservar o teste e o descarte incondicional de dois terrores conforme a impressão do mod.

### Condições ocultas · Maculado e Procurado

- Guia 432.4–7 e Sob Ondas Tenebrosas, Condição Maculado. Receber uma cópia aleatória. A nomenclatura física do mod usa Back para o lado comum de Maculado e Procurado e Face para o resultado oculto. O CardID individual revela a variante e deve permanecer privado. A identificação por nome da condição basta até a revelação.
- Maculado. Depois de o próprio portador comprar uma ficha em branco ou de fazer aparecer pista, colocar uma perdição no espaço dele. O gatilho é a compra da ficha, distinto de receber uma pista ou fazer uma aparecer por outro efeito. No Acerto virar, testar Determinação sem modificador, resolver uma linha pelo número de sucessos e descartar a carta em todos os resultados.

| CardID de Maculado | Zero sucessos | Um sucesso | Dois sucessos | Três ou mais |
| --- | --- | --- | --- | --- |
| 62100 | Outro investigador à escolha, em qualquer espaço, sofre dois danos e dois horrores. | Outro investigador à escolha sofre um dano e um horror. | Sem efeito. | Sem efeito. |
| 62101 | Amaldiçoado. | Amaldiçoado. | Sem efeito. | Sem efeito. |
| 62102 | Portador sofre dois danos e dois horrores. | Portador sofre um dano e um horror. | Sem efeito. | Sem efeito. |
| 62103 | Receber Pacto Obscuro. | Receber Pacto Obscuro. | Sem efeito. | Sem efeito. |
| 62104 | Monstro no próprio espaço. Se engajar algum investigador, ataca. | Monstro no próprio espaço, sem ataque imediato por este efeito. | Sem efeito. | Sem efeito. |
| 62105 | Descartar um talento. Se impossível, descartar todas as concentrações. | Descartar todas as concentrações. | Descartar todas as concentrações. | Sem efeito. |

- Procurado. Descartar talentos de Reputação e impedir novos desse tipo. No Acerto testar Influência sem modificador. Com falha virar e resolver o resultado oculto. Com um sucesso manter a condição. Com dois ou mais descartar sem revelar. A restrição da face comum vale enquanto estiver ativa.
- 27500 Espancado causa dois danos. 27600 Detido deixa atrasado. 27700 Desarmado manda descartar uma arma sem o atributo Curiosidade. 27900 Abalado descarta todo o dinheiro. Em cada caso descartar a condição depois, inclusive se não houver recurso elegível (Guia 003).
- 27800 Assustado mantém uma penalidade de um dado nos testes da proficiência escolhida. A ficha de concentração na carta é um lembrete. Não resolver o descarte em nenhum Acerto da mesma fase da virada. Descartar no Acerto de uma fase posterior.
- 28000 Perseguidor Vingativo é um monstro Humano com vida três, Força −0, Observação −2, dois danos e nenhum horror. Engaja o portador quando revelado. Se deixar de estar engajado a um investigador, descartar. A transcrição antiga do acervo omitia os dois modificadores e as perdas.

### Filhos de Ithaqua · Cidade Congelada

- #61 e Sob Ondas Tenebrosas p. 6. Em cada carta, selecionar somente a faixa da quantidade atual de fichas de terror na vizinhança. Na faixa superior, resolver o texto e depois descartar dois terrores da vizinhança, independentemente da escolha ou do resultado do teste. O número abaixo vem do rodapé da carta. Nos trechos com proficiência, a consequência indicada ocorre ao falhar.

| Nº impresso e CardID | Faixa baixa | Faixa intermediária | Faixa superior antes do descarte de dois terrores |
| --- | --- | --- | --- |
| 1 · 970300 | 0–1. Sofrer um dano e um horror. Alocar o dano ou o horror a um aliado se possível. | 2–4. Conhecimento −1, uma perdição local. | 5+. Duas perdições locais. |
| 2 · 969700 | 0–1. Determinação, uma perdição local. | 2–3. Sofrer um dano. | 4+. Determinação −2, uma perdição local. |
| 3 · 969800 | 0–2. Conhecimento, uma perdição local. | 3–4. Uma perdição local a menos que fique atrasado. | 5+. Descartar um aliado. Só se impossível, uma perdição local. |
| 4 · 969900 | 0–2. Um dano a menos que fique atrasado. | 3. Conhecimento −1, Amaldiçoado. | 4+. Determinação −2, dois danos. |
| 5 · 970000 | 0–2. Uma perdição local. | 3–5. Maculado a menos que descarte um aliado. | 6+. Amaldiçoado. |
| 6 · 970100 | 0–1. Determinação, um aliado sofre dois danos. | 2–3. Conhecimento −1, dois danos. | 4+. Dois danos diretos a menos que descarte um aliado. |
| 7 · 970200 | 0–2. Conhecimento, um dano. | 3. Determinação −1, um dano. | 4+. Conhecimento −2, Amaldiçoado. |
| 8 · 970400 | 0–2. Determinação, Amaldiçoado. | 3–4. Sofrer dois danos. | 5+. Ficar atrasado a menos que sofra três danos. |
| 9 · 970500 | 0–2. Uma perdição local. | 3. Um aliado no próprio espaço sofre dois danos. | 4+. Conhecimento −2, dois danos. |
| 10 · 970600 | 0–1. Determinação, um dano. | 2–4. Amaldiçoado a menos que fique atrasado e Maculado. | 5+. Maculado a menos que descarte um aliado. |
| 11 · 970700 | 0–1. Conhecimento, um dano. | 2–3. Determinação −1, uma perdição local. | 4+. Uma perdição local a menos que fique atrasado. |
| 12 · 970800 | 0–1. Ficar atrasado a menos que sofra um dano. | 2–3. Uma perdição local a menos que fique Maculado. | 4+. Determinação −2, Amaldiçoado. |

- A carta 970300 obriga a alocar a um aliado quando possível. Conferir capacidades e perdas já presentes. Pela linha de tipo, Duque (705100), Bonnie Walsh (706100) e Molly Maxwell (711700) são aliados com duas vidas e três de sanidade. Caldeira Velha (702800) é um Item, portanto sua vida cinco não satisfaz a exigência de alocação a um aliado. Dano e horror normais seguem o Guia 413.2, 434.7, 460.7 e 481.7–9.
- Em 970100 o primeiro trecho atinge um aliado. O segundo atinge o investigador e admite alocação normal. O terceiro dá a alternativa de descartar um aliado para evitar **dois danos diretos**. Se sofrê-los, não os alocar a nenhum recurso (Guia 434.8). Em 970500 a faixa de três menciona expressamente um aliado no espaço. Sem alvo elegível, não transferir o dano para o investigador (Guia 003).
- Em 969800 o descarte de aliado na última faixa é obrigatório quando possível. Em 970000 a consequência principal da faixa intermediária é Maculado e o descarte é uma alternativa. Em 970600, evitar Amaldiçoado na faixa intermediária exige **ambos** os custos. Já estar atrasado ou Maculado inviabiliza essa escolha (Guia 400.1d–h, 419.5, 432.5). Em 970400 e 970800 o atraso é o resultado padrão. Se já estiver atrasado, um novo atraso não se acumula (419.4).
- **Síntese**. Nos 36 trechos de Cidade Congelada há nove testes de Determinação e oito de Conhecimento. Entre as 12 faixas superiores, sete começam em quatro, quatro em cinco e uma em seis. Em Fartura Frenética os 36 trechos contêm 11 testes de Determinação, nove de Força, nove de Observação e um de Conhecimento. Esses totais contam textos alternativos. Para estimar o risco de um encontro, filtrar pelas cartas que podem estar anexadas e pela faixa atual.

### A Lanterna Fria · arquivo #76 a #90

- Preparação pela ficha 59400. Docas do Rio, #2, #76 e #87. Cinco perdições iniciais no mapa, três adicionais **sobre #87**, zero por essa instrução na ficha do cenário. Separar Declan Pearce (950400). Anomalias de Visões da Lua. No Acerto da ficha cada investigador com perdição em seu espaço escolhe, individualmente, descartar uma concentração ou sofrer um horror. O grupo decide a ordem entre fontes de Acerto (Guia 204.12c). Se outra fonte colocar perdição antes, conferir o local quando resolver a ficha.
- #76 tem duas saídas. Com duas pistas na ficha, virar sem pagá-las, escolher infiltração #77 ou interrogatório #78 e acrescentar o **verso** de #84. Com quatro perdições primeiro, acrescentar a **frente** de #84. Arquivar #76 em qualquer dos caminhos. A frente de #84 com duas pistas vira e traz #80, conservando as pistas. A frente ao chegar a oito perdições traz #85 e permanece. O verso com oito traz #85 e sai. Se ao entrar no verso #85 ou #86 já estiver presente, arquivar #84. Caso contrário cada investigador pode concentrar uma proficiência acima do limite, sem repetir uma já concentrada (Guia 431.10).
- #77 no Colégio Hall é uma habilidade de encontro. Influência sem modificador, comprar sucessos após a rolagem por $1 cada. Um sucesso normal pode passar no teste e ainda ficar aquém dos seis para a virada. O verso dá uma ação sem localização expressa, com custo de duas pistas da ficha e uma explosão de portais. Resolver a explosão antes de acrescentar #79 pelo lado Funcionamento Interno e #82. O Acerto do verso de #77 testa Determinação sem modificador. A frente de #79 permite Influência em Defender e, no Acerto, testa Determinação −1. Na falha das duas cartas colocar uma perdição local. Só #79 também dá $1 na falha.
- #78 exige estar no instável para usar o encontro. Espalhar uma vez descarta o evento do fundo e distribui as perdições impressas, podendo mudar o instável (Guia 448 e 474). Depois testar Observação −1. Só com sucesso gastar duas pistas da ficha para virar. Declan aparece no instável então vigente. Ao derrotá-lo, retirá-lo para a caixa, colocar #79 pelo lado Segredos da Sociedade, acrescentar #82 e arquivar #78. Os Acertos do verso de #78 e desse lado de #79 testam Observação sem modificador e colocam uma perdição local em cada falha. Segredos da Sociedade troca o encontro por retirar uma perdição em qualquer espaço da própria vizinhança.
- Declan Pearce (950400) é Cultista Humano, Elusivo e Patrulheiro. Vai diretamente para o instável. A chegada não engaja por si só. Atacar permite engajar (Guia 441). Após ação de ataque, Declan se desengaja do investigador salvo gasto de uma concentração. A carta indica que não pode ficar exausto. Vida três, ataque −2, evasão +1, um dano e um horror, sem ícone de espólio.
- #80 requer ação no instável e quatro pistas da ficha. Embaralhar cinco marcadores ocultos e distribuir um em cada vizinhança no espaço com mais perdição. Pela p. 5 de Sob Ondas Tenebrosas, a Insólita Casa Alta é um mistério de Kingsport Central, não uma sexta vizinhança. Incluí-la na comparação de espaços e na soma para anomalia. Em empate de máximo, inclusive todos com zero, decisão coletiva conforme Guia 004 e 463.4.
- #81 (66600) usa um encontro onde houver marcador oculto. Revelar e descartar um. Branco resolve o encontro normal no local. Verde permite comprar até duas fichas do mito para fazer aparecer igual quantidade de pistas. Azul descarta todos os restantes e vira #81. Faça uma Fera-Lunar aparecer no mesmo espaço, acrescente #82 e mantenha #81. Acerto do verso testa Conhecimento sem modificador por investigador, cada falha põe uma perdição local. Guia 204.5 e 457.1, ao comprar uma ficha, considerar também o efeito da própria ficha.
- Feras-Lunares de #81. A ordem de aparecimento local prevalece sobre destinos impressos. Salivante Cruel (950300) é Retaliador e move uma perdição local para a ficha na ativação. Mestre dos Banquetes (950800) caça quem tem mais aliados e recupera vida igual ao dano que causar a investigador ou aliado. Lorde Pálido (951300) é Elusivo, põe perdição no instável na ativação e em seu próprio espaço após atacar.
- #82 é ação no Colégio Hall com Observação −1. Investigadores presentes podem gastar suas concentrações e pistas para acrescentar sucessos, um por ficha. Essa contribuição ocorre depois da rolagem, assim como o dinheiro de #77 (Guia 491.4d–e). Com quatro ou mais sucessos, qualquer investigador presente recebe #90, #89 aparece ali e #83 entra. #82 sai. A escolha de portador importa porque #90 substitui o espaço instável pelo espaço dele, mesmo que o descarte esteja vazio (Guia 001 e 448). Sem esse efeito e sem descarte, usar as Docas do Rio.
- #83 na frente apaga as palavras-chave e a habilidade de #89. Sem Elite ou Enorme, a vida impressa é quatro e a ativação de Espreitador continua. Colocar uma perdição no espaço dele e depois uma no instável. Se forem o mesmo espaço, resolver as duas colocações uma por vez. Derrotá-lo vira #83. No Acerto do verso ele volta ao instável, a ficha recebe uma perdição e #83 volta à frente.
- #83 permite ao investigador no espaço da Lanterna testar Conhecimento para mover **uma** pista da ficha para a carta, independentemente dos sucessos além do primeiro. Na frente o modificador é −2. No verso não há modificador. O limiar de três pistas para ler A Máscara Quebrada em #90 aparece **somente no verso de #83**. Ter três pistas durante o combate permite satisfazer essa condição quando o épico cair.
- #90 antes de um teste, uma vez por fase, permite pôr uma perdição local por dois dados, antes de rolar (491.2d). Na iminência da derrota do portador por qualquer motivo, preservar as pistas e ler Luz Moribunda. O teste de Determinação recebe um dado por pista da Lanterna. Passar transfere a carta ao mais próximo, ou ao próprio jogador no começo do próximo turno se estiver sozinho. Falhar acrescenta perdição até oito na ficha e arquiva #90. Se a ficha já tiver oito ou mais, não retirar excedentes. Em ambos os resultados o portador é devorado.
- **Dúvida**. Se Luz Moribunda falhar e arquivar #90 antes de haver doze perdições, conferir a aplicação posterior de #85 a #89 já presente e sem portador. Conservar separadamente o caso de #89 ainda no arquivo, que aparece no Colégio Hall.
- #85 acrescenta duas fichas de Perdição ao repositório ao entrar. Ao atingir doze na ficha, trazer #89 ao Colégio Hall ou movê-lo ao portador se já estiver em jogo. Arquivar #77 a #84, derrotar todos os não épicos e causar quatro danos ao Homem Exangue por pista em #90 antes de arquivá-la. A saída de #83 restaura Enorme, Elite 4 e a reação ao dano de #89. Vida quatro mais quatro por investigador inicial. Acrescentar #86 e arquivar #85.
- #86 distingue a vitória pela derrota de #89 da derrota com dezesseis ou mais perdições na ficha. No Acerto, #89 causa um dano e um horror a cada investigador na vizinhança dele. A cláusula seguinte permite gastar uma pista da ficha para evitar desengajar e deslocar o monstro diretamente ao instável. Com a habilidade de #89 ativa, depois que ele causar dano ao investigador, esse investigador sofre um horror ou causa um dano a outro investigador no próprio espaço.
- **Dúvida**. #85 manda causar o dano por pista antes de acrescentar #86. Se o épico for derrotado por esse dano e a condição de vitória de #86 só entrar depois, conferir a janela de resolução. Manter a sequência impressa e o registro da derrota.
- #87 (980700) começa com três perdições. Cada teste bem-sucedido **como parte** de um encontro na Insólita Casa Alta troca uma por uma pista na carta. Um teste com três sucessos só troca uma. É no Acerto que se remove uma perdição e se verifica se a carta deve virar. Converter cada pista restante em uma concentração à escolha sobre a carta. No verso, **depois** do encontro, pode testar uma proficiência e, passando, colocar a concentração correspondente na carta. Só três tipos diferentes abrem #88. As concentrações estão na carta de arquivo e não foram concedidas a investigadores.
- #88 acrescenta duas pistas na ficha antes da escolha. Um investigador pode se aposentar para beneficiar outro e arquivar #88. O aposentado sai permanentemente, com reposição no começo da próxima fase de ação (Guia 417). A alternativa é virar #88. No Acerto, um investigador pode sofrer horror igual ao número de fichas de horror já sobre ela. Limpar a perdição de um espaço e devolver as fichas em branco ao repositório. Só depois do uso somar um horror à carta. O custo inicial, sem fichas sobre ela, é zero.
- Guia 403.7 e 467.8c. As imagens das cartas #19, #28, #39, #40, #60, #74, #75 e #89 mostram o ícone de Espólio. A recompensa exige derrota como parte de uma ação de atacar. Uma ordem de derrotar monstros como a de #85 não produz por si só essa recompensa.

### A Lanterna Fria · Insólita Casa Alta

- Sob Ondas Tenebrosas p. 5. O mistério tem baralho próprio. Resolver o início antes da escolha, depois somente o trecho escolhido. Só os títulos das duas opções e o texto de abertura podem orientar a decisão antes da revelação. A tabela é material de estudo privado. A remoção nas cartas abaixo alcança uma perdição de qualquer espaço. Fazer aparecer uma pista não significa recebê-la. Todos os 14 testes impressos nas alternativas são sem modificador.

| Nº impresso e CardID | Antes de escolher | Primeira alternativa | Segunda alternativa |
| --- | --- | --- | --- |
| 1 · 976500 | Remover uma perdição. | Encontrar uma Caverna permite atrasar para receber um feitiço. Sem teste. | Insistir em Avançar testa Força. Sucesso dá Abençoado. Falha move diretamente ao instável. |
| 2 · 976300 | Fazer aparecer uma pista. | Seguir a Luz testa Determinação. Sucesso dá Abençoado. Falha move diretamente ao instável. | Ficar em Silêncio testa Observação. Sucesso remove uma perdição. Falha dá Amaldiçoado. |
| 3 · 976400 | Receber um feitiço. | Tratar dos Ferimentos permite gastar um espólio para ficar Abençoado. Sem teste. | Repelir a Sombra testa Conhecimento. Sucesso remove uma perdição. Falha causa um dano e um horror. |
| 4 · 976600 | Fazer aparecer uma pista. | Lutar Contra as Feras testa Força. Sucesso remove uma perdição. Falha causa dois horrores. | Proteger a Mulher causa um dano antes de testar Determinação. Sucesso dá um feitiço. Falha causa outros dois danos. |
| 5 · 976200 | Remover uma perdição. | Espantar o Ser testa Determinação. Sucesso dá Abençoado. Falha move diretamente ao instável. | Permanecer em seu Esconderijo testa Observação. Sucesso dá um feitiço. Falha causa dois horrores. |
| 6 · 976100 | Fazer aparecer uma pista. | Tentar Entreouvir testa Observação. Sucesso dá um feitiço. Falha causa dois horrores. | Bater no Vidro testa Influência. Sucesso remove uma perdição. Falha dá Amaldiçoado. |
| 7 · 976000 | Pode concentrar duas proficiências mesmo acima do limite. | Interpelar testa Influência. Sucesso remove uma perdição. Falha causa dois danos. | Esgueirar-se a bordo testa Determinação. Sucesso dá um feitiço. Falha causa dois horrores. |
| 8 · 975900 | Fazer aparecer uma pista. | Fechar a Porta testa Força. Sucesso remove uma perdição. Falha causa dois danos. | Reacender o Fogo testa Conhecimento. Sucesso dá um feitiço. Falha dá Amaldiçoado. |

- Na frente de #87 a troca exige um teste bem-sucedido do encontro. Em 976500 e 976400 a primeira opção oferece custo sem esse teste. No verso de #87, a oportunidade de testar após resolver o encontro independe de a opção anterior ter exigido teste. A concentração em 976000 é pessoal e antecede a alternativa, portanto pode mudar a quantidade de dados do teste de encontro. Não contar essas fichas como concentrações sobre #87.
- Em 976600, tratar separadamente o dano anterior ao teste e os dois adicionais na falha. Uma perda anterior pode mudar o investigador, os recursos disponíveis e a própria possibilidade de chegar ao teste. Em 976500, 976300 ou 976200 uma falha pode mandar ao instável. Conferir a substituição de #90 antes de consultar o descarte ou o espaço inicial.

### A Lanterna Fria · Visões da Lua

- Guia 416.3 e #2. A quantidade de perdição no espaço do encontro seleciona a faixa. Uma remoção na vizinhança permite escolher um espaço dela. Uma remoção local afeta somente o espaço daquele encontro. Remover a anomalia só quando a vizinhança inteira ficar sem perdição. Uma remoção por encontro não concede por si só o espólio da ação Defender (407.3). Aplicar o espólio indicado pela própria carta.
- Nas linhas com teste, a consequência principal exige sucesso. Os custos indicados como escolhas são opcionais e só dão a recompensa se pagos integralmente. A ausência de penalidade impressa não impede os efeitos de outras cartas que reagem a falhas. A grafia repetida de “túnicas” na abertura da 971100 está na imagem do mod.

| Nº e CardID | Faixa baixa | Faixa intermediária | Faixa alta |
| --- | --- | --- | --- |
| 1 · 971600 | 0–1. Determinação remove uma na vizinhança. Falha atrasa. | 2. Observação −1 remove duas locais e dá espólio. Falha causa dois danos. | 3. Influência −2 remove três locais e dá espólio. Falha causa três danos. |
| 2 · 970900 | 0–1. Determinação remove uma na vizinhança. Falha causa um horror. | 2. Pode sofrer dois danos para remover duas locais e receber espólio. | 3. Pode receber Pacto Obscuro para remover três locais e receber feitiço. |
| 3 · 971000 | 0–1. Influência remove uma na vizinhança. | 2. Determinação remove duas locais e dá espólio. Falha atrasa. | 3. Observação −1 remove três locais e dá espólio. |
| 4 · 971100 | 0. Influência remove uma na vizinhança. | 1–2. Pode ficar Maculado para remover até duas locais e receber espólio. | 3. Determinação −1 remove três locais e dá espólio. Falha dá Amaldiçoado. |
| 5 · 971200 | 0. Sofrer um horror e remover uma na vizinhança, sem teste. | 1–2. Influência −1 remove até duas locais e dá espólio. Falha causa dois horrores. | 3. Determinação −2 remove três locais e dá espólio. |
| 6 · 971300 | 0. Influência remove uma na vizinhança. | 1–2. Determinação −1 remove uma local. Falha causa um dano e um horror. | 3. Pode ficar Maculado para remover três locais e receber espólio. |
| 7 · 971400 | 0. Pode gastar um espólio para remover uma na vizinhança. | 1–2. Pode ficar Maculado para remover duas locais e receber espólio. | 3. Determinação −2 remove três locais e dá espólio. Falha dá Maculado. |
| 8 · 971500 | 0. Determinação remove uma na vizinhança. Falha dá Maculado. | 1. Influência, sucesso narrado sem remoção expressa. | 2–3. Observação −1 remove duas locais e dá espólio. Falha dá Amaldiçoado. |
| 9 · 971700 | 0. Determinação remove uma na vizinhança. | 1. Observação remove uma local. | 2–3. Influência −1 remove até três locais e dá espólio. |
| 10 · 971800 | 0. Pode atrasar para remover uma na vizinhança. | 1. Determinação remove uma local. Falha dá Amaldiçoado. | 2–3. Observação −1 remove até três locais e dá espólio. Falha causa três horrores. |
| 11 · 971900 | 0. Influência remove uma na vizinhança. | 1. Determinação remove uma local. Falha dá Maculado. | 2–3. Pode ficar Maculado para remover duas locais e receber espólio. |
| 12 · 972000 | 0. Observação remove uma na vizinhança. Falha causa um dano. | 1. Influência remove uma local. Falha dá Maculado. | 2–3. Determinação −1 remove até três locais e dá espólio. Falha causa um dano e um horror. |

- **Dúvida**. No trecho de uma perdição da 971500, a imagem termina depois de dizer que o feitiço dos cultistas fraqueja. Guardar o teste de Influência e verificar eventual errata antes de inferir qualquer remoção.
- **Síntese**. Em 36 trechos há 12 testes de Determinação, nove de Influência e seis de Observação. Em 971400 o texto manda remover duas mesmo se só houver uma local. A parte impossível é ignorada conforme Guia 003. Em 971100 a escolha permite até duas. O custo em ambas exige poder ficar Maculado (Guia 432.5). O atraso de 971800 e o pacto de 970900 também têm de ser possíveis como custos.
