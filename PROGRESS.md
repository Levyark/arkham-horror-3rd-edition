# Progresso · Arkham Experimental

Atualização de 14/12/2026. Leia primeiro este arquivo, depois [HANDOFF.md](HANDOFF.md), [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md) e [ROADMAP.md](ROADMAP.md). Confira `git status -sb`, o último commit e a seção de retomada antes de editar. Ao fechar uma etapa, registre aqui o resultado observado, pendências e próxima ação.

## Etapas concluídas

| Commit local | Entrega | Validação registrada |
|---|---|---|
| aa80771 e 8a70b53 | Mesa local, correção do códice, decisões, danos em aliados, espaço instável, áudio e atalhos | 34 testes e fluxo de navegador |
| 4b2de98 | Catálogo ampliado, escolhas de preparação, fila de efeitos, duração e prévia com mãos | 40 testes do motor |
| 74085c5 | Quatro rumores, vida de elite e acerto de contas | 43 testes do motor |
| f07b204 | Agnes em GLB, dados animados, histórico, tempo e desfazer | Chrome, Playwright MCP, Playwright Test e inspeção no Blender |
| a4b5c4c | Reações cooperativas, condições, dupla face de Agatha, Observador e outros bens | 55 testes do motor e dois cenários Playwright Test |

## Estado e decisões

- Azathoth se Aproxima permanece como cenário principal. A automação é parcial. A matriz de regras registra o escopo por investigador e referências.
- Arquivos privados conferidos após a interrupção. O catálogo contém 32 fichas, 99 bens, 385 cartas e 65 páginas. O GLB de Agnes ocupa 3.603.496 bytes. A importação e a conversão já foram feitas nesta máquina.
- O servidor em Node.js valida resultados, mãos e custos. A prévia usa uma cópia privada da partida. A fila serializável aguarda o jogador responsável. O cliente Three.js representa o resultado recebido.
- O anfitrião pode restaurar até 12 estados. O relógio exclui períodos sem conexões. Os testes usam bancos em `artifacts/`. Não usar `private/rooms.sqlite` para ensaios.
- A respiração de Agnes é um ciclo novo. Os cinco clipes do Unity exigem retargeting. Consulte [MINIATURAS.md](MINIATURAS.md). Nenhum dado do mod, banco ou captura entra nos commits.

## Retomada após o limite de uso

- Foram localizadas alterações ainda sem commit em `client/app.js`, `client/board.js` e `tests/browser.js` e a matriz `RULES_IMPLEMENTATION.md` já escrita. Os arquivos foram preservados.
- A última falha confirmada era o arrasto de Jenny durante uma animação. O ajuste cancela a interpolação quando o jogador segura a peça e espera a estabilização antes de medir coordenadas no teste. A execução anterior foi interrompida sem resultado final recuperável.
- A execução retomada de `npm.cmd run browser` no Chrome terminou com código 0. A sala de teste passou pelo arrasto de Jenny, defesa, monstros, encontros, cartas, alocação, explosão, reinício do servidor, retomada, Mito e encerramento. A matriz com as 32 fichas e os quatro rumores foi conferida e incluída no versionamento.

## Pendências e próximas etapas

1. Atualizar os números antigos dos documentos de continuidade e manter as referências de pesquisa junto às decisões técnicas.
2. Ampliar os eventos específicos de Azathoth e os efeitos de cartas que ainda dependem da mesa. Não considerar uma ficha concluída apenas pela seleção.
3. Cobrir desfechos no navegador, seis perfis simultâneos e reconexões em decisões complexas.
