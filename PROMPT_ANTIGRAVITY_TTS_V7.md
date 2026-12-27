# Antigravity — implemente e valide a Release 1.2 (Versão 7) do Arkham TTS

Sua responsabilidade é o Tabletop Simulator. Corrija a integração completa entre a mesa, o Cérebro Universal e a interface. Entregue o gerador corrigido, o save jogável da Versão 7, testes reproduzíveis e um relatório de resultados. Execute o trabalho até a validação. Um diagnóstico, um plano ou novos cadastros de regras, sozinhos, não concluem a tarefa.

## 1. Escopo e fontes

- Trabalhe a partir de `C:\Users\levya\Documents\Arkham` e da biblioteca de regras em `C:\Users\levya\Documents\Arkham Experimental\tools`. Confira as instruções locais e o estado atual antes de editar. Preserve o trabalho dos outros agentes e todas as versões anteriores.
- Use como referência funcional e de regressão o save `Release 1.2 (Versão 6).json`, SHA-256 `DFC46BB6F112B92313BB660314D7C6F51C568B5B056FA69AFB32B55C3C98B102`. Confira a procedência se o arquivo encontrado for diferente. Corrija as fontes e o gerador `Arkham\tools\build_release_1_2.py` para que a geração seja reproduzível.
- Consulte os componentes originais em português, as erratas e as regras aplicáveis no acervo. Confira divergências com a biblioteca compilada e documente a fonte das decisões. Use os IDs e a lógica existentes sempre que corretos.
- Mantenha o Arkham Web fora desta entrega. Não altere seu cliente, servidor, banco de partidas ou inicializador. Isole no alvo TTS as mudanças específicas da V7. Se precisar corrigir uma regra compartilhada, preserve os contratos e execute os testes de paridade pertinentes.

## 2. Remova o modo de jogo Manual da V7

Deixe exatamente dois modos selecionáveis e executáveis, `semiautomatico` e `automatico`. Adote **Semiautomático** como padrão para partidas novas e para estados com modo ausente, inválido ou legado `manual`. Preserve um modo válido salvo, inclusive Automático. Faça a normalização antes de iniciar a lógica da mesa. Não reescreva saves antigos em disco.

- Revise inicialização, carregamento, persistência, APIs de modo, comandos, atalhos, eventos, botões, cores, layouts, textos, ajuda, mensagens, catálogo e configurações do motor embarcado. Confira `arkham_play_mode`, `r12_set_playmode`, o seletor cíclico, `cfgui1`, `sp_playmode_manual_btn`, `dock_playmode_btn`, `vuidrw`, `vuicat`, capítulo 13 e `brnctl`.
- Elimine a opção, o terceiro estado do seletor e os caminhos que desligam a automação ou restauram a mesa antiga. Reorganize os dois botões. Preserve os modelos 3D e os controles necessários nos dois modos. Diferencie o antigo modo de jogo das ativações voluntárias de cartas, dos controles assistidos e de outros usos legítimos da palavra “manual”.
- A troca Semi ↔ Auto deve preservar o estado. Se houver uma escolha, animação ou resolução em andamento, conclua-a uma vez antes de aplicar a troca ou bloqueie temporariamente a troca com explicação. Não reinicie fases nem conceda ações ou usos extras.

## 3. Aplique as mesmas regras nos dois modos

Use uma única lógica para legalidade, gatilhos, custos, limites, escolhas e consequências. A diferença entre os modos é quem conduz as etapas da partida.

| Fluxo | Semiautomático | Automático |
|---|---|---|
| Habilidades, itens, condições e códice | Detecte e apresente as oportunidades no instante correto, destaque a origem e aplique os efeitos confirmados e obrigatórios. | Faça o mesmo e prossiga assim que todas as escolhas necessárias forem resolvidas. |
| Ações e decisões dos jogadores | O jogador escolhe ações, alvos, destinos, custos opcionais e alternativas válidas. A mesa calcula, valida e executa. | Preserve essas decisões. Pause para respostas de quem tem direito e retome do ponto correto. |
| Fases e monstros | Mantenha o avanço assistido e o controle do jogador sobre a movimentação e as ações dos monstros. Calcule e mostre opções legais, valide a execução e aplique as consequências. | Conduza as fases e execute as etapas determinadas pelas regras, incluindo presa, rota, movimento, engajamento, espreitadores, ataques, dano, horror e preparo. Respeite exceções e desempates que dependam dos jogadores. |

