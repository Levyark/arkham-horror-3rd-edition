"""Indexa as três faixas impressas. Metadados de OCR não executam ações."""
from difflib import SequenceMatcher
from itertools import permutations
import re

from fontes import norm
from biblioteca import ROOT, read

LOCATIONS = {
    'As Ruas': ['Residencial','Ponte','Arborizada'],
    'Rotas de Viagem': ['Estrada Rural','Terminal de Balsas','Plataforma de Trem'],
    'Umbrais': ['Portal Decrépito','Caminho Oculto','Passagem Selvagem'],
}
KINDS = {'evento','encontro','terror','anomalia'}
BANDS = {n:group for group in read(ROOT.parent/'server/faixas.json') for n in group['cards']}
HINTS = {
    'opcional': r'\bpode(?:m)?\b', 'custo': r'\b(?:gast\w+|pag\w+)\b',
    'escolha': r'\b(?:escolh\w+|opção|opções|decid\w+)\b',
    'sucesso':r'\b(?:passar|sucesso\w*)\b', 'falha':r'\b(?:falhar|falha\w*)\b',
    'perdição':r'\bperdiç', 'pista':r'\bpistas?\b', 'dano':r'\bdanos?\b',
    'horror':r'\bhorror', 'atraso':r'\batrasad', 'monstro':r'\bmonstro',
    'movimento':r'\b(?:mov[ae]|mover|mova|desloque|viajar)',
    'virar':r'\b(?:vire|virar|virem)\b', 'acerto de contas':r'acerto de contas',
    'limite por rodada':r'por rodada', 'antes':r'\bantes\b', 'depois':r'\b(?:após|depois)\b',
    'ação':r'\bação\b', 'gatilho':r'\b(?:quando|sempre que)\b',
}

def hints(text):
    return [k for k,p in HINTS.items() if re.search(p,text,re.I)]

def match(titles, locations):
    def sim(a,b):
        return SequenceMatcher(None,norm(a),norm(b)).ratio()
    scores = sorted(((sum(sim(a,b) for a,b in zip(titles,p)),p) for p in permutations(locations)), reverse=True)
    best,order = scores[0]
    return list(order),round(best-scores[1][0],3),[round(sim(a,b),3) for a,b in zip(titles,order)]

def split(info, image, areas):
    kind = info['kind']
    if kind not in KINDS:
        return []
    is_band = kind in ('terror','anomalia')
    scale = 406/image['size'][0]
    parts = [dict(index=i+1, lines=[], heading=[], skills=[]) for i in range(3)]
    def bucket(y):
        return sum(y>=v for v in ((234,425) if is_band else (205,405)))
    for x,y,r,b,t in sorted(image['lines'],key=lambda a:(a[1],a[0])):
        pos = y*scale
        i = bucket(pos)
        if pos>610 or (pos>562 and re.fullmatch(r'\W*\d{1,2}/\d{1,2}\W*',t)):
            continue
        if pos < ((88,280,471) if is_band else (59,246,446))[i]:
            parts[i]['heading'].append(t)
        else:
            parts[i]['lines'].append(t)
    for x,y,name,score in image['symbols']:
        if score>=.82:
            parts[bucket(y)]['skills'].append(dict(name=name,x=x,y=y,score=score))
    titles = [' '.join(p.pop('heading')) for p in parts]
    margin = None
    scores = [None]*3
    if is_band:
        band = BANDS[info['tts']]
        assert band['kind']==kind
        names = band['labels']
        mode = 'perdição no espaço' if kind=='anomalia' else 'terror na vizinhança'
    else:
        group = LOCATIONS.get(info['name']) or areas[info['area']]['spaces']
        if len(group)==3:
            names,margin,scores = match(titles,group)
            mode = 'espaço'
        else:
            names = [group[0],titles[1] or 'Opção 1',titles[2] or 'Opção 2']
            mode = 'escolha'
    for p,title,name,score in zip(parts,titles,names,scores):
        text = ' '.join(p.pop('lines'))
        p.update(label=name, printed=title, mode=mode, text=text, hints=hints(text), margin=margin, similarity=score)
    return parts

