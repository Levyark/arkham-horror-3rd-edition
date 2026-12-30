# Frente B · Clareza Visual, Usabilidade e Fidelidade ao Mod do Tabletop Simulator

> **Modo**: Somente diagnóstico (nenhum arquivo do jogo alterado).
> **Cenário auditado**: `Azathoth se Aproxima` (`approach_of_azathoth`).
> **Pasta exclusiva**: `experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/`.
> **Data da coleta**: `2026-12-29`.

---

## 1. Ambiente, Composição e Comandos Reproduzíveis

- **SO / Shell**: Windows (`win32 x64`), Windows PowerShell 5.1.
- **Node.js**: `v26.14.0` · **Playwright local**: `1.66.0` (`channel: 'chrome'`, URL normal `/` — módulos reais `palco-jogo.js`, `mapa-jogo.js`, `monstro3d.js` e `hand.js` ativos).
- **Limitação registrada**: **Playwright MCP não está configurado neste ambiente**; toda a auditoria e exploração foi executada via Playwright local com GPU real.
- **Navegador**: Google Chrome `159.0.8154.113` (headless).
- **WebGL / GPU real (`WEBGL_debug_renderer_info`)**: `WebGL 2.0 (OpenGL ES 3.0 Chromium)` · `Google Inc. (Intel)` · `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)`.
- **Escala / Janelas**: `devicePixelRatio = 1`, auditoria completa em `1920×1080` e verificações pontuais em `1366×768`.
- **Erros globais coletados**: **`0` console errors**, **`0` page errors**, **`0` respostas HTTP `>= 400`** em todas as execuções (`audit-clareza.mjs`, `audit-auxiliar.mjs` e `audit-extras.mjs`).
- **Composição de investigadores (6 oficiais; `nathaniel-cho` e `bob-jenkins` estritamente excluídos — `0` ocorrências nos 2 bancos / 5 salas)**:
  - `Clara` (`agnes-baker`), `Bruno` (`tommy-muldoon`), `Helena` (`stella-clark`), `Lucas` (`mark-harrigan`), `Sofia` (`diana-stanley`), `Mateus` (`rex-murphy`).
- **Estado da opção de expansões (`Incluir baralhos das expansões`)**:
  - `db/clareza-ui.sqlite` (1 sala criada pela UI): **`expanded: true`** (padrão marcado no lobby).
  - `db/auxiliar-efeitos.sqlite` (4 salas auxiliares semeadas via WS): **`expanded: false`** (baralhos base).
- **Módulos de efeitos inspecionados (somente leitura, modificações recentes confirmadas)**:
  - `client/efeitos/jogo/mapa-jogo.js` (`29/12/2026 01:03:57`, 11.648 B)
  - `client/efeitos/jogo/palco-jogo.js` (`29/12/2026 02:33:14`, 31.946 B)
  - `client/efeitos/monstro3d.js` (`29/12/2026 02:33:14`, 7.835 B)
  - `client/hand.js` (`28/12/2026 05:22:41`, 13.339 B)

### Comandos reproduzíveis (Windows PowerShell 5.1, a partir da raiz do repo)

```powershell
Set-Location 'C:\Users\levya\Documents\Arkham Experimental'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/parse-tts.cjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/tts-map.cjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/tts-compare.cjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/check-art-and-db.cjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/audit-clareza.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/audit-auxiliar.mjs'
node 'experimental/visual-lab/auditoria-ux/2026-12-29-040000/frente-b-fidelidade/scripts/audit-extras.mjs'
```

*(Cada script inicia `node server/main.js` isolado com `HOST=127.0.0.1`, `PORT=0` e `ARKHAM_DB` exclusivo em `db/`, valida `existsSync(dbPath)` e encerra o processo filho ao terminar.)*

---

## 2. Fidelidade ao Mod do Tabletop Simulator (Estrutura + Visual)

### Referências locais auditadas (somente leitura)
1. `Release 1.3 Experimental (Versão 5).json` (`26/12/2026`, `15.262.125 B`, `716` objetos raiz, `luaLen = 2.134.334`) + `Release 1.3 Experimental (Versão 5).png` (`124.361 B`).
2. `ícones corrigidos.json` (`16/12/2026`, `10.231.451 B`, `698` objetos raiz, `luaLen = 947.469`) + `ícones corrigidos.png` (`156.459 B`).
3. `Versão Beta 60 - Versão 1.0.json` (`17/12/2026`, `9.973.946 B`, `698` objetos raiz, `luaLen = 960.659`).
4. Acervo local de arte: `cartas_vizinhancas` (`277` arq.), `cartas_investigadores` (`262` arq.), `cartas_monstros` (`118` arq.), `cartas_individuais` (`4` arq.), `Correcoes_imagens` (`216` arq.).

