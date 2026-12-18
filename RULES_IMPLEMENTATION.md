# Matriz de regras · revisão de dezembro de 2026

Escopo de jogo verificado em **Azathoth se Aproxima** com save privado 1.1 v8. A presença de uma carta no catálogo significa que ela pode ser lida. A coluna de estado delimita a automação efetivamente testada. O compêndio reúne os seis documentos do acervo, com 65 páginas indexadas. As faces das cartas e a FAQ complementam o Guia de Referência da terceira edição. As regras de expansões são aplicadas somente às peças presentes.

## Glossário do motor

- **Rodada** começa em Ação e termina após o Mito. `round` avança apenas na volta à primeira fase. Gastos por rodada sobrevivem às mudanças de jogador.
- **Fase** é uma das quatro etapas Ação, Monstros, Encontros e Mito. `phase` varia de 0 a 3. Há uma ordem de ativação de monstros e uma sequência de ataques antes da preparação. Consulte Guia §§201–204, 463 e 470.
- **Turno de ação** pertence a um investigador. Duas ações são a referência. Atraso, permissões temporárias e bens mudam a quantidade. `turn` identifica quem está agindo e `turnId` identifica a passagem da vez no motor. Uma ação adicional de Marie fora do turno mantém a proibição de repetir a mesma ação na rodada. Guia §§401 e 419, FAQ p. 3.
- **Janela** indica em que momento uma habilidade é aplicável. Uma substituição modifica o acontecimento antes da sua conclusão. Uma reação depende do resultado. Efeitos simultâneos compatíveis com a fila de respostas podem ser ordenados. A prioridade e a arbitragem do líder seguem o Guia p. 2. Há janelas ainda resolvidas pela mesa.
- **Teste** reúne escolha da proficiência, modificadores, rolagem, manipulação de dados e aplicação do resultado. Uma rolagem livre não é um teste. O custo de mãos é aferido na ação. As mãos voltam a ficar disponíveis em uma nova ação. Guia §§433, 453 e 491.
- **Recurso** designa item, talento, aliado ou feitiço. A capacidade impressa determina quanto dano ou horror pode ser atribuído ao recurso. Dano e horror diretos ignoram a distribuição habitual. Diana tem uma exceção expressa. Guia §§413, 434, 451, 460 e 481.
- **Preparado, exausto e engajado** são estados do monstro. A presa restringe alvos e o líder decide empates. Elite acrescenta vida pela quantidade inicial de investigadores, incluindo os posteriormente derrotados ou substituídos. Guia §§435–445, 467 e 478.
- **Evento** é carta de vizinhança e também pode ser a carta usada para gerar perdição. O topo do descarte define o espaço instável. Sem descarte, vale o espaço inicial. A explosão usa o baralho de eventos e devolve o descarte. Guia §§448 e 450, ficha do cenário.
- **Rumor** é uma manchete persistente no códice. Só há um ativo. O acerto depende do texto do exemplar atual. **Anomalia** e **terror** têm regras de cenário distintas. Guia §§416, 429, 464, 474 e 475.

## Evidência e escopo

Os nomes de arquivos de regras abaixo são relativos a `server/`, salvo indicação. E, J, R e X correspondem a `tests/engine.test.js`, `tests/play.test.js`, `tests/resources.test.js` e `tests/expansion.test.js`. C é `tests/encounters.test.js`, B é `tests/browser.js` e P é `tests/experience.spec.js`. Os testes de resultados específicos preparam posições e sucessos de forma determinística. O navegador usa o gerador do servidor.

