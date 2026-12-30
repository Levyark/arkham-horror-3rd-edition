# Auditoria Visual Mobile · Agente A · Celular (`agente-a-celular`)

- **Execução**: `2026-12-28-2205`
- **Data/hora**: `2026-12-28T22:21-03:00`
- **HEAD do repositório**: `bce19220620698669a4fda0b20d707cb79a0afda` (com alterações locais preservadas intactas)
- **Ambiente**: Windows (`win32 x64`, PowerShell 5.1) · Node `v26.14.0` · Playwright `^1.66.0` · Chrome `159.0.8154.113` (`headless`, `--enable-unsafe-swiftshader`)
- **Renderizador WebGL efetivo**: `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` (`WebGL 2.0`)
- **Modo gráfico e toque**: `figures='eco'`, `quality='low'`, `motion='on'`, `animationScheduler='timer'`, `deviceScaleFactor=2`, `hasTouch=true`, `isMobile=true`
- **Resoluções auditadas (pixels CSS)**: `360×800` (retrato), `390×844` (retrato) e `844×390` (paisagem)
- **Isolamento**:
  - Pasta exclusiva: `experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular/`
  - Servidores próprios: `127.0.0.1:4411` (`db/audit.sqlite`, PID `31564`), `127.0.0.1:4412` (`db/reverify.sqlite`, PID `33004`) e `127.0.0.1:4415` (`db/touch-drag.sqlite` / `db/touch-drag2.sqlite`, PIDs `29064`/`29176`) — todos encerrados e portas livres.
  - Erros capturados: `0` console, `0` página, `0` HTTP `>= 400`
- **Cenário e elenco**: `approach_of_azathoth` com `agnes-baker`, `tommy-muldoon`, `stella-clark`, `mark-harrigan`, `diana-stanley` e `rex-murphy` (nomes fictícios: `Clara`, `Bruno`, `Helena`, `Lucas`, `Sofia`, `Mateus`). **`nathaniel-cho` e `bob-jenkins` estritamente excluídos.**
- **Diferenciação explícita**: no **lobby** foi testado o fluxo **solo multi-investigador** (1 cliente adicionando assentos: `2/5 · sala 2/6`); na **mesa**, foi testada a sala com **6 assentos semeados no SQLite isolado e vistos de 1 cliente** (os 6 clientes simultâneos são escopo do Agente C).

## Totais Consolidados (pós re-verificação em `scrollY=0`)

| Grupo | Total | PASS | FAIL | BLOCKED | NOT_RUN |
| --- | ---: | ---: | ---: | ---: | ---: |
| `360×800` (retrato) | 17 | 15 | 2 | 0 | 0 |
| `390×844` (retrato) | 17 | 16 | 1 | 0 | 0 |
| `844×390` (paisagem) | 17 | 12 | 4 | 1 | 0 |
| Fluxos móveis especiais | 7 | 6 | 1 | 0 | 0 |
| **Total geral** | **58** | **49** | **8** | **1** | **0** |

> **Nota de transparência metodológica**: na primeira passagem (`audit-mobile.mjs`), `DICE`, `CONFIG` e `SHORTCUTS` em `360×800` e `390×844` acusaram falso negativo/bloqueio porque a página estava com `scrollY > 0` após o toque em `#actionBar` (deixando `#top` com `y < 0`). Na re-verificação controlada em `scrollY = 0` (`reverify-mobile.mjs`), todos os 6 casos passaram integralmente (`overflowX: false`, `speedInModal: true`). Já em `844×390`, `DICE`, `CONFIG` e `SHORTCUTS` continuam falhando/bloqueados por defeito real de layout (`x > 844`, `canScrollTop: false`).

## Seeds Utilizados (SQLite Isolado)

