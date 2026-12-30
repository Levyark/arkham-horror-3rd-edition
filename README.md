# Arkham Horror Experimental

**Para agentes e colaboradores** — [Procedimento de retomada e registro](CONTINUIDADE.md).

Consulte a [arquitetura atual](ARCHITECTURE.md), o [contrato da mesa](CORE_API.md) e o [plano de migração para Tauri](TAURI_MIGRATION.md). A aplicação disponível continua sendo a Web.

Cliente 3D jogável em modo assistido/manual, criado a partir da cópia local do save **Versão 1.1 v8** e do Acervo do Projeto Arkham. O cenário piloto é **Azathoth se Aproxima**. O cliente usa JavaScript, Three.js e WebGL. O servidor usa Node.js e WebSocket. A mesa é um aplicativo independente. Não usa Tabletop Simulator, Steam, Unity nem serviço de nuvem durante a partida. O servidor mantém o estado e os dados persistidos em SQLite. Até seis jogadores entram por código/link de convite.

> Projeto experimental, privado, não oficial e não comercial. Arkham Horror, seus textos, imagens, nomes e componentes são de seus respectivos titulares. A associação atual com o mod de Levyark e o acervo local não implica licença para redistribuição. Os recursos protegidos estão intencionalmente fora dos commits do motor.

## Jogar nesta máquina

Abra [INICIAR_JOGO.cmd](INICIAR_JOGO.cmd). A importação e a conversão de Agnes já foram feitas. Se uma versão anterior estiver rodando, encerre aquele servidor e reabra o iniciador. Para retomar uma sala use o mesmo perfil de navegador e endereço.

## Primeira instalação em outra máquina Windows

1. Instale Node.js 22.13 ou superior (testado no Node 26.14) e Python 3 com Pillow (`python -m pip install Pillow`), caso necessário.
2. Na primeira configuração, rode `npm install` uma vez no diretório deste projeto.
3. Coloque o save e o acervo local nos diretórios indicados em `tools/importar.py` e execute `python tools/importar.py`. O importador imprime o SHA-256 do save. Para outros caminhos, configure `AH_SAVE`, `AH_ACERVO` e `AH_TTS`.
4. Abra `INICIAR_JOGO.cmd`. Ele inicia o servidor local e abre `http://127.0.0.1:4173`. O processo fica numa janela minimizada. Feche essa janela para parar.
5. Em cada navegador, um jogador escolhe **Criar partida** ou usa **Entrar em partida** e informa o código da sala. Copie o convite pelo botão do lobby. No lobby, escolha entre 32 fichas, com 28 identidades e quatro variantes Recursive Echoes. Escolha os bens da preparação. Uma identidade só pode estar em jogo uma vez. O criador inicia.

Também é possível usar `npm.cmd start`. A mesa requer os dados privados importados, incluindo as adjacências e os ícones desta versão. Se estiver atualizando uma instalação antiga, rode `python tools/importar.py` uma vez com o servidor parado. O importador preserva o banco de salas. Nesta cópia os arquivos já estão prontos. Não é preciso configurar a MiraiAPI.

## Primeira rodada

