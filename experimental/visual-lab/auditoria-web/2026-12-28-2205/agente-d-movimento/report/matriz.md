# Relatório — Agente D · Movimento (`agente-d-movimento`)

- **Execução**: `2026-12-28-2205` (Onda 3, isolada — sem outra carga gráfica do swarm)
- **Data/hora**: `2026-12-29T01:46Z–02:00Z` (local UTC-3: `2026-12-28 22:46–23:00`)
- **Diretório raiz auditado**: `C:\Users\levya\Documents\Arkham Experimental`
- **Estado Git**: diretório **não é repositório Git** (`git rev-parse HEAD` retornou `fatal: not a git repository`).
- **Escopo exclusivo**: `experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-d-movimento/`
- **Alterações no jogo**: **nenhuma** (diagnóstico e evidências reproduzíveis apenas).

## 1. Ambiente e Renderizador

| Item | Valor |
|---|---|
| Node.js | `v26.14.0` |
| SO / Arquitetura | Windows (`win32` / `x64`), PowerShell `5.1` |
| Navegador | Google Chrome `159.0.8154.113` (headless, Playwright `channel: 'chrome'`) |
| Args de lançamento | `--enable-unsafe-swiftshader` (fallback; **GPU real selecionada**) |
| Renderizador WebGL real (`UNMASKED_RENDERER_WEBGL`) | `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| `EXT_disjoint_timer_query_webgl2` | Disponível (`true`), porém **não amostrado** no probe — todos os tempos `renderCallCpuMs` reportam **tempo de chamada CPU/driver** de `renderer.render()`, **NÃO tempo de GPU**. |
| Janelas (pixels CSS) | Desktop `1920×1080` (`dpr=1`); Mobile `390×844` (`hasTouch: true`, `isMobile: true`, `dpr=2`, `pixelRatio` WebGL capado em `1.25` pelo `board.js`). |
| Porta / Banco isolado | `HOST=127.0.0.1`, `PORT=4414` (`ARKHAM_DB` absoluto em `db/audit.sqlite` e `db/audit-verify.sqlite`). |
| Erros coletados (`console`/`pageerror`/`HTTP >= 400`) | **0 erros** em benchmark, **0 erros** no percurso desktop/mobile, **0 erros** na verificação repetida. |

## 2. Mesa de Referência e Seeds

Cenário **`approach_of_azathoth`** (*Azathoth se Aproxima*), **6 assentos semeados vistos de 1 cliente** (assento `0` = `Clara` / host; **não** é solo multi-investigador nem 6 clientes simultâneos independentes). `nathaniel-cho` e `bob-jenkins` estritamente excluídos.

| ID | Código | Fase | Preparação (via `server/store.js` + `server/engine.js`) |
|---|---|---|---|
| `ref6` | `C16EFB5A13` | R1 · Ação (`0`) | 6 heróis em `Estação Ferroviária`, pergunta inicial (`A Trabalho`) limpa (`steps=[]`, `question=null`). |
| `events6` | `ACB5A3C69D` | R1 · Ação (`0`) | 2 fichas `Perdição` em `Gazeta de Arkham` (+1 pela UI dispara `Anomalia` em `Zona Norte`) e 1 carta de `itens` comprada na mão de `Clara`. |
| `myth6` | `4E0870E6A2` | R1 · Mito (`3`) | `bag=[0,2,1,4]` (topo `4` = *Explosão de Portais*), `myth=0` em todos. |
| `bench6` | `8B7F4BB701` | R1 · Ação (`0`) | 6 investigadores distribuídos (`Estação Ferroviária`, `Praça da Independência`, `Lanchonete da Velma`, `Docas do Rio`, `Cemitério`, `Gazeta de Arkham`). |
| `audit-verify.sqlite` | (5 salas frescas) | Variável | `myth_mob` (R1 Mito, topo `4`), `burn_desk`/`burn_mob` (+1 item na mão), `stage_idle`, `post_dice`. |

> **Observação sobre variantes de miniatura (`figures='eco'`)**: no acervo local (`private/art/`), `tommy-muldoon`, `stella-clark`, `mark-harrigan` e `diana-stanley` possuem `-r2-eco-anim.glb`, enquanto `agnes-baker` (`agnes-baker-anim.glb`, 4,59 MB) e `rex-murphy` (`rex-murphy-r2-anim.glb`, 5,25 MB) **não possuem variante `-eco`** e fazem fallback para o arquivo padrão. Mesmo assim, `calls` do WebGL manteve-se igual (`254` em `1920×1080`, `253` em `390×844`) porque o modo econômico reduz geometria/textura de 4 das 6 malhas, não o número de draw calls.

## 3. Comparativo Controlado (`on`/`eco` × `timer`/`raf30`, `/?e2e`)

Mesma cena (`bench6`), mesma câmera (`inspect` em `p0` / `Estação Ferroviária`), `shadows=true`, sem `palco-jogo.js` (`/?e2e` para que `window.__arkhamTest.setRenderProbe(..., true)` não conflite com o probe próprio do palco). **Quadros do navegador (`requestAnimationFrame` independente)** separados de **renders WebGL/animações (`setRenderProbe`)**.

| Janela | Modo | Agendador | Duração (ms) | Navegador `rAF` (n / FPS / med / P95) | WebGL Render (n / FPS / med / P95) | `renderCallCpuMs` med / P95 (CPU/driver, NÃO GPU) | `animationMs` med / P95 | `timerWaitMs` med / P95 | `rafWaitMs` med / P95 | `animToFrameMs` med / P95 | `updates` | JS Heap antes→depois (MB) |
|---|---|---|---:|---|---|---|---|---|---|---|---:|---|
| `1920×1080` | `on` | `timer` | 9013.5 | 178 / 19.75 / 55.8 ms / 57.7 ms | 166 / 18.42 / 56.0 ms / 57.8 ms | 4.30 / 5.50 ms | 0.40 / 0.80 ms | 45.00 / 47.20 ms | 25.10 / 51.70 ms | 15.80 / 37.70 ms | 211 | 48.27 → 47.17 |
| `1920×1080` | `on` | `raf30` | 9001.2 | 167 / 18.55 / 56.6 ms / 58.7 ms | 161 / 17.89 / 57.0 ms / 58.0 ms | 4.00 / 5.20 ms | 0.30 / 0.50 ms | n/a (0) | 0.00 / 0.00 ms | 0.00 / 0.10 ms | 161 | 52.34 → 46.16 |
| `1920×1080` | `eco` | `timer` | 9000.8 | 189 / 21.00 / 56.1 ms / 57.3 ms | 163 / 18.11 / 56.3 ms / 57.3 ms | 4.00 / 5.20 ms | 0.30 / 0.70 ms | 45.50 / 47.60 ms | 24.00 / 51.90 ms | 14.80 / 37.70 ms | 209 | 45.06 → 56.75 |
| `1920×1080` | `eco` | `raf30` | 9005.6 | 166 / 18.43 / 55.4 ms / 57.0 ms | 164 / 18.21 / 55.3 ms / 56.2 ms | 3.90 / 5.20 ms | 0.30 / 0.40 ms | n/a (0) | 0.00 / 0.00 ms | 0.00 / 0.10 ms | 164 | 48.85 → 46.63 |
| `390×844` | `eco` | `timer` | 8002.9 | 358 / 44.73 / 8.5 ms / 55.2 ms | 169 / 21.12 / 50.4 ms / 55.4 ms | 4.60 / 7.20 ms | 0.40 / 0.70 ms | 42.80 / 47.60 ms | 13.50 / 49.90 ms | 8.20 / 36.40 ms | 191 | 113.12 → 53.17 |
| `390×844` | `eco` | `raf30` | 8001.4 | 717 / 89.61 / 8.5 ms / 46.4 ms | 224 / 28.00 / 33.6 ms / 53.4 ms | 5.50 / 8.70 ms | 0.50 / 0.80 ms | n/a (0) | 0.00 / 0.10 ms | 0.00 / 0.10 ms | 224 | 48.81 → 54.57 |

**Leitura técnica**:
- Em `1920×1080` (canvas `1610×751`, `shadows=true`), os 4 pares convergem em ~**18 FPS** (`P95 56.2–58.0 ms`), embora `renderCallCpuMs` (CPU/driver) seja apenas `3.9–4.3 ms` e `animationMs` `0.3–0.4 ms`. Isso indica gargalo fora do JS/CPU de animação (apresentação/compositor headless ou taxa de preenchimento/shadowmap de 2048×2048); **não atribuído à GPU** por falta de amostragem `EXT_disjoint_timer_query_webgl2`.
- Em `390×844` (canvas `487×506`), **`eco + raf30` entregou `28.00 FPS` (`med 33.6 ms`) vs `21.12 FPS` (`med 50.4 ms`) em `eco + timer`** — próximo do teto de 30 FPS e com acoplamento **1:1** (`224 updates` / `224 renders`, `animationToFrameMs P95 = 0.1 ms` vs `36.4 ms` em `timer`).

## 4. Ociosidade (`/?e2e` vs `/` com `palco-jogo.js`)

| Cena / Contexto | Duração (ms) | Renders WebGL / Clears | `rAF` do navegador | Resultado |
|---|---:|---:|---:|---|
| `e2e_1920_iso_idle_3.5s` (`/?e2e`, `iso`, repouso) | 3500 | `0` renders | 382 | PASS — parada real |
| `e2e_1920_iso_post_dice_3.5s` (1 s após `endRoll`) | 3501 | `10` renders | 312 | Cauda finita do clipe one-shot `trigger` |
| `post_dice_1s_to_4.5s` (repetição `audit-verify`) | 3500 | `19` renders | — | Cauda finita do clipe |
| `post_dice_4.5s_to_8s` (repetição `audit-verify`) | 3500 | **`0` renders** | — | PASS — parada confirmada após término do clipe |
| `e2e_1920_inspect_motion_on_3.5s` | 3503 | `60` renders | 62 | Esperado (`inspect` anima `idle` com `near=true`) |
| `e2e_1920_inspect_motion_off_3.5s` | 3501 | **`0` renders** | 369 | PASS — parada real |
| `e2e_390_iso_idle_3.5s` | 3501 | **`0` renders** | 400 | PASS — parada real |
| `stage_1920_iso_idle_motion_on_3.5s` (rodada 1, palco montando) | 3503 | `0` clears | 308 | Ainda compilando shaders na janela inicial |
| `stage_1920_iso_idle_motion_on_confirmed` (rodada 2, `comPalco=true`) | 3508 | `76` clears / `12` frames (`med 78.0 ms`) | — | **FAIL** — continua renderizando ocioso |
| `stage_1920_iso_idle_motion_off_3.5s` (rodada 1, `motion='off'`) | 3503 | **`1105` clears / `65` frames (`med 52.6 ms`)** | 131 | **FAIL** — não para com `motion='off'` |
| `stage_1920_iso_idle_motion_off_confirmed` (rodada 2, `motion='off'`) | 3510 | **`1037` clears / `61` frames (`med 56.4 ms`)** | — | **FAIL (2/2)** — render contínuo ~17.4–18.6 FPS |

## 5. Matriz Completa de Casos

Totais por frente (excluindo nota separada de benchmark/ociosidade acima): **Desktop `1920×1080`: 8 PASS / 1 FAIL / 0 BLOCKED / 0 NOT_RUN** · **Mobile `390×844`: 8 PASS / 1 FAIL / 0 BLOCKED / 0 NOT_RUN** (após repetição limpa `mob_390` em `06_portal_burst_mythos` — a primeira tentativa reutilizou `myth6` já mutada pelo desktop; `01_discard` também completado na verificação).

| Caso | Desktop `1920×1080` | Mobile `390×844` | Evidências (caminhos relativos) | Observações / Limitações |
|---|---|---|---|---|
| `01_cards_draw_discard` (compra `flying` + descarte `burn`) | **PASS** (`flyingMax=1`, `burnMax=1`) | **PASS** (`flyingMax=1`, `burnMax=1`) | `shots/desk_1920_01_cards_before.png`, `shots/desk_1920_01_cards_draw_during.png`, `shots/desk_1920_01_cards_draw_after.png`, `shots/desk_1920_01_discard_during.png`, `shots/desk_1920_01_discard_after.png`, `shots/mob_390_01_cards_draw_during.png`, `shots/mob_390_01_discard_during.png` | `hand.js` executa flip no `#cardsInAir` e queima em canvas corretamente. Toast transitório `Compra privada · Itens` sobrepõe cartas do modal `Baralhos` durante o voo. |
| `02_dice_roll_reroll_end` | **PASS** (`during=5`, `afterEnd=0`, `inf=0`) | **PASS** (`during=9`, `afterEnd=0`, `inf=0`) | `shots/desk_1920_02_dice_before.png`, `shots/desk_1920_02_dice_during.png`, `shots/desk_1920_02_dice_after_roll.png`, `shots/desk_1920_02_dice_reroll_during.png`, `shots/desk_1920_02_dice_after_end.png`, `shots/mob_390_02_dice_during.png` | Animação 3D dos dados roda limpa; `0` animações CSS/WAAPI restantes após encerrar. Cauda curta WebGL do clipe `trigger` (para em `4.5–8.0 s`). |
| `03_miniatures_views_clips` (`iso`/`top`/`inspect` + `#motionClip`) | **PASS** (`idle` → `Respiracao_local`, `0.163→1.561 s`) | **PASS** (`idle` → `Respiracao_local`, `0.181→1.453 s`) | `shots/desk_1920_03_mini_iso.png`, `shots/desk_1920_03_mini_top.png`, `shots/desk_1920_03_mini_inspect_before.png`, `shots/desk_1920_03_mini_clip_during.png`, `shots/desk_1920_03_mini_clip_after.png`, `shots/mob_390_03_mini_inspect_before.png`, `shots/bench_390_eco_inspect.png` | Troca de clipes funcional (`6` opções). **Acabamento**: clipe `Respiracao_local` deixa Agnes Baker em pose aberta (braços afastados do corpo) de forma persistente; em `390×844` `inspect` corta a cabeça em `bench_390_eco_inspect.png`. |
| `04_clue_and_doom_tokens` | **PASS** (com ressalva UX `.cenaCheia`) | **PASS** (`previewSpot='Praça da Independência'`) | `shots/desk_1920_04_tokens_before.png`, `shots/desk_1920_04_clue_during.png`, `shots/desk_1920_04_doom_during.png`, `shots/desk_1920_04_tokens_after.png`, `shots/mob_390_04_doom_during.png` | Com `palco-jogo.js` ativo no desktop, `.cenaCheia`/`.cenaMapa` oculta o modal `Peças e marcadores` e desloca `#top`/`#dock` durante ~1,5 s (ver Defeito D-03). |
| `05_anomaly_trigger` (3 perdições → `Anomalia`) | **PASS** (`Anomalia · Zona Norte`) | **PASS** (`hasAnomaly=true`) | `shots/desk_1920_05_anomaly_before.png`, `shots/desk_1920_05_anomaly_during.png`, `shots/desk_1920_05_anomaly_after.png`, `shots/mob_390_05_anomaly_during.png` | Mesmo efeito `.cenaCheia`/`.cenaMapa` no desktop durante a cena 3D. |
| `06_portal_burst_mythos` (ficha `4` + `#unstable`) | **PASS** (`burstText=true`, `Decisão pendente`) | **PASS** (sala fresca `myth_mob`; `previewSpot='zona_leste'`) | `shots/desk_1920_06_burst_before.png`, `shots/desk_1920_06_burst_during.png`, `shots/desk_1920_06_burst_after.png`, `shots/desk_1920_06_unstable_modal.png`, `shots/mob_390_06_burst_before.png`, `shots/mob_390_06_burst_during.png`, `shots/mob_390_06_burst_after.png`, `shots/mob_390_06_unstable_modal.png` | No mobile, `1ª` rodada falhou apenas por reuso de `myth6` já mutada pelo desktop; repetida em `myth_mob` passou com `effectPreview` perfeito. Aviso `#notice` sobrepõe o título do modal `Repositório do Mito` em `390×844`. |
| `07_rapid_two_panels` | **PASS** (1 modal, 0 órfãos, foco restaurado em `Ações`) | **PASS** (1 modal, 0 órfãos, foco restaurado em `Ações`) | `shots/desk_1920_07_rapid_before.png`, `shots/desk_1920_07_rapid_during.png`, `shots/desk_1920_07_rapid_after.png`, `shots/mob_390_07_rapid_during.png` | Nota menor: após troca rápida via JS/cabeçalho para `codex`, `document.activeElement` caiu em `BODY` antes de fechar; ao fechar voltou para `BUTTON "Ações"`. |
| `08_visibility_change` (hidden → visible) | **PASS** (`glLost=false`, modal íntegro) | **PASS** (`glLost=false`, modal íntegro) | `shots/desk_1920_08_vis_idle_before.png`, `shots/desk_1920_08_vis_idle_after.png`, `shots/desk_1920_08_vis_modal_before.png`, `shots/desk_1920_08_vis_modal_after.png`, `shots/mob_390_08_vis_modal_after.png` | Retorno sem perda de contexto WebGL. Na captura `*_vis_modal_after.png`, `.cenaCheia` ainda ocultava visualmente o modal durante a cena de `Pista` (`Indivíduo de Túnica`). |
| `09_motion_preferences` (`reduced`, `off`, OS `reduce`) | **FAIL** (`settings.motion='off'` mantém CSS `unfold`/`dim`/`transition`) | **FAIL** (mesma causa) | `shots/desk_1920_09_motion_reduced_dice.png`, `shots/desk_1920_09_motion_off_modal.png`, `shots/desk_1920_09_os_reduced_motion.png`, `shots/mob_390_09_motion_off_modal.png` | OS `prefers-reduced-motion: reduce` **PASS** (`0` anims, `0s` transitions). `settings.motion='reduced'` reduz dados para `170 ms` fade. **`settings.motion='off'` falha (3/3)** em CSS. |

