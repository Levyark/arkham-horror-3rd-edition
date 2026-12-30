# Verificação Independente de Bloqueios (`verificador-bloqueios`)

- **Execução**: `2026-12-28-2205`
- **Pasta exclusiva**: `experimental/visual-lab/auditoria-web/2026-12-28-2205/verificador-bloqueios/`
- **Script único**: `scripts/verify-blockers.mjs`
- **Banco isolado**: `db/verify.sqlite`
- **Porta exclusiva**: `4419` (`HOST=127.0.0.1`, PID `4220` encerrado, **`portFreeAfterExit: true`**)
- **Cenário / elenco**: `approach_of_azathoth` com os 6 heróis válidos (`agnes-baker`, `tommy-muldoon`, `stella-clark`, `mark-harrigan`, `diana-stanley`, `rex-murphy`). Excluídos: `nathaniel-cho`, `bob-jenkins`.
- **Erros de console / página / WS**: `0` em todos os 6 testes.

## Resumo dos 6 Itens

| Item | Defeitos Relacionados | Veredito | Evidência Principal |
| --- | --- | --- | --- |
| 1. `BLK-TOP` | `DEF-A02` + `B-01` / `B-02` | **CONFIRMADO** | `#top` transborda em `844×390` (`1058/844 px`) e `1366×768@150%` (`1066/911 px`); `overflowX: visible`, `flexWrap: nowrap`, `canScrollTop: false`; `Ferramentas` e `☰` fora da tela (`inViewport: false`, `tappable: false`); `#dock` abaixo da dobra (`top: 572/390` e `top: 659/512`). |
| 2. `BLK-POPOVER` | `DEF-A01` | **CONFIRMADO (com nuance CSS)** | `.actionPopover` permanece dentro de `#actionBar` (`insideActionBar: true`), que tem `overflow-x: auto`, `overflow-y: hidden` e **`backdropFilter: "none"`** (não há `backdrop-filter` computado). `clippedByActionBar: true` e `visibleFractionWithinBar: 0` em `390×844` (`pop y:358..486` vs `bar y:548..587`) e `844×390` (`pop y:131..259` vs `bar y:312..351`). Confirmado visualmente nas capturas do Agente A (`390x844` invisível; `844x390` cortado após a 1ª linha). Nota: no DOM do headless sem `backdrop-filter`, `elementFromPoint` ainda retornou `P#.` / `execBtnHit: true`. |
| 3. `BLK-UNSTABLE-P0` | `DEF-A06` | **CONFIRMADO** | Vista `Superior` padrão em `390×844`: `p0 = (104, 310)`, `#unstable = (x:6..162, y:238..314)`, `elementFromPoint(104, 310)` retornou `<BUTTON>` dentro de `#unstable` (`hitInsideUnstable: true`, `"ESPAÇO INSTÁVEL Bar do Hibb..."`). |
| 4. `BLK-SYNC-C01-C02` | `DEF-C01` + `DEF-C02` | **CAUSA EXATA ISOLADA** | Detalhamento completo abaixo (6 `BrowserContext`s independentes `0..5` com log completo de frames WS em 2 salas: compra real do servidor vs `enc-rv` pré-semeado). |
| 5. `BLK-LOBBY-ZOOM` | `DEF-C05`/`B-03` + `DEF-C06`/`B-09` | **CONFIRMADO** | Lobby: `Iniciar partida` com **`59×62 px`** (`y:1033`, fora da dobra `768`, `textClipped: true`) em `1366×768` e **`42×62 px`** (`y:1084`, fora da dobra `1080`, `textClipped: true`) em `1920×1080` porque o `<label>` do checkbox ao lado ocupa `320 px` (`319.516px`). Zoom em `1920×1080`: `img.read` salta de `571×745` para **`916×1431`** (`modal clientH:992, scrollH:1834`), empurrando **8 de 9 botões** para fora da viewport/modal (inclusive `Virar` e `Ampliar` em `y:1696`). |
| 6. `BLK-STAGE-IDLE` | `D-01` | **CONFIRMADO** | URL normal `http://127.0.0.1:4419/#FB00000030` (sem `?e2e`), `motion='off'`, `figures='eco'`, `stage='on'`, `stageMounted=true`: **`66` chamadas WebGL `clear()`** (`7` frames distintos, `2.33 FPS`, mediana `112.4 ms`) em `3010 ms` de repouso (`iso`). `palco-jogo.js` NÃO interrompe renderização com `motion='off'`. |

---

## Detalhamento do Diagnóstico Crítico: `BLK-SYNC-C01-C02`

### 1. `DEF-C01` (Assento 5 / Mateus não exibia `"Encontro de Clara · Aguardando resolução"`)