1. Use **F** para ver todas as ações e o motivo de cada restrição. Arraste o investigador no mapa. Dois espaços são grátis e até dois adicionais custam $1 cada. Gabriel e a Motocicleta concedem três gratuitos e, pela regra escolhida para esta mesa, até dois pagos. Confira o custo antes de confirmar. Uma abertura possível é ir da Estação Ferroviária à Gazeta de Arkham e usar **Defender**.
2. Abra **Recursos** para consultar as cartas disponíveis. Na prévia do teste, veja os bônus automáticos, escolha os opcionais e confira o limite de mãos. Os dados só são lançados após a confirmação. Preencha o modificador somente com efeitos adicionais. Para a Cigarreira da Sorte, selecione um dado e clique em **+1 ao dado**. Confira os sucessos antes de **Aplicar resultado**.
3. Em **Monstros**, escolha **Resolver fase dos monstros**. O líder ou anfitrião confirma a ordem e os empates. Cada jogador distribui as perdas entre os próprios recursos e a ficha. O que ficar sem alocação vai para o investigador. O jogo aguarda as respostas antes de resolver o próximo ataque.
4. Em **Encontros**, use **Resolver encontro** e leia o trecho do seu local. O leitor oferece **Resolver o encontro** nas 40 cartas comuns das cinco vizinhanças e **Resolver o evento** nas 24 cartas de evento. O servidor conduz as escolhas, custos, testes e o destino da carta. **Continuar manualmente** mantém o que já foi pago ou recebido. O leitor também guia os 24 trechos de rua e os 36 de Fissura Temporal de acordo com o tipo de rua ou a quantidade de perdição no espaço. Um investigador engajado normalmente perde o encontro.
5. No **Mito**, cada jogador retira duas fichas, uma por vez. Ao retirar uma manchete, confira a carta e use **Resolver manchete**. A mesa mostra os resultados possíveis antes dos testes. Decisões sobre bens e alocação ficam com o investigador afetado. A manchete comum é descartada ao terminar. Um rumor permanece no códice até ser resolvido ou substituído. Ao retirar um Acerto de Contas, o líder escolhe a ordem dos efeitos. Se tiver Manter a Escuridão Afastada, você pode deixar passar um efeito e guardar o feitiço para outro. Nos Pactos, confirme os dados antes de revelar a dívida e siga as escolhas da carta ou resolva manualmente. A compra livre pelo menu de baralhos serve para ajustes manuais. Se houver um investigador derrotado, abra sua ficha pelo avatar e selecione o sucessor durante esta fase.
6. Na próxima fase de ação, use **Analisar** para passar pistas à ficha do cenário. Acompanhe o objetivo no rodapé e abra **Códice** para confirmar as transições. Os textos e desfechos continuam acessíveis nas cartas ampliadas.

## Controles

- Arraste o fundo para orbitar, use o botão direito para deslocar e a roda para aproximar ou afastar. Câmeras superior e isométrica e botão de centralização estão na mesa.
- Movimente seu investigador arrastando a miniatura. O mapa mostra destinos gratuitos em verde e pagos em dourado. Em efeitos como Viagem Astral, arraste para um destino iluminado ou abra **Decisão pendente**. Marcadores e monstros também têm um seletor de posição.
- Se o jogo detectar uma restrição, leia o motivo e use **Cancelar** ou **Executar mesmo assim**. A exceção fica no histórico. As permissões e as decisões em andamento continuam protegidas. Use **Alt + arrastar** para corrigir a posição sem gastar uma ação ou dinheiro.
- O menu **Peças** cria e retira marcadores. Cartas se revelam, viram, compram, são descartadas, retornam ao baralho e podem ser ampliadas.
- **Ações** oferece movimento, concentração, defesa, análise, combate e troca de recursos. **Dados** usa CSPRNG e a regra comum de sucesso em 5 ou 6. O estado Abençoado ou Amaldiçoado muda o limiar para 4 ou 6. Confira os custos de rerrolagens manuais e conclua o teste.
- **Encontro** compra em segredo. Na resolução manual use **Revelar**, **Recebi a pista**, **Sem pista · reinserir** ou entregue ou descarte conforme o texto. O conteúdo da mão só é enviado ao proprietário.
- **Mito** retira fichas pelo servidor. O anfitrião pode alternar entre automação parcial e manual, avançar fases, corrigir fichas, turno e vitória/derrota. Consulte **Códice** e o Compêndio, que contém texto indexado e acesso às páginas dos manuais.
- **WASD** desloca a câmera na direção da vista. **1** e **2** alternam entre superior e isométrica. **Espaço** centraliza o seu investigador. **H** ou **?** abre a aba **Atalhos**. Use **R** para dados, **F** para ações, **E** para recursos, **V** para dano e horror e **I** para o descarte de eventos. O teclado respeita campos de texto e janelas abertas.
- A carta pública ao lado do códice é a última do descarte de eventos. Clique nela ou no painel **Espaço instável** para ler e centralizar o espaço assinalado no mapa. Sem descarte, o local é a Estação Ferroviária.
- Use **Dano e horror** para perdas simultâneas. Nos feitiços, escolha se quer pagar parte do custo com espólios. Os aliados e itens que atingem o limite de dano ou horror são descartados. A janela de decisão pode ser reaberta pelo aviso na mesa.
- Com Charlie e Bonnie Walsh, selecione a concentração antes de lançar. A prévia permite combinar a concentração com **Voz da Autoridade**. Voltar sem lançar preserva os usos da rodada. Com Patrice ou Peter, use **Coletar $1** em uma vizinhança. O jogo oferece os efeitos do instrumento e aguarda cada participante.
- Com Molly Maxwell, escolha se descarta um item ou feitiço e, em caso afirmativo, qual dos dois feitiços revelados deseja guardar. Cobrando Favores testa Influência ao iniciar o turno e o dinheiro da carta é gasto primeiro. Ao resolver um encontro com Andarilho, selecione o local adjacente. O peão permanece na origem e o teste já inclui a penalidade.
- Clique na **rodada** para ver tempo de jogo, jogadores, ações, registro e o resumo privado do seu último encontro. O anfitrião pode desfazer até 12 comandos. Todos recebem o novo estado. Informações reveladas já podem ter sido vistas.
- Selecione Agnes e clique em **Miniatura** para aproximar a câmera e testar os cinco clipes do mod em qualidade alta. **Sala → Configurações** permite usar o modelo local ou o peão ilustrado, escolher a qualidade e ajustar áudio, velocidade e movimento. O áudio é sintetizado localmente depois de uma interação. O jogo respeita a preferência do sistema por movimento reduzido.

