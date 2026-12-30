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

A coluna Evidência identifica o ponto de partida de 30/12/2026. “Novo” significa que a validação do contrato ainda precisa ser implementada. “Parcial” significa que existe ao menos um controle local sem garantia de cobertura entre todos os consumidores.

| ID | Dado e ação | Resultado exigido | Evidência |
|---|---|---|---|
| A01 | Executar P01–P46 em cada adaptador | Cada máximo tem uma seleção legal que produz a quantidade indicada. Prévia não consome nada. | Web 46/46, cérebros 20/46 cada |
| A02 | P09, P12, P15 com ataque de outra proficiência | Bônus de Força excluído. Ajuste ou 6 duplo continua válido. | Piloto Web |
| A03 | P40 e F14–F15 | Máximo 7 com Espingarda em P40. Recusar duas armas incompatíveis e não rolar. | Máximo dos cérebros 12 em P40 |
| A04 | P21 e investigador sem valor de proficiência | Conhecimento 1 menos 1 gera um dado. Uma ausência de atributo não recebe piso. | Parcial, §491.3b PT e FAQ EN Headline |
| A05 | Mesmo componente contribui em duas cláusulas. Em seguida, reação filha exige outra mão | Contar a primeira cópia uma vez. Recusar ultrapassar a capacidade ao longo da ação. | Lote 52, falta ensaio entre adaptadores |
| F01–F03 | Espingarda e Cigarreira, [6,4], [5,5] e [6,5] | Antes, 2, 2 e 3 sucessos. Depois, 3, 3 e 4. Apenas a primeira lista contém uma falha. Todas admitem +1. | Pós-teste compartilhado omitiu a oferta |
| F04–F06 | Uma face 5, com Gêmeas, Derringer ou Cigarreira | Cada efeito pertinente muda 5 para 6 sem nova rolagem. Repetir com 6 para controle negativo. | Despacho direto e pós-teste divergem |
| F07–F08 | Kate propõe rerrolar por pista ou Pé de Coelho e escolhe substituir | Um +1, nenhum sorteio adicional, um uso das Anotações. Debitar pista só na primeira origem. | Web recusa a segunda origem |
| F09–F10 | Rex usa Tudo Faz Sentido em Analisar | Um ajuste por dado. Um sucesso em F09, zero em F10. Confirmar falha só após fechar manipulação. Não reaplicar o aviso. | Duas janelas no cérebro expõem a operação |
| F11–F13 | Diana ativa com duas perdições locais | Dois índices distintos aceitos, repetido recusado. Pela leitura de referência, um único índice é insuficiente havendo quatro elegíveis. Recusar a habilidade inteira deve ser possível. | Seleção parcial aceita no Web, plano textual até o limite |
| R01 | Kate recusa substituir e rerrola um dado | Um sorteio, mesma identidade, geração seguinte. Custos uma vez. O evento posterior não reabre substituição. | Novo, o alias atual oferece a substituição novamente |
| R02 | Segunda ativação no mesmo limite e nova rodada | Recusar reutilização, permitir após renovar o limite apropriado. Repetir após transferência da mesma cópia. | Parcial, FAQ trade.use |
| R03 | Gastar concentração de outra proficiência depois de rolar | Rerrolar um dado escolhido sem recalcular o acervo já rolado. | Novo, guia PT e FAQ Focus |
| R04 | Engajar antes do ataque e abrir Crucifixo da Zoey | Uma reação antes do ataque em qualquer sentido. Suspender o pai. Se a reação derrotar o alvo, revalidar antes de rolar. | Falhas do lote 52 e dos testes da FAQ |
| R05 | Manipulação obrigatória ou escolha pendente | Recusar confirmação prematura. Passar em uma oferta opcional não cancela obrigações. Consequências independentes ocorrem uma vez. | Novo |
| R06 | Ataque com dois alvos possíveis e efeitos simultâneos | Aplicar só o modificador do escolhido. Expor escolha legítima de ordem. Não escolher o primeiro alvo por iteração. | Controle attack.target |
| R07 | Resultado com sucessos adicionais avulsos e saldo gasto em fases | Não criar face fictícia. Nunca gastar além do saldo. Não converter sucesso automaticamente em dano. | Novo |
| R08 | Alterar uma face e depois rerrolar esse dado | Preservar o histórico. Nenhum ajuste instantâneo da geração antiga é aplicado de novo. Recalcular somente modificadores persistentes cabíveis. | Novo |
| M01 | Dois assentos enviam decisões sobre a mesma revisão | Apenas o responsável pode decidir. Uma confirmação válida, um débito e uma revisão. Comando repetido idêntico recupera o recibo. | Novo |
| M02 | Desconectar antes de rolar, após o sorteio e durante teste filho | Restaurar continuação, decisão, usos e dados. Nenhum sorteio ou efeito duplicado. Repetir com o anfitrião TTS. | Novo |
| M03 | Cliente PT, cliente EN e bot observam a mesma partida | Mesmas escolhas para o mesmo papel e perfil. Ocultar mãos e baralhos privados inclusive em mensagens de erro e simulações. | Novo |
| M04 | Reconstruir a partir de instantâneo e eventos, trocando a ordem das chaves JSON | Estado e ordem semântica equivalentes em JS e Lua. Preservar listas vazias, custo zero, false e identidade de d1/d2. | Novo |
| M05 | Simular com bot e comparar estado autoritativo antes e depois | Nenhuma alteração de estado ou sorteio real. As opções legais não dependem de informação oculta inacessível. | Novo |
| M06 | Componente desconhecido, perfil divergente ou save antigo | Interromper a parte não suportada, informar a causa, preservar a retomada e não executar fallback silencioso. | Novo |
| M07 | Servidor recebe uma exceção manual | Somente pessoa autorizada e confirmação vigente. Registrar motivo e excluir do treino oficial. Um bot não pode autorizar. | Novo |
| M08 | Trocar somente o idioma ou incluir carta adicional com operações conhecidas | Reutilizar os mesmos identificadores e transições. A variante autoral não altera uma mesa oficial já aberta. | Novo |

