"""Especificação declarativa canônica das 22 condições (Face e Back, incluindo ocultas)."""


def _passo(tipo, **extra):
    row = dict(tipo=tipo)
    row.update(extra)
    return row


def _faixa(minimo, maximo, passos, aviso):
    row = dict(minimo=int(minimo), passos=list(passos), aviso=aviso)
    if maximo is not None:
        row['maximo'] = int(maximo)
    return row


def _cond(tts, nome, grupo, lado_inicial, oculta, face, back, *, relacionadas=()):
    return dict(
        tts=int(tts),
        nome=nome,
        grupo=grupo,
        lado_inicial=lado_inicial,
        oculta=bool(oculta),
        lados=dict(Face=face, Back=back),
        relacionadas=sorted(set(relacionadas)),
    )


def _pacto_back():
    return dict(
        titulo='Pacto Obscuro',
        tipo='condicao',
        passivo=[],
        acerto=dict(
            tipo='rolar_dado',
            dados=1,
            dados_com_bencao_sombria=2,
            nao_e_teste=True,
            aceita_voz_mensageiro=True,
            gatilho_virar=1,
            aviso='Pacto Obscuro (Acerto): role 1 dado (2 com Benção Sombria); se tirar 1, vire esta carta.',
        ),
        gatilhos={},
    )


def _maculado_back():
    return dict(
        titulo='Maculado',
        tipo='condicao',
        passivo=[],
        acerto=dict(
            tipo='virar_carta',
            destino='Face',
            aviso='Maculado (Acerto): vire esta carta e resolva o teste de Determinação.',
        ),
        gatilhos={
            'ao_comprar_mito': dict(
                fichas=['branco', 'pista'],
                passos=[_passo('colocar_perdicao', espaco='proprio', quantidade=1)],
                aviso='Maculado: após comprar ficha em branco ou de pista, coloque 1 perdição no seu espaço.',
            ),
        },
    )


def _procurado_back():
    return dict(
        titulo='Procurado',
        tipo='condicao',
        passivo=[
            _passo('descartar_talentos_reputacao'),
            _passo('impedir_receber_reputacao'),
        ],
        acerto=dict(
            tipo='teste_faixas',
            proficiencia='Influência',
            modificador=0,
            faixas=[
                _faixa(0, 0, [_passo('virar_carta', destino='Face')], 'Procurado (falha): vire esta carta e resolva a consequência.'),
                _faixa(1, 1, [], 'Procurado (1 sucesso): mantenha esta carta.'),
                _faixa(2, None, [_passo('descartar_carta')], 'Procurado (2+ sucessos): descarte esta carta.'),
            ],
            aviso='Procurado (Acerto): teste Influência (0: vira; 1: mantém; 2+: descarta).',
        ),
        gatilhos={
            'ao_receber': dict(
                passos=[_passo('descartar_talentos_reputacao')],
                aviso='Procurado: descarte quaisquer talentos de reputação.',
            ),
        },
    )