| Código | Banco | Finalidade |
| --- | --- | --- |
| `A000000001` | `db/audit.sqlite` | Mesa 6 assentos semeados (vista de 1 cliente), cartas/aliados na mão (`Zora Larson`, `Grace Bechman`, `Arthur Johnson`, `Tetsuo Mori`, `Contos de Fadas`), `Amuleto da Mamãe`, `Patavinas`, `$6`, `2` pistas, Vida/Sanidade `4`. |
| `A000000002` | `db/audit.sqlite` | Encontro guiado longo (`eventos-6-61b1b5` / `39605` em *Praça da Independência*): `Vitrine · Curiosidade` com 4 itens, `<details>` de descarte, `Confirmar seleção`, `Passar`, `Continuar manualmente`. |
| `A000000003` | `db/audit.sqlite` | Encontro guiado com escolha (`eventos-18-9e0dac` / `1710` em *Clube do Tique-Taque*): `Gastar $1` / `Recusar` / `Continuar manualmente`. |
| `A000000004` | `db/audit.sqlite` | Decisão pendente de distribuição de dano e horror (`2/2`) via `apply(a:'injury')` com `Amuleto da Mamãe`, `Patavinas` e 3 aliados. |
| `A000000005` | `db/audit.sqlite` | Fase do Mito com Explosão de Portais (`bag=[4,0,4,0]`) para checar `.effectPreview` antes e depois de `visibilitychange`. |
| `A000000006` | `db/audit.sqlite` | Cura com aliado (`Zora Larson` + `Contos de Fadas` + `Grace Bechman` ferida + Agnes ferida). |
| `B000000001` | `db/reverify.sqlite` | Re-verificação em `scrollY=0` (Dados, Configurações, Atalhos, Popover, `#top`, `#tray .tabs`, zoom de carta e ciclo completo `Preparar · Defender → Teste · Defender → Aplicar resultado`). |
| `B000000002` | `db/reverify.sqlite` | Re-verificação de sobreposição transitória do toast `#notice` sobre o modal do Mito. |

## Matriz Completa de Casos

