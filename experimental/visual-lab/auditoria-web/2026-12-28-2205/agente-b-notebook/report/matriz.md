# Auditoria Visual Web · Agente B · Notebook (`2026-12-28-2205`)

> **Escopo exclusivo**: `1366×768`, `1280×720`, zoom de navegador `125%` e `150%` (sem injeção de CSS), teclado, foco, rótulos acessíveis, contraste WCAG 2.1, interferência de atalhos/`WASD` em campos de texto, textos longos e sobreposições. Nenhuma correção foi aplicada ao jogo.

## 1. Ambiente, Navegador e Isolamento

| Item | Valor |
| --- | --- |
| Data / Hora | `2026-12-28T22:06:27-03:00` → `2026-12-28T22:22:00-03:00` |
| SO / Shell | Windows · Windows PowerShell 5.1 |
| Node.js | `v26.14.0` |
| Git | Diretório `Arkham Experimental` não é repositório Git (`fatal: not a git repository`) |
| Navegador | Google Chrome via Playwright (`channel: 'chrome'`), versão `159.0.8154.113`, `headless: true`, `--enable-unsafe-swiftshader` |
| Renderizador WebGL real | `WebGL 2.0` · `Google Inc. (Intel)` · `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| Servidor isolado | `HOST=127.0.0.1`, `PORT=4412`, `ARKHAM_DB=.../agente-b-notebook/db/audit.sqlite` (encerrado e porta liberada: `PORT_4412_FREE`, 0 processos remanescentes) |
| Erros globais | `0` console errors · `0` page errors · `0` respostas HTTP >= 400 |

### Método de Zoom (sem injeção de CSS)
Emulação fiel de zoom de navegador usando **viewport CSS dividido pelo fator de zoom + `deviceScaleFactor` equivalente**:
- `1366×768 @ 100%` → `1366×768` CSS, `dpr: 1`
- `1280×720 @ 100%` → `1280×720` CSS, `dpr: 1`
- `1366×768 @ 125%` → `1093×614` CSS, `dpr: 1.25`
- `1366×768 @ 150%` → `911×512` CSS, `dpr: 1.5` *(cruza `@media(max-height:520px) and (orientation:landscape)`)*
- Checagens complementares: `1280×720 @ 125%` (`1024×576` CSS, `dpr: 1.25`) e `1280×720 @ 150%` (`853×480` CSS, `dpr: 1.5`).

### Método de Contraste (WCAG 2.1)
Cálculo de luminância relativa WCAG 2.1 a partir de `getComputedStyle` efetivo (composição alfa linear de `rgba` e `opacity` efetiva sobre ancestrais opacos até `html`). A primeira passagem automática gerou falsos positivos ao ler linhas decorativas de 1px do `<dialog>` e o instante inicial (`opacity: 0`) da animação `unfold`; **todos os valores abaixo foram verificados analiticamente contra os stops reais de `backgroundImage`/`backgroundColor` de `client/visual.css` e `client/styles.css`**.

## 2. Mesa de Referência e Seeds

- **Cenário**: `approach_of_azathoth` (*Azathoth se Aproxima*)
- **6 investigadores válidos**: `agnes-baker`, `tommy-muldoon`, `stella-clark`, `mark-harrigan`, `diana-stanley`, `rex-murphy`
- **Nomes fictícios**: `Clara`, `Bruno`, `Helena`, `Lucas`, `Sofia`, `Mateus`
- **Excluídos estritamente**: `nathaniel-cho` e `bob-jenkins` (não selecionados em nenhuma partida).
- **Diferenciação explícita**:
  - **Solo multi-investigador (UI real)**: criado pelo fluxo real do lobby clicando `+ Adicionar investigador` até o limite `5/5 · sala 5/6`. O 6º assento não é permitido na mesma aba pela UI (limitação de produto/regra, separada de layout).
  - **6 assentos semeados vistos de 1 cliente**: salas semeadas em `db/audit.sqlite` via `server/store.js` + `server/engine.js` com os 6 investigadores válidos visíveis em `#top .players` e no tabuleiro, vistos por `Clara` (`agnes-baker`). Os 6 clientes simultâneos pertencem ao Agente C.
