# Antigravity · Experiência de uma partida completa no Arkham Web

Execute uma auditoria de usabilidade, fidelidade ao mod e sincronização durante uma partida de Azathoth com seis jogadores. Use Neon Orchestrator para coordenar três agentes Helium em swarm. Use Playwright MCP para exploração e Playwright Test para reproduções e asserções. Se algum recurso estiver indisponível, use o Playwright local e execute as frentes em sequência se necessário. Registre as limitações. Entregue evidências reais nesta execução.

## Escopo e coexistência

O Codex está revisando as regras e traduções em paralelo. **Faça somente diagnóstico.** Esta instrução substitui, para esta tarefa, qualquer autorização de correção dos prompts visuais anteriores.

1. Confira o estado local e leia as seções recentes de `experimental/visual-lab/PROGRESS_VISUAL.md`. Consulte os cinco achados anteriores e a verificação em `experimental/visual-lab/auditoria-web/2026-12-28-2205/verificador-bloqueios/report/verificacao.json`. Identifique o que já foi testado e o que mudou. Reutilize os casos pertinentes como regressões breves. Concentre o trabalho novo na continuidade da partida.
2. Crie uma pasta exclusiva `experimental/visual-lab/auditoria-ux/AAAA-MM-DD-HHmmss/`. Cada agente grava apenas em sua subpasta. Só o orquestrador consolida `AUDITORIA_UX.md` na pasta da execução e acrescenta uma seção a `experimental/visual-lab/PROGRESS_VISUAL.md`. Releia o diário antes de acrescentar. Preserve todo o histórico.
3. Não altere Web, motor, testes existentes, dependências, configurações, imagens, GLBs, mod, cérebro, bancos existentes, AGENTS.md ou PROGRESS.md. Sem commits, limpeza de alterações alheias, publicação ou envio de arquivos. Se houver suspeita de erro de regra, registre o sintoma e a evidência para o Codex.
4. Use apenas localhost. Para cada servidor, confirme que o caminho de banco foi reconhecido e defina no processo filho `HOST=127.0.0.1`, `PORT=0` e `ARKHAM_DB` apontando para um SQLite novo e exclusivo. Inicie `node server/main.js` e leia a porta atribuída na saída. Nunca reutilize servidor, sala, perfil pessoal ou banco de outro agente. Direcione relatórios e artefatos para a pasta da execução. Confira o destino efetivo antes de criar a sala.
5. Exclua Nathaniel Cho e Bob Jenkins de todas as sessões. Inclua Agnes, Stella, Mark e Diana se disponíveis, mais dois investigadores oficiais. Registre a composição e as expansões.

## Frente A · Partida e multiplayer

- Crie seis contextos de navegador independentes, um por jogador, na mesma sala. Percorra a preparação, os turnos, as fases de monstros, encontros e Mito até uma vitória ou derrota normal. Registre a sequência por rodada e o desfecho. Se um bloqueio impedir o avanço, preserve o último estado reproduzível e continue os testes independentes.
- Confira a passagem de turno, indicações de espera, empates, decisões privadas, alocação de dano e horror, gasto de recursos e fechamento de modais. Registre quando o jogador precisa adivinhar o próximo passo.
- Reconecte o responsável durante uma decisão e outro jogador enquanto aguarda. Confira se a decisão continua acessível e é aplicada uma única vez. Compare o estado público nos seis clientes após cada fase. Verifique que informações privadas continuam restritas ao dono.
- Para eventos raros, use salas auxiliares com estados preparados no banco isolado. Identifique esses casos separadamente. Não conte uma sequência preparada como partida completa.

## Frente B · Clareza visual e fidelidade

- Compare momentos equivalentes do Web e das referências locais do mod do Tabletop Simulator. Registre qual referência sustentou cada comparação. Se faltar uma referência, marque a fidelidade como não verificada.
- Examine leitura e ampliação de cartas, verso, ícones, escala das miniaturas, marcadores, pilhas, último descarte de evento e indicação do espaço instável, inclusive após explosão de portais.
- Verifique se custos, alternativas, consequências, ações restritas e justificativas de movimento inválido aparecem antes da confirmação. Teste cancelar e prosseguir conscientemente em sala auxiliar. Confira foco, teclado, arraste e retorno à mesa.
- Capture momentos antes, durante e depois de pista, perdição, anomalia, explosão de portais e animações de investigadores. Identifique o que pode passar despercebido, obstruir a leitura ou induzir uma decisão errada.

## Frente C · Resoluções e fluidez

- Repita o mesmo conjunto de telas em 1366 × 768, 1920 × 1080 e 2560 × 1440, em pixels CSS. Inclua mesa, carta ampliada, decisão longa, combate e Códice. Registre zoom, escala, navegador e aceleração gráfica. Confira cortes, sobreposição, rolagem, foco e controles inacessíveis com cliques normais.
- Compare modos fiel e econômico com as seis miniaturas nas mesmas condições. Mantenha sombras e temporizador iguais entre modos. Alterne a ordem e repita ao menos duas vezes por modo. Meça separadamente carregamento, ociosidade, movimentação e efeitos simultâneos. Registre duração, mediana e p95 dos intervalos entre quadros, pausas e erros de console. Distinga a cadência do navegador da atualização das miniaturas.
- Combine uma janela de medição sem carga concorrente dos demais agentes. Registre se usou uma página com seis peças ou seis clientes ativos. Não deduza desempenho de GPU física a partir de renderização por software.

## Entrega e encerramento

O orquestrador deve reproduzir os bloqueios e os achados de maior impacto em uma sala limpa. Não use cliques forçados, estilos injetados nem alterações no jogo para contornar defeitos. Guarde capturas comparáveis, vídeos curtos quando o problema depender de movimento e scripts reproduzíveis. Evite registrar credenciais, chaves de sala ou dados pessoais.

Em `AUDITORIA_UX.md`, inclua a matriz de cobertura, ambiente, comandos, resultado da partida, métricas, links relativos às evidências e comparação com os achados antigos. Para cada problema informe ID, gravidade, frequência, resolução, jogador afetado, passos, resultado esperado e observado, impacto e sugestão de correção. Diferencie falha confirmada, suspeita, limitação do teste e preferência estética. Priorize bloqueios, dessincronização, perda de decisão e exposição de informações privadas.

Atualize `PROGRESS_VISUAL.md` a cada frente concluída com o caminho da execução, resultados e ponto de retomada. Ao terminar, feche apenas os processos e contextos que você criou, confira a liberação das portas e compare o estado dos arquivos com o início. Relate alterações concorrentes sem revertê-las. Entregue um resumo em português com os achados mais importantes e as lacunas restantes. Encerre após a auditoria, sem iniciar correções.