| Caso | Janela | Área | Resultado | Passos / Observação | Evidência relativa |
| --- | --- | --- | --- | --- | --- |
| `HOME-360x800` | `360×800` | Início | **PASS** | Sem overflow X; botões nítidos e alcançáveis. | `shots/360x800-01-home.png` |
| `LOBBY-360x800` | `360×800` | Lobby | **PASS** | Solo multi-investigador (`2/5 · sala 2/6`, `approach_of_azathoth`), sem overflow X. | `shots/360x800-02-lobby.png` |
| `MESA-360x800` | `360×800` | Mesa | **PASS** | 6 assentos semeados visíveis; zero colisões entre `.camera`/`#unstable`/`#actionBar`/`#last`. (Obs. dobra inferior em `DEF-A05`). | `shots/360x800-03-mesa.png` |
| `REACH-360x800` | `360×800` | Rodapé | **PASS** | Botões principais com `elementFromPoint` positivo. | `report/raw-results.json` |
| `HAND-360x800` | `360×800` | Mão | **PASS** | Aba `Minha mão` e rolagem horizontal da faixa `.strip`. | `shots/360x800-04-mao.png` |
| `CARD-360x800` | `360×800` | Carta | **PASS** | Leitor e `Ampliar` cabem no modal sem overflow X. | `shots/360x800-05b-carta-ampliada.png` |
| `ACTION-POP-360x800` | `360×800` | Barra ações | **FAIL** | Popover `?` **100% recortado/invisível** por `#actionBar` (`overflow-x:auto; overflow-y:hidden` + `backdrop-filter`). Freq: **2/2**. | `shots/360x800-06-action-popover.png` |
| `HEADER-TABS-CLIP-360x800` | `360×800` | Cabeçalho/Abas | **FAIL** | Botão `Usar agora · 2` em `#tray .tabs` cortado à direita (`x=256..371 > 360`). Freq: **2/2**. | `shots/360x800-03-mesa.png` |
| `ACTIONS-MODAL-360x800` | `360×800` | Ações modal | **PASS** | Modal `Ações · 0/2` íntegro e rolável. | `shots/360x800-06b-actions-modal.png` |
| `ACTIONS-BACK-REJECT-360x800` | `360×800` | Fluxo ações | **PASS** | `Voltar` (`cancelPlan`) e ciclo completo `Preparar · Defender → Lançar → Teste · Defender` aprovados. | `shots/reverify-360x800-teste-defender.png` |
| `DICE-360x800` | `360×800` | Dados | **PASS** | Re-verificado em `scrollY=0`: gaveta `Ferramentas` e modal `Preparar · Teste` sem overflow X. | `shots/reverify-360x800-ferramentas.png` |
| `CONFIG-360x800` | `360×800` | Configurações | **PASS** | Re-verificado em `scrollY=0`: rolagem até `#speed` OK (`speedInModal=true`). | `shots/reverify-360x800-config.png` |
| `SHORTCUTS-360x800` | `360×800` | Atalhos | **PASS** | Re-verificado em `scrollY=0`: modal `Atalhos da mesa` sem overflow X. | `report/reverify-results.json` |
| `ENCOUNTER-LONG-360x800` | `360×800` | Encontro | **PASS** | `Vitrine · Curiosidade` com 4 itens, `<details>` e rolagem até `Continuar manualmente`. | `shots/360x800-10-encontro-longo.png` |
| `ENCOUNTER-CHOICE-360x800` | `360×800` | Encontro | **PASS** | `Gastar $1` / `Recusar` / `Continuar manualmente` legíveis e alcançáveis. | `shots/360x800-10b-encontro-escolha.png` |
| `HEAL-ALLY-360x800` | `360×800` | Cura aliado | **PASS** | `Zora Larson` + `Contos de Fadas` com seletor de paciente e botão `Ativar` alcançável. | `shots/360x800-11-cura-aliado.png` |
| `HARM-360x800` | `360×800` | Dano/Horror | **PASS** | `Amuleto da Mamãe`, `Patavinas` e 3 aliados com rolagem até `Confirmar distribuição`. | `shots/360x800-12-dano-horror.png` |
| `HOME-390x844` | `390×844` | Início | **PASS** | Sem overflow X. | `shots/390x844-01-home.png` |
| `LOBBY-390x844` | `390×844` | Lobby | **PASS** | Solo multi-investigador (`2/5 · sala 2/6`), sem overflow X. | `shots/390x844-02-lobby.png` |
| `MESA-390x844` | `390×844` | Mesa | **PASS** | 6 assentos semeados visíveis, `Usar agora · 2` cabe inteiro, zero colisões. | `shots/390x844-03-mesa.png` |
| `REACH-390x844` | `390×844` | Rodapé | **PASS** | Controles principais tocáveis (`elementFromPoint` positivo). | `report/raw-results.json` |
| `HAND-390x844` | `390×844` | Mão | **PASS** | Aba `Minha mão` e faixa horizontal OK. | `shots/390x844-04-mao.png` |
| `CARD-390x844` | `390×844` | Carta | **PASS** | Leitor e `Ampliar` íntegros (`img.read` `316×490`). | `shots/390x844-05b-carta-ampliada.png` |
| `ACTION-POP-390x844` | `390×844` | Barra ações | **FAIL** | Popover `?` **100% recortado/invisível** por `#actionBar`. Freq: **2/2**. | `shots/390x844-06-action-popover.png` |
| `HEADER-TABS-CLIP-390x844` | `390×844` | Cabeçalho/Abas | **PASS** | `#top` e `#tray .tabs` cabem inteiros em `390 px`. | `report/reverify-results.json` |
| `ACTIONS-MODAL-390x844` | `390×844` | Ações modal | **PASS** | Modal `Ações · 0/2` íntegro e rolável. | `shots/390x844-06b-actions-modal.png` |
| `ACTIONS-BACK-REJECT-390x844` | `390×844` | Fluxo ações | **PASS** | `Voltar` (`cancelPlan`) OK. | `report/raw-results.json` |
| `DICE-390x844` | `390×844` | Dados | **PASS** | Re-verificado em `scrollY=0`: modal de dados OK. | `report/reverify-results.json` |
| `CONFIG-390x844` | `390×844` | Configurações | **PASS** | Re-verificado em `scrollY=0`: rolagem até `#speed` OK. | `report/reverify-results.json` |
| `SHORTCUTS-390x844` | `390×844` | Atalhos | **PASS** | Re-verificado em `scrollY=0`: `Atalhos da mesa` legível e sem overflow X. | `shots/reverify-390x844-atalhos.png` |
| `ENCOUNTER-LONG-390x844` | `390×844` | Encontro | **PASS** | Modal e rolagem até o fim OK. | `shots/390x844-10-encontro-longo.png` |
| `ENCOUNTER-CHOICE-390x844` | `390×844` | Encontro | **PASS** | Escolha `Gastar $1` / `Recusar` OK. | `shots/390x844-10b-encontro-escolha.png` |
| `HEAL-ALLY-390x844` | `390×844` | Cura aliado | **PASS** | Seletor de paciente e `Ativar` OK. | `shots/390x844-11-cura-aliado.png` |
| `HARM-390x844` | `390×844` | Dano/Horror | **PASS** | `Amuleto`, `Patavinas`, aliados e `Confirmar distribuição` totalmente visíveis. | `shots/390x844-12-dano-horror.png` |
| `HOME-844x390` | `844×390` | Início | **PASS** | Sem overflow X. | `shots/844x390-01-home.png` |
| `LOBBY-844x390` | `844×390` | Lobby | **PASS** | Solo multi-investigador sem overflow X. | `shots/844x390-02-lobby.png` |
| `MESA-844x390` | `844×390` | Mesa | **PASS** | Área `#world` sem colisões internas (corte do `#top` tratado em `HEADER-TABS-CLIP-844x390`). | `shots/844x390-03-mesa.png` |
| `REACH-844x390` | `844×390` | Rodapé | **PASS** | Barra `#actionBar` e `#tray` alcançáveis. | `report/raw-results.json` |
| `HAND-844x390` | `844×390` | Mão | **PASS** | Faixa horizontal exibe todas as cartas confortavelmente. | `shots/844x390-04-mao.png` |
| `CARD-844x390` | `844×390` | Carta | **PASS** | Leitor e `Ampliar` sem overflow X. | `shots/844x390-05b-carta-ampliada.png` |
| `ACTION-POP-844x390` | `844×390` | Barra ações | **FAIL** | Popover `?` cortado para 1 linha (`overflow-y:hidden` em `#actionBar`), `Executar Defender` atrás de `#tray`. Freq: **2/2**. | `shots/844x390-06-action-popover.png` |
| `HEADER-TABS-CLIP-844x390` | `844×390` | Cabeçalho/Abas | **FAIL** | `#top` `scrollW=1054..1058 > 844`, `canScrollTop=false`. 6º avatar, `Desfazer`, `Buscar`, `Ferramentas` e `☰ Sala` inacessíveis. Freq: **2/2**. | `shots/844x390-03-mesa.png` |
| `ACTIONS-MODAL-844x390` | `844×390` | Ações modal | **PASS** | Modal `Ações` íntegro. | `shots/844x390-06b-actions-modal.png` |
| `ACTIONS-BACK-REJECT-844x390` | `844×390` | Fluxo ações | **PASS** | `Voltar` (`cancelPlan`) OK. | `report/raw-results.json` |
| `DICE-844x390` | `844×390` | Dados | **FAIL** | `Ferramentas` fora da viewport (`x=929..1027 > 844`), `toolsTappableNormal=false`. Freq: **2/2**. | `report/reverify-results.json` |
| `CONFIG-844x390` | `844×390` | Configurações | **FAIL** | `☰ Sala` fora da viewport (`x=1027..1058 > 844`), `adminTappableNormal=false`. Freq: **2/2**. | `report/reverify-results.json` |
| `SHORTCUTS-844x390` | `844×390` | Atalhos | **BLOCKED** | Bloqueado porque `☰ Sala` está inacessível fora da tela em `844×390`. | `report/reverify-results.json` |
| `ENCOUNTER-LONG-844x390` | `844×390` | Encontro | **PASS** | `Vitrine · Curiosidade` legível e rolável até `Continuar manualmente`. | `shots/844x390-10-encontro-longo.png` |
| `ENCOUNTER-CHOICE-844x390` | `844×390` | Encontro | **PASS** | Escolha `Gastar $1` / `Recusar` OK. | `shots/844x390-10b-encontro-escolha.png` |
| `HEAL-ALLY-844x390` | `844×390` | Cura aliado | **PASS** | Seletor de paciente e `Ativar` alcançáveis. | `shots/844x390-11-cura-aliado.png` |
| `HARM-844x390` | `844×390` | Dano/Horror | **PASS** | Rolagem até `Confirmar distribuição` OK em paisagem. | `shots/844x390-12-dano-horror.png` |
| `FLOW-ROTATE-HARM` | `390×844 ↔ 844×390` | Rotação | **PASS** | Modal `Distribuir perdas` sobreviveu à rotação ida e volta sem overflow e com rolagem funcional. | `shots/flow-rotacao-dano-844x390.png` |
| `FLOW-VISIBILITY-RELOAD-DECISION` | `390×844` | Retorno aba | **PASS** | Após `visibilitychange` e `reload`, decisão pendente `Distribuir perdas` foi restaurada intacta. | `shots/flow-retorno-aba-decisao-pendente.png` |
| `FLOW-MYTH-PREVIEW-VIS` | `390×844` | Retorno aba | **PASS** | Prévia `.effectPreview` manteve pixels renderizados após `visibilitychange` (obs. sobreposição transitória do `#notice` em `DEF-A04`). | `shots/flow-myth-preview-pos-visibility.png` |
| `FLOW-TOUCH-DRAG-MINI` | `390×844` | Toque mapa | **PASS** | Com peão desobstruído (após pan), toque longo `≥380 ms` via `__arkhamTest.piece('p0')` → `project('Estação Ferroviária')` moveu **2/2** (`Gazeta de Arkham → Estação Ferroviária`, `Desfazer 6→7`, `1 de 2 ações livres`). | `shots/touch-unobstructed-1-during.png` |
| `FLOW-TOUCH-DRAG-TOP-DEFAULT` | `390×844` | Toque mapa | **FAIL** | Na vista `Superior` padrão sem pan prévio, o cartão `#unstable` (`x=6..162, y=238..327`) cobre `p0` (`x=104, y=310`; `hitInsideUnstable=true`, **2/2**), impedindo o arrasto direto (`DEF-A06`). | `shots/touch-longpress-1-before.png` |
| `FLOW-TOUCH-PAN-OUTSIDE` | `390×844` | Toque mapa | **PASS** | Toque em área vazia (`distFromP0=299 px`) deslocou a câmera (`cameraMoved=true`) mantendo `p0` em `Gazeta de Arkham` (`pawnStayed=true`, `modalOpened=false`). | `shots/touch-pan-outside-after.png` |
| `FLOW-TOUCH-PINCH-ZOOM` | `390×844` | Toque mapa | **PASS** | Pinça com 2 dedos (`Input.dispatchTouchEvent`) alterou visivelmente a câmera/zoom do mapa WebGL. | `shots/flow-touch-after-pinch.png` |

