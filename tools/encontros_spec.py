"""Agregador, validador estrito e exportador do Bloco 2 (696 cartas / 2.088 seções).

Cobre:
- 24 `terror` (72 seções, modo `terror na vizinhança`)
- 74 `anomalia` (222 seções, modo `perdição no espaço`)
- 270 `encontro` (810 seções: 32 escolha + 238 espaço)
- 328 `evento` (984 seções: 4 escolha + 324 espaço)

Garante anti-spoiler estrito (Regra 443.10) e paridade Lua↔JS (zero `float`, zero `None`).
"""
import copy
import re

from encontros_overrides import CONDITION_NAMES
from encontros_parser import (
    FAIL_RE,
    PASS_RE,
    SKILL_RE,
    _build_card_lookup,
    _find_skill_tests,
    _strip_none,
    parse_section,
)
from trechos import test_specs as legacy_test_specs

ENCOUNTER_KINDS = {'terror', 'anomalia', 'encontro', 'evento'}
FORBIDDEN_OPENING_KEYS = {'desfechos', 'sucesso', 'falha', 'se_pagar', 'se_recusar', 'sempre_depois'}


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


def _iter_steps(obj):
    if isinstance(obj, list):
        for v in obj:
            yield from _iter_steps(v)
    elif isinstance(obj, dict):
        if 'tipo' in obj:
            yield obj
        for k, v in obj.items():
            if k in ('passos_iniciais', 'custos', 'sucesso', 'falha', 'se_pagar', 'se_recusar', 'sempre_depois', 'imediato', 'passos'):
                yield from _iter_steps(v)
            elif k == 'opcoes':
                if isinstance(v, dict):
                    for ov in v.values():
                        yield from _iter_steps(ov)
                elif isinstance(v, list):
                    yield from _iter_steps(v)


def _section_tests_and_focus(sec_entry):
    tests = []
    focus_skills = []
    inter = sec_entry['abertura']['interacao']
    it = inter['tipo']
    if it in ('teste', 'alternativa_teste_ou_custo'):
        tests.append((inter['habilidade'], inter['modificador']))
    elif it == 'escolha_interna':
        for op in inter.get('opcoes', []):
            if 'habilidade' in op:
                tests.append((op['habilidade'], op.get('modificador', 0)))
    for st in _iter_steps(sec_entry['abertura']['passos_iniciais']):
        if st.get('tipo') == 'concentrar' and st.get('habilidade'):
            focus_skills.append(st['habilidade'])
    return tests, focus_skills


def _build_deck_map(areas):
    espacos_vizinhanca = {}
    espacos_misterio = {}
    for area in areas.values():
        nome = area['name']
        espacos = area['spaces']
        if len(espacos) == 1:
            espacos_misterio[espacos[0]] = {
                'baralho': nome,
                'modo': 'escolha',
                'tipo_espaco': 'misterio',
                'rotulo': espacos[0],
            }
        else:
            for sp in espacos:
                espacos_vizinhanca[sp] = {
                    'baralho': nome,
                    'modo': 'espaço',
                    'tipo_espaco': 'vizinhanca',
                    'rotulo': sp,
                }
    ruas = {
        'Residencial': {'baralho': 'As Ruas', 'modo': 'espaço', 'tipo_espaco': 'rua', 'rotulo': 'Residencial'},
        'Ponte': {'baralho': 'As Ruas', 'modo': 'espaço', 'tipo_espaco': 'rua', 'rotulo': 'Ponte'},
        'Arborizada': {'baralho': 'As Ruas', 'modo': 'espaço', 'tipo_espaco': 'rua', 'rotulo': 'Arborizada'},
    }
    rotas_viagem = {
        'Estrada Rural': {'baralho': 'Rotas de Viagem', 'modo': 'espaço', 'tipo_espaco': 'rota_viagem', 'rotulo': 'Estrada Rural'},
        'Terminal de Balsas': {'baralho': 'Rotas de Viagem', 'modo': 'espaço', 'tipo_espaco': 'rota_viagem', 'rotulo': 'Terminal de Balsas'},
        'Plataforma de Trem': {'baralho': 'Rotas de Viagem', 'modo': 'espaço', 'tipo_espaco': 'rota_viagem', 'rotulo': 'Plataforma de Trem'},
    }
    umbrais = {
        'Portal Decrépito': {'baralho': 'Umbrais', 'modo': 'espaço', 'tipo_espaco': 'umbral', 'rotulo': 'Portal Decrépito'},
        'Caminho Oculto': {'baralho': 'Umbrais', 'modo': 'espaço', 'tipo_espaco': 'umbral', 'rotulo': 'Caminho Oculto'},
        'Passagem Selvagem': {'baralho': 'Umbrais', 'modo': 'espaço', 'tipo_espaco': 'umbral', 'rotulo': 'Passagem Selvagem'},
    }
    return {
        'espacos_vizinhanca': espacos_vizinhanca,
        'espacos_misterio': espacos_misterio,
        'ruas': ruas,
        'rotas_viagem': rotas_viagem,
        'umbrais': umbrais,
    }


