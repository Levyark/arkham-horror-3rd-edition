# Progresso · Arkham Experimental

## Retomada em 19/12/2026 após interrupção do Codex (01h09min35s, UTC−03)

**Retomada por instrução expressa do proprietário em 19/12/2026.** Mantida a prioridade de 18/12: concluir e organizar a base de conhecimento antes de alterações estruturais ou testes da mesa web. Registro histórico do ponto de parada anterior do Codex em `25b7763`:

- A sessão começou em f0bfc1d. Conferi os hashes dos 11 anexos e comparei os pixels da ficha de Agnes e dos dez bens com o catálogo e a biblioteca. As cópias coincidem. Agnes tem Observação 2. As correções já existiam.
- Commit local 25b7763 em master. Conferi as 12 imagens e 36 trechos de Visões da Lua. Gravei as leituras em private/biblioteca/revisoes.json e as sínteses por faixa em REGRAS_BOT.md. Registrei a dúvida sobre o sucesso sem remoção explícita em 971500. Atualizei tools/test_biblioteca.py e este arquivo. Recompilei SQLite e JSON. Passaram 24 testes de dados. Essa compilação tem 358 imagens revisadas, 329 entradas do caderno e 697 imagens únicas com OCR pendente.
- Após o commit, li e corrigi frente e verso das 15 cartas de Filhos de Ithaqua, #91 a #105. Salvei as 30 faces em private/biblioteca/revisoes.json, totalizando 388 imagens. **Essas 30 revisões ainda não foram compiladas, testadas ou incorporadas às sínteses.** O arquivo é privado e fica fora do Git. A última compilação ainda contém o OCR anterior dessas cartas.
- Anotei para conferência a expressão “ao códice” em #93–95 e #102, o total de cinco descartes em #103, os três pares de objetivos e os destinos #96–101. A imagem de #95 confirma #98. Em #105 consta Elite 4 com lembrete de dois pontos. Pelo Guia 400.2 e 440, a palavra-chave indica quatro pontos extras por investigador inicial. Mantive a discrepância na transcrição. A pesquisa na FAQ não encontrou esclarecimento sobre Ithaqua. O [manual oficial de Under Dark Waves](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=6) confirma nas páginas 6 e 12 a ficha de terror e carta anexa ao espalhar terror.
- Examinei a ficha 59300, Inuksuk 62308, os dois Shantaks e os nove outros tipos de monstro listados no preparo. O trabalho parou durante a comparação das imagens com os valores de dano e horror dos 92 registros de monstros. Possíveis divergências ainda sem correção em Serva Corpulenta 954400, Predador Voraz 952500 e Sumo Sacerdote 952900. Não foram gravadas revisões desses monstros ou do aliado neste lote.
- Nenhuma alteração na mesa web, no save do Tabletop ou no arquivo INICIAR_JOGO.cmd, que já aparecia modificado no início da sessão. Nada publicado. O último commit permanece 25b7763. Este registro de interrupção é posterior a ele.

Atualização de 18/12/2026. Leia primeiro este arquivo, depois [HANDOFF.md](HANDOFF.md), [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md) e [ROADMAP.md](ROADMAP.md). Confira `git status -sb`, o último commit e a seção de retomada antes de editar. Ao fechar uma etapa, registre aqui o resultado observado, pendências e próxima ação.

**Prioridade definida pelo proprietário em 18/12.** Entender e documentar o jogo inteiro antes de qualquer outra evolução do projeto. Concentrar o trabalho na leitura do mod, manuais, transcrições, regras, interações, casos de estudo e lacunas. Separar a cobertura do inventário da revisão das imagens e da compreensão das regras. Enquanto isso, suspender alterações na mesa, simulações de partida e testes de navegador. Verificar apenas os dados e a coerência do conhecimento.

## Etapas concluídas

| Commit local | Entrega | Validação registrada |
|---|---|---|
| aa80771 e 8a70b53 | Mesa local, correção do códice, decisões, danos em aliados, espaço instável, áudio e atalhos | 34 testes e fluxo de navegador |
| 4b2de98 | Catálogo ampliado, escolhas de preparação, fila de efeitos, duração e prévia com mãos | 40 testes do motor |
| 74085c5 | Quatro rumores, vida de elite e acerto de contas | 43 testes do motor |
| f07b204 | Agnes em GLB, dados animados, histórico, tempo e desfazer | Chrome, Playwright MCP, Playwright Test e inspeção no Blender |
| a4b5c4c | Reações cooperativas, condições, dupla face de Agatha, Observador e outros bens | 55 testes do motor e dois cenários Playwright Test |
| 42ca431 | Arrasto estável, matriz de regras e registro de retomada | Fluxo de navegador retomado e aprovado |
| e946192 | 72 trechos dos 24 eventos de Azathoth | 62 testes de motor e quatro casos de Playwright Test |
| b538ba0 | Seis assentos e telas dos desfechos | Oito casos de Playwright Test e regressão no Edge |
| 56cf9bf | Documentação e inventário | Links locais e contagem de imagens conferidos |

## Estado e decisões

- Azathoth se Aproxima permanece como cenário principal. A automação é parcial. A matriz de regras registra o escopo por investigador e referências.
- Arquivos privados conferidos após a interrupção. O catálogo contém 32 fichas, 99 bens, 385 cartas e 65 páginas. O GLB base de Agnes ocupa 3.603.496 bytes e o animado ocupa 4.592.004 bytes. A importação e a conversão já foram feitas nesta máquina.
- O servidor em Node.js valida resultados, mãos e custos. A prévia usa uma cópia privada da partida. A fila serializável aguarda o jogador responsável. O cliente Three.js representa o resultado recebido.
- O anfitrião pode restaurar até 12 estados. O relógio exclui períodos sem conexões. Os testes usam bancos em `artifacts/`. Não usar `private/rooms.sqlite` para ensaios.
- O GLB animado já usa as curvas amostradas do Avatar em Unity. O GLB base conserva a respiração alternativa. Consulte [MINIATURAS.md](MINIATURAS.md). Nenhum dado do mod, banco ou captura entra nos commits.

## Retomada após o limite de uso

- Foram localizadas alterações ainda sem commit em `client/app.js`, `client/board.js` e `tests/browser.js` e a matriz `RULES_IMPLEMENTATION.md` já escrita. Os arquivos foram preservados.
- A última falha confirmada era o arrasto de Jenny durante uma animação. O ajuste cancela a interpolação quando o jogador segura a peça e espera a estabilização antes de medir coordenadas no teste. A execução anterior foi interrompida sem resultado final recuperável.
- A execução retomada de `npm.cmd run browser` no Chrome terminou com código 0. A sala de teste passou pelo arrasto de Jenny, defesa, monstros, encontros, cartas, alocação, explosão, reinício do servidor, retomada, Mito e encerramento. A matriz com as 32 fichas e os quatro rumores foi conferida e incluída no versionamento.

## Encontros de evento de Azathoth

- Implementados os três locais das 24 cartas com base nas imagens do mod. O motor mantém o roteiro no servidor e envia ao dono apenas a escolha atual. Compras em lote usam a vitrine anterior à reposição. Comum e Curiosidade podem coexistir no mesmo item.
- Os sete testes de `tests/encounters.test.js` passaram. São 144 percursos pelos 72 trechos e verificações de escolhas, custos, sigilo, cura, Greve e reação de Wendy RE. Ela aguarda o fim do encontro para se mover. O leitor manual permanece disponível. Os encontros de bairro comuns ainda exigem leitura e resolução pela mesa.
- `npm.cmd test` passou nos 62 casos. `npm.cmd run e2e` passou em quatro cenários no Chrome. A Botica retomou a oferta ao recarregar e aplicou $1 e uma pista pela Lupa. O teste de Influência da Estação preservou o resultado ao recarregar. A captura `artifacts/evento-botica.jpg` confirmou o acesso à alternativa manual sem rolagem a 1280 × 720 após ajuste visual.
- O painel de partida mostra o último evento privadamente. Uma mensagem de outro jogador não desmarca os itens escolhidos. A matriz foi atualizada. A regressão completa com `npm.cmd run browser` passou com código 0 no Chrome, inclusive reconexão e encerramento. Próximo passo técnico, cobrir no navegador seis assentos e as resoluções do códice.

## Seis jogadores e desfechos

- O commit local `e946192` contém a resolução de eventos. A suíte Playwright Test passou de quatro para oito cenários. Os oito passaram no Chrome.
- Seis contextos simultâneos, com o modo econômico, confirmaram privacidade da carta, chat, recarga de um convidado com escolha pendente, persistência da seleção, descarte público idêntico e resumo restrito ao dono.
- Os desfechos Proteção sobre Arkham, Caos Cego e Perdido no Tempo foram salvos, lidos e recarregados pelo navegador. Cada caso parte de uma sala preparada perto do desfecho. Nenhuma campanha completa foi simulada nesta etapa.
- A inspeção de `artifacts/seis-assentos.jpg` e `artifacts/desfecho-future.jpg` levou à decisão de compactar a lista e destacar o trecho correto da carta final. A lista de quatro a seis jogadores agora usa duas colunas em telas amplas. O leitor final apresenta o resultado, a seção correta, rodada, tempo e perdição. Os comandos de mover ou descartar cartas ficam ocultos ao encerrar.

- Após os ajustes os oito cenários passaram novamente no Chrome e a regressão `npm.cmd run browser` passou no Edge. As capturas revisadas confirmaram seis retratos visíveis a 1280 × 800 e o trecho correto da carta 9 a 1280 × 720. Próxima etapa, concluir a revisão dos documentos.

## Documentação de continuidade

- O commit `b538ba0` registrou as telas de resultado e a verificação simultânea. Atualizados README, inventário, decisões, limitações, relatório e roteiro. O inventário físico confirma seis PDFs e 559 imagens WebP em `private/cards/`. Conferidos os links locais dos documentos, sem destino ausente.
- Documentadas as consultas ao Context7, GitHub, Blender Bridge e Playwright MCP e as versões instaladas. Os artefatos locais continuam fora dos commits.

