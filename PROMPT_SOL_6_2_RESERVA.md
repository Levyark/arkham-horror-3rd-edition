# Sol 6.2 — testes individuais da reserva de Azathoth

Execute **um único lote de cinco IDs distintos por sessão**. Se restarem menos de cinco, processe só os restantes. Entregue testes executáveis e um registro curto. Pare ao fechar o lote, mesmo que haja mais créditos. A próxima sessão usará este mesmo arquivo.

## Isolamento

Na raiz do projeto Windows, confira o diretório e o Git. Respeite as instruções locais aplicáveis. Outros agentes trabalham aqui. Escreva **apenas** em `tests/reserva-sol/`, incluindo `PROGRESS_TESTES.md`, um arquivo `lote-NN.test.js` por lote e, se necessário, um auxiliar local compartilhado. Preserve tudo que já existir. Se o mesmo lote estiver em execução por outro agente, pare e avise.

Não modifique o motor, o cérebro, o cliente, os dados privados, as cartas, o gerador da matriz, os testes existentes, o mod, os arquivos de configuração ou o PROGRESS.md compartilhado. Não instale dependências, altere o Git, publique dados ou interfira em processos de terceiros. O subdiretório mantém os diagnósticos separados da suíte padrão `tests/*.test.js` até revisão.

## Escolha do lote

Leia primeiro o fim de `tests/reserva-sol/PROGRESS_TESTES.md`, se existir. Retome o lote incompleto antes de abrir outro. Confira os arquivos presentes para não sobrescrever trabalho caso o registro esteja atrasado. Se for o primeiro lote, use a fila abaixo, definida no diagnóstico do Terra.

| ID TTS | Comportamento a conferir na fonte e testar |
| --- | --- |
| 91700 | Conversão em aliado, sigilo e remoção de perdição ao receber horror. |
| 92300 | Condição após engajamento. Priorize o fim do turno e o custo de descarte, pois a transformação já tem teste. |
| 24200 | Alocação de dano em itens elegíveis, capacidade e destino do excedente. |
| 954200 | Penalidade de dados enquanto engajado e controles sem engajamento e em teste livre. |
| 23800 | Recompensa após derrota, destinatário do item 43300 e destino do monstro avulso. |

Nos lotes seguintes, filtre `artifacts/matriz-monstros-reserva.json` por script local em memória, usando `registros` e `tts`. Exclua IDs já tratados no registro, inclusive os bloqueados com motivo. Priorize habilidades estruturadas com efeitos ainda sem asserção específica, depois as demais lacunas. Desempate por ID numérico crescente. Diferencie faces com verso compartilhado. Só teste perfis sem habilidade estruturada quando a fonte sustentar uma expectativa específica. Não conte ausência de dados como ausência de efeito. Pare quando a fila acabar.

## Execução econômica

1. Agrupe leituras. Extraia só as linhas dos cinco IDs, as respectivas definições de `world.monstros` em `server/library.js` e trechos pertinentes de `tests/library-web.test.js` como `specimen`, decisões e testes de Poltergeist e Andarilho. Evite importar um arquivo de testes que registre toda a suíte. Reutilize os auxiliares locais dos lotes anteriores.
2. Use a matriz como índice. Confirme os resultados esperados no texto da carta, nas regras e no cérebro local. Consulte apenas a face necessária se houver dúvida. Documente ambiguidades sem inventar regras. Não derive o resultado esperado da própria função testada.
3. Escreva testes com `node:test` e `node:assert/strict`. Identifique ID, efeito e condição no título. Use partidas isoladas em memória, comandos reais do motor e resultados determinísticos. Controle apenas a preparação e a aleatoriedade necessária. Não simule a habilidade testada. Verifique mudanças exatas antes e depois, momento do efeito, custo e destinatário. Inclua um controle negativo relevante por ID quando aplicável. Para escolhas, valide opções e assento. Para sigilo, compare as vistas. Para retomada, serialize e recarregue a decisão e confira que o efeito ocorre uma só vez.
4. Execute apenas `node --test tests/reserva-sol/lote-01.test.js`, ajustando o número ao lote. Aguarde a conclusão numa chamada. Corrija defeitos nos próprios testes e repita apenas se necessário. Se o motor divergir da regra confirmada, preserve o teste que reproduz a falha, registre esperado e observado e siga adiante. Não afrouxe as asserções, não marque falhas como aprovadas e não corrija o motor.
5. Economize as chamadas do modelo. Não leia históricos, JSONs ou documentos inteiros. Não refaça a auditoria, não regenere a matriz nem rode suítes completas, navegador, MCPs, pesquisas externas ou subagentes. Limite as saídas a resumos e trechos de falha. Se um obstáculo persistir após duas tentativas de diagnóstico, registre-o e avance. Se houver interrupção, salve o estado parcial.

## Encerramento obrigatório

Registre em `tests/reserva-sol/PROGRESS_TESTES.md` o número do lote, data, IDs, fontes e efeitos verificados, comando executado, totais de testes aprovados, falhos e bloqueados, divergências e próximos IDs. Distinga falha do motor, defeito do teste e interpretação pendente. Não copie cartas ou segredos. Confira que só criou ou editou seus próprios arquivos. Responda com um resumo curto e pare. Não inicie o lote seguinte nesta sessão.
