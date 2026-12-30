# Contrato universal de resolução de testes

**Versão proposta 0.1.0 · 30/12/2026 · especificação para revisão.** Nenhuma interface descrita aqui foi ativada. O motor atual continua sendo a autoridade das partidas. Os nomes em inglês abaixo são identificadores técnicos propostos.

[Critérios de aceitação](revisao/contrato/ACEITACAO.md) · [Exemplos de referência](revisao/contrato/vetores.json) · [Fontes e idiomas](revisao/faq/README.md) · [Decisões de arquitetura](DECISOES-ARQUITETURA.md) · [Migração para Tauri](TAURI_MIGRATION.md)

## 1. Decisão de arquitetura

Uma partida tem **uma autoridade de regras por vez**. Dado o mesmo estado autorizado, a mesma versão de conteúdo, a mesma sequência de decisões e os mesmos sorteios registrados, todos os consumidores devem chegar aos mesmos efeitos observáveis. A especificação define o significado dos dados e a ordem dos efeitos. Cada ambiente pode ter uma implementação local.

| Ambiente | Responsabilidade | Limite |
|---|---|---|
| Web multiplayer | O servidor Node valida, resolve, persiste e distribui vistas por assento. O navegador envia intenções. | Animações, prévias e reconexão não consomem recursos nem sorteiam novamente. |
| Tabletop Simulator | Em partida autônoma o anfitrião usa o adaptador Lua. Ele identifica peças, captura o resultado físico estabilizado e aplica a transição uma vez. | Em mesa ligada ao Web, o anfitrião encaminha intenções e exibe o resultado da autoridade escolhida. Nunca executar ambos os caminhos para o mesmo efeito. |
| Bot | Lê a vista do próprio assento e as alternativas legais. Avalia consequências hipotéticas em cópias isoladas e responde à decisão aberta. | Não lê a ordem de pilhas, resultados futuros, mãos alheias ou o registro privado. Não corrige a mesa, não decide por humanos e não autoriza exceções. |
| Desktop futuro | O adaptador Tauri pode transportar as mesmas mensagens para o processo local. | O domínio independe de DOM, WebSocket, caminhos de arquivo, SQLite, objetos TTS e APIs de Rust. |

O primeiro recorte cobre testes de proficiência, inclusive testes de encontros e habilidades. Aposta, sorteio, rolagem de Pacto e outras rolagens que não são testes não herdam concentração, limite mínimo ou reações de teste sem autorização expressa. A ação ou encontro pai continua responsável pelo propósito do teste e por suas consequências.

## 2. Fontes, conteúdo e identidade

1. Aplicar a errata oficial pertinente à edição. Para interpretações do jogo oficial, seguir a face inglesa corrigida e usar os dois manuais com localização explícita. Preservar a redação impressa PT e EN. Registrar texto divergente, interpretação escolhida, evidência e incerteza separadamente.
2. A ordem básica vem do Guia de Referência PT §§491.1–491.5, ataque de §§403.2–403.7, engajamento de §§441 e 445. Usar também a FAQ EN de 18/09/2020 pp. 1, 3–5 e as imagens dos lotes 52–54. Ver [referências por assunto](revisao/faq/regras.tsv). Por exemplo, §491.3b do Guia PT e §491.3b da FAQ EN são assuntos diferentes.
3. Cada definição usa uma chave estável, revisão e fontes por face e trecho. O adaptador converte identificadores de cada save conforme [o índice bilíngue](revisao/faq/README.md). Para peças duplicadas, guardar origem, edição, pilha e posição quando necessário. O número TTS, o GUID e o nome traduzido isolados são insuficientes.
4. Distinguir definição (`definitionId`), cópia física (`instanceId`), habilidade (`abilityId`), cláusula (`clauseId`) e ativação (`activationId`). Trocar uma carta preserva a identidade da cópia e os usos que a acompanham. Duas cópias válidas não compartilham limites por acidente.
5. Cada partida fixa `contractVersion`, `contentVersion` e `profileId`. O perfil oficial e variantes autorais coexistem com origem explícita. Tradução não muda o perfil. Novas cartas que usam operações existentes precisam apenas de definição, fontes, traduções e exemplos. Operação desconhecida ou evidência inconclusiva impede a automação daquele ramo. Preservar o estado e pedir resolução humana registrada.

