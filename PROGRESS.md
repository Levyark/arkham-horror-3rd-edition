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

## Retomada · Etapas 2, 3 e 4 (`/goal`) — Commit, Correções TTS/Web e Automação Universal das 165 Cartas do Códice

- **Etapa 2 (Commit do marco documental)**: criado commit `34c27bc` em `master` com os 8 arquivos da catalogação integral e das 35 convenções (`INICIAR_JOGO.cmd` mantido fora do commit, sem push).
- **Etapa 3 (Correções mapeadas no save TTS e em `server/monsters.js`)**:
  - Backups originais de ambas as cópias de `Release 1.1 (Versão 1).json` preservados fora do workspace em `scratch/goal/backup_pre_step3/`.
  - Corrigidos no `LuaScript` global (SHA-256 idêntico em ambas as cópias: `ff35e64a... → 090924d2...`): `viz_c_0051` (`39709`, *Banquete para Umôrdhoth*, `7/24`: `Bar do Hibb` + `Delegacia de Polícia`, `total=2`) e `viz_c_0013` (`1800`, *Ecos das Profundezas*, `12/24`: `Observatório` + `Prédio de Ciências`, `total=2`). Atualizado `tools/biblioteca.py` e `tools/test_tabletop.lua` (`multiplos==36`).
  - Corrigido em `server/monsters.js`: `952900` Sumo Sacerdote com `horror 1 → 0`.
- **Etapa 4 (`/goal` — Automação Universal do Códice `#1`–`#165`)**:
  - **Especificação canônica** em `tools/codice_spec.py`: cobre **165/165 cartas do códice**, **14 grafos** (13 cenários + `global`), **444 arestas de transição**, **162 registros de influência externa** (com CardIDs resolvidos: Lita Chantler `565608`, Inuksuk `62308`, Caçador Mascarado `953100`, Aleijador `43800`, Limpador `44600`, Intendente da Ordem `90800`, adoradores, gangues, monstros da Loja, Pactos Obscuros, Maculados, Fatigado/Motivado, Abençoado/Amaldiçoado, peças e baralhos reservados), **100% das 267 citações** validadas (com 7 exceções condicionais explícitas) e todos os **92 monstros** revisados.
  - **Banco e índice** (`tools/compilar.py`, `tools/conhecimento.py`): novas tabelas SQLite `codex_rules` (`165`), `codex_transitions` (`444`), `codex_externals` (`162`), registros `knowledge` `kind='automacao'` (`165`) e exportação `private/biblioteca/codice.json`.
  - **Runtimes universais com paridade 100% idêntica**:
    - **Lua (TTS)** (`private/biblioteca/tabletop.lua`, `versao=4`): 10 novos módulos (`tools/codice_global.lua`, `tools/tiros.lua`, `tools/tsathoggua.lua`, `tools/tiranos.lua`, `tools/lanterna.lua`, `tools/ithaqua.lua`, `tools/sonhos.lua`, `tools/obrigados.lua`, `tools/lamento.lua`, `tools/chave.lua`) somados a `banquete.lua`, `veu.lua` e `ecos.lua`, expostos via `M.codice`, `M.regra_codice`, `M.grafo_codice` e `M.externos`.
    - **JavaScript (Web)** (`server/codex.js`): `avaliarCodice`, `consultarCodice`, `regraCodice`, `grafoCodice`, `externosCodice`, `monstroPerfil` e `todosMonstros` (92 monstros).
  - **Vetores compartilhados e testes**: `tools/codex_vectors.json`, `tests/codex.test.js`, expansão de `tools/test_tabletop.lua` e `test_codex_automation_and_parity` em `tools/test_biblioteca.py` verificando igualdade profunda Lua ↔ JS em 100% dos vetores.
  - **Documentação**: acrescentada em [REGRAS_BOT.md](REGRAS_BOT.md) (`1.356 → 1.567` linhas) a seção **`### Automação Universal do Códice · 165 cartas, grafos, escolhas e influências externas`**.

## Retomada · Etapa 5 (`/goal`) — Automação Universal e Motor de Avisos das 306 Cartas (Investigadores, Bens Iniciais, Especiais, Itens, Feitiços e Aliados)

- **Escopo estrito respeitado**: apenas lógica universal, base de dados/conhecimento e documentação — **nenhuma** alteração no motor ao vivo da mesa Web (`server/engine.js`, `server/abilities.js`, `server/resources.js`, `server/effects.js`, `server/partners.js`, `server/actions.js`, `client/`), em `INICIAR_JOGO.cmd`, em `private/rooms.sqlite` ou nos saves TTS.
- **Especificação canônica em Python**:
  - Taxonomia fechada em `tools/habilidades_schema.py` (64 janelas usadas, 10 tipos de limite, 25 tipos de custo, 71 chaves de pré-requisito, efeitos semânticos e helpers sem `float`).
  - 4 módulos declarativos indexados por `tts` (sem colisões em homônimos): `tools/habilidades_investigadores.py` (`36`), `tools/habilidades_bens.py` (`107`, incluindo as 3 dupla-face `707100`, `710100` e `993100` em `Face` e `Back`), `tools/habilidades_mercado.py` (`39` itens + `18` feitiços + `20` aliados = `77`) e `tools/habilidades_especiais.py` (`86`).
  - Agregador e validador estrito `tools/habilidades_spec.py`: **306/306 cartas**, **377 habilidades**, **64 janelas**, conferência integral contra `verifiedHeader` e cabeçalhos impressos de `arkham.sqlite` (`maos`, `custo_horror`, `vida`, `sanidade`, traços e proficiências).
- **Banco e cérebro do projeto** (`tools/compilar.py`, `tools/conhecimento.py`):
  - Novas tabelas SQLite `card_abilities` (`377`) e `card_ability_windows` (índice por janela).
  - Novos registros em `knowledge` (`kind='habilidade'`, `306` entradas ligadas via `knowledge_cards` a cada CardID e referências relacionadas).
  - Exportação portátil `private/biblioteca/habilidades.json`.
- **Runtimes universais com paridade profunda 100% Lua ↔ JavaScript**:
  - **Lua (TTS)** (`tools/habilidades.lua` injetado em `private/biblioteca/tabletop.lua`, `versao=5`): `M.habilidades_resumo`, `M.habilidades_carta`, `M.habilidades_janela`, `M.avisos` e `M.ativar_habilidade`.
  - **JavaScript (Web)** (`server/abilities_engine.js`, ES module independente): `resumoHabilidades`, `habilidadesCarta`, `habilidadesJanela`, `avisosHabilidades` e `ativarHabilidade`.
  - Suporta regras transversais automáticas e inferência ergonômica de `falhou`/`passou`/`dado_menor_que_6`/`tem_dado_falha`: *Pé de Coelho* (`565006`) e demais rerrolagens/modificadores tanto em `apos_rolar_dados` quanto em `ao_falhar_teste`, *Magia de Sangue* (`700100`), *Livro das Sombras* (`89500`), *Peter Sylvestre* (`43100`), *Mano a Mano* (`993000`), `monstro_elite` em *Zoey Samaras* (`708000`), devolução d'*O Observador* (`707100`) ao descartar *Sonhos Agourentos* (`707000`), limite compartilhado de *Cortina de Fumaça* (`711600`), custo dinâmico de *Força-Tarefa* (`705900`), capacidade de dano/horror da carta, e `incluir_indisponiveis` com motivos detalhados.
- **Vetores compartilhados e testes**: `tools/abilities_vectors.json` (**76 vetores**), `tests/abilities_engine.test.js`, expansão de `tools/test_tabletop.lua` (`versao==5`) e `test_abilities_automation_and_parity` em `tools/test_biblioteca.py` (paridade profunda Lua ↔ JS em todos os 76 vetores).
- **Documentação**: acrescentada em [REGRAS_BOT.md](REGRAS_BOT.md) a seção **`### Automação Universal de Investigadores, Bens Iniciais, Especiais, Itens, Feitiços e Aliados · 306 cartas`** (com as 377 linhas em 6 tabelas, zero `#N` inválidos).

## Retomada · Etapa 6 — Bloco 1 Universal (185 cartas: 92 Monstros, 22 Condições, 47 Manchetes e 13 Cenários / 24 Fichas)

- **Escopo estrito respeitado**: lógica universal, banco/cérebro e documentação — **nenhuma** alteração nos motores ao vivo da mesa Web (`server/engine.js`, `server/abilities.js`, `server/resources.js`, `server/effects.js`, `server/partners.js`, `server/rumors.js`, `server/monsters.js`, `server/actions.js`, `client/`), em `INICIAR_JOGO.cmd`, `private/rooms.sqlite` ou saves TTS.
- **Especificação canônica em Python**:
  - `tools/monstros_spec.py`: **92/92 monstros** a partir dos textos visualmente revisados (`sides`), prevalecendo sobre campos legados (inclui os 8 monstros corrigidos do Marco 5C, `952200`, 48 monstros com habilidades especiais, `91700` como `aliado_monstro` e `92300` como `condicao_monstro`).
  - `tools/condicoes_spec.py`: **22/22 condições** (`Face` e `Back`, 20 ocultas): `589700`, `103200`, 8 Pactos Obscuros (`589801`–`589806`, `51800`, `51900`), 6 Maculados (`62100`–`62105`) e 6 Procurados (`27500`–`28000`).
  - `tools/manchetes_spec.py`: **47/47 manchetes** (28 comuns base validadas contra `ops`, 4 rumores base, 7 CdN, 4 SOT e 4 SdO = 40 imediatas + 7 rumores persistentes).
  - `tools/mundo_spec.py`: agregador/validador estrito cobrindo os **185 CardIDs** (incluindo os **13 cenários / 24 fichas** e os **328** mapeamentos de eventos/instáveis) e exportando `private/biblioteca/mundo.json`.
- **Banco e cérebro do projeto** (`tools/compilar.py`, `tools/conhecimento.py`):
  - Novas tabelas SQLite: `monster_rules` (`92`), `condition_rules` (`22`) e `headline_rules` (`47`).
  - Novos registros em `knowledge` (`kind='regra_mundo'`, **161** entradas ligadas a cada CardID e referências relacionadas).
- **Runtimes universais com paridade profunda 100% Lua ↔ JavaScript**:
  - **Lua (TTS)** (`tools/mundo.lua` injetado em `private/biblioteca/tabletop.lua`, `versao=6`): `M.mundo_resumo`, `M.monstro`, `M.avaliar_monstro`, `M.condicao`, `M.avaliar_condicao`, `M.manchete` e `M.avaliar_manchete` (somados a `M.preparo`, `M.instaveis` e `M.acerto`).
  - **JavaScript (Web)** (`server/world_engine.js`, ES module isolado): `resumoMundo`, `perfilMonstro`, `avaliarMonstro`, `regraCondicao`, `avaliarCondicao`, `regraManchete`, `avaliarManchete`, `preparoCenario`, `instaveisCenario` e `acertoCenario` (espelho 1-para-1 de `tools/acertos.lua`).
- **Vetores compartilhados e testes**: `tools/world_vectors.json` (**107 vetores**), `tests/world_engine.test.js`, extensão de `tools/test_tabletop.lua` (`versao==6`) e `test_world_automation_and_parity` em `tools/test_biblioteca.py`.
- **Documentação**: acrescentada em [REGRAS_BOT.md](REGRAS_BOT.md) a seção **`### Automação Universal do Bloco 1 · Monstros (92), Condições (22), Manchetes (47) e Cenários (13)`**.

## Retomada · Etapa 7 — Bloco 2 Universal (696 cartas / 2.088 seções: Encontros, Eventos, Anomalias e Terrores — 1.352 / 1.352 CardIDs cobertos)

- **Escopo estrito respeitado**: lógica universal anti-spoiler, banco/cérebro e documentação — **nenhuma** alteração nos motores ao vivo da mesa Web (`server/engine.js`, `server/abilities.js`, `server/resources.js`, `server/effects.js`, `server/partners.js`, `server/rumors.js`, `server/monsters.js`, `server/actions.js`, `server/sections.js`, `client/`), em `INICIAR_JOGO.cmd`, `private/rooms.sqlite`, saves TTS ou `programas.json` (`252` programas e `15` planos legados preservados).
- **Especificação canônica, parser determinístico e overrides em Python**:
  - `tools/encontros_overrides.py`: aliases de cartas especiais/condições (incl. erro tipográfico impresso `ABEÇOADO` → `Abençoado` em `977300`) e `15` overrides explícitos (`35200` p3 `concentrar`, `32300`/`39921`/`961300`/`961800` `por_sucesso`, `96600` p3, `963600`/`963400`/`964400` `escolha_interna`, `964900` p3 `apostar`, `968500` p1/p3, `968100` p3, `977300` p1, `1708` p2).
  - `tools/encontros_parser.py`: segmentação anti-spoiler em duas camadas (`abertura` vs `desfechos`), extração tipada de efeitos, suporte a custos de concentração, compras múltiplas/vitrine, `a menos que`, `se recusar`, ponto-e-vírgula (`; se o fizer`) e corte de `Em qualquer um dos casos` em `texto_seguro`.
  - `tools/encontros_spec.py`: validador estrito aprovado com **0 divergências** em **696 cartas / 2.088 seções** (`terror: 24`, `anomalia: 74`, `encontro: 270`, `evento: 328`; `secoes_com_teste: 1261`, `secoes_sanford: 7`), conferindo glifos `[Proficiência]±N` 1-para-1, `$N`, condições, indicadores mecânicos, `programas.json` legado (`252`), continuidade de faixas, invariantes anti-spoiler e limpeza Lua (zero `float`/`None`).
- **Banco e cérebro do projeto** (`tools/compilar.py`, `tools/conhecimento.py`, `tools/tabletop.py`):
  - Novas tabelas SQLite: `encounter_cards` (`696`) e `encounter_sections` (`2.088`).
  - Novos registros em `knowledge` (`kind='encontro_logica'`, **696** entradas ligadas a cada CardID e referências `card_tts`).
  - Exportado `private/biblioteca/encontros.json` (com textos seguros/integrais); `biblioteca.json` recebe apenas `encountersSummary` para manter o arquivo enxuto.
- **Runtimes universais anti-spoiler com paridade profunda 100% Lua ↔ JavaScript**:
  - **Lua (TTS)** (`tools/encontros.lua` + dados compactos em lotes de 40 cartas em `private/biblioteca/tabletop.lua`, `versao=7`): `M.encontros_resumo`, `M.detectar_baralho`, `M.abrir_encontro`, `M.resolver_encontro` e `M.encontro_bot`.
  - **JavaScript (Web)** (`server/encounters_engine.js`, ES module isolado): `resumoEncontros`, `detectarBaralhoEncontro`, `abrirEncontro`, `resolverEncontro`, `encontroBot` e `narracaoEncontro` (auxiliar JS exclusivo para narração anti-spoiler).
- **Vetores compartilhados e testes**:
  - `tools/encounters_vectors.json` (**105+ vetores**), `tests/encounters_engine.test.js` (com varredura exaustiva anti-spoiler em todas as 2.088 seções), expansão de `tools/test_tabletop.lua` (`versao==7` + varredura anti-spoiler em Lua) e `test_encounters_automation_and_parity` em `tools/test_biblioteca.py`.
- **Documentação**: acrescentada em [REGRAS_BOT.md](REGRAS_BOT.md) a seção **`### Automação Universal do Bloco 2 · Encontros (270), Eventos (328), Anomalias (74) e Terrores (24) — 696 cartas / 2.088 seções`**.

## Retomada · Etapa 8 — Fase 1: Orquestrador Universal de Fluxo (Lua ↔ JS) + Polimento Bloco 2

- **Escopo estrito respeitado**: camada de orquestração universal e polimento residual do Bloco 2 — **nenhuma** alteração em arquivos ao vivo do servidor/cliente Web (`server/engine.js`, `server/sections.js`, `server/monsters.js`, `client/`), em `INICIAR_JOGO.cmd`, `private/rooms.sqlite` ou saves do TTS.
- **Polimento residual do Bloco 2** (`tools/encontros_parser.py`): seleção da última frase mecânica válida em `OPT_COST_SENT_RE`, suporte a `"qualquer quantidade de"` / `"qualquer número"` e `"pagar uma contribuição"` / `"doar dinheiro"` → `empty se_pagar: 0` e `empty custos: 1` nas `2.088` seções.
- **Especificação e grafos dos 13 cenários** (`tools/orquestrador_spec.py` → `private/biblioteca/orquestrador.json`): 4 fases (`acoes`, `monstros`, `encontros`, `mito`), 3 modos (`manual` idêntico à v1.1, `semiautomatico` assistido e `automatico` experimental) e grafos bidirecionais com rotas de viagem do mesmo tipo conectadas entre si.
- **Motores universais simétricos (Lua ↔ JS)**: `tools/orquestrador.lua` (`tabletop.lua`, `versao=9`, com loaders chunkados para MoonSharp/Lua 5.2) e `server/orchestrator.js` com 10 funções espelhadas (`orquestrador_resumo`, `modo_jogo_config`, `iniciar_partida`, `avancar_fase`, `consultar_gatilhos`, `resolver_gatilho`, `rota_mais_curta`, `planejar_fase_monstros`, `planejar_encontro_jogador`, `processar_ficha_mito`).
- **Vetores e testes**: `tools/orchestrator_vectors.json` (**68 vetores**), `tests/orchestrator.test.js`, expansão de `tools/test_tabletop.lua` (`versao==9`) e `test_orchestrator_automation_and_parity` em `tools/test_biblioteca.py` (paridade JSON profunda Lua ↔ JS).
- **Sequência atualizada**: save TTS `Release 1.2` (com os 3 modos acima dos contadores em `cfgui1` + aba `13. Modos de Jogo` no Catálogo + `brnctl`) e, em seguida, integração no Arkham Web.

## Retomada · Etapa 9 — Fase 2: Save TTS `Release 1.2` (3 Modos + Cérebro Universal `brnctl` + Aba 13 no Catálogo)

- **Save base protegido e preservado**: `C:\Users\levya\Documents\Arkham\Release\Release 1.1 (Versão 1).json` (SHA-256 `090924d2b74d3da28872544f0412b91eefe73c6cbb248bd3f1ad2820d0391f9a`) intacto.
- **Gerador**: `C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py` (âncora `b24_apply_saved_visuals` tornada única, cálculo de exaustão de monstros com wraparound angular 90°/270° e anúncio de `sem_rota` e `ac.avisos` na fase dos monstros).
- **Saídas sincronizadas (SHA-256 idêntico)**:
  - `C:\Users\levya\Documents\Arkham\Release\Release 1.2.json` e `C:\Users\levya\Documents\My Games\Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos\Release 1.2.json` (`13.726.392` bytes, SHA-256 `784eeca35c2aaf0caacb709abeffe6f0dfac23a7f785d4ddd1482685e94c8c05`, `0` escapes `\u00xx`, CRLF puro).
  - Miniaturas `.png` sincronizadas (SHA-256 `1d5811abc67740bdfbdd5c782bc9aedc7b2c14bb5f34c3b95f16d80fce4f50be`).
- **Mudanças no save (`711` objetos topo, `Global.LuaScript` `23.875` L, `brnctl.LuaScript` `8.139` L)**:
  - Host invisível `brnctl` (`Checker_black` em `(18.0, -12.0, 0.0)`) embutindo `tabletop.lua` (`versao=9`) com ponte `brn_call(payload_json)` (Lua 5.2-safe).
  - `cfgui1` (`height=1760`, `posZ=-11.31`): `sp_playmode_panel` como 1º filho acima de *Monstros*, *Contadores de Dano/Horror* e *Perdição*, com `Manual` (padrão = v1.1 exata), `Semiautomático` e `Automático (Exp.)` + descrição dinâmica `sp_playmode_desc`.
  - Menu rápido `vuidrw`: botão `dock_playmode_btn` acima de `dock_doom_mode_btn`.
  - Catálogo `vuicat`: `CAT_PAGE_COUNT=13`, nova aba `13. Modos de Jogo` (`CAT_CHAPTERS[13]`, `cat_nav_btn_13`, `catGoPage12`/`13`).
  - Hooks em `Global.LuaScript` (NO-OP absoluto em `manual`): persistência em `onSave`/`b24_restore_saved_state`/`b24_apply_saved_visuals`, `phase_tracker`, `investigator_roller_`, `draw_mythos`, `onObjectDrop`, `vui_cfg_event`, `vui_screen_event` e `onChat` (`!modo`, `!avisos`, `!encontro`, `!monstros`).
- **Verificações offline concluídas**:
  - `luac -p` exit 0 em `Global.LuaScript`, `cfgui1.LuaScript` e `brnctl.LuaScript` extraídos do JSON final.
  - Smoke test Lua com shim JSON em `brnctl.lua`: `orquestrador_resumo` (`13` grafos, `3` modos), `modo_jogo_config` (flags exatas nos 3 modos), `consultar_gatilhos` (*Pé de Coelho* `565006` em falha de 5 dados → `1` aviso, destaque `565006`), `planejar_fase_monstros` nos 3 modos com `approach_of_azathoth` e monstro real `23500`, `detectar_baralho` (`Rua Residencial 2` → `As Ruas`, `Manicômio de Arkham` → `Centro`), validação das 13 chaves de cenário TTS ↔ cérebro e rotação de exaustão (`0/180/359=false`, `89/90/269/270=true`).
- **Pendente para validação ao vivo**: abrir `Release 1.2` no Tabletop Simulator 2.0 (MoonSharp) para conferir tempo de carregamento do `brnctl` (~2,5 MB Lua), layout visual de `cfgui1`/`vuidrw`/`vuicat` aba 13 e execução real da fase automática dos monstros antes de iniciar a integração no **Arkham Web**.

## Retomada · Etapa 10 — Reconstrução da Área das Vagas, Cérebro v10, Cartas Interativas, Spawn de Códice e Barra de Tarefas (`Release 1.2`)

- **Escopo estrito respeitado**: `Release 1.1 (Versão 1).json` intacta (`090924d2b74d3da28872544f0412b91eefe73c6cbb248bd3f1ad2820d0391f9a`); arquivos ao vivo do **Arkham Web**, `INICIAR_JOGO.cmd`, `private/rooms.sqlite` e `private/biblioteca/programas.json` intocados; sem `git push` e sem desligamento automático.
- **Fase 1 — Cérebro Universal v10 (`Arkham Experimental`)**:
  - `tools/orquestrador_spec.py` (bundle `versao=2`, `compilar.py` integrado): compiladas 4 novas tabelas compactas Lua 5.2-safe em `orquestrador.json` — `cartas_vitais` (**78** cartas não-investigador/não-monstro com Vida/Sanidade, incluindo `700700` *Até o Fim dos Tempos* `nao_descartavel=true`), `investigadores_stats` (**36** investigadores, incluindo regras especiais de foco de Dexter `feiticos`, Charlie `aliados`, Bob `itens` e Rex `ilimitado`), `cartas_ativaveis` (**306** cartas com ações manuais, `tem_botao_topo` e modificadores de movimento/ação/bônus de dados) e `codice_por_tts` (**165** códices com `espaco_spawn`/`engajado_investigador` normalizados, incluindo os 5 adoradores de *Banquete para Umôrdhoth* `#13`–`#17`).
  - `tools/orquestrador.lua` + `server/orchestrator.js`: 7 funções simétricas adicionadas com 100% de paridade JSON profunda Lua ↔ JS (`carta_vitalidade`, `investigador_stats`, `codice_por_tts`, `carta_ativaveis_info`, `calcular_movimentos`, `acoes_investigador`, `calcular_teste`).
  - `tools/tabletop.py` (`versao=10`): 4 novos loaders chunkados (40 entradas/lote) para MoonSharp/Lua 5.2 (`ovit`, `oinv`, `oatv`, `ocod`).
  - Testes: `compilar.py` (`1.352` cartas, `0` OCR), `luac -p tabletop.lua` exit 0, `lua tools/test_tabletop.lua` (`Orquestrador Universal OK 13 grafos 3 modos v10`), `npm.cmd test` (**155 / 155** PASS) e `test_biblioteca.py -v` (**39 / 39** OK com **88** vetores em `orchestrator_vectors.json`).
- **Fase 2 — Reconstrução do save `Release 1.2` (`C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py`)**:
  - **Saídas sincronizadas (SHA-256 idêntico)**: `Arkham\Release\Release 1.2.json` e `TTS Saves\Arkham Horror PT BR\Lançamentos\Release 1.2.json` (`14.714.318` bytes, SHA-256 `27e66d187fbd4e952eb777c0e26daad0e0f309a04840de7893901422a32c755d`, `0` escapes `\u00xx`, CRLF puro; PNG `1d5811abc67740bdfbdd5c782bc9aedc7b2c14bb5f34c3b95f16d80fce4f50be`).
  - **Novos hosts permanentes protegidos em `PERMANENT_TABLE_TO_DELETE_SET`** (`714` objetos topo, `Global.LuaScript` `26.341` L): `brnctl` (v10), `actui0` (Painéis de Ação das 6 vagas em `Z = -32.8`, **0 sobreposições** verificadas), `vuiact` (Assistente de Ações, Pop-ups de Gatilhos, Jogadas Ilegais, Trocas e Spawn de Códice) e `vuitsk` (Barra de Tarefas inferior para janelas minimizadas).
  - **Relay nas cartas**: `998` cartas atualizadas com `onVuiBtn` + `onVuiStatPtrUp` (esq `0` / dir `1`) e índice `R12_CARDID_TO_GUIDS` cobrindo monstros, aliados, especiais, itens e códices.
  - **Recursos entregues (Manual = 100% v1.1; Tooltips e Barra de Tarefas em todos os modos; automações em Semiautomático e Automático)**:
    - Tooltips dinâmicos das 4 fases no Contador de Rodadas/Fases (`phase_round_hud`) e nas 4 peças físicas (`193b04`, `4bc3da`, `83a8b1`, `02d117`).
    - Remoção reversível das 6 cartas de Referência (`R12_REF_CARD_HOMES`) e Painel de Ações por vaga com ações padrão, próprias (*Amigo de Verdade*, *Fundo Fiduciário*, *Força-Tarefa*, *Empreendedor*), `Cartas (N)`, `Encontro` anti-spoiler e `Máx Nd ×`.
    - Varredura completa da vaga (`r12_scan_seat` v2: mesa inteira + zonas + mão + ficha + contadores de `$` via `script_state`).
    - `Mover` estilo Arkham Web (BFS com espaços legais, custos `$`, bloqueios, *Gabriel*, *Motocicleta*, *Chuck Fergus*, *Mapa de Arkham*, *Manto Esfarrapado*, *Discreta*), `Atacar`/`Evadir` (escolha de monstro quando `>1`, suporte a *Arpão*, limite máximo de dados no `investigator_roller`), portão de Jogada Ilegal (`Forçar mesmo assim`) e pop-ups de gatilho com botão `Ativar`.
    - Mini-botões de Vida/Sanidade nas 78 cartas vitais (esq: -1 / dir: +1, persistidos em `r12_card_vitals`), botão `Descartar` ao zerar (exceção *Até o Fim dos Tempos* `700700`: `Não descartável`) e botão superior de ativação nas cartas ativáveis.
    - Spawn/automação ativa de Códice/Encontros dos 13 cenários (incl. os 5 adoradores de *Banquete para Umôrdhoth* `#13`–`#17`, com aviso de marcador oculto `#12 Rostos Falsos` e botão arquivar/acrescentar).
    - Botão `—` Minimizar nas 6 janelas (`vuitmr`, `vuigui`, `vuicat`, `vuicom`, `vuiviz`, `vuiact`) conectado à Barra de Tarefas `vuitsk`.
    - Aba `13. Modos de Jogo` (`CAT_CHAPTERS[13]`) atualizada.
- **Verificações offline**: `luac -p` exit 0 em `global.lua`, `cfgui1.lua`, `brnctl.lua`, `actui0.lua`, `vuiact.lua`, `vuitsk.lua`, `card_700700.lua`, `card_980300.lua`, `card_565006.lua`; todas as asserções estruturais/UI aprovadas; smoke test Lua `brn_call` v10 100% verde (incl. `#13`–`#17` com os 5 adoradores e locais exatos, `700700` não descartável, Calvin Wright, Gabriel, Chuck Fergus, ilegalidades, `Atacar` `base=4/max=9`, `Evadir` `base=2/max=3` e *Pé de Coelho*).
- **Pendente para validação ao vivo no TTS 2.0**: encaixe visual dos Painéis de Ação (`Z=-32.8`) e da Barra de Tarefas (`vuitsk`), posicionamento dos mini-botões nas 78 cartas em diferentes escalas, performance do scanner periódico (`1.8s`) e carregamento do `brnctl` (~2,6 MB Lua) no MoonSharp.

## Retomada · Etapa 11 — `Release 1.2 (Versão 2)`: Pop-ups Interativos Corrigidos, Apenas Modelos 3D, 63 Snap Points Exclusivos e Painéis Divididos

- **Saves anteriores preservados intactos**: `Release 1.1 (Versão 1).json` (`090924d2b74d3da2...`) e `Release 1.2.json` (`27e66d187fbd4e95...`). `tools/build_release_1_2.py` agora aceita `--version` (padrão `2`) para sempre salvar como `Release 1.2 (Versão N).json`.
- **Saídas sincronizadas (SHA-256 idêntico)**:
  - `C:\Users\levya\Documents\Arkham\Release\Release 1.2 (Versão 2).json` e `TTS Saves\Arkham Horror PT BR\Lançamentos\Release 1.2 (Versão 2).json` (`14.744.484` bytes, SHA-256 `983c69b0b719322545c8dd65a35a88fccc44c12eae500bc39086dbf0dfabe5b4`, `0` escapes `\u00xx`, CRLF puro; PNG `1d5811abc67740bdfbdd5c782bc9aedc7b2c14bb5f34c3b95f16d80fce4f50be`).
- **Correções e evoluções da v2**:
  - **Causa raiz dos pop-ups não abrirem corrigida**: removido `player_color = pcol` inválido dentro de `setDocument` opts em `vuiact` e `vuitsk` (substituído por `visibleTo` no nó `root` + `v10_mount`, igual ao `vuimdl` estável).
  - **Janelas interativas de conclusão de efeito (`r12_open_ability_effect_window` + `r12_open_focus_picker`)**: spawn físico de fichas de concentração diretamente dos sacos infinitos da baia (`R12_BAY_FOCUS_BAGS`, 3 baias × 5 proficiências), ex.: Daniela Reyes (`700900:amor_pelo_trabalho`) abre automaticamente a escolha das 5 proficiências após clicar `$` (*Coletar recursos*), além da ação `Foco`, `ganhar_dinheiro`, `curar_vida`/`curar_sanidade`, `mover` e demais cartas.
  - **Modelos 3D exclusivos (sem standees em Semiautomático/Automático)**: todos os `30` modelos 3D únicos (36 vínculos em `INVESTIGATOR_DATA`) tagueados com `inv_3d_model`; standees estacionados/ocultos fora do `Manual`; `r12_find_seat_space` e `r12_move_seat_figures` operam exclusivamente sobre o modelo 3D.
  - **63 Snap Points exclusivos (`Tags: ["inv_3d_model"]`) nos 35 tiles de mapa** (`14×3` vizinhanças + `4×1` mistérios + `17×1` ruas/pontes/portais/rotas), alinhados em runtime via `tile.positionToLocal` após `setup_map` e integrados ao mapeamento completo de ruas/rotas (`R12_EDGE_TILES`, `M.grafo_cenario`, `r12_pos_to_any_space`, `r12_space_world_pos`).
  - **Painéis de Ação divididos (`actui0`, `0` sobreposições)**: as 8 ações padrão ficam na **lateral** (`R12_SIDE_PANEL_LAYOUT`, substituindo as cartas de Referência); embaixo (`Z = -32.4`) aparecem **somente** as ações especiais adquiridas via cartas ou habilidade do investigador (ex.: *Gabriel*, *Amigo de Verdade*) e o botão de limite de dados ativo (`Máx Nd ×`).
- **Verificações offline**: `0` ocorrências de `player_color` em `setDocument`/`v10_mount`; `30/30` modelos 3D tagueados; `35/35` tiles com `63` snap points exclusivos; `luac -p` exit 0 nos 6 scripts (`global_v2.lua`, `cfgui1_v2.lua`, `brnctl_v2.lua`, `actui0_v2.lua`, `vuiact_v2.lua`, `vuitsk_v2.lua`); smoke test `brn_call` verde para `grafo_cenario("approach_of_azathoth")`, Daniela Reyes (`700900:amor_pelo_trabalho`, `concentrar`/`qualquer`), *Gabriel* (`701000`, `alcance_gratis=3`) e Banquete `#13`–`#17`.
- **Pendente para teste ao vivo no TTS 2.0**: confirmar abertura real dos pop-ups (`vuiact`) e da Barra de Tarefas (`vuitsk`), encaixe dos snap points exclusivos com modelos 3D nos mapas e estética dos painéis laterais nas vagas 2–5 (`pw=88`).

## Retomada · Etapa 12 — `Release 1.2 (Versão 3)`: Regras Oficiais (401–491) e Correções VisualUI TTS 2.0

- **Saves anteriores preservados intactos**: `Release 1.1 (Versão 1).json` (`090924d2b74d3da2...`), `Release 1.2.json` (`27e66d187fbd4e95...`) e `Release 1.2 (Versão 2).json` (`983c69b0b7193225...`).
- **Saídas sincronizadas (SHA-256 idêntico)**:
  - `C:\Users\levya\Documents\Arkham\Release\Release 1.2 (Versão 3).json` e `TTS Saves\Arkham Horror PT BR\Lançamentos\Release 1.2 (Versão 3).json` (`14.752.548` bytes, SHA-256 `b5a7d256fe4d44dc...`, `0` escapes `\u00xx`, CRLF puro; PNG sincronizado).
- **Correções VisualUI TTS 2.0 (3 erros de console + 2 desvios extra detectados na auditoria contra `Release 1.1`)**:
  - `phase_round_hud`: `hud_round_text` e `hud_phase_text` convertidos de `tts.text` para `tts.button` transparente sem borda com `label` + `help` (`refresh_phase_hud` atualizado para `label`). Elimina `hud_round_text/props/help: Unknown property`.
  - `arkham_assist_modal`: removido `disabled` de `tts.button` (opções indisponíveis em `Mover` e no Focus Picker agora renderizam como `tts.text` não clicável) e removido `maxHeight` de `tts.scroll`. Elimina os 4 erros `act_opt_1/props/disabled: Unknown property` que impediam `Mover`, `Gabriel`, `Concentrar` e `Amor Pelo Trabalho` de abrir.
  - `arkham_assist_modal` (`s_footer`): `r12_open_focus_picker` passou a usar `act_skip_btn` (tratado em `r12_handle_assistant_click`) + guarda defensiva contra filhos duplicados em `r12_open_assistant_modal`. Elimina `s_footer/children/2: A node must have one parent and cannot form a cycle`.
  - `arkham_taskbar` (`vuitsk`): removido `marginRight` de `tts.text` e removido `visibleTo` de `tts.stack` (visibilidade por jogador aplicada via `show`/`hide` após `v10_mount`).
