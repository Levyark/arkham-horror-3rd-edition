# Almas Perdidas / Lost Souls · identificação bilíngue

Em 30/12/2026 foram conferidos os saves Release 1.3 Experimental (Versão 5), EN Fan Update 2.0 (Experimental) e as referências do SQLite PT 1.1. Os seis IDs PT representam quatro números impressos, cada qual presente nas duas pilhas de 12 cartas. A verificação abaixo cobre as quatro posições relevantes de cada pilha. Não altera a quantidade de cartas em jogo.

## Evidência visual e física

Cada célula de posição traz CardID e índice na pilha, começando em zero. As URLs e o índice interno da folha são verificados pelo gerador a partir de [almas.json](almas.json). Todas as imagens são individuais, 1 × 1, índice 0. O verso comum é F2E27D11. Os prefixos na tabela identificam os arquivos originais conferidos no cache.

| Nº | Imagens PT / EN | Caixa PT | Caixa EN | Vizinhanças PT | Vizinhanças EN | Resultado bruto EN_cid |
|---|---|---|---|---|---|---|
| 8 | 6CE2D91F / 13DD7CEA | 560800 @4 | 66300 @1 | 569700 @10 | 66300 @8 | 560800 |
| 9 | 3E2139F4 / FB1C65C0 | 560900 @3 | 66400 @2 | 569600 @3 | 66400 @7 | 560900 |
| 10 | 4EDEA7CF / AA7B6D1A | 992200 @2 | 560900 @3 | 992200 @7 | 569600 @3 | 992200 |
| 11 | 099C0863 / 89D61C99 | 992100 @1 | 560800 @4 | 992100 @8 | 569700 @10 | 992100 |

- Caixa da expansão. Nos dois saves, `ObjectStates/435/ContainedObjects/21/ContainedObjects/{índice}`, GUID da pilha 0f7c70. No SQLite, a raiz histórica é 447.
- Vizinhanças. Nos dois saves, `ObjectStates/437/ContainedObjects/0/ContainedObjects/{índice}`, GUID 203e9d. No SQLite, raiz 449.
- O GUID de carta 569bb9 identifica a nº 11 em PT e a nº 8 em EN. O caminho e o GUID isolados confundiriam as imagens. Validar também DeckIDs, CustomDeck do objeto e da pilha, edição, frente e verso.
- O Lua EN (6705–6710, tabelas 1054–1055, 1063–1064 e 1374–1375) seleciona a identidade impressa correta nos oito casos. Em Vizinhanças as nº 8 e 9 retornam o ID PT da Caixa. O catálogo tem entradas duplicadas com as mesmas imagens e os mesmos três objetos de encounter_sections para 560800/569700 e 560900/569600. As contagens brutas diferentes resultam desses aliases. Não substituir globalmente 992200 no save inglês, onde também identifica um feitiço convertido em 564900.

## Faixas impressas

Conferidas nas duas línguas. A faixa zero remove uma perdição de qualquer espaço da vizinhança no sucesso. A faixa um remove uma do espaço no sucesso ou após pagar. A última remove do espaço e concede um espólio no sucesso. Sem consequência mecânica adicional nas falhas em que a face só traz narrativa.

| Nº | 0 | 1 | 2–3 |
|---|---|---|---|
| 8 | Influência, falha atrasa | Pode ficar Fatigado, sem teste | Determinação −1, até 3, falha 2 horrores |
| 9 | Influência | Conhecimento, falha atrasa | Influência −1, até 3, falha 1 dano |
| 10 | Conhecimento | Influência, fuga narrativa na falha | Determinação −1, 2, falha 2 horrores |
| 11 | Influência | Determinação, falha deixa Amaldiçoado | Influência −1, 2, falha atrasa |

Atenção ao piloto futuro. Nas nº 8 e 9 a operação estruturada usa quantidade 3 sem campo de escolha. O texto integral preserva o limite. O Web converte em cleanse(n) em server/programs.js, executa diretamente em server/encounters.js e seleciona as primeiras n fichas disponíveis em server/abilities.js. Verificar a possibilidade de escolher menos na revisão das regras antes de mudar o motor. Também distinguir o custo de Fatigado de um segundo recebimento da condição na nº 8. Nenhuma falha de partida foi inferida apenas da representação.

## Falha reproduzida na prévia inglesa

A nº 10 inglesa usa `viz_ui=viz_n_0367` nas duas origens. Em EN, Global 48694–48695 define uma URL direta com a frente PT nº 9. Em 39501–39543, show_neighborhood_preview usa essa URL antes de ler CustomDeck. O invólucro em 50141–50146 pode suprimir a imagem no modo automático. Em PT a mesma identificação de prévia corresponde corretamente à nº 9.

Para reproduzir, executar `python revisao/faq/previa_almas.py` com Lua 5.4. O diagnóstico verifica as assinaturas dos saves, extrai as duas funções e a tabela de imagens e fornece objetos locais mínimos. Intercepta o endereço escolhido antes da renderização. Das 16 chamadas, 14 coincidiram e duas divergiram. Em EN 560900 e 569600 a função escolheu 3E2139F4 em vez de AA7B6D1A. Ambos os objetos físicos possuem a frente inglesa correta. O processo devolve código 1 enquanto houver divergência. Não foi executado o cliente TTS. Ao trocar de versão revisar os trechos e os hashes antes de repetir o diagnóstico.

O índice privado usa `face_conferida` apenas para identidade e rótulo. A chave ahb3.lost_souls.N reúne a face, e as ocorrências preservam os IDs físicos, a pilha e as posições. A contagem conciliada não substitui o resultado bruto do Lua. Não aplicar este critério por analogia a outras cartas sem conferir o material correspondente.