| Elemento | Mod do Tabletop Simulator (dados reais) | Arkham Web (observado) | Status de fidelidade | Referência exata |
|---|---|---|---|---|
| **Bairros / tiles de `Azathoth se Aproxima`** | 5 bairros (`Zona Norte`, `Centro`, `Zona Leste`, `Distrito Comercial`, `Ribeira`) em `TERROR_TILE_GUIDS` (`scale 0.95–1.15`), ruas conectoras e início em `Estação Ferroviária` | 5 tiles hexagonais com pontes de rua idênticas e espaço inicial `Estação Ferroviária` (`02-mesa-geral`, `03-mesa-superior`) | **Fiel** | `Release 1.3 Experimental (Versão 5).json` (`TERROR_TILE_GUIDS`, `nbTileSampleScale=0.95`) + `03-mesa-superior-1920x1080.png` |
| **Ficha do Cenário** | `SCEN_ZONE` (`dc460b`) em `(-43.78, 18.90)` acima/esquerda do tabuleiro | Ficha `Azathoth se Aproxima` pousada diretamente à esquerda de `Distrito Comercial` + modal pelo título/#top (`07b-codice-frente`) | **Fiel (adaptada)** | `Release 1.3 Experimental (Versão 5).json` (`dc460b`) + `.png` |
| **Códice / Cartas de Arquivo** | Baralho de 165 cartas (`74d3de`) em `(-31.30, 27.84)`, cartas ativas exibidas na direita/baixo com marcação (`✓`) no `.png` | Cartas `#2`/`#3` pousadas à direita de `Ribeira` + botão `Códice` no `#top` (`07-codice-lista`) | **Fiel (adaptada)** | `Release 1.3 Experimental (Versão 5).json` (`74d3de`) + `.png` |
| **Repositório do Mito e Pools de Fichas** | Físicos no topo da mesa (`Repositório do Mito (-11.87, 27.73)`, `Reserva 40`, `Descarte`, `Pistas`, `Perdições`, `Terror`, `Dano`, `Horror`, `Espólios`, `Dinheiro`, `Atributos`) | Abstraídos em contadores no `#top` (`Perdição`, `Pistas`, `Terror`, `Mito · 14`) e gaveta `Ferramentas → Peças` | **Abstração de UI (funcional)** — perda de rótulos em `1366×768` (ver `B-07`) | `Release 1.3 Experimental (Versão 5).json` + `.png` |
| **Vitrine de Itens / Aliados / Feitiços** | Grande prateleira lateral à esquerda da mesa (`leftArea = 235` objetos, `x < -40`) visível em `ícones corrigidos.png` | 5 cartas sobre a mesa abaixo da Ficha do Cenário + aba `Vitrine` na bandeja inferior (`09b-vitrine`) | **Fiel (adaptada)** | `ícones corrigidos.png` + `Release 1.3 Experimental (Versão 5).json` |
| **Pilhas de Baralhos (Eventos, Encontros, Monstros, Manchetes, Condições, Feitiços, Aliados)** | Pilhas físicas no topo/traseira (`Manchetes x32`, `Feitiços x10`, `Itens x28`, `Aliados x12`, `Especiais x26`, `Pactos Obscuros x6`, `Abençoado/Amaldiçoado x6`, bags de cenários/eventos/monstros/vizinhanças) | Abstraídos no modal `Baralhos` (`Ferramentas → Baralhos`) com `<select>` (`13-baralhos`) | **Abstração de UI (funcional)** | `Release 1.3 Experimental (Versão 5).json` (`namedDecks=99`) |
| **Espaço Instável e Último Descarte de Evento** | `TERROR_EVENT_DISCARD_ZONE_GUID` (`320f1b`) em `(-24.90, 27.86)` ao lado do `Repositório do Mito` | Cartão `#unstable` fixo no canto superior esquerdo (`ESPAÇO INSTÁVEL` + miniatura do último descarte de evento) + anel discreto no mapa (`02-mesa-geral`, `09-espaco-instavel`) | **Fiel (estrutura)**; **baixa saliência no mapa** (`B-08`) | `Release 1.3 Experimental (Versão 5).json` (`320f1b`) + `33c-explosao-depois.png` |
| **Área do Jogador (ficha, vida/sanidade, dinheiro, pistas, espólios, foco, mão)** | 3 zonas `Custom_Board` na borda inferior (`z=-21.57`), marcadores físicos de vida/sanidade/dano/horror/espólios/foco e cartas em mão | Painel lateral fixo `#dock` (`Agnes Baker`, Vida/Sanidade barras, Dinheiro/Espólios/Pistas, 5 Proficiências com foco) + bandeja inferior `#tray` (`Minha mão`, `Mesa`, `Vitrine`, `Habilidades e bens`) | **Fiel (adaptada)** | `Release 1.3 Experimental (Versão 5).png` + `.json` (`playerBoards=3`) |
| **Proporção das miniaturas vs tiles** | Escalas dos `Custom_Assetbundle`: `Agnes 0.625`, `Tommy 0.625`, `Stella 0.600`, `Mark 0.620`, `Diana 0.450`, `Rex 0.680` sobre tiles `scale=0.95` | Miniaturas 3D bem proporcionais ao espaço individual (`30b-pista-durante`, `32b-anomalia-durante`), porém densas quando 6 dividem `Estação Ferroviária` (`02-mesa-geral`, `03-mesa-superior`) | **Fiel** (ligeira densidade com 6 no mesmo espaço) | `Release 1.3 Experimental (Versão 5).json` + `30b-pista-durante.png` |
| **Visual de Explosão de Portais e Anomalia ativa em partida** | **Sem captura local de TTS** mostrando explosão de portais ou anomalia ativa no meio do jogo | VFX próprios em `mapa-jogo.js` (anel roxo/cromatic aberration em anomalia `32b`; estrelas azuis em explosão `33b`; ficha `Anomalia` roxa persistente `32c`) | **`não verificada`** (falta referência equivalente no mod local) | N/A — referência local inexistente |

