# Laboratório Visual — Miniaturas e Animações dos Investigadores

Processo local, isolado e reproduzível para converter miniaturas de investigadores do mod do Tabletop Simulator em arquivos `GLB 2.0` (core, sem extensões extras) e validá-los em um visualizador Three.js independente antes de qualquer integração na mesa web.

## Limites e isolamento

- Escrita restrita a três áreas:
  - `experimental/visual-lab/` — código, visualizador, testes e documentação (sem dados privados, URLs UGC ou caminhos absolutos do usuário).
  - `private/visual-lab/` — manifesto privado, projeto Unity descartável (`unity-work/RigSampler`), execuções isoladas (`runs/<run-id>/<id>/`), candidatos fiéis (`candidates/`) e variantes econômicas (`candidates-opt/`).
  - `artifacts/visual-lab/` — relatórios sanitizados, medições, capturas e pranchas de revisão visual.
- O jogo web (`client/`, `server/`), `private/art/` (incluindo os originais de referência de Agnes Baker), `tests/`, `tools/` e os arquivos do Tabletop Simulator permanecem somente leitura.

## Pré-requisitos verificados

- Windows com PowerShell 5.1+
- Python `3.13` com `UnityPy`, `numpy`, `scipy` e `Pillow`
- Node `v26` com `three` (`0.187.0`) e `playwright` (`1.66.0`) instalados na raiz do projeto
- Blender `5.3.0` (`AH_BLENDER` opcional para sobrescrever o executável padrão)
- Unity `6000.3.10f1` (`AH_UNITY` opcional para sobrescrever o executável padrão)
- Variáveis opcionais: `AH_TTS` (pasta do Tabletop Simulator) e `AH_ARKHAM_ROOT` (pasta base com `Release/` e `assets/`)

## Comandos PowerShell (raiz do repositório)

### 1. Inventário e simulação (`--dry-run`)

```powershell
python -X utf8 experimental/visual-lab/inventory.py --dry-run
python -X utf8 experimental/visual-lab/inventory.py
```

Gera `private/visual-lab/manifest.json` e o resumo sanitizado `artifacts/visual-lab/inventory-report.json`.

### 2. Simular e converter um investigador

```powershell
python -X utf8 experimental/visual-lab/convert.py --id jenny-barnes --dry-run
python -X utf8 experimental/visual-lab/convert.py --id jenny-barnes --run-id custom-run
```

Para forçar reconversão ou ajustar rotação frontal manual (graus no eixo Y):

```powershell
python -X utf8 experimental/visual-lab/convert.py --id stella-clark --run-id custom-run --force --yaw-deg 180
```

O conversor executa: amostragem unificada no Unity em segundo plano → geração de `<id>.glb` e `<id>-anim.glb` → validação estrutural GLB (`validate_glb.py`) → verificação de importação no Blender com `--factory-startup` (`blender_verify.py`) → promoção segura para `private/visual-lab/candidates/` somente se aprovado.

### 3. Retomar um lote ou gerar variantes econômicas

```powershell
@('kate-winthrop','roland-banks','norman-withers','rex-murphy','padre-mateo') | ForEach-Object {
  python -X utf8 experimental/visual-lab/convert.py --id $_ --run-id resume-batch
}
```

O comando pula automaticamente IDs cujo candidato promovido já esteja válido com o mesmo hash da fonte e `CONVERTER_VERSION`. Use `--optimize` em `convert.py` ou execute `optimize_glb.py` para gerar variantes econômicas (albedo máx. 1024 px, normal máx. 512 px, core glTF 2.0, ganho mínimo ≥ 20%):

```powershell
python -X utf8 experimental/visual-lab/optimize_glb.py `
  --src private/visual-lab/candidates/mark-harrigan-anim.glb `
  --dst private/visual-lab/candidates-opt/mark-harrigan-anim.glb
```

### 4. Abrir o visualizador independente

```powershell
node experimental/visual-lab/viewer/server.mjs --port 0
```

O servidor escuta exclusivamente em `127.0.0.1` em porta livre atribuída pelo sistema e imprime `VIEWER_URL=http://127.0.0.1:<porta>`. Expõe apenas o visualizador, Three.js local (`0.187.0`), as duas referências de Agnes Baker e os candidatos explicitamente presentes em `private/visual-lab/candidates/` e `candidates-opt/`.

Controles disponíveis: seletor de investigador, variante (`Animado`, `Estático`, `Econômico`), seletor de clipe, reproduzir/pausar/reiniciar, pose de repouso, velocidade (`0.1×`–`2.0×`), barra de tempo, vistas (`Frontal`, `Lat. Dir`, `Lat. Esq`, `Traseira`, `Rosto`, `Iso / Base`), grade/régua de escala, comparação lado a lado com Agnes e composição com 6 investigadores.

