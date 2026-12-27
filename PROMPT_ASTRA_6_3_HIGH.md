# ARKHAM HORROR EXPERIMENTAL — RETOMADA DO DESENVOLVIMENTO WEB

Você está assumindo a continuidade de um projeto avançado, desenvolvido por diferentes instâncias do Codex.

Utilize o modelo gpt-6.3-astra com esforço de raciocínio High, priorizando as tarefas que exigem maior capacidade de interpretação, arquitetura, resolução de problemas complexos e compreensão das interações entre regras.

O objetivo desta sessão é aproveitar os créditos da MiraiAPI para concluir os trabalhos de maior complexidade intelectual do projeto.

## 1. Retomada obrigatória

Diretório do projeto:
C:\Users\levya\Documents\Arkham Experimental

Antes de modificar qualquer arquivo, leia integralmente os documentos existentes, especialmente:

- AGENTS.md, caso exista.
- PROGRESS.md, principalmente os registros mais recentes.
- HANDOFF.md.
- README.md.
- ROADMAP.md.
- REGRAS_BOT.md.
- ARCHITECTURE.md.
- CORE_API.md.
- TAURI_MIGRATION.md.
- DECISOES-ARQUITETURA.md.
- Demais documentos de continuidade, cobertura e conhecimento.

Inspecione também:

- Estado atual do Git.
- Histórico dos últimos commits.
- Arquivos modificados e não rastreados.
- Estrutura do cérebro e da biblioteca.
- Testes existentes.
- Implementações parciais.
- Alterações realizadas por outros agentes.

Não reinicie o projeto.
Não descarte alterações existentes.
Não repita trabalhos já concluídos.
Não presuma que a documentação esteja mais atualizada que o código.
Não substitua o AGENTS.md existente.

Faça uma auditoria inicial objetiva e prossiga automaticamente com a implementação.

Na retomada, confira as ferramentas MCP disponíveis na sessão atual do perfil MiraiAPI. Os servidores esperados são `playwright`, `context7` e `github`. A seção 15 orienta o uso dos três desde o primeiro lote. Confirme o funcionamento pelas chamadas reais e registre eventuais limitações.

## 2. Estado conhecido do projeto

A última sessão concluiu a preparação arquitetural do Arkham Horror Web para uma futura migração ao Tauri.

Commits locais recentes:

- 75fd876 — Separação do canal da mesa e recursos de plataforma.
- 53c8fb3 — Aleatoriedade isolada e reprodução determinística de comandos.
- 8bc3bfe — Reações de engajamento e sigilo da reserva.
- 4e69399 — Preservação da escolha da reserva durante sincronização multiplayer.
- 57239c8 — Documentação da arquitetura, contrato da sessão e migração para Tauri.

Últimos resultados conhecidos:

- 182/182 testes locais aprovados.
- 44/44 cenários Playwright aprovados.
- npm.cmd run browser concluído com exit code 0.

Esses números representam o último estado registrado. Confira se houve alterações posteriores.

O projeto possui uma base de conhecimento compilada por outro agente, incluindo o cérebro v11 e módulos compartilhados com o projeto do Tabletop Simulator.

Preserve os arquivos desse agente, inclusive os que ainda não foram rastreados pelo Git.

## 3. Objetivo principal

Concluir a automação funcional do Arkham Horror Web para todas as expansões disponíveis no acervo, mantendo exclusivamente o cenário Azathoth se Aproxima neste momento.

A compilação da base de conhecimento já foi realizada.

Agora precisamos transformar esse conhecimento em comportamento efetivamente executável, consistente, testado e integrado à partida Web.

Não implemente outros cenários nem amplie o escopo dos códices neste momento.

## 4. Prioridade máxima — Auditoria semântica dos monstros

Continue exatamente de onde a sessão anterior parou.

Existem 82 perfis adicionais de monstros na reserva das expansões, além dos monstros do cenário.

Os testes existentes verificam diversos percursos, mas ainda não comprovam integralmente a fidelidade individual de cada efeito.

Para cada monstro:

1. Consulte sua definição no cérebro.
2. Confira o texto original da carta e seus dois lados, quando aplicável.
3. Identifique todas as habilidades, condições e exceções.
4. Compare com a implementação atual.
5. Corrija divergências.
6. Implemente comportamentos ausentes.
7. Crie testes que verifiquem o resultado exato de cada efeito.
8. Registre a cobertura e as pendências.

