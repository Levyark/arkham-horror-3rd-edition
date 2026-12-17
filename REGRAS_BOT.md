# Caderno de regras e decisões do investigador

Revisão de 15/12/2026 para **Azathoth se Aproxima**. Este arquivo registra o comportamento observado, as regras de mesa e as hipóteses estratégicas para um futuro jogador automatizado. A [matriz de implementação](RULES_IMPLEMENTATION.md) identifica fontes, testes e cobertura das 32 fichas. O Compêndio contém o guia e a FAQ do acervo local. Conferir a face da carta usada nesta edição quando houver divergência.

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

Ao descobrir uma regra, registrar aqui a fonte, o momento de aplicação, o estado visível, as opções permitidas, o custo, a consequência e a exceção. Vincular um teste da [pasta de testes](tests/) e atualizar a matriz. Separar comportamento comprovado, interpretação a verificar e regra personalizada. Cobertura pendente em [LIMITACOES.md](LIMITACOES.md), especialmente ruas, anomalias, manchetes comuns, condições, reações cruzadas e campanhas completas.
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
