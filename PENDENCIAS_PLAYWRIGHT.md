# Pendências de Testes Playwright · Arkham Web

> Levantamento consolidado em **26/12/2026** com base na auditoria dos 11 arquivos `tests/*.spec.js`, das suítes unitárias (`268/268` OK) e do código atual em `client/` e `server/`.

## 1. Resumo executivo

O núcleo do **Arkham Web** já possui validação unitária (`npm.cmd test`: **268/268 OK**) e cobertura Playwright verde nos principais fluxos (preparação dos **13 cenários**, automações de encontro, layout UX novo, mobile básico e playtest 6p). **O que ainda falta no Playwright** concentra-se em:

1. **Testar na interface real (E2E)** os ramos finais de Códice, derrota/vitória e modais interativos recém-corrigidos (hoje validados principalmente em testes unitários).
2. **Cobrir ações e painéis ainda sem nenhum teste Playwright** (`swapFocus`, `trade`, `exchange`, `notes`, `library`, `shortcuts`, `credits`, `invite`, `leave`, `removeSeat`, `retire`, `gamble` etc.).
3. **Aprofundar testes mobile e câmera 3D** (gestos multitoque reais, toque acidental no peão durante pan, rolagem suave e sequência `visibilitychange` → retirar nova ficha do Mito).
4. **Executar os 75 de 99 gatilhos `chapter`** de Códice via clique real no navegador (além de verificar explicitamente os 6 de *Azathoth*).
5. **Revalidar as 6 miniaturas `eco` ainda não carregadas em Playwright** (de 18 existentes) e estabilizar 2 pontos nos specs legados (`biblioteca.spec.js:74` e exclusão de `bob-jenkins`/`nathaniel-cho` em `experience.spec.js`).

### Estado atual das suítes Playwright (`tests/*.spec.js`)

| Arquivo | Status atual | O que já cobre |
|---|---|---|
| `playtest-extensivo-6p.spec.js` | **5/5 OK** | 6p `eco` + `raf30`, barra de ações, `findCard`/`yieldTurn`/`undo`, amostra dos 13 cenários, `Atacar` em alvo virtual, `bound123` (abertura), `key153Open`, `pale_77` (Determinação), `ithaquaChoosePath:94:100` + `ithaquaFlipMarker`, `rlyehFinalStand`, `modo: 'escolha'`, `spellShop`/`spellTop`, Anomalia hidratada e Terror `970400`. |
| `automacao-encontros.spec.js` | **5/5 OK** | `A Casa da Bruxa` (`newsPick`), `Yuggoth Emergente`, `A Vedra Botica de Magia` (`spellShop` + `altCost`), alerta `>= 8` e `rlyehFinalStand` em `10` perdições, abertura do modal `allyHarm` em `#52`. |
| `cenarios-base.spec.js` | **3/3 OK** | Carregamento 3D e Códice de *Banquete*, *Véu* e *Ecos*. |
| `cenarios-noites.spec.js` | **2/2 OK** | *Tiros na Escuridão* e *Silêncio de Tsathoggua* (remoção da Ponte Erwin `#59`). |
| `cenarios-ondas.spec.js` | **4/4 OK** | *Tiranos*, *Lanterna Fria*, *Ithaqua* e *Sonhos de R'lyeh* (`11 → 15` tiles). |
| `cenarios-segredos.spec.js` | **3/3 OK** | *Obrigados a Servir*, *Lamento dos Mortos* e *A Chave e o Portal* (`12 → 14` tiles). |
| `mobile.spec.js` | **1/1 OK** | `390×844` retrato e `844×390` paisagem, `#actionBar` `Voltar`/`Lançar dados`, `undoTop` multi-investigador, `Assumir a vez agora`, auto-troca e `.effectPreview` após `visibilitychange`. |
| `ux-melhorias.spec.js` | **1/1 OK** | Layout novo, barra suspensa expandível, `skillFocus`, `findCard`, `requestTurn`/`answerTurnRequest` (`yes`), `yieldTurn` e multi-investigador `2/5`. |
| `biblioteca.spec.js` | **Falha (L74)** | Timeout aguardando `Leitura bruta · Tesseract` na carta `39610` após atualizações PT-BR. |
| `experience.spec.js` | **Não rodado após 25/12** | Suíte extensa (44+ testes de regras, manchetes, habilidades e miniaturas). **Contém 3 trechos citando `bob-jenkins` e `nathaniel-cho`** (linhas 62, 1321 e 1337–1350). |
| `miniatures-performance.spec.js` | **Benchmark sob demanda** | Desabilitado por padrão (`test.skip(!enabled)`). |

