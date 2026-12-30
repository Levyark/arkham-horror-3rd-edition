# Auditoria Visual — Agente C · Mesa ampla (`1920×1080` e `2560×1080`)

- **Execução**: `2026-12-28-2205` (Onda 2 isolada — sem outra carga gráfica do swarm)
- **Agente**: `agente-c-mesa-ampla` (`mesa-ampla`)
- **Data/hora (início → fim)**: `2026-12-29T01:34:17Z` → `2026-12-29T01:43:00Z` (BRT `2026-12-28 22:34–22:43`)
- **Git HEAD**: `bce1922` (alterações locais preexistentes preservadas; zero alterações feitas fora da pasta exclusiva)
- **Tipo de sessão**: **6 clientes independentes** (`6` `BrowserContext`s separados com `localStorage`, cookies e WebSockets próprios conectados à mesma sala) — **diferente** de solo multi-investigador.
- **Cenário**: **Azathoth se Aproxima** (`approach_of_azathoth`)
- **Investigadores (sem `nathaniel-cho` nem `bob-jenkins`)**:
  - Assento `0`: `Clara` (`agnes-baker`) — anfitriã / líder
  - Assento `1`: `Bruno` (`tommy-muldoon`)
  - Assento `2`: `Helena` (`stella-clark`)
  - Assento `3`: `Lucas` (`mark-harrigan`)
  - Assento `4`: `Sofia` (`diana-stanley`)
  - Assento `5`: `Mateus` (`rex-murphy`)

## 1. Ambiente, Navegador e Renderizador

| Item | Valor |
|---|---|
| SO / Shell | Windows · PowerShell 5.1 |
| Node.js | `v26.14.0` |
| Navegador | Chrome `159.0.8154.113` (headless via Playwright) |
| Resoluções testadas (CSS px) | `1920×1080` (`dpr=1`) e `2560×1080` (`dpr=1`) |
| Modo gráfico | `figures=eco`, `quality=high`, `motion=on`, `animationScheduler=raf30`, `shadows=true` |
| Renderizador WebGL real | `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` (`Google Inc. (Intel)`) |
| Porta / DB isolados | `HOST=127.0.0.1`, `PORT=4413`, `ARKHAM_DB=.../agente-c-mesa-ampla/db/audit.sqlite` |
| Erros console / página / HTTP >=400 | `0` / `0` / `0` |
| Encerramento de processos/porta | PIDs iniciados (`36120`, `28468`, `28964` + reverify) encerrados; verificação final: `PORT_4413_FREE` (nenhum `LISTENING`) |

## 2. Seeds Documentados (`db/audit.sqlite`, sem tokens/credenciais)

| Código | Cenário / Estado preparado via `server/store.js` + `server/engine.js` |
|---|---|
| `65B2E74FA3` / `BBF9C494C4` | Lobby real criado e povoado pela UI com 6 clientes independentes (`1920×1080` e `2560×1080`) |
| `AC00000001` (`BASE`) | Mesa inicial rodada 1, fase 0, 6 heróis válidos, Clara na vez, `2` pistas e `2` perdições |
| `AC00000002` (`ENC_LONG`) | Fase 2, Clara em `Ilha Não Visitada` com `distrito_comercial-7-17602e` (`op:'pay'`, Confirmar/Recusar) + `1` evento descartado |
| `AC00000003` / `AD00000001` / `AD00000002` | Decisão pendente de cura (`2` de vida) com `Grace Bechman` (`1` dano, `1` horror) e `Alice Luxley` (`1` dano) |
| `AC00000004` / `AD00000003` / `AD00000004` | Decisão pendente `harm` (`2` dano / `1` horror) com `Alice Luxley`, `Tetsuo Mori` e `Grace Bechman` + reconexão |
| `AC00000005` / `AD00000005` | Decisão compartilhada da mesa (`personal:false`, líder Clara, `Cicatriz no Véu`) |
| `AC00000006` (`TURN_EVENTS`) | Mesa rodada 1, fase 0 com item, feitiço e `Alice Luxley` na mão de Clara (eventos, `#unstable`, passagem de turno) |
| `AC00000007` (`ENC_SHOP`) | Fase 2, Clara em `Praça da Independência` com `centro-2-b8cd3a` (`op:'shop'`) |
| `AD00000006` / `AE00000001` / `AE00000002` | Reverificações (`3/3` encontro longo e `2/2` reconexão `harm` com espera de `2000 ms`) |