*(Nota: os 3 saves TTS têm as mesmas coordenadas de `playerBoards`, `nbTileSampleScale=0.95` e escalas dos 6 heróis; `Release 1.3 v5` adiciona 18 objetos raiz de áudio/ajuda/expansões.)*

---

## 3. Legibilidade e Resolução das Cartas (e Ampliação)

| Categoria / Carta | Fonte local TTS (`check-art-and-db.cjs`) | Natural no Web (`naturalW × naturalH`) | Renderizado (`renderW × renderH`) | Escala (render/nat) | Leitura / Problemas |
|---|---|---|---|---|---|
| **Vitrine** (`Analgésicos`, `Elixir de Cura`, `Pé de Coelho`, `Escritura do Oculto`, `Lupa`) | `cartas_investigadores` (`964×1491`) | **`962×1492`** | Bandeja: `117×181` · Modal: `571×745` | `0.12×` / `0.59×` | Nítida no modal (`09c`). **Na bandeja (`117×181`)**, textos longos (`Elixir de Cura`) exigem hover/clique. `aspectDrift=0.122` no modal é padding do `object-fit: contain`. |
| **Espaço Instável / Evento** (`Gazeta de Arkham`) | `cartas_vizinhancas` (`1326×2080`) | **`1211×1900`** | Modal: `571×745` | `0.47×` | Muito nítida e legível (`09-espaco-instavel`). |
| **Ficha do Cenário** (`Azathoth se Aproxima`, frente/verso) | N/A (sem pasta específica) | **`1500×1200`** | Modal: `571×457` | `0.38×` | Excelente nitidez e enquadramento (`07b-codice-frente`, `aspectDrift=0`). |
| **Códice / Arquivo #2** | `cartas_individuais` (`372×585` amostra) | **`661×1040`** | Modal: `571×745` | `0.86×` | Boa leitura; superior às cartas de amostra `372×585`. |
| **Bens base do Investigador** (`Herança de Hiperbórea`, `Tempestade de Espíritos`) | `cartas_investigadores` (`964×1491`) | **`484×756`** | Bandeja: `116×181` · Hover peek: `275×430` · Modal: **`571×745`** | `0.24×` / `0.57×` / **`1.18×` (upscale!)** | **Metade da resolução do mod TTS** (`B-05`); ainda sofre upscale no modal (`10-carta-modal`). **Além disso, o modal `case 'asset'` não oferece botão `Ampliar`**. |
| **Carta ampliada (`.reader.zoomed img.read`)** (`Derringer .41` em `1920×1080`, `Relógio de Bolso` em `1366×768`) | `cartas_investigadores` (`964×1491`) | `962×1492` | **`916×1421`** (`modalClientH=992` em `1080p` / **`705`** em `768p`, `scrollH=1791`) | `0.95×` | **FALHA CONFIRMADA `3/3` (`B-01`)**: corta texto/atributos, joga **`8/9` botões para fora da área visível** e **nunca alterna `Ampliar`↔`Reduzir`**. (`11-carta-ampliada`, `12-carta-ampliada-1366x768`). |
| **Hover Peek (`#peek`)** | `bem-heranca-de-hiperborea.webp` | `484×756` | `275×430` | `0.57×` | Legível, porém **sobrepõe `#unstable`, `Vista`/`Meu local` e `Aguardando Helena`** (`10a-hover-peek`, `B-06`). |
| **Monstro no mapa (`Indivíduo de Túnica`)** | `cartas_monstros` (`373×585` amostra) | standee 3D | close-up `31b` | — | Muito legível no zoom da cena de perdição (`31b-perdicao-durante`), mas **borda inferior interseca levemente o anel/estrada**. |
| **Avatares / Badges `#top`** | N/A | `512×512` / `256×256` | `34×36` / `22×22` | `0.07×` / `0.09×` | Nítidos; `aspectDrift=0.056` nos avatares (imperceptível). |

