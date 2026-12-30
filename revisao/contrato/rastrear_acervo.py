"""Auditoria de P01–P46 para o contrato 0.1.0. Sem exportar ou substituir a biblioteca."""
import csv
import hashlib
import json
import sys
from collections import Counter
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / 'private/biblioteca'
OUT = ROOT / 'artifacts'
sys.path.insert(0, str(ROOT / 'tools'))
import habilidades_spec
import orquestrador_spec


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def sources():
    book = read(LIB / 'biblioteca.json')
    abilities = habilidades_spec.export_abilities_bundle(book['cards'])
    world = read(LIB / 'mundo.json')
    bundle = orquestrador_spec.export_orchestrator_bundle(
        book['cards'], book['scenarios'], book['areas'], abilities,
        read(LIB / 'codice.json'), world)
    if abilities != read(LIB / 'habilidades.json') or bundle != read(LIB / 'orquestrador.json'):
        raise ValueError('Os geradores em memória e a biblioteca local divergem.')
    template = (ROOT / 'tools/orquestrador.lua').read_text(encoding='utf8')
    if template not in (LIB / 'tabletop.lua').read_text(encoding='utf8'):
        raise ValueError('O módulo empacotado diverge do modelo Lua.')
    return abilities, bundle, world['monstros']


def allocation(terms, hands):
    # Só para os inventários P: sem cópias repetidas, custos variáveis ou pares de
    # cláusulas de proficiência na mesma arma. Enumerar até três cartas.
    if len(terms) > 3 or len({t[0] for t in terms}) != len(terms):
        raise ValueError('Combinação fora do recorte P')
    subsets = (group for n in range(len(terms)+1) for group in combinations(terms, n))
    return max(sum(t[1] for t in group) for group in subsets if sum(t[2] for t in group) <= hands)


def trace(p, row, ab, bundle, monsters):
    obs = row['js']['observed']
    if p != row['reference'] or obs != row['lua']['observed']:
        raise ValueError('Referência ou paridade alterada em '+p['id'])
    action = row['input']['action'].lower()
    skill = obs['skill']
    monster = monsters[str(p['target'])] if 'target' in p else {}
    raw = bundle['investigadores_stats'][str(p['actor'])][skill] + monster.get('ataque_mod', 0)
    entries, faces, weapons = [], [], []
    for card in p['owned']:
        info = bundle['cartas_ativaveis'][str(card)]
        for b in info['modificadores']['bonus_dados']:
            if b['acao'] not in ('qualquer', action) or b['proficiencia'] not in ('qualquer', skill):
                continue
            source = ab['habilidades'][b['id']]
            effect, = source['efeitos']
            cost = sum(c['quantidade'] for c in source['custos'] if c['tipo']=='maos')
            q = b['quantidade']
            entries.append(f"{source['id']}={q} ({effect['tipo']}, maos={cost})")
            if effect['tipo'] == 'somar_dado':
                faces.append(q)
            elif effect['tipo'] == 'bonus_proficiencia':
                weapons.append((card, q, cost))
            else:
                raise ValueError('Efeito fora do recorte P')
    bonus = sum(q for _, q, _ in weapons)
    if (max(1, raw), 0, sum(faces)+bonus) != (obs['base'], obs['passive'], obs['optional']):
        raise ValueError('Parcelas diferentes do relatório em '+p['id'])
    measured = obs['maximum']
    if measured != obs['base'] + obs['optional']:
        raise ValueError('Total diferente do relatório em '+p['id'])
    # Decomposição sequencial. Primeiro isolar os ajustes, depois a incompatibilidade
    # de mãos. Nenhuma simulação altera os resultados observados no verificador.
    no_faces = measured - sum(faces)
    compatible = allocation(weapons, 2)
    final = max(1, raw + compatible)
    if no_faces - final != bonus - compatible:
        raise ValueError('O piso interfere na decomposição em '+p['id'])
    return dict(caso=p['id'], proficiencia=skill, bruto=raw, base=obs['base'],
                parcelas=' | '.join(entries), js_lua=measured, web=row['web']['observed']['actualCount'],
                referencia=p['maximum'], excesso_face=sum(faces), sem_faces=no_faces,
                excesso_maos=bonus-compatible, simulacao=final)


def main():
    report = read(OUT / 'contrato-testes.json')
    data = Path(__file__).with_name('vetores.json').read_bytes()
    if hashlib.sha256(data).hexdigest() != report['vectorsSHA256']:
        raise ValueError('Rode novamente o verificador para estes vetores.')
    pools = json.loads(data)['pool']
    index = {r['id']:r for r in report['rows']}
    if sorted(p['id'] for p in pools) != [f'P{i:02}' for i in range(1,47)]:
        raise ValueError('Conjunto de casos diferente do recorte P01–P46.')
    ab, bundle, monsters = sources()
    rows = [trace(p,index[p['id']],ab,bundle,monsters) for p in pools]
    output = OUT / 'rastreio-acervo.tsv'
    with output.open('w',encoding='utf8',newline='') as f:
        writer = csv.DictWriter(f,fieldnames=list(rows[0]),delimiter='\t')
        writer.writeheader()
        writer.writerows(rows)
    print('Habilidades e orquestrador reproduzidos em memória. Modelo Lua localizado.')
    print('Ajustes importados por habilidade:',dict(Counter(
        eff['tipo'] for card in bundle['cartas_ativaveis'].values()
        for b in card['modificadores']['bonus_dados']
        for eff in ab['habilidades'][b['id']]['efeitos']
        if eff['tipo'] in ('bonus_proficiencia','somar_dado','rolar_dados_extras'))))
    for k in ('js_lua','web','sem_faces','simulacao'):
        errors = [r['caso'] for r in rows if r[k]!=r['referencia']]
        print(k, len(rows)-len(errors), '/', len(rows), 'divergências:', *errors)
    for k in ('excesso_face','excesso_maos'):
        print(k, sum(r[k]>0 for r in rows), 'casos,', sum(r[k] for r in rows), 'dados')


if __name__ == '__main__':
    main()
