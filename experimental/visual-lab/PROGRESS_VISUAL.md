# PROGRESS_VISUAL — Laboratório Visual de Miniaturas e Animações

> Este arquivo é atualizado exclusivamente pelo **Neon Orchestrator** após o inventário, pilotos e cada lote. Nenhum dado privado, URL de Steam/UGC ou caminho absoluto de usuário deve ser registrado aqui.

## Resumo Atual (2026-12-21T03:09-03:00 — CONCLUÍDO)

- **Fase atual**: **Concluído** — Inventário, calibração, pilotos, Lotes 1–6, variantes econômicas, stress tests (GPU + Software), documentação (`README.md`, `INTEGRATION_PLAN.md`) e auditoria final concluídos.
- **Totais consolidados**: `36` fichas / `30` identidades únicas | `0` fontes ausentes | `0` ambíguas | `30` estáticos válidos | `30` animados válidos | `20` identidades com variante econômica (`40` GLBs) | `163` clipes conferidos (`152` `animated_verified`, `11` `source_static_pose`) | `30/30` revisados visualmente | `0` falhas ativas.

### Tabela de Totais Separados e Sobreposições

| Indicador | Total | Observação / Sobreposição |
| --- | ---: | --- |
| Fichas no catálogo efetivo | 36 | `32` em `private/catalog.json` + `4` em `server/library.js` |
| Identidades únicas | 30 | Inclui `agnes-baker` (referência) e `29` novas; as outras `6` fichas são variantes que compartilham modelo da identidade base |
| Fontes ausentes | 0 | Todos os `30` bundles encontrados localmente (via `Release 1.2 (Versão 8).json` / cache TTS / `arkham-assets`) |
| Associações ambíguas | 0 | Nota: `arkham-assets:punch_figurine_opt.unity3d` existe em disco mas não é referenciado no save ativo (não substituído) |
| Modelos estáticos válidos | 30 | `29` promovidos em `private/visual-lab/candidates/<id>.glb` + `1` referência intacta `private/art/agnes-baker.glb` |
| Modelos animados válidos | 30 | `29` promovidos em `private/visual-lab/candidates/<id>-anim.glb` + `1` referência intacta `private/art/agnes-baker-anim.glb` (sobreposição 100% com os 30 estáticos) |
| Variantes econômicas válidas | 20 identidades (`40` GLBs) | Subconjunto dos `29` novos em `private/visual-lab/candidates-opt/`; reduções de `20,5%` a `69,0%` em core glTF 2.0 |
| Clipes conferidos (`AnimationMixer`) | 163 | `152` `animated_verified` + `11` `source_static_pose` (`10` clipes `delayed`/`delayed1` de `0,033 s` + `winifred-habbamock` `Idle` com deslocamento sutil `0,00162 m`) |
| Modelos revisados visualmente | 30/30 | Inspeção real via `read_file` nas pranchas (`glb_inspection`) + `_opt_compare.png` + `_composition_6p.png` |

### Medições de Desempenho e Estresse (Separadas: GPU vs Software)

| Renderizador efetivo | Resolução | Trocas 10× (antes → depois) | Carga 6P | Quadro 6P | Draw calls | Erros console |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| GPU: `Intel(R) Arc(TM) B580 Graphics` (D3D11) | `980×760` | `geometries 16→17`, `textures 17→17` | `681,6 ms` | `2,6 ms` | `103` | `0` |
| Software: `SwiftShader` (Vulkan 1.3) | `980×760` | `geometries 16→17`, `textures 17→17` | `962,6 ms` | `1,7 ms` | `103` | `0` |
- **Isolamento verificado**:
  - `git check-ignore` OK para `private/visual-lab` (`.gitignore:3:private/`) e `artifacts/visual-lab` (`.gitignore:4:artifacts/`).
  - Hashes de referência de `private/art/agnes-baker.glb` (`3.603.496` bytes, SHA256 `5EEAA356...DCE6`) e `private/art/agnes-baker-anim.glb` (`4.592.004` bytes, SHA256 `38388AC0...AA9A`) conferidos e intactos.
  - Áreas de escrita restritas a `experimental/visual-lab/`, `private/visual-lab/` e `artifacts/visual-lab/`.
- **Delegação**: `helium-worker` definido via `define_subagent` (execução com modelo `Gemini Helium (High)`), um processo pesado Blender/Unity por vez.

## Inventário Reconciliado (Fase 0 — concluído)

- **Fichas no catálogo efetivo**: **36** (`32` em `private/catalog.json` + `4` adicionadas em memória por `server/library.js`).
- **Identidades únicas**: **30** (incluindo `agnes-baker`).
- **Variantes mapeadas para identidade base (6)**:
  - `dexter-drake-re` → `dexter-drake` (Recursive Echoes)
  - `minh-thi-phan-re` → `minh-thi-phan` (Recursive Echoes)
  - `rex-murphy-re` → `rex-murphy` (Recursive Echoes)
  - `wendy-adams-re` → `wendy-adams` (Recursive Echoes)
  - `silas-marsh-levyark` → `silas-marsh` (Mod)
  - `peter-chamine-promocional` → `peter-chamine` (Mod)
- **Diferenças entre versões de save (somente leitura)**:
  - `tts-saves:AH BR com IA/Release/Versão 1.1 v8.json`: **26** `CustomAssetbundle` em cache local (`stella-clark` e `winifred-habbamock` presentes apenas como `Custom_Model` 2D; `bob-jenkins` e `nathaniel-cho` ausentes).
  - `tts-saves:AH BR com IA/Beta/Versão Beta 60 - Versão 1.0.json`: **28** `CustomAssetbundle` (os 26 idênticos + `stella-clark` e `winifred-habbamock`).
  - `arkham-root:Release/Release 1.2 (Versão 8).json` (espelhado em `TS_AutoSave_LastTable.json`): **30/30** `CustomAssetbundle` disponíveis localmente (`bob-jenkins` no cache TTS; `nathaniel-cho` em `arkham-assets:nathaniel_cho_idle.unity3d`).
- **Observação de acervo**: `arkham-assets:punch_figurine_opt.unity3d` existe localmente mas não é referenciado no save ativo; não substituído automaticamente.
- **Fontes ausentes**: `0` | **Associações ambíguas**: `0`.
- **Flags estruturais detectadas via UnityPy (sobre os 30 bundles)**:
  - `tinted_materials`: 25
  - `has_mesh_renderers`: 14
  - `alpha_modes`: 12
  - `has_short_or_static_clip`: 10
  - `heterogeneous_bone_sets`: 4 (`peter-chamine`, `michael-mcglen`, `patrice-hathaway`, `daniela-reyes`)
  - `generic_rig_clips`: 3 (`stella-clark`, `winifred-habbamock`, `nathaniel-cho`)
  - `normal_argb32_rgb`: 3 (`preston-fairmont`, `dexter-drake`, `minh-thi-phan`)
  - `normal_bc7_nm`: 2 (`winifred-habbamock`, `nathaniel-cho`)
  - `animated_visibility`: 2 (`stella-clark`, `winifred-habbamock`)
  - `has_blendshapes`: 2
  - `multi_submesh_material`: 1 (`stella-clark` → `Expressao`, 5 submalhas/materiais)
  - `sanitized_texture_names`: 1 (`silas-marsh`)

## Plano de Pilotos e Lotes