Dê atenção especial a:

- Engajamento e desengajamento.
- Monstros elusivos.
- Monstros enormes.
- Monstros implacáveis.
- Monstros encobertos.
- Monstros espreitadores.
- Monstros que não restringem ações.
- Transformações em aliados e condições.
- Efeitos anteriores e posteriores ao ataque.
- Efeitos anteriores e posteriores ao movimento.
- Efeitos de surgimento.
- Efeitos de derrota.
- Efeitos de evasão.
- Recompensas e espólios.
- Movimentação especial.
- Escolha de alvos.
- Empates.
- Distâncias.
- Imunidades.
- Modificadores condicionais.
- Resolução de efeitos adiados.
- Interrupções e reações simultâneas.
- Retorno à reserva.
- Informações privadas e ocultas.
- Interações com investigadores, bens e cartas.

Garanta que os monstros avulsos da reserva não contaminem a composição oficial do baralho de Azathoth.

## 5. Prioridade máxima — Motor universal de regras

Analise profundamente a arquitetura atual e identifique limitações que possam gerar retrabalho ao implementar as demais cartas.

Aproveite o cérebro existente.

Quando houver comportamentos compartilhados, prefira mecanismos reutilizáveis, evitando centenas de implementações independentes e incompatíveis.

O motor deve ser capaz de representar e resolver corretamente:

- Efeitos obrigatórios.
- Efeitos opcionais.
- Efeitos passivos.
- Efeitos contínuos.
- Efeitos condicionais.
- Efeitos de substituição.
- Prevenção e redução de perdas.
- Interrupções.
- Reações.
- Janelas de ativação.
- Efeitos simultâneos.
- Escolhas de ordem de resolução.
- Custos adicionais.
- Custos alternativos.
- Sacrifício e descarte.
- Exaustão e recuperação.
- Limites por ação, teste, turno, rodada e partida.
- Escolha de alvos.
- Escolhas de outros jogadores.
- Modificadores temporários e permanentes.
- Efeitos em cadeia.
- Transformações de cartas.
- Alterações temporárias das regras.
- Resolução de conflitos entre regras e textos de cartas.

Preserve a fila serializável de decisões.

Uma partida deve poder ser salva, interrompida e retomada durante qualquer decisão relevante, sem duplicar efeitos, cobranças, recompensas ou sorteios.

Evite reformulações arquiteturais desnecessárias. Faça mudanças incrementais e compatíveis com o projeto atual.

## 6. Investigadores e bens iniciais

Audite individualmente todos os investigadores e respectivos bens iniciais de todas as expansões.

A base anteriormente registrada contém:

- 36 investigadores.
- 107 bens iniciais.

Confira os números atuais diretamente no acervo.

Para cada investigador, valide:

- Preparação inicial.
- Alternativas de bens iniciais.
- Atributos.
- Habilidades exclusivas.
- Restrições.
- Ações adicionais.
- Reações.
- Passivas.
- Modificadores.
- Interações com testes.
- Interações com monstros.
- Interações com outros investigadores.
- Exceções às regras gerais.
- Limites de ativação.
- Ativações durante turnos de terceiros.
- Persistência das habilidades após reconexão.
- Consequências de ser devorado.

Revise especialmente as implementações complexas já existentes, incluindo Patrice, Tommy, Agnes, Charlie, Stella, Calvin, Molly Maxwell, Andarilho e Cobrando Favores.

Não considere uma carta automatizada apenas porque aparece na interface ou possui uma descrição.

## 7. Automação das demais cartas

Após estabilizar os mecanismos fundamentais, avance sobre todas as cartas que não sejam cartas específicas de cenário ou códice.

Inclua, conforme o acervo existente:

- Itens.
- Feitiços.
- Aliados.
- Talentos.
- Condições.
- Bens iniciais.
- Cartas especiais.
- Pactos.
- Rumores.
- Manchetes.
- Encontros comuns.
- Encontros de rua.
- Eventos compatíveis com Azathoth.
- Anomalias utilizadas pelo cenário.
- Demais cartas e componentes elegíveis.