## Concentração e efeitos de vizinhança

- Documentação consolidada em `56cf9bf`. A prévia agora permite uma concentração por rodada com Bonnie Walsh e recalcula a Voz da Autoridade antes de lançar os dados. O Violino de Patrice oferece a mesma proficiência aos integrantes do bairro. Peter escolhe participantes até a Influência atual. Cada um decide entre concentração e recuperação de sanidade, incluindo a de um aliado.
- O importador antes cortava a habilidade de Peter nas aspas do apelido e incluía a citação e os atributos de Skids. Corrigido o delimitador por linha. Conferidos os 32 valores, atualizados apenas os dois campos afetados de `private/catalog.json` a partir do texto local. Nenhum original ou banco foi alterado.
- Os cinco testes novos do motor incluem o descarte de Bonnie no pagamento de um feitiço. O custo descarta a aliada, aplica o horror de Liderança e preserva o teste original sem consumir a substituição de proficiência.
- O Chrome confirmou as escolhas do Violino entre dois perfis com recarga, o Violão e a ordem com Pechincha quando disponível. Na captura `artifacts/bonnie.jpg` a troca de Conhecimento por Força habilita Influência e o cancelamento anterior preservou a ativação. Conferidos também valor de item durante a Greve e alocações em Duque no motor.
- Verificação final de 14/12/2026. Passaram `npm.cmd test` com 67 casos, `npm.cmd run e2e` com dez cenários e `npm.cmd run browser` no Chrome com código 0. O Edge passou na revisão dos desfechos, antes das mudanças dos instrumentos. As suítes não acessam as salas de jogo. A matriz e os documentos de continuidade foram atualizados.

## 15/12/2026 · Retomada de 795778a

- Conferido o estado limpo dos cinco commits anteriores. O cenário e os recursos permanecem locais. A regra solicitada para transporte permite três espaços grátis mais dois pagos. O texto de Gabriel e Motocicleta indica apenas um pago.
- O Unity 6000.3.10f1 em modo de lote leu o Avatar humanoide com 78 ossos. `tools/amostrar.py` e `tools/SampleAvatar.cs` geraram em `artifacts/unity-clips/` os dados de idle (349 amostras), insanity (517), delayed (2), trigger (96) e death (104). A conversão final está registrada na etapa Clipes de Agnes.
- A revisão de ações e arrasto foi concluída na etapa seguinte, com proteção das permissões e decisões pendentes.

## Ações e movimento por arrasto

- As nove ações aparecem juntas. Restrições indicam a razão. Um comando confirmado registra a exceção na revisão atual. Testes e decisões alheias permanecem protegidos. Alt + arrastar oferece uma correção de posição confirmada. O movimento comum só usa o arrasto, com marcação de alcance, caminhos e pagamento prévio. Destinos de Viagem Astral e Encontrar Portal aparecem no mapa.
- O Observador Sem Olhos não bloqueia ações, o Ritualista do Oculto é elusivo e a Melodia Cativante permite defender engajado e repartir sucessos entre exaustão e remoção de perdição.
- Passaram os 67 testes anteriores, três novos do motor e os dois novos do Playwright Test. A regressão `npm.cmd run browser` passou com mouse e toque. Inspecionada `artifacts/acoes-abertas.jpg`. Revalidar em conjunto ao fim. Ainda falta integrar ao GLB as amostras do Unity e ampliar os encontros.

## Clipes de Agnes

- Conversão concluída no GLB opcional, preservando o original. Verificado que delayed é pose fixa. O ensaio inicial revelou uma falha de inicialização do carregador, corrigida antes da nova execução. O Playwright Test passou com os cinco clipes, peão, dados e modo econômico. Conferidas visualmente as capturas de repouso e ativação.
- O procedimento e as escolhas de reprodução estão em MINIATURAS.md. Próxima etapa, escolhas de turno e encontros.

## Início do turno de Dexter e Charlie

- Molly Maxwell permite passar ou descartar um item ou feitiço. A mesa revela duas cartas. Só o dono decide qual guardar. O custo e o nome da escolhida não entram no histórico público. O estado sobrevive à reconexão.
- Cobrando Favores renova o saldo a cada turno de ação e testa Influência. O servidor gasta o crédito antes do dinheiro pessoal, inclusive em compras, recrutamento, movimento e custos opcionais. Trocas usam apenas dinheiro pessoal.
- Passaram os 70 testes existentes, dois novos do motor e dois novos no Chrome, incluindo recarga. Conferida a captura artifacts/molly.jpg. Próximos passos são o espaço virtual de Andarilho e os encontros comuns.

## Andarilho

- Peter escolhe entre seu espaço e um adjacente. A carta guarda a origem e o turno. A vizinhança visitada determina a pilha, a anomalia, a pista e a penalidade de um dado em testes, sem mover a peça. O modificador aparece na prévia e expira com o encontro.
- Motor e Playwright Test passaram na visita da Rua Arborizada 2 à Estação Ferroviária, com recarga durante o teste. Validados destino não adjacente, pista, limite de rodada e posição após resolver. Captura em artifacts/andarilho.jpg.
- Próxima etapa, 40 cartas comuns de vizinhança e respectivos ramos.

## Encontros comuns de Azathoth

- O arquivo server/sections.js reúne os 72 trechos de evento anteriores e 120 trechos das 40 cartas comuns transcritas das imagens locais. A seção é escolhida pelo identificador físico e pelo nome do local.
- Custos, vitrine, limites de valor, danos, condições, cartas especiais, geração de pista, concentração, apostas, carona e aposentadoria usam as rotinas da mesa. Encontros comuns vão ao fundo. Eventos continuam com descarte ou reinserção. A aposentadoria permite trocar a ficha no fim da rodada sem a perdição de derrota.
- Motor aprovado em 360 percursos comuns e 144 de eventos. No Chrome passaram os cinco exemplos de bairro, com recarga no Manicômio e arrasto na carona. A captura das Docas mostrou contraste baixo durante o hover e o CSS foi corrigido. Conferir novamente na bateria final.
- Faltam os baralhos separados de ruas e anomalias, além de combinações avançadas. Próxima etapa, rever os avisos nos deslocamentos de cartas e a documentação para o bot.

## Revisão de jogadas e Playwright MCP

- A decisão de movimento especial aceita revisão quando o próprio jogador solta fora da área iluminada. A confirmação exige a mesma revisão, assento e decisão. A tela de recursos permite revisar ações de cartas bloqueadas pelo turno ou engajamento quando os demais requisitos estão presentes.
- Passaram os 76 testes Node. No Playwright MCP, criada sala descartável na porta 4195. Conferidos os nove botões e a justificativa por falta de perdição. A exceção confirmada levou ao teste de Conhecimento, consumiu exatamente uma ação e removeu zero perdições. Console sem erros. Os servidores auxiliares foram encerrados.
- Commits nesta sequência de desenvolvimento incluem 177ee55, 9721d35, 727913b, 170735d e f5527ac.

## Testes integrados de 15/12/2026

- A bateria inicial revelou que o aviso de uma carona longa mostrava a fase errada. A regra da ação comum sobrescrevia a regra da carta. Corrigida essa sobreposição e incluída a validação do motivo e do cancelamento.
- Passaram 76 casos em `npm.cmd test`, a regressão isolada `npm.cmd run browser` com mouse, toque e reconexão e os 18 cenários de `npm.cmd run e2e` em Chrome, incluindo seis contextos, os cinco clipes e três finais preparados. Conferido o contraste nas Docas após correção e o alerta no teste de arrasto sobre a ficha vermelha. Capturas em `artifacts/docas-venda.jpg` e `artifacts/barreira.jpg`.
- A verificação de ações abrange fase, turno, repetição, limite, engajamento, alvo, alcance e custo conforme o comando. A exceção vale para aquela revisão. Decisões privadas e pré-requisitos estruturais continuam protegidos.

## Cobertura complementar e caderno do investigador

- A bateria ampliada passou em todos os 20 cenários do Playwright Test no Chrome. Os dois últimos confirmam o comportamento do Observador e do elusivo antes e depois do ataque, além do pagamento de movimento com o crédito de Charlie quando o dinheiro pessoal está zerado. A regressão `npm.cmd run browser` também passou com Edge. O menu indica a presença do elusivo e a exceção de Patrice.
- Criado [REGRAS_BOT.md](REGRAS_BOT.md) com o estado permitido, regras, custos e efeitos, sequência do códice, exceções e hipóteses a medir. Ainda não há bot treinado. A futura avaliação deve separar o perfil da mesa, em que Gabriel e Motocicleta admitem dois passos pagos, do adicional único impresso.
- Atualizados README, HANDOFF, ROADMAP, matriz, arquitetura, inventário, relatório e limitações. Conferidos os links internos. O conteúdo privado e os bancos de teste permanecem locais e excluídos dos commits.

## 17/12/2026 · Erratas do proprietário

- Recebidos 11 JPEGs. A frente da Agnes e os dez bens foram comparados com o catálogo e as imagens físicas do save. Três imagens já coincidiam com o catálogo. Usar `tools/erratas.py` e `private/erratas.json` para preservar as substituições. O importador reaplica as correções. Save e acervo originais preservados.
- Observação da Agnes passa de 3 para 2. Stella decide antes da compra. Uma escolha salva na antiga versão continua resolvendo a ficha já sorteada. Conferir [REGRAS_BOT.md](REGRAS_BOT.md) para as demais diferenças de texto, atributos e limites.
- 76 testes do motor e o novo caso do Chrome passaram, incluindo a leitura das onze imagens, recarga e decisão da Stella sem retirada. Captura inspecionada em artifacts/agnes-corrigida.jpg. A alteração preexistente no iniciador fica fora dos commits.
- OCR iniciado em pasta privada com retomada por imagem e coordenadas das linhas. Próxima etapa, conferir o resultado e ligar cartas, cenários e referências.