| Lote | IDs | Status |
| --- | --- | --- |
| Calibração | `agnes-baker-ref` (visualizador) + `agnes-baker` (escala Unity em sandbox) | Concluído e revisado (`unit_per_tts_scale = 0.79955`, `1.8395 m`) |
| Piloto | `jenny-barnes`, `stella-clark` | Concluído, promovido, validado Playwright e revisado visualmente |
| Lote 1 | `kate-winthrop`, `roland-banks`, `norman-withers`, `rex-murphy`, `padre-mateo` | Concluído, promovido, Playwright OK e revisado visualmente (5/5) |
| Lote 2 | `preston-fairmont`, `dexter-drake`, `minh-thi-phan`, `silas-marsh`, `carson-sinclair` | Concluído, promovido, Playwright OK e revisado visualmente (5/5; Minh e Silas corrigidos em `batch-2b`) |
| Lote 3 | `skids-otoole`, `marie-lambeau`, `agatha-crane`, `wendy-adams`, `bob-jenkins` | Concluído, promovido, Playwright OK e revisado visualmente (5/5; ressalva de escala fonte `bob-jenkins` `2.693 m`) |
| Lote 4 | `calvin-wright`, `charlie-kane`, `zoey-samaras`, `mark-harrigan`, `tommy-muldoon` | Concluído, promovido, Playwright OK e revisado visualmente (5/5) |
| Lote 5 | `diana-stanley`, `peter-chamine`, `michael-mcglen`, `patrice-hathaway`, `daniela-reyes` | Concluído, promovido, Playwright OK e revisado visualmente (5/5; nota prop `Box Wood` da fonte em Daniela) |
| Lote 6 | `winifred-habbamock`, `nathaniel-cho` | Concluído, promovido, Playwright OK e revisado visualmente (2/2) |
| Fase 4 | Variantes econômicas, stress GPU/software, README, INTEGRATION_PLAN, auditoria | Concluído (`20` variantes econômicas / `40` GLBs, stress GPU + SwiftShader OK, hashes Agnes intactos) |

## Decisões e Correções Aplicadas

- **2026-12-21T02:28-03:00 — Visualizador calibrado com Agnes (`agnes-baker-ref`)**:
  - Na primeira captura com Playwright, `init()` carregava automaticamente `agnes-baker-ref` em paralelo com `window.__VISUAL_LAB__.load()`, gerando sobreposição temporária ("fantasma") de duas instâncias em `clip_death/idle/insanity`.
  - Corrigido em `viewer.js` com token de sequência (`loadSeq`) para descartar cargas obsoletas + parâmetro `?autoload=0` em `verify_lab.mjs`. Revalidação aprovada visualmente em `artifacts/visual-lab/sheets/agnes-baker-ref.png`: 10.022 triângulos, 78 ossos, altura `1.8395 m`, GPU real `Intel Arc B580`, `6/6` clipes testados (`5` `animated_verified`, `delayed` = `source_static_pose` fielmente preservado), zero erros de console.

- **2026-12-21T02:38-03:00 — Pilotos `jenny-barnes` e `stella-clark` aprovados**:
  - Corrigida calibração de escala em `build_glb.py` (`compute_true_rest_bounds` usando `bindposes` exatos em vez de `BakeMesh`), evitando o erro inicial de `304 m` em `jenny-barnes`.
  - Adicionadas trilhas `scale` `STEP` determinísticas em TODOS os clipes para renderers com visibilidade alternada (`ever_toggled_renderers`), garantindo troca segura em `client/board.js`.
  - Detectado na inspeção visual que `stella-clark` apontava `-Z` (de costas). Adicionado `detect_auto_yaw_deg()` (vetor `foot->toe`) em `build_glb.py` e `--yaw-deg` em `convert.py`. Reconvertida (`pilot-2b`, `yaw_deg=180.0`) e revalidada visualmente frente `+Z`.
  - `jenny-barnes`: `1.8886 m`, `12.214` tris, `16` malhas (`13` SMR + `3` peças `.45`), `52` ossos, `6/6` clipes OK (`5` animados + `delayed` estático fiel), `7.47 MB` / `8.06 MB`.
  - `stella-clark`: `1.7735 m`, `89.756` tris estático / `283.944` animado, `65` ossos, `6/6` clipes animados verificados (zero corpos sobrepostos, `Expressao` 5 submalhas + `19` cartas), `12.17 MB` / `24.72 MB` (candidata à variante econômica na Fase 4).

- **2026-12-21T02:42-03:00 — Lote 1 (`batch-1`) aprovado (5/5)**:
  - `kate-winthrop` (`1.8382 m`, `8.183` tris, `6/6` clipes, `5` anim + `delayed` estático), `roland-banks` (`2.0149 m`, `10.142` tris, `6/6` anim), `norman-withers` (`1.9167 m`, `7.400` tris, `6/6` anim), `rex-murphy` (`1.9970 m`, `9.993` tris, `7/7` anim), `padre-mateo` (`1.9112 m`, `7.668` tris, `5/5` anim).
  - Todas as 5 pranchas revisadas via `read_file`: frente `+Z`, rostos/olhos/acessórios nítidos, pés encaixados, zero erros de console.

- **2026-12-21T02:49-03:00 — Lote 2 (`batch-2` / `batch-2b`) aprovado (5/5) + patch `_Mode==0.0` e 1-bone skinning**:
  - Inspeção visual detectou defeito crítico de alfa em materiais Unity opacos (`_Mode==0.0`) em `minh-thi-phan` (perfurações no rosto via `Tex_0002_0`) e `silas-marsh` (tronco/braços/cinto invisíveis por `_Color.a=0` e alfa de spec/gloss). `build_glb.py` corrigido para descartar alfa e usar `alpha_factor=1.0` em `_Mode==0.0`. Ambos reconstruídos em `batch-2b` e aprovados visualmente!
  - `skids-otoole` e `marie-lambeau` falharam no `batch-3` por `m_BoneWeights=None` em SMRs otimizados com 1 osso por vértice (também prevenindo falhas em `diana-stanley`, `michael-mcglen` e `daniela-reyes` no Lote 5). Corrigido em `build_glb.py` para assumir peso implícito `1.0`.
  - Nota `bob-jenkins`: `tts_scale=0.925` na fonte resulta em `2.6923 m` (`unusual_height_m:2.692`). Preservar fielmente e revisar na prancha do Lote 3.

- **2026-12-21T02:53-03:00 — Lote 3 (`batch-3` / `batch-3b`) aprovado (5/5)**:
  - Patch de 1-bone skinning resolveu `skids-otoole` (`1.9006 m`, `7.976` tris, `25` ossos, `6/6` anim) e `marie-lambeau` (`1.8614 m`, `15.872` tris, `65` ossos, `7/7` clipes: `6` anim + `delayed` estático).
  - `agatha-crane` (`1.7337 m`, `10.448` tris, `6/6` anim), `wendy-adams` (`1.6132 m`, `19.784` tris, `5/5` anim) e `bob-jenkins` (`2.6932 m`, `10.845` tris, `5/5` clipes: `4` anim + `delayed` estático) aprovados nas pranchas.
  - Ressalva registrada em `bob-jenkins`: `tts_scale=0.9250` na fonte gera `2.693 m` (acima de `1.84 m` de Agnes); preservado fiel no laboratório e documentado para normalização opcional na integração futura.

- **2026-12-21T02:58-03:00 — Lote 4 (`batch-4`) aprovado (5/5)**:
  - `calvin-wright` (`1.8377 m`, `83.606` tris, `24.7 MB`, faca na mão direita, `5/5` anim), `charlie-kane` (`1.8397 m`, `13.307` tris, `4.2 MB`, charuto acoplado, `5/5`: `4` anim + `delayed` estático), `zoey-samaras` (`1.7836 m`, `34.119` tris, `14.4 MB`, faca na mão direita, `6/6` anim), `mark-harrigan` (`1.9096 m`, `71.951` tris, `50.0 MB` — prioridade de otimização na Fase 4, Thompson 5 MRs na mão esquerda, `5/5` anim), `tommy-muldoon` (`1.8865 m`, `10.708` tris, `14.9 MB`, carabina 3 MRs na mão direita, `5/5`: `4` anim + `delayed1` estático).
  - Todas as 5 pranchas revisadas via `read_file`, zero erros de console.

