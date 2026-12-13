# Arkham Horror Experimental

Cliente 3D jogável em modo assistido/manual, criado a partir da cópia local do save **Versão 1.1 v8** e do Acervo do Projeto Arkham. Cenário piloto: **Azathoth se Aproxima**. A mesa é um aplicativo independente. Não usa Tabletop Simulator, Steam, Unity nem serviço de nuvem durante a partida. O servidor mantém o estado e os dados persistidos em SQLite. Até seis jogadores entram por código/link de convite.

> Projeto experimental, privado, não oficial e não comercial. Arkham Horror, seus textos, imagens, nomes e componentes são de seus respectivos titulares. A associação atual com o mod de Levyark e o acervo local não implica licença para redistribuição. Os recursos protegidos estão intencionalmente fora dos commits do motor.

## Iniciar (Windows)

1. Instale Node.js 22.13 ou superior (testado no Node 26.14) e Python 3 com Pillow (`python -m pip install Pillow`), caso necessário.
2. Na primeira configuração, rode `npm install` uma vez no diretório deste projeto.
3. Coloque o save e o acervo local nos diretórios indicados em `tools/importar.py` e execute `python tools/importar.py`. O importador imprime o SHA-256 do save. Para outros caminhos, configure `AH_SAVE`, `AH_ACERVO` e `AH_TTS`.
4. Abra `INICIAR_JOGO.cmd`. Ele inicia o servidor local e abre `http://127.0.0.1:4173`. O processo fica numa janela minimizada. Feche essa janela para parar.
5. Em cada navegador, um jogador escolhe **Criar partida privada** ou usa **Entrar em partida** e informa o código da sala. Copie o convite pelo botão do lobby. No lobby, cada jogador seleciona investigador e bem opcional. O criador inicia.

Também é possível usar `npm.cmd start`. A mesa requer os dados privados importados, incluindo as adjacências e os ícones desta versão. Se estiver atualizando uma instalação antiga, rode `python tools/importar.py` uma vez com o servidor parado. O importador preserva o banco de salas. Nesta cópia os arquivos já estão prontos. Não é preciso configurar a MiraiAPI.

## Primeira rodada

1. Use **Escolher ação** no rodapé. O painel mostra os caminhos a partir da Estação Ferroviária. Mover até dois espaços é gratuito. O terceiro e o quarto custam $1 cada. Uma opção inicial é ir à Gazeta de Arkham e usar **Defender** para remover perdição. O arrasto livre continua disponível para posicionar peças sem registrar ação.
2. Em testes guiados, inclua os modificadores dos bens antes de rolar. Se quiser rerrolar, escolha o custo antes de clicar no dado. Clique em **Aplicar resultado**. Para uma exceção prevista em uma carta, escolha **Resolver manualmente** e ajuste a mesa.
3. Encerre os turnos. Em **Monstros**, escolha **Resolver fase dos monstros** para aplicar os ataques à ficha de cada investigador. Se precisar alocar dano a aliados ou escolher a ordem e os destinos, faça a fase à mão e clique em **Já resolvi manualmente**.
4. Em **Encontros**, use **Resolver encontro** e leia o trecho do seu local. O leitor permite rolar os dados sem fechar a carta. Encerre pelo botão da própria carta. Ao obter uma pista de evento, selecione **Recebi a pista**. Um investigador engajado normalmente perde o encontro.
5. No **Mito**, cada jogador retira duas fichas, uma por vez. Resolva o texto adicional da carta antes da retirada seguinte. Se houver um investigador derrotado, abra sua ficha pelo avatar e selecione o sucessor durante esta fase.
6. Na próxima fase de ação, use **Analisar** para passar pistas à ficha do cenário. Acompanhe o objetivo no rodapé e abra **Códice** para confirmar as transições. Os textos e desfechos continuam acessíveis nas cartas ampliadas.

## Controles

- Arraste o fundo para orbitar, use o botão direito para deslocar e a roda para aproximar ou afastar. Câmeras superior e isométrica e botão de centralização estão na mesa.
- Selecione uma peça, escolha um destino pelo nome ou arraste-a para outro espaço. O menu **Peças** cria e retira marcadores. Cartas se revelam, viram, compram, são descartadas, retornam ao baralho e podem ser ampliadas.
- **Ações** oferece movimento, concentração, defesa, análise, combate e troca de recursos. **Dados** usa CSPRNG e a regra comum de sucesso em 5 ou 6. Os rerrolamentos são controles assistidos; verifique custos de concentração, bênçãos/maldições e texto da carta.
- **Encontro** compra em segredo. O leitor inspeciona a carta localmente. Depois use **Revelar**, **Recebi a pista**, **Sem pista · reinserir** ou entregue ou descarte conforme o texto. O conteúdo da mão só é enviado ao proprietário.
- **Mito** retira fichas pelo servidor. O anfitrião pode alternar entre automação parcial e manual, avançar fases, corrigir fichas, turno e vitória/derrota. Consulte **Códice** e o Compêndio, que contém texto indexado e acesso às páginas dos manuais.
- `D`: dados; `B`: baralhos; `M`: Mito; `C`: Compêndio; `Esc`: fechar painel.

## Validação de 13/12/2026

- `npm.cmd test` executa 18 testes locais. Inclui o mapeamento das imagens do códice, regras das ações, privacidade e os três desfechos do cenário.
- `npm.cmd run browser` usa dois perfis temporários do Chrome. Para testar o Edge no PowerShell, defina `$env:BROWSER='msedge'` na sessão antes de rodar o comando. Ambos passaram em 1440 × 900, 1280 × 720 e na simulação de toque em 390 × 844.
- Os testes usam banco separado e guardam capturas em `artifacts/`. Os PDFs são acessíveis pelo Compêndio em `/art/` a quem tiver acesso ao servidor. As imagens de cartas da mão são servidas pelo WebSocket após verificação do jogador.

## Documentos

- [HANDOFF.md](HANDOFF.md) trabalho concluído e próximo ponto seguro de continuidade.
- [ROADMAP.md](ROADMAP.md) etapas, progresso e ordem recomendada de evolução.
- [INVENTARIO-RECURSOS.md](INVENTARIO-RECURSOS.md) fontes, quantitativos, cópias locais e limites de distribuição.
- [DECISOES-ARQUITETURA.md](DECISOES-ARQUITETURA.md) fronteiras do sistema, protocolo e armazenamento.
- [RELATORIO-FUNCIONALIDADES.md](RELATORIO-FUNCIONALIDADES.md) capacidades verificadas e automação disponível.
- [LIMITACOES.md](LIMITACOES.md) regras ainda assistidas, permissões e hospedagem.

Não abra o serviço na Internet nem redirecione o roteador sem antes adicionar TLS, autenticação adequada, cópia de segurança e avaliação de direitos das imagens. A configuração inicial escuta apenas em `127.0.0.1`. Os dados de sessão de reconexão ficam no armazenamento local do navegador. O banco fica em `private/rooms.sqlite` e backups exigem parar o servidor ou obter um snapshot SQLite consistente.