## 3. Fronteiras de dados

O transporte canônico é JSON UTF-8. Usar identificadores opacos em texto, inteiros seguros, booleanos, listas densas e objetos de chaves textuais. Omitir opcionais ausentes. Preservar listas vazias como listas inclusive no Lua. A ordem semântica sempre está numa lista explícita. A ordem de chaves de um objeto não decide prioridades. Conservar acentos apenas nos rótulos e nas evidências. O protocolo não envia funções executáveis.

| Operação proposta | Entrada | Saída e garantias |
|---|---|---|
| `preview` | Estado de leitura, ator, origem, alvo e seleção candidata | Planos legais, explicação de cada parcela, bloqueios e máximo atingível com uma seleção testemunha. Sem mutação, reserva ou consumo de aleatoriedade. |
| `project` | Estado confirmado, assento e idioma | Vista filtrada, opções visíveis, proprietário da decisão, revisão e códigos de motivo localizáveis. Não oferece a outro assento os argumentos privados. |
| `submit` | Identidade autenticada pelo adaptador e comando da revisão esperada | Aceite com eventos e nova revisão, recusa tipada sem mutação ou decisão pendente persistida. A autoridade recalcula a legalidade. |
| `reduce` | Estado e evento confirmado | Próximo estado determinístico. Sem sorteio, leitura de relógio, UI ou I/O. |
| `replay` | Instantâneo versionado e eventos posteriores ordenados | Mesmo estado, contadores, ofertas e resultados. Nunca chama a fonte de aleatoriedade. |
| `simulate` | Vista permitida, intenção legal e amostras hipotéticas | Projeções com hipóteses declaradas. Não utiliza a sequência real de sorteios nem altera a revisão. |

### Estado mínimo de um teste

| Grupo | Campos e significado |
|---|---|
| Identidade | `gameId, testId, revision, phase, actionId?, parentTestId?, continuationId, sourceId`. A revisão é da partida. O retorno ao pai aponta para uma continuação serializável. |
| Contexto | `actorId, controllerId, targetIds, actionType?, skillId, origin, timing, profileId`. Registrar separadamente o investigador que testa, o controlador do recurso, o autor de dano e o responsável pela decisão. |
| Preparação | `baseSkill, modifiers[], selectedInstanceIds[], handsByActor, poolBeforeMinimum, poolSize`. Cada modificador traz origem, valor, condição satisfeita e duração. |
| Rolagem | `dice[], rollHistory[], successModifiers[], threshold, ruleRefs[]`. Conservar faces e contribuições individuais, mesmo depois de obter o total. |
| Continuidade | `pendingDecision?, pendingEffects[], suspendedFrames[], usage[], costs[], appliedTriggers[], outcome?`. Ações e testes encadeados precisam sobreviver à gravação. |
| Versões e auditoria | Versões fixadas, sequência de eventos, vínculo de causalidade, comandos aceitos e exceções autorizadas. Referências a fontes nunca dão acesso a imagens ocultas. |

Cada dado possui `dieId` estável no teste, `generation` iniciando em 0, `rolledFace` de 1 a 6, `adjustments[]`, `effectiveFace`, `isSuccess`, `successCount` e estado ativo ou removido. Uma rerrolagem substitui a geração, não a identidade. Um dado extra recebe outro ID. Guardar o histórico de valores anteriores. A interface converte índices de JS e Lua apenas nas bordas. Nunca selecionar um dado por valor ou posição na tela.

### Comandos, eventos e decisões