### 5. Executar testes Playwright isolados

```powershell
node experimental/visual-lab/tests/verify_lab.mjs --ids jenny-barnes,stella-clark
node experimental/visual-lab/tests/verify_lab.mjs --compare-opt
node experimental/visual-lab/tests/verify_lab.mjs --stress
node experimental/visual-lab/tests/verify_lab.mjs --stress --software
```

Grava relatórios em `artifacts/visual-lab/reports/`, capturas em `artifacts/visual-lab/shots/` e pranchas de revisão em `artifacts/visual-lab/sheets/`.

### 6. Consolidar manifesto e conferir integridade de Agnes

```powershell
python -X utf8 experimental/visual-lab/consolidate.py
python -X utf8 -c "import sys; sys.path.insert(0,'experimental/visual-lab'); from lab_paths import check_agnes_hashes, verify_git_ignore; import json; print(json.dumps({'ignore': verify_git_ignore(), 'agnes': check_agnes_hashes()}, indent=2))"
```

## Estrutura de arquivos

- `lab_paths.py` — guarda rígida de caminhos, `git check-ignore`, hashes de Agnes e sanitização.
- `inventory.py` — reconciliação catálogo × saves locais e inspeção via UnityPy.
- `SampleRig.cs` / `sample_unity.py` — amostragem manual Unity (`PlayableGraph`, 30 fps) de ossos, `MeshRenderer`s e visibilidade.
- `build_glb.py` — construtor GLB 2.0 core (multi-submalha, `heterogeneous_bone_sets`, 1-bone skinning, `_Mode==0` opaco, normal DXT5nm/BC7nm vs ARGB32, orientação `+Z`, visibilidade `STEP`).
- `validate_glb.py` — validador estrutural e estimador de VRAM.
- `blender_verify.py` — verificação isolada de importação no Blender em segundo plano.
- `optimize_glb.py` — redimensionamento PNG para variantes econômicas core glTF 2.0.
- `convert.py` — pipeline retomável por ID com promoção segura.
- `consolidate.py` — consolidação de relatórios, Playwright e revisões visuais.
- `make_sheet.py` — geração de pranchas rotuladas para revisão visual.
- `viewer/` — servidor allowlist e interface Three.js independente.
- `tests/verify_lab.mjs` — suíte Playwright isolada (GPU e SwiftShader).

## Rodada 2 (`revisao-2` — 28 identidades em escopo)

Por decisão explícita do autor, `bob-jenkins` e `nathaniel-cho` estão excluídos de todas as etapas, métricas, composições e manifestos da rodada 2. Todos os novos arquivos privados ficam em `private/visual-lab/revisao-2/` e evidências em `artifacts/visual-lab/revisao-2/`, preservando intacta a entrega da rodada 1.

### Comandos PowerShell testados (raiz do repositório)

```powershell
# 1. Classificação de clipes (cortes 0.03 m / 5.0°) e geração do job Unity offscreen
python -X utf8 experimental/visual-lab/prepare_r2_jobs.py

# 2. Conversão e otimização dos 4 modelos corrigidos para private/visual-lab/revisao-2/
@('daniela-reyes','minh-thi-phan','winifred-habbamock','peter-chamine') | ForEach-Object {
  python -X utf8 experimental/visual-lab/convert_r2.py --id $_ --run-id r2-fixes --optimize
}
# Reconversão v2 de peter-chamine (decisão do autor: Duke visível em idle1 e idle2; violão apenas em idle2)
python -X utf8 experimental/visual-lab/convert_r2.py --id peter-chamine --run-id r2-fixes-v2 --optimize

# 3. Captura gráfica offscreen sincronizada na fonte Unity (sem -nographics, GPU real)
python -X utf8 experimental/visual-lab/sample_unity_r2.py `
  --capture-batch private/visual-lab/revisao-2/unity-work/capture-job.json

# 4. Validação aprofundada Playwright (28 identidades, transições, loops >=2x, GPU e SwiftShader)
node experimental/visual-lab/tests/verify_revisao2.mjs --mode priority --capture-priority-shots
node experimental/visual-lab/tests/verify_revisao2.mjs --mode priority
node experimental/visual-lab/tests/verify_revisao2.mjs --mode all
node experimental/visual-lab/tests/verify_revisao2.mjs --mode stress
node experimental/visual-lab/tests/verify_revisao2.mjs --mode stress --software

