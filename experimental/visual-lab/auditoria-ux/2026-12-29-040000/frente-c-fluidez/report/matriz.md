# Relatório — Frente C · Resoluções (1366×768, 1920×1080, 2560×1440) e Fluidez/Desempenho

- **Execução**: `2026-12-29-040000` (janela estritamente isolada — sem outro agente gráfico ativo)
- **Escopo**: somente diagnóstico (**nenhum arquivo do jogo alterado**).
- **Pasta exclusiva**: `experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/`
- **Cenário e elenco**: `approach_of_azathoth` (*Azathoth se Aproxima*), opção de expansões **`expanded: true`** (padrão da UI; registrado em todos os bancos), 6 investigadores oficiais: `Clara` (`agnes-baker`), `Bruno` (`tommy-muldoon`), `Helena` (`stella-clark`), `Lucas` (`mark-harrigan`), `Sofia` (`diana-stanley`) e `Mateus` (`rex-murphy`). **`nathaniel-cho`: `0` ocorrências · `bob-jenkins`: `0` ocorrências** em todos os bancos SQLite.
- **Metodologia de desempenho**: **`"1 página com 6 peças"`** (uma única aba Chrome com as 6 miniaturas ativas na mesa, sem abas concorrentes; cache HTTP desativado via CDP `Network.setCacheDisabled(true)` em cada repetição de carga).
- **Nota sobre arquivos recentes**: `client/efeitos/jogo/palco-jogo.js` (`29/12/2026 02:33:14`), `mapa-jogo.js` (`29/12/2026 01:03:57`) e `client/efeitos/monstro3d.js` (`29/12/2026 02:33:14`) foram auditados frescos na URL normal `/` (com medição separada em `/?e2e&shadows=on` para `window.__arkhamTest.renderStats`).

## 1. Ambiente, Hardware e Limitações