## 3. Totais Consolidados

- **Total de casos**: **`42`**
- **PASS**: **`31`** · **FAIL**: **`11`** · **BLOCKED**: **`0`** · **NOT_RUN**: **`0`**

| Bloco | Casos | PASS | FAIL | BLOCKED | NOT_RUN |
|---|---:|---:|---:|---:|---:|
| `1920×1080` (fluxo e layout) | 14 | 10 | 4 | 0 | 0 |
| `2560×1080` (fluxo e layout) | 16 | 12 | 4 | 0 | 0 |
| Sincronização 6 clientes independentes | 12 | 9 | 3 | 0 | 0 |
| **Total** | **42** | **31** | **11** | **0** | **0** |

## 4. Métricas de Proporção e Zonas Vazias em Telas Largas

| Métrica | `1920×1080` | `2560×1080` |
|---|---:|---:|
| `canvasToViewport` | `0.583` (`1610×751`) | `0.611` (`2250×751`) |
| `trayToViewport` | `0.196` | `0.205` |
| `trayEmptyRatio` (5 cartas de `131×189 px`) | **`0.554` (55,4% vazia)** | **`0.682` (68,2% vazia)** |
| `sideToViewport` / `journalToViewport` | `0.059` / `0.069` | `0.044` / `0.056` |
| `topPlayersOverflow` / avatares cortados | `0` / `0` (6/6 visíveis) | `0` / `0` (6/6 visíveis) |
| `docOverflowX` / `docOverflowY` na mesa | `0` / `0` | `0` / `0` |
| `clickChecks` (`brand`, `tools`, `view`, `admin`, `findCard`, `unstable`, `next`, `resources`) | `8/8` `hitOk: true` | `8/8` `hitOk: true` |
| Lobby `sideEmptySpace` | **`794 px` (41,4% vazia)** | **`1485 px` (58,0% vazia)** |
| Lobby `mainScrollH` | `2939 px` (`docOverflowY: 1859`) | `3018 px` (`docOverflowY: 1938`) |
| `p0` coberto por `#unstable` | `false` (`CANVAS`) | `false` (`CANVAS`) |

## 5. Matriz Completa de Casos

### `1920×1080` (14 casos)

| ID | Resultado | Descrição / Passos | Evidência (relativa à pasta do agente) |
|---|---|---|---|
| `LOBBY-1920` | **FAIL** | 6 clientes criam/entram e escolhem heróis; todos entram no jogo (`all6EnteredGame:true`), mas `Iniciar partida` fica esmagado (`42×62 px`) e abaixo da dobra (`y=1065`, `inVp:false`) | `shots/lobby-1920x1080-host.png`, `shots/lobby-1920x1080-peer.png` |
| `MESA-1920` | **PASS** | Mesa 6p com 6 miniaturas 3D eco carregadas, 6/6 avatares visíveis sem corte, 8/8 `clickChecks` efetivos | `shots/mesa-1920x1080-host.png`, `shots/mesa-1920x1080-peer.png` |
| `TABS-1920` | **PASS** | Abas `Minha mão` (5 cartas `131×189`), `Mesa` (0) e `Vitrine` (5) sem overflow horizontal | `shots/mao-1920x1080.png` |
| `ZOOM-1920` | **FAIL** | `Ampliar` em `Alice Luxley` expande `img.read` para `916×1431` em modal `clientH=992` (`scrollH=1834`), cortando texto e empurrando 8 botões para `y=1644..1841`; rótulo segue `Ampliar` | `shots/carta-ampliada-1920x1080.png` |
| `ACTION-POP-1920` | **PASS** | Barra flutuante `#actionBar` (8 chips) + popover `?` sem recorte (`clipped:false`, `hitInsidePopover:true`) | `shots/acao-popover-1920x1080.png` |
| `ACTION-ESC-1920` | **FAIL** | Tecla `Esc` não fecha `.actionPopover` (`escClosesActionPopover:false`) | `report/raw-audit.json` |
| `ACTION-MODAL-1920` | **PASS** | Modal completo de ações via `.actionCount` + clique em `Mover` exibe aviso de destino iluminado | `shots/acao-modal-1920x1080.png` |
| `DRAWER-VIEW-1920` | **FAIL** | Gaveta `Vista` (`200×223`) cobre `21.063 px²` (~78%) do cartão `#unstable` (`258×105`) | `shots/gaveta-vista-1920x1080.png` |
| `FOCUS-1920` | **PASS** | Restauração de foco confirmada após fechar gaveta `Vista` (`true`) e modal `Sala/Atalhos` (`true`) com `Esc` | `report/raw-audit.json` |
| `DICE-1920` | **PASS** | `Ferramentas → Rolar dados` (`Preparar · Teste` com `Voltar` e `Lançar 2 dado(s)`) | `shots/dados-1920x1080.png` |
| `CONFIG-1920` | **PASS** | `Sala → Configurações` com todos os seletores legíveis e sem recorte | `shots/config-1920x1080.png` |
| `SHORTCUTS-1920` | **PASS** | `Sala → Atalhos` legível e fechável por `Esc` | `shots/atalhos-1920x1080.png` |
| `SCROLL-LIB-1920` | **PASS** | Compêndio rola até o fim (`16390/16390`, `reachedEnd:true`) | `report/raw-audit.json` |
| `HEAL-ALLY-1920` | **PASS** | Modal `Recuperar 2 de vida` lista `Agnes Baker`, `Grace Bechman` e `Alice Luxley`; confirmar cura Grace (`1→0`) | `shots/cura-aliado-1920x1080.png`, `report/raw-audit-part2.json` |