Em ambos, apresente escolhas opcionais antes de consumir recursos ou revelar informação. Aplique efeitos obrigatórios sem oferecer recusa indevida. Quando um efeito obrigatório exigir uma escolha, aguarde a decisão. Não decida pelo jogador, não exija comandos de chat para descobrir reações e não avance com pendências. Preserve o sigilo dos encontros e encaminhe cada decisão ao assento correto.

## 4. Reproduza e corrija primeiro os defeitos comprovados na V6

Crie testes que falhem na V6 e passem na V7. Use as referências de linha da V6 como pontos de partida. Verifique os nomes das funções no código atual.

### Stella Clark, 707600 — A Trabalho

A V6 não dispara `inicio_primeira_fase_acao` no Global nem fornece `estado.primeira_fase_acao = true`. Além disso, `r12_open_ability_effect_window` encaminha o efeito `mover` para `force_action` e a ação comum de movimento, perdendo os parâmetros especiais. Confira o gerador perto das linhas 1719, 2623 e 2841.

- No início da primeira fase de ação da própria Stella, antes da ação comum, ofereça **A Trabalho** uma única vez na oportunidade válida. Funcione em qualquer vaga e ordem de jogo. Aceitar abre a escolha direta de qualquer espaço permitido do cenário, inclusive destinos além do alcance normal, sem exigir dinheiro, caminho comum ou gasto da ação Mover.
- Preserve o identificador da habilidade, origem, parâmetros, contexto e continuidade até a confirmação. Aplique as consequências pertinentes ao destino. Não use uma liberação genérica de movimento ilegal. Recusar encerra a oportunidade. Diferencie voltar da seleção de destino de recusar a habilidade. Não reabra a oferta após avançar, alternar o modo ou recarregar uma decisão já resolvida.
- Teste com dinheiro zero, destino distante, aceite, recusa, retorno à seleção, recarga e movimento convencional posterior. Confira saldo, posição, ações e limite de uso.

### Stella Clark — Rota de Entregas

Em `r12_commit_move` perto da linha 1980, a V6 envia `apos_mover` sem distância. Em `tools/habilidades.lua`, o predicado `espacos_movidos_min` interpreta a ausência como zero. O requisito cadastrado é **3 ou mais espaços na mesma rodada**, inclusive exatamente 3.

- Registre por investigador os deslocamentos válidos concluídos na rodada. Preserve origem, destino, caminho efetivo quando houver, fonte, distância do evento, total anterior e total atual. Alimente o predicado com a medida exigida pela carta. Não confunda dinheiro pago, alcance máximo ou distância em linha reta com espaços percorridos.
- Faça mapa, arraste 3D, movimento gratuito, habilidades, itens e demais efeitos convergirem para a mesma confirmação. Não conte posicionamento de preparo, cancelamentos, arrastes devolvidos, atualizações visuais ou callbacks repetidos. Verifique nas regras como tratar movimento direto, forçado, deslocamentos adicionais e repetição do gatilho. Não invente espaços intermediários para A Trabalho nem imponha limites sem fundamento.
- Na oportunidade válida, abra o seletor de proficiência para Stella, respeite as restrições de concentração e aplique a ficha escolhida uma única vez, sem gastar a ação comum Concentrar. Trate a ausência de escolha legal conforme as regras, sem travar. Reinicie o acumulado na mudança de rodada, não na troca de turno ou modo.
- Teste 0, 1, 2, 3 e 4 espaços, 2 + 1 e 1 + 2 na mesma rodada, 2 + 1 em rodadas distintas, movimento adicional após atingir o requisito, dois investigadores, recarga entre deslocamentos e cancelamento. Use deslocamentos adicionais legalmente concedidos.

### O Mundo, 42600

Teste essa carta separadamente e junto com Stella. O requisito é mover-se mais de dois espaços e a concentração é opcional. Confira no texto original qual deslocamento conta. Teste um deslocamento de 3 e o caso dividido 2 + 1. Se duas habilidades ficarem elegíveis, apresente ambas na ordem permitida e reavalie a legalidade após cada resolução. A interface não pode sobrescrever uma escolha pendente.

## 5. Estenda a correção ao conjunto inteiro

Não encerre após corrigir Stella. Faça uma auditoria funcional das habilidades e automações dos 13 cenários. A referência da V6 é de 377 habilidades, 64 janelas, 77 tipos de efeito, 25 tipos de custo e 62 operações. Extraia os totais reais da versão gerada e explique diferenças.

