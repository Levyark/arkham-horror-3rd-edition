# Arkham Experimental — continuidade da revisão de regras

Assuma a auditoria em português do Brasil. Execute o próximo lote completo, registre as evidências e encerre com um resumo e a proposta do lote seguinte. A etapa atual é de diagnóstico. Não aplique correções.

## Onde começar

1. Trabalhe na raiz do projeto, onde ficam PROGRESS.md e REGRAS_BOT.md. Confira o estado do Git e preserve todas as alterações anteriores. Não altere AGENTS.md, não publique nada e mantenha Nathaniel Cho e Bob Jenkins fora do escopo.
2. Localize no PROGRESS.md os títulos “Revisão da base e do cérebro”. Na criação deste prompt havia 53 lotes consecutivos. Há outras séries com a mesma numeração. Leia os lotes 52 e 53 e qualquer entrada posterior desta revisão. Consulte os anteriores por ID quando necessário. Se alguém já avançou, retome a primeira pendência real sem duplicar trabalho.
3. O único arquivo permanente a modificar nesta auditoria é PROGRESS.md. Acrescente a nova seção ao fim, preservando o texto existente. Use arquivos temporários isolados para ensaios. Não dependa de variáveis, scripts em memória ou salas da sessão anterior.

## Lote 54 — alteração de resultados e substituição de rerrolagens

Confira as quatro cartas abaixo. Trate os pontos de investigação como hipóteses a verificar.

- **Derringer .41 (565026)** — verifique uma mão, uso em Atacar, quantidade de dados e limite de ativação. Compare Força com Conhecimento, Determinação e Influência. Inclua Profeta da Loja (91900) e um teste fora de ataque.
- **Anotações de Pesquisa (708900)** — identifique quais rerrolagens podem ser substituídas, inclusive as oferecidas por cartas. Compare pista, concentração e outros custos. Verifique se a face original recebe +1 sem novo sorteio e se efeitos posteriores a uma rerrolagem realmente se aplicam. Teste o limite por rodada.
- **Tudo Faz Sentido (704000)** — confira a aplicação a cada dado em Analisar, inclusive após rerrolar. Compare outro teste de Observação. Meça os sucessos finais e as pistas efetivamente analisadas, incluindo condições de bênção e maldição.
- **Conhecimento Obscuro (708500)** — compare zero, uma e várias perdições no espaço, perdição apenas em outro espaço da mesma vizinhança e mais perdições do que dados. Investigue se a escolha exige quantidade exata ou permite menos, como trata dados distintos e quando o uso é consumido.

## Fontes e método

- Abra as imagens originais PT e EN pelos GUIDs dos saves `../Arkham/Release/Release 1.3 Experimental (Versão 5).json` e `../Arkham/EN_Release/EN Fan Update 2.0 (Experimental).json`. Use CardID, CustomDeck, FaceURL e a posição da carta na folha. O cache local fica em `../My Games/Tabletop Simulator/Mods/Images`. Confira os símbolos. Os CardIDs podem mudar entre idiomas. Se faltar uma fonte, documente a lacuna.
- Consulte em `private/art/` o Guia de Referência, especialmente §491, a FAQ p. 2 e Segredos da Ordem p. 6. Distinga texto impresso, esclarecimento oficial, regra personalizada e interpretação incerta.
- Compare REGRAS_BOT.md, `private/biblioteca/arkham.sqlite` aberto somente para leitura (sides e card_abilities.data), biblioteca.json, habilidades.json, programas.json e orquestrador.json. Pesquise IDs exatos. Não regenere a base.
- O lote 53 encontrou em `tools/orquestrador_spec.py` a inclusão de somar_dado com quantidade inteira em bonus_dados. Verifique cada carta separadamente. Compare calcularTeste, compilarHabilidade, despacharEvento e resolverPosTeste em `server/orchestrator.js` com as funções equivalentes do módulo local `private/biblioteca/tabletop.lua` via Lua. Investigue se o resumo perde opções ao inferir faces pelo total de sucessos. Diferencie previsão, oferta de ativação e execução.
- Inspecione os caminhos relevantes em server/abilities.js, server/abilities_engine.js, server/resources.js, server/actions.js e client/effects.js. Use capture e playback de server/random.js para comparar entradas idênticas. Inclua controles negativos e positivos, repetição e mudança de rodada. Não edite o motor para facilitar os ensaios.
- Execute o Web no Playwright com Chrome, porta local dinâmica, HOST=127.0.0.1, PORT=0 e ARKHAM_DB apontando para SQLite temporário exclusivo. Nunca use private/rooms.sqlite. Use Azathoth como cenário de controle e monstros de reserva quando necessário. Confira cliques, opções ausentes, dados, custos, resultado persistido e erros de console. Encerre apenas os processos que criou. Rode os testes de regressão pertinentes com node --test, usando o comando do lote 53 como referência e adaptando filtros e arquivos. Não declare cobertura só porque a suíte passou.

## Entrega

Registre no PROGRESS.md a data, o número do lote, IDs, GUIDs, fontes, páginas, exemplos reproduzíveis, esperado e observado, arquivos e linhas, divergências por camada, controles corretos, incertezas, comandos e contagens reais. Se houver interrupção, deixe um registro parcial com a próxima verificação exata. Confira o acréscimo e execute git diff --check -- PROGRESS.md. Não faça commit de alterações preexistentes.

Responda com as principais descobertas, limitações, link para o registro, próximo lote sugerido e modelo recomendado. Pare após o lote, sem iniciar correções ou o lote seguinte.
