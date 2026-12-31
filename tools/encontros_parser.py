"""Parser determinístico anti-spoiler para as 2.088 seções do Bloco 2.

Transforma cada seção revisada (terror, anomalia, encontro, evento) em duas
camadas estritamente separadas (Regra 443.10):
- `abertura`: passos iniciais imediatos + tipo de interação (sem vazar desfechos!)
- `desfechos`: ramos de resolução revelados apenas após confirmação ou no modo bot.
"""
import re

from encontros_overrides import (
    CONDITION_NAMES,
    IGNORE_ALL_CAPS,
    OPTIONAL_ALLY_HEALS,
    SECTION_OVERRIDES,
    SPECIAL_CARD_ALIASES,
)

SKILL_LIST = r'Conhecimento|Influência|Observação|Força|Determinação'
SKILL_RE = re.compile(rf'\[({SKILL_LIST})\](?:\s*([−+\-]\d+))?')
CONCENTRAR_SKILL_RE = re.compile(rf'\bconcentr(?:ar|e|a)\s+(?:em\s+)?\[({SKILL_LIST})\]', re.I)

NUM_WORDS = {
    'um': 1, 'uma': 1, 'dois': 2, 'duas': 2, 'três': 3, 'tres': 3,
    'quatro': 4, 'cinco': 5, 'seis': 6,
}
NUM_TOKEN = r'(?:um|uma|dois|duas|três|tres|quatro|cinco|seis|\d+)'

ALWAYS_AFTER_RE = re.compile(
    r'(?:^|(?<=[.!?]))\s*(Em qualquer um dos casos|Em ambos os casos|Fazendo ou não(?: isso)?|Passando ou não|Comprando ou não(?:\s+comprando\s+algo|\s+um\s+feitiço)?|Independente(?:mente)?\s+(?:do\s+resultado|disso|da\s+escolha)|(?=Você\s+pode\s+continuar\s+comprando))(?:\b[,:\s]*)?(.*)$',
    re.I,
)

PASS_RE = re.compile(
    r'(?:^|(?<=[.!?])\s*|["”]\s*)(?:Se,?\s+(?:você\s+)?(?:passar|for\s+bem[\s\-]?sucedid[oa]|tiver\s+sucesso)|Para\s+cada\s+sucesso)',
    re.I,
)
FAIL_RE = re.compile(
    r'(?:(?:^|(?<=[.!?,])\s*|["”]\s*)Se\s+(?:você\s+)?falhar|(?:^|(?<=[.!?])\s*|["”]\s*)Caso\s+contrário)',
    re.I,
)
PASS_OR_COST_RE = re.compile(
    r'(?:^|(?<=[.!?])\s*)Se\s+(?:você\s+)?passar\s+ou\s+(?:gastar|pagar|descartar|receber|ficar|sofrer|dar)[^,.!?;]*[,:]?\s*',
    re.I,
)
OPT_THEN_RE = re.compile(
    r'(?:^|(?<=[.!?;])\s*)Se\s+(?:você\s+)?(?:o\s+fizer|fizer\s+isso|ficar\s+atrasad[oa]|escolher\s+(?:fazer\s+isso|pagar|aceitar|comprar|adquirir)|comprar(?:\s+qualquer\s+coisa|\s+algo|\s+um|\s+algum)?|adquirir(?:\s+qualquer\s+coisa|\s+algo|\s+um|\s+algum)?|aceitar|decidir|pagar|gastar|descartar)\b[^,.!?;]*[,:]?\s*',
    re.I,
)
ELSE_RE = re.compile(
    r'(?:^|(?<=[.!?;])\s*)(?:Caso\s+contrário|Caso\s+negue(?:\s+o\s+favor)?|Se\s+(?:você\s+)?(?:recusar|negar(?:\s+a\s+oferta)?)|Se\s+(?:você\s+)?não(?:\s+o\s+fizer|\s+puder|\s+pagar|\s+gastar|\s+comprar|\s+adquirir|\s+descartar|\s+quiser|\s+aceitar)?)\b[,:\s]*',
    re.I,
)
OPT_COST_SENT_RE = re.compile(
    r'\bVocê\s+pode\s+(?:(?:lhe|lhes)\s+)?(?:gastar|pagar|descartar|dar|doar|sofrer|ficar\s+atrasad[oa]|ficar\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]+|comprar|comprá-l[oa]s?|adquirir|adquiri-l[oa]s?|pegar|vender|concentrar|aposentar|colocar\s+\$\d+|(?:receber|ganhar)\s+(?:uma?\s+)?(?:condição\s+de\s+)?PACTO\s+OBSCURO|[^.!?]{1,65}\b(?:pagando\s+\$\d+|e\s+ficar\s+FATIGADO|e\s+sofrer\s+(?:um|uma|dois|duas|\d+)\s+(?:de\s+)?(?:danos?|horror(?:es)?)|e\s+(?:receber|ganhar)\s+(?:uma?\s+)?(?:condição\s+de\s+)?PACTO\s+OBSCURO))\b',
    re.I,
)
UNLESS_SENT_RE = re.compile(
    r'([^.!?]*?\ba\s+menos\s+que\b[^.!?]*[.!?]?)',
    re.I,
)
ALT_TEST_COST_RE = re.compile(
    rf'(?:\bOu\s+teste\s+\[({SKILL_LIST})\](?:\s*([−+\-]\d+))?|\bTeste\s+\[({SKILL_LIST})\](?:\s*([−+\-]\d+))?[^.!?]*?\bou\s+(?:gast|pag|descart|fic|sofr|dar)|\bVocê\s+pode\s+(?:gast|pag|descart|fic|sofr|adquir|compr)[^.!?]*?\bou\s+test(?:e|ar)\s+\[({SKILL_LIST})\](?:\s*([−+\-]\d+))?)',
    re.I,
)
ALL_CAPS_RE = re.compile(r"\b[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][A-ZÁÀÂÃÉÊÍÓÔÕÚÇ0-9\-’'\. ]{2,}\b")


def _parse_int(tok):
    t = str(tok).strip().lower()
    if t.isdigit():
        return int(t)
    return NUM_WORDS.get(t, 1)


def _strip_none(obj):
    if isinstance(obj, dict):
        return {k: _strip_none(v) for k, v in obj.items() if v is not None}
    if isinstance(obj, list):
        return [_strip_none(v) for v in obj]
    return obj


def _parse_mod(mod):
    if not mod:
        return 0
    return int(mod.replace('−', '-'))


def _find_skill_tests(text):
    """Retorna [(start, end, skill, mod)] ignorando `concentrar [Skill]`."""
    ignore_spans = set()
    for m in CONCENTRAR_SKILL_RE.finditer(text):
        ignore_spans.add(m.end(1) + 1)
    out = []
    for m in SKILL_RE.finditer(text):
        if m.end(1) + 1 in ignore_spans:
            continue
        out.append((m.start(), m.end(), m.group(1), _parse_mod(m.group(2))))
    return out


def _norm_title(s):
    s = s.strip().replace('’', "'")
    s = re.sub(r'\s+', ' ', s)
    return s.upper()


def _resolve_special(raw_name, card_lookup):
    """Resolve um nome ALL-CAPS para (categoria, nome_canonico, card_tts|None)."""
    key = _norm_title(raw_name)
    if key in IGNORE_ALL_CAPS:
        return None
    if key in CONDITION_NAMES:
        cname = CONDITION_NAMES[key]
        cid = SPECIAL_CARD_ALIASES[key][2]
        return ('condicao', cname, cid)
    if key in SPECIAL_CARD_ALIASES:
        return SPECIAL_CARD_ALIASES[key]
    if key in card_lookup:
        kind, title, tts = card_lookup[key]
        return (kind, title, tts)
    # Tentar remover artigo inicial O/A/OS/AS
    stripped = re.sub(r'^(?:O|A|OS|AS)\s+', '', key)
    if stripped != key and stripped in card_lookup:
        kind, title, tts = card_lookup[stripped]
        return (kind, title, tts)
    return None


def _build_card_lookup(cards):
    """Índice uppercase -> (categoria_simplificada, titulo, tts) para cartas referenciáveis."""
    cat_map = {
        'especial': 'especial',
        'aliado': 'aliado',
        'item': 'item',
        'feitiço': 'feitico',
        'condição': 'condicao',
    }
    lookup = {}
    for c in cards.values():
        kind = c.get('kind')
        if kind not in cat_map:
            continue
        title = c.get('name', '').strip()
        if not title:
            continue
        lookup[_norm_title(title)] = (cat_map[kind], title, int(c['tts']))
    return lookup


