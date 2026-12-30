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

## 27/12/2026 · Revisão da base e do cérebro · Lote 01

**Resultado — cinco divergências confirmadas nas cinco cartas.** As imagens em inglês sustentam as decisões da seção 3 do `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` de Yuri. Há também duas escolhas de cura ausentes no fluxo guiado e uma inconsistência na execução de #60 no mod inglês. Esta etapa registra o diagnóstico. Motor, base, transcrições, imagens e saves permanecem intactos.

### Fontes e correspondência das cartas

- Revisão do Web em `bce1922` e da pasta ativa `private/biblioteca/`. Comparei a impressão PT com `biblioteca.json`, `revisoes.json` e `sides`. A origem de Grimm em `sides` é `acervo`. No SQLite aberto para leitura, os nove trechos de `encounter_sections`, a regra de `codex_rules` e a habilidade de `card_abilities` coincidem com os respectivos JSON. A divergência já está nos efeitos compilados.
- Imagens dos saves em `../Arkham/` — `Release/Release 1.3 Experimental (Versão 5).json` (PT, SHA-256 começa em `513b982fd0426d1b`) e `EN_Release/EN Fan Update 2.0 (Experimental).json` (EN, `870ef57a86e423a6`). Li as faces em `private/biblioteca/faces/` e as imagens EN no cache do Tabletop Simulator. A tabela usa prefixos dos identificadores de imagem do Steam e posições a partir de zero. As linhas de Lua contam a partir de 1 dentro do `LuaScript` indicado.

| Carta | CardID PT → EN | Imagem PT → EN | Como reconhecer |
| --- | --- | --- | --- |
| Tsathoggua #60 | `27100 → 997800` | `D14B77C6 → 0B0FDEDD` | Verso. Frentes numeradas `B689C254 → F68B428D`. |
| Pensão da Ma | `53000 → 53000` | `87762FA3 → 6530DF1D` | Sonhos de R’lyeh 26/32, pintura das cidades submersas. |
| Clube do Tique-Taque | `60600 → 60600` | `5BCEAADA → C93D2139` | Distrito Comercial 1/2, ensopado de frutos do mar. |
| Visões da Lua | `971500 → 50907` | `FC858331 → CD63522A` | Nº 8, cultistas, faixas 0 / 1 / 2–3. EN 10×7, índice 7. |
| Contos de Fadas dos Irmãos Grimm | `565017 → 992317` | `136FC938 → C79F97E0` | Tomo de custo 4. Ambas as folhas 7×4, índice 17. |

**Risco de pareamento pelo GUID.** `8e5f09` levaria de `971500` à EN `50906`, que é a nº 7, dos Homens de Leng. A tradução de IDs no Lua global EN, linhas 794 e 801, associa `50906 → 971400` e `50907 → 971500`. O GUID `e1b14d` aparece tanto em `60600` quanto em `561000`, outro encontro no Clube (7/24, imagem EN `CC03884F`). Nos próximos lotes conferir também a numeração impressa, o texto e a tabela do save.

### Evidências por efeito e reprodução no Web

1. **Tsathoggua #60, após atacar.** EN diz “one additional horror”. PT exige dois. O ataque básico continua com 2 danos e 2 horrores. Cada atacado fica atrasado salvo se sofrer **1 horror adicional**. `codice.json → regras.60.epico.habilidade`, `tools/codice_spec.py:618–619`, `REGRAS_BOT.md:360`, `server/monsters.js:72` e `server/decisions.js:89,503–511` mantêm +2. Agnes começou com 6 de vida e 6 de sanidade. Após o ataque ficou com 4/4. Escolher atraso preservou 4/4 e marcou atraso. Escolher horror levou a **4/2**, quando deveria levar a **4/3**.
   - **Ressalva ao guia sobre o EN 2.0.** O Lua global PT usa 2 nas linhas 26253 e 26583–26588. No EN, a linha 32970 declara `quantidade = 1`, mas o disparo da linha 33732 passa por 33102–33107 e chama `R13_MAB.atrasado_ou_horror` (33300–33305). O texto oferece 2 e a função executa `r13_damage(s, 0, 2, ...)`, ignorando a quantidade. O objeto `brnctl`, linha 5344, ainda descreve +2. Evidência por leitura do código, sem executar o TTS.
2. **`53000.2` · Pensão da Ma.** A conversa é opcional em ambos os idiomas. Aceitar exige ficar Maculado para ganhar 1 pista da vizinhança e recuperar **2 de vida** em si ou em um aliado próprio. PT imprime sanidade. `encontros.json → cartas.53000.secoes[1]` traz `interacao.tipo = nenhuma` e aplica condição, pista e sanidade imediatamente. `resolverEncontro` devolveu `imediato`. Já o Lua `encdat:216` oferece escolha nas duas versões, com `hp 0 2 a` em PT e `hp 2 0 a` em EN.
   - No Web, `server/programs.js:145` já permite recusar e ainda chama `heal(0,2)`. Recusar preservou a pista. Quem já estava Maculado só pôde recusar. Aceitar deu Maculado e 1 pista, com vida/sanidade **2/2 → 2/4** em vez de **4/2**. Alice com 2 danos e zero horror ficou fora dos alvos.
   - **Escolha adicional em `53000.3`, Igreja Sul.** Preservar a pista incondicional e a recuperação de **2 de sanidade**. A carta permite pagar $1 e depois diz “may recover”. Recusar o pagamento funcionou. Depois de pagar, o Web exigiu alvo e rejeitou passar. Registrar as duas permissões separadamente.
3. **`60600.2` · Clube do Tique-Taque.** O ensopado permite recuperar **2 de vida** gratuitamente. Em seguida pode-se gastar $1 por **2 de sanidade**. Cada efeito admite o investigador ou um aliado próprio. PT imprime sanidade duas vezes. `encontros.json → cartas.60600.secoes[1]` e `encdat:270` PT repetem sanidade. EN usa `hp 2 0 a` seguido de `hp 0 2 a`.
   - **Escolha adicional.** “May recover” e “pode recuperar” permitem recusar o ensopado e ainda avaliar a bebida. A primeira cura está em `passos_iniciais` e o Web rejeitou `skip`. Com Alice apenas ferida, só apareceu Agnes. A sanidade foi **2 → 4 → 6** e a vida ficou em 2 após pagar $1. Recusar só o gasto manteve os $3. Nos dois casos de cura sem recusa, ver `server/encounters.js:265–269,611,761–771`.
4. **`971500.2` · Visões da Lua, exatamente 1 perdição.** O texto PT termina em “o feitiço deles fraqueja”. EN prossegue com “remove one doom from your space”. Sucesso em Influência sem modificador remove **1 perdição do próprio espaço**. Falha sem efeito. O Lua `encdat:559` de ambos os saves já traz `dm- esp 1`. `REGRAS_BOT.md:1337` resolve a dúvida de 504 e 510, mas `encontros.json → cartas.971500.secoes[1].desfechos.sucesso` e o programa Web continuam vazios. Em Docas do Rio, a ficha persistiu tanto com 1 sucesso quanto com 0. Preservar a diferença para a faixa 0, que permite escolher na vizinhança.
5. **`565017` · Grimm.** Por 1 ação, **um investigador ou aliado no mesmo espaço** recupera 1 de sanidade. EN inclui “or ally”, omitido em PT. `habilidades.json → 565017:curar_sanidade_grimm` usa `investigador_espaco`, assim como `tools/habilidades_mercado.py:290–296` e o Lua PT `brnctl:5880`. EN usa `investigador_ou_aliado_espaco` nessa linha, com alcance em `Global:34617`. Rever também `REGRAS_BOT.md:1008,1821`, `server/resources.js:123`, `client/effects.js:46` e `server/abilities.js:69,72`. Agnes e Tommy no mesmo espaço puderam recuperar sanidade individualmente (3 → 4). Alice Luxley com 1 horror foi recusada com “Aliado inválido” tanto sob controle de Agnes quanto de Tommy.

### Validação e retomada

- **16 verificações de comportamento executadas em memória** com Node 26.14.0, usando `lobby`, `apply` e `view`. Foram 2 para #60, 5 para 53000, 3 para 60600, 2 para 971500 e 4 para Grimm. Os resultados reproduzem o estado atual, inclusive as falhas. Cenários usados — O Silêncio de Tsathoggua, Sonhos de R’lyeh e A Lanterna Fria. Sem partidas persistidas, navegador, execução do TTS ou suíte completa nesta revisão.
- O [Guia da FFG, 400.1d–h, 405.4 e 415.5](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf) fundamenta custos e recuperação de aliados. Correspondem a 400.1d–h, 413.4 e 432.5 no Guia PT em `private/rules.json`. O [FAQ da FFG, Assets e Encounter](https://images-cdn.fantasyflightgames.com/filer_public/39/90/3990f6ae-b143-43a2-a1ea-8aff693addaf/ahb_faq_9-18-20-good.pdf#page=3) distingue aliados próprios de alvos com espaço explícito. Assim, Grimm pode atingir o aliado de outro investigador presente. As cinco diferenças de impressão seguem as imagens EN do mod e a decisão de Yuri de 27/12, sem atribuí-las a uma errata oficial.
- **Pendente de aprovação para corrigir.** Preservar as transcrições literais. Revisar fontes, exceções do Web, seleção de alvos e testes de regressão antes de recompilar. Para o próximo lote de revisão, começar pelos custos opcionais do anexo A (`1705.2`, `1707.2`, `1806.3`), aproveitando `53000.2` como controle já conferido.

## 27/12/2026 · Revisão da base e do cérebro · Lote 02 · Custos opcionais

**27 trechos de 26 cartas conferidos em PT e EN.** Os 11 trechos com opção dentro de um teste ou junto dele perderam a escolha no cérebro. Seis desses erros chegam à partida Web. Nos 16 trechos relacionados, encontrei mais uma compra sem escolha e duas escolhas incompletas no Web. Os outros 18 dos 27 preservaram a decisão examinada no jogo, apesar de divergências na base. Só documentação nesta etapa.

### Os três casos prioritários

- **1705.2 · Clube do Tique-Taque, Ecos das Profundezas 8/24.** Joey oferece analgésicos. “Você pode gastar $1” e “Se o fizer” vinculam o pagamento à cura de 3 de vida para o investigador ou um aliado seu. O teste de Observação vem depois. No Web, abrir o encontro com $3 já reduziu o saldo a $2. A única opção sem aliado era escolher o próprio investigador. A recusa foi rejeitada. Com $0, Agnes ainda recuperou vida de 2 para 5. Com Alice Luxley ferida, o efeito também permitiu remover os 2 danos dela.
- **1707.2 · Mesmo Clube, Azathoth se Aproxima 14/24.** A refeição de $1 também é opcional e recupera 3 de vida. O teste sobre os relógios independe dela. A base tem a mesma sequência automática de 1705.2. **No Web a escolha funciona.** Pagar levou o saldo de $3 a $2 e a vida de 2 a 5. Recusar preservou os valores. Com $0, apenas recusar estava disponível. Houve teste e foi possível ganhar a pista sem pagar.
- **1806.3 · Prédio de Ciências, Véu do Crepúsculo 4/24.** A oferta do professor é “You may spend one remnant to gain $3”. O jogador pode guardar o espólio e ainda testar Observação. Com 1 espólio e $0, o Web consumiu o espólio e concedeu $3 antes do teste, sem perguntar. **Com 0 espólios também concedeu $3** e registrou “Descartar 1 espólio”. Sucesso deu 1 pista e falha não deu pista, independentemente dos recursos.

**Critério.** O custo precisa ser pago integralmente para liberar seu benefício. A condição vale para a frase a que pertence. Nos três casos, passar em Observação dá 1 pista da vizinhança, mesmo após recusar ou não poder pagar. Conferido no Guia PT em `private/rules.json` e no [Guia de Referência da FFG, p. 5, regras 400.1d–i](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=5).

### Evidências das 11 opções associadas a testes

Mesmos saves, cache e convenção de imagens do lote 01. A coluna de fontes traz os prefixos das imagens PT → EN e a linha do objeto `encdat` em ambos os saves. O número depois do ponto é a posição do trecho contando de cima. Os IDs são PT, com o CardID EN indicado quando muda. Em todas as nove primeiras linhas, o teste de Observação é independente do gasto e o sucesso recebe 1 pista.

| Trecho | Oferta e condição impressas | Resultado no Web | Imagens PT → EN · Lua |
| --- | --- | --- | --- |
| 1705.2 | $1 por 3 de vida | Débito imediato, cura mesmo com $0 | `A5CC80AB → 7DBB73E4` · 8 |
| 1707.2 | $1 por 3 de vida | Pagar ou recusar | `A5CC80AB → 7DBB73E4` · 10 |
| 1806.3 | 1 espólio por $3 | Troca automática, recompensa sem espólio | `8F8B068D → 89230DA5` · 21 |
| 39711.3 (EN 39710) | Velma, torta de carne, $1 por 3 de vida | Débito imediato e cura mesmo com $0. Falha ainda dá Amaldiçoado | `754B845A → 55B78AF0` · 119 |
| 39715.1 | Bar do Hibb, $1 por 3 de sanidade | Pagar ou recusar | `754B845A → 55B78AF0` · 123 |
| 39716.3 | Velma, jornal antigo, $1 por 3 de vida | Pagar ou recusar | `754B845A → 55B78AF0` · 124 |
| 40115.3 | Igreja Sul, $1 por 3 de sanidade | Débito imediato e cura mesmo com $0. Falha ainda causa atraso | `64E8D107 → DBD68913` · 151 |
| 40314.2 | Hospital de Sta. Maria, $1 por 3 de vida | Débito imediato e cura mesmo com $0 | `7A190B62 → 6EA1E468` · 158 |
| 50300.2 | Hospital, $2 por 2 de vida. A carta explicita que o teste ocorre pagando ou não | Com $3 descontou $2. Com $1 tomou o único dólar. Com $0 também curou 2 | `E3BB5BD3 → D770415C` · 209 |
| 39921.1 | Após Determinação, passando ou não, pode ficar atrasado para ganhar 1 feitiço | Escolha nos dois resultados. Já atrasado, só recusa | `EF7E2988 → 28FBBE5F` · 137 |
| 962000.2 (EN 1713) | Clube, truques de bar. Sucesso cura 3 de vida grátis. Só na falha pode gastar $1 pela cura | Sucesso, recusa, pagamento e saldo zero coerentes | `DAF5DF79 → 7DBB73E4` · 464 |

- **Origem do erro.** `tools/encontros_parser.py:721–730,801–841` extrai efeitos do prefixo, do resultado do teste e da cláusula final sem preservar a escolha interna. O tratamento de custo opcional em 855–957 só é alcançado no fluxo sem teste. Em `encontros.json → cartas[ID].secoes[posição − 1]`, há 9 pares custo/benefício em `abertura.passos_iniciais`, 1 em `desfechos.sempre_depois` (39921) e 1 em `desfechos.falha` (962000). Os dois saves mantêm os 11 como `opt`, respectivamente em `i`, `d` e `f`. O Lua global PT 29197–29205 e EN 35914–35922 verifica se é possível pagar, pede confirmação e condiciona o benefício ao pagamento.
- **Por que o Web difere.** `server/encounters.js:78` prioriza os programas de `server/sections.js:38,52,58,60,139`. As cinco escolhas preservadas também constam de `programas.json`, `biblioteca.json → sections[].ops` e SQLite `sections.program`, em conflito com `encounter_sections.data`. Nos outros seis casos, `server/programs.js:188–189,265–305` produz perda de dinheiro ou gasto de espólio seguido do benefício. Em `server/encounters.js:411–419,519,611,761–771`, o débito é limitado ao saldo e o benefício continua mesmo sem pagamento integral. Uma futura correção deve preservar a sequência da carta e a possibilidade de recusar, sem transformar perdas obrigatórias legítimas em compras.

### Outros 16 trechos com custos, escolhas ou consequências relacionadas

| Trecho | Divergência na base e verificação no Web | Imagens PT → EN · Lua |
| --- | --- | --- |
| 50300.3 | A Vedra Botica de Magia dá 1 feitiço. Comprar o livro por $2 é opcional e só a compra dá 1 pista. Base e Web dão o feitiço, **somam $2** e entregam a pista de imediato. Reproduzido com $0 e $3. Lua preserva a compra | `E3BB5BD3 → D770415C` · 209 |
| 104000.3 | Igreja Sul. A base gasta $1, recupera 2 de sanidade e dá pista sem escolha. O Web permite recusar, exige saldo e só concede ambos os benefícios se pagar | `39BA23ED → 600B09FE` · 438 |
| 68400.3 | Igreja Sul. O chá permite recuperar 2 de sanidade e, separadamente, pode-se ficar atrasado pela pista. A base antecipa atraso e pista e repete o atraso no pagamento. O Web exige alvo para o chá, mas permite recusar o atraso e bloqueia o custo se já atrasado | `57E7330A → 34905880` · 316 |
| 970100.3 (EN 50805) | Cidade Congelada, 4+. A base reúne 2 danos diretos e descarte de aliado. O Web permite descartar um aliado para evitar os danos e retira 2 terrores em ambos os caminhos. **Com dois aliados descartou o primeiro sem perguntar qual** (`server/encounters.js:624–627`) | `BC71E6E3 → 2D81C9D2` · 545 |
| 96200.3 | Loja do Crepúsculo Prateado. A base impõe Pacto Obscuro e omite os 2 feitiços. No Web, fora da substituição de Sanford, aceitar dá Pacto e 2 feitiços. Recusar não concede nada | `7FAAC72A → D2111E3D` · 378 |
| 974800.1 (EN 61829) | Ordem Esotérica de Dagon. Mesmo erro de Pacto e mesma escolha preservada no Web. Nos dois casos já ter Pacto impediu pagar | `4DB500E5 → 11F71DA1` · 592 |
| 52800.3 | Casamento. A base acrescenta um gasto variável à abertura. A única contribuição é opcional, $2 por 2 de sanidade e 1 pista. Web correto | `6C04C672 → C78AFC5C` · 214 |
| 58200.3 | Doação. Mesmo gasto variável indevido. A base também perde a cura após “recupe”. No Web $1 dá 2 de sanidade e 1 pista, com recusa disponível | `1A31E3EE → CB942EB6` · 265 |
| 60900.3 | Prédio de Ciências. Ajudar na pesquisa é opcional. A base e os dois saves aplicam $3 e Maculado diretamente. O Web oferece aceitar ou recusar. Maculado vem como consequência | `63F23D20 → 27E6A540` · 273 |
| 990607.1 (EN 53707) | Ponta do Falcão. A base e os dois saves impõem 1 dano, pista e $3. No Web a recusa preservou vida, dinheiro e pista. Aceitar resolveu os três efeitos | `5D661F86 → F5D75661` · 671 |
| 991800.3 (EN 65900) | Almas Perdidas nº 4, faixa 3. A base e os dois saves impõem Fatigado, remoção das 3 perdições locais e ganho de 1 espólio. Web e `REGRAS_BOT.md:638` preservam a escolha | `37EA32C0 → A287FD54` · 691 |
| 34300.3 | A base trata dar $1 como receber. Web cura 2 de sanidade inicialmente e permite doar $1 para mais 2 | `977B0915 → D874CB0D` · 83 |
| 34600.3 | A base troca a doação por ganho de $1 e perde a concentração. Web cobra $1 se aceitar e permite concentrar duas proficiências, com `over: true` | `04F40AD6 → F447A896` · 86 |
| 61100.1 | Gazeta. O campo `custos` está vazio, mas o atraso aparece em `se_pagar`. Web permite ficar atrasado por $4 e bloqueia se já atrasado | `72F3EA7F → F46A0413` · 275 |
| 93400.2 (EN 93900) | Analisar o Texto. A base antecipa 1 horror e perde 2 feitiços. Web permite Pacto pelos feitiços e só aplica horror se recusar ou não puder pagar | `65DE38E0 → 41AAC759` · 350 |
| 972800.3 (EN 61814) | Sinalizar por Ajuda. Mesmo horror antecipado e omissão de 2 curiosidades na base. Web preserva escolha, itens e horror na recusa | `13D07CB9 → 11F71DA1` · 572 |

**Achados além do anexo A.** Quatro trechos ausentes da lista são `52800.3`, `60900.3`, `990607.1` e `991800.3`. Em `58200.3` o anexo já apontava a cura perdida. O gasto variável indevido é adicional. Conferir `tools/encontros_parser.py:52–54,259–273,895–964` e as exceções em `server/programs.js:67,73,87,90,135–137,144–150,156–163,175,182`. Em `96200.3` e `974800.1` os dois saves incluem `co Pacto Obscuro` tanto no início quanto no custo. O Lua executa a abertura antes de validar a escolha, o que pode inviabilizar a própria oferta (PT 29156–29159, 29531–29535, 29780, 29828 e EN 35873–35876, 36248–36252, 36497, 36545). Risco identificado por leitura, sem execução no TTS.

### Validação e continuidade

- Triagem por padrões em 2.088 seções. Revisão visual delimitada a **27 trechos** (23 do anexo A e 4 adicionais). A [imagem EN de 50300](https://steamusercontent-a.akamaihd.net/ugc/1016066330810980794/D770415C8ACC6D5F36EE28A0D089DD75EFA85679/) foi lida em memória e seu identificador completo conferido. Para Almas Perdidas, o Lua global EN 1370 associa `39bd5e` + `65900` a `991800`. O ID inglês 991800 isolado aponta para outra peça.
- Comparei as faces com `revisoes.json`, `biblioteca.json`, SQLite `sides` e `sections.body`. Reprocessei os 27 trechos em memória com `parse_section`. Aberturas e desfechos reproduzem `encontros.json` e `encounter_sections.data` nos 27. Os efeitos em `encdat` PT/EN coincidem entre si nos trechos examinados, inclusive onde ambos divergem das imagens.
- **100 verificações de comportamento em memória**, Node 26.14.0, com `lobby`, `apply` e `view`, incluindo aceitações, recusas, saldo insuficiente, cura de aliado, sucesso e falha. A execução final reproduziu as 100 expectativas sobre o estado atual, inclusive os defeitos. Na primeira rodada esperei a pista na ficha pessoal em 104000.3 e 68400.3. A frente de #121 (`B131A0CB`) e `server/scenario.js:762–781` confirmam o desvio para o Códice em Obrigados a Servir. Revalidei o aumento do contador de #121 e a saída de um monstro da reserva da Loja. Sem navegador, suíte completa ou alteração de sala persistida.
- **Sem correções aplicadas.** Mantidos motor, banco, cartas, transcrições e saves. Não repetir `53000.2`, documentado no lote 01. Próxima revisão sugerida — alternativas de custo “ou” interpretadas como cumulativas, começando por `33400.1`, `60700.1`, `961700.1` e `968000.2`.

## 27/12/2026 · Revisão da base e do cérebro · Lote 03 · Custos alternativos

**Dez encontros permitem escolher um custo e o cérebro devolve os dois juntos.** O Web preservou a escolha nos dez casos testados. Há uma limitação de movimento em `95400.3` e divergências adicionais em Almas Perdidas nº 5, inclusive nos dois saves do mod. Só documentação, sem correções.

### Evidências das cartas e resultado no Web

Triagem das 2.088 seções de 696 cartas por alternativas no texto, nos custos e no Lua. Conferi visualmente 11 pares de faces PT/EN. Os oito casos do anexo A do guia com “um custo OU o outro” coincidem com os oito registros `ou=1` de `encdat`. O anexo B acrescenta `101100.3`. A busca encontrou ainda `991700.1`, ausente dessas listas. Usei `970600.2` como controle para o “e” legítimo. Escolher o beneficiário de uma cura ou escolher entre recompensas não constitui alternativa de custo.

Fontes locais — `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A última coluna identifica os prefixos das imagens PT em `private/biblioteca/faces` e EN no cache de imagens do Tabletop Simulator, seguidos da linha do script do objeto `encdat` nos dois saves. O ID EN identifica a carta dentro da imagem inglesa quando há várias. Em Almas Perdidas, o Global EN, linha 1371, associa o GUID `e62e4f` e o ID `66000` a `991700`.

| Trecho PT · ID EN | Regra observada nas duas faces | Resultado da partida em memória | PT → EN · linha |
|---|---|---|---|
| 33400.1 · 33400 | Gazeta de Arkham 8/8. Dar a Doyle 1 pista **ou** 1 espólio por $4 | Recebeu $4 com qualquer opção e conservou o outro recurso | `7154A5CA → 55F74499` · 75 |
| 60700.1 · 60700 | Docas do Rio 2/2. Ficar atrasado **ou** gastar 1 espólio por 1 item comum | Recebeu 1 item. Já atrasado, só pôde gastar espólio ou recusar | `A6B6723E → 5B0792DD` · 271 |
| 961700.1 · 1716 | Docas do Rio 8/8. Pagar $3 **ou** 1 espólio a Joey por 1 item comum | Gastou exatamente $3 ou 1 espólio. Com $2, só o espólio serviu | `19B477D8 → 7DBB73E4` · 461 |
| 968000.2 · 40203 | Hospital de Sta. Maria 4/8. Você ou seu aliado recupera 2 de vida. Depois, pode gastar 1 pista **ou** 1 espólio para pôr 1 pista do banco na ficha de cenário | Vida de 2 para 4 inclusive na recusa. Só pagando, a ficha de cenário ganhou 1 pista. O cérebro omite essa recompensa | `E58E803A → 6EA1E468` · 524 |
| 95400.3 · 95300 | Passagem Selvagem 5/6. Gastar 1 espólio **ou** escolher **outro** investigador para ficar Fatigado. Mover 1 espaço ou ir a outra Passagem Selvagem | Cobrou uma alternativa e respeitou o alvo. Nenhum destino apareceu no espaço simulado. Ver limitação abaixo | `234206C6 → ACE7D9D0` · 370 |
| 961900.1 · 1714 | Docas do Rio 1/8. Pagar $3 **ou** 1 espólio para ficar Abençoado | Abençoado por qualquer das duas vias, sem cobrança dupla | `68A7FBFD → 7DBB73E4` · 463 |
| 962300.3 · 1813 | Prédio de Ciências 4/8. Dar 1 pista **ou** 1 espólio por $3 | Recebeu $3 e gastou só o recurso escolhido | `A07B1F02 → 89230DA5` · 467 |
| 963200.1 · 1919 | Gazeta de Arkham 1/8. Dar 1 pista **ou** 1 espólio a Minnie Klein por $3 | Mesmo comportamento de 962300.3 | `712C6D17 → 83B29294` · 476 |
| 101100.3 · 101100 | A Vedra Botica de Magia 2/2. Revelar 3 feitiços, comprar 1 **ou** ficar Fatigado para receber 1. Demais no fundo | Preço ou fadiga, uma carta no máximo. Bloqueou compra sem saldo, segunda fadiga e escolha de duas cartas. Recusa devolveu as três ao fundo | `BE2D1B0A → CADEC3F8` · 419 |
| 991700.1 · 66000 | Almas Perdidas nº 5, zero perdição no espaço. Atraso **ou** 1 horror para remover 1 perdição de qualquer espaço da vizinhança | Na Igreja Sul, removeu a ficha da Pensão da Ma por qualquer via. Já atrasado, pôde sofrer horror ou recusar | `EAEAAA14 → 39B3C0C9` · 690 |
| 970600.2 · 50809 | Cidade Congelada nº 10, 2–4 terrores. Ficar Amaldiçoado a menos que fique atrasado **e** Maculado | Correto cobrar os dois. Se já atrasado ou Maculado, não houve pagamento parcial e a maldição foi aplicada ao prosseguir | `ADCFBC91 → 2D81C9D2` · 550 |

### Onde a escolha se perde

- **Base e cérebro.** Nas 11 seções, o texto da face em `revisoes.json`, `biblioteca.json` e SQLite `sides` coincide. `sections.body` coincide com `texto_integral`. Reprocessei as seções em memória com `parse_section`. Aberturas e desfechos reproduzem `encontros.json`, e as seções coincidem com `encounter_sections.data`. Nos dez casos alternativos, a pergunta ainda contém “ou”, mas `abertura.interacao.custos` e `desfechos.se_pagar` registram uma sequência sem escolha estruturada. Com `pagou=true`, tanto `resolverEncontro` quanto `resolverEncontroCanonico` devolveram os dois custos. Em `968000.2`, a cura está na abertura e o desfecho contém apenas os custos. Em `95400.3` falta o alvo da fadiga. Em `101100.3` o plano junta compra e fadiga, sem indicar o destino dos demais feitiços. Ver `tools/encontros_parser.py:895–957`, `server/encounters_engine.js:296–309` e `server/orchestrator.js:585–595,2051–2059`.
- **Web.** A partida guiada usa programas próprios e reconhece alguns pares pelo texto. Ver `server/sections.js:89,97,136,138`, `server/programs.js:66,80,92,118,169,310–321` e `server/encounters.js:103–121,187–202,580–643,729–736`. Em `95400.3`, a condição foi oferecida apenas se outro investigador pudesse recebê-la. Nos 13 mapas iniciais expandidos de `mapOf` não encontrei espaço com o prefixo Passagem Selvagem. Ao injetar esse nome em `dead_cry_out`, como no teste `tests/automacao-encontros-pendentes.test.js:206–213`, as duas formas de pagamento encerraram o encontro sem deslocamento nem escolha. Sem adjacência ou outra passagem, `server/encounters.js:455–462` não abre a escolha. **Reprodução artificial**, ainda sem comprovação de acesso natural a esse encontro.
- **Mod PT/EN.** Os 11 registros de `encdat` diferem entre os idiomas apenas no texto e na pergunta. Nos oito com `ou=1`, o Lua separa custos possíveis. Na Botica, `revc 3 Fatigado compra` oferece as vias separadamente. Ver Global PT 29775–29781 e 29422–29448, EN 36492–36498 e 36139–36165.
- **Almas Perdidas nº 5.** As duas imagens e `REGRAS_BOT.md:639` concordam. Nos dois saves, a linha 690 traz `c=["de"]` e `p=["h 1","dm- viz 1"]`. O Lua exige atraso e executa horror antes da remoção ao aceitar (PT 29767, EN 36484). A primeira seção ainda tem `hi=99` e mínimo implícito zero. O seletor devolve a primeira faixa compatível, ocultando 1–2 e 3 (PT 29118–29123 e 29907, EN 35835–35840 e 36624). No Web, 1 e 2 abriram Determinação e 3 abriu Influência. No plano canônico de zero, a remoção veio como `op=colocar_perdicao` com `acao=remover`. A lista `eventos_em_cadeia` incluiu `colocar_perdicao` e `sofrer_dano`, embora a carta só permita remover perdição e a alternativa ao atraso seja horror. Ver `server/orchestrator.js:1329–1342,1396–1406`. Isso demonstra inconsistência no plano, sem evidência de dano extra ou de colocação de ficha na partida guiada.

### Validação e continuidade

**131 verificações em memória no Node 26.14.0**, todas reproduzindo o comportamento descrito, inclusive as divergências. Foram 11 resoluções com aceite e recusa, 11 planos canônicos, 13 mapas e 96 casos de partida com `lobby`, `apply` e `view` (56 dos sete pagamentos simples, 11 da Passagem, 16 da Botica, 8 de Almas Perdidas e 5 de Cidade Congelada). Para os pagamentos simples, testei os dois recursos disponíveis, só o primeiro, só o segundo e nenhum, incluindo recusa em todos os estados. SQLite aberto para leitura. Lua inspecionado sem executar o TTS. Sem navegador, suíte completa ou alteração de salas persistidas.

**Sem correções aplicadas.** Próximo lote sugerido — recompensas perdidas, começando por `34700`, `36300`, `73400` e `972200` do item 2 da seção 6 do guia. Aproveitar a evidência de `968000.2` já registrada aqui.

## 27/12/2026 · Revisão da base e do cérebro · Lote 04 · Recompensas perdidas

**20 trechos conferidos nas imagens PT/EN.** Em 19, falta pelo menos uma recompensa ou a instrução para recebê-la no cérebro. Em `965700.2`, o item está presente, mas perdeu o valor mínimo. Os quatro casos prioritários funcionaram na partida Web. **Três perdas automáticas chegaram ao Web** (`68800.3`, `97600.1`, `990701.3`). Em `35700.3`, o Web oferece uma recusa indevida. Os outros 16 reproduziram a recompensa examinada nos caminhos testados. Sem correções.

### Fontes e quatro prioridades

Usei as faces do mod nos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Nas tabelas, o primeiro ID é o trecho PT. O segundo é o CardID da imagem EN. A última coluna traz prefixos das imagens PT → EN e a linha no script do objeto `encdat` dos dois saves. Consultei `private/biblioteca/faces` e o cache de imagens do TTS. A [face EN de 47900](https://steamusercontent-a.akamaihd.net/ugc/1016066330810959318/EC948D6CF694E020C077BAED9EC62D2DBC21563A/) faltava no cache. Li a imagem em memória e conferi o SHA-1 completo do endereço. O Guia de Referência, p. 5, regras 400.1d–i em `private/rules.json`, fundamenta a separação de custo, efeito condicional e instrução independente.

| Trecho PT · EN | Evidência das faces e do Lua | Cérebro e resultado da partida Web | Imagens · linha |
|---|---|---|---|
| 34700.1 · 34700 | Sociedade Histórica 5/8. “Receber dois itens de curiosidade”, em inglês “gain two curios”. Lua `it u 2` | O aceite só contém Pacto Obscuro. Web retirou 1 Pacto e entregou 2 curiosidades. Recusa ou Pacto prévio não deu itens | `F995B9A1 → FC9426EB` · 87 |
| 36300.2 · 36300 | Ponte 5/8. O favor rende “dois feitiços”. Lua `fe 2` | Só Pacto no aceite. Em Rua com Ponte 1, o Web entregou exatamente 2 feitiços pelo Pacto, zero na recusa e com Pacto prévio | `DD65B45A → E22C5070` · 102 |
| 73400.2 · 73400 | Botica de Curiosidades, O Lamento dos Mortos 14/28. Motivado antes de Observação. “Ganhe uma pista de sua vizinhança” no sucesso. Lua `i=["co Motivado"]`, `s=["cl 1"]` | Abertura correta, sucesso vazio. Web manteve Motivado nos dois resultados. Só no sucesso retirou a ficha da Zona Norte e passou de 1 para 2 pistas pessoais | `91C8FFF4 → 109CDEEC` · 339 |
| 972200.2 · 61805 | Colégio Hall 6/8. Pode ficar atrasado pelos diários e receber 2 feitiços. Lua `de` seguido de `fe 2` | Só atraso no aceite. Web deu 2 feitiços ao ficar atrasado. Recusa preservou o estado e quem já estava atrasado não pôde pagar novamente | `081606EE → 11F71DA1` · 566 |

### Divergências reproduzidas na partida Web

| Trecho PT · EN | Regra nas duas faces | Resultado observado | Imagens · linha |
|---|---|---|---|
| 68800.3 · 68800 | A Vedra Botica de Magia, Obrigados a Servir 21/24. Ficar Fatigado por 1 pista da vizinhança e 1 feitiço. Lua `fe 1` e `cl 1` | O cérebro e o Web dão só o feitiço após a fadiga. A ficha ficou em Cidade Alta e a carta voltou ao baralho da vizinhança. Com #121 na frente, seu contador continuou em 0 e a reserva da Loja em 10 | `80022006 → 95DDC9D5` · 319 |
| 97600.1 · 97600 | Cidade dos Gugs, O Lamento dos Mortos. Sofrer 1 dano por 1 pista e 1 curiosidade. Lua `d 1`, `cl 1`, `it u 1` | O cérebro omite o item. Web reduziu a vida de 5 para 4, deu a pista, descartou o evento e encerrou sem curiosidade | `65863903 → 1D7958C6` · 392 |
| 990701.3 · 66701 | Botica de Curiosidades do Neil, Sonhos de R’lyeh 2/32. Gastar 1 espólio por 1 pista e 1 curiosidade. Lua `sp- 1`, `cl 1`, `it u 1` | O cérebro omite o item. Web consumiu o espólio, deu a pista e descartou o evento sem oferecer curiosidade. Sem espólios, o pagamento foi bloqueado | `F2205A90 → 5169CFBD` · 673 |
| 35700.3 · 35700 | A Vedra Botica de Magia 7/8. Passando em Conhecimento, retirar os 2 feitiços do topo, receber 1 e devolver o outro ao fundo. O inglês diz “draw”, sem custo em dinheiro | Sucesso vazio no cérebro. Com $0, o Web permitiu escolher qualquer um dos dois corretamente, mas também ofereceu **Passar**. Essa opção devolveu ambos ao fundo, sem receber carta. Falha deixou o topo intacto | `C6DFD105 → 227384B7` · 96 |

**Controle de #121.** Em `68400.3` no mesmo cenário, a pista saiu da mesa, o contador foi a 1 e a reserva de 10 para 9. Em `68800.3` não houve interceptação. Os três eventos com perda automática já começam com a lista de recompensas incompleta em `g.story.steps[0].then`. Ver `server/programs.js:300–326,329–334`, `server/encounters.js:78,303–306,530–536`, `server/engine.js:422–430,457` e `server/scenario.js:762–781`. A carta reservada `990701` foi colocada diretamente em encontro, sem testar o desbloqueio de Kingsport.

**Escolha de feitiço.** Em `35700.3`, `revg 2` chama a escolha obrigatória no Lua (Global PT 29410–29421 e 23148–23156, EN 36127–36138 e 29865–29873). O programa Web usa o modo gratuito. O menu inclui `skip` e o servidor aceita devolver tudo. Ver `server/programs.js:103`, `server/encounters.js:193–208,738–748` e `client/app.js:271`.

### Demais recompensas e restrições conferidas

| Trecho PT · EN | Imagem comparada ao cérebro | Resultado da partida Web | Imagens · linha |
|---|---|---|---|
| 32500.2 · 32500 | Biblioteca Orne. Guardou 2 horrores e perdeu os 2 feitiços | Sanidade de 5 para 3 e 2 feitiços | `7DFCA352 → 0F13A519` · 66 |
| 47900.1 · 47900 | Caverna Negra. Primeiro feitiço garantido. Aceitar Pacto dá 1 dano, **mais** 1 feitiço e 1 pista. Falta o segundo feitiço | Recusa conservou o primeiro. Aceite deu ambos, dano e pista. Com Proteção de Pele como primeiro feitiço, dispensar a proteção retomou a sequência | `30EAF60A → EC948D6C` · 185 |
| 54600.2 · 54600 | Botica de Curiosidades. Maculado por 1 tomo que seja curiosidade e 1 pista. Falta o tomo | Recebeu ambos. O programa filtra só Tomo. Os 8 tomos encontrados na pilha e vitrine examinadas também eram curiosidades. O Lua exige os dois traços (`ut`, PT 29139, EN 35856). Risco se o acervo mudar | `E8382840 → D55B032A` · 231 |
| 74900.1 · 74900 | Morro do Carrasco. Item comum antes do teste. Falta a pista do sucesso de Observação | Item em ambos os resultados e pista só no sucesso | `A8FB66F1 → 5D8A1041` · 347 |
| 94000.1 · 93400 | A Inominável. Falta a curiosidade inicial antes de libertar o estranho ou se esgueirar | Recebeu 1 curiosidade antes de aparecerem as duas opções. Revisão só da abertura | `44425EE4 → 2346D704` · 356 |
| 96800.2 · 96300 | Vale de Pnath. Só constam os 2 horrores. Falta 1 item comum | Aceite reduziu sanidade em 2 e deu 1 item comum | `D54AD181 → 21202B7A` · 384 |
| 97900.1 · 97900 | Cidade dos Gugs. Pista antes da escolha. Faltou a curiosidade por 2 danos | Manteve a pista inclusive na recusa. Só pagando perdeu 2 de vida e recebeu 1 curiosidade | `F54C479E → A124F696` · 395 |
| 962500.2 · 1814 | Biblioteca Orne. Pacto por 3 feitiços, 2 espólios e 1 tomo. Guardou só os espólios da recompensa. **Além do anexo A**, os custos incluem uma condição aleatória antes do Pacto, inexistente nas duas faces | Um único Pacto e todas as recompensas. Lua `fe 3`, `sp+ 2`, `it t 1`, sem condição extra | `CF91D1E5 → 89230DA5` · 469 |
| 965700.2 · 39506 | Delegacia de Polícia. Falta a restrição de valor ≥ $4 do item comum tanto no sucesso de Observação quanto gastando 1 pista | Ambas as vias respeitaram o mínimo. Sem pista, só houve teste. Falha não deu item | `3F5F79EC → 55B78AF0` · 501 |
| 975600.3 · 61837 | Lar de São Erasmo. Pacto por 2 itens comuns, senão Maculado. Faltam os itens | Deu 2 itens pelo Pacto. Recusa ou Pacto prévio levou a Maculado | `56812AF3 → 11F71DA1` · 600 |
| 32000.2 · 32000 | Biblioteca Orne. Sucesso permite analisar 1 pista e receber 1 tomo. O cérebro registra `receber_pista` com origem `analisar` e omite o tomo | Sucesso deu tomo com ou sem análise, inclusive sem pista pessoal. Só ao analisar a ficha de cenário ganhou 1 pista. Lua `an 1 o` e `it t 1` | `7B1C2C30 → 650295D3` · 61 |
| 974800.1 · 61829 | Ordem Esotérica de Dagon. Controle do lote 02. A base só dá o Pacto inicial e perde os 2 feitiços. Os saves repetem Pacto na abertura e no custo | Confirmados 2 feitiços ao aceitar e nenhum na recusa ou com Pacto prévio. Não contar novamente como achado novo | `4DB500E5 → 11F71DA1` · 592 |

### Rastreabilidade, validação e continuidade

- Triagem das 2.088 seções de 696 cartas por palavras de ganho e comparação de instruções diretas `it`, `fe` e `cl 1` em `encdat` com as categorias de efeito da base. Os três casos adicionais de recompensas plurais `93400.2`, `96200.3` e `972800.3` já constam do lote 02. A pista de `968000.2` consta do lote 03. Esta rodada cobre itens, feitiços e pistas. Curas e concentração seguem pendentes.
- Nas 20 seções, os textos coincidem entre `revisoes.json`, `biblioteca.json` e SQLite `sides`. `sections.body` coincide com `texto_integral`. Reprocessar com `parse_section` em memória reproduziu as aberturas e desfechos de `encontros.json`. As 20 seções coincidem com `encounter_sections.data`. Nos dois saves os comandos das recompensas coincidem. As traduções dos rótulos das opções de `94000` diferem.
- Padrões em `tools/encontros_parser.py:186–220,487–521,526–527` incluem busca por “receba” que perde “ganhe”, nomes singulares que perdem “feitiços” e “itens”, e “uma condição” interpretada como aleatória mesmo seguida de “de Pacto Obscuro”. Conferir também `server/encounters_engine.js:242–324`, `server/orchestrator.js:585–595,2051–2059`, as exceções em `server/programs.js:75,103,133–178` e o mínimo de preço em `server/sections.js:85,115`.
- **96 verificações em memória por execução, três execuções finais consecutivas sem falhas** no Node 26.14.0. Foram 20 verificações de abertura e resolução, 20 do plano canônico e 56 de partida com `lobby`, `apply` e `view` (36 de pagamento, 16 de testes de perícia, 2 de efeitos iniciais e 2 controles). As expectativas reproduzem o comportamento atual, inclusive os defeitos. Encontros preparados diretamente com Agnes, uma pista na vizinhança dos eventos e resultados de dados controlados. Na preparação da verificação, ajustei a comparação da quantidade de monstros da Loja e tratei a reação opcional de Proteção de Pele. Sem mudanças no projeto para rodar os testes.
- **Apenas registro em PROGRESS.md.** SQLite em leitura, sem correções, execução no TTS, navegador ou suíte completa. Próximo lote sugerido — curas perdidas, começando por `34500.3`, `35700.2`, `55500.1` e `57200.1`, comparando investigador e aliado, cura inicial e cura adicional.

## 27/12/2026 · Revisão da base e do cérebro · Lote 05 · Curas perdidas

**21 trechos de 20 cartas conferidos nas faces PT e EN.** O cérebro omite uma cura em 17 trechos, perde o alvo ou a quantidade em outros 3 e preserva as duas curas do controle `64700.1`. O total inclui a revalidação de `58200.3` do lote 02. No Web, **10 trechos apresentaram divergências**. Em 3 a cura desapareceu, em 2 o alvo ficou restrito ao investigador, em 1 a quantidade ficou fixa e em 5 faltou a opção de dispensar a cura. `991008.2` pertence a duas categorias. Os demais 11 reproduziram a parte examinada. Nenhuma correção aplicada.

### Quatro prioridades

| Trecho PT · CardID EN | Carta impressa nos dois idiomas e instruções do mod | Base e partida Web | Imagens PT → EN · linha de encdat |
|---|---|---|---|
| 34500.3 · 34500 | Igreja Sul 3/8. Você ou um aliado recupera 2 de sanidade. Pode ficar atrasado para recuperar “mais dois”. Lua `hp 0 2 a` antes e após `de` | A base só guarda o atraso no aceite. Web permitiu as duas curas no mesmo alvo ou em alvos diferentes. Agnes passou de 1 para 3 e depois 5. Recusar ou já estar atrasada preservou a primeira cura | `71B75FBB → 2087B278` · 85 |
| 35700.2 · 35700 | Hospital de Sta. Maria 7/8. Você ou um aliado recupera 1 de vida, depois pode gastar $1 por “mais três”. Lua `hp 1 0 a` e `hp 3 0 a` | A base só guarda o gasto no aceite. No Web, vida de 1 para 2 e depois 5. Sem dinheiro ou recusando, ficou em 2. Foi possível curar Arthur na primeira etapa e Agnes na segunda | `C6DFD105 → 227384B7` · 96 |
| 55500.1 · 55500 | Manicômio de Arkham, A Lanterna Fria 10/24. $1 para você ou um aliado recuperar 2 de sanidade. Se pagar, ganha 1 pista da vizinhança. Lua `hp 0 2 a`, `cl 1` | **Perda no Web.** Aceite só tem gasto e pista. Com $1 e sanidade 1, Agnes ficou com $0, sanidade 1 e 2 pistas em vez de 1. Não houve escolha de alvo, mesmo com horror em Arthur | `ACBAF4BD → 92A56183` · 239 |
| 57200.1 · 57200 | Bar do Hibb, Tiranos da Ruína 3/24. Mesmo custo e efeitos de 55500.1. As duas faces PT imprimem “recupe” e as duas EN dizem “recover two sanity” | **Perda no Web.** Reproduzidos o mesmo débito, a retirada da pista da mesa e o encerramento sem cura. Em ambos os eventos, recusar conservou dinheiro e ficha. Sem $1, só foi possível recusar | `11E1BB4B → 6E43B4D2` · 255 |

### Outras perdas, alvos e quantidades

| Trecho PT · CardID EN | Evidência e divergência | Imagens PT → EN · linha de encdat |
|---|---|---|
| 990702.1 · 66702 | Hospital Congregacional. $2 por 2 de vida para você ou aliado e 1 pista. Lua `hp 2 0 a`, `cl 1`. Base e Web só cobram e dão a pista. Vida de Agnes permaneceu em 1. Com Agnes ilesa e Arthur ferido, os 2 danos dele permaneceram | `F2205A90 → 5169CFBD` · 674 |
| 991008.2 · 66708 | Primeira Mercearia Nacional. $1 por 1 pista e, em seguida, você ou um aliado **pode** recuperar 2 de vida. PT traz “uma aliado”, EN confirma “you or an ally may recover”. Lua `cl 1`, `hp 2 0 a`. O cérebro grava `alvo=proprio`. Web só ofereceu Agnes, rejeitou Arthur e a recusa da cura. Com Agnes em 6/6, a cura foi desperdiçada mesmo com o aliado ferido | `F2205A90 → 5169CFBD` · 684 |
| 33900.2 · 33900 | Armazém. Você ou um aliado recupera 1 de sanidade **por item comum comprado** da vitrine. Lua `hpv 0 1 a` multiplica pela quantidade. O cérebro registra 1 fixo. Com 0, 1, 2 e 3 compras o Web recuperou respectivamente 0, 1, 1 e 1. Com três compras, Agnes passou de 1 para 2 em vez de 4. Escolhendo Arthur, foi removido só 1 dos 2 horrores | `8BED49EB → D2C9BEB9` · 80 |
| 975800.2 · 61839 | O Corda e Âncora. A face EN diz “spend $1 for each ally and investigator in your space to recover one sanity” e inclui quem paga. O cérebro e o Web registram $1 por 1 de sanidade só para o próprio investigador. Com $5, Agnes, Tommy e três aliados no espaço, apenas Agnes recuperou 1. Não houve nova oferta. Ver conflito de custo abaixo | `78CFECAF → 11F71DA1` · 602 |

**Custo de 975800.2 ainda em disputa.** `REGRAS_BOT.md:770` registra a dúvida antiga. A convenção posterior em `REGRAS_BOT.md:1323` e `PROGRESS.md:398` é $1 no total para que cada investigador e aliado no espaço recupere 1. Já o guia de revisão, anexo A, linha 293, indica $1 por beneficiário. O Lua `cura$` pergunta repetidamente se deseja gastar $1, até o número de investigadores e aliados presentes ou até acabar o dinheiro. A cada pagamento escolhe um alvo e não usa a variável `usados` para excluir alvos anteriores (Global PT 29493–29507, EN 36210–36224). A restrição do Web a quem paga diverge de ambas as leituras. Mantida a convenção documentada para referência, sem decidir uma mudança de custo.

**Três curas coletivas ou variáveis exigem tratamento distinto.** Em 33900 o mod contabiliza compras (Global PT 29299 e 29555–29558, EN 36016 e 36272–36275). No Web, `server/programs.js:302–306` prepara um efeito fixo e `server/encounters.js:549–569` o aplica uma vez se houve compra. Em 65300 a cura abrange só quem paga e seus próprios aliados. Em 975800 o texto inclui os demais investigadores e aliados no espaço.

### Curas presentes no Web e ausentes no cérebro

| Trecho PT · CardID EN | Carta, comparação e testes | Imagens PT → EN · linha de encdat |
|---|---|---|
| 58200.2 · 58200 | Pensão da Ma. A pista vem primeiro. O cérebro perde 3 de vida por $2. Web preservou a pista mesmo sem pagar e ofereceu investigador ou aliado no aceite | `1A31E3EE → CB942EB6` · 265 |
| 58200.3 · 58200 | Igreja Sul. $1 por 2 de sanidade e 1 pista. Além da cura perdida, a base antecipa gasto variável, já identificado no lote 02. Web cobrou só $1 e permitiu curar Arthur antes da pista | `1A31E3EE → CB942EB6` · 265 |
| 62000.1 · 62000 | Hospital Congregacional. Cura inicial opcional de 2 de vida e mais 2 por $1. O cérebro perde a segunda. **Web exige alvo na primeira**, mas permite recusar a segunda | `7464C056 → F30AC9B6` · 283 |
| 65300.1 · 65300 | Manicômio. Após 2 de sanidade para você ou aliado, $2 dão 2 a você e a **cada aliado seu**. Falta o efeito coletivo na base. No Web, Agnes de 1 para 5 nas duas etapas, Arthur de 2 horrores para 0 e Delphinia de 3 para 1. Tommy e Jenica, aliada dele, não foram curados | `853D66A8 → ACBB2F9F` · 292 |
| 972100.1 · 61806 | Hospital Congregacional. Atraso por 3 de vida. Base só registra atraso. Web curou e bloqueou novo pagamento quando já atrasado | `9678FBCF → 11F71DA1` · 565 |
| 972300.1 · 61802 | Hospital Congregacional. Pacto Obscuro por toda a vida e sanidade do investigador. Só o Pacto ficou na base. Web restaurou Agnes de 1/1 para 6/6, sem curar aliado. Pacto prévio bloqueou a oferta | `DAF352E8 → 11F71DA1` · 567 |
| 973100.2 · 61811 | Recife do Diabo, Acelerar até o Porto. Sucesso de Determinação permite 3 de sanidade para você ou aliado. Sucesso vazio no cérebro. Web fez aparecer a pista da abertura e curou, mas **exigiu escolher um alvo**. Falha com alocação em Agnes causou 1 dano e 1 horror | `D189756B → 11F71DA1` · 575 |
| 974600.2 · 61831 | Primeira Mercearia Nacional. $2 por 2 de vida. Faltou a cura na base. Web aceitou ambos os alvos e bloqueou pagamento com $1 | `06ABB889 → 11F71DA1` · 590 |
| 974900.2 · 61824 | Mesma mercearia. Cura inicial opcional de 2 de vida, mais 2 por $2. A base perdeu a segunda. **Web exigiu alvo na primeira** e aceitou alvos distintos | `43AB09E4 → 11F71DA1` · 593 |
| 975200.2 · 61833 | O Corda e Âncora. Cura inicial opcional de 2 de sanidade, mais 2 por $1. A base perdeu a segunda. **Web exigiu alvo na primeira** e aceitou alvos distintos | `759695AD → 11F71DA1` · 596 |
| 990409.2 · 55409 | O Corda e Âncora. Pista antes da oferta de $1 por 2 de sanidade. A base perdeu a cura. Web deu a pista até na recusa e curou só no aceite | `E966585F → 49F3CB9F` · 663 |
| 990813.2 · 66713 | Mesmo local e sequência. PT “receba dois de sanidade”, EN “gain two sanity”. A base perdeu a cura. Web deu pista e preservou a escolha de alvo ao pagar | `F2205A90 → 5169CFBD` · 677 |
| 64700.1 · 64700 | **Controle positivo.** Manicômio. Primeira cura de 2 de sanidade e outra de 2 por $1. As imagens, o cérebro, o mod e o Web coincidem. `REGRAS_BOT.md:1323` também menciona “ao passar”, mas as duas faces desse trecho só oferecem pagamento, sem teste | `D049ADCD → 62E3ABA8` · 286 |

### Evidências comuns e validação

- **Fontes.** Faces PT em `private/biblioteca/faces` e EN no cache de imagens do TTS, identificadas por `CustomDeck` e CardID nos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As linhas das tabelas são do script do objeto `encdat`. Os comandos PT e EN coincidem nos 21 trechos. Os prefixos repetidos em imagens com várias cartas são diferenciados pelo ID. Guia de Referência em `private/rules.json`, regras 413.4, 434.5, 434.10, 443.9, 460.5 e 460.10, sobre remoção de dano ou horror e escolhas em encontros.
- **Onde a cura se perde.** Triagem das 2.088 seções de 696 cartas, com 374 seções contendo instruções diretas de cura no Lua. Confirmei as 10 ocorrências de “recupe” em 9 cartas do guia. As 10 perderam a cura correspondente. O padrão de `tools/encontros_parser.py:344–369` também não abrange “mais dois”, “mais três”, “recuperem”, “toda a sua vida e sanidade”, “três sanidades”, “pontos adicionais” ou “receba dois de sanidade”. Em `991008.2` o teste literal de “você ou um aliado” não reconhece “uma aliado”. A ausência da recompensa já aparece nos dados antes de chegar à partida. Dados e comportamento são evidências distintas.
- **Cura facultativa.** Em `62000.1`, `974900.2` e `975200.2` na abertura, `973100.2` no sucesso e `991008.2` após a pista, o texto EN usa “may” e o PT “pode”. Com alvos feridos, o Web não ofereceu recusa e rejeitou `skip`. Mesmo com todos ilesos, exigiu selecionar Agnes. Ver `server/encounters.js:265–269,761–770` e `server/programs.js:88,153,176–177,196`. Nos saves, `hp` chama a seleção sem a opção de passar. O Lua filtra alvos feridos, sai se não houver nenhum e escolhe automaticamente se houver só um (Global PT 29542–29545, 24566–24591, 23148–23156 e EN 36259–36262, 31283–31308, 29865–29873). Análise estática do mod.
- **Base.** Comparei `revisoes.json`, `biblioteca.json`, SQLite `sides`, `sections.body` e os textos das seções. Reprocessei com `parse_section` em memória. Aberturas e desfechos coincidiram com `encontros.json`, e as seções com `encounter_sections.data` nos 21 casos. `resolverEncontro` e `resolverEncontroCanonico` reproduziram as omissões, inclusive nos casos cobertos por exceções do Web em `server/programs.js:88,136–154,171–181`.
- **188 verificações por execução, três execuções consecutivas sem falhas**, Node 26.14.0. Foram 21 de abertura e resolução, 21 de plano canônico e 146 de partida com `lobby`, `apply` e `view`. As expectativas incluem os defeitos reproduzidos. Encontros preparados diretamente com Agnes, também com Tommy e aliados, fichas de pista controladas, pagamentos, recusas, limites de recuperação, alvos distintos, compras e resultados de dado controlados. Sem testar a entrada natural dos eventos reservados de Sonhos de R’lyeh. Sem navegador, TTS em execução ou suíte completa. SQLite em leitura.
- **Apenas PROGRESS.md alterado.** Próximo lote sugerido — concentração perdida ou em quantidade incorreta, começando por `30500.3`, `33100.1`, `61400.3` e `64600.2`. Verificar também permissão para superar o limite e reaproveitar a evidência anterior de `34600.3`.

## 27/12/2026 · Revisão da base e do cérebro · Lote 06 · Concentração

**38 trechos de encontro e 2 cartas de apoio conferidos nas faces PT/EN.** Em 15 trechos a base omite a instrução de concentração (12 ganhos e 3 descartes). Em outros 2, reduz “todas as proficiências” a 1. No Web, **cinco perdas diretas** se reproduziram com fichas disponíveis e abaixo do limite quando aplicável. São os ganhos de `30500.3`, `33100.1` e `64600.2` e os descartes de `35600.1` e `71700.3`. Há ainda problemas de escolha, de aplicação do limite e de ganho em dobro descritos abaixo. Os totais incluem a revalidação de `34600.3` do lote 02. Nenhuma correção aplicada.

### Quatro prioridades

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 30500.3 · 30500 | **Lanchonete da Velma 3/8.** “Concentre-se numa proficiência de sua escolha” vem antes da oferta de $1 por 3 de vida. Lua inicial `fo 1 * 0`. Abertura vazia no cérebro. Web só oferece a cura. Aceitar levou a vida de 2 a 5. Aceitar, recusar ou estar sem $1 não concedeu concentração. | `9CDECCC3 → 98E7AA7E` · 46 |
| 33100.1 · 33100 | **Gazeta de Arkham 5/8.** Gastar 1 espólio rende $3 **e** 1 concentração normal. Lua `$+ 3` e `fo 1 * 0`. Tanto o cérebro quanto o Web encerram após o dinheiro. Espólios de 1 a 0, dinheiro de $3 a $6 e nenhuma escolha de proficiência. Sem espólio, só recusa. | `A504856D → 8AA18E3A` · 72 |
| 61400.3 · 61400 | **Igreja Sul 1/2.** Você ou um aliado pode recuperar 2 de sanidade. Depois, $1 permite concentrar 1 acima do limite. PT usa “perícia”, EN “skill”. Lua `hp 0 2 a`, depois `fo 1 * 1`. A base cobra sem conceder a ficha. Web recuperou de 3 a 5 e, pagando, passou de 2 a 3 fichas sem troca. **A cura inicial não ofereceu recusa**, apesar de “pode” nas faces. | `0C213D81 → D1B371A1` · 278 |
| 64600.2 · 64600 | **Praça da Independência 7/8.** Passando em Determinação, pode concentrar 2 proficiências mesmo acima do limite. Lua `s=["fo 2 * 1"]`. Sucesso vazio no cérebro. Web encerrou sem escolha após sucesso e falha. Com sucesso e 0, 1, 2 ou 4 fichas iniciais, conservou exatamente as mesmas. | `A845D93D → FB1A3FDC` · 285 |

### Descartes, ganhos ausentes e símbolo interpretado como teste

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 35600.1 · 35600 | Morro do Carrasco. Receber 2 espólios e descartar 1 concentração. Lua `sp+ 2`, `fod 1`. Web e cérebro só concedem os espólios. Agnes passou de 1 a 3 espólios sem perder ficha. | `59865793 → B4BDA27A` · 95 |
| 71700.3 · 71700 | Botica de Magia, A Chave e o Portal 25/28. Falha em Observação manda descartar 2 fichas. O cérebro e os dois saves omitem a penalidade. Web conservou as duas fichas na falha, e manteve as quatro quando começou com quatro. Sucesso concedeu a pista. | `D869B423 → 42352DA8` · 328 |
| 961300.2 · 1719 | Clube do Tique-Taque. Pagar $1 pela recuperação pessoal adicional de 2 de sanidade também exige descartar 1 concentração. O cérebro e os dois saves omitem o descarte. Web abriu a escolha entre Força e Determinação e retirou a selecionada. Sem fichas, concluiu a cura. `REGRAS_BOT.md:240` descreve o descarte corretamente. | `1BA1DE79 → 7DBB73E4` · 457 |
| 964000.1 · 2204 | Rua Residencial. Após recuperar 1 de sanidade, concentrar 1 proficiência. O cérebro e os dois saves terminam na cura. Web curou e ofereceu a concentração normal. | `010DAC27 → C6A3FDF4` · 484 |
| 93400.1 · 93900 | A Inominável. Falta no cérebro a concentração normal antes das duas opções. Web só abriu as rotas depois de concentrar ou quando não restava proficiência disponível. | `65DE38E0 → 41AAC759` · 350 |
| 961800.3 · 1715 | Ilha Não Visitada 6/8. Ganhar 1 espólio e testar Conhecimento. Faltam as 2 concentrações normais no sucesso. Web preservou o espólio, pediu duas escolhas com substituição no limite e causou 2 horrores na falha. | `1F31BE2D → 7DBB73E4` · 462 |
| 966900.3 · 40007 | Igreja Sul 7/8. Recuperar 4 de sanidade, ficar atrasado e testar Determinação. Falta 1 concentração normal no sucesso. Web aplicou a cura até o máximo, o atraso e a escolha no sucesso. | `DF99117D → DBD68913` · 513 |
| 967900.3 · 40204 | Botica de Magia 5/8. O ícone especifica **Conhecimento** mesmo acima do limite. A base o interpreta como teste para liberar os feitiços. Lua `fo 1 conhecimento 1`, `rev 3 1 0`. Web concentrou sem teste e revelou 3 para compra de no máximo 1. Já com Conhecimento, não repetiu a ficha e abriu a oferta. | `63327038 → 6EA1E468` · 523 |
| 34600.3 · 34600 | Igreja Sul 4/8. $1 por 2 proficiências acima do limite. A base registra ganho em vez de gasto e perde as duas fichas. Confirmado o lote 02. Web cobrou $1 e passou de 2 a 4 fichas. | `04F40AD6 → F447A896` · 86 |
| 64800.1 · 64800 | Manicômio de Arkham. $2 por **até** 2 acima do limite. A base perde as duas. Web permitiu 0, 1 e 2 pelo mesmo custo. Os saves registram `fo 2 * 1` sem indicar “até”. | `5E7E4FD3 → 7398E080` · 287 |
| 964600.1 · 39415 | Manicômio de Arkham. $1 por 2 acima do limite. A base perde as duas. Web deu 2 sem exigir substituição. | `D6F4A415 → FA71AB37` · 490 |

### Todas as proficiências e efeitos que permitem repetir

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 61700.2 · 61700 | Hospital de Sta. Maria. Ficar Maculado para recuperar 1 de vida e concentrar **cada** proficiência acima do limite. A base e ambos os saves reduzem a 1 (`fo 1 * 1`). Web aplicou Maculado, recuperou 1 e chegou às 5 com Agnes sem modificadores. | `E87D7275 → 7AC94843` · 281 |
| 962700.3 · 1811 | Prédio de Ciências 1/8. Ganhar $2 e concentrar **todas** acima do limite. A base registra quantidade 1. O Lua usa `fotodas`. Web deu $2 e chegou às 5 com Agnes sem modificadores. | `9C60BE68 → 89230DA5` · 471 |

**Excesso reproduzido nas duas cartas.** Com Agnes e Miles Crown (43200, `E3401B21 → 81E1E49A`) ou Rex Murphy com o bem inicial Superar Todas as Adversidades (704100, EN 1066200, `08407387 → C0B239CB`), o Web terminou com **10 fichas** partindo de 0, 2 ou 5. As cartas permitem concentrar novamente na mesma proficiência. A leitura das faces é que “cada” concede uma aplicação por proficiência elegível. Com 0 ou 2 iniciais, seriam 5 ou 7 após o efeito. `server/encounters.js:387–392` usa um laço até preencher o máximo permitido em cada proficiência. O Lua de `962700` percorre as proficiências elegíveis uma vez (Global PT 24242–24249, 29692–29694 e EN 30959–30966, 36409–36411). O resultado com 5 iniciais, uma de cada, é compatível com ambas as implementações.

### Quantidade preservada, mas escolha ou limite incompleto

**Nove ofertas facultativas sem recusa no Web** aparecem abaixo. Com opções válidas, o menu não mostrou “Passar” e o servidor rejeitou `skip`. O cérebro preservou as quantidades, sem marcar a concentração como facultativa. Os dois saves usam `fo` sem transmitir a opção de recusar (Global PT 24250–24280, 29688–29691 e EN 30967–30997, 36405–36408). Em todos os quadros, “acima” significa que a carta autoriza ultrapassar o limite. “Normal” exige descarte se houver excesso.

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 32400.1 · 32400 | Observatório. Pode concentrar 1 acima antes de Observação. Web obriga a escolha quando possível. | `231D1BE4 → 12F65C27` · 65 |
| 34900.3 · 34900 | Igreja Sul. Pode concentrar 1 normal antes da oferta de cura. Web força a escolha. | `0DAC90D1 → D0CE26BC` · 89 |
| 36600.2 · 36600 | Ponte. Depois de pagar $1 pela leitura, pode concentrar 1 acima. Só é possível recusar antes de pagar. | `1E32F970 → C60CAD5B` · 105 |
| 41400.2 · 41400 | Pensão da Ma. Após $1 e cura de 2 de vida, pode concentrar 1 acima. Web exige escolher. | `FBE959E8 → 03216D92` · 164 |
| 61300.2 · 61300 | Armazém. Após comprar um item comum pela metade do preço, pode concentrar 1 normal. Web exige escolher. | `03CDB359 → 7ED65C14` · 277 |
| 95400.2 · 95300 | Caminho Oculto. Após gastar 1 espólio, pode concentrar 1 acima. Web obriga a escolha. | `234206C6 → ACE7D9D0` · 370 |
| 96000.3 · 96000 | Loja do Crepúsculo Prateado. Sucesso de Conhecimento permite 2 normais. Web não permite dispensar o efeito. | `9F0CF3AC → B61065FC` · 376 |
| 976000.1 · 61846 | Insólita Casa Alta. Pode concentrar 2 acima antes de escolher a rota. Web exige a concentração quando disponível. | `C93AF76D → 11F71DA1` · 604 |
| 977100.2 · 61855 | Terminal de Balsas. Sucesso de Determinação permite 2 normais. Além da recusa ausente, a oferta de movimento posterior só apareceu na falha. A base a põe em `falha` e o Lua em `d`, depois dos dois resultados. | `870BF0F4 → 11F71DA1` · 615 |

**Diferença de idioma em 41300.1.** O português torna a concentração facultativa e o inglês usa uma instrução direta. Registrei separadamente dos nove casos inequívocos.

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 41300.1 · 41300 | Caverna Negra. Após receber o feitiço e passar em Conhecimento, PT diz “você pode se concentrar” e EN “you focus one skill”. Web e Lua exigem 1 acima, conforme EN. | `5AF1ADA4 → 71C285B3` · 163 |

### Controles de concentração e de gasto

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 1807.3 · 1807 | Prédio de Ciências. Atraso por pista e 2 acima. Web concedeu ambos os efeitos. | `8F8B068D → 89230DA5` · 22 |
| 31600.2 · 31600 | Clube do Tique-Taque. $2 por 2 acima. Web preservou 2 sem troca. | `606B562A → 4D3FDC27` · 57 |
| 32000.3 · 32000 | Prédio de Ciências. Espólio por $2 e 1 normal. Web respeitou o limite. | `7B1C2C30 → 650295D3` · 61 |
| 35200.3 · 35200 | Botica de Magia. Conhecimento opcional normal. Web permitiu passar e abriu os 3 feitiços, inclusive se já concentrado. | `CD50C16F → EDAF8548` · 91 |
| 60300.1 · 60300 | Manicômio de Arkham. $1 por 2 acima. Web concedeu ambas. A cura inicial é opcional nas faces e o Web exigiu alvo, assim como em 61400.3. | `B1B2B4ED → 3C328689` · 267 |
| 67600.2 · 67600 | Clube do Tique-Taque. $1 por pista e 1 normal. Web concentrou e a pista incrementou #121 em Obrigados a Servir. | `36B4CB0D → 71EF6744` · 311 |
| 72900.3 · 72900 | Prédio de Ciências. Sucesso de Observação dá pista e 1 acima. Web concedeu ambos. | `8C01A0B4 → 11BE1E8D` · 334 |
| 961500.2 · 1717 | Clube do Tique-Taque. $1 por 3 de sanidade e 1 normal. Web usou troca no limite. | `99C1D95F → 7DBB73E4` · 459 |
| 961600.3 · 1712 | Ilha Não Visitada. Pacto por curiosidade e 2 acima. A base acrescenta uma condição aleatória ao Pacto. Web retirou um Pacto, permitiu obter a curiosidade e concedeu 2 acima. | `279D31B9 → 7DBB73E4` · 460 |
| 968400.1 · 40208 | Morro do Carrasco. Gastar uma concentração para ficar Abençoado. Web bloqueou sem fichas e, com duas, removeu a última sem escolha. | `FA6BCA00 → 6EA1E468` · 528 |
| 976700.2 · 61854 | Terminal de Balsas. Após a decisão de movimento, gastar 1 concentração por 2 de sanidade. Web bloqueou sem fichas e também removeu a última sem escolha. | `7782C249 → 11F71DA1` · 611 |

### Regras, rastreabilidade e validação

- **Limite.** Guia de Referência PT em `private/rules.json`, p. 11, 431.3–5 e 431.8–12, e [Rules Reference da FFG, pp. 12–13, 435.3–5 e 435.8–12](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=13). A exceção ao limite dispensa o descarte e por si só não autoriza repetir uma proficiência. Em efeitos normais, a regra manda descartar uma ficha após exceder o limite. O Web só oferece substituição de uma anterior, sem opção de descartar a recém-obtida. O Lua coloca a ficha antes da escolha. Ver `server/effects.js:58–66`, `server/abilities.js:54–61`, Global PT 24267–24295 e EN 30984–31012. É uma diferença de opções, mesmo quando os totais finais coincidem.
- **Gasto.** Em `968400.1` e `976700.2`, inverti a ordem de Força e Determinação e a ficha perdida mudou. `server/encounters.js:628–629` usa `pop()`. Os dois saves chamam a seleção de proficiência (Global PT 24313–24320, 29695–29699 e EN 31030–31037, 36412–36416). Em contraste, `961300.2` já permite escolher no Web. `REGRAS_BOT.md:240` confirma o descarte desse encontro e distingue o limite em 961600 e 961800.
- **Origem das diferenças.** `tools/encontros_parser.py:163–184` reconhece “gastar”, mas não os descartes revisados, e perde formas como “concentre-se”, “concentrar-se” e “se concentra”. Reduz “todas” e “cada” a uma unidade. A chave de exceção gerada é `acima_limite`, enquanto `server/programs.js:30,211–215` lê `excede_limite` ou procura a frase na carta. Nenhum dos passos de concentração dos 38 trechos trouxe uma dessas chaves. A partida também usa exceções em `server/programs.js:72,79,83,100,124,137,151–154,166–167` e `server/sections.js:108,133–140,174`. Isso explica por que uma lacuna na base nem sempre chega ao Web.
- **Cobertura.** Triagem de 2.088 seções de 696 cartas por texto, comandos e efeitos estruturados. Das 41 candidatas, 1906.2, 48400.3 e 978000.3 usam a palavra na narrativa. Conferi as outras 38 nas imagens dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Prefixos das faces em `private/biblioteca/faces` e do cache TTS inglês, CardID e linhas do objeto `encdat` nas tabelas. Comandos PT/EN coincidem para os trechos examinados. `71700.3`, `961300.2` e `964000.1` faltam nos dois saves e no anexo A do guia.
- **Base.** Textos de `revisoes.json`, `biblioteca.json` e SQLite `sides` coincidem, assim como `sections.body` e `texto_integral`. Reprocessei os 38 trechos com `parse_section` em memória. As aberturas e os desfechos reproduzem `encontros.json`, e as seções coincidem com `encounter_sections.data`. Nos encontros com duas rotas, examinei a abertura antes de escolher a rota.
- **320 verificações em memória por rodada, três rodadas consecutivas sem falhas**, Node 26.14.0. Foram 38 verificações da base, 38 do plano canônico com sua abertura e 244 de partida por rodada. As expectativas reproduzem o comportamento atual, inclusive os defeitos. Encontros preparados diretamente com `lobby`, `apply` e `view`, dados controlados, Agnes com limite 2, estados de 0 a 5 fichas e casos adicionais com Miles e Rex. Validei custos, recusa, insuficiência, sucesso e falha, fichas já presentes, troca, proibição de repetir e exceções. Lua por leitura dos saves. Sem partida no TTS, navegador ou suíte completa.
- **Somente PROGRESS.md alterado.** Nenhuma correção no motor, na base, no caderno ou nos saves. Próximo lote sugerido — efeitos que valem depois de sucesso e falha, começando por `32800.3`, `49800.3`, `50600.3` e `977000.2`. Aproveitar a evidência do movimento de `977100.2` acima.

## 27/12/2026 · Revisão da base e do cérebro · Lote 07 · Efeitos após sucesso ou falha

**22 trechos conferidos em português e inglês. Nove divergências de aplicação confirmadas**, incluindo as quatro prioridades. Em cinco, os dois saves já separam o efeito comum e a base o perde. Em quatro, o problema também aparece nos saves. Dois casos adicionais ficam em aberto por conflito com a narrativa. Os outros 11 servem de controle de alcance, com ressalvas sobre a escolha do jogador e a identidade de uma carta. Nenhuma correção aplicada.

**Critério.** A condição de sucesso ou falha rege o restante da mesma frase. Um efeito em outra frase pode ter sua própria condição ou ser opcional. Conferi o Guia de Referência PT (`private/rules.json`, 400.1i) e a [Rules Reference da FFG, p. 5, 400.1i](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=5). A [FAQ da FFG de 18/09/2020](https://images-cdn.fantasyflightgames.com/filer_public/39/90/3990f6ae-b143-43a2-a1ea-8aff693addaf/ahb_faq_9-18-20-good.pdf) consultada não altera esse item. Comparei a pontuação com a face inglesa antes de classificar. Priorizei o texto inglês quando a tradução dividiu uma frase, conforme o guia de revisão.

### Cinco efeitos presentes nos dois saves e ausentes de um resultado no Web

Nos dois idiomas, `encdat` distingue sucesso (`s`), falha (`f`) e continuação (`d`). O Global executa o resultado e depois `sec.d` se o encontro continuar (PT 29759–29761, EN 36476–36478). Nos cinco trechos abaixo, `sempre_depois` está vazio e a operação comum aparece em apenas um resultado, inclusive no plano canônico.

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 32800.3 · 32800 | **Estação Ferroviária.** “De qualquer forma” / “Either way” dá 1 aliado. Só a falha atrasa. Lua `f = de`, `d = al 1`. **Sucesso** encerrou sem aliado. Falha atrasou e entregou 1 aliado. | `30F73687 → F6EAD5F5` · 69 |
| 49800.3 · 49800 | **Cemitério.** “Quer você passe ou falhe” garante 1 pista da vizinhança. Só o sucesso dá 1 espólio. Lua `s = sp+ 1`, `d = cl 1`. Sucesso deu ambos. **Falha** deixou a pista no mapa e reinseriu o evento em `ribeira`. | `9BBE584B → D4C55338` · 204 |
| 50600.3 · 50600 | **A Vedra Botica de Magia.** Após 1 feitiço no sucesso ou 1 dano na falha, “De qualquer forma” dá 1 pista. Lua `s = fe 1`, `f = d 1`, `d = cl 1`. **Sucesso** entregou só o feitiço, manteve a ficha e reinseriu o evento em `cidade_alta`. Falha aplicou dano e pista. | `896A1EE1 → A0D7ABC6` · 212 |
| 977000.2 · 61853 | **Terminal de Balsas.** Depois de embarcar, pode mover 1 espaço ou ir a outro terminal. Lua `d = mvt 1`. **Sucesso** em Conhecimento deu o feitiço e encerrou sem escolha. Falha deu Maculado e ofereceu movimento. | `5ED07A17 → 11F71DA1` · 614 |
| 977100.2 · 61855 | **Terminal de Balsas.** A mesma opção vem depois da tempestade, `d = mvt 1`. **Sucesso** em Determinação encerrou após escolher duas proficiências, sem mover. Falha deu 1 horror e ofereceu movimento. A concentração sem recusa já consta do lote 06. | `870BF0F4 → 11F71DA1` · 615 |

Nos dois eventos com pista, preparei uma ficha na vizinhança correta. No resultado que a concedeu, o Web removeu a ficha e descartou o evento. No outro, a carta voltou às três primeiras da vizinhança. Ver `server/encounters.js:303–306,530–536` e `server/engine.js:422–430,457`. Nas duas balsas, testei na Zona Leste com destinos válidos. Na falha foi possível ficar, ir à Lanchonete da Velma, ao Bar do Hibb ou ao terminal da Costa de Innsmouth. O Lua oferece escolha opcional (Global PT 29634–29645, EN 36351–36362). Ver também `server/encounters.js:455–462`.

### Quatro divergências também presentes no Lua PT e EN


| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 49200.1 · 49200 | **Gazeta de Arkham.** “Mesmo passando ou falhando” / “Whether you pass or not” garante $3. Só o sucesso dá a pista. Lua `s = cl 1`, `f = $+ 3`. Base e Web repetem a divisão. **Sucesso** deu pista sem dinheiro. Falha deu $3. | `9E67C8D1 → F5F01EB1` · 198 |
| 33100.2 · 33100 | **Botica de Curiosidades.** Após o teste de Conhecimento, pode comprar quantos itens de curiosidade quiser da vitrine. A oferta está em frase própria nos dois idiomas. Lua e base têm apenas feitiço no sucesso e 1 horror na falha. **Ambos** encerraram sem loja, mesmo com $12 e curiosidade disponível. | `A504856D → 8AA18E3A` · 72 |
| 48000.2 · 48000 | **Armazém.** Sucesso dá pista. Em frase própria, pode tornar-se Procurado para receber 1 item comum. Lua junta `cl 1`, `co Procurado` e `it c 1` no sucesso. **Falha** omitiu a troca. **Sucesso** impôs Procurado antes da escolha do item, sem opção de recusar. Escolher a origem do item não equivale a aceitar o custo. | `61261CD9 → 3FF47DC4` · 186 |
| 73500.2 · 73500 | **Botica de Curiosidades.** Sucesso dá pista. A promoção de 1 curiosidade da vitrine pela metade do preço, arredondada para cima, vale em ambos. Lua `buy u 1 c` só no sucesso. **Falha** encerrou sem oferta. No sucesso, confirmei compra pelo preço arredondado e saída sem comprar. | `C033030B → 66C9CB0E` · 340 |

### Dois casos para decisão editorial

Em ambos os idiomas, a aplicação literal de 400.1i estende a recompensa à falha. A narrativa pressupõe que o investigador viu algo no sucesso. Lua, base e Web restringem a recompensa ao sucesso. Manter em aberto até esclarecer a intenção específica dessas cartas.

| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 36200.1 · 36200 | **Rua Residencial.** A condição termina ao ver a boneca. A frase seguinte descreve quebrá-la e receber 1 espólio. Sucesso deu 1 espólio e falha deu zero. | `2B7B9D4B → 8E5F519C` · 101 |
| 48500.1 · 48500 | **Docas do Rio.** A instrução para receber $3 e 1 pista aparece em frase separada após encontrar o corpo e antes da falha que impede vê-lo. Só o sucesso pagou e retirou a pista. | `961145CC → 516D848A` · 191 |

### Quatro diferenças de pontuação PT e EN sem erro confirmado de alcance no Web


| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 36400.3 · 36400 | **Rua Arborizada.** PT separa “Receba $2.” Em inglês o pagamento integra a frase do sucesso. Só o sucesso pagou. | `4AB55B94 → DC6025F4` · 103 |
| 103800.1 · 103800 | **Caverna Negra.** O feitiço vem antes do teste em ambos. O inglês liga escapar e ganhar a pista ao sucesso. Com #121 na frente, o sucesso removeu a ficha e incrementou `clues121`, sem pista pessoal. Falha deu Amaldiçoado. Ver `server/scenario.js:762–777`. | `17CA3E1D → A8D47479` · 436 |
| 73000.1 · 73000 | **Observatório.** Pista antes do teste nos dois resultados. A frase inglesa mantém o técnico e o espólio dentro do sucesso. Só o sucesso deu o espólio. | `FC002F04 → E060C942` · 335 |
| 990102.2 · 56902 | **Hospedaria Gilman.** O trecho do prisioneiro continua a frase inglesa do sucesso. A pista e o aliado vieram juntos apenas ao passar. | `1D9CE516 → B87D1CBB` · 646 |

### Sete controles com continuação nos dois resultados


| Trecho PT · CardID EN | Regra nas faces e comparação com o cérebro e o Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 1908.2 · 1908 | **Botica de Curiosidades.** Um item de curiosidade mesmo falhando. Pista só ao passar. | `9809E8FB → 83B29294` · 33 |
| 39921.1 · 39921 | **Caverna Negra.** Pista só ao passar. Nas duas rotas, recusar ou atrasar-se pelo feitiço funcionou no Web. O Lua tem `opt`. A base ainda lista atraso e feitiço sem recusa, como no lote 02. Ver `server/sections.js:38`. | `EF7E2988 → 28FBBE5F` · 137 |
| 61900.3 · 61900 | **Recife do Diabo, Subjugar o Homem.** Após escolher a terceira opção, recebi uma curiosidade nos dois resultados. Só a falha causou 2 danos. | `3C8B46FD → 697CB76A` · 282 |
| 73700.2 · 73700 | **Pensão da Ma.** Cura de 2 de vida disponível nos dois resultados e pista só no sucesso. Ressalva de escolha — a carta permite curar. Com Agnes ferida e sem aliado, o Web só ofereceu a própria Agnes, rejeitou `skip` e curou de 4 para 6. Ver `server/encounters.js:265,761`. | `58C3CFE4 → 08A5E03C` · 342 |
| 95200.3 · 95100 | **Passagem Selvagem.** Ambos os planos preservam o movimento opcional após remover 1 perdição ou sofrer 1 horror. Local preparado artificialmente, sem destino válido no mapa usado. Não validei o deslocamento efetivo desta carta. | `DD25FD2C → 66A496EA` · 368 |
| 961300.1 · 1719 | **Docas do Rio.** $1 por sucesso e Estivador mesmo com zero. Web correto por nome. O identificador na base e nos dois saves aponta para outra carta, conforme evidência abaixo. | `1BA1DE79 → 7DBB73E4` · 457 |
| 961800.1 · 1715 | **Docas do Rio.** $1 por sucesso e 1 item comum mesmo com zero. Web entregou o item com 0, 1 e 2 sucessos e pagou os valores correspondentes. | `1F31BE2D → 7DBB73E4` · 462 |

**Erro adicional de referência em 961300.1.** A carta manda tornar-se Estivador. O índice por nome aponta para `565600`, mas `tools/encontros_overrides.py:123–141` fixa `card_tts: 43500`. O plano canônico preserva o conflito e os dois `encdat` trazem `d = es 43500`. O Lua filtra pelo ID exato (Global PT 29272–29283, EN 35989–36000). Conferi as faces e os GUIDs. `43500` é Torta de Maçã da Ma (`a8b2cf`, face PT `0A4A30D3`). Estivador é `565600` (`d051db`, face PT `F1256ED8-9-3-0`, CardID EN `992900` normalizado na linha 973 do Global EN). Ver `REGRAS_BOT.md:1111,1158`. A implementação por nome em `server/sections.js:133` entregou Estivador com 0, 1 e 2 sucessos no Web. A consequência no TTS foi inferida por leitura do filtro, sem execução no simulador.

### Rastreabilidade, reprodução e continuidade

- **Fontes.** Faces PT em `private/biblioteca/faces` e inglesas dos baralhos originais dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Tabelas com prefixos de imagem, CardID EN e linha de `encdat` comum aos dois saves. Consultei o cache TTS e, para cinco faces inglesas, os endereços originais do mod com verificação do SHA-1 em memória — [49800](https://steamusercontent-a.akamaihd.net/ugc/1016066330810976534/D4C55338B9502D52074621D404DDB30230FFC16A/), [50600](https://steamusercontent-a.akamaihd.net/ugc/1016066330810982868/A0D7ABC6AD0AB9AB7ABCC546D4C1B41A9A3E655F/), [49200](https://steamusercontent-a.akamaihd.net/ugc/1016066330810970046/F5F01EB17BE5D8B0D38071AE44522381F50F895D/), [48000](https://steamusercontent-a.akamaihd.net/ugc/1016066330810959941/3FF47DC493272037545B3F817245A4FC9EB0EE3E/), [48500](https://steamusercontent-a.akamaihd.net/ugc/1016066330810964368/516D848A0C4B30CA6AF13ED8F532ABA532539C24/).
- **Origem.** `tools/encontros_parser.py:27–30,725–731` reconhece “Passando ou não” e “Em qualquer um dos casos”. As fórmulas “De qualquer forma”, “Quer você passe ou falhe”, “Mesmo passando ou falhando” e as frases de embarque e de fim da tempestade não são separadas. `_extract_test_branches` (651–671) estende o último resultado até o fim do trecho restante. O plano repassa `sempre_depois` em `server/encounters_engine.js:268` e `server/orchestrator.js:2051–2059`. O Web acrescenta essa lista aos dois resultados em `server/programs.js:271,293–297`. Nos casos de compra também é preciso conferir se existe uma oferta e se há recusa.
- **Base.** Nos 22 trechos, texto de `revisoes.json`, `biblioteca.json` e SQLite `sides` coincidente. `sections.body` confere com `texto_integral`. Reprocessei as aberturas e os desfechos em memória com `parse_section` e comparei com `encontros.json` e `encounter_sections.data` em modo de leitura. Nenhuma diferença entre essas representações.
- **Testes focados.** Três rodadas consecutivas no Node 26.14.0. Em cada uma, 44 comparações de tipos e ordem entre resolução e plano canônico, incluindo a lista de efeitos posteriores, e 46 simulações de encontro via `lobby`, `apply` e `view` com Agnes, cartas preparadas e dados controlados. Sucesso e falha nos 22 trechos e dois testes adicionais com 2 sucessos nas Docas. Asserções finais reproduziram o comportamento atual, inclusive as falhas documentadas. As simulações usaram o motor do Web em memória, sem navegador, TTS ou suíte completa.
- **Cobertura.** Triagem de 2.088 seções de 696 cartas, 1.216 com interação de teste. Em 26 havia `d` no Lua ou `sempre_depois` na base. Os cinco desacordos de presença foram revisados, além de sete controles. Os 14 casos de terror com ambos os campos ficaram para revisão própria. Outra busca por instruções após ponto final em trechos com “Se passar” ou “Se falhar” sem `sempre_depois` sinalizou 53 candidatos, 15 conferidos aqui. Restam 38 candidatos, sem classificação automática de erro.
- **Somente PROGRESS.md alterado.** Próximo lote sugerido — continuar a comparação de frases independentes nas faces PT e EN, começando por `39923.1`, `49700.2`, `54000.3` e `56200.1`. Preservar em separado as dúvidas de `36200.1` e `48500.1`.

## 27/12/2026 · Revisão da base e do cérebro · Lote 08 · Efeitos independentes do teste

**Concluída a fila de 38 trechos de 33 cartas do lote 07.** Nos quatro prioritários, as faces inglesas sustentam o resultado atual. Nos demais, quatro recompensas aparecem fora da frase condicional nos dois idiomas e ficaram para decisão editorial. Em paralelo, reproduzi falhas de escolha em cinco curas, uma omissão de movimento no plano canônico e uma inconsistência no destino declarado dos eventos. As categorias se sobrepõem. Somente documentação, sem correções.

**Critério de leitura.** Guia de Referência PT em `private/rules.json` e [Rules Reference da FFG, p. 5, 400.1i](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=5). A condição limita o restante da mesma frase. Conferi os limites da frase no inglês, separando abreviações, reticências e falas citadas. Também verifiquei o que a carta manda fazer antes de rolar. A [FAQ de 18/09/2020](https://images-cdn.fantasyflightgames.com/filer_public/39/90/3990f6ae-b143-43a2-a1ea-8aff693addaf/ahb_faq_9-18-20-good.pdf) consultada não altera 400.1i.

### Quatro prioridades verificadas


| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 39923.1 · 39923 | **Caverna Negra, Azathoth 2/24.** As reticências pertencem às palavras incompletas do papel. A instrução após a citação continua a frase de sucesso. Lua `s = fe 1, cl 1`. Recebi 1 feitiço e 1 pista ao passar, nenhum dos dois ao falhar. | `EF7E2988 → 28FBBE5F` · 139 |
| 49700.2 · 49700 | **Armazém, Tsathoggua 15/24.** O ponto de “Sr.” / “Mr.” abrevia o tratamento de Hatle. A pista integra o sucesso, `s = cl 1`. Na falha, sair lentamente da loja é narrativa. Nenhum movimento mecânico ou pista foi aplicado. | `F36A05D2 → B691D9F8` · 203 |
| 54000.3 · 54000 | **La Bella Luna, Filhos de Ithaqua 7/24.** PT encerra uma frase após a escolta. EN liga a escolta ao agradecimento dos funcionários com “and” e mantém pista e $3 sob a condição. Lua `s = cl 1, $+ 3`. Ambos só vieram no sucesso. | `00585E9B → 88BBCC70` · 225 |
| 56200.1 · 56200 | **Docas do Rio, A Lanterna Fria 18/24.** PT abre outra frase sobre as sobras dos ingredientes. EN continua com “and left some behind” antes da recompensa. Lua `s = cl 1, sp+ 1`. Só o sucesso deu 1 pista e 1 espólio. | `4CDDCE05 → F88BD2B1` · 246 |

### Quatro divergências entre a leitura literal e a execução, com intenção pendente

A frase condicional acaba antes da recompensa também na arte inglesa. Pela leitura literal de 400.1i, a recompensa alcança a falha. As cenas, porém, descrevem uma reação ao que o investigador conseguiu fazer. Os dois saves, a base, o plano canônico e o Web concedem a recompensa apenas ao passar. Não há marcador inequívoco como “em ambos os casos”. Preservar a dúvida de intenção junto de `36200.1` e `48500.1` do lote 07. Não converter automaticamente todas essas recompensas.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 96200.1 · 96200 | **Jardins de Bayfriar.** A frase do sucesso termina no sorriso. Após a fala, outra descreve a entrega do embrulho e dá 1 curiosidade. Na falha o homem desaparece sem a entregar. Lua `s = it u 1`. | `7FAAC72A → D2111E3D` · 378 |
| 99700.2 · 99700 | **Praça da Independência.** A condição termina quando o investigador decide brincar. A frase seguinte descreve o presente e concede 1 curiosidade e Motivado. Lua `s = it u 1, co Motivado`. Falha sem ambos. | `D21BA607 → FE7CB16D` · 405 |
| 99800.2 · 99800 | **Delegacia de Polícia.** Depois da fala sobre a runa, uma nova frase descreve a marca na mão e concede Abençoado. Lua `s = co Abençoado`. Falha sem bênção. | `464C5BC8 → 1A69B5FA` · 406 |
| 100000.2 · 100000 | **Clube do Tique-Taque.** Encontrar a fonte do ruído encerra a frase condicional. A fala de Donohue e a entrega de O Relógio Vermelho vêm depois. Lua `s = es 90900`. Falha sem relógio. A cura anterior ao teste ocorreu nos dois resultados. | `D361196A → 0698935C` · 408 |

### Divergências reproduzidas em outras etapas dos mesmos encontros

- **Recusa da cura.** As faces dizem “pode” e “may”. Em `72200.3`, `74900.2` e `100000.2` a escolha vem antes do teste. Em `68900.2` e `72200.1` vem só após o sucesso. Nos cinco, o Web rejeitou `skip` e exigiu escolher um alvo até com todos ilesos. A base representa `recuperar` sem recusa. Nos saves, `hp` chama a seleção de feridos sem opção de passar e sai quando não há feridos. Ver Global PT 29542–29545, 24566–24591, 23148–23156 e EN 36259–36262, 31283–31308, 29865–29873.
- **Delilah O’Rourke excluída das cinco curas.** Com 1 dano e 1 horror em cada aliada, o Web aceitou Whitton Greene e recuperou os atributos previstos. Delilah não apareceu nas opções e foi rejeitada quando indicada diretamente. Verifiquei as faces de `36900` (`18A52A5B → 21610BB3`, 3/2) e `89000` (`1DEB308B → 6525BE9F`, 2/3). Ambas são “Ally” em inglês. `server/library.js:196–200` divide o texto pelo travessão. “Aliada - Assassina do Sindicato” conserva a linha inteira como tipo, enquanto “Aliado — Caçadora de Livros Raros” resulta em “Aliado”. `server/resources.js:206–214` usa o tipo impresso e `server/encounters.js:265–269,761–770` exige “Aliado” para listar o alvo. Não extrapolei o teste para alocação de dano.
- **Movimento ausente na base em 976300.2.** A falha de Seguir a Luz manda mover diretamente ao espaço instável. Nos dois saves consta `f = mvu` (Global PT 29656–29659 e EN 36373–36376), de acordo com `REGRAS_BOT.md` na tabela da Insólita Casa Alta. Em `encontros.json` e SQLite, `falha = []`. A resolução e o plano canônico também devolvem listas vazias. O Web usa uma regra específica em `server/programs.js:85` e `server/headlines.js:75–79,164–172`. Na falha chegou a um dos espaços instáveis indicados pela partida. No sucesso recebeu Abençoado e permaneceu na Casa Alta.
- **Destino dos eventos.** O Guia PT 450.7 e a [referência da FFG, p. 24, Finishing an Encounter](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=24) vinculam o descarte à obtenção da pista da vizinhança. `tools/encontros_spec.py:274,312` fixa `retorno_carta = descarte_eventos` pelo tipo da carta. `server/encounters_engine.js:269` devolveu esse valor nas 50 resoluções de evento, inclusive nas **22 sem pista**. É um risco para quem consumir esse campo isoladamente. O Web descartou os 28 eventos com pista e reinseriu os outros 22 entre as três primeiras cartas da vizinhança, mantendo a ficha. Os dois saves também consultam as pistas obtidas (Global PT 29970–29973, EN 36687–36690). Ver `server/encounters.js:303–306,530–536` e `server/engine.js:422–430,457`. Em Obrigados a Servir, #121 na frente interceptou a pista para o cenário. Conferi o contador e a retirada da ficha em vez de depender só da posse de Agnes.

### Demais 30 trechos e controles de ordem

Cada linha distingue a abertura, quando aplicável, do que depende do teste. As divergências de escolha, retorno e movimento estão detalhadas acima.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 68600.3 · 68600 | **Botica de Magia.** Feitiço antes de rolar. EN mantém a descrição do espírito e a pista sob sucesso. Falha deu Fatigado. | `05F7F55C → AD6625A7` · 318 |
| 68900.2 · 68900 | **Hospital de Sta. Maria.** EN continua a frase da pista até a volta à enfermeira. Cura facultativa de 2 de vida só ao passar. Falha deu Fatigado. | `9AF402AE → 66EF7B23` · 320 |
| 70500.3 · 70500 | **Ilha Não Visitada.** EN liga o bilhete ao pombo dentro da condição. Sucesso deu pista e espólio. Falha causou 1 horror. | `AD8DB656 → 856AE572` · 325 |
| 71500.1 · 71500 | **Morro do Carrasco.** Pista anterior ao teste nos dois resultados. EN liga a descoberta do objeto à perseguição. Só o sucesso deu item comum. | `1EE0BD04 → A7104DFC` · 327 |
| 71500.3 · 71500 | **Botica de Magia.** Em inglês, a observação sobre Miriam continua a frase da inscrição. Pista e feitiço só ao passar. | `1EE0BD04 → A7104DFC` · 327 |
| 72200.1 · 72200 | **Bar do Hibb.** Os pontos internos são da fala. Pista e cura facultativa de 2 de sanidade apenas no sucesso. | `56130A0E → F3E5678C` · 331 |
| 72200.2 · 72200 | **Delegacia de Polícia.** Pista antes de rolar. EN une o parentesco à descoberta na cadeira. Item comum só ao passar, 1 horror ao falhar. | `56130A0E → F3E5678C` · 331 |
| 72200.3 · 72200 | **Lanchonete da Velma.** Cura facultativa de 2 de vida antes de rolar. Em inglês, a fala do homem continua a frase de sucesso. Pista só ao passar. | `56130A0E → F3E5678C` · 331 |
| 72800.1 · 72800 | **Observatório.** Reticências dentro da fala da segurança. Só o sucesso concedeu pista e permitiu remover 1 perdição de qualquer espaço. | `7BE0BB02 → 1DC2BBAC` · 333 |
| 72800.2 · 72800 | **Biblioteca Orne.** EN liga a pesquisa compartilhada à demonstração de conhecimento. Pista e feitiço só ao passar. | `7BE0BB02 → 1DC2BBAC` · 333 |
| 73100.3 · 73100 | **Prédio de Ciências.** A perseguição e a bolsa estão na mesma frase em inglês. Sucesso deu pista e $3. | `19DBE570 → B6BE4B87` · 336 |
| 74900.2 · 74900 | **Hospital de Sta. Maria.** Cura facultativa de 2 de vida antes do teste. A fala da enfermeira e a pista dependem do sucesso em EN. Falha causou 1 horror. | `A8FB66F1 → 5D8A1041` · 347 |
| 95600.3 · 95600 | **Loja do Crepúsculo Prateado.** EN une o pedido de desculpas à reação da aparição. Curiosidade ao passar, Fatigado ao falhar. | `CCE0B3CB → 3B0A6908` · 372 |
| 97300.3 · 97300 | **Loja do Crepúsculo Prateado.** EN liga a espera à conversa. Pista e feitiço só no sucesso. | `CF8F252B → 1F32AF4F` · 389 |
| 97500.3 · 97500 | **Criptas de Zin.** EN descreve a sala na própria frase de sucesso. Só então vieram pista e feitiço. | `65E0E72E → 4D6296C1` · 391 |
| 97700.1 · 97700 | **Cidade dos Gugs.** Reticências da fala entrecortada. Sucesso deu pista e espólio. Falha deu Fatigado. | `D91344F9 → EF0C64CE` · 393 |
| 100000.3 · 100000 | **Ilha Não Visitada.** EN liga a pergunta à queda do objeto. Espólio e Motivado só ao passar. | `D361196A → 0698935C` · 408 |
| 100800.3 · 100800 | **Igreja Sul.** As reticências estão na fala. O Hierofante (`90300`) veio só no sucesso. A caminhada através da parede é narrativa. | `43F91090 → 1BE95D77` · 416 |
| 102000.2 · 102000 | **Delegacia de Polícia.** Motivado antes do teste nos dois resultados. EN une a confiança à entrega. Pista e item comum só ao passar. | `FB462312 → 4F883C50` · 421 |
| 102400.3 · 102400 | **Cemitério.** Pista antes do teste. EN liga o esconderijo à descoberta. Espólio no sucesso e Fatigado na falha. | `1FF3124F → D8349865` · 425 |
| 102600.1 · 102600 | **Morro do Carrasco.** Espólio antes de rolar. EN liga o texto à inscrição. Pista só no sucesso. Perder o caminho não especifica destino. | `DB1BE33A → E59E71AF` · 427 |
| 103400.3 · 103400 | **Loja do Crepúsculo Prateado.** EN inclui a fala sobre a aliança na condição. Só o sucesso deu pista e feitiço. | `089AE7C0 → 272DEFEC` · 432 |
| 103900.2 · 103900 | **Armazém.** EN une o ruído ao encontro com o entregador. Pista e item comum só ao passar. | `6BF2D6DE → 302EC91A` · 437 |
| 973300.3 · 61808 | **Recife do Diabo, Interromper o Ritual.** Espólio antes da escolha. Curiosidade ao passar. EN liga a queda dos cultistas à falha, que causou 2 danos. | `A7154685 → 11F71DA1` · 577 |
| 974000.3 · 61816 | **Refinaria Marsh.** EN liga a sombra ao coaxar. Espólio no sucesso e Maculado só na falha. Não apliquei a abertura de Ponta do Falcão. | `9694D23E → 11F71DA1` · 584 |
| 975900.3 · 61847 | **Casa Alta, Reacender o Fogo.** Aparece 1 pista antes da escolha. EN une a revelação à leitura. Feitiço ao passar, Amaldiçoado ao falhar. | `2C3ECC0A → 11F71DA1` · 603 |
| 976200.3 · 61844 | **Casa Alta, Permanecer em seu Esconderijo.** Remover 1 perdição antes de escolher. EN liga os papéis ao sucesso, que deu feitiço. Falha causou 2 horrores. | `FC67FD40 → 11F71DA1` · 606 |
| 976300.2 · 61841 | **Casa Alta, Seguir a Luz.** Aparece 1 pista antes da escolha. EN liga a bênção à saudação bem-sucedida. Falha move ao instável, omitido no plano. | `0DD3222A → 11F71DA1` · 607 |
| 976600.2 · 61843 | **Casa Alta, Lutar Contra as Feras.** Aparece 1 pista antes da escolha. Sucesso removeu 1 perdição. EN liga a queda da mulher à falha, que causou 2 horrores. O dano inicial de Proteger a Mulher pertence a outra opção. | `3612B0DE → 11F71DA1` · 610 |
| 990209.3 · 56909 | **Cadeia de Innsmouth.** EN une a revelação da agente à entrega das anotações. Pista e item comum só no sucesso. | `1D9CE516 → B87D1CBB` · 653 |

### Evidências, testes e continuidade

- **Imagens.** Comparei as faces PT de `private/biblioteca/faces` com as imagens inglesas do cache TTS dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A [face inglesa de 49700](https://steamusercontent-a.akamaihd.net/ugc/1016066330810975746/B691D9F8BEE76D4B50304D8D10AF9BC3DF7ADE85/) veio diretamente do endereço do mod, com SHA-1 conferido. As tabelas indicam os prefixos das imagens, o CardID EN e a linha comum de `encdat`. Para as seis faces da folha `11F71DA1`, os GUIDs isolados apontavam para outras cenas. Usei a conversão do Global EN 802–816 e 864–871 e conferi o título, a descrição da cena e a numeração.
- **Dados.** As 38 transcrições conferem entre `revisoes.json`, `biblioteca.json` e SQLite `sides`. `sections.body` confere com `texto_integral`. Reprocessei as aberturas e desfechos com `parse_section` em memória e comparei `encontros.json` com `encounter_sections.data` em modo de leitura. As instruções `i/s/f/d` dos saves coincidem entre si. Nas cinco escolhas de Recife do Diabo e da Casa Alta conferi também a abertura da primeira seção.
- **Três rodadas completas em Node 26.14.0.** Em cada rodada, 76 comparações de abertura e resolução com o plano canônico, 76 simulações de sucesso e falha via `lobby`, `apply` e `view` e 10 casos adicionais de cura com duas aliadas, feridas ou ilesas. Agnes, dados controlados e cartas preparadas nos cenários correspondentes. Os testes de cura com feridos usaram 4 de vida e 4 de sanidade para permitir recuperação integral. Todas as asserções finais reproduziram o comportamento descrito, inclusive as divergências. Sem navegador, partida no TTS ou suíte completa.
- **Próximo lote sugerido.** Revisar os 14 testes de terror separados no lote 07, começando por `968600.3`, `968800.3`, `968900.3` e `969000.3`. Comparar o descarte de dois terrores com os casos de custo opcional `970400.3`, `970600.3` e `970700.3` sinalizados no guia por duplicação. A fila de 53 candidatos por pontuação está encerrada (15 no lote 07 e 38 neste lote).

## 27/12/2026 · Revisão da base e do cérebro · Lote 09 · Terrores e descartes duplicados

**Revisei as 24 faixas superiores dos dois baralhos de terror.** São 14 testes, os três custos com descarte duplicado apontados pelo guia e sete controles. Nos 14 testes, o Web retirou exatamente duas fichas da vizinhança ao passar e ao falhar. Em `970400.3`, `970600.3` e `970700.3`, confirmei dois comandos de descarte na base e no plano canônico. O Web retirou apenas duas fichas nessas três cartas. A falha de `969000.3` perdeu um monstro na tradução. Nenhuma correção aplicada.

**Referência.** Sob Ondas Tenebrosas, p. 6 em `private/rules.json`, e [Under Dark Waves, FFG, p. 6](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=6). A faixa depende das fichas de terror da vizinhança. A carta anexada selecionada volta ao fundo depois da resolução. Cada investigador pode resolver um encontro de terror por rodada. As faces superiores examinadas indicam um único descarte de duas fichas após resolver os efeitos aplicáveis. Distinguir esse descarte da devolução da carta.

### 14 testes de proficiência

Nas duas línguas, o modificador é −2 em todos os casos. Na tabela, o efeito descrito é o da falha. Ao passar, as 14 cartas descartaram duas fichas sem penalidade. Fartura Frenética corresponde a Tiranos da Ruína e Cidade Congelada a Filhos de Ithaqua.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968600.3 · 50703 | **Fartura nº 4, 5+, Observação.** Duas perdições no espaço. Com 5 fichas, sobraram 3 em ambos os resultados. | `DF5AD047 → 3C45444B` · 530 |
| 968800.3 · 50704 | **Fartura nº 5, 4+, Força.** Duas perdições no espaço. Com 4 fichas, sobraram 2 em ambos os resultados. | `9E769689 → 3C45444B` · 532 |
| 968900.3 · 50705 | **Fartura nº 6, 4+, Determinação.** Dois horrores. Agnes caiu de 6 para 4 de sanidade. Com 4 fichas, sobraram 2. | `A62B2C65 → 3C45444B` · 533 |
| 969000.3 · 50706 | **Fartura nº 7, 5+, Determinação.** A face EN ordena “spawn one non-human monster”. A PT termina a falha com as feras atraídas, sem a ordem. Web descartou duas fichas e não fez aparecer o monstro. | `1EC73CB7 → 3C45444B` · 534 |
| 969100.3 · 50707 | Fartura nº 8, 4+, Determinação. Ficou Amaldiçoado. | `AD6CA530 → 3C45444B` · 535 |
| 969200.3 · 50709 | Fartura nº 9, 4+, Força. Aparece um monstro não humano, sem destino imposto. Web usou o espaço do investigador. | `D9FC8C0C → 3C45444B` · 536 |
| 969400.3 · 50701 | Fartura nº 2, 4+, Observação. Duas perdições no espaço. | `D6341E48 → 3C45444B` · 538 |
| 969500.3 · 50710 | Fartura nº 12, 4+, Observação. Aparece um monstro não humano **no seu espaço**. Web respeitou esse destino. | `23CDD370 → 3C45444B` · 539 |
| 969600.3 · 50711 | Fartura nº 11, 5+, Força. Recebeu Maculado. | `374A9452 → 3C45444B` · 540 |
| 969700.3 · 50801 | Cidade nº 2, 4+, Determinação. Uma perdição no espaço. | `00A2B957 → 2D81C9D2` · 541 |
| 969900.3 · 50803 | Cidade nº 4, 4+, Determinação. Dois danos. Com aliada, o descarte aguardou a alocação. | `F77DCB3A → 2D81C9D2` · 543 |
| 970200.3 · 50806 | Cidade nº 7, 4+, Conhecimento. Ficou Amaldiçoado. | `7B00A6BC → 2D81C9D2` · 546 |
| 970500.3 · 50808 | Cidade nº 9, 4+, Conhecimento. Dois danos. Com aliada, o descarte aguardou a alocação. | `BC45FBCE → 2D81C9D2` · 549 |
| 970800.3 · 50811 | Cidade nº 12, 4+, Determinação. Ficou Amaldiçoado. | `0A9CAB4C → 2D81C9D2` · 552 |

### Três duplicações confirmadas


| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 970400.3 · 50807 | **Cidade nº 8, 5+.** Sofrer 3 danos ou ficar atrasado. Web terminou com 3 de 5 fichas nas duas decisões. Também distribuiu 1 dano à aliada e 2 a Agnes antes do descarte. | `54602217 → 2D81C9D2` · 548 |
| 970600.3 · 50809 | **Cidade nº 10, 5+.** Descartar 1 aliado ou ficar Maculado. Web terminou com 3 de 5 fichas nas duas decisões. Sem aliado, só permitiu a alternativa de Maculado. | `ADCFBC91 → 2D81C9D2` · 550 |
| 970700.3 · 50810 | **Cidade nº 11, 4+.** Ficar atrasado ou colocar 1 perdição no espaço. Web terminou com 2 de 4 fichas nas duas decisões. Já atrasado, só permitiu a perdição. | `045F684A → 2D81C9D2` · 551 |

- **Face e saves.** Em cada carta há uma instrução final. Os dois `encdat` contêm apenas `d = ["ter 2"]`. O Global usa a continuação após o resultado e ajusta a contagem em −2 (PT 29715–29724, 29759–29772 e EN 36432–36441, 36476–36489).
- **Origem na base.** `tools/encontros_parser.py:727–731` já extrai o trecho comum. Na expressão “a menos que”, a linha 852 envia o corpo completo a `_parse_unless_section`. As linhas 614–631 extraem de novo o sufixo e somam `always_after + extra_after`. Reproduzi dois objetos iguais de quantidade 2 em `sempre_depois`, em JSON e SQLite. A busca por descartes de terror repetidos nesse campo em todas as seções encontrou somente esses três IDs. `968500.3` tem uma definição específica em `tools/encontros_overrides.py:317–340` e só um descarte.
- **Plano canônico.** Nas seis decisões das três cartas, chegaram dois comandos de quantidade 2, total nominal de 4. Além disso, **todos os 44 planos avaliados** têm um conflito de significado. As 50 operações de terror trazem `op = espalhar_terror` e `acao = descartar`. O mapa por tipo em `tools/operacoes_spec.py:864` e a tradução em `server/orchestrator.js:1396–1405,2051–2059` explicam o resultado. Tratar como risco para consumidores do plano. Não observei quatro remoções nem adição de terror no Web por causa desse campo.
- **Web.** As regras específicas em `server/programs.js:91,93–94,265–271` retornam um único `discardTerror(2)` antes da compilação genérica. Existe também proteção genérica em `dedupeSempreDepois` (252–262). A partida remove fichas em `server/encounters.js:420–430`. Com 7 iniciais sobraram 5 em todas as decisões das três cartas.

### Sete controles e outras divergências


| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968500.3 · 50700 | Fartura nº 1, 5+. Receber Pacto Obscuro ou mover 1 perdição do espaço para a ficha de cenário. Com 1 perdição local, o Web respeitou a escolha. | `C57DB994 → 3C45444B` · 529 |
| 968700.3 · 50702 | Fartura nº 3, 4+. Atrasar-se ou fazer aparecer 1 monstro não humano. A recusa acionou o mesmo destino incorreto de 969200.3. | `A6FC3F49 → 3C45444B` · 531 |
| 969300.3 · 50708 | Fartura nº 10, 4+. Ficar Amaldiçoado ou comprar e resolver uma ficha do mito. A base perdeu a alternativa de mito. O Web executou a compra tarde demais. | `AFC21B37 → 3C45444B` · 537 |
| 969800.3 · 50802 | Cidade nº 3, 5+. Descartar 1 aliado. Só na impossibilidade, colocar 1 perdição no espaço. Base e Web aplicaram os dois efeitos com aliado disponível. Sem aliado, o Web colocou 1 perdição. Lua `al-ou dm+ 1` separa os casos. | `FAB43D48 → 2D81C9D2` · 542 |
| 970000.3 · 50804 | Cidade nº 5, 6+. Ficou Amaldiçoado, depois descartou duas fichas. Com 6 iniciais sobraram 4. | `63FB4577 → 2D81C9D2` · 544 |
| 970100.3 · 50805 | Cidade nº 6, 4+. Descartar 1 aliado ou sofrer 2 danos diretos. Base encadeia dano e descarte. Web ofereceu a alternativa e aplicou só a escolhida. Sem aliado, restou o dano direto. | `BC71E6E3 → 2D81C9D2` · 545 |
| 970300.3 · 50800 | Cidade nº 1, 5+. Duas perdições locais e um descarte de duas fichas. | `20A056A7 → 2D81C9D2` · 547 |

### Evidências para a futura correção

- **969000.3 resolve a dúvida registrada em `REGRAS_BOT.md:397,405`.** A ordem aparece na imagem inglesa nº 7, CardID 50706, mapeada na linha 834 do Global EN. A omissão já está na imagem PT. Os comandos de ambos os saves têm teste sem `f`, seguido de `d = ["ter 2"]`. A base tem `falha = []`. Na simulação, havia um monstro não humano disponível, mas nenhuma carta de monstro saiu do baralho. A evidência é a diferença entre faces do mod, sem presumir publicação de errata.
- **Destino em 968700.3 e 969200.3.** O Guia PT 467.5–6 e a [Rules Reference da FFG, p. 16, 453.5–6](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16) mandam usar o aparecimento impresso salvo instrução específica. Preparei um Capanga Híbrido humano (`954900`) no fundo, seguido do Espreitador do Rio (`955800`, verso PT `ED43871E`, rua mais próxima do líder). O Web pulou o humano, mas colocou o Espreitador no Bar do Hibb, engajado com Agnes. O resultado cabia apenas em `969500.3`, que especifica o espaço. A base distingue `espaco = atual` nessa carta. `server/programs.js:217` converte as três instruções em `spawnNonHuman` e `server/encounters.js:443–454` usa o local do encontro.
- **Filtro nos saves.** Os comandos `mo map nh` e `mo esp nh` diferenciam o destino. Há risco de aceitar humanos nos dois saves. A separação por espaços conserva `nh` no terceiro argumento, mas o teste para `nao_humano` exige o texto `"1"`. Ver Global PT 29132–29136, 29208–29215, 29712–29714, 30204–30216 e EN 35849–35853, 35925–35932, 36429–36431, 36921–36933. Análise estática, sem execução no TTS.
- **969300.3, custo e ordem.** Os saves trazem `x = ["mito 1"]`. Na base o ramo de recusa está vazio. No Web, recusar enfileira a compra para depois do descarte e da devolução da carta (`server/programs.js:89`, `server/encounters.js:294–299,479–481`, `server/engine.js:1003–1005`, `server/decisions.js:258`). Com as outras 11 cartas anexadas à Zona Sul, nenhuma no baralho e apenas Espalhar Terror no repositório, a carta recém-resolvida foi anexada de novo e a perdição da ficha de cenário não aumentou. Seguindo a ordem impressa e a [regra de baralho vazio, p. 6](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=6), deveria entrar 1 perdição na ficha antes do descarte de dois terrores e da devolução da carta. O Web também aceitou pagar com Amaldiçoado já presente, evitando a ficha do mito. Ver `server/encounters.js:114,630–631`, Global PT 29147–29159 e [regra 400.1h da FFG, p. 5](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=5).
- **Aliados em 969800.3, 970100.3 e 970600.3.** Inverti a ordem dos aliados `89000` e `36800`. O Web sempre descartou o primeiro, sem oferecer seleção. Com apenas Delilah (`36900`), manteve-a e tratou o descarte como impossível. É o mesmo problema de classificação encontrado no lote 08. Ver `server/encounters.js:106–109,464–468,624–627`. O Lua prevê escolha em `al-` e `al-ou` (Global PT 29284–29293 e EN 36001–36010). No caso obrigatório de `969800.3`, a perdição indevida com aliado é uma divergência adicional e independe da ordem dos aliados.

### Rastreabilidade, testes e continuidade

- **Fontes locais.** Comparei visualmente as 24 faixas nas faces PT de `private/biblioteca/faces` e EN do cache TTS. Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Conversão de IDs no Global EN 817–840. As tabelas registram os prefixos das imagens, o CardID EN e a linha de `encdat` nos dois saves. Conferi os comandos PT e EN, inclusive limiares, custos, destinos e quantidades. A concordância entre scripts não garante fidelidade às imagens.
- **Base.** Para os 24 trechos, comparei `revisoes.json`, `biblioteca.json`, SQLite `sides` e `sections.body`. Reprocessei em memória com `parse_section` e conferi aberturas e desfechos com `encontros.json` e `encounter_sections.data` em leitura. As versões coincidem, inclusive nos defeitos.
- **Três rodadas finais consecutivas em Node 26.14.0.** Por rodada, 72 verificações de seleção de faixa na base e na compilação Web (limiar menos 1, limiar e 7), 44 planos canônicos e 111 simulações de partida em memória. Foram 92 resoluções principais e 19 casos adicionais com aliados, atraso prévio, alocação de dano, condição repetida e baralho vazio. Usei Agnes no Bar do Hibb e a ação `encounter` com uma carta anexada à Zona Leste. Conferi também a ficha de controle na Zona Sul, o retorno ao fundo, `terrorDone` e a liberação do encontro local sujeita a engajamento. Ajustei uma expectativa do teste de mito para considerar que a própria ficha de espalhar perdição pode atingir o Bar do Hibb. As asserções finais reproduziram o comportamento descrito. Sem navegador, suíte completa ou execução dos saves no TTS.
- **Somente PROGRESS.md alterado.** Próximo lote sugerido — revisar as faixas intermediárias de terror, começando por `968600.2`, `968800.2`, `968900.2` e `969000.2`. Conferir em especial a diferença entre destino impresso e aparecimento obrigatório no espaço do investigador.

## 28/12/2026 · Revisão da base e do cérebro · Lote 10 · Faixas intermediárias de terror

**24 faixas verificadas, 7 com divergências reproduzidas no Web.** Cinco cartas impõem o destino errado ao monstro, uma transfere ao investigador dano destinado a um aliado e uma não permite escolher qual aliado descartar. Dos quatro IDs prioritários, o erro observado no Web foi em `968800.2`. Há ainda um risco no filtro de monstros dos saves, inclusive em `968600.2`, detalhado abaixo. Nenhuma correção aplicada.

**Faixas e descarte.** Pelas 48 faces PT/EN, a faixa intermediária contém 15 testes com modificador −1, seis decisões de custo e três efeitos imediatos. Nenhuma manda descartar fichas de terror. Conferi os 44 pares de carta e quantidade possíveis nessas faixas e os 48 valores vizinhos, um abaixo e um acima por carta. O Web e a base selecionaram as faixas corretas. Após a resolução, a quantidade de fichas permaneceu igual e a carta voltou ao fundo uma vez. Referências em `private/rules.json`, Sob Ondas Tenebrosas, p. 6, e [Under Dark Waves, FFG, p. 6](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=6).

### Quatro prioridades

Fartura Frenética corresponde a Tiranos da Ruína. Nos testes, os efeitos descritos na tabela são da falha. O sucesso não aplicou essas consequências.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968600.2 · 50703 | **Fartura nº 4, 3–4, Força −1.** As duas faces especificam um não humano no espaço do investigador. A base preserva o filtro e o destino. O Web pulou o Capanga Híbrido e colocou o Espreitador do Rio no Bar do Hibb. Correto no Web. Ressalva no Lua `mo esp nh`. | `DF5AD047 → 3C45444B` · 530 |
| 968800.2 · 50704 | **Fartura nº 5, 2–3, Determinação −1.** Aparece 1 monstro sem filtro ou destino específico. O Capanga Híbrido deveria aparecer no espaço instável. O Web colocou-o no Bar do Hibb e engajou Agnes. Lua `mo map 0`. | `9E769689 → 3C45444B` · 532 |
| 968900.2 · 50705 | **Fartura nº 6, exatamente 3, Observação −1.** Recebeu Maculado apenas na falha. Lua `co Maculado`. | `A62B2C65 → 3C45444B` · 533 |
| 969000.2 · 50706 | **Fartura nº 7, 3–4, Determinação −1.** Sofreu 2 horrores na falha. Também foi possível alocar 1 à aliada e 1 a Agnes. A omissão do monstro registrada no lote 09 pertence à faixa superior, não se aplica aqui. | `1EC73CB7 → 3C45444B` · 534 |

### Demais faixas de Fartura Frenética


| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968500.2 · 50700 | **Nº 1, 3–4.** Atrasar-se ou fazer aparecer 1 não humano. Se já atrasada, Agnes só pôde recusar. O Web acertou o filtro, mas colocou o Espreitador no Bar do Hibb em vez da rua. Lua `mo map nh`. | `C57DB994 → 3C45444B` · 529 |
| 968700.2 · 50702 | Nº 3, exatamente 3, Determinação −1. Sofreu 2 horrores. A alocação normal à aliada também funcionou. | `A6FC3F49 → 3C45444B` · 531 |
| 969100.2 · 50707 | **Nº 8, 2–3, Observação −1.** Aparece 1 monstro. O Web colocou o Capanga no Bar do Hibb e o engajou, ignorando o espaço instável. Lua `mo map 0`. | `AD6CA530 → 3C45444B` · 535 |
| 969200.2 · 50709 | Nº 9, exatamente 3, Força −1. Colocou 1 perdição no espaço de Agnes. | `D9FC8C0C → 3C45444B` · 536 |
| 969300.2 · 50708 | Nº 10, exatamente 3. Gastar 1 espólio ou ficar Maculado. Sem espólio, só restou a segunda opção. | `AFC21B37 → 3C45444B` · 537 |
| 969400.2 · 50701 | **Nº 2, 2–3, Observação −1.** Aparece 1 monstro. O Web colocou o Capanga no espaço de Agnes e o engajou, ignorando o instável. Lua `mo map 0`. | `D6341E48 → 3C45444B` · 538 |
| 969500.2 · 50710 | Nº 12, 2–3, Determinação −1. Sofreu 1 horror, que também pôde ser alocado à aliada. | `23CDD370 → 3C45444B` · 539 |
| 969600.2 · 50711 | **Nº 11, 3–4, Força −1.** Aparece 1 não humano sem destino imposto. O Web pulou o humano, mas colocou o Espreitador no espaço de Agnes em vez da rua. Lua `mo map nh`. | `374A9452 → 3C45444B` · 540 |

### Cidade Congelada · Filhos de Ithaqua


| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 969700.2 · 50801 | Nº 2, 2–3. Sofreu 1 dano sem teste. Foi possível alocá-lo à aliada. | `00A2B957 → 2D81C9D2` · 541 |
| 969800.2 · 50802 | Nº 3, 3–4. Atrasar-se ou colocar 1 perdição no próprio espaço. O atraso já existente impediu pagar novamente. | `FAB43D48 → 2D81C9D2` · 542 |
| 969900.2 · 50803 | Nº 4, exatamente 3, Conhecimento −1. Recebeu Amaldiçoado na falha. | `F77DCB3A → 2D81C9D2` · 543 |
| 970000.2 · 50804 | **Nº 5, 3–5.** Descartar 1 aliado ou ficar Maculado. O Web resolveu as alternativas, mas escolheu sozinho o primeiro aliado e não reconheceu Delilah. O plano canônico também contém uma operação contraditória. | `63FB4577 → 2D81C9D2` · 544 |
| 970100.2 · 50805 | Nº 6, 2–3, Conhecimento −1. Sofreu 2 danos na falha. Pôde dividir 1 para Agnes e 1 para a aliada. O alvo explícito da faixa inferior não se aplica aqui. | `BC71E6E3 → 2D81C9D2` · 545 |
| 970200.2 · 50806 | Nº 7, exatamente 3, Determinação −1. Sofreu 1 dano na falha, com alocação normal. | `7B00A6BC → 2D81C9D2` · 546 |
| 970300.2 · 50800 | Nº 1, 2–4, Conhecimento −1. Colocou 1 perdição no próprio espaço na falha. | `20A056A7 → 2D81C9D2` · 547 |
| 970400.2 · 50807 | Nº 8, 3–4. Sofreu 2 danos sem teste. Pôde dividir o dano com a aliada. | `54602217 → 2D81C9D2` · 548 |
| 970500.2 · 50808 | **Nº 9, exatamente 3.** Um aliado no espaço sofre 2 danos. A base, os dois saves e o Web tratam a perda como dano comum do investigador. Sem aliado, Agnes perdeu 2 de vida. | `BC45FBCE → 2D81C9D2` · 549 |
| 970600.2 · 50809 | Nº 10, 2–4. Atraso **e** Maculado juntos evitam Amaldiçoado. Confirmei o lote 03. Com atraso prévio, Maculado prévio ou ambos, não houve cobrança parcial e restou a maldição. | `ADCFBC91 → 2D81C9D2` · 550 |
| 970700.2 · 50810 | Nº 11, 2–3, Determinação −1. Colocou 1 perdição no próprio espaço na falha. | `045F684A → 2D81C9D2` · 551 |
| 970800.2 · 50811 | Nº 12, 2–3. Ficar Maculado ou colocar 1 perdição local. Já Maculado, não pôde pagar novamente. | `0A9CAB4C → 2D81C9D2` · 552 |

### Evidências e pontos de origem

- **Aparecimento em cinco cartas.** Guia PT 467.5–6 e [Rules Reference da FFG, p. 16, 453.5–6](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16). O destino impresso no monstro vale quando o efeito não fixa outro local. `REGRAS_BOT.md:387` registra essa distinção. Preparei o fundo com Capanga Híbrido (`954900`, verso PT `00DAD8F0`, Abissal Humano, espaço instável), seguido do Espreitador do Rio (`955800`, verso PT `ED43871E`, Abissal, rua mais próxima do líder). Mantive um único instável diferente do Bar do Hibb. Em compras normais de controle, o Capanga foi ao instável e o Espreitador abriu a escolha de destino, permitindo a rua. Nenhum dos dois engajou Agnes nessas compras.
- **Onde o Web troca o destino.** Em `968800.2`, `969100.2` e `969400.2`, a operação genérica passa por `server/programs.js:217`, `server/headlines.js:160–163` e `server/engine.js:322–348`. O envio de `spot` força o local do encontro e evita a rotina de aparecimento impresso. Em `968500.2` e `969600.2`, `spawnNonHuman` usa diretamente `s.spot` em `server/encounters.js:443–454`. O plano canônico distingue corretamente o filtro e só declara `espaco = atual` em `968600.2`. Reproduzi os cinco destinos errados nos dois valores de cada faixa, dez casos por rodada. Houve engajamento indevido em todos eles.
- **Risco separado no TTS.** Em `968500.2`, `968600.2` e `969600.2`, os dois scripts de `encdat` usam `nh` como terceiro argumento. A separação por espaços preserva esse valor. A chamada de aparecimento exige `a[3] == "1"` para ativar o filtro de não humanos. Ver Global PT 29132–29136, 29712–29714, 30204–30216 e EN 35849–35853, 36429–36431, 36921–36933. É a mesma inconsistência do lote 09, identificada por leitura dos saves. No Web o filtro funcionou nos três encontros.
- **970500.2, alvo do dano.** A frase PT “Um aliado no seu espaço sofre dois danos” coincide com a face EN. O caderno já prevê esse alvo em `REGRAS_BOT.md:446`. Sem alvo, ignora-se a parte impossível conforme o Guia PT 003 e a [referência da FFG, p. 2, 003–004](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=2). Simulei Agnes e Tommy. Sem aliado, com Whitton de Tommy no mesmo espaço e com ela na Delegacia, o Web sempre reduziu a vida de Agnes de 6 para 4. Whitton permaneceu ilesa quando presente. Quando era de Agnes, o Web aceitou atribuir 0, 1 ou 2 danos à aliada, deixando Agnes com 4, 5 ou 6 de vida. A carta exige os dois danos em um único aliado elegível.
- **Origem do alvo perdido.** `tools/encontros_parser.py:305–337` extrai dano 2 sem destinatário. A seção e o plano `sofrer_dano_horror` conservam apenas a quantidade. `server/programs.js:197` e `server/encounters.js:414–416` enviam a perda ao investigador ativo. `server/decisions.js:18–45,345–351` permite a alocação comum nos próprios recursos. Ambos os saves usam `i = ["d 2"]`, que chama `r13_damage(x.slot, ...)` (Global PT 29560, EN 36277). É o mesmo comando de `970400.2`, cujo alvo é de fato o investigador.
- **970000.2, escolha do aliado.** Inverti a ordem de Whitton Greene (`89000`) e Chuck Fergus (`36800`). O primeiro foi descartado em cada ordem, sem seleção. Com Delilah O’Rourke (`36900`) como única aliada, a opção de descarte desapareceu, igual à situação sem aliado. A leitura do tipo e a busca pelo primeiro “Aliado” repetem os lotes 08 e 09 (`server/library.js:196–200`, `server/resources.js:206–214`, `server/encounters.js:106–109,624–627`). Os saves oferecem seleção pelo comando `al- 1` (Global PT 29284–29288, EN 36001–36005). Ao aceitar o descarte, o plano canônico produz `op = entregar_carta` com `acao = descartar` (`tools/operacoes_spec.py:844`, `server/orchestrator.js:1396–1405`). Risco para consumidores do plano. No Web, quando o custo foi aceito, a carta saiu da mão.

### Rastreabilidade e validação

- **Fontes.** Faces PT em `private/biblioteca/faces` e faces EN do cache TTS, identificadas pelos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Tabelas com prefixos das imagens, CardID EN convertido pelo Global 817–840 e linha de `encdat` comum aos dois saves. Conferi visualmente também os versos dos dois monstros. Os comandos dos saves coincidem nos 24 trechos, exceto pelos textos localizados. Não identifiquei omissão mecânica entre as faces PT e EN desta faixa.
- **Base e cérebro.** Textos conferidos em `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessei as 24 seções com `parse_section` em memória. Aberturas e desfechos coincidem com `encontros.json` e as seções com `encounter_sections.data` em SQLite somente leitura. Mínimos e máximos coincidem com os dois saves. Conferi `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico`, `bandFor` e a execução via `lobby`, `apply` e `view`.
- **Três rodadas consecutivas no Node 26.14.0.** Por rodada, 92 verificações de faixa, 45 planos canônicos, 83 resoluções principais, 24 simulações adicionais e duas compras de monstros de controle. Testei todas as quantidades intermediárias, sucesso e falha, pagamentos e recusas, falta de recursos, estados prévios, aliados e alocação. Partidas preparadas em memória com Agnes no Bar do Hibb, uma carta anexada à Zona Leste, uma ficha de controle na Zona Sul e Tommy nos casos de alvo de `970500.2`. As asserções finais reproduziram os resultados descritos, inclusive os defeitos. Sem navegador, suíte completa ou execução no TTS.
- **Somente PROGRESS.md alterado.** Próximo lote sugerido — conferir as 24 faixas inferiores. Começar por `968600.1`, `968800.1`, `968900.1` e `969000.1`, incluindo os alvos e a alocação de dano e horror em `970100.1` e `970300.1`. Verificar o encontro com zero fichas e uma carta ainda anexada.

## 28/12/2026 · Revisão da base e do cérebro · Lote 11 · Faixas inferiores de terror

**24 faixas conferidas, 6 com divergências reproduzidas no Web.** Três alteram o destino do monstro, duas perdem uma instrução sobre aliados e uma trata descarte de espólio como gasto. Em `970300.1` há também uma diferença entre as faces PT e EN. Dos quatro primeiros casos, `968600.1` e `968800.1` coincidiram com as cartas. `968900.1` e `969000.1` levaram o monstro para o espaço errado. Nenhuma correção aplicada.

**Faixas e sequência.** São 18 testes sem modificador, três custos opcionais e três efeitos imediatos. Examinei as 62 combinações de carta e quantidade da faixa inferior e, em cada carta, o primeiro valor da intermediária. As 86 seleções coincidiram. Todas as 45 resoluções com zero fichas e uma carta anexada usaram a faixa inferior. Nenhuma dessas faixas manda remover fichas. A quantidade se manteve e a carta voltou uma única vez ao fundo. Com duas cartas anexadas (`970000` e `970500`) e zero fichas, Agnes resolveu só uma, colocou uma perdição e pôde fazer o encontro comum com a outra carta ainda anexada. Ver `private/rules.json`, Sob Ondas Tenebrosas, p. 6 e [Under Dark Waves, FFG, p. 6](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=6).

### Quatro prioridades

Fartura Frenética pertence a Tiranos da Ruína. Nas linhas com habilidade, o efeito descrito ocorre na falha. Nos 18 testes o sucesso evitou a consequência.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968600.1 · 50703 | Fartura nº 4, 0–2, Determinação. Sofreu 1 horror. Com aliada, pôde alocá-lo a ela. | `DF5AD047 → 3C45444B` · 530 |
| 968800.1 · 50704 | Fartura nº 5, 0–1, Força. Ficou Maculado. Quem já estava Maculado não recebeu uma segunda carta. | `9E769689 → 3C45444B` · 532 |
| 968900.1 · 50705 | **Fartura nº 6, 0–2, Observação.** Aparece 1 monstro sem destino indicado. O Web forçou o Bar do Hibb e engajou Agnes. | `A62B2C65 → 3C45444B` · 533 |
| 969000.1 · 50706 | **Fartura nº 7, 0–2, Força.** Aparece 1 monstro sem destino indicado. O Web repetiu o erro de destino e engajamento. | `1EC73CB7 → 3C45444B` · 534 |

### Demais cartas de Fartura Frenética

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 968500.1 · 50700 | **Nº 1, 0–2.** Descartar 1 espólio evita Amaldiçoado. Sem espólio ou recusando, recebeu a condição. Ao aceitar, o Web acionou Sangue de Bruxa como se fosse gasto. | `C57DB994 → 3C45444B` · 529 |
| 968700.1 · 50702 | Nº 3, 0–2, Observação. Ficou Maculado, sem duplicação se já estava nessa condição. | `A6FC3F49 → 3C45444B` · 531 |
| 969100.1 · 50707 | Nº 8, 0–1, Determinação. Ficou Maculado, sem duplicação se já estava nessa condição. | `AD6CA530 → 3C45444B` · 535 |
| 969200.1 · 50709 | Nº 9, 0–2, Força. Sofreu 1 horror, com alocação normal. | `D9FC8C0C → 3C45444B` · 536 |
| 969300.1 · 50708 | **Nº 10, 0–2, Determinação.** Aparece 1 monstro sem destino indicado. O Web forçou o Bar do Hibb e engajou Agnes. | `AFC21B37 → 3C45444B` · 537 |
| 969400.1 · 50701 | Nº 2, 0–1, Determinação. Sofreu 1 horror, com alocação normal. | `D6341E48 → 3C45444B` · 538 |
| 969500.1 · 50710 | Nº 12, 0–1, Conhecimento. Colocou 1 perdição no próprio espaço. | `23CDD370 → 3C45444B` · 539 |
| 969600.1 · 50711 | Nº 11, 0–2, Observação. Sofreu 1 horror, com alocação normal. | `374A9452 → 3C45444B` · 540 |

### Cidade Congelada · Filhos de Ithaqua

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 969700.1 · 50801 | Nº 2, 0–1, Determinação. Colocou 1 perdição no próprio espaço. | `00A2B957 → 2D81C9D2` · 541 |
| 969800.1 · 50802 | Nº 3, 0–2, Conhecimento. Colocou 1 perdição no próprio espaço. | `FAB43D48 → 2D81C9D2` · 542 |
| 969900.1 · 50803 | Nº 4, 0–2. Atrasar-se evitou 1 dano. Com atraso prévio, o Web impediu repetir o pagamento. O dano pôde ir para a aliada. | `F77DCB3A → 2D81C9D2` · 543 |
| 970000.1 · 50804 | Nº 5, 0–2. Colocou 1 perdição no próprio espaço sem teste. | `63FB4577 → 2D81C9D2` · 544 |
| 970100.1 · 50805 | **Nº 6, 0–1, Determinação.** Um aliado sofre 2 danos. O Web permitiu transferir parte ou tudo a Agnes e tirou 2 de vida dela mesmo sem aliado. | `BC71E6E3 → 2D81C9D2` · 545 |
| 970200.1 · 50806 | Nº 7, 0–2, Conhecimento. Sofreu 1 dano, com alocação normal. | `7B00A6BC → 2D81C9D2` · 546 |
| 970300.1 · 50800 | **Nº 1, 0–1.** Sofrer 1 dano e 1 horror. O Web permitiu ignorar a alocação obrigatória a aliado quando possível. A tradução diverge sobre quantas perdas alocar. | `20A056A7 → 2D81C9D2` · 547 |
| 970400.1 · 50807 | Nº 8, 0–2, Determinação. Recebeu Amaldiçoado. A condição prévia foi mantida. | `54602217 → 2D81C9D2` · 548 |
| 970500.1 · 50808 | Nº 9, 0–2. Colocou 1 perdição no próprio espaço sem teste. | `BC45FBCE → 2D81C9D2` · 549 |
| 970600.1 · 50809 | Nº 10, 0–1, Determinação. Sofreu 1 dano, com alocação normal. | `ADCFBC91 → 2D81C9D2` · 550 |
| 970700.1 · 50810 | Nº 11, 0–1, Conhecimento. Sofreu 1 dano, com alocação normal. | `045F684A → 2D81C9D2` · 551 |
| 970800.1 · 50811 | Nº 12, 0–1. Sofrer 1 dano evitou o atraso. O custo e a consequência estão invertidos em relação a 969900.1, conforme as faces. Recusar com atraso prévio manteve um único atraso. | `0A9CAB4C → 2D81C9D2` · 552 |

### Evidências e origem das divergências

- **Aparecimento em 968900.1, 969000.1 e 969300.1.** As faces não indicam local. Vale o destino do monstro conforme o Guia PT 467.5–6, [Rules Reference, FFG, p. 16, 453.5–6](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16) e `REGRAS_BOT.md:387`. Os saves usam `mo map 0`. O plano canônico gera `spawn_monstro` sem espaço nem filtro. No Web, `server/programs.js:217`, `server/headlines.js:160–163` e `server/engine.js:322–348` encaminham o espaço do encontro e pulam o destino impresso. Com um único instável fora do Bar do Hibb, o Capanga Híbrido (`954900`, verso PT `00DAD8F0`) apareceu no bar e engajou Agnes nas nove falhas por rodada, de zero a duas fichas nas três cartas. Nas compras comuns de controle, o Capanga foi ao instável e o Espreitador do Rio (`955800`, verso PT `ED43871E`) abriu a escolha de rua mais próxima do líder. Ambos ficaram sem engajamento.
- **968500.1, descartar e gastar.** As duas faces mandam descartar. O plano preserva `alterar_espolio` com `acao = descartar`. Nos saves, `spd 1` destrói a ficha, enquanto `sp- 1` em `969300.2` chama a rotina de gasto (Global PT 29509–29519, EN 36226–36236). A face de Sangue de Bruxa de Marie Lambeau (`702300 → 1064800`, imagens `7E127442 → C382775B`) condiciona a reação ao gasto. No Web, os dois encontros oferecem “Gastar 1 espólio”. Com um espólio e a habilidade livre, Marie terminou com um espólio e `roundUsed = 1` em ambos. Agnes terminou com zero em `968500.1`. A conversão do custo em `Espólios` perde o verbo e aciona o reembolso em `spendLoot`. Ver `server/programs.js:27,50–52`, `server/encounters.js:118,633` e `server/abilities.js:425–431`. A divergência está demonstrada frente às faces e à distinção explícita do mod.
- **970100.1, alvo do dano.** As duas faces dizem que um aliado sofre 2 danos. O caderno distingue esse alvo do investigador na faixa seguinte e da expressão “no seu espaço” em `970500.2` (`REGRAS_BOT.md:437,446`). Sem aliado, ignora-se a parte impossível conforme o Guia PT 003 e a [referência da FFG, p. 2](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=2). Agnes caiu de 6 para 4 de vida. Com Whitton Greene (`89000`, 2 de vida e 3 de sanidade, intacta), o Web aceitou atribuir 0, 1 ou 2 danos à aliada. Agnes terminou com 4, 5 ou 6 de vida. Só no terceiro caso a aliada saiu de jogo.
- **970300.1, alocação e tradução.** A face PT traz “esse dano ou horror” e a EN traz “this damage and horror”. Ambas impõem alocação quando possível. `REGRAS_BOT.md:432,445` reproduz o “ou” na tabela e registra a obrigatoriedade em seguida. Pela face EN, Whitton intacta deve receber os dois. O Web abriu duas decisões independentes e aceitou as quatro combinações, inclusive deixar Whitton ilesa e reduzir vida e sanidade de Agnes de 6 para 5. Esse último caso contraria ambas as faces. Sem aliada, Agnes sofreu as duas perdas corretamente. O teste com capacidade plena evita inferir como resolver capacidade parcial.
- **Onde se perde a instrução de aliado.** A fonte textual da base preserva o PT. Os planos geram `sofrer_dano_horror` sem alvo ou obrigação de alocar. Os dois saves usam comandos genéricos `d 2` e `d 1` seguido de `h 1` (Global PT 29559–29560, EN 36276–36277). Ver `tools/encontros_parser.py:305–337`, `server/programs.js:197`, `server/encounters.js:414–416` e `server/decisions.js:18–45,345–351`. Comparei com a alocação normal em nove outras cartas, conforme o Guia PT 413.2, 434.7, 460.7 e 481.7–9.

### Rastreabilidade e validação

- **Fontes.** Conferência visual das 48 faces de terror em PT e EN, além de Sangue de Bruxa e Whitton Greene. Faces PT em `private/biblioteca/faces`, EN no cache do TTS. Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As tabelas identificam o CardID EN pela conversão do Global 817–840, os prefixos das imagens e a linha de `encdat` comum aos saves. Os comandos coincidem nos 24 trechos, descontados os textos localizados.
- **Base e cérebro.** Conferi `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. A análise em memória por `parse_section` reproduziu as aberturas e os desfechos das 24 seções de `encontros.json`. As seções coincidiram com `encounter_sections.data` em SQLite somente leitura. Limites iguais nos dois saves. Conferi `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico`, `bandFor` e as partidas via `lobby`, `apply` e `view`.
- **Três rodadas consecutivas no Node 26.14.0.** Por rodada, 86 verificações de faixa, 45 planos canônicos, 116 resoluções principais, 26 casos adicionais e duas compras de controle. Zona Leste, Bar do Hibb, com ficha de controle na Zona Sul. Os resultados se repetiram, inclusive os defeitos. Simulações em memória, sem navegador, suíte completa ou partida no TTS.
- **Somente PROGRESS.md alterado nesta revisão.** Próximo lote sugerido — revisar movimentos com destino, escolha ou investigador específico em `93500.2`, `95300.2`, `967000.2` e `975400.1`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 12 · Destinos e alvos de movimento

**12 trechos conferidos.** O texto da base preserva a instrução nos 12. Na representação usada pelo cérebro, sete perderam um deslocamento e cinco perderam a indicação de quem pode se mover. Nos encontros do Web com os baralhos dos cenários, reproduzi **seis falhas de movimento**. Duas são na Pensão da Ma e quatro no Farol da Ponta Norte. Os outros seis têm tratamento específico no Web. Há ainda um problema de engajamento nas quatro idas ao instável, reproduzido com um monstro de fora desses baralhos. Nenhuma correção aplicada.

**Ressalva para uma futura correção.** O anexo A do `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` generaliza “outro investigador” em `975700.1`, `975800.1` e `990407.1` (linhas 291–292 e 301). As faces PT e EN e os dois saves permitem **qualquer investigador**, inclusive quem resolve o encontro. Só `975400.1` e `975600.1` excluem essa pessoa. O movimento é opcional nos cinco casos.

### Quatro prioridades

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 93500.2 · 93800 | **A Inominável nº 6, Tocar a Tapeçaria.** Passando em Determinação, mover para qualquer espaço e remover 1 perdição de lá. O cérebro só registra a remoção. No Web, em `key_and_the_gate`, Agnes recebeu o espólio inicial, escolheu um destino distante ou uma rua e retirou 1 das 2 perdições de lá. A da origem ficou intacta. Também chegou a destino sem perdição. Na falha ficou Fatigada sem se mover. | `AAE5FCC9 → 2021E09E` · 351 |
| 95300.2 · 95200 | **Umbrais nº 4, Caminho Oculto.** Sucesso em Conhecimento permite mover 1 espaço. Falha manda ir diretamente ao instável. O cérebro preserva só o sucesso. No Web, testei permanecer e ir à Estação Ferroviária, à Delegacia de Polícia e à Cidade dos Gugs. A falha levou ao instável, inclusive com descarte vazio. Ver ressalva sobre Observador. | `7F583ADD → BD8C07E0` · 369 |
| 967000.2 · 40008 | **Zona Sul nº 6, Pensão da Ma.** Falhar em Influência obriga a ir para uma rua adjacente. A falha está vazia no cérebro e Agnes permaneceu na pensão no Web. Passar ou pagar $3 deu 1 aliado sem deslocamento. Com $2, só o teste ficou disponível. | `B322B9B0 → DBD68913` · 514 |
| 975400.1 · 61836 | **Porto de Kingsport nº 5, Farol da Ponta Norte.** Outro investigador pode mover 1 espaço antes do teste de Observação. O cérebro perde o alvo. No Web, a escolha foi de Agnes e só mostrou destinos a partir do Farol, inclusive em solo. Ela pôde mover-se para O Corda e Âncora e depois testar. A falha causou 1 horror. | `0E5C89EC → 11F71DA1` · 598 |

### Outros encontros com os mesmos destinos ou alvos

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 967200.2 · 40001 | **Zona Sul nº 2, Pensão da Ma.** Você ou um aliado recupera 2 de vida, depois você vai para uma rua adjacente e fica atrasado. Falta o movimento no cérebro e no Web. Agnes recuperou de 3 para 5 ou curou o único dano de Whitton Greene. Ficou atrasada na pensão em ambos os casos. | `89701B52 → DBD68913` · 516 |
| 975600.1 · 61837 | **Farol nº 6.** Passando em Conhecimento, outro investigador pode mover 1 espaço. O Web ofereceu o movimento a Agnes, inclusive em solo. Na falha não houve deslocamento. | `56812AF3 → 11F71DA1` · 600 |
| 975700.1 · 61838 | **Farol nº 7.** Passando em Observação, qualquer investigador pode mover 1 espaço. O Web permitiu mover Agnes ou ficar, sem oferecer Tommy. | `3C019288 → 11F71DA1` · 601 |
| 975800.1 · 61839 | **Farol nº 8.** Passando em Conhecimento, qualquer investigador pode mover 1 espaço. O Web omitiu Tommy. Na falha, Agnes ficou Maculada. | `78CFECAF → 11F71DA1` · 602 |
| 976200.2 · 61844 | **Insólita Casa Alta nº 5, Espantar o Ser.** Falha em Determinação manda ir diretamente ao instável. Falta no cérebro. Web chegou ao destino. Sucesso deu Abençoado. | `FC67FD40 → 11F71DA1` · 606 |
| 976300.2 · 61841 | **Insólita Casa Alta nº 2, Seguir a Luz.** Falha em Determinação manda ir diretamente ao instável. Falta no cérebro. Web chegou ao destino. Sucesso deu Abençoado. | `0DD3222A → 11F71DA1` · 607 |
| 976500.3 · 61840 | **Insólita Casa Alta nº 1, Insistir em Avançar.** Falha em Força manda ir diretamente ao instável. Falta no cérebro. Web chegou ao destino. Sucesso deu Abençoado. | `3CA53184 → 11F71DA1` · 609 |
| 990407.1 · 55407 | **Evento da Lanterna Pálida, Farol.** Receber 1 pista da vizinhança. Se passar em Conhecimento, qualquer investigador pode mover 1 espaço. O erro impresso “pode ser mover” em PT não altera o alvo. EN confirma “any investigator”. O cérebro perde o alvo. Web permitiu Agnes, Tommy ou ninguém. Na falha recebeu 1 horror. | `E966585F → 49F3CB9F` · 661 |

### Origem das divergências e controles

- **Leitura do texto.** `tools/encontros_parser.py:425–432` reconhece deslocamentos expressos em número de espaços e identifica “pode” e alguns tipos de rota. Perde “para qualquer espaço”, “diretamente ao/para o espaço instável” e “para uma rua adjacente”. Em “outro” e “qualquer”, gera o mesmo passo opcional de 1 espaço sem alvo. O problema de `975400.1` está em `abertura.passos_iniciais`, antes do teste. Nas outras quatro cartas do Farol ele está no sucesso. Os planos de resolução contêm apenas os desfechos, por isso conferi também as aberturas.
- **93500.2 e a perdição.** O plano de sucesso traz `op = colocar_perdicao` com `acao = remover` e `alvo = espaco` (`tools/operacoes_spec.py:861`, `server/orchestrator.js:1396–1405`). É uma instrução contraditória para consumidores do plano. O Web usa `moveAny` e `cleanseAfter` em `server/programs.js:74` e `server/encounters.js:172–176,710–717`. Os saves usam `mvq` seguido de `dm- esp 1`, que consulta a posição após a escolha (Global PT 29587–29590, EN 36304–36307). As faces não dizem “pode”. Os saves marcam a seleção como opcional e o Web aceita selecionar a própria origem, removendo 1 dali. Registrei essa permissividade à parte, sem presumir que “qualquer espaço” exclui o atual.
- **Rua adjacente.** O Guia PT 411.2 exige uma borda compartilhada. Nos dois encontros da pensão, testei uma única saída de rua em `feast_for_umordhoth` (Rua Residencial 2) e duas em `ithaquas_children` (Rua Residencial 2 e Rua Arborizada 2). Nem a saída única nem a escolha apareceram. O Web compilou a falha como lista vazia em `967000.2` e somente cura e atraso em `967200.2`. Nos saves, `mvr` procura ruas adjacentes. Se não houver nenhuma, o script procura a mais próxima. Essa alternativa não consta nas faces e não foi necessária nesses mapas.
- **Participante do Farol.** Os saves diferenciam `mvo 1 outro` e `mvo 1 qualquer`. Em `server/programs.js:218–221`, o movimento genérico vira `ride`. `server/encounters.js:504–509` usa o jogador e o espaço do encontro. Tommy, nas Docas do Rio, não pôde responder à escolha pessoal de Agnes. O evento `990407.1` já usa `moveAnyPlayer` em `server/programs.js:179` e `server/encounters.js:177–182,718–724`. Selecionado Tommy, só ele pôde responder. A lista partiu das Docas do Rio e incluiu permanecer, Ilha Não Visitada e Clube do Tique-Taque. Confirmei a recusa, a escolha da própria Agnes e o caso solo.
- **Movimento direto ao instável.** Guia PT 448.2–3 e 468.3–4, Segredos da Ordem p. 4 e [Rules Reference, FFG, p. 16, 454.3–4](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16). Nos quatro trechos com `mvu`, testei um destino, cada uma das duas opções com dois ícones e descarte vazio. Sem descarte, Agnes foi à Estação Ferroviária em `dead_cry_out` e às Docas do Rio em `the_pale_lantern`. Os destinos coincidiram. Ver `server/monsters.js:146–151`, `server/programs.js:78,84–86` e `server/headlines.js:75–78`.
- **Observador, teste separado.** Nenhuma dessas quatro faces ordena desengajar. Pelo Guia PT 469.4 e pela [referência da FFG, p. 22, 493 e 495.4](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=22), um observador acompanha o investigador e continua engajado. O Web reaproveita `news('disengage')` e solta os monstros antes do movimento (`server/headlines.js:164–176`). Inserido em memória o Observador Sem Olhos (`953600`, face PT `3F44182D`), ele ficou desengajado na origem nos quatro casos. Esse monstro não integra os baralhos normais dos dois cenários testados. O Espectro Tétrico (`51800`, face PT `ADF0C97D`) acompanhou Agnes nos quatro porque o código impede seu desengajamento. Ambos acompanharam Agnes em `93500.2`. Ver `server/monsters.js:295–301,317–320`. Nos saves, a rotina de deslocamento exclui observadores da lista a soltar (Global PT 26474–26495, EN 33191–33212).

### Rastreabilidade e validação

- **Fontes.** Conferi visualmente 12 faces PT em `private/biblioteca/faces` e 12 EN no cache TTS, além dos dois observadores em PT. Consultei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As tabelas identificam CardID EN convertido pelo Global, prefixos de imagem e linha comum de `encdat`. Os comandos coincidem nos 12 trechos, exceto pelos textos localizados. Conferi os quatro comandos de movimento no Global PT 29656–29678 e EN 36373–36395.
- **Base e cérebro.** Os textos coincidem entre `revisoes.json`, `biblioteca.json` e `sides`, assim como `sections.body` e `texto_integral`. Reprocessar os 12 trechos com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As seções coincidiram com `encounter_sections.data` em SQLite somente leitura. Comparei `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico` e a execução via `lobby`, `apply` e `view`.
- **Testes em memória, Node 26.14.0.** A distribuição inicial aleatória podia deixar os eventos com dois ícones nos baralhos de vizinhança. Reuni os eventos antes de preparar o descarte nos testes de instável. Três rodadas finais consecutivas com os mesmos resultados. Por rodada, 24 planos e 80 resoluções, sendo 5 na tapeçaria, 19 nos quatro encontros ligados ao instável, 4 sucessos no Caminho Oculto, 12 na pensão, 24 no Farol, 6 no evento e 10 controles com observadores. As verificações reproduzem também os defeitos. Sem execução no TTS, navegador ou suíte completa.
- **Somente PROGRESS.md alterado.** Próximo lote sugerido — movimento por distância, custo, desengajamento e passagem por monstros. Começar por `34300.2`, `36100.3`, `964100.1` e `966200.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 13 · Distância, custos, desengajamento e passagem por monstros

**Oito trechos conferidos.** Nos quatro prioritários, o cérebro perdeu uma instrução ou classificou parte do efeito como custo. No Web, **36100.3 impede a fuga depois de um sucesso** quando o monstro recém-aparecido restringe o movimento. Já o atalho de `964100.1` e as duas caronas funcionaram nos percursos comuns. Em outros testes, reproduzi trocas de rota gratuitas, travessia de fronteiras sem pagar para continuar, distância ignorada para Stella e avisos incorretos de bloqueio. Nenhuma correção aplicada.

### Quatro prioridades

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 34300.2 · 34300 | **Zona Sul nº 1, Pensão da Ma.** Você ou um aliado recupera 2 de vida. Depois pode gastar $1 para mover até 2 espaços. O cérebro inclui o movimento entre os custos. No Web, a cura ocorreu mesmo recusando ou sem dinheiro. Ao pagar, cobrou $1 uma vez e ofereceu ficar ou mover 1 ou 2. Ver também rotas e Stella. | `977B0915 → D874CB0D` · 83 |
| 36100.3 · 36100 | **As Ruas nº 3, Arborizada.** Aparecer 1 monstro no espaço antes de testar Observação. No sucesso, pode desengajar de todos e mover até 2. O cérebro só registra mover 2. Com um monstro comum, a opção de fuga não apareceu no Web. | `9BE5DE0B → 89C9C34D` · 100 |
| 964100.1 · 2205 | **As Ruas nº 6, Residencial.** Sucesso em Observação permite mover até 2 ignorando monstros durante o trajeto. Na falha, aparece 1 no espaço e fica exausto. O cérebro perde a passagem e a exaustão. O Web respeitou ambas. A face EN explicita “may move up to two spaces”. A PT usa “mova-se até dois espaços”. | `6883D8B0 → C6A3FDF4` · 485 |
| 966200.2 · 39803 | **Ribeira nº 3, Armazém.** Pode comprar qualquer quantidade de itens comuns da vitrine. Depois, ajudar Nathan dá a opção de mover até 3, independentemente da compra. O cérebro só conserva a compra opcional. O Web oferece a carona mesmo sem comprar e permite recusá-la permanecendo no lugar. Não há pergunta separada sobre ajudar Nathan. | `5761E514 → 28FBBE5F` · 506 |

### Controles de distância e efeitos associados

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 36400.2 · 36400 | **As Ruas nº 6, Ponte.** Movimento opcional de 1 espaço. O Web ofereceu ficar ou ir a um adjacente. | `4AB55B94 → DC6025F4` · 103 |
| 93700.2 · 93700 | **A Inominável nº 5, Abrir a Porta.** Recebeu o espólio da introdução e Aquinnah antes do teste de Observação. No sucesso pôde ficar ou ir às Docas do Rio. Na falha, o monstro apareceu no local. | `003506CC → 27A206AD` · 353 |
| 95000.2 · 95000 | **Umbrais nº 2, Caminho Oculto.** No sucesso em Observação, PT e EN dizem que pode mover 2 espaços, sem “até”. O Web permitiu ficar, mover 1 ou 2. A falha não moveu. Há uma falha distinta e confirmada ao continuar além das fronteiras periculosas. | `4553136E → AEC18EFE` · 366 |
| 964200.3 · 2206 | **As Ruas nº 7, Arborizada.** Movimento opcional de 1 espaço. O Web ofereceu ficar ou ir a um adjacente. | `8EDCCA0F → C6A3FDF4` · 486 |

### Evidências do cérebro e dos saves

- **Custo e distância.** O guia anterior cita um erro em `34300.3`, na Igreja Sul. Aqui foi analisada a pensão, `34300.2`. Em `abertura.interacao.custos` aparecem tanto gastar $1 como mover 2. O plano aceito traz os dois passos na ordem correta, sem distinguir “até 2” de uma quantidade fixa. Nos saves, `hp 2 0 a` precede o custo `$- 1` e o movimento `mv 2` pertence ao ramo pago. Já em `966200.2`, ambos os saves trazem `buy c 99 0` e depois `mv 3` na sequência inicial. O plano canônico aceito só traz `entregar_carta` com `acao = comprar`, e a recusa não produz passo algum.
- **Dois sucessos diferentes viraram o mesmo movimento.** Em `36100.3` e `964100.1`, os planos geram o mesmo `mover_investigador` de quantidade 2, sem a distinção entre desengajar antes e ignorar durante. A falha de `964100.1` indica o espaço atual, mas omite a exaustão. Ver `tools/encontros_parser.py:425–432,928–952` e `server/programs.js:218–222`. Os saves distinguem `des` seguido de `mv 2`, `mvl 2` e `mo esp 0 ex`. O comando `des` libera os monstros antes da escolha de destino. A sequência não explicita uma escolha conjunta de recusar desengajamento e movimento. Ponto para conferir em partida no TTS. Global PT 29630–29633, 29646–29655, 29680 e 29712–29713, EN 36347–36350, 36363–36372, 36397 e 36429–36430.
- **Distância exata em 95000.2.** A face EN diz “you may move two spaces”. O cérebro registra 2 opcional e os saves usam `mv 2`, também usado para “até 2”. O Web admite parar após um passo. O Guia PT 468.3 descreve a passagem por cada espaço. Mantive em aberto a questão de encurtar voluntariamente o percurso em uma rota livre. Uma parada exigida por fronteira ou monstro é uma situação distinta.

### Reprodução no Web

- **Fuga e atalho.** Na Rua Arborizada 1, o Perseguidor Encapuzado (`954700`) e o Ghoul Acólito (`954800`) apareceram e engajaram antes do teste. Tanto no sucesso como na falha, Agnes terminou no local com o monstro engajado. `server/encounters.js:504–509` pede destinos sem liberar os monstros e `server/monsters.js:270–275` devolve uma lista vazia quando há bloqueio. Com o Observador Sem Olhos (`953600`), houve escolha no sucesso, mas ele acompanhou Agnes até o Hospital de Sta. Maria sem a opção de desengajar. O desengajamento deixa o monstro preparado (Guia PT 436.1). No atalho, testei da Rua Residencial 1 até a Rua com Ponte 1 pela Delegacia de Polícia. O Perseguidor preparado no caminho ficou para trás. Terminando na Delegacia ele engajou. Na falha apareceu exausto e sem engajar. O Web trata esse caso em `server/sections.js:168–176`, `server/encounters.js:501–509` e `server/engine.js:343–348`.
- **Caronas comuns.** Em `feast_for_umordhoth`, testei a cura de Agnes e de Whitton Greene, recusa, saldo zero e pagamento com o último dólar. Da pensão, o Perseguidor preparado na Rua Residencial 2 impediu chegar ao Armazém. Exausto, permitiu passagem. Terminar na rua com ele preparado gerou engajamento. No Armazém, testei compras de 0, 1, 2 e 4 itens comuns, saldo insuficiente e reposição da vitrine. Os quatro preços somaram $11 e a carona não exigiu compra. Um monstro preparado na Rua Arborizada 1 impediu chegar ao Morro do Carrasco pelo atalho comum. Ver `server/sections.js:128` e `server/encounters.js:275–285,549–569`.
- **Tarifa de viagem omitida nas duas caronas.** Sob Ondas Tenebrosas p. 4 permite pagar $1 para trocar de rota do mesmo tipo durante movimento voluntário, inclusive por outro efeito. [Under Dark Waves, FFG, p. 4](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=4). Em `ithaquas_children`, da pensão via Sociedade Histórica chega-se à Estrada Rural da Zona Sul em 2 passos. Pude ir até a Estrada Rural do Centro sem pagar a troca. Do Armazém, em 3 passos chega-se à Plataforma de Trem da Zona Norte. Pude ir até a de Kingsport gratuitamente. Testei as duas origens com $0 e $1 restantes e comparei com parar na rota local. Os destinos remotos ficaram disponíveis mesmo com $0 e o saldo de $1 ficou intacto. `server/monsters.js:209–228,244–275` calcula `travelCost` e zera o custo para alcance explícito. `server/decisions.js:1096–1099` só reposiciona a peça.
- **Fronteiras periculosas em 95000.2.** Segredos da Ordem p. 4 permite parar gratuitamente após cruzar a borda. Continuar exige o custo indicado. Conferi a peça original do Caminho Oculto (`7b6a3a`, imagem PT `B8981AF1`) e sua orientação em `dead_cry_out`. Parar na Estação Ferroviária não custou nada, como esperado. Prosseguir pela Estação até a Gazeta de Arkham não cobrou dano. Pela Delegacia até o Bar do Hibb não cobrou horror. Pela Cidade dos Gugs até as Criptas de Zin ou o Vale de Pnath foi permitido continuar sem ter concentração para descartar. Agnes terminou com 3 de vida, 6 de sanidade e nenhuma concentração em todos os casos, sem decisão pendente.
- **Distância da rodada e Stella Clark.** As duas faces de Stella (`707600 → 1061600`, `FED45B62 → E8EDE17F`) exigem concentração ao alcançar 3 espaços na rodada. Do Armazém à Delegacia, a ação normal confirmou $1, contou 3 e abriu Rota de Entregas. No mesmo percurso pela carona de `966200.2`, a distância ficou em 0. Em outra simulação, 1 passo pela ação normal da Igreja Sul até a pensão e mais 2 pela carona de `34300.2` até o Armazém deixaram o contador em 1. Nenhuma das duas caronas abriu a habilidade. Comparar `server/actions.js:48–50`, `server/effects.js:94` e `server/decisions.js:1096–1099`. O Global PT 27220–27251 acumula distância e emite `apos_mover` para movimentos por habilidade.
- **Aviso incorreto ao exceder o alcance.** Em sete trechos com escolha de destino, tentar um passo além do limite avisou a distância correta e também alegou barreira ou monstro preparado em caminho livre. Da pensão até a Lanchonete da Velma, a 5 passos, o aviso citou O Futuro e a carta 8 em `feast_for_umordhoth`. A busca corta percursos com mais de 2 passos extras e a validação interpreta caminho ausente como acesso ao Futuro. Ver `server/monsters.js:217–219,263–268` e `server/engine.js:491–501`. O dólar por passo extra da ação normal não amplia o alcance desses encontros. Guia PT 409.2–3 e 468.3. [Rules Reference, FFG, p. 16, 454.3 e 455.2–3](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16).

### Rastreabilidade e validação

- **Originais.** Conferi as 16 faces dos oito encontros e as duas de Stella em PT e EN. Consultei `private/biblioteca/faces`, o cache do TTS e os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As tabelas registram CardID EN, prefixos das imagens e linha comum de `encdat`. Os comandos coincidem nos oito trechos, descontados os textos localizados. No controle de `93700.2`, distingui o aparecimento comum de `955300` da conversão do Espectro Dominador em condição na mão após engajar (`92300`, face PT `882EE222`). O segundo caso explica a ausência de uma peça no mapa.
- **Base e cérebro.** Conferi `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. Os oito trechos coincidiram com `encounter_sections.data` em SQLite somente leitura. Comparei `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico` e partidas via `lobby`, `apply` e `view`.
- **Três rodadas finais no Node 26.14.0.** Por rodada, 14 planos canônicos, 54 simulações e 7 verificações de alcance. Foram 9 casos da pensão, 6 de fuga, 6 do atalho, 7 do Armazém, 8 controles de 1 espaço, 7 do Caminho Oculto, 8 de tarifa e 3 de Stella. Os resultados se repetiram, inclusive as falhas. Testes em memória, sem navegador, suíte completa ou execução no TTS.
- **Somente PROGRESS.md alterado.** Próximo lote sugerido — revisar os seis trechos de Passagem Selvagem, de `94900.3` a `95400.3`, incluindo o momento do movimento, os destinos alternativos e o custo em espólio ou Fatigado.

## 28/12/2026 · Revisão da base e do cérebro · Lote 14 · Passagem Selvagem

**Seis encontros de Umbral revisados, de 94900.3 a 95400.3.** O Web antecipou o movimento na carta nº 2 e permitiu ficar na origem após aceitar o custo da nº 5. Na nº 1, o movimento respeitou a ordem impressa, mas o Web obrigou a escolher quem receberia a cura opcional. As outras três cartas respeitaram o momento do movimento nos casos examinados. A revisão alterou somente `PROGRESS.md`.

**Alcance dos testes.** Examinei os 13 mapas carregados pelo Web. Nenhum continha uma Passagem Selvagem. O manual informa que as cartas vêm em Segredos da Ordem e as peças correspondentes aparecem em outras expansões. Para exercitar o motor, acrescentei em memória duas passagens ao mapa de `dead_cry_out`. A origem tinha a Estação Ferroviária como único vizinho. A segunda passagem ficava ligada à Gazeta de Arkham. Essa montagem testa a lógica do encontro e deixa a validação em mapa oficial para quando houver peças disponíveis. Ver `private/rules.json`, Segredos da Ordem, p. 4, e [Secrets of the Order, FFG, p. 4](https://images-cdn.fantasyflightgames.com/filer_public/d8/2e/d82ede15-9f70-41e9-a002-65a13c15d8cd/ahb06_rulesbook_compressed.pdf#page=4).

### Cartas, custos e ordem de resolução

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 94900.3 · 94900 | **Nº 1.** Pode mover antes de testar Conhecimento. Testou mesmo permanecendo. No sucesso, você ou um aliado pode recuperar 1 vida e 1 sanidade. O Web aplicou as duas recuperações ao mesmo alvo, mas recusou pular a cura. Na falha, o movimento anterior foi preservado. | `873E3325 → 935D6753` · 365 |
| 95000.3 · 95000 | **Nº 2.** Primeiro pode gastar 1 espólio para receber 1 item de curiosidade. Depois pode mover, comprando ou não. A base estruturada, os dois saves e o Web antecipam o movimento. O Web bloqueou a compra até escolher destino ou permanecer. Pagando, descontou 1 espólio e entregou o item. Sem espólio, restou recusar a compra. | `4553136E → AEC18EFE` · 366 |
| 95100.3 · 95400 | **Nº 6.** Movimento opcional antes de Conhecimento. O teste ocorreu também ao permanecer. Recebeu 1 espólio só no sucesso. | `04BC6714 → 497DB67C` · 367 |
| 95200.3 · 95100 | **Nº 3.** Após Determinação, remover 1 perdição de qualquer espaço no sucesso ou sofrer 1 horror na falha. Em ambos, pode mover depois. No Web, a escolha do destino aguardou a remoção ou a alocação de horror. Também funcionou com o mapa sem perdição. Há uma inconsistência no plano canônico da remoção. | `DD25FD2C → 66A496EA` · 368 |
| 95300.3 · 95200 | **Nº 4.** Primeiro testar Observação. Apenas o sucesso abriu movimento opcional. A falha concluiu o encontro na origem. | `7F583ADD → BD8C07E0` · 369 |
| 95400.3 · 95300 | **Nº 5.** Pode gastar 1 espólio ou escolher outro investigador para ficar Fatigado. Recusar encerra o encontro. Aceitar qualquer custo exige mover. O cérebro junta os dois custos e perde o alvo da condição. O Web separa os custos, mas permite pagar e ficar parado. | `234206C6 → ACE7D9D0` · 370 |

### Evidências e reprodução

- **Destinos.** Nos seis encontros, quando a escolha de movimento abriu, Agnes pôde ir à Estação Ferroviária ou diretamente à segunda passagem, com $0. A Gazeta, vizinha apenas da segunda passagem, ficou fora da lista e a tentativa de escolhê-la gerou aviso. Permanecer é permitido nas cartas nº 1, 2, 3, 4 e 6. O Web acrescenta a origem a toda lista de `travelMove` (`server/encounters.js:455–461`). Os dois saves oferecem `mvt 1` com escolha opcional, inclusive na nº 5 (Global PT 29634–29645, EN 36351–36362).
- **95000.3, compra antes do movimento.** As faces trazem “Comprando ou não comprando algo” e “Whether or not you buy something” após a oferta. O analisador desloca o texto posterior à compra para `passos_iniciais` em `tools/encontros_parser.py:928–935`. O Web executa `travelMove` antes de `pay`. Em `encdat`, o movimento está em `i`, executado antes da decisão de custo. A carta nº 3 usa `d` para o movimento posterior aos resultados. Ver Global PT 29759–29767 e 29828, EN 36476–36484 e 36545.
- **95400.3, custo alternativo e movimento obrigatório após aceitar.** O plano pago contém `alterar_espolio`, `receber_condicao` e `mover_investigador` em sequência. A condição carece de alvo. Nos saves, `ou = 1` separa `sp- 1` e `fatout`, que exclui o próprio investigador e quem já está Fatigado (Global PT 29536–29541 e 29775–29777, EN 36253–36258 e 36492–36494). No Web, `server/programs.js:80` e `server/encounters.js:187–192,729–736` preservam a alternativa. Tommy pôde ficar Fatigado mesmo quando Agnes tinha zero espólios. O Web rejeitou selecionar a própria Agnes e repetir a condição em Tommy. Em solo sem espólio, só houve recusa. Após pagar, o Web aceitou a origem e manteve o custo, tanto com o espólio quanto com Fatigado. Repeti com uma única passagem e uma saída adjacente válida. A EN diz “If you do, move” e a PT diz “Se o fizer, você se move”.
- **94900.3, cura opcional.** Com Agnes e Whitton Greene feridas, as opções foram apenas `self` e `ally`. Sem aliada, apenas `self`. O Web rejeitou `skip`. Agnes passou de 3/4 para 4/5 em vida/sanidade quando escolhida. Selecionando Whitton, removeu dela 1 dano e 1 horror. A operação canônica omite a opção de recusar. Ver `server/encounters.js:265–269,761–770`. Nos saves, `hp 1 1 a` chama a seleção de cura sem ativar o parâmetro opcional (Global PT 29542–29544 e 24566–24591, EN 36259–36261 e 31283–31308).
- **95200.3, plano contraditório.** A remoção aparece com `op = colocar_perdicao` e `acao = remover`, como no lote 12 (`tools/operacoes_spec.py:861`). No Web, remover da Gazeta preservou a ficha da Estação. A falha permitiu alocar o horror a Whitton. O movimento veio uma única vez após cada resultado.
- **Limitação da montagem com passagens numeradas.** `Passagem Selvagem 2` foi aceita como destino pelo prefixo. Ao iniciar ali cada um dos seis encontros, o Web retornou “Encontro indisponível neste local”. A seleção de trecho compara o rótulo exato e a normalização atual cobre ruas e rotas com metadados (`server/encounters.js:75–79`, `server/programs.js:329–334`). O nome numerado foi escolhido para a simulação. Esse risco de integração depende da nomenclatura das futuras peças.

### Rastreabilidade e validação

- **Originais.** Conferi visualmente as 12 faces PT/EN em `private/biblioteca/faces` e no cache do TTS, com os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela contém os prefixos das imagens e as linhas comuns de `encdat`. Conferi a conversão de IDs do Global EN 1036–1039. Os comandos coincidem nos seis trechos, exceto pelos textos localizados.
- **Base e cérebro.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. O processamento em memória com `parse_section` reproduziu as aberturas e desfechos de `encontros.json`. As seis seções coincidiram com `encounter_sections.data` em SQLite somente leitura. Conferi `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico`, `expansionSection` e partidas com `lobby`, `apply` e `view`.
- **Três rodadas finais no Node 26.14.0.** Por rodada, 12 planos canônicos, 54 resoluções completas (10, 9, 6, 12, 4 e 13 em ordem de ID) e 6 tentativas adicionais de iniciar na passagem numerada. Resultados repetidos, incluindo as divergências. Execução em memória do servidor Web. A verificação do TTS foi por leitura dos saves. Navegador e suíte completa ficaram fora deste lote.
- **Próximo lote sugerido.** Revisar os oito encontros de Plataforma de Trem, de `976700.3` a `977400.3`, começando por `977200.3` e `977300.3`. Conferir se o teste só ocorre depois de o investigador efetivamente se mover.

## 28/12/2026 · Efeitos, animações de carta e visual novo no jogo

- **Efeitos no jogo.** Os módulos e sons saíram do laboratório e moram em `client/efeitos`. `INICIAR_JOGO.cmd` já abre com eles. As 38 cartas com cena própria tocam a cena ao serem usadas pela mão, e também Agnes, Calvin, Byakhee, defesa, anomalias, pistas e fichas do mito. O laboratório passou a ler os mesmos arquivos.
- **Cartas comuns.** `client/hand.js` anima comprar, jogar, passar para outro jogador, queimar no descarte, reorganizar a mão e olhar de perto. Cartas disponíveis brilham.
- **Caminhada.** Três espaços levam cerca de 3,8 segundos.
- **Menus.** `client/visual.css` refaz a aparência de todos os painéis, com fontes locais livres (`client/fontes`). A organização dos menus continua a mesma.
- **Ajustes novos.** Em Configurações: efeitos no tabuleiro e efeitos das cartas (completos, rápidos ou desligados).
- **Servidor.** `server/main.js` entrega por lista os módulos, sons, fontes e modelos 3D. Nenhuma regra mudou.
- **Testes.** `tests/efeitos-gatilhos.test.js` tem 17 casos, todos aprovados. A suíte e os testes de navegador rodaram em uma cópia sem parte do acervo privado. As falhas que restaram ali se repetem na versão anterior do jogo, na mesma cópia, por causa das artes e dados ausentes. Convém rodar `npm.cmd test` e `npm.cmd run e2e` neste computador.
- **Sem verificação.** Volume e qualidade dos sons ao ouvido e fluidez em placa de vídeo real.

## 28/12/2026 · Nova organização dos menus

- **Pedido.** Proposta com imagem aprovada pelo proprietário na mesma data. Nenhuma regra nem arquivo do servidor mudou.
- **Topo.** O que é de todos: cenário, rodada, jogadores, Perdição, Pistas, Terror, Códice e Mito. À direita, Desfazer, Buscar, Ferramentas e ☰.
- **Lateral.** Investigador, Vida e Sanidade em barras, bens, proficiências, histórico e, no fim, a vez e o botão principal. Na fase de Encontros o botão principal vira Encontro.
- **Base.** Barra de ações e cartas. As cartas do Códice deixaram a base e ficam só no painel do Códice.
- **Gavetas.** Ferramentas reúne dados, baralhos, peças, monstros, dano e horror, Encontro fora de hora e "Ajustar números". Vista reúne câmera, inspeção e esconder painéis. Compêndio fica dentro de Buscar e Atalhos dentro de ☰.
- **Botões − e +.** Escondidos nas partidas automáticas e visíveis nas manuais. "Ajustar números" troca isso e fica guardado neste navegador (`adjust`).
- **Testes.** `tests/menus.js` abre a gaveta certa antes do clique. Os testes de navegador passaram a usar os lugares novos. Rodaram em uma cópia sem parte do acervo privado, e as falhas que restaram vêm de artes e modelos ausentes nela. Convém rodar `npm.cmd run e2e` neste computador.

## 28/12/2026 · Revisão da base e do cérebro · Lote 15 · Plataforma de Trem

**Oito encontros revisados, três com divergências reproduzidas no servidor Web.** Em `977200.3` e `977300.3`, o jogo exige o teste mesmo quando o investigador permanece na plataforma. Em `977000.3`, obriga a selecionar o destinatário de uma cura opcional. Os destinos, a gratuidade do deslocamento e os demais custos examinados coincidiram com as faces. Somente `PROGRESS.md` foi alterado nesta revisão.

### Cartas e resultados

A numeração impressa das cartas difere da ordem dos IDs. As duas primeiras linhas são os casos prioritários.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 977200.3 · 61852 | **Nº 5.** Só depois de se mover, testar Influência. O sucesso dá 1 aliado. Permanecendo na origem, o Web ainda exigiu o teste e entregou o aliado no sucesso. A falha deixou a mão como estava. | `AFFC2A7D → 11F71DA1` · 616 |
| 977300.3 · 61851 | **Nº 4.** Só depois de se mover, testar Força. O sucesso dá 1 espólio e a falha causa 1 dano. Mesmo permanecendo, Agnes pôde receber o espólio ou perder 1 de vida. Com Whitton Greene ferida, também pôde alocar esse dano à aliada e perdê-la. | `B4AFE0C9 → 11F71DA1` · 617 |
| 976700.3 · 61854 | **Nº 7.** Testar Observação antes de escolher destino. Apenas o sucesso ofereceu o movimento opcional. Na falha, Agnes ficou na origem e recebeu Maculado. | `7782C249 → 11F71DA1` · 611 |
| 976800.3 · 61848 | **Nº 1.** Depois da decisão de movimento, pode comprar 1 item comum da vitrine. A EN explicita a vitrine. O Web aceitou recusar ou comprar a Lupa por $1 e repôs a oferta. Rejeitou dois itens, uma curiosidade e uma compra com saldo zero. | `A254FEDC → 11F71DA1` · 612 |
| 976900.3 · 61849 | **Nº 2.** Depois da decisão de movimento, pode gastar $1 para recuperar 1 de vida em si ou em um aliado. Cobrou uma vez, curou apenas o alvo escolhido e preservou o horror do aliado. A recusa conservou o dinheiro. Com $0 só foi possível recusar. | `127FD944 → 11F71DA1` · 613 |
| 977000.3 · 61853 | **Nº 6.** Depois da decisão de movimento, testar Conhecimento. Na falha, encerra. No sucesso, você ou um aliado pode recuperar 2 de vida. O Web acertou quantidade e alvo, mas recusou a opção de pular a cura. | `5ED07A17 → 11F71DA1` · 614 |
| 977100.3 · 61855 | **Nº 8.** Depois da decisão de movimento, pode gastar 1 espólio para receber $2. Pagamento, recusa e ausência de espólio produziram os saldos esperados. | `870BF0F4 → 11F71DA1` · 615 |
| 977400.3 · 61850 | **Nº 3.** Depois da decisão de movimento, pode ficar atrasado para receber 1 item comum. O Web aceitou recusar ou receber o item com $0. O atraso prévio impediu repetir o custo. | `9B205C64 → 11F71DA1` · 618 |

### Evidências e pontos de origem

- **Testes condicionados a mudar de espaço.** Nas duas prioridades, “Se o fizer” e “If you do” ligam o teste à decisão anterior de mover. Em cada uma das cinco origens, escolhi permanecer e resolvi tanto sucesso quanto falha. Em seguida comparei com ir a um vizinho ou à outra plataforma disponível. O Web abriu o mesmo teste nos três tipos de escolha. Em `977300.3`, permanecendo, o espólio passou de 0 para 1 no sucesso e a vida de 3 para 2 na falha. A alocação em Whitton foi verificada à parte com 1 dano prévio. Aplicar esses efeitos ao ficar na origem é indevido.
- **Onde se perde a condição.** O texto integral está correto. Em `tools/encontros_parser.py:811–842`, o movimento vai para `passos_iniciais` e a interação de teste conserva apenas tipo, habilidade e modificador. `server/programs.js:294–298` coloca o teste depois do movimento sem condicionar sua execução à mudança de posição. `server/encounters.js:455–461` inclui a origem entre as opções. Em `server/decisions.js:1096–1099`, escolher a origem conclui a decisão sem deslocar a peça. Nos dois saves, apenas `977200.3` e `977300.3` têm `cm = 1` neste conjunto. O Global registra a mudança efetiva e encerra o trecho se ela não ocorrer (PT 29629, 29634–29645, 29789 e EN 36346, 36351–36362, 36506).
- **Cura opcional de 977000.3.** As faces dizem “pode recuperar” e “may recover”. O plano indica quantidade e alvo, mas omite a facultatividade. Com Agnes ferida, o Web ofereceu apenas `self`. Com Whitton ferida, ofereceu `self` e `ally`. Nas duas situações, `skip` gerou “Escolha indisponível”. Agnes recuperou de 3 para 5. Whitton recuperou o único dano que tinha e manteve 1 horror. Ver `server/encounters.js:265–269,761–770`. Os saves usam `hp 2 0 a` e chamam a seleção de cura sem ativar a recusa, como no lote 14 (Global PT 29542–29544, 24566–24591 e EN 36259–36261, 31283–31308).
- **Compra e atraso.** Em `976800.3`, a face PT diz “à venda” e a EN indica a vitrine. O plano traz `entregar_carta` com `acao = comprar`, sem campo explícito de vitrine. O Web interpreta a compra como oferta de um único item comum (`server/programs.js:240,303–307`, `server/encounters.js:275–285,549–569`). Os saves usam `buy c 1 0`. Em `977400.3`, interpretei “Ao chegar” como parte da narrativa. A decisão mecânica explícita é aceitar o atraso para receber o item. Ambos os saves também oferecem esse custo após permanecer, sem exigir `cm = 1`.

### Destinos e validação

- **Regras e mapas.** O movimento concedido pela carta permite ficar, mover 1 espaço adjacente ou ir diretamente a outra plataforma ativa, gratuitamente. A tarifa de $1 para acrescentar uma troca de rota a um movimento voluntário, examinada no lote 13, tem outra condição de uso. Ver `private/rules.json`, Sob Ondas Tenebrosas p. 4 e [Under Dark Waves, FFG, p. 4](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=4).
- **Cinco origens reais.** Testei Zona Norte e Kingsport em `ithaquas_children`, Distrito Comercial e Kingsport em `the_pale_lantern` e Cidade Alta em `dreams_of_rlyeh`. Conferi as listas completas para os oito IDs e o saldo antes e depois de cada movimento. Em Cidade Alta, única plataforma no mapa, só apareceram permanecer e ir à Vedra Botica de Magia. O servidor sinalizou as tentativas de ir a estrada rural ou terminal de balsas fora das opções.
- **Nomes para integração.** Ao chamar `abrirEncontro` diretamente, os 40 pares de ID e origem com o nome completo do mapa retornaram “Espaço incorreto”. O rótulo comum `Plataforma de Trem` selecionou a seção 3. O Web já converte pelo campo `travelMeta.title` e abriu as 40 combinações normalmente. Para consumidores diretos do cérebro, ver `server/encounters_engine.js:20–29,84–92` e `server/encounters.js:75–79`.
- **Fontes.** Conferi visualmente os oito trechos em PT e EN, em `private/biblioteca/faces` e no cache TTS. Consultei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela registra a conversão dos IDs pelo Global EN 782–789, os prefixos das imagens e a linha comum de `encdat`. Os comandos coincidem nos oito trechos, descontados os textos localizados.
- **Base e testes.** Conferi `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar com `parse_section` reproduziu as aberturas e desfechos de `encontros.json`. As oito seções coincidiram com `encounter_sections.data` em SQLite somente leitura. Comparei `abrirEncontro`, `resolverEncontro`, `resolverEncontroCanonico` e partidas via `lobby`, `apply` e `view`. Três rodadas finais consecutivas no Node 26.14.0 produziram os mesmos resultados. Por rodada, 16 planos canônicos e 214 resoluções completas em memória, incluindo as falhas reproduzidas. Verifiquei o TTS por leitura dos saves. Navegador e suíte completa ficaram fora deste lote.
- **Próximo lote sugerido.** Revisar os oito encontros de Estrada Rural, de `976700.1` a `977400.1`, começando pelo movimento seguido da decisão de atraso em `977300.1` e pelos efeitos independentes do resultado em `977400.1`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 16 · Estrada Rural

**Oito encontros revisados. Uma divergência de regra reproduzida no Web, em `977300.1`.** Ao recusar o atraso, o monstro aparece na estrada de origem em todos os casos testados. A carta deixa o destino a cargo do monstro. A base, o cérebro e os comandos dos dois saves preservam essa distinção. Nenhuma correção aplicada. Apenas este registro foi acrescentado.

### Cartas e resultados

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 977300.1 · 61851 | **Nº 4.** Primeiro decidir o movimento. Mesmo permanecendo, pode ficar atrasado para ficar Abençoado. O Web aplicou ambos os efeitos ao aceitar. Ao recusar, comprou o monstro correto do fundo, mas forçou a origem. Detalhes abaixo. | `B4AFE0C9 → 11F71DA1` · 617 |
| 977400.1 · 61850 | **Nº 3.** Gastar $1 evita 1 dano. O movimento opcional veio depois, tanto pagando quanto recusando com dinheiro ou sem ele. Com saldo zero e Whitton Greene, a alocação ocorreu antes da escolha do destino. A aliada recebeu 1 dano e Agnes manteve os 3 de vida. | `9B205C64 → 11F71DA1` · 618 |
| 976700.1 · 61854 | **Nº 7.** Receber uma curiosidade antes de testar Determinação. A Página Secreta permaneceu na mão nos dois resultados. Só o sucesso permitiu viajar. A falha deixou Agnes Maculada. | `7782C249 → 11F71DA1` · 611 |
| 976800.1 · 61848 | **Nº 1.** Testar Observação. Apenas o sucesso ofereceu movimento. A falha encerrou o encontro na origem. | `A254FEDC → 11F71DA1` · 612 |
| 976900.1 · 61849 | **Nº 2.** Testar Força. O sucesso ofereceu movimento. Na falha, Agnes ficou na origem e a sanidade caiu de 6 para 5. | `127FD944 → 11F71DA1` · 613 |
| 977000.1 · 61853 | **Nº 6.** Gastar 1 espólio deu 1 item comum (Analgésicos) antes do movimento opcional. A recusa preservou o espólio. Sem pagar, inclusive com saldo zero, o encontro terminou sem item ou viagem. | `5ED07A17 → 11F71DA1` · 614 |
| 977100.1 · 61855 | **Nº 8.** Movimento opcional antes de testar Observação. O teste também ocorreu ao permanecer, como nas faces e nos saves. Sucesso deu 1 espólio e falha aplicou Maculado. | `870BF0F4 → 11F71DA1` · 615 |
| 977200.1 · 61852 | **Nº 5.** Testar Conhecimento. No sucesso, o espólio já estava creditado ao escolher o destino e foi mantido ao ficar. A falha encerrou sem recompensa nem movimento. | `AFFC2A7D → 11F71DA1` · 616 |

### 977300.1 · Surgimento após recusar o atraso

- **Evidência impressa.** A face PT diz “Se não, faz aparecer um monstro”. A EN também omite destino. A grafia “ABEÇOADO” na PT corresponde a “BLESSED” na EN e já está tratada em `tools/encontros_overrides.py:13,369–379`. Pelo Guia PT 467.5–6 e pelo [Rules Reference da FFG, p. 16, 453.5–6](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=16), vale a instrução de aparecimento do monstro do fundo, salvo indicação específica do efeito.
- **Saves e cérebro.** Em `encdat:617`, a recusa usa `mo map 0`. Só `esp` força o espaço do investigador. O fluxo comum consulta a instrução de aparecimento (Global PT 29712–29713, 30204, 27054–27059 e EN 36429–36430, 36921, 33771–33776). O desfecho `se_recusar` também pede um monstro sem destino fixo.
- **Reprodução.** Em `tyrants_of_ruin`, Agnes como única investigadora e líder, partindo de Estrada Rural (Zona Sul). Comparei ficar, ir à Zona Norte e ir a Innsmouth, em cada caso livre para recusar ou já atrasada, quando só restava recusar. Para cada combinação, comparei com a compra normal do mesmo monstro do fundo, com Agnes na posição final e o mesmo espaço instável.
- **Capanga Híbrido 954900** (verso PT `00DAD8F0`). A compra normal respeitou o espaço instável único, fora das estradas. As seis resoluções do encontro colocaram o monstro na Zona Sul. Quando Agnes ficou, houve ainda engajamento indevido.
- **Espreitador do Rio 955800** (verso PT `ED43871E`). A rua mais próxima da líder era a própria estrada ocupada. A compra normal engajou Agnes nas seis combinações. No encontro, o monstro ficou para trás nas quatro viagens. Os dois casos em que Agnes permaneceu coincidiram com a regra porque a origem ainda era o destino correto.
- **Causa localizada.** `server/programs.js:217` produz um surgimento genérico. `server/encounters.js:345–347` delega a `server/headlines.js:63–64,160–163`, que usa `e.dest || spot` com o espaço inicial da história. Com esse destino definido, `server/engine.js:342–348` pula a seleção normal de aparecimento. Trocar a origem pelo espaço atual da investigadora ainda erraria o caso do Capanga.

### Alcance e validação

- **Movimento.** Conferi os adjacentes e as outras estradas ativas, com opção de permanecer e sem tarifa adicional, conforme [Under Dark Waves, FFG, p. 4](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=4), Global PT 29634–29645 e EN 36351–36362. Em `977400.1`, `d = mvt 1` é o passo final após ambas as alternativas (PT 29759–29767, EN 36476–36484). O cérebro preserva `sempre_depois`. Em `977100.1`, o teste independe de ter viajado.
- **Mapas.** 11 origens em `tyrants_of_ruin` (3), `the_pale_lantern` (3), `ithaquas_children` (4) e `dreams_of_rlyeh` (1). Na estrada única da Universidade, só permanecer e ir à Biblioteca Orne. Como no lote 15, os 88 pares de carta e nome completo da origem deram “Espaço incorreto” ao chamar `abrirEncontro` diretamente. O Web usa o rótulo comum `Estrada Rural` e abriu a seção 1 nos 88 casos (`server/encounters_engine.js:20–29,84–92` e `server/encounters.js:75–79`).
- **Fontes.** Inspeção visual das oito faces PT em `private/biblioteca/faces` e das oito seções EN no cache do TTS. Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela usa a conversão do Global EN 782–789, os prefixos das imagens e as linhas de `encdat`. Os comandos coincidem nos dois idiomas. Conferência do Lua por leitura.
- **Base.** Os oito textos conferem entre `revisoes.json`, `biblioteca.json` e `sides`, com `sections.body` igual a `texto_integral`. O reprocessamento com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As seções coincidem com `encounter_sections.data` no SQLite aberto somente para leitura.
- **Testes focados em memória.** Três execuções consecutivas no Node 26.14.0 deram resultados idênticos. Por execução, 16 planos de resolução, 121 listas de destinos (440 deslocamentos e 121 permanências), 690 encontros concluídos e 12 compras de controle. Os 12 casos de surgimento integram os 690 encontros. Dez divergiram dos controles. Verifiquei também o retorno das cartas ao fundo do baralho. Sem navegador ou suíte completa neste lote.
- **Próximo lote sugerido.** Terminal de Balsas, começando pelas curas em `976800.2` e `976900.2`, depois `977200.2`, `977300.2` e `977400.2`. Aproveitar os registros anteriores de `976700.2`, `977000.2` e `977100.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 17 · Terminal de Balsas

**Oito encontros revisados. Quatro com divergências de regra reproduzidas no Web.** A nova ocorrência está em `976800.2`, que obriga a escolher um alvo para uma cura facultativa. Os problemas de `976700.2`, `977000.2` e `977100.2` já constavam dos lotes 06 e 07. Duas diferenças adicionais nas rotinas de itens dos saves estão separadas abaixo. Somente este registro foi acrescentado. Nenhuma correção aplicada.

### Cartas e resultados

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 976800.2 · 61848 | **Nº 1 · Falta a recusa da cura.** Depois da decisão de movimento, pagar $1 ou testar Influência. Pagar ou passar permitiu recuperar 2 de sanidade, mas obrigou a indicar Agnes ou um aliado. A falha encerrou sem cura nem cobrança. Sem dinheiro, o Web ofereceu o teste. | `A254FEDC → 11F71DA1` · 612 |
| 976900.2 · 61849 | **Nº 2 · Conforme.** Depois da decisão de movimento, pode gastar $1 para recuperar 2 de vida em si ou em um aliado. A recusa conservou dinheiro e ferimentos. Sem saldo, só foi possível recusar. O pagamento curou um único alvo. | `127FD944 → 11F71DA1` · 613 |
| 977200.2 · 61852 | **Nº 5 · Conforme no Web.** Após a decisão de movimento, pode comprar 1 item comum da vitrine. A Lupa custou $1 e a vitrine voltou a cinco cartas. O servidor rejeitou dois itens, um item sem o traço comum e uma compra sem saldo. | `AFFC2A7D → 11F71DA1` · 616 |
| 977300.2 · 61851 | **Nº 4 · Conforme no Web.** Após a decisão de movimento, gastar 1 espólio permite receber 1 curiosidade. Testei Pergaminho Místico da vitrine e Página Secreta do baralho, sem cobrança em dinheiro. Recusar preservou o espólio. Sem ele, o pagamento ficou indisponível. | `B4AFE0C9 → 11F71DA1` · 617 |
| 977400.2 · 61850 | **Nº 3 · Conforme.** Testar Observação antes da viagem. No sucesso, os $2 já estavam creditados ao escolher o destino e permanecer conservou o dinheiro. Falha encerrou sem recompensa nem movimento. | `9B205C64 → 11F71DA1` · 618 |
| 976700.2 · 61854 | **Nº 7 · Reconfirmação do lote 06.** Depois da decisão de movimento, gastar 1 concentração para recuperar 2 de sanidade. O Web permite recusar o custo, mas ao pagar remove a última ficha sem perguntar qual gastar. Inverter Força e Determinação inverteu a perda. Sem fichas, o pagamento ficou bloqueado. | `7782C249 → 11F71DA1` · 611 |
| 977000.2 · 61853 | **Nº 6 · Reconfirmação do lote 07.** O teste de Conhecimento antecede a viagem opcional em ambos os resultados. O sucesso deu 1 feitiço e encerrou sem movimento. A falha aplicou Maculado e ofereceu a viagem. | `5ED07A17 → 11F71DA1` · 614 |
| 977100.2 · 61855 | **Nº 8 · Reconfirmação dos lotes 06 e 07.** Após sucesso em Determinação, a carta permite concentrar-se em duas proficiências. O Web exigiu as duas escolhas e encerrou sem oferecer a viagem. A falha causou 1 horror e ofereceu a viagem. | `870BF0F4 → 11F71DA1` · 615 |

### Evidências das decisões e dos efeitos

- **Onde está a opção de recusar.** Em `976800.2`, as faces dizem “pode recuperar” e “may recover” após pagar ou passar. Com Agnes e Arthur Johnson (565710) feridos, o servidor ofereceu apenas `self` e `ally`. Sem aliado, apenas `self`. Tentar `skip` nessa etapa devolveu “Escolha indisponível” nas 80 verificações por execução. A divergência é a recusa da cura, independentemente da interpretação da escolha anterior entre passagem e teste. Em `976900.2`, o texto torna opcional o gasto de $1. A recusa vem antes da cobrança. As duas cartas permitem decidir o movimento primeiro, inclusive permanecer. Nenhuma exige deslocamento efetivo para prosseguir.
- **Valor, alvo e origem da perda de informação.** Agnes passou de 3 a 5 de sanidade ou vida. Em Arthur, a cura removeu 2 ou apenas 1 marcador conforme o que havia, preservando o outro tipo de ferimento. Em `976800.2`, `sucesso` e `se_pagar` guardam valor e alvo sem sinalizar a opção de recusar. A perda aparece em `tools/encontros_parser.py:360–369`, no plano `curar_vida_sanidade` e no Web em `server/programs.js:196` e `server/encounters.js:143–148,265–269,610–611,761–770`. Os saves usam `hp 0 2 a` nos dois caminhos e chamam a seleção de alvo sem habilitar a recusa (Global PT 29542–29544, 24566–24591 e EN 36259–36261, 31283–31308).
- **Concentração.** Em `976700.2`, `server/encounters.js:628–629` usa `pop()`. Os saves usam `fo- 1` com seleção da ficha (Global PT 29695–29699 e EN 36412–36416). Em `977100.2`, faltou a indicação de escolha facultativa em `concentrar`. O Web gerou dois passos obrigatórios (`server/programs.js:211–214`, `server/encounters.js:149–153`). Os saves também usam `fo 2 * 0` sem ligar a opção de recusa (PT 29688–29690, 24280 e EN 36405–36407, 30997).
- **Viagem após o teste.** As faces de `977000.2` e `977100.2` retomam a narrativa depois dos resultados. Em ambos os saves, `d = mvt 1` executa no final, após sucesso ou falha (Global PT 29759–29762 e EN 36476–36479). Em `encontros.json` e no SQLite, o movimento aparece somente em `falha`. O plano canônico e o Web reproduzem a restrição. Em `977400.2`, o movimento pertence de fato ao sucesso, junto com os $2.

### Diferenças nos saves que não indicam erro no Web

- **977200.2 · Sem compra.** A face EN explicita a vitrine. A operação canônica indica comprar item comum sem campo explícito de vitrine. O Web aceitou descartar zero, uma ou duas cartas ao não comprar, inclusive sem saldo, repôs a vitrine e rejeitou três descartes ou descarte junto com compra. É o procedimento da [FFG, Rules Reference, p. 8, 411.4](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=8). No Lua, a rotina `buy c 1 0` termina sem oferecer essa renovação quando a quantidade comprada é zero (Global PT 29296–29322 e EN 36013–36039).
- **977300.2 · Origem da curiosidade.** O Web permite escolher entre vitrine e baralho. Na busca, Analgésicos estava acima de Página Secreta e foi para o fundo. A carta com o traço correto foi para a mão. Esse fluxo segue a [FFG, Rules Reference, p. 15, 446.6](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=15). Nos saves, `it u 1` encaminha a busca ao baralho e sorteia entre as cartas compatíveis. Nessa rotina não encontrei escolha de vitrine nem a passagem das cartas anteriores ao fundo (Global PT 29257–29269, 24756–24762, 24714–24752 e EN 35974–35986, 31473–31479, 31431–31469). No Web, ver `server/encounters.js:270–285,549–569,771–781`.

### Alcance e validação

- **Mapas e movimento.** Cinco terminais em `tyrants_of_ruin` (Zona Leste e Costa de Innsmouth), `ithaquas_children` (Innsmouth e Zona Leste) e `dreams_of_rlyeh` (Zona Sul). Conferi as listas completas, o saldo e a rejeição de uma estrada rural fora das opções. No terminal único da Zona Sul só apareceram permanecer e ir à Sociedade Histórica. A viagem para outro terminal ativo foi direta e gratuita, conforme [Under Dark Waves, FFG, p. 4](https://images-cdn.fantasyflightgames.com/filer_public/9f/4a/9f4a410b-ec01-45c7-9b29-d33eb24b5d24/ahb05_rules_booklet_v22_good.pdf#page=4) e Global PT 29634–29645 e EN 36351–36362. Os 40 pares de ID e nome completo deram “Espaço incorreto” ao chamar `abrirEncontro` diretamente. O Web abriu a seção 2 em todos, usando o rótulo comum `Terminal de Balsas`, como nos lotes 15 e 16.
- **Fontes.** Conferi visualmente as oito seções PT em `private/biblioteca/faces` e as oito EN no cache TTS. Consultei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela traz a conversão de IDs do Global EN 782–789, os prefixos das imagens e a linha de `encdat`. Os comandos coincidem entre os idiomas. Verificação do TTS por leitura dos saves.
- **Base e cérebro.** Os oito textos coincidem entre `revisoes.json`, `biblioteca.json` e `sides`. `sections.body` coincide com `texto_integral`. `parse_section` reproduziu aberturas e desfechos de `encontros.json`. As seções coincidem com `encounter_sections.data` no SQLite aberto somente para leitura. Essa consistência também preserva as interpretações incorretas descritas acima.
- **Testes focados em memória.** Três execuções finais consecutivas no Node 26.14.0 deram resultados idênticos. Por execução, 17 planos de resolução, 80 listas de destinos, 176 deslocamentos, 80 permanências e 623 encontros concluídos, incluindo os casos com falhas reproduzidas. Verifiquei o retorno de cada carta ao fundo do baralho em uma única cópia. Sem navegador ou suíte completa neste lote.
- **Próximo lote sugerido.** Curas opcionais em encontros de vizinhança, começando por `52800.2`, `52900.2`, `53100.2` e `53600.2`. Distinguir o custo facultativo da cura facultativa e verificar se recusar a cura preserva as pistas e os demais efeitos.

## 28/12/2026 · Revisão da base e do cérebro · Lote 18 · Curas opcionais em Sonhos de R’lyeh

**Nove trechos de sete cartas na Zona Sul e na Cidade Alta.** Nos oito trechos em que as faces permitem dispensar a cura, o Web exigiu um alvo e rejeitou a recusa. São sete ocorrências novas e uma reconfirmação de `53000.3` (lote 01). Em `53500.2`, usado como controle, a escolha impressa é gastar ou não $1. O Web respeitou essa escolha. Nenhuma correção aplicada. Só este registro foi acrescentado.

### Evidência por trecho

A numeração impressa vai de 24/32 a 32/32 neste recorte. As quatro primeiras linhas são os casos prioritários.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 52800.2 · 52800 | **24/32 · Pensão da Ma.** A pista veio antes da oferta de gastar $1. Recusar ou estar sem dinheiro preservou a pista. Depois de pagar, a carta ainda permite recusar a cura de 2 de vida. O Web exigiu um alvo. | `6C04C672 → C78AFC5C` · 214 |
| 52900.2 · 52900 | **25/32 · Pensão da Ma.** Cura facultativa de 2 de vida antes de testar Observação. O Web só liberou o teste depois da seleção do alvo. O sucesso deu 1 pista. A falha manteve a cura e devolveu o evento à vizinhança. | `2148E15B → 073AA58D` · 215 |
| 53100.2 · 53100 | **27/32 · Pensão da Ma.** Ao pagar $1, Agnes já tinha a pista quando a tela pediu o alvo da cura de 1 de vida. A cura deveria poder ser recusada separadamente. Sem pagar, não houve pista nem cura. | `CF3C7E83 → 2F2A3285` · 217 |
| 53600.2 · 53600 | **32/32 · Hospital de Sta. Maria.** Aceitar o atraso deu 1 pista antes da cura facultativa de 2 de vida. O Web obrigou a escolher alvo. Recusar o atraso ou já estar atrasada impediu a cobrança e as duas recompensas. | `9F24D9A4 → F402883F` · 222 |
| 53400.2 · 53400 | **30/32 · Hospital de Sta. Maria.** Cura facultativa de 3 de vida antes de Observação. O teste só foi liberado após indicar um alvo. Sucesso deu 1 pista. Falha aplicou Maculado e manteve a cura. | `72A1930C → 9F69B606` · 220 |
| 52900.3 · 52900 | **25/32 · Igreja Sul.** Cura facultativa de 2 de sanidade antes da oferta de doar $1. Mesmo sem dinheiro, o Web exigiu o alvo da cura. Só pagar a doação rendeu a pista. | `2148E15B → 073AA58D` · 215 |
| 53100.3 · 53100 | **27/32 · Igreja Sul.** Cura facultativa de 2 de sanidade antes de Observação. O Web exigiu alvo para liberar o teste. Só o sucesso rendeu a pista. | `CF3C7E83 → 2F2A3285` · 217 |
| 53000.3 · 53000 | **26/32 · Igreja Sul · Lote 01.** A pista inicial foi mantida mesmo ao recusar o gasto de $1. Depois do pagamento, faltou a segunda escolha, dispensar a cura de 2 de sanidade. Esta linha trata apenas da Igreja Sul. | `87762FA3 → 6530DF1D` · 216 |
| 53500.2 · 53500 | **31/32 · Hospital de Sta. Maria · Controle.** A pista veio antes da oferta de gastar $1 para recuperar 2 de vida. A recusa do custo preservou a pista. As faces não oferecem outra decisão de recusar depois de pagar. | `D7974720 → 68D344DC` · 221 |

### Onde a escolha se perde

- **Faces e base.** Nos oito casos, “pode recuperar” e “may recover” qualificam a cura. A comparação mais direta é entre `52800.2` e `53500.2`. Na primeira, pagar e recuperar são escolhas separadas. Na segunda, pode-se gastar para recuperar. Os textos preservam a diferença. A representação das duas, porém, é idêntica nas operações de pista, custo e cura. `tools/encontros_parser.py:360–369` grava vida, sanidade e alvo em `recuperar`, sem a opção de recusar.
- **Cérebro e Web.** Em `52900.2`, `53400.2`, `52900.3` e `53100.3`, a cura está nos passos iniciais de `abrirEncontro`. Nas demais está em `se_pagar` e chega ao plano como `curar_vida_sanidade`. Em ambos os grupos, `server/programs.js:17,196` produz a etapa de cura. `server/encounters.js:265–269,611,761–770` oferece `self` e os aliados com o ferimento pertinente. Enviar `skip` gerou “Escolha indisponível”. O cliente monta os botões a partir dessas opções em `client/app.js:289`.
- **Consequência.** Com os dois alvos feridos, não foi possível continuar sem curar alguém. Se só Agnes estava disponível, a única opção era escolhê-la, inclusive com vida e sanidade no máximo. Nesse último caso a confirmação não alterou os valores. O servidor rejeitou a recusa antes de concluir a etapa, portanto não foi possível validar uma continuação automática após dispensar a cura. As verificações de etapas posteriores usaram um alvo permitido.
- **Saves.** As instruções `hp` coincidem nos dois idiomas. O destino `a` abre a seleção de cura sem habilitar a recusa. Com um único alvo ferido, o Lua seleciona automaticamente. Sem feridos, segue adiante. Com vários alvos, exige escolha. Ver Global PT 29542–29544, 24566–24591, 23148–23156 e EN 36259–36261, 31283–31308, 29865–29873. A recusa de custo é separada, em PT 29826–29828 e EN 36543–36545. Essa verificação foi por leitura do Lua.

### Fontes e testes

- **Originais.** Conferi as sete faces PT em `private/biblioteca/faces` e as sete EN no cache TTS, vinculadas por CardID e GUID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela registra os prefixos das imagens e a linha comum de `encdat`. Os comandos dos nove trechos coincidem entre os dois saves.
- **Integridade.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As nove seções coincidem com `encounter_sections.data` no SQLite em modo somente leitura.
- **Partidas em memória.** Usei `dreams_of_rlyeh`, com Agnes e, nos casos com aliado, Arthur Johnson (565710). Variei vida e sanidade de Agnes entre 3, 5 e 6 e os ferimentos do aliado entre 1 e 2. Conferi os limites, o alvo único, a preservação do outro tipo de ferimento, o custo, o atraso, a pista local e os dois resultados dos testes. Em `53400.2`, Agnes pôde recuperar os 3 de vida e Arthur removeu no máximo os marcadores que possuía.
- **Resultados por execução.** Três execuções finais idênticas no Node 26.14.0. Cada uma comparou 18 planos e concluiu 166 encontros. Nas seis configurações de cada um dos oito trechos facultativos, as 48 tentativas de recusar a cura foram rejeitadas. As recusas de custo funcionaram. Em 111 conclusões com pista, o evento foi ao topo do descarte. Nas 55 sem pista, o evento foi misturado às duas primeiras cartas da vizinhança, sem duplicação. A destinação seguiu a [FFG, Rules Reference, p. 12, 430.7 e 430.10](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=12). Ver `server/encounters.js:302–308,530–535` e `server/engine.js:189,422–430,457`. Testes focados no servidor, sem navegador ou suíte completa.
- **Próximo lote sugerido.** Curas facultativas nas demais vizinhanças de Sonhos de R’lyeh. Priorizar `990815.2`, `990905.2`, `990907.2` e `991009.2`. Aproveitar o achado de `991008.2` do lote 05 sobre o alvo aliado e a recusa.

## 28/12/2026 · Revisão da base e do cérebro · Lote 19 · Curas opcionais em Kingsport e Innsmouth

**Sete encontros de Sonhos de R’lyeh.** Nos quatro casos prioritários o servidor exige um alvo para uma cura que as faces permitem recusar. Em `991008.2`, além da recusa ausente, o aliado ferido continua excluído, como no lote 05. Em `990700.1` e `991010.2`, a escolha é pagar pela cura. O Web respeitou essa decisão. Apenas este registro foi acrescentado, sem correções.

### Evidências por carta

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 990815.2 · 66715 | **16/32 · O Corda e Âncora.** Testar Observação. O sucesso deu 1 pista antes de pedir o alvo da cura de 2 de sanidade. A pista já constava na ficha, mas o Web rejeitou dispensar a cura. A falha encerrou sem os dois benefícios. | `F2205A90 → 5169CFBD` · 679 |
| 990905.2 · 66705 | **6/32 · Hospedaria Gilman.** A cura facultativa de 2 de sanidade precede o teste de Influência. Foi preciso indicar alvo para liberar o teste. Sucesso deu 1 pista. Falha aplicou Maculado e manteve a cura. | `F2205A90 → 5169CFBD` · 681 |
| 990907.2 · 66707 | **8/32 · Hospedaria Gilman.** Sucesso em Observação dá 1 pista e depois permite recuperar 2 de sanidade. A ordem foi preservada, mas faltou a recusa da cura. Falha encerrou sem pista nem cura. | `F2205A90 → 5169CFBD` · 683 |
| 991009.2 · 66709 | **10/32 · Primeira Mercearia Nacional.** Cura facultativa de 2 de vida antes de Observação. O Web só liberou o teste depois da escolha de alvo. Sucesso deu 1 pista. Falha aplicou Maculado sem desfazer a cura. | `F2205A90 → 5169CFBD` · 685 |
| 991008.2 · 66708 | **9/32 · Primeira Mercearia Nacional · Lote 05.** Pagar $1 deu 1 pista. A etapa seguinte só aceitou Agnes para recuperar 2 de vida. Rejeitou tanto recusar a cura quanto escolher Arthur Johnson ferido. Sem pagamento, não houve pista nem cura. | `F2205A90 → 5169CFBD` · 684 |
| 990700.1 · 66700 | **1/32 · Hospital Congregacional · Controle.** A pista veio antes da oferta de gastar $1 para recuperar 2 de vida em si ou em um aliado. Recusar ou estar sem dinheiro preservou a pista. | `F2205A90 → 5169CFBD` · 672 |
| 991010.2 · 66710 | **11/32 · Primeira Mercearia Nacional · Controle.** A pista independe do pagamento de $1. Pagar permitiu curar 2 de vida em um único alvo. Recusar manteve dinheiro, ferimentos e pista. | `F2205A90 → 5169CFBD` · 686 |

### Interpretação e localização das divergências

- **Recusa da cura.** As cinco primeiras faces dizem “pode recuperar” e “may recover”. Em `990905.2` e `991009.2`, a cura está em `passos_iniciais`. Em `990815.2` e `990907.2`, vem no sucesso. Em `991008.2`, vem após o custo e a pista. Nenhum dos cinco registros de `recuperar` conserva a opção de recusa. Os dois controles permitem decidir se vale a pena pagar pela cura, sem uma segunda permissão impressa.
- **Alvo em 991008.2.** A face PT traz “uma aliado”. A face EN e o comando `hp 2 0 a` nos dois saves confirmam o aliado como alvo. O reconhecimento literal de “um aliado” em `tools/encontros_parser.py:360–369` faz esse trecho cair em `proprio`. O plano canônico mantém o alvo restrito. Com Arthur ferido, o servidor recusou sua seleção nas oito verificações por execução, inclusive com Agnes já no máximo de vida.
- **Web.** `server/programs.js:17,196` converte a cura em `heal`. `server/encounters.js:265–269,611,761–770` oferece `self` e, quando permitido, aliados com ferimentos do tipo pertinente. Em cada uma das 70 tentativas de recusar uma cura facultativa por execução, enviar `skip` resultou em “Escolha indisponível”. Mesmo sem ninguém ferido, foi necessário confirmar Agnes, sem alterar o valor máximo. Como a recusa foi bloqueada, as etapas posteriores foram verificadas escolhendo um alvo aceito.
- **TTS.** A rotina de cura não ativa a opção de passar. O Lua segue adiante sem feridos, seleciona automaticamente quando há um único alvo elegível e exige escolha quando há vários. A recusa de custo é tratada à parte. Ver Global PT 23148–23156, 24566–24591, 29542–29544, 29761–29767, 29826–29828 e EN 29865–29873, 31283–31308, 36259–36261, 36478–36484, 36543–36545. Conferência por leitura dos saves.

### Fontes e testes

- **Originais.** Conferi visualmente as sete seções PT em `private/biblioteca/faces` e EN no cache TTS, confrontando `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN 767–775 mapeia seis IDs. Para `990700.1`, usei também o GUID `5e75aa` da linha 1365, pois o CardID EN 66700 se repete em outro objeto. A tabela traz os prefixos das imagens e as linhas de `encdat`. Os comandos coincidem nos dois idiomas.
- **Base e cérebro.** Os sete textos conferem entre `revisoes.json`, `biblioteca.json` e `sides`. `sections.body` coincide com `texto_integral`. Reprocessar com `parse_section` reproduziu aberturas e desfechos de `encontros.json`. As seções coincidem com `encounter_sections.data` no SQLite em modo somente leitura.
- **Preparação.** Em partidas em memória de `dreams_of_rlyeh`, acionei a virada de #107 com quatro perdições, escolhendo #117 e #119 para Innsmouth e #118 e #120 para Kingsport. Cada ramo incorporou os oito eventos reservados da cidade. Usei a ação de gerar pista, confirmei a inclusão do evento entre as três primeiras cartas locais e coloquei a carta examinada no topo. Para isolar o encontro, controlei as rolagens e simulei a evasão dos monstros no espaço. Em #118, um monstro enorme em O Corda e Âncora havia bloqueado a preparação por engajamento. Ver `server/scenario.js:176–181,239–249,3010–3018`, `server/monsters.js:122–124` e `server/engine.js:221–226`.
- **Resultados.** Três execuções finais consecutivas no Node 26.14.0 deram resultados idênticos. Por execução, 14 planos e 266 encontros concluídos, sendo 96 em cada ramo de Innsmouth e 37 em cada ramo de Kingsport. Testei Agnes com e sem Arthur Johnson (565710), limites de vida e sanidade, dano e horror isolados ou combinados, pagamento e saldo zero. As 44 falhas que exigiam Maculado entregaram a condição. Em 178 resoluções com pista, o evento foi ao topo do descarte. Nas 88 sem pista, o evento voltou ao topo do baralho local misturado às duas primeiras cartas, sem duplicação, conforme a [FFG, Rules Reference, p. 12, 430.7 e 430.10](https://images-cdn.fantasyflightgames.com/filer_public/70/15/70156879-aefe-441e-94a0-1a816872058d/ahb01_rules-reference-compressed.pdf#page=12). Testes focados no servidor, sem navegador ou suíte completa.
- **Próximo lote sugerido.** Revisar as curas facultativas de Filhos de Ithaqua, começando por `53800.1`, `53900.1`, `54200.3` e `54300.1`. Verificar se recusar a cura mantém as demais escolhas e recompensas.

## 28/12/2026 · Revisão da base e do cérebro · Lote 20 · Curas opcionais de Filhos de Ithaqua

**16 trechos de 13 cartas de evento.** Nas dez seções em que o texto permite dispensar a cura, o Web exigiu escolher um alvo. Em oito delas a cura precede um teste ou outra decisão. Em duas, o jogo aceita recusar o custo, mas obriga a escolher o alvo depois de pagar. Nos seis controles, a escolha impressa é gastar ou não $1. Nenhuma correção aplicada. Só este registro foi acrescentado.

### Dez curas com recusa ausente

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 53800.1 · 53800 | **5/24 · Manicômio de Arkham.** A cura de 2 de sanidade é opcional. O teste de Observação só foi liberado após escolher o alvo. Sucesso deu 1 pista. Falha preservou a cura sem conceder pista. | `ABF354CF → 57120285` · 223 |
| 53900.1 · 53900 | **6/24 · Manicômio de Arkham.** Mesma cura facultativa de 2 de sanidade antes de Observação. O Web exigiu alvo. Sucesso deu 1 pista. Falha aplicou Maculado e manteve a cura. | `42B567F2 → 4D893DF2` · 224 |
| 54200.3 · 54200 | **8/24 · Lanchonete da Velma.** A refeição permite recuperar 2 de vida sem pagar. O Web não cobrou, mas exigiu alvo para liberar Observação. Só o sucesso deu 1 pista. | `CE343391 → FE83A67D` · 227 |
| 54300.1 · 54300 | **9/24 · Bar do Hibb.** O Web exigiu alvo para a cura facultativa de 2 de sanidade antes de Observação. Sucesso deu 1 pista. Falha aplicou Maculado sem desfazer a cura. | `6E47ACFD → 2F3DC510` · 228 |
| 55100.3 · 55100 | **22/24 · Igreja Sul.** A cura de 2 de sanidade pode ser dispensada antes de Observação. O servidor bloqueou a recusa. O teste deu 1 pista somente no sucesso. | `A2717378 → DCDD995F` · 236 |
| 55300.2 · 55300 | **24/24 · Pensão da Ma.** Pode recuperar 2 de vida e depois decidir se fica atrasado por 1 pista. Só a segunda recusa funcionou. Recusar o atraso ou já estar atrasada manteve a cura sem dar pista. | `5D3E02EC → AC74D234` · 238 |
| 990500.1 · 53700 | **1/24 · Hospital Congregacional.** A pista veio antes de decidir se gastaria $1. Recusar o pagamento preservou a pista. Pagar deveria permitir outra escolha, dispensar a cura de 2 de vida. O servidor exigiu alvo. | `5D661F86 → F5D75661` · 664 |
| 990503.1 · 53703 | **4/24 · Hospital Congregacional.** A cura gratuita de 2 de vida é opcional e antecede a oferta de contribuir com $1. O servidor exigiu alvo mesmo sem dinheiro. Apenas contribuir deu 1 pista. | `5D661F86 → F5D75661` · 667 |
| 990605.2 · 53705 | **12/24 · Hospedaria Gilman.** A pista veio antes da oferta de gastar 1 espólio. Após gastar, o Web obrigou a escolher alvo para a cura facultativa de 2 de sanidade. Recusar o custo ou não ter espólio preservou a pista. | `5D661F86 → F5D75661` · 669 |
| 990606.2 · 53706 | **13/24 · Hospedaria Gilman.** O Web exigiu alvo para a cura facultativa de 2 de sanidade antes de Observação. Só o sucesso deu pista. A abreviação “vc” impressa na PT não alterou o teste. | `5D661F86 → F5D75661` · 670 |

### Seis controles com pagamento facultativo

As faces oferecem a escolha de pagar pela recuperação, sem indicar uma segunda escolha de dispensá-la depois da cobrança. A recusa de pagamento funcionou em todos os seis. O servidor também bloqueou a tentativa de pagar com saldo zero.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 54000.1 · 54000 | **7/24 · Manicômio de Arkham.** Pagar $1 levou à cura de 2 de sanidade e depois à pista. Sem pagar, nenhum dos dois benefícios. | `00585E9B → 88BBCC70` · 225 |
| 54100.1 · 54100 | **10/24 · Bar do Hibb.** Pista antes da decisão de gastar $1 por 2 de sanidade. A expressão sobre recuperar o clima festivo não produziu cura extra. | `23549424 → DAC27766` · 226 |
| 54200.1 · 54200 | **8/24 · Bar do Hibb.** Pagar $1 deu 1 pista antes da cura de 2 de sanidade. Sem pagar, nenhum dos benefícios. A ordem difere da de 54000.1. | `CE343391 → FE83A67D` · 227 |
| 54300.3 · 54300 | **9/24 · Lanchonete da Velma.** A pista foi mantida com ou sem pagamento. Gastar $1 permitiu recuperar 2 de vida. | `6E47ACFD → 2F3DC510` · 228 |
| 55200.2 · 55200 | **23/24 · Pensão da Ma.** Pista garantida antes da oferta de gastar $1 por 2 de vida. | `992D3139 → 9E72AA57` · 237 |
| 55200.3 · 55200 | **23/24 · Igreja Sul.** Pista garantida antes da doação de $1 por 3 de sanidade. Agnes passou de 3 a 6. Em Arthur a cura limitou-se ao horror presente. | `992D3139 → 9E72AA57` · 237 |

### Evidências da interpretação

- **Faces e base.** Nas dez seções, “pode recuperar” e “may recover” permitem abrir mão da cura. Em `990500.1` e `990605.2` isso vem depois de aceitar o custo. Nas outras oito, a cura está em `abertura.passos_iniciais`. Nos dois grupos, `tools/encontros_parser.py:360–369` conserva quantidade, atributo e alvo sem registrar a possibilidade de recusa. O resultado de `abrirEncontro` ou o desfecho de `resolverEncontro` e o plano canônico reproduzem essa perda.
- **Web.** `server/programs.js:17,196` cria a etapa de cura. `server/encounters.js:265–269,611,761–770` aceita `self` ou o aliado com o ferimento pertinente. A tentativa de `skip` devolveu “Escolha indisponível” em 70 de 70 verificações por execução, 56 antes da etapa seguinte e 14 após o pagamento. Mesmo com Agnes no máximo e sem aliado, foi preciso confirmar a própria investigadora. Nesse caso os valores permaneceram no máximo. A recusa bloqueada impediu verificar uma continuação automática sem curar. Para testar os efeitos seguintes, escolhi um alvo aceito.
- **Saves do TTS.** Nos dois idiomas, `hp` com alvo `a` chama a seleção sem habilitar a recusa. O Lua segue adiante quando ninguém precisa de cura, escolhe automaticamente um alvo único e exige escolha com vários alvos. Ver Global PT 23148–23156, 24566–24591, 29542–29544 e EN 29865–29873, 31283–31308, 36259–36261. A abertura, os resultados de teste e a recusa de custo são tratados separadamente em PT 29761–29767, 29826–29828 e EN 36478–36484, 36543–36545. Conferência do Lua por leitura.

### Fontes e validação

- **Originais.** Comparei visualmente as 16 seções em português e inglês nas faces de `private/biblioteca/faces` e no cache TTS. Conferi CardID e GUID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN 760–766 mapeia as quatro cartas de Kingsport e Innsmouth. As tabelas registram os prefixos das imagens e a linha comum de `encdat`. Os comandos dos 16 trechos coincidiram entre os saves.
- **Base e cérebro.** Conferi `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. O reprocessamento com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 16 seções coincidem com `encounter_sections.data` em SQLite somente leitura. Não encontrei outra operação de recuperação nas seções de evento atribuídas a Filhos de Ithaqua nessa base.
- **Partidas em memória.** Em `ithaquas_children`, preparei a carta no topo do baralho local, com a pista na vizinhança, e controlei os dados e o engajamento para isolar o encontro. Usei Agnes com e sem Arthur Johnson (565710), variando vida, sanidade, dano e horror. Verifiquei a seleção de um único alvo, os limites de cura, a preservação dos outros ferimentos, a falta de dinheiro ou espólio e o atraso prévio.
- **Resultados.** Três execuções finais consecutivas no Node 26.14.0 deram os mesmos resultados. Por execução, 32 planos, 112 etapas de cura examinadas e 330 encontros concluídos. As 22 falhas de `53900.1` e `54300.1` aplicaram Maculado. Com pista, 224 eventos foram ao topo do descarte. Sem pista, 106 voltaram às três primeiras posições do baralho local, sem duplicação. Conferi a destinação pelo Guia de Referência PT, p. 14, regras 450.7 e 450.10 em `private/rules.json`. Testes focados no servidor, sem navegador ou suíte completa.
- **Próximo lote sugerido.** Curas opcionais de A Lanterna Fria, começando por `55600.1`, `55700.1`, `55800.1` e `56200.2`. Separar a recusa da cura das escolhas de custo e verificar os efeitos posteriores.

## 28/12/2026 · Revisão da base e do cérebro · Lote 21 · Curas opcionais de A Lanterna Fria

**14 encontros revisados.** O Web exigiu um alvo nas 11 cartas em que as faces permitem recusar a cura. Em seis, a seleção bloqueou o teste ou a decisão de pagamento seguinte. Em cinco, faltou a opção de dispensar a cura depois de pagar. Os três controles permitem recusar o gasto e funcionaram como impresso. Só este registro foi acrescentado. Nenhuma correção aplicada.

### Onze encontros em que faltou a recusa

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 55600.1 · 55600 | **6/24 · Manicômio de Arkham.** A pista veio antes da oferta de gastar $1. Recusar o gasto preservou a pista. Ao pagar, o Web exigiu alvo para a cura facultativa de 3 de sanidade. Agnes passou de 3 a 6 quando escolhida. | `B0620222 → 8CE1C83D` · 240 |
| 55700.1 · 55700 | **7/24 · Manicômio de Arkham.** A cura facultativa de 2 de sanidade antecede Observação. O Web exigiu alvo para liberar o teste. Sucesso deu 1 pista. Falha causou 1 dano alocável, preservando a cura. | `7CEA6848 → 7757B46F` · 241 |
| 55800.1 · 55800 | **8/24 · Manicômio de Arkham.** Pode recuperar 2 de sanidade e depois decidir se gasta $1 por 1 pista. Só a segunda recusa funcionou. Mesmo sem dinheiro, foi preciso indicar quem se curava. Recusar o gasto preservou a cura. | `6E9653F0 → 993C994B` · 242 |
| 56200.2 · 56200 | **18/24 · Clube do Tique-Taque.** Pista antes do custo de $2. Pagando, deveria ser possível dispensar a recuperação de 2 de vida e 2 de sanidade. O Web exigiu alvo único e aplicou ambos os valores a ele. Com $0 ou $1, só a recusa do custo ficou disponível e a pista foi mantida. | `4CDDCE05 → F88BD2B1` · 246 |
| 56300.2 · 56300 | **19/24 · Clube do Tique-Taque.** Cura facultativa de 1 de vida e 1 de sanidade no mesmo alvo. Exigiu seleção para liberar Observação. Sucesso deu 1 pista. Falha aplicou Maculado e preservou a cura. | `6732AA28 → D7C0AEB1` · 247 |
| 56400.2 · 56400 | **20/24 · Hospital de Sta. Maria.** Pagar $1 deu 1 pista antes da cura facultativa de 2 de vida. O Web não deixou dispensar a cura. Sem pagar, nenhum dos dois efeitos ocorreu. | `9F7E37ED → B7606040` · 248 |
| 56600.2 · 56600 | **22/24 · Hospital de Sta. Maria.** A cura de 3 de vida deveria ser facultativa. O teste de Observação só veio após escolher o alvo. Sucesso deu 1 pista. Na falha, ocorreu 1 dano alocável depois da recuperação. | `4E2B9471 → A685C71D` · 250 |
| 56700.2 · 56700 | **23/24 · Hospital de Sta. Maria.** A pista independe do gasto. Aceitar pagar $1 obrigou a indicar alvo para recuperar 2 de vida. Recusar o gasto manteve dinheiro e pista. | `4CECBB72 → D7894CA6` · 251 |
| 990301.1 · 55401 | **2/24 · Hospital Congregacional.** O Web exigiu escolher o alvo da cura gratuita de 2 de vida antes de Observação. Só o sucesso deu 1 pista. A cura permaneceu na falha. | `E966585F → 49F3CB9F` · 655 |
| 990405.2 · 55405 | **11/24 · O Corda e Âncora.** Gastar $2 permite recuperar 2 de sanidade e dá 1 pista. A pista depende do pagamento. O Web já havia cobrado $2 quando rejeitou dispensar a cura. Só entregou a pista depois de indicar um alvo. Sem pagar, nenhum benefício. | `E966585F → 49F3CB9F` · 659 |
| 990408.2 · 55408 | **14/24 · O Corda e Âncora.** Não foi possível passar diretamente da cura facultativa de 2 de sanidade ao teste de Observação. Sucesso deu 1 pista. Falha causou 1 dano alocável. | `E966585F → 49F3CB9F` · 662 |

### Três controles com pagamento facultativo

Em cada uma destas cartas, a decisão expressa é gastar $1 pelo tratamento. As faces não oferecem uma segunda escolha de recusar a cura depois do pagamento. O servidor aceitou recusar o custo, bloqueou o pagamento sem saldo e preservou a ordem impressa.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 56100.2 · 56100 | **17/24 · Clube do Tique-Taque.** Pagar $1 levou à recuperação de 2 de vida e depois à pista. Recusar preservou o dinheiro e não deu pista. | `7E3BD39D → F338E77C` · 245 |
| 56800.2 · 56800 | **24/24 · Hospital de Sta. Maria.** Cobrir a dívida por $1 permitiu recuperar 2 de vida e receber 1 pista. Sem pagamento, nenhum dos dois benefícios. | `B8AF1A40 → 16E0E11F` · 252 |
| 990303.1 · 55403 | **4/24 · Hospital Congregacional.** Consulta de $1 para recuperar 2 de vida. A pista veio depois de escolher o alvo, somente no caminho pago. | `E966585F → 49F3CB9F` · 657 |

### Evidências e consequências

- **Base e cérebro.** As 11 faces distinguem “pode recuperar” e “may recover” da eventual decisão de pagar. Em `55700.1`, `55800.1`, `56300.2`, `56600.2`, `990301.1` e `990408.2`, a cura consta dos passos iniciais. Nas outras cinco está em `se_pagar`. O extrator em `tools/encontros_parser.py:360–369` grava vida, sanidade e alvo, sem indicar a opção de recusar. A omissão é observável em `abrirEncontro` para as curas iniciais e nos desfechos de `resolverEncontro` e `resolverEncontroCanonico` para as curas pagas.
- **Servidor Web.** `server/programs.js:17,196` converte a recuperação em `heal`. `server/encounters.js:265–269,611,761–770` oferece `self` e os aliados com ferimentos pertinentes. Enviar `skip` nessa etapa retornou “Escolha indisponível”. Mesmo sem aliado e com Agnes no máximo, foi preciso confirmá-la, sem alterar seus valores. Para testar os efeitos posteriores, selecionei um alvo disponível. A continuação após recusar a cura ficou bloqueada.
- **Cura dupla e dano posterior.** Em `56200.2` e `56300.2`, o mesmo alvo recuperou vida e sanidade dentro de seus limites. Arthur Johnson (565710) pôde receber a cura mesmo tendo só dano ou só horror. Nas falhas de `55700.1`, `56600.2` e `990408.2`, testei separadamente atribuir o dano a Agnes e a Arthur. Em `56600.2`, Arthur com 2 danos pôde recuperar ambos e depois receber 1 dano. Se Agnes recebeu a cura e Arthur recebeu o terceiro dano, ele voltou ao fundo do baralho de aliados. Guia de Referência PT, pp. 11 e 20, regras 434.7–8 e 481.7–10, em `private/rules.json`.
- **TTS.** Os comandos de cura com alvo `a` chamam a seleção sem ativar a recusa. O Lua prossegue sem feridos, escolhe automaticamente um alvo único e exige escolha com vários alvos. Ver Global PT 23148–23156, 24566–24591, 29542–29544 e EN 29865–29873, 31283–31308, 36259–36261. A abertura, os resultados de teste e a recusa de custo são tratados em PT 29761–29767, 29826–29828 e EN 36478–36484, 36543–36545. Conferência do Lua por leitura dos saves.

### Fontes e validação

- **Originais.** Conferi visualmente os 14 trechos e a numeração impressa nos dois idiomas, nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Verifiquei CardID e GUID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN 749–758 mapeia os IDs de Kingsport. As tabelas trazem os prefixos das imagens e a linha comum de `encdat`. Os comandos coincidiram nos dois saves.
- **Integridade.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. O reprocessamento com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 14 seções coincidem com `encounter_sections.data` no SQLite em modo somente leitura.
- **Partidas em memória.** Em `the_pale_lantern`, preparei a carta no topo do baralho local com pista na vizinhança, controlei os dados e isolei os encontros do engajamento. Variei a vida e a sanidade de Agnes, a presença de Arthur, os ferimentos isolados ou combinados e o saldo disponível. Nos custos de $2, testei também saldo de $1.
- **Resultados por execução.** Três execuções finais consecutivas no Node 26.14.0 deram resultados idênticos. Cada uma comparou 28 planos, examinou 126 etapas de cura e concluiu 402 encontros. As 99 tentativas de dispensar curas facultativas foram rejeitadas, 54 na abertura e 45 após pagar. Houve 15 aplicações de Maculado, 42 alocações de dano a Agnes e 36 a Arthur, com 13 descartes do aliado. Com pista, 229 eventos foram ao topo do descarte. Sem pista, 173 voltaram às três primeiras posições do baralho local, sem duplicação. Guia de Referência PT, p. 14, regras 450.7 e 450.10. Testes focados no servidor, sem navegador ou suíte completa.
- **Próximo lote sugerido.** Revisar as curas opcionais de Tiranos da Ruína, começando por `57000.1`, `57200.3`, `58000.2` e `58100.3`. Distinguir a recusa da cura da decisão de pagar e conferir o acesso às recompensas seguintes.

## 28/12/2026 · Revisão da base e do cérebro · Lote 22 · Curas opcionais de Tiranos da Ruína

**17 trechos de 14 cartas.** O Web rejeitou a recusa nos 13 trechos em que a cura é facultativa. Nos outros quatro, a decisão expressa é pagar pelo tratamento. Um funcionou como impresso e três reconfirmaram perdas de cura já descritas no lote 05. Desses três, o Web compensa as duas perdas de `58200` e continua sem oferecer a cura de `57200.1`. Só este registro foi acrescentado. Nenhuma correção aplicada.

### Treze curas com recusa ausente

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 57000.1 · 57000 | **1/24 · Bar do Hibb.** A pista veio antes da oferta de gastar $1. Recusar ou não ter dinheiro preservou a pista. Após pagar, o Web exigiu alvo para recuperar 2 de sanidade, embora a cura seja facultativa. | `942DAB1E → A409F29D` · 253 |
| 57200.3 · 57200 | **3/24 · Lanchonete da Velma.** A refeição gratuita permite recuperar 2 de vida antes de Observação. O Web exigiu um alvo para liberar o teste. Só o sucesso deu 1 pista. A falha manteve a cura. | `11E1BB4B → 6E43B4D2` · 255 |
| 58000.2 · 58000 | **21/24 · Pensão da Ma.** A cura de 2 de vida é facultativa e precede Observação. O Web exigiu alvo. Sucesso deu 1 pista. Falha causou 1 horror alocável sem desfazer a cura. | `E3884367 → 56ED9FB3` · 263 |
| 58100.3 · 58100 | **22/24 · Igreja Sul.** Duas decisões independentes. Pode recuperar 2 de sanidade e depois aceitar ficar Maculado por 1 pista. Só a segunda recusa funcionou. Já Maculada, Agnes não pôde pagar a condição novamente. | `A3410186 → 2CCECF8A` · 264 |
| 58300.2 · 58300 | **24/24 · Pensão da Ma.** Observação primeiro. Sucesso deu 1 pista antes da cura facultativa de 2 de vida. A pista já estava na ficha, mas foi preciso indicar alvo para concluir. Falha encerrou sem os dois benefícios. | `23C3381F → 03919774` · 266 |
| 58300.3 · 58300 | **24/24 · Igreja Sul.** Gastar $2 deu 1 pista antes da cura facultativa de 2 de sanidade. O Web exigiu alvo. Com $0 ou $1, só foi possível recusar o gasto, sem recompensa nem débito parcial. | `23C3381F → 03919774` · 266 |
| 990100.2 · 56900 | **4/24 · Hospedaria Gilman.** Exigiu alvo para a cura de 2 de sanidade antes de Observação. Sucesso deu 1 pista. Falha aplicou Maculado e manteve a cura. | `1D9CE516 → B87D1CBB` · 644 |
| 990103.2 · 56903 | **7/24 · Hospedaria Gilman.** A cura de 2 de sanidade pode ser dispensada antes de decidir se gasta 1 espólio por 1 pista. O Web exigiu alvo mesmo sem espólios. Recusar o custo preservou a cura. | `1D9CE516 → B87D1CBB` · 647 |
| 990104.2 · 56904 | **8/24 · Hospedaria Gilman.** Ao gastar 1 espólio, pode recuperar 2 de sanidade e recebe 1 pista. O espólio já havia sido descontado quando o Web rejeitou passar. A pista só chegou após escolher o alvo. | `1D9CE516 → B87D1CBB` · 648 |
| 990205.2 · 56905 | **9/24 · Primeira Mercearia Nacional.** O Web exigiu alvo para a cura gratuita de 2 de vida antes de Observação. Sucesso deu 1 pista. Falha aplicou Maculado sem desfazer a cura. | `1D9CE516 → B87D1CBB` · 649 |
| 990206.2 · 56906 | **10/24 · Primeira Mercearia Nacional.** Pista antes da oferta de gastar $1. A pista foi mantida ao recusar. Pagar obrigou a indicar um alvo para a cura facultativa de 2 de vida. | `1D9CE516 → B87D1CBB` · 650 |
| 990207.2 · 56907 | **11/24 · Primeira Mercearia Nacional.** Após pagar $1, pode recuperar 2 de vida e recebe 1 pista. O Web cobrou e impediu concluir sem escolher o alvo. A pista veio depois dessa seleção. | `1D9CE516 → B87D1CBB` · 651 |
| 990209.2 · 56909 | **13/24 · Primeira Mercearia Nacional.** Pagar $1 deu a pista antes de pedir o alvo da cura de 1 de vida. A quantidade foi correta, mas faltou a recusa da cura. Sem pagamento, nenhum dos benefícios. | `1D9CE516 → B87D1CBB` · 653 |

### Quatro comparações em que a escolha impressa é pagar

As faces oferecem o tratamento mediante pagamento, sem uma segunda permissão explícita de dispensar a cura. A busca pelas instruções de cura `hp` nos saves permitiu incluir três trechos com a grafia “recupe” na face PT, ausentes da lista de operações de recuperação da base.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 57100.3 · 57100 | **2/24 · Lanchonete da Velma · Controle.** Pagar $1 levou à cura de 2 de vida e depois à pista. Sem pagar, nenhum efeito. A escolha entre Agnes e o aliado funcionou. | `C2C75139 → F3B651B8` · 254 |
| 57200.1 · 57200 | **3/24 · Bar do Hibb · Lote 05.** A face EN e o Lua nos dois idiomas confirmam 2 de sanidade antes da pista por $1. A base omitiu a cura. O Web cobrou e deu 1 pista sem oferecer alvo nem recuperar sanidade nas nove configurações, inclusive com horror em Arthur. | `11E1BB4B → 6E43B4D2` · 255 |
| 58200.2 · 58200 | **23/24 · Pensão da Ma · Lote 05.** Pista garantida, depois oferta de $2 para recuperar 3 de vida. A base só registra o gasto no aceite. O Web já oferece a cura correta. A recusa preservou a pista. | `1A31E3EE → CB942EB6` · 265 |
| 58200.3 · 58200 | **23/24 · Igreja Sul · Lotes 02 e 05.** A base antecipa um gasto variável indevido e perde a cura. No Web, a doação custou apenas $1, com 2 de sanidade antes de 1 pista. Recusar não cobrou nada nem entregou pista. | `1A31E3EE → CB942EB6` · 265 |

### Evidências da interpretação

- **Facultatividade.** As faces distinguem “pode recuperar” e “may recover” da escolha de pagar. O Guia de Referência PT, p. 5, regras 400.1d–i, separa custo, efeito e condição. Em `990104.2` e `990207.2`, a obtenção da pista depende de pagar o custo. As faces não exigem aceitar a cura para recebê-la. No Web, a etapa obrigatória de seleção de alvo impediu chegar à pista sem confirmar a cura.
- **Base e cérebro.** Em seis dos 13 trechos, `recuperar` consta dos passos iniciais. Em seis está em `se_pagar` e em `58300.2` está no sucesso. O extrator em `tools/encontros_parser.py:360–369` registra valor e alvo sem a opção de recusar. A ausência aparece na abertura ou nos desfechos, inclusive nas operações canônicas de cura. As instruções específicas de `server/programs.js:147–148` explicam por que o Web preserva as duas curas de `58200` apesar das perdas na base.
- **Web.** `server/programs.js:17,196` produz a etapa `heal`. `server/encounters.js:265–269,611,761–770` oferece a própria investigadora e aliados com o ferimento pertinente. Enviar `skip` devolveu “Escolha indisponível”, inclusive com Agnes no máximo e sem aliado. Para conferir os efeitos seguintes foi necessário escolher um alvo. Não foi possível validar a continuação automática após dispensar a cura.
- **TTS.** Os comandos de cura com alvo `a` não habilitam a recusa. O Lua prossegue sem feridos, escolhe automaticamente um único alvo elegível ou exige seleção entre vários. Global PT 23148–23156, 24566–24591, 29542–29544 e EN 29865–29873, 31283–31308, 36259–36261. A abertura, os testes e a recusa de custo seguem rotinas distintas em PT 29761–29767, 29826–29828 e EN 36478–36484, 36543–36545. Conferência do Lua por leitura dos saves.

### Fontes e validação

- **Originais.** Conferi visualmente as 17 seções nos dois idiomas, nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Verifiquei CardID e GUID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN 739–748 mapeia os IDs de Innsmouth. As tabelas registram os prefixos das imagens e as linhas de `encdat`. Os comandos coincidiram entre os saves.
- **Integridade.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`, inclusive as omissões. As 17 seções coincidem com `encounter_sections.data` no SQLite em modo somente leitura.
- **Partidas em memória.** Em `tyrants_of_ruin`, preparei o evento no topo do baralho local com pista na vizinhança, controlei as rolagens e isolei os encontros do engajamento. Variei vida e sanidade de Agnes, a presença de Arthur Johnson (565710), dano e horror isolados ou combinados, dinheiro, espólios e condição prévia. Em `58100.3`, aceitar o custo deu uma carta Maculado com o lado oculto preservado e 1 pista. Recusar ou já ter a condição impediu a recompensa. Guia de Referência PT, p. 11, regra 432.5.
- **Resultados por execução.** Três execuções finais consecutivas no Node 26.14.0 deram resultados idênticos. Cada uma comparou 34 planos, examinou 144 etapas de cura e concluiu 442 encontros. Das 117 recusas de cura rejeitadas, 54 ocorreram na abertura, 54 após pagamento e 9 após sucesso no teste. Em `58000.2`, aloquei o horror a Agnes em 14 resoluções e a Arthur em 12. Ao atingir 3 de horror, Arthur voltou ao fundo do baralho de aliados em cinco delas. Com pista, 264 eventos foram ao topo do descarte. Sem pista, 178 voltaram às três primeiras posições do baralho local, sem duplicação. Guia de Referência PT em `private/rules.json`, pp. 14, 16 e 20, regras 450.7, 450.10, 460.7–8 e 481.7–10. Testes focados no servidor, sem navegador ou suíte completa.
- **Próximo lote sugerido.** Revisar as curas opcionais de Obrigados a Servir, começando por `67500.2`, `68300.3`, `68400.2` e `68400.3`. Retomar as evidências anteriores de `68400.3` sobre o Códice #121 e conferir separadamente os efeitos do cenário e a recusa da cura.

## 28/12/2026 · Revisão da base e do cérebro · Lote 23 · Curas opcionais de Obrigados a Servir

**17 trechos de 14 cartas.** Examinei as 72 seções dos 24 eventos do cenário. Os mesmos 17 trechos têm comandos de cura nos dois saves. O Web exige alvo nas oito curas gratuitas facultativas. Em `104000.2` também falta a segunda cura, paga. Nos nove controles com tratamento exclusivamente pago, o Web respeitou a escolha de pagar. Ao acompanhar as pistas, confirmei uma divergência de ordem no baralho de monstros do Códice #121. Apenas registro, sem correção.

### Oito curas que o jogador deveria poder recusar

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 67500.2 · 67500 | **8/24 · Clube do Tique-Taque.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo para liberar o teste. Só o sucesso deu pista. A falha preservou a cura. | `36C5E070 → C831F039` · 310 |
| 68300.3 · 68300 | **16/24 · Igreja Sul.** Sucesso em Observação dá pista e permite recuperar 2 de sanidade. O Web resolveu a pista e exigiu alvo. Falha encerrou sem ambos. | `89168FCC → 3F8ECF79` · 315 |
| 68400.2 · 68400 | **17/24 · Pensão da Ma.** Sucesso em Observação dá pista e permite recuperar 2 de vida. O Web resolveu a pista e exigiu alvo. A fuga narrada na falha não indica destino. Não houve movimento, pista ou cura. | `57E7330A → 34905880` · 316 |
| 68400.3 · 68400 | **17/24 · Igreja Sul.** Pode recuperar 2 de sanidade e, separadamente, aceitar atraso pela pista. Só a segunda recusa funcionou. Com atraso prévio o Web impediu novo pagamento. Ver #121 abaixo. | `57E7330A → 34905880` · 316 |
| 68900.2 · 68900 | **22/24 · Hospital de Sta. Maria.** A frase contínua em EN esclarece a quebra em PT. Só o sucesso dá pista e permite recuperar 2 de vida. O Web exigiu alvo nesse ramo. As 27 falhas deram Fatigado, sem cura nem pista. Reconfirma o lote 08. | `9AF402AE → 66EF7B23` · 320 |
| 104000.2 · 104000 | **15/24 · Pensão da Ma.** A refeição permite recuperar 2 de vida antes de decidir sobre o quarto. O Web exigiu alvo. Pagar $1 deu a pista e omitiu os 2 de vida adicionais impressos nas duas faces. | `39BA23ED → 600B09FE` · 438 |
| 104100.2 · 104100 | **20/24 · Hospital de Sta. Maria.** Pode recuperar 2 de vida antes de Observação. Alvo obrigatório no Web. A cura permaneceu nos dois resultados. Só o sucesso deu pista. | `7AC3625A → 47FAE136` · 439 |
| 992300.1 · 66800 | **1/24 · Manicômio de Arkham.** Pode recuperar 2 de sanidade antes de Observação. Alvo obrigatório no Web. A cura permaneceu nos dois resultados. Só o sucesso deu pista. | `A4FFABF3 → 56824E18` · 696 |

- **Perda da recusa.** As oito faces dizem “pode recuperar” e “may recover”. Em `tools/encontros_parser.py:344–369`, o passo guarda quantidade e alvo sem marcar a escolha. `server/programs.js:196` converte o passo em `heal`. Em `server/encounters.js:265–269,611,761–770`, o Web oferece Agnes mesmo ilesa e Arthur apenas quando tem dano ou horror compatível. Rejeitou `skip` em 216 de 216 tentativas, inclusive 24 com Agnes ilesa e sem aliado. Escolher Agnes no limite pode deixar os valores iguais, mas exige selecionar um alvo.
- **Automação do mod.** Nos dois saves, `hp` chama o seletor sem a opção de recusa. Pela leitura do Lua, ele prossegue sem alvo ferido, escolhe automaticamente o único elegível e exige escolha entre vários. Global PT 23151–23156, 24571–24591 e 29544, EN 29868–29873, 31288–31308 e 36261. A decisão posterior de pagar é distinta da cura inicial. Ver PT 29761–29828 e EN 36478–36545.
- **Quarto de $1 em `104000.2`.** Com Agnes a 1 de vida e $1, a refeição elevou a vida a 3. Pagar deixou Agnes com $0 e 3 de vida, embora houvesse espaço para chegar a 5. A pista foi para #121. Em 42 pagamentos por execução, o Web encerrou sem uma segunda cura. O texto conserva “dois pontos extras de vida”. O padrão em `tools/encontros_parser.py:344–348` espera o número seguido de “de vida”. O desfecho pago na base e no plano canônico contém só gasto e pista. Em ambos os `encdat`, linha 438, há `hp 2 0 a` na abertura e apenas `cl 1` depois de pagar. A perda já aparece nos dados do mod.
- **Atraso em `68400.3`.** Reconfirmei o lote 02. A abertura da base antecipa atraso e pista junto à cura e o ramo pago repete o atraso. Os saves separam `hp 0 2 a`, custo `de` e recompensa `cl 1`. A exceção em `server/programs.js:156` preserva essa sequência. Recusar o atraso manteve a cura e a pista na vizinhança. Aceitar aplicou um atraso e retirou uma pista.

### Nove controles em que a escolha expressa é pagar pelo tratamento

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 67700.2 · 67700 | **10/24 · Clube do Tique-Taque.** Pista antes da oferta. $1 recuperou 1 de vida e 1 de sanidade no mesmo alvo, respeitando os limites. | `627BF3C1 → 6B1239AE` · 312 |
| 68300.2 · 68300 | **16/24 · Pensão da Ma.** Pista antes da oferta. Café de $1 recuperou 3 de vida. | `89168FCC → 3F8ECF79` · 315 |
| 68500.3 · 68500 | **18/24 · Igreja Sul.** Pista antes do dízimo. Pagar $1 recuperou 3 de sanidade. | `36B50F7F → 5B2C3ECE` · 317 |
| 68600.2 · 68600 | **19/24 · Hospital de Sta. Maria.** Só ao pagar $1 houve cura de 2 de vida e pista. | `05F7F55C → AD6625A7` · 318 |
| 68800.2 · 68800 | **21/24 · Hospital de Sta. Maria.** Pista antes do tratamento de $1 por 3 de vida. | `80022006 → 95DDC9D5` · 319 |
| 104000.3 · 104000 | **15/24 · Igreja Sul.** Só ao pagar $1 houve cura de 2 de sanidade e pista. A base ainda traz gasto, cura e pista imediatos, mesmo com pagamento recusado no plano. O Web preserva a decisão via `server/programs.js:163`. Reconfirma o lote 02. | `39BA23ED → 600B09FE` · 438 |
| 561000.2 · 561000 | **7/24 · Clube do Tique-Taque.** Só ao pagar $2 houve cura de 3 de vida e pista. Com $0 ou $1, só foi possível recusar. | `6D7CEA07 → CC03884F` · 442 |
| 992400.1 · 66900 | **2/24 · Manicômio de Arkham.** Só ao pagar $1 houve cura de 2 de sanidade e pista. | `9B24DF8F → 48372BF9` · 697 |
| 992500.1 · 67000 | **3/24 · Manicômio de Arkham.** Pista antes da oferta de $1 por 3 de sanidade. | `A587DECD → B6D7C5D3` · 698 |

### Códice #121 · O monstro da Loja entra na ponta errada

- **Regra.** Epidemia de Pesadelos, frente PT 75500 e EN 997500, GUID `7eb4ef`, imagens `B131A0CB → 5D93E54F`. A pista passa à carta em lugar do investigador e um monstro aleatório da reserva da Loja vai para **baixo** do baralho. A segunda pista zera o contador e vira a carta. Ver também Segredos da Ordem p. 3, Aprenda a Jogar p. 14 e Guia de Referência p. 18, regra 467.5, em `private/rules.json`. O próximo aparecimento compra de baixo. O Lua chama `return_monster_to_deck_bottom` no Global PT 45909 e EN 52627.
- **Reprodução no Web.** Em `68400.3`, após aceitar o atraso com #121 na frente e sem pistas, o contador passou a 1, a reserva caiu de 10 para 9 e Agnes permaneceu sem pista pessoal. Numa execução, o monstro da Loja 954600 entrou no início da lista. Forcei a ficha de aparecimento como próxima compra do Mito, sem reordenar o baralho. Saiu 955700, que já estava no fim, e 954600 permaneceu no início. `server/scenario.js:762–781` usa `unshift` na linha 770. `server/engine.js:322–325,399` compra com `pop`. Nas 578 interceptações por execução saiu a carta que já estava no fundo. Os IDs variam com o embaralhamento.
- **Pistas e descarte.** Em 289 interceptações da segunda pista o contador zerou, #121 virou e #122 entrou. Com #121 preparado no verso, 289 pistas foram para Agnes. O Web descartou os 867 eventos em que retirou a pista da vizinhança, incluindo as interceptações. Nos outros 420, preservou a ficha e reinseriu o evento entre as três primeiras cartas locais. Sem duplicação. Ver Guia PT p. 14, regras 450.7 e 450.10, `server/engine.js:422–430` e `server/encounters.js:303–306,530–536`.

### Fontes e validação

- **Originais.** Conferi visualmente as 17 seções, a numeração e a frente de #121 em PT e EN nas faces de `private/biblioteca/faces` e no cache do TTS. Cruzamento por GUID e CardID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Para o Manicômio, ver Global EN 1362–1364. As tabelas registram prefixos de imagem e linhas de `encdat`. Os comandos coincidiram nos dois saves. O Lua foi lido, sem executar o TTS.
- **Integridade.** Conferi as transcrições de `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. O processamento com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 17 seções coincidiram com `encounter_sections.data` no SQLite aberto somente para leitura.
- **Testes focados em memória.** Três execuções finais no Node 26.14.0 com resultados idênticos. Por execução, 34 planos, 459 etapas de cura e 1.287 resoluções de encontro em `bound_to_serve`. Preparei o evento no topo local, a pista, rolagens controladas e três estados de #121 (frente com zero ou uma pista e verso isolado). Variei vida e sanidade de Agnes, presença e ferimentos de Arthur Johnson (565710), saldo e atraso prévio. Das 216 recusas rejeitadas, 135 vieram antes do teste ou custo e 81 após sucesso. Em 36 casos o pagamento ficou bloqueado por saldo insuficiente ou atraso prévio. Simulei a compra de monstro em cópias dos estados finais com interceptação. Sem navegador ou suíte completa.
- **Próximo lote sugerido.** Revisar as curas opcionais de A Chave e o Portal, começando por `69500.1`, `69600.1`, `70400.2` e `70500.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 24 · Curas opcionais de A Chave e o Portal

**16 trechos de 12 cartas.** Examinei as 84 seções dos 28 eventos do cenário. O texto, os passos de recuperação e os comandos de cura dos dois saves apontam para os mesmos 16 trechos. Em oito, as faces PT e EN permitem recusar a própria cura. O Web exigiu alvo nos oito. Nos outros oito, a escolha expressa é pagar pelo tratamento e o Web permitiu recusar o gasto. A ordem dos efeitos, os valores de cura e os custos coincidiram com as cartas. Apenas registro da auditoria, sem correções.

### Oito curas facultativas em que falta a opção de recusar

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 69500.1 · 69500 | **4/28 · Bar do Hibb.** Sucesso em Observação dá pista e permite recuperar 2 de sanidade. O Web entregou a pista e exigiu alvo. Na falha não houve pista nem cura. | `6FE0C13D → A1484E5F` · 321 |
| 69600.1 · 69600 | **5/28 · Bar do Hibb.** A cura de 2 de sanidade precede a gorjeta. O Web exigiu alvo para abrir a oferta de $1 pela pista. Recusar a gorjeta ou estar sem dinheiro preservou a cura, sem pista ou movimento. | `0B1B8F70 → AFDABC35` · 322 |
| 70400.2 · 70400 | **12/28 · Clube do Tique-Taque.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo para liberar o teste. Sucesso deu pista. Falha deu Fatigado e preservou a cura. | `C216B558 → E665AE3E` · 324 |
| 70500.2 · 70500 | **13/28 · Clube do Tique-Taque.** Pode pagar $2. Pagar dá pista e permite recuperar 2 de sanidade. O Web aceitou recusar o couvert, mas exigiu alvo para a cura após a pista. Com $0 ou $1 o pagamento ficou bloqueado. | `AD8DB656 → 856AE572` · 325 |
| 71500.2 · 71500 | **23/28 · Hospital de Sta. Maria.** Sucesso em Observação dá pista e permite recuperar 2 de vida. O Web exigiu alvo após a pista. Falha deu apenas Fatigado. | `1EE0BD04 → A7104DFC` · 327 |
| 71700.2 · 71700 | **25/28 · Hospital de Sta. Maria.** Pode recuperar 2 de vida antes de Observação. O Web exigiu alvo. A cura permaneceu nos dois resultados. Só o sucesso deu pista. | `D869B423 → 42352DA8` · 328 |
| 101900.1 · 101900 | **1/28 · Bar do Hibb.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo. Só o sucesso deu pista. A saída narrada na falha não indica destino e não deslocou Agnes. | `90DE6443 → E309A401` · 420 |
| 102000.3 · 102000 | **2/28 · Lanchonete da Velma.** As panquecas permitem recuperar 2 de vida antes de Observação. O Web exigiu alvo. Sucesso deu pista. Falha deu Fatigado, sem deslocamento nem perda da cura. | `FB462312 → 4F883C50` · 421 |

- **Evidência da escolha.** “Pode recuperar” e “may recover” constam nas oito duplas de faces. Em `69600.1`, a escolha da cura vem antes do pagamento. Em `70500.2`, vem depois. Com Agnes a 3 de sanidade e $2 em `70500.2`, recusar a entrada manteve $2 e zero pistas. Pagar deixou $0 e 1 pista. Sem aliado, o Web ofereceu apenas Agnes. A tentativa de recusar a cura devolveu “Escolha indisponível.” Selecionar Agnes elevou a sanidade de 3 para 5.
- **Base e Web.** `tools/encontros_parser.py:344–369` registra quantidade e alvo em `recuperar`, sem preservar a recusa. O mesmo ocorreu nas operações canônicas de cura. `server/programs.js:196` gera `heal`. Em `server/encounters.js:265–269,611,761–770`, a lista inclui a investigadora mesmo ilesa e os aliados próprios com dano ou horror compatível. O Web rejeitou `skip` nas 72 tentativas, sendo 45 na abertura, 18 após sucesso e 9 após o couvert. Oito ocorreram com Agnes ilesa e sem aliado. Selecioná-la no limite não alterou os valores.
- **Comparação com o mod.** Nos dois saves, `hp` chama o seletor sem habilitar a recusa. Pela leitura do Lua, sem alvo ferido a resolução prossegue, com um só o seleciona automaticamente e com vários exige escolha. Ver Global PT 23151–23156, 24571–24591 e 29544, EN 29868–29873, 31288–31308 e 36261. Abertura, teste, pagamento e recusa do custo são etapas distintas em PT 29761–29828 e EN 36478–36545.

### Oito controles em que a decisão é pagar

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 69600.3 · 69600 | **5/28 · Lanchonete da Velma.** Pista antes da oferta. $1 recuperou 2 de vida. Recusar preservou a pista. | `0B1B8F70 → AFDABC35` · 322 |
| 70300.2 · 70300 | **11/28 · Clube do Tique-Taque.** Pista antes da oferta. $1 recuperou 1 de vida e 1 de sanidade no mesmo alvo, respeitando os limites de cada atributo. | `53D167EE → BDA6D86C` · 323 |
| 101900.3 · 101900 | **1/28 · Lanchonete da Velma.** Só ao pagar $1 houve cura de 2 de vida seguida da pista. | `90DE6443 → E309A401` · 420 |
| 102000.1 · 102000 | **2/28 · Bar do Hibb.** Pista antes da oferta. $1 recuperou 3 de sanidade. Recusar preservou a pista. | `FB462312 → 4F883C50` · 421 |
| 102100.1 · 102100 | **3/28 · Bar do Hibb.** Pagar $1 deu pista e depois 2 de sanidade. Recusar impediu os dois benefícios. | `66AE046D → 028F248D` · 422 |
| 102100.3 · 102100 | **3/28 · Lanchonete da Velma.** Pagar $1 deu pista e depois 3 de vida. Recusar impediu os dois benefícios. | `66AE046D → 028F248D` · 422 |
| 102600.2 · 102600 | **22/28 · Hospital de Sta. Maria.** Só ao pagar $1 houve cura de 2 de vida seguida da pista. | `DB1BE33A → E59E71AF` · 427 |
| 102700.2 · 102700 | **24/28 · Hospital de Sta. Maria.** Pista antes da oferta. $1 recuperou 3 de vida. Recusar preservou a pista. | `502CEEB4 → 8F9FC75F` · 428 |

### Destino da carta, fontes e validação

- **Divergência já identificada no lote 08.** Nos 32 planos, `retorno_carta` indicou `descarte_eventos`, inclusive nas seis falhas de Observação e nas seis recusas de pagamento sem pista. O campo é fixado pelo tipo de carta em `tools/encontros_spec.py:274,312` e repassado em `server/encounters_engine.js:204,244,269`. O Web aplicou a regra corretamente. Em 265 resoluções com pista, retirou a ficha e descartou o evento. Nas 140 sem pista, preservou a ficha e misturou a carta às duas primeiras da vizinhança, sem duplicação. Ver `server/encounters.js:303–306,530–536` e Guia de Referência PT p. 14, regras 450.7 e 450.10.
- **Originais.** Comparei visualmente os 16 trechos e a numeração nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Conferi GUID e CardID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As tabelas trazem os prefixos das imagens e as linhas de `encdat`. Os comandos coincidiram entre os saves. Para a recuperação do investigador e do aliado, consultei o Guia de Referência PT em `private/rules.json`, pp. 8, 11–12 e 16, regras 413.4, 434.5, 434.10, 460.5 e 460.10.
- **Integridade.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. A função `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 16 seções coincidiram com `encounter_sections.data` no SQLite em modo somente leitura.
- **Testes focados em memória.** Três execuções finais idênticas no Node 26.14.0. Por execução, 32 planos, 144 etapas de cura e 405 resoluções em `key_and_the_gate` com Agnes. Preparei o evento no topo local com pista, controlei as rolagens e variei saldo, vida, sanidade e presença de Arthur Johnson (565710) com dano e horror isolados ou combinados. Houve 141 pagamentos, 95 recusas com saldo e 11 bloqueios por saldo insuficiente. As 37 falhas em `70400.2`, `71500.2` e `102000.3` aplicaram Fatigado. Em 16 verificações adicionais com Tommy no mesmo espaço e Arthur sob controle dele, o Web não ofereceu Arthur a Agnes e rejeitou a seleção direta. Testes de servidor, sem navegador, suíte completa ou execução do TTS.
- **Próximo lote sugerido.** Revisar as curas opcionais de O Lamento dos Mortos, começando por `72100.1`, `72200.1`, `72200.3` e `73600.3`. Retomar as evidências do lote 08 sobre a posição das curas de `72200` em relação ao teste.

## 28/12/2026 · Revisão da base e do cérebro · Lote 25 · Curas opcionais de O Lamento dos Mortos

**18 trechos de 11 cartas.** Examinei as 84 seções dos 28 eventos. Os dois saves contêm comandos de cura nos mesmos 18 trechos identificados pelo texto e pelos efeitos da base. Em nove, a carta permite recusar a cura. O Web exigiu a seleção de um alvo nos nove. Nos outros nove, a decisão expressa é pagar pelo tratamento e o Web permitiu recusar o gasto. Quantidades, ordem dos efeitos e condições de sucesso e falha coincidiram com as faces. Apenas registro da revisão, sem correções.

### Nove curas facultativas sem opção de recusa

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 72100.1 · 72100 | **1/28 · Bar do Hibb.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo para liberar o teste. Sucesso deu pista. Falha deu Fatigado e manteve a cura. | `FD4D96B5 → 017041DD` · 330 |
| 72200.1 · 72200 | **2/28 · Bar do Hibb.** Só o sucesso em Observação dá pista e permite recuperar 2 de sanidade. O Web resolveu a pista e exigiu alvo. A falha encerrou sem os dois efeitos. Reconfirma o lote 08. | `56130A0E → F3E5678C` · 331 |
| 72200.3 · 72200 | **2/28 · Lanchonete da Velma.** A cura facultativa de 2 de vida precede Observação. O Web exigiu alvo. A cura permaneceu nos dois resultados. Só o sucesso deu pista. Reconfirma o lote 08. | `56130A0E → F3E5678C` · 331 |
| 73600.3 · 73600 | **16/28 · Igreja Sul.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo. Sucesso deu pista. Falha causou 1 dano alocável, sem desfazer a cura. | `16A90829 → DF229EFB` · 341 |
| 73700.2 · 73700 | **17/28 · Pensão da Ma.** Depois de Observação, passando ou não, pode recuperar 2 de vida. O Web exigiu alvo nos dois resultados. Só o sucesso deu pista, antes da cura. Reconfirma o lote 07. | `58C3CFE4 → 08A5E03C` · 342 |
| 73800.2 · 73800 | **18/28 · Pensão da Ma.** Pode recuperar 2 de vida e depois gastar $1 por uma pista. O Web exigiu alvo antes de abrir a oferta. Recusar o gasto ou estar sem dinheiro preservou a cura, sem pista. | `8EEF9FF8 → 776D831C` · 343 |
| 73800.3 · 73800 | **18/28 · Igreja Sul.** Só o sucesso em Observação dá pista e permite recuperar 2 de sanidade. O Web exigiu alvo após a pista. A última frase do sermão não atribui condição. | `8EEF9FF8 → 776D831C` · 343 |
| 74700.2 · 74700 | **25/28 · Hospital de Sta. Maria.** Só o sucesso em Observação dá pista e permite recuperar 2 de vida. O Web exigiu alvo após a pista. A espera narrada na falha não impôs atraso. | `91A11565 → 28FEB535` · 345 |
| 74900.2 · 74900 | **27/28 · Hospital de Sta. Maria.** Pode recuperar 2 de vida antes de Observação. O Web exigiu alvo. Sucesso deu pista. Falha causou 1 horror alocável, mantendo a cura. Reconfirma o lote 08. | `A8FB66F1 → 5D8A1041` · 347 |

- **Onde a escolha se perde.** As nove duplas de faces usam “pode recuperar” e “may recover”. Em `tools/encontros_parser.py:344–369`, `recuperar` conserva quantidade e alvo, sem indicar a recusa. `server/programs.js:196` gera `heal`. Em `server/encounters.js:265–269,611,761–770`, o Web oferece a investigadora mesmo ilesa e seus aliados com dano ou horror compatível. Rejeitou `skip` nas 90 tentativas por execução, sendo 45 na abertura, 36 após sucesso e 9 após falha. Dez ocorreram com Agnes ilesa e sem aliado.
- **Reprodução em `73700.2`.** Começando com Agnes a 3 de vida, sem aliado e sem pista pessoal, a falha deixou zero pistas e o sucesso deu uma. Em ambos os casos, só apareceu Agnes. Foi preciso selecioná-la para encerrar, elevando a vida a 5. O momento está correto em `sempre_depois`, em `server/orchestrator.js:2057–2058` e em `server/programs.js:271`. Os dois saves usam `d = ["hp 2 0 a"]` após o resultado, com `cl 1` só no sucesso. Ver Global PT 29759–29761 e EN 36476–36478.
- **Automação no mod.** Pela leitura do Lua, `hp` chama o seletor sem habilitar recusa. Ele prossegue sem alvo ferido, escolhe automaticamente o único elegível e exige escolha entre vários. Ver Global PT 23151–23156, 24571–24591 e 29544, EN 29868–29873, 31288–31308 e 36261. A recusa de um custo é tratada à parte em PT 29767–29828 e EN 36484–36545.

### Nove controles em que a decisão é pagar

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 72100.3 · 72100 | **1/28 · Lanchonete da Velma.** Só ao pagar $1 houve cura de 2 de vida seguida da pista. | `FD4D96B5 → 017041DD` · 330 |
| 72300.1 · 72300 | **3/28 · Bar do Hibb.** Pista antes da oferta de $1 por 3 de sanidade. Recusar preservou a pista. | `86FE16C2 → DCDBBB95` · 332 |
| 72300.3 · 72300 | **3/28 · Lanchonete da Velma.** Pista antes da oferta de $1 por 3 de vida. Recusar preservou a pista. | `86FE16C2 → DCDBBB95` · 332 |
| 73600.2 · 73600 | **16/28 · Pensão da Ma.** Pagar $1 pelo cozido deu 2 de vida e depois a pista. Recusar impediu ambos. | `16A90829 → DF229EFB` · 341 |
| 73700.3 · 73700 | **17/28 · Igreja Sul.** Doar $1 deu pista e depois 2 de sanidade. Recusar impediu ambos. | `58C3CFE4 → 08A5E03C` · 342 |
| 73900.2 · 73900 | **19/28 · Pensão da Ma.** Pista antes da oferta de $1 por 2 de vida. Recusar preservou a pista. | `87889296 → 5739ACE1` · 344 |
| 73900.3 · 73900 | **19/28 · Igreja Sul.** Pista antes da doação de $1 por 3 de sanidade. Recusar preservou a pista. | `87889296 → 5739ACE1` · 344 |
| 74800.2 · 74800 | **26/28 · Hospital de Sta. Maria.** Pista antes da oferta de $1 por 2 de vida. A repreensão do médico ao recusar não retirou a pista nem gerou penalidade. | `019F8D1F → EC194D36` · 346 |
| 75000.2 · 75000 | **28/28 · Hospital de Sta. Maria.** Pagar $2 deu pista e depois 3 de vida. Com $0 ou $1 o Web bloqueou o pagamento. Recusar impediu ambos os benefícios. | `D2CF7279 → 7CF290B5` · 348 |

### Outras divergências e controles

- **Destino do evento.** Reconfirmei o problema do lote 08. Nos 36 planos, `retorno_carta` indicou `descarte_eventos`, inclusive nas oito falhas e nas cinco recusas sem pista. Ver `tools/encontros_spec.py:274,312` e `server/encounters_engine.js:204,244,269`. O Web seguiu o Guia de Referência PT, p. 14, regras 450.7 e 450.10. Em 302 resoluções com pista, retirou a ficha e descartou o evento. Nas 177 sem pista, preservou a ficha e reinseriu o evento entre as três primeiras cartas da vizinhança, sem duplicação. Ver `server/encounters.js:303–306,530–536`.
- **Transcrição.** Em `72100.3`, `72200.3` e `72300.3`, a numeração impressa no canto da carta entrou no fim de `texto_integral` e `sections.body` como parágrafos “1/28”, “2/28” e “3/28”. Não apareceu na abertura do Web examinada. No save EN, o texto de `encdat` contém caracteres ausentes das imagens, por exemplo “7S” após $1 em `72300.3` e “77S” antes de “ally” em `73900.3`, inclusive nas perguntas de pagamento. Em `73900.2` aparece “Barta” onde a face traz “whispers”. Os comandos de custo e cura coincidem entre os saves. Não observei efeito mecânico no Web.
- **Dano e horror.** Em `73600.3`, testei 14 falhas com o dano em Agnes e 12 com o dano em Arthur Johnson. Em `74900.2`, repeti a mesma distribuição para o horror. Em cinco casos de cada tipo, Arthur atingiu 3 de dano ou 3 de horror e voltou ao fundo do baralho de aliados uma única vez. As demais alocações mantiveram o aliado com os valores esperados. Ver Guia de Referência PT em `private/rules.json`, pp. 8, 11, 16 e 20, regras 413.4, 434.7–8, 460.7–8 e 481.8–10.

### Fontes e validação

- **Originais.** Conferi visualmente os 18 trechos e a numeração nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Cruzei GUID e CardID em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As tabelas identificam prefixos das imagens e linhas de `encdat`. Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. A função `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 18 seções coincidiram com `encounter_sections.data` no SQLite aberto somente para leitura.
- **Testes focados em memória.** Três execuções finais idênticas no Node 26.14.0. Por execução, 36 planos, 171 etapas de cura e 479 resoluções com Agnes em `dead_cry_out`. Controlei o topo do baralho local, a pista, a rolagem, o saldo, os ferimentos e a presença de Arthur (565710). Quando o preparo sorteou Arthur como espectador e o teste precisava dele como aliado, usei outro aliado como espectador antes do encontro. Os três espectadores conservaram posição, carta, face e proprietário durante os encontros. Registrei 140 pagamentos, 95 recusas com saldo e 11 bloqueios por saldo insuficiente. Em 18 verificações adicionais com Tommy no mesmo espaço e Arthur sob controle dele, o Web rejeitou a seleção do aliado de Tommy. Sem navegador, suíte completa ou execução do TTS.
- **Próximo lote sugerido.** Revisar as curas opcionais dos encontros comuns da Zona Leste, começando por `31000.3`, `60400.1`, `60400.3` e `60500.3`. Incluir `99800.1` e `99900.3` e verificar separadamente os tratamentos pagos.

## 28/12/2026 · Revisão da base e do cérebro · Lote 26 · Curas opcionais dos encontros comuns da Zona Leste

**34 trechos de 20 cartas.** Revisei as 60 seções da Zona Leste, incluindo o jogo base e as três expansões. Encontrei 16 trechos de cura no Bar do Hibb e 18 na Lanchonete da Velma. Nas seis seções em que as faces PT e EN permitem recusar a própria cura, o Web exigiu um alvo. Nos outros 28 trechos, distingui as recuperações diretas das ofertas de pagar, comprar ou fazer um teste. Reconfirmei a perda de concentração de `30500.3` do lote 06. Apenas registro da revisão, sem correção.

### Seis curas facultativas sem opção de recusa

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 31000.3 · 31000 | **CdN 1/8 · Velma.** A poltrona permite recuperar 1 de vida e 1 de sanidade no mesmo alvo. O Web exigiu esse alvo antes da oferta de café de $1 por 2 de vida. Foi possível recusar o café ou escolher outro alvo para a segunda cura. | `DA451F07 → EE202CDD` · 51 |
| 60400.1 · 60400 | **SOT 1/2 · Hibb.** Pode recuperar 2 de sanidade antes de Determinação. O Web exigiu alvo para liberar o teste. Falha deu Maculado. Sucesso manteve só a cura. | `A1A2F23D → 1F20D74F` · 268 |
| 60400.3 · 60400 | **SOT 1/2 · Velma.** Pode aceitar atraso e, se aceitar, pode recuperar 3 de vida. O Web permitiu recusar o atraso, mas exigiu alvo depois de aceitá-lo. Já atrasada, Agnes não pôde pagar esse custo de novo. | `A1A2F23D → 1F20D74F` · 268 |
| 60500.3 · 60500 | **SOT 2/2 · Velma.** Pode recuperar 2 de vida antes de Determinação. O Web exigiu alvo. Só a falha deu Maculado, sem desfazer a cura. | `7F1AEC6F → 97647119` · 269 |
| 99800.1 · 99800 | **SdO 1/2 · Hibb.** Pode recuperar 2 de sanidade antes de Observação. O Web exigiu alvo. Falha deu Fatigado. A cura permaneceu nos dois resultados. | `464C5BC8 → 1A69B5FA` · 406 |
| 99900.3 · 99900 | **SdO 2/2 · Velma.** Pode recuperar 2 de vida antes de Influência. O Web exigiu alvo. Só o sucesso deu Favor do Motô (89600). | `75197A7B → 1A0853E1` · 407 |

- **Escolha perdida.** As seis duplas de faces dizem “pode recuperar” e “may recover”. `tools/encontros_parser.py:344–369` conserva quantidade e alvo no passo `recuperar`, sem marcar a recusa. `server/programs.js:196` gera `heal`. Em `server/encounters.js:265–269,611,761–770`, a lista oferece Agnes mesmo ilesa e os aliados próprios com dano ou horror compatível. Nas 55 tentativas por execução, o Web rejeitou `skip` com “Escolha indisponível.” Foram 46 na abertura e 9 após aceitar o atraso. Seis ocorreram com Agnes ilesa e sem aliado.
- **Reprodução em `31000.3`.** Com Agnes a 3 de vida e 3 de sanidade, $1 e Arthur Johnson com 2 danos e 2 horrores, escolher Arthur na primeira etapa deixou o aliado com 1 dano e 1 horror. Pagar o café e escolher Agnes elevou a vida dela a 5, manteve 3 de sanidade e consumiu $1. A primeira escolha não pôde ser dispensada. A segunda foi independente.
- **Reprodução em `60400.3`.** As duas decisões estão impressas separadamente. O primeiro menu permitiu pagar ou recusar o atraso. Aceitar aplicou 1 atraso antes de pedir o alvo da cura. Os saves registram `de` como custo e `hp 3 0 a` como recompensa em `encdat` 268. A interação de custo opcional na base não conserva a segunda recusa. O bloqueio para quem já está atrasado segue o Guia PT 400.1g e 419.5.
- **Automação do mod.** Pela leitura do Lua, o comando `hp` chama o seletor sem habilitar a recusa. Sem feridos elegíveis, o mod prossegue. Com um elegível, escolhe automaticamente. Com vários, exige escolha. Global PT 23151–23156, 24571–24591 e 29544, EN 29868–29873, 31288–31308 e 36261. A recusa do custo é tratada separadamente em PT 29761–29828 e EN 36478–36545.

### Controles das expansões

CdN indica Calada da Noite, SOT indica Sob Ondas Tenebrosas e SdO indica Segredos da Ordem. A numeração é a impressa em cada baralho. Hibb e Velma correspondem às seções 1 e 3, respectivamente.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 30200.3 · 30200 | **CdN 2/8 · Velma.** Oferta de uma curiosidade da vitrine pela metade, arredondada para cima. Comprar ou passar levou à oferta separada de $1 por 2 de vida. Com saldo esgotado pela compra, só foi possível recusar a cura paga. | `B4E51AAD → 9A881C4F` · 44 |
| 30300.1 · 30300 | **CdN 7/8 · Hibb.** Recupera 3 de sanidade antes de Observação. Só a falha deu Procurado. A saída da narrativa não deslocou Agnes. | `524E8417 → 1628C78C` · 45 |
| 30300.3 · 30300 | **CdN 7/8 · Velma.** $2 por 4 de vida. Sem oferta de pagar com $0 ou $1. | `524E8417 → 1628C78C` · 45 |
| 30500.1 · 30500 | **CdN 3/8 · Hibb.** Recupera 1 de sanidade. Pode gastar $2 por mais 2, com nova escolha de alvo. | `9CDECCC3 → 98E7AA7E` · 46 |
| 30500.3 · 30500 | **CdN 3/8 · Velma.** A concentração de uma proficiência à escolha deveria preceder a oferta de $1 por 3 de vida. Base e Web omitiram a concentração. A oferta funcionou. | `9CDECCC3 → 98E7AA7E` · 46 |
| 30600.1 · 30600 | **CdN 4/8 · Hibb.** Recupera 2 de sanidade. Pode pagar $2 por mais 2, com nova escolha de alvo. | `4731236C → 9C43549B` · 47 |
| 30600.3 · 30600 | **CdN 4/8 · Velma.** $1 por 2 de vida. Recusar preservou o dinheiro. | `4731236C → 9C43549B` · 47 |
| 30700.1 · 30700 | **CdN 5/8 · Hibb.** Só pagar o couvert de $1 deu 3 de sanidade. | `743190F0 → 4844635D` · 48 |
| 30700.3 · 30700 | **CdN 5/8 · Velma.** Recupera 2 de vida antes da gorjeta. Só pagar $1 deu Abençoado. | `743190F0 → 4844635D` · 48 |
| 30800.3 · 30800 | **CdN 6/8 · Velma.** Recupera 2 de vida antes de Influência. Só o sucesso deu Torta de Cereja da Velma (42300). | `65EB0317 → 9A1F02A6` · 49 |
| 30900.1 · 30900 | **CdN 8/8 · Hibb.** $1 por 2 de sanidade. Recusar preservou o dinheiro. | `48101F8D → 8CE07EDB` · 50 |
| 60500.1 · 60500 | **SOT 2/2 · Hibb.** Aceitar Maculado deu 3 de sanidade. Recusar ou já possuir a condição impediu a recompensa. | `7F1AEC6F → 97647119` · 269 |
| 99800.3 · 99800 | **SdO 1/2 · Velma.** Pagar $1 deu Motivado antes de recuperar 2 de vida. Recusar impediu ambos. | `464C5BC8 → 1A69B5FA` · 406 |
| 99900.1 · 99900 | **SdO 2/2 · Hibb.** Pagar $2 deu 2 de sanidade e depois Motivado. Recusar impediu ambos. | `75197A7B → 1A0853E1` · 407 |

**Concentração perdida em `30500.3`.** As duas faces mandam concentrar uma proficiência antes de decidir sobre a refeição. Os dois saves trazem `fo 1 * 0` na abertura. O padrão em `tools/encontros_parser.py:167–175` não capturou “Concentre-se numa proficiência”. A abertura ficou vazia em `encontros.json` e no SQLite. O Web começou em `pay` e terminou sem concentração nas 24 resoluções por execução, incluindo pagamento, recusa voluntária e falta de dinheiro. Reconfirma o lote 06.

### Controles do jogo base

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 965300.1 · 39503 | **8/8 · Hibb.** Recupera 2 de sanidade. O presente de $1 permitiu recuperar mais 2 com nova escolha de alvo. | `AD6ACDD8 → 55B78AF0` · 497 |
| 965300.3 · 39503 | **8/8 · Velma.** $1 por 3 de vida. | `AD6ACDD8 → 55B78AF0` · 497 |
| 965400.1 · 39502 | **6/8 · Hibb.** Recupera 2 de sanidade antes da oferta de $1 para ficar Abençoado. | `AB06ABF7 → 55B78AF0` · 498 |
| 965400.3 · 39502 | **6/8 · Velma.** Recupera 2 de vida. Comprar a fatia por $1 permitiu recuperar mais 2 com nova escolha de alvo. | `AB06ABF7 → 55B78AF0` · 498 |
| 965500.1 · 39501 | **7/8 · Hibb.** $1 por 3 de sanidade. O comentário sobre não encontrar aliados não impediu curar um aliado próprio. | `2D29F358 → 55B78AF0` · 499 |
| 965500.3 · 39501 | **7/8 · Velma.** $1 por 3 de vida. | `2D29F358 → 55B78AF0` · 499 |
| 965600.1 · 39507 | **4/8 · Hibb.** $1 por 3 de sanidade. | `A0461FC7 → 55B78AF0` · 500 |
| 965600.3 · 39507 | **4/8 · Velma.** $1 por 3 de vida. | `A0461FC7 → 55B78AF0` · 500 |
| 965700.1 · 39506 | **3/8 · Hibb.** $1 por 2 de sanidade e Cão de Rua (565602). Recusar impediu ambos. | `3F5F79EC → 55B78AF0` · 501 |
| 965700.3 · 39506 | **3/8 · Velma.** $1 por 3 de vida. | `3F5F79EC → 55B78AF0` · 501 |
| 965800.3 · 39505 | **2/8 · Velma.** Recupera 2 de vida antes de Influência. Só o sucesso deu Atendente na Lanchonete (565607). | `D7511B93 → 55B78AF0` · 502 |
| 965900.1 · 39504 | **1/8 · Hibb.** Recupera 2 de sanidade uma única vez, sem custo ou teste. | `DAA3F2AE → 55B78AF0` · 503 |
| 965900.3 · 39504 | **1/8 · Velma.** Recupera 2 de vida antes de poder comprar um item comum da vitrine pela metade, arredondada para cima. Recusar a compra preservou a cura. | `DAA3F2AE → 55B78AF0` · 503 |
| 966000.1 · 39508 | **5/8 · Hibb.** Pagar $1 ou passar em Força deu 3 de sanidade. Sem dinheiro, restou testar. Falha causou 1 dano alocável, sem cura. | `FE6764B8 → 55B78AF0` · 504 |

### Fontes e validação

- **Originais.** Conferi visualmente os 34 trechos nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Consultei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Nas expansões usei GUID e CardID. Para o jogo base, o GUID isolado pode apontar para outra carta. Usei a conversão do Global EN 637–644 e conferi conteúdo e numeração na folha `55B78AF0`. As tabelas trazem os prefixos das imagens e as linhas de `encdat`. Os comandos coincidiram entre os saves. Há ruído de transcrição no texto EN, por exemplo “in re the door” em `965300.3`, onde a face diz “in through the door”. O custo e a cura estão preservados.
- **Base e Web.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. A função `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`, inclusive a omissão de `30500.3`. As 34 seções coincidiram com `encounter_sections.data` no SQLite em modo de leitura. O Web consulta primeiro as seções próprias da Zona Leste do jogo base em `server/sections.js:112–121` e depois `expansionSection`, conforme `server/encounters.js:78`.
- **Testes focados em memória.** Três execuções finais idênticas no Node 26.14.0. Cada uma comparou 68 planos, examinou 399 etapas de cura e terminou 923 resoluções em `approach_of_azathoth` com expansões. Coloquei cada encontro comum no topo da Zona Leste, isolei o engajamento e controlei rolagens, saldo, atraso, condição e ferimentos de Agnes e Arthur Johnson (565710). Todas as cartas voltaram ao fundo da vizinhança e o descarte de eventos ficou intacto. Em seis verificações adicionais com Tommy no mesmo espaço, o Web impediu Agnes de selecionar Arthur quando o aliado pertencia a Tommy.
- **Custos e alvos.** Por execução, 383 resoluções com pagamento de dinheiro, atraso ou condição, 253 recusas voluntárias de custo e 30 verificações de custo indisponível. Em 51 resoluções, duas curas sucessivas atingiram alvos distintos. Testei separadamente quatro compras na vitrine. A Enciclopédia em `30200.3` e o Revólver .38 em `965900.3` custaram $2 cada sobre o valor original de $3. Em `966000.1`, aloquei 1 dano a Agnes em dez falhas e a Arthur em sete. Ao atingir 3 danos, Arthur voltou ao fundo do baralho de aliados em três delas. Ver Guia de Referência PT em `private/rules.json`, regras 413.4, 419.5, 432.5, 434.7–8, 443.11 e 481.8–10. Sem navegador, suíte completa ou execução do TTS.
- **Próximo lote sugerido.** Revisar as curas opcionais dos encontros comuns do Centro e do Distrito Comercial, começando por `60300.1`, `99600.1`, `60600.2` e `100000.2`. Incluir `100100.2` e retomar os achados anteriores sobre a segunda cura e os efeitos após o teste.

## 28/12/2026 · Revisão da base e do cérebro · Lote 27 · Curas opcionais dos encontros comuns do Centro e do Distrito Comercial

**35 trechos de 34 cartas.** Examinei as 120 seções de 40 cartas comuns, incluindo as oito de Calada da Noite cadastradas como `Distrito Comercial Vizinhança (CdN)`. Encontrei 17 trechos de cura no Manicômio de Arkham, um na Praça da Independência e 17 no Clube do Tique-Taque. Em cinco, as duas faces permitem recusar a própria cura. O Web exigiu alvo nos cinco. O ensopado de `60600.2` também recupera o atributo errado em relação à carta inglesa. Apenas registro da revisão, sem correções.

### Cinco curas facultativas sem opção de recusa

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 60300.1 · 60300 | **SOT 2/2 · Manicômio.** Pode recuperar 2 de sanidade antes de decidir se paga $1 para concentrar duas proficiências, mesmo acima do limite. O Web exigiu alvo para liberar a oferta. Aceitar permitiu duas escolhas distintas sem descartar fichas. | `B1B2B4ED → 3C328689` · 267 |
| 99600.1 · 99600 | **SdO 1/2 · Manicômio.** Fica Abençoado antes de Determinação. Só o sucesso permite recuperar 2 de sanidade. O Web exigiu alvo nesse ramo. Na falha, descartou Abençoado e ficou Fatigado, sem cura. | `4E35D2F3 → E9C0D78E` · 404 |
| 60600.2 · 60600 | **SOT 1/2 · Clube.** A cura inicial é facultativa e independente da bebida de $1. O Web exigiu alvo e aplicou 2 de sanidade em cada etapa. EN indica 2 de vida pelo ensopado e 2 de sanidade pela bebida. Ver reprodução abaixo. | `5BCEAADA → C93D2139` · 270 |
| 100000.2 · 100000 | **SdO 1/2 · Clube.** Pode recuperar 1 de vida e 1 de sanidade no mesmo alvo antes de Observação. O Web exigiu alvo e preservou a cura nos dois resultados. Só o sucesso deu O Relógio Vermelho (90900), como nos dois saves. Reconfirma o lote 08. | `D361196A → 0698935C` · 408 |
| 100100.2 · 100100 | **SdO 2/2 · Clube.** Pode recuperar 2 de vida e depois aceitar Fatigado para recuperar 2 de sanidade. Só a segunda recusa funcionou. Foi possível mudar de alvo entre as curas. Estar Fatigado impediu pagar de novo, sem perder a cura inicial. | `F76F1BA6 → A3EEC3E3` · 409 |

- **Onde a recusa se perde.** As cinco duplas de faces usam “pode recuperar” e “may recover”. Em `tools/encontros_parser.py:344–369`, o passo `recuperar` registra quantidade e alvo sem marcar a escolha. `server/programs.js:196` gera `heal`. Em `server/encounters.js:265–269,611,761–770`, o Web oferece a investigadora mesmo ilesa e os aliados próprios com ferimentos compatíveis. Por execução, rejeitou `skip` em 48 de 48 tentativas, sendo 39 na abertura e 9 após sucesso em `99600.1`. Cinco ocorreram com Agnes ilesa e sem aliado.
- **Ensopado em `60600.2` · lote 01.** A imagem EN diz “may recover two health” para a sopa e “recover two sanity” para a bebida. A PT imprime sanidade duas vezes. Em `encdat` 270, EN começa com `hp 2 0 a` e PT com `hp 0 2 a`. Ambos dão `hp 0 2 a` após o gasto. A base e o Web seguem PT. Com Agnes a 2 de vida e 2 de sanidade e Arthur Johnson com 2 danos e zero horror, a primeira escolha só ofereceu Agnes. A sanidade dela passou de 2 para 4 e, pagando $1, para 6. A vida ficou em 2 e Arthur manteve os 2 danos. Pela face EN ele seria elegível na primeira etapa. A recusa do gasto funcionou separadamente.
- **Abençoado em `99600.1`.** Verifiquei a imagem do verso de 589700, prefixo `332BB8F9`. O limiar do teste passou a 4. Descartar a condição ao falhar é efeito da própria carta, conforme `server/abilities.js:273,347`. Fatigado é o efeito do encontro. O sucesso conservou Abençoado.
- **Automação do mod.** Pela leitura do Lua, `hp` com alvo investigador ou aliado chama o seletor sem habilitar recusa. Sem feridos elegíveis, a resolução prossegue. Com um elegível, o mod o escolhe automaticamente. Com vários, exige escolha. Ver Global PT 23151–23156, 24571–24591 e 29544, EN 29868–29873, 31288–31308 e 36261. A decisão de pagar é separada em PT 29761–29828 e EN 36478–36545.

### Divergências da base compensadas na partida

| Trecho | Evidência e comportamento |
|---|---|
| 60300.1 | As faces e o comando `fo 2 * 1` dos dois saves permitem exceder o limite. O passo e a operação canônica guardam a quantidade 2, sem o indicador de exceção. O Web relê o texto em `server/programs.js:30,211–213`. Em 14 pagamentos por execução, Agnes conservou Determinação e Força e acrescentou Conhecimento e Observação. Reconfirma o lote 06. |
| 65300.1 | Os dois saves trazem `hptodos 0 2`. A base e o plano pago só registram o gasto de $2. O Web aplica a terapia via `server/programs.js:155` e `server/encounters.js:394–401`. Após a primeira cura em Agnes, recusar deixou a sanidade dela em 3 e pagar elevou de 3 para 5. Pagando, o horror de Arthur passou de 2 para 0 e o de Delphinia Bell de 3 para 1. Tommy e Jenica Capra, aliada dele no mesmo espaço, ficaram intactos. Reconfirma o lote 05. |
| 961300.2 | PT e EN exigem descartar 1 concentração ao continuar bebendo. A base e os dois saves omitem o descarte. O Web oferece a escolha em `server/sections.js:133` e `server/encounters.js:679`. Em 14 pagamentos por execução, escolhi descartar Determinação e mantive Força. Recusar preservou ambas. Reconfirma o lote 06. |
| 962000.2 | A falha dá a opção de gastar $1 por 3 de vida. A base e a operação canônica de falha incluem o gasto e a cura sem a decisão intermediária. Os dois saves usam `opt`. O Web oferece pagamento ou recusa e bloqueia pagar sem saldo em `server/sections.js:139`. Sucesso deu a cura sem cobrança. Reconfirma o lote 02. |

### Demais trechos do Centro

Manicômio corresponde ao Manicômio de Arkham e Praça à Praça da Independência. CdN indica Calada da Noite, SOT indica Sob Ondas Tenebrosas e SdO indica Segredos da Ordem. A numeração é a impressa em cada baralho.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 64500.1 · 64500 | **CdN 6/8 · Manicômio.** $1 por 2 de sanidade. | `15EC23C1 → ECABC2B3` · 284 |
| 64600.1 · 64600 | **CdN 7/8 · Manicômio.** $2 por 3 de sanidade. | `A845D93D → FB1A3FDC` · 285 |
| 64700.1 · 64700 | **CdN 4/8 · Manicômio.** Recupera 2 de sanidade. Pode pagar $1 por mais 2, com nova escolha de alvo. | `D049ADCD → 62E3ABA8` · 286 |
| 64700.2 · 64700 | **CdN 4/8 · Praça.** Recupera 2 de sanidade antes de Observação. Só o sucesso deu Campeão de Bocha (44700). | `D049ADCD → 62E3ABA8` · 286 |
| 64900.1 · 64900 | **CdN 5/8 · Manicômio.** $2 por 3 de sanidade. | `0B99DE1F → 6338E9D2` · 288 |
| 65000.1 · 65000 | **CdN 2/8 · Manicômio.** Recupera 2 de sanidade antes de Influência. Só o sucesso deu Espelho Hipnótico (44000). | `9233A130 → 9EEF539E` · 289 |
| 65200.1 · 65200 | **CdN 1/8 · Manicômio.** Aceitar Maculado deu 4 de sanidade. Recusar ou já ter a condição impediu a recompensa. | `E7A0EADB → 18AF1042` · 291 |
| 65300.1 · 65300 | **CdN 3/8 · Manicômio.** Recupera 2 de sanidade para um alvo. A terapia de $2 recupera 2 para a investigadora e cada aliado próprio. | `853D66A8 → ACBB2F9F` · 292 |
| 99700.1 · 99700 | **SdO 2/2 · Manicômio.** Só pagar $1 deu 2 de sanidade e Motivado. | `D21BA607 → FE7CB16D` · 405 |
| 964500.1 · 39416 | **Base 2/8 · Manicômio.** $1 por 3 de sanidade. | `573183B4 → FA71AB37` · 489 |
| 964700.1 · 39414 | **Base 8/8 · Manicômio.** Recupera 2 de sanidade. Pode pagar $1 por mais 2 com nova escolha de alvo. | `21877498 → FA71AB37` · 491 |
| 964800.1 · 39417 | **Base 3/8 · Manicômio.** $1 por 3 de sanidade. | `A641EBC5 → FA71AB37` · 492 |
| 964900.1 · 39412 | **Base 1/8 · Manicômio.** Só a investigadora recupera 2 de sanidade antes de Observação. Só o sucesso deu Daniel Chesterfield (565620). | `BCBE2C38 → FA71AB37` · 493 |
| 965000.1 · 39418 | **Base 7/8 · Manicômio.** $2 por 3 de sanidade apenas para a investigadora e Abençoado. | `55A05740 → FA71AB37` · 494 |
| 965100.1 · 39419 | **Base 6/8 · Manicômio.** $1 por 3 de sanidade. | `3D27C950 → FA71AB37` · 495 |
| 965200.1 · 39420 | **Base 5/8 · Manicômio.** Recupera 2 de sanidade. Sucesso em Influência ou pagar $1 deu mais 2, com nova escolha de alvo. Falha preservou a primeira cura. | `127FDCEB → FA71AB37` · 496 |

### Demais trechos do Distrito Comercial · Clube do Tique-Taque

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 31100.2 · 31100 | **CdN 1/8.** Recupera 2 de vida e 2 de sanidade no mesmo alvo antes de Determinação. Só a falha causou atraso. | `111ED8F6 → 0CC03ADB` · 52 |
| 31200.2 · 31200 | **CdN 2/8.** Recupera 2 de sanidade. Pode pagar $1 por 2 de vida com nova escolha de alvo. | `C9A236E9 → B621F2EE` · 53 |
| 31300.2 · 31300 | **CdN 3/8.** Recupera 2 de sanidade antes da oferta de $2 para ficar Abençoado. | `97113C9D → 1C7A4D98` · 54 |
| 31500.2 · 31500 | **CdN 5/8.** $2 por 2 de vida e 2 de sanidade no mesmo alvo. | `A304ABB9 → 872A0A6A` · 56 |
| 31700.2 · 31700 | **CdN 7/8.** $1 por 2 de vida e 2 de sanidade no mesmo alvo. | `120D402A → 03EB3A2B` · 58 |
| 31800.2 · 31800 | **CdN 8/8.** $2 por 2 de vida e 2 de sanidade no mesmo alvo. | `74C4E14A → A5E0A04B` · 59 |
| 60700.2 · 60700 | **SOT 2/2.** Aceitar atraso deu 2 de vida e 2 de sanidade no mesmo alvo. Atraso prévio impediu pagar. | `A6B6723E → 5B0792DD` · 271 |
| 961300.2 · 1719 | **Base 4/8.** Recupera 2 de sanidade. $1 dá mais 2 apenas à investigadora e exige descartar uma concentração. | `1BA1DE79 → 7DBB73E4` · 457 |
| 961400.2 · 1718 | **Base 5/8.** Recupera 1 de vida e 1 de sanidade no mesmo alvo antes da oferta de $2 para ficar Abençoado. | `9EE826B6 → 7DBB73E4` · 458 |
| 961500.2 · 1717 | **Base 7/8.** $1 por 3 de sanidade só para a investigadora e uma concentração normal. No limite, troquei Força por Conhecimento e mantive Determinação. | `99C1D95F → 7DBB73E4` · 459 |
| 961600.2 · 1712 | **Base 3/8.** $1 por 2 de vida e 2 de sanidade no mesmo alvo. | `279D31B9 → 7DBB73E4` · 460 |
| 961700.2 · 1716 | **Base 8/8.** Recupera 3 de vida antes de pagar $1 ou testar Influência. Sem saldo, restou testar. Falha causou 2 danos alocáveis. | `19B477D8 → 7DBB73E4` · 461 |
| 961900.2 · 1714 | **Base 1/8.** $1 por 2 de vida e 2 de sanidade no mesmo alvo. | `68A7FBFD → 7DBB73E4` · 463 |
| 962000.2 · 1713 | **Base 2/8.** Sucesso em Observação deu 3 de vida. Na falha, só pagar $1 deu a cura. | `DAF5DF79 → 7DBB73E4` · 464 |

### Fontes e validação

- **Originais.** Conferi os 35 trechos e a numeração nas faces PT de `private/biblioteca/faces` e no cache EN do TTS. Cruzei os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Usei GUID e CardID nas expansões e o mapeamento do Global EN 605–612 e 629–636 para o jogo base. As tabelas indicam os prefixos das imagens e as linhas de `encdat`. A única diferença de comandos entre os dois saves nos 35 trechos foi a cura inicial de `60600.2`.
- **Integridade.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. A função `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. As 35 seções coincidiram com `encounter_sections.data` no SQLite aberto somente para leitura. No Web, `server/encounters.js:78` consulta primeiro as seções próprias de `server/sections.js:102–110,132–140` e depois `expansionSection`.
- **Testes focados em memória.** Três execuções finais idênticas no Node 26.14.0. Por execução, 72 planos, 453 etapas de cura e 1.028 resoluções na matriz principal de `approach_of_azathoth` com expansões. Preparei a carta no topo da respectiva vizinhança e controlei a rolagem, o saldo, as condições, a concentração e os ferimentos de Agnes e Arthur Johnson (565710). Todas as cartas comuns voltaram ao fundo do baralho local e o descarte de eventos permaneceu intacto. Testes adicionais cobriram a terapia de grupo, o ensopado com aliado apenas ferido, o limiar de Abençoado e a rejeição do aliado de Tommy nas cinco curas facultativas.
- **Custos e alvos.** Por execução, 441 resoluções com pagamento, 294 recusas voluntárias de custo e 37 verificações de custo indisponível. Em 75 resoluções, curas sucessivas atingiram alvos diferentes. Nas falhas de `961700.2`, testei os 2 danos em Agnes em 15 casos e a alocação parcial ou total a Arthur em 21. Em cinco, Arthur atingiu 3 danos e voltou ao fundo do baralho de aliados. Ver Guia de Referência PT em `private/rules.json`, regras 413.4, 419.5, 431.9–10, 432.5, 434.7–8, 443.11 e 481.8–10. Sem navegador, suíte completa ou execução do TTS.
- **Próximo lote sugerido.** Revisar as curas opcionais dos encontros comuns da Ribeira, Zona Sul e Cidade Alta, começando por `61300.1`, `61400.3`, `61500.2` e `61600.2`. Incluir `100800.2` e `101100.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 28 · Curas opcionais da Ribeira, Zona Sul e Cidade Alta

**Seis curas facultativas viraram obrigatórias.** Examinei 180 seções das 60 cartas comuns das três vizinhanças. As faces PT e EN concordam nos seis casos, quatro na abertura e dois após uma condição. O Web exigiu um alvo em todos eles. Também encontrei um erro na entrada de Maeve Chapman, uma escolha perdida entre Coveiro e cura e uma inversão na chegada do Cão de Caça. Sem correções.

Dos 54 trechos de cura em 40 cartas, 4 são da Ribeira, 33 da Zona Sul e 17 da Cidade Alta. A escolha de **receber** uma cura é distinta de escolher **quem** a recebe e de aceitar **um custo** para obter o benefício. O Guia de Referência PT em `private/rules.json`, regras 400.1d–i e 443.8–9, distingue custo, condição, resultado e escolha. A regra 413.4 trata da recuperação do aliado.

### Seis recusas ausentes

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 61300.1 · 61300 | **SOT 2/2 · Caverna Negra.** Receba um feitiço antes de testar Conhecimento. Só no sucesso você ou um aliado pode recuperar 1 de sanidade. Web entregou o feitiço nos dois ramos, exigiu alvo no sucesso e deu Maculado na falha. | `03CDB359 → 7ED65C14` · 277 |
| 61400.3 · 61400 | **SOT 1/2 · Igreja Sul.** Pode recuperar 2 de sanidade antes de decidir se doa $1. A recusa da cura deveria liberar a oferta. Web exigiu alvo, depois aceitou recusar a doação. Pagar permitiu concentrar 1 acima do limite, efeito ausente no cérebro e preservado no Web pelo programa específico do lote 06. | `0C213D81 → D1B371A1` · 278 |
| 61500.2 · 61500 | **SOT 2/2 · Pensão da Ma.** Pode recuperar 3 de vida antes de Determinação. A escolha independe do teste. Web exigiu alvo para prosseguir, manteve a cura em ambos os resultados e aplicou Maculado só na falha. | `A4678922 → 7C8509FE` · 279 |
| 61600.2 · 61600 | **SOT 1/2 · Hospital de Sta. Maria.** Escolha entre testar Influência e pagar $1. Passar ou pagar permite recuperar 4 de vida. Web exigiu alvo em ambos os ramos e encerrou sem cura na falha. Sem dinheiro, só ofereceu o teste. A recusa ausente vem depois de passar ou pagar. | `E550AA26 → F887A6AF` · 280 |
| 100800.2 · 100800 | **SdO 1/2 · Pensão da Ma.** Pode recuperar 2 de vida e, independentemente disso, gastar $1 por 2 de vida e Motivado. Web exigiu a primeira cura. Deixou recusar a compra ou pagar e mudar de alvo. Só o pagamento deu Motivado. | `43F91090 → 1BE95D77` · 416 |
| 101100.2 · 101100 | **SdO 2/2 · Hospital.** Pode recuperar 2 de vida antes de Observação. Web exigiu alvo antes da rolagem e preservou a cura nos dois ramos. Só o sucesso deu Abençoado. | `BE2D1B0A → CADEC3F8` · 419 |

- **Onde a escolha se perde.** As transcrições conservam “pode recuperar” e as faces EN trazem “may recover”. Em `tools/encontros_parser.py:344–369`, a operação registra vida, sanidade e alvo, sem a escolha. Nos seis casos, `recuperar` perdeu essa informação na abertura ou no desfecho. No Web, `server/programs.js:151,196` produz `heal`. Em `server/encounters.js:265–269,611,761–770`, a lista oferece a própria investigadora e, quando aplicável, aliados seus com o dano ou horror correspondente.
- **Reprodução.** Por execução, o Web rejeitou `skip` com “Escolha indisponível” nas 80 tentativas, 46 iniciais e 34 após sucesso ou pagamento. Em 14 dessas etapas ninguém precisava de cura e ainda foi preciso escolher Agnes. Em 7 outras, só Arthur precisava da cura e o Web aceitou escolher Agnes já no máximo. Isso permite avançar sem efeito nesse estado, mas não permite recusar quando ambos estão feridos. O aliado de Tommy no mesmo espaço foi rejeitado nos seis encontros.
- **Mod original.** Os dois saves usam `hp … a` sem opção de recusa. O Global PT 29542–29544 chama o seletor de 24570–24591. Sem alvo elegível, segue adiante. Com um alvo, aplica automaticamente. Com vários, exige a escolha (23150–23156). EN 36259–36261, 31287–31308 e 29867–29873. A leitura do Lua distingue esse comportamento da seleção permanente de Agnes no Web.

### Outras divergências confirmadas nas duas faces

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 35400.2 · 35400 | **CdN 4/8 · Hospital.** Após curar 2 de vida em você ou num aliado, Maeve Chapman (43400) só se junta se **você ainda tiver dano**. O cérebro e os dois saves encadeiam cura e carta sem condição (`hp 2 0 a` seguido de `es 43400`). O Web entregou Maeve nas 16 resoluções, inclusive nas 6 em que Agnes terminou com 6/6. | `BB307A0C → B6135B1C` · 93 |
| 966700.3 · 39801 | **Base 8/8 · Cemitério.** Candidatar-se dá Coveiro (565614). Só quem recusa a vaga recupera 1 de sanidade em si ou num aliado. Cérebro e saves juntam os dois efeitos imediatos. O Web separou corretamente as opções em `server/sections.js:130`. | `FB537204 → 28FBBE5F` · 511 |
| 967500.2 · 40002 | **Base 4/8 · Pensão.** A oferta de $1 por 3 de vida precede a chegada incondicional do Cão de Caça (565615). Cérebro, saves e Web antecipam o cão para a abertura. No Web ele já estava na mão antes da resposta e permaneceu tanto ao pagar quanto ao recusar. A divergência é na ordem. | `720BDA0B → DBD68913` · 519 |

Em `35400.2`, Agnes com 4/6 passou a 6/6 e mesmo assim recebeu Maeve. Com 3/6 passou a 5/6 e recebeu a carta corretamente. Também foi possível curar Arthur com Agnes ilesa e ainda ganhar Maeve. O Global PT 29272–29282 e o EN 35989–35999 verificam a posse da carta especial, sem verificar o dano restante. O Web executa a sequência imediata de `server/programs.js:272–275`.

### Ribeira · Armazém

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 33500.2 · 33500 | **CdN 1/8.** Recupera 1 de sanidade antes da compra opcional de itens comuns. Comprar zero, um ou dois itens preservou a cura inicial. | `9BF05913 → B9FEB054` · 76 |
| 33900.2 · 33900 | **CdN 5/8.** Recupera 1 de sanidade por item comum comprado. Com zero, uma e duas compras, Web concedeu 0, 1 e 1 em vez de 0, 1 e 2. O cérebro fixa 1 e `server/encounters.js:569` aplica o efeito uma vez. O Lua multiplica por quantidade em `hpv` (PT 29555–29558, EN 36272–36275). Reconfirma o lote 05. | `8BED49EB → D2C9BEB9` · 80 |

### Zona Sul · Pensão da Ma

Nas tabelas de controle, os valores são os das faces. Quando o Web diverge, a linha descreve o resultado observado. Salvo indicação em contrário, o alvo da recuperação é você ou um aliado seu e a oferta de pagamento pode ser recusada.

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 34300.2 · 34300 | **CdN 1/8.** Recupera 2 de vida antes da carona de $1. Testei recusar e, pagando, permanecer, ir à Igreja Sul ou ao Armazém. A contagem de distância para Stella continua documentada no lote 13. | `977B0915 → D874CB0D` · 83 |
| 34400.2 · 34400 | **CdN 2/8.** Recupera 1 de vida antes de poder pagar $1 por 2 de vida. | `22BD722D → 3B022D14` · 84 |
| 34500.2 · 34500 | **CdN 3/8.** Fica Abençoado antes da oferta de $1 por 2 de vida, mesmo se recusar. | `71B75FBB → 2087B278` · 85 |
| 34600.2 · 34600 | **CdN 4/8.** Recupera 2 de vida. Pode ficar atrasado para receber a Torta de Maçã da Ma (43500). Já atrasado, conservou a cura e não recebeu a torta. | `04F40AD6 → F447A896` · 86 |
| 34800.2 · 34800 | **CdN 6/8.** $1 por 3 de vida. | `1300A97B → 5640F020` · 88 |
| 34900.2 · 34900 | **CdN 7/8.** $1 por 2 de vida. | `0DAC90D1 → D0CE26BC` · 89 |
| 41400.2 · 41400 | **CdN 8/8.** $1 por 2 de vida e depois **pode** concentrar 1 acima do limite. Web respeitou o limite excepcional e recusou pular a concentração. Cérebro sem a escolha nem a exceção, Lua com a exceção. Lote 06. | `FBE959E8 → 03216D92` · 164 |
| 61400.2 · 61400 | **SOT 1/2.** Pode ficar Maculado por 3 de vida. Já Maculado, só pôde recusar. | `0C213D81 → D1B371A1` · 278 |
| 100900.2 · 100900 | **SdO 2/2.** Pode ficar Fatigado por 4 de vida. Já Fatigado, só pôde recusar. | `5539C052 → 6612930B` · 417 |
| 966900.2 · 40007 | **Base 7/8.** $1 por 3 de vida. | `DF99117D → DBD68913` · 513 |
| 967100.2 · 40005 | **Base 8/8.** $2 por 3 de vida só para o investigador e Abençoado. $1 foi insuficiente. | `69F718FF → DBD68913` · 515 |
| 967200.2 · 40001 | **Base 1/8.** Recupera 2 de vida, vai para uma rua adjacente e fica atrasado. Cérebro e Web omitem o movimento. Agnes ficou atrasada na pensão nas 16 resoluções. Os dois saves incluem o movimento entre cura e atraso (`mvr`). Lote 12. | `89701B52 → DBD68913` · 516 |
| 967300.2 · 40006 | **Base 5/8.** Recupera 2 de vida antes da oferta de $1 por 2 de vida. Alvos independentes. | `F26075C0 → DBD68913` · 517 |
| 967400.2 · 40003 | **Base 2/8.** Recupera 2 de vida antes da segunda porção de $1 por 2 de vida. Alvos independentes. | `E9394BEF → DBD68913` · 518 |
| 967600.2 · 40004 | **Base 3/8.** $1 por 3 de vida. | `1D0EA3F3 → DBD68913` · 520 |

### Zona Sul · Igreja Sul

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 34300.3 · 34300 | **CdN 1/8.** Recupera 2 de sanidade antes de poder pagar $1 por 2 de sanidade. | `977B0915 → D874CB0D` · 83 |
| 34400.3 · 34400 | **CdN 2/8.** $1 por 3 de sanidade. | `22BD722D → 3B022D14` · 84 |
| 34500.3 · 34500 | **CdN 3/8.** Recupera 2 de sanidade e pode ficar atrasado por mais 2. O cérebro só registra o atraso na segunda etapa. O Lua prevê ambas as curas e o Web aplicou as duas. Já atrasada, Agnes conservou apenas a primeira. Lote 05. | `71B75FBB → 2087B278` · 85 |
| 34900.3 · 34900 | **CdN 7/8.** Pode concentrar 1 antes de decidir se paga $1 por 2 de sanidade. Web exigiu concentração para chegar à oferta. O passo inicial do cérebro também perdeu a recusa. Lote 06. | `0DAC90D1 → D0CE26BC` · 89 |
| 41400.3 · 41400 | **CdN 8/8.** Teste de Determinação. Sucesso recupera 4 de sanidade, falha encerra sem cura. | `FBE959E8 → 03216D92` · 164 |
| 61500.3 · 61500 | **SOT 2/2.** Pode ficar Maculado por 3 de sanidade. Já Maculado, só pôde recusar. | `A4678922 → 7C8509FE` · 279 |
| 100900.3 · 100900 | **SdO 2/2.** Fica Motivado antes da oferta de $1 por 2 de sanidade, mesmo se recusar. | `5539C052 → 6612930B` · 417 |
| 966900.3 · 40007 | **Base 7/8.** O investigador recupera 4 de sanidade e fica atrasado antes de Determinação. Só no sucesso concentra 1. Essa concentração falta no cérebro e está presente no Web e no Lua. Lote 06. | `DF99117D → DBD68913` · 513 |
| 967000.3 · 40008 | **Base 6/8.** $1 por 3 de sanidade. | `B322B9B0 → DBD68913` · 514 |
| 967100.3 · 40005 | **Base 8/8.** $1 por 3 de sanidade. | `69F718FF → DBD68913` · 515 |
| 967200.3 · 40001 | **Base 1/8.** $1 por 3 de sanidade. | `89701B52 → DBD68913` · 516 |
| 967300.3 · 40006 | **Base 5/8.** $1 por 3 de sanidade. | `F26075C0 → DBD68913` · 517 |
| 967400.3 · 40003 | **Base 2/8.** Só o investigador recupera 2 de sanidade e fica Abençoado. | `E9394BEF → DBD68913` · 518 |
| 967500.3 · 40002 | **Base 4/8.** Recupera 2 de sanidade sem custo. | `720BDA0B → DBD68913` · 519 |

### Cidade Alta · Hospital de Sta. Maria

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 35100.2 · 35100 | **CdN 1/8.** Aparece uma pista antes da oferta de $1 por 3 de vida. Recusar preservou a pista. | `86F201C2 → 78524B2C` · 90 |
| 35200.2 · 35200 | **CdN 2/8.** Recupera 2 de vida antes da oferta de $1 por 2 de vida. | `CD50C16F → EDAF8548` · 91 |
| 35500.2 · 35500 | **CdN 5/8.** $1 por 2 de vida. | `5645EA36 → B9ACE163` · 94 |
| 35600.2 · 35600 | **CdN 6/8.** $1 por 3 de vida. | `59865793 → B4BDA27A` · 95 |
| 35700.2 · 35700 | **CdN 7/8.** Recupera 1 de vida e pode gastar $1 por mais 3. Cérebro só registra o gasto na segunda etapa. O Lua prevê as duas curas e o Web aplicou ambas, inclusive a alvos diferentes. Lote 05. | `C6DFD105 → 227384B7` · 96 |
| 35800.2 · 35800 | **CdN 8/8.** $2 por 4 de vida. Saldo de $0 ou $1 deixou apenas a recusa. | `B6E7BD6C → 802DCBAD` · 97 |
| 61700.2 · 61700 | **SOT 2/2.** Ficar Maculado para recuperar 1 de vida pessoal e concentrar todas as proficiências acima do limite. Cérebro e Lua reduzem a concentração a 1. Web aplicou as cinco. Lote 06. | `E87D7275 → 7AC94843` · 281 |
| 101000.2 · 101000 | **SdO 1/2.** $1 para ficar Motivado e recuperar 2 de vida. Recusar impediu os dois benefícios. | `00C9479B → 6E756CAC` · 418 |
| 967700.2 · 40207 | **Base 7/8.** $1 por 3 de vida. | `8B985365 → 6EA1E468` · 521 |
| 967900.2 · 40204 | **Base 5/8.** $1 por 3 de vida. | `63327038 → 6EA1E468` · 523 |
| 968000.2 · 40203 | **Base 4/8.** Recupera 2 de vida. Depois pode gastar 1 pista **ou** 1 espólio para pôr 1 pista do banco na ficha do cenário. Cérebro lista os dois gastos e perde a pista de cenário. Lua e Web separam as opções. Testei ambos os recursos, cada um sozinho e nenhum. Lote 03. | `E58E803A → 6EA1E468` · 524 |
| 968100.2 · 40205 | **Base 3/8.** Recupera 2 de vida e testa Influência ou paga $1. Sucesso ou gasto concede outros 2, com nova seleção. Falha preservou a primeira cura. | `AE0CADEF → 6EA1E468` · 525 |
| 968200.2 · 40201 | **Base 1/8.** Recupera 2 de vida antes da oferta de $1 por outros 2. | `0ABD2EDB → 6EA1E468` · 526 |
| 968300.2 · 40202 | **Base 2/8.** Testa Influência ou paga $1. Sucesso ou gasto concede 3 de vida. Falha encerrou sem cura. | `28163584 → 6EA1E468` · 527 |

### Fontes e validação

- **Identificação.** Conferi os 54 trechos e a numeração impressa nas faces PT de `private/biblioteca/faces` e nas faces EN do cache local do Tabletop Simulator. Em `967200.2`, “Zona Sul nº 2” no lote 12 e a marca impressa **1/8** nas duas faces referem-se ao mesmo par de imagens. Use os CardIDs e prefixos de imagem da tabela para localizar as cartas.
- **Saves.** Cruzei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json` por CardID e GUID nas expansões e pelo mapeamento do Global EN 616, 621–628 e 645–652 no jogo base. As linhas de `encdat` coincidem nos dois saves. Os comandos de cura e os demais campos mecânicos comparados coincidem nas 54 seções. A busca nas 180 seções encontrou o mesmo conjunto de curas no texto e nas instruções Lua.
- **Integridade.** Em leitura, conferi `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar as 54 seções com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. Os 54 registros de `encounter_sections.data` no SQLite aberto em modo de leitura coincidiram com o JSON. A concordância entre as cópias mantém os erros de interpretação descritos acima.
- **Testes focados em memória.** Três execuções finais idênticas no Node 26.14.0. Por execução, 106 planos, 822 etapas de cura e 1.719 resoluções na matriz principal. Usei `feast_for_umordhoth` com expansões por reunir as três vizinhanças. Preparei cada carta no topo do baralho local, controlei rolagens, saldo, condições e ferimentos de Agnes e Arthur Johnson (565710) e verifiquei as opções e os efeitos via `apply` e `view`. Todas as cartas comuns voltaram ao fundo e o descarte de eventos permaneceu intacto. Ver regras 419.5, 431.9–10, 432.5 e 443.11.
- **Controles.** Em 110 resoluções as curas sucessivas atingiram alvos distintos. Testei 43 situações em que o custo estava indisponível, incluindo falta de dinheiro, atraso e condição já adquirida. A vitrine foi controlada com Revólver .38 e Analgésicos. Os resultados reproduzem o comportamento atual, inclusive as divergências. Sem navegador, execução do TTS ou suíte completa. Apenas este registro em `PROGRESS.md` foi acrescentado.
- **Próximo lote sugerido.** Revisar as curas opcionais dos encontros comuns de Kingsport Central, Os Umbrais e Recife do Diabo, começando por `62000.1`, `972200.1`, `972400.1` e `94900.3`. Incluir `973100.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 29 · Curas opcionais de Kingsport Central, Os Umbrais e Recife do Diabo

**Cinco curas facultativas exigiram um alvo no Web.** Examinei as 66 seções de 22 cartas comuns (8 de Kingsport Central, 6 dos Umbrais e 8 do Recife). Dez trechos em nove cartas contêm cura. Em cinco, a cura em si pode ser recusada. Nos outros cinco, a escolha é aceitar o custo. As faces PT e EN concordam sobre essa distinção. Apenas registro da revisão, sem correções.

### Curas que o jogador pode recusar

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 62000.1 · 62000 | **Hospital Congregacional 8/8.** Pode recuperar 2 de vida antes da oferta de $1 por mais 2. Web exigiu alvo para a primeira cura, depois deixou recusar a oferta. Pagando, foi possível escolher outro alvo em 10 resoluções. O cérebro cobra $1 e perde a segunda cura. Os saves e o programa próprio do Web conservam as duas. Reconfirma o lote 05. | `7464C056 → F30AC9B6` · 283 |
| 972200.1 · 61805 | **Hospital 6/8.** Pode recuperar 2 de vida. Depois pode pagar $1 para receber 1 espólio. São duas decisões independentes. O Web exigiu alvo antes de liberar a oferta, inclusive com $0. Só o pagamento concedeu o espólio. Recusar a cura deveria permitir prosseguir até a oferta. | `081606EE → 11F71DA1` · 566 |
| 972400.1 · 61803 | **Hospital 4/8.** Pode pagar $1. Se pagar, recebe 1 espólio e pode recuperar 2 de vida. O Web aceitou recusar o pagamento e encerrou sem ambos os benefícios. Pagando, o dinheiro já havia saído e o espólio já estava creditado quando o Web bloqueou a recusa da cura. A recusa nessa etapa deve preservar a transação. | `C8423127 → 11F71DA1` · 568 |
| 94900.3 · 94900 | **Passagem Selvagem 1/6.** Pode mover antes de Conhecimento. Só o sucesso permite recuperar 1 de vida e 1 de sanidade no mesmo alvo. O cérebro conserva a escolha do movimento e perde a da cura. Web testou após permanecer, andar um espaço ou ir à outra passagem. Exigiu alvo no sucesso e manteve o destino na falha. Reconfirma o lote 14. | `873E3325 → 935D6753` · 365 |
| 973100.2 · 61811 | **Recife 4/8 · Acelerar até o Porto.** Após a pista da abertura e a escolha, passar em Determinação permite recuperar 3 de sanidade. O sucesso está vazio no cérebro. O programa próprio do Web recupera os 3, mas exige alvo. Falhar causou 1 dano e 1 horror alocáveis. Reconfirma o lote 05. | `D189756B → 11F71DA1` · 575 |

**Diferença entre as duas ofertas de espólio.** Em `972200.1`, a cura antecede a compra. Em `972400.1`, o pagamento é requisito para a cura e o espólio é garantido. Os dois saves distinguem a ordem com `i = hp 2 0 a` e `p = sp+ 1` na primeira, e `p = sp+ 1, hp 2 0 a` na segunda. Começando com zero ou um espólio, o Web creditou exatamente um ao pagar em cada carta. A expressão “mais um espólio” na face PT de `972400.1` corresponde a “gain one remnant” na EN.

### Controles de custo, alvo e sequência

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 972100.1 · 61806 | **Hospital 7/8.** Pode ficar atrasado para recuperar 3 de vida em si ou num aliado. O cérebro só guarda o atraso. Web e Lua preservam a cura. Já atrasada, Agnes só pôde recusar. Lote 05. | `9678FBCF → 11F71DA1` · 565 |
| 972300.1 · 61802 | **Hospital 3/8.** Pode receber Pacto Obscuro para recuperar toda a própria vida e sanidade. O cérebro só guarda a condição. Lua e Web representam a cura total com 99 em ambos os atributos. Agnes passou de 1/1 a 6/6 e Arthur conservou 2 danos e 2 horrores. Com Pacto prévio, o custo foi bloqueado. Lote 05. | `DAF352E8 → 11F71DA1` · 567 |
| 972600.1 · 61800 | **Hospital 1/8.** Recebe Morte (62300) antes da oferta de $1 por 2 de vida. A carta permaneceu com Agnes ao recusar ou sem dinheiro. Pagando, a cura pôde ir a um aliado. | `483F142C → 11F71DA1` · 570 |
| 95200.1 · 95100 | **Portal Decrépito 3/6.** $1 por 1 de vida. Web permitiu recusar, bloqueou o gasto sem saldo e aplicou a cura apenas ao alvo escolhido. | `DD25FD2C → 66A496EA` · 368 |
| 95200.2 · 95100 | **Caminho Oculto 3/6.** 1 espólio por 1 de vida e 1 de sanidade no mesmo alvo. Web aceitou aliado com apenas dano ou apenas horror, respeitou os limites e bloqueou o gasto sem espólio. | `DD25FD2C → 66A496EA` · 368 |

### Onde as interpretações divergem

- **Regra e transcrição.** O Guia de Referência PT em `private/rules.json`, regras 400.1d–i e 443.8–9, distingue custo, condição e escolha. As regras 413.4, 434.10 e 460.10 tratam da recuperação de aliados. As faces PT já trazem “recupe” em `62000.1` e `972100.1`, e “três sanidades” em `973100.2`. As faces EN e os comandos `hp` confirmam quantidades e alvos. “Recuperar os sentidos” em `972400.3` é narrativo.
- **Cérebro.** `tools/encontros_parser.py:344–369` reconhece formas específicas de recuperar seguidas de número e “de vida” ou “de sanidade”. Perde “recupe”, “pontos adicionais de vida”, “toda a sua vida e sanidade” e “três sanidades”. Ao reconhecer a recuperação, guarda os atributos e o alvo sem registrar a recusa. Das cinco curas facultativas, quatro têm quantidade e alvo sem a escolha, e uma desaparece por completo (`973100.2`). As outras perdas de cura são a segunda de `62000.1` e as de `972100.1` e `972300.1`.
- **Web.** `server/programs.js:88,153,171,173` repõe as quatro curas ausentes. A conversão geral da linha 196 e os programas próprios produzem `heal`. `server/encounters.js:265–269,611,761–770` oferece sempre a investigadora, filtra os aliados próprios pelo ferimento pertinente e rejeita `skip` com “Escolha indisponível”. Em `972400.1`, o crédito do espólio ocorre na linha 520 antes dessa seleção.
- **Mod.** Nos dois saves, `hp … a` encaminha ao seletor sem habilitar a recusa. Sem feridos ele prossegue, com um alvo elegível o escolhe automaticamente e com vários exige a decisão. Ver Global PT 29542–29545, 24566–24591 e 23148–23156, EN 36259–36262, 31283–31308 e 29865–29873. A sequência de abertura, teste e pagamento aparece em PT 29759–29767 e 29828, EN 36476–36484 e 36545. Análise estática do Lua.

### Fontes e validação

- **Originais.** Comparei visualmente as nove faces PT de `private/biblioteca/faces` e as nove EN do cache do TTS com `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Usei o mapeamento do Global EN 813, 849–855 e 1036–1039. A face PT 95200 corresponde à EN 95100 (3/6). A EN 95200 mostra a carta 4/6. O número e o GUID isolados induzem ao pareamento errado. Os comandos mecânicos dos dez trechos coincidem nos saves.
- **Base.** Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral` nos dez trechos e nas duas outras seções de 973100. Nos 12 casos, `parse_section` reproduziu abertura e desfechos de `encontros.json`, e `encounter_sections.data` coincidiu no SQLite aberto em leitura. A busca textual e a de comandos de cura nos dois saves localizaram os mesmos dez trechos entre as 66 seções.
- **Matriz final.** Três execuções idênticas no Node 26.14.0, cada uma com 20 planos, 148 etapas de cura e 391 resoluções. A matriz inicial de 384 foi ampliada com sete resoluções partindo de zero espólios. O Web rejeitou as 81 tentativas de recusar curas facultativas, respectivamente 12, 13, 12, 33 e 11 na ordem da primeira tabela. Em 33 havia dois alvos feridos, em 7 apenas Arthur precisava da cura e em 14 ninguém precisava dela. A seleção do aliado de Tommy no mesmo espaço foi rejeitada nos cinco encontros. Testei ainda 97 recusas voluntárias de custo e 8 custos indisponíveis.
- **Recife.** A pista apareceu antes das duas opções. Nas 35 falhas de Acelerar até o Porto, 24 tiveram alocação parcial ou integral a Arthur Johnson (565710). Em 10, ele atingiu 3 de dano ou horror e voltou ao fundo do baralho. Nas 22 resoluções de Fazer Barricadas nas Escotilhas, sucesso concedeu uma curiosidade e falha causou atraso, sem cura. As cartas comuns voltaram ao fundo do respectivo baralho e o descarte de eventos permaneceu intacto.
- **Montagem e limites.** Usei `the_pale_lantern`, `dead_cry_out` e `tyrants_of_ruin` em memória, com a carta no topo, rolagens controladas e verificação via `apply` e `view`. Quando Arthur saiu como transeunte, troquei-o por outro aliado na preparação. Para `94900.3`, simulei duas Passagens Selvagens no mapa em memória. O teste valida as decisões nessa montagem. A disponibilidade natural dessas peças e a abertura na passagem numerada continuam fora dessa validação. Sem navegador, execução do TTS ou suíte completa. Apenas este registro foi acrescentado.
- **Próximo lote sugerido.** Curas opcionais da Costa e da Vila de Innsmouth, começando por `973500.2`, `973600.2`, `973900.2` e `974000.2`. Incluir `974500.2`, `974700.2`, `974800.2`, `974900.2` e `975000.2`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 30 · Curas opcionais da Costa e da Vila de Innsmouth

**Dez decisões de cura facultativa em nove cartas exigiram um alvo no Web.** Em `973900.2`, o jogo também impediu curar um aliado elegível. Examinei 48 seções de 16 cartas comuns, oito de cada vizinhança. Onze trechos contêm 14 efeitos de cura. As duas faces permitem recusar a própria cura em dez deles. Nos quatro restantes a escolha é pagar pelo benefício. Sem correções.

### Costa de Innsmouth · Hospedaria Gilman

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 973500.2 · 61819 | **4/8.** Pode gastar 1 espólio para ouvir as histórias. Se gastar, você ou um aliado **pode** recuperar 3 de sanidade. Web aceitou recusar o custo e bloqueou o pagamento sem espólio. Após o gasto exigiu alvo. A segunda recusa deve preservar o gasto. | `D980E1D0 → 11F71DA1` · 579 |
| 973600.2 · 61822 | **7/8.** Duas curas facultativas de 2 de sanidade. A primeira antecede Influência. A segunda ocorre apenas no sucesso. Web bloqueou 11 recusas antes do teste e 16 depois de passar. A falha manteve a primeira cura. No sucesso foi possível mudar de alvo. | `92D0960D → 11F71DA1` · 580 |
| 973900.2 · 61821 | **6/8.** Só no sucesso de Influência você ou seu aliado pode recuperar 3 de sanidade. Cérebro, Lua e Web restringem ao investigador e perdem a recusa. A falha encerrou sem cura. As instruções sobre o ponto de ônibus são narrativas. | `94DB50D3 → 11F71DA1` · 583 |
| 974000.2 · 61816 | **1/8.** Pode recuperar 2 de sanidade antes de decidir se gasta 1 espólio para receber um aliado. O Web exigiu alvo antes da oferta, inclusive sem espólio. Pagar concedeu um aliado. Recusar o custo preservou a cura. | `9694D23E → 11F71DA1` · 584 |

**Reprodução do erro de alvo em `973900.2`.** A face PT diz “você ou seu aliado” e a EN diz “you or an ally”. Com Agnes em 6/6 de sanidade e Arthur Johnson com 2 horrores, passei em Influência. A única opção foi `self`. O Web rejeitou `ally` e `skip` com “Escolha indisponível”. Escolher Agnes encerrou a carta sem remover os horrores. Nas cinco configurações da matriz em que Arthur era elegível, o Web bloqueou o aliado. Como controle, no sucesso de `973600.2` nas mesmas condições, Arthur foi oferecido e passou de 2 horrores a zero.

**Origem da restrição.** Em `tools/encontros_parser.py:344–369`, o reconhecimento de alvo procura “você ou um aliado”. A forma “você ou seu aliado” cai no alvo padrão `proprio`. Ao trocar apenas “seu aliado” por “um aliado” numa cópia em memória, `parse_section` devolveu `voce_ou_aliado`, ainda sem a recusa. O plano canônico original contém `proprio` e `server/programs.js:196` produz `self: true`. Em ambos os saves, `encdat` usa `hp 0 3 p` no sucesso. O sufixo `p` aplica a recuperação diretamente ao investigador. Já a carta 4/8 usa `hp 0 3 a` para a mesma quantidade com seleção de aliado.

### Vila de Innsmouth · Primeira Mercearia Nacional

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 974500.2 · 61827 | **4/8.** Pode recuperar 1 de vida antes de decidir se paga $1 pelo chá, que recupera 2. Web exigiu a primeira cura. Permitiu recusar o chá ou comprar e trocar de alvo. | `76F129A2 → 11F71DA1` · 589 |
| 974700.2 · 61828 | **5/8.** Pode recuperar 2 de vida antes de Observação. Web exigiu alvo para prosseguir. A cura persistiu nos dois resultados. Só o sucesso concedeu a Moeda da Sorte (62311). | `C883DAE1 → 11F71DA1` · 591 |
| 974800.2 · 61829 | **6/8.** Pode gastar $1 nos biscoitos. Se pagar, você ou um aliado pode recuperar 2 de vida. Web permitiu recusar a compra. Já com o dólar descontado, exigiu escolher quem se cura. | `4DB500E5 → 11F71DA1` · 592 |
| 974900.2 · 61824 | **1/8.** Pode recuperar 2 de vida pela amostra e depois pagar $2 por mais 2. Web exigiu a primeira cura e permitiu recusar o custo. Com $2, permitiu escolher outro alvo. O cérebro registra o gasto e perde a segunda cura, presente no Lua e no programa próprio do Web. Lote 05. | `43AB09E4 → 11F71DA1` · 593 |
| 975000.2 · 61830 | **7/8.** Pode recuperar 2 de vida antes de Observação. Web exigiu a cura e a preservou nos dois resultados. Só a falha causou 1 horror, que pôde ser alocado a Arthur mesmo quando ele havia recebido a cura de vida. | `7D3DD2D2 → 11F71DA1` · 594 |
| 974300.2 · 61825 | **2/8 · Controle.** Pode pagar $2 para recuperar 3 de vida em si ou num aliado. A escolha é o pagamento. Web permitiu recusar e impediu o gasto com $0 ou $1. | `6DB746B8 → 11F71DA1` · 587 |
| 974600.2 · 61831 | **8/8 · Controle.** Pode pagar $2 para recuperar 2 de vida em si ou num aliado. O cérebro só registra o gasto. Web e Lua preservam a cura. Web bloqueou o pagamento com $0 ou $1. Lote 05. | `06ABB889 → 11F71DA1` · 590 |

**Duas perdas de cura confirmadas no analisador.** As próprias imagens PT trazem “recupe” em `974600.2` e “recupe dois pontos adicionais de vida” em `974900.2`. As faces EN e os dois saves confirmam 2 de vida após $2. Em cópias em memória, substituir “recupe” por “recupere” bastou em `974600.2`. Em `974900.2`, testei as quatro combinações de verbo e quantidade. Apenas “recupere dois de vida” produziu a segunda cura. O Web mantém as duas exceções em `server/programs.js:174,176`.

### Recusa, fontes e validação

- **Momento da decisão.** Seis escolhas na abertura, duas após sucesso e duas após pagamento. As 119 tentativas de recusa foram rejeitadas, respectivamente 70, 27 e 22. Em 39, Agnes e Arthur precisavam da cura. Em 11, apenas Arthur precisava dela. Em 21, ninguém precisava. O Web ainda ofereceu Agnes nesses 21 casos. Os quatro efeitos vinculados diretamente à compra são os de `974300.2`, `974600.2` e as segundas curas de `974500.2` e `974900.2`. Ver Guia de Referência PT em `private/rules.json`, regras 400.1d–i, 413.4 e 443.8–9.
- **Web e mod.** Nas dez curas facultativas, a base não registra a recusa. Ver `server/encounters.js:265–269,611,761–770`. Nos saves, o comando de cura com sufixo `a` filtra os feridos, segue sem alvo, resolve automaticamente com um alvo e exige escolha com vários. Não encaminha a opção de recusar. Ver Global PT 23151–23156, 24570–24591, 29542–29545, 29761–29767 e 29828, EN 29868–29873, 31287–31308, 36259–36262, 36478–36484 e 36545. A análise do TTS foi estática.
- **Originais e integridade.** Conferi os 11 trechos e a numeração nas faces PT em `private/biblioteca/faces` e no cache EN do TTS. Cruzei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json` pelo mapeamento do Global EN 856–863 e 868–871. Os comandos mecânicos coincidem nos dois saves. A triagem pelo texto e pelos comandos de cura retornou os mesmos 11 trechos. Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. O processamento original reproduziu as aberturas e os desfechos de `encontros.json`. As 11 seções coincidiram com `encounter_sections.data` no SQLite em modo de leitura.
- **Testes focados.** Três execuções idênticas no Node 26.14.0. Por execução, 22 planos, 173 etapas de cura e 363 resoluções em `tyrants_of_ruin` com expansões. Preparei cada carta no topo da vizinhança, controlei rolagens, saldo e ferimentos e verifiquei os efeitos por `apply` e `view`. Testei 92 recusas de custo com recursos suficientes e 10 situações de custo indisponível. Em 30 resoluções houve troca de alvo entre as duas curas, dez por carta em `973600.2`, `974500.2` e `974900.2`. O aliado de Tommy no mesmo espaço ficou fora das escolhas de Agnes. As cartas comuns voltaram ao fundo da pilha correta e o descarte de eventos ficou intacto.
- **Horror do tônico.** Nas 29 resoluções de falha de `975000.2`, Agnes recebeu o horror em 16 e Arthur (565710) em 13. Em cinco, Arthur chegou a 3 horrores e voltou ao fundo do baralho de aliados. Ver regras 460.7, 460.10, 481.8 e 481.10. Sem navegador ou suíte completa neste lote. O único registro da revisão foi este acréscimo. A auditoria visual tem instruções independentes em `PROMPT_ANTIGRAVITY_AUDITORIA_VISUAL_WEB.md`.
- **Próximo lote sugerido.** Revisar as curas opcionais do Porto de Kingsport, começando por `975200.2`, `975400.2` e `975500.2`, com `975700.2` e `975800.2` como controles.

## 28/12/2026 · Revisão da base e do cérebro · Lote 31 · Curas opcionais do Porto de Kingsport

**O Web impediu a recusa de três curas facultativas e restringiu uma cura coletiva a quem pagou.** Examinei as 24 seções das oito cartas comuns do Porto de Kingsport nas faces PT e EN. Cinco trechos de O Corda e Âncora contêm seis efeitos de recuperação de sanidade. Em `975200.2` e `975400.2`, a decisão de curar ocorre na abertura. Em `975500.2`, ela vem depois de ficar Maculado e fazer aparecer a pista. Sem correções.

### O Corda e Âncora

| Trecho PT · CardID EN | Evidência nas faces e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 975200.2 · 61833 | **2/8.** A primeira bebida permite recuperar 2 de sanidade em si ou num aliado. Depois é possível gastar $1 por mais 2. O Web rejeitou 12 recusas da primeira cura, inclusive sem dinheiro. Permitiu recusar a rodada paga e mudar o alvo entre as duas curas. O cérebro registra o gasto sem a segunda recuperação. Lua e Web preservam as duas. Reconfirma o lote 05. | `759695AD → 11F71DA1` · 596 |
| 975400.2 · 61836 | **5/8.** Pode recuperar 2 de sanidade antes de testar Determinação. O Web rejeitou 11 recusas, exigindo alvo para liberar a rolagem. A cura permaneceu nos dois resultados. Somente o sucesso entregou Contrato de um Estranho (62312). Recusar a cura deveria levar ao teste. | `0E5C89EC → 11F71DA1` · 598 |
| 975500.2 · 61832 | **1/8.** Pode ficar Maculado para escutar a capitã. Aceitar faz aparecer uma pista e permite recuperar 2 de sanidade em si ou num aliado. O Web aceitou recusar a condição e impediu recebê-la de novo como custo. Depois de aceitar, a condição e a pista já estavam na mesa quando o Web rejeitou as 12 tentativas de pular a cura. Recusá-la deve preservar ambas. | `902306BD → 11F71DA1` · 599 |
| 975700.2 · 61838 | **7/8 · Controle.** Pode contribuir com $1 para recuperar 2 de sanidade em si ou num aliado. A escolha é fazer a doação. O Web aceitou a recusa sem cobrança, bloqueou o gasto sem saldo e aplicou a cura ao alvo escolhido após pagar. Nenhuma divergência na decisão de custo. | `3C019288 → 11F71DA1` · 601 |
| 975800.2 · 61839 | **8/8 · Controle coletivo.** As duas faces incluem cada aliado e investigador no espaço, inclusive quem paga. Cérebro e Web aplicam 1 de sanidade exclusivamente ao investigador ativo. O Lua procura feridos no espaço e repete a cobrança. O alcance incorreto no Web independe da dúvida sobre o preço. | `78CFECAF → 11F71DA1` · 602 |

### Evidência sobre alvos e pagamento em 975800.2

- **Alcance confirmado.** A carta especifica o espaço. A [FAQ oficial de Arkham Horror Third Edition, p. 3, Assets e Encounter](https://cdn.svc.asmodee.net/production-fantasyflightgames/uploads/2026/09/ahb_faq_9-18-20-good.pdf#page=3) explica que um recurso está no espaço de quem o controla. A restrição aos próprios recursos se aplica quando o efeito omite localização. Isso distingue a cura coletiva das demais curas deste lote. Nas três curas facultativas, o Web corretamente excluiu o aliado de Tommy, embora estivesse no bar.
- **Reprodução.** Montei Agnes com Arthur Johnson (565710) e Tommy com Delphinia Bell (565709) e Alice Luxley (565711). Variei o saldo de Agnes entre $0, $1, $2, $5 e $8, a sanidade dela entre 3 e 6 e a posição de Tommy entre o bar e o Farol da Ponta Norte. Com os cinco no bar e $5, o Web cobrou $1, ofereceu só `self` e encerrou. Agnes passou de 3 para 4 de sanidade, Tommy ficou em 3 e os aliados conservaram 2, 2 e 1 horrores. Com Agnes em 6, o dólar foi gasto sem beneficiar ninguém. Mover Tommy e seus aliados para o farol não alterou a lista. Mesmo com dinheiro restante, não houve nova oferta.
- **Custo em aberto.** A convenção de `REGRAS_BOT.md:1323` e `PROGRESS.md:398` é $1 total para o grupo. O anexo A do guia de revisão, linha 293, indica $1 por beneficiário. A FAQ consultada não especifica o preço desta carta. Mantive a distinção registrada no lote 05. Nos dois saves, `cura$` conta os investigadores e aliados presentes, oferece gastos sucessivos de $1 até esse limite e cura um alvo por vez. O código declara `usados` e não o consulta. Assim, o mesmo alvo ainda ferido pode voltar à lista. Essa possibilidade no Lua também difere da recuperação de 1 por pessoa ou aliado descrita na carta. Ver Global PT 29493–29507 e EN 36210–36224. Análise estática, sem execução do TTS.

### Cérebro, fontes e testes

- **Recusa perdida.** As três faces dizem “pode recuperar” e “may recover”. `tools/encontros_parser.py:344–369` guarda quantidade e alvo sem marcar a escolha. Em `975200.2`, substituí apenas “dois pontos adicionais de sanidade” por “dois de sanidade” numa cópia em memória. O desfecho pago voltou a conter a recuperação além do gasto. O Web já compensa essa perda em `server/programs.js:177`. Ver também a conversão geral na linha 196 e a lista e validação de alvos em `server/encounters.js:265–269,611,761–770`.
- **Mod.** O comando `hp 0 2 a` não passa a opção de recusa ao seletor. Sem alvo ferido o Lua prossegue, com um aplica automaticamente e com vários exige escolha. O Web sempre oferece Agnes, mesmo sem horror. Ver Global PT 23151–23156, 24570–24591, 29542–29545, 29761–29767 e 29828, EN 29868–29873, 31287–31308, 36259–36262, 36478–36484 e 36545. Consultei o Guia de Referência PT em `private/rules.json`, regras 400.1d–i, 413.4, 432.5, 443.9, 443.11 e 460.10.
- **Originais e integridade.** Conferi as 16 faces em `private/biblioteca/faces` e no cache EN do TTS, cruzadas com `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json` pelo mapeamento do Global EN 841–848. Comandos mecânicos equivalentes nos cinco trechos. A recuperação de Jonas em `975100.2` é narrativa. Nos cinco casos da tabela, comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. `parse_section` reproduziu as aberturas e os desfechos originais de `encontros.json`. Os registros de `encounter_sections.data` no SQLite aberto em leitura coincidiram com o JSON.
- **Três execuções idênticas no Node 26.14.0.** Em cada uma, 10 planos e 188 resoluções no servidor Web em memória com `the_pale_lantern` e expansões, por `apply` e `view`. Foram 152 resoluções na matriz principal e 36 adicionais no controle coletivo. Na matriz principal, 73 etapas de cura, 35 recusas facultativas bloqueadas, 50 recusas de custo aceitas com recursos disponíveis e 4 custos indisponíveis. Nas 35 tentativas, 13 tinham dois alvos feridos, 3 tinham só Arthur ferido e 6 não tinham ninguém com horror. Em 10 resoluções da carta 2/8, as duas curas alcançaram alvos distintos. No controle coletivo adicional, 20 recusas, 16 pagamentos e 4 verificações de saldo insuficiente.
- **Pista da capitã.** Nas 18 resoluções pagas de `975500.2`, confirmei antes da cura que Maculado entrou virado para baixo, a pista surgiu e a carta do topo dos eventos entrou entre as três primeiras da vizinhança correspondente. Foram 16 no próprio Porto e 2 no Centro. Recusar a condição ou já estar Maculado não gerou pista. As cartas comuns voltaram ao fundo da pilha e o descarte de eventos permaneceu intacto. Sem navegador ou suíte completa. Somente este acréscimo em `PROGRESS.md`.
- **Cobertura e próximo lote.** A busca literal por “pode recuperar” em `texto_integral` nas 2.088 seções de 696 cartas encontrou 110 ocorrências em 109 trechos. `973600.2` contém duas. Com este lote, todos os 109 IDs aparecem nas tabelas da revisão. Essa contagem não cobre outras formulações possíveis. Próximo lote sugerido para as compras criadas a partir de texto narrativo no anexo A, começando por `28100.1`, `990700.3` e `990703.3`.

## 28/12/2026 · Revisão da base e do cérebro · Lote 32 · Compras criadas a partir de texto narrativo

**O cérebro acrescenta uma compra de item nos três trechos do anexo A.** O Web já evita a compra em `28100.1`. Em `990700.3` e `990703.3`, abre a vitrine de curiosidades e permite tanto comprar um item alheio à história quanto renovar o estoque sem comprar. A busca também revelou um quarto erro em `40317.3`, onde a oferta correta é o feitiço do topo do baralho. As quatro situações foram reproduzidas no Chrome. Sem correções.

### Evidência por carta

| Trecho PT · CardID EN | Faces originais, interpretação e comportamento observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 28100.1 · 28100 | **Yuggoth Emergente 1 · 0–1 perdição no espaço.** Os $2 compram a máquina de Joey, desmontada em seguida. O único benefício é remover 1 perdição de qualquer espaço da vizinhança. O plano acrescenta uma compra de item entre gasto e remoção. Os dois saves fazem apenas `$- 2` e `dm- viz 1`. A exceção de `server/programs.js:61` preserva o efeito correto no Web. | `EDDF2E72 → 16A1AB6F` · 41 |
| 990700.3 · 66700 | **Sonhos de R’lyeh 1/32 · Botica de Curiosidades do Neil.** Pagar $2 pelo livro de esboços concede 1 espólio e 1 pista da vizinhança. Lua prevê `sp+ 1` e `cl 1`. O cérebro insere uma compra de item antes dos ganhos. Web desconta os $2, abre a vitrine e adia ambos os ganhos até resolver essa oferta extra. Passar preserva os benefícios. Recusar o pagamento inicial encerra sem compra nem ganhos. | `F2205A90 → 5169CFBD` · 672 |
| 990703.3 · 66703 | **Sonhos de R’lyeh 4/32 · Botica de Curiosidades do Neil.** É Neil quem se recusa a comprar as fotos do marinheiro. O investigador recebe 1 espólio imediatamente. Depois pode ficar Maculado por 1 pista da vizinhança. Lua separa `i = sp+ 1` de `co Maculado` e `cl 1`. O cérebro inseriu a compra na abertura. Web abre a vitrine antes do espólio, mesmo com $0 ou já Maculado. Recusar a condição preserva o espólio. | `F2205A90 → 5169CFBD` · 675 |
| 40317.3 · 40317 | **Véu do Crepúsculo 23/24 · A Vedra Botica de Magia.** Revele o primeiro feitiço do baralho. Só adquiri-lo dá 1 pista da vizinhança. O cérebro perde a revelação e trata “adquiri-lo” como compra de item. Ambos os saves usam `buy * 1 0`, que consulta a vitrine. O Web oferece curiosidades, mantém o baralho de feitiços intacto e concede a pista por um item da vitrine. Testado antes da interrupção de Carl Sanford pela carta 27. | `7A190B62 → 6EA1E468` · 161 |

### Reproduções na interface

- **Máquina.** Na Biblioteca Orne com 1 perdição, pagar $2 reduziu o saldo de $10 a $8. Escolher o Observatório removeu a perdição ali, sem abrir loja. Em memória, também testei a faixa com zero no espaço. A lista ofereceu somente espaços com perdição na mesma vizinhança e rejeitou a Estação Ferroviária. Com $0 ou $1, só foi possível recusar.
- **Livro de esboços.** Com $10 e o Códice de Outro Mundo (565011) na vitrine, pagar $2 abriu “Vitrine · Curiosidade” com $8. Confirmar o item por $5 deixou $3, o item na mão, 1 espólio e 1 pista. A carta só prevê o gasto de $2. Com saldo inicial exato de $2, a oferta indevida ainda apareceu. O servidor rejeitou a compra de $5 por falta de dinheiro e permitiu passar.
- **Fotos.** Escolhi “Sem compra · descartar até dois” e selecionei Códice de Outro Mundo e Analgésicos (565004). Ambos foram para o fundo do baralho de itens e a vitrine foi reposta. Recusei Maculado e terminei com $10, 1 espólio e nenhuma pista. Em memória, também consegui comprar o Códice por $5 antes de decidir sobre a condição. A transação indevida é facultativa, sem cobrança automática do segundo preço.
- **Feitiço.** Com $10 na botica, comprei o mesmo Códice por $5 e ganhei a pista. Em memória confirmei a ordem integral do baralho de feitiços antes e depois, inclusive ao passar e ao trocar duas cartas da vitrine. O programa não ofereceu o feitiço do topo.

### Causa e controles

- **Triagem.** Examinei 2.088 seções de 696 cartas. Em 149 seções encontrei a operação de compra, 120 de item e 29 de feitiço. Das 120 de item, apenas as três solicitadas não têm comando `buy` na seção correspondente de nenhum dos dois saves. A busca pelas formas com pronome de “comprar” e “adquirir” retornou seis trechos. Quatro geram uma compra de item sem subtipo nem vitrine explícita, os três solicitados e `40317.3`. O confronto com os comandos Lua sozinho deixaria o quarto caso passar.
- **Analisador.** `tools/encontros_parser.py:463–469` reconhece as formas com pronome e procura menção a feitiço ou aliado na frase. Na ausência de ambos, assume item. Isso perde o sujeito e a negativa em “Neil se nega a comprá-las”, o objeto narrativo comprado por valor fixo e o feitiço identificado na frase anterior de `40317.3`. O custo dos $2 já consta em `28100.1` e `990700.3`. Em `990703.3`, a compra indevida aparece em `passos_iniciais`, por isso examinar só os desfechos não a detecta.
- **Web.** `server/programs.js:237–240,303–306,316` converte o item genérico em oferta de curiosidade. Quando a compra é o primeiro passo pago, condiciona o restante à aquisição, como em `40317.3`. Em `990700.3`, o primeiro passo é o gasto fixo, então passar na vitrine ainda libera espólio e pista. Ver `server/encounters.js:549–569,577–578` e `client/app.js:295–303,633–636`. O manipulador Lua de `buy` consulta a vitrine no Global PT 29296–29314 e EN 36013–36031.
- **Regras.** Guia de Referência PT em `private/rules.json`, 400.1d–e e 400.3a–c, distingue o texto decorativo do efeito mecânico que explica o custo. As regras 412.1, 412.4 e 494.1–4 distinguem adquirir uma carta pelo seu preço e receber permissão para comprar da vitrine. É essa permissão que permite descartar até dois itens se não houver compra. Nenhuma das quatro faces autoriza acessar a vitrine.

| Controle PT · CardID EN | Resultado nas faces, no cérebro, nos saves e no Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 963200.2 · 1919 | **Zona Norte 1/8 · Botica de Curiosidades.** “Comprá-la” integra a alternativa entre testar Conhecimento e gastar $3. Passar ou pagar entregou o Homúnculo de Madeira (565603). Falhar encerrou sem carta. Sem vitrine. | `712C6D17 → 83B29294` · 476 |
| 968100.2 · 40205 | **Cidade Alta 3/8 · Hospital de Sta. Maria.** “Comprá-los” integra a alternativa entre Influência e $1. Agnes passou de 2 para 4 de vida na abertura, chegando a 6 ao passar ou pagar. A falha manteve 4. Não houve aquisição de Analgésicos nem vitrine. Controle do lote 28. | `AE0CADEF → 6EA1E468` · 525 |

### Fontes e validação

- **Originais.** Conferi as 12 faces PT e EN dos seis casos em `private/biblioteca/faces`, no cache do TTS e, para a [imagem EN de Yuggoth Emergente](https://steamusercontent-a.akamaihd.net/ugc/1016066330810288438/16A1AB6FB733236DA026ED8CCBD8B7C23D23A853/), diretamente no endereço registrado no save, pois ela estava ausente do cache. Comparei `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Global EN 624, 657, 780 e 1365. O CardID EN 66700 é reutilizado. O GUID `5e75aa` identifica a face correta de `990700`. Nessa carta a imagem diz “spend” e o texto inglês de `encdat` traz “pee”. O comando preserva o gasto de $2. Os campos mecânicos coincidem nos dois saves. Lua examinado por leitura.
- **Base.** Nos seis trechos comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar com `parse_section` reproduziu as aberturas e os desfechos de `encontros.json`. Os seis registros de `encounter_sections.data` em SQLite aberto somente para leitura coincidiram com o JSON.
- **Testes em memória.** Três execuções finais idênticas no Node 26.14.0, cada uma com 16 planos e 186 resoluções. Por trecho na ordem acima, 18, 32, 90, 14, 15 e 17. Em 38 aberturas de vitrine indevida explorei diferentes caminhos. Das resoluções completas, 24 incluíram compra do Códice e 50 incluíram a troca de dois itens. Houve 20 tentativas de compra rejeitadas por saldo insuficiente. Verifiquei dinheiro, espólios, pistas, condição, cartas recebidas e destino do encontro. Eventos com pista recebida foram descartados. Sem receber a pista, voltaram entre as três primeiras cartas da vizinhança. A anomalia e os encontros comuns voltaram ao fundo dos respectivos baralhos.
- **Preparação e navegador.** Usei `silence_of_tsathoggua`, `dreams_of_rlyeh` (virada da 107 com quatro perdições, ramos 118 e 120) e `veil_of_twilight`. Controlei os itens da vitrine, os ferimentos, o saldo e as rolagens. Na preparação de `40317`, reiniciei a partida de teste se a carta já estava no descarte inicial. Playwright em Chrome, 1440 × 900, servidor local com porta dinâmica e SQLite temporário isolado. Quatro fluxos completos, sem erros de console ou de página na execução final. A verificação inicial lia o estado cedo demais. Passei a aguardar o fechamento da história além do indicador de encontro. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md` foi mantido.
- **Próximo lote sugerido.** Apostas e ganhos por rolagem em La Bella Luna, começando por `64600.3` e `99700.3`, com `65200.3` e `964900.3` para comparação.

## 29/12/2026 · Revisão da base e do cérebro · Lote 33 · La Bella Luna e os ganhos por rolagem

**Três dos quatro encontros perderam a rolagem no cérebro e no Web.** Confirmei os dois casos do anexo A e o erro adicional de `65200.3`, compartilhado pelos dois saves do mod. Em `964900.3`, o Web resolveu corretamente as 36 combinações de dois dados nos cinco saldos testados. Nenhuma correção aplicada.

### Evidência por carta

| Trecho PT · CardID EN | Faces originais, execução prevista e resultado observado | Imagens PT → EN · linha de encdat |
|---|---|---|
| 64600.3 · 64600 | **Centro 7/8 · Amuleto da sorte.** Descarte $2. Se o fizer, role um dado e receba o valor mostrado. A transcrição conserva a condição. O plano termina em `descartar 2`. Com $10, o Web registrou somente “Descartar $2” e encerrou com $8. Faltou receber de $1 a $6. Os dois saves usam `dado$ 2`, com uma ressalva para saldo insuficiente abaixo. | `A845D93D → FB1A3FDC` · 285 |
| 99700.3 · 99700 | **Centro 2/2 · Peter Clover.** Pode gastar $1. Se pagar, role quatro dados e receba $1 por dado ímpar, inclusive se houver faces repetidas. Os dois saves usam `$- 1` e `impar 4`, que conta cada face ímpar. Cérebro e Web devolvem $1 fixo. Com $10, pagar e recusar terminaram em $10. Ao pagar, o resultado só coincide com a carta se houver exatamente um ímpar. | `D21BA607 → FE7CB16D` · 405 |
| 65200.3 · 65200 | **Centro 1/2 · Crupiê de bigode.** Pode gastar $1 para rolar três dados. Três valores distintos dão $0, um par dá $3 e uma trinca dá $7. A face EN esclarece “gain $7 instead”. O PT omite a substituição explícita, mas mantém os dois requisitos. Os dois saves executam `$- 1`, depois `$+ 3` e `$+ 7` sem verificar dados. O cérebro e o Web fazem o mesmo. Com $10, a mesa terminou em $19. Os únicos saldos finais possíveis após aceitar seriam $9, $12 ou $16. | `E7A0EADB → 18AF1042` · 291 |
| 964900.3 · 39412 | **Centro 1/8 · Clube Clover, controle positivo.** Role dois dados sem custo inicial. Soma 7 ou 11 dá $5. Soma 2, 3 ou 12 descarta $3, limitada ao dinheiro disponível. Outras somas deixam o saldo intacto. Ambos os saves usam `dados`. Web executou e registrou as duas faces, a soma e a variação. No Chrome, 1 + 1 reduziu $10 a $7. | `BCBE2C38 → FA71AB37` · 493 |

### Distinções de regra e origem

- **Descarte obrigatório e condição posterior em `64600.3`.** As duas faces ligam o ganho a ter descartado $2. Pelo Guia de Referência PT, regras 003 e 400.1i em `private/rules.json`, a leitura adotada é descartar o disponível e só rolar se os $2 saírem por inteiro. Com $0 e $1, o Web terminou em $0 sem rolar. Com $2, $3 e $10, também não rolou, mesmo com o descarte integral. O Lua de ambos os saves desconta o mínimo entre saldo e $2 e chama a rolagem incondicionalmente, inclusive com $0 ou $1. É uma divergência do mod por leitura do código. O caso de saldo parcial é uma interpretação da regra, sem exemplo específico na face.
- **Pagamento facultativo em `99700.3` e `65200.3`.** Aplicam-se 400.1d–f e 400.1i. Recusar preservou o saldo em todos os casos. Com $0, só apareceu a recusa e enviar a opção de pagar ao servidor devolveu “Escolha indisponível”. Com $1 já era possível aceitar. A falha está no cálculo depois do pagamento. Em `99700.3`, com $10 iniciais e uma rolagem hipotética de 1, 1, 2 e 5, o saldo deveria ser $12. O Web não sorteou faces.
- **Pareamento das fontes.** Comparei as oito faces em `private/biblioteca/faces` e no cache de imagens do TTS com os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A numeração de `encdat` é a do PT. Para `964900`, a tabela do Global EN, linhas 633 e 636, e a imagem 1/8 confirmam `39412` (GUID `719d93`). Seguir apenas o GUID PT `fc677a` levaria à face 3/8 de `39417`, outra carta, também conferida. Para `65200` usei o GUID `627453`. A exceção EN da linha 1367 associa o outro `65200`, GUID `11aaed`, a `991400`. Consultei os manipuladores Lua no Global PT 29465–29491 e EN 36182–36208, sem executar o TTS.
- **Causa no cérebro.** Em `tools/encontros_parser.py:226–244`, o extrator identifica valores numéricos precedidos de $ e trata a variação por sucesso. Perde o valor expresso por extenso como resultado da rolagem, interpreta o valor por ímpar como fixo e soma os dois prêmios condicionais. Só `964900.3` tem tratamento explícito em `tools/encontros_overrides.py:251–262`. O plano canônico conserva seus parâmetros, mas classifica `apostar` como `escolha_jogador` em `tools/operacoes_spec.py:842`. A carta não oferece decisão. O Web resolve automaticamente. Ver `server/sections.js:110`, `server/programs.js:188,224` e `server/encounters.js:411–412,512–519,638`.

### Verificação e continuidade

- **Cobertura.** Dos 2.088 trechos de 696 cartas, 49 são de La Bella Luna. A busca pela instrução “role” seguida de “dado” ou “dados” com até 16 caracteres entre as palavras encontrou exatamente estes quatro no conjunto inteiro. Referências narrativas a apostas e testes de proficiência não entraram na matriz. Nos quatro casos, comparei o texto de `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Reprocessar com `parse_section` reproduziu as aberturas, os desfechos e os textos. Os quatro registros de `encounter_sections.data` no SQLite aberto somente para leitura coincidiram com `encontros.json`.
- **Servidor Web em memória.** Três execuções idênticas no Node 26.14.0, cada uma com seis planos, 203 resoluções completas e duas tentativas rejeitadas. Usei Agnes em Azathoth se Aproxima com expansões, encontros no topo do Centro, sem anomalia, saldos de $0, $1, $2, $3 e $10. Foram 5 resoluções de `64600`, 9 de `99700`, 9 de `65200` e 180 de `964900`. A captura de aleatoriedade registrou zero dados nas três primeiras cartas. Para a quarta, reproduzi os 36 pares ordenados em cada saldo com `server/random.js`. Verifiquei os 40 resultados de ganho, 20 de descarte e 120 neutros, inclusive o limite em saldos baixos. Conferi os recibos, os demais atributos, o encerramento sem decisão pendente e a ordem do baralho com a carta devolvida ao fundo.
- **Playwright no Chrome.** Seis fluxos a 1440 × 900 com porta dinâmica e SQLite temporário isolado. Resolvi as duas cartas automáticas e aceitei e recusei as duas opcionais em salas separadas. Conferi saldos, recibos e retorno ao fundo. Sem erros de página ou console. Sem suíte completa. A auditoria visual do Antigravity ficou registrada separadamente em `experimental/visual-lab/PROGRESS_VISUAL.md`. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Quatro trechos do anexo A sem menção literal por ID completo no histórico anterior, `36600.3` (exaustão), `60800.1` (Maculado no ramo errado), `66700.2` (horror variável) e `94000.3` (restrição a monstro não humano). Essa triagem por ID pode deixar passar revisões registradas por nome.

## 29/12/2026 · Revisão da base e do cérebro · Lote 34 · Exaustão, Maculado, horror e aparecimento

**Os quatro trechos divergem das faces originais no cérebro.** O Web tem tratamentos específicos para os quatro. Reproduzi falhas de seleção e confirmação em `36600.3` e de destino em `94000.3`. Em `60800.1` os dois resultados estão corretos na mesa. Em `66700.2` a quantidade escolhida funciona, mas a perdição já foi removida enquanto o horror ainda aguarda distribuição. Sem correções.

### Evidência por carta

| Trecho PT · CardID EN | Faces originais, saves e plano do cérebro | Imagens PT → EN · linha de encdat |
|---|---|---|
| 36600.3 · 36600 | **Ruas 8/8 · Arborizada.** Pode ficar atrasado para deixar exausto um monstro em qualquer espaço. Isso o desengaja de todos. Os saves usam `de` e depois `exau`. O plano pago só aplica Atraso. Faltam a escolha do alvo e a exaustão. | `1E32F970 → C60CAD5B` · 105 |
| 60800.1 · 60800 | **Universidade do Miskatonic · Observatório.** Sucesso em Conhecimento remove 1 perdição de qualquer espaço. A falha deixa Maculado. Ambos os saves separam `s = dm- qq 1` e `f = co Maculado`. No cérebro, o sucesso aplica os dois efeitos e a falha fica vazia. | `F75DFFDD → D1605A2D` · 272 |
| 66700.2 · 66200 | **Almas Perdidas · 1–2 perdições no espaço.** Pode sofrer até 2 horrores para remover igual número de perdições do próprio espaço. Ambos os saves usam `horperd 2`. O cérebro fixa 2 horrores, mesmo com uma perdição, e gera remoção com `quantidade = 1` e `igual_ao_custo = true`. Conserva a relação, mas perde a escolha da quantidade. A imagem EN diz “doom” onde o texto de `encdat` diz “see”. | `DF0469FA → BCE3AFA3` · 303 |
| 94000.3 · 93400 | **A Inominável 2/8 · Esgueirar-se para Longe.** Sucesso em Observação concede 1 curiosidade. Falha faz aparecer um monstro não humano, sem indicar espaço. Os saves trazem `it u 1` e `mo map nh`. O plano de falha só pede um monstro, sem filtro. Em `94000.1` as duas faces e os saves também dão 1 curiosidade antes da escolha. A abertura do cérebro omite esse primeiro ganho. | `44425EE4 → 2346D704` · 356 |

### Comportamento reproduzido no Web

- **Fogos de artifício.** Da Rua Arborizada 1, Agnes pagou Atraso e escolheu o Cão Uivador no Cemitério. Ele ficou exausto e, quando engajado com Calvin, desengajou-se dele. Recusar preservou o estado. Já atrasada, Agnes só podia recusar. Sem alvos preparados ainda foi possível pagar e encerrar sem efeito. Com um alvo legal disponível, o Web também ofereceu o Titã Sanguinário (Enorme) e o Poltergeist Enfurecido (Encoberto preparado). Em ambos os casos cobrou Atraso e registrou “Exauriu”, mas os monstros continuaram preparados. O seletor só verifica espaço e exaustão. O manipulador grava o recibo sem confirmar a mudança de estado. Ver `server/encounters.js:183–185,349–352,725–727`, `server/monsters.js:123,295–301`, Guia PT 400.1g, 435.2 e 446.5, e Segredos da Ordem p. 6. No Lua, a seleção exclui Enorme e Implacável. A execução também barra Encoberto preparado (Global PT 29681–29685, 26644–26652 e EN 36398–36402, 33361–33369).
- **Observatório.** Com sucesso pude retirar uma ficha local ou da Estação Ferroviária. Sem perdição, encerrou sem condição. Falhar não alterou as fichas e deu a primeira carta de Maculado virada para baixo. Quem já estava Maculado manteve uma só carta. O tratamento em `server/programs.js:149` evita o erro do cérebro.
- **Almas Perdidas.** No Cemitério com uma perdição, o Web ofereceu 0 ou 1. Com duas, ofereceu 0, 1 ou 2. Bloqueou valores acima do limite e preservou a perdição no Armazém. Com duas, foi possível sofrer os dois horrores em Agnes, dividir um para cada entre Agnes e Alice Luxley, ou alocar ambos a Alice, que saiu da mesa. Sem aliado, 2 horrores reduziram a sanidade de 6 para 4. Com Alice, antes de confirmar a distribuição, a pergunta de horror já estava aberta com a perdição removida, Agnes com 6 e Alice com zero horror. O Lua aguarda o dano/horror antes de remover. O resultado final coincidiu nos casos testados. A ordem merece revisão à luz das regras 400.1d e 460.7, especialmente se o custo for interrompido. Ver `server/programs.js:62`, `server/encounters.js:168–172,697–704`, Global PT 29621–29626 e EN 36338–36343.
- **A Inominável.** A mesa deu a curiosidade inicial antes da escolha e outra só no sucesso. Na falha, coloquei zero, um ou dois Tocados pelo Vazio (Humano) no fundo, seguidos pelo Cão Uivador. O Web pulou os humanos, devolveu-os ao topo e colocou o Cão em A Inominável em todos os nove casos. Com Armazém ou Cemitério como único espaço com mais perdição, o destino ficou errado em seis. Nos três restantes coincidiu com o destino impresso. Em controles separados, o aparecimento normal do mesmo Cão pelo fundo seguiu corretamente a maior perdição nos três locais. Com apenas humanos disponíveis, nenhum apareceu. O problema está em `server/encounters.js:443–453`, que usa o local do encontro e chama o engajamento diretamente. Comparar com `server/monsters.js:490–503`, `server/programs.js:75–76` e as regras 467.5–7. Repete a divergência do lote 09 em `968700.3` e `969200.3`.
- **Filtro no TTS.** Também se repete o risco do lote 09. `mo map nh` preserva a instrução impressa de aparecimento, mas o terceiro argumento chega como `nh` e o manipulador compara com `"1"`. Global PT 29132–29136, 29208–29215, 29712–29714, 30204–30216 e EN 35849–35853, 35925–35932, 36429–36431, 36921–36933. Análise estática, sem executar o Tabletop Simulator.

### Fontes, isolamento das causas e testes

- **Originais.** Conferi as faces PT e EN dos quatro encontros e os lados preparados de quatro monstros, em `private/biblioteca/faces` e no cache do TTS. Titã `91100 → 91100` (`6FA74466 → FD8E5688`), Poltergeist `92100 → 92100` (`DA2C27B3 → 530EBA80`), Cão `953000 → 66513` (`E0932E2A → F2EAA972`, posição 13) e Tocado `955300 → 66536` (`60397591 → F2EAA972`, posição 36). Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. No Global EN, linhas 704, 734, 1048 e 1373. Para `66700`, usei o GUID EN `9061a2` com CardID `66200`. Regras em `private/rules.json`.
- **Base.** Nos quatro trechos, a revisão, a biblioteca e o SQLite reproduzem a mesma transcrição. Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body` e `texto_integral`. Os quatro registros de `encounter_sections.data` coincidem com `encontros.json`. SQLite aberto só para leitura. Reprocessar com `parse_section` reproduziu as aberturas, desfechos e textos.
- **Contraprovas em memória.** A face PT de `60800.1` tem ponto após “espaço”. A transcrição usa vírgula. Restaurar só o ponto na entrada do analisador separou Maculado da remoção (`tools/encontros_parser.py:36–37,654`). Em `66700.2`, retirar “até” não alterou o desfecho (302–314, 398). Em `94000.3`, inserir hífen em “não humano” fez surgir `filtro = nao_humano` (413–421). Na abertura, trocar “ganhe” por “receba” recuperou a curiosidade (593–596). As formas originais nas cartas foram preservadas.
- **Três execuções finais idênticas no Node 26.14.0.** Cada uma conferiu 10 planos, 60 resoluções (11, 16, 14 e 19 na ordem da tabela), 14 escolhas rejeitadas e 3 controles de aparecimento. Verifiquei recibos, fechamento das decisões e retorno da carta ao fundo. Usei `key_and_the_gate` para Ruas e A Inominável, `silence_of_tsathoggua` para o Observatório e `bound_to_serve` para a anomalia. Na preparação inicial, uma curiosidade aleatória interferiu na expectativa de engajamento. Reproduzi esse efeito com Manto Esfarrapado (`server/monsters.js:280–284`). Fixei Tomo Místico e Chave Prateada para isolar o destino. O registro da última rolagem permanece após a resolução, por isso conferi o encerramento pelo teste ativo, história, pergunta e recibo.
- **Playwright em Chrome, 1440 × 900.** Oito fluxos em salas isoladas, porta dinâmica e SQLite temporário. Três alvos dos fogos, opção de 2 horrores e os dois desfechos de cada teste de proficiência. Para estes últimos preparei o estado na rolagem com zero ou um sucesso e confirmei a resolução pela interface. Comparei o recibo com o estado persistido. As divergências acima foram reproduzidas sem erros de página ou console. Sem suíte completa.
- **Trabalho paralelo.** Criei `PROMPT_ANTIGRAVITY_CORRECOES_VISUAIS_WEB.md` para as cinco correções visuais e sua validação em ambiente isolado. O prompt e este registro são as únicas alterações deste lote.
- **Próximo lote sugerido.** Revisar feitiços revelados, começando por `61600.3` do anexo A e `50200.3`, `53400.3`, `53600.3` do anexo B. A busca por ID delimitado nos 119 trechos do anexo A encontrou uma lacuna adicional. A busca anterior por substring confundiu `61600.3` com `961600.3`. Menção textual de um ID, por si só, não comprova revisão integral.

## 29/12/2026 · Tíndalos Alfa em 3D na mesa

- **Modelo.** Gerado no Meshy a partir da arte da carta, a pedido de Yuri, e refeito no Blender: 48 mil triângulos, garras da pata dianteira, cor do dorso, esqueleto próprio e sete animações (entrada, repouso, cansado, anda, ataque, dano, morte). Arquivos em `private/art/monstros/tindalos.glb` e `tindalos-eco.glb`, fora do Git.
- **Código.** `client/efeitos/monstro3d.js` aceita monstros que pisam no chão (`chao`, `passo`, `centro`, `bote`). Em `client/efeitos/jogo/palco-jogo.js`, eles andam pelas ruas até o destino e quem está no espaço abre lugar. O painel de ensaio (`?teste`) ganhou `Tíndalos Alfa · surge, caça e cai`, sem mexer na partida.
- **Testes.** `fluxos-criticos-e2e`: 45 fluxos passam. Um estourou o tempo na execução em paralelo e passou sozinho. Conferido só em Chrome com desenho por software.
- **Troca do modelo (29/12/2026, mais tarde).** O modelo do Meshy saiu e entrou o que Yuri gerou na ferramenta da Tencent (49 mil triângulos, textura 4K na qualidade alta e 2K na econômica), agora com cauda. Esqueleto e sete animações refeitos para o corpo novo, dourado da arte repintado na traseira. Em `monstro3d.js` mudaram `chao` e a luz de contorno (`contra`), lida por `palco-jogo.js`. Conferido no jogo só em Chrome com desenho por software: rugido, ataque, dano, cansaço, morte, caminhada e o botão de ensaio, sem erros de página.

## 29/12/2026 · Revisão da base e do cérebro · Lote 35 · Feitiços revelados na Vedra Botica de Magia

**Nos sete trechos, o cérebro não representa a revelação das cartas antes da escolha.** O Web tem tratamentos específicos para os sete. Em `53400.3` confirmei uma divergência jogável em relação ao original inglês. A carta 30/32 em inglês manda revelar três feitiços. A face PT, os comandos dos dois saves, o anexo B e o Web usam quatro. O jogador conseguiu adquirir a quarta carta e receber a pista. Apliquei à revisão o critério da seção 3 do guia de Yuri, que dá prioridade à face inglesa quando há divergência entre idiomas. Nenhuma correção aplicada.

### Evidência por carta

| Trecho PT · CardID EN | Faces originais e divergências | Imagens PT → EN · linha de encdat |
|---|---|---|
| 61600.3 · 61600 | **Cidade Alta 1/2.** Revele o feitiço do topo. Depois, pode ficar Maculado para recebê-lo. Se recusar, escolha topo ou fundo. O cérebro oferece a condição sem mostrar o feitiço. Aceitar só dá Maculado, e recusar não gera escolha de destino. O Web revelou Viagem Astral antes da decisão, entregou-a com Maculado virado para baixo mesmo com $0 e respeitou os dois destinos na recusa. Quem já estava Maculado só pôde escolher o destino. | `E550AA26 → F887A6AF` · 280 |
| 50200.3 · 50200 | **O Silêncio de Tsathoggua 20/24.** Pista imediata. Revele as três cartas do topo do baralho de feitiços. É possível comprar uma. O cérebro mantém pista e compra genérica, sem identificar as três opções. Ambos os saves usam `cl 1` e `rev 3 1 0`. No Web, comprar Encontrar Portal por $4 deixou $6. Passar manteve $10. Ambos os caminhos conservaram a pista. | `E99CFC20 → B96E2ED9` · 208 |
| 53400.3 · 53400 | **Sonhos de R’lyeh 30/32.** EN diz “Reveal the top three spells” e PT diz “Revele os quatro feitiços do topo”. Ambos permitem comprar no máximo um pela metade, arredondando para cima, e dão pista só se comprar. O texto EN de `encdat` também diz três, mas os dois programas usam `rev 4 1 c` e depois `cl 1`. O cérebro mantém desconto e pista condicional sem quantidade revelada. No Web, as quatro opções custaram $1, $2, $2 e $2. Comprar a quarta, Proteção da Pele, reduziu o saldo de $10 para $8 e deu a pista. Ao passar, a quarta foi ao fundo com as outras três, quando deveria permanecer no topo segundo a face EN. | `72A1930C → 9F69B606` · 220 |
| 53600.3 · 53600 | **Sonhos de R’lyeh 32/32.** Pista imediata. Revele três e compre quantos desejar a preço integral. Restantes no fundo. O cérebro registra compra múltipla sem formar a oferta nem encaminhar as sobras. Ambos os saves usam `cl 1` e `rev 3 99 0`. No Web, comprar a primeira e a terceira custou $6. Secagem foi ao fundo. Passar também preservou a pista. | `9F24D9A4 → F402883F` · 222 |
| 56500.3 · 56500 | **A Lanterna Fria 21/24.** Pista imediata. Revele duas, compre no máximo uma por metade arredondada para cima, devolva o resto ao fundo. Cérebro sem a revelação e o destino. Os saves usam `cl 1` e `rev 2 1 c`. Web ofereceu duas e cobrou $2 por Secagem, de preço $3. | `C271F585 → 40E302BD` · 249 |
| 56800.3 · 56800 | **A Lanterna Fria 24/24.** Pista imediata. Revele quatro, compre quantas quiser a preço integral e devolva as demais ao fundo. Cérebro sem a revelação e o destino. Os saves usam `cl 1` e `rev 4 99 0`. No Web, consegui comprar as quatro por $12 exatos e conservar a pista. | `B8AF1A40 → 16E0E11F` · 252 |
| 61700.3 · 61700 | **Cidade Alta 2/2.** Revele quatro, compre no máximo uma pela metade arredondada para cima e devolva as restantes ao fundo. Ao sair, sofra 1 horror, compre ou não. O cérebro perde a revelação e antecipa o horror para a abertura. Ambos os saves também colocam `h 1` antes de `rev 4 1 c`. O Web manteve a sanidade em 4 durante a escolha e terminou com 3 tanto comprando quanto passando. | `E87D7275 → 7AC94843` · 281 |

### Origem das divergências

- **Interpretação do texto.** Em `tools/encontros_parser.py:435–437`, a expressão procura um número seguido de “primeiros” ou “primeiras” e do tipo de carta. As faces usam “do topo”. Em memória, mudar apenas a formulação para a ordem esperada fez surgir `revelar_topo` nos sete casos. Em `50200.3` e `53400.3`, a revelação ainda caiu em `se_pagar`, pois integra a mesma frase da compra. Em `61700.3`, o horror permaneceu na abertura. Reconhecer o número isoladamente não resolve a ordem das decisões.
- **Saves do TTS.** Os dois scripts oferecem uma recusa adicional antes da revelação. A janela genérica de `k = c` permite recusar antes de executar `rev` ou `revc`. A recusa externa pula a revelação e, em `61600.3`, também a decisão entre topo e fundo. Entrando em `revc 1 Maculado topo`, a carta é revelada antes de se aceitar Maculado e há escolha de destino na recusa interna. Em `61700.3`, `sec.i` já aplica o horror antes da janela. Ver Global PT 29746–29828, 29326–29398, 29422–29447, 29559 e EN 36463–36545, 36043–36115, 36139–36164, 36276. Análise estática, sem executar o TTS.
- **Web.** `server/programs.js:111–113,127–130` define as ofertas específicas. `server/encounters.js:103–116,122–123,193–209,371–380,580–609,737–749` controla o custo, bloqueia seleções inválidas e devolve as cartas. Em `50200.3` e `53400.3` as faces não especificam a ordem das sobras. Registrei o comportamento observado sem presumir uma regra de embaralhamento. A regra 453.6 do Guia PT trata da busca por atributo. Ver também 400.1h e 412.1–3 em `private/rules.json`.

### Fontes e testes

- **Originais.** Comparei as 14 faces PT/EN dos sete encontros com os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Consultei `private/biblioteca/faces`, o cache do TTS e a [face inglesa de 50200](https://steamusercontent-a.akamaihd.net/ugc/1016066330810979984/B96E2ED9186F5A57381D27FE543633BD9FA2E342/) diretamente no endereço do save, ausente do cache. Conferi as quatro faces PT de controle na folha `F3EEFBEC` (5 × 2), Viagem Astral `564906` $2, Secagem `564901` $3, Encontrar Portal `564907` $4 e Proteção da Pele `564903` $3. A interface chama a última de “Proteção de Pele”.
- **Base.** Nos sete trechos, o texto revisado, a biblioteca e o SQLite coincidiram. Comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body`, `texto_integral` e `encounter_sections.data` com `encontros.json`. SQLite somente para leitura. Reprocessar com `parse_section` reproduziu aberturas, desfechos e textos. As divergências foram registradas sem alterar as transcrições.
- **Três execuções finais idênticas em memória.** Cada uma verificou 14 planos, 186 ofertas e 1.071 resoluções completas (10, 56, 355, 405, 49, 125 e 71 na ordem da tabela). Houve 330 recusas por saldo insuficiente e 474 seleções inválidas bloqueadas, incluindo cartas externas, duplicatas, excesso de compras e condição repetida. Foram testados saldos de $0 a $12 nas compras, passar, confirmar vazio e todas as combinações permitidas pelas ofertas exibidas. Conferi a ordem integral dos feitiços, a mão, o saldo, a sanidade, as pistas e o destino do encontro. Nas compras de `53400.3` o evento foi descartado. Ao passar ou confirmar vazio, a pista permaneceu na Cidade Alta e o evento retornou entre as três primeiras cartas. As cartas comuns voltaram ao fundo.
- **Preparação e Playwright.** Agnes com expansões em `silence_of_tsathoggua`, `dreams_of_rlyeh` e `the_pale_lantern`. Para Sonhos de R’lyeh testei antes da virada de #107 e depois com os ramos 117 a 120. Chrome a 1440 × 900, porta dinâmica e SQLite temporário isolado. Na primeira tentativa houve conflito de leitura durante a gravação do banco de teste. Ajustei a espera apenas no leitor temporário. Na execução final, 13 fluxos completos, com todas as imagens das ofertas carregadas e sem erros de página ou console. Sem suíte completa. Somente este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Fechar o anexo B com `35300.3` (destino de uma das sobras) e `94400.2` (Pacto Obscuro). Reaproveitar a revisão de `101100.3` e `967900.3` nos lotes anteriores para conferir somente o que faltar.

## 29/12/2026 · Revisão da base e do cérebro · Lote 36 · Feitiços revelados e fechamento do anexo B

**Os dez trechos do anexo B têm revisão documentada.** O lote 35 cobriu seis. Este lote acrescenta `35300.3` e `94400.2` e complementa `101100.3` e `967900.3` dos lotes 03 e 06. Reproduzi no Web a devolução incorreta do único feitiço restante e um aviso de condição incompatível com a mão do investigador. Nos dois saves, reproduzi a entrega do feitiço sem o Pacto em uma simulação isolada do Lua. Nenhuma correção aplicada.

### Evidência por carta

| Trecho PT · CardID EN | Faces originais, cérebro e Web | Imagens PT → EN · linha de encdat |
|---|---|---|
| 35300.3 · 35300 | **Cidade Alta 3/8 · A Vedra Botica de Magia.** Revele três e compre quantos quiser. Se sobrar pelo menos um, coloque um no topo e os demais no fundo. O cérebro preserva a revelação e a compra múltipla, mas omite a distribuição. No Web, comprar exatamente dois manda a única sobra ao fundo. | `B4FA241D → CE79A965` · 92 |
| 94400.2 · 94200 | **A Casa da Bruxa · Seguir o Bicho.** Fique Motivado na introdução. Neste ramo, revele três e possa receber um Pacto Obscuro para ganhar um dos feitiços. Restantes no fundo. O cérebro revela três, mas aceitar só gera a condição. Falta escolher e entregar o feitiço, além de devolver as sobras. O Web executou a troca corretamente, mas exibiu “Sem condição”. | `AB460D6A → 429A7914` · 360 |
| 101100.3 · 101100 | **Cidade Alta 2/2 · Diário místico.** Revele três e escolha comprar um, ficar Fatigado para receber um ou recusar. Demais no fundo. O cérebro ainda junta compra e fadiga no ramo pago. No Web, os dois custos foram alternativos, a fadiga não cobrou dinheiro e quem já estava Fatigado pôde comprar pelo preço normal. | `BE2D1B0A → CADEC3F8` · 419 |
| 967900.3 · 40204 | **Cidade Alta 5/8 · Meditação.** Concentre Conhecimento mesmo acima do limite, revele três e possa comprar um. Demais no fundo. O cérebro ainda interpreta o ícone como teste, omite a concentração e só revela no sucesso. O Web não rolou dados, manteve as fichas anteriores e abriu a oferta inclusive quando Conhecimento já estava concentrado. | `63327038 → 6EA1E468` · 523 |

### Falhas reproduzidas e controles

- **Uma única sobra em `35300.3`.** Fixei a ordem Viagem Astral ($2), Secagem ($3), Encontrar Portal ($4) e Proteção da Pele ($3). Com $10 iniciais, comprar os pares 1+2, 1+3 e 2+3 deixou $5, $4 e $3. Os topos esperados eram respectivamente Encontrar Portal, Secagem e Viagem Astral. Nos três casos o topo ficou com Proteção da Pele, originalmente a quarta carta. A sobra foi a última do baralho. A falha ocorreu nas 15 resoluções com duas compras por execução. Em 114 resoluções com duas ou três sobras, o Web permitiu escolher uma para o topo e recusou ignorar a escolha. Comprar todas as três deixou a quarta no topo corretamente. Também recarreguei a página durante a decisão de topo após comprar uma. A escolha continuou disponível e foi aplicada uma vez.
- **Causa no Web.** Em `server/encounters.js:580–586,598–609` o passo `spellTop` só é criado com mais de uma sobra. Uma só vai direto ao fundo. O próprio passo em 382–385 também manda uma carta isolada ao fundo. A escolha explícita em 751–754 envia a selecionada ao topo. O teste preexistente em `tests/automacao-encontros-pendentes.test.js:338–346` compra uma e verifica o topo entre duas opções. O caso de duas compras ficou fora desse teste.
- **Pacto no Web.** No Chrome, com $0, a mensagem foi “Encontro concluído · carta ao fundo · Sem condição · Recebeu Secagem”. O estado persistido continha Motivado, um Pacto Obscuro com a dívida oculta e Secagem. A mensagem também apareceu ao passar com Pacto prévio. O recibo de Motivado lê `p.condition` em vez de `p.mood` e a entrega pelo custo oculto só anota o feitiço. Ver `server/encounters.js:103–114,201–208,482–491,737–749`, `server/effects.js:287–291` e `client/app.js:145–150`. Em memória, com cada um dos oito Pactos já em mãos ou com a reserva vazia, os três feitiços foram revelados, mas só foi possível passar. Cada uma das 18 aceitações válidas entregou exatamente um Pacto e um feitiço. A recusa devolveu os três ao fundo.
- **Fadiga e concentração.** Na Botica, Secagem custou $3 pela compra ou $0 ao ficar Fatigado. A condição Fatigado retirou Motivado e impediu repetir esse custo. Na Casa da Bruxa, começar Fatigado impediu receber Motivado, sem impedir o encontro. O [livreto oficial de Segredos da Ordem, p. 7](https://images-cdn.fantasyflightgames.com/filer_public/d8/2e/d82ede15-9f70-41e9-a002-65a13c15d8cd/ahb06_rulesbook_compressed.pdf#page=7) admite as duas condições por terem nomes diferentes. A face Fatigado de `103200` nos dois saves manda descartar Motivado e impede recebê-lo. Para este mod, adotei a instrução da carta conforme regra 001. Em `967900.3`, Agnes com limite 2 e fichas de Força e Observação ganhou Conhecimento como terceira ficha. Se já tinha Conhecimento, não duplicou. Mesmo Fatigada, manteve a condição ao concentrar pelo encontro, pois a carta exige a ação de concentrar para descartá-la. Ver Guia PT 400.1h, 412.1, 431.5, 431.8–10 e 432.4–7 em `private/rules.json`.

### Comparação com os saves

- **`35300.3`.** O comando `rev 3 99 0 topo1` habilita a escolha de topo. O seletor também autoriza “Todos para o fundo” mesmo havendo sobras, contrariando as duas faces. Na simulação por idioma, testei zero, uma e duas compras. Para cada quantidade, escolhi o topo e, separadamente, passei. Os seis caminhos terminaram e a recusa mandou todas as sobras ao fundo, inclusive a única carta restante. Global PT 23148–23157, 29363–29398 e EN 29865–29874, 36080–36115.
- **`94400.2`.** O comando `revc 3 Pacto_Obscuro` passa o nome com sublinhado. O separador preserva essa grafia. A chave no mapa de condições é “Pacto Obscuro” com espaço. A comparação literal também deixou de reconhecer o Pacto prévio na simulação. Ao selecionar o segundo feitiço, a execução PT informou “Baralho de nil não encontrado na mesa.” A EN informou “Deck: nil not found on the table.” O retorno de falha da condição foi ignorado e o feitiço foi entregue, com dois enviados ao fundo. Reproduzido com e sem Pacto prévio em cada idioma. Ver `encdat:360,802`, Global PT 22645–22649, 24678–24680, 24714–24720, 24931–24932, 24977–24978, 29132–29136, 29208–29216, 29422–29431 e EN 29362–29366, 31395–31397, 31431–31437, 31648–31649, 31694–31695, 35849–35853, 35925–35933, 36139–36148.
- **Ordem.** Em `35300.3`, `94400.2` e `101100.3` os dois saves usam a janela genérica `k = c`. Por leitura do código, a recusa externa permite pular a revelação inteira, como no lote 35. Entrando na oferta de `101100.3`, `revc 3 Fatigado compra` permite optar pelo preço ou pela fadiga. Em `967900.3`, `fo 1 conhecimento 1` e `rev 3 1 0` já estão na abertura, sem teste. Global PT 29746–29828 e EN 36463–36545.

### Fontes e validação

- **Originais.** Conferi as oito faces dos encontros e os dois lados PT/EN de `103200` (Motivado `38D9ACE0 → DB7BE78A`, Fatigado `B168C8F0 → 29AFB336`) em `private/biblioteca/faces` e no cache do TTS. Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN 625 e 1041 liga `40204` a `967900` e `94200` a `94400`. Conferi a posição 4 da folha inglesa 5 × 4 em `40204`.
- **Base e cérebro.** Nos quatro trechos comparei `revisoes.json`, `biblioteca.json`, `sides`, `sections.body`, `texto_integral` e `encounter_sections.data` em SQLite somente para leitura. `parse_section` reproduziu os textos, aberturas e desfechos de `encontros.json`. Conferi os planos de `resolverEncontro` e `resolverEncontroCanonico`. Os tratamentos específicos do Web ficam em `server/programs.js:71,101,118,124`.
- **Lua 5.4.6.** Executei em memória os manipuladores extraídos de cada save, com os comandos originais de `encdat` e simulações das escolhas, das três cartas, dos recursos e das operações físicas da mesa. O processamento dos argumentos, a consulta de condição, o mapeamento do baralho, a tentativa de compra do Pacto e a distribuição das sobras usaram o código dos saves. Oito casos por idioma. Não executei o Tabletop Simulator real.
- **Web em memória.** Três execuções finais idênticas no Node 26.14.0, cada uma com 8 planos, 161 ofertas, 560 resoluções (131, 78, 99 e 252 na ordem da tabela), 171 rejeições por saldo insuficiente e 642 outras rejeições de escolhas inválidas. Comparei a ordem completa dos feitiços, a mão, a reserva de Pactos, saldo, condições, fichas e retorno do encontro ao fundo. Os 10 testes existentes de `tests/automacao-encontros-pendentes.test.js` passaram. Sem suíte completa.
- **Playwright em Chrome.** Doze fluxos em Obrigados a Servir com expansões, Agnes, 1440 × 900, porta dinâmica e SQLite temporário isolado. Foram seis fluxos de `35300` e dois de cada outro encontro. Imagens carregadas e nenhum erro de página ou console. Os testes verificaram o comportamento observado, incluindo as divergências acima. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** A comparação de IDs confirmou 709 cartas numéricas no `encdat` PT e 696 em `encontros.json`. Examinar as 13 entradas adicionais, começando por `78300`, `78400`, `78500` e `101800`, classificadas como códice em `biblioteca.json`. Conferir se os efeitos já são resolvidos por outra via antes de classificar eventual omissão.

## 29/12/2026 · Revisão da base e do cérebro · Lote 37 · Os 13 encontros do Arquivo

**As 13 cartas têm 39 trechos locais.** Conferi as 26 faces PT/EN e reproduzi os 39 encontros no Web. O jogo permite concluir todos sem resolver o texto local. No encerramento, as cartas seguiram para o destino esperado e os efeitos de cenário testados ocorreram. Há uma leitura errada de ícone em `567100.2` e duas escolhas opcionais perdidas no Lua dos saves. Nenhuma correção aplicada.

### O que está ausente e o que já existe

- **Inventário.** Os dois objetos `encdat` têm os mesmos 709 IDs numéricos. A diferença para as 696 cartas de `encontros.json` é exatamente a tabela abaixo. Todas as 13 estão em `biblioteca.json` e em SQLite como `códice`, com texto de face revisado. Todas têm papel `encontro` em `codice.json` e `codex_rules`. Nenhuma integra `encounter_cards` ou `encounter_sections`. O filtro de `tools/encontros_spec.py:26,244–246,268–274` aceita só encontro, evento, terror e anomalia. O retorno genérico ao fundo seria inadequado para as 13.
- **Ressalva à seção 2 do guia.** Para #13–17, encontrei 15 planos completos em `sections[].plan` e `sections.details` do SQLite. Conferi os 15 contra `tools/banquete.py` e as faces. Cada plano encadeia efeito local, aparecimento do adorador e arquivamento. O campo `program` está vazio. O tratamento especial de `tools/compilar.py:184–186,203–206` só abrange essas cinco cartas. Para #147–149 e #161–165 faltam as 24 seções locais estruturadas. As notas e as transições do Códice preservam parte das informações.
- **Execução.** Em cada local, `abrirEncontro`, `resolverEncontro` e `resolverEncontroCanonico` retornaram “Carta de encontro desconhecida” (117 consultas). O Web consulta `section` e `expansionSection`. Nenhum dos 39 casos habilitou “Resolver o encontro”. O leitor mostra a carta, permite rolagem manual e oferece “Concluir encontro”. Forçar o comando guiado devolveu “Encontro indisponível neste local.” em 39/39. Ver `server/sections.js:79`, `server/programs.js:329–345`, `server/encounters.js:75–86`, `server/engine.js:1031` e `client/app.js:319–325,354`.

### Evidência por carta

Ordem de cima para baixo da face. Os sufixos .1 a .3 indicam a posição visual. A última coluna traz os prefixos das imagens PT → EN e a linha de `encdat` nos dois saves. Os efeitos abaixo precedem o encerramento e exigiram resolução manual no Web.

| ID PT · Códice · ID EN | Efeitos locais conferidos nas faces | Imagens · linha |
| --- | --- | --- |
| 78300 · #147 · 994900 | **Cidade dos Gugs** · Determinação para uma curiosidade. Aqui está o filactério. **Vale de Pnath** · pode sofrer 2 horrores por $2. **Criptas de Zin** · Observação para 1 espólio, falha causa 1 dano. | `6DF05670 → 7926C4D3` · 704 |
| 78400 · #148 · 994800 | **Cidade** · pode sofrer 1 dano por 1 espólio. **Vale** · pode sofrer 2 horrores por $2. **Criptas** · Determinação para 1 feitiço. Aqui está o filactério. | `C79E170F → 64CF8DB0` · 705 |
| 78500 · #149 · 994700 | **Cidade** · pode sofrer 1 dano por 1 espólio. **Vale** · Observação para 1 item comum. Aqui está o filactério. **Criptas** · Observação para 1 espólio, falha causa 1 dano. | `D9F76BC9 → 20E4C28C` · 706 |
| 101800 · #162 · 993400 | **Jardins de Bayfriar** · Observação para 1 espólio. **Funerária Duterte** · pode gastar 1 espólio e, se o fizer, pode remover 1 perdição de qualquer espaço. **Loja do Crepúsculo Prateado** · Conhecimento para 1 feitiço, falha deixa Fatigado. | `F52569E7 → FE4CB5CA` · 708 |
| 566800 · #165 · 993100 | **Morro do Carrasco** · Determinação para 1 curiosidade. **Hospital** · pode pagar $1 para você ou um aliado recuperar 2 de vida. **Botica** · Observação para 1 feitiço, falha causa 1 horror. | `C1B2B9AB → 844BAD43` · 711 |
| 566900 · #164 · 993200 | **Caverna Negra** · Conhecimento para 1 curiosidade. **Armazém** · pode comprar 1 item comum da vitrine pela metade, arredondada para cima. **Cemitério** · Determinação para 1 espólio, falha causa 2 danos. | `3016D158 → FAB2BDD5` · 710 |
| 567000 · #163 · 993300 | **Docas do Rio** · pode trocar 1 espólio por $3. **Clube do Tique-Taque** · pode pagar $1 para você ou um aliado recuperar 1 de vida e 1 de sanidade no mesmo alvo. **Ilha Não Visitada** · Determinação para 1 espólio, falha deixa Amaldiçoado. | `3D10C23E → F9D3D2E1` · 709 |
| 567100 · #161 · 993500 | **Bar do Hibb** · você ou um aliado pode recuperar 2 de sanidade antes do teste de Determinação, falha causa 2 danos. **Delegacia de Polícia** · somente Influência para 1 item comum, falha causa 1 horror. **Lanchonete da Velma** · pode pagar $1 para você ou um aliado recuperar 2 de vida. | `B009A7A2 → ACC2A528` · 707 |
| 979900 · #17 · 567300 | **Sociedade Histórica** · Influência para 1 curiosidade. **Pensão da Ma** e **Igreja Sul** · pode pagar $1 para recuperar, respectivamente, 3 de vida ou 3 de sanidade. | `CE290A18 → DBD68913` · 703 |
| 980000 · #16 · 567400 | **Morro** · Determinação para 1 item comum. **Hospital** · pode pagar $1 para recuperar 3 de vida. **Botica** · olhar os 3 feitiços do topo, poder pagar $3 por 1 e devolver os demais ao fundo, inclusive os 3 se recusar. | `13842AB8 → 6EA1E468` · 702 |
| 980100 · #15 · 567500 | **Caverna** · Conhecimento para 1 feitiço. **Armazém** · pode comprar quantos itens comuns da vitrine quiser. **Cemitério** · Força para $3. | `6B71EA0B → 28FBBE5F` · 701 |
| 980200 · #14 · 567600 | **Bar** · pode pagar $1 para recuperar 3 de sanidade. **Delegacia** · Influência para 1 item comum. **Lanchonete** · pode pagar $1 para recuperar 3 de vida. | `1B1BB9C7 → 55B78AF0` · 700 |
| 980300 · #13 · 567713 | **Manicômio de Arkham** · pode pagar $1 para recuperar 3 de sanidade. **Praça da Independência** · pode comprar 1 curiosidade da vitrine. **La Bella Luna** · Observação para $3. | `72C82E25 → FA71AB37` · 699 |

### Divergências específicas reproduzidas

- **`567100.2` · retificação da leitura anterior.** Ampliei a Delegacia nas duas faces de GUID `f948c3`. Há um único aperto de mãos entre parênteses. A cabeça de Determinação está no Bar. O registro anterior deste diário, `revisoes.json` (chave iniciada por `B009A7A2`), `biblioteca.json`, `sides.text` e `tools/arquivo.py:337` atribuem dois ícones à Delegacia. A convenção de `tools/codice_spec.py:1447` e o comentário de `tools/chave.lua:133` contradizem inclusive a face inglesa. Ativando #161 isoladamente na Delegacia, tanto `M.chave` quanto `avaliarCodice` (`server/codex.js:1442–1449`) ofereceram Determinação ou Influência com apenas o passo de item comum, sem representar a falha. Essa escolha não apareceu no encontro normal do Web. Os dois saves testaram só Influência e emitiram `it c 1` ou `h 1`, depois `antigo`, de acordo com as imagens.
- **`567100.1` · cura facultativa forçada no mod.** A abertura `hp 0 2 a` precede corretamente o teste. Com apenas o investigador ferido a cura foi automática. Com investigador e aliado elegíveis a seleção foi obrigatória, sem recusa. A falha ainda emitiu 2 danos. O executor chama o seletor de cura sem opção de passar. Global PT 23148–23157, 24566–24592, 29542–29545 e EN 29865–29874, 31283–31309, 36259–36262.
- **`101800.2` · segunda escolha perdida no mod.** Recusar o gasto levou diretamente ao Antigo. Ao aceitar, `sp- 1` levou a `dm- qq 1`. Com um espaço elegível a remoção foi automática. Com dois, a seleção foi obrigatória. As faces permitem pagar e ainda dispensar a remoção. Global PT 23181–23211, 29587–29610 e EN 29898–29928, 36304–36327.

### O que funciona no encerramento

- **O Lamento dos Mortos.** Em 3 locais, o marcador azul saiu do Mundo Subterrâneo, a contagem avançou e a carta voltou ao Arquivo independentemente do teste. Na preparação com #142, o Web abriu a cobrança e acrescentou #144. Nos outros 6 locais a carta voltou ao topo do Mundo Subterrâneo e o marcador permaneceu. Esse retorno vale mesmo recusando o custo. Ver `server/scenario.js:865–889,2475–2488`.
- **A Chave e o Portal.** Nas 15 situações, cada uma preparada como primeiro Antigo, saiu o marcador branco da vizinhança correta, a contagem passou a 1, a carta voltou ao Arquivo e entraram #157 e #158. Ver `server/scenario.js:891–920,2556–2564`.
- **Banquete para Umôrdhoth.** Nas 15 situações a carta voltou ao Arquivo e o adorador reservado surgiu corretamente. #13 Drew engajado com quem resolveu, #14 Billy na Delegacia, #15 Herman no Cemitério, #16 Ruth no Hospital e #17 Alma na Sociedade Histórica. Em `980000.3` o Web permitiu fazer Ruth aparecer com o baralho de feitiços intacto, sem sequer abrir a oferta. O plano e os saves colocam a oferta antes de Ruth. Ver `server/scenario.js:709–722,1602–1622`, Global PT 29400–29408 e EN 36117–36125.
- **Separação das etapas.** O caminho testado foi o descarte de uma carta do Arquivo com local preenchido (`server/engine.js:463–467`). Os mesmos manipuladores aparecem em `server/encounters.js:301–303`. Preservar uma única execução do encerramento após a resolução local em eventual correção. Os testes existentes em `tests/fluxos-criticos-e2e.spec.js:653–690` já começam com as cartas na mão e exercitam o descarte.

### Fontes e validação

- **Originais.** Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Conferi CardID, GUID e imagens em `private/biblioteca/faces` e no cache local do TTS. Global EN 1065–1069, 1081–1083 e 1213–1217. Para #13 usei a posição 13 da folha 7 × 3, índice inicial zero. Os 13 arquivos de frente em `private/game.json` usam as mesmas referências PT. Os comandos de `encdat` coincidem entre idiomas nos 39 trechos, descontados os textos e perguntas traduzidos. São 20 testes, 18 ramos de custo e 1 abertura com oferta de feitiços. Os encerramentos estão no Global PT 46182–46238 e EN 52900–52956.
- **Lua 5.4.6.** Sete simulações por idioma em memória com os trechos originais de `r13_enc_resolve`, processamento de comandos, cura, remoção e seletores. Simulei a mesa, os alvos, a rolagem e as respostas. Registrei os comandos de custo, recompensa, dano, horror e Antigo sem executar componentes físicos. Global PT 29733–29829 e EN 36450–36546. Sem TTS real.
- **Web.** Node 26.14.0 e Playwright em Chrome, 39 casos em cada ambiente, Agnes, expansões, 1440 × 900, porta dinâmica e SQLite temporário isolado. Preparei os avanços #140, #151 e #10, trouxe a carta sorteada para o topo entre as candidatas e posicionei a investigadora em cada local. No navegador usei os botões de encontro e conclusão e verifiquei o estado persistido. 39/39 reproduções sem erro de página ou console. As 33 devoluções ao Arquivo e 6 ao topo passaram nas verificações. Essa contagem inclui os casos com omissão local. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Retomar a seção 3 do guia e verificar o sorteio dos Sheldon em #43, a contagem coletiva de relíquias em #65 e as duas fichas de mito de Alma Hill (`953900`). O aparecimento de Alma neste lote não valida sua habilidade.

## 29/12/2026 · Revisão da base e do cérebro · Lote 38 · Códices #43 e #65 e Alma Hill

**Divergências reproduzidas nos três casos no Web.** A primeira recusa de #43 sempre escolheu Corben Bouchard. Em #65, o jogo consultou as relíquias reveladas em vez das que o grupo possui e permitiu repetir a escolha. Alma Hill acionou as duas fichas para a pessoa certa, mas a segunda foi resolvida enquanto a manchete da primeira ainda aguardava leitura. Encontrei também uma inconsistência na entrega de Limpador no Lua dos dois saves. Nenhuma correção aplicada.

### #43 · Os O’Bannions · 25200 PT / 999500 EN · GUID 7a3357

- **Frente.** Depois de derrotar um Sheldon, o grupo pode propor aliança. Se recusar, a face EN exige sortear um Sheldon dentre os separados, misturá-lo ao baralho de monstros e só então o líder pegar e resolver uma ficha do Mito. A face PT omite a aleatoriedade, assim como o texto revisado, as notas e o plano `embaralhar_um_reservado`. O plano identifica o grupo e a quantidade, sem determinar como selecionar a cópia. Ver `tools/codice_spec.py:442,451`, `tools/tiros.lua:41–49` e `server/codex.js:599–609`.
- **Web · seleção determinística.** Em 60 partidas independentes, Tommy derrotou o Falastrão (`24600`) e Agnes, líder, recusou a aliança. A reserva começou sempre em `[23600,23600,24700,24700,23900]`. Em **60/60** saiu o último, Corben Bouchard (`23900`). A ordem vem de `server/scenarios-data.js:435`, `server/library.js:167–173` e `server/engine.js:253`. Em `server/scenario.js:427–439`, `pool.pop()` escolhe a carta antes de embaralhar apenas o baralho de destino. O líder resolveu corretamente uma Pista extra, sem consumir sua cota normal. #42 e #43 permaneceram. O teste foi da primeira recusa com a reserva completa.
- **Mod · sorteio presente.** O Global PT 44185–44196, 44214–44228 e 45960–45968 e EN 50903–50914, 50932–50946 e 52678–52686 lista os separados, embaralha a lista antes da seleção e chama o Mito do líder. Com cinco posições distintas, semente 381 e 60 execuções de `reserva("Sheldon",1)` por idioma, as frequências por posição foram 11, 10, 20, 9 e 10. Isso confirma o uso das cinco posições, sem pretensão de demonstrar uniformidade estatística.
- **Verso.** Ao aceitar, todos os Sheldons separados entram no baralho, entra uma ficha de Monstro no Mito, um investigador escolhido recebe Limpador e entram #44 e #45 pelo lado O’Bannion. #42 e #43 voltam ao Arquivo. No Web validei os dois destinatários e os demais efeitos (`server/decisions.js:387–411`, `server/scenario.js:405–425`). O ID usado pelo Web é o correto, `44600`.
- **Mod · identificação inconsistente de Limpador.** O Global PT 44573 e EN 51291 passa `especial(44300, "d2e784", …)`. Nas duas línguas, o GUID é de Limpador (`44600`), mas `44300` é Bem Conceituado (`270c05`). O manipulador consulta posse pelo número, tenta entregar pelo GUID e recorre ao número se o GUID falhar. Em simulação dos dois saves, a entrega habitual tentou o GUID correto. Com Bem Conceituado no inventário, encerrou sem tentar entregar Limpador. Com a busca por GUID indisponível e sem Bem Conceituado, solicitou `44300` na alternativa. É uma falha condicional. As operações físicas de busca foram simuladas. Global PT 22637–22643, 44298–44307 e EN 29354–29360, 51016–51025.

### #65 · Contra as Profundezas · 51004 PT / 997604 EN · GUID f14f3a

- **Texto e critério.** A frente EN fala do artefato recuperado e permite ao grupo devolver #65 ao Arquivo se os investigadores tiverem, juntos, menos de três relíquias abissais. A PT fala em artefato destruído e usa o singular para a condição. A revisão PT preservou as duas diferenças. O critério histórico pertence a #64, que vira após revelar três relíquias mesmo se alguma já foi descartada. Conferi também a frente EN de #64 (`997603`).
- **Cérebro e mod.** `tools/codice_spec.py:657–667`, `tools/tiranos.lua:11,43–55` e `server/codex.js:765,787–794` usam `reliquias_coletivo < 3`. Na consulta com 0, 1, 2 e 3, a opção de arquivar desapareceu apenas em 3. Com zero, o avaliador ainda lista as duas invocações sujeitas ao custo. O Lua dos saves procura os portadores ativos de #68–70, omite invocações sem relíquias e permite escolher qual relíquia de qual portador descartar. Reproduzi respectivamente 1, 3, 3 e 2 opções com os portadores simulados. Global PT 44339–44347, 44640–44654 e EN 51057–51065, 51358–51372.
- **Web · devolução indevidamente bloqueada.** Distribuí #68 e #70 a Agnes e #69 a Tommy. Com as três nas mãos, a devolução foi corretamente negada. Depois do descarte manual de #68, antes de escolher qualquer épico, restavam duas com o grupo e `relicsRevealed` continuava em 3. O comando devolveu “Já há 3 relíquias reveladas.” A interface também usa esse contador para ocultar a opção. Com apenas duas reveladas e distribuídas, o retorno funcionou. Ver `server/scenario.js:2674–2684,2697–2700`, `server/engine.js:1099` e `client/turn.js:484–486`.
- **Web · pagamento limitado ao jogador do turno.** As duas faces permitem que qualquer investigador descarte uma relíquia. Se só Tommy a possuía, Agnes não pôde iniciar a invocação e Tommy recebeu “Aguarde a sua vez” no turno dela. No turno dele funcionou. Se Agnes tinha duas, o jogo descartou a primeira encontrada. Invertendo a ordem interna da mesa, saiu #70 em vez de #68. Falta a seleção de portador e de relíquia. Ver `server/engine.js:799`, `server/scenario.js:2687–2695` e `client/app.js:745`.
- **Web · escolha repetível.** A carta diz para escolher uma opção. Na mesma resolução, depois de atrair Dagon, os botões continuaram disponíveis. Com duas relíquias de Agnes foi possível pagar a segunda e atrair Hidra imediatamente, mantendo #66 e #67 juntas. Também consegui devolver #65 depois de já ter escolhido uma invocação quando o contador ainda estava abaixo de três. Reproduzi a ordem inversa em memória. A frente de #65 permanece como referência para a vitória. Os versos de #66 e #67 (`997605` e `997606`) fazem aparecer o outro épico e mandam virar #65 depois da segunda derrota. Nos dois caminhos regulares com Acerto de Contas, confirmei a virada de #65 e a vitória no Web.
- **Reentrada por #64.** No Web, arquivar #65 após a primeira relíquia e revelar a segunda recolocou #65 corretamente. O Global PT 45711–45715 e EN 52429–52433 também verifica se #65 já está no Códice. No avaliador isolado, com #64 ativa e duas reveladas, `c65_arquivada=true` suprimiu a reação de acrescentar #65. Com `false`, a reação apareceu. Ver `tools/tiranos.lua:31–35` e `server/codex.js:779–782`. Verificar a duração dessa marca entre revelações antes de aplicá-la em outra integração. Não observei bloqueio de reentrada na partida Web.

### Alma Hill · 953900 PT / 66522 EN · GUIDs fd7a86 e 063443

- **Dois gatilhos distintos.** Alma é Elusiva. Ao espreitar, o líder pega e resolve duas fichas do Mito. Depois de derrotá-la, quem a derrotou testa Conhecimento sem modificador. Só a falha manda esse investigador pegar e resolver duas fichas. A face EN abrevia o efeito da derrota para a compra das duas fichas. A decisão da seção 3 do guia mantém a resolução das duas. As duas cópias de cada idioma usam as mesmas imagens. Os dados de `mundo.json` e `monster_rules.data` coincidem. Ver `tools/monstros_spec.py:65` e `brnctl:6288` nos dois saves.
- **Quantidade e destinatário corretos.** Fiz Alma aparecer pela carta #17 na Sociedade Histórica com Tommy no espaço, sem engajamento. Na ativação, Agnes recebeu os dois efeitos como líder. Ao derrotar Alma, Tommy fez o teste e recebeu os dois efeitos apenas na falha. Com Perdição seguida de Pista, as duas fichas saíram, os dois efeitos apareceram no mapa e a cota normal ficou inalterada. No sucesso nenhuma saiu. Ver `server/monsters.js:409`, `server/monster-events.js:151,174` e `server/engine.js:353–375`. Isso amplia os três testes com fichas em branco de `tests/reserva-sol/lote-08.test.js:99–127`.
- **Ordem incorreta quando a primeira ficha abre uma decisão.** A FAQ original, página 2, “Ficha do Mito”, exige terminar o primeiro efeito antes de pegar a segunda ficha. Confirmei visualmente `private/art/faq.pdf`, idêntico byte a byte ao PDF do objeto `09ef05` no cache do mod. O Global encadeia a próxima retirada pelo retorno da anterior (PT 26571–26575, 30367–30376, 31463 e EN 33288–33292, 37084–37093, 38180). Em simulação isolada, ambos chamaram duas retiradas para o líder, duas para quem falhou e zero para quem passou.
- **Reprodução no Web.** Preparei Manchete seguida de Pista, com “Presos arrombadores da cidade grande?” (`589924`) no topo. Tanto ao espreitar quanto após falhar, ainda faltava clicar em “Resolver manchete” (`story.steps[0].op = read`), mas `drawn` já era `[3,2]` e a Pista já estava no tabuleiro. O esperado nessa janela era apenas `[3]`, sem a nova Pista. A fila em `server/decisions.js:148–150,258` continua consumindo `extraMyth` com a manchete em aberto. O problema está na sequência e pode afetar outros efeitos de múltiplas fichas. Não extrapolei o resultado para outras cartas.

### Fontes e validação

- **Originais.** `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Mapeamentos no Global EN 720, 1165 e 1187. Conferi frente e verso nas imagens locais do acervo e do cache TTS. Prefixos PT → EN de #43 `16BC88FE → 24305323` e `22FDA65E → 44D19E28`. De #65 `7BFBCB4C → D198F229` e `1D68ECB7 → AD1E03BF`, posição 4 em folhas 10 × 7. De Alma `FA206FF6 → DED1DBD6` e `9AF61617 → F2EAA972`, posição EN 22 em folhas 9 × 5. Conferi ainda as faces EN de Limpador e Bem Conceituado.
- **Base e simulações.** Conferi `biblioteca.json` com `sides.text`, as cinco faces presentes em `revisoes.json` e as duas regras de `codice.json` com `codex_rules` em SQLite somente para leitura. A frente de Alma vem do acervo. Executei trechos extraídos dos dois saves em Lua 5.4.6, com objetos, escolhas e operações físicas simuladas. Sem TTS real.
- **Testes.** Sete testes existentes passaram em `tests/reserva-sol/lote-08.test.js`, `tests/cenarios-base.test.js`, `tests/cenarios-noites.test.js` e `tests/cenarios-ondas.test.js` com filtro pelos casos acima. Simulações complementares em memória no Node 26.14.0. Dez fluxos finais no Playwright em Chrome com Agnes e Tommy, expansões, 1440 × 900, porta dinâmica e SQLite temporário. Dois de #43, três de #65 e cinco de Alma. Os dez confirmaram os comportamentos descritos, incluindo as falhas. Sem erros de página ou console nas execuções finais. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Completar as verificações de redação da seção 3 do guia com Declan Pearce (`950400`), #32 verso (`590926`), #110 frente (`51049`) e `59900`. Distinguir mudança de regra, tradução e simples grafia.

## 29/12/2026 · Revisão da base e do cérebro · Lote 39 · Declan, #32, #110 e a manchete 59900

**Quatro divergências de redação confirmadas nas faces.** O lembrete de Declan foi interpretado como imunidade permanente no Web. Em #32 e #110, a diferença de tradução está na narrativa, mas a verificação dos comandos revelou duas falhas independentes de automação. Em `59900`, o nome perdeu a referência aos peixes tanto na base PT quanto nos avisos do save EN. Nenhuma correção aplicada.

A seção 3 de `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` orienta seguir o sentido do inglês. As formulações em português abaixo são propostas de redação. O guia ressalva que as palavras exatas ainda não foram aprovadas.

### Declan Pearce · 950400 PT / 51103 EN

- **Frente.** O lembrete em itálico e entre parênteses diz “He does not exhaust.” A carta PT e a transcrição dizem “Ele não pode ficar exausto.” A primeira descreve como Declan fica ao se desengajar pelo próprio efeito. A segunda sugere proibição geral. Uma formulação que preserva esse contexto seria “(Ele não fica exausto ao se desengajar dessa forma.)” A frase anterior trata da ação de ataque do investigador. Se Declan continua em jogo e engajado com quem atacou, ele se desengaja, salvo gasto de uma concentração.
- **Fundamento.** Guia de Referência, pp. 5–6, regras 400.2a–c, classifica o lembrete como resumo sem efeito mecânico próprio. A regra 436.1, p. 12, deixa o monstro preparado ao desengajar. Já a evasão bem-sucedida manda também exauri-lo (408.2, p. 7). Elusivo regula o engajamento (441.1–2, p. 12). Nenhuma das faces de Declan traz Implacável, que de fato proíbe a exaustão em Sob Ondas Tenebrosas, p. 7. A leitura conjunta dessas fontes indica que a evasão normal pode exaurir Declan. O verso confirma o aparecimento no instável e a patrulha direta para lá.
- **Retificação do entendimento anterior.** `REGRAS_BOT.md:456` e `tests/reserva-sol/PROGRESS_TESTES.md:291,298` registraram uma proibição geral. O gerador em `tools/monstros_spec.py:49,275` acerta o momento do ataque, mas acrescenta `nao_exaure`. O Web também injeta essa chave ao carregar a biblioteca em `server/library.js:12–20`. Após atacar sem pagar, Declan desengajou preparado, como esperado. Após **Evadir** com um sucesso, desengajou e permaneceu com `exhausted=false`, embora o histórico informasse “1 monstro(s) exausto(s)”. O comando manual de exaustão também foi rejeitado. Ver `server/monsters.js:123–127,299`, `server/engine.js:676` e `server/actions.js:216`. O teste “Declan não pode ficar exausto após evasão” em `tests/reserva-sol/lote-05.test.js` passa justamente porque exige a interpretação contestada.
- **Diferença entre versões.** `mundo.json`, SQLite e `brnctl:6251` nos dois saves contêm apenas Elusivo nas palavras-chave e ainda usam `apos_ataque_monstro`. Na simulação dos dois saves, o ataque do próprio Declan acionou o desengajamento sem concentração. O disparo isolado de `apos_ataque_investigador` não encontrou a habilidade. O caminho de evasão aceitou deixá-lo exausto. Assim, o erro de momento está nos dados antigos e nos saves, enquanto a imunidade geral está no gerador atual e no Web. Global PT 26380–26392, 26450–26455, 26619–26642, 26996–27018 e 27774. EN 33097–33109, 33167–33172, 33336–33359, 33713–33735 e 34491.

### Códice #32 · Ribeira · 590926 PT / 567226 EN

- **Verso.** A face EN descreve um fragmento com cerca de seis pés de altura. Seis pés equivalem a 1,8288 m. “Cerca de um metro e oitenta” aproxima melhor a medida que “cerca de dois metros”, presente na imagem PT, em `revisoes.json` e na biblioteca. É uma diferença de precisão narrativa, sem alterar distâncias do mapa. Em ambos os idiomas o verso coloca um marcador na ficha do cenário e devolve a carta ao Arquivo.
- **Frente e momento.** O teste é opcional **após resolver um encontro na Ribeira**. Força −2, mais um dado por espólio gasto. Só o sucesso vira a carta. A regra compilada e `REGRAS_BOT.md:284` preservam esse momento. Nos saves, `corta` é chamado por `apos_encontro`. Confirmei a recusa, a falha e o sucesso com dois espólios simulados. Global PT 45795–45803, 45817–45818 e 45850. EN 52513–52521, 52535–52536 e 52568.
- **Web · janela trocada.** Preparei #29 → #31, anexei #32 e resolvi `33700` no Armazém pela via guiada, com recibo do encontro. Ainda na fase de encontros, “Cortar vínculo” devolveu “A fase atual não é a de ação.” Na fase de ações, antes de qualquer encontro, o Web aceitou o teste e lançou “Carta 32” na lista de ações gastas. O botão depende do anexo e da vizinhança. A execução passa pelo consumo normal de ação em `server/actions.js:38–42`. Ver também `client/turn.js:358–362` e `server/scenario.js:1654–1679,1948–1975`. Em oito combinações de zero a três espólios com falha ou sucesso, os modificadores e custos estavam corretos. A falha manteve o anexo e o sucesso arquivou #32 e somou um marcador.

### Códice #110 · Pedindo Ajuda · 51049 PT / 997649 EN

- **Frente.** “At the cult’s lair” descreve onde os investigadores vão encontrar o contato. A expressão PT “o contato que têm no seio do culto” sugere que o contato integra o culto. A introdução EN o situa no Departamento de Investigação. Uma tradução possível é “quando se encontrarem com seu contato no covil do culto”. A imagem e a transcrição também trazem “Vocês tem”, com correção gramatical para “Vocês têm”. O local mecânico continua sendo o **templo cultista**, conforme o quadro de ação em ambos os idiomas. O verso declara a vitória dos investigadores.
- **Ação.** Influência −2, meta de cinco sucessos. Pode-se gastar qualquer quantidade de pistas da ficha do cenário, uma por sucesso adicional. `tools/codice_spec.py:1090–1092` e `codice.json` registram a conversão. `tools/sonhos.lua:50` e o resultado de `avaliarCodice` em `server/codex.js:1073` listam a meta e a vitória, sem informar a conversão de pistas.
- **Web · gasto ausente.** Com #110 ativa e o investigador no templo, a janela de teste ofereceu rerrolagem e resolução manual, sem a opção de converter pistas. Com quatro sucessos e três pistas na ficha, “Aplicar resultado” encerrou o teste em 4/5 sem perguntar se o jogador queria gastar uma. A carta permaneceu na frente e as três pistas ficaram na ficha. Repeti em memória com 1, 2, 4 e 5 sucessos e 0, 1 ou 3 pistas. Mesmo enviando `scenarioClues`, o saldo ficou intacto nas 12 combinações e só os casos com cinco sucessos preparados viraram a carta. Fora do templo, com o marcador presente, a ação foi rejeitada. Ver `client/turn.js:550`, `client/app.js:755`, `server/scenario.js:3037–3043` e `server/actions.js:493–499`.
- **Mod · implementação parcial.** Nos dois saves, com três pistas, dois ou quatro sucessos abriram a confirmação para gastar exatamente três ou uma pista. Aceitar completou a meta e recusar manteve a frente. Com um sucesso faltavam pistas e com cinco a carta virou diretamente. O Lua oferece apenas o necessário para chegar a cinco. O texto impresso é mais amplo. Global PT 45579–45586 e EN 52297–52304.

### Manchete 59900 · Rumor · número impresso 43

- **Título.** A imagem EN traz “Piscine Pox Paralyzes Port”. A PT traz “Varíola paralisa porto”. Uma opção em português é “Varíola dos Peixes paralisa porto”. O qualificativo perdido identifica a doença e combina com a referência do subtítulo aos frutos do mar. O número impresso da manchete não é o ID do Códice #43.
- **Propagação.** A forma abreviada está em `private/manchetes.json`, `biblioteca.json`, `mundo.json`, SQLite, `tools/manchetes_spec.py:282–290`, `server/rumors.js:5` e no aviso exibido no Web. A frente provém do acervo, sem entrada em `revisoes.json`. Nos dois saves `brnctl:423` conserva o nome PT. No EN o aviso usa “Smallpox Shuts Down Port”, e as mensagens de vida usam “Smallpox Paralyzes Port”, ambos diferentes da própria imagem. Ver Global PT 36886–36893 e EN 2227, 4944, 6177 e 43603–43610.
- **Efeito preservado nos casos testados.** A entrada substitui os demais rumores e reduz em um a vida máxima de cada investigador. No Acerto de Contas, um investigador pode sofrer três danos para descartar o rumor. Com Agnes e Tommy, ambos recusando, o rumor permaneceu e os valores ficaram em 5 e 6. Pagando Agnes, ficaram em 3 e 7. Pagando Tommy após a recusa de Agnes, ficaram em 6 e 4. Nos dois pagamentos o rumor saiu. O Lua também permitiu recusar ou indicar uma única pessoa para os três danos. Global PT 31096–31106, 31122 e EN 37813–37823, 37839. Web em `server/rumors.js:15–33,41–53` e `server/engine.js:966–974`.

### Evidências e validação

- **Originais.** Saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Conferi as 16 faces, incluindo o verso ilustrado da manchete. As duas cópias de Declan compartilham imagens. Mapeamentos do Global EN 872, 1198 e 1120. A manchete conserva o CardID. Prefixos dos arquivos em `private/biblioteca/faces` e no cache local do TTS, com posições iniciadas em zero.

| Carta | GUID | Frente PT → EN | Verso PT → EN | Folha EN |
| --- | --- | --- | --- | --- |
| Declan | `bad4da`, `7aa33d` | `6472DB61 → 79FB01FC` | `DF5A23DF → BCD5ADE8` | 10 × 7, posição 3 |
| #32 | `79d37e` | `F56EF25A → 27D76F92` | `E13E7548 → 71483592` | 9 × 4, posição 26 |
| #110 | `cf4724` | `7BFBCB4C → D198F229` | `1D68ECB7 → AD1E03BF` | 10 × 7, posição 49 |
| 59900 | `0b9c04` | `476F6F24 → A07DC60A` | `10132528 → 10132528` | individual |

- **Base.** Conferi as oito entradas PT de `sides` com a biblioteca e as seis revisões existentes. `codex_rules` coincide com `codice.json` nos dois códices. `monster_rules` e `headline_rules` coincidem com `mundo.json` nos IDs auditados. SQLite somente para leitura. Os PDFs `private/art/guia-de-referencia.pdf` e `private/art/sob-ondas-tenebrosas.pdf` coincidem byte a byte com os arquivos do cache do mod.
- **Testes.** Executei em Lua 5.4.6 os trechos originais de cada save com mesa, rolagens, escolhas e operações físicas simuladas, sem abrir o TTS real. No Node 26.14.0, além dos casos em memória, passaram os nove testes filtrados de `tests/reserva-sol/lote-05.test.js`, `tests/cenarios-base.test.js`, `tests/library-web.test.js` e `tests/cenarios-ondas.test.js`. O teste de Sonhos cobre a expansão de mapa usada na preparação, não a compra de sucessos de #110.
- **Playwright em Chrome.** Seis fluxos com expansões, 1440 × 900, porta dinâmica e SQLite temporário isolado. Testei #32 nas duas fases, #110 com quatro e cinco sucessos preparados, a evasão de Declan e a passagem da decisão do rumor ao segundo investigador. Os seis confirmaram o comportamento documentado, sem erros de página ou console. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Iniciar a seção 5 do guia pelos nomes `950300`, `24700` e `565616`. Conferir faces, nomes de objetos, índices e buscas, preservando a distinção entre tradução proposta e nome ainda impresso.

## 29/12/2026 · Revisão da base e do cérebro · Lote 40 · Nomes e buscas de 950300, 24700 e 565616

**Os dois monstros só aparecem pelos nomes impressos em português.** As traduções propostas na seção 5 de `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` ainda não funcionam como sinônimos. Em `565616`, o objeto do mod já tem o circunflexo que falta na imagem. As buscas aceitam as duas grafias, mas alguns comandos dependem do nome exato. Nenhuma correção aplicada.

### Evidências nas cartas e nos saves

Conferi frente e verso em português e inglês pelos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela registra os GUIDs PT e os prefixos das imagens na ordem frente e verso. Para `24700`, consultei também as duas imagens individuais EN pelos endereços Steam do save. O Global EN relaciona `51102 → 950300` e `992916 → 565616`.

| CardID PT → EN | GUID PT | Imagens PT | Imagens EN | Títulos impressos PT → EN |
| --- | --- | --- | --- | --- |
| `950300 → 51102` | `344f2d` | `FC071BAC / FCAA8A43` | `79FB01FC / BCD5ADE8` | Salivante Cruel → Cruel Slaver |
| `24700 → 24700` | `c53683`, `bd487b` | `0E4B9FCA / FF008454` | `E5E22874 / A588F353` | Falsificador Violento → Rough Bootlegger |
| `565616 → 992916` | `2541ad` | `F1256ED8 / 3A757282` | `FB13EBD5 / 3A757282` | Benção Sombria → Dark Blessing |

- **950300.** Ambas as faces e o objeto PT usam “Salivante Cruel”, com “Fera-Lunar” no nome do objeto. O objeto EN é “Cruel Slaver - Moon-Beast”. O guia interpreta *slaver* como escravagista. Registrar “Escravagista Cruel” como proposta para busca futura. A habilidade de retaliar e a transferência de uma perdição do próprio espaço para a ficha do cenário não esclarecem por si sós a ambiguidade do título. A transcrição atual é fiel à imagem.
- **24700.** Os dois exemplares usam “Falsificador Violento - Humano Sheldon” no mod PT e “Rough Bootlegger - Sheldon Human” no EN. A narrativa EN menciona “running rum and guns” e a PT fala em distribuir armas e bebidas. Isso sustenta “Contrabandista Violento” no lugar de “Falsificador Violento”. Os dois lados PT ainda trazem o nome antigo. O alvo da patrulha continua sendo a maior perdição e o critério de engajamento é a menor Força.
- **565616.** O título impresso é “Benção Sombria” e o verso é ilustrado. O objeto PT já se chama “Bênção Sombria”. O Global PT usa a grafia corrigida nas linhas 24001 e 24009 e verifica a carta por ID. O controlador `brnctl` ainda usa a grafia impressa nas linhas 4637, 5615, 5913 e 6601, assim como `instances`, a biblioteca e a habilidade. A diferença alcança a referência da Igreja Sul em `967600.3`, que ainda diz “BENÇÃO SOMBRIA”.
- **Dependências dos nomes.** No Global PT, os nomes atuais dos monstros são chaves das tabelas de vida, aparecimento e atributos (linhas 12681/12683, 33954/33969 e 36281/36323). O controlador também os conserva nas linhas 3876/4894 e 6227/6250. Uma futura troca isolada do nome do objeto pode deixar essas referências desatualizadas. Não simulei renomeação no TTS.

### Base, cérebro e comportamento reproduzido

- **Conferência em leitura.** As seis entradas de `sides` em `private/biblioteca/arkham.sqlite` coincidem em imagem e texto com `biblioteca.json`. Os dois registros de `monster_rules` coincidem com `mundo.json` e a habilidade `565616:sucesso_bencao_sombria` de `card_abilities` coincide com `habilidades.json`.
- **Lacuna na habilidade.** Nas duas línguas, o talento concede sucessos em 4, 5 e 6, manda rolar dois dados no Acerto de Contas do Pacto Obscuro e impede Abençoado e Amaldiçoado. Em `tools/habilidades_especiais.py:619` e nos dados gerados, os dois dados constam no aviso e há uma janela de Acerto, mas a lista `efeitos` só codifica os sucessos e a imunidade. O Web trata os dois dados separadamente em `server/decisions.js:112–123`. O teste de A Voz confirmou dois dados e uma única perda de horror.
- **Busca SQLite.** Consultei frases completas com `MATCH` em `search` e `knowledge_search`, contando neste último as entradas distintas ligadas ao ID por `knowledge_cards`. Cada monstro retorna duas faces e seis entradas pelo título impresso. Os dois nomes propostos e os três títulos EN retornam zero nos respectivos IDs. “Benção Sombria”, “Bênção Sombria” e “Bencao Sombria” retornam as mesmas duas linhas de `565616` e cinco entradas ligadas ao talento. O título indexado também identifica o verso ilustrado. A busca textual ainda encontra a frente de `967600` nas três grafias.
- **Playwright em Chrome.** Azathoth com expansões e Agnes, 1440 × 900, porta dinâmica e SQLite temporário isolado. Repeti as dez consultas em “Cartas da partida” e no Compêndio filtrado por “Em jogo”, com as três cartas presentes nesta segunda etapa. Cada nome impresso localizou a respectiva carta. Nenhum dos dois sinônimos propostos ou dos três títulos EN teve resultado. As três grafias do talento retornaram “Benção Sombria”. Pesquisei com circunflexo e consegui colocar o talento na mesa pelo botão, que envia a chave `especiais-0-2541ad`. A reserva lista os dois monstros pelos títulos impressos. Sem erros de página ou console.
- **Comandos em memória.** Em partidas novas, `reserve` aceitou apenas os títulos impressos entre as seis consultas de monstros. `fetch` aceitou “Benção Sombria” e recusou “Bênção Sombria”, “Bencao Sombria” e “Dark Blessing” com “Carta indisponível”. A busca remove diacríticos em `client/app.js:362–365,382–387`, enquanto `server/engine.js:824–832,865` compara nomes exatos. A verificação de posse em `server/resources.js:274` também compara o nome exato. Preservar essa distinção na revisão futura de `server/abilities.js:30,273` e `server/programs.js:168`.
- **Testes focados.** Node 26.14.0, 7/7 passaram com `node --test --test-name-pattern='950300|24700|Benção Sombria|Bênção Sombria' tests/reserva-sol/lote-11.test.js tests/reserva-sol/lote-12.test.js tests/pactos.test.js`. Quatro casos de retaliação e perdição, dois de patrulha e desempate e um de Pacto Obscuro. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Continuar a seção 5 com as 15 referências Jefferies/Jeffries e as duas Maheswaren/Maheswaran. Distinguir a grafia das faces, o nome dos objetos e as formas aceitas nas buscas.

## 29/12/2026 · Revisão da base e do cérebro · Lote 41 · Jeffries e Maheswaran

**17 cartas, 18 ocorrências por idioma.** As faces PT e EN examinadas trazem as mesmas variantes nos 17 IDs do guia. A biblioteca reproduz a grafia impressa em todos eles. A divergência está entre o material impresso e a padronização escolhida para o projeto em `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` (linhas 68 e 110–113). A busca ainda separa as grafias. Nenhuma correção aplicada.

- **Doyle Jeffries.** As doze seções da Gazeta de Arkham e as três assinaturas das manchetes usam “Jefferies”. São 16 menções em 15 cartas porque `1903.1` usa o sobrenome na apresentação do editor e na oferta de gastar um espólio. Em `963600.1`, o sobrenome aparece só no desfecho, depois da alternativa entre teste e espólio.
- **Dra. Maheswaran.** As duas seções do Hospital de Sta. Maria, `35100.2` e `50500.2`, usam “Maheswaren” uma vez cada. Ambas as línguas distinguem fazer aparecer uma pista e poder pagar $1 por três de vida na primeira, de receber uma pista da vizinhança e poder pagar $2 por dois de vida na segunda. O alvo pode ser o investigador ou um aliado nas duas.
- **Comparação com outras faces.** Na mesma folha PT de Véu do Crepúsculo, `1902.1`, `1905.1` e `1911.1` usam “Jeffries”. Em `968400.2`, a PT usa “Maheswaran” duas vezes e a EN (`40208`) usa “Maheswaren” duas vezes. Em `61700.2` as duas línguas usam “Maheswaran”. Os próprios manuais PT reproduzem “Jefferies” na assinatura de `589902` em *Aprenda a jogar*, p. 6, e “Maheswaran” no códice #106 em *Sob Ondas Tenebrosas*, p. 3. Conferi as duas ilustrações nos PDFs de `private/art`.
- **Outra divergência narrativa em `73400.1`.** Depois do pagamento, a EN diz “he shakes your hand” (ele aperta sua mão). A PT diz “ele chacoalha a cabeça”. A biblioteca e o texto integral do cérebro mantêm a redação PT. A troca de um espólio por uma pista da vizinhança e $3 permanece opcional nas duas faces e nos dados dessa seção.

### Rastreabilidade das fontes

Conferi visualmente os trechos correspondentes em 34 frentes dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Usei as faces locais, o cache do TTS e, para `50500` EN, a imagem Steam no endereço do save. A tabela indica a seção PT quando aplicável e os prefixos das imagens. Nas manchetes, o sobrenome está na assinatura.

| PT | CardID EN | GUID | Imagem PT → EN |
| --- | --- | --- | --- |
| `1903.1` | `1903` | `058edc` | `9809E8FB → 83B29294` |
| `1907.1` | `1907` | `987466` | `9809E8FB → 83B29294` |
| `57700.1` | `57700` | `e2bef7` | `D24BBC9D → 780ECC41` |
| `73200.1` | `73200` | `7287a7` | `EED5D664 → 02BB29AD` |
| `73400.1` | `73400` | `c1faed` | `91C8FFF4 → 109CDEEC` |
| `100500.1` | `100500` | `4ff720` | `D30B8DD6 → AAA871D7` |
| `589902` | `565902` | `1c7fb8` | `24A3E1A2 → E262A647` |
| `589908` | `565908` | `7533b2` | `24A3E1A2 → E262A647` |
| `589915` | `565915` | `ae742f` | `24A3E1A2 → E262A647` |
| `963000.1` | `1917` | `b8f045` | `2CFFF456 → 83B29294` |
| `963100.1` | `1918` | `b65795` | `B278A4A4 → 83B29294` |
| `963300.1` | `1920` | `903618` | `EF94FA97 → 83B29294` |
| `963400.1` | `1921` | `92264f` | `9385A6AA → 83B29294` |
| `963500.1` | `1922` | `28fee3` | `5B17374C → 83B29294` |
| `963600.1` | `1923` | `6522fa` | `817B4D62 → 83B29294` |
| `35100.2` | `35100` | `08a22a` | `86F201C2 → 78524B2C` |
| `50500.2` | `50500` | `42da33` | `F4841403 → AC9980F4` |

Os nomes de objeto (`Nickname`) dos pares estão vazios, assim como `instances.name` para os IDs PT. O Global e o controlador `brnctl` dos dois saves não contêm nenhuma das quatro grafias. **Cuidado com `6522fa`**. O GUID também aparece em `1900`, `1906` e `1910`. Conferi a frente do depósito de ratos pelo CardID e pelo mapeamento `[1923]=963600` na linha 653 do Global EN. As linhas 653–659 e 999, 1001 e 1009 confirmam as correspondências de IDs diferentes na tabela.

### Base, cérebro e buscas

- **SQLite somente para leitura.** As 34 linhas de `sides` coincidem em imagem e texto com `biblioteca.json`. As 14 revisões das frentes de encontro coincidem com `revisoes.json`. Conferi os 14 registros de `encounter_cards` e as 14 seções citadas de `encounter_sections` contra `encontros.json`, além das três `headline_rules` contra `mundo.json`. Não encontrei diferenças entre esses pares. O `texto_integral` dos encontros preserva todas as menções. O `texto_seguro` omite a de `963600.1` junto do desfecho. As regras das manchetes não reproduzem a assinatura do artigo.
- **Busca textual.** Em `search`, as consultas individuais com `MATCH` retornaram 15 frentes para “Jefferies”, 9 para “Jeffries”, 2 para “Maheswaren” e 9 para “Maheswaran”. Os conjuntos de cada par são disjuntos. Para recuperar todas as referências da biblioteca, a busca futura precisará reunir 24 cartas do editor e 11 da médica. Em `knowledge_search`, as entradas `carta:` repetem essas contagens. Há ainda uma entrada `caderno:` para “Jefferies” e outra para “Maheswaren”. Cada uma vincula várias cartas, inclusive cartas sem o sobrenome no texto. Esses vínculos não são ocorrências adicionais.
- **Playwright em Chrome.** Azathoth com expansões e Agnes, 1440 × 900, porta dinâmica e SQLite temporário isolado. Com `963000` e `589902` colocadas na mesa, fiz 16 consultas pelas quatro grafias em “Cartas da partida” e nos filtros “Tudo”, “Manuais” e “Em jogo” do Compêndio. “Tudo” e “Manuais” localizaram apenas as páginas citadas acima, por “Jefferies” e “Maheswaran”, respectivamente. “Jeffries” e “Maheswaren” não retornaram nada. Nenhum sobrenome localizou cartas. As duas buscas de controle em “Em jogo” por “Zona Norte” e “Manchetes” localizaram as cartas preparadas. Sem erros de página ou console.
- **Causa da limitação no Web.** Em `client/app.js:362–365,382–387`, a busca de cartas usa nome e categoria e a lista de cartas em jogo usa nome e baralho. A narrativa e as assinaturas ficam fora desses campos. Equiparar as grafias apenas nos títulos não resolveria essas consultas. O guia pede preservar a transcrição até a troca das imagens.
- **Testes focados.** Passaram 66/66 com `node --test tests/encounters.test.js tests/manchetes.test.js tests/library-web.test.js`. A contagem é das suítes de regressão, separada das verificações dos sobrenomes. Sem suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Revisar as dez ocorrências de “recupe” em nove cartas da seção 5, começando por `55500`, `57200`, `58200` (duas) e `62000`. Conferir quais curas continuam ausentes dos dados e quais já têm tratamento específico.

## 29/12/2026 · Revisão da base e do cérebro · Lote 42 · Dez ocorrências de “recupe” em nove cartas

**O cérebro perdeu as dez curas condicionadas ao custo. O Web recupera sete por regras próprias e perde três.** Em `55500.1`, `57200.1` e `990702.1`, pagar descontou o dinheiro e concedeu a pista, sem escolher alvo nem curar. Os dois saves do mod conservam as dez curas. O lote consolida os achados dos lotes 02, 05, 21, 22, 29 e 30, isola as causas no analisador e verifica as dez ofertas no navegador. Nenhuma correção aplicada.

### Fontes e resultado por seção

Conferi as nove frentes PT e as nove EN nas imagens do mod e do cache do TTS, pelos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A tabela identifica a seção PT, o CardID EN, os prefixos das imagens e a linha de `encdat` em ambos os saves. As dez ofertas são opcionais e permitem recuperar no próprio investigador ou em um aliado. A pista, quando prevista, é da vizinhança.

| Seção PT · ID EN | Local e ordem impressa | Comportamento do Web | Imagens PT → EN · linha |
| --- | --- | --- | --- |
| `55500.1 · 55500` | Manicômio de Arkham. $1 por 2 de sanidade e depois 1 pista | **Perde a cura** | `ACBAF4BD → 92A56183` · 239 |
| `57200.1 · 57200` | Bar do Hibb. $1 por 2 de sanidade e depois 1 pista | **Perde a cura** | `11E1BB4B → 6E43B4D2` · 255 |
| `58200.2 · 58200` | Pensão da Ma. 1 pista antes da oferta de $2 por 3 de vida | Conserva pista na recusa e cura no aceite | `1A31E3EE → CB942EB6` · 265 |
| `58200.3 · 58200` | Igreja Sul. $1 por 2 de sanidade e depois 1 pista | Um único pagamento. Cura antes da pista | `1A31E3EE → CB942EB6` · 265 |
| `62000.1 · 62000` | Hospital Congregacional. Pode recuperar 2 de vida e pagar $1 por mais 2 | Preserva as duas curas, **obriga a primeira** | `7464C056 → F30AC9B6` · 283 |
| `972100.1 · 61806` | Hospital Congregacional. Ficar atrasado por 3 de vida | Cura no aceite. Bloqueia se já atrasado | `9678FBCF → 11F71DA1` · 565 |
| `974600.2 · 61831` | Primeira Mercearia Nacional. $2 por 2 de vida | Cura no aceite | `06ABB889 → 11F71DA1` · 590 |
| `974900.2 · 61824` | Primeira Mercearia Nacional. Pode recuperar 2 de vida e pagar $2 por mais 2 | Preserva as duas curas, **obriga a primeira** | `43AB09E4 → 11F71DA1` · 593 |
| `990409.2 · 55409` | O Corda e Âncora. 1 pista antes da oferta de $1 por 2 de sanidade | Conserva pista na recusa e cura no aceite | `E966585F → 49F3CB9F` · 663 |
| `990702.1 · 66702` | Hospital Congregacional. $2 por 2 de vida e depois 1 pista | **Perde a cura** | `F2205A90 → 5169CFBD` · 674 |

- **Identificação das faces.** O GUID sozinho levaria a outros encontros em três casos. Os GUIDs PT `d774da`, `d4ff7f` e `804cff` apontam em EN para `61800`, `61827` e `61830`. Usei o mapeamento do Global EN, linhas 854, 857 e 862, e confirmei visualmente a observação hospitalar, a cobrança a mais no caixa e a amostra de frutas nas posições 6, 31 e 24 da folha `11F71DA1`. As linhas 758 e 778 vinculam os eventos `55409` e `66702` aos IDs PT.
- **Texto e comandos do mod.** As imagens PT imprimem “recupe” nas dez ofertas. O texto e as perguntas de `encdat` PT já usam “recupere”. Comparei os campos de abertura, tipo, custo e pagamento (`i/k/c/p`) nos dois saves. Coincidem nas dez seções, com `hp 0 2 a`, `hp 3 0 a` ou `hp 2 0 a` conforme o caso. Em `58200.3`, a pergunta EN diz “You may Be $1” onde a imagem traz “You may spend $1”. O comando continua cobrando $1. Leitura dos scripts, sem executar o TTS.

### Causa e extensão das perdas

- **Transcrição e dados.** A busca pela palavra inteira nas faces e em `search` do SQLite encontrou as mesmas nove frentes. `58200` concentra duas ocorrências. As nove revisões de `revisoes.json`, a biblioteca e `sides` coincidem no texto. Conferi também `sections.body`, `encounter_cards.data`, `encounter_sections.data` e `encontros.json`. O texto integral conserva a oferta. Em todas as dez seções, `desfechos.se_pagar` conserva o custo e, quando devida, a pista, mas omite `recuperar`. A pista anterior ao custo em duas seções e as duas curas gratuitas de abertura são efeitos separados.
- **Experimento em memória.** Reprocessei cada seção com `parse_section` em quatro condições, 40 execuções. O texto original reproduziu as aberturas e desfechos atuais. Trocar apenas “recupe” por “recupere” recuperou 8/10. Simplificar apenas “dois pontos adicionais de vida” para “dois de vida” recuperou 0/10. Com as duas substituições, 10/10 geraram a cura na quantidade e no atributo do Lua, com alvo `voce_ou_aliado`, mantendo os demais efeitos de pagamento. `tools/encontros_parser.py:344–369` exige uma flexão reconhecida e o número seguido diretamente de “de vida” ou “de sanidade”. As duas barreiras coexistem em `62000.1` e `974900.2`.
- **Falhas independentes.** Em `58200.3` a expressão narrativa “doar dinheiro” cria gasto variável na abertura (`tools/encontros_parser.py:271–273`). Restaurar a cura em memória não o removeu. Um controle extra sem essa expressão eliminou o gasto antecipado, mantendo a oferta de $1. Em `62000.1` e `974900.2`, a primeira cura gratuita continua sem opção de recusa nos dados e no Web. O Web recusou o comando de passar, mas deixou escolher alvos diferentes nas duas etapas. Ver `server/encounters.js:265–269,761–770`.
- **Por que o Web diverge.** `server/programs.js:265–270` prioriza os programas específicos das linhas 147–148, 153, 171, 174, 176 e 180. Esses sete conservam a cura mesmo com o desfecho incompleto. As três seções sem essa proteção chegam ao pagamento com apenas a pista como recompensa.

### Verificação

- **Node 26.14.0.** Para cada seção, comparei aceite e recusa em `resolverEncontro` e `resolverEncontroCanonico`. Ambos omitiram a cura do pagamento nas dez. Executei também 40 casos de partida com `lobby`, `apply` e `view`, cobrindo recusa, pagamento com destino pretendido em Agnes ou Arthur Johnson e custo indisponível. Verifiquei dinheiro, atraso, pista, vida, sanidade, dano e horror. Nas três ofertas defeituosas, o encontro encerrou sem abrir a escolha de alvo. Nos dez casos sem recursos suficientes ou já atrasado, só a recusa ficou disponível.
- **Playwright em Chrome.** 20 fluxos em 1440 × 900, porta dinâmica e SQLite temporário isolado. Preparei encontros na fase 2 com Agnes e Arthur feridos e uma pista na vizinhança. Testei aceitar e recusar cada oferta, conferindo o estado salvo. Nas sete curas presentes, escolhi Arthur após pagar. Nas duas curas gratuitas, a interface exigiu alvo e escolhi Agnes antes da oferta. Sem erros de página ou console. Os testes começaram com o encontro preparado, sem validar o sorteio natural ou a entrada de Kingsport em Sonhos de R’lyeh.
- **Regressão.** 68/68 passaram com `node --test tests/encounters_engine.test.js tests/encounters.test.js tests/library-web.test.js tests/cenarios-ondas.test.js`. As verificações específicas acima reproduzem as falhas descritas. Sem suíte completa. SQLite da biblioteca em leitura. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Continuar a seção 5 pelas transcrições não literais em Sombra do Temor (`950500`), Byakhee Planador (`951100`) e códice #75. Separar o texto impresso, a normalização editorial e qualquer impacto nas regras.

## 29/12/2026 · Revisão da base e do cérebro · Lote 43 · Sombra do Temor, Byakhee Planador e códice #75

**Falha funcional reproduzida no #75.** O Web reconhece o engajamento com Mãe Hidra, mas não iniciou o teste de Determinação em duas formas de engajamento. A perseguição funcionou. As normalizações de grafia descritas abaixo são independentes dessa falha. Nenhuma correção aplicada.

### Fontes e transcrições

Conferi frente e verso nas duas línguas, 12 faces no total, com a biblioteca, o cache do TTS e os saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. O Global EN confirma os pares nas linhas 873, 878 e 1155. Os prefixos das imagens estão na ordem PT → EN.

| Carta · CardID PT → EN | GUID | Frente | Verso | Posição EN em folha 10 × 7 |
| --- | --- | --- | --- | --- |
| Sombra do Temor · `950500 → 51104` | `6068e0` | `89CF15D2 → 79FB01FC` | `613BCD4A → BCD5ADE8` | 4 |
| Byakhee Planador · `951100 → 51110` | `6ee968` | `6383A477 → 79FB01FC` | `1919FD18 → BCD5ADE8` | 10 |
| #75 · `51014 → 997614` | `d01bdc` | `7BFBCB4C → D198F229` | `1D68ECB7 → AD1E03BF` | 14 |

- **950500 e 951100.** Nas duas frentes PT, o lembrete de Perseguidor imprime “sofer dano”. A revisão visual já registra “sofrer dano”. As faces EN de *Dread Shadow* e *Hovering Byakhee* confirmam que é preciso sofrer dano causado por um investigador em outro espaço para ir em direção a ele. A Sombra é Caçador, tem movimento 2 e busca maior Conhecimento. O Planador é Espreitador, tem movimento 2 e coloca uma perdição no próprio espaço na ativação. Essas diferenças de ativação estão preservadas.
- **#75, ressalva ao guia.** A linha 129 de `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` atribui “Mãe Hydra” à frente. Reabri as duas folhas PT do cache na posição 14. A frente numerada, com movimento 1, imprime **“Mãe Hidra”**. O verso de combate imprime **“Mãe Hydra”**, mas o lembrete no mesmo verso diz “Após Hidra sofer dano”. A revisão uniformizou o título do verso e corrigiu o verbo. A frente já coincidia. No save PT, o objeto chama-se “75” e o Global usa “Mãe Hidra” nas linhas 8253 e 43668.
- **Regra do #75.** Em inglês, os dois títulos são *Mother Hydra*. O lembrete EN explicita que ela se move conforme a velocidade ao perseguir. A versão PT omite essa precisão no lembrete, mas indica movimento 1 na frente. Os dois versos determinam um teste de Determinação após o investigador se engajar com ela. A falha causa 1 dano e 1 horror, distintos do ataque normal de 1 dano e 2 horrores.

### Dados e testes

- **Base em leitura.** As seis linhas de `sides` coincidem em texto e imagem com `biblioteca.json`. As cinco entradas disponíveis em `revisoes.json` coincidem com os textos da biblioteca, incluindo as três normalizações de “sofer”. O verso do Planador tem origem “acervo”. Em `search`, restrito aos três IDs, “sofer dano” não encontra nenhuma face e “sofrer dano” encontra as três. “Mãe Hydra” não retorna nada e “Mãe Hidra” encontra os dois lados. A marca “revisão visual” não garante transcrição literal.
- **Regras estruturadas.** Os dois registros de `monster_rules` coincidem com `mundo.json` e preservam `perseguidor`. O #75 está em `codex_rules`, de acordo com `codice.json`, com gatilho `ao_engajar` e descrição da penalidade. Em `server/monsters.js:79–82`, o Web também exibe a instrução de teste. O vínculo do épico é pelo ID `51014` em `server/scenarios-data.js:1008`.
- **Reprodução em memória, Tiranos da Ruína.** Preparei Agnes na Delegacia de Polícia e #75 no Bar do Hibb, adjacentes, sem outros monstros. Com `guided` → Mover até o bar, `view` mostrou `engagedHere=true` sem teste, pergunta ou efeito pendente. Em outra partida, Chame a Tempestade com dados 6, 2, 2 e recarga antes de resolver causou 1 dano. Hidra perseguiu Agnes até a delegacia e novamente houve engajamento sem teste. No controle com 2, 2, 2, Hidra permaneceu no bar sem dano nem engajamento. A ausência do teste impede chegar à penalidade por falha nesses fluxos.
- **Caminho no Web.** `server/abilities.js:113–115` encaminha a perseguição pela palavra-chave e velocidade. Para Enorme, `server/monsters.js:124,296–314` calcula engajamento pela posição e retorna antes de `autoEngage`. A fila de `server/monster-events.js:9–12,20–24,31–36` filtra reserva e monstros de cenário. Hidra é uma carta épica do arquivo. Não houve disparo equivalente nas duas reproduções.
- **Regressão.** 6/6 passaram com `node --test --test-name-pattern='950500|951100|Tiranos da Ruína' tests/reserva-sol/lote-12.test.js tests/reserva-sol/lote-13.test.js tests/cenarios-ondas.test.js`. Cinco casos dos monstros comuns e um de progressão de Tiranos. O último cobre a aparição e derrota de Hidra, sem verificar o teste ao engajar. Os três experimentos acima usaram o motor em memória, sem navegador, TTS em execução ou suíte completa. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Continuar a seção 5 com as variantes Lanterna Fria / A Lanterna Pálida, Coisa / Ser Que Não Deveria Existir e Coração do Gelo / Coração de Gelo. Comparar imagens, nomes e resultados de busca.

## 29/12/2026 · Revisão da base e do cérebro · Lote 44 · Lanterna, Nyogtha e Coração de Gelo

**As três duplas de nomes se referem aos mesmos elementos, mas as buscas separam as variantes.** Ao conferir os encontros do Coração, reproduzi duas falhas independentes da grafia. O Web permitiu vencer pelo #100 sem resolver o Mito ou as perdas e pelo #98 sem teste ou custo. As regras estruturadas já descrevem essas exigências. Nenhuma correção aplicada.

### Fontes e grafias

Conferi as imagens do acervo e do cache do TTS vinculadas a `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A seção 5 do guia, linhas 131–137, orienta tratar as variantes como equivalentes na busca. As contagens abaixo distinguem ocorrências no texto de faces encontradas por pesquisa.

- **A Lanterna Fria / A Lanterna Pálida.** O título da ficha de cenário `59400` nos dois lados é “A Lanterna Fria”, assim como o artefato #90. Em inglês ambos são *The Pale Lantern*. O Global PT usa “A Lanterna Pálida” para `the_pale_lantern` na linha 7947 e para a tempestade na 33538. Os objetos dos baralhos de eventos e monstros usam “Pálida”. Os 24 eventos conservam essa grafia no campo de baralho. O Web usa “A Lanterna Fria” em `server/scenarios-data.js:798–801`. O mesmo nome pode designar o cenário ou o artefato, que têm IDs e funções diferentes.
- **Alcance da Lanterna.** Entre #82 e #90, a expressão completa “Lanterna Fria” aparece em #82, #83 e #85 nos dois lados e em #90 na frente. Não consta por extenso em #84, #86, #87, #88 ou #89. Também está nos eventos `55600` e `56600` e nos dois lados da ficha. Total de 19 ocorrências em 11 faces de texto. A busca por título também encontra o verso de #90, que traz “A Máscara Quebrada” e “Luz Moribunda”.
- **Coisa / Ser Que Não Deveria Existir.** O verso de #122 usa “Ser” e o de #126 usa “Coisa”. Em inglês, ambos remetem a *The Thing Which Should Not Be*. O verso de #125 liga expressamente o epíteto a Nyogtha. Na biblioteca, “Ser” aparece ainda nos dois lados de #125 e nos versos de #128, #129 e #130. “Coisa” aparece apenas no verso de #126. A mudança está na narrativa. No verso de #126, ambas as línguas declaram vitória e mandam devorar cada investigador na Casa da Bruxa. O Web trata os dois efeitos em `server/decisions.js:604–608`.
- **Coração do Gelo / Coração de Gelo.** A frente de #100 começa com “do Gelo” e identifica o espaço com “de Gelo”. O verso usa “de Gelo”. O inglês usa *Heart of Ice*. As duas formas também coexistem no verso de #94. Em #97 e #98 a frente usa “do” e o verso “de”. Total de quatro ocorrências de “do” e sete de “de”. As referências dizem respeito à mesma pedra de Ithaqua.

| Fonte visual | CardID PT → EN | Prefixos da frente PT → EN | Prefixos do verso PT → EN |
| --- | --- | --- | --- |
| Ficha da Lanterna | `59400 → 991500` | `F721D644 → E78B1610` | `29A5292E → CD001372` |
| #82, #83, #85, #90 | `51021/22/24/29 → 997621/22/24/29` | `7BFBCB4C → D198F229` | `1D68ECB7 → AD1E03BF` |
| #122 | `75600 → 997400` | — | `C826162C → 6D6D8F6D` |
| #125 | `76000 → 997100` | — | `BFA53688 → 37D1CE0C` |
| #126 | `76100 → 997000` | — | `FC546940 → 9DBD6878` |
| #94 | `940100 → 997633` | `5CB3A2F8 → D198F229` | `7E9FE71D → AD1E03BF` |
| #97, #98, #100 | `51036/37/39 → 997636/37/39` | `7BFBCB4C → D198F229` | `1D68ECB7 → AD1E03BF` |

### Índices e buscas

- **Base em leitura.** Comparei 44 lados de 22 registros entre `biblioteca.json` e `sides`, as 42 revisões existentes e as 19 regras dos códices entre `codice.json` e `codex_rules`. Coincidiram. O escopo inclui #82–90, #94, #97, #98, #100, #122, #125, #126, #128–130, a ficha e os dois eventos. A tabela identifica as faces comparadas visualmente. As demais referências foram verificadas nos dados.
- **SQLite.** Em `search`, consultas por frase completa retornaram 12 linhas para “Lanterna Fria” e zero para “Lanterna Pálida”, 1 para “Coisa Que Não Deveria Existir” e 6 para “Ser Que Não Deveria Existir”, 4 para “Coração do Gelo” e 6 para “Coração de Gelo”. Os conjuntos não são intercambiáveis. Em `knowledge_search`, “Lanterna Pálida” recupera 24 entradas de encontros e nenhuma entrada de face. “Lanterna Fria” recupera as 12 entradas de face e outras referências, sem aquelas 24 entradas de encontros.
- **Playwright.** Em A Lanterna Fria preparei na mesa #90, #100, #122 e #126 para consulta manual. Das seis variantes, nenhuma localizou essas cartas em “Cartas da partida”. “Lanterna Fria” localizou a ficha de cenário em “Tudo” e “Em jogo”. Nenhuma variante encontrou manual. Os oito controles por número localizaram os quatro códices nas duas buscas. Foram 32 consultas. Em `client/app.js:362–365,382–387`, a pesquisa das cartas usa os nomes e categorias disponíveis na mesa ou no catálogo. Os códices aparecem por número. Só equiparar grafias nos títulos não alcançaria o texto narrativo.

### Duas falhas de automação reproduzidas em Filhos de Ithaqua

1. **#100 · Estilhaçando a Pedra.** A frente PT e EN exige comprar duas fichas do Mito para virar um marcador local. Até duas pistas da ficha do cenário podem substituir igual número de fichas. Depois, sofrer um dano ou horror por perdição na vizinhança. Ver também o Global PT nas linhas 44762 e 45765 e EN nas linhas 51480 e 52483. Em memória, partindo de #94 com três marcadores azuis, testei zero e duas pistas. As duas partidas terminaram em vitória com três comandos consecutivos, sem gastar pistas, escolher substituições ou sofrer perdas.
2. **#98 · Selando Ithaqua.** As duas frentes exigem teste de Conhecimento −1 e, no sucesso, gastar uma pista da ficha ou colocar três perdições no próprio espaço para virar um marcador. Preparei #93 com três marcadores verdes e um branco, que foi transferido para a ficha na escolha de #98. Sem pistas, o Web virou os três verdes sem teste nem novas perdições e declarou vitória.

**Reprodução no navegador.** Duas salas preparadas na fase de encontros com Agnes na Lanchonete da Velma, três marcadores locais, zero pistas na ficha, duas perdições locais e seis fichas no repositório. Em cada sala cliquei três vezes em “Virar marcador no espaço” no Códice, conferindo o SQLite temporário a cada passo. Os marcadores virados passaram de zero a três na mesma fase. O estado final foi Vitória, com seis fichas no repositório, vida e sanidade em 6/6 e sem decisões intermediárias. No #98 a perdição permaneceu em dois. Chrome 1440 × 900, porta dinâmica e banco isolado, sem erros de página ou console. Os preparativos controlaram a entrada no desfecho, sem jogar as campanhas completas.

**Causa observada.** `client/turn.js:540` oferece o botão e `client/app.js:751–754` só prepara testes para #96 e #97. Em `server/scenario.js:2967–2980`, o caminho de #98 e #100 vira o marcador diretamente e verifica vitória. O teste de seis jogadores em `tests/playtest-extensivo-6p.test.js:819–842` usa comandos repetidos em #100 e verifica a vitória, sem validar os custos impressos.

**Regressão.** 4/4 passaram com `node --test --test-name-pattern='A Lanterna Fria|Filhos de Ithaqua|Obrigados a Servir' tests/cenarios-ondas.test.js tests/cenarios-segredos.test.js`. Esses casos não cobrem as duas falhas acima. Sem suíte completa ou execução do TTS. Apenas este acréscimo em `PROGRESS.md`.

**Próximo lote sugerido.** Concluir os pares da seção 5 com Azathoth se Aproxima / Aproximação de Azathoth, Retaliador / Retaliar e Umbral / Limiar. Manter em aberto as escolhas editoriais reservadas pelo guia.

## 29/12/2026 · Revisão da base e do cérebro · Lote 45 · Azathoth, Retaliador e Umbral

**As três duplas têm correspondências nas fontes, mas o Web e os índices não reúnem automaticamente as variantes.** As sete cartas de retaliação preservam a mesma regra. Em A Chave e o Portal, encontrei três falhas de decisão independentes da grafia. Nos códices #150 e #156, o Web aceita repetir uma condição para evitar perdição. No #156, também permite amaldiçoar quem possui Bênção Sombria. Apenas registro, sem correções ou escolha definitiva de terminologia.

### Comparação com as fontes

Conferi as imagens vinculadas aos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`, as transcrições e os scripts dos saves. A seção 5 de `GUIA_CODEX_REVISAO_BASE_E_CEREBRO.md` (linhas 138–140) pede equivalência na busca. A linha 73 deixa em aberto as escolhas editoriais Retaliador/Retaliar e Umbral/Limiar.

**Azathoth se Aproxima / Aproximação de Azathoth**

- As fichas PT `40403`, `588503` e `594703` compartilham as imagens `326D7705 / 858D6FE3`. A frente e o verso imprimem “Azathoth se Aproxima”. A EN imprime *Approach of Azathoth* (`4EE755C8 / 9E636CEB`). Também conferi o rodapé do evento `1706`, Docas do Rio, 12/24 (`A5CC80AB → 7DBB73E4`, posição 6). Os 24 eventos da biblioteca e os nomes dos objetos dos baralhos PT seguem a forma impressa.
- “Aproximação de Azathoth” aparece no Global PT, linhas 7942 e 33513, como nome de cenário e rótulo com “Rubro Cósmico”. O Global EN relaciona essa variante ao mesmo título inglês nas linhas 1484 e 2021. O Web usa a forma impressa em `server/scenarios-data.js:238–245`. A chave `approach_of_azathoth` e o identificador interno `azatoth-se-aproxima` (sem o primeiro h) estão vinculados em `mundo.json`. O identificador coincide com o dos 24 eventos. Na partida de controle, Agnes começou na Estação Ferroviária com #2 e #3 no códice, como no verso da ficha. Não apareceu falha de preparação ligada ao nome.

**Retaliador / Retaliar**

Todas as sete faces de combate em inglês imprimem *Retaliate*. As duas redações PT descrevem a mesma verificação após uma ação de ataque. Cada monstro engajado com essa palavra-chave ataca o investigador se ele não causou dano àquele monstro como parte da ação. Causar dano a outro alvo não evita o ataque. Ver *Sob Ondas Tenebrosas*, p. 7, e *Segredos da Ordem*, p. 6, textos dos manuais em `private/rules.json`.

| Face PT · ID EN | Nome | Termo PT | Imagem PT → EN |
| --- | --- | --- | --- |
| `51013` verso · `997613` | #74 Pai Dagon | Retaliador | `1D68ECB7 → AD1E03BF`, posição 13 |
| `51043` verso · `997643` | #104 Wendigo | Retaliador | `1D68ECB7 → AD1E03BF`, posição 43 |
| `950300` frente · `51102` | Salivante Cruel | Retaliador | `FC071BAC → 79FB01FC`, posição EN 2 |
| `951000` frente · `51109` | Fera Guardiã | Retaliador | `50323D75 → 79FB01FC`, posição EN 9 |
| `91300` frente · `91300` | Cão Perseguidor | Retaliar | `73F5E85E → 4F264286` |
| `91800` frente · `91800` | Guardião da Loja | Retaliar | `D324B23D → 0EB0AE4E` |
| `92500` frente · `92500` | Aparição Vomitadora | Retaliar | `BA659F0E → 61211DC0` |

- Os cinco perfis comuns em `mundo.json` usam `retaliar`. Os dois épicos recebem essa chave em `server/monsters.js:74–77,90–93`. A resolução em `server/actions.js:189–190` percorre os engajados. Em quatro testes adicionais com Agnes, Dagon e Wendigo retaliaram com 1 dano e 2 horrores quando sofreram zero dano. Com 1 dano causado ao alvo, nenhum deles retaliou. Os testes da reserva também cobrem o Cão Perseguidor quando o ataque acerta outro monstro.

**Umbral / Limiar**

- As três fichas de A Chave e o Portal (`563100`, `563200`, `991400`) compartilham `8E54D17C / DA788F6C`. A frente chama Yog-Sothoth de “Aquele que Espreita no Limiar”. O verso manda separar o baralho de encontros de “Umbral”. A ficha EN (`2A94EE99 / 966593DA`) usa *Lurker at the Threshold* e *Threshold encounter deck*. *Segredos da Ordem*, pp. 4 e 8, usa “Umbrais” e “Encontros de Umbral”. No Web, o baralho é `umbrais`, “Os Umbrais”, com seis cartas `94900–95400`. Convém associar as variantes na pesquisa preservando o contexto do baralho, do título e do epíteto.
- Na frente de #150 (`78600 → 994600`, `31940A07 → 2E82D578`), “No Umbral” corresponde a *At the Threshold*. Em #156 (`79200 → 994000`, `9FC654B9 → F4FC181A`), “Bem no Limiar” corresponde a *Upon the Threshold*. São cartas distintas, que podem coexistir. O verso de #150 manda adicionar #156 com oito perdições e manter #150.
- **Ajuste ao intervalo do guia.** Encontrei “Limiar” em #151, #152 e #154–159. Conferi os dois lados de #153 (`78900`), que não trazem nenhum dos dois termos. A referência continua no verso de #160 (`79600 → 993600`), fora do intervalo listado. A palavra também aparece em outros contextos, como #20 e a ficha de Diana Stanley. Não se deve inferir que toda ocorrência remeta ao baralho.

### Falhas reproduzidas após os testes de Determinação

- **#150, verso.** Agnes já Fatigada pôde escolher “Ficar Fatigado” novamente após falhar e evitou a perdição no próprio espaço. O controle que escolheu perdição colocou 1.
- **#156, frente.** Agnes já Amaldiçoada pôde escolher “Ficar Amaldiçoado” outra vez e evitou as duas perdições no próprio espaço. O controle colocou 2.
- **#156 com Bênção Sombria (`565616`).** A condição foi oferecida e gravada mesmo com o talento na mão. Conferi a proibição de ficar Abençoado ou Amaldiçoado nas imagens PT e EN (`F1256ED8 → FB13EBD5`). A escolha deveria estar indisponível e o efeito deveria colocar as duas perdições.
- **Evidência.** O Guia de Referência, regras 400.1h e 432.4–5, restringe receber condições repetidas. Os dois saves tratam expressamente esses casos em #150 e #156. Se o investigador já tem a condição ou é imune, aplicam a perdição diretamente (Global PT 44901–44903 e 44931–44933, EN 51619–51621 e 51649–51651). A imunidade de `565616` está nas linhas PT 24007–24009 e EN 30724–30726. Em `server/decisions.js:709–720`, o Web oferece as duas opções sem essas verificações e atribui `mood` ou `condition` diretamente. A diferença independe do título de cada códice.

### Índices e validação

- **Base em leitura.** Em 27 registros, as 54 linhas de `sides` coincidem em imagem e texto com `biblioteca.json`. Conferi as 48 correspondências disponíveis em `revisoes.json`, 14 regras de códice e 5 de monstros contra o SQLite. A amostra incluiu as seis fichas, as sete cartas com retaliação, #150–160, o evento `1706`, #20 e a anomalia `977600`.
- **Busca integral.** Em `search`, frases completas retornaram 30 linhas para “Azathoth se Aproxima” e zero para “Aproximação de Azathoth”, 4 para “Retaliador” e 3 para “Retaliar”, 5 para “Umbral” e 34 para “Limiar”. O índice inclui o título de #150 também no verso. Os resultados de “Limiar” abrangem 27 IDs. Em `knowledge_search`, os registros de face mantêm a mesma separação e a forma “Aproximação de Azathoth” não retornou entradas.
- **Playwright, Chrome 1440 × 900, porta dinâmica e SQLite temporário.** Fiz 32 consultas em Azathoth com #150, #156, Salivante Cruel e Cão Perseguidor preparados na mesa. “Cartas da partida” não localizou cartas por nenhuma das seis expressões. No filtro “Em jogo”, só o nome impresso de Azathoth retornou a ficha. Os oito controles por número ou nome de monstro localizaram as quatro cartas nos dois painéis. Em “Tudo”, os dois termos de retaliação levam a manuais e verbetes distintos. “Umbral” encontra referências às peças e encontros, “Limiar” encontra Diana Stanley. A pesquisa não inclui o corpo de cada carta da mesa (`client/app.js:362–365,382–387`).
- **Playwright, decisões.** Sete salas de A Chave e o Portal com falhas de teste preparadas em memória, escolha no modal real e conferência do estado salvo. Além das três falhas e dois controles de perdição, testei #150 partindo de Motivado e #156 partindo de Abençoado. A falha no teste já descartou Abençoado antes da escolha. Sem erros de página ou console.
- **Regressão.** 21/21 passaram com `node --test --test-name-pattern='(91300|91800|92500|950300|951000|A Chave e o Portal)' tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-11.test.js tests/reserva-sol/lote-12.test.js tests/reserva-sol/lote-13.test.js tests/cenarios-segredos.test.js`. Esses testes não excluem as três falhas observadas nas decisões. Sem suíte completa ou execução do TTS. Apenas este acréscimo em `PROGRESS.md`.
- **Próximo lote sugerido.** Revisar o caderno desatualizado da seção 5. Começar por Luvas de Boxe (`993200`) e pelas mudanças de habilidade em `51500`, `713100` e `993300`, confrontando as anotações com as cartas atuais e a implementação.

## 29/12/2026 · Revisão da base e do cérebro · Lote 46 · Anotações desatualizadas do REGRAS_BOT

**Escopo e fontes.** Seção 5 do guia de revisão. Comparei o caderno e os JSON atuais com `arkham_cerebro_completo.zip` de 23/12. O caderno tem as mesmas linhas que `arkham_cerebro/docs/REGRAS_BOT.md`. Dos 1.352 registros de `biblioteca.json`, 33 mudaram, abrangendo 37 lados. Há mudança de texto em 23 cartas. Das 377 habilidades, quatro mudaram. Conferi visualmente as quatro frentes nos dois idiomas a partir dos baralhos de `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Abaixo, os pares de IDs e prefixos das imagens permitem reencontrar os originais. Os demais registros passaram por comparação de dados, com leitura visual adicional dos casos indicados.

### Quatro habilidades prioritárias

- **Luvas de Boxe** · PT `993200` / `2771BC70`, EN `1073900` / `476380F8`. A face 4 rende **$1**. As faces 2 e 6 causam respectivamente 1 e 2 danos. As linhas 562, 565, 944, 1335 e 1782 do caderno ainda falam em cura. Permanecem válidas as duas mãos, +2 de Força ao atacar e as proibições de troca e descarte. Em `habilidades.json`, `993200:tabela_luvas` já tem `face_4=ganhar_1_dinheiro`, mas o aviso ficou truncado em “4: receba ”. A regressão com dados 2, 4, 4, 6, 3 deu 3 danos e +$2 sem oferta de cura. O Web substitui o dano usual pela tabela (`server/actions.js:122,176–184`).
- **Convenção a confirmar.** O verso Derrotado (`993100`, `C63437CE`) restringe os sucessos a 2 e 6. A linha 1335 estende a restrição aos efeitos das Luvas. No Web, com Derrotado e as Luvas selecionadas, as faces de sucesso foram 2 e 6 (`server/abilities.js:274`), mas um 4 isolado com zero sucessos deu +$1 e zero dano. Com 2 e 4 houve +$1 e 1 dano. A diferença com a convenção é reproduzível. As cartas não dizem expressamente que o dinheiro exige sucesso. Preservar essa distinção para decisão do autor.
- **Enciclopédia** · PT `51500` / `A4D4763F`, EN `51500` / `CDCFB39F`. A ação dá dois dados adicionais no **próximo teste desta rodada** a um investigador no mesmo espaço, inclusive o próprio. “Próximo turno” nas linhas 987 e 1798 altera o momento e a duração. O JSON usa `proximo_teste_rodada`. O Web concede o bônus, permite a prévia sem consumo, consome no teste e limpa na virada (`server/windows.js:155`, `server/abilities.js:270–271,319`, `server/engine.js:313`).
- **Discreta** · PT `713100` / `8472CF3A`, EN `1072900` / `DDBBD27E`. O monstro no espaço recebe Elusivo se for **não épico e não caçador**. O “e/ou” das linhas 938 e 1761 incluiria indevidamente um caçador não épico ou um épico não caçador. O aviso atual usa “e”. Em `713100:elusivo_no_espaco`, os pré-requisitos estruturados só excluem épicos. O Web verifica também caçadores, mas há diferença entre o cálculo de rota e o engajamento, detalhada abaixo.
- **Cruzado** · PT `993300` / `B986C3A9`, EN `1074000` / `84E86B05`. Uma vez por rodada, quando um monstro no espaço causa dano ao investigador, ele pode sofrer **1 dano direto e 1 horror direto** para atacar imediatamente aquele monstro, em qualquer fase, ignorando restrições de ação. Nas linhas 562, 945 e 1783, a redação só explicita “direto” no horror. A lista de custos da linha 1783 deixa o dano comum e preserva a imediatidade omitida na 945. JSON e `card_abilities` marcam o dano como direto. O Web oferece recusa, aplica ambos diretamente e abre o ataque ao mesmo alvo. O enfileiramento está dentro de `if(t.attack)` (`server/decisions.js:80–92,188–203`). Continua em aberto o caso de dano causado por habilidade do monstro fora de ataque. Não contei esse caso como falha confirmada.

### Discreta · desvio pago reproduzido no Web

- **Evidência.** Guia de Referência original (`private/art/guia-de-referencia.pdf`, pp. 7 e 12), regras 409.2–409.3 e 441.2. A ação permite dois espaços gratuitos e o elusivo preparado não se engaja por mera entrada. A carta concede a palavra-chave ao monstro e menciona os investigadores no espaço. A regra 409.3 não detalha separadamente a passagem por Elusivo. A inconsistência demonstrada é com o próprio tratamento de Elusivo impresso pelo Web.
- **Reprodução em memória.** Em Azathoth, mapa limpo, Agnes na Estação Ferroviária com $3, Wendy RE com Discreta e Sumo Sacerdote `952900` preparado na Rua Arborizada 1. Encerrar o movimento nessa rua não engajou Agnes. Para ir à Ilha Não Visitada, a prévia descartou a rota de dois passos por essa rua e ofereceu Rua Arborizada 2 → Manicômio de Arkham → Rua Residencial 1 → Ilha Não Visitada. A ação guiada exigiu confirmação e, após aceite, registrou quatro passos e reduziu o saldo de $3 para $1.
- **Controles.** A mesma viagem custou zero em dois passos sem monstro, com Ritualista do Oculto `954500` elusivo impresso sem Discreta, ou com a própria portadora de Discreta atravessando o Sumo Sacerdote. Sem Discreta diante do Sacerdote, ou diante de Tíndalos Alfa `952300` caçador, a prévia manteve o desvio de $2. Em `server/monsters.js:233–250,312,481`, a rota passa o índice de quem se move e consulta só seus bens. O engajamento consulta todos os portadores presentes no espaço.

### Demais mudanças e persistência

- **Preparação RE.** O verso de Rex Murphy (`712400`, `8F3711CD`) traz **$2**, contra $3 na linha 831. O de Wendy Adams (`712800` na biblioteca, `993600` no save PT, GUID `d0bac0`, `B388431F`) traz **Prevenida e $1**, com escolha entre Amuleto de Proteção e Discreta. A linha 832 repetiu os bens da Wendy original da linha 812. Verifiquei as duas escolhas de cada ficha no motor. As quatro preparações coincidem com os versos atuais.
- **Transcrições.** Andarilho (`705300`, `1DED5C14`) permite escolher um espaço adjacente. Falta “pode” na linha 879, mas a 1685 já marca a escolha opcional. Cobrando Favores (`706200`, `6D6BC046`) é Talento — Ganha-Pão, contra Estoque na linha 886. Chame a Tempestade (`708600`, `F0801648`) começa por “Ação”, ausente na 904 e já cobrada na 1720. O verso de O Observador (`707100`, `82DA4EDE`) confirma Monstro — Presença Profana, compatível com a linha 893. A classificação antiga de Talento — Inato ainda aparece na busca.
- **Triagem dos demais.** Redação ou grafia nas linhas 856, 868 e 940 (`702300`, `703900`, `992700`), pontuação em `992600` e alterações narrativas nos versos `702900, 703300, 705500, 706300, 707200, 708000, 711600, 712000, 991100`. Sem alteração textual nos outros dez registros (`704600, 704700, 705900, 706700, 708400, 709600, 711200, 992800, 992900, 993400`). Não atribuí mudanças de regra a diferenças de imagem ou origem.
- **SQLite aberto somente para leitura.** Em `private/biblioteca/arkham.sqlite`, 35/37 textos de `sides` coincidem com a biblioteca. Permanecem antigos a frente de `51500` (imagem `15B87CF7`) e o verso de `991100`. Seis versos sem texto (`992700–992900` e `993200–993400`, de 100 em 100) ainda apontam para `3A757282`. Em **cada** índice, `search.body` e `knowledge_search.body` das entradas de carta, os 23 textos alterados continuam iguais ao pacote antigo. Os outros 14 lados coincidem. Isso explica por que uma busca pode contradizer a carta mesmo quando `sides` está certo.
- **Habilidades persistidas.** Dos 377 objetos de `card_abilities.data`, só dois diferem de `habilidades.json`, precisamente a cura das Luvas e o próximo turno da Enciclopédia. Em `knowledge_search`, as quatro entradas `habilidade:<ID>` conservam as formulações anteriores. Os geradores também mantêm as versões antigas em `tools/habilidades_bens.py:960–962,1101–1118` e `tools/habilidades_mercado.py:75–81`. Há risco de regressão ao recompilar. Não regenerei arquivos.

### Validação e continuidade

- **Playwright.** Chrome 1440 × 900, servidor local em porta dinâmica e SQLite temporário, sala de Azathoth com Wendy RE e Rex RE. O painel de recursos exibiu a conjunção correta de Discreta e o próximo teste da rodada para Enciclopédia. Ao confirmar Rex como alvo da carta preparada na mão de Wendy, o estado salvo atribuiu +2 apenas a Rex. Sem erros de página ou console. Os ensaios de rota e de dados foram feitos diretamente no motor em memória.
- **Regressão.** 6/6 passaram em `node --test --test-name-pattern='^51500|^993200|^Correções PT-BR|^Wendy Adams|^Andarilho|^Charlie Kane' tests/auditoria-investigadores-bens.test.js`. A cobertura existente de Discreta exercita o movimento da portadora. Não cobre o desvio pago de outro investigador. Sem suíte completa ou execução do TTS. Apenas este acréscimo em `PROGRESS.md`. Nenhuma correção aplicada.
- **Próximo lote sugerido.** Rastrear habilidades passivas e reações entre `habilidades.json`, `mundo.json`, `orquestrador.json`, `programas.json` e Web. Começar pelo alcance coletivo de Discreta e pelos gatilhos de Cruzado fora de ataque, verificando se existem fontes reais de dano que chegam sem a marca de ataque.

## 2026-12-29: Calvin com o modelo feito por Yuri

- O Calvin 3D do jogo passou a ser o modelo de Yuri (500 mil triângulos, 4K), reduzido a 100 mil, com boca que abre, dentes, língua, 144 ossos e as mesmas 16 animações do anterior.
- Arquivos trocados: `private/art/investigadores/calvin.glb`, `calvin-eco.glb` e `calvin.blend`. Nenhum código do jogo mudou.
- Pés e joelhos agora param no chão em todas as animações.
- Conferido no navegador, em desenho por software: parado, andando, dano, horror, loucura, morte, as seis cenas próprias dele, Proteção de Pele e Viagem Astral, sem erros na página. Não medido na placa de vídeo.
- O modelo anterior ficou guardado nos arquivos do projeto, em `efeitos-tcg/investigadores/calvin-antigo`.

## 29/12/2026 · Revisão da base e do cérebro · Lote 47 · Discreta e Cruzado no cérebro e no Web

**Escopo.** Retomei as duas pendências do lote 46. Comparei os dados com o resultado real de `compilarHabilidade`, `despacharEvento`, `calcularMovimentos`, `resolverEventoMonstro` e com as transações de uma partida de Azathoth. Separei sugestões indevidas do cérebro, efeitos omitidos pelo Web e dúvidas de interpretação. O desvio pago do lote 46 não entra como uma nova falha.

**Fontes originais.** Conferência visual das cartas do save PT `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e dos pares EN de `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Discreta `713100` / Unassuming `1072900` (GUID `8babb4`, imagens `8472CF3A` / `DDBBD27E`) e Cruzado `993300` / Cross Punch `1074000` (GUID `c400a3`, `B986C3A9` / `84E86B05`). Consultei também o original `private/art/guia-de-referencia.pdf`, pp. 3, 7, 11–14 e 19. As imagens de monstros abaixo foram identificadas pelo lado e pelo prefixo da imagem ou pela posição no baralho EN.

### Discreta · a palavra-chave pertence ao monstro

**Regra.** Cada monstro não épico **e** não caçador no espaço da portadora ganha Elusivo. Isso protege todos os investigadores ali. A regra 441.2 dispensa o engajamento automático. As regras 202.2a–b, 202.2f e 477.4 continuam exigindo a ativação dos preparados. Quando o monstro deixa de ter Elusivo e continua preparado junto a um investigador, aplica-se 477.5. Elite e Épico são propriedades diferentes.

- **Cérebro aceita um caçador.** Em `habilidades.json`, `713100:elusivo_no_espaco` usa `monstro_epico=false` e `aplica_elusivo_espaco=true`. Sem verificação do tipo de ativação, tanto o compilador quanto o despacho em `ao_engajar_monstro` aceitaram o caçador não épico e o espreitador, rejeitaram o épico e aceitaram um evento sem classificação. O aviso textual restringe corretamente o efeito. A validação de `server/abilities_engine.js:264` só consulta a indicação de épico. No Web, `server/monsters.js:233–242,311–312,481` consulta também a ativação de `mundo.json`. Tíndalos Alfa `952300` (verso `9E8CD99D`, caçador) pôde engajar. Os Mascarados `953200` (Elite 1, espreitador) ficaram preparados, como esperado.
- **Rotas inconsistentes.** `tools/orquestrador_spec.py:68` e `orquestrador.json → cartas_ativaveis.713100` dão à portadora `nao_engaja=true`. Em `server/orchestrator.js:854–855,950–963` isso elimina todos os bloqueios de monstro na rota. Em `calcularMovimentos`, com o grafo de Azathoth, $3, Estação Ferroviária → Ilha Não Visitada e Tíndalos Alfa na Rua Arborizada 1, o custo caiu de $2 para zero ao incluir `713100`. O mesmo ocorreu com um marcador sintético de épico. O Web mantém o bloqueio do caçador. No sentido oposto, a prévia do Web ignora a proteção de outra portadora já presente na rua, desvio de $2 demonstrado no lote 46. São cálculos diferentes.
- **Web omite a ativação inteira.** Com Wendy RE, Agnes e um espreitador elegível preparado na Estação Ferroviária, a fase terminou sem ataque **e sem resolver o verso**. Em `server/monsters.js:554–555`, o código considera somente o Elusivo impresso, agenda engajamento e encerra a ativação. A verificação de Discreta na linha 481 cancela o engajamento. O fluxo já deixou de executar `stalk`. A visão pública do monstro também manteve `elusive=false` nos cinco exemplos. Atacar voluntariamente cada um engajou o alvo e abriu o teste normalmente.

| Verso PT e perfil de mundo | Ativação impressa | Com Discreta no espaço | Controle sem investigador no espaço do monstro |
|---|---|---|---|
| Sumo Sacerdote `952900`, `A619AC48` | 1 perdição local | 0 | 1 local |
| Os Mascarados `953200`, `35BB887F` | 1 perdição local | 0 | 1 local |
| Ferino Escavador `92700`, `069F3C94` | 2 danos a cada investigador da vizinhança | 0 | Agnes perdeu 2 de vida na mesma vizinhança |
| Aprisionado no Gelo `951200`, `44C3DB9A` | 1 dano a cada investigador | 0 | Agnes perdeu 1 de vida |
| Ghoul Sacerdote `953400`, `8F75D689` | 1 dano a cada investigador | 0 | Agnes perdeu 1 de vida |

Nos três controles de dano, a Botica de Curiosidades abrigava o monstro e a resolução chegou à decisão de Wendy após aplicar a perda de Agnes. O Ritualista do Oculto `954500` (verso `FB93A69F`), com Elusivo impresso, abriu a escolha de perdição adjacente mesmo com Wendy no espaço. Portanto, o efeito omitido pode alterar tanto a perdição quanto a vida dos investigadores. A ausência de reação a esse dano suprimido não foi contada como falha adicional de Cruzado.

- **Web deixa o espaço de origem sem reavaliar.** Wendy RE e Agnes começaram juntas com o Sumo Sacerdote preparado. Wendy executou Mover até a Gazeta e encerrou o turno com `next`. O monstro ficou na Estação, sem engajar Agnes. O Web aceitou a ação normal de Agnes para a Botica, sem exceção de regra. Repetido com Os Mascarados. A função `relocate` (`server/monsters.js:317–321`) verifica o destino, deixando o espaço de origem sem a aplicação imediata de 477.5. Se Agnes ficar, o engajamento pode ocorrer mais tarde na fase dos monstros.

### Cruzado · origem do dano e identidade do alvo

**Texto e interpretação.** As duas frentes permitem, uma vez por rodada, sofrer 1 dano direto e 1 horror direto quando um monstro no espaço causar dano ao investigador, para atacar imediatamente **aquele monstro** em qualquer fase, ignorando restrições de ação. Não há exigência impressa de um ataque prévio. O guia distingue a alocação e o dano direto (434.3–4, 434.7–8), mantém o engajado no espaço (444.8) e reconhece dano por ativação de espreitador (449.2). A leitura adotada inclui dano que o texto do próprio monstro manda sofrer enquanto ele continua no espaço. Essa atribuição é uma interpretação da carta personalizada. O comportamento abaixo foi reproduzido independentemente dessa interpretação.

- **Cérebro aceita dano sem vínculo com o monstro.** Com `espaco_monstros=1`, `ator=proprio`, `dano=1` e janela `apos_sofrer_dano`, compilação e despacho ofereceram `993300:contra_ataque_cruzado` também para dano identificado no ensaio como vindo de evento ou de outra posição. Os campos adicionais de origem e posição não participam da validação. Dano zero, ator alheio, espaço vazio e uso já registrado na rodada impediram a oferta. O plano conserva os custos diretos e o ataque imediato, mas a operação `acao_extra` não carrega o identificador do causador. O aviso contém essa relação. Ver `server/abilities_engine.js:257,270` e `server/orchestrator.js:1746–1801`. Trata-se de uma sugestão possível no cérebro, sem oferta espúria demonstrada na interface.
- **Web restringe demais o gatilho.** `server/decisions.js:80–93` requer `t.attack`, dano restante no investigador e o ID do inimigo. O ataque normal traz esses campos (`server/monsters.js:487–489`). Os danos adicionais em `server/monster-events.js:56,103–105,117–119,169–170` conservam o nome da fonte, sem ID do causador na etapa de dano. As operações de monstro do cérebro identificam a carta de origem, mas a reação do Web depende de outra verificação. Foram observadas três omissões.

| Fonte original | Sequência reproduzida | Resultado |
|---|---|---|
| Andarilho Aterrorizado `951600` / EN `51115`, `0416C142` / `79FB01FC` posição 15 | Fase de ações, mover até a Gazeta, engajar e falhar em Influência −1 | Vida 6 → 5, monstro engajado, sem Cruzado. Sucesso derrotou o monstro sem dano. Se a falha ocorre na fase de monstros, o ataque posterior pode abrir Cruzado e mascarar a omissão. |
| Os Mascarados `953200` / EN `66515`, `8E4BAF44` / `DED1DBD6` posição 15 | Ataque impresso de 0 dano e 1 horror, depois escolher os 2 danos | Vida 6 → 4, sanidade 6 → 5, sem Cruzado. A alternativa de 1 perdição preservou a vida e corretamente não abriu reação. |
| Ameaça Corpulenta `92000` / EN `92000`, `DD0E36AD` / `58959900` | Investigador já Fatigado, recusar Cruzado após o dano normal e receber 1 dano extra por não poder ficar Fatigado novamente | Vida 6 → 5 → 4, sem nova oferta, apesar de a recusa não registrar uso. A separação do dano adicional como nova oportunidade é a leitura a confirmar com o autor. |

**Controles de reação.** Com dois ataques ordinários consecutivos, aceitar o primeiro cobrou 1 de vida e 1 de sanidade diretamente, abriu Atacar contra o ID correto, preservou as ações e impediu nova oferta na rodada. Recusar o primeiro permitiu aceitar contra o segundo. Prevenir todo o dano com Amuleto da Mamãe ou atribuí-lo integralmente ao Cão de Rua não abriu Cruzado. Corben Bouchard `23900` (frente `FA315B62`) exige dano após derrotá-lo. Como o alvo já saiu, não contei essa ocorrência como um contra-ataque perdido.

**Achado relacionado.** A frente de Cão de Rua `565602` (GUID `dc6ab0`, `F1256ED8` posição 2) manda revidar 1 dano quando o monstro fere o investigador ou o próprio aliado. `565602:revidar_cao_rua` aponta para `monstro_evento`. O Sumo Sacerdote recebeu 1 de volta em ambas as alocações. Os Mascarados receberam zero em ambas, mesmo quando os 2 danos ficaram integralmente no aliado. A linha 93 de `server/decisions.js` compartilha a condição de ataque de Cruzado.

### Validação e continuidade

- **Camadas consultadas.** Conferi os perfis de ativação e habilidades em `mundo.json`, as janelas e condições em `habilidades.json` e os modificadores e operações em `orquestrador.json`. Os 286 registros de `programas.json` são programas de encontro e não referenciam esses dois bens. A ausência ali não constitui divergência. No Web, a integração de eventos em `server/brain-web.js` e `server/reactions.js` não substitui os caminhos específicos de engajamento e dano.
- **Playwright.** Chrome 1440 × 900, porta dinâmica local, SQLite temporário, Azathoth, duas pessoas na sala e um cliente controlado por caso. Para isolar a carta, atribuí Cruzado a Agnes em memória. Wendy RE usou Discreta. Preparei os estados anteriores às decisões e conferi o estado salvo após os cliques. Oito casos concluídos, três de ativação e cinco de reação, incluindo o ataque normal e a alternativa de perdição. Nos três de ativação, refiz a navegação pelo botão de encerrar a fase, que abre o painel de resolução. Sem erros de página ou console. Demais comparações diretamente no motor.
- **Regressão.** 13/13 passaram, sem pulos, com `node --test --test-name-pattern='(Correções PT-BR|Cruzado|Andarilho Aterrorizado|953200|92000|952900|954500|952300|Discreta)' tests/auditoria-investigadores-bens.test.js tests/library-web.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-07.test.js tests/monstros-matriz-regras.test.js`. Esses testes cobrem os componentes isolados e não descartam as falhas das combinações. Sem suíte completa ou execução do TTS. Só este acréscimo em `PROGRESS.md`. Nenhuma correção aplicada.
- **Próximo lote sugerido.** Completar a janela `apos_sofrer_dano` com Cão de Rua `565602`, Algemas `704500` e Sangue dos Mártires do Padre Mateo `706300`. Distinguir dano prevenido, alocado, simultâneo e causado por habilidade, preservando a identidade da fonte.

## 29/12/2026 · Revisão da base e do cérebro · Lote 48 · Cão de Rua, Algemas e Sangue dos Mártires

**Escopo.** Comparei as três reações da janela `apos_sofrer_dano` com o dano efetivamente sofrido por cada alvo. Para Algemas incluí também dano causado e desengajamento. A diferença mais abrangente está no Web, que verifica Cultista em vez de Humano ao liberar Algemas. Outro problema aparece quando o Cão revida e o Web atribui o golpe ao investigador. Os casos de dano por habilidade ampliam o achado do lote 47, sem contar novamente a mesma falha como independente.

### Evidências originais

Conferi as frentes nas imagens dos baralhos de `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A posição na folha de imagens começa em zero.

| Carta e GUID | PT / EN e prefixos das imagens | Leitura comum às duas línguas |
|---|---|---|
| Cão de Rua / Stray Dog · `dc6ab0` | `565602` / `992902` · `F1256ED8` / `FB13EBD5`, posição 2 | Após dano de um monstro ao investigador ou a este aliado, o próprio aliado causa 1 dano ao mesmo monstro. Vida 3 e sanidade 1. |
| Algemas / Handcuffs · `ca1c81` | `704500` / `1066500` · `FCF59597` / `D551BF27` | Uma vez por rodada, após o investigador causar dano a um humano não épico, desengajar-se dele ou receber dano dele, pode derrotar aquele monstro. |
| Padre Mateo / Father Mateo · `df526b` | `706300` / `1061400` · `5E806D3F` / `C6D4906D` | Sangue dos Mártires é obrigatório. Um ou mais danos sofridos pelo investigador rendem 1 espólio por ocorrência. O verso PT `013E0F60` já concede 1 espólio inicial. |

- **Manuais locais.** `private/art/aprenda-a-jogar.pdf` p. 15 e `private/art/guia-de-referencia.pdf` regras 413.2, 414.3, 434.3–4, 434.7–12 e 481.7–9 distinguem prevenção, dano na ficha e dano nos recursos. Dano direto não admite alocação. Para evasão e desengajamento consultei 408.2, 435.2, 436 e 446.5. A regra 467.10 usa as próprias Algemas como exemplo de derrota direta sem causar dano. O exemplo abrevia o requisito e chama a carta de especial. As duas imagens do mod especificam humano não épico e item comum. Usei a carta para esses detalhes.
- **Caderno e base.** `REGRAS_BOT.md:816,873,1160,1604,1678,1957` e os avisos das três habilidades conservam o núcleo das regras. Na linha 1160 o agente do revide é explícito. A síntese na 1957 usa “cause” e deixa essa autoria ambígua. Em `private/biblioteca/arkham.sqlite`, consultei em modo de leitura os seis lados em `sides` e os quatro objetos de `card_abilities` dos três IDs, incluindo Memento Mori. Todos coincidem com os respectivos textos e habilidades JSON. Nenhum dos 286 programas de encontro em `programas.json` referencia diretamente esses três IDs.

### Algemas · divergências reproduzidas

1. **Filtro de alvo incorreto.** `704500:prender_humano` exige humano e exclui épico. O filtro está em `tools/habilidades_bens.py:328–331` e é avaliado em `server/abilities_engine.js:264–266`. O Web distingue `human` e `cultist` em `server/monsters.js:42`, mas os três caminhos que registram o gatilho `human` consultam `cultist` em `server/abilities.js:117` (causar dano), `server/actions.js:209` (evadir) e `server/decisions.js:91` (receber dano de ataque). Não há verificação explícita de épico nesses três pontos. Não reproduzi um épico elegível por engano.
2. **Extensão verificada.** Dos 92 perfis de `mundo.json`, 22 têm Humano sem Cultista e 2 têm Cultista sem Humano. Conferi os 24 cabeçalhos nas imagens PT do save e executei Evadir com sucesso em cada caso. Os 22 humanos ficaram sem oferta. Os dois ghouls puderam ser algemados. Nos três Enormes confirmei a evasão temporária pela marca do investigador, sem exigir exaustão. A presença de Elite em Tumulto Violento não equivale a Épico.
   - Humanos indevidamente bloqueados · `23500, 23600, 24100, 24300, 24400, 24600, 24700, 91800, 91900, 92800, 950100, 950600, 951200, 951600, 951700, 954400, 954600, 954900, 955300, 955400, 955500, 955900`.
   - Cultistas não humanos indevidamente aceitos · Ghoul Sacerdote `953400` (`31EF5E27`) e Ghoul Acólito `954800` (`3417BC2C`).
3. **Confirmação das três janelas.** Para cada um dos seis monstros abaixo testei separadamente receber o ataque, causar 1 dano não letal e evadir. Tentei ativar a carta no servidor em cada uma das 18 combinações. Assassinos Brutais `23600` e Aprisionado no Gelo `951200` foram recusados nas três. Os dois ghouls foram efetivamente retirados do mapa nas três. Os controles se comportaram como esperado, com Sumo Sacerdote `952900` aceito e Tíndalos Alfa `952300` recusado.
4. **Autoria do dano.** Tommy, com Algemas e Cão de Rua, atribuiu todo o dano de Sumo Sacerdote ao Cão. Tommy não perdeu vida, não atacou e não se desengajou. O revide do aliado registrou `monsterDamage` e `human` em nome de Tommy. O Web aceitou Algemas e retirou o monstro. A mesma alocação a Patavinas, sem revide, manteve Algemas indisponível. Com Amos Blythe `36700` (frente `409E0583`, GUID `a9b1aa`, exige dano causado por você), a oportunidade também apareceu após só o Cão causar dano. Foi possível exaurir o monstro e abrir a cobrança de 1 dano de Amos. Ver `server/decisions.js:93`, `server/abilities.js:101–118` e `server/windows.js:163–165`.
5. **Derrota direta e alvo.** Em `server/abilities.js:690–692`, Algemas chama `damageMonster` pelo valor de vida do monstro. Após uma evasão sem dano, a ativação retirou o alvo e criou o registro `monsterDamage`, contrariando a distinção da regra 467.10. Não observei recompensa de ataque por essa derrota. Além disso, com dois Sumos Sacerdotes e dois sucessos em Evadir, os dois ficaram exaustos, mas apenas o último ID permaneceu em `triggers[0].human`. Mesmo indicando o primeiro na ativação, o segundo foi derrotado. Não houve escolha entre os dois. O limite de uma utilização na rodada foi respeitado. Ver `server/abilities.js:14–22,229` e `server/actions.js:202–212`.
6. **Outras origens.** Ao descartar Patavinas `704800` para desengajar e exaurir Sumo Sacerdote, não houve oferta de Algemas. A fase seguiu até a preparação e o monstro voltou a engajar. O ramo em `server/decisions.js:23–29` retorna sem registrar o desengajamento. Também não houve oferta após Tommy escolher receber 2 danos de Os Mascarados `953200`, humano cultista não épico. O dano veio do texto posterior ao ataque de zero dano, fora do caminho que grava o gatilho.

### Cão de Rua e Padre Mateo · alocação e fonte

Partidas preparadas com o Cão real retirado de especiais (`especiais-14-dc6ab0`). Mateo começou com vida 5, sanidade 7 e 1 espólio. Valores abaixo são variações, sem contar o espólio inicial.

| Situação | Vida perdida por Mateo | Espólios ganhos | Dano de revide observado |
|---|---:|---:|---:|
| Aprisionado no Gelo, 2 danos em Mateo | 2 | 1 | 1 |
| Mesmo ataque, 1 em cada | 1 | 1 | 1 |
| Mesmo ataque, 2 no Cão | 0 | 0 | 1 |
| Sumo Sacerdote, 1 inteiramente em Patavinas, Cão presente | 0 | 0 | 0 |
| Sumo Sacerdote, 1 prevenido por Amuleto da Mamãe | 0 | 0 | 0 |
| Efeito de carta sem monstro, 2 danos diretos | 2 | 1 | 0 |
| Efeito de carta sem monstro, 1 em cada | 1 | 1 | 0 |
| Os Mascarados, 2 danos posteriores em Mateo | 2 | 1 | 0 |
| Os Mascarados, 2 danos posteriores no Cão | 0 | 0 | 0 |
| Andarilho Aterrorizado, falha em Influência, dano em Mateo | 1 | 1 | 0 |
| Mesma falha, dano no Cão | 0 | 0 | 0 |

- **Sangue dos Mártires.** Não encontrei perda ou duplicação no Web nos casos observados. A prevenção parcial de 2 para 1 ainda deu 1 espólio. Dois ataques separados de Sumo Sacerdote elevaram o total de 1 para 3. Com Ameaça Corpulenta `92000` e Mateo já Fatigado, o dano inicial e o adicional renderam dois espólios quando ambos atingiram Mateo. Quando apenas o adicional foi para o Cão, o ganho total foi um. A fila tratou as perdas como ocorrências distintas. O Web emite `damage` uma vez pelo saldo positivo do investigador após alocação (`server/decisions.js:51–79`, `server/effects.js:80,107–114,188`, equipamento inicial em `server/engine.js:129`).
- **Cão de Rua.** O Web revidou uma vez por ataque comum mesmo com dano dividido. Em Os Mascarados (`953200`, `8E4BAF44`) e Andarilho Aterrorizado (`951600`, `0416C142`), o causador continuou presente e não houve revide em nenhuma das duas alocações. Na Ameaça Corpulenta (`92000`, `DD0E36AD`), apenas o ataque inicial causou revide. As frentes vinculam a reação ao monstro que causou o dano. A interpretação de que o dano ordenado pela própria habilidade pertence ao monstro é a mesma adotada no lote 47. A perda de identidade ocorre em `server/monster-events.js:56,103–105,117–119,169–170` e a resposta está dentro de `if(t.attack)` em `server/decisions.js:80–94`.
- **Caso a decidir.** Com 2 danos prévios no Cão, alocar o terceiro descartou o aliado e mesmo assim causou 1 dano ao atacante. Também houve revide ao atingir a sanidade do Cão no mesmo ataque que lhe causou dano. O descarte antecede a consulta à lista inicial de recursos. A regra 481.8 confirma o descarte. Não classifiquei como erro certo a ordem entre ele e o revide pendente.

### Cérebro e validação

- **Limite dos dados do evento.** Testei diretamente `compilarHabilidade` e `despacharEvento` com as três habilidades. Ambos aceitaram o Cão para dano de evento sem monstro, pois os requisitos só exigem ator próprio e dano positivo. Também aceitaram Algemas com dano zero na janela de dano sofrido de humano não épico. Com ator próprio, dano positivo, indicação de humano e um campo extra de alvo aliado, ofereceram as três habilidades. O campo extra não é um discriminador implementado. Com ator alheio recusaram as três. A simulação mostra que o resultado depende de quem monta o evento e informa o dano líquido. Não demonstra ganho indevido de espólio na interface. A verificação de humano e a exclusão de épico funcionaram no cérebro quando indicadas. Referências em `server/abilities_engine.js:225,264–270`, `tools/habilidades_especiais.py:507`, `tools/habilidades_investigadores.py:236` e `server/orchestrator.js:1746–1801`.
- **Playwright.** Chrome 1440 × 900, porta dinâmica e SQLite temporário. Nove salas de Azathoth com dois assentos, um cliente controlado por caso. Preparei as decisões em memória, confirmei as distribuições ou acionei a carta pelo painel de recursos e conferi o estado salvo. Três divisões dos 2 danos, prevenção total, 2 danos de Os Mascarados no Cão, Algemas contra Aprisionado no Gelo, Ghoul Sacerdote e Sumo Sacerdote, e a ativação indevida após o revide do Cão. Sem erros de página ou console. Os casos restantes foram exercitados diretamente no motor. Para isolar os efeitos, as combinações de recursos foram preparadas sem exigir sua obtenção natural na partida.
- **Regressão.** 19/19 passaram, sem pulos, com `node --test --test-name-pattern='(aloca|distribui|preven|Proteção de Pele|Amuleto da Mamãe|perdas|Patavinas|953200|92000|951200|952900|953400|954800|Assassinos Brutais|Andarilho Aterrorizado|Padre Mateo)' tests/resources.test.js tests/monstros-matriz-regras.test.js tests/library-web.test.js tests/pactos.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-07.test.js`. Esses testes existentes não cobrem toda a matriz acima. Sem suíte completa ou execução do TTS. Somente este acréscimo em `PROGRESS.md`, sem corrigir arquivos do jogo.
- **Próximo lote sugerido.** Revisar a autoria do dano e os efeitos após dano ou derrota, começando por Amos Blythe `36700`, Delilah O'Rourke `36900` e os talentos Aleijador `43800` e Limpador `44600`. Separar ataque, dano por aliado, derrota direta e escolha entre vários alvos elegíveis.

## 29/12/2026 · Revisão da base e do cérebro · Lote 49 · Autoria do dano e reações à derrota

**Escopo.** A partir do lote 48, separei três perguntas. Quem causou o dano, qual ação o originou e quem derrotou cada monstro. Comparei o cérebro com as transações do Web em Azathoth e, para verificar os talentos no contexto original, nas duas alianças de Tiros na Escuridão. As falhas reproduzidas incluem a oferta de Amos para alvos inválidos, a perda da identidade de um dos alvos, a classificação da ação #44 como ataque e a atribuição de derrotas do Cão ao investigador.

### Fontes e correspondência dos dados

Conferi visualmente as quatro frentes em `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Mesmo CardID nos dois idiomas. Os prefixos abaixo identificam as imagens dos baralhos.

| Carta · GUID | Imagens PT / EN | Condição e efeito |
|---|---|---|
| Amos Blythe `36700` · `a9b1aa` | `409E0583` / `D2C0385A` | Após o investigador causar dano a um não épico, pode sofrer 1 dano para exaurir aquele monstro. Sem exigência de ataque ou de estar no mesmo espaço. |
| Delilah O'Rourke `36900` · `5fe3f1` | `18A52A5B` / `21610BB3` | Após o investigador causar dano como parte de Atacar, pode causar mais 1 dano a um monstro no seu espaço. Pode escolher outro alvo local. |
| Aleijador / Legbreaker `43800` · `1a9976` | `5A58840B` / `7CEEAF7F` | Reputação Sheldon. Quando o portador derrota um O'Bannion, pode recuperar 1 vida ou ganhar $1. |
| Limpador / Cleaner `44600` · `d2e784` | `6DF81428` / `B7E30FC6` | Reputação O'Bannion. Quando o portador derrota um Sheldon, pode recuperar 1 sanidade ou concentrar uma proficiência à escolha. |

- **Manuais.** `private/art/guia-de-referencia.pdf`, regras 403.2, 403.5–7, 434.7–8, 434.15, 435.2, 446.5 e 467.10. A exaustão é impossível para um Enorme. Uma derrota pode ocorrer sem dano e o ícone de espólio depende de derrota como parte de Atacar. `private/art/faq.pdf`, p. 2, confirma a restrição do espólio no exemplo de Secagem. Os talentos de reputação não exigem ataque.
- **Base.** `REGRAS_BOT.md:321–324,1863,1865,1904,1914` e `habilidades.json` preservam as distinções principais. Os quatro objetos de `card_abilities.data` e os oito textos de `sides` em `private/biblioteca/arkham.sqlite` coincidem com os JSON. Consulta somente de leitura. Nenhum dos 286 programas de encontro em `programas.json` referencia esses IDs. As quatro entradas de `orquestrador.json` não são ações manuais de topo.
- **Cérebro.** Em chamadas diretas, `compilarHabilidade` e `despacharEvento` concordaram. Com dano próprio de ataque e alvo no espaço, ofereceram Amos e Delilah. Para dano de feitiço, só Amos. O sinalizador de épico excluiu Amos. Ator alheio ou aliado excluiu ambos. Os dois talentos distinguiram o subtipo correto e recusaram a derrota de outro investigador. A comparação literal em `server/abilities_engine.js:267` aceitou `O'Bannion` e recusou `O’Bannion`. Os perfis consultados em `mundo.json` usam a primeira forma. Não reproduzi falha por apóstrofo na partida.
- **Limites da validação.** Com a janela de dano já declarada, o cérebro aceitou dano zero e não excluiu Amos ao receber a indicação adicional de Enorme. Marcar o ator como próprio mantendo “aliado” só na origem também permitiu Amos. São ensaios de entrada do cérebro. No Web, um ataque com zero sucessos não criou a reação (`server/abilities.js:101–111`).

### Amos Blythe · custo cobrado e alvos perdidos

1. **Épicos.** Contra Umôrdhoth #19 (`590913`) e Serviçal de Yog-Sothoth #28 (`590922`), confirmei o tipo Monstro Épico nas posições 13 e 22 da folha PT `F56EF25A`. Após 1 dano, o Web ofereceu Amos contra ambos. Aceitar contra #28 exauriu o épico e reduziu a vida de Tommy de 6 para 5. Contra #19, também Enorme, cobrou sem exaurir. Em `server/windows.js:75` o contexto de compilação fixa `monstro_epico:false`, embora o cérebro saiba recusar o alvo quando recebe o valor verdadeiro.
2. **Enormes não épicos.** Assassinos Brutais `23600` (`11FB3890`) e Sicários `24300` (`6F5FCCF0`) proíbem expressamente exaustão nas frentes PT. A ativação aceitou os dois e cobrou 1 dano sem produzir exaustão. Em `server/windows.js:163–165` a oferta só verifica o ID local e se o monstro já está exausto. `server/monsters.js:121–128,295–302` impede a mudança de estado, mas a cobrança é enfileirada mesmo assim. A regra de impossibilidade do efeito é clara. O problema prático é oferecer a opção e cobrar sem produzir o resultado anunciado.
3. **Distância.** Com Chame a Tempestade `708600` (`F0801648`), 1 sucesso atingiu Executor da Máfia `24400` e Falsificador Violento `24700` nas Docas do Rio enquanto a investigadora estava na Estação. Nenhuma oferta de Amos. Com a ação #44, Corben Bouchard `23900` e Siobhan Riley `24800` sobreviveram separadamente a 2 danos na Gazeta e também não houve oferta. Em ataques locais aos mesmos dois alvos, Amos apareceu. A seleção usa apenas `here` em `server/windows.js:19–20,163`. A limitação de espaço está impressa em Delilah e foi aplicada também a Amos.
4. **Vários alvos.** Na versão local da Tempestade, os dois monstros ficaram com 1 dano, mas só o último, Falsificador Violento, constou nas opções de Amos. A chamada em laço de `server/abilities.js:562–564` regrava um único `monsterDamage` por investigador (`server/abilities.js:14–22,110`). Repeti o efeito atacando o Executor e aplicando o dano de Delilah ao Falsificador antes de usar Amos. Apenas o último ID permaneceu. A perda da escolha é reproduzível, independentemente de quantas ativações caberiam em um efeito simultâneo.
5. **Controle.** Um ataque não letal contra o Executor local permitiu exauri-lo. O custo comum pôde ficar na ficha ou ser alocado ao próprio Amos, que permaneceu com 1 dano e deixou a vida do investigador intacta. A oportunidade de Delilah continuou disponível após o pagamento. A oferta indevida após dano causado apenas pelo Cão já foi demonstrada no lote 48.

### Delilah · a ação de Influência de #44 é tratada como ataque

- **Fonte decisiva.** Li frente e verso de #44 nas duas línguas, PT `25700` (`BC6812D6` / `B700EA0A`) e EN `999400` (`5A37AC69` / `AB8DDE2D`). A ação da fortaleza usa Influência. Em sucesso causa 2 danos a um rival em qualquer espaço e dá $1 ou uma concentração, conforme o lado. Não há instrução para realizar Atacar. A referência narrativa a atacar rivais não muda o tipo da ação.
- **Falha confirmada.** Em Tiros na Escuridão, aceitei a aliança de cada lado e usei `shots44Action` nas Docas do Rio e em La Bella Luna. O alvo remoto na Gazeta era Sicários ou Assassinos Brutais. Ambos sobreviveram com 2 danos. O Web registrou `attackDamage` e permitiu usar Delilah para derrotar o monstro elusivo de 1 vida preparado na fortaleza. Ocorreu nos dois lados e foi confirmado no navegador. `server/actions.js:248–262` chama `damageMonster` com o argumento de ataque verdadeiro. Esse argumento alimenta `server/abilities.js:107–111,121–129` e `server/windows.js:166`.
- **Efeito em cadeia.** Com dois jogadores, Siobhan Riley (`24800`, `127229CF`) e Corben Bouchard (`23900`, `FA315B62`) começaram com 2 danos de 4 de vida. Os 2 danos de #44 derrotaram cada um. O Web concedeu 1 espólio indevido e aplicou 1 horror por Siobhan ou 1 dano por Corben. As duas frentes exigem derrota como parte de Atacar para a penalidade e `mundo.json` preserva `apenas_ataque:true`. O filtro em `server/monster-events.js:12` recebeu a classificação errada. O avanço do marcador de #44 e a reputação do portador são devidos nessas derrotas pelo investigador.
- **Controles de Delilah.** Um ataque de 1 dano permitiu escolher o mesmo alvo ou outro no espaço. Um alvo na Gazeta foi excluído e uma tentativa explícita de selecioná-lo foi recusada. Um ataque letal ainda permitiu escolher o sobrevivente local. Após o uso, não houve repetição pelo próprio dano adicional. Os testes com Tempestade, Capanga e o revide isolado do Cão não abriram Delilah.
- **Interpretação em aberto.** Quando o golpe inicial deixou Siobhan ou Corben com 1 de vida e Delilah deu o golpe final, o Web ofereceu a reputação, sem espólio nem penalidade de ataque. A reação usa `damageMonster` sem o argumento de ataque. A carta exige que o dano inicial faça parte do ataque, mas não esclarece se o dano adicional herda essa classificação. A FAQ de Secagem não resolve esse caso. Não contei como falha confirmada.

### Aleijador e Limpador · quem derrotou o monstro

- **Autoria incorreta no revide.** Preparei Executor da Máfia (`24400`, `9B238355`) e Falsificador Violento (`24700`, `0E4B9FCA`) com 1 de vida restante. Nos dois casos todo o dano de ataque ficou no Cão de Rua (`565602`, `F1256ED8`, posição 2). A frente atribui o revide ao aliado. Mesmo sem dano sofrido ou causado pelo investigador nessa sequência, o Web ofereceu a reputação e permitiu receber $1 ou recuperar 1 sanidade. Também ocorreu com Agitador Ineficaz `24100` e Falastrão `24600`. Em partidas com a aliança já formada, os revides letais de Executor e Falsificador também avançaram respectivamente 1 dano e 1 horror na ficha de #44, cujo texto exige que você derrote o rival. A leitura de autoria segue o sujeito explícito do Cão e das duas frentes EN de reputação.
- **Caminho no código.** `server/decisions.js:93` passa o assento do dono do Cão para `damageMonster`. A derrota segue com o mesmo assento, sem distinguir o agente, em `server/abilities.js:77–99,121` e `server/scenario.js:1478–1495`. O teste do lote 48 sobre o golpe não letal e este sobre a derrota têm a mesma origem.
- **Controles que passaram.** Em derrotas por ataque do portador, confirmei as duas recompensas e a recusa de cada talento. Capanga `44100` e Contrato de um Estranho `62312` também ativaram as reputações, como permitem as cartas. Em Tiros, a Máscara Pálida `88500` pôs o monstro sob o baralho sem conceder recompensa de derrota. Com o Contrato, dois rivais da mesma gangue produziram duas oportunidades. Uma dupla mista ofereceu os dois talentos em sequência. No Chrome, recuperei 1 vida, recarreguei durante a segunda escolha e concentrei Força sem repetir a cura.
- **Multijogador.** Atribuí a reputação ao assento 0 e depois ao 1 em partidas separadas de Tiros. Nas derrotas por #44 causadas pelo assento 0, o marcador do cenário avançou em ambos os casos. A escolha pessoal só surgiu quando o assento 0 era o portador. Ver `server/reactions.js:114–130,275–276`.

### Validação e continuidade

- **Playwright.** Chrome 1440 × 900, porta dinâmica em localhost e SQLite temporário. Dez salas de dois assentos, um cliente controlado por caso. Estados preparados antes da decisão, clique no painel ou modal real e conferência do estado salvo. Três casos de Amos (Executor, Enorme, épico #28), dois revides letais do Cão, dois usos de Delilah após #44, um uso regular contra outro alvo, um Contrato com recarga e uma recusa de Limpador. Sem erros de página ou console. Os demais casos foram verificados diretamente no motor em memória.
- **Regressão.** 34/34 passaram, sem pulos, com `node --test --test-name-pattern='(Tiros na Escuridão|aloca|953400|950500|Capanga|recompensa|Tempestade|Cruzado|aliado|Ataque|ataque)' tests/cenarios-noites.test.js tests/monstros-matriz-regras.test.js tests/library-web.test.js tests/reserva-sol/lote-07.test.js tests/reserva-sol/lote-12.test.js tests/resources.test.js`. A seleção não cobre todas as combinações reproduzidas acima. Sem suíte completa ou execução do TTS. Só este acréscimo em `PROGRESS.md`. Nenhuma correção aplicada.
- **Próximo lote sugerido.** Continuar as janelas de dano e derrota com Lita Chantler `565608`, Água Benta `706600`, Intuição de Caçador `60100`, Tetsuo Mori `565701` e Jenica Capra `565705`. Distinguir dano do investigador e do aliado, derrota por ataque e derrota por ação de carta.

## 29/12/2026 · Revisão da base e do cérebro · Lote 50 · Lita Chantler, Água Benta, Intuição de Caçador, Tetsuo Mori e Jenica Capra

**Escopo.** Revisei a autoria do dano, o limite de mãos durante a ação, o destino da associação e a diferença entre derrotar um monstro e derrotá-lo como parte de Atacar. Os casos de #44 e do Cão de Rua ampliam os lotes 47–49. Não contabilizei o mesmo gatilho incorreto como uma nova causa para cada carta afetada.

### Cartas e regras originais

Conferi as cinco frentes em português e inglês pelos GUIDs dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Os prefixos e posições nas folhas, a contar de zero, identificam as imagens.

| Carta · GUID | CardID PT / EN · imagens PT / EN | O que as duas frentes estabelecem |
|---|---|---|
| Lita Chantler · `9478de` | `565608` / `992908` · `F1256ED8` / `FB13EBD5`, posição 8 | Quando um investigador causa dano a um monstro no espaço de Lita, **Lita** causa mais 1 dano ao mesmo monstro. A localização exigida é a do alvo. |
| Água Benta / Holy Water · `822f42` | `706600` / `1068000` · `2EEF1903` / `E30A9012` | Uma mão. Pode tratar os modificadores de ataque e evasão dos não humanos locais como +1. Depois de causar dano a um não humano durante Atacar, deve exauri-lo. |
| Intuição de Caçador / Hunter's Insight · `02225d` | `60100` nos dois saves · `6159B6FB` / `BF836996` | No começo do turno, teste opcional de Conhecimento. Se passar, associe a um monstro em qualquer espaço. Quem derrotar aquele monstro recebe o feitiço e analisa 1 pista. A recompensa não exige ataque. |
| Tetsuo Mori · `a85f0d` | `565701` / `993001` · `FDB748DD` / `CA1AB366`, posição 1 | Após derrotar um monstro como parte de Atacar, o investigador pode analisar 1 pista. |
| Jenica Capra · `5d2e5a` | `565705` / `993005` · `FDB748DD` / `CA1AB366`, posição 5 | Mesma exigência de derrota durante Atacar. Pode remover 1 perdição do próprio espaço. |

- **Manuais.** `private/art/guia-de-referencia.pdf`, regras 403.2 e 403.7 (ataque e espólio), 408.4 (pior modificador de evasão), 434.15 e 467.10 (derrota por dano ou efeito direto), 453.7–9 (horror antes do teste), 462.3 e 491.2c (mãos durante a ação). A p. 2 trata da ordem dos efeitos simultâneos. `private/art/sob-ondas-tenebrosas.pdf`, p. 8, explica que o texto associado pertence à carta que recebe a associação e que, descartada essa carta, a associação também é descartada. A FAQ local, p. 2, confirma a restrição de espólio a derrotas como parte de Atacar, com Secagem como exemplo.
- **Dados.** Em `private/biblioteca/arkham.sqlite` aberto somente para leitura, os dez textos de `sides` e sete objetos de `card_abilities.data` coincidem com `biblioteca.json` e `habilidades.json`. O caderno mantém as distinções principais em `REGRAS_BOT.md:1695–1696,1844–1845,1872,1876,1964`. A expressão “de volta” na síntese da linha 1845 não deve restringir a recompensa ao conjurador. Nenhum dos 286 registros de `programas.json` tem um dos cinco IDs. As três coincidências parciais de 60100 pertencem a `960100`.

### Lita Chantler · fonte do ponto adicional

- **Web soma os danos e perde a autoria.** Em `server/abilities.js:101–110,121–129`, se alguém no espaço do monstro possui Lita, a função acrescenta 1 ao dano original antes de verificar derrota. O golpe inteiro fica com o assento e a classificação de ataque recebidos. A carta identifica Lita como autora de um segundo dano. A interpretação adotada distingue a derrota causada pela aliada da derrota causada pelo investigador, como no lote 49.
- **Revide que não veio de investigador.** Contra Ghoul Sacerdote `953400` e, em outro ensaio, Assassinos Brutais `23600`, o dano de ataque ficou no Cão de Rua `565602`. O investigador não golpeou. O revide causou 1 dano sem Lita e 2 com Lita. Contra Sumo Sacerdote `952900`, o acréscimo chegou a derrotá-lo. A frente do Cão (`F1256ED8`, posição 2) atribui o revide ao próprio aliado. `server/decisions.js:93` encaminha esse dano pela mesma função dos investigadores. Esse caso viola a condição inicial de Lita independentemente de como se classifique o golpe final.
- **Golpe final e recompensas.** Em alvos com 2 de vida, 1 sucesso sem Lita deixou 1 dano e não abriu Tetsuo ou Jenica. Com Lita, 1 sucesso derrotou o alvo e produziu os mesmos benefícios de 2 sucessos sem a aliada. Sumo Sacerdote (`B0BC025F`) concedeu um feitiço. Aprisionado no Gelo `951200` (`392E07A4`) concedeu 1 espólio e um aliado. Nos dois casos Tetsuo e Jenica ficaram disponíveis. As recompensas impressas exigem derrota como parte do ataque. O Web não permite distinguir o ponto de Lita nessa decisão. Não encontrei na FAQ consultada uma decisão específica sobre a classificação desse dano posterior.
- **Controles.** Zero sucessos não gerou dano. Contra Ghoul Sacerdote com 4 de vida, 1 dano passou a 2 e 2 passaram a 3 com Lita. Transferindo o recurso para o outro assento, o ponto adicional só ocorreu quando Lita estava junto ao alvo. Com Chame a Tempestade `708600` lançado à distância, Lita nas Docas junto ao alvo acrescentou 1. Com Lita junto ao conjurador distante, o dano ficou em 1. Esse critério espacial do Web está de acordo com a carta.

### Água Benta · limite de mãos e exaustão

- **Falha de duas mãos.** Tommy atacou Tíndalos Alfa `952300` com Espingarda `565000` (`136FC938`, posição 0, duas mãos) e Água Benta no inventário. O Web recusou selecionar os dois recursos juntos. Selecionando só a Espingarda, `liveRoll.hands=2` e apenas o ID da arma ficou selecionado. Com 1 sucesso o alvo sobreviveu, sofreu 1 dano e ficou exausto pela Água Benta. Repetido contra Ghoul Sacerdote. A preparação respeita a capacidade em `server/abilities.js:247–269`. A resolução em `server/actions.js:191–195` só verifica posse, dano, tipo e bloqueio do monstro. O limite vale durante toda a ação (491.2c). Em `habilidades.json` as duas habilidades de Água Benta custam uma mão e o compilador recusou a exaustão com duas mãos já usadas.
- **Distinção importante.** A segunda frase é obrigatória e não exige ter escolhido a melhoria do modificador. Não contei a exaustão com uma mão livre e sem bônus selecionado como erro independente. A divergência demonstrada é o efeito adicional quando as duas mãos já estão ocupadas.
- **Controles.** Em Tíndalos Alfa, ataque e evasão passaram de 1 para 4 dados com Água Benta, substituindo −2 por +1. Falhar no ataque não exauriu. Contra Sumo Sacerdote e Aprisionado no Gelo, humanos, a seleção foi recusada e 1 dano de ataque não os exauriu. Na evasão conjunta de Tíndalos Alfa e Sumo Sacerdote, o acervo passou de 1 para 2 dados, pois o −1 humano continuou sendo o pior modificador. Ver `server/abilities.js:138–146`.

### Intuição de Caçador · escolha, associação e retirada do alvo

- **Momento da escolha.** As frentes colocam a associação depois do sucesso. O Web exige o ID antes de iniciar o teste. Com dois alvos válidos, inclusive um distante, a chamada sem alvo retornou “Escolha um alvo válido”. Escolhendo o distante, seu ID já estava em `g.test` antes da resolução e o sucesso vinculou diretamente a carta, sem escolha posterior. Ver `client/effects.js:40` e `server/abilities.js:232–234,436,457,581–583`. É uma diferença de sequência. Não demonstrei prejuízo quando os alvos permanecem os mesmos.
- **Associação sem monstro.** Em Tiros na Escuridão associei a carta ao Executor da Máfia `24400` e, em outra sala, ao Falsificador Violento `24700`. Após evadir, a Máscara Pálida `88500` (`20F41749`) devolveu o alvo ao fundo do baralho. Nos dois casos o monstro saiu da mesa, mas o feitiço permaneceu em `Associado`, sem dono e com `attached` apontando para o ID removido, inclusive após recarregar. Reproduzi também com o comando explícito de descarte do monstro e com o envio manual ao fundo. A regra de descarte da p. 8 é explícita para descarte. A Máscara usa a expressão “embaixo do baralho”, de modo que registrei separadamente a associação inválida e a interpretação do destino da carta. A remoção em `server/windows.js:167–169` e `server/engine.js:441–443,460–462` não passa pela resolução da associação na derrota.
- **Recompensa por autoria incorreta.** Em uma partida com uma pista, o Cão de Rua recebeu o dano e seu revide derrotou o monstro associado. O Web entregou o feitiço ao dono do Cão e analisou a pista, sem abrir Tetsuo ou Jenica. `server/abilities.js:77–81` usa diretamente o assento recebido. O fato de a carta não exigir Atacar não elimina a exigência de que o investigador tenha derrotado o alvo.
- **Controles.** O lançamento perdeu 1 sanidade antes do teste de Conhecimento e não foi oferecido após uma ação. Na falha o feitiço permaneceu na mão, sem associação nem repetição imediata. Derrotar outro monstro preservou o vínculo correto. Quando o segundo investigador derrotou o associado, recebeu o feitiço e analisou sua própria pista. Sem pista, ainda recebeu o feitiço e as duas pistas do conjurador ficaram intactas. A derrota direta pelo Contrato de um Estranho `62312` também concedeu a recompensa, corretamente sem exigir ataque.

### Tetsuo Mori e Jenica Capra · quantidade e tipo de derrotas

- **Ação #44.** Em Tiros, nas duas alianças, dei o talento de reputação ao outro assento para isolar as reações. O jogador ativo tinha 2 pistas e pelo menos 2 perdições locais. Um sucesso na ação de Influência de #44 (`25700`, frente `BC6812D6`, verso `B700EA0A`) derrotou o rival de 2 de vida na Gazeta. Tetsuo permitiu analisar 1 pista e Jenica removeu 1 perdição da fortaleza do investigador. Nenhuma das ativações deveria surgir nessa ação. É outra consequência de `server/actions.js:248–262` transmitir a classificação de ataque já isolada no lote 49.
- **Duas derrotas, uma oportunidade por aliado.** Dinamite `565022` (`136FC938`, posição 22) causa 5 danos a cada engajado como parte de Atacar. Com Executor e Falsificador engajados, ambos saíram. Havia 2 pistas e 2 perdições locais. Após usar cada aliado uma vez, permaneceram 1 pista e 1 perdição, sem segunda oportunidade. A fila de dano percorre os dois monstros em `server/abilities.js:638–644`, mas cada derrota substitui o mesmo registro `kill` do assento e o uso é gravado nesse único registro (linhas 14–22, 129, 225–227 e 699–702). O cérebro estabelece uso por evento e cada carta se refere à derrota de um monstro. A perda da segunda oportunidade está demonstrada em relação à leitura por derrota. Os manuais locais consultados não trazem decisão específica sobre essa combinação simultânea.
- **Controles.** Uma derrota normal permitiu as duas escolhas independentes, uma vez cada. A segunda ficou disponível depois da primeira. Sem pista apenas Jenica ficou disponível. Sem perdição local, inclusive com perdição só na Gazeta, apenas Tetsuo ficou disponível. O Contrato derrotou sem ataque e não liberou os aliados. O caso de Lita é descrito acima.

### Comparação direta e validação

- **Cérebro.** Comparei `compilarHabilidade` e `despacharEvento` nas janelas de dano e derrota. Ambos excluíram Lita para ator aliado e aceitaram o outro investigador classificado como presente. O pré-requisito `proprio_ou_espaco` filtra a posição relativa do ator, sem conferir a posição do alvo. Assim, o ator próprio passa mesmo sem indicação do local atingido e um ator distante é recusado mesmo que atinja um alvo junto a Lita. Ambos aceitaram uma janela de dano já declarada com quantidade zero para Lita e Água Benta. O ataque falho no Web não gerou essas reações.
- **Vínculo e recursos.** Só o booleano `associada` participa do filtro de Intuição. Mantendo-o verdadeiro, trocar o ID do monstro no evento não impediu a oferta do cérebro. No Web a derrota normal confere o ID real. Tetsuo e Jenica exigiram ator próprio e ação de atacar. O compilador recusou respectivamente zero pistas e zero perdições no espaço. Ver `server/abilities_engine.js:19–26,68–75,224–229,247–250,265,317`. Ensaios de entrada do cérebro não foram contados como falhas adicionais da interface.
- **Playwright.** Chrome 1440 × 900, porta dinâmica e SQLite temporário. Onze salas de dois assentos, um cliente controlado por caso, com estados preparados em memória. Resolvi dois ataques com Água Benta ou Espingarda, duas saídas pela Máscara, revide do Cão com Lita, derrota de associado, golpe final de Lita e controle sem ela, Dinamite e duas alianças de #44. Conferi o estado salvo depois dos comandos e das recargas. Em particular, os dois vínculos sem alvo persistiram e as duas ativações de #44 foram aceitas. Sem erros de página ou console. Demais ensaios diretamente no motor.
- **Regressão.** 40/40 passaram, sem pulos, com `node --test --test-name-pattern='(Intuição acompanha|Água Benta|mãos|perdas|associad|Dinamite|evadir|Ataque|ataque|recompensa|Tiros na Escuridão|Umôrdhoth|950500|953400|aliado)' tests/library-web.test.js tests/resources.test.js tests/monstros-matriz-regras.test.js tests/efeitos-gatilhos.test.js tests/cenarios-base.test.js tests/cenarios-noites.test.js tests/reserva-sol/lote-07.test.js tests/reserva-sol/lote-12.test.js`. Os casos existentes de Água Benta e Intuição cobrem o bônus e a transferência comuns. Sem suíte completa ou execução do TTS. Só este acréscimo em `PROGRESS.md`. Nenhuma correção aplicada.
- **Próximo lote sugerido.** Continuar a janela de derrota com Michael McGlen `702500`, Rede de Pesca `707300` e as duas habilidades de Zoey Samaras `708000`. Comparar derrota, descarte e retorno ao baralho, além do crédito pelo golpe final e do momento da reação.

## 29/12/2026 · Revisão da base e do cérebro · Lote 51 · Michael McGlen, Rede de Pesca e Zoey Samaras

**Escopo.** Comparei a autoria e o tipo da derrota, a transferência da Rede, a ordem das reações e o reconhecimento de Elite. Separei os problemas novos das consequências de #44 e do Cão de Rua já rastreadas nos lotes 48–50. Auditoria sem correções.

### Evidência original e dados

Conferi as imagens locais do mod pelos GUIDs nos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. As frentes PT e EN concordam nas condições abaixo. Os códigos das imagens são prefixos das folhas originais.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura das frentes |
|---|---|---|
| Michael McGlen · `a7571c` | `702500` / `1061100` · `21239687` / `51877113` | Em Busca de Vingança exige que Michael derrote um monstro como parte de Atacar. Escolhe recuperar 1 sanidade ou concentrar-se numa proficiência. Sem “pode”. Limite de concentração 1. |
| Rede de Pesca · `aadcf7` | `707300` / `1068500` · `C7B0BB71` / `E6C7E11F` | Uma mão. Durante o próprio turno, pode associar a um monstro não épico no próprio espaço para exauri-lo. O alvo não pode ficar preparado. Quem derrotar esse monstro recebe o item associado. Não exige Atacar. |
| Zoey Samaras · `5244f1` | `708000` / `1061500` · `434ECD66` / `4329778E` | Graça de São Jorge é opcional após derrota por Zoey. Remove 1 perdição do espaço dela ou recupera 1 vida. Atender ao Chamado é obrigatório quando o derrotado tem Elite. Ambas independem da ação usada. |

- **Manuais.** `private/art/guia-de-referencia.pdf` §§003–004 (partes impossíveis e ordem simultânea), 403.2 e 403.7 (ataque e espólio), 418.5e–g (épico), 431.8–10 (concentração), 434.15, 467.10–11 (derrota por dano, derrota direta e destino de monstros), 440.1–3 (Elite). Em `private/art/sob-ondas-tenebrosas.pdf`, p. 8, o texto da associação passa a valer no componente que a recebe. Descartar esse componente descarta também a associação. A FAQ local, p. 2, distingue a derrota por feitiço do requisito de ataque para espólio.
- **Paridade.** Abri `private/biblioteca/arkham.sqlite` em leitura. Os seis textos de `sides` e cinco objetos de `card_abilities.data` coincidem com `biblioteca.json` e `habilidades.json`. Os três IDs não aparecem entre os 286 programas de `programas.json`. `REGRAS_BOT.md:807,820,894,1590,1609–1610,1706–1707` preserva os requisitos principais. “De volta” no aviso da Rede é ambíguo quando outra pessoa derrota o alvo.

### Michael McGlen · Em Busca de Vingança

- **#44 libera a escolha indevida nas duas alianças.** Em Tiros na Escuridão, testei as duas faces de `25700` (`BC6812D6` e `B700EA0A`). O teste de Influência na fortaleza causa 2 danos a um rival em qualquer espaço. É uma ação própria do códice. Com o talento de reputação no outro assento, Michael derrotou o Executor da Máfia `24400` ou o Falsificador Violento `24700` na Gazeta. Em ambos os casos, Em Busca de Vingança permitiu passar de 3 para 4 de sanidade. Na aliança O’Bannion, passei pela escolha de concentração do próprio #44 antes de receber a segunda escolha de Michael. Em `server/actions.js:248–262`, a chamada de dano passa `true` para ataque. Isso dispara `kill` em `server/abilities.js:121–129` e por consequência a reação de `server/effects.js:84`. Mesma causa dos lotes 49–50.
- **Controles.** No ataque letal normal a escolha é obrigatória. Com uma concentração em Conhecimento, consegui trocá-la por Força e fiquei com uma ficha. A interface também deixa escolher recuperar sanidade com 4/4, encerrando sem mudança. Registrei como opção sem benefício, sem concluir que §003 obrigue a outra alternativa. Dano não letal, revide do Cão, descarte, envio ao fundo e derrota direta por Contrato de um Estranho não abriram a habilidade. Com Dinamite `565022` (`136FC938`, posição 22), derrotar dois engajados deu duas escolhas. Michael recuperou 1 sanidade e depois se concentrou em Força.

### Rede de Pesca · alvo e destino do item

- **Épicos aceitos.** O seletor incluiu Serviçal de Yog-Sothoth #28 (`590922`, `F56EF25A`), identificado na frente como Monstro Épico. Ativar gravou `net=0` e o deixou exausto. Nos ensaios diretos com os enormes #19 e #60 o vínculo também foi aceito, mas ficaram preparados e a Rede ficou indisponível. Já Tíndalos Alfa `952300` (`05FFFAAF`) é uma carta normal com Elite 1 e pode ser preso. `server/abilities.js:179,232–238,657–660` verifica local e vínculo, sem excluir épicos. `server/monsters.js:295–301` preserva a imunidade dos enormes à exaustão.
- **Outro investigador não recebe a Rede.** Silas prendeu Sumo Sacerdote `952900`. No turno seguinte, o segundo assento deu o golpe final com Atacar. Após recarregar, a Rede continuava nos bens de Silas e faltava ao vencedor. De volta ao turno de Silas, foi possível usá-la sobre outro monstro. Reproduzi a mesma ausência de transferência quando o segundo investigador derrotou Tíndalos Alfa com Contrato de um Estranho `62312` (`3E127CA9`, posição 12). A ativação guarda apenas o índice do dono no monstro e mantém o bem na lista original. O tratamento das associações em `server/abilities.js:77–81` procura `attached`, que a Rede não recebe.
- **Descarte sem derrota.** Ao descartar explicitamente o monstro preso, o item continuou disponível para Silas. A p. 8 exige descartar a associação nesse caso. O comando de enviar ao fundo também voltou a habilitar a Rede, embora ninguém tenha derrotado o monstro. O destino exato nessa segunda operação fica separado, pois a regra citada menciona descarte. Ver `server/engine.js:441–443,460–478`. O comando de fundo foi testado diretamente. Para a Máscara Pálida `88500` (`20F41749`), testei a retirada de alvo evadido sem Rede como controle das reações dos investigadores.
- **Controles.** O motor recusou uso fora do turno, alvo distante, segunda associação simultânea e preparação manual. A fase de monstros conservou o alvo normal exausto (`server/monsters.js:474`, `server/engine.js:674–679`). Quando o próprio Silas matou o alvo, o resultado visível coincidiu com a recuperação do item.
- **Cérebro.** Em `compilarHabilidade` e `despacharEvento`, `707300:associar_rede` foi recusada sem monstro local elegível ou com as duas mãos ocupadas. Com o indicador de alvo local elegível verdadeiro, informar que o alvo escolhido era épico não impediu a oferta. Em `707300:rede_associada`, o booleano de associação bastou. Tanto a janela passiva quanto a derrota de outro ID produziram juntos `bloquear_ativacao_monstro` e `retornar_carta_associada`. No plano passivo apareceu até o evento `receber_carta`. Faltam separar os momentos e identificar o alvo e o destinatário. São saídas do compilador, sem presumir execução dessas operações pelo Web. Ver `server/abilities_engine.js:19–26,146,224–225,258,264–265,317` e `server/orchestrator.js:1627–1658,1746–1796`.

### Zoey Samaras · Graça de São Jorge e Atender ao Chamado

- **Elite concedida pelo cenário não dispara a bênção.** O verso de #53, A Boca Abre, diz que o monstro com marcador branco recebe Elite 1. Conferi o GUID `e1749b`, PT `26400` / EN `998500`, imagens `F9066999` / `DDD76205`. #59 verso (`27000`, `FD3A1FF0`) põe outro marcador branco na cria disforme. Testei as cinco opções de O Silêncio de Tsathoggua, limitando o sorteio à carta desejada em cada sala. Com dois assentos, virei as cartas pelo motor, coloquei Zoey no espaço do alvo e deixei 1 de vida restante. Resolvi o ataque com 1 sucesso no navegador. Nos cinco casos o marcador passou para a ficha do cenário e Graça curou de 4 para 5. Zoey estava sem condição e deveria também ficar abençoada em todos.

| Origem · alvo marcado | Imagem | Vida mostrada | Campo `elite` | Bênção após a derrota |
|---|---|---:|---:|---|
| #53 · Rastejante `24000` | `ADAD3125` | 5 | 0 | Ausente |
| #53 · Fera Alterada `955600` | `19AE22B7` | 3 | 0 | Ausente |
| #53 · Rouba-Cadáver `953300` | `5766E263` | 6 | 1 | Aplicada |
| #59 · Massa Ondulante `24900` | `637ECAE1` | 4 | 0 | Ausente |
| #59 · Terror Mórfico `24500` | `86BB9062` | 6 | 1 | Aplicada |

- **Causa.** `server/scenario.js:2094–2108,2218–2232` assinala o marcador. `server/monsters.js:163,176–183` inclui o bônus na vida e exibe “Elite +1”, mas deixa `elite` com o valor impresso. Só `info.elite` dispara a reação em `server/abilities.js:99`. O teste de #53 em `tests/cenarios-noites.test.js:336–342` cobre o cálculo de vida, sem verificar a bênção. No cérebro, informar `monstro_elite=true` habilitou Atender ao Chamado mesmo fora de Atacar.
- **Autoria do revide.** Cão de Rua `565602` (`F1256ED8`, posição 2) atribui o dano ao próprio aliado. Com Tíndalos Alfa a 1 de vida, aloquei 1 dano ao Cão. O revide matou o alvo. Zoey pôde curar de 3 para 4 e ficou abençoada. `server/decisions.js:93` passa o assento de Zoey sem distinguir o aliado. `server/abilities.js:93–99` libera as duas reações. Pela distinção de autoria dos lotes anteriores, ambas são indevidas. O compilador e o despacho recusaram ator aliado e outro investigador para as duas habilidades e para Michael. Não encontrei na FAQ local um esclarecimento específico sobre o crédito do Cão.
- **Ordem fixa.** Para Tíndalos Alfa, tanto por ataque quanto por Contrato, o Web sempre perguntou primeiro pela Graça. Só após a resposta aplicou a bênção, inclusive ao passar. As duas reações têm o mesmo momento. O grupo não pôde escolher a ordem prevista em §004. `server/abilities.js:93–99` emite eventos separados e `server/effects.js:107–115,174–195` oferece ordenação dentro de um mesmo grupo. Não observei alteração no resultado final por essa ordem nos casos testados.
- **Controles.** Graça ofereceu cura, remoção quando havia perdição local e a possibilidade de passar. Na derrota remota por #44 ela removeu a perdição da fortaleza de Zoey. A ação de Influência é válida para Zoey. Contra um comum sem marcador, a cura não deu bênção. O Contrato contra uma elite ativou ambas. Com Dinamite houve duas oportunidades independentes de Graça, uma aceita e outra recusada. Os dois investigadores receberam uma decisão por derrota, diferentemente do registro único de Tetsuo e Jenica no lote 50. Dano não letal, descarte, fundo e retirada pela Máscara não dispararam as habilidades.

### Validação e continuidade

- **Playwright.** 19 casos concluídos no Chrome, 1440 × 900, portas locais dinâmicas, SQLite temporário, dois assentos e um cliente por caso. Estados preparados em memória, comandos pela interface e leitura do estado salvo após recarga. Foram cinco casos de Michael, seis de Zoey, três da Rede e cinco com os marcadores de #53 e #59. Sem erro de página ou console. Os casos de #44 partiram da rolagem de Influência, os de Dinamite e Cão da decisão resultante, e o de transferência da Rede do ataque do segundo assento. Controles adicionais executados diretamente no motor e no cérebro.
- **Regressão focada.** 29/29 passaram, sem pulos, código 0. Comando executado `node --test --test-name-pattern='(Rede de Pesca|[Ee]lite|[Éé]pico|[Aa]ssocia|[Dd]inamite|Tiros na Escuridão|Silêncio de Tsathoggua|[Cc]oncentra|[Aa]benço|[Dd]errotar|[Dd]errota de|Intuição acompanha|[Gg]atilho|[Dd]espachar|[Cc]ompilar|[Hh]abilidade)' tests/expansion.test.js tests/library-web.test.js tests/cenarios-noites.test.js tests/efeitos-gatilhos.test.js tests/reserva-sol/lote-01.test.js tests/reserva-sol/lote-02.test.js tests/reserva-sol/lote-07.test.js tests/orchestrator.test.js tests/abilities_engine.test.js`. Os testes existentes não cobrem todas as divergências acima. Sem suíte completa ou partida executada no TTS. Apenas este registro em `PROGRESS.md`, sem mudanças no motor, cérebro, base ou testes.
- **Próximo lote sugerido.** Revisar os bens iniciais de Zoey, Faca de Chefe de Cozinha `708100`, Crucifixo da Zoey `708200` e Arma Enfeitiçada `708300`. Conferir rerrolagens, limite de mãos, autoria após engajamento, escolha de arma de outro investigador e destino do feitiço quando a arma sai de jogo.

## 29/12/2026 · Revisão da base e do cérebro · Lote 52 · Bens iniciais de Zoey Samaras

**Escopo.** Conferi os três bens, as cinco habilidades estruturadas, a quantidade de dados em ataques alternativos, o momento do engajamento, o uso de mãos e o destino de uma associação. Mantive as escolhas de preparação de Zoey separadas (Faca e Crucifixo ou Faca e Arma Enfeitiçada).

### Fontes originais e paridade

Localizei as seis frentes nos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. A correspondência foi por GUID e leitura das imagens originais. PT e EN concordam nos requisitos.

| Bem · GUID | CardID PT / EN · prefixos PT / EN | Texto de jogo conferido |
|---|---|---|
| Faca de Chefe de Cozinha / Chef’s Knife · `be3a65` | `708100` / `1069100` · `87AAEDB3` / `968FF9D0` | Uma mão. +2 Força em Atacar. Em frase independente, soma 1 ao resultado de cada dado que o próprio investigador rerrolar durante um teste em que use o item. |
| Crucifixo da Zoey / Zoey’s Cross · `f9bf91` | `708200` / `1069200` · `7BF53ED7` / `EF48B5F5` | Uma mão, 3 de vida. Após engajar um monstro, pode causar 1 dano ao item para testar Determinação. Os sucessos causam dano ao mesmo monstro. |
| Arma Enfeitiçada / Enchant Weapon · `5301c6` | `708300` / `1069300` · `CF5A1D29` / `BDDADF29` | Sem mãos, custo de 1 horror. Teste opcional de Conhecimento no começo do turno. Se passar, associe a uma arma no seu espaço. Uma vez por rodada, durante Atacar, pode rerrolar um dado ou todos. |

- **Regras.** `private/art/guia-de-referencia.pdf` §§403.2–3 e 403.6 (engajamento antes do teste, troca de investigador e exausto), 434.11–12 (dano no recurso), 445–446 (engajar e Enorme), 453.7–10 (lançamento), 462.3 e 491.2c–d, 491.4a–e (mãos por ação, escolha de recursos e manipulação dos dados). `private/art/segredos-da-ordem.pdf`, p. 6, “Modificadores de Ataque”, separa expressamente o bônus de Força dos demais efeitos da arma. `private/art/sob-ondas-tenebrosas.pdf`, pp. 8 e 10, trata do texto e descarte das associações e exemplifica a escolha entre a Faca de Zoey e a Datilógrafa de Michael.
- **Acervo.** Em `private/biblioteca/arkham.sqlite` aberto somente para leitura, os seis textos de `sides` e os cinco objetos de `card_abilities.data` coincidem com `biblioteca.json` e `habilidades.json`. Nenhum dos três IDs consta nos 286 registros de `programas.json`. As transcrições e os avisos de `REGRAS_BOT.md:900–902,1714–1718` preservam as distinções principais. A omissão do teste no plano de associação é descrita abaixo.

### Faca de Chefe de Cozinha · duas habilidades com alcances diferentes

- **Bônus indevido em seis ataques e rerrolagem indisponível em dois.** Conferi o símbolo de ataque nas oito frentes de Segredos da Ordem. Com Zoey sem concentração, comparei a escolha vazia com a preparação automática, sem outro modificador de equipamento. O acervo esperado já inclui o modificador impresso no monstro. Em todos os oito, Zoey deveria poder escolher a Faca por uma mão só para o efeito da rerrolagem, sem acrescentar os dois dados de Força.

| Monstro · imagem | Proficiência | Dados esperados e sem arma | Dados automáticos no Web | Faca na seleção |
|---|---|---:|---:|---|
| `91500` Assombro Cacofônico · `62921FBD` | Determinação | 4 | 6 | Sim |
| `91600` Assombro Berrante · `79DA4885` | Influência | 3 | 5 | Sim |
| `91900` Profeta da Loja · `21630640` | Conhecimento | 3 | 3 | Recusada |
| `92100` Espectro Destruidor · `10CBEB58` | Determinação | 3 | 5 | Sim |
| `92200` Espectro da Confusão · `7A01C8DF` | Determinação | 4 | 6 | Sim |
| `92400` Aparição Sanguínea · `AE89D231` | Conhecimento | 2 | 2 | Recusada |
| `92500` Aparição Vomitadora · `BA659F0E` | Determinação | 4 | 6 | Sim |
| `92800` Sentinela do Crepúsculo · `DE398AEC` | Determinação | 4 | 6 | Sim |

- **Fora de Atacar.** A seleção explícita da Faca foi recusada em Evadir e em um teste de Determinação. No teste do Crucifixo, uma mão ficou livre e a Faca também ficou fora. Usei `playback` de `server/random.js` para fixar a rerrolagem em 4. Contra Sumo Sacerdote `952900` (`B0BC025F`), com Faca e ataque de Força, o resultado virou 5 e contou um sucesso tanto pagando pista quanto concentração. Sem Faca permaneceu 4. Em Evadir, Determinação, Crucifixo e nos dois ataques de Conhecimento, não houve maneira de selecionar o item e obter esse 5. A falha é impedir a escolha. Possuir a Faca por si só não obriga seu uso.
- **Causa e controles.** `server/resources.js:162` resume o item a +2 em Atacar. `server/abilities.js:245–269` exclui Conhecimento em ataque e aceita o bônus inteiro nas demais proficiências de ataque. A linha 412 só soma 1 se o ID da Faca estiver selecionado. No ataque de Força contra o Sumo Sacerdote, 2 dados passaram corretamente a 4. Rerrolar todos com Arma Enfeitiçada e Faca transformou a sequência controlada 1, 3, 4, 5 em 2, 4, 5, 6, dois sucessos. A escolha simultânea da Faca e da Espingarda foi recusada por ultrapassar duas mãos.

### Crucifixo da Zoey · momento, alvo e custo

- **Oferta tardia ou perdida ao atacar.** Contra Sumo Sacerdote engajado a Michael, Atacar transferiu o engajamento a Zoey, mas o Web já abriu a rolagem de Força. A reação ficou em `afterEffects`. Com 0 ou 1 sucesso, só depois de aplicar o resultado apareceu a escolha do Crucifixo. Com 2 sucessos o alvo morreu, surgiu Graça de São Jorge e, depois de passar, a reação sumiu sem oferta. Contra Ritualista do Oculto `954500` (`684292D0`), entrar no espaço corretamente não engajou o elusivo. Atacá-lo engajou, mas com 0 sucessos a oferta veio novamente depois do teste. Atacar um exausto ou atacar sem novo engajamento não gerou oferta, como esperado.
- **Mãos na mesma ação.** Contra o alvo antes engajado ao parceiro, usei só a Espingarda `565000` (`136FC938`, posição 0, duas mãos). Após o ataque, o jogo permitiu pagar 1 dano ao Crucifixo e iniciar Determinação contabilizando só a mão do item. A reação decorre do engajamento da própria ação de ataque. Pela §491.2c, a escolha de usar o Crucifixo nesse engajamento deve ser considerada ao determinar as mãos disponíveis para o restante da ação. Engajar por movimento é um caso distinto.
- **Engajamento com enormes ignorado.** Mover até Terror Mórfico `24500` (`86BB9062`) ou Umôrdhoth #19 (`590913`, `F56EF25A`, posição 13) mostrou `engagedHere=true` para Zoey, sem oferta. Os enormes se engajam a cada investigador que entra (§446.2). `server/monsters.js:122–124,295–301` calcula esse vínculo por posição e mantém `engaged=null`. `server/reactions.js:89–93` compara apenas o índice em `engaged`. O atraso nos demais alvos decorre de `server/actions.js:65–85,116`, `server/reactions.js:112,170,266–270` e `server/engine.js:982–1005`.
- **Controles.** Mover até um monstro comum ofereceu a reação e passar preservou o item. Dois engajamentos no mesmo movimento geraram duas ofertas, cada uma com o ID correto. Um sucesso no primeiro feriu só o primeiro. Novo engajamento na mesma rodada voltou a oferecer a reação. O terceiro dano descartou o Crucifixo e o teste ainda resolveu. Contra Tíndalos Alfa `952300` já a 1 de vida, o golpe do Crucifixo abriu Graça e, ao passar, Zoey ficou abençoada. O Web atribuiu o dano à investigadora, de acordo com a redação da carta. Ver `server/reactions.js:179–183` e `server/windows.js:248–251`.

### Arma Enfeitiçada · associação, rerrolagem e descarte

- **É possível passar após sucesso.** No começo do turno, com a Faca e a Datilógrafa de Chicago `702600` (`9C84AE5B`) de Michael no espaço, 1 sucesso ofereceu as duas armas e “Passar”. Passar manteve o feitiço sem associação, com o horror pago. As duas frentes tornam opcional iniciar o teste e instruem associar se passar. A opção genérica de recusa é acrescentada em `server/reactions.js:144–146,275–276`.
- **Rerrolagem sem usar a arma associada.** Com o feitiço na Faca, selecionei apenas a Espingarda, ocupando ambas as mãos. A rerrolagem da Faca continuou disponível, foi aplicada e consumiu o uso da rodada. O inverso também ocorreu com o feitiço na Espingarda e só a Faca selecionada. A associação confere o texto à arma (Sob Ondas Tenebrosas, p. 8). Aplicar a habilidade de uma arma não escolhida e que excederia o limite conflita com §§491.2c e 491.4b. Em `server/resources.js:232–237,248`, a habilidade aparece separadamente com zero mãos. `server/abilities.js:181–201,358–396` não exige a seleção da arma vinculada.
- **Descarte do suporte.** Descartar a Espingarda associada deixou o feitiço entre os bens de Zoey com `gear[...].weapon` apontando para o ID removido, inclusive após recarregar. O mesmo ocorreu com a arma de Michael. Reproduzi também pelo custo normal da Dinamite `565022` (`136FC938`, posição 22). Após a resolução, simulei o começo da rodada seguinte. Foi possível lançar novamente e escolher outra arma. A p. 8 manda descartar a associação junto com a arma. Ver `server/abilities.js:157–159,173,638–644`, `server/engine.js:460–478` e `server/resources.js:232–237,265–268`.
- **Dependência da conjuradora.** Associar à Datilógrafa do parceiro permitiu a Michael usar a rerrolagem mesmo depois de se separar de Zoey. Porém, derrotar Zoey por dano retirou o benefício de Michael enquanto a Datilógrafa continuava em jogo. O vínculo depende dos bens e da situação da conjuradora (`server/engine.js:875–890`, `server/resources.js:232–237`). É uma provável consequência de guardar a associação em Zoey. O manual atribui o texto à arma, mas não localizei exemplo específico para a derrota da conjuradora.
- **Controles.** Sem arma no espaço ou após uma ação o lançamento ficou indisponível. O custo normal reduziu a sanidade de 7 para 6 antes de Conhecimento. Pagar 1 espólio preservou 7. Falhar deixou a carta sem vínculo, sem repetição imediata. A arma distante não entrou na lista. A associação a uma arma comum identificada por ID acompanhou a transferência ao parceiro. O Web aceitou um dado ou todos, recusou dois de sete, recusou novo uso na mesma rodada e permitiu novamente na rodada seguinte. Não houve oferta em Evadir.

### Cérebro, testes e continuidade

- **Planos do cérebro.** Comparei `compilarHabilidade` e `despacharEvento` em `server/orchestrator.js:1627–1658,1746–1796`. Ambos preservaram +2 especificamente em Força e o efeito da Faca após rerrolagem própria em Evadir. O Crucifixo exigiu uma mão e capacidade de dano, recusou 3 danos acumulados e produziu teste de Determinação. A associação de `708300` exigiu arma no espaço, custo de feitiço e carta livre, porém gerou associação como custo e efeito sem operação explícita de teste de Conhecimento ou condição de sucesso. O Web realiza o teste em `server/abilities.js:442–463,485–493,578–579`. Para rerrolar, os planos aceitaram o indicador `associada` mesmo com duas mãos ocupadas, sem identificar a arma usada. Essa última lacuna exige contexto do equipamento. Os ensaios de planos não são partidas no TTS.
- **Playwright.** 30 casos concluídos no Chrome a 1440 × 900, com porta dinâmica e SQLite temporário, Zoey e Michael em Azathoth, um cliente controlado por caso. Dez casos de engajamento e Crucifixo, dois de rerrolagem por pista em ataque e evasão, oito ataques alternativos e dez de Arma Enfeitiçada. Usei estados preparados em memória, decisões e rerrolagens pela interface, conferindo o estado salvo. Nos ataques alternativos validei a quantidade de dados na tela e o gasto de pista. A comparação com valores fixos veio dos ensaios diretos no motor. A primeira leitura externa do caso de falha do feitiço encontrou o SQLite ocupado. Repeti esse caso com espera de leitura de até 4 s na conexão de auditoria. Concluído sem erro de página ou console.
- **Regressão focada.** 35/35 passaram, sem pulos, código 0. Comando executado `node --test --test-name-pattern='(708100|708200|708300|Arma Enfeitiçada|Noitibó|[Ee]ngaja|[Aa]ssocia|[Ee]lusivo|[Ee]norme|[Rr]errol|[Ff]aca|[Cc]rucifixo|[Ee]spingarda|[Aa]taque|[Mm]ãos|[Ff]eitiço|[Dd]espachar|[Cc]ompilar)' tests/library-web.test.js tests/monstros-matriz-regras.test.js tests/expansion.test.js tests/resources.test.js tests/auditoria-investigadores-bens.test.js tests/abilities_engine.test.js tests/orchestrator.test.js tests/efeitos-gatilhos.test.js`. `tests/library-web.test.js:461–477` cobre associação ao parceiro e um uso. `tests/monstros-matriz-regras.test.js:396–409` testa a Faca contra Noitibó. Esses controles não exercitam toda a matriz acima. Sem suíte completa ou execução do TTS. Apenas este acréscimo em `PROGRESS.md`. Nenhuma correção aplicada.
- **Próximo lote sugerido.** Comparar os bônus de Força e os efeitos independentes em ataques alternativos com Gêmeas .45 da Jenny `702000`, Datilógrafa de Chicago `702600`, Espingarda `565000` e Cigarreira da Sorte `565013`. Usar o exemplo de Segredos da Ordem, p. 6, e a FAQ, p. 2, sobre o dado alterado para 6.

## 29/12/2026 · Revisão da base e do cérebro · Lote 53 · Gêmeas .45 da Jenny, Datilógrafa de Chicago, Espingarda e Cigarreira da Sorte

**Resultado.** O Web aplicou bônus de Força a seis ataques de outra proficiência com cada uma das três armas. Nos dois ataques de Conhecimento, acertou a quantidade de dados, mas bloqueou os efeitos independentes das Gêmeas e da Espingarda. A previsão do cérebro erra por outro motivo. Em JavaScript e Lua, o máximo de dados inclui ajustes de face das Gêmeas e da Cigarreira. O resumo pós-teste também perde opções ao deduzir as faces dos dados pelo total de sucessos.

### Evidências originais e dados

Conferi as oito frentes nas imagens do mod, correspondendo os GUIDs dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Os prefixos identificam as folhas e as posições começam em zero.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| Gêmeas .45 da Jenny / Jenny’s Twin 45s · `361cad` | `702000` / `1064600` · `88EB0ED9` / `EE75FDF2` | Duas mãos. +3 Força em Atacar. Durante o ataque pode acrescentar 1 ao resultado de um dado. |
| Datilógrafa de Chicago / Chicago Typewriter · `3e7610` | `702600` / `1065000` · `9C84AE5B` / `50F0A5C1` | Duas mãos. +4 Força em Atacar. Sem efeito adicional sobre os dados. |
| Espingarda / Shotgun · `3a0f8a` | `565000` / `992300` · `136FC938` / `C79F97E0`, posição 0 | Duas mãos. +5 Força em Atacar. Cada resultado 6 durante o ataque vale dois sucessos. |
| Cigarreira da Sorte / Lucky Cigarette Case · `bcb736` | `565013` / `992313` · mesmas folhas, posição 13 | Sem ícone de mão. Uma vez por rodada, durante um teste, pode acrescentar 1 ao resultado de um dado. |

- **Exemplo decisivo.** `private/art/segredos-da-ordem.pdf`, p. 6, “Modificadores de Ataque”, explica que os efeitos independentes da arma continuam disponíveis quando muda a proficiência. O exemplo usa a própria Jenny contra Profeta da Loja. Ela rola 1 dado de Conhecimento e ainda pode aplicar o +1 das Gêmeas.
- **Manipulação e sucesso.** `private/art/guia-de-referencia.pdf`, §§403.2, 462.3, 491.2c–d, 491.3b, 491.4a–e e 491.5a, distingue seleção dos recursos, limite de mãos, tamanho do acervo e alteração de resultados. `private/art/faq.pdf`, p. 2, seção de teste, confirma expressamente que alterar o resultado para 6 com a Cigarreira ativa a Espingarda e vale para Amaldiçoado. A frente PT de Amaldiçoado `589700` (`202A25E1`, posição 0) também determina o descarte da condição após passar.
- **Paridade.** Em `private/biblioteca/arkham.sqlite` aberto somente para leitura, os oito textos de `sides`, inclusive os versos sem texto dos itens de mercado, e os seis objetos de `card_abilities.data` coincidem com `biblioteca.json` e `habilidades.json`. Os quatro IDs não aparecem nos 286 registros de `programas.json`. A regra de face alterada e as distinções entre proficiência e ajuste de dado estão preservadas em `REGRAS_BOT.md:133,854,858,993,1005,1655–1656,1662,1805–1806,1818`.

### Web · 24 combinações de ataques alternativos

Usei Jenny com as Gêmeas ou com a Espingarda e Michael com a Datilógrafa, sem concentração. Isolei uma arma por vez e comparei com a seleção vazia. As células mostram **dados esperados → dados oferecidos** já com o modificador do monstro. Nos Assombros mantive o Cacofônico em jogo e escolhi perdição no Berrante. As imagens dos oito monstros estão identificadas no lote 52.

| Monstro | Ataque | Gêmeas | Datilógrafa | Espingarda |
|---|---|---:|---:|---:|
| `91500` Assombro Cacofônico | Determinação 0 | 3 → 6 | 3 → 7 | 3 → 8 |
| `91600` Assombro Berrante | Influência +1 | 5 → 8 | 4 → 8 | 5 → 10 |
| `91900` Profeta da Loja | Conhecimento 0 | 1 → 1 | 2 → 2 | 1 → 1 |
| `92100` Espectro Destruidor | Determinação −1 | 2 → 5 | 2 → 6 | 2 → 7 |
| `92200` Espectro da Confusão | Determinação 0 | 3 → 6 | 3 → 7 | 3 → 8 |
| `92400` Aparição Sanguínea | Conhecimento −1 | 1 → 1 | 1 → 1 | 1 → 1 |
| `92500` Aparição Vomitadora | Determinação 0 | 3 → 6 | 3 → 7 | 3 → 8 |
| `92800` Sentinela do Crepúsculo | Determinação 0 | 3 → 6 | 3 → 7 | 3 → 8 |

- **18 acervos inflados.** Em cinco alvos de Determinação e um de Influência, o Web adicionou os 3, 4 ou 5 dados de Força. Nesses ataques os efeitos independentes funcionaram. Por exemplo, as Gêmeas elevaram 4 a 5 e a Espingarda contou duas vezes o 6 obtido pela Cigarreira.
- **Quatro combinações com perda do segundo efeito.** Contra Profeta e Aparição Sanguínea, o Web não selecionou as armas e rejeitou a escolha explícita com “Seleção incompatível com o teste”. Com as Gêmeas, Jenny rolou 4 e não pôde convertê-lo em 5. Contra a Profeta, o mesmo 4 pôde ser corrigido pela Cigarreira em controle separado. Com a Espingarda, o 5 alterado para 6 causou só 1 dano em cada alvo de Conhecimento, ambos com 2 de vida. Contra a Profeta também testei um 6 natural e um 6 alterado sob Amaldiçoado. Nos dois casos houve apenas 1 sucesso. A maldição saiu corretamente. A Datilógrafa, que só fornece Força, não perdeu um segundo efeito.
- **Causa compartilhada com o lote 52.** `server/resources.js:58,68,114–119` cadastra atividade e bônus. `server/abilities.js:245–268` exclui o recurso inteiro em Conhecimento e soma o bônus integral nas outras proficiências de ataque. As linhas 194–203 exigem seleção para a modificação das Gêmeas. A linha 275 liga o 6 duplo à presença da Espingarda na seleção. Os resultados alimentam o dano em `server/actions.js:174–191`.

### Controles de Força, ajustes de face e limites

- **Força.** Contra Sumo Sacerdote `952900`, Jenny passou de 2 para 5 dados com as Gêmeas e de 2 para 7 com a Espingarda. Michael passou de 3 para 7 com a Datilógrafa. A escolha simultânea de Gêmeas e Espingarda foi recusada por ultrapassar duas mãos. Um 6 sem selecionar a Espingarda valeu só 1 sucesso.
- **FAQ reproduzida no Chrome.** Contra Ghoul Sacerdote `953400`, a Espingarda contou 2 sucessos e aplicou 2 danos tanto com 6 natural quanto com 5 alterado pela Cigarreira. Sob Amaldiçoado, a mudança de 5 para 6 passou de 0 para 2 sucessos e removeu a condição ao resolver. A Datilógrafa na mesma situação deu 1 sucesso. Com as Gêmeas e a Cigarreira, Jenny alterou o mesmo dado de 4 para 5 e depois para 6, obtendo 1 sucesso sob a maldição.
- **Outros controles diretos.** Com a Espingarda e os demais dados em 2, alterar o segundo dado de [6, 4] para [6, 5] elevou o total de 2 para 3 sucessos. Alterar [6, 5] para [6, 6] elevou de 3 para 4 e derrotou o Ghoul. Rerrolar um único 6 alterado para 3 retirou ambos os sucessos. Gêmeas e Cigarreira recusaram dois índices e repetição no mesmo teste. Em outro ataque simulado na mesma rodada, voltaram apenas as Gêmeas. Na próxima rodada ambas estavam disponíveis. Evadir permitiu a Cigarreira e excluiu as Gêmeas. Um parceiro não pôde usar sua Cigarreira no teste de Jenny. Um acervo só de 6 não ofereceu o ajuste. Ver `server/abilities.js:240–243,325,347,358–416`.

### Cérebro JavaScript e Lua · erros de previsão e de oferta

- **Ajuste de face convertido em dado extra.** Em `habilidades.json`, os dois +1 são `somar_dado`. A compilação individual gera `alterar_dado` corretamente. Porém, `tools/orquestrador_spec.py:385–411` também inclui `somar_dado` com quantidade inteira na lista de dados extras. Em `private/biblioteca/orquestrador.json`, os IDs `702000:somar_um_gemeas` e `565013:somar_um_dado` aparecem em `modificadores.bonus_dados`. Contra a Profeta, `calcularTeste` e `calcular_teste` previram 1 dado base e máximo 2 para Jenny com qualquer uma dessas cartas isoladamente. O máximo correto é 1. Contra Sumo Sacerdote, previram máximo 6 com Gêmeas, 3 com Cigarreira isolada e 8 com Espingarda mais Cigarreira. Os máximos legais são 5, 2 e 7. Esses números são previsões do cérebro. O Web não acrescentou um dado pela Cigarreira.
- **Máximo incompatível com as mãos.** O cálculo soma equipamentos mutuamente exclusivos. Para Jenny contra Sumo Sacerdote, Gêmeas mais Espingarda deram máximo 11 e acrescentar Cigarreira elevou para 12. O máximo realizável é 7. A fórmula filtra a proficiência dos bônus explícitos, mas não escolhe uma combinação dentro da capacidade. Conferi os mesmos pares base/máximo em JavaScript e Lua com seis inventários contra nove alvos. Ver `server/orchestrator.js:1177–1257` e `private/biblioteca/tabletop.lua:9663–9758`.
- **Sucessos não identificam as faces.** Com um dado mostrando 5, um sucesso e `dado_menor_que_6=true`, o despacho direto ofereceu o +1. Já `resolverPosTeste` e `resolver_pos_teste` omitiram as Gêmeas e a Cigarreira mesmo recebendo esse indicador. O resumo não o repassa e o filtro deduz se há dado menor que 6 comparando sucessos com quantidade de dados. Assim, um 5 e um 6 comuns tornam-se indistinguíveis. Com a Espingarda, dois dados [6, 4] já dão dois sucessos e ainda há um dado falho. No ensaio JavaScript, o resumo marcou ausência de falha e omitiu tanto a Cigarreira quanto a rerrolagem por pista. Para [6, 5] também omitiu a Cigarreira, que poderia gerar o quarto sucesso. O Web a ofereceu corretamente quando a arma estava selecionada. Ver `server/orchestrator.js:1918–1957`, `server/abilities_engine.js:205–218,234` e `private/biblioteca/tabletop.lua:2983–2985,10443–10485`.
- **Limite dos ensaios de autoria.** Ao fornecer `ator=outro_espaco` ao despacho, os bônus de Força das três armas e o registro passivo de 6 duplo continuaram no plano. Os +1 das Gêmeas e da Cigarreira foram filtrados. As descrições dos bônus só exigem a ação de atacar. É um risco para quem consumir o plano sem conferir o dono do teste. Não observei aplicação das armas do parceiro na rolagem Web.

### Validação e continuidade

- **Playwright.** 32 casos concluídos no Chrome, 1440 × 900, porta local dinâmica e SQLite temporário, com Jenny e Michael em salas de Azathoth e um cliente por caso. Preparei os testes de ataque em memória com os monstros de reserva quando necessário e fixei as faces iniciais por `capture` e `playback` de `server/random.js`. Conferi a quantidade de dados na interface, as modificações oferecidas e o estado salvo após aplicar o resultado. Foram 24 combinações da matriz, seis controles de Força e dois controles extras na Profeta. Nenhum erro de página ou console.
- **Regressão focada.** 70/70 passaram, sem pulos, código 0. Comando final `node --test --test-name-pattern='(91500|91600|91900|92100|92200|92400|92500|92800|Gêmeas|Jenny|Datilógrafa|[Cc]igarreira|[Ee]spingarda|[Aa]taque|[Aa]tacar|[Mm]ãos|[Rr]errol|[Dd]ados|[Ss]ucessos|[Aa]maldiçoado|[Oo]rquestrador|[Pp]ós-teste|[Aa]ssombro|[Ee]spectro|[Pp]rofeta|[Aa]parição|[Ss]entinela|[Pp]aridade)' tests/library-web.test.js tests/monstros-matriz-regras.test.js tests/expansion.test.js tests/resources.test.js tests/abilities_engine.test.js tests/orchestrator.test.js tests/efeitos-gatilhos.test.js tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-05.test.js tests/reserva-sol/lote-12.test.js`. `tests/resources.test.js:45–62` cobre a seleção da Cigarreira, seu uso por rodada e a transferência. A aprovação não cobre as divergências de proficiência e previsão acima.
- **Limites.** Executei o módulo local `private/biblioteca/tabletop.lua` em Lua 5.4.6, sem iniciar o Tabletop Simulator. Não executei a suíte completa. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Revisar Derringer .41 `565026`, Anotações de Pesquisa `708900`, Tudo Faz Sentido `704000` e Conhecimento Obscuro `708500`. Separar alteração de face, substituição de rerrolagem e quantidade de dados alteráveis, inclusive os limites impostos pela perdição.

## 29/12/2026 · Revisão da base e do cérebro · Lote 54 · Derringer .41, Anotações de Pesquisa, Tudo Faz Sentido e Conhecimento Obscuro

**Resultado.** Tudo Faz Sentido passou em todos os ensaios do Web. A Derringer some nos ataques que testam Conhecimento. Anotações de Pesquisa só substitui rerrolagens pagas com pista ou concentração e ignora as oferecidas por cartas. Conhecimento Obscuro aceita menos dados do que o número impresso, ponto que deixo como interpretação incerta. No cérebro, Derringer e Anotações contam como dado extra na previsão do teste.

### Evidências originais e dados

Abri as oito frentes nos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`, por GUID. Os prefixos identificam as imagens e a posição começa em zero.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| Derringer .41 / .41 Derringer · `6e366a` | `565026` / `992326` · `136FC938` / `C79F97E0`, posição 26 | Custo 2, uma mão. Como parte de Atacar, pode somar 1 ao resultado de um dado. Sem bônus de Força e sem limite por rodada. |
| Anotações de Pesquisa / Research Notes · `399979` | `708900` / `1069700` · `074E9D56` / `BB28B6AE` | Sem mão. Uma vez por rodada, quando fosse rerrolar um dado, pode somar 1 a ele em vez disso. Não restringe a origem da rerrolagem. |
| Tudo Faz Sentido / It All Comes Together · `681d8b` | `704000` / `1066100` · `0089E029` / `7FDD1F0A` | Sem mão. Como parte de Analisar, soma 1 ao resultado de cada dado rolado. Não é opcional. |
| Conhecimento Obscuro / Dark Insight · `bc7d45` | `708500` / `1069400` · `C77AA1E1` / `7428B712` | Sem mão. Uma vez por rodada, ao resolver um teste, pode somar 1 a um número de dados **igual** ao de perdições no próprio espaço. |

- **Cartas de apoio abertas em PT e EN.** Tempestade de Espíritos `700400` (`2D499661` / `B306530B`), Senso de Moda Impecável `701900` (`BF404164` / `3A905C75`), O Observador `707100` (`F31E463F` / `3362CDF1`) e Pé de Coelho `565006` (folhas da Derringer, posição 6). Não abri o verso Fatigado de `103200`. O texto usado aqui é o de `REGRAS_BOT.md:1061`.
- **Regras.** `private/art/guia-de-referencia.pdf`, §491.2c (mãos durante a ação), §491.4a–b e §491.4e (custos, efeitos e ordem livre), §491.4c (rerrolar mais dados do que o acervo) e §491.5a. `private/art/faq.pdf`, p. 2, seção Teste, confirma que o resultado alterado ativa efeitos de face, inclusive Amaldiçoado. `private/art/segredos-da-ordem.pdf`, p. 6, usa Jenny contra a Profeta da Loja para mostrar que o +1 de uma arma continua válido em outra proficiência.
- **Paridade.** Em `private/biblioteca/arkham.sqlite` aberto somente para leitura, os quatro objetos de `card_abilities.data` são iguais aos de `habilidades.json`. Os oito textos de `sides` coincidem com `biblioteca.json`, e as frentes PT coincidem com as imagens. Nenhum dos quatro IDs aparece em `programas.json`. Transcrições em `REGRAS_BOT.md:869,903,906,1015` e habilidades em `1674,1719,1722,1828`.

### Derringer .41 · indisponível quando o ataque testa Conhecimento

Jenny sem concentração, Derringer como única arma e primeiro dado fixado em 4. O esperado é o mesmo acervo sem arma e a conversão de 4 em 5 nos nove casos.

| Monstro | Ataque | Dados sem arma / com Derringer | +1 no Web |
|---|---|---:|---|
| `952900` Sumo Sacerdote | Força −1 | 2 / 2 | Aplicado, 1 dano |
| `91900` Profeta da Loja | Conhecimento 0 | 1 / 1 | **Não oferecido, 0 dano** |
| `92400` Aparição Sanguínea | Conhecimento −1 | 1 / 1 | **Não oferecido, 0 dano** |
| `91500` Assombro Cacofônico | Determinação 0 | 3 / 3 | Aplicado, 1 dano |
| `91600` Assombro Berrante | Influência +1 | 5 / 5 | Aplicado, 1 dano |
| `92100` Espectro Destruidor | Determinação −1 | 2 / 2 | Aplicado, 1 dano |
| `92200` Espectro da Confusão | Determinação 0 | 3 / 3 | Aplicado, 1 dano |
| `92500` Aparição Vomitadora | Determinação 0 | 3 / 3 | Aplicado, 1 dano |
| `92800` Sentinela do Crepúsculo | Determinação 0 | 3 / 3 | Aplicado, monstro derrotado |

- **Mesma causa dos lotes 52 e 53.** `server/abilities.js:256` declara incompatível todo recurso de ataque quando a proficiência é Conhecimento. A tela mostra “Incompatível com Atacar” e a escolha explícita é recusada com “Seleção incompatível com o teste”. Como o bônus cadastrado é 0 (`server/resources.js:117`), a Derringer não infla o acervo em Determinação ou Influência, ao contrário das armas do lote 53.
- **Também some com Tempestade de Espíritos.** Agnes atacou o Sumo Sacerdote pelo feitiço e rolou [4, 2, 2], com nenhuma mão ocupada. A ação registrada é Atacar, mas o contexto da rolagem é “Feitiço” (`server/abilities.js:486`). Por isso a linha 194 bloqueia a Derringer, e a seleção prévia também foi recusada. A carta diz que o teste continua sendo parte de uma ação de atacar. Reproduzido só no motor.
- **Controles corretos.** Uma mão. Recusou dois dados, um 6, repetição no mesmo teste e uso do parceiro. Não apareceu em Evadir, em teste avulso de Força, nem quando não foi escolhida antes da rolagem. Com a Faca de Chefe de Cozinha ocupou duas mãos e manteve 4 dados. Com a Espingarda excedeu o limite. Somada à Cigarreira no mesmo dado, levou 4 a 6. Sob Amaldiçoado, 5 virou 6, contou sucesso e removeu a condição. Em um segundo ataque simulado na mesma rodada voltou a ficar disponível, coerente com a ausência de limite por rodada.

### Anotações de Pesquisa · só cobre rerrolagens pagas

- **O que funciona.** Com pista ou concentração, [4, 2, 2, 2] virou [5, 2, 2, 2], sem novo sorteio, com o custo cobrado uma vez. A caixa de seleção desapareceu, a repetição foi recusada e a rerrolagem comum continuou permitida. O uso voltou na rodada seguinte. Sob Amaldiçoado, 5 virou 6 e a condição saiu. Um dado 6 foi recusado sem consumir custo nem uso.
- **Rerrolagens de cartas não podem ser substituídas.** O motor recusou as oito fontes ensaiadas com “Anotações indisponíveis”. São elas Pé de Coelho, A Torre, Busca por Isabelle, O Dinheiro Fala Mais Alto, A Voz do Mensageiro, Manual de Astronomia, Retrato de Sophie e O Observador. O texto impresso não limita a origem. O caso do Observador pesa mais, porque a rerrolagem é obrigatória. Um 5 poderia virar 6 em vez de ser arriscado.
- **A interface não avisa.** No Chrome marquei “Anotações de Pesquisa · +1 em vez de rerrolar” e ativei Pé de Coelho, A Torre e O Observador. Nos três casos o dado foi sorteado de novo e as Anotações não foram usadas. No Observador, o 5 caiu para 4. O mesmo ocorreu em “Rerrolar vários com concentração”, com Senso de Moda Impecável. A opção “Efeito de carta ou custo manual” também não serve de saída, pois é recusada.
- **Causa.** `server/abilities.js:405–409` exige ausência de recurso, custo diferente de manual e um único dado. Em `client/app.js:658–659`, os comandos `activate` e `multiple` não enviam a marcação. Só `reroll`, na linha 688, envia. A caixa fica em `client/turn.js:248`.
- **Efeitos posteriores.** A Faca de Chefe de Cozinha não somou outro 1 após a substituição, o que está correto porque não houve rerrolagem. Ás de Espadas continuou disponível, pois a concentração foi gasta. A redação “gastar uma concentração para rerrolar” admite essa leitura, sem esclarecimento oficial localizado.
- **Interpretações incertas.** Ao rerrolar vários dados com um só efeito, o texto parece permitir trocar um deles por +1 e rerrolar os demais. O Web não oferece isso. Com Fatigado, a substituição cobrou a pista e dispensou a remoção do dado, embora os dois sejam custos da rerrolagem (`server/abilities.js:397–398`). Não encontrei resposta na FAQ para nenhum dos dois casos.

### Tudo Faz Sentido · sem divergência de resultado no Web

| Investigador · dados | Sem a carta | Com a carta | Resultado ao aplicar |
|---|---:|---:|---|
| Rex [5, 4, 6] | 1 | 2 | 2 pistas no cenário |
| Rex [5, 5, 6], com 1 pista | não ensaiado | 3 | 1 pista no cenário |
| Rex [4, 4, 3] | 0 | 0 | Nenhuma pista |
| Agnes [4, 3] | 0 | 1 | 1 pista |
| Agnes Abençoada [3, 2] | 0 | 1 | 1 pista e bênção mantida |
| Agnes Amaldiçoada [5, 4] | 0 | 1 | 1 pista e maldição removida |
| Agnes Amaldiçoada [4, 4] | 0 | 0 | Maldição mantida |

- **Rerrolagem.** Com pista, um 2 rerrolado para 5 contou como 6 para Rex. Com A Torre, três dados novos [5, 4, 6] deram 2 sucessos. O ajuste acompanha a rolagem inteira (`server/abilities.js:240–243,275`), então cada face nova recebe +1 uma vez.
- **Controles.** Teste avulso de Observação e Evadir ficaram sem ajuste. A carta do parceiro não afetou o teste de Rex. Escolher 1 de 3 sucessos moveu 1 pista. O Observador reconheceu como sucesso um 4 ajustado para 5.
- **Apresentação.** A tela mantém a face original e só muda o destaque. Rex vê um 5 aceso como sucesso. O “+1 por dado” aparece na preparação, mas não na tela do teste rolado. Com três 5 naturais, que já valem 6 para Rex, a Cigarreira da Sorte continuou disponível e gastou o uso da rodada sem ganho. Ver `client/app.js:63` e `client/presentation.js:8`.

### Conhecimento Obscuro · quantidade exata ou menor

| Situação, com três dados abaixo de 6 | Observado |
|---|---|
| Nenhuma perdição no espaço | Não oferecido |
| Nenhuma no espaço e 3 na Gazeta de Arkham, mesma vizinhança | Não oferecido |
| 1 perdição | Aceita 1 dado e recusa 2 |
| 2 perdições | Aceita 2 dados. **Também aceita só 1** e consome o uso |
| 2 no espaço e 3 na vizinhança | Recusa 3 dados |
| 5 perdições | Aceita os 3 dados e recusa um quarto índice |

- **Incerteza principal.** PT e EN dizem “igual ao número”. Outras cartas usam “número máximo” (`703500`) ou “menor ou igual” (`565615`), conforme `REGRAS_BOT.md:865,1173`. A leitura literal pede a quantidade exata quando há dados suficientes. O Web trata a perdição como teto (`server/abilities.js:381,396`). A §491.4c só trata de rerrolagens, e não achei esclarecimento para o +1. Não encontrei nos ensaios vantagem em escolher menos dados, então o impacto prático parece baixo.
- **Dados distintos e consumo.** O mesmo dado duas vezes, seleção vazia e índice inexistente foram recusados sem consumir o uso. Um dado 6 não pode ser escolhido. Com 2 perdições e [6, 4, 6], aplicar só ao 4 foi aceito. Depois do uso, a oferta sumiu no mesmo teste e em outro da mesma rodada, e voltou na seguinte.
- **Controles.** Funcionou em Observação, Defender e Atacar. Em Defender com 2 perdições, [4, 4, 2, 2] virou [5, 5, 2, 2], removeu as duas e rendeu 1 espólio. Com a Espingarda, 5 virou 6 e contou 2 sucessos. Sob Amaldiçoado, 5 para 6 passou. Sob Abençoado, 3 para 4 passou. Não apareceu no teste do parceiro nem em dados livres.
- **Texto de ajuda.** `server/resources.js:166` diz “Some 1 a um dado por perdição aqui”, que pode ser lido como vários +1 no mesmo dado.

### Cérebro JavaScript e Lua

Os 55 ensaios de previsão, despacho e pós-teste deram a mesma saída nas duas linguagens.

- **Dado extra inexistente em duas cartas.** `tools/orquestrador_spec.py:403–411` inclui em `bonus_dados` qualquer `somar_dado` com quantidade inteira. Isso alcança `565026:somar_um_derringer` e `708900:substituir_rerrolagem`. Com Derringer, Jenny foi prevista com máximo de 3 dados contra Sumo Sacerdote, 2 contra a Profeta, 3 contra Espectro Destruidor e 6 contra Assombro Berrante. O correto é 2, 1, 2 e 5. Para Kate, as Anotações elevaram **qualquer teste**, por exemplo Observação de 4 para 5 e Conhecimento de 3 para 4. `704000` e `708500` escapam porque a quantidade é textual. Com Derringer e Espingarda, a previsão foi 8, e o máximo legal é 7.
- **Derringer.** O despacho a oferece em Atacar também com Conhecimento, ao contrário do Web. Recusou Evadir, mãos ocupadas e repetição no teste. O pós-teste a omitiu para um dado 5 mesmo com `dado_menor_que_6=true`, a mesma perda de informação do lote 53 (`server/orchestrator.js:1918–1957`).
- **Anotações.** O plano correto existe e traz `substitui_rerrolagem: true`. O pós-teste listou as rerrolagens por concentração, pista e Pé de Coelho, sem mencionar a substituição. Ela só aparece se o consumidor despachar depois `rerrolar_dado`. O evento `apos_rerrolar_dado` também a oferece, pois é apelido do mesmo evento (`server/orchestrator.js:1385–1394`). Nesse momento o dado já foi rerrolado.
- **Tudo Faz Sentido.** O mesmo +1 obrigatório sai em `ao_analisar`, antes de haver dados, e de novo em `apos_rolar_dados`. Um consumidor que execute os dois soma 2. O pós-teste usa os sucessos informados sem aplicar o ajuste. Com 3 dados e 0 sucessos, devolveu `passou=false` e, na mesma lista, o +1 pendente e Não Desista Nunca, que só cabe após falhar. O despacho também ofereceu o +1 com `ator=outro_espaco`, porque falta o requisito de autoria.
- **Conhecimento Obscuro.** Recusou zero perdições e uso repetido. A quantidade é `ate_perdicao_espaco`, enquanto o próprio aviso diz “igual às perdições”. O plano não informa o número de dados.
- **Alcance.** São previsões e ofertas do cérebro. O Web calcula estes testes no próprio motor e não reproduziu os dados extras.

### Validação e continuidade

- **Playwright.** 33 casos concluídos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Foram 12 da Derringer, 9 das Anotações, 5 de Tudo Faz Sentido e 7 de Conhecimento Obscuro. Preparei as salas em memória e fixei as faces iniciais. As escolhas foram feitas por clique, e conferi dados na tela, recusas e estado salvo. Nenhuma falha e nenhum erro de página ou console. As rerrolagens feitas no navegador usaram sorteio real. As de valor fixo vieram do motor, com `capture` e `playback` de `server/random.js`.
- **Regressão focada.** 71/71 passaram, sem pulos, código 0. Comando `node --test --test-name-pattern='([Dd]erringer|[Cc]igarreira|[Pp]esquisa|[Oo]bscuro|[Tt]udo [Ff]az|[Rr]errol|[Dd]ados|[Ss]ucessos|[Aa]nalis|[Pp]rofeta|[Aa]parição|[Aa]ssombro|[Ee]spectro|[Ss]entinela|[Aa]taque|[Aa]tacar|[Mm]ãos|[Aa]maldiçoado|[Aa]bençoado|[Pp]erdição|[Oo]rquestrador|[Pp]ós-teste|[Pp]aridade|Kate|Rex|Diana)' tests/library-web.test.js tests/monstros-matriz-regras.test.js tests/expansion.test.js tests/resources.test.js tests/abilities_engine.test.js tests/orchestrator.test.js tests/efeitos-gatilhos.test.js tests/auditoria-investigadores-bens.test.js tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-05.test.js tests/reserva-sol/lote-12.test.js`. Pela busca por nome e ID em `tests/`, só a Derringer aparece, em `tests/efeitos-gatilhos.test.js:47`, para o estilo visual. A aprovação não cobre as regras deste lote.
- **Limites.** Executei `private/biblioteca/tabletop.lua` em Lua 5.4.6, sem iniciar o Tabletop Simulator. Sem suíte completa. Nove de Paus `90700` consta em `server/abilities.js:415`, mas não ensaiei sua interação com as Anotações por não localizar a carta no acervo do Web. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Revisar o gasto de concentração e as rerrolagens encadeadas com Senso de Moda Impecável `701900`, Ás de Paus `565623`, Ás de Espadas `701100` e Coragem de Veterano `711900`. Hipótese inicial, ainda sem ensaio: a busca por nome em `server/` só achou os ajustes de proficiência de Coragem de Veterano (`server/effects.js:31–32`), sem a rerrolagem adicional impressa. Dificuldade média para alta, pela ordem entre custo, substituição e efeitos posteriores.

## 29/12/2026 · Revisão da base e do cérebro · Lote 55 · Senso de Moda Impecável, Ás de Paus, Ás de Espadas e Coragem de Veterano

**Resultado.** Ás de Paus passou nos ensaios do Web. Senso de Moda Impecável rerrola certo, mas não paga os $2 extras do Fundo Fiduciário. Ás de Espadas só cura depois que o teste termina, e só uma vez mesmo com duas fichas gastas. Coragem de Veterano aplica os dois +1, mas não os dois −1, e não oferece a rerrolagem adicional. No cérebro, a previsão de dados ignora todos os ajustes de Coragem de Veterano.

### Evidências originais e dados

Abri as oito frentes nos mesmos saves PT e EN do lote 54, por GUID. Os prefixos identificam as imagens e a posição começa em zero.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| Senso de Moda Impecável / Dressed to the Nines · `ef6c8f` | `701900` / `1064500` · `BF404164` / `3A905C75` | Ao gastar uma concentração para rerrolar um dado, pode rerrolar quantos quiser. Recebe $2 extras como parte do Fundo Fiduciário. |
| Ás de Paus / Ace of Rods · `fa97da` | `565623` / `992923` · `F1256ED8` / `FB13EBD5`, posição 23 | A mesma rerrolagem de Senso de Moda Impecável, sem a parte do dinheiro. |
| Ás de Espadas / Ace of Swords · `6c2562` | `701100` / `1063900` · `62FEDCDB` / `42D45B5D` | **Quando** gastar uma concentração para rerrolar um dado, pode recuperar um de sanidade. Sem limite de uso. |
| Coragem de Veterano / Veteran's Grit · `e23b26` | `711900` / `1072000` · `8EFB6FD4` / `3CEA926F` | +1 em Força e Determinação, −1 em Influência e Observação. Uma vez por teste, após rerrolar um ou mais dados, pode rerrolar um dado adicional. |

- **Regras.** `private/art/guia-de-referencia.pdf`, §431.7 (uma ou mais fichas, um dado por ficha), §491.4a–c. `private/art/faq.pdf`, p. 2, seção Concentrar, confirma que a ficha pode ser de outra proficiência. Não achei nesses dois textos nem em `segredos-da-ordem.pdf` esclarecimento próprio para estas quatro cartas.
- **Paridade.** Em `private/biblioteca/arkham.sqlite`, aberto somente para leitura, os seis objetos de `card_abilities.data` são iguais aos de `habilidades.json`. Os textos de `sides` coincidem com `biblioteca.json` e com as frentes PT. Nenhum dos quatro IDs aparece em `programas.json`. Transcrições em `REGRAS_BOT.md:847,853,929,1181` e habilidades em `1646,1653,1654,1749,1750,1981`.

### Senso de Moda Impecável · faltam os $2 do Fundo Fiduciário

| Jenny usa Fundo Fiduciário | Esperado sem a carta | Observado sem a carta | Esperado com a carta | Observado com a carta |
|---|---:|---:|---:|---:|
| Com $0 | $3 | $3 | $5 | **$3** |
| Com $2 | $5 | $5 | $7 | **$5** |
| Com $3 | Não oferecido | Não oferecido | Não oferecido | Não oferecido |

- **Causa.** `server/abilities.js:663` soma sempre 3. A carta só é consultada na rerrolagem (`server/abilities.js:391`), e o texto cadastrado em `server/resources.js:87` também omite o dinheiro. É uma das duas opções iniciais da própria Jenny (`REGRAS_BOT.md:805`). Confirmado no motor e no Chrome.
- **Rerrolagem correta.** Os controles estão na seção seguinte, pois as duas cartas usam a mesma linha do motor.

### Ás de Paus e a rerrolagem de Senso de Moda · sem divergência no Web

Os ensaios abaixo foram feitos com cada carta e deram o mesmo resultado.

- **Quantidade.** Uma ficha rerrolou 1, 2 ou todos os 5 dados. Sem carta, 2 dados foram recusados e o painel não apareceu. Incluir um sucesso na seleção foi aceito.
- **Uso repetido.** Uma segunda ficha rerrolou de novo dados já rerrolados. A ficha gasta não pôde pagar outra vez. Sem fichas, o painel sumiu. As duas cartas juntas gastaram uma ficha só.
- **Custos.** Pista continuou rerrolando um único dado. Seleção vazia, dado repetido e índice inexistente foram recusados sem gastar a ficha.
- **Parceiro.** A carta de Jenny não ampliou a rerrolagem de Michael, e ela não pôde rerrolar no teste dele.
- **Condições.** Fatigado exigiu remover um dado diferente dos rerrolados. Amaldiçoado manteve o sucesso só no 6. Só no motor, Senso de Moda com Olhar de Innsmouth manteve o limite mais amplo.

### Ás de Espadas · cura tardia e perdida na segunda ficha

Daniela, em teste guiado de Analisar.

| Situação | Esperado | Observado no Web |
|---|---|---|
| Gastar uma ficha | Curar 1 durante o teste | Recusa durante o teste. Cura 1 depois de aplicar o resultado |
| Gastar duas fichas no mesmo teste | Curar até 2 | **Cura só 1**, também depois do teste |
| Duas fichas em dois testes da mesma fase, curando após cada um | Curar 2 | Cura 2 |
| As mesmas duas fichas, curando só no fim | Não se aplica pelo texto | Cura 1 |
| Com 1 de sanidade, gastar a ficha e depois usar A Voz do Mensageiro, que custa 1 horror | Curar antes, sofrer o horror e seguir com 1 | **Derrotada, teste interrompido** |
| O mesmo com 2 de sanidade | 2, com a cura | 1, sem derrota |

- **Causa.** `server/abilities.js:206` recusa todo recurso fora da janela de dados enquanto há teste guiado. O gatilho gravado na linha 393 guarda só o último gasto (`server/abilities.js:14–18`), então a segunda ficha substitui a primeira. A tela do teste não mostra a carta, e o motivo guardado é “Aguarde o gatilho da carta”.
- **Efeito.** O jogador precisa lembrar da cura depois do teste. Se passar a fase ou o turno, ela se perde. Em rolagem avulsa, fora do teste guiado, a cura saiu na hora e uma vez por ficha, desde que usada entre um gasto e outro.
- **Controles corretos.** Pista, custo manual e ficha gasta pelo parceiro não ativaram a carta. A cura não se repetiu com o mesmo gasto e respeitou o máximo de sanidade. Com Senso de Moda, rerrolar três dados com uma ficha deu uma cura.
- **Interpretação incerta.** Quando Carson gasta a ficha por Discretamente Indispensável, Ás de Espadas não é ativado, nem no próprio teste dele. A habilidade diz “gastar uma ficha para permitir que essa pessoa rerrole”. Pode ou não contar como gastar “para rerrolar”.

### Coragem de Veterano · faltam os dois −1 e a rerrolagem adicional

Dexter RE, sem concentração.

| Proficiência | Impresso | Dados esperados com a carta | Observado |
|---|---:|---:|---:|
| Força | 2 | 3 | 3 |
| Determinação | 2 | 3 | 3 |
| Influência | 3 | 2 | **3** |
| Observação | 2 | 1 | **2** |
| Conhecimento | 4 | 4 | 4 |

- **Ajustes.** `server/effects.js:31–32` cadastra só os dois aumentos. Em Analisar foram 2 dados com e sem a carta, quando o esperado com ela é 1. Em Atacar o Sumo Sacerdote (Força −1), foram 1 sem e 2 com, o que está certo. O painel de proficiências mostra os mesmos números errados. A carta de Dexter não alterou o teste do parceiro.
- **Rerrolagem adicional inexistente.** Depois de rerrolar com concentração ou com Pé de Coelho, a carta não foi oferecida e a ativação direta foi recusada. A tela a descreve como “Efeito passivo ou resolução pela mesa”. Isso confirma a hipótese deixada no lote 54.
- **Contorno sem limite.** A opção “Efeito de carta ou custo manual” permite rerrolar um dado sem custo, mas aceitou a segunda vez no mesmo teste. O limite de uma vez por teste fica por conta do jogador. Mudança de rodada e novo teste não puderam ser ensaiados no Web, por não haver uso a registrar.
- **Interpretação incerta.** “Um dado adicional” não esclarece se pode ser um dos dados que acabaram de ser rerrolados.

### Cérebro JavaScript e Lua

Os 75 ensaios de previsão, despacho e pós-teste deram a mesma saída nas duas linguagens. Sete planos de efeito também foram conferidos em ambas.

- **Coragem de Veterano fora da previsão.** `calcularTeste` devolveu os mesmos dados com e sem a carta nas cinco proficiências e nas quatro ações ensaiadas. Ele lê a proficiência impressa e soma apenas `bonus_dados`, que está vazio para `711900` (`server/orchestrator.js:1177`). O plano do ajuste existe, com os quatro valores certos, mas a previsão não o usa.
- **Rerrolagem adicional presente.** Ao contrário do Web, o cérebro a oferece após rerrolar, recusa a segunda vez no mesmo teste, aceita quando o uso registrado é só da rodada e recusa o parceiro. Ela também sai com o nome `ao_rerrolar_dado`, tratado como o mesmo evento. Um consumidor que use esse nome antes da rerrolagem a ofereceria cedo demais.
- **Senso de Moda e Ás de Paus.** São oferecidos ao gastar concentração. O plano traz `quantidade: "todos"`, embora a carta permita escolher quantos. A opção de concentração do pós-teste já inclui rerrolar 1 dado e lista os eventos em cadeia depois. Um consumidor que execute os dois planos em sequência rerrola 1 e depois todos, em vez de substituir. O texto EN diz “instead”.
- **Fundo Fiduciário.** O plano traz $3 e o bônus de $2 condicionado a `701900`, correto se o consumidor verificar a carta. Os mesmos $2 existem também em `701900:bonus_fundo_fiduciario`. Aplicar os dois daria $7 em vez de $5.
- **Evento sem motivo.** O despacho oferece Senso de Moda, Ás de Paus e Ás de Espadas em qualquer `gastar_concentracao`, inclusive quando acrescentei um campo com outro motivo, que ele ignora. As cartas exigem que o gasto seja para rerrolar.
- **Alcance.** São previsões e ofertas do cérebro. O Web resolve estes testes no próprio motor.

### Validação e continuidade

- **Playwright.** 28 casos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Foram 9 da rerrolagem de Senso de Moda e Ás de Paus, 6 do Fundo Fiduciário, 6 de Ás de Espadas e 7 de Coragem de Veterano. Na primeira rodada, os 6 do Fundo Fiduciário falharam por um seletor errado do meu roteiro. Corrigi e repeti, e os 28 terminaram sem falha e sem erro de console. Preparei as salas em memória e fixei as faces iniciais. As rerrolagens no navegador usaram sorteio real.
- **Regressão focada.** 29/29 passaram, sem pulos, código 0. Comando `node --test --test-name-pattern='([Rr]errol|[Cc]oncentra|[Dd]ados|[Ss]ucessos|[Aa]nalis|[Ff]atigado|[Aa]maldiçoado|[Mm]odificador|[Pp]roficiência|[Oo]rquestrador|[Pp]ós-teste|[Pp]aridade|[Jj]enny|[Dd]exter|[Dd]aniela|[Cc]arson|[Ss]anidade|[Ii]nnsmouth|[Ff]undo)' tests/library-web.test.js tests/expansion.test.js tests/resources.test.js tests/abilities_engine.test.js tests/orchestrator.test.js tests/efeitos-gatilhos.test.js tests/auditoria-investigadores-bens.test.js tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-05.test.js tests/reserva-sol/lote-12.test.js`. Pela busca por nome e ID em `tests/`, só Ás de Espadas aparece, em `tests/orchestrator.test.js:200–202`, para o despacho do cérebro. A aprovação não cobre as divergências deste lote.
- **Limites.** Lua 5.4.6, sem iniciar o Tabletop Simulator. Sem suíte completa. Não ensaiei Carson pagando a rerrolagem de outro investigador, nem estas cartas dentro de um encontro. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Revisar as habilidades que gastam concentração ou horror durante o teste, com Discretamente Indispensável `705500`, Talentosa Demais `711200`, Cortina de Fumaça `711600` e Olhar de Innsmouth. Pontos a ensaiar, sem divergência já constatada: Carson pagando no teste de outro investigador, o limite por rodada partilhado entre a troca de proficiência e a rerrolagem de Dexter RE (`server/abilities.js:289–301`), e o total de dados de Olhar de Innsmouth conforme o horror sofrido (`server/abilities.js:392`). Dificuldade média.

## 29/12/2026 · Revisão da base e do cérebro · Lote 56 · Carson Sinclair, Winifred Habbamock, Dexter Drake RE e Olhar de Innsmouth

**Resultado.** Olhar de Innsmouth passou nos ensaios do Web. Carson funciona no teste do parceiro, em qualquer espaço, mas a rerrolagem dele ignora Fatigado e a Faca de Chefe de Cozinha. Winifred recebe a concentração dupla antes de o teste acabar, pode gastá-la para passar no mesmo teste e fica acima do limite de fichas. Dexter RE leva bônus de Observação, como o da Lupa, para o teste de Conhecimento e perde o 6 duplo da Espingarda. A ligação entre Carson e Ás de Espadas segue incerta, e o Web e o cérebro a tratam de modo diferente.

### Evidências originais e dados

Abri as oito frentes nos mesmos saves PT e EN do lote 54, por GUID. Os prefixos identificam as imagens e a posição começa em zero.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| Carson Sinclair · `e6eb6c` | `705500` / `1061900` · `D8C62DE8` / `797D5DBF` | Uma vez por rodada, durante o teste de um investigador em qualquer espaço, pode gastar uma ficha para permitir que essa pessoa rerrole um dado. Se o fizer, recupera um de sanidade. Limite 3. |
| Winifred Habbamock · `3242a1` | `711200` / `1062500` · `920FD219` / `98BBFE5C` | Uma vez por rodada, ao falhar no próprio teste, pode gastar uma ficha para rolar um dado extra. Se ainda assim falhar, escolhe uma proficiência sem concentração e se concentra nela duas vezes. Limite 3. |
| Dexter Drake RE · `1b5201` | `711600` / `1062100` · `724755FC` / `AEAA0686` | Uma vez por rodada, pode sofrer um horror para testar Conhecimento no lugar da proficiência indicada. Se já estiver testando Conhecimento, em vez disso, pode rerrolar um dado. |
| Olhar de Innsmouth / Innsmouth Look · `284d62` | `565613` / `992913` · `F1256ED8` / `FB13EBD5`, posição 13 | Ao gastar uma ficha para rerrolar um dado, pode rerrolar até o número de horror sofrido. Acerto de Contas, sofre um horror a menos que gaste uma ficha. |

- **Apoio.** Reabri as frentes PT e EN de Ás de Espadas `701100`. Lupa, Escritura do Oculto, Bico como Repórter, Casaco de Couro, Espingarda, Faca de Chefe de Cozinha, Superar Todas as Adversidades e o verso Fatigado foram lidos só na transcrição de `REGRAS_BOT.md`.
- **Regras.** `private/art/guia-de-referencia.pdf`, §431.5 e §431.9–431.10 (uma ficha por proficiência, descarte ao passar do limite, exceção só quando o texto a declara), §491.4–491.5b (a falha é definida depois de manipular os dados). `private/art/segredos-da-ordem.pdf`, p. 6, sobre bônus de Força ao atacar com outra proficiência.
- **Paridade.** Em `private/biblioteca/arkham.sqlite`, aberto somente para leitura, os seis objetos de `card_abilities.data` são iguais aos de `habilidades.json`, e os oito textos de `sides` coincidem com `biblioteca.json`. As frentes PT conferem com as imagens. Nenhum dos quatro IDs aparece em `programas.json`. Transcrições em `REGRAS_BOT.md:814,828,829,1171` e habilidades em `1599,1619–1621,1969–1970`.

### Carson · a rerrolagem ignora efeitos de quem testa

| Situação | Esperado | Observado no Web |
|---|---|---|
| Kate Fatigada analisa com 4 dados e Carson paga | Remover 1 dado como custo extra, restam 3 | **Continuam 4 dados**, nada é pedido |
| Carson Fatigado no próprio teste, 3 dados | Restam 2 | **Continuam 3**. A tela pede o dado a remover e ignora a escolha |
| Só Carson Fatigado, Kate testa | Nenhum dado removido | Correto, mas a tela pede a Carson um dado para remover |
| Zoey ataca com a Faca de Chefe de Cozinha, Carson paga e sai 4 | 5, um sucesso | **4, nenhum sucesso** (só no motor) |

- **Controles do custo.** Kate Fatigada pagando a própria ficha perde 1 dado. Zoey pagando a própria ficha, com o mesmo 4, obtém 5.
- **Causa.** `server/abilities.js:614–625` sorteia o dado de Carson em um caminho próprio, fora de `reroll`, onde ficam o custo de Fatigado (398–404) e o +1 da Faca (412). `client/effects.js:34` pergunta pelo dado com base na condição de quem ativa, e não de quem testa.
- **Controles corretos.** Funcionou no teste do parceiro em outro espaço, no próprio teste, em teste avulso e em um encontro real (carta `1708`). Gastou uma ficha e curou 1, sem passar do máximo. Foram recusados o segundo uso no mesmo teste e em outro teste da rodada, dois dados, ficha inexistente, dados livres e falta de ficha. Kate não pôde usar a habilidade dele, e ele não pôde pagar pela rerrolagem comum no teste dela. O uso voltou na rodada seguinte. Amaldiçoado, Abençoado e Tudo Faz Sentido de quem testa foram respeitados.

**Dúvida do lote 55, Ás de Espadas.** Com a carta, Carson gastou a ficha e só recebeu a cura da própria habilidade (2 para 3 de sanidade), no teste do parceiro e no dele. Ás de Espadas não foi oferecido nem durante nem depois do teste. O motivo é técnico: `server/abilities.js:618` não registra o gatilho `focusSpent`, gravado só na linha 393. No cérebro acontece o contrário. O plano de Carson encadeia `gastar_concentracao`, e esse evento oferece Ás de Espadas. O texto EN é “spend one focus token to allow them to reroll one die”, e o da carta fala em gastar “para rerrolar um dado”. Não achei esclarecimento no Guia, na FAQ nem em Segredos da Ordem. **Fica como interpretação incerta**, e é preciso escolher uma leitura para que as duas camadas concordem. A mesma escolha decide se Senso de Moda e Olhar de Innsmouth ampliam a rerrolagem de Carson. Hoje o Web recusa.

### Winifred · concentração dupla cedo demais e acima do limite

Analisar com [2, 2, 2, 2], fichas de Força e Influência, gastando Força.

| Passo | Esperado | Observado no Web |
|---|---|---|
| Dado extra sai 2 | Seguir manipulando os dados e só ganhar as fichas se o teste terminar em falha | **A escolha abre na hora** e bloqueia o teste até ser respondida |
| Escolhe Observação | — | Influência + 2 Observação, teste ainda aberto |
| Gasta uma Observação recém-ganha e sai 6 | Impossível | **Teste passa**, 1 pista vai para o cenário e a segunda ficha permanece |

- **Causa.** `server/abilities.js:636` enfileira o ganho assim que o dado extra falha. Repeti o resultado no motor, no Chrome e em um encontro.
- **Limite ignorado.** Com três fichas, ela gasta uma, ganha duas e termina com **4 de 3**. A tela mostra “Foco 4/3”. A carta não diz “mesmo que exceda”, então vale o descarte da §431.9. `server/effects.js` trata `twice` como `over`, que dispensa o limite. Com uma ou duas fichas iniciais o total fica dentro do limite.
- **Proficiência já concentrada.** Com Superar Todas as Adversidades, a lista inclui Influência já concentrada e a deixa com **três** fichas. A carta exige uma proficiência sem concentração. A combinação é rara, e não verifiquei como Winifred obteria esse talento.
- **Controles corretos.** Só aparece com zero sucesso e com ficha. O extra entra como dado novo, 5 passa e a rerrolagem comum antes dele é aceita. Amaldiçoada com [5, 5, 5, 5] pôde usar e só o 6 contou. Fatigada não perdeu dado, coerente com não ser rerrolagem. Recusou a segunda vez no mesmo teste e em outro da rodada, e voltou na seguinte. Não aparece no teste do parceiro. Não ativou Ás de Espadas, pois não é rerrolagem.

### Dexter RE · bônus trocado e arma perdida

| Preparação | Sem a troca | Esperado com a troca | Observado com a troca |
|---|---:|---:|---:|
| Analisar, sem bens | 2 | 4 | 4 |
| Analisar com Lupa (+1 Observação) | 3 | 4 | **5** |
| Analisar com Escritura do Oculto (+2 Observação) | 4 | 4 | **6** |
| Analisar com Bico como Repórter (+1 Observação) | 3 | 4 | **5** |
| Evadir o Sumo Sacerdote com Casaco de Couro (+1 Observação) | 2 | 3 | **4** |
| Atacar o Sumo Sacerdote com Espingarda, [6, 2, 2] | 6 dados | 3 dados, 2 sucessos | 3 dados, **1 sucesso** |

- **Bônus de Observação.** A carta concede dados na proficiência Observação, que deixou de ser testada. A p. 6 de Segredos da Ordem aplica essa lógica à Força. `server/abilities.js:255–262` confere a ação e não a proficiência do bônus. Lupa confirmada no Chrome, com 5 dados lançados. As outras três só na prévia do motor.
- **Armas.** O +5 sai corretamente, mas a Espingarda some por inteiro e a escolha explícita é recusada. A mesma página permite usar os demais efeitos da arma. A Derringer também foi recusada. É a causa já registrada nos lotes 52 a 54 (`server/abilities.js:256`), agora alcançada em qualquer ataque de Dexter.
- **Horror na rerrolagem, interpretação incerta.** Quando o teste já é de Conhecimento, o Web rerrola sem horror, e o cérebro cobra 1. “Em vez disso” pode substituir só a troca ou também o custo. Não achei esclarecimento, e as duas camadas divergem.
- **Controles corretos.** A troca cobra 1 horror e mantém o modificador do monstro. O limite é partilhado. Depois da troca, a rerrolagem some no mesmo teste e em outro da rodada, e depois da rerrolagem a troca é recusada. Volta na rodada seguinte. Só um dado por vez. Fatigado exige remover um dado. Não aparece no teste do parceiro. A troca funcionou em encontro. Com 1 de sanidade, Dexter é derrotado e o teste para. Com Molly Maxwell, o motor sorteia os dados antes de perguntar quem recebe o horror, embora ele seja custo. Não avaliei o efeito disso na tela.

### Olhar de Innsmouth · sem divergência no Web

| Horror sofrido, com 4 dados | Quantidade aceita |
|---:|---|
| 0 ou 1 | 1 |
| 2 | 1 ou 2 |
| 3 | 1 a 3 |
| 6 | 1 a 4 |

- **Uso.** Uma quantidade acima do limite foi recusada sem gastar a ficha. Uma segunda ficha rerrolou de novo. Pista continuou valendo um dado. A carta não ampliou a rerrolagem do parceiro. O horror pago por Cortina de Fumaça entrou na conta. Fatigado pediu um dado além dos rerrolados. Com Ás de Espadas, uma ficha deu uma cura.
- **Acerto de Contas.** Com ficha, a tela oferece gastá-la ou sofrer 1 horror, e as duas saídas funcionaram. Sem ficha, o horror veio direto. Com 1 de sanidade, sofrer derrotou o investigador.
- **Apresentação.** O painel aparece mesmo sem horror e não informa o máximo. O jogador só descobre pela recusa “Escolha a quantidade de dados indicada na carta”. Ver `client/effects.js:74`.

### Cérebro JavaScript e Lua

Os 65 ensaios de previsão, despacho e pós-teste deram a mesma saída nas duas linguagens. Os seis planos de efeito têm as mesmas operações em ambas.

- **Winifred.** O bundle registra o dado extra pós-falha como bônus comum. Se o consumidor incluir a ficha `711200` em `cartas`, a previsão de Analisar sobe de 4 para 5 dados (ensaiado só em JavaScript). Sem isso, fica em 4. O plano traz `concentracao_dupla` com a condição `se_ainda_falhar`, sem quantidade, limite ou exigência de proficiência livre.
- **Dexter RE.** O limite partilhado funciona nos dois sentidos. Pedindo Conhecimento, a previsão exclui corretamente a Lupa e o +5 da Espingarda, ao contrário do Web no caso da Lupa.
- **Carson.** Aceitou os três atores do mapa, recusou falta de ficha e uso na rodada.
- **Olhar de Innsmouth.** A oferta sai também com zero horror, com quantidade `ate_horror_sofrido`. Um consumidor que substitua a rerrolagem comum por ela rerrolaria zero dado. No Acerto de Contas, a operação é `receber_condicao` com penalidade de horror, e a cadeia emite `receber_condicao` e `receber_carta`, eventos que a carta não causa.
- **Alcance.** São previsões e ofertas do cérebro. O Web resolve estes testes no próprio motor.

### Validação e continuidade

- **Playwright.** 25 casos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Foram 10 de Carson, 6 de Winifred, 4 de Dexter RE e 5 de Olhar de Innsmouth. Carson e Winifred também foram operados pelo assento do parceiro. Na primeira rodada, 2 falharam por um seletor do meu roteiro. Corrigi e repeti os 25, sem falha e sem erro de console. Preparei as salas em memória e fixei as faces iniciais. As rerrolagens no navegador usaram sorteio real. As de valor fixo vieram do motor.
- **Regressão focada.** 44/44 passaram, sem pulos, código 0, em dois processos simultâneos (25 e 19). O comando dos dois foi `node --test --test-name-pattern='([Rr]errol|[Cc]oncentra|[Dd]ados|[Ss]ucessos|[Aa]nalis|[Ff]atigado|[Aa]maldiçoado|[Mm]odificador|[Pp]roficiência|[Oo]rquestrador|[Pp]ós-teste|[Pp]aridade|[Dd]exter|[Cc]arson|[Ww]inifred|[Ss]anidade|[Hh]orror|[Ii]nnsmouth|[Aa]certo)'`. O primeiro usou `tests/library-web.test.js tests/expansion.test.js tests/resources.test.js tests/abilities_engine.test.js tests/orchestrator.test.js`. O segundo usou `tests/encounters.test.js tests/efeitos-gatilhos.test.js tests/auditoria-investigadores-bens.test.js tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-05.test.js tests/reserva-sol/lote-12.test.js`. Pela busca por nome e ID, os testes cobrem a troca de Dexter RE (`tests/expansion.test.js:306–316`) e o Acerto de Olhar de Innsmouth (`tests/resources.test.js:292–308`). Não achei teste das habilidades de Carson e Winifred.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. Um só encontro ensaiado. Não testei estas habilidades em feitiços nem a disputa entre Carson reagir e o parceiro aplicar o resultado. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Revisar os outros efeitos que passam pelo mesmo caminho próprio de `server/abilities.js:614–637`, com Tudo ao Seu Redor `702900` (Minh), Determinação Imprudente `711500`, Faça Chuva ou Faça Sol `707800` e Camisa de Flanela `707500`. Hipótese inicial, ainda sem ensaio: a rerrolagem de Minh ignora Fatigado e a Faca do mesmo modo que a de Carson. Dificuldade média.

## 29/12/2026 · Stella Clark em 3D, o caminhão do correio e as animações das cartas dela

- **Modelos (fora do Git, em `private/art/investigadores/`).** `stella.glb`, `stella-eco.glb` e `stella.blend` (modelo do Yuri, 17 animações, incluindo as 5 poses refeitas do assetbundle do TTS), `caminhao.glb` e `caminhao-eco.glb` (Ford TT do correio) e `brumas.glb` (rochedo, casa e cais).
- **Código.** Novos: `client/efeitos/objetos7.js`, `client/efeitos/stella.js` e `client/efeitos/jogo/stella-jogo.js`. Alterados: `investigador3d.js`, `som.js`, `sons/CREDITOS.md`, `jogo/mapa-jogo.js` e `jogo/palco-jogo.js`. São 18 gravações novas em `client/efeitos/sons`.
- **O que aparece.** A Trabalho e a ação do Caminhão de Entrega: ela dirige pelos espaços, e quem aceita a carona vai junto. Rota de Entregas, Faça Chuva ou Faça Sol e Atraída pelas Brumas (cena cheia na primeira vez, curta depois) têm cena própria. Defender devolve a perdição ao remetente. Ela fica de guarda com monstro no espaço e sentada quando está atrasada.
- **Regras.** Nenhuma mudou. `stella-jogo.js` só compara o estado antigo com o novo.
- **Testes.** Partidas reais no navegador para cada habilidade, tela de celular, qualidade econômica e movimento reduzido, sem erros. `npm test`: 260 de 268 passaram na cópia de trabalho, que não tem a biblioteca privada nem `tools/*_vectors.json`. Não testei na placa de vídeo do Yuri.
- **Regra pendente, já anotada na auditoria (distância da rodada e Stella) e não corrigida aqui.** `server/actions.js:49-50` só soma espaços da ação Mover para a Rota de Entregas. Os espaços andados com o Caminhão de Entrega não contam, e a carta diz apenas "depois de se mover três ou mais espaços durante uma única rodada".

## 29/12/2026 · Revisão da base e do cérebro · Lote 57 · Tudo ao Seu Redor (Minh), Determinação Imprudente, Faça Chuva ou Faça Sol e Camisa de Flanela

**Resultado.** A hipótese se confirmou. A rerrolagem de Minh ignora Fatigado e a Faca de Chefe de Cozinha de quem testa, pela mesma causa de Carson. Determinação Imprudente some quando os sucessos somados igualam o número de dados, mesmo com falhas na mesa, e o atraso dela não faz pular a ação seguinte do turno. Faça Chuva ou Faça Sol e Camisa de Flanela passaram nos ensaios do Web. No cérebro, o resumo pós-teste lê o lado errado da carta Motivado / Fatigado.

### Evidências originais e dados

Abri as oito frentes nos mesmos saves PT e EN do lote 54, por GUID. Todas são imagens avulsas (folha 1 × 1). Os prefixos identificam as imagens.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| Minh Thi Phan · `09805b` | `702900` / `1061000` · `619FB94D` / `09C15FB1` | Uma vez por rodada, ao resolver um teste, ela ou outro investigador no espaço dela pode rerrolar dados até o número de pistas na vizinhança dela. Limite 2. |
| Determinação Imprudente / Reckless Resolve · `a69c22` | `711500` / `1071700` · `F8900963` / `ED95E27E` | Após rolar dados, pode ficar atrasada para rolar um dado extra por dado que não seja sucesso. Vida 2, sanidade 2. |
| Faça Chuva ou Faça Sol / Snow Nor Rain · `e899f1` | `707800` / `1068900` · `9ED8A6DD` / `EF7DF33B` | Uma vez por turno, quando fosse falhar, pode descartar uma concentração em Determinação (símbolo conferido) para somar um sucesso. |
| Camisa de Flanela / Flannel Shirt · `02fe5a` | `707500` / `1068700` · `7F81743D` / `A0434E80` | Uma vez por turno, quando um investigador no seu espaço resolve um teste, pode causar um dano ao item para somar dois sucessos. Vida 2, sanidade 2. |

- **Apoio aberto em PT e EN.** Faca de Chefe de Cozinha `be3a65` (`708100` / `1069100`, `87AAEDB3` / `968FF9D0`) e o verso Fatigado de `103200` (`B168C8F0` / `29AFB336`). Espingarda `565000`, O Relógio Vermelho `90900` e Ás de Espadas `701100` não foram reabertos neste lote.
- **Regras.** `private/art/guia-de-referencia.pdf`, §419.2 e §419.5 (atrasado) e §491.4a–491.5b (manipulação dos dados, com ordem livre em 491.4e). `private/art/faq.pdf`, resposta sobre Marie Lambeau, que cita a §419.2. `private/art/segredos-da-ordem.pdf`, "Somando ou Subtraindo Dados".
- **Paridade.** Em `private/biblioteca/arkham.sqlite`, aberto somente para leitura, os quatro objetos de `card_abilities.data` são iguais aos de `habilidades.json`, e os textos de `sides` estão em `biblioteca.json`. As frentes PT conferem com as imagens. Nenhum dos quatro IDs aparece em `programas.json`. Transcrições em `REGRAS_BOT.md:808,896,898,926` e habilidades em `1591,1709,1712,1746`.

### Minh · a rerrolagem ignora efeitos de quem testa

| Situação, com 2 pistas na vizinhança | Esperado | Observado no Web |
|---|---|---|
| Kate Fatigada, 4 dados, Minh faz rerrolar 2 | Remover 1 dado como custo extra, restam 3 | **Continuam 4**, nada é pedido |
| Kate Fatigada com 1 dado | Sem outro dado para pagar o custo, como no caminho comum | **Rerrola o único dado** (só no motor) |
| Minh Fatigada no próprio teste, 3 dados | Restam 2 | **Continuam 3**. A tela pede o dado e ignora a escolha |
| Só Minh Fatigada, Kate testa | Nenhum dado removido | Correto, mas a tela pede um dado a Minh |
| Zoey ataca com a Faca, Minh faz rerrolar e sai 4 | 5, um sucesso | **4, nenhum sucesso** (só no motor) |

- **Controles do custo.** Kate Fatigada pagando a própria ficha perde 1 dado, e o motor recusa se ela não o indicar. Zoey pagando a própria ficha, com o mesmo 4, obtém 5.
- **Causa.** `server/abilities.js:620–625` sorteia direto, fora de `reroll`, onde ficam o custo de Fatigado (398–404) e o +1 da Faca (412). `client/effects.js:34` decide pela condição de quem ativa.
- **Controles corretos.** Funcionou no próprio teste, no do parceiro e em um encontro (carta `1708`). Foram recusados 3 dados com 2 pistas, zero dado, índice repetido ou inexistente, e a ativação por Kate. Com 5 pistas e 2 dados, rerrolou os 2. Não aparece sem pistas, com pistas só na ficha pessoal ou em outra vizinhança, com o parceiro em outro espaço da mesma vizinhança, nem em dados livres. O segundo uso foi recusado no mesmo teste e em outro da rodada, e voltou na seguinte. Amaldiçoado e Abençoado de quem testa foram respeitados.
- **Apresentação.** Ao passar do limite, a recusa é o genérico "Operação indisponível", e o painel não informa o máximo.

### Determinação Imprudente · some com falhas ainda na mesa

| Dados e sucessos | Falhas | Esperado | Observado no Web |
|---|---:|---|---|
| [2, 2, 2] e Camisa (+2) | 3 | Oferecer | Oferece, 3 dados extras |
| [2, 2] e Camisa (+2) | 2 | Oferecer | **Não oferece e recusa** |
| [2] e Faça Chuva ou Faça Sol (+1) | 1 | Oferecer | **Não oferece** (só no motor) |
| Ataque com Espingarda, [6, 6, 6, 6, 2, 2, 2], 8 sucessos | 3 | Oferecer | **Não oferece e recusa** (só no motor) |

- **Causa.** `server/abilities.js:193` compara `hits` com a quantidade de dados. `hits` inclui sucessos somados e o 6 duplo. A quantidade de extras (631) já conta as faces corretamente. A §491.4e permite usar os efeitos na ordem preferida. Na ordem inversa, Determinação antes da Camisa, tudo funcionou.
- **Atraso no próprio turno.** Winifred analisou como primeira ação e ativou a carta. Pela §419.2, a próxima ação seria pulada e ela deixaria de estar atrasada. **O Web aceitou Coletar recursos em seguida, manteve o atraso** e cobrou na rodada 2, com limite de 1 ação. Repeti no Chrome até a segunda ação. A causa é geral, e não desta carta: o atraso só vira limite na troca de rodada (`server/engine.js:315`), e `reasons` em `server/actions.js:7–17` não o consulta. `REGRAS_BOT.md:17` descreve esse mesmo comportamento, então a correção exige decisão do Yuri. O total de ações perdidas é igual, mas o momento muda, e a carta fica indisponível pelo resto da rodada.
- **Controles corretos.** [2, 5, 3, 6] deu 2 dados extras. Amaldiçoada com [5, 5, 6] deu 2. Abençoada com [4, 3, 2] deu 2. Fatigada não perdeu dado, coerente com não ser rerrolagem. Não aparece com todos os dados em sucesso, já atrasada, ou no teste do parceiro. Recusou repetir no mesmo teste. Em outro teste da rodada, sem atraso, voltou a funcionar, pois a carta não tem limite. Funcionou em encontro. O Relógio Vermelho foi oferecido logo após o atraso, ainda com o teste aberto. Não avaliei as consequências de aceitar nesse momento.

### Faça Chuva ou Faça Sol e Camisa de Flanela · sem divergência no Web

- **Faça Chuva ou Faça Sol.** Só aparece com zero sucesso e com a ficha de Determinação. Gastou apenas essa ficha, somou 1 e manteve os dados, inclusive em teste de Determinação. Em Analisar, 1 pista foi para o cenário. Aceitou rerrolagem posterior. Amaldiçoada, com [5, 5], passou e perdeu a condição ao concluir. Abençoada passou e a manteve. Fatigada não perdeu dado. Ás de Espadas não foi oferecido, coerente com descartar sem rerrolar. Não aparece no teste do parceiro. Funcionou em encontro.
- **Camisa de Flanela.** Funcionou no próprio teste e no do parceiro, também quando já havia sucesso, em Analisar (2 pistas) e em encontro. O segundo dano descartou o item depois de somar os sucessos. Um horror prévio não contou como dano. Não aparece com o parceiro em outro espaço nem em dados livres, e Kate não pôde usar a camisa de Silas.
- **Uma vez por turno.** As duas foram recusadas no mesmo teste e em outro teste do mesmo turno. Voltaram após encerrar o turno, na mesma rodada. Para Faça Chuva ou Faça Sol, conferi também outra fase e outra rodada, alterando o estado em memória.

### Cérebro JavaScript e Lua

Os 85 ensaios de compilação, despacho, pós-teste e previsão deram a mesma saída nas duas linguagens.

- **Fatigado no lado errado.** `resolverPosTeste` marca `custo_extra_fatigado` quando `103200` está em `Face` (`server/orchestrator.js:1929`). A frente é Motivado e o verso é Fatigado, nas imagens, no `sides` e em `tools/condicoes_spec.py:119–137`. Com `Face`, o resumo cobrou o dado extra de quem está Motivado. Com `Back`, não cobrou de quem está Fatigado. O despacho de `apos_concentrar` usa o lado certo. O Lua repete o erro.
- **Determinação e Camisa.** Com 2 dados sem sucesso e +2 somados, o consumidor que informa só `dados_rolados` 2 e `sucessos` 2 deixa de receber Determinação e as rerrolagens. É a mesma perda por totais apontada no lote 54.
- **Faça Chuva ou Faça Sol.** O custo é traduzido para `descartar_concentracao` e encadeia `gastar_concentracao`, evento que oferece Ás de Espadas a quem o tiver. A carta descarta sem rerrolar, e o Web não oferece.
- **Camisa de Flanela.** O custo vira `sofrer_dano_horror`, com a origem `dano_carta` preservada, e encadeia `sofrer_dano` e `sofrer_horror`. O dano é no item, e nenhum horror é causado.
- **Controles corretos.** Os limites por rodada e por turno, o atraso, a falta de pista, a falta da ficha e a camisa com 2 danos foram respeitados. Minh e Camisa são oferecidas com o ator `outro_espaco`, e as outras duas não. A previsão não somou dado de nenhuma das três cartas ensaiadas nela.
- **Alcance.** São planos e ofertas do cérebro. O Web resolve estes testes no próprio motor.

### Validação e continuidade

- **Playwright.** 18 casos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo: 8 de Minh (um deles o controle com a ficha de Kate), 4 de Determinação, 3 de Faça Chuva ou Faça Sol e 3 de Camisa. O controle da ficha falhou duas vezes por erro do meu roteiro, que usava um teste avulso, sem escolha de custo. Refeito em Analisar, passou. Os outros 17 passaram nas duas execuções. Nenhum erro de console. Preparei as salas em memória e fixei as faces iniciais. As rerrolagens no navegador usaram sorteio real, e as de valor fixo vieram do motor.
- **Regressão focada.** 33/33 passaram, sem pulos, código 0, em dois processos simultâneos (19 e 14), com os mesmos arquivos do lote 56 e `node --test --test-name-pattern='([Rr]errol|[Cc]oncentra|[Dd]ados|[Ss]ucessos|[Aa]nalis|[Ff]atigado|[Aa]maldiçoado|[Mm]odificador|[Pp]roficiência|[Oo]rquestrador|[Pp]ós-teste|[Pp]aridade|[Mm]inh|[Ww]inifred|[Ss]tella|[Ss]ilas|[Cc]amisa|[Aa]tras|[Dd]eterminação)'`. Pela busca por nome e ID, só Faça Chuva ou Faça Sol tem teste próprio (`tests/auditoria-investigadores-bens.test.js:263–277`). Não achei teste da habilidade de Minh, de Determinação Imprudente nem da Camisa.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. Um só encontro ensaiado (`1708`). Não testei estas habilidades em feitiços, com Anotações de Pesquisa ou com Exposição, que pertence a Bob Jenkins. Durante o lote, outro trabalho acrescentou a este arquivo a seção de Stella Clark em 3D, que preservei. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Revisar quem mais produz ou consome atraso, com O Relógio Vermelho `90900`, Exército de Um Homem Só `710500`, O Que Puder Ser Feito `711300` e a ação extra de Marie Lambeau. Hipótese inicial, ainda sem ensaio: nenhuma delas pula a próxima ação como manda a §419.2, e a ação concedida por Marie a um investigador atrasado é realizada em vez de levantá-lo, ao contrário da FAQ. Dificuldade média para alta.

## 29/12/2026 · Revisão da base e do cérebro · Lote 58 · O Relógio Vermelho, Exército de Um Homem Só, O Que Puder Ser Feito e Marie Lambeau

**Resultado.** A hipótese do lote 57 se confirmou. Nenhuma das quatro cartas faz pular a próxima ação como manda a §419.2, e a ação dada por Marie a alguém atrasado é realizada em vez de levantar o marcador. Exército de Um Homem Só testa Força contra monstros que pedem outra proficiência e, na fase dos monstros, só é oferecido depois do ataque. O Que Puder Ser Feito rola o acervo normal de Winifred, e não um dado a mais que o outro investigador. O Relógio Vermelho funcionou nos ensaios do Web. No cérebro, a tabela de condições troca os lados de Motivado e Fatigado.

**Decisão de Yuri em 29/12/2026.** O atraso segue o Guia de Referência, §419.2. Quem está atrasado levanta o marcador e pula a próxima ação, mesmo no mesmo turno. Este lote usa essa regra como resultado esperado. `REGRAS_BOT.md` diverge dela em dois trechos, que não foram editados. A linha 17 reduz o próximo turno a uma ação. A linha 1289 diz que o atrasado gasta o turno inteiro para levantar.

### Evidências originais e dados

Abri as oito frentes nos mesmos saves PT e EN do lote 54, por GUID. Todas são imagens avulsas (folha 1 × 1). Os prefixos identificam as imagens.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura comum às duas frentes |
|---|---|---|
| O Relógio Vermelho / The Red Clock · `a2f57a` | `90900` / `90900` · `201C9443` / `B4E07B13` | Depois de ficar atrasado, pode desengajar de todos os monstros e mover-se diretamente ao espaço instável para ficar Motivado. Se o fizer, deixa de estar atrasado. |
| Exército de Um Homem Só / One Man Army · `8602ca` | `710500` / `1070900` · `9D10366C` / `DD5F3797` | Após terminar o movimento no espaço de um monstro, ou após um monstro se mover ou aparecer no seu espaço, pode ficar atrasado para realizar uma ação de atacar extra. |
| O Que Puder Ser Feito / Anything You Can Do · `e14277` | `711300` / `1071500` · `8081FDBA` / `670D4782` | Após um investigador em qualquer espaço realizar uma ação, pode ficar atrasada para realizar a mesma. Se houver teste, rola um dado a mais que o outro, em vez do acervo normal. Restrições normais. |
| Marie Lambeau · `1290e1` | `702100` / `1060500` · `8D233E68` / `F95E5FE2` | Uma vez por rodada, após realizar uma ação, outro investigador em qualquer espaço pode realizar a mesma. Restrições normais. |

- **Apoio aberto em PT e EN.** Frentes de Espectro da Confusão `92200` (GUID `594782`, `7A01C8DF` / `7DE4ACE0`), Aparição Vomitadora `92500` (`ebe86f`, `BA659F0E` / `61211DC0`) e Sentinela do Crepúsculo `92800` (`1f9966`, `DE398AEC` / `91347C83`). As três têm o símbolo de Determinação no ataque.
- **Lidos só na transcrição.** Profeta da Loja `91900`, Sangue de Bruxa `702300`, Mark Harrigan `710400` e Motivado / Fatigado `103200`.
- **Regras.** `private/art/guia-de-referencia.pdf`, §401.3–401.5 (ações extras e em outras fases, repetição, engajado), §403.2 e §419.2–419.5. `private/art/faq.pdf`, p. 3, em Marie Lambeau e Sangue de Bruxa. Segundo a FAQ, quem está atrasado levanta o investigador em vez de realizar a ação dada por Marie, e ainda pode realizar essa mesma ação no próprio turno da rodada.
- **Paridade.** As quatro habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura, e os textos das cartas também coincidem. As transcrições de `REGRAS_BOT.md` (linhas 1156, 918, 924 e 806) têm o mesmo sentido das frentes. Nenhuma das quatro está em `programas.json`.

### Atraso · comum às quatro cartas

| Situação | Esperado pela §419.2 | Observado no Web |
|---|---|---|
| Primeira ação. Mark move, atrasa-se e ataca | Pula a segunda ação e levanta. Rodada 2 com 2 ações | **Concentrou-se como segunda ação** e seguiu atrasado. Rodada 2 com 1 ação |
| Última ação. Mark se concentra, move, atrasa-se e ataca | Pula a primeira ação da rodada 2 | Rodada 2 com 1 ação. Total equivalente (só no motor) |
| Fora do turno. Winifred copia na vez de Kate | Pula a primeira ação do próprio turno | **Fez duas ações próprias**. Rodada 2 com 1 |
| Fases de monstros, encontros ou Mito | Continua atrasada até pular uma ação | O marcador some no começo da rodada e sobra 1 ação |
| Winifred atrasada na rodada 1, Kate age primeiro na 2 | Não pode pagar com novo atraso (§419.5) | **É oferecido, e ela se atrasa de novo** |
| Marie dá Coletar recursos a Winifred atrasada | Levanta, não recebe $1 e ainda pode coletar no próprio turno | **Recebe $1, segue atrasada**, e a mesma ação é recusada no turno dela |

- **Atrasar-se de novo no mesmo turno.** Como o marcador não é levantado pela ação pulada, Mark não recebe nova oferta quando outro monstro aparece no mesmo turno. Levantei o marcador à mão no motor, e a oferta voltou. Falta só o passo da §419.2.
- **Efeito em Obstinado.** Mark atrasado na primeira ação da rodada 1 ainda recebe Obstinado no começo da rodada 2, embora já devesse estar de pé (só no motor).
- **Marie atrasada.** Ela realiza a ação e oferece Veludo Esfumaçado, quando deveria pular a ação (só no motor).
- **Causa.** `reasons`, em `server/actions.js:7–17`, não consulta o atraso, e `spend` (27–37) não o levanta. O atraso só vira limite em `server/engine.js:313–315`. A ação adicional passa por `canCopy` (`server/partners.js:43–48`), que também não o consulta.

### Exército de Um Homem Só · proficiência e momento

- **Proficiência errada.** Contra Espectro da Confusão, o ataque extra testou **Força**. O ataque normal ao mesmo monstro testou Determinação, como na carta. Comparei no motor 75 dos 77 nomes da reserva. Quatro divergem: Poltergeist Enfurecido, Aparição Obcecada, Sentinela do Crepúsculo (Determinação) e Profeta da Loja (Conhecimento). Nos três primeiros Mark rola a mesma quantidade de dados, porque tem 4 nas duas proficiências. Contra o Profeta rolou **4 dados em vez de 1**. Causa em `server/decisions.js:194`, que fixa Força. `server/actions.js:78` usa a proficiência do monstro.
- **Tarde demais na fase dos monstros.** Um Byakhee Ágil moveu-se até Mark, engajou e atacou (1 dano e 1 horror). **Só então** o talento foi oferecido. A carta permite reagir quando o monstro chega, antes do ataque. As reações são guardadas até a fila da fase terminar (`server/reactions.js:94` e o laço de `apply` em `server/engine.js`).
- **Controles corretos.** Oferecido após mover e quando um monstro aparece na vez de Kate. Passar não atrasa. Já atrasado, não aparece. O ataque extra não gasta ação nem impede as outras. A Faca de Chefe de Cozinha entrou nos dois ataques, com 6 dados em ambos.

### O Que Puder Ser Feito · dados e alcance

| Ação de Kate | Esperado para Winifred | Observado |
|---|---|---|
| Analisar com 5 dados (concentração em Observação) | 6 | **4**, o acervo dela |
| Analisar com 4 dados | 5 | **4** (só no motor) |
| Trocar no mesmo espaço | Oferecer | **Não oferece** |
| Ataque extra de Mark na fase dos monstros | Oferecer (§401.3) | **Não oferece** (só no motor) |

- **Causa.** `server/partners.js:66–70` concede a ação sem guardar os dados do outro. A lista e a exigência de fase 0 estão em `server/partners.js:34`.
- **Controles corretos.** Não aparece após a própria ação, já atrasada, com a ação já feita na rodada, sem alvo (Analisar sem pista) ou engajada em ação proibida. Engajada, pôde copiar Concentrar. Só aceita a ação copiada, que depois não se repete no turno dela. Funcionou em Concentrar, Mover, Coletar recursos e no ataque extra de Mark na fase de ação. Depois de pagar o atraso, dispensar a ação não o devolve.

### Marie Lambeau · demais pontos

- **Trocar** também não gera oferta, pela mesma lista (só no motor).
- **Sangue de Bruxa.** A FAQ permite que Marie dê essa ação a quem já agiu, para repetir uma ação própria. Marie repetiu Concentrar, e Kate, que já havia se concentrado, **não recebeu oferta** (só no motor).
- **Controles corretos.** Uma vez por rodada, e volta na seguinte. Passar não gasta o uso. A ação dada não conta entre as duas do turno e não se repete na rodada. Quem já fez a ação não aparece entre os alvos.

### O Relógio Vermelho · sem divergência no Web

- **Controles corretos.** Desengajou, moveu ao espaço instável, deu Motivado e removeu o atraso. O investigador manteve as ações restantes e, na rodada seguinte, teve 2. Passar mantém o atraso. Um segundo atraso, no mesmo turno ou fase, abriu nova oferta, coerente com a carta não ter limite. Funcionou fora da fase de ação, por ajuste do marcador. Não reage ao atraso do parceiro. Com Exército de Um Homem Só, Mark atacou, usou o relógio, chegou ao espaço de outro monstro e pôde se atrasar de novo. Fatigado, moveu-se e deixou de estar atrasado, sem ficar Motivado.
- **Complemento ao lote 57.** Lá o relógio apareceu com o teste aberto em uma rolagem avulsa. Em Analisar e Atacar, com Determinação Imprudente, ele espera o teste terminar, e as pistas foram contadas normalmente.
- **Interpretação incerta.** Quando o atraso paga uma ação extra, o Web oferece o relógio depois dela. O texto diz "depois de ficar atrasado", o que admitiria usá-lo antes de atacar ou copiar. Não registrei como erro.

### Cérebro JavaScript e Lua

Os 77 ensaios de compilação e despacho deram a mesma saída nas duas linguagens.

- **Motivado no lado errado.** Ao compilar o relógio, a condição sai com `lado_inicial` `Back`, que em `103200` é Fatigado. `pool_condicoes` em `orquestrador.json` traz Motivado como `Back` e Fatigado como `Face`, e a origem é `tools/operacoes_spec.py:519–528`. A entrada de Campeão `993100` sai com o mesmo lado. É a mesma troca que o lote 57 achou no pós-teste, agora na tabela que alimenta os efeitos.
- **Atraso não impede ação.** A ação de Sangue de Bruxa foi liberada com `atrasado` verdadeiro, sem aviso de que seria pulada. O cérebro só usa o atraso como pré-requisito e custo.
- **Monstro que se move.** Nenhuma janela representa um monstro chegando ao espaço. `ao_surgir_monstro` cobre a aparição, e `apos_mover` exige o próprio investigador. O texto do aviso menciona o caso.
- **Marie e atrasados.** A habilidade sai igual, sem tratar o alvo atrasado.
- **Controles corretos.** O dado a mais de O Que Puder Ser Feito está nos dados (`bonus_sobre_outro` 1). Atraso prévio, falta de monstro, ator e o limite de Marie foram respeitados. O relógio só abre em `apos_ficar_atrasado`, e o custo de Mark e de Winifred encadeia esse evento.
- **Alcance.** São planos e ofertas do cérebro. O Web resolve estas quatro cartas no próprio motor.

### Validação e continuidade

- **Playwright.** 16 casos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo: 6 de Mark, 4 de Winifred, 3 de Marie e 3 do relógio. Na última execução completa, 16/16, sem erro de console. Antes disso houve falhas por erro do meu roteiro: o botão da fase dos monstros estava em outro lugar, o Poltergeist era sorteado entre três versões e o espaço instável podia coincidir com o do investigador. Preparei as salas em memória. Os casos marcados "só no motor" não passaram pelo navegador.
- **Regressão focada.** 57/57 passaram, sem pulos, código 0, em dois processos simultâneos (31 e 26). Comando `node --test --test-name-pattern='([Aa]tras|[Mm]arie|[Vv]eludo|[Mm]elodia|[Ww]inifred|[Mm]ark|[Ee]xército|[Rr]elógio|[Mm]otivado|[Ff]atigado|[Aa]ção|[Aa]ções|[Oo]rquestrador|[Pp]aridade|[Cc]oncentra|[Rr]errol)'`. O primeiro usou os cinco arquivos do lote 56. O segundo usou `tests/encounters.test.js tests/efeitos-gatilhos.test.js tests/auditoria-investigadores-bens.test.js tests/fissura.test.js tests/engine.test.js tests/monstros-matriz-regras.test.js tests/reserva-sol/lote-03.test.js tests/reserva-sol/lote-04.test.js tests/reserva-sol/lote-05.test.js tests/reserva-sol/lote-06.test.js tests/reserva-sol/lote-12.test.js`. Pela busca por nome e ID, só Marie tem testes próprios (`tests/expansion.test.js:211–242` e `tests/experience.spec.js:560`), e nenhum com alvo atrasado. A aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. O atraso fora da fase de ação foi posto no estado ou pelo ajuste da ficha, sem resolver um encontro real. Não testei Motivado para agir estando atrasado, outras ações de componente, feitiços, Defender e Evadir copiados, nem outros cenários. Andarilho Aterrorizado e Morto Assombroso ficaram sem comparação de proficiência.
- **Duração e arquivos.** Início às 20h45, fim às 20h58 de 29/12/2026. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Quem dá ou repete ações, que será afetado pela mesma correção: Sangue de Bruxa `702300`, Como Desejar `705700`, Motivado / Fatigado `103200` e Nas Estrelas, de Norman Withers `703300`. Hipóteses, ainda sem ensaio: a ação extra de Motivado ignora o atraso, e Como Desejar tem as mesmas lacunas de Trocar e de fase. Dificuldade média.

## 29/12/2026 · Revisão da base e do cérebro · Lote 59 · Sangue de Bruxa, Como Desejar, Motivado / Fatigado e Nas Estrelas

**Resultado.** Nas Estrelas só é oferecida quando a perdição sai pela ação de Defender. Remover duas ou mais perdições do próprio espaço por encontro ou item não abre a habilidade, e a pista analisada por ela ignora as cartas #64 e #109. Sangue de Bruxa repete a ação e devolve o espólio, mas Marie não consegue dar essa ação a quem já agiu, agora confirmado também no Chrome. Como Desejar não reage a Trocar, a ações fora da fase nem à ação extra de Método Científico. Motivado e Fatigado funcionaram no Web, exceto pelo atraso, que a ação extra ignora.

**Regra do atraso.** Vale a decisão de Yuri registrada no lote 58 (Guia §419.2). Os casos daqui têm a mesma causa e não contam como achado novo.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores, e também o verso de `103200`. Todas são imagens avulsas (folha 1 × 1).

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura |
|---|---|---|
| Sangue de Bruxa / Witch Blood · `88a5f9` | `702300` / `1064800` · `7E127442` / `C382775B` | Ação: pode realizar uma ação já realizada na rodada, e pode permitir que outro investigador realize essa ação com Veludo Esfumaçado. Uma vez por rodada, após gastar um espólio, receba um. |
| Como Desejar / As You Wish · `3663db` | `705700` / `1067300` · `F456913F` / `599728C7` | Uma vez por rodada, após a ação de um investigador em qualquer espaço, gaste uma concentração para realizar a mesma. Restrições normais. PT diz "qualquer investigador" e EN diz "another". Sem efeito prático, porque ninguém repete a própria ação. |
| Motivado / Driven, frente de `2ef435` | `103200` / `103200` · `38D9ACE0` / `DB7BE78A` | +1 no limite de concentração. No fim do turno, sem estar Fatigado, pode virar a carta para uma ação extra. |
| Fatigado / Fatigued, verso de `2ef435` | `103200` / `103200` · `B168C8F0` / `29AFB336` | Descarta Motivado e impede recebê-lo. Rerrolar em um teste custa também um dado. Sai após uma ação de concentrar. |
| Norman Withers · `194c1c` | `703300` / `1060600` · `ADC46EC0` / `055A8333` | Nas Estrelas: após remover duas ou mais perdições do seu espaço, pode sofrer um horror para analisar uma pista. |

- **Apoio aberto em PT e EN.** Fissura Temporal `960800` (GUID `e50082`, `EF11BF9B`). No save EN o mesmo GUID aponta para outra carta da folha `CD4401A9`, e a equivalente está na posição 5. As duas mandam remover duas perdições do seu espaço na faixa 1–2. Contrato de um Estranho `62312` (`3E127CA9` / `FA6A8380`, posição 12), #64 `51003` e #109 `51048` (`7BFBCB4C` / `D198F229`, posições 3 e 48), Método Científico, verso de `710100` (`CED47D54` / `00AC5E65`), e Diário Perdido `90500` (`4e984b`, `7B94E06D` / `BA4170AD`).
- **Regras.** `private/art/guia-de-referencia.pdf`, §401.3–401.5, §405.2–405.3, §407.3, §419.2, §431.12 e §458.1. `private/art/faq.pdf`, p. 3, em Sangue de Bruxa.
- **Paridade.** As quatro habilidades (duas de `702300`, uma de `705700` e uma de `703300`) são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. As transcrições de `REGRAS_BOT.md` (856, 882, 1061 e 809) têm o sentido das frentes. Nenhum dos quatro IDs está em `programas.json`.

### Nas Estrelas

| Situação, com uma pista | Esperado | Observado no Web |
|---|---|---|
| Defender remove 2 ou 3 | Oferecer | Oferece. Aceitar custa 1 horror e põe a pista no cenário |
| Encontro `960800`, faixa 1–2, remove 2 | Oferecer | **Não oferece**. O espólio e os 2 horrores do encontro saem certos |
| Contrato de um Estranho remove 3 | Oferecer | **Não oferece** |
| #64 no códice, Tiranos da Ruína | Rota no lugar da pista | **A pista vai ao cenário, sem rota** (só no motor) |
| #109 e Cthulhu no mapa, Sonhos de R'lyeh | 4 danos em Cthulhu | **A pista vai ao cenário, sem dano** (só no motor) |

- **Causa.** O evento `ward` só é emitido no Defender (`server/actions.js:164`). `cleanse` (`server/encounters.js:405`) e o Contrato (`server/windows.js:173`) removem as fichas sem avisar. `server/effects.js:240` soma a pista direto no cenário, enquanto as trocas de #64 e #109 só existem no Analisar (`server/actions.js`, `resolve`). O controle com Analisar criou a rota e causou os 4 danos.
- **#64 tem textos diferentes.** Em PT a troca é obrigatória ("devem"). Em EN é opcional ("may"). Nos dois casos falta a rota.
- **Alcance provável.** Outros trechos de anomalia que removem duas ou três perdições locais usam a mesma função. Ensaiei só `960800`.
- **Controles corretos.** Não aparece ao remover uma, sem pista ou quando Kate defende. Passar não cobra nada. Outro Defender abriu nova oferta (ação liberada à mão), coerente com a falta de limite. Com 1 de sanidade, a pista é analisada e Norman é derrotado.

### Sangue de Bruxa

| Situação | Esperado | Observado no Web |
|---|---|---|
| Kate já agiu. Marie coleta, usa Sangue de Bruxa e coleta de novo | Poder dar a Kate a ação de Sangue de Bruxa, para repetir uma ação dela (FAQ) | **Nenhuma oferta** |
| Marie paga um espólio com Diário Perdido ferido | O espólio devolvido também conta como recebido e cura 1 de sanidade do item | **O item não reage** (só no motor) |

- **Causas.** A ativação passa pelo comando `activate`, e `server/engine.js:931` só chama a oferta para `action` e `guided`. A lista de `server/partners.js:34` também não inclui a ação. O Diário depende de o total de espólios subir entre o antes e o depois do comando (`server/reactions.js:95`), e gastar um e receber um deixa o total igual.
- **Observação sem erro.** Depois de ativar, o Web libera a ação escolhida, mas aceita outra no lugar. Não houve ação a mais: o total continuou em duas.
- **Controles corretos.** Repetiu Coletar recursos, Trocar e o feitiço Secagem. Recusou ação não realizada, segundo uso, uso após duas ações, na vez de Kate e engajada. Voltou na rodada seguinte. A repetição ainda oferece Veludo a quem não fez a ação. Um espólio gasto volta uma vez por rodada, também em feitiços, e pagar dois devolve um. A ação e o espólio não gastam o uso um do outro.

### Como Desejar

| Ação de outro investigador | Esperado | Observado no Web |
|---|---|---|
| Trocar no mesmo espaço | Oferecer | **Não oferece** |
| Analisar extra de Método Científico | Oferecer | **Não oferece** |
| Ataque extra de Mark na fase dos monstros | Oferecer (§401.3) | **Não oferece** (só no motor) |
| Carson atrasado copia Coletar recursos | Levantar o marcador, sem $1 | **Recebe $1 e segue atrasado** |

- **Causa.** Trocar, fase e atraso são as causas do lote 58 (`server/partners.js:34` e `43–48`). A de Método Científico é nova: `server/engine.js:931–934` não oferece cópia de nenhuma ação que venha de `bonusAction`. Com Marie ou Winifred isso não apareceu, porque a oferta da ação original já estava na fila.
- **Controles corretos.** Uma vez por rodada, e volta na seguinte. Passar preserva o uso. Permite escolher a ficha gasta. Dispensar depois de pagar não devolve a ficha. Não aparece sem concentração, com a ação já feita, na própria ação, sem pista para Analisar ou engajado em Coletar recursos. Engajado, copia Concentrar. Só aceita a ação copiada, que não se repete no turno nem conta entre as duas. Em Analisar, usa o acervo de Carson, como a carta pede. Se Marie dá a ação a Winifred, Carson recebe a oferta depois.

### Motivado / Fatigado

- **Atraso.** Motivado e atrasado no próprio turno, o investigador virou a carta e **realizou a ação extra**. Continuou atrasado e teve 1 ação na rodada seguinte. Pelo Guia, a ação extra seria pulada e a rodada seguinte teria 2.
- **Busca manual.** O comando de buscar carta pôs Motivado em quem estava Fatigado, sem aviso (só no motor). A frente de Fatigado proíbe. É ferramenta de correção da mesa, por isso fica como observação. Causa em `server/engine.js:718`.
- **Interpretação incerta.** Fatigado esconde Esquadrão Acrobático `711400` (`server/windows.js:109`). O texto parece permitir rerrolar pagando um dado, sem ficar Motivado. Não registrei como erro.
- **Já registrado.** As rerrolagens que ignoram Fatigado estão nos lotes 56 (Carson) e 57 (Minh). Revi os sorteios de dados do servidor e não achei outro caminho de rerrolagem de teste sem o custo.
- **Controles corretos.** Motivado subiu o limite de Kate de 3 para 4. Só vira no próprio turno e após as ações, também com limite de 1 ação. Vira para Fatigado, dá uma ação sem repetir outra e não se acumula para a rodada seguinte. Ao virar, a quarta ficha permanece (§431.12). Combinou com Sangue de Bruxa, e a ação extra foi oferecida a Winifred. Fatigado cobrou um dado por rerrolagem, com concentração ou pista, e recusou com um dado só. Saiu na ação de concentrar, própria ou copiada, e não com a concentração de Veja o Panorama Completo nem com a ação da parceira.

### Cérebro JavaScript e Lua

Os 92 ensaios de compilação e despacho deram a mesma saída nas duas linguagens.

- **Lados de Motivado e Fatigado.** O despacho usa os lados certos: `Face` vira no fim do turno, e `Back` cobra o dado e sai ao concentrar. O erro continua restrito à tabela que entrega a condição (lote 58) e ao resumo do pós-teste (lote 57).
- **Analisar vira receber.** Nas Estrelas compila `analisar_pista` como `alterar_pista` com +1 e encadeia `receber_pista`. A carta gasta a pista do investigador, não dá outra. A origem é o mapa de `tools/operacoes_spec.py:648`, e Estátua Grotesca `565518` saiu igual. O campo `origem_tipo` ainda guarda a informação correta. Não ensaiei a execução no mod.
- **Sangue de Bruxa.** O segundo uso na rodada é aceito, porque a habilidade está como ilimitada. A §405.3 proíbe repetir a mesma ação de componente. O plano leva a marca `compartilhar_veludo`, mas não encontrei no código do cérebro quem a consuma.
- **Controles corretos.** Prerrequisitos de ação feita, concentração, pista, quantidade 1 ou 2, ator e engajamento. Limite por rodada do espólio e de Como Desejar. O cérebro abre Nas Estrelas em `apos_remover_perdicao`, sem depender de Defender.

### Validação e continuidade

- **Playwright.** 14 casos no Chrome a 1440 × 900, em Azathoth, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo: 3 de Marie, 5 de Carson, 3 de Motivado / Fatigado e 3 de Norman. Na última execução, 14/14, sem erro de console, em dois processos de 7. O caso do encontro falhou duas vezes antes disso, por erro do meu roteiro ao procurar o botão. Preparei as salas em memória. No caso do gasto de espólio, só conferi na tela o estado já pronto.
- **Regressão focada.** 61/61 passaram, sem pulos, código 0, em dois processos simultâneos (31 e 30). Usei os arquivos do lote 58 mais `tests/automacao-encontros-pendentes.test.js`, com `node --test --test-name-pattern='([Cc]arson|[Nn]orman|[Ss]angue|[Aa]tras|[Mm]arie|[Vv]eludo|[Ww]inifred|[Mm]otivado|[Ff]atigado|[Aa]ção|[Aa]ções|[Ee]spólio|[Oo]rquestrador|[Pp]aridade|[Cc]oncentra|[Rr]errol|[Dd]efender)'`. Pela busca por nome, não há teste do efeito de Sangue de Bruxa, Como Desejar ou Nas Estrelas. A aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. #64 e #109 foram postos no códice em memória. Não testei Defender e Evadir copiados por Carson, ações de códice abertas a todos, espólios gastos em Ecos das Profundezas (`server/scenario.js:1972` e `1982` descontam sem passar pela devolução) nem duas remoções separadas somando duas perdições.
- **Duração e arquivos.** Início às 23h51 de 29/12/2026, fim às 00h00 de 30/12/2026. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Quem mais analisa pista fora da ação de Analisar: O Rei de Amarelo `703000`, Estátua Grotesca `565518`, Tetsuo Mori `565701` e Princípio Esotérico / Método Científico `710100`. Hipótese, ainda sem ensaio: as três primeiras também ignoram #64 e #109. Dificuldade média.

## 30/12/2026 · Revisão da base e do cérebro · Lote 60 · O Rei de Amarelo, Estátua Grotesca, Tetsuo Mori e Princípio Esotérico / Método Científico

**Resultado.** A hipótese do lote 59 se confirmou no motor e no Chrome: a pista analisada por O Rei de Amarelo, Estátua Grotesca e Tetsuo Mori ignora as cartas #64 e #109. Método Científico respeita as duas, porque abre uma ação de Analisar comum. O achado novo é de Princípio Esotérico: a pista extra não conta como pista recebida para Busca pela Verdade, Bico como Repórter, Foto Misteriosa, Souvenir Precioso e Prevenida. Cavar Fundo, de Rex Murphy RE, tem o mesmo defeito.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores, e o verso de `710100`.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura |
|---|---|---|
| O Rei de Amarelo / King in Yellow · `850f0a` | `703000` / `1065300` · `4ECB59ED` / `9166EDFB` | Uma vez por rodada, após sofrer um horror ou mais, pode analisar uma pista. |
| Estátua Grotesca / Grotesque Statue · `7645a7` | `565518` / `992818` · `136FC938` / `C79F97E0`, posição 18 | Após realizar uma ação de analisar, pode sofrer um horror para analisar uma pista. |
| Tetsuo Mori · `a85f0d` | `565701` / `993001` · `FDB748DD` / `CA1AB366`, posição 1 | Após derrotar um monstro como parte de Atacar, pode analisar uma pista. |
| Princípio Esotérico / Occult Principle, frente de `003d2c` | `710100` / `1070600` · `29970E66` / `06132D78` | Após ganhar uma pista da sua vizinhança, pode colocar uma perdição no seu espaço para ganhar uma pista extra do banco. Se o fizer, vira. |
| Método Científico / Scientific Method, verso de `003d2c` | `710100` / `1070600` · `CED47D54` / `00AC5E65` | Após Defender com resultado dois ou mais, pode realizar Analisar como ação extra. Se o fizer, vira. |

- **Apoio aberto em PT e EN.** #64 `51003` e #109 `51048` (`7BFBCB4C` / `D198F229`, posições 3 e 48), Busca pela Verdade `703900` (`4A4EFA82` / `979BAFCB`), Foto Misteriosa `704900` (`C19609BD` / `077F09A9`), Souvenir Precioso `703600` (`8E0F1DB8` / `78F74CEE`), Prevenida `712900` (`E7300EDC` / `D5A1A779`), Bico como Repórter `565606` (`F1256ED8` / `FB13EBD5`, posição 6) e Rex Murphy RE `712400` (`1FE80E84` / `E7A489C0`).
- **"Ganhar" e "receber" são o mesmo termo.** O PT varia entre os dois verbos. O EN usa "gain a clue" em todas essas cartas.
- **Regras.** `private/art/guia-de-referencia.pdf`, §400.1d–i, §401.3–401.5, §402.2, §415.1–415.2, §460.3–460.7 e §475.5–475.7. Não encontrei na FAQ esclarecimento sobre estas quatro cartas.
- **Paridade.** As cinco habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. As transcrições de `REGRAS_BOT.md` (861, 1020, 967 e 915) têm o sentido das frentes. Nenhum dos quatro IDs está em `programas.json`.

### Pista analisada com #64 ou #109 no códice

| Origem da pista | #64, Tiranos da Ruína | #109 com Cthulhu no mapa, Sonhos de R'lyeh |
|---|---|---|
| Ação de Analisar (controle) | Rota criada, 0 no cenário | 4 danos, 0 no cenário |
| Método Científico (controle) | Rota criada, 0 no cenário | 4 danos, 0 no cenário |
| O Rei de Amarelo | **Sem rota, 1 no cenário** | **Sem dano, 1 no cenário** |
| Estátua Grotesca | **Sem rota para a pista dela** | **Sem dano pela pista dela** |
| Tetsuo Mori | **Sem rota, 1 no cenário** | **Sem dano, 1 no cenário** |

- **Esperado.** A pista das três cartas deveria ter o mesmo destino do controle. #64 fala de quando um investigador analisar uma pista, e #109 de cada vez que uma pista for acrescentada à ficha. A diferença entre "devem" (PT) e "may" (EN) em #64 já está no lote 59.
- **Causa.** É a mesma do lote 59, em outro trecho. `server/abilities.js:695–697` soma a pista direto no cenário, enquanto as trocas só existem em `server/actions.js:134–148`.
- **Alcance confirmado só no motor.** Câmera `45300` (`server/windows.js:252`) e Sonhos Agourentos `707000` (`server/abilities.js:370`) ignoram as duas cartas. A pista do banco de Descobertas Replicáveis `709100` (`server/effects.js:237`) ignora #109. Para estas três usei só a transcrição de `REGRAS_BOT.md`.
- **Alcance provável, sem ensaio.** A mesma soma direta aparece em Intuição de Caçador (`server/abilities.js:81`) e nos encontros (`server/encounters.js:404`, `664` e `707`).

### Princípio Esotérico e Cavar Fundo

| Situação, começando com $0 | Esperado | Observado no Web |
|---|---|---|
| Busca pela Verdade, pista da vizinhança e pista extra | $2 e duas chances de concentrar | **$1 e uma chance** |
| Bico como Repórter, mesma sequência | $4 | **$2** |
| Rex Murphy RE com Bico, aceitando Cavar Fundo | $4 | **$2**, já Amaldiçoado |
| Souvenir com 2 horrores antes da pista extra | 0 horror | **2 horrores** (só no motor) |
| Prevenida com 1 dano e 1 horror antes da pista extra | 0 e 0 | **1 e 1** (só no motor) |
| Foto Misteriosa | Duas chances de concentrar | **Uma** (só no motor) |

- **Causa.** `server/effects.js:228` e `236` somam a pista sem chamar `powers.clue`, que `server/engine.js:430` usa na pista da vizinhança. A Câmera depende da mesma chamada, mas não a ensaiei com a pista extra.
- **Como a combinação surge.** Agatha e Rex RE não começam com esses bens. Bico vem do baralho especial, e Foto e Souvenir são itens que podem ser trocados.
- **Controles corretos.** Passar preserva a pista e o lado da carta. Aceitar põe uma perdição no espaço, dá uma pista e vira. A oferta não aparece quando o parceiro ganha a pista nem no lado Método Científico, e a pista extra não reabre a habilidade. Em 56 combinações de evento e local em que a pista foi recebida no encontro guiado, a oferta sempre apareceu e o encontro seguiu até o fim.

### Método Científico

- **Controles corretos.** Vale o resultado do teste, não a quantidade removida: dois sucessos com uma perdição oferecem, um sucesso com duas não. Não aparece sem pista, com Analisar já feito ou quando o parceiro defende. Funciona na segunda ação do turno e quando o Defender veio como ação extra. Depois dele, Estátua Grotesca é oferecida. Com Carson no espaço, as duas ofertas são resolvidas em ordem.
- **Observação sem erro confirmado.** O talento vira ao aceitar. Dispensar a ação extra depois disso deixa a carta virada sem que Analisar tenha ocorrido, e "Se o fizer" se refere à ação.
- **Já registrado.** Atrasado, realizou a ação extra e continuou atrasado (lotes 58 e 59, Guia §419.2). Como Desejar não reage a essa ação (lote 59).

### O Rei de Amarelo, Estátua Grotesca e Tetsuo Mori · controles

- **O Rei de Amarelo.** Uma vez por rodada, uma pista mesmo com 3 de horror. Volta na rodada seguinte, só após novo horror. Funciona nas quatro fases e na vez do parceiro. Não reage a dano, ao horror do parceiro, sem pista ou na derrota. O horror pago à Estátua Grotesca também o ativa.
- **Horror alocado.** Todo o horror em um aliado não ativa O Rei de Amarelo, e um ponto no investigador ativa. É o mesmo critério aceito para Cruzado no lote 47 e coincide com o cérebro.
- **Estátua Grotesca.** Aceita zero sucessos, porque depende da ação e não do resultado. Uma vez por ação, e volta na rodada seguinte. Não reage ao parceiro nem à pista analisada por O Rei de Amarelo. Outra ação encerra a oportunidade. Com 1 de sanidade, a pista é analisada e o investigador é derrotado, como em Nas Estrelas. O dono pode ser o parceiro, na vez dele.
- **Tetsuo Mori.** Uma vez por derrota, e volta em uma segunda derrota na mesma rodada (ação liberada à mão). Não reage à derrota feita pelo parceiro, a ataque sem derrota ou sem pista. A oferta indevida por #44 está no lote 50 e não foi recontada.
- **Interpretação incerta.** Amuleto da Mamãe pode evitar o horror da Estátua, e a pista é analisada mesmo assim. O §400.1d só resolve o efeito se o custo for pago por inteiro. Não achei regra que diga se um custo evitado conta como pago. A resposta vale para todo custo em horror ou dano.

### Cérebro JavaScript e Lua

Os 46 ensaios de despacho deram a mesma saída nas duas linguagens.

- **Analisar vira receber.** As três primeiras cartas compilam `analisar_pista` como `alterar_pista` com +1, igual a Princípio Esotérico, que de fato ganha uma pista. Só `origem_tipo` as distingue. É a causa do lote 59 (`tools/operacoes_spec.py:648`), agora confirmada também em `703000` e `565701`.
- **Princípio Esotérico sem origem.** A habilidade não exige que a pista venha da vizinhança. O cérebro a oferece também para pista do banco ou de troca. O texto do aviso traz a condição, mas os pré-requisitos não.
- **Método Científico.** É oferecido mesmo engajado ou com Analisar já indicado como feito. As ações feitas foram passadas em campos que o cérebro pode não ler, por isso só o caso de engajado é conclusivo.
- **Controles corretos.** Ator, posse de pista, horror mínimo, limite por rodada de O Rei de Amarelo, ação de atacar em Tetsuo, lados `Face` e `Back` e mínimo de dois sucessos.

### Validação e continuidade

- **Playwright.** 19 casos no Chrome a 1440 × 900, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo: 9 da tabela de #64 e #109 (três cartas em Azathoth, Tiranos da Ruína e Sonhos de R'lyeh), 1 de Método Científico, 4 de pista extra e 5 de repetição, rodada e parceiro. 19/19 na primeira execução, sem erro de console. Preparei as salas em memória, com #64, #109 e Cthulhu postos à mão. No caso de Método Científico, a tela foi até a abertura da ação extra, e a rota só foi conferida no motor.
- **Regressão focada.** 26 testes em dois processos simultâneos: 25 passaram e **1 falhou**, sem pulos. A falha foi em `tests/cenarios-ondas.test.js:315`, Filhos de Ithaqua, com "Engajado com um monstro que restringe esta ação" na linha 324. Repeti esse teste 38 vezes e passou em todas. O teste monta uma sala com sorteio livre, então a causa provável é o Wendigo começar engajado em algumas montagens. Não tem relação com as cartas deste lote.
- **Comando.** `node --test --test-name-pattern='([Aa]gatha|[Ee]státua|[Rr]ei de Amarelo|[Tt]etsuo|[Pp]ista|[Aa]nalis|[Nn]orman|[Rr]ex|[Hh]orror|[Dd]errot|[Dd]efender|#64|#109|[Tt]iranos|[Rr].lyeh|[Oo]rquestrador|[Pp]aridade)'`. O primeiro processo usou `tests/automacao-encontros-pendentes.test.js tests/cenarios-ondas.test.js tests/efeitos-gatilhos.test.js tests/expansion.test.js`. O segundo usou `tests/encounters.test.js tests/play.test.js tests/resources.test.js tests/engine.test.js tests/auditoria-investigadores-bens.test.js tests/abilities_engine.test.js tests/orchestrator.test.js`. A aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. O Rei de Amarelo no meio de um encontro foi aceito só em um estado montado à mão no motor, não em um encontro completo. 24 execuções automáticas de eventos pararam em uma pergunta que meu roteiro não sabia responder e ficaram fora da contagem de 56.
- **Duração e arquivos.** Início às 00h22 de 30/12/2026, fim às 00h29. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Reações a analisar e a receber pista: Descobertas Replicáveis `709100`, Turan Gharabaghi `51300`, Câmera `45300` e Madrugar `712700`. Usam os eventos `analysed`, `analysisSuccess` e `clue`. Pontos a verificar: se Turan reage à pista analisada fora da ação e se a Câmera reage à pista extra. Dificuldade média.

## 30/12/2026 · Revisão da base e do cérebro · Lote 61 · Descobertas Replicáveis, Turan Gharabaghi, Câmera e Madrugar

**Resultado.** Turan Gharabaghi nunca é oferecido no Web, nem depois de uma ação de Analisar comum. A pista analisada no encontro da Biblioteca Orne ativa por engano Madrugar e a habilidade de Kate Winthrop, que exigem uma ação de analisar. Kate também recebe concentrações a menos quando tem menos pistas do que sucessos. A Câmera segue o texto, com as falhas de #64, #109 e pista extra já registradas no lote 60, agora confirmadas no Chrome.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores. Todas são imagens avulsas (folha 1 × 1).

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura |
|---|---|---|
| Descobertas Replicáveis / Replicable Findings · `7ac680` | `709100` / `1069900` · `26A933A7` / `42784D8D` | Quando colocar duas ou mais pistas na ficha do cenário como parte de uma ação de analisar, pode colocar uma pista extra do banco. O EN diz "a single research action". |
| Turan Gharabaghi · `948ed8` | `51300` / `51300` · `9616AC37` / `6040AE3C` | Depois de analisar uma ou mais pistas, pode remover uma perdição do seu espaço. Não exige ação. Vida 3, sanidade 2. |
| Câmera / Camera · `ccbec1` | `45300` / `45300` · `1AF1C352` / `5C81EC3A` | Após receber uma pista, pode testar Observação −1. Se passar, analisa uma pista. Custo 4, duas mãos. |
| Madrugar / Midnight Oil · `3ea997` | `712700` / `1072600` · `1742B899` / `F9F4099D` | Após realizar uma ação de analisar, pode se concentrar em uma proficiência ou analisar uma pista da sua área. |

- **Apoio aberto em PT e EN.** Kate Winthrop `708800` (`79e0ba`, `47839972` / `8B5740E4`), encontro `32000` (`607457`, `7B1C2C30` / `650295D3`, seção Biblioteca Orne), #64 `51003` e #109 `51048` (`7BFBCB4C` / `D198F229`, posições 3 e 48), Estátua Grotesca `565518` e O Rei de Amarelo `703000`.
- **Regras.** `private/art/guia-de-referencia.pdf`, §402.1–402.2, §415.1–415.2 (analisar é colocar no cenário uma pista da sua área, e a ação é só a forma mais comum), §462.3, §475.6–475.7, §491.2c e §491.5a. A busca no texto da FAQ não trouxe esclarecimento sobre estas quatro cartas.
- **Paridade.** As quatro habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. As transcrições de `REGRAS_BOT.md` (908, 962, 985 e 935) têm o sentido das frentes. Nenhum dos quatro IDs está em `programas.json`.

### Turan Gharabaghi · nunca oferecido

| Situação, com perdição no espaço | Esperado | Observado |
|---|---|---|
| Ação de Analisar com 1 pista | Oferta de remover 1 perdição | **Nenhuma oferta** (Web e motor) |
| Ação de Analisar com 2 pistas | Oferta | **Nenhuma oferta** (Web) |
| Nova análise na rodada seguinte | Oferta | **Nenhuma oferta** (Web e motor) |
| Sem pista analisada, sem perdição no espaço ou análise do parceiro | Nada | Nada |

- **Causa.** O gatilho `analysisSuccess` é gravado, mas `server/windows.js:28–33` monta o estado sem `espaco_perdicao`. O compilador assume zero e recusa a habilidade com `prerequisito:espaco_perdicao_min` (`server/abilities_engine.js:141` e `250`). Chamado à mão com `espaco_perdicao: 1`, o mesmo compilador aceita. Na tela, Turan aparece como "Contínuo", sem botão.
- **Alcance.** Cruzei os pré-requisitos das cartas citadas por ID em `server/windows.js` com os campos desse estado. Turan é a única que depende de um campo ausente e perde a oferta. A carona do Caminhão de Entrega `707700` também cita um campo ausente, mas a ação dele usa outra habilidade e foi oferecida.
- **Segunda falha, escondida pela primeira.** Corrigir só esse campo não basta. O gatilho `analysisSuccess` só é gravado na ação de Analisar e em Intuição de Caçador `60100`. O Rei de Amarelo, Estátua Grotesca e Tetsuo Mori (`server/abilities.js:695–697`), Madrugar e Nas Estrelas (`server/effects.js:240`), Câmera (`server/windows.js:252`) e Biblioteca Orne (`server/encounters.js:707`) analisam sem gravá-lo. Sonhos Agourentos (`server/abilities.js:370`) e a escolha de `server/encounters.js:664` têm a mesma soma, vista só no código. Pelo §415.1 todas são pistas analisadas.

### Pista analisada no encontro da Biblioteca Orne

O encontro `32000` permite analisar uma pista ao passar no teste. Não é uma ação de analisar.

| Bem ou investigador | Esperado | Observado no Web |
|---|---|---|
| Madrugar | Nada | **Pergunta aberta para concentrar ou analisar** |
| Kate Winthrop, Veja o Panorama Completo | Nada | **Pergunta aberta para concentrar** |
| Descobertas Replicáveis (controle) | Nada | Nada, porque só uma pista foi analisada |
| Estátua Grotesca (controle) | Nada | Nada (só no motor) |
| Turan Gharabaghi | Oferta | **Nada** (só no motor) |

- **Causa.** `server/encounters.js:707` emite `analysed`, o mesmo evento da ação (`server/actions.js:138`, `146` e `151`). É o inverso do que as cartas pedem: quem exige a ação reage, e Turan, que não a exige, fica de fora.

### Kate Winthrop · concentrações pelo resultado do teste

- **Esperado e observado.** Com 1 pista e 3 sucessos, a carta dá três concentrações, o "resultado do teste" (§491.5a). O Web deu **uma**. Reproduzido no motor e no Chrome.
- **Causa.** `server/actions.js:134` limita a contagem às pistas possuídas, e a linha 151 envia esse número a `manyFocus` (`server/effects.js:81`). Kate foi aberta como apoio, por usar o mesmo evento. Não é uma revisão completa dela.

### Descobertas Replicáveis e Madrugar

- **Controles corretos de Descobertas.** Conta pistas colocadas, não sucessos: 1 pista com 3 sucessos não oferece. Escolher analisar só 1 de 2 também não. Com 2 ou 3 pistas oferece uma única extra, do banco, sem tirar da ficha. Pode passar. Volta na rodada seguinte. Não reage ao parceiro. Uma pista da ação mais uma da Estátua ou de Madrugar não somam duas, porque essas vêm depois da ação. Com Kate, o jogador escolhe a ordem e as duas são resolvidas.
- **Interpretação provável, não contada como erro confirmado.** Com #64 ou #109, as duas pistas são substituídas e a ficha do cenário recebe zero. Ainda assim o talento foi oferecido e somou 1 ao cenário (Web e motor). Pelo texto, ele depende de colocar duas pistas na ficha. A pista extra ignorar #109 já está no lote 60 e foi confirmada no Chrome: Cthulhu ficou com 8 danos e o cenário com 1.
- **Controles corretos de Madrugar.** Aceita zero sucessos, porque depende da ação. Oferece concentrar ou analisar, e só concentrar quando não restam pistas. No limite, oferece trocar uma concentração. Volta na rodada seguinte. Não reage ao parceiro, a Coletar recursos nem à pista de O Rei de Amarelo. Combina com a Estátua, uma vez cada.
- **#64 e #109.** A pista analisada por Madrugar vai para o cenário nas duas situações, sem rota e sem dano (Web e motor). É a causa do lote 59 em `server/effects.js:240`, com mais uma carta afetada.
- **Analisar sem pista.** O Web recusa a ação com "Obtenha uma pista antes de analisar." (`server/actions.js:20` e `60`). O §402.2 não exige pista, e o próprio cérebro avisa que a ação é legal (`server/orchestrator.js:1100`). Nesse caso Madrugar e Kate ainda poderiam se concentrar. Registro como provável, porque não achei exemplo oficial.

### Câmera

- **Controles corretos.** Testa Observação −1. Passar analisa uma pista, mesmo com mais sucessos, e falhar mantém a pista. Uma vez por pista, e uma nova pista na mesma fase reabre. Não reage ao parceiro nem fica para a rodada seguinte. O dono a usa mesmo na vez do parceiro, e o parceiro não consegue usá-la. A pista dela não ativa Madrugar, Descobertas nem Estátua. Em 56 combinações de evento e local em que a pista foi recebida, a oferta estava disponível ao fim do encontro.
- **Confirmações do lote 60, sem nova contagem.** No Chrome, a pista da Câmera ignorou #64 (sem rota, 1 no cenário) e #109 (Cthulhu sem dano, 1 no cenário). Com Princípio Esotérico, duas pistas recebidas renderam um só uso da Câmera. Com Cavar Fundo, o mesmo no motor.
- **Interpretação incerta.** O teste da Câmera começa com 0 mãos ocupadas, e Manual de Astronomia, de uma mão, continuou disponível nele (Web e motor). O §462.3 diz que o ícone indica as mãos exigidas para usar o item num teste, e o cérebro recusa a Câmera com uma mão já ocupada. O §491.2c, porém, fala de recursos que modificam o teste, e a Câmera o inicia. O caso é parecido com o do Crucifixo, no lote 52.

### Cérebro JavaScript e Lua

Os 42 ensaios de despacho deram a mesma saída nas duas linguagens.

- **Descobertas usa sucessos.** A base exige `sucessos_min: 2` (`tools/habilidades_bens.py:677`). Com 3 sucessos e 1 pista analisada, o cérebro oferece, e a carta não permite. O Web não herda esse erro.
- **Turan sem mínimo.** É oferecido com zero sucessos. Não há pré-requisito de pista analisada.
- **Ação e origem não são exigidas.** Descobertas e Madrugar são oferecidas também quando o evento indica encontro ou outra ação. Usei campos que o cérebro pode não ler, mas a base não traz nenhum pré-requisito de ação nessas habilidades.
- **Pista extra vira recebida.** Descobertas compila `analisar_pista` como `alterar_pista` e encadeia `receber_pista`. É a causa já descrita nos lotes 59 e 60.
- **Controles corretos.** Ator, perdição no espaço, posse de pista na Câmera, mãos e nenhum limite por rodada.

### Validação e continuidade

- **Playwright.** 28 casos no Chrome a 1440 × 900, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Na primeira execução, 23 de 27 concluíram. As 4 falhas eram do meu roteiro: três não reconheciam a tela de encontro e uma não esperava a pergunta. Corrigi o roteiro e repeti as 4, com um caso novo de mãos: 5 de 5. Sem erro de console. As salas foram preparadas em memória, com cartas, resultados dos dados, #64, #109 e Cthulhu postos à mão.
- **Regressão focada.** 17 testes em dois processos simultâneos: 17 passaram, sem falhas nem pulos. A falha intermitente de Filhos de Ithaqua não apareceu.
- **Comando.** `node --test --test-name-pattern='([Kk]ate|[Tt]uran|[Cc][âa]mera|[Mm]adrugar|[Dd]escobertas|[Pp]ista|[Aa]nalis|[Rr]ex|[Oo]rne|[Oo]portunidade|[Jj]anela|#64|#109|[Tt]iranos|[Rr].lyeh|[Oo]rquestrador|[Pp]aridade)'`, com os mesmos arquivos do lote 60 em cada processo. Os testes não citam Turan, então a aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. 12 combinações de encontro com a Câmera pararam em uma escolha que meu roteiro não respondia, ou deram erro nele, e outras 4 terminaram sem pista. Todas ficaram fora da contagem de 56. Não ensaiei a Câmera emprestada por Exposição nem a pista recebida em troca.
- **Duração e arquivos.** Início às 00h30 de 30/12/2026, fim às 00h37. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Reações a Coletar recursos: Daniela Reyes `700900`, Peter "Chaminé" `705000`, Violão do Peter `705200` e Violino de Patrice `706800`. Usam o evento `collect` em `server/effects.js`. Pontos a verificar: se reagem a recurso coletado como ação extra ou copiada, e quem pode ser escolhido na vizinhança. Dificuldade média.

## 30/12/2026 · Revisão da base e do cérebro · Lote 62 · Daniela Reyes, Peter "Chaminé", Violão do Peter e Violino de Patrice

**Resultado.** As quatro reações seguem o gatilho correto. Disparam com a própria ação de Coletar, também copiada ou extra, e não disparam com dinheiro de encontro ou de efeito. O achado principal é de vizinhança: nos quatro cenários com mistério, Violão e Violino não alcançam quem está no mistério, embora o livreto diga que ele faz parte da vizinhança conectada. Em dois desses cenários a mesma falha impede anomalias. O Violão também deixa recuperar a sanidade de um aliado, o que a carta não permite, e Carregador do Hotel paga antes de Daniela se concentrar.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores. As quatro são imagens avulsas (folha 1 × 1).

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura |
|---|---|---|
| Daniela Reyes · `39f8ab` | `700900` / `1060300` · `3742725F` / `C0301F59` | Após realizar uma ação de coletar recursos, pode se concentrar em uma proficiência à escolha. Limite 3. |
| Peter "Chaminé" / "Ashcan" Pete · `346bd1` | `705000` / `1061700` · `C9FE3585` / `C98E9822` | Depois da ação, pode receber um item da vitrine de valor dois ou menos. Influência 1. |
| Violão do Peter / Pete's Guitar · `d4a587` | `705200` / `1067000` · `8491423B` / `4E5AD66E` | Após a ação, um número de investigadores na sua vizinhança igual à sua Influência pode recuperar uma sanidade ou se concentrar. Sem mãos. |
| Violino de Patrice / Patrice's Violin · `f7cd3e` | `706800` / `1068100` · `03216734` / `4021F40F` | Após a ação, escolha uma proficiência. Cada investigador na sua vizinhança pode se concentrar nela. Duas mãos. |

- **Apoio aberto em PT e EN.** Duque `705100` (`b85030`, `35EFCE7C` / `67DEDF4A`), Carregador do Hotel `62307` (`ebe338`, `3E127CA9` / `FA6A8380`, posição 7), Torta de Cereja da Velma `42300` (`ea5923`, `13269AF3` / `D7E3F831`), Docente da Biblioteca `43600` (`6811af`, `EAD45284` / `213C06AD`) e Greve dos Caminhoneiros `589907` (`305b7d`, `24A3E1A2` / `E262A647`, posição 7).
- **Regras.** `private/art/guia-de-referencia.pdf`, §004 (os jogadores escolhem a ordem de efeitos simultâneos), §401.3–401.4, §404.1–404.2, §412.1, §431.5–431.9, §494.4 e §495.1. `private/art/faq.pdf`, p. 2 ("aliado" é um tipo de carta, distinto de investigador). `private/art/segredos-da-ordem.pdf`, p. 5, "Vizinhança Expandida". `private/art/sob-ondas-tenebrosas.pdf`, p. 5, confirma a mesma regra para Recife do Diabo e Insólita Casa Alta. Li os PDFs pelo texto extraído.
- **Paridade.** As quatro habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. As transcrições de `REGRAS_BOT.md` (803, 813, 878 e 890) têm o sentido das frentes. Nenhum dos quatro IDs está em `programas.json`.

### Mistério fora da vizinhança

"Uma peça de mistério é parte da vizinhança à qual está conectada", e um efeito que cite investigadores na vizinhança inclui os que estão no mistério (Segredos da Ordem, p. 5).

| Cenário · mistério · vizinhança | Violino ou Violão, com um no mistério e outro na vizinhança | Mesma vizinhança, sem mistério |
|---|---|---|
| Obrigados a Servir · A Casa da Bruxa · Monte French | **Só o dono é alcançado** | Os dois |
| A Chave e o Portal · A Inominável · Distrito Comercial | **Só o dono** | Os dois |
| Tiranos da Ruína · Recife do Diabo · Costa de Innsmouth | **Só o dono** | Os dois |
| A Lanterna Pálida · Insólita Casa Alta · Porto de Kingsport, segundo o código | **Só o dono** | Os dois |

- **Esperado.** O parceiro recebe o convite nas duas direções. No motor testei os dois itens nas duas direções. No Chrome, o Violino com o dono no mistério e o Violão com o parceiro no mistério, nos quatro cenários.
- **Causa.** `neighbors` (`server/effects.js:117`) compara a etiqueta bruta do espaço e não usa `districtOf` (`server/scenario.js:140`).
- **Segunda causa.** Só Recife do Diabo e Insólita Casa Alta declaram a vizinhança conectada (`server/scenarios-data.js:780` e `847`). Faltam A Casa da Bruxa (`:552`) e A Inominável (`:697`). Nessas duas, usar `districtOf` não bastaria.
- **Ligação a conferir.** O exemplo de Sob Ondas Tenebrosas, p. 5, e `REGRAS_BOT.md:457` ligam Insólita Casa Alta a Kingsport Central, e o código a liga ao Porto de Kingsport. Não conferi o mapa de preparação. O resultado não muda: com o parceiro no Hospital Congregacional, em Kingsport Central, o Violão também não o alcançou (motor).
- **Efeito em anomalias (só no motor).** Com 5 perdições, 2 delas em A Inominável, nenhuma anomalia surgiu no Distrito Comercial. É o exemplo do próprio livreto. O mesmo ocorreu com A Casa da Bruxa. Controles: as 5 nos espaços comuns criaram a anomalia, e em A Lanterna Pálida ela surgiu contando o mistério.
- **Alcance.** Duque não permitiu trocar com quem estava no mistério, nos quatro cenários (motor). Ele usa `sameDistrict` (`server/resources.js:293`), que tem a mesma comparação. Docente da Biblioteca e outras reações usam `group` (`server/reactions.js:8`), igual, vista só no código.

### Violão recupera sanidade de aliado

- **Esperado.** O convidado recupera uma sanidade própria ou se concentra. A carta fala só de investigadores. As Tortas, com o mesmo gatilho, dizem "investigador ou aliado", e a FAQ separa os dois termos.
- **Observado.** Com Duque em 2 horrores, a tela ofereceu "Recuperar 1 sanidade · Duque" e o horror dele caiu para 1 (Web e motor).
- **Causa.** `server/effects.js:154` e `221`. Foi uma escolha registrada na documentação de `56cf9bf` (linha 69 deste arquivo), e `tests/expansion.test.js:446` a exige. Uma correção precisará mudar o teste.

### Carregador do Hotel paga antes da concentração

- **Esperado.** Daniela, sem concentrações, na Costa de Innsmouth com Carregador do Hotel. As duas reações vêm após a mesma ação e a ordem é dos jogadores (§004). Concentrando primeiro, ela termina com $2.
- **Observado.** Terminou com **$1** e uma concentração (Web e motor). Com uma concentração prévia, $2 em vez de $3 (motor). Com o Violino, a mesma perda (motor).
- **Causa.** `server/reactions.js:62` soma o dinheiro logo após a ação, enquanto as quatro reações deste lote ainda esperam resposta. A ordem só pode ser escolhida entre as quatro. As Tortas também ficam sempre depois.

### Coleta fora da ação própria

| Origem do dinheiro ou da ação | Esperado | Observado |
|---|---|---|
| Copiada de Marie (Veludo Esfumaçado) | Dispara para quem copia | Dispara (Web com Daniela, motor com Peter e Patrice) |
| Como Desejar e O Que Puder Ser Feito | Dispara | Dispara (motor com as três cartas de investigador e item, Web com Peter e Violão) |
| Leo de Luca, segunda coleta na rodada | Dispara de novo | Dispara (motor) |
| Projeção Astral | Usa a vizinhança projetada | Usa, e depois o investigador volta (motor, estado montado à mão) |
| Ação copiada dispensada | Nada, sem $1 | Nada |
| Dinheiro de encontro | Nada | Nada: 17 de 120 combinações pagaram e nenhuma disparou (motor). 1 caso no Chrome |
| Dinheiro ajustado na ficha ou coleta do parceiro | Nada | Nada |

- **Atraso.** Marie ofereceu a ação a Daniela atrasada, e ela coletou e reagiu. Pelo §419.2 a ação deveria ser pulada. É a causa dos lotes 58 e 59, sem nova contagem.

### Controles corretos

- **Daniela.** Uma concentração por ação, sem repetir proficiência. No limite, oferece trocar. Pode passar. Volta na rodada seguinte. Coletar duas vezes na rodada é recusado.
- **Pechincha.** Só itens de valor até 2, sem pagar, e a vitrine volta a 5. Não abre sem item elegível. A Greve soma 2 ao valor e a fecha. Quem já passou no teste da Greve naquela rodada volta a ter a oferta.
- **Violão.** Usa a Influência atual, com a concentração. Não repete convidado. Cada um decide por si. Quem tem sanidade cheia só vê concentrações. Com outro dono, usa a Influência dele.
- **Violino.** Uma proficiência para todos, e cada um pode recusar. Quem já a tem é pulado, e quem está no limite pode trocar. Derrotado e parceiro em outra vizinhança ficam de fora.
- **Rua.** Em rua, umbral e rota de viagem não há convite, nem para o dono, porque a vizinhança é a peça de três espaços (§495.1). Testei o Violino nos 310 espaços dos 13 cenários.
- **Combinação.** Com Daniela, Violão e Violino juntos, a ordem é escolhida e as três são resolvidas.

### Cérebro JavaScript e Lua

Os 44 ensaios de despacho deram a mesma saída nas duas linguagens.

- **Violão.** Guarda "vizinhança até a Influência" e a concentração como alternativa, sem citar aliado. Está mais fiel à carta do que o Web.
- **Origem não exigida.** As habilidades são oferecidas também quando o evento indica encontro ou outra ação. Usei campos que o cérebro pode não ler, mas a base não traz pré-requisito de ação. É o mesmo ponto do lote 61.
- **Em rua.** Violão e Violino são oferecidos em rua, sem pré-requisito de vizinhança. O Web não oferece.
- **Controles corretos.** Ator, vitrine com item até 2, mãos no Violino, nenhum limite por rodada e a ficha promocional `991300` de Peter.

### Validação e continuidade

- **Playwright.** 24 casos no Chrome a 1440 × 900, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Na primeira execução, 22 concluíram. As 2 falhas eram do meu roteiro, que não reconhecia a janela de ação extra. Corrigi e repeti as duas: 2 de 2. Sem erro de console. As salas foram preparadas em memória, com cartas, posições, horror, Greve e vitrine postos à mão.
- **Regressão focada.** 20 testes em dois processos simultâneos (11 e 9): 20 passaram, sem falhas nem pulos.
- **Comando.** `node --test --test-name-pattern='([Dd]aniela|[Pp]eter|[Pp]echincha|[Vv]iol|[Pp]atrice|[Cc]oleta|[Vv]itrine|[Gg]reve|[Mm]arie|[Cc]arson|[Cc]oncentra|[Vv]izinhan|[Mm]ist[ée]rio|[Oo]rquestrador|[Pp]aridade)'`, com os mesmos arquivos do lote 60 em cada processo. Um dos testes aprovados exige a recuperação de aliado, e nenhum dos aprovados cobre o mistério.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. Não ensaiei Exposição, que pertence a Bob Jenkins, nem a repetição por Sangue de Bruxa.
- **Duração e arquivos.** Início às 00h37 de 30/12/2026, fim às 00h45. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Reações a Coletar recursos ligadas a uma vizinhança: Docente da Biblioteca `43600`, Doador Estimado `42400`, Diário de Eben Hall `62301` e Acesso ao Santuário Secreto `90400`. Usam o trecho de coleta em `server/reactions.js:56–67`. Pontos a verificar: coleta feita em um mistério conectado, ordem com as demais reações e ação copiada. Dificuldade média.

## 30/12/2026 · Revisão da base e do cérebro · Lote 63 · Docente da Biblioteca, Doador Estimado, Diário de Eben Hall e Acesso ao Santuário Secreto

**Resultado.** O Diário de Eben Hall nunca oferece o teste ao coletar em Kingsport. A base exige uma vizinhança chamada "Kingsport", que não existe no mapa. Acesso ao Santuário Secreto não funciona para quem coleta em A Casa da Bruxa, que faz parte de Monte French. Doador Estimado sempre vem depois do Violão do Peter, e essa ordem fixa pode custar um convidado. Docente da Biblioteca segue o texto em todos os casos testados.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores. O CardID é o mesmo nos dois idiomas. O Diário está na posição 1 de uma folha 10 × 7, e as outras são imagens avulsas.

| Carta · GUID | CardID · imagens PT / EN | Leitura |
|---|---|---|
| Docente da Biblioteca / Library Docent · `6811af` | `43600` · `EAD45284` / `213C06AD` | Após coletar na vizinhança da Universidade do Miskatonic, cada investigador na sua vizinhança pode se concentrar em Conhecimento. |
| Doador Estimado / Valued Donor · `c26f93` | `42400` · `AB3FF28A` / `F7B78E96` | Após coletar na vizinhança da Zona Sul, pode gastar um espólio para se concentrar em uma proficiência à escolha. |
| Diário de Eben Hall / Eben Hall's Journal · `f501e4` | `62301` · `3E127CA9` / `FA6A8380` | +2 de Conhecimento ao conjurar um feitiço. Após coletar **em Kingsport**, pode testar Conhecimento −1. Se passar, recebe um feitiço. Uma mão. |
| Acesso ao Santuário Secreto / Inner Sanctum Access · `68b378` | `90400` · `BF9A6D34` / `A69B8947` | Após coletar na vizinhança de Monte French, pode remover todas as perdições de qualquer espaço e colocar a mesma quantidade em qualquer outro espaço. |

- **Apoio aberto em PT e EN.** Violão do Peter `705200` (`d4a587`, `8491423B` / `4E5AD66E`).
- **Regras.** `private/art/guia-de-referencia.pdf`, §004 (a ordem de efeitos simultâneos é dos jogadores), §453.5, §484.3 e §495.1. `private/art/sob-ondas-tenebrosas.pdf`, p. 4: uma cidade citada pelo nome inclui as vizinhanças com esse nome no título e cada rua e mistério conectado a elas, e as rotas de viagem valem como ruas. `private/art/segredos-da-ordem.pdf`, p. 5: o mistério é parte da vizinhança à qual está conectado. Li os PDFs pelo texto extraído.
- **Paridade.** As cinco habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. As transcrições de `REGRAS_BOT.md` (1100, 1112, 1127 e 1151) têm o sentido das frentes. Nenhum dos quatro IDs está em `programas.json`.

### Diário de Eben Hall · nunca oferecido

| Coleta feita em | Esperado | Observado |
|---|---|---|
| Kingsport Central: Colégio Hall (A Lanterna Pálida) e Hospital Congregacional (Filhos de Ithaqua) | Oferta do teste | **Nada** (Web e motor) |
| Porto de Kingsport: Lar de São Erasmo | Oferta | **Nada** (Web e motor) |
| Mistério: Insólita Casa Alta | Oferta | **Nada** (Web e motor) |
| Rua conectada: Rua Arborizada 1 | Oferta | **Nada** (Web e motor) |
| Rotas de viagem de Kingsport | Oferta | **Nada** (motor) |
| Rodada seguinte, em Colégio Hall | Oferta | **Nada** (Web) |

- **Alcance.** No motor, coletei em todos os espaços de Kingsport de A Lanterna Pálida, Filhos de Ithaqua e Sonhos de R'lyeh, este com os códices #118 e #120. São 31 combinações de espaço e mapa, e nenhuma ofereceu.
- **Causa.** `tools/habilidades_especiais.py:239` grava `vizinhanca: 'Kingsport'`. O Web envia o nome da peça, "Porto de Kingsport" ou "Kingsport Central" (`server/reactions.js:58`), e a comparação é exata (`server/abilities_engine.js:253`). A regra já existe em `cityOf` (`server/scenario.js:145`), que o trecho não usa. Listar as duas vizinhanças na base não bastaria, porque ruas, rotas e mistério ficariam de fora.
- **Depois da oferta.** Coloquei à mão o passo de resposta na fila do motor. O teste abriu com Conhecimento −1, passar entregou a primeira carta do baralho de feitiços e falhar não deu nada. O defeito encontrado está só no gatilho.
- **Controle correto.** O +2 vale ao lançar Encontrar Portal, Processo Alquímico e Viagem Astral. Com Palavras de Cura, de duas mãos, não soma, porque o Diário ocupa a terceira (motor).

### Santuário Secreto · coleta em A Casa da Bruxa

- **Esperado.** Em Obrigados a Servir, A Casa da Bruxa é parte de Monte French. Quem coleta ali recebe a oferta.
- **Observado.** **Nenhuma oferta**, com duas perdições em Cemitério (Web e motor). Nos três espaços da peça de Monte French ela aparece, nos três cenários que a têm.
- **Causa.** É a do lote 62, em mais uma carta: `server/reactions.js:58` usa a etiqueta bruta do espaço, e A Casa da Bruxa não declara a vizinhança conectada (`server/scenarios-data.js:552`).
- **Consequência nova da mesma causa.** Mover três perdições para A Casa da Bruxa criou a anomalia **no próprio mistério**, e não em Monte French (Web e motor).

### Doador Estimado e Violão do Peter · ordem fixa

- **Esperado.** As duas reações vêm após a mesma ação, e a ordem é dos jogadores (§004). Peter tem Influência 1, um espólio e está na Zona Sul com um parceiro. Usando Doador primeiro para se concentrar em Influência, o Violão passa a alcançar **dois** investigadores.
- **Observado.** O Violão abriu primeiro com **0/1 escolhidos**. Doador só apareceu depois que ele terminou, e a Influência ganha já não serviu (Web e motor). Controle: com Influência concentrada antes da coleta, o Violão abriu com 0/2.
- **Causa.** Os efeitos de `emit(..., 'collect')` (`server/engine.js:765`) são resolvidos antes da fila de `server/reactions.js:112`. É a mesma separação do Carregador do Hotel no lote 62, com outra perda.
- **Sem perda encontrada.** Torta de Maçã vem sempre antes de Doador, e o Violão antes de Docente. A ordem também é fixa, mas não achei diferença de resultado nesses pares.

### Mistério e vizinhança, por carta

Fiz 1.560 coletas no motor: as quatro cartas em cada espaço dos 13 cenários, mais R'lyeh com #118 e #120 e A Chave e o Portal com o Mundo Subterrâneo.

| Carta | Espaços em que deveria reagir | Resultado |
|---|---|---|
| Docente | Os três da Universidade | Correto em todos os cenários que a têm |
| Doador | Os três da Zona Sul | Correto em todos os cenários que a têm |
| Santuário | Os três de Monte French e A Casa da Bruxa | Falha só no mistério |
| Diário | Kingsport, com ruas, rotas e mistério | Falha em todos |

- **Docente e Doador no mistério.** Nenhum cenário liga um mistério à Universidade ou à Zona Sul. A falha de `group` citada no lote 62 não chega a afetar o Docente nos mapas atuais.

### Controles corretos

- **Docente.** Cada um decide por si, e o parceiro pode aceitar mesmo se o dono passar. Quem já tem Conhecimento é pulado, e quem está no limite pode trocar. Derrotado e parceiro em outra vizinhança ficam de fora. Não reage à coleta do parceiro nem a dinheiro ajustado na ficha. Volta na rodada seguinte. Reage à ação copiada (Marie e Como Desejar), à segunda coleta com Leo de Luca e à vizinhança projetada na Projeção Astral.
- **Doador.** Gasta um só espólio, mesmo com dois. Sem espólio não abre. Passar não gasta. No limite, oferece trocar. Não reage ao parceiro e volta na rodada seguinte.
- **Santuário.** Escolhe origem e destino, move todas as perdições e pode ser recusado nas duas etapas. Os destinos cobrem todos os outros espaços do mapa nos três cenários. Em rua, cada perdição vai para um espaço adjacente à escolha (§484.3). Anomalia de origem é retirada, a de destino envia as fichas ao cenário, e em O Lamento dos Mortos a quarta perdição causou surto. Sem perdição não abre. Não reage ao parceiro, volta na rodada seguinte e aceita a ação copiada.
- **Mesma rodada.** Repetir a ação de Coletar é recusado.

### Cérebro JavaScript e Lua

Os 49 ensaios de despacho deram a mesma saída nas duas linguagens.

- **Diário.** Só é oferecido se o evento disser exatamente "Kingsport". "Kingsport Central", "Porto de Kingsport" e "Insólita Casa Alta" são recusados.
- **Santuário.** "A Casa da Bruxa" é recusada.
- **Origem não exigida.** As quatro são oferecidas também quando o evento indica encontro. Usei campos que o cérebro pode não ler, e a base não traz pré-requisito de ação. É o mesmo ponto dos lotes 61 e 62.
- **Controles corretos.** Ator, espólio no Doador e perdição no mapa no Santuário.

### Validação e continuidade

- **Playwright.** 24 casos no Chrome a 1440 × 900, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo: 24 concluídos na primeira execução, sem erro de console. As salas foram preparadas em memória, com cartas, posições, espólios e perdições postos à mão.
- **Regressão focada.** 22 testes em dois processos simultâneos (10 e 12): 22 passaram, sem falhas nem pulos.
- **Comando.** `node --test --test-name-pattern='([Dd]ocente|[Dd]oador|[Ee]ben|[Ss]antu[áa]rio|[Tt]alentos regionais|[Vv]iol|[Cc]oleta|[Cc]oncentra|[Vv]izinhan|[Mm]ist[ée]rio|[Kk]ingsport|[Pp]erdi[çc]|[Aa]nomalia|[Oo]rquestrador|[Pp]aridade)'`, com os mesmos arquivos do lote 60 em cada processo e `tests/library-web.test.js` no primeiro. O único teste que cita Docente, Santuário e Diário (`tests/library-web.test.js:609`) só confere que não reagem fora da vizinhança, então a aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. No Chrome não ensaiei as rotas de viagem, o +2 do Diário, a ação copiada nem a Projeção Astral. Não ensaiei a troca dessas cartas entre investigadores.
- **Duração e arquivos.** Início às 00h45 de 30/12/2026, fim às 00h50. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Fim de turno, fim da fase dos monstros e desengajamento: Reforço Armado `44900`, David Renfield `90000`, Guerra de Desgaste `710700` e Canivete `709900`. Usam `server/reactions.js:89–101` e `:226–261`. Pontos a verificar: ordem entre reações de fim de turno, dano direto que derrota o dono, monstro épico em Reforço Armado e desengajar por derrota ou por efeito em Canivete. Dificuldade média.

## 30/12/2026 · Revisão da base e do cérebro · Lote 64 · Reforço Armado, David Renfield, Guerra de Desgaste e Canivete

**Resultado.** Reforço Armado aceita alvos que não pode afetar: cobra $1 por monstro Enorme ou Encoberto preparado sem efeito nenhum, deixa exausto um épico e solta o investigador de um Implacável. Passar a vez no meio do turno conta como fim de turno, e com isso Guerra de Desgaste pode ser usada duas vezes no mesmo turno. Canivete não é oferecido ao evadir um Enorme nem quando o desengajamento vem junto com movimento. O dano dele num Implacável faz o monstro engajar de novo na hora. Valores, custos e limites das quatro cartas estão corretos nos demais casos testados.

### Evidências originais e dados

Abri as frentes PT e EN pelo GUID, nos mesmos saves dos lotes anteriores. As quatro são imagens avulsas.

| Carta · GUID | CardID PT / EN · imagens PT / EN | Leitura |
|---|---|---|
| Reforço Armado / Armed Backup · `3b6e4e` | `44900` / `44900` · `FD245E2E` / `FCD244F6` | Uma vez por rodada, no fim da fase dos monstros, pode gastar $1 para deixar exausto um monstro **não épico** no seu espaço. |
| David Renfield · `e8a4a9` | `90000` / `90000` · `6A8D051D` / `83044FD6` | Aliado, Vida 1, Sanidade 3. No fim do seu turno, pode colocar 1 perdição no seu espaço para ele recuperar 2 horrores. |
| Guerra de Desgaste / War of Attrition · `5282ed` | `710700` / `1071100` · `403017BE` / `80852723` | No final do seu turno, pode sofrer qualquer quantidade de dano direto para causar essa quantidade menos 1 a cada monstro engajado com você. Não pode sofrer assim mais que a sua Vida. |
| Canivete / Switchblade · `f136ce` | `709900` / `1070500` · `5A15EAA5` / `3CBF2F11` | Uma mão. Quando desengajar de um monstro, pode causar 1 dano a ele. |

- **Apoio aberto.** O Relógio Vermelho `90900` (`a2f57a`), Caçador Frenético `950900` (`32682d`, EN `51108`), Carniceiro Mergulhante `951500` (`2be4ac`, EN `51114`), Serviçal de Yog-Sothoth épico `590922` (`10cd9c`, EN `567222`), Tumulto Violento `23500` (`183f34`) e Motivado `103200` (`2ef435`). A imagem EN de Tumulto Violento não está no cache local.
- **Só pela transcrição.** Serviçal do Abismo `954100`, Espectro Dominador `92300`, Espectro da Confusão `92200`, Em Fuga `709700` e Cobrando Favores.
- **Regras.** `private/art/guia-de-referencia.pdf`, §004 (ordem simultânea é dos jogadores), §201 a §204, §418.5e–f (épicos), §434.8 (dano direto), §436, §444.5–444.11, §446.2–446.5 (Enorme) e §484.3. `private/art/segredos-da-ordem.pdf`, p. 6: Encoberto preparado não pode ser exaurido. `private/art/sob-ondas-tenebrosas.pdf`: Implacável não pode ser exaurido e só volta a engajar depois da ação adicional, se o investigador ficar. A busca no texto do FAQ não trouxe nada sobre estas cartas.
- **Paridade.** As quatro habilidades são idênticas em `habilidades.json` e em `arkham.sqlite`, aberto somente para leitura. `REGRAS_BOT.md` (914, 920, 1125 e 1147) confere com as frentes. Nenhum dos quatro IDs está em `programas.json`.

### Reforço Armado · alvos que não pode afetar

| Alvo no espaço | Esperado | Observado |
|---|---|---|
| Épico (Serviçal de Yog-Sothoth) | Não oferecer | **Oferecido.** Pagou $1, ficou exausto e desengajou (Web e motor) |
| Enorme (Tumulto Violento) | Não oferecer | **Oferecido.** Pagou $1 e nada mudou (Web e motor) |
| Implacável (Caçador Frenético) | Não oferecer | **Oferecido.** Pagou $1. Não ficou exausto, mas **desengajou** e deixou de bloquear o encontro (Web e motor) |
| Encoberto preparado (`92200`, `92300`) | Não oferecer | **Oferecido.** Pagou $1 e nada mudou (`92300` no Web, os dois no motor) |

**Causa.** `server/reactions.js:256–257` só exclui exaustos e `locked`. Não testa épico, `canExhaust`, Enorme nem Encoberto. No Implacável, `setState` (`server/monsters.js:295–302`) recusa exaurir, mas ainda desengaja. É a família já registrada em Fogos de Artifício no seletor de encontros.

### Passar a vez conta como fim de turno

| Caso | Esperado | Observado |
|---|---|---|
| David, passar a vez sem encerrar o turno | Só no fim real do turno | **Oferecido ao passar** (Web) e outra vez no fim real (motor) |
| Guerra, passar a vez e depois encerrar | Uma oferta | **Duas no mesmo turno.** Vida 8 → 6 → 4, com 1 e depois 2 de dano no monstro (Web e motor) |
| Guerra, aceitar um "Pedir a vez" | Nenhuma oferta | **Oferecida** (motor) |
| Espectro Dominador `92300` | Uma perdição por turno | **Duas** (motor) |

**Causa.** `server/reactions.js:98–101` deduz o fim do turno pela troca de `g.turn`. `yieldTurn` e `answerTurnRequest` (`server/engine.js:684–710`) também trocam `g.turn`, sem marcar o turno como concluído.

### Guerra de Desgaste · ordem fixa

- **Com Motivado.** As duas são do fim do turno, então a ordem é dos jogadores (§004). Esperado: poder usar Guerra primeiro, derrotar o monstro e então mover com a ação extra. Observado: Guerra só abre depois que a vez passou, e Motivado já não está disponível (Web e motor). A ordem inversa funciona.
- **Com o começo do turno do parceiro.** O teste de Cobrando Favores do próximo jogador abre antes de Guerra. Não encontrei diferença de resultado.
- **Causa.** `startTurn` (`server/engine.js:283–303`) roda antes das reações, e Motivado só existe no próprio turno (`server/windows.js:220–221`). É a mesma origem da ordem fixa dos lotes 62 e 63.

### Canivete · desengajamentos perdidos e Implacável

| Caso | Esperado | Observado |
|---|---|---|
| Evadir Tumulto Violento (Enorme) | Oferta | **Nada** (Web e motor). Também nada com O Relógio Vermelho (motor) |
| O Relógio Vermelho, desengajar e mover | Oferta | **Nada** (Web e motor) |
| Serviçal do Abismo arrasta o investigador e outro monstro engajado fica para trás | Oferta contra o que ficou | **Nada** (Web e motor) |
| Carniceiro Mergulhante, mesma situação | Oferta | **Nada** (motor) |
| Evadir Caçador Frenético (Implacável) e usar o Canivete | 1 dano e a ação adicional livre | O dano **engaja de novo na hora** (Web e motor). O movimento é recusado (motor). Ao passar o Canivete, mover funciona |

**Causas.** `server/reactions.js:89–93` só compara monstros do espaço final do investigador e usa `engaged`, sempre vazio nos Enormes (`server/monsters.js:122–124`). A parte do Enorme é a do Crucifixo, lote 52. `server/abilities.js:118` engaja outra vez qualquer monstro preparado que sofra dano.

### Dúvidas de regra

- **Parceiro ataca o monstro engajado com o dono.** O §444.11 diz que o monstro deixa de estar engajado. O Web oferece o Canivete depois do ataque. Não está claro se isso é "desengajar".
- **Fim do turno em Encontros e Mito.** O §203.2 e o §204.2 também falam em turnos. O Web só dispara David e Guerra na fase de ação, e o cérebro não distingue a fase.
- **Mãos do Canivete.** O cérebro o recusa com as duas mãos ocupadas, e o Web não confere. É a mesma dúvida de mãos dos lotes 52 e 61.

### Controles corretos

- **Reforço Armado.** Não épico engajado ou preparado fica exausto por $1. O monstro engajado com o parceiro no mesmo espaço pode ser escolhido. Sem dinheiro, com alvo já exausto ou em outro espaço, não abre. Passar não cobra. Volta na rodada seguinte e aciona o Canivete.
- **David Renfield.** Recupera 2 ou o que houver. Sem horror não abre. Em rua, pede espaço adjacente. A terceira perdição criou anomalia. O fim do turno do parceiro não aciona.
- **Guerra de Desgaste.** Causa X − 1 a cada engajado, com dois monstros, com Enorme e com épico. Usar toda a Vida derrota o dono depois de causar o dano. Não abre com Vida 1, sem engajamento ou com monstro do parceiro. A opção de sofrer 1, que não causa nada, não é listada, sem efeito prático.
- **Canivete.** Evadir um ou dois monstros (uma oferta por monstro), épico e Em Fuga. Evasão falha, evasão do parceiro e derrota por ataque não acionam.

### Cérebro JavaScript e Lua

Os 28 ensaios de despacho deram a mesma saída nas duas linguagens.

- **David e Guerra.** A base não exige o ator. São oferecidos também no fim do turno do parceiro. Pela leitura da base, as 12 habilidades de `inicio_turno` têm a mesma lacuna.
- **Reforço Armado.** Recusa corretamente quando só há épico. Não distingue Enorme, Implacável nem Encoberto.
- **Controles corretos.** Dinheiro, limite por rodada e por turno, horror em David, engajamento e Vida mínima em Guerra, ator no Canivete.

### Validação e continuidade

- **Playwright.** 24 casos no Chrome a 1440 × 900, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário exclusivo. Na primeira execução, 7 concluíram e 17 falharam por erro do meu roteiro, que abria o painel de ações sobre o botão de encerrar. Corrigi o roteiro e repeti os 17: 17 concluídos. Sem erro de console. As salas foram preparadas em memória, com cartas, posições e monstros postos à mão.
- **Regressão focada.** 25 testes em dois processos simultâneos (14 e 11): 25 passaram, sem falhas nem pulos.
- **Comando.** `node --test --test-name-pattern='([Dd]esengaj|[Dd]esgaste|[Cc]anivete|[Rr]enfield|[Rr]efor[çc]o Armado|[Ee]vadir|[Ee]norme|[Ii]mplac[áa]vel|[Ee]ncoberto|exaust|[Pp]assar a vez|[Ff]im d[oe] turno|[Mm]otivado|[Rr]el[óo]gio|[Tt]ommy|[Aa]nomalia|[Oo]rquestrador|[Pp]aridade)'`. Processo 1: `automacao-encontros-pendentes`, `cenarios-ondas`, `efeitos-gatilhos`, `expansion`, `library-web` e `monstros-matriz-regras`. Processo 2: `encounters`, `play`, `resources`, `engine`, `auditoria-investigadores-bens`, `abilities_engine`, `orchestrator`, `manchetes` e `ux-playtest-melhorias` (todos `tests/*.test.js`). Das quatro cartas, só o Canivete é citado, em `tests/auditoria-investigadores-bens.test.js:104`. A aprovação não cobre as divergências deste lote.
- **Limites.** `private/biblioteca/tabletop.lua` em Lua, sem iniciar o Tabletop Simulator. Sem suíte completa. No Chrome não ensaiei o Carniceiro Mergulhante, o movimento após o Implacável engajar de novo nem as mãos do Canivete. Não ensaiei Projeção Astral nem mesas com três ou mais. Suborno `992800` ficou fora, por ser de Bob Jenkins.
- **Duração e arquivos.** Início às 00h51 de 30/12/2026, fim às 01h00. Somente este acréscimo em `PROGRESS.md`. Nenhuma correção no Web, no cérebro, nos dados, nos testes ou no mod.
- **Próximo lote sugerido.** Começo do turno e exaustão fora do combate: Em Fuga `709700`, Corvo Amigável `44400`, Clarividência `37100` e Molly Maxwell `711700`. Pontos a verificar: Enorme, Implacável e Encoberto como alvo, monstro na vizinhança que é mistério, não engajar até o fim da rodada em Em Fuga e começo do turno quando a vez é passada. Usam `server/windows.js:152` e `server/engine.js:283–303`. Dificuldade média.

## Primeira rodada de correções da auditoria (30/12/2026)

Autorizada por Yuri em 30/12/2026: as quatro cartas já decididas na seção 3 do guia e os itens 1 a 4 do agrupamento por causa. Web e base. Sem commit e sem publicação. Nada mudou no mod do TTS.

### O que mudou

| Causa | Antes | Agora | Onde |
|---|---|---|---|
| Tsathoggua #60 (decisão de Yuri, 27/12/2026) | 2 horrores para evitar o atraso | 1 horror | `server/monsters.js:72`, `server/decisions.js:507,511`, `tools/codice_spec.py` |
| Pensão da Ma `53000` pos. 2 (decisão de Yuri) | recuperava 2 de sanidade; na base, Maculado era obrigatório | 2 de vida, com Maculado opcional nas duas | `server/programs.js:145`, `tools/encontros_overrides.py` |
| Clube do Tique-Taque `60600` pos. 2 (decisão de Yuri) | ensopado recuperava 2 de sanidade | 2 de vida; os $1 continuam com sanidade | `server/programs.js:149`, `tools/encontros_overrides.py` |
| Irmãos Grimm `565017` (decisão de Yuri) | só investigador | investigador ou aliado no espaço | `server/abilities.js:69,72`, `server/resources.js:125`, `client/effects.js:46`, `tools/habilidades_mercado.py` |
| Passar a vez | contava como fim do turno (David Renfield, Guerra de Desgaste, Espectro Dominador) | só o encerramento real conta | `server/reactions.js:99` |
| Reforço Armado `44900` | oferecia épico, Enorme, Implacável e Encoberto preparado | só não épico que possa ficar exausto | `server/reactions.js:257`, `server/monsters.js:124` |
| Fogos de artifício `36600` | listava Enorme, Implacável e Encoberto preparado | só quem possa ficar exausto | `server/encounters.js:185` |
| Turan Gharabaghi `51300` | nunca oferecido, por falta da perdição do espaço no estado | oferecido ao analisar com perdição no espaço | `server/windows.js:33` |
| Diário de Eben Hall `62301` | nunca oferecido: comparava a vizinhança com a cidade | novo pré-requisito `cidade`, em toda Kingsport | `server/reactions.js:59`, `server/windows.js:33`, `server/abilities_engine.js`, `tools/habilidades.lua`, `tools/habilidades_schema.py`, `tools/habilidades_especiais.py` |
| Senso de Moda Impecável `701900` | Fundo Fiduciário dava $3 | $5 com a carta | `server/abilities.js:669`, `server/resources.js:89` |
| Coragem de Veterano `711900` | só os +1 | também −1 em Influência e Observação, e uma rerrolagem adicional por teste | `server/effects.js:33`, `server/resources.js:53`, `server/abilities.js:195,419`, `client/effects.js:48` |
| Determinação Imprudente `711500` | sumia com sucessos somados fora dos dados | conta os dados que falharam | `server/abilities.js:193` |
| Exército de Um Homem Só `710500` | contra-ataque sempre com Força | proficiência de ataque do monstro. O Cruzado usa o mesmo passo sem informar a proficiência e segue com Força: ficou fora | `server/reactions.js:265`, `server/decisions.js:194` |
| Kate `708800` | concentrava pelas pistas colocadas | concentra pelo resultado do teste. Descobertas Replicáveis continua contando pistas | `server/effects.js:109,144,269`, `server/actions.js:138,146,151` |
| Violão do Peter `705200` | recuperava aliados | só investigadores | `server/effects.js:154–158` |
| Arma Enfeitiçada `708300` | dava para passar após o sucesso; rerrolava com outra arma; ficava em jogo sem a arma | associação obrigatória, exige a arma no ataque, e é descartada junto com a arma | `server/reactions.js:276,279`, `server/abilities.js:196,373`, `server/resources.js:239,244`, `server/engine.js:1016` |

### Base

- A recompilação completa (`tools/compilar.py`) já falhava antes: cinco revisões de `revisoes.json` não existem mais em `origens.json`, desde as 29 cartas aplicadas à mão em 25/12/2026. Além disso, os geradores de habilidades desfariam as correções manuais de `51500`, `713100`, `993200` e `993300`, que só existem no JSON. **Não regenerar a base inteira sem levar essas correções para as fontes.**
- Corrigi as fontes, rodei os geradores em uma cópia isolada e levei para a base só as entradas de `53000`, `60600`, `565017`, `62301` e #60: `codice.json`, `encontros.json`, `habilidades.json`, `orquestrador.json`, `biblioteca.json`, `dados.js`, `tabletop.lua` e `arkham.sqlite`. A comparação não mostrou outra carta alterada. No SQLite, `integrity_check` deu `ok`.
- `REGRAS_BOT.md`: linhas 360, 1821 e 1920, com os registros derivados em `knowledge`. As transcrições continuam literais.

### Testes

- Novo `tests/correcoes-auditoria.test.js`, com 18 testes. Antes das correções, os 18 falhavam. Cada causa tem um controle.
- Dois vetores novos em `tools/abilities_vectors.json`, para o Diário em Kingsport e fora dela, em JavaScript e Lua.
- Única expectativa existente alterada: Violão, em `tests/expansion.test.js`. O teste exigia recuperar Duque e agora exige que o aliado não seja oferecido.
- Suíte completa: antes, 285 testes, 284 aprovados e 1 falha (Filhos de Ithaqua · Wendigo no setup, intermitente já conhecida). Depois, 303 testes. Duas rodadas finais seguidas com 303 aprovados. A rodada anterior a elas teve duas falhas intermitentes, em Bloco C.2 (`playtest-extensivo-6p`) e Charlie Kane · Força-Tarefa. As duas já existiam: Bloco C.2 falhou 13 vezes em 80 agora e 18 em 80 na cópia de antes; Charlie Kane, 2 em 25 nas duas. São sorteios que o teste não controla.
- Python: `test_biblioteca` com 39 testes aprovados antes e depois; com `test_cobertura_total`, 43 aprovados.
- Chrome: 23 casos, sem falha e sem erro de console, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário. A perda da arma encantada e o contra-ataque do Exército ficaram só nos testes do motor.

### Fora desta rodada

- Itens 5 a 13, inclusive `971500` (Visões da Lua), que está na seção 3 do guia, mas não entre as quatro cartas.
- Turan quando a análise vem de outros caminhos que não avisam o sucesso (item 5) e o Santuário (item 6).
- Kate ao analisar sem pista: depende de regra em aberto. Arma Enfeitiçada quando quem lançou o feitiço é derrotado: era só provável.
- Pensão da Ma sem pista na vizinhança: o encontro vai para a resolução manual antes da recuperação. Já era assim e aparece em outros encontros com pista.
- **Dúvida para Yuri.** Coragem de Veterano: a rerrolagem adicional pode ser do dado que acabou de ser rerrolado? Hoje pode ser qualquer dado.

Cópia de antes: `C:/Users/levya/Documents/Backup-Arkham-Experimental-2026-12-30-0128`. Início às 01h28 de 30/12/2026, fim às 01h51.

## Segunda rodada de correções da auditoria (30/12/2026)

Yuri pediu "pode corrigir os itens". Escopo: itens 5, 6 e 7 da seção 4 do guia. Sem commit.

Decisões de Yuri aplicadas: Coragem de Veterano pode rerrolar qualquer dado (já era assim, nada mudou). Em #64, trocar a pista por rota é opcional, como no inglês, em todos os caminhos que analisam.

### Item 5 · pistas analisadas ou recebidas fora do caminho comum

Agora há um caminho único em `server/abilities.js`: `gainClue` (receber), `analyse` (analisar), `sheetClue` (pista que vai para a ficha) e `cleanse` (perdição removida por efeito).

- Analisar, Nas Estrelas, O Rei de Amarelo, Estátua Grotesca, Tetsuo Mori, Câmera, Sonhos Agourentos, Intuição de Caçador e Biblioteca Orne passam por `analyse`. Com #64, o jogador escolhe entre a rota e a ficha, pista a pista. #109 continua obrigatória: cada pista vira 4 de dano no Cthulhu.
- Madrugar, Cavar Fundo, Princípio Esotérico e os demais ganhos passam por `gainClue`, então as cartas que reagem a receber pista são avisadas, uma chance por pista.
- Contrato e encontros que removem perdição avisam Nas Estrelas.
- Em #64 sem vizinhança elegível, a pista vai para a ficha. Antes ela se perdia.

### Item 6 · vizinhanças

- `sameNeighborhood` e `parentNb` (`server/scenario.js`) tratam o mistério como parte da vizinhança conectada (Segredos da Ordem, p. 5). Usam a regra: Violão, Violino, Duque, Santuário Secreto, Inuksuk, manchetes, grupos de reação e dano por vizinhança. Rotas de viagem não formam vizinhança.
- A Casa da Bruxa pertence a Monte French, A Inominável ao Distrito Comercial.
- **Insólita Casa Alta pertence a Kingsport Central**, pelo exemplo explícito de Sob Ondas Tenebrosas, p. 5, embora no mapa da Web a peça encoste no Porto de Kingsport.
- A pista do baralho de eventos continua presa ao espaço exato do mistério (`server/engine.js`, `gain`).

### Item 7 · bônus de arma

- O bônus preso à proficiência só entra quando o teste usa a proficiência impressa. O efeito sem essa condição vale em qualquer ataque: rerrolagem e +1 das Gêmeas .45 e da Derringer, 6 duplo da Espingarda.
- A mesma regra vale para proficiência trocada (Dexter RE com Lupa, Escritura do Oculto, Bico como Repórter e Casaco de Couro) e para Tempestade de Espíritos e Névoas de R'lyeh, que contam como atacar e evadir.
- Faca de Chefe de Cozinha: +1 em rerrolagem de qualquer teste, se o jogador a escolher. Só entra sozinha em ataque.
- Uma arma que não altera o teste não ocupa as mãos sozinha.
- Perda de Vigor e A Fera Interior (quando falha) atacavam sempre com Força. Agora usam a proficiência pedida pelo monstro.

### Base

Só a carta 64, sem regenerar: `tools/codice_spec.py`, `REGRAS_BOT.md` (quatro trechos), `codice.json`, `orquestrador.json`, `biblioteca.json`, `dados.js`, `tabletop.lua` e `arkham.sqlite` (`integrity_check` `ok`). As transcrições continuam literais.

### Testes

- Novo `tests/correcoes-pistas-vizinhanca-armas.test.js`, com 30 testes. Na versão anterior, os 30 falham.
- Expectativas alteradas: `cenarios-ondas.test.js` responde à pergunta nova de #64 (decisão de Yuri); `playtest-extensivo-6p.test.js` espera a anomalia da Insólita Casa Alta em Kingsport Central, e não no Porto (exemplo do livreto).
- Suíte completa: 333 testes, 331 aprovados, 2 falhas: O Lamento dos Mortos (`cenarios-segredos`) e Bloco C.2 (`playtest-extensivo-6p`). São intermitentes e já existiam. Em 150 repetições, Lamento falhou 25 vezes agora e 20 na versão anterior; Bloco C.2, 34 agora e 38 antes, sempre com o mesmo erro.
- Python: 43 aprovados. Os specs de Playwright do projeto não foram rodados.
- Chrome: 15 casos, sem erro de console, com `HOST=127.0.0.1`, `PORT=0` e SQLite temporário. Em Espingarda contra Assombro Cacofônico, só o plano do ataque foi conferido, porque a reação do monstro abre antes dos dados.

### Em aberto

- Sem decisão e sem mudança: Descobertas Replicáveis quando #64 ou #109 desviam a pista; analisar sem pista (Kate, Madrugar); mãos da Câmera.
- #109 antes de o Cthulhu entrar: a pista ainda vai para a ficha. Empate de vizinhança em #64: o motor escolhe, e a regra manda o grupo escolher.
- Nas Estrelas não é oferecida em #46 nem em #88. Estouro de portal na vizinhança expandida (três espaços distintos) e "sempre pode testar Força" do Martelo Ciclópico não estão implementados.
- Itens 8 a 13 não foram tocados.

Cópia de antes: `C:/Users/levya/Documents/Backup-Arkham-Experimental-2026-12-30-0158`. Início às 01h58 de 30/12/2026, fim às 02h16.

## Etapa 1 · cópia no Git e testes estáveis (30/12/2026)

- 30/12/2026, branch `estado-atual-2026-12-26`: enviada com a `master` ao repositório privado `Levyark/arkham-horror-3rd-edition` (nome escolhido por Yuri), até o commit `703ddd4`.
- Ficam só neste computador: imagens das cartas, modelos 3D (`private/art`), caches de leitura, `rooms.sqlite`, capturas, vídeos e gravações das auditorias visuais, `Sound-Qbo3pU`, `Espiritos-5664286` e `arkham_cerebro_completo.zip`. As exceções estão no `.gitignore`.

| Teste | Falhas antes | Causa | Ajuste |
|---|---|---|---|
| Charlie Kane | 10/150 | **Erro do jogo.** Delilah O'Rourke (36900) traz impresso "Aliada - Assassina do Sindicato". O Web comparava com "Aliado" e não a contava. | `printedType` em `server/library.js` e um teste novo com a carta fixada. |
| Filhos de Ithaqua | 11/150 | O Wendigo aparecia no espaço inicial e engajava. A ação de #92 é proibida nesse caso (Guia 401.5). | O teste fixa os dois casos: engajado é recusado, desengajado resolve. |
| Bloco C.2 | 24/150 | Dois cultistas de #6 empatavam entre investigadores e pediam escolha. | O teste responde à escolha. |
| O Lamento dos Mortos | 22/150, mais 11/150 escondidas pela primeira | O Gug volta a engajar após a ação extra (Guia 446.5) e, em #138, causa dano a quem está no espaço dele. | O teste evade antes de cada revelação e responde à distribuição do dano. |

Depois do ajuste, cada um dos quatro e o teste novo passaram 150 vezes seguidas, no mínimo. Suíte: 334 testes, 334 passaram.

**Pendente para a etapa 2.** O cérebro tem o mesmo erro de contagem da Delilah em `server/abilities_engine.js:108` e em `tools/habilidades.lua`. O módulo Lua compilado depende do gerador, então os dois lados devem mudar juntos.

## Etapa 2 · gerador da base consertado (30/12/2026)

A base em uso **não foi trocada**. A nova está em `private/base-nova` e espera a decisão de Yuri.

**Comando único.** `python tools/gerar_base.py` gera duas vezes em pasta separada, exige resultados iguais byte a byte e compara com a base em uso. `--trocar` instala e guarda a anterior em `private/base-anterior-DATA`. `--restaurar PASTA` volta; ensaiado na cópia, devolveu os mesmos bytes.

| O que quebrava | Causa | Conserto |
|---|---|---|
| Compilação parava | 5 revisões presas a imagens antigas | Reassociadas às imagens atuais, conferidas uma a uma. |
| 32 imagens sem leitura | Entraram à mão em `origens.json` | Leituras feitas pelo fluxo do projeto. |
| Inventário voltaria às imagens antigas | O save de origem (1.1) ainda as traz | `private/biblioteca/trocas_imagem.json`: 36 trocas com o SHA-256 da imagem. |
| Verso da Wendy RE (712800) | Regra a igualava à Wendy original e gravava um aviso falso | Regra e aviso retirados. |
| Cobrando Favores (706200) perderia a marca de errata | A marca dependia do nome da imagem | Passa a ser gravada por imagem. |
| Correções só no arquivo gerado | 51500, 713100, 993200, 993300, 950400, 991100 e 8 blocos do caderno | Levadas às fontes. |
| `Aliada` (36900) não contava no cérebro | Comparação com "Aliado" | JS e Lua usam o prefixo comum. |

**Comparação.** Nenhuma perda e nenhuma diferença inexplicada. `programas`, `codice`, `encontros`, `manchetes` e `index.html` saem iguais. Lista em `private/base-nova/comparacao.json` e `classificacao.csv`.

- A primeira geração desfazia uma correção de texto no verso do Silas (991100). O teste do jogo acusou, e a correção foi para `revisoes.json`.
- O SQLite em uso guarda o texto antigo de cerca de 25 cartas na tabela de conhecimento, e 29 imagens com a leitura da imagem anterior. A base nova corrige os dois.
- Rex Murphy RE (712400): o campo `money` estava em 3. A imagem e o texto dizem $2.

**Testes.** Base atual: 339 testes do jogo, 338 passam e 1 espera a troca; Python 43/43; Lua aprovado; reserva-sol 235/235. Base nova, na cópia: 339/339 (338 numa rodada e o último teste acrescentado em outra), Python 43/43, Lua aprovado, reserva-sol 235/235. Sem o remendo do Declan, também na cópia: 573/573.

`tests/base-gerada.test.js` acusa arquivo gerado editado à mão e fonte alterada sem nova geração. O teste da base em uso começa a valer com a troca.

**Na troca.** Rodar `--trocar` e aplicar `private/base-nova/declan-na-troca.patch`, que tira o remendo de `server/library.js` e corrige o teste do lote 05.

**Save 1.3 Experimental (Versão 5) contra o 1.1 (Versão 1), só leitura.** Os dois têm 2.476 peças e 1.352 números. Três cartas mudaram de número: Tempo Fragmentado, #5 (590904 → 993500), Wendy RE (712800 → 993600) e Signum Crucis (706400 → 993700). As outras imagens do 1.3 são as da base nova. A #5 foi escaneada de novo: "se não houver marcador no tabuleiro", antes "se não houver mais nenhum marcador no tabuleiro".

**Dependências fora do projeto.** O save 1.1, o cache de imagens do Tabletop Simulator e `Acervo-do-Projeto-Arkham/database/arkham.db`. O manifesto guarda o SHA-256 do save e do acervo.

Cópia de antes: `C:/Users/levya/Documents/Backup-Arkham-Experimental-2026-12-30-0251`.

## Troca da base (30/12/2026)

Aprovada por Yuri. A base em uso é a gerada por `tools/gerar_base.py`, idêntica à que foi comparada na etapa 2.

- **Remendo do Declan retirado** de `server/library.js`. Ele fica exausto quando alguém foge dele, e o teste do lote 05 passou a exigir isso.
- **Testes:** jogo 339/339 (o teste contra edição manual já vale), reserva-sol 235/235, Python 43/43, Lua e igualdade entre JavaScript e Lua aprovados.
- **Chrome** (`HOST=127.0.0.1`, `PORT=0`, SQLite temporário), sem erro de console: partida aberta; fuga de Declan com sucesso o deixa exausto e desengajado; Enciclopédia mostra "durante o próximo teste nesta rodada" e guarda +2 dados.
- **Para desfazer:** `python tools/gerar_base.py --restaurar "private/base-anterior-2026-12-30-031613"` e `git revert` do commit da troca. A pasta fica só neste computador.
