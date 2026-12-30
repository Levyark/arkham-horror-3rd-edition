# Critérios de aceitação · contrato 0.1.0

[Arquitetura](../../CONTRATO_TESTES.md) · [Vetores](vetores.json) · [Piloto Web e cérebro](../faq/piloto.mjs) · [Adaptador Lua](../faq/piloto.lua) · [Resultados históricos](../../PROGRESS.md)

Este documento especifica testes futuros. Os dados de referência expressam o que se espera, inclusive onde o software atual diverge. O relatório do piloto registra o que ocorreu. Uma execução idêntica em JS e Lua pode reprovar o critério.

## Como ler os vetores

- Cada caso parte de mesa nova, dois assentos, regras oficiais, ações disponíveis, duas mãos livres, duas pistas e nenhuma condição, concentração ou uso anterior, salvo indicação do caso. O parceiro fica sem interferência. Em Defender preparar perdição local, uma para Kate e duas para Diana. Em 91500 passar na intervenção anterior, em 91600 aceitar as duas perdições como no piloto. As condições de ataque já estão satisfeitas.
- Os números são referências históricas no espaço de nomes `ahb3.pt11`. São abreviações documentais para o conjunto fechado do piloto. Os adaptadores resolvem cada referência em uma instância específica. Por exemplo, 565013 é Cigarreira da Sorte em PT e 992313 no save EN em uso. Prefixar ação e proficiência com `action.` e `skill.` conforme [termos](../faq/termos.tsv).
- P01–P46 medem o máximo legal. Gerar uma seleção testemunha, executar com aquela seleção e confrontar com o valor de referência. Uma escolha válida de valor inferior continua permitida. A coluna owned representa disponibilidade, não seleção simultânea. As linhas combinadas P37–P42 desafiam custo de mãos e alterações sem novo dado.
- F01–F15 reutilizam o caso indicado em pool. Os nomes curtos são um formato de ensaio, não mensagens de rede. Acrescentar additional antes de preparar. Em testes de face, selecionar os componentes indicados e sem conflito. Em testes negativos de mãos, tentar exatamente select antes de rolar.
- As posições em rolled geram d1, d2 etc., geração zero. score é a contribuição por dado antes da ativação opcional. effective e after são os resultados e contribuições após o efeito solicitado. Na ausência de threshold explícito, usar 5 nestes exemplos. drawsAfterRoll conta novos sorteios físicos após a primeira rolagem. unchanged exige igualdade de estado de jogo, revisão, usos, recursos e dados depois de uma recusa.
- O estado de referência é sempre independente da ordem do arquivo. Comparar eventos por tipo, causa, ordem, controlador, alvo, custo, quantidade, identidade e geração. Normalizar UUIDs por bijeção consistente. Ignorar idioma, animação, carimbo de hora e ordem de chaves. Nunca ordenar a lista de efeitos ou apagar a identidade dos dados para obter paridade.

## Exemplo de decisão e resultado esperados

F01, ataque de Jenny com Espingarda e Cigarreira contra 92100. Determinação 3 menos 1 produz dois dados. A arma ocupa duas mãos e seu bônus de Força não participa. O 6 vale dois sucessos. O 4 continua sendo uma falha. O exemplo começa depois da rolagem, com a janela de manipulação aberta.

```json
{
  "gameId": "g1",
  "commandId": "cmd8",
  "expectedRevision": 12,
  "testId": "t1",
  "kind": "activate",
  "decisionId": "q1",
  "optionId": "o1",
  "payload": {"targets": [{"dieId": "d2", "generation": 0}]}
}
```

Na revisão 12, o1 designa o +1 da cópia de Cigarreira do assento autenticado. O servidor valida q1 e a cópia, registra o uso da rodada e a mudança de d2 de 4 para 5 na mesma transição. Na revisão 13 as faces naturais continuam [6,4], as efetivas são [6,5] e as contribuições [2,1]. O total provisório é 3. A ação aguarda nova decisão ou confirmação. Não emitir dano, espólio ou encerramento por causa desse comando. Repetir cmd8 com o mesmo corpo devolve o recibo. Outro comando da revisão 12 é recusado. O assento alheio não recebe a oferta privada.

## Matriz de conformidade