## 6. Defeitos Identificados (Priorizados)

### D-01 · Alta — `settings.motion='off'` não desativa renderização contínua de `palco-jogo.js`
- **Resolução**: `1920×1080` (fluxo normal `/` com `palco-jogo.js` ativo; independe da janela).
- **Ação**: Entrar em `/` com mesa parada em `iso`, selecionar `Animações → Desativadas` (`motion='off'`) em `Configurações`, fechar modal e medir renders WebGL por `3,5 s`.
- **Esperado**: Interrupção completa (0 renders) ou parada em repouso, como ocorre em `/?e2e` (`0` renders em `3,5 s`).
- **Observado**: `1105 clears / 65 frames` (`med 52,6 ms`) na tentativa 1 e `1037 clears / 61 frames` (`med 56,4 ms`) na tentativa 2 (~17,4–18,6 FPS contínuos em ociosidade).
- **Frequência**: `2/2` (`100%`).
- **Impacto**: Consumo contínuo de bateria/GPU/CPU em notebooks e celulares mesmo quando o usuário desativa animações e a mesa está parada.
- **Recomendação (sem alterar o jogo)**: Respeitar `settings.motion==='off'` e/ou `mov.parado && !ocupado && de.k===1` em `client/efeitos/jogo/palco-jogo.js` (`quadro()`), interrompendo o loop e agendando render sob demanda (evento/interação).

