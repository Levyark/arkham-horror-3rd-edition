# Continuidade · 15/12/2026

Este registro é histórico. Para retomar, siga [CONTINUIDADE.md](CONTINUIDADE.md) e confira as entradas mais recentes de [PROGRESS.md](PROGRESS.md).

**Azathoth se Aproxima** funciona como uma mesa local de regras assistidas. A cópia atual está importada e pronta para abrir com [INICIAR_JOGO.cmd](INICIAR_JOGO.cmd). Para a primeira rodada, veja [README.md](README.md). A aplicação roda com Node, SQLite, WebSocket, Three.js e recursos locais. Não há dependência da autenticação do agente anterior.

## Ponto de retomada

Leia primeiro [PROGRESS.md](PROGRESS.md) e [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md). A retomada corrigiu o arrasto durante uma animação. A matriz registra cobertura parcial das 32 fichas e os testes por efeito. O modo assistido cobre 72 trechos de eventos e 120 trechos comuns de vizinhança em Azathoth. Consulte também [REGRAS_BOT.md](REGRAS_BOT.md) e `server/sections.js`. Os estados da escolha e do teste persistem na sala. Apenas o dono vê o resumo de recompensas. Consulte `server/encounters.js`, `tests/encounters.test.js` e `tests/experience.spec.js`.

Os efeitos dos instrumentos de Patrice e Peter usam a fila de efeitos em `server/effects.js`. O limite de convidados depende da Influência atual de Peter. O servidor deixa cada participante responder pela própria ficha. Em `server/abilities.js`, Bonnie Walsh pode mudar a concentração na prévia e habilitar a Voz da Autoridade antes da rolagem. Se o custo do feitiço descartar Bonnie, os efeitos dependentes dela são cancelados. Testes em `tests/expansion.test.js` e `tests/experience.spec.js`. O catálogo privado recebeu a correção de texto de Peter e Skids. Não repetir a importação.

## Diagnóstico da interrupção

O último teste do agente anterior tentou projetar `Cemit?rio`. O mapa devolveu `null` e a leitura de `x` encerrou o processo com código 1. A verificação pós-reinício também usava a posição anterior ao arrasto. A interface procurava a zona `C?dice`, ocultando ações. Os três problemas foram corrigidos.

A ordem dos nomes já era 2 e 3, mas a captura da mesa mostrava a imagem 3 sob a legenda 2 e vice-versa. A conferência das imagens do save vinculou 590901 a #2 Anomalias e 590902 a #3 Déjà Vu. Há teste dos índices de face e migração da última versão de salas sem esquema. Veja [DECISOES-ARQUITETURA.md](DECISOES-ARQUITETURA.md).

## Estado entregue

- Foram preservados o renderizador, a importação, o lobby, a escolha de investigador e bens, até seis assentos, os controles manuais, a mão privada, o chat, os manuais e a persistência. A ficha de cenário, a vitrine e o códice são clicáveis também no tampo.
- O arrasto calcula rotas por 22 espaços. O menu exibe motivos de restrição e permite registrar uma exceção confirmada. O jogador confirma o preço dos passos adicionais. A mesa também oferece ações com aplicação de sucessos, rerrolagens, concentração, custos, trocas, patrulha, engajamento, evasão, dano e horror, derrota e substituição.
- O leitor abre privadamente no encontro. As ruas, as anomalias e as manchetes sem rumor continuam com resolução pela mesa. O Mito controla duas retiradas e resolve os cultistas e o Olhar de Innsmouth. O descarte de eventos é público no tampo. A Estação Ferroviária é a referência na ausência de descartes.
- Códice #2 a #9 com marcadores secretos, ritual, barreira, epicentro, entrada no Futuro e três desfechos. O grupo confirma as transições indicadas no painel. Veja [LIMITACOES.md](LIMITACOES.md).

## Recursos e decisões em Azathoth

- `server/resources.js` trabalha com o catálogo de 99 bens, 28 itens, 12 aliados, 10 feitiços e 26 especiais do save. `server/abilities.js` aplica efeitos automáticos e oferece reações, modificadores e custos. A cobertura dos textos continua parcial.
- `server/decisions.js` retoma a fila de escolhas por identificador. Uma resposta individual pertence ao dono. O líder ou anfitrião resolve empates públicos. A fila, os testes suspensos e as cartas sob a Bagagem ficam no servidor.
- `client/effects.js` apresenta as opções, atalhos e áudio local. `client/board.js` movimenta a câmera com WASD, desenha os efeitos e fornece a prévia do painel. A mesa usa **R** para dados e **H** para atalhos.
- Não há reimportação ou migração destrutiva. Para obter o cliente atualizado, recarregue a aba após reiniciar o servidor. Use o mesmo navegador e endereço.