- Comando comum — `gameId, commandId, expectedRevision, testId, kind, payload`. Ao responder, incluir `decisionId` e `optionId`. Para dados, enviar pares `dieId, generation`. O assento deriva da sessão. Em comandos de abertura a autoridade atribui o novo testId.
- Exemplos de intenção — `select_components`, `request_roll`, `activate`, `propose_reroll`, `choose`, `pass`, `confirm`. O cliente comum não estabelece número de sucessos, bônus, valor de dado nem custo. Um adaptador físico autorizado pode entregar uma observação vinculada ao pedido de rolagem pendente.
- Decisão — `decisionId, ownerIds, mode, eligibleIds, min, max, distinct, optional, reasonCode, continuationId`. Separar recusa da ativação, pagamento e escolha de alvos. Cada opção possui identificador, custo e limites. Uma decisão coletiva segue o protocolo da mesa e registra quem decidiu. Não usar a primeira opção automaticamente em empate.
- Evento privado — `eventId, sequence, revision, kind, testId, causeId, sourceId, payload, visibility`. Exemplos — `pool_locked`, `roll_requested`, `dice_rolled`, `reroll_proposed`, `reroll_replaced`, `face_changed`, `usage_recorded`, `result_confirmed`, `test_closed`. A vista pública é derivada após filtragem.
- Recusas estáveis — `stale_revision`, `not_decider`, `invalid_target`, `hands_exceeded`, `cost_unavailable`, `already_used`, `invalid_window`, `mandatory_pending`, `unsupported_rule`. Cada recusa traz causa traduzível e a revisão corrente. Não revelar o motivo oculto de um adversário ou outro assento.

### Resultado entregue à ação ou ao encontro de origem

O objeto `outcome` contém `testId, continuationId, status, finalRevision, ruleRefs[]`. Somente `status=resolved` inclui `passed, totalSuccesses, contributions[], appliedSuccessModifiers[], spentSuccesses, remainingSuccesses`. Cada contribuição aponta para o dado e sua geração final. Um teste resolvido com zero sucessos é distinto de um teste `interrupted`, que exige `reasonCode` e nenhuma apuração fictícia. Uma espera por decisão humana mantém o teste aberto, sem resultado final.

Na confirmação, congelar a apuração. O efeito de origem recebe o saldo inicial e registra cada gasto com identificador, beneficiário, quantidade e causa. Consultas posteriores projetam o saldo atualizado sem reescrever o evento de confirmação. A soma de gastos e saldo deve permanecer igual ao total. Uma segunda entrega da mesma continuação recupera o registro anterior. O consumidor não dispara de novo as consequências.

## 4. Fluxo normativo

| Etapa | Entrada e saída obrigatória |
|---|---|
| 1 · Contexto | Validar a ação, o local, o alvo e o direito de testar. Resolver engajamento e reações anteriores ao teste. Se uma reação eliminar o alvo, revalidar a continuação antes de rolar. Um teste impossível por ausência de proficiência não vira um teste de um dado. |
| 2 · Preparação | Identificar a proficiência efetivamente testada. Aplicar concentração, modificador da instrução e do alvo e bônus elegíveis. Oferecer componentes, validar mãos e custos e fixar o acervo. |
| 3 · Rolagem | Solicitar uma face por dado, gravar os resultados uma vez e abrir a janela de manipulação. Reproduzir os resultados registrados ao reconectar. |
| 4 · Manipulação | Aplicar efeitos obrigatórios na janela correta. Permitir a ordem que a regra concede ao jogador entre ajustes, rerrolagens e sucessos adicionais. Após cada mudança, recalcular faces, contribuições e opções. Voltar a esta etapa até o encerramento válido. |
| 5 · Apuração | Calcular o resultado provisório com os dados ativos. Fechar somente após resolver obrigações e obter as decisões exigidas. Oferecer eventual janela expressa de substituição do resultado antes da confirmação. |
| 6 · Confirmação | Produzir um único resultado final e as reações de sucesso ou falha cabíveis. O efeito de origem resolve alocação dos sucessos, consequências condicionais e trechos independentes na ordem impressa. Retornar ao pai exatamente uma vez. |

Uma espera pode ocorrer em qualquer etapa. Persistir a etapa, o responsável, a fila e o ponto de retorno. Se uma habilidade abrir outro teste, suspender o pai e conceder identidade própria ao filho. Um comando inválido deixa a espera intacta. Interrupção prevista pela regra encerra com causa explícita. Não presumir falha, restituição de custo ou repetição da ação.

### Acervo e mãos

