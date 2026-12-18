"""Camada de conferência das fichas físicas. O acervo e o save permanecem intactos."""
from collections import Counter
from copy import deepcopy

# Conferido na fonte AHRDIcons do acervo e nas quatro fichas com rotas.
# F4C2 = cruz de ferrovia, F4C3 = placas, F4C4 = leme.
ROUTES = {'T':'Plataforma de trem','E':'Estrada rural','B':'Terminal de balsas'}
SIGNS = {
    59200: {'Zona Sul':'B','Universidade do Miskatonic':'E','Cidade Alta':'T'},
    59300: {'Zona Leste':'B','Centro':'E','Zona Sul':'E','Zona Norte':'T',
            'Costa de Innsmouth':'BE','Kingsport Central':'TE'},
    59400: {'Porto de Kingsport':'E','Kingsport Central':'T','Centro':'E',
            'Distrito Comercial':'T','Cidade Alta':'E'},
    59500: {'Vila de Innsmouth':'E','Costa de Innsmouth':'B','Zona Norte':'E',
            'Zona Leste':'B','Zona Sul':'E'},
}
TOKEN_KEYS = ('doom','monster','clue','headline','gate_burst','reckoning','terror','blank')
TOKEN_NAMES = ('perdicao','monstro','pista','manchete','explosao','acerto','terror','branco')

def check_sheet(scene,areas):
    """Preserva os registros brutos em sources. Corrige somente a visão do cenário."""
    n = scene['tts']
    board = scene['board'] = deepcopy(scene['board'])
    setup = scene['setup'] = deepcopy(scene['setup'])
    changes = scene['adjustments'] = []
    if n==59500:
        if scene['space']!='Hospedaria Gilman':
            changes.append('A ficha do mod indica Hospedaria Gilman. O script e o acervo indicavam Armazém, fora do mapa.')
        scene.update(area='shore',space='Hospedaria Gilman')
        setup['starting_space']=scene['space']
        hybrid, = [m for m in board['starting_entities'] if m['entity_name']=='Híbrido em Transe']
        if hybrid['space_name']!='Recife do Diabo':
            changes.append('O símbolo do Híbrido em Transe está na peça Recife do Diabo, junto à Costa de Innsmouth.')
        hybrid.update(neighborhood='Recife do Diabo',space_name='Recife do Diabo')
    if n==59300:
        for node in board['map_nodes']:
            if node['node_name'] in ('Centro','Zona Sul'):
                node['starting_doom']=1
        if setup['total_starting_doom']!=8:
            changes.append('O mapa mostra uma perdição no Centro e uma na Zona Sul. São oito no total, antes de espalhar perdição.')
        setup['total_starting_doom']=8
    if n==27300:
        setup['monster_deck_text']=setup['monster_deck_text'].replace('noctéctrico','noctétrico')
    nodes = {x['node_name'] for x in board['map_nodes']}
    area = areas[scene['area']]
    if area['name'] not in nodes or scene['space'] not in area['spaces']:
        raise ValueError((n,scene['space'],'Início fora do mapa'))
    if sum(v['starting_doom'] for v in board['map_nodes'])!=setup['total_starting_doom']:
        raise ValueError((n,'Quantidade inicial de perdição divergente'))
    for e in board['map_edges']:
        if not {e['from_node'],e['to_node']} <= nodes:
            raise ValueError((n,'Conexão fora do mapa'))
    for m in board['starting_entities']:
        if m['neighborhood'] not in nodes:
            raise ValueError((n,'Componente inicial fora do mapa'))
    signs = SIGNS.get(n,{})
    routes = board['travel_routes']
    if Counter(x['attached_node'] for x in routes)!=Counter({k:len(v) for k,v in signs.items()}) or not set(signs)<=nodes:
        raise ValueError((n,'Verificar pontos de viagem'))
    for name,codes in signs.items():
        rows = [r for r in routes if r['attached_node']==name]
        expected = [ROUTES[k] for k in codes]
        if Counter(r['route_type'] for r in rows)!=Counter(expected):
            changes.append('Rotas conferidas na ficha de '+name+' · '+', '.join(expected)+'.')
            for row,label in zip(rows,expected):
                row['route_type']=label

def event_groups(scenes,areas,cards):
    """Lista de composição por CardID. Nunca representa a ordem de compra."""
    for key,s in scenes.items():
        nodes = {x['node_name'] for x in s['board']['map_nodes']}
        groups = s['eventGroups'] = {'initial':[], 'reserve':[]}
        for c in cards.values():
            if c['kind']!='evento' or c['scenario']!=key:
                continue
            group = 'initial' if areas[c['area']]['name'] in nodes else 'reserve'
            groups[group].append(c['tts'])
        # Exceções impressas nas fichas. Nunca descartar em silêncio cartas sem mapa.
        if len(groups['reserve'])!={59200:16,991400:4}.get(s['tts'],0):
            raise ValueError((s['tts'],'Rever reserva inicial de eventos'))

def plan(s):
    """Contrato público do módulo Lua. Exclui GUIDs, pilhas e dados de salas."""
    d,b = s['setup'],s['board']
    return dict(inicio=s['space'],codice=s['codex'],baralho=d['anomaly_deck'] or d['terror_deck'],
                repositorio={k:d['mythos_'+field] for k,field in zip(TOKEN_NAMES,TOKEN_KEYS)},
                perdicao={r['node_name']:r['starting_doom'] for r in b['map_nodes']},
                pecas=[dict(nome=r['entity_name'],zona=r['neighborhood'],espaco=r['space_name'])
                       for r in b['starting_entities']],
                conexoes=[dict(origem=r['from_node'],destino=r['to_node'],tipo=r['street_type']) for r in b['map_edges']],
                rotas=[dict(zona=r['attached_node'],tipo=r['route_type']) for r in b['travel_routes']],
                eventos=s['eventGroups']['initial'],separados=s['eventGroups']['reserve'],
                avisos=s['adjustments'])
