# Arkham Experimental — miniaturas e animações dos investigadores

Trabalhe no Windows, na raiz de `Arkham Experimental`, com Neon Orchestrator e Helium. Entregue um processo local reproduzível para converter as miniaturas do meu mod do Tabletop Simulator em GLB e um visualizador independente para conferir cada investigador. Execute o trabalho até cobrir o acervo disponível. O jogo Web e o mod em uso ficam intactos. A integração será feita em outra etapa.

## 1. Limites de escrita e convivência com outros agentes

Antes de executar conversores, confira a raiz com `git rev-parse --show-toplevel`, leia as instruções locais aplicáveis e consulte `git status --short`. Há outros agentes modificando este mesmo projeto. Considere todas as alterações que encontrar trabalho alheio. Não faça limpeza, restauração, troca de branch, staging, commits ou publicação.

Crie e use exclusivamente estas três áreas dentro do projeto para suas entregas.

| Diretório | Conteúdo |
| --- | --- |
| `experimental/visual-lab/` | Código do conversor, visualizador, testes, README, plano de integração e `PROGRESS_VISUAL.md`. Apenas código e documentação sem dados privados. |
| `private/visual-lab/` | Manifestos privados, intermediários, texturas, cenas, cópias de trabalho e GLBs candidatos. |
| `artifacts/visual-lab/` | Relatórios locais, logs sanitizados, medições, capturas e resultados de testes. |

Confirme com `git check-ignore` que as duas últimas áreas são ignoradas antes de criar arquivos privados. Confira os caminhos absolutos de saída, inclusive links e junções. Se houver um laboratório anterior, leia seu progresso e preserve os resultados. Se uma pasta estiver sendo usada por outra execução, não escreva sobre ela. Use subpastas exclusivas por execução e por investigador. Não edite o `.gitignore`.

Todo o restante é somente leitura, inclusive `AGENTS.md`, `PROGRESS.md`, `REGRAS_BOT.md`, `MINIATURAS.md`, `client/`, `server/`, `tests/`, `tools/`, `private/art/`, o cérebro, o catálogo, saves e caches do TTS. Não execute o servidor do jogo nem suas suítes compartilhadas. Não use bancos de salas, portas ou perfis de navegador dos outros agentes. Não altere configurações globais, credenciais, MCPs, dependências do projeto ou instalações de Blender e Unity.

Não envie cartas, saves, URLs privadas, modelos, capturas ou código privado a serviços externos. Use apenas o acervo local autorizado. Procure documentação pública oficial com consultas genéricas. Se faltar um recurso, registre a lacuna e continue com os demais. Não baixe substitutos nem contorne proteções de bundles.

## 2. Divisão de trabalho

- **Neon Orchestrator** mantém o inventário, decide a ordem, coordena tarefas, revisa conversões difíceis e consolida os resultados. É o único responsável pelos arquivos compartilhados do laboratório, pelo manifesto consolidado e pelo registro de progresso.
- **Helium** executa tarefas delimitadas de inventário, inspeção, conversão e teste por investigador. Cada tarefa recebe um ID, entradas somente para leitura e uma pasta de saída exclusiva. Ao terminar, devolve um relatório individual. Não edita o conversor comum durante um lote.
- Confira quais recursos de delegação estão disponíveis. Se não houver delegação real, execute as etapas sequencialmente e registre isso. Comece com apenas um processo pesado por vez. Não abra várias instâncias de Blender ou Unity durante o trabalho dos outros agentes. Encerre somente os processos iniciados pelo laboratório.

## 3. Retomada e referência técnica

Leia `MINIATURAS.md`, `tools/miniatura.py`, `tools/glb.py` e os trechos sobre GLB e animações de `client/board.js`. Localize os demais scripts de extração de clipes e confira versões de Python, UnityPy, Blender e Three.js. Consulte apenas os campos necessários do catálogo e do save. Respeite `AH_TTS` quando definido. Identifique a versão do save usada e possíveis diferenças entre versões.

**Atenção ao conversor existente.** O comando original de `tools/miniatura.py` grava em `private/art/` e em `artifacts/modelo-*`. Não o execute diretamente. Reaproveite a lógica em uma cópia de trabalho dentro do laboratório. Revise também scripts auxiliares, subprocessos, caminhos relativos a `__file__`, arquivos temporários e saídas padrão. Exija destinos explícitos e valide que cada gravação fique nas áreas permitidas. Use uma execução de simulação para listar entradas e saídas antes do primeiro lote.

Agnes Baker já tem duas referências funcionais. Inspecione-as sem reexportar sobre os originais.

- `private/art/agnes-baker.glb` — referência estática de 3.603.496 bytes.
- `private/art/agnes-baker-anim.glb` — referência animada de 4.592.004 bytes.
- A documentação registra 7 malhas, 7 materiais, 10.022 triângulos e 78 ossos. Os cinco clipes correspondem a repouso, ativação, insanidade, atraso e derrota. O clipe de atraso dura cerca de 0,033 s e tem poses idênticas. Preserve essa característica da fonte.

Calcule os hashes dos dois originais no início e confira-os ao final. Use Agnes para calibrar o visualizador, a escala e a orientação. Só reconverta uma cópia isolada se for necessário investigar uma divergência.

## 4. Inventário e piloto