### D-02 · Média — `settings.motion='off'` não desativa animações e transições CSS
- **Resolução**: `1920×1080` e `390×844` (com `prefers-reduced-motion: no-preference`).
- **Ação**: Configurar `Animações → Desativadas` (`motion='off'`), abrir `Códice` e ler `getComputedStyle` / `document.getAnimations()`.
- **Esperado**: `animationName: none` e `transitionDuration: 0s`, equivalente a `prefers-reduced-motion: reduce`.
- **Observado**: `dlgAnimationName: 'unfold'`, `dim` rodando no backdrop, e `btnTransitionDuration: '0.16s, ...'` (além de `palco.css` manter `transition: transform .7s` e `opacity .35s/.4s`). Captura `desk_1920_09_motion_off_modal.png` evidencia o modal semitransparente no meio da animação `unfold`, contrastando com `desk_1920_09_os_reduced_motion.png` (sólido, `0` animações).
- **Frequência**: `3/3` (desktop `2/2`, mobile `1/1`).
- **Impacto**: Acessibilidade vestibular e expectativa do controle `Animações → Desativadas` violadas.
- **Recomendação**: Refletir `settings.motion` em atributo/classe no `<html>`/`<body>` (ex.: `data-motion="off"`) e estender a regra `@media(prefers-reduced-motion:reduce)` em `styles.css`/`visual.css`/`palco.css` para esse seletor.