- **2026-12-21T03:02-03:00 — Lote 5 (`batch-5`) aprovado (5/5)**:
  - Patch 1-bone e suporte a `heterogeneous_bone_sets` validados perfeitamente nas 5 pranchas: `diana-stanley` (`1.7431 m`, `96.745` tris, `29.9 MB`, `5/5` anim), `peter-chamine` (`1.6777 m`, `31.201` tris, `29.0 MB`, Duke+violão+charuto, `5/5`: `4` anim + `delayed` estático), `michael-mcglen` (`1.9006 m`, `31.379` tris, `8.0 MB`, Thompson+charuto+chapéu, `6/6` anim), `patrice-hathaway` (`1.6368 m`, `53.350` tris, `14.2 MB`, violino+arco, `5/5`: `4` anim + `delayed` estático), `daniela-reyes` (`1.8015 m`, `30.254` tris, `7.0 MB`, `6/6` anim).
  - Nota de fonte: em `daniela-reyes`, o prop `Box Wood` vem habilitado na raiz no prefab original e atravessa as pernas nos clipes em pé (destinado ao clipe `Sitting`). Documentado para tratamento opcional na integração.

- **2026-12-21T03:04-03:00 — Lote 6 (`batch-6`) aprovado (2/2)**:
  - `winifred-habbamock` (`1.7740 m`, `54.889` tris estático, `93` ossos, BC7nm `fmt=25`, `5/5` clipes: `4` anim + `Idle` `0.00162 m` classificado `source_static_pose`, zero corpos sobrepostos) e `nathaniel-cho` (`1.8263 m`, `58.000` tris, `71` ossos Unreal, BC7nm `fmt=25`, `1/1` clipe `Nathaniel_Idle` anim).
- **2026-12-21T03:08-03:00 — Fase 4 concluída**:
  - `20` variantes econômicas geradas em `private/visual-lab/candidates-opt/` (`40` GLBs, reduções de `20,5%` a `69,0%`, destaque: `mark-harrigan-anim.glb` `48.8→15.4 MB`, `silas-marsh-anim.glb` `26.4→10.5 MB`, `diana-stanley-anim.glb` `29.2→11.8 MB`). Prancha comparativa `artifacts/visual-lab/sheets/_opt_compare.png` revisada visualmente sem perda perceptível.
  - Stress tests concluídos em GPU real (`Intel Arc B580`) e software (`SwiftShader`), sem vazamento de GPU (`textures 17→17`, `geometries 16→17` após 10 trocas). Composição `artifacts/visual-lab/shots/_composition_6p.png` revisada visualmente.
  - `README.md` e `INTEGRATION_PLAN.md` gravados em `experimental/visual-lab/`. Auditoria de privacidade e integridade confirmou zero vazamentos de URLs/caminhos, hashes exatos de Agnes (`3.603.496` e `4.592.004` bytes), e nenhum processo Unity/Blender/Node órfão.

## Como Abrir a Galeria e Casos com Ressalva

- Abrir o visualizador independente:
  ```powershell
  node experimental/visual-lab/viewer/server.mjs --port 0
  ```
- Casos que merecem atenção na integração futura (ver `INTEGRATION_PLAN.md`):
  - `bob-jenkins`: `tts_scale=0.9250` na fonte gera `2.693 m` (sugerido multiplicador `0.72` na mesa).
  - `daniela-reyes`: `Box Wood` vem habilitado na raiz no prefab original (destinado ao clipe `Sitting`).
  - `minh-thi-phan`: `Poems` (*The King In Yellow*) permanece na raiz acima da personagem durante `death`.
  - `nathaniel-cho`: apenas `Nathaniel_Idle` na fonte ativa (`punch_figurine_opt.unity3d` não referenciado).
  - `winifred-habbamock`: clipe `Idle` tem micro-movimento `0.00162 m` (abaixo do limiar `0.005 m`).
  - Modelos pesados P3 (`calvin-wright`, `stella-clark`, `silas-marsh`, `peter-chamine`, `diana-stanley`, `mark-harrigan`): preferir variantes econômicas na mesa.

---

## Rodada 2 — Revisão 3D Aprofundada (`revisao-2` — CONCLUÍDA)

> **Decisão explícita do autor (sobrepõe o escopo da rodada 1)**: `bob-jenkins` e `nathaniel-cho` estão **excluídos de todas as etapas da rodada 2**, inclusive testes coletivos, composições e métricas. Escopo exato: **28 identidades únicas** (`agnes-baker` somente leitura + `27` candidatos da rodada 1, sendo `18` com variantes econômicas da rodada 1). Todas as saídas da rodada 1 permanecem preservadas e intactas.

### Totais Consolidados da Rodada 2 (2026-12-21T15:27-03:00 — Decisões do Autor Aplicadas)

| Indicador (escopo: 28 identidades) | Total | Observação |
| --- | ---: | --- |
| Identidades em escopo | 28 | `agnes-baker` (referência read-only) + `27` candidatos R1 |
| Identidades excluídas por decisão do autor | 2 | `bob-jenkins`, `nathaniel-cho` (preservadas intactas em R1) |
| Status `corrigido` | 4 | `daniela-reyes`, `minh-thi-phan`, `winifred-habbamock`, `peter-chamine` |
| Status `fiel à fonte` | 24 | Incluindo `agnes-baker` (referência original) |
| Status `pendente` | 0 | Zero pendências técnicas ou falhas abertas nas 28 identidades |
| Pares corrigidos entregues em `revisao-2/candidates/` | 4 (`8` GLBs) | `+4` pares econômicos (`8` GLBs) em `revisao-2/candidates-opt/` |
| Variantes econômicas ativas em escopo | 18 | `14` da R1 + `4` novas da R2 (alternativa leve; padrão recomendado = fiel) |
| Variantes validadas em Playwright R2 (`--mode all`) | 108/108 | `strict_ok=true`, exit code `0`, `0` erros de console/página |
| Clipes ativos verificados em tempo real (`>= 2×` ciclo / hold) | 157/157 | `0` `NaN`/`Inf`, resets e transições (corte + `crossFadeTo`) aprovados |
| Comparação gráfica com fonte Unity (`Direct3D11`) | 28/28 | `36/36` capturas, `0.0%` magenta, `0` shaders ausentes (`0` `glb_only`) |
| Validados somente no GLB (`glb_only`) | 0 | Cobertura gráfica Unity completa nas 28 identidades em escopo |
| Revisados visualmente via `read_file` | 28/28 | `4` antes/depois + `4` pranchas Unity vs GLB + `2` composições 6P (GPU e software) |

### Medições de Estresse da Rodada 2 (6P sem Bob/Nathaniel, 12 trocas sucessivas — Peter R2 v2)

| Renderizador efetivo | Resolução | Drift GPU (12 trocas) | Carga 6P | Quadro médio | Quadro máx. | Draw calls | Erros console |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| GPU: `Intel(R) Arc(TM) B580 Graphics` (D3D11) | `980×760` | `geo 16→16 (0)`, `tex 17→17 (0)` | `705.0 ms` | `1.150 ms` | `1.8 ms` | `144` | `0` |
| Software: `SwiftShader` (Vulkan 1.3) | `980×760` | `geo 16→16 (0)`, `tex 17→17 (0)` | `734.5 ms` | `2.067 ms` | `6.0 ms` | `144` | `0` |

### Decisões do Autor Aplicadas (2026-12-21T15:27-03:00)