---

## 4. Clareza de Decisões, Custos, Ações Restritas e Movimento Inválido

| Cenário testado | Evidência / Comportamento antes da confirmação | Cancelar vs Prosseguir | Veredito |
|---|---|---|---|
| **Ação restrita sem alvo (`Defender` sem perdição)** | Popover exibe `⚠ Não há perdição no seu espaço.` (`21-acao-restrita-sem-alvo`) | — | **Texto: OK · Visual: FALHA (`B-02`)** — botão `Executar Defender` continua **habilitado** (`disabled: false`) com **texto pêssego `#f4ae88` sobre gradiente dourado (`1.17:1`!)**, quase invisível! |
| **Ação restrita engajado (`Mover` engajado)** | Popover exibe `⚠ Engajado com um monstro que restringe esta ação.` + banner na bandeja `Engajado - ataque, evada ou concentre-se.` (`25`, `26`) | — | **Texto: OK · Visual: FALHA (`B-02`)** — mesmo contraste `1.17:1` no botão `Executar Mover`. |
| **Ação repetida no mesmo turno (`Coletar recursos`)** | Popover exibe `⚠ Ação repetida nesta rodada. Engajado com um monstro que restringe esta ação.` (`28`) | — | **Texto: OK · Visual: FALHA (`B-02`)** — mesmo contraste `1.17:1` no botão `Executar Coletar $1`. |
| **Modal `Ações` completo (`24-modal-acoes`)** | Lista `Mover (2 grátis · até +2 por $1 cada)` e mostra `⚠` sob `Defender`, `Analisar`, `Evadir` e `Atacar` explicando exatamente o bloqueio | — | **PASS** (excelente clareza). |
| **Jogador fora da vez (`Bruno` vendo turno de `Clara`)** | `guide` diz `Decisão · Helena · Aguarde a escolha do investigador.`, chips marcados `restricted: true`, mas **`Encerrar turno` está `primary wide` e habilitado!** (`20-fora-da-vez-bruno`) | — | **FALHA (`B-04`, regressão `DEF-C04`)** — induz erro ao parecer que `Bruno` pode encerrar o turno de `Clara`. |
| **Conflito de atenção na preparação (`Clara` vs `Helena`)** | Pílula esquerda `Aguardando Helena` + bandeja `Decisão · Helena` **ao mesmo tempo** que direita exibe `Vez de Clara · 2 de 2 ações livres · Encerrar turno` dourado (`02-mesa-geral`) | — | **FALHA (`B-09`)** — inclusive bloqueia **virar (`Virar`) a Ficha do Cenário** com toast `Aguarde a decisão em andamento.` (`08-codice-verso`). |
| **`Buscar carta` (ajuste manual fora das regras)** | Banner claro: `⚠ Movimento fora das regras (ajuste manual)` explicando que ignora regras e fica no histórico (`22`, `22b`) | **Cancelar (`Esc`)**: `log 7→7`, `table 10→10` (nada mudou!). **Prosseguir (`Aplicar condição: Abençoado`)**: `log 7→8`, registrado como `"Busca manual (fora das regras) · condição Abençoado"` | **PASS** (confirmado no SQLite após limpeza de decisão pendente). |
| **Compra na Vitrine (`Analgésicos`)** | Botão primário claro **`Pagar $1`** (`09c-vitrine-carta`) | — | **PASS com ressalva (`B-12`)**: logo abaixo há `Minha mão` / `Descartar` / `Entregar` **sem aviso** de que pegam a carta sem pagar `$1`. |
| **Troca de Concentração no limite (`Foco 2/2`)** | Modal `Trocar concentração · Influência` explica o limite (`2`) e oferece `Conhecimento → Influência` ou `Observação → Influência` (`29-trocar-concentracao`) | — | **PASS** (muito claro). |
| **Movimento inválido (engajado) via `review` (`Jogada fora das regras`)** | Não acionado automaticamente em `audit-auxiliar.mjs` porque `Executar Mover` no popover inicia modo de escolha/destaque no mapa sem abrir `<dialog>` `review` diretamente | — | **`limitação do teste`** (testado manualmente apenas `Buscar` para fluxo cancelar/prosseguir; fluxo `review` via clique no destino não foi concluído). |
| **Encontro com escolha/recusa & Alocação de dano/horror com aliado** | Não alcançados em `audit-auxiliar.mjs` (sem decisão de encontro/dano disparada no fluxo auxiliar; `Ativar` visível em `Tempestade de Espíritos` e `Névoas de R'lyeh` em `25`) | — | **`limitação do teste`** (Cobertura parcial — custo de horror de feitiço e alocação de dano com aliado não reproduzidos em modal nesta execução). |
| **Teclado, foco, arraste e retorno à mesa** | `Tab` em `Ferramentas` vai para `☰` (`inDrawer: false`) antes dos itens da gaveta (`B-10`); `Esc` **não fecha `.actionPopover`** (`2/2`, `B-11`); `Esc` fecha `<dialog>` corretamente; arraste de câmera confirmado (`cameraChanged: true`) | — | **Parcial** (`Esc` no popover e ordem de `Tab` falham). |
| **Contraste `.skillCtrl button` (regressão)** | Repouso: **`1.89:1`** (`opacity: 0.28`, `rgb(72,68,50)` em `rgb(12,21,23)`) em `1920×1080` e `1366×768`; hover: `15.54:1` | — | **FALHA (`B-03`, regressão `B-08` anterior)**. |
| **`aria-label` faltantes (regressão)** | `button[data-cmd='sheet'][data-v='agnes-baker']` sem `aria-label` (`1920×1080` e `1366×768`); botão `×` em `.actionPopover` sem `aria-label` | — | **FALHA (`B-13`, regressão `B-06` anterior)**. |

