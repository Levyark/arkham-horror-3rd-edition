# Verificação funcional · 13/12/2026

| Área | Cobertura verificada |
|---|---|
| Importação | Save 1.1 v8 lido localmente. Números e faces das cartas iniciais conferidos na captura. Inventário em `private/inventory.json`. |
| Sessão | Criação e ingresso, escolha de bem, chat, reconexão por perfil, reinício do processo e restauração SQLite. Limite de seis testado no motor. |
| Mesa | 12 peças OBJ, investigadores e monstros, interação com o códice sobre o feltro, movimento pelo seletor, arrasto com mouse e toque emulado. |
| Fases | Dois jogadores concluem uma rodada e chegam à segunda. Movimento guiado, defesa, fase dos monstros, encontro e duas retiradas de Mito por jogador. |
| Privacidade | Carta privada, virada, revelação e descarte. As cinco cores só existem no servidor antes da revelação. A interface acompanha as cartas 4, 6 e 7. |
| Combate e derrota | Patrulha, ordem, empates, engajamento, ataque em exausto, evasão, ação extra, derrota, substituição e retomada de alocação. |
| Recursos | Catálogo de 110 cartas. Testes de bônus e descontos, Cigarreira da Sorte, cura individual entre jogadores, feitiços, interrupções, alocação e descarte no limite. |
| Mesa de Azathoth | Imagem do descarte, espaço instável e retorno ao início, câmera WASD, aba de atalhos, avisos, prévia de anomalia e explosão de portais. |
| Conclusão | Testes do motor cobrem proteção de Arkham, Perdido no Tempo e Caos Cego. O navegador valida o encerramento pelo anfitrião. |

As validações de navegador usam Chrome e Edge com dois perfis em 1440 × 900 e 1280 × 720. Um deles também simula toque em 390 × 844. O teste reposiciona peças, ajusta pistas e limpa ações para percorrer todas as cores do códice sem depender de uma campanha aleatória. As capturas ficam em `artifacts/`. Consulte [LIMITACOES.md](LIMITACOES.md) antes de jogar.
