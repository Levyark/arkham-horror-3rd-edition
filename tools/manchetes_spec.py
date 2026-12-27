"""Especificação declarativa canônica das 47 manchetes (28 base + 4 rumores base + 15 expansões)."""


def _p(tipo, **extra):
    row = dict(tipo=tipo)
    row.update(extra)
    return row


def _fx(minimo, maximo, passos, aviso):
    row = dict(minimo=int(minimo), passos=list(passos), aviso=aviso)
    if maximo is not None:
        row['maximo'] = int(maximo)
    return row


def _m(tts, nome, deck, categoria, *, rumor=False, passos=(), escolhas=(), teste=None, faixas=(), passivo=(), acerto=None, aviso=''):
    row = dict(
        tts=int(tts),
        nome=nome,
        deck=deck,
        categoria=categoria,
        rumor=bool(rumor),
        passos=list(passos),
        escolhas=list(escolhas),
        faixas=list(faixas),
        passivo=list(passivo),
        aviso=aviso,
    )
    if teste is not None:
        row['teste'] = dict(teste)
    if acerto is not None:
        row['acerto'] = dict(acerto)
    return row


def build_headlines(cards):
    B = 'Manchetes'
    C = 'Manchetes (CdN)'
    S = 'Manchetes (SOT)'
    D = 'Manchetes (SdO)'

    raw = [
        # ==================== 28 COMUNS BASE ====================
        _m(589900, 'Mágico faz desaparecer coelho, e a si mesmo', B, 'imediato',
            passos=[_p('desengajar_todos', exaurir=False), _p('mover', destino='espaco_instavel')],
            aviso='Desengaje de todos os monstros (sem exauri-los) e mova-se para o espaço instável.'),
        _m(589901, 'Problemas no simpósio', B, 'condicional',
            passos=[_p('se_possui_pista', minimo=1, entao=[_p('receber_condicao', condicao='Amaldiçoado')])],
            aviso='Se você tiver 1 ou mais pistas, fique AMALDIÇOADO.'),
        _m(589902, 'Só podemos culpar a nós mesmos', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='pacto', label='Receber Pacto Obscuro', passos=[_p('receber_condicao', condicao='Pacto Obscuro')]),
                dict(id='perdicao', label='Colocar 2 perdições', passos=[_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=2)]),
            ],
            aviso='Coloque 2 perdições no seu espaço (ou vizinhança adjacente se estiver em rua), a menos que receba um PACTO OBSCURO.'),
        _m(589903, 'O assim chamado faraó palestra em Cambridge', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='pacto', label='Receber Pacto Obscuro', passos=[_p('receber_condicao', condicao='Pacto Obscuro')]),
                dict(id='dano_horror', label='Sofrer 3 danos e 3 horrores', passos=[_p('sofrer_dano_horror', dano=3, horror=3)]),
            ],
            aviso='Sofra 3 danos e 3 horrores, a menos que receba um PACTO OBSCURO.'),
        _m(589904, 'Cai o pano para Arkham', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='perdicao', label='Colocar 2 perdições', passos=[_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=2)]),
                dict(id='horror', label='Sofrer 3 horrores', passos=[_p('sofrer_horror', quantidade=3)]),
            ],
            aviso='Sofra 3 horrores, a menos que coloque 2 perdições no seu espaço (ou vizinhança adjacente).'),
        _m(589905, 'Preso justiceiro da Zona Norte', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='dano_horror', label='Sofrer 2 danos e 2 horrores', passos=[_p('sofrer_dano_horror', dano=2, horror=2)]),
                dict(id='maldicao', label='Ficar AMALDIÇOADO', passos=[_p('receber_condicao', condicao='Amaldiçoado')]),
            ],
            aviso='Escolha: sofra 2 danos e 2 horrores OU fique AMALDIÇOADO.'),
        _m(589908, 'Para que continuar?', B, 'imediato',
            passos=[_p('rolar_dado_dividir_dano_horror', dados=1, nao_e_teste=True)],
            aviso='Role 1 dado (não é um teste) e divida o resultado entre dano e horror.'),
        _m(589909, 'Cientistas perplexos com as estrelas', B, 'por_cada_possuido',
            passos=[_p('por_cada_carta', tipo_carta='Feitiço', senao_sofrer='horror_1')],
            aviso='Para cada feitiço que você tiver, sofra 1 horror, a menos que descarte o feitiço.'),
        _m(589912, 'Arrombamento na Sociedade Histórica', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='perdicao', label='Colocar 1 perdição', passos=[_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=1)]),
                dict(id='dano_horror', label='Sofrer 2 danos e 2 horrores', passos=[_p('sofrer_dano_horror', dano=2, horror=2)]),
            ],
            aviso='Sofra 2 danos e 2 horrores, a menos que coloque 1 perdição no seu espaço (ou vizinhança adjacente).'),
        _m(589913, 'Onirólogo encontrado morto', B, 'teste_evitar',
            teste=dict(proficiencia='Determinação', modificador=0, evitar='horror', base=3),
            aviso='Teste Determinação. Sofra 3 horrores; evite 1 horror para cada sucesso.'),
        _m(589914, 'Surto de ataques de animais selvagens', B, 'imediato',
            passos=[_p('escolher_monstro_nao_epico_sofrer_vida_e_derrotar')],
            aviso='Escolha 1 monstro não épico em qualquer espaço: sofra dano igual à vida restante dele e derrote-o.'),
        _m(589915, 'Polícia: faça o seu trabalho', B, 'contagem',
            passos=[_p('por_contagem', fonte='pistas_vizinhanca', efeito='dano_ou_horror')],
            aviso='Para cada pista na sua vizinhança, sofra 1 dano ou 1 horror.'),
        _m(589916, 'Manicômio superlotado', B, 'contagem',
            passos=[_p('por_contagem', fonte='perdicao_espaco', efeito='horror')],
            aviso='Sofra 1 horror para cada perdição no seu espaço.'),
        _m(589917, 'Avistamentos inexplicáveis perto do rio', B, 'contagem',
            passos=[_p('por_contagem', fonte='perdicao_espaco', efeito='dano')],
            aviso='Sofra 1 dano para cada perdição no seu espaço.'),
        _m(589918, 'Desfile espontâneo bloqueia a Rua Principal', B, 'contagem',
            passos=[_p('por_contagem', fonte='monstros_vizinhanca', efeito='horror')],
            aviso='Sofra 1 horror para cada monstro na sua vizinhança.'),
        _m(589919, 'Pegadas estranhas encontradas', B, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('aparecer_monstro', destino='espaco_instavel')], '0: aparece 1 monstro no espaço instável.'),
                _fx(1, 2, [_p('ganhar_espolio', quantidade=1), _p('aparecer_monstro', destino='espaco_instavel')], '1–2: receba 1 espólio e aparece 1 monstro no espaço instável.'),
                _fx(3, None, [_p('ganhar_espolio', quantidade=1)], '3+: receba 1 espólio.'),
            ],
            aviso='Teste Determinação (0: monstro instável; 1–2: espólio + monstro; 3+: espólio).'),
        _m(589920, 'Toque de recolher estabelecido', B, 'contagem',
            passos=[_p('por_contagem', fonte='monstros_vizinhanca', efeito='dano')],
            aviso='Sofra 1 dano para cada monstro na sua vizinhança.'),
        _m(589921, 'Mistério do homem mascarado', B, 'imediato',
            passos=[_p('aparecer_monstro', destino='outro_investigador_mapa')],
            aviso='Escolha outro investigador em qualquer espaço e faça aparecer 1 monstro lá.'),
        _m(589922, 'Atividade ocultista ameaça cidade', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='perdicao', label='Colocar 1 perdição', passos=[_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=1)]),
                dict(id='monstro', label='Fazer aparecer 1 monstro', passos=[_p('aparecer_monstro', destino='proprio')]),
            ],
            aviso='Escolha: coloque 1 perdição no seu espaço (ou vizinhança adjacente) OU faça aparecer 1 monstro no seu espaço.'),
        _m(589923, 'Ladrões de bolsa perseguidos', B, 'escolha_ou_custo',
            escolhas=[
                dict(id='descartar', label='Descartar 1 item', passos=[_p('descartar_item', quantidade=1)]),
                dict(id='dano', label='Sofrer 2 danos', passos=[_p('sofrer_dano', quantidade=2)]),
            ],
            aviso='Sofra 2 de dano, a menos que descarte 1 item.'),
        _m(589924, 'Presos arrombadores da cidade grande?', B, 'por_cada_possuido',
            passos=[_p('por_cada_carta', tipo_carta='Item', senao_sofrer='dano_1')],
            aviso='Para cada item que você tiver, sofra 1 dano, a menos que descarte o item.'),
        _m(589925, 'Livros banidos em circulação', B, 'por_cada_possuido',
            passos=[_p('por_cada_carta', tipo_carta='Pista', senao_sofrer='horror_1')],
            aviso='Para cada pista que você tiver, sofra 1 horror, a menos que descarte a pista.'),
        _m(589926, 'Terrores noturnos aterrorizam à noite', B, 'teste_evitar',
            teste=dict(proficiencia='Determinação', modificador=0, evitar='dano', base=3),
            aviso='Teste Determinação. Sofra 3 de dano; evite 1 dano para cada sucesso.'),
        _m(589927, 'Cidadãos consternados se reúnem', B, 'teste_faixas',
            teste=dict(proficiencia='Influência', modificador=0),
            faixas=[
                _fx(0, 0, [_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=1)], '0: coloque 1 perdição no seu espaço (ou vizinhança adjacente).'),
                _fx(1, 2, [_p('receber_carta', tipo_carta='aliado'), _p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=1)], '1–2: receba 1 aliado e coloque 1 perdição.'),
                _fx(3, None, [_p('receber_carta', tipo_carta='aliado')], '3+: receba 1 aliado.'),
            ],
            aviso='Teste Influência (0: perdição; 1–2: aliado + perdição; 3+: aliado).'),
        _m(589928, 'Líderes da igreja abençoam cidade', B, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('aparecer_monstro', destino='proprio')], '0: aparece 1 monstro no seu espaço.'),
                _fx(1, 2, [_p('receber_condicao', condicao='Abençoado'), _p('aparecer_monstro', destino='proprio')], '1–2: fique ABENÇOADO e aparece 1 monstro no seu espaço.'),
                _fx(3, None, [_p('receber_condicao', condicao='Abençoado')], '3+: fique ABENÇOADO.'),
            ],
            aviso='Teste Determinação (0: monstro; 1–2: Abençoado + monstro; 3+: Abençoado).'),
        _m(589929, 'Fraudulência mística', B, 'teste_simples',
            teste=dict(proficiencia='Determinação', modificador=-1),
            faixas=[
                _fx(0, 0, [_p('colocar_perdicao', espaco='proprio_ou_vizinhanca_adjacente', quantidade=1)], 'Falha: coloque 1 perdição no seu espaço (ou vizinhança adjacente).'),
                _fx(1, None, [], 'Sucesso: sem efeito.'),
            ],
            aviso='Teste Determinação −1; se falhar, coloque 1 perdição no seu espaço (ou vizinhança adjacente).'),
        _m(589930, 'Mistério no Museu do Miskatonic', B, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('receber_condicao', condicao='Amaldiçoado')], '0: fique AMALDIÇOADO.'),
                _fx(1, 2, [_p('receber_carta', tipo_carta='item', traco='Curiosidade'), _p('receber_condicao', condicao='Amaldiçoado')], '1–2: receba 1 curiosidade e fique AMALDIÇOADO.'),
                _fx(3, None, [_p('receber_carta', tipo_carta='item', traco='Curiosidade')], '3+: receba 1 curiosidade.'),
            ],
            aviso='Teste Determinação (0: Amaldiçoado; 1–2: curiosidade + Amaldiçoado; 3+: curiosidade).'),
        _m(589931, 'Tesouro “amaldiçoado” traz dinheiro e problemas', B, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('receber_condicao', condicao='Amaldiçoado')], '0: fique AMALDIÇOADO.'),
                _fx(1, 2, [_p('ganhar_dinheiro', quantidade=3), _p('receber_condicao', condicao='Amaldiçoado')], '1–2: receba $3 e fique AMALDIÇOADO.'),
                _fx(3, None, [_p('ganhar_dinheiro', quantidade=3)], '3+: receba $3.'),
            ],
            aviso='Teste Determinação (0: Amaldiçoado; 1–2: $3 + Amaldiçoado; 3+: $3).'),

        # ==================== 4 RUMORES BASE ====================
        _m(589906, 'Lua cheia ligada a comportamento aberrante', B, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            acerto=dict(
                tipo='todos_testam_depois_pista',
                proficiencia='Determinação',
                modificador=0,
                falha=[_p('sofrer_horror', quantidade=2)],
                descartar_custo=dict(tipo='pista', quantidade=1, coletivo=True),
                aviso='Lua Cheia (Acerto): cada investigador testa Determinação (falha: 2 horrores); depois, qualquer um pode gastar 1 pista para descartar.',
            ),
            aviso='Rumor — Lua Cheia: no Acerto, todos testam Determinação (falha: 2 horrores) e 1 pista pode descartar o rumor.'),
        _m(589907, 'Greve dos caminhoneiros gera escassez', B, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            passivo=[_p('acrescimo_preco_vitrine', quantidade=2)],
            teste=dict(proficiencia='Influência', modificador=-1, momento='antes_adquirir_item', efeito='ignorar_na_rodada'),
            aviso='Rumor — Greve dos Caminhoneiros: itens na vitrine custam +$2 (teste Influência −1 antes de comprar para ignorar na rodada).'),
        _m(589910, 'Cometa inesperado se aproxima', B, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            acerto=dict(
                tipo='pista_ou_perdicao_explosao',
                descartar_custo=dict(tipo='pista', quantidade=1, coletivo=True),
                limite_perdicoes=3,
                ao_atingir=[_p('explosao_de_portais'), _p('descartar_rumor')],
                aviso='Cometa Inesperado (Acerto): qualquer investigador pode gastar 1 pista para descartar; senão +1 perdição aqui (com 3, explosão de portais e descarta).',
            ),
            aviso='Rumor — Cometa Inesperado: no Acerto, gaste 1 pista para descartar ou +1 perdição na carta (com 3, explosão de portais).'),
        _m(589911, 'Astrônomos frenéticos com alinhamento estelar', B, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            acerto=dict(
                tipo='todos_testam_depois_pista',
                proficiencia='Determinação',
                modificador=0,
                falha=[_p('colocar_perdicao', espaco='proprio', quantidade=1)],
                descartar_custo=dict(tipo='pista', quantidade=1, coletivo=True),
                aviso='Astrônomos Frenéticos (Acerto): cada investigador testa Determinação (falha: +1 perdição no espaço); depois, qualquer um pode gastar 1 pista para descartar.',
            ),
            aviso='Rumor — Astrônomos Frenéticos: no Acerto, todos testam Determinação (falha: +1 perdição) e 1 pista pode descartar o rumor.'),

        # ==================== 7 MANCHETES (CdN) ====================
        _m(41500, 'Gangues de rua chegam em Arkham', C, 'teste_faixas',
            teste=dict(proficiencia='Força', modificador=0),
            faixas=[
                _fx(0, 0, [_p('receber_condicao', condicao='Procurado')], '0: torne-se PROCURADO.'),
                _fx(1, 2, [_p('receber_condicao', condicao='Procurado'), _p('receber_carta', tipo_carta='item', traco='Comum')], '1–2: torne-se PROCURADO e receba 1 item comum.'),
                _fx(3, None, [_p('receber_carta', tipo_carta='item', traco='Comum')], '3+: receba 1 item comum.'),
            ],
            aviso='Teste Força (0: Procurado; 1–2: Procurado + item comum; 3+: item comum).'),
        _m(41600, 'Todos os caminhos levam a Arkham!', C, 'teste_faixas',
            teste=dict(proficiencia='Observação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('desengajar_todos', exaurir=False), _p('mover', destino='espaco_instavel')], '0: desengaje de todos e mova-se para o espaço instável.'),
                _fx(1, 2, [_p('desengajar_todos', exaurir=False), _p('mover', destino='espaco_instavel'), _p('fazer_aparecer_pista', quantidade=1)], '1–2: desengaje, mova-se ao espaço instável e faça aparecer 1 pista.'),
                _fx(3, None, [_p('fazer_aparecer_pista', quantidade=1)], '3+: faça aparecer 1 pista.'),
            ],
            aviso='Teste Observação (0: instável; 1–2: instável + pista; 3+: pista).'),
        _m(41700, 'Luzes estranhas em noites estranhas', C, 'teste_faixas',
            teste=dict(proficiencia='Conhecimento', modificador=0),
            faixas=[
                _fx(0, 0, [_p('sofrer_horror', quantidade=2)], '0: sofra 2 horrores.'),
                _fx(1, 2, [_p('sofrer_horror', quantidade=2), _p('receber_carta', tipo_carta='feitiço')], '1–2: sofra 2 horrores e receba 1 feitiço.'),
                _fx(3, None, [_p('receber_carta', tipo_carta='feitiço')], '3+: receba 1 feitiço.'),
            ],
            aviso='Teste Conhecimento (0: 2 horrores; 1–2: 2 horrores + feitiço; 3+: feitiço).'),
        _m(41800, 'Policial detecta atos covardes', C, 'condicional',
            passos=[_p('se_vizinhanca_pistas', minimo=1, entao=[_p('receber_condicao', condicao='Procurado')])],
            aviso='Se houver 1 ou mais pistas em sua vizinhança, torne-se PROCURADO.'),
        _m(41900, 'Convergência planetária próxima', C, 'imediato',
            passos=[_p('comprar_fichas_mito', quantidade=2)],
            aviso='Pegue e resolva 2 fichas adicionais do repositório do mito.'),
        _m(42000, 'Algo podre em Arkham', C, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            acerto=dict(
                tipo='monstro_ou_cancelar',
                efeito=[_p('aparecer_monstro')],
                cancelar_custo=dict(tipo='dano_e_horror', dano=1, horror=1, coletivo=True),
                aviso='Algo Podre em Arkham (Acerto): aparece 1 monstro; qualquer investigador pode sofrer 1 dano e 1 horror para cancelar.',
            ),
            aviso='Rumor — Algo Podre em Arkham: no Acerto, aparece 1 monstro (1 dano + 1 horror cancela).'),
        _m(42100, 'Ações gaguejam e os bancos murmuram', C, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True), _p('descartar_item_vitrine', criterio='maior_valor')],
            passivo=[_p('reduzir_vitrine', quantidade=1)],
            aviso='Rumor — Ações Gaguejam: descarte o item de maior valor na vitrine; tamanho da vitrine reduzido em 1.'),

        # ==================== 4 MANCHETES (SOT) ====================
        _m(59600, 'O clima continua mais para o ensolarado', S, 'condicional',
            passos=[_p('se_sem_perdicao_espaco', entao=[_p('ficar_atrasado')])],
            aviso='Se não houver perdição no seu espaço, fique atrasado.'),
        _m(59700, 'O eclipse lunar se aproxima', S, 'escolha_ou_custo',
            escolhas=[
                dict(id='feitico', label='Descartar 1 feitiço', passos=[_p('descartar_feitico', quantidade=1)]),
                dict(id='maculado', label='Ficar MACULADO', passos=[_p('receber_condicao', condicao='Maculado')]),
            ],
            aviso='Fique MACULADO, a menos que descarte 1 feitiço.'),
        _m(59800, 'Gado intimidado pelos coiotes', S, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('receber_condicao', condicao='Maculado')], '0: fique MACULADO.'),
                _fx(1, 2, [_p('receber_condicao', condicao='Maculado'), _p('concentrar', quantidade=2, excede_limite=True)], '1–2: fique MACULADO e concentre-se até 2 vezes (acima do limite).'),
                _fx(3, None, [_p('concentrar', quantidade=2, excede_limite=True)], '3+: concentre-se até 2 vezes (acima do limite).'),
            ],
            aviso='Teste Determinação (0: Maculado; 1–2: Maculado + até 2 concentrações; 3+: até 2 concentrações).'),
        _m(59900, 'Varíola paralisa porto', S, 'rumor', rumor=True,
            passos=[_p('adicionar_ao_codice', descartar_outros_rumores=True)],
            passivo=[_p('reduzir_vida_maxima_todos', quantidade=1)],
            acerto=dict(
                tipo='dano_descartar_rumor',
                descartar_custo=dict(tipo='dano', quantidade=3, coletivo=True),
                aviso='Varíola Paralisa Porto (Acerto): qualquer investigador pode sofrer 3 danos para descartar esta carta.',
            ),
            aviso='Rumor — Varíola Paralisa Porto: vida máxima de todos reduzida em 1 (no Acerto, 3 danos descartam).'),

        # ==================== 4 MANCHETES (SdO) ====================
        _m(75100, 'Briga de felinos ferais em Monte French', D, 'condicional',
            passos=[_p('se_monstros_vizinhanca', minimo=1, entao=[_p('receber_condicao', condicao='Fatigado')])],
            aviso='Se houver algum monstro em sua vizinhança, fique FATIGADO.'),
        _m(75200, 'Líder da comunidade pede compaixão', D, 'teste_simples',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('receber_condicao', condicao='Fatigado')], 'Falha: fique FATIGADO.'),
                _fx(1, None, [_p('receber_condicao', condicao='Motivado')], 'Sucesso: fique MOTIVADO.'),
            ],
            aviso='Teste Determinação: sucesso fica MOTIVADO; falha fica FATIGADO.'),
        _m(75300, 'Falecidos, mas não esquecidos', D, 'teste_faixas',
            teste=dict(proficiencia='Determinação', modificador=0),
            faixas=[
                _fx(0, 0, [_p('sofrer_horror', quantidade=2)], '0: sofra 2 horrores.'),
                _fx(1, 2, [_p('sofrer_horror', quantidade=2), _p('receber_condicao', condicao='Motivado')], '1–2: sofra 2 horrores e fique MOTIVADO.'),
                _fx(3, None, [_p('receber_condicao', condicao='Motivado')], '3+: fique MOTIVADO.'),
            ],
            aviso='Teste Determinação (0: 2 horrores; 1–2: 2 horrores + Motivado; 3+: Motivado).'),
        _m(75400, 'Discussão acalorada sobre carcaça', D, 'escolha_ou_custo',
            escolhas=[
                dict(id='concentracao', label='Descartar 1 concentração', passos=[_p('descartar_concentracao', quantidade=1)]),
                dict(id='monstro', label='Aparecer monstro não humano', passos=[_p('aparecer_monstro', nao_humano=True)]),
            ],
            aviso='Faça aparecer 1 monstro não humano, a menos que descarte 1 ficha de concentração.'),
    ]

    out = {str(entry['tts']): entry for entry in raw}
    expected = {int(k) for k, c in cards.items() if c['kind'] == 'manchete'}
    if set(map(int, out)) != expected or len(out) != 47:
        raise ValueError(f'Cobertura inválida de manchetes: {sorted(expected ^ set(map(int, out)))}')
    # Conferir que as 28 manchetes com ops coincidem em proficiência/modificador
    for tts_s, entry in out.items():
        c = cards[tts_s]
        ops = c.get('ops')
        if ops and ops[0].get('op') == 'test':
            if not entry.get('teste'):
                raise ValueError(f'Manchete {tts_s} tem teste em ops mas não na spec')
            if entry['teste']['proficiencia'] != ops[0]['skill']:
                raise ValueError(f'Proficiência divergente em manchete {tts_s}')
            if entry['teste']['modificador'] != ops[0].get('mod', 0):
                raise ValueError(f'Modificador divergente em manchete {tts_s}')
    return out