### `2560×1080` (16 casos)

| ID | Resultado | Descrição / Passos | Evidência (relativa à pasta do agente) |
|---|---|---|---|
| `LOBBY-2560` | **FAIL** | 6 clientes entram e iniciam (`all6EnteredGame:true`), mas `Iniciar partida` fica abaixo da dobra (`y=1109`, `inVp:false`) e `sideEmptySpace=1485 px` | `shots/lobby-2560x1080-host.png` |
| `MESA-2560` | **PASS** | Mesa 6p ultrawide com 6 miniaturas 3D eco, 6/6 avatares sem corte, 8/8 `clickChecks` efetivos | `shots/mesa-2560x1080-host.png` |
| `TABS-2560` | **PASS** | Abas `Minha mão`, `Mesa` e `Vitrine` sem overflow horizontal | `shots/mao-2560x1080.png` |
| `ZOOM-2560` | **FAIL** | `Ampliar` em `Alice Luxley` repete `916×1431` em modal `clientH=992` (`scrollH=1834`), 8 botões fora da dobra (`y=1644..1841`) | `shots/carta-ampliada-2560x1080.png` |
| `ACTION-POP-2560` | **PASS** | Popover `?` de `#actionBar` sem recorte e clicável (`clipped:false`, `hitInsidePopover:true`) | `shots/acao-popover-2560x1080.png` |
| `ACTION-ESC-2560` | **FAIL** | Tecla `Esc` não fecha `.actionPopover` (`escClosesActionPopover:false`) | `report/raw-audit.json` |
| `ACTION-MODAL-2560` | **PASS** | Modal completo de ações + `Mover` | `shots/acao-modal-2560x1080.png` |
| `DRAWER-VIEW-2560` | **FAIL** | Gaveta `Vista` cobre `21.063 px²` (~78%) de `#unstable` | `shots/gaveta-vista-2560x1080.png` |
| `FOCUS-2560` | **PASS** | Restauração de foco após gaveta e modal com `Esc` | `report/raw-audit.json` |
| `DICE-2560` | **PASS** | `Ferramentas → Rolar dados` | `shots/dados-2560x1080.png` |
| `CONFIG-2560` | **PASS** | `Sala → Configurações` | `shots/config-2560x1080.png` |
| `SHORTCUTS-2560` | **PASS** | `Sala → Atalhos` + `Esc` | `shots/atalhos-2560x1080.png` |
| `SCROLL-LIB-2560` | **PASS** | Compêndio rola até o fim (`reachedEnd:true`) | `report/raw-audit.json` |
| `HEAL-ALLY-2560` | **PASS** | Modal `Recuperar 2 de vida` cura `Grace Bechman` (`1→0`) | `shots/cura-aliado-2560x1080.png` |
| `ENC-SHOP-2560` | **PASS** | Encontro `Praça da Independência` (`op:'shop'`, `861/861`, sem recorte, `Confirmar seleção` + `Passar` + `Continuar manualmente`) | `shots/encontro-longo-2560x1080-decider.png` |
| `HARM-MODAL-2560` | **PASS** | Modal `Distribuir perdas` (`2` dano / `1` horror com `Alice Luxley` e `Grace Bechman`, sem corte) | `shots/dano-horror-2560x1080.png` |

