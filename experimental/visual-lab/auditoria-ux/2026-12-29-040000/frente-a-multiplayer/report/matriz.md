# Frente A · Auditoria de Partida Completa e Multiplayer (6 jogadores)

- **Data**: 2026-12-29
- **Escopo**: **Somente diagnóstico** (nenhum arquivo do jogo alterado). Escrita restrita a `experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-a-multiplayer/`.
- **Ambiente**:
  - SO: Windows (`win32 x64`, PowerShell 5.1) · Node `v26.14.0`
  - Navegador: Google Chrome `159.0.8154.113` via Playwright local (`channel: 'chrome'`, URL normal `/` **sem `/?e2e`**, executando `palco-jogo.js` e `hand.js` reais)
  - **Limitação registrada**: Playwright MCP não estava configurado nesta sessão; toda a automação usou Playwright local Node.js.
  - WebGL2 real: `WebGL 2.0 (OpenGL ES 3.0 Chromium)` · `Google Inc. (Intel)` · `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)`
  - Resolução padrão: `1920×1080`, `devicePixelRatio: 1`, **6 `BrowserContext`s independentes**
- **Cenário e composição obrigatória**:
  - Cenário: `approach_of_azathoth` (**Azathoth se Aproxima**)
  - Opção `Incluir baralhos das expansões` (`#expanded`): **marcada por padrão (`true`)** e mantida ativa em todas as salas (`expanded: true`).
  - Investigadores (exclusão auditada de `nathaniel-cho` e `bob-jenkins`: **`0` ocorrências nos 5 bancos SQLite / 8 salas**):
    - Assento 0 (anfitrião): `Clara` (`agnes-baker`)
    - Assento 1: `Bruno` (`tommy-muldoon`)
    - Assento 2: `Helena` (`stella-clark`)
    - Assento 3: `Lucas` (`mark-harrigan`)
    - Assento 4: `Sofia` (`diana-stanley`)
    - Assento 5: `Mateus` (`rex-murphy`)
- **Privacidade dos relatórios**: nenhum código de sala, chave ou token privado é registrado neste documento ou em `summary.json`.

---

## Comandos reproduzíveis (a partir de `C:\Users\levya\Documents\Arkham Experimental`)

```powershell
# Partida principal completa 6p — Opção B (HOST=127.0.0.1 PORT=0 ARKHAM_DB=.../db/partida-6p-completa.sqlite)
node "experimental\visual-lab\auditoria-ux\2026-12-29-040000\frente-a-multiplayer\scripts\play-6p-completa.mjs"

# Salas auxiliares de eventos raros / decisões simultâneas (db/auxiliar-raros.sqlite)
node "experimental\visual-lab\auditoria-ux\2026-12-29-040000\frente-a-multiplayer\scripts\aux-rare-events.mjs"
```

---

## 1. Partida Completa Real 6p (`db/partida-6p-completa.sqlite` — Opção B)

> **Status**: **CONCLUÍDA até desfecho normal (`Derrota · Caos Cego`)** em **10m29s**, 100% via cliques reais na UI, zero alteração manual no SQLite e `report/server-completa.log` sem erros (`stderr` vazio; encerramento limpo com `SIGTERM`).