def actions(obj):
    """Inclui ramos opcionais e desfechos aninhados sem simular uma jogada."""
    if isinstance(obj,list):
        for v in obj:
            yield from actions(v)
    elif isinstance(obj,dict):
        if 'op' in obj:
            yield obj
        for v in obj.values():
            yield from actions(v)

def test_specs(ops):
    for action in actions(ops):
        if action['op']=='test':
            yield action['skill'],action.get('mod',0)
        if action['op']=='pay' and action.get('alternative'):
            yield action['alternative'],action.get('mod',0)

def test_skills(ops):
    return (name for name,_ in test_specs(ops))

def amounts(ops):
    # Custos explícitos. A venda, a aposta e a cesta têm comandos próprios.
    for a in actions(ops):
        op = a['op']
        if op=='pay' and 'Dinheiro' in a['cost']:
            yield 'gastar',a.get('n',1)
        if op=='money':
            yield ('sucesso',1) if a['n']=='hits' else ('receber',a['n'])
        if op=='lose':
            yield 'descartar',a['n']
        if op=='fruit':
            yield 'gastar',1
        if op=='gamble':
            yield 'receber',5
            yield 'descartar',3
        if op=='sell':
            yield 'vender',2

def printed_amounts(text):
    for action,pattern in [
        ('gastar',r'\bgast(?:ar|e) \$(\d+)'),
        ('receber',r'\breceb(?:a|er) (?:um espólio e )?\$(\d+)\b(?! para cada sucesso)'),
        ('sucesso',r'\breceba \$(\d+) para cada sucesso'),
        ('descartar',r'\bdescarte \$(\d+)'),
        ('vender',r'\bpor \$(\d+) cada um')]:
        for n in re.findall(pattern,text,re.I):
            yield action,int(n)

NUM = {'um':1,'dois':2,'três':3,'':0}

def validate_review(text,ops):
    """Só compara texto já conferido. Não transforma uma hipótese de OCR em regra."""
    symbols = re.findall(r'\[(Conhecimento|Influência|Observação|Força|Determinação)\](?:\s*([−+\-]\d+))?',text)
    printed = [(name,int((mod or '0').replace('−','-'))) for name,mod in symbols]
    if sorted(printed)!=sorted(test_specs(ops)):
        raise ValueError(('Teste ou modificador divergente',printed,list(test_specs(ops))))
    costs,expected = sorted(printed_amounts(text)),sorted(amounts(ops))
    if expected!=costs:
        raise ValueError(('Preço ou recompensa divergente',costs,expected))
    # Um comando de cura pode recuperar simultaneamente vida e sanidade.
    heal = [(a['life'],a['mind'],a.get('self',False)) if a['op']=='heal' else (2,0,True)
            for a in actions(ops) if a['op'] in ('heal','fruit')]
    targets = len(re.findall(r'\bvocê ou um aliado\b',text,re.I))
    if targets!=sum(not personal for _,_,personal in heal):
        raise ValueError('Conferir o alvo da recuperação')
    found = re.findall(r'\brecuper(?:ar?|e) (um|dois|três) de (vida|sanidade)(?: e (um|dois|três) de sanidade)?',text.lower())
    printed = [(NUM[n],NUM[m]) if k=='vida' else (0,NUM[n]) for n,k,m in found]
    if sorted(printed)!=sorted((v,s) for v,s,_ in heal):
        raise ValueError(('Recuperação divergente',printed,heal))
    losses = [(a['damage'],a['horror']) if a['op']=='harm' else (0,1)
              for a in actions(ops) if a['op'] in ('harm','horror')]
    found = re.findall(r'\bsofra (um|dois|três) (?:de )?(dano|horror)(?:es)?(?: e (um|dois|três) horror)?',text.lower())
    printed = [(NUM[n],NUM[m]) if k=='dano' else (0,NUM[n]) for n,k,m in found]
    if sorted(printed)!=sorted(losses):
        raise ValueError(('Dano ou horror divergente',printed,losses))
