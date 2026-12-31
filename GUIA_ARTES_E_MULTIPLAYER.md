# Guia · Artes Próprias (BYOA) e Modo em Grupo com Amigos

Este guia explica, passo a passo e sem jargão técnico, como carregar suas próprias imagens no **Arkham Horror 3ª Edição · Mesa Web 3D** e como jogar em grupo com amigos direto do seu computador.

---

## 1. Por que as artes não estão no GitHub?

O repositório contém apenas o **código do motor, regras estruturadas e interface**. Por respeito aos direitos autorais da Fantasy Flight Games e dos artistas originais, nenhuma imagem, manual PDF, miniatura 3D ou banco de partidas é distribuído no GitHub.

Você mesmo importa suas próprias artes pelo navegador — e **tudo fica salvo localmente** em `private/art-pack/` (fora do Git).

---

## 2. Como carregar suas artes no Arkham Web

1. Abra o jogo pelo `INICIAR_JOGO.cmd` (ou `npm start`) em `http://127.0.0.1:4173`.
2. Na tela inicial, clique em **📦 Gerenciar Artes**.
   *(Este botão aparece apenas no computador anfitrião, acessado em `127.0.0.1` ou `localhost`. Amigos conectados por link não conseguem alterar nem apagar suas artes.)*
3. Escolha uma das **4 formas** disponíveis:
   - **Arrastar e soltar:** solte um arquivo `.zip`, uma pasta inteira ou imagens soltas diretamente na área tracejada.
   - **Selecionar `.zip`:** ideal para subir um pacote completo de uma vez (com barra de progresso ao vivo).
   - **Selecionar pasta:** abre o seletor de pasta do sistema e envia os arquivos reconhecidos.
   - **Importar direto de uma pasta do PC:** cole o caminho de uma pasta local (ex.: `C:\Jogos\arkham-web-artes`) para copiar localmente sem upload HTTP.
4. Para personalizar ou substituir uma carta/investigador específico, use a busca e clique em **Trocar arte** na linha do item.

> **Sem reiniciar:** assim que o envio termina, o servidor atualiza a versão das artes automaticamente e o navegador recarrega as imagens na hora.

### Estrutura esperada dentro do `.zip` ou pasta

```text
meu-pacote/
├── art/                     # Tabuleiro, locais, retratos, fichas, bens iniciais, ícones, Mito, district.obj, road.obj e GLBs raiz
├── cards/                   # Faces únicas de cartas (.webp, .png ou .jpg)
├── docs/                    # Manuais PDF opcionais do Compêndio
├── models/
│   ├── investigadores/      # Miniaturas 3D GLB opcionais de investigadores
│   └── monstros/            # Miniaturas 3D GLB opcionais de monstros
└── manifest.json            # Metadados opcionais do pacote
```

### Categorias e formatos aceitos

| Categoria | Obrigatória? | Formatos | Observação |
| --- | --- | --- | --- |
| **Tabuleiro & Locais** | Sim (para arte completa) | `.webp`, `.png`, `.jpg`, `.obj` | Se faltar `district.obj`/`road.obj`, o jogo exibe um tabuleiro 3D procedural legível. |
| **Investigadores** | Sim | `.webp`, `.png`, `.jpg` | Retratos, frente/verso das fichas e standees (`*-stand.webp`). |
| **Bens Iniciais** | Sim | `.webp`, `.png`, `.jpg` | Inclui bens das variantes e erratas. |
| **Cartas & 13 Cenários** | Sim | `.webp`, `.png`, `.jpg` | Aceita tanto o nome por stem quanto aliases amigáveis `tts-<CardID>-Face` / `tts-<CardID>-Back`. |
| **Ícones & Mito** | Sim | `.webp`, `.png`, `.jpg` | Fichas de atributo, marcadores e repositório do Mito. |
| **Manuais PDF** | Opcional | `.pdf` | Exibidos pelo Compêndio interno. |
| **Miniaturas 3D** | Opcional | `.glb` | Substituem os peões ilustrados quando presentes. |

> **Dica:** dentro de **Gerenciar Artes**, clique em **Baixar guia (.txt)** ou **Manifesto (.json)** para obter a lista exata de todos os nomes e aliases aceitos pela sua versão.

### Como gerar pacotes modulares otimizados a partir do seu acervo local

Se você já possui as artes importadas em `private/art/`, `private/cards/` e `private/biblioteca/faces/`, execute:

```bash
python -X utf8 tools/empacotar_artes.py
```

O script deduplica as faces sobrepostas, converte PNGs pesados em WebP e gera em `artifacts/pacotes-artes/` (pasta ignorada pelo Git):

