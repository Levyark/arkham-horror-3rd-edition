# Plano de Integração Futura — Miniaturas dos Investigadores

> Este documento é apenas planejamento técnico. **Nenhum candidato foi copiado para `private/art/` e `client/board.js` não foi alterado.**

## 1. Convenção de destino e variantes do catálogo

O servidor ativo (`server/main.js`) já expõe automaticamente `/art/<id>.glb` e `/art/<id>-anim.glb` para arquivos em `private/art/` que casem com `/^[a-z0-9-]+\.glb$/`.

### Identidades únicas (30)

- **Manter referência existente**: `agnes-baker.glb` e `agnes-baker-anim.glb` (não substituir).
- **29 novas identidades** em `private/visual-lab/candidates/`: copiar para `private/art/<id>.glb` e `private/art/<id>-anim.glb` (ou versão econômica de `private/visual-lab/candidates-opt/` para qualidade econômica/padrão).

### Fichas variantes (6 → reutilizam o modelo da identidade base)

Em `client/board.js`, a busca do modelo deve usar `C.people[entry.hero]?.identity || entry.hero` (ou o servidor mapear aliases em `/figures.json`):

| Ficha no catálogo | Identidade / GLB de destino | Origem |
| --- | --- | --- |
| `dexter-drake-re` | `dexter-drake` | Recursive Echoes |
| `minh-thi-phan-re` | `minh-thi-phan` | Recursive Echoes |
| `rex-murphy-re` | `rex-murphy` | Recursive Echoes |
| `wendy-adams-re` | `wendy-adams` | Recursive Echoes |
| `silas-marsh-levyark` | `silas-marsh` | Mod |
| `peter-chamine-promocional` | `peter-chamine` | Mod |

## 2. Compatibilidade com `client/board.js`

Todos os 58 arquivos candidatos (29 estáticos + 29 animados) e as 40 variantes econômicas usam **apenas glTF 2.0 core** (`extensionsUsed: []`, zero URIs externas, zero Draco/Meshopt/KTX2). Funcionam diretamente com o `GLTFLoader` atual do Three.js `0.187.0`.

### Pontos que exigirão ajuste pontual na integração

1. **Escala e proporções reais**:
   - Hoje `client/board.js` linha 284 aplica `const scale = 3.05 / size.y`, o que iguala artificialmente a altura de todos os personagens (ex.: `wendy-adams` ficaria tão alta quanto `dexter-drake`).
   - Recomendação: usar fator fixo calibrado pela referência de Agnes (`3.05 / 1.8395 ≈ 1.658`), preservando as proporções reais do laboratório (com exceção explícita de `bob-jenkins`, ver seção 4).
2. **Mapeamento de nomes de clipe originais**:
   - Os GLBs preservam fielmente os nomes originais do bundle. Hoje `client/board.js` procura exatamente `'idle'`, `'trigger'`, `'delayed'`, `'insanity'` e `'death'`.
   - Recomenda-se resolver papéis com tabela de fallback case-insensitive (ex.: `idle` → `idle`, `idle1`, `Idle`, `Idle 1`, `Nathaniel_Idle`; `trigger` → `trigger`, `shooting`, `trigger2`, `combat`, `Arm`; `insanity` → `insanity`, `Insanity`, `agony`, `Agony`, `Grito`; `delayed` → `delayed`, `Delayed`, `delayed1`; `death` → `death`, `Morte`, `Death`), mantendo o seletor manual exibindo os nomes originais e clipes extras (`idle2`, `idle wave`, `special`, `Aviõezinhos`, `Playing`, `Sitting`, `Angry`).
3. **Visibilidade `STEP` em `stella-clark` e `winifred-habbamock`**:
   - Os GLBs animados emitem trilhas `scale` `STEP` determinísticas em **todos** os clipes para SMRs/MRs alternáveis (`Uniforme`/`Sentada`/`Expressao`, `Carta0..18`, `BracosCruzados`, `Aviao0..1`). O `mixer.stopAllAction()` + `action.reset().play()` atual de `board.js` funciona sem exigir mudanças extras.
   - Em `play()`, garantir que clipes curtos estáticos (`delayed` 0,033 s em 10 modelos) permaneçam permitidos sem fallback de erro.
