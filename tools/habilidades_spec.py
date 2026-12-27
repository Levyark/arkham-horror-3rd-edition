"""Agregador, extrator de atributos, validador estrito e exportador das 306 cartas."""
from collections import Counter, defaultdict
import re

import habilidades_bens
import habilidades_especiais
import habilidades_investigadores
import habilidades_mercado
from habilidades_schema import (
    DUAL_SIDED_CARDS,
    EXPECTED_COUNTS,
    LIMIT_SCOPES,
    TARGET_KINDS,
    VALID_CATEGORIES,
    VALID_COST_TYPES,
    VALID_EFFECT_TYPES,
    VALID_LIMIT_TYPES,
    VALID_PREREQ_KEYS,
    VALID_WINDOWS,
)


def _check_no_float(obj, path):
    if isinstance(obj, float):
        raise ValueError(f'Float não permitido em {path}: {obj}')
    if isinstance(obj, dict):
        for k, v in obj.items():
            _check_no_float(v, f'{path}.{k}')
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            _check_no_float(v, f'{path}[{i}]')


def _int_match(pattern, text):
    m = re.search(pattern, text)
    return int(m.group(1)) if m else None


def extract_attributes(card):
    kind = card['kind']
    face_text = card['sides']['Face']['text']
    lines = face_text.splitlines()
    if kind == 'investigador':
        person = card.get('person') or {}
        skills = person.get('skills')
        if not skills:
            skills = {}
            for sk in ('Conhecimento', 'Influência', 'Observação', 'Força', 'Determinação'):
                val = _int_match(rf'{sk}:\s*(\d+)', face_text)
                if val is not None:
                    skills[sk] = val
        hp = person.get('health')
        if hp is None:
            hp = _int_match(r'Vida:\s*(\d+)', face_text)
        san = person.get('sanity')
        if san is None:
            san = _int_match(r'Sanidade:\s*(\d+)', face_text)
        focus_limit = person.get('focusLimit')
        if isinstance(focus_limit, int):
            limite_conc = focus_limit
        elif isinstance(focus_limit, str) and focus_limit.isdigit():
            limite_conc = int(focus_limit)
        else:
            parsed = _int_match(r'Limite de Concentração:\s*(\d+)', face_text)
            if parsed is not None:
                limite_conc = parsed
            elif 'feitiços' in face_text.lower():
                limite_conc = 'feiticos'
            elif 'aliados' in face_text.lower():
                limite_conc = 'aliados'
            elif 'itens' in face_text.lower():
                limite_conc = 'itens'
            elif 'ilimitado' in face_text.lower():
                limite_conc = 'ilimitado'
            else:
                limite_conc = 0
        ocupacao = person.get('occupation') or (lines[1].strip() if len(lines) > 1 else '')
        return dict(
            tipo_impresso='Investigador',
            ocupacao=ocupacao,
            tracos=[],
            custo=0,
            maos=0,
            custo_horror=0,
            vida=int(hp or 0),
            sanidade=int(san or 0),
            limite_concentracao=limite_conc,
            proficiencias=skills,
        )

    type_line = ''
    if 'verifiedHeader' in card:
        vh = card['verifiedHeader']
        type_line = vh['typeLine']
        maos = int(vh['hands'])
        custo_horror = int(vh['horrorCost'])
        vida = int(vh['health']) if vh['health'] is not None else 0
        sanidade = int(vh['sanity']) if vh['sanity'] is not None else 0
        custo = _int_match(r'Custo:?\s*\$?(\d+)', face_text) or 0
    else:
        type_line = lines[1].strip() if len(lines) > 1 else ''
        attr_line = lines[2].strip() if len(lines) > 2 else ''
        custo = _int_match(r'\bCusto\s+(\d+)', attr_line) or 0
        maos = _int_match(r'\bMãos\s+(\d+)', attr_line) or 0
        custo_horror = _int_match(r'\bCusto de horror\s+(\d+)', attr_line) or 0
        vida = _int_match(r'\bVida\s+(\d+)', attr_line) or 0
        sanidade = _int_match(r'\bSanidade\s+(\d+)', attr_line) or 0

    parts = re.split(r'\s*[—-]\s*', type_line, maxsplit=1)
    tracos = [t.strip() for t in re.split(r'[,]', parts[1]) if t.strip()] if len(parts) > 1 else []
    # Dividir termos compostos apenas para facilitar checagem de subtraço (ex.: "Arma Comum" contém "Arma")
    tokens = []
    for t in tracos:
        tokens.append(t)
        for word in t.split():
            if word in ('Arma', 'Tomo', 'Curiosidade', 'Mágica', 'Comum', 'Veículo', 'Ritual', 'Encantamento', 'Associado', 'Associada', 'Aliado', 'Aliada', 'Sheldon', "O'Bannion"):
                if word not in tokens:
                    tokens.append(word)
    return dict(
        tipo_impresso=type_line,
        tracos=tokens,
        custo=custo,
        maos=maos,
        custo_horror=custo_horror,
        vida=vida,
        sanidade=sanidade,
    )