def _split_sentences(text):
    parts = re.split(r'(?<=[.!?])\s+', text.strip())
    return [p.strip() for p in parts if p.strip()]


def _extract_effects_from_sentence(sent, card_lookup, *, include_costs=True):
    """Extrai passos tipados em ordem de aparição numa frase em português."""
    events = []  # lista de (pos_inicio, step_dict)
    low = sent.lower()

    def add(pos, step):
        events.append((pos, step))

    # 1. Concentrar (ganhar ou gastar)
    for m in re.finditer(r'\b(?:gast|descart)(?:ar|e|a)\s+(um|uma|dois|duas|\d+)\s+(?:fichas?\s+de\s+|de\s+)?concentraç(?:ão|ões)\b', sent, re.I):
        if include_costs:
            add(m.start(), {'tipo': 'concentrar', 'acao': 'gastar', 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(rf'\bconcentr(?:ar|e|a)\s+(?:em\s+)?\[({SKILL_LIST})\]', sent, re.I):
        step = {
            'tipo': 'concentrar',
            'habilidade': m.group(1),
            'quantidade': 1,
            'opcional': bool(re.search(r'\bpode\b', sent[:m.start() + 12], re.I)),
        }
        if re.search(r'acima do limite|além do limite|mesmo se já|exced[ae]r?\s+(?:o\s+)?(?:seu\s+)?limite', low):
            step['acima_limite'] = True
        add(m.start(), step)
    for m in re.finditer(r'\bconcentr(?:e|ar|a)(?:-se)?\b', sent, re.I):
        if any(e[1]['tipo'] == 'concentrar' and abs(e[0] - m.start()) < 12 for e in events):
            continue
        tail = sent[m.start():m.start() + 70]
        if not re.search(r'\[|uma habilidade|profici|per[íi]ci|uma vez|duas vezes|cada uma das suas', tail, re.I):
            continue
        step = {'tipo': 'concentrar', 'quantidade': 1}
        if re.search(r'cada\s+uma\s+das\s+suas\s+(?:profici|per[íi]ci)|todas\s+as\s+(?:suas\s+)?(?:profici|per[íi]ci)', tail, re.I):
            step['todas'] = True
        elif re.search(r'\b(?:duas|2)\b', tail[:40], re.I):
            step['quantidade'] = 2
            if re.search(r'\bat[ée]\s+(?:duas|2)\b', tail[:40], re.I):
                step['opcional'] = True
        if re.search(r'acima do limite|além do limite|mesmo se já|exced[ae]r?\s+(?:o\s+)?(?:seu\s+)?limite', low):
            step['acima_limite'] = True
        add(m.start(), step)

    # 2. Pistas (inclui frases compostas e analisar/fazer aparecer)
    for m in re.finditer(r'\bcoloque\s+(?:na\s+ficha\s+d[eo]\s+cenário\s+(?:uma?|1)\s+pista|(?:uma?|1)\s+pista[^.]{0,30}ficha\s+d[eo]\s+cenário)', sent, re.I):
        add(m.start(), {'tipo': 'receber_pista', 'destino': 'ficha_cenario', 'quantidade': 1})
    for m in re.finditer(r'\bfaça\s+aparecer\s+(um|uma|dois|duas|três|\d+)\s+pistas?\b', sent, re.I):
        add(m.start(), {'tipo': 'fazer_aparecer_pista', 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(r'\bfazer\s+aparecer(?:\s+ou\s+analisar)?\s+(?:(um|uma|dois|duas|três|\d+)\s+)?pistas?\b', sent, re.I):
        qty = _parse_int(m.group(1)) if m.group(1) else 1
        step = {'tipo': 'fazer_aparecer_pista', 'quantidade': qty}
        if 'analisar' in m.group(0).lower():
            step['ou_analisar'] = True
        add(m.start(), step)
    for m in re.finditer(r'\banalis(?:ar|e)\s+(um|uma|dois|duas|três|\d+)\s+pistas?\b', sent, re.I):
        if any(e[1]['tipo'] == 'fazer_aparecer_pista' and abs(e[0] - m.start()) < 30 for e in events):
            continue
        add(m.start(), {'tipo': 'receber_pista', 'origem': 'analisar', 'quantidade': _parse_int(m.group(1))})
    pista_covered = set()
    for m in re.finditer(r'\b(?:receb(?:a|er|e)|ganh(?:a|ar|e))\s+(um|uma|dois|duas|três|\d+)\s+pistas?(?:\s+(?:de|do)\s+(?:sua\s+vizinhança|seu\s+(?:espaço|local)|vizinhança|qualquer\s+(?:espaço|vizinhança)))?', sent, re.I):
        frag = m.group(0).lower()
        origem = 'vizinhanca'
        if 'espaço' in frag or 'local' in frag:
            origem = 'espaco'
        elif 'qualquer' in frag:
            origem = 'qualquer'
        add(m.start(), {'tipo': 'receber_pista', 'origem': origem, 'quantidade': _parse_int(m.group(1))})
        pista_covered.add(m.start())
    for m in re.finditer(r'\b(?:e|ou)\s+(um|uma|dois|duas|três|\d+)\s+pistas?(?:\s+(?:de|do)\s+(?:sua\s+vizinhança|seu\s+(?:espaço|local)|vizinhança|qualquer\s+(?:espaço|vizinhança)))?', sent, re.I):
        if any(abs(m.start() - c) < 10 for c in pista_covered):
            continue
        if not re.search(r'\breceb|\bganh|\bobtenh', sent[:m.start()], re.I):
            continue
        frag = m.group(0).lower()
        origem = 'vizinhanca'
        if 'espaço' in frag or 'local' in frag:
            origem = 'espaco'
        elif 'qualquer' in frag:
            origem = 'qualquer'
        add(m.start(), {'tipo': 'receber_pista', 'origem': origem, 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(r'\b(?:gast|descart)(?:e|ar|a)\s+(um|uma|dois|duas|três|\d+)\s+pistas?\b', sent, re.I):
        if include_costs:
            add(m.start(), {'tipo': 'descartar_pista', 'quantidade': _parse_int(m.group(1))})

    # 3. Dinheiro ($N)
    dollar_covered = set()
    for m in re.finditer(r'\bcom\s+(?:o\s+)?valor\s+de\s+\$(\d+)\s+ou\s+(?:mais|menos)\b', sent, re.I):
        dollar_covered.add(m.start(1))
    for m in re.finditer(r'\breceb(?:a|er|e)\s+(?:um\s+espólio\s+e\s+)?\$(\d+)\b(\s+para\s+cada\s+sucesso)?', sent, re.I):
        step = {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': int(m.group(1))}
        if m.group(2):
            step['por_sucesso'] = True
        add(m.start(), step)
        dollar_covered.add(m.start(1))
    for m in re.finditer(r'\b(?:gast(?:a|ar|e)|pag(?:ar|e|ando)|do(?:a|ar|e)|(?:lhe|lhes)\s+dar)\s+\$(\d+)\b', sent, re.I):
        if include_costs and m.start(1) not in dollar_covered:
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': int(m.group(1))})
            dollar_covered.add(m.start(1))
    for m in re.finditer(r'\b(?:ganh(?:a|ar|e)|obtenh(?:a)|adicion(?:a|e)|dá|paga|devolv(?:a|e))\s+(?:um\s+espólio\s+e\s+)?\$(\d+)\b', sent, re.I):
        if m.start(1) in dollar_covered:
            continue
        add(m.start(), {'tipo': 'dinheiro', 'acao': 'receber', 'quantidade': int(m.group(1))})
        dollar_covered.add(m.start(1))
    for m in re.finditer(r'\bdescart(?:a|ar|e)\s+\$(\d+)\b', sent, re.I):
        if m.start(1) not in dollar_covered:
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'descartar', 'quantidade': int(m.group(1))})
            dollar_covered.add(m.start(1))
    for m in re.finditer(r'\bperd(?:a|er|e)\s+\$(\d+)\b', sent, re.I):
        if m.start(1) not in dollar_covered:
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'descartar', 'quantidade': int(m.group(1))})
            dollar_covered.add(m.start(1))
    for m in re.finditer(r'\bpor\s+\$(\d+)\b', sent, re.I):
        if m.start(1) in dollar_covered:
            continue
        # Ex.: "por $2 cada um" (venda) ou "por $3" (custo)
        if re.search(r'cada\s+um', sent[m.end():m.end() + 15], re.I):
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'vender', 'quantidade': int(m.group(1))})
        else:
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'gastar', 'quantidade': int(m.group(1))})
        dollar_covered.add(m.start(1))
    # Qualquer $N restante (ex.: "$1" isolado em "receba ... $2")
    for m in re.finditer(r'\$(\d+)', sent):
        if m.start(1) in dollar_covered:
            continue
        ctx_before = sent[max(0, m.start() - 25):m.start()].lower()
        if any(w in ctx_before for w in ('gast', 'pag', 'custa', 'cobrar', 'troca', 'coloc')):
            acao = 'gastar'
        elif any(w in ctx_before for w in ('descart', 'perd')):
            acao = 'descartar'
        else:
            acao = 'receber'
        add(m.start(), {'tipo': 'dinheiro', 'acao': acao, 'quantidade': int(m.group(1))})
    for m in re.finditer(r'\b(?:pagar\s+(?:uma?\s+contribuiç[ãa]o|algo)|doar\s+dinheiro)\b', sent, re.I):
        if not any(e[1]['tipo'] == 'dinheiro' for e in events):
            add(m.start(), {'tipo': 'dinheiro', 'acao': 'gastar', 'variavel': True})

    # 4. Espólios (inclui frases compostas, "dar/doar/pagar/vender" e "mais um espólio")
    esp_covered = set()
    for m in re.finditer(rf'\breceb(?:a|er|e)\s+(?:mais\s+)?({NUM_TOKEN})\s+esp[óo]lios?\b', sent, re.I):
        add(m.start(), {'tipo': 'espolio', 'acao': 'receber', 'quantidade': _parse_int(m.group(1))})
        esp_covered.add(m.start())
    for m in re.finditer(rf'(?:\be|,)\s+({NUM_TOKEN})\s+esp[óo]lios?\b', sent, re.I):
        if any(abs(m.start() - c) < 10 for c in esp_covered):
            continue
        if not re.search(r'\breceb|\bganh|\bobtenh', sent[:m.start()], re.I):
            continue
        add(m.start(), {'tipo': 'espolio', 'acao': 'receber', 'quantidade': _parse_int(m.group(1))})
        esp_covered.add(m.start())
    for m in re.finditer(rf'\b(gast|descart|entregu|pagu|pag|doa|d)(?:a|ar|ando|r|e|ê|o)?\s+({NUM_TOKEN})\s+esp[óo]lios?\b', sent, re.I):
        if include_costs and not any(abs(m.start() - c) < 10 for c in esp_covered):
            verb = m.group(1).lower()
            acao = 'descartar' if 'descart' in verb else 'gastar'
            add(m.start(), {'tipo': 'espolio', 'acao': acao, 'quantidade': _parse_int(m.group(2))})
            esp_covered.add(m.start())
    for m in re.finditer(r'\bvender\s+quantos\s+esp[óo]lios\b', sent, re.I):
        if include_costs:
            add(m.start(), {'tipo': 'espolio', 'acao': 'vender', 'quantidade': 1, 'multiplo': True})
            esp_covered.add(m.start())
    for m in re.finditer(rf'\bou\s+({NUM_TOKEN})\s+esp[óo]lios?\b', sent, re.I):
        if include_costs and not any(abs(m.start() - c) < 10 for c in esp_covered):
            if re.search(r'\b(gast|descart|entregu|pag|doa|dar|dê)', sent[:m.start()], re.I):
                add(m.start(), {'tipo': 'espolio', 'acao': 'gastar', 'quantidade': _parse_int(m.group(1))})

    # 5. Dano e horror (incluindo direto, "até N", alvo aliado e alocação obrigatória em aliado)
    damage_spans = []
    for m in re.finditer(
        rf'\bsofr(?:a|er|e)\s+(?:at[ée]\s+)?({NUM_TOKEN})\s+(?:de\s+)?(danos?|horror(?:es)?)(\s+diretos?)?(?:\s+e\s+({NUM_TOKEN})\s+(?:de\s+)?(danos?|horror(?:es)?)(\s+diretos?)?)?',
        sent,
        re.I,
    ):
        clause_before = re.split(r'[.;]', sent[:m.start()].lower())[-1]
        ally_target = None
        if re.search(r'\bum\s+aliado\s+no\s+seu\s+espa[çc]o\s*$', clause_before):
            ally_target = 'aliado_espaco'
        elif re.search(r'\bum\s+aliado\s*$', clause_before):
            ally_target = 'aliado'
        rest_after = sent[m.end():].lower()
        must_ally = bool(re.search(r'\bdeve\s+alocar\s+ess[ea]\s+dano(?:\s+(?:e|ou)\s+horror)?\s+a\s+um\s+aliado\b', rest_after))
        q1 = _parse_int(m.group(1))
        k1 = 'horror' if m.group(2).lower().startswith('horror') else 'dano'
        s1 = {'tipo': k1, 'quantidade': q1}
        if m.group(3):
            s1['direto'] = True
        if ally_target:
            s1['alvo'] = ally_target
        if must_ally:
            s1['alocar_aliado'] = True
        add(m.start(), s1)
        damage_spans.append((m.start(), m.end()))
        if m.group(4) and m.group(5):
            q2 = _parse_int(m.group(4))
            k2 = 'horror' if m.group(5).lower().startswith('horror') else 'dano'
            s2 = {'tipo': k2, 'quantidade': q2}
            if m.group(6):
                s2['direto'] = True
            if ally_target:
                s2['alvo'] = ally_target
            if must_ally:
                s2['alocar_aliado'] = True
            add(m.start(4), s2)
    # Dano/horror fora de "sofra" (ex.: "cause dois de dano a um monstro" ou "sofre um horror")
    for m in re.finditer(rf'\b({NUM_TOKEN})\s+(?:de\s+)?(danos?|horror(?:es)?)(\s+diretos?)?\b', sent, re.I):
        if any(a <= m.start() < b for a, b in damage_spans):
            continue
        before = sent[max(0, m.start() - 28):m.start()].lower()
        after = sent[m.end():m.end() + 25].lower()
        if any(w in before for w in ('sem ', 'evita', 'evitar', 'imped', 'cancela', 'recuper', 'curar', 'custo de')):
            continue
        if any(w in after for w in ('a menos que',)):
            pass
        is_monster_dmg = bool(re.search(r'monstro|criatura|fer[oa]|inimig', before + ' ' + after))
        if not is_monster_dmg and not any(w in before for w in ('caus', 'receb', 'sofr', 'lev', 'e ')):
            continue
        k = 'horror' if m.group(2).lower().startswith('horror') else 'dano'
        step = {'tipo': k, 'quantidade': _parse_int(m.group(1))}
        if m.group(3):
            step['direto'] = True
        if is_monster_dmg:
            step['alvo'] = 'monstro'
        add(m.start(), step)

    # 6. Recuperar vida / sanidade
    heal_spans = []
    for m in re.finditer(r'\brecuper(?:ar|e|a|em)\s+toda\s+a\s+(?:sua\s+)?vida\s+e\s+(?:toda\s+a\s+(?:sua\s+)?)?sanidade\b', sent, re.I):
        prefix = sent[max(0, m.start() - 65):m.start()].lower()
        alvo = 'voce_ou_aliado' if ('você ou um aliado' in prefix or 'voce ou um aliado' in prefix) else 'proprio'
        add(m.start(), {'tipo': 'recuperar', 'vida': 99, 'sanidade': 99, 'alvo': alvo})
        heal_spans.append((m.start(), m.end()))
    for m in re.finditer(
        rf'\b(?:recuper(?:ar|e|a|em)|recupe|receb(?:a|er|e))\s+(?:mais\s+)?({NUM_TOKEN})\s+(?:pontos?\s+(?:adicionais\s+)?de\s+|de\s+)?(vidas?|sanidades?)(?:\s+e\s+(?:mais\s+)?({NUM_TOKEN})\s+(?:pontos?\s+(?:adicionais\s+)?de\s+|de\s+)?(vidas?|sanidades?))?',
        sent,
        re.I,
    ):
        if any(a <= m.start() < b for a, b in heal_spans):
            continue
        vida, san = 0, 0
        if m.group(2).lower().startswith('vida'):
            vida = _parse_int(m.group(1))
        else:
            san = _parse_int(m.group(1))
        if m.group(3) and m.group(4):
            if m.group(4).lower().startswith('vida'):
                vida = _parse_int(m.group(3))
            else:
                san = _parse_int(m.group(3))
        prefix = sent[max(0, m.start() - 75):m.start()].lower()
        if re.search(r'cada\s+(?:aliado\s+e\s+investigador|investigador\s+e\s+aliado)\s+no\s+seu\s+espa[çc]o', prefix):
            alvo = 'espaco'
        elif 'você e todos os seus aliados' in prefix or 'voce e todos os seus aliados' in prefix or 'você e seus aliados' in prefix:
            alvo = 'voce_e_aliados'
        elif 'você ou um aliado' in prefix or 'voce ou um aliado' in prefix:
            alvo = 'voce_ou_aliado'
        elif 'todos os investigadores' in prefix or 'cada investigador' in prefix:
            alvo = 'todos'
        elif 'outro investigador' in prefix:
            alvo = 'outro'
        else:
            alvo = 'proprio'
        add(m.start(), {'tipo': 'recuperar', 'vida': vida, 'sanidade': san, 'alvo': alvo})

    # 7. Atrasado
    for m in re.finditer(r'\b(?:fique|ficar|fica|torne-se|fiquem)\s+atrasad[oa]s?\b', sent, re.I):
        add(m.start(), {'tipo': 'atrasado', 'acao': 'ficar'})
    for m in re.finditer(r'\b(?:não\s+está\s+mais|deixe\s+de\s+estar|remova)\s+atrasad[oa]s?\b', sent, re.I):
        add(m.start(), {'tipo': 'atrasado', 'acao': 'remover'})

    # 8. Perdição
    for m in re.finditer(rf'\b(coloque|colocar|coloca|adicione)\s+({NUM_TOKEN})\s+perdiç(?:ão|ões)\b', sent, re.I):
        alvo = 'ficha_cenario' if 'ficha' in sent[m.end():m.end() + 40].lower() else (
            'vizinhanca' if 'vizinhan' in sent[m.end():m.end() + 40].lower() else 'espaco'
        )
        add(m.start(), {'tipo': 'perdicao', 'acao': 'colocar', 'quantidade': _parse_int(m.group(2)), 'alvo': alvo})
    for m in re.finditer(rf'\b(remova|remover|remove|descarte|descartar)\s+(?:no\s+m[áa]ximo\s+|at[ée]\s+|um\s+n[úu]mero\s+igual\s+de\s+)?({NUM_TOKEN})?\s*perdiç(?:ão|ões)\b', sent, re.I):
        frag_after = sent[m.end():m.end() + 55].lower()
        if 'cada um de dois' in frag_after or 'dois espaços' in frag_after:
            alvo = 'dois_espacos'
        elif 'vizinhança' in frag_after:
            alvo = 'vizinhanca'
        elif 'qualquer um espaço' in frag_after or 'um único espaço' in frag_after:
            alvo = 'um_espaco'
        elif 'qualquer' in frag_after:
            alvo = 'qualquer_espaco'
        elif 'ficha' in frag_after:
            alvo = 'ficha_cenario'
        else:
            alvo = 'espaco'
        qty = _parse_int(m.group(2)) if m.group(2) else 1
        step = {'tipo': 'perdicao', 'acao': 'remover', 'quantidade': qty, 'alvo': alvo}
        if 'número igual' in m.group(0).lower() or 'numero igual' in m.group(0).lower():
            step['igual_ao_custo'] = True
        add(m.start(), step)
    for m in re.finditer(rf'\bmov(?:a|er|e)\s+({NUM_TOKEN})\s+perdiç(?:ão|ões)\b', sent, re.I):
        add(m.start(), {'tipo': 'perdicao', 'acao': 'mover', 'quantidade': _parse_int(m.group(1)), 'alvo': 'ficha_cenario'})
    for m in re.finditer(r'\bespalh(?:e|ar|a)\s+(?:a\s+)?perdiç(?:ão|ões)(?:\s+({NUM_TOKEN})\s+vez(?:es)?)?\b'.replace('{NUM_TOKEN}', NUM_TOKEN), sent, re.I):
        qty = _parse_int(m.group(1)) if m.group(1) else 1
        add(m.start(), {'tipo': 'perdicao', 'acao': 'espalhar', 'quantidade': qty, 'alvo': 'evento'})

    # 9. Terror
    for m in re.finditer(rf'\b(descarte|descartar|remova|remover)\s+({NUM_TOKEN})\s+terrores?\b', sent, re.I):
        add(m.start(), {'tipo': 'terror', 'acao': 'descartar', 'quantidade': _parse_int(m.group(2)), 'alvo': 'vizinhanca'})
    for m in re.finditer(rf'\b(coloque|colocar|espalhe|espalhar)\s+(?:({NUM_TOKEN})\s+)?terrores?\b', sent, re.I):
        qty = _parse_int(m.group(2)) if m.group(2) else 1
        add(m.start(), {'tipo': 'terror', 'acao': 'colocar', 'quantidade': qty, 'alvo': 'vizinhanca'})

    # 10. Monstros
    for m in re.finditer(r'\bfaça\s+aparecer\s+(um|uma|dois|duas|\d+)\s+monstros?\b', sent, re.I):
        step = {'tipo': 'monstro', 'acao': 'aparecer', 'quantidade': _parse_int(m.group(1))}
        after = sent[m.end():m.end() + 55].lower()
        if any(w in after for w in ('não-humano', 'nao-humano', 'não humano', 'nao humano')):
            step['filtro'] = 'nao_humano'
        if 'seu espaço' in after or 'no seu espaço' in after:
            step['espaco'] = 'atual'
        if 'deixe-o exausto' in after or 'exausto' in after:
            step['exausto'] = True
        add(m.start(), step)
    for m in re.finditer(r'\bderrote\s+(um|uma|\d+)\s+monstros?\b', sent, re.I):
        add(m.start(), {'tipo': 'monstro', 'acao': 'derrotar', 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(r'\bdeix(?:e|ar)\s+exaust[oa]\s+(um|uma|\d+)\s+monstros?\b', sent, re.I):
        add(m.start(), {'tipo': 'monstro', 'acao': 'exaurir', 'quantidade': _parse_int(m.group(1)), 'alvo': 'qualquer_espaco' if 'qualquer espaço' in low else 'espaco'})

    # 11. Movimento
    for m in re.finditer(r'\bmov(?:a|er|e)(?:-se)?\s+diretamente\s+(?:para\s+o|ao)\s+espaço\s+instável\b', sent, re.I):
        add(m.start(), {'tipo': 'mover', 'destino': 'espaco_instavel'})
    for m in re.finditer(r'\bmov(?:a|er|e)(?:-se)?\s+para\s+qualquer\s+espaço\b', sent, re.I):
        add(m.start(), {'tipo': 'mover', 'destino': 'qualquer_espaco'})
    for m in re.finditer(r'\b(?:mov(?:a|er|e)(?:-se)?|pode\s+(?:se|ser)\s+mover)\s+(?:até\s+)?(um|uma|dois|duas|\d+)\s+espaços?\b', sent, re.I):
        step = {'tipo': 'mover', 'destino': 'espaco', 'quantidade': _parse_int(m.group(1))}
        before_mv = sent[max(0, m.start() - 15):m.start()].lower()
        before_dis = sent[max(0, m.start() - 55):m.start()].lower()
        after_mv = sent[m.end():m.end() + 55].lower()
        if re.search(r'desengajar(?:-se)?\s+de\s+todos\s+os\s+monstros', before_dis):
            step['desengajar'] = True
        if 'pode' in m.group(0).lower() or re.search(r'\bpode\b', before_mv) or (step.get('desengajar') and re.search(r'\bpode\b', before_dis)):
            step['opcional'] = True
        if re.search(r'ignore\s+monstros\s+durante\s+esse\s+movimento', after_mv):
            step['ignorar_monstros'] = True
        if 'qualquer investigador' in sent[max(0, m.start() - 40):m.start()].lower():
            step['alvo'] = 'qualquer_investigador'
        elif re.search(r'\boutro investigador\b', sent[max(0, m.start() - 40):m.start()], re.I):
            step['alvo'] = 'outro_investigador'
        if 'estrada rural' in low or 'terminal de balsa' in low or 'plataforma de trem' in low or 'passagem selvagem' in low or 'portal decrépito' in low or 'caminho oculto' in low:
            step['destino'] = 'espaco_ou_mesmo_tipo'
        add(m.start(), step)

    # 12. Cartas genéricas (item comum, item de curiosidade, feitiço, aliado, condição, vitrine, revelar)
    revelar_covered = set()
    for m in re.finditer(r'\brevele\s+(?:os\s+|as\s+)?(um|uma|dois|duas|três|quatro|\d+)\s+(?:primeir[oa]s?\s+)?(itens?|feitiços?|aliados?|cartas?)(?:\s+do\s+topo(?:\s+do\s+baralho(?:\s+de\s+(itens?|feitiços?|aliados?))?)?)?', sent, re.I):
        kind_tok = (m.group(3) or m.group(2)).lower()
        if kind_tok.startswith('carta') and not m.group(3):
            continue
        cat = 'feitico' if kind_tok.startswith('feit') else ('aliado' if kind_tok.startswith('aliad') else 'item')
        add(m.start(), {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': cat, 'quantidade': _parse_int(m.group(1))})
        revelar_covered.add(m.start())
    for m in re.finditer(r'\brevele\s+o\s+(feitiço|item|aliado)\s+do\s+topo\s+do\s+baralho\b', sent, re.I):
        if any(abs(m.start() - c) < 10 for c in revelar_covered):
            continue
        kind_tok = m.group(1).lower()
        cat = 'feitico' if kind_tok.startswith('feit') else ('aliado' if kind_tok.startswith('aliad') else 'item')
        add(m.start(), {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': cat, 'quantidade': 1})
        revelar_covered.add(m.start())
    for m in re.finditer(r'\bcompre\s+(?:os\s+)?(dois|duas|três|quatro|\d+)\s+feitiços?\s+(?:do\s+topo\s+)?do\s+baralho[,;]?\s*receba\s+um\b', sent, re.I):
        add(m.start(), {'tipo': 'carta', 'acao': 'revelar_topo', 'categoria': 'feitico', 'quantidade': _parse_int(m.group(1))})
        add(m.start() + 1, {'tipo': 'carta', 'acao': 'receber_uma_revelada', 'categoria': 'feitico'})
        add(m.start() + 2, {'tipo': 'carta', 'acao': 'restante_fundo', 'categoria': 'feitico'})
        revelar_covered.add(m.start())
    for m in re.finditer(r'\bcoloque\s+uma\s+das\s+cartas\s+restantes\s+no\s+topo\s+do\s+baralho\b', sent, re.I):
        add(m.start(), {'tipo': 'carta', 'acao': 'restante_uma_topo', 'categoria': 'feitico'})
    for m in re.finditer(r'\bcoloque\s+o\s+feitiço\s+ou\s+em\s+cima\s+ou\s+debaixo\s+do\s+baralho\b', sent, re.I):
        add(m.start(), {'tipo': 'carta', 'acao': 'topo_ou_fundo', 'categoria': 'feitico'})
    for m in re.finditer(r'\breceb(?:a|er)\s+(?:um\s+deles|esse\s+feitiço)\b', sent, re.I):
        if any(e[1].get('acao') == 'receber_uma_revelada' for e in events):
            continue
        add(m.start(), {'tipo': 'carta', 'acao': 'receber_uma_revelada', 'categoria': 'feitico'})
    for m in re.finditer(r'\b(?:adquir(?:a|ir)|compr(?:e|ar)|continuar\s+comprando)\s+(?:da\s+vitrine\s+)?(?:qualquer\s+(?:n[úu]mero|quantidade)\s+(?:de\s+)?|um|uma|quantos|quanto|qualquer|até\s+\w+)?\s*(?:dos?\s+|deles?\s+)?(?:da\s+vitrine\s+)?(ite(?:m|ns)\s+comu(?:m|ns)|ite(?:m|ns)\s+de\s+curiosidade|feitiços?|aliados?|deles)\b', sent, re.I):
        frag = m.group(1).lower()
        step = {'tipo': 'carta', 'acao': 'comprar'}
        if 'comum' in frag or 'comuns' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'comum'
        elif 'curiosidade' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'curiosidade'
        elif 'feit' in frag or (frag == 'deles' and ('feitiç' in sent.lower() or 'deles' in frag)):
            step['categoria'] = 'feitico'
        elif 'aliad' in frag:
            step['categoria'] = 'aliado'
        else:
            step['categoria'] = 'item'
        if 'vitrine' in low:
            step['vitrine'] = True
        if 'metade do preço' in low:
            step['metade_preco'] = True
            step['arredondamento'] = 'baixo' if 'para baixo' in low else 'cima'
        low_m = m.group(0).lower()
        if 'quantos' in low_m or 'qualquer número' in low_m or 'qualquer numero' in low_m or 'qualquer quantidade' in low_m or 'quanto ' in low_m:
            step['multiplo'] = True
        add(m.start(), step)
    for m in re.finditer(r'\bpegar\s+(um|uma|dois|duas|\d+)?\s*(item\s+comum|item\s+de\s+curiosidade|feitiço|aliado)\b', sent, re.I):
        frag = m.group(2).lower()
        step = {'tipo': 'carta', 'acao': 'receber', 'quantidade': _parse_int(m.group(1)) if m.group(1) else 1}
        if 'comum' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'comum'
        elif 'curiosidade' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'curiosidade'
        elif 'feit' in frag:
            step['categoria'] = 'feitico'
        else:
            step['categoria'] = 'aliado'
        add(m.start(), step)
    for m in re.finditer(r'\bdescart(?:e|ar)\s+e\s+substituir\s+(?:até\s+)?(um|uma|dois|duas|\d+)\s+itens?\s+da\s+vitrine\b', sent, re.I):
        add(m.start(), {'tipo': 'carta', 'acao': 'substituir_vitrine', 'categoria': 'item', 'vitrine': True, 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(r'\bfazer\s+trocas\b', sent, re.I):
        add(m.start(), {'tipo': 'trocar', 'escopo': 'qualquer_espaco' if 'qualquer espaço' in low else 'espaco'})
    for m in re.finditer(r'\b(?:receb(?:a|er|e)|ganh(?:a|ar|e)|al[ée]m\s+de\s+encontrar)\s+(?:mais\s+)?(?:(um|uma|dois|duas|três|tres|\d+)\s+)?(ite(?:m|ns)\s+comu(?:m|ns)|ite(?:m|ns)\s+de\s+curiosidade|ite(?:m|ns)\s+do\s+tipo\s+tomo|curiosidades?|tomos?|feitiços?|aliados?|recursos?|item)\b', sent, re.I):
        frag = m.group(2).lower()
        step = {'tipo': 'carta', 'acao': 'receber', 'quantidade': _parse_int(m.group(1)) if m.group(1) else 1}
        if 'comum' in frag or 'comuns' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'comum'
        elif 'curiosidade' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'curiosidade'
        elif 'tomo' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'tomo'
        elif 'feit' in frag:
            step['categoria'] = 'feitico'
        elif 'aliad' in frag:
            step['categoria'] = 'aliado'
        elif 'recurso' in frag:
            step['categoria'] = 'recurso'
        else:
            step['categoria'] = 'item'
        val_m = re.search(r'^\s*com\s+(?:o\s+)?valor\s+de\s+\$(\d+)\s+ou\s+(mais|menos)\b', sent[m.end():m.end() + 45], re.I)
        if val_m:
            step['custo_min' if val_m.group(2).lower() == 'mais' else 'custo_max'] = int(val_m.group(1))
        add(m.start(), step)
    for m in re.finditer(r'\be\s+(?:(um|uma|dois|duas|três|tres|\d+)\s+)(ite(?:m|ns)\s+comu(?:m|ns)|ite(?:m|ns)\s+de\s+curiosidade|ite(?:m|ns)\s+do\s+tipo\s+tomo|curiosidades?|tomos?|feitiços?|aliados?)\b', sent, re.I):
        if not re.search(r'\breceb|\bganh|\bobtenh', sent[:m.start()], re.I):
            continue
        frag = m.group(2).lower()
        step = {'tipo': 'carta', 'acao': 'receber', 'quantidade': _parse_int(m.group(1))}
        if 'comum' in frag or 'comuns' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'comum'
        elif 'curiosidade' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'curiosidade'
        elif 'tomo' in frag:
            step['categoria'] = 'item'
            step['subtipo'] = 'tomo'
        elif 'feit' in frag:
            step['categoria'] = 'feitico'
        else:
            step['categoria'] = 'aliado'
        add(m.start(), step)
    for m in re.finditer(r'\bdescart(?:e|ar|a)\s+(um|uma|dois|duas|\d+)\s+(item|aliado|feitiço|recurso)\b', sent, re.I):
        frag = m.group(2).lower()
        cat = 'feitico' if frag.startswith('feit') else frag
        add(m.start(), {'tipo': 'carta', 'acao': 'descartar', 'categoria': cat, 'quantidade': _parse_int(m.group(1))})
    for m in re.finditer(r'\breceb(?:a|er|e)\s+uma\s+condição(?!\s+de\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ])\b', sent, re.I):
        add(m.start(), {'tipo': 'condicao', 'acao': 'receber', 'nome': 'aleatoria'})

    # 13. Aposentar / Ação adicional / Mito
    if re.search(r'\baposent(?:e|ar)\b', low):
        add(low.index('aposent'), {'tipo': 'aposentar'})
    if re.search(r'\bação\s+adicional\b', low):
        add(low.index('ação'), {'tipo': 'acao_adicional', 'quantidade': 1})
    for m in re.finditer(r'\bcompr(?:e|ar)\s+(?:e\s+resolv(?:a|er)\s+)?(um|uma|dois|duas|\d+)\s+fichas?\s+do\s+mito\b', sent, re.I):
        add(m.start(), {'tipo': 'comprar_fichas_mito', 'quantidade': _parse_int(m.group(1))})
    if re.search(r'\brepositório\s+do\s+mito\b', low):
        add(low.index('repositório'), {'tipo': 'mito', 'resumo': sent})

    # 14. Condições e cartas especiais nomeadas em ALL-CAPS
    seen_specials = set()
    for m in ALL_CAPS_RE.finditer(sent):
        raw = m.group(0).strip(' .')
        if len(raw) < 3:
            continue
        res = _resolve_special(raw, card_lookup)
        if not res:
            continue
        cat, name, cid = res
        sig = (cat, name)
        if sig in seen_specials:
            continue
        seen_specials.add(sig)
        before_txt = sent[max(0, m.start() - 35):m.start()].lower()
        clause_before = re.split(r'[.;]', before_txt)[-1]
        if cat == 'condicao':
            if re.search(r'\b(?:fique|ficar|fiquem|receb|ganh|torne-se)\w*\b', clause_before):
                acao = 'receber'
            elif re.search(r'\b(?:descart\w*|remov\w*|perca\w*|livr(?:e|ar|a)(?:-se)?)\b', clause_before):
                acao = 'descartar'
            else:
                acao = 'receber'
            step = {'tipo': 'condicao', 'acao': acao, 'nome': name}
            if cid is not None:
                step['card_tts'] = cid
            if re.search(r'\boutro\s+investigador\b', sent[max(0, m.start() - 45):m.start()], re.I):
                step['alvo'] = 'outro_investigador'
            add(m.start(), step)
        else:
            if re.search(r'\b(?:receb|ganh|fique|ficar)\w*\b', clause_before):
                acao = 'receber'
            elif re.search(r'\b(?:descart\w*|remov\w*|perca\w*)\b', clause_before):
                acao = 'descartar'
            else:
                acao = 'receber'
            step = {'tipo': 'carta', 'acao': acao, 'categoria': cat, 'nome': name}
            if cid is not None:
                step['card_tts'] = cid
            add(m.start(), step)

    # Deduplicar passos muito próximos do mesmo tipo+nome+quantidade mantendo ordem
    events.sort(key=lambda pair: pair[0])
    out = []
    seen_keys = set()
    for _, step in events:
        k = tuple(sorted(step.items()))
        if k in seen_keys:
            continue
        seen_keys.add(k)
        out.append(step)
    return out


def _extract_effects(text, card_lookup, *, include_costs=True):
    if not text or not text.strip():
        return []
    out = []
    for sent in _split_sentences(text):
        out.extend(_extract_effects_from_sentence(sent, card_lookup, include_costs=include_costs))
    return out


def _safe_cut_text(body, cut_idx):
    if cut_idx is None or cut_idx >= len(body):
        return body.strip()
    return body[:cut_idx].strip()


def _parse_choice_intro(card, sec, sec2, sec3, card_lookup):
    body = sec['text']
    passos_iniciais = _extract_effects(body, card_lookup)
    return {
        'abertura': {
            'passos_iniciais': passos_iniciais,
            'interacao': {
                'tipo': 'escolha_opcoes',
                'opcoes': [
                    {'indice': 2, 'rotulo': sec2['label']},
                    {'indice': 3, 'rotulo': sec3['label']},
                ],
            },
            'desfecho_oculto': True,
        },
        'desfechos': {},
        'texto_seguro': body,
        'texto_integral': body,
    }


def _parse_unless_section(body, always_after, card_lookup):
    m = UNLESS_SENT_RE.search(body)
    sent = m.group(1).strip()
    prefix = body[:m.start()].strip()
    suffix = body[m.end():].strip()
    left, right = re.split(r'\ba\s+menos\s+que\b', sent, maxsplit=1, flags=re.I)
    penalty = _extract_effects(left, card_lookup)
    cost = _extract_effects(right, card_lookup)
    # Garantir que penalty / cost não venham vazios se for um caso textual especial
    passos_iniciais = _extract_effects(prefix, card_lookup) if prefix else []
    extra_after = _extract_effects(suffix, card_lookup) if suffix else []
    sempre = always_after + extra_after
    desfechos = {
        'se_pagar': cost,
        'se_recusar': penalty,
    }
    if sempre:
        desfechos['sempre_depois'] = sempre
    # Anti-spoiler: manter apenas o texto até o fim da cláusula de decisão `a menos que`
    texto_seguro = (prefix + ' ' + sent).strip() if prefix else sent
    return {
        'abertura': {
            'passos_iniciais': passos_iniciais,
            'interacao': {
                'tipo': 'custo_opcional',
                'modo_custo': 'a_menos_que',
                'custos': cost,
                'prompt': right.strip(' .'),
            },
            'desfecho_oculto': True,
        },
        'desfechos': desfechos,
        'texto_seguro': texto_seguro,
        'texto_integral': body,
    }


def _is_inline_cost_step(st):
    if not st:
        return False
    t = st.get('tipo')
    if t in ('dinheiro', 'espolio') and st.get('acao') in ('gastar', 'descartar'):
        return True
    if t == 'atrasado' and st.get('acao') == 'ficar':
        return True
    if t == 'descartar_pista':
        return True
    if t == 'concentrar' and st.get('acao') == 'gastar':
        return True
    if t == 'carta' and st.get('acao') == 'descartar':
        return True
    if t == 'condicao' and st.get('acao') == 'receber' and st.get('nome') in (
        'Amaldiçoado', 'Pacto Obscuro', 'Maculado', 'Procurado', 'Fatigado', 'aleatoria',
    ):
        return True
    return False


def _extract_effects_with_inline_optional(text, card_lookup):
    """Extrai efeitos preservando custos opcionais embutidos antes/depois de um teste."""
    if not text or not text.strip():
        return []
    for m in OPT_COST_SENT_RE.finditer(text):
        before = text[:m.start()]
        if re.search(r'\bse\s+$', before.lower()):
            continue
        opt_block = text[m.start():].strip()
        if ELSE_RE.search(opt_block):
            continue
        opt_steps = _extract_effects(opt_block, card_lookup)
        if len(opt_steps) >= 2 and _is_inline_cost_step(opt_steps[0]):
            pre_steps = _extract_effects(before, card_lookup) if before.strip() else []
            return pre_steps + [{
                'tipo': 'custo_opcional',
                'custos': [opt_steps[0]],
                'passos': opt_steps[1:],
            }]
    return _extract_effects(text, card_lookup)


def _extract_test_branches(after_test, card_lookup):
    """Divide o texto após a declaração do teste em (sucesso_txt, falha_txt)."""
    pass_m = PASS_RE.search(after_test)
    fail_m = FAIL_RE.search(after_test)
    sucesso_txt, falha_txt = '', ''
    if pass_m and fail_m:
        if pass_m.start() < fail_m.start():
            sucesso_txt = after_test[pass_m.end():fail_m.start()].strip(' ,;:.')
            falha_txt = after_test[fail_m.end():].strip(' ,;:.')
        else:
            falha_txt = after_test[fail_m.end():pass_m.start()].strip(' ,;:.')
            sucesso_txt = after_test[pass_m.end():].strip(' ,;:.')
    elif pass_m:
        sucesso_txt = after_test[pass_m.end():].strip(' ,;:.')
    elif fail_m:
        falha_txt = after_test[fail_m.end():].strip(' ,;:.')
    else:
        sucesso_txt = after_test.strip(' ,;:.')
    return (
        _extract_effects_with_inline_optional(sucesso_txt, card_lookup),
        _extract_effects_with_inline_optional(falha_txt, card_lookup),
    )


def _find_sentence_end_for_pos(text, pos):
    m = re.search(r'[.!?]["”]?(?=\s|$)', text[pos:])
    if m:
        return pos + m.end()
    return len(text)


def parse_section(card, sec, all_sections, card_lookup):
    """Converte uma seção do Bloco 2 no formato estruturado anti-spoiler."""
    result = _parse_section(card, sec, all_sections, card_lookup)
    key = int(card['tts']), int(sec['index'])
    branch = OPTIONAL_ALLY_HEALS.get(key)
    if branch:
        group = 'abertura' if branch == 'passos_iniciais' else 'desfechos'
        heals = [step for step in result[group][branch] if step['tipo'] == 'recuperar']
        if len(heals) != 1 or not re.search(r'voc[eê] ou (?:um|seu) aliado pode recuperar', sec['text'], re.I):
            raise ValueError(f'Rever cura facultativa em {key}, ramo {branch}')
        heals[0].update(opcional=True, alvo='voce_ou_aliado')
    return result


def _parse_section(card, sec, all_sections, card_lookup):
    tts = int(card['tts'])
    pos = int(sec['index'])
    body = sec['text'].strip()

    # 1. Caso especial: introdução de carta modo 'escolha'
    if sec['mode'] == 'escolha' and pos == 1:
        return _parse_choice_intro(card, sec, all_sections[1], all_sections[2], card_lookup)

    # 2. Override explícito
    if (tts, pos) in SECTION_OVERRIDES:
        ov = SECTION_OVERRIDES[(tts, pos)]
        ab = ov['abertura']
        inter = ab['interacao']
        texto_seguro = body
        if inter['tipo'] in ('teste', 'alternativa_teste_ou_custo'):
            p_m = PASS_RE.search(body)
            f_m = FAIL_RE.search(body)
            cuts = [m.start() for m in (p_m, f_m) if m]
            if cuts:
                texto_seguro = _safe_cut_text(body, min(cuts))
        elif inter['tipo'] == 'custo_opcional':
            o_m = OPT_THEN_RE.search(body)
            e_m = ELSE_RE.search(body)
            cuts = [m.start() for m in (o_m, e_m) if m]
            if cuts:
                texto_seguro = _safe_cut_text(body, min(cuts))
        elif inter['tipo'] == 'escolha_interna':
            p_m = PASS_RE.search(body)
            if p_m:
                texto_seguro = _safe_cut_text(body, p_m.start())
        if ab.get('desfecho_oculto'):
            am_ov = ALWAYS_AFTER_RE.search(texto_seguro)
            if am_ov:
                texto_seguro = _safe_cut_text(texto_seguro, am_ov.start())
        return {
            'abertura': _strip_none(ab),
            'desfechos': _strip_none(ov['desfechos']),
            'texto_seguro': texto_seguro,
            'texto_integral': body,
        }

    # 3. Extrair cláusula final "Em qualquer um dos casos..." / "Fazendo ou não..."
    always_after = []
    main_body = body
    am = ALWAYS_AFTER_RE.search(body)
    if am:
        always_after = _extract_effects_with_inline_optional(am.group(2), card_lookup)
        main_body = body[:am.start()].strip()

    # 4. Verificar se há teste de proficiência real (excluindo concentrar [Skill])
    skill_tests = _find_skill_tests(main_body)

    if skill_tests:
        t_start, t_end, skill, mod = skill_tests[0]
        # Verificar se é alternativa teste-ou-custo
        poc = PASS_OR_COST_RE.search(main_body)
        alt_m = ALT_TEST_COST_RE.search(main_body)
        is_alt = bool(poc or alt_m)
        if is_alt:
            sent_start = main_body.rfind('. ', 0, t_start)
            sent_start = 0 if sent_start < 0 else sent_start + 2
            sent_end = _find_sentence_end_for_pos(main_body, t_end)
            prefix = main_body[:sent_start].strip()
            test_sent = main_body[sent_start:sent_end].strip()
            after = main_body[sent_end:].strip()
            # Custo alternativo está na própria frase `test_sent`
            cost_part = re.sub(rf'\[{skill}\](?:\s*[−+\-]\d+)?', '', test_sent)
            # Evitar capturar "dinheiro/espólio/condição" se for só verbo
            cost_steps = _extract_effects(cost_part, card_lookup)
            # Remover eventuais falsos positivos sem relação com custo
            cost_steps = [
                s for s in cost_steps
                if s['tipo'] in ('dinheiro', 'espolio', 'descartar_pista', 'atrasado', 'condicao', 'dano', 'horror', 'carta')
                and s.get('acao', 'gastar') in ('gastar', 'descartar', 'ficar', 'receber')
            ]
            # Extrair recompensa compartilhada após "Se passar ou gastar..."
            if poc:
                reward_txt = main_body[poc.end():].strip()
                shared_reward = _extract_effects(reward_txt, card_lookup)
                falha = []
                # Se houver "Se falhar" depois
                fm = FAIL_RE.search(reward_txt)
                if fm:
                    shared_reward = _extract_effects(reward_txt[:fm.start()], card_lookup)
                    falha = _extract_effects(reward_txt[fm.end():], card_lookup)
                sucesso = shared_reward
                se_pagar = cost_steps + shared_reward
                cut_at = poc.start()
            else:
                sucesso, falha = _extract_test_branches(after, card_lookup)
                se_pagar = cost_steps + sucesso
                cuts = [m.start() for m in (PASS_RE.search(main_body[sent_start:]), FAIL_RE.search(main_body[sent_start:])) if m]
                cut_at = sent_start + min(cuts) if cuts else sent_end
            desfechos = {
                'sucesso': sucesso,
                'se_pagar': se_pagar,
                'falha': falha,
            }
            if always_after:
                desfechos['sempre_depois'] = always_after
            return _strip_none({
                'abertura': {
                    'passos_iniciais': _extract_effects(prefix, card_lookup) if prefix else [],
                    'interacao': {
                        'tipo': 'alternativa_teste_ou_custo',
                        'habilidade': skill,
                        'modificador': mod,
                        'custos': cost_steps,
                        'prompt': test_sent,
                    },
                    'desfecho_oculto': True,
                },
                'desfechos': desfechos,
                'texto_seguro': _safe_cut_text(main_body, cut_at),
                'texto_integral': body,
            })

        # Teste padrão: localizar início da frase de teste e cortar antes de Se passar / Se falhar
        sent_end = _find_sentence_end_for_pos(main_body, t_end)
        # Se "Se passar" / "Se falhar" aparecer antes do fim da frase (raro), cortar antes
        pm_in = PASS_RE.search(main_body[t_end:])
        fm_in = FAIL_RE.search(main_body[t_end:])
        rel_cuts = [m.start() for m in (pm_in, fm_in) if m]
        cut_after_test = (t_end + min(rel_cuts)) if rel_cuts else sent_end
        if cut_after_test > sent_end:
            cut_after_test = sent_end

        # Início da frase do teste: separa o que vem ANTES (passos imediatos)
        sent_start = main_body.rfind('. ', 0, t_start)
        sent_start = 0 if sent_start < 0 else sent_start + 2
        prefix = main_body[:sent_start].strip()
        test_sent = main_body[sent_start:cut_after_test].strip()
        after = main_body[cut_after_test:].strip()

        passos_iniciais = _extract_effects_with_inline_optional(prefix, card_lookup) if prefix else []
        # Caso a própria frase de teste também contenha efeito imediato antes do glifo
        before_glyph = test_sent[:max(0, t_start - sent_start)]
        if re.search(r'\b(?:receb|sofr|faça aparecer|recuper|fique|fica|torne-se|remova|coloque|ganh)', before_glyph, re.I):
            passos_iniciais.extend(_extract_effects(before_glyph, card_lookup))

        por_sucesso = bool(re.search(r'\bpara cada sucesso\b', after, re.I))
        sucesso, falha = _extract_test_branches(after, card_lookup)
        desfechos = {
            'sucesso': sucesso,
            'falha': falha,
        }
        if always_after:
            desfechos['sempre_depois'] = always_after
        inter = {
            'tipo': 'teste',
            'habilidade': skill,
            'modificador': mod,
        }
        if por_sucesso:
            inter['por_sucesso'] = True
        if (
            passos_iniciais
            and passos_iniciais[-1].get('tipo') == 'mover'
            and passos_iniciais[-1].get('opcional')
            and re.match(r'^Se\s+(?:voc[êe]\s+)?(?:o\s+fizer|fizer\s+isso)\b', test_sent, re.I)
        ):
            inter['requer_movimento'] = True
        return _strip_none({
            'abertura': {
                'passos_iniciais': passos_iniciais,
                'interacao': inter,
                'desfecho_oculto': True,
            },
            'desfechos': desfechos,
            'texto_seguro': _safe_cut_text(main_body, cut_after_test),
            'texto_integral': body,
        })

    # 5. Sem teste: verificar "a menos que" real (fora de "Você pode gastar")
    if 'a menos que' in main_body.lower() and not OPT_COST_SENT_RE.search(main_body):
        res = _parse_unless_section(main_body, always_after, card_lookup)
        res['texto_integral'] = body
        return _strip_none(res)

    # 6. Sem teste: verificar custo opcional ("Você pode gastar/pagar/descartar/ficar atrasado/comprar/adquirir...")
    # Quando houver mais de uma ocorrência, preferir a última que não seja "se você pode"
    # e cuja frase extraia ao menos um custo/efeito mecânico.
    opt_matches = list(OPT_COST_SENT_RE.finditer(main_body))
    opt_m = None
    if opt_matches:
        candidates = []
        for cand in opt_matches:
            before_c = main_body[max(0, cand.start() - 4):cand.start()].lower()
            is_sub_if = before_c.endswith('se ')
            c_start = main_body.rfind('. ', 0, cand.start())
            c_start = 0 if c_start < 0 else c_start + 2
            c_end = _find_sentence_end_for_pos(main_body, cand.start())
            c_sent = main_body[c_start:c_end]
            extracted = _extract_effects(c_sent, card_lookup)
            candidates.append((not is_sub_if, bool(extracted), cand.start(), cand))
        # Preferir não-"se você pode" com efeito extraído, depois mais à direita
        best = [c for c in candidates if c[0] and c[1]]
        if not best:
            best = [c for c in candidates if c[1]]
        if not best:
            best = [c for c in candidates if c[0]]
        opt_m = (best[-1][3] if best else opt_matches[-1])
    if opt_m:
        sent_start = main_body.rfind('. ', 0, opt_m.start())
        sent_start = 0 if sent_start < 0 else sent_start + 2
        sent_end = _find_sentence_end_for_pos(main_body, opt_m.start())
        prefix = main_body[:sent_start].strip()
        opt_sent = main_body[sent_start:sent_end].strip()
        after = main_body[sent_end:].strip()
        safe_end = sent_end

        # Cortar "; se o fizer..." / "; caso contrário..." dentro da própria frase opcional
        in_then = OPT_THEN_RE.search(opt_sent)
        if in_then and in_then.start() > 0:
            semi_idx = opt_sent.rfind(';', 0, in_then.start())
            cut_rel = semi_idx if semi_idx >= 0 else in_then.start()
            after = (opt_sent[in_then.start():] + ' ' + after).strip()
            opt_sent = opt_sent[:cut_rel].strip(' ;')
            safe_end = sent_start + cut_rel

        passos_iniciais = _extract_effects_with_inline_optional(prefix, card_lookup) if prefix else []
        # Caso "Revele os N feitiços do topo do baralho; você pode comprar..." na mesma frase
        semi_opt = re.search(r';\s*(?=você\s+pode\b)', opt_sent, re.I)
        if semi_opt and re.search(r'\brevele\b', opt_sent[:semi_opt.start()], re.I):
            passos_iniciais.extend(_extract_effects(opt_sent[:semi_opt.start()], card_lookup))
            opt_sent = opt_sent[semi_opt.end():].strip()
        # Separar custo e eventual recompensa na mesma frase ("Você pode gastar $1 para receber ...")
        split_para = re.split(r'(?<!investigador)\s+para\s+(?=(?:que\s+|cada\s+|receb|recuper|recupe|remov|coloc|ganh|compr|adquir|mov|atrair|ajudar|descart|deixar|continuar|ficar|fazer|aceitar))|\s+e\s+(?=(?:receb|recuper|recupe|remov|coloc|ganh|fique|ficar|se\s+concentr))', opt_sent, maxsplit=1, flags=re.I)
        cost_txt = split_para[0]
        inline_reward_txt = split_para[1] if len(split_para) > 1 else ''
        cost_steps = _extract_effects(cost_txt, card_lookup)
        inline_reward = _extract_effects(inline_reward_txt, card_lookup) if inline_reward_txt else []
        if any(s.get('tipo') == 'dinheiro' and s.get('quantidade') for s in cost_steps):
            passos_iniciais = [s for s in passos_iniciais if not (s.get('tipo') == 'dinheiro' and s.get('variavel'))]

        # Se `after` contém "Se o fizer" / "Caso contrário"
        then_m = OPT_THEN_RE.search(after)
        else_m = ELSE_RE.search(after)
        if then_m and else_m:
            if then_m.start() < else_m.start():
                pay_txt = after[then_m.end():else_m.start()].strip(' ,;:.')
                refuse_txt = after[else_m.end():].strip(' ,;:.')
            else:
                refuse_txt = after[else_m.end():then_m.start()].strip(' ,;:.')
                pay_txt = after[then_m.end():].strip(' ,;:.')
            se_pagar = cost_steps + inline_reward + _extract_effects(pay_txt, card_lookup)
            se_recusar = _extract_effects(refuse_txt, card_lookup)
        elif then_m:
            pre_then = after[:then_m.start()].strip()
            pay_txt = after[then_m.end():].strip(' ,;:.')
            if pre_then:
                passos_iniciais.extend(_extract_effects(pre_then, card_lookup))
            se_pagar = cost_steps + inline_reward + _extract_effects(pay_txt, card_lookup)
            se_recusar = []
        elif else_m:
            pre_else = after[:else_m.start()].strip()
            refuse_txt = after[else_m.end():].strip(' ,;:.')
            se_pagar = cost_steps + inline_reward + (_extract_effects(pre_else, card_lookup) if pre_else else [])
            se_recusar = _extract_effects(refuse_txt, card_lookup)
        else:
            se_pagar = cost_steps + inline_reward
            se_recusar = []
            # Caso "Coloque os demais embaixo do baralho." etc. após compra opcional
            if after and re.search(r'embaixo do baralho|fundo do baralho', after, re.I):
                passos_extra = _extract_effects(after, card_lookup)
                se_pagar.extend(passos_extra)
            elif after:
                passos_iniciais.extend(_extract_effects(after, card_lookup))

        desfechos = {
            'se_pagar': se_pagar,
            'se_recusar': se_recusar,
        }
        if always_after:
            desfechos['sempre_depois'] = always_after
        return _strip_none({
            'abertura': {
                'passos_iniciais': passos_iniciais,
                'interacao': {
                    'tipo': 'custo_opcional',
                    'custos': cost_steps,
                    'prompt': opt_sent,
                },
                'desfecho_oculto': True,
            },
            'desfechos': desfechos,
            'texto_seguro': _safe_cut_text(main_body, safe_end),
            'texto_integral': body,
        })

    # 7. Seção puramente imediata (sem teste, escolha nem custo opcional)
    passos = _extract_effects(main_body, card_lookup)
    if always_after:
        passos.extend(always_after)
    return _strip_none({
        'abertura': {
            'passos_iniciais': passos,
            'interacao': {'tipo': 'nenhuma'},
            'desfecho_oculto': False,
        },
        'desfechos': {
            'imediato': passos,
        },
        'texto_seguro': body,
        'texto_integral': body,
    })
