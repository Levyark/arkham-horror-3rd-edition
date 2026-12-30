# Previsão do acervo de dados em JS e Lua

**30/12/2026 · Diagnóstico e proposta para o contrato 0.1.0.** Nenhuma alteração de produção. Escopo de P01–P46 e da seleção em F14–F15. [Contrato](../../CONTRATO_TESTES.md) · [Aceitação](ACEITACAO.md) · [Verificador](VERIFICADOR.md) · [Rastreio](rastrear_acervo.py)

## Decisão proposta

Gerar uma única descrição estruturada de cada cláusula, com sua janela, efeito e requisitos. Nos dois consumidores, calcular o máximo a partir de uma seleção que o investigador possa efetivamente usar. Conservar os ajustes de resultado mesmo quando a arma não acrescenta dados à proficiência escolhida. Para P40 isso significa poder escolher a Espingarda, rolar sete dados e ainda ter a oportunidade de usar a Cigarreira.

## Evidência reproduzível

Executar na raiz, com a biblioteca privada local. O primeiro comando imprime a tabela e termina com código 1 pelas divergências conhecidas. Executar o segundo separadamente após confirmar a geração do relatório.

```sh
node revisao/contrato/verificar.mjs
python -B revisao/contrato/rastrear_acervo.py
```

O [rastreio](rastrear_acervo.py) reconstrói em memória os dois pacotes a partir das cartas e dos dados locais. Os objetos coincidiram com `habilidades.json` e `orquestrador.json`, e o texto de `tools/orquestrador.lua` consta no módulo empacotado. O relatório e os vetores precisam ter o mesmo hash de referência. A saída local `artifacts/rastreio-acervo.tsv` discrimina habilidade, tipo, quantidade, mãos, valores medidos e duas hipóteses por caso. O roteiro foi escrito para a estrutura auditada, não para substituir o verificador após uma migração.

| Casos | Origem do excesso | Medido em JS e Lua → sem ajustes de face → com mãos | Referência |
|---|---|---|---|
| P01, P05, P09, P13, P17, P21, P25, P29, P33 | Gêmeas da Jenny | +1 sobre a referência → correto → correto | Conforme alvo |
| P04, P08, P12, P16, P20, P24, P28, P32, P36 | Derringer | +1 sobre a referência → correto → correto | Conforme alvo |
| P37 | Cigarreira | 2 → 1 → 1 | 1 |
| P38 | Gêmeas e Cigarreira | 3 → 1 → 1 | 1 |
| P39 | Gêmeas e Espingarda | 11 → 10 → 7 | 7 |
| P40 | Gêmeas, Espingarda e Cigarreira | 12 → 10 → 7 | 7 |
| P41 | Derringer e Espingarda | 8 → 7 → 7 | 7 |
| P42 | Espingarda e Cigarreira | 8 → 7 → 7 | 7 |
| P43, P44 | Anotações de Pesquisa | 5 → 4 → 4 e 4 → 3 → 3 | 4 e 3 |

A primeira coluna numérica é medida. As demais são simulações aritméticas sobre os mesmos inventários. O diagnóstico isolou primeiro as faces, depois as mãos. Os 26 casos acumulam 34 dados indevidos por cérebro, 28 de ajustes e 6 da soma de armas. P39 e P40 têm ambas as causas. P41 fica numericamente correto após a primeira etapa, mas permitir simultaneamente Derringer e Espingarda ainda exigiria três mãos. A seleção continua sujeita a F15.

Em P40, Jenny tem Força 3 e o alvo 952900 aplica −1. A conta observada é 2 + 3 + 1 + 5 + 1 = 12. Os dois ajustes de face retirados deixam 10. Com duas mãos livres, as escolhas de bônus são 0, 3 ou 5. O máximo é 2 + 5 = 7. A Cigarreira ocupa zero mãos. P39 repete o conflito sem a Cigarreira. Os 20 controles já corretos permanecem iguais na simulação. A comparação completa passa de 20/46 medidos a 44/46 e 46/46 hipotéticos. Esta última cifra não indica aprovação de código novo.

## Onde nasce cada divergência

### Definições e compilação

Conferi o texto local de Face em `biblioteca.json`, os custos e os efeitos estruturados. Os seis componentes centrais preservam a distinção relevante nas definições.