| Regra ou efeito | Fonte | Estado | Implementação | Evidência | Limite ou próxima verificação |
|---|---|---|---|---|---|
| Preparação das 32 fichas, variantes exclusivas, escolhas | Versos das fichas e FAQ p. 3 | Implementado e validado | tools/importar.py, engine.js | X, B, P | Validado o elenco do catálogo atual. Uma ficha alternativa ocupa a mesma identidade. |
| Duração por turno, fase e rodada, cálculo de limites | Guia §§201–204, 401, 419, 431 | Implementado e validado | effects.js, resources.js, engine.js | X, R | O anfitrião pode alterar a ordem. |
| Ações, ordem e habilidade fora do turno | Guia §§401–410, 470 e FAQ p. 3 | Implementado parcialmente | actions.js, partners.js, engine.js | J, X | Escolha de ordem livre pelo anfitrião. Cópia de ações de componente e exceções de troca pendentes. |
| Decisões pessoais e retomada | Guia pp. 2–3 e §463 | Implementado e validado | decisions.js, store.js, partners.js | R, X, B, P | Decisão individual exige reconectar o jogador. |
| Concentração antes do teste e substituição de proficiência | Bonnie Walsh, Voz da Autoridade, Guia §§431, 479 e 491 | Implementado parcialmente | effects.js, abilities.js, resources.js, client/app.js | X, P | Escolha na prévia, substituição no limite, cancelamento e uso por rodada. Se o próprio custo descartar Bonnie, o teste volta à proficiência original. Ainda há testes sem prévia. |
| Reações de vizinhança após coleta | Violino de Patrice, Violão do Peter, Pechincha, Guia §§404, 431, 475 e 495 | Implementado parcialmente | effects.js, decisions.js, resources.js | X, P | Proficiência comum de Patrice, alvos distintos de Peter, cura de aliado e ordem com Pechincha. Testados sigilo e recarga. Faltam combinações com as ações adicionais das expansões. |
| Ordem de efeitos simultâneos | Guia p. 2, Kate e Descobertas Replicáveis | Implementado parcialmente | effects.js, decisions.js | X | Ordenação entre gatilhos de uma mesma resposta. Faltam prioridades globais entre cartas de jogadores diferentes, reações antigas e efeitos intercalados. A ordem dos efeitos de Acerto já é selecionável. |
| Mãos e seleção prévia, reserva do feitiço e custo | Guia §§453.10 e 491.2c | Implementado e validado | resources.js, abilities.js, engine.js, client/app.js | R, X, B | Casos de duas mãos, mão livre, combinação inválida e reserva. |
| Vários testes na mesma ação | Guia §491.2c | Implementado parcialmente | abilities.js | R, X | Perda de Vigor carrega reserva no ataque. A mesa ainda controla mãos em cadeias de testes manuais. |
| Testes, mínimo de um dado, bônus e rerrolagens | Guia §§433, 483 e 491 | Implementado parcialmente | actions.js, abilities.js, client/turn.js | J, R, X, B, P | Prévia nas ações guiadas, feitiços e testes do leitor. Algumas interrupções e rumores iniciam o teste diretamente. Custos livres dependem do jogador. |
| Dano, horror, aliados, prevenção e derrota | Guia §§434, 451, 460, 461, 481 | Implementado parcialmente | decisions.js, engine.js | R, J, X, B | Alocação e substituição testadas. Faltam combinações de múltiplas prevenções e efeitos que substituem derrota. |
| Movimento, perseguição, alvo e engajamento | Guia §§409, 422, 441, 445, 473 e 478 | Implementado parcialmente | monsters.js, partners.js | J, X, B | Arrasto com custo e confirmação em caso de restrição. Testes em guard.test.js e Playwright cobrem a barreira, Melodia, o Observador e elusivos. Gabriel e Motocicleta aceitam dois passos pagos por regra da mesa. Transferências específicas e algumas recompensas são manuais. |
| Elite | Guia §440 p. 12 e Calada da Noite p. 2 | Implementado e validado | monsters.js, tools/importar.py | X | Tíndalos Alfa tem base 2 e elite 1. Função testada também com elite 2 e 1, 2, 4 ou 6 investigadores. Outras faces exigem cadastro. |
| Condição Abençoado ou Amaldiçoado | Guia §432 e duas faces 589700 | Implementado parcialmente | effects.js, abilities.js, engine.js | X | Controle em Recursos, limiar 4 ou 6 e descarte por falha ou sucesso. Encerrar o teste pelo botão. Transferir a carta livremente não altera o marcador. |
| Pactos e condições de expansão | Faces e FAQ locais | Resolução manual disponível | engine.js, client/app.js | X, R para recebimento | Os dois Pactos de expansão da biblioteca ficam fora da pilha base de Azathoth. |
| Eventos, espaço instável, explosão e anomalias | Guia §§416, 448, 450 e 474, arquivo 2 | Implementado e validado | engine.js, monsters.js, client/board.js | E, J, R, B, X | Verificados descarte, retorno ao início, limiares, efeitos de mapa e escolha da ordem da perdição quando a anomalia altera os resultados. |
| Códice 2 a 9 e desfechos | Ficha de Azathoth, arquivo físico e Lua | Implementado parcialmente | scenario.js, engine.js | E, J, B, P | Transições assistidas. As telas dos três desfechos e a persistência foram verificadas em estados preparados. Falta campanha completa de ponta a ponta em navegador. |
| Terror de outros cenários | Manuais das expansões e fichas específicas | Não implementado | engine.js | Sem teste de cenário | Somente ficha e contador manuais em Azathoth. |
| Encontros de evento de Azathoth | 24 faces do mod, Guia §§412, 420, 450.6–7, 475 e 494, Aprenda a Jogar p. 15 e Sob Ondas Tenebrosas p. 10 | Implementado parcialmente | encounters.js, engine.js, abilities.js, client/app.js | C, P | 72 trechos, 144 percursos com sucesso ou falha e aceitação ou recusa conforme o texto. Recarga testada na compra e na rolagem. Restam combinações com expansões e a conferência manual dos baralhos vazios. |
| Compra e recebimento de item | Guia §§412 e 494, faces do Armazém, Botica e Docas | Implementado parcialmente | encounters.js, resources.js, abilities.js | C, P | Atributos independentes, desconto, Greve, seleção simultânea e reposição. Conferir acúmulo de descontos por outras fontes. |
| Encontros comuns de vizinhança | 40 faces do mod, guia §§400, 412, 417, 419, 432, 450 e 494 | Implementado parcialmente | sections.js, encounters.js, engine.js | C, P | 120 trechos revistos pela imagem em três rotas, 360 execuções. Um caso por vizinhança no navegador. Verificar combinações incomuns de cartas e esgotamento. |
| Fissura Temporal | Guia 416.3d, 12 frentes, 36 trechos | Implementado e validado nas rotas descritas | faixas.json, sections.js, encounters.js | fissura.test.js, P | Quantidade no espaço do encontro. Testes com Andarilho, alocação, espólios, custos, escolhas e retomada. Outras 62 cartas de anomalia só no índice. |
| Ruas de Azathoth | Guia 424, 484, 8 cartas físicas | Implementado nas rotas descritas | sections.js, encounters.js, monsters.js | ruas.test.js, P | 24 trechos nos sete espaços, inclusive atalho, custo voluntário, desconto e recompensa. Origem virtual com Andarilho é interpretação a confirmar. |
| Manchetes comuns | 28 cartas do baralho base, Guia §§418.5f, 432, 464, 467 e 484 | Implementado nas rotas descritas | headlines.js, engine.js, encounters.js, client/app.js | manchetes.test.js, P | Resolução guiada ao retirar a ficha. Resultados graduados, divisão, alocação, Pactos, alvo, aparecimento e descarte. As 15 de expansão permanecem na biblioteca. Conferir efeitos de condição e gatilhos simultâneos. |
| Acerto de Contas e Pacto Obscuro | Guia 204.12, 432, 438, seis cartas base | Implementado nas rotas descritas | reckoning.js, decisions.js, engine.js | pactos.test.js, P | Escolha de ordem, A Voz, Benção Sombria, seis dívidas, decisões aninhadas e sigilo. Acertos de outros cenários em estudo. |
| Greve, nº 29 | 589907 e Guia §464 | Implementado parcialmente | rumors.js, abilities.js, encounters.js, client/effects.js | X, C | Sobretaxa de $2 e teste de Influência −1 com dispensa na rodada. Aquisição livre e equivalência de múltiplas compras dependem da mesa. |
| Lua Cheia, nº 30 | 589906 | Implementado e validado | rumors.js, decisions.js | X | Teste por investigador, falha causa dois horrores. Descarte por gasto posterior de uma pista ou substituição. |
| Astrônomos, nº 31 | 589911 | Implementado e validado | rumors.js, decisions.js | X | Teste por investigador, falha gera perdição local. Mesmo momento posterior para a pista. |
| Cometa, nº 32 | 589910 | Implementado e validado | rumors.js, engine.js | X | Pista antes do incremento. Ao atingir três, explosão e descarte. |
| Desfazer, relógio e privacidade | Recurso cooperativo solicitado | Implementado e validado | history.js, main.js, store.js | X, P | 12 estados no servidor. Confirmação conservadora. O tempo em sala vazia não conta. Queda abrupta perde o intervalo desde a última gravação. |
| Apresentação de dados, efeitos e câmera | Pedido de experiência e save local | Implementado parcialmente | client/presentation.js, client/board.js, client/app.js | B, P | Trajetórias e realces são visuais. Falta verificar todas as combinações e aparelhos móveis reais. |
| Geometria, materiais, rig e respiração de Agnes | Bundle do usuário, manifesto local | Implementado e validado | tools/miniatura.py, tools/glb.py, client/board.js | P e Playwright MCP | Ciclo criado localmente. Consulte MINIATURAS.md. |
| Conversão dos clipes originais do Avatar | Cinco clipes musculares do bundle | Implementado e validado | tools/amostrar.py, tools/SampleAvatar.cs, tools/clipes.py, client/board.js | P | Unity amostra o Avatar a 30 Hz. Derrota na inspeção. Atraso é pose fixa. |
| Interações inéditas de expansões em Azathoth | Fichas e regras de cada expansão | Dependente de confirmação documental | Revisão caso a caso | Sem teste geral | Não extrapolar efeitos para mapas, símbolos ou monstros ausentes. |

