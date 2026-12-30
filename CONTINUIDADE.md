# Continuidade entre agentes

O histórico comum fica em [PROGRESS.md](PROGRESS.md). Este procedimento vale para qualquer agente, inclusive em transferências entre ferramentas ou modelos. Mantenha as regras de trabalho aqui e o estado da tarefa no histórico. Evite copiar o plano corrente para vários arquivos.

## Ao assumir

1. Identifique o pedido atual e os limites autorizados. Uma recomendação registrada não autoriza iniciar a próxima etapa. Se o pedido for apenas uma consulta, responda sem editar o projeto.
2. Confira se está na raiz correta e leia as últimas entradas relevantes do histórico, por exemplo com `Get-Content PROGRESS.md -Encoding utf8 -Tail 80`. Siga os links do assunto. Consulte o [README](README.md) para o ambiente e o [HANDOFF](HANDOFF.md) como contexto histórico.
3. Confira `git status --short --untracked-files=all`, alterações locais e arquivos citados. Identifique trabalhos incompletos e possíveis edições paralelas. Preserve o trabalho alheio. Não reverta arquivos nem repita auditorias concluídas sem motivo. Se faltar acesso ao projeto ou à base privada, informe a limitação e avance apenas no que puder verificar.
4. Delimite os arquivos da tarefa. Em trabalho paralelo, coordene áreas sobrepostas. Antes de anexar o registro, releia o fim do histórico para preservar entradas recentes de terceiros.

## Ao revisar ou implementar

- Para regras, registre identificador da carta ou cláusula, fonte e localização, interpretação, evidência, comportamento observado e dúvida restante. Priorize erratas oficiais aplicáveis e a redação inglesa corrigida para o conteúdo oficial. Preserve PT e EN e identifique separadamente variantes do mod.
- Separe dados de referência, definições, geradores, arquivos gerados e consumidores. Evite editar saídas geradas à mão. Se o pedido for diagnóstico, preserve o motor e a biblioteca ativa. Mantenha Nathaniel Cho e Bob Jenkins fora dos novos casos até nova orientação.
- Para resolução de testes, consulte [contrato](CONTRATO_TESTES.md), [critérios](revisao/contrato/ACEITACAO.md) e [verificador](revisao/contrato/VERIFICADOR.md). Compare cada consumidor com a referência. Diferencie paridade, conformidade, simulação e falta de cobertura. Lua local não valida o Tabletop físico.
- Execute verificações proporcionais à mudança. Isole bases, portas e partidas de teste. Não publique conteúdo privado, credenciais ou arquivos do acervo. Não presuma que arquivos locais ou ignorados pelo Git estejam disponíveis em outro computador.

## Ao concluir uma etapa ou interromper

Acrescente uma seção datada em PROGRESS.md a cada etapa significativa, inclusive antes de uma pausa planejada. Preserve registros anteriores. Para trabalhos paralelos com diário próprio, respeite o arquivo combinado e indique como localizar a entrega na próxima consolidação autorizada. Use caminhos relativos e registre como reproduzir os resultados locais.

### Modelo de registro

- **Data, tarefa e estado** — concluída, parcial, interrompida ou bloqueada.
- **Escopo e alterações** — arquivos, decisões, motivos e partes preservadas.
- **Evidências** — fontes, IDs, valores esperados e observados, divergências e incertezas.
- **Validação** — comandos, ambiente, resultados, códigos de saída e o que não foi testado.
- **Retomada** — último passo concluído, operações pendentes, próximo passo seguro, restrições e modelo ou esforço recomendado.

Confira o resultado final e os links locais. Ao delegar, inclua a instrução abaixo e o escopo autorizado. Se o processo terminar inesperadamente, o próximo agente deve conferir os arquivos desde o último registro antes de retomar.

> Leia CONTINUIDADE.md e as últimas entradas relevantes de PROGRESS.md. Confira o estado local, execute apenas a tarefa solicitada, registre cada etapa e repasse estas instruções ao próximo agente.