### Restrições obrigatórias para os próximos testes
- Manter `bob-jenkins` e `nathaniel-cho` **estritamente fora** de todos os testes Playwright e validações 3D.
- Usar sempre **porta e banco SQLite isolados** (ex.: `ARKHAM_E2E_PORT=4208` e `ARKHAM_E2E_DB=artifacts/playwright-runner-4208.sqlite`).
- Não alterar `private/biblioteca/encontros.json`, `private/art/*-eco*.glb` nem `artifacts/playtest-humano.sqlite`.
- Não fazer commit, stage ou publicação de arquivos/recursos do projeto.

---

## 2. Prioridade Alta — Correções recentes e fluxos críticos ainda sem E2E completo

### 2.1 Extras de cenário e modais recém-corrigidos (hoje só testados em unitário ou na abertura do modal)
- [ ] **`pale90Test` (*Luz Moribunda*)**: derrotar o portador de `#90` (*A Lanterna Fria*), confirmar que `#90` permanece no Códice, executar o teste `Determinação` tanto no ramo de **sucesso** (transfere para o investigador vivo mais próximo) quanto no de **falha** (`Perdição >= 8` e arquivamento de `#90`).
- [ ] **`pale88Reckon` (*Ajuda de Nodens*)**: cenário com `> 1` espaço contendo perdição; confirmar que o modal pergunta qual espaço limpar, remove a anomalia quando zera, devolve/embaralha as `6` fichas em branco e incrementa horror (`codex88Horror`).
- [ ] **`rlyeh114Ward` (*Sonhos de R'lyeh* `#114`)**: abrir o modal de proteção (descartar concentração vs. sofrer 1 horror), testar o custo de concentração no teste final e validar **ambos os desfechos** (com foco → `rlyehFinalStand` até vitória/derrota; sem nenhum investigador com foco → derrota automática limpa).
- [ ] **`bound123Discard` (conclusão real dos 3 caminhos)**:
  - *Vermelho*: confirmar que o descarte efetivamente remove `1 talento` **ou** `2 feitiços` (e que não exibe opção de feitiço quando o investigador tem `< 2` feitiços).
  - *Verde*: confirmar seleção e descarte de itens com custo `>= $5` excluindo *Luvas de Boxe*.
  - *Azul*: validar efeito completo de `bound123Deal:Azul` e quebra de selo (`bound123Seal`).
- [ ] **`allyHarm` (*Tiros na Escuridão* `#52` e verso `#46`)**: hoje só a abertura do modal é validada; testar de ponta a ponta:
  - Prevenção via *Amuleto da Mamãe*.
  - Imunidade de *Até o Fim dos Tempos*.
  - Derrota do aliado disparando `onVictimDefeated`.
- [ ] **Cartas de arquivo em `useCard()` (`op === 'discard'`)**:
  - `onDeadPhylacteryCard` (`#147–#149` em *O Lamento dos Mortos*).
  - `onKeyElderCard` (`#161–#165` em *A Chave e o Portal*).
  - `keyWhisperCheck` (`#159` sussurro ao executar ação).
- [ ] **`districtOf()` em vizinhanças expandidas via UI real**:
  - `high_house → harbor` e `devil_reef → shore`: criação e limpeza automática de **Anomalia** ao adicionar/remover perdição, encontro extra em `extraEncounter()`, `outbreak` (surto de perdição), `wardOptions()` e condicional `se_monstros_vizinhanca`.
- [ ] **Destruição de vizinhanças e desfecho de *Tsathoggua***:
  - Testar na UI real acrescentar perdições na ficha do cenário + mover *Tsathoggua* até o **Morro do Carrasco**, confirmando destruição de vizinhanças no mapa 3D e tela de desfecho final. (Relatado manualmente antes no playtest humano.)
- [ ] **Acerto de Contas `#78`, `#79` e `#81`** (*A Lanterna Fria*): hoje só `#77` (`Determinação`) foi capturado no Playwright. Testar falha gerando perdição no espaço em `#78/#79/#81` e `+$1` na falha da frente de `#79`.

### 2.2 Ações de mesa e interações entre jogadores sem nenhum teste Playwright
- [ ] **`swapFocus` (trocar concentração no limite)**: atingir o limite de concentrações, clicar em `+` numa nova proficiência no `.skillPanel`, abrir modal de troca, cancelar e confirmar `confirmSwapFocus`.
- [ ] **`trade` (troca entre investigadores)**: dois investigadores no mesmo espaço trocando dinheiro, itens, feitiços, pistas ou espólios; verificar recusa quando em espaços diferentes e sigilo após troca.
- [ ] **`exchange` (transferir dano/horror)**: transferir dano/horror para parceiro no mesmo espaço ou aliado (`a<id>`) e validar atualização nos dois assentos e no histórico.
- [ ] **Solo multi-investigador até o limite (`5/5`) e `removeSeat`**:
  - Adicionar até 5 investigadores em um mesmo jogador (`addSeat` × 4), confirmar bloqueio do 6º e remover assentos com `removeSeat` antes de iniciar.
  - Combinação **3 jogadores × 2 investigadores = 6 assentos**.
  - Ordem de jogada solo com 2–5 investigadores (alternância, encerramento automático, `Desfazer` após várias ações seguidas entre assentos diferentes).
- [ ] **`yieldTurn` e `requestTurn` com 3+ jogadores**:
  - Recusar pedido (`answerTurnRequest` com `no`).
  - Pedir/ceder a vez com 3+ jogadores (garantir que o turno cedido não cancela definitivamente o turno original e que o indicador "Vez de ..." bate em todas as abas).
- [ ] **Reconexão, recarga e desfazer encadeado**:
  - `undoTop` ficando habilitado corretamente após sair/voltar de segundo plano (`visibilitychange`) e após múltiplas ações consecutivas (incluindo desfazer movimento com monstro engajado **sem** falso alerta de trapaça/descompasso).
  - Desconexão/reconexão WebSocket durante modal de encontro, teste de dados e escolha de Códice.

### 2.3 Mobile real / câmera 3D / sequência de Mito (pendências do feedback humano)
- [ ] **Gestos de câmera no touch (`OrbitControls`)**:
  - `ONE: PAN` (arrastar mapa com 1 dedo sem arrastar acidentalmente a miniatura/peão do investigador).
  - `TWO: DOLLY_ROTATE` (pinça de zoom e rotação com 2 dedos, validando `cancelTouch()`).
  - Testar retorno de foco em `controls` após alternar entre `Superior`, `Isométrica`, `Meu local` e `Miniatura`.
- [ ] **Sequência de fichas do Mito com `visibilitychange` no mobile**:
  - Retirar ficha de **explosão de portal**, minimizar o navegador (`visibilitychange`), restaurar e confirmar que `.effectPreview[data-spot]` continua visível **e** que ao retirar uma **segunda** ficha diferente a nova prévia substitui corretamente a anterior.
- [ ] **Desempenho e fluidez de scroll nos menus no mobile**:
  - Medir rolagem/tempo de resposta (sem travamentos perceptíveis) ao abrir/rolar `Baralhos`, `Códice`, `Buscar carta`, `Minha mão` e `Recursos` em viewport `390×844` com `CPU throttling` (4×).
- [ ] **Retomar encontro após fechar o modal**:
  - Fechar o HUD de encontro no meio da leitura, confirmar que a carta permanece acessível na mesa e que reabrir pela mesa retoma a **mesma** carta sem comprar outra.

### 2.4 Manutenção dos specs legados
- [ ] **Corrigir `tests/biblioteca.spec.js:74`**: atualizar ou ajustar o asserto para `Leitura bruta · Tesseract` na carta `39610` após as revisões PT-BR.
- [ ] **Reexecutar `tests/experience.spec.js` sem `bob-jenkins` nem `nathaniel-cho`**: filtrar ou isolar os 3 trechos legados (linhas 62, 1321 e 1337–1350) para revalidar os demais ~40 testes de regras/manchetes/habilidades após as 9 correções de 25/12/2026.

---

## 3. Prioridade Média — Operações de Códice (`chapter`) ainda sem clique E2E no Playwright

Auditoria automática das **99** ações `case '...'` em `server/scenario.js` contra todos os `tests/*.spec.js`: **75 operações** ainda **não aparecem clicadas em nenhum spec Playwright** (e as 6 de *Azathoth* devem ser conferidas explicitamente no Códice, pois palavras como `future`/`transfer` também aparecem em texto comum).

| Cenário | Qtd. sem E2E | Operações `chapter` pendentes de teste Playwright |
|---|---:|---|
| **Azathoth se Aproxima** | *(revisar 6)* | Verificar clique E2E explícito em `early`, `ritual`, `protect`, `future`, `enterFuture`, `transfer` (hoje apenas `markers` é clicado em `playtest-extensivo-6p.spec.js`). |
| **Banquete para Umôrdhoth** | 1 | `banquet11` |
| **Véu do Crepúsculo** | 5 | `veilHeal`, `veil22Eureka`, `veil24Choice`, `veilProbe`, `veilTrigger26` |
| **Ecos das Profundezas** | 5 | `echoes30`, `echoes31Attach`, `echoesLinkTest`, `echoes36Close`, `echoes37` |
| **Tiros na Escuridão** | 7 | `shots44Action`, `shots45DoubleCross`, `shots46Pacify`, `shots46BackTest`, `shots51Flip`, `shots51Back`, `shots50Break` |
| **O Silêncio de Tsathoggua** | 5 | `silence54Flip`, `silence54Reveal`, `silenceDeviceTest`, `silence57Test`, `silence59Flip` |
| **Obrigados a Servir** | 7 | `bound121Spawn124`, `bound123Seal`, `bound124Clear`, `bound124Flip`, `bound124Spawn125`, `bound126Bind`, `bound127Extra` |
| **O Lamento dos Mortos** | 6 | `dead137Flip`, `dead137Spawn138`, `dead139Flip`, `dead140Reveal`, `dead141Free`, `dead144Sever` |
| **A Chave e o Portal** | 6 | `key150Flip`, `key150Spawn156`, `key151Find`, `key153Reveal`, `key154Lock`, `key155Pact` |
| **Tiranos da Ruína** | 6 | `tyrants62Flip`, `tyrants62Spawn73`, `tyrants64Investigate`, `tyrants65Choose`, `tyrants65Return`, `tyrantsDamageEpic` |
| **A Lanterna Fria** | 12 | `pale76Doom`, `pale77Action`, `pale77BackAction`, `pale78Action`, `pale84Flip`, `pale84Spawn85`, `pale80Setup`, `pale81Reveal`, `pale82Steal`, `pale83Purify`, `pale85Flip`, `pale88Choose` |
| **Filhos de Ithaqua** | 7 | `ithaqua91Spawn103`, `ithaqua92Strike`, `ithaqua94Place`, `ithaqua95Place`, `ithaqua99Spawn`, `ithaqua101Place`, `ithaqua103Resolve` |
| **Sonhos de R'lyeh** | 8 | `rlyeh106Flip`, `rlyeh106Investigate`, `rlyeh108Flip`, `rlyeh109Spawn`, `rlyeh110Call`, `rlyeh111Ward`, `rlyeh112Plant`, `rlyeh113To116Hold` |
| **Total** | **75** *(+ 6 a conferir)* | |

---

## 4. Prioridade Média — Operadores de encontro, fins de partida e painéis de UI sem Playwright

### 4.1 Novos operadores de `server/encounters.js` (hoje validados no Bloco A unitário, sem teste de tela)
- [ ] `boardClue` (coletar/mover pista do tabuleiro).
- [ ] `wardDistinct` (remover perdição de dois espaços distintos).
- [ ] `wardOneSpace` (remover múltiplas perdições de um único espaço).
- [ ] `horrorForDoom` (trocar horror por remoção de perdição — ex.: carta `66700`).
- [ ] `moveAny` e `moveAnyPlayer` (mover qualquer investigador / com `cleanseAfter`).
- [ ] `exhaustAny` (exaurir qualquer monstro no mapa).
- [ ] `focusAll` e `healAll` (concentração / cura em grupo).
- [ ] `payOrOtherFatigue` (pagar custo ou outro jogador fica Fatigado — ex.: `95400`).
- [ ] `travelMove` (saltar entre espaços ligados por rota de viagem: `car_*`, `ferry_*`, `train_*`).
- [ ] `analyseOptional` (análise opcional de pista após teste — ex.: `32000`).
- [ ] `gamble` (aposta de 2 dados em *La Bella Luna* `964900`: vitória `7/11` e derrota `2/3/12`).
- [ ] `retire` (aposentadoria de investigador e escolha de sucessor — ex.: `963400`).
- [ ] Compra em `spellOffer` com **metade do preço** (`half: 'floor'`), `keepOneOnTop`, `afterPurchase` (ex.: pista ou *Abençoado*) e `altCost: 'Fatigado'` (`101100`) — clicando efetivamente no `storySpellAlt` no desktop e no mobile (garantir que não dispara o radio/checkbox vizinho).

### 4.2 Telas de Vitória e Derrota
- [ ] Confirmar renderização da tela/banner final de **Vitória** e **Derrota** (com botões pós-jogo e bloqueio de ações indevidas) em pelo menos um cenário de cada bloco (Base, Noites, Segredos, Ondas), e idealmente nos 13 cenários.

### 4.3 Painéis e comandos de UI sem nenhum hit nos `tests/*.spec.js`
- [ ] **`notes` (Diário compartilhado)**: editar, salvar, sincronizar entre 2 jogadores e persistir após recarga.
- [ ] **`library` (Compêndio interno da mesa)**: abrir durante partida, buscar cartas/regras sem fechar ou quebrar o estado da mesa.
- [ ] **`shortcuts` (Atalhos de teclado)**: abrir painel e validar atalhos documentados.
- [ ] **`credits` (Créditos)**: abrir/fechar sem erros.
- [ ] **`invite` (Link de convite)**: gerar/copiar link e entrar por ele em segundo contexto.
- [ ] **`leave` (Sair da partida)**: sair e confirmar retorno limpo ao menu principal com descarte do `scene`/WebSocket.
- [ ] **Controles manuais de mesa/baralho (host/admin)**: `rotate`, `archive`, `shuffle`, `recover` (recuperar do descarte), `reserve`, `token` e `remove` em peças/marcadores.
- [ ] **Configurações completas (`config`)**: alternar e verificar persistência após reload de todas as opções (`quality`, `motion`, `speed`, `figures`, `animationScheduler`, `sound`).
- [ ] **Regras/exceções**: `rejectRule` e `acceptRule` no fluxo de confirmação.

---

## 5. Prioridade Baixa — Miniaturas 3D, estética e compatibilidade entre navegadores

- [ ] **6 miniaturas `*-r2-eco-anim.glb` ainda nunca mencionadas em nenhum `.spec.js`** (de 18 existentes em `private/art/`):
  - `mark-harrigan`
  - `michael-mcglen`
  - `preston-fairmont`
  - `skids-otoole`
  - `tommy-muldoon`
  - `wendy-adams`
- [ ] **Variantes RE e investigador só em `base`**:
  - Confirmar carregamento visual correto (retrato, ficha, standee/fallback 3D) de `dexter-drake-re`, `minh-thi-phan-re`, `rex-murphy-re`, `wendy-adams-re` e `agnes-baker` (sem `r2`/`eco`).
- [ ] **Benchmark sob demanda (`miniatures-performance.spec.js`)**:
  - Rodar uma verificação pós-correções comparando `timer` vs `raf30` e memória JS/WebGL com 6 jogadores `eco` (sem `bob-jenkins` nem `nathaniel-cho`).
- [ ] **Polimento cosmético observado em `01-6p-eco-azathoth.png`**:
  - Validar que o tooltip de hover do mapa (`Oculto · Gazeta de Arkham`) não atrapalha leitura nem intercepta cliques sobre `.skillPanel` (`Conh.`) quando o cursor repousa próximo à borda inferior.
- [ ] **Cross-browser opcional**:
  - Executar `mobile.spec.js` e `ux-melhorias.spec.js` em WebKit (Safari iOS) e Firefox, além do Chrome headless atual.

---

## 6. Ordem recomendada de execução (4 lotes)

1. **Lote 1 — Fluxos críticos e feedback humano (maior retorno)**:
   `pale90Test`, `pale88Reckon`, `rlyeh114Ward`, `bound123Discard` (conclusão Verde/Vermelho), `allyHarm` (conclusão + `Amuleto`), *Tsathoggua* até Morro do Carrasco, `swapFocus`, `trade`, `exchange`, gestos touch + `visibilitychange` em 2 fichas seguidas de Mito e `removeSeat` / `5/5` solo.
   - Novo spec sugerido: `tests/fluxos-criticos-e2e.spec.js`.
2. **Lote 2 — Cobertura dos 75 gatilhos `chapter` e telas de fim de jogo**:
   1 spec por bloco (`cenarios-codice-base.spec.js`, `cenarios-codice-noites.spec.js`, `cenarios-codice-segredos.spec.js`, `cenarios-codice-ondas.spec.js`) clicando de fato cada transição de Códice e confirmando Vitória/Derrota.
3. **Lote 3 — Operadores de encontro e painéis de UI**:
   `boardClue`, `wardDistinct`, `wardOneSpace`, `horrorForDoom`, `moveAny`/`moveAnyPlayer`, `exhaustAny`, `focusAll`, `healAll`, `payOrOtherFatigue`, `travelMove`, `analyseOptional`, `gamble`, `retire`, `storySpellAlt` (mobile + desktop), `notes`, `library`, `shortcuts`, `credits`, `invite`, `leave`, `rotate`/`shuffle`/`recover`.
4. **Lote 4 — Manutenção, miniaturas restantes e cross-browser**:
   Corrigir `tests/biblioteca.spec.js:74`, isolar/rodar `tests/experience.spec.js` (excluindo `bob-jenkins`/`nathaniel-cho`), testar as 6 miniaturas `eco` restantes + 4 variantes `-re` e rodar `miniatures-performance.spec.js` sob demanda.

### Exemplo de execução isolada (Windows PowerShell)
```powershell
Set-Location "C:\Users\levya\Documents\Arkham Experimental"
$env:ARKHAM_E2E_PORT="4208"
$env:ARKHAM_E2E_DB="artifacts/playwright-runner-4208.sqlite"
npx.cmd playwright test tests/fluxos-criticos-e2e.spec.js
```