## 17/12/2026 · Inventário e leituras locais

- `tools/biblioteca.py` percorreu também sacos, estados, objetos filhos e versos variáveis. 2.467 ocorrências, 1.343 CardIDs, 1.330 pares visuais, 1.685 imagens distintas. A comparação das três cópias v9 locais com o v8 deu o mesmo conjunto com multiplicidades. As 11 substituições valem na biblioteca. Os códigos de origem e as posições continuam recuperáveis.
- WinOCR e Tesseract nativo em português concluíram as 1.685 imagens cada. Todas as frentes têm algum texto detectado. Há ruído, especialmente em títulos, ilustrações e símbolos. A leitura secundária serve para comparação. A experiência com Tesseract.js foi substituída pelo leitor nativo.
- `tools/simbolos.py` processou toda a coleção. As proficiências reconhecidas corresponderam aos programas das 64 cartas de encontro/evento de Azathoth por carta. Falta conferir os locais separadamente. `node tools/exportar_regras.mjs` exportou os 192 trechos do motor.
- `tools/fontes.py` classificou todos os CardIDs em 15 tipos, incluindo 24 fichas físicas de 13 cenários, 165 cartas de códice, 270 encontros comuns, 328 eventos, 74 anomalias, 24 terrores e 92 monstros. Conferidos os 328 totais do Lua e seus espaços. Próxima etapa, persistir as transcrições, distinguir os lados do save dos rótulos do acervo e revisar as regras.

## 17/12/2026 · Base consultável e trechos de encontro

- `python -X utf8 tools/compilar.py` gerou `private/biblioteca/arkham.sqlite` e `biblioteca.json`. As consultas à base original são somente leitura, com tabelas permitidas explicitamente. O servidor de jogo não utiliza o índice de spoilers.
- 2.686 lados físicos indexados por CardID. Os dois OCRs com coordenadas ficam preservados na tabela images. A transcrição selecionada indica a fonte. 1.059 lados ainda têm o OCR como texto principal, sujeitos a correção. As ilustrações sem texto não viram frases inventadas. Páginas de seis documentos, 158 verbetes e dados de preparo foram integrados.
- 2.088 trechos em 696 cartas. Conferidos contra o motor o local e as proficiências dos 192 trechos de Azathoth, inclusive 22 alternativas de pagamento. Esse teste não valida modificadores, narrativa, gatilhos ou consequências. Marcas de palavras são sugestões de revisão.
- Wendy RE 712800 usa no save o mesmo verso de 704600. Preservado na transcrição física e assinalado, com a versão do catálogo em person. O Observador tem a condição na Face física. Monstros preservam as faces reveladas e as de aparecimento do save.
- Passaram os seis testes de `python -X utf8 tools/test_biblioteca.py`, incluindo equivalência das faces nas v9, integridade, 11 erratas, condições, 328 eventos, sequência do arquivo e as proficiências por local. Próxima etapa, revisar arquivo e cenários, ligar regras e expor o índice local para conferência visual.

## 17/12/2026 · Arquivo e estudo de regras

- Revisados visualmente os 18 lados de #1 a #9. O texto corrigido fica em `private/biblioteca/revisoes.json`, separado das leituras brutas e vinculado à imagem. Preservar esse arquivo nas cópias locais. Conferidos os ícones de #8 e o teste de Conhecimento −2 de #9.
- `tools/arquivo.py` indexa os 165 números, inclusive frentes sem título. Encontradas 259 menções numéricas, com contexto e lado de origem. O número de menções não representa transições executáveis. Conferidas visualmente as referências de #95, #121 e #134. A relação de #134 com #25 é real. O verso de #155 permite vitória individual.
- Atualizado REGRAS_BOT.md com precedência, testes, substituições de encontro, regras de expansão, baralho vazio e códice de Azathoth. Sete testes locais passaram. Permanecem 1.016 imagens cujo texto principal depende do OCR. Próximo passo, navegador de estudo offline, busca por carta e conferência dos dois lados.

## 17/12/2026 · Navegador de estudo

- [BIBLIOTECA.md](BIBLIOTECA.md) documenta uso, restauração e relação com Lua. Página estática local em `private/biblioteca/index.html`. Busca de 1.343 CardIDs, 13 cenários, 65 páginas, 158 verbetes e 6 referências. Totais iniciais conferidos nos 13 cenários. JSON inclui mapa, rotas, monstros iniciais e marcadores.
- Playwright Test passou em Chrome, inclusive busca #3, troca de face, menções, ampliação, 24 eventos de Azathoth, privacidade sem rede, verificação de rotas e largura 390. Capturas inspecionadas em artifacts/biblioteca-*.jpg. Playwright MCP abriu Investigadores e a Agnes no servidor local com banco isolado. Captura em artifacts/agnes-mcp.png.
- A leitura da FAQ revelou que a ordem de colocação de várias perdições pode mudar o resultado. Corrigir a ordem fixa na explosão e na colocação por evento quando a escolha for relevante. Continuar revisão das leituras e do significado de cada efeito.

## 17/12/2026 · Ordem de colocação da perdição

- Aplicada a FAQ ao motor de Azathoth. A explosão e a colocação de várias perdições por evento simulam as ordens possíveis e consultam a mesa apenas para resultados distintos. Fica registrada a quantidade desviada pela anomalia. A pergunta salva sobrevive à recarga. A explosão recompõe a pilha no fim da escolha.
- 79 testes Node passaram. A partida com dois contextos no Chrome reproduziu o exemplo da Ribeira com quatro resultados distintos, recarga, confirmação pelo líder, sincronização, histórico e Estação Ferroviária após esvaziar o descarte. Conferida a captura `artifacts/ordem-perdicao.jpg`. Em execução a regressão completa.
- FAQ e regra 448 acrescentadas a REGRAS_BOT.md. Próximo passo, revisar os efeitos restantes por família e testar as exceções na matriz.

## Retomada · Bloqueio no arrasto da Lanchonete

- Os 23 casos Playwright da etapa anterior passaram. O roteiro longo falhou em acceptRule ao tentar arrastar a investigadora com dois monstros na Lanchonete da Velma. Novo teste reproduziu a colisão e confirmou que quem recebia o clique era a imagem do descarte.
- Reduzida a largura do painel na vista superior. Teste validado a 1280×768 e 1440×900, captura inspecionada em artifacts/lanchonete-descarte.jpg. O roteiro completo `npm.cmd run browser` passou, inclusive reconexão e encerramento. O iniciador preexistente foi preservado.
- Revisão dos recortes de todas as 98 cartas de anomalia e terror encontrou faixas que variam por CardID. Corrigir o índice e programar os 36 trechos de Fissura Temporal.

## Retomada · Fissura Temporal e intervalos reais

- Conferidos os 294 intervalos das 74 anomalias e 24 terrores. A tabela única `server/faixas.json` substitui a classificação uniforme que estava incorreta. Guia 416.3d aplicado à quantidade local antes da resolução. No modo de estudo, preservados os OCRs e revistas as 12 frentes e os 36 trechos de Fissura Temporal. São agora 30 revisões vinculadas a imagem, além das erratas e da leitura de #60.
- Programadas as três seções de cada uma das 12 cartas. O motor cobre 228 trechos com programas no índice. Testados benefícios, penalidades, cura da anomalia, pagamento opcional, dois alvos, pacto, atraso e alocação antes da recompensa. Captura inspecionada em `artifacts/fissura-temporal.jpg`.
- 86 testes Node, 25 Playwright no Chrome e 7 testes de biblioteca passaram. O teste de remoção no navegador inicialmente contava a própria Agnes como ficha. Corrigida a asserção para verificar que apenas a miniatura permanece. Próximas 8 cartas de ruas, depois manchetes e revisão das leituras pendentes.

## Retomada · Oito cartas de ruas de Azathoth

- Os 24 trechos conferidos visualmente entraram em revisoes.json e na lógica de encontros. Os 252 trechos programados em 84 cartas de Azathoth incluem 120 comuns, 72 de evento, 36 de Fissura Temporal e 24 de rua. Mantida a continuação manual. Permanecem 996 imagens distintas cujo texto principal vem diretamente do OCR.
- Movimentos de encontro usam a origem do encontro e respeitam a barreira. O atalho ignora monstros no caminho e verifica engajamento ao concluir. A origem escolhida para Andarilho e o fim do atalho estão registrados como decisões de interpretação em REGRAS_BOT.md.
- Passaram 92 testes Node, 7 da biblioteca e o caso novo no Chrome com oferta, mercadoria, cesta, recarga e deslocamento. Inspecionada a captura artifacts/rua-frutas.jpg. Próximo passo, preparar consulta em Lua para o Tabletop e fazer regressão conjunta.

## Retomada · Consulta para o Tabletop e regressão de Azathoth

- Último ponto preservado em 8d3563d. Passaram os 26 testes Playwright e o roteiro completo npm.cmd run browser, incluindo reconexão, Mito e encerramento. Nenhum banco real foi aberto pelos testes.
- A compilação local gera private/biblioteca/tabletop.lua com informações de 1.343 CardIDs, onze erratas, 13 cenários, 328 eventos, 165 cartas do arquivo, 2.088 trechos e 252 programas. O módulo consulta cópias e preserva erros de entrada, múltiplos espaços instáveis e faixas impressas. O arquivo privado permanece ignorado pelo Git. Uso descrito em BIBLIOTECA.md.
- Sete testes da base passaram. luac -p e lua tools/test_tabletop.lua passaram no Lua 5.4.6. Integração dentro do simulador ainda pendente. O mod original continua inalterado. Próximo passo, ampliar a resolução das manchetes com alternativas e testes.

## Retomada · Manchetes comuns no Mito

