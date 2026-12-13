# ROADMAP

## Marco 1 — Fundação · concluído
- [x] Análise hierárquica do save: 3.766 instâncias/objetos, decks aninhados, Lua e mapa.
- [x] Seleção do cenário com cartas, imagem, inicialização Lua e referência oficial suficientes.
- [x] Importador idempotente sem executar Lua ou fazer requisição às URLs do save; preserva GUID na chave da instância.
- [x] Dados locais e rastreio SHA-256, referências aos manuais e caminhos privados para conteúdo autoral/licenciado.

## Marco 2 — Mesa jogável · concluído, visual em refinamento
- [x] Três vias locais de câmera, zoom, mapa modular Three.js/OBJ, peças e fichas selecionáveis.
- [x] Peões ilustrados com pedestal 3D, ficha individual, zoom de cartas e pilhas.
- [x] Encaixe em localidades, posição pelo painel e arrasto no canvas.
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
- [x] Registro dos 110 recursos de Azathoth, avisos de ativação, testes de feitiços, efeitos de equipamentos, condições de uso e descontos na vitrine.
- [ ] Automatizar textos condicionais de encontros, exceções de monstros, talentos de investigador e combinações restantes de cartas.
- [ ] Variantes, modos de dificuldade e expansão gradual dos outros cenários.

## Marco 5 — UX e recursos · base entregue
- [x] Compêndio pesquisável; textos locais; referências de página para Aprenda a Jogar, Guia e FAQ.
- [x] Tema inspirado no caso fornecido, arquivo, área de jogador, vitrine, chat e histórico.
- [x] Carga sob demanda dos PDFs, cartas e faces; qualidade baixa e tela cheia.
- [x] Descarte de eventos visível, indicação de espaço instável, WASD, atalhos, animações de cartas, perdição, pistas, anomalias, explosão de portais e sons opcionais.
- [ ] Desfazer seguro, remapeamento de teclas e escolha de trajetos equivalentes do investigador.

## Marco 6 — Verificação · base entregue
- [x] 34 testes do motor incluindo reações de cartas, decisões, custos, alocação, privacidade e desfechos.
- [x] Playwright com dois perfis em Chrome e Edge, três resoluções, salvamento, reconexão, privacidade e cartas 4, 6 e 7.
- [x] Capturas para auditoria de layout, OCR do códice e registro visual local.
- [ ] Aparelho móvel físico, rede LAN com firewall, queda brusca/crash do processo e carga com seis navegadores.
- [ ] Checklist de conformidade por referência/edição e jornadas completas de vitória e derrota no navegador.

## Próximos passos prioritários

1. Implementar os textos de eventos de Azathoth por espaço, com custos e escolhas conectados à fila de decisões.
2. Completar as exceções de monstros, poderes dos investigadores, efeitos de pactos e condições.
3. Cobrir decisões e desfechos de ponta a ponta em navegador, testar aparelho real e seis lugares simultâneos.
4. Prover exportação e restauração privadas com snapshot consistente e migração versionada.
5. Avaliar LAN em rede controlada antes de considerar hospedagem.