1. Resolva os IDs reais das fichas pelo catálogo. A referência é de 36 investigadores. Verifique o total atual e explique diferenças. Inclua Agnes na contagem, evitando duplicar variantes.
2. Relacione ficha, nome no save, objeto, bundle em cache, prefab, malhas, materiais, texturas, esqueletos, controladores e clipes. Trate aliases, bundles compartilhados e vários personagens no mesmo pacote. Marque associações ambíguas para revisão.
3. Gere um manifesto privado com ID, origem local relativa, hash da fonte, ferramentas e versões, resultado por etapa, métricas, clipes e falhas. Não despeje o save inteiro no contexto. Identifique por hash e versão do conversor o que pode ser reaproveitado.
4. Selecione dois pilotos além de Agnes, um semelhante e outro com estrutura diferente, quando disponíveis. Valide o caminho completo até o navegador antes de ampliar o lote. Se um piloto falhar, preserve o diagnóstico e prossiga com casos compatíveis.
5. Processe os demais em lotes pequenos. Permita retomar por ID e refazer apenas saídas ausentes, inválidas ou desatualizadas. Nunca substitua um resultado aprovado por uma tentativa com falha.

## 5. Conversão e fidelidade

Use UnityPy e Blender em segundo plano, com configuração de fábrica e cena descartável. Se usar o Blender Bridge, confira primeiro que a instância pertence ao laboratório. Nunca abra, modifique ou salve sobre uma cena de trabalho do usuário. Use Unity somente se já disponível e necessário, em projeto descartável dentro da área privada.

- Preserve silhueta, proporções próprias, acessórios, base, encaixe dos pés, orientação e pivô. Use a base de Agnes como referência de unidade. Não iguale artificialmente a altura de todos.
- Confira submalhas, materiais múltiplos, transparência, corte alfa, UVs, cor, normais, tangentes, espelhamento e ordem das faces. Trate mapas normais compactados de acordo com o formato real. Documente as aproximações de shaders do Unity.
- Preserve hierarquia, matrizes de ligação, pesos, poses, curvas, duração, taxa de amostragem, transformações locais e continuidade das rotações. Confira mudanças de eixos e escala. Evite deslocamento involuntário da base sem eliminar movimento intencional do personagem.
- Associe clipes pelos controladores, nomes e comportamento observado. Registre o nome original e a correspondência sugerida para a mesa. Não presuma que todos tenham os cinco clipes de Agnes. Diferencie clipe ausente, pose estática original, falha de extração e animação comprovada.
- Gere candidatos independentes `<id>.glb` e, quando houver animações utilizáveis, `<id>-anim.glb`, com recursos internos. Preserve uma versão fiel antes de otimizar. Se apenas a malha for recuperável, entregue o modelo estático com a pendência registrada. Não invente movimentos para preencher lacunas.
- Meça tamanho, triângulos, materiais, ossos, texturas e memória estimada. Só gere uma variante econômica quando houver benefício mensurável. Compare visualmente com a versão fiel. Evite extensões que exijam alterações no carregador atual do Web.

## 6. Visualizador e validação

Crie um visualizador independente usando a versão local do Three.js e os carregadores compatíveis com o jogo. Sirva-o apenas em `127.0.0.1`, com porta livre atribuída pelo sistema. Disponibilize somente o visualizador, dependências necessárias e os candidatos explicitamente autorizados. Não exponha a raiz do projeto, pastas privadas completas ou listagem de diretórios.

Inclua seleção de investigador e clipe, câmera orbital, zoom, vistas frontal, lateral e traseira, grade de escala, reprodução, pausa, reinício, velocidade e controle de tempo. Permita comparar com Agnes e retornar à pose de repouso. Mostre erros de carregamento e descarte recursos de GPU ao trocar de modelo.

Teste com Playwright em contexto isolado e grave os resultados somente em `artifacts/visual-lab/`. Use testes próprios do laboratório. Para cada candidato:

1. Valide a estrutura GLB, recursos internos, malhas visíveis, limites finitos, ossos e canais com destinos válidos. Confira o carregamento real por GLTFLoader.
2. Reproduza cada clipe com AnimationMixer. Compare poses em vários instantes, inclusive início, meio e fim. Registre alterações reais de transformações, loops, reinício, transições e estabilidade da base. O relógio avançar sozinho não comprova movimento.
3. Capture vistas e poses representativas. Inspecione olhos, cabelo, mãos, roupas, acessórios, deformações e sombras. Distinga comparação com a fonte original de inspeção apenas do GLB. Não marque como revisada uma imagem que ninguém examinou.
4. Teste trocas repetidas e uma composição com até seis investigadores. Registre resolução, hardware ou renderizador efetivamente usado, tempo de carga, tempo por quadro e contadores de recursos antes e depois. Separe medições com renderização por software das medições em GPU.
5. Registre erros de console e limitações por modelo. Se o navegador estiver bloqueado, faça as verificações locais restantes e deixe a validação visual pendente.

## 7. Entrega e encerramento

Atualize `experimental/visual-lab/PROGRESS_VISUAL.md` após o inventário, pilotos e cada lote. Registre horário, IDs tratados, decisões, testes, falhas, próximos IDs e comando exato de retomada. Se houver interrupção, continue do último lote concluído.

Entregue um README com comandos PowerShell testados para inventariar, converter um ID, retomar o lote, abrir o visualizador e executar testes. Prepare um plano de integração futura com nomes de destino, compatibilidade, prioridades e alternativas estáticas. Não copie os candidatos para a mesa ativa.

Ao finalizar, confira os hashes de Agnes, os caminhos gravados e o Git. Não reverta mudanças paralelas. Informe separadamente os totais de investigadores identificados, fontes ausentes, associações ambíguas, modelos estáticos válidos, modelos animados válidos, clipes conferidos e modelos revisados visualmente. Explique sobreposições entre totais. Indique onde abrir a galeria e quais casos ainda exigem intervenção. Encerre após a entrega do laboratório, sem iniciar monstros, regras, sons ou integração no jogo.
