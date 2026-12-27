# Antigravity · revisão das miniaturas e animações

Neon Orchestrator, coordene o Helium para executar esta segunda rodada até a entrega. Leia PROMPT_ANTIGRAVITY_MINIATURAS.md (especialmente os limites de escrita), PROGRESS_VISUAL.md, README.md e INTEGRATION_PLAN.md do laboratório. Retome o inventário existente. Preserve a primeira entrega como referência reproduzível.

## Trabalho em paralelo

O Codex está integrando as miniaturas na mesa Web. Trabalhe exclusivamente em experimental/visual-lab/ para código e documentação, private/visual-lab/revisao-2/ para novos recursos privados e artifacts/visual-lab/revisao-2/ para evidências. Confirme raiz, status, caminhos reais e exclusões do Git. Nunca sobrescreva candidates, candidates-opt, Agnes, relatórios anteriores ou arquivos da mesa. Não toque em private/art, client, server, tests compartilhados, saves, bancos ou PROGRESS.md. Use apenas servidor do laboratório em loopback com porta efêmera e perfil isolado. Sem publicação, commits, instalações globais ou mudanças no mod. Divida saídas por investigador. Somente Neon consolida os resultados e atualiza experimental/visual-lab/PROGRESS_VISUAL.md a cada etapa.

## Três casos prioritários

Por decisão do autor, exclua Nathaniel Cho e Bob Jenkins de todas as etapas desta rodada, inclusive testes coletivos e métricas. Preserve as entregas anteriores. Esta orientação prevalece sobre o escopo original.

1. Daniela Reyes — mostre Box Wood apenas em Sitting. Verifique todas as transições para dentro e fora da pose, inclusive reinício. Garanta que a versão estática em pé fique sem a caixa.
2. Minh Thi Phan — confira a ligação de Poems na fonte. Corrija o livro flutuante em death com vínculo fiel ou ocultação restrita à pose se justificada. Restaure no retorno. Verifique a ficha alternativa.
3. Winifred Habbamock — meça rotações, deslocamentos locais, vértices deformados e duração de Idle contra a fonte. Diferencie movimento sutil, ruído e perda de conversão. Corrija perdas comprovadas e preserve a amplitude original. Não amplifique artificialmente para passar no teste.

## Validação e entrega

Automatize no laboratório e execute com Playwright sobre as 28 identidades em escopo, incluindo Agnes em leitura. Reconcilie os clipes anteriores e as variantes econômicas dessas 28 identidades. Verifique também as versões corrigidas. Registre por modelo, variante e clipe o resultado, a métrica e a tolerância adotada.

- Avance o AnimationMixer pelo tempo real do clipe, cruzando pelo menos duas vezes o fim dos ciclos repetíveis. Meça descontinuidades de posição e rotação, deriva da base e pés, malhas visíveis, acessórios e valores inválidos. Teste reset separadamente. Respeite poses terminais e clipes únicos.
- Exercite repouso → ação → repouso, interrupção entre ações, atraso, derrota, recuperação e troca de personagem. Teste cortes e transições graduais, pausa, busca temporal e velocidades. Registre poses antes, durante e depois. Falhas devem aparecer no relatório e no código de saída dos testes.
- Compare capturas sincronizadas com a fonte Unity ou TTS quando disponível localmente. Identifique explicitamente os casos conferidos somente no GLB. Inspecione as imagens e produza pranchas antes/depois. Repita o teste de seis peças e trocas sucessivas, separando GPU e software e medindo memória, tempo de quadro e console.
- Entregue pares estático e animado corrigidos, econômicos quando aplicável, em diretórios novos. Gere manifesto com IDs, hashes SHA-256, nomes dos clipes, finalidade, repetição, escala, tratamentos em tempo de execução e limitações. Documente comandos testados, evidências, pendências e decisões que dependem do autor. Marque cada caso como corrigido, fiel à fonte ou pendente com justificativa. Encerre sem integrar ao jogo.