def validate_bundle(bundle, cards):
    cartas = bundle['cartas']
    issues = []

    if len(cartas) != 696:
        issues.append(f'Total de cartas esperado 696, obtido {len(cartas)}')
    total_sec = sum(len(c['secoes']) for c in cartas.values())
    if total_sec != 2088:
        issues.append(f'Total de seções esperado 2088, obtido {total_sec}')

    by_kind = {}
    escolha_cards = 0
    sanford_count = 0

    for tts_s, cobj in cartas.items():
        orig_card = cards[tts_s]
        by_kind[cobj['tipo']] = by_kind.get(cobj['tipo'], 0) + 1
        if cobj['modo'] == 'escolha':
            escolha_cards += 1

        # 1. Continuidade de faixas em anomalias e terrores
        if cobj['modo'] in ('perdição no espaço', 'terror na vizinhança'):
            cur = 0
            for idx, sec in enumerate(cobj['secoes']):
                if sec['minimo'] != cur:
                    issues.append(f'{tts_s} p{sec["indice"]}: faixa inicia em {sec["minimo"]}, esperado {cur}')
                if idx < 2:
                    if 'maximo' not in sec or sec['maximo'] < sec['minimo']:
                        issues.append(f'{tts_s} p{sec["indice"]}: faixa intermediária sem maximo válido')
                    cur = sec['maximo'] + 1
                else:
                    if cobj['modo'] == 'terror na vizinhança' and 'maximo' in sec:
                        issues.append(f'{tts_s} p{sec["indice"]}: última faixa de terror deveria ser aberta')

        for sec, orig_sec in zip(cobj['secoes'], orig_card['sections']):
            tag = f"{tts_s} p{sec['indice']} ({sec['rotulo']})"
            body = orig_sec['text']
            if sec.get('menciona_sanford'):
                sanford_count += 1

            # 2. Invariante anti-spoiler na abertura
            ab = sec['abertura']
            bad_keys = FORBIDDEN_OPENING_KEYS.intersection(ab.keys())
            if bad_keys:
                issues.append(f'{tag}: chaves proibidas em abertura: {sorted(bad_keys)}')
            inter = ab['interacao']
            if inter['tipo'] in ('teste', 'alternativa_teste_ou_custo'):
                ts = sec['texto_seguro']
                if PASS_RE.search(ts) or FAIL_RE.search(ts):
                    issues.append(f'{tag}: texto_seguro vaza Se passar/Se falhar: {ts[-100:]!r}')
            elif inter['tipo'] == 'custo_opcional':
                ts = sec['texto_seguro']
                if re.search(r';\s*se\s+(?:você\s+)?(?:o\s+fizer|fizer\s+isso)\b|\bem\s+qualquer\s+um\s+dos\s+casos\b', ts, re.I):
                    issues.append(f'{tag}: texto_seguro vaza desfecho opcional/final: {ts[-100:]!r}')

            # 3. Glifos [Proficiência]±N 1-para-1 (teste ou concentrar)
            printed_tests = [(sk, mod) for _, _, sk, mod in _find_skill_tests(body)]
            parsed_tests, focus_skills = _section_tests_and_focus(sec)
            if sorted(printed_tests) != sorted(parsed_tests):
                issues.append(f'{tag}: testes divergentes impresso={printed_tests} parsed={parsed_tests}')
            raw_focus = re.findall(r'\bconcentr(?:ar|e|a)\s+(?:em\s+)?\[(Conhecimento|Influência|Observação|Força|Determinação)\]', body, re.I)
            if sorted(raw_focus) != sorted(focus_skills):
                issues.append(f'{tag}: concentrar divergente impresso={raw_focus} parsed={focus_skills}')

            # 4. Valores $N explicados
            all_steps = list(_iter_steps(ab)) + list(_iter_steps(sec['desfechos']))
            dollars = [int(x) for x in re.findall(r'\$(\d+)', body)]
            money_vals = []
            for st in all_steps:
                if st.get('tipo') == 'dinheiro' and 'quantidade' in st:
                    money_vals.append(int(st['quantidade']))
                elif st.get('tipo') == 'carta' and ('custo_min' in st or 'custo_max' in st):
                    if 'custo_min' in st:
                        money_vals.append(int(st['custo_min']))
                    if 'custo_max' in st:
                        money_vals.append(int(st['custo_max']))
                elif st.get('tipo') == 'apostar':
                    for mk in ('ganho', 'perda', 'ganho_par', 'ganho_trinca', 'ganho_por_impar', 'custo'):
                        if mk in st:
                            money_vals.append(int(st[mk]))
            if dollars and not money_vals:
                issues.append(f'{tag}: valores $N sem passo dinheiro/apostar: {dollars}')

            # 5. Condições ALL-CAPS contabilizadas
            found_conds = set()
            for raw_c, canon_c in CONDITION_NAMES.items():
                if re.search(rf'\b{re.escape(raw_c)}\b', body):
                    found_conds.add(canon_c)
            step_conds = {st['nome'] for st in all_steps if st.get('tipo') == 'condicao'}
            missing_conds = found_conds - step_conds
            if missing_conds:
                issues.append(f'{tag}: condições ausentes {sorted(missing_conds)}')

            # 6. Indicadores mecânicos essenciais contabilizados
            step_types = {st['tipo'] for st in all_steps}
            checks = [
                (r'\bdanos?\b', {'dano', 'recuperar'}, 'dano'),
                (r'\bhorror(?:es)?\b', {'horror'}, 'horror'),
                (r'\brecuper(?:ar|e|a)\s+(?:um|uma|dois|duas|três|\d+)\s+de\s+(?:vida|sanidade)', {'recuperar'}, 'recuperar'),
                (r'\bperdiç(?:ão|ões)\b', {'perdicao'}, 'perdicao'),
                (r'\bpistas?\b', {'receber_pista', 'fazer_aparecer_pista', 'descartar_pista'}, 'pista'),
                (r'\besp[óo]lios?\b', {'espolio'}, 'espolio'),
                (r'\batrasad[oa]s?\b', {'atrasado'}, 'atrasado'),
                (r'\bfaça\s+aparecer\s+(?:um|uma|dois|duas|\d+)\s+monstros?\b', {'monstro'}, 'monstro'),
                (r'\bdescart(?:e|ar)\s+(?:um|uma|dois|duas|\d+)\s+terrores?\b', {'terror'}, 'terror'),
            ]
            for pat, ok_types, label in checks:
                if re.search(pat, body, re.I):
                    # Ignorar falso positivo "sem dano" / "evita dano" se necessário
                    if label == 'dano' and not re.search(r'\bsofr\w*[^.!?]{0,25}\bdano|\bdano\s+direto|\b(?:um|uma|dois|duas|três|\d+)\s+(?:de\s+)?danos?', body, re.I):
                        continue
                    if label == 'horror' and not re.search(r'\bsofr\w*[^.!?]{0,25}\bhorror|\bhorror\s+direto|\b(?:um|uma|dois|duas|três|\d+)\s+(?:de\s+)?horror', body, re.I):
                        continue
                    if label == 'atrasado' and not re.search(r'\b(?:fique|ficar|fica|torne-se|fiquem|remova|deixe\s+de\s+estar)\s+atrasad', body, re.I):
                        continue
                    if label == 'pista' and not re.search(r'\b(?:receb|faça\s+aparecer|gast|descart|analis)\w*[^.!?]{0,40}\bpistas?\b|\be\s+(?:um|uma|dois|duas|\d+)\s+pistas?\b', body, re.I):
                        continue
                    if label == 'perdicao' and not re.search(r'\b(?:coloc|coloqu|remov|descart|mov|espalh|adicion)\w*[^.!?]{0,50}\bperdiç', body, re.I):
                        continue
                    if not (step_types & ok_types):
                        issues.append(f'{tag}: indicador {label!r} não capturado em passos={sorted(step_types)}')

            # 7. Conferência cruzada contra os 252 programas legados em programas.json
            if 'ops' in orig_sec:
                leg_tests = sorted(legacy_test_specs(orig_sec['ops']))
                if sorted(parsed_tests) != leg_tests:
                    issues.append(f'{tag}: divergência com programas.json legado={leg_tests} parsed={parsed_tests}')

    expected_kinds = {'terror': 24, 'anomalia': 74, 'encontro': 270, 'evento': 328}
    if by_kind != expected_kinds:
        issues.append(f'Contagem por tipo divergente: {by_kind} != {expected_kinds}')
    if escolha_cards != 36:
        issues.append(f'Cartas escolha esperado 36, obtido {escolha_cards}')
    if sanford_count != 7:
        issues.append(f'Seções Sanford esperado 7, obtido {sanford_count}')

    _check_clean(bundle, 'encontros')
    if issues:
        sample = '\n  - '.join(issues[:40])
        raise ValueError(f'Validação Bloco 2 encontrou {len(issues)} divergência(s):\n  - {sample}')


