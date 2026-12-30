"""Especificação canônica e grafos de movimento do Orquestrador Universal (Fase 1).

Agrega:
- Fases oficiais do jogo (`acoes`, `monstros`, `encontros`, `mito`)
- Modos de execução (`manual` assistido e `automatico` experimental)
- Grafos bidirecionais exatos dos 13 cenários (espaços internos de vizinhança,
  ruas/portais/caminhos numerados e rotas de viagem do mesmo tipo conectadas entre si,
  conforme regra oficial "Movimento de Monstros e Rotas de Viagem").
"""

import re

FASES = ['acoes', 'monstros', 'encontros', 'mito']

MANUAL_WINDOWS = {
    'acao',
    'durante_turno',
    'ao_mover',
    'ao_atacar',
    'antes_atacar',
    'ao_evadir',
    'ao_defender',
    'ao_analisar',
    'ao_trocar',
    'ao_lancar_feitico',
    'antes_teste',
    'apos_rolar_dados',
    'ao_falhar_teste',
    'ao_sofrer_dano',
    'ao_sofrer_horror',
}

PROJECAO_ACERVO_VERSAO = 1
PROJECAO_MANIPULACAO_VERSAO = 1

SKILLS = ('Força', 'Observação', 'Determinação', 'Influência', 'Conhecimento')

TEST_PREP_WINDOWS = {
    'antes_teste',
    'antes_atacar',
    'ao_atacar',
    'ao_evadir',
    'ao_defender',
    'ao_analisar',
    'ao_lancar_feitico',
    'fase_encontros',
    'passivo',
}

TEST_CATEGORIES = {
    'modificador_teste',
    'modificador_dado',
    'substituicao_proficiencia',
    'rerrolagem',
}

TEST_CLAUSE_EFFECT_TYPES = {
    'bonus_proficiencia',
    'rolar_dados_extras',
    'somar_dado',
    'mudar_dado',
    'substituir_proficiencia',
    'seis_vale_dois_sucessos',
    'adicionar_sucessos',
    'regra_sucesso_especial',
    'tabela_luvas_boxe',
    'rerrolar_dados',
    'modificar_proficiencia_base',
    'tratar_modificador_monstro',
    'substituir_acervo_dados',
}

STAT_LINE_RE = re.compile(r'^(?:(?:Custo|Mãos|Vida|Sanidade)\s*:?\s*[\d$]+\s*(?:[·•|]\s*)?)+$')
NO_DISCARD_RE = re.compile(r'não pode ser descartad|nunca é descartad', re.I)

UMORDHOTH_SPAWN_ENRICH = {
    10: {
        565608: {'entregar_lider': True},
        953100: {'engajado_investigador': True},
    },
    11: {
        590913: {'espaco_spawn': 'Morro do Carrasco'},
    },
    13: {
        952200: {'engajado_investigador': True},
    },
    14: {
        953800: {'espaco_spawn': 'Delegacia de Polícia'},
    },
    15: {
        953500: {'espaco_spawn': 'Cemitério'},
    },
    16: {
        952000: {'espaco_spawn': 'Hospital de Sta. Maria'},
    },
    17: {
        953900: {'espaco_spawn': 'Sociedade Histórica'},
    },
}

CARD_MOD_OVERRIDES = {
    701000: {'mov_gratis': 3},       # Gabriel
    704400: {'mov_gratis': 3},       # Motocicleta
    36800: {'ignora_monstro_mov': True},   # Chuck Fergus
    45200: {'ignora_monstro_rua': True},   # Mapa de Arkham
    565002: {'nao_engaja': True},    # Manto Esfarrapado
    713100: {'nao_engaja': True},    # Discreta
    565708: {'acoes_extra': 1},      # Gabriel Carillo
    43700: {'acoes_extra': 1},       # Leo de Luca
    705100: {'troca_vizinhanca': True},    # Duque
    991200: {'ataque_adjacente': True},    # Arpão (bem inicial)
    62306: {'ataque_adjacente': True},     # Arpão (especial)
    706900: {'melodia_cativante': True, 'defender_engajado': True},  # Melodia Cativante
}