## Verificação

- Node 26.14.0. Importação local com SHA-256 `42bba63919b7d61815e9402cb61d811d689214dacb4b5b1ec368f5654a16eb4e`, 385 cartas, 32 fichas de investigador, 99 bens, 12 peças, 65 páginas e nenhum recurso ausente. Não é preciso repetir a importação nesta cópia. Os originais e o Lua permanecem intactos.
- `npm.cmd test` passou nos 76 casos. O teste de desfechos prepara estados e controla sucessos para cobrir as ramificações. O conjunto inclui os custos dos dez feitiços do baralho, alocação e retomada do ataque.
- `npm.cmd run e2e` passou em 20 cenários no Chrome. Inclui recarga da Botica e da Estação, seis contextos simultâneos, confirmação da seleção mesmo com chat e reconexão, sigilo dos ganhos e as três telas finais a partir de partidas preparadas.
- `npm.cmd run browser` passou no Chrome e com `$env:BROWSER='msedge'` no Edge, em perfis temporários. O Edge precisou rodar fora da sandbox local porque o processo encerrava ao iniciar. Os testes usam servidor efêmero em loopback e `artifacts/browser.sqlite`.
- As capturas em `artifacts/` incluem `evento-botica.jpg`, `bonnie.jpg`, `seis-assentos.jpg`, `desfecho-future.jpg`, `cigarreira.png`, `allocation.png`, `resources.png`, `anomaly.png` e `burst.png`.

## Retomada

Leia [ROADMAP.md](ROADMAP.md) e [RELATORIO-FUNCIONALIDADES.md](RELATORIO-FUNCIONALIDADES.md). Priorize as lacunas de poderes, os efeitos de rua e as cartas de anomalia. Molly, Cobrando Favores, Andarilho e as cinco vizinhanças já possuem fluxos guiados. O navegador já cobre seis lugares e os três finais, mas ainda falta a jornada integral. Rode os testes de motor e de navegador após mudanças. Preserve `private/`, os bancos, os arquivos originais e as capturas fora do Git. Para instalar em outro ambiente, consulte [INVENTARIO-RECURSOS.md](INVENTARIO-RECURSOS.md) e as variáveis `AH_SAVE`, `AH_TTS` e `AH_ACERVO`.

## 14/12/2026 · Fundação, preparação e testes

A importação com `python -X utf8 tools/importar.py` já foi realizada nesta máquina. O catálogo local passou para 32 fichas, 99 bens e 65 páginas. A prévia no WebSocket simula o comando em cópia privada e a confirmação valida a revisão. Consulte server/effects.js, server/abilities.js e tests/expansion.test.js. As fichas adicionais têm automação parcial. O fluxo antigo de cartas manuais continua disponível. O teste de navegador passou com Chrome e banco isolado.

### Conteúdo de Azathoth
Os quatro rumores da folha de 32 manchetes estão vinculados aos IDs físicos em server/rumors.js. Testes de falha, pagamento, vitrine, substituição e explosão em tests/expansion.test.js. Elite usa o total inicial da sala. Naquele marco passaram 43 testes de motor. Demais manchetes continuam com leitura da face e resolução pela mesa.

### Experiência, GLB e continuidade
GLB privado de Agnes validado no Chrome, instruções em MINIATURAS.md. O GLB animado contém os cinco clipes do Avatar. A respiração local continua no modelo base. Novo botão de rodada abre relógio e reversão de até 12 operações. Histórico privado, revisão crescente, retomada e alerta para conhecimento revelado. `npm.cmd run browser` espera confirmação real de salvamento. `npm.cmd run e2e` abre perfis descartáveis e salva imagens em artifacts. Mantido o banco principal intacto.

### Cooperação e cartas das expansões
A segunda importação incluiu os versos dos bens de Agatha e Patrice e registrou O Observador como componente separado do baralho inicial. A fila de server/partners.js resolve transferências, ações adicionais e intervenções de presa e engajamento. Verifique as lacunas na matriz RULES_IMPLEMENTATION.md. O conjunto de motor passou com 55 casos em 14/12.
