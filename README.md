# Arkham Horror 3ª Edição · Mesa Web 3D (Experimental)

**Para agentes e colaboradores:** siga o [procedimento de continuidade](CONTINUIDADE.md) e consulte as últimas entradas de [PROGRESS.md](PROGRESS.md).

Mesa 3D independente para navegador (JavaScript, HTML, CSS, Three.js, Node.js, WebSocket e SQLite) baseada no mod brasileiro **Arkham Horror 3ª Edição** de Levyark e no Acervo do Projeto Arkham. **Não** requer Tabletop Simulator, Steam, Unity nem servidor em nuvem para jogar.

- **13 cenários** do Jogo Base e expansões (*Calada da Noite*, *Sob Ondas Tenebrosas* e *Segredos da Ordem*), com fichas de cenário frente/verso exibidas na seleção e ampliáveis.
- **32+ investigadores** (incluindo variantes *Recursive Echoes*), preparação interativa, bens iniciais e suporte a múltiplos investigadores na mesma aba.
- **Automação assistida e modo manual**, prévia de testes com limite de mãos, fluxos assistidos de tabuleiro/encontros/monstros/Códice e desfazer sincronizado (até 12 ações).
- **Estatísticas completas da partida** e **cronômetro pausável**, além de efeitos visuais 3D, áudio local e suporte a celular.
- **Sistema de Artes Próprias (BYOA):** suba suas próprias imagens via `.zip`, pasta ou troca individual direto na interface, **sem reiniciar o servidor**.
- **Modo Nativo para Jogar com Amigos:** túnel público Cloudflare em 1 clique, Rede Local / VPN (Radmin, Tailscale, ZeroTier), **QR Code** offline e **links de reconexão de uso único** para quando o link ou navegador mudar.

> **Aviso legal:** Projeto experimental, privado, não oficial e não comercial. *Arkham Horror*, seus nomes, textos e artes pertencem à Fantasy Flight Games / seus respectivos titulares. **Este repositório contém apenas o código do jogo** — nenhuma imagem protegida, manual PDF, miniatura 3D ou banco de partidas é publicado no GitHub.

---

## Início rápido em 3 passos

### 1. Pré-requisitos e download

- Instale o **Node.js 22.13 ou superior** (testado no Node 26).
- *(Opcional)* Instale **Python 3 + Pillow** apenas se quiser empacotar artes locais com `tools/empacotar_artes.py`.
- Baixe ou clone este repositório.

### 2. Abra o jogo

- **Windows:** dê dois cliques em [INICIAR_JOGO.cmd](INICIAR_JOGO.cmd). Na primeira execução ele instala as dependências (`npm install`) automaticamente, inicia o servidor local e abre `http://127.0.0.1:4173`.
- **Outros sistemas (ou terminal):**
  ```bash
  npm install
  npm start
  ```
  Depois acesse `http://127.0.0.1:4173`.

### 3. Suba suas próprias artes

Como o GitHub armazena apenas o código do jogo:
1. Na tela inicial, clique em **📦 Gerenciar Artes**.
2. Arraste seu arquivo `.zip` de artes, selecione uma pasta pronta ou troque imagens individualmente.
3. Pronto! As imagens carregam na hora, sem reiniciar o servidor. *(Se você ainda não subir artes, o tabuleiro usa um visual 3D procedural com rótulos para continuar navegável.)*

Veja o passo a passo completo, formatos aceitos e como empacotar artes otimizadas em **[GUIA_ARTES_E_MULTIPLAYER.md](GUIA_ARTES_E_MULTIPLAYER.md)**.

---

## Jogar em grupo com amigos (Modo Nativo)

Clique em **🌐 Jogar com Amigos** na tela inicial, no Lobby ou no menu da Sala:

- **Internet (1 clique):** inicia um túnel rápido da Cloudflare (`https://...trycloudflare.com`) direto pelo jogo — se `cloudflared` não estiver instalado, o próprio painel baixa automaticamente em `private/bin/` (ou mostra o comando `winget`/`brew`). Gera **QR Code** na tela e atualiza automaticamente o botão **Copiar convite**.
- **Rede Local / VPN:** liga/desliga o acesso pelo Wi-Fi, cabo, Radmin VPN, Tailscale ou ZeroTier com links e QR Code.
- **Reconectar Amigos:** se um amigo fechar a aba, trocar de dispositivo ou o link do túnel mudar, gere um **link de reconexão de uso único** (`#rejoin=<SALA>:<CHAVE>`, expira em 15 min) — sem abrir Console nem F12.
- **Salas salvas neste PC:** o anfitrião local lista e reabre qualquer partida salva em `private/rooms.sqlite` direto em **Continuar partida**.

> Todas as APIs de gestão de artes e hospedagem (`/api/assets/*` e `/api/host/*`) aceitam chamadas **apenas em `localhost` / `127.0.0.1`**. Amigos conectados via túnel ou LAN jogam normalmente, mas recebem `403` em rotas administrativas.

---

## Controles principais

- **Mapa 3D:** arraste para orbitar, botão direito para deslocar, roda para zoom. **WASD** desloca a câmera, **1** / **2** alternam vista superior e isométrica, **Espaço** centraliza no investigador.
- **Movimento e ações:** arraste sua miniatura (ou toque e escolha destino no celular). **F** abre ações, **E** recursos, **R** dados, **V** dano/horror, **I** descarte de eventos, **P** pausa/retoma o cronômetro e **H** / **?** abre os atalhos.
- **Encontros, Monstros e Mito:** resolução assistida passo a passo com alternativa manual, resumo privado, distribuição de dano/horror e leitura ampliada das cartas.
- **Estatísticas:** abra **Sala → Estatísticas** (ou pelo painel de partida) para ver tempo por fase, testes, histograma de dados, cartas/habilidades usadas, monstros derrotados, prêmios e resumo copiável.

---

## Validação e testes

```bash
npm.cmd test             # Testes unitários e de integração do motor, privacidade, BYOA e multiplayer
npm.cmd run e2e          # Suíte Playwright Test (Chrome)
npm.cmd run browser      # Regressão completa ponta a ponta
```

Os testes usam sempre bancos SQLite isolados em `artifacts/` e nunca alteram `private/rooms.sqlite`.

---

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [GUIA_ARTES_E_MULTIPLAYER.md](GUIA_ARTES_E_MULTIPLAYER.md) | Como subir artes próprias (`.zip`, pasta, individual), empacotar e jogar em grupo |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arquitetura do servidor, cliente, motor e módulos |
| [CORE_API.md](CORE_API.md) | Contrato de mensagens e protocolo da sessão |
| [ROADMAP.md](ROADMAP.md) | Marcos entregues e próximos passos |
| [RELATORIO-FUNCIONALIDADES.md](RELATORIO-FUNCIONALIDADES.md) | Cobertura funcional verificada |
| [LIMITACOES.md](LIMITACOES.md) | Limites conhecidos e cuidados de uso |
| [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md) | Matriz de regras e investigadores |
| [REGRAS_BOT.md](REGRAS_BOT.md) | Regras de mesa, interpretações e caderno do investigador |
| [BIBLIOTECA.md](BIBLIOTECA.md) | Índice offline de cartas, revisões e consulta Lua |
| [MINIATURAS.md](MINIATURAS.md) | Conversão local e animações GLB |
| [TAURI_MIGRATION.md](TAURI_MIGRATION.md) | Plano futuro para cliente desktop Tauri 2 |
| [PROGRESS.md](PROGRESS.md) | Histórico detalhado de etapas e validações |

---

## Créditos

- **Arkham Horror Third Edition** — Fantasy Flight Games / Galápagos / Nikki Valens.
- **Mod brasileiro e motor Web** — Levyark (baseado no mod original TTS de *miskatonic_harmonic*, com recursos de *Shottas*, *†Deicide†* e *MilkIsRacist*).
- **Tecnologias:** Three.js, `ws`, Node.js (`node:sqlite`, `node:zlib`), Playwright (testes).