### Sincronização Multi-Cliente — 6 contextos independentes (12 casos)

| ID | Resultado | Descrição / Passos | Evidência (relativa à pasta do agente) |
|---|---|---|---|
| `SYNC-EVENT-DISCARD-6P` | **PASS** | Descarte de evento via UI (`Baralhos → Eventos → Revelar → Descartar`) atualiza `Descarte (2)` e `#unstable` em `6/6` clientes | `shots/sync-unstable-peer-1920.png`, `report/raw-audit.json` |
| `SYNC-UNSTABLE-MODAL-6P` | **PASS** | Modal `Espaço instável` (`Centralizar` + `Ampliar` + imagem legível) | `shots/sync-unstable-modal-1920.png` |
| `SYNC-TURN-REQUEST-DECLINE` | **PASS** | Bruno pede a vez → Clara vê `.turnReqBox` + pill e clica `Recusar` → limpo | `shots/sync-turn-request-host-1920.png`, `report/raw-audit.json` |
| `SYNC-TURN-PASS-6P` | **PASS** | Clara clica `Encerrar turno` → `dbTurn=1`, `6/6` clientes exibem `"Vez de Bruno · 2 de 2 ações livres"` | `shots/sync-turn-after-peer-1920.png`, `report/raw-audit.json` |
| `SYNC-ENC-PEER-VISIBILITY` | **FAIL** | Durante encontro de Clara (`Ilha Não Visitada`), assentos `1–4` exibem `"Encontro de Clara · Aguardando resolução"`, mas **assento `5` (`Mateus`) permanece em `"Vez de Clara · Analise pistas para avançar · 0/3 no cenário"`** mesmo após `2000 ms` | `report/raw-audit.json`, `report/raw-audit-part2.json`, `report/reverify.json` |
| `SYNC-ENC-REFUSE-STATE` | **FAIL** | Após Clara clicar `Recusar` em `distrito_comercial-7-17602e` (`op:'pay'`), `dbStory=null` e log `"Encontro concluído · carta ao fundo"`, mas `dbEncounterSeat0=false` mantém Clara em `"Encontro · Ilha Não Visitada"` + botão `Encontro` enquanto os 5 pares exibem `"Vez de Clara"` | `shots/encontro-longo-1920x1080-after-decider.png`, `shots/encontro-longo-1920x1080-after-peer.png`, `report/reverify.json` |
| `SYNC-HARM-RECONNECT-ONCE` | **PASS** | Reload de Clara (decisora) e Bruno (observador) durante `harm` pendente; modal recomposto com mesmo `nonce`, Clara confirma `1` dano em `Alice`; efeito aplicado **uma única vez** (`Vida 5→4`, `San 6→5`, `Alice dmg=1`, `logDelta=1`) | `shots/sync-harm-before-decider-1920.png`, `shots/sync-harm-reconnected-decider-1920.png`, `shots/sync-harm-after-decider-1920.png`, `traces/trace-1920-sync.zip` |
| `SYNC-HARM-PEER-UI-2560` | **PASS** | Observadores exibem `"Aguardando Clara"` / `"Decisão · Clara"` antes e limpam após confirmação (`6/6` em `2000 ms`) | `shots/sync-harm-before-peer-1920.png`, `shots/sync-harm-after-peer-1920.png`, `report/reverify.json` |
| `SYNC-SHARED-BEFORE-AFTER-2560` | **PASS** | Decisão compartilhada (`personal:false`): `5/5` pares veem `"Aguardando Clara"` antes; `6/6` limpam após Clara escolher `"Estação Ferroviária"` (`scarTokens:1`) | `shots/sync-shared-before-peer-2560.png`, `shots/sync-shared-after-decider-2560.png` |
| `SYNC-HEAL-PEER-BEFORE-AFTER` | **PASS** | `Recuperar 2 de vida`: par vê `"Decisão · Clara · Aguarde"` antes e `"Vez de Clara"` depois (`1920×1080` e `2560×1080`) | `report/raw-audit-part2.json` |
| `SYNC-PEER-ENDTURN-CTA` | **FAIL** | Durante o turno de Clara (e decisão pendente), Bruno (`seat 1`) vê o botão `Encerrar turno` habilitado (`disabled:false`) com estilo `primary wide` (dourado) | `shots/sync-harm-before-peer-1920.png`, `shots/sync-shared-before-peer-2560.png`, `report/reverify.json` |
| `SYNC-CONSOLE-NET` | **PASS** | `0` erros de console, página e HTTP `>= 400` em toda a execução com 6 clientes | `report/raw-audit.json`, `report/raw-audit-part2.json` |