- **Seeds isolados (`AB100000..AB500000` e `AC100000..AC300000`)**:
  - `...01`: Mesa 6p engajada com cultista, `Alice Luxley` e `Grace Bechman` feridas (1/1), `Kit de Primeiros Socorros`, `Palavras de Cura`, evento no descarte (`#unstable`), tokens de Perdição/Pista, diário e chat longos.
  - `...02`: Mesa 6p sem engajamento (Preparar Defender → Voltar → Lançar dados, cura com aliado, carta ampliada).
  - `...03`: Encontro com título longo + escolha `Receber Pacto Obscuro` / `Recusar` (`distrito_comercial-7-17602e` @ `Ilha Não Visitada`).
  - `...05`: Distribuição de dano e horror (`2 dano / 2 horror`) com `Alice Luxley` e `Grace Bechman` absorvendo perdas.
  - `...06`: Pedido de vez pendente (`Bruno` → `Clara`) com botões `Ceder a vez` e `Recusar`.
  - `...07`: Encontro com 6 opções de item (`distrito_comercial-3-e104b9` @ `Ilha Não Visitada`).

## 3. Totais Consolidados

| Status | Total |
| --- | ---: |
| **PASS** | **44** |
| **FAIL** | **18** |
| **BLOCKED** | **2** |
| **NOT_RUN** | **0** |
| **Total de casos** | **64** |

## 4. Matriz Completa por Resolução / Zoom