- **Qualidade preferencial**: versões **fiéis** (`revisao-2/candidates/` para os 4 corrigidos e `candidates/` para os demais) como escolha principal para melhor resultado visual; variantes econômicas (`candidates-opt/`) preservadas apenas como fallback leve validado.
- **`minh-thi-phan-re` (*Recursive Echoes*)**: compartilha o mesmo modelo corrigido de `minh-thi-phan` (`revisao-2/candidates/minh-thi-phan*.glb`).
- **`peter-chamine` (`r2-fixes-v2`)**: Duke (`RaiderDog_Mesh:0.001`, `DogRaider_eyes:0.001`, `neck_cloth`) **visível em `idle1` e `idle2`** (e repouso/estático); `guitar` visível apenas em `idle2` (e repouso/estático), evitando violão flutuante; todos os 4 props ocultos em `death`, `insanity` e `delayed`. Animado fiel: `28.96 MB` (`637CCEC4218B`), econômico: `11.97 MB` (`52CDB4DBD6D0`).
- **Cobertura Unity `28/28`**: estendida de `10/28` para todas as **`28/28` identidades em escopo** (`36` capturas em `Direct3D11`, `13.4 s`, `0.0%` magenta, `0` shaders ausentes); `unity_vs_glb_batch2/3/4.png` e `before_after_peter-chamine.png` inspecionadas via `read_file`.

---

## Otimização Dedicada — Stella Clark, Mark Harrigan e Diana Stanley (`otimizacao-stella-mark-diana` — CONCLUÍDA)

> **Escopo isolado**: `stella-clark`, `mark-harrigan` e `diana-stanley` (um investigador por vez via `helium-opt-smd` / `Gemini Helium (Medium)`). `bob-jenkins` e `nathaniel-cho` estritamente excluídos. Saídas em `private/visual-lab/otimizacao-stella-mark-diana/` e `artifacts/visual-lab/otimizacao-stella-mark-diana/` (ambas ignoradas pelo Git). GLBs originais, R1, R2 e Arkham Web intactos.

### Medição Inicial (Baseline GPU: `Intel Arc B580`, `D3D11` — 2026-12-21T20:52-03:00)