def build_conditions(cards):
    raw = [
        # --- Abençoado / Amaldiçoado ---
        _cond(589700, 'Abençoado / Amaldiçoado', 'bencao_maldicao', 'Face', False,
            face=dict(
                titulo='Amaldiçoado',
                tipo='condicao',
                passivo=[_passo('regra_sucesso_especial', faces=[6])],
                gatilhos={
                    'apos_passar_teste': dict(passos=[_passo('descartar_carta')], aviso='Amaldiçoado: após passar no teste, descarte esta carta.'),
                    'ao_receber_condicao': dict(condicao='Abençoado', passos=[_passo('descartar_carta')], aviso='Amaldiçoado cancela com Abençoado: descarte esta carta.'),
                },
            ),
            back=dict(
                titulo='Abençoado',
                tipo='condicao',
                passivo=[_passo('regra_sucesso_especial', faces=[4, 5, 6])],
                gatilhos={
                    'apos_falhar_teste': dict(passos=[_passo('descartar_carta')], aviso='Abençoado: após falhar no teste, descarte esta carta.'),
                    'ao_receber_condicao': dict(condicao='Amaldiçoado', passos=[_passo('descartar_carta')], aviso='Abençoado cancela com Amaldiçoado: descarte esta carta.'),
                },
            ),
        ),
        # --- Motivado / Fatigado ---
        _cond(103200, 'Motivado / Fatigado', 'motivacao_fadiga', 'Face', False,
            face=dict(
                titulo='Motivado',
                tipo='condicao',
                passivo=[_passo('limite_concentracao', delta=1)],
                gatilhos={
                    'fim_turno': dict(opcional=True, requer_sem_condicao='Fatigado', passos=[_passo('virar_carta', destino='Back'), _passo('acao_extra', quantidade=1)], aviso='Motivado: no fim do turno, pode virar para Fatigado e realizar 1 ação extra.'),
                },
            ),
            back=dict(
                titulo='Fatigado',
                tipo='condicao',
                passivo=[_passo('impedir_condicao', condicao='Motivado')],
                gatilhos={
                    'ao_receber': dict(passos=[_passo('descartar_condicao', condicao='Motivado')], aviso='Fatigado: descarte Motivado (não pode ficar Motivado).'),
                    'ao_rerrolar': dict(passos=[_passo('custo_extra_remover_dado', quantidade=1)], aviso='Fatigado: ao rerrolar, remova 1 dado do teste como custo extra.'),
                    'apos_concentrar': dict(passos=[_passo('descartar_carta')], aviso='Fatigado: após realizar ação de concentrar, descarte esta carta.'),
                },
            ),
        ),
        # --- 6 Pactos Obscuros Base ---
        _cond(589801, 'O Ocaso do Mundo', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='O Ocaso do Mundo', tipo='divida', passivo=[],
                ao_virar=[_passo('colocar_perdicao', espaco='proprio', quantidade=3), _passo('descartar_carta')],
                aviso='O Ocaso do Mundo: coloque 3 perdições no seu espaço e descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(589802, 'Pacto de Sacrifício', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Pacto de Sacrifício', tipo='divida', passivo=[],
                ao_virar=[_passo('devorar', alvo='outro_investigador_mapa'), _passo('descartar_carta')],
                aviso='Pacto de Sacrifício: escolha outro investigador em qualquer espaço para ser devorado e descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(589803, 'O Preço Máximo', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='O Preço Máximo', tipo='divida', passivo=[],
                ao_virar=[_passo('devorar', alvo='proprio')],
                aviso='O Preço Máximo: você foi devorado.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(589804, 'Uma Aliança Maligna', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Uma Aliança Maligna', tipo='divida', passivo=[],
                ao_virar=[_passo('aparecer_monstro_cada_espaco_vizinhanca'), _passo('curar_todos_monstros'), _passo('monstros_engajados_atacam'), _passo('descartar_carta')],
                aviso='Uma Aliança Maligna: aparece 1 monstro em cada espaço da vizinhança; todos curam e atacam; descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(589805, 'Destino Sombrio', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Destino Sombrio', tipo='divida', passivo=[],
                ao_virar=[_passo('comprar_fichas_mito', quantidade=6), _passo('descartar_carta')],
                aviso='Destino Sombrio: pegue e resolva 6 fichas do repositório do mito e descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(589806, 'Conhecimento Proibido', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Conhecimento Proibido', tipo='divida', passivo=[],
                ao_virar=[_passo('descartar_pistas_coletivas', quantidade=3, perdicao_se_ate=1), _passo('descartar_carta')],
                aviso='Conhecimento Proibido: descarte 3 pistas coletivas (se descartar 0 ou 1, +1 perdição na ficha) e descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        # --- 2 Pactos Obscuros SOT ---
        _cond(51800, 'Espectro Tétrico', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Espectro Tétrico', tipo='monstro_condicao',
                monstro=dict(subtipo='Fantasma', vida_base=2, elite=1, ataque_proficiencia='Força', ataque_mod=-2, evasao_proficiencia='', evasao_mod=0, dano=0, horror=2, palavras_chave=['elite', 'observador'], sem_evadir=True, sem_desengajar=True, exclusivo_dono=True),
                passivo=[_passo('impedir_evadir_desengajar'), _passo('exclusivo_dono')],
                ao_virar=[_passo('engajar_no_dono')],
                aviso='Espectro Tétrico: monstro Fantasma (Vida 2+, Elite 1, Observador, Força −2, Horror 2) engajado exclusivamente a você.', gatilhos={}),
            back=_pacto_back(),
        ),
        _cond(51900, 'Praga Virulenta', 'pacto_obscuro', 'Back', True,
            face=dict(titulo='Praga Virulenta', tipo='divida', passivo=[],
                ao_virar=[_passo('sofrer_dano_horror_direto', alvo='proprio', dano=1, horror=1), _passo('sofrer_dano_horror_direto', alvo='outros_investigadores', dano=2, horror=2), _passo('descartar_carta')],
                aviso='Praga Virulenta: você sofre 1 dano direto e 1 horror direto; cada outro investigador sofre 2 danos diretos e 2 horrores diretos; descarte esta carta.', gatilhos={}),
            back=_pacto_back(),
        ),
        # --- 6 Maculados ---
        _cond(62100, 'Maculado (Impulsos Sombrios)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Impulsos Sombrios', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 0, [_passo('dano_horror_outro', dano=2, horror=2), _passo('descartar_carta')], 'Maculado (0): outro investigador sofre 2 danos e 2 horrores; descarte.'),
                    _faixa(1, 1, [_passo('dano_horror_outro', dano=1, horror=1), _passo('descartar_carta')], 'Maculado (1): outro investigador sofre 1 dano e 1 horror; descarte.'),
                    _faixa(2, None, [_passo('descartar_carta')], 'Maculado (2+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0: outro 2d/2h; 1: outro 1d/1h; 2+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        _cond(62101, 'Maculado (Má Sorte)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Má Sorte', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 1, [_passo('receber_condicao', condicao='Amaldiçoado'), _passo('descartar_carta')], 'Maculado (0–1): fique AMALDIÇOADO e descarte.'),
                    _faixa(2, None, [_passo('descartar_carta')], 'Maculado (2+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0–1: Amaldiçoado; 2+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        _cond(62102, 'Maculado (Feridas Sob a Pele)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Feridas Sob a Pele', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 0, [_passo('sofrer_dano_horror', dano=2, horror=2), _passo('descartar_carta')], 'Maculado (0): sofra 2 danos e 2 horrores; descarte.'),
                    _faixa(1, 1, [_passo('sofrer_dano_horror', dano=1, horror=1), _passo('descartar_carta')], 'Maculado (1): sofra 1 dano e 1 horror; descarte.'),
                    _faixa(2, None, [_passo('descartar_carta')], 'Maculado (2+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0: 2d/2h; 1: 1d/1h; 2+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        _cond(62103, 'Maculado (Vozes Tentadoras)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Vozes Tentadoras', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 1, [_passo('receber_condicao', condicao='Pacto Obscuro'), _passo('descartar_carta')], 'Maculado (0–1): receba um PACTO OBSCURO e descarte.'),
                    _faixa(2, None, [_passo('descartar_carta')], 'Maculado (2+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0–1: Pacto Obscuro; 2+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        _cond(62104, 'Maculado (Chamado na Escuridão)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Chamado na Escuridão', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 0, [_passo('aparecer_monstro_espaco', ataca_se_engajar=True), _passo('descartar_carta')], 'Maculado (0): aparece 1 monstro no espaço (ataca se engajar); descarte.'),
                    _faixa(1, 1, [_passo('aparecer_monstro_espaco', ataca_se_engajar=False), _passo('descartar_carta')], 'Maculado (1): aparece 1 monstro no espaço; descarte.'),
                    _faixa(2, None, [_passo('descartar_carta')], 'Maculado (2+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0: monstro ataca; 1: monstro; 2+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        _cond(62105, 'Maculado (Memória em Falha)', 'maculado', 'Back', True,
            face=dict(titulo='Maculado — Memória em Falha', tipo='teste_faixas', passivo=[],
                teste=dict(proficiencia='Determinação', modificador=0),
                faixas=[
                    _faixa(0, 0, [_passo('descartar_talento_ou_todas_concentracoes'), _passo('descartar_carta')], 'Maculado (0): descarte 1 talento (ou todas as concentrações) e descarte.'),
                    _faixa(1, 2, [_passo('descartar_todas_concentracoes'), _passo('descartar_carta')], 'Maculado (1–2): descarte todas as concentrações e descarte.'),
                    _faixa(3, None, [_passo('descartar_carta')], 'Maculado (3+): sem efeito; descarte.'),
                ],
                aviso='Maculado: teste Determinação (0: talento ou concentrações; 1–2: concentrações; 3+: sem efeito) e descarte.', gatilhos={}),
            back=_maculado_back(),
        ),
        # --- 6 Procurados ---
        _cond(27500, 'Procurado (Espancado)', 'procurado', 'Back', True,
            face=dict(titulo='Espancado', tipo='imediato', passivo=[],
                ao_virar=[_passo('sofrer_dano', quantidade=2), _passo('descartar_carta')],
                aviso='Espancado: sofra 2 danos e descarte esta carta.', gatilhos={}),
            back=_procurado_back(),
        ),
        _cond(27600, 'Procurado (Detido)', 'procurado', 'Back', True,
            face=dict(titulo='Detido', tipo='imediato', passivo=[],
                ao_virar=[_passo('ficar_atrasado'), _passo('descartar_carta')],
                aviso='Detido: fique atrasado e descarte esta carta.', gatilhos={}),
            back=_procurado_back(),
        ),
        _cond(27700, 'Procurado (Desarmado)', 'procurado', 'Back', True,
            face=dict(titulo='Desarmado', tipo='imediato', passivo=[],
                ao_virar=[_passo('descartar_arma_nao_curiosidade'), _passo('descartar_carta')],
                aviso='Desarmado: descarte 1 arma que não seja de curiosidade e descarte esta carta.', gatilhos={}),
            back=_procurado_back(),
        ),
        _cond(27800, 'Procurado (Assustado)', 'procurado', 'Back', True,
            face=dict(titulo='Assustado', tipo='persistente',
                passivo=[_passo('penalidade_proficiencia_escolhida', delta=-1)],
                ao_virar=[_passo('escolher_proficiencia_penalizada')],
                acerto=dict(tipo='descartar_exceto_fase_virada', passos=[_passo('descartar_carta')],
                    aviso='Assustado (Acerto): descarte esta carta (não resolve na fase em que foi virada).'),
                aviso='Assustado: escolha 1 proficiência para rolar −1 dado até o próximo Acerto de Contas.', gatilhos={}),
            back=_procurado_back(),
        ),
        _cond(27900, 'Procurado (Abalado)', 'procurado', 'Back', True,
            face=dict(titulo='Abalado', tipo='imediato', passivo=[],
                ao_virar=[_passo('descartar_todo_dinheiro'), _passo('descartar_carta')],
                aviso='Abalado: descarte todo o seu dinheiro e descarte esta carta.', gatilhos={}),
            back=_procurado_back(),
        ),
        _cond(28000, 'Procurado (Perseguidor Vingativo)', 'procurado', 'Back', True,
            face=dict(titulo='Perseguidor Vingativo', tipo='monstro_condicao',
                monstro=dict(subtipo='Humano', vida_base=3, elite=0, ataque_proficiencia='Força', ataque_mod=0, evasao_proficiencia='Observação', evasao_mod=-2, dano=2, horror=0, palavras_chave=[]),
                passivo=[_passo('descartar_se_nao_engajado')],
                ao_virar=[_passo('engajar_no_dono')],
                gatilhos={'ao_desengajar': dict(passos=[_passo('descartar_carta')], aviso='Perseguidor Vingativo: se não estiver engajado a um investigador, descarte esta carta.')},
                aviso='Perseguidor Vingativo: monstro Humano (Vida 3, Força 0, Observação −2, 2 danos) engajado a você.'),
            back=_procurado_back(),
        ),
    ]

    out = {str(entry['tts']): entry for entry in raw}
    expected = {int(k) for k, c in cards.items() if c['kind'] == 'condição'}
    if set(map(int, out)) != expected or len(out) != 22:
        raise ValueError(f'Cobertura inválida de condições: {sorted(expected ^ set(map(int, out)))}')
    for tts_s, entry in out.items():
        c = cards[tts_s]
        if c.get('initialSide', 'Face') != entry['lado_inicial']:
            raise ValueError(f'lado_inicial divergente em condição {tts_s}: {entry["lado_inicial"]} != {c.get("initialSide", "Face")}')
    return out
