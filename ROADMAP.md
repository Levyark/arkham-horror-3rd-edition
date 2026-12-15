# ROADMAP

## Marco 1 — Fundação · concluído
- [x] Análise hierárquica do save: 3.766 instâncias/objetos, decks aninhados, Lua e mapa.
- [x] Seleção do cenário com cartas, imagem, inicialização Lua e referência oficial suficientes.
- [x] Importador idempotente sem executar Lua ou fazer requisição às URLs do save; preserva GUID na chave da instância.
- [x] Dados locais e rastreio SHA-256, referências aos manuais e caminhos privados para conteúdo autoral/licenciado.

## Marco 2 — Mesa jogável · concluído, visual em refinamento
- [x] Três vias locais de câmera, zoom, mapa modular Three.js/OBJ, peças e fichas selecionáveis.
- [x] Peões ilustrados com pedestal 3D, ficha individual, zoom de cartas e pilhas.
- [x] Encaixe em localidades, arrasto de investigadores e ajuste de marcadores pelo painel.
- [x] Interface inicial, lobby e painéis de partida, com alternativa de baixo custo gráfico.
- [x] Arrasto por coordenadas projetadas com mouse e toque emulado. Conferência das capturas do tabuleiro, da vitrine e das faces #2 e #3.
- [ ] Comparação lado a lado com uma partida real no TTS em outras proporções de tela.

## Marco 3 — Multiplayer · concluído no protótipo local
- [x] Até seis lugares, sala privada, seleção de nome/investigador, chat, online e cópia do convite.
- [x] Autoridade no processo servidor, diferenças de estado e reconexão por token local.
- [x] Persistência SQLite (`node:sqlite`); restauração testada depois do encerramento/reinício do servidor.
- [x] Vista por jogador: estado futuro/ordem de pilha e cartas privadas ficam no servidor. Imagens só são liberadas para dono ou depois de revelar.
- [ ] Política de conexão única por lugar, nova autenticação e convite de curta duração antes da hospedagem pública.

## Marco 4 — Motor · cobertura experimental, com escolhas assistidas
- [x] Preparação normal conforme Lua/manual; recursos e bens por investigador; códice #2/#3.
- [x] Estrutura de fases/rodadas, rolagem segura, dados, fichas e efeitos simples verificados do Mito.
- [x] Alocação de perdição nas cartas de evento e limiar de anomalias do manual.
- [x] Marcadores da carta #4 mantidos escondidos pelo servidor e integração assistida das #6/#7.
- [x] Preparação do futuro / rituais / locais críticos por ação assistida.
- [x] Movimento por rotas, custos, defesa, análise, concentração, trocas de fichas e testes guiados.
- [x] Ativação dos monstros, patrulha, engajamento, combate, evasão, derrota e substituição do investigador.
- [x] Leitor de encontro com dados e descarte, desfechos #5 e #9, entrada e encontro no Futuro, acerto de contas dos cultistas.
- [x] Decisões de ordem, presa, rota, aparição e perdição. Distribuição de perdas, descarte por limite e cura de aliados.
- [x] Preparação de 32 fichas, 99 bens e 76 cartas de itens, aliados, feitiços e especiais. Avisos, prévia com mãos, efeitos temporários e descontos.
- [x] Quatro rumores, elite conforme o grupo inicial, instrumentos de Patrice e Peter e concentração da Bonnie antes da substituição de proficiência.
- [x] Roteiros de evento de Azathoth nos 72 trechos das 24 cartas, com alternativas manuais e resumo privado.
- [x] 120 trechos de encontros comuns, Andarilho, Molly Maxwell e Cobrando Favores.
- [x] Ações visíveis, arrasto pago com aviso, restrições de engajamento e confirmações de exceções.
- [ ] Automatizar textos condicionais de ruas e anomalias, exceções de monstros, talentos de investigador e combinações restantes de cartas.
- [ ] Variantes, modos de dificuldade e expansão gradual dos outros cenários.

## Marco 5 — UX e recursos · base entregue
- [x] Compêndio pesquisável; textos locais; referências de página para Aprenda a Jogar, Guia e FAQ.
- [x] Tema inspirado no caso fornecido, arquivo, área de jogador, vitrine, chat e histórico.
- [x] Carga sob demanda dos PDFs, cartas e faces; qualidade baixa e tela cheia.
- [x] Descarte de eventos visível, indicação de espaço instável, WASD, atalhos, animações de cartas, perdição, pistas, anomalias, explosão de portais e sons opcionais.
- [x] Reversão sincronizada das últimas 12 operações, alerta sobre revelações, cronômetro, histórico de partida, dados animados e painel final.
- [x] Agnes em GLB com respiração local e opção de peão ilustrado.
- [x] Converter o Avatar da Agnes com Unity, exportar os cinco clipes e validá-los no Chrome.
- [ ] Verificar as demais miniaturas do acervo.
- [ ] Remapeamento de teclas e escolha de trajetos equivalentes do investigador.

## Marco 6 — Verificação · base entregue
- [x] 76 testes do motor incluindo reações de cartas, decisões, custos, alocação, privacidade e desfechos.
- [x] Playwright com dois perfis em Chrome e Edge, três resoluções, salvamento, reconexão, privacidade e cartas 4, 6 e 7.
- [x] Capturas para auditoria de layout, OCR do códice e registro visual local.
- [x] Playwright Test com 20 casos, incluindo seis contextos Chrome, compras, reinício da aba e telas de desfecho em estados preparados.
- [ ] Aparelho móvel físico, rede LAN com firewall, queda brusca do processo e desempenho em seis dispositivos independentes.
- [x] Matriz de implementação com fontes, fichas, limitações e testes em [RULES_IMPLEMENTATION.md](RULES_IMPLEMENTATION.md).
- [ ] Jornadas completas de vitória e derrota no navegador.

## Próximos passos prioritários

1. Usar a matriz para ampliar os bens e reações de investigadores e resolver os encontros de rua e anomalia. Atualizar [REGRAS_BOT.md](REGRAS_BOT.md) com os novos casos.
2. Completar as exceções de monstros, poderes dos investigadores, efeitos de pactos e condições.
3. Cobrir jornadas completas de ponta a ponta em navegador, testar aparelho real e dispositivos independentes.
4. Prover exportação e restauração privadas com snapshot consistente e migração versionada.
5. Avaliar LAN em rede controlada antes de considerar hospedagem.