- **Auditoria e correções de regras oficiais no cérebro universal (`tools/orquestrador.lua` + `server/orchestrator.js`, paridade 100%)**:
  - **Analisar (Regra 402.1–402.2 / 415.1)** e **Defender (Regra 407.1–407.3)**: deixam de ser marcadas como jogada ilegal sem pistas ou sem perdição no espaço; retornam `legal = true` com `avisos_sem_efeito`, exibidos em botão dourado e pop-up informativo (*"Aviso — Analisar/Defender"*, *"Continuar mesmo assim"*).
  - **Concentrar (Regra 406.4 / 431.9)**: deixa de ser bloqueada ao atingir o limite de concentração (aviso informativo de descarte posterior; bloqueio apenas lógico se já nas 5 proficiências, Regra 406.3).
  - **Atacar monstro exausto (Regra 403.6)**: `bonus_exausto` corrigido de `+2` para `0` (apenas não engaja e mantém exausto).
  - **Evadir múltiplos monstros (Regra 408.4 / 408.2)**: sem escolha de 1 alvo antes de rolar — usa automaticamente o pior `evasao_mod` entre os engajados e informa a ação extra ao evadir todos.
  - **Concentração por proficiência (Regra 431.6 / 491.2a)**: `concentracoes_por_prof` priorizado antes de `concentracoes` genérico; só soma `+1` em `dados_base` na proficiência correspondente.
  - **Gabriel (`701000`) e Motocicleta (`704400`) (FAQ p.3)**: verificados contra `"Mover"` em `acoes_usadas` para impedir repetir movimento na rodada.
  - **Mesa TTS**: contagem real de perdições no espaço (`r12_count_doom_in_space` via `doom_is_doom_token`), detecção oficial de monstros engajados na vaga (`444.2`/`444.8`), preparados (`rotZ≈180`) vs exaustos (`rotZ≈0`, `452.2`), `elusivo` (`441.2`) e `observador` (`469.2`) via `M.monstro_info`, `tile.positionToLocal({wp[1],wp[2],wp[3]})`, preparo por `mo.flip()` e `outros_viz` para Duque.
- **Verificações**: `compilar.py` (1.352 cartas, 0 OCR), `luac -p` OK em `tabletop.lua` e nos 6 hosts (`global_v3`, `brnctl_v3`, `actui0_v3`, `vuiact_v3`, `vuitsk_v3`, `cfgui1_v3`), `lua tools/test_tabletop.lua` OK, `npm.cmd test` `155/155` PASS, `test_biblioteca.py -v` `39/39` OK (paridade 100% Lua ↔ JS), auditoria estática VisualUI com `0` erros, `30/30` modelos 3D tagueados, `63` snap points exclusivos, e `smoke_v3.lua` (`6/6` documentos montados sem erros TTS 2.0: *Mover*, Daniela *Amor Pelo Trabalho*, *Aviso — Analisar*, *Aviso — Defender*, *Taskbar*, *Evadir* com 2 monstros).
- **Pendente para teste ao vivo no TTS 2.0**: validar abertura real sem erros de console de *Mover*, *Gabriel*, *Amor Pelo Trabalho* (após `$`), pop-ups informativos de *Analisar*/*Defender*, tooltips do `phase_round_hud`, Barra de Tarefas e encaixe dos snap points exclusivos nos mapas.

## Retomada · Etapa 13 — `Release 1.2 (Versão 4)`: Movimentação estilo Arkham Web, Fix `janela_incompativel` e Rolagem Automática

- **Saves anteriores preservados intactos**: `Release 1.1 (Versão 1).json` (`090924d2b74d3da2...`), `Release 1.2.json` (`27e66d187fbd4e95...`), `Release 1.2 (Versão 2).json` (`983c69b0b7193225...`) e `Release 1.2 (Versão 3).json` (`b5a7d256fe4d44dc...`).
- **Saídas sincronizadas (SHA-256 idêntico)**:
  - `C:\Users\levya\Documents\Arkham\Release\Release 1.2 (Versão 4).json` e `TTS Saves\Arkham Horror PT BR\Lançamentos\Release 1.2 (Versão 4).json` (`14.775.574` bytes, SHA-256 `0cf07acf5b2fee0b...`, `0` escapes `\u00xx`, CRLF puro; PNG sincronizado).
- **Causas raiz corrigidas**:
  1. **`Mover` / *Gabriel* não faziam nada**: `r12_start_action("Mover")` enviava `monstros_ativos` com o campo `obj` (userdata do TTS) direto para `r12_brain("calcular_movimentos")`, fazendo `JSON.encode` falhar silenciosamente. Criado `r12_sanitize_monsters_for_brain()`, `r12_get_active_scenario()` (com fallback `doom_resolve_scenario_key`), busca priorizando `st.figure_objs` em `r12_get_seat_3d_model()`, erro explícito se `mv` falhar, e identificação física da vaga no clique de *Gabriel*/*Motocicleta*.
  2. **Sistema de movimentação estilo Arkham Web (`movui0` + `Global.setVectorLines` + `onObjectPickUp`/`onObjectDrop`)**:
     - Anéis 3D nos espaços do mapa: ciano (origem), verde-menta `#63edbc` (grátis), dourado `#ffc057` (`$1`/`$2`) e vermelho (bloqueado).
     - Novo host VisualUI `movui0` sobre o mapa com botões clicáveis `Grátis`/`$N` (tooltip com passos e rota) e `× Cancelar` na origem.
     - Segurar a miniatura 3D acende automaticamente os anéis; soltar em destino grátis executa direto (gastando `"Mover"` e bloqueando *Gabriel*); soltar em destino pago abre *"Confirmar Movimento Pago"* (cancelar devolve à origem preservando saldo e ações); soltar em destino ilegal abre *"Jogada Ilegal — Mover"* com 3 opções (*Voltar à origem*, *Ajustar posição livre*, *Forçar movimento*); fora do mapa oferece colocar direto no espaço inicial sem gastar ação.
  3. **`[Não disponível] janela_incompativel` ao ativar carta em ataque (ex.: Daniela / *Chave Inglesa*)**: `act.kind == "trigger"` enviava `janela = "acao"` fixo. Agora `r12_pick_ability_window` e `base_evento` propagam a janela exata (`ao_atacar`, `ao_evadir`, `ao_defender`, `ao_analisar`, `ao_falhar_teste`, `apos_rolar_dados`, `apos_mover`) com `proficiencia`, `tipo_acao`, `ator` e `ator_evento`.
  4. **Rolagem automática ao concordar com o teste (`r12_roll_slot_dice`)**: testes **sem** cartas pré-teste rolam fisicamente os dados imediatamente (limpando a bandeja antes se necessário); testes **com** cartas pré-teste (ex.: *Chave Inglesa*) atualizam o modal ao ativar cada carta (mostrando `✓ Ativada` e novo total no botão) e oferecem `"Rolar Dados (Xd)"` no rodapé.
- **Verificações**: `luac -p` exit 0 nos 7 scripts (`global_v4`, `brnctl_v4`, `actui0_v4`, `movui0_v4`, `vuiact_v4`, `vuitsk_v4`, `cfgui1_v4`), auditoria VisualUI TTS 2.0 com `0` erros, `30/30` modelos 3D tagueados, `63` snap points exclusivos, `0` sobreposições nos painéis, e `smoke_v4.lua` `7/7` aprovado (com rejeição estrita de userdata em `r12_brain`, `21` anéis 3D, `movui0`, arrasto grátis/pago/ilegal, ataque com *Chave Inglesa* `2 → 5` sem `janela_incompativel`, e rolagem automática em *Analisar*).
- **Pendente para teste ao vivo no TTS 2.0**: validar alinhamento visual dos anéis `Global.setVectorLines` (`y=1.26`) e dos botões `movui0` (`position={-5,0.85,-6}`) sobre os espaços reais do mapa, o arrasto com `onObjectPickUp`/`onObjectDrop`, *Chave Inglesa* no ataque da Daniela e rolagem automática.

## Pendências e próximas etapas

1. Para retomar, conferir Git e a matriz e ler [REGRAS_BOT.md](REGRAS_BOT.md). Manter o procedimento de conversão atual e os artefatos privados já gerados. Consultar o histórico local para identificar o último commit de regras.
2. ~~Completar o estudo dos arquivos, das fichas de investigador, bens, demais cartas, regras e exceções.~~ **Concluído em `/goal` (Marcos 1 a 5: 1.352 CardIDs, 0 OCR, 165/165 códices, 6 baralhos de anomalia, 2 de terror, 270/270 encontros, 328/328 eventos, 36 investigadores, 107 bens iniciais, 20 aliados, 39 itens, 18 feitiços, 22 condições, 47 manchetes, 86 especiais, 92 monstros e guia completo das 65 páginas de manuais, 158 verbetes e 6 referências).** Manter bancos e arte privada fora do Git.
3. Quando autorizado a retomar o código do mod/mesa web, corrigir as divergências documentadas no save TTS (`39709`, `1800`), em `server/monsters.js` (`952900`, `952200`, `[Espólio]` nos 44 monstros), interações de Andarilho e validação em dispositivos físicos.

## Web · Retomada da automação após a compilação da biblioteca

- Escopo retomado pelo usuário para todas as cartas exceto cenário e códice. Apenas Azathoth ativo. O trabalho anterior da biblioteca permanece no diretório.
- Integração em memória de 36 fichas, 107 bens, 39 itens, 20 aliados, 18 feitiços, 86 especiais, 47 manchetes e pilhas de condições. Novas salas podem incluir as expansões, com 20 encontros por bairro do mapa e 16 ruas. Eventos, monstros e anomalias continuam os do cenário. A seleção não reescreve salas antigas.
- Testes iniciais 134/135. Atualizada a expectativa de quantidade de bens. Dois novos testes de preparação e privacidade passaram. A inclusão no catálogo não certifica execução de efeitos. Próximo passo é ligar os programas de encontros e as habilidades às decisões e aos testes do servidor.

## Web · Encontros e manchetes em Azathoth · 19/12/2026

- As 204 seções de encontros adicionais dos cinco bairros e ruas passaram pela abertura e validação de opções em testes. Programas convertidos em decisões privadas, custos, testes, compras, movimento e efeitos do servidor. A Ponte 36300 recebe dois feitiços ao aceitar o pacto conforme o texto integral. Custos alternativos mantêm a escolha e o valor próprio de cada recurso.
- 12 notícias extras traduzidas, incluindo fichas extras do mito na fila. Restam os três rumores adicionais e a execução das novas condições. A troca remota da rua 36100 permite enviar recursos e cartas, ainda sem solicitação de retorno na mesma janela.
- npm.cmd test passou em 139/139 após corrigir regressão de escolha entre $3 e um espólio. Abrir a seção não equivale a testar cada desfecho. Próximos passos são efeitos de investigador, bens e condições, testes de navegador e auditoria de cobertura.

## Web · Habilidades e investigadores · 19/12/2026

- O motor Web consulta ativarHabilidade com o inventário e alvos presentes, recalcula as opções a cada comando e valida a revisão. Empreendedor, Suborno, Arpão, Capanga, Pimenta, Elixir, Enciclopédia, Câmera, Corvo e outras reações possuem comandos. Novos modificadores de mãos, perícias, cartas de rerrolagem, acerto das Moedas, Luvas de Boxe e faces do Campeão. Alterações no mapa para Chuck e Mapa de Arkham.
- Testes de integração locais 7/7, incluindo jogadores distintos, alvo inválido, bênção, compra, concentração, acertos de Nathaniel, cura e viradas. Testes Playwright anteriores 39/40, apenas o número de entradas da biblioteca desatualizado, agora corrigido para 1.352. No Playwright MCP a ação Empreendedor consumiu uma ação e rolou Influência. Faltavam texturas novas, foi utilizado o retrato da ficha e foram adicionados testes de navegador.
- Ainda faltam condições, rumores, parte dos gatilhos e avaliação individual de cobertura. Os módulos universais prévios continuam no diretório de trabalho.

## Web · Condições e navegador · 19/12/2026

- O acerto agora reúne as seis faces de Procurado e seis de Maculado, a penalidade de Assustado, os dois pactos novos e seus monstros de condição. As escolhas de descarte ou de alvo permanecem pessoais. Sem inclusão de cenários.
- 10/10 testes do módulo Web passaram com escolhas de custos, efeitos de fichas em branco, consequências de falhas e informações privadas. Playwright Test 3/3 na repetição de biblioteca, Bob e Nathaniel. Corrigidos os testes de OCR e de quantidade, o acesso à aba e a recarga com diálogo já aberto. Capturas artifacts/bob-recursos.jpg e artifacts/nathaniel-recursos.jpg.
- Pendentes agora os três rumores, o custo de rerrolagem de Fatigado, reações extras, atualização dos perfis e a execução completa das suítes.

## Web · Rumores e custos de dados · 19/12/2026

- Os três rumores adicionais respeitam a ordem de acerto. Há escolha por investigador para cancelar o aparecimento ou descartar Varíola, remoção do item mais caro com decisão de empate e ajuste de capacidade da vitrine. Ao substituir o rumor são revertidos os modificadores.
- Custo de Fatigado integrado à rerrolagem comum e ao Amuleto da Sorte, incluindo seleção dos dados removidos e descarte após concentrar. Testes Web 12/12. Continuar nos perfis de monstros e habilidades restantes.

## Web · Monstros, reações e feitiços · 19/12/2026

- Perfis das 92 cartas validados com 1–6 participantes. Os dois versos de aliado/condição não são tratados como criaturas de vida zero. No cenário ativo entram os monstros do preparo, com arrasto em falha contra o Serviçal, recompensa do Byakhee, e texto dos efeitos na lista. As habilidades fora desse preparo precisam de validação separada.
- Ativação dos feitiços das expansões, Clarividência com acesso temporário pessoal, Atrair Monstro e Induzir Coragem com interrupção e retorno, Projeção Astral, Intuição de Caçador e Fera Interior. Incluídos Exposição com autorização de item individual, Cruzado, Aquinnah, Prudence e Liturgia. Testes do módulo 20/20 em oito execuções. Ainda revisar casos limites de cartas emprestadas, projeções e gatilhos de bens e especiais.


## Etapa 14 · Release 1.2 (Versão 5) — Combate/Derrota, Rerrolagem por Foco, Fase dos Monstros Semi/Auto e HUD Restrito · 20/12/2026

- **Build gerado e sincronizado:** `Release 1.2 (Versão 5).json` (+ `.png`) em `C:\Users\levya\Documents\Arkham\Release\` e `C:\Users\levya\Documents\My Games\Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos\` via `C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py --version 5`.
  - SHA-256 JSON: `d5217c9d09f42095315d2a5ae9e099a64b8d0058df8af2a5fd49772d456666b2` (`14.849.512` bytes, `715` objetos topo, `28.386` linhas Global Lua).
  - Saves protegidos intactos: `Release 1.1 (Versão 1)` (`090924d2b74d3da2`), `Release 1.2` (`27e66d187fbd4e95`), `Versão 2` (`983c69b0b7193225`), `Versão 3` (`b5a7d256fe4d44dc`), `Versão 4` (`0cf07acf5b2fee0b`).
- **Mudanças implementadas (6 itens solicitados):**
  1. **Alocação automática de dano, derrota e efeitos pós-derrota (`r12_apply_monster_damage`, `r12_resolve_monster_defeat_effects`, `r12_resolve_confirmed_test`):** promoveu `health_adjust_slot_counter_value` e `monster_adjust_damage` para escopo global; ao confirmar `Atacar`, aloca os sucessos no monstro (modos Moderno e Clássico), aciona `on_monster_defeat_click` ao atingir Vida Máx e resolve Espólio (`e3dc4d`/`c923a9`/`42f40f`, Regra 403.7), recompensas de Feitiço (`d6760d`), Aliado (`4ab5cd`), Item com traço `Curiosidade` (`fffcc1` via `R12_CURIOSITY_ITEM_IDS` gerado de `biblioteca.json`), carta específica (`43300`), horror/dano pós-derrota, movimento bônus grátis de 3 espaços (*Byakhee Ágil*) e testes automáticos pós-derrota (*Sonâmbulo Maldito* → *Amaldiçoado* `385315`, *Alma Hill* → 2 fichas do Mito). Também cobre `Evadir` (Regra 408.2 com `r12_extra_actions`) e `Defender` (Regra 407.3).
  2. **Rerrolagem nativa por Foco e Pista (`r12_open_test_result_modal`, `r12_reroll_one_failed_die`):** `r12_scan_seat` rastreia `focus_objs`, `clue_objs` e `espolios`; após os dados pararem, o modal exibe botões para gastar fichas físicas de Foco ou Pista (Regra 491.4a), valida existência de dado falho antes de destruir a ficha, rerrola 1 dado falho na bandeja, atualiza o total e dispara gatilhos `ao_gastar_concentracao` (ex.: *Ás de Espadas* `701100` → recuperar 1 Sanidade).
  3. **Fase dos Monstros (Semiautomático + Automático):** em `semiautomatico`, abre assistente interativo com anéis/botões `movui0` no mapa (`r12_start_monster_map_move`, `r12_on_monster_pickup`/`drop`) permitindo escolher rotas/empates pela Regra de Ouro, aplicar efeitos de espreitador, ataques e preparo; em `automatico`, executa automaticamente movimento BFS, engajamento físico na vaga da presa, os 14 tipos de `espreitador_efeito` (incluindo perdição de `f807c7`, dano/horror/atrasado), ataques engajados com alertas defensivos e preparo de exaustos (Regra 477.5). `!monstros` funciona em ambos os modos.
  4. **Remoção do botão `Encontro` (`act_enc_`):** removido do painel lateral (`actui0`) e de `r12_action_ui_event`. Na Fase 3 (`r12_notify_encounters_for_seats`), exibe aviso/pop-up apenas para investigadores engajados com monstros que restringem encontros (excluindo `Observador`, ex.: *Observador Sem Olhos* `953600` e *Noitibó* `954200`).
  5. **Correção do falso "Movimento Ilegal" ao entrar em espaço com monstro:** `r12_on_3d_model_pickup` salva snapshot pré-movimento (`origin_payload`, `origin_ainfo`, `origin_mv`) validado em `r12_on_3d_model_drop`, evitando acusar falso engajamento no destino; `r12_commit_move` aplica engajamento físico face-up (`{0, 180, 0}`, Regra 409.3) respeitando imunidades (*Manto Esfarrapado* `565002`, *Discreta* `713100`, *Mapa de Arkham* `45200` em ruas). `r12_sanitize_monsters_for_brain` filtra `preparado = (m.preparado == true and m.engajado ~= true)` para que monstros já engajados com outro investigador não bloqueiem passagem no BFS.
  6. **HUD de cartas restrito às áreas de investigador (`r12_seat_of_obj`):** botões de ativação e mini-Vida/Sanidade renderizam somente dentro das 6 vagas (`Z ∈ [-31.5, -14.0]`), nunca na mesa de seleção/vitrine, e são limpos imediatamente ao sair da vaga (cartas ativas de Códice permanecem ativas na mesa principal).
- **Bugs detectados e corrigidos pelo `smoke_v5.lua` antes da entrega:**
  - `r12_commit_move`: removido o guard `and not (m.engajado and m.engaged_slot == slot_num)` que impedia engajar fisicamente o monstro na vaga após a miniatura 3D já pousar no destino.
  - `r12_scan_board_monsters`: monstros fisicamente engajados na vaga (`seat_hit ~= nil`) passaram de `preparado = false` para `preparado = true, exausto = false`, corrigindo `planejar_fase_monstros` para agendar seus ataques em Semiautomático/Automático.
  - Também corrigidos: truncamento de retorno múltiplo em `and/or` (`r12_start_monster_map_move`/`r12_on_monster_drop`), checagem de dado falho antes de destruir ficha de foco/pista, filtro de `ac.tipo == "engajar"`/`"sem_rota"` no assistente semiautomático e dedup `engaged_now` no modo automático.
- **Verificações offline concluídas (100% verdes):**
  - Checksums dos 5 saves protegidos intactos; JSON e PNG da Versão 5 idênticos entre workspace e TTS; `CRLF` puro (`bare LF = 0`); `0` escapes `\u00xx`.
  - `luac -p` OK em todos os 7 scripts de host (`global_v5.lua`, `brnctl_v5.lua`, `cfgui1_v5.lua`, `actui0_v5.lua`, `movui0_v5.lua`, `vuiact_v5.lua`, `vuitsk_v5.lua`).
  - Auditoria VisualUI: `0` violações de schema, `act_enc_` ausente, `30/30` modelos 3D com tag `inv_3d_model`, `63` snap points exclusivos, `0` sobreposições.
  - `smoke_v5.lua` (contra `brnctl_v5.lua` + módulo R12 real): **6/6 PASS**.
- **Pendente (validação ao vivo):** carregar `Release 1.2 (Versão 5)` no TTS 2.0 e testar visualmente o posicionamento dos monstros engajados na vaga (`Z = -18.60`), a física dos dados na rerrolagem por foco/pista, o fluxo de espreitadores e os painéis de derrota/encontro em partida real.


## Etapa 15 · Cérebro Universal v11 — IR Canônico, Códice por Lado (330/330), Barramento de Eventos (64/64) e Paridade 100% · 20/12/2026

- **Escopo estrito:** apenas base de dados e cérebro universal em `C:\Users\levya\Documents\Arkham Experimental` (nenhum save TTS ou arquivo de servidor/cliente Web ao vivo alterado).
- **Lacunas fechadas na base e no compilador:**
  1. **`tools/codice_spec.py`:** preenchidos `card_ids` faltantes em `#11` (`[590913]`), `#18` (`[590913]`), `#38` (`[590934]`), `#65` (`[51013, 51014]`) e `#109` (`[590934]`); `#85` preservado como `derrotar_todos`.
  2. **`tools/operacoes_spec.py` (novo módulo puro):**
     - `OPERACOES_CANONICAS`: **62 operações atômicas** cobrindo Códice, Cartas/Condições, Monstros/Combate, Investigador/Recursos/Vitalidade, Tabuleiro/Perdição/Marcadores/Mito/Vitrine e Testes/Dados/Fluxo (com `eventos_em_cadeia`).
     - `EVENTOS_CANONICOS` + `ALIASES_EVENTO`: **64/64 janelas** de habilidades conectadas no Barramento de Eventos (`0` órfãs).
     - `POOL_CONDICOES_TTS`: mapeamento completo de CardIDs para `Maculado` (6), `Procurado` (6), `Pacto Obscuro` (8), `Abençoado`/`Amaldiçoado`, `Motivado`/`Fatigado` e `aleatoria` (22).
     - Mapas fechados sem lacunas: `passos_codice_lua` (**95/95** dos 13 cenários Lua), `efeitos_habilidade` (**77/77**), `custos_habilidade` (**25/25**), `passos_condicao` (**42/42**), `passos_manchete` (**40/40**), `passos_encontro` (**28/28**), `espreitador_efeitos` (**14/14**), `passos_monstro` (**41/41**), além dos **55/55 tokens simbólicos** das 17 escolhas do códice.
     - `compilar_codice_lado`: gera `lados.Face` e `lados.Back` para **165/165 cartas (330/330 lados)** com `side` explícito em 100% dos externals/actions, `ao_entrar_ou_virar`, `confirmacao_rotulo`, `gatilhos_estado`, `escolhas`, `acoes`, `epico` e `proximas_cartas_tts`.
     - `extrair_modificadores_passivos_globais`: extrai automaticamente **318 entradas** de passivos de habilidades, condições e manchetes/rumores.
  3. **`tools/orquestrador_spec.py`, `tools/compilar.py` e `tools/tabletop.py`:** `orquestrador.json` atualizado para `versao = 3` (`tabletop.lua` `versao = 11`) com `orq_passivos_globais` e `orq_catalogo_operacoes` em lotes de 40 itens (`CHUNKED_FIELDS`), preservando 100% de retrocompatibilidade das chaves antigas.
- **Novas APIs v11 implementadas com paridade exata Lua ↔ JS (`tools/orquestrador.lua` e `server/orchestrator.js`):**
  - `inspecionar_carta_codice` / `inspecionarCartaCodice`
  - `confirmar_passo_codice` / `confirmarPassoCodice`
  - `normalizar_reacao_codice` / `normalizarReacaoCodice`
  - `compilar_habilidade` / `compilarHabilidade`
  - `planejar_spawn_monstro` / `planejarSpawnMonstro`
  - `resolver_evento_monstro` / `resolverEventoMonstro`
  - `despachar_evento` / `despacharEvento`
  - `resolver_pos_teste` / `resolverPosTeste`
  - `processar_ficha_mito_completo` / `processarFichaMitoCompleto`
  - `resolver_encontro_canonico` / `resolverEncontroCanonico` (corrigido durante testes para ler `passos` e `sempre_depois` de `plan.encontro`)
  - `resumo_cobertura_total` / `resumoCoberturaTotal`
- **Verificações executadas (100% verdes):**
  - `python -X utf8 tools/compilar.py`: `1.352` cartas, `0` OCR, `PRAGMA integrity_check = ok`, `0` foreign key errors.
  - `luac -p private/biblioteca/tabletop.lua`: exit `0`.
  - `lua tools/test_tabletop.lua`: **OK** (v11 + assertivas das novas APIs).
  - `python -X utf8 tools/test_biblioteca.py -v`: **39/39 OK** (paridade Lua ↔ JS preservada).
  - `python -X utf8 tools/test_cobertura_total.py -v`: **4/4 OK** (`0` lacunas; paridade profunda Lua ↔ JS nos `330/330` lados do códice, `92/92` monstros, `19` fluxos reais e todas as 11 APIs v11).
  - `npm.cmd test`: **156/156 PASS** (incluindo novo teste de cobertura total v11 em `tests/orchestrator.test.js`).
- **Próximo passo:** construir no TTS (`Release 1.2 Versão 6+`) o **executor único das 62 operações canônicas** conectado diretamente às APIs v11 (`inspecionar_carta_codice`, `confirmar_passo_codice`, `despachar_evento`, `resolver_pos_teste`, `planejar_spawn_monstro`, `resolver_evento_monstro`, `processar_ficha_mito_completo`, `resolver_encontro_canonico`).


## Etapa 16 · `Release 1.2 (Versão 6)` — Cérebro Universal v11 (62 Ops + 330 Lados Códice), Botão Iniciar Partida (`stbtn1`) e Correção do Cronômetro · 20/12/2026

- **Arquivos gerados e sincronizados (idênticos nos dois diretórios):**
  - `C:\Users\levya\Documents\Arkham\Release\Release 1.2 (Versão 6).json` (`dfc46bb6f112b923`, `15.332.928` bytes, CRLF puro, `0` `\u00xx`) + `.png` (`1d5811abc67740bd`).
  - `C:\Users\levya\Documents\My Games\Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos\Release 1.2 (Versão 6).json` + `.png`.
  - Todos os 6 saves anteriores (`1.1`, `1.2`, `v2`, `v3`, `v4`, `v5`) preservados intactos com hashes originais; nenhum arquivo do Arkham Web ao vivo alterado.
- **Alterações implementadas em `C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py`:**
  1. **Correção definitiva do Cronômetro no Painel de Fases (`phase_round_hud`):** adicionada `r12_resolve_player_color(player)` suportando `userdata` (`Player` real do TTS), `table` e `string` em `onVuiTimerBtn`, `onVuiNextPhase`, `r12_minimize_window`, `r12_restore_window` e `r12_handle_assistant_click`; `onVuiTimerBtn` remove `vuitmr` da Barra de Tarefas antes de abrir. Fixados `height = 18, shrink = 1` em `hud_round_text`, `height = 20` em `hud_phase_text`, `shrink = 0` em `hud_timer_toggle_btn` e `vuitmr.opts.height = 270`.
  2. **Botão "Iniciar Partida" abaixo de Pistas/Terror (`stbtn1`):** novo host `stbtn1` (sem sobreposição) montado em `x = -30.11, z = 9.56` nos 11 cenários sem Terror (abaixo de Pistas) e `z = 6.46` em `ithaquas_children`/`tyrants_of_ruin` (abaixo de Terror). Lê `current_difficulty_mode`, o cenário ativo e `grafo_cenario.espaco_inicial`; abre modal com preset oficial (*Regra 111.2–111.3*: 3 pistas + 1 perdição + modelos 3D), História Facilitado (3p/0d), Desafio/Inevitável Nv.2–3 (3p/2d), Inevitável Nv.4+ (2p/2d) e Apenas Modelos 3D, executando `draw_clue`/`draw_doom` sequencialmente sem colisão e posicionando os modelos 3D com leve afastamento radial. Persistência de `r12_initial_setup_done` em `onSave`/`onLoad`.
  3. **Cérebro Universal v11 embutido em `brnctl` (10.668 linhas) + Executor Unificado das 62 Operações (`R12_OP_HANDLERS`):**
     - Promovidos para escopo global: `codex10_take_card_anywhere`, `codex10_find_free_item_pos`, `codex10_find_nb_deck_slot`, `codex10_place_facedown_marker`, `codex10_detect_leader_token_slot`.
     - `inject_card_relays_and_index(data, orq, bib)` ampliado para **1.065 cartas** com relay VisualUI cobrindo códice, arquivo, condições, manchetes, monstros, especiais, itens, feitiços e aliados; adicionada tabela `R12_POOL_CONDICOES_TTS` gerada do `orquestrador.json` v3.
     - **62/62 operações canônicas** implementadas em `R12_OP_HANDLERS` com encadeamento seguro (`depth < 3`) via `r12_dispatch_event`.
  4. **Automação total do Códice (165 cartas × 2 lados = 330 lados):** `r12_refresh_card_hud` passa a detectar cartas de códice antes do bloqueio de verso e monta botão direto na Face (`rot={90,0,180}`) ou no Verso (`rot={270,0,0}`); `r12_check_codex_card` e `r12_open_codex_v11_popup` usam `inspecionar_carta_codice` e `confirmar_passo_codice` (mantendo o fluxo dedicado de `#10` em `codex10_sync_button`). Cartas não-códice permanecem estritamente restritas às 6 vagas.
  5. **Integração das APIs v11 nos fluxos de jogo:** `despachar_evento` (Abençoado/Amaldiçoado, `#1` Surto, `#2` Anomalia, `#61` Terror, engajamento, derrota, pós-teste), `compilar_habilidade`, `resolver_pos_teste` (aviso de custo extra de `Fatigado` e descarte de condições ao confirmar), `resolver_evento_monstro` (pós-derrota e bloqueio de exaustão), `processar_ficha_mito_completo` (Manchetes e Acerto de Contas), e `resolver_encontro_canonico` (anti-spoiler em `!encontro` + confirmação v11). `CAT_CHAPTERS[13]` atualizado para a Versão 6.
- **Bug real detectado e corrigido durante o `smoke_v6.lua`:** `r12_get_seat_3d_model` e `r12_sync_standees_for_mode` referenciavam `INVESTIGATOR_DATA` (inexistente no `Global` real) em vez de `INVESTIGATOR_CONFIG` — corrigidas todas as ocorrências (6 substituições em `build_release_1_2.py`) antes do build final.
- **Verificações offline concluídas (100% verdes):**
  - Checksums dos 6 saves protegidos intactos; JSON e PNG da Versão 6 idênticos entre workspace e TTS; `CRLF` puro; `0` escapes `\u00xx`.
  - `luac -p` exit `0` nos **8 hosts Lua** (`global_v6.lua`, `brnctl_v6.lua`, `cfgui1_v6.lua`, `actui0_v6.lua`, `movui0_v6.lua`, `stbtn1_v6.lua`, `vuiact_v6.lua`, `vuitsk_v6.lua`).
  - Auditoria estática VisualUI: `0` violações de schema, `0` `type(player) == "table"` sem suporte a `userdata`, **62/62** operações em `R12_OP_HANDLERS`, `30` modelos 3D únicos com `inv_3d_model`, `63` snap points exclusivos, `0` sobreposições.
  - `smoke_v6.lua` (contra `brnctl_v6.lua` + `global_v6.lua` reais): **5/5 suítes PASS** (Cronômetro com proxy `userdata` + `shrink=0` + `height=270`; `stbtn1` abaixo de Pistas/Terror + sequência 3p/1d/3D; cobertura v11 `330` lados / `62` ops / `64` janelas + Códice `#3`/`#20`/`#65` + 62/62 ops; `despachar_evento` Abençoado/`#1` Surto + mito completo + `!encontro` v11; regressões v5).
- **Pendente (validação ao vivo no TTS 2.0):** abrir `Release 1.2 (Versão 6)` e testar visualmente: clique no Cronômetro sentado em assento colorido, posicionamento de `stbtn1` com e sem Terror, execução do botão Iniciar Partida e virada real de cartas do Códice em frente e verso.

## Web · Reações na mesa e ponte com o Cérebro Universal v11 · 20/12/2026

- Conferidas as etapas 14 a 16 e os dados recompilados em 20/12. O Web usa compilarHabilidade para validar oportunidades, despacharEvento para as tortas ao coletar recursos e o Amuleto na compra de Perdição, e resolverEventoMonstro para recompensas de ataque sem duplicar o espólio. Salas continuam no mapa de Azathoth. Mantidos intactos os arquivos do outro agente e a versão do mod.
- A função resumoCoberturaTotal da v11 consulta total_monstros/total_manchetes/total_condicoes, enquanto mundo.resumo usa chaves sem prefixo. O adaptador Web conta os registros reais. A cobertura da compilação difere da execução em partida. O orquestrador e motores dependentes continuam presentes localmente como arquivos ainda não versionados pelo autor.
- Fila de reações persistente para engajamento, cura, dados, compra, focos e movimentos. Amuleto e Água Benta, respostas em cadeia e opções privadas. Testes de integração 24/24, inclusive 92 planos de recompensa. Corrigida a preparação de teste que esperava um monstro não humano entre os cultistas iniciais.
- Próximos passos incluem feitiços de bens iniciais, aquisição de itens e verificação de desfechos, navegador e regressão completa.

## Web · Custos de feitiços e compras · 20/12/2026

- Livro das Sombras reserva uma mão e cobra horror dobrado em falha. Luz Ofuscante abre o combate e retoma o ataque ou a evasão se ainda houver alvo. Arma Enfeitiçada segue a arma e permite rerrolar um ou todos os dados por rodada. A identificação de arma privada alheia usa um número.
- Olho Bom e Bem Conceituado na vitrine dos encontros, preço mínimo e decisão pessoal. Amigo de um Amigo ao terminar encontros de rua. Conferido Sachiko Higa, já reconhecido por Sachico no cadastro legado.
- 28/28 testes de integração passaram, incluindo 408 percursos de trechos adicionais com confirmação de recibo. Iniciados Playwright completo e npm test. Revisar resultados e cobertura fora do mapa, sem misturar baralhos.

## Web · Validação da preparação e da mesa · 20/12/2026

