# ROADMAP

## Marco 1 — Fundação · concluído
- [x] Análise hierárquica do save: 3.766 instâncias/objetos, decks aninhados, Lua e mapa.
- [x] Importador local idempotente (`tools/importar.py`) sem executar Lua nem baixar URLs externas.
- [x] Dados estruturados locais, rastreio SHA-256 e separação rígida entre código e artes protegidas.

## Marco 2 — Mesa Web 3D e 13 Cenários · concluído
- [x] Tabuleiro 3D modular em Three.js/OBJ com fallback procedural quando faltam malhas locais.
- [x] Fichas de cenário frente/verso exibidas na seleção (criar partida e lobby) e ampliáveis.
- [x] 13 cenários do Jogo Base e das 3 expansões (*Calada da Noite*, *Sob Ondas Tenebrosas* e *Segredos da Ordem*).
- [x] Suporte a gestos móveis, nitidez de rótulos no mapa, efeitos 3D/áudio opcionais e miniaturas GLB.
- [ ] Comparação visual lado a lado em outras proporções e dispositivos físicos variados.

## Marco 3 — Multiplayer Nativo e Artes Próprias (BYOA) · concluído
- [x] Até 6 jogadores por sala (e até 5 investigadores por aba), chat, presença e persistência SQLite.
- [x] Sigilo por assento: mão/baralho privados e imagens entregues via WebSocket autenticado.
- [x] **Sistema de Artes Próprias (BYOA):** upload por `.zip` (extrator streaming puro Node com proteção anti-*Zip Slip*), pasta inteira, caminho local ou troca individual por item — com recarga dinâmica sem reiniciar o servidor.
- [x] **Empacotador modular (`tools/empacotar_artes.py`):** gera pacotes deduplicados em WebP (essenciais, manuais PDF e miniaturas 3D eco/completo).
- [x] **Modo Nativo Jogar com Amigos:** túnel Cloudflare 1-clique (com download automático opcional de `cloudflared`), Rede Local / VPN (LAN/Radmin/Tailscale/ZeroTier), QR Code SVG offline e links de reconexão de uso único (`#rejoin=<SALA>:<CHAVE>`, TTL 15 min).
- [x] Lista/reabertura de salas salvas no SQLite para o anfitrião local e backup/importação de acessos do navegador.
- [x] Fronteira de segurança loopback-only (`403` para rotas `/api/assets/*` e `/api/host/*` vindas de túnel ou proxy).

## Marco 4 — Motor, Regras e Fluxos Assistidos · cobertura ampla em refinamento
- [x] Preparação, fases, rolagem CSPRNG, prévia com limite de mãos, reações, rumores, elite e desfechos.
- [x] Encontros de bairro, eventos, ruas, anomalias, manchetes, Pactos Obscuros e fluxos assistidos de monstros/Códice.
- [x] Estatísticas completas da partida (tempo por fase, testes, histograma de dados, cartas/habilidades usadas, monstros derrotados, prêmios e resumo copiável) e cronômetro pausável.
- [x] Auditoria das fichas de base e variantes *Recursive Echoes* (alinhamento de Bob Jenkins e Nathaniel Cho registrado no motor).
- [ ] Ampliar automação de casos extremos em cenários de expansão e reações encadeadas raras.
- [ ] Validação completa de partidas longas em 6 dispositivos físicos independentes.

## Marco 5 — UX, Documentação e Distribuição · em andamento
- [x] Compêndio pesquisável, atalhos de teclado, desfazer sincronizado (12 ações) e guia passo a passo in-app (**Como começar**).
- [x] `README.md` e `GUIA_ARTES_E_MULTIPLAYER.md` atualizados para o fluxo sem artes no GitHub.
- [x] `INICIAR_JOGO.cmd` com instalação automática de dependências na primeira execução.
- [ ] Empacotamento desktop opcional com Tauri 2 ([TAURI_MIGRATION.md](TAURI_MIGRATION.md)).
- [ ] Suporte bilingue completo PT/EN usando as transcrições verificadas em inglês.

## Próximos passos prioritários

1. Concluir validação de longo curso com 6 jogadores reais em dispositivos distintos e empates complexos de monstros/Códice.
2. Avançar na opção de idioma inglês a partir da base bilíngue local em preparação.
3. Avaliar empacotamento desktop offline (Tauri 2) reutilizando o motor Node e o sistema BYOA.