- **Cronologia completa (`task-254`, `rev 0 → 159`)**:
  1. **Lobby e Preparação**: 6 contextos abriram `/`, entraram na sala (`online = [0..5]`), escolheram os 6 heróis oficiais e iniciaram a partida (`#expanded = true`, `startBtnRect: { x: 1458, y: 1065, w: 42, h: 62, inViewport: false }`). Cold-start estabilizado antes de medir latência.
  2. **Regressão `DEF-C04`**: os 6 clientes exibiram `Encerrar turno` habilitado (`disabled: false`, `primary wide`), inclusive os 5 fora da vez.
  3. **Reconexão (a) — decisora ativa**: `Helena` (assento 2) recarregou a aba durante `A Trabalho` (`rev 6`). Modal **reabriu automaticamente** com o **mesmo `nonce`**, sem alterar atributos (`statsUnchanged: true`, `autoOpened: true`).
  4. **Reconexão (b) — jogador aguardando**: `Lucas` (assento 3) recarregou a aba enquanto `Helena` mantinha a decisão (`rev 6`). Ressincronizou com `online = 6` e decisão de `Helena` intacta.
  5. **Mecânicas de troca de turno (R1 · Ação)**: `Bruno` pediu a vez → `Clara` recusou (`refuseKeptTurn: true`); `Bruno` pediu novamente → `Clara` aceitou (`acceptTransferredTurn: true`); `Bruno` abriu o modal `Passar a vez temporariamente` e devolveu para `Clara` (`yieldReturnedTurnTo: 0`).
  6. **Rodada 1 · Ação (`rev 35`)**: 6 jogadores agiram (`Coletar recursos`, `Concentrar`) e encerraram turno em ordem (`syncChecks`: `ok: true`, `0 ms`, `0` leaks).
  7. **Rodada 1 · Monstros (`rev 38`)**: ativação guiada com 2 monstros ativos (`syncChecks`: `ok: true`, `0 ms`, `0` leaks).
  8. **Rodada 1 · Encontros (`rev 65`)**: `Clara` abriu `Encontro · Gazeta de Arkham`, fechou com `Fechar ×` e reabriu via `Retomar encontro` (`success: true`, título idêntico). Demais jogadores concluíram encontros reais.
  9. **Rodada 1 · Mito (`rev 93`)**: explosão de portais no `Distrito Comercial`, anomalia surgida (`anomalies: 1`), **Carta #3** acionada via botão real do Códice em `Doom = 3` (`rev 89`, `Cultista em Rua Arborizada 2 · carta 5 adicionada ao códice`). Fim da R1: `Doom = 4`, `Clues = 0`, `doomOnMap = 10`, `monsters = 4`, `codex = ["2:front", "5:front"]`.
  10. **Rodada 2 · Ação (`rev 110`) → Monstros (`rev 116`, `Doom = 5`, `monsters = 4`) → Encontros (`rev 142`)**: todos os 6 jogadores avançaram em ordem com `syncChecks` `100%` OK e `0` leaks.
  11. **Rodada 2 · Mito (`rev 155 → 159`)**: **Carta #5** acionada via Códice em `Doom = 9` (`Cartas #8 e #9` adicionadas, epicentro em `Estação Ferroviária`, perdição e explosão adicionadas ao Mito). No turno de `Mateus`, a perdição atingiu **13/13** e disparou o desfecho normal: **`Derrota · Caos Cego`** (`codex: [2:front, 8:back, 9:back]`, `doomOnMap: 12`, `playersAlive: 6`), exibido de forma idêntica em `Clara` e `Bruno`.
- **Bloqueios `.cenaMapa` medidos em toda a partida**: **`26` bloqueios** entre **`6.710 ms` e `27.119 ms` cada**, totalizando **`420.412 ms` (~7 min)** dos `10m29s` da partida inteira!
- **Erros técnicos em `task-254` e `report/server-completa.log`**: **`0`** console errors, **`0`** page errors, **`0`** HTTP ≥ 400, **`0`** WS errors, **`0`** linhas de `stderr` no servidor.
- **Execuções anteriores preservadas como histórico**:
  - `db/partida-6p-r2-backup.sqlite` / `db/partida-6p.sqlite`: backup da execução `task-196` (R1 completa + R2 início `rev 89`, `15/15` `syncChecks` OK, `14` bloqueios `.cenaMapa` = `184,1 s`; encerrada na R2 pelo seletor do script antigo em `Conhecimento|1` já focado).
  - `db/snapshot-crash-r1.sqlite`: snapshot preservado da execução `task-106` onde houve desconexão `Reconectando à mesa…` (`rev 50`, `A-02` `suspeita`, não reproduzida em `task-128`, `task-196` nem `task-254`).

---