MODOS = {
    'manual': {
        'id': 'manual',
        'nome': 'Modo Manual (Padrão v1.1)',
        'descricao': 'Mantém o funcionamento exato da Release 1.1, sem automação universal de códice, gatilhos/destaques de habilidades ou movimento automático de monstros.',
        'automacao': {
            'codice_universal': False,
            'gatilhos_habilidades': False,
            'destaques_cartas': False,
            'avisos_jogador': False,
            'encontros_anti_spoiler': False,
            'movimento_monstros': False,
            'acoes_monstros': False,
            'fluxo_automatico_fases': False,
        },
    },
    'semiautomatico': {
        'id': 'semiautomatico',
        'nome': 'Modo Semiautomático (Assistido)',
        'descricao': 'Aplica a automação universal do códice (13 cenários), gatilhos de cartas/habilidades, destaques luminosos nas cartas ativáveis, avisos por jogador e assistência anti-spoiler de encontros, mantendo movimento e ações de monstros manuais.',
        'automacao': {
            'codice_universal': True,
            'gatilhos_habilidades': True,
            'destaques_cartas': True,
            'avisos_jogador': True,
            'encontros_anti_spoiler': True,
            'movimento_monstros': False,
            'acoes_monstros': False,
            'fluxo_automatico_fases': False,
        },
    },
    'automatico': {
        'id': 'automatico',
        'nome': 'Modo Automático (Experimental)',
        'descricao': 'Inclui tudo do Modo Semiautomático e automatiza por script o fluxo das fases, escolha de presa, movimento por menor rota (BFS), engajamento, ataques e preparação de monstros.',
        'automacao': {
            'codice_universal': True,
            'gatilhos_habilidades': True,
            'destaques_cartas': True,
            'avisos_jogador': True,
            'encontros_anti_spoiler': True,
            'movimento_monstros': True,
            'acoes_monstros': True,
            'fluxo_automatico_fases': True,
        },
    },
}


def _check_clean(obj, path):
    if obj is None:
        raise ValueError(f'None não permitido em {path}')
    if isinstance(obj, float):
        raise ValueError(f'Float não permitido em {path}: {obj}')
    if isinstance(obj, dict):
        for k, v in obj.items():
            _check_clean(v, f'{path}.{k}')
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            _check_clean(v, f'{path}[{i}]')


def _connect(adj, a, b):
    if a == b:
        return
    adj.setdefault(a, set()).add(b)
    adj.setdefault(b, set()).add(a)


def _build_scenario_graph(scenario, area_spaces_by_name):
    board = scenario['board']
    adj = {}
    node_names = []

    # 1. Nós de vizinhança/mistério e conexões internas entre os espaços da mesma vizinhança
    for node in board.get('map_nodes', []):
        name = node['node_name']
        if name not in node_names:
            node_names.append(name)
        spaces = area_spaces_by_name.get(name)
        if not spaces:
            raise ValueError(f"Área desconhecida no grafo de {scenario['lua']}: {name}")
        for sp in spaces:
            adj.setdefault(sp, set())
        for i in range(len(spaces)):
            for j in range(i + 1, len(spaces)):
                _connect(adj, spaces[i], spaces[j])

    # 2. Arestas (ruas, portais decrépitos, caminhos ocultos, conexões especiais)
    edge_counters = {}
    for edge in board.get('map_edges', []):
        etype = edge['street_type']
        edge_counters[etype] = edge_counters.get(etype, 0) + 1
        edge_space = f"{etype} {edge_counters[etype]}"
        adj.setdefault(edge_space, set())
        for node_name in (edge['from_node'], edge['to_node']):
            for sp in area_spaces_by_name[node_name]:
                _connect(adj, edge_space, sp)

    # 3. Rotas de viagem: ligadas à vizinhança anexada E todas do mesmo tipo ligadas entre si
    route_counters = {}
    rotas_por_tipo = {}
    for route in board.get('travel_routes', []):
        rtype = route['route_type']
        route_counters[rtype] = route_counters.get(rtype, 0) + 1
        rspace = f"{rtype} {route_counters[rtype]}"
        adj.setdefault(rspace, set())
        rotas_por_tipo.setdefault(rtype, []).append(rspace)
        attached = route['attached_node']
        for sp in area_spaces_by_name[attached]:
            _connect(adj, rspace, sp)

    for rtype, rlist in rotas_por_tipo.items():
        rlist.sort()
        for i in range(len(rlist)):
            for j in range(i + 1, len(rlist)):
                _connect(adj, rlist[i], rlist[j])

    adj_sorted = {k: sorted(v) for k, v in sorted(adj.items())}
    rotas_sorted = {k: v for k, v in sorted(rotas_por_tipo.items())}
    espaco_inicial = scenario['space']
    if espaco_inicial not in adj_sorted:
        raise ValueError(f"Espaço inicial {espaco_inicial!r} ausente no grafo de {scenario['lua']}")

    return {
        'chave': scenario['lua'],
        'nome': scenario['name'],
        'espaco_inicial': espaco_inicial,
        'nos_mapa': sorted(node_names),
        'total_espacos': len(adj_sorted),
        'adjacencias': adj_sorted,
        'rotas_por_tipo': rotas_sorted,
    }