| Caso | `1366×768` | `1280×720` | `1366@125%` (`1093×614`) | `1366@150%` (`911×512`) | Evidência principal / Obs. |
| --- | :---: | :---: | :---: | :---: | --- |
| Home / Menu inicial | PASS | PASS | PASS | PASS | `shots/*-01-home.png` |
| Lobby solo multi-investigador (5/5) + botão `Iniciar partida` | **FAIL (B-03)** | **FAIL (B-03)** | PASS* | PASS* | `shots/lobby-solo5-1366x768_100.png`, `shots/lobby-aside-1280x720.png` (`Iniciar partida` comprimido a 59–62px) |
| Mesa 6p — barra superior `#top` (Buscar, Ferramentas, ☰) | PASS | PASS | **FAIL (B-01)** | **BLOCKED (B-01)** | `☰` fora em 125% (`r=1112..1128`); `Buscar`/`Ferramentas`/`☰` inacessíveis em 150% (timeout) |
| Mesa 6p — 6 avatares visíveis em `#top .players` | **FAIL (B-04)** | **FAIL (B-04)** | **FAIL (B-04)** | **FAIL (B-04)** | Overflow: `8px`, `11px`, `28–30px`, `35px` (`42px` em `1280@150%`) |
| Mesa 6p — `#dock` / `Encerrar turno` / cartas da mão na dobra | PASS | PASS | PASS | **FAIL (B-02)** | Em `911×512` e `853×480` empilha verticalmente (`1400px` alt.), ocultando `#dock` e cortando mão |
| `Minha mão` + foco em carta | PASS | PASS | PASS | **FAIL (B-02)** | Cartas cortadas na dobra inferior em `150%` |
| Carta aberta + `Ampliar` (`zoom`) | **FAIL (B-09)** | **FAIL (B-09)** | **FAIL (B-09)** | PASS* | Em `1366×768`, `.reader.zoomed` empurra `Reduzir`/`Virar` para `y=1723px` (modal `705px`) |
| Barra de ações `#actionBar` + popover `?` | PASS | PASS | PASS | PASS | `shots/*-05-acao-popover.png` (sem overflow horizontal) |
| Popover `.actionPopover` fecha com `Esc` | **FAIL (B-06)** | **FAIL (B-06)** | — | — | `Esc` não fecha popover (`3/3` tentativas) |
| Modal `Ações` completo | **FAIL (B-09)** | **FAIL (B-09)** | **FAIL (B-09)** | **FAIL (B-09)** | Botões inferiores cortados na dobra de rolagem (`shots/*-06-acoes-modal.png`) |
| Gaveta `Vista` sem sobrepor `#unstable` | **FAIL (B-05)** | **FAIL (B-05)** | **FAIL (B-05)** | **BLOCKED (B-01)** | Colisão `20.400–21.000 px²` cobrindo `ESPAÇO INSTÁVEL` (`shots/1366x768_100-07b-gaveta-vista.png`) |
| Gaveta `Ferramentas` + ordem de `Tab` | **FAIL (B-10)** | **FAIL (B-10)** | PASS | **BLOCKED (B-01)** | `Tab` após abrir pula para `☰` antes dos itens da gaveta (`3/3`) |
| Encontro com texto longo + Confirmar/Recusar | PASS | PASS | PASS | PASS | `shots/*-13-encontro-longo.png` (`Receber Pacto Obscuro` / `Recusar` / `Continuar manualmente`) |
| Encontro com lista de 6 opções | PASS | PASS | PASS | — | `shots/*-13b-encontro-opcoes.png` (zero overflow X) |
| Cura com aliado (`Recursos` → `Kit`/`Palavras de Cura`) | **FAIL (B-03)** | PASS | PASS | — | Lista de pacientes OK (inclui `Alice Luxley` e `Grace Bechman`); checkbox `Magia de Sangue` com gap visual amplo |
| Distribuição de dano e horror (`harm`) + validação | PASS | PASS | PASS | PASS | `Confirmar distribuição` desabilita com valor inválido (`shots/*-14-dano-horror.png`) |
| `Preparar · Defender` (Voltar / Lançar) + Dados | PASS | PASS | PASS | — | `Voltar` fecha modal; `Lançar` abre teste com dados |
| `Jogada fora das regras` (Cancelar / Executar) | PASS | PASS | PASS | — | `Cancelar` fecha modal sem executar |
| Pedido de vez pendente (`Ceder` / `Recusar`) | PASS | PASS | PASS | — | Visível em `#turnBox` e `#last` (`shots/1366x768_100-15-pedido-vez.png`) |
| Configurações & Atalhos | **FAIL (B-11)** | **FAIL (B-11)** | PASS | PASS* | `Atalhos` omite `?`; `Velocidade` na dobra em `1366×768` e `Efeitos no tabuleiro` em `150%` (`shots/*-08-config.png`) |
| `Tab` / `Shift+Tab` / `Enter` / foco visível (`:focus-visible`) | PASS | PASS | — | — | `0` elementos focáveis sem `outline`/`box-shadow` (contorno dourado `2px solid`) |
| Restauração de foco ao fechar modais e gavetas | PASS | PASS | — | — | Foco restaurado para `Configurações`, `☰`, `Ferramentas`, `Vista` |
| Controles sem rótulo acessível | **FAIL (B-07)** | **FAIL (B-07)** | — | — | `button[data-cmd='sheet']`, `.removeSeatBtn` (`×`), `.actionPopover` fechar (`×`) |
| Contraste WCAG 2.1 (controles ativos) | **FAIL (B-08)** | **FAIL (B-08)** | — | — | `.skillCtrl button` sem foco/hover: `1.89:1` (`opacity: 0.28`) |
| Atalhos / `WASD` não interferem em campos de texto | PASS | PASS | — | — | `#name`, `#message` (`dx:0, dy:0`), `#query`, `#notes`, `#cardQuery` receberam `wasd rbmcfetnxihv?12 ` íntegro; fora de campo `d` moveu câmera (`399→223px`) |