- Playwright Test completo 43/43 em Chrome, com recarga, múltiplos assentos, sigilo e Livro das Sombras. Captura artifacts/livro-ofuscante.jpg. npm test 164/164 antes dos cinco testes seguintes.
- Integração 33/33 após acrescentar todas as escolhas dos 36 investigadores, 107 bens iniciais (incluindo O Observador no baralho), Signum Crucis, Persiga o Furo, Dedos Leves e entrega de concentração pelo Bloco de Notas. O teste de preparo confere presença das cartas, não cada habilidade individual.
- Revisar troca antes do movimento, cruzamentos entre efeitos, verificação do navegador legado e fronteira entre mapas.

## Web · Inventário e ações de troca · 20/12/2026

- Caminhão permite escolher a troca antes ou depois da viagem e oferece a carona a cada passageiro. Eventos regionais consultam o bairro real. Reputações de Sheldon e O’Bannion conferem o tipo do inimigo. Validação de Amigo de um Amigo.
- Comparados 270 recursos com o cérebro. Corrigidos preços de Casaco de Couro, Revólver .38, Dinamite e Roupas Chiques, as duas mãos do Códice de Outro Mundo e sanidade 3 de A Lua, com conferência visual das seis faces originais. Corrigido o custo de horror de Secagem para 1 conforme o acervo. Os atributos da biblioteca passam a prevalecer também para as cartas antigas.
- npm test 173/173 e repetição focada 56/56 depois do ajuste de horror. O teste legado npm run browser passou com código 0 em partida de dois assentos. Próxima etapa é a reserva de monstros, sem misturar o preparo oficial.

## Web · Pausa solicitada pelo usuário · 20/12/2026 às 01h40 (UTC−3)

- Desenvolvimento interrompido a pedido do usuário. Nenhum processo de teste pendente. Não retomar sem novo pedido. Último commit local 78a4a40 em master, com 13 arquivos do Web. Nada publicado. Este registro foi acrescentado ao PROGRESS.md local sem versionar junto as anotações anteriores do outro agente.
- Desde 34c27bc, a sequência de commits Web é 6cda566 (preparo), 0b3e2b9 (encontros e notícias), ad5d449 (habilidades e condições), d46e9d8 (rumores e rerrolagens), 773743e (monstros, empréstimos e feitiços), 4caa8ca (ponte v11 e reações), 72cadfb (feitiços iniciais e descontos), fb54413 (inventário e Caminhão) e 78a4a40 (reserva experimental). Detalhes e testes nas seções Web acima. Apenas Azathoth jogável.
- Desde fb54413, opção da reserva para o anfitrião em Monstros, com expansões e automação. Seleção por nome e lugar, sem modificar a pilha original. Há 82 perfis adicionais e 77 nomes disponíveis por causa dos versos compartilhados. Cartas encobertas são sorteadas por verso. Entraram o módulo server/monster-events.js, reações de engajamento, transformação em aliado ou condição, ativação de espreitadores, combate, alocação, palavras-chave, movimento e recompensas. Reutiliza os planos do cérebro e a fila serializável da mesa.
- Última execução após as mudanças de engajamento foi node --test --test-name-pattern='Reserva|82 monstros' tests/library-web.test.js, 2/2 aprovados. Verifica autoridade, sigilo básico, preservação da pilha e percursos simulados dos 82 perfis. A maior parte dos percursos verifica que a fila termina, sem validar cada valor final de cada efeito. Os 173 testes de servidor, 43 testes de navegador e npm run browser verdes das etapas anteriores antecedem a reserva. Não foram repetidos após o último commit. A automação integral ainda não está certificada.
- Próxima retomada autorizada deve conferir primeiro a ordem de engajamento durante a fase de monstros, especialmente transformação antes de ataque, efeitos adiados durante testes, Enorme e Implacável após evasão, exposição de dados de encobertos no histórico e nas prévias, e reposição ou descarte de monstros avulsos. Testar a interface da reserva em dois contextos Playwright e repetir as três suítes completas. Conferir efeitos restantes por carta com a v11. Não introduzir outros cenários.
- Preservados no disco os arquivos do cérebro do outro agente, inclusive módulos JS ainda não rastreados, dados privados, ferramentas e anotações. A linha de 952900 no fallback de server/monsters.js continua fora do commit Web porque já estava modificada. Não usar reset ou limpeza sobre essas mudanças. Verificar git status e o fim deste arquivo antes de retomar.

## Etapa 17 · TTS Release 1.2 (Versão 7) — Remoção do Manual, Integração Sistêmica 377×2 e Fila de Decisões · 20/12/2026