def _short_label(raw_name, fallback='Ativar'):
    s = (raw_name or '').strip()
    for sep in ('—', ':', '('):
        if sep in s:
            s = s.split(sep, 1)[0].strip()
    if not s:
        s = fallback
    if len(s) > 26:
        s = s[:25].rstrip() + '…'
    return s


def _build_cartas_vitais(cards):
    vitais = {}
    excluded_kinds = {
        'investigador', 'monstro', 'cenário', 'cenario',
        'códice', 'codice', 'encontro', 'evento', 'anomalia', 'terror', 'manchete',
    }
    for tts_s, c in sorted(cards.items(), key=lambda kv: int(kv[0])):
        kind = (c.get('kind') or '').lower()
        if kind in excluded_kinds:
            continue
        face = (c.get('sides') or {}).get('Face') or {}
        txt = face.get('text') or '' if isinstance(face, dict) else ''
        hp, san = 0, 0
        for line in txt.splitlines():
            ls = line.strip()
            if STAT_LINE_RE.match(ls):
                mh = re.search(r'Vida\s*:?\s*(\d+)', ls)
                ms = re.search(r'Sanidade\s*:?\s*(\d+)', ls)
                if mh:
                    hp = int(mh.group(1))
                if ms:
                    san = int(ms.group(1))
        if hp > 0 or san > 0:
            nao_desc = bool(NO_DISCARD_RE.search(txt))
            vitais[str(int(tts_s))] = {
                'tts': int(tts_s),
                'nome': c.get('name') or '',
                'tipo': kind,
                'vida': hp,
                'sanidade': san,
                'nao_descartavel': nao_desc,
            }
    if len(vitais) != 78:
        raise ValueError(f'Esperadas 78 cartas vitais, obtidas {len(vitais)}')
    if not vitais.get('700700', {}).get('nao_descartavel'):
        raise ValueError('Até o Fim dos Tempos (700700) deve ter nao_descartavel=True')
    return vitais


