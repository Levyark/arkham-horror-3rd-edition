# Antigravity · Playwright do Códice · Segredos da Ordem

Use **Helium com esforço alto**, em uma sessão sequencial. Retome o Arkham Web no workspace `C:\Users\levya\Documents\Arkham Experimental` e conclua o lote 3 de transições do Códice no Playwright. A entrega desta rodada é a cobertura do bloco **Segredos da Ordem**, com evidência de navegador e registro em `PROGRESS.md`.

## Ponto de retomada

Leia as seções de Playwright no final de `PROGRESS.md`, a fila em `PENDENCIAS_PLAYWRIGHT.md` e os trechos relevantes de `REGRAS_BOT.md` e `tools/codice_spec.py`. Consulte os respectivos testes e a implementação Web conforme cada caso. O lote Noites terminou com 20 aprovações e 2 falhas conhecidas. A regressão conjunta com o jogo base teve 35 aprovações, 3 falhas esperadas e nenhuma inesperada. A última execução usou a porta `4333`.

Reaproveite `tests/cenarios-codice-fixtures.js` para preparar salas e operar o navegador. Use `tests/cenarios-segredos.spec.js`, `tests/cenarios-segredos.test.js` e `tests/fluxos-criticos-e2e.spec.js` como referência de cobertura. O lote crítico já testou o descarte dos filactérios #147–149, a sequência #161–165, o sussurro #159 e a resolução da quebra de selo da #123. Nesse último caso, o teste começou após a rolagem. O clique inicial de quebra de selo e o clique de procurar Sanford na #151 ainda precisam de confirmação explícita.

## Ordem de execução

1. **Obrigados a Servir**. Exercite `bound121Spawn124`, `bound123Seal`, `bound124Clear`, `bound124Flip`, `bound124Spawn125`, `bound126Bind` e `bound127Extra`. Confira a transição de cartas, os custos e alvos efetivos, Nyogtha no mapa e o consumo do marcador branco na ação extra.
2. **O Lamento dos Mortos**. Exercite `dead137Flip`, `dead137Spawn138`, `dead139Flip`, `dead140Reveal`, `dead141Free` e `dead144Sever`. Confira os limiares, os efeitos dos marcadores e a conclusão da escolha ou do teste. Cubra os desfechos que esses fluxos alcançarem com uma sala preparada para a reta final.
3. **A Chave e o Portal**. Exercite `key150Flip`, `key150Spawn156`, `key151Find`, `key153Reveal`, `key154Lock` e `key155Pact`. Em `key153Reveal`, confira os dois custos apresentados pela interface, gastar pista ou sofrer dano, e o que efetivamente muda no mapa e no Códice. Confira a transição final e o registro do pacto.

A lista contém 19 gatilhos candidatos. Confirme a cobertura atual por clique antes de escrever cada caso, pois o levantamento de pendências antecede os lotes recentes. Se um dos 19 já tiver cobertura equivalente, cite o teste existente e avance. Quando usar um estado avançado preparado no SQLite, pare a preparação antes do gatilho em avaliação. Acione-o pelo botão visível do Códice no Chrome. Confira no navegador a prévia, os modais, os custos e os resultados que o jogador vê. Cruze os efeitos com o estado persistido. Quando um resultado específico da rolagem for indispensável, use um teste complementar com estado de rolagem preparado e mantenha um caso que inicie o teste pelo botão real.

## Isolamento e validação

- Concentre as mudanças em `tests/cenarios-codice-segredos.spec.js` e no registro do novo lote em `PROGRESS.md`. Reaproveite as suítes existentes e preserve alterações de outros agentes. Preserve o motor, a interface, `AGENTS.md`, a base de conhecimento, os GLBs e os bancos de partidas existentes. Mantenha o acervo e as capturas locais.
- Use uma porta livre e um SQLite novo em `artifacts/` para cada execução. A porta `4334` é um ponto de partida. Se estiver ocupada, escolha outra livre. Passe ambos pelo ambiente configurado no Playwright. Mantenha **Nathaniel Cho e Bob Jenkins fora** de todas as salas desta rodada e confira os investigadores salvos no banco isolado.
- Rode primeiro o spec novo. Depois rode a regressão conjunta com os specs de Códice do jogo base e Noites. As três falhas esperadas na regressão são o seletor do Véu #26, o alvo em Tiros #44 e a abertura antecipada do dispositivo #55. Se alguma deixar de se reproduzir, investigue antes de atualizar sua classificação. Em caso de nova divergência, registre a condição de partida, o clique, a regra esperada, o estado observado e os arquivos de evidência. Corrija falhas de preparação ou de espera nos testes. Preserve o comportamento de produção durante a auditoria.
- Registre o progresso após cada cenário e feche o lote com totais de aprovações, falhas esperadas e inesperadas, tempo, porta, banco, relatório, capturas e pendências. Indique quais dos 19 gatilhos ganharam cobertura e quais foram atendidos por testes anteriores. Encerre a rodada ao concluir Segredos da Ordem e deixe **Ondas Tenebrosas** encaminhado como próximo bloco.

Exemplo de execução focada em PowerShell, depois de verificar que a porta e os caminhos estão livres.

```powershell
$env:ARKHAM_E2E_PORT = '4334'
$env:ARKHAM_E2E_DB = 'artifacts/playwright-codice-segredos-4334.sqlite'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = 'artifacts/playwright-codice-segredos-4334-report.json'
node node_modules/playwright/cli.js test tests/cenarios-codice-segredos.spec.js --output artifacts/playwright-codice-segredos-4334 --timeout 30000 --reporter=line,json
```
