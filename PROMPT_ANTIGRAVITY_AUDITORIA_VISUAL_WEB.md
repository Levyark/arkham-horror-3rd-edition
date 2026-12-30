# Antigravity · Auditoria visual do Arkham Web com Playwright

Use **Neon Orchestrator** para coordenar um **swarm de agentes Helium**. Execute o jogo local, examine as telas e entregue evidências reproduzíveis. A tarefa termina com o diagnóstico e a priorização dos problemas. Não implemente correções.

## Convivência com a revisão das regras

- Trabalhe na versão atual do diretório, incluindo alterações locais. Registre data, hora, HEAD e estado inicial do Git. Preserve integralmente o trabalho dos demais agentes. Não faça checkout, stash, reset, limpeza, commit, push, instalação ou regeneração de dados.
- Limite todas as novas saídas a `experimental/visual-lab/auditoria-web/<execucao>/<agente>/` com um identificador de execução exclusivo. Use subpastas próprias para scripts temporários, SQLite, capturas, traces e relatórios de cada agente. A única edição permitida em arquivo preexistente é o acréscimo final do coordenador em `experimental/visual-lab/PROGRESS_VISUAL.md`. Não crie outro arquivo de progresso na raiz.
- Não escreva em `PROGRESS.md`, `PROGRESS_TESTES.md`, `AGENTS.md`, `private/`, `server/`, `client/`, `tools/`, `tests/`, configurações ou assets. Não modifique o cérebro, a base, os saves, o motor ou as miniaturas. O Codex está revisando os encontros em lotes. Não refaça essa revisão nem avalie a interpretação das cartas. Se faltar uma opção por regra, registre a limitação observável separadamente de problemas de layout.
- Mantenha tudo local. Não publique nem compartilhe capturas, cartas, modelos, bancos ou traces. Use nomes fictícios. Não inclua credenciais ou dados de sessão no relatório. Exclua Nathaniel Cho e Bob Jenkins de todas as partidas.

## Preparação do Playwright

1. Leia apenas o necessário de `tests/mobile.spec.js`, `tests/playtest-extensivo-6p.spec.js`, `tests/menus.js`, `playwright.config.js`, `server/paths.js` e da parte final de `experimental/visual-lab/PROGRESS_VISUAL.md`. Reaproveite os padrões já testados. Os dois testes têm caminhos e portas fixos e a configuração padrão compartilha a saída. Não os execute diretamente em paralelo.
2. Use o Playwright instalado no projeto, com Chromium ou Chrome disponível, e scripts locais na pasta exclusiva de cada agente. O MCP Playwright pode complementar a inspeção. Se usar Playwright Test, configure testDir, outputDir, rastros e relatórios na pasta do agente. Não use o diretório de resultados padrão.
3. Cada agente deve iniciar seu próprio `node server/main.js` da raiz com `HOST=127.0.0.1`, uma `PORT` livre exclusiva e `ARKHAM_DB` apontando para um novo SQLite por caminho absoluto na pasta do agente. Confira as três variáveis no processo filho antes de iniciar, aguarde resposta HTTP e confirme a criação do banco. Não use o banco padrão nem servidores ou salas de terceiros. Se uma porta estiver ocupada, escolha outra. Encerre apenas os processos que você iniciou.
4. Registre ambiente, navegador, resolução, escala, modo gráfico e renderizador real. Use perfis temporários isolados. Prepare situações difíceis de alcançar apenas no banco de teste com as APIs existentes. Registre a preparação e faça as interações avaliadas pela interface real. Não injete CSS nem esconda elementos para melhorar as capturas.

## Divisão do swarm

| Agente Helium | Janela em pixels CSS | Entrega principal |
|---|---|---|
| A · Celular | 360×800 e 390×844, depois 844×390 | Toque, rotação com modal aberto, rolagem e alcance de botões no rodapé |
| B · Notebook | 1366×768 e 1280×720 | Teclado, foco, zoom de navegador a 125% e 150%, textos longos e sobreposições |
| C · Mesa ampla | 1920×1080 e 2560×1080 | Seis jogadores, legibilidade, zonas vazias, escala das cartas, painéis e sincronização visual |
| D · Movimento | 1920×1080 e 390×844 | Animações, transições, ociosidade, redução de movimento e retorno da aba |