4. **Carregamento sob demanda e descarte de GPU**:
   - `client/board.js` mantém o cache `figures` por identidade. Ao usar vários investigadores com textura pesada, preferir variantes econômicas (`candidates-opt/`) no carregamento padrão e reservar `candidates/` (fiel) para inspeção aproximada se desejado.

## 3. Priorização e recomendação de variantes econômicas

| Prioridade | IDs | Motivo / Tamanho (animado) |
| --- | --- | --- |
| **P1 — Prontos e leves (< 10 MB fiel)** | `agnes-baker` (ref), `carson-sinclair` (2.7 MB), `padre-mateo` (3.8 MB), `roland-banks` (4.0 MB), `charlie-kane` (4.2 MB), `norman-withers` (4.6 MB), `kate-winthrop` (5.0 MB), `rex-murphy` (5.3 MB), `dexter-drake` (6.1 MB), `daniela-reyes` (7.0 MB), `marie-lambeau` (7.5 MB), `michael-mcglen` (8.0 MB), `jenny-barnes` (8.1 MB), `preston-fairmont` (8.5 MB), `skids-otoole` (9.0 MB), `minh-thi-phan` (9.7 MB) | Rápidos em GPU e software; `opt` disponível reduz vários deles para 3–5 MB. |
| **P2 — Médios/pesados (usar variante econômica na mesa)** | `bob-jenkins` (`10.3→4.1 MB`), `nathaniel-cho` (`11.2→4.9 MB`), `wendy-adams` (`12.7→5.5 MB`), `patrice-hathaway` (`13.9→8.7 MB`), `zoey-samaras` (`14.1→7.4 MB`), `tommy-muldoon` (`14.5→6.3 MB`), `winifred-habbamock` (`16.3→11.2 MB`), `agatha-crane` (`18.2→7.4 MB`) | Reduções de 31%–59% sem perda visual perceptível. |
| **P3 — Muito pesados (> 24 MB fiel; exigir variante econômica)** | `calvin-wright` (`24.1→12.0 MB`, 83k tris), `stella-clark` (`24.1→19.2 MB`, 284k tris total anim), `silas-marsh` (`26.4→10.5 MB`), `peter-chamine` (`28.3→11.7 MB`), `diana-stanley` (`29.2→11.8 MB`, 97k tris), `mark-harrigan` (`48.8→15.4 MB`, 72k tris) | Otimização de texturas corta até 69% do peso. Futuro passo opcional: simplificação geométrica LOD (sem alterar silhueta) caso o modo econômico da mesa exija < 30k tris por peça. |

## 4. Casos especiais e alternativas estáticas

- **`bob-jenkins` (escala na fonte)**: `tts_scale = 0.9250` resulta em `2.693 m` frente a `1.840 m` de Agnes. Na integração na mesa, recomenda-se aplicar multiplicador `0.72` (→ `~1.94 m`) ou revisar a escala no save antes de reexportar.
- **`daniela-reyes` (prop `Box Wood`)**: no prefab original do TTS, a caixa de madeira permanece visível na raiz e atravessa as pernas nos clipes em pé (`Idle`, `Agony`, `Angry`, `Death`), sendo destinada ao clipe `Sitting`. Para uso em pé na mesa, considerar variante sem `Box Wood` ou ocultá-la por nome no carregamento.
- **`minh-thi-phan` (`Poems`)**: livro *The King In Yellow* é filho da raiz no prefab original e permanece flutuando acima da personagem durante `death`. Aceitável para inspeção; avaliar acoplamento opcional à mão ou ocultação em `death`.
- **`nathaniel-cho` (1 clipe)**: fonte ativa (`nathaniel_cho_idle.unity3d`) possui apenas `Nathaniel_Idle`. `punch_figurine_opt.unity3d` existe em `assets/` mas não está referenciado no save; só usar se o autor confirmar substituição intencional. Para ações sem clipe (`trigger`, `insanity`, `delayed`, `death`), manter o `Nathaniel_Idle` ou respiração/standee.
- **`winifred-habbamock` (`Idle`)**: deslocamento sutil (`0.00162 m`) classificado como `source_static_pose` pelo limiar de `0.005 m` do laboratório. Os demais 4 clipes (`Delayed`, `Insanity`, `Morte`, `Aviõezinhos`) têm movimento amplo verificado.
- **Alternativa estática / papel**: todos os 29 modelos possuem `<id>.glb` estático independente validado; no modo econômico ou em caso de falha de rede/GPU, manter o fallback atual de peça de papel (`settings.figures === 'off'`).