### D-03 · Média — `.cenaCheia`/`.cenaMapa` oculta o modal aberto durante ações manuais em sequência (`Peças e marcadores`)
- **Resolução**: `1920×1080` (`/` com `palco-jogo.js` montado).
- **Ação**: Abrir `Ferramentas → Peças`, adicionar `Pista` / `Perdição` / disparar `Anomalia`.
- **Esperado**: Em ações manuais consecutivas dentro do modal `Peças e marcadores`, manter feedback claro sem esconder os controles sob o cursor (ou exibir estado explícito de cena em andamento com cancelamento/atalho).
- **Observado**: `palco.css` desliza `#top`/`#dock`/`#tray` para fora da tela (`translateY/X(±105%)`) e leva `#modal` a `opacity: 0; pointer-events: none` por ~1,5–2 s enquanto a câmera executa a queda da ficha (capturado em `desk_1920_04_clue_during.png`, `desk_1920_04_doom_during.png`, `desk_1920_05_anomaly_during.png` e `desk_1920_08_vis_modal_after.png`).
- **Frequência**: `3/3` no desktop com `palco-jogo.js` montado.
- **Impacto**: Dificuldade de interação e sensação de perda súbita do modal ao fazer ajustes manuais rápidos. *(Nota: o comportamento é intencional por design em `palco.css`, registrado aqui como fricção de UX/movimento, não como defeito de lógica).*
- **Recomendação**: Avaliar não disparar `.cenaMapa` quando o usuário está com `Peças e marcadores` aberto (usar apenas a `.effectPreview` inline já existente no modal) ou oferecer botão discreto de pular cena.