## Decisões pendentes

- **Diana com menos dados elegíveis que perdições.** Não extrapolar a regra de rerrolagem. Exigir fonte ou decisão humana documentada. F13 trata de dados suficientes.
- **Operações com face efetiva acima de 6.** Distinguir o limiar de sucesso de um gatilho que exige exatamente 6. Não inventar regra universal de saturação. Adotar política documentada por efeito antes de automatizar o caso.
- **Conflitos de substituição ou repetição.** Quando duas fontes substituírem a mesma rerrolagem, requerer ordem e compatibilidade comprovadas. Não oferecer ambas em sequência se a primeira eliminou a rerrolagem.
- **Teste filho que elimina o alvo.** Revalidar sempre. Consumo da ação pai e restituição de custos seguem a fonte aplicável. Sem base documental, encerrar a automação naquele ponto com o histórico preservado.

## Condições de liberação

1. Reproduzir a linha de base com `node revisao/faq/piloto.mjs`. O relatório fica em `artifacts/faq-piloto.json`. O comando atual mede a concordância dos campos selecionados e a contagem Web. Ainda não consome estes vetores.
2. Para cada família habilitada, exigir todos os exemplos pertinentes aprovados independentemente em cada consumidor e comparar também as sequências de decisões, custos e efeitos. Não aceitar apenas diferença final zero se os eventos forem incorretos.
3. Executar controles de privacidade, repetição de comandos, reconexão e gravação com duas pessoas e um bot leitor. Testar TTS real antes de declarar o adaptador físico aprovado. Um resultado de Lua local só atesta o módulo usado.
4. Executar regressão focada e suíte completa. Conservar as 13 divergências conhecidas dos ensaios da FAQ como referências individuais até sua solução. Não ocultar falhas com mudanças das expectativas. Registrar qualquer caso excluído por regra pendente.
5. Confirmar recuperação a partir de cópia isolada e desligamento por versão antes de substituir o caminho atual. Registrar resultados, fontes e revisões no PROGRESS.md. Nenhum item novo desta matriz é considerado aprovado apenas por estar documentado.