1. Para cada janela, identifique a ocorrência concreta na mesa, o callback que a detecta, o momento antes ou depois da mudança, os dados enviados, os destinatários e a função que retoma o fluxo. Para efeitos contínuos, identifique o cálculo que os consulta e quando são recalculados. Corrija eventos ausentes, atrasados ou repetidos.
2. Para cada pré-requisito, rastreie a origem do valor até o predicado. Inclua fase, rodada, turno, investigador ativo e afetado, posição, vizinhança, atributos, recursos, cartas, fichas, condições, estados de monstros, testes, dados e limites de uso. Detecte campos obrigatórios ausentes nos testes e registre diagnóstico em execução. Não mascare dados faltantes com zero ou falso.
3. Para cada habilidade, percorra elegibilidade, aviso, decisão, revalidação, custos, sequência completa de efeitos, alterações na mesa, registro de uso e retomada. Revise caminhos que só leem `efeitos[1]`, abrem ações genéricas, mostram lembretes ou retornam sucesso sem executar. Preserve quantidades, alcance, gratuidade, exceções, alternativas, alvos e efeitos encadeados. Não crie exceções por nome de carta para defeitos comuns.
4. Cubra preparo, ações, testes, rerrolagens, combate, derrota, monstros, encontros, mitos, manchetes, condições, códice em ambas as faces, regras de cenário e fim de partida. Confira efeitos simultâneos, prevenção, substituição e consequências que abrem outras janelas.
5. Sincronize estado lógico, objetos físicos e interface. Proteja contra clique duplo, eventos de física gerados pelo próprio script, uso por outro assento, callbacks antigos e cobranças duplicadas. Salve e restaure usos, contadores, escolhas e etapas pendentes sem repetir efeitos. Reinicie cada limite no momento correto.

## 6. Exija evidência de funcionamento

- Gere uma matriz CSV ou JSON com uma entrada por habilidade e modo. Inclua ID, carta, janela, evento real ou cálculo contínuo, campos exigidos, função de origem, custo, efeito, resultado esperado, resultado observado, teste e situação. Separe cadastro, teste isolado do motor, integração do save e validação ao vivo. Marque explicitamente falhas e casos não executados.
- Crie testes reproduzíveis de integração para cada habilidade em ambos os modos, com caso elegível e caso inelegível quando aplicável. Extraia o Global, o `brnctl` e os scripts de interface do **JSON final**. Simule somente as dependências externas do TTS necessárias. Comece pela ação ou mudança real que deveria disparar a regra. Não injete diretamente no motor o evento ou o campo que a mesa deveria produzir para provar a integração. Verifique a consequência final, inclusive recursos, peças e próxima etapa.
- Preserve as suítes anteriores e atualize expectativas que dependiam dos três modos. Verifique sintaxe Lua, compatibilidade com MoonSharp, interface, GUIDs, modelos 3D, pontos de encaixe, botões, cronômetro, preparação, seis vagas, múltiplos jogadores, recarga e troca de modo. Confirme que nenhum caminho reativa Manual.
- No TTS 2.0, valide um ciclo completo de rodada em cada modo, incluindo Stella, O Mundo, um segundo investigador, movimento pelo mapa e por arraste, monstros, encontro, mito, recarga e passagem de rodada. Registre os resultados e evidências disponíveis. Se não houver acesso ao TTS, conclua as verificações offline possíveis, entregue roteiro de reprodução com resultados esperados e marque a validação ao vivo como pendente.
- Corrija as falhas encontradas e repita os testes. A presença de uma janela em um catálogo, um manipulador registrado, um arquivo Lua válido ou uma consulta isolada bem-sucedida não demonstram que a mesa executa a habilidade. Nunca classifique como aprovado um caso que não foi executado.

## 7. Entregue a V7

Gere `Release 1.2 (Versão 7).json` e sua miniatura `.png` nas duas pastas abaixo, sem sobrescrever as versões anteriores.

- `C:\Users\levya\Documents\Arkham\Release`
- `C:\Users\levya\Documents\My Games\Tabletop Simulator\Saves\Arkham Horror PT BR\Lançamentos`

Confira os hashes de cada par de arquivos, a integridade da V6 e das versões anteriores, a codificação e o carregamento do JSON. Entregue os caminhos, alterações nas fontes, comandos para reproduzir a geração e os testes, matriz de cobertura e relatório em português. Informe quantos casos passaram, falharam ou ficaram pendentes por modo e por nível de teste. Mostre especificamente o antes e o depois de A Trabalho, Rota de Entregas e O Mundo. Se restarem bloqueios, identifique o impacto e não declare automação integral ou validação ao vivo sem evidência.