---

## Adendo Rodada 2 (`revisao-2` — Escopo de 28 Identidades)

> **Exclusão por decisão do autor**: `bob-jenkins` e `nathaniel-cho` foram excluídos de toda a rodada 2 (métricas, composições, manifesto e testes). As entregas anteriores em `private/visual-lab/candidates/` e `candidates-opt/` permanecem preservadas.

### 1. Entregáveis corrigidos em `private/visual-lab/revisao-2/`

O manifesto completo com hashes SHA-256, nomes de clipes, finalidade, repetição, escala, tratamentos em tempo de execução e limitações está em `private/visual-lab/revisao-2/manifest.json` (resumo sanitizado em `artifacts/visual-lab/revisao-2/consolidated-report-r2.json`).

| ID | Status R2 | Estático fiel (B / SHA-256 prefix) | Animado fiel (B / SHA-256 prefix) | Animado econômico (B / SHA-256 prefix) | Correção aplicada |
| --- | --- | --- | --- | --- | --- |
| `daniela-reyes` | `corrigido` | `5.308.676` / `42F457C1EEC4` | `6.991.652` / `4156C99C2069` | `3.221.304` / `D22ACEC3BCDC` | `Box Wood` removida do estático em pé; visível somente em `Sitting` via trilhas `STEP` |
| `minh-thi-phan` | `corrigido` | `9.335.296` / `7BC701540823` | `9.654.500` / `3CA3594DCD23` | `5.181.736` / `1217A8EC5271` | `Poems` ocultado via `STEP` em `death`/`delayed`/`insanity` e restaurado em `idle`/`trigger`/repouso |
| `winifred-habbamock` | `corrigido` | `10.229.764` / `ECFDEEFEB67F` | `17.926.604` / `422B16D07107` | `12.724.248` / `4C70EE236996` | `Idle` esquelético 1:1 + morph targets core glTF 2.0 `Piscar` (`0→1`) e `Expressao` (`0→0.92`) |
| `peter-chamine` | `corrigido` | `28.446.804` / `B50B0A7DB0A9` | `28.961.964` / `637CCEC4218B` | `11.967.568` / `52CDB4DBD6D0` | Duke visível em `idle1` e `idle2`; violão apenas em `idle2`; todos ocultos em `death`/`insanity`/`delayed` |

Os demais **24** modelos em escopo (incluindo `agnes-baker` somente leitura) têm status **`fiel à fonte`** na rodada 2 (`0` pendências técnicas).

### 2. Recomendações de tempo de execução para futura integração

1. **Modos de repetição por clipe** (ver campo `clips[].runtime_handling` no manifesto R2):
   - `smooth_loop`: `LoopRepeat`.
   - `source_blended_loop` (ex.: `insanity` com costura na fonte): `LoopRepeat` com **crossfade suave** (`0.20–0.25 s`) ao reiniciar ou retornar para `idle`.
   - `terminal` (`death`, `Morte`, `delayed` com queda) e `source_static_pose` (`delayed` de `0.033 s`): `LoopOnce` + `clampWhenFinished = true`.
   - `one_shot` (ex.: `trigger`, `Aviõezinhos`, `special` de `dexter-drake`): `LoopOnce` retornando a `idle` com crossfade.