## 6. Defeitos Detalhados (priorizados por gravidade e impacto)

1. **`DEF-C01` · ALTA · Sincronização multi-cliente · `3/3`**
   - **Resolução / Ação**: `1920×1080` (6 clientes independentes) — Clara abre encontro `distrito_comercial-7-17602e` em `Ilha Não Visitada`.
   - **Esperado**: todos os 5 demais clientes (`assentos 1–5`) exibem `"Encontro de Clara · Aguardando resolução"` (`server/engine.js:1029` + `client/turn.js:130`).
   - **Observado**: assentos `1–4` (`Bruno`, `Helena`, `Lucas`, `Sofia`) exibem `"Encontro de Clara · Aguardando resolução"`, porém o **assento `5` (`Mateus`)** permanece exibindo `"Vez de Clara · Analise pistas para avançar · 0/3 no cenário"` mesmo após `2000 ms`.
   - **Impacto**: perda de visibilidade de turno/atividade no 6º cliente da mesa.
   - **Recomendação (sem alterar o jogo)**: inspecionar o envio/recebimento de `g.story` e o estado de renderização do assento `5` (`rex-murphy`) ao abrir encontro via `story` em sala de 6 clientes independentes.

2. **`DEF-C05` · ALTA · Lobby (`1920×1080` e `2560×1080`) · `2/2` cada**
   - **Ação**: abrir lobby com 6 clientes independentes conectados em `approach_of_azathoth`.
   - **Esperado**: botão `Iniciar partida` íntegro e acessível sem rolagem longa, aproveitando melhor a largura de tela.
   - **Observado**: em `1920×1080`, `Iniciar partida` fica esmagado para **`42×62 px`** e abaixo da dobra (`y=1065`); em `2560×1080`, fica abaixo da dobra (`y=1109`) com **`1485 px` (58,0%)** de largura lateral vazia (`mainScrollH: 2939–3018 px`).
   - **Impacto**: dificuldade severa de interação ao iniciar partida em mesa cheia; desperdício de área horizontal em monitores largos.
   - **Recomendação**: ampliar a grade de investigadores em telas largas (ex.: mais colunas), fixar/posicionar o rodapé de início visível acima da dobra e evitar compressão flex no botão `Iniciar partida`.

3. **`DEF-C06` · ALTA · Carta ampliada (`1920×1080` e `2560×1080`) · `2/2` cada**
   - **Ação**: abrir carta `Alice Luxley` em `Minha mão` → clicar `Ampliar`.
   - **Esperado**: carta ampliada legível dentro da altura útil (`1080 px`) com controles (`Reduzir`, `Virar`, `Descartar`) acessíveis e rótulo alternando para `Reduzir`.
   - **Observado**: `img.read` expande para **`916×1431 px`** em modal `clientH=992 px` (`scrollH=1834 px`); corta o texto inferior e empurra **todos os 8 botões** para `y=1644..1841`. Rótulo permanece `Ampliar`.
   - **Impacto**: perda imediata de informação e dificuldade de uso dos comandos da carta mesmo em Full HD.
   - **Recomendação**: limitar altura máxima da imagem ampliada à viewport (`max-height` relativa à janela) e manter ações fixas/acessíveis, alternando o rótulo `Ampliar`↔`Reduzir`.

4. **`DEF-C02` · MÉDIA · Encontro `Recusar` (`op:'pay'`) · `3/3`**
   - **Resolução / Ação**: `1920×1080` — Clara clica `Recusar` em `distrito_comercial-7-17602e` (`Ilha Não Visitada`).
   - **Esperado**: após `"Encontro concluído · carta ao fundo"`, Clara e os 5 pares retornam ao mesmo estado pós-encontro (`encounter=true`).
   - **Observado**: `dbStory=null` e `5/5` pares exibem `"Vez de Clara"`, mas **`dbEncounterSeat0` permanece `false`**, deixando Clara com `"Encontro · Ilha Não Visitada · Leia o trecho correspondente ao seu local."` e botão primário `Encontro`.
   - **Impacto**: estado divergente entre a decisora e o resto da mesa (risco de tentar resolver um segundo encontro sem querer).
   - **Recomendação**: verificar na lógica de `storyChoice` (`skip`/`Recusar`) se o encontro deve marcar `players[i].encounter = true` ao encerrar a carta ao fundo.