## 5. Tabela de Contraste Verificado (WCAG 2.1)

| Elemento | Cor texto / fundo efetivo | Opacidade | Razão | Limite | Status |
| --- | --- | ---: | ---: | ---: | :---: |
| `.skillCtrl button` (`+`/`−` sem hover/foco) | `#e2bd78` / `#0c1517` | `0.28` | **`1.89:1`** | `4.5:1` | **FAIL** |
| `.skillCtrl button` (`+`/`−` com hover/foco) | `#e2bd78` / `#0c1517` | `1.00` | `10.38:1` | `4.5:1` | PASS |
| `.actionChip .chipInfo` (`?`) | `#a9854c` / `#17262a` | `1.00` | `4.56:1` | `4.5:1` | PASS (marginal) |
| `.actionChip.restricted .chipMain` | `#8d938b` / `#17262a` | `1.00` | `4.96:1` | `4.5:1` | PASS |
| `.handFlag>span.lit` (`Ativar`) | `#eafff6` / `#2a7a63` | `1.00` | `4.96:1` | `4.5:1` | PASS |
| `.primary` (base mais escura do gradiente) | `#1d1509` / `#bb8d43` | `1.00` | `6.02:1` | `4.5:1` | PASS |
| `.primary` (topo do gradiente) | `#1d1509` / `#f3d89c` | `1.00` | `12.99:1` | `4.5:1` | PASS |
| `.option.restricted button` / `small` | `#a9aea4` / `#e8b48f` em `#0c1416` | `1.00` | `8.23` / `10.07:1` | `4.5:1` | PASS |
| `#remaining` | `#f3cd86` / `#0e191b` | `1.00` | `11.83:1` | `4.5:1` | PASS |
| `.undoTop:disabled` *(isento WCAG 1.4.3)* | `#f4ead6` / `#10191b` | `0.35` | `2.89:1` | — | Informativo |
| `button:disabled` geral *(isento WCAG 1.4.3)* | `#f4ead6` / `#1b2a28` | `0.45` | `3.72:1` | — | Informativo |
| `.heroes .taken` *(isento WCAG 1.4.3)* | `#e2bd78` / `#0c1719` | `0.45` | `3.00:1` | — | Informativo |

## 6. Principais Defeitos Priorizados