2. **Armadilha de Three.js `0.187.0` com escala zero (`STEP`)**: `Matrix4.decompose()` (usado por `Object3D.getWorldScale()`) retorna `(1, 1, 1)` quando `det === 0`. Qualquer código de runtime ou teste que verifique visibilidade de acessórios ocultados via `scale=[0,0,0]` deve ler diretamente o comprimento das colunas de `matrixWorld.elements` (ver `getTrueWorldScale()` em `viewer/viewer.js`) e evitar `getVertexPosition()` em `SkinnedMesh` colapsado.
3. **Morph targets core glTF 2.0 (`winifred-habbamock`)**: `BracosCruzados` agora inclui 2 morph targets (`Piscar`, `Expressao`) em core glTF 2.0 (`extensionsUsed: []`), preservados inclusive na variante econômica `revisao-2/candidates-opt/winifred-habbamock-anim.glb`.

### 3. Decisões do Autor Consolidadas

1. **Qualidade preferencial (melhor resultado visual)**: adotar prioritariamente as versões **fiéis** (`revisao-2/candidates/` para os 4 corrigidos e `candidates/` para os demais); variantes econômicas (`candidates-opt/`) permanecem disponíveis e validadas apenas como alternativa leve.
2. **`minh-thi-phan-re` (*Recursive Echoes*)**: usa o **mesmo modelo corrigido de `minh-thi-phan`** (`revisao-2/candidates/minh-thi-phan*.glb`).
3. **`peter-chamine` (`r2-fixes-v2`)**: adotar versão com **Duke visível em `idle1` e `idle2`** (e repouso/estático) e **violão apenas em `idle2`** (e repouso/estático); todos os 4 props ocultos em `death`, `insanity` e `delayed`.
4. **Cobertura gráfica Unity completa (`28/28`)**: todas as 28 identidades em escopo foram comparadas graficamente contra capturas offscreen Unity `Direct3D11` (`36/36` capturas, `0.0%` magenta, `0` shaders ausentes, `0` `glb_only`).

---

## Adendo Rodada 3 (`otimizacao-stella-mark-diana` — Opções Econômicas Otimizadas)

> **Escopo isolado**: `stella-clark`, `mark-harrigan` e `diana-stanley` (`bob-jenkins` e `nathaniel-cho` excluídos). Todos os GLBs usam core glTF 2.0 (`extensionsUsed: []`), compatíveis diretamente com `GLTFLoader`. Manifesto local: `private/visual-lab/otimizacao-stella-mark-diana/manifest.json`.

| ID | Estático `combined` (MiB / SHA-256) | Animado `combined` (MiB / SHA-256) | Triângulos (antes → depois) | VRAM est. (antes → depois) | Ganho anim vs Fiel / Eco R1 | Alternativa `tex_only` (anim) | Recomendação |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `stella-clark` | `1.93` / `2EB73B2E6420` | `6.40` / `2B6D870C3499` | `283.944 → 82.960` | `42.69 → 6.67 MB` | `-72.84% / -65.84%` | `17.57 MiB` (`7F149E2E82B6`) | Adotar **`combined`** na mesa (`fiel` ou `tex_only` para close-up extremo dos botões) |
| `mark-harrigan` | `4.88` / `B732AB0FB013` | `5.22` / `702BB7B859C3` | `71.951 → 53.133` | `222.78 → 28.68 MB` | `-89.04% / -65.19%` | `5.98 MiB` (`288EFE057BC8`) | Adotar **`combined`** (casaco `1.0`, zero perda visual perceptível) |
| `diana-stanley` | `3.78` / `6E13AD847561` | `4.18` / `A19957D6903C` | `96.745 → 43.293` | `175.17 → 22.09 MB` | `-85.33% / -63.84%` | `6.10 MiB` (`FE6511510D28`) | Adotar **`combined`** (cabelo alfa `MASK` preservado, zero perda visual perceptível) |

- **Impacto na cena 6P (`agnes-baker-ref` + `daniela-reyes` R2 + `minh-thi-phan` R2 + os 3 alvos)**: triângulos `502.826 → 229.572` (`-54.34%`); carga GPU `1081.6 → 576.7 ms` (`-46.68%` vs fiéis / `-24.56%` vs eco R1); carga SwiftShader `1129.4 → 526.6 ms` (`-53.37%` vs fiéis / `-19.62%` vs eco R1); `0` erros de console/página.
- **Nenhuma cópia para `private/art/` ou alteração em `client/`/`server/` foi executada.**
