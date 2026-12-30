# Arquitetura do Arkham Horror Web

A mesa Web executa **Azathoth se Aproxima**. A interface usa JavaScript, HTML, CSS e Three.js. Um processo Node.js mantém as regras, as informações privadas e os saves. O cliente desktop é uma etapa futura. As decisões anteriores estão em [DECISOES-ARQUITETURA.md](DECISOES-ARQUITETURA.md).

## Caminho de uma jogada

```text
Tela e tabuleiro → client/platform.js → WebSocket /mesa
                                          ↓
                                    server/main.js
                                          ↓
                                   server/session.js
                                   ↙               ↘
                  preview / apply / view         store.js → SQLite
                            ↓
                  regras Web ↔ brain-web.js ↔ acervo local
```

1. A tela envia uma intenção. O canal transporta objetos JSON, sem guardar regras de combate ou movimento. Consulte [CORE_API.md](CORE_API.md) para os formatos.
2. O servidor de transporte valida a origem e limita tamanho e frequência. A sessão vincula a conexão a um assento. Um mesmo jogador pode se reconectar com seu token.
3. O motor trabalha sobre uma cópia da partida. Uma prévia não consome as ações da sala. O comando confirmado valida novamente o estado e pode solicitar escolhas antes de terminar.
4. O armazenamento grava a partida. A sessão calcula uma vista para cada conexão e envia as diferenças. A fila de decisões é parte do save, inclusive entre a rolagem e a alocação de perdas.
5. O cliente anima as diferenças recebidas. Fechar um painel ou desativar uma animação não resolve uma escolha de jogo.

## Onde implementar mudanças

| Responsabilidade | Arquivos | Regra de manutenção |
| --- | --- | --- |
| Entrada, preferências e arte pública | [platform.js](client/platform.js) | Conservar os nomes das preferências e das salas já salvas. Novos acessos ao transporte passam por este módulo. |
| Tabuleiro e painéis | [app.js](client/app.js), [board.js](client/board.js), [turn.js](client/turn.js), [effects.js](client/effects.js), [presentation.js](client/presentation.js) | Renderizar a vista do assento. Usar IDs de instância e consultar o servidor para fotos privadas. |
| Cartas da mão e aparência | [hand.js](client/hand.js), [visual.css](client/visual.css), [fontes](client/fontes/LICENCAS.md) | `hand.js` anima compra, uso, descarte e reorganização a partir do estado anterior e do novo. `visual.css` vem depois de `styles.css`, muda a aparência e distribui os menus. O conteúdo de cada área sai de `app.js`. |
| Efeitos no tabuleiro | [efeitos](client/efeitos/jogo/ponte.js) | Partem das diferenças entre estados recebidos e nunca decidem regra. Se falharem, a partida segue sem eles. Guia em [LEIA-ME.md](experimental/efeitos-tcg/LEIA-ME.md). |
| HTTP e WebSocket | [main.js](server/main.js) | Manter a lista explícita de arquivos públicos. Nunca expor a pasta privada como diretório estático. |
| Sessão e estado persistido | [session.js](server/session.js), [store.js](server/store.js), [history.js](server/history.js) | Separar credenciais, relógio, presença e histórico de decisões. Gravar antes de difundir. |
| Motor | [engine.js](server/engine.js), [actions.js](server/actions.js), [decisions.js](server/decisions.js) | Validar ações, manter o estado serializável e recalcular alternativas ao confirmar. |
| Cartas | [resources.js](server/resources.js), [abilities.js](server/abilities.js), [windows.js](server/windows.js), [reactions.js](server/reactions.js) | Usar os atributos impressos pelo ID TTS. Conferir custos, alvos, frequência e efeitos em cadeia. |
| Encontros e monstros | [programs.js](server/programs.js), [encounters.js](server/encounters.js), [monsters.js](server/monsters.js), [monster-events.js](server/monster-events.js) | Preservar a ordem das decisões. Uma peça avulsa da reserva permanece separada da pilha de Azathoth. |
| Biblioteca e cérebro | [library.js](server/library.js), [brain-web.js](server/brain-web.js), [paths.js](server/paths.js) | Ler o acervo em modo local. O cérebro planeja efeitos e o Web aplica cada custo e resultado uma vez. |
| Reprodutibilidade | [random.js](server/random.js), [replay.js](server/replay.js) | Usar os sorteios do jogo para dados, peças, embaralhamentos e decisões. Credenciais continuam independentes. |

## Limites atuais

A sessão pode ser exercitada sem HTTP. O motor ainda depende de Node para arquivos, contexto de execução e funções criptográficas. A interface usa DOM e WebGL. Tela cheia, área de transferência, endereço da sala e atalhos ainda têm código de navegador em app.js.

O cérebro v11 produz planos no acervo local. A ponte Web já consulta habilidades, algumas janelas de evento e recompensas. Há também regras específicas do Web. Os scripts Lua do Tabletop compartilham dados e interpretações com o Web, com execução própria. Um bot poderá simular cópias da partida e tomar decisões pela vista autorizada do investigador. Usar a pilha oculta como entrada da estratégia daria ao bot informações indevidas.

## Critérios para uma mudança

- Testar o efeito esperado, inclusive falha, recusa, repetição e custo quando aplicáveis. Salvar e retomar uma escolha pendente.
- Conferir a vista de um segundo assento, as opções, o histórico, as imagens e o comportamento após desfazer.
- Manter o cenário, as pilhas e as partidas anteriores compatíveis. Documentar mudanças no formato do estado e no protocolo separadamente.
- Executar `npm.cmd test`, `npm.cmd run e2e` e `npm.cmd run browser` conforme a área alterada. Registrar resultados e limites em [PROGRESS.md](PROGRESS.md).

Para distribuição, seguir [TAURI_MIGRATION.md](TAURI_MIGRATION.md).