| Item | Valor |
|---|---|
| Sistema Operacional | Microsoft Windows NT `10.0.26300.0` (Windows PowerShell `5.1`) |
| Node.js | `v26.14.0` |
| Navegador | Google Chrome `159.0.8154.113` (headless, Playwright local `channel: 'chrome'`) |
| Flags WebGL | `--use-gl=angle --enable-webgl --ignore-gpu-blocklist` (sem renderização por software) |
| GPU Física | `Intel(R) Arc(TM) B580 Graphics` (driver `32.0.101.9175`) |
| `UNMASKED_RENDERER_WEBGL` | `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| `devicePixelRatio` / Zoom | `1` / `100%` (em pixels CSS: `1366×768`, `1920×1080`, `2560×1440`) |
| Taxa `rAF` observada (headless) | ~`140–144 Hz` (`mediana 6.9 ms`, `p95 7.0–7.2 ms`) em regime estável |
| Erros globais (`console` / `pageerror` / `HTTP >= 400`) | **`0` / `0` / `0`** em todas as execuções |
| **Limitação do teste** | **Playwright MCP não está configurado neste ambiente**; utilizado Playwright local (`playwright`) com instrumentação passiva somente-leitura via `addInitScript` (`rAF` + `WebGL2RenderingContext.prototype.clear`/`drawElements`/`drawArrays` + `MutationObserver`). |
| **Limitação de header** | O servidor local não envia `Content-Length` em `/art/*.glb`; os tamanhos em MiB abaixo foram obtidos diretamente dos arquivos em `private/art/` após confirmar os caminhos exatos requisitados na rede. |
| **Limitação de telemetria GPU** | `gl.clear` / `gl.drawElements` contam submissões WebGL2 no lado JS/driver (não tempo de execução interno na GPU). |

## 2. Comandos Reproduzíveis (Windows PowerShell 5.1, a partir da raiz)

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/scripts/seed.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/scripts/audit-responsividade.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/scripts/audit-fluidez.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/scripts/audit-fluidez-extra.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-c-fluidez/scripts/audit-burst-toast.mjs'
```

Bancos SQLite exclusivos criados em `frente-c-fluidez/db/` (todos com `HOST=127.0.0.1`, `PORT=0`):
- `responsividade.sqlite` (`290.816` bytes, `0` `nathaniel-cho`, `0` `bob-jenkins`)
- `fluidez-bench.sqlite` (`1.224.704` bytes, `0` `nathaniel-cho`, `0` `bob-jenkins`)
- `burst-toast.sqlite` (`73.728` bytes, `0` `nathaniel-cho`, `0` `bob-jenkins`)

## 3. Matriz de Responsividade (`7 telas × 3 resoluções`)

Zoom `100%`, `dpr=1`, cliques normais (sem `force: true` e sem CSS injetado), URL normal `/`, 1 sala de combate fresca por resolução.

| Tela | `1366×768` | `1920×1080` | `2560×1440` | Evidências |
|---|---|---|---|---|
| **1. Lobby 6p** | **FAIL (`C-02`)**: `Iniciar partida` espremido em **`59×62 px`** (`trunc=true`, `y=1015`, **100% abaixo da dobra**) ao lado do `label#expanded` (`320 px` na `.row` de `387 px`). | **FAIL (`C-02`)**: `Iniciar partida` espremido em **`42×62 px`** (`trunc=true`, `y=1065`, **parcialmente abaixo da dobra**) na `.row` de `370 px`. | **PASS c/ ressalva (`C-02`)**: `.row` fica em `351 px` e **quebra linha**, liberando `Iniciar partida` com **`351×40 px`** (`trunc=false`, `belowFold=false`), mas checkbox `#expanded` segue desalinhado do rótulo e há amplas margens laterais vazias. | [1366](../shots/resp-1366x768-01-lobby.png) · [1920](../shots/resp-1920x1080-01-lobby.png) · [2560](../shots/resp-2560x1440-01-lobby.png) |
| **2. Mesa 6p** | **FAIL (`C-03`, `C-04`, `C-05`)**: `#top .brand` truncado (`Azathoth se ...`); nomes e rótulos `Perdição`/`Pistas`/`Terror` ocultos (`<=1540px`); **`#top .players` corta o 6º avatar (`Mateus`) em `9 px`** (`scrollW=284 > clientW=275`); `trayEmptyRatio=0.746`; gaveta `Vista` cobre **`78.0%`** (`19.800/25.390 px²`) de `#unstable`; `1` botão sem `aria-label`. | **PASS c/ ressalva (`C-04`, `C-05`)**: `#top` sem corte (`playersOv=0px`, só `Clara` exibe nome); `trayEmptyRatio=0.730`; gaveta `Vista` cobre **`78.0%`** de `#unstable`; `1` botão sem `aria-label`. | **PASS c/ ressalva (`C-04`, `C-05`)**: `#top` sem corte; **`trayEmptyRatio=0.807`** (`80,7%` da bandeja vazia com 3 cartas!); gaveta `Vista` cobre **`78.0%`** de `#unstable`; grande área verde vazia ao redor dos 5 bairros; `1` botão sem `aria-label`. | [1366](../shots/resp-1366x768-02-mesa.png) · [1920](../shots/resp-1920x1080-02-mesa.png) · [2560](../shots/resp-2560x1440-02-mesa.png) |
| **3. Carta ampliada** (`Pé de Coelho`, `962×1492` nat.) | **FAIL (`C-01`)**: `.reader.zoomed img.read` = **`916×1421 px`** (`modalClientH=705`, `scrollH=1824`); mostra só a ilustração, corta título e regras, empurra **`8/8` botões** para fora e **não alterna `Ampliar`↔`Reduzir`**. | **FAIL (`C-01`)**: **`916×1421 px`** (`modalClientH=992`, `scrollH=1824`); corta texto de regras, empurra **`8/8` botões** para fora e **não alterna `Ampliar`↔`Reduzir`**. | **FAIL (`C-01`)**: **mesmo em 1440p!** `916×1421 px` (`modalClientH=1323`, `scrollH=1824`); corta borda inferior e empurra **`8/8` botões** para fora sem alternar `Ampliar`↔`Reduzir`. | [1366](../shots/resp-1366x768-03-carta-ampliada.png) · [1920](../shots/resp-1920x1080-03-carta-ampliada.png) · [2560](../shots/resp-2560x1440-03-carta-ampliada.png) |
| **4. Decisão longa** (`A Trabalho`, `23` opções) | **PASS c/ rolagem**: `clientH=705`, `scrollH=1360`, `12` opções abaixo da dobra (rolagem vertical funcional; último botão alcançável; fecha com `Esc`). | **PASS c/ rolagem**: `clientH=992`, `scrollH=1360`, `7` opções abaixo da dobra (rolagem funcional; fecha com `Esc`). | **PASS**: `clientH=1323`, `scrollH=1360`, `22/23` opções visíveis (`out=1` no rodapé; rolagem mínima; fecha com `Esc`). | [1366](../shots/resp-1366x768-04-decisao-longa.png) · [1920](../shots/resp-1920x1080-04-decisao-longa.png) · [2560](../shots/resp-2560x1440-04-decisao-longa.png) |
| **5. Combate** (`Preparar · Atacar` + Dados + `Monstros`) | **PASS**: modais cabem sem corte, dados rolam corretamente, `Monstros` legível. | **PASS** *(nota transitória)*: `Preparar · Atacar`, `Teste · Atacar` e `Monstros · 3` limpos. *(Aviso faint `"Imagem indisponível. A carta continua na mesa."` atrás do backdrop em 1 tentativa — sem erro HTTP/console).* | **PASS**: `Preparar · Atacar` (exibiu `Faca Enfeitiçada +1`), dados e `Monstros` sem corte. | [1366](../shots/resp-1366x768-05c-monstros.png) · [1920](../shots/resp-1920x1080-05-combate-preparar.png) · [1920 dados](../shots/resp-1920x1080-05b-combate-dados.png) · [2560](../shots/resp-2560x1440-05-combate-preparar.png) |
| **6. Códice** (lista + `Arquivo #2`) | **PASS**: lista (`3` cartas) e `Arquivo #2` (`Anomalias`) completamente legíveis sem rolagem. | **PASS**: lista (`3` cartas) e `Arquivo #2` legíveis sem rolagem. | **PASS**: lista (`3` cartas) e `Arquivo #2` legíveis sem rolagem. | [1366](../shots/resp-1366x768-06b-codice-carta.png) · [1920 lista](../shots/resp-1920x1080-06-codice-lista.png) · [1920 carta](../shots/resp-1920x1080-06b-codice-carta.png) · [2560](../shots/resp-2560x1440-06b-codice-carta.png) |
| **7. Configurações e Atalhos** | **FAIL menor (`C-07`, `C-08`)**: **`Configurações` transborda verticalmente** (`clientH=705`, `scrollH=763`), cortando o select `Velocidade` na borda; **sem toggle dedicado de sombras** (`shadowToggle=false`); `Atalhos` omite tecla `?`. | **PASS c/ ressalva (`C-08`)**: `clientH=763`, `scrollH=763` (sem rolagem), sem toggle dedicado de sombras; `Atalhos` omite `?`. | **PASS c/ ressalva (`C-08`)**: cabe inteiro sem rolagem, sem toggle dedicado de sombras; `Atalhos` omite `?`. | [1366 config](../shots/resp-1366x768-07-config.png) · [1366 atalhos](../shots/resp-1366x768-07b-atalhos.png) · [2560 config](../shots/resp-2560x1440-07-config.png) |

## 4. Comparativo Controlado: Fiel (`on`) vs Econômico (`eco`) — 6 Miniaturas

- **Condições idênticas**: `1920×1080`, `dpr=1`, `shadows='on'` (`quality='high'`), `animationScheduler='timer'`, URL normal `/` (com `palco-jogo.js` `29/12 02:33` ativo), metodologia `"1 página com 6 peças"`, cache HTTP desativado via CDP.
- **GLBs efetivamente requisitados**:
  - **`on` (`123,35 MiB` em disco)**: `agnes-baker-anim.glb` (`4,38 MiB`), `rex-murphy-r2-anim.glb` (`5,01 MiB`), `tommy-muldoon-r2-anim.glb` (`14,20 MiB`), `stella-clark-r2-anim.glb` (`23,57 MiB`), `diana-stanley-r2-anim.glb` (`28,51 MiB`), `mark-harrigan-r2-anim.glb` (`47,67 MiB`).
  - **`eco` (`43,70 MiB` em disco — `-64,6%` / `-79,65 MiB`)**: **4 variantes `-r2-eco-anim.glb`** (`tommy-muldoon` `6,16 MiB`, `stella-clark` `18,75 MiB`, `diana-stanley` `4,18 MiB`, `mark-harrigan` `5,22 MiB`) + **2 fallbacks esperados** (`agnes-baker-anim.glb` `4,38 MiB` e `rex-murphy-r2-anim.glb` `5,01 MiB`).
  - **Achado importante (`C-09`)**: em `eco`, `palco-jogo.js` continuou requisitando **`/investigadores/agnes.glb`** (versão fiel, não `agnes-eco.glb`), pois lê `settings.quality === 'low'` e **ignora `settings.figures === 'eco'`**.

### 4.1 Execuções Alternadas (`on → eco → eco → on`) + `motion='off'` + `2560×1440`

| Execução / Modo | Etapa | Duração (ms) | Navegador `rAF` (n / FPS / med / p95 / max) | Pausas `rAF` (`>50` / `>100` ms) | WebGL (`gl.clear` / `estFrames` / FPS / `gl.draw*`) | Erros |
|---|---|---:|---|---|---|---|
| **`run1_on`** (`on`) | Carregamento | `2542` (wall) | `3` / — / — | — | 6 GLBs `/art/` (`123,35 MiB` disco) | `0` |
| `run1_on` (`on`) | Ociosidade `motion=on`* | `4013.5` | `389` / `96.92` / `6.9` / `20.8` / `277.9` | `6` / `3` | `90` / `27` / `6.73 fps` / `5.841` *(compilando)* | `0` |
| `run1_on` (`on`) | Movimentação (câmera) | `5759.0` | `482` / `83.70` / `6.9` / `7.1` / `1687.7` | `6` / `4` | `6.717` / `311` / `54.00 fps` / `120.307` | `0` |
| `run1_on` (`on`) | Efeitos simultâneos | `16341.2` | `2293` / `140.32` / `6.9` / `7.0` / `83.5` | `2` / `0` | `46.549` / `410` / `25.09 fps` / `764.208` | `0` |
| **`run2_eco`** (`eco`) | Carregamento | `1833` (wall) | — | — | 4 eco + 2 fb (`43,70 MiB` disco) + `agnes.glb` | `0` |
| `run2_eco` (`eco`) | Ociosidade `motion=on` | `4005.6` | `404` / `100.86` / `6.9` / `7.1` / `777.6` | `3` / `3` | `4.862` / `236` / `58.92 fps` / `94.952` | `0` |
| `run2_eco` (`eco`) | Movimentação (câmera) | `4544.8` | `601` / `132.24` / `6.9` / `7.1` / `90.3` | `3` / `0` | `9.554` / `421` / `92.63 fps` / `178.534` | `0` |
| `run2_eco` (`eco`) | Efeitos simultâneos | `16374.1` | `2314` / `141.32` / `6.9` / `7.0` / `20.9` | `0` / `0` | `46.923` / `414` / `25.28 fps` / `802.125` | `0` |
| **`run3_eco`** (`eco`) | Carregamento | `1895` (wall) | — | — | 4 eco + 2 fb (`43,70 MiB` disco) + `agnes.glb` | `0` |
| `run3_eco` (`eco`) | Ociosidade `motion=on` | `4002.7` | `463` / `115.67` / `6.9` / `7.1` / `444.2` | `3` / `2` | `5.525` / `273` / `68.20 fps` / `107.900` | `0` |
| `run3_eco` (`eco`) | Movimentação (câmera) | `4485.6` | `594` / `132.42` / `6.9` / `7.1` / `90.3` | `2` / `0` | `9.435` / `415` / `92.52 fps` / `173.670` | `0` |
| `run3_eco` (`eco`) | Efeitos simultâneos | `16290.0` | `2309` / `141.74` / `6.9` / `7.0` / `20.8` | `0` / `0` | `46.736` / `427` / `26.21 fps` / `771.679` | `0` |
| **`run4_on`** (`on`) | Carregamento | `1846` (wall) | — | — | 6 fiéis (`123,35 MiB` disco) + `agnes.glb` | `0` |
| `run4_on` (`on`) | Ociosidade `motion=on` | `4007.1` | `459` / `114.55` / `6.9` / `7.1` / `367.9` | `4` / `3` | `4.607` / `227` / `56.65 fps` / `88.888` | `0` |
| `run4_on` (`on`) | Movimentação (câmera) | `4534.8` | `599` / `132.09` / `6.9` / `7.1` / `90.3` | `3` / `0` | `9.503` / `412` / `90.85 fps` / `175.276` | `0` |
| `run4_on` (`on`) | Efeitos simultâneos | `16274.6` | `2290` / `140.71` / `6.9` / `7.0` / `20.9` | `0` / `0` | `46.192` / `431` / `26.48 fps` / `785.868` | `0` |
| **`run1b_on`** (regime estável) | Ociosidade `motion=on` | `4015.6` | `316` / `78.69` / `6.9` / `7.2` / `1382.0` | `3` / `3` | `1.071` / `54` / `13.45 fps` / `17.703` | `0` |
| **`motion_off` rep.1** (`/` normal) | Ociosidade `motion=off` | `4017.1` | `476` / `118.49` / — | — | **`5.338` / `266` (`66.2 fps`!)** · `modalAnim=unfold` | `0` |
| **`motion_off` rep.2** (`/` normal) | Ociosidade `motion=off` | `4013.1` | `578` / `144.03` / `6.9` / `7.1` / `7.2` | `0` / `0` | **`5.049` / `292` (`72.76 fps`!)** · `anims=[unfold,dim]` | `0` |
| **`2560×1440` `on`** | Ociosidade `motion=on` | — | `108.63 fps` | — | `216 estFrames` (~`54 fps`) | `0` |
| **`2560×1440` `eco`** | Ociosidade `motion=on` | — | `117.18 fps` | — | `243 estFrames` (~`60.6 fps`) | `0` |

*\*Na 1ª execução (`run1_on`), o palco ainda concluía compilação de shaders nos primeiros 4 s (`90 clears`), com pico `rafMax=1687.7 ms` durante `move`. Em regime permanente (`run2`, `run3`, `run4`), **`on` e `eco` atingem praticamente o mesmo teto** em GPU dedicada `Intel Arc B580`: `rAF` `140–142 fps` (`med 6.9 ms`, `p95 7.0–7.1 ms`) e WebGL `~56–68 fps` ocioso (metade de `144 Hz` por `if(parada&&(vez=!vez))return` em `palco-jogo.js:449`!), `~91–93 fps` em movimento de câmera e `~25–26 fps` durante `.cenaMapa`/efeitos simultâneos. O ganho principal de `eco` está em **tamanho de download (`-64,6%`: `123,35 → 43,70 MiB`) e menor tempo de compilação/estabilidade inicial**.*

### 4.2 Checagem Separada em `/?e2e&shadows=on` (`window.__arkhamTest.renderStats`)

> **Separado da URL normal `/`**, pois `/?e2e` desativa `palco-jogo.js` e mede apenas `board.js`.

| Modo | `shadows` | `pixelRatio` | Canvas | `calls` | `scheduler` | Ociosidade `motion=off` (`3,5 s`) |
|---|---|---|---|---:|---|---:|
| `on` | `true` | `1` | `1610×751` | `323` | `timer` | **`0 glClears`** (`rAF 144.03 fps`, `p95 7.2 ms`) |
| `eco` | `true` | `1` | `1610×751` | `323` | `timer` | **`0 glClears`** (`rAF 143.91 fps`, `p95 7.2 ms`) |

*Contraste crítico*: em `/?e2e`, `motion='off'` **zera 100% os renders WebGL (`0`)**. Na URL normal `/` com `palco-jogo.js` (`29/12 02:33`), **`motion='off'` ainda renderiza `5.049–5.338 clears` (`66–73 FPS`!) em 4 s ociosos**!

## 5. Durações Reais de Animações, Transições e Toasts (`/` · `1920×1080`)

| Evento / Transição | Duração medida | Comportamento observado | Avaliação |
|---|---:|---|---|
| Compra de carta (`hand.js` `#cardsInAir`) | **`1.362 ms`** (voo) / `2.069 ms` (wall) | `flyingMax=1`, transição suave. | OK |
| Descarte de carta (`hand.js` `canvas.burn`) | **`1.059 ms`** | Efeito de queima visível e limpo. | OK |
| Rolagem de dados (`.dice`) | `222–308 ms` (wall modal) | Nota: `document.getAnimations()` não reportou keyframes WAAPI sob `.dice/.die/.cube/.face` (rotação/fade via JS/CSS rápido). | Adequado / observar |
| Gavetas `Vista` e `Ferramentas` | `transition: 0s`, CSS anim `lower` (`363 ms` amostra) | Abertura instantânea sem deslizamento suave; `Vista` cobre `78%` de `#unstable`. | **Abrupta (`C-05`)** |
| Modal `Códice` (`unfold`) | `0.26 s` (`transition: 0.35 s`) | **Continua animando com `motion='off'`** ([captura](../shots/fluidez-motion-off-modal.png) mostra modal semitransparente!). | **FAIL (`C-06`)** |
| Cena **`Pista`** (`.cenaMapa` / `.cenaCheia`) | **`4.313,2 ms`** / `3.514,8 ms` | Oculta `#modal` e desliza `#top`/`#dock`/`#tray` para fora; **cauda fixa de `~798 ms`** após `.cenaCheia` desligar. | **Bloqueante longa (`C-10`)** |
| Cena **`Perdição → Anomalia`** | **`7.801,9 ms`** / `7.007,0 ms` | **Quase 8 segundos** com toda a UI fora de tela e modal oculto (`opacity: 0; pointer-events: none`). | **Bloqueante longa (`C-10`)** |
| Cena **`Explosão de portais` (Mito #4)** | **`7.050,3 ms`** / `6.251,8 ms` | **7,05 s** bloqueando leitura/interação com modal; cauda fixa de **`798,5 ms`** entre `cenaCheia` e `cenaMapa`. | **Bloqueante longa (`C-10`)** |
| Toast **`#notice`** (simples) | **`4.601,1–4.608,5 ms`** | Compatível com `setTimeout(..., 4600)` em `client/app.js:90`. | OK |
| Toast **`#notice`** (2 eventos em `< 1 s`) | **1º toast visível só por `410,5 ms`!** | `warn()` **sobrescreve** imediatamente `#notice.textContent` e reinicia o timer — sem fila nem histórico de avisos rápidos. | **Rápido demais (`C-11`)** |
| Troca de fase / turno (`Encerrar turno`) | **`699 ms`** (wall) | Atualização clara para `"Vez de Bruno · 2 de 2 ações livres"`. | OK |

### Vídeos WebM Gravados (`videos/`)
- [transicoes-e-efeitos-1920x1080.webm](../videos/transicoes-e-efeitos-1920x1080.webm) (`23,84 MB`): compra/descarte, dados, cenas `.cenaMapa` (`clue`, `doom→anomaly`) e transições de gavetas/modais.
- [fiel-vs-eco-movimento.webm](../videos/fiel-vs-eco-movimento.webm) (`9,35 MB`): transições de câmera `Superior ↔ Isométrica ↔ Meu local` em Fiel (`on`) e Econômico (`eco`).

## 6. Lista Consolidada de Achados (`C-01` .. `C-11`)

| ID | Grav. | Categoria | Freq. | Resolução | Afetado | Resumo | Regressão de |
|---|---|---|---|---|---|---|---|
| **C-01** | **P1** | `falha confirmada` | **`3/3`** | `1366×768`, `1920×1080`, `2560×1440` | Todos | `.reader.zoomed img.read` expande para **`916×1421 px`** (`scrollH=1824 > clientH=705/992/1323`), corta texto, empurra **`8/8` botões** para fora e **não alterna `Ampliar`↔`Reduzir`** — inclusive em `2560×1440`! | `DEF-C06` / `B-01` |
| **C-02** | **P1** | `falha confirmada` | **`2/3`** (`1366`, `1920`) | `1366×768`, `1920×1080` *(quebra em `2560`)* | Anfitrião | Lobby espreme `Iniciar partida` em **`59×62 px`** (`1366×768`, `y=1015` abaixo da dobra) e **`42×62 px`** (`1920×1080`, `y=1065` parcial) porque `label#expanded` (`320px`) divide a `.row` (`387/370px`). Em `2560×1440` (`row=351px`), quebra para `351×40 px`. | `DEF-C05` / `B-05` |
| **C-03** | **P1** | `falha confirmada` | **`2/2`** (com `1366`) | `1366×768` | Todos | `#top .players` transborda **`9 px`** (`284 > 275 px`) e corta o 6º avatar (`Mateus`); `#top .brand` trunca `"Azathoth se ..."` e nomes/rótulos `Perdição`/`Pistas`/`Terror` somem (`visual.css:378-379`). | `B-04` / `B-12` |
| **C-04** | **P2** | `falha confirmada` | **`3/3`** | `1366×768`, `1920×1080`, `2560×1440` | Todos | **`settings.motion='off'` NÃO para o loop WebGL ocioso de `palco-jogo.js` (`29/12 02:33`)**: **`5.338 clears / 266 frames`** (rep.1) e **`5.049 clears / 292 frames` (`72,76 FPS`!)** (rep.2) em `4 s`, pois `if(parada&&(vez=!vez))return` só corta pela metade! *(Em `/?e2e`, dá `0 clears`.)* | `D-01` *(persiste!)* |
| **C-05** | **P2** | `falha confirmada` | **`3/3`** | `1366×768`, `1920×1080`, `2560×1440` | Todos | Gaveta **`Vista` cobre `78,0%`** (`19.800/25.390 px²`) do cartão `#unstable`, além de abrir com `transition: 0s` (abrupta). | `B-05` / `B-03` |
| **C-06** | **P2** | `falha confirmada` | **`2/2`** | `1920×1080` (CSS global) | Todos (sensibilidade vestibular) | **`settings.motion='off'` NÃO desativa animações/transições CSS**: `modal` continua rodando `unfold` (`0.26 s`, `transition: 0.35 s`), backdrop roda `dim`, `#top` mantém `0.7 s` e botões `0.16 s` ([evidência](../shots/fluidez-motion-off-modal.png)). | `D-02` *(persiste!)* |
| **C-07** | **P2** | `falha confirmada` | **`1/1`** | `1366×768` | Todos | Modal **`Configurações`** tem `scrollH=763 > clientH=705`, cortando o select **`Velocidade`** na dobra inferior sem indicação visual de rolagem. | Novo |
| **C-08** | **P2** | `falha confirmada` | **`3/3`** | Todas | Todos | **Sem toggle dedicado de sombras** em `Configurações` (apenas presets `Qualidade alta` / `Econômica`); `Atalhos` omite `?`; `1` botão sem `aria-label` em `#top`/`#side`. | Parcial (`B-10`) |
| **C-09** | **P2** | `falha confirmada` | **`2/2`** | Todas (`/` normal) | Usuários de modo `eco` | `palco-jogo.js` verifica `settings.quality==='low'` e **ignora `settings.figures==='eco'`**, carregando `/investigadores/agnes.glb` (fiel) mesmo no modo econômico; ademais, `agnes-baker` e `rex-murphy` seguem sem `-eco` (fallback esperado). | Novo |
| **C-10** | **P2** | `falha confirmada` | **`3/3`** | `1920×1080` (`/` normal) | Todos | `.cenaMapa`/`.cenaCheia` oculta o `<dialog>` e tira `#top`/`#dock`/`#tray` de tela por **`4,31 s` (`Pista`), `7,05 s` (`Explosão de portais`) e `7,80 s` (`Perdição → Anomalia`)**, sempre com **`~798 ms` de cauda** extra após o retorno dos painéis. | `D-03` / `B-06` *(agravado em duração)* |
| **C-11** | **P3** | `falha confirmada` | **`1/1`** *(reproduzido via `warn`)* | Todas | Todos | **Toasts `#notice` sobrescrevem sem fila**: quando 2 avisos disparam em `< 1 s`, o primeiro ficou visível por apenas **`410,5 ms`** antes de ser substituído (`lastToast = 4.608,5 ms`). | `D-04` (complemento) |

*Observação estética (`preferência estética`)*: **`trayEmptyRatio`** de **`74,6%` (`1366×768`), `73,0%` (`1920×1080`) e `80,7%` (`2560×1440`)** com 3 cartas na mão — coerente com o achado anterior (`55–68%`), variando conforme o método de medição da largura ocupada pela `.strip`.

### Detalhamento Rápido das Sugestões de Melhoria (sem implementar)
- **C-01**: limitar `.reader.zoomed img.read` por `max-height: calc(82dvh - 100px); width: auto; object-fit: contain`, manter barra de ações fixa (`position: sticky`) e alternar o rótulo `Ampliar` ↔ `Reduzir`.
- **C-02**: remover `width: 100%` de `label:has(>input#expanded)` dentro de `.row` e dar `min-width: 180px` a `Iniciar partida` (mantendo o bloco visível acima da dobra em `1366×768`/`1920×1080`).
- **C-03**: reduzir padding/tamanho dos avatares em `<=1400px` ou permitir scroll horizontal discreto em `#top .players` sem cortar o 6º avatar; manter rótulos abreviados/tooltip claro.
- **C-04 / C-06**: em `palco-jogo.js` (`quadro()`), verificar `settings.motion === 'off'` e parar o loop `rAF` quando `parada` for verdadeiro (agendando render sob demanda); refletir `data-motion="off"` no `<html>` para desligar `unfold`/`dim`/`transition` em `styles.css`, `visual.css` e `palco.css`.
- **C-05**: posicionar a gaveta `Vista` sem sobrepor `#unstable` (ex.: deslocar `#unstable` ou expandir `Vista` horizontalmente).
- **C-07**: compacto vertical em `Configurações` para `max-height: 820px` (grid 2 colunas para os selects).
- **C-09**: considerar `settings.figures === 'eco' || settings.quality === 'low'` ao escolher `-eco.glb` em `palco-jogo.js`.
- **C-10**: oferecer botão "Pular cena", evitar disparar `.cenaMapa` durante ajustes manuais consecutivos em `Peças`, e remover `.cenaMapa` assim que `semPaineis(false)` começa (eliminando a cauda de `~798 ms`).
- **C-11**: implementar fila curta ou empilhamento vertical (máx. 2–3 toasts) em `#notice` para que avisos consecutivos não desapareçam em `410 ms`.

## 7. Comparação com Achados Anteriores

| Achado anterior | Status nesta execução | Observação |
|---|---|---|
| `D-01` (`motion='off'` não para loop WebGL de `palco-jogo.js`) | **Persiste (`C-04`, `2/2`)** | Mesmo após `palco-jogo.js` `29/12 02:33`, renderiza `5.049–5.338 clears` (`66–73 FPS`) em `4 s` ociosos. |
| `D-02` (`motion='off'` mantém CSS `unfold`/`dim`/`transition`) | **Persiste (`C-06`, `2/2`)** | Confirmado visualmente em `fluidez-motion-off-modal.png`. |
| `D-03` (`.cenaMapa`/`.cenaCheia` oculta modal) | **Persiste e medido (`C-10`)** | `4,31 s` (`Pista`), `7,05 s` (`Explosão`), `7,80 s` (`Perdição→Anomalia`) + cauda de `~798 ms`. |
| `D-04` (`#notice` sobrepõe / transitório) | **Expandido (`C-11`)** | Medida sobrescrita de `410,5 ms` entre dois eventos rápidos. |
| `D-05` (acabamento `inspect`/abas mobile) | Não re-auditado (foco desktop `1366/1920/2560`) | Sem alteração no jogo. |
| `B-04` (6º avatar cortado em `#top .players`) | **Persiste (`C-03`)** | `9 px` de corte em `1366×768`; resolvido em `1920×1080` e `2560×1440`. |
| `DEF-C05` (lobby comprime `Iniciar partida`) | **Persiste em `1366`/`1920` (`C-02`)** | `59×62 px` (`1366`), `42×62 px` (`1920`); em `2560×1440` quebra linha (`351×40 px`). |
| `DEF-C06` (`.reader.zoomed img.read` `916×1421+`) | **Persiste nas 3 resoluções (`C-01`)** | Inclusive em `2560×1440` (`8/8` botões fora, sem alternar `Ampliar`↔`Reduzir`). |

## 8. Confirmação de Higiene e Encerramento

- Processos filhos `node server/main.js` encerrados e portas efêmeras verificadas livres: `49560`, `49594`, `58588`, `61141`, `61173`, `61404`, `61464` (**`portFree: true`** em todas).
- `0` processos `node server/main.js` ou scripts da auditoria remanescentes no SO.
- `0` ocorrências de `nathaniel-cho` e `bob-jenkins` nos 3 bancos SQLite em `db/`.
- **Nenhum arquivo do jogo foi alterado**; `0` erros console/page/HTTP `>= 400`.