- Para a seleção legal S, calcular `bruto(S) = proficiência efetiva + soma dos modificadores aplicáveis + dados extras`. Em teste válido comum, `quantidade(S) = max(1, bruto(S))`. O piso entra uma única vez depois da soma. Respeitar substituições específicas documentadas. Um limite técnico não pode reduzir silenciosamente a quantidade permitida pelo guia.
- `base` é a avaliação sem novas escolhas opcionais, preservando obrigações e compromissos anteriores. Se houver escolha obrigatória sem solução única, retornar alternativas em vez de inventar uma base. `máximo` é o maior resultado entre seleções simultaneamente realizáveis. Se a busca for incompleta, marcar como desconhecido. O conjunto que o atinge precisa ser reproduzível. Não presumir que otimizar quantidade seja a melhor jogada.
- Manter o registro de mãos por investigador e pela ação inteira (§491.2c), ou pelo teste se avulso. Padrão de duas mãos, com exceções justificadas. Contar cada componente uma vez por cópia no escopo. Duas cláusulas da mesma arma não ocupam mãos em dobro. Não liberar mãos na passagem a um teste filho da mesma ação.
- Filtrar por cláusula. Um ataque com Conhecimento impede o bônus de Força, mas pode conservar o ajuste das Gêmeas e o 6 duplo da Espingarda. Somente o monstro escolhido fornece o modificador de ataque. Evadir tem regra própria.

### Faces, rerrolagem e sucesso

| Operação | Efeito | Invariante |
|---|---|---|
| `effect.add_dice` | Altera o acervo na preparação | Nunca derivar de um ajuste de face. Um dado concedido após rolar exige instrução própria e novo ID. |
| `effect.modify_die` | Altera o resultado de dado elegível na geração atual | Sem novo sorteio. Preservar a face natural e verificar condições de valor específico sobre o resultado alterado conforme FAQ. |
| `effect.reroll` | Substitui o resultado dos dados escolhidos | Nova geração e sorteio por dado não substituído. Não transportar automaticamente ajustes instantâneos da geração anterior. Reavaliar modificadores contínuos aplicáveis. |
| `effect.add_successes` | Soma ao total na janela permitida | Não cria dado nem transforma a face de uma falha. |
| `effect.score_die` | Define contribuição por dado segundo a carta | Um 6 com Espingarda em ataque vale dois sucessos. Não contar novamente o sucesso básico. |

Os dois últimos identificadores ampliam o vocabulário proposto. A apresentação pode mostrar face natural e ajuste separadamente. O cálculo conserva o resultado aritmético e aplica limites ou equivalências somente quando sustentados pela regra pertinente. Para valor acima da escala e gatilho de face exata sem fonte conclusiva, sinalizar a lacuna. Não converter automaticamente 7 em 6.

1. Calcular as contribuições após cada mudança. O limiar padrão é 5, sujeito a regras como Rex e condições. Distinguir `hasFailedDie`, `hasFaceBelowSix`, `totalSuccesses` e `passed`. Nenhum dos dois primeiros pode ser deduzido apenas dos totais. Uma oferta depende de seus próprios requisitos.
2. Para rerrolar, vincular origem, pagador e dados desejados antes do novo sorteio. Abrir a janela de substituição. Se Kate escolher +1, manter o custo da origem conforme sua redação, registrar a substituição, consumir o uso correspondente e não emitir uma rerrolagem realizada. Se recusar a substituição, prosseguir com o efeito original. Uma notificação posterior nunca reabre a substituição anterior.
3. A regra §491.4c limita a rerrolagem aos dados existentes. Não generalizá-la à seleção de dados para +1. Para Diana, a leitura de referência quando há elegíveis suficientes é escolher exatamente tantos dados distintos quanto as perdições locais, ou recusar toda a habilidade. Se faltarem elegíveis, solicitar decisão assistida até esclarecer a interpretação.
4. Em Analisar, Tudo Faz Sentido é um ajuste obrigatório por resultado aplicável. O aviso antes de rolar não executa a operação. Recalcular após rerrolar sem somar novamente o mesmo +1. Não publicar falha definitiva enquanto restar ajuste obrigatório.
5. A soma das contribuições ativas e dos sucessos avulsos determina o total. No teste comum passa com pelo menos um. Separar total obtido, sucessos gastos e saldo. Não equiparar sucessos a dano antes de resolver o efeito pai.

