# Caminho para o desktop com Tauri 2

**Estado atual.** O Web é a aplicação executável. O projeto ainda não inclui Tauri, binário Rust ou instalador. As mudanças já disponíveis permitem testar o motor, a sessão e a persistência sem abrir uma porta de rede.

## Decisão para o primeiro protótipo

Reutilizar a interface local e o motor Node. A proposta é iniciar o motor como processo auxiliar controlado pelo Rust. Assim é possível conferir se a mesa se comporta da mesma forma antes de decidir quais rotinas vale portar. Tauri documenta o empacotamento de binários externos como [sidecars](https://v2.tauri.app/develop/sidecar/).

| Parte | Já existe | Trabalho do protótipo |
| --- | --- | --- |
| Tela | HTML, CSS, Three.js, GLB e áudio | Carregar a interface empacotada na WebView e verificar controles, memória e desempenho. |
| Comunicação | `client/platform.js` e protocolo JSON v1 | Criar um canal local que ofereça os mesmos callbacks e delegue os pedidos ao Rust. Manter WebSocket para mesas remotas. |
| Sessão | `openSession(db, send, readPicture)` | Criar uma sessão por conexão no processo auxiliar. Serializar mensagens e encerrar a sessão na saída da janela. |
| Acervo | Lista explícita em `server/main.js`, referências em `server/paths.js` | Empacotar os recursos locais autorizados preservando a estrutura relativa. Servir imagens privadas apenas após autorização do motor. |
| Persistência | SQLite, variável `ARKHAM_DB`, schema 2 e migração | Definir um caminho absoluto gravável por usuário. Garantir uma única instância responsável pelas gravações de cada sala. |
| Reprodução | `server/replay.js` e testes de contrato | Comparar os resultados de comandos com as mesmas entradas e os mesmos sorteios. |

## Sequência proposta

1. **Preparar o pacote de teste.** Usar uma cópia de trabalho e um banco separado. Inventariar dependências do Node e verificar suporte a `node:sqlite` no executável escolhido. Incluir os módulos locais do cérebro v11 que ainda não estão versionados neste checkout. Conferir os JSONs, faces privadas, fontes e arquivos Three.js usados pelos imports. Uma cópia somente dos arquivos rastreados pelo Git ainda é insuficiente para rodar o jogo completo.
2. **Separar instalação e dados.** Manter a árvore de recursos em modo de leitura. Criar a pasta de dados da aplicação antes de abrir o SQLite. Testar o lançamento por um atalho com pasta de trabalho diferente. Para importar salas, encerrar primeiro o servidor Web, copiar o banco sem sobrescrever o original e conferir o schema. A chave de retomada está no perfil do navegador. Copiar só o banco não transfere o acesso ao assento. Projetar uma transferência local explícita com a autorização do jogador.
3. **Implementar o canal local.** Usar os [comandos Rust do Tauri](https://v2.tauri.app/develop/calling-rust/) para abrir, enviar e fechar sessões. Proposta para o processo auxiliar — uma mensagem JSON por linha em stdin/stdout, com identificador interno da conexão e logs em stderr. Preservar a ordem das mensagens e processar um comando de cada vez por sala. Separar o ID da conexão do índice de assento. Não aceitar do frontend nomes de executáveis ou caminhos arbitrários.
4. **Restringir permissões.** Aplicar [capabilities por janela](https://v2.tauri.app/security/capabilities/). A interface de jogo precisa de acesso aos comandos de sessão e aos recursos aprovados. Não conceder acesso geral ao shell, SQLite ou diretório de cartas. Testar que uma página remota não possa chamar operações de desktop. A partida local deve iniciar sem abrir uma porta. Hospedagem por rede será optativa.
5. **Adaptar o comportamento nativo.** Tratar preferências, salas lembradas, convite, clipboard, tela cheia, abertura dos PDFs e retorno ao menu. O Web usa a mesma origem para arquivos e canal de rede. Para entrar em um servidor remoto será preciso selecionar um endereço autorizado e conferir a origem aceita pelo servidor. Evitar liberar todas as origens.
6. **Validar e medir.** Comparar com a versão Web usando as mesmas salas de teste. Medir tempo até o primeiro quadro, memória com seis participantes, latência de uma jogada e tamanho do pacote. Decidir sobre migração de rotinas para Rust só depois de medir.

## Critérios de aceite do desktop

- [ ] Abrir offline em uma máquina sem Node instalado, a partir de caminho com espaços e acentos.
- [ ] Criar uma sala de Azathoth, retomar uma escolha privada após fechar a janela e desfazer uma jogada sensível.
- [ ] Verificar controles de câmera, miniatura da Agnes, animações reduzidas, som e carregamento do compêndio.
- [ ] Reproduzir os testes de [CORE_API.md](CORE_API.md) pelo canal local, inclusive erro de versão, decisões simultâneas e sigilo do verso.
- [ ] Abrir uma cópia de save antigo e recusar um save mais novo sem alterar o original.
- [ ] Confirmar que o processo auxiliar encerra junto com a aplicação e que um encerramento inesperado não repete o último comando.
- [ ] Executar os testes Web completos antes e depois da integração. Revalidar o multiplayer entre Web e Desktop quando essa modalidade existir.

As caixas acima ficam abertas até serem verificadas no aplicativo nativo. O acervo e os saves permanecem privados.