A coluna Evidência reflete o estado verificado em 30/12/2026 após a conclusão das entregas do contrato `0.1.0` no motor Web e nos cérebros compilados JS/Lua. “Parcial” permanece registrado onde um consumidor stateless não controla sessão/sorteio ao vivo ou onde a validação no Tabletop Simulator físico ainda não foi executada.

| ID | Dado e ação | Resultado exigido | Evidência |
|---|---|---|---|
| A01 | Executar P01–P46 em cada adaptador | Cada máximo tem uma seleção legal que produz a quantidade indicada. Prévia não consome nada. | Aprovado · Web 46/46, JS 46/46, Lua 46/46 (`verificar.mjs`, `validar_acervo_isolado.mjs`, `piloto.mjs`) |
| A02 | P09, P12, P15 com ataque de outra proficiência | Bônus de Força excluído. Ajuste ou 6 duplo continua válido. | Aprovado · Web, JS e Lua (`verificar.mjs`, `piloto.mjs`, `validar_acervo_isolado.mjs`) |
| A03 | P40 e F14–F15 | Máximo 7 com Espingarda em P40. Recusar duas armas incompatíveis e não rolar. | Aprovado · Web, JS e Lua (`P40=7`, `F14–F15` recusando mãos excedidas sem rolar) |
| A04 | P21 e investigador sem valor de proficiência | Conhecimento 1 menos 1 gera um dado. Uma ausência de atributo não recebe piso. | Aprovado · Web, JS e Lua (`P21=1`, `validar_acervo_isolado.mjs`, §491.3b PT e FAQ EN Headline) |
| A05 | Mesmo componente contribui em duas cláusulas. Em seguida, reação filha exige outra mão | Contar a primeira cópia uma vez. Recusar ultrapassar a capacidade ao longo da ação. | Aprovado · Web, JS e Lua (`validar_acervo_isolado.mjs` com mãos comprometidas 0/1/2 e teste filho) |
| F01–F03 | Espingarda e Cigarreira, [6,4], [5,5] e [6,5] | Antes, 2, 2 e 3 sucessos. Depois, 3, 3 e 4. Apenas a primeira lista contém uma falha. Todas admitem +1. | Aprovado · Web (`verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| F04–F06 | Uma face 5, com Gêmeas, Derringer ou Cigarreira | Cada efeito pertinente muda 5 para 6 sem nova rolagem. Repetir com 6 para controle negativo. | Aprovado · Web (`verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| F07–F08 | Kate propõe rerrolar por pista ou Pé de Coelho e escolhe substituir | Um +1, nenhum sorteio adicional, um uso das Anotações. Debitar pista só na primeira origem. | Aprovado · Web (`tests/expansion.test.js`, `verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| F09–F10 | Rex usa Tudo Faz Sentido em Analisar | Um ajuste por dado. Um sucesso em F09, zero em F10. Confirmar falha só após fechar manipulação. Não reaplicar o aviso. | Aprovado · Web (`verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| F11–F13 | Diana ativa com duas perdições locais | Dois índices distintos aceitos, repetido recusado. Pela leitura de referência, um único índice é insuficiente havendo quatro elegíveis. Recusar a habilidade inteira deve ser possível. | Aprovado · Web (`tests/expansion.test.js`, `validacao.mjs`, `verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| R01 | Kate recusa substituir e rerrola um dado | Um sorteio, mesma identidade, geração seguinte. Custos uma vez. O evento posterior não reabre substituição. | Aprovado · Web (`verificar.mjs`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| R02 | Segunda ativação no mesmo limite e nova rodada | Recusar reutilização, permitir após renovar o limite apropriado. Repetir após transferência da mesma cópia. | Aprovado · Web (`tests/faq-conformidade.test.js`, `tests/logica-base-e-motor.test.js`, `validacao.mjs` 38/38) |
| R03 | Gastar concentração de outra proficiência depois de rolar | Rerrolar um dado escolhido sem recalcular o acervo já rolado. | Aprovado · Web (`tests/contrato-integridade.test.js`, `validacao.mjs`) |
| R04 | Engajar antes do ataque e abrir Crucifixo da Zoey | Uma reação antes do ataque em qualquer sentido. Suspender o pai. Se a reação derrotar o alvo, revalidar antes de rolar. | Aprovado · Web (`tests/faq-conformidade.test.js`, `tests/logica-base-e-motor.test.js`, `validacao.mjs`) |
| R05 | Manipulação obrigatória ou escolha pendente | Recusar confirmação prematura. Passar em uma oferta opcional não cancela obrigações. Consequências independentes ocorrem uma vez. | Aprovado · Web (`tests/contrato-m05-m08.test.js`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| R06 | Ataque com dois alvos possíveis e efeitos simultâneos | Aplicar só o modificador do escolhido. Expor escolha legítima de ordem. Não escolher o primeiro alvo por iteração. | Aprovado · Web (`tests/contrato-integridade.test.js`, `validacao.mjs`) |
| R07 | Resultado com sucessos adicionais avulsos e saldo gasto em fases | Não criar face fictícia. Nunca gastar além do saldo. Não converter sucesso automaticamente em dano. | Aprovado · Web (`tests/contrato-m05-m08.test.js`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| R08 | Alterar uma face e depois rerrolar esse dado | Preservar o histórico. Nenhum ajuste instantâneo da geração antiga é aplicado de novo. Recalcular somente modificadores persistentes cabíveis. | Aprovado · Web (`tests/contrato-m05-m08.test.js`), JS e Lua (`validar_manipulacao_isolada.mjs`) |
| M01 | Dois assentos enviam decisões sobre a mesma revisão | Apenas o responsável pode decidir. Uma confirmação válida, um débito e uma revisão. Comando repetido idêntico recupera o recibo. | Aprovado · Web (`tests/contrato-integridade.test.js`, `tests/contrato-faq-ui.spec.js`) |
| M02 | Desconectar antes de rolar, após o sorteio e durante teste filho | Restaurar continuação, decisão, usos e dados. Nenhum sorteio ou efeito duplicado. Repetir com o anfitrião TTS. | Parcial · Aprovado no Web/SQLite (`tests/contrato-integridade.test.js`, `tests/contrato-faq-ui.spec.js`); pendente validação no anfitrião Tabletop Simulator físico |
| M03 | Cliente PT, cliente EN e bot observam a mesma partida | Mesmas escolhas para o mesmo papel e perfil. Ocultar mãos e baralhos privados inclusive em mensagens de erro e simulações. | Aprovado · Web (`tests/contrato-integridade.test.js`, `tests/contrato-m05-m08.test.js`) |
| M04 | Reconstruir a partir de instantâneo e eventos, trocando a ordem das chaves JSON | Estado e ordem semântica equivalentes em JS e Lua. Preservar listas vazias, custo zero, false e identidade de d1/d2. | Aprovado · Web, JS e Lua (`tests/contrato-integridade.test.js`, `revisao/contrato/verificar.mjs` determinístico) |
| M05 | Simular com bot e comparar estado autoritativo antes e depois | Nenhuma alteração de estado ou sorteio real. As opções legais não dependem de informação oculta inacessível. | Aprovado · Web (`server/simulate.js`, `tests/contrato-m05-m08.test.js`) |
| M06 | Componente desconhecido, perfil divergente ou save antigo | Interromper a parte não suportada, informar a causa, preservar a retomada e não executar fallback silencioso. | Aprovado · Web (`tests/contrato-m05-m08.test.js`) |
| M07 | Servidor recebe uma exceção manual | Somente pessoa autorizada e confirmação vigente. Registrar motivo e excluir do treino oficial. Um bot não pode autorizar. | Aprovado · Web (`tests/contrato-m05-m08.test.js`) |
| M08 | Trocar somente o idioma ou incluir carta adicional com operações conhecidas | Reutilizar os mesmos identificadores e transições. A variante autoral não altera uma mesa oficial já aberta. | Aprovado · Web (`server/i18n.js`, `server/resources.js`, `tests/contrato-m05-m08.test.js`) |

## Decisões de borda consolidadas (30/12/2026)

As quatro questões de borda anteriormente em aberto foram fechadas com política uniforme entre Web ([abilities.js](../../server/abilities.js), [decisions.js](../../server/decisions.js)), cérebro JS ([orchestrator.js](../../server/orchestrator.js)) e cérebro Lua ([orquestrador.lua](../../tools/orquestrador.lua)), validadas em [validar_manipulacao_isolada.mjs](validar_manipulacao_isolada.mjs) e [logica-base-e-motor.test.js](../../tests/logica-base-e-motor.test.js):

- **Diana com menos dados elegíveis que perdições (`708500 Conhecimento Obscuro`).** Havendo dados elegíveis (`< 6`) suficientes, exige exatamente `N = perdições` índices distintos (`invalid_target` se parcial ou repetido — F11–F13). Quando houver menos dados elegíveis (`< 6`) do que perdições no espaço, **não extrapola §491.4c (rerrolagem)**; recusa com `unsupported_rule` (`decisao_assistida: true` em JS/Lua e aviso de resolução pela mesa no Web) preservando estado, revisão e uso intactos.
- **Operações com face efetiva acima de 6 (`6 + 1 = 7`).** Sem saturação silenciosa universal: (1) limiares de sucesso (`effectiveFace >= threshold`, ex.: Rex `Tudo Faz Sentido` em `[6, 4]` → `[7, 5]`) preservam a soma aritmética e contam `7` como sucesso; (2) efeitos de `+1` pontual em dado escolhido (`Cigarreira`, `Gêmeas`, `Derringer`, `Conhecimento Obscuro`, `Anotações de Pesquisa`) continuam exigindo alvo `< 6`; (3) gatilhos exatos em `6` (`Espingarda`, `Mágica Verdadeira`) testam `effectiveFace === 6`, contam apenas `1` sucesso pelo limiar em `effectiveFace > 6` e emitem o alerta explícito `face_acima_6_gatilho_exato` (Web, JS e Lua), inclusive sem truncar `Faca de Chefe de Cozinha` com `Math.min(6, ...)`.
- **Conflitos de substituição ou repetição (`em vez de` / `instead`).** Aplicar uma substituição (`708900 Anotações de Pesquisa`, `711600 Cortina de Fumaça`, `Voz da Autoridade`) elimina o evento original: nenhuma reação pós-evento original (`apos_rerrolar_dado`, ex.: `708100 Faca de Chefe`) nem segunda substituição pode encadear sobre o evento eliminado. Tentativas com múltiplas fontes concorrentes no mesmo comando ou sobre evento já substituído são recusadas explicitamente com `unsupported_rule` (`conflito_substituicao`) sem mutação.
- **Teste filho que elimina o alvo (`708200 Crucifixo da Zoey`, `Luz Ofuscante`, `A Fera Interior`, `Perda de Vigor`).** Revalidação obrigatória antes de retomar o pai (`afterEngageAttack` em [decisions.js](../../server/decisions.js) e `resumeTest` em [abilities.js](../../server/abilities.js)): se o alvo tiver sido derrotado ou removido antes da rolagem do ataque pai, a automação encerra o ataque pai de forma limpa sem abrir rolagem fantasma nem travar `g.suspended`, mantém consumidos a ação iniciada e os custos já pagos do teste filho (§401/§403) e registra o encerramento no histórico (`g.log`).

## Condições de liberação

1. Reproduzir a linha de base com `node revisao/faq/piloto.mjs` (`artifacts/faq-piloto.json`) e o verificador oficial com `node revisao/contrato/verificar.mjs` (`artifacts/contrato-testes.json`, saída determinística).
2. Para cada família habilitada, exigir todos os exemplos pertinentes aprovados independentemente em cada consumidor e comparar também as sequências de decisões, custos e efeitos. Não aceitar apenas diferença final zero se os eventos forem incorretos.
3. Executar controles de privacidade, repetição de comandos, reconexão e gravação com duas pessoas e um bot leitor. Testar TTS real antes de declarar o adaptador físico (`M02`) aprovado. Um resultado de Lua local só atesta o módulo usado.
4. Executar regressão focada e suíte completa (`npm.cmd test`, `revisao/faq/validacao.mjs`, `tests/reserva-sol/*.test.js`, `revisao/contrato/validar_*.mjs`, `tools/test_*.py` e `lua tools/test_tabletop.lua`). Não ocultar falhas com mudanças artificiais de expectativas. Registrar qualquer caso excluído por regra pendente (`Nathaniel Cho` e `Bob Jenkins` fora de novos casos até nova orientação).
5. Confirmar recuperação a partir de cópia isolada (`python tools/gerar_base.py --trocar` / `--restaurar`) e versionamento por partida (`CONTRACT_VERSION` + `CONTENT_VERSION`) antes de substituir o caminho atual. Registrar resultados, fontes e revisões no PROGRESS.md. Nenhum item novo desta matriz é considerado aprovado apenas por estar documentado.