Verifique a integração com a base de conhecimento e os programas compilados de encontros.

Não habilite conteúdo de outros cenários de maneira que prejudique a composição oficial de Azathoth.

## 8. Sistema de oportunidades de ativação

Aprimore o sistema que identifica oportunidades de utilização das cartas.

O motor deve avaliar continuamente as possibilidades reais do investigador, considerando o momento da partida, os custos, a disponibilidade, as restrições e os efeitos ativos.

Exemplo:

Quando um investigador possuir a Cigarreira da Sorte, o jogo deve identificar a janela apropriada de utilização e oferecer a ativação conforme o texto real da carta.

Aplique o mesmo princípio a todas as habilidades elegíveis.

O sistema deve:

- Avisar quando uma ativação estiver disponível.
- Explicar seu efeito e custo.
- Oferecer confirmação ou recusa.
- Impedir cobranças duplicadas.
- Evitar notificações repetitivas.
- Respeitar informações privadas.
- Reavaliar a disponibilidade quando o estado mudar.
- Permitir decisões durante o turno de outros jogadores quando as regras autorizarem.
- Diferenciar efeitos obrigatórios, opcionais e passivos.

## 9. Dano, horror, derrota e alocação

Audite profundamente:

- Dano direto e indireto.
- Horror direto e indireto.
- Alocação em aliados.
- Alocação em itens elegíveis.
- Limites de vida e sanidade.
- Prevenção e redução.
- Efeitos de substituição.
- Sacrifício de aliados.
- Derrota simultânea.
- Habilidades ativadas por perdas.
- Consequências de ser devorado.
- Intervenções de outros investigadores.
- Ordem de resolução.
- Persistência de escolhas pendentes.

Implemente testes específicos para combinações de cartas que alterem essas regras.

## 10. Validação de ações e regras personalizadas

Preserve e aperfeiçoe o mecanismo existente de detecção de movimentos e ações potencialmente inválidos.

Quando uma ação contrariar uma regra:

- Identifique a causa.
- Explique claramente ao jogador.
- Permita cancelar.
- Permita confirmar conscientemente a exceção quando aplicável.
- Registre a exceção no histórico.

As exceções de regras da mesa não podem permitir violação da identidade de jogadores, acesso a informações privadas, corrupção do estado ou manipulação indevida de sessões.

Garanta que cartas e habilidades capazes de alterar as regras sejam consideradas antes de emitir um alerta.

## 11. Preparação para inteligência artificial futura

O conhecimento desenvolvido será utilizado futuramente por:

- Arkham Horror Web.
- Versão desktop em Tauri.
- Mod do Tabletop Simulator.
- Investigadores controlados por inteligência artificial.
- Simuladores de partidas.

Preserve e amplie a possibilidade de:

- Consultar ações legais.
- Enumerar alternativas.
- Consultar custos.
- Simular comandos.
- Avaliar consequências.
- Clonar estados.
- Reproduzir sorteios.
- Resolver decisões programaticamente.
- Determinar informações disponíveis para cada investigador.

Não implemente o bot completo nesta etapa.

Garanta que futuras simulações possam utilizar o motor existente sem depender da interface gráfica e sem acessar informações ocultas indevidamente.

## 12. Compatibilidade com Tauri

Leia e respeite ARCHITECTURE.md, CORE_API.md e TAURI_MIGRATION.md.

Toda implementação nova deve preservar a futura migração.

- Mantenha a lógica de regras independente da interface.
- Evite dependências desnecessárias do navegador.
- Preserve o protocolo de comandos.
- Mantenha o estado serializável.
- Preserve a reprodução determinística.
- Separe recursos de plataforma das regras.
- Evite caminhos absolutos específicos da máquina.
- Preserve a compatibilidade com os saves.

Não inicie ainda a construção do aplicativo desktop.
Não reescreva o motor inteiro em Rust.
Não instale Tauri apenas para esta etapa.

## 13. Matriz de cobertura real

Localize a matriz de cobertura existente e atualize-a.

Se ela ainda não possuir granularidade suficiente, amplie-a ou crie um complemento estruturado, preferencialmente JSON acompanhado de um resumo Markdown.

Cada carta deverá possuir, quando aplicável:

- Identificador original.
- Nome.
- Expansão.
- Categoria.
- Texto de referência ou indicação da fonte existente.
- Efeitos identificados.
- Condições de ativação.
- Custos.
- Restrições.
- Implementação correspondente.
- Testes existentes.
- Interações relevantes.
- Pendências.
- Grau de automação.

Utilize estados objetivos, como:

- Catalogada.
- Interpretada.
- Parcialmente implementada.
- Implementada.
- Testada individualmente.
- Testada em integração.
- Validada no navegador.
- Pendente de interpretação.

Não invente percentuais de conclusão.

Não considere a execução sem erros como comprovação de que o comportamento está correto.

Diferencie claramente cobertura de dados, cobertura de implementação e cobertura de testes.

## 14. Fidelidade às regras

Adote como referências principais:

- Cartas originais do acervo.
- Imagens das cartas.
- Manuais oficiais disponíveis.
- Guia de referência.
- Erratas aplicáveis.
- Cérebro compilado do projeto.
- Decisões anteriormente documentadas.
- Comportamento intencional do meu mod do Tabletop Simulator.

Ao identificar divergências, investigue a origem.

Não assuma automaticamente que o código atual, o cérebro ou uma transcrição estejam corretos.

Registre ambiguidades e decisões interpretativas em REGRAS_BOT.md e na documentação apropriada.

Não altere silenciosamente o significado das cartas.

## 15. Uso dos três MCPs e testes obrigatórios

### Context7 — documentação das bibliotecas

Confira as versões instaladas no projeto e o ambiente de execução. Use `resolve-library-id` para identificar a biblioteca e `query-docs` para consultar a API relevante. Prefira documentação da versão instalada. Se a versão exata estiver indisponível, confirme a compatibilidade no código local ou na documentação oficial. Reaproveite as consultas durante o lote.

No primeiro lote, confira como o Playwright Test mantém dois contextos independentes e aguarda atualizações da interface sem pausas fixas. Aplique o resultado ao teste da reserva se houver uma lacuna nos testes existentes.

### GitHub MCP — pesquisa pública em modo somente leitura

Use `search_code`, `get_file_contents`, `search_issues` e `issue_read` conforme a necessidade. Priorize repositórios oficiais, exemplos e testes da versão instalada. Para o primeiro lote, confira um exemplo oficial de isolamento de sessões no Playwright e compare com os testes multiplayer do projeto. Investigue problemas conhecidos quando houver falhas reproduzíveis. Verifique a licença antes de reutilizar código.

O servidor local usa OAuth. Se o navegador solicitar autorização, avise o usuário e deixe a decisão com ele. Prossiga com o trabalho independente enquanto aguarda. Não solicite tokens, não compartilhe URLs de autorização e não altere permissões. Mantenha os commits no Git local.

### Playwright MCP — inspeção da partida

Abra o jogo local com banco de testes isolado. Confirme o endereço e a porta do servidor em execução. Use `browser_navigate`, `browser_snapshot` e as ferramentas de interação para reproduzir o fluxo do jogador. Inspecione o console e capture imagens locais dos estados relevantes. Consulte o esquema atual das ferramentas antes de enviar argumentos.

No primeiro lote, acompanhe um monstro encoberto da reserva antes e depois do engajamento. Verifique o verso, a revelação no momento correto, a ordem das reações e os efeitos após recarregar. Use Playwright Test com dois contextos independentes para conferir o que cada assento pode ver. Complemente os testes existentes com verificações de resultados que ainda faltarem. Não use partidas reais nem publique capturas.

### Registro e alternativas

Envie aos serviços externos apenas consultas técnicas públicas. Preserve localmente o acervo, o código privado, os saves, os identificadores de sessão e as credenciais. As regras do jogo seguem as fontes da seção 14.

Se um MCP estiver indisponível, use documentação oficial, código local ou Playwright Test conforme a tarefa. Registre no PROGRESS.md quais ferramentas efetivamente usou, fontes relevantes, evidências, falhas e verificações pendentes. Não altere a configuração do perfil para contornar uma falha.

### Testes de regressão

Execute, conforme aplicável:

npm.cmd test
npm.cmd run e2e
npm.cmd run browser

Durante o desenvolvimento:

- Execute testes focados após cada alteração relevante.
- Crie testes de regressão para problemas encontrados.
- Teste resultados positivos e negativos.
- Teste recusa e cancelamento.
- Teste custos insuficientes.
- Teste escolhas simultâneas.
- Teste reconexão.
- Teste desfazer.
- Teste múltiplos investigadores.
- Teste privacidade entre jogadores.
- Teste casos extremos.
- Teste reprodução determinística.

Nos testes de navegador, utilize múltiplos contextos quando necessário.

Inspecione erros de console, capturas de tela, comportamento dos painéis e sincronização.

Corrija regressões antes de considerar uma etapa concluída.

## 16. Gerenciamento dos créditos do Astra 6.3

Priorize o trabalho que realmente exige raciocínio avançado:

1. Interpretação de regras complexas.
2. Identificação de inconsistências semânticas.
3. Interações entre múltiplas cartas.
4. Arquitetura do motor.
5. Resolução de efeitos simultâneos.
6. Persistência e decisões interrompidas.
7. Fidelidade individual das automações.
8. Diagnóstico de bugs difíceis.
9. Elaboração de testes capazes de identificar erros de comportamento.

Evite desperdiçar contexto e créditos com:

- Leitura repetitiva de arquivos já compreendidos.
- Impressão integral de bancos JSON gigantes.
- Reexecução desnecessária de suítes completas.
- Reformatação cosmética.
- Refatorações sem benefício concreto.
- Reconstrução de dados já compilados.
- Melhorias exclusivamente estéticas.
- Relatórios excessivamente extensos durante a execução.

Utilize scripts locais para auditorias massivas e comparações estruturadas.

Registre separadamente tarefas simples que poderão ser executadas posteriormente por modelos mais econômicos.

Não reduza a qualidade das validações para economizar créditos.

## 17. Segurança e preservação do projeto

- Utilize commits locais incrementais e descritivos.
- Preserve alterações de outros agentes.
- Não execute git reset destrutivo.
- Não descarte arquivos não rastreados.
- Não faça push.
- Não publique o projeto.
- Não exponha o acervo privado.
- Não altere credenciais.
- Não modifique a configuração da MiraiAPI.
- Não altere o AGENTS.md.
- Não modifique o mod do Tabletop Simulator nesta sessão.
- Não comprometa o trabalho paralelo de outros agentes.
- Não adicione imagens, modelos, saves ou dados privados ao Git.

## 18. Continuidade e PROGRESS.md

Mantenha PROGRESS.md atualizado ao concluir cada etapa significativa.

Registre:

- Data e horário.
- Objetivo da etapa.
- Implementações realizadas.
- Arquivos alterados.
- Decisões técnicas.
- Regras aprendidas.
- Problemas encontrados.
- Problemas resolvidos.
- Pendências.
- Testes executados.
- Resultados.
- Commits locais.
- Próximo passo exato.

Antes de uma compactação de contexto, sempre que possível, atualize o registro.

Após uma compactação, consulte o registro e prossiga do ponto em que parou.

Mantenha uma lista de tarefas suficientemente detalhada para que outra instância possa continuar sem duplicar esforços.

## 19. Autonomia de execução

Você está autorizado a prosseguir autonomamente com o desenvolvimento dentro deste escopo.

Não interrompa a execução apenas para apresentar um plano.
Não encerre após concluir uma única carta.
Não encerre após concluir um único lote.
Não me solicite confirmação para decisões rotineiras de implementação.
Não considere a aprovação das suítes existentes como conclusão automática de todo o trabalho.

Trabalhe em lotes coerentes, valide cada lote, registre o progresso e avance para o próximo.

Se encontrar um bloqueio em uma carta, documente-o e prossiga com as demais tarefas independentes.

Continue enquanto houver trabalho concreto de alta complexidade dentro do escopo, disponibilidade de contexto e autorização.

Quando as tarefas que realmente justificam o Astra 6.3 High estiverem concluídas, apresente um relatório contendo:

- O que foi efetivamente concluído.
- O que continua pendente.
- A cobertura real das automações.
- As limitações existentes.
- Os testes executados.
- As tarefas que podem ser delegadas a modelos mais econômicos.
- O próximo ponto recomendado de retomada.

Comece agora pela auditoria da continuidade e pela validação semântica individual dos monstros da reserva, conforme registrado no PROGRESS.md.