| Definição | Cláusulas a preservar | Mãos |
|---|---|---:|
| [702000 · Gêmeas](../../tools/habilidades_bens.py#L145) | +3 Força no ataque e +1 ao resultado de um dado de ataque, inclusive com outra proficiência | 2 pela cópia |
| [565026 · Derringer](../../tools/habilidades_mercado.py#L358) | +1 ao resultado de um dado de ataque | 1 |
| [565013 · Cigarreira](../../tools/habilidades_mercado.py#L262) | +1 ao resultado de um dado, uma vez por rodada | 0 |
| [708900 · Anotações](../../tools/habilidades_bens.py#L659) | +1 em vez de rerrolar um dado, uma vez por rodada | 0 |
| [565000 · Espingarda](../../tools/habilidades_mercado.py#L139) | +5 Força no ataque e dois sucessos por 6 no ataque | 2 pela cópia |
| [702600 · Datilógrafa](../../tools/habilidades_bens.py#L199) | +4 Força no ataque, controle positivo | 2 |

1. [habilidades_spec.py](../../tools/habilidades_spec.py#L141) verifica os custos de mãos contra o cabeçalho e conserva os efeitos, condições, limites e janelas. O catálogo de [operações](../../tools/operacoes_spec.py#L710) já distingue `somar_dado → alterar_dado` de `bonus_proficiencia` e `rolar_dados_extras → modificar_teste`.
2. A primeira perda ocorre em [orquestrador_spec.py](../../tools/orquestrador_spec.py#L394), linhas 394–428. A linha 403 agrupa `somar_dado` e `rolar_dados_extras` com quantidade inteira positiva. Copia para `bonus_dados` a quantidade de **alvos** do ajuste como se fosse a quantidade de **dados novos**, com proficiência genérica. O resumo conserva ID, ação, proficiência, quantidade e indicador passivo, mas perde custo, janela e condição completa.
3. Das 53 entradas emitidas, 46 provêm de bônus de proficiência, 3 de rolagens extras e 4 desses ajustes. Os outros quatro `somar_dado` têm quantidade simbólica e escapam do ramo inteiro, incluindo Rex e Diana. A expressão regular da linha 420 não encontrou correspondência em nenhum dos oito avisos atuais. Portanto, é um risco de regressão por tradução, sem participação demonstrada nestes 26 casos.
4. [compilar.py](../../tools/compilar.py#L297) produz os pacotes. [tabletop.py](../../tools/tabletop.py#L101) transporta o mesmo índice para `orq_cartas_ativaveis` e incorpora o modelo Lua na linha 193. O JS lê o JSON diretamente. Corrigir arquivos gerados à mão perderia a mudança na próxima geração.

### Cálculo e avisos

[JS](../../server/orchestrator.js#L1177) e [Lua](../../tools/orquestrador.lua#L1159) filtram por ação e proficiência, deduplicam o número TTS e somam as parcelas. Não validam o conjunto de componentes nem comprovam uma escolha realizável. Nos casos P39 e P40, o +3 das Gêmeas permanece ao lado do +5 da Espingarda. Uma simples limitação numérica no total não resolve esse conflito.

**Controle adicional nos dois módulos.** Jenny 701700, ataque contra 952900, apenas 565000, `recursos.maos_max=2`, sem reserva anterior da própria arma. Comparei a prévia com a compilação direta de `565000:tiro_espingarda` em `ao_atacar` com o mesmo estado.

| Mãos já comprometidas por outra fonte | Máximo anunciado | Aviso de tiro | Compilação direta | Máximo exigido pela proposta |
|---:|---:|---|---|---:|
| 0 | 7 | disponível | aceita | 7 |
| 1 | 7 | disponível | custo_insuficiente:maos | 2 |
| 2 | 7 | disponível | custo_insuficiente:maos | 2 |

A previsão monta os avisos sem repassar recursos e estado em [JS](../../server/orchestrator.js#L1270) e [Lua](../../tools/orquestrador.lua#L1271). Já [abilities_engine.js](../../server/abilities_engine.js#L319) e [habilidades.lua](../../tools/habilidades.lua#L367) verificam o custo individual com os recursos presentes. O adaptador atual dos vetores envia `maos_livres=2`. Os avaliadores leem `maos_max` e `maos_usadas`. O padrão de duas livres coincide nos vetores atuais. Para testar outras capacidades, fornecer os campos reais. Repassar os recursos sem validar a combinação ainda deixaria duas armas individualmente válidas disputarem as mesmas mãos.

## Proposta compartilhada

1. **Fonte canônica no gerador.** Gerar uma projeção versionada das cláusulas estruturadas para ambos os destinos. Cada entrada referencia habilidade, índice do efeito, cópia em tempo de execução, operação, janela, proficiências, ação, pré-requisitos, limites, custos e grupo de alternativas. Preferir referências ao catálogo já existente. Separar efeitos de preparação, ajustes de face, substituições, dados extras posteriores e pontuação. Avisos e textos localizados apenas explicam as opções. Uma operação não classificada exige diagnóstico explícito.
2. **Recorte inicial.** Remover da previsão os oito ajustes por tipo, conservando os seus gatilhos e a compilação do +1. Somente quatro estão indevidamente presentes hoje. Impedir que a leitura do aviso os reinsira. Conservar os bônus legítimos sujeitos a proficiência, janela e custo. Manter disponível uma arma com efeito pertinente mesmo quando seu bônus de Força vale zero.
3. **Contexto comum.** Normalizar ator, alvo, proficiência real, recursos, usos, fase, condições e reservas da ação. Dar identidade própria a cada cópia. Preservar a lista antiga de IDs para chamadas sem ambiguidade. Não inventar uma segunda cópia a partir de um ID duplicado. Quando faltar informação para saber se uma opção é legal, indicar o requisito pendente e o limite da previsão.
4. **Escolha por cópia.** Considerar primeiro compromissos já existentes, inclusive em teste filho. Gerar alternativas por componente, descartando combinações incompatíveis. Cobrar as mãos da mesma arma uma vez durante a ação. Validar o conjunto final, incluindo custos concorrentes, condições de mão livre, opções excludentes e capacidade adicional. Calcular a base antes do piso e aplicar o mínimo de um uma única vez por seleção válida. Não transformar proficiência ausente em teste permitido.
5. **Prévia e execução.** Retornar a maior quantidade realizável, a seleção que a produz, justificativa por parcela, mãos ocupadas e opções restantes. Manter `dados_base`, `dados_max` e campos legados durante a migração. Definir o bônus opcional a partir do plano vencedor e registrar separadamente a diferença após o piso. A ordem do inventário não muda o máximo. Mostrar empates e escolhas inferiores válidas sem decidir pelo jogador. Revalidar antes de comprometer custos. Se a busca ficar incompleta, declarar o máximo desconhecido.
6. **Avisos.** Usar as mesmas condições e reservas da seleção na previsão e no despacho. Uma opção depois de rolar pode ser legal mesmo com bônus inicial zero. A configuração que maximiza o acervo não obriga a utilizar essa arma. Não deduzir falhas ou faces a partir do máximo. Manter as falhas de manipulação F01–F13 rastreadas separadamente.

### Riscos adjacentes para testar antes de generalizar

Nenhum destes itens entra na contagem das 26 divergências. São casos identificados nas definições para ampliar a validação.

- 90700 e 711200 representam dados extras condicionais após gastar concentração ou falhar. 703100 tem janela anterior ao teste, duas proficiências possíveis e condição de concentração. Classificar só pelo nome `rolar_dados_extras` seria insuficiente.
- 51500 exige ação e efeito concedido ao destinatário para o próximo teste da rodada. A posse da Enciclopédia não comprova essa concessão.
- 701200 e 709300 têm alternativas de mesma arma, condicionadas à mão livre ou ao espólio do alvo. Não somar as duas variantes. Testar também duas armas de uma mão compatíveis, capacidade ampliada e reservas anteriores.

## Sequência segura de implementação futura

1. Congelar as evidências e acrescentar testes de geração, incluindo a invariância diante de troca de idioma, os quatro ajustes inteiros e os quatro simbólicos. Preparar a nova projeção em paralelo sem mudar a partida. Gerar em pasta separada com [gerar_base.py](../../tools/gerar_base.py) sem promover a saída.
2. Comparar o índice novo de forma isolada e avaliar os dois consumidores com os mesmos vetores. [O carregador JS atual](../../server/orchestrator.js#L25) e [a ponte Lua](ponte.lua) apontam para a biblioteca em uso. Antes de atribuir resultados à candidata, direcionar as leituras de teste à pasta isolada e verificar versão e origem nos dois processos.
3. Exigir 46/46 de proficiência e quantidade em cada destino, seleção legal demonstrável em P39–P42, recusa explícita em F14–F15, concordância no controle de mãos 0/1/2 e preservação das oportunidades de ajuste. Acrescentar controles de ordem inversa, empate, piso, duas cláusulas da mesma cópia e teste filho. Um máximo correto sozinho não aprova a seleção.
4. Comparar com o Web e o relatório anterior, executar regressão focada, Lua e suíte completa. Registrar individualmente as falhas de outras famílias. Não alterar a referência para obter aprovação. Promover somente após revisão do pacote completo com a versão anterior disponível para reversão. Não reavaliar partidas salvas com regras diferentes.