def _build_investigadores_stats(cards):
    inv_stats = {}
    for tts_s, c in sorted(cards.items(), key=lambda kv: int(kv[0])):
        if (c.get('kind') or '').lower() != 'investigador':
            continue
        face = (c.get('sides') or {}).get('Face') or {}
        txt = face.get('text') or '' if isinstance(face, dict) else ''

        def _req_int(pat, label):
            m = re.search(pat, txt)
            if not m:
                raise ValueError(f'Investigador {tts_s} ({c.get("name")}) sem campo {label}')
            return int(m.group(1))

        conc_regra = 'fixo'
        m_conc = re.search(r'Limite de Concentração\s*:\s*(\d+)', txt)
        if m_conc:
            conc_val = int(m_conc.group(1))
        elif re.search(r'Limite de Concentração\s*:\s*Ilimitado', txt, re.I):
            conc_regra = 'ilimitado'
            conc_val = 99
        elif re.search(r'limite de concentração é igual ao número de feitiços', txt, re.I):
            conc_regra = 'feiticos'
            conc_val = 0
        elif re.search(r'limite de concentração é igual ao número de aliados', txt, re.I):
            conc_regra = 'aliados'
            conc_val = 0
        elif re.search(r'limite de concentração é igual ao número de itens', txt, re.I):
            conc_regra = 'itens'
            conc_val = 0
        else:
            raise ValueError(f'Investigador {tts_s} ({c.get("name")}) sem limite de concentração reconhecido')

        inv_stats[str(int(tts_s))] = {
            'tts': int(tts_s),
            'nome': c.get('name') or '',
            'vida': _req_int(r'Vida\s*:\s*(\d+)', 'Vida'),
            'sanidade': _req_int(r'Sanidade\s*:\s*(\d+)', 'Sanidade'),
            'concentracao': conc_val,
            'concentracao_regra': conc_regra,
            'Conhecimento': _req_int(r'Conhecimento\s*:\s*(\d+)', 'Conhecimento'),
            'Influência': _req_int(r'Influência\s*:\s*(\d+)', 'Influência'),
            'Observação': _req_int(r'Observação\s*:\s*(\d+)', 'Observação'),
            'Força': _req_int(r'Força\s*:\s*(\d+)', 'Força'),
            'Determinação': _req_int(r'Determinação\s*:\s*(\d+)', 'Determinação'),
        }
    if len(inv_stats) != 36:
        raise ValueError(f'Esperados 36 investigadores, obtidos {len(inv_stats)}')
    return inv_stats


def _infer_bonus_acao(hab):
    prereq = hab.get('prerequisitos') or {}
    if isinstance(prereq, dict) and isinstance(prereq.get('tipo_acao'), str):
        return prereq['tipo_acao'].lower()
    janelas = set(hab.get('janelas') or [])
    if 'ao_atacar' in janelas or 'antes_atacar' in janelas:
        return 'atacar'
    if 'ao_evadir' in janelas:
        return 'evadir'
    if 'ao_defender' in janelas:
        return 'defender'
    if 'ao_analisar' in janelas:
        return 'analisar'
    if 'ao_lancar_feitico' in janelas:
        return 'feitico'
    return 'qualquer'


def _prof_norm(raw):
    low = (raw or '').strip().lower()
    for p in SKILLS:
        if low == p.lower():
            return p
    return 'qualquer'


def _proficiencias_clausula(hab, ef):
    raw_ef = ef.get('proficiencia')
    if isinstance(raw_ef, str) and raw_ef.strip():
        if raw_ef.strip().lower() in ('todas', 'qualquer'):
            return ['qualquer']
        return [_prof_norm(raw_ef)]
    if isinstance(raw_ef, list) and raw_ef:
        vals = sorted({_prof_norm(x) for x in raw_ef if isinstance(x, str)})
        return vals or ['qualquer']
    prereq = hab.get('prerequisitos') or {}
    raw_pr = prereq.get('proficiencia') if isinstance(prereq, dict) else None
    if isinstance(raw_pr, str) and raw_pr.strip():
        return [_prof_norm(raw_pr)]
    if isinstance(raw_pr, list) and raw_pr:
        vals = sorted({_prof_norm(x) for x in raw_pr if isinstance(x, str)})
        return vals or ['qualquer']
    return ['qualquer']


def _classificar_papel_efeito(hab, ef):
    etipo = ef.get('tipo')
    if etipo not in TEST_CLAUSE_EFFECT_TYPES:
        return None
    jset = set(hab.get('janelas') or [])
    has_prep_window = bool(jset & TEST_PREP_WINDOWS) and jset != {'acao'}
    qtd = ef.get('quantidade')
    is_int_pos = isinstance(qtd, int) and not isinstance(qtd, bool) and qtd > 0

    if etipo == 'bonus_proficiencia':
        if 'acao' in jset and not has_prep_window:
            return 'suporte_acao'
        if has_prep_window and is_int_pos:
            return 'preparacao'
        return 'preparacao_dinamica'
    if etipo == 'rolar_dados_extras':
        if has_prep_window and is_int_pos:
            return 'preparacao'
        if has_prep_window:
            return 'preparacao_dinamica'
        return 'dado_extra_posterior'
    if etipo == 'somar_dado':
        if ef.get('substitui_rerrolagem') is True:
            return 'substituicao_rerrolagem'
        return 'ajuste_face'
    if etipo == 'mudar_dado':
        return 'ajuste_face'
    if etipo == 'substituir_proficiencia':
        return 'substituicao_proficiencia'
    if etipo in ('seis_vale_dois_sucessos', 'adicionar_sucessos', 'regra_sucesso_especial', 'tabela_luvas_boxe'):
        return 'pontuacao'
    if etipo == 'rerrolar_dados':
        return 'rerrolagem'
    if etipo == 'modificar_proficiencia_base':
        return 'modificar_proficiencia_base'
    if etipo in ('tratar_modificador_monstro', 'substituir_acervo_dados'):
        return 'regra_especial_teste'
    raise ValueError(f'Efeito de teste não classificado em {hab.get("id")}: {etipo}')