- **NÃO é bug de servidor, queda de WebSocket nem perda de broadcast.** Em ambas as salas, os 6 clientes mantiveram `readyState: 1`, `closed: false`, `wsErrors: []` e `online: [0,1,2,3,4,5]` durante todo o ensaio.
- **Causa exata comprovada pelos timestamps WS**: a **última aba (`seat 5`, Mateus)** sofreu **atraso de ~2,4 s no processamento do thread principal** ao receber o patch enquanto os 6 contextos WebGL headless inicializavam simultaneamente:
  - **Sala 1 (`FB00000001`, compra real `{a:'encounter'}` do topo de `g.piles.distrito_comercial`)**:
    - `seat 0` enviou `{a:'story'}` em `t = 1798510197624`.
    - `seat 1`: `+25 ms` · `seat 2`: `+25 ms` · `seat 3`: `+28 ms` · `seat 0`: `+44 ms` · `seat 4`: `+515 ms`.
    - **`seat 5`**: recebeu rev `8` (`p0Encounter: true`) e rev `9` (`story: {}`) somente em **`t = 1798510200066` (+2.442 ms)** — **depois** que `wait(2000)` expirou! Por isso na leitura em `2000 ms` ele ainda estava em `latestRevision: 7` e `#tray .guide = "Vez de Clara · Analise pistas para avançar · 0/3 no cenário"`.
  - **Sala 2 (`FB00000002`, `enc-rv` pré-semeado igual ao `reverify-wide.mjs`)**:
    - `seat 0` enviou `{a:'story', id:'enc-rv'}` em `t = 1798510251715`.
    - `seat 1/2`: `+37 ms` · `seat 3`: `+38 ms` · `seat 4`: `+46 ms` · `seat 0`: `+47 ms`.
    - **`seat 5`**: recebeu rev `8` (`story: {}`) em **`t = 1798510254099` (+2.384 ms)** — dessa vez pouco antes de `Promise.all` ler seu DOM, exibindo `"Encontro de Clara · Aguardando resolução"`.
  - **Prova de normalização após carga WebGL (`skip`)**: 32 s depois, quando as 6 abas já estavam estáveis, **todos os 6 assentos receberam o patch de `storyChoice:skip` em 24–45 ms**:
    - Sala 1: `seat 1 +24 ms`, `seat 0/2 +26 ms`, `seat 3 +29 ms`, `seat 4 +30 ms`, **`seat 5 +32 ms`**.
    - Sala 2: `seat 1 +29 ms`, `seat 0/2 +31 ms`, `seat 3 +32 ms`, `seat 4 +44 ms`, **`seat 5 +45 ms`**.

**Conclusão sobre `DEF-C01`**: falso positivo de sincronização do servidor; trata-se de latência de inicialização (~2,4 s) da 6ª aba WebGL headless sob carga concorrente excedendo a janela fixa de `2000 ms` dos scripts de auditoria.

---

### 2. `DEF-C02` (`dbEncounterSeat0=false` e divergência de `#tray .guide` após `Recusar` / `skip`)

Comparação direta entre **Sala 1 (compra real `{a:'encounter'}`)** e **Sala 2 (`enc-rv` pré-semeado)**:

| Campo após `Recusar` (`skip`) + `1500 ms` | Sala 1 (`FB00000001`, compra real) | Sala 2 (`FB00000002`, `enc-rv` pré-semeado) |
| --- | --- | --- |
| `{a:'encounter'}` enviado ao servidor? | **SIM** (`rev 7→8`, `p.encounter = true`) | **NÃO** (`rev` permaneceu `7` antes de `story`; `skipSentFrames` só tem `story` e `storyChoice`) |
| `db.players[0].encounter` após `skip` | **`true`** | **`false`** (já era `false` antes!) |
| `db.story` / `tableEncCards` após `skip` | `null` / `[]` | `null` / `[]` |
| Botões `#turnBox` de Clara (`seat 0`) | `["Encerrar turno", "Passar a vez"]` | `["Encontro", "Encerrar turno", "Passar a vez"]` |
| `#tray .guide` de Clara (`seat 0`) | `"Encontro · Ilha Não Visitada · Conclua o texto e devolva a carta."` | `"Encontro · Ilha Não Visitada · Leia o trecho correspondente ao seu local."` |
| `#tray .guide` dos 5 pares (`1..5`) | `"Vez de Clara · Analise pistas para avançar · 0/3 no cenário"` | `"Vez de Clara · Analise pistas para avançar · 0/3 no cenário"` |

**Conclusão sobre `DEF-C02`** (dois fatores distintos):
1. **`dbEncounterSeat0=false` + botão `Encontro` reabilitado** era **artefato do seed de `reverify-wide.mjs`**: ao pré-semear `enc-rv` em `g.table` com `encounter: false`, clicar `Encontro` abriu a carta já presente sem disparar `{a:'encounter'}` no servidor. Com a compra real do servidor (Sala 1), `encounter` fica corretamente `true` e o botão `Encontro` desaparece.
2. **Defeito real menor de texto/UX na Sala 1 (`client/turn.js:141-142`)**: mesmo após `skip` encerrar a história e remover a carta da mesa (`tableEncCards: []`, `story: null`), `client/turn.js:142` usa apenas `p.encounter ? 'Conclua o texto e devolva a carta.' : 'Leia o trecho correspondente ao seu local.'` para o jogador ativo, mantendo `"Encontro · Ilha Não Visitada · Conclua o texto e devolva a carta."` para Clara após já ter concluído/recusado. (A diferença em relação aos pares `"Vez de Clara..."` é esperada por perspectiva de turno, não dessincronização.)

---

## Encerramento e Reprodução

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node 'experimental/visual-lab/auditoria-web/2026-12-28-2205/verificador-bloqueios/scripts/verify-blockers.mjs'
```

- Servidor PID `4220` encerrado; porta `4419` confirmada livre (`portFreeAfterExit: true`).
- Dados completos em `report/verificacao.json`.
