"""Dados conferidos nos cabeçalhos e símbolos das 107 cartas de bens iniciais.

A transcrição do catálogo permanece em asset. A revisão parcial não garante
que o corpo de cada efeito esteja integralmente verificado.
"""
import re

PRINTED_TYPES = {
    'Item — Curiosidade Mágica': [700200, 700600, 708700],
    'Feitiço — Encantamento': [700300, 700400, 701400, 701600, 702200, 706500, 711800],
    'Talento — Inato': [700700, 701800, 701900, 702300, 703100, 703200, 703900, 704000,
        704100, 705300, 705400, 705600, 705700, 705800, 706000, 706400,
        706900, 707000, 707400, 707800, 707900, 708500, 709100, 709400,
        709500, 709700, 709800, 710100, 710500, 710700, 711000, 711100,
        711300, 711400, 711500, 711900, 712100, 712200, 712500, 712600,
        712700, 712900, 713000, 713100, 992800, 992900, 993100, 993300, 993400],
    'Condição — Inata': [700800],
    'Item — Veículo': [701000, 702800, 704400],
    'Item — Curiosidade': [701100, 701500, 703600, 703800, 704700, 704800, 704900, 706600,
        706800, 708200, 709000, 710300, 710600, 992700],
    'Item — Comum': [701200, 704500, 712300],
    'Item — Arma Comum': [702000, 702600, 708100, 709300, 991200, 993200],
    'Item — Arma Mágica': [702400],
    'Talento — Ganha-Pão': [702700, 710900],
    'Item — Tomo, Curiosidade': [703000, 703500],
    'Feitiço — Ritual': [703400, 708600, 710200],
    'Item — Arma': [704300],
    'Aliado — Perdigueiro Fiel': [705100],
    'Item — Curiosidade Comum': [705200, 707500],
    'Aliado — Assistente Fiel': [706100],
    'Talento — Estoque': [706200],
    'Condição (Monstro) — Presença Profana': [707100],
    'Item — Associação Comum': [707300],
    'Item — Veículo Comum': [707700],
    'Feitiço — Ritual Associado': [708300],
    'Item — Tomo Comum, Curiosidade': [708900],
    'Item — Arma Comum, Curiosidade': [709900],
    'Aliado — A Morgana Exótica': [711700],
}

HANDS = {
    1: [700300, 700600, 701200, 701500, 701600, 702400, 703500, 706500,
        706600, 707300, 708100, 708200, 709300, 709900, 991200],
    2: [702000, 702200, 702600, 704300, 706800, 993200],
}
HORROR = {1: [700300, 700400, 701400, 701600, 706500, 708300, 708600, 711800],
          2: [702200, 703400, 710200]}
CAPACITIES = {
    (2, 2): [700700, 701500, 701800, 704800, 707000, 707500, 709500, 709700,
        711500, 712900],
    (2, 3): [704300, 705100, 706100, 711700],
    (5, 0): [702800],
    (0, 3): [703600, 711000, 992700],
    (3, 0): [708200],
    (0, 2): [710600],
}


def by_id(groups):
    values = {}
    for value, ids in groups.items():
        for n in ids:
            if n in values:
                raise ValueError(f'Bem inicial duplicado {n}')
            values[n] = value
    return values


TYPES = by_id(PRINTED_TYPES)
SLOTS = by_id(HANDS)
COSTS = by_id(HORROR)
STATS = by_id(CAPACITIES)


def verify_header(n, text):
    label = TYPES[n]
    title, old, body = text.split('\n', 2)
    if old not in (label, label.split(' — ')[0]):
        raise ValueError((n, old, label))
    hp, san = STATS.get(n, (None, None))
    facts = dict(typeLine=label, hands=SLOTS.get(n, 0), horrorCost=COSTS.get(n, 0),
                 health=hp, sanity=san)
    for name, field in [('Mãos','hands'), ('Custo de horror','horrorCost'), ('Vida','health'), ('Sanidade','sanity')]:
        matches = re.findall(rf'\b{name}: (\d+)\b', body)
        expected = facts[field]
        if not matches and (expected is None or (field in ('hands','horrorCost') and expected==0)):
            continue
        if len(matches)!=1 or int(matches[0])!=expected:
            raise ValueError((n,name,matches,expected))
    return '\n'.join((title,label,body)), facts