5. **`DEF-C07` · MÉDIA · Gaveta `Vista` (`1920×1080` e `2560×1080`) · `2/2` cada**
   - **Ação**: abrir gaveta `Vista` no canto superior esquerdo da mesa.
   - **Esperado**: gaveta não encobrir informação persistente crítica.
   - **Observado**: gaveta `Vista` (`200×223`) cobre **`21.063 px²` (~78%)** do cartão `#unstable` (`ESPAÇO INSTÁVEL`, `258×105`).
   - **Impacto**: ocultação do espaço instável enquanto o menu de câmera está aberto.
   - **Recomendação**: deslocar a gaveta `Vista` ou `#unstable` quando ambos estiverem ativos.

6. **`DEF-C04` · MÉDIA · CTA `Encerrar turno` em observadores · `2/2`**
   - **Ação**: observar `Bruno` (`seat 1`) durante o turno de `Clara` (`seat 0`) e durante decisão pendente.
   - **Esperado**: `Encerrar turno` desabilitado ou visualmente secundário quando não é a vez do cliente.
   - **Observado**: botão `#turnBox [data-cmd="next"]` aparece com **`disabled: false`** e classe **`primary wide`** (dourado de ação principal) mesmo não sendo a vez de Bruno.
   - **Impacto**: confusão visual em mesas com múltiplos clientes independentes.
   - **Recomendação**: diferenciar visualmente (ou exigir confirmação/estado secundário) o botão `Encerrar turno` para jogadores fora da vez.

7. **`DEF-C08` · BAIXA · Tecla `Esc` no `.actionPopover` (`1920×1080` e `2560×1080`) · `2/2` cada**
   - **Ação**: abrir popover `?` de `Defender`/`Mover` em `#actionBar` e pressionar `Esc`.
   - **Esperado**: fechar o popover e devolver foco ao botão `?`.
   - **Observado**: `Esc` não fecha `.actionPopover` (só fecha clicando em `×` ou `?` novamente).
   - **Impacto**: pequeno atrito de teclado.
   - **Recomendação**: incluir o fechamento de `expandedAction` no handler global de `Escape`.

## 7. Observações Transitórias, Acabamento e Limitações de Regra (separadas de defeitos persistentes)

- **Animação transitória (NÃO defeito)**: em `shots/encontro-longo-1920x1080-after-decider.png`, a carta `Docas do Rio` aparece se desfazendo em brasas sobre o tabuleiro — animação esperada de descarte.
- **Latência transitória pós-reconexão (`1/2`)**: na 1ª rodada de `harmReconnect`, após `700 ms`, Bruno (`seat 1`, que havia feito reload) ainda exibia `"Aguardando Clara"` no texto do DOM, embora a captura tirada ~500 ms depois já estivesse limpa; na reverificação (`2000 ms`), `6/6` clientes estavam 100% sincronizados e o efeito ocorreu **exatamente uma vez**.
- **Zonas vazias em telas largas (`OBS-W01`)**: `trayEmptyRatio` atinge **`0.554`** (`1920×1080`) e **`0.682`** (`2560×1080`) com 5 cartas de `131×189 px` (ultrapassa 80% com 2 cartas como Bruno); em `2560×1080`, o mapa de 5 peças ocupa pequena porção central do canvas `2250×751` (`3.0:1`).
- **Limitação de texto/regra (`LIM-R01`, separada de layout)**: o título gerado do encontro `distrito_comercial-7-17602e` duplica a frase: `"1 item · Curiosidade + Concentração acima do limite + Concentração acima do limite"`.

## 8. Comandos de Reprodução (Windows PowerShell 5.1)

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-c-mesa-ampla/scripts/audit-wide.mjs'
node 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-c-mesa-ampla/scripts/audit-wide-part2.mjs'
node 'experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-c-mesa-ampla/scripts/reverify-wide.mjs'
```
