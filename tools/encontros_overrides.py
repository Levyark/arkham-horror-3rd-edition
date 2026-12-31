"""Aliases canônicos e overrides explícitos para seções idiomáticas do Bloco 2.

Mantém apenas casos genuinamente irregulares onde o parser determinístico
precisa de especificação manual exata (ex.: `concentrar [Conhecimento]` que
não é teste, `por_sucesso`, `escolha_interna`, `apostar` e alternativas
teste-vs-custo com recompensa compartilhada).
"""

# Lotes 06–07, 18–27 e 30–31. Só a cura do ramo indicado é facultativa.
# Em 31000.3 e 975200.2 o segundo benefício depende de outro pagamento.
OPTIONAL_ALLY_HEALS = {
    (61400, 3): 'passos_iniciais',
    (73700, 2): 'sempre_depois',
    (52800, 2): 'se_pagar',
    (990815, 2): 'sucesso',
    (53800, 1): 'passos_iniciais',
    (55600, 1): 'se_pagar',
    (57000, 1): 'se_pagar',
    (67500, 2): 'passos_iniciais',
    (69600, 1): 'passos_iniciais',
    (72100, 1): 'passos_iniciais',
    (31000, 3): 'passos_iniciais',
    (60300, 1): 'passos_iniciais',
    (973900, 2): 'sucesso',
    (975200, 2): 'passos_iniciais',
    (977000, 3): 'sucesso',
}

# Mapeia títulos ALL-CAPS / variantes impressas (maiúsculas) para o título
# exato em `cards` (quando diferente ou com artigo omitido/adicionado).
SPECIAL_CARD_ALIASES = {
    'ABENÇOADO': ('condicao', 'Abençoado', 589700),
    'ABEÇOADO': ('condicao', 'Abençoado', 589700),  # erro tipográfico impresso em 977300 p1
    'AMALDIÇOADO': ('condicao', 'Amaldiçoado', 589700),
    'MOTIVADO': ('condicao', 'Motivado', 103200),
    'FATIGADO': ('condicao', 'Fatigado', 103200),
    'MACULADO': ('condicao', 'Maculado', None),
    'PROCURADO': ('condicao', 'Procurado', None),
    'PACTO OBSCURO': ('condicao', 'Pacto Obscuro', None),
    'HIEROFANTE': ('especial', 'O Hierofante', 90300),
    'O HIEROFANTE': ('especial', 'O Hierofante', 90300),
    'GRIMÓRIO NEGRO': ('especial', 'Grimório Preto', 44800),
    'NOVAS .45 DE DONOHUE': ('especial', 'Novas .45 de Donohue', 44500),
    'O CÃO DE CAÇA': ('especial', 'Cão de Caça', 565615),
    'O GATO PRETO': ('especial', 'Gato Preto', 565625),
    'O OLHO BOM': ('especial', 'Olho Bom', 62302),
    'O DIÁRIO DE EBEN HALL': ('especial', 'Diário de Eben Hall', 62301),
    'A ESTRELA': ('especial', 'A Estrela', 42700),
}

# Palavras/siglas em caixa alta que são apenas texto narrativo (não cartas/condições).
IGNORE_ALL_CAPS = {
    'VIP', 'XVI', 'XVII', 'XIX', "Y'AI'NG'NGAH",
}

CONDITION_NAMES = {
    'ABENÇOADO': 'Abençoado',
    'ABEÇOADO': 'Abençoado',
    'AMALDIÇOADO': 'Amaldiçoado',
    'MOTIVADO': 'Motivado',
    'FATIGADO': 'Fatigado',
    'MACULADO': 'Maculado',
    'PROCURADO': 'Procurado',
    'PACTO OBSCURO': 'Pacto Obscuro',
}

