"""Especificação declarativa dos 39 itens, 18 feitiços e 20 aliados do mercado (77 cartas)."""
from habilidades_schema import carta, custo, ef, hab, lim


def build():
    return {
        # ======================== ITENS (39) ========================
        45000: carta([
            hab(
                'rerrolar_defesa', 'Pedra de Proteção', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Pedra de Proteção: 1x por rodada, ao defender, gaste 1 espólio (1 mão) para rerrolar quantos dados quiser.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'defender', 'dados_min': 1},
                custos=[custo('maos', 1), custo('espolio', 1)],
                efeitos=[ef('rerrolar_dados', quantidade='todos')],
            ),
        ]),
        45100: carta([
            hab(
                'bonus_feitico', 'Mágica Verdadeira (+3 Conhecimento)', 'modificador_teste',
                ['ao_lancar_feitico', 'antes_teste'], lim('ilimitado'),
                'Mágica Verdadeira: ganhe +3 Conhecimento ao lançar um feitiço (1 mão).',
                prerequisitos={'tipo_acao': 'feitico'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=3)],
            ),
            hab(
                'seis_duplo_feitico', 'Mágica Verdadeira (6 vale 2 sucessos)', 'modificador_dado',
                ['ao_lancar_feitico', 'apos_rolar_dados'], lim('ilimitado'),
                'Mágica Verdadeira: cada resultado 6 ao lançar feitiço vale como 2 sucessos.',
                opcional=False,
                prerequisitos={'tipo_acao': 'feitico'},
                custos=[custo('maos', 1)],
                efeitos=[ef('seis_vale_dois_sucessos', tipo_acao='feitico')],
            ),
        ]),
        45200: carta([
            hab(
                'fuga_nas_ruas', 'Mapa de Arkham', 'passivo',
                ['ao_engajar_monstro', 'passivo'], lim('ilimitado'),
                'Mapa de Arkham: em espaço de rua, monstros não se engajam com você a menos que você os ataque.',
                opcional=False,
                prerequisitos={'em_rua': True},
                efeitos=[ef('ignorar_engajamento', apenas_em_rua=True)],
            ),
        ]),
        45300: carta([
            hab(
                'fotografar_pista', 'Câmera', 'reacao',
                ['apos_receber_pista'], lim('por_evento'),
                'Câmera: após receber uma pista, pode testar Observação −1 (2 mãos) para analisar uma pista.',
                prerequisitos={'ator_evento': 'proprio', 'possui_pista': True},
                custos=[custo('maos', 2)],
                efeitos=[ef('testar_e_resolver', proficiencia='Observação', modificador=-1, sucesso='analisar_pista_1')],
            ),
        ]),
        51400: carta([
            hab(
                'golpe_taco', 'Taco de Beisebol (+3 Força)', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Taco de Beisebol: ganhe +3 Força ao atacar (2 mãos).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 2)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=3)],
            ),
            hab(
                'desgaste_taco', 'Taco de Beisebol (desgaste)', 'reacao',
                ['apos_teste_com_um'], lim('por_evento'),
                'Taco de Beisebol: como você rolou 1 no ataque, este item sofre 1 dano.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'rolou_um': True},
                efeitos=[ef('alocar_dano_carta', quantidade=1)],
            ),
        ]),
        51500: carta([
            hab(
                'estudar_enciclopedia', 'Enciclopédia', 'suporte',
                ['acao'], lim('ilimitado'),
                'Enciclopédia: ação para dar +2 dados adicionais durante o próximo teste nesta rodada a um investigador no seu espaço (inclusive você).',
                custos=[custo('acao', 1)],
                efeitos=[ef('bonus_proficiencia', quantidade=2, alvo='investigador_espaco', duracao='proximo_teste_rodada')],
            ),
        ]),
        51600: carta([
            hab(
                'jogar_pimenta', 'Pimenta-do-reino', 'combate',
                ['durante_turno', 'ao_mover'], lim('descartar_carta'),
                'Pimenta-do-reino: durante seu turno (ou sem parar ao mover), descarte para exaurir 1 monstro no seu espaço.',
                prerequisitos={'espaco_monstros_min': 1},
                custos=[custo('descartar_esta', 1)],
                efeitos=[ef('exaurir_monstro', alvo='espaco', quantidade=1)],
            ),
        ]),
        51700: carta([
            hab(
                'beber_elixir', 'Elixir de Cura', 'cura',
                ['acao'], lim('descartar_carta'),
                'Elixir de Cura: ação e descarte para um investigador no seu espaço recuperar toda a vida e sanidade.',
                custos=[custo('acao', 1), custo('descartar_esta', 1)],
                efeitos=[ef('curar_vida', quantidade='toda', alvo='investigador_espaco'), ef('curar_sanidade', quantidade='toda', alvo='investigador_espaco')],
            ),
        ]),
        88400: carta([
            hab(
                'modificador_ataque_positivo', 'Faca Enfeitiçada', 'combate',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Faca Enfeitiçada: ao atacar (1 mão), pode tratar o modificador de ataque do monstro no seu espaço como +1.',
                prerequisitos={'tipo_acao': 'atacar', 'espaco_monstros_min': 1},
                custos=[custo('maos', 1)],
                efeitos=[ef('tratar_modificador_monstro', tipo_mod='ataque', valor=1)],
            ),
        ]),
        88500: carta([
            hab(
                'evadir_determinacao', 'Máscara Pálida (Evadir)', 'substituicao_proficiencia',
                ['ao_evadir', 'antes_teste'], lim('ilimitado'),
                'Máscara Pálida: ao evadir, pode testar Determinação no lugar de Observação.',
                prerequisitos={'tipo_acao': 'evadir'},
                efeitos=[ef('substituir_proficiencia', nova='Determinação', mantem_modificador_monstro=True)],
            ),
            hab(
                'ocultar_monstro', 'Máscara Pálida (Remover Monstro)', 'combate',
                ['apos_evadir'], lim('vez_por_rodada'),
                'Máscara Pálida: 1x por rodada, após evadir de um monstro não épico, pode colocá-lo embaixo do baralho de monstros.',
                prerequisitos={'ator_evento': 'proprio', 'monstro_epico': False},
                efeitos=[ef('remover_monstro_baralho', destino='fundo')],
            ),
        ]),
        88600: carta([
            hab(
                'rerrolar_removendo_dado', 'Amuleto da Sorte', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Amuleto da Sorte: 1x por rodada, remova 1 dado do teste para rerrolar quantos dados quiser.',
                prerequisitos={'ator_evento': 'proprio', 'dados_min': 2},
                custos=[custo('remover_dado', 1)],
                efeitos=[ef('rerrolar_dados', quantidade='todos')],
            ),
        ]),
        565000: carta([
            hab(
                'tiro_espingarda', 'Espingarda (+5 Força)', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Espingarda: ganhe +5 Força ao atacar (2 mãos).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 2)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=5)],
            ),
            hab(
                'seis_duplo_espingarda', 'Espingarda (6 vale 2 sucessos)', 'modificador_dado',
                ['ao_atacar', 'apos_rolar_dados'], lim('ilimitado'),
                'Espingarda: cada resultado 6 ao atacar vale como 2 sucessos.',
                opcional=False,
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 2)],
                efeitos=[ef('seis_vale_dois_sucessos', tipo_acao='atacar')],
            ),
        ]),
        565002: carta([
            hab(
                'ignorar_nao_epicos', 'Manto Esfarrapado', 'passivo',
                ['ao_engajar_monstro', 'ao_ativar_monstro', 'passivo'], lim('ilimitado'),
                'Manto Esfarrapado: monstros não épicos ignoram você e não se engajam até que você os ataque ou fira.',
                opcional=False,
                prerequisitos={'monstro_epico': False},
                efeitos=[ef('ignorar_engajamento', nao_epicos=True)],
            ),
        ]),
        565003: carta([
            hab(
                'fe_restauradora', 'Amuleto de Fé', 'cura',
                ['apos_sofrer_horror'], lim('por_evento'),
                'Amuleto de Fé: após esta carta sofrer 1+ horror, você recupera 1 de sanidade.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'alvo_esta_carta': True, 'horror_min': 1},
                efeitos=[ef('curar_sanidade', quantidade=1)],
            ),
        ]),
        565004: carta([
            hab(
                'absorver_dano', 'Analgésicos', 'absorcao',
                ['ao_sofrer_dano'], lim('capacidade_carta'),
                'Analgésicos: pode alocar dano não direto nesta carta (até o limite de 2 de vida).',
                prerequisitos={'ator_evento': 'proprio', 'dano_min': 1, 'nao_direto': True, 'capacidade_dano_min': 1},
                efeitos=[ef('alocar_dano_carta', quantidade='ate_capacidade')],
            ),
        ]),
        565005: carta([
            hab(
                'acao_extra_relogio', 'Relógio de Bolso', 'passivo',
                ['durante_turno', 'passivo'], lim('vez_por_turno'),
                'Relógio de Bolso: você pode realizar 1 ação extra durante o seu turno.',
                efeitos=[ef('acao_extra', quantidade=1)],
            ),
        ]),
        565006: carta([
            hab(
                'rerrolar_um_dado', 'Pé de Coelho', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Você pode usar Pé de Coelho (1x por rodada) para rerrolar 1 dado.',
                prerequisitos={'ator_evento': 'proprio', 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade=1)],
            ),
        ]),
        565007: carta([
            hab(
                'bonus_defesa_pagina', 'Página Secreta', 'modificador_teste',
                ['ao_defender', 'antes_teste'], lim('ilimitado'),
                'Página Secreta: ganhe +2 Conhecimento ao defender (1 mão).',
                prerequisitos={'tipo_acao': 'defender'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=2)],
            ),
        ]),
        565008: carta([
            hab(
                'bonus_feitico_pergaminho', 'Pergaminho Místico', 'modificador_teste',
                ['ao_lancar_feitico', 'antes_teste'], lim('ilimitado'),
                'Pergaminho Místico: ganhe +2 Conhecimento ao lançar um feitiço.',
                prerequisitos={'tipo_acao': 'feitico'},
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=2)],
            ),
        ]),
        565009: carta([
            hab(
                'bonus_feitico_tomo', 'Tomo Místico', 'modificador_teste',
                ['ao_lancar_feitico', 'antes_teste'], lim('ilimitado'),
                'Tomo Místico: ganhe +3 Conhecimento ao lançar um feitiço (1 mão).',
                prerequisitos={'tipo_acao': 'feitico'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=3)],
            ),
        ]),
        565010: carta([
            hab(
                'bonus_analise_escritura', 'Escritura do Oculto', 'modificador_teste',
                ['ao_analisar', 'antes_teste'], lim('ilimitado'),
                'Escritura do Oculto: ganhe +2 Observação ao analisar (1 mão).',
                prerequisitos={'tipo_acao': 'analisar'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Observação', quantidade=2)],
            ),
        ]),
        565011: carta([
            hab(
                'bonus_defesa_codice', 'Códice de Outro Mundo', 'modificador_teste',
                ['ao_defender', 'antes_teste'], lim('ilimitado'),
                'Códice de Outro Mundo: ganhe +3 Conhecimento ao defender (2 mãos).',
                prerequisitos={'tipo_acao': 'defender'},
                custos=[custo('maos', 2)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=3)],
            ),
        ]),
        565012: carta([
            hab(
                'bonus_evasao_casaco', 'Casaco de Couro', 'modificador_teste',
                ['ao_evadir', 'antes_teste'], lim('ilimitado'),
                'Casaco de Couro: ganhe +1 Observação ao evadir.',
                prerequisitos={'tipo_acao': 'evadir'},
                efeitos=[ef('bonus_proficiencia', proficiencia='Observação', quantidade=1)],
            ),
        ]),
        565013: carta([
            hab(
                'somar_um_dado', 'Cigarreira da Sorte', 'modificador_dado',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Cigarreira da Sorte: 1x por rodada, pode somar +1 ao resultado de 1 dado.',
                prerequisitos={'ator_evento': 'proprio', 'dado_menor_que_6': True},
                efeitos=[ef('somar_dado', valor=1, quantidade=1)],
            ),
        ]),
        565014: carta([
            hab(
                'absorver_horror', 'Coragem Líquida', 'absorcao',
                ['ao_sofrer_horror'], lim('capacidade_carta'),
                'Coragem Líquida: pode alocar horror não direto nesta carta (até o limite de 2 de sanidade).',
                prerequisitos={'ator_evento': 'proprio', 'horror_min': 1, 'nao_direto': True, 'capacidade_horror_min': 1},
                efeitos=[ef('alocar_horror_carta', quantidade='ate_capacidade')],
            ),
        ]),
        565015: carta([
            hab(
                'bonus_analise_lupa', 'Lupa', 'modificador_teste',
                ['ao_analisar', 'antes_teste'], lim('ilimitado'),
                'Lupa: ganhe +1 Observação ao analisar (1 mão).',
                prerequisitos={'tipo_acao': 'analisar'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Observação', quantidade=1)],
            ),
        ]),
        565017: carta([
            hab(
                'curar_sanidade_grimm', 'Contos de Fadas dos Irmãos Grimm', 'cura',
                ['acao'], lim('ilimitado'),
                'Contos de Fadas dos Irmãos Grimm: ação para um investigador ou aliado no seu espaço recuperar 1 de sanidade.',
                custos=[custo('acao', 1)],
                # Decisão de Yuri, 27/12/2026: vale o inglês, "investigator or ally".
                efeitos=[ef('curar_sanidade', quantidade=1, alvo='investigador_ou_aliado_espaco')],
            ),
        ]),
        565019: carta([
            hab(
                'ataque_faca', 'Faca', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Faca: ganhe +1 Força ao atacar (1 mão).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=1)],
            ),
        ]),
        565021: carta([
            hab(
                'evitar_horror_amuleto', 'Amuleto do Símbolo Ancestral', 'prevencao',
                ['ao_sofrer_horror'], lim('vez_por_rodada'),
                'Amuleto do Símbolo Ancestral: 1x por rodada, se 2+ horrores forem causados a esta carta, evite 1 deles.',
                prerequisitos={'ator_evento': 'proprio', 'alvo_esta_carta': True, 'horror_min': 2},
                efeitos=[ef('evitar_horror', quantidade=1)],
            ),
        ]),
        565022: carta([
            hab(
                'explodir_dinamite', 'Dinamite', 'combate',
                ['ao_atacar', 'apos_rolar_dados', 'ao_falhar_teste'], lim('descartar_carta'),
                'Dinamite: durante um ataque, pode descartar para causar 5 de dano a cada monstro engajado com você.',
                prerequisitos={'tipo_acao': 'atacar', 'engajado': True},
                custos=[custo('descartar_esta', 1)],
                efeitos=[ef('causar_dano', quantidade=5, alvo='todos_engajados')],
            ),
        ]),
        565023: carta([
            hab(
                'desconto_roupas', 'Roupas Chiques', 'economia',
                ['ao_adquirir_item'], lim('vez_por_rodada'),
                'Roupas Chiques: 1x por rodada, ao adquirir um item, pague metade do preço arredondado para cima (não cumulativo).',
                prerequisitos={'ator_evento': 'proprio'},
                efeitos=[ef('desconto_item', modo='metade_cima', cumulativo=False)],
            ),
        ]),
        565024: carta([
            hab(
                'ataque_revolver_38', 'Revólver .38', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Revólver .38: ganhe +2 Força ao atacar (1 mão).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=2)],
            ),
        ]),
        565025: carta([
            hab(
                'ataque_pistola_45', 'Pistola Automática .45', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Pistola Automática .45: ganhe +3 Força ao atacar (1 mão).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 1)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=3)],
            ),
        ]),
        565026: carta([
            hab(
                'somar_um_derringer', 'Derringer .41', 'modificador_dado',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_teste'),
                'Derringer .41: durante um ataque (1 mão), pode somar +1 ao resultado de 1 dado.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'dado_menor_que_6': True},
                custos=[custo('maos', 1)],
                efeitos=[ef('somar_dado', valor=1, quantidade=1)],
            ),
        ]),
        565120: carta([
            hab(
                'evitar_dano_colete', 'Colete à Prova de Balas', 'prevencao',
                ['ao_sofrer_dano'], lim('vez_por_rodada'),
                'Colete à Prova de Balas: 1x por rodada, se 2+ danos forem causados a esta carta, evite 1 deles.',
                prerequisitos={'ator_evento': 'proprio', 'alvo_esta_carta': True, 'dano_min': 2},
                efeitos=[ef('evitar_dano', quantidade=1)],
            ),
        ]),
        565216: carta([
            hab(
                'curar_vida_kit', 'Kit de Primeiros Socorros', 'cura',
                ['acao'], lim('ilimitado'),
                'Kit de Primeiros Socorros: ação para um investigador ou aliado no seu espaço recuperar 1 de vida.',
                custos=[custo('acao', 1)],
                efeitos=[ef('curar_vida', quantidade=1, alvo='investigador_ou_aliado_espaco')],
            ),
        ]),
        565327: carta([
            hab(
                'ataque_thompson', 'Thompson .45', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Thompson .45: ganhe +5 Força ao atacar (2 mãos).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 2)],
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=5)],
            ),
        ]),
        565401: carta([
            hab(
                'rerrolar_chave_prateada', 'Chave Prateada', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Chave Prateada: 1x por rodada, em teste de Conhecimento ou Observação, rerrole quantos dados quiser.',
                prerequisitos={'ator_evento': 'proprio', 'proficiencia': ['Conhecimento', 'Observação'], 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade='todos')],
            ),
        ]),
        565518: carta([
            hab(
                'analisar_extra_estatua', 'Estátua Grotesca', 'reacao',
                ['apos_analisar'], lim('por_evento'),
                'Estátua Grotesca: após analisar, pode sofrer 1 horror para analisar outra pista.',
                prerequisitos={'ator_evento': 'proprio', 'possui_pista': True},
                custos=[custo('horror', 1)],
                efeitos=[ef('analisar_pista', quantidade=1)],
            ),
        ]),

        # ======================== FEITIÇOS (18) ========================
        37100: carta([
            hab(
                'lancar_clarividencia', 'Clarividência', 'feitico',
                ['inicio_turno'], lim('vez_por_turno'),
                'Clarividência: no início do turno (1 custo de horror), teste Conhecimento para olhar cartas do topo de baralhos de vizinhança e descartar 1 que não seja evento.',
                custos=[custo('custo_horror_feitico', 1)],
                efeitos=[ef('olhar_baralho_encontros', quantidade='igual_sucessos', descartar_nao_evento=1)],
            ),
        ]),
        45400: carta([
            hab(
                'lancar_arruinar', 'Arruinar', 'feitico',
                ['acao'], lim('ilimitado'),
                'Arruinar: ação (pode estar engajado; 1 mão, 1 horror), teste Conhecimento +1 para derrotar 1 monstro no seu espaço com vida restante <= sucessos.',
                prerequisitos={'permite_engajado': True, 'espaco_monstros_min': 1},
                custos=[custo('acao', 1), custo('maos', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('testar_e_resolver', proficiencia='Conhecimento', modificador=1, sucesso='derrotar_monstro_vida_ate_sucessos')],
            ),
        ]),
        45500: carta([
            hab(
                'lancar_atrair_monstro', 'Atrair Monstro', 'feitico',
                ['ao_ativar_monstro'], lim('vez_por_rodada'),
                'Atrair Monstro: 1x por rodada, quando um monstro não épico preparado ativar (1 horror), teste Conhecimento; se passar, mova-o 2 espaços em sua direção.',
                prerequisitos={'monstro_epico': False, 'monstro_preparado': True},
                custos=[custo('custo_horror_feitico', 1)],
                efeitos=[ef('mover_monstro', espacos=2, direcao='proprio')],
            ),
        ]),
        45600: carta([
            hab(
                'lancar_induzir_coragem', 'Induzir Coragem', 'prevencao',
                ['ao_sofrer_horror'], lim('vez_por_rodada'),
                'Induzir Coragem: 1x por rodada, quando você, outro investigador ou aliado sofrer horror (1 mão, 1 horror), teste Conhecimento para evitar horror igual aos sucessos.',
                prerequisitos={'ator_evento': 'qualquer_mapa', 'horror_min': 1},
                custos=[custo('maos', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('evitar_horror', quantidade='igual_sucessos')],
            ),
        ]),
        60000: carta([
            hab(
                'lancar_projecao_astral', 'Projeção Astral', 'feitico',
                ['acao'], lim('ilimitado'),
                'Projeção Astral: ação (2 custos de horror), teste Conhecimento; se passar, resolva uma ação adicional como se estivesse em outro espaço (sem mover).',
                custos=[custo('acao', 1), custo('custo_horror_feitico', 2)],
                efeitos=[ef('acao_extra', alcance='qualquer_espaco', sem_mover=True, sem_engajamento=True)],
            ),
        ]),
        60100: carta([
            hab(
                'associar_intuicao', 'Intuição de Caçador (Associar)', 'feitico',
                ['inicio_turno'], lim('associar_carta'),
                'Intuição de Caçador: no início do turno (1 horror), teste Conhecimento para associar esta carta a um monstro em qualquer espaço.',
                prerequisitos={'associada': False, 'mapa_monstros_min': 1},
                custos=[custo('custo_horror_feitico', 1), custo('associar_esta', 1)],
                efeitos=[ef('associar_carta', alvo='monstro_mapa')],
            ),
            hab(
                'recompensa_intuicao', 'Intuição de Caçador (Recompensa)', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Intuição de Caçador: após derrotar o monstro associado, receba o feitiço de volta e analise 1 pista.',
                opcional=False,
                prerequisitos={'associada': True},
                efeitos=[ef('retornar_carta_associada'), ef('analisar_pista', quantidade=1)],
            ),
        ]),
        88700: carta([
            hab(
                'lancar_fera_interior', 'A Fera Interior', 'feitico',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'A Fera Interior: ao atacar (1 horror), teste Conhecimento; se passar, role 5 dados em vez do acervo normal (ignora outros modificadores).',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('custo_horror_feitico', 1)],
                efeitos=[ef('substituir_acervo_dados', quantidade=5, ignora_modificadores=True)],
            ),
        ]),
        88800: carta([
            hab(
                'lancar_banimento', 'Banimento', 'feitico',
                ['durante_turno'], lim('vez_por_rodada'),
                'Banimento: 1x por rodada no seu turno (1 horror), teste Conhecimento −1 para desengajar um monstro não épico e movê-lo ao espaço instável.',
                prerequisitos={'mapa_monstros_min': 1},
                custos=[custo('custo_horror_feitico', 1)],
                efeitos=[ef('desengajar', alvo='monstro_nao_epico'), ef('mover_monstro', destino='espaco_instavel')],
            ),
        ]),
        564900: carta([
            hab(
                'lancar_nevoas', "Névoas de R'lyeh", 'substituicao_proficiencia',
                ['ao_evadir', 'antes_teste'], lim('ilimitado'),
                "Névoas de R'lyeh: ao evadir (1 horror), teste Conhecimento em vez de Observação (modificador de evasão ainda se aplica).",
                prerequisitos={'tipo_acao': 'evadir'},
                custos=[custo('custo_horror_feitico', 1)],
                efeitos=[ef('substituir_proficiencia', nova='Conhecimento', mantem_modificador_monstro=True)],
            ),
        ], related=[701400]),
        564901: carta([
            hab(
                'lancar_secagem', 'Secagem', 'feitico',
                ['acao'], lim('ilimitado'),
                'Secagem: ação (pode estar engajado; 1 horror), teste Conhecimento −1 para causar dano igual aos sucessos a um monstro no seu espaço ou adjacente.',
                prerequisitos={'permite_engajado': True, 'espaco_ou_adjacente_monstros_min': 1},
                custos=[custo('acao', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('causar_dano', quantidade='igual_sucessos', alvo='monstro_espaco_ou_adjacente')],
            ),
        ]),
        564902: carta([
            hab(
                'lancar_perda_vigor', 'Perda de Vigor', 'feitico',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Perda de Vigor: ao atacar (1 mão, 1 horror), teste Conhecimento −1 e some os sucessos ao resultado do ataque.',
                prerequisitos={'tipo_acao': 'atacar'},
                custos=[custo('maos', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('adicionar_sucessos', quantidade='sucessos_teste_conhecimento')],
            ),
        ]),
        564903: carta([
            hab(
                'lancar_protecao_pele', 'Proteção da Pele', 'prevencao',
                ['ao_sofrer_dano'], lim('vez_por_rodada'),
                'Proteção da Pele: 1x por rodada, quando você, outro investigador ou aliado sofrer dano (1 mão, 1 horror), teste Conhecimento para evitar dano igual aos sucessos.',
                prerequisitos={'ator_evento': 'qualquer_mapa', 'dano_min': 1},
                custos=[custo('maos', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('evitar_dano', quantidade='igual_sucessos')],
            ),
        ], related=[700300]),
        564904: carta([
            hab(
                'lancar_intervencao', 'Intervenção', 'suporte',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Intervenção: 1x por rodada, enquanto outro investigador em qualquer espaço resolve um teste (2 mãos, 2 horrores), teste Conhecimento −1 para somar seus sucessos ao teste dele.',
                prerequisitos={'ator_evento': 'outro'},
                custos=[custo('maos', 2), custo('custo_horror_feitico', 2)],
                efeitos=[ef('adicionar_sucessos', quantidade='sucessos_teste_conhecimento', alvo='investigador_teste')],
            ),
        ], related=[702200]),
        564905: carta([
            hab(
                'lancar_palavras_cura', 'Palavras de Cura', 'cura',
                ['acao'], lim('ilimitado'),
                'Palavras de Cura: ação (2 mãos, 1 horror), teste Conhecimento −1 para um investigador ou aliado no seu espaço recuperar vida igual aos sucessos.',
                custos=[custo('acao', 1), custo('maos', 2), custo('custo_horror_feitico', 1)],
                efeitos=[ef('curar_vida', quantidade='igual_sucessos', alvo='investigador_ou_aliado_espaco')],
            ),
        ]),
        564906: carta([
            hab(
                'lancar_viagem_astral', 'Viagem Astral', 'movimento',
                ['acao', 'ao_mover'], lim('ilimitado'),
                'Viagem Astral: em vez da ação de mover normal (1 mão, 1 horror), teste Conhecimento para mover-se (sucessos + 2) espaços.',
                custos=[custo('acao_substituicao', 1, substitui='mover'), custo('maos', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('mover', espacos='sucessos_mais_2')],
            ),
        ], related=[701600]),
        564907: carta([
            hab(
                'lancar_encontrar_portal', 'Encontrar Portal', 'movimento',
                ['acao'], lim('ilimitado'),
                'Encontrar Portal: ação (2 custos de horror), teste Conhecimento; se passar, mova-se para qualquer espaço com 1+ perdição.',
                prerequisitos={'mapa_perdicao': True},
                custos=[custo('acao', 1), custo('custo_horror_feitico', 2)],
                efeitos=[ef('mover', destino='espaco_com_perdicao')],
            ),
        ], related=[703400]),
        564908: carta([
            hab(
                'lancar_processo_alquimico', 'Processo Alquímico', 'economia',
                ['acao'], lim('ilimitado'),
                'Processo Alquímico: ação (1 horror), teste Conhecimento e receba $1 por sucesso rolado.',
                custos=[custo('acao', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('ganhar_dinheiro', quantidade='igual_sucessos')],
            ),
        ]),
        564909: carta([
            hab(
                'lancar_aprisionar', 'Aprisionar', 'feitico',
                ['acao'], lim('ilimitado'),
                'Aprisionar: ação (1 horror), escolha 1 monstro em qualquer espaço e teste Conhecimento com o modificador de evasão dele; se passar, deixe-o exausto.',
                prerequisitos={'mapa_monstros_min': 1},
                custos=[custo('acao', 1), custo('custo_horror_feitico', 1)],
                efeitos=[ef('exaurir_monstro', alvo='monstro_mapa')],
            ),
        ]),

        # ======================== ALIADOS (20) ========================
        36700: carta([
            hab(
                'exaurir_apos_dano', 'Amos Blythe', 'combate',
                ['apos_causar_dano_monstro'], lim('por_evento'),
                'Amos Blythe: após causar dano a um monstro não épico, pode sofrer 1 dano para deixá-lo exausto.',
                prerequisitos={'ator_evento': 'proprio', 'monstro_epico': False},
                custos=[custo('dano', 1)],
                efeitos=[ef('exaurir_monstro', alvo='monstro_evento')],
            ),
        ]),
        36800: carta([
            hab(
                'evitar_engajamento_movimento', 'Chuck Fergus', 'movimento',
                ['ao_mover', 'passivo'], lim('ilimitado'),
                'Chuck Fergus: durante uma ação de mover, monstros não se engajam a você (engajam ao término).',
                opcional=False,
                efeitos=[ef('ignorar_engajamento', apenas_durante_mover=True)],
            ),
        ]),
        36900: carta([
            hab(
                'dano_extra_delilah', "Delilah O'Rourke", 'combate',
                ['apos_causar_dano_monstro'], lim('por_evento'),
                "Delilah O'Rourke: após causar dano atacando, pode causar +1 dano a um monstro no seu espaço.",
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'espaco_monstros_min': 1},
                efeitos=[ef('causar_dano', quantidade=1, alvo='monstro_espaco')],
            ),
        ]),
        37000: carta([
            hab(
                'contrabandear_curiosidade', 'Nick Cutrere', 'economia',
                ['acao'], lim('ilimitado'),
                'Nick Cutrere: ação para tornar-se PROCURADO e receber 1 item de curiosidade de valor $4 ou menos.',
                custos=[custo('acao', 1), custo('receber_condicao', 1, condicao='Procurado')],
                efeitos=[ef('receber_carta', tipo_carta='item', traco='Curiosidade', custo_max=4)],
            ),
        ]),
        51300: carta([
            hab(
                'remover_perdicao_turan', 'Turan Gharabaghi', 'reacao',
                ['apos_analisar'], lim('por_evento'),
                'Turan Gharabaghi: após analisar 1+ pistas, pode remover 1 perdição do seu espaço.',
                prerequisitos={'ator_evento': 'proprio', 'espaco_perdicao_min': 1},
                efeitos=[ef('remover_perdicao', espaco='proprio', quantidade=1)],
            ),
        ]),
        64200: carta([
            hab(
                'dano_ao_sofrer_horror_feitico', 'Prudence Douglas', 'combate',
                ['apos_sofrer_horror'], lim('por_evento'),
                'Prudence Douglas: após alocar 1+ horror a esta aliada conjurando feitiço, pode causar 1 dano a um monstro no seu espaço ou adjacente.',
                prerequisitos={'ator_evento': 'proprio', 'alvo_esta_carta': True, 'tipo_acao': 'feitico', 'espaco_ou_adjacente_monstros_min': 1},
                efeitos=[ef('causar_dano', quantidade=1, alvo='monstro_espaco_ou_adjacente')],
            ),
        ]),
        88900: carta([
            hab(
                'rerrolar_olive', 'Olive McBride', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Olive McBride: 1x por rodada, rerrole quantos dados quiser; depois do teste, coloque 1 perdição no seu espaço.',
                prerequisitos={'ator_evento': 'proprio', 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade='todos'), ef('colocar_perdicao', espaco='proprio', quantidade=1, apos_teste=True)],
            ),
        ]),
        89000: carta([
            hab(
                'buscar_tomo_vitrine', 'Whitton Greene', 'economia',
                ['inicio_turno'], lim('vez_por_turno'),
                'Whitton Greene: no início do turno, pode descartar 1 item da vitrine para revelar o baralho até achar um tomo e colocá-lo na vitrine.',
                prerequisitos={'vitrine_itens_min': 1},
                custos=[custo('descartar_vitrine', 1)],
                efeitos=[ef('renovar_vitrine', busca_traco='Tomo')],
            ),
        ]),
        565700: carta([
            hab(
                'ataque_sachiko', 'Sachiko Higa', 'modificador_teste',
                ['ao_atacar', 'antes_teste'], lim('ilimitado'),
                'Sachiko Higa: ganhe +2 Força ao atacar.',
                prerequisitos={'tipo_acao': 'atacar'},
                efeitos=[ef('bonus_proficiencia', proficiencia='Força', quantidade=2)],
            ),
        ]),
        565701: carta([
            hab(
                'analisar_tetsuo', 'Tetsuo Mori', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Tetsuo Mori: após derrotar um monstro atacando, pode analisar 1 pista.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'possui_pista': True},
                efeitos=[ef('analisar_pista', quantidade=1)],
            ),
        ]),
        565702: carta([
            hab(
                'curar_zora', 'Zora Larson', 'cura',
                ['acao'], lim('ilimitado'),
                'Zora Larson: ação para um investigador ou aliado no seu espaço recuperar 1 de sanidade.',
                custos=[custo('acao', 1)],
                efeitos=[ef('curar_sanidade', quantidade=1, alvo='investigador_ou_aliado_espaco')],
            ),
        ]),
        565703: carta([
            hab(
                'feitico_lewis', 'Lewis Hayes', 'modificador_teste',
                ['ao_lancar_feitico', 'antes_teste'], lim('ilimitado'),
                'Lewis Hayes: ganhe +2 Conhecimento ao lançar um feitiço.',
                prerequisitos={'tipo_acao': 'feitico'},
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=2)],
            ),
        ]),
        565704: carta([
            hab(
                'curiosidade_leland', 'Leland Williams', 'reacao',
                ['ao_receber_carta'], lim('por_evento'),
                'Leland Williams: ao receber esta carta do baralho, receba 1 item de curiosidade.',
                opcional=False,
                prerequisitos={'ator_evento': 'proprio', 'alvo_esta_carta': True},
                efeitos=[ef('receber_carta', tipo_carta='item', traco='Curiosidade')],
            ),
        ]),
        565705: carta([
            hab(
                'remover_perdicao_jenica', 'Jenica Capra', 'reacao',
                ['apos_derrotar_monstro'], lim('por_evento'),
                'Jenica Capra: após derrotar um monstro atacando, pode remover 1 perdição do seu espaço.',
                prerequisitos={'ator_evento': 'proprio', 'tipo_acao': 'atacar', 'espaco_perdicao_min': 1},
                efeitos=[ef('remover_perdicao', espaco='proprio', quantidade=1)],
            ),
        ]),
        565706: carta([
            hab(
                'desconto_henry', 'Henry Wan', 'economia',
                ['ao_adquirir_item'], lim('vez_por_rodada'),
                'Henry Wan: 1x por rodada, ao adquirir um item, pague metade do preço arredondado para cima (não cumulativo).',
                prerequisitos={'ator_evento': 'proprio'},
                efeitos=[ef('desconto_item', modo='metade_cima', cumulativo=False)],
            ),
        ]),
        565707: carta([
            hab(
                'defesa_grace', 'Grace Bechman', 'modificador_teste',
                ['ao_defender', 'antes_teste'], lim('ilimitado'),
                'Grace Bechman: ganhe +2 Conhecimento ao defender.',
                prerequisitos={'tipo_acao': 'defender'},
                efeitos=[ef('bonus_proficiencia', proficiencia='Conhecimento', quantidade=2)],
            ),
        ]),
        565708: carta([
            hab(
                'acao_extra_gabriel_carillo', 'Gabriel Carillo', 'passivo',
                ['durante_turno', 'passivo'], lim('vez_por_turno'),
                'Gabriel Carillo: você pode realizar 1 ação extra no seu turno.',
                efeitos=[ef('acao_extra', quantidade=1)],
            ),
        ]),
        565709: carta([
            hab(
                'concentrar_delphinia', 'Delphinia Bell', 'acao',
                ['acao'], lim('ilimitado'),
                'Delphinia Bell: ação para gastar 1 espólio e concentrar-se em qualquer proficiência (mesmo acima do limite).',
                custos=[custo('acao', 1), custo('espolio', 1)],
                efeitos=[ef('concentrar', escolha='qualquer', quantidade=1, excede_limite=True)],
            ),
        ]),
        565710: carta([
            hab(
                'rerrolar_arthur', 'Arthur Johnson', 'rerrolagem',
                ['apos_rolar_dados', 'ao_falhar_teste'], lim('vez_por_rodada'),
                'Arthur Johnson: 1x por rodada, pode rerrolar 1 dado ao resolver um teste.',
                prerequisitos={'ator_evento': 'proprio', 'dados_min': 1},
                efeitos=[ef('rerrolar_dados', quantidade=1)],
            ),
        ]),
        565711: carta([
            hab(
                'dados_extras_alice', 'Alice Luxley', 'modificador_teste',
                ['antes_teste'], lim('vez_por_rodada'),
                'Alice Luxley: 1x por rodada, role 1 dado extra por pista que possuir e 1 por pista na sua vizinhança.',
                prerequisitos={'ator_evento': 'proprio', 'pistas_ou_vizinhanca_min': 1},
                efeitos=[ef('rolar_dados_extras', quantidade='pistas_proprias_mais_vizinhanca')],
            ),
        ]),
    }