## Validação local

- `npm.cmd test` executa os testes locais. Inclui as imagens do códice, ações, privacidade, desfechos, decisões, custos, efeitos de cartas e alocação.
- `npm.cmd run browser` usa duas sessões para a partida e outra sala isolada para as cartas. Para testar o Edge no PowerShell, defina `$env:BROWSER='msedge'` na sessão antes de rodar o comando. Chrome e Edge passaram em 1440 × 900, 1280 × 720 e na simulação de toque em 390 × 844.
- `npm.cmd run e2e` executa os cenários do Playwright Test, incluindo miniatura, dados, reações de Patrice e Peter, Bonnie e Voz da Autoridade, desfazer entre perfis, compras, seis contextos simultâneos, reconexão durante uma escolha ou rolagem e os três desfechos a partir de posições preparadas.
- Os testes usam banco separado e guardam capturas em `artifacts/`. Os PDFs são acessíveis pelo Compêndio em `/art/` a quem tiver acesso ao servidor. As imagens de cartas da mão são servidas pelo WebSocket após verificação do jogador.

## Documentos

- [REGRAS_BOT.md](REGRAS_BOT.md) decisões do investigador, estado visível, regras de mesa e hipóteses estratégicas.

- [PROGRESS.md](PROGRESS.md) ponto de retomada, decisões e últimas validações.
- [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md) matriz de regras, fontes, investigadores e lacunas.
- [MINIATURAS.md](MINIATURAS.md) conversão local, conferência e alternativas gráficas.
- [HANDOFF.md](HANDOFF.md) trabalho concluído e próximo ponto seguro de continuidade.
- [ROADMAP.md](ROADMAP.md) etapas, progresso e ordem recomendada de evolução.
- [INVENTARIO-RECURSOS.md](INVENTARIO-RECURSOS.md) fontes, quantitativos, cópias locais e limites de distribuição.
- [DECISOES-ARQUITETURA.md](DECISOES-ARQUITETURA.md) fronteiras do sistema, protocolo e armazenamento.
- [RELATORIO-FUNCIONALIDADES.md](RELATORIO-FUNCIONALIDADES.md) capacidades verificadas e automação disponível.
- [LIMITACOES.md](LIMITACOES.md) regras ainda assistidas, permissões e hospedagem.

Não abra o serviço na Internet nem redirecione o roteador sem antes adicionar TLS, autenticação adequada, cópia de segurança e avaliação de direitos das imagens. A configuração inicial escuta apenas em `127.0.0.1`. Os dados de sessão de reconexão ficam no armazenamento local do navegador. O banco fica em `private/rooms.sqlite` e backups exigem parar o servidor ou obter um snapshot SQLite consistente.
## Consulta privada de cartas e regras

A [biblioteca de estudo](BIBLIOTECA.md) explica como abrir o índice offline, conferir as imagens e transcrições, consultar o SQLite e aproveitar o JSON com os identificadores do Tabletop. A biblioteca inclui spoilers. O servidor da partida não a distribui.