def _clausula_teste(hab, idx, ef):
    papel = _classificar_papel_efeito(hab, ef)
    if papel is None:
        return None
    etipo = ef.get('tipo')
    janelas = list(hab.get('janelas') or [])
    custos = [dict(c) for c in (hab.get('custos') or [])]
    maos = sum(int(c.get('quantidade') or 0) for c in custos if c.get('tipo') == 'maos')
    prereq = dict(hab.get('prerequisitos') or {})
    profs = _proficiencias_clausula(hab, ef)
    acao_tag = _infer_bonus_acao(hab)
    passivo_flag = (hab.get('categoria') == 'passivo' and hab.get('opcional') is False)

    row = {
        'id': hab['id'],
        'efeito_indice': int(idx),
        'efeito_tipo': etipo,
        'papel': papel,
        'janelas': janelas,
        'proficiencias': profs,
        'acao': acao_tag,
        'passivo': passivo_flag,
        'opcional': bool(hab.get('opcional', True)),
        'maos': int(maos),
        'custos': custos,
        'prerequisitos': prereq,
        'limite': dict(hab.get('limite') or {'tipo': 'ilimitado', 'maximo': 0, 'escopo': 'nenhum'}),
        'apenas_encontro': bool(ef.get('apenas_encontro')),
    }
    qtd = ef.get('quantidade')
    if isinstance(qtd, int) and not isinstance(qtd, bool):
        row['quantidade'] = int(qtd)
        row['quantidade_tipo'] = 'inteiro'
    elif isinstance(qtd, str):
        row['quantidade_simbolica'] = qtd
        row['quantidade_tipo'] = 'simbolico'
    val = ef.get('valor')
    if isinstance(val, int) and not isinstance(val, bool):
        row['valor'] = int(val)
    elif isinstance(val, str):
        row['valor_simbolico'] = val
    if ef.get('substitui_rerrolagem') is True:
        row['substitui_rerrolagem'] = True
    if etipo == 'modificar_proficiencia_base':
        row['ajustes'] = {k: int(v) for k, v in ef.items() if k in SKILLS and isinstance(v, int)}
    if etipo == 'substituir_proficiencia' and isinstance(ef.get('nova'), str):
        row['nova_proficiencia'] = _prof_norm(ef['nova'])
    return row


def _atribuir_grupos_alternativa(tid, clausulas):
    by_acao = {}
    for cl in clausulas:
        if cl.get('papel') == 'preparacao':
            by_acao.setdefault(cl.get('acao', 'qualquer'), []).append(cl)
    for acao_tag, grupo in by_acao.items():
        if len(grupo) < 2:
            continue
        bool_keys = sorted({
            k for cl in grupo
            for k, v in (cl.get('prerequisitos') or {}).items()
            if isinstance(v, bool)
        })
        for bk in bool_keys:
            com_true = [cl for cl in grupo if (cl.get('prerequisitos') or {}).get(bk) is True]
            com_false = [cl for cl in grupo if (cl.get('prerequisitos') or {}).get(bk) is False]
            if com_true and com_false:
                gid = f'{tid}:{acao_tag}:{bk}'
                for cl in com_true + com_false:
                    if 'grupo_alternativa' not in cl:
                        cl['grupo_alternativa'] = gid