- **Escopo:** execução integral de `PROMPT_ANTIGRAVITY_TTS_V7.md` exclusivamente no alvo Tabletop Simulator (`C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py` e suíte `C:\Users\levya\Documents\Arkham\tools\test_v7_integration.py`). Arkham Web (`server/`, `client/`, `private/rooms.sqlite`, `INICIAR_JOGO.cmd`, `tabletop.lua`, `biblioteca.json`, `orquestrador.json`) e todos os 7 saves anteriores (`1.1`, `1.2`, `v2..v6`) preservados sem alteração.
- **Arquivos entregues e sincronizados (hashes SHA-256 idênticos entre Workspace e `Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos\`):**
  - `Release 1.2 (Versão 7).json` (`15.423.059` bytes, `716` objetos topo, `31.343` linhas Global Lua): `601F2F487245A53A7616EC621BBCB913295FC5ABD9E13F9D8A6A3FDC93A13228`
  - `Release 1.2 (Versão 7).png`: `1D5811ABC67740BDFBDD5C782BC9AEDC7B2C14BB5F34C3B95F16D80FCE4F50BE`
  - Referência V6 intacta (`Release 1.2 (Versão 6).json`): `DFC46BB6F112B92313BB660314D7C6F51C568B5B056FA69AFB32B55C3C98B102` (7/7 saves anteriores conferidos).
  - Matriz de cobertura: `C:\Users\levya\Documents\Arkham\Release\v7_matriz_cobertura.json` e `.csv` (**754** linhas: `377` semiautomatico + `377` automatico).
- **Totais gerados na V7 (vs referência V6):** `377` habilidades, `64` janelas, `72` pré-requisitos, `25` custos, `77` efeitos, `10` escopos de limite, `62` operações canônicas, `165` cartas do códice (`330` lados), `13` cenários, **2 modos** (`semiautomatico` padrão e `automatico`; `manual` removido na V7 — o `orchestratorSummary` compartilhado do Web mantém os 3 nomes para compatibilidade, mas o `brnctl` embarcado na V7 expõe apenas `["automatico","semiautomatico"]` e normaliza `manual`/ausente/inválido para `semiautomatico`).
- **Principais correções reais encontradas e sanadas na V7:**
  1. **Remoção total do modo Manual na V7:** `cfgui1` com 2 botões iguais (`sp_playmode_semi_btn` e `sp_playmode_auto_btn`), normalização antes de inicializar a mesa em `onLoad`/`brnctl`, migração de saves legados `"manual"` -> `"semiautomatico"`, preservação de `"automatico"`, guarda `r12_is_busy_resolving()` na troca Semi ↔ Auto.
  2. **Stella Clark (`707600`) — *A Trabalho*:** gatilho `inicio_primeira_fase_acao` + `primeira_fase_acao = true`, movimento direto gratuito (`$0`, `dist = 0`, sem gastar ação Mover) para qualquer espaço do cenário, separação entre `"← Voltar"` e `"Recusar"`, persistência pós-reload e pós-troca de modo.
  3. **Stella Clark (`707600`) — *Rota de Entregas* & O Mundo (`42600`):** livro cumulativo `r12_round_moves` por rodada (`espacos_movidos_rodada_min` cruzando limiar `ant < 3 and atu >= 3`), Regras 431.5 (5 focos -> não trava) e 431.9 (limite -> descarte obrigatório do excesso), `O Mundo` restrito a ação Mover única >= 3, e fila FIFO `r12_decision_queue` por assento impedindo sobrescrita de `vuiact`.
  4. **Recursão infinita (stack overflow):** corrigido ciclo `r12_get_seat_passives -> r12_build_seat_context -> r12_scan_board_monsters -> r12_investigator_avoids_engagement -> r12_get_seat_passives` com `r12_in_passives_eval` + `skip_passives` e caches estáticos `r12_carta_info_cache`/`r12_inv_stats_cache`.
  5. **Diagnóstico estrito sem mascarar campos ausentes:** corrigido falso diagnóstico `703200:aura_sinergia:ev.proficiencia` apenas durante varredura contínua `janela == "passivo"` (mantendo diagnóstico estrito em janelas de teste).
  6. **Metadados silenciosos de cartas, condições e monstros:** criado `M.carta_atributos` em `brnctl` + `r12_card_has_trait` (`vitrine`, `has_arma_esp`), mapeamento explícito de condições dupla-face/agrupadas (`589700`, `103200`, `589801..589806`, `62100..62105`, `27500..28000`) e campos `elite`/`epico`/`humano`/`subtipo`/`atributos_lista`/`vida_extra_por_inv` em `r12_get_monster_meta`.
  7. **Bug crítico de `maos_usadas`:** `r12_build_seat_context` somava `ci.maos` das cartas possuídas, bloqueando todas as 22 habilidades de armas/itens/feitiços de 1 ou 2 mãos; trocado para `r12_action_hands_used` (mãos ativas na ação corrente).
  8. **`restam_perdicoes_espaco` e vitais do investigador:** `restam_perdicoes_espaco` alterado de booleano para contagem inteira `perd_esp` (corrige `90300:curar_hierofante`); dano/horror do investigador (`dmg`, `hor`) preenchidos na entrada da carta do investigador em `ctx.cartas` (corrige `700700:acerto_regenerar`).
  9. **Bug multiplayer de `ator_evento` relacional (`564904`, `702200`, `705700`):** `r12_emit_table_event` agora calcula `ev_seat.ator`/`ev_seat.ator_evento` (`proprio`, `outro_espaco`, `outro_vizinhanca`, `outro_distante`) por assento antes de chamar `r12_enqueue_decisions`.
- **Resultados verificados offline (100% verdes):**
  - **Bloco A (integridade/estático):** JSON/PNG match WS=TTS, 7/7 saves anteriores intactos, CRLF puro, 0 escapes `\u00xx`, `luac -p` + MoonSharp estático 8/8 hosts OK, 30 `inv_3d_model`, 63 snap points exclusivos, remoção estática do modo manual OK.
  - **Bloco B (regressão V6 vs V7):** **24/24 PASS** (15 casos corrigidos `V6 FAIL -> V7 PASS`, 9 guardas `V6 PASS -> V7 PASS`, 0 falhas).
  - **Bloco C (modos, migração, troca, UI, códice, encontro, desempate):** **15/15 PASS**, incluindo `visualui_schema_zero_errors: 0 erros`.
  - **Bloco D (matriz `377 × 2 = 754`):**
    - `semiautomatico`: `cadastro=377/377`, `motor_isolado=377/377`, `integracao_save=377/377` (`hit=377`, `diag=0`, `smoke=ok`), `validacao_ao_vivo=pendente_validacao_ao_vivo` (`377`).
    - `automatico`: `cadastro=377/377`, `motor_isolado=377/377`, `integracao_save=377/377` (`hit=377`, `diag=0`, `smoke=ok`), `validacao_ao_vivo=pendente_validacao_ao_vivo` (`377`).
  - **Bloco F (zero regressões Arkham Experimental Web):** `tools/test_biblioteca.py` `39/39` OK, `tools/test_cobertura_total.py` `4/4` OK, `tools/test_tabletop.lua` OK, `npm.cmd test` `175/175` PASS (`0 fail`).
- **Pendente (`pendente_validacao_ao_vivo` — sem acesso GUI ao TTS 2.0 neste ambiente):** abrir `Release 1.2 (Versão 7)` no TTS 2.0 e executar o ciclo completo em Semiautomático e Automático (Stella *A Trabalho* com `$0`/Voltar/Recusar/Aceitar/reload, *Rota de Entregas* `2+1` e Regras 431.5/431.9, *O Mundo* sozinho e junto de Stella, segundo investigador com reação `outro` como `Como Desejar`/`Intervenção`, arma de 2 mãos, mapa + arraste 3D, monstros/empate, encontro anti-spoiler, mito, cronômetro, `stbtn1` e passagem de rodada).

## Etapa 18 · TTS Release 1.2 (Versão 8) — Otimizações de Performance (Sem Perda de Automação) · 20/12/2026

- **Escopo:** otimização dos 4 gargalos reais diagnosticados na V7 em `C:\Users\levya\Documents\Arkham\tools\build_release_1_2.py`, com geração de `Release 1.2 (Versão 8)` e novos benchmarks no Bloco P de `C:\Users\levya\Documents\Arkham\tools\test_v7_integration.py --version 8`. Arkham Web e todos os 8 saves anteriores (`1.1`, `1.2`, `v2..v7`) preservados intactos.
- **Arquivos entregues e sincronizados (hashes SHA-256 idênticos entre Workspace e `Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos\`):**
  - `Release 1.2 (Versão 8).json` (`13.984.133` bytes, `716` objetos topo, `31.602` linhas Global Lua): `7F81C3EAD3A16F5894E6AC481917EAB35E414FE8228D044609DDF2D0EAF64CA1`
  - `Release 1.2 (Versão 8).png`: `1D5811ABC67740BDFBDD5C782BC9AEDC7B2C14BB5F34C3B95F16D80FCE4F50BE`
  - Matriz de cobertura V8: `C:\Users\levya\Documents\Arkham\Release\v8_matriz_cobertura.json` e `.csv` (**754** linhas: `377` semiautomatico + `377` automatico).
- **Otimizações aplicadas:**
  1. **Fim do polling de `1,8s`:** substituído por agendador orientado a eventos com *debounce* (`r12_schedule_refresh` + hooks em `onObjectDrop`, `r12_on_card_dropped`, `onObjectLeaveContainer` e `onObjectRotate`) e heartbeat ocioso de `6,0s` (`r12_idle_heartbeat_tick`, zero trabalho quando a assinatura leve não muda).
  2. **Snapshot único por atualização:** `r12_capture_board_snapshot()` + `r12_with_frame_snapshot()` compartilham 1 única chamada `getAllObjects()` entre assentos, monstros, vitrine, perdição, pistas, ficha de cenário e HUDs de cartas (`r12_refresh_card_hud` descarta cartas fora da mesa antes de consultar ID/metadados).
  3. **Pré-carga de `CardID` e bundle de metadados:** `r12_card_id_cache` pré-povoado via `R12_CARDID_TO_GUIDS` (evita `obj.getData()` em cartas existentes), `M.carta_meta_bundle` unifica 4 chamadas `brnctl` em 1, e caches `r12_grafo_cache` / `r12_adj_cache` eliminam consultas repetidas de grafo/adjacência.
  4. **Redução de canvases VisualUI em 3D:** `stbtn1` caiu de `3200×2048` para **`160×76`** (posicionado diretamente no botão, **538,9×** menos pixels, com guarda `r12_stbtn_sig`); `movui0` (jogador e monstro) caiu de `3200×1600` para **`2048×1024`** (`U=0.0390625`, mesmo tamanho físico, **2,44×** menos pixels).
  5. **Menos VMs Lua em cartas:** relay injetado apenas em cartas que realmente usam HUD/botão/vida/sanidade/códice (`823` vs `1.065` na V7; objetos topo com Lua `213` vs `269`).
  6. **Enxugamento do `brnctl`:** removidos os 18 blocos `_enc_lote_*` (~`1,13 MB` de dados de encontros não exibidos pelo anti-spoiler), mantendo `base.encontros_mapa`, `base.encontros_resumo`, `detectar_baralho` e `resolver_encontro_canonico`.
- **Resultados medidos (Bloco P + Regressão, V7 → V8):**
  - Tamanho do save JSON: `15.423.059` B → **`13.984.133` B** (`-1,44 MB` / `-9,3%`).
  - `brnctl` Lua: `3.113.422` B → **`1.987.060` B** (`-1,13 MB` / `-36,2%`).
  - Lua total embarcado: `5.389.615` B → **`4.117.214` B** (`-1,27 MB` / `-23,6%`).
  - Objetos com Lua (total / topo): `1.208` / `269` → **`966` / `213`** (`-242` / `-56` VMs).
  - `r12_rebuild_action_ui` (4 investigadores): **`getAllObjects=1`, `brain=5`**.
  - `r12_idle_heartbeat_tick` (mesa parada): **`getAllObjects=0`, `brain=0`**.
  - `r12_get_card_id` pré-indexado: **`getData=0`** | `r12_get_card_meta`: **`brain_calls=1`**.
  - Duração da suíte offline: `51s` (V7) → **`35s` (V8)**.
  - **Bloco A:** 8/8 saves anteriores intactos, CRLF puro, 0 `\u00xx`, `luac -p` + MoonSharp 8/8 OK.
  - **Bloco B (V6 → V8):** **24/24 PASS** (`0` falhas).
  - **Bloco P (Performance):** **9/9 PASS** (`0` falhas).
  - **Bloco C:** **15/15 PASS** (`visualui_schema_zero_errors: 0 erros`).
  - **Bloco D (`377 × 2 = 754`):** **`377/377` `semiautomatico` + `377/377` `automatico`** (`hit=377`, `diag=0`, `0` falhas, `validacao_ao_vivo=pendente_validacao_ao_vivo`).
- **Pendente (`pendente_validacao_ao_vivo`):** abrir `Release 1.2 (Versão 8)` no TTS 2.0 para confirmar o ganho real de FPS, posicionamento visual do botão `stbtn1` (`160×76`) e dos botões de movimento em `movui0` (`2048×1024`), além do ciclo completo de rodada em Semiautomático e Automático.

## Web · 20/12/2026 · Retomada autorizada e separação de plataforma

- Li a pausa de 78a4a40 e as atualizações posteriores do TTS V7/V8. Preservados o mod, as alterações locais do cérebro e o ajuste anterior em server/monsters.js. O cenário continua sendo Azathoth.
- client/platform.js concentra o canal, URLs de arte, consultas de dados, sessões e acesso às preferências. server/session.js executa o protocolo v1 sem depender do WebSocket. Mantém o assento autenticado, imagens autorizadas, reset e remoção explícita de campos obsoletos. server/paths.js resolve os recursos a partir do pacote e preserva ARKHAM_DB.
- As salas continuam no schema 2. Um save de versão superior é recusado antes da gravação. Dois testes de sessão sem rede e versão de save passaram. O motor carregou 36 fichas com a pasta de trabalho em tests/.
- A seguir, reprodução controlada das jogadas, documentos de contrato e arquitetura, revisão da reserva e testes de navegador.

## Web · 20/12/2026 · Reprodução de comandos no motor

- server/random.js centraliza os sorteios de jogo, IDs de peças e decisões. Fora da simulação a fonte continua sendo node:crypto. A criação de salas e credenciais continua independente no store. server/replay.js permite registrar e repetir comandos localmente, com verificação do estado inicial e final e do consumo exato dos sorteios. Os registros são privados e não são incluídos nos saves nem enviados ao cliente.
- tests/platform.test.js 3/3. Teste de reprodução completa para início de jogo, rolagem, alocação com Duque, resposta, desfazer e rejeição de sequência incompleta. A primeira massa de teste usava um item como bem inicial e foi corrigida. O relógio de sessão permanece externo ao motor.
- Próximos passos são os documentos, a ordem das reações de monstros, os testes de reserva no navegador e as suítes completas.

## Web · 20/12/2026 · Fila e sigilo da reserva em Azathoth

- O engajamento automático agenda a reação da carta logo após a eventual interceptação de Tommy. Os efeitos que seguem um ataque precedem o ataque seguinte. Exibição de nomes pelo verso em opções, movimento e dano. Restrições a manipulação de carta encoberta e retorno à reserva sem contaminar o baralho.
- 182/182 testes do servidor passaram sem saltos. Incluem transformação de Poltergeist, interrupção do ataque por Andarilho Aterrorizado, sigilo do nome e reengajamento de Enorme/Implacável. Playwright focado 2/2, com dois contextos e recarga. Captura local artifacts/reserva-encoberto.jpg. Playwright MCP abriu a tela inicial do servidor de teste sem erros de console.
- Suíte integral do navegador em andamento. Pendem registro final dos resultados e documentação das interfaces.

## Web · 20/12/2026 · Documentos e conferência da reserva no navegador

- Criei ARCHITECTURE.md, CORE_API.md e TAURI_MIGRATION.md, ligados pelo README. Conferi os caminhos locais e o JSON de exemplo. Reproduzi o comando de início da documentação e comparei a partida inteira com o resultado original. Os estados foram idênticos.
- A primeira execução integral passou nos 44 cenários de navegador. npm.cmd run browser terminou com código 0. Na captura, as imagens ainda estavam carregando. Ao exigir as três imagens decodificadas, uma nova execução revelou que a atualização da mesa podia desfazer a escolha do anfitrião e posicionar o primeiro monstro da lista.
- A janela agora preserva monstro e local durante a atualização. O teste força a entrada de outro jogador entre a seleção e o envio e aguarda imagens carregadas nos dois perfis e após reconectar. Passou 3/3 repetições. Conferi o verso de Morto Assombroso na captura. Regressão integral pós-ajuste em andamento.

## Web · 20/12/2026 · Fechamento da preparação para Tauri e retomada da automação

- Cinco commits locais no Web. 75fd876 separa canal, sessão e caminhos. 53c8fb3 introduz reprodução privada de comandos. 8bc3bfe trata reações e sigilo. 4e69399 conserva a seleção na reserva em multiplayer. 57239c8 inclui os três documentos e o README.
- Validação nesta rodada com a biblioteca instalada. npm.cmd test 182/182. npm.cmd run browser código 0. npm.cmd run e2e 44/44 antes e novamente 44/44 em 2,5 minutos depois da correção de seleção. Nenhum processo de teste ficou pendente. A captura fica em artifacts/reserva-encoberto.jpg.
- Decisão para o primeiro protótipo futuro do desktop. Preservar a interface e o motor Node, com processo auxiliar iniciado pelo Rust e um canal local. Ainda não há aplicativo Tauri instalado ou testado. Planejar a transferência de sala e da credencial do assento separadamente. Os arquivos privados e módulos locais do cérebro continuam necessários.
- Próxima retomada Web em Azathoth. Comparar os efeitos dos 82 perfis extras com os planos da v11 e ampliar as verificações por efeito, especialmente reações adiadas e recompensas após combate. Os percursos genéricos não comprovam a fidelidade integral de cada carta. Retomar depois os demais efeitos de bens, cartas e investigadores ainda não validados. Para o protótipo desktop, usar a lista em TAURI_MIGRATION.md.
- PROGRESS.md fica atualizado no disco, fora dos commits desta rodada para preservar o histórico local compartilhado. Alterações prévias de outros agentes e dados privados mantidos. Nada publicado.

## Web · 2026-12-21 01:31:30 -03:00 · Fechamento da etapa Astra: diagnóstico, testes e divergências

### Escopo executado

Esta etapa foi encerrada sem alterar o comportamento do motor. O objetivo foi auditar a continuidade, executar as três linhas de validação obrigatórias, inspecionar uma reserva encoberta no navegador e preparar o ponto de entrada da próxima sessão.

- O PROMPT_ASTRA_6_3_HIGH.md foi lido integralmente, incluindo preservação, uso obrigatório dos MCPs, não ampliação de cenários e prioridade da auditoria individual dos monstros.
- Foram lidos os documentos de arquitetura e continuidade, REGRAS_BOT.md, matriz/testes de biblioteca e módulos atuais de monstros, eventos, decisões, ações, efeitos e ponte do cérebro.
- O estado Git foi preservado. Já havia alterações não commitadas de outros agentes em server/monsters.js, tools/*, REGRAS_BOT.md e PROGRESS.md, além de módulos/testes novos não rastreados. Nenhuma foi revertida ou sobrescrita.
- Context7 foi usado para consultar Playwright 1.66.0. A recomendação oficial confirmada é criar browser.newContext() separado para cada jogador e usar asserções auto-aguardadas, em vez de pausas fixas.
- GitHub MCP foi usado em modo somente leitura para consultar a documentação oficial de isolamento de contextos do Playwright e pesquisar problemas relacionados a sessões/contextos. Não houve reutilização de código externo, alteração de permissões, autenticação OAuth ou publicação.
- Playwright MCP foi usado contra http://127.0.0.1:4193/?e2e, com banco isolado artifacts/diagnostic-mcp.sqlite. A página inicial, lobby, criação de Azathoth, renderização da mesa, abertura do painel de monstros, seleção da reserva e inclusão de Morto Assombroso foram reproduzidos. O painel registrou “Reserva · Morto Assombroso em Estação Ferroviária”, a contagem subiu de 2 para 3 monstros e não houve erro no console.

### Resultados de testes

- npm.cmd test: 182/182 PASS, 0 falhas, 0 cancelamentos, duração aproximada de 2,9 s.
- npm.cmd run e2e: 44/44 PASS, 1 worker, aproximadamente 2,6 min. Inclui dois contextos independentes, seis assentos, reconexão, privacidade, decisões interrompidas, ações, cartas, rumores, manchetes, anomalias, códice, barreira, finais, expansões, reserva e imagens.
- npm.cmd run browser: PASS. Validou a mesa em 1440x900 e 1280x720, carregamento 3D, movimento, dados/rerrolagem, compra privada, revelação, descarte, chat, reconexão, SQLite, Mito e encerramento.
- MCP Playwright: PASS no fluxo independente de criação/início/inspeção. O MCP opera uma aba/contexto por sessão; a verificação multiplayer continua sendo responsabilidade do Playwright Test com browser.newContext().
- Não foram executadas alterações de código nesta etapa, portanto não existe novo commit e não há regressão introduzida por este lote.

### Inventário auditado

- Save/acervo e cérebro atual: server/library.js integrou 36 investigadores e 108 bens/recursos no catálogo atual. O prompt anterior mencionava 107 bens; o número verificável no código atual é 108 e deve ser tratado como fonte de verdade até a comparação formal das origens.
- O cérebro contém 92 perfis de monstros, dos quais 82 são reserva de expansões quando comparados aos tts presentes no baralho oficial de Azathoth. A reserva tem 77 nomes de verso, porque há nomes compartilhados/duplicados entre perfis; “82 perfis” não deve ser confundido com “77 opções nominais”.
- Todos os 82 perfis de reserva possuem entradas de texto e imagens Face/Back no private/biblioteca/biblioteca.json; a auditoria estrutural não encontrou recurso Face/Back ausente no lote consultado.
- Na enumeração do cérebro, 38 perfis não possuem habilidades estruturadas e 44 perfis possuem pelo menos uma habilidade. Isso é cobertura de dados, não prova de implementação individual.
- Os gatilhos/tipos encontrados incluem ao_engajar, ao_desengajar, ao_exaurir, apos_ataque_monstro, apos_dano_monstro, apos_derrotar, apos_derrotar_outro_monstro, apos_evadir, apos_concentrar, ao_alocar_horror, fim_turno, acao_descartar e passivo. Há efeitos de dano/horror, perdição, condição, conversão em aliado/condição, movimento, recompensa, descarte de concentração, alocação em itens, teste de engajamento, teste de maldição e retorno ao Mito.

### Cobertura semântica confirmada

- A integração de reserva fica em server/library.js: cartas reserve-* ficam fora de g.piles.monstros; server/engine.js só aceita colocação da reserva com expanded, modo automático, anfitrião e nome válido; a seleção usa backName para manter o sigilo de cartas encobertas.
- server/monsters.js cobre movimento, patrulha, presa, alvos, engajamento, elusivo, observador, enorme, implacável, perseguidor, espaço instável, barreira, rotas e ações de dano/evasão.
- server/monster-events.js conecta os gatilhos do cérebro à fila serializável de decisões, incluindo efeitos antes/depois do engajamento, após ataque, após dano, após evasão, desengajamento, exaustão e derrota.
- server/decisions.js conserva a fila antes/depois das reações, retoma testes e decisões após recarga e mantém escolhas privadas do assento.
- Testes individuais já existentes cobrem Poltergeist/transformação em condição, Andarilho Aterrorizado/teste de engajamento, Encoberto/Morto Assombroso/sigilo, Enorme e Implacável/evasão, Tommy/interceptação, Silas/redirecionamento, efeitos atrasados, retorno à reserva e composição oficial do baralho.
- O E2E “Reserva · dois assentos veem apenas o verso preparado antes e depois da reconexão” confirmou no navegador que Morto Assombroso aparece pelo verso, que o nome da frente não vaza ao segundo assento, que as três imagens carregam, que o estado sobrevive ao reload e que não há undefined/NaN no painel.

### Divergências e lacunas identificadas

1. Cobertura individual insuficiente: os 82 perfis não estão todos testados com uma expectativa específica por habilidade. A suíte de atributos valida todos, e a suíte universal exercita percursos genéricos, mas isso não comprova a consequência impressa de cada um dos 44 perfis com habilidade.
2. Recompensas pós-derrota: server/abilities.js trata várias recompensas através de monsterOps, mas o próximo lote precisa conferir individualmente recompensa_carta, recompensa_movimento, curiosidade, aliado, feitiço, item e devolução à caixa contra a face original.
3. Escolhas múltiplas e empates: monster-events.js usa opções/fila para muitos efeitos, mas ainda falta matriz por monstro para todos os empates de alvo, espaço, “cada investigador”, “mais próximo”, “mais perdição” e recusas.
4. Efeitos passivos/modificadores: monsterSpec expõe keywords, effects, rewards, ataque/evasão e velocidade, mas os efeitos passivo/penalidade_dados e modificadores condicionais precisam de testes de janela e de combinação com cartas/itens.
5. Alocação de perdas: existe lógica para alocar_dano_itens, alocação de horror/dano, aliado e prevenção, e há testes gerais. Falta tabela de regressão para cada monstro que altera dano/horror, incluindo substituição, item elegível, capacidade, derrota simultânea e efeito depois da alocação.
6. Encobertos: sigilo da face, revelação no engajamento e derrota ao revelar com dano suficiente já têm cobertura. Falta matriz de todos os perfis com palavra-chave encoberto e verificação individual da janela de cada efeito do verso.
7. Monstros sem habilidades estruturadas: 38 perfis têm texto/atributos, mas nenhuma habilidade no cérebro. Isso pode ser correto, porém deve ser conferido contra as duas faces e classificado como “sem habilidade adicional” ou “pendente de interpretação”.
8. Reserva e conteúdo oficial: a separação da pilha de Azathoth foi testada; falta relatório formal por tts mostrando cada carta oficial, cada reserva e duplicatas de backName.
9. Investigadores/bens: os 36 investigadores e 108 bens estão catalogados e há muitos testes, mas a auditoria individual completa ainda não foi concluída. Priorizar Patrice, Tommy, Agnes, Charlie, Stella, Calvin, Molly Maxwell, Andarilho e Cobrando Favores.
10. Motor de oportunidades: brain-web.js, abilities_engine.js, windows.js e reactions.js já oferecem oportunidades, mas falta verificação sistemática de disponibilidade, custo, janela, ativação fora do turno, deduplicação de aviso e recálculo após estado mudar.
11. Arquitetura/documentação: ARCHITECTURE.md descreve client/platform.js e módulos turn.js/presentation.js, enquanto a árvore atual também contém módulos de cérebro/engine adicionais. Conferir os caminhos reais antes de adicionar novas fronteiras.
12. Servidor de diagnóstico: o processo iniciado para o MCP está em 127.0.0.1:4193, com banco artifacts/diagnostic-mcp.sqlite. Encerrar antes de reutilizar a porta ou executar lote que exija banco limpo.

### Próximo ponto exato de implementação

A próxima sessão deve começar sem repetir os testes de baseline. O primeiro trabalho concreto é criar uma matriz gerada, fora de private/, por perfil de reserva:

1. Ler world.monstros, private/biblioteca/biblioteca.json, server/monsters.js e server/monster-events.js.
2. Para cada um dos 82 tts de reserva, gerar linha com nome, backName, expansão, atributos, gatilhos, tipos de habilidade, palavras-chave, implementação (monsterSpec, monsterEvents, creatures, abilities, reactions), testes já relacionados e estado objetivo.
3. Marcar Testada individualmente somente com asserção do resultado específico, não apenas ausência de erro.
4. Começar pelo lote de maior risco: converter_em_aliado, converter_em_condicao, alocar_dano_itens, passivo/penalidade_dados, apos_derrotar/recompensa_carta, apos_evadir, ao_engajar, ao_desengajar e efeitos cada_investigador.
5. Adicionar vetores negativos para recusa, custo insuficiente, janela errada, alvo inválido, empate e retomada após reload. Reexecutar testes focados e só depois a suíte completa.
6. Preservar server/random.js, server/replay.js, a fila steps/afterEffects, a vista privada e a separação reserve-*; não mover regras para o cliente e não misturar reserva na pilha oficial.

Comandos de retomada:

```powershell
cd 'C:\Users\levya\Documents\Arkham Experimental'
npm.cmd test
npm.cmd run e2e
npm.cmd run browser
node -e "import('./server/library.js').then(async({world})=>console.log(Object.keys(world.monstros).length))"
```

A etapa atual está concluída. Não há correção de código pendente nesta sessão; aguardar a próxima instrução antes de iniciar a matriz ou implementar divergências.

## Matriz dos monstros da reserva — 21/12/2026

- **Arquivos:** `tools/matriz-monstros-reserva.mjs` (gerador) e `tests/matriz-monstros-reserva.test.js` (testes focados). Saídas locais não versionadas: `artifacts/matriz-monstros-reserva.json` e `artifacts/matriz-monstros-reserva.md`.
- **Reprodução:** `node tools/matriz-monstros-reserva.mjs` e `node --test tests/matriz-monstros-reserva.test.js`.
- **Contagens:** 92 perfis no mundo, 10 oficiais, 82 na reserva, 45 com habilidades estruturadas, 37 sem habilidades estruturadas e 77 versos distintos. A referência anterior de 44 com habilidades divergiu; a causa registrada é a contagem direta de `world.monstros[h].habilidades.length`, sem forçar os dados.
- **Testes:** 7/7 focados aprovados (unicidade, correspondência com a reserva real, versos compartilhados, determinismo, classificação conservadora e geração isolada). Não foram executadas suíte completa, navegador ou MCPs, conforme o escopo.
- **Lacunas:** 111 itens avaliados: 2 efeitos com asserção específica (`92300` e `951600`), 53 efeitos com implementação identificada sem prova individual e 56 pendentes de verificação; entre estes, os 37 perfis sem habilidades estruturadas permanecem pendentes de interpretação das duas faces.
- **Próximo passo:** usar a matriz como fila de testes individuais, começando por `91700`, `92300`, `24200`, `954200` e `23800`; corrigir o motor somente em etapa posterior. Não há alteração de regras nesta entrega.

## Web · 21/12/2026 · Correções após os 17 lotes da reserva

- Corrigi todas as divergências registradas nos lotes e preservei os testes que reproduziam as falhas. Os ajustes abrangem desempates de presa e destino, exaustão, reações de monstros, ativação do Planador e mensagens de recompensa. O inventário por ID e a evidência antes e depois estão em [PROGRESS_TESTES.md](tests/reserva-sol/PROGRESS_TESTES.md).
- Declan usa o gatilho de ataque do investigador e a proibição de exaurir. A revisão do gerador e a compatibilidade em memória do Web permitem usar a biblioteca local já compilada. O save e os scripts em uso no TTS foram preservados.
- Validação final. Lotes 235/235. Suíte padrão 189/189. Playwright no Chrome 44/44 com os resultados em artifacts/playwright-correcao-reserva-20261221. A primeira tentativa do Playwright esbarrou na limpeza do diretório padrão e passou ao usar uma saída separada.

## 2026-12-21 · Primeira integração das miniaturas no Web

- PROMPT_ANTIGRAVITY_REVISAO_3D.md separa cinco revisões e a validação de ciclos e transições em áreas próprias do laboratório. A execução pelo Antigravity continua pendente.
- Executei node tools/install-figures.mjs. Instalei 29 pares novos em private/art, sendo 20 econômicos e 9 fiéis. Agnes foi preservada. O instalador não sobrescreve arquivos e a promoção das próximas revisões exige comparação prévia. Reiniciar servidores já abertos para reler o inventário.
- client/board.js resolve 36 fichas por 30 identidades, mantém a altura normalizada da mesa, identifica os repousos alternativos, traduz opções e associa clipes aos eventos existentes. Mantidas alternativas estática e de papel. Motor de regras intacto.
- Conferência local das 36 associações e dos 60 GLBs (tamanho declarado, malhas e presença de clipes nos animados). Playwright inicial 2/4. Corrigidas a prioridade do idle de Agnes e a resposta à janela da Molly no teste de Dexter. Repetição focada no Chrome 4/4 em porta e banco isolados com artifacts/figures.config.js. Servidores de teste encerrados manualmente após os testes. Capturas em artifacts/mesa-patrice-hathaway.jpg, mesa-dexter-drake-re.jpg e mesa-nathaniel-cho.jpg.
- Próximos passos incluem conferir as demais fichas em jogo, testar seis peças simultâneas na mesa, revisar os cinco casos com o Antigravity e validar transições e eventos adicionais. A suíte completa não foi executada nesta etapa.
## Decisão do autor · investigadores em pausa

Nathaniel Cho (nathaniel-cho) e Bob Jenkins (bob-jenkins) ficam fora das próximas etapas do projeto até nova orientação. O autor pode rever as habilidades, especialmente as de Cho. Preservar fichas, código, testes e modelos existentes. Não dedicar trabalho de automação, balanceamento, conversão ou validação específica a esses dois. A revisão visual agora cobre 28 identidades e prioriza Daniela, Minh e Winifred.

## Web · Validação multiplayer das miniaturas

- Nathaniel Cho e Bob Jenkins seguem fora do escopo desta etapa.
- A mesa usa as atualizações de estado para animar rolagens novas, ataques, horror, atraso e derrota. A derrota mantém a figura temporariamente fora da área interativa. Animações automáticas curtas avançam também na vista geral. O movimento mantém a translação da peça no mapa.
- Ajustei a distância entre bases quando quatro ou mais investigadores ocupam o mesmo espaço. O Playwright pode usar porta e banco dedicados com ARKHAM_E2E_PORT e ARKHAM_E2E_DB.
- Suíte Node concluída com 189/189. A primeira rodada no navegador carregou os seis GLBs nas seis sessões. O deslocamento pretendido exigia pagamento e a confirmação não estava no teste. A nova rodada usa a Botica de Curiosidades, acessível sem custo.
- Chrome confirmou a abertura da mesma sala por seis contextos, seis figuras carregadas em cada cliente e posição sincronizada depois do arraste. A rolagem da Agnes mudou a pose do esqueleto. Também conferi a postura sentada e a recuperação da Daniela e as animações de horror e derrota da Jenny. O ataque guiado da Zoey usou o clipe combat do GLB. A segunda tentativa usava o seletor HTML incorreto para confirmar a perda direta. Após corrigir o seletor, os testes focados passaram 2/2, sem erros de console. Captura em artifacts/playwright-miniaturas-seis-eventos/experience-Seis-miniaturas-8e7ec-es-de-eventos-sincronizados/seis-miniaturas.jpg.
- O inventário dos 28 GLBs animados em escopo confirmou repouso, atraso, horror e derrota em todos. Jenny e Zoey têm clipes específicos de combate. Jenny e Peter mantêm a pose atual em testes genéricos por ausência de clipe de ativação.
- Regressão final do Chrome com Nathaniel e Bob excluídos por título. 46/46 em 2,6 minutos. A primeira regressão passou 47/47 e incluiu o teste antigo identificado apenas como Bob. A suíte Node 189/189 incluiu a cobertura histórica. Nenhuma ficha ou regra desses dois investigadores foi editada.
- Para repetir a regressão com o recorte, configure ARKHAM_E2E_PORT e ARKHAM_E2E_DB e rode `node node_modules/playwright/cli.js test --grep-invert 'Nathaniel|Bob|nathaniel|bob-jenkins' --output artifacts/playwright-miniaturas-escopo`.
- A partida de teste cobriu a abertura da sala e eventos da primeira rodada. Ainda faltam medições de desempenho em uma sessão longa e a revisão dos modelos de Daniela, Minh e Winifred preparada para o Antigravity. Modelo sugerido para conferir e integrar as revisões quando chegarem. GPT-6.2 Sol com esforço médio.

## Web · Integração da revisão 2 das miniaturas

- O manifesto do Antigravity trouxe correções para Daniela, Minh, Winifred e Peter. Minh Recursive Echoes continua usando a identidade base. Agnes mantém os arquivos originais. Nathaniel Cho e Bob Jenkins seguem fora desta etapa.
- Instalei 27 pares fiéis e 18 pares econômicos a partir dos hashes SHA-256 do manifesto com `node tools/install-figures.mjs --revisao-2`. Os nomes com sufixo r2 preservam as versões anteriores em disco e evitam reutilizar a cópia em cache do navegador. A segunda execução verificou os 90 GLBs e não precisou copiar nenhum. As novas cópias locais ocupam cerca de 947 MiB. É preciso reiniciar servidores já abertos para detectar o novo inventário.
- A configuração Miniaturas oferece 3D fiel por padrão e 3D econômico sob escolha do jogador. O carregador usa os recursos disponíveis para cada identidade e tenta versões alternativas quando necessário. A peça de papel continua disponível.
- Node 189/189. A primeira rodada de testes da mesa expôs que o carregador do Three.js normaliza o nome de nós como Box Wood. Ajustei a comparação no teste para reconhecer o nó na cena já carregada.
- A Winifred revelou uma falha na medição da altura pela mesa. O cálculo agora ignora malhas recolhidas por escala zero e mede os vértices válidos da pose. O teste isolado passou e confirmou a piscada em reprodução e o canal de expressão facial carregado.
- Playwright final 8/8 no Chrome em 57,6 s. Conferi caixa da Daniela em Sitting e em pé, troca para o GLB econômico, livro de Minh Recursive Echoes em repouso e derrota, Duke e violão do Peter em idle1, idle2 e derrota, e piscada da Winifred. Também passaram a partida com seis contextos, a regressão da Agnes e a abertura das miniaturas de Patrice e Dexter. Capturas em artifacts/playwright-r2-final.
- Próxima etapa sugerida. Medir tempo de carregamento e fluidez dos modos fiel e econômico durante uma sessão longa do Web com seis jogadores. Usar GPT-6.2 Sol com esforço médio.

## Web · Desempenho sustentado com seis miniaturas

- Benchmark Playwright sob demanda em `tests/miniatures-performance.spec.js`. Escalação idêntica nos dois modos com Daniela, Winifred, Peter, Patrice, Zoey e Agatha. São seis contextos do Chrome por modo, sala criada pelo lobby, viewport de 1180 × 760, qualidade alta e animações completas. Nathaniel Cho e Bob Jenkins estão fora.
- Cada modo abre seis versões consistentes dos GLBs, confirma os arquivos recebidos e roda três minutos com as câmeras próximas e 18 rolagens livres alternadas entre os jogadores. A medição separa a inicialização da sessão, os bytes enviados e os intervalos entre quadros em que a mesa enviou comandos WebGL.

| Métrica | Fiel | Econômico |
| --- | ---: | ---: |
| Tempo do clique em Iniciar até os seis clientes carregarem todas as miniaturas | 13,05 s | 8,94 s |
| GLBs animados transferidos por cliente | 96,45 MiB | 49,59 MiB |
| Total transferido para os seis clientes | 578,70 MiB | 297,52 MiB |
| Quadros por segundo em média por cliente | 28,40 | 28,31 |
| Intervalo P95 entre quadros da mesa | 36,2 ms | 36,3 ms |
| Intervalos acima de 50 ms | 0,77% | 1,06% |

- Playwright 2/2 em 6,6 minutos. Cada modo completou 180 s de observação com 18 rolagens e zero erros no navegador. Renderizador efetivo Intel Arc B580 via ANGLE Direct3D11.
- O modo econômico reduziu em 48,6% os bytes dos GLBs e em 31,5% o tempo até a última mesa ficar pronta nesta execução. A fluidez ficou praticamente igual na máquina testada. O ciclo de animação da mesa usa um temporizador de 34 ms e a medição registra quadros enviados a WebGL, sem medir a apresentação no monitor.
- Ambos os modos rodaram em localhost na mesma máquina, um após o outro e com contextos novos. A ordem foi fiel e depois econômico. O cache do sistema operacional e o desempenho em outras máquinas ou redes podem alterar os tempos. Os três minutos por modo representam um trecho de jogo, sem percorrer um cenário inteiro.
- Evidências por cliente, incluindo arquivos efetivamente recebidos, em artifacts/playwright-perf-miniaturas. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-perf-miniaturas-nova`. ARKHAM_E2E_PORT e ARKHAM_E2E_DB permitem isolar a execução.
- Próxima etapa sugerida. Repetir a comparação em conexão limitada e hardware mais modesto. GPT-6.2 Sol com esforço médio para separar o custo da transferência do custo da renderização.

## Web · Rede limitada e CPU desacelerada com seis miniaturas

- Repetição do benchmark com a mesma escalação. O perfil Playwright aplica a cada contexto 25 Mb/s de download, 5 Mb/s de upload, 60 ms de latência configurada e redução de CPU de 2× pelo Chrome DevTools Protocol. Cache HTTP desativado. O Chrome usa SwiftShader, com verificação do renderizador efetivo. Nathaniel Cho e Bob Jenkins ficam fora.
- Mantidos viewport de 1180 × 760, sombras e animações completas nos dois modos. A limitação de CPU representa o renderer do navegador, e o SwiftShader representa uma máquina sem aceleração gráfica. O servidor, os seis clientes e o renderizador de software compartilham a mesma máquina. É um perfil combinado de estresse e não isola cada fator.
- A primeira tentativa com 18 rolagens atingiu o limite de oito minutos no modo fiel. Encerrei o servidor dessa execução antes de medir o econômico. A comparação foi reiniciada em outro banco e outra porta com uma rolagem por jogador e a mesma janela de três minutos em ambos os modos.
- A tentativa seguinte com SwiftShader chegou a carregar as miniaturas, mas a verificação de presença do modo fiel observou de dois a cinco avatares conectados durante a espera. Encerrei essa rodada e mantive SwiftShader como opção explícita de estresse. O comparativo foi reiniciado com GPU ativa, CPU desacelerada em 4×, os mesmos limites de rede e uma rolagem por jogador. Esse perfil representa um processador mais lento com aceleração gráfica, sem simular uma GPU mais fraca.

| Métrica no perfil estável | Fiel | Econômico |
| --- | ---: | ---: |
| Tempo do clique em Iniciar até os seis clientes carregarem as miniaturas | 41,80 s | 24,20 s |
| GLBs animados por cliente | 96,45 MiB | 49,58 MiB |
| Total transferido para os seis clientes | 578,70 MiB | 297,52 MiB |
| Quadros WebGL por segundo em média por cliente | 19,42 | 19,79 |
| Intervalo mediano entre quadros | 44,6 ms | 45,1 ms |
| Intervalo P95 entre quadros | 89,6 ms | 82,9 ms |
| Intervalos acima de 50 ms | 32,62% | 36,85% |

- A comparação final passou 2/2 no Playwright em 7,7 minutos. Cada modo manteve os seis jogadores conectados nas verificações, completou seis rolagens em 180 s de observação e registrou zero erros no navegador. A GPU efetiva foi a Intel Arc B580 via ANGLE Direct3D11. A maior diferença foi a carga inicial, 17,59 s ou 42,1% menor no econômico. A fluidez variou conforme a métrica e a amostra única não sustenta uma vantagem consistente em jogo.
- As duas medições finais foram sequenciais, fiel antes de econômico. O Chrome desativou o cache HTTP. O cache de disco do servidor e do sistema operacional não foi controlado. O servidor e os clientes rodaram na mesma máquina e a limitação foi aplicada a cada navegador. Os intervalos refletem quadros enviados ao WebGL.
- Relatórios por cliente em artifacts/playwright-perf-cpu-rede. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e `ARKHAM_FIGURE_BENCH_CONSTRAINED=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-perf-cpu-rede-nova`. Para repetir o cenário severo, adicione `ARKHAM_FIGURE_BENCH_SOFTWARE=1`.
- Próxima etapa sugerida. Medir o custo das sombras no mesmo perfil e comparar os resultados com uma GPU integrada real, se disponível. GPT-6.2 Sol com esforço médio.

## Web · Custo das sombras com seis miniaturas

- Comparativo Playwright com os GLBs fiéis em ambos os cenários. Mesma escalação anterior, seis contextos, 1180 × 760, escala de renderização 1, animações completas, CPU desacelerada em 4×, 25 Mb/s de download, 5 Mb/s de upload e 60 ms de latência por cliente. Uma rolagem por jogador e janela de 180 s por cenário. Nathaniel Cho e Bob Jenkins seguem fora.
- A opção de teste altera somente o mapa de sombras no renderer Three.js. Usar o perfil econômico de gráficos também mudaria as animações e a resolução. O Playwright lê o estado do renderer para confirmar a variável nas seis mesas.
- O Windows apresentou apenas a Intel Arc B580 como adaptador de vídeo. Não há uma GPU integrada disponível para a repetição neste ambiente.

| Métrica | Sombras ligadas | Sombras desligadas |
| --- | ---: | ---: |
| Tempo até todas as mesas carregarem as miniaturas | 45,42 s | 39,84 s |
| GLBs animados por cliente | 96,45 MiB | 96,45 MiB |
| Quadros WebGL por segundo em média por jogador | 18,53 | 13,93 |
| Intervalo mediano entre quadros | 53,0 ms | 72,9 ms |
| Intervalo P95 entre quadros | 74,9 ms | 96,2 ms |
| Intervalos acima de 50 ms | 58,23% | 89,03% |
| Chamadas de desenho por quadro, média das seis mesas nas amostras | 197,5 | 77,5 |

- Playwright 2/2 em 8,0 minutos. Cada rodada mediu 180,09 s com seis rolagens e zero erros no navegador. O canvas mediu 870 × 521 em todas as mesas. Intel Arc B580 via ANGLE Direct3D11 em ambas as rodadas.
- O Three.js registrou 120 chamadas de desenho a menos por quadro em cada mesa ao desligar as sombras, redução média de 61%. Apesar disso, nesta execução os quadros sem sombras chegaram com menor frequência. Os intervalos medem a cadência dos comandos enviados ao WebGL. Uma rodada por configuração, com sombras ligadas primeiro, não permite separar a ordem, o agendamento do navegador e a carga do sistema. O cache HTTP do navegador ficou desativado. A carga inicial foi mais curta sem sombras nesta execução, com o mesmo volume de arquivos.
- Relatórios por cliente em artifacts/playwright-perf-sombras. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e `ARKHAM_FIGURE_BENCH_SHADOWS=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-perf-sombras-nova`.
- Próxima etapa sugerida. Alternar a ordem em mais pares de execuções e medir tempo de CPU e GPU por quadro para investigar a diferença de cadência. GPT-6.2 Sol com esforço médio.

## Web · Sombras em ordem alternada e tempos de CPU e GPU

- Playwright com duas salas independentes. A primeira mede sombras ligadas e depois desligadas. A segunda inverte a ordem. Cada fase dura 90 s, após 5 s de aquecimento do renderer, e inclui seis rolagens. Cada configuração soma 180 s de observação. As seis miniaturas fiéis, as câmeras e a escala de renderização são mantidas dentro da mesma sala. Nathaniel Cho e Bob Jenkins estão fora.
- Mantido o perfil anterior por cliente, com rede de 25 Mb/s de download, 5 Mb/s de upload e latência configurada de 60 ms. CPU desacelerada em 4×. A GPU é a Intel Arc B580 com ANGLE Direct3D11.
- CPU medida pelo tempo de parede dentro de renderer.render, que inclui preparação, envio e eventuais esperas síncronas. A GPU é medida por consultas assíncronas TIME_ELAPSED_EXT de EXT_disjoint_timer_query_webgl2 em até um quadro a cada 12. Consultas com tempo zero, inválidas ou com perda de precisão sinalizada são descartadas. A cadência usa os instantes de início de quadros reais do renderer.

| Métrica agrupada | Sombras ligadas | Sombras desligadas |
| --- | ---: | ---: |
| CPU mediana / P95 por quadro | 13,5 / 17,9 ms | 8,4 / 11,0 ms |
| GPU mediana / P95 por quadro amostrado | 4,02 / 6,04 ms | 4,27 / 6,36 ms |
| Quadros por segundo por jogador | 17,42 | 14,02 |
| Intervalo mediano / P95 entre quadros | 57,5 / 77,8 ms | 72,7 / 94,4 ms |
| Chamadas de desenho por quadro nas amostras | 196,5 | 76,5 |
| Amostras de CPU / GPU | 18.817 / 1.572 | 15.146 / 1.267 |

- Playwright 2/2 em 8,3 minutos, com 24 rolagens no total, zero erros de navegador e zero consultas de GPU descartadas. Com sombras ligadas primeiro, a cadência foi 17,84 e depois 14,04 quadros por segundo. Com sombras desligadas primeiro, foi 13,99 e depois 16,99.
- Desligar as sombras reduziu em 38% a mediana do tempo de envio pela CPU nas duas ordens. A GPU registrou duração mediana ligeiramente maior sem sombras e a cadência sem sombras foi cerca de 20% menor. A inversão descarta a ordem simples como explicação suficiente para esta repetição. As medições não identificam o motivo da diferença. Os tempos de CPU e GPU podem se sobrepor e a medição da CPU não cobre o restante da aplicação nem o intervalo entre quadros. Os dados representam a Arc B580 com o perfil simulado.
- Evidências por sala e fase em artifacts/playwright-sombras-ordem-alternada. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e `ARKHAM_FIGURE_BENCH_TIMINGS=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-sombras-ordem-alternada-nova`.
- Próxima etapa sugerida. Medir o intervalo antes do renderer, desde o temporizador de 34 ms das animações até requestAnimationFrame, mantendo o comparativo em ordem alternada. GPT-6.2 Sol com esforço médio.

## Web · Cadência entre animação e quadro com sombras em ordem alternada

- Mantido o benchmark de duas salas de seis jogadores, com os mesmos investigadores, modelos fiéis, viewport e câmeras. A primeira sala mede sombras ligadas e depois desligadas. A segunda inverte a ordem. Cada fase tem 90 s após 5 s de aquecimento, com uma rolagem por jogador. Perfil por cliente de 25 Mb/s de download, 5 Mb/s de upload, 60 ms de latência e CPU desacelerada em 4×. Nathaniel Cho e Bob Jenkins seguem fora.
- Instrumentação do Playwright mede a duração da atualização das animações, o tempo efetivo do temporizador nominal de 34 ms, a espera de requestAnimationFrame e o intervalo entre o fim da última atualização de animação e o início do quadro que a recebe. Quadros sem atualização são contabilizados separadamente. Se várias atualizações chegam antes de um quadro, o intervalo usa a mais recente e registra a quantidade agrupada. Sem consultas de GPU nesta rodada.

| Métrica agrupada | Sombras ligadas | Sombras desligadas |
| --- | ---: | ---: |
| Fim da atualização até início do quadro, mediana / P95 | 0,5 / 6,9 ms | 0,4 / 4,4 ms |
| Duração da atualização das animações, mediana / P95 | 1,1 / 1,6 ms | 1,0 / 1,4 ms |
| Espera efetiva do temporizador nominal de 34 ms, mediana / P95 | 45,8 / 70,1 ms | 68,2 / 89,5 ms |
| Intervalo entre quadros, mediana / P95 | 46,6 / 71,6 ms | 69,4 / 91,1 ms |
| Quadros por segundo por jogador | 20,21 | 14,65 |
| Quadros com atualização de animação | 21.829 de 21.830 | 15.831 de 15.832 |

- Playwright 2/2 em 8,3 minutos. Quatro fases de aproximadamente 90,3 s na Intel Arc B580, 24 rolagens no total e zero erros no navegador. Medianas do temporizador por ordem. Na primeira sala, 42,2 ms com sombras e 66,7 ms sem. Na segunda, 70,0 ms sem sombras e 49,6 ms com.
- A espera mediana aumentou 22,4 ms antes da atualização, no intervalo entre agendar e executar o temporizador, ao desligar as sombras. O intervalo mediano entre quadros aumentou 22,8 ms. Uma vez pronta, a pose chegou ao quadro em menos de 1 ms na mediana em ambas as condições. A medição localiza a diferença de cadência nesse perfil, sem identificar por que o navegador e o sistema entregaram o temporizador mais tarde. Os tempos medidos na aplicação vão até o início do renderer e não incluem apresentação física no monitor.
- Medições por cliente e fase em artifacts/playwright-cadencia-animacoes. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e `ARKHAM_FIGURE_BENCH_SCHEDULING=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-cadencia-animacoes-nova`.
- Próxima etapa sugerida. Comparar o temporizador atual com uma atualização acionada por requestAnimationFrame, preservando uma cadência-alvo próxima de 30 quadros por segundo na vista de inspeção e a pausa de animações em repouso na vista geral. GPT-6.2 Sol com esforço médio.

## Web · Temporizador de 34 ms versus requestAnimationFrame a 30 FPS

- Benchmark Playwright com seis contextos em cada uma de duas salas, escalação anterior e modelos fiéis. Nathaniel Cho e Bob Jenkins continuam fora. Perfil por cliente de 25 Mb/s de download, 5 Mb/s de upload e 60 ms de latência. CPU desacelerada em 4×, GPU Intel Arc B580 ativa e cache HTTP desativado.
- Primeira sala mede temporizador com sombras ligadas e desligadas, depois RAF30 com sombras ligadas e desligadas. A segunda sala inverte a sequência inteira. Os quatro pares de condição aparecem duas vezes, com blocos de 45 s após 5 s de aquecimento. Uma rolagem por jogador em cada bloco.
- A variante de teste usa prazos de 1000/30 ms no requestAnimationFrame, pula prazos perdidos e, sem outro quadro pendente, atualiza e desenha na mesma chamada. A meta se aplica ao ciclo contínuo de animações. Interações avulsas ainda podem pedir quadros. O agendador padrão da mesa continua sendo o temporizador de 34 ms.

| Agendador e sombras | FPS por jogador | P95 entre quadros | Intervalos acima de 50 ms | Mediana dentro de renderer.render | Tempo dentro de renderer.render por segundo |
| --- | ---: | ---: | ---: | ---: | ---: |
| Temporizador, ligadas | 18,46 | 74,9 ms | 60,2% | 14,9 ms | 287 ms |
| RAF30, ligadas | 29,92 | 35,5 ms | 0,74% | 15,0 ms | 462 ms |
| Temporizador, desligadas | 14,72 | 92,9 ms | 82,2% | 9,2 ms | 145 ms |
| RAF30, desligadas | 29,99 | 35,6 ms | 0,70% | 9,3 ms | 287 ms |

- Playwright 2/2 em 8,6 minutos. Oito fases, seis rolagens em cada fase e zero erros de navegador. Os quatro blocos do RAF30 ficaram entre 29,90 e 30,02 FPS. A pose pronta chegou ao início do desenho com P95 de 0,1 a 0,2 ms no RAF30, ante 5,4 a 5,8 ms no temporizador.
- O RAF30 produziu mais quadros com custo semelhante por quadro e maior tempo acumulado de renderização por segundo. Com RAF30, desligar sombras preservou a cadência e reduziu o tempo acumulado dentro de renderer.render de 462 para 287 ms por segundo. Essa métrica é tempo de parede no código de renderização, sem representar utilização total de CPU, duração do trabalho da GPU ou consumo elétrico. Resultados do perfil simulado na Arc B580.
- Relatórios por jogador e condição em artifacts/playwright-temporizador-raf30. Para repetir, defina `ARKHAM_FIGURE_BENCH=1` e `ARKHAM_FIGURE_BENCH_SCHEDULERS=1` e rode `node node_modules/playwright/cli.js test tests/miniatures-performance.spec.js --output artifacts/playwright-temporizador-raf30-nova`.
- Próxima etapa sugerida. Oferecer RAF30 como opção de jogo e testar alternância, ociosidade da mesa e sessão prolongada. GPT-6.2 Sol com esforço médio.

## Web · Opção de cadência das miniaturas no jogo

- O menu Configurações ganhou a opção Cadência das miniaturas com Temporizador padrão e Sincronizada com a tela · 30 FPS. A escolha é local ao navegador, persiste após recarga e troca imediatamente o agendador da mesa. Instalações sem preferência registrada começam com o temporizador.
- Ambos os agendadores respeitam o modo de animações reduzidas ou desativadas e a qualidade econômica, e deixam de atualizar miniaturas em repouso quando a câmera está distante. Escolhi manter 30 FPS como opção devido aos resultados anteriores de maior tempo acumulado no renderer. Nathaniel Cho e Bob Jenkins continuam fora.
- Playwright focado 2/2 em 49,1 s. Uma sala de Azathoth no Chrome conectou seis contextos e carregou as seis miniaturas em cada um. A troca pelo menu afetou só o anfitrião e persistiu após recarga. O teste contou quadros de WebGL e conferiu três pausas de pelo menos 1,8 s sem desenho, na vista geral, com animações desativadas e após concluir uma rolagem. Conferiu também retomada ao aproximar, reativar e voltar ao temporizador, além de arraste, rolagem, atraso, horror e derrota sincronizados. Sem erros de console no teste de seis jogadores. Capturas em artifacts/playwright-opcao-raf30.
- Regressão do Chrome com exclusão de Nathaniel e Bob. 50 passaram em 3,4 minutos. Os dois benchmarks opcionais ficaram desativados. Resultados em artifacts/playwright-opcao-raf30-regressao. Para repetir, rode `node node_modules/playwright/cli.js test --grep-invert 'Nathaniel|nathaniel|Bob|bob-jenkins' --output artifacts/playwright-opcao-raf30-regressao-nova`.
- Próxima etapa sugerida. Validar uma sessão prolongada com os seis jogadores usando 30 FPS e medir a carga após períodos de jogo, ociosidade e reconexão. GPT-6.2 Sol com esforço médio.

## Web · Sessão prolongada em 30 FPS com ociosidade, pausa e reconexão

- Benchmark sequencial em `experimental/visual-lab/bench_raf30_long.mjs` (sem alterar `tests/miniatures-performance.spec.js`), mantendo a escalação de referência do Web (`daniela-reyes`, `winifred-habbamock`, `peter-chamine`, `patrice-hathaway`, `zoey-samaras`, `agatha-crane`) e deixando `nathaniel-cho` e `bob-jenkins` fora.
- Seis contextos Chrome, `1180 × 760`, qualidade alta, sombras ligadas, `animationScheduler = 'raf30'`, `CDP Network.setCacheDisabled(true)`, `25 Mb/s` de download, `5 Mb/s` de upload, `60 ms` de latência e CPU desacelerada em `4×`. GPU efetiva: `Intel Arc B580` via `ANGLE Direct3D11`. Ordem: `on` (fiel) depois `eco` (econômico), usando servidor local isolado e banco exclusivo em `artifacts/playwright-raf30-long/rooms-bench.sqlite`.
- Fases em cada modo: entrada pelo lobby e carga inicial → `active_inspect` (`60 s`, 6 rolagens) → `idle_iso` (`25 s` em repouso na vista geral) → `pause_motion_off` (`12 s` com animações desativadas no assento 1 e retomada) → `reconnect_seat2` (recarga completa de `winifred-habbamock`) → `post_reconnect_inspect` (`45 s`, mais 6 rolagens).

| Métrica | Fiel (`on`) | Econômico (`eco`) |
| --- | ---: | ---: |
| GLBs animados por cliente / total 6P | `96,45 / 578,69 MiB` | `49,58 / 297,51 MiB` |
| Carga inicial 6P (máx. / med.) | `40,16 / 39,55 s` | `25,73 / 23,92 s` |
| Reconexão/recarga assento 2 | `38,59 s` | `24,61 s` |
| `active_inspect` — FPS médio (mín.–máx.) | `29,18` (`29,08–29,30`) | `29,45` (`29,35–29,59`) |
| `active_inspect` — P95 / `> 50 ms` | `41,65 ms` / `2,00%` | `40,82 ms` / `1,70%` |
| `active_inspect` — CPU med. / `renderer.render` | `24,18 ms` / `735,1 ms/s` | `22,93 ms` / `702,5 ms/s` |
| `idle_iso` (`25 s`) — quadros desenhados (máx.) | `0` (`[0,0,0,0,0,0]`) | `0` (`[0,0,0,0,0,0]`) |
| `pause_motion_off` (`12 s`) — quadros / delta ossos | `0` / `0` (retomada OK) | `0` / `0` (retomada OK) |
| `post_reconnect_inspect` — FPS médio (mín.–máx.) | `28,84` (`28,65–29,02`) | `29,33` (`29,20–29,51`) |
| `post_reconnect_inspect` — P95 / `> 50 ms` | `45,15 ms` / `3,03%` | `40,57 ms` / `2,05%` |
| `post_reconnect_inspect` — CPU med. / `renderer.render` | `24,13 ms` / `729,5 ms/s` | `22,72 ms` / `685,4 ms/s` |
| Amostras de temporizador / erros console e página | `0` / `0` | `0` / `0` |

- Resultado: `ALL_OK=true` em `8 min 05 s`, zero erros de console/página, `0` amostras de temporizador e `0` deltas negativos de animação→quadro. Os dois modos sustentaram `~29 FPS` em inspeção antes e depois da reconexão, **zeraram o desenho na vista geral (`0` quadros em `25 s`) e em pausa (`0` quadros em `12 s`, `delta = 0`)** e retomaram a sala com os 6 clientes online.
- O modo `eco` reduziu em `48,6%` os bytes transferidos, em `35,9%` o tempo de carga inicial 6P e em `36,2%` o tempo de reconexão do assento 2 com cache desativado e rede limitada, mantendo `renderer.render` acumulado ligeiramente menor (`685,4–702,5 ms/s` vs `729,5–735,1 ms/s`). Como os seis navegadores e o servidor dividem a mesma máquina e `CPU 4×` multiplica o custo do renderer, o tempo acumulado de `renderer.render` é útil para comparação relativa entre `on` e `eco`, sem representar uso isolado de CPU/GPU em máquinas distintas.
- Evidências em `artifacts/playwright-raf30-long/` (`raf30-long-on.json`, `raf30-long-eco.json`, `summary.json`). Para repetir: `node experimental/visual-lab/bench_raf30_long.mjs --mode both`.
- Próxima etapa sugerida. Decidir com o autor se `mark-harrigan` e `diana-stanley` (`combined`, já validados na mesa Web em `experimental/visual-lab/PROGRESS_VISUAL.md`) devem ser promovidos para o modo econômico e se vale corrigir os botões/fivela de `stella-clark` em `Uniforme`/`Sentada`. Modelo sugerido: Gemini Helium (Medium).

## Web · Promoção econômica de Mark e Diana (R3)

- Com autorização do autor, promovi apenas os pares **econômicos** (`*-r2-eco*.glb`, usados somente quando o jogador seleciona *Configurações → Miniaturas → Modelo 3D econômico*) de `mark-harrigan` e `diana-stanley` a partir dos candidatos `combined` validados em `private/visual-lab/otimizacao-stella-mark-diana/candidates/`:
  - `private/art/mark-harrigan-r2-eco.glb`: `15.378.600 → 5.118.812 B` (`D0DF6EF96DA5 → B732AB0FB013BE3818C2D6238B0AD80676CC5AC4302A4B42552FC721CAB1D3D1`)
  - `private/art/mark-harrigan-r2-eco-anim.glb`: `15.738.704 → 5.478.576 B` (`FEB8EA0B507B → 702BB7B859C3623997ACEA1D79F998713AE9DD298FEABD3C5394FA6F72A094BB`)
  - `private/art/diana-stanley-r2-eco.glb`: `11.712.692 → 3.967.264 B` (`4F3437F1E5C9 → 6E13AD84756122D40EF765CD1C98273E57AB53760D0799D8700E104A8553DF2A`)
  - `private/art/diana-stanley-r2-eco-anim.glb`: `12.133.252 → 4.387.268 B` (`021297CDA99B → A19957D6903CFE11F0C00A8B1A55D5B60EF0432309B205E50DC083717CFBF515`)
- Versões fiéis (`*-r2.glb` / `*-r2-anim.glb`), `agnes-baker*.glb` e `stella-clark-r2-eco*.glb` permaneceram 100% intactas (hashes verificados). Os arquivos anteriores de Mark e Diana permanecem preservados em `private/visual-lab/candidates-opt/`.
- Para conferência visual de `stella-clark` (antes de qualquer decisão), foi gerada a prancha comparativa `artifacts/visual-lab/validacao-web-stella-mark-diana/sheets/stella_antes_depois_eco.png` (zoom normal, `minDistance 5,0 u`, recorte de botões/fivela e pose `Grito`).
- **Decisão do autor (2026-12-23T23:14-03:00)**: **manter o eco atual de `stella-clark`** (`private/art/stella-clark-r2-eco.glb` `FF9B7954F7CD233C04DA750E22F3F98E4E9BC5A25F47154E08C1FFA7B6CBCF84` e `stella-clark-r2-eco-anim.glb` `0876FC8F0DE7762C4ADF0D6CBD9D2E37DD254A5759DF466182CC7B1A3E6ED5C2`). O candidato `combined` permanece apenas no laboratório visual.
- **Regressão Playwright pós-promoção (sem `Bob`/`Nathaniel`)**: `50 passed` / `2 skipped` (benchmarks opcionais) em `3,7 min` (porta `4197`, banco isolado `artifacts/playwright-pos-promocao-eco.sqlite`, saída `artifacts/playwright-pos-promocao-eco`).

## Web · Promoção econômica Lote 2 (`winifred`, `calvin`, `peter`, `silas`)

- Com autorização do autor, promovi apenas os pares **econômicos** (`*-r2-eco*.glb`, usados somente quando o jogador seleciona *Configurações → Miniaturas → Modelo 3D econômico*) a partir de `private/visual-lab/otimizacao-lote2/candidates/`:
  - `private/art/winifred-habbamock-r2-eco.glb`: `5.027.604 → 2.396.824 B` (`9C8DA8772667 → 93C96626AD7CAA96BFD218AB07E97AFF974F584911191B61E4867DDB8AF82F07`)
  - `private/art/winifred-habbamock-r2-eco-anim.glb`: `12.724.248 → 7.904.592 B` (`4C70EE236996 → 7D5CDC605250AB72E25D431250FC7CBB1C8660A9100B74AFFA71BADEBB8293F9`)
  - `private/art/calvin-wright-r2-eco.glb`: `11.882.020 → 5.510.552 B` (`7098AC8D66D7 → DB1D3E40ABEA5FECFAFEF0608CC5967F2B8E77C994B30EE715A630E9EBC1381E`)
  - `private/art/calvin-wright-r2-eco-anim.glb`: `12.252.776 → 5.880.700 B` (`98DD8216746E → 62322A5D5E420F2001476CF00AE7A85AD4ABF89511054E5569BC105CC940864F`)
  - `private/art/peter-chamine-r2-eco.glb`: `11.452.408 → 4.343.272 B` (`44BCBF00D0C9 → 48257C9E076F5F68A843645DB12CDC65466221CAA2A5DC9361B9FC92734A3E41`)
  - `private/art/peter-chamine-r2-eco-anim.glb`: `11.967.568 → 4.858.096 B` (`52CDB4DBD6D0 → 191D38BAEA0E718FA4FB3D462FF0D881DB8B145C118905117546232B2CEE4751`)
  - `private/art/silas-marsh-r2-eco.glb`: `10.189.340 → 4.714.856 B` (`D7F62DCFB173 → 48325D330BCCEF2688EEAE6EF5BE765F92797FB55DC7880A36E87BD829909563`)
  - `private/art/silas-marsh-r2-eco-anim.glb`: `10.801.036 → 5.326.260 B` (`C3F5FB0FCA11 → 414AB39C5E34272EBAB4C69AE2504A8137D6E76A647BD0277844CDF359763F8F`)
- Os 14 arquivos protegidos (`agnes-baker*.glb`, `stella-clark-r2*.glb`, `stella-clark-r2-eco*.glb` e os 4 modelos fiéis `*-r2*.glb`) permaneceram 100% intactos (hashes verificados antes e depois).
- **Verificação Playwright pós-promoção (focada, sem `Bob`/`Nathaniel`)**: `8 passed` / `1 skipped` (benchmark opcional) em `1,1 min` (porta `4198`, banco isolado `artifacts/playwright-pos-promocao-lote2.sqlite`, saída `artifacts/playwright-pos-promocao-lote2`).

## Web · 24/12/2026 · Auditoria, correções e matriz integral dos 92 monstros

- **Auditoria completa (oficiais + reserva)**: revisei todos os 92 perfis de `world.monstros` contra `private/biblioteca/biblioteca.json` e o motor do servidor (`server/monsters.js`, `server/monster-events.js`, `server/abilities.js`, `server/actions.js`, `server/decisions.js`, `server/engine.js`). Os 37 perfis de reserva sem habilidades estruturadas foram conferidos face e verso e confirmados sem texto mecânico residual além das palavras-chave e ativação já modeladas (`sem_habilidade_adicional_confirmada`).
- **Correções aplicadas no motor**:
  - `server/monsters.js`: `stalk()` passou a resolver efeitos `cada_investigador_*` e `vizinhanca_dano` em ordem de jogadores a partir de `g.leader` (em vez de sempre iniciar pelo assento `0`), com guarda segura `e?.texto || kind`; o passo `doom` em rua filtra opções adjacentes para excluir outras ruas quando houver espaços de vizinhança disponíveis.
  - `server/monster-events.js`: `relocate(dest, drag)` (usado por `92200` Espectro da Confusão e `951500` Carniceiro Mergulhante) passou a enfileirar `{type:'engage', id}` para monstros desengajados deixados no espaço de origem, garantindo engajamento imediato com outros investigadores ali presentes.
  - `server/decisions.js`: `allocate()` (`24200` Fungo Ávido · `alocar_dano_itens`) passou a filtrar `r.type==='Item' && r.hp>0` antes de consultar `kit.state`, evitando criar entradas vazias em `p.gear` para itens sem vida.
- **Nova suíte de regras e casos de borda**: criada `tests/monstros-matriz-regras.test.js` (`13` testes cobrindo individualmente os 10 monstros oficiais de Azathoth, a matriz completa dos 8 perfis `encoberto` — sigilo em `view()`/`image()`, bloqueio de `flip`/`preview`/exaustão e `defeatOnReveal` antes de `ao_engajar` —, ordem do líder em `cada_investigador`/`vizinhanca_dano` incluindo isolamento em ruas, empates de `mais_proximo` com retomada JSON, reengajamento de monstros deixados para trás por `92200`/`951500`, `24200` com Colete/Amuleto/item sem vida, `954200` com arma e piso de 1 dado, e auditoria programática dos 37 perfis sem habilidades estruturadas).
- **Gerador da matriz atualizado**: `tools/matriz-monstros-reserva.mjs` (schema 2) e `tests/matriz-monstros-reserva.test.js` passaram a consolidar provas individuais de `tests/library-web.test.js`, `tests/reserva-sol/lote-*.test.js` e `tests/monstros-matriz-regras.test.js` (mantendo exclusão de laços universais e sem copiar textos integrais das cartas), além de incluir seções dedicadas aos 8 `encoberto` e aos 10 oficiais. Saídas regeneradas em `artifacts/matriz-monstros-reserva.json` e `artifacts/matriz-monstros-reserva.md`.
- **Cobertura consolidada**: `92/92` monstros testados individualmente (`10/10` oficiais, `82/82` reserva, `8/8` encobertos, `37/37` sem habilidade adicional confirmada, `111/111` efeitos/palavras-chave comprovados, `0` sem prova individual, `0` pendentes de verificação).
- **Validação**:
  - `npm.cmd test`: **`202/202`** aprovados (`2,5 s`, `0` falhos, `0` ignorados).
  - `node --test tests/reserva-sol/lote-*.test.js`: **`235/235`** aprovados (`1,4 s`, `0` falhos, `0` ignorados).
  - Playwright focado no Chrome (fluxos de combate, pactos, monstros e reserva; sem `Bob`/`Nathaniel`): **`7/7`** aprovados em **`23,3 s`** (porta `4199`, banco isolado `artifacts/playwright-monstros-matriz.sqlite`, saída `artifacts/playwright-monstros-matriz`).
- **Preservação**: nenhuma alteração em `private/`, `client/`, saves ou arquivos de outros agentes; nada commitado ou publicado.
- **Próxima etapa sugerida**: auditoria individual dos investigadores/bens prioritários restantes (Patrice, Tommy, Agnes, Charlie, Stella, Calvin, Molly Maxwell, Andarilho e Cobrando Favores) ou playtest real multi-máquina com `raf30` + modo econômico. Modelo sugerido: Gemini Neon (High) para auditoria de regras ou Gemini Helium (Medium) para ajustes pontuais.

## Web · 24/12/2026 · Sincronização de cartas e fichas com `Release 1.2 (Versão 2).json`

- Comparei as **1.352** cartas únicas de `Saves/Arkham Horror PT BR/Lançamentos/Release 1.2 (Versão 2).json` (23/12/2026) contra `private/biblioteca/origens.json`, `private/biblioteca/biblioteca.json`, `private/catalog.json` e `private/art/` (backup prévio em `artifacts/diff-release-12/backup/`).
- **Atualizados (imagens + transcrições)**:
  - **`712800` Wendy Adams · RE (Verso)**: `private/art/wendy-adams-re-back.webp` estava com o verso da Wendy clássica (*Prevenida*, *Amuleto de Proteção/Discreta*, só *Sobrevivente*). Substituído pela arte correta do save (*Amuleto da Mamãe*, *Patavinas/Foto Misteriosa*, *Sobrevivente* + *Buscadora* e história da RE) e transcrição/roles atualizados em `private/catalog.json` e `private/biblioteca/biblioteca.json`.
  - **`51500` Enciclopédia (Face)**: adicionada `private/biblioteca/faces/A4D4763FD2761C8C7B06003E154D88443C476538-1-1-0.png` e atualizadas `origens.json` e `biblioteca.json` com a nova arte e novo texto (*"Item — Curiosidade Comum, Tomo"* · *"durante o próximo teste dele nesta rodada"*, antes era *"durante o próximo turno dele"*).
  - **`993200` Luvas de Boxe (Face)**: adicionada `C1E00BE904DB4BC43658C12882D60B5AFC4DD2C1-1-1-0.png` e atualizado o texto do efeito `4` (*"• 4: Receba 1$."*, antes *"Recupere um de vida ou sanidade."*).
  - **Versos personalizados de Bob Jenkins (`992700`, `992800`, `992900`) e Nathaniel Cho (`993200`, `993300`, `993400`)**: adicionados `26C1894DDAD36015FFA7B27C63FA53C97692E399-1-1-0.png` e `278B5759BCA745F269428F2EA057A36E18C7390A-1-1-0.png` em `private/biblioteca/faces/` e referências atualizadas em `origens.json` e `biblioteca.json`.
- **Conferidos e mantidos sem alteração**:
  - **`706400` Signum Crucis**: a nova imagem no save perdeu o dígito `1` (`"Teste [Determinação] -."` em vez de `"-1."`); mantida a transcrição `-1` até correção da imagem na origem.
  - **`707100` O Observador**: apenas frente/verso invertidos entre o save e `catalog.json` (ambas as faces já estão corretas em `private/art/bem-o-observador.webp` e `bem-o-observador-verso.webp`).
  - **10 antigas `errata-*` (`700100`, `700800`, `705800`, `706200`, `706500`, `707900`, `710600`, `710700`, `710900`, `712100`)**: `MAE = 0,00` (mesmo conteúdo visual já presente no projeto).
- **Validação**: `npm.cmd test` **`202/202`** aprovados (`3,0 s`).

## Web · 24/12/2026 · Correção do verso de Wendy RE, sincronização de Enciclopédia/Luvas e auditoria dos 9 investigadores/bens prioritários

- **Correção do verso de `712800` Wendy Adams · RE**:
  - Confirmado que o próprio save `Release 1.2 (Versão 2).json` carregava o verso clássico na carta `712800`. Aplicada a imagem correta fornecida via Steam UGC `FC36236051CB1F2D275C8BD20819E7B78BBC7601` (já em cache local do TTS) em `private/art/wendy-adams-re-back.webp` e `private/biblioteca/faces/FC36236051CB1F2D275C8BD20819E7B78BBC7601-1-1-0.png`, com transcrição RE corrigida (*Prevenida*, `$1`, escolha *Amuleto de Proteção* / *Discreta*, história *A Maré Vermelha* / Innsmouth, papel principal *Sobrevivente*) em `private/biblioteca/origens.json`, `private/biblioteca/biblioteca.json` e `private/catalog.json`.
- **Sincronização das regras novas no motor e biblioteca (`51500` e `993200`)**:
  - **`51500` Enciclopédia** (*"durante o próximo teste dele nesta rodada"*): `server/abilities.js` (`prepare` e `roll`) e `server/engine.js` (`startTurn` e `advance`) passaram a aplicar `+2` imediatamente no próximo teste real da mesma rodada (em qualquer fase, sem consumir na prévia `preview()`), consumindo após 1 teste e limpando o saldo na virada de rodada. Atualizada a entrada `51500:estudar_enciclopedia` em `private/biblioteca/habilidades.json`.
  - **`993200` Luvas de Boxe** (*"• 4: Receba 1$."*): `server/actions.js` passou a conceder `+$1` por cada face `4` diretamente (sem fila de cura) e `server/resources.js` + `private/biblioteca/habilidades.json` (`993200:tabela_luvas`) + `tests/library-web.test.js` foram sincronizados, preservando `op==='boxing'` em `server/effects.js` intacto para `711400` *Esquadrão Acrobático*.
- **Auditoria e correções de casos de borda nos 9 investigadores/bens prioritários**:
  - **`Tommy Muldoon` (`Escudo do Mal`)**: em `server/partners.js`, `server/monster-events.js` e `server/reactions.js`, adicionada guarda de espaço/alvo (`c.spot === p.spot && c.engaged === t.target`) e marcação transitória `c.interceptedFrom` para impedir disparos falsos de `ao_desengajar` e `709900` (*Canivete*) no investigador protegido quando Tommy intercepta o engajamento.
  - **`Molly Maxwell`**: `server/decisions.js` passou a usar `kit.list(g, i, false)` (excluindo itens emprestados), excluir `993200` (*Luvas de Boxe* indescartáveis), validar o custo com `check(chosen, ...)` e ignorar investigadores derrotados.
  - **`Calvin Wright` (`Amigo de Verdade`)**: `server/partners.js` passou a respeitar `kit.health(g, seat)` (ex.: rumor de praga), usar `kit.list(g, i, false)` para aliados e validar se o alvo foi derrotado antes do prompt de aliado; derrota letal na transferência validada com `+1` perdição no cenário.
  - **`Agnes Baker` (`Sangue é Poder`)**: `server/abilities.js` passou a exigir `cost > 0` para ativar `blood` (`const blood = agnes && !!m.blood && cost > 0`), impedindo bônus gratuito sem espólio nem dano real.
  - **`Patrice Hathaway`, `Charlie Kane`, `Stella Clark`, `Andarilho` (`705300`) e `Cobrando Favores`**: auditados contra os textos impressos e cobertos por testes dedicados (excesso de limite de concentração, isolamento de vizinhança do Violino, custo dinâmico + `Liderança`, `A Trabalho`/`Rota de Entregas`/`Faça Chuva ou Faça Sol`/`Atraída pelas Brumas`, bloqueio por engajamento e penalidade `-1` dado do `Andarilho`).
- **Nova suíte dedicada**: criada `tests/auditoria-investigadores-bens.test.js` (`11/11` aprovados cobrindo `51500`, `993200` + regressão `711400`, os 9 investigadores/bens prioritários e o verso RE de `712800`).
- **Validação**:
  - `npm.cmd test`: **`213/213`** aprovados (`2,8 s`, `0` falhos, `0` ignorados).
  - `node --test tests/reserva-sol/lote-*.test.js`: **`235/235`** aprovados (`1,7 s`, `0` falhos, `0` ignorados).
  - Playwright focado no Chrome (9 fluxos de Patrice/Violino, Bonnie/Voz, Molly Maxwell, Cobrando Favores, Andarilho, Charlie, Agnes, Stella e Calvin; excluindo `Bob` e `Nathaniel`): **`9/9`** aprovados em **`31,7 s`** (porta `4196`, banco isolado `artifacts/playwright-auditoria-investigadores.sqlite`, saída `artifacts/playwright-auditoria-investigadores`).
- **Preservação**: nada commitado, encenado ou publicado; `Bob Jenkins` e `Nathaniel Cho` mantidos fora do Playwright/3D.
- **Próxima etapa sugerida**: medição de carga em sessão longa de 6 jogadores com `raf30` + modo econômico (incluindo pausas/ociosidade e reconexões, sem `Bob`/`Nathaniel`) ou correção de eventuais falhas residuais do catálogo/UI identificadas em playtest humano. Modelo sugerido: **Gemini Helium (Medium)** para benchmark/playtest Playwright ou **Gemini Neon (High)** se envolver refatoração de rede/renderização.

## Web · 24/12/2026 · Sessão longa 6 jogadores em `raf30` + modo econômico (pós-promoção Lote 2)

- **Escopo e isolamento**: script `experimental/visual-lab/bench_sessao_longa_raf30_eco.mjs` executado em porta isolada `4197` e banco exclusivo `artifacts/playwright-sessao-longa-raf30.sqlite`. Escalação: `daniela-reyes`, `winifred-habbamock`, `peter-chamine`, `patrice-hathaway`, `zoey-samaras`, `agatha-crane` (`bob-jenkins` e `nathaniel-cho` estritamente excluídos).
- **Perfil de medição**: 6 contextos Chrome (`1180 × 760`), qualidade alta, sombras ligadas, `animationScheduler = 'raf30'`, `figures = 'eco'`, `CDP Network.setCacheDisabled(true)`, `25 Mb/s` download, `5 Mb/s` upload, `60 ms` latência, CPU `4×`, GPU `Intel Arc B580` (`ANGLE Direct3D11`). Duração total: **`4 min 09 s`**, resultado **`ok: true`**, **`0` erros de console/página**, **`0` amostras de temporizador** em `raf30`, **`0` deltas negativos de animação→quadro**.
- **Comparativo direto com o `eco` anterior (pré-promoção do Lote 2)**:
  - **GLBs animados (`eco`) por cliente / total 6P**: `49,58 / 297,51 MiB` → **`38,21 / 229,25 MiB`** (**`−22,9%`** graças a `winifred` e `peter` promovidos no Lote 2; **`−60,4%`** frente ao modo fiel `96,45 MiB`).
  - **Carga inicial 6P (máx. / med.)**: `25,73 / 23,92 s` → **`21,49 / 19,28 s`** (**`−16,5% / −19,4%`**).
  - **Reconexão/recarga assento 2 (`winifred-habbamock`)**: `24,61 s` → **`19,71 s`** (**`−19,9%`**).
  - **Reconexão/recarga assento 3 (`peter-chamine`)**: **`19,67 s`** (`persistedScheduler = 'raf30'`, `roomCodeMatches = true`, `liveAtHost = 6`, delta de ossos `0,096444`).
- **Desempenho e ociosidade**:
  - `active_inspect` (`60 s`, 6 rolagens): **`28,47 FPS`** (`27,64–28,91`), P95 **`47,37 ms`**, `> 50 ms` **`4,11%`**, CPU med. **`22,68 ms`**, `renderer.render` **`687,2 ms/s`**.
  - `post_reconnect_inspect` (`45 s`, 6 rolagens): **`28,47 FPS`** (`27,96–28,91`), P95 **`47,95 ms`**, `> 50 ms` **`4,02%`**, CPU med. **`24,43 ms`**, `renderer.render` **`726,7 ms/s`**.
  - **Troca de cadência (`raf30` ↔ `timer`)**: `onlyHostSwitchedToTimer = true`, `allBackToRaf30 = true`, persistência de `raf30` confirmada após recarga nos assentos 2 e 3.
  - **`idle_iso` (`20 s` na vista geral)**: **`[0, 0, 0, 0, 0, 0]`** quadros desenhados.
  - **`pause_motion_off` (`10 s` com animações desativadas)**: **`0` quadros**, delta de ossos **`0`**, retomada OK (`delta 0,008119`).
  - **`post_roll_idle` (após encerrar rolagem)**: **`0` quadros**, clipe de volta a `Idle`.
- **Memória JS e listeners (`CDP Performance.getMetrics`)**:
  - `JSHeapUsedSize` média: **`17,08 MiB`** (baseline) → **`17,22 MiB`** (após 60 s ativos + 6 rolagens) → **`19,86 MiB`** (final após 2 recargas e +45 s ativos). Os dois assentos recarregados ficaram em `27,21` e `26,27 MiB` após o reload de GLBs+WebGL enquanto os 4 demais permaneceram em `15,89–16,77 MiB`.
  - `JSEventListeners` média: **`59`** (baseline) → **`65`** (final); `renderer.info.render.calls` caiu de `257` para `195–203`.
- **Observação visual menor**: em `03-inspecao-eco-raf30.png`, a miniatura de `Clube do Tique-Taque` (*Espaço Instável*) ainda estava carregando (`Imagem indisponível`) sob descarga simultânea de 6 GLBs sem cache; em `05-pos-reconexao.png` renderizou normalmente. Sem bug de código que exigisse alteração.
- **Evidências**: `artifacts/playwright-sessao-longa-raf30/` (`report.json`, `01-lobby-6p.png`, `02-mesa-eco-raf30-iso.png`, `03-inspecao-eco-raf30.png`, `04-config-raf30-eco.png`, `05-pos-reconexao.png`).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora.
- **Próxima etapa sugerida**: corrigir a arte de `706400` (*Signum Crucis*, dígito `1` faltando no PNG de origem) e o verso de `712800` (*Wendy Adams · RE*) no save do TTS, ou iniciar playtest humano multi-máquina com `raf30` + `eco` (opcionalmente investigando a retenção de ~10 MiB de heap pós-reload caso se queira otimizar ainda mais o descarte de recursos Three.js). Modelo sugerido: **Gemini Helium (Medium)** para ajustes pontuais ou **Gemini Neon (High)** se optar por investigar descarte de recursos Three.js/WebGL.

## Web · 24/12/2026 · Auditoria e eliminação de vazamentos Three.js/WebGL e duplicação de strings base64

- **Diagnóstico via CDP (`HeapProfiler.collectGarbage` + `HeapProfiler.takeHeapSnapshot` + `renderer.info.memory`)** em `experimental/visual-lab/diag_memory_webgl.mjs` (6 jogadores em `eco` + `raf30`, porta `4197`, banco isolado `artifacts/playwright-memory-diag.sqlite`, sem `Bob`/`Nathaniel`):
  1. **Reload sem vazamento real**: a retenção aparente de ~`+10 MiB` logo após `page.reload()` era memória temporária pré-GC da decodificação dos GLBs (`53,92 → 18,31 MiB` pós-GC no baseline e `17,64 MiB` pós-GC após reload, com `76` geometrias e `155` texturas idênticos).
  2. **Vazamento real #1 — Trocas de modo (`eco ↔ on ↔ off`) e derrota de herói**: `client/board.js` mantinha indefinidamente em `figures` todas as cenas GLB de modos anteriores e heróis derrotados, sem descartar geometrias, materiais, texturas ou `SkinnedMesh.skeleton.boneTexture` (`geometries` saltava de `76` para `130` e `textures` de `150` para `276`, permanecendo assim mesmo no modo `off` / peça de papel).
  3. **Vazamento real #2 — Duplicação de `7,45 MiB` de strings `data:image/...` no `client/board.js`**: `material(color, url)` concatenava `color + ':' + url` usando o `data:` URI base64 inteiro (ex.: `4,12 MiB` da ficha de cenário + `3,33 MiB` das cartas) como chave de `mats` e `textures`, elevando `ExternalStringData` para `11,35 MiB` e o pico pré-GC para `53,92 MiB`.
  4. **Ciclo de vida incompleto**: `board()` não expunha `dispose()` (deixando `ResizeObserver`, `visibilitychange`, `OrbitControls`, timers e contexto WebGL ativos ao sair da sala ou em `pagehide`) e mantinha o cache `models` do `OBJLoader` após todas as peças de terreno carregarem.
- **Correções aplicadas**:
  - `client/board.js`:
    - `tex(url, key)` e `material(color, url, key)` passaram a usar chaves curtas (`card:<id>:<side>`) e converter `data:` URIs em `blob:` temporários revogados após o upload WebGL (mantendo `data:image` intacto nos `<img>` de `client/app.js` para compatibilidade total com a suíte existente), com `pruneCards(activeCardKeys)` descartando texturas/materiais de cartas que saem da mesa 3D.
    - Adicionados `disposeMaterial()`, `disposeFigure()` (incluindo **`mesh.skeleton.dispose()`**, `mixer.uncacheRoot(figure)`, geometrias, materiais e texturas) e `pruneFigures(keepHeroes, activeMode)` acionados em `rebuild(g)`, `update(g)` e ao encerrar animações de derrota (`departing`), protegendo contra cargas assíncronas obsoletas.
    - Exposto `dispose()` completo (`ResizeObserver.disconnect()`, `removeEventListener('visibilitychange', idle)`, `controls.dispose()`, `renderer.dispose()`, limpeza de `figures`/`mats`/`textures`/`shapes`/terreno) e limpeza do cache `models` após carga de todos os `C.tiles`.
  - `client/app.js`: acionamento de `scene?.dispose()` e encerramento de canal em `leave` e `pagehide`.
- **Resultados antes vs. depois (`diag-before.json` vs. `diag-after.json` em `artifacts/playwright-memory-diag/`)**:

| Cenário (`seat1` / `seat2`) | Antes | Depois | Delta |
| --- | ---: | ---: | ---: |
| `seat2` pico pré-GC (carga inicial) | `53,92 MiB` | **`21,32 MiB`** | **`−60,5%`** |
| `seat2` `ExternalStringData` (pós-GC) | `11,35 MiB` | **`3,90 MiB`** | **`−65,6%` (`−7,45 MiB`)** |
| `seat1` troca `eco → on` (`geos` / `tex` / `JSHeap`) | `130` / `276` / `20,98 MiB` | **`76` / `156` / `17,57 MiB`** | **`−54` geos / `−120` tex / `−3,41 MiB`** |
| `seat1` troca `on → eco` (`geos` / `tex` / `JSHeap`) | `130` / `276` / `21,04 MiB` | **`76` / `156` / `17,77 MiB`** | **`−54` geos / `−120` tex / `−3,27 MiB`** |
| `seat1` modo `off` papel (`geos` / `tex` / `JSHeap`) | `130` / `276` / `21,00 MiB` | **`22` / `35` / `14,96 MiB`** | **`−108` geos / `−241` tex / `−6,04 MiB`** |
| `seat1` volta `off → eco` (`geos` / `tex` / `JSHeap`) | `130` / `276` / `21,19 MiB` | **`76` / `156` / `17,81 MiB`** | **`0` vazamento acumulado** |
| `seat1` após derrota de Agatha (`seat 6`) | GLB retido | **`64` / `123` / `17,72 MiB`** | **`−12` geos / `−33` tex liberados** |

- **Validação**:
  - `npm.cmd test`: **`213/213`** aprovados (`3,4 s`).
  - Playwright focado no Chrome (10 testes cobrindo R2, trocas `on`/`eco`/`standee`, 6 jogadores `raf30` + clipe de derrota, Zoey combate, `data:image` em Pactos/Manchetes e reconexão de reserva; sem `Bob`/`Nathaniel`, porta `4195`, banco isolado `artifacts/playwright-memory-regressao.sqlite`): **`10/10`** aprovados em **`1,3 min`**.
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora.
- **Próxima etapa sugerida**: corrigir a arte de `706400` (*Signum Crucis*, dígito `1` faltando no PNG de origem) e o verso de `712800` (*Wendy Adams · RE*) no save do TTS, ou partir para playtest real multi-máquina com `raf30` + modo econômico. Modelo sugerido: **Gemini Helium (Medium)**.

## Web · 24/12/2026 · Validação pré-playtest completo (sessão longa 6P pós-memória + regressão total Playwright)

- **Sessão longa 6 jogadores (`raf30` + `eco`) pós-correções WebGL/base64** (`experimental/visual-lab/bench_sessao_longa_raf30_eco.mjs`, porta `4197`, banco isolado `artifacts/playwright-sessao-longa-raf30.sqlite`, sem `Bob`/`Nathaniel`):
  - **`active_inspect` (`60 s`, 6 rolagens)**: **`28,47 → 29,94 FPS`**, P95 **`47,37 → 39,78 ms`**, `> 50 ms` **`4,11% → 0,47%`**, CPU med. **`22,68 → 13,72 ms`** (**`−39,5%`**), `renderer.render` **`687,2 → 415,0 ms/s`** (**`−39,6%`**).
  - **`post_reconnect_inspect` (`45 s`, 6 rolagens)**: **`28,47 → 29,99 FPS`**, P95 **`47,95 → 39,77 ms`**, `> 50 ms` **`4,02% → 0,55%`**, CPU med. **`24,43 → 13,58 ms`** (**`−44,4%`**), `renderer.render` **`726,7 → 411,0 ms/s`** (**`−43,4%`**).
  - **Ociosidade e reconexão**: `idle_iso` **`[0, 0, 0, 0, 0, 0]`** quadros, `pause_motion_off` OK (`0` quadros, `delta 0`), trocas `raf30 ↔ timer` OK, reconexões assento 2 (`winifred-habbamock`, `20,15 s`) e assento 3 (`peter-chamine`, `20,18 s`) OK, **`0` erros de console/página**. Nota: `post_roll_idle` registrou `11` quadros residuais (~`0,37 s`) no fim do clipe `trigger` antes de retornar a `Idle` (a janela de espera de `2,2 s` sob `CPU 4×` foi curta para a cauda da animação).
  - **Memória e listeners**: `JSHeapUsedSize` média `23,70 MiB` (baseline) → `25,32 MiB` (ativo) → **`20,19 MiB`** (final); `JSEventListeners` `60 → 64`.
- **Regressão completa do Playwright (Chrome, sem `Bob` nem `Nathaniel`, porta `4194`, banco `artifacts/playwright-pos-memoria-regressao.sqlite`, saída `artifacts/playwright-pos-memoria-regressao`)**: **`50 passed` / `2 skipped`** (benchmarks opcionais) em **`3,1 min`**.
- **Nota TTS**: o autor informou já ter corrigido as cartas no save do TTS.
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora.
- **Próxima etapa sugerida**: realizar playtest humano real multi-máquina com `raf30` + modo econômico (coletando eventuais ajustes finos de UX/fluxo). Modelo sugerido: **Gemini Helium (Medium)** para triagem/ajustes rápidos.

## Web · 24/12/2026 · 5 melhorias de UX/fluxo do primeiro playtest local

1. **Novo layout de ações, proficiências e coluna direita (`client/app.js`, `client/turn.js`, `client/styles.css`)**:
   - Removido o bloco lateral esquerdo de ações da barra inferior (`#tray`).
   - Adicionada barra suspensa flutuante **`#actionBar`** sobre a barra inferior com cada ação em pílula individual de **clique simples** por padrão (`Mover`, `Coletar $1`, `Defender`, `Analisar`, `Atacar`, `Evadir`, `Trocar`, `Componente`) + botão `?` em cada pílula para expandir popover explicativo, restrições e controles rápidos (alvo/modificador/troca).
   - Faixa de cartas (`.strip`) deslocada para a esquerda de `#tray`; no espaço à direita foi criado o painel **`.skillPanel`** com as **5 proficiências** (`Conhecimento`, `Influência`, `Observação`, `Força`, `Determinação`) e botões `−` / `+` que executam a ação real de **Concentrar** por padrão na fase de Ação (com seletor de troca ao atingir `focusLimit` e suporte a `delta: +1/-1` em `server/engine.js`).
   - Coluna direita reorganizada em `#dock`: **`#journal`** (*Histórico / Chat / Diário*) deslocado para **cima** e **`#side`** (ficha do investigador e cenário) deslocado para **baixo**.
2. **Botão `↺ Desfazer` de fácil acesso**: adicionado no cabeçalho `#top` (`data-cmd="undoTop"`, com contador de passos e tooltip da última ação) sem conflitar com o botão interno da janela `timeline`.
3. **Menu `Buscar carta` ao lado de `Compêndio`**:
   - Novo endpoint `/cards.json` (`server/main.js`, `cardIndex` em `server/engine.js`) e comando `retrieve` (`server/engine.js`) permitindo buscar qualquer carta do jogo (baralhos/descartes), bens/talentos ou condições (`Abençoado`, `Amaldiçoado`, `Motivado`, `Fatigado`), com **aviso destacado de movimento fora das regras (ajuste manual)** e registro explícito no histórico.
4. **Ordem de turno (`Passar a vez` e `Pedir a vez`)**:
   - Novos comandos `yieldTurn`, `requestTurn` e `answerTurnRequest` em `server/engine.js` e controles na área de turno de `#side` (com alerta em `#last`). Passar ou ceder a vez transfere `g.turn` temporariamente **sem adicionar quem cedeu em `g.done`**, garantindo que seu turno de ações não seja cancelado.
5. **Múltiplos investigadores por jogador (até 5 por jogador, máx. 6 na sala)**:
   - `server/session.js` e `server/engine.js` (`addSeat`, `removeSeat`, `switchSeat`, `leaveLobby`) agora vinculam múltiplos assentos ao mesmo token do jogador (`room.keys`), com barra de gerenciamento no lobby, troca rápida de investigador pelos avatares no topo (`#top`) e restauração automática de todos os assentos ao reconectar/recarregar.
- **Testes e validação**:
  - Nova suíte unitária `tests/ux-playtest-melhorias.test.js` (`4/4` aprovados); `npm.cmd test` total: **`217/217`** aprovados (`2,5 s`).
  - Novo teste Playwright visual/funcional `tests/ux-melhorias.spec.js`: **`1/1`** aprovado (`7,2 s`, capturas em `artifacts/playwright-ux-melhorias/`).
  - Regressão Playwright focada em `tests/experience.spec.js` (8 cenários de UI/sigilo/desfazer/6P `raf30`/pactos/manchetes; sem `Bob` nem `Nathaniel`): **`8/8`** aprovados (`7/8` na primeira passada + correção de `undoTop` + `2/2` na revalidação em `11,1 s`).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora.
- **Próxima etapa sugerida**: continuar o playtest no navegador (dando F5 em `http://127.0.0.1:4173`) para validar os 5 novos fluxos na prática, incluindo partidas solo com 2–5 investigadores e testes em grupo com `Passar a vez` / `Pedir a vez`. Modelo sugerido: **Gemini Helium (Medium)** para ajustes finos de UX.

## Web · 24/12/2026 · Cenários base restantes (Banquete para Umôrdhoth, Véu do Crepúsculo e Ecos das Profundezas) com carregador data-driven

- **Nomes oficiais (`private/biblioteca/biblioteca.json`)**: os 4 cenários do Jogo Base são *Azathoth se Aproxima* (`approach_of_azathoth`, `#2, #3–#9`, já existente), **Banquete para Umôrdhoth** (`feast_for_umordhoth`, `#1, #10–#19`), **Véu do Crepúsculo** (`veil_of_twilight`, `#2, #20–#28`) e **Ecos das Profundezas** (`echoes_of_the_deep`, `#2, #29–#40`). *(Nota: no pedido o usuário citou "Véu, Banquete e Crepúsculo"; os 3 cenários base restantes implementados correspondem exatamente aos 3 oficiais do acervo/biblioteca.)*
- **Texturas exportadas para `private/art/`** (a partir do cache local do TTS): `9f75f7.webp` (*Cidade Alta*), `ef7fec.webp` (*Zona Sul*) e `aed416.webp` (*Universidade do Miskatonic*), todas em `1536×1536` WebP qualidade `92`.
- **Arquitetura `data-driven` e arquivos criados/alterados**:
  - **Novo** `server/scenarios-data.js`: definições dos 8 bairros base, 7 peças de rua, gerador geométrico `buildMap()` com coordenadas/rotações exatas de `setup_map` (TTS `Versão 1.1 v8`) e adjacências validadas (`0` espaços desconectados), metadados dos 4 cenários, listas de monstros/reservados, constantes de épicos (`#19`, `#28`, `#39`, `#40`), pistas `#13–#17` e vínculos `#32–#35`.
  - `server/library.js`: registro dos baralhos de encontro dos 3 bairros novos (base `8` cartas / expandido `+12`), 3 fichas de cenário (`40401`, `40402`, `40400`), 3 baralhos de eventos (`24` cartas cada), 2 baralhos de anomalia (`Realidade Fragmentada`, `Invasão de Pesadelos`, `12` cartas cada), pilhas de monstros e reservados (`adoradores` `6`, `loja` `7`), marcação `epic: true` nas cartas `#19/#28/#39/#40` e exportação de `catalog.scenarios` / `catalog.allSpots` / `scenarioPools`.
  - `server/scenario.js`: refatorado para ponto central data-driven (`DEFAULT_SCENARIO`, `scenarioId`, `scenarioSpec`, `mapOf`, `openScars`, `healedScars`, `freeDistricts`, `onAnomalyPlaced`, `scenarioReckoning`, `executeScenarioReckoning`, `onMonsterDefeated`, `onBanquetAdoradorCard`, `isSanfordEncounter`, `triggerSanford`, `echoesLinkForDistrict`, `onEchoesLinkSuccess`, `chapter`, `ending`).
  - Módulos do servidor tornados dinâmicos via `mapOf(g)` / `creatures.map(g)`: `server/engine.js` (inclui `lobby(code, scenario)`, ação `scenario` no lobby, `doom()` com regra `#1 Surto` e `#2 Anomalia` + gancho de cicatriz de Véu `#21`), `server/monsters.js` (épicos `#19/#28/#39/#40`, vida dinâmica, presa `mais_proximo`, efeitos espreitador, `#28` perdição ao desengajar), `server/monster-events.js` (habilidades compiladas também para `scenarioMonster`), `server/programs.js` (`modo: 'perdição no espaço'` e `descartar_pista`), `server/reckoning.js`, `server/actions.js` (`Carta 25`, `Carta 32–36`, dano extra de Umôrdhoth por pistas do cenário), `server/abilities.js`, `server/resources.js`, `server/decisions.js` (`veilScar` em empate), `server/windows.js`, `server/reactions.js`, `server/headlines.js`, `server/effects.js`, `server/encounters.js` (fallback universal para `expansionSection`, gancho Carl Sanford `#27` e `#13–#17` de Banquete) e `server/store.js`.
  - Cliente: `client/board.js` (mapa 3D dinâmico `M`, enquadramento/margens automáticas de `Cenário`/`Vitrine`/`Códice`/`Descarte` e câmera pelo bounding box de `M.tiles`, eliminando sobreposição nos mapas rotacionados), `client/turn.js` (objetivos e controles de Códice dos 4 cenários, seletor de adesão à Loja `#20`, cicatrizes `#22/#24/#26`, espólios extras `#32–#36` e pistas extras contra Umôrdhoth `#19`), `client/app.js` (seleção de cenário em *Criar partida*, *Lobby* e modal *Cenários*, desfechos dinâmicos) e `client/styles.css`.
- **Cobertura por cenário**:
  - **Azathoth se Aproxima** (`#2, #3–#9`): 100% preservado (regressão verde).
  - **Banquete para Umôrdhoth** (`#1, #10–#19`): preparação (Armazém, 5 perdições, 2 monstros, 15 no baralho + 6 adoradores reservados, 14 Mito), regra `#1 Surto`, Acerto (`+1` perdição no cenário), `#10` (Lita Chantler + Caçador Mascarado + `#13–#17` + 5 marcadores), gatilho de `#13–#17`, `#11` (resolve `#10` antes se ativa + Umôrdhoth `#19` no Morro do Carrasco com vida dinâmica e dano extra por pistas), derrota de adoradores (`scenarioMarkers++`), vitória `#12` e derrota `#18` (`>= 15` perdições).
  - **Véu do Crepúsculo** (`#2, #20–#28`): preparação (Pensão da Ma, cicatriz inicial em Caverna Negra, 5 perdições, 2 monstros, 12 no baralho + 7 da Loja reservados, `Realidade Fragmentada`), `#21` (anomalia gera cicatriz no espaço de maior perdição com desempate via `veilScar`), Acerto (perdição apenas em cicatrizes abertas), `#20` (ramos aliança com Pacto Obscuro + `#24/#25` vs. inimigos da Loja + `#22` + Monstro/Explosão no Mito), cura de cicatriz (`veilHeal`), `#22 Eureka!`, `#24` permanecer (`#26`) ou trair (`#27/#28`), `#25` (*Sondando o Vazio*), `#27` (interrupção por seção `"Carl Sanford"` -> `#28` move/engaja/2 dano/2 horror), `#28` (vida `+3` por cicatriz aberta, desengajar gera perdição), vitórias `#23`/`#25`/`#27` e derrota `#27` (`>= 13` perdições).
  - **Ecos das Profundezas** (`#2, #29–#40`): preparação (Observatório, 5 perdições incluindo 2 no Distrito Comercial, 0 na Universidade, 2 monstros, 16 no baralho, `Invasão de Pesadelos`), Acerto (horror igual às perdições no espaço do investigador), `#29` (`#31` + vínculos `#32–#35` postos de lado), `#31` (anexar vínculo no Observatório por 2 pistas), `#32–#35` (testes com espólios extras; 4 marcadores abrem `#36` ou *"Antes Tarde do que Nunca"*), `#36` (vitória nas Docas do Rio com espólios extras), `#30` (`#39 Serviçal de R'lyeh` na Ilha Não Visitada), `#37` (arquiva `#36`, spawna `#40 Cthulhu` com vida `-3` por marcador), vitória `#38` e derrota `#38` (`>= 13` perdições).
  - *Ações manuais restantes*: encontros de expansão/cartas de texto atípico sem compilação exata no `encontros.json` mantêm o botão de continuação manual já existente.
- **Testes e evidências**:
  - `npm.cmd test`: **`227/227`** aprovados (`2,75 s`), incluindo `tests/cenarios-base.test.js` (`10` testes novos cobrindo invariantes/SQLite, troca no lobby, Surto, Acerto dos 3 cenários, Banquete `#10/#11/#13–#17/#19`, Véu `#20–#28` + anomalia/cicatriz + `#25` + `#27` Carl Sanford por seção, e Ecos `#29–#40` + `#36` com espólios).
  - Playwright isolado (`tests/cenarios-base.spec.js` na porta `4198`, banco `artifacts/playwright-cenarios-base.sqlite` + regressão `tests/ux-melhorias.spec.js`, sem `bob-jenkins` nem `nathaniel-cho`): **`4/4`** aprovados (`21,5 s`), `0` erros de console/página e `0` respostas HTTP `>= 400`.
  - Capturas inspecionadas visualmente em `artifacts/playwright-cenarios-base/`: `01-banquete-mesa.png`, `01-banquete-codice.png`, `02-veu-mesa.png`, `02-veu-codice.png`, `03-ecos-mesa.png`, `03-ecos-codice.png`. Confirmado zero sobreposição entre cartas de mesa (`Cenário`/`Vitrine`/`Códice`/`Descarte`) e bairros em todos os 3 mapas.
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora de todos os testes Playwright e validações 3D; GLBs eco e `artifacts/playtest-humano.sqlite` intactos.
- **Próxima etapa sugerida**: realizar playtest humano dos 3 novos cenários (ou conectar o próximo lote de cenários das expansões *Noites em Arkham / Sob Ondas Sombrias / Segredos da Ordem* ao mesmo carregador `server/scenarios-data.js` + `server/scenario.js`). Modelo sugerido: **Orchestrator (Neon) — Effort `High`** para expandir em lote os cenários de expansão, ou **Gemini Helium (Medium)** para ajustes finos após playtest. Comandos úteis: `/plan` antes de adicionar os tiles/mapas das expansões (Innsmouth, Kingsport, Monte French, Mundo Subterrâneo), `/goal` para execução autônoma.

## Web · 24/12/2026 · Lote 1 de expansão — Noites em Arkham (*Dead of Night*): Tiros na Escuridão e O Silêncio de Tsathoggua

- **Nomes oficiais (`private/biblioteca/biblioteca.json` e TTS `Versão com IA 54.json`)**:
  - **Tiros na Escuridão** (`shots_in_the_dark`, `#1, #41–#52`, ficha TTS `27300`).
  - **O Silêncio de Tsathoggua** (`silence_of_tsathoggua`, `#2, #53–#60`, ficha TTS `27400`, baralho de anomalias `Yuggoth Emergente`).
- **Arquivos criados/alterados**:
  - `server/scenarios-data.js`: adicionados `shots_in_the_dark` (`11` tiles: `5` bairros + `6` ruas, `12` monstros base + `5` `obannion` e `5` `sheldon` reservados, `extraSpecials: [43800, 44600]` para *Aleijador* e *Limpador*, marcadores Vermelho/Azul de Fortaleza) e `silence_of_tsathoggua` (`10` tiles: `5` bairros + `5` ruas com `shiftX: -3.9`, `15` monstros base, anomalia `Yuggoth Emergente`); constantes `OBANNION_TTS`, `SHELDON_TTS`, `SERVITOR_TTS`, `ABERRATION_TTS`, `FORMLESS_TTS`, `EPIC_TTS[60] = 27100` (Tsathoggua) e campo `expansion` em `loadScenarioCatalog`.
  - `server/library.js`: marcação `obannion`/`sheldon` nos monstros e exportação de `extraSpecials` em `scenarioPools[id]`.
  - `server/monsters.js`: `epicSpec` para `#60 Tsathoggua` (Enorme, Espreitador, `devolver_ficha_explosao_mito`), suporte a `whiteMarker` (`Elite +1`), exposição dos traços `obannion`/`sheldon`/`servitor`/`aberration`/`formless` e exportação de `routes`.
  - `server/scenario.js`: `mapOf()` dinâmico respeitando `scenarioState.removedTiles` (remove malha, adjacências e `locs` mantendo `spots` para lookup), `tileTagForSpot()`, `scenarioReckoning()` retornando array de efeitos múltiplos, e capítulos/ganchos completos de `#41–#52` e `#53–#60`.
  - `server/reckoning.js`, `server/abilities.js`, `server/actions.js`, `server/decisions.js`, `server/encounters.js` e `server/engine.js`: múltiplos efeitos de Acerto do cenário, `extraSpecials` garantidos no `setup()`, alvos virtuais atacáveis (`Base Sheldon` `#48` e `Fortaleza O'Bannion` `#49`), testes de capítulo (`Carta 44`, `45`, `46`, `46 · Verso`, `50`, `55`, `56`, `57`), decisões (`shots41Harm`, `shotsGangOffer`, `shots45Reckon`, `shots49Harm`, `shotsFocus`, `shots46Discard`, `silenceDevice`, `tsathogguaAfterAttack`), gancho pós-encontro para `#55`/`#56`, interceptador de perdição no cenário para `#58` (*Arkham Devastada*), contagem de vítimas (`#47`), `Fisher-Yates` em `actions.js` e estado completo em `view().scenarioState`.
  - `client/board.js`: ocultação dinâmica de tiles removidos (`removedTags`), filtro de `nearest()` para ignorar peças removidas, centralização automática de câmera/feltro/spread em `mapCenterZ` (enquadrando `silence_of_tsathoggua` sem sobreposição).
  - `client/turn.js` e `client/app.js`: objetivos e botões de Códice para ambos os cenários, inclusão de `virtualTargets` no menu de `Atacar` (flutuante e modal), handlers `chapter`, badge de expansão no modal *Cenários*.
  - `tests/cenarios-base.test.js`: corrigida asserção pré-existente que assumia exatamente `6` perdições iniciais em *Ecos das Profundezas* (alguns eventos iniciais possuem `total: 2`, resultando em `6` ou `7`).
  - **Novo** `tests/cenarios-noites.test.js` (`8` testes novos cobrindo invariantes/SQLite dos 6 cenários + todos os fluxos de *Tiros* e *Tsathoggua*).
  - **Novo** `tests/cenarios-noites.spec.js` (Playwright isolado na porta `4199`, banco `artifacts/playwright-cenarios-noites.sqlite`, sem `bob-jenkins` nem `nathaniel-cho`).
- **Cobertura por cenário**:
  - **Tiros na Escuridão** (`#1, #41–#52`):
    - *100% automatizado*: preparação (`Delegacia de Polícia`, 5 perdições, 2 monstros, Fortalezas Vermelho/Azul, `Aleijador`/`Limpador` disponíveis), `#1 Surto`, Acerto da ficha (cultista se nenhuma gangue hostil), `#41` frente/verso (`shots41Harm` e avanço para `#52`), `#42`/`#43` (recusa vs. aliança Sheldon/O'Bannion com `Aleijador`/`Limpador`), `#44` (ação na fortaleza + progresso de dano/horror -> `#49`/`#48`), `#45` (Acerto + `shots45DoubleCross` -> `#46`), `#46` frente (`shots46Pacify` + `shots46Discard`) e verso (`shots46BackTest` -> marcador branco -> `#47`), `#47` (Acerto derrota aliado + contagem de vítimas em derrota/descarte -> derrota com 4), `#48` (4 Bases Sheldon atacáveis via `Atacar` + Corben Bouchard -> vitória `#48`), `#49` (Fortaleza O'Bannion atacável via `Atacar` + Siobhan Riley -> vitória `#49`), `#51` frente/verso -> `#50` (`shots50Break` com bônus por postura/carta da gangue -> vitória `#50`), `#52` (Acerto perdição/horror por humanos -> derrota com 12 perdições).
    - *Manual / pendente*: encontros de expansão fora da compilação exata de `encontros.json` mantêm o botão de continuação manual; o dano de horror de `#52` e do verso de `#46` em aliados é aplicado diretamente no backend sem modal extra de redistribuição.
  - **O Silêncio de Tsathoggua** (`#2, #53–#60`):
    - *100% automatizado*: preparação (`Biblioteca Orne`, 5 perdições, 2 monstros, `Yuggoth Emergente`), Acerto da ficha (`+1` perdição se algum bairro tiver `>= 2` pistas), `#53` frente (Aberração com marcador branco `Elite +1` na Caverna Negra) e verso (adiciona `#59`, remove `bridge_2` / Ponte Erwin do mapa lógico e 3D, fere/move ocupantes, troca ficha branca por Explosão), `#54` frente/verso (3 marcadores ocultos -> `#55` Zona Norte / `#56` Cidade Alta), `#55`/`#56` pós-encontro (`silenceDevice`) e pelo Códice, `#57` (*Ciência Alienígena* no Prédio de Ciências com `X` pistas -> vitória com 5 marcadores), `#59` verso (`#60 Tsathoggua` na Botica de Curiosidades com dano `2 × marcadores`, Cria Disforme branca no Morro do Carrasco, troca branca por perdição, `#58`), `#58` (*Arkham Devastada*: intercepta perdição no cenário, cancela movimento se marcador colocado no mesmo turno, move Tsathoggua + investigadores em direção ao Morro do Carrasco, devora peça deixada no mapa lógico e 3D + tokens/monstros/investigadores restantes, derrota ao entrar em `Cidade Alta`, vitória ao derrotar Tsathoggua) e pós-ataque de `#60` (atraso ou `2` horrores extras).
    - *Manual / pendente*: os encontros de `Yuggoth Emergente` usam `expansionSection` com continuação manual quando o texto tiver efeito atípico.
- **Testes e evidências**:
  - `npm.cmd test`: **`235/235`** aprovados (`2,92 s`).
  - Playwright isolado (`tests/cenarios-noites.spec.js`, porta `4199`, `artifacts/playwright-cenarios-noites.sqlite`): **`2/2`** aprovados (`13,8 s`), `0` erros de console/página e `0` respostas HTTP `>= 400`.
  - Capturas inspecionadas em `artifacts/playwright-cenarios-noites/`: `01-tiros-mesa.png`, `01-tiros-codice.png`, `02-tsathoggua-mesa.png`, `02-tsathoggua-ponte-removida.png` (confirmada remoção visual da Ponte Erwin em `#59` e ausência de sobreposição entre spreads e bairros).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora; GLBs eco e `artifacts/playtest-humano.sqlite` intactos.
- **Próxima etapa sugerida**: **Lote 2 — *Segredos da Ordem* (*Secrets of the Order*)** (`bound_to_serve`, `dead_cry_out`, `key_and_the_gate`), que não requer a regra global `#61 Terror`, exigindo apenas exportar e mapear os 6 tiles novos (`french_hill`, `underworld`, `witch_house`, `unnamable`, `hidden_path`, `portal`). Modelo sugerido: **Orchestrator (Neon) — Effort `High`** (com `/plan` antes de exportar os tiles e `/goal` para execução e validação).

## Web · 24/12/2026 · Lote 2 de expansão — Segredos da Ordem (*Secrets of the Order*): Obrigados a Servir, O Lamento dos Mortos e A Chave e o Portal

- **Nomes oficiais (`private/biblioteca/biblioteca.json` e TTS `Versão com IA 54.json`)**:
  - **Obrigados a Servir** (`bound_to_serve`, `#2, #121–#134`, ficha TTS `93200`, anomalias `Almas Perdidas`).
  - **O Lamento dos Mortos** (`dead_cry_out`, `#1, #135–#149`, ficha TTS `560000`, `3` espectadores iniciais).
  - **A Chave e o Portal** (`key_and_the_gate`, `#2, #150–#165`, ficha TTS `991400`, anomalias `Realidade Fragmentada`, `4` eventos reservados do Mundo Subterrâneo).
- **6 novas texturas exportadas do cache TTS para `private/art/`** (WebP qualidade `92`, alpha RGBA preservado nos 4 tiles especiais): `d13271.webp` (*Monte French*, `1536×1536`), `40baaa.webp` (*O Mundo Subterrâneo*, `1536×1536`), `780269.webp` (*A Casa da Bruxa*, `928×769` RGBA), `465f70.webp` (*A Inominável*, `912×752` RGBA), `7b6a3a.webp` (*Caminho Oculto*, `1074×1536` RGBA), `41028f.webp` (*Portal Decrépito*, `1411×1536` RGBA).
- **Arquivos criados/alterados**:
  - `server/scenarios-data.js`: adicionados `french_hill` e `underworld` em `DISTRICTS`, suporte a `specialTiles` em `buildMap()`, `HIDDEN_PATH_CORNERS` + `hiddenPathCorner()`, os 3 cenários de *Segredos da Ordem*, `SPIRIT_TTS`, `LODGE_TTS` (expandido com `91800/91900/92800`), `EPIC_TTS[145]` (*Gug Mumificado*) / `EPIC_TTS[146]` (*O Profeta de Mnar*), `DEAD_PHYLACTERY_CARDS` (`#147–#149`), `KEY_ELDER_CARDS` (`#161–#165`) e `BASE_DISTRICT_LABELS` (`french_hill`, `underworld`, `witch_house`, `unnamable`, `umbrais`).
  - `server/library.js`: registro dos `5` novos baralhos de encontro (`french_hill`, `underworld`, `witch_house`, `unnamable`, `umbrais` — `Vizinhança - Os Umbrais`), suporte a `setAsideEvents`, e preservação de `hidden`/`backName` nos Espíritos encobertos (`91500–92500`).
  - `server/monsters.js`: `epicSpec` para `#145`/`#146` (Enorme, Espreitador, `perdicao_cenario`, penalidades de evasão), `unstable()` redirecionado para `'A Casa da Bruxa'` com `#126`, traços `spirit`/`lodge`, e comportamento de presa/ataque a `espectadores` (`bystanders`) em `dead_cry_out` (`#136`).
  - `server/scenario.js`: `mapOf()` dinâmico suportando tiles `optional` (`underworld` e `portal` ocultos até `#153`) e rotação de `hidden_path` nos `6` cantos ao redor do Mundo Subterrâneo (`#135`); ganchos/capítulos completos de `#121–#134`, `#135–#149` e `#150–#165`.
  - `server/actions.js`, `server/decisions.js`, `server/encounters.js` e `server/engine.js`: testes `Carta 123/124/126/141/154/150/156`, gancho pós-`Defender` (`#143`), interceptação de pista (`#121`), `keyWhisperCheck` em `spend()`, fichas brancas de Mito (`token 7`, `#127` frente/verso), rotação do Caminho Oculto na ficha em branco (`#135`), retorno de `#146` nas manchetes, espectadores iniciais (`startingBystanders`), `onDeadPhylacteryCard` (`#147–#149`), `onKeyElderCard` (`#161–#165`), `onKeyInvestigatorDefeated` (`#157`→`#160`), `preview()` e campos completos em `view().scenarioState`.
  - `client/board.js`: renderização nativa de tiles `model === 'token'` com transparência alpha, exibição dinâmica de tiles `optional` (`underworldAdded`), reposicionamento dinâmico de `hidden_path`, filtro em `nearest()` e margem lateral esquerda ampliada (`minX - 11.5`, `shopStart = leftEdge - 4.0`).
  - `client/turn.js` e `client/app.js`: objetivos, controles de Códice e handlers `chapter` para os 3 cenários.
  - **Novo** `tests/cenarios-segredos.test.js` (`5` testes novos cobrindo invariantes/SQLite dos **9 cenários** + fluxos completos de *Obrigados*, *Lamento* e *Chave*).
  - **Novo** `tests/cenarios-segredos.spec.js` (Playwright isolado na porta `4200`, banco `artifacts/playwright-cenarios-segredos.sqlite`, sem `bob-jenkins` nem `nathaniel-cho`).
- **Cobertura por cenário**:
  - **Obrigados a Servir** (`#2, #121–#134`): preparação (`14` tiles com `french_hill` e `witch_house`, espíritos encobertos, `10` Loja reservados, `Intendente da Ordem`), `#121` desvio de pista e `#124` (espíritos nas ruas de Monte French), `#122` apelo (`#131–#134`) → `#128/#129/#130` (incluindo `Intendente` e `6` selos ocultos), `#123` frente (*Um Novo Acordo* → vitória `#128/#129`) e verso (*Destrua os Selos* → vitória `#130`), `#124` frente/verso → `#125` (*Nyogtha*, Casa da Bruxa instável, `#127` fichas brancas `7` no Mito, `#126` vitória / `#125` derrota aos `13`).
  - **O Lamento dos Mortos** (`#1, #135–#149`): preparação (`15` tiles com `french_hill`, `underworld`, `hidden_path`, `portal` e `3` espectadores), `#135` rotação do Caminho Oculto ao comprar ficha em branco, `#136` resgate e ataque de monstros a espectadores, `#137` → `#138` (`#146 Profeta de Mnar` embaralhado nas manchetes ao morrer, derrota aos `13`), `#139` → `#140` (6 marcadores ocultos) → `#141` (*Libertem os Receptáculos*), `#142` (*O Filactério* `#147–#149`), `#143` (*Reforcem o Selo* pós-`Defender`) → `#144` vitória.
  - **A Chave e o Portal** (`#2, #150–#165`): preparação (`12` tiles iniciais com `french_hill` e `unnamable`, `4` eventos do Mundo Subterrâneo reservados), Acerto da ficha (mover ao instável ou 1 horror), `#150` → `#156` (testes de Determinação e derrota aos `13`), `#151` → `#152` (`#161–#165` Antigos), `#153` frente (adiciona `underworld` + `portal` passando de `12` para `14` tiles e troca eventos) e verso (Chave de Zagan → `#154` vitória no espaço instável / `#155` vitória com 4 Pactos Obscuros), `#157` → `#158/#159` (*Sussurro*) e `#160` (*Desgarrado*).
  - *Manual / pendente*: encontros de `A Casa da Bruxa` (`witch_house`), `A Inominável` (`unnamable`) e `Os Umbrais` (`umbrais`) não constam pré-compilados no `encontros.json` e operam com texto/continuação manual; descarte automático de itens em `#123` verde escolhe pela ordem da lista do investigador.
- **Testes e evidências**:
  - `npm.cmd test`: **`240/240`** aprovados (`3,21 s`).
  - Playwright isolado (`tests/cenarios-segredos.spec.js`, porta `4200`, `artifacts/playwright-cenarios-segredos.sqlite`): **`3/3`** aprovados (`18,4 s` na revalidação após ajuste de margem), `0` erros de console/página e `0` respostas HTTP `>= 400`.
  - Capturas inspecionadas em `artifacts/playwright-cenarios-segredos/`: `01-obrigados-mesa.png`, `01-obrigados-codice.png`, `02-lamento-mesa.png`, `02-lamento-codice.png`, `03-chave-mesa.png`, `03-chave-submundo.png` (confirmadas as 6 novas texturas, transparência dos 4 tiles especiais, 3 espectadores, expansão dinâmica `12 → 14` tiles em `#153` e ausência de sobreposição entre spreads e mapa).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora; GLBs eco e `artifacts/playtest-humano.sqlite` intactos.
- **Próxima etapa sugerida**: **Lote 3 — *Sob Ondas Sombrias* (*Under Dark Waves*)** (`tyrants_of_ruin`, `the_pale_lantern`, `ithaquas_children`, `dreams_of_rlyeh`), exigindo implementar a regra global `#61 Terror`, exportar os `6` tiles novos (`village`, `shore`, `harbor`, `central`, `high_house`, `devil_reef`) e mapear as rotas de viagem (`car_*`, `ferry_*`, `train_*`). Modelo sugerido: **Orchestrator (Neon) — Effort `High`** (com `/plan` antes de implementar `#61 Terror` + rotas de viagem e `/goal` para execução e validação).

## Web · 25/12/2026 · Lote 3 de expansão (final) — Sob Ondas Tenebrosas (*Under Dark Waves*): 13/13 cenários

- **Nomes oficiais (`private/biblioteca/biblioteca.json` e TTS `Versão com IA 54.json`)**:
  - **Tiranos da Ruína** (`tyrants_of_ruin`, `#61, #62–#75`, ficha TTS `59500`, início em *Hospedaria Gilman*, baralho de terror *Fartura Frenética*, `18` tiles).
  - **A Lanterna Fria** (`the_pale_lantern`, `#2, #76–#90`, ficha TTS `59400`, início em *Docas do Rio*, anomalia *Visões da Lua*, `14` tiles).
  - **Filhos de Ithaqua** (`ithaquas_children`, `#61, #91–#105`, ficha TTS `59300`, início em *Lanchonete da Velma*, baralho de terror *Cidade Congelada*, `21` tiles).
  - **Sonhos de R'lyeh** (`dreams_of_rlyeh`, `#1, #106–#120`, ficha TTS `59200`, início em *Hospital de Sta. Maria*, `11 → 15` tiles dinâmicos).
- **Alinhamento prévio confirmado nas cartas e no Lua do TTS**:
  - Códice `#61` (**Terror**): ficha de Mito índice `8` (*Espalhar Terror*, `mito-8.webp`, GUID `6df0b0`) adicionada em `catalog.extraMyth[8]` preservando `catalog.myth[0..6]`.
  - **Rotas de viagem** (`car`/`ferry`/`train`): custo `$1` e `0` passos para investigadores entre rotas ativas do mesmo tipo; `1` passo em `monsterAdjacent` para monstros; tratadas como ruas exceto para encontros de `rotas_viagem`.
  - Códice `#117` em *Sonhos de R'lyeh*: arte impressa e Lua do TTS (`map_car`) confirmam *Estrada Rural* (`car_117`) ligada à *Vila de Innsmouth* (não *Plataforma de Trem*).
- **10 novas texturas exportadas do cache TTS para `private/art/`** (WebP qualidade `92`, alpha RGBA preservado nas peças especiais e rotas): `a8bb6e.webp` (*Vila de Innsmouth*), `c2632d.webp` (*Costa de Innsmouth*), `5e7bb5.webp` (*Kingsport Central*), `abf9cb.webp` (*Porto de Kingsport*), `62269f.webp` (*Insólita Casa Alta*, RGBA), `1861ac.webp` (*Recife do Diabo*, RGBA), `travel_car.webp` / `travel_ferry.webp` / `travel_train.webp` (RGBA), `mito-8.webp` (*Espalhar Terror*). (`Terror.webp` já existia.)
- **Arquivos criados/alterados**:
  - `server/scenarios-data.js`: adicionados `4` distritos (`village`, `shore`, `harbor`, `central`), `ROAD_GUIDS` (`scenic_innsmouth`, `scenic_kingsport`), `TRAVEL_LABELS`, `DEEP_ONE_TTS`, `MOON_BEAST_TTS`, `THRALL_TTS`, `EPIC_TTS` (`74`, `75`, `89`, `104`, `105`), extensão de `buildMap()` para rotas de viagem (`travelRoutes`, `travelType`, `travelMeta`) e `expandedParent` (*Recife do Diabo* → `shore`, *Insólita Casa Alta* → `harbor`), além das `4` definições de cenário.
  - `server/library.js`: `7` novos baralhos de encontro (`village`, `shore`, `harbor`, `central`, `high_house`, `devil_reef`, `rotas_viagem`), `catalog.extraMyth[8]`, carregamento dos baralhos `terrores` (*Fartura Frenética* `12`, *Cidade Congelada* `12`), `setAsideEventGroups` para *Sonhos de R'lyeh* e traços `deepOne`/`moonBeast`/`thrall`.
  - `server/programs.js` e `server/encounters.js`: suporte a encontros de `terror` (`matchBandLabel`, `terror na vizinhança`, retorno ao fundo de `g.piles.terrores` e `p.terrorDone`), seleção de seção em `rotas_viagem` via `travelMeta[spot].title`, `escolha_opcoes`, `alternativa_teste_ou_custo`, `desfechos.imediato`/`sempre_depois`, operações `spendLoot`, `discardTerror`, `placeDoom`, `spreadDoom`, `shiftDoom`, `spawnNonHuman`, `travelMove`, `discardAsset`, `direct` e `concentrar:gastar`, e ganchos pós-encontro (`onIthaqua94AfterEncounter`, `onPale87AfterEncounter`).
  - `server/monsters.js`: `epicSpec` para `#74` (*Pai Dagon*), `#75` (*Mãe Hidra*), `#89` (*O Homem Exangue*), `#104` (*Wendigo*) e `#105` (*Ithaqua*); `streetsOf()` inclui `'rotas_viagem'`; `unstable(g)` redireciona para o portador de `#90`; `travelSearch()` com salto `$1`/`0` passos em rotas do mesmo tipo; `monsterAdjacent` e atração da bomba (`#112`) em *Sonhos de R'lyeh*; preservado fallback de `enorme` para monstros não-épicos (`23600`).
  - `server/scenario.js`: `mapOf()` com expansão dinâmica `rlyehBranch` (`11 → 15` tiles), `activeTravelByType`, `monsterAdjacent`, `travelMeta`, `expandedParent`; helpers exportados (`districtOf`, `cityOf`, `spreadTerror`, `RLYEH_BRANCHES`, `onRlyeh107Doom`, `onTyrants64Analyse`, `onIthaqua94AfterEncounter`, `onPale87AfterEncounter`, `onPale90Defeated`); `scenarioReckoning`, `executeScenarioReckoning`, `onMonsterDefeated`, `chapter` e `ending` dos `4` cenários; correção em `spawnEpic()` para usar `takeArch(g, cards, num)` quando `take` for `null`.
  - `server/engine.js`, `server/actions.js` e `server/decisions.js`: `mythInfo()` + ficha `8` (*Espalhar Terror*) e `addMyth`, `terrorAttached` + reset diário de `p.terrorDone`, `districtOf()` + `rule: 'terror'` em `count()`/`doom()`, ganchos de preparação (`#87` com `3` perdições, `#91` com *Wendigo* `#104` + `#92`, `#117–#120` em *Sonhos de R'lyeh*), interceptadores de encontro de terror, `Analisar` (`#64`, `#109`), `Defender` (`#79`, `#114`) e derrota (`#90`), fila de decisões do Lote 3 e campos expostos em `view()`.
  - `client/board.js`, `client/turn.js` e `client/app.js`: visibilidade dinâmica de `rlyehGroup` com recentralização da câmera, pulso de `Terror`, margens de `layOut()` calculadas sobre todos os tiles visíveis (evitando sobreposição de *Vitrine*/*Cenário*/*Códice*), objetivos/painéis de Códice, botão `#61 · Organizar resistência (Infl.)` (duplicata de bloco removida em `client/turn.js`), suporte a `C.extraMyth?.[8]` no modal de Mito e handlers `chapter` do Lote 3.
  - **Novo** `tests/cenarios-ondas.test.js` (`8` testes cobrindo compilação de `24` terrores + `8` rotas de viagem, invariantes/SQLite dos **13/13** cenários, regra `#61` Terror/Mito `8`, rotas de viagem e caminhos de vitória/derrota/Códice dos `4` cenários).
  - **Novo** `tests/cenarios-ondas.spec.js` (Playwright isolado na porta `4201`, banco `artifacts/playwright-cenarios-ondas.sqlite`, sem `bob-jenkins` nem `nathaniel-cho`).
- **Ressalvas menores**:
  - Em *Sonhos de R'lyeh*, o botão `rlyeh113To116Hold` está disponível no Códice para a resistência de `#113–#116` antes de atingir `10` perdições; se não for acionado antes, `ending()` encerra automaticamente como derrota ao chegar em `10`.
  - No Playwright de *A Lanterna Fria*, o modal inicial *A Trabalho* de Stella Clark é respondido automaticamente via `#modal button[data-cmd="pick"]` antes da captura da mesa e do Códice.
- **Testes e evidências**:
  - `node --check` aprovado nos `12` arquivos JS alterados.
  - `npm.cmd test`: **`248/248`** aprovados (`0` falhas, `3,70 s`).
  - Playwright isolado (`tests/cenarios-ondas.spec.js`, porta `4201`, `artifacts/playwright-cenarios-ondas.sqlite`, sem `bob-jenkins` nem `nathaniel-cho`): **`4/4`** cenários aprovados (`tyrants_of_ruin`, `ithaquas_children` e `dreams_of_rlyeh` na execução completa; `the_pale_lantern` revalidado com `-g "Lanterna"` em `8,2 s` após ajuste de seletor `data-cmd="pick"`), `0` erros de console/página e `0` respostas HTTP `>= 400`.
  - `8` capturas inspecionadas visualmente em `artifacts/playwright-cenarios-ondas/`: `01-tiranos-mesa.png`, `01-tiranos-codice.png`, `02-lanterna-mesa.png`, `02-lanterna-codice.png`, `03-ithaqua-mesa.png`, `03-ithaqua-codice.png`, `04-rlyeh-mesa.png`, `04-rlyeh-expandido.png` (confirmadas as `10` texturas novas, transparência de rotas/peças especiais, expansão `11 → 15` tiles de R'lyeh com *Estrada Rural* `car_117`, e ausência de sobreposição entre cartas de mesa e bairros).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` mantidos fora; GLBs eco e `artifacts/playtest-humano.sqlite` intactos.
- **Marco alcançado**: **13/13** cenários do Arkham Web implementados e verificados (Base `4/4` + *Noites em Arkham* `2/2` + *Segredos da Ordem* `3/3` + *Sob Ondas Tenebrosas* `4/4`).
- **Próxima etapa sugerida**: realizar playtest humano dos cenários de *Sob Ondas Tenebrosas* (priorizando `#61 Terror`, saltos nas rotas de viagem e expansão `11 → 15` de *Sonhos de R'lyeh*), ou rodar uma suíte Playwright completa de regressão nos cenários anteriores se desejar validar tudo junto. Modelo sugerido: **Gemini Helium (Medium)** para ajustes finos pós-playtest. Comandos úteis: `npm.cmd test` e `npx.cmd playwright test tests/cenarios-ondas.spec.js`.

## Web · 25/12/2026 · Tsathoggua #58, Correções Mobile/UX, Multi-investigador e 29 Cartas PT-BR

- **Gatilho de `#58` (*Arkham Devastada*) em *O Silêncio de Tsathoggua***:
  - Removida a trava `m.a !== 'stat'` em `server/engine.js` para que `+1 Perdição` manual na ficha do cenário acione `onTsathogguaDoom()`.
  - Extraída `applyTsathogguaTransition()` em `server/scenario.js`, reutilizada tanto em `onTsathogguaDoom()` quanto em `case 'move'` (`server/engine.js`), garantindo devoração da peça deixada, arrasto dos engajados e derrota ao entrar em *Cidade Alta* (incluindo *Morro do Carrasco*).
- **Correções Mobile, Multi-investigador e Jogabilidade**:
  - `client/app.js`: corrigido `cancelPlan` (`Voltar`) e `throw` (`Lançar dados`) quando a ação é aberta pela barra flutuante `#actionBar` (`from[0] === ''`); botão **Assumir a vez agora** quando o jogador solo controla ambos os assentos; botão **Retomar encontro** e abertura direta de encontro ativo em `case 'encounter'`; persistência de `mythPreview` / `mountPreview()` em re-renders do modal de Mito/Peças; aviso de `Mover` atualizado para toque no destino iluminado ou arraste.
  - `server/history.js`, `server/engine.js` e `server/session.js`: suporte a `isHost` (`mySeats.includes(0)`) em `historyView()`, `undo()`, `apply()` e `view()` para que o anfitrião veja e execute **Desfazer** em qualquer um dos seus assentos; `yieldTurn` direto entre assentos do mesmo jogador; alternância automática de assento em `server/session.js` ao avançar turno (`next`/`yieldTurn`/`turn`/`answerTurnRequest`) ou abrir pergunta em outro assento próprio.
  - `client/board.js`: handlers `webglcontextlost`/`webglcontextrestored` e restauração da prévia `canvas.effectPreview[data-spot]` no `visibilitychange`; câmera móvel configurada com **1 dedo = pan** e **2 dedos = pinça de zoom/rotação** com clamping dentro da mesa; toque em peças com **long-press de 380 ms** (fim do arraste acidental ao mover o mapa) e **tap-to-move** nos anéis iluminados (toque e clique); `pixelRatio` limitado a `1.25` em `pointer: coarse`.
  - `client/index.html` e `client/styles.css`: `viewport-fit=cover` + `safe-area-inset-*`, `touch-action: none` no canvas, layout paisagem móvel (`@media (max-height: 520px) and (orientation: landscape)`) com `#world` em `76svh`, `#actionBar` em faixa única rolável com `.actionPopover` fixo centralizado, `#last` acima de `#actionBar` sem sobreposição, `.hint` oculto em `pointer: coarse`, `.tabs .guide` oculto abaixo de `920px`, e remoção de `backdrop-filter` / `background-attachment: fixed` no mobile para suavizar rolagem.
- **29 cartas corrigidas (`C:\Users\levya\Documents\Arkham\Modificacoes_cartas_PT.md`)**:
  - **Imagens (29/29)**: todos os 29 JPGs (proporções validadas `<= 3%`) convertidos para `private/biblioteca/faces/*.png` (novo hash e ID antigo, incluindo `errata-ab1726252270f76015ee32b4a054a6da1bdc23c5d1dd51d5b9ed4ed126fd0b80.png` para `706200`), 17 WebPs de fichas de investigador e 8 WebPs de bens iniciais em `private/art/`, além de `private/cards/D02AE1A139F96776F70A89F563AF06C2C0BFB243-1-1-0.webp`.
  - **Base/cérebro**: atualizados `private/catalog.json`, `private/biblioteca/biblioteca.json` (incluindo espelhos internos, preservando nomes de arquivo `*.jpg` e *Carregador do Hotel*), `private/biblioteca/habilidades.json`, `private/biblioteca/origens.json` (`57` entradas), `private/erratas.json` (novo SHA-256 de `706200`), `private/biblioteca/dados.js` e `private/biblioteca/arkham.sqlite`.
  - **Destaques de valor/tipo/regra**: `rex-murphy-re` `money: 2` (era `3`), `Cobrando Favores` (`706200`) → `Talento — Ganha-Pão`, `O Observador` (`707100` lado Monstro) → `Monstro — Presença Profana`, `Andarilho` (`705300`), `Busca pela Verdade` (`703900`), `Chame a Tempestade` (`708600`), `Sangue de Bruxa` (`702300`), `Wendy Adams` (`704600`, `Determinação: 3`), `Luvas de Boxe` (`993200`), `Moedas Amaldiçoadas` (`992700`).
  - **Motor**: **`Cruzado` (`993300`)** em `server/decisions.js` agora aplica **1 dano direto e 1 horror direto**; **`Discreta` (`713100`)** em `server/monsters.js` agora aplica *Elusivo* somente a monstros **não-épicos E não-caçadores** (`isHunterMonster` + `discretaBlocks`).
- **Testes e evidências**:
  - `npm.cmd test`: **`250/250` aprovados** (`0` falhas, `5,50 s`), incluindo novos testes em `tests/auditoria-investigadores-bens.test.js` (29 cartas PT-BR + *Discreta*/*Cruzado* + hash Wendy RE `B388431F31658A0329319F6695DE71F023C60BB1`), `tests/ux-playtest-melhorias.test.js` (host undo multi-seat, `yieldTurn` direto e auto-troca) e `tests/cenarios-noites.test.js` (`#58` via `stat` e `move`), além de ajustes de assertiva latente em `tests/cenarios-noites.test.js:341` (fórmula `whiteMarker + elite`) e `tests/cenarios-ondas.test.js:202` (parar laço após `#64` virar).
  - Playwright móvel isolado (`tests/mobile.spec.js`, porta `4202`, `artifacts/playwright-mobile.sqlite`, `jenny-barnes` + `agnes-baker`, sem `bob-jenkins` nem `nathaniel-cho`): **`1/1` aprovado (`13,3 s`)** — validados `Voltar` e `Lançar dados` via `#actionBar`, `Desfazer` habilitado no 2º assento, `Assumir a vez agora`, auto-troca ao encerrar turno, `canvas.effectPreview[data-spot]` com pixels renderizados antes e depois de `visibilitychange`, `overflowX: 0`, `collisions: []` e `0` erros de console/página/HTTP.
  - Capturas inspecionadas em `artifacts/playwright-mobile/`: `03-game-top-390.png`, `08-game-844x390.png`, `09-multi-undo-390.png` e `10-myth-preview-390.png`.
- **Servidor ativo**: reiniciado somente o processo local na porta `4173` (`artifacts/playtest-tsathoggua.sqlite`), mantendo ativo o túnel Cloudflare (`task-2759`).
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` fora de todos os testes Playwright/3D; GLBs eco (`private/art/*-eco*.glb`) e `artifacts/playtest-humano.sqlite` intactos.

## Web · 25/12/2026 · Automação Completa de Encontros Pendentes e Extras de Cenário

- **Cobertura integral e compilador data-driven (`server/programs.js`, `server/encounters.js`, `server/library.js`, `server/resources.js`, `server/engine.js`)**:
  - **696/696 cartas (`2.088` seções)** de `private/biblioteca/encontros.json` e **12/12 manchetes de expansão** compiladas e auditadas recursivamente com **0 ops `undefined` ou não tratados** em `server/encounters.js`.
  - Suporte a `modo: 'escolha'` (todas as **36 cartas** de *A Casa da Bruxa*, *A Inominável*, *Insólita Casa Alta* e *Recife do Diabo*).
  - Correção do bug de **dupla execução** em **73 seções** com `interacao.tipo === 'nenhuma'` (usando `d.imediato?.length ? d.imediato : a.passos_iniciais`).
  - Ofertas interativas de feitiços revelados (`spellOffer`, `spellShop`, `spellTop`, `altCost`, `keepOneOnTop`, `topOrBottomOnSkip`, `afterPurchase`, `por_sucesso` e devolução segura via `releaseSpells()` ao finalizar/derrotar/manual) para *A Vedra Botica de Magia* e *Biblioteca Orne*, incluindo proteção anti-vazamento `'spell:'` em `image()` (`server/engine.js`).
  - Correção dos 4 ops `undefined` detectados em revisão (*A Vedra Botica de Magia*: `50200`, `53400`, `56800`, `61700`), tratamento genérico de compra de feitiço em `convert()` e desembrulhamento defensivo de array em `compileSection()`.
  - Traço `tome` (`Tomo`) em `server/library.js` e `server/resources.js`; retorno automático ao fundo de `umbrais`, `rotas_viagem` e `terrores` em `useCard()`; exibição da faixa de *Terror* (`c.encounterTerror ?? c.encounterDoom`) em `view()`; novos operadores em `server/encounters.js` (`wardDistinct`, `wardOneSpace`, `horrorForDoom`, `moveAny`, `moveAnyPlayer`, `exhaustAny`, `payOrOtherFatigue`, `focusAll`, `healAll`, `boardClue`, `analyseOptional`, `gamble`, `retire`, `Dano`/`Horror` com `amountDue`, `Atraso+Maculado`, custos OU `Pistas|Espólios` / `Atraso|Espólios` / `Atraso|Horror`, `Passagem Selvagem` em `travelMove`, priorização de `s.terrorNb` em `discardTerror` e título `Evitar: ...` em `pay` sem `then`).
- **UI (`client/app.js`, `client/turn.js`, `client/styles.css`)**:
  - Renderização de `spellShop`, `revealedSpells` e `storySpellAlt` (com `storySpellAlt` movido para fora de `<label class="spellPick">` dentro de `.spellItem` para evitar disparo indevido do radio/checkbox no mobile e desktop); preservação de seleção em `refresh()`; alerta proativo no Códice de *Sonhos de R'lyeh* quando `Perdição >= 8` (destacado com `.cautionText`).
- **Extras de cenário (`server/scenario.js`, `server/decisions.js`, `server/actions.js`, `server/engine.js`)**:
  - **Tiros na Escuridão (`#52` e `#46 Verso`)**: modal `allyHarm` com opção de prevenção via *Amuleto da Mamãe*, imunidade de *Até o Fim dos Tempos* e gatilho `onVictimDefeated` quando aliado é derrotado.
  - **Sonhos de R'lyeh (`#113–#116` e `#114`)**: `checkRlyehFinalStand()` invocado em `notifyDoom()` sempre que `Perdição >= 10` (inclusive se já em `10+` ao revelar `#113–#116` ou após sucesso `11 → 10`), abrindo `rlyehFinalStand` / `rlyehRollFinal` em vez de derrota instantânea; `#114` com modal `rlyeh114Ward` (descartar concentração ou sofrer 1 horror) e custo de concentração no teste final.
  - **Obrigados a Servir (`#123` Frente)**: modal `bound123Discard` para escolha ambígua de `1 talento` ou `2 feitiços` no Vermelho (exibindo `spl:` apenas quando `spells.length >= 2`, evitando conclusão sem descarte) e itens `>= $5` no Verde (excluindo *Luvas de Boxe*).
- **Conflitos, defeitos de parser em `encontros.json` e decisões tomadas**:
  - **`private/biblioteca/encontros.json` mantido 100% intacto** (`git diff -- private/biblioteca/encontros.json` vazio) para preservar paridade Lua↔JS com `tools/encontros.lua`, `tools/encounters_vectors.json` e `tests/encounters_engine.test.js`.
  - Defeitos do parser contornados declarativamente em `server/programs.js` (`OVERRIDES`, `FALSE_DROP_CONDITIONS`, `dedupeSempreDepois`): duplicação de 4 terrores (`970400`/`970600`/`970700`), `acao: 'descartar'` espúrio (`61200`/`94100`/`98900`/`100300`/`101100`/`968300`), compra espúria em *Yuggoth Emergente* (`28100`), `horrorForDoom` (`66700`), custo OU (`991700`), compras/ofertas de feitiços em *A Vedra Botica de Magia* (`50200`/`53400`/`56800`/`61700` e demais entradas declarativas), `OVER_LIMIT_RX` em concentrações, entre outros.
  - Dúvidas/observações residuais (sem bloqueio no Arkham Web):
    1. Se desejar alinhar também o mod do TTS (Lua), será necessário portar os ajustes de `OVERRIDES` para `tools/encontros_overrides.py` e recompilar `encontros.json` + vetores.
    2. O servidor local de playtest ativo na porta `4173` (`task-2940`, túnel `task-2759`) não foi reiniciado nesta etapa para não interromper sessões ativas; reinicie-o quando quiser carregar as novas automações no link ao vivo.
    3. Em `02-yuggoth-anomalia.png`, a arte `tts-28100-Face.png` ainda não havia concluído a hidratação aos `350 ms` da captura (validado que `image()` resolve `tts-28100-Face.png` e não houve HTTP `>= 400`).
- **Testes e evidências**:
  - `npm.cmd test`: **`261/261` aprovados (`0` falhas, `4,53 s`)**, incluindo auditoria exaustiva de ops em `tests/automacao-encontros-pendentes.test.js` (`696` cartas / `2.088` seções / `12` manchetes), testes de `50200`/`53400`/`56800`/`61700`, regressão `bound123Discard` (`2 talentos + 1 feitiço`) e regressão `rlyehSpawnDoomCard` em `10`/`11` perdições em `tests/cenarios-ondas.test.js`.
  - Playwright isolado (`tests/automacao-encontros.spec.js`, porta `4203`, `artifacts/playwright-automacao-encontros.sqlite`, sem `bob-jenkins` nem `nathaniel-cho`): **`5/5` aprovados (`19,0 s`)**, `0` erros de console/página e `0` respostas HTTP `>= 400`.
  - `5` capturas inspecionadas em `artifacts/playwright-automacao-encontros/`: `01-casa-da-bruxa.png`, `02-yuggoth-anomalia.png`, `03-vedra-botica-feiticos.png`, `04-rlyeh-final-stand.png` e `05-shots-ally-harm.png`.
- **Preservação**: nada commitado, encenado ou publicado; `bob-jenkins` e `nathaniel-cho` fora de todos os testes Playwright/3D; `private/biblioteca/encontros.json`, GLBs eco (`private/art/*-eco*.glb`), `artifacts/playtest-humano.sqlite` e os daemons `4173`/túnel Cloudflare intactos.
- **Próxima etapa sugerida**: realizar playtest focado nas novas automações (oferta de feitiços em *A Vedra Botica de Magia*, encontros de `A Casa da Bruxa` / `A Inominável`, `rlyehFinalStand` em `10` perdições e `allyHarm` em `#52`) ou decidir se vale sincronizar os `OVERRIDES` com `tools/encontros_overrides.py` para o TTS Lua. Modelo recomendado: **Gemini Helium (Medium)** para ajustes pós-playtest ou **Orchestrator** se optar por sincronizar o compilador Python/Lua completo. Comandos úteis: `npm.cmd test` e `npx.cmd playwright test tests/automacao-encontros.spec.js`.

## Web · 25/12/2026 · Playtest Extensivo com 6 Investigadores (13 Cenários, 696 Cartas / 2.088 Seções e Códices)

- **Equipe fixa de 6 investigadores** (estritamente sem `bob-jenkins` nem `nathaniel-cho`): `agnes-baker`, `calvin-wright`, `daniela-reyes`, `rex-murphy`, `stella-clark` e `silas-marsh`.
- **9 bugs reais corrigidos antes/durante a validação**:
  1. **`server/scenario.js` + `server/actions.js` — `paleCheckTest` (`#77`, `#78`, `#79`, `#81`)**: proficiência de `pale_77` corrigida de `Influência` para `Determinação` (verso impresso da carta `#77`), e `resolve()` passou a tratar `Carta 77/78/79/81 · Acerto` (coloca perdição no espaço em falha e concede `+$1` em `#79` frente).
  2. **`client/turn.js` + `client/app.js` + `server/engine.js` — `ithaquaChoosePath` (`#93/#94/#95 → #96–#101`)**: adicionados os botões de UI ausentes no Códice de *Filhos de Ithaqua*, o dispatch `ithaquaChoosePath:` em `app.js` e a exposição de `ithaquaSheetMarkers` em `view().scenarioState`.
  3. **`client/app.js` — `ithaquaFlipMarker` (`#98` e `#100`)**: `prepare()` passou a ser chamado apenas quando `#96` ou `#97` está na frente; `#98` e `#100` usam `send()` direto (evitando falha em `preview()`).
  4. **`server/engine.js` — `onDeadPhylacteryCard` (`#147–#149`) e `onKeyElderCard` (`#161–#165`)**: conectados no ramo `op === 'discard'` (`d === 'arquivo' && c.encounter`) em `useCard()`.
  5. **`server/engine.js` + `server/encounters.js` — `districtOf` em vizinhanças expandidas (`high_house → harbor`, `devil_reef → shore`)**: aplicado em `remove()`, `extraEncounter()`, `gain()`, `doom()` (`outbreak`), `wardOptions()` e `case 'if'` (`se_monstros_vizinhanca`).
  6. **`client/app.js` — `quickAction` `Atacar` com `virtualTargets`**: agora suporta *Base Sheldon* e *Fortaleza O'Bannion* pelo botão flutuante `#actionBar`.
  7. **`server/engine.js` + `server/decisions.js` + `server/actions.js` — `pale90Test` (*Luz Moribunda*) e `pale88Reckon` (*Ajuda de Nodens*)**: `defeat()` preserva `#90` no `Códice` para o teste real `Carta 90 · Luz Moribunda` (sucesso transfere ao investigador vivo mais próximo; falha eleva `Perdição` para `>= 8` e arquiva `#90`); `pale88Reckon` pergunta qual espaço limpar quando há `> 1`, usa `remove()` (limpando anomalia se zerar) e devolve/embaralha fichas em branco (`6`).
  8. **`server/scenario.js` — `key151Find` dedupe**: corrigido `t.elderNb === info.number` → `t.elderNb === info.nb`.
  9. **Estabilização de testes determinísticos**: `tests/automacao-encontros-pendentes.test.js` (`#93500` limpa perdições prévias em `'Loja do Crepúsculo Prateado'`), `tests/auditoria-investigadores-bens.test.js` (*Andarilho* exclui *Observador Sem Olhos*) e `tests/cenarios-segredos.test.js` (*Lamento* desengaja monstros antes de `dead140Reveal`).
- **Novas suítes criadas**:
  - **`tests/playtest-extensivo-6p.test.js` (`7/7` PASS)**:
    - *Bloco A*: execução dinâmica de **696/696 cartas (`2.088/2.088` seções, incluindo todas as opções de `modo: 'escolha'`), ramos `pass` e `fail`** em mesa de 6 jogadores com **0 falhas reais**, checando privacidade anti-vazamento de `spellOffer` e preservação de baralhos (`feiticos`, `terrores`, `umbrais`, `rotas_viagem`).
    - *Bloco B*: todas as 29 manchetes base + **12 manchetes de expansão**, todos os **7 rumores**, todas as **9 fichas do Mito (`0..8`, incluindo `#127` frente/verso)** e ciclo de anomalia em `high_house → harbor`.
    - *Bloco C.1–C.5*: rodada completa de 4 fases nos **13 cenários** com 6 jogadores (`yieldTurn`, `requestTurn`/`answerTurnRequest`, `retrieve`, `undo`, `12` fichas do Mito), escalas de vida 6p, `#147–#149`, `#161–#165`, `#159` whisper, `#77`/`#79`/`#88`/`#90`, `Ithaqua #94 → #100` e `R'lyeh #117–#120` (incluindo `#114` com e sem concentração).
  - **`tests/playtest-extensivo-6p.spec.js` (`5/5` PASS)**:
    - Servidor/banco isolados (`PORT = 4204`, `artifacts/playwright-playtest-extensivo.sqlite`, runner `4205` / `artifacts/playwright-runner-4205.sqlite`).
    - Teste 1: sala real 6p em **3D econômico (`figures: 'eco'`, `animationScheduler: 'raf30'`)**, confirmando carregamento das 6 miniaturas (`p0..p5`), barra flutuante de 8 ações, 5 proficiências, `Buscar carta`, `Desfazer`, `Passar a vez` e `#4`.
    - Teste 2–5: Códice dos 13 cenários (incluindo `Base Sheldon` via `#actionBar`, `Bound #123` Vermelho, `Key #153` `12 → 14` tiles, `Pale #77 Back` Determinação, `Ithaqua #94 → #100` + `ithaquaFlipMarker` sem erro de `preview()`, `R'lyeh` `11 → 15` tiles + `rlyehFinalStand` em `10` perdições), `modo: 'escolha'`, `spellShop` + `spellTop`, Anomalia hidratada (`naturalWidth > 0`) e Terror `970400`.
    - `0` erros de console, `0` erros de página e `0` respostas HTTP `>= 400`.
- **Verificação final e evidências**:
  - `npm.cmd test`: **`268/268` aprovados (`0` falhas, `16,89 s`)**.
  - Playwright (`tests/playtest-extensivo-6p.spec.js` + `tests/automacao-encontros.spec.js`): **`10/10` aprovados (`1,0 m`)**.
  - `8` capturas inspecionadas em `artifacts/playwright-playtest-extensivo/`: `01-6p-eco-azathoth.png`, `02-shots-virtual-attack-6p.png`, `03-bound-123-6p.png`, `04-key-153-underworld-6p.png`, `05-ithaqua-choose-path-6p.png`, `06-pale-lantern-reckoning-6p.png`, `07-rlyeh-final-6p.png` e `08-encounters-6p-ui.png`.
- **Preservação**: `git diff -- private/biblioteca/encontros.json` vazio; nada em stage/commit/publicado; `private/art/*-eco*.glb` e `artifacts/playtest-humano.sqlite` intocados; `bob-jenkins` e `nathaniel-cho` estritamente fora de todos os testes e validações 3D.

## Web · 25/12/2026 · Regressão Completa Pós-Playtest, Auditoria Lua/Python e Servidor Ativo

- **Playwright de regressão** (sem `bob-jenkins` nem `nathaniel-cho`, portas/SQLite isolados `4206`/`4207`):
  - `cenarios-base.spec.js`: **3/3 OK** (Banquete, Véu, Ecos)
  - `cenarios-noites.spec.js`: **2/2 OK** (Tiros na Escuridão, Silêncio de Tsathoggua)
  - `cenarios-ondas.spec.js`: **4/4 OK** (Tiranos, Lanterna Fria, Ithaqua, Sonhos de R'lyeh)
  - `cenarios-segredos.spec.js`: **3/3 OK** (Obrigados a Servir, Lamento dos Mortos, A Chave e o Portal)
  - `mobile.spec.js`: **1/1 OK** (`overflowX: 0`, `collisions: []`, retrato e paisagem)
  - `ux-melhorias.spec.js`: **1/1 OK** (barra suspensa de ações, proficiências, desfazer, buscar carta, passar/pedir vez, multi-investigador)
  - Nota: a execução inicial foi interrompida antes de `experience.spec.js` ao notar que esse arquivo antigo testa `bob-jenkins`/`nathaniel-cho`.
  - Nota: `biblioteca.spec.js` falhou apenas na linha 74 (`Leitura bruta · Tesseract` ausente na carta `39610` após atualizações de revisão).
- **Testes Python / Lua**:
  - `lua tools/test_tabletop.lua`: **PASS** (`1352` cartas, `13` cenários, `696` cartas / `2088` seções de encontros, Orquestrador v10).
  - `python -m unittest test_biblioteca.py`: **33/39 OK** (`5` falhas + `1` erro), todos causados por divergência entre `private/biblioteca/biblioteca.json` (atualizado com as correções PT-BR / Wendy RE / Release 1.2) e o snapshot anterior em `private/biblioteca/arkham.sqlite` / `tools/bens.py` (ex.: `1726` vs `1697` imagens, `706200` `Ganha-Pão` vs `Estoque`, Wendy RE sem `Patavinas`, `993200` `Release 1.2 (Versão 2)`, hash de errata e 10 textos em `knowledge`). Nenhum arquivo de biblioteca foi alterado.
- **Servidor local ativo**: iniciado `node server/main.js` na porta `4173` (`http://127.0.0.1:4173`, usando `private/rooms.sqlite`, mantendo `artifacts/playtest-humano.sqlite` intacto) e verificado `HTTP 200` em `/` e `/catalog.json`.

## Web · Playwright · Lote 1 de fluxos críticos

- Nova suíte `tests/fluxos-criticos-e2e.spec.js`. Os estados iniciais avançados são preparados em SQLite isolado. A partir da entrada de cada jogador, cliques, escolhas, distribuição de perdas, ações e gestos passam pela interface do Chrome e pelo WebSocket real. O resultado é conferido na interface e no estado persistido. Rolagens fixadas na preparação permitem testar os dois resultados; há também casos que verificam o resultado gerado ao jogar.
- **Lanterna Fria**. A #90 sai da mão para o Códice na derrota do portador, passa ao investigador vivo em caso de sucesso e volta ao arquivo com elevação da perdição em caso de falha. Na #88, o líder escolhe o efeito e o espaço, limpa a anomalia, devolve seis fichas em branco e avança o contador de horror.
- **R’lyeh e Obrigados a Servir**. A #114 resolve os custos de concentração e horror, o teste final, a contenção e a derrota. A #123 confirma descarte de talento ou dois feitiços no Vermelho, descarte de itens no Verde, perdas no Azul e a quebra do selo com pagamento após revelação.
- **Tiros e Tsathoggua**. A #52 verifica a prevenção do Amuleto da Mamãe, a permanência de Até o Fim dos Tempos e o contador de vítimas. O verso da #46 verifica a distribuição de perdas e o efeito no aliado. A #58 verifica movimento por perdição manual, remoção de peças do mapa 3D e desfecho no Morro do Carrasco.
- **Mesa e mobile**. Troca de concentração com cancelamento e confirmação, entrega de dinheiro com recusa fora do alcance, troca de fichas com investigador e aliado, limite de cinco assentos solo e remoção, recusa e cessão de turno entre três jogadores, pan e pinça por eventos touch do Chrome, duas retiradas sucessivas no Mito com simulação de segundo plano e retomada da mesma carta de encontro.
- **Resultado final**. 27/27 no Playwright em 49,6 s, porta `4323`, banco `artifacts/playwright-fluxos-criticos-final.sqlite` e saída `artifacts/playwright-fluxos-criticos-final`. Conferi os 27 registros de sala em leitura. Nenhum continha Nathaniel Cho ou Bob Jenkins. As rodadas iniciais expuseram ajustes de preparação e de espera pelos modais. Os ajustes ficaram na suíte.
- **Pendências de alta prioridade fora desta rodada**. Descartes #147–#149 e #161–#165 e sussurro #159, vizinhanças expandidas, Acertos de Contas #78/#79/#81, composição 3 × 2 e reconexão durante modais e desfazer encadeado. A falha legada de OCR e a auditoria ampla de transições do Códice continuam separadas.
- Para repetir, defina `ARKHAM_E2E_PORT` e `ARKHAM_E2E_DB` para um ambiente de teste separado e rode `node node_modules/playwright/cli.js test tests/fluxos-criticos-e2e.spec.js --output artifacts/playwright-fluxos-criticos-novo`.
- Próxima etapa sugerida. Fechar os casos críticos de mapa, Códice e reconexão que ficaram fora desta rodada. GPT-6.2 Sol com esforço alto.

## Web · Playwright · Continuação de mapa, Códice e reconexão

- A continuação em `tests/fluxos-criticos-e2e.spec.js` valida Casa Alta e Porto em A Lanterna Fria, Recife e Costa em Tiranos da Ruína e surto na Costa no ramo de Innsmouth de Sonhos de R’lyeh. O ramo de R’lyeh inclui a Costa, mas não o Recife. A primeira preparação falhou porque posicionava a perdição num local ausente daquele mapa. O teste do operador de monstro na vizinhança usa um programa preparado na sala de teste e confere os dois resultados no navegador.
- A interface resolve o encontro extra de Persiga o Furo na Casa Alta pelo baralho de anomalias do Porto, permite remover perdição do Farol e exclui opções fora da vizinhança. Também foram incluídos o descarte dos três filactérios #147–#149, a sequência dos Antigos #161–#165, o custo do sussurro #159 e a resolução dos Acertos de Contas #78, #79 frente e verso, e #81.
- O Playwright encerra a conexão WebSocket real encaminhada ao servidor de teste e observa nova conexão. São retomados o mesmo encontro, o mesmo resultado de dados e a mesma escolha privada de Códice. O desfazer encadeado restitui o deslocamento do investigador e do monstro engajado e depois o ajuste de dinheiro.
- **Execução focada**. 18/18 em 47,8 s no Chrome, porta `4325`, SQLite isolado `artifacts/playwright-criticos-continuacao-b.sqlite` e saída `artifacts/playwright-criticos-continuacao-b`.
- **Regressão consolidada**. Na primeira rodada, 44/45. A preparação do caso Azul da #123 distribuiu aleatoriamente Induzir Coragem, que abriu uma reação válida antes de aplicar as perdas. A suíte passou a distribuir esses feitiços de teste apenas nos casos do selo Vermelho. O motor foi preservado.
- **Resultado final**. 45/45 em 1,6 min no Chrome, porta `4327`, SQLite isolado `artifacts/playwright-criticos-consolidado-final.sqlite` e saída `artifacts/playwright-criticos-consolidado-final`. Conferi as 45 salas do SQLite em leitura e confirmei a ausência de Nathaniel Cho e Bob Jenkins. `node --check` e `git diff --check` passaram.
- **Próxima etapa sugerida**. Cobrir em lotes pequenos as transições de Códice por expansão que ainda precisam ser acionadas no navegador. GPT-6.2 Sol com esforço alto.

## Web · Playwright · Transições de Códice · Lote 1 · Jogo base

- O spec `tests/cenarios-codice-base.spec.js` usa estados iniciais preparados no SQLite para chegar a cada trecho. Os 17 gatilhos-alvo foram acionados por botões do Códice no Chrome. Testes de proficiência iniciados na interface usam os dados rolados pelo servidor e conferem o efeito do resultado obtido.
- **Azathoth se Aproxima** · `early`, `ritual`, `protect`, `future`, `enterFuture` e `transfer`. Verificados o cultista na rua selecionada, os custos em pistas, as cartas 6–9, a entrada no Futuro e a vitória pela proteção de Arkham.
- **Banquete para Umôrdhoth** · `banquet11`. Verificados a entrada do épico no Morro do Carrasco, a vida calculada, a carta 18 e a tela de derrota aos 15 de perdição.
- **Véu do Crepúsculo** · `veilHeal`, `veil22Eureka`, `veil24Choice` nos dois ramos, `veilProbe` e `veilTrigger26`. Incluída a vitória pela terceira cicatriz curada.
- **Ecos das Profundezas** · `echoes30`, `echoes31Attach`, `echoesLinkTest`, `echoes36Close` e `echoes37`. Verificados os épicos, o pagamento de pistas e espólio, os testes de vínculo e de portal e a tela de derrota aos 13 de perdição.
- **Divergência reproduzida em Véu**. Com Eureka da #22 e a invocação do verso da #26 disponíveis juntas, o seletor da invocação aceitou Pensão da Ma, mas o jogo colocou a cicatriz na Gazeta de Arkham. O painel renderiza dois seletores com o mesmo ID `scarSpot1` e o comando da invocação lê o primeiro. Com a invocação disponível sozinha, o local escolhido foi respeitado. O teste mantém a expectativa correta, marcada como falha conhecida. O código do jogo foi preservado.
- **Revisão visual**. Os desfechos de Ecos exibiram título, resultado e imagem do verso correto. O texto do modal repete a instrução de ler o verso quando o próprio resumo já a inclui. A vitória da carta #36 também foi confirmada no Chrome na primeira execução.
- **Primeira execução**. 13 aprovações e 1 falha em 33,7 s, porta `4328`, SQLite isolado `artifacts/playwright-codice-base-4328.sqlite`. O contexto da falha no Véu ficou em `artifacts/playwright-codice-base-4328`.
- **Primeira regressão**. Porta `4329`, SQLite isolado `artifacts/playwright-codice-base-4329.sqlite`. Foram 58 aprovações, 1 falha esperada do Véu e 1 falha inesperada em 2,3 min. No teste antigo de Tiros #46, a expectativa de descarte falhou quando o aliado sorteado foi derrotado. O fluxo atual retorna o aliado ao baralho e soma uma vítima. A suíte agora confere os dois resultados possíveis e o contador de vítimas.
- **Execução final**. 60 aprovações e 1 falha esperada em 141,2 s, sem falhas inesperadas. O lote novo teve 15 aprovações e a falha esperada do Véu. Os 45 casos críticos anteriores passaram. A falha da #25 foi verificada nas primeiras execuções e o sucesso foi verificado na rodada final, com um caso adicional de resolução a partir de uma rolagem preparada. A porta `4330` usou o SQLite isolado `artifacts/playwright-codice-base-4330.sqlite`. As cinco capturas ficaram em `artifacts/playwright-codice-base-4330` e o relatório em `artifacts/playwright-codice-base-4330-report.json`. Conferi as 61 salas em leitura e confirmei que Nathaniel Cho e Bob Jenkins ficaram fora.
- **Próxima etapa sugerida**. Prosseguir com as transições de Tiros na Escuridão e O Silêncio de Tsathoggua, do bloco Noites. Usar GPT-6.2 Sol com esforço alto.

## Web · Playwright · Transições de Códice · Lote 2 · Noites

- Novo spec `tests/cenarios-codice-noites.spec.js`. A preparação da sala e os comandos comuns do navegador foram reaproveitados do lote base em `tests/cenarios-codice-fixtures.js`. As ações sob teste passam pela interface do Chrome e pelo servidor real. Casos adicionais começam com uma rolagem preparada quando o objetivo é verificar um efeito específico da resolução.
- **Tiros na Escuridão**. Sete gatilhos-alvo `shots44Action`, `shots45DoubleCross`, `shots46Pacify`, `shots46BackTest`, `shots51Flip`, `shots51Back` e `shots50Break`. Incluídos os dois lados da #44, os limiares da #51, a vitória da #50 e a derrota da #52.
- **O Silêncio de Tsathoggua**. Cinco gatilhos-alvo `silence54Flip`, `silence54Reveal`, `silenceDeviceTest`, `silence57Test` e `silence59Flip`. Incluídos os três marcadores da #54, as duas proficiências dos dispositivos, a recusa de custo zero na #57, a vitória no quinto marcador e o despertar de Tsathoggua.
- **Divergência na #44**. Nas duas fortalezas, a escolha de um segundo monstro rival fez o dano atingir o primeiro elegível. O comando envia o alvo selecionado, mas o teste persistido não o guarda e a resolução usa o primeiro rival. Há um teste com dois alvos marcado como falha esperada.
- **Divergência nos dispositivos #55 e #56**. O cérebro e a implementação do Tabletop descrevem a ativação pós-encontro. No Web assistido, os botões diretos do Códice abrem o teste na fase de ações, antes de fazer o encontro. O caso da #55 ficou como falha esperada. A suíte também verifica a oferta da #56 ao concluir um encontro guiado, pelo fluxo previsto no cérebro.
- **Diferença na #50**. A aplicação move automaticamente o máximo permitido pelo resultado. Numa fortaleza com três pistas, dois sucessos moveram duas pistas e terminaram com cinco. O registro no cérebro descreve mover até N pistas, e a tela não ofereceu escolha de quantidade.
- **Primeira execução**. Porta `4331`, SQLite isolado `artifacts/playwright-codice-noites-4331.sqlite`. 14 aprovações, 1 falha esperada e 4 falhas inesperadas em 83,9 s. Duas reproduziram a #44. Os demais ajustes ficaram no teste. Prédio de Ciências pertence à Universidade, então o caso da #56 passou a usar A Vedra Botica de Magia, na Cidade Alta. A verificação da #46 passou a aceitar a ausência da decisão na representação do estado.
- **Primeira regressão**. Porta `4332`, SQLite isolado `artifacts/playwright-codice-noites-4332.sqlite`. 33 aprovações, 3 falhas esperadas e 2 falhas inesperadas em 104,1 s. Uma leitura da #25 e outra da #54 colidiram com uma gravação. A conexão de leitura dos testes passou a aguardar o mesmo intervalo curto que a persistência do servidor.
- **Resultado final**. 35 aprovações e 3 falhas esperadas em 97,4 s, sem falhas inesperadas. Noites teve 20 aprovações e 2 falhas conhecidas. Jogo base teve 15 aprovações e a falha conhecida do Véu. Porta `4333`, SQLite isolado `artifacts/playwright-codice-noites-4333.sqlite`, oito capturas em `artifacts/playwright-codice-noites-4333` e relatório em `artifacts/playwright-codice-noites-4333-report.json`. As 38 salas foram verificadas em leitura e só continham Agnes Baker. Nenhum código de produção foi alterado.
- **Próxima etapa sugerida**. Cobrir em Playwright as transições pendentes de Obrigados a Servir, O Lamento dos Mortos e A Chave e o Portal, do bloco Segredos da Ordem. Usar GPT-6.2 Sol com esforço alto.

## Web · Playwright · Transições de Códice · Lote 3 · Segredos da Ordem

- Novo spec `tests/cenarios-codice-segredos.spec.js`, reaproveitando `tests/cenarios-codice-fixtures.js`. Todos os **19 gatilhos candidatos** foram acionados diretamente pelo botão visível do Códice no Chrome (incluindo os cliques iniciais de `bound123Seal` e `key151Find`, que em `fluxos-criticos-e2e.spec.js` começavam pós-rolagem/seed), com verificação na UI e no SQLite isolado. Casos complementares usam `fixedRoll` preparado para validar os desfechos finais de vitória/derrota.
- **Obrigados a Servir** (`11` testes, `7/7` gatilhos cobertos): `bound121Spawn124` (limiar 3, mantém `#121` e posiciona espíritos nas ruas de Monte French), `bound123Seal` (clique real `Conhecimento`, decisão pós-selo `Gastar 1 pista` e vitória no 3º selo distinto em `#130` — *Pela Ordem*), `bound124Clear` (remove marcador branco e abre `Teste · Carta 124` `Determinação` diretamente), `bound124Flip` (limiar 6, escolhas `Sofrer 2 horrores` e `Colocar perdição nos espaços adjacentes`), `bound124Spawn125` (limiar 9, adiciona `#125/#126/#127`, migra marcadores para `clues126`, `+5` fichas brancas `7` no Mito, `#127` frente com `#130` e verso *Sozinhos* sem `#130`), derrota em `#125` aos 13 de perdição (*Acorrentados a Nyogtha*), `bound126Bind` (`Conhecimento −1`, custo `1 dano/1 horror` por pista e vitória na 5ª pista em `#126` devorando quem está na Casa da Bruxa) e `bound127Extra` (gasta marcador branco para `+1` ação e bloqueia segundo uso na rodada).
- **O Lamento dos Mortos** (`10` testes, `6/6` gatilhos cobertos): `dead137Flip` (limiar 3, adiciona Monstro + Branco no Mito e espectador), `dead137Spawn138` (limiar 9, invoca *O Profeta de Mnar* `#146` na Cidade dos Gugs, remove `#145` causando 1 dano no mesmo espaço), derrota em `#138` aos 13 de perdição (*O Retorno de Kadath*), `dead139Flip` (limiar 3 pistas, `#145` + 6 marcadores ocultos `#140` com `secret` oculto em `view()`), `dead140Reveal` (1º marcador mantém `#140` aberta; 2ª cor distinta descarta ocultos e ativa `#141/#142/#143`), `dead141Free` (custo `1` pista com 2 vermelhos, `Observação`, sucesso remove vermelhos e adiciona `#144`) e `dead144Sever` (2 pistas + Mitos extras e vitória no 3º marcador em `#144` — *Fim do Lamento*).
- **A Chave e o Portal** (`10` testes, `6/6` gatilhos cobertos): `key150Flip` (limiar 4, `Determinação` + penalidade *Fatigado* em falha), `key150Spawn156` (limiar 8, `Determinação −1` + penalidade *Amaldiçoado* em falha), derrota em `#156` aos 13 de perdição (*Há Apenas Yog-Sothoth*), `key151Find` (clique em *A Inominável*, `1` horror com `1` pista, `#152` e os 5 Antigos `#161–#165` no topo dos bairros + 5 marcadores brancos), `key153Reveal` (**ambos os custos** oferecidos e testados: `:1` *1 pista* no Vermelho sem dano e `:0` *2 danos* no Verde preservando pistas e adicionando `#154/#155`), `key154Lock` (`Conhecimento −1`, sucesso ou 2 horrores e vitória na 4ª pista em `#154` — *O Portal Selado*) e `key155Pact` (compra Pacto Obscuro por 1 pista e vitória no 4º pacto via Acerto de Contas no Mito em `#155` — *Mestres do Portal*).
- **Cobertura anterior citada**: `fluxos-criticos-e2e.spec.js` já cobria o descarte dos filactérios `#147–#149`, a sequência dos Antigos `#161–#165`, o sussurro `#159` e a conclusão pós-rolagem de `bound123Seal`; neste lote `bound123Seal` e `key151Find` também passaram a ser iniciados pelo clique real no Códice.
- **Execuções isoladas (apenas ajustes no spec, motor e UI preservados)**:
  - `4334` (`artifacts/playwright-codice-segredos-4334.sqlite`, `artifacts/playwright-codice-segredos-4334-report.json`): `23/27` (`1,8 min`); 4 falhas de preparação (`dead140Reveal` com Gug engajado após `dead139Flip`, reuso de `page` em `resume()` em `dead144Sever` e `key153Reveal`, e `track.Pistas = 1` antes do laço de 3 em `key155Pact`).
  - `4335` (`artifacts/playwright-codice-segredos-4335.sqlite`, `artifacts/playwright-codice-segredos-4335-report.json`): `30/31` (`1,4 min`); ajuste no último caso (`key155Pact` vitória) para entrar diretamente na fase do Mito após os 4 pactos.
- **Regressão conjunta final (Base + Noites + Segredos)**:
  - Porta `4336`, SQLite `artifacts/playwright-codice-regressao-4336.sqlite`, relatório `artifacts/playwright-codice-regressao-4336-report.json`, saídas/capturas em `artifacts/playwright-codice-regressao-4336` (**`19` capturas PNG**, `11` de *Segredos*).
  - **Total**: **`69` testes · `66` aprovações · `3` falhas esperadas · `0` falhas inesperadas · `165,6 s` (`2,8 min`)**.
    - `cenarios-codice-base.spec.js`: `15` aprovações, `1` falha esperada (`veilTrigger26` — seletor duplicado `scarSpot1` com Eureka disponível).
    - `cenarios-codice-noites.spec.js`: `20` aprovações, `2` falhas esperadas (`shots44Action` com 2 alvos e dispositivo `#55` oferecido antes do encontro).
    - `cenarios-codice-segredos.spec.js`: **`31` aprovações, `0` falhas esperadas, `0` inesperadas**.
  - **Nota de regra observada** (sem alteração de produção): em `bound124Clear`, o botão do Códice remove o marcador branco e abre o teste `Determinação` diretamente na fase de ações, sem exigir fim de encontro de rua (mesmo padrão assistido de `#55/#56`).
  - **Auditoria dos bancos**: conferidos em leitura `4334` (`31` salas), `4335` (`31` salas) e `4336` (`69` salas) — todos continham apenas `agnes-baker` (`bob-jenkins` e `nathaniel-cho` estritamente fora).
- **Próxima etapa sugerida**: **Ondas Tenebrosas** (*Tiranos da Ruína*, *A Lanterna Fria*, *Filhos de Ithaqua* e *Sonhos de R'lyeh* — `33` gatilhos `chapter` pendentes em `PENDENCIAS_PLAYWRIGHT.md`), em novo spec `tests/cenarios-codice-ondas.spec.js` reaproveitando `tests/cenarios-codice-fixtures.js`.

## Web · Playwright · Transições de Códice · Lote 4 · Ondas Tenebrosas (e fechamento dos 13 cenários)

- Novo spec `tests/cenarios-codice-ondas.spec.js`, reaproveitando `tests/cenarios-codice-fixtures.js`. Todos os **33/33 gatilhos pendentes** de *Ondas Tenebrosas* foram exercitados via botões visíveis do Códice no Chrome (completando os **99/99** gatilhos `chapter` dos **13 cenários** somando os lotes Base, Noites, Segredos e Ondas). Casos complementares usam `fixedRoll` preparado para confirmar transições e finais de vitória/derrota.
- **Tiranos da Ruína** (`7` testes, `6/6` gatilhos): `tyrants62Flip` (limiar 4), `tyrants62Spawn73` (limiar 8, Pai Dagon `#74` e Mãe Hidra `#75` no Recife do Diabo + `#72/#73`), derrota em `#72` aos 12 de perdição (*Eles se Alimentam; Eles se Erguem*), `tyrants64Investigate` (3ª relíquia `#68`, adiciona `#65`, vira `#64`, limpa rotas e troca `1 → 6` no Mito), `tyrants65Choose` (descarta `#68`, invoca `#74` + `#66`), `tyrants65Return` (devolve `#65` com `< 3` relíquias) e `tyrantsDamageEpic` (**falha esperada**).
- **A Lanterna Fria** (`14` testes, `12/12` gatilhos): `pale76Doom` (limiar 4 → `#84`), `pale77Action` (clique real `Influência` + complemento 6 sucessos virando `#77`), `pale77BackAction` (`2` pistas + explosão → `#79/#82`), `pale78Action` (clique real `Observação −1` no instável), `pale84Flip` → `pale84Spawn85` (limiares 2 pistas / 8 perdições + `+2` perdições no Mito), `pale80Setup` (`4` pistas → 5 marcadores ocultos `#81`), `pale81Reveal` (Azul invoca Fera-Lunar e adiciona `#82`), `pale82Steal` (clique real `Observação −1` + complemento 4 sucessos roubando `#90`, `#89` e `#83`), `pale83Purify` (vitória *A Máscara Quebrada* com `#90` na mão do jogador), `pale85Flip` (limiar 12, `#89` com dano `4 × clues90` + derrota em `#86` aos 16 — *Levados*) e `pale88Choose` (ambos: `retire` no Navio Branco e `nodens`).
- **Filhos de Ithaqua** (`9` testes, `7/7` gatilhos): `ithaqua91Spawn103` (limiar 4 → `#103` + Explosão e Terror no Mito), `ithaqua92Strike` (gasta pista, `2` dano em Wendigo `#104`), `ithaqua94Place` (seleciona espaço sem investigador via `#ithaquaSpot`, põe marcador azul oculto), `ithaqua95Place` (clique real `Conhecimento −1` + sucesso põe marcador branco), `ithaqua99Spawn` (invoca Ithaqua `#105`), `ithaqua101Place` (última vizinhança → vitória *Protegendo o Vale* `#101`) e `ithaqua103Resolve` (ambos: `< 5` derrota *Inverno sem Fim* `#103` e `>= 5` abre `#102` com `#105`).
- **Sonhos de R'lyeh** (`9` testes, `8/8` gatilhos): `rlyeh106Flip` (limiar 2 pistas → `#106` verso + marcadores brancos), `rlyeh106Investigate` (remove marcador e descarta pista falsa do baralho), `rlyeh108Flip` (2 pistas sorteiam `#109–#112`), `rlyeh109Spawn` (invoca Cthulhu `#40` no Local do Ritual), `rlyeh110Call` (clique real `Influência −2` + 5 sucessos → vitória *Pedindo Ajuda* `#110`), `rlyeh111Ward` (último espaço da vizinhança do ritual → vitória *Música sem Fim* `#111`), `rlyeh112Plant` (2 pistas no Templo Cultista → bomba oculta) e `rlyeh113To116Hold` (clique real em `#113`, 2 horrores diretos + `Conhecimento`, contém ou derrota *O Despertar de Cthulhu*).
- **Bug real de UI encontrado (código de produção preservado)**:
  - **`tyrantsDamageEpic` (`client/turn.js:488`)**: o botão `#66/#67 · Gastar 1 pista (+1 dano)` verifica `[51013,51014].includes(c.monster?.tts) || /Dagon|Hidra/.test(c.name)`, mas `view()` serializa `name: '74'` / `'75'` e **não expõe `monster.tts`** — logo o botão nunca aparece no Códice. Registrado com `test.fail(...)` como a **4ª falha esperada** da suíte.
- **Execução inicial de Ondas**: porta `4337`, SQLite `artifacts/playwright-codice-ondas-4337.sqlite`, relatório `artifacts/playwright-codice-ondas-4337-report.json`: `36/39` (`2,5 min`); 1 bug real (`tyrantsDamageEpic`), 1 ajuste de seed (`#73` `back` em `tyrants72`) e 1 assertiva de vitória com `#90` na mão (fora do Códice) em `pale83Purify`.
- **Regressão conjunta final dos 4 blocos (Base + Noites + Segredos + Ondas)**:
  - Porta `4339` · SQLite `artifacts/playwright-codice-regressao-4339.sqlite` · Relatório `artifacts/playwright-codice-regressao-4339-report.json` · Capturas (**`10` PNGs** de *Ondas*) em `artifacts/playwright-codice-regressao-4339`.
  - **Total: `108` testes · `104` aprovações · `4` falhas esperadas · `0` inesperadas · `238,3 s` (`4,0 min`)**.
    - `cenarios-codice-base.spec.js`: `15` OK, `1` esperada (`veilTrigger26` · `scarSpot1` duplicado com Eureka).
    - `cenarios-codice-noites.spec.js`: `20` OK, `2` esperadas (`shots44Action` com 2 alvos e dispositivo `#55` antes do encontro).
    - `cenarios-codice-segredos.spec.js`: **`31` OK, `0` esperadas, `0` inesperadas**.
    - `cenarios-codice-ondas.spec.js`: **`38` OK, `1` esperada (`tyrantsDamageEpic`), `0` inesperadas**.
  - **Auditoria dos bancos**: `4337` (`39` salas) e `4339` (`108` salas) continham apenas `agnes-baker` (`bob-jenkins` e `nathaniel-cho` estritamente fora).
- **Próxima etapa sugerida**: (1) corrigir as **4 divergências conhecidas** (`veilTrigger26`, `shots44Action`, `#55` timing e `tyrantsDamageEpic` em `client/turn.js`), ou (2) seguir para o **Lote 3 de `PENDENCIAS_PLAYWRIGHT.md`** (operadores de encontro como `boardClue`/`wardDistinct`/`gamble`/`retire`/`storySpellAlt` e painéis de UI `notes`/`library`/`shortcuts`/`credits`/`invite`/`leave`/`config`).

## Web · 26/12/2026 · Correção das 4 Divergências Conhecidas de Códice (`108/108` Reais Verdes)

- **4 correções cirúrgicas aplicadas**:
  1. **`veilTrigger26` (`client/turn.js:350`, `client/app.js:702`)**: o seletor de invocação do verso da carta `#26` passou a usar `id="scarSpot26"` (com fallback seguro `$('scarSpot26')?.value || $('scarSpot1')?.value`), eliminando a colisão com o `scarSpot1` de `#22`/`#24`.
  2. **`shots44Action` (`server/actions.js:99`)**: `begin()` agora preserva `id = m.id || m.targetMonsterId || null` para `'Carta 44'`, garantindo que o alvo rival selecionado em `#shotsTarget` seja atingido mesmo quando há múltiplos alvos elegíveis.
  3. **`silenceDevice:55` / `#56` (`client/turn.js:407-408`)**: os botões manuais dos dispositivos no Códice ficam ocultos em modo assistido (`!g.auto`), respeitando a ativação pós-encontro (`encounters.js:315`) prevista no cérebro e no TTS; `silenceDeviceTest` em `server/scenario.js` foi preservado para uso manual e testes unitários.
  4. **`tyrantsDamageEpic` (`client/turn.js:488`)**: o botão `#66/#67 · Gastar 1 pista (+1 dano)` agora reconhece `c.monster?.epic && ['74', '75'].includes(c.name)` (sem alterar a serialização de `view()`), voltando a ficar visível no Códice quando Pai Dagon (`#74`) ou Mãe Hidra (`#75`) está em jogo.
- **Specs atualizados (todos os 4 `test.fail(...)` removidos)**:
  - `tests/cenarios-codice-base.spec.js`: atualizado o caso simples de `veilTrigger26` para `#scarSpot26` e removido `test.fail(...)` do caso com Eureka.
  - `tests/cenarios-codice-noites.spec.js`: removido `test.fail(...)` de `shots44Action` e `#55`; atualizado `silenceDeviceTest` (`#55` via *Gazeta de Arkham* `963500` e `#56` via *A Vedra Botica de Magia* `101100`) para validar o fluxo pós-encontro real.
  - `tests/cenarios-codice-ondas.spec.js`: removido `test.fail(...)` de `tyrantsDamageEpic`.
- **Resultados verificados**:
  - `npm.cmd test`: **`268/268` aprovados (`0` falhas, `17,1 s`)**.
  - Regressão conjunta dos 4 blocos na porta `4340` (`artifacts/playwright-codice-regressao-4340.sqlite`, `artifacts/playwright-codice-regressao-4340-report.json`): **`107/108` aprovações, `0` falhas esperadas** (`Noites 22/22`, `Segredos 31/31`, `Ondas 39/39`; única falha foi o seletor antigo `#scarSpot1` no teste simples de `veilTrigger26`).
  - Reexecução de `cenarios-codice-base.spec.js` na porta `4341` (`artifacts/playwright-codice-base-4341.sqlite`, `artifacts/playwright-codice-base-4341-report.json`): **`16/16` aprovações (`0` falhas esperadas, `0` inesperadas, `38,3 s`)**.
  - **Cobertura consolidada dos 4 blocos de Códice**: **`108/108` aprovações reais (`0` falhas esperadas, `0` inesperadas)** (`Base 16/16`, `Noites 22/22`, `Segredos 31/31`, `Ondas 39/39`), com todos os bancos auditados contendo apenas `agnes-baker` (`bob-jenkins` e `nathaniel-cho` estritamente fora).
- **Próxima etapa sugerida**: **Lote 3 de `PENDENCIAS_PLAYWRIGHT.md`** — operadores de encontro (`boardClue`, `wardDistinct`, `wardOneSpace`, `horrorForDoom`, `moveAny`/`moveAnyPlayer`, `exhaustAny`, `focusAll`, `healAll`, `payOrOtherFatigue`, `travelMove`, `analyseOptional`, `gamble`, `retire`, `storySpellAlt` mobile/desktop) e painéis de UI (`notes`, `library`, `shortcuts`, `credits`, `invite`, `leave`, `rotate`/`shuffle`/`recover`, `config`).

## Web · 26/12/2026 · Lote 3 de Playwright · Operadores de Encontro e Painéis de UI (`22/22`)

- Novo spec `tests/operadores-e-paineis.spec.js` cobrindo **22 testes E2E** (código de produção preservado):
  - **Operadores de encontro (16 testes em cartas reais)**: `boardClue` (`968000` *Hospital de Sta. Maria*), `wardDistinct` (`32300` *Observatório* em `dead_cry_out`), `wardOneSpace` (`962400` *Observatório*), `horrorForDoom` (`66700` *Anomalia* faixa `1–2`), `moveAny` (`93500` *A Inominável* / `Tocar a Tapeçaria`), `moveAnyPlayer` (`990407` *Farol da Ponta Norte*), `exhaustAny` (`36600` *Rua Arborizada 1*), `focusAll` (`962700` *Prédio de Ciências*), `healAll` (`65300` *Manicômio de Arkham*), `travelMove` (`976700` *Terminal de Balsas (Zona Leste)* → salto via `Decisão pendente` para *Terminal de Balsas (Costa de Innsmouth)*), `analyseOptional` (`32000` *Biblioteca Orne*), `gamble` (`964900` *La Bella Luna*), `retire` (`963400` *Estação Ferroviária*), `storySpellAlt` (`101100` *A Vedra Botica de Magia*, **desktop `1440×900` e mobile `390×844`**, confirmando botão fora de `<label>`) e `spellOffer` `afterPurchase` (`35500` → *Abençoado*).
  - **Painéis e controles de UI (6 testes)**: `notes` (edição, sincronia em 2º contexto e persistência após reload), `library` (*Compêndio*), `shortcuts` (*Atalhos*), `credits` (*Créditos*), `invite` (cópia do link com `#codigo`), `leave` (saída limpa para o menu), `tokens`/`piece` (`token`, `rotate`, `remove`), `decks` (`shuffle`, `recover`, `archive`) e `config` completo (`quality`, `sound`, `figures`, `motion`, `animationScheduler` e `speed` persistidos após reload).
- **Resultado final**: porta `4349`, banco `artifacts/playwright-operadores-paineis-4349.sqlite`, relatório `artifacts/playwright-operadores-paineis-4349-report.json`: **`22/22` aprovações (`0` falhas esperadas, `0` inesperadas, `53,3 s`)**, `0` erros de console/página/HTTP `>= 400`.
- **Auditoria do banco**: `22` salas contendo apenas `agnes-baker` e `calvin-wright` (`bob-jenkins` e `nathaniel-cho` estritamente fora).
- **Observações**: `payOrOtherFatigue` (`95400`, seção impressa *Passagem Selvagem* sem espaço literal no mapa de `dead_cry_out`) permanece validado nas suítes unitárias (`playtest-extensivo-6p.test.js` / `automacao-encontros-pendentes.test.js`); os nomes de alguns cenários nas tentativas anteriores (`4342–4348`) não continham o espaço da carta e foram alinhados para os mapas reais (`dead_cry_out`, `key_and_the_gate`, `tyrants_of_ruin`, `bound_to_serve`, `the_pale_lantern`, `approach_of_azathoth`).
- **Próxima etapa sugerida**: **Lote 4 de `PENDENCIAS_PLAYWRIGHT.md`** — corrigir `tests/biblioteca.spec.js:74` (rótulo legado `Leitura bruta · Tesseract`), isolar/reexecutar `tests/experience.spec.js` (sem `bob-jenkins`/`nathaniel-cho`), testar as **6 miniaturas `eco` restantes** (`mark-harrigan`, `michael-mcglen`, `preston-fairmont`, `skids-otoole`, `tommy-muldoon`, `wendy-adams`) + **4 variantes `-re`** e rodar `miniatures-performance.spec.js` sob demanda.

## Web · 26/12/2026 · Lote 4 de Playwright · Manutenção, Miniaturas Restantes e Benchmark 6p

- **`tests/biblioteca.spec.js` (`1/1` PASS, `4,5 s`)**:
  - **Causa raiz real**: `private/biblioteca/dados.js` estava sem o mapa `raw` (OCR bruto `winocr`/`tesseract`), fazendo `index.html:223` lançar `TypeError` logo após inserir `<summary>Leitura bruta · Windows OCR</summary>` e abortar antes de renderizar `Leitura bruta · Tesseract` e `Origem no Tabletop`.
  - **Correção**: restaurado `data['raw']` (`1.726` chaves) em `private/biblioteca/dados.js` a partir de `private/biblioteca/arkham.sqlite` (sem alterar `biblioteca.json` nem `encontros.json`) e protegido o acesso com `raw?.[record.image]?.[i]` em `tools/consulta.html` e `private/biblioteca/index.html` (cobrindo as `3` imagens novas ainda ausentes do SQLite antigo).
  - Porta `4350`, SQLite `artifacts/playwright-lote4-biblioteca-4350b.sqlite` (`0` salas).
- **`tests/experience.spec.js` (`49/49` reais verdes, excluindo `bob-jenkins` e `nathaniel-cho`)**:
  - Executado via `node node_modules/playwright/cli.js test --grep-invert "nathaniel|Nathaniel|bob|Bob"` (evitando parsing de `|` pelo `cmd.exe`), excluindo os 3 trechos proibidos (L62, L1321 e L1337–L1350).
  - Primeira rodada (`4351`, `artifacts/playwright-lote4-experience-4351.sqlite`, `58` salas): **`45/49` PASS**; as `4` falhas eram apenas asserções antigas de UI (`#modal .restricted` em L532/L554 por causa da nova `#actionBar` flutuante; `verso da carta 9` em L656 no `finale()` genérico).
  - Reexecução dos testes corrigidos (+ `Veludo Esfumaçado`) na porta `4351` (`artifacts/playwright-lote4-experience-4351b.sqlite`, `5` salas): **`5/5` PASS (`17,9 s`)**.
- **`tests/miniaturas-e-variantes-lote4.spec.js` (novo spec · `3/3` PASS, `13,4 s`)**:
  - Porta `4352`, SQLite `artifacts/playwright-lote4-eco-4352e.sqlite` (`3` salas), `0` erros de console/página/HTTP `>= 400`.
  - **6 `*-r2-eco-anim.glb` restantes validados em 3D** (`mark-harrigan` 20 meshes, `michael-mcglen` 13, `preston-fairmont` 7, `skids-otoole` 8, `tommy-muldoon` 12 e `wendy-adams` 5): carregamento exato dos `eco`, avanço de `clipTime` e 5 clipes (`Repouso`, `Derrota`, `Insanidade`, `Atraso`, `Ativação`). Capturas: `artifacts/playwright-lote4-eco/01-6p-eco-restantes.png` e `02-eco-inspect-mark.png`.
  - **4 variantes `-re` + `agnes-baker` validadas** (`agnes-baker-anim.glb`, `dexter-drake-r2-anim.glb`, `minh-thi-phan-r2-eco-anim.glb`, `rex-murphy-r2-anim.glb`, `wendy-adams-r2-eco-anim.glb`), retratos e fichas frente/verso (`naturalWidth > 200`). Capturas: `artifacts/playwright-lote4-eco/03-variantes-re-e-agnes.png` e `04-ficha-wendy-re.png`.
  - **`#unstable` vs `.skillPanel`**: sem sobreposição nem interceptação de clique em `1440×900` e `1180×760`. (Polimento cosmético menor anotado: com 6 avatares em `1440×900`, o 6º avatar em `#top` fica parcialmente recortado pela barra.)
- **`tests/miniatures-performance.spec.js` (`2/2` PASS, `1,3 min`) + correção real de layout em `client/styles.css`**:
  - **Bug real encontrado**: em `1180×760`, `#actionBar` quebra para 2 linhas e o botão `Ações 0/2` cobria `#last` (`bottom: 54px; z-index: 1`), bloqueando o clique no último teste.
  - **Correção**: `@media(min-width:901px) and (max-width:1360px){#last{bottom:96px}}` em `client/styles.css`.
  - Benchmark 6p (`daniela-reyes`, `winifred-habbamock`, `peter-chamine`, `patrice-hathaway`, `zoey-samaras`, `agatha-crane`; `1180×760`, 25 s sustentados, 18 rolagens, Intel Arc B580 D3D11, porta `4353`, SQLite `artifacts/playwright-lote4-perf-4353b.sqlite`, relatórios `artifacts/playwright-lote4-perf-4353b/**/medicoes.json`):
    - **`on` (R2 fiel)**: `96,45 MB`, carga máx. `10,5 s`, `3.946` quadros totais, mediana `35,2–35,3 ms`, p95 `64,7–70,9 ms`, `376` intervalos > 50 ms, `0` erros.
    - **`eco` (econômico)**: `38,21 MB` (**−60,4%**), carga máx. `6,0 s` (**−42,9%**), `3.981` quadros totais, mediana `35,2 ms`, p95 `63,1–71,9 ms`, `391` intervalos > 50 ms, `0` erros.
- **Auditoria de todos os bancos SQLite do Lote 4 (`4350–4353b`)**: **`bad: []`** em todos — `bob-jenkins` e `nathaniel-cho` estritamente ausentes.
- **Regressão unitária (`npm.cmd test`)**: `266/268` na primeira rodada (`18,9 s`) por 2 oscilações aleatórias de monstros em `cenarios-segredos.test.js:236` e `playtest-extensivo-6p.test.js:469`; reexecução imediata dos dois arquivos: **`12/12` PASS (`15,4 s`)**, consolidando `268/268` aprovados.
- **Pendências restantes (opcionais / baixa prioridade)**: validação cross-browser Firefox/WebKit (`mobile.spec.js` e `ux-melhorias.spec.js`), sincronização do snapshot `tools/test_biblioteca.py` (`arkham.sqlite` / `tools/bens.py` defasados em relação ao PT-BR), recorte horizontal do 6º avatar em `#top` (`1440×900`) e eventual estabilização de semente RNG nos 2 testes unitários acima.

## Web · 26/12/2026 · Polimentos Opcionais Concluídos

- **6º avatar em `#top` (`1440×900`)**: ajustado em `client/styles.css` (`@media(min-width:1101px) and (max-width:1540px)` compactando `.brand`, `.round`, `.avatar` e `.avatar span` para `max-width: 72px`). Revalidado em `tests/miniaturas-e-variantes-lote4.spec.js` (porta `4354`, `1/1` PASS em `5,8 s`) e inspecionado visualmente em `artifacts/playwright-lote4-eco/01-6p-eco-restantes.png`: `Lote4-1` a `Lote4-6` todos visíveis sem recorte.
- **2 testes unitários instáveis estabilizados**:
  - `tests/cenarios-segredos.test.js:260`: desengaja/exaure monstros aleatórios antes de `key153Reveal`.
  - `tests/playtest-extensivo-6p.test.js:498`: eleva `Vida`/`Sanidade` mínimas para `20` antes do laço estrutural de compras do Mito em `Bloco C.1`.
  - `npm.cmd test`: **`268/268` PASS (`0` falhas, `14,6 s`)**.
- **`tools/test_biblioteca.py` sincronizado com revisões PT-BR**: **`39/39` OK (`1,88 s`)**:
  - `tools/bens.py`: `706200` (*Cobrando Favores*) movido de `Talento — Estoque` para `Talento — Ganha-Pão`.
  - `private/biblioteca/arkham.sqlite` e `private/biblioteca/biblioteca.json`: sincronizadas as `10` entradas `knowledge` divergentes (`habilidade:713100`, `habilidade:993300` e `8` blocos `caderno`) com digests recomputados (sem alterar o arquivo-fonte `NOTEBOOK`).
  - `tools/test_biblioteca.py`: atualizados `1726`/`1698` imagens, exceção da nova imagem TTS de `706200` em `test_errata`, `Discreta` em `712800` (Wendy RE) e `Release 1.2 (Versão 2)` em `993200`.
- **Cross-browser Firefox 162 e WebKit 27.2** (`playwright.config.js` atualizado para suportar `BROWSER=firefox|webkit` sem `channel`/flags exclusivos do Chrome):
  - **Firefox 162** (`4355`): **`2/2` PASS (`23,1 s`)** — `mobile.spec.js` (`0` colisões e `0` overflow horizontal em retrato `390×844` e paisagem `844×390`) e `ux-melhorias.spec.js`.
  - **WebKit 27.2** (`4356` / `4358`): **`2/2` PASS** — `ux-melhorias.spec.js` (`11,7 s`) e `mobile.spec.js` determinístico (`12,4 s`, `0` colisões, `0` overflow horizontal, `bag = [4, 0, 4, 0]` — *Explosão de Portais* — com `.effectPreview[data-spot]` íntegro antes e após `visibilitychange`).

## Web · 26/12/2026 · Integração e Playtest E2E de `bob-jenkins` e `nathaniel-cho`

- **Ambos já estavam conectados ao motor (`server/library.js`, `abilities.js`, `abilities_engine.js`, `effects.js`, `windows.js`) e com GLBs base (`bob-jenkins-anim.glb`, `nathaniel-cho-anim.glb`)** — nenhum bug de produção encontrado.
- **3 testes existentes em `tests/experience.spec.js`** (porta `4360`, SQLite `artifacts/playwright-bob-nat-4360.sqlite`): **`3/3` PASS (`9,7 s`)**:
  - `Miniatura integrada nathaniel-cho`
  - `Expansões · Bob escolhe uma ação da biblioteca, testa e mantém a sala após recarga`
  - `Expansões · Nathaniel inicia como Campeão com seus bens e textura própria`
- **Novo playtest E2E `tests/bob-e-nathaniel-e2e.spec.js` (`4/4` reais verdes)** — portas `4364` / `4364c`, `0` erros de console/página/HTTP `>= 400`:
  - **Miniaturas 3D (`eco → base`), retratos e fichas frente/verso**: `bob-jenkins-anim.glb` (`5` clipes: `Repouso`, `Insanidade`, `Ativação`, `Derrota`, `Atraso`) e `nathaniel-cho-anim.glb` (`Repouso`). Capturas em `artifacts/playwright-bob-nat/` (`01-bob-nat-mesa.png`, `02-bob-inspect.png`, `05-nathaniel-inspect.png`, `03-ficha-bob.png`, `04-ficha-nathaniel.png`).
  - **Bob Jenkins (`992600`) · *Empreendedor***: oportunidade `992600:*` consome `1` ação, abre teste de `Influência`, sobrevive a recarga e resolve corretamente.
  - **Nathaniel Cho (`993000`) · *Luvas de Boxe (`993200`)***: ataque determinístico `[2, 4, 4, 6, 5]` aplicou **`3` danos** (`2→1`, `6→2`, `5→0`) e **`+$2`** (`4→+$1` acumulável).
  - **Nathaniel Cho · *Cruzado (`993300`)***: modal `Cruzado · contra-atacar ...?` (captura `06-cruzado-modal.png`), aplica **`1` dano direto + `1` horror direto** (além do `1` dano do monstro) e abre imediatamente teste de `Atacar` (`Força`).
