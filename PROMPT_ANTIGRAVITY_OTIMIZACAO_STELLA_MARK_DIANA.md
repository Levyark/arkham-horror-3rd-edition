# Antigravity · Otimização de Stella, Mark e Diana

Use Neon Orchestrator para coordenar a execução e revisar as entregas. Use Helium com esforço médio para medir, otimizar e validar um investigador por vez. O escopo inclui `stella-clark`, `mark-harrigan` e `diana-stanley`. Exclua Nathaniel Cho e Bob Jenkins de todas as etapas, inclusive composições de teste.

## Retomada e áreas de trabalho

1. Confirme a raiz com `git rev-parse --show-toplevel`, leia as instruções locais e confira o estado do Git. Consulte o README, o PROGRESS_VISUAL.md e o plano de integração em `experimental/visual-lab/`, além do manifesto privado da revisão 2. Use os candidatos fiéis e econômicos já validados como referência.
2. Grave código e testes apenas em `experimental/visual-lab/`. Grave os GLBs novos em `private/visual-lab/otimizacao-stella-mark-diana/` e as evidências em `artifacts/visual-lab/otimizacao-stella-mark-diana/`. Confirme com `git check-ignore` que as duas áreas de saída são ignoradas e verifique os caminhos reais antes da gravação.
3. Preserve os GLBs existentes, os AssetBundles, os relatórios anteriores e o Arkham Web. Mantenha intactos `private/art/`, `client/`, `server/`, os testes compartilhados, o PROGRESS.md e os bancos e saves do jogo. Use o servidor isolado do laboratório em loopback e porta livre. Preserve as alterações dos outros agentes. Mantenha toda a entrega local.

## Otimização e validação

- Meça os pares estático e animado fiéis e econômicos dos três investigadores. Compare tamanho em disco, triângulos, materiais, texturas, memória estimada e tempo de carregamento. Meça separadamente o efeito de reduzir a geometria e de otimizar texturas.
- Produza pares candidatos onde houver ganho mensurável frente à versão econômica existente. Preserve silhueta, rosto, mãos, acessórios, materiais, escala, orientação, apoio dos pés, esqueleto, pesos e nomes e duração dos clipes. Preserve trilhas de visibilidade e morph targets quando presentes. Use GLB compatível com o GLTFLoader do projeto. Se um candidato perder fidelidade ou não trouxer ganho, registre o resultado e mantenha a versão atual como referência.
- Execute o Playwright no laboratório com os mesmos enquadramentos, condições de renderização e cenas para cada variante. Carregue os GLBs pelo GLTFLoader e reproduza todos os clipes disponíveis. Confira movimento real, ciclos, transições, pausas, reinício, acessórios e deformações. Inspecione capturas lado a lado em poses equivalentes. Registre casos em que a comparação com a fonte original não foi possível.
- Repita o teste com seis miniaturas simultâneas. Use os três alvos e três referências já validadas, com a mesma composição para medir as versões anteriores e as novas. Registre o renderizador efetivo, resolução, tempo de carga, tempo por quadro, contadores de geometria e texturas e erros de console. Separe resultados de GPU e software se ambos estiverem disponíveis.

## Entrega

Neon deve atualizar `experimental/visual-lab/PROGRESS_VISUAL.md` ao concluir a medição inicial, cada investigador e a validação final. Registre versões comparadas, ganhos, regressões, comandos executados, resultados do Playwright, capturas, pendências e o próximo passo. Entregue um manifesto local com caminhos relativos, hashes SHA-256, métricas antes e depois e a recomendação de adoção por modelo. Confira ao final que os GLBs originais e o Web permanecem intactos. Encerre com a entrega no laboratório visual.