## Matriz dos investigadores

A fonte de cada linha é a frente e o verso da respectiva ficha e dos bens associados em `acervo/investigadores` e `acervo/bens`. O teste X visita todas as escolhas, confere os bens, o cálculo de foco e a identificação de variantes. Na tabela, **X** em evidência adicional indica pelo menos um teste de comportamento além da seleção. A implementação comum usa engine.js e resources.js, com reações em abilities.js, effects.js, partners.js, decisions.js e monsters.js. **Nenhum investigador está certificado como integralmente automatizado**. Cada linha aponta o que precisa de teste adicional ou de resolução manual.

| Ficha | Estado | Comportamento presente | Evidência adicional e pendência |
|---|---|---|---|
| Agatha Crane | Implementado parcialmente | Horror, espólio, concentração, duas faces, Invocar os Mortos, Câmera | X. Verificar caminhos de rua e eventos no topo. |
| Agnes Baker | Implementado parcialmente | Observação 2 conforme errata, sangue, lançamento, Herança, proteção e tempestade | R, B, P. Conferir todos os casos de prevenção e interrupção simultâneas. |
| Calvin Wright | Implementado parcialmente | Troca bidirecional, Punhal, pacto opcional e talento resistente | X. Falta cobrir transferência letal para aliado e rerrolagem de pacto. |
| Carson Sinclair | Implementado parcialmente | Auxílio, Antecipação, prevenção e cópia | X. Faltam ações de componente e múltiplos alvos simultâneos. |
| Charlie Kane | Implementado parcialmente | Custo e foco por aliados, recrutamento, Voz | X, P. Bonnie e Voz da Autoridade testadas em conjunto. Cobrando Favores testa Influência, renova o saldo e permite gastar sem trocar. Falta descarte livre de aliados. |
| Daniela Reyes | Implementado parcialmente | Gabriel, coleta, Chave Inglesa e Ás de Espadas | X, R. Verificar troca e repetição na mesma rodada. |
| Dexter Drake | Implementado parcialmente | Limite por feitiços, Dom da Magia, movimento e evasão mágicos | X, R. Auditar perda do feitiço durante o teste. |
| Dexter Drake RE | Implementado parcialmente | Substituição ou rerrolagem, Coragem de Veterano | X, P. Molly Maxwell revela duas cartas após o descarte, persiste a escolha e recebe uma. Luz Ofuscante pendente. |
| Diana Stanley | Implementado parcialmente | Horror direto, Amuleto, Conhecimento Obscuro e tempestade | X, P. Verificar área da tempestade com múltiplas reações. |
| Jenny Barnes | Implementado parcialmente | Fundo, Isabelle, Gêmeas e rerrolagem por concentração | R, B. Falta validar todas as combinações de dano com Isabelle. |
| Kate Winthrop | Implementado parcialmente | Foco após análise, Anotações, Descobertas e ordem de efeitos | X. Estabilizador pendente. |
| Marie Lambeau | Implementado parcialmente | Veludo, Intervenção, Sangue e Faca | X, R. Ampliar cópia a componentes e trocas. |
| Mark Harrigan | Implementado parcialmente | Repetição de ataque, atraso e Retrato | Faltam Exército de Um Homem Só e Guerra de Desgaste. |
| Michael McGlen | Implementado parcialmente | Escolha após derrota no ataque, bônus, emprego e Caldeira | R. Testar derrota com dano refletido. |
| Minh Thi Phan | Implementado parcialmente | Auxílio por pistas, Rei, Mente e Sinergia | R. Validar seleção assistida em outra cadeira. |
| Minh Thi Phan RE | Implementado parcialmente | Aliado aleatório, concentração dobrada, Mais Fortes Juntos | X. Bloco e Trabalho em Equipe pendentes. |
| Norman Withers | Implementado parcialmente | Defesa, análise com horror, portal, Manual e Souvenir | R. Verificar remoção de perdição fora da defesa. |
| Padre Mateo | Implementado parcialmente | Espólio inicial, dano, rerrolagem paga e Manter a Escuridão Afastada | X, pactos.test.js, P. Signum e Água Benta pendentes. |
| Patrice Hathaway | Implementado parcialmente | Perdição do cenário, Melodia, Violino, Sonhos e condição do Observador | X, P. Faltam trajetórias excepcionais do Observador. |
| Peter “Chaminé” | Implementado parcialmente | Pechincha com Greve, Violão e Duque | X, P. Andarilho aplica o local adjacente e o modificador de −1 dado. Verificar efeitos que deslocam o investigador durante a resolução. |
| Preston Fairmont | Implementado parcialmente | Conforto, Herança, dinheiro por rerrolagem e foco pago | X. Validar excesso de foco e transferências. |
| Rex Murphy | Implementado parcialmente | Limiar 6, imunidade, foco por falha, Busca e escolhas | R, X. Verificar encerramento assistido fora de ações. |
| Rex Murphy RE | Implementado parcialmente | Maldição, ganho por pista e Madrugar | Falta Persiga o Furo e efeitos simultâneos de condição. |
| Roland Banks | Implementado parcialmente | Ajuste de dados no ataque, .38 e substituição de espólio | X. Verificar fontes externas de espólio. |
| Silas Marsh | Implementado parcialmente | Presa alternativa, Rede, Camisa e Espírito | X. Testar retorno da rede em remoção excepcional. |
| Skids O’Toole | Implementado parcialmente | Foco acima do limite com 1, Em Fuga | Faltam Canivete e Dedos Leves. |
| Stella Clark | Implementado parcialmente | Movimento inicial, distância, substituição antes de ver a ficha do Mito e Determinação | X. Caminhão e movimento em vários efeitos pendentes. |
| Tommy Muldoon | Implementado parcialmente | Interceptação, Becky, Algemas e Motocicleta | X, R. Verificar troca de alvo após ataque voluntário. |
| Wendy Adams | Implementado parcialmente | Atalho antes da ação, amuleto, Patavinas e Foto | R. Falta janela de Atalho depois da ação adicional. |
| Wendy Adams RE | Implementado parcialmente | Movimento após Observação, Prevenida e Discreta | C. Movimento adiado até receber a pista e concluir o encontro. Falta Amuleto de Proteção. |
| Winifred Habbamock | Implementado parcialmente | Escolha de dois bens, falha, dado extra, cópia e atraso | Falta Esquadrão, acervo do outro jogador na cópia e limite após dupla concentração. |
| Zoey Samaras | Implementado parcialmente | Vitória, bênção por elite, Faca e rerrolagem | Faltam Crucifixo e associação de Arma Enfeitiçada. |

## Correções pela mesa

Use **Recursos** para a condição, a imagem do bem para o contador, **Dano e horror** para perdas e **Ações** para ajustes. O diário guarda as associações que ainda não têm controle próprio. O anfitrião pode usar o modo manual para concluir um efeito excepcional ou recuperar o estado anterior pela linha do tempo. Em uma decisão pessoal aberta, o dono precisa responder ou a mesa deve reverter o comando que abriu a decisão.