## 2. Matriz de Sincronização, Privacidade e Reconexão (`task-254`, `R1 → Derrota`)

| Fase / Evento | Estado público idêntico (6 clientes) | Latência WS pós-cold-start | Vazamento privado (DOM / WS) | Evidências |
|---|---|---:|---|---|
| **R1 · Fim da Fase de Ação (`rev 35`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [03-r1-acao-clara-inicio.png](../shots/03-r1-acao-clara-inicio.png), [04-r1-acao-bruno-aguardando.png](../shots/04-r1-acao-bruno-aguardando.png) |
| **R1 · Fase dos Monstros (`rev 38`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [10-r1-fase-monstros.png](../shots/10-r1-fase-monstros.png) |
| **R1 · Fase de Encontros (`rev 65`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [06-r1-encontro-aberto.png](../shots/06-r1-encontro-aberto.png), [07-r1-encontro-outro-cliente.png](../shots/07-r1-encontro-outro-cliente.png) |
| **R1 · Fase do Mito + Carta #3 (`rev 93`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [12b-codice-carta3.png](../shots/12b-codice-carta3.png), [12d-r2-mito-ou-anomalia.png](../shots/12d-r2-mito-ou-anomalia.png) |
| **R2 · Fim da Fase de Ação (`rev 110`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [12a-r2-acao.png](../shots/12a-r2-acao.png) |
| **R2 · Fase dos Monstros (`rev 116`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | — |
| **R2 · Fase de Encontros (`rev 142`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | — |
| **R2 · Carta #5 → Desfecho `Derrota · Caos Cego` (`rev 159`)** | `ok` (`6/6`) ✅ | `0 ms` | `0` leaks ✅ | [12c-codice-carta5-futuro.png](../shots/12c-codice-carta5-futuro.png), [13-desfecho-clara.png](../shots/13-desfecho-clara.png), [14-desfecho-outro-cliente.png](../shots/14-desfecho-outro-cliente.png) |
| **Reconexão (a) decisora ativa (`Helena`, `rev 6`)** | `rev 6 → 6`, mesmo `nonce` ✅ | — | `0` leaks ✅ | [08-reconnect-active-decision.png](../shots/08-reconnect-active-decision.png) |
| **Reconexão (b) aguardando (`Lucas`, `rev 6`)** | `rev 6 → 6`, `ownerIntact: true` ✅ | — | `0` leaks ✅ | [09-reconnect-waiting-player.png](../shots/09-reconnect-waiting-player.png) |

*(Total `task-254`: **8/8** `syncChecks` `publicMatch = true`, `syncMaxMs = 0 ms`, `0` leaks. Somado à `task-196`: **23/23** `syncChecks` `ok`, `0` leaks privados.)*

---

## 3. Salas Auxiliares — Eventos Raros e Decisões Simultâneas (`db/auxiliar-raros.sqlite`)

> **Identificação explícita**: estas **4 salas auxiliares** são independentes e **NUNCA** contam como partida completa (preservadas intactas).

| Sala Auxiliar | Cenário testado | Resultado principal | Privacidade / Erros | Capturas / Vídeos |
|---|---|---|---|---|
| **Aux 1** | Regressão `DEF-C04` + disputa simultânea de `Pedir a vez` (`Bruno` & `Helena`; repetido `Helena` & `Lucas`) | `DEF-C04` confirmado `2/2` (`5/5` fora da vez habilitados; clique de `Bruno` gerou WS error `"Aguarde a sua vez"`). Disputa simultânea (`2/2`): **último pedido sobrescreve silenciosamente** `g.turnRequest` sem avisar o solicitante preterido (`loserNotified: false`). | `0` console/page/HTTP; 1 WS error esperado do clique `DEF-C04` | [aux-01-def-c04-bruno-clicou-encerrar.png](../shots/aux-01-def-c04-bruno-clicou-encerrar.png), [aux-02-pedir-a-vez-simultaneo-clara.png](../shots/aux-02-pedir-a-vez-simultaneo-clara.png), [aux-03-pedir-a-vez-simultaneo-bruno.png](../shots/aux-03-pedir-a-vez-simultaneo-bruno.png), [aux-04-pedir-a-vez-simultaneo-helena.png](../shots/aux-04-pedir-a-vez-simultaneo-helena.png), vídeos WebM em `../videos/` |
| **Aux 2** | `Acerto de Contas` (`bag.push(5)`) com 3 `Pacto Obscuro` (`Bruno`, `Helena`, `Lucas`) + reconexão de `Helena` durante pacto de `Bruno` | Líder (`Clara`) escolheu ordem (`Azathoth · cultistas` + 3 pactos). Apenas `Bruno` recebeu `nonce`, `pact` e `options`. `Helena` recarregou sem interromper `Bruno`. Fila retornou ao líder com 3 opções restantes. | **`hostLeak: false`**, **`otherLeak: false`**, `0` erros | [aux-05-reckoning-ordem-lider-clara.png](../shots/aux-05-reckoning-ordem-lider-clara.png), [aux-06-reckoning-aguardando-bruno.png](../shots/aux-06-reckoning-aguardando-bruno.png), [aux-07-reckoning-pacto-privado-bruno.png](../shots/aux-07-reckoning-pacto-privado-bruno.png) |
| **Aux 3** | Clique real em `Encontro` (sem `story.op` guiado) para checagem de `client/turn.js` | Carta comum de encontro ficou em `Mão` (`p.encounter = true`, texto coerente `"Conclua o texto e devolva a carta."`, botão `Retomar encontro`). Texto residual pós-`skip` guiado não ocorreu por sorteio direto nesta sala (`client/turn.js:141-142` mantido como referência de código). | `0` erros | [aux-08-turn-js-apos-skip.png](../shots/aux-08-turn-js-apos-skip.png) |
| **Aux 4** | Fila simultânea de `harm` para 3 investigadores + reconexão do decisor `Bruno` durante `Distribuir perdas` | `Bruno` manteve a decisão após reload e, confirmado no SQLite, sofreu **`Vida 7→6`, `Sanidade 5→4` exatamente 1×**. Fila intercalou com `Qual monstro ativar agora?` (líder `Clara`) preservando `steps: 3`. Modal `Monstros · 2` aberto em `Clara` não exibiu banner interno indicando que `Bruno` travava a mesa. | **`nonOwnerLeak: false`**, `0` erros | [aux-09-harm-simultaneo-ativo.png](../shots/aux-09-harm-simultaneo-ativo.png), [aux-10-harm-simultaneo-aguardando.png](../shots/aux-10-harm-simultaneo-aguardando.png) |

---

## 4. Lista Consolidada de Achados

| ID | Gravidade | Categoria | Frequência | Resolução | Jogador afetado | Resumo | Evidências |
|---|---|---|---|---|---|---|---|
| **A-01** | **P1** | `falha confirmada` | **`26/26` na partida completa R1–R2** (`task-254`) + `14/14` em `task-196` + timeout `>30 s` em `task-128` | `1920×1080` | Todos | `.cenaMapa #modal { opacity:0; pointer-events:none }` (`client/efeitos/jogo/palco.css:15`) esconde e bloqueia cliques em modais por **6,7–27,1 s por efeito/ficha** (**`420,4 s` ≈ 7 min** numa partida de `10m29s` com 6 contextos GPU concorrentes). | [99-fatal-state.png](../shots/99-fatal-state.png), [11-r1-fase-mito.png](../shots/11-r1-fase-mito.png) |
| **A-02** | **P0** *(se reproduzido)* | `suspeita` | `1/4` execuções (`task-106`; **não reproduzido** em `task-128`, `task-196` ou `task-254` com `stderr` gravado) | `1920×1080` | Todos os 6 clientes | Na `task-106`, `node server/main.js` ficou inacessível na R1 Encontros (`rev 50`, `Reconectando à mesa…`, 42× `ERR_CONNECTION_REFUSED`). Sem `stderr` nessa versão; snapshot preservado. | [p0-server-crash-reconectando.png](../shots/p0-server-crash-reconectando.png), `../db/snapshot-crash-r1.sqlite` |
| **A-03** | **P1** | `falha confirmada` | `5/5` (lobby em todas as execuções) | `1920×1080` | Anfitrião (`Clara`) | **Regressão `DEF-C05`**: botão `Iniciar partida` comprimido para **`42×62 px`** e abaixo da dobra (`y = 1065` em viewport `1080 px`). | [01-lobby-host-6p.png](../shots/01-lobby-host-6p.png) |
| **A-04** | **P2** | `falha confirmada` | `3/3` (`task-196`, `Aux 1`, `task-254`) | `1920×1080` | 5 jogadores fora da vez | **Regressão `DEF-C04`**: `#turnBox button[data-cmd="next"]` (`Encerrar turno`) permanece `primary wide` e habilitado (`disabled: false`) fora da vez (`client/app.js:229`). Clicar retorna erro `"Aguarde a sua vez"` via WS. | [04-r1-acao-bruno-aguardando.png](../shots/04-r1-acao-bruno-aguardando.png), [aux-01-def-c04-bruno-clicou-encerrar.png](../shots/aux-01-def-c04-bruno-clicou-encerrar.png) |
| **A-05** | **P2** | `falha confirmada` | `2/2` (`Aux 1`: Bruno×Helena e Helena×Lucas) | `1920×1080` | Solicitante preterido + jogador da vez | Disputa simultânea de `Pedir a vez`: `server/engine.js:692-697` sobrescreve `g.turnRequest = {from:i, to:g.turn}` silenciosamente. Ambos entram no `Histórico`, mas apenas 1 aparece em `#turnBox` e o outro volta a ver `Pedir a vez` sem aviso. | [aux-02-pedir-a-vez-simultaneo-clara.png](../shots/aux-02-pedir-a-vez-simultaneo-clara.png), [aux-03-pedir-a-vez-simultaneo-bruno.png](../shots/aux-03-pedir-a-vez-simultaneo-bruno.png), [aux-04-pedir-a-vez-simultaneo-helena.png](../shots/aux-04-pedir-a-vez-simultaneo-helena.png) |
| **A-06** | **P2** | `falha confirmada` | `6/6` | `1920×1080` | 5 jogadores fora da vez | `#turnBox > small` exibe `"Vez de Clara · 2 de 2 ações livres"` misturando o dono da vez com ações livres **locais**, e `#actionBar` mantém chips ativos visualmente fora da vez / com decisão pendente. | [04-r1-acao-bruno-aguardando.png](../shots/04-r1-acao-bruno-aguardando.png) |
| **A-07** | **P2** | `falha confirmada` | `1/1` (`Aux 4`) | `1920×1080` | Jogadores aguardando com modal aberto | Quando outro jogador recebe decisão bloqueante (`Distribuir perdas`), modais já abertos em outros clientes (`Monstros · 2`) continuam abertos sem banner interno explicando quem trava a mesa. | [aux-10-harm-simultaneo-aguardando.png](../shots/aux-10-harm-simultaneo-aguardando.png) |
| **A-08** | **P2** | `falha confirmada` | `3/3` | `1920×1080` | `Helena` (ao reabrir `A Trabalho`) | Modal `A Trabalho` lista 16+ locais sem agrupamento por bairro, dica de rolagem ou descrição do efeito. | [08-reconnect-active-decision.png](../shots/08-reconnect-active-decision.png) |
| **A-09** | **P3** | `falha confirmada` | Contínuo (`>=3/3`) | `1920×1080` | Todos | **Nome duplicado no Histórico**: `client/app.js:200` concatena `<b>${p.name}</b> ${text}` com strings que já iniciam pelo nome (`"Bruno Bruno pediu a vez para Clara"`, `"Helena Helena pediu a vez para Clara"`). | [05-r1-pedido-de-vez.png](../shots/05-r1-pedido-de-vez.png), [aux-02-pedir-a-vez-simultaneo-clara.png](../shots/aux-02-pedir-a-vez-simultaneo-clara.png) |
| **A-10** | **P3** | `falha confirmada` | Contínuo (`>=2/2`) | `1920×1080` | Todos | Pequenas inconsistências: (a) rolagem em `#last` sem autor; (b) `"1 retiradas neste turno"` no modal Mito; (c) herói (`Tommy Muldoon`) vs jogador (`Bruno`) em `Distribuir perdas`; (d) atalho duplicado `Pedir a vez` em `#last` só com `Ceder`; (e) toast `#notice` sobrepõe topo do modal Mito/Códice (`12c-codice-carta5-futuro.png` mostra texto residual/fade-out sobre `"Espaço instável · Docas do Rio"`). | [05-r1-pedido-de-vez.png](../shots/05-r1-pedido-de-vez.png), [11-r1-fase-mito.png](../shots/11-r1-fase-mito.png), [12c-codice-carta5-futuro.png](../shots/12c-codice-carta5-futuro.png), [aux-09-harm-simultaneo-ativo.png](../shots/aux-09-harm-simultaneo-ativo.png) |
| **A-11** | **P3** | `preferência estética` | `2/2` (`R1 Monstros`) | `1920×1080` | Todos | Monstros homônimos (`Indivíduo de Túnica` ×2) sem índice diferenciador no relatório de movimento/lista. | [10-r1-fase-monstros.png](../shots/10-r1-fase-monstros.png) |

*(Nota histórica: a limitação anterior do seletor de automação em `task-196` — tentativa de clicar `Conhecimento|1` já focado — foi corrigida em `play-6p-completa.mjs`, permitindo concluir a partida normalmente até `Derrota · Caos Cego`.)*

---

## 5. Comparação com Achados Anteriores (`DEF-C01` / `DEF-C02` / `DEF-C04` / `DEF-C05`)

| Achado anterior | Situação nesta auditoria |
|---|---|
| **`DEF-C01`** (pausa cold-start de `~2,4 s` no 6º cliente `Mateus`) | **Não é erro de broadcast**: após estabilizar `online = 6`, `23/23` `syncChecks` (`8/8` em `task-254` com `0 ms` + `15/15` em `task-196`, mediana `0 ms`) sincronizaram corretamente. |
| **`DEF-C02`** (texto pós-`skip` em `client/turn.js:141-142`) | **Não reproduzido por sorteio direto** na Aux 3; mantido como referência de código (`client/turn.js:141-142`). |
| **`DEF-C04`** (`Encerrar turno` habilitado fora da vez) | **Confirmado `3/3`** (`A-04`). |
| **`DEF-C05`** (`Iniciar partida` comprimido / abaixo da dobra) | **Confirmado `5/5`** (`A-03`). |

---

## 6. Limpeza e Integridade Confirmadas

- **Bancos SQLite (todos com `0` ocorrências de `nathaniel-cho` e `bob-jenkins` — 8 salas auditadas)**:
  - `../db/partida-6p-completa.sqlite` (1 sala — **partida completa R1 → R2 `Derrota · Caos Cego`, `rev 159`**)
  - `../db/partida-6p-r2-backup.sqlite` (backup intacto de `task-196`, R2 `rev 89`)
  - `../db/partida-6p.sqlite` (1 sala original de `task-196`)
  - `../db/auxiliar-raros.sqlite` (4 salas auxiliares intactas)
  - `../db/snapshot-crash-r1.sqlite` (1 sala preservada de `task-106`)
- **Log completo do servidor**: `report/server-completa.log` (`0` erros de `stderr`, `SIGTERM` limpo).
- **Processos e portas**: nenhum processo `node server/main.js` ativo e nenhuma porta de teste (`4173, 49202, 54519, 56195, 57768, 58527, 59394, 60176, 64485, 64693, 64854`) em `LISTENING` ao término.
- **Árvore do jogo**: intacta (nenhum arquivo fora de `frente-a-multiplayer/` criado ou modificado).