1. **B-01 (`P0/P1` · Bloqueio de acesso · `4/4` zooms)** — `#top` transborda horizontalmente em `125%` e `150%` de zoom (`overflow: clip` em `.game` impede rolagem). Em `1366@125%`, `☰` fica cortado (`r=1112..1128 > 1093`); em `1280@125%`, `Ferramentas` (`r=1072`) e `☰` (`r=1104`); em `1366@150%` e `1280@150%`, `Buscar`, `Ferramentas` e `☰` ficam fora da tela com timeout de clique. *Recomendação*: habilitar `flex-wrap` ou menu overflow compacto em `#top`.
2. **B-02 (`P1` · Perda de visibilidade imediata · `2/2` em 150%)** — O breakpoint `@media(max-height:520px) and (orientation:landscape)` empilha a mesa em coluna única (`1375–1400px` alt.) em `911×512` e `853×480`, empurrando `#dock` (`Encerrar turno`, vida/sanidade, diário) abaixo da dobra e cortando as cartas de `Minha mão`. *Recomendação*: evitar empilhamento estilo celular em larguras de notebook; usar layout compacto com painéis recolhíveis.
3. **B-03 (`P1` · Perda de informação no lobby · `2/2` viewports + `2/2` Recursos)** — No lobby (`Diana Stanley`), `Iniciar partida` é espremido a `59–62px` e recorta o texto (`"Iniciar partid"`), porque `<label>` do checkbox ao lado ocupa `width:100%` da `.row` flex. O mesmo desalinhamento visual entre checkbox e texto ocorre em `Magia de Sangue · sofrer dano` (`Recursos`). *Recomendação*: restringir `width:100%` em `label:has(>input[type=checkbox])` dentro de `.row` e permitir quebra natural.
4. **B-04 (`P1` · Perda de informação · `6/6` resoluções/zooms)** — Com 6 jogadores, `#top .players` corta o 6º avatar (`Mateus`) em todas as resoluções testadas (`8px` em `1366`, `11px` em `1280`, `28–36px` em `125%`, `35–42px` em `150%`). *Recomendação*: compactar avatares ou priorizar largura de `.players` sobre o título longo do cenário.
5. **B-05 (`P2` · Sobreposição · `4/4`)** — Abrir a gaveta `Vista` (`#menu-view`) encobre `ESPAÇO INSTÁVEL` (`20.400–21.000 px²`). *Recomendação*: deslocar `#menu-view` ou reposicionar `#unstable` quando aberto.
6. **B-06 (`P2` · Teclado · `3/3`)** — `Esc` não fecha `.actionPopover` (popover `?` da barra flutuante).
7. **B-07 (`P2` · Acessibilidade · `2/2`)** — Controles sem rótulo acessível: `button[data-cmd='sheet']` (`<img alt="">`), `.removeSeatBtn` (`×`) e fechar `.actionPopover` (`×`).
8. **B-08 (`P2` · Contraste · `2/2`)** — `.skillCtrl button` (`+`/`−`) ativos ficam com `1.89:1` (`opacity: 0.28`) antes do hover/foco.
9. **B-09 (`P2` · Modais/rolagem · `2/2`)** — Em `.reader.zoomed`, botões `Virar`/`Reduzir` vão para `y=1723px` (modal `705px`). Em `1280×720@125%`, os números de `Proficiências` em `#side` e os botões inferiores de `Ações` ficam cortados pela dobra.
10. **B-10 (`P3` · Ordem de foco · `3/3`)** — `Tab` após abrir `Ferramentas` pula para `☰` antes de entrar no menu (`#menu-tools` vem depois de `☰` no DOM).
11. **B-11 (`P3` · Acabamento · `2/2`)** — Desalinhamento vertical do input `Modificador` no modal `Dados`; `Atalhos` omite `?`; truncamento progressivo do título do cenário.

## 7. Observações Transitórias e Limitações de Regra (Separadas de Layout)

- **Transitório**: As 4 cartas semeadas em `Minha mão` apareceram como verso SVG aos `1400ms` (`0/4` com `src`) e carregaram integralmente aos `4400ms` (`4/4` com `src`) após resposta base64 do WebSocket. Não é defeito persistente.
- **Limitação de regra/produto (separada de layout)**: No modo solo multi-investigador pela UI, há teto explícito de `5/5` investigadores por aba (`sala 5/6`); o 6º assento requer outra aba/cliente ou semeadura direta no servidor.
- **Limitação de funcionalidade**: Botão `Ampliar` (`zoom`) existe apenas em cartas do baralho (`data-cmd="card"`), não em bens base (`data-cmd="asset"`).
- **Catálogo local**: `bob-jenkins` e `nathaniel-cho` aparecem na grade do lobby porque estão no catálogo local, mas foram estritamente excluídos de todas as partidas.

## 8. Reprodução e Encerramento

```powershell
Set-Location "C:\Users\levya\Documents\Arkham Experimental"
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-b-notebook/scripts/run_audit.mjs"
node "experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-b-notebook/scripts/verify_and_repeat.mjs"
```

- **Porta `4412`**: confirmada livre (`PORT_4412_FREE`).
- **Processos próprios**: encerrados (nenhum processo `node.exe` referenciando `agente-b-notebook` ativo).
- **Escritas restritas**: somente dentro de `experimental/visual-lab/auditoria-web/2026-12-28-2205/agente-b-notebook/` (+ 4 cópias de capturas no diretório de artefatos do agente).
