# Verificação funcional · Arkham Horror Web

| Área | Cobertura verificada |
| --- | --- |
| **13 Cenários** | Jogo Base + *Calada da Noite*, *Sob Ondas Tenebrosas* e *Segredos da Ordem*, com fichas frente/verso visíveis e ampliáveis na criação e no lobby. |
| **Artes Próprias (BYOA)** | Boot resiliente com zero artes (fallback 3D procedural), extrator ZIP em streaming puro Node anti-*Zip Slip*, upload por `.zip`, pasta inteira, caminho local ou troca individual, aliases `tts-<ID>-Face/Back`, resolução extension-agnostic (`.webp`/`.png`/`.jpg`) e atualização dinâmica sem reiniciar o servidor. |
| **Empacotamento modular** | `tools/empacotar_artes.py` deduplica stems sobrepostos, converte PNGs pesados em WebP e gera pacotes separados (Essenciais 2D + 13 cenários, Manuais PDF e Miniaturas 3D eco/completo) fora do Git. |
| **Multiplayer nativo** | Túnel público Cloudflare em 1 clique (com download opcional automático), modo Rede Local / VPN (LAN, Radmin, Tailscale, ZeroTier), QR Code SVG offline, convite dinâmico e links de reconexão de uso único (`#rejoin=<SALA>:<CHAVE>`, TTL 15 min). |
| **Segurança de acesso** | APIs `/api/assets/*` e `/api/host/*` restritas a loopback sem cabeçalhos de proxy/túnel (`403` remoto). Cartas privadas entregues apenas pelo WebSocket autenticado com MIME real. |
| **Sessão e persistência** | Até 6 jogadores (até 5 investigadores por aba), chat, reconexão, desfazer sincronizado (12 ações), lista/reabertura de salas salvas em `private/rooms.sqlite` e backup JSON de acessos do navegador. |
| **Estatísticas e pausa** | Cronômetro pausável (topo, menu e atalho **P**) e painel completo de estatísticas por abas (Resumo, Fases, Testes & Dados, Jogadores, Cartas/Habilidades e Combate) com cópia de resumo. |
| **Fluxos assistidos** | Pilha de retorno entre modais, leitura final dos encontros com saldo de mudanças, destaque de monstros e destinos no tabuleiro e disparo assistido de marcos do Códice. |
| **Mobile e visual** | Controles de toque, nitidez de rótulos no mapa, efeitos 3D e áudio opcionais, miniaturas GLB e verificação em `390×844` e `844×390`. |

As suítes automatizadas usam bancos isolados em `artifacts/` e nunca tocam em `private/rooms.sqlite`. Consulte [PROGRESS.md](PROGRESS.md) para os resultados detalhados de cada rodada e [LIMITACOES.md](LIMITACOES.md) antes de jogar.