## Defeitos Detalhados (Priorizados)

1. **`DEF-A01` · ALTA — Popover `?` da barra flutuante `#actionBar` recortado em todas as 3 resoluções móveis (`2/2` cada)**
   - **Esperado**: exibir descrição, modificador e botão `Executar <ação>` sobre o mapa.
   - **Observado**: em `360×800` e `390×844` fica **100% invisível**; em `844×390` aparece só o título e metade da 1ª linha. `#actionBar` possui `overflow-x:auto; overflow-y:hidden` (`client/styles.css:347`, `client/visual.css:398`) e `backdrop-filter` (`client/visual.css:142`), criando *containing block* que recorta `.actionPopover` mesmo com `position:fixed`.
   - **Impacto**: bloqueio de interação com a ajuda/execução rápida da barra flutuante no celular.
   - **Recomendação (sem alterar o jogo)**: renderizar `.actionPopover` em portal fora de `#actionBar` (ex.: `body`/`dialog`) ou remover `backdrop-filter`/`overflow-y:hidden` em mobile.
   - **Evidências**: `shots/360x800-06-action-popover.png`, `shots/390x844-06-action-popover.png`, `shots/844x390-06-action-popover.png`.

2. **`DEF-A02` · ALTA — Cabeçalho `#top` estoura horizontalmente em `844×390` com 6 jogadores (`2/2`)**
   - **Esperado**: quebrar linha ou permitir rolagem horizontal até o fim.
   - **Observado**: `#top` mede `1054–1058 px` dentro de `844 px` sem rolagem (`canScrollTop: false`). O 6º avatar, `Desfazer`, `Buscar`, `Ferramentas` e `☰ Sala` ficam fora da tela (`toolsTappableNormal: false`, `adminTappableNormal: false`). Regras `@media(min-width:801px)` em `client/visual.css:332–334,385–386` sobrepõem o `flex-wrap:wrap` de `client/styles.css:366`.
   - **Impacto**: em celular na horizontal com 6 jogadores, impede acesso a Dados, Baralhos, Peças, Monstros, Buscar, Configurações, Atalhos e Sala.
   - **Recomendação**: restringir as regras de desktop com `(min-height:521px)` ou habilitar `overflow-x:auto` + quebra em paisagem baixa.
   - **Evidências**: `shots/844x390-03-mesa.png`, `report/reverify-results.json`.