## 5. Gatilhos, decisões e integridade

Cada cláusula identifica janela, condição, escopo, autor, controlador, alvo, custo, limite, operação, ordem e referência. Quando o mesmo acontecimento chega por dois nomes, normalizar para uma ocorrência. Para deduplicar, usar ocorrência causal, cópia, habilidade, cláusula e escopo pertinente, inclusive dado e geração quando aplicável. Um novo engajamento real ou outra rerrolagem pode abrir uma nova oportunidade. Uma simples renderização não pode.

- Validar seleção, custo e limite juntos antes de comprometer a ativação. Registrar débito e mudança de uso na mesma transição aceita. Se uma regra exige pagamento antes de uma segunda decisão, persistir o pagamento e a continuação. Reconectar não cobra duas vezes. Uma recusa anterior ao compromisso não consome uso.
- Respeitar limites por teste, ação, turno, rodada ou fase. O efeito passivo que já alterou o estado conta como uso para a restrição de troca da FAQ. A mera posse não conta. A transferência não zera o bloqueio.
- Resolver gatilhos simultâneos na ordem permitida, com participantes elegíveis e oportunidades obrigatórias identificadas. Guardar o efeito atual até concluir suas escolhas. Revalidar alvos depois de reações. Se houver ciclo sem avanço, interromper em modo assistido com evidências, sem confirmar resultado fictício.
- Deduplicar comando aceito por partida, assento e commandId antes da verificação de revisão. Mesmo conteúdo recebe o recibo anterior, sem nova mutação. Reutilizar a chave com outro conteúdo é erro. Para novo comando concorrente, aceitar apenas a revisão corrente. Antes de publicar, persistir estado, eventos, recibo e decisão seguinte juntos.
- Após queda, restaurar a decisão e os dados existentes. Uma rolagem física pendente usa um único pedido. Se a observação se perdeu, reconciliar com o anfitrião em vez de gerar novos dados por conta própria. O cliente não recebe a sequência privada de aleatoriedade.
- Separar erro estrutural de exceção de regra. A mesa pode autorizar manualmente uma exceção de jogo quando o perfil permitir. Exigir motivo, confirmação vinculada à revisão e auditoria. Nunca contornar identidade, privacidade, revisão ou integridade. Excluir exceções dos exemplos de treino oficial.

## 6. Implementação futura e reversão

1. Congelar os exemplos e as fontes. Preservar a linha de base do [piloto](revisao/faq/piloto.mjs). A conformidade com a regra e a paridade entre plataformas são verificações independentes.
2. Construir um leitor de definições e adaptadores de entrada em paralelo ao fluxo atual. Os compiladores Python devem gerar as mesmas cláusulas para JS e Lua. Nenhum consumidor deve reconstruir efeitos a partir de texto traduzido. Separar planejamento de execução, especialmente em calcularTeste, despacharEvento e resolverPosTeste e seus equivalentes Lua.
3. Comparar o novo caminho em modo de observação com entradas gravadas. Somente a autoridade atual pode cobrar, sortear, gerar mensagens ou avançar a mesa. O bot começa como leitor de vistas filtradas.
4. Habilitar por família de efeitos e versão de partida após cumprir a matriz. Começar por acervo e mãos, depois alteração de face, substituição de rerrolagem e confirmação. Nunca ativar duas implementações da mesma cláusula. Manter a anterior disponível para novas partidas durante a validação.
5. Sessões salvas continuam presas à versão original. Migrar somente em ponto seguro, com cópia recuperável e validação do histórico. Mudança incompatível exige nova versão e migração explícita. Em regressão, suspender a nova versão para novas sessões e restaurar o último instantâneo compatível para uma sessão afetada com autorização. Não reinterpretar um teste aberto com regras diferentes.

**Fora desta entrega.** O contrato não torna a interface bilíngue, não altera o mod, não implementa um bot e não substitui os 17 ensaios da FAQ. O núcleo deve permitir novas cartas sem alterar as intenções básicas. Um efeito novo que exija semântica inédita precisa de especificação, exemplos e suporte em cada consumidor antes da ativação.
