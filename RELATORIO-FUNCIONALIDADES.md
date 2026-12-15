# Verificação funcional · 15/12/2026

| Área | Cobertura verificada |
|---|---|
| Importação | Save 1.1 v8 lido localmente. Números e faces das cartas iniciais conferidos na captura. Inventário em `private/inventory.json`. |
| Sessão | Criação e ingresso, escolha de bem, chat, reconexão por perfil, reinício do processo e restauração SQLite. Seis contextos Chrome simultâneos em uma máquina. |
| Mesa | 12 peças OBJ, Agnes com GLB animado ou peão, investigadores e monstros, interação com o códice sobre o feltro, movimento por arrasto com mouse e toque emulado, custos e revisão de exceções. |
| Fases | Dois jogadores concluem uma rodada e chegam à segunda. Movimento guiado, defesa, fase dos monstros, encontro e duas retiradas de Mito por jogador. |
| Privacidade | Carta privada, virada, revelação e descarte. As cinco cores só existem no servidor antes da revelação. A interface acompanha as cartas 4, 6 e 7. |
| Combate e derrota | Patrulha, ordem, empates, engajamento, ataque em exausto, evasão, ação extra, derrota, substituição e retomada de alocação. |
| Recursos | 99 bens de investigador mais 76 cartas de recursos. Testes de bônus e descontos, Cigarreira da Sorte, cura individual entre jogadores, feitiços, interrupções, alocação e descarte no limite. |
| Mesa de Azathoth | Imagem do descarte, espaço instável e retorno ao início, câmera WASD, aba de atalhos, avisos, prévia de anomalia e explosão de portais. |
| Preparação e efeitos | 32 fichas, quatro variantes, escolhas de bens, limites dinâmicos, prévia de mãos, fila de reações, quatro rumores e elite. A cobertura por ficha está na [matriz](RULES_IMPLEMENTATION.md). |
| Reações individuais | Violino após a coleta, escolha privada de concentração, recuperação pelo Violão, ordem com Pechincha e concentração de Bonnie antes de substituir a proficiência. |
| Encontros comuns | Cinco vizinhanças, 40 cartas, 120 trechos e 360 percursos no motor. Verificação no Chrome com venda nas Docas, recompensa na Gazeta, itens por preço na Delegacia, recarga no Manicômio e carona no Armazém. |
| Novos efeitos | Molly e os dois feitiços na reconexão, teste de Influência de Charlie e local adjacente de Peter. Atraso de Agnes é uma pose no bundle. Os outros quatro clipes variam no tempo. |
| Encontros de evento | 24 cartas e 72 locais de resolução, 144 percursos no motor. Botica e Estação retomadas após recarga no Chrome, com resumo privado e atualização do descarte. |
| Partida | Relógio, painel de seis assentos, reversão sincronizada com confirmação, reconexão após desfazer e apresentação dos dados. |
| Conclusão | O motor e o navegador cobrem Proteção sobre Arkham, Perdido no Tempo e Caos Cego. As três telas finais foram verificadas a partir de estados preparados e recarregadas após leitura. Há teste separado de encerramento pelo anfitrião. |

A regressão usa Chrome e Edge com dois perfis em 1440 × 900 e 1280 × 720. Um deles também simula toque em 390 × 844. O teste reposiciona peças, ajusta pistas e limpa ações para percorrer todas as cores do códice sem depender de uma campanha aleatória. As capturas ficam em `artifacts/`. Consulte [LIMITACOES.md](LIMITACOES.md) antes de jogar.