3. **`DEF-A03` · MÉDIA — Botão direito em `#tray .tabs` cortado em `360×800` e `390×844` (`2/2` cada)**
   - **Esperado**: texto e contador totalmente visíveis em `360 px` e `390 px`.
   - **Observado**: em `360×800`, `Usar agora · 2` termina em `x=371 > 360` (corta `· 2`). Em `390×844` sem recursos disponíveis, `Habilidades e bens` termina em `x=401 > 390` (corta para `Habilidades e be`).
   - **Impacto**: oculta contador de recursos ativáveis em `360 px` e trunca rótulo padrão em `390 px`.
   - **Recomendação**: reduzir padding/gap das abas em `<=400 px` ou usar rótulos curtos (`Usar · 2` / `Bens`).
   - **Evidências**: `shots/360x800-03-mesa.png`, `shots/touch-longpress-1-before.png`, `report/touch-drag2-results.json`.

6. **`DEF-A06` · ALTA — Cartão `#unstable` cobre `p0` em `Vista → Superior` padrão em `390×844` (`2/2`)**
   - **Esperado**: peão inicial livre para toque longo e arrasto na vista superior sem pan prévio.
   - **Observado**: `#unstable` (`x=6..162, y=238..327`) intercepta `p0` (`x=104, y=310`, `hitTag="SPAN"`, `hitInsideUnstable=true`). Após pan manual, o arrasto por toque longo (`≥380 ms`) moveu **2/2** (`Gazeta de Arkham → Estação Ferroviária`).
   - **Recomendação**: recolher/compactar `#unstable` em retrato mobile ou ajustar enquadramento inicial da câmera Superior.
   - **Evidências**: `shots/touch-longpress-1-before.png`, `shots/touch-unobstructed-1-during.png`, `report/touch-drag2-results.json`.

