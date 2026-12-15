# DECISOES-ARQUITETURA

## Decisões e limites

- **Aplicação local:** Node.js 26 nesta sessão, ES modules nativos e SQLite `node:sqlite`; use Node 22.13+ com SQLite nativo sem flag. Sem framework UI/transpilação para reduzir dependências e tornar a distribuição local auditável.
- **Renderização:** Three.js 0.187 com OBJLoader e OrbitControls. Malhas OBJ texturizadas usam transformações/posições e orientação extraídas do `setup_map` da fonte Lua; sprites baseados em retratos resolvem o suporte 3D de investigador. O modelo de Agnes é carregado por GLTFLoader com AnimationMixer. A conversão do AssetBundle ocorre offline. O navegador conserva o peão quando o GLB não está disponível.
- **Multiplayer:** `ws` sobre WebSocket. `server/engine.js` é autoritativo e aplica cada mutação como cópia transacional de estado; `server/main.js` envia somente campos alterados. Cliente jamais manda estado completo. Código hexadecimal privado de 10 caracteres para convite; token aleatório de reconexão guardado localmente e hash SHA-256 no SQLite.
- **Privacidade:** mãos permanecem no estado de sessão do servidor e são filtradas pela vista autorizada. Busca de imagem valida o ID da carta e o dono antes de serializar o webp por WebSocket. Pilhas, ordem das cartas, saco do Mito e alocação de cor oculta não são serializados à vista do cliente. Rota estática não mapeia `private/cards` nem `game.json`.
- **Dados de origem:** `tools/importar.py` explora `ObjectStates`, bolsas/baralhos e estados aninhados; nunca avalia `LuaScript`. Extrai relações `viz_ui` com expressões regex limitadas para transformar `viz_c_NNNN` em metadados estruturados; valida os locais. IDs da instância são mantidos no identificador `deck-index-GUID`, visto que há GUIDs repetidos em objetos empacotados. A folha 5909 foi comparada à imagem servida pelo aplicativo. O índice 1 tem o número 2 e o índice 2 tem o número 3. As adjacências vêm dos 12 encaixes, da orientação dos setores e dos contatos entre ruas e locais.
- **Armazenamento:** `private/rooms.sqlite` com estado serializado da partida e token hash. Cada comando válido aciona `INSERT OR REPLACE`. Mensagens e histórico limitados. JSON de acervo e imagens mantêm-se fora do controle de versão.
- **Publicação:** binds inicial em loopback; TLS, WSS, auth de hospedagem e exposição à Internet não foram implementados.

## Fronteiras

| Parte | Arquivos | Responsabilidade |
|---|---|---|
| Domínio/fluxo | `server/engine.js`, `server/actions.js`, `server/monsters.js`, `server/scenario.js` | Regras confirmadas, estados, limites, vista privada e casos assistidos |
| Cartas e decisões | `server/abilities.js`, `resources.js`, `decisions.js`, `partners.js`, `effects.js`, `encounters.js`, `rumors.js` | Uso, limiares, mãos, reações cooperativas e programas de encontro serializáveis |
| Persistência | `server/store.js`, `server/history.js` | Sessões, token hash, leitura e restauração SQLite |
| Multiplayer/HTTP | `server/main.js` | Wire, estáticos allowlist, patch, validação de origem e privacidade |
| UI/render | `client/*.js`, `styles.css` | Eventos do usuário, composição Three.js e formato acessível |
| Dados base | `private/catalog.json`, `private/game.json`, `private/rules.json` | Manifesto do importador, relações de cartas e manuais |
| Importação | `tools/importar.py` | Extração determinística só de arquivos locais e geração do manifesto |
| Verificação | `tests/*.test.js`, `tests/browser.js`, `tests/experience.spec.js` | Motor, SQLite isolado e Playwright com até seis perfis |

## Protocolo

Cliente conecta a `/mesa`; primeira mensagem `create`, `join` ou `resume`. Recebe `welcome {code,seat,token}` e então patches JSON. Comandos (stat, move, roll, draw, card, chapter, chat) são uma ação curta com referências, não uma cena inteira. `image` responde só uma face individual depois da autorização. A origem exigida deve coincidir com Host. Contagem de 100 mensagens/s, limite de 12 KB e heartbeat a cada 25 s.

## Turnos, mapa e compatibilidade

