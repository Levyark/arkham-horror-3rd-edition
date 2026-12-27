"""Especificação declarativa das 36 fichas de investigador (incluindo variantes RE, promo, Bob e Nathaniel)."""
from habilidades_schema import carta, custo, ef, hab, lim


def build():
    return {
        # 700100 Agnes Baker
        700100: carta([
            hab(
                'magia_de_sangue', 'Magia de Sangue', 'feitico',
                ['ao_lancar_feitico'], lim('ilimitado'),
                'Magia de Sangue (Agnes Baker): pode sofrer dano em vez de horror ao lançar este feitiço.',
                efeitos=[ef('trocar_dano_por_horror', quantidade='custo_horror')],
            ),
            hab(
                'sangue_e_poder', 'Sangue é Poder', 'modificador_teste',
                ['ao_lancar_feitico', 'antes_teste'], lim('ilimitado'),
                'Sangue é Poder (Agnes Baker): como sofreu dano ou gastou espólios ao lançar o feitiço, ganhe +2 Conhecimento.',
                opcional=False,
                prerequisitos={'tipo_acao': 'feitico', 'dano_ou_espolio_no_feitico': True},
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=2)],
            ),
        ], related=[700200, 700300, 700400]),

        # 700500 Calvin Wright
        700500: carta([
            hab(
                'amigo_de_verdade', 'Amigo de Verdade', 'suporte',
                ['acao'], lim('ilimitado'),
                'Amigo de Verdade (Calvin Wright): ação para trocar qualquer quantidade de vida e/ou sanidade com outro investigador ou aliado em qualquer espaço.',
                prerequisitos={'outros_investigadores_mapa_min': 1},
                custos=[custo('acao', 1)],
                efeitos=[ef('trocar_vida_sanidade', alcance='mapa', alvos=['outro_investigador', 'aliado'])],
            ),
        ], related=[700600, 700700, 700800]),

        # 700900 Daniela Reyes
        700900: carta([
            hab(
                'amor_pelo_trabalho', 'Amor Pelo Trabalho', 'reacao',
                ['apos_coletar_recursos'], lim('por_evento'),
                'Amor Pelo Trabalho (Daniela Reyes): após coletar recursos, pode se concentrar em uma proficiência à sua escolha.',
                prerequisitos={'ator_evento': 'proprio'},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1)],
            ),
        ], related=[701000, 701100, 701200]),

        # 701300 Dexter Drake
        701300: carta([
            hab(
                'dom_da_magia', 'Dom da Magia', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Dom da Magia (Dexter Drake): 1x por rodada, em teste de Conhecimento, pode rerrolar 1 ou todos os dados.',
                prerequisitos={'ator_evento': 'proprio', 'proficiencia': 'Conhecimento', 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade='um_ou_todos')],
            ),
            hab(
                'limite_concentracao_feiticos', 'Limite de Concentração (Feitiços)', 'passivo',
                ['passivo'], lim('ilimitado'),
                'Dexter Drake: seu limite de concentração é igual ao número de feitiços que você possui.',
                opcional=False,
                efeitos=[ef('limite_concentracao', modo='contagem_tipo', tipo_carta='feitiço')],
            ),
        ], related=[701400, 701500, 701600]),

        # 701700 Jenny Barnes
        701700: carta([
            hab(
                'fundo_fiduciario', 'Fundo Fiduciário', 'economia',
                ['acao'], lim('ilimitado'),
                'Fundo Fiduciário (Jenny Barnes): ação para receber $3 (ou $5 com Senso de Moda Impecável) porque você tem menos de $3.',
                prerequisitos={'dinheiro_max': 2},
                custos=[custo('acao', 1)],
                efeitos=[ef('ganhar_dinheiro', quantidade=3, bonus_com_carta=701900, bonus_valor=2)],
            ),
        ], related=[701800, 701900, 702000]),

        # 702100 Marie Lambeau
        702100: carta([
            hab(
                'veludo_esfumacado', 'Veludo Esfumaçado', 'suporte',
                ['apos_acao'], lim('vez_por_rodada'),
                'Veludo Esfumaçado (Marie Lambeau): 1x por rodada, após realizar uma ação, outro investigador em qualquer espaço pode realizar a mesma ação.',
                prerequisitos={'ator_evento': 'proprio', 'outros_investigadores_mapa_min': 1},
                efeitos=[ef('copiar_acao_outro', alcance='mapa', aplicar_restricoes=True)],
            ),
        ], related=[702200, 702300, 702400]),

        # 702500 Michael McGlen
        702500: carta([
            hab(
                'em_busca_de_vinganca', 'Em Busca de Vingança', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Em Busca de Vingança (Michael McGlen): após derrotar um monstro atacando, recupere 1 sanidade ou concentre-se em uma proficiência.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar'},
                efeitos=[ef('curar_sanidade', quantidade=1, alternativa='concentrar_1')],
            ),
        ], related=[702600, 702700, 702800]),

        # 702900 Minh Thi Phan
        702900: carta([
            hab(
                'tudo_ao_seu_redor', 'Tudo ao Seu Redor', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Tudo ao Seu Redor (Minh Thi Phan): 1x por rodada, você ou outro investigador no seu espaço pode rerrolar até 1 dado por pista na vizinhança.',
                prerequisitos={'ator_evento': 'proprio_ou_espaco', 'vizinhanca_pistas_min': 1, 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade='ate_pistas_vizinhanca', alvo='proprio_ou_espaco')],
            ),
        ], related=[703000, 703100, 703200]),

        # 703300 Norman Withers
        703300: carta([
            hab(
                'nas_estrelas', 'Nas Estrelas', 'reacao',
                ['apos_remover_perdicao'], lim('por_evento'),
                'Nas Estrelas (Norman Withers): após remover 2+ perdições do seu espaço, pode sofrer 1 horror para analisar 1 pista.',
                prerequisitos={'ator_evento': 'proprio', 'quantidade_min': 2, 'possui_pista': True},
                custos=[custo('horror', 1)],
                efeitos=[ef('analisar_pista', quantidade=1)],
            ),
        ], related=[703400, 703500, 703600]),

        # 703700 Rex Murphy
        703700: carta([
            hab(
                'maldicao_de_familia', 'Maldição de Família', 'condicao',
                ['antes_teste', 'ao_receber_condicao', 'passivo'], lim('ilimitado'),
                'Maldição de Família (Rex Murphy): apenas resultados 6 valem como sucessos e você não pode ficar ABENÇOADO nem AMALDIÇOADO.',
                opcional=False,
                efeitos=[
                    ef('regra_sucesso_especial', faces=[6]),
                    ef('imune_condicao', condicoes=['Abençoado', 'Amaldiçoado']),
                ],
            ),
            hab(
                'nao_desista_nunca', 'Não Desista Nunca', 'reacao',
                ['apos_falhar_teste'], lim('por_evento'),
                'Não Desista Nunca (Rex Murphy): após falhar em um teste, concentre-se em uma proficiência à sua escolha.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'teste_falhou': True},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1)],
            ),
            hab(
                'limite_concentracao_ilimitado', 'Limite de Concentração Ilimitado', 'passivo',
                ['passivo'], lim('ilimitado'),
                'Rex Murphy: seu limite de concentração é ilimitado.',
                opcional=False,
                efeitos=[ef('limite_concentracao', modo='ilimitado')],
            ),
        ], related=[703800, 703900, 704000, 704100]),

        # 704200 Tommy Muldoon
        704200: carta([
            hab(
                'escudo_do_mal', 'Escudo do Mal', 'prevencao',
                ['ao_engajar_monstro'], lim('por_evento'),
                'Escudo do Mal (Tommy Muldoon): um monstro vai engajar outro investigador no seu espaço; pode engajá-lo em seu lugar.',
                prerequisitos={'ator_evento': 'outro_espaco'},
                efeitos=[ef('intervir_engajamento', alvo='proprio')],
            ),
        ], related=[704300, 704400, 704500]),

        # 704600 Wendy Adams
        704600: carta([
            hab(
                'atalho', 'Atalho', 'movimento',
                ['ao_evadir', 'apos_evadir'], lim('por_evento'),
                'Atalho (Wendy Adams): antes ou depois de uma ação extra como parte de evadir, pode mover-se até 2 espaços sem custo.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'evadir'},
                efeitos=[ef('mover', espacos=2, gratuito=True)],
            ),
        ], related=[704700, 704800, 704900]),

        # 705000 Peter "Chaminé"
        705000: carta([
            hab(
                'pechincha', 'Pechincha', 'economia',
                ['apos_coletar_recursos'], lim('por_evento'),
                'Pechincha (Peter “Chaminé”): após coletar recursos, pode receber gratuitamente um item da vitrine de valor $2 ou menos.',
                prerequisitos={'ator_evento': 'proprio', 'vitrine_item_ate_2': True},
                efeitos=[ef('adquirir_item', origem='vitrine', custo_max=2, gratuito=True)],
            ),
        ], related=[705100, 705200, 705300, 705400]),

        # 705500 Carson Sinclair
        705500: carta([
            hab(
                'discretamente_indispensavel', 'Discretamente Indispensável', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Discretamente Indispensável (Carson Sinclair): 1x por rodada, gaste 1 concentração para permitir que um investigador em qualquer espaço rerrole 1 dado e você recupera 1 sanidade.',
                prerequisitos={'ator_evento': 'qualquer_mapa', 'dados_min': 1},
                custos=[custo('concentracao', 1)],
                efeitos=[ef('rerrolar_dados', quantidade=1, alvo='investigador_teste'), ef('curar_sanidade', quantidade=1, alvo='proprio')],
            ),
        ], related=[705600, 705700, 705800]),

        # 705900 Charlie Kane
        705900: carta([
            hab(
                'forca_tarefa', 'Força-Tarefa', 'acao',
                ['acao'], lim('ilimitado'),
                'Força-Tarefa (Charlie Kane): ação para gastar $2 + $1 por aliado que possuir e receber um aliado.',
                custos=[custo('acao', 1), custo('dinheiro', 2, extra_por='aliados_possuidos')],
                efeitos=[ef('receber_carta', tipo_carta='aliado', origem='baralho', quantidade=1)],
            ),
            hab(
                'lideranca', 'Liderança', 'reacao',
                ['ao_descartar_carta'], lim('por_evento'),
                'Liderança (Charlie Kane): sempre que um de seus aliados for descartado, sofra 1 horror direto.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'carta_tipo_descartada': 'aliado'},
                efeitos=[ef('receber_condicao', penalidade='horror_direto', quantidade=1)],
                notas='Penalidade obrigatória ao perder aliado; mantida no motor de avisos para alertar o jogador.',
            ),
            hab(
                'limite_concentracao_aliados', 'Limite de Concentração (Aliados)', 'passivo',
                ['passivo'], lim('ilimitado'),
                'Charlie Kane: seu limite de concentração é igual ao número de aliados que você possui.',
                opcional=False,
                efeitos=[ef('limite_concentracao', modo='contagem_tipo', tipo_carta='aliado')],
            ),
        ], related=[706000, 706100, 706200]),

        # 706300 Padre Mateo
        706300: carta([
            hab(
                'memento_mori', 'Memento Mori', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Memento Mori (Padre Mateo): 1x por rodada, gaste 1 espólio para rerrolar 1 ou todos os dados.',
                prerequisitos={'ator_evento': 'proprio', 'dados_min': 1},
                custos=[custo('espolio', 1)],
                efeitos=[ef('rerrolar_dados', quantidade='um_ou_todos')],
            ),
            hab(
                'sangue_dos_martires', 'Sangue dos Mártires', 'reacao',
                ['apos_sofrer_dano'], lim('por_evento'),
                'Sangue dos Mártires (Padre Mateo): após sofrer 1 ou mais danos, receba 1 espólio.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'dano_min': 1},
                efeitos=[ef('ganhar_espolio', quantidade=1)],
            ),
        ], related=[706400, 706500, 706600]),

        # 706700 Patrice Hathaway
        706700: carta([
            hab(
                'pelos_olhos_do_observador', 'Pelos Olhos do Observador', 'reacao',
                ['ao_colocar_perdicao'], lim('por_evento'),
                'Pelos Olhos do Observador (Patrice Hathaway): quando perdição for colocada ou movida para a ficha do cenário, pode se concentrar mesmo acima do limite.',
                prerequisitos={'na_ficha_cenario': True},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1, excede_limite=True)],
            ),
        ], related=[706800, 706900, 707000, 707100]),

        # 707200 Silas Marsh
        707200: carta([
            hab(
                'sangue_maculado', 'Sangue Maculado', 'combate',
                ['ao_ativar_monstro'], lim('vez_por_rodada'),
                'Sangue Maculado (Silas Marsh): 1x por rodada, quando um monstro preparado ativar, pode escolher qualquer investigador como presa dele; se engajar em você, pode recuperar 2 de sanidade.',
                prerequisitos={'monstro_preparado': True},
                efeitos=[ef('escolher_presa', alcance='mapa'), ef('curar_sanidade', quantidade=2, condicao='engajar_em_si')],
            ),
        ], related=[707300, 707400, 707500, 991200]),

        # 707600 Stella Clark
        707600: carta([
            hab(
                'a_trabalho', 'A Trabalho', 'movimento',
                ['inicio_primeira_fase_acao'], lim('vez_por_partida'),
                'A Trabalho (Stella Clark): no início da sua primeira fase de ação da partida, pode mover-se diretamente para qualquer espaço.',
                prerequisitos={'primeira_fase_acao': True},
                efeitos=[ef('mover', alcance='qualquer_espaco', gratuito=True)],
            ),
            hab(
                'rota_de_entregas', 'Rota de Entregas', 'reacao',
                ['apos_mover'], lim('por_evento'),
                'Rota de Entregas (Stella Clark): após mover-se 3+ espaços em uma única rodada, concentre-se em uma proficiência.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'espacos_movidos_min': 3},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1)],
            ),
        ], related=[707700, 707800, 707900]),

        # 708000 Zoey Samaras
        708000: carta([
            hab(
                'graca_de_sao_jorge', 'Graça de São Jorge', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Graça de São Jorge (Zoey Samaras): após derrotar um monstro, pode remover 1 perdição do seu espaço ou recuperar 1 de vida.',
                prerequisitos={'ator_evento': 'proprio'},
                efeitos=[ef('remover_perdicao', espaco='proprio', quantidade=1, alternativa='curar_vida_1')],
            ),
            hab(
                'atender_ao_chamado', 'Atender ao Chamado', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Atender ao Chamado (Zoey Samaras): após derrotar um monstro de elite, fique ABENÇOADO.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'monstro_elite': True},
                efeitos=[ef('receber_condicao', condicao='Abençoado')],
            ),
        ], related=[708100, 708200, 708300]),

        # 708400 Diana Stanley
        708400: carta([
            hab(
                'praticas_proibidas', 'Práticas Proibidas', 'prevencao',
                ['ao_sofrer_horror'], lim('por_evento'),
                'Práticas Proibidas (Diana Stanley): pode colocar até 2 perdições no seu espaço para evitar a mesma quantidade de horror (inclusive direto).',
                prerequisitos={'ator_evento': 'proprio', 'horror_min': 1},
                custos=[custo('colocar_perdicao_espaco', 1, maximo=2)],
                efeitos=[ef('evitar_horror', quantidade='igual_perdicao_colocada', inclui_direto=True)],
            ),
        ], related=[708500, 708600, 708700]),

        # 708800 Kate Winthrop
        708800: carta([
            hab(
                'veja_o_panorama_completo', 'Veja o Panorama Completo', 'reacao',
                ['apos_analisar'], lim('por_evento'),
                'Veja o Panorama Completo (Kate Winthrop): após analisar, pode concentrar-se em um número de proficiências igual ao resultado do teste.',
                prerequisitos={'ator_evento': 'proprio', 'sucessos_min': 1},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade='igual_sucessos')],
            ),
        ], related=[708900, 709000, 709100]),

        # 709200 Roland Banks
        709200: carta([
            hab(
                'lute_pela_verdade', 'Lute pela Verdade', 'modificador_dado',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_teste'),
                'Lute pela Verdade (Roland Banks): durante ação de atacar, pode somar +1 a um número de dados igual às pistas na sua vizinhança.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'vizinhanca_pistas_min': 1, 'dado_menor_que_6': True},
                efeitos=[ef('somar_dado', valor=1, quantidade='ate_pistas_vizinhanca')],
            ),
        ], related=[709300, 709400, 709500]),

        # 709600 "Skids" O'Toole
        709600: carta([
            hab(
                'nao_voltarei', 'Não Voltarei', 'reacao',
                ['apos_teste_com_um'], lim('vez_por_rodada'),
                'Não Voltarei (“Skids” O’Toole): 1x por rodada, após um teste em que rolou 1, pode se concentrar mesmo excedendo seu limite.',
                prerequisitos={'ator_evento': 'proprio', 'rolou_um': True},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1, excede_limite=True)],
            ),
        ], related=[709700, 709800, 709900]),

        # 710000 Agatha Crane
        710000: carta([
            hab(
                'um_novo_campo_de_pesquisa', 'Um Novo Campo de Pesquisa', 'reacao',
                ['apos_sofrer_horror'], lim('por_evento'),
                'Um Novo Campo de Pesquisa (Agatha Crane): após sofrer 1+ horror, pode se concentrar em uma proficiência e receber 1 espólio.',
                prerequisitos={'ator_evento': 'proprio', 'horror_min': 1},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1), ef('ganhar_espolio', quantidade=1)],
            ),
        ], related=[710100, 710200, 710300]),

        # 710400 Mark Harrigan
        710400: carta([
            hab(
                'obstinado', 'Obstinado', 'reacao',
                ['inicio_turno'], lim('vez_por_turno'),
                'Obstinado (Mark Harrigan): atrasado no começo do turno, pode se concentrar em uma proficiência ou recuperar 1 de sanidade.',
                prerequisitos={'atrasado': True},
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1, alternativa='curar_sanidade_1')],
            ),
            hab(
                'inabalavel', 'Inabalável', 'passivo',
                ['ao_atacar', 'passivo'], lim('ilimitado'),
                'Inabalável (Mark Harrigan): você pode realizar a ação de atacar quantas vezes quiser por rodada.',
                opcional=False,
                efeitos=[ef('repetir_acao', acao='atacar', sem_limite=True)],
            ),
        ], related=[710500, 710600, 710700]),

        # 710800 Preston Fairmont
        710800: carta([
            hab(
                'acostumado_com_o_conforto', 'Acostumado com o Conforto', 'cura',
                ['inicio_turno'], lim('vez_por_turno'),
                'Acostumado com o Conforto (Preston Fairmont): no início do turno, pode gastar $1 para recuperar 1 de vida ou 1 de sanidade.',
                custos=[custo('dinheiro', 1)],
                efeitos=[ef('curar_vida', quantidade=1, alternativa='curar_sanidade_1')],
            ),
        ], related=[710900, 711000, 711100]),

        # 711200 Winifred Habbamock
        711200: carta([
            hab(
                'talentosa_demais', 'Talentosa Demais', 'rerrolagem',
                ['ao_falhar_teste'], lim('vez_por_rodada'),
                'Talentosa Demais (Winifred Habbamock): 1x por rodada, ao falhar em um teste, gaste 1 concentração para rolar 1 dado extra; se ainda falhar, concentre-se duas vezes em uma proficiência sem concentração.',
                prerequisitos={'ator_evento': 'proprio', 'teste_falhou': True},
                custos=[custo('concentracao', 1)],
                efeitos=[
                    ef('rolar_dados_extras', quantidade=1),
                    ef('concentracao_dupla', condicao='se_ainda_falhar'),
                ],
            ),
        ], related=[711300, 711400, 711500]),

        # 711600 Dexter Drake · RE
        711600: carta([
            hab(
                'cortina_de_fumaca_substituir', 'Cortina de Fumaça (Substituir)', 'substituicao_proficiencia',
                ['antes_teste'], lim('vez_por_rodada'),
                'Cortina de Fumaça (Dexter Drake · RE): 1x por rodada, sofra 1 horror para testar Conhecimento no lugar da proficiência indicada.',
                prerequisitos={'ator_evento': 'proprio', 'proficiencia_diferente': 'Conhecimento'},
                custos=[custo('horror', 1)],
                efeitos=[ef('substituir_proficiencia', nova='Conhecimento')],
            ),
            hab(
                'cortina_de_fumaca_rerrolar', 'Cortina de Fumaça (Rerrolar)', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Cortina de Fumaça (Dexter Drake · RE): 1x por rodada, já testando Conhecimento, sofra 1 horror para rerrolar 1 dado.',
                prerequisitos={'ator_evento': 'proprio', 'proficiencia': 'Conhecimento', 'dados_min': 1},
                custos=[custo('horror', 1)],
                efeitos=[ef('rerrolar_dados', quantidade=1)],
                notas='Compartilha o limite 1x/rodada com Cortina de Fumaça (Substituir).',
            ),
        ], related=[711700, 711800, 711900]),

        # 712000 Minh Thi Phan · RE
        712000: carta([
            hab(
                'aprende_rapido', 'Aprende Rápido', 'passivo',
                ['antes_teste', 'passivo'], lim('ilimitado'),
                'Aprende Rápido (Minh Thi Phan · RE): cada ficha de concentração aumenta a proficiência em +2 em vez de +1.',
                opcional=False,
                efeitos=[ef('dobrar_valor_concentracao', valor=2)],
            ),
        ], related=[712100, 712200, 712300]),

        # 712400 Rex Murphy · RE
        712400: carta([
            hab(
                'cavar_fundo', 'Cavar Fundo', 'reacao',
                ['apos_receber_pista'], lim('por_evento'),
                'Cavar Fundo (Rex Murphy · RE): após receber uma pista da vizinhança, pode ficar AMALDIÇOADO para receber 1 pista adicional da reserva.',
                prerequisitos={'ator_evento': 'proprio', 'sem_condicao': 'Amaldiçoado'},
                custos=[custo('receber_condicao', 1, condicao='Amaldiçoado')],
                efeitos=[ef('ganhar_pista', origem='reserva', quantidade=1)],
            ),
        ], related=[712500, 712600, 712700]),

        # 712800 Wendy Adams · RE
        712800: carta([
            hab(
                'esperteza_das_ruas', 'Esperteza das Ruas', 'movimento',
                ['apos_teste'], lim('por_evento'),
                'Esperteza das Ruas (Wendy Adams · RE): após resolver um teste de Observação, pode mover-se 1 espaço (ao fim do encontro se estiver em encontro).',
                prerequisitos={'ator_evento': 'proprio', 'proficiencia': 'Observação'},
                efeitos=[ef('mover', espacos=1, gratuito=True, apos_encontro=True)],
            ),
        ], related=[712900, 713000, 713100]),

        # 991100 Silas Marsh (Levyark)
        991100: carta([
            hab(
                'sangue_maculado', 'Sangue Maculado', 'combate',
                ['ao_ativar_monstro'], lim('vez_por_rodada'),
                'Sangue Maculado (Silas Marsh): 1x por rodada, quando um monstro preparado ativar, pode escolher qualquer investigador como presa dele; se engajar em você, pode recuperar 2 de sanidade.',
                prerequisitos={'monstro_preparado': True},
                efeitos=[ef('escolher_presa', alcance='mapa'), ef('curar_sanidade', quantidade=2, condicao='engajar_em_si')],
            ),
        ], related=[707200, 991200]),

        # 991300 Peter "Chaminé" (Promocional)
        991300: carta([
            hab(
                'pechincha', 'Pechincha', 'economia',
                ['apos_coletar_recursos'], lim('por_evento'),
                'Pechincha (Peter “Chaminé”): após coletar recursos, pode receber gratuitamente um item da vitrine de valor $2 ou menos.',
                prerequisitos={'ator_evento': 'proprio', 'vitrine_item_ate_2': True},
                efeitos=[ef('adquirir_item', origem='vitrine', custo_max=2, gratuito=True)],
            ),
        ], related=[705000, 705100]),

        # 992600 Bob Jenkins
        992600: carta([
            hab(
                'negociador', 'Negociador', 'economia',
                ['inicio_turno'], lim('vez_por_turno'),
                'Negociador (Bob Jenkins): no início do turno, pode descartar 1 item (exceto Moedas Amaldiçoadas) para receber o valor dele + $1 (mín. $2).',
                custos=[custo('descartar_item', 1, exceto=992700)],
                efeitos=[ef('ganhar_dinheiro', quantidade='valor_item_mais_1', minimo_base=1)],
            ),
            hab(
                'empreendedor', 'Empreendedor', 'economia',
                ['acao'], lim('ilimitado'),
                'Empreendedor (Bob Jenkins): ação para testar Influência; se passar, pode adquirir um item da vitrine.',
                custos=[custo('acao', 1)],
                efeitos=[ef('testar_e_resolver', proficiencia='Influência', modificador=0, sucesso='adquirir_item_vitrine')],
            ),
            hab(
                'limite_concentracao_itens', 'Limite de Concentração (Itens)', 'passivo',
                ['passivo'], lim('ilimitado'),
                'Bob Jenkins: seu limite de concentração é igual ao número de itens que você possui.',
                opcional=False,
                efeitos=[ef('limite_concentracao', modo='contagem_tipo', tipo_carta='item')],
            ),
        ], related=[992700, 992800, 992900]),

        # 993000 Nathaniel Cho
        993000: carta([
            hab(
                'forca_de_vontade', 'Força de Vontade', 'condicao',
                ['antes_teste', 'ao_receber_condicao', 'passivo'], lim('ilimitado'),
                'Força de Vontade (Nathaniel Cho): apenas resultados 2, 4 e 6 valem como sucessos e você não pode ficar ABENÇOADO nem AMALDIÇOADO.',
                opcional=False,
                efeitos=[
                    ef('regra_sucesso_especial', faces=[2, 4, 6]),
                    ef('imune_condicao', condicoes=['Abençoado', 'Amaldiçoado']),
                ],
                notas='Regra de Ouro: Campeão (993100) substitui Abençoado antes da imunidade.',
            ),
            hab(
                'mano_a_mano', 'Mano a Mano', 'restricao',
                ['ao_atacar', 'passivo'], lim('ilimitado'),
                'Mano a Mano (Nathaniel Cho): você não pode usar outras armas além de Luvas de Boxe ao atacar.',
                opcional=False,
                efeitos=[ef('restricao_carta', proibe_tipo='Arma', exceto=[993200])],
            ),
        ], related=[993100, 993200, 993300, 993400]),
    }
