"""Validação local, sem abrir o banco de partidas."""
from collections import Counter
import json
import sqlite3
import unittest

from biblioteca import DIR, IMAGES, ROOT, SOURCE, collect, read
from erratas import IDS
from preparo import TOKEN_KEYS
from trechos import test_skills, validate_review
from conhecimento import NOTEBOOK, digest, links, notebook

# Verdadeiro a partir da primeira base gerada por tools/gerar_base.py. A anterior foi corrigida à mão.
GENERATED = (DIR/'manifesto.json').exists()

class Library(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book = read(DIR/'biblioteca.json')
        cls.db = sqlite3.connect((DIR/'arkham.sqlite').as_uri()+'?mode=ro',uri=True)

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_inventory(self):
        sql = self.db.execute
        self.assertEqual(sql('PRAGMA integrity_check').fetchone(),('ok',))
        self.assertFalse(sql('PRAGMA foreign_key_check').fetchall())
        self.assertEqual(sql('select count(*) from instances').fetchone(),(2476,))
        self.assertEqual(len(self.book['cards']),1352)
        self.assertEqual(sql('select count(*) from sides').fetchone(),(2704,))
        self.assertEqual(sql('select count(*) from images').fetchone(),(1700 if GENERATED else 1726,))
        self.assertEqual(sql('select count(distinct image) from sides').fetchone(),(1700 if GENERATED else 1698,))
        self.assertEqual(sql("select count(*) from sides where text='' and source!='ilustração'").fetchone(),(0,))
        self.assertFalse(sql('select image from sides group by image having count(distinct text)>1').fetchall())
        for key,a,b in sql('select id,winocr,tesseract from images'):
            self.assertTrue((IMAGES/(key+'.png')).is_file())
            self.assertIsInstance(json.loads(a),list)
            self.assertIsInstance(json.loads(b),list)

    def test_versions(self):
        def faces(path, exclude=()):
            return Counter((r['tts'],r['source']['FaceURL'],r['source']['BackURL'],r['source'].get('UniqueBack',False),
                            r['source']['NumWidth'],r['source']['NumHeight']) for r in collect(read(path)) if r['tts'] not in exclude)
        base = faces(SOURCE)
        ws_copy = ROOT.parents[1]/'Arkham/Release/Release 1.1 (Versão 1).json'
        if ws_copy.exists():
            self.assertEqual(faces(ws_copy),base)
        ts47 = SOURCE.parent/'TS_Save_47.json'
        if ts47.exists():
            self.assertEqual(faces(ts47),faces(SOURCE,set(range(992600,993500))))

    def test_errata(self):
        cards = self.book['cards']
        fixes = read(ROOT/'erratas.json')
        self.assertEqual(sorted(IDS),sorted(int(k) for k,v in cards.items() if v['sides']['Face']['source']=='errata'))
        for n in IDS:
            face = cards[str(n)]['sides']['Face']
            if n == 706200:
                self.assertEqual(face['image'],'6D6BC046EAC7E5D37E60B3B0EEB3EBCAC91F9EB3-1-1-0')
            else:
                self.assertEqual(face['image'],'errata-'+fixes[str(n)]['sha256'])
            self.assertIn(fixes[str(n)]['name'],face['text'])
        self.assertEqual(cards['700100']['person']['skills']['Observação'],2)
        self.assertIn('Custo de horror: 1',cards['706500']['sides']['Face']['text'])

    def test_physical_sides(self):
        cards = self.book['cards']
        for n,front,back in [(707100,'Condição','Caçador'),(710100,'Princípio','Método'),
                             (91700,'Aliado','Morto Assombroso'),(24000,'horror','Aparece'),
                             (589700,'Amaldiçoado','Abençoado'),(103200,'Motivado','Fatigado')]:
            self.assertIn(front,cards[str(n)]['sides']['Face']['text'])
            self.assertIn(back,cards[str(n)]['sides']['Back']['text'])
        self.assertEqual('warning' in cards['712800'],not GENERATED)
        self.assertIn('Prevenida',cards['712800']['person']['assets'])
        self.assertIn('Discreta',cards['712800']['sides']['Back']['text'])
        for n in [51800,51900,*range(589801,589807)]:
            self.assertEqual(cards[str(n)]['initialSide'],'Back')
            self.assertIn('Pacto Obscuro',cards[str(n)]['sides']['Back']['text'])
        self.assertEqual([cards[str(n)]['ops'][0]['kind'] for n in range(589801,589807)],
                         ['doom','sacrifice','devoured','alliance','destiny','clues'])
        if (DIR/'revisoes.json').exists():
            self.assertIn('Sonhos Sombrios',cards['991300']['sides']['Back']['text'])
            self.assertIn('Arpão',cards['991100']['sides']['Back']['text'])
            self.assertIn('+3 [Força]',cards['991200']['sides']['Face']['text'])
            self.assertIn('Elite 1. Observador',cards['51800']['sides']['Face']['text'])
            self.assertIn('dois danos diretos',cards['51900']['sides']['Face']['text'])

    def test_scenarios(self):
        cards = self.book['cards']
        self.assertEqual(len(self.book['scenarios']),13)
        self.assertEqual(len(self.book['rules']['pages']),65)
        self.assertEqual(len(self.book['rules']['glossary']),158)
        codex = {c['number']:c for c in cards.values() if c['kind']=='códice'}
        self.assertEqual(set(codex),set(range(1,166)))
        self.assertEqual([codex[i]['tts'] for i in (2,3)],[590901,590902])
        events = [c['event'] for c in cards.values() if c['kind']=='evento']
        self.assertEqual(len({x['key'] for x in events}),328)
        for event in events:
            self.assertEqual(event['total'],sum(n for _,n in event['doom']))
            self.assertTrue(all(spot in self.book['areas'][event['area']]['spaces'] for spot,_ in event['doom']))
        for s in self.book['scenarios'].values():
            self.assertIn(s['space'],self.book['areas'][s['area']]['spaces'])
            self.assertTrue(set(s['codex'])<=set(codex))

    def test_setup(self):
        scenes,cards = self.book['scenarios'],self.book['cards']
        groups = Counter()
        for key,s in scenes.items():
            d = s['setup']
            self.assertEqual(sum(d['mythos_'+k] for k in TOKEN_KEYS),d['mythos_total'])
            self.assertIn(self.book['areas'][s['area']]['name'],[r['node_name'] for r in s['board']['map_nodes']])
            expected = {c['tts'] for c in cards.values() if c['kind']=='evento' and c['scenario']==key}
            a,b = s['eventGroups'].values()
            self.assertEqual(Counter(a+b),Counter(expected))
            groups.update({'initial':len(a),'reserve':len(b)})
            rows, = self.db.execute('SELECT data FROM scenarios WHERE id=?',(key,))
            self.assertEqual(json.loads(rows[0]),s)
            if (DIR/'revisoes.json').exists():
                for card in cards.values():
                    if card['kind']!='cenário' or card['scenario']!=key:
                        continue
                    front,back=card['sides']['Face'],card['sides']['Back']
                    self.assertEqual((front['source'],back['source']),('revisão visual',)*2)
                    self.assertIn(s['space'],front['text'])
                    self.assertIn(d['reckoning_text'],front['text'])
                    self.assertEqual(back['text'].split('[Mapa]')[-1].count('[Perdição]'),d['total_starting_doom'])
        self.assertEqual(groups,{'initial':308,'reserve':20})
        tyrants = scenes['tiranos-da-ruina']
        self.assertEqual(tyrants['space'],'Hospedaria Gilman')
        self.assertEqual(tyrants['area'],'shore')
        original = [json.loads(t) for (t,) in self.db.execute("select data from sources where dataset='scenarios'")]
        self.assertEqual(next(s for s in original if s['id']=='tiranos-da-ruina')['starting_space'],'Armazém')
        self.assertEqual(scenes['filhos-de-ithaqua']['setup']['total_starting_doom'],8)
        for key,totals in [('tiranos-da-ruina',(3,0,2)),('a-lanterna-fria',(3,2,0)),
                           ('filhos-de-ithaqua',(4,2,2)),('sonhos-de-r-lyeh',(1,1,1))]:
            counts = Counter(r['route_type'] for r in scenes[key]['board']['travel_routes'])
            self.assertEqual(tuple(counts[k] for k in ('Estrada rural','Plataforma de trem','Terminal de balsas')),totals)

    def test_archive(self):
        cards = {c['number']:c for c in self.book['cards'].values() if 'number' in c}
        self.assertEqual(cards[2]['name'],'Anomalias')
        self.assertEqual(cards[3]['name'],'Déjà Vu')
        self.assertEqual({c['target'] for c in cards[8]['citations']},{4,6,7,9})
        self.assertEqual({c['target'] for c in cards[134]['citations']},{25,128,129,130})
        self.assertEqual({c['target'] for c in cards[121]['citations']},{122,124,131,132,133,134})
        self.assertIn(98,[c['target'] for c in cards[95]['citations']])
        self.assertTrue(all(c['notes'] for i,c in cards.items() if 1<=i<=9))
        self.assertEqual({c['target'] for c in cards[10]['citations']},set(range(12,18)))
        self.assertEqual({c['target'] for c in cards[11]['citations']},{10,18,19})
        for i in range(13,18):
            c = cards[i]
            self.assertEqual({s['label'] for s in c['sections']},set(self.book['areas'][c['area']]['spaces']))
            for s in c['sections']:
                self.assertNotIn('ops',s)
                self.assertEqual(s['plan'][-1],{'op':'archive','number':i})
                self.assertEqual(s['plan'][1]['engaged'],i==13)
                if s.get('reviewed'):
                    self.assertIn(s['plan'][1]['name'],s['text'])
                    validate_review(s['text'],s['plan'])
        if (DIR/'revisoes.json').exists():
            for i in range(1,10):
                for side in cards[i]['sides'].values():
                    self.assertEqual(side['source'],'revisão visual')
            self.assertIn('[Conhecimento]−2',cards[9]['sides']['Face']['text'])

    def test_veil(self):
        cards = self.book['cards']
        archive = {c['number']:c for c in cards.values() if 'number' in c}
        self.assertEqual(self.book['scenarios']['veu-do-crepusculo']['codex'],[2,20,21])
        self.assertEqual([r['target'] for r in archive[20]['citations']],[21,24,25,22])
        self.assertEqual([r['target'] for r in archive[26]['citations']],[25,28,27])
        affected = {(int(n),s['label']) for n,c in cards.items() for s in c['sections'] if s.get('mentionsSanford')}
        self.assertEqual(affected,{(40316,'A Vedra Botica de Magia'),(40317,'A Vedra Botica de Magia'),
            (964400,'Ponte'),(967300,'Sociedade Histórica'),
            *((n,'Loja do Crepúsculo Prateado') for n in [96100,96200,98900])})
        if (DIR/'revisoes.json').exists():
            for i in range(20,29):
                self.assertTrue(archive[i]['notes'])
                for side in archive[i]['sides'].values():
                    self.assertEqual(side['source'],'revisão visual')
            for n,_ in affected:
                self.assertTrue(all(s.get('reviewed') for s in cards[str(n)]['sections']))
            self.assertIn('[Perdição] [Perdição] A Vedra',cards['40317']['sides']['Face']['text'])
            self.assertIn('[Conhecimento]−1',archive[25]['sides']['Face']['text'])

    def test_echoes(self):
        archive = {c['number']:c for c in self.book['cards'].values() if 'number' in c}
        self.assertEqual([r['target'] for r in archive[29]['citations']],[31,32,33,34,35])
        self.assertEqual([r['target'] for r in archive[37]['citations']],[36,40,38])
        for n,skill in enumerate(['Força','Observação','Influência','Determinação'],32):
            c = archive[n]
            self.assertEqual(c['attachment'],dict(zone=c['name'],skill=skill,modifier=-2))
            self.assertEqual(c['sections'],[])
            if (DIR/'revisoes.json').exists():
                self.assertIn(f'[{skill}]−2',c['sides']['Face']['text'])
        if (DIR/'revisoes.json').exists():
            for n in range(29,41):
                for side in archive[n]['sides'].values():
                    self.assertEqual(side['source'],'revisão visual')
            self.assertIn('[Conhecimento]−2',archive[36]['sides']['Face']['text'])

    def test_shots_gangs(self):
        cards = self.book['cards']
        scene = self.book['scenarios']['tiros-na-escuridao']
        self.assertEqual(scene['codex'],[1,41,42,43])
        streets = Counter(edge['street_type'] for edge in scene['board']['map_edges'])
        self.assertEqual(streets,{'Rua residencial':2,'Rua com ponte':2,'Rua arborizada':2})
        archive = {c['number']:c for c in cards.values() if 'number' in c}
        for n in range(41,53):
            self.assertTrue(archive[n]['notes'])
        for n,trait in [(23600,'Humano Sheldon'),(23900,'Serviçal Sheldon'),(24600,'Humano Sheldon'),
                        (24700,'Humano Sheldon'),(24100,"Humano O'Bannion"),(24300,"Humano O'Bannion"),
                        (24400,"Humano O'Bannion"),(24800,"Serviçal O'Bannion")]:
            self.assertEqual(cards[str(n)]['monster']['subtype'],trait)
        expected = {'Sheldon':{36700,42800,43800,44100},"O'Bannion":{36800,43900,44600,44900,702700}}
        for gang,ids in expected.items():
            for n in ids:
                lines=cards[str(n)]['sides']['Face']['text'].replace('’',"'").splitlines()
                self.assertIn(gang,' '.join(lines[:2]))
        if not (DIR/'revisoes.json').exists():
            self.skipTest('Requer a revisão visual das cartas de arquivo')
        for n in range(41,53):
            for side in archive[n]['sides'].values():
                self.assertEqual(side['source'],'revisão visual')
        for side,ally,enemy,fortress,target in [('Face','Sheldon',"O'Bannion",'La Bella Luna',49),
                                                ('Back',"O'Bannion",'Sheldon','Docas do Rio',48)]:
            a,b = (archive[n]['sides'][side]['text'] for n in (44,45))
            self.assertIn('Aliança '+ally,a)
            self.assertIn('Aliança '+ally,b)
            self.assertIn('Fortaleza '+ally,a)
            self.assertIn('Fortaleza '+enemy,b)
            self.assertIn(fortress,b)
            self.assertIn('carta '+str(target),a)
            self.assertIn('[Influência]−1',b)
        self.assertIn('[Perdição]',archive[42]['sides']['Back']['text'])
        self.assertIn('[Monstro]',archive[43]['sides']['Back']['text'])
        self.assertIn('cada espaço',archive[41]['sides']['Back']['text'])
        self.assertIn('cada monstro',archive[52]['sides']['Face']['text'])
        self.assertIn('[Determinação]−1',archive[50]['sides']['Face']['text'])

    def test_knowledge(self):
        sql=self.db.execute
        kb=self.book['knowledge']
        self.assertEqual(sql("select value from meta where key='notebook_sha256'").fetchone(),(kb['notebookSha256'],))
        original=NOTEBOOK.read_text('utf8')
        notes={'L'+str(i):(title,body,status) for i,title,body,status in notebook(original)}
        rows=sql("select locator,title,body,status from knowledge where kind='caderno'").fetchall()
        self.assertEqual({loc:(title,status) for loc,title,_b,status in rows},{loc:(title,status) for loc,(title,_b,status) in notes.items()})
        if GENERATED:
            self.assertEqual(kb['notebookSha256'],digest(original))
        # Blocos corrigidos no caderno que a base anterior ainda não recebeu.
        waiting=set() if GENERATED else {'L456','L565','L886','L944','L987','L1335','L1782','L1798'}
        for loc,title,body,status in rows:
            if loc not in waiting:
                self.assertEqual((title,body,status),notes[loc],loc)
        entries={r['id']:r for r in kb['entries']}
        self.assertEqual(len(entries),len(kb['entries']))
        self.assertEqual(kb['totals'],dict(sql('select kind,count(*) from knowledge group by kind')))
        self.assertEqual(len(entries),sum(kb['totals'].values()))
        self.assertEqual(kb['ocrImages'],sql("select count(distinct image) from sides where source='OCR'").fetchone()[0])
        self.assertEqual(Counter(r['status'] for r in entries.values())['errata_proprietario'],11)
        self.assertEqual(kb['totals']['cabecalho'],107)
        self.assertEqual(kb['totals']['carta'],2704)
        for key,kind,status,title,body,source,locator,signature in sql(
                'select id,kind,status,title,body,source,locator,digest from knowledge'):
            r=entries[key]
            self.assertEqual((kind,status,title,source,locator,signature),
                (r['kind'],r['status'],r['title'],r['source'],r['locator'],r['digest']))
            self.assertEqual(digest(body),signature)
            if 'text' in r:
                self.assertEqual(body,r['text'])
        self.assertEqual({k for k, in sql('select id from knowledge_search')},set(entries))
        hits=sql("""select k.locator from knowledge_search f join knowledge k on k.id=f.id
                    join knowledge_cards c on c.entry=k.id where knowledge_search match '"Melodia Cativante"'
                    and k.kind='caderno' and c.tts=706900""")
        self.assertGreaterEqual(len(hits.fetchall()),2)

    def test_knowledge_links(self):
        arc={32:3200,33:3300,34:3400,35:3500}
        self.assertEqual(links('Guia 491.3b, #32 a #35 e 706900.',arc,{706900}),{*arc.values(),706900})
        self.assertFalse(links('Guia 491.706900, 706900.8 e 32.',arc,{706900,3200}))
        with self.assertRaises(ValueError):
            links('#35 a #32',arc,set())
        sql=self.db.execute
        refs={(r['id'],n,'mencao') for r in self.book['knowledge']['entries'] for n in r['mentions']}
        refs.update((r['id'],r['tts'],'origem') for r in self.book['knowledge']['entries'] if 'tts' in r)
        self.assertEqual(refs,set(sql('select entry,tts,relation from knowledge_cards')))
        self.assertEqual({(r['id'],s) for r in self.book['knowledge']['entries'] for s in r['scenarios']},
                         set(sql('select entry,scenario from knowledge_scenarios')))

    def test_tsathoggua(self):
        scene=self.book['scenarios']['o-silencio-de-tsathoggua']
        self.assertEqual(scene['codex'],[2,53,54])
        self.assertEqual({(e['from_node'],e['to_node']) for e in scene['board']['map_edges']
                          if e['street_type']=='Rua com ponte'},
                         {('Distrito Comercial','Universidade do Miskatonic'),('Zona Norte','Distrito Comercial')})
        archive={c['number']:c for c in self.book['cards'].values() if 'number' in c}
        for i in range(53,61):
            self.assertTrue(archive[i]['notes'])
        if (DIR/'revisoes.json').exists():
            self.assertEqual([r['target'] for r in archive[53]['citations']],[57,59])
            self.assertEqual([r['target'] for r in archive[59]['citations']],[60,58])
            for n,symbol in [(55,'Observação'),(56,'Determinação'),(57,'Pista')]:
                self.assertIn('['+symbol+']',archive[n]['sides']['Face']['text'])
            self.assertNotIn('[Conhecimento]',archive[57]['sides']['Face']['text'])
        self.assertTrue(self.db.execute("""select k.id from knowledge k
            join knowledge_cards c on c.entry=k.id join knowledge_scenarios s on s.entry=k.id
            where c.tts=26800 and s.scenario='o-silencio-de-tsathoggua' and k.status='duvida'
              and k.body like '%491.3b%'""").fetchone())

    def test_tyrants(self):
        scene=self.book['scenarios']['tiranos-da-ruina']
        self.assertEqual(scene['codex'],[61,62,63])
        self.assertEqual(scene['setup']['terror_deck'],'Fartura Frenética')
        archive={c['number']:c for c in self.book['cards'].values() if 'number' in c}
        for i in range(62,76):
            self.assertTrue(archive[i]['notes'])
            self.assertEqual(archive[i]['group'],'tiranos-da-ruina')
        if not (DIR/'revisoes.json').exists():
            return
        def side(i,s='Face'):
            return archive[i]['sides'][s]['text']
        self.assertEqual(sum(d['source']=='revisão visual' for n in range(62,76)
                             for d in archive[n]['sides'].values()),24)
        for n,refs in [(62,{73}),(63,{64,68,69,70,71}),(64,{65}),(65,{66,67,74,75}),
                       (66,{74,75,65}),(67,{74,75,65}),(73,{61,72,74,75})]:
            self.assertEqual({r['target'] for r in archive[n]['citations']},refs,n)
        self.assertIn('exceto a 61',side(73))
        self.assertIn('[Monstro]',side(64,'Back'))
        self.assertEqual([n for n in range(68,72) if 'Artefato — Relíquia Abissal' in side(n)],[68,69,70])
        self.assertIn('Vitória Sangrenta',side(72,'Back'))
        self.assertIn('Eles se Alimentam; Eles se Erguem',side(72,'Back'))
        self.assertIn('doze ou mais',side(73,'Back'))
        for n in (74,75):
            self.assertIn('[Vida 4+] [Força −1] [Observação −0]',side(n,'Back'))
            self.assertIn('[1 dano] [2 horrores]',side(n,'Back'))
        self.assertIn('Retaliador',side(74,'Back'))
        self.assertIn('maior [Conhecimento]',side(75))
        self.assertIn('teste [Determinação]',side(75,'Back'))

    def test_cold_lantern(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        scene=self.book['scenarios']['a-lanterna-fria']
        self.assertEqual(scene['codex'],[2,76,87])
        self.assertEqual(scene['space'],'Docas do Rio')
        self.assertEqual(scene['setup']['total_starting_doom'],5)
        self.assertEqual((archive[81]['tts'],archive[87]['tts']),(66600,980700))
        self.assertTrue(all(archive[i]['notes'] for i in range(76,91)))
        if not (DIR/'revisoes.json').exists():
            return
        for n in range(76,91):
            self.assertTrue(all(d['source']=='revisão visual' for d in archive[n]['sides'].values()))
        def side(n,s='Face'):
            return archive[n]['sides'][s]['text']
        self.assertIn('Funcionamento Interno',side(77,'Back'))
        self.assertIn('Segredos da Sociedade',side(78,'Back'))
        self.assertIn('[Influência] em vez de [Conhecimento]',side(79))
        self.assertIn('[Observação]−1',side(82))
        self.assertIn('[Conhecimento]−2',side(83))
        self.assertNotIn('três pistas',side(83))
        self.assertIn('três pistas',side(83,'Back'))
        self.assertIn('duas fichas [Perdição]',side(85))
        self.assertEqual({r['target'] for r in archive[85]['citations']},{*range(77,85),86,89,90})
        self.assertIn('um encontro na Insólita Casa Alta, substitua uma ficha',side(87))
        self.assertIn('três ou mais fichas de concentração diferentes',side(87,'Back'))
        self.assertIn('seu espaço é o espaço instável',side(90))
        self.assertIn('testa [Determinação]',side(90,'Back'))
        for n in (19,28,39,40,60,74,75,89):
            self.assertIn('[Espólio]',side(n,'Back'))
        self.assertNotIn('[Espólio]',cards['950400']['sides']['Face']['text'])

    def test_ithaqua(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        scene=self.book['scenarios']['filhos-de-ithaqua']
        self.assertEqual(scene['codex'],[61,91])
        self.assertEqual(scene['space'],'Lanchonete da Velma')
        self.assertEqual(scene['setup']['terror_deck'],'Cidade Congelada')
        self.assertEqual(scene['setup']['total_starting_doom'],8)
        self.assertEqual(len(scene['board']['map_nodes']),7)
        self.assertTrue({'Costa de Innsmouth','Kingsport Central'}<={r['node_name'] for r in scene['board']['map_nodes']})
        self.assertEqual((len(scene['eventGroups']['initial']),len(scene['eventGroups']['reserve'])),(24,0))
        for i in range(91,106):
            self.assertTrue(archive[i]['notes'],i)
            self.assertEqual(archive[i]['group'],'filhos-de-ithaqua',i)
        if not (DIR/'revisoes.json').exists():
            return
        for n in range(91,106):
            self.assertTrue(all(d['source']=='revisão visual' for d in archive[n]['sides'].values()),n)
        self.assertEqual(cards['62308']['sides']['Face']['source'],'revisão visual')
        self.assertIn('Aliado — Guardião dos Caminhos',cards['62308']['sides']['Face']['text'])
        setup_monsters=[950100,950500,951000,951200,951600,952500,952600,952900,953700,954400,955500]
        for m in setup_monsters:
            self.assertTrue(all(d['source']=='revisão visual' for d in cards[str(m)]['sides'].values()),m)
        expected_refs={
            91:{92,103,104}, 92:{93,94,95}, 93:{94,95,96,98,99},
            94:{93,95,96,97,100}, 95:{93,94,97,98,101}, 99:{105},
            102:{*range(93,102),105}, 103:{102}
        }
        for n,refs in expected_refs.items():
            self.assertEqual({r['target'] for r in archive[n]['citations']},refs,n)
        def side(n,s='Face'):
            return archive[n]['sides'][s]['text']
        for n in (104,105):
            self.assertIn('[Espólio]',side(n,'Back'))
        self.assertIn('Elite 4 (Este monstro tem dois pontos',side(105,'Back'))
        for n in (93,94,95,102):
            self.assertIn('ao códice',side(n))
        self.assertIn('total de cinco',side(103))
        self.assertIn('Derrotanto Ithaqua',side(99))
        for tts,statuses in [(51042,('duvida',)),(51044,('interpretacao',))]:
            hit=self.db.execute("""select k.id from knowledge k
                join knowledge_cards c on c.entry=k.id
                join knowledge_scenarios s on s.entry=k.id
                where c.tts=? and s.scenario='filhos-de-ithaqua' and k.status=?""",
                (tts,statuses[0])).fetchone()
            self.assertTrue(hit,(tts,statuses))

    def test_monster_audit(self):
        if not (DIR/'revisoes.json').exists():
            return
        cards=self.book['cards']
        corrected={
            952000:(1,0,False), 952500:(1,1,True), 952800:(2,2,True), 952900:(1,0,False),
            953600:(0,1,True), 954000:(2,1,True), 954200:(0,0,False), 954400:(1,1,True),
        }
        for tts,(dmg,hor,loot) in corrected.items():
            c=cards[str(tts)]
            self.assertTrue(all(d['source']=='revisão visual' for d in c['sides'].values()),tts)
            face=c['sides']['Face']['text']
            self.assertIn(f'Dano {dmg} · Horror {hor}',face,tts)
            if loot:
                self.assertIn('[Espólio]',face,tts)
            else:
                self.assertNotIn('[Espólio]',face,tts)
            hit=self.db.execute("""select k.id from knowledge k
                join knowledge_cards c on c.entry=k.id
                where c.tts=? and k.kind='caderno' and k.title='Monstros · auditoria de dano, horror e espólio'""",
                (tts,)).fetchone()
            self.assertTrue(hit,tts)
        self.assertIn('menor [Influência]',cards['953600']['sides']['Back']['text'])

    def test_release_1_1_and_patrice(self):
        cards=self.book['cards']
        self.assertEqual(cards['953100']['name'],'Caçador Mascarado')
        self.assertEqual(cards['706400']['sides']['Face']['source'],'errata')
        self.assertIn('[Determinação]−1',cards['706400']['sides']['Face']['text'])
        patrice_cat=read(ROOT/'catalog.json')['people']['patrice-hathaway']['faces'][1]
        self.assertTrue(patrice_cat['text'].startswith('Patrice Hathaway\n'))
        self.assertEqual(cards['706700']['sides']['Back']['text'].splitlines()[0],'Patrice Hathaway')
        for n in range(992600,993500,100):
            c=cards[str(n)]
            self.assertEqual(c['deck'],'Personalizados',n)
            self.assertEqual(c['kind'],'investigador' if n in (992600,993000) else 'bem inicial',n)
        if not (DIR/'revisoes.json').exists():
            return
        self.assertEqual(cards['706700']['sides']['Back']['source'],'revisão visual')
        for n in range(992600,993500,100):
            expected_src = 'Release 1.2 (Versão 2)' if n == 993200 and not GENERATED else 'revisão visual'
            self.assertEqual(cards[str(n)]['sides']['Face']['source'],expected_src,n)
            if n in (992600,993000,993100):
                self.assertEqual(cards[str(n)]['sides']['Back']['source'],'revisão visual',n)
        self.assertIn('Custo: $5 · Vida: 0 · Sanidade: 3',cards['992700']['sides']['Face']['text'])
        self.assertIn('Mãos: 2',cards['993200']['sides']['Face']['text'])
        self.assertIn('Derrotado',cards['993100']['sides']['Back']['text'])
        for tts in (993100,993200):
            self.assertTrue(self.db.execute("""select k.id from knowledge k
                join knowledge_cards c on c.entry=k.id
                where c.tts=? and k.kind='caderno' and k.status='duvida'""",(tts,)).fetchone(),tts)

    def test_dreams_of_rlyeh(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        scene=self.book['scenarios']['sonhos-de-r-lyeh']
        self.assertEqual(scene['codex'],[1,106,107])
        self.assertEqual(scene['space'],'Hospital de Sta. Maria')
        self.assertEqual(scene['setup']['mythos_total'],12)
        self.assertEqual(scene['setup']['mythos_terror'],0)
        self.assertEqual(scene['setup']['total_starting_doom'],4)
        self.assertEqual((len(scene['eventGroups']['initial']),len(scene['eventGroups']['reserve'])),(16,16))
        for i in range(106,121):
            self.assertTrue(archive[i]['notes'],i)
            self.assertEqual(archive[i]['group'],'sonhos-de-r-lyeh',i)
        if not (DIR/'revisoes.json').exists():
            return
        for n in range(106,121):
            self.assertTrue(all(d['source']=='revisão visual' for d in archive[n]['sides'].values()),n)
        expected_refs={
            106:{107}, 107:{106}, 108:{109,110,111,112}, 109:{40},
            113:{39,117}, 114:{118}, 115:{119}, 116:{75,120},
            117:{108,113}, 118:{108,114}, 119:{108,115}, 120:{108,116},
        }
        for n,refs in expected_refs.items():
            self.assertEqual({r['target'] for r in archive[n]['citations']},refs,n)
        self.assertIn('ao códice',archive[107]['sides']['Back']['text'])
        self.assertIn('carta 75(monstro',archive[116]['sides']['Face']['text'])
        for n,markers in [
            (117,('Ordem Esotérica de Dagon','Hospedaria Gilman','Ponta do Falcão','Cadeia de Innsmouth')),
            (118,('Farol da Ponta Norte','Colégio Hall','Hospital Congregacional','O Corda e Âncora')),
            (119,('Refinaria Marsh','Cadeia de Innsmouth','Ordem Esotérica de Dagon','Hospedaria Gilman')),
            (120,('Hospital Congregacional','Lar de São Erasmo','Farol da Ponta Norte','Colégio Hall')),
        ]:
            face=archive[n]['sides']['Face']['text']
            for m in markers:
                self.assertIn(m,face,(n,m))
        for tts,status in [(51046,'interpretacao'),(51056,'interpretacao'),(51052,'duvida')]:
            hit=self.db.execute("""select k.id from knowledge k
                join knowledge_cards c on c.entry=k.id
                join knowledge_scenarios s on s.entry=k.id
                where c.tts=? and s.scenario='sonhos-de-r-lyeh' and k.status=?""",(tts,status)).fetchone()
            self.assertTrue(hit,(tts,status))

    def test_bound_to_serve(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        self.assertEqual(set(range(1,166)),{n for n,c in archive.items() if c['notes']})
        scene=self.book['scenarios']['obrigados-a-servir']
        self.assertEqual(scene['codex'],[2,121])
        self.assertEqual(scene['setup']['anomaly_deck'],'Almas Perdidas')
        if not (DIR/'revisoes.json').exists():
            return
        self.assertEqual(self.db.execute("select count(*) from sides s join cards c on c.tts=s.tts where c.kind='códice' and s.source in ('OCR','leitura visual')").fetchone(),(0,))
        self.assertEqual(archive[60]['sides']['Face']['source'],'revisão visual')
        for n in range(121,135):
            self.assertEqual(archive[n]['sides']['Face']['source'],'revisão visual',n)
            self.assertEqual(archive[n]['sides']['Back']['source'],'ilustração' if n>=131 else 'revisão visual',n)
        self.assertIn('Sondando o Vazio',archive[134]['sides']['Face']['text'])
        self.assertIn('espiar os pecados',archive[122]['sides']['Back']['text'])

    def test_dead_cry_out(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        scene=self.book['scenarios']['o-lamento-dos-mortos']
        self.assertEqual(scene['codex'],[1,135,136,137])
        if not (DIR/'revisoes.json').exists():
            return
        for n in range(135,150):
            self.assertEqual(archive[n]['sides']['Face']['source'],'revisão visual',n)
            expected_back='ilustração' if n==135 else ('título do verso' if n>=147 else 'revisão visual')
            self.assertEqual(archive[n]['sides']['Back']['source'],expected_back,n)
        for n in (145,146):
            self.assertNotIn('[Espólio]',archive[n]['sides']['Face']['text'])
            self.assertNotIn('[Espólio]',archive[n]['sides']['Back']['text'])
        self.assertIn('Gug Mumificado tem duas vidas extras',archive[146]['sides']['Back']['text'])

    def test_key_and_the_gate(self):
        cards=self.book['cards']
        archive={c['number']:c for c in cards.values() if 'number' in c}
        scene=self.book['scenarios']['a-chave-e-o-portal']
        self.assertEqual(scene['codex'],[2,150,151])
        self.assertEqual(scene['setup']['anomaly_deck'],'Realidade Fragmentada')
        if not (DIR/'revisoes.json').exists():
            return
        for n in range(150,166):
            self.assertEqual(archive[n]['sides']['Face']['source'],'revisão visual',n)
            self.assertEqual(archive[n]['sides']['Back']['source'],'título do verso' if n>=161 else 'revisão visual',n)
        self.assertIn('Todos os investigadores com um PACTO OBSCURO venceram',archive[155]['sides']['Back']['text'])
        self.assertIn('[Determinação] [Influência]',archive[161]['sides']['Face']['text'])

    def test_all_encounters(self):
        if not (DIR/'revisoes.json').exists():
            return
        self.assertEqual(self.db.execute("select count(*) from sides s join cards c on c.tts=s.tts where c.kind='encontro' and s.source='OCR'").fetchone(),(0,))
        total=self.db.execute("select count(*) from sections sec join cards c on c.tts=sec.tts where c.kind='encontro'").fetchone()[0]
        reviewed=self.db.execute("select count(*) from sections sec join cards c on c.tts=sec.tts where c.kind='encontro' and json_extract(sec.details,'$.reviewed')=1").fetchone()[0]
        self.assertEqual((total,reviewed),(810,810))
        self.assertEqual(self.book['cards']['94300']['sections'][2]['label'],'Últimas Páginas')
        self.assertIn('[Influência]',self.book['cards']['64700']['sections'][2]['text'])
        self.assertIn('[Influência]',self.book['cards']['973700']['sections'][1]['text'])
        self.assertIn('[Influência]',self.book['cards']['975800']['sections'][2]['text'])

    def test_zero_ocr_and_all_events(self):
        if not (DIR/'revisoes.json').exists():
            return
        self.assertEqual(self.book['knowledge']['ocrImages'],0)
        self.assertEqual(self.db.execute("select count(*) from sides where source in ('OCR','leitura visual')").fetchone(),(0,))
        total=self.db.execute("select count(*) from sections sec join cards c on c.tts=sec.tts where c.kind='evento'").fetchone()[0]
        reviewed=self.db.execute("select count(*) from sections sec join cards c on c.tts=sec.tts where c.kind='evento' and json_extract(sec.details,'$.reviewed')=1").fetchone()[0]
        self.assertEqual((total,reviewed),(984,984))
        for n,op1,op2 in [
            (103600,'Bloquear as Vozes','Focar nos Lamentos'),
            (103700,'Chamar','Abrir a Porta'),
            (102800,'Continuar Pelo Corredor','Vasculhar o Cômodo Lateral'),
            (102900,'Convencer o Gato a Descer','Agarrar o Gato'),
        ]:
            secs=self.book['cards'][str(n)]['sections']
            self.assertEqual((secs[1]['label'],secs[2]['label']),(op1,op2),n)
        self.assertIn('[Perdição] [Perdição] A Inominável',self.book['cards']['102900']['sides']['Face']['text'])
        self.assertIn('[Perdição] Bar do Hibb',self.book['cards']['39709']['sides']['Face']['text'])
        self.assertIn('[Perdição] Observatório',self.book['cards']['1800']['sides']['Face']['text'])

    def test_anomaly_decks(self):
        import re
        if not (DIR/'revisoes.json').exists():
            return
        self.assertEqual(self.db.execute("select count(*) from sides s join cards c on c.tts=s.tts where c.kind='anomalia' and s.source='OCR'").fetchone(),(0,))
        expected={
            'Visões da Lua': ([971600,970900,971000,971100,971200,971300,971400,971500,
                               971700,971800,971900,972000],
                              {'Determinação':12,'Influência':9,'Observação':6}),
            'Almas Perdidas': ([991500,991900,992000,991800,991700,991600,66700,560800,
                                560900,992200,992100,65500],
                               {'Influência':14,'Determinação':9,'Conhecimento':4}),
            'Invasão de Pesadelos': ([978700,979200,978800,979500,979000,979100,979700,979300,
                                      979400,979800,978900,979600],
                                     {'Determinação':15,'Conhecimento':15}),
            'Realidade Fragmentada': ([977700,977600,977500,977800,977900,978000,978100,978200,
                                       978300,978600,978500,978400],
                                      {'Determinação':14,'Conhecimento':16}),
            'Yuggoth Emergente': ([28100,66000,66200,66300,66400,65600,65900,65700,
                                   65800,28200,28300,66100],
                                  {'Determinação':14,'Conhecimento':16}),
        }
        dups={569700:560800,569600:560900}
        for name,(ids,counts) in expected.items():
            deck=[c for c in self.book['cards'].values() if c['kind']=='anomalia' and c['name']==name and c['tts'] not in dups]
            self.assertEqual(len(deck),len(ids),name)
            skills=Counter()
            for c in deck:
                n=c['tts']
                number=ids.index(n)+1
                face=c['sides']['Face']
                self.assertEqual(face['source'],'revisão visual')
                self.assertEqual(face['text'].splitlines()[-1],str(number))
                pattern='%| '+str(number)+' · '+str(n)+' %' if n in dups.values() else '%| '+str(number)+' · '+str(n)+' |%'
                lines=self.db.execute("""select k.body from knowledge k join knowledge_cards r on r.entry=k.id
                    where k.kind='caderno' and r.tts=? and k.body like ?""",
                    (n,pattern)).fetchall()
                self.assertEqual(len(lines),1,(name,n))
                cells=[s.strip() for s in lines[0][0].splitlines()[-1].strip('|').split('|')]
                self.assertEqual(len(cells),4)
                ranges=[]
                for s,note in zip(c['sections'],cells[1:]):
                    self.assertTrue(s['reviewed'])
                    self.assertTrue(note.startswith(s['label']+'.'),(n,note))
                    endpoints=list(map(int,s['label'].split('–')))
                    ranges.extend(range(endpoints[0],endpoints[-1]+1))
                    glyphs=re.findall(r'\[(Conhecimento|Influência|Força|Observação|Determinação)\](−\d+|\+\d+)?',s['text'])
                    self.assertEqual([skill for skill,_ in glyphs],[g['name'] for g in s['skills']],n)
                    for skill,mod in glyphs:
                        self.assertIn((skill+' '+mod).strip(),note,(n,note))
                        skills[skill]+=1
                self.assertEqual(ranges,[0,1,2,3])
            self.assertEqual(skills,counts,name)
        self.assertNotIn('remova',self.book['cards']['971500']['sections'][1]['text'])

    def test_high_house(self):
        import re
        if not (DIR/'revisoes.json').exists():
            return
        ids=[976500,976300,976400,976600,976200,976100,976000,975900]
        titles=[]
        for i,n in enumerate(ids,1):
            c=self.book['cards'][str(n)]
            self.assertTrue(c['sides']['Face']['text'].endswith(str(i)+'/8'))
            first,*options=c['sections']
            self.assertEqual((first['label'],first['skills']),('Insólita Casa Alta',[]))
            self.assertTrue(all(s['mode']=='escolha' and s['reviewed'] for s in c['sections']))
            statement=self.db.execute("""select k.body from knowledge k
                  join knowledge_cards r on r.entry=k.id where k.kind='caderno' and r.tts=?
                  and k.body like ?""",(n,'%| '+str(i)+' · '+str(n)+' |%')).fetchone()[0]
            for option in options:
                self.assertIn(option['label'],statement)
                symbols=re.findall(r'\[([^]]+)\]',option['text'])
                self.assertEqual(symbols,[g['name'] for g in option['skills']])
                titles.extend(symbols)
            self.assertEqual(self.db.execute("""select scenario from knowledge_scenarios
                where entry=?""",('carta:'+str(n)+':Face',)).fetchall(),[('a-lanterna-fria',)])
        self.assertEqual(len(titles),14)
        self.assertEqual(self.book['cards']['976000']['sections'][2]['label'],'Esgueirar-se a bordo')
        body=self.book['cards']['976600']['sections'][2]['text']
        self.assertLess(body.index('Sofra um dano'),body.index('[Determinação]'))
        self.assertLess(body.index('[Determinação]'),body.index('dois danos adicionais'))

    def test_hidden_conditions(self):
        cards=self.book['cards']
        for title,ids,skill in [('Maculado',range(62100,62106),'Determinação'),
                               ('Procurado',range(27500,28001,100),'Influência')]:
            copies=[cards[str(n)] for n in ids]
            self.assertEqual(len({c['sides']['Back']['image'] for c in copies}),1)
            self.assertEqual(len({c['sides']['Face']['image'] for c in copies}),6)
            for c in copies:
                self.assertEqual(c['initialSide'],'Back')
                self.assertTrue(c['sides']['Back']['text'].startswith(title+'\n'))
                self.assertIn('['+skill+']',c['sides']['Face' if title=='Maculado' else 'Back']['text'])
        for n in ('589700','103200'):
            self.assertNotIn('initialSide',cards[n])
        if (DIR/'revisoes.json').exists():
            self.assertIn('3+: Sem efeito',cards['62105']['sides']['Face']['text'])
            self.assertIn('durante a fase',cards['27800']['sides']['Face']['text'])
            t=cards['28000']['sides']['Face']['text']
            self.assertIn('[Vida 3] [Força −0] [Observação −2]',t)
            self.assertIn('[2 danos] [0 horrores]',t)

    def test_deck_sources(self):
        for r in self.book['knowledge']['entries']:
            if r['kind']!='carta':
                continue
            c=self.book['cards'][str(r['tts'])]
            if c['kind'] not in ('terror','anomalia'):
                continue
            expected={k for k,s in self.book['scenarios'].items()
                      if c['name'] in (s['setup']['anomaly_deck'],s['setup']['terror_deck'])}
            self.assertTrue(expected)
            self.assertEqual(set(r['scenarios']),expected)

    def test_terror(self):
        import re
        cards=self.book['cards']
        group=[c for c in cards.values() if c['kind']=='terror']
        self.assertEqual(len(group),24)
        if not (DIR/'revisoes.json').exists():
            return
        expected=[
            ('Fartura Frenética',[968500,969400,968700,968600,968800,968900,969000,969100,969200,969300,969600,969500],
             {'4+':8,'5+':4},{'Determinação':11,'Força':9,'Observação':9,'Conhecimento':1}),
            ('Cidade Congelada',[970300,969700,969800,969900,970000,970100,970200,970400,970500,970600,970700,970800],
             {'4+':7,'5+':4,'6+':1},{'Determinação':9,'Conhecimento':8})]
        for title,ids,bands,skills in expected:
            deck=[c for c in group if c['name']==title]
            self.assertEqual(len(deck),12)
            self.assertEqual({int(c['sides']['Face']['text'].splitlines()[-1]):c['tts'] for c in deck},
                             dict(enumerate(ids,1)))
            self.assertEqual(Counter(c['sections'][2]['label'] for c in deck),bands)
            self.assertEqual(Counter(g['name'] for c in deck for s in c['sections'] for g in s['skills']),skills)
        for c in group:
            self.assertIn('descarte dois terrores',c['sections'][2]['text'])
            number=c['sides']['Face']['text'].splitlines()[-1]
            row=self.db.execute("""select k.body from knowledge k join knowledge_cards r on r.entry=k.id
                where k.kind='caderno' and r.tts=? and k.body like ?""",
                (c['tts'],'%| '+number+' · '+str(c['tts'])+' |%')).fetchone()
            self.assertTrue(row,c['tts'])
            for i,s in enumerate(c['sections']):
                self.assertTrue(s['reviewed'])
                self.assertIn('| '+s['label']+'.',row[0])
                glyphs=re.findall(r'\[([^]]+)\](−\d+)?',s['text'])
                self.assertEqual(glyphs,[(g['name'],('−'+str(i) if i else '')) for g in s['skills']])
        self.assertNotIn('faça aparecer',cards['969000']['sections'][2]['text'])
        self.assertIn('alocar esse dano ou horror a um aliado',cards['970300']['sections'][0]['text'])
        self.assertIn('dois danos diretos',cards['970100']['sections'][2]['text'])
        self.assertIn('Um aliado no seu espaço',cards['970500']['sections'][1]['text'])
        self.assertIn('atrasado e MACULADO',cards['970600']['sections'][1]['text'])

    def test_starting_asset_headers(self):
        from bens import TYPES,verify_header
        assets={int(n):c for n,c in self.book['cards'].items() if c['kind']=='bem inicial'}
        self.assertEqual(set(assets),set(TYPES))
        self.assertEqual(len(assets),107)
        headers={n:c['verifiedHeader'] for n,c in assets.items()}
        self.assertEqual(Counter(v['hands'] for v in headers.values()),{0:86,1:15,2:6})
        self.assertEqual(Counter(v['horrorCost'] for v in headers.values()),{0:96,1:8,2:3})
        self.assertEqual(sum(v['health'] is not None for v in headers.values()),20)
        self.assertEqual(headers[992700]['health'],0)
        self.assertEqual(headers[992700]['sanity'],3)
        self.assertEqual(headers[993200]['hands'],2)
        self.assertEqual(headers[702800]['sanity'],0)
        self.assertEqual(headers[703600]['health'],0)
        self.assertIsNone(headers[702700]['health'])
        self.assertEqual(headers[702700]['typeLine'],'Talento — Ganha-Pão')
        self.assertEqual(headers[706900]['typeLine'],'Talento — Inato')
        self.assertEqual(headers[711700]['typeLine'],'Aliado — A Morgana Exótica')
        for n,c in assets.items():
            text = c['sides']['Face']['text']
            self.assertEqual(verify_header(n,text),(text,headers[n]))
        with self.assertRaises(ValueError):
            verify_header(702000,assets[702000]['sides']['Face']['text'].replace('Mãos: 2','Mãos: 1'))

    def test_headlines(self):
        headlines = {n:c for n,c in self.book['cards'].items() if c['kind']=='manchete'}
        self.assertEqual(read(ROOT/'manchetes.json'),{n:c['name'] for n,c in headlines.items()})
        self.assertEqual(len(headlines),47)
        self.assertEqual(len([c for c in headlines.values() if c.get('ops')]),28)
        self.assertEqual(headlines['589927']['ops'][0]['skill'],'Influência')
        self.assertEqual(headlines['589930']['ops'][0]['tiers'][2],[{'op':'item','trait':'curiosity'}])
        self.assertNotIn('ops',headlines['589906'])

    def test_review(self):
        patrice = self.book['cards']['706700']['sides']['Back']['text']
        self.assertEqual(patrice.splitlines()[0],'Patrice Hathaway')
        self.assertIn('Melodia Cativante',patrice)
        with self.assertRaisesRegex(ValueError,'modificador'):
            validate_review('([Conhecimento]−2)',[dict(op='test',skill='Conhecimento',mod=-1)])
        with self.assertRaisesRegex(ValueError,'Preço'):
            validate_review('Você pode gastar $5.',[dict(op='pay',cost='Dinheiro')])
        with self.assertRaisesRegex(ValueError,'alvo'):
            validate_review('Recupere dois de sanidade.',[dict(op='heal',life=0,mind=2)])
        with self.assertRaisesRegex(ValueError,'Dano'):
            validate_review('Sofra um horror.',[dict(op='harm',damage=1,horror=0)])
        with self.assertRaisesRegex(ValueError,'Recuperação'):
            validate_review('Recupere três de vida.',[dict(op='heal',life=2,mind=0,self=True)])
        with self.assertRaisesRegex(ValueError,'recompensa'):
            validate_review('Receba $1 para cada sucesso.',[dict(op='money',n=1)])
        cards = self.book['cards']
        events = [c for c in cards.values() if c['kind']=='evento' and c['scenario']=='azatoth-se-aproxima']
        self.assertEqual(len(events),24)
        if (DIR/'revisoes.json').exists():
            numbers = []
            for c in events:
                text = c['sides']['Face']['text']
                numbers.append(int(text.split()[-1].split('/')[0]))
                self.assertIn('[Perdição] '+c['event']['doom'][0][0]+'\n',text)
                for s in c['sections']:
                    self.assertTrue(s['reviewed'])
                    validate_review(s['text'],s['ops'])
            self.assertEqual(sorted(numbers),list(range(1,25)))

    def test_sections(self):
        sql = self.db.execute
        self.assertEqual(sql('select count(*),count(program) from sections').fetchone(),(2103,252))
        for n,label,body,skills,ops in sql('select tts,label,body,skills,program from sections'):
            self.assertTrue(body.strip(),(n,label))
            if ops:
                self.assertEqual(sorted(test_skills(json.loads(ops))),sorted(h['name'] for h in json.loads(skills)),(n,label))
                if (DIR/'revisoes.json').exists():
                    validate_review(body,json.loads(ops))
                    self.assertEqual(self.book['cards'][str(n)]['sides']['Face']['source'],'revisão visual')
        self.assertEqual(sql('select count(distinct tts) from sections where program is not null').fetchone(),(84,))
        for tts,expected in [(960100,['0–1','2','3']), (960800,['0','1–2','3']),
                             (970000,['0–2','3–5','6+']), (970600,['0–1','2–4','5+'])]:
            self.assertEqual([p['label'] for p in self.book['cards'][str(tts)]['sections']],expected)
        self.assertIn((590902,),sql("select tts from search where search match 'deja'").fetchall())

    def test_complete_catalog_coverage(self):
        sql=self.db.execute
        self.assertEqual(self.book['knowledge']['ocrImages'],0)
        self.assertEqual(sql("select count(*) from sides where source in ('OCR','leitura visual')").fetchone(),(0,))
        expected_kinds={
            'aliado':20,'anomalia':74,'bem inicial':107,'cenário':24,'condição':22,
            'códice':165,'encontro':270,'especial':86,'evento':328,'feitiço':18,
            'investigador':36,'item':39,'manchete':47,'monstro':92,'terror':24,
        }
        actual_kinds=dict(sql('select kind,count(*) from cards group by kind').fetchall())
        self.assertEqual(actual_kinds,expected_kinds)
        self.assertEqual(sum(actual_kinds.values()),1352)
        if not (DIR/'revisoes.json').exists():
            return
        cards=self.book['cards']
        mateo_back=cards['706300']['sides']['Back']
        self.assertEqual(mateo_back['source'],'revisão visual')
        self.assertIn('Papel Secundário',mateo_back['text'])
        drew_back=cards['952200']['sides']['Back']
        self.assertEqual(drew_back['source'],'revisão visual')
        self.assertIn('menor [Força]',drew_back['text'])
        self.assertNotIn('menor [Influência]',drew_back['text'])
        self.assertEqual(sql("""select count(*) from cards c join sides s on c.tts=s.tts
            where c.kind='monstro' and s.side='Back' and s.text like '%Movimento 0%'""").fetchone(),(0,))
        loot_44=[
            23700,23800,23900,24000,24200,24500,24800,24900,
            91100,91200,91300,91400,91900,92000,92100,92200,
            92400,92500,92600,92700,92800,950200,950700,950900,
            951100,951500,951800,951900,952100,952300,952400,952700,
            953000,953300,953400,954100,954300,954800,955000,955200,
            955300,955600,955700,955800,
        ]
        no_loot_28=[
            23500,23600,24100,24300,24400,24600,24700,
            91500,91600,91700,91800,92300,950600,951400,
            951700,952200,953100,953200,953500,953800,953900,
            954500,954600,954700,954900,955100,955400,955900,
        ]
        for tts in loot_44:
            face=cards[str(tts)]['sides']['Face']
            self.assertEqual(face['source'],'revisão visual',tts)
            self.assertIn('[Espólio]',face['text'],tts)
        for tts in no_loot_28:
            face=cards[str(tts)]['sides']['Face']
            self.assertNotIn('[Espólio]',face['text'],tts)
        for title in (
            'Investigadores e Bens Iniciais · 36 fichas e 107 bens',
            'Mercado, Condições e Manchetes · Aliados (20), Itens (39), Feitiços (18), Condições (22) e Manchetes (47)',
            'Especiais (86) e Monstros (92) · catálogo completo e auditoria visual',
            'Guia Completo · Como jogar Arkham Horror (Base e todas as expansões)',
        ):
            self.assertTrue(sql("select 1 from knowledge where kind='caderno' and title=?",(title,)).fetchone(),title)
        origens=sql("select count(distinct tts) from knowledge_cards where relation='origem'").fetchone()[0]
        self.assertEqual(origens,1352)
        exp_hl=[41500,41600,41700,41800,41900,42000,42100,59600,59700,59800,59900,75100,75200,75300,75400]
        required_kinds=('investigador','bem inicial','aliado','item','feitiço','condição','especial','monstro')
        required_ids={c['tts'] for c in cards.values() if c['kind'] in required_kinds} | set(exp_hl)
        mentioned={r[0] for r in sql("""select distinct kc.tts from knowledge_cards kc
            join knowledge k on k.id=kc.entry
            where k.kind='caderno' and kc.relation='mencao'""").fetchall()}
        self.assertEqual(sorted(required_ids-mentioned),[])

    def test_codex_automation_and_parity(self):
        import subprocess
        sql=self.db.execute
        self.assertEqual(sql('select count(*) from codex_rules').fetchone(),(165,))
        self.assertEqual(sql("select count(*) from knowledge where kind='automacao'").fetchone(),(165,))
        self.assertGreaterEqual(sql('select count(*) from codex_externals').fetchone()[0],160)
        self.assertEqual(sql('select count(*) from codex_transitions').fetchone()[0],
                         sum(len(v['transitions']) for v in read(DIR/'codice.json')['regras'].values()))
        # Validar todos os card_ids externos
        all_tts={r[0] for r in sql('select tts from cards').fetchall()}
        for (raw_ids,) in sql('select card_ids from codex_externals'):
            for cid in json.loads(raw_ids):
                self.assertIn(cid,all_tts,cid)
        # Executar paridade profunda Lua ↔ JavaScript em 100% dos vetores compartilhados
        vectors=read(ROOT.parent/'tools/codex_vectors.json')
        self.assertGreaterEqual(len(vectors),45)
        js_script="""
import {readFileSync} from 'node:fs';
import {consultarCodice} from './server/codex.js';
const vectors = JSON.parse(readFileSync('tools/codex_vectors.json','utf8'));
const out = {};
for (const v of vectors) {
  const [res, err] = consultarCodice(v.chave, v.mesa);
  out[v.id] = {ok: err === null, res, err};
}
process.stdout.write(JSON.stringify(out));
"""
        lua_script="""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""
        def to_lua(v):
            if v is None: return 'nil'
            if isinstance(v,bool): return 'true' if v else 'false'
            if isinstance(v,(int,float)): return str(v)
            if isinstance(v,str):
                s=v.replace('\\','\\\\').replace('"','\\"').replace('\n','\\n')
                return f'"{s}"'
            if isinstance(v,list):
                return '{'+','.join(to_lua(x) for x in v)+'}'
            if isinstance(v,dict):
                return '{'+','.join(f'[{to_lua(k)}]={to_lua(val)}' for k,val in v.items())+'}'
            raise TypeError(type(v))
        lua_calls=['local out = {}']
        for v in vectors:
            vid=v['id']
            lua_calls.append(f'do local r,e=regras.codice({to_lua(v["chave"])},{to_lua(v["mesa"])}); out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
        lua_calls.append('io.write(enc(out))')
        r_js=subprocess.run(['node','--input-type=module','-e',js_script],cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        r_lua=subprocess.run(['lua','-'],input=lua_script+'\n'.join(lua_calls),cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        js_out=json.loads(r_js.stdout)
        lua_out=json.loads(r_lua.stdout)
        def norm(x):
            if isinstance(x,list):
                return [norm(i) for i in x]
            if isinstance(x,dict):
                if not x:
                    return []
                return {str(k):norm(val) for k,val in sorted(x.items(),key=lambda kv:str(kv[0]))}
            return x
        for v in vectors:
            vid=v['id']
            self.assertEqual(lua_out[vid]['ok'],v['expect_ok'],vid)
            self.assertEqual(js_out[vid]['ok'],v['expect_ok'],vid)
            if v['expect_ok']:
                self.assertEqual(norm(lua_out[vid]['res']),norm(js_out[vid]['res']),f'Divergência Lua↔JS em {vid}')

    def test_abilities_automation_and_parity(self):
        import subprocess
        sql=self.db.execute
        bundle=read(DIR/'habilidades.json')
        self.assertEqual(bundle['resumo']['total_cartas'],306)
        self.assertEqual(bundle['resumo']['por_tipo'],{
            'investigador':36,'bem inicial':107,'especial':86,'item':39,'feitiço':18,'aliado':20
        })
        self.assertEqual(sql('select count(distinct tts) from card_abilities').fetchone(),(306,))
        self.assertEqual(sql('select count(*) from card_abilities').fetchone(),(bundle['resumo']['total_habilidades'],))
        self.assertEqual(sql('select count(*) from card_ability_windows').fetchone()[0],
                         sum(len(v['janelas']) for v in bundle['habilidades'].values()))
        self.assertEqual(sql("select count(*) from knowledge where kind='habilidade'").fetchone(),(306,))
        # Conferir as 3 cartas dupla-face
        for tts in (707100,710100,993100):
            sides={r[0] for r in sql('select distinct side from card_abilities where tts=?',(tts,)).fetchall()}
            self.assertEqual(sides,{'Face','Back'},tts)
        # Paridade profunda Lua ↔ JavaScript em 100% dos vetores compartilhados
        # O Lua anterior ainda não conta "Aliada" como aliado.
        vectors=[v for v in read(ROOT.parent/'tools/abilities_vectors.json') if GENERATED or v['id']!='charlie_kane_conta_aliada']
        self.assertGreaterEqual(len(vectors),65)
        js_script="""
import {readFileSync} from 'node:fs';
import {avisosHabilidades, ativarHabilidade} from './server/abilities_engine.js';
const vectors = JSON.parse(readFileSync('tools/abilities_vectors.json','utf8'));
const out = {};
for (const v of vectors) {
  const [res, err] = v.modo === 'avisos'
    ? avisosHabilidades(v.contexto)
    : ativarHabilidade(v.habilidade_id, v.contexto);
  out[v.id] = {ok: err === null, res, err};
}
process.stdout.write(JSON.stringify(out));
"""
        lua_script="""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""
        def to_lua(v):
            if v is None: return 'nil'
            if isinstance(v,bool): return 'true' if v else 'false'
            if isinstance(v,(int,float)): return str(v)
            if isinstance(v,str):
                s=v.replace('\\','\\\\').replace('"','\\"').replace('\n','\\n')
                return f'"{s}"'
            if isinstance(v,list):
                return '{'+','.join(to_lua(x) for x in v)+'}'
            if isinstance(v,dict):
                return '{'+','.join(f'[{to_lua(k)}]={to_lua(val)}' for k,val in v.items())+'}'
            raise TypeError(type(v))
        lua_calls=['local out = {}']
        for v in vectors:
            vid=v['id']
            if v['modo']=='avisos':
                lua_calls.append(f'do local r,e=regras.avisos({to_lua(v["contexto"])}); out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
            else:
                lua_calls.append(f'do local r,e=regras.ativar_habilidade({to_lua(v["habilidade_id"])},{to_lua(v["contexto"])}); out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
        lua_calls.append('io.write(enc(out))')
        r_js=subprocess.run(['node','--input-type=module','-e',js_script],cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        r_lua=subprocess.run(['lua','-'],input=lua_script+'\n'.join(lua_calls),cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        js_out=json.loads(r_js.stdout)
        lua_out=json.loads(r_lua.stdout)
        def norm(x):
            if isinstance(x,list):
                return [norm(i) for i in x]
            if isinstance(x,dict):
                if not x:
                    return []
                return {str(k):norm(val) for k,val in sorted(x.items(),key=lambda kv:str(kv[0]))}
            return x
        for v in vectors:
            vid=v['id']
            self.assertEqual(lua_out[vid]['ok'],v['expect_ok'],vid)
            self.assertEqual(js_out[vid]['ok'],v['expect_ok'],vid)
            if v['expect_ok']:
                self.assertEqual(norm(lua_out[vid]['res']),norm(js_out[vid]['res']),f'Divergência Lua↔JS em {vid}')

    def test_world_automation_and_parity(self):
        import subprocess
        sql=self.db.execute
        bundle=read(DIR/'mundo.json')
        self.assertEqual(bundle['resumo'],{
            'total_cartas':185,'monstros':92,'condicoes':22,'condicoes_ocultas':20,
            'manchetes':47,'rumores':7,'cenarios':13,'fichas_cenario':24
        })
        self.assertEqual(sql('select count(*) from monster_rules').fetchone(),(92,))
        self.assertEqual(sql('select count(*) from condition_rules').fetchone(),(22,))
        self.assertEqual(sql('select count(*) from headline_rules').fetchone(),(47,))
        self.assertEqual(sql("select count(*) from knowledge where kind='regra_mundo'").fetchone(),(161,))
        vectors=read(ROOT.parent/'tools/world_vectors.json')
        self.assertGreaterEqual(len(vectors),90)
        js_script="""
import {readFileSync} from 'node:fs';
import {avaliarMonstro, avaliarCondicao, avaliarManchete, preparoCenario, instaveisCenario, acertoCenario} from './server/world_engine.js';
const vectors = JSON.parse(readFileSync('tools/world_vectors.json','utf8'));
const out = {};
for (const v of vectors) {
  let res, err;
  if (v.modo === 'monstro') [res, err] = avaliarMonstro(v.tts, v.contexto);
  else if (v.modo === 'condicao') [res, err] = avaliarCondicao(v.tts, v.contexto);
  else if (v.modo === 'manchete') [res, err] = avaliarManchete(v.tts, v.contexto);
  else if (v.modo === 'preparo') [res, err] = preparoCenario(v.chave);
  else if (v.modo === 'instaveis') [res, err] = instaveisCenario(v.chave, v.descarte);
  else if (v.modo === 'acerto') [res, err] = acertoCenario(v.chave, v.mesa);
  out[v.id] = {ok: err === null, res, err};
}
process.stdout.write(JSON.stringify(out));
"""
        lua_script="""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""
        def to_lua(v):
            if v is None: return 'nil'
            if isinstance(v,bool): return 'true' if v else 'false'
            if isinstance(v,(int,float)): return str(v)
            if isinstance(v,str):
                s=v.replace('\\','\\\\').replace('"','\\"').replace('\n','\\n')
                return f'"{s}"'
            if isinstance(v,list):
                return '{'+','.join(to_lua(x) for x in v)+'}'
            if isinstance(v,dict):
                return '{'+','.join(f'[{to_lua(k)}]={to_lua(val)}' for k,val in v.items())+'}'
            raise TypeError(type(v))
        lua_calls=['local out = {}']
        for v in vectors:
            vid=v['id']
            if v['modo']=='monstro':
                call=f'regras.avaliar_monstro({v["tts"]},{to_lua(v["contexto"])})'
            elif v['modo']=='condicao':
                call=f'regras.avaliar_condicao({v["tts"]},{to_lua(v["contexto"])})'
            elif v['modo']=='manchete':
                call=f'regras.avaliar_manchete({v["tts"]},{to_lua(v["contexto"])})'
            elif v['modo']=='preparo':
                call=f'regras.preparo({to_lua(v["chave"])})'
            elif v['modo']=='instaveis':
                d=v.get('descarte')
                d_lua='nil' if (d is None or d is False) else to_lua(d)
                call=f'regras.instaveis({to_lua(v["chave"])},{d_lua})'
            else:
                call=f'regras.acerto({to_lua(v["chave"])},{to_lua(v["mesa"])})'
            lua_calls.append(f'do local r,e={call}; out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
        lua_calls.append('io.write(enc(out))')
        r_js=subprocess.run(['node','--input-type=module','-e',js_script],cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        r_lua=subprocess.run(['lua','-'],input=lua_script+'\n'.join(lua_calls),cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        js_out=json.loads(r_js.stdout)
        lua_out=json.loads(r_lua.stdout)
        def norm(x):
            if isinstance(x,list):
                return [norm(i) for i in x]
            if isinstance(x,dict):
                if not x:
                    return []
                return {str(k):norm(val) for k,val in sorted(x.items(),key=lambda kv:str(kv[0]))}
            return x
        for v in vectors:
            vid=v['id']
            self.assertEqual(lua_out[vid]['ok'],v['expect_ok'],vid)
            self.assertEqual(js_out[vid]['ok'],v['expect_ok'],vid)
            if v['expect_ok']:
                self.assertEqual(norm(lua_out[vid]['res']),norm(js_out[vid]['res']),f'Divergência Lua↔JS em {vid}')

    def test_encounters_automation_and_parity(self):
        import subprocess
        sql=self.db.execute
        bundle=read(DIR/'encontros.json')
        self.assertEqual(bundle['resumo']['total_cartas'],696)
        self.assertEqual(bundle['resumo']['total_secoes'],2088)
        self.assertEqual(bundle['resumo']['por_tipo'],{'terror':24,'anomalia':74,'encontro':270,'evento':328})
        self.assertEqual(bundle['resumo']['secoes_sanford'],7)
        self.assertEqual(sql('select count(*) from encounter_cards').fetchone(),(696,))
        self.assertEqual(sql('select count(*) from encounter_sections').fetchone(),(2088,))
        self.assertEqual(sql("select count(*) from knowledge where kind='encontro_logica'").fetchone(),(696,))
        forbidden={'desfechos','sucesso','falha','se_pagar','se_recusar','sempre_depois'}
        for tts_s,cobj in bundle['cartas'].items():
            for sec in cobj['secoes']:
                self.assertFalse(forbidden.intersection(sec['abertura'].keys()),f'{tts_s} p{sec["indice"]}')
        vectors=read(ROOT.parent/'tools/encounters_vectors.json')
        self.assertGreaterEqual(len(vectors),95)
        js_script="""
import {readFileSync} from 'node:fs';
import {resumoEncontros, detectarBaralhoEncontro, abrirEncontro, resolverEncontro, encontroBot} from './server/encounters_engine.js';
const vectors = JSON.parse(readFileSync('tools/encounters_vectors.json','utf8'));
const out = {};
for (const v of vectors) {
  let res, err;
  if (v.modo === 'resumo') { res = resumoEncontros(); err = null; }
  else if (v.modo === 'detectar_baralho') [res, err] = detectarBaralhoEncontro(v.espaco, v.contexto);
  else if (v.modo === 'abrir_encontro') [res, err] = abrirEncontro(v.tts, v.contexto);
  else if (v.modo === 'resolver_encontro') [res, err] = resolverEncontro(v.tts, v.contexto);
  else if (v.modo === 'encontro_bot') [res, err] = encontroBot(v.tts, v.contexto);
  out[v.id] = {ok: err === null, res, err};
}
process.stdout.write(JSON.stringify(out));
"""
        lua_script="""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""
        def to_lua(v):
            if v is None: return 'nil'
            if isinstance(v,bool): return 'true' if v else 'false'
            if isinstance(v,(int,float)): return str(v)
            if isinstance(v,str):
                s=v.replace('\\','\\\\').replace('"','\\"').replace('\n','\\n')
                return f'"{s}"'
            if isinstance(v,list):
                return '{'+','.join(to_lua(x) for x in v)+'}'
            if isinstance(v,dict):
                return '{'+','.join(f'[{to_lua(k)}]={to_lua(val)}' for k,val in v.items())+'}'
            raise TypeError(type(v))
        lua_calls=['local out = {}']
        for v in vectors:
            vid=v['id']
            if v['modo']=='resumo':
                call='regras.encontros_resumo()'
            elif v['modo']=='detectar_baralho':
                call=f'regras.detectar_baralho({to_lua(v["espaco"])},{to_lua(v.get("contexto"))})'
            elif v['modo']=='abrir_encontro':
                call=f'regras.abrir_encontro({v["tts"]},{to_lua(v.get("contexto"))})'
            elif v['modo']=='resolver_encontro':
                call=f'regras.resolver_encontro({v["tts"]},{to_lua(v.get("contexto"))})'
            else:
                call=f'regras.encontro_bot({v["tts"]},{to_lua(v.get("contexto"))})'
            lua_calls.append(f'do local r,e={call}; out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
        lua_calls.append('io.write(enc(out))')
        r_js=subprocess.run(['node','--input-type=module','-e',js_script],cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        r_lua=subprocess.run(['lua','-'],input=lua_script+'\n'.join(lua_calls),cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        js_out=json.loads(r_js.stdout)
        lua_out=json.loads(r_lua.stdout)
        def norm(x):
            if isinstance(x,list):
                return [norm(i) for i in x]
            if isinstance(x,dict):
                if not x:
                    return []
                return {str(k):norm(val) for k,val in sorted(x.items(),key=lambda kv:str(kv[0]))}
            return x
        for v in vectors:
            vid=v['id']
            self.assertEqual(lua_out[vid]['ok'],v['expect_ok'],vid)
            self.assertEqual(js_out[vid]['ok'],v['expect_ok'],vid)
            if v['expect_ok']:
                self.assertEqual(norm(lua_out[vid]['res']),norm(js_out[vid]['res']),f'Divergência Lua↔JS em {vid}')

    def test_orchestrator_automation_and_parity(self):
        import subprocess
        bundle=read(DIR/'orquestrador.json')
        self.assertEqual(bundle['resumo']['total_cenarios'],13)
        self.assertEqual(bundle['resumo']['fases'],['acoes','monstros','encontros','mito'])
        self.assertEqual(bundle['resumo']['modos'],['automatico','manual','semiautomatico'])
        self.assertEqual(len(bundle['grafos_cenarios']),13)
        self.assertEqual(bundle['resumo']['total_cartas_vitais'],78)
        self.assertEqual(bundle['resumo']['total_investigadores_stats'],36)
        self.assertEqual(bundle['resumo']['total_codice_por_tts'],165)
        vectors=read(ROOT.parent/'tools/orchestrator_vectors.json')
        self.assertGreaterEqual(len(vectors),80)
        js_script="""
import {readFileSync} from 'node:fs';
import {
  resumoOrquestrador, configModoJogo, iniciarPartida, avancarFase,
  consultarGatilhos, resolverGatilho, rotaMaisCurta,
  planejarFaseMonstros, planejarEncontroJogador, processarFichaMito,
  cartaVitalidade, investigadorStats, codicePorTts, cartaAtivaveisInfo,
  calcularMovimentos, acoesInvestigador, calcularTeste
} from './server/orchestrator.js';
const vectors = JSON.parse(readFileSync('tools/orchestrator_vectors.json','utf8'));
const out = {};
for (const v of vectors) {
  let res, err;
  if (v.modo === 'resumo') { res = resumoOrquestrador(); err = null; }
  else if (v.modo === 'modo_jogo_config') [res, err] = configModoJogo(v.valor);
  else if (v.modo === 'iniciar_partida') [res, err] = iniciarPartida(v.chave, v.opcoes);
  else if (v.modo === 'avancar_fase') [res, err] = avancarFase(v.estado);
  else if (v.modo === 'consultar_gatilhos') [res, err] = consultarGatilhos(v.contexto);
  else if (v.modo === 'resolver_gatilho') [res, err] = resolverGatilho(v.ability_id, v.contexto);
  else if (v.modo === 'rota_mais_curta') [res, err] = rotaMaisCurta(v.chave, v.origem, v.destinos, v.opcoes);
  else if (v.modo === 'planejar_fase_monstros') [res, err] = planejarFaseMonstros(v.estado);
  else if (v.modo === 'planejar_encontro_jogador') [res, err] = planejarEncontroJogador(v.estado_jogador, v.contexto_mapa);
  else if (v.modo === 'processar_ficha_mito') [res, err] = processarFichaMito(v.estado, v.ficha);
  else if (v.modo === 'carta_vitalidade') { res = cartaVitalidade(v.tts); err = res ? null : 'Carta sem vitalidade'; }
  else if (v.modo === 'investigador_stats') { res = investigadorStats(v.tts); err = res ? null : 'Investigador desconhecido'; }
  else if (v.modo === 'codice_por_tts') { res = codicePorTts(v.tts); err = res ? null : 'Códice desconhecido'; }
  else if (v.modo === 'carta_ativaveis_info') { res = cartaAtivaveisInfo(v.tts); err = res ? null : 'Sem ativáveis'; }
  else if (v.modo === 'calcular_movimentos') [res, err] = calcularMovimentos(v.estado);
  else if (v.modo === 'acoes_investigador') [res, err] = acoesInvestigador(v.estado);
  else if (v.modo === 'calcular_teste') [res, err] = calcularTeste(v.estado, v.req);
  out[v.id] = {ok: err === null, res, err};
}
process.stdout.write(JSON.stringify(out));
"""
        lua_script="""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\\\','\\\\\\\\'):gsub('"','\\\\"'):gsub('\\n','\\\\n'):gsub('\\r','\\\\r'):gsub('\\t','\\\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""
        def to_lua(v):
            if v is None: return 'nil'
            if isinstance(v,bool): return 'true' if v else 'false'
            if isinstance(v,(int,float)): return str(v)
            if isinstance(v,str):
                s=v.replace('\\','\\\\').replace('"','\\"').replace('\n','\\n')
                return f'"{s}"'
            if isinstance(v,list):
                return '{'+','.join(to_lua(x) for x in v)+'}'
            if isinstance(v,dict):
                return '{'+','.join(f'[{to_lua(k)}]={to_lua(val)}' for k,val in v.items())+'}'
            raise TypeError(type(v))
        lua_calls=['local out = {}']
        for v in vectors:
            vid=v['id']
            if v['modo']=='resumo':
                call='regras.orquestrador_resumo()'
            elif v['modo']=='modo_jogo_config':
                call=f'regras.modo_jogo_config({to_lua(v["valor"])})'
            elif v['modo']=='iniciar_partida':
                call=f'regras.iniciar_partida({to_lua(v["chave"])},{to_lua(v.get("opcoes"))})'
            elif v['modo']=='avancar_fase':
                call=f'regras.avancar_fase({to_lua(v["estado"])})'
            elif v['modo']=='consultar_gatilhos':
                call=f'regras.consultar_gatilhos({to_lua(v["contexto"])})'
            elif v['modo']=='resolver_gatilho':
                call=f'regras.resolver_gatilho({to_lua(v["ability_id"])},{to_lua(v["contexto"])})'
            elif v['modo']=='rota_mais_curta':
                call=f'regras.rota_mais_curta({to_lua(v["chave"])},{to_lua(v["origem"])},{to_lua(v["destinos"])},{to_lua(v.get("opcoes"))})'
            elif v['modo']=='planejar_fase_monstros':
                call=f'regras.planejar_fase_monstros({to_lua(v["estado"])})'
            elif v['modo']=='planejar_encontro_jogador':
                call=f'regras.planejar_encontro_jogador({to_lua(v["estado_jogador"])},{to_lua(v.get("contexto_mapa"))})'
            elif v['modo']=='processar_ficha_mito':
                call=f'regras.processar_ficha_mito({to_lua(v["estado"])},{to_lua(v["ficha"])})'
            elif v['modo']=='carta_vitalidade':
                call=f'regras.carta_vitalidade({to_lua(v["tts"])})'
            elif v['modo']=='investigador_stats':
                call=f'regras.investigador_stats({to_lua(v["tts"])})'
            elif v['modo']=='codice_por_tts':
                call=f'regras.codice_por_tts({to_lua(v["tts"])})'
            elif v['modo']=='carta_ativaveis_info':
                call=f'regras.carta_ativaveis_info({to_lua(v["tts"])})'
            elif v['modo']=='calcular_movimentos':
                call=f'regras.calcular_movimentos({to_lua(v["estado"])})'
            elif v['modo']=='acoes_investigador':
                call=f'regras.acoes_investigador({to_lua(v["estado"])})'
            else:
                call=f'regras.calcular_teste({to_lua(v["estado"])},{to_lua(v["req"])})'
            lua_calls.append(f'do local r,e={call}; out[{to_lua(vid)}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end')
        lua_calls.append('io.write(enc(out))')
        r_js=subprocess.run(['node','--input-type=module','-e',js_script],cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        r_lua=subprocess.run(['lua','-'],input=lua_script+'\n'.join(lua_calls),cwd=ROOT.parent,capture_output=True,text=True,encoding='utf-8',check=True)
        js_out=json.loads(r_js.stdout)
        lua_out=json.loads(r_lua.stdout)
        def norm(x):
            if isinstance(x,list):
                return [norm(i) for i in x]
            if isinstance(x,dict):
                if not x:
                    return []
                return {str(k):norm(val) for k,val in sorted(x.items(),key=lambda kv:str(kv[0]))}
            return x
        for v in vectors:
            vid=v['id']
            self.assertEqual(lua_out[vid]['ok'],v['expect_ok'],vid)
            self.assertEqual(js_out[vid]['ok'],v['expect_ok'],vid)
            if v['expect_ok']:
                self.assertEqual(norm(lua_out[vid]['res']),norm(js_out[vid]['res']),f'Divergência Lua↔JS em {vid}')

if __name__=='__main__':
    unittest.main()