- O comando `move` ajusta peças. Reposicionar um investigador no modo assistido pede confirmação. O movimento em `guided` verifica o trajeto com busca em largura no grafo de 22 espaços, o custo, a barreira e o engajamento. A lista `moves` é calculada por jogador.
- Testes de ação usam `guided`, `reroll` e `resolve`. O servidor conserva a rolagem e o alvo enquanto aguarda a aplicação dos sucessos. Uma segunda rolagem não pode sobrescrever esse teste. O anfitrião pode encerrar a pendência por resolução manual.
- O estado de engajamento e exaustão é independente da face visível de um monstro. `monsters` percorre ativação, ataque e preparação uma vez por rodada. Os perfis das dez cartas distintas são vinculados ao CardID original. `monsterState` permite ajustes.
- A vista 3D usa as mesmas cartas públicas autorizadas pela mesa para renderizar o cenário, a vitrine e o códice. Os marcadores ocultos compartilham a mesma textura.
- Salas novas usam `schema: 2`. A migração das salas sem versão supõe a última importação documentada pelo agente anterior, com os dois IDs físicos trocados. A migração ajusta as referências na mesa e nas pilhas, conserva os lados e só é persistida na próxima gravação. O banco de jogo não foi usado nos testes.

## Atualização de 14/12/2026

- A prévia do teste valida o comando em uma cópia do estado sem histórico. A confirmação exige a revisão atual. A animação representa o resultado que o servidor sorteou.
- A fila registra escolhas, assento, custos e efeitos. `story` contém os próximos passos do encontro em dados serializáveis. A vista de outro jogador recebe apenas o assento. A compra valida a seleção inteira contra a mesma vitrine e só depois repõe os espaços. O recibo do último evento é individual.
- Cada comando aceito pode guardar um estado anterior. O anfitrião informa a revisão e a operação ao desfazer. Reações restauradas recebem novo identificador. A restauração mantém o chat e o relógio. A história fica limitada a doze entradas, sem recursão.
- As versões instaladas foram Node.js 26.14, Three.js 0.187.0, ws 8.23.2 e Playwright 1.66.0. As consultas ao Context7 foram complementadas com as referências de [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html), [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) e [contextos independentes do Playwright](https://playwright.dev/docs/browser-contexts). A referência mais próxima para ws foi 8.23.0. A versão local foi exercitada nos testes de sala e reconexão.
- A pesquisa no GitHub incluiu [boardgame.io](https://github.com/boardgameio/boardgame.io), [dice-box](https://github.com/3d-dice/dice-box), [deck-of-cards](https://github.com/deck-of-cards/deck-of-cards) e a [discussão técnica do Three.js](https://github.com/mrdoob/three.js/issues/27241). Os três projetos consultados usam licença MIT para o código. A implementação é local, sem incorporar trechos ou imagens desses projetos. As imagens de terceiros têm direitos próprios.
- O Blender Bridge foi usado para conferir o GLB. [MINIATURAS.md](MINIATURAS.md) descreve a conversão reproduzível. Playwright MCP foi usado para inspecionar o modelo no navegador. As suítes do projeto usam bancos separados e guardam as capturas fora do versionamento.

## Questões futuras

- Manter o banco de salas protegido. Os segredos necessários para restaurar a sessão ficam no JSON local. Testar migrações com amostras de versões mais antigas antes de alterar novamente o esquema.
- Evitar que evento `create` volte a nomear posições se autenticação externa entrar. Usar convite com nonce/TTL e tokens revogáveis por seat.
- Persistir recursos da partida fora do `private/`, para que engine comercializável fique desacoplada dos materiais autorais.
- DB com purge, snapshots consistentes, quotas, rate limiting por IP e backup operacional para servidor de rede.
## Atualização de 15/12/2026

O servidor calcula o alcance por jogador e valida a revisão ao confirmar uma cobrança ou exceção. A propriedade das cartas, o assento e a decisão pendente são verificados em todos os casos. A exceção vale por um comando e entra no histórico. O cliente destaca os destinos do efeito em andamento antes de mostrar movimentos comuns.

As descrições de eventos e encontros comuns ficam em `server/sections.js`. A execução de `server/encounters.js` trabalha sobre uma cópia do trecho e a sala guarda custos, testes, notas e a posição da decisão. `server/funds.js` separa saldo gastável de saldo pessoal. O [caderno de regras](REGRAS_BOT.md) documenta o estado observável para uso futuro.
