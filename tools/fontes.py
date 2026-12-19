"""Relaciona o save do Tabletop, as fichas de cenário e as transcrições locais."""
from collections import defaultdict
import json
import re
import sqlite3
import unicodedata

from biblioteca import ACERVO, ROOT, SOURCE, read
from preparo import check_sheet

SHEETS = {
    40403: ('approach_of_azathoth', 'azatoth-se-aproxima'),
    40402: ('veil_of_twilight', 'veu-do-crepusculo'),
    40401: ('feast_for_umordhoth', 'banquete-para-umordhoth'),
    40400: ('echoes_of_the_deep', 'ecos-das-profundezas'),
    59200: ('dreams_of_rlyeh', 'sonhos-de-r-lyeh'),
    59400: ('the_pale_lantern', 'a-lanterna-fria'),
    59300: ('ithaquas_children', 'filhos-de-ithaqua'),
    59500: ('tyrants_of_ruin', 'tiranos-da-ruina'),
    27300: ('shots_in_the_dark', 'tiros-na-escuridao'),
    27400: ('silence_of_tsathoggua', 'o-silencio-de-tsathoggua'),
    93200: ('bound_to_serve', 'obrigados-a-servir'),
    991400: ('key_and_the_gate', 'a-chave-e-o-portal'),
    560000: ('dead_cry_out', 'o-lamento-dos-mortos'),
}
COPIES = {588503:40403, 588602:40402, 589500:40400, 589601:40401,
          594400:40400, 594501:40401, 594602:40402, 594703:40403,
          560100:560000, 563100:991400, 563200:991400}
ASSET_NAMES = {703000:'O Rei de Amarelo', 712600:'Persiga o Furo', 712700:'Madrugar', 713100:'Discreta'}
BACKS = {
    40317:'Cidade Alta', 40116:'Zona Sul', 1903:'Zona Norte', 39917:'Ribeira',
    1808:'Universidade do Miskatonic', 1705:'Distrito Comercial', 980800:'Centro',
    39714:'Zona Leste', 990209:'Vila de Innsmouth', 990100:'Costa de Innsmouth',
    990300:'Kingsport Central', 990405:'Porto de Kingsport', 103400:'Monte French',
    103600:'A Casa da Bruxa', 102900:'A Inominável', 102500:'O Mundo Subterrâneo',
    964400:'As Ruas', 977100:'Rotas de Viagem', 975900:'Insólita Casa Alta',
    61900:'Recife do Diabo', 95100:'Umbrais'
}
ART = [978700,977700,51600,972000,970800,968500,62300,64200,28300,65500,
       51010,51009,51008,51007,51000,77000,60100,43200,59900,961000]
# A lista permitida exclui contas, partidas, anotações e registros de usuários.
TABLES = ('cards', 'card_sides', 'monsters', 'reference_cards', 'scenarios', 'symbols',
          'scenario_map_nodes', 'scenario_map_edges', 'scenario_travel_routes',
          'scenario_starting_entities', 'starting_asset_sides')

def norm(text):
    ascii_text = unicodedata.normalize('NFKD', text.lower()).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]', '', ascii_text)

def source_data():
    path = ACERVO/'database/arkham.db'
    db = sqlite3.connect(path.as_uri()+'?mode=ro', uri=True)
    try:
        db.row_factory = sqlite3.Row
        return {t:[dict(r) for r in db.execute('SELECT * FROM '+t)] for t in TABLES}
    finally:
        db.close()

def read_lua(data):
    lua = read(SOURCE)['LuaScript']
    areas = {}
    for key, guid, kind, name, places in re.findall(
            r'(\w+) = \{\s+guid = "(\w+)", kind = "(.)", display = "(.+?)",\s+spaces = \{(.+?)\}', lua):
        areas[key] = dict(guid=guid, kind=kind, name=name, spaces=re.findall(r'"(.*?)"',places))
    events = {}
    for key, nb, total, effects in re.findall(
            r'(viz_c_\d+) = \{ nb = "(\w+)", total = (\d+), e = \{(.+?)\} \}', lua):
        hits = [(s,int(n)) for s,n in re.findall(r'"(.+?)", (\d+)',effects)]
        assert sum(n for _,n in hits)==int(total) and nb in areas, key
        events[key] = dict(key=key, area=nb, doom=hits, total=int(total))
    scenarios = {}
    info = {r['id']:r for r in data['scenarios']}
    for key, rule, nb, space, guid in re.findall(
            r'(\w+) = \{\s+rule = "(.*?)",\s+initial_nb = "(.*?)",\s+initial_space = "(.*?)",\s+sheet_guid = "(.*?)"',lua):
        n, sid = next((n,sid) for n,(slug,sid) in SHEETS.items() if slug==key)
        row = info[sid]
        location = {name.removeprefix('scenario_'):[r for r in data[name] if r['scenario_id']==sid]
                    for name in TABLES if name.startswith('scenario_')}
        assert sum(r['starting_doom'] for r in location['map_nodes'])==row['total_starting_doom']
        assert sum(v for k,v in row.items() if k.startswith('mythos_') and k!='mythos_total')==row['mythos_total']
        scenarios[sid] = dict(name=row['name'].replace('Azatoth','Azathoth'), lua=key, board=location,
            rule=rule, area=nb, space=space, guid=guid, tts=n,
            codex=json.loads(row['codex_cards_json']), setup=row)
        check_sheet(scenarios[sid],areas)
    assert len(scenarios)==len(SHEETS) and len(events)==328 and len(areas)==18
    return areas, events, scenarios