# Overrides indexados por (tts, position_1_based).
# Cada entrada define `abertura` e `desfechos` completos (sem `None` nem `float`).
SECTION_OVERRIDES = {
    # 53000 p2 — Pensão da Ma: decisão de Yuri, 27/12/2026. Maculado é opcional e
    # a cura é de vida, como no inglês. A transcrição continua literal.
    (53000, 2): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'condicao', 'acao': 'receber', 'nome': 'Maculado'}],
                'prompt': 'Você pode ficar MACULADO para receber uma pista de sua vizinhança, e para que você ou um aliado recupere dois de vida.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Maculado'},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
                {'tipo': 'recuperar', 'vida': 2, 'sanidade': 0, 'alvo': 'voce_ou_aliado'},
            ],
            'se_recusar': [],
        },
    },
    # 60600 p2 — Clube do Tique-Taque: decisão de Yuri, 27/12/2026. O ensopado
    # recupera vida. A parte de $1 continua com sanidade.
    (60600, 2): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'recuperar', 'vida': 2, 'sanidade': 0, 'alvo': 'voce_ou_aliado'},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1}],
                'prompt': 'Você pode gastar $1 para que você ou um aliado recupere dois de sanidade.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                {'tipo': 'recuperar', 'vida': 0, 'sanidade': 2, 'alvo': 'voce_ou_aliado'},
            ],
            'se_recusar': [],
        },
    },
    # 97500 p1 — Cidade dos Gugs: decisão de Yuri, 31/12/2026. Inspecionar é
    # opcional ("Se o fizer"). O espólio vem antes da escolha.
    (97500, 1): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'espolio', 'acao': 'receber', 'quantidade': 1},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dano', 'quantidade': 1}],
                'prompt': 'Você decide inspecionar a região próxima de onde você viu o portal, apesar do calor residual.',
                'recusa': 'Não inspecionar',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dano', 'quantidade': 1},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'se_recusar': [],
        },
    },
    # 35200 p3 — A Vedra Botica de Magia: [Conhecimento] é concentração, NÃO teste!
    (35200, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'concentrar', 'habilidade': 'Conhecimento', 'quantidade': 1, 'opcional': True},
                {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': 'feitico', 'quantidade': 3},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'descricao': 'adquirir um dos feitiços revelados pela metade do preço (arredondado para baixo)'}],
                'prompt': 'Você pode adquirir um dos feitiços revelados pela metade do preço (arredondado para baixo).',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {
                    'tipo': 'carta',
                    'acao': 'adquirir_revelada',
                    'categoria': 'feitico',
                    'so_um': True,
                    'metade_preco': True,
                    'arredondamento': 'baixo',
                },
                {'tipo': 'carta', 'acao': 'restante_fundo', 'categoria': 'feitico'},
            ],
            'se_recusar': [
                {'tipo': 'carta', 'acao': 'restante_fundo', 'categoria': 'feitico'},
            ],
        },
    },
    # 32300 p2 — Biblioteca Orne: teste por sucesso (revela N feitiços)
    (32300, 2): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'teste',
                'habilidade': 'Conhecimento',
                'modificador': 0,
                'por_sucesso': True,
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': 'feitico', 'quantidade': 1, 'por_sucesso': True},
                {'tipo': 'carta', 'acao': 'receber_uma_revelada', 'categoria': 'feitico'},
                {'tipo': 'carta', 'acao': 'restante_fundo', 'categoria': 'feitico'},
            ],
            'falha': [],
        },
    },
    # 39921 p3 — Cemitério: pista + teste [Força] ($1 por sucesso)
    (39921, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'interacao': {
                'tipo': 'teste',
                'habilidade': 'Força',
                'modificador': 0,
                'por_sucesso': True,
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': 1, 'por_sucesso': True},
            ],
            'falha': [],
        },
    },
    # 961300 p1 — Docas do Rio: teste [Força] ($1 por sucesso) + sempre ESTIVADOR
    (961300, 1): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'teste',
                'habilidade': 'Força',
                'modificador': 0,
                'por_sucesso': True,
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': 1, 'por_sucesso': True},
            ],
            'falha': [],
            'sempre_depois': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'especial', 'nome': 'Estivador', 'card_tts': 43500},
            ],
        },
    },
    # 961800 p1 — Docas do Rio: teste [Força] ($1 por sucesso) + sempre efeito seguinte
    (961800, 1): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'teste',
                'habilidade': 'Força',
                'modificador': 0,
                'por_sucesso': True,
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': 1, 'por_sucesso': True},
            ],
            'falha': [],
            'sempre_depois': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'item', 'subtipo': 'comum', 'quantidade': 1},
            ],
        },
    },
    # 96600 p3 — Criptas de Zin: Teste [Determinação] OU fique FATIGADO -> receba um feitiço
    (96600, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'alternativa_teste_ou_custo',
                'habilidade': 'Determinação',
                'modificador': 0,
                'custos': [
                    {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Fatigado', 'card_tts': 103200},
                ],
                'prompt': 'Teste [Determinação] ou fique Fatigado.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'feitico', 'quantidade': 1},
            ],
            'se_pagar': [
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Fatigado', 'card_tts': 103200},
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'feitico', 'quantidade': 1},
            ],
            'falha': [],
        },
    },
    # 963600 p3 — Estação Ferroviária: adquirir item comum da vitrine OU testar [Determinação]
    (963600, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'escolha_interna',
                'opcoes': [
                    {'id': 'a', 'rotulo': 'Adquirir um item comum da vitrine'},
                    {'id': 'b', 'rotulo': 'Testar [Determinação] para ameaçar Joey, o Rato', 'habilidade': 'Determinação', 'modificador': 0},
                ],
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'opcoes': {
                'a': {
                    'passos': [
                        {'tipo': 'carta', 'acao': 'comprar', 'categoria': 'item', 'subtipo': 'comum', 'vitrine': True, 'so_um': True},
                    ],
                },
                'b': {
                    'teste': {'habilidade': 'Determinação', 'modificador': 0},
                    'sucesso': [
                        {'tipo': 'carta', 'acao': 'receber', 'categoria': 'item', 'subtipo': 'comum', 'quantidade': 1},
                    ],
                    'falha': [],
                },
            },
        },
    },
    # 963400 p3 — Estação Ferroviária: aposentar investigador OU receber um aliado
    (963400, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'escolha_interna',
                'opcoes': [
                    {'id': 'a', 'rotulo': 'Aposentar seu investigador e escolher um novo'},
                    {'id': 'b', 'rotulo': 'Recusar e continuar investigando'},
                ],
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'opcoes': {
                'a': {
                    'passos': [
                        {'tipo': 'aposentar'},
                    ],
                },
                'b': {
                    'passos': [
                        {'tipo': 'carta', 'acao': 'receber', 'categoria': 'aliado', 'quantidade': 1},
                    ],
                },
            },
        },
    },
    # 964900 p3 — La Bella Luna: jogo de azar (2 dados: 7/11 -> +$5; 2/3/12 -> -$3)
    (964900, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'nenhuma',
            },
            'desfecho_oculto': False,
        },
        'desfechos': {
            'imediato': [
                {'tipo': 'apostar', 'dados': 2, 'vitoria_valores': [7, 11], 'ganho': 5, 'derrota_valores': [2, 3, 12], 'perda': 3},
            ],
        },
    },
    # 964400 p3 — Arborizada: cesta de frutas ($1 opcional ou amaldiçoado)
    (964400, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'escolha_interna',
                'opcoes': [
                    {'id': 'a', 'rotulo': 'Comer uma fruta e pagar $1'},
                    {'id': 'b', 'rotulo': 'Comer uma fruta sem pagar'},
                ],
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'opcoes': {
                'a': {
                    'passos': [
                        {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                        {'tipo': 'recuperar', 'vida': 2, 'sanidade': 0, 'alvo': 'proprio'},
                    ],
                },
                'b': {
                    'passos': [
                        {'tipo': 'recuperar', 'vida': 2, 'sanidade': 0, 'alvo': 'proprio'},
                        {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Amaldiçoado', 'card_tts': 589700},
                    ],
                },
            },
        },
    },
    # 968500 p1 — Terror 0-2: Amaldiçoado a menos que descarte um espólio
    (968500, 1): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'espolio', 'acao': 'descartar', 'quantidade': 1}],
                'prompt': 'Descarte um espólio para evitar ficar Amaldiçoado.',
                'modo_custo': 'a_menos_que',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'espolio', 'acao': 'descartar', 'quantidade': 1},
            ],
            'se_recusar': [
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Amaldiçoado', 'card_tts': 589700},
            ],
        },
    },
    # 968500 p3 — Terror 5+: Mova perdição p/ ficha a menos que receba Pacto Obscuro + sempre descarte 2 terrores
    (968500, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'condicao', 'acao': 'receber', 'nome': 'Pacto Obscuro'}],
                'prompt': 'Receba um Pacto Obscuro para evitar mover uma perdição para a ficha do cenário.',
                'modo_custo': 'a_menos_que',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Pacto Obscuro'},
            ],
            'se_recusar': [
                {'tipo': 'perdicao', 'acao': 'mover', 'quantidade': 1, 'origem': 'espaco', 'destino': 'ficha_cenario'},
            ],
            'sempre_depois': [
                {'tipo': 'terror', 'acao': 'descartar', 'quantidade': 2, 'alvo': 'vizinhanca'},
            ],
        },
    },
    # 968100 p3 — A Vedra Botica de Magia: Gato Preto + (teste [Conhecimento] OU gaste $2) -> feitiço
    (968100, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'especial', 'nome': 'Gato Preto', 'card_tts': 565625},
            ],
            'interacao': {
                'tipo': 'alternativa_teste_ou_custo',
                'habilidade': 'Conhecimento',
                'modificador': 0,
                'custos': [
                    {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2},
                ],
                'prompt': 'Teste [Conhecimento] ou gaste $2.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'feitico', 'quantidade': 1},
            ],
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2},
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'feitico', 'quantidade': 1},
            ],
            'falha': [],
        },
    },
    # 977300 p1 — Estrada Rural: mover + ficar atrasado -> Abençoado (typo impresso "ABEÇOADO"), senão monstro
    (977300, 1): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'mover', 'destino': 'espaco_ou_rota', 'rota': 'estrada_rural', 'quantidade': 1, 'opcional': True},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'atrasado', 'acao': 'ficar'}],
                'prompt': 'Você pode ficar atrasado para atrair a abominação para longe da cidade.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'atrasado', 'acao': 'ficar'},
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Abençoado', 'card_tts': 589700},
            ],
            'se_recusar': [
                {'tipo': 'monstro', 'acao': 'aparecer', 'quantidade': 1},
            ],
        },
    },
    # 1708 p2 — Clube do Tique-Taque: teste [Influência] OU gaste $1 -> sanidade + pista
    (1708, 2): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'alternativa_teste_ou_custo',
                'habilidade': 'Influência',
                'modificador': 0,
                'custos': [
                    {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                ],
                'prompt': 'Teste [Influência] ou gaste $1.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [
                {'tipo': 'recuperar', 'vida': 0, 'sanidade': 3, 'alvo': 'voce_ou_aliado'},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                {'tipo': 'recuperar', 'vida': 0, 'sanidade': 3, 'alvo': 'voce_ou_aliado'},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'falha': [],
        },
    },
    # 28100 p1 — Yuggoth Emergente 0–1: "para comprá-la" é narrativo (não compra item da vitrine).
    (28100, 1): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2}],
                'prompt': 'Você pode gastar $2 para comprá-la.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2},
                {'tipo': 'perdicao', 'acao': 'remover', 'quantidade': 1, 'alvo': 'vizinhanca'},
            ],
            'se_recusar': [],
        },
    },
    # 34800 p3 — Igreja Sul: esticar o braço é opcional para receber Corvo Amigável.
    (34800, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [],
                'prompt': 'Você pode esticar o braço para o pássaro como uma saudação.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'carta', 'acao': 'receber', 'categoria': 'especial', 'nome': 'Corvo Amigável', 'card_tts': 44400},
            ],
            'se_recusar': [],
        },
    },
    # 60900 p3 — Prédio de Ciências: ajudar na pesquisa é opcional ($3 e fica Maculado).
    (60900, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [],
                'prompt': 'Você pode ignorar a roupa esquisita e o cabelo bagunçado dela e ajudá-la na pesquisa para receber $3.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': 3},
                {'tipo': 'condicao', 'acao': 'receber', 'nome': 'Maculado'},
            ],
            'se_recusar': [],
        },
    },
    # 50300 p3 — A Vedra Botica de Magia (Lote 02): recebe 1 feitiço; depois
    # pagar $2 pelo livro é opcional e só a compra concede 1 pista da vizinhança.
    (50300, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'carta', 'acao': 'receber', 'quantidade': 1, 'categoria': 'feitico'},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2}],
                'prompt': 'Você pode gastar $2 pela venda do livro.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 2},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'se_recusar': [],
        },
    },
    # 969000 p3 — Fartura Frenética nº 7 (5+, CardID EN 50706, Lote 09): a face EN
    # ordena "spawn one non-human monster" na falha (omitido na tradução PT-BR).
    # A transcrição PT literal permanece preservada em biblioteca.json.
    (969000, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'teste',
                'habilidade': 'Determinação',
                'modificador': -2,
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'sucesso': [],
            'falha': [
                {'tipo': 'monstro', 'acao': 'aparecer', 'quantidade': 1, 'filtro': 'nao_humano'},
            ],
            'sempre_depois': [
                {'tipo': 'terror', 'acao': 'descartar', 'quantidade': 2, 'alvo': 'vizinhanca'},
            ],
        },
    },
    # 40317 p3 — A Vedra Botica de Magia (Véu do Crepúsculo 23/24, Lote 32):
    # revela o 1º feitiço do baralho; adquiri-lo concede 1 pista da vizinhança.
    (40317, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': 'feitico', 'quantidade': 1},
            ],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'descricao': 'adquirir o feitiço revelado'}],
                'prompt': 'Você pode adquiri-lo.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'carta', 'acao': 'adquirir_revelada', 'categoria': 'feitico', 'so_um': True},
                {'tipo': 'receber_pista', 'origem': 'vizinhanca', 'quantidade': 1},
            ],
            'se_recusar': [
                {'tipo': 'carta', 'acao': 'restante_fundo', 'categoria': 'feitico'},
            ],
        },
    },
    # 64600 p3 — La Bella Luna (Centro 7/8, Lote 33): descarta $2; se descartar
    # integralmente (Guia 003 / 400.1i), rola 1 dado e recebe $ igual ao resultado.
    (64600, 3): {
        'abertura': {
            'passos_iniciais': [
                {'tipo': 'apostar', 'modo': 'descartar_e_rolar', 'custo': 2, 'dados': 1, 'ganho_por_valor': True},
            ],
            'interacao': {'tipo': 'nenhuma'},
            'desfecho_oculto': False,
        },
        'desfechos': {
            'imediato': [
                {'tipo': 'apostar', 'modo': 'descartar_e_rolar', 'custo': 2, 'dados': 1, 'ganho_por_valor': True},
            ],
        },
    },
    # 65200 p3 — La Bella Luna (Centro 1/2, Lote 33): pode gastar $1 para rolar
    # 3 dados; exatamente 2 iguais -> +$3; 3 iguais -> +$7 (EN: "gain $7 instead").
    (65200, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1}],
                'prompt': 'Você pode gastar $1 para apostar.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                {'tipo': 'apostar', 'modo': 'iguais', 'dados': 3, 'ganho_par': 3, 'ganho_trinca': 7},
            ],
            'se_recusar': [],
        },
    },
    # 99700 p3 — La Bella Luna (Centro 2/2, Lote 33): pode gastar $1 para rolar
    # 4 dados; recebe $1 por dado com resultado ímpar.
    (99700, 3): {
        'abertura': {
            'passos_iniciais': [],
            'interacao': {
                'tipo': 'custo_opcional',
                'custos': [{'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1}],
                'prompt': 'Você pode gastar $1 para apostar.',
            },
            'desfecho_oculto': True,
        },
        'desfechos': {
            'se_pagar': [
                {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': 1},
                {'tipo': 'apostar', 'modo': 'impares', 'dados': 4, 'ganho_por_impar': 1},
            ],
            'se_recusar': [],
        },
    },
}