4. **`DEF-A04` · BAIXA — Toast transitório `#notice` sobrepõe título/`Fechar ×` do modal na fase do Mito (`2/2`)**
   - **Esperado**: notificação posicionada sem cobrir o cabeçalho ou botão fechar do modal aberto.
   - **Observado**: `#notice` (`y=84..129`, `x=63..327`) cruza `h2` e `Fechar ×` (`y=79..119`, `x=274..353`) por alguns segundos após sortear ficha de Mito.
   - **Recomendação**: reposicionar `#notice` quando `dialog[open]` estiver ativo.
   - **Evidências**: `shots/flow-myth-preview-pos-visibility.png`, `report/reverify-results.json`.

5. **`DEF-A05` · BAIXA — Acabamento: linha `Vez de Clara · 2 de 2 ações livres` partida na dobra inicial de `360×800` e comportamento de `Ampliar` no leitor de carta**
   - **Observado**: em `360×800`, a linha de turno aparece cortada horizontalmente na borda inferior inicial (mas visível ao rolar). Em `390×844`, `Ampliar` mantém `img.read` `316×490 px` sem *lightbox* separado.
   - **Evidências**: `shots/360x800-03-mesa.png`, `shots/360x800-05b-carta-ampliada.png`.

## Limitações de Regra / Escopo (Separadas de Layout)

- No lobby, solo multi-investigador limita a `5` assentos na mesma aba (`2/5 · sala 2/6`); `6` jogadores exigem múltiplos clientes ou assentos semeados.
- Cartas de encontro guiado exibem o verso genérico no modal quando não possuem arte individual frontal vinculada ao local.
- Retratos abaixo da dobra no `fullPage` do lobby (`Stella Clark`, `Winifred Habbamock`, etc.) aparecem escuros devido a `loading="lazy"` antes de rolar a página.

## Reprodução e Encerramento

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular/scripts/audit-mobile.mjs
node experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-a-celular/scripts/reverify-mobile.mjs
```

- **Trace Playwright**: `traces/trace-390x844.zip`
- **Processos/portas encerrados**: PID `31564` (porta `4411` livre) e PID `33004` (porta `4412` livre).