Neon distribui as funções, confirma a disponibilidade do swarm e registra quais agentes executaram cada frente. Se houver limite de agentes, distribua em ondas. Rode as medições de fluidez e a sessão com seis clientes sem outra carga gráfica do swarm. Se o recurso não estiver disponível, documente a limitação e execute as frentes possíveis em sequência, sem simular resultados.

## Percurso e critérios

- Use **Azathoth se Aproxima** (`approach_of_azathoth`) como mesa de referência, com Agnes, Tommy, Stella, Mark, Diana e Rex, escolhendo identificadores válidos no catálogo. Na frente C, conecte seis jogadores em seis contextos independentes do navegador à mesma sala. Nos demais perfis, inclua ao menos uma mesa com seis investigadores visíveis. Diferencie explicitamente solo multi-investigador de seis clientes.
- Em cada tamanho, examine lobby, mesa, mão, carta ampliada, menu de ações, decisão de encontro com texto longo, cura com aliado, distribuição de dano e horror, dados, configurações e atalhos. Teste confirmar, voltar e recusar quando a interface oferecer essas ações. Compare a posição de cada controle com os limites visíveis. Verifique se o toque ou clique chega ao controle, se é possível rolar até o fim e se a interface restaura o foco.
- Em celular, teste arrasto da miniatura, zoom, rotação e retorno com uma decisão pendente. No notebook, percorra a interface com Tab, Shift+Tab, Enter e Esc. Confira foco visível, controles sem rótulo, contraste e se atalhos ou WASD interferem com campos de texto. Registre o método usado para medir contraste e zoom.
- Na mesa compartilhada, compare a tela de quem decide com a dos demais antes e depois de resolver o modal. Reconecte um cliente durante uma decisão, confirme que a interface se recompõe e que a ação ocorre uma única vez. Observe o descarte de eventos, o espaço instável e a passagem de turno.
- Em movimento, examine compra e descarte de cartas, dados, miniaturas, surgimento de pista e perdição, anomalia e explosão de portais. Capture antes, durante e depois, incluindo abertura rápida de dois painéis e alternância de aba. Compare modos fiel e econômico, temporizador e requestAnimationFrame de 30 FPS quando disponíveis. Mantenha a mesma cena e câmera. Separe quadros do navegador de atualizações das animações. Registre duração e P95 dos intervalos medidos. Não atribua tempos à GPU sem medição específica.
- Colete console, erros de página, falhas de rede, dimensões e capturas locais. Examine visualmente os arquivos. Verifique se sobreposições impedem ações ou escondem informação. Diferencie animação transitória de defeito persistente. Repita cada falha ao menos uma vez e registre ocorrências por tentativas.

## Entrega do coordenador

Cada agente salva na própria pasta uma matriz de casos com resultado, passos, contexto, evidências e limitações. Neon confere as imagens, reproduz os bloqueios, elimina duplicações e reúne os achados em uma única seção datada ao fim de `experimental/visual-lab/PROGRESS_VISUAL.md`. Releia o final antes de acrescentar a seção e preserve alterações concorrentes.

Inclua a matriz por resolução, totais de casos aprovados, falhos, bloqueados e não executados, comandos de reprodução, caminhos relativos das evidências e os cinco principais problemas, ou todos se houver menos. Para cada problema registre gravidade, resolução, ação, esperado, observado, frequência, impacto e recomendação sem alterar o jogo. Priorize bloqueio de partida, perda de informação, dificuldade de interação e acabamento, nessa ordem.

Ao concluir, confirme as portas e processos liberados, compare o estado dos arquivos com o início e liste apenas suas próprias gravações. Se outros agentes alteraram a interface durante os testes, identifique o intervalo afetado e repita somente os casos pertinentes. Responda em português com o resumo e o caminho do relatório. Não assuma a próxima tarefa do Codex.
