# Verificação Independente em Sala Limpa (`verificacao-orquestrador`)

**Data**: 2026-12-29 · **Modo**: Somente diagnóstico (zero alteração no jogo) · **URL**: `/` (real, sem `force: true`, sem CSS injetado)  
**Ambiente**: Windows PowerShell 5.1 · Node `v26.14.0` · HeadlessChrome `159.0.8154.113` (Playwright `channel: 'chrome'`) · `dpr=1` · WebGL2 `ANGLE (Intel(R) Arc(TM) B580 Graphics D3D11)`  
**Mesa**: `approach_of_azathoth` · `Clara` (`agnes-baker`), `Bruno` (`tommy-muldoon`), `Helena` (`stella-clark`), `Lucas` (`mark-harrigan`), `Sofia` (`diana-stanley`), `Mateus` (`rex-murphy`) · `nathaniel-cho` / `bob-jenkins`: **0 ocorrências** nos 3 SQLites isolados · Erros de console/page/HTTP `>= 400` / `stderr`: **0**

---

## Resumo Executivo (`V-01` .. `V-07`)

| ID | Achados cruzados | Veredito | Principais medições em sala limpa | Evidência |
|---|---|---|---|---|
| **V-01** | `A-01`, `B-06`, `C-10` | **Confirmada** | `cenaMapa`: `3.656 ms` vs `cenaCheia`: `2.855 ms` (**cauda extra `+801 ms`**). `#modal` foi a `opacity: 0` e `pointer-events: none`; clique normal em `Fechar ×` deu **timeout (`1.208 ms`)**. | [`v01-cenamapa-modal.png`](../shots/v01-cenamapa-modal.png) |
| **V-02** | `B-02` | **Confirmada** | `Executar Analisar` (sem pista; e também `Executar Defender` sem perdição na 1ª passada) com `disabled: false`, texto `rgb(244,174,136)` sobre gradiente dourado (`#f3d89c → #d3a95d → #bb8d43`). Contraste WCAG: **topo `1.34:1`, meio `1.17:1`, base `1.61:1`** (média RGB **`1.10:1`**). | [`v02-popover-contraste.png`](../shots/v02-popover-contraste.png) |
| **V-03** | `B-01`, `C-01`, `DEF-C06` | **Confirmada** | `Pimenta-do-reino` (`960×1489`): `imgRect = 916×1421 px`, `modalScrollH = 1791`, `modalClientH = 705` (`1366`), `992` (`1920`), `1323` (`2560`). **`8/9` botões totalmente abaixo da dobra** (apenas `Fechar ×` no topo fica visível). Rótulo permanece **`Ampliar`** (não alterna para `Reduzir`). | [`v03-zoom-1366.png`](../shots/v03-zoom-1366.png), [`1920`](../shots/v03-zoom-1920.png), [`2560`](../shots/v03-zoom-2560.png) |
| **V-04** | `A-03`, `B-05`, `C-02`, `DEF-C05` | **Confirmada** | `Iniciar partida` (6 jogadores): **`59×62 px`, `y=1015`** em `1366×768` (totalmente abaixo da dobra, `scrollH=2346`); **`42×62 px`, `y=1065`** em `1920×1080` (parcialmente abaixo da dobra, `scrollH=2939`); **`351×40 px`, `y=1120`** em `2560×1440` (quebra abaixo do checkbox). | [`v04-lobby-1366.png`](../shots/v04-lobby-1366.png), [`1920`](../shots/v04-lobby-1920.png), [`2560`](../shots/v04-lobby-2560.png) |
| **V-05** | `C-04`, `C-06`, `C-09` | **Confirmada** | Com `motion='off'`: **`4.828` `gl.clear`** e `79.804` `drawElements` em **`3,5 s` ociosos**; abrir `Códice` manteve animações CSS **`unfold` (`260 ms`), `dim` (`260 ms`)** e transições de botão (`160 ms`). Com `figures='eco'` e `quality='high'`: `palco-jogo.js` carregou **`/investigadores/agnes.glb` (fiel)** mesmo com `tommy/stella/mark/diana` usando `-r2-eco-anim.glb`! | `report/v01-v06-peek.json` |
| **V-06** | `A-04`, `A-05`, `A-06`, `A-09`, `DEF-C04` | **Confirmada** | `Encerrar turno` habilitado (`primary wide`, `disabled: false`) em `Bruno` e `Helena` (ao clicar: `"Aguarde a sua vez"`). Rótulo misto **`"Vez de Clara · 2 de 2 ações livres"`** exibido nos 3 clientes. `Pedir a vez` simultâneo (`Bruno` + `Helena`): `Bruno` venceu para `Clara`; `Helena` foi sobrescrita silenciosamente (botão voltou para `Pedir a vez`, sem aviso de preterição). Histórico duplicou autores: **`"Bruno Bruno pediu a vez para Clara"`** e **`"Helena Helena pediu a vez para Clara"`**. | `report/v01-v06-rest.json` |
| **V-07a** | `B-09` | **Confirmada c/ correção** | **`#peek` corrigido por resolução (veja tabela abaixo!)**: em `1920×1080`, **`0 px²`** sobre `#unstable`, `Vista` e `Meu local` (cobre **apenas `Aguardando Helena`: `94,6%` Bruno / `100%` Clara**). Em **`1366×768`**, cobre **`100%` de `#unstable`, `31,3%` de `Vista`, `31,3%` de `Meu local` e `100%` de `Aguardando Helena`**. | [`v07-peek-1920.png`](../shots/v07-peek-1920.png), [`v07-peek-1366.png`](../shots/v07-peek-1366.png) |
| **V-07b** | Fluxo `review` | **Confirmada** | Com `Predador Voraz - Cão de Tíndalos` engajado em `Clara` (`db/aux-review.sqlite`), clicar em `Mover` exibe aviso de *"Toque em um destino iluminado ou arraste sua miniatura"*, mas **clicar no destino não abre `review`** (`clickOnlyOpenedReview: false`). **Arrastar `Agnes Baker` → `Gazeta de Arkham`** mostra tooltip `Gazeta de Arkham · revisar` e abre **`Jogada fora das regras`**. **Cancelar** manteve `Estação Ferroviária` (`used: []`). **Executar mesmo assim** moveu para `Gazeta de Arkham` (`used: ["Mover"]`) e gravou no Histórico: `"Regra da mesa · Moveu · Gazeta de Arkham · Engajado com um monstro que restringe esta ação."` | [`v07-review-engajado.png`](../shots/v07-review-engajado.png) |