- Consulta Lua em 8e8db57. As 28 manchetes comuns do baralho base têm agora resolução guiada na ficha de Mito. Mantidos os quatro rumores e a saída manual. As 15 manchetes de expansão continuam consultáveis fora da partida. Os programas das 28 estão também no SQLite, JSON, HTML e módulo Lua. Títulos restaurados do acervo, com alternativa para instalações sem biblioteca. Nenhuma carta de mão fica disponível aos demais assentos.
- Revistos os Guias 418.5f, 432, 464, 467 e 484. Aparecimento de monstro por texto usa o fundo e aceita local e estado indicados. Corrigida também a carta de rua 964100. Decisões e interpretações registradas no caderno, incluindo o agrupamento das perdas por bem mantido. Consulta manual de efeitos de Pacto e combinações de prevenção continua necessária.
- 102 testes Node, oito testes de base e teste Lua passaram. Duas asserções antigas de privacidade acharam um campo vazio adicional. Foi restaurado o formato original. Inspecionadas capturas de resultado graduado e Pacto. A validação do segundo navegador foi ajustada para conferir o contador do próprio assento e o repositório compartilhado, usando M para Mito. Passaram os dois casos novos no Chrome e o roteiro completo npm.cmd run browser. Na primeira regressão conjunta, o servidor ficou indisponível após o caso 22. Reproduzido separadamente um erro de banco bloqueado no fechamento da sala. Proteger essa operação e repetir a regressão com log completo.

## Retomada · Fechamento de sala e duas conexões SQLite

- Commit anterior b9f5680. Uma conexão mantendo BEGIN IMMEDIATE reproduziu a exceção ERR_SQLITE_ERROR 5 em drop. A queda anterior da suíte não teve causa confirmada no log incompleto. A conexão agora espera até 200 ms por uma escrita breve. Ao fechar a sala, o relógio pausa e até quatro novas tentativas de gravação mantêm a partida em memória. Reconexão cancela a tentativa antiga. Falha persistente gera registro no servidor.
- Os 104 testes Node, incluindo dois de contenção e retomada, e os 28 casos completos no Chrome passaram. Log em artifacts/e2e-regressao.log. O roteiro longo voltou a encontrar um problema intermitente com acceptRule após a revelação azul na Lanchonete. A captura e a última ação no banco descartável mostram um cultista arrastado no lugar de Jenny. Reproduzir a geometria com duas criaturas e apenas uma ficha, sem alterar os dados reais.

## Retomada · Seleção de Jenny na Lanchonete

- Fechamento de sala protegido em 1b27954. Reproduzida no Chrome a posição da falha de acceptRule com Jenny, dois cultistas e o marcador azul. A passagem do ponteiro pelo centro da base mostrava o nome do cultista. Na vista superior, a área central de cada base agora tem prioridade sobre a parte alta de um standee vizinho. O restante da silhueta preserva a seleção por malha.
- Passaram os três casos específicos de arrasto no Chrome e o roteiro longo npm.cmd run browser até o encerramento e a reconexão. Inspecionada a captura artifacts/jenny-cultistas.jpg. Regressão de 29 casos iniciada. Próxima etapa, conferir os Acertos de Contas das treze fichas de cenário e preparar planos em Lua para a consulta futura, sem escrever no save.

## Retomada · Acertos de Contas para consulta em Lua

- Após a correção 1b0a214, passaram os 29 testes do Chrome. Captura de conferência dos quadros impressos em artifacts/acertos-leitura.jpg. As treze instruções correspondem à fonte do acervo. O restante das fichas conserva a indicação de OCR.
- A versão 2 de tabletop.lua gera planos de Acerto de Contas para os 13 cenários. Usa estado público, não altera a entrada e não adivinha o topo do descarte. O mapa de preparação não inclui todas as peças que podem entrar pelo códice. Ver BIBLIOTECA.md e REGRAS_BOT.md.
- Passaram luac -p e lua tools/test_tabletop.lua, inclusive os treze acertos. Execução externa ao Tabletop. Só Azathoth continua jogável na mesa web. Na revisão seguinte, conferir o lado inicial dos Pactos Obscuros e as oito imagens de condição, bem e investigador que ainda dependem exclusivamente de OCR.

## Retomada · Orientação dos Pactos e conferência das variantes

- Planos de cenário em 0741d07. A leitura visual de oito novas imagens cobre os últimos lados de condições, bens e investigadores que dependiam apenas de OCR. A revisão do verso do Arpão vale também para outros três bens. São 46 imagens revistas em revisoes.json, 50 lados com revisão visual, 988 imagens ainda com OCR como fonte principal. Mantidas as variantes de Silas e Peter separadas das fichas usadas para jogar.
- Os novos Pactos entram na orientação Back sem expor o resultado. Guia 432.7 aplicado ao aviso de revelação manual. Inclusão de lado inicial na base e na consulta Lua. Acerto privado, dois dados com Benção Sombria, A Voz e alocação antes da rerrolagem. Preservada a orientação das cartas em salas antigas.
- Oito testes de base, Lua e quatro novos testes de Pacto passaram. No Chrome, duas sessões verificaram sigilo, imagem binária correta após recarga e alocação. A primeira captura ocorreu antes de a carta carregar. Feita correção visual e acrescentada verificação de decodificação em artifacts/pacto-voz.jpg. Próximo passo, resolver as seis consequências do baralho base e a escolha de ordem do Guia 204.12c.

## Retomada · Seis dívidas, ordem e continuações

- Sigilo em 80378ca. O Acerto de Contas permite escolher a ordem dos efeitos presentes. Uma fila privada guarda as continuações enquanto outro evento, teste ou decisão é resolvido. O servidor executa as seis dívidas das cartas 589801–589806 e mantém a alternativa manual. Há um registro de cada efeito no índice offline e em Lua. Pactos retornam ao baralho em posição aleatória.
- 114 testes Node, oito de biblioteca e Lua passaram. Passaram os três casos Chrome de Pacto com sigilo, rerrolagem, devolução, pistas e Destino Sombrio interrompido por uma manchete e uma recarga. Captura em artifacts/pacto-destino.jpg. Três testes antigos passaram a selecionar explicitamente a ordem usada antes. Próximo passo, reação do Padre Mateo ao efeito escolhido e regressão conjunta.

## Retomada · Feitiço do Padre Mateo e cobertura no Chrome

- Dívidas em fc644c3. Manter a Escuridão Afastada (706500) reage à fonte escolhida de Acerto. A oferta é privada, a recusa mantém o uso e o sucesso impede essa fonte pelo resto do Mito. Mão, Conhecimento −1, pagamento e duração conferidos na errata. Detalhes e ressalva de simultaneidade em REGRAS_BOT.md.
- Passaram 116 testes Node, 37 Playwright no Chrome e npm.cmd run browser com dois tamanhos de tela, reconexão e encerramento. Os seis Pactos têm casos no navegador. Captura conferida em artifacts/mateo-acerto.jpg. O banco de partidas foi mantido separado.
- Em seguida, conferir diretamente nas imagens os 24 eventos e os 40 encontros de bairro do cenário. Já guardadas em revisoes.json as primeiras doze correções, IDs 1706–1711 e 1910–1915. Recompilar a base após o lote.

## Retomada · Eventos revisados pela imagem

- Reação do Padre Mateo em 787a09f. Revisão de 24/24 eventos de Azathoth, 72/72 trechos. Corrigidos símbolos, custos, pontuação, posições de perdição e numeração física na biblioteca. Restam 964 imagens com OCR como fonte principal. Novo verificador de testes e modificadores nos trechos revisados. Para eventos compara também preços e alvos de cura.
- Ajustado o programa 39715 na Lanchonete ($5 após a pista) e 39610 no Manicômio (cura pessoal). Base e módulo Lua recompilados. Passaram 13 testes de encontros, nove da biblioteca, o teste Lua e dois testes Chrome incluindo pagamento após recarga, captura artifacts/lanchonete-precos.jpg.
- Próximo lote, 40 cartas comuns dos cinco bairros em Azathoth. Conservar o arquivo privado de revisões por imagem e registrar divergências de efeitos no motor.

## Retomada · 252 trechos do cenário conferidos

- Eventos em 769f0fd. As 40 cartas comuns dos cinco bairros foram conferidas pelas imagens, 120 trechos corrigidos individualmente. Contando ruas, anomalias e eventos, são 84 cartas e 252 trechos guiados com revisão visual. 110 imagens em revisoes.json, 924 imagens únicas ainda com OCR como fonte principal. Regras e exemplos em REGRAS_BOT.md.
- O compilador confere também dinheiro ganho e perdido, efeitos por sucesso, danos, horrores e quantidades das curas. Cobertas as exceções de venda, aposta, alternativa de espólio e cesta de frutas. Um bloqueio de escrita no Windows interrompeu a troca de tabletop.lua. Nova compilação finalizada, nove testes da base e Lua passaram.
- Próxima etapa, revisar os 26 lados únicos das 24 fichas de cenário. As três cópias físicas de Azathoth têm imagens idênticas. O repositório e os símbolos do mapa não são transcritos corretamente pelo OCR sozinho.

## Retomada · Fichas de cenário e preparação em Lua

- Trechos de Azathoth em b3af952. Conferidas as 26 imagens únicas de cenário, 48 lados físicos. Correções locais em tools/preparo.py, sem tocar no acervo nem no script do mod. Em Tiranos da Ruína prevalece Hospedaria Gilman como início e o Híbrido no Recife. Oito perdições no mapa de Ithaqua. Onze rotas ajustadas com base nos símbolos da fonte AHRDIcons. Decisões no REGRAS_BOT.md.
- Versão 3 de tabletop.lua com preparo(chave). 308 eventos iniciais e 20 separados. Filtros na consulta de estudo para distinguir os dois grupos, revisão visual, OCR pendente e trechos guiados. Restaram 898 imagens distintas após a revisão dos cenários. Captura verificada em artifacts/biblioteca-preparo.jpg.
- Passaram 118 testes do motor, dez da biblioteca, Lua com os 13 preparos e 38 Playwright no Chrome, inclusive o novo teste da Lanchonete. Durante a regressão, revisão de #10–12, #18–19 e #61 já anotada em revisoes.json. Próxima ação, conferir #13–17 e recompilar a biblioteca. Não confundir preparação portátil com cenário completo no servidor web.