# 5. Pranchas comparativas antes/depois e consolidação do manifesto R2
python -X utf8 experimental/visual-lab/make_sheet_r2.py --spec <arquivo-spec.json>
python -X utf8 experimental/visual-lab/consolidate_r2.py
```

Para abrir o visualizador carregando o catálogo da rodada 2 (preferindo os GLBs corrigidos em `/revisao-2/`), adicione `?rev=2` à URL impressa por `node experimental/visual-lab/viewer/server.mjs --port 0`.

### Tolerâncias adotadas na validação Playwright R2

- Costura de loops suaves (`smooth_loop`): posição ≤ `0.03 m`, rotação ≤ `5.0°`, deriva entre ciclo 1 e ciclo 2 ≤ `0.005 m`.
- Loops com costura na fonte (`source_blended_loop`): diferença vs costura da fonte Unity ≤ `0.035 m`, deriva ciclo 1↔2 ≤ `0.005 m`.
- Poses terminais (`terminal`): deriva no hold (`clampWhenFinished`) ≤ `0.002 m` / `0.2°`.
- Reset separado: posição ≤ `0.005 m`, rotação ≤ `1.0°`, acessórios idênticos ao `t=0`.
- Clipes estáticos curtos (`source_static_pose`): deslocamento máximo ≤ `0.02 m`, zero `NaN`/`Inf`.
- Winifred `Idle` (sem amplificação): vértices deformados ≥ `0.025 m`, `B_Head` ≥ `7.0°`, pico de `Piscar`/`Expressao` ≥ `0.85` (amostragem em `30 fps`).
- Estresse (12 trocas + 6P): `|geo_drift| ≤ 4`, `|tex_drift| ≤ 2`, `0` erros de console/página.

### Novos scripts da Rodada 2

- `SampleRigR2.cs` / `sample_unity_r2.py` — amostragem com BlendShapes + `CaptureSourceBatch()` GPU offscreen.
- `convert_r2.py` — perfis de correção isolados para `private/visual-lab/revisao-2/` + auditoria `winifred-idle-source-audit.json`.
- `prepare_r2_jobs.py` — classificação automática de clipes/costuras (`clip-classification.json`) e job de captura Unity.
- `make_sheet_r2.py` — gerador de pranchas rotuladas antes/depois e Unity vs GLB.
- `tests/verify_revisao2.mjs` — suíte Playwright R2 (saída não-zero em qualquer falha).
- `consolidate_r2.py` — gera `private/visual-lab/revisao-2/manifest.json` e `artifacts/visual-lab/revisao-2/consolidated-report-r2.json`.

## Rodada 3 (`otimizacao-stella-mark-diana` — Stella, Mark e Diana)

Escopo isolado para `stella-clark`, `mark-harrigan` e `diana-stanley` (`bob-jenkins` e `nathaniel-cho` estritamente excluídos). Gera variantes de ablação (`geom_only`, `tex_only`) e combinadas (`combined`) em core glTF 2.0 (`extensionsUsed: []`) em `private/visual-lab/otimizacao-stella-mark-diana/`, preservando intactas as entregas R1/R2 e o Arkham Web.

### Comandos PowerShell testados (raiz do repositório)

```powershell
# 1. Baseline GPU (fiéis e econômicos R1 dos 3 alvos)
node experimental/visual-lab/tests/verify_opt_smd.mjs --mode baseline

# 2. Otimização + validação Playwright (um investigador por vez)
@('stella-clark','mark-harrigan','diana-stanley') | ForEach-Object {
  python -X utf8 experimental/visual-lab/optimize_smd.py --id $_
  node experimental/visual-lab/tests/verify_opt_smd.mjs --mode investigator --id $_
}

# 3. Teste de composição 6P simultânea (GPU e SwiftShader, sem Bob/Nathaniel)
node experimental/visual-lab/tests/verify_opt_smd.mjs --mode stress
node experimental/visual-lab/tests/verify_opt_smd.mjs --mode stress --software

# 4. Consolidação do manifesto e relatório sanitizado
python -X utf8 experimental/visual-lab/consolidate_opt_smd.py
```

### Scripts adicionados na Rodada 3

- `blender_decimate_meshes.py` — decimação Blender `5.3.0` com solda invariante à escala (`diag * 1e-5`) por `pos`+skin, UVs por *loop*, viés suave de proteção e compactação *verbatim* de primitivas protegidas.
- `optimize_smd.py` — re-injeção geométrica com GC completo de accessors/`bufferViews` + otimização de texturas core glTF 2.0 (JPEG `q=90/89` `subsampling=0` para albedos opacos quando menor, PNG renormalizado para *normal maps*, PNG RGBA preservado para alfa `MASK`).
- `make_sheet_opt_smd.py` — gerador de pranchas rotuladas com caminhos relativos sanitizados.
- `tests/verify_opt_smd.mjs` — suíte Playwright (`baseline`, `investigator`, `stress`, `--software`).
- `consolidate_opt_smd.py` — gera `private/visual-lab/otimizacao-stella-mark-diana/manifest.json` e `artifacts/visual-lab/otimizacao-stella-mark-diana/consolidated-report.json`.
