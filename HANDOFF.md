# Continuidade · 13/12/2026

**Azathoth se Aproxima** funciona como uma mesa local de regras assistidas. A cópia atual está importada e pronta para abrir com [INICIAR_JOGO.cmd](INICIAR_JOGO.cmd). Para a primeira rodada, veja [README.md](README.md). A aplicação roda com Node, SQLite, WebSocket, Three.js e recursos locais. Não há dependência da autenticação do agente anterior.

## Diagnóstico da interrupção

O último teste do agente anterior tentou projetar `Cemit?rio`. O mapa devolveu `null` e a leitura de `x` encerrou o processo com código 1. A verificação pós-reinício também usava a posição anterior ao arrasto. A interface procurava a zona `C?dice`, ocultando ações. Os três problemas foram corrigidos.

A ordem dos nomes já era 2 e 3, mas a captura da mesa mostrava a imagem 3 sob a legenda 2 e vice-versa. A conferência das imagens do save vinculou 590901 a #2 Anomalias e 590902 a #3 Déjà Vu. Há teste dos índices de face e migração da última versão de salas sem esquema. Veja [DECISOES-ARQUITETURA.md](DECISOES-ARQUITETURA.md).

## Estado entregue

- Foram preservados o renderizador, a importação, o lobby, a escolha de investigador e bens, até seis assentos, os controles manuais, a mão privada, o chat, os manuais e a persistência. A ficha de cenário, a vitrine e o códice são clicáveis também no tampo.
- A mesa oferece rotas por 22 espaços, ações com aplicação de sucessos, rerrolagens, concentração, custos, trocas, patrulha, engajamento, evasão, dano e horror, derrota e substituição.
- O leitor abre privadamente no encontro. A resolução dos textos continua assistida. O Mito controla as duas retiradas por turno e resolve efeitos básicos, incluindo o acerto de contas dos cultistas.
- Códice #2 a #9 com marcadores secretos, ritual, barreira, epicentro, entrada no Futuro e três desfechos. O grupo confirma as transições indicadas no painel. Veja [LIMITACOES.md](LIMITACOES.md).

## Verificação

- Node 26.14.0. Importação local com SHA-256 `42bba63919b7d61815e9402cb61d811d689214dacb4b5b1ec368f5654a16eb4e`, 384 cartas, 11 investigadores, 34 bens, 12 peças, 43 páginas e nenhum recurso ausente. Não é preciso repetir a importação nesta cópia. Os originais e o Lua permanecem intactos.
- `npm.cmd test` passou nos 18 casos. O teste de desfechos prepara estados e controla sucessos para cobrir as ramificações.
- `npm.cmd run browser` passou no Chrome e com `$env:BROWSER='msedge'` no Edge, em perfis temporários. O Edge precisou rodar fora da sandbox local porque o processo encerrava ao iniciar. Os testes usam servidor efêmero em loopback e `artifacts/browser.sqlite`.
- Capturas locais em `artifacts/` incluem `home.png`, `lobby.png`, `game.png`, `compact.png`, `top.png`, `mobile.png`, `actions.png`, `codex.png`, `monsters.png`, `encounter.png`, `myth.png` e `ritual.png`.

## Retomada

Leia [ROADMAP.md](ROADMAP.md) e [RELATORIO-FUNCIONALIDADES.md](RELATORIO-FUNCIONALIDADES.md). Priorize decisões de empates e alocação de dano em aliados. Rode os testes de motor e de navegador após mudanças. Preserve `private/`, os bancos, os arquivos originais e as capturas fora do Git. Para instalar em outro ambiente, consulte [INVENTARIO-RECURSOS.md](INVENTARIO-RECURSOS.md) e as variáveis `AH_SAVE`, `AH_TTS` e `AH_ACERVO`.