## Retomada · Banquete para Umôrdhoth

- Preparação em be9f8c3. Revisão pela imagem das cartas #10 a #19 e #61. As cinco cartas #13–17 conservam o tipo códice e agora também têm trechos locais. São 2.103 trechos em 701 cartas, incluindo 252 programas da mesa de Azathoth e 15 planos de arquivo para o Tabletop. Testes de reações, troca de cartas, marcadores e vida de elite em Lua. Interpretação da virada direta de #10 documentada em REGRAS_BOT.md.
- Dez testes de biblioteca, Lua, Chrome da biblioteca com #14 e npm.cmd run browser passaram. 152 revisões de imagens em revisoes.json. Ainda dependem diretamente do OCR 882 imagens únicas, incluindo 272 de códice. Próximo grupo editorial de arquivo, #20–28. A mesa web continua no cenário de Azathoth. Verificar a escolha de recuo em grupo na barreira de #7.

## Retomada · Barreira de Azathoth e decisão por jogador

- Banquete em 735f0b3. A carta #7 antes deslocava todos os investigadores para o destino escolhido pelo revelador ou para o primeiro vizinho do mapa. Agora cada jogador escolhe o próprio recuo, por arraste ou pela decisão pendente. A fila sobrevive à reconexão, ignora derrotados e respeita a destruição prévia da barreira. Somente a revelação gasta uma ação.
- Passaram 119 testes do motor, npm.cmd run browser e os 39 testes Playwright do Chrome em dois minutos. Na partida em dois contextos, o primeiro foi da Gazeta à Estação e o segundo à Botica após recarregar. Captura local em artifacts/barreira-recuo.jpg.
- A revisão privada já inclui os lados de #20 a #25. Prosseguir com #26 a #28 e documentar as ramificações de Véu do Crepúsculo antes de recompilar.

## Retomada · Véu do Crepúsculo

- Recuo individual em 567c58e. Revisadas as 18 faces de #20 a #28 e mais seis cartas de encontro e evento. Agora são 176 revisões privadas. Sete trechos confirmados mencionam Carl Sanford. A biblioteca mostra o aviso de #27 apenas no trecho afetado e oferece um link para a carta. A imagem 40317 tem duas perdições na Botica e um só espaço instável.
- Em tools/veu.lua estão as consultas para progressão, custo e destino das ações, escolhas da Loja, empate da anomalia, marcas curadas, interrupção do encontro e cálculo de vida do Serviçal. O acerto aceita o mesmo estado de marcas. Instruções em BIBLIOTECA.md e REGRAS_BOT.md. São planos consultáveis em Lua, ainda fora da execução do mod e da mesa web.
- Passaram os 11 testes de biblioteca, o compilador Lua, a suíte Lua com as duas rotas e o Chrome da biblioteca. Captura conferida em artifacts/biblioteca-sanford.jpg. O filtro pendente conta 858 imagens únicas, das quais 254 de códice. Próximo grupo, #29 a #40 de Ecos das Profundezas.

## Retomada · Ecos das Profundezas

- Véu do Crepúsculo em 4b90d82. Revisão das 24 faces de #29 a #40, completando #1 a #40 e #61. A biblioteca exibe os quatro anexos de #31 e as habilidades de cada um. Não contam como encontros adicionais. A FAQ da editora e o critério solo estão documentados em REGRAS_BOT.md.
- tools/ecos.lua cobre sorteio pendente no Observatório, uso de espólios, marcadores, janela das Docas, progressão de perdição e presença simultânea dos épicos. Consulta externa ao Tabletop. Passaram 12 testes Python, Lua incluindo ambas as vitórias e o caso solo e Chrome da biblioteca. Captura em artifacts/biblioteca-ecos.jpg.
- revisoes.json tem 200 imagens conferidas. Restam 834 imagens únicas dependentes de OCR, 230 de códice, 301 de evento, 219 de encontro, 60 de anomalia e 24 de terror. Próximo bloco de códice, #41 a #52. Na mesa web, conferir divergência entre a permissão de Defender da Patrice e a oferta de ação copiada por Veludo Esfumaçado.

## Retomada · Ação de Marie oferecida a Patrice

- Ecos em 7fd44f4. Corrigida a divergência entre as restrições da ação normal e da ação adicional. O teste reproduziu a falta da oferta antes do ajuste. Marie pode oferecer Defender a Patrice engajada na Gazeta sem perdição local, se houver alvo para Melodia Cativante. O servidor mantém a proibição de repetir na mesma rodada. Corrigido o cabeçalho do verso de Patrice 706700 na biblioteca, preservando a fonte do catálogo.
- Passaram 120 testes Node, 12 de biblioteca e Lua. Chrome passou na biblioteca e na partida com Marie e Patrice. Depois disso a janela de ação extra foi simplificada. MCP verificou isoladamente a renderização das duas perspectivas em 390 e 1280 px, captura em artifacts/melodia-celular.jpg. A primeira tentativa da regressão completa após a mudança visual parou na revisão automática por limite de uso. Conferir o resultado da nova execução.
- A revisão automática voltou a funcionar após o horário de renovação. A regressão completa no Chrome passou nos 40 testes em 2,2 minutos. Captura atual da ação em artifacts/marie-patrice.jpg. A apresentação e as permissões da partida ficam congeladas durante a etapa de estudo solicitada pelo proprietário.
- #41 a #52 conferidas em revisoes.json. Os lados de #44 e #45 têm os mesmos títulos, mas efeitos e alvos distintos. Prosseguir pelo estudo das gangues antes de recompilar.

## Retomada · Tiros na Escuridão e atributos dos bens iniciais

- Último trabalho na mesa web em 461afc8. A partir da orientação do proprietário a continuidade é exclusivamente de conhecimento. Estudo de #41 a #52 concluído com vínculos entre os dois lados das alianças, grupos de monstros, reputações e fortalezas. Conferidos frente e verso dos oito tipos de monstro das gangues e as faces de nove recursos ligados a #50. Texto e interpretações em REGRAS_BOT.md.
- Conferidos nas imagens os tipos, atributos e ícones de mãos, horror, vida e sanidade das 100 frentes de bens iniciais. Faltavam atributos em 87 transcrições do catálogo. tools/bens.py registra a leitura e a compilação preserva asset original e anota verifiedHeader. São 20 bens com mãos, 11 com horror e 19 com capacidades impressas. O corpo dos efeitos ainda demanda verificação separada.
- Base recompilada, 14 testes de consistência de dados passaram. 224 imagens em revisoes.json e 810 imagens únicas ainda com OCR como fonte principal. Dessas, 206 de códice. Estudar #53–60 a seguir. #61 já foi conferida.

## Retomada · Base unificada e O Silêncio de Tsathoggua

