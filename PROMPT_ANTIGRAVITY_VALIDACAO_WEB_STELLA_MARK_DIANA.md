# Antigravity · Validar as miniaturas otimizadas na mesa Web

Use o modelo Helium com esforço médio e execute a tarefa em uma única sessão, sem Swarm. O benchmark deve rodar em sequência na mesma máquina para evitar que execuções concorrentes afetem as medições.

## Objetivo

Verifique se os pares `combined` de Stella Clark, Mark Harrigan e Diana Stanley estão prontos para uma futura adoção no modo econômico do Arkham Web. A otimização e a validação no laboratório já foram concluídas. Agora execute um teste comparativo na mesa real do navegador, em uma sala local isolada de seis jogadores.

Leia PROGRESS_VISUAL.md, o README do laboratório e o relatório em `artifacts/visual-lab/otimizacao-stella-mark-diana/consolidated-report.json`. Confira no manifesto privado da otimização os caminhos e hashes dos seis arquivos recomendados. Preserve os candidatos, os GLBs ativos e o código do Web. Mantenha Nathaniel Cho e Bob Jenkins fora.

## Execução

1. Inicie o servidor local em loopback com porta livre e banco exclusivo em `artifacts/visual-lab/validacao-web-stella-mark-diana/`. Use seis contextos Playwright, com Stella, Mark, Diana e três referências já validadas. Mantenha a mesma escalação, câmera, resolução, sombras, qualidade gráfica e cadência sincronizada de 30 FPS em todas as rodadas.
2. Compare os GLBs econômicos ativos com os candidatos `combined`. Intercepte no Playwright apenas as URLs exatas dos seis GLBs estático e animado dos três alvos. Use o mesmo mecanismo para servir os arquivos das duas condições e registre os caminhos e hashes efetivamente usados. Confirme que a mesa carregou os animados esperados e force a alternativa estática em um teste separado. Execute as duas condições sequencialmente e depois inverta a ordem.
3. Faça os jogadores entrarem pelo lobby. Em cada condição, execute ao menos três minutos com alternância entre inspeção próxima e vista geral, ações ou eventos sincronizados, período de ociosidade e recarga de um cliente. Confira a retomada da sala, o movimento dos clipes realmente acionados e a ausência de erros de console. Capture os três investigadores nas mesmas câmeras e poses. Revise os botões e a fivela de Stella tanto no zoom normal da partida quanto de perto. Confira o casaco de Mark e a adaga, a silhueta e os materiais de Diana.
4. Registre tamanho dos arquivos, tempo até os seis clientes estarem prontos, FPS por cliente, P95 dos intervalos entre quadros e comportamento durante pausa e reconexão. Registre o renderizador efetivo, a duração de cada janela e as condições de cache. Se usar interceptação local de respostas, descreva a carga como medição local de leitura, decodificação e montagem. Reserve conclusões sobre tempo de download para uma execução que realmente atravesse a rede.

## Entrega e limites

- Grave scripts e testes novos em `experimental/visual-lab/` e evidências somente em `artifacts/visual-lab/validacao-web-stella-mark-diana/`. Preserve `private/art/`, `client/`, `server/`, as suítes compartilhadas, os bancos existentes e o PROGRESS.md. Mantenha os arquivos privados locais.
- Atualize PROGRESS_VISUAL.md após a preparação, cada rodada comparativa e a conclusão. Entregue tabela antes/depois, capturas, falhas ou ressalvas, comandos para repetir e recomendação de adoção individual com caminho e hash do par aprovado. Encerre com a evidência e a recomendação. A promoção para a mesa ativa fica para uma etapa autorizada pelo autor.