### D-04 · Baixa — Toast `#notice` sobrepõe título/conteúdo de modais durante compra e explosão de portais
- **Resolução**: `1920×1080` (`Baralhos`) e `390×844` (`Repositório do Mito`).
- **Ação**: Comprar carta em `Baralhos` ou retirar ficha Mito `4` (*Explosão de Portais*).
- **Esperado**: Aviso transitório posicionado fora da área de leitura/cabeçalho do modal.
- **Observado**: Em `mob_390_06_burst_during.png`, `#notice` (`Explosão de portais · Zona Leste`) cobre parte do título `Repositório do Mito` e o botão `Fechar ×`. Em `desk_1920_01_cards_draw_during.png` e `mob_390_01_cards_draw_during.png`, `Compra privada · Itens` sobrepõe as cartas do modal `Baralhos`.
- **Frequência**: `2/2` (transitório, some em ~4,6 s).
- **Impacto**: Perda momentânea de legibilidade durante a animação.
- **Recomendação**: Reposicionar `#notice` acima/abaixo do `<dialog>` ou no rodapé fixo do modal quando `modal.open`.

### D-05 · Baixa — Acabamento de enquadramento/clipes (`inspect` em `390×844` e pose `Respiracao_local`)
- **Resolução**: `390×844` (`inspect`) e `1920×1080` (`#motionClip`).
- **Observado**: (a) Em `bench_390_eco_inspect.png`, a câmera `inspect` corta a cabeça de Agnes Baker (área do canvas estreita/baixa na vista retrato); (b) o clipe `Respiracao_local` mantém braços em pose aberta (A-pose) de forma persistente (`desk_1920_03_mini_clip_after.png`, `clipTime=1.561 s`); (c) no mobile `390×844`, a aba `Habilidades e bens` aparece truncada como `Habilidades e be` e `#place` trunca `Estação Ferroviár`.
- **Frequência**: `2/2` (`Respiracao_local` em desktop e mobile; truncamento de abas em todas as telas `390×844`).
- **Recomendação**: Ajustar distância/FOV de `inspect` em telas verticais, revisar exportação do clipe `Respiracao_local`, e permitir rolagem horizontal/rótulo compacto nas abas mobile.

## 7. Comandos de Reprodução

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-d-movimento/scripts/seed.mjs"
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-d-movimento/scripts/run-bench.mjs"
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-d-movimento/scripts/run-journey.mjs"
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-d-movimento/scripts/run-verify.mjs"
```

## 8. Encerramento de Processos e Porta

- `run-bench.mjs`: PID `11436` encerrado · Porta `4414` livre: **`true`**.
- `run-journey.mjs`: PID `8272` encerrado · Porta `4414` livre: **`true`**.
- `run-verify.mjs`: PID `26756` encerrado · Porta `4414` livre: **`true`**.