- Registrar todo aprendizado na base a cada lote. A fonte de anotações é [REGRAS_BOT.md](REGRAS_BOT.md), com consulta e atualização descritas em [BIBLIOTECA.md](BIBLIOTECA.md#base-de-conhecimento). O índice local `knowledge` foi incorporado ao SQLite e ao JSON. Os testes verificam a assinatura do caderno, os vínculos com cartas e cenários, as fontes, as 11 erratas do proprietário e a busca textual. Uma anotação antiga permanece com estado de anotação até revisão.
- Foram reunidos 3.351 registros, entre eles 2.686 faces, 100 cabeçalhos, 65 páginas de manuais, 158 verbetes, seis referências, 13 preparações, 103 sínteses do arquivo e 220 entradas do caderno. A contagem inclui material em OCR e várias fontes para uma mesma regra.
- Estudadas #53 a #60, suas duas rotas de vitória, as cores dos marcadores, as duas pontes, a remoção de peças do mapa e o Acerto de Contas. A permissão de gastar zero pistas na #57 continua em aberto. A consulta pelo CardID 26800 localiza essa dúvida e a remissão ao Guia 491.3b.
- Compilação concluída e 17 testes de consistência aprovados. 239 imagens em revisoes.json. Restam 795 imagens únicas com fonte OCR, sendo 191 de códice, 301 eventos, 219 encontros, 60 anomalias e 24 terrores. Prosseguir com Tiranos da Ruína, #62 a #75. Sem alterações na mesa.

## Retomada · Tiranos da Ruína

- Índice unificado em 8835ead. Conferidas as 24 faces com texto do arquivo #62 a #75. Omitidas pelo OCR ou pela extração anterior, a exceção de #61 na #73, uma linha narrativa do verso da #72 e as proficiências diferentes da caça e do engajamento de Hidra já estão na base. A referência à #61 identifica uma exceção à remoção.
- Documentados as rotas de investigação, os artefatos, as duas ordens de combate, a virada por perdição e os dois desfechos da #72. Conferências pendentes sobre o alcance de “Arauto dos Abissais” e a posse individual ou coletiva em #65. A diferença entre as páginas 6 e 12 sobre espalhar terror e o tratamento de paridade em #72 estão rotulados como interpretações no caderno.
- Base recompilada com 238 entradas do caderno e 127 sínteses numeradas. Os 18 testes de dados passaram. 263 revisões no arquivo privado. Restam 771 imagens em OCR, 167 do códice. Próximos lotes de leitura, Fartura Frenética e #76 a #90 de A Lanterna Fria.

## Retomada · Fartura Frenética, Maculado e Procurado

- Tiranos em 2d11418. Conferidos os 36 trechos das 12 cartas de Fartura Frenética, com numeração impressa, escolhas, custos, testes, modificadores e descarte de terrores. A faixa superior da carta impressa 7, CardID 969000, não contém ordem expressa de aparecimento na falha. Dúvida registrada separadamente. A base agora associa todos os terrores e anomalias aos cenários pela ficha, incluindo os dois cenários de Realidade Fragmentada.
- As seis variantes de cada condição Maculado e Procurado começam no lado físico Back. Conferidos efeitos públicos e resultados ocultos. O Perseguidor Vingativo 28000 tinha modificadores e perdas ausentes na transcrição do acervo. Registrados os valores impressos. A revisão existente de Detido foi mantida.
- 21 testes de dados aprovados. 288 imagens em revisoes.json e 759 imagens em OCR. 266 entradas do caderno em SQLite e JSON. Prosseguir pelas doze cartas de Cidade Congelada. A revisão do códice segue em #76.

## Retomada · Cidade Congelada e conferência dos dois baralhos de terror

- Fartura Frenética e condições em 7fe169f. Concluída a leitura visual dos 36 trechos de Cidade Congelada. As 24 cartas dos dois baralhos de terror estão conferidas, com 72 trechos. Identificados os casos de alocação obrigatória em aliado, dano que atinge diretamente um aliado como alvo, dano direto ao investigador e descarte de aliado como custo ou consequência. Guardar cada diferença para os usos futuros da base.
- Compilação e 21 testes de dados aprovados, incluindo agora a ligação entre cada um dos 72 trechos e a linha de estudo com número impresso, CardID e faixa. Conferidos manualmente os resultados da busca por Elite e as contagens de fontes. Sem arquivos temporários de revisão ou compilação pendentes.
- 3.438 registros no índice, 283 do caderno e 3.706 ligações com cartas. 300 imagens em revisoes.json. Restam 747 imagens únicas dependentes de OCR, 301 de evento, 219 de encontro, 167 do códice e 60 de anomalia. Cartas #1 a #75 sem dependência de OCR. O material oriundo de acervo e catálogo também requer conferência. Retomar por #76 a #90 de A Lanterna Fria. Seguem pendentes os demais cenários, os baralhos de anomalia e as revisões de texto e de regras.

## Retomada · A Lanterna Fria

- Cidade Congelada em 448e1ca. Conferidas 30 faces do códice #76 a #90. Corrigidos os custos e símbolos de testes, os resultados das duas faces de #79 e o trecho que faltava em #87 sobre o encontro na Insólita Casa Alta. Registrados os efeitos dos lados de #83, a troca de espaço instável de #90 e as dúvidas de interação com #85 e #86.
- Declan e três tipos de Fera-Lunar conferidos nas duas faces. Verificado o ícone de espólio em oito épicos, com vínculo às regras de recompensa pela ação de atacar. Conferidos os CardIDs de #81 (66600) e #87 (980700).
- Base recompilada. 302 entradas do caderno, 158 sínteses e 22 testes aprovados. 338 imagens em revisoes.json. 717 ainda em OCR, 137 do códice. Próximo passo imediato, oito encontros da Insólita Casa Alta (975900 a 976600) e sua relação com #87. Em seguida, Visões da Lua e #91 a #105.

## Retomada · Insólita Casa Alta e ligação do mapa com os encontros

- A Lanterna Fria em 05b1efb. Conferidas as oito aberturas e 16 opções dos encontros do mistério, com 14 testes e dois ramos sem teste. Estudada a diferença entre o teste feito durante o encontro e a oportunidade posterior de #87. Em 976600 há um dano anterior ao teste e dois adicionais apenas na falha. A transcrição corrigida guarda o hífen de Esgueirar-se a bordo e mantém a leitura bruta à parte.
- O índice agora associa os encontros pelo nome da peça do mapa aos cenários correspondentes. Os oito encontros conferidos estão vinculados a A Lanterna Fria. O caderno e as fontes continuam compilados juntos. A rotina de gravação e consulta está em [BIBLIOTECA.md](BIBLIOTECA.md#base-de-conhecimento).
- 23 testes de consistência passaram. Base atual com 3.499 registros, incluindo 313 entradas do caderno, seis dúvidas identificadas e 158 sínteses do arquivo. 3.862 vínculos de cartas e 4.273 de cenários. 346 imagens em revisoes.json. Permanecem 709 imagens únicas em OCR, 301 de evento, 211 de encontro, 137 do arquivo e 60 de anomalia. A revisão dos textos de acervo e catálogo é independente dessa contagem.
- Para continuar o estudo, abrir as cartas de anomalia Visões da Lua e depois #91 a #105, Filhos de Ithaqua. Preservar os arquivos privados e o trabalho existente. Somente estudo de fontes e validação dos dados até nova orientação.

## Retomada · Visões da Lua

- A base de f0bfc1d estava íntegra. Verificados SHA-256 e igualdade dos pixels dos 11 anexos com as faces do catálogo e da biblioteca. Agnes 700100 com Observação 2 e as dez faces dos bens correspondem aos anexos. O save de origem permaneceu intacto.
- Conferidas as 12 cartas de Visões da Lua e seus 36 trechos. Registradas as faixas, as proficiências, os custos, os alvos e as falhas com CardID. Em 971500, uma perdição, o teste de Influência não tem remoção expressa no mod. A dúvida está indexada. Compilação concluída, 24 testes passaram, inclusive a conferência de títulos, números, faixas e modificadores entre a transcrição e a síntese.
- 358 imagens conferidas em revisoes.json. Restam 697 imagens únicas em OCR, incluindo 48 de anomalia. O caderno já tem 329 entradas. Próximo lote, arquivo #91 a #105 de Filhos de Ithaqua.

## Retomada · Filhos de Ithaqua e auditoria dos 92 monstros

- Retomado o trabalho após `25b7763`, preservando todas as 388 chaves de `private/biblioteca/revisoes.json` (incluindo as 30 faces de `#91` a `#105` já lidas pelo Codex). Adicionadas **33 novas revisões visuais** conferidas nas imagens de `private/biblioteca/faces/`: Inuksuk (`62308`, Face), os 11 tipos de monstro do preparo de Filhos de Ithaqua (`950100`, `950500`, `951000`, `951200`, `951600`, `952500`, `952600`, `952900`, `953700`, `954400`, `955500` — Face e Back) e os 5 outros monstros com divergência nos 92 registros (`952000`, `952800`, `953600`, `954000`, `954200` — Face e Back). Total em `private/biblioteca/revisoes.json`: **421 imagens**.
- Incorporadas as sínteses de `#91` a `#105` em `tools/arquivo.py` (`NOTES`) e duas novas seções em `REGRAS_BOT.md`: **Filhos de Ithaqua · arquivo #91 a #105** (preparo da ficha `59300`, manual oficial *Under Dark Waves* p. 6 e p. 12, abertura/Wendigo/Inuksuk, os 11 monstros do preparo, tabela dos 6 destinos `#96`–`#101`, dúvidas sobre `Servo de Shantak` e “total de cinco” em `#103`, interpretações sobre “ao códice” em `#93`–`#95`/`#102` e `Elite 4` vs lembrete “dois” em `#105`) e **Monstros · auditoria de dano, horror e espólio**.
- Auditoria dos 92 monstros (`91700` e `92300` sem barra de combate por transformação em Aliado/Condição; 82 coincidentes e **8 divergências reais** corrigidas em `revisoes.json`): Ruth Turner `952000` (1/1→1/0, sem Espólio), Predador Voraz `952500` (2/1→1/1, com Espólio), Demônio Onirodínico `952800` (2/1→2/2, com Espólio), Sumo Sacerdote `952900` (0/1→1/0, sem Espólio), Observador Sem Olhos `953600` (1/2→0/1, com Espólio e presa corrigida de `menor [Força]` para `menor [Influência]`), Ghoul Rastejante `954000` (2/0→2/1, com Espólio), Noitibó `954200` (0/1→0/0, sem Espólio) e Serva Corpulenta `954400` (2/0→1/1, com Espólio). Nos monstros com traço na velocidade (`950100`, `951200`, `952000`, `952900`), o verso imprime `Movimento —`. **Pendência futura para a mesa web**: `server/monsters.js` registra `952900` como 1 dano / 1 horror (a imagem tem 1 dano / 0 horror); `953600` já está com `0, 1` e `-Influência`.
- Adicionados `test_ithaqua` e `test_monster_audit` em `tools/test_biblioteca.py`. Recompilação `python -X utf8 tools/compilar.py` concluída (`Base privada atualizada 1343 cartas`, 2.103 trechos, 252 programas). Índice `knowledge`: **3.574 registros** (`carta: 2686`, `caderno: 358`, `sintese: 188`, `glossario: 158`, `cabecalho: 100`, `manual: 65`, `cenario: 13`, `referencia: 6`), 4.121 vínculos `knowledge_cards`, 4.344 `knowledge_scenarios`, 9 dúvidas e 11 interpretações. Imagens únicas por fonte: `OCR: 667`, `revisão visual: 421`, `acervo: 364`, `catálogo: 179`, `título do verso: 21`, `ilustração: 20`, `errata: 11`, `leitura visual: 2`. Restam **667 imagens únicas em OCR**: `301` evento, `211` encontro, `107` códice (`#106`–`#165`, 60 cartas) e `48` anomalia.
- Validação: `python -X utf8 tools/test_biblioteca.py -v` passou **26/26 testes** (1,326 s). `luac -p private/biblioteca/tabletop.lua` passou (código 0). `lua tools/test_tabletop.lua` falhou na linha 80 (`assert(trechos==2103 and programas==252 and refs==259)`): a tabela `citations` está com **260** registros (não 259) devido ao ajuste pré-existente no commit `2d11418` (`exceto a 61` em `#73`); `#91`–`#105` mantiveram os mesmos 33 vínculos do OCR. `tools/test_tabletop.lua` não foi alterado neste lote por não integrar a edição planejada — pendente atualizar `refs==259` para `refs==260`. Nenhuma alteração em `server/`, `client/`, `INICIAR_JOGO.cmd`, `private/rooms.sqlite` ou no save do Tabletop; nenhum teste de motor/navegador executado (`npm.cmd test`, `browser`, `e2e`). Sem commit neste turno.
- Próximo lote recomendado: **`#106` a `#120` · Sonhos de R’lyeh**, seguido de `#121`–`#165` e dos quatro baralhos de anomalia restantes (`Almas Perdidas`, `Invasão de Pesadelos`, `Realidade Fragmentada`, `Yuggoth Emergente`).

## Retomada · Sincronização Release 1.1, verso da Patrice e Sonhos de R’lyeh

- Sincronizado o pipeline (`tools/biblioteca.py`, `tools/fontes.py`, `tools/bens.py`) com `Saves/Arkham Horror PT BR/Lançamentos/Release 1.1 (Versão 1).json` (cópia idêntica em SHA-256 à de `C:/Users/levya/Documents/Arkham/Release/Release 1.1 (Versão 1).json`): **2.476 instâncias**, **1.352 CardIDs** (+9: `992600`–`992900` Bob Jenkins e `993000`–`993400` Nathaniel Cho, deck `Personalizados`, 0 removidos) e **1.697 imagens únicas** (+12 novas faces extraídas, OCR e símbolos processados incrementalmente).
- As 10 URLs de Face alteradas entre `v8` e `Release 1.1` correspondem às 10 primeiras erratas já mantidas em `private/erratas.json` (`700100`, `700800`, `705800`, `706200`, `706500`, `707900`, `710600`, `710700`, `710900`, `712100`); `706400` (`Signum Crucis`) permaneceu com a errata `−1` pois a imagem do save ainda omite o dígito `1`. Nome de `953100` atualizado no save para `Caçador Mascarado`.
- Atualizado o verso de **Patrice Hathaway** (`706700`, imagem `4AA1D50092A69226066A5BBB431B965821A5C0C1-1-1-0`, que imprime `PATRICE HATHAWAY` em vez do antigo `Wendy Adams`) em `private/art/patrice-hathaway-back.webp`, `private/catalog.json` e `private/biblioteca/revisoes.json`.
- Adicionadas **43 novas revisões visuais** em `private/biblioteca/revisoes.json` (**421 → 464 imagens** distintas, **500 lados**, zero colisões): verso da Patrice (`1`), Bob Jenkins e Nathaniel Cho (`12`) e `#106`–`#120` frente e verso (`30`). Os diagramas de `#117`–`#120` foram conferidos diretamente contra as imagens das quatro peças de Innsmouth e Kingsport (`a8bb6e`, `c2632d`, `5e7bb5`, `abf9cb`).
- Incorporadas as notas `NOTES[106]`–`NOTES[120]` em `tools/arquivo.py` e duas novas seções em `REGRAS_BOT.md`: **Atualização do mod TTS (Release 1.1) · Bob Jenkins, Nathaniel Cho e Patrice** (com duas dúvidas sobre `Força de Vontade` vs `Campeão`/`Derrotado` e efeitos de `Luvas de Boxe`) e **Sonhos de R'lyeh · arquivo #106 a #120** (preparo `59200`, 11 tipos de monstros, tabela dos quatro diagramas `#117`–`#120`, interpretações sobre “ao códice” em `#107` e baralho de eventos em `#117`–`#120`, e dúvida sobre reativação ao virar `#113`–`#116` de volta para a frente).
- Atualizados `tools/test_biblioteca.py` (`test_inventory`, `test_versions` conferindo cópia do workspace e `TS_Save_47.json`, `test_knowledge`, `test_starting_asset_headers` para 107 bens, mais `test_release_1_1_and_patrice` e `test_dreams_of_rlyeh`) e `tools/test_tabletop.lua` (`1343→1352` cartas e `259→260` referências, resolvendo a falha pré-existente da linha 80).
- Recompilação e verificações: `python -X utf8 tools/compilar.py` passou (`Base privada atualizada 1352 cartas`, 2.103 trechos, 252 programas, 260 citações). Índice `knowledge`: **3.650 registros** (`carta: 2704`, `caderno: 379`, `sintese: 218`, `glossario: 158`, `cabecalho: 107`, `manual: 65`, `cenario: 13`, `referencia: 6`), **4.284** `knowledge_cards`, **4.396** `knowledge_scenarios`, **12 dúvidas** e **13 interpretações**. Imagens únicas por fonte: `OCR: 637`, `revisão visual: 464`, `acervo: 364`, `catálogo: 179`, `título do verso: 21`, `ilustração: 20`, `errata: 11`, `leitura visual: 1`. Restam **637 imagens únicas em OCR**: `301` evento, `211` encontro, `77` códice (`#121`–`#165`, 45 cartas) e `48` anomalia.
- Testes aprovados: `python -X utf8 tools/test_biblioteca.py -v` (**28/28 OK**, 1,353 s), `luac -p private/biblioteca/tabletop.lua` (código 0) e `lua tools/test_tabletop.lua` (código 0: `Lua OK 1352 cartas 13 cenários 328 eventos 260 referências 2103 trechos 252 programas`). Nenhuma alteração em `server/`, `client/`, `INICIAR_JOGO.cmd`, `private/rooms.sqlite`, saves do TTS ou `Acervo-do-Projeto-Arkham`; nenhum `npm.cmd test`, `browser`, `e2e`, commit ou push executado.
- Próximo lote recomendado: **`#121` a `#134` · Obrigados a Servir**, seguido de `#135`–`#165` e dos quatro baralhos de anomalia restantes (`Almas Perdidas`, `Invasão de Pesadelos`, `Realidade Fragmentada`, `Yuggoth Emergente`).

## Retomada · `/goal` Marcos 1 e 2 — 100% do Códice (`#1`–`#165`) e 100% das Anomalias (6 baralhos)

- **Marco 1 concluído (Códice 100% revisado)**: transcritas visualmente e validadas as **78 imagens** restantes (`#60` Face `leitura visual` + **77** imagens OCR de `#121`–`#165`), conferindo diretamente os épicos `#145` (`Gug Mumificado`), `#146` (`O Profeta de Mnar`, ambos **sem** `[Espólio]` e com lembrete impresso incorreto de `Elite 2` em `#146`), o diagrama de `#153` (`O Mundo Subterrâneo` + `Portal Decrépito`) e os ícones de `#161` (`Delegacia de Polícia` imprimindo `([Determinação][Influência])` sem conjunção). Preenchidas `NOTES[121]`–`NOTES[165]` em `tools/arquivo.py` (**165/165** cartas com notas) e criadas três seções completas em `REGRAS_BOT.md` (**Obrigados a Servir**, **O Lamento dos Mortos** e **A Chave e o Portal**). Zero OCR no códice e zero `leitura visual`.
- **Marco 2 concluído (Anomalias 100% revisadas)**: transcritas visualmente e validadas as **48 imagens únicas** (**50 CardIDs**, cobrindo duplicidades `560800`/`569700` e `560900`/`569600`) dos quatro baralhos restantes — **Almas Perdidas** (`14` Influência, `9` Determinação, `4` Conhecimento), **Invasão de Pesadelos** (`15` Determinação, `15` Conhecimento), **Realidade Fragmentada** (`14` Determinação, `16` Conhecimento) e **Yuggoth Emergente** (`14` Determinação, `16` Conhecimento) — com **0** divergências de ícones na primeira leitura e tabelas completas em `REGRAS_BOT.md`. Zero OCR em anomalias (`74/74` cartas cobertas nos 6 baralhos).
- **Base compilada**: `private/biblioteca/revisoes.json` subiu de **464 → 590** imagens distintas (**628** lados). `citations` subiu de **260 → 267** (+7 referências antes perdidas pelo OCR). `knowledge`: **3.812 registros** (`carta: 2704`, `caderno: 464`, `sintese: 295`, `glossario: 158`, `cabecalho: 107`, `manual: 65`, `cenario: 13`, `referencia: 6`), **16 dúvidas**, **15 interpretações** e **7 sínteses**. Restam **512 imagens únicas em OCR** (`211` encontro e `301` evento).
- **Marco 3 em andamento**: `3A` (60 encontros especiais/expansões) já concluído em `scratch/goal/encontros/`; `3B/3C` (151 encontros de Innsmouth, Kingsport e Arkham) em execução.

## Retomada · `/goal` Marco 3 — 100% dos Encontros (270/270 cartas)

- **Marco 3 concluído**: transcritas visualmente e validadas as **211 imagens** restantes (`633` trechos) dos 20 baralhos de encontro pendentes (`3A`: `A Casa da Bruxa`, `A Inominável`, `Recife do Diabo` [todos `mode=escolha`], `As Ruas`, `Rotas de Viagem`, `Umbrais`, `Monte French`, `O Mundo Subterrâneo`; `3B`: Innsmouth e Kingsport; `3C`: os 8 bairros de Arkham). Cinco casos em que o detector de símbolos não marcou `[Influência]` (`64700`, `973700`, `975800` e 2 cartas de `Vila de Innsmouth`) foram reverificados por modelo `inherit` e confirmados visualmente.
- Mescladas as 211 revisões em `private/biblioteca/revisoes.json` (**590 → 801** imagens distintas, **839** lados). Adicionadas duas seções em `REGRAS_BOT.md` (**Encontros de escolha · A Casa da Bruxa, A Inominável e Recife do Diabo** e **Encontros comuns e expansões · 17 baralhos restantes**) e `test_all_encounters` em `tools/test_biblioteca.py` (`810/810` trechos de encontro com `reviewed=True`).
- Compilação e testes: `python -X utf8 tools/compilar.py` OK (`OCR a conferir: 301` — restam apenas os eventos!), `knowledge`: **3.857 registros** (`caderno: 509`, `17 dúvidas`, `15 interpretações`, `8 sínteses`), `test_biblioteca.py -v`: **32/32 OK** (1,010 s), `luac -p` e `lua tools/test_tabletop.lua` OK (`1352` cartas, `267` referências, `2103` trechos, `252` programas).
- **Marco 4 em andamento**: parte 1 (`0:20`, 147 imagens) concluída em `scratch/goal/eventos/`; parte 2 (`20:41`, 154 imagens) em execução.

## Retomada · `/goal` Marco 4 — 100% dos Eventos e ZERO OCR em todo o jogo

- **Marco 4 concluído**: transcritas visualmente e validadas as **301 imagens** restantes (`903` trechos) dos 12 cenários pendentes (corrigidos 8 itens de `Sonhos de R'lyeh` com `\n` escapado literal e o cabeçalho `[Perdição] [Perdição] A Inominável` de `102900`). Mescladas em `private/biblioteca/revisoes.json` (**801 → 1.102** imagens distintas).
- **Auditorias de `[Perdição]` (`LuaScript` vs imagem impressa em todos os 328 eventos)**: confirmadas **2 divergências reais no `LuaScript` do save TTS** (save mantido intacto como pendência futura): `39709` (`Banquete para Umôrdhoth`, `7/24`, `viz_c_0051`: imagem imprime `[Perdição]` em `Bar do Hibb` **e** `Delegacia de Polícia`, script lista apenas `Delegacia de Polícia`) e `1800` (`Ecos das Profundezas`, `12/24`, `viz_c_0013`: imagem imprime `[Perdição]` em `Observatório` **e** `Prédio de Ciências`, script lista apenas `Prédio de Ciências`).
- Adicionada a seção **Eventos dos 12 cenários restantes · 301 cartas** em `REGRAS_BOT.md` e `test_zero_ocr_and_all_events` em `tools/test_biblioteca.py` exigindo **`ocrImages == 0`** e `984/984` trechos de evento revisados.
- **Marco 5A em andamento**: auditoria visual das **150 imagens** de `catálogo` (31 investigadores frente, 30 verso, 89 bens iniciais frente) rodando em `wf_auditoria.py`.

## Retomada · `/goal` Marco 5 e Conclusão da Enciclopédia Completa

- **Marco 5 concluído (auditoria visual de `catálogo` e `acervo` + enciclopédia completa + guia de regras)**:
  - **Auditoria 5A (`150` imagens de `catálogo`)**: 149/150 idênticas ao catálogo e a `tools/bens.py`. Restaurada a seção `Papel Secundário` (Guardião) no verso de **Padre Mateo** (`706300`) em `revisoes.json`. Registrada gralha impressa `"de sua escola"` em `709600` e preservadas as **11 erratas oficiais** em `private/erratas.json`.
  - **Auditoria 5B (`aliado`, `item`, `feitiço`, `condição`, 15 manchetes de expansão)**: todas as **15 manchetes de expansão** (`41500`–`42100`, `59600`–`59900`, `75100`–`75400`) conferidas palavra por palavra nas imagens (`15/15` exatas). Varredura decodificada de OCR/símbolos/custos/Vida/Sanidade em todos os **369** lados `acervo` (mais spot-checks visuais em `37000`, `37100`, `88500`, `91000`, `565002`, `565705`) retornou **0 divergências** adicionais nos itens, aliados, feitiços e condições.
  - **Auditoria 5C (`especial` e 72 `monstro` restantes do `acervo`)**: adicionadas **68 chaves únicas de monstro** (**70 lados físicos**) em `private/biblioteca/revisoes.json`: **44 frentes** com `[Espólio]` ausente no acervo (`23700, 23800, 23900, 24000, 24200, 24500, 24800, 24900, 91100, 91200, 91300, 91400, 91900, 92000, 92100, 92200, 92400, 92500, 92600, 92700, 92800, 950200, 950700, 950900, 951100, 951500, 951800, 951900, 952100, 952300, 952400, 952700, 953000, 953300, 953400, 954100, 954300, 954800, 955000, 955200, 955300, 955600, 955700, 955800`), **23 versos únicos** (**25 cartas**, `91500` compartilhado com `91600`/`91700`) corrigidos de `Movimento 0` para `Movimento —`, e **`952200` Drew, o Homem-Lobo** (verso) corrigido de `menor [Influência]` para `menor [Força]`. Confirmados corretos: `951800` (`[Determinação]`), `92600` (`[Influência]`), `91300`/`952300`/`953000` (`Movimento *`) e os **28** monstros sem `[Espólio]`. Gralha impressa `"sofer"` registrada em `951100` (`Byakhee Planador`).
  - **4 novas seções enciclopédicas em [REGRAS_BOT.md](REGRAS_BOT.md)** (`793 → 1.316` linhas): *Investigadores e Bens Iniciais · 36 fichas e 107 bens*; *Mercado, Condições e Manchetes · Aliados (20), Itens (39), Feitiços (18), Condições (22) e Manchetes (47)*; *Especiais (86) e Monstros (92) · catálogo completo e auditoria visual*; e *Guia Completo · Como jogar Arkham Horror (Base e todas as expansões)* (consolidando as **65** páginas de manuais, **158** verbetes do glossário, **6** cartas de referência e o mapa-resumo dos **13** cenários).
- **Contagens finais verificadas (`private/biblioteca/arkham.sqlite`)**:
  - **1.352 CardIDs / 2.704 lados / 1.697 imagens únicas** (`2.476` instâncias), **`OCR a conferir: 0`**, **`leitura visual: 0`**.
  - **`private/biblioteca/revisoes.json`**: **1.171 chaves únicas** (**1.211 lados** em `revisão visual`).
  - **Fontes por lado (`2.704`)**: `revisão visual: 1.211`, `título do verso: 611`, `ilustração: 324`, `acervo: 299`, `catálogo: 248`, `errata: 11`.
  - **Fontes por imagem única (`1.697`)**: `revisão visual: 1.171`, `acervo: 296`, `catálogo: 178`, `título do verso: 21`, `ilustração: 20`, `errata: 11`.
  - **Índice `knowledge`**: **4.342 registros** (`carta: 2.704`, `caderno: 994`, `sintese: 295`, `glossario: 158`, `cabecalho: 107`, `manual: 65`, `cenario: 13`, `referencia: 6`), **5.479** vínculos `knowledge_cards`, **4.697** `knowledge_scenarios`, **267** `citations`, **2.103** trechos (`252` programas). Estado das entradas `caderno`: `944` anotação, **`20` dúvidas**, **`15` interpretações**, **`12` sínteses**, `2` hipóteses e `1` convenção.
- **Validação final**:
  - `python -X utf8 tools/compilar.py`: código 0 (`Base privada atualizada 1352 cartas`, `OCR a conferir 0`).
  - `python -X utf8 tools/test_biblioteca.py -v`: **34/34 OK** (0,970 s), incluindo `test_complete_catalog_coverage` cobrindo os 15 tipos de carta, todas as correções do Marco 5 e vínculo de menção de todos os investigadores, bens iniciais, aliados, itens, feitiços, condições, especiais, monstros e manchetes de expansão no `caderno`.
  - `luac -p private/biblioteca/tabletop.lua`: código 0.
  - `lua tools/test_tabletop.lua`: código 0 (`Lua OK 1352 cartas 13 cenários 328 eventos 267 referências 2103 trechos 252 programas`).
- **Pendências futuras registradas (sem alteração nesta etapa de documentação)**:
  - **Save TTS (não editado)**: `39709` (`Banquete para Umôrdhoth`, `7/24`, `viz_c_0051`) e `1800` (`Ecos das Profundezas`, `12/24`, `viz_c_0013`) têm 2 ícones `[Perdição]` impressos e apenas 1 no `LuaScript`.
  - **`server/monsters.js` (não editado)**: alinhar `952900` (`horror 1 → 0`), `952200` (presa `Influência → Força`) e `[Espólio]` nos 44 monstros revisados no Marco 5C.
  - **Comparador EN×PT-BR**: revisar oportunamente as divergências de tradução listadas em `REGRAS_BOT.md` (ex.: `710600`, `710900`, `706500`).

## Retomada · Etapa 1 — 20 dúvidas e 15 interpretações encerradas como convenções

- Acrescentada em [REGRAS_BOT.md](REGRAS_BOT.md) a seção autoritativa **`### Resoluções e Convenções de Regras · 20 dúvidas e 15 interpretações encerradas`** com 35 entradas `- **Convenção**. ...` (preservando os registros históricos de `duvida`/`interpretacao` exigidos pelos testes de rastreabilidade).
- Provas confirmadas contra os textos originais em inglês (*Comparador do Arkham*), o tile físico `O Mundo Subterrâneo` (`40baaa`, confirmando **`Cidade dos Gugs`** em `#153`) e o *Guia de Referência*: `#142` (1 pista coletiva total), `975800` (`$1` no total), `64700` (2 curas `2+2`), `991400` (`Aparição Obcecada` `92400`/`92500`), `#65` (`< 3` relíquias coletivo), `950500`/`951000` (`Shantak` + `Servo`), `#113`–`#116` (não reaplica entrada), `969000` (falha gera 1 monstro não humano), `#103` (`>= 5`), `#74`/`#75` (`Abissal` + `Arauto`), `993200` + `993000`/`993100`, `#85`–`#90`, `971500` (remove 1 perdição), `#161` (`[Determinação]` ou `[Influência]`), `#57` (mínimo 1 pista), `#105` (`Elite 4`).

## Pendências e próximas etapas

1. Para retomar, conferir Git e a matriz e ler [REGRAS_BOT.md](REGRAS_BOT.md). Manter o procedimento de conversão atual e os artefatos privados já gerados. Consultar o histórico local para identificar o último commit de regras.
2. ~~Completar o estudo dos arquivos, das fichas de investigador, bens, demais cartas, regras e exceções.~~ **Concluído em `/goal` (Marcos 1 a 5: 1.352 CardIDs, 0 OCR, 165/165 códices, 6 baralhos de anomalia, 2 de terror, 270/270 encontros, 328/328 eventos, 36 investigadores, 107 bens iniciais, 20 aliados, 39 itens, 18 feitiços, 22 condições, 47 manchetes, 86 especiais, 92 monstros e guia completo das 65 páginas de manuais, 158 verbetes e 6 referências).** Manter bancos e arte privada fora do Git.
3. Quando autorizado a retomar o código do mod/mesa web, corrigir as divergências documentadas no save TTS (`39709`, `1800`), em `server/monsters.js` (`952900`, `952200`, `[Espólio]` nos 44 monstros), interações de Andarilho e validação em dispositivos físicos.