def _build_cartas_ativaveis(cards, abilities, world=None):
    import operacoes_spec
    if abilities is None:
        from biblioteca import DIR, read
        abilities = read(DIR / 'habilidades.json')
    passivos_auto = operacoes_spec.extrair_modificadores_passivos_globais(abilities, world)
    hab_map = abilities.get('habilidades') or {}
    by_tts = {}
    for hab in sorted(hab_map.values(), key=lambda x: (int(x['tts']), int(x.get('ordem', 0)), x['id'])):
        tid = int(hab['tts'])
        key = str(tid)
        c = cards.get(key) or {}
        entry = by_tts.get(key)
        if entry is None:
            mods = dict(CARD_MOD_OVERRIDES.get(tid, {}))
            mods['bonus_dados'] = []
            entry = {
                'tts': tid,
                'nome': hab.get('nome_carta') or c.get('name') or '',
                'tipo': (c.get('kind') or hab.get('tipo_carta') or '').lower(),
                'tem_botao_topo': False,
                'acoes_manuais': [],
                'modificadores': mods,
                'clausulas_teste': [],
            }
            by_tts[key] = entry

        janelas = list(hab.get('janelas') or [])
        jset = set(janelas)
        is_acao = 'acao' in jset
        is_manual = is_acao or bool(jset & MANUAL_WINDOWS)
        tipo_ativ = 'acao' if is_acao else ('manual' if is_manual else 'passivo')
        if is_manual:
            entry['tem_botao_topo'] = True
            pode_eng = bool((hab.get('prerequisitos') or {}).get('pode_estar_engajado')) or (
                'engajado' in (hab.get('aviso') or '').lower() and 'pode estar engajado' in (hab.get('aviso') or '').lower()
            )
            entry['acoes_manuais'].append({
                'id': hab['id'],
                'rotulo': _short_label(hab.get('nome_habilidade') or hab.get('nome_carta'), 'Ação' if is_acao else 'Usar'),
                'aviso': hab.get('aviso') or '',
                'janelas': janelas,
                'tipo_ativacao': tipo_ativ,
                'pode_engajado': pode_eng,
            })

        mods = entry['modificadores']
        efeitos = hab.get('efeitos') or []
        custos = hab.get('custos') or []
        classified_count = 0
        for idx, ef in enumerate(efeitos):
            if not isinstance(ef, dict):
                continue
            etipo = ef.get('tipo')
            cl = _clausula_teste(hab, idx, ef)
            if cl is not None:
                entry['clausulas_teste'].append(cl)
                classified_count += 1
                if cl['papel'] == 'preparacao':
                    profs = cl['proficiencias']
                    mods['bonus_dados'].append({
                        'id': cl['id'],
                        'proficiencia': profs[0] if len(profs) == 1 else 'qualquer',
                        'proficiencias': list(profs),
                        'acao': cl['acao'],
                        'quantidade': int(cl['quantidade']),
                        'passivo': cl['passivo'],
                        'maos': cl['maos'],
                    })
            if etipo == 'acao_extra':
                if tid in (565708, 43700) or 'no seu turno' in (hab.get('aviso') or '').lower():
                    if 'acoes_extra' not in mods:
                        mods['acoes_extra'] = int(ef.get('quantidade') or 1)
            elif etipo == 'repetir_ataque' or 'atacar novamente' in (hab.get('aviso') or '').lower():
                mods['repetir_ataque'] = True

        # Diagnóstico explícito para habilidades de teste sem cláusula classificada.
        if classified_count == 0 and hab.get('categoria') in TEST_CATEGORIES:
            has_reroll_cost = any(isinstance(cu, dict) and cu.get('tipo') == 'rerrolar_sucesso' for cu in custos)
            if has_reroll_cost:
                entry['clausulas_teste'].append({
                    'id': hab['id'],
                    'efeito_indice': 0,
                    'efeito_tipo': 'custo_rerrolar_sucesso',
                    'papel': 'rerrolagem',
                    'janelas': list(janelas),
                    'proficiencias': ['qualquer'],
                    'acao': _infer_bonus_acao(hab),
                    'passivo': False,
                    'opcional': bool(hab.get('opcional', True)),
                    'maos': sum(int(cu.get('quantidade') or 0) for cu in custos if isinstance(cu, dict) and cu.get('tipo') == 'maos'),
                    'custos': [dict(cu) for cu in custos if isinstance(cu, dict)],
                    'prerequisitos': dict(hab.get('prerequisitos') or {}),
                    'limite': dict(hab.get('limite') or {'tipo': 'ilimitado', 'maximo': 0, 'escopo': 'nenhum'}),
                    'apenas_encontro': False,
                })
            else:
                raise ValueError(
                    f'Operação de teste não classificada em {hab["id"]} '
                    f'(categoria={hab.get("categoria")}, efeitos={[e.get("tipo") for e in efeitos if isinstance(e, dict)]})'
                )

    for key, entry in by_tts.items():
        _atribuir_grupos_alternativa(entry['tts'], entry['clausulas_teste'])
        entry['clausulas_teste'].sort(key=lambda cl: (cl['id'], cl['efeito_indice']))
        # Propagar grupo_alternativa para bonus_dados por id
        grp_by_id = {
            cl['id']: cl['grupo_alternativa']
            for cl in entry['clausulas_teste']
            if 'grupo_alternativa' in cl
        }
        for b in entry['modificadores']['bonus_dados']:
            if b['id'] in grp_by_id:
                b['grupo_alternativa'] = grp_by_id[b['id']]

    # Enriquecer com passivos globais extraídos automaticamente (sem quebrar chaves antigas)
    for key, pmods in passivos_auto.items():
        if key in by_tts:
            mods = by_tts[key]['modificadores']
            for mk, mv in pmods.items():
                if mk not in mods:
                    mods[mk] = mv
    return by_tts