---

## 5. Feedback Visual — Antes, Durante e Depois (Vídeo WebM gravado)

> **Vídeo curto WebM gravado**: [`../videos/efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm`](../videos/efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm) (`12,4 MB`, sequência contínua de **Pista → Perdição → Anomalia → Explosão de portais** em `Room B`).

| Evento | Antes | Durante (`cenaMapa`) | Depois | Duração `cenaMapa` / Obstrução | O que passa despercebido ou obstrui |
|---|---|---|---|---|---|
| **Pista** (`event: clue`) | `30a-pista-antes.png` | `30b-pista-durante.png` — partículas verdes brilhantes + zoom em `Zona Norte` | `30c-pista-depois.png` — ficha de pista verde em `Zona Norte` + `#log` | **`2.548 ms`** | Sem legenda/título textual durante a câmera aproximada (paineis somem); retorno à mesa claro. |
| **Perdição** (`event: doom`) | `31a-perdicao-antes.png` | `31b-perdicao-durante.png` — energia vermelha rachando o chão ao lado de `Indivíduo de Túnica` | `#unstable` atualizou para `Caverna Negra · Ribeira · Descarte (2)` + `#log` | **`1.305 ms`** · **`modalOpacity="0", pointerEvents="none"`** | **Obstrui `<dialog>` aberto (`Baralhos`)** durante a animação; sem legenda do espaço durante o zoom. Borda inferior do standee do monstro corta levemente na estrada. |
| **Anomalia** (`token: Anomalia`) | `32a-anomalia-antes.png` | `32b-anomalia-durante.png` — anel hexagonal roxo com aberração cromática ao redor de Agnes/Tommy | `32c-anomalia-depois.png` — estrela roxa visível em `Estação Ferroviária` + toast `Anomalia · Estação Ferroviária` + `#log` | **`3.658 ms`** · **`modalOpacity="0.97615"` (em fade para 0)** | **Obstrui `<dialog>` aberto (`Peças`)** durante a colocação manual. Além disso, o **anel de `ESPAÇO INSTÁVEL` (`Caverna Negra`)** é pouco visível de longe comparado à anomalia. |
| **Explosão de portais** (`event: burst`) | `33a-explosao-antes.png` (`#unstable`: `Caverna Negra · Ribeira · Descarte (2)`) | `33b-explosao-durante.png` — estrelas azuis elétricas sobre `Zona Leste` | `33c-explosao-depois.png` + `33d-unstable-modal-pos-explosao.png` — **`#unstable` voltou a `✧ Estação Ferroviária · Zona Norte · Início`**, `0 evento(s) no descarte`, perdições em `Zona Leste` e `#log` | **`3.302 ms`** | Estado **pós-explosão impecável** no cartão `#unstable` e no modal (`33d`), mas **perdição da pista visual do anel no mapa** sob 6 miniaturas + anomalia. Minor polish: `"0 evento(s)"` (`B-14`). |
| **Animação de movimento / compra em `hand.js`** | — | `move3d` não concluiu pelo seletor de destino do modal `piece` | `hand.js` confirmado ativo na URL normal `/` | **`limitação do teste`** | Reexecução isolada recomendada com clique direto no destino iluminado do mapa. |