1. `arkham-web-artes-essenciais.zip` — Todas as artes 2D + `district.obj`/`road.obj` + faces únicas deduplicadas em WebP.
2. `arkham-web-manuais-pdf.zip` — Manuais PDF opcionais do Compêndio.
3. `arkham-web-miniaturas-3d-eco.zip` — Miniaturas 3D econômicas (`.glb`).
4. `arkham-web-miniaturas-3d-completo.zip` — Miniaturas 3D completas em alta qualidade (`.glb`).

Use `--pasta` se quiser também as pastas descompactadas, ou `--apenas essenciais` para gerar somente o pacote principal.

---

## 3. Como jogar em grupo com amigos (Modo Nativo)

Você **não** precisa mais abrir janelas separadas do PowerShell nem editar código no Console do navegador.

1. Na tela inicial, no **Lobby** ou dentro de **Sala**, clique em **🌐 Jogar com Amigos**.
2. Escolha a opção ideal para o seu grupo:

### Opção A — Internet em 1 clique (sem configurar roteador)

- Na aba **Internet (1 clique)**, clique em **Abrir para amigos (Internet)**.
- Se o utilitário gratuito `cloudflared` ainda não estiver no PC, clique em **Baixar cloudflared automaticamente** (ou instale com `winget install Cloudflare.cloudflared` / `brew install cloudflared`).
- Assim que conectar, o painel mostra o link `https://...trycloudflare.com` e um **QR Code** para quem jogar no celular.
- O botão **Copiar convite** do Lobby passa a usar o link público automaticamente.
- Quando você clicar em **Encerrar túnel** ou fechar o servidor, o acesso externo é fechado imediatamente.

### Opção B — Rede Local / Wi-Fi / VPN (Radmin, Tailscale, ZeroTier)

- Na aba **Rede Local / VPN**, clique em **Abrir na Rede Local**.
- O servidor detecta automaticamente os IPs de Wi-Fi/cabo e de VPNs gamer comuns, exibe os links prontos e gera **QR Code** para cada um.
- Se o Windows perguntar sobre o Firewall, permita acesso apenas em **Redes Privadas**.

### Opção C — Reconectar amigos em 1 clique (sem F12 / Console)

Cada endereço diferente (`trycloudflare.com`, IP local ou outro navegador) mantém seu próprio `localStorage`. Se um amigo fechar a aba, trocar de celular ou o link do túnel mudar:

1. No computador anfitrião, abra **🌐 Jogar com Amigos → Reconectar Amigos**.
2. Clique em **Gerar link de reconexão** ao lado do nome do jogador.
3. Envie o link (`#rejoin=<SALA>:<CHAVE>`) ou mostre o **QR Code** gerado.
4. O link funciona **uma única vez**, expira em **15 minutos** e coloca o amigo de volta exatamente no seu investigador, rodada e mão atuais.

### Retomar salas salvas neste PC

Na tela inicial, em **Continuar partida**, o anfitrião local enxerga a lista **Salas salvas neste PC** (direto do `private/rooms.sqlite`) e pode reabrir qualquer partida com 1 clique, mesmo após limpar os dados do navegador. Qualquer jogador também pode exportar/importar seu backup de acessos em JSON.

---

## 4. Segurança e privacidade

- As rotas de gestão (`/api/assets/*` e `/api/host/*`) respondem **exclusivamente em `localhost` / `127.0.0.1`** e bloqueiam (`HTTP 403`) qualquer requisição vinda por túnel ou proxy (`cf-connecting-ip`, `x-forwarded-for`, `forwarded`, etc.).
- O sigilo de cartas da mão e do baralho continua garantido pelo WebSocket autenticado: nenhum arquivo privado é exposto como diretório público.
- Links de reconexão são de uso único, temporários (15 min) e giram imediatamente o token do assento.

---

## 5. Solução de problemas comuns

- **O link `trycloudflare.com` acabou de subir e não abre ainda:** aguarde alguns segundos para a propagação de DNS do subdomínio recém-criado e atualize a página.
- **Amigo não conecta no modo Rede Local:** confira se ambos estão no mesmo Wi-Fi ou na mesma rede VPN (Radmin/Tailscale) e se o Firewall do Windows permite Node.js em redes privadas.
- **Uma carta mostra apenas o texto/nome em vez da imagem:** verifique em **Gerenciar Artes → Só ausentes** se a face dessa carta está instalada, ou envie o pacote `arkham-web-artes-essenciais.zip`.
- **Backup de partidas:** as salas ficam salvas em `private/rooms.sqlite`. Feche o servidor antes de copiar o arquivo para backup.