def _build_codice_por_tts(cards, codex, grafos):
    import operacoes_spec
    if codex is None:
        from biblioteca import DIR, read
        codex = read(DIR / 'codice.json')
    regras = codex.get('regras') or {}
    all_spaces = set()
    for g in grafos.values():
        for sp in g.get('adjacencias', {}).keys():
            all_spaces.add(sp)
    sorted_spaces = sorted(all_spaces, key=lambda s: -len(s))

    archive = {}
    cards_by_num = {}
    for tts_s, c in cards.items():
        if (c.get('kind') or '').lower() == 'códice' and 'number' in c:
            num = int(c['number'])
            archive[num] = int(tts_s)
            cards_by_num[num] = c.get('name') or ''

    by_tts = {}
    for tts_s, c in sorted(cards.items(), key=lambda kv: int(kv[0])):
        if (c.get('kind') or '').lower() != 'códice':
            continue
        num = int(c['number'])
        reg = regras.get(str(num)) or {}
        cenario = reg.get('scenario') or ''
        g_spaces = set(grafos.get(cenario, {}).get('adjacencias', {}).keys()) if cenario in grafos else set()
        enrich_map = UMORDHOTH_SPAWN_ENRICH.get(num, {})
        ext_out = []
        for ex in (reg.get('externals') or []):
            ec = dict(ex)
            cids = [int(x) for x in (ec.get('card_ids') or [])]
            if cids:
                ec['card_ids'] = cids
            det = (ec.get('detalhe') or '').strip()
            det_low = det.lower()
            matched_enrich = None
            for cid in cids:
                if cid in enrich_map:
                    matched_enrich = enrich_map[cid]
                    break
            if matched_enrich:
                for ek, ev in matched_enrich.items():
                    ec[ek] = ev
            else:
                if 'engajado com o investigador' in det_low or 'engajado com o líder' in det_low:
                    ec['engajado_investigador'] = True
                pool = sorted(g_spaces, key=lambda s: -len(s)) if g_spaces else sorted_spaces
                for sp in pool:
                    if sp.lower() in det_low:
                        ec['espaco_spawn'] = sp
                        break
            ext_out.append(ec)
        reg_enriched = dict(reg)
        reg_enriched['externals'] = ext_out
        lados, ext_with_side, _ = operacoes_spec.compilar_codice_lado(num, reg_enriched, c, archive, cards_by_num)
        prox_all = sorted(set(lados['Face']['proximas_cartas_tts']) | set(lados['Back']['proximas_cartas_tts']))
        row = {
            'tts': int(tts_s),
            'numero': num,
            'nome': c.get('name') or '',
            'cenario': cenario,
            'role': reg.get('role') or '',
            'transitions': [dict(t) for t in (reg.get('transitions') or [])],
            'externals': ext_with_side,
            'triggers': list(reg.get('triggers') or []),
            'lados': lados,
            'proxima_carta_tts': prox_all,
        }
        if reg.get('epico') is not None:
            row['epico'] = dict(reg['epico'])
        by_tts[str(int(tts_s))] = row
    if len(by_tts) != 165:
        raise ValueError(f'Esperadas 165 cartas de códice, obtidas {len(by_tts)}')
    return by_tts