---

## 6. Lista Completa de Achados (`B-01` .. `B-15`)

| ID | Gravidade | Categoria | Frequência | Resolução | Jogador afetado | Resumo / Passos → Esperado vs Observado | Evidência | Relação com auditoria anterior |
|---|---|---|---|---|---|---|---|---|
| **B-01** | **P1** | `falha confirmada` | **`3/3`** (`2/2` 1080p, `1/1` 768p) | `1920×1080`, `1366×768` | Todos | **`.reader.zoomed img.read` corta texto e empurra `8/9` botões para fora.** Abrir carta de baralho (`Derringer .41` / `Relógio de Bolso`) → `Ampliar`. **Esperado**: imagem cabe na viewport, ações visíveis, rótulo vira `Reduzir`. **Observado**: `916×1421 px` (`modalClientH=992/705`, `scrollH=1791`), `8/9` botões fora da dobra, rótulo permanece `Ampliar`. **Sugestão**: limitar `max-height` com `object-fit: contain`, barra de ações `sticky`, alternar rótulo `Ampliar`↔`Reduzir`. | [`11-carta-ampliada-1920x1080.png`](../shots/11-carta-ampliada-1920x1080.png), [`12-carta-ampliada-1366x768.png`](../shots/12-carta-ampliada-1366x768.png) | Regressão confirmada (`DEF-C06`/`B-09`) |
| **B-02** | **P1** | `falha confirmada` | **`3/3`** (`Defender`, `Mover`, `Coletar`) | `1920×1080` | Jogador ativo | **Botão `Executar ...` em ações restritas do `.actionPopover` tem contraste `1.17:1` (quase invisível) e não está `disabled`.** Abrir `?` de `Defender` (sem perdição), `Mover` (engajado) ou `Coletar` (repetido). **Esperado**: botão desabilitado legível ou estilo de aviso claro. **Observado**: `color: rgb(244,174,136)` sobre gradiente dourado (`#f3d89c → #d3a95d → #bb8d43`), **`1.17:1`** no meio, `disabled: false`. **Sugestão**: adicionar estilo próprio de estado restrito/aviso (fundo escuro ou texto escuro `#1a1308`) e `disabled` quando não executável. | [`21-acao-restrita-sem-alvo-1920x1080.png`](../shots/21-acao-restrita-sem-alvo-1920x1080.png), [`26-mover-engajado-popover-1920x1080.png`](../shots/26-mover-engajado-popover-1920x1080.png), [`28-acao-repetida-popover-1920x1080.png`](../shots/28-acao-repetida-popover-1920x1080.png) | **Novo** |
| **B-03** | **P1** | `falha confirmada` | **`2/2`** | `1920×1080`, `1366×768` | Todos | **Gaveta `Vista` cobre `83.9%` (`19.800 / 23.607 px²`) de `#unstable`.** Clicar `Vista` na mesa. **Esperado**: `#unstable` continua visível/legível. **Observado**: gaveta sobrepõe quase todo o cartão `ESPAÇO INSTÁVEL`. **Sugestão**: deslocar `#unstable` para a direita/baixo da gaveta ou recolhê-lo lateralmente. | [`04-vista-drawer-1920x1080.png`](../shots/04-vista-drawer-1920x1080.png), [`06-vista-unstable-1366x768.png`](../shots/06-vista-unstable-1366x768.png) | Regressão confirmada (`B-05`/`DEF-C07`) |
| **B-04** | **P1** | `falha confirmada` | **`2/2`** (esta frente + Frente A) | `1920×1080` | Jogador fora da vez (`Bruno`) | **Botão `Encerrar turno` aparece `primary wide` e habilitado para quem NÃO está na vez.** Conectar como `Bruno` no turno de `Clara`. **Esperado**: oculto ou desabilitado com texto `"Aguardando Clara"`. **Observado**: botão dourado ativo `"Encerrar turno"`. **Sugestão**: desabilitar/trocar rótulo fora da vez (ou exibir `"Passar vez"` somente para o dono). | [`20-fora-da-vez-bruno-1920x1080.png`](../shots/20-fora-da-vez-bruno-1920x1080.png) | Regressão confirmada (`DEF-C04`) |
| **B-05** | **P1** | `falha confirmada` | **`1/1` (lobby 6p)** | `1920×1080` | Anfitrião | **Lobby espreme `Iniciar partida` em `42×62 px` abaixo da dobra (`y=1065..1127`).** Criar sala com 6 jogadores. **Esperado**: botão inteiro acima da dobra. **Observado**: `<label>` do checkbox ocupa `320 px` e esmaga o botão para `42 px`. **Sugestão**: remover `width: 100%` do `<label>` em `.row` e usar `flex-wrap`. | [`01-lobby-1920x1080.png`](../shots/01-lobby-1920x1080.png) | Regressão confirmada (`DEF-C05`/`A-03`) |
| **B-06** | **P2** | `falha confirmada` | **`2/2`** | `1920×1080` | Todos | **`.cenaMapa` oculta e trava `<dialog>` aberto durante pista/perdição/anomalia/explosão (`1,3–3,7 s` em 1 cliente; maior com 6 GPU).** Abrir `Baralhos` ou `Peças` e disparar `doom`/`anomaly`. **Observado**: `modalOpacity="0", pointerEvents="none"` em `doom`; `0.97615` (fade) em `anomaly`. **Sugestão**: manter `<dialog>` utilizável ou exibir banner leve sem esconder a janela de quem está usando `Peças`. | [`../videos/efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm`](../videos/efeitos-dinamicos-pista-perdicao-anomalia-explosao.webm) | Confirmado visualmente (mesma causa de `A-01`) |
| **B-07** | **P2** | `falha confirmada` | **`2/2`** | `1920×1080`, `1366×768` | Todos | **`.skillCtrl button` (`−`/`+` de foco) tem contraste `1.89:1` em repouso (`opacity: 0.28`).** Olhar painel de proficiências sem hover. **Esperado**: `>= 4.5:1` (ou `>= 3:1` UI). **Observado**: `rgb(72,68,50)` em `rgb(12,21,23)` = `1.89:1` (sobe para `15.54:1` no hover). **Sugestão**: aumentar `opacity` base para `>= 0.7`. | [`02-mesa-geral-1920x1080.png`](../shots/02-mesa-geral-1920x1080.png), [`05-mesa-1366x768.png`](../shots/05-mesa-1366x768.png) | Regressão confirmada (`B-08` anterior) |
| **B-08** | **P2** | `falha confirmada` | **`2/2`** | `1920×1080` | Todos | **Ativos base do investigador (`bem-*.webp`) têm `484×756 px` — metade do mod TTS (`964×1491 px`).** Inspecionar `Herança de Hiperbórea` / `Tempestade de Espíritos`. **Observado**: upscale `1.18×` no modal normal (`571×745`), **além de o modal `case 'asset'` não oferecer botão `Ampliar`**. **Sugestão**: reexportar `bem-*.webp` a `~960×1490` a partir do acervo local e adicionar `Ampliar` em `case 'asset'`. | [`10-carta-modal-1920x1080.png`](../shots/10-carta-modal-1920x1080.png) | **Novo** |
| **B-09** | **P2** | `falha confirmada` | **`1/1`** | `1920×1080` | Todos | **Hover peek (`#peek`) sobrepõe `#unstable`, `Vista`/`Meu local` e `Aguardando Helena`.** Passar o mouse sobre a 1ª carta da mão. **Observado**: card `275×430 px` ancora no canto esquerdo e tapa o cartão de Espaço Instável. **Sugestão**: posicionar `#peek` acima da própria carta com deslocamento mínimo acima da barra de ações (ou evitar área `#unstable`). | [`10a-hover-peek-1920x1080.png`](../shots/10a-hover-peek-1920x1080.png) | **Novo** |
| **B-10** | **P2** | `falha confirmada` | **`1/1`** | `1920×1080` | Todos | **Sinais conflitantes durante decisão de preparação (`Aguardando Helena` vs `Vez de Clara · Encerrar turno`) + bloqueio até de `Virar` a Ficha do Cenário.** Clicar `Virar` em `Azathoth se Aproxima` com decisão de `Helena` pendente. **Observado**: toast `Aguarde a decisão em andamento.` mesmo para leitura local da ficha. **Sugestão**: destacar quem precisa agir agora e permitir `Virar` localmente para leitura sem alterar o servidor. | [`02-mesa-geral-1920x1080.png`](../shots/02-mesa-geral-1920x1080.png), [`08-codice-verso-1920x1080.png`](../shots/08-codice-verso-1920x1080.png) | **Novo** |
| **B-11** | **P2** | `falha confirmada` | **`2/2`** | `1920×1080` | Usuários de teclado | **`Esc` não fecha `.actionPopover`** (`openAfterEsc: 1`, `openAfterSecondEsc: 1`) e **`Tab` em `Ferramentas` pula para `☰` antes dos itens da gaveta**. **Sugestão**: tratar `Escape` no popover e inserir foco no primeiro item da gaveta ao abrir. | [`13b-action-popover-1920x1080.png`](../shots/13b-action-popover-1920x1080.png) | Regressão confirmada (`B-07` anterior) |
| **B-12** | **P2** | `falha confirmada` | **`1/1`** | `1366×768` | Todos | **Em `1366×768`, `#top` trunca título (`Azathoth se Ap...`), oculta rótulos `Perdição`/`Pistas`/`Terror` e corta `#top .players` (`284/277 px`).** **Sugestão**: encolher espaçamentos de `#top` ou compactar ícones com `title`/`aria-label`. | [`05-mesa-1366x768.png`](../shots/05-mesa-1366x768.png) | Regressão confirmada (`B-04` anterior) |
| **B-13** | **P3** | `falha confirmada` | **`2/2`** | `1920×1080`, `1366×768` | Leitores de tela | **Controles sem `aria-label`**: botão do retrato (`data-cmd='sheet'`, `agnes-baker`) e botão `×` de `.actionPopover`. **Sugestão**: adicionar `aria-label="Abrir ficha de <Nome>"` e `aria-label="Fechar"`. | `report/clareza-ui.json` | Regressão confirmada (`B-06` anterior) |
| **B-14** | **P3** | `suspeita` | **`1/1`** | `1920×1080` | Todos | **Anel de `ESPAÇO INSTÁVEL` pouco saliente no mapa** (ex.: `Caverna Negra` em `32c` e `Estação Ferroviária` sob 6 miniaturas + anomalia em `33c`), e **botão `Minha mão` dentro do modal da Vitrine não avisa que pula o pagamento `$1`** (`09c`). **Nota para Codex (somente sintoma)**: texto `"0 evento(s) no descarte"` / `"1 evento(s) no descarte"` (`33d`, `09`). | [`32c-anomalia-depois.png`](../shots/32c-anomalia-depois.png), [`33c-explosao-depois.png`](../shots/33c-explosao-depois.png), [`33d-unstable-modal-pos-explosao.png`](../shots/33d-unstable-modal-pos-explosao.png), [`09c-vitrine-carta-1920x1080.png`](../shots/09c-vitrine-carta-1920x1080.png) | **Novo** |
| **B-15** | **P3** | `preferência estética` | **`1/1`** | `1920×1080` | Desktop | **Muita área de feltro verde vazia ao redor do tabuleiro 5-tiles** e **~80% da bandeja `#tray` vazia** com 2 cartas; **zoom da cena `30b`/`31b` sem legenda textual** do espaço/evento durante a câmera aproximada. | [`02-mesa-geral-1920x1080.png`](../shots/02-mesa-geral-1920x1080.png), [`30b-pista-durante.png`](../shots/30b-pista-durante.png), [`31b-perdicao-durante.png`](../shots/31b-perdicao-durante.png) | Alinhado a `trayEmptyRatio` da auditoria anterior |

---

## 7. Auditoria Final de Limpeza e Isolamento

- **Bancos SQLite verificados**:
  - `db/clareza-ui.sqlite`: `1` sala, **`0`** ocorrências de `nathaniel-cho`/`bob-jenkins`, `expanded: true`.
  - `db/auxiliar-efeitos.sqlite`: `4` salas, **`0`** ocorrências de `nathaniel-cho`/`bob-jenkins`, `expanded: false`.
- **Segurança**: nenhum código de sala, token ou chave privada gravado nos relatórios ou logs.
- **Processos e portas**: **`0` processos `node server/main.js` ou scripts `audit-*` remanescentes**; todas as portas efêmeras (`PORT=0`) liberadas.
- **Integridade da árvore do jogo**: `0` arquivos alterados em `server/`, `client/`, `private/`, `tools/`, `tests/` ou saves TTS.