| ID | Variante | Disco (MB) | Triângulos | Materiais | Texturas | VRAM est. (MB) | Carga mediana (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `stella-clark` | Fiel estático | `11.60` | `89.756` | `2` | `3` | `42.69` | `120.3` |
| `stella-clark` | Eco R1 estático | `6.78` | `89.756` | `2` | `3` | `6.67` | `54.6` |
| `stella-clark` | Fiel animado | `23.57` | `283.944` | `6` | `3` | `42.69` | `142.7` |
| `stella-clark` | Eco R1 animado | `18.75` | `283.944` | `6` | `3` | `6.67` | `94.2` |
| `mark-harrigan` | Fiel estático | `47.33` | `71.951` | `14` | `26` | `222.78` | `307.0` |
| `mark-harrigan` | Eco R1 estático | `14.67` | `71.951` | `14` | `26` | `66.70` | `137.0` |
| `mark-harrigan` | Fiel animado | `47.67` | `71.951` | `14` | `26` | `222.78` | `325.2` |
| `mark-harrigan` | Eco R1 animado | `15.01` | `71.951` | `14` | `26` | `66.70` | `128.7` |
| `diana-stanley` | Fiel estático | `28.11` | `96.745` | `9` | `17` | `175.17` | `181.5` |
| `diana-stanley` | Eco R1 estático | `11.17` | `96.745` | `9` | `17` | `45.11` | `89.4` |
| `diana-stanley` | Fiel animado | `28.51` | `96.745` | `9` | `17` | `175.17` | `184.8` |
| `diana-stanley` | Eco R1 animado | `11.57` | `96.745` | `9` | `17` | `45.11` | `104.8` |

### Investigador 1 — `stella-clark` (CONCLUÍDO — 2026-12-21T20:59-03:00)

- **Correção aplicada antes da rodada final**: na 1ª tentativa, `write_glb_compacted()` mantinha accessors antigos não referenciados (bytes mortos + `Expressao` prims `1..4` duplicados) e `blender_decimate_meshes.py` soldava por `(pos, uv)` (abrindo furos em costuras UV). Corrigidos com GC completo de accessors/bufferViews, solda por `pos` + skin com UVs por *loop*, viés suave de proteção (`0.25` vs `1.0`, `factor=0.6`) e compactação *verbatim* de prims protegidos (`Expressao` `1..4`).

| Variante | Estático (MB) | Animado (MB) | Triângulos (anim) | VRAM (MB) | Carga anim (ms) | Ganho anim vs Fiel / Eco R1 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Fiel R1 | `11.60` | `23.57` | `283.944` | `42.69` | `181.1` | ref / — |
| Eco R1 | `6.78` | `18.75` | `283.944` | `6.67` | `107.7` | `-20.4%` / ref |
| Só Geometria (`geom_only`) | `7.94` | `12.41` | `82.960` | `42.69` | `125.7` | `-47.35%` / `-33.80%` |
| Só Textura (`tex_only`) | `5.60` | `17.56` | `283.944` | `6.67` | `97.6` | `-25.48%` / `-6.30%` |
| **Combinado (`combined`)** | **`1.93`** | **`6.40`** | **`82.960`** | **`6.67`** | **`48.4`** | **`-72.84%` / `-65.84%`** |

- **Validação**: `optimize_smd.py` (`exit 0`, `39.78 s`, Blender `5.3.0` estático/animado OK, `Expressao` prims `1..4` `preserved_verbatim: true`); Playwright `exit 0` (`parityOk: true`, `durDiffMax: 0`, `heightDiffM: 0.0034`, `footDiffM: 0.0024`, `6/6` clipes, transições/controles OK, `0` erros console/página).
- **Inspeção visual (`read_file`)**: `stella-clark_compare_poses.png` e `stella-clark_compare_closeup.png` aprovadas — zero furos, rosto/mãos/chapéu/envelope/`Grito`/`Delayed` fiéis; única ressalva leve no close-up extremo: botões/fivela do peito ligeiramente achatados por `ratio=0.30` em `Uniforme`.
- **Recomendação**: adotar **`combined` (`6.40 MB` anim / `1.93 MB` estático)** para desempenho/uso geral na mesa; para inspeção próxima máxima, manter `fiel` (`23.57 MB`) ou `tex_only` (`17.56 MB`, zero perda geométrica).

### Investigador 2 — `mark-harrigan` (CONCLUÍDO — 2026-12-21T21:05-03:00)

- **Correções aplicadas antes da rodada final**: (1) na 1ª tentativa, a quantização fixa `round(px * 10000)` esmagava as malhas locais pequenas de Mark (`diag=0.0005–0.0086`); corrigida para solda invariante à escala (`diag * 1e-5`), restaurando o rosto (`sm_2_head_mesh: 20.542→10.270` tris nítidos). (2) na 2ª tentativa, o casaco (`00D4FE3681006801.PRIM_1` em `ratio=0.38`) apresentava manchas escuras triangulares de *poke-through* das pernas na barra frontal; corrigido preservando o casaco em `1.0` e suavizando `00E2D159F9700B40.PRIM_1` (`0.42→0.70`) e `00DB8820BADBDB39.PRIM_0` (`0.45→0.70`).

| Variante | Estático (MiB) | Animado (MiB) | Triângulos (anim) | VRAM (MB) | Carga anim (ms) | Ganho anim vs Fiel / Eco R1 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Fiel R1 | `47.33` | `47.67` | `71.951` | `222.78` | `347.9` | ref / — |
| Eco R1 | `14.67` | `15.01` | `71.951` | `66.70` | `164.4` | `-68.52%` / ref |
| Só Geometria (`geom_only`) | `46.58` | `46.92` | `53.133` | `222.78` | `348.1` | `-1.58%` / `+212.62%` |
| Só Textura (`tex_only`) | `5.63` | `5.98` | `71.951` | `28.68` | `75.7` | `-87.47%` / `-60.19%` |
| **Combinado (`combined`)** | **`4.88`** | **`5.22`** | **`53.133`** | **`28.68`** | **`70.6`** | **`-89.04%` / `-65.19%`** |

- **Validação**: `optimize_smd.py` (`exit 0`, `33.84 s`, Blender `5.3.0` estático/animado OK, `extensions_used: []`); Playwright `exit 0` (`parityOk: true`, `durDiffMax: 0`, `heightDiffM: 0`, `footDiffM: 0`, `5/5` clipes, transições e controles OK, `0` erros console/página).
- **Inspeção visual (`read_file`)**: `mark-harrigan_compare_poses.png` e `mark-harrigan_compare_closeup.png` aprovadas — todas as manchas escuras na barra frontal do casaco foram eliminadas; rosto, cabelo, Thompson, mãos, botas, costas e pose `insanity` visualmente indistinguíveis entre `Fiel R1`, `Eco R1`, `Só Tex` e `Combinado`.
- **Recomendação**: adotar **`combined` (`5.22 MiB` anim / `4.88 MiB` estático)** como opção econômica principal (`-89.04%` vs Fiel, `-65.19%` vs Eco R1, `-87.1%` VRAM, carga `4.9×` mais rápida). `tex_only` (`5.98 MiB` anim) fica como alternativa de zero redução geométrica.

### Investigador 3 — `diana-stanley` (CONCLUÍDO — 2026-12-21T21:07-03:00)

- **Execução limpa na 1ª rodada**: malhas locais com diagonais saudáveis (`0.038–0.761`), proteção reforçada para cabelo com alfa (`hair1: 0.75`, `hair2: 0.65`) e `albedo_5_hair` preservado em PNG (`512×1024`, alfa `MASK`).

| Variante | Estático (MiB) | Animado (MiB) | Triângulos (anim) | VRAM (MB) | Carga anim (ms) | Ganho anim vs Fiel / Eco R1 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Fiel R1 | `28.11` | `28.51` | `96.745` | `175.17` | `223.8` | ref / — |
| Eco R1 | `11.17` | `11.57` | `96.745` | `45.11` | `111.7` | `-59.42%` / ref |
| Só Geometria (`geom_only`) | `26.19` | `26.59` | `43.293` | `175.17` | `235.7` | `-6.72%` / `+129.84%` |
| Só Textura (`tex_only`) | `5.70` | `6.10` | `96.745` | `22.09` | `67.5` | `-78.60%` / `-47.27%` |
| **Combinado (`combined`)** | **`3.78`** | **`4.18`** | **`43.293`** | **`22.09`** | **`53.6`** | **`-85.33%` / `-63.84%`** |

- **Validação**: `optimize_smd.py` (`exit 0`, `34.38 s`, Blender `5.3.0` estático/animado OK, `extensions_used: []`); Playwright `exit 0` (`parityOk: true`, `durDiffMax: 0`, `heightDiffM: 0.0009`, `footDiffM: 0`, `5/5` clipes, transições e controles OK, `0` erros console/página).
- **Inspeção visual (`read_file`)**: `diana-stanley_compare_poses.png` e `diana-stanley_compare_closeup.png` aprovadas — silhueta/dobras do vestido, rosto/olhos sob o capuz, fios de cabelo com alfa, mãos, adaga `1H_Dagger_01`, saltos, costas, `trigger` e `death` fiéis e sem furos ou *clipping* perceptíveis.
- **Recomendação**: adotar **`combined` (`4.18 MiB` anim / `3.78 MiB` estático)** como opção econômica principal (`-85.33%` vs Fiel, `-63.84%` vs Eco R1, `-55.2%` triângulos, `-87.4%` VRAM, carga `4.2×` mais rápida). `tex_only` (`6.10 MiB` anim) fica como alternativa de zero redução geométrica.

### Validação Final — Composição 6P Simultânea (GPU vs SwiftShader — 2026-12-21T21:08-03:00)

Composição idêntica nos 3 cenários: `agnes-baker-ref` + `daniela-reyes` (R2) + `minh-thi-phan` (R2) + `stella-clark` + `mark-harrigan` + `diana-stanley` (`bob-jenkins` e `nathaniel-cho` estritamente excluídos; `20` quadros animados por cenário, resolução `980×760`).

| Renderizador efetivo | Cenário | Carga (ms) | Triângulos | Quadro médio (ms) | Quadro máx. (ms) | Geo / Tex | Draw calls | Erros |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| GPU: `Intel(R) Arc(TM) B580 Graphics` (`D3D11`) | `before_faithful` | `1081.6` | `502.826` | `2.610` | `5.9` | `95 / 129` | `180` | `0` |
| GPU: `Intel(R) Arc(TM) B580 Graphics` (`D3D11`) | `before_economic_r1` | `764.4` | `502.826` | `2.075` | `3.2` | `95 / 129` | `180` | `0` |
| GPU: `Intel(R) Arc(TM) B580 Graphics` (`D3D11`) | **`after_optimized`** | **`576.7`** | **`229.572`** | **`1.630`** | **`2.1`** | `95 / 129` | `180` | **`0`** |
| Software: `SwiftShader` (`Vulkan 1.3.0`) | `before_faithful` | `1129.4` | `502.826` | `2.005` | `4.2` | `95 / 129` | `180` | `0` |
| Software: `SwiftShader` (`Vulkan 1.3.0`) | `before_economic_r1` | `655.1` | `502.826` | `2.160` | `8.9` | `95 / 129` | `180` | `0` |
| Software: `SwiftShader` (`Vulkan 1.3.0`) | **`after_optimized`** | **`526.6`** | **`229.572`** | **`1.980`** | **`5.2`** | `95 / 129` | `180` | **`0`** |

- **Ganhos globais na cena 6P**: triângulos `-54.34%` (`502.826→229.572`); carga GPU `-46.68%` vs fiéis / `-24.56%` vs eco R1; carga SwiftShader `-53.37%` vs fiéis / `-19.62%` vs eco R1; zero erros de console/página.
- **Inspeção visual (`read_file`)**: `_comp6_compare_gpu.png` e `_comp6_compare_software.png` confirmam renderização equivalente entre os três cenários (observação de enquadramento: a câmera fixa da cena 6P corta parcialmente a borda direita de Diana em todos os 3 painéis de forma idêntica; Diana completa foi inspecionada nas pranchas individuais `diana-stanley_compare_poses.png` e `diana-stanley_compare_closeup.png`).
- **Decisão e entregáveis finais**:
  - `stella-clark`: adotar `combined` (`6.40 MiB` anim `2B6D870C3499` / `1.93 MiB` estático `2EB73B2E6420`, `-65.84%` vs eco R1).
  - `mark-harrigan`: adotar `combined` (`5.22 MiB` anim `702BB7B859C3` / `4.88 MiB` estático `B732AB0FB013`, `-65.19%` vs eco R1, casaco `1.0`).
  - `diana-stanley`: adotar `combined` (`4.18 MiB` anim `A19957D6903C` / `3.78 MiB` estático `6E13AD847561`, `-63.84%` vs eco R1).
  - Manifesto privado: `private/visual-lab/otimizacao-stella-mark-diana/manifest.json` | Relatório consolidado: `artifacts/visual-lab/otimizacao-stella-mark-diana/consolidated-report.json`.
  - Pendências: `0` técnicas (ressalva leve documentada nos botões/fivela de Stella em close-up extremo). Próximo passo opcional: integração seletiva no Arkham Web somente após aprovação explícita do autor.
  - Integridade e isolamento preservados: `private/art/` (Agnes Baker), candidatos R1/R2 e Arkham Web permaneceram intactos.

---

## Validação na Mesa Web Real (`validacao-web-stella-mark-diana` — CONCLUÍDA)

> **Escopo**: validar em sala local isolada de 6 jogadores no Arkham Web real (`server/main.js` em loopback `127.0.0.1`, porta livre, banco exclusivo `artifacts/visual-lab/validacao-web-stella-mark-diana/rooms-validation.sqlite`) se os pares `combined` de `stella-clark`, `mark-harrigan` e `diana-stanley` estão prontos para futura adoção no modo econômico (`figures='eco'`, `quality='high'`, `motion='on'`, `animationScheduler='raf30'`, `shadows=on`, viewport `1180×760`, canvas `870×521`, `dpr=1`). Referências: `agnes-baker`, `daniela-reyes`, `minh-thi-phan`. `bob-jenkins` e `nathaniel-cho` estritamente excluídos.
>
> **Renderizador efetivo**: `Google Inc. (Intel)` / `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` (`isSoftware: false`).
>
> **Condição de cache e interceptação**: `CDP Network.setCacheDisabled(true)` em todos os 6 contextos; cabeçalhos espelham `private, max-age=86400`; apenas as 6 URLs exatas `/art/<id>-r2-eco{,-anim}.glb` dos 3 alvos foram interceptadas via o mesmo handler `context.route()` servindo buffers locais em memória. Os tempos de carga medem **leitura local, decodificação e montagem** (não tempo de download em rede).

### Resultado ABBA Sequencial (4 × 185 s sustentados — 2026-12-22T21:47-03:00)

| Rodada | Condição | 3 alvos anim (MiB) | Total 6P anim (MiB) | Pronto 6P máx. / med. (ms) | Recarga assento 2 (ms) | FPS por assento (1..6) | P95 ms por assento (1..6) | Erros |
| --- | --- | ---: | ---: | --- | ---: | --- | --- | ---: |
| `round1_eco` | `active_eco` (R1) | `45.33` | `57.72` | `11444.1 / 9954.4` | `3217.1` | `23.95 / 19.41 / 24.56 / 24.60 / 24.58 / 24.57` | `35.6 / 35.9 / 35.4 / 35.5 / 35.6 / 35.5` | `0 / 0` |
| `round2_combined` | `candidate_combined` (R3) | **`15.81`** | **`28.20`** | **`6905.6 / 5266.2`** | **`2412.2`** | `24.10 / 19.76 / 24.72 / 24.69 / 24.71 / 24.70` | **`35.3 / 35.4 / 35.2 / 35.3 / 35.3 / 35.3`** | **`0 / 0`** |
| `round3_combined_rev` | `candidate_combined` (R3) | **`15.81`** | **`28.20`** | **`5624.7 / 4978.0`** | **`2522.1`** | `23.86 / 19.54 / 24.48 / 24.51 / 24.45 / 24.48` | **`35.6 / 35.3 / 35.6 / 35.5 / 35.5 / 35.5`** | **`0 / 0`** |
| `round4_eco_rev` | `active_eco` (R1) | `45.33` | `57.72` | `10189.9 / 9615.6` | `3334.6` | `23.94 / 19.25 / 24.55 / 24.57 / 24.52 / 24.58` | `35.8 / 36.0 / 35.4 / 35.5 / 35.5 / 35.5` | `0 / 0` |

- **Ganhos consistentes nas duas ordens (AB e BA)**:
  - Tamanho dos 3 alvos animados: `45.33 → 15.81 MiB` (**`-65.1%`**; cena 6P total `57.72 → 28.20 MiB`, **`-51.1%`**).
  - Tempo local de leitura + decodificação + montagem (6 clientes prontos): **`-39.7%`** em `r2` vs `r1` (`11.44 → 6.91 s`) e **`-44.8%`** em `r3` vs `r4` (`10.19 → 5.62 s`); recarga do cliente 2: **`-24.4%` a `-25.0%`** (`3.22–3.33 s → 2.41–2.52 s`).
  - Cadência `raf30`: `timerSamples: 0` em todos os assentos (`4240–4304` quadros vinculados a `raf30` no assento 1); CPU mediana por quadro `3.3–4.3 ms`.
  - Nota sobre o assento 2 (`mark-harrigan`): o FPS da tabela refere-se à janela **pós-recarga** (Fase 7, que alterna `iso` — onde distância ≥ 39 pausa o laço de `idle` — e `inspect`), resultando em `19.25–19.76 FPS`; no período **pré-recarga** (predominantemente `inspect`), o assento 2 manteve `27.77–28.13 FPS` (`p95: 35.3–35.5 ms`).
  - **Clipes, visibilidade, pausa e reconexão** (idênticos nas 4 rodadas):
    - Rolagem real via UI disparou `Grito` (Stella), `trigger` (Mark) e `trigger` (Diana); `all_clip_moves_ok: true` em todos os 6 heróis (`idle` + retomada pós-pausa + retomada pós-recarga).
    - `Sanidade -1` via painel do anfitrião disparou `Insanity` em Stella; em Mark e Diana, o clipe permaneceu `idle` na janela de `750 ms` do teste automatizado (ambos os clipes `insanity` e `death` foram verificados via `#motionClip` nas pranchas).
    - `Atraso +1` em Stella acionou `Delayed` com troca determinística `STEP`: `Uniforme: true→false`, `Sentada: false→true` (`Expressao` oculta em `Idle 1`).
    - Pausa via `Sala → Configurações → Animações: Desativadas`: `pauseBoneDelta: 0`, retomada confirmada (`pausedCleanly: true`, `resumedCleanly: true`).
    - Recarga do assento 2: retomou o mesmo código de sala, `hostPlayersLive: 6`, `3` hits de rota interceptados para os alvos, animação retomada (`markResumedMoving: true`).
    - `7/7` hits por URL de alvo animado em cada rodada (`6` na carga inicial + `1` na recarga do assento 2).

### Teste Separado de Fallback Estático Forçado (404 em `*-r2-eco-anim.glb` — 2026-12-22T21:50-03:00)

| Condição | `allStaticOk` | Pronto 6P máx. (ms) | `404` esperados | Erros inesperados / página |
| --- | :---: | ---: | ---: | ---: |
| `active_eco` | `true` | `8767.8` | `18` (`3×6`) | `0 / 0` |
| `candidate_combined` | `true` | `7207.0` | `18` (`3×6`) | `0 / 0` |

- Os 6 clientes recuaram automaticamente para `*-r2-eco.glb` em ambos os casos (`clip: null`, ossos carregados, zero falhas).

### Inspeção Visual (`read_file`) e Ressalvas

- Pranchas revisadas: `compare_overview_and_zoom.png`, `compare_stella-clark_views.png`, `compare_stella-clark_clips.png`, `compare_mark-harrigan_views.png`, `compare_mark-harrigan_clips.png`, `compare_diana-stanley_views.png`, `compare_diana-stanley_clips.png`, `compare_static_fallback.png`.
- **Vista geral (`iso`) e zoom normal (`locate`)**: `active_eco` e `candidate_combined` são praticamente indistinguíveis.
- **`stella-clark` (RESSALVA REAL CONFIRMADA)**: no zoom normal da partida os botões parecem mínimos, porém em `Inspect (6.1 u)`, `Perto (minDistance 5.0 u)`, no recorte ampliado, em `Grito` e no fallback estático, os **botões de latão e a fivela superior do casaco ficam visivelmente triangulados/achatados** no `combined` (por `Uniforme ratio=0.30`), enquanto no `active_eco` permanecem redondos e nítidos. Há também uma micro-fenda triangular discreta na lapela/saia em `Grito`. Chapéu, rosto, lenço, envelope, bolsa, botas e pose `Delayed` (`Sentada`) estão fiéis.
- **`mark-harrigan`**: **sem ressalvas** — casaco (`00D4FE3681006801.PRIM_1: 1.0`) impecável e sem *poke-through*, botões, fivela, rosto, olhos, cabelo, Thompson SMG, botas, `trigger` e `insanity` visualmente idênticos ao `active_eco`.
- **`diana-stanley`**: **sem ressalvas** — adaga `1H_Dagger_01`, silhueta e dobras do vestido, brilho dos materiais, capuz, cabelo alfa `MASK`, rosto, mãos, `trigger` e `death` visualmente idênticos ao `active_eco`.

### Recomendação Individual de Adoção (Promoção Pendente de Autorização)

| Investigador | Recomendação | Par recomendado (caminho relativo + SHA-256 completo) | Alternativa / Observação |
| --- | --- | --- | --- |
| `mark-harrigan` | **Adotar `combined`** | Estático: `private/visual-lab/otimizacao-stella-mark-diana/candidates/mark-harrigan.glb` (`B732AB0FB013BE3818C2D6238B0AD80676CC5AC4302A4B42552FC721CAB1D3D1`)<br>Animado: `private/visual-lab/otimizacao-stella-mark-diana/candidates/mark-harrigan-anim.glb` (`702BB7B859C3623997ACEA1D79F998713AE9DD298FEABD3C5394FA6F72A094BB`) | `15.01 → 5.22 MiB` anim (`-65.2%`), `14.67 → 4.88 MiB` estático (`-66.7%`), zero regressão visual no Web real. |
| `diana-stanley` | **Adotar `combined`** | Estático: `private/visual-lab/otimizacao-stella-mark-diana/candidates/diana-stanley.glb` (`6E13AD84756122D40EF765CD1C98273E57AB53760D0799D8700E104A8553DF2A`)<br>Animado: `private/visual-lab/otimizacao-stella-mark-diana/candidates/diana-stanley-anim.glb` (`A19957D6903CFE11F0C00A8B1A55D5B60EF0432309B205E50DC083717CFBF515`) | `11.57 → 4.18 MiB` anim (`-63.8%`), `11.17 → 3.78 MiB` estático (`-66.1%`), adaga/silhueta/materiais impecáveis no Web real. |
| `stella-clark` | **Manter `active_eco` (`r2-eco`) por ora** *(ou adotar `combined` apenas se priorizar peso sobre o close-up)* | Estático (`active_eco`): `private/art/stella-clark-r2-eco.glb` (`FF9B7954F7CD233C04DA750E22F3F98E4E9BC5A25F47154E08C1FFA7B6CBCF84`)<br>Animado (`active_eco`): `private/art/stella-clark-r2-eco-anim.glb` (`0876FC8F0DE7762C4ADF0D6CBD9D2E37DD254A5759DF466182CC7B1A3E6ED5C2`) | O par `combined` (`2EB73B2E6420A1F6776FE95BC671974140D7B01F89E58AB7A232F84BA90E0AE9` / `2B6D870C349921F98F913ABA88B30254B7F294039A6609934E58F6B8CB71B543`) economiza `12.35 MiB` (`-65.8%`), porém triangula botões/fivela no `inspect`/`5.0 u`/`Grito`. Sugere-se rodada pontual protegendo botões/fivela em `Uniforme`/`Sentada` antes de promover. |

### Comandos para Repetir (raiz do repositório)

```powershell
# 1. Piloto curto (opcional)
node experimental/visual-lab/validacao_web_smd.mjs --mode pilot --duration 15

# 2. Bateria ABBA completa (4 x 185 s sustentados + pranchas)
node experimental/visual-lab/validacao_web_smd.mjs --mode abba --duration 185

# 3. Teste separado de fallback estático forçado
node experimental/visual-lab/validacao_web_smd.mjs --mode static
```

- **Evidências**: `artifacts/visual-lab/validacao-web-stella-mark-diana/reports/abba-summary.json`, `round1_eco.json`..`round4_eco_rev.json`, `static-fallback-summary.json`, `sheets/compare_*.png`, `sheets/stella_antes_depois_eco.png`.
- **Integridade**: todos os 12 hashes (`6` ativos em `private/art/` e `6` candidatos `combined`), hashes de Agnes Baker, `git check-ignore`, `PRIVACY_LEAKS: []`, zero processos órfãos confirmados.

### Promoção Autorizada para o Modo Econômico (2026-12-23T23:10-03:00)

- Promovidos apenas os pares `*-r2-eco*.glb` (usados exclusivamente por quem escolher *Modelo 3D econômico*): `mark-harrigan` (`B732AB0FB013` / `702BB7B859C3`) e `diana-stanley` (`6E13AD847561` / `A19957D6903C`). Versões fiéis, `agnes-baker` e `stella-clark` permaneceram intactas (hashes verificados).
- Prancha antes/depois de Stella gerada para revisão visual do autor em `artifacts/visual-lab/validacao-web-stella-mark-diana/sheets/stella_antes_depois_eco.png`.
- **Decisão do autor (2026-12-23T23:14-03:00)**: **manter o eco atual de `stella-clark`** (`private/art/stella-clark-r2-eco.glb` `FF9B7954F7CD` / `stella-clark-r2-eco-anim.glb` `0876FC8F0DE7`). O candidato `combined` permanece apenas no laboratório.

## Rodada 5 — Otimização Sequencial Lote 2 (`winifred-habbamock`, `calvin-wright`, `peter-chamine`, `silas-marsh`) (2026-12-23T23:49-03:00 — CONCLUÍDA)

- **Escopo**: os 4 modelos econômicos restantes acima de `10 MiB` em `private/art/` (com `bob-jenkins` e `nathaniel-cho` excluídos e `stella-clark` mantida conforme decisão do autor). Todos gerados em core glTF 2.0 (`extensionsUsed: []`) a partir dos `-r2*.glb` ativos, isolados em `private/visual-lab/otimizacao-lote2/candidates/` sem alterar `private/art/`.
- **Scripts isolados**: `experimental/visual-lab/blender_decimate_lote2.py` (com preservação de morph targets via atributos `FLOAT_VECTOR` no domínio `POINT` do Blender 5.3 + proteção de vértices de morph/rosto/mãos), `optimize_lote2.py`, `tests/verify_opt_lote2.mjs`, `make_sheet_opt_lote2.py`.
- **Resultados consolidados (`artifacts/visual-lab/otimizacao-lote2/consolidated-report.json`)**:
  - `winifred-habbamock`: estático `4.79 → 2.29 MiB` (`-52.3%`), animado `12.13 → 7.54 MiB` (`-37.9%` vs Eco Atual / `-55.9%` vs Fiel), `108.572 → 54.393` tris (`-50.0%`), load `92.9 → 52.1 ms`, `5/5` clips OK, `2/2` morph targets (`Piscar`/`Expressao`) preservados, rosto/óculos/botões idênticos.
  - `calvin-wright`: estático `11.33 → 5.26 MiB` (`-53.6%`), animado `11.69 → 5.61 MiB` (`-52.0%` vs Eco Atual / `-76.2%` vs Fiel), `83.606 → 51.523` tris (`-38.4%`), VRAM `24.0 → 19.0 MiB`, load `94.7 → 57.1 ms`, `5/5` clips OK, cabelo `MASK`, sobrancelhas e rosto idênticos.
  - `peter-chamine`: estático `10.92 → 4.14 MiB` (`-62.1%`), animado `11.41 → 4.63 MiB` (`-59.4%` vs Eco Atual / `-83.2%` vs Fiel), `31.201 → 28.211` tris (apenas Duke `0.70`), VRAM `51.3 → 34.4 MiB`, load `130.8 → 58.1 ms`, `5/5` clips OK, Duke presente em `idle1`/`idle2` e violão apenas em `idle2`, visualmente idêntico.
  - `silas-marsh`: na 1ª tentativa, decimar `arms` abriu fissura serrilhada na emenda do ombro com `torso`; perfil ajustado para `mesh_ratios: {}` (100% dos `38.034` tris preservados + otimização inteligente de texturas). Estático `9.72 → 4.50 MiB` (`-53.7%`), animado `10.30 → 5.08 MiB` (`-50.7%` vs Eco Atual / `-80.3%` vs Fiel), VRAM `35.7 → 23.7 MiB`, load `99.4 → 66.9 ms`, `5/5` clips OK, ombros/tatuagem/rosto idênticos.
- **Totais (4 alvos)**: animados `45.53 → 22.86 MiB` (**`-49.8%`** vs Eco Atual / **`-75.7%`** vs Fiel `94.10 MiB`); estáticos `36.77 → 16.18 MiB` (**`-56.0%`** vs Eco Atual).
- **Estresse 6P (`Agnes + Mark Eco + 4 novos Eco`)**: GPU `512.5 → 408.5 ms` (`-20.3%` vs Eco Atual / `-59.4%` vs Fiel `1006.9 ms`); SwiftShader `557.1 → 363.8 ms` (`-34.7%` vs Eco Atual / `-67.6%` vs Fiel `1121.4 ms`), `324.568 → 235.316` tris, `0` erros.
- **Recomendação**: **aprovar e promover todos os 4 pares para `private/art/*-r2-eco*.glb`** (aguardando autorização do autor). Pranchas em `artifacts/visual-lab/otimizacao-lote2/sheets/` (`*_compare_poses.png`, `*_compare_closeup.png`, `_comp6_compare_gpu.png`). `PRIVACY_LEAKS: []`, Agnes intacta, `git check-ignore` OK.
- **Promoção autorizada e concluída (2026-12-24T00:14-03:00)**: os 4 pares `*-r2-eco*.glb` foram promovidos para `private/art/` com hashes conferidos (`winifred`: `93C96626AD7C` / `7D5CDC605250`; `calvin`: `DB1D3E40ABEA` / `62322A5D5E42`; `peter`: `48257C9E076F` / `191D38BAEA0E`; `silas`: `48325D330BCC` / `414AB39C5E34`). Todos os 14 arquivos protegidos (`agnes-baker*.glb`, `stella-clark-r2*.glb`, `stella-clark-r2-eco*.glb` e os 4 fiéis `*-r2*.glb`) permaneceram intactos.
- **Verificação Playwright pós-promoção (focada, sem `Bob`/`Nathaniel`)**: `8 passed` / `1 skipped` (benchmark opcional) em `1,1 min` (porta `4198`, banco isolado `artifacts/playwright-pos-promocao-lote2.sqlite`, saída `artifacts/playwright-pos-promocao-lote2`).

### Checkpoint Etapa 4 — Correções Prioritárias e Comparação Unity (2026-12-21T14:45-03:00 — CONCLUÍDO)

- **4 pares corrigidos + 4 pares econômicos** promovidos para `private/visual-lab/revisao-2/candidates/` e `candidates-opt/` (zero erros/avisos; `validate_glb` + Blender `5.3.0` aprovados):
  - `daniela-reyes`: `Box Wood` removida da estática em pé (`5.31 MB` / `opt 1.88 MB`, bounds/base recalculados sem caixa) e exibida exclusivamente em `Sitting` via trilhas `STEP` determinísticas (`6.99 MB` / `opt 3.22 MB`, fiel a `TTSAssetBundleEffects`).
  - `minh-thi-phan`: `TKIY/Poems` ocultada deterministicamente via `STEP` em `death`, `delayed` e `insanity` e restaurada em `idle`, `trigger` e repouso (`9.34 MB` / `9.65 MB`, `opt 4.86 MB` / `5.18 MB`). Ficha `minh-thi-phan-re` (*Recursive Echoes*) confirmada compartilhando o mesmo AssetBundle (`91bbda`) nos 3 saves locais.
  - `winifred-habbamock`: movimento esquelético de `Idle` preservado 1:1 sem amplificação (`5.00 s`, `B_Head = 7.6696°`, `seam = 0.0°`, `32.76 mm` vértices deformados; `0.00162 m` da rodada 1 foi aliasing de amostragem em 5 frações). Perda real dos BlendShapes `Piscar` (`0→1.0`) e `Expressao` (`0→0.92`) corrigida via morph targets core glTF 2.0 (`10.23 MB` / `17.93 MB`, `opt 5.03 MB` / `12.72 MB` preservando os 2 morph targets).
  - `peter-chamine` *(correção bônus de fidelidade)*: auditoria cruzada de `TTSAssetBundleEffects` revelou violão e Duke vinculados exclusivamente a `idle2` (`Playing with Duke`); ocultados via `STEP` em `idle1`, `death`, `insanity` e `delayed` (`28.45 MB` / `28.96 MB`, `opt 11.45 MB` / `11.97 MB`).
- **Capturas sincronizadas da fonte Unity (`SampleRigR2.CaptureSourceBatch`)**: `10/10` modelos (`18` capturas) renderizados na GPU `Intel(R) Arc(TM) B580 Graphics` (`Direct3D11`, sem `-nographics`), `0.0%` magenta e `0` shaders ausentes (`9.51 s`).
- **Descoberta e correção no visualizador**: Three.js `0.187.0` `Matrix4.decompose()` retorna `(1,1,1)` quando `det === 0` (escala `[0,0,0]`). Substituído `node.getWorldScale()` por `getTrueWorldScale()` (comprimento direto das colunas de `matrixWorld`) em `viewer/viewer.js`, eliminando falsos positivos de visibilidade e evitando `NaN` ao consultar vértices de SMR colapsado (`smr_Uniforme`).
- **Validação Playwright prioritária (`verify_revisao2.mjs --mode priority`)**: **`24/24` variantes `strict_ok=true`** (`OVERALL_OK=true`, exit code `0`, `0` erros console/página, `0` falhas de transição/acessório).
- **Pranchas inspecionadas via `read_file`**: `before_after_daniela-reyes.png`, `before_after_minh-thi-phan.png`, `before_after_winifred-habbamock.png`, `before_after_peter-chamine.png` e `unity_vs_glb_sample.png` aprovadas.

### Checkpoint Etapas 5 e 6 — Validação Completa, Estresse e Consolidação (2026-12-21T14:53-03:00 — CONCLUÍDO)

- Na primeira execução de `verify_revisao2.mjs --mode all`, `107/108` variantes passaram estritamente; o único aviso foi `dexter-drake` (`r1_anim`, clipe `special`, `0.5333 s`, `role: "trigger"`), cujo salto na fonte Unity é `0.03332 m` (`0.03304 m` no GLB), classificado antes como `smooth_loop` por corte `0.04 m` em `prepare_r2_jobs.py` (enquanto a tolerância do teste é `0.03 m`).
- Alinhado o corte de `prepare_r2_jobs.py` para `0.03 m` / `5.0°` (sem afrouxar tolerâncias), regenerado `clip-classification.json` e reexecutado `--mode all`: **`108/108` variantes `strict_ok=true`** (`OVERALL_OK=true`, exit code `0`, `0` erros de console/página).
- Testes de estresse GPU (`Intel Arc B580`) e Software (`SwiftShader`) aprovados com `geo_drift = 0`, `tex_drift = 0` após `12` trocas sucessivas e composições 6P (`_composition_6p_gpu.png` e `_composition_6p_software.png`) inspecionadas via `read_file`.
- Manifesto privado consolidado em `private/visual-lab/revisao-2/manifest.json` e relatório público sanitizado em `artifacts/visual-lab/revisao-2/consolidated-report-r2.json` via `consolidate_r2.py`.
- **Nenhuma integração ao Arkham Web foi realizada** e nenhum recurso foi publicado.