---

## Detalhamento `V-07a` — Geometria Exata de `#peek` (`px²`)

| Resolução | Cliente | `#peek` rect | `#unstable` (`27.090 px²`) | `Vista` (`2.016 px²`) | `Meu local` (`2.880 px²`) | `Aguardando Helena` (`5.032 px²`) |
|---|---|---|---|---|---|---|
| `1920×1080` | `Bruno` | `(18, 380, 259×450)` | **`0 px² (0%)`** | **`0 px² (0%)`** | **`0 px² (0%)`** | **`4.760 px² (94,6%)`** |
| `1920×1080` | `Clara` | `(10, 335, 275×479)` | **`0 px² (0%)`** | **`0 px² (0%)`** | **`0 px² (0%)`** | **`5.032 px² (100%)`** |
| `1366×768` | `Bruno` / `Clara` | `(10, 103, 275×479)` | **`27.090 px² (100%)`** | **`630 px² (31,3%)`** | **`900 px² (31,3%)`** | **`5.032 px² (100%)`** |

> **Correção ao achado `B-09` da Frente B**: a sobreposição de `#peek` sobre `#unstable` e `Vista`/`Meu local` **não ocorre em `1920×1080`** (há `94 px` de folga vertical abaixo de `#unstable`). Ela é severa em **`1366×768`**, enquanto em `1920×1080` o `#peek` cobre apenas a pílula `Aguardando ...`.

## Nota de Reconciliação (`V-03`)
- A Frente B reportou `8/9` botões fora da dobra; a Frente C reportou `8/8`. A contagem exata em sala limpa confirmou **`9` botões totais** no modal da Vitrine (`Pimenta-do-reino`), sendo **`1` visível no header (`Fechar ×`)** e **`8` totalmente abaixo da dobra** (`Pagar $1`, `Virar`, `Ampliar`, `Minha mão`, `Descartar`, `Ao topo`, `Ao fundo`, `Entregar`).

## Limpeza e Bancos Isolados
- `db/clean-repro.sqlite` (`73.728 B`): `0` `nathaniel-cho`, `0` `bob-jenkins`.
- `db/clean-v01-v06.sqlite` (`188.416 B`): `0` `nathaniel-cho`, `0` `bob-jenkins`.
- `db/aux-review.sqlite` (`45.056 B`): `0` `nathaniel-cho`, `0` `bob-jenkins` (seed auxiliar documentado: monstro engajado em `Clara` e remoção de `g.question` de preparação para isolar o teste de `Mover` engajado).
- Processos `node server/main.js` ativos: **`0`**. Portas verificadas livres: `49205, 55825, 60639, 60660, 60720, 60753, 65240`.
- Nenhum código ou token privado registrado neste relatório.