def export_encounters_bundle(cards, areas):
    card_lookup = _build_card_lookup(cards)
    cartas_out = {}
    por_tipo = {}
    por_modo = {}
    secoes_com_teste = 0
    secoes_sanford = 0
    total_secoes = 0

    for c in sorted(cards.values(), key=lambda x: int(x['tts'])):
        kind = c['kind']
        if kind not in ENCOUNTER_KINDS:
            continue
        tts = int(c['tts'])
        secs_raw = c['sections']
        modo = secs_raw[0]['mode']
        retorno = 'descarte_eventos' if kind == 'evento' else 'fundo_baralho'
        secoes_out = []
        for s in secs_raw:
            parsed = parse_section(c, s, secs_raw, card_lookup)
            entry = {
                'indice': int(s['index']),
                'rotulo': s['label'],
                'modo': s['mode'],
                'abertura': parsed['abertura'],
                'desfechos': parsed['desfechos'],
                'texto_seguro': parsed['texto_seguro'],
                'texto_integral': parsed['texto_integral'],
            }
            if s.get('mentionsSanford'):
                entry['menciona_sanford'] = True
                secoes_sanford += 1
            if s['mode'] in ('perdição no espaço', 'terror na vizinhança'):
                label = s['label']
                m = re.fullmatch(r'(\d+)(?:–(\d+)|\+)?', label)
                if not m:
                    raise ValueError(f'Faixa inválida em {tts}: {label!r}')
                entry['minimo'] = int(m.group(1))
                if not label.endswith('+'):
                    entry['maximo'] = int(m.group(2) or m.group(1))
            if entry['abertura']['interacao']['tipo'] in ('teste', 'alternativa_teste_ou_custo'):
                secoes_com_teste += 1
            elif entry['abertura']['interacao']['tipo'] == 'escolha_interna':
                if any('habilidade' in op for op in entry['abertura']['interacao'].get('opcoes', [])):
                    secoes_com_teste += 1
            secoes_out.append(_strip_none(entry))
            total_secoes += 1

        cobj = {
            'tts': tts,
            'tipo': kind,
            'titulo': c['name'],
            'deck': c['deck'],
            'modo': modo,
            'retorno_carta': retorno,
            'secoes': secoes_out,
        }
        if c.get('scenario'):
            cobj['cenario'] = c['scenario']
        cartas_out[str(tts)] = _strip_none(cobj)
        por_tipo[kind] = por_tipo.get(kind, 0) + 1
        por_modo[modo] = por_modo.get(modo, 0) + 1

    resumo = {
        'total_cartas': len(cartas_out),
        'total_secoes': total_secoes,
        'por_tipo': por_tipo,
        'por_modo': por_modo,
        'secoes_com_teste': secoes_com_teste,
        'secoes_sanford': secoes_sanford,
    }
    bundle = {
        'versao': 1,
        'resumo': resumo,
        'mapa_baralhos': _build_deck_map(areas),
        'cartas': cartas_out,
    }
    validate_bundle(bundle, cards)
    return bundle


def compact_for_lua(bundle):
    """Remove textos narrativos integrais para manter `tabletop.lua` compacto e idêntico na lógica."""
    compact_cards = {}
    for k, cobj in bundle['cartas'].items():
        c2 = copy.deepcopy(cobj)
        for sec in c2['secoes']:
            sec.pop('texto_seguro', None)
            sec.pop('texto_integral', None)
        compact_cards[k] = c2
    return compact_cards
