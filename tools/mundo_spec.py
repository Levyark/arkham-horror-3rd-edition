"""Agregador, validador estrito e exportador do Bloco 1 (185 cartas).

Cobre:
- 92 monstros (`tools/monstros_spec.py`)
- 22 condições (`tools/condicoes_spec.py`)
- 47 manchetes (`tools/manchetes_spec.py`)
- 13 cenários / 24 fichas físicas (`preparo.plan` + dados para `acerto` e `instaveis` em JS)
"""
import condicoes_spec
import manchetes_spec
import monstros_spec
from preparo import plan as preparo_plan


def _strip_none(obj):
    if isinstance(obj, dict):
        return {k: _strip_none(v) for k, v in obj.items() if v is not None}
    if isinstance(obj, list):
        return [_strip_none(v) for v in obj]
    return obj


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


def export_world_bundle(cards, scenarios, areas):
    monsters = monstros_spec.build_monsters(cards)
    conditions = condicoes_spec.build_conditions(cards)
    headlines = manchetes_spec.build_headlines(cards)

    all_ids = set(map(int, cards))
    for grp, name in ((monsters, 'monstros'), (conditions, 'condicoes'), (headlines, 'manchetes')):
        for k, obj in grp.items():
            _check_clean(obj, f'{name}.{k}')
            for rel in obj.get('relacionadas', ()):
                if rel not in all_ids:
                    raise ValueError(f'Referência inválida em {name}.{k}: {rel}')

    vizinhancas = {a['name']: list(a['spaces']) for a in areas.values()}
    locais = {sp: a['name'] for a in areas.values() for sp in a['spaces']}

    # Mapear as 24 fichas físicas de cenário para seus 13 cenários
    fichas_por_cenario = {}
    total_fichas = 0
    for c in cards.values():
        if c['kind'] == 'cenário':
            fichas_por_cenario.setdefault(c['scenario'], []).append(int(c['tts']))
            total_fichas += 1
    if total_fichas != 24:
        raise ValueError(f'Esperadas 24 fichas de cenário, encontradas {total_fichas}')

    cenarios_out = {}
    for k, s in sorted(scenarios.items(), key=lambda kv: kv[1]['lua']):
        lua_key = s['lua']
        p = _strip_none(preparo_plan(s))
        entry = dict(
            chave=lua_key,
            id_slug=k,
            nome=s['name'],
            tts=int(s['tts']),
            fichas=sorted(fichas_por_cenario.get(k, [])),
            inicio=s['space'],
            codice=list(s['codex']),
            acerto_texto=s['setup']['reckoning_text'],
            mapa_inicial=[n['node_name'] for n in s['board']['map_nodes']],
            preparo=p,
        )
        _check_clean(entry, f'cenarios.{lua_key}')
        cenarios_out[lua_key] = entry

    eventos_perdicao = {}
    for c in sorted(cards.values(), key=lambda x: int(x['tts'])):
        if 'event' in c:
            lua_key = scenarios[c['scenario']]['lua']
            eventos_perdicao[str(c['tts'])] = dict(
                cenario=lua_key,
                espacos=[sp for sp, _ in c['event']['doom']],
            )

    if len(cenarios_out) != 13:
        raise ValueError(f'Esperados 13 cenários, obtidos {len(cenarios_out)}')

    resumo = dict(
        total_cartas=len(monsters) + len(conditions) + len(headlines) + total_fichas,
        monstros=len(monsters),
        condicoes=len(conditions),
        condicoes_ocultas=sum(1 for v in conditions.values() if v['oculta']),
        manchetes=len(headlines),
        rumores=sum(1 for v in headlines.values() if v['rumor']),
        cenarios=len(cenarios_out),
        fichas_cenario=total_fichas,
    )
    bundle = dict(
        versao=1,
        resumo=resumo,
        monstros=monsters,
        condicoes=conditions,
        manchetes=headlines,
        cenarios=cenarios_out,
        vizinhancas=vizinhancas,
        locais=locais,
        eventos_perdicao=eventos_perdicao,
    )
    _check_clean(bundle, 'mundo')
    return bundle