def build_raw_specs():
    merged = {}
    for mod in (habilidades_investigadores, habilidades_bens, habilidades_mercado, habilidades_especiais):
        chunk = mod.build()
        overlap = set(merged) & set(chunk)
        if overlap:
            raise ValueError(f'CardID duplicado entre módulos de habilidades: {sorted(overlap)}')
        merged.update(chunk)
    return merged


def validate_and_compile(cards):
    raw_specs = build_raw_specs()
    target_cards = {int(k): v for k, v in cards.items() if v['kind'] in TARGET_KINDS}
    missing = sorted(set(target_cards) - set(raw_specs))
    extra = sorted(set(raw_specs) - set(target_cards))
    if missing or extra:
        raise ValueError(f'Cobertura inválida: faltando={missing}, extras={extra}')

    counts = Counter(c['kind'] for c in target_cards.values())
    if dict(counts) != EXPECTED_COUNTS:
        raise ValueError(f'Contagens divergentes: {dict(counts)} != {EXPECTED_COUNTS}')

    all_ids = set(map(int, cards))
    seen_ability_ids = set()
    compiled_cards = {}
    compiled_abilities = {}
    by_window = defaultdict(list)

    for tts in sorted(target_cards):
        card = target_cards[tts]
        spec = raw_specs[tts]
        attrs = extract_attributes(card)
        habs = spec['habilidades']
        if not habs:
            raise ValueError(f'Carta {tts} sem habilidades')

        sides_seen = {h['lado'] for h in habs}
        if tts in DUAL_SIDED_CARDS and sides_seen != {'Face', 'Back'}:
            raise ValueError(f'Carta dupla-face {tts} precisa de Face e Back (tem {sides_seen})')

        for rel in spec['relacionadas']:
            if rel not in all_ids:
                raise ValueError(f'Referência relacionada inexistente em {tts}: {rel}')

        card_ab_ids = []
        for ordem, h in enumerate(habs, 1):
            aid = f"{tts}:{h['slug']}"
            if aid in seen_ability_ids:
                raise ValueError(f'ID de habilidade duplicado: {aid}')
            seen_ability_ids.add(aid)
            if h['lado'] not in ('Face', 'Back'):
                raise ValueError(f'Lado inválido em {aid}: {h["lado"]}')
            if h['categoria'] not in VALID_CATEGORIES:
                raise ValueError(f'Categoria inválida em {aid}: {h["categoria"]}')
            if not h['janelas']:
                raise ValueError(f'Sem janelas em {aid}')
            for w in h['janelas']:
                if w not in VALID_WINDOWS:
                    raise ValueError(f'Janela inválida em {aid}: {w}')
            if len(set(h['janelas'])) != len(h['janelas']):
                raise ValueError(f'Janela duplicada em {aid}: {h["janelas"]}')
            lim_obj = h['limite']
            if lim_obj['tipo'] not in VALID_LIMIT_TYPES:
                raise ValueError(f'Limite inválido em {aid}: {lim_obj}')
            if lim_obj['escopo'] != LIMIT_SCOPES[lim_obj['tipo']]:
                raise ValueError(f'Escopo de limite inconsistente em {aid}: {lim_obj}')
            for pk in h['prerequisitos']:
                if pk not in VALID_PREREQ_KEYS:
                    raise ValueError(f'Pré-requisito inválido em {aid}: {pk}')
            for c in h['custos']:
                if c['tipo'] not in VALID_COST_TYPES:
                    raise ValueError(f'Custo inválido em {aid}: {c}')
                if c['tipo'] == 'maos' and c['quantidade'] != attrs['maos']:
                    raise ValueError(f'Mãos divergentes em {aid}: custo={c["quantidade"]} header={attrs["maos"]}')
                if c['tipo'] == 'custo_horror_feitico' and c['quantidade'] != attrs['custo_horror']:
                    raise ValueError(f'Custo de horror divergente em {aid}: custo={c["quantidade"]} header={attrs["custo_horror"]}')
            for e in h['efeitos']:
                if e['tipo'] not in VALID_EFFECT_TYPES:
                    raise ValueError(f'Efeito inválido em {aid}: {e}')
            if not isinstance(h['aviso'], str) or not h['aviso'].strip():
                raise ValueError(f'Aviso vazio em {aid}')

            entry = dict(
                id=aid,
                tts=tts,
                ordem=ordem,
                nome_carta=card['name'],
                nome_habilidade=h['nome_habilidade'],
                tipo_carta=card['kind'],
                lado=h['lado'],
                categoria=h['categoria'],
                opcional=bool(h['opcional']),
                janelas=list(h['janelas']),
                limite=dict(lim_obj),
                prerequisitos=dict(h['prerequisitos']),
                custos=[dict(c) for c in h['custos']],
                efeitos=[dict(e) for e in h['efeitos']],
                aviso=h['aviso'].strip(),
            )
            if 'notas' in h:
                entry['notas'] = h['notas']
            _check_no_float(entry, aid)
            compiled_abilities[aid] = entry
            card_ab_ids.append(aid)
            for w in entry['janelas']:
                by_window[w].append(aid)

        # Garantir que itens/feitiços com custo_horror ou maos declarados em cabeçalho apareçam consistentemente
        if card['kind'] == 'feitiço':
            has_hc = any(c['tipo'] == 'custo_horror_feitico' for aid in card_ab_ids for c in compiled_abilities[aid]['custos'])
            if not has_hc:
                raise ValueError(f'Feitiço {tts} ({card["name"]}) sem custo_horror_feitico declarado')
            if attrs['maos'] > 0:
                has_h = any(c['tipo'] == 'maos' for aid in card_ab_ids for c in compiled_abilities[aid]['custos'])
                if not has_h:
                    raise ValueError(f'Feitiço {tts} ({card["name"]}) exige {attrs["maos"]} mão(s) sem custo maos declarado')

        card_entry = dict(
            tts=tts,
            nome=card['name'],
            tipo_carta=card['kind'],
            atributos=attrs,
            habilidades=card_ab_ids,
            relacionadas=spec['relacionadas'],
        )
        _check_no_float(card_entry, str(tts))
        compiled_cards[str(tts)] = card_entry

    ordered_abilities = {aid: compiled_abilities[aid] for aid in sorted(compiled_abilities, key=lambda x: (compiled_abilities[x]['tts'], compiled_abilities[x]['ordem']))}
    ordered_windows = {w: by_window[w] for w in sorted(by_window)}
    resumo = dict(
        total_cartas=len(compiled_cards),
        total_habilidades=len(ordered_abilities),
        por_tipo={k: counts[k] for k in TARGET_KINDS},
        total_janelas=len(ordered_windows),
        janelas=list(ordered_windows),
        dupla_face=list(DUAL_SIDED_CARDS),
    )
    return dict(
        versao=1,
        resumo=resumo,
        cartas=compiled_cards,
        habilidades=ordered_abilities,
        por_janela=ordered_windows,
    )


export_abilities_bundle = validate_and_compile