def condition(n):
    if n==589700:
        return 'abencoado-amaldicoado',1
    if n==103200:
        return 'motivado',0
    if 589801<=n<=589806:
        return 'pacto-obscuro-'+['o-ocaso-do-mundo','pacto-de-sacrificio','o-preco-maximo',
             'uma-alianca-maligna','destino-sombrio','conhecimento-proibido'][n-589801],1
    if 62100<=n<=62105:
        return 'maculado',n-62099
    if n in (27500,27700,27800,27900,28000):
        return 'procurado',{27500:4,27700:3,27800:2,27900:1,28000:5}[n]
    if n==27600:
        return 'procurado',None
    return None,None

class Sources:
    def __init__(self, inventory):
        self.db = source_data()
        self.areas, self.events, self.scenarios = read_lua(self.db)
        cat = read(ROOT/'catalog.json')
        self.people = {norm(p['name']):p for p in cat['people'].values()}
        self.assets = {norm(p['name']):p for p in cat['assets'].values()}
        self.backs = {inventory['cards'][str(n)]['Back']:name for n,name in BACKS.items()}
        self.art = {inventory['cards'][str(n)]['Back'] for n in ART}
        self.monsters = {norm(m['name']):m['id'] for m in self.db['monsters']}
        self.stats = {m['id']:m for m in self.db['monsters']}
        self.cards = {c['id']:c for c in self.db['cards']}
        self.ids = {int(k.split('-')[-1]):k for k in self.cards if k.split('-')[-1].isdigit()}
        self.sides = defaultdict(dict)
        for s in self.db['card_sides']:
            self.sides[s['card_id']][s['side_index']] = s

    def classify(self, row, keys):
        n = row['tts']
        name = row['name']
        guid, deck, _ = row['parents'][-1] if row['parents'] else ('','','')
        result = dict(tts=n, deck=deck, name=name)
        if guid=='74d3de':
            return dict(result, kind='códice', number=int(name), deck='Códice')
        if n in SHEETS or n in COPIES:
            sid = SHEETS[COPIES.get(n,n)][1]
            return dict(result, kind='cenário', scenario=sid, name=self.scenarios[sid]['name'])
        for prefix,kind in [('Anomalias','anomalia'),('Terror','terror')]:
            if deck.startswith(prefix):
                return dict(result, kind=kind, name=deck.split(' - ')[-1])
        if row['notes'].startswith('viz_ui='):
            key = row['notes'].split('=')[1]
            area = self.backs[keys['Back']]
            if 'Evento' in deck:
                sid, = [k for k,s in self.scenarios.items()
                        if norm(s['name']) in norm(deck.replace('Lanterna Pálida','Lanterna Fria'))]
                event = self.events[key]
                assert norm(self.areas[event['area']]['name'])==norm(area),(n,area,event)
                return dict(result, kind='evento', name=area, event=event, scenario=sid, area=event['area'])
            tag = next((k for k,a in self.areas.items() if norm(a['name'])==norm(area)),None)
            return dict(result, kind='encontro', name=area, area=tag)
        if n in (991100,991300,991200):
            return dict(result, kind='bem inicial' if n==991200 else 'investigador', deck='Alternativos')
        if n in (992600,993000):
            return dict(result, kind='investigador', deck='Personalizados')
        if n in (992700,992800,992900,993100,993200,993300,993400):
            return dict(result, kind='bem inicial', deck='Personalizados')
        if 700100<=n<=713100:
            if norm(name) in self.people:
                p = self.people[norm(name)]
                return dict(result, kind='investigador', name=p['name'], person=p)
            a = self.assets[norm(ASSET_NAMES.get(n,name))]
            return dict(result, kind='bem inicial', name=a['name'], asset=a)
        if deck.startswith(('Pactos','Procurados','Maculados','Abençoado','Motivado')):
            ref,index = condition(n)
            return dict(result, kind='condição', name=deck, ref=ref, variant=index)
        ref = self.ids.get(n)
        if row['notes'].startswith('hp'):
            if not ref:
                title = name.split(' - ')[0].replace('Caçador Mascador','Caçador Mascarado')
                ref = self.monsters[norm(title)]
            return dict(result, kind='monstro', name=self.cards[ref]['name'], ref=ref, monster=self.stats[ref])
        card = self.cards[ref]
        kind = {'aliados':'aliado','especiais':'especial','feiticos':'feitiço',
                'itens':'item','manchetes':'manchete'}[card['deck']]
        return dict(result, kind=kind, name=card['name'], ref=ref)