def export_orchestrator_bundle(cards, scenarios, areas, abilities=None, codex=None, world=None):
    import operacoes_spec
    area_spaces_by_name = {a['name']: list(a['spaces']) for a in areas.values()}
    grafos = {}
    for s in sorted(scenarios.values(), key=lambda x: x['lua']):
        grafos[s['lua']] = _build_scenario_graph(s, area_spaces_by_name)

    if len(grafos) != 13:
        raise ValueError(f'Esperados 13 grafos de cenário, obtidos {len(grafos)}')

    cartas_vitais = _build_cartas_vitais(cards)
    investigadores_stats = _build_investigadores_stats(cards)
    cartas_ativaveis = _build_cartas_ativaveis(cards, abilities, world=world)
    codice_por_tts = _build_codice_por_tts(cards, codex, grafos)
    passivos_globais = operacoes_spec.extrair_modificadores_passivos_globais(abilities, world)
    ir_meta = operacoes_spec.exportar_metadados_ir()

    # Validar cobertura 100% das janelas de habilidades no Barramento de Eventos
    if abilities and isinstance(abilities.get('por_janela'), dict):
        cobertas = set()
        for jlist in ir_meta['eventos_janelas']['eventos'].values():
            cobertas.update(jlist)
        faltantes = sorted(set(abilities['por_janela'].keys()) - cobertas)
        if faltantes:
            raise ValueError(f'Janelas de habilidades fora do Barramento de Eventos: {faltantes}')

    total_janelas = len({j for js in ir_meta['eventos_janelas']['eventos'].values() for j in js})
    total_clausulas_teste = sum(len(v.get('clausulas_teste') or []) for v in cartas_ativaveis.values())

    bundle = {
        'versao': 3,
        'projecao_acervo_versao': PROJECAO_ACERVO_VERSAO,
        'projecao_manipulacao_versao': PROJECAO_MANIPULACAO_VERSAO,
        'resumo': {
            'versao_orquestrador': 3,
            'projecao_acervo_versao': PROJECAO_ACERVO_VERSAO,
            'projecao_manipulacao_versao': PROJECAO_MANIPULACAO_VERSAO,
            'total_cenarios': len(grafos),
            'total_cartas_vitais': len(cartas_vitais),
            'total_investigadores_stats': len(investigadores_stats),
            'total_cartas_ativaveis': len(cartas_ativaveis),
            'total_clausulas_teste': total_clausulas_teste,
            'total_codice_por_tts': len(codice_por_tts),
            'total_codice_lados': len(codice_por_tts) * 2,
            'total_operacoes_canonicas': len(ir_meta['catalogo_operacoes']),
            'total_janelas_conectadas': total_janelas,
            'total_passivos_globais': len(passivos_globais),
            'fases': list(FASES),
            'modos': sorted(MODOS.keys()),
        },
        'fases': list(FASES),
        'modos': MODOS,
        'grafos_cenarios': grafos,
        'cartas_vitais': cartas_vitais,
        'investigadores_stats': investigadores_stats,
        'cartas_ativaveis': cartas_ativaveis,
        'codice_por_tts': codice_por_tts,
        'passivos_globais': passivos_globais,
        'catalogo_operacoes': ir_meta['catalogo_operacoes'],
        'eventos_janelas': ir_meta['eventos_janelas'],
        'pool_condicoes': ir_meta['pool_condicoes'],
        'mapas_canonicos': ir_meta['mapas_canonicos'],
    }
    _check_clean(bundle, 'orquestrador')
    return bundle
